import { query, transaction } from '../infra/db.js';
import { logger } from '../infra/logger.js';
import {
  MIN_PAYMENT_METHOD_AMOUNTS,
  TRANSIENT_PAYMENT_STATUSES,
  normalizeMercadoPagoTicketUrl,
} from '../payment/payment-status-messages.js';

const BOLETO_PAYMENT_METHODS = ['ticket', 'boleto', 'bolbradesco'];
const REFUND_CLAIM_TTL_MS = 120_000;

function formatBrl(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));
}

function parseJsonSafe(rawValue, fallback = null) {
  if (!rawValue) return fallback;
  if (typeof rawValue === 'object') return rawValue;
  try {
    return JSON.parse(rawValue);
  } catch {
    return fallback;
  }
}

function formatOrderRow(row) {
  if (!row) return null;
  const parsedPayload = parseJsonSafe(row.mp_payload ?? row.payment_payload, null);
  const paymentPayload =
    parsedPayload && typeof parsedPayload.ticket_url === 'string'
      ? { ...parsedPayload, ticket_url: normalizeMercadoPagoTicketUrl(parsedPayload.ticket_url) }
      : parsedPayload;

  const formatted = {
    ...row,
    unit_price: Number(row.unit_price),
    shipping_cost: Number(row.shipping_cost || 0),
    total_amount: Number(row.total_amount),
    formatted_unit_price: formatBrl(row.unit_price),
    formatted_shipping_cost: formatBrl(row.shipping_cost),
    formatted_total_amount: formatBrl(row.total_amount),
    delivery_address: parseJsonSafe(row.shipping_address ?? row.delivery_address, {}),
    payment_payload: paymentPayload,
  };
  // Coluna interna de idempotência: não faz parte do contrato de leitura de pedidos.
  delete formatted.idempotency_key;
  return formatted;
}

/**
 * Calcula o valor do frete para um produto interno e quantidade.
 */
export function calculateShippingCost(product, quantity = 1) {
  if (!product || product.shipping_type === 'free') {
    return 0;
  }
  const baseCost = Number(product.shipping_cost || 0);
  if (product.shipping_type === 'fixed') {
    return Number(baseCost.toFixed(2));
  }
  if (product.shipping_type === 'calculated') {
    const base = baseCost > 0 ? baseCost : 19.9;
    const extraUnits = Math.max(0, Number(quantity || 1) - 1);
    return Number((base + extraUnits * 4.5).toFixed(2));
  }
  return 0;
}

/**
 * Cria um pedido interno com reserva atômica de estoque (`SELECT ... FOR UPDATE`).
 */
export async function createInternalOrder({
  customerId,
  productId,
  quantity,
  deliveryAddress,
  paymentMethod,
  idempotencyKey = null,
}) {
  const qty = Math.max(1, parseInt(quantity, 10) || 1);
  const normalizedIdempotencyKey = idempotencyKey
    ? String(idempotencyKey).trim().slice(0, 128) || null
    : null;

  try {
    return await transaction(async (client) => {
      const productRes = await query(
        'SELECT * FROM products WHERE id = $1 AND published = true FOR UPDATE',
        [productId],
        { client }
      );
      const product = productRes.rows[0];

      if (!product) {
        throw new Error('PRODUCT_NOT_FOUND');
      }
      if (product.modality !== 'internal') {
        throw new Error('PRODUCT_NOT_INTERNAL');
      }
      if (Number(product.stock || 0) < qty) {
        throw new Error('INSUFFICIENT_STOCK');
      }

      const unitPrice = Number(product.price);
      const shippingCost = calculateShippingCost(product, qty);
      const totalAmount = Number((unitPrice * qty + shippingCost).toFixed(2));
      const normalizedMethod =
        paymentMethod === 'bolbradesco' || paymentMethod === 'boleto' ? 'ticket' : paymentMethod;
      const minAmount = MIN_PAYMENT_METHOD_AMOUNTS[normalizedMethod] || 0.01;
      if (totalAmount < minAmount) {
        const err = new Error('BELOW_MIN_PAYMENT_AMOUNT');
        err.minAmount = minAmount;
        throw err;
      }

      await query(
        'UPDATE products SET stock = stock - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [qty, product.id],
        { client }
      );

      const shippingType = product.shipping_type || 'free';
      const orderRes = await query(
        `INSERT INTO orders (
          customer_id,
          product_id,
          product_name,
          unit_price,
          quantity,
          shipping_type,
          shipping_cost,
          total_amount,
          shipping_address,
          payment_method,
          payment_status,
          order_status,
          idempotency_key
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending', 'awaiting_payment', $11)
        RETURNING *`,
        [
          customerId,
          product.id,
          product.name,
          unitPrice,
          qty,
          shippingType,
          shippingCost,
          totalAmount,
          JSON.stringify(deliveryAddress || {}),
          paymentMethod,
          normalizedIdempotencyKey,
        ],
        { client }
      );

      const formattedOrder = formatOrderRow(orderRes.rows[0]);
      const productCategory =
        typeof product.category === 'string' && product.category.trim()
          ? product.category.trim()
          : null;
      const productDescription =
        typeof product.description === 'string' && product.description.trim()
          ? product.description.trim()
          : null;
      const productImageUrl =
        typeof product.image_url === 'string' && product.image_url.trim()
          ? product.image_url.trim()
          : null;

      return {
        ...formattedOrder,
        ...(productCategory ? { product_category: productCategory } : {}),
        ...(productDescription ? { product_description: productDescription } : {}),
        ...(productImageUrl ? { product_image_url: productImageUrl } : {}),
      };
    });
  } catch (error) {
    if (
      normalizedIdempotencyKey &&
      error?.code === '23505' &&
      error?.constraint === 'ux_orders_customer_idempotency_key'
    ) {
      const existing = await findOrderByIdempotencyKey(customerId, normalizedIdempotencyKey);
      if (existing) {
        return { ...existing, idempotencyReplay: true };
      }
    }
    throw error;
  }
}

/**
 * Busca o pedido já criado para uma chave de idempotência do checkout.
 * A chave é escopada por cliente, espelhando `checkout:idem:<customerId>:<key>`.
 */
export async function findOrderByIdempotencyKey(customerId, idempotencyKey) {
  const normalizedKey = String(idempotencyKey || '').trim();
  if (!normalizedKey) return null;

  const { rows } = await query(
    `SELECT * FROM orders
      WHERE customer_id = $1 AND idempotency_key = $2
      LIMIT 1`,
    [customerId, normalizedKey]
  );

  return formatOrderRow(rows[0] || null);
}

const MP_FAILURE_STATUSES = new Set(['rejected', 'cancelled', 'refunded', 'charged_back']);

function buildStoredPayload(paymentPayload, mpPreferenceId) {
  if (!paymentPayload && !mpPreferenceId) return null;
  if (mpPreferenceId) {
    return JSON.stringify({
      ...(paymentPayload || {}),
      mp_preference_id: String(mpPreferenceId),
    });
  }
  return JSON.stringify(paymentPayload);
}

