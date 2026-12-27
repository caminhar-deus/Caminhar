import { describe, test, expect, beforeAll } from '@jest/globals';

import nextConfig, { parseAllowedDevOrigins } from '../../next.config.js';

/**
 * Hardening de `/uploads/*` vive em `headers()` do `next.config.js`, e não em
 * `res.setHeader` da rota `pages/api/uploads/[...path].js`.
 *
 * A ordem de execução do Next 16.4.1 é `headers` (1) → … → filesystem `public/`
 * (5) → `afterFiles` rewrites (6), e o `rewrites()` do projeto não tem chave de
 * fase. Consequências que estes testes travam:
 *
 * - Um `setHeader` na rota cobriria **só** o diretório ativo. O arquivo legado em
 *   `public/uploads/` é servido estaticamente, no passo 5, **antes** do rewrite
 *   que leva `/uploads/*` à rota — ele nunca veria o header.
 * - O CSP da aplicação é `<meta http-equiv>` (`pages/_document.js`) e, por
 *   definição, não vale para uma resposta servida como documento próprio. Sem
 *   este header, um `.svg` colocado no diretório executaria script em navegação
 *   direta, na origem do site.
 */
describe('next.config.js — hardening de /uploads/*', () => {
  let headers;

  beforeAll(async () => {
    headers = await nextConfig.headers();
  });

  const ruleFor = (source) => headers.find((r) => r.source === source);

  test('existe uma regra de headers() para /uploads/:path*', () => {
    expect(ruleFor('/uploads/:path*')).toBeDefined();
  });

  test('a regra aplica Content-Security-Policy com sandbox', () => {
    // `sandbox` é o que neutraliza execução de script; `default-src 'none'`
    // impede que a resposta carregue qualquer subrecurso. Vale para qualquer
    // arquivo que apareça no diretório, inclusive os que não são imagem.
    const csp = ruleFor('/uploads/:path*').headers.find((h) => h.key === 'Content-Security-Policy');
    expect(csp).toBeDefined();
    expect(csp.value).toBe("default-src 'none'; sandbox");
  });

  test('a regra global aplica X-Content-Type-Options: nosniff', () => {
    // Vem da regra `/(.*)`, que cobre também o caminho legado servido
    // estaticamente — por isso a rota não o repete.
    const global = ruleFor('/(.*)');
    expect(global).toBeDefined();
    const nosniff = global.headers.find((h) => h.key === 'X-Content-Type-Options');
    expect(nosniff?.value).toBe('nosniff');
  });

  test('o rewrite de /uploads/* é afterFiles (sem chave de fase)', () => {
    // Se algum dia ganhar `beforeFiles` ou `fallback`, passaria a rodar antes do
    // filesystem e a análise acima mudaria de válida para obsoleta.
    return expect(nextConfig.rewrites()).resolves.toEqual([
      { source: '/uploads/:path*', destination: '/api/uploads/:path*' },
    ]);
  });
});

describe('next.config.js — X-Content-Type-Options global (ADR-0067)', () => {
  test('somente a regra global /(.*) declara nosniff, sem exceção para /_next/*', async () => {
    // Em `next dev` (Next.js 16.5.3), o handler virtual de
    // `server/lib/router-utils/setup-dev-bundler.js:1144-1152` serve
    // `_clientMiddlewareManifest.js` como `application/json`, enquanto
    // `pages/_document.js:160-185` o emite como <script>; o `nosniff` global
    // bloqueia a execução e gera um aviso de console inerte (o `page-loader`
    // busca `_devMiddlewareManifest.json` em dev; em produção o manifesto é
    // JavaScript). Não abra exceção para `/_next/*` para silenciá-lo: o header
    // vale para toda a origem e esta guarda impede a regressão.
    const headers = await nextConfig.headers();
    const rulesWithNoSniff = headers.filter((rule) =>
      rule.headers.some((h) => h.key.toLowerCase() === 'x-content-type-options')
    );
    const declaredValues = rulesWithNoSniff.flatMap((rule) =>
      rule.headers
        .filter((h) => h.key.toLowerCase() === 'x-content-type-options')
        .map((h) => h.value)
    );

    expect(rulesWithNoSniff.map((rule) => rule.source)).toEqual(['/(.*)']);
    expect(declaredValues).toEqual(['nosniff']);
  });
});

