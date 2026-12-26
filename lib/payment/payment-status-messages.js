/**
 * Mapeia status e detalhes de retorno do Mercado Pago para feedback claro em pt-BR.
 * Compartilhado entre `/checkout/[id]`, `/minha-conta`, API e domínio de pedidos.
 */

export const MIN_PAYMENT_METHOD_AMOUNTS = Object.freeze({
  pix: 0.01,
  debit_card: 0.5,
  credit_card: 0.5,
  ticket: 4.0,
});

export const VALID_BR_STATES = new Set([
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]);

export const TRANSIENT_PAYMENT_STATUSES = new Set(['pending', 'in_process', 'authorized']);

const DEBIT_CARD_DISABLED_VALUES = new Set(['false', '0', 'off', 'no']);

/**
 * Indica se a modalidade `debit_card` está habilitada pela flag de ambiente.
 * Mantém o padrão habilitado (`true`) quando a flag não foi definida.
 */
export function isDebitCardEnabled(rawFlag) {
  if (rawFlag === undefined || rawFlag === null) {
    return true;
  }
  const normalized = String(rawFlag).trim().toLowerCase();
  if (!normalized) {
    return true;
  }
  return !DEBIT_CARD_DISABLED_VALUES.has(normalized);
}

const REJECTION_DETAIL_MESSAGES = {
  cc_rejected_insufficient_amount:
    'Pagamento recusado por saldo ou limite insuficiente no cartão.',
  insufficient_amount:
    'Pagamento recusado por saldo ou limite insuficiente no cartão.',
  card_insufficient_amount:
    'Pagamento recusado por saldo ou limite insuficiente no cartão.',
  amount_limit_exceeded:
    'O valor da compra excede o limite permitido para este cartão ou meio de pagamento. Contate o banco emissor ou utilize outro meio.',
  cc_rejected_bad_filled_security_code:
    'Código de segurança (CVV) inválido. Confira os dígitos no verso do cartão.',
  invalid_security_code:
    'Código de segurança (CVV) inválido. Confira os dígitos no verso do cartão.',
  cc_rejected_bad_filled_date:
    'Data de validade do cartão inválida. Verifique mês e ano informados.',
  expired_card:
    'Cartão vencido ou data de validade inválida. Verifique mês e ano informados.',
  cc_rejected_bad_filled_card_number:
    'Número do cartão incorreto ou inválido para esta bandeira.',
  cc_rejected_bad_filled_other:
    'Algum dado do cartão ou titular está incorreto. Revise os campos e tente novamente.',
  bad_filled_card_data:
    'Algum dado do cartão ou código de segurança está incorreto. Revise os campos e tente novamente.',
  invalid_card_token:
    'Os dados de segurança do cartão expiraram antes da confirmação. Preencha os dados do cartão novamente e tente outra vez.',
  cc_rejected_invalid_installments:
    'A quantidade de parcelas escolhida não é aceita para este cartão. Escolha outro número de parcelas e tente novamente.',
  invalid_installments:
    'A quantidade de parcelas escolhida não é aceita para este cartão. Escolha outro número de parcelas e tente novamente.',
  cc_rejected_duplicated_payment:
    'O Mercado Pago identificou um pagamento duplicado recente. Verifique Minha Conta antes de tentar novamente.',
  duplicate_payment:
    'O Mercado Pago identificou um pagamento duplicado recente. Verifique Minha Conta antes de tentar novamente.',
  cc_rejected_3ds_challenge:
    'A verificação adicional de segurança (3DS) do banco emissor expirou ou não foi concluída. Tente novamente.',
  '3ds_challenge_expired':
    'A verificação adicional de segurança (3DS) do banco emissor expirou ou não foi concluída. Tente novamente.',
  cc_rejected_call_for_authorize:
    'A operadora solicitou autorização prévia. Entre em contato com o banco emissor do cartão.',
  required_call_for_authorize:
    'A operadora solicitou autorização prévia. Entre em contato com o banco emissor do cartão.',
  cc_rejected_card_disabled:
    'Este cartão está desabilitado para compras online. Contate o banco ou utilize outro meio.',
  card_disabled:
    'Este cartão está desabilitado para compras online. Contate o banco ou utilize outro meio.',
  cc_rejected_max_attempts:
    'Limite de tentativas excedido para este cartão.',
  max_attempts_exceeded:
    'Limite de tentativas excedido para este cartão.',
  cc_rejected_blacklist:
    'Pagamento não autorizado pela análise de segurança do cartão. Nenhum valor foi cobrado; tente outro meio de pagamento.',
  rejected_by_blacklist:
    'Pagamento não autorizado pela análise de segurança do cartão. Nenhum valor foi cobrado; tente outro meio de pagamento.',
  cc_rejected_other_reason:
    'Pagamento recusado pela operadora do cartão. Tente outro meio de pagamento.',
  rejected_other_reason:
    'Pagamento recusado pela operadora do cartão. Tente outro cartão ou outro meio de pagamento.',
  rejected_by_issuer:
    'Pagamento recusado pela operadora do cartão. Tente outro cartão ou outro meio de pagamento.',
  rejected_by_bank:
    'Pagamento recusado pelo banco emissor. Tente outro cartão ou outro meio de pagamento.',
};

