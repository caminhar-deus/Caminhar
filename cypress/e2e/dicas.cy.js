/**
 * Seção **Dicas do Dia** (`/api/dicas`) na home, isolada por fixtures.
 *
 * O fluxo real de publicação já é coberto ponta a ponta por
 * `admin_public_sync.cy.js` (cria rascunho, publica e confere na home). Este
 * spec cobre a **apresentação da listagem pública** sem depender do banco:
 * carrossel, paginação, lista vazia e falha da API.
 */

import { stubHomeBaseline } from '../support/public-home';

describe('Dicas do Dia (listagem pública na home)', () => {
  it('renderiza as dicas do fixture com carrossel e paginação', () => {
    cy.fixture('dicas.json').then((dicas) => {
      stubHomeBaseline(dicas);

      cy.visit('/');
      cy.wait('@dicas');

      cy.contains('h2', 'Dicas do Dia').should('be.visible');

      dicas.data.forEach((dica) => {
        cy.contains(`"${dica.content}"`).should('be.visible');
        cy.contains('h4', dica.name).should('be.visible');
      });

      // 4 dicas > 3 → modo carrossel (seta "Próxima" já visível).
      cy.get('button[aria-label="Próxima"]').should('exist');
      // pagination.totalPages = 2 → Pagination aparece.
      cy.get('button[aria-label="Próxima página"]').should('be.visible');
    });
  });

  it('oculta a seção quando a API não devolve dicas', () => {
    stubHomeBaseline();

    cy.visit('/');
    cy.wait('@dicas');

    cy.contains('h2', 'Dicas do Dia').should('not.exist');
    // A home continua íntegra: o blog do fixture segue renderizado.
    cy.contains('h3', 'Reflexão do fixture (um)').should('be.visible');
  });

  it('oculta a seção quando a API falha, sem derrubar o blog', () => {
    stubHomeBaseline({ statusCode: 500, body: { error: 'Internal Server Error' } });

    cy.visit('/');
    cy.wait('@dicas');

    cy.contains('h2', 'Dicas do Dia').should('not.exist');
    cy.contains('h3', 'Reflexão do fixture (um)').should('be.visible');
  });
});