function validateOrderFinancialIntegrity(
  current,
  {
    externalReference = undefined,
    totalAmount = undefined,
    paidAmount = undefined,
    currencyId = undefined,
    incomingStatus = '',
  } = {}
) {
  const reasons = [];
  const hasExternalReference =
    externalReference !== undefined &&
    externalReference !== null &&
    String(externalReference).trim() !== '';
  const normalizedExternalRef = hasExternalReference ? String(externalReference).trim() : null;

  if (hasExternalReference && normalizedExternalRef !== String(current.id)) {
    reasons.push('external_reference_mismatch');
  }

  const hasCurrency =
    currencyId !== undefined && currencyId !== null && String(currencyId).trim() !== '';
  const normalizedCurrency = hasCurrency ? String(currencyId).trim().toUpperCase() : null;
  if (hasCurrency && normalizedCurrency !== 'BRL') {
    reasons.push('currency_mismatch');
  }

  const expectedAmount = Number(current.total_amount);
  const expectedCents = Number.isFinite(expectedAmount) ? Math.round(expectedAmount * 100) : null;

  if (totalAmount !== undefined && totalAmount !== null) {
    if (typeof totalAmount !== 'number' || !Number.isFinite(totalAmount) || totalAmount < 0) {
      reasons.push('total_amount_invalid');
    } else if (expectedCents !== null && Math.abs(Math.round(totalAmount * 100) - expectedCents) > 1) {
      reasons.push('total_amount_mismatch');
    }
  }

  if (incomingStatus === 'approved' && paidAmount !== undefined && paidAmount !== null) {
    if (typeof paidAmount !== 'number' || !Number.isFinite(paidAmount) || paidAmount < 0) {
      reasons.push('paid_amount_invalid');
    } else if (expectedCents !== null) {
      const paidCents = Math.round(paidAmount * 100);
      if (paidCents < expectedCents - 1) {
        reasons.push('paid_amount_below_expected');
      } else if (paidCents > expectedCents + 1) {
        // Em cartão de crédito, juros de parcelamento repassados ao comprador podem
        // elevar total_paid_amount acima de total_amount, desde que totalAmount conferido
        // corresponda ao pedido local.
        const allowedCreditInstallmentInterest =
          current.payment_method === 'credit_card' &&
          totalAmount !== undefined &&
          totalAmount !== null &&
          !reasons.includes('total_amount_mismatch') &&
          !reasons.includes('total_amount_invalid');
        if (!allowedCreditInstallmentInterest) {
          reasons.push('paid_amount_mismatch');
        }
      }
    }
  }

  return {
    ok: reasons.length === 0,
    reasons,
    details: {
      expected_order_id: String(current.id),
      ...(normalizedExternalRef !== null
        ? { received_external_reference: normalizedExternalRef }
        : {}),
      ...(expectedCents !== null ? { expected_amount: Number(expectedAmount.toFixed(2)) } : {}),
      ...(totalAmount !== undefined && totalAmount !== null
        ? {
            gateway_total_amount:
              typeof totalAmount === 'number' && Number.isFinite(totalAmount)
                ? Number(totalAmount.toFixed(2))
                : 'invalid',
          }
        : {}),
      ...(paidAmount !== undefined && paidAmount !== null
        ? {
            gateway_paid_amount:
              typeof paidAmount === 'number' && Number.isFinite(paidAmount)
                ? Number(paidAmount.toFixed(2))
                : 'invalid',
          }
        : {}),
      expected_currency: 'BRL',
      ...(normalizedCurrency !== null ? { gateway_currency: normalizedCurrency } : {}),
      incoming_payment_status: incomingStatus || null,
      detected_at: new Date().toISOString(),
    },
  };
}

function buildFinancialMismatchPayload(existingPayload, paymentPayload, integrity, mpPreferenceId = null) {
  return {
    ...(existingPayload || {}),
    ...(paymentPayload || {}),
    ...(mpPreferenceId ? { mp_preference_id: String(mpPreferenceId) } : {}),
    financial_mismatch: true,
    financial_mismatch_reasons: integrity.reasons,
    financial_mismatch_details: integrity.details,
    needs_manual_reconciliation: true,
    reconciliation_reason: 'financial_integrity_mismatch',
  };
}

function buildFinancialSyncFields(source) {
  if (!source || typeof source !== 'object') {
    return {};
  }
  return {
    ...(source.externalReference !== undefined && source.externalReference !== null
      ? { externalReference: source.externalReference }
      : {}),
    ...(source.totalAmount !== undefined ? { totalAmount: source.totalAmount } : {}),
    ...(source.paidAmount !== undefined ? { paidAmount: source.paidAmount } : {}),
    ...(source.currencyId !== undefined ? { currencyId: source.currencyId } : {}),
  };
}

/**
 * Anexa os metadados da cobrança gerada no Mercado Pago ao pedido recém-criado.
 * Caso o Mercado Pago recuse ou cancele de imediato, cancela o pedido e devolve estoque uma única vez.
 */
