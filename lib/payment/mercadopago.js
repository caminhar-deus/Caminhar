import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import {
  VALID_BR_STATES,
  isValidCpfCnpjDigits,
  normalizeMercadoPagoTicketUrl,
  sanitizeExternalHttpsUrl,
} from './payment-status-messages.js';
import { logger } from '../infra/logger.js';

/**
 * Cria uma ordem/cobrança no Mercado Pago (Orders API `/v1/orders` — PIX, débito/pré-pago, crédito ou boleto).
 * Em ambiente de desenvolvimento/teste sem `MP_ACCESS_TOKEN`, gera resposta estruturada de sandbox.
 */
const MP_PAYMENT_CREATE_TIMEOUT_MS = 15000;

/**
 * O gateway pode responder `201` com `failed`/`processing_error` por falha transitória
 * (nenhuma cobrança é criada). Repetimos **uma vez** apenas nos meios em que a falha
 * significa "nenhum instrumento foi gerado": repetir cartão poderia cobrar duas vezes
 * caso o gateway tenha autorizado apesar de responder `failed`.
 */
const MP_TRANSIENT_RETRY_DELAY_MS = 400;
const MP_TRANSIENT_RETRY_METHODS = new Set(['pix', 'ticket']);
const MP_TRANSIENT_FAILURE_DETAILS = new Set(['processing_error']);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function mapMercadoPagoStatus(rawStatus, rawDetail = '') {
  const status = String(rawStatus || '').trim().toLowerCase();
  const detail = String(rawDetail || '').trim().toLowerCase();

  switch (status) {
    case 'processed':
      if (detail === 'refunded' || detail === 'partially_refunded') return 'refunded';
      if (detail === 'charged_back' || detail === 'in_mediation') return 'charged_back';
      return 'approved';
    case 'processing':
      return detail === 'waiting_capture' ? 'authorized' : 'in_process';
    case 'in_review':
      return 'in_process';
    case 'action_required':
      if (detail === 'waiting_capture') return 'authorized';
      if (detail === 'waiting_retry' || detail === 'pending_challenge') return 'in_process';
      if (detail === 'expired' || detail === 'canceled' || detail === 'cancelled') return 'cancelled';
      return 'pending';
    case 'created':
      return 'pending';
    case 'failed':
      return 'rejected';
    case 'canceled':
    case 'cancelled':
    case 'expired':
      return 'cancelled';
    case 'refunded':
    case 'partially_refunded':
      return 'refunded';
    case 'charged_back':
    case 'in_mediation':
      return 'charged_back';
    default:
      return status || 'pending';
  }
}

function tryParseJson(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  try {
    return JSON.parse(rawText);
  } catch {
    return null;
  }
}

function parseRetryAfterHeader(headers) {
  const raw = headers?.get?.('retry-after');
  if (!raw) return null;
  const parsed = Number.parseInt(String(raw).trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseMercadoPagoError(status, errBody = '', headers = null) {
  const parsed = tryParseJson(errBody);
  const firstOrderError = parsed?.errors?.[0] || null;
  const firstLegacyCause = parsed?.cause?.[0] || null;
  const rawCode = firstOrderError?.code || firstLegacyCause?.code || null;
  const retryAfterSeconds = parseRetryAfterHeader(headers);

  let userMessage = 'Erro de comunicação com o Mercado Pago ao iniciar o pagamento.';
  let adminMessage = null;

  if (rawCode === 'payment_method_not_allowed_for_collector') {
    userMessage =
      'Este meio de pagamento (como débito direto na bandeira) não está habilitado para recebimento nesta conta do Mercado Pago. Tente cartão de crédito, pré-pago, PIX ou boleto.';
  } else if (rawCode === 'invalid_transaction_amount') {
    userMessage =
      'O valor ou parcelamento selecionado está fora dos limites permitidos para este meio de pagamento no Mercado Pago (mínimo de R$ 0,01 para PIX, R$ 0,50 para cartão e R$ 4,00 para boleto).';
  } else if (status === 429 || rawCode === 'usage_quota_exceeded') {
    userMessage =
      'O serviço de pagamento está com alto volume de requisições no momento. Aguarde alguns segundos e tente novamente.';
  } else if (status === 403) {
    userMessage = 'Serviço de pagamento temporariamente indisponível. Tente novamente em instantes.';
    adminMessage =
      rawCode === 'PA_UNAUTHORIZED_RESULT_FROM_POLICIES'
        ? 'Conta ou credenciais do Mercado Pago bloqueadas por política de segurança (PA_UNAUTHORIZED_RESULT_FROM_POLICIES).'
        : 'Aplicação do Mercado Pago sem permissão (HTTP 403) para operar na Orders API.';
  } else if (
    status === 409 ||
    rawCode === 'idempotency_key_already_used' ||
    status === 423 ||
    rawCode === 'resource_locked'
  ) {
    userMessage =
      'Esta tentativa de pagamento já está em processamento no Mercado Pago. Aguarde alguns instantes e verifique Minha Conta antes de tentar novamente.';
  } else if (status === 401) {
    // Diagnóstico de credenciais é operacional: fica em `adminMessage`/log e nunca
    // é exposto ao visitante público pelo checkout.
    userMessage = 'Serviço de pagamento temporariamente indisponível. Tente novamente em instantes.';
    adminMessage =
      'Falha de autenticação nas credenciais do Mercado Pago para a Orders API. Confira Access Token e permissões da aplicação.';
  } else if (status === 400 || status === 422) {
    userMessage =
      'Dados de pagamento ou comprador recusados pelo Mercado Pago. Verifique CPF/CNPJ, endereço e os dados do meio de pagamento.';
  }

  const error = new Error(`MP_API_ERROR: ${status} ${errBody}`);
  error.statusCode = status;
  error.mpCauseCode = rawCode;
  error.userMessage = userMessage;
  if (retryAfterSeconds !== null) {
    error.retryAfterSeconds = retryAfterSeconds;
  }
  if (adminMessage) {
    error.adminMessage = adminMessage;
  }
  return error;
}

function buildPayerIdentification(payerDocument) {
  const digits = String(payerDocument || '').replace(/\D/g, '');
  if (!isValidCpfCnpjDigits(digits)) {
    return null;
  }
  if (digits.length === 11) {
    return { type: 'CPF', number: digits };
  }
  return { type: 'CNPJ', number: digits };
}

function buildPayerName(rawName, fallbackName = '') {
  const tokenize = (value) =>
    String(value || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  let tokens = tokenize(rawName);
  const fallbackTokens = tokenize(fallbackName);
  if (tokens.length === 0 && fallbackTokens.length > 0) {
    tokens = fallbackTokens;
  } else if (tokens.length === 1 && fallbackTokens.length >= 2) {
    tokens = fallbackTokens;
  }

  if (tokens.length >= 2) {
    return {
      firstName: tokens[0],
      lastName: tokens.slice(1).join(' '),
      hasSurname: true,
    };
  }
  if (tokens.length === 1) {
    return {
      firstName: tokens[0],
      lastName: tokens[0],
      hasSurname: false,
    };
  }
  return { firstName: '', lastName: '', hasSurname: false };
}

function createPayerValidationError(message) {
  const error = new Error(`MP_INVALID_PAYER_DATA: ${message}`);
  error.code = 'MP_INVALID_PAYER_DATA';
  error.status = 400;
  error.statusCode = 400;
  error.userMessage = message;
  return error;
}

const MP_DEVICE_SESSION_ID_PATTERN = /^[A-Za-z0-9._:-]{4,256}$/;
const DEFAULT_STATEMENT_DESCRIPTOR = 'OCAMINHAR';
const MP_PIX_EXPIRATION_TIME = 'PT24H';
const MP_TICKET_EXPIRATION_TIME = 'P5D';

function sanitizeStatementDescriptor(raw) {
  const cleaned = String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, 13);
  return cleaned || DEFAULT_STATEMENT_DESCRIPTOR;
}

function buildPayerPhone(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
    digits = digits.slice(2);
  }
  if (digits.length !== 10 && digits.length !== 11) {
    return null;
  }
  return {
    area_code: digits.slice(0, 2),
    number: digits.slice(2),
  };
}

function parseGatewayAmount(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return undefined;
  }
  if (typeof rawValue === 'boolean') {
    return Number.NaN;
  }
  const normalized = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
  if (normalized === '') {
    return undefined;
  }
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) {
    return Number.NaN;
  }
  return Number(num.toFixed(2));
}

