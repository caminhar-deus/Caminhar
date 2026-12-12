import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import { userFactory } from '../../factories';

// Mocks declarados ANTES da importação do handler
jest.mock('../../../lib/domain/products.js', () => ({
  getPaginatedProducts: jest.fn(),
  getAllProducts: jest.fn(),
  createProduct: jest.fn(),
  updateProduct: jest.fn(),
  deleteProduct: jest.fn(),
  getProductCategories: jest.fn(),
  normalizePrice: jest.fn((v) => jest.requireActual('../../../lib/api/utils.js').normalizePrice(v)),
}));

// O branch de reordenação do PUT usa updateRecords('products', ...)
jest.mock('../../../lib/crud/crud.js', () => ({
  updateRecords: jest.fn(),
}));

// A guarda de permissão consulta a tabela `roles` — default devolve um cargo
// COM a permissão, para que os testes existentes (que mockiam o token sem
// cargo) continuem no mesmo caminho de 200/201. Os casos de RBAC sobrescrevem
// a resposta com mockResolvedValueOnce.
jest.mock('../../../lib/infra/db.js', () => require('../../mocks/db-module').mockDb({
  query: jest.fn().mockResolvedValue({ rows: [{ permissions: '["Gestão de Produtos"]' }] }),
}));

jest.mock('../../../lib/auth/auth.js', () => ({
  getAuthToken: jest.fn(),
  verifyToken: jest.fn(),
}));

jest.mock('../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn(),
  invalidateCache: jest.fn(),
  getOrSetCache: jest.fn(async (key, fetchFunction) => await fetchFunction()),
}));

jest.mock('../../../lib/domain/audit.js', () => ({
  logActivity: jest.fn(),
}));

jest.mock('../../../lib/infra/logger.js', () => ({
  logger: { error: jest.fn(), warn: jest.fn() },
}));

import handler from '../../../pages/api/products.js';
import { getPaginatedProducts, getAllProducts, createProduct, updateProduct, deleteProduct, getProductCategories } from '../../../lib/domain/products.js';
import { updateRecords } from '../../../lib/crud/crud.js';
import { getAuthToken, verifyToken } from '../../../lib/auth/auth.js';
import { checkRateLimit, invalidateCache, getOrSetCache } from '../../../lib/cache/cache.js';
import { logActivity } from '../../../lib/domain/audit.js';
import { query } from '../../../lib/infra/db.js';

