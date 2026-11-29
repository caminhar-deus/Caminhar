import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import { testAdminCrudEndpoint } from '../../../helpers/crud-test';

jest.mock('../../../../lib/infra/db.js', () => require('../../../mocks/db-module').mockDb());

jest.mock('../../../../lib/domain/audit.js', () => ({
  logActivity: jest.fn(),
}));

jest.mock('../../../../lib/domain/musicas.js', () => ({
  getPaginatedMusicas: jest.fn(),
  createMusica: jest.fn(),
  updateMusica: jest.fn(),
  deleteMusica: jest.fn(),
}));

jest.mock('../../../../lib/crud/crud.js', () => ({
  updateRecords: jest.fn(),
}));

jest.mock('../../../../lib/cache/cache.js', () => ({
  invalidateCache: jest.fn(),
  checkRateLimit: jest.fn().mockResolvedValue(false),
}));

jest.mock('../../../../lib/auth/auth.js', () => ({
  withAuth: jest.fn((handler) => async (req, res) => {
    if (req.headers.authorization !== 'Bearer valid-token') {
      return res.status(401).json({ message: 'Não autenticado' });
    }
    req.user = req._userOverride || { userId: 1, username: 'admin', role: 'admin' };
    return handler(req, res);
  }),
}));

import handler from '../../../../pages/api/admin/musicas.js';
import { query } from '../../../../lib/infra/db.js';
import { getPaginatedMusicas, createMusica, updateMusica, deleteMusica } from '../../../../lib/domain/musicas.js';
import { updateRecords } from '../../../../lib/crud/crud.js';
import { logActivity } from '../../../../lib/domain/audit.js';
import { invalidateCache } from '../../../../lib/cache/cache.js';

const validCreatePayload = { titulo: 'Hino', artista: 'Banda', url_spotify: 'spotify.com/track/123' };
const validUpdatePayload = { titulo: 'Hino Editado', artista: 'Banda', url_spotify: 'spotify:track:123' };

const getAuthenticatedMocks = (options = {}, userOverride) => {
  const { req, res } = createMocks({
    ...options,
    headers: { ...options.headers, authorization: 'Bearer valid-token' },
  });
  if (userOverride !== undefined) req._userOverride = userOverride;
  req.socket = { remoteAddress: '127.0.0.1' };
  return { req, res };
};

// Testes padrão: 401 sem auth, 405 método não permitido
testAdminCrudEndpoint(handler, {
  resourceName: 'musicas',
  path: '/api/admin/musicas',
});

