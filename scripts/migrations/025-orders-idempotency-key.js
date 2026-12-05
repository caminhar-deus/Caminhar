#!/usr/bin/env node

const MIGRATION_NAME = '025-orders-idempotency-key';

/**
 * Migration 025: idempotência durável do checkout em `orders`.
 *
 * O checkout já deduplicava tentativas via cache (`checkout:idem:<customerId>:<key>`,
 * TTL de 300s — ADR-0044). Esta migration adiciona a fonte durável:
 * - `orders.idempotency_key`: chave `X-Idempotency-Key` da tentativa que criou o pedido;
 * - `ux_orders_customer_idempotency_key`: índice UNIQUE parcial por cliente, ignorando
 *   pedidos sem chave (compras antigas e pedidos criados fora do checkout).
 *
 * O escopo por `customer_id` espelha a chave de cache e impede que a mesma chave de
 * dois visitantes diferentes colida. Sem `BEGIN`/`COMMIT` internos pois
 * `scripts/migrate.js` já abre transação.
 */
const UP_SQL = `
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128);

CREATE UNIQUE INDEX IF NOT EXISTS ux_orders_customer_idempotency_key
  ON orders (customer_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

ANALYZE orders;
`;

const DOWN_SQL = `
DROP INDEX IF EXISTS ux_orders_customer_idempotency_key;
ALTER TABLE orders DROP COLUMN IF EXISTS idempotency_key;
`;

/**
 * Aplica a migração.
 * @param {import('pg').PoolClient} client - Cliente PostgreSQL da transação
 */
export async function up(client) {
  console.log(`   ↳ ${MIGRATION_NAME}: adicionando idempotency_key e índice único parcial em orders...`);
  await client.query(UP_SQL);
  console.log(`   ✅ ${MIGRATION_NAME} concluída.`);
}

/**
 * Reverte a migração.
 * @param {import('pg').PoolClient} client - Cliente PostgreSQL da transação
 */
export async function down(client) {
  await client.query(DOWN_SQL);
}
