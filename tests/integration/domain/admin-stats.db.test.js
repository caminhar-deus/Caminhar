/**
 * Testes de Integração com Banco Real (PostgreSQL) — Estatísticas Admin (`/api/admin/stats`).
 *
 * Valida contra container PostgreSQL real (Testcontainers) as 7 queries SQL
 * consolidadas com agregações condicionais `COUNT(*) FILTER (WHERE ...)` de
 * `pages/api/admin/stats.js` sobre `posts`, `musicas`, `videos`, `products`,
 * `users`, `dicas` e `orders` (OC-17 / ADR-0039).
 *
 * Para executar: npm run test:db:container
 * Requer: Docker disponível
 */
import { jest, describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import { createTestDb, applyMigrations, withTransaction, isDockerAvailable } from '../../helpers/db-test.js';
import statsHandler from '../../../pages/api/admin/stats.js';

let mockDbQuery = null;
let queryQueue = Promise.resolve();

jest.mock('../../../lib/infra/db.js', () => ({
  query: (...args) => {
    if (typeof mockDbQuery !== 'function') {
      return Promise.reject(new Error('mockDbQuery não configurado para este teste'));
    }
    return mockDbQuery(...args);
  },
}));

jest.mock('../../../lib/cache/cache.js', () => ({
  checkRateLimit: async () => false,
  invalidateCache: async () => {},
}));

jest.mock('../../../lib/auth/auth.js', () => ({
  withAuth: (handler) => handler,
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
  // O handler usa `Promise.all` (correto com o Pool em produção), mas o
  // cliente `pg` de uma transação não aceita queries concorrentes: o driver
  // emite "Calling client.query() when the client is already executing a
  // query" e remove o comportamento no pg@9. O adapter de teste serializa as
  // queries no único client, preservando a mesma transação e o mesmo resultado.
  queryQueue = Promise.resolve();
  mockDbQuery = (text, params) => {
    const run = queryQueue.then(() => tx.query(text, params));
    queryQueue = run.then(() => undefined, () => undefined);
    return run;
  };
});

afterEach(async () => {
  mockDbQuery = null;
  queryQueue = Promise.resolve();
  if (tx) {
    await tx.rollback();
  }
});

/**
 * describeIf condicional: só executa testes se Docker estiver disponível.
 */
const describeIf = isDockerAvailable() ? describe : describe.skip;

/**
 * Executa GET `/api/admin/stats` autenticado como `admin` sobre a transação ativa.
 */
async function fetchStats() {
  const { req, res } = createMocks({ method: 'GET' });
  req.user = { userId: 1, username: 'admin', role: 'admin' };
  await statsHandler(req, res);
  expect(res._getStatusCode()).toBe(200);
  return res._getJSONData();
}

describeIf('Estatísticas Admin (/api/admin/stats) — Integração com PostgreSQL Real', () => {
  it('executa todas as 7 queries COUNT(*) FILTER sem erro de schema e reflete os deltas inseridos na transação', async () => {
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const before = await fetchStats();

    // 1. posts (1 publicado, 1 rascunho)
    await tx.query(
      `INSERT INTO posts (title, slug, content, published) VALUES
        ($1, $2, 'Conteúdo A', true),
        ($3, $4, 'Conteúdo B', false)`,
      [`Post Pub ${suffix}`, `post-pub-${suffix}`, `Post Draft ${suffix}`, `post-draft-${suffix}`]
    );

    // 2. musicas (1 publicada, 1 rascunho)
    await tx.query(
      `INSERT INTO musicas (titulo, artista, url_spotify, published) VALUES
        ($1, 'Artista', 'https://open.spotify.com/track/1234567890123456789012', true),
        ($2, 'Artista', 'https://open.spotify.com/track/2234567890123456789012', false)`,
      [`Música Pub ${suffix}`, `Música Draft ${suffix}`]
    );

    // 3. videos (1 publicado, 1 rascunho)
    await tx.query(
      `INSERT INTO videos (titulo, url_youtube, published) VALUES
        ($1, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', true),
        ($2, 'https://www.youtube.com/watch?v=oHg5SJYRHA0', false)`,
      [`Vídeo Pub ${suffix}`, `Vídeo Draft ${suffix}`]
    );

    // 4. products (2 externos e 2 internos — 1 publicado e 1 rascunho em cada modalidade)
    await tx.query(
      `INSERT INTO products (name, price, image_url, link, modality, stock, published) VALUES
        ($1, 49.90, '["https://example.com/a.jpg"]', 'https://mercadolivre.com.br/a', 'external', 0, true),
        ($2, 59.90, '["https://example.com/b.jpg"]', 'https://mercadolivre.com.br/b', 'external', 0, false),
        ($3, 79.90, '["https://example.com/c.jpg"]', '', 'internal', 5, true),
        ($4, 89.90, '["https://example.com/d.jpg"]', '', 'internal', 3, false)`,
      [`Ext Pub ${suffix}`, `Ext Draft ${suffix}`, `Int Pub ${suffix}`, `Int Draft ${suffix}`]
    );

    // 5. users (1 ativo hoje via last_login_at = CURRENT_TIMESTAMP)
    await tx.query(
      `INSERT INTO users (username, password, role, last_login_at) VALUES ($1, $2, 'user', CURRENT_TIMESTAMP)`,
      [`stats_user_${suffix}`, '$2a$10$dummyhashfortestingonly00000000000000000000000000']
    );

    // 6. dicas (1 publicada, 1 rascunho)
    await tx.query(
      `INSERT INTO dicas (name, content, published) VALUES
        ($1, 'Mensagem A', true),
        ($2, 'Mensagem B', false)`,
      [`Dica Pub ${suffix}`, `Dica Draft ${suffix}`]
    );

    // 7. orders (6 pedidos cobrindo os filtros de payment_method, incluindo ticket/boleto/bolbradesco, e order_status)
    const { rows: customerRows } = await tx.query(
      `INSERT INTO customers (name, email) VALUES ($1, $2) RETURNING id`,
      [`Cliente Stats ${suffix}`, `stats.${suffix}@example.com`]
    );
    const customerId = customerRows[0].id;

    await tx.query(
      `INSERT INTO orders (customer_id, product_name, unit_price, quantity, total_amount, shipping_address, payment_method, payment_status, order_status) VALUES
        ($1, 'Terço', 50.00, 1, 50.00, 'Rua A, 10', 'pix', 'approved', 'paid'),
        ($1, 'Bíblia', 90.00, 1, 90.00, 'Rua A, 10', 'credit_card', 'in_process', 'preparing'),
        ($1, 'Vela', 25.00, 1, 25.00, 'Rua A, 10', 'debit_card', 'approved', 'shipped'),
        ($1, 'Livro', 60.00, 1, 60.00, 'Rua A, 10', 'bolbradesco', 'pending', 'awaiting_payment'),
        ($1, 'Novena', 30.00, 1, 30.00, 'Rua A, 10', 'boleto', 'pending', 'awaiting_payment'),
        ($1, 'Escapulário', 20.00, 1, 20.00, 'Rua A, 10', 'ticket', 'cancelled', 'cancelled')`,
      [customerId]
    );

    const after = await fetchStats();

    expect(after.posts - before.posts).toBe(2);
    expect(after.postsPublished - before.postsPublished).toBe(1);
    expect(after.postsDraft - before.postsDraft).toBe(1);

    expect(after.musicas - before.musicas).toBe(2);
    expect(after.musicasPublished - before.musicasPublished).toBe(1);
    expect(after.musicasDraft - before.musicasDraft).toBe(1);

    expect(after.videos - before.videos).toBe(2);
    expect(after.videosPublished - before.videosPublished).toBe(1);
    expect(after.videosDraft - before.videosDraft).toBe(1);

    expect(after.products - before.products).toBe(2);
    expect(after.productsPublished - before.productsPublished).toBe(1);
    expect(after.productsDraft - before.productsDraft).toBe(1);

    expect(after.internalProducts - before.internalProducts).toBe(2);
    expect(after.internalProductsPublished - before.internalProductsPublished).toBe(1);
    expect(after.internalProductsDraft - before.internalProductsDraft).toBe(1);

    expect(after.users - before.users).toBe(1);
    expect(after.usersToday - before.usersToday).toBe(1);
    expect(after.usersMonth - before.usersMonth).toBe(1);
    expect(after.usersYear - before.usersYear).toBe(1);

    expect(after.dicas - before.dicas).toBe(2);
    expect(after.dicasPublished - before.dicasPublished).toBe(1);
    expect(after.dicasDraft - before.dicasDraft).toBe(1);

    expect(after.sales - before.sales).toBe(6);
    expect(after.salesPaymentPix - before.salesPaymentPix).toBe(1);
    expect(after.salesPaymentCreditCard - before.salesPaymentCreditCard).toBe(1);
    expect(after.salesPaymentDebitCard - before.salesPaymentDebitCard).toBe(1);
    expect(after.salesPaymentTicket - before.salesPaymentTicket).toBe(3);
    expect(after.salesOrderPaid - before.salesOrderPaid).toBe(1);
    expect(after.salesOrderPreparing - before.salesOrderPreparing).toBe(1);
    expect(after.salesOrderShipped - before.salesOrderShipped).toBe(1);
    expect(after.salesOrderAwaitingPayment - before.salesOrderAwaitingPayment).toBe(2);
    expect(after.salesOrderCancelled - before.salesOrderCancelled).toBe(1);
  });
});
