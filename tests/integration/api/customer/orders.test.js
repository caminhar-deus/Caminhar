import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import { filterConsoleError } from '../../../helpers/index.js';

jest.mock('../../../../lib/auth/customer-auth.js', () => ({
  getAuthenticatedCustomer: jest.fn(),
}));

jest.mock('../../../../lib/domain/orders.js', () => ({
  getCustomerOrders: jest.fn(),
  getCustomerOrderById: jest.fn(),
}));

jest.mock('../../../../lib/payment/reconcile-orders.js', () => ({
  reconcilePendingOrders: jest.fn(async (orders) => ({ orders, syncedCount: 0 })),
}));

import handler from '../../../../pages/api/customer/orders.js';
import { getAuthenticatedCustomer } from '../../../../lib/auth/customer-auth.js';
import { getCustomerOrderById, getCustomerOrders } from '../../../../lib/domain/orders.js';
import { reconcilePendingOrders } from '../../../../lib/payment/reconcile-orders.js';

describe('API Visitante/Cliente - Meus Pedidos (/api/customer/orders)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    reconcilePendingOrders.mockImplementation(async (orders) => ({ orders, syncedCount: 0 }));
  });

  it('deve retornar 401 se visitante não estiver autenticado', async () => {
    getAuthenticatedCustomer.mockReturnValue(null);

    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(401);
  });

  it('deve retornar a lista de pedidos do visitante autenticado com sucesso', async () => {
    getAuthenticatedCustomer.mockReturnValue({ customerId: 5, email: 'joao@test.com' });
    getCustomerOrders.mockResolvedValueOnce([
      {
        id: 101,
        product_name: 'Bíblia Ilustrada',
        total_amount: 120,
        order_status: 'paid',
      },
    ]);

    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    const data = JSON.parse(res._getData());
    expect(data.orders).toHaveLength(1);
    expect(data.orders[0].id).toBe(101);
    expect(getCustomerOrders).toHaveBeenCalledWith(5);
  });

  it('deve retornar 500 em caso de falha no banco de dados', async () => {
    getAuthenticatedCustomer.mockReturnValue({ customerId: 5 });
    getCustomerOrders.mockRejectedValueOnce(new Error('DB Connection Timeout'));

    const errSpy = filterConsoleError(['Erro ao consultar compras do visitante']);
    try {
      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(500);
      expect(errSpy).toHaveBeenCalled();
    } finally {
      errSpy.mockRestore();
    }
  });

  it('deve retornar 405 para métodos diferentes de GET', async () => {
    const { req, res } = createMocks({ method: 'POST' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(405);
  });

  it('deve buscar pedido único por ?orderId=20, reconciliar status pendente e respeitar ?sync=0', async () => {
    getAuthenticatedCustomer.mockReturnValue({ customerId: 1, email: 'cliente@test.com' });
    const pendingOrder = {
      id: 20,
      product_name: 'Livro Teste',
      payment_status: 'pending',
      order_status: 'awaiting_payment',
      mp_payment_id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
    };
    const approvedOrder = {
      ...pendingOrder,
      payment_status: 'approved',
      order_status: 'paid',
    };
    getCustomerOrderById.mockResolvedValueOnce(pendingOrder);
    reconcilePendingOrders.mockResolvedValueOnce({
      orders: [approvedOrder],
      syncedCount: 1,
    });

    const { req, res } = createMocks({
      method: 'GET',
      query: { orderId: '20' },
    });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(getCustomerOrderById).toHaveBeenCalledWith(20, 1);
    expect(reconcilePendingOrders).toHaveBeenCalledWith([pendingOrder], { maxOrders: 1, force: false });
    expect(JSON.parse(res._getData())).toEqual({ order: approvedOrder });

    reconcilePendingOrders.mockClear();
    getCustomerOrderById.mockResolvedValueOnce(pendingOrder);
    reconcilePendingOrders.mockResolvedValueOnce({
      orders: [approvedOrder],
      syncedCount: 1,
    });
    const { req: reqForce, res: resForce } = createMocks({
      method: 'GET',
      query: { orderId: '20', force: '1' },
    });
    await handler(reqForce, resForce);

    expect(resForce._getStatusCode()).toBe(200);
    expect(reconcilePendingOrders).toHaveBeenCalledWith([pendingOrder], { maxOrders: 1, force: true });

    reconcilePendingOrders.mockClear();
    getCustomerOrderById.mockResolvedValueOnce(pendingOrder);
    const { req: reqNoSync, res: resNoSync } = createMocks({
      method: 'GET',
      query: { orderId: '20', sync: '0' },
    });
    await handler(reqNoSync, resNoSync);

    expect(resNoSync._getStatusCode()).toBe(200);
    expect(reconcilePendingOrders).not.toHaveBeenCalled();
  });

  it('deve manter o pedido original quando a reconciliação não devolve pedido sincronizado', async () => {
    getAuthenticatedCustomer.mockReturnValue({ customerId: 1, email: 'cliente@test.com' });
    const pendingOrder = { id: 21, payment_status: 'pending', order_status: 'awaiting_payment' };
    getCustomerOrderById.mockResolvedValueOnce(pendingOrder);
    reconcilePendingOrders.mockResolvedValueOnce({ orders: [], syncedCount: 0 });

    const { req, res } = createMocks({
      method: 'GET',
      query: { orderId: '21' },
    });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(JSON.parse(res._getData())).toEqual({ order: pendingOrder });
  });

  it('deve retornar 400 para orderId inválido e 404 para pedido inexistente/de outro cliente', async () => {
    getAuthenticatedCustomer.mockReturnValue({ customerId: 1 });

    for (const invalidOrderId of ['abc', '1e2', '0x10', ['20', '21'], '0', '-3']) {
      getCustomerOrderById.mockClear();
      const { req: badReq, res: badRes } = createMocks({
        method: 'GET',
        query: { orderId: invalidOrderId },
      });
      await handler(badReq, badRes);
      expect(badRes._getStatusCode()).toBe(400);
      expect(getCustomerOrderById).not.toHaveBeenCalled();
    }

    getCustomerOrderById.mockResolvedValueOnce(null);
    const { req: nfReq, res: nfRes } = createMocks({
      method: 'GET',
      query: { orderId: '999' },
    });
    await handler(nfReq, nfRes);
    expect(nfRes._getStatusCode()).toBe(404);
  });

  it('deve retornar 429 ao exceder o rate limit de consultas de pedidos', async () => {
    getAuthenticatedCustomer.mockReturnValue({ customerId: 5 });
    getCustomerOrders.mockResolvedValue([]);
    const clientIp = '203.0.113.150';

    for (let i = 0; i < 60; i++) {
      const { req, res } = createMocks({
        method: 'GET',
        query: { sync: '0' },
        socket: { remoteAddress: clientIp },
      });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
    }

    const { req, res } = createMocks({
      method: 'GET',
      query: { sync: '0' },
      socket: { remoteAddress: clientIp },
    });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(429);
    expect(res._getHeaders()['cache-control']).toBe('no-store, private');
  });

  it('deve definir Cache-Control no-store e capturar falha inesperada em getAuthenticatedCustomer retornando 500 seguro', async () => {
    getAuthenticatedCustomer.mockImplementationOnce(() => {
      throw new Error('DB/cookie parser crash');
    });

    const errSpy = filterConsoleError(['Erro ao consultar compras do visitante']);
    try {
      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(500);
      expect(res._getHeaders()['cache-control']).toBe('no-store, private');
      const data = JSON.parse(res._getData());
      expect(data.message).toBe('Erro ao carregar o histórico de compras.');
      expect(data.message).not.toContain('DB/cookie parser crash');
      expect(errSpy).toHaveBeenCalled();
    } finally {
      errSpy.mockRestore();
    }
  });
});
