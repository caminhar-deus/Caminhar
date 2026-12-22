/**
 * Navegação por teclado seguindo o padrão WAI-ARIA de roving tabindex
 * para grupos de abas (`tablist`) e grupos de opções (`radiogroup`).
 *
 * @module utils/keyboardNavigation
 */

/**
 * Resolve o próximo índice habilitado para navegação por teclado (`ArrowLeft`,
 * `ArrowRight`, `ArrowUp`, `ArrowDown`, `Home`, `End`).
 *
 * @param {number} currentIndex - Índice atualmente ativo no grupo.
 * @param {number} count - Total de itens no grupo.
 * @param {string} key - Tecla pressionada (`event.key`).
 * @param {Object} [options] - Opções adicionais da navegação.
 * @param {boolean} [options.includeVertical=false] - Permite `ArrowUp` e `ArrowDown`.
 * @param {((index: number) => boolean) | null} [options.isDisabled=null] - Predicado de item desabilitado.
 * @returns {number} Próximo índice habilitado ou `-1` quando não houver navegação aplicável.
 */
export function resolveRovingIndex(
  currentIndex,
  count,
  key,
  { includeVertical = false, isDisabled = null } = {}
) {
  if (!Number.isInteger(count) || count <= 0) {
    return -1;
  }

  const checkDisabled = typeof isDisabled === 'function' ? isDisabled : () => false;

  const findNext = (startIndex, step) => {
    for (let offset = 0; offset < count; offset += 1) {
      const candidate = (((startIndex + offset * step) % count) + count) % count;
      if (!checkDisabled(candidate)) {
        return candidate;
      }
    }
    return -1;
  };

  const forwardKeys = includeVertical ? ['ArrowRight', 'ArrowDown'] : ['ArrowRight'];
  const backwardKeys = includeVertical ? ['ArrowLeft', 'ArrowUp'] : ['ArrowLeft'];

  if (forwardKeys.includes(key)) {
    return findNext(currentIndex + 1, 1);
  }
  if (backwardKeys.includes(key)) {
    return findNext(currentIndex - 1, -1);
  }
  if (key === 'Home') {
    return findNext(0, 1);
  }
  if (key === 'End') {
    return findNext(count - 1, -1);
  }

  return -1;
}
