import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { z } from 'zod';
import { getClientIP } from '../../../lib/api/helpers.js';
import { logger } from '../../../lib/infra/logger.js';
import { getRedisInstance, redisScan } from '../../../lib/infra/redis.js';

const ipSchema = z.object({
  ip: z.string().trim().min(1, 'IP é obrigatório'),
});

const DEFAULT_MAX_ATTEMPTS = 5;
const SCAN_COUNT = 100;
const MAX_SCAN_KEYS = 2000;

/**
 * Limites reais configurados por prefixo de endpoint em `rate_limit:<endpoint>:<ip>`.
 * Ordenados dos prefixos mais específicos para os mais genéricos.
 */
const ENDPOINT_LIMITS = [
  ['api:auth:login:username:', 10],
  ['api:auth:login:', 5],
  ['api:auth:refresh:', 30],
  ['api:auth:check:', 60],
  ['api:public:settings:', 600],
  ['api:public:posts:', 100],
  ['api:public:videos:', 300],
  ['api:public:musicas:', 60],
  ['api:public:dicas:', 60],
  ['api:public:products:', 60],
  ['api:public:placeholder-image:', 120],
  ['api:public:checkout:get:', 60],
  ['api:public:checkout:', 15],
  ['api:customer:session:', 120],
  ['api:customer:orders:', 60],
  ['api:customer:profile:', 30],
  ['api:customer:logout:', 30],
  ['api:customer:auth:', 20],
  ['api:webhooks:mercadopago:', 120],
  ['api:admin:backups:', 10],
  ['api:admin:cache:', 10],
  ['api:admin:diagnóstico de ip:', 10],
  ['api:admin:cleanup-test-data:', 10],
  ['api:admin:orders:get:', 60],
  ['api:admin:post:', 300],
  ['api:admin:musica:', 300],
  ['api:admin:video:', 300],
  ['api:admin:categoria:', 300],
  ['api:admin:', 30],
];

// Cache em memória do resultado agregado de IPs bloqueados.
// Evita refazer a varredura SCAN + pipeline no Redis a cada polling do
// RateLimitViewer (15s). TTL curto (10–15s) conforme o plano, invalidado
// em POST/DELETE bem-sucedidos.
const BLOCKED_IPS_CACHE_TTL_MS = 15000; // 15 segundos
const blockedIpsCache = { data: null, expiresAt: 0 };

function getCachedBlockedIps() {
  if (blockedIpsCache.data !== null && Date.now() < blockedIpsCache.expiresAt) {
    return blockedIpsCache.data;
  }
  return null;
}

function setCachedBlockedIps(data) {
  blockedIpsCache.data = data;
  blockedIpsCache.expiresAt = Date.now() + BLOCKED_IPS_CACHE_TTL_MS;
}

function invalidateBlockedIpsCache() {
  blockedIpsCache.data = null;
  blockedIpsCache.expiresAt = 0;
}

/**
 * Executa uma operação Redis com tratamento de erro usando a instância única.
 * Apenas erros de rate limit do Upstash são tratados com fallback silencioso.
 * Erros graves (timeout, conexão, crash) são propagados para o handler superior.
 */
async function redisSafe(operation, fallback = null) {
  const redis = getRedisInstance();
  if (!redis) return fallback;
  try {
    return await operation(redis);
  } catch (error) {
    const message = error.message || '';
    if (message.includes('max requests limit exceeded')) {
      logger.warn('RateLimit', `Limite de requisições Redis excedido. Operação ignorada: ${message}`);
      return fallback;
    }
    if (message.includes('max commands') || message.includes('rate limit')) {
      logger.warn('RateLimit', 'Rate limit do Redis atingido. Operação ignorada.');
      return fallback;
    }
    throw error;
  }
}

/**
 * Varre chaves `rate_limit:*` de forma paginada via `redisScan`.
 */
async function scanRateLimitKeys() {
  const keys = [];
  let cursor = '0';

  do {
    const scanResult = await redisScan(
      cursor,
      { match: 'rate_limit:*', count: SCAN_COUNT }
    );
    if (!Array.isArray(scanResult) || scanResult.length < 2) break;

    const [nextCursor, foundKeys] = scanResult;
    if (!Array.isArray(foundKeys)) break;

    cursor = String(nextCursor);
    keys.push(...foundKeys);

    if (keys.length >= MAX_SCAN_KEYS) break;
  } while (cursor !== '0');

  return keys;
}

