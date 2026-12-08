/**
 * Política de classificação das respostas do pré-aquecimento (`warm-routes`).
 *
 * Separado do script executável porque `scripts/warm-routes.js` usa
 * `import.meta.url` (que o Babel/CommonJS do Jest não consegue importar) e
 * porque a decisão "404 esperado × slug ausente × 404 do Turbopack" é o ponto
 * que precisa de teste sem subir servidor Next.js.
 *
 * @module warm-routes-policy
 */

/**
 * Slugs que **devem** responder 404 porque não existem de propósito.
 *
 * Um 404 SSR de qualquer outro slug é ausência: post do seed sumiu (reprova) ou
 * fixture de spec fora do banco (avisa) — ver `classifySlugResponse()`.
 *
 * @type {string[]}
 */
export const EXPECTED_MISSING_SLUGS = Object.freeze(['post-inexistente']);

/**
 * Detecta se um 404 é do Next.js padrão (Turbopack ENOENT) ou do SSR.
 * - Next.js 404 page: HTML com "<title>404: This page could not be found</title>"
 * - SSR notFound: JSON com `{"notFound": true}`
 * - SSR notFound (navegação): HTML contendo `_notFound`
 *
 * @param {string} text
 * @returns {boolean}
 */
export function isNextJsDefault404(text) {
  return text.includes('404: This page could not be found') ||
         text.includes('"statusCode":404') ||
         text.includes('This page could not be found');
}

/**
 * @param {string} text
 * @returns {boolean}
 */
export function isSsrNotFound(text) {
  return text.includes('"notFound":true') ||
         text.includes('"notFound": true') ||
         text.includes('_notFound');
}

/**
 * Classifica a verificação de um slug.
 *
 * - `ok`: 200, a rota existe.
 * - `expected-missing`: 404 SSR de um slug que não existe de propósito.
 * - `missing`: 404 SSR de um slug **do seed** (post sumiu do banco ou o seed
 *   não rodou) — o warm-up reprova, porque a rota real nunca foi compilada.
 * - `fixture-missing`: 404 SSR de qualquer outro slug (fixture de spec, ou
 *   `--slugs=` customizado) — o warm-up avisa, mas não reprova: esse slug não
 *   faz parte do seed de desenvolvimento e a própria spec que o usa falha.
 * - `turbopack`: 404 do Next.js (módulo não compilado) — falha do warm-up.
 * - `unknown`: 404 de tipo não identificado.
 * - `other`: qualquer outro status HTTP.
 *
 * @param {{ status: number, body?: string, slug: string, seedSlugs?: string[] }} resposta
 * @returns {'ok'|'expected-missing'|'missing'|'fixture-missing'|'turbopack'|'unknown'|'other'}
 */
export function classifySlugResponse({ status, body = '', slug, seedSlugs = [] }) {
  if (status === 200) return 'ok';
  if (status !== 404) return 'other';

  if (isSsrNotFound(body)) {
    if (EXPECTED_MISSING_SLUGS.includes(slug)) return 'expected-missing';
    return seedSlugs.includes(slug) ? 'missing' : 'fixture-missing';
  }
  if (isNextJsDefault404(body)) return 'turbopack';
  return 'unknown';
}
