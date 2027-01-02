import fs from 'fs';
import path from 'path';
import React from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect, jest } from '@jest/globals';

jest.mock('../../../../__mocks__/styleMock.js', () => {
  const ignoredProps = new Set(['__esModule', '$$typeof', 'then']);
  const cssModuleProxy = new Proxy(
    {},
    {
      get(target, prop) {
        if (typeof prop === 'symbol' || ignoredProps.has(prop)) {
          return undefined;
        }
        if (prop in target) {
          return target[prop];
        }
        return String(prop);
      },
    }
  );

  return {
    __esModule: true,
    default: cssModuleProxy,
  };
});

import Grid from '../../../../components/Layout/Grid.js';

describe('Layout - Grid', () => {
  it('deve renderizar Grid base repassando gap, align e justify', () => {
    const { container } = render(<Grid columns={4} gap="lg" align="center" justify="between">Item</Grid>);
    expect(container.firstChild).toHaveTextContent('Item');
  });

  it('Grid.Item deve renderizar com spans e posições customizadas', () => {
    const { container } = render(<Grid.Item colSpan={2} colStart={1} rowSpan={3}>Item</Grid.Item>);
    expect(container.firstChild).toHaveTextContent('Item');
  });

  it('Grid.Auto deve renderizar com css variable min-width injetada via estilo', () => {
    const { container } = render(<Grid.Auto minWidth="300px" gap="sm">Item</Grid.Auto>);
    expect(container.firstChild).toHaveStyle('--min-width: 300px');
  });

  it('Grid.Responsive deve renderizar com variáveis css para breakpoints definidos', () => {
    const { container } = render(
      <Grid.Responsive columns={{ default: 1, md: 2, xl: 4 }} gap="xs">
        Item
      </Grid.Responsive>
    );
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
    expect(container.firstChild).toHaveStyle('--cols-md: 2');
    expect(container.firstChild).toHaveStyle('--cols-xl: 4');
  });

  it('Grid.Responsive deve usar o fallback 1 para propriedades não informadas', () => {
    const { container } = render(<Grid.Responsive columns={{}}>Item</Grid.Responsive>);
    // Pela cascata do fallback de JS, ele assumirá 1 para todos caso o default seja omitido
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
  });

  it('Grid deve renderizar com os valores padrão sem variáveis de colunas responsivas', () => {
    const { container } = render(<Grid>Item</Grid>);
    expect(container.firstChild).toHaveTextContent('Item');
    expect(container.firstChild).not.toHaveAttribute('style');
    expect(container.firstChild.style.getPropertyValue('--cols-default')).toBe('');
  });

  it('Grid deve aplicar rowGap, columnGap, className e repassar props', () => {
    const { container } = render(
      <Grid rowGap="lg" columnGap="xl" className="grade-customizada" id="grade" data-testid="grade-teste">
        Item
      </Grid>
    );
    expect(container.firstChild).toHaveTextContent('Item');
    expect(container.firstChild).toHaveClass('grade-customizada');
    expect(container.firstChild).toHaveAttribute('id', 'grade');
    expect(container.firstChild).toHaveAttribute('data-testid', 'grade-teste');

    const css = fs.readFileSync(path.join(process.cwd(), 'components/Layout/Grid.module.css'), 'utf8');
    expect(css).toContain('.rowGapLg');
    expect(css).toContain('.columnGapXl');
  });

  it('Grid com responsive booleano deve usar columns em todos os breakpoints', () => {
    const { container } = render(<Grid responsive columns={4}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 4');
    expect(container.firstChild).toHaveStyle('--cols-sm: 4');
    expect(container.firstChild).toHaveStyle('--cols-md: 4');
    expect(container.firstChild).toHaveStyle('--cols-lg: 4');
    expect(container.firstChild).toHaveStyle('--cols-xl: 4');
  });

  it('Grid com responsive objeto parcial deve aplicar cascata e usar columns como fallback', () => {
    const { container } = render(<Grid responsive={{ sm: 2, lg: 6 }} columns={4}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 4');
    expect(container.firstChild).toHaveStyle('--cols-sm: 2');
    expect(container.firstChild).toHaveStyle('--cols-md: 2');
    expect(container.firstChild).toHaveStyle('--cols-lg: 6');
    expect(container.firstChild).toHaveStyle('--cols-xl: 6');
  });

  it('Grid.Item deve renderizar sem spans com className e props repassadas', () => {
    const { container } = render(<Grid.Item className="item-customizado" id="item">Item</Grid.Item>);
    expect(container.firstChild).toHaveTextContent('Item');
    expect(container.firstChild).toHaveClass('item-customizado');
    expect(container.firstChild).toHaveAttribute('id', 'item');
  });

  it('Grid.Auto deve usar a largura mínima padrão de 250px', () => {
    const { container } = render(<Grid.Auto>Item</Grid.Auto>);
    expect(container.firstChild).toHaveStyle('--min-width: 250px');
  });

  it('Grid.Responsive deve usar os breakpoints padrão 1/2/3/4/5', () => {
    const { container } = render(<Grid.Responsive>Item</Grid.Responsive>);
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
    expect(container.firstChild).toHaveStyle('--cols-sm: 2');
    expect(container.firstChild).toHaveStyle('--cols-md: 3');
    expect(container.firstChild).toHaveStyle('--cols-lg: 4');
    expect(container.firstChild).toHaveStyle('--cols-xl: 5');
  });

  it('Grid.Responsive com objeto parcial sem default deve cascatear e cair em 1 no default', () => {
    const { container } = render(<Grid.Responsive columns={{ sm: 2 }}>Item</Grid.Responsive>);
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
    expect(container.firstChild).toHaveStyle('--cols-sm: 2');
    expect(container.firstChild).toHaveStyle('--cols-md: 2');
    expect(container.firstChild).toHaveStyle('--cols-lg: 2');
    expect(container.firstChild).toHaveStyle('--cols-xl: 2');
  });

  it('Grid com columns=0 e responsive objeto parcial deve usar fallback seguro 1', () => {
    const { container } = render(<Grid responsive={{ sm: 2 }} columns={0}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
    expect(container.firstChild).toHaveStyle('--cols-sm: 2');
    expect(container.firstChild).toHaveStyle('--cols-md: 2');
    expect(container.firstChild).toHaveStyle('--cols-lg: 2');
    expect(container.firstChild).toHaveStyle('--cols-xl: 2');
  });

  it('Grid com responsive booleano e columns=0 deve usar fallback seguro 1 em todos os breakpoints', () => {
    const { container } = render(<Grid responsive columns={0}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
    expect(container.firstChild).toHaveStyle('--cols-sm: 1');
    expect(container.firstChild).toHaveStyle('--cols-md: 1');
    expect(container.firstChild).toHaveStyle('--cols-lg: 1');
    expect(container.firstChild).toHaveStyle('--cols-xl: 1');
  });

  it('Grid com responsive objeto contendo valor inválido deve ignorar inválido e cascatear para fallback seguro', () => {
    const { container } = render(<Grid responsive={{ default: 'abc', sm: 2 }} columns={5}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 5');
    expect(container.firstChild).toHaveStyle('--cols-sm: 2');
    expect(container.firstChild).toHaveStyle('--cols-md: 2');
    expect(container.firstChild).toHaveStyle('--cols-lg: 2');
    expect(container.firstChild).toHaveStyle('--cols-xl: 2');
  });

  it('Grid com responsive={null} deve tratar como ausente sem lançar e sem style', () => {
    const { container } = render(<Grid responsive={null} columns={4}>Item</Grid>);
    expect(container.firstChild).toHaveTextContent('Item');
    expect(container.firstChild).not.toHaveAttribute('style');
  });

  it('Grid.Responsive com columns={null} não deve lançar e deve usar fallback 1', () => {
    const { container } = render(<Grid.Responsive columns={null}>Item</Grid.Responsive>);
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
    expect(container.firstChild).toHaveStyle('--cols-sm: 1');
    expect(container.firstChild).toHaveStyle('--cols-md: 1');
    expect(container.firstChild).toHaveStyle('--cols-lg: 1');
    expect(container.firstChild).toHaveStyle('--cols-xl: 1');
  });

  it('Grid com responsive string truthy deve tratar como booleano e usar columns', () => {
    const { container } = render(<Grid responsive="sim" columns={3}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 3');
    expect(container.firstChild).toHaveStyle('--cols-sm: 3');
    expect(container.firstChild).toHaveStyle('--cols-md: 3');
    expect(container.firstChild).toHaveStyle('--cols-lg: 3');
    expect(container.firstChild).toHaveStyle('--cols-xl: 3');
  });

  it('Grid responsivo deve preservar --cols-* e aplicar style do consumidor', () => {
    const { container } = render(
      <Grid responsive columns={4} style={{ marginTop: '8px' }}>Item</Grid>
    );
    expect(container.firstChild).toHaveStyle('--cols-default: 4');
    expect(container.firstChild).toHaveStyle('--cols-sm: 4');
    expect(container.firstChild.style.marginTop).toBe('8px');
  });

  it('Grid sem responsive deve aplicar style do consumidor sem injetar --cols-default', () => {
    const { container } = render(<Grid style={{ color: 'red' }}>Item</Grid>);
    expect(container.firstChild.style.color).toBe('red');
    expect(container.firstChild.style.getPropertyValue('--cols-default')).toBe('');
  });

  it('Grid.Auto deve preservar --min-width ao receber style extra do consumidor', () => {
    const { container } = render(<Grid.Auto minWidth="300px" style={{ marginTop: '4px' }}>Item</Grid.Auto>);
    expect(container.firstChild).toHaveStyle('--min-width: 300px');
    expect(container.firstChild.style.marginTop).toBe('4px');
  });

  it('Grid.Auto deve permitir que style do consumidor vença --min-width por propriedade', () => {
    const { container } = render(<Grid.Auto minWidth="300px" style={{ '--min-width': '200px' }}>Item</Grid.Auto>);
    expect(container.firstChild.style.getPropertyValue('--min-width')).toBe('200px');
  });

  it('Grid.Responsive deve permitir que style do consumidor vença apenas a variável declarada', () => {
    const { container } = render(
      <Grid.Responsive columns={{ default: 2 }} style={{ '--cols-default': '1' }}>
        Item
      </Grid.Responsive>
    );
    expect(container.firstChild.style.getPropertyValue('--cols-default')).toBe('1');
    expect(container.firstChild.style.getPropertyValue('--cols-sm')).toBe('2');
  });

  it('camada 1: deve gerar classes representativas por gerador/forma (mock local)', () => {
    const { container: c1 } = render(
      <Grid gap="2xl" rowGap="sm" columnGap="2xl" align="stretch" justify="between" columns={12}>A</Grid>
    );
    const grid = c1.firstChild;
    expect(grid).toHaveClass('grid');
    expect(grid).toHaveClass('rowGapSm');
    expect(grid).toHaveClass('columnGap2xl');
    expect(grid).toHaveClass('alignStretch');
    expect(grid).toHaveClass('justifyBetween');
    expect(grid).toHaveClass('cols12');

    const { container: c2 } = render(<Grid justify="evenly" align="end">B</Grid>);
    expect(c2.firstChild).toHaveClass('justifyEvenly');
    expect(c2.firstChild).toHaveClass('alignEnd');

    const { container: c3 } = render(
      <Grid.Item colSpan={12} colStart={12} rowSpan={6} className="extra">C</Grid.Item>
    );
    const item = c3.firstChild;
    expect(item).toHaveClass('item');
    expect(item).toHaveClass('span12');
    expect(item).toHaveClass('start12');
    expect(item).toHaveClass('rowSpan6');
    expect(item).toHaveClass('extra');

    const { container: c4 } = render(<Grid.Auto gap="2xl">D</Grid.Auto>);
    expect(c4.firstChild).toHaveClass('auto');
    expect(c4.firstChild).toHaveClass('gap2xl');

    const { container: c5 } = render(<Grid.Responsive gap="xs">E</Grid.Responsive>);
    expect(c5.firstChild).toHaveClass('responsive');
    expect(c5.firstChild).toHaveClass('gapXs');
  });

  it('camada 2: todos os 73 nomes do domínio devem existir no Grid.module.css (prova estática exaustiva)', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'components/Layout/Grid.module.css'), 'utf8');
    const sizes = ['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'];
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

    const names = [
      ...sizes.map((s) => `gap${cap(s)}`),
      ...sizes.map((s) => `rowGap${cap(s)}`),
      ...sizes.map((s) => `columnGap${cap(s)}`),
      ...['start', 'center', 'end', 'stretch'].map((v) => `align${cap(v)}`),
      ...['start', 'center', 'end', 'between', 'around', 'evenly'].map((v) => `justify${cap(v)}`),
      ...Array.from({ length: 12 }, (_, i) => `cols${i + 1}`),
      ...Array.from({ length: 12 }, (_, i) => `span${i + 1}`),
      ...Array.from({ length: 12 }, (_, i) => `start${i + 1}`),
      ...Array.from({ length: 6 }, (_, i) => `rowSpan${i + 1}`),
    ];

    // 7*3 (gap/rowGap/columnGap) + 4 (align) + 6 (justify) + 12 (cols) + 12 (span) + 12 (start) + 6 (rowSpan) = 73
    expect(names).toHaveLength(73);
    const missing = names.filter((name) => !new RegExp(`\\.${name}(?![A-Za-z0-9_-])`).test(css));
    expect(missing).toEqual([]);
  });

  it('D3: sem responsive, columns fora de 1-12/não inteiro/inválido não gera classe cols*', () => {
    const invalidValues = [0, 13, -1, 2.5, 'abc', Infinity, true, null];

    invalidValues.forEach((value) => {
      const { container, unmount } = render(<Grid columns={value}>Item {String(value)}</Grid>);
      const el = container.firstChild;
      const tokens = [...el.classList];

      expect(el).toHaveClass('grid');
      expect(el).toHaveTextContent(`Item ${String(value)}`);
      expect(tokens.some((token) => /^cols\d+$/.test(token))).toBe(false);

      unmount();
    });
  });

  it('D3: sem responsive, string numérica é normalizada para a classe cols* correspondente ("4" e "04")', () => {
    const { container: c1 } = render(<Grid columns="4">Quatro</Grid>);
    expect(c1.firstChild).toHaveClass('grid');
    expect(c1.firstChild).toHaveClass('cols4');

    const { container: c2 } = render(<Grid columns="04">Quatro zero</Grid>);
    expect(c2.firstChild).toHaveClass('grid');
    expect(c2.firstChild).toHaveClass('cols4');
  });

  it('D4: responsive com columns={Infinity} (fallback não inteiro) usa 1 em todos os breakpoints', () => {
    const { container } = render(<Grid responsive columns={Infinity}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
    expect(container.firstChild).toHaveStyle('--cols-sm: 1');
    expect(container.firstChild).toHaveStyle('--cols-md: 1');
    expect(container.firstChild).toHaveStyle('--cols-lg: 1');
    expect(container.firstChild).toHaveStyle('--cols-xl: 1');
  });

  it('D4: responsive com default Infinity ignora o valor inválido e cascateia para o fallback columns', () => {
    const { container } = render(<Grid responsive={{ default: Infinity, sm: 2 }} columns={3}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 3');
    expect(container.firstChild).toHaveStyle('--cols-sm: 2');
    expect(container.firstChild).toHaveStyle('--cols-md: 2');
    expect(container.firstChild).toHaveStyle('--cols-lg: 2');
    expect(container.firstChild).toHaveStyle('--cols-xl: 2');
  });

  it('D4: Grid.Responsive com default fracionário (2.5) ignora e usa fallback 1 com cascata', () => {
    const { container } = render(<Grid.Responsive columns={{ default: 2.5, sm: 2 }}>Item</Grid.Responsive>);
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
    expect(container.firstChild).toHaveStyle('--cols-sm: 2');
    expect(container.firstChild).toHaveStyle('--cols-md: 2');
    expect(container.firstChild).toHaveStyle('--cols-lg: 2');
    expect(container.firstChild).toHaveStyle('--cols-xl: 2');
  });

  it('D4: responsive objeto parcial com columns fracionário usa fallback seguro 1 no default', () => {
    const { container } = render(<Grid responsive={{ sm: 2 }} columns={2.5}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
    expect(container.firstChild).toHaveStyle('--cols-sm: 2');
    expect(container.firstChild).toHaveStyle('--cols-md: 2');
    expect(container.firstChild).toHaveStyle('--cols-lg: 2');
    expect(container.firstChild).toHaveStyle('--cols-xl: 2');
  });

  it('A1/S2: valor de breakpoint inteiro inválido (default: 0) é ignorado e cascateia para columns', () => {
    const { container } = render(<Grid responsive={{ default: 0, sm: 2 }} columns={5}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 5');
    expect(container.firstChild).toHaveStyle('--cols-sm: 2');
    expect(container.firstChild).toHaveStyle('--cols-md: 2');
    expect(container.firstChild).toHaveStyle('--cols-lg: 2');
    expect(container.firstChild).toHaveStyle('--cols-xl: 2');
  });

  it('Grid.Item: valores inválidos por prop não geram classe span*/start*/rowSpan*', () => {
    const props = ['colSpan', 'colStart', 'rowSpan'];
    const invalidValues = [0, -1, 13, 2.5, Infinity, 'abc', '', true, null];

    props.forEach((prop) => {
      invalidValues.forEach((value) => {
        const { container, unmount } = render(
          <Grid.Item {...{ [prop]: value }}>Item {String(value)}</Grid.Item>
        );
        const el = container.firstChild;

        expect([...el.classList]).toEqual(['item']);
        expect(el.textContent).toBe(`Item ${String(value)}`);

        unmount();
      });
    });
  });

  it('Grid.Item: rowSpan={7} não gera classe rowSpan* (teto próprio 6)', () => {
    const { container } = render(<Grid.Item rowSpan={7}>Item</Grid.Item>);
    const el = container.firstChild;

    expect(el).toHaveTextContent('Item');
    expect([...el.classList]).toEqual(['item']);
    expect([...el.classList].some((token) => /^rowSpan\d+$/.test(token))).toBe(false);
  });

  it('Grid.Item: string numérica é normalizada com classList exato', () => {
    const { container: c1 } = render(
      <Grid.Item colSpan="2" colStart="2" rowSpan="2">A</Grid.Item>
    );
    expect([...c1.firstChild.classList]).toEqual(['item', 'span2', 'start2', 'rowSpan2']);

    const { container: c2 } = render(<Grid.Item colSpan="02">B</Grid.Item>);
    expect([...c2.firstChild.classList]).toEqual(['item', 'span2']);

    const { container: c3 } = render(<Grid.Item colSpan=" 4 ">C</Grid.Item>);
    expect([...c3.firstChild.classList]).toEqual(['item', 'span4']);

    const { container: c4 } = render(<Grid.Item colStart="3.0" rowSpan=" 3 ">D</Grid.Item>);
    expect([...c4.firstChild.classList]).toEqual(['item', 'start3', 'rowSpan3']);
  });

  it('Grid: literais " 4 " e "3.0" são normalizados para cols4 e cols3', () => {
    const { container: c1 } = render(<Grid columns=" 4 ">Quatro</Grid>);
    expect(c1.firstChild).toHaveClass('grid');
    expect(c1.firstChild).toHaveClass('cols4');

    const { container: c2 } = render(<Grid columns="3.0">Tres</Grid>);
    expect(c2.firstChild).toHaveClass('grid');
    expect(c2.firstChild).toHaveClass('cols3');
  });

  it('Grid: columns="" não gera classe cols* nem style (não cai no default)', () => {
    const { container } = render(<Grid columns="">Vazio</Grid>);
    const el = container.firstChild;

    expect(el).toHaveClass('grid');
    expect(el).toHaveTextContent('Vazio');
    expect([...el.classList].some((token) => /^cols\d+$/.test(token))).toBe(false);
    expect(el).not.toHaveAttribute('style');
  });

  it('A-1: Grid, Grid.Item, Grid.Auto e Grid.Responsive definem displayName e propTypes', () => {
    expect(Grid.displayName).toBe('Grid');
    expect(Grid.Item.displayName).toBe('Grid.Item');
    expect(Grid.Auto.displayName).toBe('Grid.Auto');
    expect(Grid.Responsive.displayName).toBe('Grid.Responsive');

    expect(Grid.propTypes).toEqual(expect.objectContaining({
      columns: expect.any(Function),
      gap: expect.any(Function),
      rowGap: expect.any(Function),
      columnGap: expect.any(Function),
      align: expect.any(Function),
      justify: expect.any(Function),
      responsive: expect.any(Function),
    }));
    expect(Grid.Item.propTypes).toEqual(expect.objectContaining({
      colSpan: expect.any(Function),
      colStart: expect.any(Function),
      rowSpan: expect.any(Function),
    }));
    expect(Grid.Auto.propTypes).toEqual(expect.objectContaining({
      minWidth: expect.any(Function),
      gap: expect.any(Function),
      rowGap: expect.any(Function),
      columnGap: expect.any(Function),
      align: expect.any(Function),
      justify: expect.any(Function),
    }));
    expect(Grid.Responsive.propTypes).toEqual(expect.objectContaining({
      columns: expect.any(Function),
      gap: expect.any(Function),
      rowGap: expect.any(Function),
      columnGap: expect.any(Function),
      align: expect.any(Function),
      justify: expect.any(Function),
    }));
  });

  it('A-4: Grid.module.css define gaps, rowGaps e columnGaps com var(--space-*) sem literais rem/0', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'components/Layout/Grid.module.css'), 'utf8');
    const gapBlocks = css.match(/\.(?:gap|rowGap|columnGap)(?:None|Xs|Sm|Md|Lg|Xl|2xl)\s*\{[^}]+\}/g) || [];
    expect(gapBlocks).toHaveLength(21);

    for (const block of gapBlocks) {
      expect(block).toMatch(/var\(--space-(?:none|xs|sm|md|lg|xl|2xl)\)/);
      expect(block).not.toMatch(/:\s*(?:0|\d+(?:\.\d+)?rem)\s*;/);
    }
  });

  it('A-5: Grid.Responsive e Grid.Auto suportam rowGap, columnGap, align e justify sem quebrar o padrão omitido', () => {
    const { container: defaultResp } = render(<Grid.Responsive>A</Grid.Responsive>);
    const defaultTokens = [...defaultResp.firstChild.classList];
    expect(defaultTokens).toEqual(['grid', 'responsive', 'gapMd']);

    const { container: customResp } = render(
      <Grid.Responsive rowGap="lg" columnGap="xl" align="center" justify="between">B</Grid.Responsive>
    );
    const respEl = customResp.firstChild;
    expect([...respEl.classList]).toEqual([
      'grid', 'responsive', 'rowGapLg', 'columnGapXl', 'alignCenter', 'justifyBetween',
    ]);
    expect(respEl).not.toHaveAttribute('rowGap');
    expect(respEl).not.toHaveAttribute('columnGap');
    expect(respEl).not.toHaveAttribute('align');
    expect(respEl).not.toHaveAttribute('justify');

    const { container: customAuto } = render(
      <Grid.Auto minWidth="200px" rowGap="sm" columnGap="lg" align="end" justify="center">C</Grid.Auto>
    );
    const autoEl = customAuto.firstChild;
    expect([...autoEl.classList]).toEqual([
      'grid', 'auto', 'rowGapSm', 'columnGapLg', 'alignEnd', 'justifyCenter',
    ]);
    expect(autoEl).toHaveStyle('--min-width: 200px');

    // Chave de protótipo ou string vazia em gap/align/justify não gera classe-lixo
    const { container: safeProto } = render(
      <Grid.Responsive gap="" align="" justify="constructor">D</Grid.Responsive>
    );
    expect([...safeProto.firstChild.classList]).toEqual(['grid', 'responsive']);
  });
});
