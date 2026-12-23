import { useState, useRef, Suspense, lazy } from 'react';
import { Spinner } from '@/components/UI';
import { AppIcon } from '@/components/UI/icons';
import { resolveRovingIndex } from '@/utils/keyboardNavigation';
import tabsStyles from './styles/tabs.module.css';
import miscStyles from './styles/misc.module.css';

// Mapeamento explícito para evitar conflito entre módulos
const styles = {
  subSectionWrap: tabsStyles.subSectionWrap,
  tabs: tabsStyles.tabs,
  tabButton: tabsStyles.tabButton,
  activeTab: tabsStyles.activeTab,
  icon: tabsStyles.icon,
  placeholderContainer: miscStyles.placeholderContainer,
  placeholderCard: miscStyles.placeholderCard,
  placeholderIcon: miscStyles.placeholderIcon,
};

const AdminUsersTab = lazy(() => import('./AdminUsersTab'));
const AdminRolesTab = lazy(() => import('./AdminRolesTab'));

/**
 * AdminUsers - Container de abas para Gestão de Usuários e Cargos.
 *
 * Gerencia a navegação entre as abas "Gestão de Usuários e Admins"
 * e "Gestão de Cargos", com lazy loading das abas inativas.
 *
 * @component
 * @returns {JSX.Element} Container com abas e conteúdo dinâmico
 */
export default function AdminUsers() {
  const [activeTab, setActiveTab] = useState('users');
  const tabRefs = useRef({});

  const tabs = [
    { id: 'users', label: 'Gestão de Usuários e Admins', icon: 'user' },
    { id: 'roles', label: 'Gestão de Cargos', icon: 'shield' }
  ];

  /**
   * Navegação por teclado entre abas (`ArrowRight`, `ArrowLeft`, `Home`, `End`)
   * @param {React.KeyboardEvent} e - Evento de teclado
   */
  const handleKeyDown = (e) => {
    const currentIndex = tabs.findIndex(t => t.id === activeTab);
    const nextIndex = resolveRovingIndex(currentIndex, tabs.length, e.key);

    if (nextIndex !== -1) {
      e.preventDefault();
      const nextTabId = tabs[nextIndex].id;
      setActiveTab(nextTabId);
      tabRefs.current[nextTabId]?.focus();
    }
  };

  return (
    <div className={styles.subSectionWrap}>
      {/* Cabeçalho de Navegação (Subabas de 2º nível) */}
      <div
        className={styles.tabs}
        role="tablist"
        aria-label="Navegação de usuários e cargos"
        onKeyDown={handleKeyDown}
      >
        {tabs.map(tab => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[tab.id] = el;
            }}
            role="tab"
            type="button"
            id={`tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`tabpanel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            className={`${styles.tabButton}${activeTab === tab.id ? ` ${styles.activeTab}` : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className={styles.icon} aria-hidden="true">
              <AppIcon name={tab.icon} size={18} />
            </span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Área de Conteúdo Dinâmico com Lazy Loading */}
      <Suspense
        fallback={
          <div className={styles.placeholderContainer}>
            <div className={styles.placeholderCard}>
              <div className={styles.placeholderIcon}>
                <Spinner size="md" />
              </div>
              <h2>Carregando...</h2>
              <p>Aguardando carregamento do conteúdo</p>
            </div>
          </div>
        }
      >
        <div
          role="tabpanel"
          id={`tabpanel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
        >
          {activeTab === 'users' && <AdminUsersTab />}
          {activeTab === 'roles' && <AdminRolesTab />}
        </div>
      </Suspense>
    </div>
  );
}

AdminUsers.propTypes = {
  // Componente container sem props - usa estado interno para navegação entre abas
};

AdminUsers.displayName = 'AdminUsers';