describe('API Pública/Admin - Produtos (/api/products)', () => {
  beforeEach(() => {
    userFactory.resetId();
    checkRateLimit.mockResolvedValue(false);
    getProductCategories.mockResolvedValue([]);
  });

  describe('GET - Público (sem autenticação)', () => {
    it('deve listar produtos públicos com paginação e cache', async () => {
      getPaginatedProducts.mockResolvedValueOnce({
        data: [{ id: 1, name: 'Tênis', formatted_price: 'R$ 100,00' }],
        pagination: { page: 1, limit: 10, total: 1 }
      });

      const { req, res } = createMocks({ method: 'GET', query: { public: 'true' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getPaginatedProducts).toHaveBeenCalledWith(1, 10, { search: '', minPrice: '', maxPrice: '', category: '' }, 'default');
    });

    it('deve repassar o sort válido ao domínio', async () => {
      getPaginatedProducts.mockResolvedValueOnce({
        data: [{ id: 3, name: 'Terceiro' }],
        pagination: { page: 1, limit: 10, total: 3 }
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { public: 'true', sort: 'price_asc' }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getPaginatedProducts).toHaveBeenCalledWith(1, 10, { search: '', minPrice: '', maxPrice: '', category: '' }, 'price_asc');
    });

    it('deve aceitar sort=positioned (curadoria manual) no GET público', async () => {
      getPaginatedProducts.mockResolvedValueOnce({
        data: [{ id: 4, name: 'Terceiro' }],
        pagination: { page: 1, limit: 10, total: 4 }
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { public: 'true', sort: 'positioned' }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getPaginatedProducts).toHaveBeenCalledWith(1, 10, { search: '', minPrice: '', maxPrice: '', category: '' }, 'positioned');
    });

    it('deve retornar 400 para sort inválido no GET público', async () => {
      const { req, res } = createMocks({
        method: 'GET',
        query: { public: 'true', sort: 'invalido' }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(res._getJSONData()).toEqual({ error: 'Bad Request', message: 'Parâmetros inválidos.' });
      expect(getPaginatedProducts).not.toHaveBeenCalled();
    });

    it('deve retornar 400 para parâmetros de paginação inválidos', async () => {
      const { req, res } = createMocks({
        method: 'GET',
        query: { public: 'true', page: '-1' }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
    });

    it('deve repassar page e limit explícitos para o domínio', async () => {
      getPaginatedProducts.mockResolvedValueOnce({
        data: [{ id: 2, name: 'Boné' }],
        pagination: { page: 2, limit: 5, total: 6 }
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { public: 'true', page: '2', limit: '5' }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getPaginatedProducts).toHaveBeenCalledWith(2, 5, { search: '', minPrice: '', maxPrice: '', category: '' }, 'default');
    });
  });

  describe('GET - Admin (autenticado)', () => {
    it('deve listar todos os produtos externos (incluindo rascunhos) se for um administrador logado', async () => {
      const adminUser = userFactory({ role: 'admin' });
      getAuthToken.mockReturnValue('admin-token');
      verifyToken.mockReturnValue({ userId: adminUser.id, role: adminUser.role });
      getAllProducts.mockResolvedValueOnce({
        data: [{ id: 1, name: 'Tênis', published: false }],
        pagination: { page: 1, limit: 10, total: 1 }
      });

      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getAllProducts).toHaveBeenCalledWith(1, 10, '', 'external');
    });

    it('deve repassar o termo de busca do painel para o domínio com modality=external', async () => {
      const adminUser = userFactory({ role: 'admin' });
      getAuthToken.mockReturnValue('admin-token');
      verifyToken.mockReturnValue({ userId: adminUser.id, role: adminUser.role });
      getAllProducts.mockResolvedValueOnce({
        data: [{ id: 2, name: 'Bíblia' }],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 }
      });

      const { req, res } = createMocks({ method: 'GET', query: { search: 'Bíblia' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getAllProducts).toHaveBeenCalledWith(1, 10, 'Bíblia', 'external');
    });

    it('deve rejeitar GET admin que solicite modality=internal com HTTP 400', async () => {
      const adminUser = userFactory({ role: 'admin' });
      getAuthToken.mockReturnValue('admin-token');
      verifyToken.mockReturnValue({ userId: adminUser.id, role: adminUser.role });

      const { req, res } = createMocks({ method: 'GET', query: { modality: 'internal' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(getAllProducts).not.toHaveBeenCalled();
    });

    it('deve repassar modality=external quando filtrado pela aba Gestão de Produtos', async () => {
      const adminUser = userFactory({ role: 'admin' });
      getAuthToken.mockReturnValue('admin-token');
      verifyToken.mockReturnValue({ userId: adminUser.id, role: adminUser.role });
      getAllProducts.mockResolvedValueOnce({
        data: [{ id: 3, name: 'Bíblia Externa', modality: 'external' }],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 }
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { modality: 'external', search: 'Bíblia' }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getAllProducts).toHaveBeenCalledWith(1, 10, 'Bíblia', 'external');
    });

    it('deve retornar 401 no GET admin se não enviar token', async () => {
      getAuthToken.mockReturnValueOnce(null);
      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(401);
    });

    it('deve retornar 400 para parâmetros de paginação inválidos', async () => {
      const adminUser = userFactory({ role: 'admin' });
      getAuthToken.mockReturnValue('admin-token');
      verifyToken.mockReturnValue({ userId: adminUser.id, role: adminUser.role });

      const { req, res } = createMocks({ method: 'GET', query: { limit: '101' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
    });
  });

  describe('Segurança — Rate Limit e Autenticação', () => {
    it('deve retornar 429 em mutações (POST) se o limite de taxa for atingido', async () => {
      getAuthToken.mockReturnValue('valid-token');
      verifyToken.mockReturnValue({ username: 'admin' });
      checkRateLimit.mockResolvedValueOnce(true);
      const { req, res } = createMocks({
        method: 'POST',
        body: { name: 'Camisa', price: '89.90', image_url: 'https://img.jpg', link: 'https://www.mercadolivre.com.br/produto-teste' },
      });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(429);
    });

    it('deve retornar 401 em mutações se não enviar token', async () => {
      getAuthToken.mockReturnValueOnce(null);
      const { req, res } = createMocks({ method: 'PUT', body: { id: 1 } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(401);
    });

    it('deve retornar 401 em mutações se o token for inválido', async () => {
      getAuthToken.mockReturnValueOnce('token-malicioso');
      verifyToken.mockReturnValueOnce(null);
      const { req, res } = createMocks({ method: 'DELETE', body: { id: 1 } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(401);
    });
  });

  describe('POST - Criação (Autenticada)', () => {
    beforeEach(() => {
      getAuthToken.mockReturnValue('valid-token');
      verifyToken.mockReturnValue({ username: 'admin' });
    });

    it('deve criar o produto e registrar log', async () => {
      createProduct.mockResolvedValueOnce({ id: 10, name: 'Camisa', price: '89.90' });
      const { req, res } = createMocks({
        method: 'POST',
        body: { name: 'Camisa', price: '89.90', image_url: 'https://img.jpg', link: 'https://www.mercadolivre.com.br/produto-teste' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      expect(createProduct).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Camisa',
        price: 89.9,
        link: 'https://www.mercadolivre.com.br/produto-teste',
      }));
      // A descrição do log precisa carregar o NOME do produto. Antes o handler
      // usava a variável livre `name` (inexistente no escopo do Node; no jsdom
      // resolvia para `window.name` = ""), então em produção a linha lançava
      // ReferenceError DEPOIS do INSERT e o operador recebia 500 com o produto
      // já gravado no banco.
      expect(logActivity).toHaveBeenCalledWith('admin', 'CRIAR PRODUTO', 'PRODUCT', 10, 'Criou o produto: Camisa', expect.any(String));
    });

    it('deve retornar 400 se nome e preço estiverem ausentes', async () => {
      const { req, res } = createMocks({ method: 'POST', body: {} });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve rejeitar POST sem link ou com link vazio (400)', async () => {
      const { req: reqMissing, res: resMissing } = createMocks({
        method: 'POST',
        body: { name: 'Terço', price: '49,90', image_url: 'https://img.jpg' },
      });
      await handler(reqMissing, resMissing);

      expect(resMissing._getStatusCode()).toBe(400);
      expect(resMissing._getJSONData().errors).toHaveProperty('link');
      expect(createProduct).not.toHaveBeenCalled();

      const { req: reqEmpty, res: resEmpty } = createMocks({
        method: 'POST',
        body: { name: 'Terço', price: '49,90', image_url: 'https://img.jpg', link: '' },
      });
      await handler(reqEmpty, resEmpty);

      expect(resEmpty._getStatusCode()).toBe(400);
      expect(resEmpty._getJSONData().errors.link[0]).toContain('Link do marketplace é obrigatório');
      expect(createProduct).not.toHaveBeenCalled();
    });

    it('deve rejeitar preço zero (400) — preço zero não é preço', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        body: { name: 'Brinde', price: 0, image_url: 'https://img.jpg', link: 'https://www.mercadolivre.com.br/produto-teste' }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(createProduct).not.toHaveBeenCalled();
      expect(res._getJSONData().errors.price[0]).toContain('maior que zero');
    });

    it('deve aceitar categoria vazia (o formulário sempre envia a chave) e deixar o domínio aplicar "geral"', async () => {
      // Regressão do Bad Request de 29/10/2026: `category: ''` era rejeitado
      // por `min(1)` mesmo com `.optional()` (que só tolera chave ausente).
      createProduct.mockResolvedValueOnce({ id: 11, name: 'Crucifixo' });
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          name: 'Crucifixo',
          price: '149,90',
          image_url: 'https://img.jpg',
          link: 'https://www.mercadolivre.com.br/produto-teste',
          category: '',
          published: true,
        }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      const arg = createProduct.mock.calls.at(-1)[0];
      expect(arg.category).toBeUndefined();
    });
  });

  describe('PUT - Atualização (Autenticada)', () => {
    beforeEach(() => {
      getAuthToken.mockReturnValue('valid-token');
      verifyToken.mockReturnValue({ username: 'admin' });
    });

    it('deve atualizar dados do produto', async () => {
      updateProduct.mockResolvedValueOnce([{ id: 1, name: 'Meia' }]);
      const { req, res } = createMocks({ method: 'PUT', body: { id: 1, name: 'Meia', price: '20,00' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(updateProduct).toHaveBeenCalledWith(
        1,
        { name: 'Meia', price: 20 },
        { expectedModality: 'external' },
      );
      expect(invalidateCache).toHaveBeenCalledWith('products:*');
    });

    it('deve preservar PUT parcial enviando apenas os campos enviados ao domínio (igualdade exata)', async () => {
      updateProduct.mockResolvedValueOnce({ id: 1, published: true });
      const { req, res } = createMocks({ method: 'PUT', body: { id: 1, published: true } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(updateProduct).toHaveBeenCalledWith(
        1,
        { published: true },
        { expectedModality: 'external' },
      );
    });

    it('deve retornar 400 quando PUT não enviar nenhum campo editável (NO_DATA_TO_UPDATE)', async () => {
      updateProduct.mockRejectedValueOnce(new Error('NO_DATA_TO_UPDATE'));
      const { req, res } = createMocks({ method: 'PUT', body: { id: 1 } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(res._getJSONData().message).toBe('Nenhum dado enviado para atualização');
      expect(updateProduct).toHaveBeenCalledWith(1, {}, { expectedModality: 'external' });
    });

    it('deve retornar 404 se o produto não for encontrado', async () => {
      updateProduct.mockResolvedValueOnce(null);
      const { req, res } = createMocks({ method: 'PUT', body: { id: 999, name: 'Inexistente' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(404);
      expect(updateProduct).toHaveBeenCalledWith(
        999,
        { name: 'Inexistente' },
        { expectedModality: 'external' },
      );
    });

    it('deve ignorar categoria vazia no update (não gravar "" no banco)', async () => {
      updateProduct.mockResolvedValueOnce([{ id: 1, name: 'Meia' }]);
      const { req, res } = createMocks({ method: 'PUT', body: { id: 1, name: 'Meia', category: '' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      const arg = updateProduct.mock.calls.at(-1)[1];
      expect(arg.category).toBeUndefined();
    });

    it('deve rejeitar PUT que envia link vazio (400)', async () => {
      const { req, res } = createMocks({ method: 'PUT', body: { id: 1, link: '' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(res._getJSONData().errors.link[0]).toContain('Link do marketplace é obrigatório');
      expect(updateProduct).not.toHaveBeenCalled();
    });
  });

  describe('PUT - Reordenação (Autenticada)', () => {
    beforeEach(() => {
      getAuthToken.mockReturnValue('valid-token');
      verifyToken.mockReturnValue({ username: 'admin' });
    });

    const reorderBody = {
      action: 'reorder',
      items: [{ id: 5, position: 1 }, { id: 6, position: 2 }],
    };

    it('deve reordenar, invalidar cache e registrar auditoria com id real', async () => {
      const { req, res } = createMocks({ method: 'PUT', body: reorderBody });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(res._getJSONData()).toEqual({ success: true, message: 'Ordem atualizada' });

      // Uma chamada por item, com a posição recebida (1-based) e isolamento de modalidade external
      expect(updateRecords).toHaveBeenCalledTimes(2);
      expect(updateRecords).toHaveBeenNthCalledWith(
        1,
        'products',
        { position: 1 },
        { id: 5, modality: 'external' },
      );
      expect(updateRecords).toHaveBeenNthCalledWith(
        2,
        'products',
        { position: 2 },
        { id: 6, modality: 'external' },
      );

      expect(invalidateCache).toHaveBeenCalledWith('products:*');

      // Auditoria (regra §9 do painel): identificador real, nunca undefined
      expect(logActivity).toHaveBeenCalledWith(
        'admin',
        'REORDENAR PRODUTOS',
        'PRODUCT',
        5,
        expect.any(String),
        expect.any(String)
      );
      expect(logActivity.mock.calls[0][3]).not.toBeUndefined();
    });

    it('deve retornar 400 para payload inválido (position 0) sem tocar nos dados', async () => {
      const { req, res } = createMocks({
        method: 'PUT',
        body: { action: 'reorder', items: [{ id: 1, position: 0 }] }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      // Zod flatten agrupa os erros do array sob o caminho `items`
      const { errors } = res._getJSONData();
      expect(errors).toHaveProperty('items');
      expect(errors.items[0]).toContain('Posição deve ser positiva');
      expect(updateRecords).not.toHaveBeenCalled();
      expect(logActivity).not.toHaveBeenCalled();
    });

    it('deve retornar 400 para payload inválido (id não numérico)', async () => {
      const { req, res } = createMocks({
        method: 'PUT',
        body: { action: 'reorder', items: [{ id: 'abc', position: 1 }] }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      // Zod flatten agrupa os erros do array sob o caminho `items`
      const idErrors = res._getJSONData().errors;
      expect(idErrors).toHaveProperty('items');
      // O problema é o `id` ("expected number..." / mensagem do schema)
      expect(idErrors.items[0]).toMatch(/number|ID/i);
      expect(updateRecords).not.toHaveBeenCalled();
    });
  });

  describe('DELETE - Exclusão (Autenticada)', () => {
    beforeEach(() => {
      getAuthToken.mockReturnValue('valid-token');
      verifyToken.mockReturnValue({ username: 'admin' });
    });

    it('deve excluir o produto e registrar log de auditoria', async () => {
      deleteProduct.mockResolvedValueOnce({ id: 1, name: 'Produto Deletado' });
      const { req, res } = createMocks({ method: 'DELETE', body: { id: 1 } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(deleteProduct).toHaveBeenCalledWith(1, { expectedModality: 'external' });
      expect(logActivity).toHaveBeenCalledWith('admin', 'EXCLUIR PRODUTO', 'PRODUCT', 1, expect.any(String), expect.any(String));
    });

    it('deve retornar 404 se o produto não for encontrado', async () => {
      deleteProduct.mockResolvedValueOnce(null);
      const { req, res } = createMocks({ method: 'DELETE', body: { id: 999 } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(404);
    });
  });

  describe('RBAC — Gestão de Produtos', () => {
    beforeEach(() => {
      getAuthToken.mockReturnValue('valid-token');
      // Token válido, mas o cargo NÃO tem a permissão de gestão de produtos.
      // `mockResolvedValue` (não Once) deixa os testes de lado permitido
      // sobrescreverem com `mockResolvedValueOnce`, que tem precedência.
      verifyToken.mockReturnValue({ username: 'editor', role: 'editor' });
      query.mockResolvedValue({ rows: [{ permissions: '["Visão Geral"]' }] });
    });

    it('POST sem "Gestão de Produtos" deve retornar 403 sem criar o produto', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        body: { name: 'Camisa', price: '89.90', image_url: 'https://img.jpg', link: 'https://www.mercadolivre.com.br/produto-teste' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(403);
      expect(res._getJSONData()).toEqual({
        error: 'Acesso negado',
        message: 'Acesso negado. Requer permissão: Gestão de Produtos.',
      });
      expect(createProduct).not.toHaveBeenCalled();
      expect(logActivity).not.toHaveBeenCalled();
    });

    it('PUT (atualização normal) sem a permissão deve retornar 403 sem atualizar', async () => {
      const { req, res } = createMocks({ method: 'PUT', body: { id: 1, name: 'Meia', price: '20,00' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(403);
      expect(updateProduct).not.toHaveBeenCalled();
      expect(logActivity).not.toHaveBeenCalled();
    });

    it("PUT com action 'reorder' sem a permissão deve retornar 403 sem reordenar", async () => {
      const { req, res } = createMocks({
        method: 'PUT',
        body: { action: 'reorder', items: [{ id: 5, position: 1 }, { id: 6, position: 2 }] },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(403);
      expect(updateRecords).not.toHaveBeenCalled();
      expect(logActivity).not.toHaveBeenCalled();
    });

    it('DELETE sem a permissão deve retornar 403 sem excluir', async () => {
      const { req, res } = createMocks({ method: 'DELETE', body: { id: 1 } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(403);
      expect(deleteProduct).not.toHaveBeenCalled();
      expect(logActivity).not.toHaveBeenCalled();
    });

    it('GET sem ?public=true e sem a permissão deve retornar 403', async () => {
      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(403);
      expect(getAllProducts).not.toHaveBeenCalled();
    });

    it('GET com ?public=true continua público (sem token, sem consulta de permissão)', async () => {
      // Sem token nenhum: o branch público não passa por requireAuth
      getAuthToken.mockReturnValue(null);
      getPaginatedProducts.mockResolvedValueOnce({
        data: [{ id: 1, name: 'Tênis' }],
        pagination: { page: 1, limit: 10, total: 1 },
      });

      const { req, res } = createMocks({ method: 'GET', query: { public: 'true' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getAuthToken).not.toHaveBeenCalled();
      expect(query).not.toHaveBeenCalled();
    });

    it('POST com cargo que TEM "Gestão de Produtos" deve criar o produto (201)', async () => {
      query.mockResolvedValueOnce({
        rows: [{ permissions: '["Visão Geral", "Gestão de Produtos"]' }],
      });
      createProduct.mockResolvedValueOnce({ id: 10, name: 'Camisa', price: '89.90' });

      const { req, res } = createMocks({
        method: 'POST',
        body: { name: 'Camisa', price: '89.90', image_url: 'https://img.jpg', link: 'https://www.mercadolivre.com.br/produto-teste' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      expect(createProduct).toHaveBeenCalledWith(expect.objectContaining({ name: 'Camisa' }));
    });

    it("POST com role 'admin' deve criar o produto mesmo sem a permissão na lista do cargo (bypass ADR-0010)", async () => {
      verifyToken.mockReturnValue({ username: 'admin', role: 'admin' });
      // Cargo admin devolvido pelo banco SEM "Gestão de Produtos": o bypass
      // é por desenho — o admin passa após a consulta, não em vez dela.
      query.mockResolvedValueOnce({ rows: [{ permissions: '["Visão Geral"]' }] });
      createProduct.mockResolvedValueOnce({ id: 11, name: 'Boné', price: '29.90' });

      const { req, res } = createMocks({
        method: 'POST',
        body: { name: 'Boné', price: '29.90', image_url: 'https://img.jpg', link: 'https://www.mercadolivre.com.br/produto-teste' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      expect(createProduct).toHaveBeenCalledWith(expect.objectContaining({ name: 'Boné' }));
      // A consulta de permissões roda MESMO para o admin (decisão de desenho)
      expect(query).toHaveBeenCalledWith(
        'SELECT permissions FROM roles WHERE name = $1',
        ['admin'],
        { log: false },
      );
    });
  });

  describe('Casos de Borda', () => {
    it('deve bloquear métodos HTTP não permitidos (405)', async () => {
      const { req, res } = createMocks({ method: 'PATCH' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(405);
    });

    it('deve lidar com fallbacks no GET quando o banco retorna vazio e passar filtros corretamente', async () => {
      getPaginatedProducts.mockResolvedValueOnce({
        data: [],
        pagination: { total: 0 }
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { public: 'true', search: 'teste', minPrice: '10', maxPrice: '100' }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getPaginatedProducts).toHaveBeenCalledWith(1, 10, { search: 'teste', minPrice: '10', maxPrice: '100', category: '' }, 'default');
    });

    it('deve tratar a falta de token (isAdmin = false) de forma silenciosa no GET', async () => {
      getAuthToken.mockReturnValueOnce(null);
      getPaginatedProducts.mockResolvedValueOnce({
        data: [],
        pagination: { total: 0 }
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { public: 'true', search: 'teste' }
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(getPaginatedProducts).toHaveBeenCalledWith(1, 10, { search: 'teste', minPrice: '', maxPrice: '', category: '' }, 'default');
    });

    it('deve validar modality no GET público (400 inválida / 200 internal), aplicar rate limit (429) e tratar falhas internas/fail-closed RBAC', async () => {
      // Modality inválida -> 400
      const { req: reqBadMod, res: resBadMod } = createMocks({
        method: 'GET',
        query: { public: 'true', modality: 'desconhecida' },
      });
      await handler(reqBadMod, resBadMod);
      expect(resBadMod._getStatusCode()).toBe(400);

      // Modality válida -> 200
      getPaginatedProducts.mockResolvedValueOnce({ data: [], pagination: { total: 0 } });
      const { req: reqIntMod, res: resIntMod } = createMocks({
        method: 'GET',
        query: { public: 'true', modality: 'internal' },
      });
      await handler(reqIntMod, resIntMod);
      expect(resIntMod._getStatusCode()).toBe(200);
      expect(getPaginatedProducts).toHaveBeenCalledWith(
        1,
        10,
        { search: '', minPrice: '', maxPrice: '', category: '', modality: 'internal' },
        'default'
      );

      // Rate limit no GET público -> 429
      checkRateLimit.mockResolvedValueOnce(true);
      const { req: reqGetRl, res: resGetRl } = createMocks({
        method: 'GET',
        query: { public: 'true' },
      });
      await handler(reqGetRl, resGetRl);
      expect(resGetRl._getStatusCode()).toBe(429);

      // Fail-closed quando query de permissão falha (reason: 'error' -> 403)
      getAuthToken.mockReset();
      getAuthToken.mockReturnValue('valid-token');
      verifyToken.mockReturnValue({ username: 'editor', role: 'editor' });
      query.mockRejectedValueOnce(new Error('DB role check fail'));
      const { req: reqRbacErr, res: resRbacErr } = createMocks({ method: 'GET' });
      await handler(reqRbacErr, resRbacErr);
      expect(resRbacErr._getStatusCode()).toBe(403);
      expect(resRbacErr._getJSONData().message).toBe('Acesso negado. Não foi possível verificar permissões.');

      // Admin autenticado com permissão
      verifyToken.mockReturnValue({ username: 'admin', role: 'admin' });
      query.mockResolvedValue({ rows: [{ permissions: '["Gestão de Produtos"]' }] });

      // Erro inesperado no POST -> 500
      createProduct.mockRejectedValueOnce(new Error('Insert failure'));
      const { req: reqPost500, res: resPost500 } = createMocks({
        method: 'POST',
        body: { name: 'Terço', price: '40,00', image_url: 'https://img.jpg', link: 'https://loja.com/1' },
      });
      await handler(reqPost500, resPost500);
      expect(resPost500._getStatusCode()).toBe(500);

      // PUT: rate limit (429), ID inválido (400), reorder inválido e NO_DATA_TO_UPDATE (400) e erro 500
      checkRateLimit.mockResolvedValueOnce(true);
      const { req: reqPutRl, res: resPutRl } = createMocks({ method: 'PUT', body: { id: 1 } });
      await handler(reqPutRl, resPutRl);
      expect(resPutRl._getStatusCode()).toBe(429);

      const { req: reqPutId, res: resPutId } = createMocks({ method: 'PUT', body: { id: 'abc' } });
      await handler(reqPutId, resPutId);
      expect(resPutId._getStatusCode()).toBe(400);

      updateProduct.mockRejectedValueOnce(new Error('NO_DATA_TO_UPDATE'));
      const { req: reqPutNoData, res: resPutNoData } = createMocks({ method: 'PUT', body: { id: 1 } });
      await handler(reqPutNoData, resPutNoData);
      expect(resPutNoData._getStatusCode()).toBe(400);

      updateProduct.mockRejectedValueOnce(new Error('Update failure'));
      const { req: reqPut500, res: resPut500 } = createMocks({ method: 'PUT', body: { id: 1, name: 'Novo' } });
      await handler(reqPut500, resPut500);
      expect(resPut500._getStatusCode()).toBe(500);

      // DELETE: rate limit (429), ID inválido (400), erro 500
      checkRateLimit.mockResolvedValueOnce(true);
      const { req: reqDelRl, res: resDelRl } = createMocks({ method: 'DELETE', body: { id: 1 } });
      await handler(reqDelRl, resDelRl);
      expect(resDelRl._getStatusCode()).toBe(429);

      const { req: reqDelId, res: resDelId } = createMocks({ method: 'DELETE', body: { id: 'nao-numerico' } });
      await handler(reqDelId, resDelId);
      expect(resDelId._getStatusCode()).toBe(400);

      deleteProduct.mockRejectedValueOnce(new Error('Delete failure'));
      const { req: reqDel500, res: resDel500 } = createMocks({ method: 'DELETE', body: { id: 1 } });
      await handler(reqDel500, resDel500);
      expect(resDel500._getStatusCode()).toBe(500);

      // Erro inesperado no catch externo (req sem query -> 500)
      const { res: resTop500 } = createMocks({ method: 'GET' });
      await handler({ method: 'GET' }, resTop500);
      expect(resTop500._getStatusCode()).toBe(500);
    });

    it('deve validar filtros públicos, emitir Cache-Control no GET público e header Allow no 405 (API-AC-05)', async () => {
      getPaginatedProducts.mockResolvedValueOnce({ data: [], pagination: { page: 1, limit: 10, total: 0 } });
      const okPublic = createMocks({ method: 'GET', query: { public: 'true' } });
      await handler(okPublic.req, okPublic.res);
      expect(okPublic.res._getStatusCode()).toBe(200);
      expect(okPublic.res._getHeaders()['cache-control']).toBe('public, s-maxage=60, stale-while-revalidate=300');

      const badMinPrice = createMocks({ method: 'GET', query: { public: 'true', minPrice: 'abc' } });
      await handler(badMinPrice.req, badMinPrice.res);
      expect(badMinPrice.res._getStatusCode()).toBe(400);

      const arraySearch = createMocks({ method: 'GET', query: { public: 'true', search: ['x', 'y'] } });
      await handler(arraySearch.req, arraySearch.res);
      expect(arraySearch.res._getStatusCode()).toBe(400);

      const method405 = createMocks({ method: 'PATCH' });
      await handler(method405.req, method405.res);
      expect(method405.res._getStatusCode()).toBe(405);
      expect(method405.res._getHeaders().allow).toEqual(['GET', 'POST', 'PUT', 'DELETE']);
    });

    it('deve normalizar category no GET público, usar cacheKey segura/case-insensitive e validar limite de 100 chars no POST/PUT', async () => {
      getOrSetCache.mockClear();
      getPaginatedProducts
        .mockResolvedValueOnce({ data: [], pagination: { total: 0 } })
        .mockResolvedValueOnce({ data: [], pagination: { total: 0 } });

      const reqUpper = createMocks({
        method: 'GET',
        query: { public: 'true', category: '  Terços: Especiais  ' },
      });
      await handler(reqUpper.req, reqUpper.res);
      expect(reqUpper.res._getStatusCode()).toBe(200);
      expect(getPaginatedProducts).toHaveBeenCalledWith(
        1,
        10,
        { search: '', minPrice: '', maxPrice: '', category: 'Terços: Especiais' },
        'default'
      );

      const reqLower = createMocks({
        method: 'GET',
        query: { public: 'true', category: 'terços: especiais' },
      });
      await handler(reqLower.req, reqLower.res);
      expect(reqLower.res._getStatusCode()).toBe(200);

      // Mesma cacheKey normalizada (case-insensitive) e com ':' encodado
      const key1 = getOrSetCache.mock.calls[0][0];
      const key2 = getOrSetCache.mock.calls[1][0];
      expect(key1).toBe(key2);
      expect(key1).toContain(encodeURIComponent('terços: especiais'));

      // POST/PUT: normaliza espaços internos, tolera null e rejeita > 100 caracteres
      getAuthToken.mockReturnValue('valid-token');
      verifyToken.mockReturnValue({ username: 'admin', role: 'admin' });
      query.mockResolvedValue({ rows: [{ permissions: '["Gestão de Produtos"]' }] });

      createProduct.mockResolvedValueOnce({ id: 50, name: 'Terço' });
      const postNormalized = createMocks({
        method: 'POST',
        body: {
          name: 'Terço',
          price: '39,90',
          image_url: 'https://img.jpg',
          link: 'https://loja.com/terco',
          category: '  Terços   Artesanais  ',
        },
      });
      await handler(postNormalized.req, postNormalized.res);
      expect(postNormalized.res._getStatusCode()).toBe(201);
      expect(createProduct).toHaveBeenCalledWith(expect.objectContaining({ category: 'Terços Artesanais' }));

      const postTooLong = createMocks({
        method: 'POST',
        body: {
          name: 'Terço',
          price: '39,90',
          image_url: 'https://img.jpg',
          link: 'https://loja.com/terco',
          category: 'a'.repeat(101),
        },
      });
      await handler(postTooLong.req, postTooLong.res);
      expect(postTooLong.res._getStatusCode()).toBe(400);
      expect(postTooLong.res._getJSONData().errors.category[0]).toContain('100 caracteres');

      updateProduct.mockResolvedValueOnce({ id: 50, name: 'Terço Editado' });
      const putNullCategory = createMocks({
        method: 'PUT',
        body: { id: 50, name: 'Terço Editado', category: null },
      });
      await handler(putNullCategory.req, putNullCategory.res);
      expect(putNullCategory.res._getStatusCode()).toBe(200);
      expect(updateProduct.mock.calls.at(-1)[1].category).toBeUndefined();
    });

    it('deve validar search/filtros em handlePublicGet e handleAdminGet e propagar erros 500 inesperados', async () => {
      // handlePublicGet: price array / >20 chars / negativo e category array / >200 chars -> 400
      for (const badQuery of [
        { public: 'true', minPrice: ['10', '20'] },
        { public: 'true', maxPrice: '1'.repeat(21) },
        { public: 'true', minPrice: '-5' },
        { public: 'true', category: ['A', 'B'] },
        { public: 'true', category: 'c'.repeat(201) },
      ]) {
        const { req, res } = createMocks({ method: 'GET', query: badQuery });
        await handler(req, res);
        expect(res._getStatusCode()).toBe(400);
      }

      // handlePublicGet: erro inesperado propagado ao catch externo -> 500
      getPaginatedProducts.mockRejectedValueOnce(new Error('DB crash public'));
      const pubErr = createMocks({ method: 'GET', query: { public: 'true' } });
      await handler(pubErr.req, pubErr.res);
      expect(pubErr.res._getStatusCode()).toBe(500);

      // handleAdminGet: search array e search > 200 chars -> 400; erro inesperado -> 500
      getAuthToken.mockReturnValue('valid-token');
      verifyToken.mockReturnValue({ username: 'admin', role: 'admin' });
      query.mockResolvedValue({ rows: [{ permissions: '["Gestão de Produtos"]' }] });

      const adminArrSearch = createMocks({ method: 'GET', query: { search: ['a', 'b'] } });
      await handler(adminArrSearch.req, adminArrSearch.res);
      expect(adminArrSearch.res._getStatusCode()).toBe(400);

      const adminLongSearch = createMocks({ method: 'GET', query: { search: 'x'.repeat(201) } });
      await handler(adminLongSearch.req, adminLongSearch.res);
      expect(adminLongSearch.res._getStatusCode()).toBe(400);

      getAllProducts.mockRejectedValueOnce(new Error('DB crash admin'));
      const adminErr = createMocks({ method: 'GET' });
      await handler(adminErr.req, adminErr.res);
      expect(adminErr.res._getStatusCode()).toBe(500);

      // PUT reorder com 1 item (singular) e PUT/DELETE com id via req.query.id
      const singleReorder = createMocks({
        method: 'PUT',
        body: { action: 'reorder', items: [{ id: 8, position: 1 }] },
      });
      await handler(singleReorder.req, singleReorder.res);
      expect(singleReorder.res._getStatusCode()).toBe(200);
      expect(logActivity).toHaveBeenLastCalledWith(
        'admin',
        'REORDENAR PRODUTOS',
        'PRODUCT',
        8,
        'Reordenou 1 produto',
        expect.any(String)
      );

      updateProduct.mockResolvedValueOnce({ id: 8 });
      const putQueryId = createMocks({ method: 'PUT', query: { id: '8' }, body: { published: false } });
      await handler(putQueryId.req, putQueryId.res);
      expect(putQueryId.res._getStatusCode()).toBe(200);
      expect(logActivity).toHaveBeenLastCalledWith(
        'admin',
        'ATUALIZAR PRODUTO',
        'PRODUCT',
        8,
        'Atualizou o produto: 8',
        expect.any(String)
      );

      deleteProduct.mockResolvedValueOnce({ id: 8 });
      const delQueryId = createMocks({ method: 'DELETE', query: { id: '8' } });
      await handler(delQueryId.req, delQueryId.res);
      expect(delQueryId.res._getStatusCode()).toBe(200);
      expect(deleteProduct).toHaveBeenLastCalledWith(8, { expectedModality: 'external' });
    });
  });
});