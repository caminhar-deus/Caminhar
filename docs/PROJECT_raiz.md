# Documentação de Análise — Arquivos da Raiz do Projeto (`/`)

> **Data da análise:** 02/08/2026 — revisão completa em 23/09/2026
> > **Atualização pontual:** 05/12/2026 — `next.config.js` passa a anunciar `X-Idempotency-Key` em `Access-Control-Allow-Headers` na regra CORS de `/api/:path*` (`ADR-0051`), e `jest.config.js` passa a incluir `pages/checkout/[id].js` e `pages/minha-conta.js` em `collectCoverageFrom` e `coverageThreshold` (`MP-DIAG-17` / `AC-MP-17`). **12/12/2026:** novo arquivo da raiz `instrumentation.js` (hook `register()` do Next.js que inicia o agendador de expiração de pedidos — §3.7, `ADR-0062`); `.env.example` ganhou `ORDER_EXPIRATION_SCHEDULER`, `ORDER_EXPIRATION_INTERVAL_MS` e `ORDER_EXPIRATION_INITIAL_DELAY_MS`. **15/12/2026:** `.ai-memory.toml` atualizado para `37` linhas (`workspace = "pessoal"`, `project = "caminhar"`, `[briefing]` e `[capture].ignore_paths`) sob `ai-memory 3.7.5 (client)` e `ai-memory 3.7.5 (server)` (§10.1), e escopo/contagem da raiz reconciliados (`38` arquivos no disco: `36` versionados + `.env` e `.env.local`). **20/12/2026 (`ADR-0066`):** `next.config.js` adiciona `X-Meli-Session-Id` em `Access-Control-Allow-Headers` (preservando a âncora de linha `:89` do bench) e `.env.example` inclui `MP_STATEMENT_DESCRIPTOR` (`29` variáveis). **22/12/2026 (reconciliação Ciclo 7 / `OP-39`):** atualizadas as seções §4.2 (`jest.config.js`: `192` linhas, `testPathIgnorePatterns` excluindo `*.db.test.js`, `instrumentation.js` em `collectCoverageFrom`, global `87/94/95/95`, `13` gates por diretório incluindo `lib/maintenance/` e `13` gates por arquivo — `ADR-0060`/`0064`) e §4.3 (`jest.config.db.js`: `45` linhas, `collectCoverageFrom` com `lib/auth/**/*.js` e `pages/api/admin/stats.js`, e `coverageThreshold` em `lib/domain/` e `pages/api/admin/stats.js`). **23/12/2026 (`ADR-0067`):** `next.config.js` permaneceu inalterado (âncoras `:78`/`:89` preservadas); o `X-Content-Type-Options: nosniff` global foi mantido apesar do aviso de dev do Next.js `16.5.3` sobre `_clientMiddlewareManifest.js` e ganhou guarda em `tests/unit/next.config.test.js` (§3.2). **26/12/2026 (`ADR-0069`):** `.env.example` adiciona `MP_LIVE_MODE_CONFIRMED` (`29 → 30` variáveis) para confirmação explícita de ambiente produtivo no `mp:preflight`. **27/12/2026:** `next.config.js` passa a suportar `ALLOWED_DEV_ORIGINS` via `parseAllowedDevOrigins` (preenchendo `allowedDevOrigins` no `next dev` de forma fail-closed e mantendo as âncoras `:78`, `:102-107`, `:108-113`), `.env.example` adiciona `ALLOWED_DEV_ORIGINS` (`30 → 31` variáveis) e `tests/setup-env.js` limpa a variável em testes. **01/01/2027:** `.ai-memory.toml` (`37` linhas) reativa `drop_subagent_captures = "true"` para conter saturação de `recent_sessions` por subagentes (`ADR-0035` Adendo `01/01/2027`, `OC-55`, §10.1), com guarda contratual em `tests/unit/tests-hygiene/agent-docs-contract.test.js`; na mesma data (`ADR-0071`, `OC-54`), `package.json` adiciona `audit:worktree`/`audit:status` (`83` scripts), passando a `84` scripts com `models:check:snapshot` (monitoramento do catálogo OpenCode em `logs/model-catalog-snapshot.json`), e `jest.config.base.js`, `jest.config.js`, `eslint.config.js` e `.gitignore` passam a ignorar `.audit-worktree`. **02/01/2027 ([`ADR-0072`](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md)):** removidos apenas do índice Git (`git rm --cached`, preservando os arquivos locais no disco) `estrutura.html`, `estrutura_extras.html` e `estrutura_isolados.html`, adicionados ao `.gitignore` (`156 → 164` linhas) mantendo `estrutura*.txt` versionados (`33` arquivos rastreados pelo Git na raiz; `38` no disco com `.env`, `.env.local` e os `3` HTMLs locais ignorados), e adicionados os `3` scripts `depcruise:html:{core,extras,isolados}` em `package.json` (`201` linhas, `84 → 87` scripts).
> **Objetivo:** Documentar os arquivos localizados na raiz do projeto `/home/gus/projetos/Caminhar/`, descrevendo caminho exato, arquivos acionados/relacionados, propósito e funcionamento de cada um.
> **Escopo:** Apenas os arquivos da raiz (**38 arquivos no disco** conferidos em 02/01/2027: **33** versionados no Git + **5** ignorados localmente — `.env`, `.env.local`, `estrutura.html`, `estrutura_extras.html` e `estrutura_isolados.html`; subpastas e seus arquivos não entram nesta análise, sendo citados apenas como referência). O catálogo abaixo preserva a descrição individual dos 35 itens analisados originalmente (incluindo `instrumentation.js` em §3.7; `.clineignore` não está mais presente no disco, enquanto `AGENTS.md`, `CLAUDE.md`, `opencode.jsonc` e `.env.local` passaram a integrar a raiz posteriormente). Todos os arquivos da raiz foram lidos e analisados — incluindo `.env`, `.gitignore` e `.clineignore` à época da análise. Os valores reais do `.env` não são reproduzidos neste documento por conterem segredos.

---

## Índice

