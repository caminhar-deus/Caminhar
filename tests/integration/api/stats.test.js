import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import handler from '../../../pages/api/admin/stats';

// Mock das dependências
jest.mock('../../../lib/infra/db', () => ({
  query: jest.fn(),
}));
jest.mock('../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn().mockResolvedValue(false),
  invalidateCache: jest.fn(),
}));
jest.mock('../../../lib/auth/auth', () => {
  const getAuthToken = jest.fn();
  const verifyToken = jest.fn();
  return {
    getAuthToken,
    verifyToken,
    withAuth: jest.fn((handler) => async (req, res) => {
      const token = getAuthToken(req);
      if (!token) {
        return res.status(401).json({ error: 'Não autenticado' });
      }
      const decoded = verifyToken(token);
      if (!decoded) {
        return res.status(401).json({ error: 'Token inválido' });
      }
      req.user = decoded;
      return handler(req, res);
    }),
  };
});

import { query } from '../../../lib/infra/db';
import { getAuthToken, verifyToken } from '../../../lib/auth/auth';
import { checkRateLimit } from '../../../lib/cache/cache.js';

describe('API de Estatísticas (/api/admin/stats)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    checkRateLimit.mockResolvedValue(false);
  });

  it('deve retornar 429 quando exceder rate limit no GET via createAdminHandler', async () => {
    getAuthToken.mockReturnValue('valid-token');
    verifyToken.mockReturnValue({ userId: 1, role: 'admin' });
    checkRateLimit.mockResolvedValueOnce(true);

    const { req, res } = createMocks({ method: 'GET', socket: { remoteAddress: '203.0.113.5' } });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(429);
    expect(checkRateLimit).toHaveBeenCalledWith('203.0.113.5', 'api:admin:stats', 30, 60000);
    // Apenas a checagem de RBAC roda no passo 4 antes do rate limit (passo 5); o handler de contagens não executa
    expect(query).not.toHaveBeenCalledWith(expect.stringContaining('FROM posts'), expect.anything());
    expect(query).not.toHaveBeenCalledWith(expect.stringContaining('FROM posts'));
  });

  it('deve retornar 401 se o usuário não estiver autenticado', async () => {
    // Simula uma requisição sem token válido
    getAuthToken.mockReturnValue(null);

    const { req, res } = createMocks({
      method: 'GET',
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(401);
    expect(res._getJSONData()).toEqual({ error: 'Não autenticado' });
    expect(query).not.toHaveBeenCalled(); // Garante que nenhuma query foi feita
  });

  it('deve retornar 403 se o usuário não for admin e não tiver permissão', async () => {
    // O catch do adminCrudHandler também devolve 403 quando a query de roles
    // FALHA (fail-closed) — por isso este teste vem em par com o "allow"
    // logo abaixo: só o par prova que a negação aqui é por FALTA DE PERMISSÃO
    // e não por mock de banco no caminho errado.
    getAuthToken.mockReturnValue('valid-token');
    verifyToken.mockReturnValue({ userId: 2, username: 'editor', role: 'comum' });
    query.mockResolvedValueOnce({ rows: [{ permissions: ['Dashboard'] }] });

    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(403);
    const body = res._getJSONData();
    expect(body.error).toContain('Acesso negado');
    expect(body.message).toContain('Requer permissão');
  });

  it('não deve retornar 403 se o usuário não-admin tiver a permissão exigida', async () => {
    // Companheiro do teste acima: mesmo cargo 'comum', mas COM 'Visão Geral'.
    // Se o mock do banco estiver errado (query falhando/undefined), o fail-closed
    // devolveria 403 aqui e o teste quebraria — é isso que o par garante.
    getAuthToken.mockReturnValue('valid-token');
    verifyToken.mockReturnValue({ userId: 2, username: 'editor', role: 'comum' });

    // A query de roles é a PRIMEIRA do request; as demais são as contagens do
    // endpoint — por isso o mock ramifica por SQL em vez de devolver tudo igual.
    query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT permissions FROM roles')) {
        return { rows: [{ permissions: ['Visão Geral'] }] };
      }
      return { rows: [{ count: '4' }] };
    });

    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    const stats = res._getJSONData();
    expect(stats.posts).toBe(4);
    expect(stats.usersToday).toBe(4);
    expect(stats.dicas).toBe(4);
  });

  it('deve retornar as contagens corretas de usuários logados e outras estatísticas', async () => {
    // Simula um usuário autenticado
    getAuthToken.mockReturnValue('valid-token');
    verifyToken.mockReturnValue({ userId: 1, role: 'admin' });

    // Mock da função query para retornar valores específicos para cada contagem consolidada
    query.mockImplementation(async (sql) => {
      if (sql.includes('FROM users')) {
        return { rows: [{ total: '10', today: '5', month: '22', year: '150' }] };
      }
      if (sql.includes('SELECT COUNT(*)')) {
        return { rows: [{ total: '10', count: '10' }] };
      }
      return { rows: [] };
    });

    const { req, res } = createMocks({
      method: 'GET',
    });

    await handler(req, res);

    // Verifica o status da resposta
    expect(res._getStatusCode()).toBe(200);

    // Verifica consolidação: 1 query de RBAC (roles) + 7 queries consolidadas (1 por tabela)
    expect(query).toHaveBeenCalledTimes(8);

    const stats = res._getJSONData();

    // Asserções cruciais para as contagens de usuários
    expect(stats.usersToday).toBe(5);
    expect(stats.usersMonth).toBe(22);
    expect(stats.usersYear).toBe(150);

    // Asserção para uma outra estatística para garantir que o resto funciona
    expect(stats.posts).toBe(10);
  });

  it('deve retornar 0 se as contagens de usuários não retornarem resultados', async () => {
    getAuthToken.mockReturnValue('valid-token');
    verifyToken.mockReturnValue({ userId: 1, role: 'admin' });

    // Mock da query para retornar um resultado vazio ou nulo
    query.mockResolvedValue({ rows: [] });

    const { req, res } = createMocks({
      method: 'GET',
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    const stats = res._getJSONData();

    // Garante que o fallback para 0 funciona corretamente
    expect(stats.usersToday).toBe(0);
    expect(stats.usersMonth).toBe(0);
    expect(stats.usersYear).toBe(0);
    expect(stats.sales).toBe(0);
    expect(stats.internalProducts).toBe(0);
  });

  it('deve retornar contagens detalhadas de Gestão de Vendas e Produtos Internos separadas de Produtos externos', async () => {
    getAuthToken.mockReturnValue('valid-token');
    verifyToken.mockReturnValue({ userId: 1, role: 'admin' });

    query.mockImplementation(async (sql) => {
      if (sql.includes('FROM products')) {
        return {
          rows: [{
            external_total: '11',
            external_published: '9',
            external_draft: '2',
            internal_total: '7',
            internal_published: '5',
            internal_draft: '2',
          }],
        };
      }
      if (sql.includes('FROM orders')) {
        return {
          rows: [{
            total: '15',
            payment_pix: '4',
            payment_credit_card: '6',
            payment_debit_card: '2',
            payment_ticket: '3',
            order_awaiting_payment: '4',
            order_paid: '3',
            order_preparing: '2',
            order_shipped: '1',
            order_delivered: '2',
            order_cancelled: '3',
          }],
        };
      }
      return { rows: [{ count: '1' }] };
    });

    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    const stats = res._getJSONData();

    expect(stats.products).toBe(11);
    expect(stats.productsPublished).toBe(9);
    expect(stats.productsDraft).toBe(2);

    expect(stats.internalProducts).toBe(7);
    expect(stats.internalProductsPublished).toBe(5);
    expect(stats.internalProductsDraft).toBe(2);

    expect(stats.sales).toBe(15);
    expect(stats.salesPaymentPix).toBe(4);
    expect(stats.salesPaymentCreditCard).toBe(6);
    expect(stats.salesPaymentDebitCard).toBe(2);
    expect(stats.salesPaymentTicket).toBe(3);
    expect(stats.salesOrderAwaitingPayment).toBe(4);
    expect(stats.salesOrderPaid).toBe(3);
    expect(stats.salesOrderPreparing).toBe(2);
    expect(stats.salesOrderShipped).toBe(1);
    expect(stats.salesOrderDelivered).toBe(2);
    expect(stats.salesOrderCancelled).toBe(3);

    const ordersQueryCall = query.mock.calls.find(([sql]) => String(sql).includes('FROM orders'));
    expect(ordersQueryCall?.[0]).toContain("payment_method IN ('ticket', 'boleto', 'bolbradesco')");
  });
});