import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import '../../mocks/next-setup.js';
import { useRouter } from 'next/router';
import { mockGlobalFetch, suppressConsoleError } from '../../helpers/index.js';
import EntrarPage from '../../../pages/entrar.js';

describe('Página de Acesso do Visitante (pages/entrar.js)', () => {
  let fetchMock;
  let consoleErrorSpy;
  const mockPush = jest.fn().mockResolvedValue(true);
  const mockReplace = jest.fn().mockResolvedValue(true);

  const cleanupGoogleGlobals = () => {
    delete process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (typeof window !== 'undefined') {
      delete window.google;
    }
    document.querySelectorAll('script[data-google-gsi="true"]').forEach((el) => el.remove());
  };

  const mockGsiAndLoad = async ({ initializeMock = jest.fn(), renderButtonMock = jest.fn() } = {}) => {
    const gsiScript = document.querySelector('script[data-google-gsi="true"]');
    expect(gsiScript).not.toBeNull();

    window.google = {
      accounts: {
        id: {
          initialize: initializeMock,
          renderButton: renderButtonMock,
        },
      },
    };

    await act(async () => {
      fireEvent(gsiScript, new Event('load'));
    });

    return { gsiScript, initializeMock, renderButtonMock };
  };

  beforeEach(() => {
    cleanupGoogleGlobals();
    jest.clearAllMocks();
    fetchMock = mockGlobalFetch();
    consoleErrorSpy = suppressConsoleError();
    useRouter.mockReturnValue({
      query: {},
      pathname: '/entrar',
      asPath: '/entrar',
      push: mockPush,
      replace: mockReplace,
    });
    // Default: visitante não autenticado (+ desafio nonce quando solicitado pelo GIS)
    fetchMock.mockImplementation((url) => {
      if (String(url).includes('googleNonce=1')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            authenticated: false,
            customer: null,
            googleNonce: 'mock-google-nonce-64',
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ authenticated: false, customer: null }),
      });
    });
  });

  afterEach(() => {
    cleanupGoogleGlobals();
    fetchMock?.mockRestore();
    consoleErrorSpy?.mockRestore();
  });

  it('renderiza no modo login com título contendo uma única string (compatibilidade React 19)', async () => {
    render(<EntrarPage />);

    // Verifica que não houve erro no console sobre children de <title>
    expect(consoleErrorSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('React expects the `children` prop of <title> tags to be a string')
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Acesse sua conta' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Já tenho conta', selected: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();

    const backIcon = screen.getByRole('link', { name: /Voltar ao site/i }).querySelector('svg');
    expect(backIcon?.querySelector('polyline')).toHaveAttribute('points', '15 18 9 12 15 6');
    expect(backIcon?.querySelector('circle')).toBeNull();
  });

  it('alterna para o modo criar conta ao clicar na aba correspondente', async () => {
    render(<EntrarPage />);

    const registerTab = screen.getByRole('tab', { name: 'Criar conta' });
    fireEvent.click(registerTab);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Crie sua conta' })).toBeInTheDocument();
      expect(screen.getByLabelText('Nome completo')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cadastrar e Continuar' })).toBeInTheDocument();
    });

    // Garante ausência de erros de formatação de <title>
    expect(consoleErrorSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('React expects the `children` prop of <title> tags to be a string')
    );
  });

  it('sem NEXT_PUBLIC_GOOGLE_CLIENT_ID não injeta script GSI e oculta opção do Google sem expor variável interna', async () => {
    const { container } = render(<EntrarPage />);

    await waitFor(() => {
      expect(document.querySelector('script[data-google-gsi="true"]')).toBeNull();
    });

    expect(screen.queryByRole('button', { name: /Sign in with Google/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Google/i })).not.toBeInTheDocument();
    expect(screen.queryByText('ou')).not.toBeInTheDocument();
    expect(container.textContent).not.toContain('NEXT_PUBLIC_GOOGLE_CLIENT_ID');

    const host = container.querySelector('div[aria-busy]');
    expect(host).not.toBeNull();
    expect(host.hidden).toBe(true);
  });

  it('com NEXT_PUBLIC_GOOGLE_CLIENT_ID injeta script GSI, inicializa popup, renderiza botão e autentica via POST /api/customer/auth', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'google-client-id-123.apps.googleusercontent.com';
    useRouter.mockReturnValue({
      query: { next: '/checkout/42' },
      pathname: '/entrar',
      asPath: '/entrar?next=/checkout/42',
      push: mockPush,
      replace: mockReplace,
    });

    const initializeMock = jest.fn();
    const renderButtonMock = jest.fn();

    render(<EntrarPage />);

    const { gsiScript } = await mockGsiAndLoad({ initializeMock, renderButtonMock });
    expect(gsiScript).toHaveAttribute('src', 'https://accounts.google.com/gsi/client');

    await waitFor(() => {
      expect(initializeMock).toHaveBeenCalledWith(
        expect.objectContaining({
          client_id: 'google-client-id-123.apps.googleusercontent.com',
          nonce: 'mock-google-nonce-64',
          ux_mode: 'popup',
          callback: expect.any(Function),
        })
      );
      expect(renderButtonMock).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({
          type: 'standard',
          locale: 'pt-BR',
        })
      );
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ customer: { id: 7, email: 'maria@gmail.com' } }),
    });

    const callback = initializeMock.mock.calls[0][0].callback;
    await act(async () => {
      await callback({ credential: 'fake-google-jwt' });
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/customer/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'google', credential: 'fake-google-jwt' }),
    });
    expect(mockPush).toHaveBeenCalledWith('/checkout/42');
  });

  it('exibe mensagem de erro em role="alert" quando /api/customer/auth retorna 401 no login com Google', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'google-client-id-123.apps.googleusercontent.com';

    const initializeMock = jest.fn();
    const renderButtonMock = jest.fn();

    render(<EntrarPage />);

    await mockGsiAndLoad({ initializeMock, renderButtonMock });

    await waitFor(() => expect(initializeMock).toHaveBeenCalled());

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Token Google recusado.' }),
    });

    const callback = initializeMock.mock.calls[0][0].callback;
    await act(async () => {
      await callback({ credential: 'invalid-google-jwt' });
    });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Token Google recusado.');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('exibe opção de tentar novamente quando o carregamento do script GSI falha e reinjeta ao clicar', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'google-client-id-123.apps.googleusercontent.com';

    render(<EntrarPage />);

    const firstScript = document.querySelector('script[data-google-gsi="true"]');
    expect(firstScript).not.toBeNull();

    await act(async () => {
      fireEvent(firstScript, new Event('error'));
    });

    const retryButton = await screen.findByRole('button', { name: 'Tentar novamente com Google' });
    expect(retryButton).toBeInTheDocument();
    expect(document.querySelector('script[data-google-gsi="true"]')).toBeNull();

    fireEvent.click(retryButton);

    const secondScript = document.querySelector('script[data-google-gsi="true"]');
    expect(secondScript).not.toBeNull();
    expect(secondScript).toHaveAttribute('src', 'https://accounts.google.com/gsi/client');

    const { initializeMock, renderButtonMock } = await mockGsiAndLoad();
    await waitFor(() => {
      expect(initializeMock).toHaveBeenCalled();
      expect(renderButtonMock).toHaveBeenCalled();
    });
  });

  it('permite retry sem travar em loading quando renderButton falha e window.google já está carregado', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'google-client-id-123.apps.googleusercontent.com';

    const initializeMock = jest.fn();
    const renderButtonMock = jest
      .fn()
      .mockImplementationOnce(() => {
        throw new Error('Render failed');
      })
      .mockImplementationOnce(() => {});

    render(<EntrarPage />);

    await mockGsiAndLoad({ initializeMock, renderButtonMock });

    const retryButton = await screen.findByRole('button', { name: 'Tentar novamente com Google' });
    expect(retryButton).toBeInTheDocument();

    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(initializeMock).toHaveBeenCalledTimes(2);
      expect(renderButtonMock).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByText('Carregando acesso com Google...')).not.toBeInTheDocument();
  });

  it('em viewport < 380px com window.google já em cache, mantém o container visível e ajusta width <= 280', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'google-client-id-123.apps.googleusercontent.com';
    const initializeMock = jest.fn();
    const renderButtonMock = jest.fn();
    window.google = {
      accounts: {
        id: {
          initialize: initializeMock,
          renderButton: renderButtonMock,
        },
      },
    };

    const originalInnerWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 360,
    });

    try {
      const { container } = render(<EntrarPage />);
      const host = container.querySelector('[aria-busy]');
      expect(host).not.toBeNull();
      expect(host.hidden).toBe(false);

      await waitFor(() => {
        expect(renderButtonMock).toHaveBeenCalledWith(
          expect.any(HTMLElement),
          expect.objectContaining({
            width: 264,
          })
        );
      });
    } finally {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalInnerWidth,
      });
    }
  });

  it('não exibe divisor "ou" já na renderização síncrona inicial sem NEXT_PUBLIC_GOOGLE_CLIENT_ID', () => {
    const { container } = render(<EntrarPage />);

    expect(screen.queryByText('ou')).not.toBeInTheDocument();
    const host = container.querySelector('div[aria-busy]');
    expect(host).not.toBeNull();
    expect(host.hidden).toBe(true);
  });

  it('dispara timeout de 10s ao carregar script GSI preso e permite tentar novamente', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'google-client-id-123.apps.googleusercontent.com';
    jest.useFakeTimers();

    try {
      render(<EntrarPage />);
      expect(document.querySelector('script[data-google-gsi="true"]')).not.toBeNull();

      await act(async () => {
        jest.advanceTimersByTime(10000);
        await Promise.resolve();
      });
    } finally {
      jest.useRealTimers();
    }

    const retryButton = await screen.findByRole('button', { name: 'Tentar novamente com Google' });
    expect(retryButton).toBeInTheDocument();
    expect(document.querySelector('script[data-google-gsi="true"]')).toBeNull();

    fireEvent.click(retryButton);
    await mockGsiAndLoad();
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Tentar novamente com Google' })).not.toBeInTheDocument();
    });
  });

  it('marca o container Google como inert e ignora callbacks/submits concorrentes durante envio', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'google-client-id-123.apps.googleusercontent.com';

    let resolvePost;
    const pendingPost = new Promise((resolve) => {
      resolvePost = resolve;
    });

    fetchMock.mockImplementation((url, options) => {
      if (options?.method === 'POST') {
        return pendingPost;
      }
      if (String(url).includes('googleNonce=1')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            authenticated: false,
            customer: null,
            googleNonce: 'mock-google-nonce-64',
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ authenticated: false, customer: null }),
      });
    });

    const initializeMock = jest.fn();
    const { container } = render(<EntrarPage />);
    await mockGsiAndLoad({ initializeMock, renderButtonMock: jest.fn() });
    await waitFor(() => expect(initializeMock).toHaveBeenCalled());

    const callback = initializeMock.mock.calls[0][0].callback;
    const host = container.querySelector('div[aria-busy]');

    act(() => {
      callback({ credential: 'jwt-1' });
    });

    expect(host).toHaveAttribute('aria-busy', 'true');
    expect(host.inert || host.hasAttribute('inert')).toBe(true);

    // Segunda chamada Google concorrente e submit de formulário devem ser ignorados
    act(() => {
      callback({ credential: 'jwt-2' });
    });
    const form = screen.getByRole('button', { name: 'Entrar' }).closest('form');
    fireEvent.submit(form);

    const postCallsDuringFlight = fetchMock.mock.calls.filter(
      ([, opts]) => opts?.method === 'POST'
    );
    expect(postCallsDuringFlight).toHaveLength(1);

    await act(async () => {
      resolvePost({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Token recusado.' }),
      });
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Token recusado.');
      expect(initializeMock).toHaveBeenCalledTimes(2);
    });
    expect(host).toHaveAttribute('aria-busy', 'false');
    expect(Boolean(host.inert) || host.hasAttribute('inert')).toBe(false);

    // Após erro, nova submissão volta a ser aceita
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ customer: { id: 1 } }),
    });
    await act(async () => {
      await callback({ credential: 'jwt-retry' });
    });
    const postCallsAfterReset = fetchMock.mock.calls.filter(
      ([, opts]) => opts?.method === 'POST'
    );
    expect(postCallsAfterReset).toHaveLength(2);
  });

  it('cobre login convencional, cadastro (action=register), erro 401 e falha de rede no formulário', async () => {
    render(<EntrarPage />);

    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'maria@exemplo.com' } });
    fireEvent.change(screen.getByLabelText(/^Senha/), { target: { value: 'SenhaForte@123' } });

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'E-mail ou senha incorretos.' }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');

    fetchMock.mockRejectedValueOnce(new Error('network failure'));
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sem conexão com o servidor. Tente novamente em instantes.'
    );

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ customer: { id: 12 } }),
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Criar conta' }));
    fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Maria Silva' } });
    fireEvent.change(screen.getByLabelText(/Telefone/), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar e Continuar' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/minha-conta');
    });
    const lastPostCall = fetchMock.mock.calls.filter(([, opts]) => opts?.method === 'POST').pop();
    expect(JSON.parse(lastPostCall[1].body)).toEqual({
      action: 'register',
      name: 'Maria Silva',
      email: 'maria@exemplo.com',
      phone: '11999999999',
      password: 'SenhaForte@123',
    });
  });

  it('trata callback Google sem credential, falha de rede no POST Google, load sem window.google e script pré-existente', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'google-client-id-123.apps.googleusercontent.com';

    // Script pré-existente já marcado como loaded deve ser substituído sem duplicar
    const staleScript = document.createElement('script');
    staleScript.dataset.googleGsi = 'true';
    staleScript.dataset.loaded = 'true';
    document.head.appendChild(staleScript);

    const { unmount } = render(<EntrarPage />);
    const scriptsAfterMount = document.querySelectorAll('script[data-google-gsi="true"]');
    expect(scriptsAfterMount).toHaveLength(1);
    expect(scriptsAfterMount[0]).not.toBe(staleScript);

    // Load sem window.google.accounts.id remove o script e exibe retry
    await act(async () => {
      fireEvent(scriptsAfterMount[0], new Event('load'));
    });
    const retryBtn = await screen.findByRole('button', { name: 'Tentar novamente com Google' });
    expect(document.querySelector('script[data-google-gsi="true"]')).toBeNull();

    // Script pré-existente em carregamento (loaded != 'true') é reaproveitado
    unmount();
    const pendingScript = document.createElement('script');
    pendingScript.dataset.googleGsi = 'true';
    document.head.appendChild(pendingScript);

    const initializeMock = jest.fn();
    render(<EntrarPage />);
    expect(document.querySelectorAll('script[data-google-gsi="true"]')).toHaveLength(1);
    await mockGsiAndLoad({ initializeMock, renderButtonMock: jest.fn() });
    await waitFor(() => expect(initializeMock).toHaveBeenCalled());

    const callback = initializeMock.mock.calls[0][0].callback;
    await act(async () => {
      await callback({});
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível obter a credencial do Google. Tente novamente ou use seu e-mail e senha.'
    );

    fetchMock.mockRejectedValueOnce(new Error('network error'));
    await act(async () => {
      await callback({ credential: 'valid-jwt-network-fail' });
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Erro ao comunicar com o servidor durante o login com Google.'
    );
    expect(retryBtn).not.toBeInTheDocument();
  });

  it('inclui skip-link apontando para main#main-content (DS-08)', () => {
    const { container } = render(<EntrarPage />);
    expect(container.querySelector('a.skip-link[href="#main-content"]')).toBeInTheDocument();
    expect(container.querySelector('main#main-content')).toBeInTheDocument();
  });

  it('entra em estado error com retry quando fetchGoogleNonce falha e redireciona se já autenticado (H1)', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'google-client-id-123.apps.googleusercontent.com';
    useRouter.mockReturnValue({
      query: { next: '/checkout/42' },
      pathname: '/entrar',
      asPath: '/entrar?next=/checkout/42',
      push: mockPush,
      replace: mockReplace,
    });

    // 1. Falha no fetchGoogleNonce -> exibe botão de retry; ao tentar novamente, inicializa com nonce
    fetchMock.mockImplementation((url) => {
      if (String(url).includes('googleNonce=1')) {
        return Promise.resolve({ ok: false, status: 500, json: async () => ({}) });
      }
      return Promise.resolve({ ok: true, json: async () => ({ authenticated: false, customer: null }) });
    });

    const initializeMock = jest.fn();
    const renderButtonMock = jest.fn();
    const { unmount } = render(<EntrarPage />);
    await mockGsiAndLoad({ initializeMock, renderButtonMock });

    const retryBtn = await screen.findByRole('button', { name: 'Tentar novamente com Google' });
    expect(initializeMock).not.toHaveBeenCalled();

    fetchMock.mockImplementation((url) => {
      if (String(url).includes('googleNonce=1')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ authenticated: false, customer: null, googleNonce: 'nonce-pos-retry' }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({ authenticated: false, customer: null }) });
    });

    fireEvent.click(retryBtn);
    await waitFor(() => {
      expect(initializeMock).toHaveBeenCalledWith(
        expect.objectContaining({ nonce: 'nonce-pos-retry' })
      );
    });
    unmount();

    // 2. Se fetchGoogleNonce retornar authenticated: true, redireciona sem inicializar GIS
    initializeMock.mockClear();
    fetchMock.mockImplementation((url) => {
      if (String(url).includes('googleNonce=1')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ authenticated: true, customer: { id: 9 } }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({ authenticated: false, customer: null }) });
    });

    render(<EntrarPage />);
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/checkout/42');
    });
    expect(initializeMock).not.toHaveBeenCalled();
  });

  it('B2: abas de acesso implementam roving tabindex, aria-controls, tabpanel e setas/Home/End', () => {
    render(<EntrarPage />);

    const loginTab = screen.getByRole('tab', { name: 'Já tenho conta' });
    const registerTab = screen.getByRole('tab', { name: 'Criar conta' });
    const panel = screen.getByRole('tabpanel');

    expect(loginTab).toHaveAttribute('id', 'tab-customer-login');
    expect(loginTab).toHaveAttribute('aria-controls', 'panel-customer-auth');
    expect(loginTab).toHaveAttribute('tabindex', '0');
    expect(registerTab).toHaveAttribute('id', 'tab-customer-register');
    expect(registerTab).toHaveAttribute('aria-controls', 'panel-customer-auth');
    expect(registerTab).toHaveAttribute('tabindex', '-1');
    expect(panel).toHaveAttribute('id', 'panel-customer-auth');
    expect(panel).toHaveAttribute('aria-labelledby', 'tab-customer-login');

    loginTab.focus();
    fireEvent.keyDown(loginTab, { key: 'ArrowRight' });
    expect(registerTab).toHaveAttribute('aria-selected', 'true');
    expect(registerTab).toHaveAttribute('tabindex', '0');
    expect(registerTab).toHaveFocus();
    expect(panel).toHaveAttribute('aria-labelledby', 'tab-customer-register');

    fireEvent.keyDown(registerTab, { key: 'Home' });
    expect(loginTab).toHaveAttribute('aria-selected', 'true');
    expect(loginTab).toHaveFocus();

    fireEvent.keyDown(loginTab, { key: 'End' });
    expect(registerTab).toHaveAttribute('aria-selected', 'true');
    expect(registerTab).toHaveFocus();

    fireEvent.keyDown(registerTab, { key: 'ArrowLeft' });
    expect(loginTab).toHaveAttribute('aria-selected', 'true');
    expect(loginTab).toHaveFocus();
  });

  it('DS-13: inputs possuem name semântico e associam erro via aria-invalid e aria-describedby (#customer-auth-error)', async () => {
    render(<EntrarPage />);

    const emailInput = screen.getByLabelText('E-mail');
    const passwordInput = screen.getByLabelText(/^Senha/);
    expect(emailInput).toHaveAttribute('name', 'email');
    expect(passwordInput).toHaveAttribute('name', 'password');
    expect(emailInput).not.toHaveAttribute('aria-invalid');
    expect(emailInput).not.toHaveAttribute('aria-describedby');

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Credenciais inválidas.' }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveAttribute('id', 'customer-auth-error');
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput).toHaveAttribute('aria-describedby', 'customer-auth-error');
    expect(passwordInput).toHaveAttribute('aria-invalid', 'true');
    expect(passwordInput).toHaveAttribute('aria-describedby', 'customer-auth-error');

    fireEvent.click(screen.getByRole('tab', { name: 'Criar conta' }));
    expect(screen.getByLabelText('Nome completo')).toHaveAttribute('name', 'name');
    expect(screen.getByLabelText(/Telefone/)).toHaveAttribute('name', 'phone');
    expect(screen.getByLabelText('E-mail')).not.toHaveAttribute('aria-invalid');
  });

  it('redireciona visitante autenticado com ?next=/checkout/[id] para /minha-conta sem causar href-interpolation-failed', async () => {
    useRouter.mockReturnValue({
      query: { next: '/checkout/[id]' },
      pathname: '/entrar',
      asPath: '/entrar?next=/checkout/%5Bid%5D',
      push: mockPush,
      replace: mockReplace,
    });
    fetchMock.mockImplementation((url) => {
      if (String(url).includes('googleNonce=1')) {
        return Promise.resolve({ ok: true, json: async () => ({ authenticated: true, customer: { id: 9 } }) });
      }
      return Promise.resolve({ ok: true, json: async () => ({ authenticated: true, customer: { id: 9 } }) });
    });

    render(<EntrarPage />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/minha-conta');
    });
    expect(mockReplace).not.toHaveBeenCalledWith('/checkout/[id]');
  });
});
