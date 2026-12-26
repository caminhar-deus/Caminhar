import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import { filterConsoleError } from '../../../helpers/index.js';

// Mocks do banco
jest.mock('../../../../lib/infra/db.js', () => require('../../../mocks/db-module').mockDb());

// Mocks de auditoria e domínio de pedidos
jest.mock('../../../../lib/domain/audit.js', () => ({
  logActivity: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn().mockResolvedValue(false),
  invalidateCache: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../../../lib/domain/orders.js', () => ({
  claimOrderForRefund: jest.fn(),
  expireAbandonedOrders: jest.fn(),
  getAdminOrders: jest.fn(),
  releaseOrderRefundClaim: jest.fn().mockResolvedValue({}),
  updateAdminOrder: jest.fn(),
}));

jest.mock('../../../../lib/maintenance/expire-orders.js', () => ({
  runExpireAbandonedOrders: jest.fn(),
}));

jest.mock('../../../../lib/payment/mercadopago.js', () => ({
  fetchMercadoPagoPaymentDetails: jest.fn(),
  cancelMercadoPagoOrder: jest.fn(),
  refundMercadoPagoOrder: jest.fn(),
}));

jest.mock('../../../../lib/payment/reconcile-orders.js', () => ({
  reconcilePendingOrders: jest.fn(async (orders) => ({ orders, syncedCount: 0 })),
}));

// Mocks de autenticação
jest.mock('../../../../lib/auth/auth.js', () => {
  const mockAuth = {
    getAuthToken: jest.fn(),
    verifyToken: jest.fn(),
    withAuth: jest.fn((handler) => async (req, res) => {
      const token = mockAuth.getAuthToken(req);
      if (!token) {
        return res.status(401).json({ error: 'Não autenticado', message: 'Não autenticado' });
      }
      const user = mockAuth.verifyToken(token);
      if (!user) {
        return res.status(401).json({ error: 'Não autenticado', message: 'Token inválido ou expirado' });
      }
      req.user = user;
      return handler(req, res);
    }),
  };
  return mockAuth;
});

import handler from '../../../../pages/api/admin/orders.js';
import { query } from '../../../../lib/infra/db.js';
import { checkRateLimit, invalidateCache } from '../../../../lib/cache/cache.js';
import { getAuthToken, verifyToken } from '../../../../lib/auth/auth.js';
import {
  claimOrderForRefund,
  getAdminOrders,
  releaseOrderRefundClaim,
  updateAdminOrder,
} from '../../../../lib/domain/orders.js';
import { runExpireAbandonedOrders } from '../../../../lib/maintenance/expire-orders.js';
import { refundMercadoPagoOrder } from '../../../../lib/payment/mercadopago.js';
import { reconcilePendingOrders } from '../../../../lib/payment/reconcile-orders.js';
import { logActivity } from '../../../../lib/domain/audit.js';

