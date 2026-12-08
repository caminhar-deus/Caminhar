#!/usr/bin/env node
/**
 * Script de pré-aquecimento (warm-up) de rotas dinâmicas do Next.js.
 *
 * ## Problema
 *
 * O Next.js 16 com Turbopack (--turbo) apresenta um bug onde rotas dinâmicas
 * como /blog/[slug].js podem falhar com o erro:
 *
 *   "PageNotFoundError: Cannot find module for page: /blog/{slug}"
 *   code: 'ENOENT'
 *
 * Isso ocorre porque o Turbopack não compila o módulo da rota dinâmica até
 * que ela seja solicitada pela primeira vez. A página HTML retorna um 404
 * genérico do Next.js ("This page could not be found"), mesmo que:
 *   - O post exista no banco de dados
 *   - A rota de dados SSR (_next/data) funcione perfeitamente
 *   - Após compilada, a rota continue funcionando normalmente
 *
 * ## Solução
 *
 * Este script força a compilação prévia de todas as rotas dinâmicas usadas
 * nos testes, com múltiplas tentativas e diferentes estratégias de requisição.
 *
 * ## Uso
 *
 *   node scripts/warm-routes.js                              # Aquece rotas padrão dos testes
 *   node scripts/warm-routes.js --slugs a,b,c                # Aquece slugs específicos
 *   node scripts/warm-routes.js --base-url http://localhost:3000  # URL customizada
 *   node scripts/warm-routes.js --api                            # Aquece também as rotas de API públicas (aguarda o servidor)
 *   node scripts/warm-routes.js --retries 5                  # Número de tentativas (padrão: 3)
 *
 * ## Integração com Cypress
 *
 *   npm run warm-routes              # Apenas pré-aquecimento
 *   npm run cypress:run              # Pré-aquece (hook precypress:run) e executa testes
 *   npm run test:e2e                 # Pré-aquece e executa testes
 *   npm run test:e2e:record          # Pré-aquece e executa com gravação (requer CYPRESS_RECORD_KEY)
 *   npm run cypress:open             # Interface interativa (sem pré-aquecimento)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLISHED_SEED_SLUGS } from './seed-posts-data.js';
import { classifySlugResponse, isNextJsDefault404, isSsrNotFound } from './warm-routes-policy.js';

// Build ID resolvido UMA única vez, no topo do script: as fases 2 e 3 acessam
// `/_next/data/<buildId>/blog/<slug>.json`, e o segmento só é literalmente
// `development` quando o servidor vem do `next dev`. Contra um build de
// produção o caminho `development` NÃO existe (responde `{}` com HTTP 404 —
// caminho inexistente, não um 404 legítimo da rota), e essa resposta nem casa
// com os detectores do script (`isNextJsDefault404` / `isSsrNotFound`), então
// as fases viravam ruído inútil. `next dev` não grava `.next/BUILD_ID`, daí o
// fallback para `development`. Descrição vigente em `docs/PROJECT_scripts.md`
// (tabela de scripts, entrada `warm-routes.js`).
const BUILD_ID_FILE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..', '.next', 'BUILD_ID'
);
const BUILD_ID = fs.existsSync(BUILD_ID_FILE)
  ? fs.readFileSync(BUILD_ID_FILE, 'utf8').trim()
  : 'development';

const BASE_URL = (process.argv
  .find(a => a.startsWith('--base-url='))
  ?.split('=')[1] || 'http://localhost:3000').replace(/\/+$/, '');

const customSlugs = process.argv
  .find(a => a.startsWith('--slugs='))
  ?.split('=')[1];

const MAX_RETRIES = parseInt(
  process.argv.find(a => a.startsWith('--retries='))?.split('=')[1] || '3',
  10
);

// Modo API: também aquece as rotas de API públicas (cold-compile + cold start do banco)
const API_MODE = process.argv.includes('--api');

// Modo API: espera máxima pelo servidor Next.js antes de iniciar o aquecimento
const SERVER_WAIT_INTERVAL_MS = 2000;
const SERVER_WAIT_MAX_MS = 120000; // 2 minutos

/**
 * Slugs usados nos testes E2E do Cypress.
 * Extraídos de: cypress/e2e/post.cy.js e cypress/e2e/image_zoom.cy.js
 * Fixos por contrato dos specs (o flag `--slugs=` sobrescreve este default).
 * `post-inexistente` é o único 404 esperado — ver `warm-routes-policy.js`.
 */
const TEST_SLUGS = customSlugs
  ? customSlugs.split(',').map(s => s.trim())
  : ['mulher-virtuosa', 'post-inexistente'];

