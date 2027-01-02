# 📁 Scripts do Projeto — Análise Consolidada

> **Projeto:** Caminhar  
> **Diretório analisado:** `/scripts`  
> **Objetivo:** Descrever a finalidade, localização e funcionamento de cada script e subpasta.  
> **Data da análise:** 23/09/2026  
> **Última atualização:** 01/01/2027 — Fluxo isolado para auditorias semanais agendadas do Antigravity (`OC-54` / [`ADR-0071`](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md)): criado [`scripts/maintenance/weekly-audit-branch.js`](../scripts/maintenance/weekly-audit-branch.js) (`Manutenção` `9 → 10`, `180` arquivos versionados após commit / `254` no disco) e adicionada exclusão de `.audit-worktree` em `lint-chars.js`, `check-sql-injection.js`, `check-hardcoded-credentials.js` e `bench/copia.js`. Atualização anterior (`01/01/2027`): Fechamento e confronto dedicado do Ciclo 8 (`OC-51` / `OP-44`): incluídos `8` documentos com âncoras/respostas de bench (`ADR-0022`, `ADR-0067`, `ADR-0068`, `PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md`, `PLANO_ACAO_PENDENCIAS_{LATENTES,REMANESCENTES,RESTANTES}_UI.md` e `melhoria_design.md`) em `ARQUIVOS_FORA_COMUNS` e `docs/PROJECT_raiz.md` em `DOCS_DE_SUPERFICIE` de `scripts/bench/copia.js`. Atualizações anteriores: 27/12/2026 — `scripts/maintenance/start-webhook-tunnel.sh` passa a orientar o uso opt-in de `ALLOWED_DEV_ORIGINS` (`.env.local`) + reinício do `npm run dev` para abrir `/checkout/<id>` pelo túnel HTTPS (habilitando `MercadoPago.js V2` sob HTTPS). Atualizações anteriores: 24/12/2026 — Telemetria informativa de atraso moderado (`6h–12h`, `moderateDelayHours = 6` / `notices` e `ℹ️ Observações de cadência`) e contador informativo não bloqueante `consoleLogs` em `github-actions-helper.js` e `check-github-actions.js` (`OCOR-2026-12-24-02` e `04`, [`docs/retorno_da_semana.md`](retorno_da_semana.md)). Atualizações anteriores: 21/12/2026 — Aposentadoria do contorno local de desambiguação de títulos de `sessions/*` do `ai-memory` (`OC-39`, [ADR-0035](adr/0035-full-ai-memory-activation-with-optional-llm.md) adendo `21/12/2026`): removido `scripts/diagnostics/ai-memory-session-titles.js` após a correção upstream nas releases `v3.7.6`/`v3.7.7` (runtime local `3.7.7`), reconciliados os totais (`178` versionados / `252` no disco) e `Diagnósticos` (`17` arquivos). Atualizações anteriores: 16/12/2026 — Desambiguação de títulos duplicados em `sessions/*` do `ai-memory` (`OC-39`): criado `scripts/diagnostics/ai-memory-session-titles.js` (dry-run por padrão; `--apply` reescreve só o H1 via `ai-memory call memory_write_page` preservando corpo e metadados), reconciliados os totais (`179` versionados / `253` no disco) e `Diagnósticos` (`18` arquivos). Atualizações anteriores: 15/12/2026 — Ciclo 6 de melhoria dos agentes (`OC-32`/`OC-37`): endurecido `scripts/bench/papeis/conferir-fixer.js` com guarda fail-closed `exigirArvoreLimpa`/`restaurarArvore` (`scripts/bench/arvore.js`) + `try/finally`, incluído `docs/PLANO_ACAO_BENCH_NEXT_16.5.md` em `ARQUIVOS_FORA_COMUNS` de `scripts/bench/copia.js`, reconciliados os totais correntes (`178` versionados / `252` no disco) e documentados `scripts/bench/` e `scripts/bench/papeis/`. Atualizações anteriores: 12/12/2026 — Persistência do digest k6 em `reports/k6-summaries/summary.md` (cópia do `$GITHUB_STEP_SUMMARY` no `extra-steps` de `load-tests.yml`, publicada no artifact `k6-load-test-reports`), porque o step summary não é exposto pela API; 10/12/2026 — Endurecimento da observabilidade do cron k6 (`OCOR-2026-12-10-03` / `ADR-0061`): `DEFAULT_K6_SCHEDULE_CRON`, `parseDailyCronUtc()`, detecção de slots diários omitidos (`missedScheduleSlots`) e escalada progressiva em `github-actions-helper.js` + síntese de cadência no CLI de `check-github-actions.js`; prioridade `GITHUB_RUN_CREATED_AT` > `results.startTime` > `fallback_now` (`timestampSource`), `GITHUB_EVENT_SCHEDULE` e emissão sem relatórios em `summarize-k6-reports.js` (registrado na tabela de Testes de Carga); 08/12/2026 — Criação da migration `026-orders-status-timestamps.js` (`ADR-0059`: `paid_at` e `cancelled_at` em `orders` com backfill) e sincronização de `EXPECTED_SCHEMA.orders` em `scripts/validate-schema.js` (e registro da `025-orders-idempotency-key.js` do `ADR-0053`); 05/12/2026 — Ciclo 3 Mercado Pago (`ADR-0051`); 04/12/2026 — Chrome for Testing (`scripts/cypress/*`, `140` versionados à época); 03/12/2026 — `check-jest-console-noise.js` e cadência k6 inicial; 02/12/2026; 28/11/2026; 03/11/2026 (**22 arquivos (000–022)**).

---

## 📂 Visão Geral da Estrutura

A pasta `/scripts` contém **180 arquivos versionados** (considerando a criação de `weekly-audit-branch.js`, sobre `179` anteriores já incluindo `bench/memoria.js`) (**254 no disco**, contando
os artefatos de execução do bench ignorados pelo `.gitignore`):

```text
scripts/
├── [raiz]           → 39 scripts executáveis/manutenção
├── bench/           → módulos compartilhados + subpastas orchestrator/ e papeis/
├── cli/             → entry points CLI
├── cypress/         → navegador dos testes E2E (Chrome for Testing)
├── db/              → conexão e verificação de banco
├── diagnostics/     → diagnósticos pontuais
├── lib/             → módulos de biblioteca (parsing de saída do k6)
├── maintenance/     → manutenção de dados
├── migrations/      → migrações de schema (000-026, exceto 010)
├── schemas/         → definições JSON de tabelas
├── tests/           → testes manuais
└── utils/           → módulos compartilhados
```

---

## 🧰 Módulos Compartilhados (`scripts/utils/`)

Base de apoio reutilizada por diversos scripts. Concentram a lógica comum e evitam duplicação.

| Arquivo | Funcionalidade |
|---------|----------------|
| `utils/load-env.js` | Função `loadEnv()` — carrega variáveis de ambiente priorizando `.env.local` sobre `.env`. Função `requireDatabaseUrl()` — valida presença de `DATABASE_URL`, lança erro se ausente. |
| `utils/constants.js` | Centraliza constantes de configuração (máx. backups, portas, thresholds, diretórios, retenção de logs/k6, etc.), eliminando números mágicos. Exporta: `MAX_BACKUPS`, `DEFAULT_LIST_LIMIT`, `ENCRYPTION_KEY_LENGTH`, `MAX_LOG_LINES`, `SERVER_CHECK_TIMEOUT`, `POST_ALERT_THRESHOLD`, `DEFAULT_BATCH_SIZE`, `REPORTS_DIR`, `K6_SUMMARY_DIR`, `LOAD_TESTS_DIR`, `MIGRATIONS_TABLE`, `K6_RETENTION_DAYS`, `LOG_RETENTION_DAYS`, `LOG_MAX_SIZE_BYTES`, `DISK_THRESHOLD_PERCENT`, `DISK_PATH_DEFAULT`. |
| `utils/date-format.js` | Funções `formatISODate()` (padrão ISO com `:` substituídos por `-`) e `formatLogDate()` (`YYYY-MM-DD HH:mm:ss`) — formatação de datas com APIs nativas, usado por `backup.js`. |
| `utils/init-table-utils.js` | Funções puras para `init-table.js`: `getTableName()`, `loadSchemaFromDir()`, `buildCreateTableSQL()`, `getSeedValues()`, `buildSeedSQL()`, `validateIdentifier()` (proteção contra SQL injection em identificadores via regex `/^[a-zA-Z_][a-zA-Z0-9_]*$/`). |
| `utils/cleanup.js` | Módulo compartilhado de limpeza: reexporta `loadEnv()` de `load-env.js` e define `cleanTableByPattern()` — DELETE genérico por padrões LIKE com pool via `db/connection.js`. Suporta múltiplos padrões e `showDeleted` para exibir registros removidos. |
| `utils/cleanup-test-data.js` | Removedor de posts de teste com slug `post-carga-%` na tabela `posts`. Usa `cleanTableByPattern()` de `cleanup.js`. |
| `utils/list-settings.js` | Lista todas as configurações da tabela `settings` (chave, valor, tipo, descrição, updated_at) via `information_schema`. Usa pool direto com dotenv. |
| `utils/list-table-columns.js` | Lista colunas das tabelas `videos` e `posts` via `information_schema` (nome, tipo, nulabilidade). Usa pool direto com dotenv. |
| `utils/update-setting.js` | Insere/atualiza configuração na tabela `settings` via CLI, com validação completa de chave (regex `/^[a-z][a-z0-9_]*$/`), tipo (`string`, `number`, `boolean`, `json`) e valor. Usa UPSERT (`ON CONFLICT (key) DO UPDATE`). |

---

## 📚 Biblioteca (`scripts/lib/`)

Diretório novo, criado em 08/10/2026 junto com a captura de saída do orquestrador de carga (ver item W de `docs/PENDENCIAS_scripts_testes.md`).

