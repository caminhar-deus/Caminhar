import { useState, useRef, Suspense } from 'react';
import { AppIcon } from '@/components/UI/icons';
import { resolveRovingIndex } from '@/utils/keyboardNavigation';
import styles from './styles/ContentTabs.module.css';
import BlogSection from '../Blog/BlogSection';
import MusicGallery from '../Music/MusicGallery';
import VideoGallery from '../Video/VideoGallery';
import ProductList from '../Products/ProductList';

export default function ContentTabs() {
  const [activeTab, setActiveTab] = useState('reflexoes');
  const tabRefs = useRef({});

  const tabs = [
    { id: 'reflexoes', label: 'Reflexões & Estudos', active: true, icon: 'book' },
    { id: 'projeto1', label: 'Em Desenvolvimento', active: false, icon: 'construction' },
    { id: 'musicas', label: 'Músicas', active: false, icon: 'music' },
    { id: 'videos', label: 'Vídeos', active: false, icon: 'video' },
    { id: 'produtos', label: 'Produtos Religiosos', active: false, icon: 'package' },
  ];

  const handleTabKeyDown = (event, index) => {
    const nextIndex = resolveRovingIndex(index, tabs.length, event.key, {
      isDisabled: (i) => tabs[i].id === 'projeto1',
    });
    if (nextIndex === -1) return;
    event.preventDefault();
    const nextTab = tabs[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'reflexoes':
        return <BlogSection limit={6} />;
      case 'produtos':
        return <ProductList />;
      case 'musicas':
        return <MusicGallery />;
      case 'videos':
        return <VideoGallery />;
      case 'projeto1':
        return <PlaceholderContent />;
      default:
        return <BlogSection limit={6} />;
    }
  };

  return (
    <section className={styles.tabsSection}>
      <div className={styles.container}>
        <div className={styles.tabsContainer} role="tablist" aria-label="Seções principais">
          {tabs.map((tab, index) => {
            const isDisabledTab = tab.id === 'projeto1';
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={tab.id + '-tab'}
                role="tab"
                type="button"
                tabIndex={!isDisabledTab && activeTab === tab.id ? 0 : -1}
                className={`${styles.tabButton} ${
                  activeTab === tab.id ? styles.active : ''
                }`}
                onClick={() => {
                  if (!isDisabledTab) {
                    setActiveTab(tab.id);
                  }
                }}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                aria-selected={activeTab === tab.id}
                aria-controls={tab.id + '-panel'}
                disabled={isDisabledTab}
              >
                <span className={styles.tabIcon} aria-hidden="true">
                  <AppIcon name={tab.icon} size={20} />
                </span>
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          className={styles.contentContainer}
          role="tabpanel"
          id={activeTab + '-panel'}
          aria-labelledby={activeTab + '-tab'}
        >
          <Suspense fallback={<div className={styles.loading} role="status">Carregando...</div>}>
            {renderContent()}
          </Suspense>
        </div>
      </div>
    </section>
  );
}

function PlaceholderContent() {
  return (
    <div className={styles.placeholderContainer}>
      <div className={styles.placeholderCard}>
        <h3 className={styles.placeholderTitle}>Projeto Futuro</h3>
        <p className={styles.placeholderText}>Conteúdo será implementado em breve</p>
        <div className={styles.placeholderImage}>
          <div className={styles.imagePlaceholder}>
            <span>Imagem de placeholder</span>
          </div>
        </div>
      </div>
    </div>
  );
}
