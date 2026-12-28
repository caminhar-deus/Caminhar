import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from '@jest/globals';
import { ErrorMessage, EmptyMessage, LoadingMessage } from '../../../../components/UI/StateMessages.js';

describe('Componente UI - StateMessages', () => {
  it('ErrorMessage renderiza mensagem e SVG decorativo com par aria-hidden/focusable', () => {
    const { container } = render(<ErrorMessage message="Algo deu errado" />);

    expect(screen.getByText('Algo deu errado')).toBeInTheDocument();

    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  });

  it('EmptyMessage renderiza mensagem sem SVG', () => {
    const { container } = render(<EmptyMessage message="Nada por aqui" />);

    expect(screen.getByText('Nada por aqui')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeNull();
  });

  it('LoadingMessage renderiza texto padrão e status acessível do Spinner', () => {
    render(<LoadingMessage />);

    expect(screen.getByText('Carregando...')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('LoadingMessage aceita texto customizado', () => {
    render(<LoadingMessage text="Buscando dados..." />);

    expect(screen.getByText('Buscando dados...')).toBeInTheDocument();
  });

  it('não renderiza nada quando a mensagem está ausente', () => {
    const { container: err } = render(<ErrorMessage />);
    const { container: empty } = render(<EmptyMessage message="" />);

    expect(err).toBeEmptyDOMElement();
    expect(empty).toBeEmptyDOMElement();
  });
});
