# Retorno Semanal — Auditoria Técnica do Projeto Caminhar

## 1. Identificação da auditoria
- **Data e horário da execução:** 02/12/2026, 20:38:28 (BRT) (`2026-12-02T20:38:28-03:00` / `2026-12-02T23:38:28Z`)
- **Período analisado:** 25/11/2026, 20:38:28 (BRT) a 02/12/2026, 20:38:28 (BRT) (últimos 7 dias móveis exatos — `2026-11-25T23:38:28Z` a `2026-12-02T23:38:28Z`)
- **Fontes consultadas:**
  - **Logs locais em `/home/gus/projetos/Caminhar/logs/` (5 arquivos, todos com timestamps internos dentro da janela móvel de 7 dias):**
    - `logs/tests-output.log` (256.231 bytes, 4.397 linhas; `[log-meta]` `started_at=2026-12-03T21:25:39.065Z`, `finished_at=2026-12-03T21:26:29.330Z`, `duration_ms=50265`, `exit_code=0`, `git_sha=e5a32583`, `command="jest"`, reexecutado em `03/12` após a correção de `test:check-console-noise` em `package.json`, validando `258/272` suítes, `2.377/2.492` testes e `0` ruídos).
    - `logs/coverage-output.log` (293.081 bytes, 4.590 linhas; `[log-meta]` `started_at=2026-12-03T19:50:57.064Z`, `finished_at=2026-12-03T19:53:24.471Z`, `duration_ms=147407`, `Time: 146.367 s`, `exit_code=0`, `git_sha=e5a32583`, `command="jest --coverage --maxWorkers=2"`, `258/272` suítes / `2.376/2.491` testes, `96,56%` Lines / `88,18%` Branch / `96,38%` Funcs, validado sem ruído por `npm run test:check-console-noise -- logs/coverage-output.log`).
    - `logs/eslint.log` (160 bytes; `[log-meta]` `started_at=2026-12-03T20:13:02.406Z`, `finished_at=2026-12-03T20:13:11.677Z`, `duration_ms=9271`, `exit_code=0`, `git_sha=e5a32583`, `command="eslint ."`, `0` erros e `0` avisos).
    - `logs/github-actions-snapshot.json` (auditoria inicial baseada no snapshot `2026-12-02T23:31:06.826Z` com `82` runs até `90b7e1d9`; **recapturado online em `03/12/2026`**: 48.869 bytes, `schemaVersion: 1`, `repo: caminhar-deus/Caminhar`, `capturedAt: 2026-12-03T20:57:37.909Z`, `windowSince: 2026-11-26T20:57:29.679Z`, `totalCount: 98`, `pagesFetched: 1`, `truncated: false`, **`91` execuções** na janela entre `2026-11-27T01:59:29Z` e `2026-12-03T18:50:31Z`, com `resolvedFailedRunDetails` e `scheduleCadence` populados ao vivo).
    - `logs/diag-actions-cron.log` (havia acumulado `3` execuções em `02/12` — `40.805` bytes — e chegou a `4` execuções / `57.159` bytes / `836` linhas na coleta de `03/12T20:57Z`, acionando o alerta automático de rotação; **rotacionado localmente em `03/12/2026`** preservando apenas a última execução online de `2026-12-03T20:57:29.679Z` — `16.353` bytes, `244` linhas).
  - **GitHub Actions (`https://github.com/caminhar-deus/Caminhar/actions`):** inspecionado via `logs/github-actions-snapshot.json` (`node scripts/diagnostics/check-github-actions.js --from-snapshot logs/github-actions-snapshot.json` e `--include-resolved`), definições locais dos 5 workflows (`.github/workflows/{test-coverage,test-db-coverage,e2e,load-tests,test-base}.yml`) e scripts `scripts/diagnostics/{check-github-actions,github-actions-helper,check-jest-console-noise,run-with-log}.js`.
  - **Verificadores estáticos e unitários executados ao vivo em `03/12/2026` (working tree pré-commit sobre `e5a32583`):** `npm run lint`, `npm run lint:chars`, `npm run lint:workflows` (`actionlint 1.7.12` com cache populado e `0` erros), `npm run knip`, `npm run security:check-sql`, `npm run security:check-credentials`, `npm run test:check-console-noise` (tanto default `logs/tests-output.log` quanto `-- logs/coverage-output.log`) e `npm run models:check` (código `2`, `status: NÃO VERIFICADO` por ausência do CLI `opencode`).
  - **Histórico Git na branch `main`:** **25 commits** na janela base de `02/12` (`ed8de005` de `26/11/2026 08:59 BRT` até `90b7e1d9` de `02/12/2026 19:08 BRT`), seguidos dos commits de `03/12` até `HEAD` `e5a32583`; após a auditoria inicial e o plano anti-recorrência (`02–03/12/2026`), os logs e verificadores foram revalidados sobre o working tree atual pré-commit.
  - **Documentação e código investigados de forma direcionada:** `AGENTS.md`, `docs/ARQUITETURA_SITE_PUBLICO.md` (2026-12-01), `docs/ARQUITETURA_SITE_PRIVADO.md` (2026-12-01), `docs/retorno_da_semana.md` (auditoria anterior de 23–24/11/2026), `CHANGELOG.md`, `docs/melhoria_agente.md` (§25), `package.json`, `eslint.config.js`, `jest.config.js`, `jest.config.db.js`, `proxy.js`, e os arquivos listados na Seção 4.
  - **Limitações registradas na coleta:**
    1. **Acesso remoto ao vivo bloqueado no sandbox (`api.github.com`):** não houve chamada HTTP direta ao GitHub Actions dentro do sandbox; a análise utilizou o snapshot `logs/github-actions-snapshot.json` recapturado online pelo operador em host com rede (`capturedAt: 2026-12-03T20:57:37.909Z`), atualizado até o `HEAD` `e5a32583` (execução remota dos novos ajustes pré-commit do working tree aguarda o próximo push).
    2. **Detalhes de falhas históricas no snapshot:** o snapshot de `02/12` trazia `"failedRunDetails": []` porque só coletava falhas ativas (`OCOR-2026-12-02-05`); após a implementação de `resolvedFailedRunDetails`, o snapshot recapturado em `03/12 20:57Z` passou a trazer os jobs, steps e `tailErrors` das 2 falhas históricas da janela (`#208` de `01/12` e `#220` de `03/12`) via `--include-resolved`.
    3. **Ausência de logs brutos dos runs aprovados no snapshot:** não foi possível inspecionar avisos não bloqueantes remotos (como eventual saída `::warning::` do step `Audit Dependencies` com `continue-on-error: true` em `test-coverage.yml:131-134` ou logs do step `Run E2E Isolated` / `Run Tests` no k6).
    4. **Ambiente local sem Docker e sem CLI `opencode`:** as **14 suítes `*.db.test.js` (`115` testes)** são ignoradas localmente (validadas remotamente no PostgreSQL real por `Test Coverage Gate (banco real)` Run `#208` em `e5a32583`) e `npm run models:check` retorna `status: NÃO VERIFICADO` (`spawnSync opencode ENOENT`, saída `2`).
- **Situação geral da auditoria:** **Concluída, revalidada em `03/12/2026` e blindada contra recorrência (restam apenas os itens estruturais abertos `5.13`, `5.14`, `5.16` e `5.17`, além da confirmação remota pós-push dos novos steps no próximo push).** No snapshot online recapturado em `2026-12-03T20:57:37.909Z`, todos os **4 workflows ativos** estão verdes na `main` (`91` execuções na janela: `89 success`, `2 failure` históricas já superadas `#208` e `#220`, `0` falhas ativas). As implementações de `5.11`, `5.12` e `5.15` estão fechadas e validadas localmente (`actionlint 1.7.12` `0` erros; `check-jest-console-noise` `0` ruídos após correção de argumento posicional em `package.json:38`; `resolvedFailedRunDetails` e `scheduleCadence` comprovados ao vivo no snapshot; e `diag-actions-cron.log` rotacionado localmente).

---

## 2. Resumo executivo
- **Principais ocorrências (5 classificadas na janela — confrontadas, blindadas e revalidadas em `02–03/12/2026`):** **`OCOR-2026-12-02-01`** (já resolvida em 01/12), **`OCOR-2026-12-02-02`** (Alta — **RESOLVIDA** em `02/12`), **`OCOR-2026-12-02-03`** (Baixa, reincidência — **RESOLVIDA e blindada** em `02–03/12` com gate bloqueante no CI e correção pré-commit em `package.json`), **`OCOR-2026-12-02-05`** (Média — **RESOLVIDA e comprovada ao vivo** em `03/12`) e **`OCOR-2026-12-02-04`** (Média, infra recorrente — **MITIGADA e comprovada ao vivo** no Run `#61` com `+23h37m` / `+23,6h` cruzando meia-noite UTC).
- **Problema crítico identificado e corrigido (Prioridade Alta):**
  1. **`OCOR-2026-12-02-02` (RESOLVIDO após confronto em `02/12/2026` — Segurança e Rate Limiting):** Na revisão sobre `90b7e1d9`, a tabela `ENDPOINT_LIMITS` em `pages/api/admin/rate-limit.js:19-49` declarava `'api:admin:backups:'` no plural enquanto `pages/api/admin/backups.js:28` (`name: 'Backup'`) grava `rate_limit:api:admin:backup:<ip>`, omitia **16 prefixos administrativos reais**, truncava IPv6 no fallback (`raw.split(':')`) e usava `'api:public:posts:'` (`100`) compartilhado com `list` (`300`) em `pages/api/posts.js:63`. No confronto direto do código, detectaram-se ainda **dois pontos adicionais**: (a) `handleGet`/`handlePost`/`handleDelete` gravavam/buscavam `rate_limit:whitelist` sem normalizar `::ffff:` (em desacordo com `lib/cache/cache.js:416,440`) e (b) `deleteRateLimitKeysForIp` usava `key.endsWith(':' + ip)` sujeito a colisão de sufixo em IPv6. **Correção aplicada:** extraído `lib/api/rate-limit-keys.js` (45 prefixos ordenados do mais específico ao genérico com todos os prefixos administrativos reais, parser IPv6 seguro e `normalizeRateLimitIp`), desacoplado `api:public:posts:search` (`100`) vs `api:public:posts:list` (`300`) em `pages/api/posts.js`, endurecido `pages/api/admin/rate-limit.js` (`99,51% L / 85,61% B / 100% F`) e criado o contrato estático `tests/unit/tests-hygiene/rate-limit-keys.test.js`.
- **Demais ocorrências da janela (estado após revalidação de `03/12/2026`):**
  - **`OCOR-2026-12-02-01` (RESOLVIDO em 01/12 — CI):** Única falha da janela base no GitHub Actions (`01/12`) — `Lint & Test Coverage Gate` Run `#208` (`ID 46552017818`, commit `0d7b8385`) reprovada por 2 regras ESLint (`no-control-regex` em `bench-ignore.test.js` e `no-regex-spaces` em `bench-ground-truth.test.js`), corrigida em 15 min no commit `254069fc` (Run `#209` `success`) + inclusão de `npm run lint` em `AGENTS.md` §7.8. *(Nota de `03/12`: o snapshot de `20:57Z` registrou também uma falha histórica pontual superada no Run `#220` — canário `bench-ground-truth.test.js` após bump Next `16.4.6 → 16.5.0`, corrigida no Run `#221` sobre `7d438033` — ambas capturadas automaticamente por `resolvedFailedRunDetails`.)*
  - **`OCOR-2026-12-02-03` (RESOLVIDO e blindado em `02–03/12` — Reincidência parcial de `OCOR-2026-11-23-06`):** Silenciado o caso negativo em `tests/integration/api/customer/orders.test.js:184-199` (`filterConsoleError` + `mockRestore()`); criado gate fail-closed `scripts/diagnostics/check-jest-console-noise.js` (`npm run test:check-console-noise`, com fix em `package.json:38` removendo o argumento fixo para aceitar `-- coverage-output.txt` no CI + teste de regressão), ativada captura `2>&1` + step bloqueante `Verify Zero Jest Console Noise` em `.github/workflows/test-coverage.yml`, removida `global.suppressWarnings` de `tests/setup.js` e estendido `console-no-global-assignment.test.js` para bloquear também `console.warn`.
  - **`OCOR-2026-12-02-04` (MITIGADO e comprovado ao vivo em `03/12` — Infraestrutura / Cron k6):** Agravamento dos atrasos de `schedule` (`cron: '17 4 * * *'`) para `+8h49m`–`+18h26m` (`26/11`–`01/12`) e **`+23h37m`** (`23h36m36s` / `+23,6h`) no slot de `02/12`, que cruzou a meia-noite UTC e só disparou em `2026-12-03T03:53:36Z` (Run `#61`, `success`), após o disparo manual preventivo via `workflow_dispatch` (Run `#60`, `02/12 23:10Z`). Até `20:57Z` de `03/12`, o slot de `03/12 04:17 UTC` ainda não havia disparado (`> +16h40m`). O novo tratamento de virada de meia-noite UTC (`createdMs < schedMs`) em `evaluateScheduledWorkflowCadence()` capturou exatamente `+23.6h` ao vivo no snapshot (`medianDelayHours: 10,46h`, `maxScheduleGapHours: 31,16h`).
  - **`OCOR-2026-12-02-05` (RESOLVIDO e validado ao vivo em `03/12` — Diagnóstico):** `resolvedFailedRunDetails` (exibição opt-in via `--include-resolved`) e `scheduleCadence` comprovados ao vivo no snapshot de `03/12 20:57Z` (capturando jobs/steps/`tailErrors` de `#220` e `#208`); `printLocalLogsAndWorkflows()` executado também online; `logs/diag-actions-cron.log` rotacionado localmente após atingir `4` execuções (`57.159` bytes), mantendo recomendação para ajustar o redirecionamento `>>` do agendador externo no host.
