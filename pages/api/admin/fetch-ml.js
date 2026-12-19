import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { z } from 'zod';
import { logger } from '../../../lib/infra/logger.js';
import { normalizePrice } from '../../../lib/api/utils.js';

const FETCH_TIMEOUT = 8000; // 8 segundos

const urlSchema = z.object({
  url: z.string().url('URL inválida').min(1, 'URL é obrigatória'),
});

/**
 * Lojas suportadas pelo "Puxar Dados" (decisão D4 do dono, 28/10/2026).
 * O Mercado Livre consulta a API oficial apenas quando `ML_ACCESS_TOKEN` está
 * definido (ADR-0028) e usa preview HTML como fallback; Amazon e Shopee
 * dependem de leitura do HTML da página (meta tags), que pode falhar por
 * anti-bot — nesse caso o operador preenche os campos manualmente.
 */
const STORES = {
  mercadolivre: {
    hosts: ['mercadolivre.com.br', 'mercadolivre.com', 'mercadolibre.com.br', 'mercadolibre.com'],
    label: 'Mercado Livre',
  },
  amazon: {
    hosts: ['amazon.com.br', 'amazon.br'],
    label: 'Amazon',
  },
  shopee: {
    hosts: ['shopee.com.br', 'shopee.br'],
    label: 'Shopee',
  },
};

/**
 * Mensagem genérica de 500, igual à do `lib/api/adminCrudHandler.js`
 * (`GENERIC_ERROR_MESSAGE`): `error.message` cru nunca chega ao cliente.
 * O texto é literal local porque o módulo não exporta a constante.
 */
const GENERIC_ERROR_MESSAGE = 'Erro interno ao processar a solicitação.';

/**
 * Erro de negócio: mensagem amigável e intencional (ex.: anúncio inativo),
 * devolvida ao operador como está. Qualquer outro erro do `catch` vira
 * mensagem genérica — nunca `error.message` cru.
 */
class BusinessError extends Error {
  /**
   * @param {string} message - Mensagem amigável exibida ao operador.
   * @param {number} [status=502] - 502: falha ao ler a loja externa (o link é
   *   válido, o dado é que não veio). 422: bloqueio anti-bot conhecido.
   */
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

/**
 * Executa fetch com timeout via AbortController.
 */
async function fetchWithTimeout(url, options = {}, timeout = FETCH_TIMEOUT) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'pt-BR,pt;q=0.9'
};

/**
 * Headers de "link preview" para o Mercado Livre.
 *
 * Verificado em 29/10/2026: com UA de navegador a partir do servidor, a página
 * do produto responde 302 → `/gz/account-verification` (muro anti-bot, sem
 * `<title>` nem `og:*`). Com o UA de um robô de preview o ML entrega a versão
 * de compartilhamento (16 KB) com `og:title`, `og:image` e `og:description` —
 * sem preço, que é preenchido manualmente pelo operador.
 */
const LINK_PREVIEW_HEADERS = {
  'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  'Accept-Language': 'pt-BR,pt;q=0.9'
};

/**
 * Verifica se o hostname aponta para loopback, rede privada ou link-local (anti-SSRF).
 */
function isPrivateOrLocalHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '::' ||
    host === '::1' ||
    host === '0.0.0.0'
  ) {
    return true;
  }

  if (host.includes(':')) {
    if (/^(?:fc|fd)[0-9a-f]{2}:/i.test(host) || /^fe[89ab][0-9a-f]:/i.test(host)) {
      return true;
    }
    const mappedV4 = host.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (mappedV4) {
      return isPrivateOrLocalHost(mappedV4[1]);
    }
    if (/^::ffff:/i.test(host)) {
      return true;
    }
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Detecta a loja a partir da URL. Retorna { key, label, decodedUrl, trustedHost } ou null.
 */
function detectStore(rawUrl) {
  let decodedUrl;
  try {
    decodedUrl = decodeURIComponent(rawUrl);
  } catch {
    decodedUrl = rawUrl;
  }
  let parsed;
  try {
    parsed = new URL(decodedUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  if (isPrivateOrLocalHost(parsed.hostname)) {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  for (const [key, store] of Object.entries(STORES)) {
    if (store.hosts.some((h) => host === h || host.endsWith(`.${h}`))) {
      return { key, label: store.label, decodedUrl, trustedHost: true };
    }
  }

  // Compatibilidade: URL pública de host desconhecido que carrega um código MLB é
  // tratada como Mercado Livre APENAS via API oficial (`api.mercadolibre.com`),
  // nunca via scraping HTML direto (`trustedHost: false`).
  if (/MLB[-_]?\d+/i.test(decodedUrl)) {
    return { key: 'mercadolivre', label: STORES.mercadolivre.label, decodedUrl, trustedHost: false };
  }

  return null;
}

/**
 * Limpa entidades HTML comuns de títulos/descrições.
 */
function decodeHtmlEntities(text) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

const MAX_REDIRECTS = 3;
const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MB

async function readLimitedText(response, maxBytes = MAX_HTML_BYTES) {
  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength || value.length || 0;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new BusinessError('Resposta HTML da loja excedeu o limite permitido.', 502);
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock?.();
    }
    return Buffer.concat(chunks).toString('utf8');
  }

  const text = await response.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    throw new BusinessError('Resposta HTML da loja excedeu o limite permitido.', 502);
  }
  return text;
}

/**
 * Extração genérica via meta tags Open Graph do HTML da página.
 * Revalida protocolo, host não-privado e loja confiável a cada redirecionamento
 * (redirect: 'manual', máximo de 3 saltos) e limita o tamanho do corpo HTML.
 */
async function scrapeFromHtml(url, { titleCleanup, headers = BROWSER_HEADERS } = {}) {
  let currentUrl = url;
  let htmlRes = null;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const storeCheck = detectStore(currentUrl);
    if (!storeCheck || !storeCheck.trustedHost) {
      throw new BusinessError('Redirecionamento para domínio não confiável bloqueado.', 502);
    }

    htmlRes = await fetchWithTimeout(currentUrl, { headers, redirect: 'manual' });
    const status = htmlRes?.status;

    if (status >= 300 && status < 400) {
      const location = typeof htmlRes.headers?.get === 'function'
        ? htmlRes.headers.get('location')
        : htmlRes.headers?.location;
      if (!location || hop === MAX_REDIRECTS) {
        return null;
      }
      let nextUrl;
      try {
        nextUrl = new URL(location, currentUrl).href;
      } catch {
        return null;
      }
      if (/account-verification|suspicious-traffic-frontend/i.test(nextUrl)) {
        throw new BusinessError(
          'O Mercado Livre bloqueou a leitura automática deste link. Preencha nome, preço e imagem manualmente.',
          422,
        );
      }
      currentUrl = nextUrl;
      continue;
    }
    break;
  }

  if (!htmlRes || !htmlRes.ok) return null;

  const html = await readLimitedText(htmlRes, MAX_HTML_BYTES);

  // Muro anti-bot do Mercado Livre: a página responde 302 para
  // `/gz/account-verification` (assets `suspicious-traffic-frontend`). Essa
  // página não tem título nem meta tags — sem esta checagem o operador
  // recebia "anúncio inativo", que é falso. Vira erro de negócio para chegar
  // ao operador com a orientação correta.
  if (
    /account-verification|suspicious-traffic-frontend/i.test(htmlRes.url || '') ||
    /suspicious-traffic-frontend/i.test(html)
  ) {
    throw new BusinessError(
      'O Mercado Livre bloqueou a leitura automática deste link. Preencha nome, preço e imagem manualmente.',
      422,
    );
  }

  const getMeta = (prop) => {
    const m = html.match(new RegExp(`<meta[^>]+(?:property|name|itemprop)="${prop}"[^>]+content="([^"]+)"`, 'i')) ||
              html.match(new RegExp(`<meta[^>]+content="([^"]+)"[^>]+(?:property|name|itemprop)="${prop}"`, 'i'));
    return m ? m[1] : null;
  };

  let title = getMeta('og:title') || html.match(/<title>([^<]+)<\/title>/i)?.[1];
  const image = getMeta('og:image');
  const description = getMeta('og:description') || getMeta('description');
  const priceMatch = getMeta('product:price:amount') || getMeta('price');

  if (!title) return null;

  title = decodeHtmlEntities(title);
  if (titleCleanup) title = titleCleanup(title);

  // `null` (e nunca 0) quando a página não expõe preço: o preview do Mercado
  // Livre traz título, imagem e descrição, mas não traz valor. Zero seria um
  // preço falso — e passaria pela validação do formulário.
  const price = normalizePrice(priceMatch);

  return {
    title,
    price,
    images: image ? decodeHtmlEntities(image) : '',
    description: description ? decodeHtmlEntities(description) : '',
  };
}

