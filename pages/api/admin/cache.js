import { clearAllCache, getCacheMetrics } from '../../../lib/cache/cache';
import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { logger } from '../../../lib/infra/logger.js';

async function handleGet(req, res) {
  const metrics = getCacheMetrics();
  return res.status(200).json(metrics);
}

async function handleClear(req, res) {
  // Limpeza do Cache (confirmação explícita para evitar FLUSHDB acidental)
  const result = await clearAllCache({ confirm: true });
  if (result && result.success === false) {
    logger.error('Cache', 'Falha ao limpar cache Redis:', result.error);
    return res.status(503).json({
      success: false,
      error: 'Service Unavailable',
      message: 'Não foi possível limpar o cache Redis no momento.',
    });
  }

  await req.adminUtils.logActivity('LIMPAR CACHE', null, 'Cache limpo manualmente');
  return res.status(200).json({
    success: true,
    message: 'Cache do Redis limpo com sucesso (FLUSHDB).',
    timestamp: new Date().toISOString(),
  });
}

export default createAdminHandler({
  name: 'Cache',
  requireAdmin: true,
  allowedMethods: ['GET', 'POST', 'DELETE'],
  handlers: { GET: handleGet, POST: handleClear, DELETE: handleClear },
  rateLimit: { max: 10, window: 60000 },
});