/**
 * Remove a chave legada `rate_limit:<ip>` e quaisquer chaves prefixadas por endpoint
 * (`rate_limit:<endpoint>:<ip>`) associadas ao IP informado.
 */
async function deleteRateLimitKeysForIp(ip) {
  const legacyKey = `rate_limit:${ip}`;
  const delResult = await redisSafe((r) => r.del(legacyKey));
  if (delResult === null) {
    return null;
  }

  const normalizedTarget = ip.replace(/^::ffff:/, '');
  const scannedKeys = await scanRateLimitKeys().catch(() => []);
  const extraKeys = scannedKeys.filter((key) => {
    if (key === 'rate_limit:whitelist' || key === 'rate_limit:audit_logs' || key === legacyKey) {
      return false;
    }
    return (
      key.endsWith(`:${ip}`) ||
      key.endsWith(`:${normalizedTarget}`) ||
      key.endsWith(`:::ffff:${normalizedTarget}`)
    );
  });

  if (extraKeys.length > 0) {
    await redisSafe((r) => r.del(...extraKeys));
  }

  return delResult;
}

/**
 * Extrai o IP do cliente e o limite real associado a uma chave `rate_limit:*`.
 */
function extractIpAndLimit(redisKey) {
  const raw = String(redisKey || '').replace(/^rate_limit:/, '');

  for (const [prefix, configuredLimit] of ENDPOINT_LIMITS) {
    if (raw.startsWith(prefix)) {
      return {
        ip: raw.slice(prefix.length) || raw,
        limit: configuredLimit,
      };
    }
  }

  // Fallback defensivo para endpoints não listados explicitamente (ex.: `api:outro:1.2.3.4`)
  if (raw.startsWith('api:')) {
    const parts = raw.split(':');
    const lastSegment = parts[parts.length - 1];
    if (lastSegment) {
      return { ip: lastSegment, limit: DEFAULT_MAX_ATTEMPTS };
    }
  }

  return { ip: raw, limit: DEFAULT_MAX_ATTEMPTS };
}

/**
 * Escapa uma célula CSV contra injeção de fórmulas (`=`, `+`, `-`, `@`) e aspas.
 */
function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/**
 * Parseia logs brutos do Redis (string JSON ou objeto já desserializado) e aplica
 * filtros opcionais de período e busca sem abortar por um item corrompido isolado.
 */
function parseAndFilterLogs(rawLogs, { startDate, endDate, search } = {}) {
  const logs = [];
  if (Array.isArray(rawLogs)) {
    for (const item of rawLogs) {
      if (!item) continue;
      try {
        const parsed = typeof item === 'string' ? JSON.parse(item) : item;
        if (parsed && typeof parsed === 'object') {
          logs.push(parsed);
        }
      } catch {
        // Ignora item malformado isolado para não zerar os demais registros
      }
    }
  }

  let filtered = logs;
  if (startDate || endDate || search) {
    const start = startDate ? new Date(startDate).getTime() : 0;
    const end = endDate ? new Date(endDate).setHours(23, 59, 59, 999) : Infinity;
    const searchLower = typeof search === 'string' ? search.toLowerCase() : '';

    filtered = logs.filter(log => {
      const logTime = new Date(log.timestamp).getTime();
      const matchesDate = (!startDate || logTime >= start) && (!endDate || logTime <= end);
      const matchesSearch = !searchLower ||
        (log.ip && String(log.ip).toLowerCase().includes(searchLower)) ||
        (log.user && String(log.user).toLowerCase().includes(searchLower));
      return matchesDate && matchesSearch;
    });
  }

  return filtered;
}

// Helper para registrar logs de auditoria no Redis (com try/catch interno)
async function logAudit(action, ip, user) {
  const entry = {
    action,
    ip,
    user: user || 'Sistema',
    timestamp: new Date().toISOString()
  };
  await redisSafe((r) => r.lpush('rate_limit:audit_logs', JSON.stringify(entry)));
  await redisSafe((r) => r.ltrim('rate_limit:audit_logs', 0, 99));
}

