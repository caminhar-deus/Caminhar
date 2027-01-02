import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import Toast, { useToast } from '../../../../components/UI/Toast.js';

const HookTestComponent = () => {
  const { toasts, toast, removeToast } = useToast();
  return (
    <div>
      <button key="add-btn" onClick={() => toast.success({ title: 'Sucesso' })}>Add</button>
      <button key="del-btn" onClick={() => removeToast(toasts[0]?.id)}>Del</button>
      <Toast.Container key="toast-container">
        {toasts.map(t => (
          <Toast key={t.id} {...t} onClose={() => removeToast(t.id)} />
        ))}
      </Toast.Container>
    </div>
  );
};

describe('Componente UI - Toast', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('deve renderizar o toast e fechar automaticamente após a duração', () => {
    const onClose = jest.fn();
    render(<Toast isOpen={true} title="Notificação" description="Desc" duration={1000} onClose={onClose} />);

    expect(screen.getByText('Notificação')).toBeInTheDocument();
    expect(screen.getByText('Desc')).toBeInTheDocument();

    act(() => jest.advanceTimersByTime(1000)); // Tempo visível
    act(() => jest.advanceTimersByTime(300));  // Tempo de animação de saída

    expect(onClose).toHaveBeenCalled();
  });

  it('deve fechar ao clicar no botão de fechar', () => {
    const onClose = jest.fn();
    render(<Toast isOpen={true} title="Aviso" isClosable onClose={onClose} duration={0} />);

    const closeButton = screen.getByLabelText('Fechar notificação');
    expect(closeButton).toHaveAttribute('type', 'button');
    expect(screen.getByText('Aviso').tagName).toBe('DIV');
    const closeSvg = closeButton.querySelector('svg');
    expect(closeSvg).not.toBeNull();
    expect(closeSvg).toHaveAttribute('aria-hidden', 'true');
    expect(closeSvg).toHaveAttribute('focusable', 'false');
    fireEvent.click(closeButton);
    act(() => jest.advanceTimersByTime(300));
    expect(onClose).toHaveBeenCalled();
  });

  it('não deve fechar automaticamente quando a duração for 0 (persistente)', () => {
    const onClose = jest.fn();
    render(<Toast isOpen={true} title="Persistente" duration={0} onClose={onClose} />);

    expect(screen.getByText('Persistente')).toBeInTheDocument();

    // Avança um tempo longo (ex: 10 segundos)
    act(() => jest.advanceTimersByTime(10000));

    // Verifica que o onClose NÃO foi chamado e o Toast ainda está no documento
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('Persistente')).toBeInTheDocument();
  });

  it('hook useToast deve adicionar e remover toasts', () => {
    render(<HookTestComponent />);

    // Clica para adicionar
    fireEvent.click(screen.getByText('Add'));
    expect(screen.getByText('Sucesso')).toBeInTheDocument();

    // Clica para remover
    fireEvent.click(screen.getByText('Del'));
    expect(screen.queryByText('Sucesso')).not.toBeInTheDocument();
  });

  it.each(['info', 'warning', 'error'])(
    'hook useToast deve suportar o status %s',
    (status) => {
      const TestTypes = () => {
        const { toast, toasts } = useToast();
        return (
          <div>
            <button key={`btn-${status}`} onClick={() => toast[status]({ title: status })}>{status}</button>
            <Toast.Container key="toast-container">
              {toasts.map(t => (
                <Toast key={t.id} {...t} />
              ))}
            </Toast.Container>
          </div>
        );
      };
      render(<TestTypes />);
      fireEvent.click(screen.getByText(status));
    }
  );

  it('deve renderizar o Toast.Container com diferentes posições e className customizada', () => {
    // Teste padrão
    const { rerender } = render(
      <Toast.Container>
        <Toast key="1" isOpen title="Teste 1" />
        <Toast key="2" isOpen title="Teste 2" />
      </Toast.Container>
    );

    expect(screen.getByText('Teste 1')).toBeInTheDocument();
    expect(screen.getByText('Teste 2')).toBeInTheDocument();

    // Teste com posição customizada
    rerender(
      <Toast.Container position="bottom-left">
        <Toast key="3" isOpen title="Teste Posição" />
      </Toast.Container>
    );

    // Teste com className customizada
    rerender(
      <Toast.Container className="custom-class-name">
        <Toast key="4" isOpen title="Teste Custom" />
      </Toast.Container>
    );
  });

  it('deve usar fallback info para status herdado de protótipo sem crash nem console.error', () => {
    const nomesPrototipo = ['constructor', '__proto__'];

    nomesPrototipo.forEach((nome) => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const { container, unmount } = render(
          <Toast isOpen={true} status={nome} title="Aviso" description="Desc" duration={0} isClosable />
        );

        expect(screen.getByText('Aviso')).toBeInTheDocument();

        const infoPath = container.querySelector(
          'path[d="M12 16v-4M12 8h.01M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z"]'
        );
        expect(infoPath).not.toBeNull();

        const srOnly = container.querySelector('span');
        expect(srOnly).not.toBeNull();
        expect(srOnly.textContent).toBe(`${nome}: `);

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


  it('não injeta classe-lixo quando status/position são chaves de protótipo', () => {
    const { container } = render(
      <Toast isOpen={true} status="constructor" position="__proto__" title="Aviso" duration={0} isClosable />
    );
    const toast = container.firstChild;
    expect(toast.className).not.toContain('function');
    expect(toast.className).not.toContain('[object');
    expect(toast.className).not.toContain('undefined');
  });

  it('posição inválida e protótipo resolvem saída "exiting" sem classe-lixo (mock local do CSS)', () => {
    let ToastIso;
    try {
      jest.isolateModules(() => {
        jest.doMock('../../../../components/UI/Toast.module.css', () => ({
          __esModule: true,
          default: {
            toast: 'toast',
            info: 'info',
            'top-right': 'top-right',
            'bottom-right': 'bottom-right',
            'top-left': 'top-left',
            'bottom-left': 'bottom-left',
            'top-center': 'top-center',
            'bottom-center': 'bottom-center',
            exitRight: 'exitRight',
            exitLeft: 'exitLeft',
            exitUp: 'exitUp',
            exitDown: 'exitDown',
            exiting: 'exiting',
            closeButton: 'closeButton',
            icon: 'icon',
            content: 'content',
            title: 'title',
            description: 'description',
            srOnly: 'srOnly',
          },
        }));
        // Garante a mesma instância de React para evitar dispatcher duplicado.
        jest.doMock('react', () => React);
        ToastIso = require('../../../../components/UI/Toast.js').default;
      });

      ['bogus', 'constructor', '__proto__'].forEach((pos) => {
        const { container, unmount } = render(
          React.createElement(ToastIso, {
            isOpen: true,
            status: 'info',
            position: pos,
            title: 'T',
            duration: 0,
            isClosable: true,
          })
        );

        const closeBtn = container.querySelector('button');
        act(() => { fireEvent.click(closeBtn); });

        const toast = container.firstChild;
        expect(toast.className).toContain('exiting');
        expect(toast.className).not.toContain('function');
        expect(toast.className).not.toContain('[object');
        expect(toast.className).not.toContain('undefined');
        unmount();
      });
    } finally {
      jest.dontMock('../../../../components/UI/Toast.module.css');
      jest.dontMock('react');
    }
  });


  it('CSS do closeButton garante alvo 44px, reserva :has e anel de foco', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const css = fs.readFileSync(path.join(process.cwd(), 'components/UI/Toast.module.css'), 'utf8');

    expect(css).toMatch(/\.closeButton\s*\{[^}]*width:\s*var\(--spacing-11\)/s);
    expect(css).toMatch(/\.closeButton\s*\{[^}]*height:\s*var\(--spacing-11\)/s);
    expect(css).toMatch(/\.toast:has\(\.closeButton\)\s*\{[^}]*padding-right:\s*calc\(var\(--spacing-11\)\s*\+\s*var\(--spacing-3\)\)/s);
    expect(css).toMatch(/\.closeButton:focus-visible\s*\{[^}]*outline:\s*2px\s+solid\s+var\(--color-focus-primary\)/s);
    expect(css).toMatch(/\.closeButton:focus-visible\s*\{[^}]*box-shadow:\s*var\(--color-focus-ring\)/s);
  });
});
