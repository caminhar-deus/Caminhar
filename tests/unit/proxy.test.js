/**
 * @jest-environment node
 */
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';

jest.mock('next/server', () => ({
  NextResponse: {
    next: jest.fn(() => ({ type: 'next', status: 200 })),
    json: jest.fn((body, init = {}) => ({
      type: 'json',
      body,
      status: init.status ?? 200,
    })),
  },
}));

jest.mock('../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn(),
}));

jest.mock('../../lib/infra/logger.js', () => ({
  logger: {
    warn: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

jest.mock('../../lib/api/helpers.js', () => {
  const actual = jest.requireActual('../../lib/api/helpers.js');
  return {
    ...actual,
    resolveClientIP: jest.fn((...args) => actual.resolveClientIP(...args)),
  };
});

import { NextResponse } from 'next/server';
import { checkRateLimit } from '../../lib/cache/cache.js';
import { logger } from '../../lib/infra/logger.js';
import { UNKNOWN_IP, resolveClientIP } from '../../lib/api/helpers.js';
import { proxy, config } from '../../proxy.js';

const actualHelpers = jest.requireActual('../../lib/api/helpers.js');

/**
 * Helper to build a minimal NextRequest-like object compatible with proxy.js and fromMiddlewareRequest.
 *
 * @param {string} pathname - Request pathname (may include query string if needed in tests).
 * @param {Record<string, string>} [headersMap] - Header map.
 * @returns {object} Mock NextRequest.
 */
function createMockRequest(pathname, headersMap = {}) {
  const normalized = new Map(
    Object.entries(headersMap).map(([key, value]) => [key.toLowerCase(), value])
  );

  return {
    nextUrl: { pathname },
    headers: {
      get: (name) => normalized.get(String(name).toLowerCase()) ?? null,
    },
  };
}

describe('proxy.js — Global Next.js middleware rate limiting', () => {
  const originalTrustProxy = process.env.TRUST_PROXY;

  beforeEach(() => {
    delete process.env.TRUST_PROXY;
    NextResponse.next.mockImplementation(() => ({ type: 'next', status: 200 }));
    NextResponse.json.mockImplementation((body, init = {}) => ({
      type: 'json',
      body,
      status: init.status ?? 200,
    }));
    checkRateLimit.mockResolvedValue(false);
    resolveClientIP.mockImplementation((...args) => actualHelpers.resolveClientIP(...args));
  });

  afterEach(() => {
    if (originalTrustProxy === undefined) {
      delete process.env.TRUST_PROXY;
    } else {
      process.env.TRUST_PROXY = originalTrustProxy;
    }
  });

  it('exports config.matcher protecting only /api/auth/login', () => {
    expect(config).toEqual({
      matcher: ['/api/auth/login'],
    });
  });

  it.each(['/', '/api/posts', '/api/auth/logout', '/api/auth/login-extra'])(
    'bypasses rate limit checks for non-matching route: %s',
    async (pathname) => {
      process.env.TRUST_PROXY = '1';
      const req = createMockRequest(pathname, {
        'x-forwarded-for': '203.0.113.10',
      });

      const res = await proxy(req);

      expect(res).toEqual({ type: 'next', status: 200 });
      expect(NextResponse.next).toHaveBeenCalledTimes(1);
      expect(checkRateLimit).not.toHaveBeenCalled();
      expect(logger.warn).not.toHaveBeenCalled();
    }
  );

  it.each(['/api/auth/login', '/api/auth/login?redirect=/admin', '/api/auth/login/callback'])(
    'applies /api/auth/login rate limit policy to matching path: %s',
    async (pathname) => {
      process.env.TRUST_PROXY = '1';
      const req = createMockRequest(pathname, {
        'x-forwarded-for': '203.0.113.10',
      });

      const res = await proxy(req);

      expect(checkRateLimit).toHaveBeenCalledTimes(1);
      expect(checkRateLimit).toHaveBeenCalledWith('203.0.113.10', 'api:auth:login', 5, 60000);
      expect(logger.warn).not.toHaveBeenCalled();
      expect(res).toEqual({ type: 'next', status: 200 });
    }
  );

  it('extracts right-most trusted hop and normalizes IPv4-mapped IPv6 addresses', async () => {
    process.env.TRUST_PROXY = '1';
    const req = createMockRequest('/api/auth/login', {
      'x-forwarded-for': '198.51.100.1, ::ffff:203.0.113.45',
    });

    const res = await proxy(req);

    expect(checkRateLimit).toHaveBeenCalledWith('203.0.113.45', 'api:auth:login', 5, 60000);
    expect(res).toEqual({ type: 'next', status: 200 });
  });

  it.each([undefined, '0', 'false', 'invalid'])(
    'skips rate limit with config warning when IP is unknown and TRUST_PROXY=%p',
    async (trustProxyValue) => {
      if (trustProxyValue === undefined) {
        delete process.env.TRUST_PROXY;
      } else {
        process.env.TRUST_PROXY = trustProxyValue;
      }

      const req = createMockRequest('/api/auth/login', {
        'x-forwarded-for': '203.0.113.99',
      });

      const res = await proxy(req);

      expect(checkRateLimit).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        'Security',
        expect.stringContaining('TRUST_PROXY=não configurado')
      );
      expect(res).toEqual({ type: 'next', status: 200 });
    }
  );

  it('skips rate limit and logs configured hop count when X-Forwarded-For has fewer hops than TRUST_PROXY', async () => {
    process.env.TRUST_PROXY = '2';
    const req = createMockRequest('/api/auth/login', {
      'x-forwarded-for': '203.0.113.10',
    });

    const res = await proxy(req);

    expect(checkRateLimit).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith('Security', expect.stringContaining('TRUST_PROXY=2'));
    expect(res).toEqual({ type: 'next', status: 200 });
  });

  it('returns HTTP 429 and logs security block with User-Agent when rate limit is exceeded', async () => {
    process.env.TRUST_PROXY = '1';
    checkRateLimit.mockResolvedValueOnce(true);

    const req = createMockRequest('/api/auth/login', {
      'x-forwarded-for': '203.0.113.55',
      'user-agent': 'CustomAgent/1.0',
    });

    const res = await proxy(req);

    expect(checkRateLimit).toHaveBeenCalledWith('203.0.113.55', 'api:auth:login', 5, 60000);
    expect(logger.warn).toHaveBeenCalledWith(
      'Security',
      '⛔ Bloqueio DDoS (Rate Limit) | Rota: auth/login | IP: 203.0.113.55 | UA: CustomAgent/1.0'
    );
    expect(NextResponse.json).toHaveBeenCalledWith(
      {
        error: 'Too Many Requests',
        message: 'Muitas requisições. Tente novamente mais tarde.',
      },
      { status: 429 }
    );
    expect(res.status).toBe(429);
    expect(NextResponse.next).not.toHaveBeenCalled();
  });

  it('logs UA: Unknown in rate limit block when User-Agent header is absent', async () => {
    process.env.TRUST_PROXY = '1';
    checkRateLimit.mockResolvedValueOnce(true);

    const req = createMockRequest('/api/auth/login', {
      'x-forwarded-for': '203.0.113.56',
    });

    const res = await proxy(req);

    expect(logger.warn).toHaveBeenCalledWith(
      'Security',
      '⛔ Bloqueio DDoS (Rate Limit) | Rota: auth/login | IP: 203.0.113.56 | UA: Unknown'
    );
    expect(res.status).toBe(429);
  });

  describe('defensive untrustedForwarded branch (socketIP is null in fromMiddlewareRequest)', () => {
    // Em runtime normal do middleware, fromMiddlewareRequest define socketIP: null, tornando
    // untrustedForwarded: true inalcançável via resolveClientIP real; exercitamos a guarda defensiva via mock.
    it('logs spoofed proxy warning with UA and proceeds with resolved IP', async () => {
      resolveClientIP.mockReturnValueOnce({
        clientIP: '198.51.100.77',
        untrustedForwarded: true,
        hops: 0,
      });

      const req = createMockRequest('/api/auth/login', {
        'x-forwarded-for': '203.0.113.1',
        'user-agent': 'SpoofedUA/2.0',
      });

      const res = await proxy(req);

      expect(logger.warn).toHaveBeenCalledWith(
        'Security',
        'X-Forwarded-For divergente do socket sem TRUST_PROXY configurado (hops=0) | Rota: /api/auth/login | Cliente usado: 198.51.100.77 | UA: SpoofedUA/2.0'
      );
      expect(checkRateLimit).toHaveBeenCalledWith('198.51.100.77', 'api:auth:login', 5, 60000);
      expect(res).toEqual({ type: 'next', status: 200 });
    });

    it('logs UA: Unknown on untrustedForwarded and aborts rate limit when resolved IP is unknown', async () => {
      resolveClientIP.mockReturnValueOnce({
        clientIP: UNKNOWN_IP,
        untrustedForwarded: true,
        hops: 0,
      });

      const req = createMockRequest('/api/auth/login', {
        'x-forwarded-for': '203.0.113.1',
      });

      const res = await proxy(req);

      expect(logger.warn).toHaveBeenNthCalledWith(
        1,
        'Security',
        expect.stringContaining('UA: Unknown')
      );
      expect(logger.warn).toHaveBeenNthCalledWith(
        2,
        'Security',
        expect.stringContaining('TRUST_PROXY=não configurado')
      );
      expect(checkRateLimit).not.toHaveBeenCalled();
      expect(res).toEqual({ type: 'next', status: 200 });
    });
  });
});