function extractGatewayCurrency(data, tx) {
  for (const candidate of [data?.currency_id, data?.currency, tx?.currency_id, tx?.currency]) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim().toUpperCase();
    }
  }
  return undefined;
}

function extractGatewayFinancialMetadata(data, tx) {
  let totalAmount;
  for (const candidate of [data?.total_amount, data?.transaction_amount, tx?.amount]) {
    const parsed = parseGatewayAmount(candidate);
    if (parsed !== undefined) {
      totalAmount = parsed;
      break;
    }
  }

  let paidAmount;
  for (const candidate of [
    data?.total_paid_amount,
    tx?.paid_amount,
    data?.transaction_details?.total_paid_amount,
    data?.paid_amount,
  ]) {
    const parsed = parseGatewayAmount(candidate);
    if (parsed !== undefined) {
      paidAmount = parsed;
      break;
    }
  }

  const currencyId = extractGatewayCurrency(data, tx);
  const externalReference =
    data?.external_reference !== undefined &&
    data?.external_reference !== null &&
    String(data.external_reference).trim() !== ''
      ? String(data.external_reference).trim()
      : undefined;

  return {
    totalAmount,
    paidAmount,
    currencyId,
    externalReference,
  };
}

const PRIVATE_OR_LOCAL_IP_PATTERN =
  /^(127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|172\.(1[6-9]|2\d|3[01])\.)/;

function resolveOrderItemPictureUrl(rawImageUrl, siteUrl = process.env.SITE_URL) {
  let candidate = '';
  if (Array.isArray(rawImageUrl)) {
    candidate = rawImageUrl.find((item) => typeof item === 'string' && item.trim())?.trim() || '';
  } else if (typeof rawImageUrl === 'string') {
    const trimmed = rawImageUrl.trim();
    if (trimmed.startsWith('[')) {
      const parsedJson = tryParseJson(trimmed);
      if (Array.isArray(parsedJson)) {
        candidate =
          parsedJson.find((item) => typeof item === 'string' && item.trim())?.trim() || '';
      }
    }
    if (!candidate) {
      candidate =
        trimmed
          .split('\n')
          .map((line) => line.trim())
          .find(Boolean) || '';
    }
  }

  if (!candidate) {
    return null;
  }

  let resolved = candidate;
  if (candidate.startsWith('/')) {
    const baseRaw = String(siteUrl || '').trim();
    if (!baseRaw) return null;
    try {
      const baseParsed = new URL(baseRaw);
      if (baseParsed.protocol !== 'https:' || baseParsed.username || baseParsed.password) {
        return null;
      }
      resolved = new URL(candidate, baseParsed.origin).toString();
    } catch {
      return null;
    }
  }

  try {
    const parsed = new URL(resolved);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (
      !hostname ||
      hostname === 'localhost' ||
      hostname === '::1' ||
      hostname === '[::1]' ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal') ||
      PRIVATE_OR_LOCAL_IP_PATTERN.test(hostname)
    ) {
      return null;
    }
    const finalUrl = parsed.toString();
    return finalUrl.length <= 256 ? finalUrl : null;
  } catch {
    return null;
  }
}

function buildOrderItems(order, formattedAmount) {
  const qty =
    Number.isInteger(Number(order?.quantity)) && Number(order.quantity) > 0
      ? Number(order.quantity)
      : 1;
  const rawUnitPrice = Number(order?.unit_price);
  const hasRealUnitPrice = Number.isFinite(rawUnitPrice) && rawUnitPrice > 0;
  const unitPrice = hasRealUnitPrice ? rawUnitPrice.toFixed(2) : formattedAmount;
  const rawCategory = String(order?.product_category || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 50);
  const pictureUrl = resolveOrderItemPictureUrl(order?.product_image_url);

  const items = [
    {
      external_code: String(order?.product_id ?? order?.id ?? '1'),
      title: String(order?.product_name || 'Produto').trim().slice(0, 256) || 'Produto',
      description:
        String(order?.product_description || order?.product_name || 'Produto religioso')
          .trim()
          .slice(0, 256) || 'Produto religioso',
      category_id: rawCategory || 'others',
      quantity: qty,
      unit_price: unitPrice,
      ...(pictureUrl ? { picture_url: pictureUrl } : {}),
    },
  ];

  if (hasRealUnitPrice) {
    const rawShippingCost = Number(order?.shipping_cost);
    if (Number.isFinite(rawShippingCost) && rawShippingCost > 0) {
      const shippingCostFixed = Number(rawShippingCost.toFixed(2));
      if (shippingCostFixed > 0) {
        items.push({
          external_code: `shipping-${order?.id ?? order?.product_id ?? '1'}`,
          title: 'Frete',
          description:
            order?.shipping_type === 'calculated'
              ? 'Frete calculado de entrega'
              : 'Frete fixo de entrega',
          category_id: 'shipping',
          quantity: 1,
          unit_price: shippingCostFixed.toFixed(2),
        });
      }
    }
  }

  return items;
}

