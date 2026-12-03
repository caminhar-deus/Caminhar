import { jest, describe, it, expect, beforeEach, beforeAll, afterAll } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import { filterConsoleError, filterConsoleWarn } from '../../../helpers/index.js';

// Mocks the Redis instance methods
const mockSmembers = jest.fn();
const mockLrange = jest.fn();
const mockRedisScan = jest.fn();
const mockPipelineGet = jest.fn();
const mockPipelineTtl = jest.fn();
const mockPipelineExec = jest.fn();
const mockSadd = jest.fn();
const mockDel = jest.fn();
const mockSrem = jest.fn();
const mockLpush = jest.fn();
const mockLtrim = jest.fn();

const mockRedisInstance = {
  smembers: mockSmembers,
  lrange: mockLrange,
  pipeline: () => ({
    get: mockPipelineGet,
    ttl: mockPipelineTtl,
    exec: mockPipelineExec,
  }),
  sadd: mockSadd,
  del: mockDel,
  srem: mockSrem,
  lpush: mockLpush,
  ltrim: mockLtrim,
};

jest.mock('../../../../lib/infra/redis.js', () => ({
  getRedisInstance: jest.fn(() => mockRedisInstance),
  redisGet: jest.fn(),
  redisSet: jest.fn(),
  redisDel: jest.fn(),
  redisScan: mockRedisScan,
  redisIncr: jest.fn(),
  redisExpire: jest.fn(),
  redisFlushdb: jest.fn(),
}));

jest.mock('../../../../lib/domain/audit.js', () => ({
  logActivity: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn().mockResolvedValue(false),
  invalidateCache: jest.fn(),
}));

// Mock do DB para controlar a query de roles do RBAC (createAdminHandler)
jest.mock('../../../../lib/infra/db.js', () => require('../../../mocks/db-module').mockDb());

jest.mock('../../../../lib/auth/auth.js', () => ({
  withAuth: jest.fn((h) => async (req, res) => {
    if (req.headers.authorization !== 'Bearer valid-token') {
      return res.status(401).json({ message: 'Não autenticado' });
    }
    req.user = req._userOverride || { userId: 1, username: 'admin', role: 'admin' };
    return h(req, res);
  }),
}));

