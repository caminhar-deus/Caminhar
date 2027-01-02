import React, { useState, useEffect, useRef, useId } from 'react';
import { cssClass } from '@/utils/cssClass';
import styles from './Alert.module.css';
import { AppIcon, defaultIcons } from './icons';

const ALLOWED_TITLE_TAGS = new Set(['div', 'p', 'span', 'h2', 'h3', 'h4', 'h5', 'h6']);

/**
 * Alert - Componente de alerta/avisos
 * @param {string} status - 'info' | 'success' | 'warning' | 'error'
 * @param {string} variant - 'subtle' | 'solid' | 'left-accent' | 'top-accent'
 * @param {ReactNode} title - Título do alerta
 * @param {string} titleAs - Tag do título ('div' | 'p' | 'span' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6', padrão 'div')
 * @param {ReactNode} children - Conteúdo do alerta
 * @param {ReactNode} icon - Ícone customizado
 * @param {boolean} closable - Permite fechar
 * @param {function} onClose - Handler ao fechar
 * @param {boolean} isOpen - Se fornecido, controla externamente a visibilidade do alerta (substitui o estado interno)
 * @param {function} onBeforeClose - Handler chamado antes de fechar. Se retornar `false`, o fechamento é cancelado.
 * 
 * @exports defaultIcons - Ícones padrão por status (exportação nomeada, re-exportado de ./icons)
 * 
 * @description
 * O `role` do alerta é dinâmico:
 * - Para alertas críticos (`status="error"` + `closable`): usa `role="alertdialog"` **não modal**
 *   (sem `aria-modal`, sem contenção/trap de foco; banner inline em fluxo de página), com nome
 *   acessível via `aria-labelledby` do título ou `aria-label="Alerta crítico"` quando não há título,
 *   descrição associada via `aria-describedby` quando há children, e foco movido uma vez ao container
 *   (`tabIndex={0}`) para anúncio imediato — restaurando o foco anterior com segurança ao fechar/desmontar
 *   se o foco ainda estiver no alerta (ou perdido no `body`) e o elemento anterior seguir conectado.
 * - Para os demais casos: usa `role="alert"` com `aria-live="polite"`.
 */

export const Alert = ({
  status = 'info',
  variant = 'subtle',
  title,
  titleAs = 'div',
  children,
  icon,
  closable = false,
  onClose,
  isOpen: controlledIsOpen,
  onBeforeClose,
  className = '',
}) => {
  const [internalIsVisible, setInternalIsVisible] = useState(true);
  const alertRef = useRef(null);
  const previousFocusRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  // Se isOpen for passado como prop, usa controle externo; senão, usa interno
  const isControlled = controlledIsOpen !== undefined;
  const isVisible = isControlled ? controlledIsOpen : internalIsVisible;

  // define criticidade para role dinâmico
  const isCritical = status === 'error' && closable;
  const role = isCritical ? 'alertdialog' : 'alert';

  useEffect(() => {
    if (isCritical && isVisible && alertRef.current) {
      const alertNode = alertRef.current;
      const activeBefore = document.activeElement;
      previousFocusRef.current =
        activeBefore && activeBefore !== document.body && !alertNode.contains(activeBefore)
          ? activeBefore
          : null;
      // Move o foco para o alerta crítico para que leitores de tela anunciem imediatamente
      alertNode.focus();

      return () => {
        const prev = previousFocusRef.current;
        previousFocusRef.current = null;
        const activeAfter = document.activeElement;
        const focusStillHereOrLost =
          activeAfter === document.body || alertNode.contains(activeAfter);
        if (prev && prev.isConnected && focusStillHereOrLost) {
          prev.focus();
        }
      };
    }
  }, [isCritical, isVisible]);

  const handleClose = () => {
    if (onBeforeClose) {
      const shouldClose = onBeforeClose();
      if (shouldClose === false) return;
    }
    if (!isControlled) {
      setInternalIsVisible(false);
    }
    onClose?.();
  };

  if (!isVisible) return null;

  const alertClasses = [
    styles.alert,
    cssClass(styles, status),
    cssClass(styles, variant),
    closable && styles.closable,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const iconNode = icon || (Object.hasOwn(defaultIcons, status) ? defaultIcons[status] : defaultIcons.info);
  const TitleTag = typeof titleAs === 'string' && ALLOWED_TITLE_TAGS.has(titleAs) ? titleAs : 'div';

  return (
    <div
      ref={alertRef}
      className={alertClasses}
      role={role}
      aria-live={isCritical ? undefined : 'polite'}
      aria-labelledby={isCritical && title ? titleId : undefined}
      aria-label={isCritical && !title ? 'Alerta crítico' : undefined}
      aria-describedby={isCritical && children ? descriptionId : undefined}
      tabIndex={isCritical ? 0 : undefined}
    >
      <div className={styles.icon}>
        {iconNode}
      </div>
      <div className={styles.content}>
        {title && <TitleTag id={titleId} className={styles.title}>{title}</TitleTag>}
        {children && <div id={descriptionId} className={styles.description}>{children}</div>}
      </div>
      {closable && (
        <button
          type="button"
          className={styles.closeButton}
          onClick={handleClose}
          aria-label="Fechar alerta"
        >
          <AppIcon name="close" size={16} />
        </button>
      )}
    </div>
  );
};

export { defaultIcons };
export default Alert;
