import { describe, it, expect } from '@jest/globals';
import {
  TRANSIENT_PAYMENT_STATUSES,
  VALID_BR_STATES,
  formatGatewayPaymentDetail,
  getPaymentFeedback,
  formatCpfCnpj,
  isDebitCardEnabled,
  isValidCpfCnpjDigits,
  normalizeMercadoPagoTicketUrl,
  sanitizeExternalHttpsUrl,
} from '../../../../lib/payment/payment-status-messages.js';

describe('payment-status-messages — feedback e validação de documento', () => {
  it('retorna feedback de sucesso para pagamento aprovado', () => {
    const fb = getPaymentFeedback({ id: 10, payment_status: 'approved', payment_method: 'pix' });
    expect(fb.tone).toBe('success');
    expect(fb.title).toContain('#10');
  });

  it('retorna mensagem específica para recusa por saldo insuficiente no cartão (legado e Orders API)', () => {
    const fb = getPaymentFeedback({
      id: 11,
      payment_status: 'rejected',
      payment_method: 'credit_card',
      payment_payload: { status_detail: 'cc_rejected_insufficient_amount' },
    });
    expect(fb.tone).toBe('error');
    expect(fb.description).toMatch(/saldo ou limite insuficiente/i);

    const fbOrders = getPaymentFeedback({
      id: 112,
      payment_status: 'rejected',
      payment_method: 'credit_card',
      payment_payload: { status_detail: 'insufficient_amount' },
    });
    expect(fbOrders.tone).toBe('error');
    expect(fbOrders.description).toMatch(/saldo ou limite insuficiente/i);

    const fbIssuer = getPaymentFeedback({
      id: 113,
      payment_status: 'rejected',
      payment_method: 'credit_card',
      payment_payload: { status_detail: 'rejected_by_issuer' },
    });
    expect(fbIssuer.tone).toBe('error');
    expect(fbIssuer.description).toMatch(/operadora do cartão/i);
  });

  it('trata processing_error como falha transitória do gateway, não como recusa do pagador', () => {
    const fb = getPaymentFeedback({
      id: 35,
      payment_status: 'rejected',
      payment_method: 'ticket',
      payment_payload: { status_detail: 'processing_error' },
    });

    expect(fb.tone).toBe('error');
    expect(fb.title).toMatch(/não foi possível processar o pagamento/i);
    expect(fb.title).not.toMatch(/recusado/i);
    expect(fb.description).toMatch(/não conseguiu processar esta tentativa/i);
    expect(fb.description).toMatch(/nenhum valor foi cobrado/i);
    expect(fb.description).not.toMatch(/pagamento foi recusado/i);
  });

  it('mantém a recusa genérica quando o status_detail não é transitório', () => {
    const fb = getPaymentFeedback({
      id: 36,
      payment_status: 'rejected',
      payment_method: 'ticket',
      payment_payload: { status_detail: 'failed' },
    });

    expect(fb.title).toMatch(/pagamento recusado no pedido #36/i);
    expect(fb.description).toMatch(/pagamento foi recusado e nenhum valor foi cobrado/i);
  });

  it('trata high_risk/cc_rejected_high_risk por método com copy orientativa e sem cobrança', () => {
    const common = /Nenhum valor foi cobrado.*estoque reservado foi liberado/i;

    const pixHighRisk = getPaymentFeedback({
      id: 38,
      payment_status: 'rejected',
      payment_method: 'pix',
      payment_payload: { status_detail: 'high_risk' },
    });
    expect(pixHighRisk.tone).toBe('error');
    expect(pixHighRisk.title).toBe('Pagamento recusado no Pedido #38');
    expect(pixHighRisk.description).toBe(
      'Esta tentativa de pagamento via PIX foi recusada pela análise de segurança antes da geração do QR Code. Nenhum valor foi cobrado e o estoque reservado foi liberado. Tente novamente em instantes ou escolha outra forma de pagamento (cartão ou boleto).'
    );
    expect(pixHighRisk.description).toMatch(/antes da geração do QR Code/i);
    expect(pixHighRisk.description).toMatch(common);
    expect(pixHighRisk.description).not.toMatch(/outro cartão/i);
    expect(pixHighRisk.description).not.toMatch(/ou via PIX|como PIX/i);

    const pixCcHighRisk = getPaymentFeedback({
      id: 39,
      payment_status: 'rejected',
      payment_method: 'pix',
      payment_payload: { status_detail: 'cc_rejected_high_risk' },
    });
    expect(pixCcHighRisk.tone).toBe('error');
    expect(pixCcHighRisk.title).toBe('Pagamento recusado no Pedido #39');
    expect(pixCcHighRisk.description).toBe(pixHighRisk.description);

    const ticket = getPaymentFeedback({
      id: 40,
      payment_status: 'rejected',
      payment_method: 'ticket',
      payment_payload: { status_detail: 'high_risk' },
    });
    expect(ticket.tone).toBe('error');
    expect(ticket.title).toBe('Pagamento recusado no Pedido #40');
    expect(ticket.description).toBe(
      'Esta tentativa de pagamento por boleto foi recusada pela análise de segurança antes da emissão do boleto. Nenhum valor foi cobrado e o estoque reservado foi liberado. Tente novamente em instantes ou escolha outra forma de pagamento.'
    );
    expect(ticket.description).toMatch(/antes da emissão do boleto/i);
    expect(ticket.description).toMatch(common);

    const creditCard = getPaymentFeedback({
      id: 41,
      payment_status: 'rejected',
      payment_method: 'credit_card',
      payment_payload: { status_detail: 'high_risk' },
    });
    expect(creditCard.tone).toBe('error');
    expect(creditCard.title).toBe('Pagamento recusado no Pedido #41');
    expect(creditCard.description).toBe(
      'Pagamento recusado pela análise de segurança. Nenhum valor foi cobrado e o estoque reservado foi liberado. Tente novamente com outro cartão ou escolha outra forma de pagamento, como PIX.'
    );
    expect(creditCard.description).toMatch(/outro cartão/i);
    expect(creditCard.description).toMatch(/PIX/i);
    expect(creditCard.description).toMatch(common);

    const debitCard = getPaymentFeedback({
      id: 42,
      payment_status: 'rejected',
      payment_method: 'debit_card',
      payment_payload: { status_detail: 'cc_rejected_high_risk' },
    });
    expect(debitCard.tone).toBe('error');
    expect(debitCard.title).toBe('Pagamento recusado no Pedido #42');
    expect(debitCard.description).toBe(creditCard.description);

    const unknownMethod = getPaymentFeedback({
      id: 43,
      payment_status: 'rejected',
      payment_method: 'boleto_desconhecido',
      payment_payload: { status_detail: 'high_risk' },
    });
    expect(unknownMethod.tone).toBe('error');
    expect(unknownMethod.title).toBe('Pagamento recusado no Pedido #43');
    expect(unknownMethod.description).toBe(
      'Pagamento recusado pela análise de segurança. Nenhum valor foi cobrado e o estoque reservado foi liberado. Tente novamente em instantes ou escolha outra forma de pagamento.'
    );
    expect(unknownMethod.description).toMatch(common);
    expect(unknownMethod.description).not.toMatch(/QR Code|emissão do boleto|outro cartão|como PIX/i);

    const missingMethod = getPaymentFeedback({
      id: 44,
      payment_status: 'rejected',
      payment_payload: { status_detail: 'cc_rejected_high_risk' },
    });
    expect(missingMethod.tone).toBe('error');
    expect(missingMethod.title).toBe('Pagamento recusado no Pedido #44');
    expect(missingMethod.description).toBe(unknownMethod.description);
  });

  it('retorna aviso claro para pagamento em análise e estorno', () => {
    const inProc = getPaymentFeedback({
      id: 12,
      payment_status: 'in_process',
      payment_method: 'credit_card',
      payment_payload: { status_detail: 'pending_review_manual' },
    });
    expect(inProc.tone).toBe('warning');

    const refunded = getPaymentFeedback({
      id: 13,
      payment_status: 'refunded',
      payment_method: 'credit_card',
    });
    expect(refunded.tone).toBe('warning');
    expect(refunded.title).toMatch(/estornado/i);
  });

  it('retorna orientações corretas para PIX e Boleto pendentes e fallbacks de status/objeto ausente', () => {
    const unknown = getPaymentFeedback(null);
    expect(unknown.tone).toBe('info');
    expect(unknown.title).toBe('Status desconhecido');

    const pix = getPaymentFeedback({ id: 14, payment_status: 'pending', payment_method: 'pix' });
    expect(pix.tone).toBe('info');
    expect(pix.description).toMatch(/QR Code/i);

    const boleto = getPaymentFeedback({ id: 15, payment_status: 'pending', payment_method: 'ticket' });
    expect(boleto.tone).toBe('info');
    expect(boleto.description).toMatch(/linha digitável/i);

    const pendingCard = getPaymentFeedback({ id: 16, payment_status: 'pending', payment_method: 'credit_card' });
    expect(pendingCard.tone).toBe('info');
    expect(pendingCard.title).toMatch(/aguardando confirmação/i);

    const authorized = getPaymentFeedback({ id: 17, payment_status: 'authorized', payment_method: 'credit_card' });
    expect(authorized.tone).toBe('warning');
    expect(authorized.title).toMatch(/em análise/i);

    const chargedBack = getPaymentFeedback({ id: 18, payment_status: 'charged_back', payment_method: 'credit_card' });
    expect(chargedBack.tone).toBe('warning');
    expect(chargedBack.title).toMatch(/contestado/i);

    const cancelledDefault = getPaymentFeedback({ id: 19, payment_status: 'cancelled', payment_method: 'ticket' });
    expect(cancelledDefault.tone).toBe('error');
    expect(cancelledDefault.description).toMatch(/cancelado e o estoque/i);

    const cancelledReason = getPaymentFeedback({
      id: 20,
      payment_status: 'cancelled',
      payment_method: 'ticket',
      payment_payload: { error_reason: 'Boleto expirado pelo banco.' },
    });
    expect(cancelledReason.tone).toBe('error');
    expect(cancelledReason.description).toBe('Boleto expirado pelo banco.');

    const rejectedGeneric = getPaymentFeedback({ id: 21, payment_status: 'rejected', payment_method: 'credit_card' });
    expect(rejectedGeneric.tone).toBe('error');
    expect(rejectedGeneric.description).toMatch(/pagamento foi recusado/i);
  });

  it('formata e valida CPF e CNPJ aplicando dígitos verificadores (módulo 11) e rejeitando repetidos', () => {
    expect(formatCpfCnpj('19119119100')).toBe('191.191.191-00');
    expect(formatCpfCnpj('12345678000195')).toBe('12.345.678/0001-95');
    expect(isValidCpfCnpjDigits('191.191.191-00')).toBe(true);
    expect(isValidCpfCnpjDigits('12345678909')).toBe(true);
    expect(isValidCpfCnpjDigits('12345678000195')).toBe(true);
    expect(isValidCpfCnpjDigits('11.222.333/0001-81')).toBe(true);
    expect(isValidCpfCnpjDigits('11111111111')).toBe(false);
    expect(isValidCpfCnpjDigits('12345678900')).toBe(false);
    expect(isValidCpfCnpjDigits('12345678000100')).toBe(false);
    expect(isValidCpfCnpjDigits('12345')).toBe(false);
  });

  it('normaliza URLs /staging/payments/ do Mercado Pago para /sandbox/payments/ preservando parâmetros e domínios válidos', () => {
    const stagingUrl =
      'https://www.mercadopago.com.br/staging/payments/189650364540/ticket?caller_id=3845624858&payment_method_id=bolbradesco&payment_id=189650364540&payment_method_reference_id=6010877038&hash=57246646-0bce-4389-89c6-5fc7b9542f44';
    const expectedSandboxUrl =
      'https://www.mercadopago.com.br/sandbox/payments/189650364540/ticket?caller_id=3845624858&payment_method_id=bolbradesco&payment_id=189650364540&payment_method_reference_id=6010877038&hash=57246646-0bce-4389-89c6-5fc7b9542f44';

    expect(normalizeMercadoPagoTicketUrl(stagingUrl)).toBe(expectedSandboxUrl);
    expect(normalizeMercadoPagoTicketUrl(`  ${stagingUrl}  `)).toBe(expectedSandboxUrl);
    expect(normalizeMercadoPagoTicketUrl(expectedSandboxUrl)).toBe(expectedSandboxUrl);
  });

  it('preserva URLs de produção, domínios externos, rotas relativas e trata valores inválidos', () => {
    const prodUrl =
      'https://www.mercadopago.com.br/payments/189650364540/ticket?caller_id=3845624858&hash=abc';
    const otherHostUrl = 'https://example.com/staging/payments/189650364540/ticket';

    expect(normalizeMercadoPagoTicketUrl(prodUrl)).toBe(prodUrl);
    expect(normalizeMercadoPagoTicketUrl(otherHostUrl)).toBe(otherHostUrl);
    expect(normalizeMercadoPagoTicketUrl('/minha-conta?pedido=21')).toBe('/minha-conta?pedido=21');
    expect(normalizeMercadoPagoTicketUrl('not a valid url')).toBe('not a valid url');
    expect(normalizeMercadoPagoTicketUrl(null)).toBeNull();
    expect(normalizeMercadoPagoTicketUrl('')).toBeNull();
    expect(normalizeMercadoPagoTicketUrl('   ')).toBeNull();
  });

  it('avalia corretamente a flag comercial isDebitCardEnabled mantendo padrão habilitado', () => {
    expect(isDebitCardEnabled(undefined)).toBe(true);
    expect(isDebitCardEnabled(null)).toBe(true);
    expect(isDebitCardEnabled('')).toBe(true);
    expect(isDebitCardEnabled('   ')).toBe(true);
    expect(isDebitCardEnabled('true')).toBe(true);
    expect(isDebitCardEnabled('1')).toBe(true);
    expect(isDebitCardEnabled('false')).toBe(false);
    expect(isDebitCardEnabled(' FALSE ')).toBe(false);
    expect(isDebitCardEnabled('0')).toBe(false);
    expect(isDebitCardEnabled('off')).toBe(false);
    expect(isDebitCardEnabled('no')).toBe(false);
  });

  it('formata bandeira e tipo processados pelo Mercado Pago via formatGatewayPaymentDetail', () => {
    expect(formatGatewayPaymentDetail(null)).toBeNull();
    expect(formatGatewayPaymentDetail({})).toBeNull();
    expect(
      formatGatewayPaymentDetail({ payment_method_id: 'elo', payment_type_id: 'prepaid_card' })
    ).toBe('Pré-pago — Elo');
    expect(
      formatGatewayPaymentDetail({ payment_method_id: 'master', payment_type_id: 'credit_card' })
    ).toBe('Crédito — Mastercard');
    expect(
      formatGatewayPaymentDetail({ payment_method_id: 'debelo', payment_type_id: 'debit_card' })
    ).toBe('Elo Débito');
    expect(
      formatGatewayPaymentDetail({ payment_method_id: 'pix', payment_type_id: 'bank_transfer' })
    ).toBe('PIX');
    expect(
      formatGatewayPaymentDetail({ payment_method_id: 'bolbradesco', payment_type_id: 'ticket' })
    ).toBe('Boleto — Bradesco');
    expect(
      formatGatewayPaymentDetail({ payment_method_id: 'boleto', payment_type_id: 'ticket' })
    ).toBe('Boleto bancário');
    expect(
      formatGatewayPaymentDetail({ payment_method_id: 'pec', payment_type_id: 'ticket' })
    ).toBe('Boleto — Pagamento na Lotérica');
    expect(formatGatewayPaymentDetail({ payment_method_id: 'cabali' })).toBe('cabali');
  });

  it('expõe TRANSIENT_PAYMENT_STATUSES compartilhado e mapeia detalhes novos da Orders API e boleto genérico', () => {
    expect(TRANSIENT_PAYMENT_STATUSES.has('pending')).toBe(true);
    expect(TRANSIENT_PAYMENT_STATUSES.has('in_process')).toBe(true);
    expect(TRANSIENT_PAYMENT_STATUSES.has('authorized')).toBe(true);
    expect(TRANSIENT_PAYMENT_STATUSES.has('approved')).toBe(false);
    expect(TRANSIENT_PAYMENT_STATUSES.has('rejected')).toBe(false);

    const newRejections = [
      ['card_insufficient_amount', /saldo ou limite insuficiente/i],
      ['amount_limit_exceeded', /excede o limite permitido/i],
      ['invalid_installments', /quantidade de parcelas/i],
      ['invalid_card_token', /dados de segurança do cartão expiraram/i],
      ['duplicate_payment', /pagamento duplicado recente/i],
      ['3ds_challenge_expired', /3DS/i],
      ['cc_rejected_blacklist', /análise de segurança do cartão/i],
      ['rejected_other_reason', /recusado pela operadora/i],
    ];
    for (const [statusDetail, pattern] of newRejections) {
      const fb = getPaymentFeedback({
        id: 14,
        payment_status: 'rejected',
        payment_method: 'credit_card',
        payment_payload: { status_detail: statusDetail },
      });
      expect(fb.tone).toBe('error');
      expect(fb.description).toMatch(pattern);
    }

    const inReviewFb = getPaymentFeedback({
      id: 14,
      payment_status: 'in_process',
      payment_method: 'credit_card',
      payment_payload: { status_detail: 'in_review' },
    });
    expect(inReviewFb.tone).toBe('warning');
    expect(inReviewFb.description).toMatch(/análise automática de segurança/i);

    const challengeFb = getPaymentFeedback({
      id: 14,
      payment_status: 'in_process',
      payment_method: 'credit_card',
      payment_payload: { status_detail: 'pending_challenge' },
    });
    expect(challengeFb.tone).toBe('warning');
    expect(challengeFb.description).toMatch(/3DS/i);

    for (const boletoMethod of ['boleto', 'bolbradesco']) {
      const boletoPending = getPaymentFeedback({
        id: 15,
        payment_status: 'pending',
        payment_method: boletoMethod,
      });
      expect(boletoPending.tone).toBe('info');
      expect(boletoPending.title).toBe('Boleto gerado para o Pedido #15');
    }
  });

  it('expõe VALID_BR_STATES com 27 UFs e sanitizeExternalHttpsUrl bloqueia protocolos inseguros', () => {
    expect(VALID_BR_STATES.size).toBe(27);
    expect(VALID_BR_STATES.has('SP')).toBe(true);
    expect(VALID_BR_STATES.has('XX')).toBe(false);

    expect(sanitizeExternalHttpsUrl('https://acs.banco.com.br/3ds?id=1')).toBe(
      'https://acs.banco.com.br/3ds?id=1'
    );
    expect(sanitizeExternalHttpsUrl('  https://mp.com/challenge  ')).toBe(
      'https://mp.com/challenge'
    );
    expect(sanitizeExternalHttpsUrl('http://insecure.test/3ds')).toBeNull();
    expect(sanitizeExternalHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalHttpsUrl('data:text/html,hi')).toBeNull();
    expect(sanitizeExternalHttpsUrl('')).toBeNull();
    expect(sanitizeExternalHttpsUrl(null)).toBeNull();
  });

  it('exibe orientação clara em verificação quando o pagamento possui financial_mismatch', () => {
    const mismatchFb = getPaymentFeedback({
      id: 42,
      payment_status: 'pending',
      payment_method: 'pix',
      payment_payload: {
        financial_mismatch: true,
        needs_manual_reconciliation: true,
      },
    });
    expect(mismatchFb).toEqual({
      tone: 'warning',
      title: 'Pedido #42 em verificação',
      description: expect.stringMatching(/divergência na confirmação automática do pagamento/i),
    });
  });
});
