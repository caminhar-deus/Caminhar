import { describe, it, expect } from '@jest/globals';
import { resolveRovingIndex } from '../../../utils/keyboardNavigation';

describe('utils/keyboardNavigation — resolveRovingIndex', () => {
  it('retorna -1 quando count é inválido ou menor/igual a zero', () => {
    expect(resolveRovingIndex(0, 0, 'ArrowRight')).toBe(-1);
    expect(resolveRovingIndex(0, -2, 'ArrowLeft')).toBe(-1);
    expect(resolveRovingIndex(0, Number.NaN, 'Home')).toBe(-1);
  });

  it('navega horizontalmente com wrap circular e suporta Home/End', () => {
    expect(resolveRovingIndex(0, 3, 'ArrowRight')).toBe(1);
    expect(resolveRovingIndex(2, 3, 'ArrowRight')).toBe(0);
    expect(resolveRovingIndex(1, 3, 'ArrowLeft')).toBe(0);
    expect(resolveRovingIndex(0, 3, 'ArrowLeft')).toBe(2);
    expect(resolveRovingIndex(2, 4, 'Home')).toBe(0);
    expect(resolveRovingIndex(0, 4, 'End')).toBe(3);
  });

  it('ignora ArrowUp/ArrowDown quando includeVertical é false e navega quando true', () => {
    expect(resolveRovingIndex(1, 3, 'ArrowDown')).toBe(-1);
    expect(resolveRovingIndex(1, 3, 'ArrowUp')).toBe(-1);

    expect(resolveRovingIndex(1, 3, 'ArrowDown', { includeVertical: true })).toBe(2);
    expect(resolveRovingIndex(2, 3, 'ArrowDown', { includeVertical: true })).toBe(0);
    expect(resolveRovingIndex(0, 3, 'ArrowUp', { includeVertical: true })).toBe(2);
    expect(resolveRovingIndex(2, 3, 'ArrowUp', { includeVertical: true })).toBe(1);
  });

  it('ignora teclas não mapeadas para navegação', () => {
    expect(resolveRovingIndex(0, 3, 'Enter')).toBe(-1);
    expect(resolveRovingIndex(0, 3, 'Tab')).toBe(-1);
    expect(resolveRovingIndex(0, 3, 'Escape')).toBe(-1);
  });

  it('pula itens desabilitados em todas as direções e retorna -1 se todos estiverem desabilitados', () => {
    const isDisabled = (index) => index === 1 || index === 3;

    expect(resolveRovingIndex(0, 4, 'ArrowRight', { isDisabled })).toBe(2);
    expect(resolveRovingIndex(2, 4, 'ArrowRight', { isDisabled })).toBe(0);
    expect(resolveRovingIndex(2, 4, 'ArrowLeft', { isDisabled })).toBe(0);
    expect(resolveRovingIndex(0, 4, 'ArrowLeft', { isDisabled })).toBe(2);
    expect(resolveRovingIndex(2, 4, 'Home', { isDisabled: (i) => i === 0 })).toBe(1);
    expect(resolveRovingIndex(0, 4, 'End', { isDisabled })).toBe(2);

    expect(resolveRovingIndex(0, 3, 'ArrowRight', { isDisabled: () => true })).toBe(-1);
  });
});