function buildOrderAdditionalInfo(customer) {
  const info = {
    'payer.authentication_type': 'WEB',
  };
  if (customer?.created_at) {
    const parsedTime = Date.parse(customer.created_at);
    if (Number.isFinite(parsedTime)) {
      info['payer.registration_date'] = new Date(parsedTime).toISOString();
    }
  }
  return info;
}

function buildPayerAddress(address, { requireComplete = false } = {}) {
  if (!address || typeof address !== 'object') return null;
  const zipCode = String(address.cep || address.zip_code || '').replace(/\D/g, '');
  const streetName = String(address.street || address.street_name || '').trim();
  const rawStreetNumber = String(address.number || address.street_number || '').trim();
  const rawNeighborhood = String(address.neighborhood || '').trim();
  const city = String(address.city || '').trim();
  const complement = String(address.complement || '').trim().slice(0, 100);
  const state = String(address.state || address.federal_unit || '')
    .trim()
    .toUpperCase()
    .slice(0, 2);

  if (!zipCode && !streetName) return null;
  if (
    requireComplete &&
    (zipCode.length !== 8 ||
      streetName.length < 2 ||
      !rawStreetNumber ||
      rawNeighborhood.length < 2 ||
      city.length < 2 ||
      !VALID_BR_STATES.has(state))
  ) {
    return null;
  }

  return {
    ...(zipCode ? { zip_code: zipCode } : {}),
    ...(streetName ? { street_name: streetName } : {}),
    street_number: rawStreetNumber || 'S/N',
    neighborhood: rawNeighborhood || 'Centro',
    ...(city ? { city } : {}),
    ...(state ? { state } : {}),
    ...(complement ? { complement } : {}),
  };
}

function buildOrderPaymentMethodSpec({ paymentMethod, paymentDetails, fallbackMethodId }) {
  if (paymentMethod === 'pix') {
    return { id: 'pix', type: 'bank_transfer' };
  }
  if (paymentMethod === 'ticket') {
    return { id: fallbackMethodId || 'boleto', type: 'ticket' };
  }

  const explicitType = paymentDetails.paymentTypeId;
  const cardType =
    explicitType === 'credit_card' ||
    explicitType === 'debit_card' ||
    explicitType === 'prepaid_card'
      ? explicitType
      : paymentMethod === 'debit_card'
        ? 'debit_card'
        : 'credit_card';

  const spec = {
    id: fallbackMethodId || (paymentMethod === 'debit_card' ? 'debelo' : 'visa'),
    type: cardType,
    ...(paymentDetails.token ? { token: paymentDetails.token } : {}),
    statement_descriptor: sanitizeStatementDescriptor(process.env.MP_STATEMENT_DESCRIPTOR),
  };

  if (cardType !== 'prepaid_card') {
    spec.installments = Number(paymentDetails.installments) || 1;
  }

  return spec;
}

function getPaymentPriority(payment) {
  const status = mapMercadoPagoStatus(payment?.status, payment?.status_detail);
  if (status === 'approved') return 5;
  if (status === 'refunded' || status === 'charged_back') return 4;
  if (status === 'authorized' || status === 'in_process') return 3;
  if (status === 'pending') return 2;
  return 1;
}

export function selectPrimaryOrderPayment(orderData) {
  const payments = orderData?.transactions?.payments;
  if (!Array.isArray(payments) || payments.length === 0) {
    return null;
  }
  if (payments.length === 1) {
    return payments[0];
  }
  let selected = payments[0];
  let bestScore = getPaymentPriority(selected);
  for (let i = 1; i < payments.length; i += 1) {
    const candidate = payments[i];
    const score = getPaymentPriority(candidate);
    if (score >= bestScore) {
      selected = candidate;
      bestScore = score;
    }
  }
  return selected;
}

/**
 * Detecta falha transitória do gateway: `status === 'failed'` com
 * `status_detail === 'processing_error'` na transação (ou na Order).
 */
function isTransientGatewayFailure(orderData) {
  if (!orderData || String(orderData.status || '').trim().toLowerCase() !== 'failed') {
    return false;
  }
  const tx = selectPrimaryOrderPayment(orderData) || {};
  return [tx.status_detail, orderData.status_detail]
    .map((detail) => String(detail || '').trim().toLowerCase())
    .some((detail) => MP_TRANSIENT_FAILURE_DETAILS.has(detail));
}

function extractSafeThreeDsInfo(orderData, tx) {
  const rawUrl =
    tx?.three_ds_info?.external_resource_url ||
    tx?.payment_method?.data?.external_resource_url ||
    tx?.payment_method?.three_ds_info?.external_resource_url ||
    orderData?.three_ds_info?.external_resource_url ||
    null;
  const threeDsUrl = sanitizeExternalHttpsUrl(rawUrl);

  const rawCreq =
    tx?.three_ds_info?.creq ||
    tx?.payment_method?.data?.creq ||
    orderData?.three_ds_info?.creq ||
    null;
  const threeDsCreq =
    typeof rawCreq === 'string' && rawCreq.trim() ? rawCreq.trim().slice(0, 4096) : null;

  return { threeDsUrl, threeDsCreq };
}

