import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, jest, beforeAll, beforeEach, afterEach, afterAll } from '@jest/globals';
import Testimonials from '../../../../../components/Features/Testimonials/index.js';
import { mockGlobalFetch, suppressConsoleError } from '../../../../helpers/index.js';

describe('Componentes Features - Testimonials', () => {
  let fetchMock;
  let consoleErrorSpy;
  let originalClientWidth, originalScrollWidth, originalScrollLeft;

  beforeAll(() => {
    fetchMock = mockGlobalFetch();

    originalClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    originalScrollWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
    originalScrollLeft = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollLeft');

    HTMLElement.prototype.scrollBy = jest.fn();
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 300 });
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, value: 1200 });
    Object.defineProperty(HTMLElement.prototype, 'scrollLeft', { configurable: true, writable: true, value: 0 });
  });

  afterAll(() => {
    fetchMock?.mockRestore();
    delete HTMLElement.prototype.scrollBy;

    if (originalClientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', originalClientWidth);
    if (originalScrollWidth) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', originalScrollWidth);
    if (originalScrollLeft) Object.defineProperty(HTMLElement.prototype, 'scrollLeft', originalScrollLeft);
  });

  beforeEach(() => {
    consoleErrorSpy = suppressConsoleError();
    fetchMock.mockClear();
  });
  afterEach(() => { consoleErrorSpy?.mockRestore(); });

  it('deve exibir as dicas retornadas pela API com sucesso', async () => {
    const mockDicas = {
      success: true,
      data: [
        { id: 10, name: 'Dica da API 1', content: 'Conteúdo API 1' },
        { id: 11, name: 'Dica da API 2', content: 'Conteúdo API 2' }
      ]
    };
    global.fetch.mockResolvedValueOnce({ ok: true, json: async () => mockDicas });

    render(<Testimonials />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'Dicas do Dia' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 3, name: 'Dica da API 1' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 3, name: 'Dica da API 2' })).toBeInTheDocument();
      expect(screen.getByText(/"Conteúdo API 1"/)).toBeInTheDocument();
    });
    expect(screen.queryByRole('heading', { level: 4 })).not.toBeInTheDocument();
  });

  it('deve ocultar a seção se a API retornar erro ou exceção (catch)', async () => {
    global.fetch.mockRejectedValueOnce(new Error('API Offline'));
    render(<Testimonials />);

    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith('Erro ao buscar as dicas do dia:', expect.any(Error));
    });

    expect(screen.queryByText('Dicas do Dia')).not.toBeInTheDocument();
    expect(screen.queryByText(/"Os artigos e reflexões mudaram/i)).not.toBeInTheDocument();
  });

  it('deve ocultar a seção se a API retornar erro HTTP ou array vazio', async () => {
    global.fetch.mockResolvedValueOnce({ ok: false });
    const { unmount: unmountFirst } = render(<Testimonials />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Dicas do Dia')).not.toBeInTheDocument();
    expect(screen.queryByText(/"Os artigos e reflexões mudaram/i)).not.toBeInTheDocument();
    unmountFirst();

    global.fetch.mockResolvedValueOnce({ ok: true, json: async () => [] });
    const { unmount: unmountSecond } = render(<Testimonials />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.queryByText('Dicas do Dia')).not.toBeInTheDocument();
    expect(screen.queryByText(/"Os artigos e reflexões mudaram/i)).not.toBeInTheDocument();
    unmountSecond();
  });

  it('deve renderizar botões de carrossel se houver > 3 itens e gerenciar scroll/resize', async () => {
    const mockDicas = {
      success: true,
      data: [
        { id: 1, name: 'Nome A', content: 'Conteúdo A' },
        { id: 2, name: 'Nome B', content: 'Conteúdo B' },
        { id: 3, name: 'Nome C', content: 'Conteúdo C' },
        { id: 4, name: 'Nome D', content: 'Conteúdo D' }
      ]
    };
    global.fetch.mockResolvedValueOnce({ ok: true, json: async () => mockDicas });

    const { container, unmount } = render(<Testimonials />);

    await waitFor(() => {
      expect(screen.getByText(/"Conteúdo D"/)).toBeInTheDocument();
    });

    const rightButton = screen.getByLabelText('Próxima');
    expect(rightButton).toBeInTheDocument();
    expect(rightButton).toHaveAttribute('type', 'button');
    expect(screen.queryByLabelText('Anterior')).not.toBeInTheDocument();

    fireEvent.click(rightButton);
    expect(HTMLElement.prototype.scrollBy).toHaveBeenCalledWith({ left: 340, behavior: 'smooth' });

    const scrollContainer = container.querySelector('div[id="testimonials-carousel"]');
    expect(scrollContainer).toBeInTheDocument();

    Object.defineProperty(scrollContainer, 'scrollLeft', { configurable: true, value: 400 });
    fireEvent.scroll(scrollContainer);

    await waitFor(() => expect(screen.getByLabelText('Anterior')).toBeInTheDocument());
    const leftButton = screen.getByLabelText('Anterior');
    expect(leftButton).toHaveAttribute('type', 'button');
    fireEvent.click(leftButton);
    expect(HTMLElement.prototype.scrollBy).toHaveBeenCalledWith({ left: -340, behavior: 'smooth' });

    Object.defineProperty(scrollContainer, 'scrollLeft', { configurable: true, value: 900 });
    fireEvent.scroll(scrollContainer);
    await waitFor(() => expect(screen.queryByLabelText('Próxima')).not.toBeInTheDocument());

    const removeEventListenerSpy = jest.spyOn(window, 'removeEventListener');
    unmount();
    expect(removeEventListenerSpy.mock.calls.some(call => call[0] === 'resize')).toBe(true);
  });

  it('deve buscar a página 2 ao paginar em menos de 60 segundos (regressão staleTime por URL)', async () => {
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: [{ id: 1, name: 'Autor P1', content: 'Dica da Página 1' }],
          pagination: { page: 1, limit: 6, total: 7, totalPages: 2 },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: [{ id: 7, name: 'Autor P2', content: 'Dica da Página 2' }],
          pagination: { page: 2, limit: 6, total: 7, totalPages: 2 },
        }),
      });

    render(<Testimonials />);

    await waitFor(() => {
      expect(screen.getByText(/"Dica da Página 1"/)).toBeInTheDocument();
      expect(screen.getByLabelText('Próxima página')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Próxima página'));

    await waitFor(() => {
      expect(screen.getByText(/"Dica da Página 2"/)).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/dicas?page=1&limit=6',
      expect.objectContaining({ cache: 'no-cache' })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/dicas?page=2&limit=6',
      expect.objectContaining({ cache: 'no-cache' })
    );
  });
});