import React, { createRef } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import TextArea from '../../../../components/UI/TextArea.js';

describe('Componente UI - TextArea', () => {
  beforeEach(() => {
    // Mock getComputedStyle para testes de lineHeight
    window.getComputedStyle = jest.fn(() => ({
      lineHeight: '20px'
    }));
  });
  it('deve renderizar textarea com label e repassar ref (objeto e callback)', () => {
    const ref = createRef();
    render(<TextArea ref={ref} label="Obs" id="ta1" required />);
    expect(screen.getByLabelText(/Obs/)).toBeInTheDocument();
    expect(ref.current.id).toBe('ta1');

    let cbNode = null;
    render(<TextArea ref={(node) => { cbNode = node; }} label="Obs 2" id="ta2" />);
    expect(cbNode).not.toBeNull();
    expect(cbNode.id).toBe('ta2');
  });

  it('deve exibir contador de caracteres e tratar autoResize', () => {
    const onChange = jest.fn();
    render(<TextArea value="123" maxLength={10} showCount autoResize onChange={onChange} />);
    
    expect(screen.getByText('3 / 10 caracteres')).toBeInTheDocument();
    
    const textarea = screen.getByRole('textbox');
    // Mock scrollHeight para testar altura ajustada
    Object.defineProperty(textarea, 'scrollHeight', { value: 100, configurable: true });
    
    fireEvent.change(textarea, { target: { value: '1234' } });
    expect(onChange).toHaveBeenCalled();
    expect(textarea.style.height).toBe('100px');
  });

  it('deve exibir helperText e alternar para erro', () => {
    const { rerender } = render(<TextArea helperText="Ajuda TA" />);
    rerender(<TextArea helperText="Ajuda TA" error errorMessage="Erro TA" />);
    expect(screen.queryByText('Ajuda TA')).not.toBeInTheDocument();
    expect(screen.getByText('Erro TA')).toBeInTheDocument();
  });

  it('deve usar defaultValue para o contador e renderizar espaço reservado se não houver texto auxiliar', () => {
    const { container } = render(<TextArea defaultValue="teste" maxLength={10} showCount />);
    expect(screen.getByText('5 / 10 caracteres')).toBeInTheDocument();
    
    // Como o CSS Modules é mockado, navegamos pela estrutura para pegar a última div (footer)
    const footer = container.firstChild.lastChild;
    const emptySpan = footer.firstChild;
    expect(emptySpan.tagName).toBe('SPAN');
    expect(emptySpan).toBeEmptyDOMElement();
  });

  it('deve respeitar limite minRows no autoResize', () => {
    render(<TextArea autoResize minRows={3} value="" />);
    const textarea = screen.getByRole('textbox');
    
    Object.defineProperty(textarea, 'scrollHeight', { value: 30, configurable: true });
    
    fireEvent.change(textarea, { target: { value: 'a' } });
    
    // 3 rows * 20px = 60px mínimo
    expect(textarea.style.height).toBe('60px');
  });

  it('deve respeitar limite maxRows no autoResize', () => {
    render(<TextArea autoResize maxRows={5} value="" />);
    const textarea = screen.getByRole('textbox');
    
    Object.defineProperty(textarea, 'scrollHeight', { value: 200, configurable: true });
    
    fireEvent.change(textarea, { target: { value: 'conteudo muito longo' } });
    
    // 5 rows * 20px = 100px máximo
    expect(textarea.style.height).toBe('100px');
    expect(textarea.style.overflowY).toBe('auto');
  });

  it('deve limpar estilo e overflow quando autoResize for desabilitado', () => {
    const { rerender } = render(<TextArea autoResize value="teste" />);
    const textarea = screen.getByRole('textbox');

    // Primeiro com autoResize ativado
    Object.defineProperty(textarea, 'scrollHeight', { value: 100, configurable: true });
    fireEvent.change(textarea, { target: { value: 'conteudo' } });
    expect(textarea.style.height).toBe('100px');

    // Desabilita autoResize
    act(() => {
      rerender(<TextArea autoResize={false} value="conteudo" />);
    });

    expect(textarea.style.height).toBe('');
    expect(textarea.style.overflowY).toBe('');
  });

  it('deve aplicar autoResize automaticamente na montagem do componente', () => {
    const longText = 'linha1\nlinha2\nlinha3\nlinha4\nlinha5\nlinha6';
    
    // Precisamos mockar scrollHeight ANTES do componente ser montado
    Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', {
      value: 150,
      configurable: true
    });

    render(<TextArea autoResize maxRows={4} value={longText} />);
    const textarea = screen.getByRole('textbox');

    // 4 rows * 20px = 80px (limite máximo)
    expect(textarea.style.height).toBe('80px');
  });

  it('deve bloquear digitação quando blockOnLimit=true e atingir maxLength', () => {
    const onChange = jest.fn();
    render(<TextArea maxLength={5} blockOnLimit value="12345" onChange={onChange} />);
    const textarea = screen.getByRole('textbox');

    // Mock preventDefault para verificar se foi chamado
    const preventDefault = jest.spyOn(Event.prototype, 'preventDefault');

    // Tenta digitar caractere adicional
    fireEvent.keyDown(textarea, { key: 'a' });
    
    expect(preventDefault).toHaveBeenCalled();
    expect(textarea.getAttribute('maxLength')).toBeNull();
    
    preventDefault.mockRestore();
  });

  it('deve permitir teclas de edição mesmo quando bloqueado', () => {
    render(<TextArea maxLength={5} blockOnLimit value="12345" />);
    const textarea = screen.getByRole('textbox');

    const preventDefault = jest.spyOn(Event.prototype, 'preventDefault');

    // Teclas permitidas não devem ser bloqueadas
    fireEvent.keyDown(textarea, { key: 'Backspace' });
    fireEvent.keyDown(textarea, { key: 'ArrowLeft' });
    fireEvent.keyDown(textarea, { key: 'Delete' });

    expect(preventDefault).not.toHaveBeenCalled();
    
    preventDefault.mockRestore();
  });

  it('não deve bloquear digitação quando blockOnLimit=false por padrão', () => {
    render(<TextArea maxLength={5} value="12345" />);
    const textarea = screen.getByRole('textbox');

    const preventDefault = jest.spyOn(Event.prototype, 'preventDefault');

    // Por padrão continua permitindo digitar mesmo passando do limite
    fireEvent.keyDown(textarea, { key: 'a' });
    
    expect(preventDefault).not.toHaveBeenCalled();
    expect(textarea.getAttribute('maxLength')).toBe('5');
    
    preventDefault.mockRestore();
  });

  it('não deve fazer nada quando não tem maxLength definido', () => {
    render(<TextArea blockOnLimit value="teste longo sem limite" />);
    const textarea = screen.getByRole('textbox');

    const preventDefault = jest.spyOn(Event.prototype, 'preventDefault');

    fireEvent.keyDown(textarea, { key: 'a' });
    
    expect(preventDefault).not.toHaveBeenCalled();
    
    preventDefault.mockRestore();
  });

  it('deve tratar value null como controlado vazio sem avisos do React e limpar o DOM ao voltar para null', () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const onChange = jest.fn();
      const { rerender } = render(
        <TextArea label="Resumo" value={null} onChange={onChange} maxLength={50} showCount />
      );

      const textarea = screen.getByLabelText('Resumo');
      expect(textarea).toHaveValue('');
      expect(screen.getByText('0 / 50 caracteres')).toBeInTheDocument();
      expect(consoleErrorSpy).not.toHaveBeenCalled();

      rerender(
        <TextArea label="Resumo" value="Texto preenchido" onChange={onChange} maxLength={50} showCount />
      );
      expect(textarea).toHaveValue('Texto preenchido');
      expect(screen.getByText('16 / 50 caracteres')).toBeInTheDocument();
      expect(consoleErrorSpy).not.toHaveBeenCalled();

      rerender(
        <TextArea label="Resumo" value={null} onChange={onChange} maxLength={50} showCount />
      );
      expect(textarea).toHaveValue('');
      expect(screen.getByText('0 / 50 caracteres')).toBeInTheDocument();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });


  it('SVG decorativo de erro expõe par aria-hidden/focusable', () => {
    const { container } = render(<TextArea error errorMessage="Erro" label="Obs" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  });

  it('não injeta classe-lixo quando size é chave de protótipo', () => {
    const { container } = render(<TextArea size="constructor" label="Obs" />);
    expect(container.firstChild.className).not.toContain('function');
    expect(container.firstChild.className).not.toContain('[object');
    expect(container.firstChild.className).not.toContain('undefined');
  });

  describe('política de props e composição', () => {
    it('aria-describedby: só consumidor; helper + consumidor; erro + consumidor; erro sem errorMessage + helper + consumidor; nenhum; string vazia filtrada', () => {
      const { rerender } = render(<TextArea id="ta-d1" label="Obs" aria-describedby="ext" />);
      expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe('ext');

      rerender(<TextArea id="ta-d1" label="Obs" helperText="Ajuda" aria-describedby="ext" />);
      expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe('ta-d1-helper ext');

      rerender(<TextArea id="ta-d1" label="Obs" error errorMessage="Erro" aria-describedby="ext" />);
      expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe('ta-d1-error ext');

      rerender(<TextArea id="ta-d1" label="Obs" error helperText="Ajuda" aria-describedby="ext" />);
      expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe('ext');
      expect(screen.queryByText('Ajuda')).not.toBeInTheDocument();

      rerender(<TextArea id="ta-d1" label="Obs" error helperText="Ajuda" />);
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
      expect(screen.queryByText('Ajuda')).not.toBeInTheDocument();

      rerender(<TextArea id="ta-d1" label="Obs" />);
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');

      rerender(<TextArea id="ta-d1" label="Obs" aria-describedby="" />);
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
    });

    it('precedência interna: bloqueia role/aria-invalid/children/dangerouslySetInnerHTML e protege maxLength sob blockOnLimit', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const { rerender } = render(<TextArea id="ta-b1" label="Obs" error aria-invalid="false" />);
        expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');

        rerender(<TextArea id="ta-b1" label="Obs" aria-invalid="true" />);
        expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'false');

        rerender(<TextArea id="ta-b1" label="Obs" role="button" />);
        expect(screen.getByRole('textbox')).toBeInTheDocument();

        rerender(<TextArea id="ta-b1" label="Obs">FILHO</TextArea>);
        expect(screen.queryByText('FILHO')).not.toBeInTheDocument();
        expect(screen.getByRole('textbox')).toBeInTheDocument();

        rerender(<TextArea id="ta-b1" label="Obs" dangerouslySetInnerHTML={{ __html: '<b>x</b>' }} />);
        expect(screen.getByRole('textbox')).toBeInTheDocument();
        expect(screen.getByRole('textbox').querySelector('b')).toBeNull();

        rerender(<TextArea id="ta-b1" label="Obs" maxLength={10} blockOnLimit />);
        expect(screen.getByRole('textbox').getAttribute('maxLength')).toBeNull();
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });

    it('composição de onKeyDown com blockOnLimit: executa interno primeiro e chama consumidor 1x observando defaultPrevented', () => {
      const observed = [];
      const onKeyDown = jest.fn((e) => {
        observed.push(e.defaultPrevented);
      });

      const { rerender } = render(
        <TextArea label="Obs" value="123" maxLength={5} onChange={jest.fn()} onKeyDown={onKeyDown} />
      );
      const textarea = screen.getByRole('textbox');

      // Sem blockOnLimit: não previne
      fireEvent.keyDown(textarea, { key: 'a' });
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(observed).toEqual([false]);

      // Com blockOnLimit no limite (controlado): previne antes e consumidor observa defaultPrevented=true
      rerender(
        <TextArea label="Obs" value="12345" maxLength={5} blockOnLimit onChange={jest.fn()} onKeyDown={onKeyDown} />
      );
      fireEvent.keyDown(textarea, { key: 'x' });
      expect(onKeyDown).toHaveBeenCalledTimes(2);
      expect(observed).toEqual([false, true]);

      // Tecla permitida e atalho Ctrl+a no limite: não previne e chama consumidor
      fireEvent.keyDown(textarea, { key: 'Backspace' });
      fireEvent.keyDown(textarea, { key: 'a', ctrlKey: true });
      expect(onKeyDown).toHaveBeenCalledTimes(4);
      expect(observed).toEqual([false, true, false, false]);

      // Abaixo do limite: não previne
      rerender(
        <TextArea label="Obs" value="1234" maxLength={5} blockOnLimit onChange={jest.fn()} onKeyDown={onKeyDown} />
      );
      fireEvent.keyDown(textarea, { key: 'y' });
      expect(onKeyDown).toHaveBeenCalledTimes(5);
      expect(observed).toEqual([false, true, false, false, false]);

      // Não-controlado com defaultValue no limite + blockOnLimit
      const uncontrolledObserved = [];
      render(
        <TextArea
          label="Livre"
          defaultValue="12345"
          maxLength={5}
          blockOnLimit
          onKeyDown={(e) => uncontrolledObserved.push(e.defaultPrevented)}
        />
      );
      fireEvent.keyDown(screen.getByLabelText('Livre'), { key: 'z' });
      expect(uncontrolledObserved).toEqual([true]);
    });

    it('pass-through vivo: name, placeholder, readOnly, disabled, autoComplete, data-*, aria-label, tabIndex, onFocus/onBlur e id/className', () => {
      const onFocus = jest.fn();
      const onBlur = jest.fn();
      const { container } = render(
        <TextArea
          id="ta-p1"
          className="minha-classe"
          label="Comentário"
          name="comentario"
          placeholder="Escreva..."
          readOnly
          disabled
          autoComplete="off"
          data-testid="ta-vivo"
          aria-label="Comentário completo"
          tabIndex={-1}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      );

      const textarea = screen.getByTestId('ta-vivo');
      expect(textarea.tagName).toBe('TEXTAREA');
      expect(textarea).toHaveAttribute('id', 'ta-p1');
      expect(textarea).toHaveAttribute('name', 'comentario');
      expect(textarea).toHaveAttribute('placeholder', 'Escreva...');
      expect(textarea).toHaveAttribute('readOnly');
      expect(textarea).toBeDisabled();
      expect(textarea).toHaveAttribute('autocomplete', 'off');
      expect(textarea).toHaveAttribute('aria-label', 'Comentário completo');
      expect(textarea).toHaveAttribute('tabindex', '-1');
      expect(container.firstChild.className).toContain('minha-classe');

      fireEvent.focus(textarea);
      fireEvent.blur(textarea);
      expect(onFocus).toHaveBeenCalledTimes(1);
      expect(onBlur).toHaveBeenCalledTimes(1);
    });
  });
});