export async function attachOrderPaymentInfo(
  orderId,
  {
    mpPaymentId,
    mpPreferenceId = null,
    paymentStatus = 'pending',
    paymentPayload = null,
    externalReference = undefined,
    totalAmount = undefined,
    paidAmount = undefined,
    currencyId = undefined,
  }
) {
  const normalizedStatus = paymentStatus || 'pending';
  const hasFinancialChecks =
    externalReference !== undefined ||
    totalAmount !== undefined ||
    paidAmount !== undefined ||
    currencyId !== undefined;

  if (normalizedStatus === 'approved' && hasFinancialChecks) {
    return await transaction(async (client) => {
      const currentRes = await query(
        'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
        [orderId],
        { client }
      );
      const current = currentRes.rows[0];
      if (!current) return null;

      const existingPayload = parseJsonSafe(current.mp_payload ?? current.payment_payload, null);
      const integrity = validateOrderFinancialIntegrity(current, {
        externalReference,
        totalAmount,
        paidAmount,
        currencyId,
        incomingStatus: normalizedStatus,
      });

      if (!integrity.ok) {
        logger.error(
          'Orders',
          `Divergência financeira/referência detectada na resposta síncrona do pedido #${current.id} (${integrity.reasons.join(', ')}); liquidação suspensa para conciliação manual.`,
          integrity.details
        );
        const mismatchPayload = buildFinancialMismatchPayload(
          existingPayload,
          paymentPayload,
          integrity,
          mpPreferenceId
        );
        const { rows } = await query(
          `UPDATE orders
           SET mp_payment_id = $1,
               payment_status = 'pending',
               order_status = 'awaiting_payment',
               mp_payload = $2,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3
           RETURNING *`,
          [
            mpPaymentId ? String(mpPaymentId) : null,
            JSON.stringify(mismatchPayload),
            orderId,
          ],
          { client }
        );
        return formatOrderRow(rows[0]);
      }

      const verifiedPayload = {
        ...(paymentPayload || {}),
        ...(totalAmount !== undefined && totalAmount !== null
          ? { verified_total_amount: totalAmount }
          : {}),
        ...(paidAmount !== undefined && paidAmount !== null
          ? { verified_paid_amount: paidAmount }
          : {}),
        ...(currencyId ? { verified_currency_id: String(currencyId).trim().toUpperCase() } : {}),
      };

      const { rows } = await query(
        `UPDATE orders
         SET mp_payment_id = $1,
             payment_status = 'approved',
             order_status = 'paid',
             paid_at = COALESCE(paid_at, CURRENT_TIMESTAMP),
             mp_payload = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [
          mpPaymentId ? String(mpPaymentId) : null,
          buildStoredPayload(verifiedPayload, mpPreferenceId),
          orderId,
        ],
        { client }
      );
      return formatOrderRow(rows[0]);
    });
  }

  const payloadJson = buildStoredPayload(paymentPayload, mpPreferenceId);

  if (MP_FAILURE_STATUSES.has(normalizedStatus)) {
    return await transaction(async (client) => {
      const currentRes = await query(
        'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
        [orderId],
        { client }
      );
      const current = currentRes.rows[0];
      if (!current) return null;

      let nextStockRestored = Boolean(current.stock_restored);
      if (current.product_id && !nextStockRestored) {
        await query(
          'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [current.quantity, current.product_id],
          { client }
        );
        nextStockRestored = true;
      }

      const { rows } = await query(
        `UPDATE orders
         SET mp_payment_id = $1,
             payment_status = $2,
             order_status = 'cancelled',
             cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP),
             mp_payload = $3,
             stock_restored = $4,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING *`,
        [
          mpPaymentId ? String(mpPaymentId) : null,
          normalizedStatus,
          payloadJson,
          nextStockRestored,
          orderId,
        ],
        { client }
      );

      return formatOrderRow(rows[0]);
    });
  }

  const nextOrderStatus = normalizedStatus === 'approved' ? 'paid' : 'awaiting_payment';

  const { rows } = await query(
    `UPDATE orders
     SET mp_payment_id = $1,
         payment_status = $2,
         order_status = $3::text,
         paid_at = CASE WHEN $3::text = 'paid' THEN COALESCE(paid_at, CURRENT_TIMESTAMP) ELSE paid_at END,
         mp_payload = $4,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $5
     RETURNING *`,
    [
      mpPaymentId ? String(mpPaymentId) : null,
      normalizedStatus,
      nextOrderStatus,
      payloadJson,
      orderId,
    ]
  );

  return formatOrderRow(rows[0]);
}

/**
 * Cancela e devolve estoque de um pedido recém-criado quando a criação do pagamento no MP falha.
 */
export async function cancelFailedCheckoutOrder(orderId, reason = 'Falha ao iniciar pagamento no Mercado Pago') {
  return await transaction(async (client) => {
    const currentRes = await query(
      'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
      [orderId],
      { client }
    );
    const current = currentRes.rows[0];
    if (!current) return null;

    let nextStockRestored = Boolean(current.stock_restored);
    if (current.product_id && !nextStockRestored && current.order_status !== 'cancelled') {
      await query(
        'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [current.quantity, current.product_id],
        { client }
      );
      nextStockRestored = true;
    }

    const existingPayload = parseJsonSafe(current.mp_payload ?? current.payment_payload, null) || {};
    const { rows } = await query(
      `UPDATE orders
       SET payment_status = 'cancelled',
           order_status = 'cancelled',
           cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP),
           stock_restored = $1,
           mp_payload = $2,
           idempotency_key = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [
        nextStockRestored,
        JSON.stringify({ ...existingPayload, error_reason: String(reason) }),
        orderId,
      ],
      { client }
    );

    return formatOrderRow(rows[0]);
  });
}

/**
 * Retorna os pedidos internos de um visitante específico.
 */
export async function getCustomerOrders(customerId) {
  const { rows } = await query(
    `SELECT o.*, p.image_url AS product_image_url
     FROM orders o
     LEFT JOIN products p ON p.id = o.product_id
     WHERE o.customer_id = $1
     ORDER BY o.created_at DESC, o.id DESC`,
    [customerId]
  );
  return rows.map(formatOrderRow);
}

/**
 * Busca um pedido interno específico pertencente ao visitante autenticado.
 */
export async function getCustomerOrderById(orderId, customerId) {
  const { rows } = await query(
    `SELECT o.*, p.image_url AS product_image_url
     FROM orders o
     LEFT JOIN products p ON p.id = o.product_id
     WHERE o.id = $1 AND o.customer_id = $2`,
    [orderId, customerId]
  );
  return formatOrderRow(rows[0]);
}

/**
 * Lista os pedidos internos para a aba Gestão de Vendas do painel administrativo.
 */
export async function getAdminOrders({
  page = 1,
  limit = 10,
  search = '',
  paymentStatus = '',
  orderStatus = '',
  paymentMethod = '',
} = {}) {
  const offset = (page - 1) * limit;
  const conditions = [];
  const filterParams = [];

  const term = typeof search === 'string' ? search.trim() : '';
  if (term) {
    filterParams.push(`%${term}%`);
    const idx = filterParams.length;
    conditions.push(
      `(o.product_name ILIKE $${idx} OR c.name ILIKE $${idx} OR c.email ILIKE $${idx} OR COALESCE(o.mp_payment_id, '') ILIKE $${idx} OR COALESCE(o.tracking_code, '') ILIKE $${idx})`
    );
  }

  if (paymentStatus) {
    filterParams.push(paymentStatus);
    conditions.push(`o.payment_status = $${filterParams.length}`);
  }

  if (orderStatus) {
    filterParams.push(orderStatus);
    conditions.push(`o.order_status = $${filterParams.length}`);
  }

  if (paymentMethod) {
    if (BOLETO_PAYMENT_METHODS.includes(paymentMethod)) {
      filterParams.push(BOLETO_PAYMENT_METHODS);
      conditions.push(`o.payment_method = ANY($${filterParams.length}::text[])`);
    } else {
      filterParams.push(paymentMethod);
      conditions.push(`o.payment_method = $${filterParams.length}`);
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await query(
    `SELECT COUNT(*) FROM orders o JOIN customers c ON c.id = o.customer_id ${whereClause}`,
    filterParams
  );
  const total = parseInt(countResult.rows[0].count, 10);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const listParams = [...filterParams, limit, offset];
  const limitIdx = filterParams.length + 1;
  const offsetIdx = filterParams.length + 2;

  const { rows } = await query(
    `SELECT o.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     ${whereClause}
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    listParams
  );

  return {
    data: rows.map(formatOrderRow),
    pagination: { page, limit, total, totalPages },
  };
}

/**
 * Tenta reivindicar atomicamente o lock lógico de estorno para um pedido (`SELECT ... FOR UPDATE`),
 * evitando duplo clique ou concorrência sem manter transação aberta durante a chamada ao Mercado Pago.
 */
export async function claimOrderForRefund(
  orderId,
  { claimedBy = null, nowMs = Date.now(), ttlMs = REFUND_CLAIM_TTL_MS } = {}
) {
  return await transaction(async (client) => {
    const res = await query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId], {
      client,
    });
    const current = res.rows[0];
    if (!current) {
      return { ok: false, reason: 'NOT_FOUND', order: null };
    }

    const formatted = formatOrderRow(current);
    if (current.payment_status === 'refunded') {
      return { ok: false, reason: 'ALREADY_REFUNDED', order: formatted };
    }
    if (current.payment_status !== 'approved') {
      return { ok: false, reason: 'NOT_APPROVED', order: formatted };
    }
    if (!current.mp_payment_id) {
      return { ok: false, reason: 'MISSING_MP_PAYMENT_ID', order: formatted };
    }

    const payload = parseJsonSafe(current.mp_payload ?? current.payment_payload, {}) || {};
    const claimedAtMs = payload.refund_claimed_at ? Date.parse(payload.refund_claimed_at) : NaN;
    const claimActive =
      Boolean(payload.refund_in_progress) &&
      Number.isFinite(claimedAtMs) &&
      nowMs - claimedAtMs < ttlMs;
    if (claimActive) {
      return { ok: false, reason: 'REFUND_IN_PROGRESS', order: formatted };
    }

    const nextPayload = {
      ...payload,
      refund_in_progress: true,
      refund_claimed_at: new Date(nowMs).toISOString(),
      refund_claimed_by: claimedBy || null,
    };
    const updatedRes = await query(
      `UPDATE orders
       SET mp_payload = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [orderId, JSON.stringify(nextPayload)],
      { client }
    );
    return {
      ok: true,
      reason: null,
      order: formatOrderRow(
        updatedRes.rows[0] || { ...current, mp_payload: JSON.stringify(nextPayload) }
      ),
    };
  });
}

