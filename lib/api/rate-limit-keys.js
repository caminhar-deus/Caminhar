/**
 * Mapa centralizado de prefixos e limites de rate limit (`rate_limit:<endpoint>:<ip>`)
 * e helpers puros de normalização/extração de IP para o painel administrativo.
 */

const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_ADMIN_MAX_ATTEMPTS = 30;

/**
 * Limites reais configurados por prefixo de endpoint em `rate_limit:<endpoint>:<ip>`.
 * Ordenados dos prefixos mais específicos para os mais genéricos.
 */
export const ENDPOINT_LIMITS = [
  ['api:auth:login:username:', 10],
  ['api:auth:login:', 5],
  ['api:auth:refresh:', 30],
  ['api:auth:check:', 60],
  ['api:public:settings:', 600],
  ['api:public:posts:search:', 100],
  ['api:public:posts:list:', 300],
  ['api:public:posts:', 300],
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
  ['api:admin:backup:', 10],
  ['api:admin:cache:', 10],
  ['api:admin:diagnóstico de ip:', 10],
  ['api:admin:cleanup-test-data:', 10],
  ['api:admin:orders:get:', 60],
  ['api:admin:order:', 30],
  ['api:admin:post:', 300],
  ['api:admin:musica:', 300],
  ['api:admin:video:', 300],
  ['api:admin:categoria:', 300],
  ['api:admin:audit:', 30],
  ['api:admin:dica:', 30],
  ['api:admin:puxardadosprodutos:', 30],
  ['api:admin:spotify:', 30],
  ['api:admin:youtube:', 30],
  ['api:admin:integrity:', 30],
  ['api:admin:internalproducts:', 30],
  ['api:admin:ratelimit:', 30],
  ['api:admin:role:', 30],
  ['api:admin:stats:', 30],
  ['api:admin:user:', 30],
  ['api:admin:upload-image:', 30],
  ['api:admin:settings:', 30],
  ['api:admin:products:', 30],
];

const IPV4_RE = /^(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV4_MAPPED_RE = /^::ffff:(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/i;

function isLikelyIpv6(value) {
  if (!value || !value.includes(':') || value.length > 45) return false;
  if (IPV4_MAPPED_RE.test(value)) return true;

  const doubleColonParts = value.split('::');
  if (doubleColonParts.length > 2) return false;

  const left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
  const right = doubleColonParts[1] ? doubleColonParts[1].split(':') : [];
  const hexGroupRe = /^[0-9a-fA-F]{1,4}$/;

  if (right.length > 0 && IPV4_RE.test(right[right.length - 1])) {
    const rightHex = right.slice(0, -1);
    return left.every((g) => hexGroupRe.test(g))
      && rightHex.every((g) => hexGroupRe.test(g))
      && left.length + rightHex.length <= 6;
  }

  if (!left.every((g) => hexGroupRe.test(g)) || !right.every((g) => hexGroupRe.test(g))) {
    return false;
  }
  return doubleColonParts.length === 2
    ? left.length + right.length < 8
    : left.length === 8;
}

function isLikelyIp(value) {
  return IPV4_RE.test(value) || isLikelyIpv6(value);
}

/**
 * Normaliza endereços IPv4-mapped IPv6 (`::ffff:1.2.3.4` -> `1.2.3.4`),
 * mantendo paridade com `checkRateLimit()` em `lib/cache/cache.js`.
 *
 * @param {string} ip
 * @returns {string}
 */
export function normalizeRateLimitIp(ip) {
  return String(ip ?? '').trim().replace(/^::ffff:/, '');
}

/**
 * Extrai o IP do cliente e o limite real associado a uma chave `rate_limit:*`,
 * preservando integralmente endereços IPv4, IPv4-mapped e IPv6.
 *
 * @param {string} redisKey
 * @param {Array<[string, number]>} [limits=ENDPOINT_LIMITS]
 * @returns {{ ip: string, limit: number }}
 */
export function extractIpAndLimit(redisKey, limits = ENDPOINT_LIMITS) {
  const raw = String(redisKey || '').replace(/^rate_limit:/, '');

  for (const [prefix, configuredLimit] of limits) {
    if (raw.startsWith(prefix)) {
      return {
        ip: raw.slice(prefix.length) || raw,
        limit: configuredLimit,
      };
    }
  }

  if (raw.startsWith('api:admin:')) {
    const afterAdmin = raw.slice('api:admin:'.length);
    if (isLikelyIp(afterAdmin)) {
      return { ip: afterAdmin, limit: DEFAULT_ADMIN_MAX_ATTEMPTS };
    }
    const colonIdx = afterAdmin.indexOf(':');
    if (colonIdx > 0 && afterAdmin.slice(colonIdx + 1)) {
      return {
        ip: afterAdmin.slice(colonIdx + 1),
        limit: DEFAULT_ADMIN_MAX_ATTEMPTS,
      };
    }
    return { ip: afterAdmin || raw, limit: DEFAULT_ADMIN_MAX_ATTEMPTS };
  }

  if (raw.startsWith('api:')) {
    const afterApi = raw.slice('api:'.length);
    for (let idx = afterApi.indexOf(':'); idx !== -1; idx = afterApi.indexOf(':', idx + 1)) {
      const candidate = afterApi.slice(idx + 1);
      if (isLikelyIp(candidate)) {
        return { ip: candidate, limit: DEFAULT_MAX_ATTEMPTS };
      }
    }
    const lastColon = raw.lastIndexOf(':');
    if (lastColon !== -1 && lastColon < raw.length - 1) {
      return { ip: raw.slice(lastColon + 1), limit: DEFAULT_MAX_ATTEMPTS };
    }
  }

  return { ip: raw, limit: DEFAULT_MAX_ATTEMPTS };
}
