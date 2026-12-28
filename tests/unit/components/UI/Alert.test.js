import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, jest } from '@jest/globals';
import Alert from '../../../../components/UI/Alert.js';

describe('Componente UI - Alert', () => {
  it('deve renderizar com título, conteúdo e variantes (info, success, warning, error)', () => {
    const { rerender } = render(<Alert status="success" title="Sucesso">Msg</Alert>);
    expect(screen.getByText('Sucesso')).toBeInTheDocument();
    expect(screen.getByText('Msg')).toBeInTheDocument();
    
    // Testa apenas a renderização dos outros para cobrir os ícones
    rerender(<Alert status="info">Info</Alert>);
    rerender(<Alert status="warning">Warn</Alert>);
    rerender(<Alert status="error">Err</Alert>);
  });

  it('deve renderizar ícone customizado', () => {
    render(<Alert icon={<span data-testid="custom-icon">I</span>}>Msg</Alert>);
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });

  it('deve fechar o alerta e chamar onClose', () => {
    const onClose = jest.fn();
    const { container } = render(<Alert closable onClose={onClose}>Aviso</Alert>);
    
    const closeBtn = screen.getByLabelText('Fechar alerta');
    fireEvent.click(closeBtn);
    
    expect(onClose).toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it('deve usar fallback info para status herdado de protótipo sem crash nem console.error', () => {
    const nomesPrototipo = ['constructor', '__proto__'];

    nomesPrototipo.forEach((nome) => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const { container, unmount } = render(<Alert status={nome} closable title="Titulo">Msg</Alert>);

        expect(screen.getByText('Titulo')).toBeInTheDocument();
        expect(screen.getByText('Msg')).toBeInTheDocument();

        const infoPath = container.querySelector(
          'path[d="M12 16v-4M12 8h.01M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z"]'
        );
        expect(infoPath).not.toBeNull();

        const svgs = container.querySelectorAll('svg');
        expect(svgs.length).toBe(2);
        svgs.forEach((svg) => {
          expect(svg.getAttribute('aria-hidden')).toBe('true');
          expect(svg.getAttribute('focusable')).toBe('false');
        });

        expect(spy).not.toHaveBeenCalled();
        unmount();
      } finally {
        spy.mockRestore();
      }
    });
  });

  it('deve preservar precedência do ícone customizado quando status é herdado de protótipo', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { container } = render(
        <Alert status="constructor" icon={<span data-testid="custom-icon">I</span>}>Msg</Alert>
      );

      expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
      const infoPath = container.querySelector(
        'path[d="M12 16v-4M12 8h.01M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z"]'
      );
      expect(infoPath).toBeNull();
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });


  it('não injeta classe-lixo quando status/variant são chaves de protótipo', () => {
    const { container } = render(<Alert status="constructor" variant="__proto__">Msg</Alert>);
    const alert = container.firstChild;
    expect(alert.className).not.toContain('function');
    expect(alert.className).not.toContain('[object');
    expect(alert.className).not.toContain('undefined');
  });
});