/**
 * Libera o lock lógico de estorno quando a chamada ao Mercado Pago falha.
 */
export async function releaseOrderRefundClaim(orderId, { errorMessage = null } = {}) {
  return await transaction(async (client) => {
    const res = await query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId], {
      client,
    });
    const current = res.rows[0];
    if (!current) {
      return null;
    }

    const payload = parseJsonSafe(current.mp_payload ?? current.payment_payload, {}) || {};
    const nextPayload = {
      ...payload,
      refund_in_progress: false,
      refund_claimed_at: null,
      refund_claimed_by: null,
      ...(errorMessage
        ? {
            last_refund_error: String(errorMessage).slice(0, 200),
            last_refund_failed_at: new Date().toISOString(),
          }
        : {}),
    };
    const updatedRes = await query(
      `UPDATE orders
       SET mp_payload = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [orderId, JSON.stringify(nextPayload)],
      { client }
    );
    return formatOrderRow(
      updatedRes.rows[0] || { ...current, mp_payload: JSON.stringify(nextPayload) }
    );
  });
}

/**
 * Atualiza o andamento logístico (`order_status`), código de rastreio (`tracking_code`) e/ou
 * consolida estorno financeiro (`refundResult`) de um pedido.
 * Se o pedido transitar para `cancelled` ou receber estorno, devolve o estoque uma única vez.
 */
export async function updateAdminOrder(
  orderId,
  { orderStatus, trackingCode, refundResult = null } = {}
) {
  return await transaction(async (client) => {
    const currentRes = await query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId], { client });
    const current = currentRes.rows[0];
    if (!current) {
      return null;
    }

    const nextOrderStatus = refundResult
      ? 'cancelled'
      : orderStatus !== undefined
        ? orderStatus
        : current.order_status;
    const nextTrackingCode = trackingCode !== undefined ? trackingCode : current.tracking_code;

    if (current.order_status === 'cancelled' && nextOrderStatus !== 'cancelled') {
      throw new Error('ORDER_CANCELLED_CANNOT_REOPEN');
    }

    const isCancellingNow = nextOrderStatus === 'cancelled' && current.order_status !== 'cancelled';
    let nextStockRestored = Boolean(current.stock_restored);
    if ((isCancellingNow || (refundResult && nextOrderStatus === 'cancelled')) && current.product_id && !nextStockRestored) {
      await query(
        'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [current.quantity, current.product_id],
        { client }
      );
      nextStockRestored = true;
    }

    const existingPayload = parseJsonSafe(current.mp_payload ?? current.payment_payload, {}) || {};

    if (refundResult) {
      const refundedPayload = {
        ...existingPayload,
        refunded_at: refundResult.refundedAt || new Date().toISOString(),
        refunded_by: refundResult.refundedBy || null,
        refund_mode: refundResult.refundMode || 'live',
        mp_order_status: refundResult.mpOrderStatus || 'refunded',
        status_detail: refundResult.statusDetail || 'refunded',
        needs_manual_refund: false,
        manual_refund_reason: null,
        refund_in_progress: false,
        refund_claimed_at: null,
        refund_claimed_by: null,
        ...(refundResult.mpTransactionId ? { mp_transaction_id: refundResult.mpTransactionId } : {}),
      };

      const updatedRes = await query(
        `UPDATE orders
         SET order_status = $1,
             payment_status = 'refunded',
             cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP),
             tracking_code = $2,
             stock_restored = $3,
             mp_payload = $4,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING *`,
        [
          nextOrderStatus,
          nextTrackingCode || null,
          nextStockRestored,
          JSON.stringify(refundedPayload),
          orderId,
        ],
        { client }
      );
      return formatOrderRow(updatedRes.rows[0]);
    }

    if (isCancellingNow && current.payment_status === 'approved') {
      const manualRefundPayload = {
        ...existingPayload,
        needs_manual_refund: true,
        manual_refund_reason: existingPayload.manual_refund_reason || 'admin_cancelled_without_api_refund',
      };

      const updatedRes = await query(
        `UPDATE orders
         SET order_status = $1,
             cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP),
             tracking_code = $2,
             stock_restored = $3,
             mp_payload = $4,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING *`,
        [
          nextOrderStatus,
          nextTrackingCode || null,
          nextStockRestored,
          JSON.stringify(manualRefundPayload),
          orderId,
        ],
        { client }
      );
      return formatOrderRow(updatedRes.rows[0]);
    }

    const updatedRes = await query(
      `UPDATE orders
       SET order_status = $1::text,
           paid_at = CASE WHEN $1::text = 'paid' THEN COALESCE(paid_at, CURRENT_TIMESTAMP) WHEN $1::text = 'awaiting_payment' THEN NULL ELSE paid_at END,
           cancelled_at = CASE WHEN $1::text = 'cancelled' THEN COALESCE(cancelled_at, CURRENT_TIMESTAMP) ELSE cancelled_at END,
           tracking_code = $2,
           stock_restored = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [nextOrderStatus, nextTrackingCode || null, nextStockRestored, orderId],
      { client }
    );

    return formatOrderRow(updatedRes.rows[0]);
  });
}

