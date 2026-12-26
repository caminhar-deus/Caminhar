/**
 * Testes de Integração com Banco Real (PostgreSQL) — Pedidos e Webhooks (`orders` / `payment_webhook_events`).
 *
 * Valida queries SQL reais, colunas canônicas da migração 023 (`shipping_address`,
 * `mp_payload`, `mp_payment_id`, `stock_restored`, `event_key`, `action`), locks
 * transacionais (`SELECT ... FOR UPDATE`), reserva e devolução atômica de estoque,
 * paginação/busca administrativa com `JOIN customers` e idempotência de webhooks
 * contra um container PostgreSQL via Testcontainers, prevenindo regressões de
 * schema drift (ADR-0039, ADR-0041).
 *
 * Para executar: npm run test:db:container
 * Requer: Docker disponível
 */
import { jest, describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from '@jest/globals';
import { createTestDb, applyMigrations, withTransaction, isDockerAvailable } from '../../helpers/db-test.js';
import {
  createInternalOrder,
  findOrderByIdempotencyKey,
  attachOrderPaymentInfo,
  cancelFailedCheckoutOrder,
  expireAbandonedOrders,
  getCustomerOrders,
  getCustomerOrderById,
  claimOrderForRefund,
  releaseOrderRefundClaim,
  getAdminOrders,
  updateAdminOrder,
  syncOrderPaymentStatus,
  processMercadoPagoWebhookEvent,
} from '../../../lib/domain/orders.js';

let mockDbQuery = null;
let mockDbTransaction = null;

jest.mock('../../../lib/infra/db.js', () => ({
  query: (...args) => {
    if (typeof mockDbQuery !== 'function') {
      return Promise.reject(new Error('mockDbQuery não configurado para este teste'));
    }
    return mockDbQuery(...args);
  },
  transaction: (...args) => {
    if (typeof mockDbTransaction !== 'function') {
      return Promise.reject(new Error('mockDbTransaction não configurado para este teste'));
    }
    return mockDbTransaction(...args);
  },
}));

let pool;
let tx;

beforeAll(async () => {
  if (!isDockerAvailable()) {
    return;
  }
  pool = createTestDb();
  await applyMigrations();
});

afterAll(async () => {
  if (tx && typeof tx.rollback === 'function') {
    try { await tx.rollback(); } catch { /* rollback de segurança */ }
  }
  if (pool) {
    await pool.end();
  }
});

beforeEach(async () => {
  if (!pool) return;
  tx = await withTransaction(pool);
  mockDbQuery = (text, params) => tx.query(text, params);
  mockDbTransaction = async (callback) => callback(tx);
});

afterEach(async () => {
  mockDbQuery = null;
  mockDbTransaction = null;
  if (tx) {
    await tx.rollback();
  }
});

/**
 * Helper para criar um cliente diretamente na transação do teste.
 */
async function insertTestCustomer(overrides = {}) {
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const defaults = {
    name: 'Cliente de Teste',
    email: `cliente.${unique}@exemplo.com`,
    phone: '11999990000',
  };
  const data = { ...defaults, ...overrides };
  const result = await tx.query(
    `INSERT INTO customers (name, email, phone)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [data.name, data.email, data.phone]
  );
  return result.rows[0];
}

/**
 * Helper para criar um produto na transação do teste.
 */
async function insertTestProduct(overrides = {}) {
  const defaults = {
    name: 'Terço de Madeira',
    price: '45.00',
    image_url: JSON.stringify([`https://example.com/img/terco-${Date.now()}.jpg`]),
    description: 'Terço artesanal.',
    category: 'tercos',
    published: true,
    modality: 'internal',
    stock: 10,
    shipping_type: 'fixed',
    shipping_cost: '12.50',
    link: null,
  };
  const data = { ...defaults, ...overrides };
  const result = await tx.query(
    `INSERT INTO products (name, price, image_url, description, category, published, modality, stock, shipping_type, shipping_cost, link)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      data.name,
      data.price,
      data.image_url,
      data.description,
      data.category,
      data.published,
      data.modality,
      data.stock,
      data.shipping_type,
      data.shipping_cost,
      data.link,
    ]
  );
  return result.rows[0];
}

/**
 * describeIf condicional: só executa testes se Docker estiver disponível.
 */
const describeIf = isDockerAvailable() ? describe : describe.skip;

describeIf('Pedidos e Webhooks (orders) — Integração com PostgreSQL Real', () => {
  it('createInternalOrder reserva estoque atomicamente (SELECT ... FOR UPDATE) e persiste shipping_address como TEXT JSON', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({
      name: 'Bíblia Sagrada Pastoral',
      price: '80.00',
      stock: 5,
      shipping_type: 'fixed',
      shipping_cost: '15.00',
    });

    const address = {
      cep: '01310-100',
      street: 'Av. Paulista',
      number: '1000',
      city: 'São Paulo',
      state: 'SP',
    };

    const order = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 2,
      deliveryAddress: address,
      paymentMethod: 'pix',
    });

    expect(order).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        customer_id: customer.id,
        product_id: product.id,
        product_name: 'Bíblia Sagrada Pastoral',
        unit_price: 80,
        quantity: 2,
        shipping_type: 'fixed',
        shipping_cost: 15,
        total_amount: 175,
        payment_method: 'pix',
        payment_status: 'pending',
        order_status: 'awaiting_payment',
        stock_restored: false,
        paid_at: null,
        cancelled_at: null,
        delivery_address: address,
      })
    );

    const updatedProduct = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(updatedProduct.rows[0].stock).toBe(3);

    const rawOrder = await tx.query('SELECT shipping_address FROM orders WHERE id = $1', [order.id]);
    expect(typeof rawOrder.rows[0].shipping_address).toBe('string');
    expect(JSON.parse(rawOrder.rows[0].shipping_address)).toEqual(address);
  });

  it('createInternalOrder rejeita produto inexistente, rascunho, externo ou com estoque insuficiente', async () => {
    const customer = await insertTestCustomer();
    const externalProduct = await insertTestProduct({
      modality: 'external',
      link: 'https://shopee.com.br/item',
      stock: 10,
    });
    const lowStockProduct = await insertTestProduct({ stock: 1 });

    await expect(
      createInternalOrder({
        customerId: customer.id,
        productId: 99999999,
        quantity: 1,
        deliveryAddress: {},
        paymentMethod: 'pix',
      })
    ).rejects.toThrow('PRODUCT_NOT_FOUND');

    await expect(
      createInternalOrder({
        customerId: customer.id,
        productId: externalProduct.id,
        quantity: 1,
        deliveryAddress: {},
        paymentMethod: 'pix',
      })
    ).rejects.toThrow('PRODUCT_NOT_INTERNAL');

    await expect(
      createInternalOrder({
        customerId: customer.id,
        productId: lowStockProduct.id,
        quantity: 2,
        deliveryAddress: {},
        paymentMethod: 'pix',
      })
    ).rejects.toThrow('INSUFFICIENT_STOCK');
  });

  it('persiste idempotency_key sob índice único por cliente e devolve replay sem nova reserva de estoque', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 5 });
    const idempotencyKey = `chk_db_${Date.now()}`;

    const order = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
      idempotencyKey,
    });
    expect(order.idempotency_key).toBeUndefined();
    const storedKey = await tx.query('SELECT idempotency_key FROM orders WHERE id = $1', [order.id]);
    expect(storedKey.rows[0].idempotency_key).toBe(idempotencyKey);

    const found = await findOrderByIdempotencyKey(customer.id, idempotencyKey);
    expect(found.id).toBe(order.id);

    // Mesma chave no mesmo cliente: o índice único resolve a corrida e devolve o pedido.
    // O harness roda tudo em uma transação externa; o savepoint reproduz o ROLLBACK
    // que `lib/infra/db.js` faz em produção antes do catch de replay.
    let savepointCounter = 0;
    mockDbTransaction = async (callback) => {
      const savepoint = `sp_idem_${++savepointCounter}`;
      await tx.query(`SAVEPOINT ${savepoint}`);
      try {
        const result = await callback(tx);
        await tx.query(`RELEASE SAVEPOINT ${savepoint}`);
        return result;
      } catch (error) {
        await tx.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
        throw error;
      }
    };

    const replay = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
      idempotencyKey,
    });
    expect(replay.id).toBe(order.id);
    expect(replay.idempotencyReplay).toBe(true);

    mockDbTransaction = async (callback) => callback(tx);

    const stock = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(stock.rows[0].stock).toBe(4);

    // A mesma chave em outro cliente é permitida (escopo por customer_id)
    const otherCustomer = await insertTestCustomer();
    const otherOrder = await createInternalOrder({
      customerId: otherCustomer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
      idempotencyKey,
    });
    expect(otherOrder.id).not.toBe(order.id);
  });

  it('attachOrderPaymentInfo grava mp_payment_id e mp_payload (com normalização de ticket_url), e devolve estoque uma única vez em falha imediata', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 10 });

    const order1 = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 3,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'bolbradesco',
    });

    const attachedPending = await attachOrderPaymentInfo(order1.id, {
      mpPaymentId: `ORD-BOL-${Date.now()}`,
      mpPreferenceId: 'PREF-123',
      paymentStatus: 'pending',
      paymentPayload: {
        ticket_url: 'https://www.mercadopago.com.br/payments/12345/ticket?caller_id=1',
        digitable_line: '23793.38128',
      },
    });

    expect(attachedPending.payment_status).toBe('pending');
    expect(attachedPending.order_status).toBe('awaiting_payment');
    expect(attachedPending.payment_payload.mp_preference_id).toBe('PREF-123');
    expect(attachedPending.payment_payload.digitable_line).toBe('23793.38128');

    // Segundo pedido: recusa imediata do cartão restaura as 2 unidades reservadas
    const order2 = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 2,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'credit_card',
    });

    const stockDuringOrder2 = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(stockDuringOrder2.rows[0].stock).toBe(5); // 10 - 3 - 2

    const rejected = await attachOrderPaymentInfo(order2.id, {
      mpPaymentId: `ORD-REJ-${Date.now()}`,
      paymentStatus: 'rejected',
      paymentPayload: { status_detail: 'cc_rejected_bad_filled_security_code' },
    });

    expect(rejected.payment_status).toBe('rejected');
    expect(rejected.order_status).toBe('cancelled');
    expect(rejected.stock_restored).toBe(true);
    expect(rejected.cancelled_at).toBeTruthy();
    expect(rejected.paid_at).toBeNull();

    const stockAfterReject = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(stockAfterReject.rows[0].stock).toBe(7); // devolveu apenas as 2 unidades de order2
  });

  it('cancelFailedCheckoutOrder cancela o pedido, grava error_reason em mp_payload e devolve o estoque sem duplicar', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 6 });

    const order = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 4,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
      idempotencyKey: `chk_failed_${Date.now()}`,
    });

    const cancelled = await cancelFailedCheckoutOrder(order.id, 'Timeout na Orders API');
    expect(cancelled.payment_status).toBe('cancelled');
    expect(cancelled.order_status).toBe('cancelled');
    expect(cancelled.stock_restored).toBe(true);
    expect(cancelled.cancelled_at).toBeTruthy();
    expect(cancelled.idempotency_key).toBeUndefined();
    const storedKey = await tx.query('SELECT idempotency_key FROM orders WHERE id = $1', [order.id]);
    expect(storedKey.rows[0].idempotency_key).toBeNull();
    expect(cancelled.payment_payload.error_reason).toBe('Timeout na Orders API');

    // Chamada repetida é idempotente e não soma estoque de novo
    await cancelFailedCheckoutOrder(order.id, 'Segunda chamada');
    const stockRes = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(stockRes.rows[0].stock).toBe(6);
  });

  it('getCustomerOrders, getCustomerOrderById, getAdminOrders e updateAdminOrder executam JOINs reais e filtros ILIKE', async () => {
    const customerA = await insertTestCustomer({
      name: 'Bento XVI',
      email: `bento.${Date.now()}@exemplo.com`,
    });
    const customerB = await insertTestCustomer({
      name: 'Francisco Assis',
      email: `francisco.${Date.now()}@exemplo.com`,
    });
    const product = await insertTestProduct({
      name: 'Medalha Milagrosa',
      price: '25.00',
      stock: 20,
    });

    const orderA = await createInternalOrder({
      customerId: customerA.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { city: 'Vaticano' },
      paymentMethod: 'pix',
    });
    const orderB = await createInternalOrder({
      customerId: customerB.id,
      productId: product.id,
      quantity: 2,
      deliveryAddress: { city: 'Assis' },
      paymentMethod: 'credit_card',
    });

    // Consulta individual escopada ao cliente dono do pedido
    const foundA = await getCustomerOrderById(orderA.id, customerA.id);
    expect(foundA).not.toBeNull();
    expect(foundA.id).toBe(orderA.id);
    expect(foundA.product_image_url).toBe(product.image_url);

    const crossCustomerLookup = await getCustomerOrderById(orderA.id, customerB.id);
    expect(crossCustomerLookup).toBeNull();

    const listA = await getCustomerOrders(customerA.id);
    expect(listA.map((o) => o.id)).toEqual([orderA.id]);

    // Listagem administrativa com JOIN customers e filtro search ILIKE
    const adminFiltered = await getAdminOrders({
      page: 1,
      limit: 10,
      search: 'Francisco Assis',
      paymentMethod: 'credit_card',
    });
    expect(adminFiltered.pagination.total).toBe(1);
    expect(adminFiltered.data[0].id).toBe(orderB.id);
    expect(adminFiltered.data[0].customer_name).toBe('Francisco Assis');
    expect(adminFiltered.data[0].customer_email).toBe(customerB.email);

    // Atualização logística e cancelamento administrativo devolvendo estoque
    const shipped = await updateAdminOrder(orderA.id, {
      orderStatus: 'shipped',
      trackingCode: 'BR123456789LP',
    });
    expect(shipped.order_status).toBe('shipped');
    expect(shipped.tracking_code).toBe('BR123456789LP');
    expect(shipped.stock_restored).toBe(false);

    const adminCancelled = await updateAdminOrder(orderB.id, {
      orderStatus: 'cancelled',
    });
    expect(adminCancelled.order_status).toBe('cancelled');
    expect(adminCancelled.stock_restored).toBe(true);

    const stockRes = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(stockRes.rows[0].stock).toBe(19); // 20 - 1 (orderA enviado) - 2 + 2 (orderB cancelado)
  });

  it('processMercadoPagoWebhookEvent e syncOrderPaymentStatus garantem idempotência por event_key, fallback por externalReference e proteção contra downgrade', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 10 });

    const order = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
    });

    const mpId = `ORD-WH-${Date.now()}`;
    const eventKey1 = `evt-approve-${Date.now()}`;

    // Webhook chega antes de mp_payment_id estar gravado -> localiza pedido via externalReference (order.id)
    const firstProcess = await processMercadoPagoWebhookEvent({
      eventId: eventKey1,
      eventType: 'order.processed',
      mpPaymentId: mpId,
      externalReference: String(order.id),
      paymentStatus: 'approved',
      paymentPayload: {
        status_detail: 'accredited',
        ticket_url: 'https://www.mercadopago.com.br/staging/payments/999/ticket',
      },
    });

    expect(firstProcess.duplicate).toBe(false);
    expect(firstProcess.order).not.toBeNull();
    expect(firstProcess.order.payment_status).toBe('approved');
    expect(firstProcess.order.order_status).toBe('paid');
    expect(firstProcess.order.paid_at).toBeTruthy();
    expect(firstProcess.order.cancelled_at).toBeNull();
    expect(firstProcess.order.mp_payment_id).toBe(mpId);
    // Verifica normalização automática de /staging/payments/ -> /sandbox/payments/
    expect(firstProcess.order.payment_payload.ticket_url).toBe(
      'https://www.mercadopago.com.br/sandbox/payments/999/ticket'
    );

    // Reenvio do mesmo event_key é ignorado por ON CONFLICT (event_key) DO NOTHING
    const duplicateProcess = await processMercadoPagoWebhookEvent({
      eventId: eventKey1,
      eventType: 'order.processed',
      mpPaymentId: mpId,
      paymentStatus: 'approved',
    });
    expect(duplicateProcess).toEqual({ duplicate: true, order: null, stockChanged: false });

    // Tentativa de rebaixar pedido já 'approved' para 'pending' via reconciliação ativa é bloqueada
    const afterTransientSync = await syncOrderPaymentStatus(order.id, {
      mpPaymentId: mpId,
      paymentStatus: 'pending',
      paymentPayload: { sync_checked: true },
    });
    expect(afterTransientSync.payment_status).toBe('approved');
    expect(afterTransientSync.order_status).toBe('paid');
    expect(afterTransientSync.payment_payload.sync_checked).toBe(true);
    expect(afterTransientSync.payment_payload.status_detail).toBe('accredited');
  });

  it('preserva event_key em corrida de webhook, protege refunded contra downgrade e bloqueia reabertura de pedido cancelado', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 5 });
    const order = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 2,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
    });

    const raceEventKey = `evt-race-${Date.now()}`;
    const raceMpId = `ORD-RACE-${Date.now()}`;

    // Webhook chega antes de mp_payment_id/externalReference existir -> não queima event_key
    const raceRes = await processMercadoPagoWebhookEvent({
      eventId: raceEventKey,
      eventType: 'order.processed',
      mpPaymentId: raceMpId,
      paymentStatus: 'approved',
    });
    expect(raceRes).toEqual({
      duplicate: false,
      order: null,
      orderNotFound: true,
      stockChanged: false,
    });

    // Retry com o mesmo eventKey após attach/externalReference é processado normalmente
    const retryRes = await processMercadoPagoWebhookEvent({
      eventId: raceEventKey,
      eventType: 'order.processed',
      mpPaymentId: raceMpId,
      externalReference: String(order.id),
      paymentStatus: 'approved',
    });
    expect(retryRes.duplicate).toBe(false);
    expect(retryRes.order.order_status).toBe('paid');

    // Estorno seguido de webhook atrasado 'approved' não faz downgrade e bloqueia reabertura manual
    const refunded = await processMercadoPagoWebhookEvent({
      eventId: `evt-refund-${Date.now()}`,
      eventType: 'order.refunded',
      mpPaymentId: raceMpId,
      paymentStatus: 'refunded',
    });
    expect(refunded.order.payment_status).toBe('refunded');
    expect(refunded.order.order_status).toBe('cancelled');
    expect(refunded.order.stock_restored).toBe(true);
    expect(refunded.order.cancelled_at).toBeTruthy();

    const lateApprovedAfterRefund = await processMercadoPagoWebhookEvent({
      eventId: `evt-late-refund-${Date.now()}`,
      eventType: 'order.processed',
      mpPaymentId: raceMpId,
      paymentStatus: 'approved',
    });
    expect(lateApprovedAfterRefund.order.payment_status).toBe('refunded');
    expect(lateApprovedAfterRefund.order.order_status).toBe('cancelled');

    await expect(updateAdminOrder(order.id, { orderStatus: 'paid' })).rejects.toThrow(
      'ORDER_CANCELLED_CANNOT_REOPEN'
    );
  });

  it('claimOrderForRefund, releaseOrderRefundClaim, updateAdminOrder e expireAbandonedOrders funcionam contra o schema real', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 10 });

    const paidOrder = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 2,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
    });
    await attachOrderPaymentInfo(paidOrder.id, {
      mpPaymentId: `ORD-DB-REF-${Date.now()}`,
      paymentStatus: 'approved',
      paymentPayload: { status_detail: 'accredited', needs_manual_refund: true },
    });

    const firstClaim = await claimOrderForRefund(paidOrder.id, { claimedBy: 'admin' });
    expect(firstClaim.ok).toBe(true);
    expect(firstClaim.order.payment_payload.refund_in_progress).toBe(true);

    const concurrentClaim = await claimOrderForRefund(paidOrder.id, { claimedBy: 'admin2' });
    expect(concurrentClaim).toMatchObject({ ok: false, reason: 'REFUND_IN_PROGRESS' });

    const released = await releaseOrderRefundClaim(paidOrder.id, { errorMessage: 'MP_TEMP_ERR' });
    expect(released.payment_payload.refund_in_progress).toBe(false);
    expect(released.payment_payload.last_refund_error).toBe('MP_TEMP_ERR');

    const reClaim = await claimOrderForRefund(paidOrder.id, { claimedBy: 'admin' });
    expect(reClaim.ok).toBe(true);

    const refunded = await updateAdminOrder(paidOrder.id, {
      orderStatus: 'cancelled',
      refundResult: {
        refundMode: 'sandbox',
        mpOrderStatus: 'refunded',
        statusDetail: 'refunded',
        refundedBy: 'admin',
      },
    });
    expect(refunded.payment_status).toBe('refunded');
    expect(refunded.order_status).toBe('cancelled');
    expect(refunded.stock_restored).toBe(true);
    expect(refunded.payment_payload.needs_manual_refund).toBe(false);
    expect(refunded.payment_payload.refund_in_progress).toBe(false);

    // Pedido abandonado expirado + pedido já pago no MP promovido em vez de cancelado
    const expiredCandidate = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 3,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
    });
    await attachOrderPaymentInfo(expiredCandidate.id, {
      mpPaymentId: `ORD-DB-EXP-${Date.now()}`,
      paymentStatus: 'pending',
      paymentPayload: { date_of_expiration: '2025-01-01T00:00:00Z' },
    });

    const alreadyPaidCandidate = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
    });
    const paidMpId = `ORD-DB-RECON-${Date.now()}`;
    await attachOrderPaymentInfo(alreadyPaidCandidate.id, {
      mpPaymentId: paidMpId,
      paymentStatus: 'pending',
      paymentPayload: { date_of_expiration: '2025-01-01T00:00:00Z' },
    });

    const summary = await expireAbandonedOrders({
      now: new Date('2026-11-26T20:00:00Z'),
      reconcilePayment: async (mpId) =>
        mpId === paidMpId
          ? { paymentStatus: 'approved', statusDetail: 'accredited', mpOrderStatus: 'processed' }
          : { paymentStatus: 'pending', statusDetail: 'pending_waiting_transfer', mpOrderStatus: 'action_required' },
      cancelPayment: async () => ({
        paymentStatus: 'cancelled',
        statusDetail: 'canceled',
        mpOrderStatus: 'canceled',
        cancelMode: 'live',
      }),
    });

    expect(summary.expiredOrderIds).toContain(expiredCandidate.id);
    expect(summary.cancelledOrderIds).toContain(expiredCandidate.id);
    expect(summary.reconciledOrderIds).toContain(alreadyPaidCandidate.id);

    // ADR-0052 item 4: o cancelamento confirmado no gateway precisa sobreviver no
    // mp_payload para auditoria/reconciliação (antes só o resumo era conferido).
    const expiredStored = await tx.query(
      'SELECT mp_payload, cancelled_at FROM orders WHERE id = $1',
      [expiredCandidate.id]
    );
    const expiredPayload = JSON.parse(expiredStored.rows[0].mp_payload);
    expect(expiredPayload.gateway_cancelled).toBe(true);
    expect(expiredPayload.gateway_cancel_mode).toBe('live');
    expect(expiredPayload.expired_automatically).toBe(true);
    expect(expiredStored.rows[0].cancelled_at).toBeTruthy();

    const stockAfter = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    // 10 iniciais - 2 (paidOrder devolvido +2) - 3 (expired devolvido +3) - 1 (reconciliado pago) = 9
    expect(stockAfter.rows[0].stock).toBe(9);
  });

  it('filtro unificado de boleto em getAdminOrders (ticket, boleto, bolbradesco) e lookup de chargeback por mp_transaction_id funcionam contra o schema real', async () => {
    const customer = await insertTestCustomer();
    const uniqueName = `Produto Boleto Chargeback ${Date.now()}`;
    const product = await insertTestProduct({ name: uniqueName, stock: 10 });

    const ticketOrder = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'ticket',
    });
    const boletoOrder = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'boleto',
    });
    const bolbradescoOrder = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'bolbradesco',
    });
    const pixOrder = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
    });

    const expectedBoletoIds = [ticketOrder.id, boletoOrder.id, bolbradescoOrder.id].sort((a, b) => a - b);
    for (const filterValue of ['ticket', 'boleto', 'bolbradesco']) {
      const filtered = await getAdminOrders({
        page: 1,
        limit: 10,
        search: uniqueName,
        paymentMethod: filterValue,
      });
      expect(filtered.pagination.total).toBe(3);
      expect(filtered.data.map((row) => row.id).sort((a, b) => a - b)).toEqual(expectedBoletoIds);
      expect(filtered.data.some((row) => row.id === pixOrder.id)).toBe(false);
    }

    // Lookup de chargeback por mp_transaction_id contra mp_payload TEXT real no PostgreSQL
    const pixMpId = `ORD-DB-CHG-${Date.now()}`;
    const txId = `PAY-DB-TX-${Date.now()}`;
    await attachOrderPaymentInfo(pixOrder.id, {
      mpPaymentId: pixMpId,
      paymentStatus: 'approved',
      paymentPayload: { status_detail: 'accredited', mp_transaction_id: txId },
    });

    const stockBeforeChargeback = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(stockBeforeChargeback.rows[0].stock).toBe(6);

    const chargebackRes = await processMercadoPagoWebhookEvent({
      eventId: `evt-db-chargeback-${Date.now()}`,
      eventType: 'chargebacks',
      mpPaymentId: `CHG-DB-${Date.now()}`,
      mpTransactionId: txId,
      paymentStatus: 'charged_back',
      paymentPayload: { status_detail: 'charged_back', chargeback_id: 'CHG-DB-1' },
    });

    expect(chargebackRes.duplicate).toBe(false);
    expect(chargebackRes.stockChanged).toBe(true);
    expect(chargebackRes.order).not.toBeNull();
    expect(chargebackRes.order.id).toBe(pixOrder.id);
    expect(chargebackRes.order.mp_payment_id).toBe(pixMpId);
    expect(chargebackRes.order.payment_status).toBe('charged_back');
    expect(chargebackRes.order.order_status).toBe('cancelled');
    expect(chargebackRes.order.stock_restored).toBe(true);
    expect(chargebackRes.order.cancelled_at).toBeTruthy();

    const stockAfterChargeback = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(stockAfterChargeback.rows[0].stock).toBe(7);
  });

  it('mantém pedido e estoque intactos quando a transação local de expiração falha e conclui no retry (savepoint)', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 4 });
    const order = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 2,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
    });
    const mpId = `ORD-DB-FAIL-${Date.now()}`;
    await attachOrderPaymentInfo(order.id, {
      mpPaymentId: mpId,
      paymentStatus: 'pending',
      paymentPayload: { date_of_expiration: '2025-01-01T00:00:00Z' },
    });

    const now = new Date('2026-11-26T20:00:00Z');
    const reconcilePayment = async () => ({
      paymentStatus: 'pending',
      statusDetail: 'pending_waiting_transfer',
      mpOrderStatus: 'action_required',
    });
    const cancelPayment = async () => ({
      paymentStatus: 'cancelled',
      statusDetail: 'canceled',
      mpOrderStatus: 'canceled',
      cancelMode: 'live',
    });

    // O harness roda tudo em uma transação externa; o savepoint reproduz o ROLLBACK
    // que `lib/infra/db.js` executa em produção quando a transação local de expiração
    // falha, sem abortar a transação do teste.
    let savepointCounter = 0;
    mockDbTransaction = async (callback) => {
      const savepoint = `sp_expire_${++savepointCounter}`;
      await tx.query(`SAVEPOINT ${savepoint}`);
      try {
        const result = await callback(tx);
        await tx.query(`RELEASE SAVEPOINT ${savepoint}`);
        return result;
      } catch (error) {
        await tx.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
        throw error;
      }
    };

    // Falha injetada no UPDATE final de cancelamento, depois do incremento de estoque:
    // prova que a devolução de estoque e o cancelamento são atômicos (fail-closed).
    const baseQuery = (text, params) => tx.query(text, params);
    mockDbQuery = (text, params) => {
      if (/UPDATE orders\s+SET payment_status = 'cancelled'/.test(text)) {
        throw new Error('falha simulada na transação local de expiração');
      }
      return baseQuery(text, params);
    };

    await expect(
      expireAbandonedOrders({ now, reconcilePayment, cancelPayment })
    ).rejects.toThrow('falha simulada na transação local de expiração');

    mockDbQuery = baseQuery;
    mockDbTransaction = async (callback) => callback(tx);

    const pending = await tx.query(
      'SELECT order_status, payment_status, stock_restored, mp_payload, cancelled_at FROM orders WHERE id = $1',
      [order.id]
    );
    expect(pending.rows[0].order_status).toBe('awaiting_payment');
    expect(pending.rows[0].payment_status).toBe('pending');
    expect(pending.rows[0].stock_restored).toBe(false);
    expect(pending.rows[0].cancelled_at).toBeNull();
    expect(JSON.parse(pending.rows[0].mp_payload).expired_automatically).toBeUndefined();

    const stockAfterFailure = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(stockAfterFailure.rows[0].stock).toBe(2); // 4 iniciais - 2 reservados; devolução desfeita pelo rollback

    // Retry (cancelamento idempotente no gateway) conclui a expiração
    const retrySummary = await expireAbandonedOrders({ now, reconcilePayment, cancelPayment });
    expect(retrySummary.expiredOrderIds).toEqual([order.id]);
    expect(retrySummary.cancelledOrderIds).toEqual([order.id]);

    const stockAfterRetry = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(stockAfterRetry.rows[0].stock).toBe(4);

    const expired = await tx.query(
      'SELECT order_status, payment_status, stock_restored, mp_payload, cancelled_at FROM orders WHERE id = $1',
      [order.id]
    );
    expect(expired.rows[0].order_status).toBe('cancelled');
    expect(expired.rows[0].payment_status).toBe('cancelled');
    expect(expired.rows[0].stock_restored).toBe(true);
    expect(expired.rows[0].cancelled_at).toBeTruthy();
    const retryPayload = JSON.parse(expired.rows[0].mp_payload);
    expect(retryPayload.gateway_cancelled).toBe(true);
    expect(retryPayload.gateway_cancel_mode).toBe('live');
    expect(retryPayload.expired_automatically).toBe(true);
  });

  it('persiste paid_at e cancelled_at por transição de status sem corromper em edições posteriores (migration 026)', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 10 });

    const created = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'credit_card',
    });
    expect(created.paid_at).toBeNull();
    expect(created.cancelled_at).toBeNull();

    // Aprovação grava paid_at; avançar para preparing/shipped e editar rastreio preserva o mesmo paid_at
    const approved = await attachOrderPaymentInfo(created.id, {
      mpPaymentId: `ORD-TS-${Date.now()}`,
      paymentStatus: 'approved',
      paymentPayload: { status_detail: 'accredited' },
    });
    expect(approved.order_status).toBe('paid');
    expect(approved.paid_at).toBeTruthy();
    expect(approved.cancelled_at).toBeNull();
    const originalPaidAtMs = new Date(approved.paid_at).getTime();

    await tx.query(
      "UPDATE orders SET paid_at = NOW() - INTERVAL '2 days', updated_at = NOW() - INTERVAL '2 days' WHERE id = $1",
      [created.id]
    );
    const backdatedRes = await tx.query('SELECT paid_at FROM orders WHERE id = $1', [created.id]);
    const backdatedPaidAtMs = new Date(backdatedRes.rows[0].paid_at).getTime();
    expect(backdatedPaidAtMs).toBeLessThan(originalPaidAtMs);

    const preparing = await updateAdminOrder(created.id, {
      orderStatus: 'preparing',
      trackingCode: 'BR999888777BR',
    });
    expect(preparing.order_status).toBe('preparing');
    expect(new Date(preparing.paid_at).getTime()).toBe(backdatedPaidAtMs);

    // Reversão administrativa para awaiting_payment limpa paid_at
    const reverted = await updateAdminOrder(created.id, {
      orderStatus: 'awaiting_payment',
    });
    expect(reverted.order_status).toBe('awaiting_payment');
    expect(reverted.paid_at).toBeNull();

    // Cancelamento administrativo grava cancelled_at e editar rastreio depois preserva o mesmo cancelled_at
    const cancelledOrder = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 1,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
    });
    const cancelled = await updateAdminOrder(cancelledOrder.id, {
      orderStatus: 'cancelled',
    });
    expect(cancelled.order_status).toBe('cancelled');
    expect(cancelled.cancelled_at).toBeTruthy();

    await tx.query(
      "UPDATE orders SET cancelled_at = NOW() - INTERVAL '3 days' WHERE id = $1",
      [cancelledOrder.id]
    );
    const backdatedCancelRes = await tx.query('SELECT cancelled_at FROM orders WHERE id = $1', [cancelledOrder.id]);
    const backdatedCancelMs = new Date(backdatedCancelRes.rows[0].cancelled_at).getTime();

    const updatedTrackingAfterCancel = await updateAdminOrder(cancelledOrder.id, {
      trackingCode: 'DEVOLVIDO-01',
    });
    expect(new Date(updatedTrackingAfterCancel.cancelled_at).getTime()).toBe(backdatedCancelMs);

    // Recuperação tardia via webhook (cancelled -> paid) grava paid_at e limpa cancelled_at
    const latePaid = await processMercadoPagoWebhookEvent({
      eventId: `evt-late-ts-${Date.now()}`,
      eventType: 'order.processed',
      mpPaymentId: `ORD-LATE-TS-${Date.now()}`,
      externalReference: String(cancelledOrder.id),
      paymentStatus: 'approved',
    });
    expect(latePaid.order.order_status).toBe('paid');
    expect(latePaid.order.paid_at).toBeTruthy();
    expect(latePaid.order.cancelled_at).toBeNull();
  });

  it('mantém cancelamento administrativo sem re-reservar estoque quando approved repetido chega após refund manual pendente', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 5 });

    const order = await createInternalOrder({
      customerId: customer.id,
      productId: product.id,
      quantity: 2,
      deliveryAddress: { cep: '01001-000' },
      paymentMethod: 'pix',
    });

    const mpPaymentId = `ORD-ADMIN-CANCEL-${Date.now()}`;
    await attachOrderPaymentInfo(order.id, {
      mpPaymentId,
      paymentStatus: 'approved',
      paymentPayload: { status_detail: 'accredited' },
    });

    const stockAfterPaid = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(Number(stockAfterPaid.rows[0].stock)).toBe(3);

    const cancelled = await updateAdminOrder(order.id, { orderStatus: 'cancelled' });
    expect(cancelled.order_status).toBe('cancelled');
    expect(cancelled.payment_status).toBe('approved');
    expect(cancelled.stock_restored).toBe(true);
    expect(cancelled.payment_payload.manual_refund_reason).toBe('admin_cancelled_without_api_refund');
    expect(cancelled.payment_payload.needs_manual_refund).toBe(true);
    expect(cancelled.cancelled_at).toBeTruthy();

    const stockAfterCancel = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(Number(stockAfterCancel.rows[0].stock)).toBe(5);

    const cancelledAtBefore = cancelled.cancelled_at;

    const synced = await syncOrderPaymentStatus(order.id, {
      mpPaymentId,
      paymentStatus: 'approved',
    });

    expect(synced.order_status).toBe('cancelled');
    expect(new Date(synced.cancelled_at).getTime()).toBe(new Date(cancelledAtBefore).getTime());
    expect(synced.stock_restored).toBe(true);
    expect(synced.payment_payload.manual_refund_reason).toBe('admin_cancelled_without_api_refund');
    expect(synced.payment_payload.late_approval_ignored).toBe(true);

    const stockAfterReplay = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
    expect(Number(stockAfterReplay.rows[0].stock)).toBe(5);
  });

  it('REC-MP-04: bloqueia expiração automática (fail-closed) e grava needs_manual_reconciliation em pedido órfão sem mp_payment_id com gateway ativo', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({ stock: 4 });
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const orphanOrder = await createInternalOrder({
        customerId: customer.id,
        productId: product.id,
        quantity: 1,
        deliveryAddress: { cep: '01001-000' },
        paymentMethod: 'pix',
      });

      await tx.query(
        "UPDATE orders SET created_at = NOW() - INTERVAL '3 days' WHERE id = $1",
        [orphanOrder.id]
      );

      const summary = await expireAbandonedOrders({
        now: new Date(),
        reconcilePayment: async () => ({ paymentStatus: 'pending' }),
      });

      expect(summary).toMatchObject({
        expiredCount: 0,
        errorCount: 1,
      });
      expect(summary.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            orderId: orphanOrder.id,
            stage: 'missing_mp_payment_id',
          }),
        ])
      );

      const checkOrder = await tx.query(
        'SELECT order_status, stock_restored, mp_payload FROM orders WHERE id = $1',
        [orphanOrder.id]
      );
      expect(checkOrder.rows[0].order_status).toBe('awaiting_payment');
      expect(checkOrder.rows[0].stock_restored).toBe(false);
      const parsedPayload = JSON.parse(checkOrder.rows[0].mp_payload);
      expect(parsedPayload).toMatchObject({
        orphan_missing_mp_payment_id: true,
        needs_manual_reconciliation: true,
      });

      const stockAfterOrphan = await tx.query('SELECT stock FROM products WHERE id = $1', [product.id]);
      expect(Number(stockAfterOrphan.rows[0].stock)).toBe(3);
    } finally {
      errSpy.mockRestore();
    }
  });

  it('REQ-MP-09 e REQ-MP-11: createInternalOrder propaga metadados do produto e guarda financeira bloqueia promoção para paid em divergência no PostgreSQL real', async () => {
    const customer = await insertTestCustomer();
    const product = await insertTestProduct({
      name: 'Bíblia Pastoral Luxo',
      description: 'Edição ilustrada com zíper',
      category: 'Livros Católicos',
      image_url: 'https://cdn.caminhar.org/biblia-luxo.webp',
      price: '80.00',
      stock: 6,
      shipping_type: 'fixed',
      shipping_cost: '20.00',
    });
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const order = await createInternalOrder({
        customerId: customer.id,
        productId: product.id,
        quantity: 1,
        deliveryAddress: { cep: '01310-100' },
        paymentMethod: 'pix',
      });

      expect(order).toMatchObject({
        total_amount: 100,
        product_category: 'Livros Católicos',
        product_description: 'Edição ilustrada com zíper',
        product_image_url: 'https://cdn.caminhar.org/biblia-luxo.webp',
      });

      const mpId = `ORD-DB-FIN-${Date.now()}`;
      // 1) attachOrderPaymentInfo bloqueia aprovação síncrona com valor divergente (10 vs 100)
      const syncBlocked = await attachOrderPaymentInfo(order.id, {
        mpPaymentId: mpId,
        paymentStatus: 'approved',
        externalReference: String(order.id),
        totalAmount: 10,
        paidAmount: 10,
        currencyId: 'BRL',
      });
      expect(syncBlocked.payment_status).toBe('pending');
      expect(syncBlocked.order_status).toBe('awaiting_payment');
      expect(syncBlocked.paid_at).toBeNull();
      expect(syncBlocked.payment_payload.financial_mismatch).toBe(true);
      expect(syncBlocked.payment_payload.needs_manual_reconciliation).toBe(true);

      // 2) processMercadoPagoWebhookEvent bloqueia moeda diferente de BRL e external_reference divergente
      const webhookBlocked = await processMercadoPagoWebhookEvent({
        eventId: `evt-db-fin-bad-${Date.now()}`,
        eventType: 'order',
        mpPaymentId: mpId,
        externalReference: '99999999',
        totalAmount: 100,
        paidAmount: 100,
        currencyId: 'USD',
        paymentStatus: 'approved',
      });
      expect(webhookBlocked.financialMismatch).toBe(true);
      expect(webhookBlocked.order.order_status).toBe('awaiting_payment');
      expect(webhookBlocked.order.payment_payload.financial_mismatch_reasons).toEqual([
        'external_reference_mismatch',
        'currency_mismatch',
      ]);

      // 3) syncOrderPaymentStatus aprova legitimamente quando valor, moeda BRL e external_reference coincidem
      const approved = await syncOrderPaymentStatus(order.id, {
        mpPaymentId: mpId,
        externalReference: String(order.id),
        totalAmount: 100,
        paidAmount: 100,
        currencyId: 'BRL',
        paymentStatus: 'approved',
      });
      expect(approved.payment_status).toBe('approved');
      expect(approved.order_status).toBe('paid');
      expect(approved.paid_at).toBeTruthy();
      expect(approved.payment_payload.financial_mismatch).toBe(false);
      expect(approved.payment_payload.needs_manual_reconciliation).toBe(false);
      expect(approved.payment_payload.verified_total_amount).toBe(100);
      expect(approved.payment_payload.verified_currency_id).toBe('BRL');
    } finally {
      errSpy.mockRestore();
    }
  });
});
