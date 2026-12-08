/**
 * Baseline de interceptações da home usado pelos specs das listagens públicas
 * (músicas, vídeos e Dicas do Dia).
 *
 * Por que existe: as abas moram em `components/Features/ContentTabs`, montado
 * por `pages/index.js`, que também carrega settings, sessão do visitante, a
 * listagem de reflexões (aba inicial) e as "Dicas do Dia". Sem o baseline, o
 * spec de uma aba toca o banco nas outras três fontes — o mesmo problema que o
 * item AH-9 fechou só para a home (`cypress/e2e/home.cy.js`).
 *
 * Este módulo **não** é auto-carregado: só `cypress/support/e2e.js` é. Os
 * specs importam as funções explicitamente.
 */

export const HOME_SETTINGS = {
  site_title: 'O Caminhar com Deus (fixture)',
  site_subtitle: 'Reflexões e ensinamentos sobre a fé',
};

export const DICAS_VAZIAS = {
  success: true,
  data: [],
  pagination: { page: 1, limit: 6, total: 0, totalPages: 0 },
};

/**
 * Intercepta as quatro fontes da home. `dicasResponse` aceita um payload
 * (`{ success, data, pagination }`) ou uma resposta estática de erro
 * (`{ statusCode: 500, body: {...} }`) — assim o spec de Dicas não depende da
 * ordem em que os `cy.intercept` foram registrados.
 */
export function stubHomeBaseline(dicasResponse = DICAS_VAZIAS) {
  cy.intercept('GET', '/api/settings', HOME_SETTINGS);
  cy.intercept('GET', '/api/customer/auth', { authenticated: false, customer: null });
  cy.intercept('GET', '/api/dicas*', dicasResponse).as('dicas');
  cy.intercept('GET', '/api/placeholder-image*', {
    statusCode: 200,
    headers: { 'content-type': 'image/svg+xml' },
    fixture: 'placeholder.svg',
  });
  cy.intercept('GET', '/api/posts*', { fixture: 'posts.json' }).as('posts');
}

/**
 * Os cards de Música e Vídeo montam `LazyIframe`, que agenda o iframe (Spotify
 * ou YouTube) assim que entra no viewport e usa thumbnail do YouTube quando ela
 * não vem no payload. Interceptar os hosts mantém o spec offline e determinístico.
 */
export function stubMediaHosts() {
  cy.intercept('https://open.spotify.com/**', { statusCode: 204, body: '' });
  cy.intercept('https://www.youtube.com/**', { statusCode: 204, body: '' });
  cy.intercept('https://img.youtube.com/**', { statusCode: 200, body: '' });
}
