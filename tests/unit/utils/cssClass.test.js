import { describe, it, expect } from '@jest/globals';
import { cssClass } from '../../../utils/cssClass.js';

describe('Utilitário - cssClass (utils/cssClass.js)', () => {
  it('preserva valor string válido', () => {
    expect(cssClass({ primary: 'primary_hash' }, 'primary')).toBe('primary_hash');
    expect(cssClass({ md: 'md' }, 'md')).toBe('md');
  });

  it('retorna string vazia para chave ausente ou valor undefined', () => {
    expect(cssClass({ primary: 'primary_hash' }, 'secondary')).toBe('');
    expect(cssClass({ a: undefined }, 'a')).toBe('');
    expect(cssClass({}, 'missing')).toBe('');
  });

  it('descarta chaves herdadas do protótipo em objeto comum (sem lançar)', () => {
    const styles = { primary: 'primary_hash' };
    expect(cssClass(styles, 'constructor')).toBe('');
    expect(cssClass(styles, 'toString')).toBe('');
    expect(cssClass(styles, '__proto__')).toBe('');
  });

  it('preserva valor string próprio mesmo quando o nome colide com protótipo', () => {
    expect(cssClass({ toString: 'x' }, 'toString')).toBe('x');
  });

  it('preserva string retornada por proxy no acesso (estilo AdminSales)', () => {
    const proxy = new Proxy({}, { get: (_target, prop) => String(prop) });
    expect(cssClass(proxy, 'any-class')).toBe('any-class');
    expect(cssClass(proxy, 'constructor')).toBe('constructor');
  });

  it('retorna string vazia quando styles é undefined/null sem lançar', () => {
    expect(cssClass(undefined, 'x')).toBe('');
    expect(cssClass(null, 'x')).toBe('');
  });
});
