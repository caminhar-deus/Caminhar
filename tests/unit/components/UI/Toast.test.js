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

    fireEvent.click(screen.getByLabelText('Fechar notificação'));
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
});