const IN_PROCESS_DETAIL_MESSAGES = {
  in_process:
    'Pagamento em análise pelo Mercado Pago. A confirmação será atualizada automaticamente em instantes.',
  in_review:
    'Pagamento em análise automática de segurança pelo Mercado Pago. A confirmação será atualizada automaticamente em instantes.',
  pending_challenge:
    'O banco emissor solicitou uma verificação adicional de segurança (3DS). Conclua a validação ou aguarde a atualização do status.',
  waiting_retry:
    'Pagamento em reprocessamento automático pelo Mercado Pago. Aguarde alguns instantes.',
  pending_contingency:
    'Pagamento em análise pelo Mercado Pago. A confirmação será atualizada automaticamente em instantes.',
  pending_review_manual:
    'Pagamento em revisão manual de segurança. Acompanhe a atualização nesta página ou em Minha Conta.',
};

/**
 * `processing_error` é falha transitória de processamento do gateway, não recusa do
 * pagador: nenhum valor é cobrado e nenhum instrumento (boleto/PIX) chega a existir.
 */
const TRANSIENT_FAILURE_DETAILS = new Set(['processing_error']);
const TRANSIENT_FAILURE_DESCRIPTION =
  'O Mercado Pago não conseguiu processar esta tentativa agora — nenhum valor foi cobrado, o estoque reservado foi liberado e você pode tentar novamente em instantes. Se o problema persistir, escolha outro meio de pagamento.';

const HIGH_RISK_DETAILS = new Set(['high_risk', 'cc_rejected_high_risk']);

function getHighRiskDescription(method) {
  if (method === 'pix') {
    return 'Esta tentativa de pagamento via PIX foi recusada pela análise de segurança antes da geração do QR Code. Nenhum valor foi cobrado e o estoque reservado foi liberado. Tente novamente em instantes ou escolha outra forma de pagamento (cartão ou boleto).';
  }
  if (method === 'ticket' || method === 'bolbradesco' || method === 'boleto') {
    return 'Esta tentativa de pagamento por boleto foi recusada pela análise de segurança antes da emissão do boleto. Nenhum valor foi cobrado e o estoque reservado foi liberado. Tente novamente em instantes ou escolha outra forma de pagamento.';
  }
  if (method === 'credit_card' || method === 'debit_card') {
    return 'Pagamento recusado pela análise de segurança. Nenhum valor foi cobrado e o estoque reservado foi liberado. Tente novamente com outro cartão ou escolha outra forma de pagamento, como PIX.';
  }
  return 'Pagamento recusado pela análise de segurança. Nenhum valor foi cobrado e o estoque reservado foi liberado. Tente novamente em instantes ou escolha outra forma de pagamento.';
}

