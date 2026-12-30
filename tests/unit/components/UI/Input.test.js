import React, { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, jest } from '@jest/globals';

jest.mock('../../../../__mocks__/styleMock.js', () => {
  const ignoredProps = new Set(['__esModule', '$$typeof', 'then']);
  const cssModuleProxy = new Proxy(
    {},
    {
      get(target, prop) {
        if (typeof prop === 'symbol' || ignoredProps.has(prop)) {
          return undefined;
        }
        if (prop in target) {
          return target[prop];
        }
        return String(prop);
      },
    }
  );

  return {
    __esModule: true,
    default: cssModuleProxy,
  };
});

import Input from '../../../../components/UI/Input.js';

describe('Componente UI - Input', () => {
  it('deve renderizar Input com label, required, leftAddon e rightAddon', () => {
    const ref = createRef();
    render(<Input ref={ref} label="Nome" required leftAddon="L" rightAddon="R" id="inp1" />);

    expect(screen.getByLabelText(/Nome/)).toBeInTheDocument();
    expect(screen.getByText('L')).toBeInTheDocument();
    expect(screen.getByText('R')).toBeInTheDocument();
    expect(ref.current.id).toBe('inp1');
  });

  it('deve exibir helperText e escondê-lo ao mostrar errorMessage', () => {
    const { rerender } = render(<Input helperText="Ajuda" />);
    expect(screen.getByText('Ajuda')).toBeInTheDocument();

    rerender(<Input helperText="Ajuda" error errorMessage="Inválido" />);
    expect(screen.queryByText('Ajuda')).not.toBeInTheDocument();
    expect(screen.getByText('Inválido')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  });

  it('deve atualizar valor interno quando não controlado', () => {
    render(<Input id="input-livre" />);
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'novo valor' } });

    expect(input.value).toBe('novo valor');
  });

  it('deve chamar onChange quando controlado', () => {
    const onChange = jest.fn();
    render(<Input value="inicial" onChange={onChange} id="input-controlado" />);
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'alterado' } });

    expect(onChange).toHaveBeenCalled();
  });

  it('deve renderizar botão de limpar quando clearable e tiver valor', () => {
    render(<Input clearable value="texto" id="input-clearable" />);

    expect(screen.getByRole('button', { name: /limpar campo/i })).toBeInTheDocument();
  });

  it('deve limpar o campo ao clicar no botão de limpar', () => {
    const onClear = jest.fn();
    const onChange = jest.fn();
    render(<Input clearable value="texto" onClear={onClear} onChange={onChange} id="input-limpar" />);

    const botaoLimpar = screen.getByRole('button', { name: /limpar campo/i });
    fireEvent.click(botaoLimpar);

    expect(onClear).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        target: { value: '' },
        currentTarget: { value: '' },
      })
    );
  });

  it('botão de limpar é focável por teclado (tabIndex padrão) e não usa tabIndex negativo', () => {
    render(<Input clearable value="texto" id="input-clearable-tab" />);
    const botaoLimpar = screen.getByRole('button', { name: /limpar campo/i });
    expect(botaoLimpar).not.toHaveAttribute('tabindex', '-1');
    expect(botaoLimpar.tabIndex).toBe(0);
  });

  it('não renderiza botão de limpar quando o campo está desabilitado', () => {
    render(<Input clearable disabled value="texto" id="input-clearable-disabled" />);
    expect(screen.queryByRole('button', { name: /limpar campo/i })).not.toBeInTheDocument();
  });

  it('deve tratar value null como controlado vazio sem avisos do React e preservar defaultValue quando undefined', () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const onChange = jest.fn();
      const { rerender } = render(
        <Input label="Capa" value={null} onChange={onChange} clearable id="input-null" />
      );

      const input = screen.getByLabelText('Capa');
      expect(input).toHaveValue('');
      expect(screen.queryByRole('button', { name: /limpar campo/i })).not.toBeInTheDocument();
      expect(consoleErrorSpy).not.toHaveBeenCalled();

      rerender(
        <Input label="Capa" value="https://img.jpg" onChange={onChange} clearable id="input-null" />
      );
      expect(input).toHaveValue('https://img.jpg');
      expect(screen.getByRole('button', { name: /limpar campo/i })).toBeInTheDocument();
      expect(consoleErrorSpy).not.toHaveBeenCalled();

      rerender(
        <Input label="Capa" value={null} onChange={onChange} clearable id="input-null" />
      );
      expect(input).toHaveValue('');
      expect(screen.queryByRole('button', { name: /limpar campo/i })).not.toBeInTheDocument();
      expect(consoleErrorSpy).not.toHaveBeenCalled();

      render(<Input label="Livre com default" defaultValue="valor-inicial" id="input-default" />);
      expect(screen.getByLabelText('Livre com default')).toHaveValue('valor-inicial');
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('SVGs decorativos (limpar e erro) expõem par aria-hidden/focusable', () => {
    const { container } = render(
      <Input clearable value="texto" error errorMessage="Inválido" id="inp-svg" />
    );

    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBe(2);
    svgs.forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('focusable', 'false');
    });
  });

  it('não injeta classe-lixo quando size/variant são chaves de protótipo', () => {
    const { container } = render(<Input size="constructor" variant="toString" label="X" />);
    const wrapper = container.firstChild;
    const input = container.querySelector('input');
    expect(wrapper.className).not.toContain('function');
    expect(wrapper.className).not.toContain('[object');
    expect(wrapper.className).not.toContain('undefined');
    expect(wrapper.className).not.toContain('constructor');
    expect(wrapper.className).not.toContain('toString');
    expect(input.className).not.toContain('function');
    expect(input.className).not.toContain('[object');
    expect(input.className).not.toContain('undefined');
    expect(input.className).not.toContain('constructor');
    expect(input.className).not.toContain('toString');
  });

  it('contrato CSS: clearButton tem hit-area 44x44 via ::before, foco duplo, composição clearable+rightAddon e mantém 3 usos de --color-text-tertiary', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const css = fs.readFileSync(path.join(process.cwd(), 'components/UI/Input.module.css'), 'utf8');

    expect(css).toMatch(/\.clearButton::before\s*\{[^}]*width:\s*var\(--spacing-11\)/s);
    expect(css).toMatch(/\.clearButton::before\s*\{[^}]*height:\s*var\(--spacing-11\)/s);
    expect(css).toMatch(/\.clearButton:focus-visible\s*\{[^}]*outline:\s*2px\s+solid\s+var\(--color-focus-primary\)/s);
    expect(css).toMatch(/\.clearButton:focus-visible\s*\{[^}]*box-shadow:\s*var\(--color-focus-ring\)/s);

    // Composição: padding-right combinado por tamanho (sm/md/lg) + deslocamento do clear
    expect(css).toMatch(/\.sm\s+\.hasClearable\.hasRightAddon\s*\{[^}]*padding-right:\s*calc\(var\(--spacing-9\)\s*\+\s*var\(--spacing-7\)\)/s);
    expect(css).toMatch(/\.md\s+\.hasClearable\.hasRightAddon\s*\{[^}]*padding-right:\s*calc\(var\(--spacing-10\)\s*\+\s*var\(--spacing-7\)\)/s);
    expect(css).toMatch(/\.lg\s+\.hasClearable\.hasRightAddon\s*\{[^}]*padding-right:\s*calc\(var\(--spacing-12\)\s*\+\s*var\(--spacing-7\)\)/s);
    expect(css).toMatch(/\.hasClearable\.hasRightAddon\s*~\s*\.clearButton\s*\{[^}]*right:\s*calc\(var\(--spacing-2\)\s*\+\s*var\(--spacing-7\)\)/s);

    const tertiaryUses = (css.match(/--color-text-tertiary/g) || []).length;
    expect(tertiaryUses).toBe(3);
  });

  it('composição: clearable + rightAddon com valor renderiza botão limpar E addon, aplica hasClearable e hasRightAddon e o clique limpa (A11)', () => {
    const onClear = jest.fn();
    const onChange = jest.fn();
    render(<Input clearable rightAddon="R" value="texto" onClear={onClear} onChange={onChange} id="inp-composicao" />);

    const botaoLimpar = screen.getByRole('button', { name: /limpar campo/i });
    expect(botaoLimpar).toBeInTheDocument();
    expect(screen.getByText('R')).toBeInTheDocument();
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('hasClearable');
    expect(input.className).toContain('hasRightAddon');

    fireEvent.click(botaoLimpar);
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        target: { value: '' },
        currentTarget: { value: '' },
      })
    );
    // addon segue no DOM após o clique
    expect(screen.getByText('R')).toBeInTheDocument();
  });

  it('composição: clearable + rightAddon sem valor não renderiza botão, mas reserva padding combinado (ambas classes)', () => {
    render(<Input clearable rightAddon="R" value="" onChange={() => {}} id="inp-composicao-vazio" />);

    expect(screen.queryByRole('button', { name: /limpar campo/i })).not.toBeInTheDocument();
    expect(screen.getByText('R')).toBeInTheDocument();
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('hasClearable');
    expect(input.className).toContain('hasRightAddon');
  });

  it('composição: clearable + rightAddon disabled com valor não renderiza botão, addon presente e padding combinado reservado', () => {
    render(<Input clearable rightAddon="R" disabled value="texto" onChange={() => {}} id="inp-composicao-disabled" />);

    expect(screen.queryByRole('button', { name: /limpar campo/i })).not.toBeInTheDocument();
    expect(screen.getByText('R')).toBeInTheDocument();
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('hasClearable');
    expect(input.className).toContain('hasRightAddon');
  });

  it('composição (smoke): clearable + rightAddon aplica ambas classes também em sm e lg', () => {
    const { rerender } = render(<Input clearable rightAddon="R" value="x" onChange={() => {}} size="sm" id="inp-sm" />);
    let input = screen.getByRole('textbox');
    expect(input.className).toContain('hasClearable');
    expect(input.className).toContain('hasRightAddon');

    rerender(<Input clearable rightAddon="R" value="x" onChange={() => {}} size="lg" id="inp-lg" />);
    input = screen.getByRole('textbox');
    expect(input.className).toContain('hasClearable');
    expect(input.className).toContain('hasRightAddon');
  });

  it('controle positivo: clearable sozinho com valor renderiza botão limpar e aplica hasClearable sem hasRightAddon', () => {
    render(<Input clearable value="texto" onChange={() => {}} id="inp-clearable-sozinho" />);

    expect(screen.getByRole('button', { name: /limpar campo/i })).toBeInTheDocument();
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('hasClearable');
    expect(input.className).not.toContain('hasRightAddon');
  });

  it('controle positivo: rightAddon sozinho renderiza addon e aplica hasRightAddon sem hasClearable e sem botão limpar', () => {
    render(<Input rightAddon="R" value="texto" onChange={() => {}} id="inp-rightaddon-sozinho" />);

    expect(screen.getByText('R')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /limpar campo/i })).not.toBeInTheDocument();
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('hasRightAddon');
    expect(input.className).not.toContain('hasClearable');
  });

  it('não define aria-describedby quando error=true sem errorMessage (mesmo com helperText)', () => {
    render(<Input error helperText="Ajuda" id="inp-erro-sem-msg" />);

    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByText('Ajuda')).not.toBeInTheDocument();
  });

  describe('política de props e composição (c)', () => {
    it('aria-describedby: só consumidor; helper + consumidor; erro + consumidor; erro sem errorMessage + consumidor; nenhum; string vazia filtrada (A7)', () => {
      const { rerender } = render(<Input id="d1" label="L" aria-describedby="ext" />);
      expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe('ext');

      rerender(<Input id="d1" label="L" helperText="Ajuda" aria-describedby="ext" />);
      expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe('d1-helper ext');

      rerender(<Input id="d1" label="L" error errorMessage="Erro" aria-describedby="ext" />);
      expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe('d1-error ext');

      // erro sem errorMessage: interno é undefined (helper não renderizado) -> só consumidor
      rerender(<Input id="d1" label="L" error helperText="Ajuda" aria-describedby="ext" />);
      expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe('ext');

      // nenhum -> atributo ausente
      rerender(<Input id="d1" label="L" />);
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');

      // string vazia do consumidor é filtrada => ausente quando único valor (A7)
      rerender(<Input id="d1" label="L" aria-describedby="" />);
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
    });

    it('precedência interna: aria-invalid controlado por error e role/children/dangerouslySetInnerHTML bloqueados (A7)', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const { rerender } = render(<Input id="b1" label="L" error aria-invalid="false" />);
        expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');

        rerender(<Input id="b1" label="L" aria-invalid="true" />);
        expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'false');

        // role bloqueado: input mantém papel implícito de textbox
        rerender(<Input id="b1" label="L" role="button" />);
        expect(screen.getByRole('textbox')).toBeInTheDocument();

        // children e dangerouslySetInnerHTML bloqueados: não devem vazar para o DOM/gerar erro
        rerender(<Input id="b1" label="L">FILHO</Input>);
        expect(screen.queryByText('FILHO')).not.toBeInTheDocument();
        expect(screen.getByRole('textbox')).toBeInTheDocument();

        rerender(<Input id="b1" label="L" dangerouslySetInnerHTML={{ __html: '<b>x</b>' }} />);
        expect(screen.getByRole('textbox')).toBeInTheDocument();
        expect(screen.getByRole('textbox').querySelector('b')).toBeNull();
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });

    it('pass-through vivo: type/name/placeholder/maxLength/defaultValue/data-*/aria-label/tabIndex e handlers onFocus/onBlur; id/className preservados (A12)', () => {
      const onFocus = jest.fn();
      const onBlur = jest.fn();
      const { container } = render(
        <Input
          id="p1"
          className="minha"
          label="Email"
          type="email"
          name="campo"
          placeholder="Digite"
          maxLength={20}
          defaultValue="x"
          data-testid="in"
          aria-label="Busca"
          tabIndex={-1}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      );

      const input = screen.getByTestId('in');
      expect(input.tagName).toBe('INPUT');
      expect(input).toHaveAttribute('id', 'p1');
      expect(input).toHaveAttribute('type', 'email');
      expect(input).toHaveAttribute('name', 'campo');
      expect(input).toHaveAttribute('placeholder', 'Digite');
      expect(input).toHaveAttribute('maxLength', '20');
      expect(input).toHaveValue('x');
      expect(input).toHaveAttribute('aria-label', 'Busca');
      expect(input).toHaveAttribute('tabindex', '-1');

      // className no wrapper, não perdido; id no input
      expect(container.firstChild.className).toContain('minha');
      expect(input).toHaveAttribute('id', 'p1');

      fireEvent.focus(input);
      fireEvent.blur(input);
      expect(onFocus).toHaveBeenCalledTimes(1);
      expect(onBlur).toHaveBeenCalledTimes(1);
    });
  });
});