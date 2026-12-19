import { describe, it, expect, jest } from '@jest/globals';
import { validateMercadoPagoEnv, validateGoogleEnv, validateSecurityEnv, checkEnv } from '../../../scripts/check-env.js';

describe('validateMercadoPagoEnv() — scripts/check-env.js', () => {
  it('retorna lista vazia quando credenciais estão consistentes ou ausentes fora de produção', () => {
    expect(validateMercadoPagoEnv({ NODE_ENV: 'development' })).toEqual([]);
    expect(
      validateMercadoPagoEnv({
        NODE_ENV: 'production',
        MP_ACCESS_TOKEN: 'APP_USR-prod-token',
        NEXT_PUBLIC_MP_PUBLIC_KEY: 'APP_USR-prod-public-key',
        MP_WEBHOOK_SECRET: 'prod-webhook-secret',
      })
    ).toEqual([]);
  });

  it('alerta quando apenas uma das chaves (server ou public) do Mercado Pago estiver definida', () => {
    const onlyToken = validateMercadoPagoEnv({
      NODE_ENV: 'development',
      MP_ACCESS_TOKEN: 'APP_USR-123',
    });
    expect(onlyToken).toHaveLength(1);
    expect(onlyToken[0]).toMatch(/MP_ACCESS_TOKEN está definida sem NEXT_PUBLIC_MP_PUBLIC_KEY/);

    const onlyPublic = validateMercadoPagoEnv({
      NODE_ENV: 'development',
      NEXT_PUBLIC_MP_PUBLIC_KEY: 'APP_USR-pub',
    });
    expect(onlyPublic).toHaveLength(1);
    expect(onlyPublic[0]).toMatch(/NEXT_PUBLIC_MP_PUBLIC_KEY está definida sem MP_ACCESS_TOKEN/);
  });

  it('alerta quando há mistura de prefixos TEST- e APP_USR- entre token e public key', () => {
    const warnings = validateMercadoPagoEnv({
      NODE_ENV: 'development',
      MP_ACCESS_TOKEN: 'TEST-secret',
      NEXT_PUBLIC_MP_PUBLIC_KEY: 'APP_USR-public',
    });
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/prefixos incompatíveis/);

    const reverseWarnings = validateMercadoPagoEnv({
      NODE_ENV: 'development',
      MP_ACCESS_TOKEN: 'APP_USR-secret',
      NEXT_PUBLIC_MP_PUBLIC_KEY: 'TEST-public',
    });
    expect(reverseWarnings).toHaveLength(1);
    expect(reverseWarnings[0]).toMatch(/prefixos incompatíveis/);
  });

  it('alerta em NODE_ENV=production quando faltam variáveis obrigatórias de pagamento/webhook', () => {
    const warnings = validateMercadoPagoEnv({ NODE_ENV: 'production' });
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/MP_ACCESS_TOKEN/);
    expect(warnings[0]).toMatch(/NEXT_PUBLIC_MP_PUBLIC_KEY/);
    expect(warnings[0]).toMatch(/MP_WEBHOOK_SECRET/);
  });

  it('alerta em NODE_ENV=production se credenciais TEST- estiverem em uso ou se flags de débito divergirem', () => {
    const testCredsWarnings = validateMercadoPagoEnv({
      NODE_ENV: 'production',
      MP_ACCESS_TOKEN: 'TEST-token-sandbox',
      NEXT_PUBLIC_MP_PUBLIC_KEY: 'TEST-public-sandbox',
      MP_WEBHOOK_SECRET: 'prod-webhook-key',
    });
    expect(testCredsWarnings).toHaveLength(1);
    expect(testCredsWarnings[0]).toMatch(/Credenciais sandbox \(TEST-\)/i);

    const debitMismatchWarnings = validateMercadoPagoEnv({
      NODE_ENV: 'development',
      MP_ENABLE_DEBIT_CARD: 'false',
      NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD: 'true',
    });
    expect(debitMismatchWarnings).toHaveLength(1);
    expect(debitMismatchWarnings[0]).toMatch(/MP_ENABLE_DEBIT_CARD e NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD estão divergentes/);
  });
});