- **Processos com resultados satisfatórios:**
  - **GitHub Actions (snapshot `03/12T20:57:37Z`):** Todos os **4 workflows** ativos concluíram `success` no `HEAD` remoto (**`Lint & Test Coverage Gate`** `#223`, **`E2E Isolated (Cypress)`** `#217`, **`Test Coverage Gate (banco real)`** `#208` em `e5a32583`; e **`Load Tests (k6)`** `#61` em `835656d5`), somando `91` runs na janela (`89 OK`, `2` falhas históricas `#208` e `#220` já superadas, **`0` falhas ativas**).
  - **Suíte local e gates estáticos (última rodada verificada):** **`258/272` suítes (`14` `.db` puladas)**, **`2.377/2.492` testes**, **`0` ruídos** (`test:check-console-noise`), **`actionlint 1.7.12`** (`0` erros), **`eslint`**, **`knip`**, **`lint:chars`** e scanners de segurança `100%` limpos. Ver Seção 4 para detalhes.
- **Oportunidades de melhoria (`5.11`–`5.17`):**
  - **Resolvidas (`3`):** `5.11` (Alta — correção + contrato `rate-limit-keys.test.js`), `5.12` (Média — rastreabilidade de falhas resolvidas, monitor k6, alerta SHA/cron log) e `5.15` (Baixa — silenciamento em `customer/orders.test.js` + gate bloqueante `Verify Zero Jest Console Noise` no CI e remoção de `global.suppressWarnings`).
  - **Abertas para ciclos seguintes (`4`):** `5.13` (Média — endurecer `Verify DB Suites Actually Ran` contra skip parcial e incluir `lib/auth/` + `stats.js` no `jest.config.db.js`), `5.14` (Média — E2E Cypress sem mock para `/admin` e jornada real `/entrar`→`/minha-conta` + filtros de Produtos), `5.16` (Média — branches descobertas em `AuthProvider.js`, `adminSession.js`, `orders.js`, `categories.js`, `CacheManager.js` e `IntegrityCheck.js`) e `5.17` (Baixa — resumo de `npm audit` no `$GITHUB_STEP_SUMMARY` + fallbacks em `cache.js`, `db.js` e `redis.js`).

---

## 3. Erros e ocorrências identificadas

### 3.1. Categoria: Segurança e Rate Limiting

#### `OCOR-2026-12-02-02` — Mapeamento incompleto de prefixos, singular/plural divergente e truncamento IPv6 em `pages/api/admin/rate-limit.js`
- **Status:** **RESOLVIDO em 02/12/2026 (working tree saneado após confronto direto do código)**
- **Identificação:** `OCOR-2026-12-02-02`
- **Natureza:** Erro confirmado (código de aplicação e testes sem contrato de paridade)
- **Fonte:** Investigação direcionada em `pages/api/admin/rate-limit.js` (associado à baixa cobertura de branches `70,24%` em `logs/coverage-output.log` e cruzamento com `checkRateLimit(` em `pages/` e `lib/`).
- **Data:** 02/12/2026 (descoberta sobre `90b7e1d9` e correção imediata no mesmo dia).
- **Processo envolvido:** Painel Administrativo → Segurança → Rate Limiting (`GET`/`POST`/`DELETE /api/admin/rate-limit`, `extractIpAndLimit`, exibição de IPs bloqueados e desbloqueio/whitelist).
- **Descrição (diagnóstico inicial + achados do confronto):** A função `extractIpAndLimit(redisKey)` dependia da tabela estática `ENDPOINT_LIMITS` (`pages/api/admin/rate-limit.js:19-49`) para separar o prefixo do endpoint do IP e determinar o limite (`count > limit`). O cruzamento completo entre `ENDPOINT_LIMITS`, `createAdminHandler` (`lib/api/adminCrudHandler.js:202`, que monta `api:admin:${name.toLowerCase()}`) e as chamadas diretas de `checkRateLimit(` revelou **quatro defeitos iniciais + dois pontos adicionais identificados no confronto direto**:
  1. **Divergência singular/plural em backups:** `ENDPOINT_LIMITS` listava `['api:admin:backups:', 10]`, mas `pages/api/admin/backups.js:28` declara `name: 'Backup'`, gravando chaves `rate_limit:api:admin:backup:<ip>`, que caíam no catch-all `['api:admin:', 30]`.
  2. **16 prefixos administrativos ausentes caíam em `['api:admin:', 30]`:** além de `backup`, faltavam `audit`, `dica`, `puxardadosprodutos` (`fetch-ml.js`), `spotify` (`fetch-spotify.js`), `youtube` (`fetch-youtube.js`), `integrity`, `internalproducts`, `order` (`PUT /api/admin/orders`), `ratelimit`, `role`, `stats`, `user`, `upload-image`, `settings` e `products`, corrompendo `ip` para `<recurso>:<ip>` e distorcendo limites.
  3. **Truncamento de endereços IPv6 no fallback:** qualquer chave `api:*` não mapeada executava `const parts = raw.split(':'); const lastSegment = parts[parts.length - 1];`, truncando IPv6 (ex.: `2001:db8::1` virava `'1'`).
  4. **Ambiguidade de limite em `api:public:posts`:** `ENDPOINT_LIMITS` fixava `['api:public:posts:', 100]`, porém `pages/api/posts.js:63` usava a mesma chave com `search ? 100 : 300`.
  5. **Desalinhamento de whitelist `::ffff:` (achado no confronto):** `handleGet`, `handlePost` e `handleDelete` liam/gravavam `rate_limit:whitelist` sem normalizar `::ffff:`, ao passo que `lib/cache/cache.js:416,440` normaliza via `normalizeIP` antes de consultar `sismember`.
  6. **Colisão potencial em `deleteRateLimitKeysForIp` (achado no confronto):** `key.endsWith(':' + ip)` poderia casar segmentos finais coincidentes de IPv6 distintos caso não comparasse o IP exato extraído via `extractIpAndLimit`.
- **Evidências:**
  - `lib/api/rate-limit-keys.js`, `pages/api/admin/rate-limit.js`, `pages/api/posts.js`, `pages/api/admin/backups.js`, `lib/api/adminCrudHandler.js`, `lib/cache/cache.js:416,440`.
  - `tests/unit/tests-hygiene/rate-limit-keys.test.js`, `tests/integration/api/admin/rate-limit.test.js` (`18/18` aprovados), `tests/integration/api/posts.test.js`.
- **Arquivos relacionados:** `lib/api/rate-limit-keys.js`, `pages/api/admin/rate-limit.js`, `pages/api/posts.js`, `tests/unit/tests-hygiene/rate-limit-keys.test.js`, `tests/integration/api/admin/rate-limit.test.js`, `tests/integration/api/posts.test.js`.
- **Diagnóstico:** A lista `ENDPOINT_LIMITS` era mantida manualmente sem sincronização automatizada ou contrato de teste com os nomes declarados em `createAdminHandler` e nas chamadas diretas de `checkRateLimit`.
- **Impacto:** **Alto** (anterior à correção — eliminado após a aplicação do plano de ação).
- **Prioridade:** **Alta**.
- **Correção aplicada e verificada (`02/12/2026`):** (1) Criado `lib/api/rate-limit-keys.js` com `ENDPOINT_LIMITS` (45 prefixos ordenados do mais específico ao genérico cobrindo `api:admin:backup:`, todos os prefixos `createAdminHandler` e diretos), `normalizeRateLimitIp()` e `extractIpAndLimit()` com preservação integral de IPv6 e fallback heurístico seguro; (2) desacopladas as chaves em `pages/api/posts.js:61-67` para `api:public:posts:search` (`100`) e `api:public:posts:list` (`300`); (3) atualizado `pages/api/admin/rate-limit.js` para normalizar `::ffff:` na whitelist (`GET`/`POST`/`DELETE`) e validar IP exato extraído em `deleteRateLimitKeysForIp`, elevando a cobertura de `rate-limit.js` para **`99,51% Stmts/Lines | 85,61% Branch | 100% Funcs`** (restam apenas L119-120); e (4) criado o contrato estático `tests/unit/tests-hygiene/rate-limit-keys.test.js` + expansão de `tests/integration/api/admin/rate-limit.test.js` e `posts.test.js`.

---

### 3.2. Categoria: CI / Workflows do GitHub Actions

#### `OCOR-2026-12-02-01` — Falha única da semana no CI (`Lint & Test Coverage Gate` Run `#208`) por regras ESLint em testes do bench
- **Status:** **RESOLVIDO em 01/12/2026 (superado por 32 execuções consecutivas verdes)**
- **Identificação:** `OCOR-2026-12-02-01`
- **Natureza:** Erro confirmado (lint em arquivos de teste do bench)
- **Fonte:** `logs/github-actions-snapshot.json` (`recentRuns`, Run `#208`), `logs/diag-actions-cron.log` (L83-84, L302-303, L495-496), `git show 0d7b8385`, `git show 254069fc` e `CHANGELOG.md:47`.
- **Data:** 01/12/2026, `01:16:27Z` (`30/11/2026 22:16:27 BRT` — falha no Run `#208`) | 01/12/2026, `01:31:54Z` (corrigido no Run `#209`).
- **Processo envolvido:** Workflow `Lint & Test Coverage Gate` (`.github/workflows/test-coverage.yml`, job `lint`, step `Run ESLint`).
- **Descrição:** O Run **`#208`** (`ID 46552017818`, `push` para `main`, commit `0d7b8385` — *"ATT - Ajustes Refinados Bench"*) foi a única execução com `conclusion: "failure"` dentre as 82 execuções dos últimos 7 dias (`E2E Isolated #202` e `Test Coverage Gate #193` do mesmo commit aprovaram). *Limitação de log:* o snapshot local traz `"failedRunDetails": []` porque só coleta jobs de falhas ativas (`OCOR-2026-12-02-05`); entretanto, o commit imediatamente seguinte `254069fc` (`ATT - Fix bench lint errors`, 15 min depois, **30/11 22:30:08 BRT**) registra na própria mensagem e no diff a causa exata no job `lint`: `bench-ignore.test.js` usava `\u0000` (violação ESLint `no-control-regex`) e `bench-ground-truth.test.js` usava dois espaços literais em regex (violação `no-regex-spaces`).
- **Evidências:**
  - `logs/github-actions-snapshot.json:521-534`: `Run #208 (46552017818) — Lint & Test Coverage Gate — failure — 2026-12-01T01:16:27Z — sha 0d7b8385`.
  - `git show 254069fc`: reescrita de `padraoParaRegex` em `tests/unit/scripts/bench-ignore.test.js` (removendo `\u0000`) e `statusComBloco` em `tests/unit/scripts/bench-ground-truth.test.js` (`/ {2}/` em vez de dois espaços literais), além da inclusão explícita de `npm run lint` em `AGENTS.md` §7 item 8.
  - `logs/github-actions-snapshot.json:476-489`: `Run #209 (46554074947)` no commit `254069fc` concluiu `success` às `2026-12-01T01:31:54Z`.
- **Arquivos relacionados:** `tests/unit/scripts/bench-ignore.test.js`, `tests/unit/scripts/bench-ground-truth.test.js`, `AGENTS.md` (§7 item 8), `.github/workflows/test-coverage.yml`.
- **Diagnóstico:** Commit `0d7b8385` enviado sem execução prévia de `npm run lint`; o workflow `Lint & Test Coverage Gate` funcionou como barreira automática conforme esperado.
- **Impacto:** Baixo — bloqueio temporário de 15 minutos na `main`, corrigido no commit seguinte sem regressão posterior (`32` runs verdes consecutivos desde então).
- **Prioridade:** **Baixa**.
- **Recomendação:** Nenhuma correção adicional necessária no código de teste; manter a regra já incorporada em `AGENTS.md` §7.8 (`npm run lint` obrigatório antes do push) e corrigir a coleta de `failedRunDetails` para falhas históricas (`OCOR-2026-12-02-05`).