/**
 * Slugs publicados dos seeds oficiais (para pré-aquecer TODAS as rotas de blog).
 * Derivados de `seed-posts-data.js` — a mesma fonte usada por `seed-posts.js`;
 * incluir, renomear ou despublicar um post do seed atualiza esta lista sozinho.
 */
const SEED_SLUGS = PUBLISHED_SEED_SLUGS;

/**
 * Rotas de API públicas aquecidas no modo --api.
 * Removem o cold-compile e o cold start do banco do primeiro acesso real,
 * evitando avisos de "Slow resource" (>1000ms) no primeiro hit.
 */
const API_ROUTES = [
  '/api/settings',
  '/api/placeholder-image',
  '/api/dicas?page=1&limit=6',
  '/api/posts',
  '/api/videos',
  '/api/musicas',
  '/api/products?public=true',
  '/api/status',
];

const PAGES_ROUTES = ['/', '/blog', '/admin'];

function log(type, message) {
  const icons = { info: 'ℹ️', success: '✅', warn: '⚠️', error: '❌', skip: '⏭️', retry: '🔄' };
  const icon = icons[type] || '•';
  console.log(`${icon} [WarmRoutes] ${message}`);
}

/**
 * Detectores de 404 e a decisão "esperado × ausente" moram em
 * `scripts/warm-routes-policy.js` (módulo puro, testável sem servidor).
 */

async function warmRoute(url, retries = MAX_RETRIES) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(`${BASE_URL}${url}`, {
        signal: AbortSignal.timeout(30000),
        headers: {
          'User-Agent': 'Caminhar-Warmup/1.0',
          'Accept': 'text/html,application/json,*/*',
        },
      });

      if (response.status === 200) {
        log('success', `HTTP 200 (attempt ${attempt}/${retries}): ${url}`);
        return true;
      }

      if (response.status === 404) {
        const text = await response.text();

        // 404 legítimo do SSR (post não existe no banco)
        if (isSsrNotFound(text)) {
          log('skip', `HTTP 404 SSR notFound (attempt ${attempt}/${retries}): ${url}`);
          return true;
        }

        // 404 falso do Turbopack (módulo não compilado)
        if (isNextJsDefault404(text)) {
          if (attempt < retries) {
            log('retry', `Turbopack ENOENT (attempt ${attempt}/${retries}): ${url} — recompilando...`);
            // Pausa maior entre tentativas para dar tempo ao Turbopack
            await new Promise(resolve => setTimeout(resolve, 200 * attempt));
            continue;
          }
          log('warn', `Turbopack ENOENT persistiu após ${retries} tentativas: ${url}`);
          return false;
        }

        // Outro tipo de 404
        log('warn', `HTTP 404 desconhecido (attempt ${attempt}/${retries}): ${url}`);
        return false;
      }

      log('warn', `HTTP ${response.status} (attempt ${attempt}/${retries}): ${url}`);
      return false;

    } catch (error) {
      if (error.name === 'TimeoutError' || error.name === 'AbortError') {
        log('warn', `Timeout (attempt ${attempt}/${retries}): ${url}`);
      } else if (error.code === 'ECONNREFUSED') {
        log('error', `Conexão recusada em ${BASE_URL}. Servidor Next.js está rodando?`);
        throw error;
      } else {
        log('error', `${error.message} (attempt ${attempt}/${retries}): ${url}`);
      }
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }
  return false;
}

/**
 * Aguarda o servidor Next.js ficar disponível (modo --api).
 * Permite executar `npm run warm:api` em terminal auxiliar assim que o
 * `npm run dev` for iniciado, sem falhar por conexão recusada.
 */
async function waitForServer() {
  const startedAt = Date.now();
  while (Date.now() - startedAt < SERVER_WAIT_MAX_MS) {
    try {
      const response = await fetch(`${BASE_URL}/api/status?mode=health`, {
        signal: AbortSignal.timeout(5000),
        headers: { 'User-Agent': 'Caminhar-Warmup/1.0' },
      });
      if (response.ok) {
        log('success', `Servidor disponível em ${BASE_URL}`);
        return true;
      }
    } catch (error) {
      // Node (undici) embrulha ECONNREFUSED em "fetch failed" (cause.code)
      const connectionRefused = error.code === 'ECONNREFUSED' || error.cause?.code === 'ECONNREFUSED';
      if (connectionRefused) {
        log('info', `Servidor ainda não disponível em ${BASE_URL} — aguardando...`);
      }
    }
    await new Promise(resolve => setTimeout(resolve, SERVER_WAIT_INTERVAL_MS));
  }
  return false;
}

