/** @jest-environment node */

import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from '@jest/globals';
import {
  ENDPOINT_LIMITS,
  extractIpAndLimit,
  normalizeRateLimitIp,
} from '../../../lib/api/rate-limit-keys.js';

const ROOT_DIR = process.cwd();
const DEFAULT_CHECK_RATE_LIMIT = 300;

function listJsFiles(relDir) {
  const absDir = path.join(ROOT_DIR, relDir);
  const files = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const relPath = path.posix.join(relDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listJsFiles(relPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(relPath);
    }
  }
  return files.sort();
}

function collectConfiguredRateLimitEntries() {
  const files = [...listJsFiles('pages/api'), 'proxy.js'];
  const entries = [];

  for (const relPath of files) {
    const source = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');

    const adminMatch = source.match(/createAdminHandler\(\{[\s\S]*?\}\);/);
    if (adminMatch) {
      const name = adminMatch[0].match(/name:\s*['"]([^'"]+)['"]/)?.[1];
      const maxStr = adminMatch[0].match(/rateLimit:\s*\{[^}]*max:\s*(\d+)/)?.[1];
      if (name && maxStr) {
        entries.push({
          source: relPath,
          prefix: `api:admin:${name.toLowerCase()}:`,
          limit: Number(maxStr),
        });
      }
    }

    for (const m of source.matchAll(/const\s+\w+_RATE_LIMIT\s*=\s*\{\s*key:\s*['"]([^'"]+)['"]\s*,\s*limit:\s*(\d+)/g)) {
      entries.push({
        source: relPath,
        prefix: `${m[1]}:`,
        limit: Number(m[2]),
      });
    }

    for (const m of source.matchAll(/\{\s*limit:\s*(\d+)\s*,\s*window:\s*\d+\s*,\s*key:\s*['"]([^'"]+)['"]\s*\}/g)) {
      entries.push({
        source: relPath,
        prefix: `${m[2]}:`,
        limit: Number(m[1]),
      });
    }

    for (const m of source.matchAll(/checkRateLimit\(([^;)]+)\)/g)) {
      const argsText = m[1].replace(/\s+/g, ' ').trim();
      const ternaryMatch = argsText.match(
        /^[^,]+,\s*[^?]+\?\s*['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]\s*,\s*[^?]+\?\s*(\d+)\s*:\s*(\d+)/
      );
      if (ternaryMatch) {
        entries.push({ source: relPath, prefix: `${ternaryMatch[1]}:`, limit: Number(ternaryMatch[3]) });
        entries.push({ source: relPath, prefix: `${ternaryMatch[2]}:`, limit: Number(ternaryMatch[4]) });
        continue;
      }

      const directMatch = argsText.match(/^[^,]+,\s*['"]([^'"]+)['"](?:\s*,\s*(\d+))?/);
      if (directMatch) {
        entries.push({
          source: relPath,
          prefix: `${directMatch[1]}:`,
          limit: directMatch[2] ? Number(directMatch[2]) : DEFAULT_CHECK_RATE_LIMIT,
        });
      }
    }
  }

  return entries;
}

describe('Contrato e extração de chaves de rate limit (lib/api/rate-limit-keys.js)', () => {
  it('mapeia todos os prefixos e limites reais declarados em pages/api/** e proxy.js sem duplicatas', () => {
    const seenPrefixes = new Set();
    for (const [prefix] of ENDPOINT_LIMITS) {
      expect(prefix.endsWith(':')).toBe(true);
      expect(seenPrefixes.has(prefix)).toBe(false);
      seenPrefixes.add(prefix);
    }

    // Prefixos mais específicos devem anteceder prefixos mais curtos que os contêm
    for (let i = 0; i < ENDPOINT_LIMITS.length; i += 1) {
      for (let j = i + 1; j < ENDPOINT_LIMITS.length; j += 1) {
        const earlier = ENDPOINT_LIMITS[i][0];
        const later = ENDPOINT_LIMITS[j][0];
        expect(later.startsWith(earlier) && later.length > earlier.length).toBe(false);
      }
    }

    const discovered = collectConfiguredRateLimitEntries();
    expect(discovered.length).toBeGreaterThanOrEqual(30);

    const limitByPrefix = new Map(ENDPOINT_LIMITS);
    for (const item of discovered) {
      expect(limitByPrefix.has(item.prefix)).toBe(true);
      expect(limitByPrefix.get(item.prefix)).toBe(item.limit);
    }
  });

  it('extrai IPv4, IPv4-mapped e IPv6 sem corromper o IP nem divergir em backup/user/posts', () => {
    expect(extractIpAndLimit('rate_limit:api:admin:backup:192.168.0.10')).toEqual({
      ip: '192.168.0.10',
      limit: 10,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:user:203.0.113.10')).toEqual({
      ip: '203.0.113.10',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:public:posts:list:198.51.100.2')).toEqual({
      ip: '198.51.100.2',
      limit: 300,
    });
    expect(extractIpAndLimit('rate_limit:api:public:posts:search:198.51.100.2')).toEqual({
      ip: '198.51.100.2',
      limit: 100,
    });
    expect(extractIpAndLimit('rate_limit:api:auth:login:2001:db8::1')).toEqual({
      ip: '2001:db8::1',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:backup:::ffff:198.51.100.7')).toEqual({
      ip: '::ffff:198.51.100.7',
      limit: 10,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:futuro:2001:db8::9')).toEqual({
      ip: '2001:db8::9',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:externo:2001:db8::abcd')).toEqual({
      ip: '2001:db8::abcd',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:api:scope:sub:10.0.0.1')).toEqual({
      ip: '10.0.0.1',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:10.0.0.1')).toEqual({
      ip: '10.0.0.1',
      limit: 5,
    });
  });

  it('normaliza endereços ::ffff: de forma consistente com cache.js', () => {
    expect(normalizeRateLimitIp(' ::ffff:203.0.113.5 ')).toBe('203.0.113.5');
    expect(normalizeRateLimitIp('2001:db8::1')).toBe('2001:db8::1');
    expect(normalizeRateLimitIp(null)).toBe('');
  });

  it('cobre IPv6 dual-stack (sufixo IPv4), formatos inválidos, api:admin:<ip> direto e fallbacks genéricos (5.22)', () => {
    // IPv6 dual-stack válido com sufixo IPv4 após `::`
    expect(extractIpAndLimit('rate_limit:api:custom:64:ff9b::192.0.2.128')).toEqual({
      ip: '64:ff9b::192.0.2.128',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:api:custom:64:ff9b::1:192.0.2.128')).toEqual({
      ip: '64:ff9b::1:192.0.2.128',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:api:custom:::192.0.2.128')).toEqual({
      ip: '::192.0.2.128',
      limit: 5,
    });

    // IPv6 completo (8 grupos), IPv6 com `::` à direita e ::ffff: em rota genérica
    expect(extractIpAndLimit('rate_limit:api:custom:2001:0db8:0000:0000:0000:0000:0000:0001')).toEqual({
      ip: '2001:0db8:0000:0000:0000:0000:0000:0001',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:api:custom:2001:db8::')).toEqual({
      ip: '2001:db8::',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:api:custom:::ffff:192.0.2.128')).toEqual({
      ip: '::ffff:192.0.2.128',
      limit: 5,
    });

    // IPv6 inválidos em `api:admin:<candidato>` (grupos excedentes, hex inválido, duplo `::`, > 45 chars):
    // `isLikelyIpv6` retorna false e cai no split por `:` em vez de preservar a string inteira
    expect(extractIpAndLimit('rate_limit:api:admin:1:2:3:4:5:6:7::192.0.2.128')).toEqual({
      ip: '2:3:4:5:6:7::192.0.2.128',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:64:ff9b::zzzz:192.0.2.128')).toEqual({
      ip: 'ff9b::zzzz:192.0.2.128',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:zzzz::192.0.2.128')).toEqual({
      ip: ':192.0.2.128',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:2001::db8::1')).toEqual({
      ip: ':db8::1',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:2001:zzzz::1')).toEqual({
      ip: 'zzzz::1',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:2001::zzzz')).toEqual({
      ip: ':zzzz',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:1:2:3:4::5:6:7:8')).toEqual({
      ip: '2:3:4::5:6:7:8',
      limit: 30,
    });
    expect(extractIpAndLimit(`rate_limit:api:admin:${'a:'.repeat(24)}1`)).toEqual({
      ip: `${'a:'.repeat(23)}1`,
      limit: 30,
    });

    // `api:admin:<ip>` direto sem subrecurso e fallback sem subrecurso não-IP
    expect(extractIpAndLimit('rate_limit:api:admin:203.0.113.5')).toEqual({
      ip: '203.0.113.5',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:2001:db8::5')).toEqual({
      ip: '2001:db8::5',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:semip')).toEqual({
      ip: 'semip',
      limit: 30,
    });
    expect(extractIpAndLimit('rate_limit:api:admin:')).toEqual({
      ip: 'api:admin:',
      limit: 30,
    });

    // Fallbacks genéricos `api:*` não-IP (lastColon), prefixo vazio e entrada vazia/nula
    expect(extractIpAndLimit('rate_limit:api:custom:user123')).toEqual({
      ip: 'user123',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:api:custom:2001::zzzz')).toEqual({
      ip: 'zzzz',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:api:custom:')).toEqual({
      ip: 'api:custom:',
      limit: 5,
    });
    expect(extractIpAndLimit('rate_limit:api:auth:login:')).toEqual({
      ip: 'api:auth:login:',
      limit: 5,
    });
    expect(extractIpAndLimit('')).toEqual({ ip: '', limit: 5 });
    expect(extractIpAndLimit(null)).toEqual({ ip: '', limit: 5 });
  });
});
