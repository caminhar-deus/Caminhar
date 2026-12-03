import { useState, useEffect, useRef } from 'react';
import { useApiFetch, useDebounce } from '@/hooks';
import { LoadingMessage, ErrorMessage } from '@/components/UI/StateMessages';
import { Pagination } from '@/components/UI';
import { AppIcon } from '@/components/UI/icons';
import MusicCard from './MusicCard';
import styles from './styles/MusicGallery.module.css';

// Spec design-system/pages/home.md §2.1: "Padrão" equivale a Mais recentes
// (created_at DESC); "Posicionados" é a curadoria manual do painel (position ASC).
const SORT_OPTIONS = [
  { value: 'default', label: 'Padrão' },
  { value: 'positioned', label: 'Posicionados' },
  { value: 'oldest', label: 'Mais antigos' },
  { value: 'alpha', label: 'A-Z' },
  { value: 'alpha_desc', label: 'Z-A' },
];

export default function MusicGallery() {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState('default');
  const listRef = useRef(null);
  const shouldScrollOnPageChange = useRef(false);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const { data: musicasResponse, loading, error } = useApiFetch(
    `/api/musicas?public=true&page=${currentPage}&limit=12&search=${debouncedSearchTerm}&sort=${sortBy}`,
    {
      // Evita cache privado stale do navegador após mutações no painel preservando 304/CDN
      options: { cache: 'no-cache' },
      deps: [currentPage, debouncedSearchTerm, sortBy],
    }
  );

  // Extrai o array de músicas com fallback para diferentes formatos de resposta
  const musicas = Array.isArray(musicasResponse)
    ? musicasResponse
    : musicasResponse?.data || [];

  // Extrai dados de paginação de forma consistente
  const getPaginationData = (response) => {
    if (!response || typeof response !== 'object') {
      return { totalPages: 1, totalItems: 0 };
    }

    // Formato direto: { totalPages, total, data }
    if (response.totalPages !== undefined && response.total !== undefined) {
      return {
        totalPages: Number(response.totalPages) || 1,
        totalItems: Number(response.total) || 0,
      };
    }

    // Formato aninhado: { pagination: { totalPages, total } }
    if (response.pagination) {
      return {
        totalPages: Number(response.pagination.totalPages) || 1,
        totalItems: Number(response.pagination.total) || 0,
      };
    }

    // Fallback seguro baseado no array de dados (12 por página, como a API)
    const items = Array.isArray(response) ? response : response.data || [];
    const calculatedPages = Math.ceil(items.length / 12);
    return {
      totalPages: calculatedPages > 0 ? calculatedPages : 1,
      totalItems: items.length,
    };
  };

  const { totalPages, totalItems } = getPaginationData(musicasResponse);

  // Rola suavemente para o topo da lista apenas ao trocar de página na paginação
  useEffect(() => {
    if (!loading && shouldScrollOnPageChange.current && listRef.current) {
      shouldScrollOnPageChange.current = false;
      if (typeof listRef.current.scrollIntoView === 'function') {
        listRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [currentPage, loading]);

  const handleSearch = (e) => {
    shouldScrollOnPageChange.current = false;
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const clearSearch = () => {
    shouldScrollOnPageChange.current = false;
    setSearchTerm('');
    setCurrentPage(1);
  };

  const handleSortChange = (e) => {
    shouldScrollOnPageChange.current = false;
    setSortBy(e.target.value);
    setCurrentPage(1);
  };

  const goToPage = (page) => {
    if (page === currentPage || page < 1 || page > totalPages) return;
    shouldScrollOnPageChange.current = true;
    setCurrentPage(page);
  };

  return (
    <div className={styles.galleryContainer} ref={listRef}>
      <div className={styles.searchContainer}>
        <div className={styles.searchRow}>
          <div className={styles.searchWrapper}>
            <span className={styles.searchIcon} aria-hidden="true">
              <AppIcon name="search" size={18} />
            </span>
            <input
              type="text"
              placeholder="Pesquisar por música ou artista..."
              value={searchTerm}
              onChange={handleSearch}
              className={styles.searchInput}
              aria-label="Buscar música ou artista"
            />
            {searchTerm && (
              <button
                onClick={clearSearch}
                className={styles.clearButton}
                aria-label="Limpar pesquisa"
                type="button"
              >
                <AppIcon name="close" size={16} />
              </button>
            )}
          </div>
          <div className={styles.sortWrapper}>
            <label htmlFor="sort-select" className={styles.sortLabel}>Ordenar por:</label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={handleSortChange}
              className={styles.sortSelect}
              aria-label="Ordenar músicas"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {!loading && (searchTerm || musicas.length > 0) && (
          <div className={styles.searchInfo}>
            <span className={styles.resultCount}>
              {searchTerm
                ? `${totalItems} resultado${totalItems !== 1 ? 's' : ''} para "${searchTerm}"`
                : `Mostrando ${musicas.length} de ${totalItems} música${totalItems !== 1 ? 's' : ''}`}
            </span>
          </div>
        )}
      </div>

      {loading && <LoadingMessage text="Carregando músicas..." />}

      {error && <ErrorMessage message="Erro ao carregar músicas. Tente novamente." />}

      {!loading && !error && musicas.length === 0 && (
        <div className={styles.noResults}>
          <div className={styles.noResultsIcon} aria-hidden="true">
            <AppIcon name="music" size={40} />
          </div>
          <h3>Nenhuma música encontrada</h3>
          <p>
            {searchTerm
              ? `Nenhum resultado para "${searchTerm}". Tente buscar por outro título ou artista.`
              : 'Nenhuma música disponível no momento.'}
          </p>
          {searchTerm && (
            <button onClick={clearSearch} className={styles.clearSearchButton} type="button">
              Limpar busca
            </button>
          )}
        </div>
      )}

      {!loading && !error && musicas.length > 0 && (
        <>
          <div className={styles.galleryGrid}>
            {musicas.map((musica, index) => (
              <MusicCard key={musica.id || index} musica={musica} />
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemLabel="música"
            onPageChange={goToPage}
          />
        </>
      )}
    </div>
  );
}