| Arquivo | Funcionalidade |
|---------|----------------|
| `lib/k6-output-parser.js` | **Parser da saída do k6 para o relatório de falhas do orquestrador (237 linhas).** Extrai, de cada script reprovado: *checks que falharam* (com a linha `↳` de contagem), *thresholds violados* e *erros de console* (`level=error`/`fatal`). `BoundedTailBuffer` mantém os **últimos 5 MB** da saída (`MAX_CAPTURE_BYTES = 5 * 1024 * 1024`), que é onde ficam resumo, thresholds e mensagens do k6; deduplicação por texto, porque o k6 redesenha a mesma linha com `\r`; limite de `MAX_DETAILS_PER_GROUP = 100` ocorrências por tipo (com `omittedCount`). **Não decide pass/fail** — é chamado só no caminho de falha e dentro de `try/catch`. Exporta `MAX_CAPTURE_BYTES`, `MAX_DETAILS_PER_GROUP`, `BoundedTailBuffer` e `extractFailureDetails()`, consumidos por `scripts/run-all-load-tests-sequentially.js`. |

---

## 🔌 Conexão e Verificação de Banco (`scripts/db/`)

| Arquivo | Funcionalidade |
|---------|----------------|
| `db/connection.js` | **Módulo central de conexão PostgreSQL.** Pool singleton: `getPool()`, `closePool()`, `resetPool()`, `query(text, params)`. Valida presença de `DATABASE_URL` antes de criar o pool. Usado por ~15 scripts e 10 migrações. |

> **Removidos em 12/10/2026** (`git rm`, código morto): `db/verify-db-functions.js` importava `./db.js`, inexistente, e checava `getSetting` — que nunca foi exportado por `lib/infra/db.js` (está em `lib/domain/settings.js`, já coberto por `tests/unit/lib/db/settings.test.js`). `db/verify-migration.js` era um handler Next.js (`withAuth`) fora de `pages/api/`; a verificação pós-migração é feita por `migrations/verify-applied.js` (cobre 001-018) e `validate-schema.js`.

---

## 💾 Sistema de Backup (`scripts/` raiz)

| Arquivo | Funcionalidade |
|---------|----------------|
| `backup.js` | **Módulo central (731 linhas).** Criação de backup via `pg_dump` + gzip streaming, hash SHA-256 streaming, criptografia AES-256-GCM opcional (via `BACKUP_ENCRYPTION_KEY`), restauração via `psql` com gunzip streaming, backup de segurança pré-restore, rotação de logs (por tamanho ou mês), retenção (10 backups / 30 dias logs), verificação de espaço em disco (`df` via spawn + fallback `fs.promises.statfs`). Seguro contra command injection (spawn sem shell). Sanitização de logs (mascara senhas, tokens, secrets). Exporta: `createBackup`, `restoreBackup`, `cleanupOldBackups`, `getAvailableBackups`, `getBackupLogs`, `initializeBackupSystem`, `checkDiskBeforeBackup`, `rotateLogIfNeeded`, `cleanupOldLogs`. |
| `create-backup.js` | Entry point para backup manual. Carrega env via `loadEnv()` e chama `createBackup()`. |
| `init-backup.js` | Inicializa o sistema de backup (cria backup inicial via `initializeBackupSystem()`). Documenta agendamento via cron do SO (diário às 2 AM). |
| `restore-backup.js` | Restaura um backup. Lista os disponíveis se nenhum argumento for passado; suporta `.enc` e `.sql.gz`; cria backup de segurança pré-restore. |
| `view-backup-logs.js` | Exibe registros do log de backup. Suporta `--all` para incluir logs rotacionados. |

---

## 🗄️ Migrações (`scripts/migrations/`)

### Executor e utilidades

| Arquivo | Funcionalidade |
|---------|----------------|
| `migrate.js` (raiz) | **Executor central de migrações (315 linhas).** Cria tabela `_migrations`, serializa concorrência via advisory lock (`withMigrationLock`), lista pendentes vs aplicadas, executa dentro de transação, suporta `--status`, `--revert`, `--help`. Filtra apenas arquivos `.js` com padrão `NNN-*.js`. Exporta funções reutilizáveis: `ensureMigrationTable`, `getAppliedMigrations`, `listMigrationFiles`, `applyMigration`, `withMigrationLock`, `revertLastMigration`, `listStatus`, `run`. |
| `migrations/seed-migrations-table.js` | Registra retroativamente na tabela `_migrations` as migrações já aplicadas antes do sistema de controle (lista alinhada a 000-016, sem 017 **nem 018** — confirmado por grep: o último item da lista é `016-create-refresh-tokens-table`). Idempotente. |
| `migrations/verify-applied.js` | Verifica no `information_schema` se cada migração (**001-018**, sem 010, que nunca existiu — 17 entradas) foi aplicada (coluna existe, tabela existe, tipo correto). Gera resumo final com contagem de aplicadas/pendentes. |

### Migrações de estrutura (padrão `.js` — exportam `up(pool)`/`down(pool)`)

| Arquivo | Alteração |
|---------|-----------|
| `000-create-base-schema.js` | **Baseline de schema.** Cria o schema base em banco vazio (`CREATE TABLE IF NOT EXISTS`): posts, videos, musicas e dicas reaproveitando `scripts/schemas/*.json` via `buildCreateTableSQL()`, + users, settings, images, categories, tags, post_categories, post_tags, roles inline. Executa primeiro na ordem numérica. Rollback completo com `DROP TABLE ... CASCADE`. |
| `001-add-views-to-posts.js` | Adiciona coluna `views INTEGER DEFAULT 0 NOT NULL` em `posts` (`ADD COLUMN IF NOT EXISTS` — idempotente). |
| `002-create-products-table.js` | Cria tabela `products` (schema original: title, price, images, description, link_ml/shopee/amazon). |
| `003-add-position-to-products.js` | Adiciona coluna `position INTEGER DEFAULT 9999` em `products`. |
| `004-add-published-to-products.js` | Adiciona coluna `published BOOLEAN DEFAULT true` em `products`. |
| `005-add-last-login-to-users.js` | Adiciona coluna `last_login_at TIMESTAMP WITH TIME ZONE` em `users`. |
| `006-create-activity-logs.js` | Cria tabela `activity_logs` (auditoria de ações administrativas: username, action, entity_type, entity_id, details, ip_address). |
| `007-add-position-to-musicas.js` | Adiciona coluna `position INTEGER DEFAULT 9999` em `musicas`. |
| `008-add-position-to-videos.js` | Adiciona coluna `position INTEGER DEFAULT 9999` em `videos`. |
| `009-add-position-to-posts.js` | Adiciona coluna `position INTEGER DEFAULT 9999` em `posts`. |
| `011-fix-entity-id-type.js` | Altera `entity_id` de `INTEGER` para `BIGINT` em `activity_logs` (evita overflow com `Date.now()`). Verifica tipo atual antes de alterar; cria tabela com BIGINT se não existir. |
| `012-add-performance-indexes.js` | Índices: GIN full-text (posts em português), composto de paginação (posts/musicas/videos/products), `LOWER(title)`, `settings.key` (2 índices), `ANALYZE`. Executada via `client.query()` pelo runner. |
| `013-add-trgm-indexes.js` | Habilita `pg_trgm` e cria índices GIN trigram para buscas `ILIKE` em musicas (titulo, artista), videos (titulo, descricao) e posts (title). |
| `014-add-dicas-index.js` | Índice composto `(published, id ASC)` para paginação eficiente em `dicas`. |
| `015-align-products-schema.js` | Alinha schema de `products` ao esperado pelo código: renomeia `title→name`, `images→image_url`, adiciona `category`, unifica links em `link` (prioridade ML > Shopee > Amazon). |
| `016-create-refresh-tokens-table.js` | Cria tabela `refresh_tokens` (suporte a refresh token no login: user_id, token UNIQUE, expires_at, revoked) + índices. |
| `017-add-thumbnail-to-videos.js` | Adiciona coluna `thumbnail VARCHAR(255)` em `videos` (`ADD COLUMN IF NOT EXISTS` — idempotente). |
| `018-seed-default-roles.js` | Garante o índice único `idx_roles_name` em `roles(name)` (idempotente, pré-requisito do `ON CONFLICT (name)` — sem ele o Postgres responde `42P10`) e faz upsert dos cargos padrão `admin` (com as permissões de `lib/domain/permissions.js`) e `user`. Fecha a lacuna deixada pela 000, que cria a tabela `roles` vazia. |
| `019-products-price-numeric.js` | Converte `products.price` de `VARCHAR` para `NUMERIC(10,2)`, normalizando os valores existentes (ADR-0027; padrão idempotente do ADR-0025). |
| `020-unify-published-column.js` | Renomeia `publicado`→`published` em `musicas` e `videos` (rename preserva dados) e fixa `DEFAULT false` em `musicas`, `videos`, `dicas` e `products` — ADR-0029. |
| `021-videos-public-sort-support.js` | Cria `idx_videos_recent (published, created_at DESC, id DESC)` para `recent`/`oldest`, mantém `idx_videos_pagination` (serve `positioned` via Incremental Sort) e habilita `CREATE EXTENSION IF NOT EXISTS unaccent` para `lower(unaccent(titulo))` no A-Z/Z-A — ADR-0033. |
| `022-musicas-products-public-sort-support.js` | Cria `idx_musicas_recent` e `idx_products_recent` (mesma chave da 021) para `default`/`oldest`, mantém `idx_musicas_pagination`/`idx_products_pagination` para `positioned` e repete `CREATE EXTENSION IF NOT EXISTS unaccent` para `/api/musicas?sort=alpha` — ADR-0033 §Revisão. |
| `023-sales-customers-and-modalities.js` | Adiciona colunas de modalidade, estoque e frete em `products`; cria as tabelas `customers` (`email UNIQUE`, `google_id UNIQUE`, `password_hash`, `address_json`, `last_login_at`), `customer_refresh_tokens` e `orders` com constraints e índices (ADR-0037). |
| `024-customer-refresh-tokens-indexes.js` | Cria os índices `idx_customer_refresh_tokens_customer_id` e `idx_customer_refresh_tokens_expires_at` em `customer_refresh_tokens` para acelerar revogação em lote e limpeza de expirados (ADR-0046). |
| `025-orders-idempotency-key.js` | Adiciona `orders.idempotency_key` (`VARCHAR(128)`) e o índice único parcial `ux_orders_customer_idempotency_key (customer_id, idempotency_key) WHERE idempotency_key IS NOT NULL` para idempotência durável do checkout (ADR-0053). |
| `026-orders-status-timestamps.js` | Adiciona `orders.paid_at` e `orders.cancelled_at` (`TIMESTAMP WITH TIME ZONE`) com backfill para pedidos históricos (`paid`/`preparing`/`shipped`/`delivered` e `cancelled`), preservando as datas de pagamento e cancelamento em `/minha-conta` (ADR-0059). |