function normalizeOrderResponse(orderData, fallbackMethodId, { forceRejected = false } = {}) {
  const tx = selectPrimaryOrderPayment(orderData) || {};
  const txPm = tx.payment_method || {};
  const legacyTxData = orderData?.point_of_interaction?.transaction_data || {};
  const statusDetail = tx.status_detail || orderData?.status_detail || null;
  const resolvedStatus = forceRejected
    ? 'rejected'
    : mapMercadoPagoStatus(orderData?.status || tx.status, statusDetail);

  const rawTicketUrl =
    txPm.ticket_url ||
    legacyTxData.ticket_url ||
    orderData?.transaction_details?.external_resource_url ||
    null;
  const { threeDsUrl, threeDsCreq } = extractSafeThreeDsInfo(orderData, tx);
  const parsedInstallments = Number(txPm.installments);
  const { totalAmount, paidAmount, currencyId, externalReference } =
    extractGatewayFinancialMetadata(orderData, tx);

  return {
    mpPaymentId: String(orderData.id),
    mpPreferenceId: orderData.user_id
      ? String(orderData.user_id)
      : orderData.collector_id
        ? String(orderData.collector_id)
        : null,
    paymentStatus: resolvedStatus,
    ...(totalAmount !== undefined ? { totalAmount } : {}),
    ...(paidAmount !== undefined ? { paidAmount } : {}),
    ...(currencyId !== undefined ? { currencyId } : {}),
    ...(externalReference !== undefined ? { externalReference } : {}),
    paymentPayload: {
      qr_code: txPm.qr_code || legacyTxData.qr_code || null,
      qr_code_base64: txPm.qr_code_base64 || legacyTxData.qr_code_base64 || null,
      ticket_url: normalizeMercadoPagoTicketUrl(rawTicketUrl),
      digitable_line:
        txPm.digitable_line || txPm.barcode_content || orderData?.barcode?.content || null,
      barcode_content: txPm.barcode_content || null,
      status_detail: statusDetail,
      mp_order_status: orderData?.status || null,
      mp_transaction_id: tx.id ? String(tx.id) : null,
      payment_method_id: txPm.id || orderData?.payment_method_id || fallbackMethodId,
      payment_type_id: txPm.type || null,
      date_of_expiration: tx.date_of_expiration || orderData?.date_of_expiration || null,
      ...(Number.isInteger(parsedInstallments) && parsedInstallments > 0
        ? { installments: parsedInstallments }
        : {}),
      ...(threeDsUrl ? { three_ds_url: threeDsUrl } : {}),
      ...(threeDsCreq ? { three_ds_creq: threeDsCreq } : {}),
    },
  };
}

export async function createMercadoPagoPayment({
  order,
  customer,
  paymentMethod,
  paymentDetails = {},
}) {
  const accessToken = process.env.MP_ACCESS_TOKEN;

  if (accessToken && typeof global.fetch === 'function') {
    const mpMethodId =
      paymentMethod === 'pix'
        ? 'pix'
        : paymentMethod === 'ticket'
          ? paymentDetails.paymentMethodId || 'boleto'
          : paymentDetails.paymentMethodId || (paymentMethod === 'debit_card' ? 'debelo' : 'visa');

    const payerEmail = String(customer?.email || '').trim();
    if (!payerEmail || !payerEmail.includes('@')) {
      throw createPayerValidationError('E-mail do pagador obrigatório para processar o pagamento.');
    }

    const payerName = buildPayerName(customer?.name, paymentDetails?.cardHolderName);
    if (payerName.firstName && !payerName.hasSurname) {
      logger.warn(
        'MercadoPago',
        `Pedido #${order?.id ?? '?'}: pagador sem sobrenome explícito; enviando nome informado sem placeholder sintético.`
      );
    }
    if (paymentMethod === 'ticket' && !payerName.firstName) {
      throw createPayerValidationError('Nome do pagador obrigatório para emissão do boleto bancário.');
    }

    const payer = {
      email: payerEmail,
      ...(payerName.firstName ? { first_name: payerName.firstName } : {}),
      ...(payerName.lastName ? { last_name: payerName.lastName } : {}),
    };

    const identification = buildPayerIdentification(paymentDetails.payerDocument);
    if (paymentMethod === 'ticket' && !identification) {
      throw createPayerValidationError(
        'CPF ou CNPJ válido é obrigatório para emissão do boleto bancário.'
      );
    }
    if (identification) {
      payer.identification = identification;
    }

    const payerPhone = buildPayerPhone(customer?.phone);
    if (payerPhone) {
      payer.phone = payerPhone;
    }

    const payerAddress = buildPayerAddress(
      paymentDetails.address || order.delivery_address || order.shipping_address,
      { requireComplete: true }
    );
    if (paymentMethod === 'ticket' && !payerAddress) {
      throw createPayerValidationError(
        'Endereço completo válido (CEP de 8 dígitos, rua, número, bairro, cidade e UF) é obrigatório para emissão do boleto bancário.'
      );
    }
    if (payerAddress) {
      payer.address = payerAddress;
    }

    const formattedAmount = Number(order.total_amount).toFixed(2);
    const paymentMethodSpec = buildOrderPaymentMethodSpec({
      paymentMethod,
      paymentDetails,
      fallbackMethodId: mpMethodId,
    });

    const paymentEntry = {
      amount: formattedAmount,
      ...(paymentMethod === 'pix' ? { expiration_time: MP_PIX_EXPIRATION_TIME } : {}),
      ...(paymentMethod === 'ticket' ? { expiration_time: MP_TICKET_EXPIRATION_TIME } : {}),
      payment_method: paymentMethodSpec,
    };

    const body = {
      type: 'online',
      processing_mode: 'automatic',
      total_amount: formattedAmount,
      external_reference: String(order.id ?? ''),
      description: `Pedido #${order.id} — ${order.product_name || 'Produto'}`.slice(0, 250),
      items: buildOrderItems(order, formattedAmount),
      payer,
      ...(payerAddress?.state && VALID_BR_STATES.has(payerAddress.state)
        ? { config: { location: { state_id: `BR-${payerAddress.state}` } } }
        : {}),
      additional_info: buildOrderAdditionalInfo(customer),
      transactions: {
        payments: [paymentEntry],
      },
    };

    const idempotencyKey = order?.id ? `caminhar-order-${order.id}` : randomUUID();
    const rawDeviceId = String(paymentDetails.deviceSessionId || '').trim();
    const deviceSessionHeader = MP_DEVICE_SESSION_ID_PATTERN.test(rawDeviceId)
      ? { 'X-meli-session-id': rawDeviceId }
      : {};

    const postOrder = async (key) => {
      let response;
      try {
        response = await fetch('https://api.mercadopago.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'X-Idempotency-Key': key,
            ...deviceSessionHeader,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(MP_PAYMENT_CREATE_TIMEOUT_MS),
        });
      } catch (networkError) {
        const error = new Error(
          `MP_API_ERROR: falha de rede ao criar pagamento (${networkError?.name || 'erro'})`,
          { cause: networkError }
        );
        error.statusCode = 502;
        error.userMessage =
          'Falha de conexão com o Mercado Pago ao processar o pagamento. Tente novamente em instantes.';
        throw error;
      }

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        const parsedErr = response.status === 402 ? tryParseJson(errBody) : null;
        if (response.status === 402 && parsedErr?.data?.id) {
          return {
            rejected: normalizeOrderResponse(parsedErr.data, mpMethodId, { forceRejected: true }),
          };
        }
        throw parseMercadoPagoError(response.status, errBody, response.headers);
      }

      return { data: await response.json() };
    };

    const firstAttempt = await postOrder(idempotencyKey);
    if (firstAttempt.rejected) {
      return firstAttempt.rejected;
    }

    let mpData = firstAttempt.data;
    if (MP_TRANSIENT_RETRY_METHODS.has(paymentMethod) && isTransientGatewayFailure(mpData)) {
      logger.warn(
        'MercadoPago',
        `Pedido #${order?.id ?? '?'}: gateway respondeu failed/processing_error ao criar a Order; repetindo uma vez.`
      );
      await sleep(MP_TRANSIENT_RETRY_DELAY_MS);
      const retryAttempt = await postOrder(`${idempotencyKey}-r1`);
      if (retryAttempt.rejected) {
        return retryAttempt.rejected;
      }
      mpData = retryAttempt.data;
    }

    return normalizeOrderResponse(mpData, mpMethodId);
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('MP_NOT_CONFIGURED');
  }

  // Modo sandbox local para desenvolvimento e testes automatizados
  const nowSuffix = `${order.id}_${Date.now()}`;

  if (paymentMethod === 'pix') {
    return {
      mpPaymentId: `mp_pix_${nowSuffix}`,
      mpPreferenceId: null,
      paymentStatus: 'pending',
      paymentPayload: {
        qr_code: `00020126580014BR.GOV.BCB.PIX0136caminhar-pedido-${order.id}520400005303986540${Number(order.total_amount).toFixed(2)}`,
        qr_code_base64: null,
      },
    };
  }

  if (paymentMethod === 'ticket') {
    return {
      mpPaymentId: `mp_bol_${nowSuffix}`,
      mpPreferenceId: null,
      paymentStatus: 'pending',
      paymentPayload: {
        digitable_line: `23793.38128 60000.000003 00000.000400 1 999900000${Math.round(Number(order.total_amount) * 100)}`,
        ticket_url: `/minha-conta?pedido=${order.id}`,
      },
    };
  }

  return {
    mpPaymentId: `mp_card_${nowSuffix}`,
    mpPreferenceId: null,
    paymentStatus: 'approved',
    paymentPayload: {
      installments: Number(paymentDetails.installments) || 1,
      card_last_digits: String(paymentDetails.lastFourDigits || paymentDetails.cardNumber || '0000').slice(-4),
    },
  };
}