/**
 * Coleta os códigos de anúncio (MLB…) e os user products (MLBU…) da URL.
 *
 * Armadilha do link da busca do Mercado Livre: o `wid` vem DENTRO DO
 * FRAGMENTO (`…/up/MLBU1104166422#polycard_client=…&wid=MLB2134743881`), não
 * na query string — `new URL(url).searchParams.get('wid')` devolve `null`.
 * Por isso a leitura é feita no texto bruto, antes de qualquer parse de URL.
 *
 * `MLBU…` é o "user product" (ficha/variante do vendedor) e NÃO casa com
 * `MLB[-_]?\d+`; o recurso `/user-products/{id}` só responde ao próprio
 * vendedor autenticado, então o código é coletado apenas para diagnóstico.
 *
 * @param {string} decodedUrl
 * @returns {{ itemCodes: string[], userProductCodes: string[] }}
 */
function extractMercadoLivreCodes(decodedUrl) {
  const normalize = (code) => code.replace(/[-_]/g, '').toUpperCase();

  const ordered = [];

  // Anúncio explícito (`item_id`) tem prioridade; depois o `wid` do fragmento.
  const explicitItem = decodedUrl.match(/item_id[:=](MLB[-_]?\d+)/i);
  if (explicitItem) ordered.push(normalize(explicitItem[1]));

  const widMatch = decodedUrl.match(/[?&#]wid=(MLB[-_]?\d+)/i);
  if (widMatch) ordered.push(normalize(widMatch[1]));

  // Demais códigos MLB presentes na URL (path, query ou fragmento).
  for (const code of decodedUrl.match(/MLB[-_]?\d+/gi) || []) {
    ordered.push(normalize(code));
  }

  return {
    itemCodes: [...new Set(ordered)],
    userProductCodes: [
      ...new Set((decodedUrl.match(/MLBU[-_]?\d+/gi) || []).map(normalize)),
    ],
  };
}

function warnRejectedMlToken(status) {
  logger.warn(
    'FetchML',
    `ML_ACCESS_TOKEN rejeitado pela API do Mercado Livre (HTTP ${status}); utilizando fallback de preview HTML.`
  );
}

/**
 * Mercado Livre: API (somente com token OAuth) e preview da página.
 *
 * Desde abril/2025 a API exige `Authorization: Bearer` em `/items` e
 * `/products`. Sem credencial as respostas são 403
 * (`PA_UNAUTHORIZED_RESULT_FROM_POLICIES`) e 401 (`authorization value not
 * present`) — verificado em 29/10/2026. Enquanto não houver app OAuth
 * configurado (`ML_ACCESS_TOKEN`), não gastamos requisições condenadas: o
 * caminho que funciona é o preview da página.
 */
async function fetchMercadoLivre(decodedUrl, { trustedHost = true } = {}) {
  const token = (process.env.ML_ACCESS_TOKEN || '').trim();
  const { itemCodes } = extractMercadoLivreCodes(decodedUrl);

  let foundData = null;

  if (token) {
    const authHeaders = { Authorization: `Bearer ${token}` };

    for (const id of itemCodes) {
      // 1. Tenta como um Anúncio Padrão (Item)
      const itemRes = await fetchWithTimeout(
        `https://api.mercadolibre.com/items/${id}`,
        { headers: authHeaders },
      );
      if (itemRes.ok) {
        const itemData = await itemRes.json();
        const descRes = await fetchWithTimeout(
          `https://api.mercadolibre.com/items/${id}/description`,
          { headers: authHeaders },
        );

        foundData = {
          title: itemData.title,
          price: itemData.price ?? null,
          images: itemData.pictures?.map(pic => pic.secure_url || pic.url).join('\n') || '',
          description: descRes.ok ? (await descRes.json())?.plain_text || '' : ''
        };
        break; // Sucesso
      }
      if (itemRes?.status === 401 || itemRes?.status === 403) {
        warnRejectedMlToken(itemRes.status);
        break;
      }

      // 2. Tenta como um Produto de Catálogo (Product)
      const prodRes = await fetchWithTimeout(
        `https://api.mercadolibre.com/products/${id}`,
        { headers: authHeaders },
      );
      if (prodRes.ok) {
        const prodData = await prodRes.json();
        const realItemId = prodData.buy_box_winner?.item_id;

        let description = '';
        if (realItemId) {
          const descRes = await fetchWithTimeout(
            `https://api.mercadolibre.com/items/${realItemId}/description`,
            { headers: authHeaders },
          );
          if (descRes.ok) {
            description = (await descRes.json())?.plain_text || '';
          }
        }

        foundData = {
          title: prodData.name,
          price: prodData.buy_box_winner?.price ?? null,
          images: prodData.pictures?.map(pic => pic.url).join('\n') || '',
          description
        };
        break; // Sucesso
      }
      if (prodRes?.status === 401 || prodRes?.status === 403) {
        warnRejectedMlToken(prodRes.status);
        break;
      }
    }
  }

  // 3. Preview da página: título, imagem e descrição (apenas em domínios confiáveis do ML).
  if (!foundData && trustedHost) {
    try {
      foundData = await scrapeFromHtml(decodedUrl, {
        headers: LINK_PREVIEW_HEADERS,
        titleCleanup: (title) => title.replace(/\s*\|\s*MercadoLivre.*/i, '').trim(),
      });

      if (foundData) {
        // Compatibilidade com o formato antigo: "Produto - R$ 89,90" no título
        if (foundData.price === null && foundData.title.includes(' - R$')) {
          const parts = foundData.title.split(' - R$');
          foundData.title = parts[0].trim();
          foundData.price = normalizePrice(parts[1]);
        }
      }
    } catch (scrapeErr) {
      // Bloqueio anti-bot é erro de negócio (422) e precisa chegar ao
      // operador; qualquer outra falha (rede, HTML ilegível) fica só no log.
      if (scrapeErr instanceof BusinessError) throw scrapeErr;
      logger.error('FetchML', 'Falha no fallback de scraping HTML:', scrapeErr);
    }
  }

  if (!foundData) {
    throw new BusinessError(
      'Não foi possível ler os dados deste link no Mercado Livre. Preencha nome, preço e imagem manualmente.',
    );
  }

  return foundData;
}

/**
 * Amazon e Shopee: leitura do HTML da página (meta tags Open Graph).
 * Podem falhar por anti-bot/region lock — o erro é de negócio com mensagem
 * orientando o preenchimento manual.
 */
async function fetchFromHtmlStore(storeLabel, decodedUrl, titleCleanup) {
  try {
    const foundData = await scrapeFromHtml(decodedUrl, { titleCleanup });
    if (!foundData) {
      throw new BusinessError(
        `Não foi possível ler os dados do produto na ${storeLabel} (a loja pode bloquear a leitura automática). Preencha os campos manualmente.`
      );
    }
    return foundData;
  } catch (error) {
    if (error instanceof BusinessError) throw error;
    logger.error('FetchML', `Falha ao ler HTML da ${storeLabel}:`, error);
    throw new BusinessError(
      `Não foi possível ler os dados do produto na ${storeLabel} (a loja pode bloquear a leitura automática). Preencha os campos manualmente.`
    );
  }
}

async function handlePost(req, res) {
  const validation = urlSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({
      error: 'URL inválida',
      message: 'URL de produto (Amazon, Mercado Livre ou Shopee) é obrigatória e deve ser válida.',
    });
  }

  const { url } = validation.data;
  const store = detectStore(url);

  if (!store) {
    return res.status(400).json({
      error: 'Loja não suportada',
      message: 'Use um link de produto da Amazon, Mercado Livre ou Shopee.',
    });
  }

  try {
    let foundData;
    if (store.key === 'mercadolivre') {
      foundData = await fetchMercadoLivre(store.decodedUrl, { trustedHost: store.trustedHost });
    } else if (store.key === 'amazon') {
      foundData = await fetchFromHtmlStore(store.label, store.decodedUrl, (title) =>
        title.replace(/\s*[:|]\s*Amazon.*$/i, '').trim()
      );
    } else {
      foundData = await fetchFromHtmlStore(store.label, store.decodedUrl, (title) =>
        title.replace(/\s*[|\-–]\s*Shopee.*$/i, '').trim()
      );
    }

    await req.adminUtils.logActivity(`FETCH ${store.label.toUpperCase()}`, null, `Buscou dados do produto: ${foundData.title}`);
    return res.status(200).json(foundData);
  } catch (error) {
    // Erro de negócio: mensagem amigável, devolvida como está (sem log de erro).
    if (error instanceof BusinessError) {
      return res.status(error.status).json({ error: error.message });
    }
    // Erro inesperado (ex.: `decodeURIComponent` com `%` malformado, falha de
    // `logActivity`): o detalhe cru fica só no log do servidor; o cliente
    // recebe a mensagem genérica (padrão do `adminCrudHandler.js`).
    logger.error('FetchML', 'Erro interno inesperado ao buscar dados do produto:', error);
    return res.status(500).json({ error: 'Erro interno no servidor', message: GENERIC_ERROR_MESSAGE });
  }
}

export default createAdminHandler({
  name: 'PuxarDadosProdutos',
  permission: 'Gestão de Produtos',
  allowedMethods: ['POST'],
  handlers: { POST: handlePost },
  rateLimit: { max: 30, window: 60000 },
});
