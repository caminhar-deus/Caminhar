import { getSettings, getSetting, updateSetting, getAllSettingsRaw } from '../../lib/domain/settings.js';
import { withAuth, getAuthToken, verifyToken } from '../../lib/auth/auth.js';
import { getOrSetCache, invalidateCache, checkRateLimit } from '../../lib/cache/cache.js';
import { checkRolePermission } from '../../lib/api/permissions.js';
import { logActivity } from '../../lib/domain/audit.js';
import { z } from 'zod';
import { getClientIP, INVALID_PARAMS_MESSAGE } from '../../lib/api/helpers.js';
import { logger } from '../../lib/infra/logger.js';

const SETTINGS_CACHE_TTL = 7200; // 2 horas

/**
 * Endpoint de configurações do sistema (unificado).
 *
 * GET  /api/settings — Retorna configurações públicas
 * GET  /api/settings?key=x — Retorna configuração específica (autenticado)
 * POST /api/settings — Cria nova configuração (requer permissão Configuração de Cabeçalho)
 * PUT  /api/settings — Atualiza configuração (requer permissão Configuração de Cabeçalho)
 *
 * Query params:
 *   ?response=v1 — Formata resposta no padrão { success, data, ... } (compatível com v1)
 */
export default async function handler(req, res) {
  switch (req.method) {
    case 'GET':
      return handleGet(req, res);
    case 'POST':
      return handlePost(req, res);
    case 'PUT':
      return handlePut(req, res);
    default:
      res.setHeader('Allow', ['GET', 'POST', 'PUT']);
      return res.status(405).json({ error: 'Method Not Allowed', message: `Método ${req.method} não permitido` });
  }
}

/**
 * GET: Retorna configurações públicas ou específica (se autenticado com ?key=)
 */
async function handleGet(req, res) {
  const { key } = req.query;

  // Se tem parâmetro key, exige autenticação e permissão explícita (fail-closed)
  if (key !== undefined) {
    if (typeof key !== 'string' || key.trim().length === 0 || key.length > 100) {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
    }

    const token = getAuthToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized', message: 'Autenticação necessária' });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({ error: 'Unauthorized', message: 'Token inválido ou expirado' });
    }

    const permissionCheck = await checkRolePermission(decoded.role, 'Configuração de Cabeçalho');
    if (!permissionCheck.allowed) {
      return res.status(403).json({ error: 'Forbidden', message: 'Acesso negado - permissões insuficientes' });
    }

    res.setHeader('Cache-Control', 'no-store, private');

    try {
      const value = await getOrSetCache(`settings:${key}`, () => getSetting(key), SETTINGS_CACHE_TTL);
      if (value !== null) {
        const responseData = { success: true, data: { key, value } };
        return res.status(200).json(req.query.response === 'v1' ? { ...responseData, timestamp: new Date().toISOString() } : responseData);
      }

      // Fallback: se a configuração não existir, retorna valor padrão hardcoded
      // para garantir que endpoints que dependem de configurações (ex: site_title)
      // não quebrem durante testes e operação normal. `site_title` é a chave que
      // o painel grava e a home consome (`site_name` não tem consumidores).
      const DEFAULT_VALUES = {
        site_title: 'O Caminhar com Deus',
        site_description: 'Compartilhando mensagens de fé e esperança',
        posts_per_page: '10',
        videos_per_page: '10',
        musicas_per_page: '10',
      };

      if (Object.hasOwn(DEFAULT_VALUES, key)) {
        const responseData = { success: true, data: { key, value: DEFAULT_VALUES[key] }, fromDefault: true };
        return res.status(200).json(req.query.response === 'v1' ? { ...responseData, timestamp: new Date().toISOString() } : responseData);
      }

      return res.status(404).json({ error: 'Not Found', message: 'Configuração não encontrada' });
    } catch (error) {
      logger.error('Settings', 'Erro ao buscar configuração:', error);
      return res.status(500).json({ error: 'Internal Server Error', message: 'Erro ao buscar configuração' });
    }
  }

  // GET público (sem key) — retorna todas as configurações com rate limiting e cache
  let ip = '127.0.0.1';
  try {
    ip = getClientIP(req);

    // Verifica rate limit dentro do callback de cache para preservar latência L1 em hits
    const fetchPublicSettings = async () => {
      const isLimited = await checkRateLimit(ip, 'api:public:settings', 600, 60000);
      if (isLimited) {
        throw new Error('RATE_LIMIT_EXCEEDED');
      }
      return req.query.response === 'v1' ? await getAllSettingsRaw() : await getSettings();
    };

    const settings = req.query.response === 'v1'
      ? await getOrSetCache('settings:v1:all', fetchPublicSettings, SETTINGS_CACHE_TTL)
      : await getOrSetCache('settings:all', fetchPublicSettings, SETTINGS_CACHE_TTL);

    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');

    if (req.query.response === 'v1') {
      return res.status(200).json({ success: true, data: settings, count: settings.length, timestamp: new Date().toISOString() });
    }

    return res.status(200).json(settings);
  } catch (error) {
    if (error.message === 'RATE_LIMIT_EXCEEDED') {
      return res.status(429).json({ error: 'Too Many Requests', message: 'Muitas requisições. Tente novamente mais tarde.' });
    }
    logger.error('Settings', 'Erro ao buscar configurações', {
      error: error.message,
      stack: error.stack,
      ip,
    });
    return res.status(500).json({ error: 'Internal Server Error', message: 'Erro ao buscar configurações' });
  }
}

