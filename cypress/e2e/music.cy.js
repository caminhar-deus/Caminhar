/**
 * Aba **Músicas** (`/api/musicas`), isolada por fixtures — o E2E isolado não
 * semeia a tabela `musicas`, então um spec contra o banco só veria o estado
 * vazio. `cypress/support/public-home.js` cobre as fontes da home.
 */

import { stubHomeBaseline, stubMediaHosts } from '../support/public-home';

const CARD_TITLE = 'h3';

describe('Aba Músicas (listagem pública)', () => {
  it('renderiza os cards do fixture com artista e contagem de resultados', () => {
    stubHomeBaseline();
    stubMediaHosts();
    cy.intercept('GET', '/api/musicas*', { fixture: 'musicas.json' }).as('musicas');

    cy.visit('/');
    cy.get('#musicas-tab').click();
    cy.wait('@musicas');

    cy.fixture('musicas.json').then(({ data, pagination }) => {
      data.forEach((musica) => {
        cy.contains(CARD_TITLE, musica.titulo).should('be.visible');
        cy.contains('p', musica.artista).should('be.visible');
      });
      cy.contains(`Mostrando ${data.length} de ${pagination.total} músicas`).should('be.visible');
    });

    // Só as músicas com `url_spotify` válida oferecem o botão de ouvir.
    cy.get('button[aria-label^="Ouvir"]').should('have.length', 2);
    cy.get('p').filter(':contains("Prévia indisponível")').should('have.length', 2);
  });

  it('envia a busca para a API e mostra apenas o resultado filtrado', () => {
    stubHomeBaseline();
    stubMediaHosts();

    cy.fixture('musicas.json').then(({ data, pagination }) => {
      cy.intercept('GET', '/api/musicas*', (req) => {
        const term = String(req.query.search || '').toLowerCase();
        const filtered = data.filter(
          (musica) => !term || `${musica.titulo} ${musica.artista}`.toLowerCase().includes(term)
        );
        req.reply({
          statusCode: 200,
          body: {
            success: true,
            data: filtered,
            pagination: { ...pagination, total: filtered.length },
          },
        });
      }).as('musicasBusca');
    });

    cy.visit('/');
    cy.get('#musicas-tab').click();
    cy.wait('@musicasBusca');

    cy.get('input[aria-label="Buscar música ou artista"]').type('esperança');
    cy.wait('@musicasBusca').then(({ request }) => {
      expect(request.query.search).to.eq('esperança');
    });

    cy.contains(CARD_TITLE, 'Cântico de Esperança').should('be.visible');
    cy.contains(CARD_TITLE, 'Ave Maria do Caminho').should('not.exist');
    cy.contains('resultado para "esperança"').should('be.visible');
  });

  it('mostra o estado vazio quando a API não devolve músicas', () => {
    stubHomeBaseline();
    stubMediaHosts();
    cy.intercept('GET', '/api/musicas*', {
      success: true,
      data: [],
      pagination: { page: 1, limit: 12, total: 0, totalPages: 0 },
    }).as('musicasVazias');

    cy.visit('/');
    cy.get('#musicas-tab').click();
    cy.wait('@musicasVazias');

    cy.contains('h3', 'Nenhuma música encontrada').should('be.visible');
    cy.contains('Nenhuma música disponível no momento.').should('be.visible');
  });

  it('mostra o erro amigável quando a API falha', () => {
    stubHomeBaseline();
    stubMediaHosts();
    cy.intercept('GET', '/api/musicas*', {
      statusCode: 500,
      body: { error: 'Internal Server Error', message: 'Erro interno do servidor ao buscar músicas.' },
    }).as('musicasErro');

    cy.visit('/');
    cy.get('#musicas-tab').click();
    cy.wait('@musicasErro');

    cy.contains('Erro ao carregar músicas. Tente novamente.').should('be.visible');
    cy.contains('h3', 'Nenhuma música encontrada').should('not.exist');
  });
});
