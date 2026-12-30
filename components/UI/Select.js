import React, { forwardRef, useState, useRef, useCallback, useEffect, useId } from 'react';
import { cssClass } from '@/utils/cssClass';
import styles from './Select.module.css';

const BLOCKED_PROPS = new Set([
  'role',
  'tabIndex',
  'aria-expanded',
  'aria-haspopup',
  'aria-controls',
  'aria-activedescendant',
  'aria-autocomplete',
  'aria-selected',
  'aria-disabled',
  'aria-invalid',
  'aria-labelledby',
  'children',
  'dangerouslySetInnerHTML',
]);

const TYPEAHEAD_TIMEOUT_MS = 500;
const normalizeTypeahead = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/**
 * Select - Componente base de seleção
 *
 * @param {Array} options - Array de opções {value, label, disabled}
 * @param {string} placeholder - Texto placeholder
 * @param {string} size - 'sm' | 'md' | 'lg'
 * @param {boolean} error - Estado de erro
 * @param {string} errorMessage - Mensagem de erro
 * @param {string} label - Label do select
 * @param {boolean} required - Campo obrigatório (apenas indicador visual `*`; não impõe validação nativa no custom)
 * @param {boolean} clearable - Permite limpar seleção.
 *  Nota: ativa automaticamente o modo custom (dropdown estilizado)
 *  e não funciona no modo nativo.
 * @param {boolean} searchable - Permite buscar opções.
 *  Nota: ativa automaticamente o modo custom (dropdown estilizado).
 * @param {boolean} disabled - Desabilita o select
 * @param {function} onChange - Callback chamado ao selecionar opção.
 *  Recebe objeto { target: { value } }.
 * @param {function} onClear - Callback chamado ao limpar seleção.
 *  Recebe o evento de clique.
 *
 * Política de props (ambos os modos):
 * - Props extras são repassadas ao controle primário (`<select>` nativo / `div[role=combobox]` custom),
 *   filtradas por blocklist (o componente é dono de ARIA/role/tabIndex/estado interno).
 * - `name` é repassado apenas ao `<select>` nativo (no custom é descartado; sem hidden input).
 * - `onFocus`/`onBlur` são compostos com o estado interno nos dois modos (no custom, transições
 *   internas de foco div↔input não disparam o consumidor nem fecham o dropdown).
 * - `onKeyDown` no custom é chamado 1x por tecla nos alvos válidos (combobox/input), inclusive
 *   imprimíveis no input (sem `preventDefault`) e imprimíveis de typeahead no combobox não-buscável
 *   (com `preventDefault`), exceto alvo inválido (botão limpar), `disabled` e teclas não listadas nas
 *   tabelas/typeahead (essas não chamam o consumidor). `onClick` no custom é composto após o toggle
 *   interno (cliques no input de busca têm stopPropagation e não chamam o consumidor).
 * - `aria-describedby` do consumidor é mesclado ao interno (erro/helper) nos dois modos.
 * - Modo custom com `searchable` mantém a busca pelo `<input>`. Modo custom não-buscável
 *   (`searchable=false`) implementa typeahead no combobox focado: buffer de 500ms, prefixo do label
 *   sem diferenciar caixa/acentos pt-BR, pulando `disabled`, ciclo por tecla repetida; fechado commita
 *   a seleção estilo `<select>` nativo (`onChange` só se mudar), aberto move apenas a ativa; Espaço e
 *   Ctrl/Meta/Alt não fazem typeahead; buffer/timer limpos ao selecionar explicitamente/limpar/abrir/
 *   fechar e no unmount (o commit de typeahead fechado preserva o buffer para refinar o prefixo dentro
 *   da janela).
 */
