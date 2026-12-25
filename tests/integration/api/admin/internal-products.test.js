import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import { filterConsoleError } from '../../../helpers/index.js';

// Mocks do banco
jest.mock('../../../../lib/infra/db.js', () => require('../../../mocks/db-module').mockDb());

// Mocks de auditoria, cache e domínio de produtos
jest.mock('../../../../lib/domain/audit.js', () => ({
  logActivity: jest.fn(),
}));

jest.mock('../../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn().mockResolvedValue(false),
  invalidateCache: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../../../lib/domain/products.js', () => ({
  getAllProducts: jest.fn(),
  createProduct: jest.fn(),
  updateProduct: jest.fn(),
  deleteProduct: jest.fn(),
  normalizePrice: jest.requireActual('../../../../lib/api/utils.js').normalizePrice,
}));

jest.mock('../../../../lib/crud/crud.js', () => ({
  updateRecords: jest.fn().mockResolvedValue({ rowCount: 1 }),
}));

// Mocks de autenticação
jest.mock('../../../../lib/auth/auth.js', () => {
  const mockAuth = {
    getAuthToken: jest.fn(),
    verifyToken: jest.fn(),
    withAuth: jest.fn((handler) => async (req, res) => {
      const token = mockAuth.getAuthToken(req);
      if (!token) {
        return res.status(401).json({ error: 'Não autenticado', message: 'Não autenticado' });
      }
      const user = mockAuth.verifyToken(token);
      if (!user) {
        return res.status(401).json({ error: 'Não autenticado', message: 'Token inválido ou expirado' });
      }
      req.user = user;
      return handler(req, res);
    }),
  };
  return mockAuth;
});