#### `OCOR-2026-12-02-04` — Agravamento dos atrasos de disparo `schedule` no workflow `Load Tests (k6)` (`+23h36m` cruzando meia-noite UTC)
- **Status:** **MITIGADO localmente e comprovado ao vivo em `03/12/2026` (infraestrutura externa do GitHub Actions — monitoramento automático ativo)**
- **Identificação:** `OCOR-2026-12-02-04`
- **Natureza:** Aviso ou comportamento suspeito / Problema recorrente (infraestrutura externa)
- **Fonte:** `logs/github-actions-snapshot.json` de `02/12` e recaptura de `03/12 20:57Z` (Runs `#54` a `#61`) cruzado com `.github/workflows/load-tests.yml:34-92`.
- **Data:** `26/11/2026` a `03/12/2026` (mitigação e telemetria aplicadas em `02–03/12/2026` BRT).
- **Processo envolvido:** Execução diária automatizada de testes de carga e segurança k6 (`.github/workflows/load-tests.yml`, `cron: '17 4 * * *'`).
- **Descrição:** Embora todos os runs da semana de `Load Tests (k6)` tenham terminado com `conclusion: "success"`, a análise dos timestamps `created_at` revela degradação expressiva na pontualidade do agendador do GitHub em relação às `04:17 UTC` configuradas:
  - Entre `26/11` e `29/11` (`#54`–`#57`), o atraso oscilou entre **`+8h49m`** e **`+9h40m`** (`13:05Z`–`13:56Z`).
  - Em `30/11` (`#58`), subiu para **`+11h17m`** (`15:33:56Z`).
  - Em `01/12` (`#59`), atingiu **`+18h26m`** (`22:43:16Z` / `19:43 BRT`, dentro do horário noturno brasileiro, já muito distante da janela).
  - Em **`02/12/2026`**, não houve criação até `23:10 UTC`, exigindo acionamento manual preventivo via `workflow_dispatch` (Run `#60`, `ID 46992054176`, `2026-12-02T23:10:06Z`, `success`). Posteriormente, o Run **`#61`** (`ID 47031106574`, `835656d5`, `schedule`, `success`) mostrou que o slot de `02/12 04:17 UTC` não desapareceu — ele disparou com **`+23h37m` (`23h36m36s` / `+23,6h`)** em `2026-12-03T03:53:36Z` (cruzando a meia-noite UTC, `23 min` antes do slot de `03/12`). Até `20:57 UTC` de `03/12`, o slot de `03/12 04:17 UTC` ainda não havia sido criado (`> +16h40m`).
  - Além disso, o comentário histórico em `.github/workflows/load-tests.yml:70-73` registrava tendência antiga de redução (`+6h21–+7h46` → `+4h19–+5h40`), superada na janela atual.
- **Evidências:** `logs/github-actions-snapshot.json` (`capturedAt: 2026-12-03T20:57:37.909Z`, `scheduleCadence`), `.github/workflows/load-tests.yml`, `scripts/diagnostics/check-github-actions.js` e `scripts/diagnostics/github-actions-helper.js`.
- **Arquivos relacionados:** `.github/workflows/load-tests.yml`, `scripts/diagnostics/check-github-actions.js`, `scripts/diagnostics/github-actions-helper.js`, `scripts/summarize-k6-reports.js`, `tests/unit/scripts/check-github-actions.test.js`, `tests/unit/scripts/summarize-k6-reports.test.js`.
- **Diagnóstico:** Causa exclusivamente de infraestrutura do agendador `schedule` do próprio GitHub Actions (não há defeito na aplicação nem bloqueio por `concurrency`, pois o `created_at` já nasce com atraso de horas antes de qualquer step rodar).
- **Impacto:** Médio — risco de perda silenciosa da execução diária dos 31 scripts de carga e segurança k6 caso o cron atrase mais de 24 h ou colida com o ciclo seguinte.
- **Prioridade:** **Média**.
- **Mitigação e blindagem aplicada (`02–03/12/2026`):** (1) atualizada em `.github/workflows/load-tests.yml` a nota factual até o Run `#61` mantendo `cron: '17 4 * * *'` e todos os jobs intactos; (2) endurecido `evaluateScheduledWorkflowCadence()` e `buildActionsSnapshot()` em `scripts/diagnostics/github-actions-helper.js` e `check-github-actions.js` com wrap pós-meia-noite UTC (`createdMs < schedMs`), `medianDelayHours`, `maxScheduleGapHours` (`> 36h`), detecção de `schedule` vencido mascarado por execução manual e correção do apagão de 7 dias (`total === 0`) quando `load-tests.yml` existe no repositório — comprovado ao vivo na recaptura de `03/12 20:57Z` (`maxDelayHours: 23,61h`, `medianDelayHours: 10,46h`, `maxScheduleGapHours: 31,16h`); e (3) adicionada telemetria nativa `buildScheduleMeta()` em `scripts/summarize-k6-reports.js` para registrar gatilho e atraso do cron direto no `$GITHUB_STEP_SUMMARY` (com efeito remoto após o push).

---

### 3.3. Categoria: Ferramental de Diagnóstico e Monitoramento

#### `OCOR-2026-12-02-05` — Lacunas de rastreabilidade no snapshot de falhas históricas, rotação de `diag-actions-cron.log` e SHA defasado
- **Status:** **RESOLVIDO e validado ao vivo (`03/12/2026`); rotação automática futura de `diag-actions-cron.log` depende apenas de ajustar o redirecionamento externo no host**
- **Identificação:** `OCOR-2026-12-02-05`
- **Natureza:** Risco identificado / Aviso ou comportamento suspeito
- **Fonte:** Inspeção direta de `scripts/diagnostics/check-github-actions.js`, `logs/github-actions-snapshot.json`, `logs/diag-actions-cron.log` e cabeçalhos `[log-meta]` dos logs locais em `02–03/12/2026`.
- **Data:** `02/12/2026` (implementação) e `03/12/2026` (validação em captura real e rotação local do cron log).
- **Processo envolvido:** Ferramental de auditoria automatizada (`npm run diag:actions`, `npm run diag:actions:snapshot` e logs locais via `run-with-log.js`).
- **Descrição (achado inicial + restrição do contrato de testes):** Três fragilidades afetavam a completude da auditoria em sandbox:
  1. **Omissão de detalhes de falhas históricas no snapshot:** `check-github-actions.js` consultava jobs/erros apenas para `activeFailedRuns`, gravando `"failedRunDetails": []` quando a falha da janela já tinha sido superada (como Run `#208`). *No confronto com `tests/unit/scripts/check-github-actions.test.js:253-277, 650-680`*, confirmou-se que a exibição padrão da CLI deve ocultar falhas históricas resolvidas para não reabrir falsos positivos — portanto os detalhes históricos devem ficar separados em `resolvedFailedRunDetails` e só serem impressos com a flag opt-in `--include-resolved`.
  2. **Crescimento contínuo sem rotação de `logs/diag-actions-cron.log`:** o arquivo acumulou `40.805` bytes (`592` linhas) em 3 execuções em `02/12` e chegou a `57.159` bytes (`836` linhas, 4 execuções) na coleta de `03/12 20:57Z` via redirecionamento externo `>>`.
  3. **Assimetria e falta de aviso de `git_sha` defasado nos logs locais:** ao rodar `--write-snapshot` online, `printLocalLogsAndWorkflows()` não era chamado, e o script não comparava `git_sha` dos logs locais com o `HEAD` atual.
- **Evidências:**
  - `scripts/diagnostics/github-actions-helper.js`, `scripts/diagnostics/check-github-actions.js`, `tests/unit/scripts/check-github-actions.test.js`.
  - Snapshot vivo recapturado em `2026-12-03T20:57:37.909Z` (`resolvedFailedRunDetails` preenchido com jobs, failed steps e `tailErrors` das falhas históricas `#220` e `#208`; e execução final de `printLocalLogsAndWorkflows()` registrada ao vivo no fim de `logs/diag-actions-cron.log`).
  - Saída verificada de `node scripts/diagnostics/check-github-actions.js --from-snapshot logs/github-actions-snapshot.json` (com e sem `--include-resolved`) após rotação local de `logs/diag-actions-cron.log`.
- **Arquivos relacionados:** `scripts/diagnostics/check-github-actions.js`, `scripts/diagnostics/github-actions-helper.js`, `tests/unit/scripts/check-github-actions.test.js`, `logs/github-actions-snapshot.json`, `logs/diag-actions-cron.log`.
- **Diagnóstico:** A melhoria de `27/11/2026` (`98b4c186`) evitou corretamente alarme falso no console para falhas resolvidas, mas acoplou a coleta do snapshot ao filtro visual e não monitorava cadência k6, SHA defasado nem acúmulo de `diag-actions-cron.log`.
- **Impacto:** Médio (eliminado no ferramental local e validado em snapshot real).
- **Prioridade:** **Média**.
- **Correção aplicada e verificada (`02–03/12/2026`):** `github-actions-helper.js` e `check-github-actions.js` suportam `--include-resolved` (`parseDiagnosticsCliArgs`), coletam até 5 `resolvedFailedRunDetails` e `scheduleCadence` nos runs online (ambos validados ao vivo na recaptura de `03/12 20:57Z`), executam `evaluateLocalLogFreshness()` contra `git rev-parse --short HEAD`, sinalizam acúmulo em `logs/diag-actions-cron.log` via `summarizeCronLogHealth()` e executam `printLocalLogsAndWorkflows()` no fluxo online. Em `03/12/2026`, `logs/diag-actions-cron.log` foi rotacionado localmente preservando apenas a última execução (`20:57Z`), eliminando o alerta local. *(Observação operacional: caso o agendador externo no host continue usando `>> logs/diag-actions-cron.log`, recomenda-se trocar no host para sobrescrita `>` ou rotação periódica.)*

---

### 3.4. Categoria: Qualidade dos Testes e Logs Locais

#### `OCOR-2026-12-02-03` — Reincidência de `console.error` não silenciado em novo teste negativo (`tests/integration/api/customer/orders.test.js`)
- **Status:** **RESOLVIDO e blindado em `02–03/12/2026` (`console.error=0` verificado nos logs locais + gate bloqueante corrigido para o CI)**
- **Identificação:** `OCOR-2026-12-02-03`
- **Natureza:** Problema recorrente / Aviso ou comportamento suspeito (não é erro de produção)
- **Fonte:** `logs/tests-output.log`, `logs/coverage-output.log` e inspeção de `tests/integration/api/customer/orders.test.js:184-199`.
- **Data:** `28/11/2026` (introduzido no commit `e975f207`), detectado em `02/12/2026` e blindado entre `02/12` e `03/12/2026`.
- **Processo envolvido:** Suíte de integração da API de pedidos do visitante (`GET /api/customer/orders`).
- **Descrição:** O detector de ruído implementado em `24/11` (`summarizeJestLog`) havia sinalizado `console.error=1` nos logs locais porque o teste adicionado em `28/11/2026` (`tests/integration/api/customer/orders.test.js:184-197`) forçava `throw new Error('DB/cookie parser crash')` sem `filterConsoleError`, apesar do teste anterior no mesmo arquivo já utilizá-lo.
- **Evidências:**
  - `tests/integration/api/customer/orders.test.js:184-199`, `package.json:38`, `scripts/diagnostics/check-jest-console-noise.js`.
  - `logs/tests-output.log` (`03/12 21:25Z`, `sha=e5a32583`) e `logs/coverage-output.log` (`03/12 19:50Z`, `sha=e5a32583`), ambos validados via `npm run test:check-console-noise` com **`Zero ruído de console (console.error=0, console.warn=0, act=0, jsdom_nav=0)`**.
- **Arquivos relacionados:** `tests/integration/api/customer/orders.test.js`, `pages/api/customer/orders.js`, `tests/helpers/console.js`, `scripts/diagnostics/check-jest-console-noise.js`, `tests/unit/scripts/check-jest-console-noise.test.js`, `.github/workflows/test-coverage.yml`, `package.json`, `tests/setup.js`, `tests/unit/tests-hygiene/console-no-global-assignment.test.js`.
- **Diagnóstico:** Teste novo adicionado após o saneamento de `24/11/2026` sem envolver o erro esperado com `filterConsoleError`, aliado à ausência de gate bloqueante automático no CI (`coverage-output.txt` sequer recebia `2>&1` do Jest no step `Run Tests with Coverage`) e à existência do código morto `global.suppressWarnings` em `tests/setup.js` com atribuição direta `console.warn =` fora de `console-no-global-assignment.test.js`.
- **Impacto:** Baixo (eliminado com blindagem definitiva anti-recorrência).
- **Prioridade:** **Baixa**.
- **Correção aplicada e blindagem anti-recorrência (`02–03/12/2026`):** (1) envolvido `tests/integration/api/customer/orders.test.js:184-199` com `filterConsoleError(['Erro ao consultar compras do visitante'])` + `try/finally { errSpy.mockRestore(); }` + `expect(errSpy).toHaveBeenCalled()`; (2) criado `scripts/diagnostics/check-jest-console-noise.js` (`npm run test:check-console-noise` sem argumento fixo em `package.json:38`, aceitando caminho posicional como `-- coverage-output.txt` no CI, com normalização ANSI via `stripVTControlCharacters`, amostras e fail-closed em log ausente/vazio) + suíte `tests/unit/scripts/check-jest-console-noise.test.js` (cobrindo também a passagem posicional via `npm run`); (3) corrigida captura `2>&1 | tee coverage-output.txt` e ativado o step bloqueante `Verify Zero Jest Console Noise` em `.github/workflows/test-coverage.yml` (validado em `test-coverage-comment.test.js`); e (4) removida a função morta `global.suppressWarnings` de `tests/setup.js` e estendido `tests/unit/tests-hygiene/console-no-global-assignment.test.js` para bloquear também atribuição global a `console.warn`.