---

## 📐 Schemas de Tabelas (`scripts/schemas/`)

Definições JSON consumidas por `init-table.js` (nome da tabela, colunas, flag `dropBeforeCreate`, `seedData`).

| Arquivo | Tabela | Particularidade |
|---------|--------|-----------------|
| `schemas/posts.json` | `posts` | `dropBeforeCreate: true`; colunas: id (SERIAL PK), title, slug (UNIQUE NOT NULL), excerpt, content, image_url, published (DEFAULT false), views (DEFAULT 0 NOT NULL), timestamps. |
| `schemas/musicas.json` | `musicas` | `dropBeforeCreate: true`; colunas: id, titulo (NOT NULL), artista, url_spotify (NOT NULL), descricao, published (DEFAULT false), timestamps. |
| `schemas/videos.json` | `videos` | `dropBeforeCreate: true`; colunas: id, titulo (NOT NULL), url_youtube (NOT NULL), descricao, thumbnail, published (DEFAULT false), timestamps. |
| `schemas/dicas.json` | `dicas` | `dropBeforeCreate: false` (preserva dados); colunas: id, name (NOT NULL), content (NOT NULL), published (DEFAULT false desde a migration 020/ADR-0029 — antes `true`), timestamps (WITHOUT TIME ZONE); **sem `seedData`** (tabela criada vazia — registros dependem exclusivamente do Painel Administrativo). |

---

## 🌱 Seeds e Inicialização (`scripts/` raiz)

| Arquivo | Funcionalidade |
|---------|----------------|
| `init-table.js` | Script unificado de criação de tabelas (92 linhas). Lê schema JSON de `schemas/`, valida identificador da tabela, faz DROP (se `dropBeforeCreate`), cria tabela, adiciona colunas faltantes (se não drop) e popula seedData se vazio. Suporta `node init-table.js <tabela>`, `--table=`, `--help`. Importa funções de `utils/init-table-utils.js`. |
| `init-server.js` | Inicializa autenticação e banco via `lib/auth/auth.js` (`initializeAuth`) e `closeDatabase`. Idempotente (flag `isInitialized`). Exports: `initializeServer()`, `cleanupServer()`. Executa automaticamente se chamado diretamente. |
| `seed-all.js` | Orquestrador de seeds: verifica conexão (`SELECT 1`), opcionalmente reseta banco (`--clean` via `npm run db:reset`), executa `seed-posts.js`, `seed-musicas.js`, `seed-videos.js`, `seed-settings.js` via import dinâmico e **aguarda a função exportada por cada um** (falha explícita se o módulo não exportar `default`/`run`). Fecha o pool uma única vez, ao final. Não executa `seed-products.js`. **Importável e testado (12/10/2026):** exporta `checkDatabaseReady()`, `runSeed(scriptName, seedsDir)`, `seedAll({ seedsDir })` e `main()`, com a execução CLI atrás de `main()` + guarda (ver nota após a tabela de seeds). O diretório dos seeds virou o parâmetro `seedsDir`, com default `path.join(process.cwd(), 'scripts')` — o `fileURLToPath(import.meta.url)` anterior foi eliminado porque o `import.meta` sobrevive à compilação CommonJS do Babel e o Jest 30 recusava o módulo com `ERR_REQUIRE_ESM`; o default é seguro porque as três invocações reais (`npm run seed:all`, `setup-db/action.yml` e `scripts/setup-test-db.js`) rodam da raiz do projeto. |
| `seed-posts.js` | Insere 8 posts de exemplo (7 publicados + 1 rascunho), com `ON CONFLICT (slug) DO NOTHING`, em **um único statement parametrizado** (48 parâmetros), preservando a atomicidade. URLs de imagem do Unsplash. **Fonte única (07/12/2026):** os dados vêm de `scripts/seed-posts-data.js` (`SEED_POSTS` + `PUBLISHED_SEED_SLUGS`), também consumido por `scripts/warm-routes.js`; o uso como CLI passou ao padrão `main()` exportada + guarda sem `await`. |
| `seed-musicas.js` | Insere 6 músicas de exemplo (títulos, artistas, URLs do Spotify). |
| `seed-videos.js` | Insere 6 vídeos de exemplo (títulos, URLs do YouTube). |
| `seed-products.js` | Insere 30 produtos religiosos com `@faker-js/faker` (nomes, preços, descrições, 1-3 imagens via LoremFlickr, link ML com 70% de chance, categoria aleatória). |
| `seed-settings.js` | Cria 5 configurações padrão (`site_name`, `site_description`, `posts_per_page`, `videos_per_page`, `musicas_per_page`). Idempotente — verifica existência antes de inserir. Falha de um item não é engolida: as chaves que derem certo ficam populadas e, ao fim, um único erro é lançado com a contagem e a lista das que falharam. |

**Contrato comum aos 4 seeds do orquestrador (`seed-posts`, `seed-musicas`, `seed-videos`, `seed-settings`):** exportam a função de seed como `default`, não se auto-invocam no topo do módulo, não chamam `process.exit` e não fecham o pool — quem executa é o `seed-all.js`, dono do ciclo de vida. O uso como CLI (`node scripts/seed-X.js`) continua funcionando por uma guarda `process.argv[1]`, e só nesse caminho o pool é fechado. Antes de 09/10/2026 nenhum deles exportava função: o `seed-all.js` logava "concluído" sem aguardar nada e o `process.exit(0)` final abortava os `INSERT` em voo — foi o que reprovou o `cache-performance-test` na CI com a tabela `settings` vazia.

**Padrão CLI/testabilidade dos 4 scripts destravados para teste (12/10/2026 — `clear-db.js`, `clear-musicas.js`, `reset-password.js` e `seed-all.js`):** em todos, o corpo da execução principal mora em `main()` **exportada**, atrás da guarda `if (process.argv[1] && process.argv[1].endsWith('<arquivo>.js')) { main(); }` **sem `await`**. O `await` ficou de fora porque o Babel do Jest compila esses scripts como CommonJS e top-level `await` ali é `SyntaxError`; o `main()` é exportado (a invocação assíncrona anterior da guarda não devolvia a promise) para o teste fazer `await main()` determinístico, sem poll de microtasks. Nenhum comportamento de CLI foi alterado — detalhes e contagens em cada linha da tabela de "Limpeza e Segurança".

---

## 🔍 Diagnósticos (`scripts/diagnostics/`)

