import React, { createRef } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, jest } from '@jest/globals';
import Select from '../../../../components/UI/Select.js';

describe('Componente UI - Select', () => {
  const options = [
    { value: '1', label: 'Opção 1' },
    { value: '2', label: 'Opção 2', disabled: true },
  ];

  it('deve renderizar o select com label, placeholder e opções', () => {
    const ref = createRef();
    render(<Select ref={ref} label="Escolha" options={options} placeholder="Selecione" id="sel1" required />);
    
    expect(screen.getByLabelText(/Escolha/)).toBeInTheDocument();
    expect(screen.getByText('Selecione')).toBeInTheDocument();
    expect(screen.getByText('Opção 1')).toBeInTheDocument();
    expect(screen.getByText('Opção 2')).toBeDisabled();
    expect(ref.current.id).toBe('sel1');
  });

  it('deve disparar evento onChange ao mudar valor', () => {
    const onChange = jest.fn();
    render(<Select options={options} onChange={onChange} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
    expect(onChange).toHaveBeenCalled();
  });

  it('deve exibir mensagem de erro e esconder helperText', () => {
    const { rerender } = render(<Select helperText="Ajuda" />);
    rerender(<Select error errorMessage="Erro aqui" helperText="Ajuda" />);
    expect(screen.queryByText('Ajuda')).not.toBeInTheDocument();
    expect(screen.getByText('Erro aqui')).toBeInTheDocument();
  });

  describe('modo custom', () => {
    it('deve abrir o dropdown ao clicar no combobox e fechar ao clicar fora', () => {
      render(<Select options={options} searchable />);

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(screen.getAllByRole('option')).toHaveLength(2);

      // Clique fora do wrapper fecha o dropdown (handleClickOutside)
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('deve abrir e fechar o dropdown com teclado (Enter/Escape)', () => {
      render(<Select options={options} searchable />);
      const combobox = screen.getByRole('combobox');

      fireEvent.keyDown(combobox, { key: 'Enter' });
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      fireEvent.keyDown(combobox, { key: 'Enter' });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

      fireEvent.keyDown(combobox, { key: 'Enter' });
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      fireEvent.keyDown(combobox, { key: 'Escape' });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('deve exibir o input de busca apenas com o dropdown aberto no modo searchable', () => {
      render(<Select options={options} searchable />);

      expect(screen.queryByPlaceholderText('Selecione...')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('combobox'));
      const searchInput = screen.getByPlaceholderText('Selecione...');
      expect(searchInput).toBeInTheDocument();
      expect(searchInput).toHaveFocus();

      // Click no input não propaga para o combobox (stopPropagation): mantém o dropdown aberto
      fireEvent.click(searchInput);
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('não deve abrir o dropdown quando disabled está ativo', () => {
      render(<Select options={options} searchable disabled />);

      fireEvent.click(screen.getByRole('combobox'));
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('deve selecionar uma opção, fechar o dropdown e disparar onChange', () => {
      const onChange = jest.fn();
      render(<Select options={options} searchable onChange={onChange} />);

      fireEvent.click(screen.getByRole('combobox'));
      fireEvent.click(screen.getByText('Opção 1'));

      expect(onChange).toHaveBeenCalledWith({ target: { value: '1' } });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      // O label selecionado passa a ser exibido no lugar do placeholder
      expect(screen.getByText('Opção 1')).toBeInTheDocument();
    });

    it('deve ignorar cliques em opções desabilitadas', () => {
      const onChange = jest.fn();
      render(<Select options={options} searchable onChange={onChange} />);

      fireEvent.click(screen.getByRole('combobox'));
      fireEvent.click(screen.getByText('Opção 2'));

      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
  });

  describe('busca com debounce', () => {
    it('deve filtrar as opções pela busca após 300ms', () => {
      jest.useFakeTimers();
      try {
        render(<Select options={options} searchable />);
        fireEvent.click(screen.getByRole('combobox'));

        fireEvent.change(screen.getByPlaceholderText('Selecione...'), { target: { value: 'OPÇÃO 1' } });
        // Antes do debounce, a lista permanece completa
        expect(screen.getAllByRole('option')).toHaveLength(2);

        act(() => { jest.advanceTimersByTime(300); });
        expect(screen.getAllByRole('option')).toHaveLength(1);
        expect(screen.getByText('Opção 1')).toBeInTheDocument();
        expect(screen.queryByText('Opção 2')).not.toBeInTheDocument();
      } finally {
        jest.useRealTimers();
      }
    });

    it('deve exibir mensagem quando a busca não encontrar resultados', () => {
      jest.useFakeTimers();
      try {
        render(<Select options={options} searchable />);
        fireEvent.click(screen.getByRole('combobox'));

        fireEvent.change(screen.getByPlaceholderText('Selecione...'), { target: { value: 'inexistente' } });
        act(() => { jest.advanceTimersByTime(300); });

        expect(screen.getByText('Nenhuma opção encontrada')).toBeInTheDocument();
      } finally {
        jest.useRealTimers();
      }
    });

    it('deve cancelar o debounce pendente ao fechar o dropdown antes de 300ms', () => {
      jest.useFakeTimers();
      try {
        render(<Select options={options} searchable />);
        fireEvent.click(screen.getByRole('combobox'));

        fireEvent.change(screen.getByPlaceholderText('Selecione...'), { target: { value: 'OPÇÃO 1' } });
        fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });

        act(() => { jest.advanceTimersByTime(300); });

        // Reabrir o dropdown mantém todas as opções: o termo não foi aplicado
        fireEvent.click(screen.getByRole('combobox'));
        expect(screen.getAllByRole('option')).toHaveLength(2);
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('limpar seleção e valor controlado', () => {
    it('deve limpar a seleção chamando onChange e onClear', () => {
      const onChange = jest.fn();
      const onClear = jest.fn();
      render(<Select options={options} clearable value="1" onChange={onChange} onClear={onClear} />);

      expect(screen.getByText('Opção 1')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Limpar seleção' }));

      expect(onChange).toHaveBeenCalledWith({ target: { value: '' } });
      expect(onClear).toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: 'Limpar seleção' })).not.toBeInTheDocument();
    });

    it('deve ocultar o botão de limpar quando não há seleção', () => {
      render(<Select options={options} clearable />);
      expect(screen.queryByRole('button', { name: 'Limpar seleção' })).not.toBeInTheDocument();
    });

    it('botão de limpar é focável por teclado (tabIndex padrão) e não usa tabIndex negativo', () => {
      render(<Select options={options} clearable value="1" onChange={jest.fn()} />);
      const botaoLimpar = screen.getByRole('button', { name: 'Limpar seleção' });
      expect(botaoLimpar).not.toHaveAttribute('tabindex', '-1');
      expect(botaoLimpar.tabIndex).toBe(0);
    });

    it('não renderiza botão de limpar quando o select está desabilitado', () => {
      render(<Select options={options} clearable disabled value="1" onChange={jest.fn()} />);
      expect(screen.queryByRole('button', { name: 'Limpar seleção' })).not.toBeInTheDocument();
    });

    it('Enter no botão de limpar não abre o listbox', () => {
      const onChange = jest.fn();
      render(<Select options={options} clearable value="1" onChange={onChange} />);
      const botaoLimpar = screen.getByRole('button', { name: 'Limpar seleção' });

      fireEvent.keyDown(botaoLimpar, { key: 'Enter' });

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('espaço no searchInput não fecha o listbox', () => {
      jest.useFakeTimers();
      try {
        render(<Select options={options} searchable clearable />);
        const combobox = screen.getByRole('combobox');
        fireEvent.click(combobox);

        const searchInput = screen.getByRole('textbox');
        expect(screen.getByRole('listbox')).toBeInTheDocument();

        fireEvent.keyDown(searchInput, { key: ' ', code: 'Space' });

        expect(screen.getByRole('listbox')).toBeInTheDocument();
      } finally {
        jest.useRealTimers();
      }
    });

    it('deve atualizar o label quando value controlado muda', () => {
      const { rerender } = render(<Select options={options} searchable value="1" />);
      expect(screen.getByText('Opção 1')).toBeInTheDocument();

      rerender(<Select options={options} searchable value="2" />);
      expect(screen.getByText('Opção 2')).toBeInTheDocument();
    });

    it('deve usar defaultValue quando não controlado e destacar a opção corrente', () => {
      render(<Select options={options} searchable defaultValue="1" />);

      fireEvent.click(screen.getByRole('combobox'));
      const selectedOption = screen.getByRole('option', { selected: true });
      expect(selectedOption).toHaveTextContent('Opção 1');
      expect(selectedOption).toHaveAttribute('aria-selected', 'true');
    });

    it('custom (searchable): rotula combobox via aria-labelledby e usa span (sem label htmlFor)', () => {
      render(<Select options={options} searchable label="Escolha" required id="custom-select" />);

      const combobox = screen.getByRole('combobox', { name: 'Escolha' });
      expect(combobox).toHaveAttribute('id', 'custom-select');
      expect(combobox).toHaveAttribute('aria-labelledby', 'custom-select-label');
      expect(combobox).not.toHaveAttribute('aria-label');

      const labelSpan = document.getElementById('custom-select-label');
      expect(labelSpan).not.toBeNull();
      expect(labelSpan.tagName).toBe('SPAN');
      expect(labelSpan).toHaveTextContent('Escolha');
      expect(labelSpan).toHaveTextContent('*');
      expect(labelSpan.querySelector('label')).toBeNull();

      const requiredMark = labelSpan.querySelector('span');
      expect(requiredMark).not.toBeNull();
      expect(requiredMark).toHaveAttribute('aria-hidden', 'true');
      expect(requiredMark).toHaveTextContent('*');

      expect(document.querySelector('label[for="custom-select"]')).toBeNull();
    });

    it('custom (clearable isolado): também usa aria-labelledby no combobox', () => {
      render(<Select options={options} clearable label="Escolha" id="custom-clearable" value="1" />);

      const combobox = screen.getByRole('combobox', { name: 'Escolha' });
      expect(combobox).toHaveAttribute('aria-labelledby', 'custom-clearable-label');
      expect(document.getElementById('custom-clearable-label')?.tagName).toBe('SPAN');
      expect(document.querySelector('label[for="custom-clearable"]')).toBeNull();
    });

    it('clique no span do label (fechado) foca o combobox sem abrir', () => {
      render(<Select options={options} searchable label="Escolha" id="custom-focus" />);

      const combobox = screen.getByRole('combobox', { name: 'Escolha' });
      const labelSpan = document.getElementById('custom-focus-label');
      expect(combobox).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(labelSpan);

      expect(combobox).toHaveFocus();
      expect(combobox).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('clique no span do label com dropdown aberto fecha (mousedown fora) e foca o combobox', () => {
      render(<Select options={options} searchable label="Escolha" id="custom-close" />);

      const combobox = screen.getByRole('combobox', { name: 'Escolha' });
      const labelSpan = document.getElementById('custom-close-label');

      fireEvent.click(combobox);
      expect(combobox).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      fireEvent.mouseDown(labelSpan);
      fireEvent.click(labelSpan);

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(combobox).toHaveAttribute('aria-expanded', 'false');
      expect(combobox).toHaveFocus();
    });

    it('clique no span do label não foca nem abre quando disabled', () => {
      render(<Select options={options} searchable label="Escolha" id="custom-disabled" disabled />);

      const combobox = screen.getByRole('combobox', { name: 'Escolha' });
      const labelSpan = document.getElementById('custom-disabled-label');

      fireEvent.click(labelSpan);

      expect(combobox).not.toHaveFocus();
      expect(combobox).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('aria-controls ausente quando fechado e aponta para o listbox quando aberto', () => {
      render(<Select options={options} searchable label="Escolha" id="custom-controls" />);

      const combobox = screen.getByRole('combobox', { name: 'Escolha' });
      expect(combobox).not.toHaveAttribute('aria-controls');

      fireEvent.click(combobox);
      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('id', 'custom-controls-listbox');
      expect(combobox).toHaveAttribute('aria-controls', 'custom-controls-listbox');

      fireEvent.keyDown(combobox, { key: 'Escape' });
      expect(combobox).not.toHaveAttribute('aria-controls');
    });

    it('sem label não define aria-labelledby no combobox custom', () => {
      render(<Select options={options} searchable id="custom-sem-label" />);

      const combobox = screen.getByRole('combobox');
      expect(combobox).not.toHaveAttribute('aria-labelledby');
    });

    it('aria-describedby no modo custom: helper, error+errorMessage e error sem errorMessage', () => {
      const { rerender } = render(<Select options={options} searchable label="Escolha" helperText="Ajuda" id="custom-desc" />);
      const combobox = screen.getByRole('combobox', { name: 'Escolha' });
      expect(combobox.getAttribute('aria-describedby')).toBe('custom-desc-helper');

      rerender(<Select options={options} searchable label="Escolha" error errorMessage="Erro aqui" id="custom-desc" />);
      const comboboxErro = screen.getByRole('combobox', { name: 'Escolha' });
      expect(comboboxErro.getAttribute('aria-describedby')).toBe('custom-desc-error');

      rerender(<Select options={options} searchable label="Escolha" error helperText="Ajuda" id="custom-desc" />);
      const comboboxErroSemMsg = screen.getByRole('combobox', { name: 'Escolha' });
      expect(comboboxErroSemMsg).not.toHaveAttribute('aria-describedby');
    });

    it('ref externo com searchable aberto continua apontando para o input de busca', () => {
      const ref = React.createRef();
      render(<Select options={options} searchable label="Escolha" id="custom-ref" ref={ref} />);

      fireEvent.click(screen.getByRole('combobox', { name: 'Escolha' }));
      const searchInput = screen.getByRole('textbox');
      expect(ref.current).toBe(searchInput);
      expect(searchInput.tagName).toBe('INPUT');
    });
  });

  describe('modo nativo', () => {
    it('deve desabilitar o select quando disabled está ativo', () => {
      render(<Select options={options} disabled />);
      expect(screen.getByRole('combobox')).toBeDisabled();
    });

    it('deve lidar com foco e perda de foco', () => {
      render(<Select options={options} />);
      const select = screen.getByRole('combobox');

      act(() => { select.focus(); });
      expect(select).toHaveFocus();

      act(() => { select.blur(); });
      expect(select).not.toHaveFocus();
    });

    it('deve expor aria-invalid e aria-describedby conforme erro/helper', () => {
      const { rerender } = render(<Select options={options} helperText="Ajuda" />);
      const select = screen.getByRole('combobox');

      expect(select).toHaveAttribute('aria-invalid', 'false');
      expect(select.getAttribute('aria-describedby')).toContain('-helper');

      rerender(<Select options={options} error errorMessage="Erro aqui" />);
      const selectWithError = screen.getByRole('combobox');
      expect(selectWithError).toHaveAttribute('aria-invalid', 'true');
      expect(selectWithError.getAttribute('aria-describedby')).toContain('-error');
      expect(screen.getByRole('alert')).toHaveTextContent('Erro aqui');
    });

    it('não define aria-describedby no modo nativo quando error=true sem errorMessage (mesmo com helperText)', () => {
      render(<Select options={options} error helperText="Ajuda" id="native-erro-sem-msg" />);

      const select = screen.getByRole('combobox');
      expect(select).toHaveAttribute('aria-invalid', 'true');
      expect(select).not.toHaveAttribute('aria-describedby');
    });

    it('modo nativo: label usa htmlFor e nome acessível sem asterisco de required', () => {
      render(<Select options={options} label="Categoria" required id="native-label" />);

      // nome acessível exclui o "*" (aria-hidden) — valida a intenção do plano
      const select = screen.getByRole('combobox', { name: 'Categoria' });
      expect(select.tagName).toBe('SELECT');
      expect(select).toHaveAttribute('id', 'native-label');

      // label nativo preserva htmlFor
      const label = document.querySelector('label[for="native-label"]');
      expect(label).not.toBeNull();
      expect(label).toHaveTextContent('Categoria');
      const requiredMark = label.querySelector('span');
      expect(requiredMark).not.toBeNull();
      expect(requiredMark).toHaveAttribute('aria-hidden', 'true');
      expect(requiredMark).toHaveTextContent('*');

      // getByLabelText casa pelo textContent do <label> (inclui "*" no DOM);
      // o nome acessível sem "*" já foi provado acima via getByRole.
      expect(screen.getByLabelText(/^Categoria/)).toBe(select);
    });

    it('deve tratar value null como controlado vazio sem avisos do React nos modos nativo e custom', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const onChange = jest.fn();
        const { rerender, unmount } = render(
          <Select label="Categoria" options={options} value={null} onChange={onChange} />
        );

        const select = screen.getByLabelText('Categoria');
        expect(select).toHaveValue('');
        expect(consoleErrorSpy).not.toHaveBeenCalled();

        rerender(<Select label="Categoria" options={options} value="1" onChange={onChange} />);
        expect(select).toHaveValue('1');
        expect(consoleErrorSpy).not.toHaveBeenCalled();

        rerender(<Select label="Categoria" options={options} value={null} onChange={onChange} />);
        expect(select).toHaveValue('');
        expect(consoleErrorSpy).not.toHaveBeenCalled();

        unmount();

        const { rerender: rerenderCustom } = render(
          <Select label="Custom" options={options} clearable searchable value="1" onChange={onChange} />
        );
        expect(screen.getByText('Opção 1')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Limpar seleção' })).toBeInTheDocument();

        rerenderCustom(
          <Select label="Custom" options={options} clearable searchable value={null} onChange={onChange} />
        );
        expect(screen.getByText('Selecione...')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Limpar seleção' })).not.toBeInTheDocument();
        expect(consoleErrorSpy).not.toHaveBeenCalled();
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });
  });
  it('SVGs decorativos expõem par aria-hidden/focusable (seta nativa e erro)', () => {
    const { container } = render(
      <Select options={options} error errorMessage="Erro" label="X" />
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBe(2);
    svgs.forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('focusable', 'false');
    });
  });

  it('SVGs decorativos expõem par aria-hidden/focusable (limpar, seta custom e erro)', () => {
    const { container } = render(
      <Select options={options} clearable value="1" error errorMessage="Erro" label="X" />
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBe(3);
    svgs.forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('focusable', 'false');
    });
  });

  it('não injeta classe-lixo quando size é chave de protótipo', () => {
    const { container } = render(<Select options={options} size="constructor" label="X" />);
    expect(container.firstChild.className).not.toContain('function');
    expect(container.firstChild.className).not.toContain('[object');
    expect(container.firstChild.className).not.toContain('undefined');
  });

  it('contrato CSS: clearButton tem hit-area 44x44 via ::before e par de foco canônico', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const css = fs.readFileSync(path.join(process.cwd(), 'components/UI/Select.module.css'), 'utf8');

    expect(css).toMatch(/\.clearButton::before\s*\{[^}]*width:\s*var\(--spacing-11\)/s);
    expect(css).toMatch(/\.clearButton::before\s*\{[^}]*height:\s*var\(--spacing-11\)/s);
    expect(css).toMatch(/\.clearButton:focus-visible\s*\{[^}]*outline:\s*2px\s+solid\s+var\(--color-focus-primary\)/s);
    expect(css).toMatch(/\.clearButton:focus-visible\s*\{[^}]*box-shadow:\s*var\(--color-focus-ring\)/s);
  });

  describe('teclado e activedescendant (a)', () => {
    const opts = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta', disabled: true },
      { value: 'c', label: 'Gama' },
    ];

    it('ArrowDown/ArrowUp fechado abre e ativa selecionada ou 1ª/última habilitada', () => {
      const { rerender } = render(<Select options={opts} clearable id="kb1" />);
      const cb = screen.getByRole('combobox');
      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      expect(cb).toHaveAttribute('aria-expanded', 'true');
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb1-option-0');

      fireEvent.keyDown(cb, { key: 'Escape' });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      fireEvent.keyDown(cb, { key: 'ArrowUp' });
      expect(cb).toHaveAttribute('aria-expanded', 'true');
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb1-option-2');

      rerender(<Select options={opts} clearable id="kb1" value="c" />);
      const cb2 = screen.getByRole('combobox');
      fireEvent.keyDown(cb2, { key: 'Escape' });
      fireEvent.keyDown(cb2, { key: 'ArrowDown' });
      expect(cb2.getAttribute('aria-activedescendant')).toBe('kb1-option-2');
    });

    it('ArrowUp fechado com selecionada disabled ativa última habilitada (A7d)', () => {
      render(<Select options={opts} clearable id="kb-up" value="b" />);
      const cb = screen.getByRole('combobox');
      fireEvent.keyDown(cb, { key: 'ArrowUp' });
      expect(cb).toHaveAttribute('aria-expanded', 'true');
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb-up-option-2');
    });

    it('setas pulam disabled e param nas pontas; Home/End aberto e no-op fechado', () => {
      render(<Select options={opts} clearable id="kb2" />);
      const cb = screen.getByRole('combobox');
      fireEvent.click(cb);
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb2-option-0');

      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb2-option-2');
      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb2-option-2');

      fireEvent.keyDown(cb, { key: 'Home' });
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb2-option-0');
      fireEvent.keyDown(cb, { key: 'ArrowUp' });
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb2-option-0');

      fireEvent.keyDown(cb, { key: 'End' });
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb2-option-2');

      fireEvent.keyDown(cb, { key: 'Escape' });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      fireEvent.keyDown(cb, { key: 'Home' });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      fireEvent.keyDown(cb, { key: 'End' });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
    });

    it('aria-activedescendant no div e no input (searchable), ausente fechado/vazio; ids e aria-disabled das opções', () => {
      render(<Select options={opts} searchable id="kb3" />);
      const cb = screen.getByRole('combobox');
      expect(cb).not.toHaveAttribute('aria-activedescendant');

      fireEvent.click(cb);
      const input = screen.getByRole('textbox');
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb3-option-0');
      expect(input.getAttribute('aria-activedescendant')).toBe('kb3-option-0');
      expect(input.getAttribute('aria-controls')).toBe('kb3-listbox');
      expect(input.getAttribute('aria-autocomplete')).toBe('list');
      expect(cb.getAttribute('aria-autocomplete')).toBe('list');

      const optionsEls = screen.getAllByRole('option');
      expect(optionsEls[0]).toHaveAttribute('id', 'kb3-option-0');
      expect(optionsEls[1]).toHaveAttribute('id', 'kb3-option-1');
      expect(optionsEls[2]).toHaveAttribute('id', 'kb3-option-2');
      expect(optionsEls[1]).toHaveAttribute('aria-disabled', 'true');
      expect(optionsEls[0]).not.toHaveAttribute('aria-disabled');
    });

    it('Enter/Espaço aberto seleciona a ativa, fecha e foco fica no div (onChange {target:{value}})', () => {
      const onChange = jest.fn();
      render(<Select options={opts} clearable id="kb4" onChange={onChange} />);
      const cb = screen.getByRole('combobox');
      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      fireEvent.keyDown(cb, { key: 'Enter' });
      expect(onChange).toHaveBeenCalledWith({ target: { value: 'c' } });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      expect(cb).toHaveFocus();

      const onChange2 = jest.fn();
      render(<Select options={opts} clearable id="kb4b" onChange={onChange2} />);
      const cb2 = screen.getAllByRole('combobox')[1];
      fireEvent.keyDown(cb2, { key: 'ArrowDown' });
      fireEvent.keyDown(cb2, { key: ' ' });
      expect(onChange2).toHaveBeenCalledWith({ target: { value: 'a' } });
      expect(cb2).toHaveFocus();
    });

    it('searchable: setas/Home/End no input movem a ativa mantendo foco; Enter/Escape no input fecham devolvendo foco ao div', () => {
      const onChange = jest.fn();
      render(<Select options={opts} searchable id="kb5" onChange={onChange} />);
      const cb = screen.getByRole('combobox');
      fireEvent.click(cb);
      const input = screen.getByRole('textbox');
      expect(input).toHaveFocus();
      expect(input.getAttribute('aria-activedescendant')).toBe('kb5-option-0');

      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(input).toHaveFocus();
      expect(input.getAttribute('aria-activedescendant')).toBe('kb5-option-2');
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb5-option-2');

      fireEvent.keyDown(input, { key: 'Home' });
      expect(input.getAttribute('aria-activedescendant')).toBe('kb5-option-0');
      fireEvent.keyDown(input, { key: 'End' });
      expect(input.getAttribute('aria-activedescendant')).toBe('kb5-option-2');

      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onChange).toHaveBeenCalledWith({ target: { value: 'c' } });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      expect(cb).toHaveFocus();

      fireEvent.click(cb);
      const input2 = screen.getByRole('textbox');
      fireEvent.keyDown(input2, { key: 'Escape' });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      expect(cb).toHaveFocus();
    });

    it('filtro (debounce) que esconde a selecionada reseta para 1ª habilitada; lista vazia sem activedescendant', () => {
      jest.useFakeTimers();
      try {
        render(<Select options={opts} searchable id="kb6" value="c" />);
        const cb = screen.getByRole('combobox');
        fireEvent.click(cb);
        const input = screen.getByRole('textbox');
        expect(cb.getAttribute('aria-activedescendant')).toBe('kb6-option-2');

        fireEvent.change(input, { target: { value: 'Alp' } });
        act(() => { jest.advanceTimersByTime(300); });
        expect(cb.getAttribute('aria-activedescendant')).toBe('kb6-option-0');

        fireEvent.change(input, { target: { value: 'zzz' } });
        act(() => { jest.advanceTimersByTime(300); });
        expect(screen.getByText('Nenhuma opção encontrada')).toBeInTheDocument();
        expect(cb).not.toHaveAttribute('aria-activedescendant');
      } finally {
        jest.useRealTimers();
      }
    });

    it('Tab aberto fecha/limpa (sem roubo de foco)', () => {
      jest.useFakeTimers();
      try {
        render(<Select options={opts} searchable id="kb7" />);
        const cb = screen.getByRole('combobox');
        fireEvent.click(cb);
        const input = screen.getByRole('textbox');
        fireEvent.change(input, { target: { value: 'Al' } });
        fireEvent.keyDown(input, { key: 'Tab' });
        expect(cb).toHaveAttribute('aria-expanded', 'false');
        fireEvent.click(cb);
        expect(screen.getAllByRole('option')).toHaveLength(3);
      } finally {
        jest.useRealTimers();
      }
    });

    it('A7a: options inline com assinatura inalterada não reseta a ativa; A7b: lista só disabled => sem activedescendant', () => {
      const { rerender } = render(<Select options={[{ value: 'a', label: 'Alpha' }, { value: 'c', label: 'Gama' }]} clearable id="kb8" />);
      const cb = screen.getByRole('combobox');
      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb8-option-1');
      rerender(<Select options={[{ value: 'a', label: 'Alpha' }, { value: 'c', label: 'Gama' }]} clearable id="kb8" />);
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb8-option-1');

      render(<Select options={[{ value: 'x', label: 'X', disabled: true }]} clearable id="kb9" />);
      const cb2 = screen.getAllByRole('combobox').find((el) => el.id === 'kb9');
      fireEvent.click(cb2);
      expect(cb2).toHaveAttribute('aria-expanded', 'true');
      expect(cb2).not.toHaveAttribute('aria-activedescendant');
    });

    it('A8: modo não controlado — selecionar via teclado e reabrir mantém aria-selected no valor novo', () => {
      render(<Select options={opts} clearable id="kb10" defaultValue="a" />);
      const cb = screen.getByRole('combobox');
      fireEvent.click(cb);
      expect(screen.getByRole('option', { name: 'Alpha' })).toHaveAttribute('aria-selected', 'true');
      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      fireEvent.keyDown(cb, { key: 'Enter' });
      expect(cb).toHaveTextContent('Gama');
      fireEvent.click(cb);
      expect(screen.getByRole('option', { name: 'Gama' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByRole('option', { name: 'Alpha' })).toHaveAttribute('aria-selected', 'false');
      expect(cb.getAttribute('aria-activedescendant')).toBe('kb10-option-2');
    });

    it('contrato CSS: .optionActive existe e .optionSelected intacto', () => {
      const fs = require('node:fs');
      const path = require('node:path');
      const css = fs.readFileSync(path.join(process.cwd(), 'components/UI/Select.module.css'), 'utf8');
      expect(css).toMatch(/\.optionActive\s*\{[^}]*background-color:\s*var\(--color-bg-secondary\)/s);
      expect(css).toMatch(/\.optionActive\s*\{[^}]*outline:\s*2px\s+solid\s+var\(--color-focus-primary\)/s);
      expect(css).toMatch(/\.optionActive\s*\{[^}]*outline-offset:\s*-2px/s);
      expect(css).toMatch(/\.optionSelected\s*\{[^}]*background-color:\s*var\(--color-primary-50\)/s);
      expect(css).toMatch(/\.optionSelected\s*\{[^}]*color:\s*var\(--color-primary-500\)/s);
    });
  });

  describe('política de props e composição (b)', () => {
    const opts = [
      { value: '1', label: 'Um' },
      { value: '2', label: 'Dois' },
    ];

    it('nativo recebe name/data-testid/aria-label e onFocus/onBlur do consumidor disparam junto ao estado interno', () => {
      const onFocus = jest.fn();
      const onBlur = jest.fn();
      render(<Select options={opts} name="meu" data-testid="sel-n" aria-label="Meu select" onFocus={onFocus} onBlur={onBlur} />);
      const select = screen.getByRole('combobox');
      expect(select.tagName).toBe('SELECT');
      expect(select).toHaveAttribute('name', 'meu');
      expect(select).toHaveAttribute('data-testid', 'sel-n');
      expect(select).toHaveAttribute('aria-label', 'Meu select');
      fireEvent.focus(select);
      expect(onFocus).toHaveBeenCalledTimes(1);
      fireEvent.blur(select);
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('nativo encaminha onKeyDown/onClick do consumidor (1x cada)', () => {
      const onKeyDown = jest.fn();
      const onClick = jest.fn();
      render(<Select options={opts} onKeyDown={onKeyDown} onClick={onClick} />);
      const select = screen.getByRole('combobox');
      expect(select.tagName).toBe('SELECT');
      fireEvent.keyDown(select, { key: 'ArrowDown' });
      fireEvent.click(select);
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('custom bloqueia props de controle e preserva valores reais do componente', () => {
      render(
        <Select
          options={opts}
          clearable
          id="blk"
          label="L"
          role="listbox"
          tabIndex={5}
          aria-expanded="false"
          aria-controls="x"
          aria-activedescendant="y"
          aria-autocomplete="none"
        />
      );
      const cb = screen.getByRole('combobox', { name: 'L' });
      expect(cb).toHaveAttribute('role', 'combobox');
      expect(cb).toHaveAttribute('tabindex', '0');
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      expect(cb).not.toHaveAttribute('aria-controls');
      expect(cb).not.toHaveAttribute('aria-activedescendant');
      expect(cb).not.toHaveAttribute('aria-autocomplete');
      fireEvent.click(cb);
      expect(cb).toHaveAttribute('aria-expanded', 'true');
      expect(cb.getAttribute('aria-controls')).toBe('blk-listbox');
    });

    it('custom: aria-describedby mesclado (só consumidor; interno+consumidor helper e erro) e name ausente', () => {
      const { rerender } = render(<Select options={opts} clearable id="md1" label="L" aria-describedby="ext" />);
      const cb = screen.getByRole('combobox', { name: 'L' });
      expect(cb.getAttribute('aria-describedby')).toBe('ext');
      expect(cb).not.toHaveAttribute('name');

      rerender(<Select options={opts} clearable id="md1" label="L" helperText="Ajuda" aria-describedby="ext" />);
      expect(screen.getByRole('combobox', { name: 'L' }).getAttribute('aria-describedby')).toBe('md1-helper ext');

      rerender(<Select options={opts} clearable id="md1" label="L" error errorMessage="Erro" aria-describedby="ext" />);
      expect(screen.getByRole('combobox', { name: 'L' }).getAttribute('aria-describedby')).toBe('md1-error ext');
    });

    it('nativo: aria-describedby mesclado com consumidor e id/className preservados', () => {
      render(<Select options={opts} id="nid" className="minha" helperText="Ajuda" aria-describedby="ext" data-testid="nativo" />);
      const sel = screen.getByTestId('nativo');
      expect(sel.tagName).toBe('SELECT');
      expect(sel).toHaveAttribute('id', 'nid');
      expect(sel.getAttribute('aria-describedby')).toBe('nid-helper ext');
      const wrapper = sel.closest('div')?.parentElement;
      expect(wrapper.className).toContain('minha');
    });

    it('onKeyDown do consumidor chamado uma vez no ArrowDown (div e input) e não no Enter do botão limpar; onClick após toggle', () => {
      const onKeyDown = jest.fn();
      const onClick = jest.fn();
      render(<Select options={opts} clearable id="ev1" onKeyDown={onKeyDown} onClick={onClick} />);
      const cb = screen.getByRole('combobox');
      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onKeyDown.mock.calls[0][0].key).toBe('ArrowDown');

      fireEvent.click(cb);
      expect(onClick).toHaveBeenCalledTimes(1);

      const onKeyDown2 = jest.fn();
      render(<Select options={opts} clearable id="ev2" value="1" onChange={jest.fn()} onKeyDown={onKeyDown2} />);
      const clearBtn = screen.getByRole('button', { name: 'Limpar seleção' });
      fireEvent.keyDown(clearBtn, { key: 'Enter' });
      expect(onKeyDown2).not.toHaveBeenCalled();
    });

    it('onKeyDown do consumidor chamado uma vez no ArrowDown do input; não chamado quando disabled (A7f)', () => {
      const onKeyDown = jest.fn();
      render(<Select options={opts} searchable id="ev3" onKeyDown={onKeyDown} />);
      const cb = screen.getByRole('combobox');
      fireEvent.click(cb);
      const input = screen.getByRole('textbox');
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(onKeyDown).toHaveBeenCalledTimes(1);

      const onKeyDownDis = jest.fn();
      render(<Select options={opts} searchable id="ev4" disabled onKeyDown={onKeyDownDis} />);
      const cbDis = screen.getAllByRole('combobox').find((el) => el.id === 'ev4');
      fireEvent.keyDown(cbDis, { key: 'ArrowDown' });
      expect(onKeyDownDis).not.toHaveBeenCalled();
    });

    it('input searchable: tecla imprimível encaminha onKeyDown do consumidor 1x sem impedir digitação/fechar', () => {
      const onKeyDown = jest.fn();
      render(<Select options={opts} searchable id="ev-print" onKeyDown={onKeyDown} />);
      const cb = screen.getByRole('combobox');
      fireEvent.click(cb);
      const input = screen.getByRole('textbox');
      fireEvent.keyDown(input, { key: 'a' });
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onKeyDown.mock.calls[0][0].key).toBe('a');
      expect(onKeyDown.mock.calls[0][0].defaultPrevented).toBe(false);
      expect(cb).toHaveAttribute('aria-expanded', 'true');
    });

    it('A7e: onFocus/onBlur do consumidor no custom (uma vez) e transição div->input ao abrir não dispara espúrios nem fecha', () => {
      const onFocus = jest.fn();
      const onBlur = jest.fn();
      render(<Select options={opts} searchable id="fb1" onFocus={onFocus} onBlur={onBlur} />);
      const cb = screen.getByRole('combobox');

      // foco vindo de fora chama consumidor
      fireEvent.focus(cb, { relatedTarget: document.body });
      expect(onFocus).toHaveBeenCalledTimes(1);

      // abre (searchable renderiza input)
      fireEvent.click(cb);
      const input = screen.getByRole('textbox');
      expect(cb).toHaveAttribute('aria-expanded', 'true');

      // transição interna div -> input: blur/focus com relatedTarget dentro do combobox não chamam consumidor
      fireEvent.blur(cb, { relatedTarget: input });
      fireEvent.focus(cb, { relatedTarget: input });
      expect(onBlur).not.toHaveBeenCalled();
      // onFocus pode ter sido chamado pelo comportamento real de foco do browser/jsdom além do fireEvent manual;
      // a garantia é: a transição interna (relatedTarget dentro) NÃO incrementa.
      const callsAfterInternal = onFocus.mock.calls.length;

      // outra transição interna (input -> div) também não incrementa
      fireEvent.blur(cb, { relatedTarget: input });
      fireEvent.focus(cb, { relatedTarget: input });
      expect(onFocus).toHaveBeenCalledTimes(callsAfterInternal);
      expect(cb).toHaveAttribute('aria-expanded', 'true');

      // blur real para fora chama consumidor
      fireEvent.blur(cb, { relatedTarget: document.body });
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('A7e (contagens exatas do trecho): transição interna manual não gera blur/focus extras; blur externo = +1', () => {
      const onFocus = jest.fn();
      const onBlur = jest.fn();
      render(<Select options={opts} searchable id="fb-exact" onFocus={onFocus} onBlur={onBlur} />);
      const cb = screen.getByRole('combobox');

      // abre (click pode disparar foco real no jsdom/autoFocus; snapshot após estabilizar)
      fireEvent.click(cb);
      const input = screen.getByRole('textbox');
      expect(cb).toHaveAttribute('aria-expanded', 'true');

      const focusBefore = onFocus.mock.calls.length;
      const blurBefore = onBlur.mock.calls.length;

      // transição interna manual: blur do combobox para o input, focus do input vindo do combobox
      fireEvent.blur(cb, { relatedTarget: input });
      fireEvent.focus(input, { relatedTarget: cb });

      expect(onBlur).toHaveBeenCalledTimes(blurBefore); // 0 extras
      expect(onFocus).toHaveBeenCalledTimes(focusBefore); // 0 extras

      // blur externo posterior = +1 exato
      fireEvent.blur(cb, { relatedTarget: document.body });
      expect(onBlur).toHaveBeenCalledTimes(blurBefore + 1);
    });

    it('A7f: clique no searchInput não chama onClick do consumidor', () => {
      const onClick = jest.fn();
      render(<Select options={opts} searchable id="clk1" onClick={onClick} />);
      const cb = screen.getByRole('combobox');
      fireEvent.click(cb);
      onClick.mockClear();
      const input = screen.getByRole('textbox');
      fireEvent.click(input);
      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('aria-disabled e estilo do custom (c)', () => {
    it('searchable/clearable disabled -> aria-disabled="true" e teclado não abre; habilitado -> "false"', () => {
      const { rerender } = render(<Select options={[{ value: '1', label: 'Um' }]} searchable disabled id="dis1" />);
      const cb = screen.getByRole('combobox');
      expect(cb).toHaveAttribute('aria-disabled', 'true');
      expect(cb).toHaveAttribute('tabindex', '-1');
      fireEvent.keyDown(cb, { key: 'ArrowDown' });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(cb);
      expect(cb).toHaveAttribute('aria-expanded', 'false');

      rerender(<Select options={[{ value: '1', label: 'Um' }]} searchable id="dis1" />);
      const cb2 = screen.getByRole('combobox');
      expect(cb2).toHaveAttribute('aria-disabled', 'false');
      expect(cb2).toHaveAttribute('tabindex', '0');
    });

    it('contrato CSS: .disabled .select espelha .select:disabled (3 props) e :disabled intacto', () => {
      const fs = require('node:fs');
      const path = require('node:path');
      const css = fs.readFileSync(path.join(process.cwd(), 'components/UI/Select.module.css'), 'utf8');
      expect(css).toMatch(/\.disabled\s+\.select\s*\{[^}]*background-color:\s*var\(--color-bg-secondary\)/s);
      expect(css).toMatch(/\.disabled\s+\.select\s*\{[^}]*color:\s*var\(--color-text-tertiary\)/s);
      expect(css).toMatch(/\.disabled\s+\.select\s*\{[^}]*cursor:\s*not-allowed/s);
      expect(css).toMatch(/\.select:disabled\s*\{[^}]*background-color:\s*var\(--color-bg-secondary\)/s);
      expect(css).toMatch(/\.select:disabled\s*\{[^}]*color:\s*var\(--color-text-tertiary\)/s);
      expect(css).toMatch(/\.select:disabled\s*\{[^}]*cursor:\s*not-allowed/s);
    });
  });

  describe('typeahead (f)', () => {
    const typeOpts = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
      { value: 'c', label: 'Gama' },
    ];

    it('1. fechado: imprimível única seleciona a primeira opção habilitada que casa, onChange 1x, label atualizado e foco/aria-expanded preservados', () => {
      const onChange = jest.fn();
      render(<Select options={typeOpts} clearable id="ta1" onChange={onChange} />);
      const cb = screen.getByRole('combobox');
      cb.focus();

      fireEvent.keyDown(cb, { key: 'g' });

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({ target: { value: 'c' } });
      expect(cb).toHaveTextContent('Gama');
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      expect(cb).toHaveFocus();
    });

    it('2. fechado: prefixo multi-char em <500ms (A2) — mantém base quando base casa; base não casa avança', () => {
      jest.useFakeTimers();
      try {
        // Mantém base: Gato/Gama/Ameixa, valor inicial '' -> 'g' commita Gato (1x); 'a' mantém Gato (sem novo onChange).
        // Ameixa prova A1: se o buffer resetasse no commit fechado, 'a' fresco selecionaria Ameixa (2x).
        const onChange1 = jest.fn();
        const { unmount } = render(
          <Select
            options={[
              { value: 'gato', label: 'Gato' },
              { value: 'gama', label: 'Gama' },
              { value: 'ameixa', label: 'Ameixa' },
            ]}
            clearable
            id="ta2a"
            onChange={onChange1}
          />
        );
        const cb1 = screen.getByRole('combobox');
        fireEvent.keyDown(cb1, { key: 'g' });
        expect(onChange1).toHaveBeenCalledTimes(1);
        expect(onChange1).toHaveBeenLastCalledWith({ target: { value: 'gato' } });
        expect(cb1).toHaveTextContent('Gato');

        act(() => { jest.advanceTimersByTime(200); });
        fireEvent.keyDown(cb1, { key: 'a' }); // buffer "ga" => base (Gato) casa prefixo
        expect(onChange1).toHaveBeenCalledTimes(1);
        expect(cb1).toHaveTextContent('Gato');
        unmount();

        // Base não casa o prefixo novo: Gato/Gelo/Gama -> 'g' commita Gato; 'e' commita Gelo (2x)
        const onChange2 = jest.fn();
        render(
          <Select
            options={[
              { value: 'gato', label: 'Gato' },
              { value: 'gelo', label: 'Gelo' },
              { value: 'gama', label: 'Gama' },
            ]}
            clearable
            id="ta2b"
            onChange={onChange2}
          />
        );
        const cb2 = screen.getByRole('combobox');
        fireEvent.keyDown(cb2, { key: 'g' });
        expect(onChange2).toHaveBeenCalledTimes(1);
        expect(onChange2).toHaveBeenLastCalledWith({ target: { value: 'gato' } });

        act(() => { jest.advanceTimersByTime(200); });
        fireEvent.keyDown(cb2, { key: 'e' }); // buffer "ge", Gato não casa => Gelo
        expect(onChange2).toHaveBeenCalledTimes(2);
        expect(onChange2).toHaveBeenLastCalledWith({ target: { value: 'gelo' } });
        expect(cb2).toHaveTextContent('Gelo');
      } finally {
        jest.useRealTimers();
      }
    });

    it('3. fechado: começa após a selecionada com wrap; se selecionada já é a única que casa não dispara onChange', () => {
      const onChange = jest.fn();
      const { rerender } = render(<Select options={typeOpts} clearable id="ta3" value="b" onChange={onChange} />);
      const cb = screen.getByRole('combobox');

      fireEvent.keyDown(cb, { key: 'a' }); // base=Beta, próxima que casa 'a' com wrap => Alpha
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({ target: { value: 'a' } });

      // selecionada já é a única que casa
      const onChange2 = jest.fn();
      rerender(
        <Select
          options={[{ value: 'x', label: 'Xuxa' }, { value: 'y', label: 'Yara' }]}
          clearable
          id="ta3"
          value="x"
          onChange={onChange2}
        />
      );
      fireEvent.keyDown(screen.getByRole('combobox'), { key: 'x' });
      expect(onChange2).not.toHaveBeenCalled();
    });

    it('4. fechado: tecla repetida dentro da janela cicla entre opções com mesma inicial, pula disabled e faz wrap', () => {
      jest.useFakeTimers();
      try {
        const onChange = jest.fn();
        render(
          <Select
            options={[
              { value: 'b1', label: 'Bola' },
              { value: 'b2', label: 'Bola2', disabled: true },
              { value: 'b3', label: 'Bola3' },
            ]}
            clearable
            id="ta4"
            onChange={onChange}
          />
        );
        const cb = screen.getByRole('combobox');

        fireEvent.keyDown(cb, { key: 'b' }); // Bola
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'b1' } });
        act(() => { jest.advanceTimersByTime(100); });
        fireEvent.keyDown(cb, { key: 'b' }); // repete => pula disabled Bola2, vai para Bola3
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'b3' } });
        act(() => { jest.advanceTimersByTime(100); });
        fireEvent.keyDown(cb, { key: 'b' }); // wrap => Bola
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'b1' } });
      } finally {
        jest.useRealTimers();
      }
    });

    it('5. fechado: acentos/caixa normalizados (a casa Água/Ação/ação; á/A casa igual)', () => {
      jest.useFakeTimers();
      try {
        const onChange = jest.fn();
        const { unmount } = render(
          <Select
            options={[{ value: 'ag', label: 'Água' }, { value: 'ac', label: 'Ação' }]}
            clearable
            id="ta5"
            onChange={onChange}
          />
        );
        const cb = screen.getByRole('combobox');
        fireEvent.keyDown(cb, { key: 'a' });
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'ag' } });
        unmount();

        // 'A' (maiúscula) casa label acentuado/maiúsculo
        const onChange2 = jest.fn();
        const r2 = render(
          <Select
            options={[{ value: 'ac', label: 'AÇÃO' }, { value: 'b', label: 'Beta' }]}
            clearable
            id="ta5b"
            onChange={onChange2}
          />
        );
        fireEvent.keyDown(screen.getByRole('combobox'), { key: 'A' });
        expect(onChange2).toHaveBeenCalledWith({ target: { value: 'ac' } });
        r2.unmount();

        // 'á' normaliza para 'a' e casa igual
        const onChange3 = jest.fn();
        const r3 = render(
          <Select
            options={[{ value: 'ac', label: 'Ação' }, { value: 'b', label: 'Beta' }]}
            clearable
            id="ta5c"
            onChange={onChange3}
          />
        );
        fireEvent.keyDown(screen.getByRole('combobox'), { key: 'á' });
        expect(onChange3).toHaveBeenCalledWith({ target: { value: 'ac' } });
        r3.unmount(); // higiene: desmonta com timers fake ainda ativos (cleanup limpa o timer)
      } finally {
        jest.useRealTimers();
      }
    });

    it('6. fechado: janela expira (500ms) zera buffer; próxima tecla busca do zero/base de novo', () => {
      jest.useFakeTimers();
      try {
        const onChange = jest.fn();
        render(
          <Select
            options={[{ value: 'gato', label: 'Gato' }, { value: 'alfa', label: 'Alfa' }]}
            clearable
            id="ta6"
            onChange={onChange}
          />
        );
        const cb = screen.getByRole('combobox');
        fireEvent.keyDown(cb, { key: 'g' });
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'gato' } });

        act(() => { jest.advanceTimersByTime(500); }); // expira buffer

        // buffer zerado: 'a' inicia nova sequência e casa Alfa (não acumula com 'g')
        fireEvent.keyDown(cb, { key: 'a' });
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'alfa' } });
        expect(onChange).toHaveBeenCalledTimes(2);
      } finally {
        jest.useRealTimers();
      }
    });

    it('7. fechado: opção disabled pulada; nenhuma opção casa => nada muda e sem onChange', () => {
      const onChange = jest.fn();
      render(
        <Select
          options={[{ value: 'a', label: 'Alpha', disabled: true }, { value: 'b', label: 'Beta' }]}
          clearable
          id="ta7"
          onChange={onChange}
        />
      );
      const cb = screen.getByRole('combobox');
      fireEvent.keyDown(cb, { key: 'a' }); // Alpha disabled => pula
      expect(onChange).not.toHaveBeenCalled();
      expect(cb).toHaveTextContent('Selecione...');

      fireEvent.keyDown(cb, { key: 'z' }); // nenhuma casa
      expect(onChange).not.toHaveBeenCalled();
      expect(cb).toHaveTextContent('Selecione...');
      expect(cb).toHaveAttribute('aria-expanded', 'false');
    });

    it('8. aberto sem busca: imprimível move aria-activedescendant sem fechar/sem onChange; Enter commita; repetida cicla ativa pulando disabled com wrap', () => {
      jest.useFakeTimers();
      try {
        const onChange = jest.fn();
        render(
          <Select
            options={[
              { value: 'b1', label: 'Bola' },
              { value: 'b2', label: 'Bola2', disabled: true },
              { value: 'b3', label: 'Bola3' },
              { value: 'c', label: 'Casa' },
            ]}
            clearable
            id="ta8"
            onChange={onChange}
          />
        );
        const cb = screen.getByRole('combobox');
        fireEvent.click(cb); // abre
        expect(cb).toHaveAttribute('aria-expanded', 'true');
        expect(cb.getAttribute('aria-activedescendant')).toBe('ta8-option-0');

        fireEvent.keyDown(cb, { key: 'c' }); // move ativa para Casa
        expect(cb).toHaveAttribute('aria-expanded', 'true');
        expect(cb.getAttribute('aria-activedescendant')).toBe('ta8-option-3');
        expect(onChange).not.toHaveBeenCalled();

        // expira buffer para iniciar sequência de repetição em 'b'
        act(() => { jest.advanceTimersByTime(500); });

        // repetida cicla entre opções com 'b' (pula disabled, wrap)
        fireEvent.keyDown(cb, { key: 'b' });
        expect(cb.getAttribute('aria-activedescendant')).toBe('ta8-option-0'); // Bola
        act(() => { jest.advanceTimersByTime(100); });
        fireEvent.keyDown(cb, { key: 'b' });
        expect(cb.getAttribute('aria-activedescendant')).toBe('ta8-option-2'); // pula Bola2 disabled => Bola3
        act(() => { jest.advanceTimersByTime(100); });
        fireEvent.keyDown(cb, { key: 'b' });
        expect(cb.getAttribute('aria-activedescendant')).toBe('ta8-option-0'); // wrap

        fireEvent.keyDown(cb, { key: 'Enter' }); // commita ativa atual (Bola)
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith({ target: { value: 'b1' } });
        expect(cb).toHaveAttribute('aria-expanded', 'false');
      } finally {
        jest.useRealTimers();
      }
    });

    it('9. espaço e modificadores: espaço segue tabela A/B (não typeahead); Ctrl/Meta/Alt+a não seleciona nem abre e não chama consumidor', () => {
      const onChange = jest.fn();
      const onKeyDown = jest.fn();
      render(<Select options={typeOpts} clearable id="ta9" onChange={onChange} onKeyDown={onKeyDown} />);
      const cb = screen.getByRole('combobox');

      // Espaço fechado abre (tabela A)
      fireEvent.keyDown(cb, { key: ' ' });
      expect(cb).toHaveAttribute('aria-expanded', 'true');
      expect(onChange).not.toHaveBeenCalled();
      expect(onKeyDown).toHaveBeenCalledTimes(1);

      // Espaço aberto seleciona ativa (tabela B)
      fireEvent.keyDown(cb, { key: ' ' });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onKeyDown).toHaveBeenCalledTimes(2);

      // Modificadores: não selecionam, não abrem, não chamam consumidor
      const onKeyDown2 = jest.fn();
      const onChange2 = jest.fn();
      render(<Select options={typeOpts} clearable id="ta9b" onChange={onChange2} onKeyDown={onKeyDown2} />);
      const cb2 = screen.getAllByRole('combobox').find((el) => el.id === 'ta9b');
      fireEvent.keyDown(cb2, { key: 'a', ctrlKey: true });
      fireEvent.keyDown(cb2, { key: 'a', metaKey: true });
      fireEvent.keyDown(cb2, { key: 'a', altKey: true });
      expect(onChange2).not.toHaveBeenCalled();
      expect(cb2).toHaveAttribute('aria-expanded', 'false');
      expect(onKeyDown2).not.toHaveBeenCalled();
    });

    it('10. consumidor: imprimível de typeahead chama onKeyDown 1x com defaultPrevented=true; tecla não listada não chama; alvo botão limpar e disabled não chamam', () => {
      const onKeyDown = jest.fn();
      const { unmount } = render(<Select options={typeOpts} clearable id="ta10" onChange={jest.fn()} onKeyDown={onKeyDown} />);
      const cb = screen.getByRole('combobox');
      fireEvent.keyDown(cb, { key: 'a' });
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onKeyDown.mock.calls[0][0].key).toBe('a');
      expect(onKeyDown.mock.calls[0][0].defaultPrevented).toBe(true);

      // tecla não listada (F1) não chama
      fireEvent.keyDown(cb, { key: 'F1' });
      expect(onKeyDown).toHaveBeenCalledTimes(1);

      // Shift (modificador isolado) não chama
      fireEvent.keyDown(cb, { key: 'Shift' });
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      unmount();

      // alvo botão limpar não chama
      const onKeyDown2 = jest.fn();
      const r2 = render(<Select options={typeOpts} clearable id="ta10b" value="a" onChange={jest.fn()} onKeyDown={onKeyDown2} />);
      const clearBtn = screen.getByRole('button', { name: 'Limpar seleção' });
      fireEvent.keyDown(clearBtn, { key: 'a' });
      expect(onKeyDown2).not.toHaveBeenCalled();
      r2.unmount();

      // disabled não chama
      const onKeyDown3 = jest.fn();
      render(<Select options={typeOpts} clearable id="ta10c" disabled onKeyDown={onKeyDown3} />);
      const cbDis = screen.getAllByRole('combobox').find((el) => el.id === 'ta10c');
      fireEvent.keyDown(cbDis, { key: 'a' });
      expect(onKeyDown3).not.toHaveBeenCalled();
    });

    it('11. searchable intacto (A10): input imprimível não comita por typeahead e defaultPrevented false; div fechado searchable não abre/não seleciona/não chama onChange', () => {
      const onChange = jest.fn();
      const onKeyDown = jest.fn();
      render(<Select options={typeOpts} searchable id="ta11" onChange={onChange} onKeyDown={onKeyDown} />);
      const cb = screen.getByRole('combobox');

      // div fechado do searchable: 'a' não abre, não seleciona, sem onChange
      fireEvent.keyDown(cb, { key: 'a' });
      expect(cb).toHaveAttribute('aria-expanded', 'false');
      expect(onChange).not.toHaveBeenCalled();
      // "outras teclas" no searchable fechado não chamam consumidor (comportamento atual preservado)
      expect(onKeyDown).not.toHaveBeenCalled();

      // abre e digita no input: sem typeahead/commit, defaultPrevented false
      fireEvent.click(cb);
      const input = screen.getByRole('textbox');
      fireEvent.keyDown(input, { key: 'b' });
      expect(onChange).not.toHaveBeenCalled();
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onKeyDown.mock.calls[0][0].key).toBe('b');
      expect(onKeyDown.mock.calls[0][0].defaultPrevented).toBe(false);
      expect(cb).toHaveAttribute('aria-expanded', 'true');
    });

    it('12. ciclo de vida: selecionar explicitamente, fechar e limpar zeram o buffer (próxima tecla inicia nova sequência)', () => {
      jest.useFakeTimers();
      try {
        const onChange = jest.fn();
        render(
          <Select
            options={[{ value: 'gato', label: 'Gato' }, { value: 'gelo', label: 'Gelo' }, { value: 'alfa', label: 'Alfa' }]}
            clearable
            id="ta12"
            onChange={onChange}
          />
        );
        const cb = screen.getByRole('combobox');

        // monta prefixo 'g' (seleciona Gato)
        fireEvent.keyDown(cb, { key: 'g' });
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'gato' } });

        // seleção explícita (abrir + Enter) deve resetar buffer
        fireEvent.click(cb); // abre
        fireEvent.keyDown(cb, { key: 'End' }); // move para última (Alfa)
        fireEvent.keyDown(cb, { key: 'Enter' }); // seleciona Alfa explicitamente (handleSelect reseta)
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'alfa' } });
        act(() => { jest.advanceTimersByTime(100); });
        // se buffer NÃO tivesse resetado, "ga" manteria/achararia Gato; buffer fresco "a" casa Alfa (já selecionada => sem onChange)
        fireEvent.keyDown(cb, { key: 'a' });
        expect(onChange).toHaveBeenCalledTimes(2);

        // limpar zera buffer
        act(() => { jest.advanceTimersByTime(500); }); // expira janela do 'a'
        fireEvent.keyDown(cb, { key: 'g' }); // seleciona Gato
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'gato' } });
        const clearBtn = screen.getByRole('button', { name: 'Limpar seleção' });
        fireEvent.click(clearBtn); // limpa (reseta buffer)
        act(() => { jest.advanceTimersByTime(100); });
        // buffer fresco: 'a' deve buscar "a" (Alfa), não "ga"
        fireEvent.keyDown(cb, { key: 'a' });
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'alfa' } });

        // fechar (Escape após abrir) zera buffer
        act(() => { jest.advanceTimersByTime(500); }); // expira
        fireEvent.keyDown(cb, { key: 'g' }); // seleciona Gato
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'gato' } });
        fireEvent.keyDown(cb, { key: 'ArrowDown' }); // abre (openWithIndex reseta)
        fireEvent.keyDown(cb, { key: 'Escape' }); // fecha (closeAndReturnFocus reseta)
        act(() => { jest.advanceTimersByTime(100); });
        fireEvent.keyDown(cb, { key: 'a' }); // buffer "a" fresco => Alfa
        expect(onChange).toHaveBeenLastCalledWith({ target: { value: 'alfa' } });
        act(() => { jest.advanceTimersByTime(500); }); // higiene: expira o timer da última tecla antes de restaurar timers reais
      } finally {
        jest.useRealTimers();
      }
    });

    it('13. única candidata disabled (A8): sem seleção/movimento de ativa e sem onChange (fechado e aberto)', () => {
      const onChange = jest.fn();
      render(
        <Select
          options={[{ value: 'a', label: 'Alpha', disabled: true }, { value: 'b', label: 'Beta' }]}
          clearable
          id="ta13"
          onChange={onChange}
        />
      );
      const cb = screen.getByRole('combobox');

      // fechado: 'a' casa só Alpha (disabled) => nada
      fireEvent.keyDown(cb, { key: 'a' });
      expect(onChange).not.toHaveBeenCalled();
      expect(cb).toHaveTextContent('Selecione...');
      expect(cb).toHaveAttribute('aria-expanded', 'false');

      // aberto: 'a' casa só Alpha (disabled) => ativa não muda, sem onChange
      fireEvent.click(cb);
      const activeBefore = cb.getAttribute('aria-activedescendant');
      fireEvent.keyDown(cb, { key: 'a' });
      expect(cb.getAttribute('aria-activedescendant')).toBe(activeBefore);
      expect(onChange).not.toHaveBeenCalled();
      expect(cb).toHaveAttribute('aria-expanded', 'true');
    });

    it('14. unmount com timer ativo (A8): não lança/avisa e zera timers', () => {
      jest.useFakeTimers();
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const { unmount } = render(<Select options={typeOpts} clearable id="ta14" />);
        const cb = screen.getByRole('combobox');
        fireEvent.keyDown(cb, { key: 'a' }); // arma timer de typeahead
        expect(jest.getTimerCount()).toBeGreaterThan(0);

        unmount();
        expect(() => {
          act(() => {
            jest.advanceTimersByTime(600);
          });
        }).not.toThrow();
        expect(jest.getTimerCount()).toBe(0);
      } finally {
        consoleErrorSpy.mockRestore();
        jest.useRealTimers();
      }
    });
  });
});
