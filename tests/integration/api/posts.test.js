import { jest, describe, it, expect, beforeEach } from '@jest/globals';

import { testPublicGetEndpoint } from '../../helpers/crud-test';
import { postFactory } from '../../factories';

// Mocks declarados ANTES da importação do handler
jest.mock('../../../lib/domain/posts.js', () => ({
  getRecentPosts: jest.fn(),
}));

jest.mock('../../../lib/cache/cache.js', () => require('../../mocks/cache').mockCacheModule());

// Importa o handler
import handler from '../../../pages/api/posts.js';

// Importa as funções mockadas para controlá-las
import { getRecentPosts } from '../../../lib/domain/posts.js';
import { getOrSetCache, checkRateLimit } from '../../../lib/cache/cache.js';

// Testes padrão via abstração. A rota é GET-only, então o teste de 405
// (POST sem método permitido → 405) volta a valer sem skip.
testPublicGetEndpoint(handler, {
  resourceName: 'posts',
  path: '/api/posts',
}, ({ handler: h, createMocks: cm }) => {
  describe('Casos específicos', () => {
    beforeEach(() => {
      postFactory.resetId();
      getOrSetCache.mockImplementation(async (key, fetchFunction) => await fetchFunction());
      checkRateLimit.mockResolvedValue(false);
    });

    it('deve retornar 200 e a lista de posts com sucesso (Valores Default)', async () => {
      const mockPostsResult = {
        data: postFactory.list(2),
        pagination: { page: 1, limit: 10, total: 2, totalPages: 1 }
      };

      getRecentPosts.mockResolvedValue(mockPostsResult);

      const { req, res } = cm({ method: 'GET' });
      await h(req, res);

      expect(res._getStatusCode()).toBe(200);
      const responseData = res._getJSONData();

      expect(responseData.success).toBe(true);
      expect(responseData.data).toHaveLength(2);
      expect(getRecentPosts).toHaveBeenCalledWith(10, 1, ''); // limit, page, search
      expect(getOrSetCache).toHaveBeenCalledWith('posts:list:1:10', expect.any(Function), 7200);
      expect(checkRateLimit).toHaveBeenCalledWith(expect.any(String), 'api:public:posts:list', 300);
    });

    it('deve repassar os parâmetros de paginação e busca corretamente', async () => {
      getRecentPosts.mockResolvedValue({ data: [], pagination: {} });

      const { req, res } = cm({
        method: 'GET',
        query: { page: '3', limit: '20', search: 'teste' }
      });
      await h(req, res);

      expect(getRecentPosts).toHaveBeenCalledWith(20, 3, 'teste');
      expect(getOrSetCache).toHaveBeenCalledWith('posts:search:3:20:teste', expect.any(Function), 1800);
      expect(checkRateLimit).toHaveBeenCalledWith(expect.any(String), 'api:public:posts:search', 100);
    });

    it('deve retornar 400 se os parâmetros de paginação forem inválidos (ex: negativos ou acima de 100)', async () => {
      const { req, res } = cm({ method: 'GET', query: { page: '-1' } });
      await h(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(res._getJSONData()).toEqual({ error: 'Bad Request', message: 'Parâmetros de paginação inválidos' });
    });

    it('deve retornar 400 se o parâmetro search exceder 200 caracteres ou vier como array', async () => {
      const { req, res } = cm({ method: 'GET', query: { search: 'a'.repeat(201) } });
      await h(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(res._getJSONData()).toEqual({ error: 'Bad Request', message: 'Parâmetros inválidos.' });

      const arraySearch = cm({ method: 'GET', query: { search: ['a', 'b'] } });
      await h(arraySearch.req, arraySearch.res);
      expect(arraySearch.res._getStatusCode()).toBe(400);

      const arrayPage = cm({ method: 'GET', query: { page: ['1', '2'] } });
      await h(arrayPage.req, arrayPage.res);
      expect(arrayPage.res._getStatusCode()).toBe(400);
    });

    it('deve enviar header Allow: [GET] em respostas 405', async () => {
      const { req, res } = cm({ method: 'POST' });
      await h(req, res);
      expect(res._getStatusCode()).toBe(405);
      expect(res._getHeaders().allow).toEqual(['GET']);
    });

    it('deve retornar 500 em caso de erro interno no servidor ou banco de dados', async () => {
      getRecentPosts.mockRejectedValue(new Error('Falha no banco de dados simulada'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const { req, res } = cm({ method: 'GET' });
      await h(req, res);

      expect(res._getStatusCode()).toBe(500);
      expect(res._getJSONData()).toEqual({ error: 'Internal Server Error', message: 'Erro interno do servidor ao buscar posts' });
      consoleSpy.mockRestore();
    });
  });
});
