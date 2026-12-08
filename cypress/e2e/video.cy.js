/**
 * Aba **Vídeos** (`/api/videos`), isolada por fixtures — o E2E isolado não
 * semeia a tabela `videos`, então um spec contra o banco só veria o estado
 * vazio. `cypress/support/public-home.js` cobre as fontes da home e os hosts
 * externos usados pelo `LazyIframe`.
 */

import { stubHomeBaseline, stubMediaHosts } from '../support/public-home';

const CARD_TITLE = 'h3';

describe('Aba Vídeos (listagem pública)', () => {
  it('renderiza os cards do fixture e o link canônico do YouTube', () => {
    stubHomeBaseline();
    stubMediaHosts();
    cy.intercept('GET', '/api/videos*', { fixture: 'videos.json' }).as('videos');

    cy.visit('/');
    cy.get('#videos-tab').click();
    cy.wait('@videos');

    cy.fixture('videos.json').then(({ data, pagination }) => {
      data.forEach((video) => {
        cy.contains(CARD_TITLE, video.titulo).should('be.visible');
      });
      cy.contains(`Mostrando ${data.length} de ${pagination.total} vídeos`).should('be.visible');
    });

    // O link do rodapé sempre aponta para a URL canônica de watch.
    cy.get('a[href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"]')
      .should('contain', 'Assistir no YouTube');
    cy.get('a[href="https://www.youtube.com/watch?v=aqz-KE-bpKQ"]').should('exist');
    cy.contains('Passo a passo para a oração do terço.').should('be.visible');
  });

  it('envia a busca para a API e mostra apenas o resultado filtrado', () => {
    stubHomeBaseline();
    stubMediaHosts();

    cy.fixture('videos.json').then(({ data, pagination }) => {
      cy.intercept('GET', '/api/videos*', (req) => {
        const term = String(req.query.search || '').toLowerCase();
        const filtered = data.filter(
          (video) => !term || `${video.titulo} ${video.descricao}`.toLowerCase().includes(term)
        );
        req.reply({
          statusCode: 200,
          body: {
            success: true,
            data: filtered,
            pagination: { ...pagination, total: filtered.length },
          },
        });
      }).as('videosBusca');
    });

    cy.visit('/');
    cy.get('#videos-tab').click();
    cy.wait('@videosBusca');

    cy.get('input[aria-label="Buscar vídeos"]').type('salmo');
    cy.wait('@videosBusca').then(({ request }) => {
      expect(request.query.search).to.eq('salmo');
    });

    cy.contains(CARD_TITLE, 'Reflexão sobre o Salmo 23').should('be.visible');
    cy.contains(CARD_TITLE, 'Como rezar o terço').should('not.exist');
    cy.contains('resultado para "salmo"').should('be.visible');
  });

  it('mostra o estado vazio quando a API não devolve vídeos', () => {
    stubHomeBaseline();
    stubMediaHosts();
    cy.intercept('GET', '/api/videos*', {
      success: true,
      data: [],
      pagination: { page: 1, limit: 12, total: 0, totalPages: 0 },
    }).as('videosVazios');

    cy.visit('/');
    cy.get('#videos-tab').click();
    cy.wait('@videosVazios');

    cy.contains('h3', 'Nenhum vídeo encontrado').should('be.visible');
    cy.contains('Nenhum vídeo disponível no momento.').should('be.visible');
  });

  it('mostra o erro e refaz a busca ao clicar em "Tentar novamente"', () => {
    stubHomeBaseline();
    stubMediaHosts();

    let calls = 0;
    cy.intercept('GET', '/api/videos*', (req) => {
      calls += 1;
      if (calls === 1) {
        req.reply({ statusCode: 500, body: { message: 'Falha temporária no servidor' } });
        return;
      }
      req.reply({ fixture: 'videos.json' });
    }).as('videosRetry');

    cy.visit('/');
    cy.get('#videos-tab').click();
    cy.wait('@videosRetry');

    cy.contains('Falha temporária no servidor').should('be.visible');
    cy.contains(CARD_TITLE, 'Como rezar o terço').should('not.exist');

    cy.contains('button', 'Tentar novamente').click();
    cy.wait('@videosRetry');

    cy.contains(CARD_TITLE, 'Como rezar o terço').should('be.visible');
    cy.contains('Falha temporária no servidor').should('not.exist');
  });
});
