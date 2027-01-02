import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect } from '@jest/globals';
import Stack from '../../../../components/Layout/Stack.js';

describe('Layout - Stack', () => {
  it('deve renderizar Stack direcional horizontal repassando props de formatação', () => {
    const { container } = render(
      <Stack direction="row" spacing="lg" align="center" justify="between" wrap inline>Item 1</Stack>
    );
    expect(container.firstChild).toHaveTextContent('Item 1');
  });

  it('deve renderizar Stack direcional vertical padrão', () => {
    const { container } = render(<Stack direction="vertical">Item</Stack>);
    expect(container.firstChild).toHaveTextContent('Item');
  });

  it('deve renderizar subcomponentes Item e Divider', () => {
    const { container } = render(
      <Stack>
        <Stack.Item grow shrink align="end">Item</Stack.Item>
        <Stack.Divider />
      </Stack>
    );
    expect(container.querySelector('[role="separator"]')).toBeInTheDocument();
  });

  it('deve renderizar os wrappers diretos HStack e VStack', () => {
    expect(render(<Stack.VStack>V</Stack.VStack>).container.firstChild).toHaveTextContent('V');
    expect(render(<Stack.HStack>H</Stack.HStack>).container.firstChild).toHaveTextContent('H');
  });


  it('não injeta classe-lixo quando direction resulta em chave inesperada', () => {
    const { container } = render(<Stack direction="constructor">X</Stack>);
    expect(container.firstChild.className).not.toContain('function');
    expect(container.firstChild.className).not.toContain('[object');
    expect(container.firstChild.className).not.toContain('undefined');
  });

  it('Stack.module.css usa tokens var(--space-*) nos espaçamentos sem literais rem/0', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'components/Layout/Stack.module.css'), 'utf8');
    expect(css).toMatch(/\.stack\s*\{[^}]*gap:\s*var\(--stack-gap,\s*var\(--space-md\)\)/s);

    const spacingBlocks = css.match(/\.spacing(?:None|Xs|Sm|Md|Lg|Xl|2xl)\s*\{[^}]+\}/g) || [];
    expect(spacingBlocks).toHaveLength(7);
    for (const block of spacingBlocks) {
      expect(block).toMatch(/--stack-gap:\s*var\(--space-(?:none|xs|sm|md|lg|xl|2xl)\)/);
      expect(block).not.toMatch(/:\s*(?:0|\d+(?:\.\d+)?rem)\s*;/);
    }
  });
});