| Arquivo | Funcionalidade |
|---------|----------------|
| `check-musicas-schema.js` | Verifica o valor default de `created_at` na tabela `musicas` via `information_schema`. |
| `check-videos-schema.js` | Idêntico ao anterior, porém para `videos`. |
| `count-posts.js` | Conta total de posts. Alerta se passar de `POST_ALERT_THRESHOLD` (10), indicando possível paginação. |
| `diagnose-hero.js` | Diagnostica a imagem principal (hero): consulta chaves `hero_image`, `header_image`, `site_logo`, `logo` e qualquer chave contendo `image` na tabela `settings`, verifica se o arquivo físico existe e exibe tamanho. Procura em **os dois** diretórios de upload, na mesma ordem da aplicação: o ativo (`UPLOADS_DIR` ou `<raiz>/uploads`) e o legado `public/uploads`. Carrega o `.env` da raiz via `dotenv.config({ path: path.resolve(__dirname, '../../.env') })`. **Correções de caminho (08/10/2026):** os dois caminhos tinham um `..` a menos e **não funcionavam** — `../public/uploads` resolvia para `scripts/public/uploads` e `../.env` para `scripts/.env`, **ambos inexistentes**; o segundo bug deixava o `UPLOADS_DIR` do `.env` da raiz invisível para o diagnóstico (ver o item U de `docs/PENDENCIAS_scripts_testes.md`). |
| `list-last-posts.js` | Lista os 5 posts mais recentes (id, title, slug, published, created_at) ordenados por `created_at DESC`. |
| `lint-workflows.sh` | Lint dos arquivos do GitHub Actions com **actionlint** 1.7.12. Resolve o binário por `ACTIONLINT_BIN`, PATH ou cache em `node_modules/.cache/actionlint-<versão>`, baixando a release oficial com SHA-256 conferido quando necessário. Sem argumentos, o actionlint descobre sozinho `.github/workflows/` e `.github/actions/**/action.y{a,}ml`; o script não acrescenta caminho nenhum — termina em `exec "$bin" "$@"` e repassa intactos os argumentos recebidos (arquivos fora desses diretórios só entram se forem passados na chamada). Executado por `npm run lint:workflows`. |
| `lsp-reusable-workflow.js` | Sobe o language server empacotado da extensão `github.vscode-github-actions` por stdio e valida um workflow que chama outro por caminho local, imprimindo quais arquivos o server pediu para ler e os diagnósticos recebidos. `--no-repos` reproduz o falso positivo `Unable to find reusable workflow`. Requer o VS Code com a extensão instalada; comando: `npm run diag:lsp`. |
| `repro-reusable-workflow.js` | Valida o workflow com o mesmo motor do language server (`@actions/languageservice`) em 4 cenários de contexto de repositório. O cenário com `workspaceUri` é asserção: reprova o comando quando o arquivo tem diagnóstico real (schema, expressão, input inexistente). Executado como `npm run diag:reusable-workflow`, que empacota com esbuild antes de rodar — o `@actions/workflow-parser` importa JSON sem `with { type: 'json' }` e o Node 22+ recusa o módulo. |
| `check-github-actions.js` | Auditoria dos últimos 7 dias do GitHub Actions (`npm run diag:actions` / `diag:actions:snapshot`) com paginação na API, timeout HTTP de `10 s`, suporte a snapshot offline auditável (`logs/github-actions-snapshot.json` via `--write-snapshot` e `--from-snapshot`), filtro de janela estrita (`--window=snapshot|now` e `--since <ISO>`) com aviso quando o snapshot está defasado frente ao instante atual, contingência local com leitura `[log-meta]`, alerta de `git_sha` defasado vs `HEAD`, contador informativo não bloqueante para blocos `console.log` (`ℹ️ Logs informativos`), síntese numérica `⏱️ Cadência`, seção `ℹ️ Observações de cadência` para atraso moderado estabilizado (`6h–12h`, `notices`) e alertas automáticos do cron k6 (`evaluateScheduledWorkflowCadence` com wrap pós-meia-noite UTC, `missedScheduleSlots`, escalada progressiva e `total === 0` quando `load-tests.yml` existe), alerta de rotação para `logs/diag-actions-cron.log`, impressão local também no modo online e exibição opt-in de falhas históricas superadas (`--include-resolved`, preservando padrão limpo via `partitionFailedRuns`). |
| `check-jest-console-noise.js` | Gate bloqueante anti-ruído (`npm run test:check-console-noise` local e step `Verify Zero Jest Console Noise` no CI `.github/workflows/test-coverage.yml`): normaliza ANSI via `stripVTControlCharacters`, valida existência/conteúdo não vazio de `logs/tests-output.log` ou `coverage-output.txt` e sai com código `1` se detectar `console.error`, `console.warn`, avisos `act(...)` ou `Not implemented: navigation` fora de títulos de spec, imprimindo amostras de contexto (`extractConsoleNoiseSamples`). |
| `check-db-suites-ran.js` | Guard bloqueante contra skips no CI (`test-db-coverage.yml` e `test-coverage.yml`): exporta `analyzeJestSuitesOutput` (alias `analyzeDbSuitesOutput`) e suporta o modo DB padrão (`coverage-db-output.txt`) e `--mode=jsdom` (`coverage-output.txt`, step `Verify Zero Skipped Tests` em `.github/workflows/test-coverage.yml`), falhando com exit code `1` se a saída estiver vazia/ausente, sem linhas finais `Test Suites:`/`Tests:`, se houver falha ou qualquer skip total ou parcial no CI (`5.13` e `5.18`). |
| `summarize-npm-audit.js` | Publica no `$GITHUB_STEP_SUMMARY` tabela consolidada por severidade do relatório `npm audit --json --audit-level=high` (`critical`, `high`, `moderate`, `low` e total) e emite `::warning::` quando `critical + high > 0`, preservando `continue-on-error: true` no job `lint` (`5.17`). |
| `github-actions-helper.js` | Módulo puro de apoio ao diagnóstico de CI e logs: `DEFAULT_K6_SCHEDULE_CRON`, `parseDailyCronUtc`, `buildRunsApiPath`, `parseDiagnosticsCliArgs` (`includeResolved`, `windowMode`, `sinceIso`), `filterSnapshotRunsByWindow`, `fetchRecentWorkflowRuns`, `summarizeWorkflowRuns`, `partitionFailedRuns` (retém apenas workflows cujo último run concluído falhou, sem mascaramento por runs em execução), `extractErrorLinesFromJobLog` (com padrões e contexto pré-exit-code para Knip, ESLint, Next.js build e `actionlint`), `summarizeRunsByWorkflow`, `buildActionsSnapshot` (`failedRunDetails`, `resolvedFailedRunDetails` e `scheduleCadence`), `evaluateActionsSnapshot`, `evaluateScheduledWorkflowCadence` (`medianDelayHours`, `maxScheduleGapHours`, `missedScheduleSlots`, `consecutiveDelayIncreases`, `delayDriftHours`, `escalationDetected`, `scheduleSeries`, `moderateDelayHours = 6` / `notices` e wrap meia-noite UTC), `evaluateLocalLogFreshness`, `summarizeCronLogHealth`, `formatLogMetaStart`/`End`, `parseLogMeta`, `summarizeJestLog` (incluindo contador informativo não bloqueante `consoleLogs`) e `summarizeEslintLog`. |
| `run-with-log.js` | Wrapper CLI para os scripts `*:log` (`lint:log`, `test:log`, `test:coverage:log`, `test:load:all:log`), gravando cabeçalho e rodapé `[log-meta]` (timestamp ISO-8601, commit SHA, comando, duração e exit code) enquanto espelha `stdout`/`stderr`. |
| `lint-chars.js` | Verificador estático (`npm run lint:chars`) que detecta caracteres inesperados fora das faixas latinas/técnicas/emoji permitidas em arquivos de texto e documentação (ignora `.audit-worktree` na varredura, mantendo validação explícita por argumento CLI). |
| `check-model-catalog.js` | Preflight `npm run models:check` (`--standalone` ou `--service`) e `npm run models:check:snapshot` (`--write-snapshot`, `--compare-snapshot`, `--from-snapshot`, `--list-catalog`, `--json`, `--max-age-days`) que cruza agentes compilados, reserva do preset, `opencode.jsonc` (`model`/`small_model`) e concentração em múltiplos slots contra `opencode models` ou `logs/model-catalog-snapshot.json`, preservando `EXIT=2` (`NÃO VERIFICADO`) sem gravar snapshot em `ENOENT` (ADR-0008). |
| `model-catalog.js` | Núcleo puro do preflight e monitoramento de catálogo (`parseCatalog`, `parseJsonc`, `presetModels`, `expectedAgents` com `extends`/`disabled_agents`, `missingModels`, `formatCatalogReadError`, `parseCliArgs`, `diffCatalog`, `detectSharedModels`, `checkOpencodeSessionParity`, `buildModelCatalogSnapshot`, `evaluateSnapshotFreshness`). |

---

## 🛠️ Manutenção (`scripts/maintenance/`)