---

### 3.5. Acompanhamento de Ocorrências de Auditorias Anteriores

| ID Anterior | Assunto Original | Situação na Auditoria Anterior (24/11/2026) | Situação na Janela Atual (25/11/2026–02/12/2026) |
|---|---|---|---|
| `OCOR-2026-11-23-01` | 35 blocos `act(...)` em `AdminPostsNew` / `useApiFetch` | Resolvido em 24/11 (`isMountedRef`, `requestSeqRef`, guarda no `afterEach`) | **Sem nova ocorrência no período** (`act=0` em `tests-output.log` e `coverage-output.log`). |
| `OCOR-2026-11-23-02` | 4 blocos `Not implemented: navigation` no jsdom 31 | Resolvido em 24/11 (`utils/csvExport.js` + `csvExport.test.js`) | **Sem nova ocorrência no período** (`jsdom_nav=0` em ambos os logs; `csvExport.js` em 100% linhas). |
| `OCOR-2026-11-23-03` | `Audit Dependencies` inalcançável em `test-base.yml` | Resolvido em 24/11 (portado para `test-coverage.yml` job `lint`) | **Sem nova ocorrência no período** (workflow ativo e executado nos 24 runs aprovados de `Lint & Test Coverage Gate`). |
| `OCOR-2026-11-23-04` | Truncamento silencioso em `check-github-actions.js` | Resolvido em 24/11 (paginação `per_page=100` + `truncated`) | **Sem nova ocorrência no período** (`pagesFetched: 1`, `totalCount: 83`, `truncated: false` para 82 runs). |
| `OCOR-2026-11-23-05` | `req.body` desprotegido e cobertura baixa em `auth/login.js` | Resolvido em 24/11 (`100%` cobertura + normalização case-insensitive) | **Sem nova ocorrência no período** (`pages/api/auth/*` permanece em `100%` Stmts/Branch/Funcs/Lines). |
| `OCOR-2026-11-23-06` | `console.error`/`warn` não silenciados em 5 testes negativos | Resolvido em 24/11 (de 47 blocos para 0 via `filterConsoleError/Warn`) | **Reincidência pontual detectada e resolvida em 02/12:** teste adicionado em `28/11` gerou `1` `console.error` (`OCOR-2026-12-02-03`), já corrigido para **`0` ruídos**. |
| `OCOR-2026-11-23-07` | Limitação remota do Actions + falta de `[log-meta]` local | Resolvido em 24/11 (`run-with-log.js` + `diag:actions:snapshot`) | **Evoluído em 02/12 (`OCOR-2026-12-02-05`):** suporte a `--include-resolved`, `resolvedFailedRunDetails`, alerta de `git_sha` e monitor de rotação de `diag-actions-cron.log`. |
| `AVISO-01-MODELS-CHECK` | Saída clara quando `opencode` ausente no PATH | Resolvido em 16/11 (exit code `2`, `status: NÃO VERIFICADO`) | **Sem regressões no período** (revalidado em 02/12 com saída `2` e sintaxe do preset `zen` válida; catálogo vivo não verificado fora do OpenCode). |
| *Pendência de 24/11* | Validação remota das 4 novas suítes `*.db.test.js` no CI | Aguardava próximo push em `test-db-coverage.yml` | **Confirmada resolvida no CI:** `Test Coverage Gate (banco real)` aprovou **25/25** runs na semana (e agora executa **14** suítes / **115** testes no Run `#203`). |

---

## 4. Análise dos processos e testes existentes
- **Processos analisados na janela (`25/11/2026` a `03/12/2026`):**
  - Suíte unitária e de integração em jsdom (`logs/tests-output.log` regenerado em `03/12T21:25Z` após correção em `package.json:38` e `logs/coverage-output.log` em `03/12T19:50Z`, ambos com `sha=e5a32583` e `exit_code=0`).
  - Suíte com PostgreSQL real via Testcontainers (`jest.config.db.js` + 14 arquivos `tests/integration/domain/*.db.test.js`, validada remotamente em `.github/workflows/test-db-coverage.yml`, último Run `#208` `success` em `e5a32583`).
  - Gate de análise estática ESLint (`npm run lint` e `logs/eslint.log` em `03/12T20:13Z`, `sha=e5a32583` — `0` erros e `0` warnings).
  - Análise de código morto e dependências (`npm run knip` — `0` issues).
  - Lint de workflows do GitHub Actions (`npm run lint:workflows` com `actionlint 1.7.12` em `03/12/2026` após cache populado — `0` erros nos 5 workflows).
  - Verificação de caracteres não-latinos (`npm run lint:chars` — `0` erros em `831` arquivos).
  - Scanners estáticos de segurança (`npm run security:check-sql` em `274` arquivos e `npm run security:check-credentials` em `111` arquivos — `0` vulnerabilidades).
  - Gate bloqueante anti-ruído do Jest (`npm run test:check-console-noise` sem argumento sobre `logs/tests-output.log` e `-- logs/coverage-output.log` — `0` ruídos em ambos).
  - Preflight de catálogo de modelos (`npm run models:check` — código `2`, `status: NÃO VERIFICADO` por `ENOENT` no binário `opencode`, preset `zen` válido com `6` modelos e `1` reserva).
  - Execuções remotas do GitHub Actions via `logs/github-actions-snapshot.json` (auditoria inicial em `02/12T23:31Z` com `82` runs até `90b7e1d9`; **recapturado em `03/12T20:57:37.909Z`**, `windowSince: 2026-11-26T20:57:29.679Z`, `pagesFetched: 1`, `truncated: false`, **`91` runs na janela exata: `89 success`, `2 failure` históricas superadas, `0` falhas ativas**).
- **Testes executados e resultados identificados:**
  - **Suíte Jest local (`logs/tests-output.log` de `03/12T21:25Z` / `logs/coverage-output.log` de `03/12T19:50Z`, `sha=e5a32583` pré-commit):** **`258` suítes aprovadas (`14` `.db.test.js` ignoradas localmente sem Docker — `258 of 272 total`)**, **`2.377` testes aprovados (`115` `.db` ignorados — `2.492 total`; `2.376/2.491` no log de cobertura anterior ao `+1` caso de `package.json` em `check-jest-console-noise.test.js`)**, **`6` snapshots aprovados**, tempo de execução **`49,177 s`** (`unit/integration`) e **`146,367 s`** (`--coverage --maxWorkers=2`). Cobertura agregada medida em `logs/coverage-output.log`: **`96,56% Stmts | 88,18% Branch | 96,38% Funcs | 96,56% Lines`**. Ruído de console em ambos os logs: **`0` `console.error`**, **`0` `console.warn`**, **`0` `act(...)`**, **`0` `jsdom_nav`**.
  - **Crescimento na semana (`24/11 → 03/12` pré-commit):** `+13` novas suítes jsdom (`245 → 258`), `+2` novas suítes `.db.test.js` (`12 → 14`, somando `+9` testes em PostgreSQL real: `auth-refresh.db.test.js` e `admin-stats.db.test.js`), `+208` testes unitários/integração (`2.169 → 2.377`) e `+0,87` p.p. em Functions (`95,51% → 96,38%`, com inclusão de `proxy.js` em 100%, `lib/api/rate-limit-keys.js` e `check-jest-console-noise.js`).
  - **Suíte E2E Cypress (`.github/workflows/e2e.yml`):** `7` arquivos `cypress/e2e/*.cy.js` (incluindo a nova suíte `design_responsive_a11y.cy.js` criada em `67a13f4d`, `28/11`), com **`28/28` execuções aprovadas** remotamente no snapshot de `03/12T20:57Z`.

### Consolidação das Execuções Remotas do GitHub Actions (Recaptura `2026-12-03T20:57:37Z` — Janela `26/11–03/12`)

| Workflow | Total (7d) | Sucesso | Falhas | Eventos | Último Run Validado | Status Atual (`e5a32583`) |
|---|---|---|---|---|---|---|
| `Lint & Test Coverage Gate` (`test-coverage.yml`) | 28 | 26 | 2 (`#208`, `#220` superadas) | `28 push` | **Run `#223`** (`ID: 47178330838`, `2026-12-03T18:50:31Z`) | **Verde (`success`)** |
| `E2E Isolated (Cypress)` (`e2e.yml`) | 28 | 28 | 0 | `28 push` | **Run `#217`** (`ID: 47178331362`, `2026-12-03T18:50:31Z`) | **Verde (`success`)** |
| `Test Coverage Gate (banco real)` (`test-db-coverage.yml`) | 28 | 28 | 0 | `28 push` | **Run `#208`** (`ID: 47178330837`, `2026-12-03T18:50:31Z`) | **Verde (`success`)** — 14 `.db` / 115 testes |
| `Load Tests (k6)` (`load-tests.yml`) | 7 | 7 | 0 | `6 schedule`, `1 workflow_dispatch` | **Run `#61`** (`ID: 47031106574`, `835656d5`, `2026-12-03T03:53:36Z`) | **Verde (`success`)** *(cron atrasado `+23h37m` — `OCOR-2026-12-02-04`)* |
| **Total agregado (26/11–03/12)** | **91** | **89** | **2** | **9 runs consecutivos verdes desde `#220` (`03/12 10:55Z`)** | **Run `#223`/`#217`/`#208` (`e5a32583`)** | **0 falhas ativas** |

### Pontualidade das Execuções de `Load Tests (k6)` (Janela `25/11–03/12` — `cron: '17 4 * * *'`)

| Run | ID | Evento | Commit | Criação (`created_at` UTC) | Atraso vs `04:17 UTC` | Conclusão |
|---|---|---|---|---|---|---|
| `#54` *(saiu da janela em `03/12 20:57Z`)* | `45834100803` | `schedule` | `ed8de005` | `2026-11-26T13:56:59Z` | `+9h40m` | `success` |
| `#55` | `46011348563` | `schedule` | `4751bd49` | `2026-11-27T13:55:50Z` | `+9h39m` | `success` |
| `#56` | `46147883285` | `schedule` | `0618d3ab` | `2026-11-28T13:05:41Z` | `+8h49m` | `success` |
| `#57` | `46267555251` | `schedule` | `f2cbc279` | `2026-11-29T13:27:31Z` | `+9h11m` | `success` |
| `#58` | `46451776127` | `schedule` | `397b298c` | `2026-11-30T15:33:56Z` | `+11h17m` | `success` |
| `#59` | `46762689771` | `schedule` | `a737937b` | `2026-12-01T22:43:16Z` | `+18h26m` | `success` |
| `#60` | `46992054176` | `workflow_dispatch` | `90b7e1d9` | `2026-12-02T23:10:06Z` | *(manual preventivo em 02/12)* | `success` |
| `#61` | `47031106574` | `schedule` | `835656d5` | `2026-12-03T03:53:36Z` | **`+23h37m`** (`23h36m36s` sobre `02/12 04:17Z`, pós-meia-noite UTC) | `success` |

### Tabela de Tendência Histórica e Performance de CI/Testes

