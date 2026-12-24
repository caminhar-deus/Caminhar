import React, { useState, useEffect, useRef } from 'react';
import { useApiFetch, useDebounce } from '@/hooks';
import { Pagination } from '@/components/UI';
import styles from './Testimonials.module.css';

export default function Testimonials() {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 6;

  const { data: apiDicas } = useApiFetch(`/api/dicas?page=${currentPage}&limit=${itemsPerPage}`, {
    // Impede o cache HTTP privado do navegador de servir resposta antiga via stale-while-revalidate após alterações no painel
    options: { cache: 'no-cache' },
    initialData: { data: [], pagination: { totalPages: 1 } },
    transform: (result) => {
      if (result && result.success && Array.isArray(result.data)) {
        return result;
      }
      return { data: [], pagination: { totalPages: 1 } };
    },
    onError: (err) => console.error('Erro ao buscar as dicas do dia:', err),
    deps: [currentPage],
    staleTime: 60000, // 1 minuto de cache para evitar chamadas repetidas
  });

  // Usa somente os dados da API (sem fallback de conteúdo fictício)
  const dicas = apiDicas?.data || [];
  const pagination = apiDicas?.pagination;

  // Atualiza totalPages quando a paginação chega
  useEffect(() => {
    if (pagination?.totalPages) {
      setTotalPages(pagination.totalPages);
    }
  }, [pagination]);

  // Reseta para página 1 quando muda o total de páginas (ex: exclusão)
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // Verifica a posição da rolagem para mostrar/esconder as setas
  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 1);
      setCanScrollRight(Math.ceil(scrollLeft + clientWidth) < scrollWidth - 1);
    }
  };

  const debouncedHandleScroll = useDebounce(handleScroll, 100);

  // Atualiza as setas caso a janela seja redimensionada ou as dicas mudem
  useEffect(() => {
    handleScroll();
    window.addEventListener('resize', debouncedHandleScroll);
    return () => window.removeEventListener('resize', debouncedHandleScroll);
  }, [dicas, debouncedHandleScroll]);

  // Oculta a seção quando não há dicas cadastradas no banco
  if (dicas.length === 0) return null;

  const hasCarousel = dicas.length > 3;

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = 340;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <section className={styles['testimonials-section']}>
      <div className={styles['testimonials-header']}>
        <h2 className={styles['testimonials-title']}>Dicas do Dia</h2>
        <p className={styles['testimonials-subtitle']}>
          Pequenas porções de sabedoria, fé e oração para inspirar e fortalecer a sua jornada diária.
        </p>
      </div>

      <div className={styles.carouselWrapper}>
        {hasCarousel && canScrollLeft && (
          <button type="button" onClick={() => scroll('left')} className={`${styles['nav-button']} ${styles['left']}`} aria-label="Anterior" aria-controls="testimonials-carousel">
            ❮
          </button>
        )}

        <div 
          ref={scrollRef}
          id="testimonials-carousel"
          onScroll={handleScroll}
          className={`${styles['dicas-container']} ${hasCarousel ? styles['carousel'] : styles['grid']}`}
        >
        {dicas.map((dica) => (
          <div 
            key={dica.id} 
            className={styles['dica-card']}
          >
            <p className={styles['dica-content']}>
              "{dica.content}"
            </p>
            
            <div className={styles['dica-author']}>
              <div>
                <h3 className={styles['dica-name']}>
                  {dica.name}
                </h3>
              </div>
            </div>
          </div>
        ))}
        </div>

        {hasCarousel && canScrollRight && (
          <button type="button" onClick={() => scroll('right')} className={`${styles['nav-button']} ${styles['right']}`} aria-label="Próxima" aria-controls="testimonials-carousel">
            ❯
          </button>
        )}
      </div>

      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={goToPage}
        />
      )}
    </section>
  );
}