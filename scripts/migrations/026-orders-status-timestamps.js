#!/usr/bin/env node

const MIGRATION_NAME = '026-orders-status-timestamps';

/**
 * Migration 026: timestamps dedicados de pagamento e cancelamento em `orders`.
 *
 * `updated_at` é alterado por edições operacionais posteriores (como inclusão de
 * `tracking_code` ou sincronizações de metadados do gateway). Para exibir com
 * precisão na tela `Minha Conta` a `Data do pagamento` e a `Data do cancelamento`,
 * persistimos `paid_at` e `cancelled_at` na tabela `orders`, com backfill seguro
 * para pedidos históricos. Sem `BEGIN`/`COMMIT` internos pois `scripts/migrate.js`
 * já abre transação.
 */
const UP_SQL = `
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;

UPDATE orders
   SET paid_at = COALESCE(paid_at, updated_at, created_at)
 WHERE paid_at IS NULL
   AND order_status IN ('paid', 'preparing', 'shipped', 'delivered');

UPDATE orders
   SET cancelled_at = COALESCE(cancelled_at, updated_at, created_at)
 WHERE cancelled_at IS NULL
   AND order_status = 'cancelled';

ANALYZE orders;
`;

const DOWN_SQL = `
ALTER TABLE orders
  DROP COLUMN IF EXISTS cancelled_at,
  DROP COLUMN IF EXISTS paid_at;
`;

/**
 * Aplica a migração.
 * @param {import('pg').PoolClient} client - Cliente PostgreSQL da transação
 */
export async function up(client) {
  console.log(`   ↳ ${MIGRATION_NAME}: adicionando paid_at e cancelled_at em orders...`);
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
