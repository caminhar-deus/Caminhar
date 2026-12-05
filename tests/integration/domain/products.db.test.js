/**
 * Testes de Integração com Banco Real (PostgreSQL) — Produtos.
 * 
 * Valida queries SQL reais, constraints, transações e comportamento
 * das funções de domínio em um container PostgreSQL via Testcontainers.
 * 
 * Para executar: npm run test:db:container
 * Requer: Docker disponível
 */
import { jest } from '@jest/globals';
import { createTestDb, applyMigrations, withTransaction, isDockerAvailable } from '../../helpers/db-test.js';
import { updateProduct } from '../../../lib/domain/products.js';

let mockDbQuery = null;

jest.mock('../../../lib/infra/db.js', () => ({
  query: (...args) => {
    if (typeof mockDbQuery !== 'function') {
      return Promise.reject(new Error('mockDbQuery não configurado para este teste'));
    }
    return mockDbQuery(...args);
  },
}));

let pool;
let tx;

beforeAll(async () => {
  if (!isDockerAvailable()) {
    return;
  }
  pool = createTestDb();
  await applyMigrations();
});

afterAll(async () => {
  if (tx && typeof tx.rollback === 'function') {
    try { await tx.rollback(); } catch { /* rollback de segurança */ }
  }
  if (pool) {
    await pool.end();
  }
});

beforeEach(async () => {
  if (!pool) return;
  tx = await withTransaction(pool);
  mockDbQuery = (text, params) => tx.query(text, params);
});

afterEach(async () => {
  mockDbQuery = null;
  if (tx) {
    await tx.rollback();
  }
});

/**
 * Helper para criar um produto de teste usando query direta.
 */
async function insertTestProduct(overrides = {}) {
  const defaults = {
    name: 'Produto de Teste',
    price: '99.90',
    image_url: JSON.stringify([`https://example.com/img/prod-${Date.now()}.jpg`]),
    description: 'Descrição do produto de teste.',
    link: `https://mercadolivre.com.br/prod-${Date.now()}`,
    category: 'geral',
    published: true,
    position: 0,
    created_at: null,
  };
  const data = { ...defaults, ...overrides };

  const result = await tx.query(
    `INSERT INTO products (name, price, image_url, description, link, category, published, position, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::timestamptz, CURRENT_TIMESTAMP))
     RETURNING *`,
    [
      data.name,
      data.price,
      data.image_url,
      data.description,
      data.link,
      data.category,
      data.published,
      data.position,
      data.created_at,
    ]
  );
  return result.rows[0];
}

/**
 * describeIf condicional: só executa testes se Docker estiver disponível.
 */
const describeIf = isDockerAvailable() ? describe : describe.skip;

