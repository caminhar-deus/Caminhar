import { describe, it, expect } from '@jest/globals';
import { formatOrderDateTime, resolveOrderDateTime } from '../../../utils/format-order-date.js';

describe('formatOrderDateTime', () => {
  it('formata Date local como XX/XX/XXXX - YY:YY:YY', () => {
    const localDate = new Date(2026, 11, 8, 14, 4, 37);
    expect(formatOrderDateTime(localDate)).toBe('08/12/2026 - 14:04:37');
  });

  it('aplica zero-padding e preserva 00:07:09 na meia-noite (relógio 24h)', () => {
    const midnightDate = new Date(2026, 0, 5, 0, 7, 9);
    expect(formatOrderDateTime(midnightDate)).toBe('05/01/2026 - 00:07:09');
  });

  it('formata corretamente o fim do dia 23:59:59', () => {
    const endOfDay = new Date(2026, 11, 31, 23, 59, 59);
    expect(formatOrderDateTime(endOfDay)).toBe('31/12/2026 - 23:59:59');
  });

  it('formata string ISO local sem Z preservando data e hora', () => {
    expect(formatOrderDateTime('2026-11-08T09:05:03')).toBe('08/11/2026 - 09:05:03');
  });

  it('formata string ISO UTC com padrão dd/mm/aaaa - HH:mm:ss consistente com partes locais', () => {
    const isoUtc = '2026-11-08T12:00:00Z';
    const expectedDate = new Date(isoUtc);
    const pad2 = (n) => String(n).padStart(2, '0');
    const expected = `${pad2(expectedDate.getDate())}/${pad2(expectedDate.getMonth() + 1)}/${expectedDate.getFullYear()} - ${pad2(expectedDate.getHours())}:${pad2(expectedDate.getMinutes())}:${pad2(expectedDate.getSeconds())}`;

    const formatted = formatOrderDateTime(isoUtc);
    expect(formatted).toMatch(/^\d{2}\/\d{2}\/\d{4} - \d{2}:\d{2}:\d{2}$/);
    expect(formatted).toBe(expected);
  });

  it('formata timestamp numérico válido', () => {
    const ts = new Date(2026, 5, 15, 8, 30, 45).getTime();
    expect(formatOrderDateTime(ts)).toBe('15/06/2026 - 08:30:45');
  });

  it('retorna "-" para entradas nulas, vazias ou inválidas', () => {
    const invalidInputs = [
      undefined,
      null,
      '',
      '   ',
      true,
      false,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      {},
      [],
      'data-invalida',
      new Date('data-invalida'),
    ];

    for (const input of invalidInputs) {
      expect(formatOrderDateTime(input)).toBe('-');
    }
    expect(formatOrderDateTime()).toBe('-');
  });
});

describe('resolveOrderDateTime', () => {
  it('retorna formatted e iso válidos para Date, string ISO local/UTC e timestamp numérico', () => {
    const localDate = new Date(2026, 11, 8, 14, 4, 37);
    expect(resolveOrderDateTime(localDate)).toEqual({
      formatted: '08/12/2026 - 14:04:37',
      iso: localDate.toISOString(),
    });

    const localIso = '2026-11-08T09:05:03';
    expect(resolveOrderDateTime(localIso)).toEqual({
      formatted: '08/11/2026 - 09:05:03',
      iso: new Date(localIso).toISOString(),
    });

    const isoUtc = '2026-11-08T12:00:00Z';
    expect(resolveOrderDateTime(isoUtc)).toEqual({
      formatted: formatOrderDateTime(isoUtc),
      iso: '2026-11-08T12:00:00.000Z',
    });

    const ts = new Date(2026, 5, 15, 8, 30, 45).getTime();
    expect(resolveOrderDateTime(ts)).toEqual({
      formatted: '15/06/2026 - 08:30:45',
      iso: new Date(ts).toISOString(),
    });
  });

  it('retorna null para entradas nulas, vazias ou inválidas', () => {
    const invalidInputs = [
      undefined,
      null,
      '',
      '   ',
      true,
      false,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      {},
      [],
      'data-invalida',
      new Date('data-invalida'),
    ];

    for (const input of invalidInputs) {
      expect(resolveOrderDateTime(input)).toBeNull();
    }
    expect(resolveOrderDateTime()).toBeNull();
  });
});
