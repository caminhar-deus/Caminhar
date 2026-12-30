import React, { forwardRef, useState, useId } from 'react';
import { cssClass } from '@/utils/cssClass';
import styles from './Input.module.css';

const BLOCKED_PROPS = new Set([
  'role',
  'aria-invalid',
  'children',
  'dangerouslySetInnerHTML',
]);

/**
 * Input - Componente base de input
 * @param {string} size - 'sm' | 'md' | 'lg'
 * @param {string} variant - 'default' | 'filled' | 'flushed'
 * @param {boolean} error - Estado de erro
 * @param {string} errorMessage - Mensagem de erro
 * @param {ReactNode} leftAddon - Elemento à esquerda (ícone, etc)
 * @param {ReactNode} rightAddon - Elemento decorativo à direita (ícone, etc; aria-hidden e pointer-events:none). Pode coexistir com `clearable`: o addon fica na âncora externa e o botão de limpar é deslocado para a esquerda. Largura recomendada: 16–20px; máximo 24px (acima disso sobrepõe visualmente o botão de limpar).
 * @param {string} label - Label do input
 * @param {boolean} required - Campo obrigatório (apenas indicador visual `*`; não impõe validação nativa no input)
 * @param {string} helperText - Texto de ajuda
 * @param {boolean} clearable - Permite limpar o input (mostra botão X quando há valor e não está disabled). Coexiste com `rightAddon`: em composição o botão fica imediatamente à esquerda do addon.
 * @param {function} onClear - Handler chamado ao clicar no botão de limpar
 *
 * Política de props:
 * - Props extras vão ao `<input>` filtradas por blocklist (`role`, `aria-invalid`, `children`, `dangerouslySetInnerHTML`); o componente é dono de ARIA de erro e semântica.
 * - `aria-describedby` do consumidor é mesclado ao interno (erro/helper) na ordem interno + consumidor.
 * - `value`/`onChange`/`disabled`/`id`/`className` são props explícitas; `onChange` é composto internamente; demais handlers (`onFocus`, `onBlur`, `onKeyDown` etc.) são repassados sem composição.
 * - `tabIndex`, `aria-label`, `aria-labelledby` e demais `aria-*` passam intactos (o Input não os escreve).
 * - `type` é repassado (tipos text-like suportados; não-textuais fora de contrato); `aria-label`/`aria-labelledby` passam, mas o consumidor evita conflito com o `<label>` visível.
 */
export const Input = forwardRef(({
  size = 'md',
  variant = 'default',
  error = false,
  errorMessage,
  leftAddon,
  rightAddon,
  label,
  required,
  helperText,
  clearable = false,
  onClear,
  className = '',
  id,
  value,
  onChange,
  disabled,
  ...props
}, ref) => {
  const { 'aria-describedby': ariaDescribedByProp, ...restProps } = props;
  const forwardedProps = Object.fromEntries(
    Object.entries(restProps).filter(([key]) => !BLOCKED_PROPS.has(key))
  );

  const generatedId = useId();
  const inputId = id || `input-${generatedId}`;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;
  const describedBy = error && errorMessage ? errorId : !error && helperText ? helperId : undefined;
  const mergedDescribedBy = [describedBy, ariaDescribedByProp].filter(Boolean).join(' ') || undefined;

  const [internalValue, setInternalValue] = useState('');
  const isControlled = value !== undefined;
  const normalizedValue = value === null ? '' : value;
  const currentValue = isControlled ? normalizedValue : internalValue;

  const handleChange = (e) => {
    if (!isControlled) {
      setInternalValue(e.target.value);
    }
    onChange?.(e);
  };

  const handleClear = () => {
    if (!isControlled) {
      setInternalValue('');
    }
    onClear?.();
    // Dispara evento de change com valor vazio
    if (onChange) {
      const event = {
        target: { value: '' },
        currentTarget: { value: '' },
      };
      onChange(event);
    }
  };

  const hasClearable = Boolean(clearable);

  const wrapperClasses = [
    styles.wrapper,
    cssClass(styles, size),
    error && styles.hasError,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const inputClasses = [
    styles.input,
    cssClass(styles, variant),
    leftAddon && styles.hasLeftAddon,
    hasClearable && styles.hasClearable,
    rightAddon && styles.hasRightAddon,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapperClasses}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
          {required && <span className={styles.required}>*</span>}
        </label>
      )}
      <div className={styles.inputWrapper}>
        {leftAddon && (
          <span className={styles.leftAddon} aria-hidden="true">
            {leftAddon}
          </span>
        )}
        <input
          ref={ref}
          {...forwardedProps}
          id={inputId}
          className={inputClasses}
          aria-invalid={error}
          aria-describedby={mergedDescribedBy}
          value={normalizedValue}
          onChange={handleChange}
          disabled={disabled}
        />
        {hasClearable && !disabled && currentValue && (
          <button
            type="button"
            className={styles.clearButton}
            onClick={handleClear}
            aria-label="Limpar campo"
          >
            <svg viewBox="0 0 24 24" fill="none" width="16" height="16" aria-hidden="true" focusable="false">
              <path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        )}
        {rightAddon && (
          <span className={styles.rightAddon} aria-hidden="true">
            {rightAddon}
          </span>
        )}
      </div>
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

Input.displayName = 'Input';

export default Input;
