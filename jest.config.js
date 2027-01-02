/**
 * Jest Configuration - Test Suite Architecture
 * * Configuração otimizada:
 * - Babel lida com ES Modules e JSX.
 * - V8 lida com a cobertura (evita erros de TypeError).
 * - Cobertura desativada por padrão para acelerar o 'npm test'.
 * 
 * Estende jest.config.base.js com propriedades específicas
 * para testes com ambiente jsdom e cobertura.
 */
import baseConfig from './jest.config.base.js';

export default {
  ...baseConfig,

  testEnvironment: 'jsdom',
  testMatch: ['**/*.test.js'],
  // As suítes `*.db.test.js` rodam em `jest.config.db.js` (PostgreSQL real) e
  // aqui se auto-skipam: sem esta exclusão, `npm test` reporta "14 skipped"
  // e um `.skip` acidental some dentro do mesmo contador. O guard de skip real
  // do CI continua sendo `scripts/diagnostics/check-db-suites-ran.js`.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/.audit-worktree/', '\\.db\\.test\\.js$'],
  
  // Usar o provedor V8 evita conflitos com o plugin Istanbul do Babel
  coverageProvider: 'v8',

  // Mantém o processamento de ES Modules e JSX via Babel
  // (transform herdado de baseConfig)

  // CONFIGURAÇÃO DE COBERTURA (Ativada apenas via CLI --coverage)
  collectCoverage: false, 
  collectCoverageFrom: [
    'lib/**/*.js',
    'pages/api/**/*.js',
    'pages/checkout/[id].js',
    'pages/minha-conta.js',
    'pages/entrar.js',
    'pages/admin.js',
    'pages/login.js',
    'proxy.js',
    'instrumentation.js',
    'components/**/*.js',
    'hooks/**/*.js',
    'utils/**/*.js',
    '!utils/empty-browser-module.js',
    '!**/*.test.js',
    '!**/node_modules/**',
    '!**/coverage/**',
    '!**/tests/**'
  ],
  
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],

  // ✅ Threshold mínimo de cobertura com buffer de segurança
  // 'global' vale para o conjunto de todos os arquivos coletados.
  // Cada grupo por diretório (chave terminando em '/') vale para a cobertura
  // AGREGADA dos arquivos daquele diretório, impedindo que uma regressão
  // concentrada em um módulo crítico passe despercebida na média global.
  coverageThreshold: {
    global: {
      branches: 87,
      functions: 94,
      lines: 95,
      statements: 95
    },
    'proxy.js': {
      branches: 90,
      functions: 100,
      lines: 95,
      statements: 95
    },
    'lib/domain/': {
      branches: 82,
      functions: 95,
      lines: 95,
      statements: 95
    },
    'lib/auth/': {
      branches: 85,
      functions: 90,
      lines: 92,
      statements: 92
    },
    'pages/api/admin/': {
      branches: 82,
      functions: 95,
      lines: 90,
      statements: 90
    },
    'pages/api/auth/': {
      branches: 90,
      functions: 95,
      lines: 95,
      statements: 95
    },
    'pages/api/customer/': {
      branches: 85,
      functions: 95,
      lines: 95,
      statements: 95
    },
    'lib/payment/': {
      branches: 80,
      functions: 95,
      lines: 90,
      statements: 90
    },
    'pages/api/webhooks/': {
      branches: 80,
      functions: 95,
      lines: 90,
      statements: 90
    },
    'pages/checkout/[id].js': {
      branches: 80,
      functions: 95,
      lines: 90,
      statements: 90
    },
    'pages/minha-conta.js': {
      branches: 88,
      functions: 95,
      lines: 92,
      statements: 92
    },
    'pages/entrar.js': {
      branches: 80,
      functions: 95,
      lines: 92,
      statements: 92
    },
    'pages/admin.js': {
      branches: 70,
      functions: 70,
      lines: 84,
      statements: 84
    },
    'pages/login.js': {
      branches: 88,
      functions: 95,
      lines: 95,
      statements: 95
    },
    'components/Admin/': {
      branches: 82,
      functions: 85,
      lines: 90,
      statements: 90
    },
    'components/Admin/fields/': {
      branches: 88,
      functions: 95,
      lines: 95,
      statements: 95
    },
    'lib/infra/': {
      branches: 65,
      functions: 80,
      lines: 75,
      statements: 75
    },
    // Ratchet pós-ADR-0062 (scheduler de expiração de pedidos no processo do servidor)
    'lib/maintenance/': {
      branches: 82,
      functions: 95,
      lines: 92,
      statements: 92
    },
    'hooks/': {
      branches: 72,
      functions: 75,
      lines: 80,
      statements: 80
    },
    'utils/': {
      branches: 75,
      functions: 90,
      lines: 90,
      statements: 90
    },
    // Gates por arquivo do contrato MP/checkout/pedidos (AGENTS.md §7.9) e do
    // RBAC central. Ratchet no medido (arredondado para baixo em 10/12/2026);
    // valores < 100 podem subir quando o teste correspondente for ampliado.
    'lib/api/adminCrudHandler.js': { branches: 88, functions: 83, lines: 95, statements: 95 },
    'lib/api/permissions.js': { branches: 100, functions: 100, lines: 100, statements: 100 },
    'lib/domain/orders.js': { branches: 82, functions: 100, lines: 94, statements: 94 },
    'lib/domain/posts.js': { branches: 80, functions: 88, lines: 92, statements: 92 },
    'pages/api/checkout.js': { branches: 88, functions: 100, lines: 98, statements: 98 },
    'pages/api/products.js': { branches: 90, functions: 100, lines: 98, statements: 98 },
    'pages/api/admin/orders.js': { branches: 82, functions: 100, lines: 96, statements: 96 },
    'pages/api/admin/internal-products.js': { branches: 82, functions: 100, lines: 98, statements: 98 },
    'pages/api/customer/orders.js': { branches: 95, functions: 100, lines: 100, statements: 100 },
    'pages/api/webhooks/mercadopago.js': { branches: 85, functions: 100, lines: 94, statements: 94 }
  },

  // Lista de pacotes ESM que precisam ser transformados pelo Babel.
  // Manter atualizada sempre que uma nova dependência ESM pura for adicionada.
  transformIgnorePatterns: [
    '/node_modules/(?!node-mocks-http|@faker-js|url|pg|@upstash/redis|uncrypto)'
  ],
  
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  globalTeardown: '<rootDir>/jest.teardown.js',
  
  moduleNameMapper: {
    ...baseConfig.moduleNameMapper,
    '\\.css$': '<rootDir>/__mocks__/styleMock.js',
  },
  
  cache: true,
  testTimeout: 10000
};