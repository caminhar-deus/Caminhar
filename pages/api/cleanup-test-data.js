import { withAuth } from '../../lib/auth/auth';
import { query } from '../../lib/infra/db';
import { checkRateLimit, invalidateCache } from '../../lib/cache/cache';
import { logActivity } from '../../lib/domain/audit';
import { getClientIP } from '../../lib/api/helpers';
import { logger } from '../../lib/infra/logger';

async function handler(req, res) {
  // Bloqueado em produção: endpoint auxiliar restrito a desenvolvimento/teste de carga
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not Found', message: 'Endpoint indisponível em produção' });
  }

  // Apenas permite DELETE
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', ['DELETE']);
    return res.status(405).json({ error: 'Method Not Allowed', message: 'Método não permitido' });
  }

  // Exige cargo administrador (ADR-0010)
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden', message: 'Apenas administradores podem limpar dados de teste' });
  }

  const ip = getClientIP(req);
  if (await checkRateLimit(ip, 'api:admin:cleanup-test-data', 10, 60000)) {
    return res.status(429).json({ error: 'Too Many Requests', message: 'Muitas requisições. Tente novamente mais tarde.' });
  }

  try {
    const result = await query("DELETE FROM posts WHERE slug LIKE 'post-carga-%'");
    await invalidateCache('posts:*').catch(() => {});
    await logActivity(
      req.user.username || 'admin',
      'LIMPAR DADOS TESTE',
      'POST',
      null,
      `Removeu ${result.rowCount || 0} post(s) de teste de carga`,
      ip
    ).catch(() => {});
    // PostgreSQL retorna rowCount em vez de changes
    return res.status(200).json({ message: 'Dados de teste limpos com sucesso', changes: result.rowCount });
  } catch (error) {
    logger.error('Cleanup', 'Erro ao limpar dados de teste:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: 'Erro ao limpar dados' });
  }
}

export default withAuth(handler);
