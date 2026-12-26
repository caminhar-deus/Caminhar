import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';

jest.mock('../../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn().mockResolvedValue(false),
  invalidateCache: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../../../lib/domain/orders.js', () => ({
  processMercadoPagoWebhookEvent: jest.fn(),
}));

jest.mock('../../../../lib/payment/mercadopago.js', () => {
  const actual = jest.requireActual('../../../../lib/payment/mercadopago.js');
  return {
    ...actual,
    verifyMercadoPagoWebhookSignature: jest.fn(),
    fetchMercadoPagoPaymentDetails: jest.fn(),
    fetchMercadoPagoChargebackDetails: jest.fn(),
  };
});

import handler from '../../../../pages/api/webhooks/mercadopago.js';
import { checkRateLimit, invalidateCache } from '../../../../lib/cache/cache.js';
import { processMercadoPagoWebhookEvent } from '../../../../lib/domain/orders.js';
import {
  fetchMercadoPagoChargebackDetails,
  fetchMercadoPagoPaymentDetails,
  verifyMercadoPagoWebhookSignature,
} from '../../../../lib/payment/mercadopago.js';

describe('API Webhook Mercado Pago (/api/webhooks/mercadopago)', () => {
  const originalEnv = process.env;
  let consoleSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    checkRateLimit.mockResolvedValue(false);
    // O logger escreve falhas esperadas em console.error; silencia só neste arquivo (ADR-0020)
    consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    process.env = { ...originalEnv };
    delete process.env.MP_ACCESS_TOKEN;
  });

  afterEach(() => {
    consoleSpy.mockRestore();
    process.env = originalEnv;
  });

  const signedPaymentRequest = (body = { id: 'evt_1', type: 'payment', data: { id: '99887766' } }) =>
    createMocks({
      method: 'POST',
      headers: {
        'x-signature': `ts=${Math.floor(Date.now() / 1000)},v1=validhash`,
        'x-request-id': 'req-1',
      },
      body,
    });

  describe('confirmação do status em produção', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'production';
      verifyMercadoPagoWebhookSignature.mockReturnValue(true);
      processMercadoPagoWebhookEvent.mockResolvedValue({
        duplicate: false,
        order: { id: 7 },
        stockChanged: false,
      });
    });

    it('usa o status e metadados autoritativos retornados pela API do Mercado Pago', async () => {
      fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
        paymentStatus: 'pending',
        rawStatus: 'pending',
        mpOrderStatus: 'pending',
        statusDetail: 'waiting_transfer',
        externalReference: '7',
        transactionId: 'PAY_API_7',
      });
      const { req, res } = signedPaymentRequest();

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(fetchMercadoPagoPaymentDetails).toHaveBeenCalledWith('99887766');
      expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          mpPaymentId: '99887766',
          externalReference: '7',
          paymentStatus: 'pending',
          paymentPayload: expect.objectContaining({
            status_detail: 'waiting_transfer',
            mp_order_status: 'pending',
            mp_transaction_id: 'PAY_API_7',
          }),
        }),
      );
      // Não invalida cache de produtos quando não houve alteração de estoque
      expect(invalidateCache).not.toHaveBeenCalled();
    });

    it('ignora status, external_reference e status_detail forjados no corpo e usa os da API oficial', async () => {
      fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
        paymentStatus: 'rejected',
        rawStatus: 'failed',
        mpOrderStatus: 'failed',
        statusDetail: 'insufficient_amount',
        externalReference: '88',
        transactionId: 'PAY_REAL_88',
      });
      const { req, res } = signedPaymentRequest({
        id: 'evt_2',
        type: 'payment',
        data: {
          id: '99887766',
          status: 'approved',
          external_reference: '999999',
          status_detail: 'accredited',
        },
        payment_status: 'approved',
      });

      await handler(req, res);

      expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          paymentStatus: 'rejected',
          externalReference: '88',
          paymentPayload: expect.objectContaining({
            status_detail: 'insufficient_amount',
            mp_order_status: 'failed',
            mp_transaction_id: 'PAY_REAL_88',
          }),
        }),
      );
    });

    it('preenche com nulos/vazios os metadados ausentes na resposta da API oficial em produção', async () => {
      fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
        paymentStatus: 'pending',
        rawStatus: 'pending',
      });
      const { req, res } = signedPaymentRequest({
        id: 'evt_min',
        type: 'payment',
        data: { id: '99887766', status: 'approved', external_reference: '999999' },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          paymentStatus: 'pending',
          paymentPayload: expect.objectContaining({
            last_webhook_status: 'pending',
          }),
        }),
      );
      const payload = processMercadoPagoWebhookEvent.mock.calls[0][0];
      expect(payload.externalReference).toBeUndefined();
      expect(payload.paymentPayload).not.toHaveProperty('status_detail');
      expect(payload.paymentPayload).not.toHaveProperty('mp_order_status');
      expect(payload.paymentPayload).not.toHaveProperty('mp_transaction_id');
    });

    it('retorna 502 e não processa o pedido quando a API do Mercado Pago falha', async () => {
      fetchMercadoPagoPaymentDetails.mockRejectedValueOnce(
        new Error('MP_API_ERROR: consulta de pagamento retornou HTTP 500'),
      );
      const { req, res } = signedPaymentRequest();

      await handler(req, res);

      expect(res._getStatusCode()).toBe(502);
      expect(processMercadoPagoWebhookEvent).not.toHaveBeenCalled();
      expect(invalidateCache).not.toHaveBeenCalled();
    });

    it('processa webhook da Orders API (type: "order") consultando GET /v1/orders', async () => {
      fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
        paymentStatus: 'approved',
        mpOrderStatus: 'processed',
        statusDetail: 'accredited',
        externalReference: '20',
        transactionId: 'PAY_ORD_1',
      });
      const { req, res } = signedPaymentRequest({
        id: 'evt_ord_1',
        type: 'order',
        action: 'order.processed',
        data: { id: 'ORDTST01ABC99' },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(fetchMercadoPagoPaymentDetails).toHaveBeenCalledWith('ORDTST01ABC99', {
        eventType: 'order',
      });
      expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'order',
          mpPaymentId: 'ORDTST01ABC99',
          externalReference: '20',
          paymentStatus: 'approved',
        }),
      );
    });

    it('retorna 503 e não processa o pedido quando o token não está configurado', async () => {
      fetchMercadoPagoPaymentDetails.mockRejectedValueOnce(new Error('MP_NOT_CONFIGURED'));
      const { req, res } = signedPaymentRequest();

      await handler(req, res);

      expect(res._getStatusCode()).toBe(503);
      expect(processMercadoPagoWebhookEvent).not.toHaveBeenCalled();
    });

    it('processa evento order.processed sem id de topo consultando /v1/orders e usando dados da API', async () => {
      fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
        paymentStatus: 'approved',
        mpOrderStatus: 'processed',
        statusDetail: 'accredited',
        externalReference: '20',
        transactionId: 'PAY01M7CT3ZBCE8718PE0KR3DD7JR',
      });
      const { req, res } = signedPaymentRequest({
        action: 'order.processed',
        api_version: 'v1',
        type: 'order',
        data: {
          id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
        },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(fetchMercadoPagoPaymentDetails).toHaveBeenCalledWith(
        'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
        { eventType: 'order' }
      );
      expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith({
        eventId: 'order_ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR_approved',
        eventType: 'order',
        mpPaymentId: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
        externalReference: '20',
        paymentStatus: 'approved',
        paymentPayload: expect.objectContaining({
          last_webhook_event: 'order',
          last_webhook_action: 'order.processed',
          last_webhook_status: 'approved',
          status_detail: 'accredited',
          mp_order_status: 'processed',
          mp_transaction_id: 'PAY01M7CT3ZBCE8718PE0KR3DD7JR',
        }),
      });
    });

    it('usa o mesmo eventId quando só body.action muda (action não integra HMAC v2) e preserva last_webhook_action', async () => {
      fetchMercadoPagoPaymentDetails.mockResolvedValue({
        paymentStatus: 'approved',
        mpOrderStatus: 'processed',
        statusDetail: 'accredited',
        externalReference: '20',
        transactionId: 'PAY_SAME',
      });
      processMercadoPagoWebhookEvent.mockResolvedValue({
        duplicate: false,
        order: { id: 20 },
        stockChanged: false,
      });

      const { req: reqProcessed, res: resProcessed } = signedPaymentRequest({
        type: 'order',
        action: 'order.processed',
        data: { id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR' },
      });
      await handler(reqProcessed, resProcessed);

      const { req: reqUpdated, res: resUpdated } = signedPaymentRequest({
        type: 'order',
        action: 'order.updated',
        data: { id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR' },
      });
      await handler(reqUpdated, resUpdated);

      expect(resProcessed._getStatusCode()).toBe(200);
      expect(resUpdated._getStatusCode()).toBe(200);
      expect(processMercadoPagoWebhookEvent).toHaveBeenCalledTimes(2);

      const [firstCall, secondCall] = processMercadoPagoWebhookEvent.mock.calls.map((c) => c[0]);
      expect(firstCall.eventId).toBe('order_ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR_approved');
      expect(secondCall.eventId).toBe(firstCall.eventId);
      expect(firstCall.eventType).toBe('order');
      expect(secondCall.eventType).toBe('order');
      expect(firstCall.paymentPayload.last_webhook_action).toBe('order.processed');
      expect(secondCall.paymentPayload.last_webhook_action).toBe('order.updated');
    });

    it('retorna 503 retryable quando pedido não é encontrado (condição de corrida) sem invalidar cache', async () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
          paymentStatus: 'approved',
          mpOrderStatus: 'processed',
          statusDetail: 'accredited',
          externalReference: '999',
          transactionId: 'PAY_RACE',
        });
        processMercadoPagoWebhookEvent.mockResolvedValueOnce({
          duplicate: false,
          order: null,
          orderNotFound: true,
          stockChanged: false,
        });

        const { req, res } = signedPaymentRequest();
        await handler(req, res);

        expect(res._getStatusCode()).toBe(503);
        expect(JSON.parse(res._getData()).retryable).toBe(true);
        expect(invalidateCache).not.toHaveBeenCalled();
      } finally {
        warnSpy.mockRestore();
      }
    });
  });

  describe('fora de produção', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'test';
      verifyMercadoPagoWebhookSignature.mockReturnValue(true);
      processMercadoPagoWebhookEvent.mockResolvedValue({
        duplicate: false,
        order: { id: 8 },
        stockChanged: false,
      });
    });

    it('aceita o status explícito do corpo sem consultar a API', async () => {
      const { req, res } = signedPaymentRequest({
        id: 'evt_3',
        type: 'payment',
        data: { id: '123', status: 'cancelled' },
      });

      await handler(req, res);

      expect(fetchMercadoPagoPaymentDetails).not.toHaveBeenCalled();
      expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
        expect.objectContaining({ paymentStatus: 'cancelled' }),
      );
    });

    it('normaliza status simulado da Orders API no corpo fora de produção ("canceled" -> "cancelled")', async () => {
      const { req, res } = signedPaymentRequest({
        id: 'evt_ord_sim',
        type: 'order',
        action: 'order.canceled',
        data: { id: 'ORDTST01SIM', status: 'canceled' },
      });

      await handler(req, res);

      expect(fetchMercadoPagoPaymentDetails).not.toHaveBeenCalled();
      expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          mpPaymentId: 'ORDTST01SIM',
          paymentStatus: 'cancelled',
        }),
      );
    });

    it('consulta a API quando há token e o corpo não traz status; falha da API retorna 502', async () => {
      process.env.MP_ACCESS_TOKEN = 'token-de-teste';
      fetchMercadoPagoPaymentDetails.mockRejectedValueOnce(new Error('MP_API_ERROR: x'));
      const { req, res } = signedPaymentRequest();

      await handler(req, res);

      expect(res._getStatusCode()).toBe(502);
      expect(processMercadoPagoWebhookEvent).not.toHaveBeenCalled();
    });
  });

  it('mapeia corretamente webhook order.processed com status_detail=accredited fora de produção', async () => {
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    processMercadoPagoWebhookEvent.mockResolvedValueOnce({
      duplicate: false,
      order: { id: 20, order_status: 'paid' },
      stockChanged: false,
    });

    const { req, res } = signedPaymentRequest({
      action: 'order.processed',
      type: 'order',
      data: {
        id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
        external_reference: '20',
        status: 'processed',
        status_detail: 'accredited',
        transactions: {
          payments: [
            {
              id: 'PAY01M7CT3ZBCE8718PE0KR3DD7JR',
              status: 'processed',
              status_detail: 'accredited',
            },
          ],
        },
      },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(JSON.parse(res._getData())).toEqual({
      received: true,
      duplicate: false,
      orderId: 20,
    });
    expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        mpPaymentId: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
        externalReference: '20',
        paymentStatus: 'approved',
        paymentPayload: expect.objectContaining({
          status_detail: 'accredited',
          mp_order_status: 'processed',
          mp_transaction_id: 'PAY01M7CT3ZBCE8718PE0KR3DD7JR',
        }),
      })
    );
    expect(invalidateCache).not.toHaveBeenCalled();
  });

  it('fora de produção com body.data.transactions.payments múltiplo seleciona a tentativa prioritária via selectPrimaryOrderPayment', async () => {
    process.env.NODE_ENV = 'development';
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    processMercadoPagoWebhookEvent.mockResolvedValueOnce({
      duplicate: false,
      order: { id: 33, order_status: 'paid' },
      stockChanged: false,
    });

    const { req, res } = signedPaymentRequest({
      action: 'order.processed',
      type: 'order',
      data: {
        id: 'ORDTST_MULTI_DEV_33',
        external_reference: '33',
        status: 'processed',
        transactions: {
          payments: [
            {
              id: 'PAY_FAIL_1',
              status: 'failed',
              status_detail: 'rejected_by_issuer',
            },
            {
              id: 'PAY_OK_2',
              status: 'processed',
              status_detail: 'accredited',
            },
          ],
        },
      },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        mpPaymentId: 'ORDTST_MULTI_DEV_33',
        externalReference: '33',
        paymentStatus: 'approved',
        paymentPayload: expect.objectContaining({
          status_detail: 'accredited',
          mp_order_status: 'processed',
          mp_transaction_id: 'PAY_OK_2',
        }),
      })
    );
  });

  it('confirma sem processar eventos que não são de pagamento', async () => {
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    const { req, res } = signedPaymentRequest({
      id: 'evt_4',
      type: 'merchant_order',
      data: { id: '555' },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(JSON.parse(res._getData())).toEqual({ received: true, ignored: true });
    expect(processMercadoPagoWebhookEvent).not.toHaveBeenCalled();
    expect(fetchMercadoPagoPaymentDetails).not.toHaveBeenCalled();
  });

  it('deve invalidar cache de produtos quando stockChanged=true e ignorar em webhook duplicado', async () => {
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    processMercadoPagoWebhookEvent.mockResolvedValueOnce({
      duplicate: false,
      order: { id: 301, order_status: 'cancelled', stock_restored: true },
      stockChanged: true,
    });

    const { req, res } = signedPaymentRequest({
      id: 'evt_12345',
      type: 'payment',
      data: { id: '99887766', status: 'rejected' },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    const data = JSON.parse(res._getData());
    expect(data.received).toBe(true);
    expect(data.duplicate).toBe(false);
    expect(data.orderId).toBe(301);
    expect(invalidateCache).toHaveBeenCalledWith('products:*');

    invalidateCache.mockClear();
    processMercadoPagoWebhookEvent.mockResolvedValueOnce({
      duplicate: true,
      order: null,
      stockChanged: false,
    });
    const { req: reqDup, res: resDup } = signedPaymentRequest();
    await handler(reqDup, resDup);
    expect(resDup._getStatusCode()).toBe(200);
    expect(invalidateCache).not.toHaveBeenCalled();
  });

  it('deve retornar 429 com header Retry-After quando rate limit do webhook for excedido', async () => {
    checkRateLimit.mockResolvedValueOnce(true);
    const { req, res } = signedPaymentRequest();
    await handler(req, res);
    expect(res._getStatusCode()).toBe(429);
    expect(res.getHeader('Retry-After')).toBe('60');
    expect(verifyMercadoPagoWebhookSignature).not.toHaveBeenCalled();
  });

  it('deve retornar 401 quando a assinatura for inválida', async () => {
    verifyMercadoPagoWebhookSignature.mockReturnValue(false);

    const { req, res } = createMocks({
      method: 'POST',
      headers: {
        'x-signature': `ts=${Math.floor(Date.now() / 1000)},v1=tamperedhash`,
      },
      body: { data: { id: '99887766' } },
    });

    await handler(req, res);
    expect(res._getStatusCode()).toBe(401);
  });

  it('deve retornar 400 se dataId estiver ausente', async () => {
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);

    const { req, res } = createMocks({
      method: 'POST',
      body: {},
    });

    await handler(req, res);
    expect(res._getStatusCode()).toBe(400);
  });

  it('deve retornar 405 para requisições GET ou PUT', async () => {
    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(405);
  });

  it('rejeita com 400 a divergência entre data.id assinado (query) e processado (corpo) sem consultar o gateway', async () => {
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    const { req, res } = createMocks({
      method: 'POST',
      headers: { 'x-signature': 'ts=1,v1=hash', 'x-request-id': 'req-1' },
      query: { 'data.id': '123456' },
      body: { id: 'evt_mismatch', type: 'payment', data: { id: '654321', status: 'approved' } },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(400);
    expect(verifyMercadoPagoWebhookSignature).not.toHaveBeenCalled();
    expect(fetchMercadoPagoPaymentDetails).not.toHaveBeenCalled();
    expect(processMercadoPagoWebhookEvent).not.toHaveBeenCalled();
  });

  it('rejeita com 400 data.id repetido na query (array) e corpo primitivo/array', async () => {
    const repeated = createMocks({
      method: 'POST',
      query: { 'data.id': ['111', '222'] },
      body: {},
    });
    await handler(repeated.req, repeated.res);
    expect(repeated.res._getStatusCode()).toBe(400);

    const arrayBody = createMocks({ method: 'POST', body: [{ data: { id: '111' } }] });
    await handler(arrayBody.req, arrayBody.res);
    expect(arrayBody.res._getStatusCode()).toBe(400);

    const primitiveBody = createMocks({ method: 'POST', body: 'texto' });
    await handler(primitiveBody.req, primitiveBody.res);
    expect(primitiveBody.res._getStatusCode()).toBe(400);
  });

  it('rejeita com 400 data.id inválido no corpo (array/objeto) e na query (ambíguo/tipo inesperado)', async () => {
    const arrayBodyDataId = createMocks({
      method: 'POST',
      body: { type: 'payment', data: { id: ['111'] } },
    });
    await handler(arrayBodyDataId.req, arrayBodyDataId.res);
    expect(arrayBodyDataId.res._getStatusCode()).toBe(400);

    const objectBodyDataId = createMocks({
      method: 'POST',
      body: { type: 'payment', data: { id: { foo: 'bar' } } },
    });
    await handler(objectBodyDataId.req, objectBodyDataId.res);
    expect(objectBodyDataId.res._getStatusCode()).toBe(400);

    const ambiguousQuery = createMocks({
      method: 'POST',
      query: { 'data.id': '111', id: '222' },
      body: {},
    });
    await handler(ambiguousQuery.req, ambiguousQuery.res);
    expect(ambiguousQuery.res._getStatusCode()).toBe(400);

    const objectQueryValue = createMocks({
      method: 'POST',
      query: { id: { foo: 'bar' } },
      body: {},
    });
    await handler(objectQueryValue.req, objectQueryValue.res);
    expect(objectQueryValue.res._getStatusCode()).toBe(400);

    expect(verifyMercadoPagoWebhookSignature).not.toHaveBeenCalled();
    expect(fetchMercadoPagoPaymentDetails).not.toHaveBeenCalled();
    expect(processMercadoPagoWebhookEvent).not.toHaveBeenCalled();
  });

  it('deve retornar 500 sem vazar detalhes internos quando o rate limit falha inesperadamente', async () => {
    checkRateLimit.mockRejectedValueOnce(new Error('redis offline'));
    const { req, res } = createMocks({ method: 'POST', body: {} });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(500);
    const data = JSON.parse(res._getData());
    expect(data.message).toBe('Erro ao processar webhook');
    expect(data.message).not.toContain('redis offline');
  });

  it('ignora body.id não assinado na chave idempotente e envia Cache-Control no-store', async () => {
    process.env.NODE_ENV = 'test';
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    processMercadoPagoWebhookEvent.mockResolvedValueOnce({
      duplicate: false,
      order: { id: 12 },
      stockChanged: false,
    });

    const { req, res } = signedPaymentRequest({
      id: 'evt_forjado_por_replay',
      type: 'payment',
      data: { id: '99887766', status: 'approved' },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(res.getHeader('Cache-Control')).toBe('no-store, private');
    expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: 'payment_99887766_approved',
        mpPaymentId: '99887766',
      })
    );
  });

  it('mapeia status in_review da Orders API para in_process fora de produção e liquidação de boleto em produção', async () => {
    process.env.NODE_ENV = 'test';
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    processMercadoPagoWebhookEvent.mockResolvedValueOnce({
      duplicate: false,
      order: { id: 91 },
      stockChanged: false,
    });

    const inReviewReq = signedPaymentRequest({
      id: 'evt_in_review_1',
      type: 'order',
      action: 'order.updated',
      data: {
        id: 'ORDTST_REVIEW_91',
        status: 'in_review',
        status_detail: 'in_review',
        external_reference: '91',
        transactions: {
          payments: [
            {
              id: 'PAY_REVIEW_91',
              status: 'in_review',
              status_detail: 'in_review',
              payment_method: { id: 'master', type: 'credit_card', installments: 2 },
            },
          ],
        },
      },
    });

    await handler(inReviewReq.req, inReviewReq.res);

    expect(inReviewReq.res._getStatusCode()).toBe(200);
    expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: 'order_ORDTST_REVIEW_91_in_process_in_review',
        mpPaymentId: 'ORDTST_REVIEW_91',
        paymentStatus: 'in_process',
      })
    );

    // Em produção, boleto liquidado (id: "boleto") consultado na API oficial
    process.env.NODE_ENV = 'production';
    process.env.MP_ACCESS_TOKEN = 'APP_USR-prod-token';
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
      mpPaymentId: 'ORD_BOLETO_92',
      mpOrderStatus: 'processed',
      paymentStatus: 'approved',
      statusDetail: 'accredited',
      externalReference: '92',
      transactionId: 'PAY_BOL_92',
      paymentMethodId: 'boleto',
      paymentTypeId: 'ticket',
    });
    processMercadoPagoWebhookEvent.mockResolvedValueOnce({
      duplicate: false,
      order: { id: 92 },
      stockChanged: false,
    });

    const boletoPaidReq = createMocks({
      method: 'POST',
      headers: {
        'x-signature': `ts=${Math.floor(Date.now() / 1000)},v1=validhash`,
        'x-request-id': 'req-boleto-92',
      },
      query: { 'data.id': 'ORD_BOLETO_92', type: 'order' },
      body: {
        type: 'order',
        action: 'order.processed',
        data: { id: 'ORD_BOLETO_92' },
      },
    });

    await handler(boletoPaidReq.req, boletoPaidReq.res);

    expect(boletoPaidReq.res._getStatusCode()).toBe(200);
    expect(fetchMercadoPagoPaymentDetails).toHaveBeenCalledWith('ORD_BOLETO_92', {
      eventType: 'order',
    });
    expect(processMercadoPagoWebhookEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        eventId: 'order_ORD_BOLETO_92_approved',
        mpPaymentId: 'ORD_BOLETO_92',
        paymentStatus: 'approved',
      })
    );
  });

  it('retorna 400 (não 502) em MP_INVALID_PAYMENT_ID/dataId malformado e propaga Retry-After do gateway', async () => {
    process.env.NODE_ENV = 'production';
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);

    // 1) dataId malformado rejeitado na entrada após assinatura
    const malformed = createMocks({
      method: 'POST',
      query: { 'data.id': '../bad-id' },
      body: { type: 'order', data: { id: '../bad-id' } },
    });
    await handler(malformed.req, malformed.res);
    expect(malformed.res._getStatusCode()).toBe(400);
    expect(fetchMercadoPagoPaymentDetails).not.toHaveBeenCalled();

    // 2) MP_INVALID_PAYMENT_ID lançado pelo lookup -> 400
    const badIdErr = new Error('MP_INVALID_PAYMENT_ID');
    badIdErr.code = 'MP_INVALID_PAYMENT_ID';
    badIdErr.statusCode = 400;
    fetchMercadoPagoPaymentDetails.mockRejectedValueOnce(badIdErr);
    const badLookup = signedPaymentRequest({
      type: 'order',
      data: { id: 'ORD_BAD_LOOKUP' },
    });
    await handler(badLookup.req, badLookup.res);
    expect(badLookup.res._getStatusCode()).toBe(400);
    expect(processMercadoPagoWebhookEvent).not.toHaveBeenCalled();

    // 3) Gateway 429 propaga Retry-After na resposta 502
    const retryErr = new Error('MP_API_ERROR: 429');
    retryErr.statusCode = 429;
    retryErr.retryAfterSeconds = 19;
    fetchMercadoPagoPaymentDetails.mockRejectedValueOnce(retryErr);
    const rateErrReq = signedPaymentRequest({
      type: 'order',
      data: { id: 'ORD_429_LOOKUP' },
    });
    await handler(rateErrReq.req, rateErrReq.res);
    expect(rateErrReq.res._getStatusCode()).toBe(502);
    expect(rateErrReq.res.getHeader('Retry-After')).toBe('19');
  });

  it('inclui status_detail na chave idempotente para estados transitórios permitindo transição 3DS e processa topic_chargebacks_wh', async () => {
    process.env.NODE_ENV = 'production';
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    processMercadoPagoWebhookEvent.mockResolvedValue({
      duplicate: false,
      order: { id: 77 },
      stockChanged: false,
    });

    // Transição in_process: pending_challenge -> pending_review_manual gera eventIds distintos
    fetchMercadoPagoPaymentDetails
      .mockResolvedValueOnce({
        paymentStatus: 'in_process',
        mpOrderStatus: 'action_required',
        statusDetail: 'pending_challenge',
        externalReference: '77',
        transactionId: 'PAY_77',
        threeDsUrl: 'https://acs.banco.com.br/3ds',
      })
      .mockResolvedValueOnce({
        paymentStatus: 'in_process',
        mpOrderStatus: 'in_review',
        statusDetail: 'pending_review_manual',
        externalReference: '77',
        transactionId: 'PAY_77',
      });

    const req3ds = signedPaymentRequest({
      type: 'order',
      action: 'order.updated',
      data: { id: 'ORDTST_3DS_77' },
    });
    await handler(req3ds.req, req3ds.res);
    expect(req3ds.res._getStatusCode()).toBe(200);
    expect(processMercadoPagoWebhookEvent).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        eventId: 'order_ORDTST_3DS_77_in_process_pending_challenge',
        paymentStatus: 'in_process',
        paymentPayload: expect.objectContaining({
          three_ds_url: 'https://acs.banco.com.br/3ds',
        }),
      })
    );

    const reqReview = signedPaymentRequest({
      type: 'order',
      action: 'order.updated',
      data: { id: 'ORDTST_3DS_77' },
    });
    await handler(reqReview.req, reqReview.res);
    expect(reqReview.res._getStatusCode()).toBe(200);
    expect(processMercadoPagoWebhookEvent).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        eventId: 'order_ORDTST_3DS_77_in_process_pending_review_manual',
        paymentStatus: 'in_process',
      })
    );

    // Chargeback em produção via topic_chargebacks_wh -> consulta /v1/chargebacks/{id} + Order
    fetchMercadoPagoChargebackDetails.mockResolvedValueOnce({
      chargebackId: 'CB_7701',
      orderId: 'ORDTST_3DS_77',
      paymentIds: ['PAY_77'],
      externalReference: '77',
      rawStatus: 'charged_back',
      statusDetail: 'charged_back',
    });
    fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
      paymentStatus: 'charged_back',
      mpOrderStatus: 'charged_back',
      statusDetail: 'charged_back',
      externalReference: '77',
      transactionId: 'PAY_77',
    });

    const cbReq = createMocks({
      method: 'POST',
      headers: {
        'x-signature': `ts=${Math.floor(Date.now() / 1000)},v1=validhash`,
        'x-request-id': 'req-cb-7701',
      },
      query: { 'data.id': 'CB_7701', topic: 'chargebacks' },
      body: {
        type: 'topic_chargebacks_wh',
        action: 'chargebacks.updated',
        data: { id: 'CB_7701' },
      },
    });
    await handler(cbReq.req, cbReq.res);

    expect(cbReq.res._getStatusCode()).toBe(200);
    expect(fetchMercadoPagoChargebackDetails).toHaveBeenCalledWith('CB_7701');
    expect(processMercadoPagoWebhookEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        eventId: 'chargeback_CB_7701_charged_back_charged_back',
        mpPaymentId: 'ORDTST_3DS_77',
        mpTransactionId: 'PAY_77',
        externalReference: '77',
        paymentStatus: 'charged_back',
        paymentPayload: expect.objectContaining({
          chargeback_id: 'CB_7701',
        }),
      })
    );
  });

  it('cobre ramos de chargeback em sandbox/fallback, consulta complementar refunded/falha e erros 400/429/503 do lookup de chargeback', async () => {
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);
    processMercadoPagoWebhookEvent.mockResolvedValue({
      duplicate: false,
      order: { id: 88 },
      stockChanged: false,
    });

    // 1) Sandbox com chargeback explícito no corpo (hasExplicitNonProdChargeback)
    process.env.NODE_ENV = 'test';
    const sandboxCbReq = createMocks({
      method: 'POST',
      headers: { 'x-signature': `ts=${Math.floor(Date.now() / 1000)},v1=validhash` },
      query: { 'data.id': 'CB_SB_1', topic: 'chargebacks' },
      body: {
        type: 'chargebacks',
        data: { id: 'CB_SB_1', order_id: 'ORD_SB_88', payment_id: 'PAY_SB_88', status: 'refunded' },
      },
    });
    await handler(sandboxCbReq.req, sandboxCbReq.res);
    expect(sandboxCbReq.res._getStatusCode()).toBe(200);
    expect(processMercadoPagoWebhookEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        mpPaymentId: 'ORD_SB_88',
        mpTransactionId: 'PAY_SB_88',
        paymentStatus: 'refunded',
      })
    );

    // 2) Fallback offline de chargeback sem token e sem campos extras no corpo
    const offlineCbReq = createMocks({
      method: 'POST',
      headers: { 'x-signature': `ts=${Math.floor(Date.now() / 1000)},v1=validhash` },
      query: { 'data.id': 'CB_OFF_2', type: 'topic_chargebacks_wh' },
      body: { type: 'topic_chargebacks_wh', data: { id: 'CB_OFF_2' } },
    });
    await handler(offlineCbReq.req, offlineCbReq.res);
    expect(offlineCbReq.res._getStatusCode()).toBe(200);
    expect(processMercadoPagoWebhookEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        mpPaymentId: 'CB_OFF_2',
        paymentStatus: 'charged_back',
      })
    );

    // 3) Produção: chargeback onde consulta complementar por paymentId retorna refunded
    process.env.NODE_ENV = 'production';
    fetchMercadoPagoChargebackDetails.mockResolvedValueOnce({
      chargebackId: 'CB_REF_3',
      orderId: null,
      paymentIds: ['PAY_REF_3'],
      externalReference: null,
      rawStatus: 'in_mediation',
      statusDetail: 'in_mediation',
    });
    fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
      paymentStatus: 'refunded',
      mpOrderStatus: 'refunded',
      statusDetail: 'refunded',
      externalReference: '88',
    });
    const cbRefReq = signedPaymentRequest({ type: 'topic_chargebacks_wh', data: { id: 'CB_REF_3' } });
    await handler(cbRefReq.req, cbRefReq.res);
    expect(cbRefReq.res._getStatusCode()).toBe(200);
    expect(fetchMercadoPagoPaymentDetails).toHaveBeenCalledWith('PAY_REF_3');
    expect(processMercadoPagoWebhookEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        paymentStatus: 'refunded',
        externalReference: '88',
      })
    );

    // 4) Produção: falha na consulta complementar de Order não aborta o processamento do chargeback
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      fetchMercadoPagoChargebackDetails.mockResolvedValueOnce({
        chargebackId: 'CB_COMP_ERR_4',
        orderId: 'ORD_COMP_ERR',
        paymentIds: [],
        externalReference: '88',
        rawStatus: 'charged_back',
        statusDetail: 'charged_back',
      });
      fetchMercadoPagoPaymentDetails.mockRejectedValueOnce(new Error('timeout order lookup'));
      const cbCompErrReq = signedPaymentRequest({ type: 'chargebacks', data: { id: 'CB_COMP_ERR_4' } });
      await handler(cbCompErrReq.req, cbCompErrReq.res);
      expect(cbCompErrReq.res._getStatusCode()).toBe(200);
      expect(warnSpy).toHaveBeenCalled();
    } finally {
      warnSpy.mockRestore();
    }

    // 5) Erros de fetchMercadoPagoChargebackDetails -> 400 / 502+Retry-After / 503
    const badCbIdErr = new Error('MP_INVALID_PAYMENT_ID');
    badCbIdErr.code = 'MP_INVALID_PAYMENT_ID';
    fetchMercadoPagoChargebackDetails.mockRejectedValueOnce(badCbIdErr);
    const badCbReq = signedPaymentRequest({ type: 'chargebacks', data: { id: 'CB_BAD_5' } });
    await handler(badCbReq.req, badCbReq.res);
    expect(badCbReq.res._getStatusCode()).toBe(400);

    const rlCbErr = new Error('MP_API_ERROR: 429');
    rlCbErr.retryAfterSeconds = 25;
    fetchMercadoPagoChargebackDetails.mockRejectedValueOnce(rlCbErr);
    const rlCbReq = signedPaymentRequest({ type: 'chargebacks', data: { id: 'CB_429_6' } });
    await handler(rlCbReq.req, rlCbReq.res);
    expect(rlCbReq.res._getStatusCode()).toBe(502);
    expect(rlCbReq.res.getHeader('Retry-After')).toBe('25');

    fetchMercadoPagoChargebackDetails.mockRejectedValueOnce(new Error('MP_NOT_CONFIGURED'));
    const noCfgReq = signedPaymentRequest({ type: 'chargebacks', data: { id: 'CB_NOCFG_7' } });
    await handler(noCfgReq.req, noCfgReq.res);
    expect(noCfgReq.res._getStatusCode()).toBe(503);
  });

  it('encaminha totalAmount, paidAmount e currencyId em produção/sandbox e retorna financialMismatch sem invalidar cache', async () => {
    verifyMercadoPagoWebhookSignature.mockReturnValue(true);

    // 1) Produção: encaminha metadados financeiros de fetchMercadoPagoPaymentDetails e expõe financialMismatch=true
    process.env.NODE_ENV = 'production';
    fetchMercadoPagoPaymentDetails.mockResolvedValueOnce({
      paymentStatus: 'approved',
      mpOrderStatus: 'processed',
      statusDetail: 'accredited',
      externalReference: '101',
      transactionId: 'PAY_FIN_101',
      totalAmount: 10,
      paidAmount: 10,
      currencyId: 'USD',
    });
    processMercadoPagoWebhookEvent.mockResolvedValueOnce({
      duplicate: false,
      order: { id: 101, order_status: 'awaiting_payment' },
      stockChanged: false,
      financialMismatch: true,
    });

    const prodFinReq = signedPaymentRequest({
      type: 'order',
      action: 'order.processed',
      data: { id: 'ORD_FIN_101' },
    });
    await handler(prodFinReq.req, prodFinReq.res);

    expect(prodFinReq.res._getStatusCode()).toBe(200);
    expect(JSON.parse(prodFinReq.res._getData())).toEqual({
      received: true,
      duplicate: false,
      orderId: 101,
      financialMismatch: true,
    });
    expect(processMercadoPagoWebhookEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        mpPaymentId: 'ORD_FIN_101',
        externalReference: '101',
        totalAmount: 10,
        paidAmount: 10,
        currencyId: 'USD',
        paymentStatus: 'approved',
      })
    );
    expect(invalidateCache).not.toHaveBeenCalled();

    // 2) Sandbox: extrai total_amount, total_paid_amount e currency_id explícitos do body.data
    process.env.NODE_ENV = 'test';
    processMercadoPagoWebhookEvent.mockResolvedValueOnce({
      duplicate: false,
      order: { id: 102, order_status: 'paid' },
      stockChanged: false,
    });

    const sbFinReq = signedPaymentRequest({
      type: 'order',
      action: 'order.processed',
      data: {
        id: 'ORD_FIN_102',
        external_reference: '102',
        status: 'processed',
        total_amount: '75.50',
        total_paid_amount: '75.50',
        currency_id: 'BRL',
      },
    });
    await handler(sbFinReq.req, sbFinReq.res);

    expect(sbFinReq.res._getStatusCode()).toBe(200);
    expect(processMercadoPagoWebhookEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        mpPaymentId: 'ORD_FIN_102',
        externalReference: '102',
        totalAmount: 75.5,
        paidAmount: 75.5,
        currencyId: 'BRL',
        paymentStatus: 'approved',
      })
    );
  });
});
