import { checkRateLimit, invalidateCache } from '../../../lib/cache/cache.js';
import { getClientIP } from '../../../lib/api/helpers.js';
import { processMercadoPagoWebhookEvent } from '../../../lib/domain/orders.js';
import {
  fetchMercadoPagoChargebackDetails,
  fetchMercadoPagoPaymentDetails,
  isValidMercadoPagoOrderId,
  mapMercadoPagoStatus,
  selectPrimaryOrderPayment,
  verifyMercadoPagoWebhookSignature,
} from '../../../lib/payment/mercadopago.js';
import { TRANSIENT_PAYMENT_STATUSES } from '../../../lib/payment/payment-status-messages.js';
import { logger } from '../../../lib/infra/logger.js';

const DETAIL_KEY_STATUSES = new Set([
  ...TRANSIENT_PAYMENT_STATUSES,
  'refunded',
  'charged_back',
]);

function readSingleQueryValue(value) {
  if (value === undefined) return { value: '', isInvalid: false };
  if (Array.isArray(value)) return { value: '', isInvalid: true };
  if (typeof value !== 'string' && typeof value !== 'number') {
    return { value: '', isInvalid: true };
  }
  return { value: String(value).trim(), isInvalid: false };
}

function parseSandboxAmount(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') return undefined;
  if (typeof rawValue === 'boolean') return Number.NaN;
  const trimmed = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
  if (trimmed === '') return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return Number.NaN;
  return Number(num.toFixed(2));
}

