import { query } from '../../../lib/infra/db';
import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { paginate } from '../../../lib/api/pagination.js';
import { INVALID_PAGINATION_MESSAGE, INVALID_PARAMS_MESSAGE } from '../../../lib/api/helpers.js';
import { logger } from '../../../lib/infra/logger.js';

const AUDIT_DATE_RE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function isValidAuditDate(value) {
  if (typeof value !== 'string' || !AUDIT_DATE_RE.test(value)) {
    return false;
  }
  const [datePart] = value.split('T');
  const [yearStr, monthStr, dayStr] = datePart.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year
    || utc.getUTCMonth() + 1 !== month
    || utc.getUTCDate() !== day
  ) {
    return false;
  }
  return !Number.isNaN(Date.parse(value));
}

async function handleGet(req, res) {
  try {
    let page;
    let limit;
    let offset;
    try {
      ({ page, limit, offset } = paginate(req.query.page, req.query.limit ?? 50));
    } catch (err) {
      if (err.message === 'INVALID_PAGINATION_PARAMS') {
        return res.status(400).json({ error: 'Bad Request', message: INVALID_PAGINATION_MESSAGE });
      }
      throw err;
    }

    const { startDate, endDate } = req.query;
    if (startDate !== undefined && startDate !== '' && !isValidAuditDate(startDate)) {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
    }
    if (endDate !== undefined && endDate !== '' && !isValidAuditDate(endDate)) {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
    }

    let whereClause = '';
    const queryParams = [];
    const countParams = [];

    if (startDate || endDate) {
      const conditions = [];
      if (startDate) {
        queryParams.push(startDate);
        countParams.push(startDate);
        conditions.push(`created_at >= $${queryParams.length}`);
      }
      if (endDate) {
        queryParams.push(endDate);
        countParams.push(endDate);
        conditions.push(`created_at <= $${queryParams.length}`);
      }
      whereClause = `WHERE ${conditions.join(' AND ')}`;
    }

    queryParams.push(limit, offset);
    const limitIdx = queryParams.length - 1;
    const offsetIdx = queryParams.length;

    const countRes = await query(`SELECT COUNT(*) FROM activity_logs ${whereClause}`, countParams);
    const total = parseInt(countRes?.rows[0]?.count || '0', 10);
    const totalPages = Math.ceil(total / limit) || 1;

    const { rows } = await query(`SELECT * FROM activity_logs ${whereClause} ORDER BY created_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`, queryParams);
    // Formata user_id baseando-se no username registrado nas tabelas de logs
    const logs = rows.map(r => ({ ...r, user_id: r.username }));
    return res.status(200).json({ data: logs, pagination: { page, limit, total, totalPages } });
  } catch (e) {
    if (e.code === '42P01') {
      // Schema é responsabilidade das migrações (`npm run migrate`), não do
      // path de request: o CREATE TABLE inline foi removido (código morto — a
      // migração 006 já cria a tabela — e com entity_id INTEGER divergia da 011,
      // que converte para BIGINT).
      logger.error('Audit', 'Schema desatualizado: tabela "activity_logs" ausente. Execute "npm run migrate".', e);
      return res.status(500).json({
        error: 'Erro interno no servidor',
        message: 'Schema desatualizado: tabela "activity_logs" ausente. Execute "npm run migrate".',
      });
    }
    throw e;
  }
}

export default createAdminHandler({
  name: 'Audit',
  permission: ['Auditoria', 'Segurança'],
  allowedMethods: ['GET'],
  handlers: { GET: handleGet },
  rateLimit: { max: 30, window: 60000 },
});