describe('API Admin - Gestão de Vendas / Pedidos (/api/admin/orders)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    reconcilePendingOrders.mockImplementation(async (orders) => ({ orders, syncedCount: 0 }));

    getAuthToken.mockReturnValue('valid-admin-token');
    verifyToken.mockReturnValue({ userId: 1, username: 'admin_user', role: 'admin' });

    query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT permissions FROM roles')) {
        return { rows: [{ permissions: ['Gestão de Vendas'] }] };
      }
      return { rows: [] };
    });
  });

  describe('Autenticação e Permissões', () => {
    it('deve retornar 401 se não houver token ou token for inválido', async () => {
      getAuthToken.mockReturnValue(null);
      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(401);

      getAuthToken.mockReturnValue('invalid-token');
      verifyToken.mockReturnValue(null);
      const { req: req2, res: res2 } = createMocks({ method: 'GET' });
      await handler(req2, res2);
      expect(res2._getStatusCode()).toBe(401);
    });

    it('deve retornar 403 se o usuário não for admin e não tiver permissão Gestão de Vendas', async () => {
      verifyToken.mockReturnValue({ userId: 2, username: 'operador', role: 'operador' });
      query.mockImplementationOnce(async () => ({ rows: [{ permissions: ['Posts/Artigos'] }] }));

      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(403);
    });

    it('deve retornar 403 se a verificação de permissão falhar com erro no banco', async () => {
      verifyToken.mockReturnValue({ userId: 2, username: 'operador', role: 'operador' });
      query.mockRejectedValueOnce(new Error('DB Permission Error'));

      const errSpy = filterConsoleError(['Falha ao verificar permissões no handler Order']);
      try {
        const { req, res } = createMocks({ method: 'GET' });
        await handler(req, res);
        expect(res._getStatusCode()).toBe(403);
        expect(errSpy).toHaveBeenCalled();
      } finally {
        errSpy.mockRestore();
      }
    });

    it('deve permitir acesso para operador com permissão Gestão de Vendas', async () => {
      verifyToken.mockReturnValue({ userId: 2, username: 'operador', role: 'operador' });
      query.mockImplementationOnce(async () => ({ rows: [{ permissions: ['Gestão de Vendas'] }] }));

      getAdminOrders.mockResolvedValueOnce({
        data: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
      });

      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
    });
  });

  describe('Rate Limiting', () => {
    it('deve retornar 429 quando limite de taxa for atingido em mutação (PUT)', async () => {
      checkRateLimit.mockResolvedValueOnce(true);

      const { req, res } = createMocks({
        method: 'PUT',
        body: { id: 10, order_status: 'paid' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(429);
    });

    it('deve retornar 429 quando limite de taxa for atingido na listagem (GET)', async () => {
      checkRateLimit.mockResolvedValueOnce(true);

      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(429);
      expect(getAdminOrders).not.toHaveBeenCalled();
    });
  });

  describe('GET - Listagem de pedidos', () => {
    it('deve retornar a lista de pedidos e dados de paginação com sucesso', async () => {
      const mockResult = {
        data: [
          {
            id: 10,
            product_name: 'Bíblia Sagrada',
            total_amount: 150,
            order_status: 'paid',
            customer_name: 'José Silva',
          },
        ],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      };
      getAdminOrders.mockResolvedValueOnce(mockResult);

      const { req, res } = createMocks({
        method: 'GET',
        query: {
          page: '1',
          limit: '10',
          search: 'Bíblia',
          paymentStatus: 'approved',
          orderStatus: 'preparing',
          paymentMethod: 'pix',
        },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      const data = JSON.parse(res._getData());
      expect(data.data).toHaveLength(1);
      expect(data.pagination.total).toBe(1);
      expect(getAdminOrders).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          search: 'Bíblia',
          paymentStatus: 'approved',
          orderStatus: 'preparing',
          paymentMethod: 'pix',
        })
      );
    });

    it('deve aceitar paymentMethod=boleto no GET sem rejeitar como enum inválido', async () => {
      getAdminOrders.mockResolvedValueOnce({
        data: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { paymentMethod: 'boleto' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(getAdminOrders).toHaveBeenCalledWith(
        expect.objectContaining({ paymentMethod: 'boleto' })
      );
    });

    it('deve retornar 400 se search ultrapassar 200 caracteres', async () => {
      const { req, res } = createMocks({
        method: 'GET',
        query: { search: 'a'.repeat(201) },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
      expect(getAdminOrders).not.toHaveBeenCalled();
    });

    it('deve retornar 400 se os parâmetros de paginação forem inválidos', async () => {
      const { req, res } = createMocks({
        method: 'GET',
        query: { page: '-1' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('rejeita com 400 filtros em array, enums inválidos e sync fora de 0/1', async () => {
      const arrayQuery = createMocks({
        method: 'GET',
        query: { paymentStatus: ['approved', 'pending'] },
      });
      await handler(arrayQuery.req, arrayQuery.res);
      expect(arrayQuery.res._getStatusCode()).toBe(400);

      const invalidEnum = createMocks({
        method: 'GET',
        query: { paymentMethod: 'boleto_invalido' },
      });
      await handler(invalidEnum.req, invalidEnum.res);
      expect(invalidEnum.res._getStatusCode()).toBe(400);

      const invalidSync = createMocks({
        method: 'GET',
        query: { sync: 'sim' },
      });
      await handler(invalidSync.req, invalidSync.res);
      expect(invalidSync.res._getStatusCode()).toBe(400);

      expect(getAdminOrders).not.toHaveBeenCalled();
    });

    it('deve reconciliar pedidos pendentes com sync=1 e registrar auditoria quando houver atualização', async () => {
      const pendingOrder = {
        id: 20,
        product_name: 'Livro Teste',
        payment_status: 'pending',
        order_status: 'awaiting_payment',
        mp_payment_id: 'ORDTST01M7CT3ZAZKHHJXSER0A1GCTAR',
      };
      const syncedOrder = {
        ...pendingOrder,
        payment_status: 'approved',
        order_status: 'paid',
      };
      getAdminOrders.mockResolvedValueOnce({
        data: [pendingOrder],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
      reconcilePendingOrders.mockResolvedValueOnce({
        orders: [syncedOrder],
        syncedCount: 1,
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { sync: '1' },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(reconcilePendingOrders).toHaveBeenCalledWith([pendingOrder], { force: true });
      const data = JSON.parse(res._getData());
      expect(data.syncedCount).toBe(1);
      expect(data.data[0].payment_status).toBe('approved');
      expect(logActivity).toHaveBeenCalledWith(
        'admin_user',
        'SINCRONIZAR PEDIDOS MP',
        'ORDER',
        null,
        expect.stringContaining('1 pedido(s)'),
        expect.any(String)
      );
    });

    it('deve pular reconciliação automática quando sync=0', async () => {
      getAdminOrders.mockResolvedValueOnce({
        data: [{ id: 20, payment_status: 'pending' }],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { sync: '0' },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(reconcilePendingOrders).not.toHaveBeenCalled();
    });
  });

  describe('PUT - Atualização de pedido', () => {
    it('deve atualizar order_status e tracking_code com sucesso e registrar auditoria', async () => {
      const updatedOrder = {
        id: 10,
        order_status: 'shipped',
        tracking_code: 'BR123456789BR',
      };
      updateAdminOrder.mockResolvedValueOnce(updatedOrder);

      const { req, res } = createMocks({
        method: 'PUT',
        body: {
          id: 10,
          order_status: 'shipped',
          tracking_code: 'BR123456789BR',
        },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      const data = JSON.parse(res._getData());
      expect(data.order_status).toBe('shipped');
      expect(updateAdminOrder).toHaveBeenCalledWith(10, {
        orderStatus: 'shipped',
        trackingCode: 'BR123456789BR',
      });
      expect(logActivity).toHaveBeenCalledWith(
        'admin_user',
        'ATUALIZAR PEDIDO',
        'ORDER',
        10,
        expect.any(String),
        expect.any(String)
      );
    });

    it('deve retornar 404 se o pedido a atualizar não for encontrado', async () => {
      updateAdminOrder.mockResolvedValueOnce(null);

      const { req, res } = createMocks({
        method: 'PUT',
        body: { id: 999, order_status: 'delivered' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(404);
    });

    it('deve retornar 400 se o corpo da requisição for inválido', async () => {
      const { req, res } = createMocks({
        method: 'PUT',
        body: { id: 'nao-numero', order_status: 'status_inexistente' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('rejeita IDs truncados/decimais, corpo em array e id via parseInt permissivo', async () => {
      const truncated = createMocks({
        method: 'PUT',
        body: { id: '12abc', order_status: 'delivered' },
      });
      await handler(truncated.req, truncated.res);
      expect(truncated.res._getStatusCode()).toBe(400);

      const decimal = createMocks({
        method: 'PUT',
        body: { id: '12.9', order_status: 'delivered' },
      });
      await handler(decimal.req, decimal.res);
      expect(decimal.res._getStatusCode()).toBe(400);

      const arrayBody = createMocks({
        method: 'PUT',
        body: [{ id: 12, order_status: 'delivered' }],
      });
      await handler(arrayBody.req, arrayBody.res);
      expect(arrayBody.res._getStatusCode()).toBe(400);

      expect(updateAdminOrder).not.toHaveBeenCalled();
    });

    it('deve retornar 409 se tentar reabrir pedido cancelado e invalidar products:* ao cancelar pedido', async () => {
      updateAdminOrder.mockRejectedValueOnce(new Error('ORDER_CANCELLED_CANNOT_REOPEN'));
      const { req: reqReopen, res: resReopen } = createMocks({
        method: 'PUT',
        body: { id: 10, order_status: 'paid' },
      });
      await handler(reqReopen, resReopen);
      expect(resReopen._getStatusCode()).toBe(409);

      updateAdminOrder.mockResolvedValueOnce({
        id: 11,
        order_status: 'cancelled',
        stock_restored: true,
        tracking_code: null,
      });
      const { req: reqCancel, res: resCancel } = createMocks({
        method: 'PUT',
        body: { id: 11, order_status: 'cancelled' },
      });
      await handler(reqCancel, resCancel);
      expect(resCancel._getStatusCode()).toBe(200);
      expect(invalidateCache).toHaveBeenCalledWith('products:*');
    });

    it('deve processar estorno via Mercado Pago quando refund_payment=true e validar pré-condições', async () => {
      // 404 se pedido não existe
      claimOrderForRefund.mockResolvedValueOnce({ ok: false, reason: 'NOT_FOUND', order: null });
      const { req: req404, res: res404 } = createMocks({
        method: 'PUT',
        body: { id: 999, order_status: 'cancelled', refund_payment: true },
      });
      await handler(req404, res404);
      expect(res404._getStatusCode()).toBe(404);

      // 409 se já estornado
      claimOrderForRefund.mockResolvedValueOnce({
        ok: false,
        reason: 'ALREADY_REFUNDED',
        order: { id: 21, payment_status: 'refunded', mp_payment_id: 'ORD21' },
      });
      const { req: req409, res: res409 } = createMocks({
        method: 'PUT',
        body: { id: 21, order_status: 'cancelled', refund_payment: true },
      });
      await handler(req409, res409);
      expect(res409._getStatusCode()).toBe(409);

      // 409 se outro estorno já estiver em andamento (lock atômico)
      claimOrderForRefund.mockResolvedValueOnce({
        ok: false,
        reason: 'REFUND_IN_PROGRESS',
        order: { id: 210, payment_status: 'approved', mp_payment_id: 'ORD210' },
      });
      const { req: reqInProg, res: resInProg } = createMocks({
        method: 'PUT',
        body: { id: 210, order_status: 'cancelled', refund_payment: true },
      });
      await handler(reqInProg, resInProg);
      expect(resInProg._getStatusCode()).toBe(409);
      expect(refundMercadoPagoOrder).not.toHaveBeenCalled();

      // 400 se pagamento não aprovado ou sem mp_payment_id
      claimOrderForRefund.mockResolvedValueOnce({
        ok: false,
        reason: 'NOT_APPROVED',
        order: { id: 22, payment_status: 'pending', mp_payment_id: 'ORD22' },
      });
      const { req: reqPending, res: resPending } = createMocks({
        method: 'PUT',
        body: { id: 22, order_status: 'cancelled', refund_payment: true },
      });
      await handler(reqPending, resPending);
      expect(resPending._getStatusCode()).toBe(400);

      claimOrderForRefund.mockResolvedValueOnce({
        ok: false,
        reason: 'MISSING_MP_PAYMENT_ID',
        order: { id: 23, payment_status: 'approved', mp_payment_id: '' },
      });
      const { req: reqNoMpId, res: resNoMpId } = createMocks({
        method: 'PUT',
        body: { id: 23, order_status: 'cancelled', refund_payment: true },
      });
      await handler(reqNoMpId, resNoMpId);
      expect(resNoMpId._getStatusCode()).toBe(400);

      // Falha do gateway MP (422) libera o claim e não altera pedido nem registra auditoria de sucesso
      claimOrderForRefund.mockResolvedValueOnce({
        ok: true,
        reason: null,
        order: { id: 24, payment_status: 'approved', mp_payment_id: 'ORD24' },
      });
      const gatewayErr = new Error('MP_REFUND_REJECTED');
      gatewayErr.status = 422;
      gatewayErr.userMessage = 'O Mercado Pago recusou o estorno.';
      refundMercadoPagoOrder.mockRejectedValueOnce(gatewayErr);

      const errSpy = filterConsoleError(['Falha ao estornar pedido #24 no Mercado Pago']);
      try {
        const { req: reqFail, res: resFail } = createMocks({
          method: 'PUT',
          body: { id: 24, order_status: 'cancelled', refund_payment: true },
        });
        await handler(reqFail, resFail);
        expect(resFail._getStatusCode()).toBe(422);
        expect(releaseOrderRefundClaim).toHaveBeenCalledWith(24, { errorMessage: 'MP_REFUND_REJECTED' });
        expect(updateAdminOrder).not.toHaveBeenCalled();
      } finally {
        errSpy.mockRestore();
      }

      // Status inesperado do gateway (ex.: 401) não vira 401 no painel: resposta 502 + release claim
      claimOrderForRefund.mockResolvedValueOnce({
        ok: true,
        reason: null,
        order: { id: 26, payment_status: 'approved', mp_payment_id: 'ORD26' },
      });
      const rogueErr = new Error('MP_REFUND_UNAUTHORIZED');
      rogueErr.status = 401;
      rogueErr.userMessage = 'Falha ao estornar.';
      refundMercadoPagoOrder.mockRejectedValueOnce(rogueErr);

      const rogueSpy = filterConsoleError(['Falha ao estornar pedido #26 no Mercado Pago']);
      try {
        const { req: reqRogue, res: resRogue } = createMocks({
          method: 'PUT',
          body: { id: 26, order_status: 'cancelled', refund_payment: true },
        });
        await handler(reqRogue, resRogue);
        expect(resRogue._getStatusCode()).toBe(502);
        expect(resRogue._getJSONData().error).toBe('Bad Gateway');
        expect(releaseOrderRefundClaim).toHaveBeenCalledWith(26, {
          errorMessage: 'MP_REFUND_UNAUTHORIZED',
        });
        expect(updateAdminOrder).not.toHaveBeenCalled();
      } finally {
        rogueSpy.mockRestore();
      }

      // Status 429 do gateway propaga Retry-After e libera claim
      claimOrderForRefund.mockResolvedValueOnce({
        ok: true,
        reason: null,
        order: { id: 27, payment_status: 'approved', mp_payment_id: 'ORD27' },
      });
      const rlErr = new Error('MP_REFUND_RATE_LIMITED');
      rlErr.status = 429;
      rlErr.retryAfterSeconds = 12;
      refundMercadoPagoOrder.mockRejectedValueOnce(rlErr);
      const rlSpy = filterConsoleError(['Falha ao estornar pedido #27 no Mercado Pago']);
      try {
        const { req: reqRl, res: resRl } = createMocks({
          method: 'PUT',
          body: { id: 27, order_status: 'cancelled', refund_payment: true },
        });
        await handler(reqRl, resRl);
        expect(resRl._getStatusCode()).toBe(429);
        expect(resRl._getHeaders()['retry-after']).toBe('12');
        expect(releaseOrderRefundClaim).toHaveBeenCalledWith(27, {
          errorMessage: 'MP_REFUND_RATE_LIMITED',
        });
      } finally {
        rlSpy.mockRestore();
      }

      // Estorno com sucesso
      claimOrderForRefund.mockResolvedValueOnce({
        ok: true,
        reason: null,
        order: { id: 25, payment_status: 'approved', mp_payment_id: 'ORD25' },
      });
      refundMercadoPagoOrder.mockResolvedValueOnce({
        mpOrderId: 'ORD25',
        mpTransactionId: 'PAY25',
        paymentStatus: 'refunded',
        mpOrderStatus: 'refunded',
        statusDetail: 'refunded',
        refundMode: 'live',
        refundedAt: '2026-11-26T18:00:00Z',
      });
      updateAdminOrder.mockResolvedValueOnce({
        id: 25,
        order_status: 'cancelled',
        payment_status: 'refunded',
        stock_restored: true,
      });

      const { req: reqOk, res: resOk } = createMocks({
        method: 'PUT',
        body: { id: 25, order_status: 'cancelled', tracking_code: '', refund_payment: true },
      });
      await handler(reqOk, resOk);

      expect(resOk._getStatusCode()).toBe(200);
      expect(refundMercadoPagoOrder).toHaveBeenCalledWith('ORD25', { orderId: 25 });
      expect(updateAdminOrder).toHaveBeenCalledWith(25, {
        orderStatus: 'cancelled',
        trackingCode: '',
        refundResult: expect.objectContaining({
          refundMode: 'live',
          refundedBy: 'admin_user',
        }),
      });
      expect(invalidateCache).toHaveBeenCalledWith('products:*');
      expect(logActivity).toHaveBeenCalledWith(
        'admin_user',
        'ESTORNAR E CANCELAR PEDIDO',
        'ORDER',
        25,
        expect.stringContaining('ORD25'),
        expect.any(String)
      );
    });

    it('deve executar action=expire_abandoned com auditoria fiel e suportar dry_run', async () => {
      runExpireAbandonedOrders.mockResolvedValueOnce({
        dryRun: false,
        checkedCount: 3,
        expiredCount: 2,
        reconciledToPaidCount: 1,
        reconciledTerminalCount: 0,
        keptPendingCount: 0,
        skippedCount: 0,
        errorCount: 0,
        expiredOrderIds: [1, 2],
        reconciledOrderIds: [3],
        errors: [],
      });

      const { req, res } = createMocks({
        method: 'PUT',
        body: { action: 'expire_abandoned' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(runExpireAbandonedOrders).toHaveBeenCalledWith({ dryRun: false });
      expect(invalidateCache).not.toHaveBeenCalled();
      expect(logActivity).toHaveBeenCalledWith(
        'admin_user',
        'EXPIRAR PEDIDOS ABANDONADOS',
        'ORDER',
        null,
        'Expirados: 2; Reconciliados para pago: 1; Status terminais do MP: 0; Mantidos em análise: 0; Falhas: 0',
        expect.any(String)
      );

      jest.clearAllMocks();
      runExpireAbandonedOrders.mockResolvedValueOnce({
        dryRun: true,
        checkedCount: 1,
        expiredCount: 1,
        reconciledToPaidCount: 0,
        reconciledTerminalCount: 0,
        keptPendingCount: 0,
        skippedCount: 0,
        errorCount: 0,
        expiredOrderIds: [5],
        reconciledOrderIds: [],
        errors: [],
      });
      const { req: reqDry, res: resDry } = createMocks({
        method: 'PUT',
        body: { action: 'expire_abandoned', dry_run: true },
      });
      await handler(reqDry, resDry);
      expect(resDry._getStatusCode()).toBe(200);
      expect(invalidateCache).not.toHaveBeenCalled();
      expect(logActivity).not.toHaveBeenCalled();

      const { req: reqBad, res: resBad } = createMocks({
        method: 'PUT',
        body: { action: 'expire_abandoned', limit: 9999 },
      });
      await handler(reqBad, resBad);
      expect(resBad._getStatusCode()).toBe(400);
    });

    it('registra auditoria quando expire_abandoned tem status terminal do MP ou falhas', async () => {
      runExpireAbandonedOrders.mockResolvedValueOnce({
        dryRun: false,
        checkedCount: 2,
        expiredCount: 0,
        reconciledToPaidCount: 0,
        reconciledTerminalCount: 2,
        keptPendingCount: 0,
        skippedCount: 0,
        errorCount: 0,
      });
      const { req: reqTerminal, res: resTerminal } = createMocks({
        method: 'PUT',
        body: { action: 'expire_abandoned' },
      });
      await handler(reqTerminal, resTerminal);
      expect(resTerminal._getStatusCode()).toBe(200);
      expect(logActivity).toHaveBeenCalledWith(
        'admin_user',
        'EXPIRAR PEDIDOS ABANDONADOS',
        'ORDER',
        null,
        expect.stringContaining('Status terminais do MP: 2'),
        expect.any(String)
      );

      jest.clearAllMocks();
      runExpireAbandonedOrders.mockResolvedValueOnce({
        dryRun: false,
        checkedCount: 1,
        expiredCount: 0,
        reconciledToPaidCount: 0,
        reconciledTerminalCount: 0,
        keptPendingCount: 0,
        skippedCount: 0,
        errorCount: 1,
      });
      const { req: reqErr, res: resErr } = createMocks({
        method: 'PUT',
        body: { action: 'expire_abandoned' },
      });
      await handler(reqErr, resErr);
      expect(resErr._getStatusCode()).toBe(200);
      expect(logActivity).toHaveBeenCalledWith(
        'admin_user',
        'EXPIRAR PEDIDOS ABANDONADOS',
        'ORDER',
        null,
        expect.stringContaining('Falhas: 1'),
        expect.any(String)
      );
    });

    it('não audita quando expire_abandoned é pulada por lock', async () => {
      runExpireAbandonedOrders.mockResolvedValueOnce({ skipped: true, reason: 'lock_not_acquired' });

      const { req, res } = createMocks({
        method: 'PUT',
        body: { action: 'expire_abandoned' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(res._getJSONData()).toMatchObject({
        action: 'expire_abandoned',
        skipped: true,
        reason: 'lock_not_acquired',
      });
      expect(logActivity).not.toHaveBeenCalled();
      expect(invalidateCache).not.toHaveBeenCalled();
    });

    it('cobre filtros GET inválidos, falha silenciosa de logActivity no sync=1, erros 400/409/503/404 de estorno, expire_abandoned com MP ativo e 500 inesperado', async () => {
      // GET: paymentStatus e orderStatus fora do enum -> 400
      const badPayStatus = createMocks({ method: 'GET', query: { paymentStatus: 'invalido' } });
      await handler(badPayStatus.req, badPayStatus.res);
      expect(badPayStatus.res._getStatusCode()).toBe(400);

      const badOrderStatus = createMocks({ method: 'GET', query: { orderStatus: 'invalido' } });
      await handler(badOrderStatus.req, badOrderStatus.res);
      expect(badOrderStatus.res._getStatusCode()).toBe(400);

      // GET: sync=1 com syncedCount > 0 e falha de logActivity é tolerada (retorna 200)
      getAdminOrders.mockResolvedValueOnce({
        data: [{ id: 30, payment_status: 'pending' }],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
      reconcilePendingOrders.mockResolvedValueOnce({
        orders: [{ id: 30, payment_status: 'approved' }],
        syncedCount: 1,
      });
      logActivity.mockRejectedValueOnce(new Error('audit write failed'));
      const syncAuditFail = createMocks({ method: 'GET', query: { sync: '1' } });
      await handler(syncAuditFail.req, syncAuditFail.res);
      expect(syncAuditFail.res._getStatusCode()).toBe(200);
      expect(JSON.parse(syncAuditFail.res._getData()).syncedCount).toBe(1);

      // GET: erro inesperado propagado ao createAdminHandler -> 500
      const errSpy = filterConsoleError(['Erro no handler Order', 'Falha ao estornar pedido #']);
      try {
        getAdminOrders.mockRejectedValueOnce(new Error('DB crash getAdminOrders'));
        const get500 = createMocks({ method: 'GET' });
        await handler(get500.req, get500.res);
        expect(get500.res._getStatusCode()).toBe(500);

        // PUT: estorno com status 400, 409 e 503 mapeados para Bad Request / Conflict / Service Unavailable
        for (const [status, errorName] of [
          [400, 'Bad Request'],
          [409, 'Conflict'],
          [503, 'Service Unavailable'],
        ]) {
          claimOrderForRefund.mockResolvedValueOnce({
            ok: true,
            reason: null,
            order: { id: 40, payment_status: 'approved', mp_payment_id: 'ORD40' },
          });
          const mpErr = new Error(`MP_${status}`);
          mpErr.status = status;
          refundMercadoPagoOrder.mockRejectedValueOnce(mpErr);
          const { req, res } = createMocks({
            method: 'PUT',
            body: { id: 40, order_status: 'cancelled', refund_payment: true },
          });
          await handler(req, res);
          expect(res._getStatusCode()).toBe(status);
          expect(res._getJSONData().error).toBe(errorName);
        }

        // PUT: estorno sucedido mas updateAdminOrder retorna null -> 404
        claimOrderForRefund.mockResolvedValueOnce({
          ok: true,
          reason: null,
          order: { id: 41, payment_status: 'approved', mp_payment_id: 'ORD41' },
        });
        refundMercadoPagoOrder.mockResolvedValueOnce({
          refundMode: 'live',
          mpOrderStatus: 'refunded',
          refundedAt: '2026-12-10T10:00:00Z',
        });
        updateAdminOrder.mockResolvedValueOnce(null);
        const refundNotFound = createMocks({
          method: 'PUT',
          body: { id: 41, order_status: 'cancelled', refund_payment: true },
        });
        await handler(refundNotFound.req, refundNotFound.res);
        expect(refundNotFound.res._getStatusCode()).toBe(404);

        // PUT: erro inesperado em updateAdminOrder -> 500 via createAdminHandler
        updateAdminOrder.mockRejectedValueOnce(new Error('DB crash updateAdminOrder'));
        const put500 = createMocks({
          method: 'PUT',
          body: { id: 42, order_status: 'preparing' },
        });
        await handler(put500.req, put500.res);
        expect(put500.res._getStatusCode()).toBe(500);
      } finally {
        errSpy.mockRestore();
      }

      // PUT: expire_abandoned com TTLs e limit repassa opções ao helper compartilhado
      runExpireAbandonedOrders.mockResolvedValueOnce({
        dryRun: false,
        checkedCount: 0,
        expiredCount: 0,
        reconciledToPaidCount: 0,
        reconciledTerminalCount: 0,
        keptPendingCount: 0,
        skippedCount: 0,
        errorCount: 0,
        expiredOrderIds: [],
        reconciledOrderIds: [],
        errors: [],
      });
      const expCustom = createMocks({
        method: 'PUT',
        body: {
          action: 'expire_abandoned',
          pix_max_age_minutes: 60,
          ticket_max_age_minutes: 180,
          limit: 25,
        },
      });
      await handler(expCustom.req, expCustom.res);
      expect(expCustom.res._getStatusCode()).toBe(200);
      expect(runExpireAbandonedOrders).toHaveBeenCalledWith({
        dryRun: false,
        pixMaxAgeMinutes: 60,
        ticketMaxAgeMinutes: 180,
        limit: 25,
      });
    });
  });

  describe('Métodos não permitidos', () => {
    it('deve retornar 405 para POST ou DELETE', async () => {
      const { req, res } = createMocks({ method: 'POST' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(405);

      const { req: req2, res: res2 } = createMocks({ method: 'DELETE' });
      await handler(req2, res2);
      expect(res2._getStatusCode()).toBe(405);
    });
  });
});
