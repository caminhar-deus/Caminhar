import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { describe, it, expect, jest, afterEach } from '@jest/globals';
import ContentTabs from '../../../../../components/Features/ContentTabs/index.js';

let mockSuspendMusic = false;
jest.mock('../../../../../components/Features/Blog/BlogSection', () => () => <div data-testid="blog">Blog</div>);
jest.mock('../../../../../components/Features/Music/MusicGallery', () => () => {
  if (mockSuspendMusic) {
    throw new Promise(() => {});
  }
  return <div data-testid="music">Music</div>;
});
jest.mock('../../../../../components/Features/Video/VideoGallery', () => () => <div data-testid="video">Video</div>);
jest.mock('../../../../../components/Features/Products/ProductList', () => () => <div data-testid="products">Products</div>);

describe('Componente Front-End - ContentTabs', () => {
  afterEach(() => {
    mockSuspendMusic = false;
    jest.restoreAllMocks();
  });

  it('deve renderizar a aba de Reflexões por padrão', () => {
    render(<ContentTabs />);
    expect(screen.getByTestId('blog')).toBeInTheDocument();
  });

  it('deve alternar para as abas Músicas, Vídeos e Produtos ao clicar', () => {
    render(<ContentTabs />);

    fireEvent.click(screen.getByText(/Músicas/i));
    expect(screen.getByTestId('music')).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Vídeos/i));
    expect(screen.getByTestId('video')).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Produtos Religiosos/i));
    expect(screen.getByTestId('products')).toBeInTheDocument();
  });

  it('não deve mudar de aba ao clicar no projeto bloqueado', () => {
    render(<ContentTabs />);
    const projBtn = screen.getByText('Em Desenvolvimento').closest('button');

    fireEvent.click(projBtn);
    expect(screen.getByTestId('blog')).toBeInTheDocument();
  });

  it('deve usar o default do switch para abas desconhecidas (fallback) e para projetos futuros', () => {
    jest.spyOn(React, 'useState').mockReturnValueOnce(['projeto1', jest.fn()]);
    render(<ContentTabs />);
    expect(screen.getByText('Conteúdo será implementado em breve')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Projeto Futuro' })).toBeInTheDocument();
  });

  it('B2: navega nas abas por teclado (setas/Home/End) com roving tabindex pulando projeto1 desabilitado', () => {
    render(<ContentTabs />);

    const tablist = screen.getByRole('tablist', { name: 'Seções principais' });
    expect(tablist).toBeInTheDocument();

    const reflexoesTab = screen.getByRole('tab', { name: /Reflexões & Estudos/i });
    const projetoTab = screen.getByRole('tab', { name: /Em Desenvolvimento/i });
    const musicasTab = screen.getByRole('tab', { name: /Músicas/i });
    const produtosTab = screen.getByRole('tab', { name: /Produtos Religiosos/i });

    expect(reflexoesTab).toHaveAttribute('tabindex', '0');
    expect(projetoTab).toBeDisabled();
    expect(projetoTab).toHaveAttribute('tabindex', '-1');
    expect(musicasTab).toHaveAttribute('tabindex', '-1');

    reflexoesTab.focus();
    fireEvent.keyDown(reflexoesTab, { key: 'ArrowRight' });
    expect(screen.getByTestId('music')).toBeInTheDocument();
    expect(musicasTab).toHaveAttribute('tabindex', '0');
    expect(musicasTab).toHaveFocus();

    fireEvent.keyDown(musicasTab, { key: 'ArrowLeft' });
    expect(screen.getByTestId('blog')).toBeInTheDocument();
    expect(reflexoesTab).toHaveFocus();

    fireEvent.keyDown(reflexoesTab, { key: 'End' });
    expect(screen.getByTestId('products')).toBeInTheDocument();
    expect(produtosTab).toHaveFocus();

    fireEvent.keyDown(produtosTab, { key: 'Home' });
    expect(screen.getByTestId('blog')).toBeInTheDocument();
    expect(reflexoesTab).toHaveFocus();
  });

  it('DS-11/C4-B01: fallback de Suspense declara role="status"', () => {
    mockSuspendMusic = true;
    render(<ContentTabs />);
    fireEvent.click(screen.getByRole('tab', { name: /Músicas/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Carregando...');
  });

  it('SSR -> hidratação: mantém aria-label="Seções principais" no tablist sem Hydration Mismatch', () => {
    const ssrHtml = renderToString(<ContentTabs />);
    expect(ssrHtml).toContain('role="tablist"');
    expect(ssrHtml).toContain('aria-label="Seções principais"');

    const container = document.createElement('div');
    container.innerHTML = ssrHtml;
    document.body.appendChild(container);

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const recoverableErrors = [];
    let root;

    try {
      act(() => {
        root = hydrateRoot(container, <ContentTabs />, {
          onRecoverableError: (error) => recoverableErrors.push(error),
        });
      });

      expect(recoverableErrors).toEqual([]);
      expect(consoleErrorSpy).not.toHaveBeenCalled();

      const tablist = container.querySelector('[role="tablist"]');
      expect(tablist).toHaveAttribute('aria-label', 'Seções principais');
      expect(container.querySelectorAll('[role="tab"]')).toHaveLength(5);
    } finally {
      act(() => {
        root?.unmount();
      });
      container.remove();
      consoleErrorSpy.mockRestore();
    }
  });
});