1. [Descrição Geral](#descrição-geral)
2. [Estrutura de Arquivos e Pastas](#estrutura-de-arquivos-e-pastas)
3. [Configuração Principal da Aplicação](#3-configuração-principal-da-aplicação)
4. [Configuração de Testes](#4-configuração-de-testes)
5. [Ferramentas de Qualidade e Análise Estática](#5-ferramentas-de-qualidade-e-análise-estática)
6. [CI/CD e Automação (GitHub Actions)](#6-cicd-e-automação-github-actions)
7. [Documentação e Contexto](#7-documentação-e-contexto)
8. [Arquivos Gerados (Saídas da Análise Estática)](#8-arquivos-gerados-saídas-da-análise-estática)
9. [Lockfiles](#9-lockfiles)
10. [Ferramentas de IA e Controle de Versão](#10-ferramentas-de-ia-e-controle-de-versão)
11. [Resumo dos Arquivos Analisados](#resumo-dos-arquivos-analisados)

---

## Descrição Geral

Este documento registra a análise individual de todos os arquivos localizados na raiz do projeto **Caminhar** — plataforma web de conteúdo católico construída em Next.js. A raiz concentra a configuração central da aplicação (manifesto, Next.js, middleware, ambiente), a configuração das suítes de teste (Jest, Cypress), as ferramentas de qualidade e análise estática (ESLint, Knip, dependency-cruiser), a documentação de contexto e os artefatos gerados pelas ferramentas de análise. Os workflows de CI/CD não estão na raiz — ver a seção 6.

A raiz do projeto concentra atualmente **38 arquivos no disco** (`33` versionados no Git + `5` ignorados localmente — `.env`, `.env.local`, `estrutura.html`, `estrutura_extras.html`, `estrutura_isolados.html`; os 35 itens catalogados historicamente neste inventário dividiam-se em):

- **Configuração principal** — `package.json`, `next.config.js`, `next-sitemap.config.js`, `proxy.js`, `instrumentation.js`, `.env`, `.env.example`.
- **Configuração de testes** — `jest.config.base.js`, `jest.config.js`, `jest.config.db.js`, `jest.teardown.js`, `babel.jest.config.js`, `cypress.config.js` (com isolamento de ambiente em `tests/setup-env.js` e setup padronizado em `tests/setup.js`).
- **Qualidade/estática** — `eslint.config.js`, `jsconfig.json`, `knip.json`, `schema.knip.json`, `.dependency-cruiser.cjs`, `.dependency-cruiser.core.cjs`, `.dependency-cruiser.extras.cjs`, `.dependency-cruiser.isolados.cjs`.
- **Documentação/contexto** — `README.md`, `CHANGELOG.md`, `tree.txt`.
- **Arquivos gerados (análise estática)** — `estrutura.html`, `estrutura.txt`, `estrutura_extras.html`, `estrutura_extras.txt`, `estrutura_isolados.html`, `estrutura_isolados.txt`.
- **Lockfiles** — `package-lock.json`, `skills-lock.json`.
- **Ferramentas de IA e controle de versão** — `.ai-memory.toml`, `.clineignore`, `.gitignore`.

> **Nota sobre arquivos antes considerados bloqueados:** a análise anterior registrava `.env`, `.gitignore` e `.clineignore` como inacessíveis. Na análise atual os três estão acessíveis e foram analisados (seções 3.6, 10.3 e 10.2, respectivamente). Os valores reais das variáveis do `.env` não são reproduzidos neste documento.

---

## Estrutura de Arquivos e Pastas

Escopo da análise — somente os arquivos da raiz (as subpastas da raiz aparecem apenas para contexto e não foram analisadas aqui):

```text
/home/gus/projetos/Caminhar/
├── .ai-memory.toml
├── .clineignore
├── .dependency-cruiser.cjs
├── .dependency-cruiser.core.cjs
├── .dependency-cruiser.extras.cjs
├── .dependency-cruiser.isolados.cjs
├── .env
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── README.md
├── babel.jest.config.js
├── cypress.config.js
├── eslint.config.js
├── estrutura.html
├── estrutura.txt
├── estrutura_extras.html
├── estrutura_extras.txt
├── estrutura_isolados.html
├── estrutura_isolados.txt
├── instrumentation.js
├── jest.config.base.js
├── jest.config.db.js
├── jest.config.js
├── jest.teardown.js
├── jsconfig.json
├── knip.json
├── next-sitemap.config.js
├── next.config.js
├── package-lock.json
├── package.json
├── proxy.js
├── schema.knip.json
├── skills-lock.json
└── tree.txt
```

Subpastas existentes na raiz (fora do escopo, citadas como contexto ao longo do documento): `.agents/`, `.claude/`, `.clinerules/`, `.github/`, `.next/`, `.vscode/`, `__mocks__/`, `components/`, `coverage/`, `coverage-db/`, `cypress/`, `data/`, `docs/`, `examples/`, `hooks/`, `lib/`, `load-tests/`, `logs/`, `node_modules/`, `pages/`, `public/`, `reports/`, `scripts/`, `tests/`, `utils/`.

---

## 3. Configuração Principal da Aplicação

### 3.1 `package.json`

**Nome do arquivo:** `package.json`

**Caminho:** `/home/gus/Projetos/Caminhar/package.json`

**Arquivos acionados/relacionados:** é o manifesto central — virtualmente todos os arquivos de configuração da raiz são acionados por seus scripts (`jest.config.js` via `test*`, `cypress.config.js` via `cypress*`, `eslint.config.js` via `lint*`, os três configs segmentados via `depcruise:*`, `scripts/` inteiro via `db:*`/`backup:*`/`seed:*`/`migrate`/etc., `next.config.js` via `dev`/`build`/`start`, `next-sitemap.config.js` via `postbuild`); `package-lock.json` trava suas versões; `.env`/`.env.example` (`check-env` via `scripts/check-env.js`).

**Resumo:** Manifesto do projeto (201 linhas). Define nome `caminhar`, versão `1.4.0`, descrição "Plataforma web de conteúdo católico com Next.js", `type: module` (ES Modules), engine **Node.js 24.22.0 / npm 11.19.1**, repositório `github.com/caminhar-deus/Caminhar`, licença ISC e autor "Comunidade Caminhar".

- **87 scripts** organizados em categorias: env/dev (`check-env`, `dev`, `build`, `postbuild`, `start`, `dev:clean`, `analyze`, `sitemap`), lint (`lint`, `lint:log`, `lint:fix`, `lint:workflows`, `lint:chars`), knip (`knip`, `knip:watch`), diagnóstico (`diag:lsp`, `diag:reusable-workflow`, `diag:actions`, `diag:actions:snapshot`, `models:check`, `models:check:snapshot`), dependency-cruiser (`depcruise:core`/`extras`/`isolados` + `depcruise:html:core`/`depcruise:html:extras`/`depcruise:html:isolados` sob demanda conforme [ADR-0072](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md)), testes Jest (`test`, `test:log`, `test:watch`, `test:coverage*`, `test:ci`, `test:db:container*`, `test:db:unit`), warm-up (`warm-routes`, `warm:api`, `precypress:run`), Cypress/E2E (`cypress:install-browser`, `cypress:open`, `cypress:run`, `test:e2e`, `test:e2e:isolated`, `test:e2e:record`), banco (`db:init`, `db:status`, `db:shell`, `db:reset*`, `db:clean:test`, `db:clear*`, `setup:test-db`), backup (`backup:init/create/restore/logs*`), seed/migrações (`seed:all`, `migrate*`), manutenção (`cache:clear`, `settings:update`, `validate-schema`, `monitor:disk`, `clean:reports`, `clean:images`, `orders:expire`, `mp:preflight`, `audit:worktree`, `audit:status`), segurança (`security:check-sql*`, `security:check-credentials*`), testes de carga (`test:load:all`, `test:load:all:log`, `test:load:orchestrator`, `test:load:safe`, `report:load`) e bench de papéis (`bench:orch:rodar`/`bench:orch:conferir`).
- **Dependências (18):** Next.js 16, React 19 (+ `react-dom`), `@next/env`, `@upstash/redis`, `bcryptjs`, `date-fns`, `dotenv`, `formidable`, `jsdom`, `jsonwebtoken`, `pg`, `prop-types`, `react-easy-crop`, `react-hot-toast`, `sharp`, `web-vitals`, `zod`.
- **DevDependencies (34):** Jest 30, Cypress 16, ESLint 10, Knip 6, Testing Library, Faker, Testcontainers, `dependency-cruiser`, `next-sitemap`, `esbuild`, `yaml`, pacotes `@actions/*` e `vscode-*` (diagnósticos de workflow), entre outros.
- **Overrides:** `tar`, `glob`, `minimatch`, `postcss`, `uuid`, `jsdom`, `katex`, `babel-preset-current-node-syntax` — documentados via campo `_overridesReason`.
- **allowScripts:** permissão de scripts nativos para `sharp`, `cypress`, `ssh2`, `protobufjs`, `cpu-features`, `unrs-resolver` e `@parcel/watcher`.
- Detalhes de scripts relevantes: `test:e2e:record` exige `CYPRESS_RECORD_KEY`; `test:log`/`test:coverage:log`/`test:load:all:log`/`lint:log` usam `bash -c 'set -o pipefail; …'` para propagar exit code; `test:ci` usa `jest --ci --coverage --bail`; `test:db:unit` usa `--testPathPatterns` ancorado em `tests/unit/lib/db.test.js`; `test:load:orchestrator` delega a `test:load:all`.

---

### 3.2 `next.config.js`

**Nome do arquivo:** `next.config.js`

**Caminho:** `/home/gus/Projetos/Caminhar/next.config.js`

**Arquivos acionados/relacionados:** lido pelo Next.js em `dev`/`build`/`start` (scripts do `package.json`); variáveis `ALLOWED_ORIGINS` (CORS) e `ALLOWED_DEV_ORIGINS` (`allowedDevOrigins` no `next dev`) do `.env`; `proxy.js` (middleware complementar de rate limiting — este arquivo cuida de headers, aquele de proteção DDoS).

**Resumo:** Configuração principal do Next.js. Define: `serverExternalPackages: ['bcryptjs', 'jsonwebtoken']` (evita empacotamento desses módulos no servidor); customização do webpack que, em código cliente (`!isServer`), desabilita os módulos Node `fs`, `path`, `url` e `crypto` (fallback `false` — comentário do arquivo indica ser para builds não-Turbopack); o `rewrites()` que manda `/uploads/:path*` para `/api/uploads/:path*` (sem chave de fase, logo `afterFiles`); e a função `headers()` com quatro grupos:

- **Headers de segurança** para `/(.*)` (todas as rotas): `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` e `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`. O `nosniff` global permanece aplicado inclusive a `/_next/*` (`ADR-0067`, 23/12/2026): em `next dev` no Next.js `16.5.3`, o handler virtual de `server/lib/router-utils/setup-dev-bundler.js:1144-1152` serve `_clientMiddlewareManifest.js` como `application/json`, o que gera aviso de MIME no console (inerte — `page-loader.js:79-99` busca `_devMiddlewareManifest.json` em dev e em produção o manifesto é JavaScript); não há exceção para silenciá-lo, e `tests/unit/next.config.test.js` guarda que `/(.*)` é a única regra que declara `X-Content-Type-Options`, com valor exato `nosniff`.
- **CSP de conteúdo servido** em `/uploads/:path*` **e `/api/uploads/:path*`**: `Content-Security-Policy: default-src 'none'; sandbox`. Fica aqui, e não em `res.setHeader` dentro de `pages/api/uploads/[...path].js`, por dois motivos. Primeiro: `headers` roda na **etapa 1** da ordem de execução do Next, antes do filesystem (etapa 5) e antes do `afterFiles` rewrite (etapa 6), então cobre também o arquivo **legado** em `public/uploads/`, que é servido estaticamente e nunca passa pela rota, além do acesso direto por `/api/uploads/*`. Segundo: o CSP da aplicação é `<meta http-equiv>` em `pages/_document.js` e, por definição, **não vale para uma resposta servida como documento próprio** — sem este header, um `.svg` colocado no diretório executaria script em navegação direta. Verificado com `next start`: os caminhos devolvem 200 com o header, e `/login` não o recebe.
- **CORS condicional (`ADR-0047`):** em `/api/:path*`, emitido **somente** quando a primeira origem de `ALLOWED_ORIGINS` (`primaryAllowedOrigin`, via `.split(',')[0].trim()`) estiver definida no ambiente — enviando `Access-Control-Allow-Origin` com `primaryAllowedOrigin`, `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key, X-Idempotency-Key, X-Meli-Session-Id` e `Access-Control-Allow-Credentials: true`. As regras antigas duplicadas/órfãs (`/api/admin/:path*`, `/api/auth/:path*`, `/api/helper/:path*`) e a emissão de valor vazio foram removidas em `28/11/2026`.
- **`Cross-Origin-Opener-Policy` em `/entrar`:** aplica `Cross-Origin-Opener-Policy: same-origin-allow-popups` (posicionado após `/api/uploads/:path*`) para permitir a comunicação do popup de autenticação do Google Identity Services sem relaxar as demais rotas.
- **`allowedDevOrigins` opt-in (`ALLOWED_DEV_ORIGINS`):** exporta `parseAllowedDevOrigins` (após `};`, mantendo as âncoras de linha `:78`, `:102-107` e `:108-113` intactas) e popula `nextConfig.allowedDevOrigins` exclusivamente quando `ALLOWED_DEV_ORIGINS` traz hosts/wildcards válidos para uso temporário de túneis HTTPS em `next dev` (fail-closed quando ausente ou inválido).

---

### 3.3 `next-sitemap.config.js`

**Nome do arquivo:** `next-sitemap.config.js`

**Caminho:** `/home/gus/Projetos/Caminhar/next-sitemap.config.js`

**Arquivos acionados/relacionados:** `lib/infra/logger.js` (importado para logging de erros); `lib/infra/db.js` (importado dinamicamente em `additionalPaths` para consultar o banco); `package.json` (scripts `sitemap` e `postbuild` → `next-sitemap`, executado automaticamente após `npm run build`); variável `SITE_URL` do `.env` (com fallback `http://localhost:3000`); `.gitignore` (os artefatos gerados em `public/robots.txt` e `public/sitemap*.xml` são saídas de build e não são versionados no Git).

**Resumo:** Configuração do plugin `next-sitemap` para geração de sitemaps XML e `robots.txt` no pós-build (e sob demanda via `npm run sitemap`). Define `siteUrl` a partir de `SITE_URL`. `robots.txt` com 3 políticas: User-Agent genérico `*`, `Googlebot` e `Bingbot`, todas permitindo `/` e bloqueando as áreas administrativas/privadas e páginas `noindex` (`/admin`, `/admin/*`, `/api/*`, `/design-system`, `/entrar`, `/minha-conta`, `/checkout`, `/checkout/*`, `/login`; além de `/_next/*`, `/404` e `/500` em `*`). `exclude` cobre o mesmo conjunto mais `/server-sitemap.xml`. `autoLastmod: true`. A função `additionalPaths` gera paths dinâmicos consultando o banco (via `lib/infra/db.js`): posts publicados (`/blog/[slug]`, prioridade 0.8 com `changefreq: weekly` e `lastmod` a partir de `updated_at`); erros são logados via `logger.error`. `onComplete` confirma a geração via `console.log`. Saídas geradas em `public/` são excluídas do controle de versão pelo `.gitignore`.

---

### 3.4 `proxy.js`

**Nome do arquivo:** `proxy.js`

**Caminho:** `/home/gus/Projetos/Caminhar/proxy.js`

**Arquivos acionados/relacionados:** `lib/cache/cache.js` (`checkRateLimit` — rate limit com Redis distribuído e fallback em memória); `lib/infra/logger.js` (`logger.warn` para eventos de segurança); `lib/api/helpers.js` (`fromMiddlewareRequest`, `resolveClientIP`, `UNKNOWN_IP`); `next/server` (`NextResponse`); variável `TRUST_PROXY` do ambiente; suíte unitária dedicada `tests/unit/proxy.test.js`.

**Resumo:** Middleware global do Next.js 16 (convenção `proxy.js`, 98 linhas) para rate limiting — primeira camada de defesa, antes do handler da rota. Protege exclusivamente `/api/auth/login` (`5` requisições por janela de `60s` — `RATE_LIMIT_CONFIG` com chave `api:auth:login` e `config.matcher: ['/api/auth/login']` no fim do arquivo), contra brute force. Resolução de IP via `resolveClientIP(fromMiddlewareRequest(request))`: quando `TRUST_PROXY` está configurado (`>= 1` hop), extrai o N-ésimo IP confiável da direita em `x-forwarded-for` (normalizando `::1` e `::ffff:`); quando `clientIP === UNKNOWN_IP`, registra `logger.warn('Security', ...)` orientando `TRUST_PROXY` e segue com `NextResponse.next()`; quando `untrustedForwarded` é `true` (ramo defensivo, já que `fromMiddlewareRequest` fixa `socketIP: null`), registra `logger.warn('Security', ...)` mantendo o fluxo; quando `checkRateLimit` retorna `true`, registra `logger.warn('Security', ...)` com rota (`auth/login`), IP e `user-agent` (ou `'Unknown'`) e responde **429** (`{ error: 'Too Many Requests', message: 'Muitas requisições. Tente novamente mais tarde.' }`). Não usa `detectSpoofedIP`, `ENABLE_STRICT_SPOOFING`, `NODE_ENV` nem HTTP `403`.

> ⚠️ **Rate limit centralizado nos handlers (mantido):** o middleware protege somente `/api/auth/login`; as rotas públicas de listagem/busca (posts, videos, musicas, products, dicas) são limitadas exclusivamente nos próprios handlers — o próprio comentário do arquivo registra que a duplicidade de contagem (middleware + handler, cada request contado 2x) foi removida.

---

### 3.5 `.env.example`

**Nome do arquivo:** `.env.example`

**Caminho:** `/home/gus/Projetos/Caminhar/.env.example`

**Arquivos acionados/relacionados:** `.env` (arquivo real cuja estrutura este template espelha — seção 3.6); `scripts/check-env.js` (script `check-env`, executado antes de `dev`, `build` e `start`, valida as variáveis obrigatórias); `.gitignore` (linha `!.env.example` garante que este arquivo seja versionado mesmo com `.env` e `.env.*` ignorados).

**Resumo:** Template versionado das variáveis de ambiente do projeto, com valores placeholder e comentários explicativos. Contém **31 variáveis** (contagem conferida com `grep -cE '^[A-Za-z_][A-Za-z0-9_]*=' .env.example` em 27/12/2026):

- **Obrigatórias** (4): `DATABASE_URL` (conexão PostgreSQL, com exemplo local para porta 5432 e role `caminhar`), `DATABASE_SSL` (SSL do driver, independente de `NODE_ENV`; `true`/`1` = SSL sem validar certificado, `false`/`0` = sem SSL, ausente = não passa `ssl` — e um `sslmode=` na `DATABASE_URL` **vence** o `DATABASE_SSL`), `JWT_SECRET` (chave de assinatura dos tokens JWT; o comentário recomenda `openssl rand -hex 32`), `BACKUP_ENCRYPTION_KEY` (chave de criptografia dos backups, 32 caracteres recomendados).
- **Opcionais** (27, todas do app):
  - Infraestrutura e segurança (13): `ADMIN_USERNAME`/`ADMIN_PASSWORD` (credenciais iniciais do administrador), `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` (Redis para rate limiting e chaves anti-replay persistentes; sem elas usa fallback em memória), `ADMIN_IP_WHITELIST` (IPs que nunca são bloqueados pelo middleware), `TRUST_PROXY` (`false`/`0`/`1`/`2`/`n`, define quantos hops à esquerda de `X-Forwarded-For` são confiáveis), `SITE_URL` (base para sitemap/SEO), `ALLOWED_ORIGINS` (CORS da API pública), `ALLOWED_DEV_ORIGINS` (hosts/túneis HTTPS liberados exclusivamente no `next dev`, vazio por padrão), `NODE_ENV` (`development`, `production` ou `test`), **`UPLOADS_DIR`** (diretório de uploads **ativo**, declarada **vazia de propósito** — vazia é *falsy* e cai no default `<raiz>/uploads`; o legado `public/uploads` continua sendo varrido **além** dela; explicação em `docs/DEPLOY_proxy_e_IP.md` §10), `LOG_LEVEL` e `LOG_FILE_PATH`.
  - Vendas internas, pagamentos e expiração (Mercado Pago / pedidos — ADR-0037 / ADR-0045 / ADR-0062 / ADR-0066 / ADR-0069) (10): `MP_ACCESS_TOKEN`, `NEXT_PUBLIC_MP_PUBLIC_KEY`, `MP_LIVE_MODE_CONFIRMED` (confirmação explícita de conta produtiva real no `mp:preflight`), `MP_WEBHOOK_SECRET` (cabeçalho `x-signature` para confirmação via `/api/webhooks/mercadopago`), `MP_STATEMENT_DESCRIPTOR` (nome exibido na fatura do cartão, até 13 chars alfanuméricos; padrão `OCAMINHAR`), `MP_ENABLE_DEBIT_CARD`, `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD`, `ORDER_EXPIRATION_SCHEDULER`, `ORDER_EXPIRATION_INTERVAL_MS` e `ORDER_EXPIRATION_INITIAL_DELAY_MS`.
  - Autenticação de clientes (Google OAuth 2.0 — ADR-0037 / ADR-0042 / ADR-0063) (3): `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_ID` (botão Sign in with Google em `/entrar` e validação local `RS256` via JWKS em `lib/auth/google-id-token.js`) e `ALLOW_GOOGLE_DEV_BYPASS` (opt-in exclusivo de desenvolvimento/teste; bloqueado de forma fail-closed em `NODE_ENV=production`).
  - Importação externa de marketplace (Mercado Livre — ADR-0028 / ADR-0063) (1): `ML_ACCESS_TOKEN` (token OAuth Bearer opcional de 6 h para consulta a `/items` e `/products` no `POST /api/admin/fetch-ml`; ausente/vazio cai no preview HTML).
- **Ferramentas de desenvolvimento** (fora do app): as chaves de pesquisa do agente — `CONTEXT7_API_KEY` (MCP Context7) e `EXA_API_KEY` (provedor do `websearch`) — **não vivem neste arquivo nem no `.env.example`** (verificado em 13/10/2026: nenhuma das duas está em nenhum dos dois). Elas são lidas do `process.env` pelo processo do OpenCode, portanto ficam no `~/.bashrc`; sem elas os recursos funcionam em modo anônimo/cota gratuita. Quais agentes podem usá-las está em **AGENTS.md §2.1** (fonte única) — não repetir a matriz aqui.

> **Nuance confirmada na análise:** o bloco "Obrigatórias" do template lista 3 variáveis, mas `scripts/check-env.js` só exige `DATABASE_URL` e `JWT_SECRET` — `BACKUP_ENCRYPTION_KEY` só é exigida pelo fluxo de backups (`scripts/init-backup.js`). *(O bloco hoje lista **4**: `DATABASE_SSL` entrou depois da análise de 23/09/2026, junto com `TRUST_PROXY` nas opcionais; ambos seguem fora da exigência do `check-env`.)*

> **Anexos posteriores à análise de 23/09/2026:** `DATABASE_SSL` e `TRUST_PROXY` (já presentes no `.env.example` desde antes de 08/10/2026 e ausentes da lista original de 11) e **`UPLOADS_DIR` (08/10/2026, bloco das linhas 72-79)**. O consumidor da `UPLOADS_DIR` documentado aqui é a resolução em **`lib/infra/storage.js` → `uploadsRoot()`** (desde 09/10/2026), importada por `pages/api/upload-image.js`, `pages/api/placeholder-image.js`, `pages/api/uploads/[...path].js` e `pages/api/admin/integrity.js` — junto com os três scripts de manutenção citados em `docs/PROJECT_scripts.md`, que mantêm a própria cópia da expressão.

---

### 3.6 `.env`

**Nome do arquivo:** `.env`

**Caminho:** `/home/gus/Projetos/Caminhar/.env`

**Arquivos acionados/relacionados:** `.env.example` (template versionado com a mesma estrutura); `scripts/check-env.js` (carrega o ambiente via `loadEnvConfig` do `@next/env` — a mesma lógica do Next.js — e valida as obrigatórias); `.gitignore` (ignora `.env` e `.env.*`; confirmado via `git check-ignore`: regra na linha 74). Arquivos da raiz que consomem essas variáveis: `package.json` (scripts), `next.config.js` (CORS/`ALLOWED_ORIGINS`), `proxy.js` (rate limit/Redis).

**Resumo:** Arquivo real de variáveis de ambiente (43 linhas, legível), contendo valores efetivos — incluindo segredos como credenciais de banco, chaves JWT/de criptografia e token do Redis. Define 11 variáveis (contagem da análise de 23/09/2026, **não refeita aqui**: o arquivo contém segredos e não foi aberto para esta atualização): `DATABASE_URL`, `JWT_SECRET`, `BACKUP_ENCRYPTION_KEY`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ADMIN_IP_WHITELIST`, `SITE_URL`, `ALLOWED_ORIGINS`, `NODE_ENV`. O `.env.example` **não espelha mais esse número**: desde 08/10/2026 ele tem **14** (`DATABASE_SSL`, `TRUST_PROXY` e `UPLOADS_DIR` foram acrescentados depois da análise — ver §3.5), e nada garante que o `.env` local tenha seguido. Correção de 13/10/2026: a menção anterior a uma 15ª variável `CONTEXT7_API_KEY` neste arquivo **estava errada** — essa chave nunca pertenceceu ao `.env`/`.env.example` e não está em nenhum dos dois; ver §3.5 e AGENTS.md §2.1. **Os valores não são reproduzidos neste documento** por razão de segurança. Não é versionado pelo Git.

### 3.7 `instrumentation.js`

**Nome do arquivo:** `instrumentation.js`

**Caminho:** `/home/gus/projetos/Caminhar/instrumentation.js`

**Arquivos acionados/relacionados:** `lib/maintenance/order-expiration-scheduler.js` (importado dinamicamente e iniciado no `register()`); consome as variáveis `ORDER_EXPIRATION_SCHEDULER`, `ORDER_EXPIRATION_INTERVAL_MS`, `ORDER_EXPIRATION_INITIAL_DELAY_MS` e `MP_ACCESS_TOKEN` (§3.5); decisão em [`docs/adr/0062`](adr/0062-order-expiration-scheduler-in-server-process.md).

**Resumo:** Hook de inicialização chamado pelo Next.js (`16.5.1`, Pages Router) uma vez por processo do servidor. `register()` retorna imediatamente fora do runtime `nodejs` (`process.env.NEXT_RUNTIME !== 'nodejs'`) e, no runtime Node, importa `startOrderExpirationScheduler()`. A fábrica decide se liga: fica desligada em `NODE_ENV=test`, na fase de build (`NEXT_PHASE=phase-production-build`), com `ORDER_EXPIRATION_SCHEDULER=off|false|0|disabled|no` e, fail-closed, sem `MP_ACCESS_TOKEN` (cancelar localmente sem cancelar a cobrança no gateway geraria pagamento tardio/overselling). Ativa, a primeira varredura roda 15 s após o boot e depois a cada 5 min, sob `pg_try_advisory_lock` para não duplicar execução entre instâncias. Não altera o fluxo de páginas nem de APIs.

---

## 4. Configuração de Testes

### 4.1 `jest.config.base.js`

**Nome do arquivo:** `jest.config.base.js`

**Caminho:** `/home/gus/Projetos/Caminhar/jest.config.base.js`

**Arquivos acionados/relacionados:** `babel.jest.config.js` (referenciado em `transform` via `babel-jest` com `configFile`); `tests/setup-env.js` (registrado em `setupFiles`); importado por `jest.config.js` e `jest.config.db.js`; `package.json` (scripts `test`, `test:ci`, `test:db:container` usam indiretamente esta base).

**Resumo:** Configuração base compartilhada do Jest (49 linhas, ES Module). O cabeçalho documenta seu papel: propriedades comuns entre `jest.config.js` e `jest.config.db.js`, que importam este base e sobrescrevem/estendem conforme a necessidade. Define: `transform` (Babel via `babel-jest` apontando para `babel.jest.config.js`), `moduleNameMapper` com 6 aliases (`@/` → raiz, `@tests/` → `tests/`, `@factories/` → `tests/factories/`, `@helpers/` → `tests/helpers/`, `@mocks/` → `tests/mocks/`, `@matchers/` → `tests/matchers/`), `moduleFileExtensions` (`js`, `jsx`, `json`, `node`), `setupFiles` (`['<rootDir>/tests/setup-env.js']`, para isolar `NODE_ENV='test'` e limpar variáveis externas antes da carga dos módulos), `modulePathIgnorePatterns` (`['<rootDir>/.audit-worktree/']`) e `testPathIgnorePatterns` (`['/node_modules/', '<rootDir>/.audit-worktree/']`) para evitar aviso de Haste map duplicado e reexecução de testes quando houver worktree semanal ativo ([ADR-0071](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md)), `clearMocks: true`, `restoreMocks: true`, `verbose: true`, `maxWorkers: '50%'`, `workerGracefulExitTimeout: 5000` (folga para a saída do worker sob carga; o default de 500 ms gerava o aviso de *force exit* — ver CHANGELOG de 07/11/2026) e `workerIdleMemoryLimit: '300MB'` (reciclagem de worker ocioso entre suítes sob `--coverage` + `jsdom`, prevenindo acúmulo de ~664 MB de heap por worker, pressão de swap e travamentos de 64–80 s).

---

### 4.2 `jest.config.js`

**Nome do arquivo:** `jest.config.js`

**Caminho:** `/home/gus/Projetos/Caminhar/jest.config.js`

**Arquivos acionados/relacionados:** importa `jest.config.base.js`; `babel.jest.config.js` (via base); `tests/setup.js` (`setupFilesAfterEnv`); `jest.teardown.js` (`globalTeardown`); `__mocks__/styleMock.js` (mapper de CSS); `package.json` (scripts `test`, `test:log`, `test:coverage`, `test:ci`, `test:watch`, `test:db:unit`); `.github/workflows/test-coverage.yml` (executa o jest com cobertura); `knip.json` (ignora este arquivo da análise de órfãos).

**Resumo:** Configuração principal do Jest (212 linhas) para testes unitários e de integração em ambiente `jsdom`. Estende a base e define: `testMatch: **/*.test.js`, `testPathIgnorePatterns: ['/node_modules/', '<rootDir>/.audit-worktree/', '\\.db\\.test\\.js$']`, `coverageProvider: 'v8'` (evita conflito com o plugin Istanbul do Babel), cobertura desativada por padrão (`collectCoverage: false` — ativada via CLI `--coverage` nos scripts `test:coverage`/`test:ci`), `collectCoverageFrom` abrangendo `lib/**/*.js`, `pages/api/**/*.js`, `pages/checkout/[id].js`, `pages/minha-conta.js`, `pages/entrar.js`, `pages/admin.js`, `pages/login.js`, `proxy.js`, `instrumentation.js`, `components/**/*.js`, `hooks/**/*.js` e `utils/**/*.js` (excluindo `utils/empty-browser-module.js`, tests/coverage e `node_modules`), `coverageReporters` text/lcov/html e **thresholds**: `global` (`87/94/95/95` para branches/functions/lines/statements), **16 gates por arquivo** — `'proxy.js'` (`90/100/95/95`), `'pages/checkout/[id].js'` (`80/95/90/90`), `'pages/minha-conta.js'` (`88/95/92/92`), `'pages/entrar.js'` (`80/95/92/92`), `'pages/admin.js'` (`70/70/84/84`), `'pages/login.js'` (`88/95/95/95`) e os `10` gates do [ADR-0060](adr/0060-gates-de-cobertura-por-arquivo-e-suite-de-banco.md) (`lib/api/adminCrudHandler.js` `88/83/95/95`, `lib/api/permissions.js` `100/100/100/100`, `lib/domain/orders.js` `82/100/94/94`, `lib/domain/posts.js` `80/88/92/92`, `pages/api/checkout.js` `88/100/98/98`, `pages/api/products.js` `90/100/98/98`, `pages/api/admin/orders.js` `82/100/96/96`, `pages/api/admin/internal-products.js` `82/100/98/98`, `pages/api/customer/orders.js` `95/100/100/100`, `pages/api/webhooks/mercadopago.js` `85/100/94/94`) —, mais **13 grupos por diretório** — `lib/domain/` (`82/95/95/95`), `lib/auth/` (`85/90/92/92`), `pages/api/admin/` (`82/95/90/90`), `pages/api/auth/` (`90/95/95/95`), `pages/api/customer/` (`85/95/95/95`), `lib/payment/` (`80/95/90/90`), `pages/api/webhooks/` (`80/95/90/90`), `components/Admin/` (`82/85/90/90`), `components/Admin/fields/` (`88/95/95/95`), `lib/infra/` (`65/80/75/75`), `lib/maintenance/` (`82/95/92/92`, [ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md)), `hooks/` (`72/75/80/80`) e `utils/` (`75/90/90/90`). `transformIgnorePatterns` com exceções ESM para `node-mocks-http`, `@faker-js`, `url`, `pg`, `@upstash/redis`, `uncrypto`; `moduleNameMapper` estendido com `\.css$` → `__mocks__/styleMock.js`; timeout de 10s.

> ✅ **Divergência com o CHANGELOG resolvida:** o CHANGELOG da 1.4.0 registra thresholds "92/95/98/98", mas a configuração vigente deste arquivo é `87/94/95/95` (`global`), além de `13` gates por diretório e `16` gates por arquivo ([ADR-0060](adr/0060-gates-de-cobertura-por-arquivo-e-suite-de-banco.md)/[ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md)/fechamento `5.27`) — o registro da 1.4.0 é histórico do lançamento.

---

### 4.3 `jest.config.db.js`

**Nome do arquivo:** `jest.config.db.js`

**Caminho:** `/home/gus/Projetos/Caminhar/jest.config.db.js`

**Arquivos acionados/relacionados:** importa `jest.config.base.js`; `tests/global-setup.db.js` (`globalSetup` — sobe o container PostgreSQL via Testcontainers); `tests/setup.db.js` (`setupFilesAfterEnv`); `jest.teardown.js` (`globalTeardown`); `package.json` (scripts `test:db:container` e `test:db:container:coverage`); devDependency `@testcontainers/postgresql`.

**Resumo:** Configuração dedicada do Jest (46 linhas) para testes de integração com PostgreSQL real via Testcontainers, em ambiente `node`. Executa apenas arquivos `**/*.db.test.js` com timeout de 30s. Cobertura desativada por padrão; quando ativada (`test:db:container:coverage`), grava em diretório próprio `coverage-db` (para não sobrescrever o relatório da suíte principal) e mede `lib/domain/**/*.js`, `lib/infra/**/*.js`, `lib/auth/**/*.js`, `lib/maintenance/**/*.js` e `pages/api/admin/stats.js` — as camadas exercitadas pelos testes com banco real, evitando relatório inflado — aplicando `coverageThreshold` próprio em `lib/domain/` (`42/55/56/54`) e `pages/api/admin/stats.js` (`35/100/100/100`, [ADR-0060](adr/0060-gates-de-cobertura-por-arquivo-e-suite-de-banco.md)). `transformIgnorePatterns` com exceção para `testcontainers`/`@testcontainers`.

---

### 4.4 `jest.setup.js` (Descomissionado)

**Status:** Removido em novembro/2026. A suíte principal utiliza padronizadamente `tests/setup.js` e a de banco utiliza `tests/setup.db.js`. A entrada correspondente em `knip.json` foi limpa.

---

### 4.5 `jest.teardown.js`

**Nome do arquivo:** `jest.teardown.js`

**Caminho:** `/home/gus/Projetos/Caminhar/jest.teardown.js`

**Arquivos acionados/relacionados:** `lib/infra/redis.js` (`closeRedis`), `lib/infra/db.js` (`closeDatabase`), `lib/cache/cache.js` (`cleanupRateLimitTimer`), `tests/helpers/async-polyfills.js` (`setupAsyncPolyfills`); referenciado como `globalTeardown` por `jest.config.js` e `jest.config.db.js`.

**Resumo:** Teardown global do Jest (60 linhas), compartilhado pelas duas suítes (principal e db). Na ordem: aguarda resolução dos polyfills assíncronos (`setupAsyncPolyfills`), limpa o timer periódico do cache em memória (`cleanupRateLimitTimer`), e executa em blocos `try/catch` independentes o encerramento seguro do Redis (`closeRedis()`, que só chama `.quit()` se disponível e limpa o fallback em memória sem inicializar cliente inativo), o fechamento do pool PostgreSQL (`closeDatabase()`) e a parada do container de testes (`global.__TEST_DB_CONTAINER__.stop()`), garantindo que uma falha em uma etapa não aborte as demais. Ao final, aguarda callbacks residuais com `Promise.race` entre `setImmediate` e timeout de segurança de 5s — cancelado via `clearTimeout` no `.finally()` assim que o race resolve, evitando que o timer pendente segure o processo do Jest. Erros são capturados com `console.warn` (não falham a suíte).

---

### 4.6 `babel.jest.config.js`

**Nome do arquivo:** `babel.jest.config.js`

**Caminho:** `/home/gus/Projetos/Caminhar/babel.jest.config.js`

**Arquivos acionados/relacionados:** `jest.config.base.js` (referencia este arquivo em `transform`, via `babel-jest`); `package.json` (devDependencies `@babel/preset-env`, `@babel/preset-react`); `@babel/plugin-transform-modules-commonjs` (plugin declarado).

**Resumo:** Configuração Babel exclusiva para os testes Jest (15 linhas, ES Module). Define dois presets — `@babel/preset-env` com `targets: { node: 'current' }` e `modules: 'auto'` (deixa o Jest controlar a transformação de módulos) e `@babel/preset-react` com `runtime: 'automatic'` — e o plugin `@babel/plugin-transform-modules-commonjs`, que converte os ES Modules do projeto para CommonJS durante os testes. Não afeta o build do Next.js, que usa seu próprio pipeline Babel/SWC.

---

### 4.7 `cypress.config.js`

**Nome do arquivo:** `cypress.config.js`

**Caminho:** `/home/gus/Projetos/Caminhar/cypress.config.js`

**Arquivos acionados/relacionados:** `cypress/support/e2e.js` (`supportFile` — comandos customizados e setup dos testes E2E); `scripts/cypress/chrome-for-testing.js` (`defaultBrowser` — resolve o executável do Chrome for Testing no cache local); `package.json` (scripts `cypress:install-browser`, `cypress:open`, `cypress:run`, `test:e2e`, `test:e2e:record`, `precypress:run`); `scripts/warm-routes.js` (pré-aquecimento executado antes de `cypress:run`); `cypress/e2e/` (os 12 specs de teste, contagem de 08/12/2026).

**Resumo:** Configuração do Cypress 16 para testes E2E (77 linhas). Define `projectId: 'kddcrf'` (necessário para o `--record` do Cypress Cloud), `defaultBrowser` com o caminho absoluto do Chrome for Testing instalado por `npm run cypress:install-browser` quando o binário existe; sem ele, `setupNodeEvents` lança erro orientativo antes de abrir qualquer navegador (a checagem não roda no carregamento do módulo, para não quebrar ferramentas estáticas como o Knip — não há fallback para o Electron), timeouts (comandos 10s, requisições 10s, carregamento de página 30s), retries (2 em modo `run`/CI, 0 em modo `open`), viewport 1280×720 e, no bloco `e2e`: `baseUrl: http://localhost:3000`, gravação de vídeo, screenshot automático em falha, `supportFile: cypress/support/e2e.js` e `setupNodeEvents` com a guarda do Chrome for Testing (sem plugins registrados). `allowCypressEnv` não é mais declarado — a opção foi removida no Cypress 16 e o acesso a `Cypress.env()` no navegador é bloqueado por padrão.

---

## 5. Ferramentas de Qualidade e Análise Estática

### 5.1 `eslint.config.js`

**Nome do arquivo:** `eslint.config.js`

**Caminho:** `/home/gus/Projetos/Caminhar/eslint.config.js`

**Arquivos acionados/relacionados:** `package.json` (scripts `lint`, `lint:log`, `lint:fix`; devDependencies `eslint`, `@eslint/js`, `@eslint/json`, `@eslint/markdown`, `@eslint/css`, `eslint-plugin-cypress`, `@babel/eslint-parser`, `globals`); `babel.jest.config.js` (compartilham `@babel/preset-react`).

**Resumo:** Configuração ESLint 10 em Flat Config (118 linhas, ES Module, via `defineConfig`). Define um bloco de ignores (`.next`, `out`, `build`, `reports`, `coverage`, `coverage-db`, `cypress/videos`, `cypress/screenshots`, `data`, `public/uploads`, `.agents`, `.opencode/skills`, `docs`, `scripts/bench/*/resultados`, `package-lock.json`, `.cache`, `.audit-worktree`) e blocos de regras por contexto: JS geral (browser+node, `no-unused-vars` warn com `argsIgnorePattern: ^_`), Cypress (globais `cy`/`Cypress`/`describe`/`context`/`beforeEach`/`afterEach`/`it`/`expect`/`assert`, plugin `eslint-plugin-cypress`, `no-unused-vars` off), JSX (componentes/pages/hooks/examples/tests-helpers, parser Babel com `preset-react` automatic, `gtag` readonly), setup/matchers/mocks de teste (globais jest), arquivos `.test.js` (jest + JSX via Babel), k6 load tests (globais `__ENV`/`__ITER`/`__VU`), JSON/jsonc/json5 (plugin `@eslint/json`), Markdown (commonmark) e CSS (plugin `@eslint/css`, com `css/no-invalid-properties` desligado).

---

### 5.2 `jsconfig.json`

**Nome do arquivo:** `jsconfig.json`

**Caminho:** `/home/gus/Projetos/Caminhar/jsconfig.json`

**Arquivos acionados/relacionados:** lido pelo VS Code (Language Server) e referenciado pelos quatro configs do dependency-cruiser (`options.tsConfig.fileName`); o alias `@/*` espelha o `moduleNameMapper` de `jest.config.base.js` e o `paths` de `knip.json`.

**Resumo:** Configuração do JavaScript Language Server (10 linhas). Define `baseUrl: "."` na raiz, o path alias `@/*` → `./*`, `ignoreDeprecations: "6.0"` e exclui `node_modules` e `.next`. Habilita IntelliSense com resolução de imports absolutos no editor — não afeta o build (o Next.js resolve os aliases nativamente).

---

### 5.3 `knip.json`

**Nome do arquivo:** `knip.json`

**Caminho:** `/home/gus/Projetos/Caminhar/knip.json`

**Arquivos acionados/relacionados:** `schema.knip.json` (referenciado em `$schema`); `package.json` (scripts `knip`, `knip:watch`; o Knip lê as dependências nele declaradas); `jsconfig.json` (o alias `@/*` espelha o deste arquivo).

**Resumo:** Configuração do Knip (28 linhas) para análise de código morto, dependências não utilizadas e arquivos órfãos. Define: `$schema` local (`./schema.knip.json`), path alias `@/*`, `ignore` para `tests/**`, `load-tests/**`, `scripts/**`, `examples/**`, `.agents/**` e `*.config.js`; `ignoreBinaries: []`; `ignoreDependencies` com 5 pacotes (`@faker-js/faker`, `@jest/reporters`, `babel-jest`, `jest-watch-typeahead`, `jsdom`); `ignoreExportsUsedInFile: true`; `treatConfigHintsAsErrors: true` e regra `duplicates: "off"`.

---

### 5.4 `schema.knip.json`

**Nome do arquivo:** `schema.knip.json`

**Caminho:** `/home/gus/Projetos/Caminhar/schema.knip.json`

**Arquivos acionados/relacionados:** `knip.json` (referencia este arquivo em `$schema` — é sua única razão de existir no projeto).

**Resumo:** JSON Schema (draft-07, 1161 linhas) com a definição completa da configuração do Knip — título "Knip configuration for JSON", descrição apontando para `https://github.com/webpro-nl/knip`. Estrutura: `allOf` (2 blocos), `definitions` (inclui `plugin` e `list`), 20 propriedades de topo (`ignoreDependencies`, `ignoreBinaries`, `ignoreExportsUsedInFile`, `ignoreIssues`, `include`, `exclude`, `preprocessor` etc.) e definições para **180 plugins** (Jest, Cypress, Next.js, ESLint, Vitest, Playwright, Astro, Babel, Biome etc.), cada um com link para `knip.dev/reference/plugins/...`. É uma cópia local do schema oficial — permite validação offline do `knip.json` no editor.

> ⚪ Arquivo acessório — pode ser substituído pela referência ao schema oficial online (`https://json.schemastore.org/knip.json`).

---

### 5.5 `.dependency-cruiser.cjs`

**Nome do arquivo:** `.dependency-cruiser.cjs`

**Caminho:** `/home/gus/Projetos/Caminhar/.dependency-cruiser.cjs`

**Arquivos acionados/relacionados:** `jsconfig.json` (referenciado em `options.tsConfig.fileName` para resolução dos aliases de path); `package.json` (o dependency-cruiser lê as dependências nele declaradas para as regras de `dependencyTypes`). Nenhum script npm referencia este arquivo — os scripts `depcruise:core`, `depcruise:extras` e `depcruise:isolados` usam as configurações segmentadas `.dependency-cruiser.core.cjs`, `.dependency-cruiser.extras.cjs` e `.dependency-cruiser.isolados.cjs`.

**Resumo:** Configuração genérica do `dependency-cruiser`, gerada pelo `depcruise --init` (o rodapé registra `dependency-cruiser@18.1.0 on 2026-07-25`). Define 12 regras `forbidden`: `no-circular` (warn), `no-orphans` (warn, com exceções para dot-files, `.d.ts`, `tsconfig.json` e configs de babel/webpack), `no-deprecated-core` (warn), `not-to-deprecated` (warn), `no-non-package-json` (error), `not-to-unresolvable` (error), `no-duplicate-dep-types` (warn), `not-to-test` (error), `not-to-spec` (error), `not-to-dev-dep` (error — código em `lib/` não pode depender de `devDependencies`), `optional-deps-used` (info) e `peer-deps-used` (warn). Em `options`: não segue `node_modules` (`doNotFollow`), detecta chamadas a `process.getBuiltinModule` (`detectProcessBuiltinModuleCalls: true`), usa `jsconfig.json` como `tsConfig`, aplica `skipAnalysisNotInRules: true` e define `reporterOptions` para os formatos dot/archi/text. Funciona como a configuração padrão assumida pelo dependency-cruiser quando executado sem `--config` (ex.: `npx depcruise .`); a análise segmentada por camadas do projeto é feita pelos três arquivos dedicados (seções 5.6 a 5.8).

---

### 5.6 `.dependency-cruiser.core.cjs`

**Nome do arquivo:** `.dependency-cruiser.core.cjs`

**Caminho:** `/home/gus/Projetos/Caminhar/.dependency-cruiser.core.cjs`

**Arquivos acionados/relacionados:** `package.json` (script `depcruise:core` → `depcruise --config .dependency-cruiser.core.cjs .`); `jsconfig.json` (`options.tsConfig.fileName`); arquivos irmãos da análise segmentada: `.dependency-cruiser.extras.cjs` e `.dependency-cruiser.isolados.cjs`.

**Resumo:** Configuração do `dependency-cruiser` para o contexto **CORE** da aplicação. O cabeçalho do arquivo declara: valida `pages`, `components`, `lib`, `hooks`, `data`, `utils`, `mocks` e `tests` (via `includeOnly: '^(pages|components|lib|hooks|data|utils|mocks|tests)'`), com o objetivo de garantir a hierarquia de camadas da aplicação. Contém as 12 regras genéricas do padrão (equivalentes às de `.dependency-cruiser.cjs`, com comentários adaptados ao projeto) e acrescenta: `no-mocks-in-production-code` (error — mocks nunca podem ser importados fora de `tests/`/`mocks/`) e cinco regras de camadas que codificam a arquitetura: `no-utils-importing-upper-layers` (error — `utils` não depende de `components`/`pages`/`hooks`/`lib`), `no-hooks-importing-ui` (error — `hooks` não depende de `components`/`pages`), `no-lib-importing-ui` (error — `lib` não depende de `components`/`pages`/`hooks`), `no-components-importing-pages` (error — `components` não depende de `pages`) e `no-data-importing-ui` (warn — `data` deveria ser consumido pela UI, não o contrário). Acionado por `npm run depcruise:core`.

---

### 5.7 `.dependency-cruiser.extras.cjs`

**Nome do arquivo:** `.dependency-cruiser.extras.cjs`

**Caminho:** `/home/gus/Projetos/Caminhar/.dependency-cruiser.extras.cjs`

**Arquivos acionados/relacionados:** `package.json` (script `depcruise:extras` → `depcruise --config .dependency-cruiser.extras.cjs .`); `jsconfig.json` (`options.tsConfig.fileName`); arquivos irmãos da análise segmentada: `.dependency-cruiser.core.cjs` e `.dependency-cruiser.isolados.cjs`.

**Resumo:** Configuração do `dependency-cruiser` para o contexto **EXTRAS**. O cabeçalho declara: valida `pages`, `components`, `lib`, `hooks`, `data`, `utils`, `mocks`, `tests`, `cypress`, `load-tests` e `scripts` (via `includeOnly`), com o objetivo de garantir que o app não seja "invadido" por dependências de teste/automação. Contém 14 regras `forbidden`: 6 genéricas (`no-circular` warn, `no-orphans` warn, `not-to-deprecated` warn, `no-non-package-json` error, `not-to-unresolvable` error, `no-duplicate-dep-types` warn) e 8 específicas — proteção do app contra os extras: `no-app-importing-cypress` (error — código de produção nunca pode depender de Cypress), `no-app-importing-load-tests` (error), `no-app-importing-scripts` (error), `no-mocks-in-production-code` (error — mocks só podem ser usados por `tests/`, `mocks/` ou `cypress/`), `not-to-spec` (error, com exceção para `cypress/` e `tests/`); camadas: `no-utils-importing-upper-layers` (error), `no-hooks-importing-ui` (error) e `no-lib-importing-ui` (error). Acionado por `npm run depcruise:extras`.

---

### 5.8 `.dependency-cruiser.isolados.cjs`

**Nome do arquivo:** `.dependency-cruiser.isolados.cjs`

**Caminho:** `/home/gus/Projetos/Caminhar/.dependency-cruiser.isolados.cjs`

**Arquivos acionados/relacionados:** `package.json` (script `depcruise:isolados` → `depcruise --config .dependency-cruiser.isolados.cjs .`); `jsconfig.json` (`options.tsConfig.fileName`); arquivos irmãos da análise segmentada: `.dependency-cruiser.core.cjs` e `.dependency-cruiser.extras.cjs`.

**Resumo:** Configuração do `dependency-cruiser` para o contexto **ISOLADOS**. O cabeçalho declara: valida apenas `cypress`, `load-tests` e `scripts` entre si (via `includeOnly: '^(cypress|load-tests|scripts)'`), sem tocar o app core, com o objetivo de evitar acoplamento indevido entre ferramentas auxiliares — por isso usa regras mais leves (warn). Contém 8 regras `forbidden`: 5 genéricas (`no-circular` warn, `no-orphans` warn, `not-to-deprecated` warn, `no-non-package-json` error, `not-to-unresolvable` error) e 3 de acoplamento entre ferramentas auxiliares: `no-cypress-importing-load-tests` (warn), `no-load-tests-importing-cypress` (warn) e `no-scripts-importing-cypress-or-load-tests` (warn — scripts de automação não deveriam depender de testes de fluxo ou de carga). Acionado por `npm run depcruise:isolados`.

---

## 6. CI/CD e Automação (GitHub Actions)

A raiz **não contém nenhum arquivo de workflow**: o GitHub Actions só lê workflows de `.github/workflows/`, e os três arquivos `.yml` que existiam aqui (`ci`, `load-tests` e `security-tests`) foram **removidos** — eram rascunhos que nunca chegaram a ser registrados como workflow no GitHub (a API de workflows do repositório devolve `total_count: 3`, todos em `.github/workflows/`) e por isso nunca executaram.

Os workflows vigentes do repositório estão em `.github/workflows/` (subpasta, fora do escopo desta análise):

- `test-coverage.yml` — lint, cobertura Jest (`npx jest --ci --coverage`), actionlint e knip, em `pull_request: [main]`, `push: [main]` e `workflow_dispatch`;
- `test-db-coverage.yml` — cobertura das 14 suítes com banco real (`*.db.test.js`, 115 testes) via Testcontainers, nos mesmos gatilhos do `test-coverage.yml`. **Autocontido de propósito, não chama `test-base.yml`**: a suíte sobe o próprio container (`tests/global-setup.db.js:47`) e publica `TEST_DATABASE_URL`, sem ler o `DATABASE_URL` do serviço — logo nenhum dos quatro provisionamentos do `test-base.yml` (Postgres como service, `setup-db`, build da aplicação, k6) seria aproveitado. Inclui um guard que **reprova** se nenhuma suíte executou, porque o `global-setup.db.js:71-73` define a sentinela `__docker_unavailable__` e as suítes se auto-skippam quando o Docker falta — sem o guard, um runner sem Docker daria verde silencioso;
- `test-base.yml` — workflow reutilizável (`on: workflow_call`), com serviços PostgreSQL/Redis, build e k6;
- `load-tests.yml` — testes de carga diários (`schedule: '17 4 * * *'` = 04:17 UTC, **horário declarado**; a execução observada sai com ~7 h de atraso, ver `docs/PROJECT_load-tests.md`) e sob demanda (`workflow_dispatch`), chamando `test-base.yml`.

`test-coverage.yml` e `test-db-coverage.yml` também rodam no push para `main` (ver item R de `docs/PENDENCIAS_scripts_testes.md`); `test-base.yml` e `load-tests.yml` não — o primeiro só é chamado, o segundo roda por `schedule`/`workflow_dispatch`. `test-base.yml` tem hoje **um único consumidor**: `load-tests.yml` com `test-type: load`. Os modos `security` e `coverage` não têm consumidor — em particular os passos `Upload Coverage Output`/`Upload Coverage HTML` do `test-base.yml` nunca executam, porque o job de cobertura do `test-coverage.yml` é autocontido e publica os mesmos artefatos (`coverage-output`, `coverage-html`) por conta própria.

### 6.1 Watch item — `ubuntu-latest` migrará para Ubuntu 26.04 (19/10–19/11/2026)

**Aviso (13/10/2026).** Os runs do commit `c5c392d` (13/10/2026) passaram a emitir, em cada job que usa o label, a notice:

> The ubuntu-latest label will migrate to Ubuntu 26.04 beginning October 19, 2026. For more information, see https://github.com/actions/runner-images/issues/14748

É uma **notice de prazo, não um warning de erro** — nenhum run reprovou por isso; registra uma mudança de plataforma externa com data marcada. Fatos verificados na issue [`actions/runner-images#14748`](https://github.com/actions/runner-images/issues/14748): o rollout começa em **19/10/2026** e deve terminar até **19/11/2026**.

**O que muda de fato.** Ubuntu 24.04.5 LTS → Ubuntu 26.04.1 LTS; kernel `6.17.0-1022-azure` → `7.0.0-1012-azure`; systemd 255 → 259. As ferramentas de CI permanecem nas **mesmas versões** (Docker Buildx, Minikube, AWS CLI, Azure CLI, Google Cloud CLI, Rust, Firefox e Java — este em 17.0.20+1 como default).

**Pontos deste repositório afetados pela migração do label** — os 6 que declaram `runs-on: ubuntu-latest`:

| Workflow | Linha | Job |
|---|---|---|
| `test-coverage.yml` | 93 | `lint` |
| `test-coverage.yml` | 110 | `coverage` |
| `test-coverage.yml` | 197 | `coverage-report` |
| `test-db-coverage.yml` | 46 | `coverage-db` |
| `test-base.yml` | 63 | `run-tests` (chamado via `load-tests.yml`) |
| `e2e.yml` | 41 | `e2e` (E2E isolado — Cypress + Testcontainers) |

**Avaliação de risco: BAIXO** — por raciocínio (break documentado na issue é Python; aqui não há `setup-python`) e, desde 13/10/2026, **confirmado empiricamente no ambiente local** (ver bloco "Validação antecipada" abaixo). O único break concreto documentado na issue é o `actions/setup-python` em 26.04 não conseguir instalar Python 3.8, 3.9 nem patch exato antigo — e **este repositório não usa `setup-python` em nenhum workflow** (verificado por varredura em `.github/`). O restante do stack é compatível para frente: Node é pinado em `engines.node: 24.22.0` e instalado via `actions/setup-node` (toolcache, não o sistema); as únicas dependências com possível binário nativo são `bcryptjs` (JS puro, sem binário) e `sharp` (prebuilds por plataforma, compatíveis com glibc mais novo); os serviços `postgres:15` e `redis:7-alpine` rodam em Docker (imagem não muda com o runner), e o E2E usa Testcontainers sobre o mesmo Docker.

**Decisão: NÃO fixar a versão agora.** Fixar `ubuntu-24.04` evitaria a migração, mas congelaria o runner e criaria uma dependência a manter (revisão manual para não ficar preso numa imagem EOL) — sem ganho enquanto nada quebra. A recomendação do próprio GitHub para quem não precisa testar a imagem nova é esperar o rollout.

**Validação antecipada no ambiente local (13/10/2026) — a máquina de desenvolvimento JÁ está em Ubuntu 26.04.** O `cat /etc/os-release` da máquina local devolve `PRETTY_NAME="Ubuntu 26.04.1 LTS"`, `VERSION_ID="26.04"` — a mesma versão para a qual o `ubuntu-latest` da CI vai migrar.

> ⚠️ **Isto NÃO significa que a CI já esteja em 26.04.** A CI roda em **runners hospedados do GitHub**, que seguem em Ubuntu 24.04 até 19/10/2026 e migram para 26.04 até 19/11/2026. O SO desta máquina de desenvolvimento **não antecipa, não acelera e não altera** essa migração — são ambientes independentes. Confundir os dois é o erro mais provável de quem ler este item depois.

O que isso muda de fato: a máquina local vira um **canal de validação antecipada** — uma prévia do ambiente que a CI terá depois de 19/10, útil para descobrir breakage de binário nativo, toolcache ou Docker **antes** do próximo push, em vez de nele. Medido na local (Ubuntu 26.04.1, WSL2), em 13/10/2026 — todos os valores verificados, não estimados:

| Verificação | Valor medido | Contra o que se compara |
|---|---|---|
| `node -v` | `v24.22.0` | idêntico a `engines.node` |
| `npm -v` | `11.19.1` | idêntico a `engines.npm` |
| glibc (`ldd --version`) | `2.43` | mais novo que o da 24.04 — compatível para trás com os prebuilds |
| kernel | `6.18.54.1-microsoft-standard-WSL2` | é **WSL2**, não o kernel Azure da imagem hospedada (ver ressalva abaixo) |
| `docker --version` | `29.9.0` | Docker opera |
| `sharp` (único binário nativo real) | carrega, `vips 8.18.7`, 19 formatos | o candidato provável de breakage funciona em 26.04 |
| `npx jest --ci --coverage` | **189/189 suítes, 1407 testes, 0 falhas, 6 skipped, 7 snapshots** (107s) | **idêntico** ao run `38409100656` no runner 24.04 |

**Ressalva honesta (obrigatória):** o ambiente local **não é equivalente** ao runner da CI. É WSL2 com kernel Microsoft, não o kernel Azure da imagem hospedada; e o caminho de **Docker/Testcontainers do job de E2E não está coberto** por esta validação local — o Testcontainers do `e2e.yml` sobe containers no Docker do **runner hospedado**, e o `docker --version` local não representa fielmente aquele caminho. A validação local cobre Node, npm, glibc, o binário do `sharp` e a suíte Jest; ela **rebaixa muito o risco estimado, mas não o zera**, e não substitui observar os primeiros runs de CI depois de 19/10/2026 — os gatilhos de reavaliação abaixo continuam valendo.

**Gatilho objetivo de reavaliação** — reavaliar (e, se a migração for a causa, trocar `ubuntu-latest` por `ubuntu-24.04` na linha afetada; correção de uma linha, sem rollback de mais nada) se qualquer um destes sinais aparecer **após 19/10/2026** e não tiver outra causa identificável:

1. falha de `npm ci` ou do build apontando binário nativo incompatível (candidato provável: `sharp`);
2. erro de toolcache/instalação do `actions/setup-node`;
3. falha de Testcontainers/Docker no job de E2E (`e2e.yml`) ou nos serviços do `test-base.yml`;
4. aumento repentino e sustentado de duração dos jobs de carga (`.github/workflows/load-tests.yml`), fora da variação já conhecida do cron.

Pendência de monitoramento registrada em `docs/PENDENCIAS_scripts_testes.md` (item AA) — **nenhuma mudança de código é necessária agora**.

### 6.2 Par Node/npm: 24.22.0 embute npm 11.19.1 — e baseline do run #27 (14/10/2026)

**O bump de `24.21.0` para `24.22.0` não foi cosmético — foi o patch que traz o npm correspondente.** Contra `nodejs.org/dist`: Node **24.22.0** embute npm **11.19.1**; Node **24.21.0** embute npm **11.19.0**. O `package.json` pinia `engines.npm` **exatamente** (`"11.19.1"`, sem `^`, sem `>=`), então com a CI em 24.21.0 o `npm ci` emitia `EBADENGINE Unsupported engine` em **dois campos ao mesmo tempo** — `node` (24.21.0 ≠ 24.22.0) e `npm` (11.19.0 ≠ 11.19.1) —, um aviso por job em toda a CI. Subir para 24.22.0 resolve os dois de uma vez: o `actions/setup-node` instala a distribuição oficial do Node, que **já embarca o npm 11.19.1** — sem `npm install -g` em nenhum job (é por isso que o npm não é pinado na CI; detalhe no comentário de `.github/actions/setup/action.yml`).

**Baseline pós-correção — run #27 (sha `c7afd9d`, `main`, push de 2026-10-14T23:53Z): 5 jobs, 5 verdes, ZERO `EBADENGINE` nos logs.** Todos os números abaixo foram **lidos dos logs do run #27**, não estimados:

| Job | Total | Etapa dominante |
|---|---|---|
| `lint` | 66s | setup+deps 54s · ESLint 6s |
| `coverage` | 173s | testes 112.759s · build 5s |
| `coverage-report` | 69s | actionlint 2s · knip 1s |
| `coverage-db` | 78s | setup 46s · DB tests 4.105s |
| `E2E isolado` | 119s | E2E 68s · `npm ci` 36s |

- **Jest (coverage):** suítes `189 passed, 189 of 195 total`; testes `1407 passed, 73 skipped, 1480 total`; 7 snapshots passed; 112.759s.
- **Cobertura `All files`:** 95.69% statements · 88.49% branches · 95.09% functions · 95.69% lines. Thresholds em `jest.config.js:45-50`: branches 80, functions 85, lines 90, statements 90 — **todas as 4 métricas acima**; a mais apertada é branches (88.49 contra 80).
- **Jest (coverage-db):** 6 suítes, 73 testes, 4.105s — todos passando.
- **E2E:** 5 specs, **25/25 testes**, `All specs passed!` em 6s — `blog.cy.js` 3, `home.cy.js` 4, `image_zoom.cy.js` 12, `navigation.cy.js` 3, `post.cy.js` 3; vídeo gerado por spec.
- **ESLint (`eslint .`), Knip e actionlint 1.7.12:** limpos, zero findings.
- **Anotações nos 5 jobs — duas, não uma:** (a) a notice já rastreada da §6.1 (`ubuntu-latest` → Ubuntu 26.04); (b) **316 `npm warn` idênticos por job**, todos do step `npm ci` — 15 blocos `ERESOLVE overriding peer dependency` (15 × 21 linhas), de causa única: a duplicação esperada de `@babel/core` 7/8 trazida pelo `babel-preset-current-node-syntax@1.2.0` do Jest 30, catalogada no item AC de `docs/PENDENCIAS_scripts_testes.md`. Nenhuma das duas reprovou qualquer job, e nenhuma delas é `EBADENGINE`.
- **Atualização de 15/10/2026 — medida em run, não projetada:** o commit `61f64a5` ("ATT - Package and Tests") adicionou `overrides: { "jsdom": "^30.1.2" }`, tirando do grafo o `whatwg-encoding` deprecado e, com ele, a única linha de deprecation. Nos 3 runs desse commit — [`38663727395`](https://github.com/caminhar-deus/Caminhar/actions/runs/38663727395) (E2E), [`38663727461`](https://github.com/caminhar-deus/Caminhar/actions/runs/38663727461) (lint, coverage, coverage-report) e [`38663727489`](https://github.com/caminhar-deus/Caminhar/actions/runs/38663727489) (coverage-db), **5 jobs, todos verdes** — o `npm ci` emite **315** `npm warn` por job: 15 blocos `ERESOLVE` × 21 linhas e **zero deprecation**, contra as 316 do run #27. `npm ci` instalou **1072 pacotes** (`added 1072 packages`), uma cópia a menos de `jsdom`. Suíte no job `coverage`: **190 de 196 suítes, 1407 passed + 73 skipped, 7 snapshots**; cobertura `All files` 95.69 / **88.52** / 95.09 / 95.69 — branches subiu de 88.49 para 88.52, as outras três métricas idênticas, todas acima dos thresholds. `coverage-db` 73/73, E2E 25/25, zero `EBADENGINE` nos 5 jobs.
- **Atualização de 18/11/2026 — jsdom 31 e o CSSOM próprio:** `jsdom` subiu de `^30.1.3` para
  `^31.0.1`, na dependência direta **e** no `overrides` (que segue deduplicando a cópia aninhada
  do `jest-environment-jsdom`). O jsdom 31 trocou o CSSOM: `getComputedStyle()` passou a
  resolver `url()` relativo contra `document.baseURI` (`lib/jsdom/living/css/resolve.js:1962` e
  `css/utils/url.js:8`), como o navegador. Consequência única na suíte: a asserção de thumbnail
  relativa em `tests/unit/components/Performance/LazyIframe.test.js` passou a comparar o estilo
  computado (`url("http://localhost/custom.jpg")`) com a grafia inline (`url("custom.jpg")`) e
  falhou; o teste agora lê `element.style.backgroundImage` e usa um ID de vídeo válido para o
  cenário "sobrescreve a nativa". Rodada local de `npm run test:coverage:log`: **233/241 suítes,
  1932 passed + 96 skipped, 6 snapshots**, thresholds preservados, exit 0 (commit `8b5da20`).
- **Runner:** Ubuntu **24.04.5 LTS**, image `ubuntu-24.04` `20261012.334.1`, runner `2.337.0`, região `eastus2` — a CI **ainda** está em 24.04; a migração da §6.1 continua pendente de rollout.

A baseline serve de referência para o pós-migração do `ubuntu-latest` (§6.1): qualquer divergência de cobertura, duração ou resultado nos primeiros runs pós-19/10/2026 se compara contra estes valores, medidos em runner ainda em 24.04.

---

## 7. Documentação e Contexto

### 7.1 `README.md`

**Nome do arquivo:** `README.md`

**Caminho:** `/home/gus/Projetos/Caminhar/README.md`

**Arquivos acionados/relacionados:** referencia os documentos de análise da pasta `docs/` — `PROJECT_raiz.md` (este documento), `PROJECT_components.md`, `PROJECT_pages.md`, `PROJECT_hooks.md`, `PROJECT_lib.md`, `PROJECT_data.md`, `PROJECT_examples.md`, `PROJECT_tests.md`, `PROJECT_mocks.md`, `PROJECT_cypress.md`, `PROJECT_load-tests.md`, `PROJECT_scripts.md` — e os arquivos de configuração da raiz que resume (`package.json`, `next.config.js`, `next-sitemap.config.js`, `proxy.js`, `jest.config.js`, `jest.config.db.js`, `eslint.config.js`).

**Resumo:** Documento principal do repositório (265 linhas) — porta de entrada do projeto "Caminhar com Deus". Declara versão 1.4.0, engine Node.js 24.22.0/npm 11.19.1 (em conformidade com o `package.json`) e stack Next.js 16 + React 19. Estrutura-se em: visão geral do projeto (blog, músicas/Spotify, vídeos/YouTube, produtos/Mercado Livre-Shopee-Amazon, admin com CRUD reutilizável, autenticação JWT com RBAC, SEO, cache Redis, backup criptografado, 186 arquivos Jest, 5 specs Cypress, 37 arquivos de testes de carga, CI/CD com 5 workflows em `.github/workflows/`), resumo de cada área do projeto com link para o documento detalhado correspondente em `docs/`, e tabela de principais tecnologias.

> ⚠️ **Contagem desatualizada:** o README informa **"29 arquivos"** na raiz; a análise atual identifica **35**. As demais contagens conferem com os documentos de cada área (42 arquivos em páginas, 16 tabelas, 186 arquivos de teste).

> 📌 A seção **Dados** do README registra: 16 tabelas, **18 migrações** versionadas (000 a 018) e instrução de instalação limpa — a migração `000-create-base-schema` cria o schema base em banco vazio durante o `npm run migrate`. A referência anterior a `generateTokensCSS.js` foi removida do README; os Design Tokens continuam documentados (11 arquivos em `pages/DesignTokens/`, conforme `PROJECT_pages.md`).

---

### 7.2 `CHANGELOG.md`

**Nome do arquivo:** `CHANGELOG.md`

**Caminho:** `/home/gus/Projetos/Caminhar/CHANGELOG.md`

**Arquivos acionados/relacionados:** nenhum arquivo é acionado. Referencia conceitualmente os arquivos que documenta — históricos de workflows já removidos da raiz (carga e segurança), scripts de backup em `scripts/`, `proxy.js` (rate limiting do login), `next.config.js` (headers de segurança/CORS), `next-sitemap.config.js` (SEO/sitemaps) e componentes de UI.

**Resumo:** Registro de alterações do projeto (199 linhas), no formato [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/) com aderência ao Semantic Versioning (v2.0.0). Documenta 5 versões (`1.0.0`, `1.1.0`, `1.2.0`, `1.3.0`, `1.4.0`), com a mais recente sendo a **1.4.0 (2026-05-10)**. Cada versão organiza as mudanças em categorias (Adicionado, Melhorado, Segurança, SEO, Componentes UI, Corrigido etc.). Destaques da 1.4.0: sistema de testes de carga com k6 (28 scripts), workflow de segurança, sistema de backup com criptografia (gzip + AES-256-GCM + SHA-256, retenção de 10), rate limiting do login (5 tentativas/15 min com banimento progressivo), cache Redis com fallback local e autenticação JWT (1h, cookies httpOnly). O rodapé contém os links de comparação entre versões no GitHub. A versão 1.0.0 usa data placeholder (`2026-01-XX`) e registra o lançamento inicial (Next.js Pages Router, PostgreSQL, JWT+bcrypt, tema light/dark, integrações Spotify/YouTube/Mercado Livre).

> ⚠️ **Divergência com o `jest.config.js` (seção 4.2):** a 1.4.0 do CHANGELOG registra thresholds de cobertura "branches 92%, funções 95%, linhas 98%, statements 98%", mas a configuração vigente do `jest.config.js` é 80/85/90/90 (global). O registro do CHANGELOG é histórico do lançamento e não reflete a configuração atual.

---

### 7.3 `tree.txt`

**Nome do arquivo:** `tree.txt`

**Caminho:** `/home/gus/Projetos/Caminhar/tree.txt`

**Arquivos acionados/relacionados:** nenhum — é um snapshot estático da estrutura de diretórios, sem ser lido por nenhum script do projeto.

**Resumo:** Snapshot da saída do comando `tree` (1.229 linhas) da estrutura de diretórios do projeto, no formato com `├──`/`└──`. A última linha declara o total: **"195 directories, 1032 files"**. Inclui o próprio `tree.txt` na listagem. É um artefato de referência propenso a desatualização — a análise atual identifica 35 arquivos na raiz (o snapshot não inclui dotfiles como `.env`, `.gitignore` etc., pois o `tree` por padrão não os lista), e o momento da captura não é identificável no arquivo.

---

## 8. Arquivos Gerados (Saídas da Análise Estática)

### 8.1 `estrutura.txt` e `estrutura.html`

**Nome do arquivo:** `estrutura.txt` / `estrutura.html`

**Caminho:** `/home/gus/Projetos/Caminhar/estrutura.txt` / `/home/gus/Projetos/Caminhar/estrutura.html`

**Arquivos acionados/relacionados:** saídas do `dependency-cruiser` no contexto CORE — gerados a partir de `.dependency-cruiser.core.cjs` (script `npm run depcruise:core`); refletem as dependências dos arquivos sob `includeOnly` daquele config.

**Resumo:** Par texto+HTML do cruise CORE da aplicação. `estrutura.txt` (48 KB, 740 linhas) lista as dependências no formato `arquivo → dependência`, uma por linha, cobrindo 296 arquivos de origem em `tests` (398 arestas), `components` (172), `pages` (114), `lib` (44) e `hooks` (11). `estrutura.html` (5,1 MB) é a mesma matriz no formato interativo do dependency-cruiser (título "dependency-cruiser output"). A correspondência com o config CORE é observável pelo escopo: nenhuma dependência de `scripts/`, `load-tests/` ou `cypress/` aparece aqui (elas estão nos arquivos 8.2 e 8.3).

---

### 8.2 `estrutura_extras.txt` e `estrutura_extras.html`

**Nome do arquivo:** `estrutura_extras.txt` / `estrutura_extras.html`

**Caminho:** `/home/gus/Projetos/Caminhar/estrutura_extras.txt` / `/home/gus/Projetos/Caminhar/estrutura_extras.html`

**Arquivos acionados/relacionados:** saídas do `dependency-cruiser` no contexto EXTRAS — geradas a partir de `.dependency-cruiser.extras.cjs` (script `npm run depcruise:extras`).

**Resumo:** Par texto+HTML do cruise EXTRAS. `estrutura_extras.txt` (60 KB, 924 linhas, 388 arquivos de origem) é **superconjunto exato de `estrutura.txt`**: contém as mesmas 740 arestas do CORE mais 184 adicionais, provenientes de `load-tests` (90), `scripts` (76), `tests` (16), `pages` (1 — `pages/api/admin/backups.js → scripts/backup.js`) e `cypress` (1). `estrutura_extras.html` (8,8 MB) é a versão interativa do mesmo cruise. A análise anterior registrava a diferença como apenas "backups.js e sub-dependências" — desatualizado: a diferença atual abrange todo o contexto de automação.

---

### 8.3 `estrutura_isolados.txt` e `estrutura_isolados.html`

**Nome do arquivo:** `estrutura_isolados.txt` / `estrutura_isolados.html`

**Caminho:** `/home/gus/Projetos/Caminhar/estrutura_isolados.txt` / `/home/gus/Projetos/Caminhar/estrutura_isolados.html`

**Arquivos acionados/relacionados:** saídas do `dependency-cruiser` no contexto ISOLADOS — geradas a partir de `.dependency-cruiser.isolados.cjs` (script `npm run depcruise:isolados`).

**Resumo:** Par texto+HTML do cruise ISOLADOS (ferramentas auxiliares). `estrutura_isolados.txt` (11 KB, 161 linhas, 73 arquivos de origem) cobre exclusivamente `load-tests` (90 arestas), `scripts` (70) e `cypress` (1) — o contexto `includeOnly: '^(cypress|load-tests|scripts)'` do config isolados. `estrutura_isolados.html` (0,5 MB) é a versão interativa. Estes dois arquivos não constavam da análise anterior.

> ⚪ **Nota do grupo (atualizada em 02/01/2027 — [ADR-0072](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md)):** os seis arquivos são artefatos de análise estática sem consumidores em runtime, build ou CI. Os três arquivos de texto compacto (`estrutura.txt`, `estrutura_extras.txt`, `estrutura_isolados.txt`) seguem versionados pelo Git (~199 KB somados); os três relatórios HTML (`estrutura.html`, `estrutura_extras.html`, `estrutura_isolados.html`, ~29,22 MB no disco) foram desversionados (`git rm --cached`), ignorados em `.gitignore`, excluídos da cópia de bench (`scripts/bench/copia.js`) e regeneráveis sob demanda pelos scripts `npm run depcruise:html:core`, `npm run depcruise:html:extras` e `npm run depcruise:html:isolados`.

---

## 9. Lockfiles

### 9.1 `package-lock.json`

**Nome do arquivo:** `package-lock.json`

**Caminho:** `/home/gus/Projetos/Caminhar/package-lock.json`

**Arquivos acionados/relacionados:** `package.json` (cujo manifesto trava); usado pelo `npm ci` (composite action `setup` dos workflows e instalações locais); `eslint.config.js` o ignora da lint; `knip.json` não o referencia.

**Resumo:** Lockfile do npm (17.452 linhas, ~630 KB, `lockfileVersion: 3`) com as versões exatas de todas as dependências — 1.215 entradas em `packages` (incluindo a raiz). Garante reprodutibilidade do ambiente e é a base do cache da CI (`cache: 'npm'`). Não editável manualmente.

---

### 9.2 `skills-lock.json`

**Nome do arquivo:** `skills-lock.json`

**Caminho:** `/home/gus/Projetos/Caminhar/skills-lock.json`

**Arquivos acionados/relacionados:** `.agents/skills/` (diretório das skills cujo estado este lockfile trava); ferramenta de gestão de skills do agente de IA (não faz parte do runtime da aplicação).

**Resumo:** Lockfile das skills do agente de IA (1.167 linhas, `version: 1`). Registra **225 skills** com `source`, `sourceType` (`github`) e `computedHash` SHA-256 para verificação de integridade. Fontes: `wshobson/agents` (151), `mattpocock/skills` (37), `anthropics/skills` (18), `nextlevelbuilder/ui-ux-pro-max-skill` (7), `vercel-labs/agent-skills` (7), `vercel-labs/next-skills` (3) e `supabase/agent-skills` (2).

> ⚪ Arquivo de ferramenta de IA, sem impacto no código da aplicação.

---

## 10. Ferramentas de IA e Controle de Versão

### 10.1 `.ai-memory.toml`

**Nome do arquivo:** `.ai-memory.toml`

**Caminho:** `/home/gus/projetos/Caminhar/.ai-memory.toml`

**Arquivos acionados/relacionados:** nenhum arquivo do projeto é referenciado. O arquivo é lido pela ferramenta `ai-memory` (servidor reportando `process:ai-memory/3.8.6` em `_lint/report.md` em `01/01/2027`; última conferência CLI `ai-memory status` em `15/12/2026`) para associar este repositório ao seu workspace/projeto de memória de longo prazo.

**Resumo:** Arquivo de configuração do marcador `ai-memory` (`37` linhas). Define `workspace = "pessoal"`, `project = "caminhar"`, `drop_subagent_captures = "true"` (reativado em `01/01/2027`, `ADR-0035`, `OC-55`), `[briefing]` (`inject_on_session_start = "true"`, `max_chars = 4000`) e `[capture].ignore_paths` (`.env*`, chaves privadas, `secrets/**`, `.ssh/**` e `docs/adr/**`). Não afeta o build, os testes ou o runtime da aplicação — é infraestrutura exclusiva dos assistentes de IA.

---

### 10.2 `.clineignore`

**Nome do arquivo:** `.clineignore`

**Caminho:** `/home/gus/Projetos/Caminhar/.clineignore`

**Arquivos acionados/relacionados:** nenhum arquivo é referenciado diretamente. Semanticamente espelha parte do `.gitignore` (seção 10.3), listando padrões de exclusão — mas para a ferramenta Cline (assistente de IA para IDE) em vez do Git.

**Resumo:** Lista de padrões de arquivos e diretórios que a ferramenta Cline deve ignorar ao ler o projeto, organizada em categorias: dependências (`node_modules`, `.pnpm`, `.yarn`, `bun.lockb`), artefatos de build (`.next`, `out`, `build`, `dist`), logs (`*.log`, `npm-debug.log*`, `yarn-debug.log*`, `yarn-error.log*`), arquivos de ambiente (`.env`, `.env.local`, `.env.development`, `.env.production`), Git (`.git`, `.gitignore`), cobertura de testes (`coverage`, `.nyc_output`), caches (`.cache`, `.turbo`, `.vercel`) e arquivos de sistema operacional (`.DS_Store`, `Thumbs.db`). Evita que a ferramenta indexe conteúdo irrelevante ou sensível (como o `.env`).

---

### 10.3 `.gitignore`

**Nome do arquivo:** `.gitignore`

**Caminho:** `/home/gus/Projetos/Caminhar/.gitignore`

**Arquivos acionados/relacionados:** nenhum arquivo é acionado — é lido pelo próprio Git. Relaciona-se com `.env` (ignorado) e `.env.example` (mantido versionado pela exceção `!.env.example`); os padrões `logs`, `coverage`, `coverage-db` correspondem a diretórios gerados pelos scripts de `package.json` (`test:log`, `lint:log`, `test:coverage`, `test:db:container`).

**Resumo:** Lista de padrões de exclusão do Git (164 linhas), combinando entradas específicas do projeto com o template padrão de Node/Next.js. Entradas específicas do projeto no topo e no rodapé: logs gerados pelos scripts (`coverage-output.log`, `eslint.log`, `load-tests.log`, `tests-output.log`, diretório `logs/`, `*.log`), diretórios de cobertura (`coverage`, `coverage-db`, `*.lcov`, `.nyc_output`), worktrees isolados temporários de auditorias semanais (`/.audit-worktree/`, [ADR-0071](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md)), matrizes HTML geradas do dependency-cruiser (`/estrutura.html`, `/estrutura_extras.html`, `/estrutura_isolados.html`, [ADR-0072](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md)), vídeos/screenshots do Cypress e saídas de runtime (`/uploads/`). Bloco dotenv: `.env`, `.env.*` com a exceção `!.env.example`. O restante segue o template padrão: `node_modules/`, artefatos de build (`.next`, `out`, `dist`, `build/Release`), caches de ferramentas (`.cache`, `.eslintcache`, `.parcel-cache`, `.turbo`, `.docusaurus`, `.firebase` etc.), saídas de outros frameworks (Nuxt, Gatsby, vuepress, vitepress, SvelteKit) e padrões Yarn v3/Vite. Confirmado em tempo de execução: `git check-ignore -v .env` aponta a regra `.gitignore:74:.env`.

---

## Resumo dos Arquivos Analisados

| # | Arquivo | Grupo | Seção | Relevância |
|---|---------|-------|-------|------------|
| 1 | `.ai-memory.toml` | Ferramentas de IA | 10.1 | ⚪ Acessório |
| 2 | `.clineignore` | Ferramentas de IA | 10.2 | ⚪ Acessório |
| 3 | `.dependency-cruiser.cjs` | Qualidade | 5.5 | ⚪ Acessório |
| 4 | `.dependency-cruiser.core.cjs` | Qualidade | 5.6 | 🟡 Importante |
| 5 | `.dependency-cruiser.extras.cjs` | Qualidade | 5.7 | 🟡 Importante |
| 6 | `.dependency-cruiser.isolados.cjs` | Qualidade | 5.8 | 🟡 Importante |
| 7 | `.env` | Config. Principal | 3.6 | 🔴 Essencial |
| 8 | `.env.example` | Config. Principal | 3.5 | 🟡 Importante |
| 9 | `.gitignore` | Controle de Versão | 10.3 | 🟡 Importante |
| 10 | `CHANGELOG.md` | Documentação | 7.2 | 🟡 Importante |
| 11 | `README.md` | Documentação | 7.1 | 🔴 Essencial |
| 12 | `babel.jest.config.js` | Testes | 4.6 | 🟡 Importante |
| 13 | `cypress.config.js` | Testes | 4.7 | 🟡 Importante |
| 14 | `eslint.config.js` | Qualidade | 5.1 | 🔴 Essencial |
| 15 | `estrutura.html` | Gerado | 8.1 | ⚪ Acessório |
| 16 | `estrutura.txt` | Gerado | 8.1 | ⚪ Acessório |
| 17 | `estrutura_extras.html` | Gerado | 8.2 | ⚪ Acessório |
| 18 | `estrutura_extras.txt` | Gerado | 8.2 | ⚪ Acessório |
| 19 | `estrutura_isolados.html` | Gerado | 8.3 | ⚪ Acessório |
| 20 | `estrutura_isolados.txt` | Gerado | 8.3 | ⚪ Acessório |
| 21 | `jest.config.base.js` | Testes | 4.1 | 🟡 Importante |
| 22 | `jest.config.db.js` | Testes | 4.3 | 🟡 Importante |
| 23 | `jest.config.js` | Testes | 4.2 | 🔴 Essencial |
| 24 | `tests/setup.js` | Testes | 4.4 | 🔴 Essencial |
| 25 | `jest.teardown.js` | Testes | 4.5 | 🔴 Essencial |
| 26 | `jsconfig.json` | Qualidade | 5.2 | 🟡 Importante |
| 27 | `knip.json` | Qualidade | 5.3 | 🟡 Importante |
| 28 | `next-sitemap.config.js` | Config. Principal | 3.3 | 🟡 Importante |
| 29 | `next.config.js` | Config. Principal | 3.2 | 🔴 Essencial |
| 30 | `package-lock.json` | Lockfile | 9.1 | 🔴 Essencial |
| 31 | `package.json` | Config. Principal | 3.1 | 🔴 Essencial |
| 32 | `proxy.js` | Config. Principal | 3.4 | 🔴 Essencial |
| 33 | `schema.knip.json` | Qualidade | 5.4 | ⚪ Acessório |
| 34 | `skills-lock.json` | Lockfile | 9.2 | ⚪ Acessório |
| 35 | `tree.txt` | Documentação | 7.3 | ⚪ Acessório |

> **Nota:** a raiz **não tem mais nenhum workflow** — os três arquivos `.yml` de CI/CD que existiam aqui (`ci`, `load-tests` e `security-tests`) foram removidos, por serem rascunhos que nunca chegaram a ser registrados no GitHub (a API de workflows devolve `total_count: 3`, todos em `.github/workflows/`) e portanto nunca tinham executado. Os três workflows vigentes do repositório são `test-coverage.yml`, `test-base.yml` e `load-tests.yml`, todos em `.github/workflows/` (subpasta, fora do escopo deste documento) — ver seção 6.
