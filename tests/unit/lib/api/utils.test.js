import { describe, it, expect } from '@jest/globals';

import {
  parseImages,
  normalizePrice,
  normalizeProductCategory,
} from '../../../../lib/api/utils.js';

describe('lib/api/utils — parseImages', () => {
  it('deve retornar [] para entradas falsy', () => {
    const falsyValues = [null, undefined, '', 0, false];

    for (const value of falsyValues) {
      expect(parseImages(value)).toEqual([]);
    }
  });

  it('deve dividir por quebra de linha, aplicar trim e remover linhas vazias', () => {
    expect(parseImages('  /a.jpg  \n\n  /b.jpg \n')).toEqual(['/a.jpg', '/b.jpg']);
  });

  it('deve retornar [] para string só com quebras e espaços', () => {
    expect(parseImages('\n  \n\n')).toEqual([]);
  });

  it('deve aceitar URL única sem quebra de linha', () => {
    expect(parseImages('/a.jpg')).toEqual(['/a.jpg']);
  });

  it('deve preservar ordem e duplicatas sem validar formato', () => {
    expect(parseImages('abc\nabc\n/a.jpg')).toEqual(['abc', 'abc', '/a.jpg']);
  });
});

describe('lib/api/utils — normalizePrice', () => {
  it('deve retornar null para Infinity, -Infinity, negativo e null/undefined', () => {
    expect(normalizePrice(Infinity)).toBeNull();
    expect(normalizePrice(-Infinity)).toBeNull();
    expect(normalizePrice(-5)).toBeNull();
    expect(normalizePrice(null)).toBeNull();
    expect(normalizePrice(undefined)).toBeNull();
    expect(normalizePrice('1.2.3')).toBeNull();
    expect(normalizePrice('-10')).toBeNull();
  });

  it("deve retornar null para string vazia e 'R$' isolado", () => {
    expect(normalizePrice('')).toBeNull();
    expect(normalizePrice('   ')).toBeNull();
    expect(normalizePrice('R$')).toBeNull();
  });

  it('deve normalizar prefixo case-insensitive, milhares em pt-BR e número válido', () => {
    expect(normalizePrice('r$ 1.234,56')).toBe(1234.56);
    expect(normalizePrice('1,5')).toBe(1.5);
    expect(normalizePrice(89.9)).toBe(89.9);
    expect(normalizePrice(0)).toBe(0);
  });
});

describe('lib/api/utils — normalizeProductCategory', () => {
  it("deve retornar '' para valores não-string", () => {
    const nonStringValues = [null, undefined, 123, true, {}];

    for (const value of nonStringValues) {
      expect(normalizeProductCategory(value)).toBe('');
    }
  });

  it('deve colapsar espaços múltiplos e remover as bordas', () => {
    expect(normalizeProductCategory('  Categoria   Legal  ')).toBe('Categoria Legal');
    expect(normalizeProductCategory('   ')).toBe('');
  });
});