const POST_APPROVAL_TERMINAL_STATUSES = new Set(['refunded', 'charged_back']);
const MANUAL_REFUND_LOCKED_REASONS = new Set([
  'admin_cancelled_without_api_refund',
  'late_approval_without_stock',
]);

/**
 * Aplica de forma atômica a transição de status do pagamento/pedido dentro de uma transação
 * com lock pessimista (`FOR UPDATE`), preservando idempotência e devolução única de estoque.
 */
async function applyPaymentStatusTransition({
  client,
  current,
  mpPaymentId = null,
  paymentStatus,
  paymentPayload = null,
  externalReference = undefined,
  totalAmount = undefined,
  paidAmount = undefined,
  currencyId = undefined,
}) {
  const existingPayload = parseJsonSafe(current.mp_payload ?? current.payment_payload, null);
  const incomingStatus = paymentStatus || current.payment_status;

  const integrity = validateOrderFinancialIntegrity(current, {
    externalReference,
    totalAmount,
    paidAmount,
    currencyId,
    incomingStatus,
  });

  if (!integrity.ok) {
    logger.error(
      'Orders',
      `Divergência financeira/referência bloqueada no pedido #${current.id} (${integrity.reasons.join(', ')}); confirmação automática suspensa para conciliação manual.`,
      integrity.details
    );
    const mismatchPayload = buildFinancialMismatchPayload(
      existingPayload,
      paymentPayload,
      integrity
    );
    const mismatchRes = await query(
      `UPDATE orders
       SET mp_payload = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [JSON.stringify(mismatchPayload), current.id],
      { client }
    );
    return formatOrderRow(mismatchRes.rows[0]);
  }

  let nextPaymentStatus = incomingStatus;
  let nextOrderStatus = current.order_status;
  let nextStockRestored = Boolean(current.stock_restored);
  let extraPayload = null;

  // Impede que notificação/consulta atrasada rebaixe estados finais (`approved`, `rejected`,
  // `cancelled`, `refunded`, `charged_back`).
  const isDowngradeFromApproved =
    current.payment_status === 'approved' && TRANSIENT_PAYMENT_STATUSES.has(incomingStatus);
  const isDowngradeFromTerminalFailure =
    (current.payment_status === 'rejected' || current.payment_status === 'cancelled') &&
    TRANSIENT_PAYMENT_STATUSES.has(incomingStatus);
  const isDowngradeFromPostApproval =
    POST_APPROVAL_TERMINAL_STATUSES.has(current.payment_status) &&
    (TRANSIENT_PAYMENT_STATUSES.has(incomingStatus) || incomingStatus === 'approved');
  if (isDowngradeFromApproved || isDowngradeFromTerminalFailure || isDowngradeFromPostApproval) {
    nextPaymentStatus = current.payment_status;
  }

  if (nextPaymentStatus === 'approved' && current.order_status === 'awaiting_payment') {
    nextOrderStatus = 'paid';
  } else if (nextPaymentStatus === 'approved' && current.order_status === 'cancelled') {
    const wasApprovedBeforeCancel =
      current.payment_status === 'approved' &&
      (!existingPayload?.manual_refund_reason ||
        MANUAL_REFUND_LOCKED_REASONS.has(existingPayload.manual_refund_reason));
    if (wasApprovedBeforeCancel) {
      extraPayload = {
        ...(extraPayload || {}),
        late_approval_ignored: true,
        late_approval_ignored_at: new Date().toISOString(),
      };
      logger.warn(
        'Orders',
        `Evento approved repetido para pedido #${current.id} já cancelado após pagamento; mantido cancelado, sem re-reserva de estoque e com estorno manual pendente.`
      );
    } else if (nextStockRestored && current.product_id) {
      const reReserve = await query(
        'UPDATE products SET stock = stock - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND stock >= $1 RETURNING stock',
        [current.quantity, current.product_id],
        { client }
      );
      if (reReserve.rows.length > 0) {
        nextOrderStatus = 'paid';
        nextStockRestored = false;
        extraPayload = {
          late_approval_recovered: true,
          late_approval_recovered_at: new Date().toISOString(),
        };
      } else {
        extraPayload = {
          needs_manual_refund: true,
          manual_refund_reason: 'late_approval_without_stock',
          late_approval_detected_at: new Date().toISOString(),
        };
        logger.error(
          'Orders',
          `Aprovação tardia para pedido cancelado #${current.id} sem estoque disponível; exige estorno manual no Mercado Pago.`
        );
      }
    } else if (!nextStockRestored) {
      nextOrderStatus = 'paid';
    }
  } else if (MP_FAILURE_STATUSES.has(nextPaymentStatus)) {
    const canAutoCancel =
      current.order_status === 'awaiting_payment' || current.order_status === 'paid';
    const postShipmentStatuses = ['preparing', 'shipped', 'delivered'];
    if (
      !canAutoCancel &&
      postShipmentStatuses.includes(current.order_status) &&
      current.payment_status !== nextPaymentStatus
    ) {
      extraPayload = {
        ...(extraPayload || {}),
        logistics_attention_required: true,
        logistics_attention_reason: `payment_${nextPaymentStatus}_while_${current.order_status}`,
        logistics_attention_at: new Date().toISOString(),
      };
      logger.warn(
        'Orders',
        `Estorno/contestação (${nextPaymentStatus}) no pedido #${current.id} em "${current.order_status}"; segure o envio e confirme a devolução ao Mercado Pago.`
      );
    }
    if (canAutoCancel) {
      nextOrderStatus = 'cancelled';
      if (current.product_id && !nextStockRestored) {
        await query(
          'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [current.quantity, current.product_id],
          { client }
        );
        nextStockRestored = true;
      }
    }
  }

  if (nextPaymentStatus === 'approved') {
    const hasVerifiedFields =
      (totalAmount !== undefined && totalAmount !== null) ||
      (paidAmount !== undefined && paidAmount !== null) ||
      Boolean(currencyId) ||
      Boolean(existingPayload?.financial_mismatch);
    if (hasVerifiedFields) {
      extraPayload = {
        ...(extraPayload || {}),
        ...(totalAmount !== undefined && totalAmount !== null
          ? { verified_total_amount: totalAmount }
          : {}),
        ...(paidAmount !== undefined && paidAmount !== null
          ? { verified_paid_amount: paidAmount }
          : {}),
        ...(currencyId ? { verified_currency_id: String(currencyId).trim().toUpperCase() } : {}),
        ...(existingPayload?.financial_mismatch
          ? {
              financial_mismatch: false,
              ...(existingPayload?.reconciliation_reason === 'financial_integrity_mismatch'
                ? { needs_manual_reconciliation: false, reconciliation_reason: null }
                : {}),
            }
          : {}),
      };
    }
  }

  const mergedPayload =
    paymentPayload || extraPayload
      ? { ...(existingPayload || {}), ...(paymentPayload || {}), ...(extraPayload || {}) }
      : existingPayload;

  const nextMpPaymentId =
    current.mp_payment_id || (mpPaymentId ? String(mpPaymentId) : null);

  const updatedRes = await query(
    `UPDATE orders
     SET payment_status = $1,
         order_status = $2::text,
         paid_at = CASE WHEN $2::text = 'paid' THEN COALESCE(paid_at, CURRENT_TIMESTAMP) ELSE paid_at END,
         cancelled_at = CASE WHEN $2::text = 'cancelled' THEN COALESCE(cancelled_at, CURRENT_TIMESTAMP) WHEN $2::text = 'paid' THEN NULL ELSE cancelled_at END,
         stock_restored = $3,
         mp_payload = $4,
         mp_payment_id = COALESCE(mp_payment_id, $5),
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $6
     RETURNING *`,
    [
      nextPaymentStatus,
      nextOrderStatus,
      nextStockRestored,
      mergedPayload ? JSON.stringify(mergedPayload) : null,
      nextMpPaymentId,
      current.id,
    ],
    { client }
  );

  return formatOrderRow(updatedRes.rows[0]);
}

