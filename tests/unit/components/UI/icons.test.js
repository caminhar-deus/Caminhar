import fs from 'fs';
import path from 'path';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, jest } from '@jest/globals';
import defaultIconsDefault, { AppIcon, defaultIcons } from '../../../../components/UI/icons.js';

describe('Componente UI - Icons (AppIcon/defaultIcons)', () => {
  it('deve renderizar AppIcon com o caminho vetorial do nome válido e os atributos do padrão visual', () => {
    const { container, rerender } = render(<AppIcon name="search" />);
    const svgSearch = container.querySelector('svg');

    expect(svgSearch).not.toBeNull();
    expect(svgSearch.innerHTML).not.toBe('');
    expect(svgSearch.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svgSearch.getAttribute('fill')).toBe('none');
    expect(svgSearch.getAttribute('stroke')).toBe('currentColor');
    expect(svgSearch.getAttribute('stroke-width')).toBe('2');
    expect(svgSearch.getAttribute('stroke-linecap')).toBe('round');
    expect(svgSearch.getAttribute('stroke-linejoin')).toBe('round');
    expect(svgSearch.getAttribute('aria-hidden')).toBe('true');
    expect(svgSearch.getAttribute('focusable')).toBe('false');
    expect(svgSearch.getAttribute('width')).toBe('20');
    expect(svgSearch.getAttribute('height')).toBe('20');

    const searchInnerHTML = svgSearch.innerHTML;

    rerender(<AppIcon name="close" />);
    const svgClose = container.querySelector('svg');

    expect(svgClose).not.toBeNull();
    expect(svgClose.innerHTML).not.toBe('');
    expect(svgClose.innerHTML).not.toBe(searchInnerHTML);
  });

  it('deve usar o ícone info como fallback quando o nome não existir em ICON_PATHS', () => {
    const { container, rerender } = render(<AppIcon name="iconeInexistente" />);
    const svgInexistente = container.querySelector('svg');

    expect(svgInexistente).not.toBeNull();
    expect(svgInexistente.querySelector('circle[cx="12"][cy="12"][r="10"]')).not.toBeNull();
    expect(svgInexistente.querySelector('path[d="M12 16v-4M12 8h.01"]')).not.toBeNull();

    const innerHTMLInexistente = svgInexistente.innerHTML;

    rerender(<AppIcon name="info" />);
    const svgInfo = container.querySelector('svg');

    expect(svgInfo).not.toBeNull();
    expect(svgInfo.querySelector('circle[cx="12"][cy="12"][r="10"]')).not.toBeNull();
    expect(svgInfo.querySelector('path[d="M12 16v-4M12 8h.01"]')).not.toBeNull();
    expect(svgInfo.innerHTML).toBe(innerHTMLInexistente);
  });

  it('deve usar o ícone info como fallback quando name não for informado', () => {
    const { container: containerSemNome } = render(<AppIcon />);
    const svgSemNome = containerSemNome.querySelector('svg');

    expect(svgSemNome).not.toBeNull();
    expect(svgSemNome.querySelector('circle[cx="12"][cy="12"][r="10"]')).not.toBeNull();
    expect(svgSemNome.querySelector('path[d="M12 16v-4M12 8h.01"]')).not.toBeNull();

    const { container: containerInfo } = render(<AppIcon name="info" />);
    const svgInfo = containerInfo.querySelector('svg');

    expect(svgInfo).not.toBeNull();
    expect(svgInfo.querySelector('circle[cx="12"][cy="12"][r="10"]')).not.toBeNull();
    expect(svgInfo.querySelector('path[d="M12 16v-4M12 8h.01"]')).not.toBeNull();
    expect(svgSemNome.innerHTML).toBe(svgInfo.innerHTML);
  });

  it('deve usar o fallback info para nomes herdados de Object.prototype sem crash nem console.error', () => {
    const nomesPrototipo = [
      'constructor',
      'toString',
      'valueOf',
      'hasOwnProperty',
      'isPrototypeOf',
      'propertyIsEnumerable',
      'toLocaleString',
      '__defineGetter__',
      '__defineSetter__',
      '__lookupGetter__',
      '__lookupSetter__',
      '__proto__',
    ];

    const { container: containerInfo, unmount: unmountInfo } = render(<AppIcon name="info" />);
    const fallbackInnerHTML = containerInfo.querySelector('svg').innerHTML;
    unmountInfo();

    nomesPrototipo.forEach((nome) => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const { container, unmount } = render(<AppIcon name={nome} />);
        const svg = container.querySelector('svg');

        expect(svg).not.toBeNull();
        expect(svg.querySelector('circle[cx="12"][cy="12"][r="10"]')).not.toBeNull();
        expect(svg.querySelector('path[d="M12 16v-4M12 8h.01"]')).not.toBeNull();
        expect(svg.innerHTML).toBe(fallbackInnerHTML);
        expect(spy).not.toHaveBeenCalled();

        unmount();
      } finally {
        spy.mockRestore();
      }
    });
  });

  it('deve aplicar size customizado e preservar o tamanho padrão 20', () => {
    const { container, rerender } = render(<AppIcon name="search" />);
    const svgPadrao = container.querySelector('svg');

    expect(svgPadrao.getAttribute('width')).toBe('20');
    expect(svgPadrao.getAttribute('height')).toBe('20');

    rerender(<AppIcon name="search" size={32} />);
    const svgCustom = container.querySelector('svg');

    expect(svgCustom.getAttribute('width')).toBe('32');
    expect(svgCustom.getAttribute('height')).toBe('32');
  });

  it('deve aplicar className quando informada e omitir class quando vazia ou ausente', () => {
    const { container, rerender } = render(<AppIcon name="search" className="icone-customizado" />);
    const svgComClasse = container.querySelector('svg');

    expect(svgComClasse.getAttribute('class')).toBe('icone-customizado');

    rerender(<AppIcon name="search" className="" />);
    const svgClasseVazia = container.querySelector('svg');

    expect(svgClasseVazia.hasAttribute('class')).toBe(false);

    rerender(<AppIcon name="search" />);
    const svgSemClasse = container.querySelector('svg');

    expect(svgSemClasse.hasAttribute('class')).toBe(false);
  });

  it('deve repassar props adicionais ao elemento svg', () => {
    render(<AppIcon name="search" data-testid="app-icon-search" id="icone-busca" />);
    const svg = screen.getByTestId('app-icon-search');

    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('id')).toBe('icone-busca');
  });

  it('deve expor defaultIcons com as quatro chaves de status e coincidir com o export default', () => {
    expect(defaultIconsDefault).toBe(defaultIcons);
    expect(Object.keys(defaultIcons)).toEqual(['info', 'success', 'warning', 'error']);

    Object.keys(defaultIcons).forEach((key) => {
      const { container, unmount } = render(defaultIcons[key]);
      const svg = container.querySelector('svg');

      expect(svg).not.toBeNull();
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg.getAttribute('fill')).toBe('none');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('focusable')).toBe('false');
      expect(svg.getAttribute('width')).toBe('20');
      expect(svg.getAttribute('height')).toBe('20');

      const paths = svg.querySelectorAll('path');
      expect(paths.length).toBeGreaterThan(0);
      paths.forEach((pathEl) => {
        expect(pathEl.getAttribute('stroke')).toBe('currentColor');
        expect(pathEl.getAttribute('stroke-width')).toBe('2');
      });
      unmount();
    });
  });

  it('deve renderizar cada nome de ICON_PATHS sem cair no fallback', () => {
    const raw = fs.readFileSync(path.resolve(__dirname, '../../../../components/UI/icons.js'), 'utf8');
    const match = /const ICON_PATHS = \{([\s\S]*?)^\};/m.exec(raw);
    if (!match) {
      throw new Error('Bloco ICON_PATHS não encontrado em components/UI/icons.js');
    }

    const nomes = [];
    for (const keyMatch of match[1].matchAll(/^ {2}([a-zA-Z0-9_]+):/gm)) {
      nomes.push(keyMatch[1]);
    }

    expect(nomes).toHaveLength(36);
    expect(nomes).toContain('info');

    const { container: containerInfo, unmount: unmountInfo } = render(<AppIcon name="info" />);
    const fallback = containerInfo.querySelector('svg').innerHTML;
    unmountInfo();

    const innerHTMLs = [];

    nomes.forEach((nome) => {
      const { container, unmount } = render(<AppIcon name={nome} />);
      const svg = container.querySelector('svg');

      expect(svg).not.toBeNull();
      const innerHTML = svg.innerHTML;
      expect(innerHTML).not.toBe('');

      if (nome !== 'info') {
        expect(innerHTML).not.toBe(fallback);
      }

      innerHTMLs.push(innerHTML);
      unmount();
    });

    expect(new Set(innerHTMLs).size).toBe(36);
  });
});
