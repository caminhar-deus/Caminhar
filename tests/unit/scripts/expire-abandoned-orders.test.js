import { describe, it, expect, jest, afterEach } from '@jest/globals';
import {
  parseExpireArgs,
  runExpireAbandonedOrders,
} from '../../../scripts/maintenance/expire-abandoned-orders.js';
import { logger } from '../../../lib/infra/logger.js';

function buildPool(lockAcquired = true) {
  const client = {
    query: jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ locked: lockAcquired }] })
      .mockResolvedValue({ rows: [{ pg_advisory_unlock: true }] }),
    release: jest.fn(),
  };
  const pool = { connect: jest.fn().mockResolvedValue(client) };
  return { pool, client };
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('scripts/maintenance/expire-abandoned-orders.js', () => {
  it('interpreta argumentos CLI corretamente', () => {
    expect(parseExpireArgs([])).toEqual({
      dryRun: false,
      pixHours: 24,
      ticketHours: 120,
      limit: 50,
      noReconcile: false,
      json: false,
    });

    expect(
      parseExpireArgs([
        '--dry-run',
        '--pix-hours=12',
        '--ticket-hours=72',
        '--limit=25',
        '--no-reconcile',
        '--json',
      ])
    ).toEqual({
      dryRun: true,
      pixHours: 12,
      ticketHours: 72,
      limit: 25,
      noReconcile: true,
      json: true,
    });
  });

  it('executa expiração convertendo horas para minutos, injeta reconciliador quando MP_ACCESS_TOKEN existe e invalida cache só em expiração real', async () => {
    const expireFn = jest.fn().mockResolvedValueOnce({
      dryRun: false,
      checkedCount: 2,
      expiredCount: 1,
      reconciledToPaidCount: 0,
      skippedCount: 0,
      errorCount: 0,
      expiredOrderIds: [90],
      reconciledOrderIds: [],
      errors: [],
    });
    const invalidateFn = jest.fn().mockResolvedValue(true);
    const reconcileFn = jest.fn();
    const cancelFn = jest.fn();
    const { pool, client } = buildPool(true);

    const summary = await runExpireAbandonedOrders(
      { pixHours: 12, ticketHours: 48, limit: 20 },
      {
        expireFn,
        invalidateFn,
        reconcileFn,
        cancelFn,
        env: { MP_ACCESS_TOKEN: 'APP_USR-live' },
        pool,
      }
    );

    expect(summary.expiredCount).toBe(1);
    expect(expireFn).toHaveBeenCalledWith({
      dryRun: false,
      pixMaxAgeMinutes: 720,
      ticketMaxAgeMinutes: 2880,
      defaultMaxAgeMinutes: 720,
      limit: 20,
      reconcilePayment: reconcileFn,
      cancelPayment: cancelFn,
    });
    expect(invalidateFn).toHaveBeenCalledWith('products:*');
    expect(client.query).toHaveBeenNthCalledWith(
      1,
      'SELECT pg_try_advisory_lock($1) AS locked',
      [724001336]
    );
    expect(client.query).toHaveBeenNthCalledWith(2, 'SELECT pg_advisory_unlock($1)', [724001336]);
    expect(client.release).toHaveBeenCalledWith();

    // Dry-run ou --no-reconcile não invalida cache
    invalidateFn.mockClear();
    expireFn.mockResolvedValueOnce({
      dryRun: true,
      checkedCount: 1,
      expiredCount: 1,
      reconciledToPaidCount: 0,
      skippedCount: 0,
      errorCount: 0,
      expiredOrderIds: [91],
      reconciledOrderIds: [],
      errors: [],
    });
    const { pool: pool2 } = buildPool(true);
    await runExpireAbandonedOrders(
      { dryRun: true, noReconcile: true },
      { expireFn, invalidateFn, reconcileFn, cancelFn, env: { MP_ACCESS_TOKEN: 'APP_USR-live' }, pool: pool2 }
    );
    expect(expireFn).toHaveBeenLastCalledWith(
      expect.objectContaining({
        dryRun: true,
        reconcilePayment: null,
        cancelPayment: null,
      })
    );
    expect(invalidateFn).not.toHaveBeenCalled();
  });

  it('não executa a varredura quando o lock não é adquirido', async () => {
    const expireFn = jest.fn();
    const invalidateFn = jest.fn();
    const { pool, client } = buildPool(false);

    const summary = await runExpireAbandonedOrders(
      { pixHours: 12 },
      { expireFn, invalidateFn, pool, env: { MP_ACCESS_TOKEN: 'APP_USR-live' } }
    );

    expect(summary).toEqual({ skipped: true, reason: 'lock_not_acquired' });
    expect(expireFn).not.toHaveBeenCalled();
    expect(invalidateFn).not.toHaveBeenCalled();
    expect(client.query).toHaveBeenCalledTimes(1);
    expect(client.query).toHaveBeenCalledWith('SELECT pg_try_advisory_lock($1) AS locked', [724001336]);
    expect(client.release).toHaveBeenCalledWith();
  });

  it('loga warn e destrói a conexão quando o unlock falha', async () => {
    const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
    const unlockError = new Error('unlock failed');
    const client = {
      query: jest
        .fn()
        .mockResolvedValueOnce({ rows: [{ locked: true }] })
        .mockRejectedValueOnce(unlockError),
      release: jest.fn(),
    };
    const pool = { connect: jest.fn().mockResolvedValue(client) };
    const expireFn = jest.fn().mockResolvedValue({
      dryRun: false,
      checkedCount: 0,
      expiredCount: 0,
      reconciledToPaidCount: 0,
      reconciledTerminalCount: 0,
      skippedCount: 0,
      errorCount: 0,
      expiredOrderIds: [],
      reconciledOrderIds: [],
      errors: [],
    });

    const summary = await runExpireAbandonedOrders({}, { expireFn, pool, env: {} });

    expect(summary.expiredCount).toBe(0);
    expect(warnSpy).toHaveBeenCalledWith(
      'OrderExpiration',
      'Falha ao liberar o advisory lock da varredura de expiração:',
      'unlock failed'
    );
    expect(client.release).toHaveBeenCalledWith(unlockError);
  });

  it('propaga erro da varredura e ainda tenta liberar lock/conexão', async () => {
    const expireFn = jest.fn().mockRejectedValue(new Error('db down'));
    const { pool, client } = buildPool(true);

    await expect(runExpireAbandonedOrders({}, { expireFn, pool, env: {} })).rejects.toThrow(
      'db down'
    );

    expect(client.query).toHaveBeenNthCalledWith(2, 'SELECT pg_advisory_unlock($1)', [724001336]);
    expect(client.release).toHaveBeenCalledWith();
  });

  it('invalida cache quando há reconciliação terminal sem expirados; não invalida só por reconciliado para pago', async () => {
    const invalidateFn = jest.fn().mockResolvedValue(true);
    const { pool: pool1 } = buildPool(true);
    const expireFnTerminal = jest.fn().mockResolvedValue({
      dryRun: false,
      checkedCount: 1,
      expiredCount: 0,
      reconciledToPaidCount: 0,
      reconciledTerminalCount: 2,
      skippedCount: 0,
      errorCount: 0,
      expiredOrderIds: [],
      reconciledOrderIds: [],
      errors: [],
    });

    await runExpireAbandonedOrders({}, { expireFn: expireFnTerminal, invalidateFn, pool: pool1, env: {} });
    expect(invalidateFn).toHaveBeenCalledWith('products:*');

    invalidateFn.mockClear();
    const { pool: pool2 } = buildPool(true);
    const expireFnPaid = jest.fn().mockResolvedValue({
      dryRun: false,
      checkedCount: 1,
      expiredCount: 0,
      reconciledToPaidCount: 1,
      reconciledTerminalCount: 0,
      skippedCount: 0,
      errorCount: 0,
      expiredOrderIds: [],
      reconciledOrderIds: [10],
      errors: [],
    });

    await runExpireAbandonedOrders({}, { expireFn: expireFnPaid, invalidateFn, pool: pool2, env: {} });
    expect(invalidateFn).not.toHaveBeenCalled();
  });

  it('aceita pixMaxAgeMinutes/ticketMaxAgeMinutes com precedência sobre horas; vazio/inválido cai nos defaults', async () => {
    const { pool } = buildPool(true);
    const expireFn = jest.fn().mockResolvedValue({
      dryRun: false,
      checkedCount: 0,
      expiredCount: 0,
      reconciledToPaidCount: 0,
      reconciledTerminalCount: 0,
      skippedCount: 0,
      errorCount: 0,
      expiredOrderIds: [],
      reconciledOrderIds: [],
      errors: [],
    });

    await runExpireAbandonedOrders(
      { pixMaxAgeMinutes: 60, ticketMaxAgeMinutes: 180, pixHours: 999, ticketHours: 999 },
      { expireFn, pool, env: {} }
    );
    expect(expireFn).toHaveBeenCalledWith(
      expect.objectContaining({
        pixMaxAgeMinutes: 60,
        ticketMaxAgeMinutes: 180,
        defaultMaxAgeMinutes: 60,
      })
    );

    const { pool: pool2 } = buildPool(true);
    const expireFn2 = jest.fn().mockResolvedValue({ dryRun: false, expiredCount: 0, reconciledTerminalCount: 0 });
    await runExpireAbandonedOrders(
      { pixMaxAgeMinutes: '', ticketMaxAgeMinutes: 'invalid', pixHours: undefined },
      { expireFn: expireFn2, pool: pool2, env: {} }
    );
    expect(expireFn2).toHaveBeenCalledWith(
      expect.objectContaining({
        pixMaxAgeMinutes: 1440,
        ticketMaxAgeMinutes: 7200,
        defaultMaxAgeMinutes: 1440,
      })
    );
  });
});