/**
 * POST: Cria nova configuração (requer role admin)
 */
const postSchema = z.object({
  key: z.string().min(1, { message: 'A chave (key) é obrigatória.' }),
  value: z.any().refine(v => v !== undefined && v !== null && v !== '', { message: 'O valor (value) é obrigatório.' }),
  type: z.string().optional().default('string'),
  description: z.string().optional().default(''),
});

const handlePost = withAuth(async (req, res) => {
  const permissionCheck = await checkRolePermission(req.user?.role, 'Configuração de Cabeçalho');
  if (!permissionCheck.allowed) {
    if (permissionCheck.reason === 'error') {
      logger.error('Settings', 'Falha ao verificar permissões no POST /api/settings (fail-closed):', permissionCheck.error);
    }
    return res.status(403).json({ error: 'Forbidden', message: 'Acesso negado - requer permissão: Configuração de Cabeçalho' });
  }

  const ip = getClientIP(req);
  if (await checkRateLimit(ip, 'api:admin:settings', 30, 60000)) {
    return res.status(429).json({ error: 'Too Many Requests', message: 'Muitas requisições. Tente novamente mais tarde.' });
  }

  const validation = postSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({
      error: 'Bad Request',
      message: INVALID_PARAMS_MESSAGE,
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { key, value, type = 'string', description = '' } = validation.data;

  try {
    const result = await updateSetting(key, value, type, description);

    // Invalida cache
    await invalidateCache(`settings:${key}`);
    await invalidateCache('settings:all');
    await invalidateCache('settings:v1:all');

    if (req.user?.username) {
      await logActivity(req.user.username, 'CRIAR CONFIGURAÇÃO', 'SETTINGS', null, `Configuração criada: ${key}`, ip).catch(() => {});
    }

    return res.status(201).json({ success: true, data: { key, value: result }, message: 'Configuração criada com sucesso' });
  } catch (error) {
    logger.error('Settings', 'Erro ao criar configuração:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: 'Erro ao criar configuração' });
  }
});

/**
 * PUT: Atualiza configuração existente (autenticado com permissão Configuração de Cabeçalho)
 */
const handlePut = withAuth(async (req, res) => {
  const permissionCheck = await checkRolePermission(req.user?.role, 'Configuração de Cabeçalho');
  if (!permissionCheck.allowed) {
    if (permissionCheck.reason === 'error') {
      logger.error('Settings', 'Falha ao verificar permissões no PUT /api/settings (fail-closed):', permissionCheck.error);
    }
    return res.status(403).json({ error: 'Forbidden', message: 'Acesso negado - requer permissão: Configuração de Cabeçalho' });
  }

  const ip = getClientIP(req);
  if (await checkRateLimit(ip, 'api:admin:settings', 30, 60000)) {
    return res.status(429).json({ error: 'Too Many Requests', message: 'Muitas requisições. Tente novamente mais tarde.' });
  }

  // Título e subtítulo alimentam o cabeçalho do site público: valor vazio (ou
  // só espaços) deixaria a home sem título. As demais chaves seguem aceitando
  // qualquer valor (`z.any()` — números, booleanos etc.).
  const TEXT_SETTINGS = ['site_title', 'site_subtitle'];
  const bodySchema = z.object({
    key: z.string().min(1, { message: 'A chave (key) é obrigatória.' }),
    value: z.any(),
    type: z.string().optional(),
    description: z.string().optional(),
  }).superRefine((data, ctx) => {
    if (TEXT_SETTINGS.includes(data.key) && (typeof data.value !== 'string' || data.value.trim().length === 0)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['value'], message: 'O valor não pode ficar vazio.' });
    }
  });

  const validation = bodySchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({
      error: 'Bad Request',
      message: INVALID_PARAMS_MESSAGE,
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { key, value, type, description } = validation.data;

  try {
    await updateSetting(key, value, type, description);

    // Invalida cache
    await invalidateCache(`settings:${key}`);
    await invalidateCache('settings:all');
    await invalidateCache('settings:v1:all');

    if (req.user?.username) {
      await logActivity(req.user.username, 'ATUALIZAR CONFIGURAÇÃO', 'SETTINGS', null, `Configuração atualizada: ${key}`, ip).catch(() => {});
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    logger.error('Settings', 'Erro ao atualizar configuração:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: 'Erro ao atualizar configuração' });
  }
});