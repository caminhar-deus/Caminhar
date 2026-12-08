/**
 * Home **isolada da base**: `GET /api/posts`, `/api/settings`, `/api/dicas`,
 * `/api/customer/auth` e `/api/placeholder-image` são interceptados. Sem isso o
 * spec dependia do conteúdo real do banco e só conseguia validar estrutura
 * (itens AH-8 e AH-9 de `docs/PENDENCIAS_scripts_testes.md`).
 *
 * O fixture `posts.json` é o payload canônico da listagem no formato v1
 * (`{ success, data, pagination }`) — o mesmo contrato que
 * `components/Features/Blog/BlogSection.js` consome. Os slugs e títulos vêm
 * dele, não são repetidos aqui.
 */

const SETTINGS_FIXTURE = {
  site_title: 'O Caminhar com Deus (fixture)',
  site_subtitle: 'Reflexões e ensinamentos sobre a fé',
};

const DICAS_VAZIAS = {
  success: true,
  data: [],
  pagination: { page: 1, limit: 6, total: 0, totalPages: 0 },
};

const interceptSettings = (response) =>
  cy.intercept('GET', '/api/settings', response);

const interceptVisitante = () =>
  cy.intercept('GET', '/api/customer/auth', { authenticated: false, customer: null });

const interceptDicas = () =>
  cy.intercept('GET', '/api/dicas*', DICAS_VAZIAS);

// O terceiro post do fixture não tem `image_url`: o `PostCard` cai no
// `/api/placeholder-image`, que lê setting no banco. Servimos o mesmo SVG de
// `public/placeholder.svg` para manter o spec 100% offline.
const interceptPlaceholder = () =>
  cy.intercept('GET', '/api/placeholder-image*', {
    statusCode: 200,
    headers: { 'content-type': 'image/svg+xml' },
    fixture: 'placeholder.svg',
  });

const interceptPosts = () =>
  cy.intercept('GET', '/api/posts*', { fixture: 'posts.json' }).as('posts');

const interceptarHome = () => {
  interceptSettings(SETTINGS_FIXTURE);
  interceptVisitante();
  interceptDicas();
  interceptPlaceholder();
  interceptPosts();
};

describe('Página Inicial (/) — isolada por fixtures', () => {
  it('renderiza título e cards do fixture, sem tocar o banco', () => {
    interceptarHome();

    cy.visit('/');
    cy.wait('@posts');

    cy.get('h1').should('contain', SETTINGS_FIXTURE.site_title);
    cy.title().should('contain', SETTINGS_FIXTURE.site_title);
    cy.get('main#main-content').should('exist');

    cy.fixture('posts.json').then(({ data }) => {
      data.forEach((post) => {
        cy.contains('h3', post.title).should('be.visible');
        cy.get(`a[href="/blog/${post.slug}"]`).should('exist');
      });
    });

    // Sem dicas no fixture, a seção some por completo.
    cy.contains('h2', 'Dicas do Dia').should('not.exist');
    cy.contains('Carregando reflexões...').should('not.exist');
  });

  it('exibe o estado de carregamento enquanto a listagem chega', () => {
    interceptSettings(SETTINGS_FIXTURE);
    interceptVisitante();
    interceptDicas();
    interceptPlaceholder();
    // `delay` no StaticResponse segura a resposta até a asserção do loading rodar.
    cy.intercept('GET', '/api/posts*', { fixture: 'posts.json', delay: 1500 }).as('postsLentos');

    cy.visit('/');
    cy.contains('Carregando reflexões...').should('be.visible');

    cy.wait('@postsLentos');
    cy.contains('Carregando reflexões...').should('not.exist');
    cy.fixture('posts.json').then(({ data }) => {
      cy.contains('h3', data[0].title).should('be.visible');
    });
  });

  it('avisa quando /api/settings falha e mantém o título padrão', () => {
    interceptSettings({ statusCode: 500, body: { error: 'Internal Server Error' } }).as('settingsErro');
    interceptVisitante();
    interceptDicas();
    interceptPlaceholder();
    interceptPosts();

    cy.visit('/');
    cy.wait('@settingsErro');

    cy.contains('Configurações temporariamente indisponíveis').should('be.visible');
    cy.get('h1').should('contain', 'O Caminhar com Deus');
    // A falha de settings não derruba a listagem (estados independentes).
    cy.fixture('posts.json').then(({ data }) => {
      cy.contains('h3', data[0].title).should('be.visible');
    });
  });

  it('mostra "Entrar" para visitante não autenticado', () => {
    interceptarHome();

    cy.visit('/');
    cy.get('a[href="/entrar"]').should('have.text', 'Entrar');
  });
});
