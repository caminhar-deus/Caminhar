import { describe, it, expect, jest, afterEach } from '@jest/globals';
import {
  resolveOrderExpirationSchedulerConfig,
  runScheduledOrderExpiration,
  startOrderExpirationScheduler,
} from '../../../../lib/maintenance/order-expiration-scheduler.js';

const SCHEDULER_STATE_KEY = Symbol.for('caminhar.orderExpirationScheduler');
const ENABLED_ENV = { NODE_ENV: 'development', MP_ACCESS_TOKEN: 'TEST-token' };

function buildPool(lockAcquired = true) {
  const client = {
    query: jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ locked: lockAcquired }] })
      .mockResolvedValue({ rows: [{ pg_advisory_unlock: true }] }),
    release: jest.fn(),
  };
  return { pool: { connect: jest.fn().mockResolvedValue(client) }, client };
}

afterEach(() => {
  globalThis[SCHEDULER_STATE_KEY]?.stop?.();
  delete globalThis[SCHEDULER_STATE_KEY];
  jest.useRealTimers();
});

describe('resolveOrderExpirationSchedulerConfig()', () => {
  it('habilita com token e aplica os defaults e clamps de intervalo', () => {
    const config = resolveOrderExpirationSchedulerConfig(ENABLED_ENV);
    expect(config).toMatchObject({
      enabled: true,
      disabledReason: null,
      intervalMs: 5 * 60 * 1000,
      initialDelayMs: 15 * 1000,
      hasMpToken: true,
      isProduction: false,
    });

    expect(
      resolveOrderExpirationSchedulerConfig({ ...ENABLED_ENV, ORDER_EXPIRATION_INTERVAL_MS: '10' })
        .intervalMs
    ).toBe(60 * 1000);

    expect(
      resolveOrderExpirationSchedulerConfig({
        ...ENABLED_ENV,
        ORDER_EXPIRATION_INTERVAL_MS: String(48 * 60 * 60 * 1000),
      }).intervalMs
    ).toBe(24 * 60 * 60 * 1000);
  });

  it('desliga por toggle, ambiente de teste, fase de build e ausência de token MP', () => {
    expect(
      resolveOrderExpirationSchedulerConfig({
        ...ENABLED_ENV,
        ORDER_EXPIRATION_SCHEDULER: 'off',
      })
    ).toMatchObject({ enabled: false, disabledReason: 'disabled_by_env' });

    expect(
      resolveOrderExpirationSchedulerConfig({ ...ENABLED_ENV, NODE_ENV: 'test' })
    ).toMatchObject({ enabled: false, disabledReason: 'test_environment' });

    expect(
      resolveOrderExpirationSchedulerConfig({
        ...ENABLED_ENV,
        NEXT_PHASE: 'phase-production-build',
      })
    ).toMatchObject({ enabled: false, disabledReason: 'build_phase' });

    expect(
      resolveOrderExpirationSchedulerConfig({ NODE_ENV: 'development' })
    ).toMatchObject({ enabled: false, disabledReason: 'missing_mp_token' });
  });
});