async function handleGet(req, res) {
  const redis = getRedisInstance();
  if (!redis) {
    return res.status(501).json({
      message: 'O gerenciamento de Rate Limit requer Redis configurado. O modo em memória não pode ser gerenciado remotamente.'
    });
  }

  const { type } = req.query;

  // Retornar IP atual do requisitante (respeitando TRUST_PROXY via getClientIP)
  if (type === 'current_ip') {
    const ip = getClientIP(req) || 'unknown';
    return res.status(200).json({ ip: ip === '::1' ? '127.0.0.1' : ip });
  }

  // Listar Whitelist
  if (type === 'whitelist') {
    const whitelist = await redisSafe((r) => r.smembers('rate_limit:whitelist'), []);
    return res.status(200).json(Array.isArray(whitelist) ? whitelist : []);
  }

  // Listar Logs de Auditoria
  if (type === 'audit') {
    const rawLogs = await redisSafe((r) => r.lrange('rate_limit:audit_logs', 0, -1), []);
    const logs = parseAndFilterLogs(rawLogs, req.query);

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const total = logs.length;
    const startIndex = (page - 1) * limit;
    const paginatedLogs = logs.slice(startIndex, startIndex + limit);

    return res.status(200).json({
      logs: paginatedLogs,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit)
      }
    });
  }

  // Exportar Logs como CSV
  if (type === 'export_csv') {
    const rawLogs = await redisSafe((r) => r.lrange('rate_limit:audit_logs', 0, -1), []);
    const logs = parseAndFilterLogs(rawLogs, req.query);

    const header = 'Data/Hora,Ação,IP,Usuário\n';
    const rows = logs.map(log => {
      const date = new Date(log.timestamp).toLocaleString('pt-BR');
      return [
        escapeCsvCell(date),
        escapeCsvCell(log.action),
        escapeCsvCell(log.ip),
        escapeCsvCell(log.user),
      ].join(',');
    }).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=audit_logs.csv');
    return res.status(200).send(header + rows);
  }

  // Resultado agregado com cache curto (o RateLimitViewer faz polling a cada 15s)
  const cachedBlockedIps = getCachedBlockedIps();
  if (cachedBlockedIps) {
    return res.status(200).json(cachedBlockedIps);
  }

  const keys = await scanRateLimitKeys();

  // Pipeline apenas com chaves de contador (strings).
  // `rate_limit:whitelist` (set) e `rate_limit:audit_logs` (lista) não são contadores.
  const counterKeys = keys.filter(key =>
    key !== 'rate_limit:whitelist' && key !== 'rate_limit:audit_logs'
  );

  if (counterKeys.length === 0) {
    setCachedBlockedIps([]);
    return res.status(200).json([]);
  }

  // Carrega a whitelist para nunca exibir IPs whitelisted como bloqueados
  const whitelistRaw = await redisSafe((r) => r.smembers('rate_limit:whitelist'), []);
  const whitelistSet = new Set(
    (Array.isArray(whitelistRaw) ? whitelistRaw : []).map((w) => String(w).replace(/^::ffff:/, ''))
  );

  // Pipeline para buscar valores e TTLs em uma única requisição (performance)
  const pipeline = redis.pipeline();
  counterKeys.forEach(key => {
    pipeline.get(key);
    pipeline.ttl(key);
  });

  const results = await redisSafe(() => pipeline.exec(), []);
  const blockedMap = new Map();

  // Processa os resultados (cada chave gera 2 respostas: valor e ttl)
  for (let i = 0; i < counterKeys.length; i++) {
    const key = counterKeys[i];
    const count = Number(results[i * 2] ?? 0);
    const ttlSeconds = Number(results[(i * 2) + 1] ?? 0);
    const { ip, limit } = extractIpAndLimit(key);
    const normalizedIp = ip.replace(/^::ffff:/, '');

    if (whitelistSet.has(ip) || whitelistSet.has(normalizedIp)) {
      continue;
    }

    if (Number.isFinite(count) && count > limit) {
      const ttlMinutes = Math.ceil(Math.max(0, ttlSeconds) / 60);
      const existing = blockedMap.get(ip);
      if (!existing || count > existing.count) {
        blockedMap.set(ip, {
          ip,
          count,
          ttl: existing ? Math.max(existing.ttl, ttlMinutes) : ttlMinutes,
        });
      }
    }
  }

  const blockedIps = Array.from(blockedMap.values());
  setCachedBlockedIps(blockedIps);
  return res.status(200).json(blockedIps);
}

