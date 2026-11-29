import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';

jest.mock('../../../lib/auth/auth.js', () => ({
  withAuth: jest.fn((handler) => async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Não autenticado' });
    }
    return handler(req, res);
  }),
}));

jest.mock('../../../lib/infra/db.js', () => require('../../mocks/db-module').mockDb());
jest.mock('../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn().mockResolvedValue(false),
  invalidateCache: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../../lib/domain/audit.js', () => ({
  logActivity: jest.fn().mockResolvedValue(true),
}));

import handler from '../../../pages/api/cleanup-test-data.js';
import { query } from '../../../lib/infra/db.js';
import { checkRateLimit, invalidateCache } from '../../../lib/cache/cache.js';
import { logActivity } from '../../../lib/domain/audit.js';

describe('API - Cleanup Test Data (/api/cleanup-test-data)', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NODE_ENV = 'test';
    checkRateLimit.mockResolvedValue(false);
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  const getMocks = (method = 'DELETE', user = null) => {
    const { req, res } = createMocks({ method });
    if (user) req.user = user;
    return { req, res };
  };

  it('deve retornar 404 em ambiente de produção', async () => {
    process.env.NODE_ENV = 'production';
    const { req, res } = getMocks('DELETE', { username: 'admin', role: 'admin' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(404);
    expect(query).not.toHaveBeenCalled();
  });

  it('deve retornar 405 se método não for DELETE com header Allow', async () => {
    const { req, res } = getMocks('GET', { username: 'admin', role: 'admin' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(405);
    expect(res._getHeaders().allow).toEqual(['DELETE']);
  });

  it('deve retornar 403 se o usuário não for o admin ou não possuir cargo admin', async () => {
    const { req, res } = getMocks('DELETE', { username: 'user_comum', role: 'editor' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(403);

    const { req: reqNoRole, res: resNoRole } = getMocks('DELETE', { username: 'admin', role: 'editor' });
    await handler(reqNoRole, resNoRole);
    expect(resNoRole._getStatusCode()).toBe(403);
  });

  it('deve retornar 429 quando rate limit exceder', async () => {
    checkRateLimit.mockResolvedValueOnce(true);
    const { req, res } = getMocks('DELETE', { username: 'admin', role: 'admin' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(429);
    expect(query).not.toHaveBeenCalled();
  });

  it('deve executar o delete no banco, invalidar cache, auditar e retornar 200 se for admin', async () => {
    query.mockResolvedValueOnce({ rowCount: 2 });
    const { req, res } = getMocks('DELETE', { username: 'admin', role: 'admin' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(200);
    expect(invalidateCache).toHaveBeenCalledWith('posts:*');
    expect(logActivity).toHaveBeenCalledWith(
      'admin',
      'LIMPAR DADOS TESTE',
      'POST',
      null,
      expect.stringContaining('2 post(s) de teste'),
      expect.any(String)
    );
  });

  it('deve retornar 500 se o banco falhar', async () => {
    // Suprime o console.error do logger disfarado como erro esperado do caminho
    // de falha simulada, para não poluir a saída/estatística de logs em testes.
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      query.mockRejectedValueOnce(new Error('DB Failed'));
      const { req, res } = getMocks('DELETE', { username: 'admin', role: 'admin' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(500);
      // Garante que somente o erro esperado foi logado (não mascara outros).
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('DB Failed'));
    } finally {
      errorSpy.mockRestore();
    }
  });
});