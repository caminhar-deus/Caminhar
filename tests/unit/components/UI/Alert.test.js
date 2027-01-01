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

  it('deve respeitar o modo controlado: isOpen alterna a visibilidade sem estado interno', () => {
    const { rerender, container } = render(<Alert isOpen={true} title="Controlado">Msg</Alert>);
    expect(screen.getByText('Controlado')).toBeInTheDocument();
    expect(screen.getByText('Msg')).toBeInTheDocument();

    rerender(<Alert isOpen={false} title="Controlado">Msg</Alert>);
    expect(container).toBeEmptyDOMElement();

    rerender(<Alert isOpen={true} title="Controlado">Msg</Alert>);
    expect(screen.getByText('Controlado')).toBeInTheDocument();
  });

  it('fechar no modo controlado chama onClose mas mantém o alerta até o pai fechar', () => {
    const onClose = jest.fn();
    const { rerender, container } = render(
      <Alert isOpen={true} closable onClose={onClose} title="Controlado">Msg</Alert>
    );

    fireEvent.click(screen.getByLabelText('Fechar alerta'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Controlado')).toBeInTheDocument();

    rerender(<Alert isOpen={false} closable onClose={onClose} title="Controlado">Msg</Alert>);
    expect(container).toBeEmptyDOMElement();
  });

  it('alerta crítico (error + closable) usa alertdialog não modal com nome acessível, tabindex e recebe foco', () => {
    render(<Alert status="error" closable title="Crítico">Conteúdo</Alert>);

    const dialog = screen.getByRole('alertdialog', { name: 'Crítico' });
    const title = screen.getByText('Crítico');
    const description = screen.getByText('Conteúdo');
    expect(dialog).toHaveTextContent('Crítico');
    expect(dialog).toHaveTextContent('Conteúdo');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(dialog).not.toHaveAttribute('aria-live');
    expect(dialog).not.toHaveAttribute('aria-modal');
    expect(dialog).toHaveAttribute('tabindex', '0');
    expect(dialog).toHaveAttribute('aria-labelledby', title.id);
    expect(dialog).toHaveAttribute('aria-describedby', description.id);
    expect(dialog).toHaveAccessibleDescription('Conteúdo');
    expect(screen.getByLabelText('Fechar alerta')).toHaveAttribute('type', 'button');
    expect(dialog).toHaveFocus();
  });

  it('alerta crítico sem título usa aria-label fallback e mantém descrição/foco', () => {
    render(<Alert status="error" closable>Conteúdo</Alert>);

    const dialog = screen.getByRole('alertdialog', { name: 'Alerta crítico' });
    const description = screen.getByText('Conteúdo');
    expect(dialog).toHaveAttribute('aria-label', 'Alerta crítico');
    expect(dialog).not.toHaveAttribute('aria-labelledby');
    expect(dialog).toHaveAttribute('aria-describedby', description.id);
    expect(dialog).toHaveAccessibleDescription('Conteúdo');
    expect(dialog).toHaveFocus();
  });

  it('alerta crítico sem children usa nome pelo título e não associa descrição', () => {
    render(<Alert status="error" closable title="Crítico" />);

    const dialog = screen.getByRole('alertdialog', { name: 'Crítico' });
    const title = screen.getByText('Crítico');
    expect(dialog).toHaveAttribute('aria-labelledby', title.id);
    expect(dialog).not.toHaveAttribute('aria-describedby');
    expect(dialog).not.toHaveAttribute('aria-label');
    expect(dialog).toHaveFocus();
  });

  it('error sem closable e success com closable não são críticos (role alert)', () => {
    const { rerender } = render(<Alert status="error" title="Erro">Msg</Alert>);
    let alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'polite');
    expect(alert).not.toHaveAttribute('aria-modal');
    expect(alert).not.toHaveAttribute('tabindex');
    expect(alert).not.toHaveFocus();

    rerender(<Alert status="success" closable title="Sucesso">Msg</Alert>);
    alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'polite');
    expect(alert).not.toHaveAttribute('aria-modal');
    expect(alert).not.toHaveAttribute('tabindex');
    expect(alert).not.toHaveFocus();

    rerender(<Alert status="info" title="Info">Msg</Alert>);
    alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'polite');
    expect(alert).not.toHaveAttribute('aria-modal');
    expect(alert).not.toHaveAttribute('tabindex');
    expect(alert).not.toHaveFocus();
  });

  it('alerta crítico controlado invisível não renderiza nem lança', () => {
    const { container } = render(<Alert status="error" closable isOpen={false} title="Crítico">Msg</Alert>);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('onBeforeClose retornando false cancela o fechamento e não chama onClose', () => {
    const onBeforeClose = jest.fn(() => false);
    const onClose = jest.fn();
    render(<Alert closable onBeforeClose={onBeforeClose} onClose={onClose}>Aviso</Alert>);

    fireEvent.click(screen.getByLabelText('Fechar alerta'));

    expect(onBeforeClose).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('Aviso')).toBeInTheDocument();
  });

  it('onBeforeClose permitindo (true) fecha e chama onClose no modo não-controlado', () => {
    const onBeforeClose = jest.fn(() => true);
    const onClose = jest.fn();
    const { container } = render(
      <Alert closable onBeforeClose={onBeforeClose} onClose={onClose}>Aviso</Alert>
    );

    fireEvent.click(screen.getByLabelText('Fechar alerta'));

    expect(onBeforeClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(container).toBeEmptyDOMElement();
  });

  it('fechar sem onClose não lança e oculta o alerta não-controlado', () => {
    const { container } = render(<Alert closable>Aviso</Alert>);

    expect(() => {
      fireEvent.click(screen.getByLabelText('Fechar alerta'));
    }).not.toThrow();

    expect(container).toBeEmptyDOMElement();
  });

  it('CSS do closeButton garante alvo 44px e anel de foco (:focus-visible)', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const css = fs.readFileSync(path.join(process.cwd(), 'components/UI/Alert.module.css'), 'utf8');

    expect(css).toMatch(/\.closeButton\s*\{[^}]*min-width:\s*44px/s);
    expect(css).toMatch(/\.closeButton\s*\{[^}]*min-height:\s*44px/s);
    expect(css).toMatch(/\.closeButton:focus-visible\s*\{[^}]*outline:\s*2px\s+solid\s+var\(--color-focus-primary\)/s);
    expect(css).toMatch(/\.closeButton:focus-visible\s*\{[^}]*outline-offset:\s*2px/s);
    expect(css).toMatch(/\.closeButton:focus-visible\s*\{[^}]*box-shadow:\s*var\(--color-focus-ring\)/s);

    expect(css).toMatch(/\.alert:focus\s*\{[^}]*outline:\s*2px\s+solid\s+var\(--color-focus-primary\)/s);
    expect(css).toMatch(/\.alert:focus\s*\{[^}]*outline-offset:\s*2px/s);
    expect(css).toMatch(/\.alert:focus\s*\{[^}]*box-shadow:\s*var\(--color-focus-ring\)/s);

    expect(css).toMatch(/\.solid\s+\.closeButton:hover\s*\{[^}]*background-color:\s*rgb\(255 255 255 \/ var\(--alpha-ghost\)\)/s);
    expect(css).toMatch(/\.subtle\s+\.closeButton:hover\s*\{[^}]*var\(--alpha-ghost\)/s);
    expect(css).not.toMatch(/\.subtle\s+\.closeButton:hover\s*\{[^}]*background-color:\s*var\(--alpha-ghost\);/s);

    expect(css).not.toMatch(/rgba\(/);
  });
});