| Data da Medição | Suítes Totais | Testes Passando | Tempo da Suíte | Gates Estáticos (Knip / ESLint / Actionlint / Segurança) | Status do CI / Diagnóstico |
|---|---|---|---|---|---|
| **04/11/2026** | 208 suítes | 1.654 testes | ~63 s | 100% limpos | Resolvido aviso de worker no Jest |
| **05/11/2026** | 208 suítes | 1.657 testes | ~63 s | 100% limpos | 100% aprovado (Runs #112-#119) |
| **09/11/2026** | 226 suítes | 1.814 testes | ~34 s | 100% limpos | Estável (zero falhas) |
| **11/11/2026** | 227 suítes | 1.830 testes | ~35 s | 100% limpos | Diagnóstico híbrido + polling resiliente |
| **16/11/2026 (Auditoria)** | 232 suítes | 1.921 testes | ~35,9 s | 100% limpos (Knip, ESLint, Actionlint, Chars) | Vendas Internas + Orders API + Reconciliação ativas |
| **16/11/2026 (Implementado)** | 232 suítes (+8 `.db`) | 1.926 testes (+96 `.db`) | ~44,7 s | 100% limpos (Knip, ESLint, Actionlint, Chars) | Guarda SQL estática + `models:check` claro + E2E `checkout.cy.js` |
| **22/11/2026 — 23/11/2026 (Auditoria)** | 241 suítes (+8 `.db`) | 2.090 testes (+96 `.db`) | ~20,4 s (unit) / ~88,2 s (cov) | 100% limpos (Knip, ESLint, Actionlint, Chars, SQL, Creds) | Cobertura 95,48% L / 86,31% B / 93,37% F; CI remoto não consultado; `Audit Dependencies` inalcançável + lacunas em `login.js` e `AdminSales.js` |
| **24/11/2026 (Snapshot CI + Diagnóstico)** | 244 suítes (+8 `.db`) | 2.141 testes (+96 `.db`) | ~67,1 s (unit) / ~185,9 s (cov) | 100% limpos (Knip, ESLint, Actionlint, Chars, SQL, Creds) | Cobertura 95,73% L / 86,60% B / 93,37% F; 0 ruídos; `package-lock-sync`; 139 runs CI auditados, 4 workflows verdes em `0ab2716e` |
| **24/11/2026 (Fechamento `5.6`–`5.10`)** | 245 suítes (+12 `.db`) | 2.169 testes (+106 `.db`) | ~80,0 s (unit) / ~225,6 s (`--coverage --maxWorkers=2`) | 100% limpos (Knip, ESLint, Actionlint, Chars, SQL, Creds) | Cobertura 96,46% L / 88,79% B / 95,51% F (incluindo `hooks/` e `utils/`); deriva `activity_logs` corrigida; 100% de `5.4`–`5.10` resolvidas |
| **02/12/2026 (Auditoria Inicial — `4368c67d`/`90b7e1d9`)** | **256 suítes (+14 `.db`)** | **2.361 testes (+115 `.db`)** | **~35,9 s (unit) / ~133,1 s (`--coverage --maxWorkers=2`)** | **100% limpos** | **Cobertura 96,44% L / 88,01% B / 96,37% F; 82 runs CI (81 OK, 1 falha histórica `#208` superada, 4 workflows verdes em `90b7e1d9`); 1 `console.error` (`customer/orders.test.js`); bug em `rate-limit.js`; atrasos/omissão do cron k6** |
| **02/12/2026 (Pós-Plano de Ação — `90b7e1d9`)** | **257 suítes (+14 `.db`)** | **2.371 testes (+115 `.db`)** | **~59,8 s (unit) / ~193,3 s (`--coverage --maxWorkers=2`)** | **100% limpos (Knip, ESLint, Actionlint, Chars, SQL, Creds)** | **Cobertura 96,56% L / 88,18% B / 96,38% F; 0 ruídos (`console.error=0`); `rate-limit.js` em 99,51% L / 85,61% B + `rate-limit-keys.js`; contrato estático + monitor de cadência/SHA/cron log em `check-github-actions.js`** |
| **03/12/2026 (Blindagem e Revalidação — `e5a32583`)** | **258 suítes (+14 `.db`)** | **2.377 testes (+115 `.db`)** | **~49,2 s (unit `test:log`) / ~146,4 s (`--coverage --maxWorkers=2` em 19:50Z)** | **100% limpos (ESLint, Knip, Actionlint 1.7.12, Chars `831`, SQL `274`, Creds `111`, Console Noise `0`, `diag:reusable-workflow`)** | **Cobertura 96,56% L / 88,18% B / 96,38% F (`19:50Z`); `test:check-console-noise` corrigido em `package.json:38` para argumento posicional + step bloqueante em `test-coverage.yml`; snapshot vivo `20:57Z` (`91` runs, `4` workflows verdes, `resolvedFailedRunDetails` `#220`/`#208`, Run `#61` `+23h37m` pós-meia-noite UTC); `diag-actions-cron.log` rotacionado** |

### Pontos de Menor Cobertura e Lacunas Identificadas (`logs/coverage-output.log` de `03/12/2026`, `sha=e5a32583`)

| Arquivo / Grupo | % Stmts / Lines | % Branch | % Funcs | Linhas Descobertas / Lacuna Técnica |
|---|---|---|---|---|
| `pages/api/admin/rate-limit.js` | **99,51%** *(era 91,00%)* | **85,61%** *(era 70,24%)* | 100% | **`119-120`** (`OCOR-2026-12-02-02` e `5.11` resolvidos; novo helper `lib/api/rate-limit-keys.js` com **`93,54%` L / `66,66%` B / `100%` F** — fallback L76-80, L128-129, L148-151) |
| `utils/adminSession.js` | 93,95% | **64,15%** | 91,66% | `50, 67-68, 81, 98-99, 128-129, 140, 158, 169, 181-182` (falhas de storage, trava multi-aba e listener duplicado/SSR) |
| `hooks/AuthProvider.js` | **79,66%** | **75,00%** | 100% | `20-21, 44-45, 53-61, 79-89` (abort de login anterior, `refreshSession` e renovação automática após `401` em `/api/auth/check`) |
| `hooks/useAdminCrud.js` | **86,88%** | **75,00%** | 88,88% | `153-154, 160-161, 197-199, 232-236, 266-267, 288-290, 310-311, 327-358` |
| `hooks/usePerformanceMetrics.js` | **63,93%** | **70,96%** | **50,00%** | Coleta client-side de Web Vitals/orçamento (sem testes dedicados para os observers de browser) |
| `lib/domain/orders.js` | 98,29% | **78,32%** | 100% | `150-154, 573-574, 639-640, 685-686, 764-765, 897-898, 933` (condições de corrida e skips transacionais `FOR UPDATE`) |
| `pages/api/admin/categories.js` | **86,98%** | **79,24%** | 100% | `45-57, 88-89, 109-110, 125-131, 148-149` (paths de borda de paginação/validação e catches) |
| `pages/api/admin/fetch-youtube.js` | 95,45% | **68,75%** | 100% | `23-24, 27-28` |
| `pages/api/dicas.js` | 92,45% | **70,00%** | 100% | `22-23, 45-46` |
| `pages/api/ip-diagnostico.js` | 91,14% | **74,46%** | 100% | `61-66, 88-93, 137, 141, 149, 159, 173` |
| `components/Admin/Managers/CacheManager.js` | 95,27% | **62,50%** | 83,33% | `19-20, 26-27, 49-51` |
| `components/Admin/Tools/IntegrityCheck.js` | 98,82% | **62,66%** | 100% | `103-104, 170` |
| `components/Admin/AdminUsers.js` | **87,60%** | 100% | **66,66%** | `44-58` |
| `lib/infra/db.js` e `lib/infra/redis.js` | **81,43%** / **88,43%** | 86,30% / 80,00% | 84,61% / 100% | Fallbacks de inicialização, reconexão e tratamento de erro de rede |
| `lib/cache/cache.js` | **86,79%** | 91,91% | 100% | `43-87, 94-96, 142-144, 184-185, 381-389, 459-461` |

- **Limitações e pontos sem cobertura suficiente encontrados:**
  1. **Ausência de `npm run test:db:container` para `lib/auth/` e `pages/api/admin/stats.js`:** `tests/unit/scripts/schema-sources.test.js` já protege estaticamente `lib/auth/`, `lib/api/` e `pages/api/` (e existem `auth-refresh.db.test.js` e `admin-stats.db.test.js`), porém `jest.config.db.js:25-29` (`collectCoverageFrom`) ainda mede apenas `lib/domain/**/*.js` e `lib/infra/**/*.js`, deixando de fora `lib/auth/` e `pages/api/admin/stats.js` na cobertura do banco real.
  2. **Guard do workflow de banco real tolera skip parcial:** em `.github/workflows/test-db-coverage.yml:83`, `Verify DB Suites Actually Ran` reprova apenas se **nenhum** teste passar (`! grep -qE 'Tests:.*[1-9][0-9]* passed'`); se 1 suíte passar e 13 suítes `.db` forem skippadas ou ignoradas acidentalmente, o step passa verde.
  3. **E2E Cypress com mocks extensivos e fora de PRs:** `e2e.yml` continua restrito a `push: [main]` e `workflow_dispatch`; adicionalmente, tanto `cypress/e2e/checkout.cy.js` quanto `cypress/e2e/design_responsive_a11y.cy.js` interceptam todas as rotas de API (`/api/auth/check`, `/api/admin/*`, `/api/customer/*`, `/api/checkout`, `/api/products*`) com `cy.intercept`. Não há spec E2E executando login real em `/admin` → criação/publicação → reflexo na vitrine pública (sem `cy.intercept`), nem login/cadastro real de visitante em `/entrar` → `/minha-conta` nem interação real de filtro por categoria/modalidade em `Produtos Religiosos`.
  4. **Escopo de coleta (`jest.config.js`):** páginas Next.js (`pages/*.js`) seguem intencionalmente fora de `collectCoverageFrom`, dependendo das suítes em `tests/unit/pages/` e dos 7 arquivos `.cy.js`.
  5. **Visibilidade passiva de `Audit Dependencies`:** `test-coverage.yml:131-134` roda `npm audit --audit-level=high` com `continue-on-error: true` apenas como texto no log do job `lint`, sem publicar resumo estruturado no `$GITHUB_STEP_SUMMARY` nem diferenciar vulnerabilidades `high` de `critical`.

### Arquivos Consultados na Investigação Direcionada (Etapa 5)

| Arquivo consultado | Motivo da consulta |
|---|---|
| `AGENTS.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `CHANGELOG.md`, `docs/melhoria_agente.md` | Regras de processo/proteção, histórico das entregas da semana e aderência arquitetural |
| `docs/retorno_da_semana.md` | Preservação integral do histórico anterior e comparação incremental |
| `logs/{tests-output,coverage-output,eslint}.log`, `logs/github-actions-snapshot.json`, `logs/diag-actions-cron.log` | Varredura de eventos na janela de 7 dias, cobertura, ruído de console e status dos 82 runs remotos |
| `.github/workflows/{test-coverage,test-db-coverage,e2e,load-tests,test-base}.yml` | Análise de triggers, guards, timeouts, comments e pontualidade do cron k6 (`OCOR-2026-12-02-04`) |
| `scripts/diagnostics/{check-github-actions,github-actions-helper,run-with-log}.js` | Análise da coleta de snapshot (`failedRunDetails`), parser de logs e `[log-meta]` (`OCOR-2026-12-02-05`) |
| `pages/api/admin/rate-limit.js`, `pages/api/admin/backups.js`, `pages/api/posts.js`, `pages/api/ip-diagnostico.js`, `lib/api/adminCrudHandler.js`, `lib/cache/cache.js`, `tests/integration/api/admin/rate-limit.test.js` | Investigação da baixa cobertura de branches (`70,24%`) e descoberta do bug de prefixos/IPv6 (`OCOR-2026-12-02-02`) |
| `tests/integration/api/customer/orders.test.js`, `pages/api/customer/orders.js` | Diagnóstico do `console.error` não silenciado (`OCOR-2026-12-02-03`) |
| `proxy.js`, `package.json`, `eslint.config.js`, `jest.config.js`, `jest.config.db.js`, `tests/helpers/db-test.js`, `tests/unit/scripts/schema-sources.test.js` | Conferência de thresholds, escopo de `.db.test.js`, regras ESLint e impacto do commit `0d7b8385` → `254069fc` |
| `hooks/AuthProvider.js`, `utils/adminSession.js`, `lib/domain/orders.js`, `cypress/e2e/{checkout,design_responsive_a11y}.cy.js` | Mapeamento de lacunas de cobertura de branches e cenários E2E reais sem `cy.intercept` |

---

## 5. Oportunidades de melhoria

### 5.A. Oportunidades de Auditorias Anteriores (Histórico Preservado — 100% Resolvidas até 24/11/2026)
- **5.1** *(Média — RESOLVIDO em 16/11/2026):* Validação estática de schema SQL e suítes `.db.test.js` iniciais (`customers`/`orders`).
- **5.2** *(Baixa — RESOLVIDO em 16/11/2026):* Classificação `ENOENT` (`status: NÃO VERIFICADO`) em `npm run models:check`.
- **5.3** *(Média — RESOLVIDO em 16/11/2026 e validado no CI em 24/11/2026):* Suíte E2E `cypress/e2e/checkout.cy.js`.
- **5.4** *(Alta — RESOLVIDO em 24/11/2026):* Blindagem de `req.body` e 100% de cobertura em `pages/api/auth/login.js`.
- **5.5** *(Alta — RESOLVIDO em 24/11/2026):* Reativação de `Audit Dependencies` + `lint:chars` em `test-coverage.yml` e limpeza de `test-base.yml`.
- **5.6** *(Média — RESOLVIDO em 24/11/2026):* Ampliação funcional de `tests/unit/components/Admin/AdminSales.test.js`.
- **5.7** *(Média — RESOLVIDO em 24/11/2026):* Cobertura de branches negativas em `customer/auth.js`, `customer-auth.js`, `checkout.js`, `mercadopago.js`, `integrity.js`, `products.js` e `AdminCategories.js`.
- **5.8** *(Média — RESOLVIDO em 24/11/2026 e validado no CI na janela atual):* Correção `audit_log` → `activity_logs` e extensão de `.db.test.js` / `schema-sources.test.js`.
- **5.9** *(Média — RESOLVIDO em 24/11/2026):* Paginação, timeout `10 s`, `[log-meta]` e snapshot offline em `check-github-actions.js`.
- **5.10** *(Baixa — RESOLVIDO em 24/11/2026):* Eliminação de ruído `act`/`jsdom`, guarda `package-lock-sync.test.js` e thresholds em `jest.config.js`.

---

### 5.B. Novas Oportunidades Identificadas na Auditoria de 02/12/2026

### 5.11. Correção de Prefixos/IPv6 e Contrato Automatizado em `pages/api/admin/rate-limit.js`
- **Status:** **RESOLVIDO em 02/12/2026 (working tree saneado e verificado)**
- **Categoria:** Segurança / Integridade do Painel Administrativo
- **Processo ou funcionalidade envolvida:** Aba Segurança → Rate Limiting (`lib/api/rate-limit-keys.js`, `pages/api/admin/rate-limit.js`, `tests/integration/api/admin/rate-limit.test.js`, `tests/unit/tests-hygiene/rate-limit-keys.test.js`, `pages/api/posts.js`, `tests/integration/api/posts.test.js`)
- **Situação inicial:** `pages/api/admin/rate-limit.js` possuía `70,24%` de branches cobertas e mantinha manualmente `ENDPOINT_LIMITS` com `api:admin:backups:` vs `api:admin:backup:`, omissão de 16 prefixos administrativos, truncamento de IPv6 no fallback e conflito `100` vs `300` em `api:public:posts`. No confronto direto identificou-se também whitelist sem normalização `::ffff:` e risco de sufixo parcial em `deleteRateLimitKeysForIp`.
- **Implementação realizada:** Criado [`lib/api/rate-limit-keys.js`](lib/api/rate-limit-keys.js) centralizando `ENDPOINT_LIMITS` (45 prefixos), `normalizeRateLimitIp()` e `extractIpAndLimit()` com suporte integral a IPv6; separados `api:public:posts:search` (`100`) e `api:public:posts:list` (`300`) em `pages/api/posts.js`; normalizada a whitelist `::ffff:` e validado o IP exato na remoção de chaves em `pages/api/admin/rate-limit.js`; criado o contrato estático [`tests/unit/tests-hygiene/rate-limit-keys.test.js`](tests/unit/tests-hygiene/rate-limit-keys.test.js) varrendo `pages/api/**/*.js` e `proxy.js`; e ampliados `tests/integration/api/admin/rate-limit.test.js` (`18/18` aprovados) e `tests/integration/api/posts.test.js`.
- **Resultado verificado:** Cobertura de `pages/api/admin/rate-limit.js` elevada para **`99,51% Stmts/Lines | 85,61% Branch | 100% Funcs`** (restam apenas L119-120) e 100% dos prefixos administrativos/públicos guardados por teste de contrato estático no CI.
- **Prioridade:** **Alta** *(concluída)*.

### 5.12. Rastreabilidade de Falhas Resolvidas, Monitor de Cadência k6 e Higiene de Logs Locais
- **Status:** **RESOLVIDO e validado ao vivo em `03/12/2026` (captura online + rotação local aplicadas; ajuste do redirecionamento `>>` depende apenas do agendador externo no host)**
- **Categoria:** Monitoramento e Geração de Logs
- **Processo ou funcionalidade envolvida:** `scripts/diagnostics/{check-github-actions,github-actions-helper}.js`, `tests/unit/scripts/check-github-actions.test.js`, `.github/workflows/load-tests.yml`
- **Situação inicial:** `check-github-actions.js` gravava `"failedRunDetails": []` quando falhas da janela já tinham sido superadas; não alertava quando `Load Tests (k6)` perdia cadência ou atrasava, nem quando `git_sha` dos logs locais diferia do `HEAD`; e `logs/diag-actions-cron.log` acumulava sem alerta.
- **Implementação realizada:** Adicionado `--include-resolved` (`parseDiagnosticsCliArgs` com `includeResolved`) mantendo o resumo padrão limpo; coleta online separada de até 5 `resolvedFailedRunDetails` e `scheduleCadence` em `buildActionsSnapshot()`; adicionados `evaluateScheduledWorkflowCadence()`, `evaluateLocalLogFreshness()` (contra `HEAD`), `summarizeCronLogHealth()` e impressão de `printLocalLogsAndWorkflows()` também no fluxo online, todos cobertos em `tests/unit/scripts/check-github-actions.test.js`; atualizada a nota factual de atrasos em `.github/workflows/load-tests.yml`.
- **Resultado verificado:** Rastreabilidade preservada sem reintroduzir falsos alarmes no output padrão. Na recaptura online de `03/12T20:57:37Z`, `resolvedFailedRunDetails` trouxe automaticamente os detalhes de `#220` e `#208` (verificados com `--include-resolved`), `scheduleCadence` capturou ao vivo o Run `#61` (`+23.6h` sobre `02/12 04:17 UTC` pós-meia-noite UTC), `printLocalLogsAndWorkflows()` rodou no fim de `diag:actions:snapshot` e a rotação local de `logs/diag-actions-cron.log` (`4` execuções → `1`) zerou o alerta local.
- **Prioridade:** **Média** *(concluída)*.

### 5.13. Endurecimento do Guard de Execução Real de Banco (`test-db-coverage.yml` e `jest.config.db.js`)
- **Status:** **ABERTO**
- **Categoria:** Processos de CI / Integridade de Banco de Dados
- **Processo ou funcionalidade envolvida:** `.github/workflows/test-db-coverage.yml`, `jest.config.db.js`
- **Situação atual:** As `14` suítes `*.db.test.js` (`115` testes) passam com sucesso no CI, porém o guard `Verify DB Suites Actually Ran` (`test-db-coverage.yml:83`) reprova apenas quando **zero** testes passam; além disso, `jest.config.db.js:25-29` coleta cobertura apenas de `lib/domain/**` e `lib/infra/**`, excluindo `lib/auth/` e `pages/api/admin/stats.js` (exercitados por `auth-refresh.db.test.js` e `admin-stats.db.test.js`).
- **Lacuna identificada:** Um skip parcial (por exemplo, `1` suíte passando e `13` skippadas por regressão em `isDockerAvailable()` ou filtro acidental) passaria silenciosamente no guard do CI; e o relatório de cobertura em banco real ignora duas áreas recém-adicionadas.
- **Risco:** Falsa sensação de validação completa contra PostgreSQL real após futuras alterações em `db-test.js`, `global-setup.db.js` ou migrations.
- **Melhoria recomendada:** Ajustar o guard em `test-db-coverage.yml` para exigir ausência de `skipped` (`Test Suites:.*0 failed` e nenhuma ocorrência de `skipped` em suítes ou testes) quando rodar no CI, e incluir `lib/auth/**/*.js` e `pages/api/admin/stats.js` em `collectCoverageFrom` de `jest.config.db.js`.
- **Teste ou procedimento proposto:** Teste unitário no próprio `tests/unit/github-workflows/` (ou script testável) garantindo que saída Jest com skip parcial (`1 skipped, 13 passed`) acione erro no guard do workflow `test-db-coverage.yml`.
- **Resultado esperado:** O gate de banco real no CI reprova imediatamente se qualquer uma das suítes `*.db.test.js` for ignorada e passa a medir cobertura PostgreSQL real em `lib/auth/` e `stats.js`.
- **Benefício da implementação:** Blindagem do contrato ADR-0039 contra silenciosidade de Testcontainers.
- **Prioridade:** **Média**.

### 5.14. Testes E2E Reais Sem `cy.intercept` para Painel Administrativo e Jornada do Visitante
- **Status:** **ABERTO**
- **Categoria:** Testes End-to-End (E2E) / Consistência Público × Privado
- **Processo ou funcionalidade envolvida:** `cypress/e2e/`, `pages/admin.js`, `pages/entrar.js`, `pages/minha-conta.js`, `components/Features/Products/ProductList.js`
- **Situação atual:** O workflow `E2E Isolated (Cypress)` sobe PostgreSQL real via Testcontainers, mas as specs recentes (`checkout.cy.js` e `design_responsive_a11y.cy.js`) mockam todas as chamadas `/api/*` via `cy.intercept`.
- **Lacuna identificada:** Não há teste E2E exercitando a integração real ponta a ponta entre `/login` → `/admin` (criação/publicação de conteúdo com CSRF/cookies reais) → reflexo automático no site público (`/`), nem a jornada real `/entrar` → `/minha-conta` e filtros combinados em `Produtos Religiosos` (`Categoria:` + `Modalidade:`).
- **Risco:** Regressões reais de serialização, cookie `HttpOnly`/`SameSite`, cache Redis/memória entre painel e vitrine ou redirecionamento SSR podem não ser detectadas pelas specs interceptadas.
- **Melhoria recomendada:** Adicionar 2 fluxos E2E integrados ao banco real sem mock nas rotas internas da aplicação em `cypress/e2e/` (aproveitando o ambiente isolado já provisionado por `scripts/e2e-isolated.js`).
- **Teste ou procedimento proposto:** Criar `cypress/e2e/admin_public_sync.cy.js` (login admin real → criar dica ou produto como rascunho → confirmar oculto no público → publicar no painel → confirmar visível no público → logout) e expandir ou criar spec de jornada real `/entrar` (cadastro/login convencional → acesso `/minha-conta` → logout) e filtro de categoria em `/` sem `cy.intercept`.
- **Resultado esperado:** Cobertura real da integração navegador + Next.js + cookies + PostgreSQL nos fluxos críticos público × privado.
- **Benefício da implementação:** Detecta regressões de sessão, cache e contrato HTTP antes do deploy em produção.
- **Prioridade:** **Média**.

### 5.15. Higienização do Teste Negativo de `customer/orders.test.js` e Guarda Anti-Ruído de Console
- **Status:** **RESOLVIDO em 03/12/2026 (teste silenciado + gate bloqueante `Verify Zero Jest Console Noise` ativo no CI + fix de `package.json:38` + remoção de `global.suppressWarnings`)**
- **Categoria:** Qualidade de Testes e Logs Locais
- **Processo ou funcionalidade envolvida:** `tests/integration/api/customer/orders.test.js:186-202`, `scripts/diagnostics/check-jest-console-noise.js`, `package.json:38`, `.github/workflows/test-coverage.yml`, `tests/setup.js`, `tests/unit/tests-hygiene/console-no-global-assignment.test.js`
- **Implementação realizada (`02–03/12/2026`):** (1) cenário negativo de `customer/orders.test.js` envolvido com `filterConsoleError(['Erro ao consultar compras do visitante'])` e `mockRestore()`, zerando os logs locais; (2) criado `scripts/diagnostics/check-jest-console-noise.js` (`npm run test:check-console-noise`, corrigido em `package.json:38` para aceitar caminho posicional `-- coverage-output.txt` sem sobrescrever com `logs/tests-output.log`) e suíte `tests/unit/scripts/check-jest-console-noise.test.js`; (3) adicionado redirecionamento `2>&1 | tee coverage-output.txt` em `Run Tests with Coverage` e criado step bloqueante `Verify Zero Jest Console Noise` em `.github/workflows/test-coverage.yml` (travado em `test-coverage-comment.test.js`); e (4) removida `global.suppressWarnings` de `tests/setup.js` e estendido `console-no-global-assignment.test.js` para bloquear também atribuição global a `console.warn`.
- **Resultado verificado:** `consoleErrors === 0`, `consoleWarns === 0`, `actWarnings === 0` e `jsdomNavigationErrors === 0` agora são verificados tanto para `logs/tests-output.log` (default) quanto para `-- logs/coverage-output.log` (`258/272` suítes / `2.377/2.492` testes no último `test:log`).
- **Prioridade:** **Baixa** *(concluída)*.

### 5.16. Ampliação de Branches Críticas em Sessão Admin, Pedidos e Subabas de Segurança
- **Status:** **ABERTO**
- **Categoria:** Testes Unitários e de Componentes / Confiabilidade
- **Processo ou funcionalidade envolvida:** `hooks/AuthProvider.js`, `utils/adminSession.js`, `lib/domain/orders.js`, `pages/api/admin/categories.js`, `components/Admin/Managers/CacheManager.js`, `components/Admin/Tools/IntegrityCheck.js`
- **Situação atual:** Conforme `logs/coverage-output.log` (`03/12/2026`, `sha=e5a32583`), esses módulos possuem entre `62,50%` e `79,24%` de branches (com `hooks/AuthProvider.js` em `79,66%` linhas e `75,00%` branches, `utils/adminSession.js` em `64,15%` branches e `CacheManager.js` em `62,50%` branches).
- **Lacuna identificada:** Permanecem sem teste: (a) fluxo de `AuthProvider.js:78-89` (`401` em `/api/auth/check` → chamada a `refreshSession()` → retry bem-sucedido e aborto de login concorrente); (b) erros de `localStorage`/`sessionStorage` e múltiplos listeners em `utils/adminSession.js`; (c) skips de lock transacional em `lib/domain/orders.js:897-898, 933` durante `expireAbandonedOrders()`; e (d) estados de erro/indisponibilidade em `CacheManager.js` (`503`) e `IntegrityCheck.js`.
- **Risco:** Regressão silenciosa na renovação automática de sessão admin, travamentos por storage bloqueado (navegação privada) ou inconsistência visual em erro `503` do Redis no painel.
- **Melhoria recomendada:** Criar testes unitários focados exclusivamente nessas branches de falha, concorrência e recuperação.
- **Teste ou procedimento proposto:** Expandir `AuthProvider.test.js` (mockando `401` → `/api/auth/refresh` `200` → retry `/api/auth/check`), `adminSession.test.js` (exceções de `Storage` + múltiplas inscrições/remoções), `orders.test.js` (retorno `{ skipped: true }` em concorrência `FOR UPDATE`) e `CacheManager.test.js`/`IntegrityCheck.test.js` (`HTTP 503`/`degraded`).
- **Resultado esperado:** Elevar esses módulos acima de `85%` de branches sem depender de testes supérfluos.
- **Benefício da implementação:** Reduz risco de deslogamento indevido no `/admin` e assegura tratamento correto de falhas operacionais no painel.
- **Prioridade:** **Média**.

### 5.17. Sumarização de `Audit Dependencies` no CI e Cobertura de Fallbacks em `lib/infra/` e `lib/cache/`
- **Status:** **ABERTO**
- **Categoria:** Processos de CI / Resiliência de Infraestrutura
- **Processo ou funcionalidade envolvida:** `.github/workflows/test-coverage.yml:131-134`, `lib/cache/cache.js`, `lib/infra/db.js`, `lib/infra/redis.js`
- **Situação atual:** `Audit Dependencies` roda com `npm audit --audit-level=high || echo "::warning::..."` e `continue-on-error: true`, ocultando detalhes nos logs brutos dos jobs aprovados; além disso, trechos de fallback/erro de conexão em `lib/cache/cache.js` (`86,79%` L), `lib/infra/db.js` (`81,43%` L) e `lib/infra/redis.js` (`88,43%` L) seguem sem cobertura de borda.
- **Lacuna identificada:** Falta visibilidade imediata de vulnerabilidades `high`/`critical` por severidade no resumo do run do GitHub Actions e testes para cenários de queda parcial de Redis/PostgreSQL.
- **Risco:** Vulnerabilidades `critical` conhecidas em dependências podem permanecer meses sem visibilidade em runs verdes, e mudanças futuras em `db.js`/`redis.js`/`cache.js` podem quebrar o fallback em memória sem detecção precoce.
- **Melhoria recomendada:** Gravar um resumo tabular (`npm audit --json --audit-level=high`) no `$GITHUB_STEP_SUMMARY` dentro do step `Audit Dependencies` (mantendo a política atual não bloqueante até decisão do dono) e ampliar testes de erro/reconexão em `db.test.js`, `redis.test.js` e `cache.test.js`.
- **Teste ou procedimento proposto:** Testes unitários para reconexão/exceções de pool em `db.js`, timeout/falha de pipeline em `redis.js` e fallback L1/L2 em `cache.js:43-87`.
- **Resultado esperado:** Relatório legível de segurança de dependências em todo run do CI e maior resiliência verificada nas camadas base de dados/cache.
- **Benefício da implementação:** Transparência operacional no CI sem quebrar fluxo de entrega e proteção contra regressões na camada de infraestrutura.
- **Prioridade:** **Baixa**.

---

## 6. Processos sem ocorrências identificadas
*(Nota metodológica: a ausência de ocorrências registradas no período não implica ausência absoluta de riscos; os processos abaixo refletem o escopo efetivamente verificado pelas ferramentas e testes disponíveis.)*

- **Gates Estáticos Locais (`eslint .`, `knip`, `lint:chars`, `lint:workflows`, `security:check-sql`, `security:check-credentials`):** Nenhuma ocorrência identificada no working tree pós-plano de ação sobre `90b7e1d9` (todos encerraram com código `0`, cobrindo `826` arquivos em caracteres, `273` arquivos em SQL e `110` em credenciais). *Limitação:* análise estática não substitui testes dinâmicos de runtime ou DAST.
- **`E2E Isolated (Cypress)` (`e2e.yml`):** Nenhuma ocorrência identificada no período (`25/25` execuções `success`, último Run `#212` em `90b7e1d9`). *Limitações:* workflow não é disparado em `pull_request` e as specs recentes dependem de `cy.intercept` (`5.14`), o que não exercita o backend real nessas telas.
- **`Test Coverage Gate (banco real)` (`test-db-coverage.yml`):** Nenhuma ocorrência identificada no período (`25/25` execuções `success`, último Run `#203` em `90b7e1d9`, executando todas as `14` suítes `.db.test.js` / `115` testes). *Limitações:* localmente sem Docker as 14 suítes são ignoradas; o guard do workflow não detecta skip parcial (`5.13`); e `collectCoverageFrom` do `jest.config.db.js` ainda não inclui `lib/auth/` e `stats.js`.
- **Fluxos Críticos de Autenticação, Checkout, Webhook e Vendas Internas (`proxy.js`, `pages/api/auth/*`, `pages/api/customer/auth.js`, `pages/api/checkout.js`, `pages/api/webhooks/mercadopago.js`, `components/Admin/AdminSales.js`):** Comportamento validado pelos testes disponíveis (`proxy.js` `100%`, `pages/api/auth/*` `100%`, `pages/api/customer/*` `100% L / 95,83% B`, `lib/payment/*` `99,23% L / 88,03% B`, `webhooks/mercadopago.js` `98,13% L / 87,62% B`, `AdminSales.js` `98,60% L / 86,60% B / 100% F`) e coerente com as regras de proteção de `ARQUITETURA_SITE_PUBLICO.md` (§8) e `ARQUITETURA_SITE_PRIVADO.md` (§9). *Limitações:* cobertura de branches ainda abaixo de `80%` no hook `AuthProvider.js` e em `lib/domain/orders.js` (`5.16`), e testes de checkout/webhook dependem de mocks do Mercado Pago no ambiente offline.
- **Preflight de Catálogo de Modelos (`npm run models:check`):** Comportamento de degradação honesta validado em `02/12/2026` (exit code `2`, `status: NÃO VERIFICADO`, sintaxe do preset `zen` válida com `6` modelos e `1` reserva). *Limitação:* o catálogo vivo do OpenCode não pôde ser verificado fora do host OpenCode.

---

## 7. Plano de ação recomendado

### Correções necessárias
1. **[Alta — CONCLUÍDO em 02/12/2026]** Corrigir `pages/api/admin/rate-limit.js` (e módulo extraído `lib/api/rate-limit-keys.js`): alinhar `api:admin:backups:` → `api:admin:backup:`, mapear todos os prefixos `api:admin:*` ativos com seus limites reais, corrigir truncamento de IPv6 em `extractIpAndLimit`, resolver a ambiguidade `100` vs `300` em `api:public:posts` (`list` vs `search`), normalizar `::ffff:` na whitelist e comparar IP exato em `deleteRateLimitKeysForIp` (`OCOR-2026-12-02-02` / `5.11`).
2. **[Baixa — CONCLUÍDO em 02/12/2026]** Envolver o teste negativo de `tests/integration/api/customer/orders.test.js:184-199` em `filterConsoleError(['Erro ao consultar compras do visitante'])` com `try/finally mockRestore()` (`OCOR-2026-12-02-03` / `5.15`).

### Novos testes
1. **[Alta — CONCLUÍDO em 02/12/2026]** Criado contrato estático `tests/unit/tests-hygiene/rate-limit-keys.test.js` garantindo paridade entre todas as chamadas `checkRateLimit(` / `createAdminHandler` e `lib/api/rate-limit-keys.js`, além de ampliar `tests/integration/api/admin/rate-limit.test.js` (`18/18` aprovados) e `tests/integration/api/posts.test.js` (`5.11`).
2. **[Média — ABERTA]** Criar specs E2E Cypress reais sem `cy.intercept` para sincronismo `/admin` → vitrine pública e jornada `/entrar` → `/minha-conta` + filtros em Produtos Religiosos (`5.14`).
3. **[Média — ABERTA]** Ampliar testes unitários/componentes para branches críticas descobertas em `hooks/AuthProvider.js`, `utils/adminSession.js`, `lib/domain/orders.js`, `pages/api/admin/{categories,fetch-youtube}.js`, `CacheManager.js` e `IntegrityCheck.js` (`5.16`).
4. **[Média — CONCLUÍDO parcialmente em 02/12/2026]** Adicionados testes em `tests/unit/scripts/check-github-actions.test.js` para `resolvedFailedRunDetails`/`--include-resolved`, alerta de cadência k6, aviso de SHA defasado e saúde de `diag-actions-cron.log` (`5.12`); resta teste para o guard contra skip parcial em `test-db-coverage.yml` (`5.13`, ABERTA).

### Melhorias preventivas
1. **[Baixa — CONCLUÍDO em 03/12/2026]** Criado gate bloqueante anti-ruído de console (`scripts/diagnostics/check-jest-console-noise.js`, corrigido em `package.json:38` para aceitar argumento posicional `-- coverage-output.txt` + regressão em `check-jest-console-noise.test.js` e step `Verify Zero Jest Console Noise` com `2>&1` em `.github/workflows/test-coverage.yml`), removida a função morta `global.suppressWarnings` de `tests/setup.js` e estendido `console-no-global-assignment.test.js` para bloquear atribuição global a `console.warn` (`5.15`).
2. **[Baixa — ABERTA]** Ampliar testes de fallback e reconexão em `lib/cache/cache.js`, `lib/infra/db.js` e `lib/infra/redis.js` (`5.17`).

### Melhorias de segurança
1. **[Alta — CONCLUÍDO em 02/12/2026]** Assegurar extração e desbloqueio/whitelist fidedigna de IPs reais no painel de Rate Limiting (`OCOR-2026-12-02-02` / `5.11`).
2. **[Baixa — ABERTA]** Publicar resumo tabular de vulnerabilidades `high`/`critical` no `$GITHUB_STEP_SUMMARY` do step `Audit Dependencies` (`5.17`).

### Melhorias de monitoramento
1. **[Média — CONCLUÍDO e validado ao vivo em 02–03/12/2026]** Atualizados `scripts/diagnostics/check-github-actions.js`, `github-actions-helper.js` e `scripts/summarize-k6-reports.js` para coletar `resolvedFailedRunDetails` online com opt-in `--include-resolved` (validado em produção sobre `#220` e `#208`), detectar atraso/omissão/apagão (`total === 0` + wrap meia-noite UTC + lacunas `> 36h` + `medianDelayHours`) em `Load Tests (k6)`, emitir telemetria nativa no `$GITHUB_STEP_SUMMARY`, sinalizar divergência entre `git_sha` dos logs locais e o `HEAD`, imprimir resumo local também online e alertar sobre acúmulo em `logs/diag-actions-cron.log` — com rotação local aplicada em `03/12` (`OCOR-2026-12-02-04`, `OCOR-2026-12-02-05` / `5.12`).

### Melhorias nos workflows
1. **[Média — ABERTA]** Endurecer o step `Verify DB Suites Actually Ran` em `.github/workflows/test-db-coverage.yml` para falhar em qualquer skip de suíte/teste `.db`, e incluir `lib/auth/**/*.js` e `pages/api/admin/stats.js` no `collectCoverageFrom` de `jest.config.db.js` (`5.13`).
2. **[Média — MITIGADA/INSTRUMENTADA em 02–03/12/2026; Run `#61` validado em `03/12`]** Atualizada a nota factual de atrasos até o Run `#61` (`+23h37m`) em `.github/workflows/load-tests.yml` (mantendo `cron: '17 4 * * *'` intacto) e adicionada telemetria de gatilho/atraso em `summarize-k6-reports.js`; acompanhar nas próximas capturas se o cron do GitHub normaliza a fila de `03/12` (`> +16h40m` até `20:57Z`) (`OCOR-2026-12-02-04`).
3. **[Baixa — CONCLUÍDO em 03/12/2026 (`5.15`); ABERTA (`5.17`)]** Adicionado step bloqueante `Verify Zero Jest Console Noise` com captura `2>&1` em `.github/workflows/test-coverage.yml` + fix de `package.json:38` (`5.15`); resta enriquecer `Audit Dependencies` com publicação no `$GITHUB_STEP_SUMMARY` (`5.17`).

### Status das ações da auditoria anterior (23/11–24/11/2026)
- **Pendência única registrada em 24/11/2026** (execução remota no `Test Coverage Gate (banco real)` das 4 novas suítes `*.db.test.js` — `categories`, `audit`, `dicas`, `images`): **CONCLUÍDA E VALIDADA no CI** (`28/28 success` na janela até `03/12T20:57Z`; todas as **`14` suítes `.db.test.js` / `115` testes** aprovam no Run `#208` em `e5a32583`).
- **`OCOR-2026-11-23-01` a `05`, `07` e `AVISO-01-MODELS-CHECK`:** mantiveram-se sem regressões na janela atual (ferramental de `check-github-actions.js` aprimorado em `OCOR-2026-12-02-05`).
- **`OCOR-2026-11-23-06`:** os 5 arquivos originalmente corrigidos permaneceram limpos; reincidência pontual em teste de `28/11` (`OCOR-2026-12-02-03`) foi corrigida em `02/12` e blindada em `03/12` retornando a **`0` `console.error`**.

---

## 8. Conclusão técnica
1. **Quais problemas foram efetivamente identificados?** Foram identificadas **5 ocorrências** na janela: **1 bug de prioridade Alta** em `pages/api/admin/rate-limit.js` (`OCOR-2026-12-02-02` — já **RESOLVIDO** em `02/12/2026` após confronto direto que também detectou whitelist `::ffff:` não normalizada e risco de sufixo parcial na deleção IPv6); **1 falha histórica de CI já resolvida** em 15 min (`OCOR-2026-12-02-01`: Run `#208` por ESLint no bench, além do `#220` em `03/12` por bump do Next `16.5.0`, igualmente superado); **1 reincidência de ruído de console** em `tests/integration/api/customer/orders.test.js:184-197` (`OCOR-2026-12-02-03` — **RESOLVIDA e blindada** em `02–03/12/2026`, com correção de argumento posicional em `package.json:38`); **1 anomalia recorrente de infraestrutura** no cron do `Load Tests (k6)` (`OCOR-2026-12-02-04` — **MITIGADA e comprovada ao vivo** no Run `#61` com `+23h37m` / `+23,6h` cruzando meia-noite UTC); e **1 fragilidade no ferramental de auditoria** (`OCOR-2026-12-02-05` — **RESOLVIDA e validada ao vivo** em `03/12` com `--include-resolved`, `resolvedFailedRunDetails`, alerta de SHA, cadência k6 e rotação de `diag-actions-cron.log`).
2. **Quais processos apresentaram maior quantidade ou gravidade de ocorrências?** A maior gravidade concentrou-se em **Segurança e Rate Limiting** (`OCOR-2026-12-02-02`, Alta — já corrigida e coberta por contrato estático), seguida por **Infraestrutura de Agendamento CI / Monitoramento** (`OCOR-2026-12-02-04` e `05`, Médias).
3. **Quais problemas são recorrentes?** Dois registros caracterizam recorrência: (a) **`OCOR-2026-12-02-03`**, reincidência pontual de `console.error` não silenciado em teste negativo novo (`OCOR-2026-11-23-06`, já corrigida e blindada); e (b) **`OCOR-2026-12-02-04`**, agravamento do atraso crônico do `schedule` de `Load Tests (k6)` em infraestrutura externa do GitHub (`+23h37m` no slot de `02/12`).
4. **Quais funcionalidades não apresentaram problemas identificados?** Os **6 gates estáticos locais** (`eslint`, `lint:chars`, `lint:workflows`, `knip`, `security:check-sql`, `security:check-credentials`) + `test:check-console-noise`, o comportamento validado de **`proxy.js`**, **`pages/api/auth/*`**, **`pages/api/customer/*`**, **`pages/api/checkout.js`**, **`pages/api/webhooks/mercadopago.js`**, **`components/Admin/AdminSales.js`**, o workflow **`E2E Isolated (Cypress)`** (`28/28 success`) e o workflow **`Test Coverage Gate (banco real)`** (`28/28 success`) não apresentaram ocorrências na janela analisada (dentro das limitações de cobertura e mocks documentadas).
5. **Quais funcionalidades ainda possuem lacunas de validação?** Após o fechamento completo de `5.11`, `5.12` e `5.15`, persistem como lacunas abertas: (a) **E2E real sem `cy.intercept`** para o painel `/admin` ↔ vitrine pública e jornada `/entrar` → `/minha-conta` (`5.14`); (b) **cobertura de branches de recuperação/falha** em `hooks/AuthProvider.js` (`75%` B), `utils/adminSession.js` (`64,15%` B), `lib/domain/orders.js` (`78,32%` B), `pages/api/admin/categories.js` (`79,24%` B), `CacheManager.js` (`62,50%` B) e `IntegrityCheck.js` (`62,66%` B) (`5.16`); e (c) **detecção de skip parcial** no guard de `test-db-coverage.yml` e cobertura de banco real para `lib/auth/` e `stats.js` (`5.13`).
6. **Quais novos testes ou procedimentos seriam recomendados?** Com `rate-limit-keys.test.js`, `check-github-actions.test.js`, `check-jest-console-noise.test.js` (incluindo regressão de argumento via `npm run`), `summarize-k6-reports.test.js` e `customer/orders.test.js` já concluídos em `02–03/12`, priorizar nas próximas rodadas: o endurecimento do guard `Verify DB Suites Actually Ran` (`5.13`), as specs E2E sem mock (`5.14`), os testes de branches críticas (`5.16`) e os fallbacks `infra`/`cache` + resumo `Audit Dependencies` (`5.17`).
7. **Quais melhorias devem ser priorizadas?** Em ordem de prioridade entre as remanescentes: **(1) [Média]** implementar `5.13` (guard `.db` e `jest.config.db.js`), `5.14` (E2E real sem mock) e `5.16` (branches `AuthProvider`/`adminSession`/`orders`/Segurança); e **(2) [Baixa]** implementar `5.17` (`Audit Dependencies` summary + fallbacks `infra`/`cache`).
8. **Existem riscos que merecem acompanhamento nas próximas auditorias?** Sim: (a) confirmar no primeiro push pós-commit a execução remota do novo gate `Verify Zero Jest Console Noise` no `Lint & Test Coverage Gate` e da telemetria `buildScheduleMeta` no `Load Tests (k6)`; (b) monitorar a normalização da fila do `schedule` de `Load Tests (k6)` (slot de `03/12 04:17 UTC` ainda aguardava criação às `20:57Z`); (c) ajustar o comando externo do host que redireciona `>> logs/diag-actions-cron.log` para `>` ou rotação periódica (evitando novo acúmulo); e (d) acompanhar eventual publicação de avisos `::warning::` do `npm audit --audit-level=high`.

---

## 9. Histórico das auditorias

### Auditoria de 04/11/2026 — 05/11/2026
- **Período analisado:** 29/10/2026 a 05/11/2026
- **Resumo:** Identificado aviso de encerramento de worker no Jest (posteriormente resolvido com cancelamento de timers e unref em polyfills). Criada a suíte de *null tolerance* para APIs administrativas (`null-tolerance.edge.test.js`). Descomissionado o arquivo órfão `jest.setup.js`. Integrada a API REST do GitHub Actions (HTTP 200). Blindagem de acessibilidade e testes do `ImageLightbox`.
- **Situação:** 100% dos pontos resolvidos.

### Auditoria de 09/11/2026 — 11/11/2026
- **Período analisado:** 02/11/2026 a 11/11/2026
- **Resumo:** Auditoria semanal realizada com base em logs locais, histórico de commits e workflows do GitHub Actions. Zero erros ou falhas encontrados. Implementadas as ações do plano de estabilidade e monitoramento contínuo: (1) testes unitários de benchmark (`bench-citacoes.test.js` e `fatosOrchestrator`), (2) diagnóstico híbrido de CI com suporte a contingência local em `npm run diag:actions`, (3) polling resiliente em testes assíncronos de disco (`upload-image-disk.test.js`) e (4) tabela de tendência histórica de performance. 227 suítes e 1.830 testes passando com 100% de sucesso. Gates de qualidade (`knip`, `eslint`, `actionlint`) 100% limpos.
- **Situação:** Projeto estável, melhorias implementadas e sem pendências críticas.

### Auditoria de 16/11/2026
- **Período analisado:** 09/11/2026 a 16/11/2026
- **Resumo:** Auditoria técnica semanal consolidando o ciclo evolutivo do Mercado Pago (Orders API, checkout transparente, reconciliação ativa ADR-0041), preflight de catálogo de modelos e suítes `.db.test.js`. No mesmo ciclo, foram implementados os 3 itens de melhoria identificados (`5.1`–`5.3`): (1) guarda estática de schema drift e validação de colunas SQL `INSERT`/`UPDATE` em `customers.js` e `orders.js` (`schema-sources.test.js`), (2) formatação clara de `ENOENT` como `status: NÃO VERIFICADO` com checagem sintática do preset local em `models:check` (`model-catalog.js`, `check-model-catalog.js`, `check-model-catalog.test.js`), e (3) criação da spec E2E `cypress/e2e/checkout.cy.js` (4 cenários) com atualização de `docs/PROJECT_cypress.md`. Suíte completa com 232 suítes e 1.926 testes passando (8 suítes `.db` / 96 testes ignorados localmente) e todos os gates estáticos 100% limpos.
- **Situação:** Concluída com sucesso e melhorias implementadas (`test-db-coverage.yml` validado em PostgreSQL real nos Runs `#128` e `#129`; `checkout.cy.js` corrigido em `01a4a3f` e bateria Sandbox Mercado Pago fechada em 17–18/11/2026).

### Auditoria de 23/11/2026 — Atualização e Blindagem de 24/11/2026
- **Período analisado:** 16/11/2026 a 23/11/2026 (últimos 7 dias móveis; execução inicial em `ff57a203` e blindagem estrutural anti-recorrência em 24/11/2026)
- **Resumo:** Identificadas 7 ocorrências (`OCOR-2026-11-23-01` a `07`: step `Audit Dependencies` inalcançável em `test-base.yml`, `req.body`/cobertura de `pages/api/auth/login.js`, paginação em `check-github-actions.js`, `35` blocos `act(...)` em `AdminPostsNew`/`useApiFetch`, `4` blocos de navegação jsdom 31 em `csvExport.js`, `8` blocos não silenciados em testes negativos e falta de `[log-meta]`/snapshot) e 7 oportunidades (`5.4` a `5.10`), além da descoberta e correção de deriva real de schema `audit_log` → `activity_logs` em `lib/crud/crud.js:20` e `scripts/validate-schema.js`. Todas as 7 ocorrências e oportunidades `5.4`–`5.10` foram resolvidas até `24/11/2026`, validando `139` execuções remotas via `logs/github-actions-snapshot.json` (`131 success`, `8 failure` históricas superadas em `eaeb298d`/`1793f90f`, 4 workflows verdes em `0ab2716e`), zerando o ruído de console (`47 → 0`) e elevando a suíte para `245` suítes (+`12 .db`), `2.169` testes (+`106 .db`) e `96,46% L / 88,79% B / 95,51% F`.
- **Situação:** Todas as 7 ocorrências e oportunidades `5.1`–`5.10` encerradas; única pendência externa remanescente em `24/11/2026` (execução remota das 4 novas suítes `*.db.test.js` em `test-db-coverage.yml`) confirmada resolvida na auditoria seguinte (`02/12/2026`).

### Auditoria de 02/12/2026 — Atualização, Blindagem e Revalidação de 03/12/2026 (`OCOR-2026-12-02-01` a `05`)
- **Período analisado:** 25/11/2026, 20:38:28 (BRT) a 02/12/2026, 20:38:28 (BRT), com blindagem estrutural anti-recorrência, recaptura online do Actions (`2026-12-03T20:57:37Z`) e revalidação pré-commit em `03/12/2026` sobre `e5a32583`.
- **Resumo:** Auditoria inicial sobre `logs/` e snapshot de `02/12` (`82` runs), seguida de confronto e plano de ação que fechou `OCOR-02`/`5.11` (`lib/api/rate-limit-keys.js`, `rate-limit.js`, `posts.js`, `rate-limit-keys.test.js`), o silenciamento inicial de `OCOR-03` (`customer/orders.test.js`) e `OCOR-05`/`5.12` (`--include-resolved`, `resolvedFailedRunDetails`, `evaluateLocalLogFreshness`, `summarizeCronLogHealth`). Em `03/12`, foi concluída e revalidada a blindagem dos 2 problemas recorrentes: (a) gate fail-closed `check-jest-console-noise.js` + fix em `package.json:38` para aceitar argumento posicional (`-- coverage-output.txt`) + regressão + step bloqueante `Verify Zero Jest Console Noise` (`2>&1`) em `.github/workflows/test-coverage.yml`, remoção de `global.suppressWarnings` de `tests/setup.js` e extensão de `console-no-global-assignment.test.js` (`5.15`); e (b) wrap pós-meia-noite UTC, `medianDelayHours`, `maxScheduleGapHours` (`> 36h`), alerta `total === 0`, `scheduleCadence` no snapshot e telemetria `buildScheduleMeta` em `scripts/summarize-k6-reports.js` (`OCOR-04`). A recaptura online de `03/12T20:57Z` (`91` runs, `0` falhas ativas, todos os `4` workflows verdes) comprovou ao vivo `resolvedFailedRunDetails` (`#220` e `#208`) e o atraso `+23h37m` (`23h36m36s` pós-meia-noite UTC) do Run `#61`; além disso, `logs/diag-actions-cron.log` foi rotacionado localmente (`4 → 1` execução). Suíte final pré-commit em `e5a32583`: **`258` suítes aprovadas (`+14 .db` ignoradas localmente)** / **`2.377` testes aprovados (`+115 .db`)**, cobertura **`96,56% L / 88,18% B / 96,38% F`**, **`0` ruídos** (`test:check-console-noise` sobre `tests-output.log` e `coverage-output.log`) e todos os gates estáticos limpos (`lint`, `lint:chars`, `lint:workflows` / `actionlint 1.7.12`, `knip`, `security:check-sql`, `security:check-credentials`).
- **Situação:** `OCOR-2026-12-02-01`, `02`, `03` e `05` **resolvidos, blindados e validados** (`5.11`, `5.12` e `5.15` encerradas); `OCOR-2026-12-02-04` **mitigada e comprovada ao vivo** (resta apenas observar no CI após o push e no crontab externo do host); seguem abertas `5.13`, `5.14`, `5.16` e `5.17`.
