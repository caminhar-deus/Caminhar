import { createHmac } from 'crypto';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { logger } from '../../../../lib/infra/logger.js';
import {
  buildMercadoPagoWebhookManifest,
  createMercadoPagoPayment,
  fetchMercadoPagoChargebackDetails,
  fetchMercadoPagoPaymentDetails,
  isValidMercadoPagoOrderId,
  mapMercadoPagoStatus,
  cancelMercadoPagoOrder,
  refundMercadoPagoOrder,
  verifyMercadoPagoWebhookSignature,
} from '../../../../lib/payment/mercadopago.js';

describe('Integração Mercado Pago — lib/payment/mercadopago.js', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  const sampleOrder = {
    id: 55,
    product_name: 'Bíblia Católica',
    total_amount: 120.5,
  };
  const sampleCustomer = {
    id: 10,
    name: 'Maria Aparecida',
    email: 'maria@exemplo.com',
  };

  it('deve gerar payload PIX com código copia e cola em ambiente de teste', async () => {
    delete process.env.MP_ACCESS_TOKEN;
    const res = await createMercadoPagoPayment({
      order: sampleOrder,
      customer: sampleCustomer,
      paymentMethod: 'pix',
    });

    expect(res.mpPaymentId).toMatch(/^mp_pix_55_/);
    expect(res.paymentStatus).toBe('pending');
    expect(res.paymentPayload.qr_code).toContain('BR.GOV.BCB.PIX');
  });

  it('deve gerar payload de boleto bancário com linha digitável em ambiente de teste', async () => {
    delete process.env.MP_ACCESS_TOKEN;
    const res = await createMercadoPagoPayment({
      order: sampleOrder,
      customer: sampleCustomer,
      paymentMethod: 'ticket',
    });

    expect(res.mpPaymentId).toMatch(/^mp_bol_55_/);
    expect(res.paymentStatus).toBe('pending');
    expect(res.paymentPayload.digitable_line).toBeTruthy();
  });

  it('deve gerar payload de cartão de crédito/débito em ambiente de teste', async () => {
    delete process.env.MP_ACCESS_TOKEN;
    const res = await createMercadoPagoPayment({
      order: sampleOrder,
      customer: sampleCustomer,
      paymentMethod: 'credit_card',
      paymentDetails: { installments: 3, cardNumber: '4111111111111234' },
    });

    expect(res.mpPaymentId).toMatch(/^mp_card_55_/);
    expect(res.paymentStatus).toBe('approved');
    expect(res.paymentPayload.card_last_digits).toBe('1234');
    expect(res.paymentPayload.installments).toBe(3);
  });

  it('deve lançar erro em produção se MP_ACCESS_TOKEN não estiver configurado', async () => {
    delete process.env.MP_ACCESS_TOKEN;
    process.env.NODE_ENV = 'production';

    await expect(
      createMercadoPagoPayment({
        order: sampleOrder,
        customer: sampleCustomer,
        paymentMethod: 'pix',
      })
    ).rejects.toThrow('MP_NOT_CONFIGURED');
  });

  it('deve chamar Orders API (/v1/orders) do Mercado Pago quando MP_ACCESS_TOKEN estiver definido', async () => {
    process.env.MP_ACCESS_TOKEN = 'test-token-mp';

    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'ORDTST01PIXEL01',
        user_id: '112233',
        status: 'action_required',
        status_detail: 'waiting_transfer',
        transactions: {
          payments: [
            {
              id: 'PAY01TEST',
              status: 'action_required',
              status_detail: 'waiting_transfer',
              date_of_expiration: '2026-11-13T22:00:00Z',
              payment_method: {
                id: 'pix',
                type: 'bank_transfer',
                qr_code: 'pix-code-123',
                qr_code_base64: 'base64-image-string',
                ticket_url: 'https://mp.com/ticket',
                digitable_line: '123456789',
              },
            },
          ],
        },
      }),
    });
    global.fetch = mockFetch;

    const res = await createMercadoPagoPayment({
      order: sampleOrder,
      customer: sampleCustomer,
      paymentMethod: 'pix',
      paymentDetails: { payerDocument: '19119119100' },
    });

    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.mercadopago.com/v1/orders',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token-mp',
          'X-Idempotency-Key': 'caminhar-order-55',
        }),
      })
    );

    const sentBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(sentBody.total_amount).toBe('120.50');
    expect(sentBody.type).toBe('online');
    expect(sentBody.processing_mode).toBe('automatic');
    expect(sentBody.notification_url).toBeUndefined();
    expect(sentBody.transactions.payments[0]).toEqual({
      amount: '120.50',
      expiration_time: 'PT24H',
      payment_method: { id: 'pix', type: 'bank_transfer' },
    });
    expect(sentBody.items).toEqual([
      {
        external_code: '55',
        title: 'Bíblia Católica',
        description: 'Bíblia Católica',
        category_id: 'others',
        quantity: 1,
        unit_price: '120.50',
      },
    ]);
    expect(sentBody.additional_info).toEqual({
      'payer.authentication_type': 'WEB',
    });
    expect(sentBody.payer.phone).toBeUndefined();

    expect(res.mpPaymentId).toBe('ORDTST01PIXEL01');
    expect(res.mpPreferenceId).toBe('112233');
    expect(res.paymentStatus).toBe('pending');
    expect(res.paymentPayload.qr_code).toBe('pix-code-123');
    expect(res.paymentPayload.digitable_line).toBe('123456789');
  });

  it('deve enviar boleto sem country/federal_unit e cartão pré-pago sem installments na Orders API', async () => {
    process.env.MP_ACCESS_TOKEN = 'test-token-mp';

    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORDTST_BOL',
          status: 'action_required',
          status_detail: 'waiting_payment',
          transactions: {
            payments: [
              {
                id: 'PAY_BOL',
                status: 'action_required',
                status_detail: 'waiting_payment',
                payment_method: {
                  id: 'bolbradesco',
                  type: 'ticket',
                  ticket_url: 'https://mp.com/boleto',
                  digitable_line: '23793.38128',
                },
              },
            ],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORDTST_PRE',
          status: 'processed',
          status_detail: 'accredited',
          transactions: {
            payments: [
              {
                id: 'PAY_PRE',
                status: 'processed',
                status_detail: 'accredited',
                payment_method: { id: 'elo', type: 'prepaid_card' },
              },
            ],
          },
        }),
      });
    global.fetch = mockFetch;

    const boletoRes = await createMercadoPagoPayment({
      order: {
        id: 70,
        product_name: 'Terço',
        total_amount: 35,
        delivery_address: {
          cep: '01310-100',
          street: 'Av Paulista',
          number: '100',
          neighborhood: 'Bela Vista',
          city: 'São Paulo',
          state: 'sp',
        },
      },
      customer: sampleCustomer,
      paymentMethod: 'ticket',
      paymentDetails: { payerDocument: '191.191.191-00' },
    });

    const bolBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(bolBody.payer.address).toEqual({
      zip_code: '01310100',
      street_name: 'Av Paulista',
      street_number: '100',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
    });
    expect(bolBody.payer.address.country).toBeUndefined();
    expect(bolBody.config).toEqual({ location: { state_id: 'BR-SP' } });
    expect(bolBody.transactions.payments[0]).toEqual({
      amount: '35.00',
      expiration_time: 'P5D',
      payment_method: { id: 'boleto', type: 'ticket' },
    });
    expect(boletoRes.paymentStatus).toBe('pending');
    expect(boletoRes.paymentPayload.digitable_line).toBe('23793.38128');

    const preRes = await createMercadoPagoPayment({
      order: { id: 71, product_name: 'Bíblia', total_amount: 80 },
      customer: sampleCustomer,
      paymentMethod: 'debit_card',
      paymentDetails: {
        token: 'tok_elo',
        paymentMethodId: 'elo',
        paymentTypeId: 'prepaid_card',
        installments: 1,
      },
    });

    const preBody = JSON.parse(mockFetch.mock.calls[1][1].body);
    expect(preBody.transactions.payments[0].payment_method).toEqual({
      id: 'elo',
      type: 'prepaid_card',
      token: 'tok_elo',
      statement_descriptor: 'OCAMINHAR',
    });
    expect(preRes.paymentStatus).toBe('approved');
  });

  it('normaliza ticket_url de /staging/payments/ para /sandbox/payments/ ao criar boleto preservando digitable_line e barcode_content', async () => {
    process.env.MP_ACCESS_TOKEN = 'test-token-mp';
    const stagingTicketUrl =
      'https://www.mercadopago.com.br/staging/payments/189650364540/ticket?caller_id=3845624858&payment_method_id=bolbradesco&payment_id=189650364540&payment_method_reference_id=6010877038&hash=57246646-0bce-4389-89c6-5fc7b9542f44';
    const expectedSandboxTicketUrl =
      'https://www.mercadopago.com.br/sandbox/payments/189650364540/ticket?caller_id=3845624858&payment_method_id=bolbradesco&payment_id=189650364540&payment_method_reference_id=6010877038&hash=57246646-0bce-4389-89c6-5fc7b9542f44';

    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'ORDTST01M7DJXA5Q2GJ40TPX5DGVKP48',
        status: 'action_required',
        status_detail: 'waiting_payment',
        transactions: {
          payments: [
            {
              id: 'PAY01M7DJXA67SDK8PSMSPD8GRP2R',
              status: 'action_required',
              status_detail: 'waiting_payment',
              payment_method: {
                id: 'bolbradesco',
                type: 'ticket',
                ticket_url: stagingTicketUrl,
                digitable_line: '23793380296060108770738006333306316330000000400',
                barcode_content: '23793163300000004003380260601087703800633330',
              },
            },
          ],
        },
      }),
    });

    const boletoRes = await createMercadoPagoPayment({
      order: {
        id: 21,
        product_name: 'Livro Teste',
        total_amount: 4,
        delivery_address: {
          cep: '01310-100',
          street: 'Av Paulista',
          number: '100',
          neighborhood: 'Bela Vista',
          city: 'São Paulo',
          state: 'SP',
        },
      },
      customer: sampleCustomer,
      paymentMethod: 'ticket',
      paymentDetails: { payerDocument: '191.191.191-00' },
    });

    expect(boletoRes.paymentStatus).toBe('pending');
    expect(boletoRes.paymentPayload.ticket_url).toBe(expectedSandboxTicketUrl);
    expect(boletoRes.paymentPayload.digitable_line).toBe(
      '23793380296060108770738006333306316330000000400'
    );
    expect(boletoRes.paymentPayload.barcode_content).toBe(
      '23793163300000004003380260601087703800633330'
    );
  });

  it('deve interpretar HTTP 402 com data de ordem recusada sem lançar exceção fatal', async () => {
    process.env.MP_ACCESS_TOKEN = 'test-token-mp';

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 402,
      text: async () =>
        JSON.stringify({
          errors: [{ code: 'failed', message: 'The following transactions failed' }],
          data: {
            id: 'ORDTST_FAILED_402',
            status: 'failed',
            status_detail: 'failed',
            transactions: {
              payments: [
                {
                  id: 'PAY_FAILED',
                  status: 'failed',
                  status_detail: 'insufficient_amount',
                  payment_method: { id: 'visa', type: 'credit_card' },
                },
              ],
            },
          },
        }),
    });

    const declined = await createMercadoPagoPayment({
      order: sampleOrder,
      customer: sampleCustomer,
      paymentMethod: 'credit_card',
      paymentDetails: { token: 'tok_fund', paymentMethodId: 'visa', installments: 1 },
    });

    expect(declined.mpPaymentId).toBe('ORDTST_FAILED_402');
    expect(declined.paymentStatus).toBe('rejected');
    expect(declined.paymentPayload.status_detail).toBe('insufficient_amount');
  });

  describe('recriação de Order em falha transitória (processing_error)', () => {
    const transientFailure = {
      ok: true,
      json: async () => ({
        id: 'ORDTST_FAILED_TRANSIENT',
        status: 'failed',
        status_detail: 'failed',
        transactions: {
          payments: [
            {
              id: 'PAY_FAILED_TRANSIENT',
              status: 'failed',
              status_detail: 'processing_error',
              payment_method: { id: 'bolbradesco', type: 'ticket' },
            },
          ],
        },
      }),
    };

    const boletoSuccess = {
      ok: true,
      json: async () => ({
        id: 'ORDTST_RETRY_OK',
        status: 'action_required',
        status_detail: 'waiting_payment',
        transactions: {
          payments: [
            {
              id: 'PAY_RETRY_OK',
              status: 'action_required',
              status_detail: 'waiting_payment',
              payment_method: {
                id: 'bolbradesco',
                type: 'ticket',
                ticket_url: 'https://mp.com/boleto-retry',
                digitable_line: '23793380296060111590410006333305116540000002579',
              },
            },
          ],
        },
      }),
    };

    const pixSuccess = {
      ok: true,
      json: async () => ({
        id: 'ORDTST_PIX_RETRY_OK',
        status: 'action_required',
        status_detail: 'waiting_transfer',
        transactions: {
          payments: [
            {
              id: 'PAY_PIX_RETRY_OK',
              status: 'action_required',
              status_detail: 'waiting_transfer',
              payment_method: { id: 'pix', type: 'bank_transfer', qr_code: 'pix-retry-code' },
            },
          ],
        },
      }),
    };

    const ticketOrder = {
      ...sampleOrder,
      delivery_address: {
        cep: '01310-100',
        street: 'Av Paulista',
        number: '100',
        neighborhood: 'Bela Vista',
        city: 'São Paulo',
        state: 'SP',
      },
    };
    const ticketPaymentDetails = { payerDocument: '19119119100' };

    it('repete a criação do boleto uma vez com nova chave de idempotência e devolve o boleto', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const mockFetch = jest
        .fn()
        .mockResolvedValueOnce(transientFailure)
        .mockResolvedValueOnce(boletoSuccess);
      global.fetch = mockFetch;

      try {
        const res = await createMercadoPagoPayment({
          order: ticketOrder,
          customer: sampleCustomer,
          paymentMethod: 'ticket',
          paymentDetails: ticketPaymentDetails,
        });

        expect(mockFetch).toHaveBeenCalledTimes(2);
        expect(mockFetch.mock.calls[0][1].headers['X-Idempotency-Key']).toBe('caminhar-order-55');
        expect(mockFetch.mock.calls[1][1].headers['X-Idempotency-Key']).toBe(
          'caminhar-order-55-r1'
        );
        expect(res.mpPaymentId).toBe('ORDTST_RETRY_OK');
        expect(res.paymentStatus).toBe('pending');
        expect(res.paymentPayload.ticket_url).toBe('https://mp.com/boleto-retry');
        expect(res.paymentPayload.digitable_line).toBe(
          '23793380296060111590410006333305116540000002579'
        );
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('repete a criação do PIX uma vez quando o gateway responde failed/processing_error', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      const mockFetch = jest
        .fn()
        .mockResolvedValueOnce(transientFailure)
        .mockResolvedValueOnce(pixSuccess);
      global.fetch = mockFetch;

      const res = await createMercadoPagoPayment({
        order: sampleOrder,
        customer: sampleCustomer,
        paymentMethod: 'pix',
      });

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockFetch.mock.calls[1][1].headers['X-Idempotency-Key']).toBe(
        'caminhar-order-55-r1'
      );
      expect(res.paymentStatus).toBe('pending');
      expect(res.paymentPayload.qr_code).toBe('pix-retry-code');
    });

    it('não repete a criação quando o meio é cartão, mesmo com processing_error', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      const mockFetch = jest.fn().mockResolvedValue(transientFailure);
      global.fetch = mockFetch;

      const res = await createMercadoPagoPayment({
        order: sampleOrder,
        customer: sampleCustomer,
        paymentMethod: 'credit_card',
        paymentDetails: { token: 'tok_transient', paymentMethodId: 'visa', installments: 1 },
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(res.paymentStatus).toBe('rejected');
      expect(res.paymentPayload.status_detail).toBe('processing_error');
    });

    it('devolve rejected com status_detail preservado quando a repetição também falha', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const mockFetch = jest.fn().mockResolvedValue(transientFailure);
      global.fetch = mockFetch;

      try {
        const res = await createMercadoPagoPayment({
          order: ticketOrder,
          customer: sampleCustomer,
          paymentMethod: 'ticket',
          paymentDetails: ticketPaymentDetails,
        });

        expect(mockFetch).toHaveBeenCalledTimes(2);
        expect(res.paymentStatus).toBe('rejected');
        expect(res.paymentPayload.status_detail).toBe('processing_error');
        expect(res.paymentPayload.mp_order_status).toBe('failed');
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('não repete quando o gateway responde HTTP 402 (recusa síncrona) com processing_error', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      const mockFetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 402,
        text: async () =>
          JSON.stringify({
            errors: [{ code: 'failed', message: 'The following transactions failed' }],
            data: {
              id: 'ORDTST_402_TRANSIENT',
              status: 'failed',
              status_detail: 'failed',
              transactions: {
                payments: [
                  {
                    id: 'PAY_402_TRANSIENT',
                    status: 'failed',
                    status_detail: 'processing_error',
                    payment_method: { id: 'bolbradesco', type: 'ticket' },
                  },
                ],
              },
            },
          }),
      });
      global.fetch = mockFetch;

      const res = await createMercadoPagoPayment({
        order: ticketOrder,
        customer: sampleCustomer,
        paymentMethod: 'ticket',
        paymentDetails: ticketPaymentDetails,
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(res.mpPaymentId).toBe('ORDTST_402_TRANSIENT');
      expect(res.paymentStatus).toBe('rejected');
      expect(res.paymentPayload.status_detail).toBe('processing_error');
    });
  });

  it('deve tratar erro HTTP retornado pela API oficial do Mercado Pago', async () => {
    process.env.MP_ACCESS_TOKEN = 'test-token-mp';

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      text: async () => 'Invalid payment data',
    });

    await expect(
      createMercadoPagoPayment({
        order: sampleOrder,
        customer: sampleCustomer,
        paymentMethod: 'pix',
      })
    ).rejects.toThrow('MP_API_ERROR: 400 Invalid payment data');
  });

  describe('fetchMercadoPagoPaymentDetails()', () => {
    it('retorna o status real do pagamento consultado na API legada e normaliza Orders API (/v1/orders)', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      const mockFetch = jest
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 1, status: 'approved' }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'ORDTST01',
            status: 'processed',
            status_detail: 'accredited',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'ORDTST02',
            status: 'processing',
            transactions: { payments: [{ status_detail: 'in_process' }] },
          }),
        });
      global.fetch = mockFetch;

      await expect(fetchMercadoPagoPaymentDetails('12345')).resolves.toMatchObject({
        paymentStatus: 'approved',
        mpOrderStatus: 'approved',
      });
      expect(mockFetch).toHaveBeenNthCalledWith(
        1,
        'https://api.mercadopago.com/v1/payments/12345',
        expect.objectContaining({
          headers: { Authorization: 'Bearer test-token-mp' },
          signal: expect.anything(),
        })
      );

      await expect(
        fetchMercadoPagoPaymentDetails('ORDTST01', { eventType: 'order' })
      ).resolves.toMatchObject({
        paymentStatus: 'approved',
        statusDetail: 'accredited',
      });
      expect(mockFetch).toHaveBeenNthCalledWith(
        2,
        'https://api.mercadopago.com/v1/orders/ORDTST01',
        expect.objectContaining({
          headers: { Authorization: 'Bearer test-token-mp' },
        })
      );

      await expect(fetchMercadoPagoPaymentDetails('ORDTST02')).resolves.toMatchObject({
        paymentStatus: 'in_process',
        statusDetail: 'in_process',
      });
    });

    it('prioriza tentativa aprovada/processada em transactions.payments quando há múltiplas tentativas', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORDTST_MULTI',
          external_reference: '44',
          status: 'processed',
          transactions: {
            payments: [
              { id: 'PAY_FAIL', status: 'failed', status_detail: 'insufficient_amount' },
              { id: 'PAY_OK', status: 'processed', status_detail: 'accredited' },
            ],
          },
        }),
      });

      await expect(fetchMercadoPagoPaymentDetails('ORDTST_MULTI')).resolves.toEqual({
        paymentStatus: 'approved',
        rawStatus: 'processed',
        mpOrderStatus: 'processed',
        statusDetail: 'accredited',
        externalReference: '44',
        transactionId: 'PAY_OK',
      });
    });

    it('extrai totalAmount, paidAmount e currencyId na Orders API, Payments API e normalizeOrderResponse (tratando 0 e valor inválido)', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';

      global.fetch = jest
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'ORDTST_FIN_1',
            external_reference: '70',
            status: 'processed',
            total_amount: '105.00',
            total_paid_amount: '105.00',
            currency_id: 'brl',
            transactions: {
              payments: [
                {
                  id: 'PAY_FIN_1',
                  status: 'processed',
                  status_detail: 'accredited',
                  amount: '105.00',
                  paid_amount: '105.00',
                },
              ],
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 9988,
            status: 'approved',
            external_reference: '71',
            transaction_amount: 50,
            currency_id: 'USD',
            transaction_details: { total_paid_amount: 0 },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'ORDTST_FIN_BAD',
            external_reference: '72',
            status: 'processed',
            total_amount: 'nao-numero',
            total_paid_amount: -10,
          }),
        });

      const orderFin = await fetchMercadoPagoPaymentDetails('ORDTST_FIN_1');
      expect(orderFin).toEqual({
        paymentStatus: 'approved',
        rawStatus: 'processed',
        mpOrderStatus: 'processed',
        statusDetail: 'accredited',
        externalReference: '70',
        transactionId: 'PAY_FIN_1',
        totalAmount: 105,
        paidAmount: 105,
        currencyId: 'BRL',
      });

      const legacyFin = await fetchMercadoPagoPaymentDetails('9988');
      expect(legacyFin).toMatchObject({
        paymentStatus: 'approved',
        externalReference: '71',
        totalAmount: 50,
        paidAmount: 0,
        currencyId: 'USD',
      });

      const badFin = await fetchMercadoPagoPaymentDetails('ORDTST_FIN_BAD');
      expect(Number.isNaN(badFin.totalAmount)).toBe(true);
      expect(Number.isNaN(badFin.paidAmount)).toBe(true);

      // normalizeOrderResponse também propaga metadados financeiros da resposta síncrona de POST /v1/orders
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORD_SYNC_FIN',
          external_reference: '55',
          status: 'processed',
          total_amount: '120.50',
          total_paid_amount: '120.50',
          currency_id: 'BRL',
          transactions: {
            payments: [{ id: 'PAY_SYNC_FIN', status: 'processed', status_detail: 'accredited' }],
          },
        }),
      });
      const syncCreated = await createMercadoPagoPayment({
        order: sampleOrder,
        customer: sampleCustomer,
        paymentMethod: 'pix',
      });
      expect(syncCreated).toMatchObject({
        mpPaymentId: 'ORD_SYNC_FIN',
        paymentStatus: 'approved',
        totalAmount: 120.5,
        paidAmount: 120.5,
        currencyId: 'BRL',
        externalReference: '55',
      });
    });

    it('lança MP_NOT_CONFIGURED sem token', async () => {
      delete process.env.MP_ACCESS_TOKEN;
      await expect(fetchMercadoPagoPaymentDetails('123')).rejects.toThrow('MP_NOT_CONFIGURED');
    });

    it('lança MP_API_ERROR quando a API responde com erro HTTP preservando statusCode e Retry-After', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: new Headers({ 'Retry-After': '17' }),
      });
      await expect(fetchMercadoPagoPaymentDetails('123')).rejects.toMatchObject({
        status: 429,
        statusCode: 429,
        retryAfterSeconds: 17,
      });

      global.fetch = jest.fn().mockResolvedValueOnce({ ok: false, status: 503 });
      await expect(fetchMercadoPagoPaymentDetails('123')).rejects.toMatchObject({
        status: 503,
        statusCode: 503,
      });
    });

    it('lança MP_API_ERROR em falha de rede ou timeout preservando statusCode 502', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      global.fetch = jest.fn().mockRejectedValue(new Error('network down'));
      await expect(fetchMercadoPagoPaymentDetails('123')).rejects.toMatchObject({
        status: 502,
        statusCode: 502,
      });
    });

    it('lança MP_INVALID_RESPONSE quando a resposta não traz status', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 1 }) });
      await expect(fetchMercadoPagoPaymentDetails('123')).rejects.toThrow('MP_INVALID_RESPONSE');
    });

    it('rejeita identificador de pagamento inválido com MP_INVALID_PAYMENT_ID e status 400', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      global.fetch = jest.fn();

      await expect(fetchMercadoPagoPaymentDetails('../bad')).rejects.toMatchObject({
        code: 'MP_INVALID_PAYMENT_ID',
        status: 400,
      });
      await expect(fetchMercadoPagoPaymentDetails('')).rejects.toMatchObject({
        code: 'MP_INVALID_PAYMENT_ID',
        status: 400,
      });
      expect(global.fetch).not.toHaveBeenCalled();
      expect(isValidMercadoPagoOrderId('ORDTST01')).toBe(true);
      expect(isValidMercadoPagoOrderId('../bad')).toBe(false);
    });

    it('extrai threeDsUrl HTTPS segura e ignora URL 3DS insegura em createMercadoPagoPayment e fetchMercadoPagoPaymentDetails', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      expect(mapMercadoPagoStatus('action_required', 'pending_challenge')).toBe('in_process');

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORD_3DS_1',
          status: 'action_required',
          status_detail: 'pending_challenge',
          transactions: {
            payments: [
              {
                id: 'PAY_3DS_1',
                status: 'action_required',
                status_detail: 'pending_challenge',
                three_ds_info: {
                  external_resource_url: 'https://acs.banco.com.br/challenge?id=1',
                  creq: 'creq-token-abc',
                },
                payment_method: { id: 'visa', type: 'credit_card', installments: 3 },
              },
            ],
          },
        }),
      });

      const created3ds = await createMercadoPagoPayment({
        order: sampleOrder,
        customer: sampleCustomer,
        paymentMethod: 'credit_card',
        paymentDetails: { token: 'tok_3ds', paymentMethodId: 'visa', installments: 3 },
      });
      expect(created3ds.paymentStatus).toBe('in_process');
      expect(created3ds.paymentPayload.installments).toBe(3);
      expect(created3ds.paymentPayload.three_ds_url).toBe('https://acs.banco.com.br/challenge?id=1');
      expect(created3ds.paymentPayload.three_ds_creq).toBe('creq-token-abc');

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORD_3DS_BAD',
          status: 'action_required',
          transactions: {
            payments: [
              {
                id: 'PAY_3DS_BAD',
                status: 'action_required',
                status_detail: 'pending_challenge',
                three_ds_info: { external_resource_url: 'javascript:alert(1)' },
              },
            ],
          },
        }),
      });
      const lookupBad3ds = await fetchMercadoPagoPaymentDetails('ORD_3DS_BAD');
      expect(lookupBad3ds.paymentStatus).toBe('in_process');
      expect(lookupBad3ds.threeDsUrl).toBeUndefined();
    });
  });

  describe('fetchMercadoPagoChargebackDetails()', () => {
    it('consulta /v1/chargebacks/{id}, trata erros HTTP/rede/ID inválido e normaliza campos', async () => {
      delete process.env.MP_ACCESS_TOKEN;
      await expect(fetchMercadoPagoChargebackDetails('CB_1')).rejects.toThrow('MP_NOT_CONFIGURED');

      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      global.fetch = jest.fn();
      await expect(fetchMercadoPagoChargebackDetails('../bad')).rejects.toMatchObject({
        code: 'MP_INVALID_PAYMENT_ID',
        statusCode: 400,
      });
      expect(global.fetch).not.toHaveBeenCalled();

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: '900123',
          order_id: 'ORDTST_CB_9',
          payments: [{ id: 'PAY_CB_9' }],
          external_reference: '99',
          status: 'in_process',
          coverage_applied: false,
          documentation_required: true,
        }),
      });

      const cb = await fetchMercadoPagoChargebackDetails('900123');
      expect(cb).toEqual({
        chargebackId: '900123',
        orderId: 'ORDTST_CB_9',
        paymentIds: ['PAY_CB_9'],
        externalReference: '99',
        rawStatus: 'in_process',
        statusDetail: 'charged_back',
        documentationRequired: true,
        coverageApplied: false,
      });

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: new Headers({ 'Retry-After': '11' }),
      });
      await expect(fetchMercadoPagoChargebackDetails('900123')).rejects.toMatchObject({
        statusCode: 429,
        retryAfterSeconds: 11,
      });

      global.fetch = jest.fn().mockRejectedValueOnce(new Error('timeout'));
      await expect(fetchMercadoPagoChargebackDetails('900123')).rejects.toMatchObject({
        statusCode: 502,
      });

      global.fetch = jest.fn().mockResolvedValueOnce({ ok: true, json: async () => null });
      await expect(fetchMercadoPagoChargebackDetails('900123')).rejects.toThrow('MP_INVALID_RESPONSE');
    });
  });

  describe('verifyMercadoPagoWebhookSignature()', () => {
    it('deve validar assinatura HMAC-SHA256 legítima dentro da janela temporal e rejeitar adulterada ou expirada', () => {
      const secret = 'test-webhook-secret-key';
      const dataId = '998877';
      const requestIdHeader = 'req-abc-123';
      const now = Math.floor(Date.now() / 1000);
      const ts = String(now);
      const manifest = `id:${dataId};request-id:${requestIdHeader};ts:${ts};`;
      const validHash = createHmac('sha256', secret).update(manifest).digest('hex');

      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${ts},v1=${validHash}`,
          requestIdHeader,
          dataId,
          secret,
          nowSeconds: now,
        })
      ).toBe(true);

      // Aceita ts em milissegundos dentro da janela
      const tsMs = String(now * 1000);
      const hashMs = createHmac('sha256', secret)
        .update(`id:${dataId};request-id:${requestIdHeader};ts:${tsMs};`)
        .digest('hex');
      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${tsMs},v1=${hashMs}`,
          requestIdHeader,
          dataId,
          secret,
          nowSeconds: now,
        })
      ).toBe(true);

      // Rejeita ts expirado (> 15 min) e ts no futuro distante
      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${ts},v1=${validHash}`,
          requestIdHeader,
          dataId,
          secret,
          nowSeconds: now + 1200,
        })
      ).toBe(false);

      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${ts},v1=${validHash}`,
          requestIdHeader,
          dataId,
          secret,
          nowSeconds: now - 1200,
        })
      ).toBe(false);

      // Rejeita ts não numérico mesmo com HMAC assinado
      const badTs = 'not-a-number';
      const badTsHash = createHmac('sha256', secret)
        .update(`id:${dataId};request-id:${requestIdHeader};ts:${badTs};`)
        .digest('hex');
      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${badTs},v1=${badTsHash}`,
          requestIdHeader,
          dataId,
          secret,
          nowSeconds: now,
        })
      ).toBe(false);

      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${ts},v1=0000000000000000000000000000000000000000000000000000000000000000`,
          requestIdHeader,
          dataId,
          secret,
          nowSeconds: now,
        })
      ).toBe(false);
    });

    it('deve aceitar assinatura vazia em ambiente de dev quando secret não estiver configurado', () => {
      process.env.NODE_ENV = 'test';
      delete process.env.MP_WEBHOOK_SECRET;
      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: '',
          secret: undefined,
        })
      ).toBe(true);
    });

    it('deve rejeitar em produção se secret não estiver configurado', () => {
      process.env.NODE_ENV = 'production';
      delete process.env.MP_WEBHOOK_SECRET;
      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: 'ts=1,v1=abc',
          secret: undefined,
        })
      ).toBe(false);
    });

    it('deve rejeitar se signatureHeader for nulo, inválido ou não contiver ts e v1', () => {
      const secret = 'test-secret';
      expect(verifyMercadoPagoWebhookSignature({ signatureHeader: null, secret })).toBe(false);
      expect(verifyMercadoPagoWebhookSignature({ signatureHeader: 'ts=123', secret })).toBe(false);
      expect(verifyMercadoPagoWebhookSignature({ signatureHeader: 'v1=123', secret })).toBe(false);
      expect(verifyMercadoPagoWebhookSignature({ signatureHeader: 'invalid-format', secret })).toBe(false);
    });

    it('deve normalizar dataId alfanumérico para minúsculas na verificação v2 e mapear erro payment_method_not_allowed_for_collector', async () => {
      const secret = 'mp-secret';
      const ts = String(Math.floor(Date.now() / 1000));
      const reqId = 'req-alpha';
      const dataId = 'ORDTST01ABC';
      const manifest = `id:${dataId.toLowerCase()};request-id:${reqId};ts:${ts};`;
      const v1 = createHmac('sha256', secret).update(manifest).digest('hex');

      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${ts},v1=${v1}`,
          requestIdHeader: reqId,
          dataId,
          secret,
        })
      ).toBe(true);

      process.env.MP_ACCESS_TOKEN = 'APP_USR-orders-sandbox';
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 400,
        text: async () =>
          JSON.stringify({
            errors: [
              {
                code: 'payment_method_not_allowed_for_collector',
                message: 'The payment method is not allowed for this collector.',
              },
            ],
          }),
      });

      await expect(
        createMercadoPagoPayment({
          order: { id: 99, product_name: 'Livro', total_amount: 35 },
          customer: { email: 'comprador@test.com', name: 'Ana Maria' },
          paymentMethod: 'debit_card',
          paymentDetails: { token: 'tok_deb', paymentMethodId: 'debelo', payerDocument: '191.191.191-00' },
        })
      ).rejects.toMatchObject({
        statusCode: 400,
        mpCauseCode: 'payment_method_not_allowed_for_collector',
        userMessage: expect.stringMatching(/não está habilitado/i),
      });
    });
  });

  describe('mapMercadoPagoStatus() e fetchMercadoPagoPaymentDetails()', () => {
    it('normaliza corretamente status e status_detail da Orders API (/v1/orders)', () => {
      expect(mapMercadoPagoStatus('processed', 'accredited')).toBe('approved');
      expect(mapMercadoPagoStatus('processed', 'refunded')).toBe('refunded');
      expect(mapMercadoPagoStatus('processed', 'charged_back')).toBe('charged_back');
      expect(mapMercadoPagoStatus('action_required', 'waiting_transfer')).toBe('pending');
      expect(mapMercadoPagoStatus('action_required', 'expired')).toBe('cancelled');
      expect(mapMercadoPagoStatus('canceled')).toBe('cancelled');
      expect(mapMercadoPagoStatus('processing', 'waiting_capture')).toBe('authorized');
    });

    it('extrai paymentStatus, statusDetail, externalReference e transactionId no formato da Order #20', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      const mockFetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
          external_reference: '20',
          status: 'processed',
          status_detail: 'accredited',
          total_amount: '0.01',
          total_paid_amount: '0.01',
          transactions: {
            payments: [
              {
                id: 'PAY01M7CT3ZBCE8718PE0KR3DD7JR',
                status: 'processed',
                status_detail: 'accredited',
                payment_method: { id: 'pix', installments: 0, type: 'bank_transfer' },
              },
            ],
          },
        }),
      });
      global.fetch = mockFetch;

      const details = await fetchMercadoPagoPaymentDetails('ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/v1/orders/ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
        expect.objectContaining({
          headers: { Authorization: 'Bearer test-token-mp' },
        })
      );
      expect(details).toEqual({
        paymentStatus: 'approved',
        rawStatus: 'processed',
        mpOrderStatus: 'processed',
        statusDetail: 'accredited',
        externalReference: '20',
        transactionId: 'PAY01M7CT3ZBCE8718PE0KR3DD7JR',
        totalAmount: 0.01,
        paidAmount: 0.01,
      });
    });

    it('lança MP_INVALID_RESPONSE quando a API responde sem campo status', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'ORDTST_EMPTY' }),
      });

      await expect(fetchMercadoPagoPaymentDetails('ORDTST_EMPTY')).rejects.toThrow(
        'MP_INVALID_RESPONSE'
      );
    });

    it('cobre todos os status de mapMercadoPagoStatus, CNPJ, endereço incompleto, collector_id, erro 401/500/invalid_transaction_amount/rede e assinatura hex inválida', async () => {
      // mapMercadoPagoStatus completo (incluindo status diretos partially_refunded e in_mediation)
      expect(mapMercadoPagoStatus('processed', 'partially_refunded')).toBe('refunded');
      expect(mapMercadoPagoStatus('processed', 'in_mediation')).toBe('charged_back');
      expect(mapMercadoPagoStatus('partially_refunded')).toBe('refunded');
      expect(mapMercadoPagoStatus('in_mediation')).toBe('charged_back');
      expect(mapMercadoPagoStatus('action_required', 'waiting_capture')).toBe('authorized');
      expect(mapMercadoPagoStatus('action_required', 'waiting_retry')).toBe('in_process');
      expect(mapMercadoPagoStatus('created')).toBe('pending');
      expect(mapMercadoPagoStatus('failed')).toBe('rejected');
      expect(mapMercadoPagoStatus('refunded')).toBe('refunded');
      expect(mapMercadoPagoStatus('charged_back')).toBe('charged_back');
      expect(mapMercadoPagoStatus('')).toBe('pending');
      expect(mapMercadoPagoStatus('status_desconhecido')).toBe('status_desconhecido');

      // verifyMercadoPagoWebhookSignature com tamanho diferente e hex inválido
      const secret = 'mp-secret';
      const currentTs = String(Math.floor(Date.now() / 1000));
      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${currentTs},v1=abcd`,
          requestIdHeader: 'req-1',
          dataId: '10',
          secret,
        })
      ).toBe(false);
      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${currentTs},v1=zzzz`,
          requestIdHeader: 'req-1',
          dataId: '10',
          secret,
        })
      ).toBe(false);

      process.env.MP_ACCESS_TOKEN = 'test-token-mp';

      // CNPJ (14 dígitos), endereço incompleto (ignorado em PIX porque requireComplete=true), e collector_id fallback
      const mockFetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORD_CNPJ_01',
          collector_id: 987654,
          status: 'processed',
          status_detail: 'accredited',
          transactions: { payments: [{ id: 'PAY_CNPJ', status: 'processed', payment_method: { id: 'pix' } }] },
        }),
      });
      global.fetch = mockFetch;

      const cnpjRes = await createMercadoPagoPayment({
        order: { id: 88, product_name: 'Kit', total_amount: 100, delivery_address: { city: 'SP' } },
        customer: sampleCustomer,
        paymentMethod: 'pix',
        paymentDetails: {
          payerDocument: '11.222.333/0001-81',
          address: { cep: '01001-000', street: 'Praça da Sé', state: 'SP' }, // falta city -> requireComplete null
        },
      });
      const sentBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(sentBody.payer.identification).toEqual({ type: 'CNPJ', number: '11222333000181' });
      expect(sentBody.payer.address).toBeUndefined();
      expect(cnpjRes.mpPreferenceId).toBe('987654');

      // Erro invalid_transaction_amount via cause legado
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 422,
        text: async () => JSON.stringify({ cause: [{ code: 'invalid_transaction_amount' }] }),
      });
      await expect(
        createMercadoPagoPayment({
          order: {
            ...sampleOrder,
            delivery_address: {
              cep: '01310-100',
              street: 'Av Paulista',
              number: '100',
              neighborhood: 'Bela Vista',
              city: 'São Paulo',
              state: 'SP',
            },
          },
          customer: sampleCustomer,
          paymentMethod: 'ticket',
          paymentDetails: { payerDocument: '19119119100' },
        })
      ).rejects.toMatchObject({
        statusCode: 422,
        mpCauseCode: 'invalid_transaction_amount',
        userMessage: expect.stringMatching(/fora dos limites/i),
      });

      // Erro HTTP 401
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ message: 'Unauthorized' }),
      });
      await expect(
        createMercadoPagoPayment({ order: sampleOrder, customer: sampleCustomer, paymentMethod: 'pix' })
      ).rejects.toMatchObject({
        statusCode: 401,
        userMessage: expect.stringMatching(/temporariamente indisponível/i),
        adminMessage: expect.stringMatching(/autenticação nas credenciais/i),
      });

      // Erro HTTP 500
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => 'Internal error',
      });
      await expect(
        createMercadoPagoPayment({ order: sampleOrder, customer: sampleCustomer, paymentMethod: 'pix' })
      ).rejects.toMatchObject({
        statusCode: 500,
        userMessage: expect.stringMatching(/Erro de comunicação/i),
      });

      // Falha de rede no POST /v1/orders
      global.fetch = jest.fn().mockRejectedValueOnce(new Error('ECONNRESET'));
      await expect(
        createMercadoPagoPayment({ order: sampleOrder, customer: sampleCustomer, paymentMethod: 'pix' })
      ).rejects.toMatchObject({
        statusCode: 502,
        userMessage: expect.stringMatching(/Falha de conexão com o Mercado Pago/i),
      });

      // Fallback legado (point_of_interaction, barcode, collector_id ausente), ordem sem ID (UUID),
      // cliente sem nome completo, e erro 422 genérico sem rawCode
      expect(mapMercadoPagoStatus('action_required', 'cancelled')).toBe('cancelled');
      const legacyFetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORD_LEGACY_FB',
          status: 'processed',
          date_of_expiration: '2026-12-31T23:59:59Z',
          point_of_interaction: { transaction_data: { qr_code: 'legacy-qr', qr_code_base64: 'legacy-b64' } },
          transaction_details: { external_resource_url: 'https://www.mercadopago.com.br/staging/payments/99/ticket' },
          barcode: { content: '999888' },
        }),
      });
      global.fetch = legacyFetch;
      const legacyRes = await createMercadoPagoPayment({
        order: { total_amount: 10 },
        customer: { name: '', email: 'semnome@test.com' },
        paymentMethod: 'debit_card',
        paymentDetails: {},
      });
      expect(legacyRes.mpPreferenceId).toBeNull();
      expect(legacyRes.paymentPayload.qr_code).toBe('legacy-qr');
      expect(legacyRes.paymentPayload.ticket_url).toBe('https://www.mercadopago.com.br/sandbox/payments/99/ticket');
      expect(legacyRes.paymentPayload.digitable_line).toBe('999888');

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 422,
        text: async () => JSON.stringify({ message: 'Invalid payer' }),
      });
      await expect(
        createMercadoPagoPayment({ order: sampleOrder, customer: sampleCustomer, paymentMethod: 'credit_card' })
      ).rejects.toMatchObject({
        statusCode: 422,
        userMessage: expect.stringMatching(/recusados pelo Mercado Pago/i),
      });
    });
  });

  describe('refundMercadoPagoOrder()', () => {
    it('rejeita identificador inválido com MP_INVALID_ORDER_ID (400)', async () => {
      await expect(refundMercadoPagoOrder('../bad/id')).rejects.toMatchObject({
        code: 'MP_INVALID_ORDER_ID',
        status: 400,
      });
      await expect(refundMercadoPagoOrder('')).rejects.toMatchObject({
        code: 'MP_INVALID_ORDER_ID',
        status: 400,
      });
    });

    it('emula estorno em modo sandbox fora de produção e bloqueia ausência de token/pedido simulado em produção', async () => {
      process.env.NODE_ENV = 'test';
      delete process.env.MP_ACCESS_TOKEN;

      const sandboxRes = await refundMercadoPagoOrder('mp_pix_32_1234', { orderId: 32 });
      expect(sandboxRes).toMatchObject({
        mpOrderId: 'mp_pix_32_1234',
        paymentStatus: 'refunded',
        mpOrderStatus: 'refunded',
        refundMode: 'sandbox',
      });

      process.env.NODE_ENV = 'production';
      await expect(refundMercadoPagoOrder('ORDLIVE01')).rejects.toMatchObject({
        code: 'MP_NOT_CONFIGURED',
        status: 503,
      });

      process.env.MP_ACCESS_TOKEN = 'APP_USR-prod-token';
      await expect(refundMercadoPagoOrder('mp_pix_32_1234')).rejects.toMatchObject({
        code: 'MP_SANDBOX_ORDER_IN_PRODUCTION',
        status: 400,
      });
    });

    it('envia POST /v1/orders/{id}/refund com idempotência e trata sucesso, 401/403, 422, 500 e erro de rede', async () => {
      process.env.NODE_ENV = 'production';
      process.env.MP_ACCESS_TOKEN = 'APP_USR-prod-token';

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        text: async () =>
          JSON.stringify({
            id: 'ORDLIVE99',
            status: 'refunded',
            transactions: { payments: [{ id: 'PAY99', status: 'refunded', status_detail: 'refunded' }] },
          }),
      });

      const okRefund = await refundMercadoPagoOrder('ORDLIVE99', { orderId: 99 });
      expect(okRefund).toMatchObject({
        mpOrderId: 'ORDLIVE99',
        mpTransactionId: 'PAY99',
        paymentStatus: 'refunded',
        mpOrderStatus: 'refunded',
        statusDetail: 'refunded',
        refundMode: 'live',
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/v1/orders/ORDLIVE99/refund',
        expect.objectContaining({
          method: 'POST',
          headers: {
            Authorization: 'Bearer APP_USR-prod-token',
            'X-Idempotency-Key': 'caminhar-refund-99',
          },
          signal: expect.anything(),
        })
      );

      // Recusa de negócio (422)
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 422,
        text: async () => JSON.stringify({ errors: [{ message: 'Order cannot be refunded' }] }),
      });
      await expect(refundMercadoPagoOrder('ORDLIVE99', { orderId: 99 })).rejects.toMatchObject({
        code: 'MP_REFUND_REJECTED',
        status: 422,
        userMessage: expect.stringMatching(/Order cannot be refunded/),
      });

      // Auth 401
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ message: 'Unauthorized' }),
      });
      await expect(refundMercadoPagoOrder('ORDLIVE99')).rejects.toMatchObject({
        code: 'MP_AUTH_ERROR',
        status: 502,
      });

      // Erro 500 do gateway
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => 'upstream error',
      });
      await expect(refundMercadoPagoOrder('ORDLIVE99')).rejects.toMatchObject({
        code: 'MP_REFUND_UNAVAILABLE',
        status: 502,
      });

      // Erro de rede / timeout
      global.fetch = jest.fn().mockRejectedValueOnce(new Error('ETIMEDOUT'));
      await expect(refundMercadoPagoOrder('ORDLIVE99')).rejects.toMatchObject({
        code: 'MP_REFUND_UNAVAILABLE',
        status: 502,
      });
    });
  });

  describe('cancelMercadoPagoOrder()', () => {
    it('rejeita identificador inválido com MP_INVALID_ORDER_ID (400)', async () => {
      await expect(cancelMercadoPagoOrder('../bad/id')).rejects.toMatchObject({
        code: 'MP_INVALID_ORDER_ID',
        status: 400,
      });
      await expect(cancelMercadoPagoOrder('')).rejects.toMatchObject({
        code: 'MP_INVALID_ORDER_ID',
        status: 400,
      });
    });

    it('emula cancelamento em sandbox e bloqueia produção sem token', async () => {
      process.env.NODE_ENV = 'test';
      delete process.env.MP_ACCESS_TOKEN;

      const sandboxRes = await cancelMercadoPagoOrder('mp_pix_32_1234', { orderId: 32 });
      expect(sandboxRes).toMatchObject({
        mpOrderId: 'mp_pix_32_1234',
        paymentStatus: 'cancelled',
        mpOrderStatus: 'canceled',
        cancelMode: 'sandbox',
      });

      process.env.NODE_ENV = 'production';
      await expect(cancelMercadoPagoOrder('ORDLIVE01')).rejects.toMatchObject({
        code: 'MP_NOT_CONFIGURED',
        status: 503,
      });
    });

    it('rejeita cancelamento de pedido simulado em produção com token (MP_SANDBOX_ORDER_IN_PRODUCTION)', async () => {
      process.env.NODE_ENV = 'production';
      process.env.MP_ACCESS_TOKEN = 'APP_USR-prod-token';
      global.fetch = jest.fn();

      await expect(cancelMercadoPagoOrder('mp_pix_32_1234', { orderId: 32 })).rejects.toMatchObject({
        code: 'MP_SANDBOX_ORDER_IN_PRODUCTION',
        status: 400,
      });
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('envia POST /v1/orders/{id}/cancel com idempotência e trata sucesso, 404, 401, 409, 500 e rede', async () => {
      process.env.NODE_ENV = 'production';
      process.env.MP_ACCESS_TOKEN = 'APP_USR-prod-token';

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        text: async () =>
          JSON.stringify({
            id: 'ORDLIVE77',
            status: 'canceled',
            transactions: {
              payments: [{ id: 'PAY77', status: 'canceled', status_detail: 'canceled' }],
            },
          }),
      });

      const okCancel = await cancelMercadoPagoOrder('ORDLIVE77', { orderId: 77 });
      expect(okCancel).toMatchObject({
        mpOrderId: 'ORDLIVE77',
        paymentStatus: 'cancelled',
        mpOrderStatus: 'canceled',
        statusDetail: 'canceled',
        cancelMode: 'live',
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/v1/orders/ORDLIVE77/cancel',
        expect.objectContaining({
          method: 'POST',
          headers: {
            Authorization: 'Bearer APP_USR-prod-token',
            'X-Idempotency-Key': 'caminhar-cancel-77',
          },
          signal: expect.anything(),
        })
      );

      // Order já inexistente no gateway: cancelamento idempotente
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => JSON.stringify({ message: 'Order not found' }),
      });
      await expect(cancelMercadoPagoOrder('ORDGONE')).resolves.toMatchObject({
        paymentStatus: 'cancelled',
        statusDetail: 'not_found',
        cancelMode: 'not_found',
      });

      // Auth 401
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ message: 'Unauthorized' }),
      });
      await expect(cancelMercadoPagoOrder('ORDLIVE77')).rejects.toMatchObject({
        code: 'MP_AUTH_ERROR',
        status: 502,
      });

      // Recusa de negócio (409: Order não cancelável no estado atual)
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 409,
        text: async () => JSON.stringify({ errors: [{ message: 'Order cannot be canceled' }] }),
      });
      await expect(cancelMercadoPagoOrder('ORDLIVE77')).rejects.toMatchObject({
        code: 'MP_CANCEL_REJECTED',
        status: 422,
        userMessage: expect.stringMatching(/Order cannot be canceled/),
      });

      // Erro 500 do gateway
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => 'upstream error',
      });
      await expect(cancelMercadoPagoOrder('ORDLIVE77')).rejects.toMatchObject({
        code: 'MP_CANCEL_UNAVAILABLE',
        status: 502,
      });

      // Erro de rede / timeout
      global.fetch = jest.fn().mockRejectedValueOnce(new Error('ETIMEDOUT'));
      await expect(cancelMercadoPagoOrder('ORDLIVE77')).rejects.toMatchObject({
        code: 'MP_CANCEL_UNAVAILABLE',
        status: 502,
      });
    });

    it('envia X-meli-session-id válido, telefone, complemento, items, additional_info e statement_descriptor sanitizado (debelo)', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      process.env.MP_STATEMENT_DESCRIPTOR = 'Caminhar*Loja-2026';

      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'ORDTST_DEB_01',
          status: 'processed',
          status_detail: 'accredited',
          transactions: {
            payments: [
              {
                id: 'PAY_DEB_01',
                status: 'processed',
                status_detail: 'accredited',
                payment_method: { id: 'debelo', type: 'debit_card', installments: 1 },
              },
            ],
          },
        }),
      });
      global.fetch = mockFetch;

      await createMercadoPagoPayment({
        order: {
          id: 56,
          product_id: 9,
          product_name: 'Terço São Bento',
          product_description: 'Terço artesanal',
          product_category: 'Terços!',
          quantity: 2,
          unit_price: 25,
          total_amount: 65,
          delivery_address: {
            cep: '01310-100',
            street: 'Av Paulista',
            number: '100',
            complement: 'Apto 42',
            neighborhood: 'Bela Vista',
            city: 'São Paulo',
            state: 'SP',
          },
        },
        customer: {
          id: 10,
          name: 'Maria Aparecida',
          email: 'maria@exemplo.com',
          phone: '+55 (11) 98888-7777',
          created_at: '2026-01-15T12:00:00Z',
        },
        paymentMethod: 'debit_card',
        paymentDetails: {
          token: 'tok_deb',
          payerDocument: '19119119100',
          deviceSessionId: 'dev_sess_abc-123',
        },
      });

      const [url, init] = mockFetch.mock.calls[0];
      expect(url).toBe('https://api.mercadopago.com/v1/orders');
      expect(init.headers['X-meli-session-id']).toBe('dev_sess_abc-123');

      const sentBody = JSON.parse(init.body);
      expect(sentBody.payer.phone).toEqual({ area_code: '11', number: '988887777' });
      expect(sentBody.payer.address.complement).toBe('Apto 42');
      expect(sentBody.config).toEqual({ location: { state_id: 'BR-SP' } });
      expect(sentBody.items).toEqual([
        {
          external_code: '9',
          title: 'Terço São Bento',
          description: 'Terço artesanal',
          category_id: 'tercos',
          quantity: 2,
          unit_price: '25.00',
        },
      ]);
      expect(sentBody.additional_info).toEqual({
        'payer.authentication_type': 'WEB',
        'payer.registration_date': '2026-01-15T12:00:00.000Z',
      });
      expect(sentBody.transactions.payments[0].payment_method).toEqual({
        id: 'debelo',
        type: 'debit_card',
        token: 'tok_deb',
        statement_descriptor: 'CAMINHARLOJA2',
        installments: 1,
      });

      // Não envia X-meli-session-id se deviceSessionId for inválido
      mockFetch.mockClear();
      await createMercadoPagoPayment({
        order: sampleOrder,
        customer: sampleCustomer,
        paymentMethod: 'pix',
        paymentDetails: { deviceSessionId: 'bad' },
      });
      expect(mockFetch.mock.calls[0][1].headers['X-meli-session-id']).toBeUndefined();
    });

    it('mapeia in_review e trata erros HTTP 429, 403, 409, 423 e 402 high_risk na Orders API', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';

      expect(mapMercadoPagoStatus('in_review')).toBe('in_process');

      // HTTP 429 com Retry-After
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: new Headers({ 'Retry-After': '12' }),
        text: async () => JSON.stringify({ errors: [{ code: 'usage_quota_exceeded' }] }),
      });
      await expect(
        createMercadoPagoPayment({ order: sampleOrder, customer: sampleCustomer, paymentMethod: 'pix' })
      ).rejects.toMatchObject({
        statusCode: 429,
        mpCauseCode: 'usage_quota_exceeded',
        retryAfterSeconds: 12,
      });

      // HTTP 403 PA_UNAUTHORIZED_RESULT_FROM_POLICIES
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 403,
        headers: new Headers(),
        text: async () =>
          JSON.stringify({ errors: [{ code: 'PA_UNAUTHORIZED_RESULT_FROM_POLICIES' }] }),
      });
      await expect(
        createMercadoPagoPayment({ order: sampleOrder, customer: sampleCustomer, paymentMethod: 'pix' })
      ).rejects.toMatchObject({
        statusCode: 403,
        mpCauseCode: 'PA_UNAUTHORIZED_RESULT_FROM_POLICIES',
        adminMessage: expect.stringContaining('PA_UNAUTHORIZED_RESULT_FROM_POLICIES'),
      });

      // HTTP 409 e 423 em processamento
      for (const [status, code] of [
        [409, 'idempotency_key_already_used'],
        [423, 'resource_locked'],
      ]) {
        global.fetch = jest.fn().mockResolvedValueOnce({
          ok: false,
          status,
          headers: new Headers(),
          text: async () => JSON.stringify({ errors: [{ code }] }),
        });
        await expect(
          createMercadoPagoPayment({ order: sampleOrder, customer: sampleCustomer, paymentMethod: 'pix' })
        ).rejects.toMatchObject({
          statusCode: status,
          mpCauseCode: code,
          userMessage: expect.stringMatching(/já está em processamento/i),
        });
      }

      // HTTP 402 com data de high_risk (sem lançar exceção)
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 402,
        headers: new Headers(),
        text: async () =>
          JSON.stringify({
            data: {
              id: 'ORD_HR_01',
              status: 'failed',
              status_detail: 'high_risk',
              transactions: {
                payments: [
                  {
                    id: 'PAY_HR_01',
                    status: 'failed',
                    status_detail: 'high_risk',
                    payment_method: { id: 'pix', type: 'bank_transfer' },
                  },
                ],
              },
            },
          }),
      });
      const highRiskRes = await createMercadoPagoPayment({
        order: sampleOrder,
        customer: sampleCustomer,
        paymentMethod: 'pix',
      });
      expect(highRiskRes.mpPaymentId).toBe('ORD_HR_01');
      expect(highRiskRes.paymentStatus).toBe('rejected');
      expect(highRiskRes.paymentPayload.status_detail).toBe('high_risk');
    });

    it('trata 409 order_already_canceled idempotente e 429 em cancelamento/estorno', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 409,
        headers: new Headers(),
        text: async () => JSON.stringify({ errors: [{ code: 'order_already_canceled' }] }),
      });
      const alreadyCanceled = await cancelMercadoPagoOrder('ORDLIVE409');
      expect(alreadyCanceled).toMatchObject({
        mpOrderId: 'ORDLIVE409',
        paymentStatus: 'cancelled',
        mpOrderStatus: 'canceled',
        statusDetail: 'already_canceled',
        cancelMode: 'already_canceled',
      });

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: new Headers({ 'Retry-After': '9' }),
        text: async () => JSON.stringify({ message: 'rate limit' }),
      });
      await expect(cancelMercadoPagoOrder('ORDLIVE429')).rejects.toMatchObject({
        code: 'MP_CANCEL_UNAVAILABLE',
        statusCode: 502,
        retryAfterSeconds: 9,
      });

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: new Headers({ 'Retry-After': '15' }),
        text: async () => JSON.stringify({ message: 'rate limit' }),
      });
      await expect(refundMercadoPagoOrder('ORDLIVE429')).rejects.toMatchObject({
        code: 'MP_REFUND_UNAVAILABLE',
        statusCode: 502,
        retryAfterSeconds: 15,
      });
    });

    it('buildMercadoPagoWebhookManifest omite segmentos vazios e verifyMercadoPagoWebhookSignature rejeita v1 não-hex', () => {
      const secret = 'segredo-hmac-manifesto';
      const ts = '1700000000';

      expect(
        buildMercadoPagoWebhookManifest({
          dataId: 'ORD123ABC',
          requestIdHeader: '',
          ts,
        })
      ).toBe(`id:ord123abc;ts:${ts};`);

      expect(
        buildMercadoPagoWebhookManifest({
          dataId: '',
          requestIdHeader: 'req-1',
          ts,
        })
      ).toBe(`request-id:req-1;ts:${ts};`);

      const manifestNoReq = `id:ord_no_req;ts:${ts};`;
      const validSig = createHmac('sha256', secret).update(manifestNoReq).digest('hex');

      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${ts},v1=${validSig}`,
          requestIdHeader: '',
          dataId: 'ORD_NO_REQ',
          secret,
          nowSeconds: 1700000005,
        })
      ).toBe(true);

      expect(
        verifyMercadoPagoWebhookSignature({
          signatureHeader: `ts=${ts},v1=${'g'.repeat(64)}`,
          requestIdHeader: '',
          dataId: 'ORD_NO_REQ',
          secret,
          nowSeconds: 1700000005,
        })
      ).toBe(false);
    });

    it('valida pagador obrigatório (e-mail, nome real sem placeholder, CPF/CNPJ mod 11 e endereço completo no boleto)', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'ORD_PAYER_OK',
          status: 'action_required',
          transactions: { payments: [{ id: 'PAY_P1', status: 'action_required' }] },
        }),
      });
      global.fetch = mockFetch;

      const completeAddress = {
        cep: '01310-100',
        street: 'Av Paulista',
        number: '100',
        neighborhood: 'Bela Vista',
        city: 'São Paulo',
        state: 'SP',
      };

      try {
        // Sem e-mail válido -> 400 MP_INVALID_PAYER_DATA sem chamar gateway
        await expect(
          createMercadoPagoPayment({
            order: sampleOrder,
            customer: { id: 1, name: 'Maria Silva', email: '' },
            paymentMethod: 'pix',
          })
        ).rejects.toMatchObject({ code: 'MP_INVALID_PAYER_DATA', statusCode: 400 });

        // Boleto sem nome -> 400
        await expect(
          createMercadoPagoPayment({
            order: { ...sampleOrder, delivery_address: completeAddress },
            customer: { id: 1, name: '   ', email: 'maria@exemplo.com' },
            paymentMethod: 'ticket',
            paymentDetails: { payerDocument: '19119119100' },
          })
        ).rejects.toMatchObject({ code: 'MP_INVALID_PAYER_DATA', statusCode: 400 });

        // Boleto sem CPF/CNPJ válido (dígitos repetidos) -> 400
        await expect(
          createMercadoPagoPayment({
            order: { ...sampleOrder, delivery_address: completeAddress },
            customer: sampleCustomer,
            paymentMethod: 'ticket',
            paymentDetails: { payerDocument: '11111111111' },
          })
        ).rejects.toMatchObject({ code: 'MP_INVALID_PAYER_DATA', statusCode: 400 });

        // Boleto com endereço incompleto (CEP com 7 dígitos ou UF inválida) -> 400
        await expect(
          createMercadoPagoPayment({
            order: { ...sampleOrder, delivery_address: { ...completeAddress, cep: '01310-10' } },
            customer: sampleCustomer,
            paymentMethod: 'ticket',
            paymentDetails: { payerDocument: '19119119100' },
          })
        ).rejects.toMatchObject({ code: 'MP_INVALID_PAYER_DATA', statusCode: 400 });

        await expect(
          createMercadoPagoPayment({
            order: { ...sampleOrder, delivery_address: { ...completeAddress, state: 'XX' } },
            customer: sampleCustomer,
            paymentMethod: 'ticket',
            paymentDetails: { payerDocument: '19119119100' },
          })
        ).rejects.toMatchObject({ code: 'MP_INVALID_PAYER_DATA', statusCode: 400 });

        expect(mockFetch).not.toHaveBeenCalled();

        // PIX com nome vazio omite first_name/last_name (sem 'Cliente'/'Caminhar') e CPF inválido não vai
        await createMercadoPagoPayment({
          order: sampleOrder,
          customer: { id: 2, name: '', email: 'semnome@exemplo.com' },
          paymentMethod: 'pix',
          paymentDetails: { payerDocument: '12345678900' },
        });
        const pixBody = JSON.parse(mockFetch.mock.calls[0][1].body);
        expect(pixBody.payer.first_name).toBeUndefined();
        expect(pixBody.payer.last_name).toBeUndefined();
        expect(pixBody.payer.identification).toBeUndefined();

        // Nome com 1 palavra usa nome real sem 'Caminhar' e normaliza espaços extras
        await createMercadoPagoPayment({
          order: sampleOrder,
          customer: { id: 3, name: '   José   ', email: 'jose@exemplo.com' },
          paymentMethod: 'pix',
        });
        const singleNameBody = JSON.parse(mockFetch.mock.calls[1][1].body);
        expect(singleNameBody.payer.first_name).toBe('José');
        expect(singleNameBody.payer.last_name).toBe('José');
        expect(warnSpy).toHaveBeenCalled();

        await createMercadoPagoPayment({
          order: sampleOrder,
          customer: { id: 4, name: '  Ana   Clara   Souza  ', email: 'ana@exemplo.com' },
          paymentMethod: 'pix',
        });
        const spacedNameBody = JSON.parse(mockFetch.mock.calls[2][1].body);
        expect(spacedNameBody.payer.first_name).toBe('Ana');
        expect(spacedNameBody.payer.last_name).toBe('Clara Souza');

        // Fallback de nome via cardHolderName quando customer.name tem apenas 1 palavra
        await createMercadoPagoPayment({
          order: sampleOrder,
          customer: { id: 5, name: 'João', email: 'joao@exemplo.com' },
          paymentMethod: 'credit_card',
          paymentDetails: { token: 'tok_1', paymentMethodId: 'visa', cardHolderName: 'João Pedro Lima' },
        });
        const holderBody = JSON.parse(mockFetch.mock.calls[3][1].body);
        expect(holderBody.payer.first_name).toBe('João');
        expect(holderBody.payer.last_name).toBe('Pedro Lima');
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('constroi items[] com category_id normalizado, picture_url HTTPS segura e item de frete batendo com total_amount', async () => {
      process.env.MP_ACCESS_TOKEN = 'test-token-mp';
      process.env.SITE_URL = 'https://caminhar.org.br';

      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'ORD_ITEMS_OK',
          status: 'action_required',
          transactions: { payments: [{ id: 'PAY_ITEMS_1', status: 'action_required' }] },
        }),
      });
      global.fetch = mockFetch;

      // 1) Múltiplas URLs (\n) + frete calculado + categoria com acentos/espaços
      await createMercadoPagoPayment({
        order: {
          id: 90,
          product_id: 14,
          product_name: 'Imagem Nossa Senhora',
          product_description: 'Escultura em resina 30cm',
          product_category: 'Artigos Religiosos',
          product_image_url: 'https://cdn.caminhar.org.br/ns.webp\nhttps://cdn.caminhar.org.br/ns2.webp',
          quantity: 2,
          unit_price: 50,
          shipping_type: 'calculated',
          shipping_cost: 24.4,
          total_amount: 124.4,
        },
        customer: sampleCustomer,
        paymentMethod: 'pix',
      });

      const bodyWithShipping = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(bodyWithShipping.items).toEqual([
        {
          external_code: '14',
          title: 'Imagem Nossa Senhora',
          description: 'Escultura em resina 30cm',
          category_id: 'artigos_religiosos',
          quantity: 2,
          unit_price: '50.00',
          picture_url: 'https://cdn.caminhar.org.br/ns.webp',
        },
        {
          external_code: 'shipping-90',
          title: 'Frete',
          description: 'Frete calculado de entrega',
          category_id: 'shipping',
          quantity: 1,
          unit_price: '24.40',
        },
      ]);
      const sumWithShipping = bodyWithShipping.items.reduce(
        (acc, item) => acc + item.quantity * Number(item.unit_price),
        0
      );
      expect(Number(sumWithShipping.toFixed(2))).toBe(Number(bodyWithShipping.total_amount));

      // 2) JSON array com caminho relativo resolvido contra SITE_URL HTTPS e sem item de frete quando shipping_cost=0
      await createMercadoPagoPayment({
        order: {
          id: 91,
          product_id: 15,
          product_name: 'Terço Simples',
          product_description: 'Terço em madeira',
          product_category: 'tercos',
          product_image_url: JSON.stringify(['/uploads/products/terco.webp']),
          quantity: 1,
          unit_price: 30,
          shipping_type: 'free',
          shipping_cost: 0,
          total_amount: 30,
        },
        customer: sampleCustomer,
        paymentMethod: 'pix',
      });

      const bodyRelativeImg = JSON.parse(mockFetch.mock.calls[1][1].body);
      expect(bodyRelativeImg.items).toEqual([
        {
          external_code: '15',
          title: 'Terço Simples',
          description: 'Terço em madeira',
          category_id: 'tercos',
          quantity: 1,
          unit_price: '30.00',
          picture_url: 'https://caminhar.org.br/uploads/products/terco.webp',
        },
      ]);

      // 3) Rejeita URLs inseguras/locais/com credenciais/longas (>256) omitindo picture_url
      for (const unsafeImage of [
        'http://cdn.caminhar.org.br/insecure.jpg',
        'https://localhost/img.jpg',
        'https://127.0.0.1/img.jpg',
        'https://user:pass@cdn.caminhar.org.br/secret.jpg',
        'https://token@cdn.caminhar.org.br/secret.jpg',
        'javascript:alert(1)',
        `https://cdn.caminhar.org.br/${'a'.repeat(250)}.jpg`,
      ]) {
        mockFetch.mockClear();
        await createMercadoPagoPayment({
          order: {
            ...sampleOrder,
            product_image_url: unsafeImage,
          },
          customer: sampleCustomer,
          paymentMethod: 'pix',
        });
        const sentItem = JSON.parse(mockFetch.mock.calls[0][1].body).items[0];
        expect(sentItem.picture_url).toBeUndefined();
      }
    });
  });
});
