/**
 * Comandos customizados do Cypress
 * 
 * Este arquivo define comandos reutilizáveis para os testes E2E.
 */

// Comando para definir viewport mobile
Cypress.Commands.add('viewportMobile', () => {
  cy.viewport(375, 667);
});

// Comando para definir viewport tablet
Cypress.Commands.add('viewportTablet', () => {
  cy.viewport(768, 1024);
});

// Comando para verificar se o lightbox está aberto
Cypress.Commands.add('lightboxShouldBeOpen', () => {
  cy.get('[data-testid="image-lightbox"]').should('be.visible');
  cy.get('[data-testid="image-lightbox-img"]').should('be.visible');
});

// Comando para verificar se o lightbox está fechado
Cypress.Commands.add('lightboxShouldBeClosed', () => {
  cy.get('[data-testid="image-lightbox"]').should('not.exist');
});

// Comando para abrir o lightbox clicando na imagem
Cypress.Commands.add('openLightbox', () => {
  cy.get('[data-testid="image-zoom-container"]').click();
  cy.lightboxShouldBeOpen();
});

// Comando para fechar o lightbox clicando no overlay
Cypress.Commands.add('closeLightboxByOverlay', () => {
  cy.get('[data-testid="image-lightbox"]').click('topLeft');
  cy.lightboxShouldBeClosed();
});