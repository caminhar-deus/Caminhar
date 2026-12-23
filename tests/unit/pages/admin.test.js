import React from 'react';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { mockGlobalFetch, suppressConsoleError } from '../../helpers/index.js';
import '../../mocks/next-setup.js';
import { useRouter } from 'next/router';
import { notifyAdminUnauthorized } from '../../../utils/adminSession.js';

const mockReplace = jest.fn();
const mockReload = jest.fn();

jest.mock('react-easy-crop', () => {
  return function DummyCropper({ onCropComplete }) {
    return (
      <div
        data-testid="mock-cropper"
        onClick={() =>
          onCropComplete?.(
            { x: 0, y: 0, width: 100, height: 100 },
            { x: 0, y: 0, width: 1100, height: 320 }
          )
        }
      />
    );
  };
});

jest.mock('../../../components/Admin/AdminDashboard', () => {
  return function DummyAdminDashboard() {
    return <div data-testid="admin-dashboard">Painel Visão Geral</div>;
  };
});

jest.mock('../../../components/Admin/AdminPosts', () => {
  return function DummyAdminPosts() {
    return <div data-testid="admin-posts">Painel Posts</div>;
  };
});

jest.mock('../../../components/Admin/AdminMusicas', () => {
  return function DummyAdminMusicas() {
    return <div data-testid="admin-musicas">Painel Músicas</div>;
  };
});

jest.mock('../../../components/Admin/AdminVideos', () => {
  return function DummyAdminVideos() {
    return <div data-testid="admin-videos">Painel Vídeos</div>;
  };
});

jest.mock('../../../components/Admin/AdminProducts', () => {
  return function DummyAdminProducts() {
    return <div data-testid="admin-products">Painel Produtos</div>;
  };
});

jest.mock('../../../components/Admin/AdminSales', () => {
  return function DummyAdminSales() {
    return <div data-testid="admin-sales">Painel Vendas</div>;
  };
});

jest.mock('../../../components/Admin/AdminDicas', () => {
  return function DummyAdminDicas() {
    return <div data-testid="admin-dicas">Painel Dicas</div>;
  };
});

jest.mock('../../../components/Admin/Tools/IntegrityCheck', () => {
  return function DummyIntegrityCheck() {
    return <div data-testid="security-integrity">Integridade OK</div>;
  };
});

jest.mock('../../../components/Admin/Managers/BackupManager', () => {
  return function DummyBackupManager() {
    return <div data-testid="security-backup">Backup OK</div>;
  };
});

jest.mock('../../../components/Admin/Tools/RateLimitViewer', () => {
  return function DummyRateLimitViewer() {
    return <div data-testid="security-ratelimit">RateLimit OK</div>;
  };
});

jest.mock('../../../components/Admin/Managers/CacheManager', () => {
  return function DummyCacheManager() {
    return <div data-testid="security-cache">Cache OK</div>;
  };
});

jest.mock('../../../components/Admin/AdminUsers', () => {
  return function DummyAdminUsers() {
    return <div data-testid="admin-users">Painel Usuários</div>;
  };
});

jest.mock('../../../components/Admin/AdminAudit', () => {
  return function DummyAdminAudit() {
    return <div data-testid="admin-audit">Painel Auditoria</div>;
  };
});

import Admin from '../../../pages/admin.js';

const CANONICAL_TABS = [
  'Visão Geral',
  'Posts/Artigos',
  'Gestão de Músicas',
  'Gestão de Vídeos',
  'Gestão de Produtos',
  'Gestão de Vendas',
  'Gestão de Dicas',
  'Configuração de Cabeçalho',
  'Segurança',
  'Usuários',
  'Auditoria',
];

const setupAuthAndSettings = (fetchMock, user) => {
  fetchMock.mockImplementation(async (url) => {
    const urlStr = String(url);
    if (urlStr.includes('/api/auth/check')) {
      return {
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: { user } }),
      };
    }
    if (urlStr.includes('/api/settings')) {
      return {
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({
          site_title: 'O Caminhar com Deus',
          site_subtitle: 'Reflexões e ensinamentos sobre a fé, espiritualidade e a jornada cristã',
          home_image_url: '/uploads/hero.webp',
        }),
      };
    }
    if (urlStr.includes('/api/auth/logout')) {
      return { ok: true, json: async () => ({}) };
    }
    return { ok: true, headers: { get: () => 'application/json' }, json: async () => ({}) };
  });
};

