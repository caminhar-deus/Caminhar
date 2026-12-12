/** @jest-environment node */

import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';

jest.mock('../../../../lib/auth/auth.js', () => ({
  withAuth: jest.fn((fn) => (req, res) => fn(req, res)),
}));

jest.mock('../../../../lib/domain/audit.js', () => ({
  logActivity: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../../../lib/api/permissions.js', () => ({
  checkRolePermission: jest.fn(),
}));

jest.mock('../../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn(),
  invalidateCache: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../../../lib/infra/logger.js', () => ({
  logger: { error: jest.fn(), warn: jest.fn() },
  runWithRequestId: jest.fn((_id, fn) => fn()),
}));

import { createAdminHandler } from '../../../../lib/api/adminCrudHandler.js';
import { logActivity } from '../../../../lib/domain/audit.js';
import { checkRolePermission } from '../../../../lib/api/permissions.js';
import { checkRateLimit, invalidateCache } from '../../../../lib/cache/cache.js';
import { logger, runWithRequestId } from '../../../../lib/infra/logger.js';

describe('lib/api/adminCrudHandler — createAdminHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    checkRateLimit.mockResolvedValue(false);
    checkRolePermission.mockResolvedValue({ allowed: true, reason: 'ok' });
  });

  it('valida métodos permitidos, handler ausente (405), autenticação (401) e RBAC (requireAdmin e permission)', async () => {
    const baseHandler = createAdminHandler({
      name: 'Post',
      allowedMethods: ['GET', 'POST'],
      handlers: { GET: (_req, res) => res.status(200).json({ ok: true }) },
    });

    // Método fora de allowedMethods -> 405 com Allow
    const m405 = createMocks({ method: 'DELETE' });
    m405.req.user = { username: 'admin', role: 'admin' };
    await baseHandler(m405.req, m405.res);
    expect(m405.res._getStatusCode()).toBe(405);
    expect(m405.res._getHeaders().allow).toEqual(['GET', 'POST']);

    // Sem req.user -> 401
    const m401 = createMocks({ method: 'GET' });
    await baseHandler(m401.req, m401.res);
    expect(m401.res._getStatusCode()).toBe(401);

    // Método em allowedMethods mas ausente em handlers -> 405
    const missingFn = createMocks({ method: 'POST' });
    missingFn.req.user = { username: 'admin', role: 'admin' };
    await baseHandler(missingFn.req, missingFn.res);
    expect(missingFn.res._getStatusCode()).toBe(405);
    expect(missingFn.res._getJSONData().error).toBe('Método não permitido');

    // requireAdmin bloqueia não-admin e libera admin
    const adminOnly = createAdminHandler({
      name: 'Cache',
      requireAdmin: true,
      handlers: { GET: (_req, res) => res.status(200).json({ ok: true }) },
    });
    const nonAdmin = createMocks({ method: 'GET' });
    nonAdmin.req.user = { username: 'editor', role: 'editor' };
    await adminOnly(nonAdmin.req, nonAdmin.res);
    expect(nonAdmin.res._getStatusCode()).toBe(403);

    const isAdmin = createMocks({ method: 'GET' });
    isAdmin.req.user = { username: 'admin', role: 'admin' };
    await adminOnly(isAdmin.req, isAdmin.res);
    expect(isAdmin.res._getStatusCode()).toBe(200);

    // permission como array e string única, além de erro fail-closed de leitura de permissões
    const singlePermHandler = createAdminHandler({
      name: 'Posts',
      permission: 'Posts/Artigos',
      handlers: { GET: (_req, res) => res.status(200).json({ ok: true }) },
    });
    const allowedSingle = createMocks({ method: 'GET' });
    allowedSingle.req.user = { username: 'editor', role: 'editor' };
    await singlePermHandler(allowedSingle.req, allowedSingle.res);
    expect(allowedSingle.res._getStatusCode()).toBe(200);

    const permHandler = createAdminHandler({
      name: 'Users',
      permission: ['Segurança', 'Usuários'],
      handlers: { GET: (_req, res) => res.status(200).json({ ok: true }) },
    });
    checkRolePermission.mockResolvedValueOnce({ allowed: false, reason: 'missing' });
    const denied = createMocks({ method: 'GET' });
    denied.req.user = { username: 'editor', role: 'editor' };
    await permHandler(denied.req, denied.res);
    expect(denied.res._getStatusCode()).toBe(403);
    expect(denied.res._getJSONData().message).toContain('Segurança ou Usuários');

    checkRolePermission.mockResolvedValueOnce({
      allowed: false,
      reason: 'error',
      error: new Error('DB fail'),
    });
    const permErr = createMocks({ method: 'GET' });
    permErr.req.user = { username: 'editor', role: 'editor' };
    await permHandler(permErr.req, permErr.res);
    expect(permErr.res._getStatusCode()).toBe(403);
    expect(permErr.res._getJSONData().message).toContain('Não foi possível verificar permissões');
    expect(logger.error).toHaveBeenCalled();
  });

  it('aplica rateLimit em rateLimit.methods customizado, rotas GET-only e mutações padrão', async () => {
    const customMethods = createAdminHandler({
      name: 'CustomRl',
      rateLimit: { max: 10, window: 60000, methods: ['GET', 'POST'] },
      handlers: {
        GET: (_req, res) => res.status(200).json({ ok: true }),
        POST: (_req, res) => res.status(201).json({ ok: true }),
      },
    });

    checkRateLimit.mockResolvedValueOnce(true);
    const getLimited = createMocks({ method: 'GET' });
    getLimited.req.user = { username: 'admin', role: 'admin' };
    await customMethods(getLimited.req, getLimited.res);
    expect(getLimited.res._getStatusCode()).toBe(429);
    expect(checkRateLimit).toHaveBeenCalledWith(expect.any(String), 'api:admin:customrl', 10, 60000);

    const getOnlyHandler = createAdminHandler({
      name: 'GetOnly',
      allowedMethods: ['GET'],
      rateLimit: { max: 30, window: 60000 },
      handlers: { GET: (_req, res) => res.status(200).json({ ok: true }) },
    });
    checkRateLimit.mockResolvedValueOnce(true);
    const getOnlyLimited = createMocks({ method: 'GET' });
    getOnlyLimited.req.user = { username: 'admin', role: 'admin' };
    await getOnlyHandler(getOnlyLimited.req, getOnlyLimited.res);
    expect(getOnlyLimited.res._getStatusCode()).toBe(429);
  });

  it('injeta adminUtils (logActivity e invalidateCache para string/array/default/vazio) e invalida cache pós-mutação apenas em sucesso', async () => {
    const withArrayCache = createAdminHandler({
      name: 'Item',
      cacheKeys: ['items:a', 'items:b'],
      handlers: {
        POST: async (req, res) => {
          await req.adminUtils.logActivity('CRIAR ITEM', 7, 'Criou item 7');
          await req.adminUtils.invalidateCache('extra:key');
          await req.adminUtils.invalidateCache(['extra:1', 'extra:2']);
          await req.adminUtils.invalidateCache();
          return res.status(201).json({ id: 7 });
        },
        PUT: (_req, res) => res.status(400).json({ error: 'Inválido' }),
      },
    });

    const postOk = createMocks({ method: 'POST', socket: { remoteAddress: '10.0.0.1' } });
    postOk.req.user = { username: 'operador', role: 'admin' };
    await withArrayCache(postOk.req, postOk.res);
    expect(postOk.res._getStatusCode()).toBe(201);
    expect(logActivity).toHaveBeenCalledWith('operador', 'CRIAR ITEM', 'ITEM', 7, 'Criou item 7', '10.0.0.1');
    expect(invalidateCache).toHaveBeenCalledWith('extra:key');
    expect(invalidateCache).toHaveBeenCalledWith('extra:1');
    expect(invalidateCache).toHaveBeenCalledWith('extra:2');
    expect(invalidateCache).toHaveBeenCalledWith('items:a');
    expect(invalidateCache).toHaveBeenCalledWith('items:b');

    invalidateCache.mockClear();
    const putBad = createMocks({ method: 'PUT' });
    putBad.req.user = { username: 'operador', role: 'admin' };
    await withArrayCache(putBad.req, putBad.res);
    expect(putBad.res._getStatusCode()).toBe(400);
    expect(invalidateCache).not.toHaveBeenCalled();

    // Sem cacheKeys configurada + invalidateCache() sem args não quebra; string única auto-invalida
    const withStringCache = createAdminHandler({
      name: 'Single',
      cacheKeys: 'single:key',
      handlers: {
        POST: async (req, res) => {
          await req.adminUtils.invalidateCache();
          return res.status(200).json({ ok: true });
        },
      },
    });
    invalidateCache.mockClear();
    const postSingle = createMocks({ method: 'POST' });
    postSingle.req.user = { username: 'admin', role: 'admin' };
    await withStringCache(postSingle.req, postSingle.res);
    expect(invalidateCache).toHaveBeenCalledWith('single:key');

    const withoutCache = createAdminHandler({
      name: 'NoCache',
      handlers: {
        GET: async (req, res) => {
          await req.adminUtils.invalidateCache();
          return res.status(200).json({ ok: true });
        },
      },
    });
    invalidateCache.mockClear();
    const getNoCache = createMocks({ method: 'GET' });
    getNoCache.req.user = { username: 'admin', role: 'admin' };
    await withoutCache(getNoCache.req, getNoCache.res);
    expect(invalidateCache).not.toHaveBeenCalled();
  });

  it('mapeia indisponibilidade de banco (503 + Retry-After), constraints PG e erro genérico sem vazar detalhes, e saneia X-Request-Id', async () => {
    const errHandler = createAdminHandler({
      name: 'Err',
      handlers: {
        GET: (req) => {
          const err = new Error(req.query.msg || 'Erro interno secreto');
          if (req.query.code) err.code = req.query.code;
          throw err;
        },
      },
    });

    // 503 por SQLSTATE 53300, code ECONNREFUSED e por mensagem Connection terminated
    for (const queryParams of [
      { code: '53300', msg: 'too many connections' },
      { code: 'ECONNREFUSED', msg: 'connect failed' },
      { msg: 'Connection terminated unexpectedly' },
    ]) {
      const m = createMocks({
        method: 'GET',
        query: queryParams,
        headers: { 'x-request-id': 'req.trace-123_ok' },
      });
      m.req.user = { username: 'admin', role: 'admin' };
      await errHandler(m.req, m.res);
      expect(m.res._getStatusCode()).toBe(503);
      expect(m.res.getHeader('Retry-After')).toBe('5');
      expect(m.res.getHeader('X-Request-Id')).toBe('req.trace-123_ok');
      expect(runWithRequestId).toHaveBeenCalledWith('req.trace-123_ok', expect.any(Function));
    }

    // 500 mapeando unique constraint, foreign key, not null e erro genérico; X-Request-Id inválido vira UUID
    for (const [rawMsg, expectedMsg] of [
      ['duplicate key value violates unique constraint', 'Já existe um registro com esses dados.'],
      ['update violates foreign key constraint', 'Registro possui referências em outros dados e não pode ser excluído.'],
      ['null value in column title violates not-null constraint', 'Um campo obrigatório não foi informado.'],
      ['SENHA_DO_BANCO_VAZADA', 'Erro interno ao processar a solicitação.'],
    ]) {
      const m = createMocks({
        method: 'GET',
        query: { msg: rawMsg },
        headers: { 'x-request-id': 'header\ninvalido com espaco' },
      });
      m.req.user = { username: 'admin', role: 'admin' };
      await errHandler(m.req, m.res);
      expect(m.res._getStatusCode()).toBe(500);
      expect(m.res._getJSONData().message).toBe(expectedMsg);
      expect(m.res._getJSONData().message).not.toContain('SENHA_DO_BANCO_VAZADA');
      expect(m.res.getHeader('X-Request-Id')).toMatch(/^[0-9a-f-]{36}$/i);
    }

    // Erro lançado sem propriedade message cai no fallback genérico 500
    const emptyErrHandler = createAdminHandler({
      name: 'EmptyErr',
      handlers: {
        GET: () => {
          throw {};
        },
      },
    });
    const emptyReq = createMocks({ method: 'GET' });
    emptyReq.req.user = { username: 'admin', role: 'admin' };
    await emptyErrHandler(emptyReq.req, emptyReq.res);
    expect(emptyReq.res._getStatusCode()).toBe(500);
    expect(emptyReq.res._getJSONData().message).toBe('Erro interno ao processar a solicitação.');
  });
});