/**
 * Sincroniza o status de pagamento de um pedido consultado ativamente no Mercado Pago.
 */
export async function syncOrderPaymentStatus(
  orderId,
  {
    mpPaymentId = null,
    paymentStatus,
    paymentPayload = null,
    externalReference = undefined,
    totalAmount = undefined,
    paidAmount = undefined,
    currencyId = undefined,
  }
) {
  return await transaction(async (client) => {
    const orderRes = await query(
      'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
      [orderId],
      { client }
    );
    const current = orderRes.rows[0];
    if (!current) {
      return null;
    }

    if (
      current.mp_payment_id &&
      mpPaymentId &&
      String(current.mp_payment_id) !== String(mpPaymentId)
    ) {
      return null;
    }

    return await applyPaymentStatusTransition({
      client,
      current,
      mpPaymentId,
      paymentStatus,
      paymentPayload,
      externalReference,
      totalAmount,
      paidAmount,
      currencyId,
    });
  });
}

/**
 * Processa um evento de webhook do Mercado Pago de forma idempotente.
 * Quando `mpPaymentId` é informado mas o pedido ainda não está visível na transação
 * (condição de corrida), NÃO grava `event_key` e sinaliza `orderNotFound: true`
 * para permitir retentativa do Mercado Pago sem queimar a chave idempotente.
 */
export async function processMercadoPagoWebhookEvent({
  eventId,
  eventType = 'payment',
  mpPaymentId,
  mpTransactionId = null,
  externalReference = null,
  totalAmount = undefined,
  paidAmount = undefined,
  currencyId = undefined,
  paymentStatus,
  paymentPayload = null,
}) {
  return await transaction(async (client) => {
    if (!mpPaymentId) {
      const insertEvent = await query(
        `INSERT INTO payment_webhook_events (event_key, mp_payment_id, action)
         VALUES ($1, $2, $3)
         ON CONFLICT (event_key) DO NOTHING
         RETURNING id`,
        [String(eventId), null, String(eventType || 'payment')],
        { client }
      );
      if (insertEvent.rows.length === 0) {
        return { duplicate: true, order: null, stockChanged: false };
      }
      return { duplicate: false, order: null, stockChanged: false };
    }

    const orderRes = await query(
      'SELECT * FROM orders WHERE mp_payment_id = $1 FOR UPDATE',
      [String(mpPaymentId)],
      { client }
    );
    let current = orderRes.rows[0];

    if (!current && mpTransactionId) {
      const txPattern = `%${String(mpTransactionId).trim()}%`;
      const txCandidates = await query(
        'SELECT * FROM orders WHERE mp_payload IS NOT NULL AND mp_payload LIKE $1 FOR UPDATE',
        [txPattern],
        { client }
      );
      current = txCandidates.rows.find((row) => {
        const parsed = parseJsonSafe(row.mp_payload ?? row.payment_payload, null);
        return parsed?.mp_transaction_id && String(parsed.mp_transaction_id) === String(mpTransactionId);
      });
    }

    // Fallback seguro para condição de corrida caso o webhook chegue antes de gravar mp_payment_id:
    // busca por external_reference numérico apenas se o pedido ainda não tiver outro mp_payment_id vinculado.
    if (!current && externalReference !== null && externalReference !== undefined) {
      const refStr = String(externalReference).trim();
      if (/^\d+$/.test(refStr)) {
        const refId = parseInt(refStr, 10);
        if (refId > 0) {
          const refRes = await query(
            'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
            [refId],
            { client }
          );
          const candidate = refRes.rows[0];
          if (
            candidate &&
            (!candidate.mp_payment_id || String(candidate.mp_payment_id) === String(mpPaymentId))
          ) {
            current = candidate;
          }
        }
      }
    }

    if (!current) {
      return { duplicate: false, order: null, orderNotFound: true, stockChanged: false };
    }

    const insertEvent = await query(
      `INSERT INTO payment_webhook_events (event_key, mp_payment_id, action)
       VALUES ($1, $2, $3)
       ON CONFLICT (event_key) DO NOTHING
       RETURNING id`,
      [String(eventId), String(mpPaymentId), String(eventType || 'payment')],
      { client }
    );

    if (insertEvent.rows.length === 0) {
      return { duplicate: true, order: null, stockChanged: false };
    }

    const previousStockRestored = Boolean(current.stock_restored);
    const updatedOrder = await applyPaymentStatusTransition({
      client,
      current,
      mpPaymentId,
      paymentStatus,
      paymentPayload,
      externalReference,
      totalAmount,
      paidAmount,
      currencyId,
    });

    return {
      duplicate: false,
      order: updatedOrder,
      stockChanged: previousStockRestored !== Boolean(updatedOrder.stock_restored),
      ...(updatedOrder?.payment_payload?.financial_mismatch ? { financialMismatch: true } : {}),
    };
  });
}

function clampNumericOption(rawValue, fallback, min, max) {
  const num = Number(rawValue);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(num)));
}

function resolveTtlMinutesForMethod(paymentMethod, { pixMaxAgeMinutes, ticketMaxAgeMinutes, defaultMaxAgeMinutes }) {
  const method = String(paymentMethod || '').trim().toLowerCase();
  if (method === 'pix') return pixMaxAgeMinutes;
  if (method === 'ticket' || method === 'bolbradesco' || method === 'boleto') return ticketMaxAgeMinutes;
  return defaultMaxAgeMinutes;
}

function evaluateOrderExpiration(row, payload, { nowMs, pixMaxAgeMinutes, ticketMaxAgeMinutes, defaultMaxAgeMinutes }) {
  if (payload?.date_of_expiration) {
    const expMs = Date.parse(payload.date_of_expiration);
    if (Number.isFinite(expMs) && expMs <= nowMs) {
      return { expired: true, reason: 'gateway_expiration' };
    }
  }

  const ttlMinutes = resolveTtlMinutesForMethod(row.payment_method, {
    pixMaxAgeMinutes,
    ticketMaxAgeMinutes,
    defaultMaxAgeMinutes,
  });
  const createdMs = row.created_at ? Date.parse(row.created_at) : NaN;
  if (Number.isFinite(createdMs) && nowMs - createdMs >= ttlMinutes * 60_000) {
    return { expired: true, reason: 'age_ttl' };
  }

  return { expired: false, reason: null };
}

