import React from 'react';
import PropTypes from 'prop-types';
import { cssClass } from '@/utils/cssClass';
import styles from './Container.module.css';

/**
 * Container - Componente de container centralizado com max-width
 * @param {string} size - 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
 * @param {boolean} centered - Centralizar horizontalmente
 * @param {boolean} fluid - Largura 100% com padding
 * @param {string} as - Elemento HTML (div, section, article, etc)
 * @param {string} padding - Padding personalizado ('none' | 'sm' | 'md' | 'lg'). Se não fornecido, usa padding padrão responsivo.
 */
export const Container = ({
  children,
  size = 'xl',
  centered = true,
  fluid = false,
  as: Component = 'div',
  padding,
  className = '',
  ...props
}) => {
  const paddingClass = padding
    ? styles[`padding${padding.charAt(0).toUpperCase() + padding.slice(1)}`]
    : null;

  const containerClasses = [
    styles.container,
    !fluid && cssClass(styles, size),
    fluid && styles.fluid,
    centered && styles.centered,
    paddingClass,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={containerClasses} {...props}>
      {children}
    </Component>
  );
};

Container.propTypes = {
  children: PropTypes.node,
  size: PropTypes.oneOf(['sm', 'md', 'lg', 'xl', '2xl', 'full']),
  centered: PropTypes.bool,
  fluid: PropTypes.bool,
  as: PropTypes.elementType,
  padding: PropTypes.oneOf(['none', 'sm', 'md', 'lg']),
  className: PropTypes.string,
};

Container.displayName = 'Container';

/**
 * Container.Section - Container específico para seções
 */
Container.Section = ({ children, className = '', ...props }) => (
  <section className={`${styles.section} ${className}`} {...props}>
    {children}
  </section>
);

Container.Section.displayName = 'Container.Section';

/**
 * Container.Article - Container específico para artigos
 */
Container.Article = ({ children, className = '', ...props }) => (
  <article className={`${styles.article} ${className}`} {...props}>
    {children}
  </article>
);

Container.Article.displayName = 'Container.Article';

export default Container;
