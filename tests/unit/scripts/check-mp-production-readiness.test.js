import { describe, it, expect } from '@jest/globals';
import {
  parsePreflightArgs,
  validateWebhookUrl,
  runWebhookSignatureSelfTest,
  evaluateMercadoPagoProductionReadiness,
  formatPreflightReport,
} from '../../../scripts/maintenance/check-mp-production-readiness.js';

describe('scripts/maintenance/check-mp-production-readiness.js', () => {
  it('parsePreflightArgs interpreta flags --webhook-url, --strict e --json', () => {
    expect(
      parsePreflightArgs(['--webhook-url=https://loja.exemplo.com.br/api/webhooks/mercadopago', '--strict', '--json'])
    ).toEqual({
      webhookUrl: 'https://loja.exemplo.com.br/api/webhooks/mercadopago',
      strict: true,
      json: true,
    });
  });

  it('validateWebhookUrl aceita apenas HTTPS público terminando em /api/webhooks/mercadopago', () => {
    expect(validateWebhookUrl('https://caminhar.com.br/api/webhooks/mercadopago')).toMatchObject({
      valid: true,
      errors: [],
    });

    expect(validateWebhookUrl('http://caminhar.com.br/api/webhooks/mercadopago')).toMatchObject({
      valid: false,
      errors: expect.arrayContaining([expect.stringMatching(/HTTPS/i)]),
    });

    expect(validateWebhookUrl('https://localhost:3000/api/webhooks/mercadopago')).toMatchObject({
      valid: false,
      errors: expect.arrayContaining([expect.stringMatching(/localhost/i)]),
    });

    expect(validateWebhookUrl('https://192.168.0.10/api/webhooks/mercadopago')).toMatchObject({
      valid: false,
      errors: expect.arrayContaining([expect.stringMatching(/rede privada/i)]),
    });

    expect(validateWebhookUrl('https://abc.ngrok-free.app/api/webhooks/mercadopago')).toMatchObject({
      valid: false,
      errors: expect.arrayContaining([expect.stringMatching(/túnel temporário/i)]),
    });

    expect(validateWebhookUrl('https://caminhar.com.br/outro-caminho')).toMatchObject({
      valid: false,
      errors: expect.arrayContaining([expect.stringMatching(/\/api\/webhooks\/mercadopago/)]),
    });
  });

  it('runWebhookSignatureSelfTest valida assinatura atual e rejeita replay expirado ou adulterado', () => {
    const configured = runWebhookSignatureSelfTest('chave-teste-hmac-producao');
    expect(configured).toEqual({
      ok: true,
      validAccepted: true,
      expiredRejected: true,
      tamperedRejected: true,
      usedConfiguredKey: true,
    });

    const ephemeral = runWebhookSignatureSelfTest('');
    expect(ephemeral.ok).toBe(true);
    expect(ephemeral.usedConfiguredKey).toBe(false);
  });

  it('evaluateMercadoPagoProductionReadiness valida prontidão, nunca vaza valores sensíveis e aponta bloqueadores/avisos', () => {
    const secretVal = 'segredo-super-confidencial-mp-999';
    const tokenVal = 'APP_USR-999999999-live-privado';
    const reportReady = evaluateMercadoPagoProductionReadiness({
      env: {
        NODE_ENV: 'production',
        MP_ACCESS_TOKEN: tokenVal,
        NEXT_PUBLIC_MP_PUBLIC_KEY: 'APP_USR-public-live-123',
        MP_WEBHOOK_SECRET: secretVal,
        SITE_URL: 'https://caminhar.com.br',
        TRUST_PROXY: '1',
        UPSTASH_REDIS_REST_URL: 'https://redis.upstash.io',
        UPSTASH_REDIS_REST_TOKEN: 'upstash-live-value',
        JWT_SECRET: 'jwt-secret-de-producao',
        DATABASE_URL: 'postgres://user:pass@db:5432/caminhar',
        ALLOWED_ORIGINS: 'https://caminhar.com.br',
        MP_ENABLE_DEBIT_CARD: 'false',
        NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD: 'false',
      },
    });

    expect(reportReady.ready).toBe(true);
    expect(reportReady.errors).toEqual([]);
    expect(reportReady.warnings).toEqual([]);
    expect(reportReady.debitCardEnabled).toBe(false);
    expect(reportReady.hmacSelfTest.ok).toBe(true);
    expect(reportReady.checks.map((c) => c.id)).toEqual(
      expect.arrayContaining(['runtime_env', 'allowed_origins', 'mp_credential_environment'])
    );

    const textReport = formatPreflightReport(reportReady);
    expect(textReport).not.toContain(secretVal);
    expect(textReport).not.toContain(tokenVal);
    expect(textReport).toContain('Checklist Manual Obrigatório');

    const reportBlocked = evaluateMercadoPagoProductionReadiness({
      env: {
        NODE_ENV: 'development',
        MP_ACCESS_TOKEN: 'TEST-sandbox-only',
        NEXT_PUBLIC_MP_PUBLIC_KEY: 'TEST-pub-sandbox',
        MP_WEBHOOK_SECRET: '',
        MP_ENABLE_DEBIT_CARD: 'false',
        NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD: 'true',
      },
      webhookUrl: 'http://localhost:3000/api/webhooks/mercadopago',
    });

    expect(reportBlocked.ready).toBe(false);
    expect(reportBlocked.errors.length).toBeGreaterThanOrEqual(4);
    expect(reportBlocked.warnings.some((w) => w.includes('TRUST_PROXY'))).toBe(true);
    expect(reportBlocked.warnings.some((w) => w.includes('UPSTASH_REDIS'))).toBe(true);
  });

  it('bloqueia runtime sem JWT_SECRET/DATABASE_URL e ALLOWED_ORIGINS incoerente com SITE_URL', () => {
    const report = evaluateMercadoPagoProductionReadiness({
      env: {
        NODE_ENV: 'production',
        MP_ACCESS_TOKEN: 'APP_USR-live-token',
        NEXT_PUBLIC_MP_PUBLIC_KEY: 'APP_USR-public-live',
        MP_WEBHOOK_SECRET: 'segredo-webhook',
        SITE_URL: 'https://caminhar.com.br',
        ALLOWED_ORIGINS: 'http://outra-origem.test, https://admin.caminhar.com.br',
      },
    });

    expect(report.ready).toBe(false);
    expect(report.errors).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/JWT_SECRET.*DATABASE_URL/s),
        expect.stringMatching(/ALLOWED_ORIGINS contém origem inválida/i),
        expect.stringMatching(/ALLOWED_ORIGINS não inclui a origem de SITE_URL/i),
      ])
    );

    const withoutOrigins = evaluateMercadoPagoProductionReadiness({
      env: {
        NODE_ENV: 'production',
        MP_ACCESS_TOKEN: 'APP_USR-live-token',
        NEXT_PUBLIC_MP_PUBLIC_KEY: 'APP_USR-public-live',
        MP_WEBHOOK_SECRET: 'segredo-webhook',
        SITE_URL: 'https://caminhar.com.br',
        JWT_SECRET: 'segredo-jwt',
        DATABASE_URL: 'postgres://user:pass@db:5432/caminhar',
      },
    });
    expect(withoutOrigins.ready).toBe(true);
    expect(withoutOrigins.warnings.some((w) => w.includes('ALLOWED_ORIGINS'))).toBe(true);
  });
});