const MP_STATUS_LOOKUP_TIMEOUT_MS = 8000;
const MP_ORDER_ID_PATTERN = /^[A-Za-z0-9_-]{3,128}$/;

export function isValidMercadoPagoOrderId(value) {
  const normalized = String(value || '').trim();
  return MP_ORDER_ID_PATTERN.test(normalized);
}

/**
 * Consulta na API do Mercado Pago os detalhes atualizados de uma Order (`/v1/orders/{id}`) ou
 * pagamento legado (`/v1/payments/{id}`) e normaliza status e metadados relevantes.
 */
export async function fetchMercadoPagoPaymentDetails(paymentId, { eventType } = {}) {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken || typeof global.fetch !== 'function') {
    throw new Error('MP_NOT_CONFIGURED');
  }

  const normalizedId = String(paymentId || '').trim();
  if (!MP_ORDER_ID_PATTERN.test(normalizedId)) {
    const error = new Error('MP_INVALID_PAYMENT_ID');
    error.code = 'MP_INVALID_PAYMENT_ID';
    error.status = 400;
    error.statusCode = 400;
    error.userMessage = 'Identificador de pagamento no Mercado Pago inválido.';
    throw error;
  }
  const isOrderLookup = eventType === 'order' || /^ORD/i.test(normalizedId);
  const endpoint = isOrderLookup
    ? `https://api.mercadopago.com/v1/orders/${encodeURIComponent(normalizedId)}`
    : `https://api.mercadopago.com/v1/payments/${encodeURIComponent(normalizedId)}`;

  let response;
  try {
    response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(MP_STATUS_LOOKUP_TIMEOUT_MS),
    });
  } catch (error) {
    const apiErr = new Error(
      `MP_API_ERROR: falha de rede ao consultar pagamento (${error?.name || 'erro'})`,
      { cause: error }
    );
    apiErr.status = 502;
    apiErr.statusCode = 502;
    throw apiErr;
  }

  if (!response.ok) {
    const apiErr = new Error(`MP_API_ERROR: consulta de pagamento retornou HTTP ${response.status}`);
    apiErr.status = response.status;
    apiErr.statusCode = response.status;
    const retryAfterSeconds = parseRetryAfterHeader(response.headers);
    if (retryAfterSeconds !== null) {
      apiErr.retryAfterSeconds = retryAfterSeconds;
    }
    throw apiErr;
  }

  const data = await response.json().catch(() => null);
  if (!data || typeof data.status !== 'string' || !data.status) {
    throw new Error('MP_INVALID_RESPONSE: pagamento sem status');
  }

  const tx = selectPrimaryOrderPayment(data);
  const detail = tx?.status_detail || data?.status_detail || '';
  const { threeDsUrl, threeDsCreq } = extractSafeThreeDsInfo(data, tx);
  const { totalAmount, paidAmount, currencyId } = extractGatewayFinancialMetadata(data, tx);
  return {
    paymentStatus: mapMercadoPagoStatus(data.status, detail),
    rawStatus: data.status,
    mpOrderStatus: data.status,
    statusDetail: detail || null,
    externalReference: data.external_reference != null ? String(data.external_reference) : null,
    transactionId: tx?.id ? String(tx.id) : null,
    ...(totalAmount !== undefined ? { totalAmount } : {}),
    ...(paidAmount !== undefined ? { paidAmount } : {}),
    ...(currencyId !== undefined ? { currencyId } : {}),
    ...(threeDsUrl ? { threeDsUrl } : {}),
    ...(threeDsCreq ? { threeDsCreq } : {}),
  };
}

