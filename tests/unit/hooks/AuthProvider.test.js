import React, { useContext } from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { AuthProvider } from '../../../hooks/AuthProvider';
import { AuthContext } from '../../../hooks/AuthContext';
import { mockGlobalFetch } from '../../helpers/index.js';

describe('Hooks - AuthProvider', () => {
  let fetchMock;
  let latestAuth;

  function Consumer() {
    const auth = useContext(AuthContext);
    latestAuth = auth;
    return (
      <div>
        <span data-testid="loading">{String(auth.loading)}</span>
        <span data-testid="authenticated">{String(auth.isAuthenticated)}</span>
        <span data-testid="username">{auth.user?.username || ''}</span>
      </div>
    );
  }

  beforeEach(() => {
    latestAuth = null;
    fetchMock = mockGlobalFetch();
  });

  afterEach(() => {
    fetchMock?.mockRestore();
  });

  it('renova sessão automaticamente após 401 no checkAuth e autentica no retry bem-sucedido', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ user: { id: 1, username: 'admin', role: 'admin' } }),
      });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    expect(screen.getByTestId('username')).toHaveTextContent('admin');
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/auth/check',
      expect.objectContaining({ credentials: 'include' })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/auth/refresh',
      expect.objectContaining({ method: 'POST', credentials: 'include' })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/auth/check',
      expect.objectContaining({ credentials: 'include' })
    );
  });

  it('mantém não autenticado quando 401 é seguido de falha ou exceção no refreshSession ou falha no retry', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ ok: false, status: 401 });

    const { unmount } = render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    unmount();

    fetchMock.mockReset();
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockRejectedValueOnce(new Error('Refresh network down'));

    const view2 = render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    view2.unmount();

    fetchMock.mockReset();
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: false, status: 401 });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('aborta requisição de login anterior concorrente e trata erro de rede no login', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401 }).mockResolvedValueOnce({ ok: false });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    let firstSignal;
    let resolveSecond;
    fetchMock
      .mockImplementationOnce((_url, options) => new Promise((_resolve, reject) => {
        firstSignal = options.signal;
        options.signal.addEventListener('abort', () => {
          reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
        });
      }))
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolveSecond = resolve;
      }));

    let p1;
    let p2;
    await act(async () => {
      p1 = latestAuth.login('admin', 'primeira-tentativa');
      p2 = latestAuth.login('admin', 'segunda-tentativa');
    });

    expect(firstSignal.aborted).toBe(true);

    let r1;
    let r2;
    await act(async () => {
      resolveSecond({
        ok: true,
        json: async () => ({ user: { id: 1, username: 'admin', role: 'admin' } }),
      });
      [r1, r2] = await Promise.all([p1, p2]);
    });

    expect(r1).toEqual({ success: false });
    expect(r2).toEqual({ success: true });
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');

    fetchMock.mockRejectedValueOnce(new Error('Offline'));
    let netResult;
    await act(async () => {
      netResult = await latestAuth.login('admin', 'qualquer');
    });
    expect(netResult).toEqual({ success: false, error: 'Erro de conexão' });
  });

  it('aborta checkAuth silenciosamente ao desmontar o provider com requisição pendente', async () => {
    let checkSignal;
    fetchMock.mockImplementationOnce((_url, options) => new Promise((_resolve, reject) => {
      checkSignal = options.signal;
      options.signal.addEventListener('abort', () => {
        reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
      });
    }));

    const { unmount } = render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    expect(checkSignal).toBeDefined();
    expect(checkSignal.aborted).toBe(false);

    unmount();
    expect(checkSignal.aborted).toBe(true);
    await act(async () => {});
  });
});
