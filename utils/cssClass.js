/**
 * Retorna a classe CSS de `styles[key]` somente quando o valor resolvido é string.
 * Descarta valores herdados do protótipo (ex.: `constructor`, `__proto__`) que
 * seriam truthy e virariam classe-lixo ao serem stringificados. Retorna `''`
 * para chaves ausentes ou valores não-string, o que encaixa em `filter(Boolean)`
 * e em template strings sem imprimir "undefined".
 *
 * @param {Record<string, string> | undefined | null} styles - Objeto de classes (CSS Module).
 * @param {string} key - Nome da classe/variante a resolver.
 * @returns {string} A classe resolvida ou string vazia.
 */
export function cssClass(styles, key) {
  const value = styles?.[key];
  return typeof value === 'string' ? value : '';
}
