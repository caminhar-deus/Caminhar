import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import '../../mocks/next-setup.js';
import { useRouter } from 'next/router';
import { mockGlobalFetch } from '../../helpers/index.js';
import {
  ADMIN_ACTIVITY_STORAGE_KEY,
  ADMIN_REFRESH_STORAGE_KEY,
} from '../../../utils/adminSession.js';
import LoginPage from '../../../pages/login.js';

describe('pages/login.js — Avisos de sessão encerrada e registro de atividade', () => {
  let fetchMock;
  const mockPush = jest.fn().mockResolvedValue(true);

  beforeEach(() => {
    fetchMock = mockGlobalFetch();
    mockPush.mockClear();
    localStorage.clear();
    useRouter.mockReturnValue({
      query: {},
      push: mockPush,
      replace: jest.fn(),
    });
  });

  afterEach(() => {
    fetchMock?.mockRestore();
    localStorage.clear();
  });

  it('não exibe aviso de sessão quando não há query param reason', () => {
    render(<LoginPage />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('exibe aviso informativo de inatividade quando reason=inactivity', () => {
    useRouter.mockReturnValue({
      query: { next: '/admin', reason: 'inactivity' },
      push: mockPush,
      replace: jest.fn(),
    });

    render(<LoginPage />);

    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent(
      'Sua sessão foi encerrada automaticamente após 1 hora de inatividade. Entre novamente para continuar.'
    );
  });

  it('exibe aviso informativo de expiração quando reason=expired', () => {
    useRouter.mockReturnValue({
      query: { next: '/admin', reason: 'expired' },
      push: mockPush,
      replace: jest.fn(),
    });

    render(<LoginPage />);

    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent(
      'Sua sessão expirou. Entre novamente para continuar.'
    );
  });

  it('grava admin_last_activity_at ao autenticar com sucesso e redireciona para ?next', async () => {
    useRouter.mockReturnValue({
      query: { next: '/admin', reason: 'inactivity' },
      push: mockPush,
      replace: jest.fn(),
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, user: { id: 1, username: 'admin', role: 'admin' } }),
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'admin' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'SenhaForte123' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/admin');
    });
    expect(localStorage.getItem(ADMIN_ACTIVITY_STORAGE_KEY)).toMatch(/^\d+$/);
    expect(localStorage.getItem(ADMIN_REFRESH_STORAGE_KEY)).toMatch(/^\d+$/);
  });

  it('não grava marcadores de atividade nem refresh quando o login falha com HTTP 401', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Unauthorized', message: 'Credenciais inválidas' }),
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'admin' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'SenhaErrada123' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Usuário ou senha incorretos. Tente de novo.');
    expect(localStorage.getItem(ADMIN_ACTIVITY_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(ADMIN_REFRESH_STORAGE_KEY)).toBeNull();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('inclui skip-link apontando para main#main-content e preserva links de resumo de erro (DS-08)', () => {
    const { container } = render(<LoginPage />);

    expect(container.querySelector('a.skip-link[href="#main-content"]')).toBeInTheDocument();
    expect(container.querySelector('main#main-content')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Entrar/i }));
    expect(screen.getByRole('link', { name: 'Informe seu nome de usuário.' })).toHaveAttribute(
      'href',
      '#login-usuario'
    );
    expect(screen.getByRole('link', { name: 'Informe sua senha.' })).toHaveAttribute(
      'href',
      '#login-senha'
    );
  });

  it('valida campos no blur, alterna visibilidade da senha e trata HTTP 429, 500, erro de rede e reason em array', async () => {
    useRouter.mockReturnValue({
      query: { reason: ['expired'] },
      push: mockPush,
      replace: jest.fn(),
    });

    render(<LoginPage />);

    // reason em array deve exibir aviso de sessão expirada
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sua sessão expirou. Entre novamente para continuar.'
    );

    // Validação individual no onBlur
    const userInput = screen.getByLabelText('Usuário');
    const passInput = screen.getByLabelText('Senha');
    fireEvent.blur(userInput);
    fireEvent.blur(passInput);
    expect(screen.getByText('Informe seu nome de usuário.')).toBeInTheDocument();
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument();

    // Alternar mostrar/ocultar senha mantendo valor e aria-pressed
    fireEvent.change(passInput, { target: { value: 'MinhaSenha123' } });
    const toggleBtn = screen.getByRole('button', { name: 'Mostrar senha' });
    fireEvent.mouseDown(toggleBtn);
    fireEvent.click(toggleBtn);
    expect(passInput).toHaveAttribute('type', 'text');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(toggleBtn);
    expect(passInput).toHaveAttribute('type', 'password');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

    // Submits com erro 429, 500 e falha de rede
    fireEvent.change(userInput, { target: { value: 'admin' } });
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
      .mockRejectedValueOnce(new Error('Network down'));

    const submitBtn = screen.getByRole('button', { name: /^Entrar$/i });

    fireEvent.click(submitBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Muitas tentativas. Aguarde um minuto e tente de novo.'
    );

    fireEvent.click(submitBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível entrar. Tente de novo em instantes.'
    );

    fireEvent.click(submitBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sem conexão. Verifique sua internet e tente de novo.'
    );
    expect(mockPush).not.toHaveBeenCalled();
  });
});