describe('validateGoogleEnv() — scripts/check-env.js', () => {
  it('retorna lista vazia quando variáveis Google estão ausentes ou idênticas', () => {
    expect(validateGoogleEnv({ NODE_ENV: 'production' })).toEqual([]);
    expect(
      validateGoogleEnv({
        NODE_ENV: 'production',
        GOOGLE_CLIENT_ID: '123-abc.apps.googleusercontent.com',
        NEXT_PUBLIC_GOOGLE_CLIENT_ID: '123-abc.apps.googleusercontent.com',
      })
    ).toEqual([]);
  });

  it('alerta quando GOOGLE_CLIENT_ID e NEXT_PUBLIC_GOOGLE_CLIENT_ID divergem sem expor seus valores', () => {
    const serverSecretId = '999-server-only.apps.googleusercontent.com';
    const publicId = '111-public-other.apps.googleusercontent.com';
    const warnings = validateGoogleEnv({
      NODE_ENV: 'production',
      GOOGLE_CLIENT_ID: serverSecretId,
      NEXT_PUBLIC_GOOGLE_CLIENT_ID: publicId,
    });

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/GOOGLE_AUDIENCE_MISMATCH/);
    expect(warnings[0]).not.toContain(serverSecretId);
    expect(warnings[0]).not.toContain(publicId);
  });

  it('alerta quando apenas uma das variáveis do Google OAuth está configurada', () => {
    const serverOnly = validateGoogleEnv({
      GOOGLE_CLIENT_ID: '123.apps.googleusercontent.com',
    });
    expect(serverOnly).toHaveLength(1);
    expect(serverOnly[0]).toMatch(/NEXT_PUBLIC_GOOGLE_CLIENT_ID/);

    const publicOnly = validateGoogleEnv({
      NEXT_PUBLIC_GOOGLE_CLIENT_ID: '123.apps.googleusercontent.com',
    });
    expect(publicOnly).toHaveLength(1);
    expect(publicOnly[0]).toMatch(/fallback/i);
    expect(publicOnly[0]).toMatch(/GOOGLE_CLIENT_ID/);
    expect(publicOnly[0]).not.toMatch(/GOOGLE_NOT_CONFIGURED/);
  });

  it('alerta quando Client ID tem sufixo inválido ou SITE_URL não usa HTTPS em produção (H4) sem vazar valores', () => {
    const weirdId = 'client-sem-sufixo-secreto-999';
    const suffixWarnings = validateGoogleEnv({
      NODE_ENV: 'development',
      GOOGLE_CLIENT_ID: weirdId,
      NEXT_PUBLIC_GOOGLE_CLIENT_ID: weirdId,
    });
    expect(suffixWarnings).toHaveLength(1);
    expect(suffixWarnings[0]).toMatch(/\.apps\.googleusercontent\.com/);
    expect(suffixWarnings[0]).not.toContain(weirdId);

    const httpProdWarnings = validateGoogleEnv({
      NODE_ENV: 'production',
      GOOGLE_CLIENT_ID: '123-prod.apps.googleusercontent.com',
      NEXT_PUBLIC_GOOGLE_CLIENT_ID: '123-prod.apps.googleusercontent.com',
      SITE_URL: 'http://localhost:3000',
    });
    expect(httpProdWarnings).toHaveLength(1);
    expect(httpProdWarnings[0]).toMatch(/SITE_URL.*https:\/\//i);
    expect(httpProdWarnings[0]).not.toContain('123-prod');

    expect(
      validateGoogleEnv({
        NODE_ENV: 'production',
        GOOGLE_CLIENT_ID: '123-prod.apps.googleusercontent.com',
        NEXT_PUBLIC_GOOGLE_CLIENT_ID: '123-prod.apps.googleusercontent.com',
        SITE_URL: 'https://caminhar.com.br',
      })
    ).toEqual([]);
  });

  it('alerta quando ALLOW_GOOGLE_DEV_BYPASS=true está definido em NODE_ENV=production', () => {
    const warnings = validateGoogleEnv({
      NODE_ENV: 'production',
      ALLOW_GOOGLE_DEV_BYPASS: 'true',
    });

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/ALLOW_GOOGLE_DEV_BYPASS/);
    expect(warnings[0]).toMatch(/NODE_ENV=production/);
  });
});

describe('validateSecurityEnv() — scripts/check-env.js', () => {
  it('alerta quando DISABLE_RATE_LIMIT=true está definido em NODE_ENV=production', () => {
    expect(validateSecurityEnv({ NODE_ENV: 'development', DISABLE_RATE_LIMIT: 'true' })).toEqual([]);
    const warnings = validateSecurityEnv({
      NODE_ENV: 'production',
      DISABLE_RATE_LIMIT: 'true',
    });
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/DISABLE_RATE_LIMIT=true/);
    expect(warnings[0]).toMatch(/NODE_ENV=production/);
  });
});

describe('checkEnv() — scripts/check-env.js', () => {
  it('lança erro quando DATABASE_URL ou JWT_SECRET obrigatórias estão ausentes', () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      expect(() => checkEnv({})).toThrow('Variáveis de ambiente obrigatórias não definidas');
      expect(errorSpy).toHaveBeenCalled();
    } finally {
      logSpy.mockRestore();
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });

  it('emite avisos de paridade Google via console.warn sem expor os Client IDs', () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const serverSecretId = '999-server-env.apps.googleusercontent.com';
    const publicId = '111-public-env.apps.googleusercontent.com';

    try {
      expect(() =>
        checkEnv({
          DATABASE_URL: 'postgres://user:pass@localhost:5432/caminhar',
          JWT_SECRET: 'test-secret',
          GOOGLE_CLIENT_ID: serverSecretId,
          NEXT_PUBLIC_GOOGLE_CLIENT_ID: publicId,
        })
      ).not.toThrow();

      const allWarnings = warnSpy.mock.calls.flat().join(' ');
      expect(allWarnings).toContain('GOOGLE_AUDIENCE_MISMATCH');
      expect(allWarnings).not.toContain(serverSecretId);
      expect(allWarnings).not.toContain(publicId);
    } finally {
      logSpy.mockRestore();
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });
});
