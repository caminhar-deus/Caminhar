import { getPaginatedVideos, createVideo, updateVideo, deleteVideo, reorderVideos } from '../../../lib/domain/videos.js';
import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { paginate } from '../../../lib/api/pagination.js';
import { INVALID_PAGINATION_MESSAGE, INVALID_PARAMS_MESSAGE, parsePositiveInt } from '../../../lib/api/helpers.js';
import { z } from 'zod';

// Schema de validação para garantir a integridade dos dados.
const videoSchema = z.object({
  titulo: z.string().min(1, 'Título é obrigatório'),
  url_youtube: z.string().min(1, 'URL do YouTube é obrigatória'),
  descricao: z.string().max(500, 'Descrição deve ter no máximo 500 caracteres').optional().nullable(),
  thumbnail: z.string().optional().nullable(),
  published: z.boolean().optional()
});

const youtubeUrlRegex = /^https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=[\w-]{11}|youtu\.be\/[\w-]{11})(?:[&?].*)?$/;

// Validação da reordenação em massa (Drag & Drop) — mesmo padrão dos
// endpoints de posts e músicas: ids e posições inteiros positivos (1-based).
const reorderItemSchema = z.object({
  id: z.number().int('ID deve ser um número inteiro').positive('ID deve ser positivo'),
  position: z.number().int('Posição deve ser um número inteiro').positive('Posição deve ser positiva'),
});

const reorderSchema = z.object({
  action: z.literal('reorder'),
  items: z.array(reorderItemSchema).min(1, 'Array de itens para reordenar não pode ser vazio'),
});

// Extrai a primeira mensagem de erro de validação, com fallback para erro desconhecido
// quando fieldErrors estiver vazio (ex.: erros de nível raiz do Zod).
export function getValidationMessage(validationError) {
  const fieldErrors = validationError.flatten().fieldErrors;
  return Object.values(fieldErrors)[0]?.[0] || 'Erro de validação desconhecido.';
}

async function handleGet(req, res) {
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

  const data = await getPaginatedVideos(page, limit, search);
  return res.status(200).json(data);
}

async function handlePost(req, res) {
  const validation = videoSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ message: getValidationMessage(validation.error) });
  }
  if (!youtubeUrlRegex.test(validation.data.url_youtube)) {
    return res.status(400).json({ message: 'URL do YouTube inválida' });
  }
  const newVideo = await createVideo(validation.data);
  await req.adminUtils.logActivity('CRIAR VÍDEO', newVideo.id, `Criou o vídeo: ${newVideo.titulo}`);
  return res.status(201).json(newVideo);
}

async function handlePut(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  if (body.action === 'reorder') {
    const reorderValidation = reorderSchema.safeParse(body);
    if (!reorderValidation.success) {
      return res.status(400).json({
        message: 'Dados inválidos para reordenação',
        errors: reorderValidation.error.flatten().fieldErrors,
      });
    }
    const { items } = reorderValidation.data;
    await reorderVideos(items);
    await req.adminUtils.logActivity(
      'REORDENAR VÍDEOS',
      items[0].id,
      `Reordenou ${items.length} vídeo${items.length > 1 ? 's' : ''}`
    );
    return res.status(200).json({ message: 'Ordem atualizada com sucesso' });
  }

  const { id: rawId, ...updateData } = body;
  if (rawId === undefined || rawId === null || rawId === '') {
    return res.status(400).json({ message: 'ID é obrigatório para atualização' });
  }
  const id = parsePositiveInt(rawId);
  if (!id) {
    return res.status(400).json({ message: 'ID inválido para atualização' });
  }

  const validation = videoSchema.partial().safeParse(updateData);
  if (!validation.success) {
    return res.status(400).json({ message: getValidationMessage(validation.error) });
  }

  if (validation.data.url_youtube && !youtubeUrlRegex.test(validation.data.url_youtube)) {
    return res.status(400).json({ message: 'URL do YouTube inválida' });
  }
  const updatedVideo = await updateVideo(id, validation.data);
  if (!updatedVideo) {
    return res.status(404).json({ message: 'Vídeo não encontrado' });
  }
  await req.adminUtils.logActivity('ATUALIZAR VÍDEO', id, `Atualizou o vídeo: ${updatedVideo.titulo}`);
  return res.status(200).json(updatedVideo);
}

async function handleDelete(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawId = req.query?.id ?? body.id;
  if (rawId === undefined || rawId === null || rawId === '') {
    return res.status(400).json({ message: 'ID do vídeo é obrigatório para exclusão' });
  }

  const idToDelete = parsePositiveInt(rawId);
  if (!idToDelete) {
    return res.status(400).json({ message: 'ID inválido para exclusão' });
  }
  const deletedVideo = await deleteVideo(idToDelete);
  if (!deletedVideo) {
    return res.status(404).json({ message: 'Vídeo não encontrado' });
  }
  await req.adminUtils.logActivity('EXCLUIR VÍDEO', idToDelete, `Removeu o vídeo: ${deletedVideo.titulo}`);
  return res.status(200).json({ message: 'Vídeo excluído com sucesso' });
}

export default createAdminHandler({
  name: 'Video',
  permission: 'Gestão de Vídeos',
  handlers: { GET: handleGet, POST: handlePost, PUT: handlePut, DELETE: handleDelete },
  rateLimit: { max: 300, window: 60000 },
  cacheKeys: 'public_videos:*',
});
