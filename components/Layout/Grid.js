import React from 'react';
import PropTypes from 'prop-types';
import { cssClass } from '@/utils/cssClass';
import styles from './Grid.module.css';

/** @type {string[]} */
const BREAKPOINTS = ['default', 'sm', 'md', 'lg', 'xl'];
const GAP_VALUES = ['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'];
const ALIGN_VALUES = ['start', 'center', 'end', 'stretch'];
const JUSTIFY_VALUES = ['start', 'center', 'end', 'between', 'around', 'evenly'];
const RESPONSIVE_SHAPE = PropTypes.shape({
  default: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  sm: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  md: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  lg: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  xl: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
});

/**
 * Retorna o valor de colunas para um determinado breakpoint, aplicando cascata
 * (breakpoint maior herda de breakpoints menores).
 *
 * @param {string} breakpoint - Nome do breakpoint ('default' | 'sm' | 'md' | 'lg' | 'xl')
 * @param {boolean|object} responsive - Configuração responsiva (booleano ou mapa plano de
 *   breakpoints { default, sm, md, lg, xl })
 * @param {number} [fallbackCols=1] - Valor padrão de colunas no ramo não-objeto (booleano) ou
 *   quando não há nenhum breakpoint válido definido até o solicitado; inválidos, não positivos ou
 *   não inteiros (ex.: 0, negativos, frações, NaN, Infinity) são ignorados (caem no fallback/cascata e, por fim, em 1)
 * @returns {number} Número de colunas para o breakpoint
 */
function getColsValue(breakpoint, responsive, fallbackCols = 1) {
  const index = BREAKPOINTS.indexOf(breakpoint);
  const isObject = responsive !== null && typeof responsive === 'object';
  const fallback = Number(fallbackCols);
  const safeFallback = Number.isInteger(fallback) && fallback > 0 ? fallback : 1;

  for (let i = index; i >= 0; i--) {
    const key = BREAKPOINTS[i];
    if (isObject && responsive[key] != null) {
      const n = Number(responsive[key]);
      if (Number.isInteger(n) && n > 0) return n;
    }
    if (!isObject && i === 0) {
      return safeFallback;
    }
  }
  return safeFallback;
}

/**
 * Resolve a classe de faixa de Grid.Item espelhando a guarda de columns (D3).
 * @param {number|string} value - Valor da prop (colSpan, colStart ou rowSpan).
 * @param {string} prefix - Prefixo da classe CSS ('span', 'start' ou 'rowSpan').
 * @param {number} min - Mínimo inteiro aceito (inclusivo).
 * @param {number} max - Máximo inteiro aceito (inclusivo).
 * @returns {string|null} Nome da classe ou null quando fora da faixa/inválido.
 */
function rangeClass(value, prefix, min, max) {
  const count =
    typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  return Number.isInteger(count) && count >= min && count <= max
    ? cssClass(styles, `${prefix}${count}`)
    : null;
}

/**
 * Resolve uma classe prefixada do CSS Module com segurança contra protótipos e valores inválidos.
 * @param {string} prefix - Prefixo da classe ('gap', 'rowGap', 'columnGap', 'align', 'justify').
 * @param {string|undefined} value - Valor da prop.
 * @param {readonly string[]} allowedValues - Lista fechada de valores válidos.
 * @returns {string|null} Classe CSS ou null quando ausente/inválida.
 */
function prefixedClass(prefix, value, allowedValues) {
  if (typeof value !== 'string' || !allowedValues.includes(value)) return null;
  return cssClass(styles, `${prefix}${value.charAt(0).toUpperCase()}${value.slice(1)}`);
}

/**
 * Resolve as classes de layout compartilhadas por Grid, Grid.Auto e Grid.Responsive.
 * @param {object} options
 * @returns {Array<string|null>}
 */
function resolveGridLayoutClasses({ gap, rowGap, columnGap, align, justify }) {
  const rowGapClass = prefixedClass('rowGap', rowGap, GAP_VALUES);
  const gapClass = rowGapClass || prefixedClass('gap', gap, GAP_VALUES);
  return [
    gapClass,
    prefixedClass('columnGap', columnGap, GAP_VALUES),
    prefixedClass('align', align, ALIGN_VALUES),
    prefixedClass('justify', justify, JUSTIFY_VALUES),
  ];
}

