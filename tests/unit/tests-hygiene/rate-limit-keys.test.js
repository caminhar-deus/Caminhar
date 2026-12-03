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
});
