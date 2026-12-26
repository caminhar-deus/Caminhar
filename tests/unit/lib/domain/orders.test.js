import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.mock('../../../../lib/infra/db.js', () => ({
  query: jest.fn(),
  transaction: jest.fn(async (cb) => await cb({ mockClient: true })),
}));

import { query, transaction } from '../../../../lib/infra/db.js';
import { logger } from '../../../../lib/infra/logger.js';
import {
  calculateShippingCost,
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
} from '../../../../lib/domain/orders.js';
import { createMercadoPagoPayment } from '../../../../lib/payment/mercadopago.js';

describe('Domínio de Pedidos Internos — lib/domain/orders.js', () => {
  beforeEach(() => {
    query.mockReset();
  });

  describe('calculateShippingCost()', () => {
    it('deve retornar 0 para frete grátis ou produto indefinido', () => {
      expect(calculateShippingCost(null, 2)).toBe(0);
      expect(calculateShippingCost({ shipping_type: 'free', shipping_cost: 15 }, 3)).toBe(0);
      expect(calculateShippingCost({ shipping_type: 'unknown' }, 1)).toBe(0);
    });

    it('deve retornar valor fixo para shipping_type = fixed', () => {
      expect(calculateShippingCost({ shipping_type: 'fixed', shipping_cost: 18.5 }, 2)).toBe(18.5);
    });

    it('deve calcular frete escalonado para shipping_type = calculated', () => {
      expect(calculateShippingCost({ shipping_type: 'calculated', shipping_cost: 20 }, 1)).toBe(20);
      expect(calculateShippingCost({ shipping_type: 'calculated', shipping_cost: 20 }, 3)).toBe(29);
      expect(calculateShippingCost({ shipping_type: 'calculated', shipping_cost: 0 }, 1)).toBe(19.9);
    });
  });

  describe('createInternalOrder()', () => {
    it('deve reservar estoque e criar pedido interno com sucesso', async () => {
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 5,
              name: 'Terço São Bento',
              price: '45.00',
              modality: 'internal',
              stock: 10,
              shipping_type: 'fixed',
              shipping_cost: '10.00',
              published: true,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 101,
              customer_id: 7,
              product_id: 5,
              product_name: 'Terço São Bento',
              unit_price: '45.00',
              quantity: 2,
              shipping_cost: '10.00',
              total_amount: '100.00',
              delivery_address: '{"cep":"01001-000"}',
              payment_method: 'pix',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
            },
          ],
        });

      const order = await createInternalOrder({
        customerId: 7,
        productId: 5,
        quantity: 2,
        deliveryAddress: { cep: '01001-000' },
        paymentMethod: 'pix',
      });

      expect(order.id).toBe(101);
      expect(order.total_amount).toBe(100);
      expect(query).toHaveBeenCalledWith(
        'UPDATE products SET stock = stock - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [2, 5],
        expect.any(Object)
      );
    });

    it('persiste idempotency_key e devolve o pedido existente quando o índice único resolve a corrida', async () => {
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 5,
              name: 'Terço São Bento',
              price: '45.00',
              modality: 'internal',
              stock: 10,
              shipping_type: 'free',
              shipping_cost: '0.00',
              published: true,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [{ id: 102, product_id: 5, quantity: 1, payment_method: 'pix', total_amount: '45.00' }],
        });

      const order = await createInternalOrder({
        customerId: 7,
        productId: 5,
        quantity: 1,
        deliveryAddress: { cep: '01001-000' },
        paymentMethod: 'pix',
        idempotencyKey: 'chk_abc_123456',
      });
      expect(order.id).toBe(102);

      const insertCall = query.mock.calls.find(([sql]) => sql.includes('INSERT INTO orders'));
      expect(insertCall[0]).toContain('idempotency_key');
      expect(insertCall[1][10]).toBe('chk_abc_123456');

      transaction.mockRejectedValueOnce(
        Object.assign(new Error('duplicate key value'), {
          code: '23505',
          constraint: 'ux_orders_customer_idempotency_key',
        })
      );
      query.mockResolvedValueOnce({
        rows: [{ id: 103, product_id: 5, quantity: 1, payment_method: 'pix', total_amount: '45.00' }],
      });

      const replay = await createInternalOrder({
        customerId: 7,
        productId: 5,
        quantity: 1,
        deliveryAddress: { cep: '01001-000' },
        paymentMethod: 'pix',
        idempotencyKey: 'chk_abc_123456',
      });
      expect(replay).toMatchObject({ id: 103, idempotencyReplay: true });
    });

    it('findOrderByIdempotencyKey ignora chave vazia e formata o pedido existente', async () => {
      expect(await findOrderByIdempotencyKey(1, '   ')).toBeNull();

      query.mockResolvedValueOnce({
        rows: [
          {
            id: 104,
            customer_id: 1,
            product_id: 5,
            quantity: 1,
            unit_price: '10.00',
            shipping_cost: '0.00',
            total_amount: '10.00',
            payment_method: 'pix',
            shipping_address: '{}',
          },
        ],
      });

      const found = await findOrderByIdempotencyKey(1, 'chk_x_123456');
      expect(found.id).toBe(104);
      expect(found.total_amount).toBe(10);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('idempotency_key = $2'),
        [1, 'chk_x_123456']
      );
    });

    it('deve rejeitar com PRODUCT_NOT_FOUND se o produto não existir ou não estiver publicado', async () => {
      query.mockResolvedValueOnce({ rows: [] });

      await expect(
        createInternalOrder({
          customerId: 1,
          productId: 999,
          quantity: 1,
          deliveryAddress: {},
          paymentMethod: 'pix',
        })
      ).rejects.toThrow('PRODUCT_NOT_FOUND');
    });

    it('deve rejeitar com PRODUCT_NOT_INTERNAL quando o produto é de loja externa', async () => {
      query.mockResolvedValueOnce({
        rows: [{ id: 8, name: 'Externo', modality: 'external', stock: 10, published: true }],
      });

      await expect(
        createInternalOrder({
          customerId: 1,
          productId: 8,
          quantity: 1,
          deliveryAddress: {},
          paymentMethod: 'pix',
        })
      ).rejects.toThrow('PRODUCT_NOT_INTERNAL');
    });

    it('deve rejeitar com INSUFFICIENT_STOCK quando não há saldo suficiente', async () => {
      query.mockResolvedValueOnce({
        rows: [{ id: 5, name: 'Terço', price: '10.00', modality: 'internal', stock: 1, published: true }],
      });

      await expect(
        createInternalOrder({
          customerId: 1,
          productId: 5,
          quantity: 3,
          deliveryAddress: {},
          paymentMethod: 'pix',
        })
      ).rejects.toThrow('INSUFFICIENT_STOCK');
    });

    it('deve rejeitar com BELOW_MIN_PAYMENT_AMOUNT quando total ficar abaixo do mínimo do meio escolhido', async () => {
      query.mockResolvedValueOnce({
        rows: [{ id: 5, name: 'Botton', price: '0.10', modality: 'internal', stock: 10, shipping_type: 'free', published: true }],
      });

      await expect(
        createInternalOrder({
          customerId: 1,
          productId: 5,
          quantity: 1,
          deliveryAddress: {},
          paymentMethod: 'credit_card',
        })
      ).rejects.toThrow('BELOW_MIN_PAYMENT_AMOUNT');
      expect(query).toHaveBeenCalledTimes(1);
    });
  });

  describe('attachOrderPaymentInfo()', () => {
    it('deve atualizar pedido com status pending quando pagamento não é aprovado de imediato', async () => {
      query.mockResolvedValueOnce({
        rows: [
          {
            id: 10,
            unit_price: '50.00',
            shipping_cost: '10.00',
            total_amount: '60.00',
            mp_payment_id: 'mp_123',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            payment_payload: JSON.stringify({ qr_code: 'abc' }),
          },
        ],
      });

      const order = await attachOrderPaymentInfo(10, {
        mpPaymentId: 'mp_123',
        mpPreferenceId: null,
        paymentStatus: 'pending',
        paymentPayload: { qr_code: 'abc' },
      });

      expect(order.mp_payment_id).toBe('mp_123');
      expect(order.order_status).toBe('awaiting_payment');
      expect(order.payment_payload).toEqual({ qr_code: 'abc' });
    });

    it('deve atualizar pedido para paid quando pagamento for aprovado', async () => {
      query.mockResolvedValueOnce({
        rows: [
          {
            id: 11,
            unit_price: '50.00',
            shipping_cost: '0.00',
            total_amount: '50.00',
            mp_payment_id: 'mp_card_99',
            payment_status: 'approved',
            order_status: 'paid',
          },
        ],
      });

      const order = await attachOrderPaymentInfo(11, {
        mpPaymentId: 'mp_card_99',
        paymentStatus: 'approved',
      });

      expect(order.order_status).toBe('paid');
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining("paid_at = CASE WHEN $3::text = 'paid' THEN COALESCE(paid_at, CURRENT_TIMESTAMP) ELSE paid_at END"),
        ['mp_card_99', 'approved', 'paid', null, 11]
      );
    });
  });

  describe('getCustomerOrders()', () => {
    it('deve listar os pedidos do cliente formatados', async () => {
      query.mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            product_id: 5,
            product_name: 'Bíblia',
            unit_price: '100.00',
            shipping_cost: '15.00',
            total_amount: '115.00',
            product_image_url: 'https://img.com/biblia.jpg',
            delivery_address: JSON.stringify({ cep: '01001-000' }),
          },
        ],
      });

      const orders = await getCustomerOrders(7);
      expect(orders).toHaveLength(1);
      expect(orders[0].formatted_total_amount).toContain('115');
      expect(orders[0].delivery_address.cep).toBe('01001-000');
    });
  });

  describe('getCustomerOrderById()', () => {
    it('normaliza payment_payload.ticket_url salvo como /staging/payments/ para /sandbox/payments/', async () => {
      const stagingUrl =
        'https://www.mercadopago.com.br/staging/payments/189650364540/ticket?caller_id=3845624858&hash=57246646';
      const expectedSandboxUrl =
        'https://www.mercadopago.com.br/sandbox/payments/189650364540/ticket?caller_id=3845624858&hash=57246646';

      query.mockResolvedValueOnce({
        rows: [
          {
            id: 21,
            customer_id: 9,
            product_id: 19,
            product_name: 'Livro Teste',
            unit_price: '4.00',
            shipping_cost: '0.00',
            total_amount: '4.00',
            payment_method: 'ticket',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            payment_payload: JSON.stringify({
              ticket_url: stagingUrl,
              digitable_line: '23793380296060108770738006333306316330000000400',
            }),
          },
        ],
      });

      const order = await getCustomerOrderById(21, 9);
      expect(order).not.toBeNull();
      expect(order.payment_payload.ticket_url).toBe(expectedSandboxUrl);
      expect(order.payment_payload.digitable_line).toBe(
        '23793380296060108770738006333306316330000000400'
      );
    });
  });

  describe('getAdminOrders()', () => {
    it('deve listar pedidos com paginação e múltiplos filtros', async () => {
      query
        .mockResolvedValueOnce({ rows: [{ count: '25' }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 1,
              product_name: 'Terço',
              unit_price: '30.00',
              shipping_cost: '5.00',
              total_amount: '35.00',
              customer_name: 'Maria',
              customer_email: 'maria@test.com',
            },
          ],
        });

      const result = await getAdminOrders({
        page: 1,
        limit: 10,
        search: 'Maria',
        paymentStatus: 'approved',
        orderStatus: 'preparing',
        paymentMethod: 'pix',
      });

      expect(result.pagination.total).toBe(25);
      expect(result.pagination.totalPages).toBe(3);
      expect(result.data).toHaveLength(1);
    });

    it('deve listar pedidos com defaults e tratar JSON inválido no endereço/payload', async () => {
      query
        .mockResolvedValueOnce({ rows: [{ count: '1' }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 2,
              product_name: 'Vela',
              unit_price: '20.00',
              shipping_cost: '0.00',
              total_amount: '20.00',
              delivery_address: 'invalid-json-string',
              payment_payload: 'invalid-json-payload',
            },
          ],
        });

      const result = await getAdminOrders();
      expect(result.pagination.total).toBe(1);
      expect(result.data[0].delivery_address).toEqual({});

      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [{ count: '2' }] })
        .mockResolvedValueOnce({ rows: [] });
      await getAdminOrders({ paymentMethod: 'boleto' });
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('o.payment_method = ANY($1::text[])'),
        [['ticket', 'boleto', 'bolbradesco']]
      );
      expect(result.data[0].payment_payload).toBeNull();
    });
  });

  describe('updateAdminOrder()', () => {
    it('deve preservar status e rastreio atuais se não informados', async () => {
      query
        .mockResolvedValueOnce({
          rows: [{ id: 8, product_id: 1, quantity: 1, order_status: 'paid', tracking_code: 'TRK123' }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 8,
              product_id: 1,
              unit_price: '10.00',
              total_amount: '10.00',
              order_status: 'paid',
              tracking_code: 'TRK123',
            },
          ],
        });

      const updated = await updateAdminOrder(8, {});
      expect(updated.order_status).toBe('paid');
      expect(updated.tracking_code).toBe('TRK123');
    });
    it('deve retornar null se o pedido não for encontrado', async () => {
      query.mockResolvedValueOnce({ rows: [] });
      const res = await updateAdminOrder(999, { orderStatus: 'shipped' });
      expect(res).toBeNull();
    });

    it('deve atualizar status logístico e código de rastreio', async () => {
      query
        .mockResolvedValueOnce({
          rows: [{ id: 10, product_id: 5, quantity: 1, order_status: 'paid', tracking_code: null }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 10,
              product_id: 5,
              unit_price: '50.00',
              shipping_cost: '0.00',
              total_amount: '50.00',
              order_status: 'shipped',
              tracking_code: 'BR123456789',
            },
          ],
        });

      const updated = await updateAdminOrder(10, {
        orderStatus: 'shipped',
        trackingCode: 'BR123456789',
      });

      expect(updated.order_status).toBe('shipped');
      expect(updated.tracking_code).toBe('BR123456789');
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining("paid_at = CASE WHEN $1::text = 'paid' THEN COALESCE(paid_at, CURRENT_TIMESTAMP) WHEN $1::text = 'awaiting_payment' THEN NULL ELSE paid_at END"),
        ['shipped', 'BR123456789', false, 10],
        expect.any(Object)
      );
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining("cancelled_at = CASE WHEN $1::text = 'cancelled' THEN COALESCE(cancelled_at, CURRENT_TIMESTAMP) ELSE cancelled_at END"),
        ['shipped', 'BR123456789', false, 10],
        expect.any(Object)
      );
    });

    it('deve devolver estoque ao cancelar pedido em updateAdminOrder', async () => {
      query
        .mockResolvedValueOnce({
          rows: [{ id: 101, product_id: 5, quantity: 2, order_status: 'awaiting_payment', tracking_code: null }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 101,
              product_id: 5,
              quantity: 2,
              unit_price: '45.00',
              shipping_cost: '0.00',
              total_amount: '90.00',
              order_status: 'cancelled',
              tracking_code: null,
            },
          ],
        });

      const updated = await updateAdminOrder(101, { orderStatus: 'cancelled' });
      expect(updated.order_status).toBe('cancelled');
      expect(query).toHaveBeenCalledWith(
        'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [2, 5],
        expect.any(Object)
      );
    });

    it('deve impedir reabertura de pedido já cancelado (ORDER_CANCELLED_CANNOT_REOPEN)', async () => {
      query.mockResolvedValueOnce({
        rows: [{ id: 102, product_id: 5, quantity: 2, order_status: 'cancelled', stock_restored: true }],
      });

      await expect(updateAdminOrder(102, { orderStatus: 'paid' })).rejects.toThrow(
        'ORDER_CANCELLED_CANNOT_REOPEN'
      );
    });
  });

  describe('processMercadoPagoWebhookEvent()', () => {
    it('deve ignorar evento duplicado no webhook do Mercado Pago (idempotência)', async () => {
      query
        .mockResolvedValueOnce({ rows: [{ id: 50, product_id: 2, quantity: 1, order_status: 'awaiting_payment' }] })
        .mockResolvedValueOnce({ rows: [] });

      const res = await processMercadoPagoWebhookEvent({
        eventId: 'evt_dup_1',
        mpPaymentId: 'mp_123',
        paymentStatus: 'approved',
      });

      expect(res).toEqual({ duplicate: true, order: null, stockChanged: false });
    });

    it('deve retornar duplicate false e order null se mpPaymentId estiver ausente', async () => {
      query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

      const res = await processMercadoPagoWebhookEvent({
        eventId: 'evt_no_payment',
        mpPaymentId: null,
      });

      expect(res).toEqual({ duplicate: false, order: null, stockChanged: false });
    });

    it('deve retornar orderNotFound true sem inserir event_key se pedido com mpPaymentId não for encontrado', async () => {
      query.mockResolvedValueOnce({ rows: [] });

      const res = await processMercadoPagoWebhookEvent({
        eventId: 'evt_order_not_found',
        mpPaymentId: 'mp_not_found',
        paymentStatus: 'approved',
      });

      expect(res).toEqual({
        duplicate: false,
        order: null,
        orderNotFound: true,
        stockChanged: false,
      });
      expect(query).toHaveBeenCalledTimes(1);
    });

    it('deve aprovar pedido quando status for approved e transitar para paid', async () => {
      query
        .mockResolvedValueOnce({
          rows: [{ id: 50, product_id: 2, quantity: 1, order_status: 'awaiting_payment' }],
        })
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Insert webhook event
        .mockResolvedValueOnce({
          rows: [
            {
              id: 50,
              product_id: 2,
              unit_price: '80.00',
              shipping_cost: '0.00',
              total_amount: '80.00',
              order_status: 'paid',
              payment_status: 'approved',
            },
          ],
        });

      const res = await processMercadoPagoWebhookEvent({
        eventId: 'evt_approved_1',
        mpPaymentId: 'mp_ok',
        paymentStatus: 'approved',
      });

      expect(res.duplicate).toBe(false);
      expect(res.stockChanged).toBe(false);
      expect(res.order.order_status).toBe('paid');
      expect(res.order.payment_status).toBe('approved');
    });

    it('deve devolver estoque quando status for rejected e pedido for cancelado', async () => {
      query
        .mockResolvedValueOnce({
          rows: [{ id: 51, product_id: 2, quantity: 2, order_status: 'awaiting_payment' }],
        })
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Webhook event
        .mockResolvedValueOnce({ rows: [] }) // Restore stock
        .mockResolvedValueOnce({
          rows: [
            {
              id: 51,
              product_id: 2,
              unit_price: '80.00',
              shipping_cost: '0.00',
              total_amount: '160.00',
              order_status: 'cancelled',
              payment_status: 'rejected',
              stock_restored: true,
            },
          ],
        });

      const res = await processMercadoPagoWebhookEvent({
        eventId: 'evt_rejected_1',
        mpPaymentId: 'mp_rejected',
        paymentStatus: 'rejected',
      });

      expect(res.duplicate).toBe(false);
      expect(res.stockChanged).toBe(true);
      expect(res.order.order_status).toBe('cancelled');
      expect(query).toHaveBeenCalledWith(
        'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [2, 2],
        expect.any(Object)
      );
    });

    it('não deve duplicar devolução de estoque se stock_restored já for true nem rebaixar pedido aprovado ou refunded/charged_back', async () => {
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 52,
              product_id: 2,
              quantity: 2,
              order_status: 'paid',
              payment_status: 'approved',
              stock_restored: false,
              mp_payload: JSON.stringify({ qr_code: 'abc' }),
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: 2 }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 52,
              product_id: 2,
              unit_price: '80.00',
              shipping_cost: '0.00',
              total_amount: '160.00',
              order_status: 'paid',
              payment_status: 'approved',
              stock_restored: false,
            },
          ],
        });

      const stalePending = await processMercadoPagoWebhookEvent({
        eventId: 'evt_stale_pending',
        mpPaymentId: 'mp_52',
        paymentStatus: 'pending',
      });
      expect(stalePending.order.payment_status).toBe('approved');
      expect(stalePending.order.order_status).toBe('paid');

      // Proteção de refunded/charged_back contra downgrade tardio por approved/pending
      query.mockClear();
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 54,
              product_id: 2,
              quantity: 1,
              order_status: 'cancelled',
              payment_status: 'refunded',
              stock_restored: true,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: 4 }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 54,
              product_id: 2,
              unit_price: '50.00',
              shipping_cost: '0.00',
              total_amount: '50.00',
              order_status: 'cancelled',
              payment_status: 'refunded',
              stock_restored: true,
            },
          ],
        });
      const staleAfterRefund = await processMercadoPagoWebhookEvent({
        eventId: 'evt_stale_after_refund',
        mpPaymentId: 'mp_54',
        paymentStatus: 'approved',
      });
      expect(staleAfterRefund.order.payment_status).toBe('refunded');
      expect(staleAfterRefund.order.order_status).toBe('cancelled');

      query.mockClear();
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 53,
              product_id: 2,
              quantity: 2,
              order_status: 'awaiting_payment',
              payment_status: 'pending',
              stock_restored: true,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: 3 }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 53,
              product_id: 2,
              unit_price: '80.00',
              shipping_cost: '0.00',
              total_amount: '160.00',
              order_status: 'cancelled',
              payment_status: 'cancelled',
              stock_restored: true,
            },
          ],
        });

      await processMercadoPagoWebhookEvent({
        eventId: 'evt_cancel_already_restored',
        mpPaymentId: 'mp_53',
        paymentStatus: 'cancelled',
      });

      expect(query).not.toHaveBeenCalledWith(
        expect.stringMatching(/UPDATE products SET stock = stock \+/i),
        expect.anything(),
        expect.anything()
      );
    });

    it('trata aprovação tardia sobre pedido cancelado: re-reserva quando há estoque e sinaliza needs_manual_refund quando falta estoque', async () => {
      // Cenário A: há estoque -> recupera pedido para paid e stockChanged = true
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 55,
              product_id: 9,
              quantity: 2,
              order_status: 'cancelled',
              payment_status: 'cancelled',
              stock_restored: true,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: 10 }] })
        .mockResolvedValueOnce({ rows: [{ stock: 3 }] }) // Re-reserva atômica com sucesso
        .mockResolvedValueOnce({
          rows: [
            {
              id: 55,
              product_id: 9,
              unit_price: '40.00',
              shipping_cost: '0.00',
              total_amount: '80.00',
              order_status: 'paid',
              payment_status: 'approved',
              stock_restored: false,
              mp_payload: JSON.stringify({ late_approval_recovered: true }),
            },
          ],
        });

      const recovered = await processMercadoPagoWebhookEvent({
        eventId: 'evt_late_ok',
        mpPaymentId: 'mp_55',
        paymentStatus: 'approved',
      });
      expect(recovered.stockChanged).toBe(true);
      expect(recovered.order.order_status).toBe('paid');
      expect(recovered.order.stock_restored).toBe(false);

      // Cenário B: sem estoque -> mantém cancelled e grava needs_manual_refund
      const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        query.mockClear();
        query
          .mockResolvedValueOnce({
            rows: [
              {
                id: 56,
                product_id: 9,
                quantity: 5,
                order_status: 'cancelled',
                payment_status: 'cancelled',
                stock_restored: true,
              },
            ],
          })
          .mockResolvedValueOnce({ rows: [{ id: 11 }] })
          .mockResolvedValueOnce({ rows: [] }) // Estoque insuficiente
          .mockResolvedValueOnce({
            rows: [
              {
                id: 56,
                product_id: 9,
                unit_price: '40.00',
                shipping_cost: '0.00',
                total_amount: '200.00',
                order_status: 'cancelled',
                payment_status: 'approved',
                stock_restored: true,
                mp_payload: JSON.stringify({ needs_manual_refund: true }),
              },
            ],
          });

        const manualRefund = await processMercadoPagoWebhookEvent({
          eventId: 'evt_late_nostock',
          mpPaymentId: 'mp_56',
          paymentStatus: 'approved',
        });
        expect(manualRefund.stockChanged).toBe(false);
        expect(manualRefund.order.order_status).toBe('cancelled');
        expect(manualRefund.order.payment_payload.needs_manual_refund).toBe(true);
        expect(errSpy).toHaveBeenCalled();
      } finally {
        errSpy.mockRestore();
      }
    });
  });

  describe('recusa imediata e rollback de falha de checkout', () => {
    it('attachOrderPaymentInfo deve cancelar e devolver estoque quando status inicial já for rejected', async () => {
      query
        .mockResolvedValueOnce({
          rows: [{ id: 60, product_id: 7, quantity: 3, stock_restored: false }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 60,
              unit_price: '50.00',
              shipping_cost: '0.00',
              total_amount: '150.00',
              order_status: 'cancelled',
              payment_status: 'rejected',
              stock_restored: true,
            },
          ],
        });

      const res = await attachOrderPaymentInfo(60, {
        mpPaymentId: '991',
        paymentStatus: 'rejected',
        paymentPayload: { status_detail: 'cc_rejected_insufficient_amount' },
      });

      expect(res.order_status).toBe('cancelled');
      expect(res.stock_restored).toBe(true);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP)'),
        ['991', 'rejected', expect.any(String), true, 60],
        expect.any(Object)
      );
      expect(query).toHaveBeenCalledWith(
        'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [3, 7],
        expect.any(Object)
      );
    });

    it('cancelFailedCheckoutOrder deve cancelar pedido órfão e devolver estoque', async () => {
      query
        .mockResolvedValueOnce({
          rows: [{ id: 61, product_id: 8, quantity: 1, order_status: 'awaiting_payment', stock_restored: false }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 61,
              unit_price: '40.00',
              shipping_cost: '0.00',
              total_amount: '40.00',
              order_status: 'cancelled',
              payment_status: 'cancelled',
              stock_restored: true,
            },
          ],
        });

      const res = await cancelFailedCheckoutOrder(61, 'Timeout Mercado Pago');
      expect(res.order_status).toBe('cancelled');
      expect(res.stock_restored).toBe(true);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP)'),
        [true, expect.stringContaining('Timeout Mercado Pago'), 61],
        expect.any(Object)
      );
    });
  });

  describe('getCustomerOrderById(), syncOrderPaymentStatus() e fallback por externalReference', () => {
    it('getCustomerOrderById deve buscar pedido único do cliente autenticado e formatar valores', async () => {
      query.mockResolvedValueOnce({
        rows: [
          {
            id: 20,
            customer_id: 1,
            product_id: 19,
            product_name: 'Livro Teste',
            quantity: 1,
            unit_price: '0.01',
            shipping_cost: '0.00',
            total_amount: '0.01',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            mp_payment_id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
            mp_payload: JSON.stringify({ qr_code: 'pix-code', status_detail: 'waiting_transfer' }),
          },
        ],
      });

      const order = await getCustomerOrderById(20, 1);
      expect(query).toHaveBeenCalledWith(
        expect.stringMatching(/WHERE o\.id = \$1 AND o\.customer_id = \$2/i),
        [20, 1]
      );
      expect(order).toMatchObject({
        id: 20,
        total_amount: 0.01,
        payment_payload: { qr_code: 'pix-code', status_detail: 'waiting_transfer' },
      });

      query.mockResolvedValueOnce({ rows: [] });
      await expect(getCustomerOrderById(999, 1)).resolves.toBeNull();
    });

    it('syncOrderPaymentStatus aprova pedido pendente preservando qr_code e atualizando metadados', async () => {
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 20,
              product_id: 19,
              quantity: 1,
              unit_price: '0.01',
              shipping_cost: '0.00',
              total_amount: '0.01',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
              stock_restored: false,
              mp_payment_id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
              mp_payload: JSON.stringify({
                qr_code: '000201...',
                status_detail: 'waiting_transfer',
              }),
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 20,
              unit_price: '0.01',
              shipping_cost: '0.00',
              total_amount: '0.01',
              payment_status: 'approved',
              order_status: 'paid',
              stock_restored: false,
              mp_payment_id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
              mp_payload: JSON.stringify({
                qr_code: '000201...',
                status_detail: 'accredited',
                mp_order_status: 'processed',
                mp_transaction_id: 'PAY01M7CT3ZBCE8718PE0KR3DD7JR',
              }),
            },
          ],
        });

      const updated = await syncOrderPaymentStatus(20, {
        mpPaymentId: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
        paymentStatus: 'approved',
        paymentPayload: {
          status_detail: 'accredited',
          mp_order_status: 'processed',
          mp_transaction_id: 'PAY01M7CT3ZBCE8718PE0KR3DD7JR',
        },
      });

      expect(updated.payment_status).toBe('approved');
      expect(updated.order_status).toBe('paid');
      expect(updated.payment_payload).toMatchObject({
        qr_code: '000201...',
        status_detail: 'accredited',
        mp_order_status: 'processed',
        mp_transaction_id: 'PAY01M7CT3ZBCE8718PE0KR3DD7JR',
      });

      const updateArgs = query.mock.calls[1][1];
      expect(query.mock.calls[1][0]).toContain(
        "paid_at = CASE WHEN $2::text = 'paid' THEN COALESCE(paid_at, CURRENT_TIMESTAMP) ELSE paid_at END"
      );
      expect(query.mock.calls[1][0]).toContain(
        "cancelled_at = CASE WHEN $2::text = 'cancelled' THEN COALESCE(cancelled_at, CURRENT_TIMESTAMP) WHEN $2::text = 'paid' THEN NULL ELSE cancelled_at END"
      );
      expect(JSON.parse(updateArgs[3])).toMatchObject({
        qr_code: '000201...',
        status_detail: 'accredited',
      });
    });

    it('syncOrderPaymentStatus recusa atualização com mpPaymentId divergente e impede downgrade de rejected para pending', async () => {
      query.mockResolvedValueOnce({
        rows: [
          {
            id: 20,
            mp_payment_id: 'ORDTST_A',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
          },
        ],
      });

      await expect(
        syncOrderPaymentStatus(20, { mpPaymentId: 'ORDTST_B', paymentStatus: 'approved' })
      ).resolves.toBeNull();
      expect(query).toHaveBeenCalledTimes(1);

      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 21,
              product_id: 5,
              quantity: 1,
              unit_price: '10.00',
              shipping_cost: '0.00',
              total_amount: '10.00',
              mp_payment_id: 'ORDTST_21',
              payment_status: 'rejected',
              order_status: 'cancelled',
              stock_restored: true,
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 21,
              unit_price: '10.00',
              shipping_cost: '0.00',
              total_amount: '10.00',
              mp_payment_id: 'ORDTST_21',
              payment_status: 'rejected',
              order_status: 'cancelled',
              stock_restored: true,
            },
          ],
        });

      const res = await syncOrderPaymentStatus(21, {
        mpPaymentId: 'ORDTST_21',
        paymentStatus: 'pending',
      });
      expect(res.payment_status).toBe('rejected');
      expect(res.order_status).toBe('cancelled');
    });

    it('syncOrderPaymentStatus mantém cancelado sem re-reservar estoque quando approved repetido chega após cancelamento manual sem estorno API', async () => {
      const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
      try {
        query
          .mockResolvedValueOnce({
            rows: [
              {
                id: 30,
                product_id: 19,
                quantity: 2,
                unit_price: '10.00',
                shipping_cost: '0.00',
                total_amount: '20.00',
                payment_status: 'approved',
                order_status: 'cancelled',
                stock_restored: true,
                mp_payment_id: 'ORD_CANCELLED_30',
                mp_payload: JSON.stringify({
                  manual_refund_reason: 'admin_cancelled_without_api_refund',
                  needs_manual_refund: true,
                }),
              },
            ],
          })
          .mockResolvedValueOnce({
            rows: [
              {
                id: 30,
                product_id: 19,
                quantity: 2,
                unit_price: '10.00',
                shipping_cost: '0.00',
                total_amount: '20.00',
                payment_status: 'approved',
                order_status: 'cancelled',
                stock_restored: true,
                mp_payment_id: 'ORD_CANCELLED_30',
                mp_payload: JSON.stringify({
                  manual_refund_reason: 'admin_cancelled_without_api_refund',
                  needs_manual_refund: true,
                  late_approval_ignored: true,
                  late_approval_ignored_at: '2026-01-01T00:00:00.000Z',
                }),
              },
            ],
          });

        const updated = await syncOrderPaymentStatus(30, {
          mpPaymentId: 'ORD_CANCELLED_30',
          paymentStatus: 'approved',
        });

        expect(updated.order_status).toBe('cancelled');
        expect(updated.payment_status).toBe('approved');
        expect(updated.payment_payload).toMatchObject({
          manual_refund_reason: 'admin_cancelled_without_api_refund',
          needs_manual_refund: true,
          late_approval_ignored: true,
        });

        expect(query).toHaveBeenCalledTimes(2);
        expect(query.mock.calls[0][0]).toMatch(/FOR UPDATE/i);
        expect(query.mock.calls[1][0]).toMatch(/UPDATE orders/i);
        expect(query.mock.calls.some(([sql]) => /UPDATE products/i.test(sql))).toBe(false);

        const updateArgs = query.mock.calls[1][1];
        expect(updateArgs[1]).toBe('cancelled');
        expect(updateArgs[2]).toBe(true);
        const persistedPayload = JSON.parse(updateArgs[3]);
        expect(persistedPayload.manual_refund_reason).toBe('admin_cancelled_without_api_refund');
        expect(persistedPayload.late_approval_ignored).toBe(true);
        expect(typeof persistedPayload.late_approval_ignored_at).toBe('string');

        expect(warnSpy).toHaveBeenCalledWith(
          'Orders',
          expect.stringContaining('já cancelado após pagamento')
        );
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('syncOrderPaymentStatus preserva manual_refund_reason late_approval_without_stock em approved repetido após cancelamento', async () => {
      const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
      try {
        query
          .mockResolvedValueOnce({
            rows: [
              {
                id: 31,
                product_id: 19,
                quantity: 1,
                unit_price: '10.00',
                shipping_cost: '0.00',
                total_amount: '10.00',
                payment_status: 'approved',
                order_status: 'cancelled',
                stock_restored: true,
                mp_payment_id: 'ORD_CANCELLED_31',
                mp_payload: JSON.stringify({
                  manual_refund_reason: 'late_approval_without_stock',
                  needs_manual_refund: true,
                }),
              },
            ],
          })
          .mockResolvedValueOnce({
            rows: [
              {
                id: 31,
                product_id: 19,
                quantity: 1,
                unit_price: '10.00',
                shipping_cost: '0.00',
                total_amount: '10.00',
                payment_status: 'approved',
                order_status: 'cancelled',
                stock_restored: true,
                mp_payment_id: 'ORD_CANCELLED_31',
                mp_payload: JSON.stringify({
                  manual_refund_reason: 'late_approval_without_stock',
                  needs_manual_refund: true,
                  late_approval_ignored: true,
                }),
              },
            ],
          });

        const updated = await syncOrderPaymentStatus(31, {
          mpPaymentId: 'ORD_CANCELLED_31',
          paymentStatus: 'approved',
        });

        expect(updated.order_status).toBe('cancelled');
        expect(updated.payment_payload.manual_refund_reason).toBe('late_approval_without_stock');
        expect(updated.payment_payload.late_approval_ignored).toBe(true);
        expect(query).toHaveBeenCalledTimes(2);
        expect(query.mock.calls.some(([sql]) => /UPDATE products/i.test(sql))).toBe(false);
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('processMercadoPagoWebhookEvent usa fallback por externalReference quando mp_payment_id ainda não foi gravado e bloqueia conflito de id', async () => {
      query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 20,
              product_id: 19,
              quantity: 1,
              unit_price: '0.01',
              shipping_cost: '0.00',
              total_amount: '0.01',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
              stock_restored: false,
              mp_payment_id: null,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: 1 }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 20,
              unit_price: '0.01',
              shipping_cost: '0.00',
              total_amount: '0.01',
              payment_status: 'approved',
              order_status: 'paid',
              stock_restored: false,
              mp_payment_id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
            },
          ],
        });

      const okRes = await processMercadoPagoWebhookEvent({
        eventId: 'evt_ext_ref_20',
        eventType: 'order',
        mpPaymentId: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
        externalReference: '20',
        paymentStatus: 'approved',
        paymentPayload: { status_detail: 'accredited', mp_order_status: 'processed' },
      });

      expect(okRes.duplicate).toBe(false);
      expect(okRes.order.payment_status).toBe('approved');
      expect(okRes.order.order_status).toBe('paid');

      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 20,
              mp_payment_id: 'ORDTST_OUTRO_ID',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
            },
          ],
        });

      const mismatchRes = await processMercadoPagoWebhookEvent({
        eventId: 'evt_ext_ref_mismatch',
        eventType: 'order',
        mpPaymentId: 'ORDTST_NOVO',
        externalReference: '20',
        paymentStatus: 'approved',
      });

      expect(mismatchRes).toEqual({
        duplicate: false,
        order: null,
        orderNotFound: true,
        stockChanged: false,
      });

      // Fallback por mpTransactionId quando mp_payment_id difere e não há externalReference
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [] }) // WHERE mp_payment_id
        .mockResolvedValueOnce({
          rows: [
            {
              id: 21,
              product_id: 19,
              quantity: 1,
              unit_price: '50.00',
              shipping_cost: '0.00',
              total_amount: '50.00',
              payment_status: 'approved',
              order_status: 'paid',
              stock_restored: false,
              mp_payment_id: 'ORD_ORIG_21',
              mp_payload: JSON.stringify({ mp_transaction_id: 'PAY_TX_21' }),
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: 2 }] }) // INSERT event
        .mockResolvedValueOnce({ rows: [] }) // restore stock
        .mockResolvedValueOnce({
          rows: [
            {
              id: 21,
              unit_price: '50.00',
              shipping_cost: '0.00',
              total_amount: '50.00',
              payment_status: 'charged_back',
              order_status: 'cancelled',
              stock_restored: true,
              mp_payment_id: 'ORD_ORIG_21',
            },
          ],
        });

      const cbTxRes = await processMercadoPagoWebhookEvent({
        eventId: 'chargeback_CB21_charged_back',
        eventType: 'topic_chargebacks_wh',
        mpPaymentId: 'CB21',
        mpTransactionId: 'PAY_TX_21',
        paymentStatus: 'charged_back',
        paymentPayload: { chargeback_id: 'CB21' },
      });

      expect(cbTxRes.duplicate).toBe(false);
      expect(cbTxRes.stockChanged).toBe(true);
      expect(cbTxRes.order.payment_status).toBe('charged_back');
    });
  });

  describe('claimOrderForRefund(), releaseOrderRefundClaim(), estorno em updateAdminOrder() e expireAbandonedOrders()', () => {
    it('claimOrderForRefund e releaseOrderRefundClaim garantem lock lógico atômico com TTL de 120s e pré-condições', async () => {
      query.mockResolvedValueOnce({ rows: [] });
      await expect(claimOrderForRefund(999)).resolves.toEqual({
        ok: false,
        reason: 'NOT_FOUND',
        order: null,
      });

      query.mockResolvedValueOnce({
        rows: [{ id: 41, unit_price: '10', shipping_cost: '0', total_amount: '10', payment_status: 'refunded', mp_payment_id: 'ORD41' }],
      });
      await expect(claimOrderForRefund(41)).resolves.toMatchObject({ ok: false, reason: 'ALREADY_REFUNDED' });

      query.mockResolvedValueOnce({
        rows: [{ id: 42, unit_price: '10', shipping_cost: '0', total_amount: '10', payment_status: 'pending', mp_payment_id: 'ORD42' }],
      });
      await expect(claimOrderForRefund(42)).resolves.toMatchObject({ ok: false, reason: 'NOT_APPROVED' });

      query.mockResolvedValueOnce({
        rows: [{ id: 43, unit_price: '10', shipping_cost: '0', total_amount: '10', payment_status: 'approved', mp_payment_id: null }],
      });
      await expect(claimOrderForRefund(43)).resolves.toMatchObject({ ok: false, reason: 'MISSING_MP_PAYMENT_ID' });

      const nowMs = Date.parse('2026-12-26T12:00:00Z');
      query.mockResolvedValueOnce({
        rows: [{
          id: 44,
          unit_price: '10',
          shipping_cost: '0',
          total_amount: '10',
          payment_status: 'approved',
          mp_payment_id: 'ORD44',
          mp_payload: JSON.stringify({ refund_in_progress: true, refund_claimed_at: '2026-12-26T11:59:30Z' }),
        }],
      });
      await expect(claimOrderForRefund(44, { nowMs })).resolves.toMatchObject({
        ok: false,
        reason: 'REFUND_IN_PROGRESS',
      });

      // Lock expirado (>120s) permite novo claim
      query
        .mockResolvedValueOnce({
          rows: [{
            id: 45,
            unit_price: '25.00',
            shipping_cost: '5.00',
            total_amount: '30.00',
            payment_status: 'approved',
            mp_payment_id: 'ORD45',
            mp_payload: JSON.stringify({ refund_in_progress: true, refund_claimed_at: '2026-12-26T11:50:00Z' }),
          }],
        })
        .mockResolvedValueOnce({
          rows: [{
            id: 45,
            unit_price: '25.00',
            shipping_cost: '5.00',
            total_amount: '30.00',
            payment_status: 'approved',
            mp_payment_id: 'ORD45',
            mp_payload: JSON.stringify({ refund_in_progress: true, refund_claimed_by: 'admin' }),
          }],
        });
      const claimed = await claimOrderForRefund(45, { claimedBy: 'admin', nowMs });
      expect(claimed.ok).toBe(true);
      expect(claimed.order.payment_payload.refund_in_progress).toBe(true);

      // releaseOrderRefundClaim em pedido inexistente e existente
      query.mockResolvedValueOnce({ rows: [] });
      await expect(releaseOrderRefundClaim(999)).resolves.toBeNull();

      query
        .mockResolvedValueOnce({
          rows: [{
            id: 45,
            unit_price: '25.00',
            shipping_cost: '5.00',
            total_amount: '30.00',
            mp_payload: JSON.stringify({ refund_in_progress: true, refund_claimed_by: 'admin' }),
          }],
        })
        .mockResolvedValueOnce({
          rows: [{
            id: 45,
            unit_price: '25.00',
            shipping_cost: '5.00',
            total_amount: '30.00',
            mp_payload: JSON.stringify({ refund_in_progress: false, last_refund_error: 'MP_502' }),
          }],
        });
      const released = await releaseOrderRefundClaim(45, { errorMessage: 'MP_502' });
      expect(released.payment_payload).toMatchObject({
        refund_in_progress: false,
        last_refund_error: 'MP_502',
      });
    });

    it('updateAdminOrder consolida estorno via API (payment_status=refunded, devolve estoque e limpa needs_manual_refund) e sinaliza estorno manual quando cancelado sem API', async () => {
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 71,
              product_id: 5,
              quantity: 2,
              payment_status: 'approved',
              order_status: 'paid',
              stock_restored: false,
              mp_payload: JSON.stringify({ needs_manual_refund: true, qr_code: 'pix-1' }),
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }) // restore stock
        .mockResolvedValueOnce({
          rows: [
            {
              id: 71,
              product_id: 5,
              quantity: 2,
              unit_price: '20.00',
              shipping_cost: '0.00',
              total_amount: '40.00',
              payment_status: 'refunded',
              order_status: 'cancelled',
              stock_restored: true,
              mp_payload: JSON.stringify({
                qr_code: 'pix-1',
                needs_manual_refund: false,
                refund_mode: 'live',
              }),
            },
          ],
        });

      const refunded = await updateAdminOrder(71, {
        orderStatus: 'cancelled',
        refundResult: {
          refundMode: 'live',
          mpOrderStatus: 'refunded',
          statusDetail: 'refunded',
          refundedBy: 'admin_user',
          mpTransactionId: 'PAY_71',
        },
      });
      expect(refunded.payment_status).toBe('refunded');
      expect(refunded.order_status).toBe('cancelled');
      expect(refunded.stock_restored).toBe(true);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP)'),
        ['cancelled', null, true, expect.any(String), 71],
        expect.any(Object)
      );
      expect(query).toHaveBeenCalledWith(
        'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [2, 5],
        expect.any(Object)
      );

      // Cancelamento manual de pedido aprovado sem refundResult marca needs_manual_refund: true
      query.mockReset();
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 72,
              product_id: 5,
              quantity: 1,
              payment_status: 'approved',
              order_status: 'paid',
              stock_restored: false,
              mp_payload: null,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 72,
              unit_price: '20.00',
              shipping_cost: '0.00',
              total_amount: '20.00',
              payment_status: 'approved',
              order_status: 'cancelled',
              stock_restored: true,
              mp_payload: JSON.stringify({
                needs_manual_refund: true,
                manual_refund_reason: 'admin_cancelled_without_api_refund',
              }),
            },
          ],
        });

      const manualCancel = await updateAdminOrder(72, { orderStatus: 'cancelled' });
      expect(manualCancel.payment_payload.needs_manual_refund).toBe(true);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP)'),
        ['cancelled', null, true, expect.any(String), 72],
        expect.any(Object)
      );
    });

    it('expireAbandonedOrders respeita dryRun, date_of_expiration, TTL por modalidade, reconciliação prévia (approved não cancela) e falhas de rede fail-safe', async () => {
      const now = new Date('2026-11-26T20:00:00Z');
      const candidates = [
        {
          id: 1,
          product_id: 10,
          quantity: 1,
          payment_method: 'pix',
          payment_status: 'pending',
          order_status: 'awaiting_payment',
          stock_restored: false,
          mp_payment_id: 'mp_pix_old',
          mp_payload: null,
          created_at: '2026-11-25T10:00:00Z', // > 24h
        },
        {
          id: 2,
          product_id: 10,
          quantity: 1,
          payment_method: 'pix',
          payment_status: 'pending',
          order_status: 'awaiting_payment',
          stock_restored: false,
          mp_payment_id: 'ORD_RECENT',
          mp_payload: null,
          created_at: '2026-11-26T18:00:00Z', // 2h atrás (< 24h, não expira)
        },
        {
          id: 3,
          product_id: 10,
          quantity: 2,
          payment_method: 'ticket',
          payment_status: 'pending',
          order_status: 'awaiting_payment',
          stock_restored: false,
          mp_payment_id: 'ORD_PAID_LATE',
          mp_payload: JSON.stringify({ date_of_expiration: '2026-11-26T12:00:00Z' }),
          created_at: '2026-11-26T10:00:00Z',
        },
        {
          id: 4,
          product_id: 10,
          quantity: 1,
          payment_method: 'pix',
          payment_status: 'pending',
          order_status: 'awaiting_payment',
          stock_restored: false,
          mp_payment_id: 'ORD_MP_FAIL',
          mp_payload: null,
          created_at: '2026-11-24T10:00:00Z',
        },
      ];

      // 1) Dry-run apenas contabiliza os 3 vencidos sem mutar nem chamar reconcile
      query.mockResolvedValueOnce({ rows: candidates });
      const drySummary = await expireAbandonedOrders({ now, dryRun: true });
      expect(drySummary).toMatchObject({
        dryRun: true,
        checkedCount: 4,
        expiredCount: 3,
        expiredOrderIds: [1, 3, 4],
      });

      // 2) Execução real: pedido 1 expira (restaura estoque), pedido 2 fica intacto,
      // pedido 3 reconcilia para 'approved' em vez de cancelar, pedido 4 falha consulta MP e não cancela
      query
        .mockResolvedValueOnce({ rows: candidates })
        // tx cancelamento pedido 1
        .mockResolvedValueOnce({ rows: [candidates[0]] })
        .mockResolvedValueOnce({ rows: [] }) // restore stock
        .mockResolvedValueOnce({ rows: [] }) // update order
        // tx syncOrderPaymentStatus pedido 3 -> FOR UPDATE + UPDATE
        .mockResolvedValueOnce({ rows: [candidates[2]] })
        .mockResolvedValueOnce({
          rows: [
            {
              ...candidates[2],
              unit_price: '10.00',
              shipping_cost: '0.00',
              total_amount: '20.00',
              payment_status: 'approved',
              order_status: 'paid',
            },
          ],
        });

      const reconcilePayment = jest.fn(async (mpId) => {
        if (mpId === 'ORD_PAID_LATE') {
          return { paymentStatus: 'approved', statusDetail: 'accredited', mpOrderStatus: 'processed' };
        }
        throw new Error('MP temporary timeout');
      });

      const realSummary = await expireAbandonedOrders({ now, reconcilePayment });
      expect(realSummary).toMatchObject({
        dryRun: false,
        checkedCount: 4,
        expiredCount: 1,
        reconciledToPaidCount: 1,
        skippedCount: 0,
        errorCount: 1,
        expiredOrderIds: [1],
        reconciledOrderIds: [3],
      });
      expect(query).toHaveBeenCalledWith(
        'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [1, 10],
        expect.any(Object)
      );
    });

    it('expireAbandonedOrders cancela no gateway antes de devolver estoque e falha fechado quando o cancelamento falha', async () => {
      const now = new Date('2026-11-26T20:00:00Z');
      const candidate = {
        id: 31,
        product_id: 10,
        quantity: 1,
        payment_method: 'pix',
        payment_status: 'pending',
        order_status: 'awaiting_payment',
        stock_restored: false,
        mp_payment_id: 'ORD_CANCEL_ME',
        mp_payload: null,
        created_at: '2026-11-24T10:00:00Z',
      };

      query
        .mockResolvedValueOnce({ rows: [candidate] }) // varredura
        .mockResolvedValueOnce({ rows: [candidate] }) // FOR UPDATE
        .mockResolvedValueOnce({ rows: [] }) // devolução de estoque
        .mockResolvedValueOnce({ rows: [] }); // UPDATE do pedido

      const reconcilePayment = jest.fn(async () => ({
        paymentStatus: 'pending',
        statusDetail: 'pending_waiting_transfer',
        mpOrderStatus: 'action_required',
      }));
      const cancelPayment = jest.fn(async () => ({
        paymentStatus: 'cancelled',
        mpOrderStatus: 'canceled',
        statusDetail: 'canceled',
        cancelMode: 'live',
        cancelledAt: '2026-11-26T20:00:00Z',
      }));

      const summary = await expireAbandonedOrders({ now, reconcilePayment, cancelPayment });

      expect(cancelPayment).toHaveBeenCalledWith('ORD_CANCEL_ME', { orderId: 31 });
      expect(summary).toMatchObject({
        expiredCount: 1,
        cancelledCount: 1,
        cancelledOrderIds: [31],
        errorCount: 0,
        expiredOrderIds: [31],
      });

      const updateCall = query.mock.calls.find(
        ([sql]) => sql.includes('UPDATE orders') && sql.includes('mp_payload = $1')
      );
      expect(updateCall[0]).toContain('cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP)');
      expect(JSON.parse(updateCall[1][0])).toMatchObject({
        gateway_cancelled: true,
        gateway_cancelled_at: '2026-11-26T20:00:00Z',
        gateway_cancel_mode: 'live',
      });

      // Falha de cancelamento: não devolve estoque e mantém o pedido pendente
      const failedCandidate = {
        ...candidate,
        id: 32,
        product_id: 12,
        quantity: 2,
        mp_payment_id: 'ORD_CANCEL_FAIL',
      };
      query.mockResolvedValueOnce({ rows: [failedCandidate] });
      const failingCancel = jest.fn(async () => {
        throw new Error('MP_CANCEL_UNAVAILABLE');
      });

      const failed = await expireAbandonedOrders({
        now,
        reconcilePayment,
        cancelPayment: failingCancel,
      });

      expect(failed).toMatchObject({
        expiredCount: 0,
        cancelledCount: 0,
        errorCount: 1,
      });
      expect(failed.errors[0]).toMatchObject({ orderId: 32, stage: 'cancel' });
      expect(query).not.toHaveBeenCalledWith(
        'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [2, 12],
        expect.any(Object)
      );
    });

    it('expireAbandonedOrders sinaliza cancelamento no gateway quando o pedido muda de estado antes da expiração local', async () => {
      const now = new Date('2026-11-26T20:00:00Z');
      const candidate = {
        id: 41,
        product_id: 15,
        quantity: 1,
        payment_method: 'pix',
        payment_status: 'pending',
        order_status: 'awaiting_payment',
        stock_restored: false,
        mp_payment_id: 'ORD_CANCEL_RACE',
        mp_payload: null,
        created_at: '2026-11-24T10:00:00Z',
      };
      const changed = { ...candidate, order_status: 'paid', payment_status: 'approved' };

      query
        .mockResolvedValueOnce({ rows: [candidate] }) // varredura
        .mockResolvedValueOnce({ rows: [changed] }); // FOR UPDATE encontra estado novo

      const reconcilePayment = jest.fn(async () => ({
        paymentStatus: 'pending',
        statusDetail: 'pending_waiting_transfer',
        mpOrderStatus: 'action_required',
      }));
      const cancelPayment = jest.fn(async () => ({
        paymentStatus: 'cancelled',
        mpOrderStatus: 'canceled',
        statusDetail: 'canceled',
        cancelMode: 'live',
        cancelledAt: '2026-11-26T20:00:00Z',
      }));

      const summary = await expireAbandonedOrders({ now, reconcilePayment, cancelPayment });

      expect(cancelPayment).toHaveBeenCalledWith('ORD_CANCEL_RACE', { orderId: 41 });
      expect(summary).toMatchObject({
        expiredCount: 0,
        cancelledCount: 0,
        skippedCount: 1,
        errorCount: 1,
      });
      expect(summary.errors[0]).toMatchObject({ orderId: 41, stage: 'cancel_after_state_change' });
      expect(query).not.toHaveBeenCalledWith(
        'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [1, 15],
        expect.any(Object)
      );
    });

    it('expireAbandonedOrders preserva in_process/authorized e status terminais reais, e pagina além do LIMIT sem starvation', async () => {
      const now = new Date('2026-11-26T20:00:00Z');
      const base = {
        product_id: 10,
        quantity: 1,
        order_status: 'awaiting_payment',
        stock_restored: false,
        mp_payload: null,
      };

      // 1) in_process: mantém pendente, não cancela nem devolve estoque
      const inProcessOrder = {
        ...base,
        id: 201,
        payment_method: 'pix',
        payment_status: 'pending',
        mp_payment_id: 'ORD_IN_PROCESS',
        created_at: '2026-11-24T10:00:00Z',
      };
      query
        .mockResolvedValueOnce({ rows: [inProcessOrder] })
        .mockResolvedValueOnce({ rows: [inProcessOrder] })
        .mockResolvedValueOnce({
          rows: [{ ...inProcessOrder, payment_status: 'in_process', order_status: 'awaiting_payment' }],
        });

      const kept = await expireAbandonedOrders({
        now,
        reconcilePayment: async () => ({ paymentStatus: 'in_process', statusDetail: 'pending_review' }),
      });

      expect(kept).toMatchObject({ keptPendingCount: 1, expiredCount: 0, reconciledTerminalCount: 0 });
      expect(query).not.toHaveBeenCalledWith(
        expect.stringContaining('SET stock = stock + $1'),
        expect.anything(),
        expect.anything()
      );

      query.mockReset();

      // 2) refunded retornado pelo gateway: preserva status real (não vira 'cancelled' genérico)
      const refundedOrder = { ...inProcessOrder, id: 202, mp_payment_id: 'ORD_REFUNDED' };
      query
        .mockResolvedValueOnce({ rows: [refundedOrder] })
        .mockResolvedValueOnce({ rows: [refundedOrder] })
        .mockResolvedValueOnce({ rows: [] }) // restaura estoque
        .mockResolvedValueOnce({
          rows: [{ ...refundedOrder, payment_status: 'refunded', order_status: 'cancelled', stock_restored: true }],
        });

      const refunded = await expireAbandonedOrders({
        now,
        reconcilePayment: async () => ({ paymentStatus: 'refunded', statusDetail: 'refunded_by_admin' }),
      });

      expect(refunded).toMatchObject({ reconciledTerminalCount: 1, expiredCount: 0 });

      query.mockReset();

      // 3) Boleto ainda válido no primeiro lote não esconde PIX vencido no lote seguinte
      const validTicket = {
        ...base,
        id: 203,
        payment_method: 'ticket',
        payment_status: 'pending',
        mp_payment_id: null,
        created_at: '2026-11-25T18:00:00Z', // 26h: dentro das 120h do boleto
      };
      const expiredPix = {
        ...base,
        id: 204,
        payment_method: 'pix',
        payment_status: 'pending',
        mp_payment_id: null,
        created_at: '2026-11-25T10:00:00Z', // 34h: vencido para PIX
      };
      query
        .mockResolvedValueOnce({ rows: [validTicket] })
        .mockResolvedValueOnce({ rows: [expiredPix] })
        .mockResolvedValueOnce({ rows: [expiredPix] }) // FOR UPDATE
        .mockResolvedValueOnce({ rows: [] }) // restore stock
        .mockResolvedValueOnce({ rows: [] }); // update order

      const paginated = await expireAbandonedOrders({ now, limit: 1 });

      expect(paginated).toMatchObject({ checkedCount: 2, expiredOrderIds: [204] });
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('(created_at, id) > ($2::timestamptz, $3::int)'),
        expect.arrayContaining([1, validTicket.created_at, validTicket.id])
      );

      query.mockReset();

      // 4) Consulta sem status retorna erro de diagnóstico e não expira
      query.mockResolvedValueOnce({ rows: [{ ...inProcessOrder, id: 205 }] });
      const noStatus = await expireAbandonedOrders({
        now,
        reconcilePayment: async () => ({}),
      });
      expect(noStatus).toMatchObject({ errorCount: 1, expiredCount: 0 });
      expect(noStatus.errors[0]).toMatchObject({ orderId: 205 });

      query.mockReset();

      // 5) Pedido órfão vencido sem mp_payment_id com gateway ativo falha fechado e marca conciliação manual
      const orphanOrder = {
        ...base,
        id: 206,
        payment_method: 'pix',
        payment_status: 'pending',
        mp_payment_id: null,
        created_at: '2026-11-24T10:00:00Z',
      };
      const errorSpy = jest.spyOn(logger, 'error').mockImplementation(() => {});
      try {
        query
          .mockResolvedValueOnce({ rows: [orphanOrder] })
          .mockResolvedValueOnce({ rows: [] });
        const orphanResult = await expireAbandonedOrders({
          now,
          reconcilePayment: async () => ({ paymentStatus: 'pending' }),
        });
        expect(orphanResult).toMatchObject({ expiredCount: 0, errorCount: 1 });
        expect(orphanResult.errors[0]).toMatchObject({
          orderId: 206,
          stage: 'missing_mp_payment_id',
        });
        expect(errorSpy).toHaveBeenCalledWith(
          'Orders',
          expect.stringContaining('conciliação manual')
        );
        const orphanUpdate = query.mock.calls.find(([sql]) =>
          String(sql).includes('UPDATE orders SET mp_payload = $2 WHERE id = $1')
        );
        expect(orphanUpdate).toBeDefined();
        const savedPayload = JSON.parse(orphanUpdate[1][1]);
        expect(savedPayload).toMatchObject({
          orphan_missing_mp_payment_id: true,
          needs_manual_reconciliation: true,
        });
        expect(
          query.mock.calls.some(([sql]) => String(sql).includes('SET stock = stock + $1'))
        ).toBe(false);
      } finally {
        errorSpy.mockRestore();
      }
    });

    it('sinaliza atenção logística quando estorno/contestação chega com pedido já em separação', async () => {
      const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
      try {
        const current = {
          id: 301,
          product_id: 10,
          quantity: 1,
          payment_status: 'approved',
          order_status: 'preparing',
          stock_restored: false,
          mp_payload: null,
        };
        query
          .mockResolvedValueOnce({ rows: [current] })
          .mockResolvedValueOnce({
            rows: [{ ...current, payment_status: 'refunded', mp_payload: '{}' }],
          });

        const updated = await syncOrderPaymentStatus(301, {
          paymentStatus: 'refunded',
        });

        expect(updated.payment_status).toBe('refunded');
        const updateCall = query.mock.calls.find(([sql]) => String(sql).includes('UPDATE orders'));
        expect(updateCall).toBeDefined();
        expect(updateCall[1][3]).toContain('"logistics_attention_required":true');
        expect(warnSpy).toHaveBeenCalledWith(
          'Orders',
          expect.stringContaining('segure o envio')
        );
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('cobre branches de mpPreferenceId, pedido inexistente/tardio sem estoque devolvido, webhook duplicado sem mpPaymentId e corrida FOR UPDATE', async () => {
      // 1) attachOrderPaymentInfo com mpPreferenceId + paymentPayload null e objeto
      query.mockResolvedValueOnce({
        rows: [
          {
            id: 90,
            unit_price: '50.00',
            shipping_cost: '0.00',
            total_amount: '50.00',
            mp_payment_id: 'MP_90',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            mp_payload: JSON.stringify({ mp_preference_id: 'pref_1' }),
          },
        ],
      });
      const attached = await attachOrderPaymentInfo(90, {
        mpPaymentId: 'MP_90',
        mpPreferenceId: 'pref_1',
        paymentStatus: 'pending',
        paymentPayload: null,
      });
      expect(attached.payment_payload.mp_preference_id).toBe('pref_1');
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE orders'),
        ['MP_90', 'pending', 'awaiting_payment', JSON.stringify({ mp_preference_id: 'pref_1' }), 90]
      );

      // 2) syncOrderPaymentStatus com pedido inexistente e aprovação tardia quando stock_restored=false
      query.mockReset();
      query.mockResolvedValueOnce({ rows: [] });
      await expect(syncOrderPaymentStatus(999, { paymentStatus: 'approved' })).resolves.toBeNull();

      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 91,
              product_id: 2,
              quantity: 1,
              payment_status: 'pending',
              order_status: 'cancelled',
              stock_restored: false,
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 91,
              unit_price: '30.00',
              shipping_cost: '0.00',
              total_amount: '30.00',
              payment_status: 'approved',
              order_status: 'paid',
              stock_restored: false,
            },
          ],
        });
      const lateNoRestore = await syncOrderPaymentStatus(91, { paymentStatus: 'approved' });
      expect(lateNoRestore.order_status).toBe('paid');

      // 3) processMercadoPagoWebhookEvent sem mpPaymentId duplicado
      query.mockReset();
      query.mockResolvedValueOnce({ rows: [] });
      const dupWithoutPayment = await processMercadoPagoWebhookEvent({
        eventId: 'evt_dup_no_pay',
        mpPaymentId: null,
      });
      expect(dupWithoutPayment).toEqual({ duplicate: true, order: null, stockChanged: false });

      // 4) expireAbandonedOrders com credit_card (default TTL) + corrida FOR UPDATE retornando skipped
      const now = new Date('2026-11-26T20:00:00Z');
      const raceCandidate = {
        id: 92,
        product_id: 10,
        quantity: 1,
        payment_method: 'credit_card',
        payment_status: 'pending',
        order_status: 'awaiting_payment',
        stock_restored: false,
        mp_payment_id: null,
        mp_payload: null,
        created_at: '2026-11-24T10:00:00Z',
      };
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [raceCandidate] })
        .mockResolvedValueOnce({
          rows: [
            {
              ...raceCandidate,
              payment_status: 'approved',
              order_status: 'paid',
            },
          ],
        });

      const summary = await expireAbandonedOrders({ now, defaultMaxAgeMinutes: 60 });
      expect(summary).toMatchObject({
        checkedCount: 1,
        expiredCount: 0,
        skippedCount: 1,
      });
    });

    it('expireAbandonedOrders trata varredura vazia, skipped em reconcile terminal e todos os 5 desfechos divergentes de cancelPayment', async () => {
      const now = new Date('2026-11-26T20:00:00Z');
      const baseCandidate = {
        product_id: 10,
        quantity: 1,
        payment_method: 'pix',
        payment_status: 'pending',
        order_status: 'awaiting_payment',
        stock_restored: false,
        mp_payload: null,
        created_at: '2026-11-24T10:00:00Z',
      };
      const pendingReconcile = jest.fn(async () => ({
        paymentStatus: 'pending',
        statusDetail: 'pending_waiting_transfer',
        mpOrderStatus: 'action_required',
      }));

      // 1) Varredura inicial vazia (rows.length === 0)
      query.mockReset();
      query.mockResolvedValueOnce({ rows: [] });
      const emptySummary = await expireAbandonedOrders({ now });
      expect(emptySummary).toMatchObject({ checkedCount: 0, expiredCount: 0, errorCount: 0 });

      // 2) reconcilePayment terminal (rejected) mas syncOrderPaymentStatus devolve null (corrida) -> skippedCount
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [{ ...baseCandidate, id: 501, mp_payment_id: 'ORD_RECON_SKIP' }] })
        .mockResolvedValueOnce({ rows: [] }) // FOR UPDATE em syncOrderPaymentStatus sem linha
        .mockResolvedValueOnce({ rows: [] }); // próximo lote
      const reconSkipSummary = await expireAbandonedOrders({
        now,
        reconcilePayment: async () => ({ paymentStatus: 'rejected', statusDetail: 'cc_rejected' }),
      });
      expect(reconSkipSummary).toMatchObject({
        skippedCount: 1,
        reconciledTerminalCount: 0,
        expiredCount: 0,
      });

      // 3) cancelPayment retorna sem paymentStatus -> errorCount (stage: 'cancel') sem tocar estoque
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [{ ...baseCandidate, id: 502, mp_payment_id: 'ORD_CANCEL_EMPTY' }] })
        .mockResolvedValueOnce({ rows: [] });
      const cancelEmptySummary = await expireAbandonedOrders({
        now,
        reconcilePayment: pendingReconcile,
        cancelPayment: async () => ({ statusDetail: 'unknown' }),
      });
      expect(cancelEmptySummary).toMatchObject({ errorCount: 1, expiredCount: 0, cancelledCount: 0 });
      expect(cancelEmptySummary.errors[0]).toEqual({
        orderId: 502,
        stage: 'cancel',
        message: 'Cancelamento no Mercado Pago não retornou status de pagamento',
      });
      expect(query).not.toHaveBeenCalledWith(
        expect.stringContaining('SET stock = stock + $1'),
        expect.anything(),
        expect.anything()
      );

      // 4) cancelPayment retorna approved tardio -> promove para pago com gateway_cancelled: false
      const approvedCand = { ...baseCandidate, id: 503, mp_payment_id: 'ORD_CANCEL_APPROVED' };
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [approvedCand] })
        .mockResolvedValueOnce({ rows: [approvedCand] }) // FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ ...approvedCand, payment_status: 'approved', order_status: 'paid' }] })
        .mockResolvedValueOnce({ rows: [] });
      const cancelApprovedSummary = await expireAbandonedOrders({
        now,
        reconcilePayment: pendingReconcile,
        cancelPayment: async () => ({
          paymentStatus: 'approved',
          statusDetail: 'accredited',
          mpOrderStatus: 'processed',
        }),
      });
      expect(cancelApprovedSummary).toMatchObject({
        reconciledToPaidCount: 1,
        reconciledOrderIds: [503],
        expiredCount: 0,
        cancelledCount: 0,
      });
      const approvedUpdate = query.mock.calls.find(([sql]) => String(sql).includes('UPDATE orders'));
      expect(JSON.parse(approvedUpdate[1][3])).toMatchObject({
        reconciled_before_expiration: true,
        gateway_cancelled: false,
      });
      expect(query).not.toHaveBeenCalledWith(
        expect.stringContaining('SET stock = stock + $1'),
        expect.anything(),
        expect.anything()
      );

      // 5) cancelPayment retorna in_process e authorized -> mantém pendente (keptPendingCount)
      for (const [idx, transientStatus] of ['in_process', 'authorized'].entries()) {
        const orderId = 504 + idx;
        const transientCand = { ...baseCandidate, id: orderId, mp_payment_id: `ORD_CANCEL_${transientStatus}` };
        query.mockReset();
        query
          .mockResolvedValueOnce({ rows: [transientCand] })
          .mockResolvedValueOnce({ rows: [transientCand] }) // FOR UPDATE
          .mockResolvedValueOnce({
            rows: [{ ...transientCand, payment_status: transientStatus, order_status: 'awaiting_payment' }],
          })
          .mockResolvedValueOnce({ rows: [] });

        const keptSummary = await expireAbandonedOrders({
          now,
          reconcilePayment: pendingReconcile,
          cancelPayment: async () => ({
            paymentStatus: transientStatus,
            statusDetail: 'pending_review',
            mpOrderStatus: 'in_process',
          }),
        });
        expect(keptSummary).toMatchObject({ keptPendingCount: 1, expiredCount: 0, cancelledCount: 0 });
        const keptUpdate = query.mock.calls.find(([sql]) => String(sql).includes('UPDATE orders'));
        expect(JSON.parse(keptUpdate[1][3])).toMatchObject({
          reconciled_before_expiration: true,
          gateway_cancelled: false,
          kept_pending: true,
        });
      }

      // 6a) cancelPayment retorna terminal real (refunded) -> preserva status terminal e contabiliza reconciledTerminalCount
      const refundedCand = { ...baseCandidate, id: 506, mp_payment_id: 'ORD_CANCEL_REFUNDED' };
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [refundedCand] })
        .mockResolvedValueOnce({ rows: [refundedCand] }) // FOR UPDATE
        .mockResolvedValueOnce({ rows: [] }) // UPDATE products SET stock = stock + $1
        .mockResolvedValueOnce({
          rows: [{ ...refundedCand, payment_status: 'refunded', order_status: 'cancelled', stock_restored: true }],
        })
        .mockResolvedValueOnce({ rows: [] });
      const cancelRefundedSummary = await expireAbandonedOrders({
        now,
        reconcilePayment: pendingReconcile,
        cancelPayment: async () => ({
          paymentStatus: 'refunded',
        }),
      });
      expect(cancelRefundedSummary).toMatchObject({
        reconciledTerminalCount: 1,
        expiredCount: 0,
        cancelledCount: 0,
        skippedCount: 0,
      });

      // 6b) cancelPayment retorna terminal real (charged_back) mas corrida FOR UPDATE devolve null -> skippedCount
      const chargedBackCand = { ...baseCandidate, id: 507, mp_payment_id: 'ORD_CANCEL_CB' };
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [chargedBackCand] })
        .mockResolvedValueOnce({ rows: [] }) // FOR UPDATE vazio -> syncOrderPaymentStatus null
        .mockResolvedValueOnce({ rows: [] });
      const cancelTerminalSkipSummary = await expireAbandonedOrders({
        now,
        reconcilePayment: pendingReconcile,
        cancelPayment: async () => ({
          paymentStatus: 'charged_back',
          statusDetail: 'charged_back',
          mpOrderStatus: 'charged_back',
        }),
      });
      expect(cancelTerminalSkipSummary).toMatchObject({
        skippedCount: 1,
        reconciledTerminalCount: 0,
        expiredCount: 0,
      });

      // 7) cancelPayment retorna status inesperado ('pending') -> errorCount (stage: 'cancel') sem devolver estoque
      const unexpectedCand = { ...baseCandidate, id: 508, mp_payment_id: 'ORD_CANCEL_UNEXPECTED' };
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [unexpectedCand] })
        .mockResolvedValueOnce({ rows: [] });
      const cancelUnexpectedSummary = await expireAbandonedOrders({
        now,
        reconcilePayment: pendingReconcile,
        cancelPayment: async () => ({ paymentStatus: 'pending' }),
      });
      expect(cancelUnexpectedSummary).toMatchObject({
        errorCount: 1,
        expiredCount: 0,
        cancelledCount: 0,
      });
      expect(cancelUnexpectedSummary.errors[0]).toEqual({
        orderId: 508,
        stage: 'cancel',
        message: 'Cancelamento no Mercado Pago retornou status inesperado: pending',
      });
      expect(query).not.toHaveBeenCalledWith(
        expect.stringContaining('SET stock = stock + $1'),
        expect.anything(),
        expect.anything()
      );

      // 8) Fallbacks de payload nulo em cancelPayment ('approved' / 'authorized' / 'cancelled' sem metadados opcionais)
      // + reconcilePayment lançando erro sem message e retornando authorized com transactionId
      const fallbackApproved = { ...baseCandidate, id: 509, mp_payment_id: 'ORD_FB_APP' };
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [fallbackApproved] })
        .mockResolvedValueOnce({ rows: [fallbackApproved] })
        .mockResolvedValueOnce({ rows: [{ ...fallbackApproved, payment_status: 'approved', order_status: 'paid' }] })
        .mockResolvedValueOnce({ rows: [] });
      await expireAbandonedOrders({
        now,
        reconcilePayment: pendingReconcile,
        cancelPayment: async () => ({ paymentStatus: 'approved' }),
      });

      const fallbackCancelled = {
        ...baseCandidate,
        id: 510,
        product_id: null,
        mp_payment_id: 'ORD_FB_CANC',
        mp_payload: '{"pix":true}',
      };
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [fallbackCancelled] })
        .mockResolvedValueOnce({ rows: [fallbackCancelled] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });
      const fbCancelledRes = await expireAbandonedOrders({
        now,
        reconcilePayment: async () => ({ paymentStatus: 'pending' }),
        cancelPayment: async () => ({ paymentStatus: 'cancelled' }),
      });
      expect(fbCancelledRes).toMatchObject({ expiredCount: 1, cancelledCount: 1 });
      const fbCancUpdate = query.mock.calls.find(([sql]) => String(sql).includes('UPDATE orders'));
      expect(JSON.parse(fbCancUpdate[1][0])).toMatchObject({
        pix: true,
        gateway_cancelled: true,
        gateway_cancel_mode: null,
        gateway_cancelled_at: now.toISOString(),
      });

      // reconcilePayment com authorized + transactionId e erros sem .message
      const reconAuth = { ...baseCandidate, id: 511, mp_payment_id: 'ORD_RECON_AUTH' };
      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [reconAuth] })
        .mockResolvedValueOnce({ rows: [reconAuth] })
        .mockResolvedValueOnce({ rows: [{ ...reconAuth, payment_status: 'authorized' }] })
        .mockResolvedValueOnce({ rows: [] });
      const reconAuthRes = await expireAbandonedOrders({
        now,
        reconcilePayment: async () => ({ paymentStatus: 'authorized', transactionId: 'TX_511' }),
      });
      expect(reconAuthRes).toMatchObject({ keptPendingCount: 1 });

      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [{ ...baseCandidate, id: 512, mp_payment_id: 'ORD_ERR_NOMSG' }] })
        .mockResolvedValueOnce({ rows: [] });
      const errNoMsgRes = await expireAbandonedOrders({
        now,
        reconcilePayment: async () => {
          throw {};
        },
      });
      expect(errNoMsgRes.errors[0].message).toBe('Falha ao consultar Mercado Pago antes da expiração');

      query.mockReset();
      query
        .mockResolvedValueOnce({ rows: [{ ...baseCandidate, id: 513, mp_payment_id: 'ORD_CANC_NOMSG' }] })
        .mockResolvedValueOnce({ rows: [] });
      const cancelNoMsgRes = await expireAbandonedOrders({
        now,
        reconcilePayment: pendingReconcile,
        cancelPayment: async () => {
          throw {};
        },
      });
      expect(cancelNoMsgRes.errors[0]).toMatchObject({
        orderId: 513,
        stage: 'cancel',
        message: 'Falha ao cancelar pedido no Mercado Pago',
      });
    });

    it('cobre fallbacks de calculateShippingCost, buildStoredPayload, attachOrderPaymentInfo nulo e calculateShippingCost default', async () => {
      expect(calculateShippingCost({ shipping_type: 'calculated', shipping_cost: 0 }, 3)).toBe(28.9);
      expect(calculateShippingCost({ shipping_type: 'unknown' }, 1)).toBe(0);
      expect(calculateShippingCost({ shipping_type: 'fixed', shipping_cost: null })).toBe(0);

      // attachOrderPaymentInfo sem payload nem preferenceId e pedido ausente em rejeição imediata
      query.mockResolvedValueOnce({ rows: [] });
      await expect(
        attachOrderPaymentInfo(999, { mpPaymentId: null, paymentStatus: 'rejected' })
      ).resolves.toBeNull();

      query.mockResolvedValueOnce({
        rows: [
          {
            id: 93,
            unit_price: '20.00',
            shipping_cost: '0.00',
            total_amount: '20.00',
            mp_payment_id: null,
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            mp_payload: null,
          },
        ],
      });
      const attachedNoPayload = await attachOrderPaymentInfo(93, {
        mpPaymentId: null,
        mpPreferenceId: null,
        paymentPayload: null,
      });
      expect(attachedNoPayload.payment_payload).toBeNull();
    });

    it('respeita TTL de 120h para payment_method="boleto" em expireAbandonedOrders e protege transições in_process', async () => {
      const now = new Date('2026-11-26T20:00:00Z');
      query.mockResolvedValueOnce({
        rows: [
          {
            id: 601,
            product_id: 10,
            quantity: 1,
            payment_method: 'boleto',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            stock_restored: false,
            mp_payment_id: 'ORD_BOL_26H',
            mp_payload: null,
            created_at: '2026-11-25T18:00:00Z',
          },
          {
            id: 602,
            product_id: 10,
            quantity: 1,
            payment_method: 'boleto',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            stock_restored: false,
            mp_payment_id: 'ORD_BOL_130H',
            mp_payload: null,
            created_at: '2026-11-21T10:00:00Z',
          },
        ],
      });

      const dryBoleto = await expireAbandonedOrders({ now, dryRun: true });
      expect(dryBoleto).toMatchObject({
        dryRun: true,
        checkedCount: 2,
        expiredCount: 1,
        expiredOrderIds: [602],
      });

      // Webhook in_review -> in_process avança pedido pending e não rebaixa pedido já approved
      query.mockReset();
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 603,
              product_id: 10,
              quantity: 1,
              order_status: 'awaiting_payment',
              payment_status: 'pending',
              stock_restored: false,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: 10 }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 603,
              product_id: 10,
              unit_price: '40.00',
              shipping_cost: '0.00',
              total_amount: '40.00',
              order_status: 'awaiting_payment',
              payment_status: 'in_process',
              stock_restored: false,
            },
          ],
        });

      const reviewPending = await processMercadoPagoWebhookEvent({
        eventId: 'evt_review_603',
        mpPaymentId: 'ORD_603',
        paymentStatus: 'in_process',
      });
      expect(reviewPending.order.payment_status).toBe('in_process');
      expect(reviewPending.order.order_status).toBe('awaiting_payment');

      query.mockReset();
      query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 604,
              product_id: 10,
              quantity: 1,
              order_status: 'paid',
              payment_status: 'approved',
              stock_restored: false,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: 11 }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 604,
              product_id: 10,
              unit_price: '40.00',
              shipping_cost: '0.00',
              total_amount: '40.00',
              order_status: 'paid',
              payment_status: 'approved',
              stock_restored: false,
            },
          ],
        });

      const lateInReview = await processMercadoPagoWebhookEvent({
        eventId: 'evt_late_review_604',
        mpPaymentId: 'ORD_604',
        paymentStatus: 'in_process',
      });
      expect(lateInReview.order.payment_status).toBe('approved');
      expect(lateInReview.order.order_status).toBe('paid');
    });

    it('REQ-MP-11 (seam real): createInternalOrder propaga metadados reais do produto para createMercadoPagoPayment sem cair em others', async () => {
      const originalToken = process.env.MP_ACCESS_TOKEN;
      const originalFetch = global.fetch;
      process.env.MP_ACCESS_TOKEN = 'test-token-seam';

      const mockFetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'ORDTST_SEAM_701',
          status: 'action_required',
          transactions: {
            payments: [{ id: 'PAY_SEAM_701', status: 'action_required', status_detail: 'waiting_transfer' }],
          },
        }),
      });
      global.fetch = mockFetch;

      try {
        query
          .mockResolvedValueOnce({
            rows: [
              {
                id: 31,
                name: 'Bíblia de Estudo',
                description: 'Edição completa com notas pastorais',
                category: 'Livros Católicos',
                image_url: 'https://cdn.caminhar.org/biblia-capa.webp\nhttps://cdn.caminhar.org/biblia-verso.webp',
                price: '45.00',
                modality: 'internal',
                stock: 8,
                shipping_type: 'fixed',
                shipping_cost: '15.00',
                published: true,
              },
            ],
          })
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({
            // Espelha literalmente `INSERT INTO orders ... RETURNING *` (sem colunas de produto)
            rows: [
              {
                id: 701,
                customer_id: 9,
                product_id: 31,
                product_name: 'Bíblia de Estudo',
                unit_price: '45.00',
                quantity: 2,
                shipping_type: 'fixed',
                shipping_cost: '15.00',
                total_amount: '105.00',
                shipping_address: '{"cep":"01310-100","street":"Av Paulista","number":"100","neighborhood":"Bela Vista","city":"São Paulo","state":"SP"}',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                stock_restored: false,
              },
            ],
          });

        const createdOrder = await createInternalOrder({
          customerId: 9,
          productId: 31,
          quantity: 2,
          deliveryAddress: {
            cep: '01310-100',
            street: 'Av Paulista',
            number: '100',
            neighborhood: 'Bela Vista',
            city: 'São Paulo',
            state: 'SP',
          },
          paymentMethod: 'pix',
        });

        expect(createdOrder).toMatchObject({
          id: 701,
          product_category: 'Livros Católicos',
          product_description: 'Edição completa com notas pastorais',
          product_image_url:
            'https://cdn.caminhar.org/biblia-capa.webp\nhttps://cdn.caminhar.org/biblia-verso.webp',
        });

        await createMercadoPagoPayment({
          order: createdOrder,
          customer: { id: 9, name: 'Maria Aparecida', email: 'maria@exemplo.com' },
          paymentMethod: 'pix',
        });

        const sentBody = JSON.parse(mockFetch.mock.calls[0][1].body);
        expect(sentBody.total_amount).toBe('105.00');
        expect(sentBody.notification_url).toBeUndefined();
        expect(sentBody.items).toEqual([
          {
            external_code: '31',
            title: 'Bíblia de Estudo',
            description: 'Edição completa com notas pastorais',
            category_id: 'livros_catolicos',
            quantity: 2,
            unit_price: '45.00',
            picture_url: 'https://cdn.caminhar.org/biblia-capa.webp',
          },
          {
            external_code: 'shipping-701',
            title: 'Frete',
            description: 'Frete fixo de entrega',
            category_id: 'shipping',
            quantity: 1,
            unit_price: '15.00',
          },
        ]);
        const itemSum = sentBody.items.reduce(
          (acc, item) => acc + item.quantity * Number(item.unit_price),
          0
        );
        expect(Number(itemSum.toFixed(2))).toBe(105);
      } finally {
        if (originalToken === undefined) delete process.env.MP_ACCESS_TOKEN;
        else process.env.MP_ACCESS_TOKEN = originalToken;
        global.fetch = originalFetch;
      }
    });

    it('REQ-MP-09: bloqueia promoção para paid em divergência de valor, moeda ≠ BRL ou external_reference (fail-closed) e aprova dentro de ±R$ 0,01 ou juros no crédito', async () => {
      const errSpy = jest.spyOn(logger, 'error').mockImplementation(() => {});
      try {
        // 1) Aprovação legítima dentro da tolerância de ±R$ 0,01 em BRL com externalReference coincidente
        query
          .mockResolvedValueOnce({
            rows: [
              {
                id: 710,
                product_id: 5,
                quantity: 1,
                unit_price: '100.00',
                shipping_cost: '0.00',
                total_amount: '100.00',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                stock_restored: false,
                mp_payment_id: 'ORD_710',
                mp_payload: JSON.stringify({
                  financial_mismatch: true,
                  needs_manual_reconciliation: true,
                  reconciliation_reason: 'financial_integrity_mismatch',
                }),
              },
            ],
          })
          .mockResolvedValueOnce({ rows: [{ id: 71001 }] })
          .mockResolvedValueOnce({
            rows: [
              {
                id: 710,
                product_id: 5,
                unit_price: '100.00',
                shipping_cost: '0.00',
                total_amount: '100.00',
                payment_method: 'pix',
                payment_status: 'approved',
                order_status: 'paid',
                stock_restored: false,
                mp_payload: JSON.stringify({
                  verified_total_amount: 100.01,
                  verified_paid_amount: 99.99,
                  verified_currency_id: 'BRL',
                  financial_mismatch: false,
                  needs_manual_reconciliation: false,
                }),
              },
            ],
          });

        const withinTolerance = await processMercadoPagoWebhookEvent({
          eventId: 'evt_ok_tol_710',
          mpPaymentId: 'ORD_710',
          externalReference: '710',
          totalAmount: 100.01,
          paidAmount: 99.99,
          currencyId: 'brl',
          paymentStatus: 'approved',
        });
        expect(withinTolerance.financialMismatch).toBeUndefined();
        expect(withinTolerance.order.payment_status).toBe('approved');
        expect(withinTolerance.order.order_status).toBe('paid');

        // 2) Cartão de crédito com juros de parcelamento (totalAmount bate, paidAmount > expected) -> permitido
        query.mockReset();
        query
          .mockResolvedValueOnce({
            rows: [
              {
                id: 711,
                product_id: 5,
                quantity: 1,
                unit_price: '100.00',
                shipping_cost: '0.00',
                total_amount: '100.00',
                payment_method: 'credit_card',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                stock_restored: false,
                mp_payment_id: 'ORD_711',
              },
            ],
          })
          .mockResolvedValueOnce({
            rows: [
              {
                id: 711,
                unit_price: '100.00',
                shipping_cost: '0.00',
                total_amount: '100.00',
                payment_method: 'credit_card',
                payment_status: 'approved',
                order_status: 'paid',
                stock_restored: false,
              },
            ],
          });
        const cardInterest = await syncOrderPaymentStatus(711, {
          mpPaymentId: 'ORD_711',
          externalReference: '711',
          totalAmount: 100,
          paidAmount: 108.5,
          currencyId: 'BRL',
          paymentStatus: 'approved',
        });
        expect(cardInterest.order_status).toBe('paid');

        // 3) Bloqueios fail-closed: valor menor, PIX com paidAmount acima, moeda != BRL, externalReference divergente e NaN
        const mismatchScenarios = [
          {
            id: 712,
            method: 'pix',
            params: { externalReference: '712', totalAmount: 90, paidAmount: 90, currencyId: 'BRL' },
            expectedReasons: ['total_amount_mismatch', 'paid_amount_below_expected'],
          },
          {
            id: 713,
            method: 'pix',
            params: { externalReference: '713', totalAmount: 100, paidAmount: 105, currencyId: 'BRL' },
            expectedReasons: ['paid_amount_mismatch'],
          },
          {
            id: 714,
            method: 'pix',
            params: { externalReference: '714', totalAmount: 100, paidAmount: 100, currencyId: 'USD' },
            expectedReasons: ['currency_mismatch'],
          },
          {
            id: 715,
            method: 'pix',
            params: { externalReference: '9999', totalAmount: 100, paidAmount: 100, currencyId: 'BRL' },
            expectedReasons: ['external_reference_mismatch'],
          },
          {
            id: 716,
            method: 'pix',
            params: { externalReference: '716', totalAmount: Number.NaN, paidAmount: 0, currencyId: 'BRL' },
            expectedReasons: ['total_amount_invalid', 'paid_amount_below_expected'],
          },
        ];

        for (const scenario of mismatchScenarios) {
          query.mockReset();
          query
            .mockResolvedValueOnce({
              rows: [
                {
                  id: scenario.id,
                  product_id: 5,
                  quantity: 1,
                  unit_price: '100.00',
                  shipping_cost: '0.00',
                  total_amount: '100.00',
                  payment_method: scenario.method,
                  payment_status: 'pending',
                  order_status: 'awaiting_payment',
                  stock_restored: false,
                  mp_payment_id: `ORD_${scenario.id}`,
                },
              ],
            })
            .mockResolvedValueOnce({ rows: [{ id: 1 }] })
            .mockResolvedValueOnce({
              rows: [
                {
                  id: scenario.id,
                  unit_price: '100.00',
                  shipping_cost: '0.00',
                  total_amount: '100.00',
                  payment_method: scenario.method,
                  payment_status: 'pending',
                  order_status: 'awaiting_payment',
                  stock_restored: false,
                  mp_payment_id: `ORD_${scenario.id}`,
                  mp_payload: JSON.stringify({
                    financial_mismatch: true,
                    financial_mismatch_reasons: scenario.expectedReasons,
                    needs_manual_reconciliation: true,
                  }),
                },
              ],
            });

          const res = await processMercadoPagoWebhookEvent({
            eventId: `evt_mismatch_${scenario.id}`,
            mpPaymentId: `ORD_${scenario.id}`,
            paymentStatus: 'approved',
            ...scenario.params,
          });
          expect(res.financialMismatch).toBe(true);
          expect(res.stockChanged).toBe(false);
          expect(res.order.order_status).toBe('awaiting_payment');
          expect(res.order.payment_status).toBe('pending');
          const updateCall = query.mock.calls.find(([sql]) => /UPDATE orders/i.test(sql));
          expect(updateCall[0]).toMatch(/SET mp_payload = \$1/i);
          expect(updateCall[0]).not.toMatch(/order_status/i);
          const persistedPayload = JSON.parse(updateCall[1][0]);
          expect(persistedPayload.financial_mismatch).toBe(true);
          expect(persistedPayload.needs_manual_reconciliation).toBe(true);
          expect(persistedPayload.financial_mismatch_reasons).toEqual(scenario.expectedReasons);
        }

        // 4) attachOrderPaymentInfo também bloqueia aprovação síncrona com divergência financeira
        query.mockReset();
        query
          .mockResolvedValueOnce({
            rows: [
              {
                id: 717,
                product_id: 5,
                quantity: 1,
                unit_price: '100.00',
                shipping_cost: '0.00',
                total_amount: '100.00',
                payment_method: 'credit_card',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                stock_restored: false,
              },
            ],
          })
          .mockResolvedValueOnce({
            rows: [
              {
                id: 717,
                unit_price: '100.00',
                shipping_cost: '0.00',
                total_amount: '100.00',
                payment_method: 'credit_card',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                stock_restored: false,
                mp_payment_id: 'ORD_717',
                mp_payload: JSON.stringify({
                  financial_mismatch: true,
                  needs_manual_reconciliation: true,
                }),
              },
            ],
          });

        const blockedSyncAttach = await attachOrderPaymentInfo(717, {
          mpPaymentId: 'ORD_717',
          paymentStatus: 'approved',
          externalReference: '717',
          totalAmount: 10,
          paidAmount: 10,
          currencyId: 'BRL',
        });
        expect(blockedSyncAttach.payment_status).toBe('pending');
        expect(blockedSyncAttach.order_status).toBe('awaiting_payment');
        expect(blockedSyncAttach.payment_payload.financial_mismatch).toBe(true);

        // 5) expireAbandonedOrders não conta divergência financeira em reconciledToPaidCount
        query.mockReset();
        query
          .mockResolvedValueOnce({
            rows: [
              {
                id: 718,
                product_id: 5,
                quantity: 1,
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                stock_restored: false,
                mp_payment_id: 'ORD_718',
                mp_payload: JSON.stringify({ date_of_expiration: '2026-01-01T00:00:00Z' }),
                created_at: '2026-01-01T00:00:00Z',
              },
            ],
          })
          .mockResolvedValueOnce({
            rows: [
              {
                id: 718,
                product_id: 5,
                quantity: 1,
                unit_price: '100.00',
                shipping_cost: '0.00',
                total_amount: '100.00',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                stock_restored: false,
                mp_payment_id: 'ORD_718',
              },
            ],
          })
          .mockResolvedValueOnce({
            rows: [
              {
                id: 718,
                unit_price: '100.00',
                shipping_cost: '0.00',
                total_amount: '100.00',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                stock_restored: false,
                mp_payment_id: 'ORD_718',
                mp_payload: JSON.stringify({
                  financial_mismatch: true,
                  needs_manual_reconciliation: true,
                }),
              },
            ],
          });

        const expSummary = await expireAbandonedOrders({
          now: new Date('2026-12-26T12:00:00Z'),
          reconcilePayment: async () => ({
            paymentStatus: 'approved',
            externalReference: '718',
            totalAmount: 50,
            paidAmount: 50,
            currencyId: 'BRL',
          }),
        });
        expect(expSummary.reconciledToPaidCount).toBe(0);
        expect(expSummary.errorCount).toBe(1);
        expect(expSummary.errors).toEqual([
          expect.objectContaining({
            orderId: 718,
            stage: 'financial_mismatch',
          }),
        ]);
        expect(errSpy).toHaveBeenCalled();
      } finally {
        errSpy.mockRestore();
      }
    });
  });
});