/**
 * Grid - Sistema de grid flexível
 * @param {number|string} columns - Número de colunas (número ou string numérica). Sem `responsive`,
 *   aceita apenas inteiro 1–12 (string numérica normalizada via `Number()`, ex.: `'4'`/`'04'` → 4);
 *   fora de 1–12, não inteiro, booleano ou `null` = nenhuma classe `cols*` (`undefined`/omitido cai
 *   no default `3` do destructuring). Com `responsive`, o valor é repassado como fallback numérico
 *   (inteiro > 0) para `getColsValue` — inteiro positivo qualquer vale via `repeat()` (a faixa 1–12
 *   é da escala de classes estáticas — assimetria documentada, não alterada).
 * @param {string} gap - Espaçamento entre itens ('none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl')
 * @param {string} rowGap - Espaçamento entre linhas ('none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'). Sobrescreve gap para row-gap.
 * @param {string} columnGap - Espaçamento entre colunas ('none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'). Adicional ao gap.
 * @param {string} align - Alinhamento vertical ('start' | 'center' | 'end' | 'stretch')
 * @param {string} justify - Alinhamento horizontal: `start|center|end` alinham o item dentro da célula
 *   (justify-items). `between|around|evenly` distribuem as trilhas no contêiner (justify-content) e
 *   só têm efeito quando há espaço livre — com as trilhas `1fr` atuais são no-op, a menos que
 *   `className`/override defina `grid-template-columns` com espaço sobrando.
 * @param {boolean|object} responsive - Habilita responsividade. Se objeto, usa { default, sm, md, lg, xl } como breakpoints.
 *   Breakpoints omitidos herdam do menor definido; sem nenhum definido até o breakpoint, vale columns.
 *   Qualquer valor truthy que não seja objeto é tratado como booleano (usa columns); style do consumidor
 *   é mesclado após o interno, vencendo por propriedade.
 */
