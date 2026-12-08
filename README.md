# 🏞️ Caminhar com Deus

**Versão:** 1.4.0 | **Engine:** Node.js 24.22.0, npm 11.19.1 | **Stack:** Next.js 16 + React 19

Plataforma web para compartilhamento de conteúdo gospel. Inclui blog com artigos, músicas com integração Spotify, vídeos com integração YouTube, produtos com integração Mercado Livre, sistema administrativo completo, testes automatizados e CI/CD.

---

## Índice

- [Visão Geral do Projeto](#visão-geral-do-projeto)
- [Estrutura do Projeto](#estrutura-do-projeto)
  - [📁 Raiz do Projeto](#-raiz-do-projeto)
  - [🧩 Componentes](#-componentes)
  - [📄 Páginas](#-páginas)
  - [🪝 Hooks](#-hooks)
  - [📚 Biblioteca (lib)](#-biblioteca-lib)
  - [🗄️ Dados](#️-dados)
  - [📋 Exemplos](#-exemplos)
  - [🧪 Testes](#-testes)
  - [🎭 Mocks](#-mocks)
  - [🤖 Testes E2E (Cypress)](#-testes-e2e-cypress)
  - [⚡ Testes de Carga](#-testes-de-carga)
  - [🔧 Scripts](#-scripts)
  - [📐 Decisões de Arquitetura (ADR)](#-decisões-de-arquitetura-adr)
- [Principais Tecnologias](#principais-tecnologias)

---

## Visão Geral do Projeto

O **Caminhar com Deus** é uma aplicação web desenvolvida com Next.js (Pages Router) que serve como plataforma de conteúdo cristão. O projeto conta com:

- **Blog** com artigos e paginação SSR
- **Seção de Músicas** integrada ao Spotify
- **Seção de Vídeos** integrada ao YouTube
- **Seção de Produtos** em duas modalidades: links para Mercado Livre, Shopee e Amazon (Modalidade A) e venda interna com Checkout Transparente via Mercado Pago (Modalidade B)
- **Painel Administrativo** completo com CRUD reutilizável para todos os recursos e Gestão de Vendas
- **Sistema de Autenticação** com JWT e controle de acesso baseado em papéis (RBAC)
- **SEO completo** com Open Graph, Twitter Cards e Schema.org JSON-LD
- **Cache** com Redis (Upstash) + fallback em memória local
- **Backup automatizado** do PostgreSQL com criptografia AES-256-GCM e compressão gzip
- **Testes automatizados** com **272** arquivos de teste Jest (`194` unitários e `75` de integração — incluindo `14` `*.db.test.js` com `115` testes em PostgreSQL real via Testcontainers — além de `3` exemplos/mocks), **7** specs Cypress (**35** cenários E2E) e **38** arquivos de testes de carga (**31** scripts k6 + `7` helpers)
- **CI/CD** com GitHub Actions (5 arquivos de workflow em `.github/workflows/`: lint/cobertura em `pull_request`, `push` para `main` e `workflow_dispatch`, cobertura com PostgreSQL real em `test-db-coverage.yml` nos mesmos gatilhos, E2E isolado do Cypress em `push` para `main` e `workflow_dispatch`, testes de carga e o reutilizável `test-base.yml`)
- **Middlewares de proteção:** Rate limiting, DDoS, Content Security Policy, CORS

---

## Estrutura do Projeto

A pasta [`/docs`](/docs) contém documentos detalhados de análise para cada área do projeto. Abaixo, um resumo de cada tema.

---

### 📁 Raiz do Projeto

**Arquivo:** [`docs/PROJECT_raiz.md`](/docs/PROJECT_raiz.md)

Documentação dos **29 arquivos** na raiz do projeto, agrupados por contexto:

- **Configuração Principal:** `package.json` (**80** scripts, ES Modules), `next.config.js` (headers de segurança e CORS), `next-sitemap.config.js` (sitemap XML + rotas dinâmicas do banco), `proxy.js` (Rate limiting e proteção DDoS com Redis)
- **Testes:** `jest.config.js` (thresholds globais: branches 80%, functions 85%, lines/statements 90%, além de limites por diretório), `jest.config.db.js` (testes com PostgreSQL via Testcontainers), `jest.setup.js`, `jest.teardown.js`, `babel.jest.config.js`, `cypress.config.js`
- **Qualidade:** `eslint.config.js` (Flat Config), `jsconfig.json` (aliases de importação), `knip.json` (análise de código morto)
- **CI/CD:** nenhum arquivo de workflow na raiz — os cinco workflows (`test-coverage.yml`, `test-db-coverage.yml`, `e2e.yml`, `load-tests.yml` e o reutilizável `test-base.yml`) ficam em `.github/workflows/`, único diretório lido pelo GitHub Actions

---

### 🧩 Componentes

**Arquivo:** [`docs/PROJECT_components.md`](/docs/PROJECT_components.md)

Componentes React organizados em 6 categorias:

1. **Admin** — `AdminCrudBase` (CRUD genérico reutilizável com tabela, formulário dinâmico, Drag & Drop, exportação CSV, validação Zod), `AdminDashboard` (cards de estatísticas com cache), `AdminMusicas` (integração Spotify), `AdminVideos` (integração YouTube com preview lazy), `AdminPosts` (slug automático, imagem de capa obrigatória), `AdminProducts` (integração Mercado Livre, Modalidade A), `AdminSales` (Gestão de Vendas — pedidos internos, Mercado Pago e Produtos Internos, Modalidade B), `AdminUsers`/`AdminUsersTab`/`AdminRolesTab`, `AdminAudit` (filtro por data, exportação CSV), `AdminDicas`, `withAdminAuth` (HOC de autenticação), `CacheManager`, `BackupManager`, `IntegrityCheck`, `RateLimitViewer`
2. **Features** — `BlogSection`/`PostCard`, `MusicGallery`/`MusicCard` (player Spotify via LazyIframe), `VideoGallery`/`VideoCard` (player YouTube), `ProductList`/`ProductCard` (carrossel de imagens, lightbox, links ML/Shopee/Amazon), `ContentTabs` (lazy loading com React.lazy), `Testimonials` (carrossel de Dicas do Dia)
3. **Layout** — `Container` (max-width configurável), `Grid` (1-12 colunas responsivo), `Stack` (vertical/horizontal), `Sidebar` (colapsável com localStorage)
4. **Performance** — `ImageOptimized` (wrapper next/image com fallback), `LazyIframe` (IntersectionObserver), `PreloadResources`, `CriticalCSS`
5. **SEO** — `SEOHead` (meta tags, Open Graph, Twitter Cards), `StructuredData` (`ArticleSchema`, `BreadcrumbSchema`, `MusicSchema`, `VideoSchema`, `OrganizationSchema`, `WebsiteSchema`)
6. **UI** — `Button` (6 variantes, ripple), `Input` (addons, clearable), `TextArea` (auto-resize), `Select` (nativo + custom searchable), `Modal` (focus trap, portal), `Toast` (hook useToast), `Alert`, `Badge`, `BaseCard` (slots media/header/content/footer), `Spinner`, `StateMessages`

---

### 📄 Páginas

**Arquivo:** [`docs/PROJECT_pages.md`](/docs/PROJECT_pages.md)

**42 arquivos** no total (37 JavaScript + 5 CSS):

- **Páginas raiz (5):** `_app.js` (Toaster react-hot-toast), `_document.js` (CSS crítico, preconnect, CSP, Google Fonts), `index.js` (hero + ContentTabs + Testimonials), `admin.js` (painel completo com upload e crop de imagens), `design-system.js` (documentação visual dos componentes)
- **API pública (10):** `/api/posts`, `/api/musicas`, `/api/videos`, `/api/products`, `/api/dicas`, `/api/settings`, `/api/status` (health check), `/api/upload-image` (validação com sharp), `/api/placeholder-image`, `/api/cleanup-test-data`
- **API admin (15):** CRUD de posts, músicas, vídeos, produtos, dicas, usuários, cargos; gerenciamento de backups, cache, rate limit; auditoria; integridade; fetch de dados externos (Mercado Livre, Spotify, YouTube)
- **API autenticação (4):** login, logout, check, refresh
- **Blog (2):** `index.js` (listagem SSR com paginação), `[slug].js` (detalhe com SEO, lightbox, compartilhamento)
- **Helper de API (1):** `lib/api/pagination.js` (paginação compartilhada entre as rotas)
- **Estilos globais (5 arquivos CSS):** `styles/globals.css`, `styles/variables.css` (348 CSS Custom Properties dos design tokens), `styles/DesignSystem.module.css`, `styles/Home.module.css`, `blog/Blog.module.css`
- **Design Tokens (11):** cores, tipografia, espaçamentos, bordas, sombras, breakpoints, animações, opacidade, z-index

---

### 🪝 Hooks

**Arquivo:** [`docs/PROJECT_hooks.md`](/docs/PROJECT_hooks.md)

**9 hooks customizados:**

| Hook | Função |
|------|--------|
| `useAuth` | Contexto global de autenticação (user, login, logout) |
| `useAdminAuth` | Autenticação específica do admin com redirect via `next/router` |
| `useAdminCrud` | CRUD reutilizável para painéis admin com paginação e validação |
| `useApiFetch` | Fetch genérico com loading, error, cache e transformação |
| `useTheme` | Tema light/dark com acesso centralizado a design tokens |
| `usePerformanceMetrics` | Monitoramento de Core Web Vitals (LCP, FID, CLS, INP, FCP, TTFB, TBT) |
| `useDebounce` | Hook utilitário de debounce (default 300ms) |
| `useThrottle` | Hook utilitário de throttle (default 300ms) |
| `index.js` | Barrel file que centraliza todas as exportações |

---

### 📚 Biblioteca (lib)

**Arquivo:** [`docs/PROJECT_lib.md`](/docs/PROJECT_lib.md)

**26 arquivos** divididos em 4 grupos:

- **Infraestrutura:** `auth.js` (bcryptjs, JWT, cookies httpOnly, rate limit no login), `cache.js` (Cache-Aside com Redis + memória, Single-Flight, rate limit distribuído), `crud.js` (SQL parametrizado com proteção contra injeção), `db.js` (pool PostgreSQL com lazy init, transações, retry automático), `redis.js` (Upstash Redis com fallback em memória), `logger.js` (logger leve com emojis)
- **API (8 arquivos):** Classes de erro customizadas (10 tipos), middlewares (`composeMiddleware`, `withMethod`, `withAuth`, `withRateLimit`, `withCors`, `withCache`), respostas padronizadas, validação Zod, factory de handlers admin (`createAdminHandler`)
- **Domínio (9 arquivos):** CRUD de posts (full-text search tsvector em português), músicas, vídeos, produtos, dicas, settings, imagens, auditoria, permissões, paginação compartilhada
- **SEO:** `config.js` com siteConfig, schemas JSON-LD, funções utilitárias (canonical, image, breadcrumb, sanitização)

---

### 🗄️ Dados

**Arquivo:** [`docs/PROJECT_data.md`](/docs/PROJECT_data.md)

- **Banco de Dados:** PostgreSQL com 20 tabelas (`users`, `settings`, `images`, `categories`, `tags`, `posts`, `post_categories`, `post_tags`, `musicas`, `videos`, `products`, `customers`, `customer_refresh_tokens`, `orders`, `payment_webhook_events`, `dicas`, `activity_logs`, `refresh_tokens`, `roles`, `_migrations`)
- **26 migrações** versionadas (000 a 026, exceto 010; criação de tabelas, índices TRGM e `recent` para busca e ordenação pública, campos de ordenação, preço `NUMERIC`, unificação de `published`, seed dos cargos padrão `admin`/`user`, vendas internas/clientes da Modalidade B, índices de `customer_refresh_tokens`, `orders.idempotency_key` e timestamps `orders.paid_at`/`orders.cancelled_at`). Estado do banco de desenvolvimento em 08/12/2026: **26 de 26 aplicadas, 0 pendentes** (`npm run migrate:status`)
- **Instalação limpa:** em um banco vazio, `npm run migrate` executa o baseline automaticamente (migração `000-create-base-schema` cria o schema base). Para recriar tabelas de conteúdo do zero, use `npm run db:reset` seguido de `npm run migrate`.
- **Backups:** Dumps PostgreSQL em `data/backups/` com criptografia AES-256-GCM, compressão gzip, hash SHA-256, rotação automática (máx. 10 backups)

---

### 📋 Exemplos

**Arquivo:** [`docs/PROJECT_examples.md`](/docs/PROJECT_examples.md)

**4 arquivos** de exemplo que servem como documentação viva de implementação SEO:

1. **`blog-post-seo-example.js`** — Exemplo completo: SEOHead, ArticleSchema + OrganizationSchema + BreadcrumbSchema, ImageOptimized (LCP), LazyIframe (YouTube), usePerformanceMetrics, microdados Schema.org inline, botões de compartilhamento, fallback de dados
2. **`homepage-seo-example.js`** — SEO para página inicial: OrganizationSchema, WebsiteSchema, PreloadResources, ImageOptimized critical
3. **`musicas-seo-example.js`** — SEO para músicas: MusicSchema, BreadcrumbSchema, LazyIframe (Spotify)
4. **`videos-seo-example.js`** — SEO para vídeos: VideoSchema, BreadcrumbSchema, LazyIframe (YouTube)

---

### 🧪 Testes

**Arquivo:** [`docs/PROJECT_tests.md`](/docs/PROJECT_tests.md)

**282 arquivos de teste** (`315` arquivos `.js` em `tests/` incluindo infraestrutura) organizados em duas categorias:

- **Jest (jsdom):** Testes unitários e de integração com Jest 30 + React Testing Library + node-mocks-http
- **Jest (node):** Testes de integração com PostgreSQL real via Testcontainers

**Infraestrutura de teste:**
- Factories: post, music, video, user (geração de dados)
- Helpers: api (mocks HTTP), auth (tokens JWT), console, crud-test, db-test, render (providers)
- Matchers customizados: toBeISODate, toBeValidJSON, toHaveHeader, toHaveProperties, toHaveStatus
- Mocks: db, auth, cache, fetch, next

**Distribuição:** 75 testes de integração (API pública, admin, autenticação, domínio/BD real com `14` `*.db.test.js` / `118` testes) + 204 testes unitários (componentes, lib, domínio, páginas, scripts, workflows, carga e higiene) + 3 entre exemplos (`tests/examples/`) e mocks (`tests/mocks/`)

---

### 🎭 Mocks

**Arquivo:** [`docs/PROJECT_mocks.md`](/docs/PROJECT_mocks.md)

**2 mocks manuais** do Jest em `__mocks__/`:

1. **`pg.js`** — Mock completo do `pg.Pool` com `mockQuery` singleton, simulação de erros de query/conexão, restauração de implementação — ativo em 16 arquivos de teste
2. **`styleMock.js`** — Mock de arquivos `.css` para CSS Modules, ativado via `moduleNameMapper` no `jest.config.js`; mapeia apenas a classe `skeletonBox` (única classe CSS Module acessada em componentes cobertos por teste — as demais viram `undefined`, inofensivo no React)

---

### 🤖 Testes E2E (Cypress)

**Arquivo:** [`docs/PROJECT_cypress.md`](/docs/PROJECT_cypress.md)

**12 arquivos de teste**, **51 cenários**, distribuídos em páginas/sistemas públicos, listagens (Dicas, Músicas, Vídeos), checkout, conta do visitante, sincronização admin/público, produtos reais e validação responsiva/acessibilidade:

| Arquivo | Cenários | Funcionalidade |
|---------|:--------:|----------------|
| `home.cy.js` | 4 | Página inicial isolada por fixtures (título, cards, loading, erro de settings, visitante) |
| `blog.cy.js` | 3 | Listagem do blog (título, links para posts) |
| `post.cy.js` | 3 | Post individual (título, artigo, botões de compartilhamento; lightbox em `image_zoom`) |
| `dicas.cy.js` | 3 | Dicas do Dia na home (carrossel, paginação, lista vazia, erro) |
| `music.cy.js` | 4 | Aba Músicas (cards, Spotify, busca, vazio, erro) |
| `video.cy.js` | 4 | Aba Vídeos (cards, link canônico, busca, vazio, erro + retry) |
| `navigation.cy.js` | 3 | Navegação entre páginas e acesso admin não autenticado |
| `image_zoom.cy.js` | 12 | Zoom de imagem (lightbox): fluxo principal, casos de borda, responsividade, acessibilidade |
| `checkout.cy.js` | 6 | Checkout transparente Mercado Pago (PIX, cartão de crédito, recusa/boleto) e Minha Conta |
| `design_responsive_a11y.cy.js` | 5 | Design system, responsividade (`375×812`, `768×1024`, `1024×768`, `1440×900`), foco duplo, acessibilidade, `Código de rastreio` e datas em `/minha-conta` |
| `admin_public_sync.cy.js` | 2 | Sincronização admin → site público (dica publicada aparece na home), sem `cy.intercept` |
| `customer_products_real.cy.js` | 2 | Produtos reais (link externo e venda interna) e consulta da conta do visitante, sem `cy.intercept` |

**Suporte:** 6 comandos customizados (`cy.viewportMobile/Tablet` e lightbox helpers), 5 fixtures (`posts.json`, `dicas.json`, `musicas.json`, `videos.json`, `placeholder.svg`) e `support/public-home.js` (baseline da home para os specs de listagens)

**Execução:** antes do primeiro run, instale o navegador com `npm run cypress:install-browser` — o `cypress.config.js` fixa o **Chrome for Testing** (versão pinada em `scripts/cypress/chrome-for-testing.js`, cache em `.cache/`, fora do Git) em `defaultBrowser` e falha com mensagem clara se ele não estiver instalado. Depois, localmente via `npm run test:e2e` (contra o banco de desenvolvimento, com pré-aquecimento pelo hook `precypress:run`) ou `npm run cypress:open` para o modo interativo. A opção **isolada**, `npm run test:e2e:isolated` (`scripts/e2e-isolated.js`), sobe um Postgres descartável via Testcontainers, migra, semeia 4 posts, reaproveita `.next/BUILD_ID` ou compila, serve com `next start` e roda o Cypress propagando o exit code (**51 cenários em 12 specs**, sem tocar o banco de desenvolvimento). No CI, o workflow `.github/workflows/e2e.yml` roda esse comando em `push` para `main` e via `workflow_dispatch` (**sem `pull_request`**, por decisão deliberada de coletar flakiness real antes de cobrir todo PR), subindo `cypress/videos` e `cypress/screenshots` como artefato mesmo em falha (`if: always()`). Detalhes em [`docs/PROJECT_cypress.md`](/docs/PROJECT_cypress.md) (seção "Execução Isolada").

---

### ⚡ Testes de Carga

**Arquivo:** [`docs/PROJECT_load-tests.md`](/docs/PROJECT_load-tests.md)

**31 scripts k6** organizados em 4 categorias + 7 módulos helpers:

| Categoria | Qtd | Descrição |
|-----------|:---:|-----------|
| **Funcionais** | 9 | Health check, cache headers, search content, posts tags, cursor pagination, backup verification, video validation, upload flow, recovery test |
| **Performance** | 16 | Cache warmup/performance, auth flow, create post, pagination, CRUD/carga/filtro/paginação/ordenação de músicas e vídeos |
| **Segurança** | 5 | Login negativo, rate limit, IP spoofing, DDoS search, checkout/webhook Mercado Pago (`mercadopago-security-test.js`) |
| **Stress** | 1 | Stress test combinado (CRUD de vídeos sob até 100 VUs + monitoramento de memória), executado **por último** desde 14/10/2026 — motivo e pendência em [`docs/PROJECT_load-tests.md`](/docs/PROJECT_load-tests.md) |

**Helpers:** config, auth (login JWT), network (IP aleatório), profiles (7 perfis de carga), report (relatórios JSON sanitizados), sleep (pausa aleatória), resource-test-runner (factory pattern para reduzir duplicação CRUD)

**Automação:** Workflow `load-tests.yml` (em `.github/workflows/`) com execução diária às 04:17 UTC (`cron: '17 4 * * *'` — o minuto 17 é deliberado, para fugir do pico do minuto 0), relatórios retidos por 30 dias

---

### 🔧 Scripts

**Arquivo:** [`docs/PROJECT_scripts.md`](/docs/PROJECT_scripts.md)

Inventário detalhado em `docs/PROJECT_scripts.md` (**205** arquivos no diretório `scripts/` incluindo `bench/`):

| Categoria | Qtd | Descrição |
|-----------|:---:|-----------|
| Backup | 5 | `backup.js` (módulo central) + entry points (criar, restaurar, inicializar, ver logs) |
| Seed | 5 | `seed-all.js` (orquestrador) + seeds de posts, músicas, vídeos, produtos |
| Migrações | 29 | `migrate.js` (executor) + 26 migrações versionadas (000 a 026, exceto 010) + 2 utilitários (`seed-migrations-table.js`, `verify-applied.js`) |
| Schemas JSON | 4 | Definições de tabelas (dicas, musicas, posts, videos) para `init-table.js` |
| Inicialização | 4 | `init-table.js`, `init-server.js`, `init-backup.js`, `seed-settings.js` |
| Limpeza | 10 | Banco (clear-db, clear-musicas, clean-load-test-posts), arquivos (clean-orphaned-images, clean-k6-reports), cache, auth locks |
| Diagnóstico | 20 | `check-db-status`, `check-env`, `check-server`, `check-sql-injection`, `validate-schema` + **15** arquivos em `diagnostics/` (`check-github-actions`, `check-jest-console-noise`, `github-actions-helper`, `run-with-log`, `check-model-catalog`, `model-catalog`, `lint-chars`, `lint-workflows`, etc.) |
| Testes de Carga | 4 | Orquestrador Node.js (`run-all-load-tests-sequentially.js`), shell script, geração de relatório k6 |
| Testes E2E | 2 | `warm-routes` (pré-aquecimento de rotas do Cypress) e `e2e-isolated` (Cypress contra Postgres descartável via Testcontainers) |
| Manutenção | 9 | `backup-posts`, `restore-posts`, `clean-k6-videos`, `fix-hero-key`, `video-thumbnails`, `verify-mp-webhook`, `start-webhook-tunnel.sh`, `expire-abandoned-orders`, `check-mp-production-readiness` |
| Utilitários | 9 | Conexão DB, constants, date-format, load-env, cleanup, init-table-utils |

---

### 📐 Decisões de Arquitetura (ADR)

**Arquivo:** [`docs/adr/README.md`](/docs/adr/README.md)

Os `docs/PROJECT_*.md` descrevem **como o projeto está hoje**; os **ADRs** registram **por que** cada decisão técnica importante foi tomada e quais alternativas foram descartadas. Um arquivo Markdown por decisão, versionado no Git, com numeração sequencial, cujo conteúdo não é reescrito depois de aceito (só o campo Status pode mudar).

Decisões já registradas: Pages Router em vez de App Router, PostgreSQL sem ORM, cache em dois níveis, JWT com cookies `httpOnly` e RBAC, estratégia de testes e o gatilho do E2E.

---

## Principais Tecnologias

| Categoria | Tecnologia |
|-----------|-----------|
| **Framework** | Next.js 16 (Pages Router) |
| **Frontend** | React 19 |
| **Backend** | Node.js 24.22.0 (ES Modules) |
| **Banco de Dados** | PostgreSQL |
| **Cache** | Redis (Upstash) + fallback em memória |
| **Autenticação** | JWT + bcryptjs + cookies httpOnly |
| **Validação** | Zod |
| **ORM/Query** | pg (Pool nativo) |
| **Testes Unitários/Integração** | Jest 30 + React Testing Library |
| **Testes E2E** | Cypress 16 |
| **Testes de Carga** | k6 (Grafana Labs) |
| **CI/CD** | GitHub Actions (5 arquivos de workflow em `.github/workflows/`, sendo 1 reutilizável) |
| **Análise Estática** | Knip (código morto), ESLint 10 |
| **SEO** | next-sitemap, Schema.org JSON-LD |

---

> Para informações detalhadas sobre cada área, consulte os documentos correspondentes na pasta [`/docs/`](/docs/).