export const Select = forwardRef(({
  options = [],
  placeholder = 'Selecione...',
  size = 'md',
  error = false,
  errorMessage,
  label,
  required,
  helperText,
  clearable = false,
  searchable = false,
  disabled,
  className = '',
  id,
  onChange,
  onClear,
  value,
  defaultValue,
  ...props
}, ref) => {
  const {
    onFocus: onFocusProp,
    onBlur: onBlurProp,
    onKeyDown: onKeyDownProp,
    onClick: onClickProp,
    'aria-describedby': ariaDescribedByProp,
    name,
    ...restProps
  } = props;

  const forwardedProps = Object.fromEntries(
    Object.entries(restProps).filter(([key]) => !BLOCKED_PROPS.has(key))
  );

  const generatedId = useId();
  const selectId = id || `select-${generatedId}`;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;
  const labelId = `${selectId}-label`;
  const listboxId = `${selectId}-listbox`;
  const describedBy = error && errorMessage ? errorId : !error && helperText ? helperId : undefined;
  const mergedDescribedBy = [describedBy, ariaDescribedByProp].filter(Boolean).join(' ') || undefined;
  const wrapperRef = useRef(null);
  const comboboxRef = useRef(null);
  const inputRef = useRef(null);
  const searchTimeoutRef = useRef(null);
  const typeaheadBufferRef = useRef('');
  const typeaheadTimeoutRef = useRef(null);

  // Determina se deve usar modo custom
  const useCustomMode = searchable || clearable;

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [internalValue, setInternalValue] = useState(defaultValue ?? '');

  const isControlled = value !== undefined;
  const normalizedValue = value === null ? '' : value;
  const selectedValue = isControlled ? normalizedValue : internalValue;

  // Atualiza o label quando o valor muda
  useEffect(() => {
    const selected = options.find(opt => opt.value === selectedValue);
    setSelectedLabel(selected ? selected.label : '');
  }, [selectedValue, options]);

  // Limpa timeout de busca pendente
  const clearSearchTimeout = useCallback(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = null;
    }
  }, []);

  // Limpa buffer/timer de typeahead (combobox não-buscável)
  const resetTypeahead = useCallback(() => {
    if (typeaheadTimeoutRef.current) {
      clearTimeout(typeaheadTimeoutRef.current);
      typeaheadTimeoutRef.current = null;
    }
    typeaheadBufferRef.current = '';
  }, []);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
        clearSearchTimeout();
        setSearchTerm('');
        resetTypeahead();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      clearSearchTimeout();
      resetTypeahead();
    };
  }, [clearSearchTimeout, resetTypeahead]);

  // Filtra opções quando searchable está ativo (filtragem síncrona com debounce)
  const filteredOptions = searchable && searchTerm
    ? options.filter(opt =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : options;

  // Índice ativo (activedescendant) — reset síncrono durante o render (A2/A8), nunca via useEffect.
  const optionSignature = filteredOptions
    .map((o) => `${o.value}:${o.disabled ? 1 : 0}`)
    .join('\u0000') + '|' + String(selectedValue ?? '');
  const [activeState, setActiveState] = useState({ signature: '', index: -1 });

  const computeDesiredActiveIndex = () => {
    if (!isOpen) return -1;
    if (activeState.signature === optionSignature) {
      const cur = filteredOptions[activeState.index];
      if (activeState.index >= 0 && cur && !cur.disabled) return activeState.index;
    }
    const selectedIdx = filteredOptions.findIndex((o) => o.value === selectedValue && !o.disabled);
    if (selectedIdx >= 0) return selectedIdx;
    const firstEnabled = filteredOptions.findIndex((o) => !o.disabled);
    return firstEnabled >= 0 ? firstEnabled : -1;
  };
  const desiredActiveIndex = computeDesiredActiveIndex();
  if (activeState.signature !== optionSignature || activeState.index !== desiredActiveIndex) {
    setActiveState({ signature: optionSignature, index: desiredActiveIndex });
  }
  const activeIndex = desiredActiveIndex;
  const activeOptionId = isOpen && activeIndex >= 0 ? `${selectId}-option-${activeIndex}` : undefined;

  const getFirstEnabledIndex = () => filteredOptions.findIndex((o) => !o.disabled);
  const getLastEnabledIndex = () => {
    for (let i = filteredOptions.length - 1; i >= 0; i -= 1) {
      if (!filteredOptions[i].disabled) return i;
    }
    return -1;
  };
  const getSelectedOrFirstEnabledIndex = () => {
    const selectedIdx = filteredOptions.findIndex((o) => o.value === selectedValue && !o.disabled);
    if (selectedIdx >= 0) return selectedIdx;
    return getFirstEnabledIndex();
  };
  const getSelectedOrLastEnabledIndex = () => {
    const selectedIdx = filteredOptions.findIndex((o) => o.value === selectedValue && !o.disabled);
    if (selectedIdx >= 0) return selectedIdx;
    return getLastEnabledIndex();
  };
  const moveActive = (direction) => {
    if (!isOpen) return;
    const last = getLastEnabledIndex();
    if (last < 0) return;
    let next = activeIndex;
    if (next < 0) {
      next = direction > 0 ? getFirstEnabledIndex() : last;
    } else {
      let i = next + direction;
      while (i >= 0 && i < filteredOptions.length) {
        if (!filteredOptions[i].disabled) {
          next = i;
          break;
        }
        i += direction;
      }
      // sem wrap: se não achou, mantém next (para na ponta)
    }
    if (next !== activeIndex) {
      setActiveState({ signature: optionSignature, index: next });
    }
  };

  // Handler para busca com debounce
  const handleSearchChange = useCallback((e) => {
    const term = e.target.value;
    clearSearchTimeout();
    searchTimeoutRef.current = setTimeout(() => {
      setSearchTerm(term);
    }, 300);
  }, [clearSearchTimeout]);

  const handleToggle = () => {
    if (!disabled) {
      const opening = !isOpen;
      resetTypeahead();
      setIsOpen(opening);
      if (opening && searchable) {
        clearSearchTimeout();
        setSearchTerm('');
        setTimeout(() => inputRef.current?.focus(), 10);
      }
    }
  };

  const openWithIndex = (idx) => {
    clearSearchTimeout();
    setSearchTerm('');
    resetTypeahead();
    setIsOpen(true);
    setActiveState({ signature: optionSignature, index: idx });
    if (searchable) {
      // manter paridade de autoFocus do input (render condicional) — foco migra naturalmente
    }
  };

  const handleSelect = (option) => {
    if (option.disabled) return;
    setIsOpen(false);
    clearSearchTimeout();
    setSearchTerm('');
    resetTypeahead();
    setSelectedLabel(option.label);
    setInternalValue(option.value);
    if (onChange) {
      onChange({ target: { value: option.value } });
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setSelectedLabel('');
    setInternalValue('');
    setIsOpen(false);
    clearSearchTimeout();
    setSearchTerm('');
    resetTypeahead();
    if (onChange) {
      onChange({ target: { value: '' } });
    }
    if (onClear) {
      onClear(e);
    }
  };

  const wrapperClasses = [
    styles.wrapper,
    cssClass(styles, size),
    error && styles.hasError,
    disabled && styles.disabled,
    isOpen && styles.isOpen,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const handleComboboxFocus = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    onFocusProp?.(e);
  };

  const handleComboboxBlur = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    onBlurProp?.(e);
  };

  const handleNativeFocus = (e) => {
    setIsOpen(true);
    onFocusProp?.(e);
  };

  const handleNativeBlur = (e) => {
    setIsOpen(false);
    onBlurProp?.(e);
  };

  const handleComboboxClick = (e) => {
    handleToggle();
    onClickProp?.(e);
  };

  const closeAndReturnFocus = () => {
    setIsOpen(false);
    clearSearchTimeout();
    setSearchTerm('');
    resetTypeahead();
    comboboxRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    const isInputTarget = inputRef.current != null && e.target === inputRef.current;
    const isComboboxTarget = e.target === e.currentTarget;
    if (!isInputTarget && !isComboboxTarget) return;
    if (disabled) return;

    const callConsumer = () => {
      onKeyDownProp?.(e);
    };

    const key = e.key;

    // Tabela C: input focado (searchable aberto)
    if (isInputTarget) {
      if (key === 'ArrowDown') {
        e.preventDefault();
        moveActive(1);
        callConsumer();
        return;
      }
      if (key === 'ArrowUp') {
        e.preventDefault();
        moveActive(-1);
        callConsumer();
        return;
      }
      if (key === 'Home') {
        e.preventDefault();
        const first = getFirstEnabledIndex();
        if (first >= 0) setActiveState({ signature: optionSignature, index: first });
        callConsumer();
        return;
      }
      if (key === 'End') {
        e.preventDefault();
        const last = getLastEnabledIndex();
        if (last >= 0) setActiveState({ signature: optionSignature, index: last });
        callConsumer();
        return;
      }
      if (key === 'Enter') {
        e.preventDefault();
        if (activeIndex >= 0 && filteredOptions[activeIndex] && !filteredOptions[activeIndex].disabled) {
          handleSelect(filteredOptions[activeIndex]);
          comboboxRef.current?.focus();
        }
        // sem ativa: não seleciona nem fecha
        callConsumer();
        return;
      }
      if (key === 'Escape') {
        e.preventDefault();
        closeAndReturnFocus();
        callConsumer();
        return;
      }
      if (key === 'Tab') {
        // só fecha/limpa, sem preventDefault nem roubo de foco
        setIsOpen(false);
        clearSearchTimeout();
        setSearchTerm('');
        callConsumer();
        return;
      }
      // imprimíveis (inclusive Espaço): digitação normal, sem preventDefault, sem alterar fluxo/filtro.
      // Encaminha ao consumidor 1x (alvo válido), mantendo composição total no input.
      callConsumer();
      return;
    }

    // Typeahead (div focado, custom não-buscável): imprimível primeiro (A3), sem reset prévio.
    const isPrintableTypeaheadKey =
      !searchable &&
      typeof e.key === 'string' &&
      e.key.length === 1 &&
      e.key !== ' ' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      normalizeTypeahead(e.key) !== '';

    if (isPrintableTypeaheadKey) {
      const char = normalizeTypeahead(e.key);
      const next = typeaheadBufferRef.current + char;
      const isRepeat = next.length > 1 && [...next].every((c) => c === char);
      const query = isRepeat ? char : next;
      typeaheadBufferRef.current = next;
      if (typeaheadTimeoutRef.current) {
        clearTimeout(typeaheadTimeoutRef.current);
      }
      typeaheadTimeoutRef.current = setTimeout(resetTypeahead, TYPEAHEAD_TIMEOUT_MS);

      const baseIndex = !isOpen
        ? filteredOptions.findIndex((o) => o.value === selectedValue)
        : activeIndex >= 0
          ? activeIndex
          : filteredOptions.findIndex((o) => o.value === selectedValue);
      const base = baseIndex >= 0 ? baseIndex : -1;

      let matchIndex = -1;
      const baseOpt = base >= 0 ? filteredOptions[base] : null;
      const baseMatchesPrefix =
        next.length > 1 &&
        !isRepeat &&
        baseOpt &&
        !baseOpt.disabled &&
        normalizeTypeahead(baseOpt.label).startsWith(query);

      if (baseMatchesPrefix) {
        matchIndex = base;
      } else {
        const n = filteredOptions.length;
        if (n > 0) {
          for (let k = 0; k < n; k += 1) {
            const idx = (base + 1 + k) % n;
            const opt = filteredOptions[idx];
            if (!opt) continue;
            if (!opt.disabled && normalizeTypeahead(opt.label).startsWith(query)) {
              matchIndex = idx;
              break;
            }
          }
        }
      }

      if (matchIndex >= 0) {
        const option = filteredOptions[matchIndex];
        if (!isOpen) {
          // Commit mínimo fechado (A1): preserva buffer/timer; sem handleSelect.
          if (option.value !== selectedValue) {
            setIsOpen(false);
            clearSearchTimeout();
            setSearchTerm('');
            setSelectedLabel(option.label);
            setInternalValue(option.value);
            if (onChange) {
              onChange({ target: { value: option.value } });
            }
          }
          // opção igual: sem onChange
        } else if (matchIndex !== activeIndex) {
          setActiveState({ signature: optionSignature, index: matchIndex });
        }
      }
      // sem match: buffer permanece até expirar

      e.preventDefault();
      callConsumer();
      return;
    }

    // Não-imprimível no ramo do div não-buscável: reseta buffer antes das tabelas A/B (A3).
    if (!searchable) {
      resetTypeahead();
    }

    // Tabela A/B: div focado (combobox)
    if (!isOpen) {
      // Tabela A
      if (key === 'Enter' || key === ' ') {
        e.preventDefault();
        handleToggle();
        callConsumer();
        return;
      }
      if (key === 'ArrowDown') {
        e.preventDefault();
        const idx = getSelectedOrFirstEnabledIndex();
        openWithIndex(idx);
        callConsumer();
        return;
      }
      if (key === 'ArrowUp') {
        e.preventDefault();
        const idx = getSelectedOrLastEnabledIndex();
        openWithIndex(idx);
        callConsumer();
        return;
      }
      if (key === 'Escape') {
        // no-op
        callConsumer();
        return;
      }
      if (key === 'Home' || key === 'End') {
        // no-op (não abre, não intercepta)
        callConsumer();
        return;
      }
      if (key === 'Tab') {
        callConsumer();
        return;
      }
      // outras teclas: sem ação; não é ramo de navegação listado
      return;
    }

    // Tabela B: aberto, sem busca (div focado) — também vale como fallback seguro
    if (key === 'ArrowDown') {
      e.preventDefault();
      moveActive(1);
      callConsumer();
      return;
    }
    if (key === 'ArrowUp') {
      e.preventDefault();
      moveActive(-1);
      callConsumer();
      return;
    }
    if (key === 'Home') {
      e.preventDefault();
      const first = getFirstEnabledIndex();
      if (first >= 0) setActiveState({ signature: optionSignature, index: first });
      callConsumer();
      return;
    }
    if (key === 'End') {
      e.preventDefault();
      const last = getLastEnabledIndex();
      if (last >= 0) setActiveState({ signature: optionSignature, index: last });
      callConsumer();
      return;
    }
    if (key === 'Enter' || key === ' ') {
      e.preventDefault();
      if (activeIndex >= 0 && filteredOptions[activeIndex] && !filteredOptions[activeIndex].disabled) {
        handleSelect(filteredOptions[activeIndex]);
        comboboxRef.current?.focus();
      } else {
        // sem ativa: fecha (preserva contrato atual de Enter/Escape)
        setIsOpen(false);
        clearSearchTimeout();
        setSearchTerm('');
      }
      callConsumer();
      return;
    }
    if (key === 'Escape') {
      e.preventDefault();
      closeAndReturnFocus();
      callConsumer();
      return;
    }
    if (key === 'Tab') {
      // só fecha/limpa, sem preventDefault nem roubo de foco
      setIsOpen(false);
      clearSearchTimeout();
      setSearchTerm('');
      callConsumer();
      return;
    }
    // outras teclas: sem ação
    return;
  };

  const renderNative = () => (
    <div className={styles.selectWrapper}>
      <select
        ref={ref}
        id={selectId}
        {...forwardedProps}
        name={name}
        className={styles.select}
        aria-invalid={error}
        aria-describedby={mergedDescribedBy}
        onChange={(e) => onChange?.(e)}
        onFocus={handleNativeFocus}
        onBlur={handleNativeBlur}
        onKeyDown={onKeyDownProp}
        onClick={onClickProp}
        value={normalizedValue}
        defaultValue={defaultValue}
        disabled={disabled}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>
      <span className={`${styles.arrow} ${isOpen ? styles.arrowOpen : ''}`} aria-hidden="true">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
          <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
    </div>
  );

  const renderCustom = () => (
    <div className={styles.selectWrapper} ref={wrapperRef}>
      <div
        ref={comboboxRef}
        id={selectId}
        {...forwardedProps}
        className={`${styles.select} ${isOpen ? styles.selectFocused : ''}`}
        onClick={handleComboboxClick}
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-invalid={error}
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={mergedDescribedBy}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={activeOptionId}
        aria-autocomplete={searchable ? 'list' : undefined}
        aria-disabled={disabled ? 'true' : 'false'}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={handleKeyDown}
        onFocus={handleComboboxFocus}
        onBlur={handleComboboxBlur}
      >
        {searchable && isOpen ? (
          <input
            ref={(node) => {
              inputRef.current = node;
              if (typeof ref === 'function') ref(node);
              else if (ref) ref.current = node;
            }}
            className={styles.searchInput}
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            onClick={(e) => e.stopPropagation()}
            placeholder={selectedLabel || placeholder}
            autoFocus
            aria-activedescendant={activeOptionId}
            aria-controls={isOpen ? listboxId : undefined}
            aria-autocomplete={searchable ? 'list' : undefined}
          />
        ) : (
          <span className={`${styles.selectText} ${!selectedLabel ? styles.placeholder : ''}`}>
            {selectedLabel || placeholder}
          </span>
        )}
        {clearable && !disabled && selectedLabel && (
          <button
            type="button"
            className={styles.clearButton}
            onClick={handleClear}
            aria-label="Limpar seleção"
          >
            <svg viewBox="0 0 24 24" fill="none" width="16" height="16" aria-hidden="true" focusable="false">
              <path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        )}
        <span className={`${styles.arrow} ${isOpen ? styles.arrowOpen : ''}`} aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
            <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </span>
      </div>
      {isOpen && (
        <div id={listboxId} className={styles.dropdown} role="listbox">
          {filteredOptions.length === 0 ? (
            <div className={styles.noOptions}>Nenhuma opção encontrada</div>
          ) : (
            filteredOptions.map((option, index) => {
              const isSelected = option.value === selectedValue;
              const isActive = index === activeIndex;
              return (
                <div
                  key={option.value}
                  id={`${selectId}-option-${index}`}
                  className={`${styles.option} ${isSelected ? styles.optionSelected : ''} ${isActive ? styles.optionActive : ''} ${option.disabled ? styles.optionDisabled : ''}`}
                  onClick={() => handleSelect(option)}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled ? true : undefined}
                >
                  {option.label}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className={wrapperClasses}>
      {label && (
        useCustomMode ? (
          <span
            id={labelId}
            className={styles.label}
            onClick={() => { if (!disabled) comboboxRef.current?.focus(); }}
          >
            {label}
            {required && <span className={styles.required} aria-hidden="true">*</span>}
          </span>
        ) : (
          <label htmlFor={selectId} className={styles.label}>
            {label}
            {required && <span className={styles.required} aria-hidden="true">*</span>}
          </label>
        )
      )}
      {useCustomMode ? renderCustom() : renderNative()}
      {error && errorMessage && (
        <span id={errorId} className={styles.errorMessage} role="alert">
          <svg viewBox="0 0 24 24" fill="none" width="14" height="14" aria-hidden="true" focusable="false">
            <path d="M12 9v4m0 4h.01M10.615 3.892 2.39 17.098c-.456.79-.684 1.184-.642 1.509.037.284.236.534.535.642.33.116.768-.015 1.643-.278L12 17.5l8.074.471c.875.263 1.313.394 1.643.278.299-.108.498-.358.535-.642.042-.325-.186-.72-.642-1.509L13.385 3.892c-.444-.77-.666-1.156-.955-1.295a1 1 0 0 0-.86 0c-.289.14-.511.525-.955 1.295z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {errorMessage}
        </span>
      )}
      {!error && helperText && (
        <span id={helperId} className={styles.helperText}>
          {helperText}
        </span>
      )}
    </div>
  );
});

Select.displayName = 'Select';

export default Select;