describe('API Admin - Rate Limit (/api/admin/rate-limit)', () => {
  let handler;
  const originalEnv = process.env;

  beforeAll(() => {
    // Define variáveis de ambiente simuladas ANTES de importar o módulo
    // Isso força o módulo a instanciar o objeto Redis real (mockado) e não cair no fallback Null
    process.env = { ...originalEnv, UPSTASH_REDIS_REST_URL: 'url', UPSTASH_REDIS_REST_TOKEN: 'token' };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    mockSmembers.mockResolvedValue([]);
    mockRedisScan.mockResolvedValue(['0', []]);
    // Reset do registro de módulos para zerar o cache em memória do endpoint
    // (BLOCKED_IPS_CACHE) entre os cenários
    jest.resetModules();
    const redisModule = await import('../../../../lib/infra/redis.js');
    redisModule.getRedisInstance.mockReturnValue(mockRedisInstance);
    const cacheModule = await import('../../../../lib/cache/cache.js');
    cacheModule.checkRateLimit.mockResolvedValue(false);
    const module = await import('../../../../pages/api/admin/rate-limit.js');
    handler = module.default;

    // O resetModules acima cria um NOVO módulo db.js a cada teste, então o
    // import estático apontaria para outra instância que a do handler.
    // Importamos de novo (mesmo registry) e devolvemos a permissão exigida
    // pelo recurso para que o caminho padrão seja de PERMISSÃO CONCEDIDA.
    const dbModule = await import('../../../../lib/infra/db.js');
    dbModule.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT permissions FROM roles')) {
        return { rows: [{ permissions: ['Segurança'] }] };
      }
      return { rows: [], rowCount: 0 };
    });
  });

  const getAuthenticatedMocks = (options = {}, userOverride = null) => {
    const { req, res } = createMocks({
      ...options,
      headers: { ...options.headers, authorization: 'Bearer valid-token' },
    });
    if (userOverride) req._userOverride = userOverride;
    req.socket = { remoteAddress: '127.0.0.1' };
    return { req, res };
  };

  describe('Segurança e Autorização', () => {
    it('deve retornar 403 se o usuário não for admin e não tiver permissão', async () => {
      // O catch do adminCrudHandler também devolve 403 quando a query de roles
      // FALHA (fail-closed) — por isso este teste vem em par com o "allow"
      // logo abaixo: só o par prova que a negação aqui é por FALTA DE PERMISSÃO
      // e não por mock de banco no caminho errado.
      const dbModule = await import('../../../../lib/infra/db.js');
      dbModule.query.mockResolvedValueOnce({ rows: [{ permissions: ['Dashboard'] }] });

      const { req, res } = getAuthenticatedMocks({ method: 'GET', query: { type: 'current_ip' } }, { userId: 2, username: 'editor', role: 'comum' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(403);
      // `error` é igual nos dois caminhos de 403 (falta de permissão ×
      // fail-closed por falha de banco): só o `message` exigindo a permissão discrimina.
      const body = JSON.parse(res._getData());
      expect(body.error).toContain('Acesso negado');
      expect(body.message).toContain('Requer permissão');
    });

    it('não deve retornar 403 se o usuário não-admin tiver a permissão exigida', async () => {
      // Companheiro do teste acima: mesmo cargo 'comum', mas COM 'Segurança'.
      // Se o mock do banco estiver errado (query falhando/undefined), o fail-closed
      // devolveria 403 aqui e o teste quebraria — é isso que o par garante.
      const dbModule = await import('../../../../lib/infra/db.js');
      dbModule.query.mockResolvedValueOnce({ rows: [{ permissions: ['Segurança'] }] });

      const { req, res } = getAuthenticatedMocks({ method: 'GET', query: { type: 'current_ip' } }, { userId: 2, username: 'editor', role: 'comum' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(JSON.parse(res._getData()).ip).toBe('127.0.0.1');
    });
  });

  describe('GET - Consultas', () => {
    it('deve retornar o IP atual quando type=current_ip e ignorar x-forwarded-for sem TRUST_PROXY', async () => {
      const { req, res } = getAuthenticatedMocks({
        method: 'GET',
        query: { type: 'current_ip' },
        headers: { 'x-forwarded-for': '8.8.8.8' },
      });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(JSON.parse(res._getData()).ip).toBe('127.0.0.1');
    });

    it('deve retornar a whitelist quando type=whitelist', async () => {
      mockSmembers.mockResolvedValueOnce(['10.0.0.1']);
      const { req, res } = getAuthenticatedMocks({ method: 'GET', query: { type: 'whitelist' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(JSON.parse(res._getData())).toEqual(['10.0.0.1']);
    });

    it('deve listar os logs de auditoria com paginação e filtros (type=audit)', async () => {
      const mockLogs = [
        JSON.stringify({ timestamp: '2026-04-01T10:00:00Z', action: 'Bloqueio', ip: '10.0.0.1', user: 'admin' }),
        JSON.stringify({ timestamp: '2026-04-02T10:00:00Z', action: 'Desbloqueio', ip: '10.0.0.2', user: 'admin' })
      ];
      mockLrange.mockResolvedValueOnce(mockLogs);

      const { req, res } = getAuthenticatedMocks({ 
        method: 'GET', 
        query: { type: 'audit', search: '10.0.0.1', startDate: '2026-01-01', endDate: '2026-12-31' } 
      });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(JSON.parse(res._getData()).logs[0].ip).toBe('10.0.0.1');
    });

    it('deve exportar logs em formato CSV (type=export_csv)', async () => {
      const mockLogs = [JSON.stringify({ timestamp: '2026-04-01T10:00:00Z', action: 'Bloqueio', ip: '127.0.0.1', user: 'admin' })];
      mockLrange.mockResolvedValueOnce(mockLogs);

      const { req, res } = getAuthenticatedMocks({ method: 'GET', query: { type: 'export_csv' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(res.getHeader('Content-Type')).toBe('text/csv; charset=utf-8');
      expect(res._getData()).toContain('127.0.0.1');
    });

    it('deve listar IPs bloqueados combinando SCAN e pipeline respeitando whitelist e limites reais por endpoint', async () => {
      mockRedisScan.mockResolvedValueOnce([
        '0',
        [
          'rate_limit:api:auth:login:10.0.0.5',
          'rate_limit:api:public:settings:10.0.0.6',
          'rate_limit:api:auth:login:10.0.0.7',
        ],
      ]);
      mockSmembers.mockResolvedValueOnce(['10.0.0.7']); // IP na whitelist não deve aparecer bloqueado
      mockPipelineExec.mockResolvedValueOnce([10, 3600, 10, 60, 99, 60]);

      const { req, res } = getAuthenticatedMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(JSON.parse(res._getData())).toEqual([{ ip: '10.0.0.5', count: 10, ttl: 60 }]);
    });

    it('deve tolerar itens string e objeto já desserializado em type=audit e neutralizar fórmulas em export_csv', async () => {
      mockLrange.mockResolvedValueOnce([
        JSON.stringify({ timestamp: '2026-04-01T10:00:00Z', action: 'Bloqueio', ip: '10.0.0.1', user: 'admin' }),
        { timestamp: '2026-04-02T10:00:00Z', action: '=CMD("calc")', ip: '10.0.0.2', user: 'op"1' },
        '{json-quebrado',
      ]);

      const { req, res } = getAuthenticatedMocks({ method: 'GET', query: { type: 'audit' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(JSON.parse(res._getData()).logs).toHaveLength(2);

      mockLrange.mockResolvedValueOnce([
        { timestamp: '2026-04-02T10:00:00Z', action: '=CMD("calc")', ip: '10.0.0.2', user: 'op"1' },
      ]);
      const csvReq = getAuthenticatedMocks({ method: 'GET', query: { type: 'export_csv' } });
      await handler(csvReq.req, csvReq.res);
      expect(csvReq.res._getStatusCode()).toBe(200);
      expect(csvReq.res._getData()).toContain('"\'=CMD(""calc"")"');
      expect(csvReq.res._getData()).toContain('"op""1"');
    });
    
    it('deve retornar array vazio se não houver chaves', async () => {
      mockRedisScan.mockResolvedValueOnce(['0', []]);
      const { req, res } = getAuthenticatedMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(JSON.parse(res._getData())).toEqual([]);
    });

    it('deve extrair IP real em rotas admin (backup, user) e IPv6, e diferenciar posts list (300) vs search (100)', async () => {
      mockRedisScan.mockResolvedValueOnce([
        '0',
        [
          'rate_limit:api:admin:backup:192.168.0.10',
          'rate_limit:api:admin:user:203.0.113.10',
          'rate_limit:api:public:posts:list:198.51.100.2',
          'rate_limit:api:public:posts:search:198.51.100.3',
          'rate_limit:api:auth:login:2001:db8::1',
        ],
      ]);
      mockSmembers.mockResolvedValueOnce([]);
      mockPipelineExec.mockResolvedValueOnce([
        11, 60, // backup > 10 (bloqueado)
        31, 60, // user > 30 (bloqueado)
        150, 60, // posts:list <= 300 (não bloqueado)
        101, 60, // posts:search > 100 (bloqueado)
        6, 120, // login IPv6 > 5 (bloqueado)
      ]);

      const { req, res } = getAuthenticatedMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(JSON.parse(res._getData())).toEqual([
        { ip: '192.168.0.10', count: 11, ttl: 1 },
        { ip: '203.0.113.10', count: 31, ttl: 1 },
        { ip: '198.51.100.3', count: 101, ttl: 1 },
        { ip: '2001:db8::1', count: 6, ttl: 2 },
      ]);
    });

    it('deve usar cache em memória de 15s entre GETs consecutivos e invalidar após POST', async () => {
      mockRedisScan.mockResolvedValueOnce(['0', ['rate_limit:api:auth:login:10.0.0.5']]);
      mockSmembers.mockResolvedValueOnce([]);
      mockPipelineExec.mockResolvedValueOnce([10, 60]);

      const first = getAuthenticatedMocks({ method: 'GET' });
      await handler(first.req, first.res);
      expect(first.res._getStatusCode()).toBe(200);
      expect(mockRedisScan).toHaveBeenCalledTimes(1);

      const second = getAuthenticatedMocks({ method: 'GET' });
      await handler(second.req, second.res);
      expect(second.res._getStatusCode()).toBe(200);
      expect(JSON.parse(second.res._getData())).toEqual([{ ip: '10.0.0.5', count: 10, ttl: 1 }]);
      expect(mockRedisScan).toHaveBeenCalledTimes(1);

      // POST invalida o cache em memória
      mockRedisScan.mockResolvedValueOnce(['0', []]);
      const postReq = getAuthenticatedMocks({ method: 'POST', body: { ip: '10.0.0.5' } });
      await handler(postReq.req, postReq.res);
      expect(postReq.res._getStatusCode()).toBe(200);

      mockRedisScan.mockResolvedValueOnce(['0', []]);
      const afterPost = getAuthenticatedMocks({ method: 'GET' });
      await handler(afterPost.req, afterPost.res);
      expect(JSON.parse(afterPost.res._getData())).toEqual([]);
      expect(mockRedisScan).toHaveBeenCalledTimes(3);
    });
  });

  describe('POST e DELETE - Mutações no Rate Limit', () => {
    it('POST: deve adicionar o IP na whitelist, remover chaves prefixadas dos bloqueados e gravar auditoria', async () => {
      mockRedisScan.mockResolvedValueOnce(['0', ['rate_limit:api:auth:login:1.2.3.4']]);
      const auditModule = await import('../../../../lib/domain/audit.js');
      const { req, res } = getAuthenticatedMocks({ method: 'POST', body: { ip: '1.2.3.4' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(mockSadd).toHaveBeenCalledWith('rate_limit:whitelist', '1.2.3.4');
      expect(mockDel).toHaveBeenCalledWith('rate_limit:1.2.3.4');
      expect(mockDel).toHaveBeenCalledWith('rate_limit:api:auth:login:1.2.3.4');
      expect(mockLpush).toHaveBeenCalled();
      expect(auditModule.logActivity).toHaveBeenCalledWith(
        'admin',
        'ADICIONAR WHITELIST RATE LIMIT',
        'RATELIMIT',
        null,
        expect.stringContaining('1.2.3.4'),
        '127.0.0.1'
      );
    });

    it('POST e DELETE: normaliza ::ffff: na whitelist e remove IPv6 exato sem colidir com sufixos parecidos', async () => {
      mockRedisScan.mockResolvedValueOnce([
        '0',
        ['rate_limit:api:admin:backup:::ffff:203.0.113.5'],
      ]);
      const postMapped = getAuthenticatedMocks({
        method: 'POST',
        body: { ip: '::ffff:203.0.113.5' },
      });
      await handler(postMapped.req, postMapped.res);
      expect(postMapped.res._getStatusCode()).toBe(200);
      expect(mockSadd).toHaveBeenCalledWith('rate_limit:whitelist', '203.0.113.5');
      expect(mockDel).toHaveBeenCalledWith('rate_limit:::ffff:203.0.113.5');
      expect(mockDel).toHaveBeenCalledWith('rate_limit:203.0.113.5');
      expect(mockDel).toHaveBeenCalledWith('rate_limit:api:admin:backup:::ffff:203.0.113.5');

      mockDel.mockClear();
      mockRedisScan.mockResolvedValueOnce([
        '0',
        [
          'rate_limit:api:auth:login:2001:db8::1',
          'rate_limit:api:auth:login:fe80::1',
        ],
      ]);
      const delIpv6 = getAuthenticatedMocks({
        method: 'DELETE',
        query: { ip: '2001:db8::1' },
      });
      await handler(delIpv6.req, delIpv6.res);
      expect(delIpv6.res._getStatusCode()).toBe(200);
      expect(mockDel).toHaveBeenCalledWith('rate_limit:api:auth:login:2001:db8::1');
      expect(mockDel).not.toHaveBeenCalledWith('rate_limit:api:auth:login:fe80::1');

      const delWhitelistMapped = getAuthenticatedMocks({
        method: 'DELETE',
        query: { ip: '::ffff:203.0.113.5', type: 'whitelist' },
      });
      await handler(delWhitelistMapped.req, delWhitelistMapped.res);
      expect(delWhitelistMapped.res._getStatusCode()).toBe(200);
      expect(mockSrem).toHaveBeenCalledWith('rate_limit:whitelist', '::ffff:203.0.113.5', '203.0.113.5');
    });

    it('DELETE: deve remover da whitelist se type=whitelist', async () => {
      const { req, res } = getAuthenticatedMocks({ method: 'DELETE', query: { ip: '1.2.3.4', type: 'whitelist' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(mockSrem).toHaveBeenCalledWith('rate_limit:whitelist', '1.2.3.4');
    });

    it('DELETE: deve remover chaves legada e por endpoint no desbloqueio manual e gravar auditoria global', async () => {
      mockRedisScan.mockResolvedValueOnce(['0', ['rate_limit:api:auth:login:1.2.3.4']]);
      const auditModule = await import('../../../../lib/domain/audit.js');
      const { req, res } = getAuthenticatedMocks({ method: 'DELETE', query: { ip: '1.2.3.4' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(mockDel).toHaveBeenCalledWith('rate_limit:1.2.3.4');
      expect(mockDel).toHaveBeenCalledWith('rate_limit:api:auth:login:1.2.3.4');
      expect(auditModule.logActivity).toHaveBeenCalledWith(
        'admin',
        'DESBLOQUEAR IP RATE LIMIT',
        'RATELIMIT',
        null,
        expect.stringContaining('1.2.3.4'),
        '127.0.0.1'
      );
    });
  });

  describe('Erros Gerais e Resiliência Redis', () => {
    it('deve retornar 500 se o Redis falhar no GET', async () => {
      mockRedisScan.mockResolvedValueOnce(['0', ['rate_limit:10.0.0.5']]);
      mockPipelineExec.mockRejectedValueOnce(new Error('Redis crash'));
      const errSpy = filterConsoleError(['Erro no handler RateLimit']);
      try {
        const { req, res } = getAuthenticatedMocks({ method: 'GET' });
        await handler(req, res);
        expect(res._getStatusCode()).toBe(500);
      } finally {
        errSpy.mockRestore();
      }
    });

    it('deve retornar 501 em GET, POST e DELETE quando Redis não está configurado', async () => {
      const redisModule = await import('../../../../lib/infra/redis.js');
      redisModule.getRedisInstance.mockReturnValue(null);

      for (const opts of [
        { method: 'GET' },
        { method: 'POST', body: { ip: '1.2.3.4' } },
        { method: 'DELETE', query: { ip: '1.2.3.4' } },
      ]) {
        const { req, res } = getAuthenticatedMocks(opts);
        await handler(req, res);
        expect(res._getStatusCode()).toBe(501);
      }
    });

    it('deve retornar 400 para IP inválido/ausente e 503 em limite de comandos ou exceção do Redis em POST/DELETE', async () => {
      const badPost = getAuthenticatedMocks({ method: 'POST', body: { ip: '   ' } });
      await handler(badPost.req, badPost.res);
      expect(badPost.res._getStatusCode()).toBe(400);

      const badDel = getAuthenticatedMocks({ method: 'DELETE', query: { ip: ' ' } });
      await handler(badDel.req, badDel.res);
      expect(badDel.res._getStatusCode()).toBe(400);

      const warnSpy = filterConsoleWarn(['RateLimit', 'Rate limit do Redis']);
      const errSpy = filterConsoleError(['RateLimit', 'Erro ao adicionar à whitelist', 'Erro ao processar deleção']);
      try {
        mockSadd.mockRejectedValueOnce(new Error('max requests limit exceeded'));
        const limitPost = getAuthenticatedMocks({ method: 'POST', body: { ip: '1.2.3.4' } });
        await handler(limitPost.req, limitPost.res);
        expect(limitPost.res._getStatusCode()).toBe(503);

        mockSadd.mockRejectedValueOnce(new Error('ECONNRESET'));
        const errPost = getAuthenticatedMocks({ method: 'POST', body: { ip: '1.2.3.4' } });
        await handler(errPost.req, errPost.res);
        expect(errPost.res._getStatusCode()).toBe(503);

        mockSrem.mockRejectedValueOnce(new Error('max commands reached'));
        const limitDelWl = getAuthenticatedMocks({ method: 'DELETE', query: { ip: '1.2.3.4', type: 'whitelist' } });
        await handler(limitDelWl.req, limitDelWl.res);
        expect(limitDelWl.res._getStatusCode()).toBe(503);

        mockDel.mockRejectedValueOnce(new Error('max requests limit exceeded'));
        const limitDel = getAuthenticatedMocks({ method: 'DELETE', query: { ip: '1.2.3.4' } });
        await handler(limitDel.req, limitDel.res);
        expect(limitDel.res._getStatusCode()).toBe(503);

        mockDel.mockRejectedValueOnce(new Error('Redis timeout'));
        const errDel = getAuthenticatedMocks({ method: 'DELETE', query: { ip: '1.2.3.4' } });
        await handler(errDel.req, errDel.res);
        expect(errDel.res._getStatusCode()).toBe(503);

        expect(errSpy).toHaveBeenCalled();
      } finally {
        warnSpy.mockRestore();
        errSpy.mockRestore();
      }
    });
  });
});