export const Grid = ({
  children,
  columns = 3,
  gap = 'md',
  rowGap,
  columnGap,
  align = 'stretch',
  justify = 'start',
  responsive,
  className = '',
  style,
  ...props
}) => {
  const responsiveStyle = responsive
    ? {
        '--cols-default': getColsValue('default', responsive, columns),
        '--cols-sm':     getColsValue('sm', responsive, columns),
        '--cols-md':     getColsValue('md', responsive, columns),
        '--cols-lg':     getColsValue('lg', responsive, columns),
        '--cols-xl':     getColsValue('xl', responsive, columns),
      }
    : undefined;

  const columnsClass = !responsive ? rangeClass(columns, 'cols', 1, 12) : null;

  const gridClasses = [
    styles.grid,
    columnsClass,
    ...resolveGridLayoutClasses({ gap, rowGap, columnGap, align, justify }),
    responsive && styles.responsive,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const mergedStyle = responsiveStyle || style ? { ...responsiveStyle, ...style } : undefined;

  return (
    <div className={gridClasses} style={mergedStyle} {...props}>
      {children}
    </div>
  );
};

Grid.displayName = 'Grid';

Grid.propTypes = {
  children: PropTypes.node,
  columns: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  gap: PropTypes.oneOf(GAP_VALUES),
  rowGap: PropTypes.oneOf(GAP_VALUES),
  columnGap: PropTypes.oneOf(GAP_VALUES),
  align: PropTypes.oneOf(ALIGN_VALUES),
  justify: PropTypes.oneOf(JUSTIFY_VALUES),
  responsive: PropTypes.oneOfType([PropTypes.bool, RESPONSIVE_SHAPE]),
  className: PropTypes.string,
  style: PropTypes.object,
};

/**
 * Grid.Item - Item individual do grid
 * @param {number|string} colSpan - Colunas a ocupar (1-12), inteiro na faixa; número ou string
 *   numérica normalizada via Number() (ex.: '2', '02', ' 4 ', '3.0', '0x2' → 2). Fora da faixa,
 *   não inteiro, booleano, null, omitido ou qualquer outro tipo (inclusive objetos/arrays com
 *   toString numérico) = nenhuma classe span*.
 * @param {number|string} colStart - Coluna inicial (1-12), inteiro na faixa; número ou string
 *   numérica normalizada via Number() (ex.: '2', '02', ' 4 ', '3.0', '0x2' → 2). Fora da faixa,
 *   não inteiro, booleano, null, omitido ou qualquer outro tipo (inclusive objetos/arrays com
 *   toString numérico) = nenhuma classe start*.
 * @param {number|string} rowSpan - Linhas a ocupar (1-6), inteiro na faixa; número ou string
 *   numérica normalizada via Number() (ex.: '2', '02', ' 4 ', '3.0', '0x2' → 2). Fora da faixa,
 *   não inteiro, booleano, null, omitido ou qualquer outro tipo (inclusive objetos/arrays com
 *   toString numérico) = nenhuma classe rowSpan*.
 */
Grid.Item = ({
  children,
  colSpan,
  colStart,
  rowSpan,
  className = '',
  ...props
}) => {
  const itemClasses = [
    styles.item,
    rangeClass(colSpan, 'span', 1, 12),
    rangeClass(colStart, 'start', 1, 12),
    rangeClass(rowSpan, 'rowSpan', 1, 6),
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={itemClasses} {...props}>
      {children}
    </div>
  );
};

Grid.Item.displayName = 'Grid.Item';

Grid.Item.propTypes = {
  children: PropTypes.node,
  colSpan: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  colStart: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  rowSpan: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  className: PropTypes.string,
};

/**
 * Grid.Auto - Grid com colunas automáticas
 * @param {string} minWidth - Largura mínima dos itens
 * @param {string} gap - Espaçamento entre itens ('none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl')
 * @param {string} rowGap - Espaçamento entre linhas (sobrescreve gap para row-gap)
 * @param {string} columnGap - Espaçamento entre colunas (adicional ao gap)
 * @param {string} align - Alinhamento vertical ('start' | 'center' | 'end' | 'stretch')
 * @param {string} justify - Alinhamento horizontal ('start' | 'center' | 'end' | 'between' | 'around' | 'evenly')
 */
Grid.Auto = ({
  children,
  minWidth = '250px',
  gap = 'md',
  rowGap,
  columnGap,
  align,
  justify,
  className = '',
  style,
  ...props
}) => {
  const autoClasses = [
    styles.grid,
    styles.auto,
    ...resolveGridLayoutClasses({ gap, rowGap, columnGap, align, justify }),
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={autoClasses}
      style={{ '--min-width': minWidth, ...style }}
      {...props}
    >
      {children}
    </div>
  );
};

Grid.Auto.displayName = 'Grid.Auto';

Grid.Auto.propTypes = {
  children: PropTypes.node,
  minWidth: PropTypes.string,
  gap: PropTypes.oneOf(GAP_VALUES),
  rowGap: PropTypes.oneOf(GAP_VALUES),
  columnGap: PropTypes.oneOf(GAP_VALUES),
  align: PropTypes.oneOf(ALIGN_VALUES),
  justify: PropTypes.oneOf(JUSTIFY_VALUES),
  className: PropTypes.string,
  style: PropTypes.object,
};

/**
 * Grid.Responsive - Grid responsivo
 * @param {object} columns - Configuração responsiva (mapa plano { default, sm, md, lg, xl }).
 *   undefined → preset 1/2/3/4/5; null ou {} → 1 coluna em todos.
 * @param {string} gap - Espaçamento entre itens ('none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl')
 * @param {string} rowGap - Espaçamento entre linhas (sobrescreve gap para row-gap)
 * @param {string} columnGap - Espaçamento entre colunas (adicional ao gap)
 * @param {string} align - Alinhamento vertical ('start' | 'center' | 'end' | 'stretch')
 * @param {string} justify - Alinhamento horizontal ('start' | 'center' | 'end' | 'between' | 'around' | 'evenly')
 */
Grid.Responsive = ({
  children,
  columns = { default: 1, sm: 2, md: 3, lg: 4, xl: 5 },
  gap = 'md',
  rowGap,
  columnGap,
  align,
  justify,
  className = '',
  style,
  ...props
}) => {
  const responsiveClasses = [
    styles.grid,
    styles.responsive,
    ...resolveGridLayoutClasses({ gap, rowGap, columnGap, align, justify }),
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const responsiveStyle = {
    '--cols-default': getColsValue('default', columns, columns?.default),
    '--cols-sm':     getColsValue('sm', columns, columns?.default),
    '--cols-md':     getColsValue('md', columns, columns?.default),
    '--cols-lg':     getColsValue('lg', columns, columns?.default),
    '--cols-xl':     getColsValue('xl', columns, columns?.default),
  };

  return (
    <div
      className={responsiveClasses}
      style={{ ...responsiveStyle, ...style }}
      {...props}
    >
      {children}
    </div>
  );
};

Grid.Responsive.displayName = 'Grid.Responsive';

Grid.Responsive.propTypes = {
  children: PropTypes.node,
  columns: RESPONSIVE_SHAPE,
  gap: PropTypes.oneOf(GAP_VALUES),
  rowGap: PropTypes.oneOf(GAP_VALUES),
  columnGap: PropTypes.oneOf(GAP_VALUES),
  align: PropTypes.oneOf(ALIGN_VALUES),
  justify: PropTypes.oneOf(JUSTIFY_VALUES),
  className: PropTypes.string,
  style: PropTypes.object,
};

export default Grid;
