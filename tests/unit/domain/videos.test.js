import { jest, describe, it, expect, beforeEach } from '@jest/globals';

// Mocks para as dependências de banco e CRUD
jest.mock('../../../lib/infra/db.js', () => require('../../mocks/db-module').mockDb());

jest.mock('../../../lib/crud/crud.js', () => ({
  createRecord: jest.fn(),
  updateRecords: jest.fn(),
  deleteRecords: jest.fn(),
  raw: jest.fn((val) => ({ raw: true, value: val })),
}));

jest.mock('../../../lib/infra/logger.js', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
    success: jest.fn(),
  },
}));

// Importações do módulo sendo testado
import {
  getPaginatedVideos,
  getPublicPaginatedVideos,
  createVideo,
  updateVideo,
  deleteVideo,
  reorderVideos
} from '../../../lib/domain/videos.js';

import { query, transaction } from '../../../lib/infra/db.js';
import { createRecord, updateRecords, deleteRecords, raw } from '../../../lib/crud/crud.js';
import { logger } from '../../../lib/infra/logger.js';

describe('Domain - Vídeos (lib/domain/videos.js)', () => {
  beforeEach(() => {
    
    // Simula a transação executando o callback imediatamente, injetando um 'client' falso
    transaction.mockImplementation(async (callback) => {
      const fakeClient = { isFakeClient: true };
      return await callback(fakeClient);
    });
  });

  describe('getPaginatedVideos()', () => {
    it('deve calcular paginação e retornar dados corretamente sem busca (ordem padrão de curadoria position ASC, id ASC)', async () => {
      query
        .mockResolvedValueOnce({ rows: [{ id: 1, titulo: 'Vídeo Admin' }] }) // Retorno dos dados
        .mockResolvedValueOnce({ rows: [{ count: '20' }] });                 // Retorno do COUNT(*)

      const result = await getPaginatedVideos(2, 5); // page 2, limit 5

      expect(result.data).toEqual([{ id: 1, titulo: 'Vídeo Admin' }]);
      expect(result.pagination).toEqual({ page: 2, limit: 5, total: 20, totalPages: 4 });
      
      // Verifica ordem padrão de curadoria com desempate por id e limit/offset ($1 e $2)
      const normalizedSql = query.mock.calls[0][0].replace(/\s+/g, ' ').trim();
      expect(normalizedSql).toContain('ORDER BY position ASC, id ASC LIMIT $1 OFFSET $2');
      expect(query).toHaveBeenNthCalledWith(1, expect.any(String), [5, 5]);
      expect(query).toHaveBeenNthCalledWith(2, expect.stringContaining('SELECT COUNT(*)'), []);
    });

    it('deve incluir filtros de busca (LIKE) na query', async () => {
      query.mockResolvedValue({ rows: [{ count: '0' }] }); 
      
      await getPaginatedVideos(1, 10, 'React');
      
      // Verifica se o searchTerm '%react%' (lowercase via shared-pagination) é injetado como $1 e o limit/offset viram $2 e $3
      expect(query).toHaveBeenNthCalledWith(1, expect.stringContaining('ILIKE $1'), ['%react%', 10, 0]);
    });
  });

  describe('getPublicPaginatedVideos()', () => {
    it('deve buscar obrigatoriamente apenas vídeos publicados (published = true) e ordenar por Mais recentes (created_at DESC, id DESC) por padrão', async () => {
      query.mockResolvedValue({ rows: [] });

      await getPublicPaginatedVideos(1, 10, 'Next.js');

      // A API pública possui a cláusula fixa "published = true" além da busca e ordem padrão Mais recentes
      const normalizedSql = query.mock.calls[0][0].replace(/\s+/g, ' ').trim();
      expect(normalizedSql).toContain('WHERE published = true AND (titulo ILIKE $1 OR descricao ILIKE $1) ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3');
      expect(query).toHaveBeenNthCalledWith(1, expect.any(String), ['%next.js%', 10, 0]);
    });

    it('deve repassar cláusula orderBy personalizada (ex.: Posicionados)', async () => {
      query.mockResolvedValue({ rows: [] });

      await getPublicPaginatedVideos(1, 6, '', 'position ASC, id ASC');

      const normalizedSql = query.mock.calls[0][0].replace(/\s+/g, ' ').trim();
      expect(normalizedSql).toContain('WHERE published = true ORDER BY position ASC, id ASC LIMIT $1 OFFSET $2');
      expect(query).toHaveBeenNthCalledWith(1, expect.any(String), [6, 0]);
    });
  });

  describe('createVideo()', () => {
    it('deve buscar a posição máxima e inserir o vídeo na próxima posição (max + 1)', async () => {
      query.mockResolvedValueOnce({ rows: [{ max_pos: 5 }] }); // Maior posição atual é 5
      createRecord.mockResolvedValueOnce({ id: 10, position: 6 });

      const videoData = { titulo: 'Novo Vídeo', url_youtube: 'xyz' }; // Omite opcionais
      const result = await createVideo(videoData);

      expect(result.id).toBe(10);
      expect(createRecord).toHaveBeenCalledWith('videos', {
        titulo: 'Novo Vídeo',
        url_youtube: 'xyz',
        descricao: null,  // fallback validado
        thumbnail: null,  // fallback validado
        published: false, // fallback validado
        position: 6       // 5 + 1
      }, { client: { isFakeClient: true } });
    });
    
    it('deve atribuir posição 1 se não houver vídeos anteriores na tabela', async () => {
      query.mockResolvedValueOnce({ rows: [] }); // Tabela vazia (sem max_pos)
      createRecord.mockResolvedValueOnce({ id: 1, position: 1 });

      await createVideo({ titulo: 'Primeiro', url_youtube: 'abc' });

      expect(createRecord).toHaveBeenCalledWith('videos', expect.objectContaining({ position: 1 }), { client: { isFakeClient: true } });
    });
  });

  describe('updateVideo() e deleteVideo()', () => {
    it('deve chamar os módulos de CRUD e repassar as informações corretamente', async () => {
      updateRecords.mockResolvedValueOnce([{ id: 1, titulo: 'Editado' }]);
      deleteRecords.mockResolvedValueOnce([{ id: 1 }]);

      expect(await updateVideo(1, { titulo: 'Editado' })).toEqual({ id: 1, titulo: 'Editado' });
      expect(updateRecords).toHaveBeenCalledWith('videos', { titulo: 'Editado', updated_at: raw('CURRENT_TIMESTAMP') }, { id: 1 }, {});

      expect(await deleteVideo(1)).toEqual({ id: 1 });
      expect(deleteRecords).toHaveBeenCalledWith('videos', { id: 1 });
    });

    it('deve repassar url_youtube, descricao, thumbnail e published e omitir updated_at quando payload é vazio', async () => {
      updateRecords
        .mockResolvedValueOnce([{ id: 2, published: true }])
        .mockResolvedValueOnce([{ id: 2 }]);

      await updateVideo(2, {
        url_youtube: 'https://youtu.be/abc123',
        descricao: 'Nova descrição',
        thumbnail: 'https://img.exemplo.com/thumb.jpg',
        published: true,
      });

      expect(updateRecords).toHaveBeenLastCalledWith(
        'videos',
        {
          url_youtube: 'https://youtu.be/abc123',
          descricao: 'Nova descrição',
          thumbnail: 'https://img.exemplo.com/thumb.jpg',
          published: true,
          updated_at: raw('CURRENT_TIMESTAMP'),
        },
        { id: 2 },
        {}
      );

      await updateVideo(2, {});
      expect(updateRecords).toHaveBeenLastCalledWith('videos', {}, { id: 2 }, {});
    });
  });

  describe('reorderVideos()', () => {
    it('não deve fazer nada se o array de itens estiver vazio', async () => {
      await reorderVideos([]);
      expect(transaction).not.toHaveBeenCalled();
    });

    it('deve atualizar a posição de cada vídeo mapeado dentro de uma única transação', async () => {
      const items = [{ id: 10, position: 1 }, { id: 20, position: 2 }];
      
      await reorderVideos(items);
      
      expect(transaction).toHaveBeenCalled();
      expect(query).toHaveBeenCalledTimes(2);
      
      // Garante que a query recebeu o 'client' isolado da transação
      expect(query).toHaveBeenNthCalledWith(1, 'UPDATE videos SET position = $1 WHERE id = $2', [1, 10], { client: { isFakeClient: true } });
      expect(query).toHaveBeenNthCalledWith(2, 'UPDATE videos SET position = $1 WHERE id = $2', [2, 20], { client: { isFakeClient: true } });
    });

    it('deve logar erro com ID/posição e relançar exceção em falha parcial para acionar rollback', async () => {
      const dbFailure = new Error('Falha DB vídeo 20');
      query
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockRejectedValueOnce(dbFailure);

      await expect(
        reorderVideos([{ id: 10, position: 1 }, { id: 20, position: 2 }])
      ).rejects.toThrow('Falha DB vídeo 20');

      expect(logger.error).toHaveBeenCalledWith(
        'Videos',
        'Erro ao atualizar posição do vídeo ID 20 para posição 2:',
        dbFailure
      );
    });
  });
});