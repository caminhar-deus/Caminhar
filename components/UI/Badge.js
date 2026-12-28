import React from 'react';
import { cssClass } from '@/utils/cssClass';
import styles from './Badge.module.css';

/**
 * Mapeamento de posições kebab-case para classes CSS do módulo
 */
const positionMap = {
  'top-right': styles.topRight,
  'top-left': styles.topLeft,
  'bottom-right': styles.bottomRight,
  'bottom-left': styles.bottomLeft,
};

/**
 * Badge - Componente de insígnia/etiqueta
 * @param {string} variant - 'default' | 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info' | 'outline' | 'soft'
 * @param {string} size - 'sm' | 'md' | 'lg'
 * @param {ReactNode} children - Conteúdo do badge
 * @param {ReactNode} leftIcon - Ícone à esquerda
 * @param {ReactNode} rightIcon - Ícone à direita
 * @param {boolean} pulse - Efeito pulsante
 * @param {boolean} dot - Mostrar apenas um ponto
 * @param {string} position - Posição absoluta ('top-right' | 'top-left' | 'bottom-right' | 'bottom-left')
 */
export const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  leftIcon,
  rightIcon,
  pulse = false,
  dot = false,
  position,
  className = '',
  ...props
}) => {
  // Obtém a classe CSS correspondente à posição via mapeamento direto
  const positionClass = position
    ? (Object.hasOwn(positionMap, position) ? positionMap[position] : null)
    : null;

  const badgeClasses = [
    styles.badge,
    cssClass(styles, variant),
    cssClass(styles, size),
    dot && styles.dot,
    pulse && styles.pulse,
    positionClass,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (dot) {
    return <span className={badgeClasses} aria-label={children} {...props} />;
  }

  return (
    <span className={badgeClasses} {...props}>
      {leftIcon && <span className={styles.leftIcon}>{leftIcon}</span>}
      <span className={styles.content}>{children}</span>
      {rightIcon && <span className={styles.rightIcon}>{rightIcon}</span>}
    </span>
  );
};

/**
 * Badge.Counter - Badge numérico com comportamento específico
 */
Badge.Counter = ({
  count,
  max = 99,
  variant = 'error',
  size = 'sm',
  showZero = false,
  className = '',
}) => {
  if (!showZero && count === 0) return null;

  const displayCount = count > max ? `${max}+` : count;

  return (
    <Badge variant={variant} size={size} className={className}>
      {displayCount}
    </Badge>
  );
};

/**
 * Badge.Dot - Apenas um ponto indicador
 */
Badge.Dot = ({
  variant = 'error',
  size = 'md',
  pulse = true,
  className = '',
  ariaLabel = 'Notificação',
}) => (
  <span
    className={`${styles.badge} ${styles.dot} ${cssClass(styles, variant)} ${cssClass(styles, size)} ${pulse ? styles.pulse : ''} ${className}`}
    aria-label={ariaLabel}
  />
);

export default Badge;