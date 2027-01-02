import React, { forwardRef, useEffect, useRef, useId } from 'react';
import { cssClass } from '@/utils/cssClass';
import styles from './TextArea.module.css';

const BLOCKED_PROPS = new Set([
  'role',
  'aria-invalid',
  'children',
  'dangerouslySetInnerHTML',
]);

/**
 * TextArea - Componente base de área de texto
 * @param {number} rows - Número de linhas visíveis
 * @param {number} minRows - Mínimo de linhas (para auto-resize)
 * @param {number} maxRows - Máximo de linhas (para auto-resize)
 * @param {boolean} resize - Permitir redimensionamento
 * @param {boolean} autoResize - Redimensionar automaticamente
 * @param {string} size - 'sm' | 'md' | 'lg'
 * @param {boolean} error - Estado de erro
 * @param {string} errorMessage - Mensagem de erro
 * @param {string} label - Label do textarea
 * @param {boolean} required - Campo obrigatório
 * @param {string} helperText - Texto de ajuda
 * @param {number} maxLength - Comprimento máximo
 * @param {boolean} showCount - Mostrar contador de caracteres
 * @param {boolean} blockOnLimit - Bloquear digitação quando atingir maxLength
 *
 * Política de props:
 * - Props extras vão ao `<textarea>` filtradas por blocklist (`role`, `aria-invalid`, `children`, `dangerouslySetInnerHTML`); o componente é dono de ARIA de erro e semântica.
 * - `aria-describedby` do consumidor é mesclado ao interno (erro/helper) na ordem interno + consumidor; quando `error=true` sem `errorMessage`, nenhum IDREF interno é emitido nem helper é renderizado.
 * - `value`/`defaultValue`/`onChange`/`onKeyDown`/`disabled`/`id`/`className`/`maxLength` são props explícitas; `onChange` e `onKeyDown` são compostos internamente 1× (`blockOnLimit` executa antes do `onKeyDown` do consumidor, que pode observar `e.defaultPrevented`).
 * - Quando `blockOnLimit=true`, o atributo nativo `maxLength` não é repassado ao `<textarea>` (proteção mantida após o spread).
 * - `name`, `placeholder`, `tabIndex`, `readOnly`, `autoComplete`, `data-*` e demais `aria-*` (`aria-label`, `aria-labelledby`, `aria-required` etc.) passam intactos, bem como `onFocus`/`onBlur`.
 */
export const TextArea = forwardRef(({
  rows = 4,
  minRows,
  maxRows,
  resize = true,
  autoResize = false,
  size = 'md',
  error = false,
  errorMessage,
  label,
  required,
  helperText,
  maxLength,
  showCount = false,
  blockOnLimit = false,
  className = '',
  onChange,
  onKeyDown,
  value,
  defaultValue,
  disabled,
  id,
  ...props
}, ref) => {
  const { 'aria-describedby': ariaDescribedByProp, ...restProps } = props;
  const forwardedProps = Object.fromEntries(
    Object.entries(restProps).filter(([key]) => !BLOCKED_PROPS.has(key))
  );

  const generatedId = useId();
  const textareaId = id || `textarea-${generatedId}`;
  const errorId = `${textareaId}-error`;
  const helperId = `${textareaId}-helper`;
  const describedBy = error && errorMessage ? errorId : !error && helperText ? helperId : undefined;
  const mergedDescribedBy = [describedBy, ariaDescribedByProp].filter(Boolean).join(' ') || undefined;

  const wrapperClasses = [
    styles.wrapper,
    cssClass(styles, size),
    error && styles.hasError,
    !resize && styles.noResize,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const normalizedValue = value === null ? '' : value;
  const currentLength = (normalizedValue || defaultValue || '').length;
  const isOverLimit = maxLength && currentLength > maxLength;

  const internalRef = useRef(null);

  const calculateHeight = (textarea) => {
    if (!autoResize) {
      textarea.style.height = '';
      textarea.style.overflowY = '';
      return;
    }

    const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight);
    const minHeight = minRows ? minRows * lineHeight : null;
    const maxHeight = maxRows ? maxRows * lineHeight : null;

    textarea.style.height = 'auto';
    let calculatedHeight = textarea.scrollHeight;

    if (minHeight && calculatedHeight < minHeight) {
      calculatedHeight = minHeight;
    }

    if (maxHeight && calculatedHeight > maxHeight) {
      calculatedHeight = maxHeight;
      textarea.style.overflowY = 'auto';
    } else {
      textarea.style.overflowY = 'hidden';
    }

    textarea.style.height = `${calculatedHeight}px`;
  };

  const handleKeyDown = (e) => {
    if (blockOnLimit && maxLength) {
      const currentValue = normalizedValue ?? e.currentTarget?.value ?? defaultValue ?? '';

      // Permite teclas de navegação, edição e atalhos
      const allowedKeys = [
        'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'Home', 'End', 'Tab', 'Escape', 'Enter'
      ];

      if (!allowedKeys.includes(e.key) && !e.ctrlKey && !e.metaKey && currentValue.length >= maxLength) {
        e.preventDefault();
      }
    }

    onKeyDown?.(e);
  };

  const handleChange = (e) => {
    if (autoResize) {
      calculateHeight(e.target);
    }
    onChange?.(e);
  };

  useEffect(() => {
    const textarea = internalRef.current || ref?.current;
    if (!textarea) return;

    calculateHeight(textarea);
  }, [autoResize, minRows, maxRows, normalizedValue, defaultValue]);

  return (
    <div className={wrapperClasses}>
      {label && (
        <label htmlFor={textareaId} className={styles.label}>
          {label}
          {required && <span className={styles.required}>*</span>}
        </label>
      )}
      <textarea
        ref={(node) => {
          internalRef.current = node;
          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        {...forwardedProps}
        id={textareaId}
        className={styles.textarea}
        rows={rows}
        aria-invalid={error}
        aria-describedby={mergedDescribedBy}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        value={normalizedValue}
        defaultValue={defaultValue}
        maxLength={!blockOnLimit ? maxLength : undefined}
        disabled={disabled}
      />
      <div className={styles.footer}>
        {(error && errorMessage) ? (
          <span id={errorId} className={styles.errorMessage} role="alert">
            <svg viewBox="0 0 24 24" fill="none" width="14" height="14" aria-hidden="true" focusable="false">
              <path d="M12 9v4m0 4h.01M10.615 3.892 2.39 17.098c-.456.79-.684 1.184-.642 1.509.037.284.236.534.535.642.33.116.768-.015 1.643-.278L12 17.5l8.074.471c.875.263 1.313.394 1.643.278.299-.108.498-.358.535-.642.042-.325-.186-.72-.642-1.509L13.385 3.892c-.444-.77-.666-1.156-.955-1.295a1 1 0 0 0-.86 0c-.289.14-.511.525-.955 1.295z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {errorMessage}
          </span>
        ) : (!error && helperText) ? (
          <span id={helperId} className={styles.helperText}>
            {helperText}
          </span>
        ) : (
          <span />
        )}
          {(showCount || maxLength) && (
          <span className={`${styles.counter} ${isOverLimit ? styles.overLimit : ''}`}>
            {currentLength}{maxLength ? ` / ${maxLength} caracteres` : ''}
          </span>
        )}
      </div>
    </div>
  );
});

TextArea.displayName = 'TextArea';

export default TextArea;
