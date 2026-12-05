import { defineConfig } from 'cypress';

import {
  CHROME_FOR_TESTING_VERSION,
  getChromeForTestingInstallDir,
  resolveChromeForTesting,
} from './scripts/cypress/chrome-for-testing.js';

// O Cypress 16.x deprecia o Electron como navegador de teste. O navegador é
// fixado no Chrome for Testing instalado por `npm run cypress:install-browser`
// (ver `scripts/cypress/`). A checagem não roda no carregamento do módulo: o
// `cypress.config.js` também é importado por ferramentas estáticas (o Knip o lê
// para achar os specs), e elas não devem exigir o binário de ~200 MB. O erro
// orientativo é lançado em `setupNodeEvents`, antes de qualquer navegador
// abrir — sem isso o Cypress cairia no Electron (com o aviso de depreciação) ou,
// em `cypress open`, no primeiro navegador que encontrasse.
const chromeForTesting = resolveChromeForTesting();

export default defineConfig({
  projectId: 'kddcrf',

  // Navegador padrão de `cypress run` e `cypress open`. Caminho absoluto: o
  // Cypress resolve por caminho, sem depender de detecção por nome no PATH.
  ...(chromeForTesting ? { defaultBrowser: chromeForTesting } : {}),

  // Timeout padrão para comandos (ms)
  defaultCommandTimeout: 10000,

  // Timeout para requisições (ms)
  requestTimeout: 10000,

  // Timeout para a página carregar (ms)
  pageLoadTimeout: 30000,

  // Quantidade de tentativas em caso de falha
  retries: {
    runMode: 2,
    openMode: 0,
  },

  // Tamanho da viewport para os testes
  viewportWidth: 1280,
  viewportHeight: 720,

  e2e: {
    // A URL base da sua aplicação em desenvolvimento.
    // O Cypress usará isso para comandos como cy.visit('/').
    baseUrl: 'http://localhost:3000',

    // Grava vídeos das execuções de teste (útil para CI).
    video: true,

    // Tira screenshots automaticamente quando um teste falha.
    screenshotOnRunFailure: true,

    // Nota: `allowCypressEnv` foi removido no Cypress 16.0.0 (aqui é 16.5.0)
    // e não pode mais ser declarado — o acesso a `Cypress.env()` no navegador
    // passou a ser bloqueado por padrão.

    // Informa ao Cypress que não há um arquivo de suporte global.
    supportFile: 'cypress/support/e2e.js',

    setupNodeEvents(_on, config) {
      if (!chromeForTesting) {
        throw new Error(
          `Chrome for Testing ${CHROME_FOR_TESTING_VERSION} não encontrado em ${getChromeForTestingInstallDir()}. ` +
            'Rode `npm run cypress:install-browser` antes de executar o Cypress.'
        );
      }

      // Este é o lugar para registrar plugins do Cypress
      // ou tarefas customizadas que rodam no ambiente Node.

      return config;
    },
  },
});
