import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';

// Mocks das funções importadas de redis.js
// NOTA: jest.mock é hoisted (elevado) ao topo, por isso usamos
// funções inline em vez de variáveis declaradas depois.

jest.mock('../../../lib/infra/redis.js', () => {
  const mockRedisGet = jest.fn();
  const mockRedisSet = jest.fn();
  const mockRedisSetIfNotExists = jest.fn();
  const mockRedisDel = jest.fn();
  const mockRedisScan = jest.fn();
  const mockRedisIncr = jest.fn();
  const mockRedisExpire = jest.fn();
  const mockRedisFlushdb = jest.fn();
  const mockClearRedisMemoryCache = jest.fn();
  const mockCheckRedisHealth = jest.fn();
  const mockGetRedisInstance = jest.fn();

  return {
    __esModule: true,
    _mockRedisGet: mockRedisGet,
    _mockRedisSet: mockRedisSet,
    _mockRedisSetIfNotExists: mockRedisSetIfNotExists,
    _mockRedisDel: mockRedisDel,
    _mockRedisScan: mockRedisScan,
    _mockRedisIncr: mockRedisIncr,
    _mockRedisExpire: mockRedisExpire,
    _mockRedisFlushdb: mockRedisFlushdb,
    _mockClearRedisMemoryCache: mockClearRedisMemoryCache,
    _mockCheckRedisHealth: mockCheckRedisHealth,
    _mockGetRedisInstance: mockGetRedisInstance,
    get redis() { return mockGetRedisInstance() ? {} : null; },
    getRedisInstance: mockGetRedisInstance,
    redisGet: mockRedisGet,
    redisSet: mockRedisSet,
    redisSetIfNotExists: mockRedisSetIfNotExists,
    redisDel: mockRedisDel,
    redisScan: mockRedisScan,
    redisIncr: mockRedisIncr,
    redisExpire: mockRedisExpire,
    redisFlushdb: mockRedisFlushdb,
    clearRedisMemoryCache: mockClearRedisMemoryCache,
    checkRedisHealth: mockCheckRedisHealth,
  };
});

jest.mock('../../../lib/infra/logger.js', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    success: jest.fn(),
  },
}));

// Referências para os mocks serão obtidas via require manual
let mockRedisGet, mockRedisSet, mockRedisSetIfNotExists, mockRedisDel, mockRedisScan;
let mockRedisIncr, mockRedisExpire, mockRedisFlushdb, mockClearRedisMemoryCache, mockGetRedisInstance;

import { jest as jestObj } from '@jest/globals';
import {
  getOrSetCache,
  invalidateCache,
  clearAllCache,
  clearAppMemoryCache,
  claimOneTimeKey,
  isOneTimeKeyClaimed,
  checkRateLimit,
  getCacheMetrics,
  cleanupRateLimitTimer,
} from '../../../lib/cache/cache.js';