export function getPaymentFeedback(order) {
  if (!order) {
    return {
      tone: 'info',
      title: 'Status desconhecido',
      description: 'Não foi possível identificar o status atual do pagamento.',
    };
  }

  const status = order.payment_status || 'pending';
  const method = order.payment_method;
  const detail = order.payment_payload?.status_detail || '';

  if (status === 'approved') {
    return {
      tone: 'success',
      title: `Pedido #${order.id} confirmado e pago!`,
      description:
        'Pagamento aprovado pelo Mercado Pago. Seu pedido já foi encaminhado para preparação e envio.',
    };
  }

  if (order.payment_payload?.financial_mismatch) {
    return {
      tone: 'warning',
      title: `Pedido #${order.id} em verificação`,
      description:
        'Identificamos uma divergência na confirmação automática do pagamento. Nossa equipe já foi notificada para conferir seu pedido antes de qualquer cobrança adicional ou envio.',
    };
  }

  if (status === 'in_process' || status === 'authorized') {
    return {
      tone: 'warning',
      title: `Pedido #${order.id} em análise`,
      description:
        IN_PROCESS_DETAIL_MESSAGES[detail] ||
        'Seu pagamento está em processamento pelo Mercado Pago. Assim que confirmado, o status será atualizado automaticamente.',
    };
  }

  if (status === 'rejected') {
    if (TRANSIENT_FAILURE_DETAILS.has(detail)) {
      return {
        tone: 'error',
        title: `Não foi possível processar o pagamento (Pedido #${order.id})`,
        description: TRANSIENT_FAILURE_DESCRIPTION,
      };
    }

    if (HIGH_RISK_DETAILS.has(detail)) {
      return {
        tone: 'error',
        title: `Pagamento recusado no Pedido #${order.id}`,
        description: getHighRiskDescription(method),
      };
    }

    return {
      tone: 'error',
      title: `Pagamento recusado no Pedido #${order.id}`,
      description:
        REJECTION_DETAIL_MESSAGES[detail] ||
        'O pagamento foi recusado e nenhum valor foi cobrado. O estoque reservado foi liberado e você pode tentar novamente.',
    };
  }

  if (status === 'cancelled') {
    return {
      tone: 'error',
      title: `Pedido #${order.id} cancelado`,
      description:
        order.payment_payload?.error_reason ||
        'Este pagamento foi cancelado e o estoque foi devolvido automaticamente.',
    };
  }

  if (status === 'refunded' || status === 'charged_back') {
    return {
      tone: 'warning',
      title: `Pagamento ${status === 'refunded' ? 'estornado' : 'contestado'} (Pedido #${order.id})`,
      description:
        'O Mercado Pago notificou o estorno ou contestação desta cobrança.',
    };
  }

  if (method === 'pix') {
    return {
      tone: 'info',
      title: `Pedido #${order.id} aguardando pagamento via PIX`,
      description:
        'Escaneie o QR Code ou copie o código PIX Copia e Cola abaixo. A aprovação é confirmada automaticamente após o pagamento.',
    };
  }

  if (method === 'ticket' || method === 'bolbradesco' || method === 'boleto') {
    return {
      tone: 'info',
      title: `Boleto gerado para o Pedido #${order.id}`,
      description:
        'Utilize a linha digitável ou abra o boleto bancário. A compensação pode levar até 2 dias úteis após o pagamento.',
    };
  }

  return {
    tone: 'info',
    title: `Pedido #${order.id} aguardando confirmação`,
    description:
      'O pagamento está pendente de confirmação pelo Mercado Pago.',
  };
}

export function formatCpfCnpj(rawValue) {
  const digits = String(rawValue || '').replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}

