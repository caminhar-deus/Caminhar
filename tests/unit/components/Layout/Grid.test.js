import fs from 'fs';
import path from 'path';
import React from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect } from '@jest/globals';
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

  it('Grid com responsive objeto parcial deve aplicar cascata e fallback 1', () => {
    const { container } = render(<Grid responsive={{ sm: 2, lg: 6 }} columns={4}>Item</Grid>);
    expect(container.firstChild).toHaveStyle('--cols-default: 1');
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
});