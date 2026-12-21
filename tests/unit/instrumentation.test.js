/** @jest-environment node */
import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';

describe('instrumentation.register', () => {
  const originalRuntime = process.env.NEXT_RUNTIME;

  beforeEach(() => {
    jest.resetModules();
  });

  afterEach(() => {
    if (originalRuntime === undefined) {
      delete process.env.NEXT_RUNTIME;
    } else {
      process.env.NEXT_RUNTIME = originalRuntime;
    }
    jest.clearAllMocks();
  });

  it('não inicia o scheduler quando NEXT_RUNTIME não é nodejs (edge/ausente)', async () => {
    process.env.NEXT_RUNTIME = 'edge';
    const startOrderExpirationScheduler = jest.fn();

    jest.doMock('../../lib/maintenance/order-expiration-scheduler.js', () => ({
      startOrderExpirationScheduler,
    }));

    const { register } = await import('../../instrumentation.js');
    await register();

    expect(startOrderExpirationScheduler).not.toHaveBeenCalled();

    delete process.env.NEXT_RUNTIME;
    jest.resetModules();
    jest.doMock('../../lib/maintenance/order-expiration-scheduler.js', () => ({
      startOrderExpirationScheduler,
    }));

    const { register: registerWithoutRuntime } = await import('../../instrumentation.js');
    await registerWithoutRuntime();

    expect(startOrderExpirationScheduler).not.toHaveBeenCalled();
  });

  it('inicia o scheduler uma vez quando NEXT_RUNTIME=nodejs', async () => {
    process.env.NEXT_RUNTIME = 'nodejs';
    const startOrderExpirationScheduler = jest.fn();

    jest.doMock('../../lib/maintenance/order-expiration-scheduler.js', () => ({
      startOrderExpirationScheduler,
    }));

    const { register } = await import('../../instrumentation.js');
    await register();

    expect(startOrderExpirationScheduler).toHaveBeenCalledTimes(1);
  });
});