export function isValidCpfCnpjDigits(rawValue) {
  const digits = String(rawValue || '').replace(/\D/g, '');
  if (digits.length !== 11 && digits.length !== 14) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  if (digits.length === 11) {
    for (let t = 9; t < 11; t += 1) {
      let sum = 0;
      for (let i = 0; i < t; i += 1) {
        sum += Number(digits[i]) * (t + 1 - i);
      }
      const dv = ((sum * 10) % 11) % 10;
      if (dv !== Number(digits[t])) return false;
    }
    return true;
  }

  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const calcCnpjDigit = (weights) => {
    const remainder =
      weights.reduce((acc, weight, idx) => acc + Number(digits[idx]) * weight, 0) % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  return (
    calcCnpjDigit(weights1) === Number(digits[12]) &&
    calcCnpjDigit(weights2) === Number(digits[13])
  );
}

const MP_HOST_PATTERN = /(^|\.)mercadopago\.(com(\.[a-z]{2})?|[a-z]{2})$/i;

/**
 * Normaliza URLs de ticket/boleto retornadas em sandbox pela Orders API do Mercado Pago:
 * boletos de teste têm sido emitidos com `/staging/payments/...` (rota interna que retorna
 * 503/500 externo), enquanto `/sandbox/payments/...` carrega o PDF válido do boleto.
 * Links de produção (`/payments/...`) e rotas relativas locais são preservados intactos.
 */
export function normalizeMercadoPagoTicketUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return rawUrl || null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;

  try {
    const parsed = new URL(trimmed);
    if (MP_HOST_PATTERN.test(parsed.hostname) && parsed.pathname.startsWith('/staging/payments/')) {
      parsed.pathname = `/sandbox/${parsed.pathname.slice('/staging/'.length)}`;
      return parsed.toString();
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

/**
 * Valida uma URL externa aceitando apenas protocolo HTTPS explícito.
 * Usado para links de desafio 3DS e redirecionamentos externos do gateway.
 */
export function sanitizeExternalHttpsUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

const MP_BRAND_LABELS = Object.freeze({
  elo: 'Elo',
  debelo: 'Elo Débito',
  master: 'Mastercard',
  debmaster: 'Mastercard Débito',
  visa: 'Visa',
  debvisa: 'Visa Débito',
  amex: 'American Express',
  hipercard: 'Hipercard',
  bolbradesco: 'Bradesco',
  boleto: 'Boleto bancário',
  pec: 'Pagamento na Lotérica',
  pix: 'PIX',
});

const MP_PAYMENT_TYPE_LABELS = Object.freeze({
  prepaid_card: 'Pré-pago',
  credit_card: 'Crédito',
  debit_card: 'Débito',
  bank_transfer: 'PIX',
  ticket: 'Boleto',
});

/**
 * Formata o meio e tipo reais processados pelo Mercado Pago a partir de `mp_payload` /
 * `payment_payload` (ex.: `Pré-pago — Elo`), evitando duplicação quando ambos equivalem a PIX.
 */
export function formatGatewayPaymentDetail(paymentPayload) {
  if (!paymentPayload || typeof paymentPayload !== 'object') {
    return null;
  }

  const rawMethod = String(paymentPayload.payment_method_id || '').trim().toLowerCase();
  const rawType = String(paymentPayload.payment_type_id || '').trim().toLowerCase();

  if (!rawMethod && !rawType) {
    return null;
  }

  const brandLabel = rawMethod ? MP_BRAND_LABELS[rawMethod] || rawMethod : '';
  const typeLabel = rawType ? MP_PAYMENT_TYPE_LABELS[rawType] || rawType : '';

  if (rawMethod === 'pix' || (brandLabel === 'PIX' && (!typeLabel || typeLabel === 'PIX'))) {
    return 'PIX';
  }

  if (brandLabel && typeLabel) {
    if (brandLabel.toLowerCase().includes(typeLabel.toLowerCase())) {
      return brandLabel;
    }
    return `${typeLabel} — ${brandLabel}`;
  }

  return typeLabel || brandLabel || null;
}
