import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import CacheManager from '../../../../../components/Admin/Managers/CacheManager.js';
import toast from 'react-hot-toast';
import { suppressConsoleError, mockGlobalFetch } from '../../../../helpers/index.js';
import { subscribeAdminUnauthorized } from '../../../../../utils/adminSession.js';

// Mockando o Toast para interceptarmos as mensagens
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: {
    loading: jest.fn(),
    success: jest.fn(),
    error: jest.fn(),
    dismiss: jest.fn(),
  }
}));

describe('Componentes Admin - CacheManager', () => {
  let consoleErrorSpy;
  let fetchMock;

  beforeEach(() => {
    consoleErrorSpy = suppressConsoleError();
    fetchMock = mockGlobalFetch();
    toast.loading.mockReturnValue('id_toast_123');

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        redisConnected: true,
        redisErrors: 0,
        fallbackActivations: 0,
        lastFallbackTime: null,
        localMapSize: 0
      })
    });
  });

  afterEach(() => {
    consoleErrorSpy?.mockRestore();
    fetchMock?.mockRestore();
  });

  it('deve renderizar o painel e o botão corretamente', () => {
    render(<CacheManager />);
    expect(screen.getByText('Cache do Sistema')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpar Cache Redis' })).toBeInTheDocument();
  });

  it('deve abortar e não disparar API se o usuário cancelar a confirmação no modal', async () => {
    render(<CacheManager />);

    fireEvent.click(screen.getByRole('button', { name: /Limpar Cache/i }));

    const cancelButton = await screen.findByRole('button', { name: 'Cancelar' });
    fireEvent.click(cancelButton);

    expect(toast.loading).not.toHaveBeenCalled();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('deve chamar a API e exibir um Toast de sucesso', async () => {
    let resolveFetch;
    const fetchPromise = new Promise((resolve) => { resolveFetch = resolve; });
    global.fetch.mockImplementationOnce(() => fetchPromise);

    render(<CacheManager />);

    fireEvent.click(screen.getByRole('button', { name: /Limpar Cache/i }));

    const confirmButton = await screen.findByRole('button', { name: 'Confirmar' });
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(toast.loading).toHaveBeenCalledWith('Limpando cache...');
      expect(global.fetch).toHaveBeenCalledTimes(2);
      expect(global.fetch).toHaveBeenNthCalledWith(2, '/api/admin/cache', expect.objectContaining({ method: 'POST' }));
    });

    const buttons = screen.getAllByRole('button');
    const clearButton = buttons.find(btn => btn.textContent === 'Limpando...');
    expect(clearButton).toBeTruthy();
    expect(clearButton).toBeDisabled();

    resolveFetch({
      ok: true,
      json: async () => ({ message: 'Cache limpo com sucesso no Redis' })
    });

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Cache limpo com sucesso no Redis', { id: 'id_toast_123' });
    });
  });

  it('deve exibir um Toast de erro vindo da API com fallback se não houver message', async () => {
    render(<CacheManager />);

    global.fetch.mockResolvedValueOnce({ ok: false, json: async () => ({ message: 'Não autorizado' }) });
    fireEvent.click(screen.getByRole('button', { name: /Limpar Cache/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Não autorizado', { id: 'id_toast_123' }));

    global.fetch.mockResolvedValueOnce({ ok: false, json: async () => ({}) });
    fireEvent.click(screen.getByRole('button', { name: /Limpar Cache/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Erro ao limpar cache', { id: 'id_toast_123' }));
  });

  it('deve capturar falhas de rede catastróficas (catch block)', async () => {
    global.fetch.mockRejectedValueOnce(new Error('Servidor Offline'));

    render(<CacheManager />);
    fireEvent.click(screen.getByRole('button', { name: /Limpar Cache/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Erro de conexão ao tentar limpar o cache.', { id: 'id_toast_123' }));
  });

  it('trata HTTP 401 no GET/POST via notifyAdminUnauthorized, erro de rede no GET, 503 no POST e métricas desconectadas', async () => {
    const unauthHandler = jest.fn();
    const unsubscribe = subscribeAdminUnauthorized(unauthHandler);
    try {
      // 1) GET retorna 401 com assinante ativo
      global.fetch.mockReset();
      global.fetch.mockResolvedValueOnce({ ok: false, status: 401 });
      const view1 = render(<CacheManager />);
      await waitFor(() => expect(unauthHandler).toHaveBeenCalledWith('expired'));
      view1.unmount();

      // 2) GET rejeita por erro de rede
      global.fetch.mockReset();
      global.fetch.mockRejectedValueOnce(new Error('Rede GET indisponível'));
      const view2 = render(<CacheManager />);
      await waitFor(() => expect(consoleErrorSpy).toHaveBeenCalled());
      view2.unmount();

      // 3) GET ok com Redis desconectado + POST retorna 401 (chama toast.dismiss)
      global.fetch.mockReset();
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            redisConnected: false,
            redisErrors: 3,
            fallbackActivations: 2,
            lastFallbackTime: '2026-12-03T12:00:00.000Z',
            localMapSize: 7,
          }),
        })
        .mockResolvedValueOnce({ ok: false, status: 401 });

      const view3 = render(<CacheManager />);
      expect(await screen.findByText('Redis Desconectado')).toBeInTheDocument();
      expect(screen.getByText('Erros: 3')).toBeInTheDocument();
      expect(screen.getByText('Fallbacks: 2')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Limpar Cache/i }));
      fireEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));
      await waitFor(() => expect(toast.dismiss).toHaveBeenCalledWith('id_toast_123'));
      expect(unauthHandler).toHaveBeenCalledTimes(2);
      view3.unmount();

      // 4) POST retorna 503 + fechamento do modal via Escape
      global.fetch.mockReset();
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            redisConnected: true,
            redisErrors: 0,
            fallbackActivations: 0,
            lastFallbackTime: null,
            localMapSize: 0,
          }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 503,
          json: async () => ({ message: 'Redis indisponível' }),
        });

      render(<CacheManager />);
      expect(await screen.findByText('Redis Conectado')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Limpar Cache/i }));
      expect(await screen.findByText('Confirmar Limpeza de Cache')).toBeInTheDocument();
      fireEvent.keyDown(document, { key: 'Escape' });

      fireEvent.click(screen.getByRole('button', { name: /Limpar Cache/i }));
      fireEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Redis indisponível', { id: 'id_toast_123' }));
    } finally {
      unsubscribe();
    }
  });
});