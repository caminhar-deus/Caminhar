import { query } from '../../../lib/infra/db.js';
import { getPaginatedDicas } from '../../../lib/domain/dicas.js';
import { invalidateCache } from '../../../lib/cache/cache.js';
import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { paginate } from '../../../lib/api/pagination.js';
import { INVALID_PAGINATION_MESSAGE, INVALID_PARAMS_MESSAGE, parsePositiveInt } from '../../../lib/api/helpers.js';
import { z } from 'zod';

const dicaSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  content: z.string().min(1, 'Conteúdo é obrigatório'),
  published: z.boolean().optional(),
});

const dicaUpdateSchema = z.object({
  id: z.number().int('ID deve ser um número inteiro').positive('ID deve ser positivo'),
  name: z.string().min(1, 'Nome é obrigatório'),
  content: z.string().min(1, 'Conteúdo é obrigatório'),
  published: z.boolean().optional(),
});

async function handleGet(req, res) {
  // Desabilita cache para garantir que a lista administrativa esteja sempre atualizada
  res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');

  let page;
  let limit;
  try {
    ({ page, limit } = paginate(req.query.page, req.query.limit));
  } catch (err) {
    if (err.message === 'INVALID_PAGINATION_PARAMS') {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PAGINATION_MESSAGE });
    }
    throw err;
  }

  if (req.query.search !== undefined && typeof req.query.search !== 'string') {
    return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
  }
  const search = req.query.search || '';
  if (search.length > 200) {
    return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
  }

  const result = await getPaginatedDicas(page, limit, search);

  return res.status(200).json(result);
}

async function handlePost(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const validation = dicaSchema.safeParse(body);
  if (!validation.success) {
    return res.status(400).json({
      message: 'Dados inválidos para criação de dica',
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { name, content, published } = validation.data;
  const result = await query(
    'INSERT INTO dicas (name, content, published) VALUES ($1, $2, $3) RETURNING *',
    // ADR-0029: dica nasce como rascunho (default false). O form do painel
    // sempre envia o toggle; este fallback só vale para chamada direta à API
    // sem `published` no corpo.
    [name, content, published !== undefined ? published : false],
  );
  // Invalida cache público para refletir mudanças imediatamente
  await invalidateCache('dicas:public:*');
  await req.adminUtils.logActivity('CRIAR DICA', result.rows[0].id, `Criou a dica: ${name}`);
  return res.status(201).json(result.rows[0]);
}

async function handlePut(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  // Suporta atualização parcial: se faltarem campos obrigatórios,
  // busca os valores atuais do banco para fazer merge.
  if (body.id === undefined || body.id === null || body.id === '') {
    return res.status(400).json({ message: 'ID é obrigatório' });
  }
  const id = parsePositiveInt(body.id);
  if (!id) {
    return res.status(400).json({ message: 'ID inválido' });
  }

  const existing = await query('SELECT * FROM dicas WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    return res.status(404).json({ message: 'Dica não encontrada' });
  }

  const current = existing.rows[0];
  const merged = {
    id,
    name: body.name ?? current.name,
    content: body.content ?? current.content,
    published: body.published !== undefined ? body.published : current.published,
  };

  const validation = dicaUpdateSchema.safeParse(merged);
  if (!validation.success) {
    return res.status(400).json({
      message: 'Dados inválidos para atualização de dica',
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { name, content, published } = validation.data;
  const result = await query(
    'UPDATE dicas SET name = $1, content = $2, published = $3 WHERE id = $4 RETURNING *',
    [name, content, published, id],
  );
  // Invalida cache público para refletir mudanças imediatamente
  await invalidateCache('dicas:public:*');
  await req.adminUtils.logActivity('ATUALIZAR DICA', id, `Atualizou a dica: ${name}`);
  return res.status(200).json(result.rows[0]);
}

async function handleDelete(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawId = body.id ?? req.query?.id;
  if (rawId === undefined || rawId === null || rawId === '') {
    return res.status(400).json({ message: 'ID é obrigatório' });
  }
  const id = parsePositiveInt(rawId);
  if (!id) {
    return res.status(400).json({ message: 'ID inválido' });
  }
  const dicaQueryToDel = await query('SELECT name FROM dicas WHERE id = $1', [id]);
  const nameDica = dicaQueryToDel.rows[0]?.name || id;
  const delResult = await query('DELETE FROM dicas WHERE id = $1', [id]);
  if (delResult?.rowCount === 0) {
    return res.status(404).json({ message: 'Dica não encontrada' });
  }
  // Invalida cache público para refletir mudanças imediatamente
  await invalidateCache('dicas:public:*');
  await req.adminUtils.logActivity('EXCLUIR DICA', id, `Removeu a dica: ${nameDica}`);
  return res.status(200).json({ success: true });
}

export default createAdminHandler({
  name: 'Dica',
  permission: 'Gestão de Dicas',
  handlers: { GET: handleGet, POST: handlePost, PUT: handlePut, DELETE: handleDelete },
  rateLimit: { max: 30, window: 60000 },
});
