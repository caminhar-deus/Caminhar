/**
 * Página individual do post (`/blog/[slug]`).
 *
 * Escopo: **conteúdo da página** (título, artigo, compartilhamento). O
 * comportamento do lightbox de imagem mora em `image_zoom.cy.js` — as
 * asserções de `image-zoom-container` que existiam aqui eram duplicatas
 * daquele spec (item AH-4 de `docs/PENDENCIAS_scripts_testes.md`).
 *
 * O slug é real porque a página é SSR (`getServerSideProps`): `cy.intercept`
 * não alcança o servidor. No E2E isolado ele vem do seed de
 * `scripts/e2e-isolated.js` (item AH-6).
 */
describe('Página de Post Individual (/blog/[slug])', () => {
  const SLUG = 'mulher-virtuosa';

  beforeEach(() => {
    cy.visit(`/blog/${SLUG}`);
  });

  it('deve carregar o post com título e artigo', () => {
    cy.get('h1').should('contain', 'Mulher Virtuosa');
    cy.get('article').should('exist');
  });

  it('deve exibir o conteúdo do post', () => {
    cy.get('article').should('contain', 'Provérbios');
  });

  it('deve exibir botões de compartilhamento', () => {
    cy.get('article').should('contain', 'Compartilhe');
    cy.get('a[href*="facebook.com/sharer"]').should('exist');
    cy.get('a[href*="whatsapp.com/send"]').should('exist');
  });
});
