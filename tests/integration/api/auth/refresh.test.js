import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import handler from '../../../../pages/api/auth/refresh.js';

jest.mock('../../../../lib/auth/auth', () => ({
  refreshAccessToken: jest.fn(),
  setAuthCookie: jest.fn(),
  setRefreshTokenCookie: jest.fn(),
  getRefreshTokenCookie: jest.fn(),
}));

jest.mock('../../../../lib/infra/logger', () => {
  const mockMethods = {
    debug: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    success: jest.fn(),
  };
  return { ...mockMethods, logger: { ...mockMethods } };
});

// Cache/rate limit mockados: os testes que NÃO simulam limite precisam do
// `checkRateLimit` retornando false de forma determinística.
jest.mock('../../../../lib/cache/cache.js', () => require('../../../mocks/cache').mockCacheModule());

import * as auth from '../../../../lib/auth/auth';
import { logger } from '../../../../lib/infra/logger';
import { checkRateLimit } from '../../../../lib/cache/cache.js';

describe('API Auth - Refresh (/api/auth/refresh)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    checkRateLimit.mockResolvedValue(false);
  });

  it('deve retornar 405 com header Allow para métodos diferentes de POST', async () => {
    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(405);
    expect(res.getHeader('Allow')).toEqual(['POST']);
    expect(res.getHeader('Cache-Control')).toBe('no-store, private');
  });

  it('deve retornar 429 quando o rate limit por IP for excedido', async () => {
    checkRateLimit.mockResolvedValueOnce(true);
    const { req, res } = createMocks({ method: 'POST', body: {}, socket: { remoteAddress: '203.0.113.20' } });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(429);
    expect(res._getJSONData()).toEqual({
      error: 'Too Many Requests',
      message: 'Muitas tentativas de renovação de token. Tente novamente mais tarde.',
    });
    // Mesmo padrão do login.js: chave própria, 30 req/min, IP resolvido via modelo TRUST_PROXY
    expect(checkRateLimit).toHaveBeenCalledWith('203.0.113.20', 'api:auth:refresh', 30, 60000);
    // O limite roda ANTES de qualquer leitura de refresh token
    expect(auth.getRefreshTokenCookie).not.toHaveBeenCalled();
    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
  });

  it('deve pular o rate limit quando não há IP confiável (sem criar bucket global)', async () => {
    auth.getRefreshTokenCookie.mockReturnValue(null);
    const { req, res } = createMocks({ method: 'POST', body: {} }); // sem socket → IP 'unknown'
    await handler(req, res);

    expect(res._getStatusCode()).toBe(401);
    expect(checkRateLimit).not.toHaveBeenCalled();
  });

  it('deve retornar 401 quando não houver refresh token no cookie nem no body', async () => {
    auth.getRefreshTokenCookie.mockReturnValue(null);
    const { req, res } = createMocks({ method: 'POST', body: {} });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(401);
    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
  });

  it('deve renovar o token via cookie definindo Cache-Control no-store sem expor tokens no JSON padrão', async () => {
    auth.getRefreshTokenCookie.mockReturnValue('refresh-do-cookie');
    auth.refreshAccessToken.mockResolvedValueOnce({
      accessToken: 'novo-access-token',
      refreshToken: 'novo-refresh-token',
      user: { id: 1, username: 'admin' },
    });

    const { req, res } = createMocks({ method: 'POST', body: {} });
    await handler(req, res);

    expect(auth.refreshAccessToken).toHaveBeenCalledWith('refresh-do-cookie');
    expect(auth.setAuthCookie).toHaveBeenCalledWith(res, 'novo-access-token');
    expect(auth.setRefreshTokenCookie).toHaveBeenCalledWith(res, 'novo-refresh-token');
    expect(res._getStatusCode()).toBe(200);
    expect(res.getHeader('Cache-Control')).toBe('no-store, private');
    const body = res._getJSONData();
    expect(body.data.user).toEqual({ id: 1, username: 'admin' });
    expect(body.data.expires_in).toBe(3600);
    expect(body.data.token).toBeUndefined();
    expect(body.data.refresh_token).toBeUndefined();
  });

  it('deve aceitar ?response=body expondo apenas o access token sem vazar refresh_token', async () => {
    auth.getRefreshTokenCookie.mockReturnValue('refresh-do-cookie');
    auth.refreshAccessToken.mockResolvedValueOnce({
      accessToken: 'novo-access-token',
      refreshToken: 'novo-refresh-token',
      user: { id: 1, username: 'admin' },
    });

    const { req, res } = createMocks({ method: 'POST', query: { response: 'body' }, body: {} });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    const body = res._getJSONData();
    expect(body.data.token).toBe('novo-access-token');
    expect(body.data.token_type).toBe('Bearer');
    expect(body.data.refresh_token).toBeUndefined();
  });

  it('deve ignorar refreshToken não-string no body e retornar 401', async () => {
    auth.getRefreshTokenCookie.mockReturnValue(undefined);
    const { req, res } = createMocks({ method: 'POST', body: { refreshToken: { $ne: null } } });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(401);
    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
  });

  it('deve usar o refresh token do body quando o cookie não estiver disponível', async () => {
    auth.getRefreshTokenCookie.mockReturnValue(null);
    auth.refreshAccessToken.mockResolvedValueOnce({ accessToken: 't', refreshToken: 'r', user: {} });

    const { req, res } = createMocks({ method: 'POST', body: { refreshToken: 'refresh-do-body' } });
    await handler(req, res);

    expect(auth.refreshAccessToken).toHaveBeenCalledWith('refresh-do-body');
    expect(res._getStatusCode()).toBe(200);
  });

  it('deve retornar 401 e limpar os cookies quando o refresh token for inválido', async () => {
    auth.getRefreshTokenCookie.mockReturnValue('refresh-invalido');
    auth.refreshAccessToken.mockResolvedValueOnce({ error: 'INVALID_REFRESH_TOKEN', message: 'Sessão expirada' });

    const { req, res } = createMocks({ method: 'POST', body: {} });
    await handler(req, res);

    expect(auth.setAuthCookie).toHaveBeenCalledWith(res, '', { maxAge: 0 });
    expect(auth.setRefreshTokenCookie).toHaveBeenCalledWith(res, '', { maxAge: 0 });
    expect(res._getStatusCode()).toBe(401);
    expect(JSON.parse(res._getData()).error).toBe('INVALID_REFRESH_TOKEN');
  });

  it('deve retornar 500 e registrar erro quando refreshAccessToken lançar exceção', async () => {
    auth.getRefreshTokenCookie.mockReturnValue('refresh-x');
    auth.refreshAccessToken.mockRejectedValueOnce(new Error('falha interna'));

    const { req, res } = createMocks({ method: 'POST', body: {} });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(500);
    expect(logger.error).toHaveBeenCalledWith('Auth', 'Erro ao renovar token:', expect.any(Error));
  });
});