async function warmRoutes() {
  const allSlugs = [...new Set([...TEST_SLUGS, ...SEED_SLUGS])];

  log('info', `Iniciando pré-aquecimento de rotas em ${BASE_URL}`);
  log('info', `Slugs de teste: ${TEST_SLUGS.join(', ')}`);
  log('info', `Slugs de seed: ${SEED_SLUGS.join(', ')}`);
  log('info', `Tentativas por rota: ${MAX_RETRIES}`);

  if (API_MODE) {
    log('info', 'Modo API ativado: aquecendo também as rotas de API públicas');
  }

  // Modo API: aguarda o servidor ficar disponível antes de iniciar (dev boot)
  if (API_MODE && !(await waitForServer())) {
    log('error', `Servidor não ficou disponível em ${BASE_URL} após ${SERVER_WAIT_MAX_MS / 1000}s.`);
    process.exit(1);
  }

  let hasErrors = false;

  // Fase 1: Páginas estáticas
  log('info', '\n📄 Fase 1: Páginas estáticas');
  for (const route of PAGES_ROUTES) {
    const ok = await warmRoute(route);
    if (!ok) hasErrors = true;
  }

  // Fase 2: Rotas de dados SSR primeiro (mais leves, forçam compilação do módulo)
  log('info', '\n⚙️  Fase 2: Rotas de dados SSR (forçam compilação do [slug].js)');
  for (const slug of allSlugs) {
    await warmRoute(`/_next/data/${BUILD_ID}/blog/${slug}.json?slug=${slug}`);
  }

  // Fase 3: Rotas dinâmicas /blog/[slug] via SSR data (caminho alternativo)
  log('info', '\n🌐 Fase 3: Rotas dinâmicas /blog/[slug] via SSR data');
  for (const slug of allSlugs) {
    await warmRoute(`/_next/data/${BUILD_ID}/blog/${slug}.json?slug=${slug}`, 1);
  }

  // Fase 4: Rotas HTML completas /blog/[slug]
  log('info', '\n🏗️  Fase 4: Rotas HTML completas /blog/[slug]');
  for (const slug of allSlugs) {
    const ok = await warmRoute(`/blog/${slug}`);
    if (!ok) hasErrors = true;
  }

  // Fase 5: Verificação final dos slugs de teste e de seed
  log('info', '\n🔍 Fase 5: Verificação final dos slugs de teste e de seed');
  let allOk = true;
  for (const slug of [...new Set([...TEST_SLUGS, ...SEED_SLUGS])]) {
    const response = await fetch(`${BASE_URL}/blog/${slug}`, {
      signal: AbortSignal.timeout(15000),
      headers: { 'User-Agent': 'Caminhar-Verify/1.0' },
    });
    const body = response.status === 200 ? '' : await response.text();
    const kind = classifySlugResponse({ status: response.status, body, slug, seedSlugs: SEED_SLUGS });

    switch (kind) {
      case 'ok':
        log('success', `HTTP 200 (verificação): /blog/${slug}`);
        break;
      case 'expected-missing':
        log('skip', `HTTP 404 SSR notFound (verificação): /blog/${slug} — esperado (não existe de propósito)`);
        break;
      case 'turbopack':
        log('error', `HTTP 404 Turbopack ENOENT (verificação): /blog/${slug} — falha no pré-aquecimento`);
        allOk = false;
        hasErrors = true;
        break;
      case 'missing':
        log('error', `HTTP 404 SSR notFound (verificação): /blog/${slug} — post do seed ausente neste banco; rode \`npm run seed:all\` (idempotente)`);
        allOk = false;
        hasErrors = true;
        break;
      case 'fixture-missing':
        log('warn', `HTTP 404 SSR notFound (verificação): /blog/${slug} — slug de teste fora deste banco (não é do seed de dev; o E2E isolado semeia os próprios fixtures)`);
        allOk = false;
        break;
      case 'unknown':
        log('warn', `HTTP 404 (verificação): /blog/${slug} — tipo de 404 não identificado`);
        allOk = false;
        hasErrors = true;
        break;
      default:
        log('error', `HTTP ${response.status} (verificação): /blog/${slug} — status inesperado`);
        allOk = false;
        hasErrors = true;
    }
  }

  // Fase 6: Rotas de API públicas (somente no modo --api)
  if (API_MODE) {
    log('info', '\n🔌 Fase 6: Rotas de API públicas');
    for (const route of API_ROUTES) {
      const ok = await warmRoute(route);
      if (!ok) hasErrors = true;
    }
  }

  if (allOk) {
    log('success', '\n✅ Todas as rotas dinâmicas estão compiladas e funcionando!\n');
  } else {
    log('warn', '\n⚠️  Algumas rotas ainda podem falhar no Cypress.\n');
  }

  if (hasErrors) {
    process.exit(1);
  }
}

warmRoutes().catch((error) => {
  log('error', `Falha crítica: ${error.message}`);
  process.exit(1);
});