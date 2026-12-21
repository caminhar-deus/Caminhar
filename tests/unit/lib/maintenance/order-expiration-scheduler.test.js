import { describe, it, expect, jest, afterEach } from '@jest/globals';
import {
  resolveOrderExpirationSchedulerConfig,
  runScheduledOrderExpiration,
  startOrderExpirationScheduler,
} from '../../../../lib/maintenance/order-expiration-scheduler.js';
import { logger } from '../../../../lib/infra/logger.js';

const SCHEDULER_STATE_KEY = Symbol.for('caminhar.orderExpirationScheduler');
const ENABLED_ENV = { NODE_ENV: 'development', MP_ACCESS_TOKEN: 'TEST-token' };

afterEach(() => {
  globalThis[SCHEDULER_STATE_KEY]?.stop?.();
  delete globalThis[SCHEDULER_STATE_KEY];
  jest.restoreAllMocks();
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

  it('trata string vazia/espaços como ausência e usa defaults (não vira 0)', () => {
    expect(
      resolveOrderExpirationSchedulerConfig({
        ...ENABLED_ENV,
        ORDER_EXPIRATION_INTERVAL_MS: '',
        ORDER_EXPIRATION_INITIAL_DELAY_MS: '',
      })
    ).toMatchObject({ intervalMs: 300000, initialDelayMs: 15000 });

    expect(
      resolveOrderExpirationSchedulerConfig({
        ...ENABLED_ENV,
        ORDER_EXPIRATION_INTERVAL_MS: '   ',
        ORDER_EXPIRATION_INITIAL_DELAY_MS: '   ',
      })
    ).toMatchObject({ intervalMs: 300000, initialDelayMs: 15000 });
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
  it('delega a varredura compartilhada e repassa now/env', async () => {
    const expireFn = jest.fn().mockResolvedValue({
      checkedCount: 1,
      expiredCount: 1,
      reconciledToPaidCount: 0,
      keptPendingCount: 0,
      reconciledTerminalCount: 0,
      cancelledCount: 1,
      errorCount: 0,
    });
    const now = new Date('2026-12-12T00:00:00.000Z');

    const summary = await runScheduledOrderExpiration({
      env: ENABLED_ENV,
      expireFn,
      now,
    });

    expect(summary).toMatchObject({ expiredCount: 1 });
    expect(expireFn).toHaveBeenCalledTimes(1);
    expect(expireFn).toHaveBeenCalledWith({ now }, { env: ENABLED_ENV });
  });

  it('propaga skipped lock_not_acquired sem tratar como erro e loga em debug', async () => {
    const debugSpy = jest.spyOn(logger, 'debug').mockImplementation(() => {});
    const infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => {});
    const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
    const expireFn = jest.fn().mockResolvedValue({ skipped: true, reason: 'lock_not_acquired' });

    const result = await runScheduledOrderExpiration({ env: ENABLED_ENV, expireFn });

    expect(result).toEqual({ skipped: true, reason: 'lock_not_acquired' });
    expect(expireFn).toHaveBeenCalledTimes(1);
    expect(debugSpy).toHaveBeenCalledWith(
      'OrderExpiration',
      expect.stringContaining('lock_not_acquired')
    );
    expect(infoSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('falha fechado sem MP_ACCESS_TOKEN antes de chamar expireFn', async () => {
    const expireFn = jest.fn();

    const result = await runScheduledOrderExpiration({
      env: { NODE_ENV: 'production' },
      expireFn,
    });

    expect(result).toEqual({ skipped: true, reason: 'missing_mp_token' });
    expect(expireFn).not.toHaveBeenCalled();
  });

  it('propaga erro do expireFn', async () => {
    const expireFn = jest.fn().mockRejectedValue(new Error('gateway indisponível'));

    await expect(runScheduledOrderExpiration({ env: ENABLED_ENV, expireFn })).rejects.toThrow(
      'gateway indisponível'
    );
  });

  it('loga info quando há atividade relevante (reconciliado/pago, mantido em análise, terminal MP) e debug quando só checkedCount', async () => {
    const infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => {});
    const debugSpy = jest.spyOn(logger, 'debug').mockImplementation(() => {});

    const base = {
      checkedCount: 3,
      expiredCount: 0,
      reconciledToPaidCount: 0,
      keptPendingCount: 0,
      reconciledTerminalCount: 0,
      cancelledCount: 0,
      errorCount: 0,
    };

    await runScheduledOrderExpiration({
      env: ENABLED_ENV,
      expireFn: jest.fn().mockResolvedValue({ ...base, reconciledToPaidCount: 1 }),
    });
    await runScheduledOrderExpiration({
      env: ENABLED_ENV,
      expireFn: jest.fn().mockResolvedValue({ ...base, keptPendingCount: 2 }),
    });
    await runScheduledOrderExpiration({
      env: ENABLED_ENV,
      expireFn: jest.fn().mockResolvedValue({ ...base, reconciledTerminalCount: 1 }),
    });

    expect(infoSpy).toHaveBeenCalledTimes(3);
    expect(infoSpy).toHaveBeenCalledWith('OrderExpiration', expect.stringContaining('reconciliado'));
    expect(infoSpy).toHaveBeenCalledWith('OrderExpiration', expect.stringContaining('análise'));
    expect(infoSpy).toHaveBeenCalledWith('OrderExpiration', expect.stringContaining('terminal'));

    infoSpy.mockClear();
    debugSpy.mockClear();

    await runScheduledOrderExpiration({
      env: ENABLED_ENV,
      expireFn: jest.fn().mockResolvedValue({ ...base }),
    });

    expect(infoSpy).not.toHaveBeenCalled();
    expect(debugSpy).toHaveBeenCalledWith(
      'OrderExpiration',
      expect.stringContaining('sem expirações')
    );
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
