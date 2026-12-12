import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';

jest.mock('web-vitals', () => ({
  onCLS: jest.fn(),
  onINP: jest.fn(),
  onLCP: jest.fn(),
  onFCP: jest.fn(),
  onTTFB: jest.fn(),
}));

import { onCLS, onINP, onLCP, onFCP, onTTFB } from 'web-vitals';
import { usePerformanceMetrics } from '../../../hooks/usePerformanceMetrics.js';

describe('Hook - usePerformanceMetrics (resource observer thresholds)', () => {
  let originalPerformanceObserver;
  let observersByType;
  let disconnectSpies;
  let warnSpy;
  let logSpy;
  let perfNowSpy;

  beforeEach(() => {
    observersByType = {};
    disconnectSpies = [];
    originalPerformanceObserver = global.PerformanceObserver;

    global.PerformanceObserver = class MockPerformanceObserver {
      constructor(callback) {
        this.callback = callback;
        this.disconnect = jest.fn();
        disconnectSpies.push(this.disconnect);
      }

      observe({ entryTypes = [] } = {}) {
        entryTypes.forEach((type) => {
          observersByType[type] = this.callback;
        });
      }
    };

    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    perfNowSpy = jest.spyOn(performance, 'now').mockReturnValue(0);
  });

  afterEach(() => {
    global.PerformanceObserver = originalPerformanceObserver;
    warnSpy.mockRestore();
    logSpy.mockRestore();
    perfNowSpy.mockRestore();
  });

  it('ignora cold start e calibra thresholds para /api/checkout e domínios do Mercado Pago', () => {
    const { unmount } = renderHook(() => usePerformanceMetrics({ debug: true }));

    expect(typeof observersByType.resource).toBe('function');

    const emitResources = (entries) => {
      observersByType.resource({
        getEntries: () => entries,
      });
    };

    // 1. Dentro da janela de cold start (< 15_000ms): não deve alertar
    emitResources([
      {
        name: 'http://localhost:3000/api/posts',
        duration: 1850,
        startTime: 2500,
      },
    ]);
    expect(warnSpy).not.toHaveBeenCalled();

    // 2. Recursos de terceiros do ecossistema Mercado Pago / Mercado Livre: ignorados
    emitResources([
      {
        name: 'https://api.mercadopago.com/v1/card_tokens?public_key=APP_USR-test',
        duration: 6200,
        startTime: 25_000,
      },
      {
        name: 'https://sdk.mercadopago.com/js/v2',
        duration: 5800,
        startTime: 25_100,
      },
      {
        name: 'https://http2.mlstatic.com/storage/sdk.js',
        duration: 5400,
        startTime: 25_200,
      },
      {
        name: 'https://accounts.google.com/gsi/client',
        duration: 4200,
        startTime: 25_300,
      },
    ]);
    expect(warnSpy).not.toHaveBeenCalled();

    // 3. Rotas transacionais síncronas com gateway externo/OAuth/upload dentro do orçamento (<= 5000ms)
    emitResources([
      {
        name: 'http://localhost:3000/api/checkout',
        duration: 2267,
        startTime: 30_000,
      },
      {
        name: 'http://localhost:3000/api/customer/auth',
        duration: 2400,
        startTime: 31_000,
      },
      {
        name: 'http://localhost:3000/api/customer/orders?orderId=20',
        duration: 2800,
        startTime: 31_500,
      },
      {
        name: 'http://localhost:3000/api/admin/orders?sync=1',
        duration: 3200,
        startTime: 31_800,
      },
      {
        name: 'http://localhost:3000/api/upload-image',
        duration: 3100,
        startTime: 32_000,
      },
    ]);
    expect(warnSpy).not.toHaveBeenCalled();

    // 4. Rota padrão (> 1000ms) após cold start: deve alertar normalmente
    emitResources([
      {
        name: 'http://localhost:3000/api/posts',
        duration: 1250,
        startTime: 35_000,
      },
    ]);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      '[Performance] Slow resource: http://localhost:3000/api/posts (1250ms)'
    );

    // 5. /api/checkout acima do orçamento estendido (> 5000ms): deve alertar lentidão real
    emitResources([
      {
        name: 'http://localhost:3000/api/checkout',
        duration: 5420,
        startTime: 40_000,
      },
    ]);
    expect(warnSpy).toHaveBeenCalledTimes(2);
    expect(warnSpy).toHaveBeenCalledWith(
      '[Performance] Slow resource: http://localhost:3000/api/checkout (5420ms)'
    );

    unmount();
    expect(disconnectSpies.length).toBeGreaterThanOrEqual(2);
    disconnectSpies.forEach((spy) => expect(spy).toHaveBeenCalledTimes(1));
  });

  it('classifica e formata métricas via getRating e formatMetric', () => {
    const { result } = renderHook(() => usePerformanceMetrics({ debug: false }));

    expect(result.current.getRating('LCP', 2500)).toBe('good');
    expect(result.current.getRating('LCP', 3200)).toBe('needs-improvement');
    expect(result.current.getRating('LCP', 4500)).toBe('poor');
    expect(result.current.getRating('DESCONHECIDA', 100)).toBe('unknown');

    expect(result.current.formatMetric('LCP', 1234.6)).toBe(1235);
    expect(result.current.formatMetric('CLS', 0.12345)).toBe(0.123);
    expect(result.current.formatMetric('DESCONHECIDA', 42.5)).toBe(42.5);
  });

  it('aplica cache de 60s com variância < 5%, limita histórico a 50 entradas e envia analytics via sendBeacon/fetch', async () => {
    let nowMs = 1_000_000;
    const dateNowSpy = jest.spyOn(Date, 'now').mockImplementation(() => nowMs);
    const onReport = jest.fn();
    const originalSendBeacon = navigator.sendBeacon;
    const originalFetch = global.fetch;
    const originalConnection = navigator.connection;
    const originalDeviceMemory = navigator.deviceMemory;

    const beaconMock = jest.fn(() => true);
    Object.defineProperty(navigator, 'sendBeacon', {
      configurable: true,
      writable: true,
      value: beaconMock,
    });
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { effectiveType: '4g', saveData: false },
    });
    Object.defineProperty(navigator, 'deviceMemory', {
      configurable: true,
      value: 8,
    });

    try {
      const { result } = renderHook(() =>
        usePerformanceMetrics({
          onReport,
          reportToAnalytics: true,
          analyticsEndpoint: '/api/analytics/custom',
          debug: true,
        })
      );

      // 1) Report inicial com value=0 -> cache hit com variância absoluta < 0.05
      const firstCls = result.current.reportMetric({
        name: 'CLS',
        value: 0,
        rating: 'good',
        delta: 0,
        navigationType: 'navigate',
      });
      expect(firstCls).toMatchObject({
        name: 'CLS',
        value: 0,
        connection: { effectiveType: '4g', saveData: false },
        deviceMemory: 8,
      });
      expect(beaconMock).toHaveBeenCalledTimes(1);
      expect(beaconMock).toHaveBeenCalledWith('/api/analytics/custom', expect.any(String));

      nowMs += 5_000;
      const skippedZero = result.current.reportMetric({ name: 'CLS', value: 0.02, rating: 'good' });
      expect(skippedZero).toBeNull();
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Cache hit for CLS'));

      // 2) Report de LCP=1000 -> variância < 5% dentro de 60s ignora; >= 5% reporta
      result.current.reportMetric({ name: 'LCP', value: 1000, rating: 'good' });
      nowMs += 10_000;
      expect(result.current.reportMetric({ name: 'LCP', value: 1020, rating: 'good' })).toBeNull();
      expect(result.current.reportMetric({ name: 'LCP', value: 1200, rating: 'good' })).not.toBeNull();

      // 3) Avança > 60s para expirar o cache e preenche > 50 entradas para acionar shift()
      for (let idx = 0; idx < 52; idx += 1) {
        nowMs += 65_000;
        result.current.reportMetric({
          name: 'FCP',
          value: 900 + idx,
          rating: 'good',
        });
      }

      const summary = result.current.getMetrics();
      expect(summary.current.LCP.value).toBe(1200);
      expect(summary.summary.FCP.value).toBe(951);
      expect(onReport).toHaveBeenCalled();

      // 4) Fallback via fetch com catch silencioso quando sendBeacon não existe
      Object.defineProperty(navigator, 'sendBeacon', {
        configurable: true,
        writable: true,
        value: undefined,
      });
      const fetchMock = jest.fn().mockRejectedValueOnce(new Error('offline'));
      global.fetch = fetchMock;

      nowMs += 65_000;
      const sentViaFetch = result.current.reportMetric({ name: 'TTFB', value: 250, rating: 'good' });
      expect(sentViaFetch.name).toBe('TTFB');
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/analytics/custom',
        expect.objectContaining({ method: 'POST', keepalive: true })
      );
      await Promise.resolve();
    } finally {
      dateNowSpy.mockRestore();
      Object.defineProperty(navigator, 'sendBeacon', {
        configurable: true,
        writable: true,
        value: originalSendBeacon,
      });
      global.fetch = originalFetch;
      Object.defineProperty(navigator, 'connection', {
        configurable: true,
        value: originalConnection,
      });
      Object.defineProperty(navigator, 'deviceMemory', {
        configurable: true,
        value: originalDeviceMemory,
      });
    }
  });

  it('integra callbacks web-vitals, calcula TBT em longtask e trata falhas/ausência de PerformanceObserver e URL inválida', async () => {
    const onReport = jest.fn();

    onLCP.mockImplementationOnce((cb) => cb({ name: 'LCP', value: 1800, delta: 1800, navigationType: 'navigate' }));
    onCLS.mockImplementationOnce((cb) => cb({ name: 'CLS', value: 0.05, delta: 0.05, navigationType: 'navigate' }));
    onINP.mockImplementationOnce((cb) => cb({ name: 'INP', value: 150, delta: 150, navigationType: 'navigate' }));
    onFCP.mockImplementationOnce((cb) => cb({ name: 'FCP', value: 1200, delta: 1200, navigationType: 'navigate' }));
    onTTFB.mockImplementationOnce((cb) => cb({ name: 'TTFB', value: 400, delta: 400, navigationType: 'navigate' }));

    const { result } = renderHook(() => usePerformanceMetrics({ onReport, debug: false }));

    await waitFor(() => {
      expect(onReport).toHaveBeenCalledTimes(5);
    });
    expect(result.current.getMetrics().current.INP).toMatchObject({ value: 150, rating: 'good' });

    // longtask calcula TBT apenas para tarefas > 50ms
    observersByType.longtask({
      getEntries: () => [{ duration: 120 }, { duration: 30 }, { duration: 80 }],
    });
    expect(result.current.getMetrics().current.TBT).toMatchObject({ value: 100, rating: 'good' });

    // URL malformada em resourceObserver cai no threshold padrão (1000ms) sem quebrar
    const { unmount: unmountDebug } = renderHook(() => usePerformanceMetrics({ debug: true }));
    observersByType.resource({
      getEntries: () => [{ name: 'http://[::1', duration: 1250, startTime: 35_000 }],
    });
    expect(warnSpy).toHaveBeenCalledWith('[Performance] Slow resource: http://[::1 (1250ms)');
    unmountDebug();

    // Erros em web-vitals e PerformanceObserver.observe são capturados com debug=true
    onLCP.mockImplementationOnce(() => {
      throw new Error('web-vitals error');
    });
    global.PerformanceObserver = class ThrowingObserver {
      observe() {
        throw new Error('unsupported entryType');
      }
      disconnect() {}
    };

    const { unmount: unmountFail } = renderHook(() => usePerformanceMetrics({ debug: true }));
    await waitFor(() => {
      expect(warnSpy).toHaveBeenCalledWith('[Web Vitals] Failed to load web-vitals library:', expect.any(Error));
    });
    expect(warnSpy).toHaveBeenCalledWith(
      '[Performance] PerformanceObserver for longtask not supported in this browser — TBT metric unavailable',
      expect.any(Error)
    );
    unmountFail();

    // Sem PerformanceObserver no window monta e desmonta sem erro
    delete global.PerformanceObserver;
    const { unmount: unmountNoPerf } = renderHook(() => usePerformanceMetrics({ debug: false }));
    unmountNoPerf();
  });
});
