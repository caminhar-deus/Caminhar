import { jest, describe, it, expect, beforeEach } from '@jest/globals';

jest.mock('../../../../lib/infra/db.js', () => ({
  query: jest.fn(),
}));

jest.mock('../../../../lib/crud/crud.js', () => ({
  createRecord: jest.fn(),
  updateRecords: jest.fn(),
  deleteRecords: jest.fn(),
  raw: jest.fn((value) => value),
}));

import {
  getPaginatedProducts,
  getProductCategories,
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../../../../lib/domain/products.js';
import { query } from '../../../../lib/infra/db.js';
import { createRecord, updateRecords, deleteRecords } from '../../../../lib/crud/crud.js';

describe('Domínio - Products (lib/domain/products.js)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPaginatedProducts', () => {
    it('deve retornar produtos paginados e formatar o preço em Real', async () => {
      query
        .mockResolvedValueOnce({ rows: [{ count: '3' }] }) // COUNT
        .mockResolvedValueOnce({ rows: [{ id: 1, name: 'Camiseta', price: '49.90' }] }); // SELECT

      const result = await getPaginatedProducts(1, 2, {});

      expect(result.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].formatted_price).toContain('49,90');
      expect(query).toHaveBeenCalledTimes(2);
    });

    it('deve aplicar filtros de busca, preço mínimo e máximo no WHERE', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '1' }] });
      query.mockResolvedValueOnce({ rows: [{ id: 2, name: 'Bíblia', price: null }] });

      const result = await getPaginatedProducts(1, 10, { search: 'bíblia', minPrice: 10, maxPrice: 100 });

      const selectSql = query.mock.calls[0][0];
      expect(selectSql).toContain('published = true');
      expect(selectSql).toContain('ILIKE');
      expect(selectSql).toContain('price >= $2');
      expect(selectSql).toContain('price <= $3');
      // Preço nulo cai no fallback R$ 0,00
      expect(result.data[0].formatted_price).toContain('0,00');
    });
  });

  describe('getAllProducts', () => {
    it('deve retornar todos os produtos sem filtros', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '4' }] });
      query.mockResolvedValueOnce({ rows: [{ id: 9, name: 'Produto', price: '10' }] });

      const result = await getAllProducts(1, 20);

      expect(result.pagination).toEqual({ page: 1, limit: 20, total: 4, totalPages: 1 });
      expect(query).toHaveBeenLastCalledWith(
        'SELECT * FROM products ORDER BY position ASC, id ASC LIMIT $1 OFFSET $2',
        [20, 0],
      );
    });

    it('deve buscar por nome/descrição e paginar o conjunto filtrado', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '2' }] });
      query.mockResolvedValueOnce({ rows: [{ id: 2, name: 'Bíblia', price: '10' }] });

      const result = await getAllProducts(1, 10, 'Bíblia');

      expect(query).toHaveBeenNthCalledWith(
        1,
        'SELECT COUNT(*) FROM products WHERE (name ILIKE $1 OR description ILIKE $1)',
        ['%Bíblia%'],
      );
      expect(query).toHaveBeenNthCalledWith(
        2,
        'SELECT * FROM products WHERE (name ILIKE $1 OR description ILIKE $1) ORDER BY position ASC, id ASC LIMIT $2 OFFSET $3',
        ['%Bíblia%', 10, 0],
      );
      expect(result.pagination).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
    });

    it('deve filtrar por modalidade (internal ou external) no WHERE', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '1' }] });
      query.mockResolvedValueOnce({ rows: [{ id: 5, name: 'Terço', modality: 'internal' }] });

      const res = await getAllProducts(1, 10, 'Terço', 'internal');
      expect(query.mock.calls[0][0]).toContain('modality = $2');
      expect(query.mock.calls[0][1]).toEqual(['%Terço%', 'internal']);
      expect(res.data).toHaveLength(1);

      query.mockResolvedValueOnce({ rows: [{ count: '1' }] });
      query.mockResolvedValueOnce({ rows: [{ id: 6, name: 'Externo', modality: 'external' }] });

      const res2 = await getAllProducts(1, 10, '', 'external');
      expect(query.mock.calls[2][0]).toContain('modality = $1');
      expect(query.mock.calls[2][1]).toEqual(['external']);
      expect(res2.data).toHaveLength(1);
    });
  });

  describe('createProduct', () => {
    it('deve definir a posição como próximo item e criar o produto', async () => {
      query.mockResolvedValueOnce({ rows: [{ max_pos: 5 }] });
      createRecord.mockResolvedValueOnce({ id: 6, name: 'Novo' });

      const result = await createProduct({
        name: 'Novo',
        description: 'desc',
        price: 10,
        image_url: 'img',
        category: 'livro',
        link: 'link',
      });

      expect(query).toHaveBeenCalledWith('SELECT COALESCE(MAX(position), 0) as max_pos FROM products');
      expect(createRecord).toHaveBeenCalledWith('products', {
        name: 'Novo',
        description: 'desc',
        price: 10,
        image_url: 'img',
        category: 'livro',
        link: 'link',
        position: 6,
      });
      expect(result).toEqual({ id: 6, name: 'Novo' });
    });

    it('deve usar posição 1 e aplicar defaults quando não houver produtos', async () => {
      query.mockResolvedValueOnce({ rows: [{ max_pos: null }] });
      createRecord.mockResolvedValueOnce({ id: 1, name: 'X' });

      await createProduct({ name: 'X', price: 5 });

      expect(createRecord).toHaveBeenCalledWith('products', expect.objectContaining({
        position: 1,
        description: '',
        image_url: '',
        category: 'geral',
        link: '',
      }));
    });
  });

  describe('updateProduct', () => {
    it('deve atualizar apenas os campos informados e adicionar updated_at', async () => {
      updateRecords.mockResolvedValueOnce([{ id: 1, name: 'Editado' }]);

      const [updatedWithoutOpt] = [await updateProduct(1, { name: 'Editado', price: 20 })];

      expect(updateRecords).toHaveBeenCalledWith(
        'products',
        { name: 'Editado', price: 20, updated_at: 'CURRENT_TIMESTAMP' },
        { id: 1 },
      );
      expect(updatedWithoutOpt).toEqual({ id: 1, name: 'Editado' });
    });

    it('deve restringir WHERE por modality quando expectedModality for informado', async () => {
      updateRecords.mockResolvedValueOnce([{ id: 10, name: 'Interno', modality: 'internal' }]);

      const result = await updateProduct(10, { name: 'Interno' }, { expectedModality: 'internal' });

      expect(updateRecords).toHaveBeenCalledWith(
        'products',
        { name: 'Interno', updated_at: 'CURRENT_TIMESTAMP' },
        { id: 10, modality: 'internal' },
      );
      expect(result).toEqual({ id: 10, name: 'Interno', modality: 'internal' });
    });

    it('deve lançar erro quando nenhum campo for informado', async () => {
      await expect(updateProduct(1, {})).rejects.toThrow('NO_DATA_TO_UPDATE');
      expect(updateRecords).not.toHaveBeenCalled();
    });
  });

  describe('deleteProduct', () => {
    it('deve remover o produto pelo id e respeitar expectedModality quando informado', async () => {
      deleteRecords.mockResolvedValueOnce([{ id: 7 }]);

      const result = await deleteProduct(7);

      expect(deleteRecords).toHaveBeenCalledWith('products', { id: 7 });
      expect(result).toEqual({ id: 7 });

      deleteRecords.mockResolvedValueOnce([]);
      const scopedResult = await deleteProduct(8, { expectedModality: 'external' });
      expect(deleteRecords).toHaveBeenCalledWith('products', { id: 8, modality: 'external' });
      expect(scopedResult).toBeUndefined();
    });
  });

  describe('getProductCategories e campos de modalidade/frete/ordenação', () => {
    it('deve retornar as categorias distintas dos produtos publicados deduplicadas sem diferenciar caixa/espaços', async () => {
      query.mockResolvedValueOnce({ rows: [{ category: 'Livros' }, { category: 'Terços' }] });
      const categories = await getProductCategories();
      expect(categories).toEqual(['Livros', 'Terços']);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT DISTINCT ON (LOWER(BTRIM(category))) BTRIM(category) AS category')
      );
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining("BTRIM(category) <> ''")
      );
    });

    it('deve filtrar por category (case-insensitive e com trim) e modality em getPaginatedProducts', async () => {
      query
        .mockResolvedValueOnce({ rows: [{ count: '1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 10, name: 'Terço Interno', price: '50.00' }] });

      await getPaginatedProducts(1, 12, { category: '  terços  ', modality: 'internal' }, 'price_desc');
      const sql = query.mock.calls[0][0];
      expect(sql).toContain('LOWER(BTRIM(category)) = LOWER(BTRIM($1))');
      expect(sql).toContain('modality = $2');
      expect(query.mock.calls[0][1]).toEqual(['terços', 'internal', 12, 0]);
      expect(query.mock.calls[1][0]).toContain('ORDER BY price DESC, id DESC');
    });

    it('deve ignorar category composta apenas por espaços em getPaginatedProducts', async () => {
      query
        .mockResolvedValueOnce({ rows: [{ count: '2' }] })
        .mockResolvedValueOnce({ rows: [] });

      await getPaginatedProducts(1, 12, { category: '   ' });
      expect(query.mock.calls[0][0]).not.toContain('category');
    });

    it('deve propagar campos completos em createProduct e updateProduct (modality, stock, shipping_type, shipping_cost, published)', async () => {
      query.mockResolvedValueOnce({ rows: [{ max_pos: 2 }] });
      createRecord.mockResolvedValueOnce({ id: 99, name: 'Interno' });

      await createProduct({
        name: 'Interno',
        price: '45.00',
        published: true,
        modality: 'internal',
        stock: '15',
        shipping_type: 'fixed',
        shipping_cost: '12.50',
      });

      expect(createRecord).toHaveBeenCalledWith('products', expect.objectContaining({
        published: true,
        modality: 'internal',
        stock: 15,
        shipping_type: 'fixed',
        shipping_cost: 12.5,
      }));

      updateRecords.mockResolvedValueOnce([{ id: 99, name: 'Atualizado' }]);
      await updateProduct(99, {
        description: 'Nova desc',
        image_url: 'https://img.jpg',
        category: 'geral',
        link: 'https://link.com',
        published: false,
        modality: 'external',
        stock: -3,
        shipping_type: 'free',
        shipping_cost: '',
      });

      expect(updateRecords).toHaveBeenCalledWith(
        'products',
        expect.objectContaining({
          description: 'Nova desc',
          image_url: 'https://img.jpg',
          category: 'geral',
          link: 'https://link.com',
          published: false,
          modality: 'external',
          stock: 0,
          shipping_type: 'free',
          shipping_cost: 0,
        }),
        { id: 99 }
      );
    });
  });
});