/**
 * Consulta detalhes autoritativos de uma contestação/chargeback na API do Mercado Pago
 * (`GET /v1/chargebacks/{id}`), preservando `statusCode` e `retryAfterSeconds`.
 */
export async function fetchMercadoPagoChargebackDetails(chargebackId) {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken || typeof global.fetch !== 'function') {
    throw new Error('MP_NOT_CONFIGURED');
  }

  const normalizedId = String(chargebackId || '').trim();
  if (!MP_ORDER_ID_PATTERN.test(normalizedId)) {
    const error = new Error('MP_INVALID_PAYMENT_ID');
    error.code = 'MP_INVALID_PAYMENT_ID';
    error.status = 400;
    error.statusCode = 400;
    error.userMessage = 'Identificador de contestação no Mercado Pago inválido.';
    throw error;
  }

  const endpoint = `https://api.mercadopago.com/v1/chargebacks/${encodeURIComponent(normalizedId)}`;
  let response;
  try {
    response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(MP_STATUS_LOOKUP_TIMEOUT_MS),
    });
  } catch (error) {
    const apiErr = new Error(
      `MP_API_ERROR: falha de rede ao consultar contestação (${error?.name || 'erro'})`,
      { cause: error }
    );
    apiErr.status = 502;
    apiErr.statusCode = 502;
    throw apiErr;
  }

  if (!response.ok) {
    const apiErr = new Error(
      `MP_API_ERROR: consulta de contestação retornou HTTP ${response.status}`
    );
    apiErr.status = response.status;
    apiErr.statusCode = response.status;
    const retryAfterSeconds = parseRetryAfterHeader(response.headers);
    if (retryAfterSeconds !== null) {
      apiErr.retryAfterSeconds = retryAfterSeconds;
    }
    throw apiErr;
  }

  const data = await response.json().catch(() => null);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('MP_INVALID_RESPONSE: contestação inválida');
  }

  const paymentIds = Array.isArray(data.payments)
    ? data.payments
        .map((p) => String(typeof p === 'object' && p !== null ? (p.id ?? '') : p).trim())
        .filter(Boolean)
    : data.payment_id != null
      ? [String(data.payment_id).trim()].filter(Boolean)
      : [];

  const coverageApplied = typeof data.coverage_applied === 'boolean' ? data.coverage_applied : null;
  const statusDetail =
    coverageApplied === false
      ? 'charged_back'
      : typeof data.status_detail === 'string' && data.status_detail.trim()
        ? data.status_detail.trim()
        : 'in_mediation';

  return {
    chargebackId: String(data.id || normalizedId),
    orderId: data.order_id != null ? String(data.order_id).trim() || null : null,
    paymentIds,
    externalReference:
      data.external_reference != null ? String(data.external_reference).trim() || null : null,
    rawStatus: typeof data.status === 'string' && data.status.trim() ? data.status.trim() : 'charged_back',
    statusDetail,
    documentationRequired: Boolean(data.documentation_required),
    coverageApplied,
  };
}

const MP_WEBHOOK_MAX_AGE_SECONDS = 900; // 15 minutos

/**
 * Monta o manifesto canônico HMAC-SHA256 v2 do Mercado Pago.
 * Conforme documentação oficial, campos ausentes/vazios (`data.id`, `x-request-id`)
 * são omitidos do manifesto em vez de gerar segmento vazio.
 */
export function buildMercadoPagoWebhookManifest({
  dataId = '',
  requestIdHeader = '',
  ts = '',
} = {}) {
  const normalizedDataId = String(dataId || '').trim().toLowerCase();
  const normalizedRequestId = String(requestIdHeader || '').trim();
  const normalizedTs = String(ts || '').trim();
  const segments = [];
  if (normalizedDataId) segments.push(`id:${normalizedDataId}`);
  if (normalizedRequestId) segments.push(`request-id:${normalizedRequestId}`);
  if (normalizedTs) segments.push(`ts:${normalizedTs}`);
  return segments.length > 0 ? `${segments.join(';')};` : '';
}

/**
 * Valida a assinatura HMAC-SHA256 enviada pelo Mercado Pago no header `x-signature`
 * e impõe janela temporal anti-replay sobre o timestamp `ts`.
 */
