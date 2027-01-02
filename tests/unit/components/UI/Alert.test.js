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
    expect(title.tagName).toBe('DIV');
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

  it('titleAs permite heading explícito e faz fallback para div quando inválido ou herdado de protótipo', () => {
    const { rerender } = render(
      <Alert status="info" title="Aviso" titleAs="h4">Msg</Alert>
    );
    expect(screen.getByText('Aviso').tagName).toBe('H4');

    rerender(<Alert status="info" title="Aviso" titleAs="h1">Msg</Alert>);
    expect(screen.getByText('Aviso').tagName).toBe('DIV');

    rerender(<Alert status="info" title="Aviso" titleAs="constructor">Msg</Alert>);
    expect(screen.getByText('Aviso').tagName).toBe('DIV');

    rerender(<Alert status="info" title="Aviso" titleAs={123}>Msg</Alert>);
    expect(screen.getByText('Aviso').tagName).toBe('DIV');
  });

  it('alerta crítico restaura o foco ao acionador ao fechar (controlado e não-controlado)', () => {
    const ControlledHost = () => {
      const [open, setOpen] = React.useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>Abrir controlado</button>
          <Alert status="error" closable isOpen={open} onClose={() => setOpen(false)} title="Crítico">
            Falha
          </Alert>
        </div>
      );
    };
    const { unmount } = render(<ControlledHost />);
    const openBtn = screen.getByRole('button', { name: 'Abrir controlado' });
    openBtn.focus();
    fireEvent.click(openBtn);
    expect(screen.getByRole('alertdialog')).toHaveFocus();

    fireEvent.click(screen.getByLabelText('Fechar alerta'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(openBtn).toHaveFocus();
    unmount();

    const UncontrolledHost = () => {
      const [mounted, setMounted] = React.useState(false);
      return (
        <div>
          <button type="button" onClick={() => setMounted(true)}>Abrir livre</button>
          {mounted && <Alert status="error" closable title="Crítico">Falha</Alert>}
        </div>
      );
    };
    render(<UncontrolledHost />);
    const freeBtn = screen.getByRole('button', { name: 'Abrir livre' });
    freeBtn.focus();
    fireEvent.click(freeBtn);
    expect(screen.getByRole('alertdialog')).toHaveFocus();

    fireEvent.click(screen.getByLabelText('Fechar alerta'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(freeBtn).toHaveFocus();
  });

  it('alerta crítico não rouba foco movido para outro campo nem falha se o acionador saiu do DOM', () => {
    const Host = () => {
      const [open, setOpen] = React.useState(false);
      const [showTrigger, setShowTrigger] = React.useState(true);
      return (
        <div>
          {showTrigger && (
            <button type="button" onClick={() => setOpen(true)}>Acionador</button>
          )}
          <input aria-label="Outro campo" />
          <button type="button" onClick={() => setShowTrigger(false)}>Remover acionador</button>
          <Alert status="error" closable isOpen={open} onClose={() => setOpen(false)} title="Crítico">
            Falha
          </Alert>
        </div>
      );
    };
    const { unmount } = render(<Host />);
    const trigger = screen.getByRole('button', { name: 'Acionador' });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('alertdialog')).toHaveFocus();

    const otherInput = screen.getByLabelText('Outro campo');
    otherInput.focus();
    fireEvent.click(screen.getByLabelText('Fechar alerta'));
    expect(otherInput).toHaveFocus();

    // Reabre com acionador focado, remove o acionador do DOM e fecha sem lançar erro
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('alertdialog')).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Remover acionador' }));
    expect(screen.queryByRole('button', { name: 'Acionador' })).toBeNull();
    fireEvent.click(screen.getByLabelText('Fechar alerta'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    unmount();

    // Se foco já estava dentro do próprio alerta quando virou crítico, não guarda auto-referência circular
    const { rerender: rerenderSelf, unmount: unmountSelf } = render(
      <Alert status="info" closable title="Aviso">Texto</Alert>
    );
    screen.getByLabelText('Fechar alerta').focus();
    rerenderSelf(<Alert status="error" closable title="Crítico">Texto</Alert>);
    expect(screen.getByRole('alertdialog')).toHaveFocus();
    unmountSelf();

    // Transição de crítico -> info enquanto o foco está no alerta restaura o foco ao acionador externo
    const extBtn = document.createElement('button');
    document.body.appendChild(extBtn);
    extBtn.focus();
    const { rerender: rerenderTransition, unmount: unmountTransition } = render(
      <Alert status="error" closable isOpen={true} title="Crítico">Texto</Alert>
    );
    expect(screen.getByRole('alertdialog')).toHaveFocus();
    rerenderTransition(<Alert status="info" closable isOpen={true} title="Info">Texto</Alert>);
    expect(extBtn).toHaveFocus();
    unmountTransition();
    document.body.removeChild(extBtn);
  });

  it('onBeforeClose retornando false mantém alerta aberto sem restaurar foco; activeElement nulo é tolerado', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    const onBeforeClose = jest.fn(() => false);
    const { unmount } = render(
      <Alert status="error" closable onBeforeClose={onBeforeClose} title="Crítico">Falha</Alert>
    );
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveFocus();

    fireEvent.click(screen.getByLabelText('Fechar alerta'));
    expect(onBeforeClose).toHaveBeenCalledTimes(1);
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveFocus();
    unmount();
    document.body.removeChild(trigger);

    const activeSpy = jest.spyOn(document, 'activeElement', 'get').mockReturnValue(null);
    try {
      const { unmount: unmountNull } = render(
        <Alert status="error" closable title="Crítico">Sem foco prévio</Alert>
      );
      unmountNull();
    } finally {
      activeSpy.mockRestore();
    }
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

  it('botão de fechar usa AppIcon close com aria-hidden/focusable', () => {
    render(<Alert status="info" closable title="Aviso">Texto</Alert>);
    const closeBtn = screen.getByLabelText('Fechar alerta');
    const svg = closeBtn.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
    expect(svg.querySelector('path[d="M18 6 6 18M6 6l12 12"]')).not.toBeNull();
  });

  it('CSS do closeButton garante alvo 44px, anel de foco (:focus-visible) e tokens AA nos variants solid', () => {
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

    expect(css).toMatch(/\.solid\.info\s*\{[^}]*background-color:\s*var\(--color-primary-500\)/s);
    expect(css).toMatch(/\.solid\.success\s*\{[^}]*background-color:\s*var\(--color-success-700\)/s);
    expect(css).toMatch(/\.solid\.warning\s*\{[^}]*background-color:\s*var\(--color-warning-700\)/s);
    expect(css).toMatch(/\.solid\.error\s*\{[^}]*background-color:\s*var\(--color-error-600\)/s);

    expect(css).toMatch(/\.solid\s+\.closeButton:hover\s*\{[^}]*background-color:\s*rgb\(255 255 255 \/ var\(--alpha-ghost\)\)/s);
    expect(css).toMatch(/\.subtle\s+\.closeButton:hover\s*\{[^}]*var\(--alpha-ghost\)/s);
    expect(css).not.toMatch(/\.subtle\s+\.closeButton:hover\s*\{[^}]*background-color:\s*var\(--alpha-ghost\);/s);

    expect(css).not.toMatch(/rgba\(/);
  });
});
