import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import handler from '../../../../pages/api/admin/cache.js';
import { clearAllCache } from '../../../../lib/cache/cache.js';
import { suppressConsoleError } from '../../../helpers/console.js';

jest.mock('../../../../lib/auth/auth.js', () => {
  const mockModule = {
    getAuthToken: jest.fn(),
    verifyToken: jest.fn(),
    withAuth: jest.fn((handler) => async (req, res) => {
      const token = mockModule.getAuthToken();
      if (!token) {
        return res.status(401).json({ message: 'Não autenticado' });
      }
      const user = mockModule.verifyToken(token);
      if (!user) {
        return res.status(401).json({ message: 'Token inválido' });
      }
      req.user = user;
      return handler(req, res);
    }),
  };
  return mockModule;
});

jest.mock('../../../../lib/cache/cache.js', () => ({
  clearAllCache: jest.fn(),
  getCacheMetrics: jest.fn().mockReturnValue({
    redisHits: 0,
    redisMisses: 0,
    redisErrors: 0,
    fallbackActivations: 0,
    lastFallbackTime: null,
    localMapSize: 0,
    redisConnected: true
  }),
  checkRateLimit: jest.fn().mockResolvedValue(false),
}));

import { getAuthToken, verifyToken } from '../../../../lib/auth/auth.js';

describe('API Admin - Cache (/api/admin/cache)', () => {
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = suppressConsoleError();
    jest.clearAllMocks();
  });
  afterEach(() => { consoleErrorSpy?.mockRestore(); });

  it('deve retornar 401 sem token para método GET', async () => {
    getAuthToken.mockReturnValueOnce(null);
    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(401);
  });

  it('deve retornar 200 com métricas para método GET autenticado', async () => {
    getAuthToken.mockReturnValueOnce('token');
    verifyToken.mockReturnValueOnce({ role: 'admin' });
    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(200);
  });

  it('deve retornar 405 para método PUT autenticado', async () => {
    getAuthToken.mockReturnValueOnce('token');
    verifyToken.mockReturnValueOnce({ role: 'admin' });
    const { req, res } = createMocks({ method: 'PUT' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(405);
  });

  it('deve retornar 403 se o usuário não for admin', async () => {
    getAuthToken.mockReturnValueOnce('token');
    verifyToken.mockReturnValueOnce({ role: 'user' });
    const { req, res } = createMocks({ method: 'POST' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(403);
  });

  it('deve limpar o cache com POST ou DELETE e retornar 200', async () => {
    getAuthToken.mockReturnValue('token');
    verifyToken.mockReturnValue({ role: 'admin' });
    clearAllCache.mockResolvedValueOnce({ success: true });
    const { req, res } = createMocks({ method: 'POST' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(200);
    expect(clearAllCache).toHaveBeenCalledWith({ confirm: true });
  });

  it('deve retornar 503 sem vazar erro interno se clearAllCache retornar success: false', async () => {
    getAuthToken.mockReturnValue('token');
    verifyToken.mockReturnValue({ role: 'admin' });
    clearAllCache.mockResolvedValueOnce({ success: false, error: 'FLUSHDB blocked' });
    const { req, res } = createMocks({ method: 'POST' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(503);
    const body = res._getJSONData();
    expect(body.success).toBe(false);
    expect(JSON.stringify(body)).not.toContain('FLUSHDB blocked');
  });

  it('deve retornar 500 se o clearAllCache lançar erro', async () => {
    getAuthToken.mockReturnValue('token');
    verifyToken.mockReturnValue({ role: 'admin' });
    clearAllCache.mockRejectedValueOnce(new Error('Redis Error'));
    const { req, res } = createMocks({ method: 'POST' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(500);
  });
});