export function verifyMercadoPagoWebhookSignature({
  signatureHeader,
  requestIdHeader = '',
  dataId = '',
  secret = process.env.MP_WEBHOOK_SECRET,
  nowSeconds = Math.floor(Date.now() / 1000),
  maxAgeSeconds = MP_WEBHOOK_MAX_AGE_SECONDS,
}) {
  if (!secret) {
    // Em ambiente sem segredo configurado (dev/test), permite apenas fora de produção
    return process.env.NODE_ENV !== 'production';
  }
  if (!signatureHeader || typeof signatureHeader !== 'string') {
    return false;
  }

  const parts = {};
  for (const piece of signatureHeader.split(',')) {
    const trimmed = piece.trim();
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex > 0) {
      const k = trimmed.slice(0, eqIndex).trim();
      const v = trimmed.slice(eqIndex + 1).trim();
      if (k && v) parts[k] = v;
    }
  }

  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1 || !/^\d+$/.test(ts) || !/^[0-9a-f]{64}$/i.test(v1)) {
    return false;
  }

  const rawTs = Number(ts);
  const tsSeconds = rawTs > 1e12 ? Math.floor(rawTs / 1000) : rawTs;
  if (
    !Number.isFinite(tsSeconds) ||
    (maxAgeSeconds > 0 && Math.abs(nowSeconds - tsSeconds) > maxAgeSeconds)
  ) {
    return false;
  }

  // Especificação v2 do Mercado Pago: valores alfanuméricos de `data.id` no manifesto devem ir em minúsculas.
  const manifest = buildMercadoPagoWebhookManifest({ dataId, requestIdHeader, ts });
  const computed = createHmac('sha256', secret).update(manifest).digest('hex');

  try {
    const bufA = Buffer.from(computed, 'hex');
    const bufB = Buffer.from(v1, 'hex');
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Solicita estorno total de uma Order do Mercado Pago via Orders API (`POST /v1/orders/{id}/refund`).
 * Em ambiente não produtivo sem credenciais ou para pedidos simulados (`mp_*`), emula o estorno localmente.
 */
export async function refundMercadoPagoOrder(mpOrderId, { orderId = null, idempotencyKey = '' } = {}) {
  const normalizedOrderId = String(mpOrderId || '').trim();
  if (!MP_ORDER_ID_PATTERN.test(normalizedOrderId)) {
    const error = new Error('MP_INVALID_ORDER_ID');
    error.code = 'MP_INVALID_ORDER_ID';
    error.status = 400;
    error.statusCode = 400;
    error.userMessage = 'Identificador do pedido no Mercado Pago inválido para estorno.';
    throw error;
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;
  const isProduction = process.env.NODE_ENV === 'production';
  const isSimulatedOrder = normalizedOrderId.startsWith('mp_');

  if (isProduction && !accessToken) {
    const error = new Error('MP_NOT_CONFIGURED');
    error.code = 'MP_NOT_CONFIGURED';
    error.status = 503;
    error.statusCode = 503;
    error.userMessage = 'Gateway Mercado Pago não configurado em produção.';
    throw error;
  }

  if (isProduction && isSimulatedOrder) {
    const error = new Error('MP_SANDBOX_ORDER_IN_PRODUCTION');
    error.code = 'MP_SANDBOX_ORDER_IN_PRODUCTION';
    error.status = 400;
    error.statusCode = 400;
    error.userMessage = 'Não é possível estornar um pedido simulado em ambiente de produção.';
    throw error;
  }

  if (!accessToken || isSimulatedOrder || typeof global.fetch !== 'function') {
    return {
      mpOrderId: normalizedOrderId,
      mpTransactionId: null,
      paymentStatus: 'refunded',
      mpOrderStatus: 'refunded',
      statusDetail: 'refunded',
      refundMode: 'sandbox',
      refundedAt: new Date().toISOString(),
    };
  }

  const rawKey = String(
    idempotencyKey || (orderId ? `caminhar-refund-${orderId}` : `caminhar-refund-${normalizedOrderId}`)
  )
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '');
  const safeIdempotencyKey = (rawKey || `caminhar-refund-${randomUUID()}`).slice(0, 64);

  let response;
  try {
    response = await fetch(
      `https://api.mercadopago.com/v1/orders/${encodeURIComponent(normalizedOrderId)}/refund`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-Idempotency-Key': safeIdempotencyKey,
        },
        signal: AbortSignal.timeout(MP_PAYMENT_CREATE_TIMEOUT_MS),
      }
    );
  } catch (networkError) {
    const error = new Error(
      `MP_REFUND_UNAVAILABLE: falha de rede ao solicitar estorno (${networkError?.name || 'erro'})`,
      { cause: networkError }
    );
    error.code = 'MP_REFUND_UNAVAILABLE';
    error.status = 502;
    error.statusCode = 502;
    error.userMessage =
      'Não foi possível comunicar com o Mercado Pago para processar o estorno. Tente novamente.';
    throw error;
  }

  const rawBody = await response.text().catch(() => '');
  const parsed = tryParseJson(rawBody);

  if (!response.ok) {
    const detail =
      parsed?.errors?.[0]?.message ||
      parsed?.errors?.[0]?.description ||
      parsed?.cause?.[0]?.description ||
      parsed?.message ||
      `Erro HTTP ${response.status}`;

    if (response.status === 401 || response.status === 403) {
      const error = new Error(`MP_AUTH_ERROR: ${response.status}`);
      error.code = 'MP_AUTH_ERROR';
      error.status = 502;
      error.statusCode = 502;
      error.userMessage =
        'Credenciais do Mercado Pago inválidas ou sem permissão para estornar pedidos.';
      throw error;
    }

    if (response.status === 429 || response.status >= 500) {
      const retryAfterSeconds = parseRetryAfterHeader(response.headers);
      const error = new Error(`MP_REFUND_UNAVAILABLE: ${response.status}`);
      error.code = 'MP_REFUND_UNAVAILABLE';
      error.status = 502;
      error.statusCode = 502;
      if (retryAfterSeconds !== null) {
        error.retryAfterSeconds = retryAfterSeconds;
      }
      error.userMessage =
        response.status === 429
          ? 'Limite de requisições no Mercado Pago ao solicitar estorno. Aguarde alguns segundos e tente novamente.'
          : 'Serviço de estorno do Mercado Pago temporariamente indisponível. Tente novamente.';
      throw error;
    }

    const error = new Error(`MP_REFUND_REJECTED: ${response.status} ${detail}`);
    error.code = 'MP_REFUND_REJECTED';
    error.status = 422;
    error.statusCode = 422;
    error.mpStatus = response.status;
    error.userMessage = `O Mercado Pago recusou o estorno: ${detail}`;
    throw error;
  }

  const primaryPayment = selectPrimaryOrderPayment(parsed);
  return {
    mpOrderId: parsed?.id ? String(parsed.id) : normalizedOrderId,
    mpTransactionId: primaryPayment?.id ? String(primaryPayment.id) : null,
    paymentStatus: 'refunded',
    mpOrderStatus: parsed?.status || 'refunded',
    statusDetail: primaryPayment?.status_detail || parsed?.status_detail || 'refunded',
    refundMode: 'live',
    refundedAt: new Date().toISOString(),
  };
}

/**
 * Cancela uma Order pendente no Mercado Pago via Orders API (`POST /v1/orders/{id}/cancel`).
 * Usado na expiração de pedidos abandonados para impedir pagamento tardio de PIX/boleto
 * depois que o estoque local já foi devolvido.
 *
 * - Pedido simulado (`mp_*`) ou ambiente sem credencial: emula o cancelamento localmente.
 * - Em produção, pedido simulado é rejeitado (guarda `MP_SANDBOX_ORDER_IN_PRODUCTION`).
 * - `404`: a Order já não existe no gateway; tratado como cancelamento idempotente.
 * - `401/403`: credencial inválida; `5xx`/rede: indisponibilidade; demais recusas: `MP_CANCEL_REJECTED`.
 */