describe('next.config.js — headers de /entrar (Google Identity Services) e CORS', () => {
  test('aplica Cross-Origin-Opener-Policy: same-origin-allow-popups na rota /entrar', async () => {
    const headers = await nextConfig.headers();
    const entrarRule = headers.find((r) => r.source === '/entrar');
    expect(entrarRule).toBeDefined();
    const coop = entrarRule.headers.find((h) => h.key === 'Cross-Origin-Opener-Policy');
    expect(coop?.value).toBe('same-origin-allow-popups');
  });

  test('aplica Content-Security-Policy com sandbox também em /api/uploads/:path*', async () => {
    const headers = await nextConfig.headers();
    const apiUploadsRule = headers.find((r) => r.source === '/api/uploads/:path*');
    expect(apiUploadsRule).toBeDefined();
    const csp = apiUploadsRule.headers.find((h) => h.key === 'Content-Security-Policy');
    expect(csp?.value).toBe("default-src 'none'; sandbox");
  });

  test('omite headers de CORS em /api/* quando ALLOWED_ORIGINS não está definido e remove blocos mortos/duplicados', async () => {
    const prev = process.env.ALLOWED_ORIGINS;
    delete process.env.ALLOWED_ORIGINS;
    try {
      const headers = await nextConfig.headers();
      expect(headers.find((r) => r.source === '/api/:path*')).toBeUndefined();
      expect(headers.find((r) => r.source === '/api/admin/:path*')).toBeUndefined();
      expect(headers.find((r) => r.source === '/api/auth/:path*')).toBeUndefined();
      expect(headers.find((r) => r.source === '/api/helper/:path*')).toBeUndefined();
    } finally {
      if (prev === undefined) delete process.env.ALLOWED_ORIGINS;
      else process.env.ALLOWED_ORIGINS = prev;
    }
  });

  test('emite /api/:path* com primeira origem válida quando ALLOWED_ORIGINS está configurado', async () => {
    const prev = process.env.ALLOWED_ORIGINS;
    process.env.ALLOWED_ORIGINS = ' https://caminhar.com.br , https://admin.caminhar.com.br ';
    try {
      const headers = await nextConfig.headers();
      const apiRule = headers.find((r) => r.source === '/api/:path*');
      expect(apiRule).toBeDefined();
      const allowOrigin = apiRule.headers.find((h) => h.key === 'Access-Control-Allow-Origin');
      expect(allowOrigin?.value).toBe('https://caminhar.com.br');
      expect(headers.find((r) => r.source === '/api/admin/:path*')).toBeUndefined();
      expect(headers.find((r) => r.source === '/api/auth/:path*')).toBeUndefined();
      expect(headers.find((r) => r.source === '/api/helper/:path*')).toBeUndefined();
    } finally {
      if (prev === undefined) delete process.env.ALLOWED_ORIGINS;
      else process.env.ALLOWED_ORIGINS = prev;
    }
  });
});

describe('next.config.js — allowedDevOrigins (túneis em next dev)', () => {
  test('retorna lista vazia quando ALLOWED_DEV_ORIGINS está ausente, vazio ou só com espaços', () => {
    expect(nextConfig.allowedDevOrigins).toBeUndefined();
    expect(parseAllowedDevOrigins(undefined)).toEqual([]);
    expect(parseAllowedDevOrigins('')).toEqual([]);
    expect(parseAllowedDevOrigins('   ,  ')).toEqual([]);
  });

  test('normaliza host simples, CSV com duplicatas/porta e URL completa com caminho', () => {
    expect(
      parseAllowedDevOrigins(
        'direct-customize-kijiji-mill.trycloudflare.com, https://direct-customize-kijiji-mill.trycloudflare.com/checkout/20, 192.168.1.10:3000'
      )
    ).toEqual(['direct-customize-kijiji-mill.trycloudflare.com', '192.168.1.10']);
  });

  test('aceita wildcards válidos de subdomínio (* e **)', () => {
    expect(parseAllowedDevOrigins('*.trycloudflare.com, **.tunnel.example.com')).toEqual([
      '*.trycloudflare.com',
      '**.tunnel.example.com',
    ]);
  });

  test('rejeita de forma fail-closed wildcards amplos, parciais ou entradas inválidas', () => {
    expect(
      parseAllowedDevOrigins(
        '*, **, *.com, a-*.trycloudflare.com, https://, invalid host!, javascript:alert(1)'
      )
    ).toEqual([]);
  });

  test('popula nextConfig.allowedDevOrigins ao importar com ALLOWED_DEV_ORIGINS configurado', async () => {
    const prev = process.env.ALLOWED_DEV_ORIGINS;
    process.env.ALLOWED_DEV_ORIGINS = 'https://meu-tunel.trycloudflare.com, *.lhr.life';
    jest.resetModules();
    try {
      const mod = await import('../../next.config.js');
      expect(mod.default.allowedDevOrigins).toEqual([
        'meu-tunel.trycloudflare.com',
        '*.lhr.life',
      ]);
    } finally {
      jest.resetModules();
      if (prev === undefined) delete process.env.ALLOWED_DEV_ORIGINS;
      else process.env.ALLOWED_DEV_ORIGINS = prev;
    }
  });
});