describeIf('Produtos — Integração com PostgreSQL Real', () => {
  it('deve criar um produto e retornar o registro com ID gerado', async () => {
    const product = await insertTestProduct({
      name: 'Novo Produto',
      price: '199.90',
    });

    expect(product).toHaveProperty('id');
    expect(product.id).toEqual(expect.any(Number));
    expect(product.name).toBe('Novo Produto');
    expect(product.price).toBe('199.90');
    expect(product.published).toBe(true);
    expect(product.created_at).toBeTruthy();
    expect(product.updated_at).toBeTruthy();
  });

  it('deve criar produto com valores padrão para campos opcionais', async () => {
    const product = await insertTestProduct({
      name: 'Produto Mínimo',
      price: '49.90',
      link: null,
    });

    expect(product.description).toBe('Descrição do produto de teste.');
    expect(product.link).toBeNull();
    expect(product.category).toBe('geral');
    expect(product.position).toBe(0);
  });

  it('deve ler um produto por ID após criar', async () => {
    const created = await insertTestProduct({
      name: 'Produto para Leitura',
      price: '59.90',
    });

    const result = await tx.query('SELECT * FROM products WHERE id = $1', [created.id]);
    const found = result.rows[0];

    expect(found).toBeTruthy();
    expect(found.name).toBe('Produto para Leitura');
    expect(found.id).toBe(created.id);
  });

  it('deve listar produtos com paginação', async () => {
    for (let i = 1; i <= 5; i++) {
      await insertTestProduct({
        name: `Produto Paginado ${i}`,
        price: `${i * 10}.00`,
      });
    }

    const page1 = await tx.query('SELECT * FROM products ORDER BY id LIMIT 2 OFFSET 0');
    expect(page1.rows).toHaveLength(2);

    const page2 = await tx.query('SELECT * FROM products ORDER BY id LIMIT 2 OFFSET 2');
    expect(page2.rows).toHaveLength(2);
    expect(page2.rows[0].id).toBe(page1.rows[1].id + 1);
  });

  it('PUT parcial (toggle published) preserva shipping_type e shipping_cost no PostgreSQL real', async () => {
    const inserted = await tx.query(
      `INSERT INTO products
         (name, price, image_url, description, link, category, modality, stock,
          shipping_type, shipping_cost, published, position, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'internal', $7, $8, $9, true, 0, CURRENT_TIMESTAMP)
       RETURNING *`,
      [
        'Produto com Frete Fixo (db)',
        '49.90',
        JSON.stringify(['https://example.com/img/frete-fixo.jpg']),
        'Produto interno com frete fixo',
        '',
        'geral',
        7,
        'fixed',
        '12.50',
      ]
    );

    const updated = await updateProduct(inserted.rows[0].id, { published: false });

    expect(updated.published).toBe(false);
    expect(updated.shipping_type).toBe('fixed');
    expect(Number(updated.shipping_cost)).toBe(12.5);
    expect(updated.stock).toBe(7);
  });

  it('deve atualizar campos de um produto', async () => {
    const created = await insertTestProduct({
      name: 'Produto Original',
      price: '29.90',
    });

    await tx.query(
      'UPDATE products SET name = $1, price = $2 WHERE id = $3',
      ['Produto Atualizado', '39.90', created.id]
    );

    const result = await tx.query('SELECT * FROM products WHERE id = $1', [created.id]);
    const updated = result.rows[0];

    expect(updated.name).toBe('Produto Atualizado');
    expect(updated.price).toBe('39.90');
  });

  it('deve deletar um produto', async () => {
    const created = await insertTestProduct({
      name: 'Produto para Deletar',
      price: '10.00',
    });

    await tx.query('DELETE FROM products WHERE id = $1', [created.id]);

    const result = await tx.query('SELECT * FROM products WHERE id = $1', [created.id]);
    expect(result.rows).toHaveLength(0);
  });

  it('deve rejeitar inserção sem nome (NOT NULL)', async () => {
    await expect(
      tx.query(
        'INSERT INTO products (price, image_url) VALUES ($1, $2) RETURNING *',
        ['99.90', JSON.stringify(['https://example.com/img.jpg'])]
      )
    ).rejects.toThrow();
  });

  it('deve rejeitar inserção sem price (NOT NULL)', async () => {
    await expect(
      tx.query(
        'INSERT INTO products (name, image_url) VALUES ($1, $2) RETURNING *',
        ['Sem Preço', JSON.stringify(['https://example.com/img.jpg'])]
      )
    ).rejects.toThrow();
  });

  it('deve retornar lista vazia para página acima do total', async () => {
    const result = await tx.query('SELECT * FROM products ORDER BY id LIMIT 10 OFFSET 100');
    expect(result.rows).toHaveLength(0);
  });

  it('deve aceitar LIMIT 0 (sem resultados)', async () => {
    const result = await tx.query('SELECT * FROM products ORDER BY id LIMIT 0 OFFSET 0');
    expect(result.rows).toHaveLength(0);
  });

  it('deve filtrar produtos publicados (published = true)', async () => {
    await insertTestProduct({ name: 'Publicado 1', price: '10.00', published: true });
    await insertTestProduct({ name: 'Não Publicado', price: '20.00', published: false });

    const result = await tx.query(
      'SELECT * FROM products WHERE published = true ORDER BY id'
    );
    expect(result.rows.every(r => r.published === true)).toBe(true);
  });

  it('deve ordenar produtos por position ASC, id ASC', async () => {
    await insertTestProduct({ name: 'Segundo', price: '10.00', position: 2 });
    await insertTestProduct({ name: 'Primeiro', price: '20.00', position: 1 });

    const result = await tx.query('SELECT * FROM products ORDER BY position ASC, id ASC');
    expect(result.rows[0].position).toBeLessThanOrEqual(result.rows[1].position);
  });

  // ── Ordenação pública de /api/products (item AF, migration 022) ─────────────
  // Cláusulas idênticas às de `orderByMap` em lib/domain/products.js (travadas
  // em tests/unit/domain/products.test.js).

  it('migration 022 aplicada: idx_products_recent existe com chave (published, created_at DESC, id DESC)', async () => {
    const idx = await tx.query(
      "SELECT indexdef FROM pg_indexes WHERE tablename = 'products' AND indexname = 'idx_products_recent'"
    );
    expect(idx.rows).toHaveLength(1);
    expect(idx.rows[0].indexdef).toContain('(published, created_at DESC, id DESC)');
  });

  it('desempata de forma determinística por id em created_at igual e em price igual', async () => {
    const sameTs = '2025-05-10T12:00:00Z';
    const p1 = await insertTestProduct({ name: 'P1', price: '49.90', created_at: sameTs });
    const p2 = await insertTestProduct({ name: 'P2', price: '49.90', created_at: sameTs });
    const p3 = await insertTestProduct({ name: 'P3', price: '89.90', created_at: sameTs });

    const recent = await tx.query('SELECT id FROM products ORDER BY created_at DESC, id DESC');
    expect(recent.rows.map((r) => r.id)).toEqual([p3.id, p2.id, p1.id]);

    const oldest = await tx.query('SELECT id FROM products ORDER BY created_at ASC, id ASC');
    expect(oldest.rows.map((r) => r.id)).toEqual([p1.id, p2.id, p3.id]);

    const priceAsc = await tx.query('SELECT id FROM products ORDER BY price ASC, id ASC');
    expect(priceAsc.rows.map((r) => r.id)).toEqual([p1.id, p2.id, p3.id]);

    const priceDesc = await tx.query('SELECT id FROM products ORDER BY price DESC, id DESC');
    expect(priceDesc.rows.map((r) => r.id)).toEqual([p3.id, p2.id, p1.id]);
  });

  it('os índices atendem as ordens públicas: default/oldest sem Sort explícito, positioned pelo índice de paginação', async () => {
    await tx.query('SET LOCAL enable_seqscan = off');
    await tx.query('SET LOCAL enable_bitmapscan = off');
    await tx.query('SET LOCAL enable_sort = off');

    const plan = async (orderBy) => {
      const res = await tx.query(
        `EXPLAIN SELECT id, name, price FROM products WHERE published = true ORDER BY ${orderBy} LIMIT 12`
      );
      return res.rows.map((r) => r['QUERY PLAN']).join('\n');
    };

    const recent = await plan('created_at DESC, id DESC');
    expect(recent).toContain('idx_products_recent');
    expect(recent).not.toMatch(/\bSort\b/);

    const oldest = await plan('created_at ASC, id ASC');
    expect(oldest).toContain('Index Scan Backward using idx_products_recent');
    expect(oldest).not.toMatch(/\bSort\b/);

    const positioned = await plan('position ASC, id ASC');
    expect(positioned).toContain('idx_products_pagination');
  });

  it('deve contar o total de registros corretamente', async () => {
    await insertTestProduct({ name: 'Contagem 1', price: '10.00' });
    await insertTestProduct({ name: 'Contagem 2', price: '20.00' });

    const result = await tx.query('SELECT COUNT(*) FROM products');
    expect(parseInt(result.rows[0].count, 10)).toBe(2);
  });

  it('deve executar ROLLBACK em caso de erro no meio da transação', async () => {
    await insertTestProduct({ name: 'Produto Válido', price: '30.00' });

    // Tenta inserir com NOT NULL violado
    //
    // O PostgreSQL aborta a transação após o primeiro erro (SQLSTATE 25P02):
    // todo comando seguinte falha com "current transaction is aborted…".
    // Savepoint desfaza APENAS o comando que falhou e permite seguir lendo o
    // estado da transação — sem ele o assert abaixo é impossível em banco real.
    await tx.query('SAVEPOINT antes_do_erro');
    await expect(
      tx.query(
        'INSERT INTO products (name, price, image_url) VALUES ($1, $2, $3) RETURNING *',
        ['Sem Imagens', '50.00', null]
      )
    ).rejects.toThrow();
    await tx.query('ROLLBACK TO SAVEPOINT antes_do_erro');

    const countResult = await tx.query("SELECT COUNT(*) FROM products WHERE name LIKE 'Produto%'");
    expect(parseInt(countResult.rows[0].count, 10)).toBe(1);
  });

  it('deve deduplicar categorias publicadas sem diferenciar caixa/espaços e filtrar por LOWER(BTRIM(category)) em ambas modalidades', async () => {
    await insertTestProduct({ name: 'Bíblia A', price: '89.90', category: 'Livros', published: true });
    await insertTestProduct({ name: 'Bíblia B', price: '79.90', category: ' livros ', published: true });
    await insertTestProduct({ name: 'Terço Interno', price: '39.90', category: 'Terços', published: true });
    await insertTestProduct({ name: 'Só Espaços', price: '19.90', category: '   ', published: true });
    await insertTestProduct({ name: 'Rascunho', price: '29.90', category: 'Oculta', published: false });

    const facet = await tx.query(
      `SELECT DISTINCT ON (LOWER(BTRIM(category))) BTRIM(category) AS category
       FROM products
       WHERE published = true AND category IS NOT NULL AND BTRIM(category) <> ''
       ORDER BY LOWER(BTRIM(category)) ASC, BTRIM(category) ASC`
    );
    const categories = facet.rows.map((r) => r.category);
    expect(categories).toHaveLength(2);
    expect(categories.map((c) => c.toLowerCase())).toEqual(['livros', 'terços']);

    const filtered = await tx.query(
      `SELECT name FROM products
       WHERE published = true AND LOWER(BTRIM(category)) = LOWER(BTRIM($1))
       ORDER BY id ASC`,
      ['livros']
    );
    expect(filtered.rows.map((r) => r.name)).toEqual(['Bíblia A', 'Bíblia B']);
  });
});