export async function cancelMercadoPagoOrder(mpOrderId, { orderId = null, idempotencyKey = '' } = {}) {
  const normalizedOrderId = String(mpOrderId || '').trim();
  if (!MP_ORDER_ID_PATTERN.test(normalizedOrderId)) {
    const error = new Error('MP_INVALID_ORDER_ID');
    error.code = 'MP_INVALID_ORDER_ID';
    error.status = 400;
    error.statusCode = 400;
    error.userMessage = 'Identificador do pedido no Mercado Pago inválido para cancelamento.';
    throw error;
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;
  const isProduction = process.env.NODE_ENV === 'production';
  const isSimulatedOrder = normalizedOrderId.startsWith('mp_');

  if (isProduction && !accessToken) {
    const error = new Error('MP_NOT_CONFIGURED');
    error.code = 'MP_NOT_CONFIGURED';
    error.status = 503;
    error.statusCode = 503;
    error.userMessage = 'Gateway Mercado Pago não configurado em produção.';
    throw error;
  }

  if (isProduction && isSimulatedOrder) {
    const error = new Error('MP_SANDBOX_ORDER_IN_PRODUCTION');
    error.code = 'MP_SANDBOX_ORDER_IN_PRODUCTION';
    error.status = 400;
    error.statusCode = 400;
    error.userMessage = 'Não é possível cancelar um pedido simulado em ambiente de produção.';
    throw error;
  }

  if (!accessToken || isSimulatedOrder || typeof global.fetch !== 'function') {
    return {
      mpOrderId: normalizedOrderId,
      paymentStatus: 'cancelled',
      mpOrderStatus: 'canceled',
      statusDetail: 'canceled',
      cancelMode: 'sandbox',
      cancelledAt: new Date().toISOString(),
    };
  }

  const rawKey = String(
    idempotencyKey || (orderId ? `caminhar-cancel-${orderId}` : `caminhar-cancel-${normalizedOrderId}`)
  )
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '');
  const safeIdempotencyKey = (rawKey || `caminhar-cancel-${randomUUID()}`).slice(0, 64);

  let response;
  try {
    response = await fetch(
      `https://api.mercadopago.com/v1/orders/${encodeURIComponent(normalizedOrderId)}/cancel`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-Idempotency-Key': safeIdempotencyKey,
        },
        signal: AbortSignal.timeout(MP_PAYMENT_CREATE_TIMEOUT_MS),
      }
    );
  } catch (networkError) {
    const error = new Error(
      `MP_CANCEL_UNAVAILABLE: falha de rede ao cancelar pedido (${networkError?.name || 'erro'})`,
      { cause: networkError }
    );
    error.code = 'MP_CANCEL_UNAVAILABLE';
    error.status = 502;
    error.statusCode = 502;
    error.userMessage =
      'Não foi possível comunicar com o Mercado Pago para cancelar o pedido. Tente novamente.';
    throw error;
  }

  const rawBody = await response.text().catch(() => '');
  const parsed = tryParseJson(rawBody);

  if (!response.ok) {
    // A Order já não existe no gateway: não há cobrança pendente a bloquear.
    if (response.status === 404) {
      return {
        mpOrderId: normalizedOrderId,
        paymentStatus: 'cancelled',
        mpOrderStatus: 'canceled',
        statusDetail: 'not_found',
        cancelMode: 'not_found',
        cancelledAt: new Date().toISOString(),
      };
    }

    const detail =
      parsed?.errors?.[0]?.message ||
      parsed?.errors?.[0]?.description ||
      parsed?.cause?.[0]?.description ||
      parsed?.message ||
      `Erro HTTP ${response.status}`;

    if (response.status === 401 || response.status === 403) {
      const error = new Error(`MP_AUTH_ERROR: ${response.status}`);
      error.code = 'MP_AUTH_ERROR';
      error.status = 502;
      error.statusCode = 502;
      error.userMessage =
        'Credenciais do Mercado Pago inválidas ou sem permissão para cancelar pedidos.';
      throw error;
    }

    // A Order já está cancelada no gateway: trata 409/order_already_canceled como idempotente.
    if (response.status === 409 && parsed?.errors?.[0]?.code === 'order_already_canceled') {
      return {
        mpOrderId: normalizedOrderId,
        paymentStatus: 'cancelled',
        mpOrderStatus: 'canceled',
        statusDetail: 'already_canceled',
        cancelMode: 'already_canceled',
        cancelledAt: new Date().toISOString(),
      };
    }

    if (response.status === 429 || response.status >= 500) {
      const retryAfterSeconds = parseRetryAfterHeader(response.headers);
      const error = new Error(`MP_CANCEL_UNAVAILABLE: ${response.status}`);
      error.code = 'MP_CANCEL_UNAVAILABLE';
      error.status = 502;
      error.statusCode = 502;
      if (retryAfterSeconds !== null) {
        error.retryAfterSeconds = retryAfterSeconds;
      }
      error.userMessage =
        response.status === 429
          ? 'Limite de requisições no Mercado Pago ao cancelar o pedido. Aguarde alguns segundos e tente novamente.'
          : 'Serviço de cancelamento do Mercado Pago temporariamente indisponível. Tente novamente.';
      throw error;
    }

    const error = new Error(`MP_CANCEL_REJECTED: ${response.status} ${detail}`);
    error.code = 'MP_CANCEL_REJECTED';
    error.status = 422;
    error.statusCode = 422;
    error.mpStatus = response.status;
    error.userMessage = `O Mercado Pago recusou o cancelamento: ${detail}`;
    throw error;
  }

  const primaryPayment = selectPrimaryOrderPayment(parsed);
  const normalizedStatus = mapMercadoPagoStatus(
    parsed?.status || primaryPayment?.status,
    primaryPayment?.status_detail || parsed?.status_detail || ''
  );

  return {
    mpOrderId: parsed?.id ? String(parsed.id) : normalizedOrderId,
    paymentStatus: normalizedStatus,
    mpOrderStatus: parsed?.status || 'canceled',
    statusDetail: primaryPayment?.status_detail || parsed?.status_detail || 'canceled',
    cancelMode: 'live',
    cancelledAt: new Date().toISOString(),
  };
}
