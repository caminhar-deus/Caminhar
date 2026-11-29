import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { extractYoutubeId } from '../../../lib/media/youtube.js';
import { logger } from '../../../lib/infra/logger.js';
import { z } from 'zod';

const FETCH_TIMEOUT = 8000; // 8 segundos
const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
]);

const urlSchema = z.object({
  url: z.string().url('URL inválida').min(1, 'URL é obrigatória'),
});

function isOfficialYoutubeUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    return ALLOWED_YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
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

async function handlePost(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const validation = urlSchema.safeParse(body);
  if (!validation.success) {
    return res.status(400).json({
      error: 'URL inválida',
      message: 'URL do YouTube é obrigatória e deve ser válida.',
    });
  }

  const { url } = validation.data;
  const videoId = isOfficialYoutubeUrl(url) ? extractYoutubeId(url) : null;
  if (!videoId) {
    return res.status(400).json({
      error: 'URL inválida',
      message: 'Apenas URLs oficiais válidas do YouTube são suportadas.',
    });
  }

  // Constrói URL canônica para mitigar SSRF via parâmetros ou domínios arbitrários
  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`;
  const response = await fetchWithTimeout(oembedUrl);

  if (!response.ok) {
    logger.warn('FetchYouTube', `YouTube oEmbed respondeu HTTP ${response.status || 'erro'} para vídeo ${videoId}`);
    return res.status(502).json({
      error: 'Não foi possível encontrar o vídeo. Verifique se o link é válido e público.',
    });
  }

  const data = await response.json();

  await req.adminUtils.logActivity('FETCH YOUTUBE', null, `Buscou dados do vídeo: ${data.title}`);
  return res.status(200).json({ title: data.title || '' });
}

export default createAdminHandler({
  name: 'YouTube',
  permission: 'Gestão de Vídeos',
  allowedMethods: ['POST'],
  handlers: { POST: handlePost },
  rateLimit: { max: 30, window: 60000 },
});