import handler from '../../../../pages/api/admin/internal-products.js';
import { query } from '../../../../lib/infra/db.js';
import { getAuthToken, verifyToken } from '../../../../lib/auth/auth.js';
import { checkRateLimit } from '../../../../lib/cache/cache.js';
import {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../../../../lib/domain/products.js';
import { updateRecords } from '../../../../lib/crud/crud.js';
import { logActivity } from '../../../../lib/domain/audit.js';

describe('API Admin - Produtos Internos (/api/admin/internal-products)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    getAuthToken.mockReturnValue('valid-admin-token');
    verifyToken.mockReturnValue({ userId: 1, username: 'admin_user', role: 'admin' });

    query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT permissions FROM roles')) {
        return { rows: [{ permissions: ['Gestão de Vendas'] }] };
      }
      return { rows: [] };
    });
  });

  describe('Autenticação e Permissões', () => {
    it('deve retornar 401 quando não autenticado', async () => {
      getAuthToken.mockReturnValue(null);
      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(401);
    });

    it('deve retornar 403 se o usuário não tiver permissão Gestão de Vendas', async () => {
      verifyToken.mockReturnValue({ userId: 2, username: 'operador', role: 'operador' });
      query.mockImplementationOnce(async () => ({ rows: [{ permissions: ['Posts/Artigos'] }] }));

      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(403);
    });

    it('deve retornar 403 com mensagem de erro quando a verificação de permissão falhar com reason error', async () => {
      verifyToken.mockReturnValue({ userId: 3, username: 'com_falha', role: 'operador' });
      query.mockRejectedValueOnce(new Error('Role query failed'));

      const errSpy = filterConsoleError(['Falha ao verificar permissões no handler InternalProducts']);
      try {
        const { req, res } = createMocks({ method: 'GET' });
        await handler(req, res);
        expect(res._getStatusCode()).toBe(403);
        expect(errSpy).toHaveBeenCalled();
      } finally {
        errSpy.mockRestore();
      }
    });
  });

  describe('Rate Limiting', () => {
    it('deve retornar 429 quando limite de taxa for atingido em mutação', async () => {
      checkRateLimit.mockResolvedValueOnce(true);

      const { req, res } = createMocks({
        method: 'POST',
        body: { name: 'Teste' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(429);
    });
  });

  describe('GET - Listagem de produtos internos', () => {
    it('deve chamar getAllProducts filtrando por modality internal', async () => {
      getAllProducts.mockResolvedValueOnce({
        data: [{ id: 1, name: 'Bíblia', modality: 'internal', price: 90 }],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });

      const { req, res } = createMocks({
        method: 'GET',
        query: { page: '1', limit: '10', search: 'Bíblia' },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      const data = JSON.parse(res._getData());
      expect(data.data[0].modality).toBe('internal');
      expect(getAllProducts).toHaveBeenCalledWith(1, 10, 'Bíblia', 'internal');
    });

    it('deve retornar 400 para parâmetros de paginação inválidos', async () => {
      const { req, res } = createMocks({
        method: 'GET',
        query: { page: '-1' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve retornar 400 para search não-string ou acima de 200 caracteres sem consultar o domínio', async () => {
      const nonString = createMocks({
        method: 'GET',
        query: { search: ['Bíblia', 'Terço'] },
      });
      await handler(nonString.req, nonString.res);
      expect(nonString.res._getStatusCode()).toBe(400);

      const tooLong = createMocks({
        method: 'GET',
        query: { search: 'a'.repeat(201) },
      });
      await handler(tooLong.req, tooLong.res);
      expect(tooLong.res._getStatusCode()).toBe(400);

      expect(getAllProducts).not.toHaveBeenCalled();
    });

    it('deve retornar 500 quando getAllProducts falhar inesperadamente', async () => {
      getAllProducts.mockRejectedValueOnce(new Error('DB read failure'));
      const errSpy = filterConsoleError(['Erro no handler InternalProducts']);
      try {
        const { req, res } = createMocks({ method: 'GET' });
        await handler(req, res);
        expect(res._getStatusCode()).toBe(500);
        expect(errSpy).toHaveBeenCalled();
      } finally {
        errSpy.mockRestore();
      }
    });
  });

  describe('POST - Criação de produto interno', () => {
    it('deve criar produto interno com sucesso e registrar auditoria', async () => {
      createProduct.mockResolvedValueOnce({
        id: 15,
        name: 'Vela Sagrada Família',
        price: 25,
        image_url: 'https://exemplo.com/vela.jpg',
        stock: 50,
        shipping_type: 'fixed',
        shipping_cost: 10,
        modality: 'internal',
      });

      const { req, res } = createMocks({
        method: 'POST',
        body: {
          name: 'Vela Sagrada Família',
          price: 25,
          image_url: 'https://exemplo.com/vela.jpg',
          stock: 50,
          shipping_type: 'fixed',
          shipping_cost: 10,
        },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      const data = JSON.parse(res._getData());
      expect(data.id).toBe(15);
      expect(createProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Vela Sagrada Família',
          modality: 'internal',
          link: '',
        })
      );
      expect(logActivity).toHaveBeenCalledWith(
        'admin_user',
        'CRIAR PRODUTO INTERNO',
        'PRODUCT',
        15,
        expect.any(String),
        expect.any(String)
      );
    });

    it('deve retornar 400 se o corpo for inválido', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        body: { name: '' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('aplica shipping_type "free" por padrão somente na criação', async () => {
      createProduct.mockResolvedValueOnce({
        id: 18,
        name: 'Terço Sem Frete Definido',
        price: 20,
        image_url: 'https://exemplo.com/terco.jpg',
        stock: 1,
        shipping_type: 'free',
        shipping_cost: 0,
        modality: 'internal',
      });

      const { req, res } = createMocks({
        method: 'POST',
        body: {
          name: 'Terço Sem Frete Definido',
          price: 20,
          image_url: 'https://exemplo.com/terco.jpg',
        },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      expect(createProduct).toHaveBeenCalledWith(
        expect.objectContaining({ shipping_type: 'free', modality: 'internal' })
      );
    });

    it('deve normalizar stock/shipping_cost omitidos ou vazios para zero ao criar e rejeitar inválidos com 400', async () => {
      createProduct.mockResolvedValueOnce({
        id: 16,
        name: 'Terço Simples',
        price: 15,
        image_url: 'https://exemplo.com/terco.jpg',
        stock: 0,
        shipping_type: 'free',
        shipping_cost: 0,
        modality: 'internal',
      });

      const { req, res } = createMocks({
        method: 'POST',
        body: {
          name: 'Terço Simples',
          price: 15,
          image_url: 'https://exemplo.com/terco.jpg',
          stock: '',
          shipping_cost: '   ',
        },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(201);
      expect(createProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          stock: 0,
          shipping_cost: 0,
          modality: 'internal',
        })
      );

      createProduct.mockClear();
      const invalidPayloads = [
        { stock: -5 },
        { stock: 'abc' },
        { stock: 1.5 },
        { stock: '10abc' },
        { shipping_cost: 'abc' },
        { shipping_cost: -1 },
        { shipping_cost: '19,90x' },
      ];
      for (const extra of invalidPayloads) {
        const bad = createMocks({
          method: 'POST',
          body: {
            name: 'Terço Inválido',
            price: 15,
            image_url: 'https://exemplo.com/terco.jpg',
            ...extra,
          },
        });
        await handler(bad.req, bad.res);
        expect(bad.res._getStatusCode()).toBe(400);
      }
      expect(createProduct).not.toHaveBeenCalled();
    });

    it('deve normalizar espaços múltiplos na categoria e rejeitar categoria acima de 100 caracteres (400)', async () => {
      createProduct.mockResolvedValueOnce({
        id: 17,
        name: 'Terço Artesanal',
        price: 35,
        image_url: 'https://exemplo.com/terco.jpg',
        category: 'Terços Artesanais',
        modality: 'internal',
      });

      const { req: okReq, res: okRes } = createMocks({
        method: 'POST',
        body: {
          name: 'Terço Artesanal',
          price: 35,
          image_url: 'https://exemplo.com/terco.jpg',
          category: '  Terços   Artesanais  ',
        },
      });

      await handler(okReq, okRes);
      expect(okRes._getStatusCode()).toBe(201);
      expect(createProduct).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'Terços Artesanais', modality: 'internal' })
      );

      const { req: longReq, res: longRes } = createMocks({
        method: 'POST',
        body: {
          name: 'Terço Artesanal',
          price: 35,
          image_url: 'https://exemplo.com/terco.jpg',
          category: 'x'.repeat(101),
        },
      });
      await handler(longReq, longRes);
      expect(longRes._getStatusCode()).toBe(400);
      expect(JSON.parse(longRes._getData()).errors.category[0]).toContain('100 caracteres');
    });
  });

  describe('PUT - Atualização e Reordenação', () => {
    it('deve atualizar produto interno existente', async () => {
      updateProduct.mockResolvedValueOnce({
        id: 15,
        name: 'Vela Sagrada Família Atualizada',
        price: 30,
        modality: 'internal',
      });

      const { req, res } = createMocks({
        method: 'PUT',
        body: {
          id: 15,
          name: 'Vela Sagrada Família Atualizada',
          price: 30,
        },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      const data = JSON.parse(res._getData());
      expect(data.name).toBe('Vela Sagrada Família Atualizada');
      expect(updateProduct).toHaveBeenCalledWith(
        15,
        { name: 'Vela Sagrada Família Atualizada', price: 30 },
        { expectedModality: 'internal' },
      );
    });

    it('preserva frete e estoque em PUT parcial (sem injetar shipping_type, stock ou shipping_cost)', async () => {
      updateProduct.mockResolvedValue({ id: 15, modality: 'internal' });

      const toggle = createMocks({
        method: 'PUT',
        body: { id: 15, published: true },
      });
      await handler(toggle.req, toggle.res);

      expect(toggle.res._getStatusCode()).toBe(200);
      expect(updateProduct).toHaveBeenLastCalledWith(15, { published: true }, { expectedModality: 'internal' });

      const rename = createMocks({
        method: 'PUT',
        body: { id: 15, name: 'Novo nome' },
      });
      await handler(rename.req, rename.res);

      expect(rename.res._getStatusCode()).toBe(200);
      expect(updateProduct).toHaveBeenLastCalledWith(15, { name: 'Novo nome' }, { expectedModality: 'internal' });
    });

    it('aceita stock/shipping_cost válidos no PUT parcial e rejeita vazios, não numéricos, negativos ou fracionários com 400 sem chamar updateProduct', async () => {
      updateProduct.mockResolvedValue({ id: 15, modality: 'internal' });

      const validCases = [
        [{ shipping_cost: '15,90' }, { shipping_cost: 15.9 }],
        [{ shipping_cost: '0,00' }, { shipping_cost: 0 }],
        [{ stock: '12' }, { stock: 12 }],
        [{ stock: 0 }, { stock: 0 }],
      ];
      for (const [bodyFields, expectedDomainPayload] of validCases) {
        const valid = createMocks({
          method: 'PUT',
          body: { id: 15, ...bodyFields },
        });
        await handler(valid.req, valid.res);
        expect(valid.res._getStatusCode()).toBe(200);
        expect(updateProduct).toHaveBeenLastCalledWith(
          15,
          expectedDomainPayload,
          { expectedModality: 'internal' }
        );
      }

      updateProduct.mockClear();
      const invalidCases = [
        { stock: '' },
        { stock: '   ' },
        { stock: 'abc' },
        { stock: -5 },
        { stock: '-5' },
        { stock: 1.5 },
        { stock: '10abc' },
        { shipping_cost: '' },
        { shipping_cost: '   ' },
        { shipping_cost: 'abc' },
        { shipping_cost: -1 },
        { shipping_cost: '-10,00' },
        { shipping_cost: '19,90x' },
      ];
      for (const badFields of invalidCases) {
        const badCase = createMocks({
          method: 'PUT',
          body: { id: 15, ...badFields },
        });
        await handler(badCase.req, badCase.res);
        expect(badCase.res._getStatusCode()).toBe(400);
      }
      expect(updateProduct).not.toHaveBeenCalled();
    });

    it('deve reordenar itens com filtro estrito de modality internal quando action for reorder', async () => {
      const { req, res } = createMocks({
        method: 'PUT',
        body: {
          action: 'reorder',
          items: [
            { id: 1, position: 2 },
            { id: 2, position: 1 },
          ],
        },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(updateRecords).toHaveBeenCalledTimes(2);
      expect(updateRecords).toHaveBeenNthCalledWith(
        1,
        'products',
        { position: 2 },
        { id: 1, modality: 'internal' },
      );
      expect(updateRecords).toHaveBeenNthCalledWith(
        2,
        'products',
        { position: 1 },
        { id: 2, modality: 'internal' },
      );
      expect(logActivity).toHaveBeenCalledWith(
        'admin_user',
        'REORDENAR PRODUTOS INTERNOS',
        'PRODUCT',
        1,
        expect.any(String),
        expect.any(String)
      );
    });

    it('deve retornar 400 se a reordenação tiver items vazios', async () => {
      const { req, res } = createMocks({
        method: 'PUT',
        body: {
          action: 'reorder',
          items: [],
        },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve retornar 400 se id para atualização for inválido ou ausente', async () => {
      const { req, res } = createMocks({
        method: 'PUT',
        body: { name: 'Sem ID' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve retornar 400 se dados de atualização forem inválidos', async () => {
      const { req, res } = createMocks({
        method: 'PUT',
        body: { id: 10, price: 'invalido' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve retornar 404 se o produto a atualizar não existir ou pertencer à modalidade oposta', async () => {
      updateProduct.mockResolvedValueOnce(null);

      const { req, res } = createMocks({
        method: 'PUT',
        body: { id: 999, name: 'Inexistente' },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(404);
    });

    it('deve retornar 400 se PUT não enviar nenhum campo editável (NO_DATA_TO_UPDATE)', async () => {
      updateProduct.mockRejectedValueOnce(new Error('NO_DATA_TO_UPDATE'));

      const { req, res } = createMocks({
        method: 'PUT',
        body: { id: 15 },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
      expect(updateProduct).toHaveBeenCalledWith(15, {}, { expectedModality: 'internal' });
    });

    it('deve retornar 500 se updateProduct falhar com erro inesperado no PUT', async () => {
      updateProduct.mockRejectedValueOnce(new Error('DB write failure'));
      const errSpy = filterConsoleError(['Erro no handler InternalProducts']);
      try {
        const { req, res } = createMocks({
          method: 'PUT',
          body: { id: 15, name: 'Produto Atualizado' },
        });
        await handler(req, res);
        expect(res._getStatusCode()).toBe(500);
        expect(errSpy).toHaveBeenCalled();
      } finally {
        errSpy.mockRestore();
      }
    });
  });

  describe('DELETE - Remoção de produto interno', () => {
    it('deve remover produto interno com sucesso', async () => {
      deleteProduct.mockResolvedValueOnce(true);

      const { req, res } = createMocks({
        method: 'DELETE',
        body: { id: 15 },
      });

      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      const data = JSON.parse(res._getData());
      expect(data.success).toBe(true);
      expect(deleteProduct).toHaveBeenCalledWith(15, { expectedModality: 'internal' });
      expect(logActivity).toHaveBeenCalledWith(
        'admin_user',
        'EXCLUIR PRODUTO INTERNO',
        'PRODUCT',
        15,
        expect.any(String),
        expect.any(String)
      );
    });

    it('deve retornar 400 se o id para remoção for inválido', async () => {
      const { req, res } = createMocks({
        method: 'DELETE',
        body: {},
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve retornar 404 se o produto a excluir não existir', async () => {
      deleteProduct.mockResolvedValueOnce(false);

      const { req, res } = createMocks({
        method: 'DELETE',
        body: { id: 999 },
      });

      await handler(req, res);
      expect(res._getStatusCode()).toBe(404);
    });
  });

  describe('Métodos não permitidos', () => {
    it('deve retornar 405 para PATCH', async () => {
      const { req, res } = createMocks({ method: 'PATCH' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(405);
    });
  });
});
