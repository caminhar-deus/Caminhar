/** @jest-environment node */

// `defineConfig` é identidade no Cypress; o mock evita carregar o CLI inteiro
// (e qualquer leitura de `fs`/`process.argv`) ao testar o contrato do config.
jest.mock('cypress', () => ({
  defineConfig: (config) => config,
}));

let mockResolvedBrowser = null;

// O config captura o retorno de `resolveChromeForTesting()` na avaliação do
// módulo; variar o valor exige `jest.resetModules()` antes de cada carga.
jest.mock('../../../scripts/cypress/chrome-for-testing.js', () => ({
  CHROME_FOR_TESTING_VERSION: '158.0.8127.107',
  getChromeForTestingInstallDir: () => '/fake/.cache/chrome-for-testing/158.0.8127.107',
  resolveChromeForTesting: () => mockResolvedBrowser,
}));

function loadConfig() {
  jest.resetModules();
  return require('../../../cypress.config.js').default;
}

describe('cypress.config — Chrome for Testing', () => {
  afterEach(() => {
    mockResolvedBrowser = null;
  });

  test('carrega sem o binário instalado (ferramentas estáticas como o Knip)', () => {
    const config = loadConfig();

    expect(config.defaultBrowser).toBeUndefined();
  });

  test('falha em setupNodeEvents com mensagem orientativa quando o binário não existe', () => {
    const config = loadConfig();

    expect(() => config.e2e.setupNodeEvents()).toThrow(/npm run cypress:install-browser/);
  });

  test('define defaultBrowser e devolve a config quando o binário existe', () => {
    mockResolvedBrowser = '/fake/.cache/chrome-for-testing/158.0.8127.107/chrome-linux64/chrome';

    const config = loadConfig();
    const runtimeConfig = { baseUrl: 'http://localhost:3000' };

    expect(config.defaultBrowser).toBe(mockResolvedBrowser);
    expect(config.e2e.setupNodeEvents({}, runtimeConfig)).toBe(runtimeConfig);
  });
});