function extractSandboxCurrency(data, txPayment) {
  for (const candidate of [data?.currency_id, data?.currency, txPayment?.currency_id, txPayment?.currency]) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim().toUpperCase();
    }
  }
  return undefined;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method Not Allowed', message: 'Método não permitido' });
  }

  try {
    const ip = getClientIP(req);
    const isRateLimited = await checkRateLimit(ip, 'api:webhooks:mercadopago', 120, 60000);
    if (isRateLimited) {
      res.setHeader('Retry-After', '60');
      return res.status(429).json({
        error: 'Too Many Requests',
        message: 'Muitas notificações em sequência. Tente novamente em instantes.',
      });
    }

    const rawBody = req.body === undefined || req.body === null ? {} : req.body;
    if (typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Corpo da notificação inválido' });
    }
    const body = rawBody;

    const queryDataId = readSingleQueryValue(req.query?.['data.id']);
    const queryLegacyId = readSingleQueryValue(req.query?.id);
    const queryTopic = readSingleQueryValue(req.query?.topic);
    const queryType = readSingleQueryValue(req.query?.type);
    if (queryDataId.isInvalid || queryLegacyId.isInvalid || queryTopic.isInvalid || queryType.isInvalid) {
      return res.status(400).json({ error: 'Bad Request', message: 'Identificador de notificação inválido' });
    }

    const rawBodyDataId = body?.data?.id;
    if (Array.isArray(rawBodyDataId)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Identificador de notificação inválido' });
    }
    if (
      rawBodyDataId !== undefined &&
      rawBodyDataId !== null &&
      typeof rawBodyDataId !== 'string' &&
      typeof rawBodyDataId !== 'number'
    ) {
      return res.status(400).json({ error: 'Bad Request', message: 'Identificador de notificação inválido' });
    }
    const bodyDataId =
      rawBodyDataId === undefined || rawBodyDataId === null ? '' : String(rawBodyDataId).trim();

    // A assinatura HMAC v2 cobre apenas `data.id` (query). Se o mesmo identificador
    // vier também no corpo com valor divergente, a requisição é rejeitada antes de
    // qualquer consulta/gravação para impedir *binding bypass*.
    const queryIds = [queryDataId.value, queryLegacyId.value].filter(Boolean);
    if (new Set(queryIds).size > 1) {
      return res.status(400).json({ error: 'Bad Request', message: 'Identificador de notificação ambíguo' });
    }
    const signedDataId = queryIds[0] || bodyDataId;
    if (queryIds[0] && bodyDataId && queryIds[0] !== bodyDataId) {
      return res.status(400).json({ error: 'Bad Request', message: 'Identificador de notificação divergente' });
    }
    const dataId = signedDataId;
    const action = typeof body?.action === 'string' ? body.action.trim() : '';
    const bodyType = typeof body?.type === 'string' ? body.type.trim() : '';
    const eventType = bodyType || action || queryType.value || queryTopic.value || 'payment';

    const signatureHeader = req.headers?.['x-signature'] || '';
    const requestIdHeader = req.headers?.['x-request-id'] || '';

    const isSignatureValid = verifyMercadoPagoWebhookSignature({
      signatureHeader,
      requestIdHeader,
      dataId: String(signedDataId),
    });

    if (!isSignatureValid) {
      logger.warn('MPWebhook', 'Assinatura de webhook do Mercado Pago inválida');
      return res.status(401).json({ error: 'Unauthorized', message: 'Assinatura inválida' });
    }

    if (!dataId) {
      return res.status(400).json({ error: 'Bad Request', message: 'Identificador de pagamento ausente' });
    }

    if (!isValidMercadoPagoOrderId(dataId)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Identificador de pagamento inválido' });
    }

    // Eventos de Orders API (`order`), legado (`payment`) e contestação (`chargebacks` /
    // `topic_chargebacks_wh`) são validados na fonte oficial; tópicos alheios (`merchant_order`)
    // são apenas confirmados.
    const normalizedTopic = (bodyType || queryType.value || queryTopic.value || '').toLowerCase();
    const normalizedAction = action.toLowerCase();
    const isChargebackEvent =
      normalizedTopic === 'chargebacks' ||
      normalizedTopic === 'topic_chargebacks_wh' ||
      normalizedTopic === 'chargeback' ||
      normalizedAction.startsWith('chargeback');
    const isOrderEvent =
      !isChargebackEvent &&
      (normalizedTopic === 'order' ||
        normalizedAction.startsWith('order') ||
        (!normalizedTopic && !normalizedAction && /^ORD/i.test(String(dataId))));
    const isPaymentEvent =
      isOrderEvent ||
      isChargebackEvent ||
      ((!normalizedTopic || normalizedTopic === 'payment') &&
        (!normalizedAction || normalizedAction.startsWith('payment')));
    if (!isPaymentEvent) {
      return res.status(200).json({ received: true, ignored: true });
    }

    // O status do pagamento nunca é presumido. Em produção (ou quando há token sem status explícito),
    // status, external_reference e detalhes vêm exclusivamente da API oficial do Mercado Pago.
    const isProduction = process.env.NODE_ENV === 'production';
    const txPayment = selectPrimaryOrderPayment(body?.data) || null;
    const bodyStatus = body?.payment_status || body?.data?.status;
    const bodyStatusDetail = txPayment?.status_detail || body?.data?.status_detail || '';
    const bodyOrderStatus = typeof body?.data?.status === 'string' ? body.data.status : null;
    const bodyTxId = txPayment?.id ? String(txPayment.id) : null;
    const bodyExternalRef =
      body?.data?.external_reference !== undefined && body?.data?.external_reference !== null
        ? String(body.data.external_reference)
        : null;

    let paymentStatus;
    let statusDetail = '';
    let resolvedOrderStatus = null;
    let resolvedTxId = null;
    let resolvedChargebackId = null;
    let resolvedThreeDsUrl = null;
    let resolvedThreeDsCreq = null;
    let externalReference = null;
    let resolvedTotalAmount = undefined;
    let resolvedPaidAmount = undefined;
    let resolvedCurrencyId = undefined;
    let targetMpPaymentId = String(dataId);

    if (isChargebackEvent) {
      const hasExplicitNonProdChargeback =
        !isProduction &&
        Boolean(bodyStatus || body?.data?.payment_id || body?.data?.order_id || bodyExternalRef);
      if (hasExplicitNonProdChargeback) {
        const mapped = bodyStatus ? mapMercadoPagoStatus(bodyStatus, bodyStatusDetail) : 'charged_back';
        paymentStatus =
          mapped === 'refunded' || mapped === 'charged_back' ? mapped : 'charged_back';
        statusDetail = bodyStatusDetail || 'charged_back';
        resolvedChargebackId = String(dataId);
        targetMpPaymentId = String(body?.data?.order_id || body?.data?.payment_id || dataId);
        resolvedTxId = body?.data?.payment_id ? String(body.data.payment_id) : bodyTxId;
        resolvedOrderStatus = bodyOrderStatus;
        externalReference = bodyExternalRef;
      } else if (isProduction || process.env.MP_ACCESS_TOKEN) {
        try {
          const cbDetails = await fetchMercadoPagoChargebackDetails(String(dataId));
          resolvedChargebackId = cbDetails.chargebackId;
          paymentStatus = 'charged_back';
          statusDetail = cbDetails.statusDetail || 'charged_back';
          externalReference = cbDetails.externalReference || null;
          resolvedTxId = cbDetails.paymentIds[0] || null;
          targetMpPaymentId = cbDetails.orderId || resolvedTxId || String(dataId);

          if (cbDetails.orderId || resolvedTxId) {
            try {
              const orderDetails = cbDetails.orderId
                ? await fetchMercadoPagoPaymentDetails(cbDetails.orderId, { eventType: 'order' })
                : await fetchMercadoPagoPaymentDetails(resolvedTxId);
              if (orderDetails.externalReference) {
                externalReference = orderDetails.externalReference;
              }
              if (orderDetails.mpOrderStatus) {
                resolvedOrderStatus = orderDetails.mpOrderStatus;
              }
              if (orderDetails.paymentStatus === 'refunded') {
                paymentStatus = 'refunded';
              }
            } catch (complementErr) {
              logger.warn(
                'MPWebhook',
                `Chargeback ${String(dataId)} confirmado, mas consulta complementar de Order falhou:`,
                complementErr?.message || complementErr
              );
            }
          }
        } catch (lookupError) {
          const isBadId =
            lookupError?.code === 'MP_INVALID_PAYMENT_ID' || lookupError?.statusCode === 400;
          if (isBadId) {
            return res.status(400).json({
              error: 'Bad Request',
              message: 'Identificador de contestação inválido',
            });
          }
          if (lookupError?.retryAfterSeconds) {
            res.setHeader('Retry-After', String(lookupError.retryAfterSeconds));
          }
          const notConfigured = lookupError?.message?.startsWith('MP_NOT_CONFIGURED');
          logger.error(
            'MPWebhook',
            'Não foi possível confirmar o chargeback no Mercado Pago:',
            lookupError
          );
          return res.status(notConfigured ? 503 : 502).json({
            error: notConfigured ? 'Service Unavailable' : 'Bad Gateway',
            message:
              'Não foi possível confirmar a contestação; o Mercado Pago tentará reenviar o evento',
          });
        }
      } else {
        paymentStatus = 'charged_back';
        statusDetail = bodyStatusDetail || 'charged_back';
        resolvedChargebackId = String(dataId);
        externalReference = bodyExternalRef;
        resolvedOrderStatus = bodyOrderStatus;
        resolvedTxId = bodyTxId;
      }
    } else if (!isProduction && bodyStatus) {
      paymentStatus = mapMercadoPagoStatus(bodyStatus, bodyStatusDetail);
      statusDetail = bodyStatusDetail;
      resolvedOrderStatus = bodyOrderStatus;
      resolvedTxId = bodyTxId;
      externalReference = bodyExternalRef;
      for (const candidate of [
        body?.data?.total_amount,
        body?.data?.transaction_amount,
        txPayment?.amount,
      ]) {
        const parsed = parseSandboxAmount(candidate);
        if (parsed !== undefined) {
          resolvedTotalAmount = parsed;
          break;
        }
      }
      for (const candidate of [
        body?.data?.total_paid_amount,
        txPayment?.paid_amount,
        body?.data?.transaction_details?.total_paid_amount,
        body?.data?.paid_amount,
      ]) {
        const parsed = parseSandboxAmount(candidate);
        if (parsed !== undefined) {
          resolvedPaidAmount = parsed;
          break;
        }
      }
      resolvedCurrencyId = extractSandboxCurrency(body?.data, txPayment);
    } else if (isProduction || process.env.MP_ACCESS_TOKEN) {
      try {
        const apiDetails = isOrderEvent
          ? await fetchMercadoPagoPaymentDetails(String(dataId), { eventType: 'order' })
          : await fetchMercadoPagoPaymentDetails(String(dataId));
        paymentStatus = apiDetails.paymentStatus;
        externalReference = apiDetails.externalReference || null;
        statusDetail = apiDetails.statusDetail || '';
        resolvedOrderStatus = apiDetails.mpOrderStatus || null;
        resolvedTxId = apiDetails.transactionId || null;
        resolvedThreeDsUrl = apiDetails.threeDsUrl || null;
        resolvedThreeDsCreq = apiDetails.threeDsCreq || null;
        resolvedTotalAmount = apiDetails.totalAmount;
        resolvedPaidAmount = apiDetails.paidAmount;
        resolvedCurrencyId = apiDetails.currencyId;
      } catch (lookupError) {
        const isBadId =
          lookupError?.code === 'MP_INVALID_PAYMENT_ID' || lookupError?.statusCode === 400;
        if (isBadId) {
          return res.status(400).json({
            error: 'Bad Request',
            message: 'Identificador de pagamento inválido',
          });
        }
        if (lookupError?.retryAfterSeconds) {
          res.setHeader('Retry-After', String(lookupError.retryAfterSeconds));
        }
        const notConfigured = lookupError?.message?.startsWith('MP_NOT_CONFIGURED');
        logger.error('MPWebhook', 'Não foi possível confirmar o status do pagamento no Mercado Pago:', lookupError);
        return res.status(notConfigured ? 503 : 502).json({
          error: notConfigured ? 'Service Unavailable' : 'Bad Gateway',
          message: 'Não foi possível confirmar o pagamento; o Mercado Pago tentará reenviar o evento',
        });
      }
    } else {
      paymentStatus = 'approved';
      externalReference = bodyExternalRef;
      statusDetail = bodyStatusDetail;
      resolvedOrderStatus = bodyOrderStatus;
      resolvedTxId = bodyTxId;
    }

    // Chave idempotente composta apenas de dados autenticados/classificados e estáveis:
    // `body.id` e `body.action`/`body.type` não integram o manifesto HMAC v2.
    // Para estados transitórios/disputa/estorno, preserva o `status_detail` vindo da
    // API oficial na chave para não descartar atualizações relevantes (ex.: 3DS / chargeback).
    const canonicalEventType = isChargebackEvent ? 'chargeback' : isOrderEvent ? 'order' : 'payment';
    const normalizedDetailKey = DETAIL_KEY_STATUSES.has(paymentStatus)
      ? String(statusDetail || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '')
          .slice(0, 64)
      : '';
    const eventId = normalizedDetailKey
      ? `${canonicalEventType}_${dataId}_${paymentStatus}_${normalizedDetailKey}`
      : `${canonicalEventType}_${dataId}_${paymentStatus}`;

    const result = await processMercadoPagoWebhookEvent({
      eventId: String(eventId),
      eventType: String(eventType),
      mpPaymentId: targetMpPaymentId,
      ...(isChargebackEvent && resolvedTxId ? { mpTransactionId: resolvedTxId } : {}),
      ...(externalReference ? { externalReference } : {}),
      ...(resolvedTotalAmount !== undefined ? { totalAmount: resolvedTotalAmount } : {}),
      ...(resolvedPaidAmount !== undefined ? { paidAmount: resolvedPaidAmount } : {}),
      ...(resolvedCurrencyId !== undefined ? { currencyId: resolvedCurrencyId } : {}),
      paymentStatus,
      paymentPayload: {
        last_webhook_event: String(eventType),
        last_webhook_action: typeof action === 'string' ? action : null,
        last_webhook_status: paymentStatus,
        ...(statusDetail ? { status_detail: String(statusDetail) } : {}),
        ...(resolvedOrderStatus ? { mp_order_status: resolvedOrderStatus } : {}),
        ...(resolvedTxId ? { mp_transaction_id: resolvedTxId } : {}),
        ...(resolvedChargebackId ? { chargeback_id: resolvedChargebackId } : {}),
        ...(resolvedThreeDsUrl ? { three_ds_url: resolvedThreeDsUrl } : {}),
        ...(resolvedThreeDsCreq ? { three_ds_creq: resolvedThreeDsCreq } : {}),
        webhook_received_at: new Date().toISOString(),
      },
    });

    if (result.orderNotFound) {
      logger.warn(
        'MPWebhook',
        `Pedido não localizado para webhook ${String(dataId)}; respondendo 503 para retentativa.`
      );
      return res.status(503).json({
        error: 'Service Unavailable',
        message: 'Pedido ainda não localizado; o Mercado Pago tentará reenviar o evento',
        retryable: true,
      });
    }

    if (!result.duplicate && result.stockChanged) {
      await invalidateCache('products:*').catch(() => {});
    }

    return res.status(200).json({
      received: true,
      duplicate: result.duplicate,
      orderId: result.order?.id || null,
      ...(result.financialMismatch ? { financialMismatch: true } : {}),
    });
  } catch (error) {
    logger.error('MPWebhook', 'Erro ao processar webhook do Mercado Pago:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: 'Erro ao processar webhook' });
  }
}
