import React, { forwardRef, useState, useRef, useCallback, useEffect, useId } from 'react';
import { cssClass } from '@/utils/cssClass';
import styles from './Select.module.css';

/**
 * Select - Componente base de seleção
 *
 * @param {Array} options - Array de opções {value, label, disabled}
 * @param {string} placeholder - Texto placeholder
 * @param {string} size - 'sm' | 'md' | 'lg'
 * @param {boolean} error - Estado de erro
 * @param {string} errorMessage - Mensagem de erro
 * @param {string} label - Label do select
 * @param {boolean} required - Campo obrigatório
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
  const generatedId = useId();
  const selectId = id || `select-${generatedId}`;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;
  const labelId = `${selectId}-label`;
  const listboxId = `${selectId}-listbox`;
  const describedBy = error && errorMessage ? errorId : !error && helperText ? helperId : undefined;
  const wrapperRef = useRef(null);
  const comboboxRef = useRef(null);
  const inputRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  // Determina se deve usar modo custom
  const useCustomMode = searchable || clearable;

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');

  const isControlled = value !== undefined;
  const normalizedValue = value === null ? '' : value;
  const currentValue = isControlled ? normalizedValue : defaultValue;

  // Atualiza o label quando o valor muda
  useEffect(() => {
    const selected = options.find(opt => opt.value === currentValue);
    setSelectedLabel(selected ? selected.label : '');
  }, [currentValue, options]);

  // Limpa timeout de busca pendente
  const clearSearchTimeout = useCallback(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = null;
    }
  }, []);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
        clearSearchTimeout();
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      clearSearchTimeout();
    };
  }, [clearSearchTimeout]);

  // Filtra opções quando searchable está ativo (filtragem síncrona com debounce)
  const filteredOptions = searchable && searchTerm
    ? options.filter(opt =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : options;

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
      setIsOpen(prev => !prev);
      if (!isOpen && searchable) {
        clearSearchTimeout();
        setSearchTerm('');
        setTimeout(() => inputRef.current?.focus(), 10);
      }
    }
  };

  const handleSelect = (option) => {
    if (option.disabled) return;
    setIsOpen(false);
    clearSearchTimeout();
    setSearchTerm('');
    setSelectedLabel(option.label);
    if (onChange) {
      onChange({ target: { value: option.value } });
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setSelectedLabel('');
    setIsOpen(false);
    clearSearchTimeout();
    setSearchTerm('');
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

  const renderNative = () => (
    <div className={styles.selectWrapper}>
      <select
        ref={ref}
        id={selectId}
        className={styles.select}
        aria-invalid={error}
        aria-describedby={describedBy}
        onChange={(e) => onChange?.(e)}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        value={normalizedValue}
        defaultValue={defaultValue}
        disabled={disabled}
        {...props}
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
        className={`${styles.select} ${isOpen ? styles.selectFocused : ''}`}
        onClick={handleToggle}
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-invalid={error}
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={describedBy}
        aria-controls={isOpen ? listboxId : undefined}
        id={selectId}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle();
          }
          if (e.key === 'Escape') {
            setIsOpen(false);
            clearSearchTimeout();
            setSearchTerm('');
          }
        }}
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
            filteredOptions.map((option) => (
              <div
                key={option.value}
                className={`${styles.option} ${option.value === currentValue ? styles.optionSelected : ''} ${option.disabled ? styles.optionDisabled : ''}`}
                onClick={() => handleSelect(option)}
                role="option"
                aria-selected={option.value === currentValue}
              >
                {option.label}
              </div>
            ))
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