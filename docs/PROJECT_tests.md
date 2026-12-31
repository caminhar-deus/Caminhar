# Análise do Projeto — Testes (`/tests/`)

> **Data:** 24/09/2026
> **Objetivo:** Documentar de forma objetiva, clara e focada todos os arquivos de teste do projeto, descrevendo localização, propósito e funcionalidade de cada um, com base na análise atual dos arquivos.

---

## Sumário

1. [Visão Geral](#1-visão-geral)
2. [Configuração Global](#2-configuração-global)
3. [Infraestrutura de Testes](#3-infraestrutura-de-testes)
4. [Testes de Integração](#4-testes-de-integração)
5. [Testes Unitários](#5-testes-unitários)
6. [Resumo Quantitativo](#6-resumo-quantitativo)

---

## 1. Visão Geral

A pasta `/tests` concentra toda a infraestrutura de testes do projeto **Caminhar** (site/blog cristão com posts, músicas, vídeos, produtos, usuários e configurações). A arquitetura é baseada em **Jest** com `@testing-library/react`, `node-mocks-http` e suporte a testes de integração com **PostgreSQL real via Testcontainers**.

A estrutura é organizada em camadas:

```
tests/
├── setup-env.js                      # Isolamento de process.env (setupFiles compartilhado)
├── setup.js                          # Bootstrap global (jsdom)
├── setup.db.js                       # Bootstrap para banco real (node)
├── global-setup.db.js                # GlobalSetup: container PostgreSQL (Testcontainers)
├── examples/                         # Exemplos/demonstração da arquitetura
├── factories/                        # Fábricas de dados de teste
├── helpers/                          # Utilitários auxiliares
├── matchers/                         # Matchers customizados Jest
├── mocks/                            # Mocks globais reutilizáveis
├── integration/                      # Testes de integração
│   ├── api/                          #   Endpoints de API
│   │   ├── *.test.js                 #     Testes de endpoints públicos e CRUD
│   │   ├── admin/                    #     Endpoints administrativos
│   │   └── auth/                     #     Endpoints de autenticação
│   ├── auth/                         #   Autenticação v1 (legacy)
│   └── domain/                       #   Testes com PostgreSQL real (*.db.test.js)
└── unit/                             # Testes unitários
    ├── *.test.js                     #   Páginas e utilitários
    ├── components/                   #   Componentes React
    │   ├── Admin/                    #     Componentes administrativos
    │   ├── Features/                 #     Componentes de funcionalidades
    │   │   ├── Blog/                 #       Seção de blog e cards
    │   │   ├── ContentTabs/          #       Abas de conteúdo
    │   │   ├── Music/                #       Cards e galeria de músicas
    │   │   ├── Products/             #       Cards, lista e estilos de produtos
    │   │   ├── Testimonials/         #       Depoimentos (carrossel)
    │   │   └── Video/                #       Cards e galeria de vídeos
    │   ├── Layout/                   #     Componentes de layout
    │   ├── Performance/              #     Componentes de performance
    │   ├── SEO/                      #     Componentes de SEO
    │   └── UI/                       #     Componentes de UI
    ├── domain/                       #   Lógica de domínio
    ├── github-workflows/             #   Workflows do GitHub Actions
    ├── hooks/                        #   Hooks React
    ├── lib/                          #   Bibliotecas
    ├── pages/                        #   Páginas (API routes)
    ├── scripts/                      #   Scripts utilitários
    └── tests-hygiene/                #   Higiene de testes, configs e Design System (CSS tokens)
```

---

## 2. Configuração Global

### `tests/setup-env.js`
**Localização:** `/tests/setup-env.js`
**Propósito:** Isolamento prévio de variáveis de ambiente carregado via `setupFiles` em `jest.config.base.js` (compartilhado entre `jest.config.js` e `jest.config.db.js`), executando antes da importação de qualquer módulo da aplicação e de `tests/setup.js`/`tests/setup.db.js`. Força `process.env.NODE_ENV = 'test'` e remove variáveis externas herdadas do shell/ambiente local (`UPSTASH_REDIS_REST_*`, `REDIS_URL`, `ALLOWED_DEV_ORIGINS`, `MP_*` incluindo `MP_LIVE_MODE_CONFIRMED`, `GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `ALLOW_GOOGLE_DEV_BYPASS`, `ML_ACCESS_TOKEN`, `DATABASE_SSL`, `LOG_LEVEL`, `LOG_FILE_PATH`, `DISABLE_RATE_LIMIT`, `TRUST_PROXY`, `UPLOADS_DIR`), preservando `TEST_DATABASE_URL` e `DATABASE_URL` para os testes com PostgreSQL real.

### `tests/setup.js`
**Localização:** `/tests/setup.js`
**Propósito:** Bootstrap central executado antes de todos os testes (ambiente jsdom). Configura polyfills (TextEncoder, TextDecoder, localStorage, matchMedia, IntersectionObserver, ResizeObserver, scrollTo, crypto.randomUUID, URL.revokeObjectURL), React Testing Library (timeout 5s), cleanup automático pós-teste (`afterEach` com `cleanup()`, `jest.clearAllMocks()` e `jest.clearAllTimers()`), e o utilitário global `global.wait()`. A supressão de `console.error`/`console.warn` é estritamente local por teste via `filterConsoleError`/`filterConsoleWarn`/`suppressConsoleError` de `tests/helpers/console.js` ([ADR-0020](adr/0020-supressao-de-console-error-local-por-teste.md); sem wrapper global nem `global.suppressWarnings`). Importa os matchers customizados via `./matchers/index.js` e os polyfills assíncronos de `./helpers/async-polyfills.js`. O polyfill do `IntersectionObserver` simula interseção imediata via `setTimeout` para que iframes com lazy loading sejam renderizados sem interação manual.

### `tests/setup.db.js`
**Localização:** `/tests/setup.db.js`
**Propósito:** Bootstrap específico para testes de integração com banco real (ambiente node). Versão enxuta sem polyfills DOM (localStorage, matchMedia, IntersectionObserver, ResizeObserver). Inclui apenas polyfills de ReadableStream e MessageChannel (necessários para testcontainers), filtro de `console.error` para warnings conhecidos da API (`KNOWN_API_WARNINGS`), matchers customizados e `afterEach` com `jest.clearAllMocks()`.

### `tests/global-setup.db.js`
**Localização:** `/tests/global-setup.db.js`
**Propósito:** GlobalSetup para testes com banco real. Inicializa container PostgreSQL via Testcontainers e disponibiliza a string de conexão via `process.env.TEST_DATABASE_URL`. O container é criado **sem** `.withReuse(true)` — `jest.teardown.js` sempre chama `.stop()`, então reutilizar seria no-op; a justificativa está em `tests/global-setup.db.js` e em `docs/PENDENCIAS_scripts_testes.md`. Se o Docker não estiver disponível, define `TEST_DATABASE_URL = '__docker_unavailable__'` para que os testes sejam ignorados.

---

## 3. Infraestrutura de Testes

### 3.1 Factories (`/tests/factories/`)

| Arquivo | Propósito | Funcionalidades |
|---------|-----------|-----------------|
| `base.js` | Núcleo do sistema de factories | `createBaseFactory(defaultsGenerator)` abstrai contador incremental, `.list(n, overrides, mapFn)`, `.resetId()` e `generateTimestamp(daysAgo)` |
| `index.js` | Barrel file | Reexporta `createBaseFactory`, `postFactory`, `musicFactory`, `videoFactory`, `userFactory` |
| `post.js` | Dados de posts do blog | `postFactory`, `draftPostFactory`, `publishedPostFactory`, `createPostInput`, `updatePostInput` |
| `music.js` | Dados de músicas | `musicFactory`, `unpublishedMusicFactory`, `publishedMusicFactory`, `invalidSpotifyMusicFactory`, `createMusicInput`, `updateMusicInput`, `detailedMusicFactory`, `generateSpotifyUrl` |
| `video.js` | Dados de vídeos do YouTube | `videoFactory`, `unpublishedVideoFactory`, `publishedVideoFactory`, `invalidYoutubeVideoFactory`, `createVideoInput`, `updateVideoInput`, `embeddableVideoFactory`, `generateYoutubeUrl`, `extractYoutubeId` |
| `user.js` | Dados de usuários | `userFactory`, `adminFactory`, `regularUserFactory`, `userFactory.withHash` (async), `createUserInput`, `loginInput`, `jwtPayloadFactory`, `invalidUserInput` |

### 3.2 Helpers (`/tests/helpers/`)

| Arquivo | Propósito | Funcionalidades |
|---------|-----------|-----------------|
| `index.js` | Barrel file | Reexporta `api.js`, `render.js`, `auth.js`, `console.js`, `crud-test.js` |
| `api.js` | Utilitários de API HTTP | `createApiMocks`, `createGetRequest`, `createPostRequest`, `createPutRequest`, `createDeleteRequest`, `createPatchRequest`, `executeHandler`, `createWebhookPayload`, `createAuthRequest`, `createCookieAuthRequest`, `getResponseBody` |
| `auth.js` | Utilitários de autenticação | `createAuthToken`, `createExpiredToken`, `createInvalidToken`, `decodeToken`, `isValidToken`, `mockAuthenticatedUser`, `mockAuthenticatedAdmin`, `hashPassword`, `verifyPassword`, `createMockAuthMiddleware`, `mockAuthLib`, `clearAuthCookies`, `createBearerHeader`, `createAuthCookie`, `defaultTokenPayload`, `adminTokenPayload` |
| `console.js` | Supressão controlada de console | `suppressConsoleError()`, `filterConsoleError(suppressList)`, `mockGlobalFetch()`, `createConfirmSpy(defaultValue)` |
| `crud-test.js` | Abstração de testes CRUD de API | `testPublicGetEndpoint` (com opção `skipMethodNotAllowed`), `testAdminCrudEndpoint`, `testAdminGetEndpoint` |
| `db-test.js` | Testes com PostgreSQL real | `isDockerAvailable()`, `createTestDb()`, `applyMigrations()`, `withTransaction(pool)`, `truncateAll(pool)` |
| `render.js` | Renderização de componentes React | `renderWithProviders`, `renderWithRouter`, `renderWithAuth`, `renderWithToast`, `testLoadingState`, `testErrorState`, `resizeWindow`, `setMobileViewport`, `setTabletViewport`, `setDesktopViewport`, `waitForAnimation`, `clickAndWait`, `fillForm`, `clearForm` |
| `async-polyfills.js` | Polyfills assíncronos | `setupAsyncPolyfills()` — ReadableStream e MessageChannel, idempotente |

### 3.3 Matchers Customizados (`/tests/matchers/`)

| Arquivo | Matcher | Propósito |
|---------|---------|-----------|
| `index.js` | — | Barrel file que importa todos os matchers |
| `toHaveStatus.js` | `toHaveStatus(status)` | Verifica status HTTP de respostas (node-mocks-http, fetch Response, http.ServerResponse) |
| `toBeValidJSON.js` | `toBeValidJSON(expected?)` | Verifica se a resposta contém JSON válido, opcionalmente com dados específicos |
| `toHaveHeader.js` | `toHaveHeader(name, value?)` | Verifica existência/valor de headers HTTP |
| `toBeISODate.js` | `toBeISODate()` / `toBeValidDate()` | Verifica formato ISO 8601 e validade de datas |
| `toHaveProperties.js` | `toHaveProperties(properties)` | Verifica se um objeto possui todas as propriedades listadas |

### 3.4 Mocks (`/tests/mocks/`)

| Arquivo | Propósito | Funcionalidades |
|---------|-----------|-----------------|
| `index.js` | Barrel file | Reexporta `next.js`, `fetch.js`, `db.js`, `cache.js`, `db-module.js` |
| `next.js` | Mocks do Next.js | `mockUseRouter`, `mockNextImage`, `mockNextLink`, `mockNextHead`, `mockNextScript`, `mockNextDynamic`, `mockGetServerSideProps`, `mockGetStaticProps`, `mockGetStaticPaths`, `mockNextHeaders`, `mockNextCookies` |
| `next-setup.js` | Setup automático de mocks do Next.js | Centraliza `jest.mock()` para `next/router`, `next/navigation`, `next/image`, `next/link`, `next/head`, `next/script`, `next/dynamic`, `next/headers`, `next/server` |
| `next.test.js` | Teste de sanidade dos mocks do Next.js | Verifica que os mocks de `next/router`, `next/navigation`, `next/image`, `next/link`, `next/head`, `next/script`, `next/headers` funcionam corretamente |
| `fetch.js` | Mocks de requisições fetch | `mockFetch`, `mockFetchSuccess`, `mockFetchError`, `mockFetchNotFound`, `mockFetchUnauthorized`, `mockFetchServerError`, `mockFetchNetworkError`, `mockFetchWithRoutes`, `mockFetchSequence`, `fetchDelay`, `setupFetchMock`, `clearFetchMock`, `fetchWasCalledWith`, `getLastFetchCall` |
| `db.js` | Mocks de operações de banco | `mockQuery`, `mockQueryOne`, `mockQueryMany`, `mockQueryError`, `mockInsert`, `mockUpdate`, `mockDelete`, `mockTransaction`, `mockPool`, `queryWasCalledWith`, `getQueryParams`, `mockPaginatedResult`, `clearQueryMocks`, `mockQuerySequence` |
| `cache.js` | Mocks de cache (Redis/memória) | `mockCacheModule(overrides)`, `resetCacheMocks(cacheMock)` |
| `db-module.js` | Mock centralizado de `lib/infra/db.js` | `mockDb(overrides)`, `mockDbError(error)`, `resetDbMocks(dbMock)` |

### 3.5 Examples (`/tests/examples/`)

| Arquivo | Propósito |
|---------|-----------|
| `simple-test.test.js` | Demonstração da arquitetura: uso de factories, helpers de API/auth, matchers customizados e mocks |
| `component-example.test.js` | Exemplo completo de teste de componente React: renderização, interações, estados de loading/erro, responsividade, router, autenticação e fetch mockado |

---

## 4. Testes de Integração

### 4.1 API Endpoints (`/tests/integration/api/`)

Testes de endpoints públicos e CRUD de recursos. Usam `node-mocks-http` + mocks de domínio/cache/auth.

| Arquivo | Propósito |
|---------|-----------|
| `audit.test.js` | Testa `logActivity` do domínio de auditoria (INSERT em activity_logs) |
| `cleanup-test-data.test.js` | Testa limpeza de dados de teste (inclui supressão e validação do log de erro esperado em falha de banco) |
| `dicas.test.js` | CRUD de dicas (paginação: 400 para parâmetros inválidos e `page`/`limit` explícitos) |
| `login.test.js` | Fluxo de login público (rate limit, autenticação, cookies) |
| `musicas.create.test.js` | Criação de músicas (handler simulado) |
| `musicas.delete.test.js` | Exclusão de músicas (handler simulado) |
| `musicas.flow.test.js` | Fluxo completo de músicas (handler real `pages/api/admin/musicas`) |
| `musicas.integration.test.js` | Integração de músicas (segurança: `WHERE publicado = true`) |
| `musicas.pagination.test.js` | Paginação de músicas (handler simulado) |
| `musicas.test.js` | CRUD principal de músicas (handler real `pages/api/musicas`, `testPublicGetEndpoint`) |
| `musicas.update.test.js` | Atualização de músicas (handler simulado) |
| `placeholder-image.test.js` | Imagem de placeholder (hero/banner) sem cache em memória do filename (reflete trocas imediatas do banco), fallbacks (disco e SVG), `HEAD` sem corpo com `Content-Length`, rate limit `429`, revalidação `304` (`If-None-Match`) e validação estilo `ServerResponse` (`buildNodeLikeRes()`) garantindo retorno `undefined` (`PA-02`) |
| `posts.create.api.test.js` | Criação de posts (handler simulado) |
| `posts.delete.test.js` | Exclusão de posts (handler simulado) |
| `posts.flow.test.js` | Fluxo completo de posts (upload, criação, listagem) |
| `posts.general.test.js` | Testes gerais de posts (handler real com `testPublicGetEndpoint`) |
| `posts.integration.test.js` | Integração de posts (handler real `pages/api/posts`) |
| `posts.test.js` | CRUD principal de posts (usa `testPublicGetEndpoint` com `skipMethodNotAllowed`) |
| `posts.update.api.test.js` | Atualização de posts (handler simulado) |
| `products.test.js` | CRUD de produtos (paginação pública e admin: 400 para parâmetros inválidos e repasse de `page`/`limit` ao domínio) |
| `settings.general.test.js` | Testes gerais de configurações |
| `settings.test.js` | CRUD de configurações (handler real com autenticação) |
| `stats.test.js` | Estatísticas (contagens de usuários, posts, etc.) + RBAC (deny/allow por permissão) |
| `status.test.js` | Endpoint `/api/status` (health check do banco) |
| `upload-image-disk.test.js` | Upload com `formidable`, `fs` e `sharp` reais: grava em disco, a URL emitida é servida com 200, e os gates rejeitam sem deixar resíduo — 413 por tamanho, 400 por dimensão acima de 1920px e 400 por conteúdo que não é imagem (o gate real contra payload forjado, já que o `mimetype` é controlado pelo cliente) |
| `upload-image.test.js` | Upload de imagem (formidable, fs e sharp mockados) — inclui os caminhos de erro: 413 por tamanho, 500 por parse genérico |
| `videos.create.api.test.js` | Criação de vídeos (handler simulado) |
| `videos.delete.test.js` | Exclusão de vídeos (handler simulado) |
| `videos.flow.test.js` | Fluxo completo de vídeos (handler real `pages/api/admin/videos`) |
| `videos.integration.test.js` | Integração de vídeos (segurança: `WHERE publicado = true`) |
| `videos.pagination.api.test.js` | Paginação de vídeos (handler real, mocks de domínio/cache) |
| `videos.test.js` | CRUD principal de vídeos (supressão e validação do log de erro esperado no caminho 500) |

### 4.2 API Administrativa (`/tests/integration/api/admin/`)

Testes de endpoints administrativos com autenticação.

| Arquivo | Propósito |
|---------|-----------|
| `audit.test.js` | Auditoria administrativa (permissões, logs) |
| `backups.test.js` | Gerenciamento de backups (listar, criar, restaurar) + RBAC (deny/allow por permissão) |
| `cache.test.js` | Gerenciamento de cache (limpar, métricas) |
| `dicas.test.js` | CRUD admin de dicas (supressão e validação do log de erro esperado no caminho 500) + RBAC (deny/allow por permissão) |
| `fetch-ml.test.js` | Fetch de dados do Mercado Livre + RBAC (deny/allow por permissão) |
| `fetch-spotify.test.js` | Fetch de dados do Spotify + RBAC (deny/allow por permissão) |
| `fetch-youtube.test.js` | Fetch de dados do YouTube + RBAC (deny/allow por permissão) |
| `integrity.test.js` | Verificação de integridade do sistema (banco, storage, backup, cache) + RBAC (deny/allow por permissão) |
| `musicas.test.js` | CRUD admin de músicas (POST/GET/PUT/DELETE com `testAdminCrudEndpoint`) + RBAC (deny/allow por permissão) |
| `posts.test.js` | CRUD admin de posts (POST/GET/PUT/DELETE com `testAdminCrudEndpoint`) |
| `rate-limit.test.js` | Rate limiting (`18` cenários: IPs bloqueados em rotas admin `backup`/`user` e `posts:list` vs `search`, IPv6, cache de 15s + invalidação em `POST`, normalização `::ffff:` na whitelist, remoção exata de IPv6, CSV, erros `400`/`501`/`503`) + RBAC (deny/allow por permissão) |
| `roles.test.js` | Gerenciamento de roles (CRUD com permissões) |
| `users.create.test.js` | Criação de usuários |
| `users.test.js` | CRUD de usuários |
| `videos.test.js` | CRUD admin de vídeos (inclui `reorderVideos`, fallback de validação com `fieldErrors` vazio) |

### 4.3 Autenticação (`/tests/integration/api/auth/`)

| Arquivo | Propósito |
|---------|-----------|
| `check.test.js` | Verificação de autenticação (GET, token válido/inválido) |
| `login.test.js` | Login (rate limit, refresh token, cookies) |
| `logout.test.js` | Logout (revogação do refresh token no banco via cookie e limpeza dos cookies `token` e `refreshToken`) |
| `refresh.test.js` | Renovação de access token via refresh token (cookie/body) |

### 4.4 Autenticação v1 (`/tests/integration/auth/`)

| Arquivo | Propósito |
|---------|-----------|
| `auth.test.js` | Testes de autenticação v1 (legacy - login simulado, middleware `withAuth`) |

### 4.5 Domínio com Banco Real (`/tests/integration/domain/`)

Testes de integração com PostgreSQL real via Testcontainers (`15` arquivos `*.db.test.js`, **`127` testes** cobrindo todas as `19/19` tabelas de `EXPECTED_SCHEMA`).

| Arquivo | Propósito |
|---------|-----------|
| `admin-stats.db.test.js` | As `7` queries `COUNT(*) FILTER` de `/api/admin/stats` em banco real (`6` pedidos cobrindo `ticket`/`boleto`/`bolbradesco`, `awaiting_payment` e `cancelled`) (`1` teste) |
| `audit.db.test.js` | `logActivity` sobre a tabela `activity_logs` com `entity_id` `BIGINT` (`2` testes) |
| `auth-refresh.db.test.js` | Ciclo completo de `refresh_tokens`, `users` e `roles.permissions` em `lib/auth/auth.js` (`3` testes) |
| `categories.db.test.js` | Operações de `categories` e `post_categories` (`name ASC`, `slug UNIQUE`, `ON DELETE CASCADE`) (`4` testes) |
| `customers.db.test.js` | Clientes/visitantes (`customers`, migração `023`, `google_id`, `address_json`, constraints) (`8` testes) |
| `dicas.db.test.js` | `getPaginatedDicas` (`id ASC`, busca `ILIKE`, defaults da tabela `dicas`) (`2` testes) |
| `images.db.test.js` | `saveImage` (`images`, FK opcional `user_id`, validação Zod) (`2` testes) |
| `maintenance.db.test.js` | `runExpireAbandonedOrders` (`lib/maintenance/expire-orders.js`) em PostgreSQL real: contenção do advisory lock `724001336` entre 2 `pg.Pool` distintos (`{ skipped: true, reason: 'lock_not_acquired' }`), liberação garantida em exceção e invalidação seletiva `products:*` (`3` testes) |
| `musicas.db.test.js` | Operações de músicas com banco real (`create`, `update`, `delete`, constraints) (`19` testes) |
| `orders.db.test.js` | Pedidos e webhooks (`orders`, `payment_webhook_events`, `FOR UPDATE`, reserva/devolução de estoque, idempotência, `claimOrderForRefund`/`releaseOrderRefundClaim`, filtro unificado `ticket`/`boleto`/`bolbradesco`, lookup de chargeback por `mp_transaction_id`, expiração fail-closed para órfão sem `mp_payment_id` e com cancelamento no gateway/`mp_payload`, `admin_cancelled_without_api_refund`, integridade financeira `financial_mismatch` e propagação de metadados em `createInternalOrder`, atomicidade via `SAVEPOINT`) (`15` testes) |
| `permissions.db.test.js` | Fronteira `roles.permissions` (`TEXT` JSON normalizado por `getRolePermissions`) (`3` testes) |
| `posts.db.test.js` | Operações de posts com banco real (`full-text search`, transações e smoke test de `tags` `UNIQUE(slug)` + `post_tags` `ON DELETE CASCADE`) (`16` testes) |
| `products.db.test.js` | Operações de produtos com banco real (paginação, filtros, modalidades, `LOWER(BTRIM(category))`, preservação de `shipping_type`/`shipping_cost`/`stock` em `PUT` parcial) (`19` testes) |
| `settings.db.test.js` | Operações de configurações com banco real (`json_object_agg`) (`11` testes) |
| `videos.db.test.js` | Operações de vídeos com banco real (validação de URL) (`19` testes) |

---

## 5. Testes Unitários

### 5.1 Páginas e Utilitários (`/tests/unit/` — raiz)

| Arquivo | Propósito |
|---------|-----------|
| `[slug].test.js` | Testa a página de post individual (BlogPost) — renderização, compartilhamento, imagem |
| `clean-test-db.test.js` | Testa o script de limpeza de banco de dados de teste |
| `index.test.js` | Testa a página do Blog (BlogIndex) — lista de posts e estado vazio |
| `instrumentation.test.js` | Testa o hook `register()` de `instrumentation.js`: liga o agendador só no runtime `nodejs` e fora de `NEXT_RUNTIME` de build/edge, com guarda `NEXT_RUNTIME` |
| `proxy.test.js` | Testa o middleware global `proxy.js` (`config.matcher`, rotas ignoradas, `/api/auth/login`, `TRUST_PROXY`, `UNKNOWN_IP`, resposta `429` e ramo defensivo `untrustedForwarded`) |
| `settings.cache.test.js` | Testa integração de cache da API de configurações (cache miss/hit/invalidação) |
| `videos.validation.test.js` | Testa validação de vídeos (limite de caracteres, vídeo inexistente, extração de mensagem de validação via `getValidationMessage`) |

### 5.2 Componentes de Admin (`/tests/unit/components/Admin/`)

| Arquivo | Propósito |
|---------|-----------|
| `AdminAudit.test.js` | Painel de auditoria: logs, paginação, filtro, exportação CSV, tratamento de 401 |
| `AdminCrudBase.test.js` | Base CRUD: renderização, toggle booleano, estados de loading/erro, fluxo de exclusão com confirmação em 1 clique; reordenação com falha (toast de erro e reversão da ordem), atualização otimista e reversão do toggle, validação customizada (com e sem schema Zod), cancelamento da exclusão pelo botão Cancelar do modal e contagem no singular |
| `AdminDashboard.test.js` | Dashboard: estatísticas, permissões, cache em sessionStorage |
| `AdminDicas.test.js` | CRUD de dicas |
| `AdminMusicas.test.js` | CRUD de músicas |
| `AdminPosts.test.js` | CRUD de posts |
| `AdminProducts.test.js` | CRUD de produtos (formatação de preço, checkbox) |
| `AdminRolesTab.test.js` | Gerenciamento de roles |
| `AdminUsers.test.js` | CRUD de usuários |
| `AdminUsersTab.test.js` | Aba de usuários |
| `AdminVideos.test.js` | CRUD de vídeos (iframe embed) |
| `ImageUploadField.test.js` | Campo de upload de imagem (toast.error, onUpload) |
| `index.test.js` | Barrel de Admin |
| `TextAreaField.test.js` | Campo de textarea (normalização de `value` nulo para string vazia, mantendo o campo controlado) |
| `TextField.test.js` | Campo de texto (mesma normalização de `value` nulo do `TextAreaField`) |
| `ToggleField.test.js` | Campo toggle |
| `UrlField.test.js` | Campo de URL |
| `withAdminAuth.test.js` | HOC de autenticação admin (com AuthProvider real) |

#### Managers (`/tests/unit/components/Admin/Managers/`)

| Arquivo | Propósito |
|---------|-----------|
| `BackupManager.test.js` | Gerenciador de backups (Modal de confirmação) |
| `CacheManager.test.js` | Gerenciador de cache (Modal de confirmação) |

#### Tools (`/tests/unit/components/Admin/Tools/`)

| Arquivo | Propósito |
|---------|-----------|
| `IntegrityCheck.test.js` | Verificação de integridade do sistema (banco, cache, armazenamento, backup e sistema): estados de erro e retry, resposta sem JSON, 401, refresh manual e auto-refresh de 30s |
| `RateLimitViewer.test.js` | Visualizador de rate limit: IPs bloqueados, whitelist, auditoria com busca/paginação, estados de erro, 401 em todas as rotas, refresh manual e auto-refresh de 15s (microtasks do auto-refresh aguardadas dentro de `await act`; 401 com `console.error` suprimido por `suppressConsoleError`) |

### 5.3 Componentes de Funcionalidades (`/tests/unit/components/Features/`)

#### Blog (`/tests/unit/components/Features/Blog/`)

| Arquivo | Propósito |
|---------|-----------|
| `BlogSection.test.js` | Seção de blog (renderização, fetch de posts, loading) |
| `PostCard.test.js` | Card de post (renderização, categorias, data) |

#### ContentTabs (`/tests/unit/components/Features/ContentTabs/`)

| Arquivo | Propósito |
|---------|-----------|
| `ContentTabs.test.js` | Abas de conteúdo (mock dos componentes filhos Blog/Music/Video/Products) |
| `index.test.js` | Barrel de ContentTabs (snapshot das exportações) |

#### Music (`/tests/unit/components/Features/Music/`)

| Arquivo | Propósito |
|---------|-----------|
| `MusicCard.test.js` | Card de música (iframe Spotify, abertura em nova aba) |
| `MusicGallery.edge.test.js` | Galeria de músicas (edge cases): objeto sem `data` (fallback vazio), erro de rede, array plano com paginação calculada, `pagination` anidado e resposta nula (fallback seguro) |
| `MusicGallery.test.js` | Galeria de músicas: render com loading, erro com reintento, lista vazia, busca por término (contador de resultados, debounce 300ms), limpar busca ("✕"), ordenação (sort na URL), paginação Anterior/Próxima e busca sem resultados ("Limpar busca") |

#### Products (`/tests/unit/components/Features/Products/`)

| Arquivo | Propósito |
|---------|-----------|
| `ProductCard.test.js` | Card de produto (preço formatado, imagens, parseImages; ícones de compra/link externo com `aria-hidden`/`focusable`) |
| `ProductList.test.js` | Lista de produtos: render, estados de loading/erro/vazio, busca e filtros de preço (min/max na URL), limpar filtros, ordenação por position/ID, paginação (Anterior/Próxima, faixa > 5 páginas, loading overlay com fake timers) |
| `styles.test.js` | Estilos compartilhados de Products (`inputStyle` com whitelist/fallback seguro e `buttonBaseStyle`) |

#### Testimonials (`/tests/unit/components/Features/Testimonials/`)

| Arquivo | Propósito |
|---------|-----------|
| `index.test.js` | Depoimentos (carrossel; seção oculta quando a API não retorna dicas — sem fallback estático) |

#### Video (`/tests/unit/components/Features/Video/`)

| Arquivo | Propósito |
|---------|-----------|
| `VideoCard.test.js` | Card de vídeo (mock de LazyIframe) |
| `VideoGallery.test.js` | Galeria de vídeos (mock de VideoCard, fetch, paginação) |

### 5.4 Componentes de Layout (`/tests/unit/components/Layout/`)

| Arquivo | Propósito |
|---------|-----------|
| `Container.test.js` | Container com subcomponentes Section/Article; tamanho via `utils/cssClass.js` sem classe-lixo p/ chave-protótipo |
| `Grid.test.js` | Grid, Item, Auto e Responsive (`26` casos): defaults sem variáveis responsivas, `rowGap`/`columnGap`/`className`/props, `responsive` booleano e objeto parcial (cascata + `columns` como fallback), endurecimento de fallback inválido/`0`/`'abc'`, `null` como ausente (`responsive`/`columns`), merge de `style` (consumidor vence por propriedade, `--cols-*`/`--min-width` preservados), `--min-width` padrão/preset `1/2/3/4/5`, prova de classes em 2 camadas (mock local Proxy por gerador + lista programática dos `73` nomes do domínio em `Grid.module.css`) |
| `index.test.js` | Barrel de Layout (snapshot das exportações) |
| `Sidebar.test.js` | Sidebar: largura/posição por guard `Object.hasOwn` + `utils/cssClass.js` (sem CSS var/classe-lixo p/ chave-protótipo), SVGs com `aria-hidden`/`focusable` |
| `Stack.test.js` | Stack: direção via `utils/cssClass.js` sem classe-lixo p/ chave-protótipo |

### 5.5 Componentes de Performance (`/tests/unit/components/Performance/`)

| Arquivo | Propósito |
|---------|-----------|
| `CriticalCSS.test.js` | CSS crítico (fallback padrão, alinhamento canônico de fallbacks/foco duplo/`.skip-link`/`prefers-reduced-motion`, remoção) |
| `ImageOptimized.test.js` | Imagem otimizada |
| `index.test.js` | Barrel de Performance (snapshot das exportações) |
| `LazyIframe.test.js` | Iframe com lazy loading (IntersectionObserver, teclado `Enter`/`Espaço`, `aria-hidden` no overlay e ausência de hexes inline) |
| `PreloadResources.test.js` | Pré-carregamento de recursos |

> **Convenção (jsdom ≥ 31):** ao verificar valores CSS que contenham `url()` relativa, leia a
> **declaração inline** (`element.style.backgroundImage`): o `toHaveStyle` compara com o
> `getComputedStyle`, e o jsdom 31 resolve `url()` relativo contra `document.baseURI`
> (`http://localhost/` no Jest), como o navegador — o esperado montado pelo jest-dom continua
> relativo e a comparação falha. Não é defeito do componente. Foi o que quebrou
> `LazyIframe.test.js` no bump para `jsdom@31.0.1` (histórico do override em
> `docs/PROJECT_raiz.md` §6.2).

### 5.6 Componentes de SEO (`/tests/unit/components/SEO/`)

| Arquivo | Propósito |
|---------|-----------|
| `ArticleSchema.test.js` | Schema.org Article |
| `BreadcrumbSchema.test.js` | Schema.org Breadcrumb |
| `Head.test.js` | Head do Next.js |
| `index.test.js` | Barrel de SEO (snapshot das exportações) |
| `MusicSchema.test.js` | Schema.org Music |
| `OrganizationSchema.test.js` | Schema.org Organization |
| `VideoSchema.test.js` | Schema.org Video |
| `WebsiteSchema.test.js` | Schema.org Website |

### 5.7 Componentes de UI (`/tests/unit/components/UI/`)

| Arquivo | Propósito |
|---------|-----------|
| `Alert.test.js` | Alerta: status herdado de protótipo (`constructor`/`__proto__`) com fallback `info` sem crash/`console.error`, precedência do prop `icon`, SVGs decorativos com `aria-hidden`/`focusable` e classes dinâmicas via `utils/cssClass.js` sem classe-lixo |
| `Badge.test.js` | Badge: posição por `positionMap` com guard `Object.hasOwn` e variante/tamanho via `utils/cssClass.js` (sem classe-lixo p/ chave-protótipo) |
| `Button.test.js` | Botão: variantes/tamanho via `utils/cssClass.js` sem classe-lixo p/ chave-protótipo |
| `Card.test.js` | Card (inclui contrato estático de `.mediaImage` em `BaseCard.module.css` para mídia em string; variante/tamanho do `BaseCard` via `utils/cssClass.js`) |
| `icons.test.js` | Ícones `AppIcon`/`defaultIcons`: atributos do padrão visual, fallback `info` para nome inválido/ausente e para os `12` nomes herdados de `Object.prototype`, `aria-hidden`/`focusable` nos `4` `defaultIcons`, `size`/`className`/props, identidade do export default e renderização dos `36` nomes de `ICON_PATHS` |
| `index.test.js` | Barrel de UI (snapshot das exportações) |
| `Input.test.js` | Campo de entrada: renderização com label/required/addons, helperText/errorMessage, `handleChange` (modo controlado e não controlado), botão de limpar (`clearable` com valor), `handleClear` com `onClear`/`onChange`; SVGs limpar/erro com `aria-hidden`/`focusable` e classes via `utils/cssClass.js` |
| `ImageLightbox.test.js` | Lightbox de imagem: navegação anterior/próxima e fechar; SVGs decorativos de navegação com `aria-hidden`/`focusable` |
| `Modal.test.js` | Modal (preventScroll com classe CSS); SVG de fechar com `focusable="false"` e tamanho via `utils/cssClass.js` |
| `Select.test.js` | Campo de seleção: modo custom (searchable/clearable) com dropdown (clique, teclado Enter/Escape, clique-fora), busca com debounce de 300ms, limpar seleção (`onClear`/`onChange`), valor controlado/defaultValue com `aria-selected`; modo nativo com `disabled`, foco, `aria-invalid`/`aria-describedby` e erro/helper |
| `Spinner.test.js` | Spinner de carregamento: variante/tamanho/cor via `utils/cssClass.js` sem classe-lixo p/ chave-protótipo |
| `StateMessages.test.js` | Estados padronizados: `ErrorMessage` (mensagem + SVG com `aria-hidden`/`focusable`), `EmptyMessage`, `LoadingMessage` (allowlist de variante) |
| `TextArea.test.js` | Campo de textarea (autoResize, contador de caracteres); SVG de erro com `focusable` e tamanho via `utils/cssClass.js` |
| `Toast.test.js` | Notificações toast: status herdado de protótipo com fallback `info` e `srOnly` seguro como texto, SVGs decorativos com `aria-hidden`/`focusable`, `exitMap` com guard e classes via `utils/cssClass.js` (sem classe-lixo), contrato CSS do fechar `44px` |

### 5.8 Componentes Gerais (`/tests/unit/components/`)

| Arquivo | Propósito |
|---------|-----------|
| `Header.test.js` | Cabeçalho do site |
| `SeoPerformance.test.js` | Integração SEO + Performance |

### 5.9 Domínio (`/tests/unit/domain/`)

| Arquivo | Propósito |
|---------|-----------|
| `posts.test.js` | Lógica de domínio de posts (full-text search, `createPost`, `updatePost` e sincronização de `category_ids` com `transaction` própria ou `options.client` externo) |
| `settings.test.js` | Lógica de domínio de configurações (json_object_agg) |
| `videos.test.js` | Lógica de domínio de vídeos (ILIKE, createRecord) |

### 5.10 Hooks (`/tests/unit/hooks/`)

| Arquivo | Propósito |
|---------|-----------|
| `useAdminCrud.test.js` | Hook de CRUD admin — regressão do `handleDelete`: `DELETE` com `Content-Type: application/json` e corpo `{ id }`, `onConfirmDelete(id)` e aborto quando a confirmação resolve `false` |
| `usePerformanceMetrics.test.js` | Hook e helpers de métricas Web Vitals (`getRating`, `formatMetric`, cache de `60s`/`5%`, limite de `50` itens no histórico, `navigator.connection`/`deviceMemory`, `sendBeacon`/`fetch`, `longtask` TBT, URLs malformadas e ausência/erro de `PerformanceObserver`) |

### 5.11 Lib (`/tests/unit/lib/`)

| Arquivo | Propósito |
|---------|-----------|
| `auth.test.js` | Módulo de autenticação (hash, JWT, cookies, middleware, refresh token não persistido) |
| `cache.test.js` | Módulo de cache (L1 memória, L2 Redis, rate limit) |
| `crud.test.js` | Módulo CRUD |
| `db.test.js` | Módulo de banco (pool, closeDatabase) |
| `middleware.test.js` | Middleware |
| `redis.test.js` | Módulo Redis (getRedisInstance) |

#### Lib/API (`/tests/unit/lib/api/`)

| Arquivo | Propósito |
|---------|-----------|
| `adminCrudHandler.test.js` | Wrapper `createAdminCrudHandler` (`4` testes): delegação de handler, retorno direto e captura `try/catch` fail-closed para HTTP `500` sem expor `error.message` |
| `errors.test.js` | Tratamento de erros |
| `index.test.js` | Barrel de API |
| `middleware.test.js` | Middleware de API (rate limit) |
| `response.test.js` | Formatação de respostas |
| `validate.test.js` | Validação (Zod, erros inesperados) |

#### Lib/Backup (`/tests/unit/lib/backup/`)

| Arquivo | Propósito |
|---------|-----------|
| `backup.available.test.js` | Disponibilidade de backup |
| `backup.cleanup.test.js` | Limpeza de backups (com `console.log` silenciado localmente no `beforeEach` e restaurado no `afterEach`) |
| `backup.logs.test.js` | Logs de backup |
| `backup.operations.test.js` | Operações de backup (criação/restauração; mock padrão de `fs.promises.opendir` no `beforeEach` evita TypeError/erro falso na limpeza e `console.log` silenciado localmente com `mockRestore`) |

#### Lib/DB (`/tests/unit/lib/db/`)

| Arquivo | Propósito |
|---------|-----------|
| `createPost.test.js` | Criação de post |
| `deletePost.test.js` | Exclusão de post |
| `getAllPosts.test.js` | Listagem de posts |
| `getPaginatedPosts.test.js` | Paginação de posts (ILIKE) |
| `musicas.test.js` | Operações de músicas (ILIKE) |
| `query.test.js` | Base Query Wrapper (execução de SQL, log de erros) |
| `saveImage.test.js` | Salvamento de imagem |
| `settings.test.js` | Operações de configurações |
| `updatePost.test.js` | Atualização de post (parcial) |

#### Lib/Domain (`/tests/unit/lib/domain/`)

| Arquivo | Propósito |
|---------|-----------|
| `products.test.js` | Operações de domínio de produtos (paginação com filtros, create/update/delete) |

#### Lib/Infra (`/tests/unit/lib/infra/`)

| Arquivo | Propósito |
|---------|-----------|
| `logger.test.js` | Logger |
| `redis.test.js` | Módulo Redis (fallback em memória, Redis Upstash configurado, URL inválida, REDIS_URL) |

#### Lib/Maintenance (`/tests/unit/lib/maintenance/`)

| Arquivo | Propósito |
|---------|-----------|
| `order-expiration-scheduler.test.js` | Agendador in-process de expiração (`ADR-0062`/`ADR-0064`): resolução de configuração (`ORDER_EXPIRATION_*`, `parseOptionalMs` com `""` de `.env.example` → `300000`/`15000`), fail-closed sem `MP_ACCESS_TOKEN`, `off`/teste/build, lock único via `runExpireAbandonedOrders`, `skipped`/`lock_not_acquired`, `client.release(err)` em falha de unlock, `logger.info`/`warn` e timers com `unref()` sem sobreposição |

#### Lib/SEO (`/tests/unit/lib/seo/`)

| Arquivo | Propósito |
|---------|-----------|
| `config.test.js` | Configuração de SEO |

### 5.12 Pages/API Edge Cases (`/tests/unit/pages/api/`)

| Arquivo | Propósito |
|---------|-----------|
| `upload-image.edge.test.js` | Edge case: criação de diretório de upload |
| `admin/dicas.edge.test.js` | Edge case: dicas (logActivity, IP) |
| `admin/fetch-ml.edge.test.js` | Edge case: fetch ML |
| `admin/fetch-spotify.edge.test.js` | Edge case: fetch Spotify |
| `admin/posts.edge.test.js` | Edge case: posts (req.user null) |
| `admin/rate-limit.test.js` | Edge case: rate limit |
| `admin/roles.edge.test.js` | Edge case: roles |
| `auth/login.edge.test.js` | Edge case: login (erro interno) |

### 5.13 Scripts (`/tests/unit/scripts/`)

| Arquivo | Propósito |
|---------|-----------|
| `backup.test.js` | Script de backup |
| `check-env.test.js` | Validação de ambiente (`checkEnv`, `validateGoogleEnv` incluindo fallback real `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, sufixo `.apps.googleusercontent.com` e `SITE_URL` HTTPS em produção sem vazar IDs — `H4`, `validateMercadoPagoEnv` com chaves `TEST-` em produção e paridade `debit_card`, e `validateSecurityEnv`) |
| `check-github-actions.test.js` | Diagnóstico do GitHub Actions (`28` testes: paginação na API, snapshot offline `evaluateActionsSnapshot`, `filterSnapshotRunsByWindow` com flags `--window=now`/`--since`, `extractErrorLinesFromJobLog` com padrões e contexto de 8 linhas para Jest/Knip/ESLint/Next.js/`actionlint`, `summarizeRunsByWorkflow`, filtro de falhas ativas `partitionFailedRuns`, `--include-resolved` com `resolvedFailedRunDetails`, `parseDailyCronUtc`, `evaluateScheduledWorkflowCadence` com wrap meia-noite/`medianDelayHours`/`maxScheduleGapHours`/`missedScheduleSlots`/escalada progressiva/apagão `total === 0`/nota informativa `notices` em atraso moderado `6h–12h`, síntese CLI de cadência e `Observações de cadência`, `summarizeJestLog` com contador informativo não bloqueante `consoleLogs`, `evaluateLocalLogFreshness` e `summarizeCronLogHealth`) |
| `check-jest-console-noise.test.js` | Gate anti-ruído do Jest (`3` testes: aprovação de log limpo com títulos contendo `console.error/warn`, detecção com códigos ANSI/`console.warn`/`act(...)`/`jsdom_nav` e execução CLI real aprovando limpo vs falhando em ruído, arquivo vazio ou ausente) |
| `check-hardcoded-credentials.test.js` | Scanner de credenciais hardcoded — exercita as funções **exportadas** do script (`scanFile`, `scanDirectory`, `buildReport`, `isCredentialName`, `IGNORE_FILES`) sobre arquivos reais criados em `os.tmpdir()` (sem mock de `fs`, porque a lógica do scanner é justamente sobre arquivos em disco). 7 testes: senha literal detectada como propriedade e como atribuição (com linha e coluna), `process.env` e `import.meta.env` **não** detectados, entrada de allowlist ignorada via `scanDirectory`, relatório contendo `arquivo:linha:coluna` e **o valor do segredo ausente do relatório** (`[REDACTED]`) |
| `check-mp-production-readiness.test.js` | Preflight `mp:preflight` para produção HTTPS (`parsePreflightArgs`, `validateWebhookUrl` anti-loopback/anti-túnel, credenciais `APP_USR-` sem mistura `TEST-` nem prefixo inválido, `JWT_SECRET`/`DATABASE_URL`, coerência de `ALLOWED_ORIGINS` com `SITE_URL`, `TRUST_PROXY`, Redis, autoteste criptográfico HMAC-SHA256 v2, checklist `ADR-0062`/`ADR-0066` e cobertura nominal por `check.id` dos valores literais vazios `""` do `.env.example`, inclusive divergência `MP_ENABLE_DEBIT_CARD` vs `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD`) |
| `check-sql-injection.test.js` | Scanner de SQL injection — mesmo precedente do scanner de credenciais: sem mock de `fs`, exercita o **núcleo de produção em memória** (`scanContent`) e fixtures reais em `os.tmpdir()` (`scanFile`/`scanDirectory`). 17 testes: reconhecimento de lista `const` de literais puros (`extractConstantLists`) e rejeição das variantes inseguras (identificador, template literal, chamada de função, `let`/`var`); vínculo `for...of` (`findLoopVars`); isenção por estrutura do ADR-0026 — o padrão de `scripts/reset-db.js` **não** é sinalizado — contra as variantes perigosas sinalizadas (lista com template, fonte dinâmica de loop, interpolação direta em `query()`, `pool.query()` sem proteção, regressão da detecção indireta); salvaguardas existentes (prepared statement com array, constante local, `validateIdentifier()`, linhas de comentário); allowlist (`IGNORE_FILES` contendo `reset-db.js` e o próprio scanner, e `scanDirectory` excluindo por nome) |
| `clean-orphaned-images.test.js` | Varredura de imagens órfãs — cobre as 4 salvaguardas do script (fail-closed, modo relatório, idade mínima, lixeira), com `console.log` silenciado localmente (`mockRestore` no `afterEach`) |
| `clear-db.test.js` | Limpeza de banco — importa o script sob teste e mocka `scripts/db/connection.js` (o módulo que `clear-db.js` importa, e não `lib/infra/db.js`) e `readline` com resposta controlável; 16 testes: `askConfirmation` (6), `main()` nos caminhos `s`/`n`, `clearDatabase` (SQL lido do mock + caminho de erro) e os 6 preexistentes de `clearUploadsDir` com fs real e temp dirs |
| `clear-musicas.test.js` | Limpeza de músicas — importa o script sob teste e mocka `scripts/db/connection.js` e `readline` (ver observações abaixo); 11 testes |
| `expire-abandoned-orders.test.js` | Job CLI `orders:expire` (`parseExpireArgs`, `--dry-run`, TTLs configuráveis, reconciliação anti-falso-cancelamento, paginação por cursor, preservação de `in_process`/`authorized` e terminais, exit code `1` em falha parcial e invalidação seletiva de `products:*`) |
| `init-table.test.js` | Utilitários de schema de tabelas |
| `migrate.test.js` | Gerenciador de migrações |
| `reset-db.test.js` | Reset completo das tabelas de conteúdo (`resetDb`, ordem segura de `DROP TABLE` das junctions antes dos pais e preservação de `products`/`users`/`settings`/`roles`), com `console.log` silenciado localmente (`mockRestore` no `afterEach`) |
| `reset-password.test.js` | Reset de senha — importa o script sob teste e mocka `scripts/db/connection.js`, `lib/auth/auth.js` (dynamic import compilado para `require`) e `load-env`; 7 testes sobre `resetPassword(targetUser, newPassword)` exportada, incluindo o teste da guarda de CLI |
| `schema-sources.test.js` | Guarda estática anti-schema-drift (`ADR-0039` / `OC-17`): valida `tableSchemas`, `PUBLIC_SELECT_FIELDS`, `scripts/schemas/*.json` e queries SQL (`INSERT`, `UPDATE`, `DELETE`, `RETURNING`, `SELECT ... FILTER`) em `lib/domain/`, `lib/auth/`, `lib/api/` e `pages/api/` contra `EXPECTED_SCHEMA` |
| `seed-all.test.js` | Seed de todos os dados — importa o script sob teste e mocka `scripts/db/connection.js`, os 4 seeds e `child_process` (`execSync` do `--clean`); 7 testes cobrindo `checkDatabaseReady`, `runSeed` (inclusive a validação de "não exporta função de seed"), `seedAll({ seedsDir })`, `main()` e a guarda de CLI |
| `seed-posts-data.test.js` | Dados de seed de posts (`SEED_POSTS`) em fonte única (`ADR-0056`) |
| `seed-posts.test.js` | Seed de posts (`seedPostRecords`: `INSERT` único parametrizado de 8 posts, preservação da ordem das colunas e propagação de erro), com `console.log` e `console.error` silenciados localmente (`mockRestore` no `afterEach`) |
| `seed-settings.test.js` | Seed de configurações — cobre os 5 caminhos da função exportada `seedSettings()` com `console.log` silenciado localmente (`mockRestore` no `afterEach`): inserção das 5 chaves em ordem, idempotência (nenhum INSERT quando a chave já existe), falha parcial (rejeita com `1 de 5` e as demais chaves ainda são consultadas), falha total (`5 de 5` com todas as chaves na mensagem) e resolução no caminho feliz. Importa `scripts/seed-settings.js` com `jest.resetModules()` e mocka `scripts/db/connection.js` — o módulo que o script usa, e não `lib/infra/db.js` |
| `summarize-k6-reports.test.js` | Digest Markdown da bateria k6 (`scripts/summarize-k6-reports.js`, `13` testes): totais/duração, truncamento de falhas, inventário de thresholds (atual + legado), `readReports` tolerante a JSON inválido, contrato de nunca falhar o job e `buildScheduleMeta()` (prioridade `GITHUB_RUN_CREATED_AT` > `results.startTime` > `fallback_now`, `timestampSource`, `GITHUB_EVENT_SCHEDULE` e telemetria mesmo sem relatórios) |
| `validate-schema.test.js` | Validação de schema do banco (mock condicional por SQL cobre tabelas e colunas existentes; valida `result === true` no cenário de sucesso, sem falso alerta de "Tabela faltando"; mock de `load-env` pelo registro CJS — o `.env` real não é carregado —, isolamento aguardado com `jest.isolateModulesAsync` e `console.log`/`console.error` silenciados por spies) |
| `verify-mp-webhook.test.js` | Homologação de webhooks Mercado Pago (geração de assinatura HMAC-SHA256 v2, normalização de `data.id`, `ts` expirado e modo `--send`) |

#### Bench (`tests/unit/scripts/bench-*.test.js`)

| Arquivo | Propósito |
|---------|-----------|
| `bench-arvore.test.js` | Higiene da árvore do bench de papéis (`scripts/bench/arvore.js`) — `restaurarArvore()` sobre repositório git temporário |
| `bench-citacoes.test.js` | Resolvedor de citações compartilhado (`scripts/bench/citacoes.js`) |
| `bench-conferencia.test.js` | Funções puras da Camada A (`scripts/bench/orchestrator/conferencia.js`): turno, rótulos, veredito de citação, `extrairTools` e `analiseMemoria` (consulta real × sondagem de catálogo, `memory_read_page` contaminante, CLI multilinha) |
| `bench-conferir-fixer.test.js` | Guarda CLI fail-closed de `scripts/bench/papeis/conferir-fixer.js` (`exigirArvoreLimpa`/`restaurarArvore`, `--saida` externo, preservação de alterações fora de `scripts/bench/` e restauração no `finally` após erro pós-`aplicarRegressao`, `4` casos) |
| `bench-contaminacao.test.js` | Detector de contaminação dos papéis (`scripts/bench/papeis/contaminacao.js`), inclusive a saída no formato real (`state.output`) |
| `bench-copia.test.js` | Política da cópia de medição (`scripts/bench/copia.js`) — o que sai da cópia (incluindo `PLANO_ACAO_BENCH_NEXT_16.5.md`), o que ainda carrega resposta e o certificado |
| `bench-ground-truth.test.js` | Ground truth do disco, canário dos cinco instrumentos e funções puras do preflight da regressão S1 (`scripts/bench/ground-truth.js`, `scripts/bench/papeis/regressao-s1.js`) |
| `bench-ignore.test.js` | `scripts/bench/.ignore`: a resposta não pode voltar de um `grep` de raiz |
| `bench-isolation.test.js` | Isolamento de memória dos benches (`scripts/bench/runner-comum.js`) |
| `bench-papeis-runner.test.js` | E2E do caminho de timeout do runner de papéis (`scripts/bench/papeis/rodar.js`) |
| `bench-preparar-copia.test.js` | Cópia de medição de ponta a ponta (`scripts/bench/preparar-copia.js`), com a fixture do `fixer` lida do HEAD e não da árvore de trabalho |
| `bench-runner.test.js` | Runner comum (`scripts/bench/runner-comum.js`): `sessionID`, streaming de stdout/stderr e timeout |

#### Scripts/DB (`/tests/unit/scripts/db/`)

| Arquivo | Propósito |
|---------|-----------|
| `connection.test.js` | Módulo de conexão PostgreSQL (getPool, closePool, query) |

#### Scripts/Utils (`/tests/unit/scripts/utils/`)

| Arquivo | Propósito |
|---------|-----------|
| `cleanup.test.js` | Módulo compartilhado de cleanup (loadEnv) |
| `constants.test.js` | Constantes |
| `date-format.test.js` | Formatação de datas |
| `load-env.test.js` | Carregamento de variáveis de ambiente |

#### Observações — as 4 suítes refatoradas (12/10/2026)

As suítes `clear-db`, `clear-musicas`, `reset-password` e `seed-all` agora **importam o script sob teste** e mockam **`scripts/db/connection.js`** — o módulo que esses scripts realmente importam — junto com `readline` (e `lib/auth/auth.js`/`child_process` onde cabe). Antes de 12/10/2026 elas mockavam `lib/infra/db.js` (módulo que nenhum dos 4 scripts importa), reescreviam o SQL como literal no teste e nem importavam o arquivo; **nenhuma suíte em `tests/unit/scripts/` mocka mais `lib/infra/db.js` nem usa `tests/mocks/db-module.js`**. Contexto e árvore de mutação: `docs/PENDENCIAS_scripts_testes.md` (itens X e Y).

> **⚠️ Gotcha do mock dos seeds:** `jest.mock` de um `seed-*.js` precisa ser `{ __esModule: true, default: jest.fn() }`. Sem a flag `__esModule`, o Babel compila o `await import()` dinâmico do `runSeed()` para `interopRequireWildcard`, que devolve `{ default: { default: fn } }` — e o script lança "não exporta uma função de seed" mesmo com o mock no lugar.

### 5.14 Workflows do GitHub Actions (`/tests/unit/github-workflows/`)

| Arquivo | Propósito |
|---------|-----------|
| `test-coverage-comment.test.js` | Executa o script embutido no step `Post PR Comment on Failure` de `.github/workflows/test-coverage.yml` — o mesmo texto que o `actions/github-script` executa — com `github` e `context` simulados, e verifica o comentário publicado: leitura dinâmica de `coverageThreshold.global` em `jest.config.js` (com menção aos thresholds por diretório/arquivo e fallback seguro), limite de 65536 caracteres da API, tabela de cobertura e motivo do threshold preservados, ruído do começo descartado, fim da saída mantido quando a suíte quebra antes da cobertura, crases/`${`/barras invertidas não corrompidos e o marcador pesquisado pelo step de limpeza presente, além de travar o step `Upload npm Audit Report` (`npm-audit-report.json`) após `Audit Dependencies` (`5.29`). O arquivo amostra é virtual (shim de `require('fs')`), então o teste não escreve em disco. Inclui controle negativo do preparo anterior (corte pelo começo + escape do texto). |
| `test-db-coverage-guard.test.js` | Contrato da guarda anti-skip `check-db-suites-ran.js` e `analyzeJestSuitesOutput` nos modos DB (`test-db-coverage.yml`, `*.db.test.js`) e `--mode=jsdom` (`test-coverage.yml`, step `Verify Zero Skipped Tests`), rejeitando saída ausente/vazia, sem linhas finais `Test Suites:`/`Tests:`, falhas ou skips totais/parciais. |
| `k6-version-pin.test.js` | Percorre **todos** os `.yml` de `.github/workflows/` (em vez de fixar um arquivo) e exige que todo uso de `grafana/setup-k6-action` declare `k6-version` **sem o prefixo `v`** — a action monta a URL de release como `releases/download/v<versão>/k6-v<versão>-…`, então `v2.3.0` produz `vv2.3.0` e 404, que foi exatamente o que derrubou o cron nº 15 (18/10/2026). Inclui um helper que torna explícita a formação da URL e um controle negativo que prova que a regra rejeita o valor com `v`. |
| `load-tests-workflow.test.js` | Contrato de `.github/workflows/load-tests.yml` e `.github/workflows/test-base.yml` (`4` testes, [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md)): paridade do `cron: '17 4 * * *'` (`minuto != 0`) com `DEFAULT_K6_SCHEDULE_CRON`, `evaluateScheduledWorkflowCadence` e `buildScheduleMeta`, `workflow_dispatch` manual sem `push`/`pull_request`, `concurrency` (`cancel-in-progress: false`), `permissions: { contents: 'read' }`, `timeout-minutes: 60` e execução de `summarize-k6-reports.js` sob `always()` antes do upload `k6-load-test-reports`, incluindo a cópia do digest para `reports/k6-summaries/summary.md` **depois** do `summarize-k6-reports.js` (persistência no artifact, 12/12/2026). |

### 5.15 Testes da Suíte de Carga (`/tests/unit/load-tests/`)

| Arquivo | Propósito |
|---------|-----------|
| `profiles.test.js` | Testes de `getProfile`/`PROFILES` (`load-tests/helpers/profiles.js`): travam a **semântica de merge dos thresholds** — por padrão o perfil base é preservado e só as chaves repetidas são substituídas pelo override, e o escape hatch `replaceThresholds: true` descarta o base por inteiro sem vazar para o `options` do k6. Incluem invariantes da matriz de perfis e um controle negativo que prova ter força (mutar o resultado de `getProfile` não contamina `PROFILES`). |
| `error-gate-coverage.test.js` | Trava a **cobertura de gate de erro** e a contagem atual da suíte k6 (`31` scripts em `load-tests/{functional,performance,security}`, incluindo `mercadopago-security-test.js`): parte estática das URLs ASCII, exclusão intencional de `http_req_failed` nos scripts 4xx, marcadores de `check` no warm-up/teardown, `posts-tags` (`rate<0.20`) e matriz por perfil (`light`/`recovery`/`rateLimit` vs `medium`/`heavy`/`health`). |
| `orchestrator-parity.test.js` | Garante paridade bidirecional entre `CATEGORIES` do orquestrador (`scripts/run-all-load-tests-sequentially.js`) e os `31` scripts existentes em `load-tests/{functional,performance,security}`, impedindo arquivos órfãos ou entradas quebradas. |
| `sort-contract-coverage.test.js` | 7 testes que travam o **contrato de `sort`** entre a suíte e as rotas públicas, em quatro frentes: (1) extraem do código-fonte o conjunto de valores que cada rota estrita aceita (enum inline `sort: z.enum([...])` ou constante `*_SORT_ENUM`) e exigem que todo valor de `sort` enviado por um script de ordenação esteja no enum vigente; (2) `/api/videos` é estrito sem fallback (enum exato `recent\|oldest\|alpha\|alpha_desc`, 400 com `INVALID_PARAMS_MESSAGE` — endurecido em 23/10/2026); (3) todo script declara `sortMode` (o formato legado `sort=<campo>&order=<dir>` saiu do runner) e toda chave top-level do `resourceConfig` é consumida pelo runner (guarda bidirecional contra config morta, como a chave órfã eliminada do videos-sort-test em 23/10/2026); (4) paridade teste×componente para vídeos: o `limit` do script é o mesmo do `VideoGallery.js` (12 — a entrada real de cache) e o `sort` default do componente está no enum da rota. É a guarda que teria reprovado o cron #19 **antes** do disparo — o script mandava `?sort=recent`, valor que o ADR-0014 tirou do enum de `/api/musicas`, e a rota passou a devolver 400. |

> **Por que o primeiro teste de `load-tests/` só apareceu em 19/10/2026:** até então nada em `load-tests/` era exercitado por jest, e a Fase 1 do item AD mexe justamente na função que até 20/10/2026 perdia thresholds em silêncio — sem o teste, a correção poderia reintroduzir a mesma falha sem ninguém perceber. **O teste foi reescrito junto com a correção** (a caracterização do descarte virou a do merge) e **verificado por mutação**: reverter o `getProfile` para a semântica antiga reprova exatamente os 2 casos de merge, e restaurar o verde.

### 5.16 Higiene de Testes e Design System (`/tests/unit/tests-hygiene/`)

| Arquivo | Propósito |
|---------|-----------|
| `agent-docs-contract.test.js` | Contrato documental dos `3` arquivos de referência e anexos slim (`8` casos: `AGENTS.md ≤ 105` linhas próprias, blocos gerenciados intactos, `ARQUITETURA_*.md ≤ 46.080` B formatados e `≤ 850` chars/linha, paridade de permissões/consumidores/`cache: 'no-cache'`, `0` links quebrados, regras anti-`PR-05`, proteções do Ciclo 6, `6º` caso travando `OP-36`–`OP-41`, `7º` caso garantindo a sincronia do Ciclo 4 `PR-11`/`DS-11` e `8º` caso travando `cypress-heading-parity.test.js` + vedação de micro-commits pós-CI em `CHANGELOG.md` ou `docs/` e `orchestrator_append.md` para `OCOR-2026-12-24-01`/`03`) |
| `api-handler-return.test.js` | Guarda estática (`@jest-environment node`) sobre `pages/api/`, `lib/api/` e `lib/auth/` proibindo `return res...end/write/redirect(` (runtime dev do Next.js) e `return <asyncFn>(...)` sem `await` dentro de blocos `try` (`OC-36`) |
| `cypress-heading-parity.test.js` | Guarda estática zero-Docker (`@jest-environment node`, `13` testes, `OCOR-2026-12-24-01`): lê `cypress/e2e/*.cy.js` e componentes/páginas JSX públicos do disco, garante `0` referências órfãs a `h4`–`h6`, valida paridade exata das `37` referências literais de headings em `10` specs (incluindo `dicas.cy.js` ↔ `Testimonials/index.js`) e inclui casos de sanidade anti falso verde |
| `css-tokens.test.js` | Guarda permanente do Design System com **23 invariantes** sobre os **46** arquivos `.css` do repositório e código JSX/JS de `pages/` e `components/` (ignorando `node_modules`, `.next`, `coverage`, `coverage-db`, `.eslintcache` e `.git` com teste em disco e fixture temporária, e preservando strings JSX em linha única antes de remover comentários `/* ... */` para que `accept="image/*"` não mascare código): valida todos os tokens `var(--*)` contra `pages/styles/variables.css` ou definições locais; aplica política global contra regressão de `style={{` em `pages/` (exceto `pages/api/`) e `components/` com baseline reduzida para **`13`** arquivos estritamente dinâmicos (`20` ocorrências após remoção do bloco redundante de `slug` em `AdminCategories.js`) e lista de **`16`** arquivos em zero obrigatório (`AdminSales`, `AdminAudit`, `CrudTable`, `CacheManager`, `Input`, `Select`, `TextArea`, `BlogSection`, `PostCard`, `MusicCard`, `Testimonials`, `VideoCard`, `StateMessages`, `checkout/[id]`, `blog/[slug]` e `404`); garante contraste WCAG AA (`≥ 4,5:1`) em `ProductCard.module.css`, `Blog.module.css` e `AdminDashboard.js`; proíbe `outline: none`/`0` em `:focus`/`:focus-visible`; exige restauração de foco no mesmo arquivo para `outline: none` base; garante par de foco duplo (`outline` + `box-shadow: var(--color-focus-ring)`) em todos os `.css`; bloqueia `color: var(--color-text-tertiary)` indevido; exige guard global `@media (prefers-reduced-motion: reduce)` em `pages/styles/globals.css`; exige `skip-link` + `#main-content` nas páginas com `<main>`; exige alvo `>= 44px` em `<Button>` público (`size="lg"/"xl"` ou classe `min-height >= 44px`, vedando `size="sm"` mesmo com `.touchButton` e bloqueando `size="md"`/padrão sem elevação); bloqueia hexes literais fora de `variables.css` com allowlist restrita às `7` cores de marca externa (`MusicCard`, `ProductCard` e `Blog`); bloqueia `<a>`/`<Link>` nus sem `className` sob `globals.css` (exceção única documentada `.summaryList a` em `pages/login.js`) com paridade `.actionLink` nos comprovantes Mercado Pago; exige integridade global de nomes `AppIcon` e de classes `.module.css` referenciadas em `pages/` e `components/`; exige `aria-label`/`aria-labelledby` em `<table>` e `scope` em `<th>`; exige `aria-label` ou `aria-labelledby` em todo `role="tablist"` ou `role="radiogroup"` e `tabIndex` + `aria-selected`/`aria-checked` em todo `role="tab"` ou `role="radio"` (`#19`, `>= 8` grupos e `>= 8` itens); proíbe `\bpreview\b` em inglês nos atributos JSX `alt`/`title`/`aria-label` (`#20`); proíbe `<label>` órfão sem `htmlFor` nem controle aninhado (`#21`); valida hierarquia semântica de headings sem saltos nem inversões em `pages/`, `components/Admin/` e `components/Features/` (`#22`); e valida em JS/JSX (`pages/` incluindo `pages/api/` e `components/`) tokens e igualdade de fallbacks `var(--token, fallback)` contra `variables.css`, veta hexes avulsos com allowlist token-backed restrita a `<meta>` (`_document.js`) e SVG `image/svg+xml` (`placeholder-image.js`) e garante contraste AA nos pares visuais JS/SVG (`#23`). |
| `console-no-global-assignment.test.js` | Garante ausência de atribuição direta global a `console.error` e `console.warn` fora de `tests/helpers/console.js` (`jest.spyOn`, ADR-0020). |
| `jest-config.test.js` | Valida consistência de `jest.config.js`, `jest.config.base.js` e `jest.config.db.js`, além da exclusão `*.db.test.js` no jsdom, `instrumentation.js` e `pages/{entrar,admin,login}.js` em `collectCoverageFrom`, `'lib/maintenance/**/*.js'` em `jest.config.db.js` e igualdade exata das chaves de `coverageThreshold` (`global`, `13` por diretório incluindo `lib/maintenance/`, `16` por arquivo e DB) do [ADR-0060](adr/0060-gates-de-cobertura-por-arquivo-e-suite-de-banco.md) e [ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md). |
| `package-lock-sync.test.js` | Garante sincronismo entre dependências declaradas em `package.json` e `package-lock.json`. |
| `rate-limit-keys.test.js` | Guarda estática (`@jest-environment node`) verificando ausência de duplicatas, ordem específico→genérico e paridade de todos os prefixos/limites declarados em `pages/api/**/*.js` e `proxy.js` com `ENDPOINT_LIMITS`, além da extração/normalização de IPv4, `::ffff:`, IPv6 (incluindo dual-stack `64:ff9b::192.0.2.128`), chaves diretas `api:admin:<ip>` e variantes inválidas em `lib/api/rate-limit-keys.js`. |

### 5.17 Utilitários (`/tests/unit/utils/`)

As demais suítes de `tests/unit/utils/` estão descritas nas seções de cada módulo em [`PROJECT_utils.md`](PROJECT_utils.md); esta subseção registra o helper incorporado em 28/12/2026:

| Arquivo | Propósito |
|---------|-----------|
| `cssClass.test.js` | Helper `utils/cssClass.js`: preserva string válida, descarta chave-protótipo (`constructor`/`toString`/`__proto__`) em objeto comum, preserva proxy `String(prop)` e chave própria colidente (`toString: 'x'`), `styles` nulo/ausente → `''` sem lançar |

---

## 6. Resumo Quantitativo

| Categoria | Quantidade |
|-----------|:----------:|
| **Configuração Global** | 4 arquivos |
| **Factories** | 6 arquivos |
| **Helpers** | 9 arquivos |
| **Matchers** | 6 arquivos |
| **Mocks** | 8 arquivos |
| **Examples** | 2 arquivos |
| **Testes de Integração — API** | 34 arquivos |
| **Testes de Integração — API Admin** | 15 arquivos |
| **Testes de Integração — API Auth** | 4 arquivos |
| **Testes de Integração — Auth v1** | 1 arquivo |
| **Testes de Integração — Domínio (DB real)** | 6 arquivos |
| **Testes Unitários** | 138 arquivos |
| **Total Geral** | **233 arquivos** |

> **Contagem conferida em 24/12/2026 (Fechamento integral `5.24`–`5.30` — [`retorno_da_semana.md`](retorno_da_semana.md)):** **325 arquivos `.js` em `tests/`**, sendo **292 arquivos `*.test.js`** — `213` em `tests/unit/`, `76` em `tests/integration/` (dos quais `15` são `*.db.test.js`), `2` em `tests/examples/` e `1` em `tests/mocks/`. No run jsdom (`npm run test:coverage:log` / `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log` / `check-jest-console-noise.js logs/coverage-output.log`) as suítes `*.db.test.js` ficam fora por `testPathIgnorePatterns`: **`277/277` suítes / `2.707/2.707` testes, `0` skipped** (`6/6` snapshots, `0` ruídos bloqueantes e **`0` blocos `console.log`**). Cobertura global atual (já incluindo `pages/{entrar,admin,login}.js`): `98,44% Stmts/Lines | 91,25% Branch | 97,64% Funcs`; última validação E2E/CI remota confirmada em `logs/github-actions-snapshot.json` sobre `2d394a6b` (`24/12/2026`): `E2E Isolated (Cypress)` `#302` (`12/12` specs / `52/52` cenários), `Lint & Test Coverage Gate` `#308`, `Test Coverage Gate (banco real)` `#293` (`14/14` `.db` / `120` testes) e `Load Tests (k6)` `#83` (`bc772493`) todos `success` (a nova suíte `maintenance.db.test.js`, o teste adicional em `posts.db.test.js` e as expansões E2E de `24/12` foram validados estaticamente localmente e aguardam execução em container no CI por daemon Docker parado).
> **Suíte de banco real (`5.20` e `5.26` — 24/12/2026):** [`tests/integration/domain/orders.db.test.js`](../tests/integration/domain/orders.db.test.js) possui `12` testes e [`tests/integration/domain/maintenance.db.test.js`](../tests/integration/domain/maintenance.db.test.js) adiciona `3` testes para o advisory lock `724001336` em `lib/maintenance/expire-orders.js` (além de +1 smoke test em `posts.db.test.js` para `tags`/`post_tags`), somando **`15` arquivos `*.db.test.js` / `124` testes** cobrindo `19/19` tabelas de `EXPECTED_SCHEMA`, com `lib/maintenance/**/*.js` incluído em `jest.config.db.js` (validação local via `--listTests` e ESLint; execução em container aguarda CI `test-db-coverage.yml`).
> **Gates de cobertura por arquivo (24/12/2026, [ADR-0060](adr/0060-gates-de-cobertura-por-arquivo-e-suite-de-banco.md)):** as seis rotas do contrato MP/checkout/pedidos (`pages/api/{checkout,products}.js`, `pages/api/admin/{orders,internal-products}.js`, `pages/api/customer/orders.js`, `pages/api/webhooks/mercadopago.js`), `lib/api/{adminCrudHandler,permissions}.js`, `lib/domain/{posts,orders}.js`, `proxy.js` e `pages/{checkout/[id],minha-conta,entrar,admin,login}.js` têm threshold próprio em `jest.config.js` (`16` gates por arquivo, além de `instrumentation.js` medido em `collectCoverageFrom`); `jest.config.db.js` tem `coverageThreshold` para `lib/domain/` e `pages/api/admin/stats.js`.

---

> **Nota:** Este documento reflete a análise atual dos arquivos em `/tests`. Em caso de divergência com documentos anteriores, prevalece esta análise.
>
> **Recount verificado em 22/10/2026: 232 arquivos `.js`** — 229 no recount de 21/10/2026 + 3 (`tests/unit/utils/reorder.test.js` e `tests/unit/lib/api/permissions.test.js`, entrados em 21/10/2026 pela outra sessão, e `tests/unit/load-tests/sort-contract-coverage.test.js`, que trava o contrato de `sort` entre a suíte e as rotas públicas). O recount anterior (229, de 21/10/2026) somava o `tests/unit/load-tests/error-gate-coverage.test.js`, que trava a cobertura de gate de erro da suíte k6; antes disso, 226 (12/10/2026) → 228 (19/10/2026) somava os 2 arquivos que travaram os gates do `getProfile` e do pin do k6. A contagem mais antiga (217, de 24/09/2026) estava defasada em 15 arquivos. Recount feito com `find tests -name '*.js'`, por diretório — o mesmo critério da contagem original (arquivos `.js`, não apenas `*.test.js`). As maiores divergências foram **Integração — API (50 → 34)** e **Unitários (127 → 138)**.
>
> Este quadro é a **única fonte de contagem** do projeto — nenhum outro documento repete números globais; todos remetem para cá, para não haver duas contagens divergindo.
>
> Duas linhas abaixo do §5.13 refletem a refatoração dos testes de scripts de 12/10/2026 (itens X e Y de `docs/PENDENCIAS_scripts_testes.md`): `tests/unit/scripts/` passou de 8 testes tautológicos para **25** que executam o script sob teste. No mesmo dia o diretório ganhou o 16º arquivo (`check-hardcoded-credentials.test.js`, +7 testes) — total de **16 arquivos / 123 testes** na suíte.
>
> **Acréscimo de 19/11/2026:** `Configuração Global` passou de 3 para **4 arquivos** (e o `Total Geral` da tabela base de 232 para **233**) com a criação de `tests/setup-env.js`; as demais linhas da tabela preservam os números do recount de 22/10/2026 (não refeito aqui).
>
> **Acréscimos pós-19/11/2026 (camada Google/visitante e SEO, atualizados até 28/11/2026):** passaram a compor a suíte ativa do repositório, sem alterar o recount histórico da tabela acima: `tests/unit/lib/auth/google-id-token.test.js`, `tests/unit/lib/auth/customer-auth.test.js`, `tests/unit/lib/domain/customers.test.js`, `tests/integration/domain/customers.db.test.js`, `tests/integration/api/customer/auth.test.js`, `tests/integration/api/customer/orders.test.js`, `tests/unit/pages/entrar.test.js`, `tests/unit/pages/minha-conta.test.js`, `tests/unit/pages/document-csp.test.js`, `tests/unit/scripts/check-env.test.js` e `tests/unit/next-sitemap.config.test.js` (suítes ativas totais conferidas via `npm run test:ci`).
>
> **Acréscimos pós-19/11/2026 (camada Mercado Pago / Gestão de Vendas e diagnóstico de CI, atualizados até 28/11/2026):** compõem igualmente a suíte ativa: `tests/unit/lib/payment/{mercadopago,payment-status-messages,reconcile-orders}.test.js`, `tests/unit/lib/domain/orders.test.js`, `tests/unit/components/Admin/AdminSales.test.js`, `tests/unit/pages/checkout.test.js`, `tests/integration/api/{checkout,webhooks/mercadopago,admin/orders,admin/internal-products}.test.js`, `tests/integration/domain/orders.db.test.js` (validada no PostgreSQL real via CI Run `#181` em `27/11/2026`), além das suítes de scripts e carga listadas nas seções 5.13 e 5.15 (`verify-mp-webhook.test.js`, `expire-abandoned-orders.test.js`, `check-mp-production-readiness.test.js`, `check-github-actions.test.js` e `orchestrator-parity.test.js`). Contagem física total conferida em `28/11/2026`: **294 arquivos `.js` em `tests/`**, sendo **261 arquivos `*.test.js`** (`185` em `tests/unit/`, `73` em `tests/integration/` — dos quais `12` são `*.db.test.js` — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 28/11/2026 (Design System / Ciclo 2):** a guarda estática `tests/unit/tests-hygiene/css-tokens.test.js` foi ampliada de `7` para **11 invariantes** cobrindo **45** arquivos `.css` (baseline de `style={{` reduzida para `18` arquivos dinâmicos e lista explícita de `11` arquivos em zero obrigatório, além do bloqueio contra `--color-text-tertiary` indevido), e foram atualizadas as suítes `tests/unit/components/Admin/AdminSales.test.js`, `tests/unit/components/Features/Music/MusicGallery.test.js`, `tests/unit/components/Features/Video/VideoGallery.test.js`, `tests/unit/pages/404.test.js` e `tests/unit/pages/blog.slug.test.js`. A contagem física em `tests/` permanece **294 arquivos `.js`** (**261 `*.test.js`**), pois a nova spec responsiva/a11y (`design_responsive_a11y.cy.js`) integra `cypress/e2e/` (ver `docs/PROJECT_cypress.md`).
>
> **Acréscimo de 29/11/2026 (APIs / Ciclo 2 e `PA-01`–`PA-03`):** criada a guarda estática [`tests/unit/tests-hygiene/api-handler-return.test.js`](../tests/unit/tests-hygiene/api-handler-return.test.js) e ampliadas as suítes unitárias e de integração das APIs (inclusive `placeholder-image.test.js` com `buildNodeLikeRes()`), com validação remota na CI em `29/11/2026` sobre o commit `077d71d7` (`Lint & Test Coverage Gate` Run `#204` / ID `46254675522`, `Test Coverage Gate (banco real)` Run `#189` / ID `46254675479` e `E2E Isolated (Cypress)` Run `#198` / ID `46254675518`, todos `success` em `2026-11-29T10:55:32Z`). Contagem física total conferida em `29/11/2026`: **295 arquivos `.js` em `tests/`**, sendo **262 arquivos `*.test.js`** (`186` em `tests/unit/`, `73` em `tests/integration/` — dos quais `12` são `*.db.test.js` — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 29/11/2026 (Filtro de Categoria em Produtos Religiosos e `useApiFetch` `staleTime`):** criada a suíte no seam real [`tests/unit/components/Features/Products/ProductList.category.test.js`](../tests/unit/components/Features/Products/ProductList.category.test.js) (com `useApiFetch` e `useDebounce` reais) e ampliadas `useApiFetch.test.js`, `Testimonials/index.test.js`, `products.test.js` (API e domínio), `internal-products.test.js`, `products.db.test.js`, `AdminProducts.test.js` e `AdminSales.test.js`, com validação remota na CI em `29/11/2026` sobre o commit `e5c8bc6a` (`Lint & Test Coverage Gate` Run `#206` / ID `46323857197`, `Test Coverage Gate (banco real)` Run `#191` / ID `46323857139` e `E2E Isolated (Cypress)` Run `#200` / ID `46323857047`, todos `success` em `2026-11-29T23:32:19–20Z`). Contagem física total conferida em `29/11/2026`: **296 arquivos `.js` em `tests/`**, sendo **263 arquivos `*.test.js`** (`187` em `tests/unit/`, `73` em `tests/integration/` — dos quais `12` são `*.db.test.js` — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 01/12/2026 (Cobertura unitária dedicada de `proxy.js`):** criada [`tests/unit/proxy.test.js`](../tests/unit/proxy.test.js) (`18` casos em `@jest-environment node`), cobrindo `config.matcher`, bypass de rotas não protegidas, variações de `/api/auth/login`, extração/normalização de IP com `TRUST_PROXY`, fallback `UNKNOWN_IP`, bloqueio HTTP `429` (`logger.warn`) e o ramo defensivo `untrustedForwarded`, além de adicionado o threshold `'proxy.js'` (`90/100/95/95`) em `jest.config.js`. Contagem física total conferida em `01/12/2026`: **301 arquivos `.js` em `tests/`**, sendo **268 arquivos `*.test.js`** (`192` em `tests/unit/`, `73` em `tests/integration/` — dos quais `12` são `*.db.test.js` — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 02/12/2026 (Ciclo 4 / `OC-17` — Cobertura de SQL fora de `lib/domain/`):** expandida [`tests/unit/scripts/schema-sources.test.js`](../tests/unit/scripts/schema-sources.test.js) para validar `INSERT`, `UPDATE`, `DELETE`, `RETURNING` e `SELECT ... FILTER (WHERE ...)` em `lib/auth/`, `lib/api/` e `pages/api/` contra `EXPECTED_SCHEMA`, e criadas [`tests/integration/domain/auth-refresh.db.test.js`](../tests/integration/domain/auth-refresh.db.test.js) (`3` testes sobre `refresh_tokens`, `users` e `roles`) e [`tests/integration/domain/admin-stats.db.test.js`](../tests/integration/domain/admin-stats.db.test.js) (`1` teste cobrindo as `7` queries `COUNT(*) FILTER` de `/api/admin/stats`), com validação remota na CI em `02/12/2026` sobre o commit `4279296d` (`Lint & Test Coverage Gate` Run `#212` / ID `46804403376`, `Test Coverage Gate (banco real)` Run `#197` / ID `46804403318` e `E2E Isolated (Cypress)` Run `#206` / ID `46804403294`, todos `success`). Contagem física total conferida em `02/12/2026`: **303 arquivos `.js` em `tests/`**, sendo **270 arquivos `*.test.js`** (`192` em `tests/unit/`, `75` em `tests/integration/` — dos quais `14` são `*.db.test.js` somando `115` testes em PostgreSQL real — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 02/12/2026 (Auditoria semanal — `OCOR-2026-12-02-02` a `05`):** criada a guarda estática [`tests/unit/tests-hygiene/rate-limit-keys.test.js`](../tests/unit/tests-hygiene/rate-limit-keys.test.js), ampliadas [`tests/integration/api/admin/rate-limit.test.js`](../tests/integration/api/admin/rate-limit.test.js) (`18` casos), [`tests/integration/api/posts.test.js`](../tests/integration/api/posts.test.js) (`list`/`search`) e [`tests/unit/scripts/check-github-actions.test.js`](../tests/unit/scripts/check-github-actions.test.js) (`20` casos), e silenciado o log esperado em [`tests/integration/api/customer/orders.test.js`](../tests/integration/api/customer/orders.test.js) com `filterConsoleError`. Contagem física total conferida em `02/12/2026`: **304 arquivos `.js` em `tests/`**, sendo **271 arquivos `*.test.js`** (`193` em `tests/unit/`, `75` em `tests/integration/` — dos quais `14` são `*.db.test.js` somando `115` testes em PostgreSQL real — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 03/12/2026 (Blindagem anti-recorrência — `OCOR-2026-12-02-03` e `04`):** criada a suíte [`tests/unit/scripts/check-jest-console-noise.test.js`](../tests/unit/scripts/check-jest-console-noise.test.js) para o gate bloqueante `test:check-console-noise`, removida a função morta `global.suppressWarnings` de `tests/setup.js`, estendida [`tests/unit/tests-hygiene/console-no-global-assignment.test.js`](../tests/unit/tests-hygiene/console-no-global-assignment.test.js) para `console.warn`, e ampliadas [`tests/unit/github-workflows/test-coverage-comment.test.js`](../tests/unit/github-workflows/test-coverage-comment.test.js) (`2>&1` + step `Verify Zero Jest Console Noise`), [`tests/unit/scripts/check-github-actions.test.js`](../tests/unit/scripts/check-github-actions.test.js) (`21` casos) e [`tests/unit/scripts/summarize-k6-reports.test.js`](../tests/unit/scripts/summarize-k6-reports.test.js) (`10` casos). Contagem física total conferida em `03/12/2026`: **305 arquivos `.js` em `tests/`**, sendo **272 arquivos `*.test.js`** (`194` em `tests/unit/`, `75` em `tests/integration/` — dos quais `14` são `*.db.test.js` somando `115` testes em PostgreSQL real — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 03/12/2026 (Fechamento de `5.13`, `5.14`, `5.16` e `5.17`):** criadas **4 novas suítes** — [`tests/unit/github-workflows/test-db-coverage-guard.test.js`](../tests/unit/github-workflows/test-db-coverage-guard.test.js) (guard anti-skip em `test-db-coverage.yml` e cobertura DB em `jest.config.db.js`), [`tests/unit/scripts/summarize-npm-audit.test.js`](../tests/unit/scripts/summarize-npm-audit.test.js) (resumo `$GITHUB_STEP_SUMMARY` em `Audit Dependencies`), [`tests/unit/hooks/AuthProvider.test.js`](../tests/unit/hooks/AuthProvider.test.js) (`100%` L / `96,15%` B) e [`tests/unit/scripts/e2e-isolated.test.js`](../tests/unit/scripts/e2e-isolated.test.js) (seeders `seedAdminUser` e `seedProducts` de `scripts/e2e-isolated.js`) — além da expansão de **10 suítes** existentes (`test-coverage-comment.test.js`, `adminSession.test.js`, `orders.test.js`, `categories.test.js`, `fetch-youtube.test.js`, `CacheManager.test.js`, `IntegrityCheck.test.js`, `cache.test.js`, `db.test.js` e `infra/redis.test.js`), elevando a cobertura global em `logs/coverage-output.log` para **`97,44% Stmts/Lines | 89,66% Branch | 96,75% Funcs`** (`262/276` suítes e `2.409/2.524` testes passando em jsdom, com `14` `.db.test.js` / `115` testes aguardando execução com PostgreSQL real em `test-db-coverage.yml`, além dos `2` novos specs reais em `cypress/e2e/` cobertos em [`docs/PROJECT_cypress.md`](PROJECT_cypress.md)). Contagem física total conferida em `03/12/2026`: **309 arquivos `.js` em `tests/`**, sendo **276 arquivos `*.test.js`** (`198` em `tests/unit/`, `75` em `tests/integration/` — dos quais `14` são `*.db.test.js` somando `115` testes em PostgreSQL real — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 04/12/2026 (Migração do Cypress para o Chrome for Testing):** criada [`tests/unit/scripts/chrome-for-testing.test.js`](../tests/unit/scripts/chrome-for-testing.test.js) (`8` casos em `@jest-environment node`) para o mapeamento plataforma/arquitetura → identificador publicado, URL do bucket oficial, caminho do executável no cache e resolução com `fs` real/mockado de `scripts/cypress/chrome-for-testing.js`, consumido pelo `defaultBrowser` de `cypress.config.js`; e [`tests/unit/scripts/cypress-config.test.js`](../tests/unit/scripts/cypress-config.test.js) (`3` casos em `@jest-environment node`) para o contrato do `cypress.config.js` (importável sem o binário, `defaultBrowser` condicional e erro orientativo em `setupNodeEvents`) — ver [`docs/adr/0050-cypress-chrome-for-testing-default-browser.md`](adr/0050-cypress-chrome-for-testing-default-browser.md). Contagem física total conferida em `04/12/2026`: **311 arquivos `.js` em `tests/`**, sendo **278 arquivos `*.test.js`** (`200` em `tests/unit/`, `75` em `tests/integration/` — dos quais `14` são `*.db.test.js` somando `115` testes em PostgreSQL real — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 05/12/2026 (Ciclo 3 Mercado Pago — `ADR-0051`):** ampliadas `tests/integration/api/webhooks/mercadopago.test.js` (corpo primitivo/array, `data.id` divergente/ambíguo, `Cache-Control`), `tests/integration/api/admin/internal-products.test.js` (default de frete só na criação e `PUT` parcial com igualdade exata), `tests/integration/api/admin/orders.test.js` (corpo plano, filtros em array/fora de enum, estorno com status inesperado → `502`), `tests/integration/api/checkout.test.js` (`parsePositiveInt` e `401` público genérico), `tests/unit/lib/domain/orders.test.js` (cursor, `keptPendingCount`, terminais, alerta logístico), `tests/unit/lib/payment/mercadopago.test.js` (`lastFourDigits`), `tests/unit/scripts/check-mp-production-readiness.test.js` (novas checagens), `tests/integration/domain/products.db.test.js` (`19` testes com PostgreSQL real) e `tests/unit/components/Admin/AdminSales.test.js` (mensagem contextual + alerta logístico). Suíte completa local: **264 suítes / 2.433 testes** em jsdom, **14 suítes / 116 testes** no PostgreSQL real e `39/39` cenários E2E em Chrome for Testing; `test:ci` com thresholds verdes e `0` ruído de console. Contagem física permanece **311 arquivos `.js` em `tests/`** (**278 `*.test.js`**).
>
> **Acréscimo de 05/12/2026 (Cobertura dedicada das páginas do cliente — `MP-DIAG-17` / `AC-MP-17`):** ampliadas [`tests/unit/pages/minha-conta.test.js`](../tests/unit/pages/minha-conta.test.js) (`6 → 9` testes, elevando `pages/minha-conta.js` para **`100%` Stmts/Lines / `100%` Funcs / `96,29%` Branch**) e [`tests/unit/pages/checkout.test.js`](../tests/unit/pages/checkout.test.js) (`9 → 16` testes, elevando `pages/checkout/[id].js` para **`98,57%` Stmts/Lines / `100%` Funcs / `83,81%` Branch`**), permitindo incluir ambas as páginas em `collectCoverageFrom` e adicionar seus `coverageThreshold` dedicados (`88/95/92/92` e `80/95/90/90`) em `jest.config.js`. Suíte completa local em jsdom passou para **264 suítes / 2.443 testes** (cobertura global **`97,47% Stmts/Lines | 89,40% Branch | 96,91% Funcs`**, `test:ci` verde e `0` ruído de console). Contagem física permanece **311 arquivos `.js` em `tests/`** (**278 `*.test.js`**).
>
> **Acréscimo de 08/12/2026 (Datas de pedido/cancelamento/pagamento em `/minha-conta` — `ADR-0059`):** criada [`tests/unit/utils/format-order-date.test.js`](../tests/unit/utils/format-order-date.test.js) (`formatOrderDateTime` e `resolveOrderDateTime` com **100%** Stmts/Branch/Funcs/Lines em `utils/format-order-date.js`) e ampliadas [`tests/unit/pages/minha-conta.test.js`](../tests/unit/pages/minha-conta.test.js) (`9 → 11` testes; `pages/minha-conta.js` em **`100%` Stmts/Lines/Funcs | `98,38%` Branch**), [`tests/unit/lib/domain/orders.test.js`](../tests/unit/lib/domain/orders.test.js) (asserções SQL de `paid_at`/`cancelled_at` com cast `::text`) e [`tests/integration/domain/orders.db.test.js`](../tests/integration/domain/orders.db.test.js) (`10` testes em PostgreSQL 15 real validando a migration `026`, imutabilidade frente a edições de `tracking_code`, reversão para `awaiting_payment` e recuperação tardia). Execução validada em `08/12/2026`: **268 suítes / 2.483 testes** em jsdom (`14` suítes / `118` testes pulados no runner jsdom, `6/6` snapshots, `0` ruído de console via `test:check-console-noise`), e **14 suítes / 118 testes** em PostgreSQL 15 real (`npm run test:db:container`). Contagem física conferida em `08/12/2026`: **315 arquivos `.js` em `tests/`**, sendo **282 arquivos `*.test.js`** (`204` em `tests/unit/`, `75` em `tests/integration/` — dos quais `14` são `*.db.test.js` somando `118` testes em PostgreSQL real — mais `3` em `tests/examples/` e `tests/mocks/`).
>
> **Acréscimo de 08/12/2026 (`Código de rastreio` condicionado em `/minha-conta`):** ampliada [`tests/unit/pages/minha-conta.test.js`](../tests/unit/pages/minha-conta.test.js) (`11 → 12` testes, validando toda a matriz de `resolveTrackingCodeDisplay`: `Aguardando pagamento` pré-pagamento/status desconhecido/ausente, `Aguardando postagem` em `paid`/`preparing`/`shipped`/`delivered`, código cadastrado com `.trim()` e em branco em `cancelled`), elevando `pages/minha-conta.js` para **`100%` Stmts/Lines/Funcs | `98,59%` Branch**. Execução validada localmente: **268 suítes / 2.484 testes** em jsdom (`14` suítes / `118` testes pulados no runner jsdom, `6/6` snapshots, `0` ruído de console via `test:check-console-noise`); contagem física inalterada (**315 `.js`** / **282 `*.test.js`**).

> **Acréscimo de 10/12/2026 (falsos positivos do bench — fixture do `fixer` e detector de memória, [ADR-0008](adr/0008-modelos-free-por-agente-sem-repeticao.md) §10/12 noite):** sem arquivo novo. `tests/unit/scripts/bench-conferencia.test.js` passou a cobrir `analiseMemoria` e `extrairTools` (sondagem de catálogo não conta como consulta; chamada real via `execute`/CLI conta; `memory_read_page` com a página da resposta contamina; comando multilinha; `saida` de `state.output` com fallback), `tests/unit/scripts/bench-contaminacao.test.js` ganhou o formato real da saída (`state.output`) e `tests/unit/scripts/bench-preparar-copia.test.js` ganhou `copiarDoHead lê o HEAD, não o disco sujo` (repo git temporário mínimo). Suíte completa local em jsdom passou de `269` suítes / `2.495` testes para **`269` suítes / `2.511` testes** (`+16`, `0` skipped, `6/6` snapshots), com cobertura global estável em **`97,31% Stmts/Lines | 89,29% Branch | 96,95% Funcs`**. Contagem física inalterada: **283 arquivos `*.test.js`** (`205` em `tests/unit/`, `75` em `tests/integration/`, `2` em `tests/examples/` e `1` em `tests/mocks/`).
>
> **Acréscimo de 10/12/2026 (`OCOR-2026-12-10-03` — observabilidade de cadência e contrato de `load-tests.yml`, [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md)):** criada [`tests/unit/github-workflows/load-tests-workflow.test.js`](../tests/unit/github-workflows/load-tests-workflow.test.js) (`4` casos em `@jest-environment node`) travando o contrato do workflow e a paridade de `cron: '17 4 * * *'` com `github-actions-helper.js` e `summarize-k6-reports.js`, e ampliadas [`tests/unit/scripts/check-github-actions.test.js`](../tests/unit/scripts/check-github-actions.test.js) (`21 → 25` casos: `parseDailyCronUtc`, detecção de slot diário omitido com `gap < 36h`, escalada progressiva `#62`–`#68` + controles negativos e síntese CLI) e [`tests/unit/scripts/summarize-k6-reports.test.js`](../tests/unit/scripts/summarize-k6-reports.test.js) (`10 → 13` casos: prioridade `GITHUB_RUN_CREATED_AT`/`timestampSource`, `GITHUB_EVENT_SCHEDULE` dinâmico e emissão em falhas precoces sem relatórios). Suíte completa local em jsdom (`npm run test:coverage:log` + `test:check-console-noise`): **`270` suítes / `2.522` testes** (`+11`, `0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura **`97,30% Stmts/Lines | 89,28% Branch | 96,94% Funcs`**. Contagem física conferida em `tests/`: **317 arquivos `.js`**, sendo **284 arquivos `*.test.js`** (`206` em `tests/unit/`, `75` em `tests/integration/` — dos quais `14` são `*.db.test.js` com `118` testes em PostgreSQL real —, `2` em `tests/examples/` e `1` em `tests/mocks/`).
>
> **Acréscimo de 11/12/2026 (`5.18`–`5.23` / `OCOR-2026-12-10-04` e `05`):** criada [`tests/unit/lib/api/adminCrudHandler.test.js`](../tests/unit/lib/api/adminCrudHandler.test.js) (`4` testes), registradas [`tests/unit/hooks/usePerformanceMetrics.test.js`](../tests/unit/hooks/usePerformanceMetrics.test.js) e [`tests/unit/github-workflows/test-db-coverage-guard.test.js`](../tests/unit/github-workflows/test-db-coverage-guard.test.js), e ampliadas [`tests/unit/domain/posts.test.js`](../tests/unit/domain/posts.test.js), [`tests/unit/lib/domain/orders.test.js`](../tests/unit/lib/domain/orders.test.js) (`44` testes), [`tests/integration/api/products.test.js`](../tests/integration/api/products.test.js), [`tests/integration/api/admin/orders.test.js`](../tests/integration/api/admin/orders.test.js), [`tests/integration/api/checkout.test.js`](../tests/integration/api/checkout.test.js), [`tests/unit/tests-hygiene/rate-limit-keys.test.js`](../tests/unit/tests-hygiene/rate-limit-keys.test.js), [`tests/unit/scripts/check-github-actions.test.js`](../tests/unit/scripts/check-github-actions.test.js) (`27` testes) e [`tests/unit/github-workflows/test-coverage-comment.test.js`](../tests/unit/github-workflows/test-coverage-comment.test.js). Suíte jsdom verificada: **`271/271` suítes / `2.542/2.542` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura **`98,22% Stmts/Lines | 90,47% Branch | 97,76% Funcs`**. Contagem física conferida em `tests/`: **318 arquivos `.js`**, sendo **285 `*.test.js`** (`207` `tests/unit/`, `75` `tests/integration/`, `2` `tests/examples/` e `1` `tests/mocks/`).
>
> **Acréscimo de 12/12/2026 (margem residual dos gates do ADR-0060):** ampliadas [`tests/integration/api/admin/internal-products.test.js`](../tests/integration/api/admin/internal-products.test.js) (`search` não-string e `> 200` caracteres → `400`), [`tests/integration/api/customer/orders.test.js`](../tests/integration/api/customer/orders.test.js) (reconciliação com `orders: []` preserva o pedido original) e [`tests/integration/api/webhooks/mercadopago.test.js`](../tests/integration/api/webhooks/mercadopago.test.js) (`data.id` do corpo em array/objeto, query ambígua/tipo inesperado → `400` antes da assinatura, `500` seguro com o rate limit falhando e metadados ausentes da API oficial em produção). Cobertura dos gates: `pages/api/admin/internal-products.js` **`100%` L / `85,94%` B** (`+3,94 pp` sobre `82`), `pages/api/webhooks/mercadopago.js` **`100%` L / `95,00%` B** (`+10,00 pp` sobre `85`), `pages/api/customer/orders.js` **`100%` L/B/F** e `lib/api/permissions.js` inalterado em `100/100/100/100`. Suíte jsdom verificada com `npm run test:coverage:log`: **`272/272` suítes / `2.557/2.557` testes** (`exit 0`, `0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,24% Stmts/Lines | 90,62% Branch | 97,79% Funcs`**; thresholds de `jest.config.js` mantidos inalterados. Contagem física conferida em `tests/`: **319 arquivos `.js`**, sendo **286 `*.test.js`** (`208` `tests/unit/`, `75` `tests/integration/`, `2` `tests/examples/` e `1` `tests/mocks/`).
>
> **Acréscimo de 12/12/2026 (Design System / Ciclo 3 — `DS-08`..`DS-10`, `PR-08`..`PR-10`):** [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) expandida de `11` para **`15` invariantes** (`coverage-db`/`.eslintcache` ignorados, `13` arquivos dinâmicos / `16` arquivos zero-obrigatório para `style={{`, `skip-link` + `#main-content`, proibição de `<Button size="sm">` no público e allowlist restrita de `7` hexes de marca); ampliadas [`tests/unit/components/Admin/AdminSales.test.js`](../tests/unit/components/Admin/AdminSales.test.js) (`18` casos, cobrindo `<time>` de `created_at`/`paid_at`/`cancelled_at`, CSV pt-BR com 3 datas e badge `"Aguardando pagamento"`), [`tests/unit/pages/minha-conta.test.js`](../tests/unit/pages/minha-conta.test.js) (`13` casos), [`tests/unit/pages/checkout.test.js`](../tests/unit/pages/checkout.test.js) (`17` casos), [`tests/unit/pages/entrar.test.js`](../tests/unit/pages/entrar.test.js) (`14` casos) e [`tests/unit/pages/login.test.js`](../tests/unit/pages/login.test.js) (`6` casos). Suíte completa em jsdom (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`): **`272/272` suítes / `2.566/2.566` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,24% Stmts/Lines | 90,62% Branch | 97,79% Funcs`**, `bench-ground-truth.test.js` **`16/16`** e `agent-docs-contract.test.js` **`3/3`**. Contagem física permanece **319 `.js`** / **286 `*.test.js`**.
>
> **Acréscimo de 12/12/2026 (Fechamento estrutural da reincidência `PR-05`):** [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) ampliada de `15` para **`18` invariantes** (endurecendo `<Button>` público `>= 44px` via `size="lg"/"xl"` ou classe CSS Module com `min-height >= 44px` e acrescentando bloqueio global de `<a>`/`<Link>` sem `className` + paridade `.actionLink` nos comprovantes MP, integridade global de `AppIcon`/classes `.module.css` com allowlist congelada de `3` itens legados em `Sidebar.js`/`BaseCard.js`, e `aria-label`/`scope` em `<table>`/`<th>`); [`tests/unit/tests-hygiene/agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) passou de `3` para **`4` testes** travando as regras anti-`PR-05` em `AGENTS.md` e `.opencode/oh-my-opencode-slim/*_append.md`; ampliadas [`tests/unit/components/Admin/AdminSales.test.js`](../tests/unit/components/Admin/AdminSales.test.js) (`18 → 19` casos: tabela semântica, `role="tabpanel"`, `role="status"` no loading, `delivery_address.complement` no modal e `#modal-tracking-code` com `.modalInput`), [`tests/unit/pages/checkout.test.js`](../tests/unit/pages/checkout.test.js) (`17` casos: `.actionLink`, `.actionRow .actionLink` e `role="status"` no loading) e [`tests/unit/pages/minha-conta.test.js`](../tests/unit/pages/minha-conta.test.js) (`13` casos: `role="status"` no loading). Suíte completa em jsdom (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`): **`272/272` suítes / `2.571/2.571` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,24% Stmts/Lines | 90,63% Branch | 97,79% Funcs`**, `bench-ground-truth.test.js` **`16/16`**. Contagem física permanece **319 `.js`** / **286 `*.test.js`**.
>
> **Acréscimo de 12/12/2026 (limpeza das referências CSS órfãs da invariante #17):** removida a allowlist `EXCECOES_CLASSE_CSS_LEGADA` de [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) (`18` invariantes mantidas, agora sem exceção de classe CSS Module): `components/Layout/Sidebar.js` deixou de referenciar `styles.collapsed`/`styles.collapsible` (inexistentes em `Sidebar.module.css`) e `components/UI/BaseCard.module.css` recuperou `.mediaImage` no fim do arquivo (preservando a âncora `:130` do canário do bench). [`tests/unit/components/UI/Card.test.js`](../tests/unit/components/UI/Card.test.js) passou de `8` para **`9` casos** com o contrato estático de `.mediaImage` (`width: 100%`, `object-fit: cover`, `display: block`). Suíte completa em jsdom (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`): **`272/272` suítes / `2.572/2.572` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,24% Stmts/Lines | 90,62% Branch | 97,79% Funcs`** (`Sidebar.js` `99,04%` L / `91,42%` B; `BaseCard.js` `100%` L / `88,88%` B), `bench-ground-truth.test.js` **`16/16`**. Contagem física permanece **319 `.js`** / **286 `*.test.js`**.
>
> **Acréscimo de 15/12/2026 (Fechamento do Ciclo 6 de melhoria dos agentes — `OC-32`..`OC-41`):** criada [`tests/unit/scripts/bench-conferir-fixer.test.js`](../tests/unit/scripts/bench-conferir-fixer.test.js) (`3` casos iniciais, ampliada na rodada de verificação de `OP-30`–`OP-35` para **`4` casos** em `@jest-environment node` cobrindo também restauração no `finally` após erro pós-`aplicarRegressao`) travando a guarda fail-closed `exigirArvoreLimpa`/`restaurarArvore` em `scripts/bench/papeis/conferir-fixer.js`; ampliada [`tests/unit/scripts/bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js) para exigir exclusão de `docs/PLANO_ACAO_BENCH_NEXT_16.5.md`; ampliada [`tests/unit/tests-hygiene/api-handler-return.test.js`](../tests/unit/tests-hygiene/api-handler-return.test.js) (`1 → 2` testes) barrando `return <asyncFn>(...)` sem `await` dentro de blocos `try`; ampliada [`tests/unit/tests-hygiene/jest-config.test.js`](../tests/unit/tests-hygiene/jest-config.test.js) (`3 → 4` testes, incluindo os `12` gates por diretório além dos `13` por arquivo e `global`/`jest.config.db.js` do [ADR-0060](adr/0060-gates-de-cobertura-por-arquivo-e-suite-de-banco.md)); ampliada [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) com sanidade explícita de `<Button size="sm" className={styles.touchButton}>` bloqueado no público; e ampliada [`tests/unit/tests-hygiene/agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`4 → 5` testes, reforçando asserções de `arvore.js`/`--saida`, tetos `105`/`46.080`/`850`, `"0 skipped"`/`jest.config.db.js` e `size="sm"` vedado em `docs/ARQUITETURA_SITE_PUBLICO.md`). Suíte completa em jsdom (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`): **`273/273` suítes / `2.579/2.579` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,24% Stmts/Lines | 90,62% Branch | 97,79% Funcs`**, `bench-ground-truth.test.js` **`16/16`** e `agent-docs-contract.test.js` **`5/5`**. Contagem física conferida em `tests/`: **320 arquivos `.js`**, sendo **287 `*.test.js`** (`209` `tests/unit/`, `75` `tests/integration/`, `2` `tests/examples/` e `1` `tests/mocks/`).
>
> **Acréscimo de 17/12/2026 (Fechamento acionável Google Sign-In `H1`/`H4`/`H6` e `ML_ACCESS_TOKEN` — [`ADR-0063`](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)):** sem novos arquivos de teste (contagem física inalterada: **320 `.js`** / **287 `*.test.js`**); ampliadas `10` suítes jsdom + `1` DB: `tests/unit/lib/infra/redis.test.js` (`redisSetIfNotExists`), `tests/unit/lib/cache.test.js` (`claimOneTimeKey`/`isOneTimeKeyClaimed`), `tests/unit/lib/auth/customer-auth.test.js` (`customerGoogleNonce` helpers e atributos do cookie), `tests/unit/lib/auth/google-id-token.test.js` (`expectedNonce` + `timingSafeEqual` + `GOOGLE_NONCE_MISSING`/`GOOGLE_NONCE_MISMATCH`), `tests/integration/api/customer/auth.test.js` (`GET ?googleNonce=1`, replay `GOOGLE_NONCE_REPLAY`, limpeza em erro não-`503` e preservação em `503`), `tests/unit/pages/entrar.test.js` (`fetchGoogleNonce` + `nonce` + retry), `tests/unit/lib/domain/customers.test.js` + `tests/integration/domain/customers.db.test.js` (`google_linked`/`has_password` sem vazar `google_id`/`password_hash`), `tests/unit/pages/minha-conta.test.js` (selo `"Conta vinculada ao Google"` + dica condicional), `tests/unit/scripts/check-env.test.js` (fallback real `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, sufixo `.apps.googleusercontent.com` e `SITE_URL` HTTPS em prod) e `tests/unit/pages/api/admin/fetch-ml.edge.test.js` (curto-circuito `401`/`403` com `logger.warn` sem vazar token e `plain_text || ''`); além do isolamento de `ML_ACCESS_TOKEN` em `tests/setup-env.js`. Suíte jsdom: **`273/273` suítes / `2.591/2.591` testes** (`0` skipped, `6/6` snapshots), cobertura global **`98,24% Stmts/Lines | 90,72% Branch | 97,82% Funcs`** (`lib/auth/customer-auth.js` `100% L / 98,3% B`, `lib/domain/customers.js` `100% L / 94,52% B`, `pages/minha-conta.js` `100% L / 98,64% B`, `pages/api/customer/auth.js` `100% L / 96,52% B`, `pages/api/admin/fetch-ml.js` `90,09% L / 85,61% B`). Nota de validação remota e local em `19/12/2026`: embora o daemon Docker permaneça ausente no sandbox local, `customers.db.test.js` e a pipeline integral foram aprovados remotamente no commit `eaef63c2` (`Test Coverage Gate (banco real)` `#271` ID `50544357430`, `E2E Isolated (Cypress)` `#280` ID `50544357274` e `Lint & Test Coverage Gate` `#286` ID `50544357414`) e revalidados no `HEAD` `1261724c` (`#272`/`#281`/`#287`, além de `logs/tests-output.log` e `logs/coverage-output.log` com `exit=0`, `0` skipped e `0` ruídos de console).
>
> **Acréscimo de 20/12/2026 (Ciclo 5 Mercado Pago — `high_risk` sensível ao meio, [`ADR-0065`](adr/0065-method-aware-mercadopago-rejection-messages.md)):** sem novos arquivos de teste (contagem física inalterada: **321 `.js`** / **288 `*.test.js`**); ampliada [`tests/unit/lib/payment/payment-status-messages.test.js`](../tests/unit/lib/payment/payment-status-messages.test.js) (`11 → 12` testes) com caso nominal para `high_risk`/`cc_rejected_high_risk` em PIX, boleto, cartão de crédito/débito, método desconhecido e ausente, preservando `processing_error`. Suíte jsdom (`npm run test:ci`): **`274/274` suítes / `2.627/2.627` testes** (`0` skipped, `6/6` snapshots, thresholds de cobertura verdes), cobertura global **`98,26% Stmts/Lines | 90,71% Branch | 97,85% Funcs`** (`lib/payment/payment-status-messages.js` `100% L / 92,52% B / 100% F`). Revisão `@oracle` (`PR-05` Público ↔ Privado) aprovada sem achado bloqueante.
>
> **Acréscimo de 20/12/2026 (Ciclo 6 Mercado Pago — Auditoria e alinhamento oficial via MCP, [`ADR-0066`](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md)):** sem novos arquivos de teste (contagem física permanece **321 `.js`** / **288 `*.test.js`**); ampliadas `10` suítes (`+10` casos): [`tests/unit/lib/payment/mercadopago.test.js`](../tests/unit/lib/payment/mercadopago.test.js) (`X-meli-session-id`, `items[]`, `payer.phone`, `complement`, `config.location.state_id`, `additional_info`, `MP_STATEMENT_DESCRIPTOR`, `expiration_time` `PT24H`/`P5D`, `boleto`, `debelo`, `in_review`, HTTP `429`/`403`/`409`/`423`, `402 high_risk`, `order_already_canceled` e `buildMercadoPagoWebhookManifest`), [`tests/unit/lib/payment/payment-status-messages.test.js`](../tests/unit/lib/payment/payment-status-messages.test.js) (`TRANSIENT_PAYMENT_STATUSES`, novos códigos Orders API e `boleto`/`pec`), [`tests/unit/pages/checkout.test.js`](../tests/unit/pages/checkout.test.js) (`security.js` `v2`, `X-Meli-Session-Id` sem duplicar no body, remoção de `trackingDisabled: true` e escopo `debelo`/Caixa), [`tests/unit/pages/minha-conta.test.js`](../tests/unit/pages/minha-conta.test.js) (`boleto`/`bolbradesco` sem rótulo duplicado), [`tests/unit/components/Admin/AdminSales.test.js`](../tests/unit/components/Admin/AdminSales.test.js) (`getPaymentMethodLabel` `boleto`/`bolbradesco` em tabela/modal/CSV), [`tests/integration/api/checkout.test.js`](../tests/integration/api/checkout.test.js) (`X-Meli-Session-Id` + HTTP `429` `Retry-After`), [`tests/integration/api/webhooks/mercadopago.test.js`](../tests/integration/api/webhooks/mercadopago.test.js) (`in_review` → `in_process` e liquidação `boleto`), [`tests/unit/lib/domain/orders.test.js`](../tests/unit/lib/domain/orders.test.js) (TTL `120h` para `boleto` e proteção `in_process`), [`tests/unit/scripts/verify-mp-webhook.test.js`](../tests/unit/scripts/verify-mp-webhook.test.js) e [`tests/unit/scripts/check-mp-production-readiness.test.js`](../tests/unit/scripts/check-mp-production-readiness.test.js); além do isolamento de `MP_STATEMENT_DESCRIPTOR` em [`tests/setup-env.js`](../tests/setup-env.js). Validação remota e local confirmada no commit `d53101e8`: no GitHub Actions (`2026-12-21T01:35:39Z`), `Lint & Test Coverage Gate` `#290` ([ID `50708501717`](https://github.com/caminhar-deus/Caminhar/actions/runs/50708501717), incluindo `actionlint`/`lint:workflows`), `Test Coverage Gate (banco real)` `#275` ([ID `50708501584`](https://github.com/caminhar-deus/Caminhar/actions/runs/50708501584), validando `*.db.test.js` em PostgreSQL real) e `E2E Isolated (Cypress)` `#284` ([ID `50708501592`](https://github.com/caminhar-deus/Caminhar/actions/runs/50708501592)) concluídos em `success`, somando `55/55` runs `success` na janela de 7 dias (`Load Tests (k6)` `#79` ID [`50611776668`](https://github.com/caminhar-deus/Caminhar/actions/runs/50611776668), `7/7`, `0` slots omitidos, sem escalada); localmente (`sha=d53101e8`), `logs/tests-output.log` (`274/274` suítes / `2.637/2.637` testes em `37,387 s`), `logs/coverage-output.log` (`135,602 s`, cobertura global **`98,25% Stmts/Lines | 90,73% Branch | 97,86% Funcs`** — `mercadopago.js` `99,60% L / 87,47% B`, `payment-status-messages.js` `100% L / 92,66% B`, `pages/api/checkout.js` `100% L / 93,12% B`, `pages/api/webhooks/mercadopago.js` `100% L / 95,04% B`, `pages/checkout/[id].js` `97,62% L / 82,49% B`, `pages/minha-conta.js` `100% L / 97,36% B`, `AdminSales.js` `98,72% L / 89,45% B`), `logs/eslint.log` (`0` erros/avisos) e `logs/diag-actions-cron.log` todos com `exit=0`, `0` skipped e `0` ruídos de console.
>
> **Acréscimo de 20/12/2026 (Ciclo 4 Mercado Pago — `MP-DIAG-19` a `MP-DIAG-26`, [`ADR-0064`](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md)):** criada [`tests/unit/instrumentation.test.js`](../tests/unit/instrumentation.test.js) (guarda `NEXT_RUNTIME` de `register()` em `instrumentation.js`, agora em `collectCoverageFrom`/threshold por arquivo) e ampliadas `14` suítes: `tests/unit/lib/domain/orders.test.js` e `tests/integration/domain/orders.db.test.js` (`admin_cancelled_without_api_refund` × `approved` repetido — `MP-DIAG-19`), `tests/integration/api/checkout.test.js` (`409 CHECKOUT_IN_PROGRESS` + `Retry-After`, `503 CHECKOUT_PERSISTENCE_ERROR` sem cancelar — `MP-DIAG-20`), `tests/unit/scripts/check-mp-production-readiness.test.js` (asserções nominais de `debit_card`/prefixos e checklist `ADR-0062` — `MP-DIAG-21`), `tests/unit/lib/maintenance/order-expiration-scheduler.test.js` e `tests/unit/scripts/expire-abandoned-orders.test.js` (`parseOptionalMs` com `""`, `lock_not_acquired`, `client.release(err)`, `logger.info`/`warn`, `products:*` em terminais — `MP-DIAG-22`), `tests/integration/api/admin/orders.test.js` (auditoria com os cinco contadores), `tests/unit/components/Admin/AdminSales.test.js` (toasts de lock, erro, resumo parcial com `keptPendingCount`/terminais, `duration: 10000` — `MP-DIAG-23`), `tests/integration/api/webhooks/mercadopago.test.js`, `tests/unit/lib/payment/mercadopago.test.js`, `tests/integration/api/customer/orders.test.js`, `tests/integration/api/admin/internal-products.test.js` (`stock: ''`/`shipping_cost: ''` → `400`) e `tests/unit/pages/checkout.test.js` (refresh único em `401`, `5xx`/429 com mensagem local, link `/minha-conta` em `409`/`503` sem rotacionar chave — `MP-DIAG-24`); mais `tests/unit/tests-hygiene/jest-config.test.js` (`instrumentation.js` + grupo `'lib/maintenance/'` `82/95/92/92` — `MP-DIAG-25`). Suíte jsdom (`npm run test:ci` e `npm run test:coverage:log` + `test:check-console-noise`): **`274/274` suítes / `2.626/2.626` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,25% Stmts/Lines | 90,69% Branch | 97,84% Funcs`** (`instrumentation.js` `100/100/100/100`; `lib/maintenance/` `97,16% L | 87,35% B | 100% F`). PostgreSQL real (`npm run test:db:container`): **`14/14` suítes / `120/120` testes**. Contagem física conferida em `tests/`: **321 arquivos `.js`**, sendo **288 `*.test.js`** (`210` `tests/unit/`, `75` `tests/integration/`, `2` `tests/examples/` e `1` `tests/mocks/`).
>
> **Acréscimo de 22/12/2026 (Fechamento do backlog UI/acessibilidade `PR-05` — [`melhoria_mercadopago.md`](melhoria_mercadopago.md) §4.11 item 8):** criadas **2 novas suítes** em `tests/unit/utils/` — [`tests/unit/utils/keyboardNavigation.test.js`](../tests/unit/utils/keyboardNavigation.test.js) (`5` casos, `100%` Stmts/Branch/Funcs/Lines em `utils/keyboardNavigation.js`) e [`tests/unit/utils/customerSessionRefresh.test.js`](../tests/unit/utils/customerSessionRefresh.test.js) (`5` casos, `100%` Stmts/Branch/Funcs/Lines em `utils/customerSessionRefresh.js`) — e ampliadas **12 suítes unitárias existentes** (`checkout.test.js`, `minha-conta.test.js`, `entrar.test.js`, `admin.test.js`, `AdminSales.test.js`, `AdminProducts.test.js`, `AdminVideos.test.js`, `AdminUsers.test.js`, `RateLimitViewer.test.js`, `ImageUploadField.test.js`, `ToggleField.test.js` e `ContentTabs.test.js`), além das asserções E2E em `cypress/e2e/design_responsive_a11y.cy.js`. Suíte jsdom (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`): **`276/276` suítes / `2.660/2.660` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,34% Stmts/Lines | 90,81% Branch | 98,02% Funcs`** (`pages/checkout/[id].js` `97,97% L / 82,56% B / 100% F`, `pages/minha-conta.js` `100% L / 96,90% B / 100% F`, `AdminSales.js` `99,34% L / 89,78% B / 100% F`, `AdminUsers.js`/`AdminVideos.js`/`ImageUploadField.js`/`ToggleField.js` em `100%`), mais `css-tokens.test.js` (`18/18`), `bench-ground-truth.test.js` (`16/16`), `npm run lint:log`, `lint:chars`, `npm run lint:workflows` (`actionlint 1.7.12`), `security:check-*`, `knip` e `npm run build` verdes (`test:db:container` e `test:e2e:isolated` bloqueados localmente por `docker-down`). Contagem física conferida em `tests/`: **323 arquivos `.js`**, sendo **290 `*.test.js`** (`212` `tests/unit/`, `75` `tests/integration/`, `2` `tests/examples/` e `1` `tests/mocks/`).
>
> **Acréscimo de 22/12/2026 (Fechamento do Ciclo 7 de melhoria dos agentes — `OC-42`..`OC-50` / `OP-36`..`OP-41`, incluindo confronto dedicado `§25.7`):** ampliadas [`tests/unit/tests-hygiene/agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`5 → 6` casos, travando todas as cláusulas de `OP-36`–`OP-41`, inclusive as `6` mutações `mercadopago-mcp-server`, `collectCoverageFrom`, `AC-MP-28`, anti-micro-commit pós-CI, `_lint/report.md` e contratos `ADR-0064`/`0066`), [`tests/unit/tests-hygiene/jest-config.test.js`](../tests/unit/tests-hygiene/jest-config.test.js) (igualdade exata das chaves de `coverageThreshold` em `jest.config.js` e `jest.config.db.js`) e [`tests/unit/scripts/check-mp-production-readiness.test.js`](../tests/unit/scripts/check-mp-production-readiness.test.js) (`7 → 8` casos, cobertura nominal por `check.id` para valores literais `""` de `.env.example` e divergência `MP_ENABLE_DEBIT_CARD` vs `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD`); corrigidas também `AGENTS.md` §7.1 (`instrumentation.js` em `collectCoverageFrom`), [`docs/PROJECT_raiz.md`](PROJECT_raiz.md) (§4.2/§4.3) e `§5.16` (`12 → 13` gates por diretório). Suíte jsdom (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log` + `check-jest-console-noise.js logs/coverage-output.log`): **`276/276` suítes / `2.662/2.662` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,34% Stmts/Lines | 90,81% Branch | 98,02% Funcs`**, `agent-docs-contract.test.js` **`6/6`**, `css-tokens.test.js` **`18/18`**, `bench-ground-truth.test.js` **`16/16`**, `jest-config.test.js` **`4/4`**, `check-mp-production-readiness.test.js` **`8/8`**, `npm run lint`, `npm run lint:chars`, `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql`, `npm run security:check-credentials`, `npm run knip` e `npm run build` aprovados (`test:db:container` e `test:e2e:isolated` bloqueados localmente por `docker-down`). Contagem física inalterada: **323 arquivos `.js`**, sendo **290 `*.test.js`** (`212` `tests/unit/`, `75` `tests/integration/`, `2` `tests/examples/` e `1` `tests/mocks/`).
>
> **Acréscimo de 23/12/2026 (Fechamento do Ciclo 4 de Design System — `DS-11`..`DS-13`, `PR-11`..`PR-12`, reincidência parcial `PR-05` e testes SSR→`hydrateRoot`):** ampliadas **15 suítes unitárias** sem criação de novos arquivos (contagem física mantida em **323 `.js`** / **290 `*.test.js`**): [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) (`18 → 20` invariantes: #19 exigindo `aria-label`/`aria-labelledby` em `role="tablist"`/`role="radiogroup"` com `>= 8` grupos e #20 vedando `"Preview"` em inglês em JSX `alt`/`title`/`aria-label`), [`tests/unit/tests-hygiene/agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`6 → 7` casos, travando a sincronia `PR-11`/`DS-11` entre `AdminPosts`, `ContentTabs`, `ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md` e `design-system/pages/{home,posts,admin}.md`), [`tests/unit/components/Features/ContentTabs/ContentTabs.test.js`](../tests/unit/components/Features/ContentTabs/ContentTabs.test.js) (`7` casos — `aria-label`, fallback `role="status"` e novo caso `SSR -> hidratação` com `renderToString` + `hydrateRoot`), [`tests/unit/components/Features/Testimonials/index.test.js`](../tests/unit/components/Features/Testimonials/index.test.js) (`h2` → `h3` sem `h4`), [`tests/unit/components/Admin/AdminPosts.test.js`](../tests/unit/components/Admin/AdminPosts.test.js) (subabas `tablist`/`tab`/`tabpanel`, roving tabindex/`ArrowRight`/`Home`/`End`/`ArrowLeft` e `role="alert"` em `CategorySelectField`), [`tests/unit/pages/admin.test.js`](../tests/unit/pages/admin.test.js) (`12` casos — headings `h2`/`h3`, `<Spinner>` único, `name="site_title"`/`site_subtitle`, `alt` pt-BR e novo caso `SSR -> hidratação` do loading inicial com `renderToString` + `hydrateRoot`), [`tests/unit/components/Admin/AdminUsers.test.js`](../tests/unit/components/Admin/AdminUsers.test.js) (`<h2>Carregando...</h2>` sem duplicar `role="status"`), [`tests/unit/components/Admin/Tools/RateLimitViewer.test.js`](../tests/unit/components/Admin/Tools/RateLimitViewer.test.js) (`<h2>Rate Limiting</h2>` e whitelist `aria-invalid`/`aria-describedby`), [`tests/unit/components/Admin/Tools/IntegrityCheck.test.js`](../tests/unit/components/Admin/Tools/IntegrityCheck.test.js) (`<h2>`/`<h3>`), [`tests/unit/components/Admin/Managers/BackupManager.test.js`](../tests/unit/components/Admin/Managers/BackupManager.test.js) (`<h2>`/`<h3>` e `role="status"`), [`tests/unit/components/Admin/UrlField.test.js`](../tests/unit/components/Admin/UrlField.test.js) (`<p>` de prévia, `title` pt-BR e `aria-invalid`/`aria-describedby`/`role="alert"`), [`tests/unit/components/Admin/ImageUploadField.test.js`](../tests/unit/components/Admin/ImageUploadField.test.js) (`alt` pt-BR `"Pré-visualização..."`), [`tests/unit/components/Admin/AdminRolesTab.test.js`](../tests/unit/components/Admin/AdminRolesTab.test.js) (`role="group"`/`aria-labelledby`/`aria-describedby`/`role="alert"`), [`tests/unit/pages/minha-conta.test.js`](../tests/unit/pages/minha-conta.test.js) (`role="status"` no loading inicial) e [`tests/unit/pages/entrar.test.js`](../tests/unit/pages/entrar.test.js) (`name`/`aria-invalid`/`aria-describedby`). Suíte jsdom (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`): **`276/276` suítes / `2.672/2.672` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,34% Stmts/Lines | 90,87% Branch | 98,03% Funcs`** (`AdminPosts.js` `100% L / 90,76% B`, `AdminUsers.js` e `AdminRolesTab.js` `100%`, `UrlField.js` `98,94% L / 94,59% B`, `ImageUploadField.js` `100%`, `IntegrityCheck.js` `100% L / 96,25% B`, `RateLimitViewer.js` `97,88% L / 84,74% B`, `BackupManager.js` `97,26% L / 87,50% B`, `ContentTabs` `99,14% L / 90,47% B`, `Testimonials` `98,62% L / 90,90% B`, `minha-conta.js` `100% L / 96,90% B`), mais `css-tokens.test.js` **`20/20`**, `agent-docs-contract.test.js` **`7/7`**, `bench-ground-truth.test.js` **`16/16`**, `npm run lint`, `npx eslint cypress/e2e/design_responsive_a11y.cy.js`, `npm run lint:chars` (`880` arquivos), `npm run security:check-sql`, `npm run security:check-credentials`, `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip` e `npm run build` aprovados (`test:db:container` e `test:e2e:isolated` pendentes por daemon Docker local inativo; ainda em `23/12/2026`, com o daemon restabelecido, `npm run test:db:container` passou com **`14/14` suítes / `120/120` testes** e `npm run test:e2e:isolated` com **`12/12` specs / `52/52` cenários**, ambos `exit 0`, já com o seletor do autor de `cypress/e2e/dicas.cy.js` sincronizado para `<h3>`); na CI pós-push (commit `606be80e`, 23/12/2026), `Lint & Test Coverage Gate` (Run `51423112691`), `E2E Isolated (Cypress)` (Run `51423112712`) e `Test Coverage Gate (banco real)` (Run `51423112749`) concluíram com `success`).
>
> **Acréscimo de 23/12/2026 (guarda de `X-Content-Type-Options: nosniff` global — [ADR-0067](adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md)):** sem novos arquivos (contagem física mantida em **323 `.js`** / **290 `*.test.js`**); [`tests/unit/next.config.test.js`](../tests/unit/next.config.test.js) passou de `8` para **`9` testes**, com caso novo exigindo que a única regra de `headers()` que declara `X-Content-Type-Options` seja `/(.*)` e que o valor seja exatamente `nosniff` — bloqueando exceções para `/_next/*` que tentem silenciar o aviso de MIME de `_clientMiddlewareManifest.js` no Next.js `16.5.3` em dev (mecanismo, probe ao vivo e decisão em [`docs/melhoria_design.md`](melhoria_design.md) §6.9; `next.config.js` não foi alterado, preservando as âncoras do canário). Suíte jsdom (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`): **`276/276` suítes / `2.673/2.673` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,34%` Stmts/Lines | `90,87%` Branch | `98,03%` Funcs**, `next.config.test.js` **`9/9`**, `bench-ground-truth.test.js` **`16/16`**, `agent-docs-contract.test.js` **`7/7`**, `npm run lint` e `npm run lint:chars` (`881` arquivos) aprovados (`exit 0`).
>
> **Acréscimo de 23/12/2026 (Confronto e fechamento estrutural da reincidência parcial `PR-05` do Ciclo 4 — [`docs/melhoria_design.md`](melhoria_design.md) §6.9):** sem novos arquivos (contagem física mantida em **323 `.js`** / **290 `*.test.js`**); [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) corrigiu `removerComentariosJsPreservandoLinhas` (`accept="image/*"`) e passou de `20` para **`22` invariantes** (`#21` `<label>` órfão e `#22` hierarquia semântica de headings); [`tests/unit/tests-hygiene/agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`7` casos) passou a exigir também cobertura de irmãos da mesma pasta/família, backlogs itemizados e [`fixer_append.md`](../.opencode/oh-my-opencode-slim/fixer_append.md); e ampliadas `7` suítes unitárias cobrindo as lacunas residuais (`tests/unit/pages/minha-conta.test.js`, `tests/unit/pages/admin.test.js`, `tests/unit/components/Admin/Tools/RateLimitViewer.test.js`, `tests/unit/components/Admin/Tools/IntegrityCheck.test.js`, `tests/unit/components/Admin/AdminPosts.test.js`, `tests/unit/components/Admin/AdminRolesTab.test.js`, `tests/unit/components/Admin/UrlField.test.js`). Suíte jsdom verificada (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`): **`276/276` suítes / `2.675/2.675` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,36% Stmts/Lines | 90,87% Branch | 98,03% Funcs`** (`RateLimitViewer.js` `98,67% L / 85,71% B`, `minha-conta.js` `100% L / 96,96% B`, `IntegrityCheck.js` `100% L / 96,25% B`, `AdminPosts.js` `100% L / 90,76% B`, `AdminRolesTab.js`/`ImageUploadField.js`/`AdminUsers.js`/`CacheManager.js` `100%`, `UrlField.js` `98,94% L / 94,59% B`), `css-tokens.test.js` **`22/22`**, `agent-docs-contract.test.js` **`7/7`**, `bench-ground-truth.test.js` **`16/16`**, `npm run lint`, `npm run lint:chars` (`881` arquivos), `npm run security:check-sql`, `npm run security:check-credentials`, `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip` e `npm run build` aprovados (`exit 0`; `test:db:container` e `test:e2e:isolated` bloqueados localmente por Docker parado).
>
> **Acréscimo de 23/12/2026 (Reconciliação final das 6 melhorias recomendadas do Ciclo 4 — [`docs/melhoria_design.md`](melhoria_design.md) §6.10):** sem novos arquivos (contagem física mantida em **323 `.js`** / **290 `*.test.js`**); [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) manteve `22` invariantes ampliando `#19` com `detectarItensAriaSemRoving` (`tabIndex` + `aria-selected`/`aria-checked` em todo `role="tab"`/`role="radio"`, `>= 8` itens); ampliadas [`ContentTabs.test.js`](../tests/unit/components/Features/ContentTabs/ContentTabs.test.js) (heading nível `2` em `PlaceholderContent`), [`Testimonials/index.test.js`](../tests/unit/components/Features/Testimonials/index.test.js) (`type="button"` nas setas do carrossel) e [`ProductCard.test.js`](../tests/unit/components/Features/Products/ProductCard.test.js) (`type="button"` e `<svg aria-hidden="true" focusable="false">` nos botões de imagem), além de `#customer-phone` em [`design_responsive_a11y.cy.js`](../cypress/e2e/design_responsive_a11y.cy.js). Suíte completa verificada pós-edição e revalidada em `sha=0adf3a85` (`logs/tests-output.log` em `40,3 s`, `logs/coverage-output.log` em `125,962 s` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`, `logs/eslint.log` e `logs/diag-actions-cron.log`, todos `exit 0`): **`276/276` suítes / `2.675/2.675` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,36% Stmts/Lines | 90,87% Branch | 98,03% Funcs`** (`ProductCard.js` `100%`, `ContentTabs/index.js` `99,14% L / 90,47% B`, `Testimonials/index.js` `98,62% L / 90,90% B`), `css-tokens.test.js` **`22/22`**, `agent-docs-contract.test.js` **`7/7`**, `bench-ground-truth.test.js` **`16/16`**, `npm run lint`, `npx eslint cypress/e2e/design_responsive_a11y.cy.js`, `npm run lint:chars` (`881` arquivos), `npm run security:check-sql` (`284`), `npm run security:check-credentials` (`119`), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip`, `npm run build` (`9/9` estáticas + `next-sitemap`) e `npm run test:e2e:isolated` (**`12/12` specs / `52/52` cenários** em `00:41`) aprovados (`exit 0`). Na CI pós-push sobre `0adf3a85` (`2026-12-24T02:12:54Z` / `23/12/2026 BRT`, `logs/github-actions-snapshot.json` com `0` falhas ativas): `Lint & Test Coverage Gate` `#306` ([ID `51489372216`](https://github.com/caminhar-deus/Caminhar/actions/runs/51489372216)), `E2E Isolated (Cypress)` `#300` ([ID `51489372294`](https://github.com/caminhar-deus/Caminhar/actions/runs/51489372294)) e `Test Coverage Gate (banco real)` `#291` ([ID `51489372342`](https://github.com/caminhar-deus/Caminhar/actions/runs/51489372342)), além de `Load Tests (k6)` `#82` ([ID `51321731908`](https://github.com/caminhar-deus/Caminhar/actions/runs/51321731908)), todos concluídos em `success`.
>
> **Acréscimo de 24/12/2026 (Guarda de hexes e fallbacks CSS-in-JS — [`docs/melhoria_design.md`](melhoria_design.md) §6.11):** sem novos arquivos em `tests/` (contagem física mantida em **323 `.js`** / **290 `*.test.js`**); [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) foi ampliada de `22` para **`23` invariantes** sobre **`46`** arquivos `.css` (`LazyIframe.module.css` incluído, `BASELINE_STYLE_INLINE` reduzida de `24` para **`21`** ocorrências em `13` arquivos após `LazyIframe.js` `5 → 2`) e todos os `.js`/`.jsx` em `pages/` (incluindo `pages/api/`) e `components/`, validando fallbacks `var(--token, fallback)` contra `variables.css`, vetando hexes avulsos com allowlist token-backed restrita a `_document.js` (`<meta>`) e `placeholder-image.js` (SVG) e verificando contraste AA (`≥ 4,5:1`) em `_app.js`, `placeholder-image.js` e `criticalCSSRaw.js`; ampliadas também [`tests/unit/components/Performance/CriticalCSS.test.js`](../tests/unit/components/Performance/CriticalCSS.test.js) (`+1` caso: fallbacks canônicos, foco duplo no `.skip-link` e `scroll-behavior:auto!important` em `prefers-reduced-motion`) e [`tests/unit/components/Performance/LazyIframe.test.js`](../tests/unit/components/Performance/LazyIframe.test.js) (`+1` caso: teclado `Enter`/`Espaço`, `aria-hidden="true"` no overlay e ausência de hexes inline). Suíte completa em `jsdom` (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`): **`276/276` suítes / `2.678/2.678` testes** (`6/6` snapshots, `0` skipped, `0` ruídos de console), cobertura global **`98,37% Stmts/Lines | 90,88% Branch | 98,14% Funcs`** (`criticalCSSRaw.js` `100%`, `LazyIframe.js` `98,61% L / 97,87% B / 100% F`, `CriticalCSS.js` `94,28% L / 81,81% B / 100% F`), `css-tokens.test.js` **`23/23`**, `agent-docs-contract.test.js` **`7/7`**, `bench-ground-truth.test.js` **`16/16`**, `npm run lint`, `npm run lint:chars` (`882` arquivos), `npm run security:check-sql` (`284`), `npm run security:check-credentials` (`119`), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip` e `npm run build` (`9/9` estáticas + `next-sitemap`) todos `exit 0` (`test:db:container` e `test:e2e:isolated` bloqueados localmente por daemon Docker parado).
>
> **Acréscimo de 24/12/2026 (Fechamento integral das 7 oportunidades `5.24`–`5.30` — [`docs/retorno_da_semana.md`](retorno_da_semana.md)):** criada [`tests/integration/domain/maintenance.db.test.js`](../tests/integration/domain/maintenance.db.test.js) (`3` testes com 2 `pg.Pool` distintos sobre o advisory lock `724001336` em PostgreSQL real, elevando `tests/` para **325 `.js`** / **292 `*.test.js`**, com `15` `*.db.test.js` / `124` testes cobrindo `19/19` tabelas de `EXPECTED_SCHEMA` e `'lib/maintenance/**/*.js'` incluído em `jest.config.db.js`); ampliadas [`tests/unit/pages/api/admin/fetch-ml.edge.test.js`](../tests/unit/pages/api/admin/fetch-ml.edge.test.js) (`fetch-ml.js` `90,09% → 98,91%` Lines / `85,61% → 94,35%` Branch sem alterar `fetch-ml.js`), [`tests/integration/api/admin/internal-products.test.js`](../tests/integration/api/admin/internal-products.test.js) + [`tests/unit/domain/products.test.js`](../tests/unit/domain/products.test.js) + [`tests/unit/components/Admin/AdminSales.test.js`](../tests/unit/components/Admin/AdminSales.test.js) (`internal-products.js` `100%` Lines / `90,12%` Branch, validação estrita `400` para `stock`/`shipping_cost`), [`tests/integration/domain/posts.db.test.js`](../tests/integration/domain/posts.db.test.js) (`15 → 16` testes para `tags`/`post_tags`), [`tests/unit/pages/checkout.test.js`](../tests/unit/pages/checkout.test.js) (`checkout/[id].js` `98,91%` Lines / `85,65%` Branch), [`tests/unit/pages/login.test.js`](../tests/unit/pages/login.test.js) (`login.js` `100%` Lines / `97,22%` Branch), [`tests/unit/hooks/useAdminCrud.test.js`](../tests/unit/hooks/useAdminCrud.test.js) (`useAdminCrud.js` `98,90%` Lines / `90,29%` Branch), [`tests/integration/api/dicas.test.js`](../tests/integration/api/dicas.test.js) (`dicas.js` `100%` L/B/F), [`tests/unit/domain/videos.test.js`](../tests/unit/domain/videos.test.js) (`videos.js` `100%` L/B/F), [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) (`BASELINE_STYLE_INLINE` `21 → 20` após limpeza em `AdminCategories.js`), [`tests/unit/tests-hygiene/jest-config.test.js`](../tests/unit/tests-hygiene/jest-config.test.js) (`pages/{entrar,admin,login}.js` nos `16` gates por arquivo de `jest.config.js` e `lib/maintenance/` em `jest.config.db.js`) e [`tests/unit/github-workflows/test-coverage-comment.test.js`](../tests/unit/github-workflows/test-coverage-comment.test.js) (`24/24`, step `Upload npm Audit Report`). Suíte jsdom verificada (`npm run test:log` + `npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`): **`277/277` suítes / `2.707/2.707` testes** (`0` skipped, `6/6` snapshots, `0` ruídos bloqueantes e **`0` blocos `console.log`**), cobertura global **`98,44% Stmts/Lines | 91,25% Branch | 97,64% Funcs`** (`pages/entrar.js` `97,66% L / 84,61% B`, `pages/admin.js` `87,58% L / 74,14% B`, `pages/login.js` `100% L / 97,22% B`), além de todos os gates estáticos e `npm run build` verdes (`maintenance.db.test.js`, `posts.db.test.js` e Cypress E2E validados estaticamente localmente e pendentes de container no CI por Docker parado).
>
> **Acréscimo de 26/12/2026 (Execução dos `8` requisitos parcialmente conformes do Ciclo 7 MP e correção pós-CI — [`ADR-0069`](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)):** sem criação de novos arquivos (contagem física permanece **325 `.js`** / **292 `*.test.js`**); ampliadas `13` suítes `jsdom` (`check-mp-production-readiness.test.js`, `payment-status-messages.test.js`, `mercadopago.test.js`, `reconcile-orders.test.js`, `orders.test.js`, `api/checkout.test.js`, `api/webhooks/mercadopago.test.js`, `api/admin/orders.test.js`, `api/stats.test.js`, `pages/checkout.test.js`, `pages/minha-conta.test.js`, `pages/document-csp.test.js`, `AdminSales.test.js`) e `2` suítes DB (`orders.db.test.js` ampliada para `14` testes: órfão fail-closed `REC-MP-04`, `claimOrderForRefund`/`releaseOrderRefundClaim`, caso isolado do filtro `ticket`/`boleto`/`bolbradesco` e lookup de chargeback por `mp_transaction_id`; e `admin-stats.db.test.js` com `6` pedidos cobrindo `ticket`/`boleto`/`bolbradesco`, `awaiting_payment=2` e `cancelled=1`, totalizando **`126` testes em `15` `*.db.test.js`**), somando `+20` casos na suíte `jsdom` e isolando `MP_LIVE_MODE_CONFIRMED` em [`tests/setup-env.js`](../tests/setup-env.js). Suíte completa (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`): **`277/277` suítes / `2.727/2.727` testes**, `6/6` snapshots, `0` skipped, `0` ruídos de console (`console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,44% Stmts/Lines | 90,82% Branch | 97,67% Funcs`** (`orders.js` `100% L / 85,20% B`, `mercadopago.js` `99,25% L / 85,61% B`, `payment-status-messages.js` `99,47% L / 93,22% B`, `reconcile-orders.js` `95,58% L / 85,96% B`, `api/checkout.js` `100% L / 88,78% B`, `api/webhooks/mercadopago.js` `100% L / 91,04% B`, `api/admin/orders.js` `99,45% L / 94,54% B`, `api/admin/stats.js` `100%`, `checkout/[id].js` `98,90% L / 85,74% B`, `minha-conta.js` `100% L / 97,08% B`, `AdminSales.js` `99,35% L / 92,08% B`), mais `lint`, `lint:chars`, `security:check-sql`, `security:check-credentials`, `lint:workflows`, `knip`, `build` e `mp:preflight` aprovados; na CI sobre `54f358cf`, `Lint & Test Coverage Gate` e `E2E Isolated (Cypress)` foram aprovados, e os `2` erros de fixture acusados em `Test Coverage Gate (banco real)` estão corrigidos aguardando reexecução no CI (Docker local parado).
> **Acréscimo de 26/12/2026 (Fechamento de `REQ-MP-09` e `REQ-MP-11` do Ciclo 7 MP — [`ADR-0070`](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)):** sem criação de novos arquivos de teste (contagem física permanece **325 `.js`** / **292 `*.test.js`**); ampliadas `6` suítes `jsdom` (`mercadopago.test.js`, `reconcile-orders.test.js`, `orders.test.js` com teste de seam real `createInternalOrder` → `createMercadoPagoPayment` + divergências `REQ-MP-09`, `api/webhooks/mercadopago.test.js`, `payment-status-messages.test.js`, `AdminSales.test.js`, somando `+8` casos na suíte `jsdom`) e `orders.db.test.js` (`15` testes, totalizando **`127` testes em `15` `*.db.test.js`**). Validação completa pós-edição (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`): **`277/277` suítes / `2.735/2.735` testes**, `6/6` snapshots, `0` skipped, `0` ruídos de console (`console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,38% Stmts/Lines | 90,60% Branch | 97,69% Funcs`** (`orders.js` `98,89% L / 83,62% B`, `mercadopago.js` `98,54% L / 85,95% B`, `reconcile-orders.js` `95,86% L / 88,40% B`, `payment-status-messages.js` `99,48% L / 93,65% B`, `api/webhooks/mercadopago.js` `100% L / 90,21% B`, `AdminSales.js` `99,36% L / 91,54% B`), mais `lint`, `lint:chars`, `security:check-sql`, `security:check-credentials`, `lint:workflows`, `knip`, `build` e testes de higiene documental (`agent-docs-contract.test.js`) aprovados; `orders.db.test.js` (`15` testes) aguarda execução no CI por daemon Docker local parado.
> **Acréscimo de 27/12/2026 (Proteção `/checkout/[id]` + `ALLOWED_DEV_ORIGINS`):** sem criação de novos arquivos de teste (contagem física permanece **325 `.js`** / **292 `*.test.js`**); ampliadas `4` suítes unitárias ([`tests/unit/utils/resolve-next.test.js`](../tests/unit/utils/resolve-next.test.js), [`tests/unit/pages/entrar.test.js`](../tests/unit/pages/entrar.test.js), [`tests/unit/pages/checkout.test.js`](../tests/unit/pages/checkout.test.js) e [`tests/unit/next.config.test.js`](../tests/unit/next.config.test.js), somando `+13` casos na suíte `jsdom`) e incluída `ALLOWED_DEV_ORIGINS` em [`tests/setup-env.js`](../tests/setup-env.js). Validação completa pós-edição (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`): **`277/277` suítes / `2.748/2.748` testes**, `6/6` snapshots, `0` skipped, `0` ruídos de console (`console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,39% Stmts/Lines | 90,69% Branch | 97,69% Funcs`** (`pages/checkout/[id].js` `98,91% L / 87,02% B`, `pages/entrar.js` `98,05% L / 85,38% B`, `utils/resolve-next.js` `95,12% L / 94,73% B`), mais `lint`, `lint:chars`, `security:check-sql`, `security:check-credentials`, `lint:workflows`, `knip` e `build` aprovados; suítes DB (`*.db.test.js`) e E2E (`Cypress`) não alteradas nesta entrega.

> **Acréscimo de 28/12/2026 (Cobertura dedicada de `components/UI/icons.js` — [`PLANO_ACAO_COBERTURA_ICONS.md`](PLANO_ACAO_COBERTURA_ICONS.md)):** criada [`tests/unit/components/UI/icons.test.js`](../tests/unit/components/UI/icons.test.js) (`8` casos cobrindo o fallback `ICON_PATHS.info` da linha `247`, até então o único branch descoberto de `icons.js`), elevando `icons.js` de `100% Stmts/Lines/Funcs | 50% Branch` para **`100%` em todas as métricas**. Suíte jsdom (`npm run test:coverage:log`): **`278/278` suítes / `2.756/2.756` testes**, `6/6` snapshots, `0` skipped, cobertura global **`98,39% Stmts/Lines | 90,71% Branch | 97,69% Funcs`** (agregado `components/UI` com Branch `91,38%`). Contagem física em `tests/`: **326 arquivos `.js`**, sendo **293 `*.test.js`** (`214` em `tests/unit/`, `76` em `tests/integration/`, `2` em `tests/examples/` e `1` em `tests/mocks/`).
>
> **Acréscimo de 28/12/2026 (Correção §7.1/§7.2 de `components/UI/icons.js` — [`PLANO_ACAO_CORRECAO_ICONS.md`](PLANO_ACAO_CORRECAO_ICONS.md)):** sem arquivo novo (contagem física inalterada: **326 `.js`** / **293 `*.test.js`**, `214` em `tests/unit/`); ampliados os `3` arquivos do contrato de ícones — [`icons.test.js`](../tests/unit/components/UI/icons.test.js) (`8 → 9`: loop dos `12` nomes herdados de `Object.prototype` provando o fallback `info` sem `console.error`, com spy restaurado em `try/finally`; caso de `defaultIcons` com `aria-hidden`/`focusable`), [`Alert.test.js`](../tests/unit/components/UI/Alert.test.js) (`3 → 5`: protótipo + precedência de `icon`) e [`Toast.test.js`](../tests/unit/components/UI/Toast.test.js) (`8 → 9`: protótipo + `srOnly` como texto) — somando **`+4` casos**. Suíte jsdom (`npm run test:coverage:log`): **`278/278` suítes / `2.760/2.760` testes** (antes `2.756`), `6/6` snapshots, `0` skipped, `0` ruídos de console no log local, cobertura global **`98,39% Stmts/Lines | 90,72% Branch | 97,69% Funcs`** (agregado `components/UI` Branch `91,38% → 91,74%`); `icons.js` permanece **`100%`** em todas as métricas (`BRF/BRH 4/4` no `lcov` — o ternário do `Object.hasOwn` adicionou um branch, exercitado nos dois lados).
>
> **Acréscimo de 28/12/2026 (Pendências §9 de `icons.js`: SVGs decorativos, lookups e alvo 44px do Toast — [`PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md`](PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md)):** criadas [`tests/unit/utils/cssClass.test.js`](../tests/unit/utils/cssClass.test.js) (`6` casos: protótipo em objeto comum, proxy `String(prop)`, colisão própria `toString`, `styles` nulo) e [`tests/unit/components/UI/StateMessages.test.js`](../tests/unit/components/UI/StateMessages.test.js) (`5` casos, import real); ampliadas `15` suítes existentes (`+25` casos: par `aria-hidden`/`focusable` nos `14` SVGs, className sem lixo de protótipo via `utils/cssClass.js`/guards `Object.hasOwn`, contrato CSS do fechar do Toast a `44px`) — somando **`+36` casos**. Suíte jsdom (`npm run test:coverage:log`): **`280/280` suítes / `2.796/2.796` testes** (antes `278`/`2.760`), `6/6` snapshots, `0` skipped, `0` ruídos de console no log local, cobertura global **`98,39% Stmts/Lines | 90,78% Branch | 97,70% Funcs`** (agregado `components/UI` Branch `91,74% → 92,77%`; `cssClass.js` e `StateMessages.js` a `100%`). Contagem física em `tests/`: **328 arquivos `.js`**, sendo **295 `*.test.js`** (`216` em `tests/unit/`, `76` em `tests/integration/`, `2` em `tests/examples/` e `1` em `tests/mocks/`). E2E isolado: `design_responsive_a11y.cy.js` `6/6` nos 4 viewports; `checkout.cy.js` com 1 falha **pré-existente comprovada na base `85596896`** (mesma assertion `x-meli-session-id` sem esta entrega; ver §11 do plano vinculado).

> **Acréscimo de 29/12/2026 (Pendências restantes do §9: limpar 44px + teclado, mapas Admin, `checkout.cy.js` e higiene do `Toast.test.js` — [`PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`](PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md)):** nenhuma suíte nova; ampliadas `8` suítes existentes com **`+16` casos** (Input/Select: limpar focável, ausente com `disabled` e contrato CSS do `::before` 44×44; Select: casos de teclado do combobox; galerias: contrato CSS do `::before` 44×44; IntegrityCheck/UrlField/AdminSales: chave-protótipo nos mapas com guard `Object.hasOwn`), mais `Toast.test.js` tocado sem caso novo (só higiene do `doMock` com `try/finally`+`dontMock`) — total de **9 arquivos de teste tocados**. Suíte jsdom (`npm run test:coverage:log`): **mantidas `280/280` suítes**, testes **`2.796/2.796 → 2.812/2.812`**, `6/6` snapshots, `0` skipped, `0` ruídos de console, cobertura global **`98,39% Stmts/Lines | 90,81% Branch | 97,70% Funcs`**. Contagens físicas inalteradas: **328 arquivos `.js`**, **295 `*.test.js`** (`216` unit). E2E isolado: `checkout.cy.js` **6/6** após intercept spec-only de `**/v2/security.js*` (H1 — `security.js` real sobrescrevia o stub; sem tocar em produto MP) e `design_responsive_a11y.cy.js` **6/6** nos 4 viewports.
>
> **Acréscimo de 29/12/2026 (Pendências remanescentes do §7: limpar Admin 44px, rótulo do `Select` custom e precedência `clearable × rightAddon` — [`PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`](PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md)):** nenhuma suíte nova; ampliadas `5` suítes existentes com **`+19` casos líquidos** ([`Input.test.js`](../tests/unit/components/UI/Input.test.js): precedência `rightAddon` > `clearable` com/sem valor e `disabled`, controle positivo `clearable` sozinho, mock local Proxy de `styleMock` e `describedBy` sem `errorMessage`; [`Select.test.js`](../tests/unit/components/UI/Select.test.js): caso custom substituído/expandido com nome acessível por `aria-labelledby`, clique no `span` focando/aberto via `mouseDown`, `aria-controls` por estado, `describedBy` nos dois modos e ref externo; contratos CSS `fs.readFileSync` + clique real de `Limpar busca` em [`AdminCrudBase.test.js`](../tests/unit/components/Admin/AdminCrudBase.test.js), contrato em [`AdminSales.test.js`](../tests/unit/components/Admin/AdminSales.test.js) e [`ImageUploadField.test.js`](../tests/unit/components/Admin/ImageUploadField.test.js)). Suíte jsdom (`npm run test:coverage:log`): **mantidas `280/280` suítes**, testes **`2.812/2.812 → 2.831/2.831`**, `6/6` snapshots, `0` skipped, `0` ruídos de console, cobertura global **`98,4% Stmts/Lines | 90,81% Branch | 97,8% Funcs`** (tabela do log). Contagens físicas inalteradas: **328 arquivos `.js`**, **295 `*.test.js`** (`216` unit). E2E isolado (`npm run test:e2e:isolated`, exit `0`): **53/53** specs, `design_responsive_a11y.cy.js` incluído nos 4 viewports; gates `lint`, `lint:chars` (`898` arquivos), `knip`, `security:check-sql` (`285`), `security:check-credentials` (`120`), `lint:workflows` e `build` aprovados.
>
> **Acréscimo de 30/12/2026 (Pendências latentes do §9: teclado/`aria-activedescendant` do combobox custom, política de `...props`, `aria-disabled` e overflow do hit-area do preview — [`PLANO_ACAO_PENDENCIAS_LATENTES_UI.md`](PLANO_ACAO_PENDENCIAS_LATENTES_UI.md)):** nenhuma suíte nova; ampliadas `3` suítes existentes com **`+25` casos líquidos** ([`Select.test.js`](../tests/unit/components/UI/Select.test.js): tabelas de teclado A/B/C, `activeIndex` por assinatura, pulo de `disabled`, activedescendant no div/input, caracter de composição de handlers com guarda de transição interna (prova relativa + contagem exata), blocklist/`name`/`aria-describedby` mesclado, `aria-disabled` nos dois modos e contrato CSS `.optionActive`/`.disabled .select`; [`ImageUploadField.test.js`](../tests/unit/components/Admin/ImageUploadField.test.js): contrato `fs.readFileSync` do piso `:has` 40×40; [`css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js): +1 entrada nominal `Select.module.css|.disabled .select` em `EXCECOES_TEXT_TERTIARY`, sem caso novo — total de **3 arquivos de teste tocados**). Revisão final do @oracle reprovou 1 bloqueante (nativo perdendo `onKeyDown`/`onClick`), corrigido e reconfirmado APROVADO no mesmo ciclo. Suíte jsdom (`npm run test:coverage:log`): **mantidas `280/280` suítes**, testes **`2.831/2.831 → 2.856/2.856`**, `6/6` snapshots, `0` skipped, `0` ruídos de console, cobertura global **`98,32% Stmts/Lines | 90,78% Branch | 97,82% Funcs`** (tabela do log). Contagens físicas medidas na execução: **328 arquivos `.js`**, **295 `*.test.js`**, **280 suítes**. E2E isolado (`npm run test:e2e:isolated`, exit `0`): **53/53** specs, `design_responsive_a11y.cy.js` incluído nos 4 viewports; gates `lint`, `lint:chars` (`899` arquivos), `knip`, `security:check-sql` (`285`), `security:check-credentials` (`120`), `lint:workflows` e `build` aprovados.
>
> **Acréscimo de 30/12/2026 (Pendências nomeadas do §9 do plano latentes: composição `clearable + rightAddon`, typeahead no custom não-buscável e política de `...props` do `Input` — [`PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md`](PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md)):** nenhuma suíte nova; ampliadas `3` suítes existentes com **`+20` casos líquidos** ([`Select.test.js`](../tests/unit/components/UI/Select.test.js): `describe('typeahead (f)')` com os 14 casos da §4.B — fechado commitando/prefixo multi-char com fixtures determinísticas dos dois ramos (A2, prova direta de A1 com opção `Ameixa`), wrap, ciclo por repetição, acentos/caixa pt-BR, expiração 500ms com fake timers, única candidata `disabled`, aberto movendo a ativa sem commitar, espaço/modificadores, consumidor 1× com `defaultPrevented`, searchable intacto, ciclo de vida e unmount com `jest.getTimerCount()===0`; [`Input.test.js`](../tests/unit/components/UI/Input.test.js): 3 casos de precedência reescritos como composição (com valor + clique obrigatório `onClear`/`onChange`, sem valor, `disabled`), smoke sm/lg, controle `rightAddon` sozinho, contrato CSS das 4 regras combinadas e 3 casos de política de props (`aria-describedby` mesclado inclusive `''` filtrado, blocklist `role`/`aria-invalid`/`children`/`dangerouslySetInnerHTML`, pass-through `type`/`name`/`defaultValue`/`data-*`/`tabIndex`); [`TextField.test.js`](../tests/unit/components/Admin/TextField.test.js): contrato vivo `type="email"` + `onBlur` chegando ao `<input>`). Revisões @oracle: plano APROVADO COM AJUSTES (A1–A12 incorporados; A1 = commit de typeahead fechado sem resetar o buffer); final APROVADO COM AJUSTES MENORES (2 reforços de prova/higiene aplicados e focados revalidados 143/143). Suíte jsdom (`npm run test:coverage:log`): **mantidas `280/280` suítes**, testes **`2.856/2.856 → 2.876/2.876`**, `6/6` snapshots, `0` skipped, `0` ruídos de console, cobertura global **`98,34% Stmts/Lines | 90,79% Branch | 97,83% Funcs`** (tabela do log); `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log` 280/280 sem skips. Contagens físicas inalteradas: **328 arquivos `.js`** em `tests/`, **295 `*.test.js`** (`216` unit). E2E isolado (`npm run test:e2e:isolated`, exit `0`): **53/53** specs, `design_responsive_a11y.cy.js` incluído nos 4 viewports; gates `lint`, `lint:chars` (`900` arquivos), `knip`, `security:check-sql` (`285`), `security:check-credentials` (`120`), `lint:workflows`, `build` e `bench-ground-truth.test.js` aprovados (sem recalibração de `scripts/bench/`).
>
> **Acréscimo de 30/12/2026 (Cobertura de branches de `components/Layout/Grid.js` — [`PLANO_ACAO_COBERTURA_GRID.md`](PLANO_ACAO_COBERTURA_GRID.md)):** nenhuma suíte nova; ampliada [`Grid.test.js`](../tests/unit/components/Layout/Grid.test.js) de `5 → 12` casos (`+7`: defaults de `Grid` sem variáveis responsivas nem atributo `style`, `rowGap`/`columnGap`/`className`/props, `responsive` booleano com `columns={4}` nos cinco breakpoints, `responsive` objeto parcial `{sm:2, lg:6}` com `columns={4}` provando cascata e fallback literal `1`, `Grid.Item` sem spans com `className`/`id`, `Grid.Auto` com `--min-width: 250px` padrão e `Grid.Responsive` sem props com breakpoints `1/2/3/4/5` — mais o contrato estático de `.rowGapLg`/`.columnGapXl` em `Grid.module.css` via `fs.readFileSync` no caso 2). Revisão do plano pelo @oracle: **APROVADO COM AJUSTES** (A1–A9 incorporados, incluindo a divergência JSDoc × `return 1` de `getColsValue` registrada como pendência fora de escopo); revisão final **APROVADO** (recomendação do contrato estático aplicada; duplicação de asserções do caso 1 mantida por A1). Suíte jsdom (`npm run test:coverage:log`, exit `0`): **mantidas `280/280` suítes**, testes **`2.876/2.876 → 2.883/2.883`**, `6/6` snapshots, `0` skipped, cobertura global **`98,37% Stmts/Lines | 90,87% Branch | 97,83% Funcs`**; `Grid.js` de **`94,27% Stmts/Lines | 60% Branch | 100% Funcs`** para **`100%` em todas as métricas** (`LF:192/LH:192`, `BRF/BRH 23/23` no `lcov` final, sem linhas descobertas em `logs/coverage-output.log:59`). Gates: `test:check-console-noise` no log local (`0` ruídos; o canônico `coverage-output.txt` é nome de artefato de CI), `check-db-suites-ran.js --mode=jsdom` (`280/280` sem skips), `lint`, `lint:chars`, `knip` e higiene (`agent-docs-contract`, `jest-config`, `css-tokens`, `bench-ground-truth`: `51/51`) aprovados. Contagens físicas inalteradas: **328 arquivos `.js`** em `tests/`, **295 `*.test.js`** (`216` unit); nenhuma alteração de produção, gate ou `scripts/bench/` (sem recalibração).

> **Acréscimo de 31/12/2026 (Pendências §7.1/§7.5/§7.6 de `Grid.js` — [`PLANO_ACAO_GRID_PENDENCIAS.md`](PLANO_ACAO_GRID_PENDENCIAS.md)):** nenhuma suíte nova; ampliada [`Grid.test.js`](../tests/unit/components/Layout/Grid.test.js) de `12 → 26` casos (`+14` líquidos, 1 renomeado/atualizado): cascata com `columns` como fallback no objeto parcial + `Grid.Responsive` sem `default` → `1`, endurecimento A1 (`columns={0}` booleano/objeto e valor `'abc'` ignorado pela cascata), `null` como ausente (`responsive={null}` sem `style`, `columns={null}` sem lançar), `responsive` string truthy como booleano, merge de `style` do consumidor vencendo por propriedade nos 3 subcomponentes com estilo interno, camada 1 (geração de classes sob mock local Proxy de `styleMock`, padrão `Input.test.js`) e camada 2 (existência programática dos `73` nomes do domínio em `Grid.module.css` via `fs.readFileSync`). Revisões: plano @oracle **APROVADO COM AJUSTES** (A1–A6; sem ADR); final @oracle (Front-End-Checklist) **APROVADO**. Suíte jsdom (`npm run test:coverage:log`, exit `0`): **mantidas `280/280` suítes**, testes **`2.883/2.883 → 2.897/2.897`**, `6/6` snapshots, `0` skipped, cobertura global **`98,37% Stmts/Lines | 90,88% Branch | 97,83% Funcs`**; `Grid.js` segue **`100%` em todas as métricas** (`LF:207/LH:207`, `BRF/BRH 35/35` no `lcov` final, `logs/coverage-output.log:59`). Gates: focada `26/26`, higiene (`css-tokens`, `agent-docs-contract`, `bench-ground-truth`: `47/47`), `lint`/`lint:chars` (`902` arquivos)/`knip` exit `0`, `test:check-console-noise` no log local (`0` ruídos), `check-db-suites-ran.js --mode=jsdom` (`280/280` sem skips). Contagens físicas inalteradas (nenhum arquivo novo): **328 arquivos `.js`**, **295 `*.test.js`**; sem `test:db:container`/Cypress (zero SQL; nenhum spec usa `Grid`).
