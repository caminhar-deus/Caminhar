/**
 * Testes de Integração com Banco Real (PostgreSQL) — Expiração e Advisory Lock (`lib/maintenance/expire-orders.js`).
 *
 * Prova em PostgreSQL real (Testcontainers) a exclusão mútua do advisory lock
 * de sessão `pg_try_advisory_lock(724001336)` entre conexões concorrentes e a
 * liberação garantida via `pg_advisory_unlock` mesmo em falha de execução.
 *
 * Para executar: npm run test:db:container
 * Requer: Docker disponível
 */
import { jest, describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { createTestDb, applyMigrations, isDockerAvailable } from '../../helpers/db-test.js';
import { runExpireAbandonedOrders } from '../../../lib/maintenance/expire-orders.js';

const ADVISORY_LOCK_KEY = 724001336;

let pool;

beforeAll(async () => {
  if (!isDockerAvailable()) {
    return;
  }
  pool = createTestDb();
  await applyMigrations();
});

afterAll(async () => {
  if (pool) {
    await pool.end();
  }
});

const describeIf = isDockerAvailable() ? describe : describe.skip;

describeIf('Manutenção de pedidos (expire-orders) — Advisory Lock em PostgreSQL Real', () => {
  it('bloqueia execução concorrente (lock_not_acquired) enquanto outra sessão detém o advisory lock e libera após o unlock', async () => {
    const holderClient = await pool.connect();
    let holderLocked = false;

    try {
      const lockRes = await holderClient.query('SELECT pg_try_advisory_lock($1) AS locked', [
        ADVISORY_LOCK_KEY,
      ]);
      holderLocked = lockRes.rows[0]?.locked === true;
      expect(holderLocked).toBe(true);

      const expireFn = jest.fn();
      const invalidateFn = jest.fn().mockResolvedValue(true);

      const blockedResult = await runExpireAbandonedOrders(
        { dryRun: true },
        { pool, expireFn, invalidateFn, env: {} }
      );
      expect(blockedResult).toEqual({ skipped: true, reason: 'lock_not_acquired' });
      expect(expireFn).not.toHaveBeenCalled();

      await holderClient.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]);
      holderLocked = false;

      const summary = {
        dryRun: true,
        checkedCount: 0,
        expiredCount: 0,
        reconciledToPaidCount: 0,
        reconciledTerminalCount: 0,
        keptPendingCount: 0,
        errorCount: 0,
      };
      expireFn.mockResolvedValueOnce(summary);

      const completedResult = await runExpireAbandonedOrders(
        { dryRun: true },
        { pool, expireFn, invalidateFn, env: {} }
      );
      expect(completedResult).toEqual(summary);
      expect(expireFn).toHaveBeenCalledTimes(1);

      // Prova que `runExpireAbandonedOrders` liberou o lock no `finally`
      const reacquireRes = await holderClient.query('SELECT pg_try_advisory_lock($1) AS locked', [
        ADVISORY_LOCK_KEY,
      ]);
      holderLocked = reacquireRes.rows[0]?.locked === true;
      expect(holderLocked).toBe(true);
    } finally {
      if (holderLocked) {
        await holderClient
          .query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY])
          .catch(() => {});
      }
      holderClient.release();
    }
  });

  it('libera o advisory lock em PostgreSQL real mesmo quando a varredura falha com exceção', async () => {
    const failingExpire = jest.fn().mockRejectedValueOnce(new Error('falha simulada na expiração'));
    const invalidateFn = jest.fn().mockResolvedValue(true);

    await expect(
      runExpireAbandonedOrders(
        { dryRun: true },
        { pool, expireFn: failingExpire, invalidateFn, env: {} }
      )
    ).rejects.toThrow('falha simulada na expiração');

    const verifierClient = await pool.connect();
    let verifierLocked = false;
    try {
      const checkRes = await verifierClient.query('SELECT pg_try_advisory_lock($1) AS locked', [
        ADVISORY_LOCK_KEY,
      ]);
      verifierLocked = checkRes.rows[0]?.locked === true;
      expect(verifierLocked).toBe(true);
    } finally {
      if (verifierLocked) {
        await verifierClient
          .query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY])
          .catch(() => {});
      }
      verifierClient.release();
    }
  });

  it('invalida cache products:* apenas fora de dryRun quando há expiração real sob lock real', async () => {
    const invalidateFn = jest.fn().mockResolvedValue(true);

    const dryRunSummary = {
      dryRun: true,
      expiredCount: 1,
      reconciledTerminalCount: 0,
    };
    await runExpireAbandonedOrders(
      { dryRun: true },
      { pool, expireFn: jest.fn().mockResolvedValueOnce(dryRunSummary), invalidateFn, env: {} }
    );
    expect(invalidateFn).not.toHaveBeenCalled();

    const realSummary = {
      dryRun: false,
      expiredCount: 1,
      reconciledTerminalCount: 0,
    };
    await runExpireAbandonedOrders(
      { dryRun: false },
      { pool, expireFn: jest.fn().mockResolvedValueOnce(realSummary), invalidateFn, env: {} }
    );
    expect(invalidateFn).toHaveBeenCalledTimes(1);
    expect(invalidateFn).toHaveBeenCalledWith('products:*');
  });
});