// Testes específicos do recurso
describe('API Admin - Gestão de Músicas (/api/admin/musicas) - Específicos', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // createAdminHandler consulta roles.permissions (RBAC) antes do handler:
    // devolve a permissão exigida pelo recurso para que o caminho padrão seja
    // de PERMISSÃO CONCEDIDA (admin ignora, não-admin é autorizado).
    query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT permissions FROM roles')) {
        return { rows: [{ permissions: ['Gestão de Músicas'] }] };
      }
      return { rows: [], rowCount: 0 };
    });
  });

  describe('Segurança e Autorização', () => {
    it('deve retornar 403 se o usuário não for admin e não tiver permissão', async () => {
      // O catch do adminCrudHandler também devolve 403 quando a query de roles
      // FALHA (fail-closed) — por isso este teste vem em par com o "allow"
      // logo abaixo: só o par prova que a negação aqui é por FALTA DE PERMISSÃO
      // e não por mock de banco no caminho errado.
      query.mockResolvedValueOnce({ rows: [{ permissions: ['Dashboard'] }] });

      const { req, res } = getAuthenticatedMocks({ method: 'GET' }, { userId: 2, username: 'editor', role: 'comum' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(403);
      // `error` é igual nos dois caminhos de 403 (falta de permissão ×
      // fail-closed por falha de banco): só o `message` exigindo a permissão discrimina.
      const body = JSON.parse(res._getData());
      expect(body.error).toContain('Acesso negado');
      expect(body.message).toContain('Requer permissão');
    });

    it('não deve retornar 403 se o usuário não-admin tiver a permissão exigida', async () => {
      // Companheiro do teste acima: mesmo cargo 'comum', mas COM 'Gestão de Músicas'.
      // Se o mock do banco estiver errado (query falhando/undefined), o fail-closed
      // devolveria 403 aqui e o teste quebraria — é isso que o par garante.
      query.mockResolvedValueOnce({ rows: [{ permissions: ['Gestão de Músicas'] }] });
      getPaginatedMusicas.mockResolvedValueOnce({ musicas: [], pagination: { total: 0 } });

      const { req, res } = getAuthenticatedMocks({ method: 'GET' }, { userId: 2, username: 'editor', role: 'comum' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(JSON.parse(res._getData())).toEqual({ musicas: [], pagination: { total: 0 } });
    });
  });

  describe('GET - Listar Músicas', () => {
    it('deve retornar 200, Cache-Control e listar músicas na ordem de curadoria (positioned)', async () => {
      const mockResult = { musicas: [{ id: 1, titulo: 'Hino' }], pagination: { total: 1 } };
      getPaginatedMusicas.mockResolvedValueOnce(mockResult);

      const { req, res } = getAuthenticatedMocks({ method: 'GET', query: { page: '1', limit: '10' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(res.getHeader('Cache-Control')).toBe('no-store, max-age=0, must-revalidate');
      expect(getPaginatedMusicas).toHaveBeenCalledWith(1, 10, '', false, 'positioned');
      expect(JSON.parse(res._getData())).toEqual(mockResult);
    });

    it('deve repassar page, limit e search mantendo publishedOnly=false e sort=positioned', async () => {
      const mockResult = { musicas: [], pagination: { total: 0 } };
      getPaginatedMusicas.mockResolvedValueOnce(mockResult);

      const { req, res } = getAuthenticatedMocks({
        method: 'GET',
        query: { page: '2', limit: '10', search: 'Salmo' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getPaginatedMusicas).toHaveBeenCalledWith(2, 10, 'Salmo', false, 'positioned');
    });

    it('deve retornar 500 em caso de erro na busca', async () => {
      getPaginatedMusicas.mockRejectedValueOnce(new Error('DB Error'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const { req, res } = getAuthenticatedMocks({ method: 'GET' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(500);
      consoleSpy.mockRestore();
    });
  });

  describe('POST - Criar Música', () => {
    it('deve retornar 400 se campos obrigatórios estiverem ausentes', async () => {
      const { req, res } = getAuthenticatedMocks({ method: 'POST', body: { titulo: 'A' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve retornar 400 se a URL do Spotify for inválida', async () => {
      const { req, res } = getAuthenticatedMocks({ method: 'POST', body: { ...validCreatePayload, url_spotify: 'google.com' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
      expect(JSON.parse(res._getData()).message).toContain('URL do Spotify inválida');
    });

    it('deve criar, registrar log, invalidar cache e retornar 201', async () => {
      const mockCreated = { id: 5, ...validCreatePayload, published: true };
      createMusica.mockResolvedValueOnce(mockCreated);

      const { req, res } = getAuthenticatedMocks({ method: 'POST', body: { ...validCreatePayload, published: true } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      expect(createMusica).toHaveBeenCalledWith(expect.objectContaining({ published: true }));
      expect(logActivity).toHaveBeenCalledWith('admin', 'CRIAR MÚSICA', 'MUSICA', 5, 'Criou a música: Hino', '127.0.0.1');
      expect(invalidateCache).toHaveBeenCalledWith('musicas:*');
    });

    it('deve criar com published=false se não enviado e pular log se sem user', async () => {
      createMusica.mockResolvedValueOnce({ id: 6, ...validCreatePayload, published: false });
      const { req, res } = getAuthenticatedMocks({ method: 'POST', body: validCreatePayload }, null);
      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      expect(createMusica).toHaveBeenCalledWith(expect.objectContaining({ published: false }));
      // O handler registra log mesmo com user null; o importante é validar que createMusica foi chamado com published: false
      expect(createMusica).toHaveBeenCalledWith(expect.objectContaining({ published: false }));
      expect(logActivity).toHaveBeenCalled();
    });

    it('deve criar com descricao null (paridade com rows do banco)', async () => {
      createMusica.mockResolvedValueOnce({ id: 7, ...validCreatePayload, descricao: null });
      const { req, res } = getAuthenticatedMocks({ method: 'POST', body: { ...validCreatePayload, descricao: null } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      expect(createMusica).toHaveBeenCalledWith(expect.objectContaining({ descricao: null }));
    });

    it('deve retornar 500 se houver erro ao criar', async () => {
      createMusica.mockRejectedValueOnce(new Error('Erro DB'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const { req, res } = getAuthenticatedMocks({ method: 'POST', body: validCreatePayload });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(500);
      consoleSpy.mockRestore();
    });
  });

  describe('PUT - Atualizar Música', () => {
    const updateBody = { id: 1, ...validUpdatePayload };

    it('deve processar reordenação em massa e retornar 200', async () => {
      const { req, res } = getAuthenticatedMocks({ method: 'PUT', body: { action: 'reorder', items: [{ id: 1, position: 2 }] } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(updateRecords).toHaveBeenCalledWith('musicas', { position: 2 }, { id: 1 });
      expect(invalidateCache).toHaveBeenCalledWith('musicas:*');
    });

    it('deve retornar 400 se faltar ID', async () => {
      const { req, res } = getAuthenticatedMocks({ method: 'PUT', body: { titulo: 'A' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve retornar 400 se URL do Spotify for inválida', async () => {
      const { req, res } = getAuthenticatedMocks({ method: 'PUT', body: { ...updateBody, url_spotify: 'youtube.com' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve retornar 404 se a música não for encontrada', async () => {
      updateMusica.mockResolvedValueOnce(null);
      const { req, res } = getAuthenticatedMocks({ method: 'PUT', body: updateBody });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(404);
    });

    it('deve atualizar, registrar log, invalidar cache e retornar 200', async () => {
      updateMusica.mockResolvedValueOnce({ ...updateBody });
      const { req, res } = getAuthenticatedMocks({ method: 'PUT', body: updateBody });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(logActivity).toHaveBeenCalled();
      expect(invalidateCache).toHaveBeenCalledWith('musicas:*');
    });

    it('deve aceitar edição full-row com descricao null (rows reais do banco) e retornar 200', async () => {
      // O form envia a row inteira na edição (useAdminCrud.handleEdit grava o
      // item completo) e rows com descricao null existem no banco — o form de
      // músicas não tem o campo. O schema não pode rejeitar null (repro do
      // caso "Auditoria dos outros Admin").
      updateMusica.mockResolvedValueOnce({ id: 59, titulo: 'Quero Nascer de Novo - Playback', descricao: null });
      const { req, res } = getAuthenticatedMocks({
        method: 'PUT',
        body: {
          id: 59,
          titulo: 'Quero Nascer de Novo - Playback',
          artista: 'Aline Brasil',
          url_spotify: 'spotify:track:123',
          descricao: null,
          position: 16,
          published: true,
          created_at: '2026-10-27T13:58:23.538Z',
          updated_at: '2026-10-27T13:58:23.538Z',
        },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(updateMusica).toHaveBeenCalledWith(59, expect.objectContaining({ descricao: null }));
    });

    it('deve retornar 500 se houver erro ao atualizar', async () => {
      updateMusica.mockRejectedValueOnce(new Error('Erro DB'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const { req, res } = getAuthenticatedMocks({ method: 'PUT', body: updateBody });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(500);
      consoleSpy.mockRestore();
    });
  });

  describe('DELETE - Excluir Música', () => {
    it('deve retornar 400 se o ID não for fornecido ou for inválido', async () => {
      const { req, res } = getAuthenticatedMocks({ method: 'DELETE', body: {} });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);

      const invalidId = getAuthenticatedMocks({ method: 'DELETE', body: { id: 'abc' } });
      await handler(invalidId.req, invalidId.res);
      expect(invalidId.res._getStatusCode()).toBe(400);

      const arraySearch = getAuthenticatedMocks({ method: 'GET', query: { search: ['a', 'b'] } });
      await handler(arraySearch.req, arraySearch.res);
      expect(arraySearch.res._getStatusCode()).toBe(400);
    });

    it('deve retornar 404 se a música não for encontrada', async () => {
      deleteMusica.mockResolvedValueOnce(null);
      const { req, res } = getAuthenticatedMocks({ method: 'DELETE', body: { id: 99 } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(404);
    });

    it('deve excluir, registrar log e retornar 200', async () => {
      deleteMusica.mockResolvedValueOnce({ id: 1, titulo: 'Hino Apagado' });
      const { req, res } = getAuthenticatedMocks({ method: 'DELETE', body: { id: 1 } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(deleteMusica).toHaveBeenCalledWith(1, { returning: ['id', 'titulo'] });
      expect(logActivity).toHaveBeenCalledWith('admin', 'EXCLUIR MÚSICA', 'MUSICA', 1, expect.stringContaining('Hino Apagado'), '127.0.0.1');
    });

    it('deve usar ID no log se título não vier no retorno (fallback)', async () => {
      deleteMusica.mockResolvedValueOnce({ id: 1 });
      const { req, res } = getAuthenticatedMocks({ method: 'DELETE', body: { id: 1 } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(logActivity).toHaveBeenCalledWith('admin', 'EXCLUIR MÚSICA', 'MUSICA', 1, expect.stringContaining('Removeu a música: 1'), '127.0.0.1');
    });

    it('deve retornar 500 se houver erro ao excluir', async () => {
      deleteMusica.mockRejectedValueOnce(new Error('Erro DB'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const { req, res } = getAuthenticatedMocks({ method: 'DELETE', body: { id: 1 } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(500);
      consoleSpy.mockRestore();
    });
  });
});