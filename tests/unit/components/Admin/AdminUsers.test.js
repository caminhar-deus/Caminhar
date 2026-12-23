import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, jest } from '@jest/globals';
import AdminUsers from '../../../../components/Admin/AdminUsers.js';

// Mocka as abas filhas para focar apenas na navegação
jest.mock('../../../../components/Admin/AdminUsersTab', () => {
  return function MockUsersTab() { return <div data-testid="users-tab">Users Tab</div>; };
});
jest.mock('../../../../components/Admin/AdminRolesTab', () => {
  return function MockRolesTab() { return <div data-testid="roles-tab">Roles Tab</div>; };
});

describe('Componente Front-End - AdminUsers', () => {
  it('deve renderizar a aba de usuários por padrão', async () => {
    render(<AdminUsers />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Carregando...');
    expect(screen.getByRole('heading', { level: 2, name: 'Carregando...' })).toBeInTheDocument();

    await screen.findByTestId('users-tab');
    expect(screen.getByTestId('users-tab')).toBeInTheDocument();
    expect(screen.queryByTestId('roles-tab')).not.toBeInTheDocument();
  });

  it('deve alternar para a aba de cargos ao clicar no botão', async () => {
    render(<AdminUsers />);

    fireEvent.click(screen.getByText(/Gestão de Cargos/i));

    await screen.findByTestId('roles-tab');
    expect(screen.getByTestId('roles-tab')).toBeInTheDocument();
    expect(screen.queryByTestId('users-tab')).not.toBeInTheDocument();
  });

  it('deve navegar entre abas via teclado (setas, Home e End) com roving tabindex e foco', async () => {
    render(<AdminUsers />);

    const usersTab = screen.getByRole('tab', { name: /Gestão de Usuários e Admins/i });
    const rolesTab = screen.getByRole('tab', { name: /Gestão de Cargos/i });

    expect(usersTab).toHaveAttribute('tabindex', '0');
    expect(rolesTab).toHaveAttribute('tabindex', '-1');

    usersTab.focus();
    fireEvent.keyDown(usersTab, { key: 'ArrowRight' });
    await screen.findByTestId('roles-tab');
    expect(rolesTab).toHaveAttribute('tabindex', '0');
    expect(rolesTab).toHaveFocus();

    fireEvent.keyDown(rolesTab, { key: 'Home' });
    await screen.findByTestId('users-tab');
    expect(usersTab).toHaveAttribute('tabindex', '0');
    expect(usersTab).toHaveFocus();

    fireEvent.keyDown(usersTab, { key: 'End' });
    await screen.findByTestId('roles-tab');
    expect(rolesTab).toHaveFocus();

    fireEvent.keyDown(rolesTab, { key: 'ArrowLeft' });
    await screen.findByTestId('users-tab');
    expect(usersTab).toHaveFocus();
  });
});