/**
 * Expira pedidos `awaiting_payment` abandonados além do prazo, reconciliando antes com o
 * Mercado Pago quando `reconcilePayment` estiver disponível para impedir falso cancelamento.
 */
export async function expireAbandonedOrders({
  pixMaxAgeMinutes = 1440,
  ticketMaxAgeMinutes = 7200,
  defaultMaxAgeMinutes = 1440,
  limit = 50,
  dryRun = false,
  now = new Date(),
  reconcilePayment = null,
  cancelPayment = null,
} = {}) {
  const safePixMinutes = clampNumericOption(pixMaxAgeMinutes, 1440, 5, 43200);
  const safeTicketMinutes = clampNumericOption(ticketMaxAgeMinutes, 7200, 60, 43200);
  const safeDefaultMinutes = clampNumericOption(defaultMaxAgeMinutes, 1440, 5, 43200);
  const safeLimit = clampNumericOption(limit, 50, 1, 200);
  // A varredura pode ir além de `limit` candidatos (sem nunca ultrapassar um teto)
  // porque boletos ainda válidos não podem ocupar o lote e esconder PIX vencidos.
  const maxScanned = Math.max(safeLimit * 20, safeLimit);
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();

  const summary = {
    dryRun: Boolean(dryRun),
    checkedCount: 0,
    expiredCount: 0,
    reconciledToPaidCount: 0,
    keptPendingCount: 0,
    reconciledTerminalCount: 0,
    cancelledCount: 0,
    cancelledOrderIds: [],
    skippedCount: 0,
    errorCount: 0,
    expiredOrderIds: [],
    reconciledOrderIds: [],
    errors: [],
  };

  let cursor = null;
  let scannedCount = 0;
  let actionableCount = 0;

  while (scannedCount < maxScanned && actionableCount < safeLimit) {
    const params = [safeLimit];
    let cursorFilter = '';
    if (cursor) {
      params.push(cursor.created_at, cursor.id);
      cursorFilter = ' AND (created_at, id) > ($2::timestamptz, $3::int)';
    }

    const { rows } = await query(
      `SELECT id, product_id, quantity, payment_method, payment_status, order_status,
              stock_restored, mp_payment_id, mp_payload, created_at
       FROM orders
       WHERE order_status = 'awaiting_payment'
         AND payment_status IN ('pending', 'in_process', 'authorized')
         AND stock_restored = false${cursorFilter}
       ORDER BY created_at ASC, id ASC
       LIMIT $1`,
      params
    );

    if (rows.length === 0) {
      break;
    }

    scannedCount += rows.length;
    const lastRow = rows[rows.length - 1];
    cursor = { created_at: lastRow.created_at, id: lastRow.id };

    for (const row of rows) {
      const payload = parseJsonSafe(row.mp_payload ?? row.payment_payload, {}) || {};
      const evaluation = evaluateOrderExpiration(row, payload, {
        nowMs,
        pixMaxAgeMinutes: safePixMinutes,
        ticketMaxAgeMinutes: safeTicketMinutes,
        defaultMaxAgeMinutes: safeDefaultMinutes,
      });

      if (!evaluation.expired) {
        continue;
      }

      if (summary.dryRun) {
        summary.expiredCount += 1;
        summary.expiredOrderIds.push(row.id);
        actionableCount += 1;
        continue;
      }

      if (
        !row.mp_payment_id &&
        (typeof reconcilePayment === 'function' || typeof cancelPayment === 'function')
      ) {
        if (!payload.orphan_missing_mp_payment_id || !payload.needs_manual_reconciliation) {
          const orphanPayload = {
            ...payload,
            orphan_missing_mp_payment_id: true,
            orphan_detected_at: payload.orphan_detected_at || new Date().toISOString(),
            needs_manual_reconciliation: true,
          };
          await query('UPDATE orders SET mp_payload = $2 WHERE id = $1', [
            row.id,
            JSON.stringify(orphanPayload),
          ]);
        }
        logger.error(
          'Orders',
          `Pedido #${row.id} vencido sem mp_payment_id; bloqueada expiração automática para conciliação manual (external_reference: ${row.id}).`
        );
        summary.errorCount += 1;
        summary.errors.push({
          orderId: row.id,
          stage: 'missing_mp_payment_id',
          message: 'Pedido expirado sem mp_payment_id; conciliação manual necessária.',
        });
        continue;
      }

      if (
        typeof reconcilePayment === 'function' &&
        row.mp_payment_id &&
        !String(row.mp_payment_id).startsWith('mp_')
      ) {
        let details;
        try {
          // Sem `eventType` fixo: a autodetecção de `fetchMercadoPagoPaymentDetails`
          // distingue Orders (`ORD...`) de pagamentos legados numéricos.
          details = await reconcilePayment(row.mp_payment_id);
        } catch (err) {
          summary.errorCount += 1;
          summary.errors.push({
            orderId: row.id,
            message: err?.message || 'Falha ao consultar Mercado Pago antes da expiração',
          });
          continue;
        }

        const reconciledStatus = details?.paymentStatus;
        if (!reconciledStatus) {
          summary.errorCount += 1;
          summary.errors.push({
            orderId: row.id,
            message: 'Consulta ao Mercado Pago não retornou status de pagamento',
          });
          continue;
        }

        const reconciledPayload = {
          status_detail: details.statusDetail || null,
          mp_order_status: details.mpOrderStatus || null,
          ...(details.transactionId ? { mp_transaction_id: details.transactionId } : {}),
          reconciled_before_expiration: true,
        };

        if (reconciledStatus === 'approved') {
          const reconciled = await syncOrderPaymentStatus(row.id, {
            mpPaymentId: row.mp_payment_id || null,
            paymentStatus: 'approved',
            paymentPayload: reconciledPayload,
            ...buildFinancialSyncFields(details),
          });
          if (reconciled?.payment_payload?.financial_mismatch) {
            summary.errorCount += 1;
            summary.errors.push({
              orderId: row.id,
              stage: 'financial_mismatch',
              message:
                'Divergência financeira/referência detectada na reconciliação; pedido retido para conciliação manual.',
            });
            actionableCount += 1;
            continue;
          }
          summary.reconciledToPaidCount += 1;
          summary.reconciledOrderIds.push(row.id);
          actionableCount += 1;
          continue;
        }

        // Pagamento em análise antifraude ou aguardando captura continua válido:
        // atualiza metadados e nunca cancela/devolve estoque.
        if (reconciledStatus === 'in_process' || reconciledStatus === 'authorized') {
          await syncOrderPaymentStatus(row.id, {
            mpPaymentId: row.mp_payment_id || null,
            paymentStatus: reconciledStatus,
            paymentPayload: { ...reconciledPayload, kept_pending: true },
          });
          summary.keptPendingCount += 1;
          actionableCount += 1;
          continue;
        }

        // Status terminal real (`rejected`, `cancelled`, `refunded`, `charged_back`)
        // é preservado pela máquina de estados em vez de virar 'cancelled' genérico.
        if (MP_FAILURE_STATUSES.has(reconciledStatus)) {
          const reconciled = await syncOrderPaymentStatus(row.id, {
            mpPaymentId: row.mp_payment_id || null,
            paymentStatus: reconciledStatus,
            paymentPayload: reconciledPayload,
          });
          if (reconciled) {
            summary.reconciledTerminalCount += 1;
          } else {
            summary.skippedCount += 1;
          }
          actionableCount += 1;
          continue;
        }
        // `pending` segue para a expiração: o gateway confirma que não há cobrança
        // em andamento, apenas um pedido abandonado.
      }

      // Cancelamento ativo no gateway antes de devolver o estoque local. Se o
      // cancelamento falhar, o pedido permanece pendente (fail-closed) para a próxima
      // execução; devolver estoque com a Order ainda pagável criaria overselling.
      let gatewayCancellation = null;
      if (
        typeof cancelPayment === 'function' &&
        row.mp_payment_id &&
        !String(row.mp_payment_id).startsWith('mp_')
      ) {
        try {
          gatewayCancellation = await cancelPayment(row.mp_payment_id, { orderId: row.id });
        } catch (err) {
          summary.errorCount += 1;
          summary.errors.push({
            orderId: row.id,
            stage: 'cancel',
            message: err?.message || 'Falha ao cancelar pedido no Mercado Pago',
          });
          continue;
        }

        const cancelStatus = gatewayCancellation?.paymentStatus;
        if (!cancelStatus) {
          summary.errorCount += 1;
          summary.errors.push({
            orderId: row.id,
            stage: 'cancel',
            message: 'Cancelamento no Mercado Pago não retornou status de pagamento',
          });
          continue;
        }

        if (cancelStatus === 'approved') {
          const reconciled = await syncOrderPaymentStatus(row.id, {
            mpPaymentId: row.mp_payment_id || null,
            paymentStatus: 'approved',
            paymentPayload: {
              status_detail: gatewayCancellation.statusDetail || null,
              mp_order_status: gatewayCancellation.mpOrderStatus || null,
              reconciled_before_expiration: true,
              gateway_cancelled: false,
            },
            ...buildFinancialSyncFields(gatewayCancellation),
          });
          if (reconciled?.payment_payload?.financial_mismatch) {
            summary.errorCount += 1;
            summary.errors.push({
              orderId: row.id,
              stage: 'financial_mismatch',
              message:
                'Divergência financeira/referência detectada no cancelamento/reconciliação; pedido retido para conciliação manual.',
            });
            actionableCount += 1;
            continue;
          }
          summary.reconciledToPaidCount += 1;
          summary.reconciledOrderIds.push(row.id);
          actionableCount += 1;
          continue;
        }

        if (cancelStatus === 'in_process' || cancelStatus === 'authorized') {
          await syncOrderPaymentStatus(row.id, {
            mpPaymentId: row.mp_payment_id || null,
            paymentStatus: cancelStatus,
            paymentPayload: {
              status_detail: gatewayCancellation.statusDetail || null,
              mp_order_status: gatewayCancellation.mpOrderStatus || null,
              reconciled_before_expiration: true,
              gateway_cancelled: false,
              kept_pending: true,
            },
          });
          summary.keptPendingCount += 1;
          actionableCount += 1;
          continue;
        }

        // `refunded`/`charged_back`/`rejected` retornados pelo cancelamento são
        // terminais reais: preserva o status em vez de gravar `cancelled` genérico.
        if (MP_FAILURE_STATUSES.has(cancelStatus) && cancelStatus !== 'cancelled') {
          const reconciled = await syncOrderPaymentStatus(row.id, {
            mpPaymentId: row.mp_payment_id || null,
            paymentStatus: cancelStatus,
            paymentPayload: {
              status_detail: gatewayCancellation.statusDetail || null,
              mp_order_status: gatewayCancellation.mpOrderStatus || null,
              reconciled_before_expiration: true,
            },
          });
          if (reconciled) {
            summary.reconciledTerminalCount += 1;
          } else {
            summary.skippedCount += 1;
          }
          actionableCount += 1;
          continue;
        }

        if (cancelStatus !== 'cancelled') {
          summary.errorCount += 1;
          summary.errors.push({
            orderId: row.id,
            stage: 'cancel',
            message: `Cancelamento no Mercado Pago retornou status inesperado: ${cancelStatus}`,
          });
          continue;
        }

      }

      const txOutcome = await transaction(async (client) => {
        const currentRes = await query(
          'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
          [row.id],
          { client }
        );
        const current = currentRes.rows[0];
        if (
          !current ||
          current.order_status !== 'awaiting_payment' ||
          current.stock_restored ||
          !TRANSIENT_PAYMENT_STATUSES.has(current.payment_status)
        ) {
          return { skipped: true };
        }

        if (current.product_id) {
          await query(
            'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [current.quantity, current.product_id],
            { client }
          );
        }

        const currentPayload = parseJsonSafe(current.mp_payload ?? current.payment_payload, {}) || {};
        const expiredPayload = {
          ...currentPayload,
          expired_automatically: true,
          expired_at: new Date(nowMs).toISOString(),
          expiration_reason: evaluation.reason,
          ...(gatewayCancellation
            ? {
                gateway_cancelled: true,
                gateway_cancelled_at:
                  gatewayCancellation.cancelledAt || new Date(nowMs).toISOString(),
                gateway_cancel_mode: gatewayCancellation.cancelMode || null,
              }
            : {}),
          error_reason: 'Pedido expirado automaticamente por ausência de confirmação de pagamento.',
        };

        await query(
          `UPDATE orders
           SET payment_status = 'cancelled',
               order_status = 'cancelled',
               cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP),
               stock_restored = true,
               mp_payload = $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [JSON.stringify(expiredPayload), current.id],
          { client }
        );

        return { skipped: false };
      });

      if (txOutcome?.skipped) {
        summary.skippedCount += 1;
        // O gateway já cancelou, mas o pedido mudou de estado antes da transação
        // local (por exemplo, pagamento confirmado em paralelo). Não devolve estoque
        // nem marca como expirado; sinaliza para reconciliação manual.
        if (gatewayCancellation) {
          summary.errorCount += 1;
          summary.errors.push({
            orderId: row.id,
            stage: 'cancel_after_state_change',
            message:
              'Order cancelada no Mercado Pago, mas o pedido mudou de estado antes da expiração local; reconciliar manualmente.',
          });
        }
      } else {
        summary.expiredCount += 1;
        summary.expiredOrderIds.push(row.id);
        if (gatewayCancellation) {
          summary.cancelledCount += 1;
          summary.cancelledOrderIds.push(row.id);
        }
      }
      actionableCount += 1;
    }

    if (rows.length < safeLimit) {
      break;
    }
  }

  summary.checkedCount = scannedCount;
  return summary;
}