describe('runScheduledOrderExpiration()', () => {
  it('executa a varredura sob advisory lock e libera a conexão', async () => {
    const expireFn = jest.fn().mockResolvedValue({
      checkedCount: 1,
      expiredCount: 1,
      cancelledCount: 1,
      errorCount: 0,
    });
    const { pool, client } = buildPool(true);
    const now = new Date('2026-12-12T00:00:00.000Z');

    const summary = await runScheduledOrderExpiration({
      env: ENABLED_ENV,
      pool,
      expireFn,
      now,
    });

    expect(summary).toMatchObject({ expiredCount: 1 });
    expect(expireFn).toHaveBeenCalledWith({ now }, { env: ENABLED_ENV });
    expect(client.query).toHaveBeenNthCalledWith(
      1,
      'SELECT pg_try_advisory_lock($1) AS locked',
      [724001336]
    );
    expect(client.query).toHaveBeenNthCalledWith(2, 'SELECT pg_advisory_unlock($1)', [
      724001336,
    ]);
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  it('não varre quando outra instância detém o lock e não tenta liberá-lo', async () => {
    const expireFn = jest.fn();
    const { pool, client } = buildPool(false);

    const result = await runScheduledOrderExpiration({
      env: ENABLED_ENV,
      pool,
      expireFn,
    });

    expect(result).toEqual({ skipped: true, reason: 'lock_not_acquired' });
    expect(expireFn).not.toHaveBeenCalled();
    expect(client.query).toHaveBeenCalledTimes(1);
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  it('falha fechado sem MP_ACCESS_TOKEN antes de tocar no banco', async () => {
    const pool = { connect: jest.fn() };
    const expireFn = jest.fn();

    const result = await runScheduledOrderExpiration({
      env: { NODE_ENV: 'production' },
      pool,
      expireFn,
    });

    expect(result).toEqual({ skipped: true, reason: 'missing_mp_token' });
    expect(pool.connect).not.toHaveBeenCalled();
    expect(expireFn).not.toHaveBeenCalled();
  });

  it('libera o lock e a conexão quando a varredura lança erro', async () => {
    const expireFn = jest.fn().mockRejectedValue(new Error('gateway indisponível'));
    const { pool, client } = buildPool(true);

    await expect(
      runScheduledOrderExpiration({ env: ENABLED_ENV, pool, expireFn })
    ).rejects.toThrow('gateway indisponível');

    expect(client.query).toHaveBeenNthCalledWith(2, 'SELECT pg_advisory_unlock($1)', [
      724001336,
    ]);
    expect(client.release).toHaveBeenCalledTimes(1);
  });
});

describe('startOrderExpirationScheduler()', () => {
  it('não inicia quando a configuração está desligada', () => {
    const sweepFn = jest.fn();
    const state = startOrderExpirationScheduler({ env: { NODE_ENV: 'test' }, sweepFn });

    expect(state).toMatchObject({ started: false, reason: 'test_environment' });
    expect(sweepFn).not.toHaveBeenCalled();
    expect(globalThis[SCHEDULER_STATE_KEY]).toBeUndefined();
  });

  it('executa a primeira varredura e depois respeita o intervalo, com instância única por processo', async () => {
    jest.useFakeTimers();
    const sweepFn = jest.fn().mockResolvedValue({ checkedCount: 0, expiredCount: 0 });
    const env = {
      ...ENABLED_ENV,
      ORDER_EXPIRATION_INITIAL_DELAY_MS: '0',
      ORDER_EXPIRATION_INTERVAL_MS: '60000',
    };

    const state = startOrderExpirationScheduler({ env, sweepFn });
    expect(state.started).toBe(true);

    await jest.advanceTimersByTimeAsync(0);
    expect(sweepFn).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(60000);
    expect(sweepFn).toHaveBeenCalledTimes(2);

    const duplicate = startOrderExpirationScheduler({ env, sweepFn });
    expect(duplicate).toMatchObject({ started: false, reason: 'already_started' });

    state.stop();
    expect(globalThis[SCHEDULER_STATE_KEY]).toBeUndefined();

    const restarted = startOrderExpirationScheduler({ env, sweepFn });
    expect(restarted.started).toBe(true);
    restarted.stop();
  });

  it('não sobrepõe varreduras enquanto a anterior está em andamento', async () => {
    jest.useFakeTimers();
    let finishSweep;
    const sweepFn = jest.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          finishSweep = resolve;
        })
    );
    const env = {
      ...ENABLED_ENV,
      ORDER_EXPIRATION_INITIAL_DELAY_MS: '0',
      ORDER_EXPIRATION_INTERVAL_MS: '60000',
    };

    const state = startOrderExpirationScheduler({ env, sweepFn });

    await jest.advanceTimersByTimeAsync(0);
    await jest.advanceTimersByTimeAsync(60000);
    expect(sweepFn).toHaveBeenCalledTimes(1);
    expect(state.isRunning()).toBe(true);

    finishSweep({ checkedCount: 0, expiredCount: 0 });
    await jest.advanceTimersByTimeAsync(0);
    expect(state.isRunning()).toBe(false);

    await jest.advanceTimersByTimeAsync(60000);
    expect(sweepFn).toHaveBeenCalledTimes(2);

    state.stop();
  });

  it('registra a falha da varredura sem derrubar o agendador', async () => {
    jest.useFakeTimers();
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const sweepFn = jest.fn().mockRejectedValueOnce(new Error('falha transitória'));
    const env = {
      ...ENABLED_ENV,
      ORDER_EXPIRATION_INITIAL_DELAY_MS: '0',
      ORDER_EXPIRATION_INTERVAL_MS: '60000',
    };

    const state = startOrderExpirationScheduler({ env, sweepFn });
    await jest.advanceTimersByTimeAsync(0);

    expect(errorSpy).toHaveBeenCalled();
    expect(state.isRunning()).toBe(false);

    await jest.advanceTimersByTimeAsync(60000);
    expect(sweepFn).toHaveBeenCalledTimes(2);

    state.stop();
  });
});
