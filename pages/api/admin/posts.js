import { getPaginatedPosts, createPost, updatePost, deletePost } from '../../../lib/domain/posts.js';
import { updateRecords } from '../../../lib/crud/crud.js';
import { query } from '../../../lib/infra/db.js';
import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { paginate } from '../../../lib/api/pagination.js';
import { INVALID_PAGINATION_MESSAGE, INVALID_PARAMS_MESSAGE, parsePositiveInt } from '../../../lib/api/helpers.js';
import { z } from 'zod';

// Schemas de validação com Zod
const postCreateSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório'),
  slug: z.string().min(1, 'Slug é obrigatório'),
  excerpt: z.string().optional().nullable(),
  content: z.string().optional().nullable(),
  image_url: z.string().refine(val =>
    !val || val === '' || val.startsWith('http') || val.startsWith('/'), {
    message: 'A URL da imagem deve ser um link completo (https://...) ou um caminho local válido (/uploads/...).'
  }).optional().nullable(),
  published: z.boolean().optional(),
  category_ids: z.array(z.number().int().positive()).optional(),
});

const postUpdateDataSchema = z.object({
  title: z.string().min(1, 'Título não pode ser vazio').optional(),
  slug: z.string().min(1, 'Slug não pode ser vazio').optional(),
  excerpt: z.string().optional().nullable(),
  content: z.string().optional().nullable(),
  image_url: z.string().refine(val =>
    !val || val === '' || val.startsWith('http') || val.startsWith('/'), {
    message: 'A URL da imagem deve ser um link completo (https://...) ou um caminho local válido (/uploads/...).'
  }).optional().nullable(),
  published: z.boolean().optional(),
  category_ids: z.array(z.number().int().positive()).optional(),
});

const reorderItemSchema = z.object({
  id: z.number().int('ID do item deve ser um número inteiro').positive('ID do item deve ser positivo'),
  position: z.number().int('Posição deve ser um número inteiro').positive('Posição deve ser positiva'),
});

const reorderSchema = z.object({
  action: z.literal('reorder'),
  items: z.array(reorderItemSchema).min(1, 'Array de itens para reordenar não pode ser vazio'),
});

async function handleGet(req, res) {
  // Garante que a lista do admin esteja sempre atualizada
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

  const result = await getPaginatedPosts(page, limit, search);

  return res.status(200).json(result);
}

async function handlePost(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const validationResult = postCreateSchema.safeParse(body);
  if (!validationResult.success) {
    return res.status(400).json({
      message: 'Dados inválidos para criação de post',
      errors: validationResult.error.flatten().fieldErrors
    });
  }
  const { title, slug, excerpt, content, image_url, published, category_ids } = validationResult.data;

  try {
    const newPost = await createPost({ title, slug, excerpt, content, image_url, published, category_ids });

    await req.adminUtils.logActivity('CRIAR POST', newPost.id, `Criou o artigo: ${title}`);
    return res.status(201).json(newPost);
  } catch (error) {
    // Erros de categoria são do cliente (payload inválido), não do servidor
    if (error?.code === 'INVALID_CATEGORY_ID') {
      return res.status(400).json({
        message: error.message,
        errors: { category_ids: [error.message] }
      });
    }
    throw error;
  }
}

async function handlePut(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  // Intercepta ação customizada de reordenação em massa (Drag & Drop)
  if (body.action === 'reorder') {
    const reorderValidation = reorderSchema.safeParse(body);
    if (!reorderValidation.success) {
      return res.status(400).json({
        message: 'Dados inválidos para reordenação',
        errors: reorderValidation.error.flatten().fieldErrors
      });
    }
    const { items } = reorderValidation.data;
    for (const item of items) {
      await updateRecords('posts', { position: item.position }, { id: item.id });
    }
    await req.adminUtils.logActivity(
      'REORDENAR POSTS',
      items[0].id,
      `Reordenou ${items.length} artigo${items.length > 1 ? 's' : ''}`
    );
    return res.status(200).json({ success: true, message: 'Ordem atualizada' });
  }

  // Validação de entrada para ID
  const { id } = body;
  if (id === undefined || id === null || id === '') {
    return res.status(400).json({ message: 'ID do post é obrigatório para atualização' });
  }
  const postId = parsePositiveInt(id);
  if (!postId) {
    return res.status(400).json({ message: 'ID inválido para atualização de post' });
  }

  const updateDataValidation = postUpdateDataSchema.safeParse(body);
  if (!updateDataValidation.success) {
    return res.status(400).json({ message: 'Dados inválidos para atualização de post', errors: updateDataValidation.error.flatten().fieldErrors });
  }
  const updatePayload = updateDataValidation.data;

  if (Object.keys(updatePayload).length === 0) {
    return res.status(400).json({ message: 'Nenhum dado fornecido para atualização' });
  }

  try {
    const updatedPost = await updatePost(postId, updatePayload);
    if (!updatedPost) {
      return res.status(404).json({ message: 'Post não encontrado' });
    }

    await req.adminUtils.logActivity('ATUALIZAR POST', postId, `Atualizou o artigo: ${updatedPost.title}`);
    return res.status(200).json(updatedPost);
  } catch (error) {
    // Erros de categoria são do cliente (payload inválido), não do servidor
    if (error?.code === 'INVALID_CATEGORY_ID') {
      return res.status(400).json({
        message: error.message,
        errors: { category_ids: [error.message] }
      });
    }
    throw error;
  }
}

async function handleDelete(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawId = body.id ?? req.query?.id;
  if (rawId === undefined || rawId === null || rawId === '') {
    return res.status(400).json({ message: 'ID do post é obrigatório' });
  }
  const id = parsePositiveInt(rawId);
  if (!id) {
    return res.status(400).json({ message: 'ID inválido para exclusão de post' });
  }

  const postQueryToDel = await query('SELECT title FROM posts WHERE id = $1', [id]);
  const titlePost = postQueryToDel.rows[0]?.title || id;

  const deleted = await deletePost(id);
  if (!deleted) {
    return res.status(404).json({ message: 'Post não encontrado' });
  }

  await req.adminUtils.logActivity('EXCLUIR POST', id, `Removeu o artigo: ${titlePost}`);
  return res.status(200).json({ success: true });
}

export default createAdminHandler({
  name: 'Post',
  permission: 'Posts/Artigos',
  handlers: { GET: handleGet, POST: handlePost, PUT: handlePut, DELETE: handleDelete },
  rateLimit: { max: 300, window: 60000 },
  cacheKeys: 'posts:*',
});