async function handlePost(req, res) {
  const redis = getRedisInstance();
  if (!redis) {
    return res.status(501).json({
      message: 'O gerenciamento de Rate Limit requer Redis configurado. O modo em memória não pode ser gerenciado remotamente.'
    });
  }

  const validation = ipSchema.safeParse(req.body || {});
  if (!validation.success) {
    return res.status(400).json({
      message: 'IP é obrigatório',
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { ip } = validation.data;

  try {
    const saddResult = await redisSafe((r) => r.sadd('rate_limit:whitelist', ip));
    if (saddResult === null) {
      return res.status(503).json({ message: 'Redis temporariamente indisponível (limite de requisições excedido). Tente novamente mais tarde.' });
    }
    await deleteRateLimitKeysForIp(ip);
    await logAudit('Adicionado à Whitelist', ip, req.user?.username);
    await req.adminUtils?.logActivity?.('ADICIONAR WHITELIST RATE LIMIT', null, `Adicionou IP à whitelist: ${ip}`)?.catch?.(() => {});
    invalidateBlockedIpsCache();
    return res.status(200).json({ message: `IP ${ip} adicionado à whitelist com sucesso` });
  } catch (error) {
    logger.error('RateLimit', 'Erro ao adicionar à whitelist:', error.message);
    return res.status(503).json({ message: 'Erro ao processar operação. Redis temporariamente indisponível.' });
  }
}

async function handleDelete(req, res) {
  const redis = getRedisInstance();
  if (!redis) {
    return res.status(501).json({
      message: 'O gerenciamento de Rate Limit requer Redis configurado. O modo em memória não pode ser gerenciado remotamente.'
    });
  }

  const { ip, type } = req.query;
  if (typeof ip !== 'string' || !ip.trim()) {
    return res.status(400).json({ message: 'IP é obrigatório' });
  }
  const cleanIp = ip.trim();

  try {
    if (type === 'whitelist') {
      const sremResult = await redisSafe((r) => r.srem('rate_limit:whitelist', cleanIp));
      if (sremResult === null) {
        return res.status(503).json({ message: 'Redis temporariamente indisponível (limite de requisições excedido). Tente novamente mais tarde.' });
      }
      await logAudit('Removido da Whitelist', cleanIp, req.user?.username);
      await req.adminUtils?.logActivity?.('REMOVER WHITELIST RATE LIMIT', null, `Removeu IP da whitelist: ${cleanIp}`)?.catch?.(() => {});
      invalidateBlockedIpsCache();
      return res.status(200).json({ message: `IP ${cleanIp} removido da whitelist` });
    }

    const delResult = await deleteRateLimitKeysForIp(cleanIp);
    if (delResult === null) {
      return res.status(503).json({ message: 'Redis temporariamente indisponível (limite de requisições excedido). Tente novamente mais tarde.' });
    }
    await logAudit('Desbloqueio Manual', cleanIp, req.user?.username);
    await req.adminUtils?.logActivity?.('DESBLOQUEAR IP RATE LIMIT', null, `Desbloqueou manualmente o IP: ${cleanIp}`)?.catch?.(() => {});
    invalidateBlockedIpsCache();
    return res.status(200).json({ message: `IP ${cleanIp} desbloqueado com sucesso` });
  } catch (error) {
    logger.error('RateLimit', 'Erro ao processar deleção:', error.message);
    return res.status(503).json({ message: 'Erro ao processar operação. Redis temporariamente indisponível.' });
  }
}

export default createAdminHandler({
  name: 'RateLimit',
  permission: 'Segurança',
  allowedMethods: ['GET', 'POST', 'DELETE'],
  handlers: {
    GET: handleGet,
    POST: handlePost,
    DELETE: handleDelete,
  },
  rateLimit: { max: 30, window: 60000 },
});