describe('pages/admin.js — Navegação lateral esquerda recolhível e RBAC', () => {
  let fetchMock;
  let consoleErrorSpy;

  beforeEach(() => {
    fetchMock = mockGlobalFetch();
    consoleErrorSpy = suppressConsoleError();
    mockReplace.mockClear();
    mockReload.mockClear();
    useRouter.mockReturnValue({ replace: mockReplace, reload: mockReload });
    localStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
    fetchMock?.mockRestore();
    consoleErrorSpy?.mockRestore();
    localStorage.clear();
  });

  it('renderiza as 10 abas na ordem canônica na barra lateral esquerda para o admin e alterna recolher/expandir', async () => {
    setupAuthAndSettings(fetchMock, {
      id: 1,
      username: 'admin',
      role: 'admin',
      permissions: CANONICAL_TABS,
      permissionsLoaded: true,
    });

    render(<Admin />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Verificando permissões de acesso...');
    expect(await screen.findByRole('heading', { level: 1, name: 'Painel Administrativo' })).toBeInTheDocument();

    const sidebarNav = screen.getByRole('navigation', { name: 'Seções do painel administrativo' });
    const navButtons = within(sidebarNav).getAllByRole('button');
    expect(navButtons.map((btn) => btn.textContent.trim())).toEqual(CANONICAL_TABS);

    // Aba inicial Visão Geral selecionada com aria-current="page"
    expect(navButtons[0]).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('admin-dashboard')).toBeInTheDocument();

    // Alterna entre modo expandido e modo recolhido
    const collapseBtn = screen.getByLabelText('Recolher menu lateral');
    expect(collapseBtn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(collapseBtn);

    const expandBtn = screen.getByLabelText('Expandir menu lateral');
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false');
    // Ícones/botões continuam acessíveis pelo aria-label e title no modo recolhido
    expect(within(sidebarNav).getByRole('button', { name: 'Gestão de Músicas' })).toHaveAttribute(
      'title',
      'Gestão de Músicas'
    );
  });

  it('filtra abas por permissão (RBAC) para operador não-admin e exibe aviso quando cargo não tem permissões', async () => {
    setupAuthAndSettings(fetchMock, {
      id: 2,
      username: 'editor',
      role: 'editor',
      permissions: ['Posts/Artigos', 'Gestão de Dicas'],
      permissionsLoaded: true,
    });

    const { unmount } = render(<Admin />);
    expect(await screen.findByText('editor')).toBeInTheDocument();

    const sidebarNav = screen.getByRole('navigation', { name: 'Seções do painel administrativo' });
    const navButtons = within(sidebarNav).getAllByRole('button');
    expect(navButtons.map((btn) => btn.textContent.trim())).toEqual(['Posts/Artigos', 'Gestão de Dicas']);

    fireEvent.click(within(sidebarNav).getByRole('button', { name: 'Posts/Artigos' }));
    expect(screen.getByTestId('admin-posts')).toBeInTheDocument();
    unmount();

    // Usuário autenticado sem nenhuma permissão atribuída
    setupAuthAndSettings(fetchMock, {
      id: 3,
      username: 'visitante',
      role: 'visitante',
      permissions: [],
      permissionsLoaded: true,
    });

    render(<Admin />);
    expect(await screen.findByText('Nenhuma permissão atribuída')).toBeInTheDocument();
  });

  it('navega entre abas, fecha gaveta mobile ao selecionar aba e alterna subabas horizontais de Segurança', async () => {
    setupAuthAndSettings(fetchMock, {
      id: 1,
      username: 'admin',
      role: 'admin',
      permissions: CANONICAL_TABS,
      permissionsLoaded: true,
    });

    render(<Admin />);
    expect(await screen.findByTestId('admin-dashboard')).toBeInTheDocument();

    // Abre gaveta mobile e seleciona "Segurança" -> fecha automaticamente a gaveta
    fireEvent.click(screen.getByLabelText('Abrir menu'));
    expect(screen.getByLabelText('Fechar menu')).toBeInTheDocument();

    const sidebarNav = screen.getByRole('navigation', { name: 'Seções do painel administrativo' });
    fireEvent.click(within(sidebarNav).getByRole('button', { name: 'Segurança' }));
    expect(screen.getByLabelText('Abrir menu')).toBeInTheDocument();

    // Verifica as 4 subabas de 2º nível de Segurança e ícones decorativos ocultos a leitores de tela
    const securityTablist = screen.getByRole('tablist', { name: 'Ferramentas de segurança' });
    const securityTabs = within(securityTablist).getAllByRole('tab');
    expect(securityTabs.map((t) => t.textContent.trim())).toEqual([
      'Verificação de Integridade',
      'Backup do Sistema',
      'Rate Limiting',
      'Cache do Sistema',
    ]);
    securityTabs.forEach((tab) => {
      const iconWrapper = tab.querySelector('span[aria-hidden="true"]');
      expect(iconWrapper).not.toBeNull();
    });
    expect(screen.getByTestId('security-integrity')).toBeInTheDocument();

    fireEvent.click(within(securityTablist).getByRole('tab', { name: 'Backup do Sistema' }));
    expect(screen.getByTestId('security-backup')).toBeInTheDocument();

    fireEvent.click(within(securityTablist).getByRole('tab', { name: 'Cache do Sistema' }));
    expect(screen.getByTestId('security-cache')).toBeInTheDocument();

    // Logout redireciona para /login?next=/admin
    fireEvent.click(screen.getByRole('button', { name: 'Sair / Logout' }));
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/login?next=/admin');
    });
  });

  it('encerra a sessão e volta para o login após 1 hora de inatividade em qualquer área do painel', async () => {
    jest.useFakeTimers();
    const flushMicrotasks = async () => {
      await act(async () => {
        for (let i = 0; i < 20; i += 1) await Promise.resolve();
      });
    };

    setupAuthAndSettings(fetchMock, {
      id: 1,
      username: 'admin',
      role: 'admin',
      permissions: CANONICAL_TABS,
      permissionsLoaded: true,
    });

    const { unmount } = render(<Admin />);
    try {
      await flushMicrotasks();
      expect(screen.getByTestId('admin-dashboard')).toBeInTheDocument();

      // Alterna para outra área do painel (Posts/Artigos)
      const sidebarNav = screen.getByRole('navigation', { name: 'Seções do painel administrativo' });
      fireEvent.click(within(sidebarNav).getByRole('button', { name: 'Posts/Artigos' }));
      expect(screen.getByTestId('admin-posts')).toBeInTheDocument();

      // Simula 1 hora inteira de inatividade
      act(() => {
        jest.advanceTimersByTime(60 * 60 * 1000);
      });
      await flushMicrotasks();

      expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      expect(mockReplace).toHaveBeenCalledWith('/login?next=/admin&reason=inactivity');
    } finally {
      unmount();
    }
  });

  it('deduplica múltiplos 401 concorrentes vindos dos módulos do painel e redireciona para o login', async () => {
    setupAuthAndSettings(fetchMock, {
      id: 1,
      username: 'admin',
      role: 'admin',
      permissions: CANONICAL_TABS,
      permissionsLoaded: true,
    });

    render(<Admin />);
    expect(await screen.findByTestId('admin-dashboard')).toBeInTheDocument();

    act(() => {
      expect(notifyAdminUnauthorized('expired')).toBe(true);
      expect(notifyAdminUnauthorized('expired')).toBe(true);
    });

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/login?next=/admin&reason=expired');
    });

    const logoutCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/api/auth/logout'));
    expect(logoutCalls).toHaveLength(1);
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  it('redireciona ao login quando Configuração de Cabeçalho recebe 401 ao salvar configurações', async () => {
    fetchMock.mockImplementation(async (url, options = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/auth/check')) {
        return {
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            success: true,
            data: {
              user: {
                id: 1,
                username: 'admin',
                role: 'admin',
                permissions: CANONICAL_TABS,
                permissionsLoaded: true,
              },
            },
          }),
        };
      }
      if (urlStr.includes('/api/settings') && options.method === 'PUT') {
        return {
          ok: false,
          status: 401,
          headers: { get: () => 'application/json' },
          json: async () => ({ error: 'Unauthorized', message: 'Token inválido ou expirado' }),
        };
      }
      if (urlStr.includes('/api/settings')) {
        return {
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            site_title: 'O Caminhar com Deus',
            site_subtitle: 'Subtítulo',
          }),
        };
      }
      return { ok: true, headers: { get: () => 'application/json' }, json: async () => ({}) };
    });

    render(<Admin />);
    expect(await screen.findByTestId('admin-dashboard')).toBeInTheDocument();

    const sidebarNav = screen.getByRole('navigation', { name: 'Seções do painel administrativo' });
    fireEvent.click(within(sidebarNav).getByRole('button', { name: 'Configuração de Cabeçalho' }));

    fireEvent.click(screen.getByRole('button', { name: 'Salvar Configurações' }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/login?next=/admin&reason=expired');
    });
  });

  it('renova a sessão silenciosamente via /api/auth/refresh quando o operador está ativo após 45 min e continua no painel', async () => {
    jest.useFakeTimers();
    const flushMicrotasks = async () => {
      await act(async () => {
        for (let i = 0; i < 20; i += 1) await Promise.resolve();
      });
    };

    setupAuthAndSettings(fetchMock, {
      id: 1,
      username: 'admin',
      role: 'admin',
      permissions: CANONICAL_TABS,
      permissionsLoaded: true,
    });

    const { unmount } = render(<Admin />);
    try {
      await flushMicrotasks();
      expect(screen.getByTestId('admin-dashboard')).toBeInTheDocument();

      await act(async () => {
        jest.advanceTimersByTime(46 * 60 * 1000);
        window.dispatchEvent(new Event('pointerdown'));
      });
      await flushMicrotasks();

      expect(fetchMock).toHaveBeenCalledWith('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      expect(screen.getByTestId('admin-dashboard')).toBeInTheDocument();
      expect(mockReplace).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('encerra a sessão e redireciona ao login com reason=expired se /api/auth/refresh responder 401', async () => {
    jest.useFakeTimers();
    const flushMicrotasks = async () => {
      await act(async () => {
        for (let i = 0; i < 20; i += 1) await Promise.resolve();
      });
    };

    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/auth/check')) {
        return {
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            success: true,
            data: {
              user: {
                id: 1,
                username: 'admin',
                role: 'admin',
                permissions: CANONICAL_TABS,
                permissionsLoaded: true,
              },
            },
          }),
        };
      }
      if (urlStr.includes('/api/settings')) {
        return {
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ site_title: 'O Caminhar com Deus', site_subtitle: 'Subtítulo' }),
        };
      }
      if (urlStr.includes('/api/auth/refresh')) {
        return {
          ok: false,
          status: 401,
          headers: { get: () => 'application/json' },
          json: async () => ({ error: 'Unauthorized', message: 'Refresh token inválido ou expirado' }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    const { unmount } = render(<Admin />);
    try {
      await flushMicrotasks();
      expect(screen.getByTestId('admin-dashboard')).toBeInTheDocument();

      await act(async () => {
        jest.advanceTimersByTime(46 * 60 * 1000);
        window.dispatchEvent(new Event('pointerdown'));
      });
      await flushMicrotasks();

      expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      expect(mockReplace).toHaveBeenCalledWith('/login?next=/admin&reason=expired');
    } finally {
      unmount();
    }
  });

  it('bloqueia troca de aba após hibernação acima de 1 hora e retorna ao login por inatividade', async () => {
    jest.useFakeTimers();
    const flushMicrotasks = async () => {
      await act(async () => {
        for (let i = 0; i < 20; i += 1) await Promise.resolve();
      });
    };

    setupAuthAndSettings(fetchMock, {
      id: 1,
      username: 'admin',
      role: 'admin',
      permissions: CANONICAL_TABS,
      permissionsLoaded: true,
    });

    const { unmount } = render(<Admin />);
    try {
      await flushMicrotasks();
      expect(screen.getByTestId('admin-dashboard')).toBeInTheDocument();

      const start = Date.now();
      jest.setSystemTime(start + 60 * 60 * 1000 + 5000);

      const sidebarNav = screen.getByRole('navigation', { name: 'Seções do painel administrativo' });
      fireEvent.click(within(sidebarNav).getByRole('button', { name: 'Posts/Artigos' }));
      await flushMicrotasks();

      expect(screen.queryByTestId('admin-posts')).not.toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      expect(mockReplace).toHaveBeenCalledWith('/login?next=/admin&reason=inactivity');
    } finally {
      unmount();
    }
  });

  it('B2/B7: subabas de Segurança suportam setas/Home/End com roving tabindex e erro de permissões usa heading h2', async () => {
    // 1. Falha ao carregar permissões -> alerta usa <h2> sem saltar de nível abaixo do <h1>
    setupAuthAndSettings(fetchMock, {
      id: 9,
      username: 'editor',
      role: 'editor',
      permissions: [],
      permissionsLoaded: false,
    });

    const failedView = render(<Admin />);
    const alertBox = await failedView.findByRole('alert');
    expect(within(alertBox).getByRole('heading', { level: 2, name: 'Não foi possível carregar suas permissões' })).toBeInTheDocument();
    failedView.unmount();

    // 2. Navegação por teclado nas subabas horizontais de Segurança
    setupAuthAndSettings(fetchMock, {
      id: 1,
      username: 'admin',
      role: 'admin',
      permissions: CANONICAL_TABS,
      permissionsLoaded: true,
    });

    render(<Admin />);
    await screen.findByTestId('admin-dashboard');

    const sidebarNav = screen.getByRole('navigation', { name: 'Seções do painel administrativo' });
    fireEvent.click(within(sidebarNav).getByRole('button', { name: 'Segurança' }));

    const securityTablist = screen.getByRole('tablist', { name: 'Ferramentas de segurança' });
    const tabs = within(securityTablist).getAllByRole('tab');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');

    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(screen.getByTestId('security-backup')).toBeInTheDocument();
    expect(tabs[1]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveFocus();

    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(screen.getByTestId('security-cache')).toBeInTheDocument();
    expect(tabs[3]).toHaveFocus();

    fireEvent.keyDown(tabs[3], { key: 'ArrowLeft' });
    expect(screen.getByTestId('security-ratelimit')).toBeInTheDocument();
    expect(tabs[2]).toHaveFocus();

    fireEvent.keyDown(tabs[2], { key: 'Home' });
    expect(screen.getByTestId('security-integrity')).toBeInTheDocument();
    expect(tabs[0]).toHaveFocus();
  });

  it('DS-12 / PR-05: aba Configuração de Cabeçalho mantém hierarquia h1 → h2 → h3, inputs com name e revoga objectURL no cleanup', async () => {
    const originalCreateObjectURL = global.URL.createObjectURL;
    const originalRevokeObjectURL = global.URL.revokeObjectURL;
    global.URL.createObjectURL = jest.fn(() => 'blob:admin-preview-1');
    global.URL.revokeObjectURL = jest.fn();

    try {
      setupAuthAndSettings(fetchMock, {
        id: 1,
        username: 'admin',
        role: 'admin',
        permissions: CANONICAL_TABS,
        permissionsLoaded: true,
      });

      const { unmount } = render(<Admin />);
      await screen.findByTestId('admin-dashboard');

      const sidebarNav = screen.getByRole('navigation', { name: 'Seções do painel administrativo' });
      fireEvent.click(within(sidebarNav).getByRole('button', { name: 'Configuração de Cabeçalho' }));

      expect(screen.getByLabelText('Título da Página')).toHaveAttribute('name', 'site_title');
      expect(screen.getByLabelText('Subtítulo')).toHaveAttribute('name', 'site_subtitle');

      const previewSectionHeading = screen.getByRole('heading', { level: 2, name: 'Visualização' });
      const previewTitleHeading = screen.getByRole('heading', { level: 3, name: 'O Caminhar com Deus' });
      expect(previewSectionHeading).toBeInTheDocument();
      expect(previewTitleHeading).toBeInTheDocument();
      expect(
        Boolean(previewSectionHeading.compareDocumentPosition(previewTitleHeading) & Node.DOCUMENT_POSITION_FOLLOWING)
      ).toBe(true);

      // Fluxo de seleção de imagem -> crop -> URL.createObjectURL único + revogação no cancelar/desmontar
      const fileInput = document.getElementById('banner-file-input');
      const fakeFile = new File(['abc'], 'banner.png', { type: 'image/png' });
      const originalFileReader = global.FileReader;
      global.FileReader = class {
        constructor() {
          this.listeners = [];
          this.onload = null;
          this.result = null;
        }
        addEventListener(evt, cb) {
          if (evt === 'load') this.listeners.push(cb);
        }
        readAsDataURL() {
          setTimeout(() => {
            this.result = 'data:image/png;base64,AAAA';
            const event = { target: { result: this.result } };
            this.listeners.forEach((cb) => cb(event));
            this.onload?.(event);
          }, 0);
        }
      };

      const originalCreateElement = document.createElement.bind(document);
      const originalImage = global.Image;
      global.Image = class {
        constructor() {
          this.width = 1100;
          this.height = 320;
        }
        set src(_) {
          setTimeout(() => this.onload?.(), 0);
        }
      };
      const createElementSpy = jest.spyOn(document, 'createElement').mockImplementation((tag) => {
        if (tag === 'canvas') {
          return {
            width: 0,
            height: 0,
            getContext: () => ({ drawImage: jest.fn() }),
            toBlob: (cb) => cb(new Blob(['img'], { type: 'image/webp' })),
          };
        }
        return originalCreateElement(tag);
      });

      try {
        fireEvent.change(fileInput, { target: { files: [fakeFile] } });
        const cropper = await screen.findByTestId('mock-cropper');
        fireEvent.click(cropper);
        const confirmCropBtn = await screen.findByRole('button', { name: /Recortar & Confirmar/i });
        await act(async () => {
          fireEvent.click(confirmCropBtn);
          await new Promise((r) => setTimeout(r, 30));
        });

        await waitFor(() => {
          expect(screen.getByAltText('Pré-visualização da imagem selecionada')).toHaveAttribute(
            'src',
            'blob:admin-preview-1'
          );
        });
        expect(screen.getByAltText('Pré-visualização do cabeçalho selecionado')).toHaveAttribute(
          'src',
          'blob:admin-preview-1'
        );
        expect(global.URL.createObjectURL).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
        await waitFor(() => {
          expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('blob:admin-preview-1');
        });
      } finally {
        createElementSpy.mockRestore();
        global.Image = originalImage;
        global.FileReader = originalFileReader;
        unmount();
      }
    } finally {
      global.URL.createObjectURL = originalCreateObjectURL;
      global.URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  it('SSR -> hidratação: estado inicial de verificação de permissões hidrata sem Hydration Mismatch', () => {
    fetchMock.mockImplementation(() => new Promise(() => {}));

    const ssrHtml = renderToString(<Admin />);
    expect(ssrHtml).toContain('role="status"');
    expect(ssrHtml).toContain('aria-label="Verificando permissões de acesso..."');
    expect(ssrHtml).toContain('aria-hidden="true"');

    const container = document.createElement('div');
    container.innerHTML = ssrHtml;
    document.body.appendChild(container);

    consoleErrorSpy.mockClear();
    const recoverableErrors = [];
    let root;

    try {
      act(() => {
        root = hydrateRoot(container, <Admin />, {
          onRecoverableError: (error) => recoverableErrors.push(error),
        });
      });

      expect(recoverableErrors).toEqual([]);
      expect(consoleErrorSpy).not.toHaveBeenCalled();

      const statusElements = container.querySelectorAll('[role="status"]');
      expect(statusElements).toHaveLength(1);
      expect(statusElements[0]).toHaveAttribute('aria-label', 'Verificando permissões de acesso...');

      const loadingParagraph = container.querySelector('p[aria-hidden="true"]');
      expect(loadingParagraph).toBeInTheDocument();
      expect(loadingParagraph).toHaveTextContent('Verificando permissões de acesso...');
    } finally {
      act(() => {
        root?.unmount();
      });
      container.remove();
    }
  });
});