describe('Library - Cache & Rate Limit', () => {
  beforeAll(() => {
    const redisMock = jest.requireMock('../../../lib/infra/redis.js');
    mockRedisGet = redisMock._mockRedisGet;
    mockRedisSet = redisMock._mockRedisSet;
    mockRedisSetIfNotExists = redisMock._mockRedisSetIfNotExists;
    mockRedisDel = redisMock._mockRedisDel;
    mockRedisScan = redisMock._mockRedisScan;
    mockRedisIncr = redisMock._mockRedisIncr;
    mockRedisExpire = redisMock._mockRedisExpire;
    mockRedisFlushdb = redisMock._mockRedisFlushdb;
    mockClearRedisMemoryCache = redisMock._mockClearRedisMemoryCache;
    mockGetRedisInstance = redisMock._mockGetRedisInstance;
  });

  beforeEach(() => {
    jestObj.clearAllMocks();
    // Por padrão, Redis está conectado
    mockGetRedisInstance.mockReturnValue({});
  });

  afterEach(() => {
    cleanupRateLimitTimer();
  });

  // ─── getOrSetCache ───────────────────────────────────────────────

  describe('getOrSetCache', () => {
    it('retorna do cache em memória (L1) se existir (Memory Hit)', async () => {
      // Primeira chamada: popula cache
      mockRedisGet.mockResolvedValue(null);
      const fetchFn = jest.fn().mockResolvedValue({ data: 'test' });
      await getOrSetCache('mem-key', fetchFn, 3600);

      // Segunda chamada: deve vir da memória (L1), sem chamar Redis ou fetch
      mockRedisGet.mockClear();
      const fetchFn2 = jest.fn();
      const data = await getOrSetCache('mem-key', fetchFn2, 3600);

      expect(data).toEqual({ data: 'test' });
      expect(mockRedisGet).not.toHaveBeenCalled();
      expect(fetchFn2).not.toHaveBeenCalled();
    });

    it('retorna do Redis (L2) se não estiver na memória (Redis Hit)', async () => {
      mockRedisGet.mockResolvedValue(JSON.stringify({ cached: true }));
      const fetchFn = jest.fn();

      const data = await getOrSetCache('redis-hit-key', fetchFn);

      expect(data).toEqual({ cached: true });
      expect(fetchFn).not.toHaveBeenCalled();
    });

    it('retorna string primitiva com segurança do Redis (ex: site_title)', async () => {
      // Valor gravado com JSON.stringify("O Caminhar com Deus")
      mockRedisGet.mockResolvedValue(JSON.stringify('O Caminhar com Deus'));
      const fetchFn = jest.fn();

      const data = await getOrSetCache('settings:site_title', fetchFn);

      expect(data).toBe('O Caminhar com Deus');
      expect(fetchFn).not.toHaveBeenCalled();
    });

    it('retorna string pura não-JSON sem lançar SyntaxError (fallback resiliente)', async () => {
      // String pura gravada diretamente no Redis sem formatação JSON
      mockRedisGet.mockResolvedValue('O Caminhar com Deus');
      const fetchFn = jest.fn();

      const data = await getOrSetCache('raw-string-key', fetchFn);

      expect(data).toBe('O Caminhar com Deus');
      expect(fetchFn).not.toHaveBeenCalled();
    });

    it('retorna dado já desserializado caso o cliente Redis devolva objeto', async () => {
      mockRedisGet.mockResolvedValue({ alreadyParsed: true });
      const fetchFn = jest.fn();

      const data = await getOrSetCache('parsed-key', fetchFn);

      expect(data).toEqual({ alreadyParsed: true });
      expect(fetchFn).not.toHaveBeenCalled();
    });

    it('chama fetchFunction se não houver cache (Cache Miss) e salva no Redis', async () => {
      mockRedisGet.mockResolvedValue(null);
      const fetchFn = jest.fn().mockResolvedValue({ db: true });

      const data = await getOrSetCache('miss-key', fetchFn);

      expect(data).toEqual({ db: true });
      expect(mockRedisSet).toHaveBeenCalledWith('miss-key', JSON.stringify({ db: true }), 3600);
    });

    it('faz fallback para fetch se o Redis falhar (GET error)', async () => {
      mockRedisGet.mockRejectedValueOnce(new Error('Redis Timeout GET'));
      const fetchFn = jest.fn().mockResolvedValue({ db: true });

      const data = await getOrSetCache('err-key', fetchFn);

      expect(data).toEqual({ db: true });
      expect(fetchFn).toHaveBeenCalledTimes(1);
    });

    it('captura e loga erro no redis.set e retorna o dado normalmente', async () => {
      mockRedisGet.mockResolvedValue(null);
      mockRedisSet.mockRejectedValueOnce(new Error('Redis SET Error'));
      const fetchFn = jest.fn().mockResolvedValue({ db: true });

      const data = await getOrSetCache('set-err-key', fetchFn);

      expect(data).toEqual({ db: true });
    });

    it('faz bypass total se o Redis não estiver instanciado', async () => {
      mockGetRedisInstance.mockReturnValue(null);
      const fetchFn = jest.fn().mockResolvedValue({ bypass: true });

      const data = await getOrSetCache('no-redis-key', fetchFn);

      expect(data).toEqual({ bypass: true });
    });

    it('usa Single-Flight quando múltiplas chamadas concorrentes pedem a mesma chave', async () => {
      mockRedisGet.mockResolvedValue(null);
      let callCount = 0;
      const fetchFn = jest.fn().mockImplementation(async () => {
        callCount++;
        // Simula operação demorada (ex: consulta ao banco)
        await new Promise(r => setTimeout(r, 50));
        return { data: 'from-db', call: callCount };
      });

      // Dispara 3 chamadas concorrentes para a mesma chave
      const [r1, r2, r3] = await Promise.all([
        getOrSetCache('single-flight-key', fetchFn),
        getOrSetCache('single-flight-key', fetchFn),
        getOrSetCache('single-flight-key', fetchFn),
      ]);

      // Apenas 1 fetch deve ser executado
      expect(callCount).toBe(1);
      expect(r1).toEqual({ data: 'from-db', call: 1 });
      expect(r2).toEqual({ data: 'from-db', call: 1 });
      expect(r3).toEqual({ data: 'from-db', call: 1 });
    });
  });

  // ─── invalidateCache ─────────────────────────────────────────────

  describe('invalidateCache', () => {
    it('deleta chave exata do Redis', async () => {
      mockRedisGet.mockResolvedValue(null);

      await invalidateCache('chave-exata');

      expect(mockRedisDel).toHaveBeenCalledWith('chave-exata');
    });

    it('usa SCAN para deletar múltiplas chaves com wildcard', async () => {
      mockRedisScan
        .mockResolvedValueOnce(['1', ['key:1', 'key:2']])
        .mockResolvedValueOnce(['0', ['key:3']]);

      await invalidateCache('key:*');

      expect(mockRedisScan).toHaveBeenCalled();
      expect(mockRedisDel).toHaveBeenCalledWith('key:1', 'key:2', 'key:3');
    });

    it('faz bypass se o Redis não estiver instanciado', async () => {
      mockGetRedisInstance.mockReturnValue(null);

      await invalidateCache('key');

      expect(mockClearRedisMemoryCache).toHaveBeenCalledWith('key');
      expect(mockRedisDel).not.toHaveBeenCalled();
    });

    it('limpa o fallback em memória com wildcard mesmo quando SCAN retorna vazio e aceita cursor numérico 0', async () => {
      mockRedisScan.mockResolvedValueOnce([0, []]);

      await invalidateCache('dicas:public:*');

      expect(mockClearRedisMemoryCache).toHaveBeenCalledWith('dicas:public:*');
      expect(mockRedisScan).toHaveBeenCalledTimes(1);
      expect(mockRedisDel).not.toHaveBeenCalled();
    });
  });

  // ─── clearAppMemoryCache ─────────────────────────────────────────

  describe('clearAppMemoryCache', () => {
    it('limpa tanto o cache em memória da aplicação quanto o fallback do Redis', () => {
      clearAppMemoryCache();
      expect(mockClearRedisMemoryCache).toHaveBeenCalledTimes(1);
      expect(mockClearRedisMemoryCache).toHaveBeenCalledWith();
    });
  });

  // ─── clearAllCache ───────────────────────────────────────────────

  describe('clearAllCache', () => {
    it('lança erro se confirmação não for fornecida', async () => {
      await expect(clearAllCache()).rejects.toThrow(
        'Operação FLUSHDB requer confirmação explícita'
      );
    });

    it('lança erro se confirm for false', async () => {
      await expect(clearAllCache({ confirm: false })).rejects.toThrow(
        'Operação FLUSHDB requer confirmação explícita'
      );
    });

    it('executa FLUSHDB quando confirm é true', async () => {
      const result = await clearAllCache({ confirm: true });

      expect(mockRedisFlushdb).toHaveBeenCalled();
      expect(result).toEqual({ success: true });
    });

    it('não lança erro quando flushdb falha — retorna indicador de falha', async () => {
      mockRedisFlushdb.mockRejectedValueOnce(new Error('Redis falhou'));

      const result = await clearAllCache({ confirm: true });

      expect(result).toEqual({ success: false, error: 'Redis falhou' });
    });

    it('retorna fromMemory se Redis não estiver conectado', async () => {
      mockGetRedisInstance.mockReturnValue(null);

      const result = await clearAllCache({ confirm: true });

      expect(result).toEqual({ success: true, fromMemory: true });
      expect(mockRedisFlushdb).not.toHaveBeenCalled();
    });
  });

  // ─── checkRateLimit ──────────────────────────────────────────────

  describe('checkRateLimit', () => {
    it('usa Redis e permite requisições dentro do limite', async () => {
      mockRedisIncr.mockResolvedValueOnce(1);

      const limited = await checkRateLimit('200.200.0.1', 'api', 10, 60000);

      expect(limited).toBe(false);
      expect(mockRedisExpire).toHaveBeenCalledWith(
        'rate_limit:api:200.200.0.1',
        60,
        'NX'
      );
    });

    it('bloqueia quando excede o limite no Redis', async () => {
      mockRedisIncr.mockResolvedValueOnce(11);

      const limited = await checkRateLimit('200.200.0.2', 'api', 10, 60000);

      expect(limited).toBe(true);
    });

    it('usa pipeline único no Redis quando disponível (1 viagem HTTP)', async () => {
      const pipelineMock = {
        incr: jest.fn().mockReturnThis(),
        expire: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValueOnce([1, 1]),
      };
      mockGetRedisInstance.mockReturnValue({
        pipeline: jest.fn(() => pipelineMock),
      });

      const limited = await checkRateLimit('200.200.0.5', 'api', 10, 60000);

      expect(limited).toBe(false);
      expect(pipelineMock.incr).toHaveBeenCalledWith('rate_limit:api:200.200.0.5');
      expect(pipelineMock.expire).toHaveBeenCalledWith('rate_limit:api:200.200.0.5', 60, 'NX');
      expect(pipelineMock.exec).toHaveBeenCalledTimes(1);
      expect(mockRedisIncr).not.toHaveBeenCalled();
      expect(mockRedisExpire).not.toHaveBeenCalled();
    });

    it('isenta IP da whitelist dinâmica no Redis (rate_limit:whitelist) em pipeline único (1 viagem HTTP)', async () => {
      const pipelineMock = {
        sismember: jest.fn().mockReturnThis(),
        incr: jest.fn().mockReturnThis(),
        expire: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValueOnce([1, 999, 0]),
      };
      mockGetRedisInstance.mockReturnValue({
        pipeline: jest.fn(() => pipelineMock),
      });

      const limited = await checkRateLimit('::ffff:200.200.0.10', 'api', 10, 60000);

      expect(limited).toBe(false);
      expect(pipelineMock.sismember).toHaveBeenCalledWith('rate_limit:whitelist', '200.200.0.10');
      expect(pipelineMock.incr).toHaveBeenCalledWith('rate_limit:api:::ffff:200.200.0.10');
      expect(pipelineMock.exec).toHaveBeenCalledTimes(1);
    });

    it('bloqueia normalmente quando IP não está em rate_limit:whitelist e contador excede o limite no pipeline', async () => {
      const pipelineMock = {
        sismember: jest.fn().mockReturnThis(),
        incr: jest.fn().mockReturnThis(),
        expire: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValueOnce([0, 11, 0]),
      };
      mockGetRedisInstance.mockReturnValue({
        pipeline: jest.fn(() => pipelineMock),
      });

      const limited = await checkRateLimit('200.200.0.11', 'api', 10, 60000);

      expect(limited).toBe(true);
    });

    it('isenta IP presente em rate_limit:whitelist via fallback sismember quando sem pipeline', async () => {
      const mockSismember = jest.fn().mockResolvedValueOnce(1);
      mockGetRedisInstance.mockReturnValue({
        sismember: mockSismember,
      });
      mockRedisIncr.mockResolvedValueOnce(25);

      const limited = await checkRateLimit('200.200.0.12', 'api', 10, 60000);

      expect(limited).toBe(false);
      expect(mockSismember).toHaveBeenCalledWith('rate_limit:whitelist', '200.200.0.12');
    });

    it('usa fallback em memória quando Redis falha', async () => {
      mockRedisIncr.mockRejectedValue(new Error('Redis offline'));

      // Primeira chamada: cria entrada no Map (limite 0 → já excede)
      const r1 = await checkRateLimit('200.200.0.3', 'fallback', 0, 60000);
      expect(r1).toBe(true);
    });

    it('usa fallback em memória quando Redis não está instanciado', async () => {
      mockGetRedisInstance.mockReturnValue(null);

      const limited = await checkRateLimit('200.200.0.4', 'mem-only', 10, 60000);

      expect(limited).toBe(false); // 1o acesso, abaixo do limite
    });

    it('whitelist permanente funciona corretamente', async () => {
      const whitelistIPs = ['127.0.0.1', '::1', 'localhost', '::ffff:127.0.0.1'];

      for (const ip of whitelistIPs) {
        expect(await checkRateLimit(ip, 'test', 0)).toBe(false);
      }
    });

    it('whitelist dinâmica para IPs privados (inclusive IPv4-mapped) funciona quando TRUST_PROXY=0', async () => {
      const privateIPs = ['10.0.0.1', '172.16.0.1', '172.31.0.1', '192.168.1.1', '::ffff:192.168.1.10'];

      for (const ip of privateIPs) {
        expect(await checkRateLimit(ip, 'private', 0)).toBe(false);
      }
    });

    it('rate limit dinâmico com função de limite funciona', async () => {
      mockRedisIncr.mockResolvedValueOnce(5);

      const dynamicLimit = (ip) => (ip === '200.200.0.1' ? 10 : 5);
      const limited = await checkRateLimit('200.200.0.1', 'dynamic', dynamicLimit, 60000);

      expect(limited).toBe(false); // 5 <= 10
    });

    it('rate limit dinâmico bloqueia corretamente', async () => {
      mockRedisIncr.mockResolvedValueOnce(6);

      const dynamicLimit = (ip) => (ip === '200.200.0.1' ? 5 : 10);
      const limited = await checkRateLimit('200.200.0.1', 'dynamic-block', dynamicLimit, 60000);

      expect(limited).toBe(true); // 6 > 5
    });

    it('bypass completo quando DISABLE_RATE_LIMIT=true fora de produção e ignorado em NODE_ENV=production', async () => {
      const originalVal = process.env.DISABLE_RATE_LIMIT;
      const originalNodeEnv = process.env.NODE_ENV;
      try {
        process.env.DISABLE_RATE_LIMIT = 'true';
        process.env.NODE_ENV = 'test';

        const limited = await checkRateLimit('evil-ip', 'bypass', 0, 60000);
        expect(limited).toBe(false);
        expect(mockRedisIncr).not.toHaveBeenCalled();

        process.env.NODE_ENV = 'production';
        mockRedisIncr.mockResolvedValueOnce(11);
        const limitedInProd = await checkRateLimit('200.200.0.99', 'bypass-prod', 10, 60000);
        expect(limitedInProd).toBe(true);
        expect(mockRedisIncr).toHaveBeenCalled();
      } finally {
        if (originalVal === undefined) {
          delete process.env.DISABLE_RATE_LIMIT;
        } else {
          process.env.DISABLE_RATE_LIMIT = originalVal;
        }
        process.env.NODE_ENV = originalNodeEnv;
      }
    });

    it('lazy eviction funciona sem crash quando entrada expira', async () => {
      mockGetRedisInstance.mockReturnValue(null);

      // Cria uma primeira entrada com limite 10 — deve passar
      const r1 = await checkRateLimit('200.200.0.5', 'lazy', 10, 60000);
      expect(r1).toBe(false);

      // Segunda chamada imediata — count=2, ainda abaixo do limite
      const r2 = await checkRateLimit('200.200.0.5', 'lazy', 10, 60000);
      expect(r2).toBe(false);
    });
  });

  // ─── getCacheMetrics ─────────────────────────────────────────────

  describe('getCacheMetrics', () => {
    it('retorna estrutura de métricas completa', () => {
      const metrics = getCacheMetrics();

      expect(metrics).toHaveProperty('redisHits');
      expect(metrics).toHaveProperty('redisMisses');
      expect(metrics).toHaveProperty('redisErrors');
      expect(metrics).toHaveProperty('memoryHits');
      expect(metrics).toHaveProperty('memoryMisses');
      expect(metrics).toHaveProperty('fallbackActivations');
      expect(metrics).toHaveProperty('lastFallbackTime');
      expect(metrics).toHaveProperty('totalGetOrSetCalls');
      expect(metrics).toHaveProperty('singleFlightHits');
      expect(metrics).toHaveProperty('localMapSize');
      expect(metrics).toHaveProperty('memoryCacheSize');
      expect(metrics).toHaveProperty('redisConnected');
    });

    it('redisConnected reflete estado da conexão', () => {
      mockGetRedisInstance.mockReturnValue({});
      let metrics = getCacheMetrics();
      expect(metrics.redisConnected).toBe(true);

      mockGetRedisInstance.mockReturnValue(null);
      metrics = getCacheMetrics();
      expect(metrics.redisConnected).toBe(false);
    });

    it('incrementa redisHits em cache hit no Redis', async () => {
      mockRedisGet.mockResolvedValue(JSON.stringify({ data: 1 }));
      await getOrSetCache('metrics-hit', jest.fn());

      const metrics = getCacheMetrics();
      expect(metrics.redisHits).toBeGreaterThanOrEqual(1);
    });

    it('incrementa redisMisses em cache miss', async () => {
      mockRedisGet.mockResolvedValue(null);
      const fetchFn = jest.fn().mockResolvedValue({ data: 1 });
      await getOrSetCache('metrics-miss', fetchFn);

      const metrics = getCacheMetrics();
      expect(metrics.redisMisses).toBeGreaterThanOrEqual(1);
    });
  });

  // ─── Single-Flight (inflightPromises) ────────────────────────────

  describe('Single-Flight (request coalescing)', () => {
    it('incrementa singleFlightHits quando promise já existe', async () => {
      mockRedisGet.mockResolvedValue(null);
      const fetchFn = jest.fn().mockImplementation(async () => {
        await new Promise(r => setTimeout(r, 50));
        return { data: 'expensive' };
      });

      const [r1] = await Promise.all([
        getOrSetCache('sf-metrics-key', fetchFn),
        getOrSetCache('sf-metrics-key', fetchFn),
        getOrSetCache('sf-metrics-key', fetchFn),
      ]);

      const metrics = getCacheMetrics();
      expect(metrics.singleFlightHits).toBeGreaterThanOrEqual(2);
      expect(r1).toEqual({ data: 'expensive' });
    });
  });

  // ─── Fallbacks, Pipeline e Safety-Net (5.17) ─────────────────────

  describe('Fallbacks avançados, pipeline Upstash e safety-net timer (5.17)', () => {
    it('expira entrada em memória L1 em getAppMemoryCache após TTL', async () => {
      jest.useFakeTimers();
      try {
        mockRedisGet.mockResolvedValue(null);
        const fetchFn = jest
          .fn()
          .mockResolvedValueOnce({ v: 1 })
          .mockResolvedValueOnce({ v: 2 });

        await expect(getOrSetCache('ttl-exp-key', fetchFn, 1)).resolves.toEqual({ v: 1 });
        jest.advanceTimersByTime(1500);
        await expect(getOrSetCache('ttl-exp-key', fetchFn, 1)).resolves.toEqual({ v: 2 });
        expect(fetchFn).toHaveBeenCalledTimes(2);
      } finally {
        jest.useRealTimers();
      }
    });

    it('cobre pipeline Upstash (com/sem pipe.sismember, fallback sequencial sismember, erro e fallback memória + janela expirada + erro inesperado)', async () => {
      // 1) Pipeline com sismember -> whitelisted (retorna false mesmo com limit 0)
      const pipeWhitelist = {
        sismember: jest.fn().mockReturnThis(),
        incr: jest.fn().mockReturnThis(),
        expire: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([1, 1, 1]),
      };
      mockGetRedisInstance.mockReturnValue({ pipeline: () => pipeWhitelist });
      await expect(checkRateLimit('198.51.100.1', 'api:test', 0, 60000)).resolves.toBe(false);

      // 2) Pipeline com sismember -> não whitelisted e acima do limite
      const pipeBlocked = {
        sismember: jest.fn().mockReturnThis(),
        incr: jest.fn().mockReturnThis(),
        expire: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([0, 6, 1]),
      };
      mockGetRedisInstance.mockReturnValue({ pipeline: () => pipeBlocked });
      await expect(checkRateLimit('198.51.100.2', 'api:test', 5, 60000)).resolves.toBe(true);

      // 3) Pipeline SEM sismember + fallback sismember na instância (whitelisted e não whitelisted)
      const pipeNoSis = {
        incr: jest.fn().mockReturnThis(),
        expire: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([6, 1]),
      };
      const instanceWithSis = {
        pipeline: () => pipeNoSis,
        sismember: jest.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(0),
      };
      mockGetRedisInstance.mockReturnValue(instanceWithSis);
      await expect(checkRateLimit('198.51.100.3', 'api:test', 5, 60000)).resolves.toBe(false);
      await expect(checkRateLimit('198.51.100.4', 'api:test', 5, 60000)).resolves.toBe(true);

      // 4) Falha no pipeline -> ativa fallback em memória e incrementa fallbackActivations
      const beforeFallbacks = getCacheMetrics().fallbackActivations;
      const pipeBoom = {
        sismember: jest.fn().mockReturnThis(),
        incr: jest.fn().mockReturnThis(),
        expire: jest.fn().mockReturnThis(),
        exec: jest.fn().mockRejectedValue(new Error('Upstash pipeline 503')),
      };
      mockGetRedisInstance.mockReturnValue({ pipeline: () => pipeBoom });
      await expect(checkRateLimit('198.51.100.5', 'api:fallback', 1, 60000)).resolves.toBe(false);
      expect(getCacheMetrics().fallbackActivations).toBe(beforeFallbacks + 1);

      // 5) Expiração de janela em memória (checkInMemory)
      jest.useFakeTimers();
      try {
        mockGetRedisInstance.mockReturnValue(null);
        await expect(checkRateLimit('198.51.100.6', 'api:memwin', 1, 1000)).resolves.toBe(false);
        await expect(checkRateLimit('198.51.100.6', 'api:memwin', 1, 1000)).resolves.toBe(true);
        jest.advanceTimersByTime(1500);
        await expect(checkRateLimit('198.51.100.6', 'api:memwin', 1, 1000)).resolves.toBe(false);
      } finally {
        jest.useRealTimers();
      }

      // 6) Erro inesperado (ex.: ip null) -> falha segura (retorna false sem lançar)
      await expect(checkRateLimit(null, 'api:broken', 1, 60000)).resolves.toBe(false);
    });

    it('executa lazy eviction acima de 5000 chaves e safety-net setInterval em NODE_ENV=development sem vazar timers', async () => {
      const origNodeEnv = process.env.NODE_ENV;
      jest.resetModules();
      jest.useFakeTimers();
      let freshCache;
      try {
        process.env.NODE_ENV = 'development';
        freshCache = await import('../../../lib/cache/cache.js');
        const freshRedisMock = jest.requireMock('../../../lib/infra/redis.js');
        freshRedisMock._mockGetRedisInstance.mockReturnValue(null);
        freshRedisMock._mockRedisGet.mockResolvedValue(null);

        // Popula > 5000 entradas no localRateLimitMap em janela recente para acionar os 2 blocos de limpeza (inline e safety-net)
        for (let i = 0; i < 5005; i += 1) {
          await freshCache.checkRateLimit(`203.0.113.${i}`, 'flood-safe', 10, 60000);
        }
        expect(freshCache.getCacheMetrics().localMapSize).toBeLessThanOrEqual(5001);

        // Popula > 2000 entradas no appMemoryCache com TTL de 1s
        const fastFetch = async () => ({ ok: true });
        for (let j = 0; j < 2005; j += 1) {
          await freshCache.getOrSetCache(`mem-evict-${j}`, fastFetch, 1);
        }

        // Avança > 120s (dois ciclos do timer de 60s) para cobrir remoção por idade (>120s) e sort seletivo + appMemoryCache
        jest.advanceTimersByTime(125000);
        expect(freshCache.getCacheMetrics().memoryCacheSize).toBe(0);
      } finally {
        freshCache?.cleanupRateLimitTimer?.();
        jest.useRealTimers();
        if (origNodeEnv === undefined) {
          delete process.env.NODE_ENV;
        } else {
          process.env.NODE_ENV = origNodeEnv;
        }
      }
    });
  });

  describe('claimOneTimeKey & isOneTimeKeyClaimed', () => {
    it('rejeita chave vazia/não-string e delega reserva única e leitura para redis.js', async () => {
      await expect(claimOneTimeKey('')).resolves.toBe(false);
      await expect(claimOneTimeKey(null)).resolves.toBe(false);
      await expect(isOneTimeKeyClaimed('')).resolves.toBe(false);
      await expect(isOneTimeKeyClaimed(123)).resolves.toBe(false);
      expect(mockRedisSetIfNotExists).not.toHaveBeenCalled();

      mockRedisSetIfNotExists.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
      await expect(claimOneTimeKey('google_nonce_used:abc', 3600)).resolves.toBe(true);
      await expect(claimOneTimeKey('google_nonce_used:abc', 3600)).resolves.toBe(false);
      expect(mockRedisSetIfNotExists).toHaveBeenCalledWith('google_nonce_used:abc', 3600);

      mockRedisGet.mockResolvedValueOnce(null).mockResolvedValueOnce(undefined).mockResolvedValueOnce('1');
      await expect(isOneTimeKeyClaimed('google_nonce_used:abc')).resolves.toBe(false);
      await expect(isOneTimeKeyClaimed('google_nonce_used:abc')).resolves.toBe(false);
      await expect(isOneTimeKeyClaimed('google_nonce_used:abc')).resolves.toBe(true);
      expect(mockGetRedisInstance).toHaveBeenCalled();
    });
  });
});