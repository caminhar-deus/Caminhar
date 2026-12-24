import React from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect } from '@jest/globals';
import CriticalCSS, { extractCriticalCSS, removeCriticalCSS } from '../../../../components/Performance/CriticalCSS.js';

describe('Componente de Performance - CriticalCSS', () => {
  it('deve renderizar a tag <style> com o CSS crítico e ID correto', () => {
    const { container } = render(<CriticalCSS css="body { color: red; }" />);
    const styleTag = container.querySelector('style');
    
    expect(styleTag).toBeInTheDocument();
    expect(styleTag).toHaveAttribute('id', 'critical-css');
    expect(styleTag.innerHTML).toBe('body { color: red; }');
  });

  it('deve renderizar o CSS crítico padrão quando a prop css não for fornecida', () => {
    const { container } = render(<CriticalCSS />);
    const styleTag = container.querySelector('style');
    
    expect(styleTag).toBeInTheDocument();
    expect(styleTag).toHaveAttribute('id', 'critical-css');
    expect(styleTag.innerHTML).toContain('/* Critical CSS - Above the fold */');
    expect(styleTag.innerHTML).toContain('body{');
  });

  it('extractCriticalCSS: deve retornar uma string contendo o CSS crítico padrão', () => {
    const css = extractCriticalCSS();
    expect(typeof css).toBe('string');
    expect(css).toContain('/* Critical CSS - Above the fold */');
    expect(css).toContain('body{');
  });

  it('removeCriticalCSS: deve remover a tag style do DOM se o CSS principal estiver carregado', () => {
    const style = document.createElement('style');
    style.id = 'critical-css';
    document.body.appendChild(style);

    // Simula a presença de uma stylesheet externa (CSS principal carregado)
    // para satisfazer a pré-condição de removeCriticalCSS
    const fakeStylesheet = {
      href: 'http://localhost/_next/static/css/main.css',
      cssRules: [],
    };

    // document.styleSheets é readonly, então definimos via Object.defineProperty
    const originalStyleSheets = document.styleSheets;
    Object.defineProperty(document, 'styleSheets', {
      value: [fakeStylesheet],
      writable: false,
      configurable: true,
    });

    expect(document.getElementById('critical-css')).toBeInTheDocument();
    removeCriticalCSS('critical-css');
    expect(document.getElementById('critical-css')).toBeNull();

    // Restaura o styleSheets original para não afetar outros testes
    Object.defineProperty(document, 'styleSheets', {
      value: originalStyleSheets,
      writable: false,
      configurable: true,
    });

    // Limpa o DOM apenas se o elemento ainda existir
    const remainingStyle = document.getElementById('critical-css');
    if (remainingStyle) {
      document.body.removeChild(remainingStyle);
    }
  });

  it('removeCriticalCSS: não deve quebrar se o elemento não existir no DOM', () => {
    expect(() => removeCriticalCSS('id-inexistente')).not.toThrow();
  });

  it('extractCriticalCSS: usa fallbacks canônicos, foco duplo no skip-link e scroll-behavior em reduced-motion', () => {
    const css = extractCriticalCSS();

    expect(css).toContain('color:var(--color-text-primary, #171717);');
    expect(css).toContain('background:var(--color-bg-primary, #fafafa);');
    expect(css).toContain('background:var(--color-bg-inverse, #171717);');
    expect(css).toContain('color:var(--color-text-inverse, #fafafa);');
    expect(css).toContain('outline:2px solid var(--color-focus-primary, #2563eb);');
    expect(css).toContain('box-shadow:var(--color-focus-ring, 0 0 0 3px #bfdbfe);');
    expect(css).toContain('var(--color-bg-secondary, #f5f5f5)');
    expect(css).toContain('var(--color-bg-tertiary, #e5e5e5)');
    expect(css).toContain('scroll-behavior:auto!important;');

    for (const hexLegado of ['#333', '#000', '#fff', '#f0f0f0', '#e0e0e0']) {
      expect(css).not.toContain(hexLegado);
    }
  });

  // O teste de SSR (sem document) foi movido para CriticalCSSSSR.test.js,
  // que roda com @jest-environment node — o jsdom@30 tornou `document`
  // não-configurável, inviabilizando `delete global.document`.
});