| Arquivo | Funcionalidade |
|---------|----------------|
| `backup-posts.js` | Gera backup JSON da tabela `posts` em `data/backups/posts-backup-<timestamp>.json`. |
| `restore-posts.js` | Restaura posts do backup JSON mais recente via UPSERT (`ON CONFLICT (id) DO UPDATE`). Busca automaticamente o arquivo mais recente. |
| `clean-k6-videos.js` | Remove vídeos de teste k6 (títulos com padrões `K6%`, `Test Video%`, `Load Test%`, `Performance Test%`, `Video de Teste%`), exibindo os removidos (`showDeleted: true`). Usa `cleanTableByPattern()`. |
| `fix-hero-key.js` | Corrige chaves de imagem do hero: copia valor de `site_image` para `hero_image` e `header_image` via UPSERT. |
| `video-thumbnails.js` | **Script unificado de thumbnails (178 linhas).** Verifica/adiciona coluna `thumbnail` em `videos` e popula com URL `img.youtube.com/vi/<id>/maxresdefault.jpg` (extrai ID via regex de diversos formatos de URL). Flags: `--schema-only`, `--force`, `--batch-size=N` (default 50), `--dry-run`, `--help`. |
| `verify-mp-webhook.js` | Gera, assina (via `buildMercadoPagoWebhookManifest` compartilhado com `lib/payment/mercadopago.js`, omitindo segmentos vazios e com `data.id` em minúsculas), valida e dispara opcionalmente (`--send`) eventos `order.processed` da Orders API (padrão: Pedido #22), carregando `.env.local`/`.env` via `loadWebhookEnv` sem expor segredos (`ADR-0066`). |
| `start-webhook-tunnel.sh` | Roteiro e automação de túnel HTTPS reverso (`cloudflared`, `ngrok` ou `--provider ssh` via `localhost.run`) e validação local (`--check`, `--verify`) para homologação de webhooks da Orders API do Mercado Pago; orienta o uso opt-in de `ALLOWED_DEV_ORIGINS` em `.env.local` com reinício do `npm run dev` para abrir `/checkout/<id>` pelo túnel HTTPS no navegador (habilitando `MercadoPago.js V2` sob HTTPS). |
| `expire-abandoned-orders.js` | CLI/cron (`npm run orders:expire`) para expirar pedidos `awaiting_payment` abandonados via `expireAbandonedOrders()`, com flags `--dry-run`, `--pix-hours`, `--ticket-hours`, `--limit`, `--no-reconcile` e `--json`, reconciliação prévia anti-falso-cancelamento contra o Mercado Pago (preserva `in_process`/`authorized` e status terminais), varredura por cursor e invalidação seletiva de cache; sai com código `1` em qualquer falha parcial (`ADR-0045`, `ADR-0051`). Desde 12/12/2026 a execução vive em `lib/maintenance/expire-orders.js` (`runExpireAbandonedOrders`, compartilhado com o agendador automático — `ADR-0062`) e o script só faz o parse dos argumentos e a reexportação. |
| `check-mp-production-readiness.js` | Preflight automatizado (`npm run mp:preflight`, com `--webhook-url=...`, `--confirm-live-credentials`, `--strict` e `--json`) para virada em produção HTTPS (`live_mode: true`): valida chaves `APP_USR-` (emite `warn` em `mp_credential_environment` se sem `--confirm-live-credentials` ou `MP_LIVE_MODE_CONFIRMED=true` — pois Orders API também usa `APP_USR-` em sandbox — e bloqueia no `--strict`), paridade `MP_ENABLE_DEBIT_CARD`/`NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD`, URL HTTPS definitiva, `TRUST_PROXY`, Redis, `JWT_SECRET`/`DATABASE_URL`, `ALLOWED_ORIGINS`/`SITE_URL` e autoteste HMAC-SHA256 v2; checklist #1 orienta app `Checkout API` e tópicos `order e topic_chargebacks_wh` (`ADR-0045`, `ADR-0051`, `ADR-0064`, `ADR-0066`, `ADR-0069`). |
| `weekly-audit-branch.js` | Gerenciador CLI fail-closed (`npm run audit:worktree` e `npm run audit:status`) para isolamento das `6` auditorias semanais agendadas do Antigravity (`agente`, `retorno`, `mercadopago`, `google`, `design`, `api`) em worktrees `.audit-worktree/<chave>` ligados à branch local `audit/semanal-AAAA-MM-DD` (sem `git push`, `main` intocada): `prepare`, `commit` (valida escopo de arquivo único e `lint-chars.js`), `abort` (exige `--force` se houver edições) e `status` (`ADR-0071`). |

---

## 🧪 Testes Manuais (`scripts/tests/`)

| Arquivo | Funcionalidade |
|---------|----------------|
| `manual-rate-limit.js` | Testa manualmente o rate limit do login: faz 7 tentativas HTTP para `/api/auth/login` e verifica se a 6ª é bloqueada (HTTP 429). |

> **Removido em 12/10/2026** (`git rm`): `manual-api-test.js` apontava para `/api/v1`, versão que não existe no projeto (não há `pages/api/v1/`), então falhava no primeiro teste sem nunca alcançar o login. Além disso importava `axios`, que não é dependência declarada (existia apenas por hoisting de `wait-on`) e acessava o token no body sem `?response=body`, que é o contrato real de `pages/api/auth/login.js`. A cobertura equivalente está em `tests/integration/api/{status,login,auth/check,settings}`.

---

## 🧪 Bench do Orchestrator (`scripts/bench/`)

Instrumentação de medição de modelo, não manutenção. Existe porque **nenhuma outra
bateria do projeto mede o papel do `orchestrator`**: ele é o agente primário da sessão,
não existe como subagente, e a tool `subagent` não o alcança — as baterias de 15/10 e
16/10/2026 o exercitaram por proxy. O `docs/adr/0008` §"Ordem do orchestrator" registra
isso como a evidência que faltava para trocar o primário.

| Arquivo | Funcionalidade |
|---------|----------------|
| `bench/orchestrator/rodar.js` | Executa a mesma tarefa em um ou mais modelos via `opencode run --model ... --format json --auto`, e grava `resultados/<modelo>-<n>.ndjson` (em **streaming**, para que execução morta ou interrompida por timeout deixe evidência) e `<modelo>-<n>.meta.json` (sessionID, código de saída, duração, stderr). Confere cada id contra `opencode models` antes de rodar: id fora do catálogo falha em silêncio no spawn e pareceria falha do modelo. Opções: `-m/--modelo`, `-n/--repeticoes` (padrão 1; use 3 para mediana), `--timeout-min`, `--sobrescrever`, `--dry-run`. |
| `bench/orchestrator/conferir.js` | Camada A da rubrica, sem juízo: houve delegação (evento estruturado da tool `subagent`), cada citação `arquivo:linha` existe de verdade, e a execução foi contaminada por leitura do gabarito ou da página da resposta na memória. Marca também quem **acessou a memória** (consulta ou escrita), confundidor da Camada C. Gera `resultados/conferencia.md`. **Não** julga o conteúdo — isso é humano, contra o gabarito. |
| `bench/orchestrator/conferencia.js` | Funções puras da Camada A sem I/O nem `import.meta` (turno, rótulos, veredito de citação, `extrairTools` e `analiseMemoria`) — é o que a suíte Jest executa. |
| `bench/orchestrator/tarefa.md` | O prompt enviado ao modelo. Não editar durante uma série: muda a tarefa, invalida a comparação. |
| `bench/orchestrator/gabarito.md` | Resposta conferida em `arquivo:linha`, linha a linha, com os erros típicos anotados. **Proibido ao modelo**: a tarefa e o runner pedem para não ler `scripts/bench/`, e o `conferir.js` marca a execução como contaminada. |
| `bench/orchestrator/rubrica.md` | Como pontuar: Camada A (automática), Camada B (acerto contra o gabarito) e Camada C (orquestração — quem conduz, não quem acerta). Registra também o que o bench **não** mede. |
| `bench/orchestrator/LEIA-ME.md` | Porta de entrada: como rodar, o que cada arquivo é, e a fraqueza conhecida (contaminação). |
| `bench/orchestrator/pontuar.js` | Pontuação da Camada B do bench do orchestrator contra `gabarito.md` (`fatosOrchestrator`), com `--saida <dir>`, `--turno <1\|2>`, descarte de falhas/vazias e resumo estatístico (`mediana`, `min..max`, amplitude). |
| `bench/orchestrator/pontuacao.js` | Funções puras da Camada B e agregação estatística do bench do `orchestrator` (`extrairTexto`, `normalizarCitacoes`, `construirItens`, `avaliarExecucao`, `mediana`, `resumirPorModelo`, `parsePontuarArgs`), sem I/O nem `import.meta`. |

### Módulos compartilhados (`scripts/bench/`) e bench de papéis (`scripts/bench/papeis/`)

| Arquivo | Funcionalidade |
|---------|----------------|
| `bench/arvore.js` | Higiene da árvore de trabalho do bench (`exigirArvoreLimpa`, `restaurarArvore` via `git status -z`/`git checkout HEAD --`, trava `.execucao-pendente.json`), preservando `scripts/bench/` e falhando fechado se houver alterações fora dele. |
| `bench/citacoes.js` | Resolvedor compartilhado de citações `arquivo:linha` (usado por `ground-truth.js`, `orchestrator/conferir.js` e `papeis/conferir.js`), sem `import.meta` para compatibilidade Jest/CJS. |
| `bench/copia.js` | Lista única de arquivos e diretórios excluídos da cópia limpa de medição (`DIRETORIOS_FORA` inclui `.audit-worktree`, `.git`, `.next`, `coverage`, `coverage-db` e `resultados/`; `ARQUIVOS_FORA_COMUNS` inclui `docs/PLANO_ACAO_BENCH_NEXT_16.5.md`, `docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md`, `docs/PLANO_ACAO_PENDENCIAS_{LATENTES,REMANESCENTES,RESTANTES}_UI.md`, `docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md`, `docs/adr/0022-enable-frontend-checklist-remote-mcp.md`, `docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md`, `docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md`, `docs/melhoria_design.md`, gabaritos, `ground-truth.js`, `bench/orchestrator/{pontuar,pontuacao}.js` e `tests/unit/scripts/bench-pontuar.test.js`; `DOCS_DE_SUPERFICIE` inclui `docs/PROJECT_raiz.md` além dos demais `PROJECT_*` de código) e verificação do certificado `.instrumento-verificado.json`. |
| `bench/ground-truth.js` | Verdade derivada do disco em runtime (contagens, âncoras e cobertura dos instrumentos `gabarito-*.md`/`rubrica.md`), exercitada pelo canário `tests/unit/scripts/bench-ground-truth.test.js`. |
| `bench/memoria.js` | Detecção compartilhada de chamada real de memória (`ehChamadaMemoria`, `ehReadPage`, regexes de Code Mode/CLI) usada por `orchestrator/conferencia.js` e `papeis/contaminacao.js`; módulo puro sem I/O/`import.meta` (limitação: alias/desestruturação não detectados). |
| `bench/preparar-copia.js` | Prepara a cópia limpa de medição fora do repo (`/var/tmp`), valida preflight, grava marcador `default/bench` e aplica bloqueio duplo na cópia (desliga MCP `ai-memory` e injeta `"ai-memory": "deny"` + `"ai-memory *": "deny"` no fim de `permission.bash`). |
| `bench/runner-comum.js` | Utilitários de execução compartilhados pelos runners (streaming, timeout, `sessionID`, `parseJsoncBench` autocontido e guarda dupla `exigirIsolamentoDeBench` exigindo marcador `default/bench`, MCP desligado e denies CLI após `"*"`). |
| `bench/papeis/rodar.js` | Runner de medição individual por papel (`designer`, `explorer`, `fixer`, `oracle`) com trava e restauração via `arvore.js`. |
| `bench/papeis/conferir.js` | Camada A automática das execuções de papel (`designer`, `explorer`, `oracle`): lê `.ndjson`/`.meta.json` e gera `conferencia.md` sem alterar o repositório. |
| `bench/papeis/conferir-fixer.js` | Verifica execuções do `fixer` (planta regressão S1, reaplica edições e roda Jest); desde `15/12/2026` exige árvore limpa fail-closed (`exigirArvoreLimpa` no início de `main()`, mesmo com `--saida` externo) e restaura ao baseline via `restaurarArvore` em `try/finally`. |
| `bench/papeis/contaminacao.js` | Detector de contaminação para execuções de papel (qualquer chamada real de memória — tool `memory_*`, Code Mode ou CLI `ai-memory`, inclusive `--help/--version` —, leitura direta ou saída de busca com resposta do gabarito em `arquivo:linha:`). |
| `bench/papeis/regressao-s1.js` | Preflight (`verificarRegressao`) e plantio/avaliação estrutural da regressão S1 em `pages/api/status.js` (`aplicarRegressao`) para medir o `fixer`. |

**Comandos:**

```bash
npm run bench:orch:rodar -- --dry-run                # confere sem gastar cota
npm run bench:orch:rodar -- --repeticoes 1           # 1 execução por modelo
npm run bench:orch:conferir                          # Camada A
```

Executa-se por `npm run`, nunca por chamada direta: `rodar.js` usa `import.meta.dirname`
para achar a raiz do repositório e o `package.json` precisa estar como `"type": "module"`.

**Sem `OPENCODE_API_KEY`.** A execução passa pelo host do OpenCode, que já tem credencial
guardada. O bench de 16/10/2026 exigia chave porque chamava a API do Zen de fora — caminho
que o free tier recusa (*"can only be used from within OpenCode"*).

**Os artefatos de execução não são versionados.** `resultados/` está no `.gitignore`
(exceção para o `.gitkeep`): são transcripts crus de sessão, pesados e específicos de cada
máquina e momento.

---

## 🤖 Testes E2E — Cypress (`scripts/`)

| Arquivo | Funcionalidade |
|---------|----------------|
| `cypress/chrome-for-testing.js` | **Versão, alvo de plataforma e resolução do navegador dos testes E2E.** Pin do Chrome for Testing (`CHROME_FOR_TESTING_VERSION`), mapeamento `plataforma-arquitetura` → identificador publicado (`linux64`, `mac-arm64`, `win64`…) e caminho do executável dentro do zip, URL do bucket oficial `chrome-for-testing-public` e `resolveChromeForTesting()` (caminho absoluto no cache local ou `null`). Consumido por `cypress.config.js` (`defaultBrowser`) e pelo instalador; testado em `tests/unit/scripts/chrome-for-testing.test.js`. Cache em `.cache/chrome-for-testing/<versão>/` (fora do Git). |
| `cypress/install-chrome-for-testing.js` | **Instalador idempotente do Chrome for Testing (`npm run cypress:install-browser`).** Baixa o zip oficial em streaming, extrai com `unzip` (Linux/macOS) ou `tar` (Windows) numa pasta temporária, valida o próprio executável com `--version` (a versão precisa bater com a pinada) e só então promove para `.cache/chrome-for-testing/<versão>/`; `--force` reinstala. Falha com mensagem clara em plataforma sem build publicado ou ferramenta de extração ausente. Executado também pelo step `Install Chrome for Testing` do `.github/workflows/e2e.yml`. Ver `docs/PROJECT_cypress.md` (seção "Navegador padrão — Chrome for Testing"). |
| `warm-routes.js` | **Pré-aquecimento de rotas (334 linhas).** Força compilação das rotas dinâmicas `/blog/[slug]` do Next.js/Turbopack (contorna bug "PageNotFoundError/ENOENT", que só ocorre em `next dev` — rotas dinâmicas compiladas preguiçosamente; em `next build` tudo é compilado antes). 6 fases: páginas estáticas (`/`, `/blog`, `/admin`), rotas de dados SSR (`/_next/data/<BUILD_ID>/blog/<slug>.json`, com o build ID lido de `.next/BUILD_ID` e fallback `development` — caso do `next dev`, que não grava `BUILD_ID`; em build de produção o path `development` não existe e respondia `{}` com HTTP 404), HTML completas, verificação final dos slugs de teste e dos posts publicados do seed e, no modo `--api`, rotas de API públicas: `/api/settings`, `/api/placeholder-image`, `/api/dicas?page=1&limit=6`, `/api/posts`, `/api/videos`, `/api/musicas`, `/api/products?public=true`, `/api/status`. No modo `--api` aguarda o servidor subir (`waitForServer`, via `/api/status?mode=health`, timeout 2 min). Flags: `--slugs=`, `--base-url=`, `--retries=`, `--api`. Executado automaticamente pelo hook `precypress:run` antes de `npm run cypress:run` (hook que **não** roda no E2E isolado, pois `scripts/e2e-isolated.js` chama `npx cypress run` direto). Os slugs de seed são **derivados de `scripts/seed-posts-data.js`** (fonte única compartilhada com o seed), então post novo, renomeado ou despublicado entra/sai do warm-up sozinho; os slugs de teste continuam fixos por contrato dos specs, e a fase 5 classifica o 404 — só `post-inexistente` é esperado, qualquer outro slug ausente reprova o script (ver `scripts/warm-routes-policy.js`). |
| `e2e-isolated.js` | **Orquestrador do E2E isolado (758 linhas).** Executa o Cypress contra dados reais em um Postgres descartável (Testcontainers `postgres:15`, sem `.withReuse(true)`), tudo em `try/finally`: sobe o container → `migrate.js` apontado para o container → semeia 4 posts publicados (`mulher-virtuosa` com imagem fixture em `public/` + 3 sem imagem, mínimo para o link "ver mais" da home com `limit={3}`), o usuário `admin` idempotente (`seedAdminUser` via `bcryptjs`) e 2 produtos fixture (`seedProducts`: 1 `external` e 1 `internal` para os specs reais `admin_public_sync.cy.js` e `customer_products_real.cy.js`) → reaproveita `.next/BUILD_ID` ou roda `next build` → `next start -p 3000` → espera HTTP 200 → `npx cypress run` propagando o exit code → derruba filhos, para o container e limpa `cypress/videos/` e `cypress/screenshots/` **apenas em execução local** — na CI (`isCI()`) a limpeza é pulada para preservar os artefatos do upload do `e2e.yml`. Exporta constantes/seeders atrás de guarda `isDirectRun` (`process.cwd()` compatível com Jest, testado em `tests/unit/scripts/e2e-isolated.test.js`). `DATABASE_URL` sempre sobrescrito com a URL do container. Executado por `npm run test:e2e:isolated` e pelo workflow `.github/workflows/e2e.yml`. Ver `docs/PROJECT_cypress.md` (seção "Execução Isolada"). |

---

## 🚀 Testes de Carga e Performance (`scripts/` raiz)

| Arquivo | Funcionalidade |
|---------|----------------|
| `check-server.js` | Verifica se o servidor está respondendo em `http://localhost:PORT` (timeout 2s via `utils/constants.js`). Exit 0 se OK, 1 se falhar. |
| `generate-load-report.js` | Orquestra 6 testes k6 (authenticated-flow, create-post, videos-load, videos-crud, musicas-crud, musicas-load) e gera relatório HTML em `reports/load-report-<timestamp>.html`. Exige `ADMIN_PASSWORD`. Usa `--summary-export` do k6 para capturar métricas. |
| `run-all-load-tests-sequentially.js` | **Orquestrador completo.** Executa **31 scripts k6** em 4 categorias (Performance: 16, Functional: 9, Security: 5 — com `mercadopago-security-test.js` adicionado em 26/11/2026 via ADR-0044 —, Stress: 1) — o `stress-test-combined` saiu da Performance em 14/10/2026 e roda **por último**, como o último script da bateria (antes **#30 dos 30**, agora **#31 dos 31**), numa categoria própria `🔥 Stress Tests`: ele gera ~24.500 mutações na tabela de vídeos e, no meio da bateria (era #17), deixava os scripts seguintes medindo um possivelmente degradado banco; o preço aceito é ele rodar sobre banco já sujo pelos demais scripts (experimento encerrado em 21/10/2026 — fonte primária: `docs/PROJECT_load-tests.md`, seção do orquestrador; pendência: `docs/PENDENCIAS_scripts_testes.md`, item AB), verifica servidor via HTTP, verifica disponibilidade do k6 (fail-fast com mensagem orientativa), executa seed de posts antes dos testes de performance (garante dados para paginação), executa cleanups pós-categoria (`clean-load-test-posts.js` e `clear-test-auth-locks.js` — só após Performance e Security; Stress é a última categoria e o próprio script apaga o que cria), salva resultados em `reports/k6-summaries/orchestrator-results.json`. Continua após falhas; exit != 0 se houver falha. **Captura de saída com tee** (`runWithCapture()`, `stdio: ['inherit', 'pipe', 'pipe']`): ecoa cada script ao vivo para o terminal (o log do CI não perde nada) enquanto guarda buffer limitado a 5 MB por script, com timeout de 10 min por script (idêntico ao anterior). **Só no caminho de falha**, passa a saída por `extractFailureDetails()` (`scripts/lib/k6-output-parser.js`, em `try/catch`) e imprime a seção `❌ DETALHES DOS ERROS` ao final do relatório — depois do banner de totais e apenas se houver script reprovado — com exit code, checks reprovados, thresholds violados e erros de console; os mesmos detalhes vão para o campo `details` de cada script falho no `orchestrator-results.json` (scripts aprovados continuam `{name, status:'pass'}`, sem `details`). A extração nunca decide pass/fail: semântica, `overallExitCode` e contagens por categoria são os mesmos de antes. |
| `run-load-tests.sh` | Wrapper bash: verifica servidor via curl e executa o orquestrador Node. |
| `clean-k6-reports.js` | Remove relatórios k6 antigos (> 7 dias — `K6_RETENTION_DAYS`) em `reports/k6-summaries/`. Exporta `cleanOldReports()`. |
| `summarize-k6-reports.js` | Digest Markdown da bateria k6 em `$GITHUB_STEP_SUMMARY` (chamado em `load-tests.yml` sob `always()` antes do upload): totaliza pass/fail, lista falhas do orquestrador, inventaria thresholds (incluindo `http_req_failed` e fallback para formato legado de 09/2026) e emite telemetria de gatilho/atraso (`buildScheduleMeta`, com prioridade `GITHUB_RUN_CREATED_AT` > `results.startTime` > `fallback_now`, derivação via `GITHUB_EVENT_SCHEDULE`/`DEFAULT_K6_SCHEDULE_CRON` e emissão resiliente mesmo em falhas precoces sem relatórios). Desde 12/12/2026 o `extra-steps` copia o digest para `reports/k6-summaries/summary.md` (consultável no artifact `k6-load-test-reports` via `gh run download`), porque o step summary não é exposto pela API. |

---

## 🧹 Limpeza e Segurança (`scripts/` raiz)

| Arquivo | Funcionalidade |
|---------|----------------|
| `check-env.js` | Valida variáveis obrigatórias (`DATABASE_URL`, `JWT_SECRET`), checa conectividade com o PostgreSQL via `healthCheck()`, exporta `checkEnv(env)`, `validateGoogleEnv(env)` (paridade sem vazamento entre `GOOGLE_CLIENT_ID` e `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, fallback real quando só `NEXT_PUBLIC_GOOGLE_CLIENT_ID` está definida, validação do sufixo `.apps.googleusercontent.com`, aviso de `SITE_URL` sem `https://` com Google ativo em produção e alerta para `ALLOW_GOOGLE_DEV_BYPASS=true` em `production` — ADR-0063), `validateMercadoPagoEnv(env)` (paridade Mercado Pago/sandbox/`debit_card`) e `validateSecurityEnv(env)` (alerta quando `DISABLE_RATE_LIMIT=true` permanece definido com `NODE_ENV=production`), com execução CLI protegida por `isDirectExecution` e `@next/env` (`loadEnvConfig`). |
| `check-db-status.js` | Verifica conexão com o banco (versão PostgreSQL via `SELECT version()`) e conta registros nas tabelas `posts`, `videos`, `musicas`, `users`. Usa `lib/infra/db.js` via import dinâmico. |
| `check-sql-injection.js` | **Scanner de segurança (496 linhas).** Varre arquivos `.js` do projeto em busca de interpolação direta de variáveis em queries SQL sem prepared statements. 4 regras de detecção: `pool.query()` com template literal + interpolação, `query()` com template literal sem array de params, detecção indireta via variáveis construídas com template literal, e `pool.query(variavel)` com interpolação. Falsos positivos controlados (constantes, `validateIdentifier`, etc.). `--all` e `--path=` para escopo. |
| `clean-orphaned-images.js` | **Varre imagens órfãs nos dois diretórios de upload — o ativo (`UPLOADS_DIR` ou `<cwd>/uploads`) e o legado `public/uploads/` — não só fixtures de teste.** Os prefixos `post-image-*` e `hero-image-*` são os mesmos que `pages/api/upload-image.js:98` gera em produção. Consulta 6 colunas de referência: `posts.image_url`, `settings.value`, `products.image_url`, `videos.thumbnail`, `images.path`, `images.filename`. Quatro salvaguardas: (1) **fail-closed** — qualquer erro de banco que não seja coluna/tabela inexistente aborta antes de tocar em arquivo; (2) **modo relatório por padrão**, sem escrita em disco — usar `npm run clean:images -- --delete` para executar; (3) **idade mínima de 24h** por `mtime` (fecha a janela entre upload e o save do post); (4) **lixeira** — move para `data/uploads-trash/` via `renameSync`, nunca `unlink`; restaurar movendo cada arquivo de volta para o **diretório de origem** dele (o resumo final imprime `arquivo ← origem`). **Varredura dupla (08/10/2026):** os diretórios inexistentes são ignorados, o caminho repetido (`UPLOADS_DIR` apontando para o legado) é considerado **uma única vez** (dedup por índice) e um mesmo `filename` existente nos dois diretórios também conta uma vez — a lixeira é plana e o segundo `rename` sobrescreveria o primeiro. Usa pool criado sob demanda com dotenv. |
| `clean-load-test-posts.js` | Remove posts de teste (`post-carga-%`, `k6-%`) via `cleanTableByPattern()`. |
| `clean-test-db.js` | Remove bancos SQLite locais de teste (`data/test.db`, `data/caminhar-test.db`). |
| `clear-cache.js` | Limpa cache Redis (Upstash) via `flushdb`. Se não configurado, avisa para reiniciar servidor. |
| `clear-db.js` | Esvazia todas as tabelas (`TRUNCATE posts, videos, musicas, images, settings, users RESTART IDENTITY CASCADE`) e limpa **os dois** diretórios de upload — o ativo (`UPLOADS_DIR` ou `<cwd>/uploads`) e o legado `public/uploads`, com dedup por índice (o mesmo caminho conta uma vez) — preservando `.gitkeep` e ignorando diretórios inexistentes. Requer confirmação interativa. Usa `db/connection.js`. **Importável e testado:** `askConfirmation`, `clearDatabase` e `clearUploadsDir` são **exportadas** e a execução principal mora em `main()` exportada, atrás da guarda `if (process.argv[1] && process.argv[1].endsWith('clear-db.js')) { main(); }` **sem `await`** (12/10/2026, mesmo padrão de `clear-musicas.js`, `reset-password.js` e `seed-all.js`). Top-level `await` ali seria `SyntaxError` porque o Babel do Jest compila o script como CommonJS — daí a guarda sem `await`; e `main()` é exportada (a invocação assíncrona anterior da guarda não devolvia a promise) para o teste fazer `await main()` determinístico, sem poll de microtasks. Foi o Babel/CommonJS que, historicamente, impediu importar o arquivo em teste. Importar o módulo não dispara prompt nem banco — `tests/unit/scripts/clear-db.test.js` faz import estático, mocka `scripts/db/connection.js` (o módulo que o script importa) e `readline`, e tem **16 testes** (6 de `clearUploadsDir`, com fs real e temp dirs). |
| `clear-musicas.js` | Remove todos os registros de `musicas` (`DELETE FROM musicas`) via `db/connection.js`. Requer confirmação interativa. **Importável e testado (12/10/2026):** `askConfirmation` e `clearMusicRecords` são **exportadas**, a execução principal mora em `main()` exportada atrás da guarda `process.argv[1].endsWith('clear-musicas.js')` **sem `await`** (mesmo padrão de `clear-db.js`), e `tests/unit/scripts/clear-musicas.test.js` passou a importar o script com mock de `scripts/db/connection.js` e `readline` — **11 testes** (a suíte antiga mockava `lib/infra/db.js`, módulo que o script não importa). |
| `clear-test-auth-locks.js` | Remove chaves Redis de bloqueio de rate limit dos IPs de teste (`203.0.113.1`, `127.0.0.1`, `::1`), caches `api:auth:login:*` e chaves `rate_limit:api:webhooks:mercadopago:*` e `rate_limit:api:public:checkout:*` (ADR-0044). Usa `lib/infra/redis.js` (`getRedisInstance`). |
| `reset-password.js` | Reseta/define senha de usuário (hash bcrypt via `lib/auth/auth.js`). Se o usuário não existir, cria um novo como admin. Uso: `node scripts/reset-password.js <usuario> <nova_senha>`. **Importável e testado (12/10/2026):** `resetPassword(targetUser = process.argv[2] \|\| 'admin', newPassword = process.argv[3])` é **exportada** com defaults idênticos ao comportamento anterior (testável sem `process.argv`), a execução principal mora em `main()` exportada atrás da guarda `process.argv[1].endsWith('reset-password.js')` **sem `await`** (mesmo padrão de `clear-db.js`), e `tests/unit/scripts/reset-password.test.js` passou a importar o script com mock de `scripts/db/connection.js` e `lib/auth/auth.js` — **7 testes**. |

---

## 🖥️ Outros (`scripts/` raiz)

| Arquivo | Funcionalidade |
|---------|----------------|
| `db-shell.js` | Abre terminal interativo `psql` usando `DATABASE_URL`. |
| `monitor-disk-space.js` | **Monitor de disco (281 linhas).** Verifica um ou mais mount points via `df` (spawn) com fallback `fs.promises.statfs`. Alerta se uso ≥ threshold (85%). Flags: `--json`, `--dry-run`, `--help`. Integrado ao `backup.js` (checkDiskBeforeBackup). |
| `validate-schema.js` | Valida se o schema do banco corresponde a `EXPECTED_SCHEMA` (**`19` tabelas de aplicação**, incluindo `orders` com `paid_at`/`cancelled_at`, `customers`, `customer_refresh_tokens`, `payment_webhook_events`, `products`, `posts`, `videos`, `musicas`, `dicas`, `users`, `roles`, `settings`, `images` e `activity_logs`). Verifica existência de tabelas e colunas via `information_schema`; sugere `npm run migrate, npm run db:init` em caso de divergência. Retorna `boolean`; exportado para o entry point CLI. Usa `db/connection.js`. |
| `cli/validate-schema.js` | Entry point CLI puro (5 linhas): importa `validateSchema()` e faz `process.exit(success ? 0 : 1)`. |

---

## 📊 Resumo por Categoria

| Categoria | Quantidade | Arquivos |
|-----------|:----------:|----------|
| Backup | 5 | `backup.js`, `create-backup.js`, `restore-backup.js`, `init-backup.js`, `view-backup-logs.js` |
| Migrações | 29 | `migrate.js` + `migrations/` (26 arquivos 000-026, exceto 010) + `seed-migrations-table.js` + `verify-applied.js` |
| Schemas | 4 | `schemas/*.json` |
| Seeds | 6 | `seed-all.js`, `seed-posts.js`, `seed-musicas.js`, `seed-videos.js`, `seed-products.js`, `seed-settings.js` |
| Inicialização | 3 | `init-server.js`, `init-table.js`, `setup-test-db.js` |
| Diagnósticos | 17 | `diagnostics/*` (`16` `.js` — incluindo `check-github-actions.js`, `check-jest-console-noise.js`, `check-db-suites-ran.js`, `summarize-npm-audit.js`, `github-actions-helper.js`, `run-with-log.js`, `lint-chars.js`, `check-model-catalog.js`, `model-catalog.js`, `lsp-reusable-workflow.js` e `repro-reusable-workflow.js` — + `1` `.sh`) |
| Manutenção | 10 | `maintenance/*` (inclui `verify-mp-webhook.js`, `start-webhook-tunnel.sh`, `expire-abandoned-orders.js`, `check-mp-production-readiness.js`, `weekly-audit-branch.js` e demais rotinas) |
| E2E (Cypress) | 1 | `e2e-isolated.js` |
| Testes de Carga | 5 | `generate-load-report.js`, `run-all-load-tests-sequentially.js`, `run-load-tests.sh`, `warm-routes.js`, `clean-k6-reports.js` |
| Limpeza | 9 | `clean-*.js` e `clear-*.js` da raiz (7 — `clean-k6-reports.js` conta em Testes de Carga) + `cleanup.js`, `cleanup-test-data.js` (utils) |
| Segurança/Validação | 6 | `check-env.js`, `check-db-status.js`, `check-sql-injection.js`, `check-server.js`, `validate-schema.js`, `reset-password.js` |
| Banco | 2 | `db/connection.js` + `db-shell.js` |
| Utilidades | 7 | `load-env.js`, `constants.js`, `date-format.js`, `init-table-utils.js`, `list-settings.js`, `list-table-columns.js`, `update-setting.js` |
| Testes Manuais | 1 | `tests/manual-rate-limit.js` |
| Bench | 7 | `bench/orchestrator/` (4 `.md` + 2 `.js` + `resultados/.gitkeep`) |
| CLI | 1 | `cli/validate-schema.js` |
| Monitoramento | 1 | `monitor-disk-space.js` |
| Biblioteca | 1 | `lib/k6-output-parser.js` |
| **Total** | **108** | — |

> **Acréscimo de 03/12/2026 (`5.13`, `5.14`, `5.17`):** `Diagnósticos` passou de **15** para **17** arquivos reais em `scripts/diagnostics/` com a criação de `check-db-suites-ran.js` (guard anti-skip em `test-db-coverage.yml`) e `summarize-npm-audit.js` (resumo `$GITHUB_STEP_SUMMARY` em `test-coverage.yml`), além da expansão de `scripts/e2e-isolated.js` (`758` linhas, seeders `seedAdminUser`/`seedProducts` e guarda `isDirectRun`). Anteriormente na mesma data, `Diagnósticos` havia passado de **14** para **15** arquivos com `check-jest-console-noise.js`. Atualização anterior em `28/11/2026`: além de `Migrações` (**27** entradas: migrations `000-024`, sendo `010` historicamente vago), `Diagnósticos` (**14** naquela data) e `Manutenção` (**9** entradas reais em `scripts/maintenance/`) foram sincronizadas com os arquivos adicionados em novembro (`check-github-actions.js`, `github-actions-helper.js`, `run-with-log.js`, `check-model-catalog.js`, `model-catalog.js`, `lint-chars.js`, `verify-mp-webhook.js`, `start-webhook-tunnel.sh`, `expire-abandoned-orders.js` e `check-mp-production-readiness.js`). As demais linhas da tabela preservam o recorte histórico conferido em `19/10/2026`.
>
> **Contagens conferidas no repositório em 19/10/2026** (`find scripts -type f` = 96, sendo 1 o `.ndjson` de execução que o `.gitignore` exclui; a tabela acima é uma **partição** e soma 94). O número "90" que valia aqui até 18/10/2026 já estava defasado: entre a medição de 08/10 e hoje a pasta tinha 88 arquivos antes do bench, ou seja, **-2** de saldo líquido, e `check-hardcoded-credentials.js` segue sem linha própria nesta tabela. Não auditei de onde saiu o saldo; o que está aqui é o estado medido, e a divergência está declarada em vez de arredondada.

> **Módulos de apoio (07/12/2026):** `seed-posts-data.js` e `warm-routes-policy.js` não são scripts executáveis e não têm linha própria nesta partição. O primeiro guarda os 8 posts do seed (fonte única de `seed-posts.js` e `warm-routes.js`); o segundo guarda os detectores de 404 e a decisão `esperado × ausente` que a fase 5 do warm-up usa. Ambos são descritos nas entradas `seed-posts.js` e `warm-routes.js`.
>
> **Acréscimo de 10/12/2026 (`OCOR-2026-12-10-03` / `ADR-0061`):** adicionada a entrada `summarize-k6-reports.js` na tabela de Testes de Carga e Performance (preservando a soma histórica `108` na partição acima; atualmente `git ls-files scripts/` soma **178** arquivos versionados, incluindo `scripts/cypress/*`, `scripts/bench/papeis/*` e `scripts/bench/orchestrator/resultados/*`).
>
> **Acréscimo de 11/12/2026 (`5.18`–`5.19` / `OCOR-2026-12-10-04` e `05`):** atualizado `check-db-suites-ran.js` (suporte a `--mode=jsdom` e helper compartilhado `analyzeJestSuitesOutput` consumido pelo step `Verify Zero Skipped Tests` em `.github/workflows/test-coverage.yml`) e ampliados `check-github-actions.js` / `github-actions-helper.js` (`--window=snapshot|now`, `--since <ISO>`, `filterSnapshotRunsByWindow` e `extractErrorLinesFromJobLog` com padrões/contexto para Knip, ESLint, Next.js build e `actionlint`). Contagem inalterada (`178` arquivos em `scripts/`).
>
> **Acréscimo de 15/12/2026 (Ciclo 6 de melhoria dos agentes — `OC-32` e `OC-37`):** endurecido `scripts/bench/papeis/conferir-fixer.js` para operar em modo fail-closed com `exigirArvoreLimpa(RAIZ)` no início de `main()`, `restaurarArvore(RAIZ, { cabecaEsperada })` de `scripts/bench/arvore.js` e guarda de limpeza em `try/finally` (impedindo perda silenciosa de edições unstaged fora de `scripts/bench/`, mesmo com `--saida` externo), e incluído `docs/PLANO_ACAO_BENCH_NEXT_16.5.md` em `ARQUIVOS_FORA_COMUNS` de `scripts/bench/copia.js`. Contagem inalterada (`178` arquivos versionados em `scripts/`).
>
> **Acréscimo de 16/12/2026 (`OC-39`):** criado `scripts/diagnostics/ai-memory-session-titles.js` (desambigua títulos duplicados em `sessions/*` via `memory_lint` + `memory_write_page`, dry-run por padrão; ver [ADR-0035](adr/0035-full-ai-memory-activation-with-optional-llm.md) §"16/12/2026" e o gotcha `gotchas/lint-duplicate-em-sessions-e-ruido-estrutural.md` no `ai-memory`). `Diagnósticos` passou de **17** para **18** arquivos (`17` `.js` + `1` `.sh`) e `scripts/` passou a **179** versionados / **253** no disco.
>
> **Acréscimo de 20/12/2026 (Ciclo 6 Mercado Pago — [`ADR-0066`](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md)):** `verify-mp-webhook.js` e `check-mp-production-readiness.js` reutilizam `buildMercadoPagoWebhookManifest` de `lib/payment/mercadopago.js` (eliminando duplicidade de montagem do manifesto HMAC v2), e `check-mp-production-readiness.js` explicita no item 1 do checklist manual a reclassificação do app no painel MP de `Checkout Pro` para `Checkout Transparente via Orders API (Checkout API)`. Contagem inalterada (`scripts/`).
>
> **Remoção de 21/12/2026 (`OC-39` aposentado — [`ADR-0035`](adr/0035-full-ai-memory-activation-with-optional-llm.md) adendo `21/12/2026`):** removido `scripts/diagnostics/ai-memory-session-titles.js` após a correção upstream nas releases `v3.7.6`/`v3.7.7` e com o runtime local em `3.7.7`; antes da remoção, uma última execução `--apply` zerou o `duplicate` legado em `sessions/*` (`memory_lint` dry-run seguinte com `0` `duplicate`). `Diagnósticos` passou de **18** para **17** arquivos (`16` `.js` + `1` `.sh`) e `scripts/` passou a **178** versionados / **252** no disco.
>
> **Acréscimo de 26/12/2026 (`REQ-MP-04` / `REQ-MP-10` — [`ADR-0069`](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)):** `scripts/maintenance/check-mp-production-readiness.js` adiciona `--confirm-live-credentials` / `MP_LIVE_MODE_CONFIRMED`, deixa de marcar `[OK]` para `APP_USR-` sem confirmação explícita (`warn`, bloqueante no `--strict`) e atualiza o checklist #1 para `order e topic_chargebacks_wh`; `scripts/check-env.js` documenta a confirmação explícita de `APP_USR-`. Contagem inalterada (`scripts/`).
>
> **Acréscimo de 01/01/2027 (Fechamento do Ciclo 8 de melhoria dos agentes — `OC-51`):** incluídos `6` documentos que expunham âncoras/respostas dos gabaritos de bench (`docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md`, `docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`, `docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`, `docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md`, `docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md` e `docs/melhoria_design.md`) em `ARQUIVOS_FORA_COMUNS` de [`scripts/bench/copia.js`](../scripts/bench/copia.js). Contagem inalterada (`178` versionados em `scripts/`).
>
> **Acréscimo de 01/01/2027 (Procedimento isolado de auditorias semanais — `OC-54` / [`ADR-0071`](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md)):** criado [`scripts/maintenance/weekly-audit-branch.js`](../scripts/maintenance/weekly-audit-branch.js) (`Manutenção` `9 → 10`) e adicionada exclusão de `.audit-worktree` em `scripts/diagnostics/lint-chars.js`, `scripts/check-sql-injection.js`, `scripts/check-hardcoded-credentials.js` e `scripts/bench/copia.js`; totais reconciliados para **`180` arquivos versionados** após commit (`179` anteriores já incluíam `scripts/bench/memoria.js`) e **`254` no disco**.

---
