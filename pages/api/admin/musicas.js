import { getPaginatedMusicas, createMusica, updateMusica, deleteMusica } from '../../../lib/domain/musicas.js';
import { updateRecords } from '../../../lib/crud/crud.js';
import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { paginate } from '../../../lib/api/pagination.js';
import { INVALID_PAGINATION_MESSAGE, INVALID_PARAMS_MESSAGE, parsePositiveInt } from '../../../lib/api/helpers.js';
import { z } from 'zod';

import { isSpotifyTrackUrl } from '../../../lib/media/spotify.js';

const isValidSpotifyUrl = (url) => {
  return isSpotifyTrackUrl(url);
};

const musicaSchema = z.object({
  titulo: z.string().min(1, 'Título é obrigatório'),
  artista: z.string().min(1, 'Artista é obrigatório'),
  descricao: z.string().max(500, 'Descrição deve ter no máximo 500 caracteres').optional().nullable(),
  url_spotify: z.string().min(1, 'URL do Spotify é obrigatória'),
  published: z.boolean().optional(),
});

const reorderItemSchema = z.object({
  id: z.number().int('ID deve ser um número inteiro').positive('ID deve ser positivo'),
  position: z.number().int('Posição deve ser um número inteiro').positive('Posição deve ser positiva'),
});

const reorderSchema = z.object({
  action: z.literal('reorder'),
  items: z.array(reorderItemSchema).min(1, 'Array de itens para reordenar não pode ser vazio'),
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

  // Lista administrativa segue a ordem de curadoria (position ASC, id ASC)
  // exigida pelo Drag & Drop 1-based de utils/reorder.js (ADR-0014).
  const result = await getPaginatedMusicas(page, limit, search, false, 'positioned');

  // 🔇 Log removido conforme plano de melhoria de logs (consulta vazava dados)
  
  return res.status(200).json(result);
}

async function handlePost(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const validation = musicaSchema.safeParse(body);
  if (!validation.success) {
    return res.status(400).json({
      message: 'Dados inválidos para criação de música',
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { titulo, artista, descricao, url_spotify, published } = validation.data;

  if (!isValidSpotifyUrl(url_spotify)) {
    return res.status(400).json({ message: 'URL do Spotify inválida. Apenas links de faixa (track) são suportados para embed.' });
  }

  const novaMusica = await createMusica({
    titulo,
    artista,
    descricao,
    url_spotify,
    published: published !== undefined ? published : false
  });

  await req.adminUtils.logActivity('CRIAR MÚSICA', novaMusica.id, `Criou a música: ${titulo}`);
  return res.status(201).json(novaMusica);
}

async function handlePut(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  // Intercepta ação customizada de reordenação em massa (Drag & Drop)
  if (body.action === 'reorder') {
    const reorderValidation = reorderSchema.safeParse(body);
    if (!reorderValidation.success) {
      return res.status(400).json({
        message: 'Dados inválidos para reordenação',
        errors: reorderValidation.error.flatten().fieldErrors,
      });
    }
    const { items } = reorderValidation.data;
    for (const item of items) {
      await updateRecords('musicas', { position: item.position }, { id: item.id });
    }
    await req.adminUtils.logActivity(
      'REORDENAR MÚSICAS',
      items[0].id,
      `Reordenou ${items.length} música${items.length > 1 ? 's' : ''}`
    );
    return res.status(200).json({ success: true, message: 'Ordem atualizada' });
  }

  // Validação para atualização: campos de texto são opcionais para permitir
  // toggle rápido de status (published) sem precisar reenviar todos os campos.
  const validation = z.object({
    id: z.number().int('ID deve ser um número inteiro').positive('ID deve ser positivo'),
    titulo: z.string().min(1, 'Título é obrigatório').optional(),
    artista: z.string().min(1, 'Artista é obrigatório').optional().nullable(),
    descricao: z.string().max(500, 'Descrição deve ter no máximo 500 caracteres').optional().nullable(),
    url_spotify: z.string().min(1, 'URL do Spotify é obrigatória').optional(),
    published: z.boolean().optional(),
  }).safeParse({
    ...body,
    id: parsePositiveInt(body.id),
  });

  if (!validation.success) {
    return res.status(400).json({
      message: 'Dados inválidos para atualização de música',
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { id, titulo, artista, descricao, url_spotify, published } = validation.data;

  // Se url_spotify foi enviado, valida; se não (ex: toggle de status), pula validação
  if (url_spotify !== undefined && !isValidSpotifyUrl(url_spotify)) {
    return res.status(400).json({ message: 'URL do Spotify inválida. Apenas links de faixa (track) são suportados para embed.' });
  }

  const musicaAtualizada = await updateMusica(id, {
    titulo,
    artista,
    descricao,
    url_spotify,
    published
  });

  if (!musicaAtualizada) {
    return res.status(404).json({ message: 'Música não encontrada' });
  }

  await req.adminUtils.logActivity('ATUALIZAR MÚSICA', id, `Atualizou a música: ${musicaAtualizada.titulo || id}`);
  return res.status(200).json(musicaAtualizada);
}

async function handleDelete(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawId = req.query?.id ?? body.id;
  if (rawId === undefined || rawId === null || rawId === '') {
    return res.status(400).json({ message: 'ID é obrigatório' });
  }

  const id = parsePositiveInt(rawId);
  if (!id) {
    return res.status(400).json({ message: 'ID inválido' });
  }

  const deletedMusica = await deleteMusica(id, { returning: ['id', 'titulo'] });

  if (!deletedMusica) {
    return res.status(404).json({ message: 'Música não encontrada' });
  }

  const tituloMusica = deletedMusica.titulo || id;
  await req.adminUtils.logActivity('EXCLUIR MÚSICA', id, `Removeu a música: ${tituloMusica}`);
  return res.status(200).json({ message: 'Música excluída com sucesso' });
}

export default createAdminHandler({
  name: 'Musica',
  permission: 'Gestão de Músicas',
  handlers: { GET: handleGet, POST: handlePost, PUT: handlePut, DELETE: handleDelete },
  rateLimit: { max: 300, window: 60000 },
  cacheKeys: 'musicas:*',
});
