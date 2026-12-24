# Retorno Semanal — Auditoria Técnica do Projeto Caminhar

## 1. Identificação da auditoria
- **Data e horário da execução:** 24/12/2026, 17:09:41 (BRT) (`2026-12-24T17:09:41-03:00` / `2026-12-24T20:09:41Z`)
- **Período analisado:** 17/12/2026, 17:09:41 (BRT) a 24/12/2026, 17:09:41 (BRT) (últimos 7 dias móveis exatos — `2026-12-17T20:09:41Z` a `2026-12-24T20:09:41Z`).
  - *Nota de continuidade:* a auditoria semanal anterior registrada neste arquivo cobriu `03/12`–`10/12/2026` (com fechamentos e monitoramentos pós-auditoria em `11–12/12/2026`). Eventos anteriores a `17/12/2026 17:09:41 BRT` não foram incluídos como ocorrências desta janela (referenciados apenas para rastreabilidade histórica e acompanhamento de recorrência).
- **Fontes consultadas:**
  - **Logs locais em `/home/gus/projetos/Caminhar/logs/` (`5` arquivos, todos com timestamps internos dentro da janela móvel de 7 dias e alinhados ao `HEAD` `2d394a6b`):**
    1. `logs/tests-output.log` (`291.213` bytes, `4.790` linhas; `[log-meta]` `started_at=2026-12-24T20:02:15.796Z`, `finished_at=2026-12-24T20:02:53.076Z`, `duration_ms=37280`, `Time: 36.499 s`, `exit_code=0`, `git_sha=2d394a6b`, `command="jest"`, validando `276/276` suítes jsdom, `2.678/2.678` testes, `6/6` snapshots, `0` skipped e `0` ruídos bloqueantes de `console.error`/`console.warn`/`act`/`jsdom_nav`; observação informativa de `185` ocorrências de `console.log`, com `184` blocos oriundos de `5` scripts CLI sob teste).
    2. `logs/coverage-output.log` (`338.485` bytes, `4.994` linhas; `[log-meta]` `started_at=2026-12-24T20:03:30.605Z`, `finished_at=2026-12-24T20:05:37.434Z`, `duration_ms=126829`, `Time: 126.258 s`, `exit_code=0`, `git_sha=2d394a6b`, `command="jest --coverage --maxWorkers=2"`, `276/276` suítes / `2.678/2.678` testes, `6/6` snapshots, `0` skipped, cobertura **`98,37%` Stmts/Lines | `90,86%` Branch | `98,14%` Funcs**, `0` ruídos bloqueantes, `185` ocorrências de `console.log`).
    3. `logs/eslint.log` (`160` bytes, `2` linhas `[log-meta]`; `started_at=2026-12-24T20:07:22.402Z`, `finished_at=2026-12-24T20:07:31.024Z`, `duration_ms=8622`, `exit_code=0`, `git_sha=2d394a6b`, `command="eslint ."`, `0` erros e `0` avisos).
    4. `logs/github-actions-snapshot.json` (`42.257` bytes, `1.272` linhas; `schemaVersion: 1`, `repo: caminhar-deus/Caminhar`, `capturedAt: 2026-12-24T20:07:39.391Z` — idade `~2 min` / `0,0h`, `windowSince: 2026-12-17T20:07:33.455Z`, `totalCount: 83`, `pagesFetched: 1`, `truncated: false`, **`76` execuções** todas estritamente dentro de `2026-12-17T20:09:41Z`–`2026-12-24T20:09:41Z`: `75 success`, `1 failure` histórica superada, `0` falhas ativas).
    5. `logs/diag-actions-cron.log` (`13.969` bytes, `211` linhas; contém `1` execução única limpa de `2026-12-24T20:07:33.455Z`, confirmando manutenção da sobrescrita `>` no host).
  - **GitHub Actions (`https://github.com/caminhar-deus/Caminhar/actions`):** inspecionado via `logs/github-actions-snapshot.json` (`node scripts/diagnostics/check-github-actions.js --from-snapshot logs/github-actions-snapshot.json --include-resolved --window=now` + conferência direta de todos os `76` runs no JSON), definições dos workflows `.github/workflows/{test-coverage,test-db-coverage,e2e,load-tests}.yml` e scripts em `scripts/diagnostics/`.
  - **Verificadores estáticos executados ao vivo em modo somente-leitura em `24/12/2026` (`HEAD` `2d394a6b`):** `npm run lint` (`0` erros/avisos), `npm run lint:chars` (`882` arquivos, `0` erros), `npm run lint:workflows` (`actionlint 1.7.12` do cache local, `0` erros), `npm run knip` (`0` issues), `npm run security:check-sql` (`284` arquivos `.js`, `0` vulnerabilidades), `npm run security:check-credentials` (`119` arquivos `.js`/`.mjs`, `0` credenciais), `npm run test:check-console-noise` em `logs/tests-output.log` e `logs/coverage-output.log` (`0` ruídos bloqueantes em ambos), `node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log` (`276/276` suítes, `2.678/2.678` testes, `0` skips) e `npm run models:check` (saída `2`, `status: NÃO VERIFICADO` por `spawnSync opencode ENOENT`, preset `zen` válido com `6` modelos e `1` reserva).
  - **Histórico Git na branch `main`:** **`26` commits** dentro da janela exata (`353e95b2` de `18/12/2026 14:24:35 BRT` até `2d394a6b` de `24/12/2026 16:54:52 BRT`), correspondendo a `23` pushes distintos (`3` commits agrupados em pushes seguintes).
  - **Documentação e código investigados de forma direcionada:** `AGENTS.md`, `docs/ARQUITETURA_SITE_PUBLICO.md` (`2026-12-23`), `docs/ARQUITETURA_SITE_PRIVADO.md` (`2026-12-23`), `docs/retorno_da_semana.md` (auditorias anteriores preservadas), `CHANGELOG.md`, `docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md`, `package.json`, `jest.config.js`, `jest.config.db.js`, e os arquivos listados na Seção 4.
  - **Limitações registradas na coleta:**
    1. **Acesso direto ao vivo a `api.github.com` bloqueado no sandbox (`EAI_AGAIN`) e `gh` CLI sem autenticação:** a fonte remota foi integralmente coberta pelo snapshot pré-coletado `logs/github-actions-snapshot.json` (`capturedAt: 2026-12-24T20:07:39.391Z`, idade `~2 min`, `pagesFetched: 1`, `truncated: false`, alinhado ao `HEAD` `2d394a6b`), permanecendo indisponíveis os logs brutos e `$GITHUB_STEP_SUMMARY`/artifacts dos runs aprovados (como a tabela de `Audit Dependencies` no job `lint` e `reports/k6-summaries/summary.md` no artifact `k6-load-test-reports`).
    2. **Daemon Docker parado no ambiente local (`unix:///var/run/docker.sock` indisponível):** as `14` suítes `*.db.test.js` (`120` testes) e os `12` specs Cypress (`52` cenários) não foram reexecutados localmente nesta auditoria somente-leitura (validados remotamente na CI até `2d394a6b`).
    3. **Ausência do CLI `opencode` no host:** `npm run models:check` retorna código `2` (`status: NÃO VERIFICADO`), sem consulta ao catálogo vivo.
    4. **Gateways externos mockados:** fluxos de Mercado Pago, Google JWKS e webhooks seguem validados na suíte automatizada com mocks offline.
- **Situação geral da auditoria:** **Concluída para a janela móvel de 7 dias (`17/12`–`24/12/2026`, `HEAD` `2d394a6b`), em modo estritamente somente-leitura (nenhum arquivo de código, configuração, teste ou workflow foi alterado).**
  - **Saúde atual (`24/12/2026`, `2d394a6b`):** **100% verde nos 4 workflows do GitHub Actions** (`76` runs na janela: `75 success`, `1 failure` histórica `#294` resolvida em `26 min`, `0` falhas ativas, `25` runs consecutivos verdes desde `#294`); **`276/276` suítes jsdom / `2.678/2.678` testes** (`6/6` snapshots, `0` skipped, `0` ruídos bloqueantes, cobertura **`98,37%` Stmts/Lines | `90,86%` Branch | `98,14%` Funcs**); **`14/14` suítes / `120` testes em PostgreSQL real** (`23/23` verdes na CI); **`12` specs / `52` cenários Cypress** (`22/23` verdes na CI, `8/8` seguidos após `#294`); **`7/7` `Load Tests (k6)` verdes** com estabilização expressiva do atraso (`+5h49m`–`+7h37m`, mediana `+7,26h`, `0` slots omitidos, `0` alertas no [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md)); e **todos os verificadores estáticos limpos**.
  - **Balanço da semana:** **`4` ocorrências catalogadas** (`0` Críticas, `0` Altas, `2` Médias, `2` Baixas — sendo `1` erro histórico já resolvido na CI, `1` recorrência mitigada de infraestrutura externa, `1` aviso de governança de processo e `1` aviso informativo de higiene de logs) e **`7` novas oportunidades técnicas de melhoria (`5.24`–`5.30`)** (`2` Altas, `3` Médias, `2` Baixas), preservando integralmente o registro histórico de `5.1`–`5.23`.

---

## 2. Resumo executivo
- **Principais ocorrências (`4` catalogadas na janela `17/12`–`24/12/2026`):**
  1. **`OCOR-2026-12-24-01` (RESOLVIDO em `23/12/2026` — Baixa — CI / E2E):** `E2E Isolated (Cypress)` **Run `#294`** (`ID 51417834521`, `fd766e6c`) falhou em `cypress/e2e/dicas.cy.js:24` (`Expected to find content: 'Dica do fixture (um)' within the selector: 'h4'`) após `components/Features/Testimonials/index.js` ajustar o heading do autor para `<h3>` (`C4-M01`) sem reexecução local do Cypress (Docker parado); corrigido em `26 min` no commit `606be80e` (Run `#295` `success`, `8/8` execuções E2E verdes desde então).
  2. **`OCOR-2026-12-24-02` (RECORRÊNCIA MITIGADA / ESTABILIZADA — Média — Infraestrutura / Cron k6):** reincidência mitigada de `OCOR-2026-12-02-04` / `OCOR-2026-12-10-03`. Os `7/7` runs `schedule` (`#77`–`#83`) concluíram `success`, com `0` slots omitidos, `escalationDetected: false` e `warnings: []`, reduzindo o atraso de `+11,23h` (mediana anterior) / `+16,68h` (máx) para **`+7,26h` mediana / `+7,61h` máx** (`+5h49m`–`+7h37m`, maior intervalo `25,71h`); critérios de revisão do [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md) não atingidos.
  3. **`OCOR-2026-12-24-03` (ATIVO / AVISO DE GOVERNANÇA — Média — Processo de Entrega / CI):** abertura de `2` micro-commits exclusivos pós-CI após a atualização normativa de `AGENTS.md` §7.6 (`22/12`, `1891e6b3`) — `9dc072b0` (`23/12 17:02 BRT`, anexando Run IDs em `CHANGELOG.md`/docs) e `bc772493` (`23/12 23:35 BRT`, anexando Run IDs em `docs/melhoria_design.md`/docs) — disparando `6` runs redundantes na CI (padrão também observado antes do endurecimento da regra em `b2c5c60b` e `1c34ac5d`).
  4. **`OCOR-2026-12-24-04` (ATIVO / HIGIENE DE LOGS — Baixa — Testes Locais):** `185` ocorrências de `console.log` (`184` blocos emitidos por `5` scripts CLI sob teste: `clean-orphaned-images.js` `92`, `reset-db.js` `33`, `seed-settings.js` `27`, `backup.js` `27`, `seed-posts.js` `5`) em `logs/tests-output.log` e `logs/coverage-output.log` (`~629 KB` somados); não configura erro nem viola `check-jest-console-noise.js`, mas gera ruído visual entre workers paralelos.
- **Processos com resultados satisfatórios:**
  - `Lint & Test Coverage Gate` (`23/23` `success`), `Test Coverage Gate (banco real)` (`23/23` `success`, `14` suítes `.db` / `120` testes), `E2E Isolated (Cypress)` (`22/23`, `8/8` consecutivos após `#294`, `12` specs / `52` cenários) e `Load Tests (k6)` (`7/7` `success`, `0` alertas).
  - Suíte jsdom (`276/276` suítes, `2.678/2.678` testes, `6/6` snapshots, `98,37% L / 90,86% B / 98,14% F`, `0` skips, `0` ruídos bloqueantes), verificadores estáticos (`eslint`, `lint:chars` em `882` arquivos, `actionlint 1.7.12`, `knip`, `security:check-sql` em `284` arquivos, `security:check-credentials` em `119` arquivos) e sobrescrita limpa de `logs/diag-actions-cron.log`.
- **Principais oportunidades de melhoria (`7` novas propostas `5.24`–`5.30`):**
  - **[Alta] `5.24`:** Cobertura dos blocos anti-SSRF IPv6 (`L110-120`), leitor streaming `2 MB` (`L200-218`) e limites/anti-bot de redirect (`L250-263`) em `pages/api/admin/fetch-ml.js` (`90,09%` L, menor entre `pages/api/admin/*`).
  - **[Alta] `5.25`:** Correção da coerção silenciosa de strings inválidas/negativos (`"abc"`, `-5`) para `0` em `stock` e `shipping_cost` no `PUT` parcial de `pages/api/admin/internal-products.js` e cobertura de `updateShippingCostSchema` (`L65-66`, queda de `100%` para `99,22%` L / folga `+1,22 pp`).
  - **[Média] `5.26`, `5.27`, `5.28`, `5.29`:** Teste em PostgreSQL real para o advisory lock `724001336` em `lib/maintenance/expire-orders.js` + inclusão de `lib/maintenance/**/*.js` em `jest.config.db.js` (`5.26`); inclusão de `pages/entrar.js`, `pages/admin.js` e `pages/login.js` em `collectCoverageFrom` + reforço de margem Branch de `pages/checkout/[id].js` (`82,56%`, `+2,56 pp`) (`5.27`); cobertura de `hooks/useAdminCrud.js` (`toggleField` `L310-352`, `75%` B), `components/Admin/AdminCategories.js` (`66,66%` B), `pages/api/dicas.js` (`429`), `lib/domain/videos.js` (rollback reorder) e E2E para `googleNonce` e `X-Meli-Session-Id` (`5.28`); aderência à regra `AGENTS.md` §7.6 (sem micro-commits pós-CI), checklist de seletores de heading em `cypress/e2e/` e upload do artifact `npm-audit-report.json` em `test-coverage.yml` (`5.29`).
  - **[Baixa] `5.30`:** Silenciamento limpo de `console.log` nas `5` suítes unitárias de scripts CLI e aviso informativo opcional para atrasos moderados (`6h–12h`) em `evaluateScheduledWorkflowCadence`.

---

## 3. Erros e ocorrências identificadas

### 3.1. Categoria: CI / Workflows do GitHub Actions

#### `OCOR-2026-12-24-01` — Falha histórica no `E2E Isolated (Cypress)` (Run `#294`) por seletor `h4` defasado em `dicas.cy.js`
- **Status:** **RESOLVIDO em `23/12/2026` (corrigido em `26 min` no commit `606be80e` e superado por `8/8` execuções E2E consecutivas verdes)**
- **Identificação:** `OCOR-2026-12-24-01`
- **Natureza:** Erro confirmado (deriva de seletor E2E após refatoração de acessibilidade/heading)
- **Fonte:** `logs/github-actions-snapshot.json` (`resolvedFailedRunDetails`, Run `#294` / ID `51417834521`), `git show fd766e6c -- components/Features/Testimonials/`, `git show 606be80e -- cypress/` e `CHANGELOG.md`.
- **Data:** `23/12/2026, 19:22:18Z` (`16:22:18 BRT`, falha no Run `#294`, SHA `fd766e6c`) | `23/12/2026, 19:48:47Z` (`16:48:47 BRT`, corrigido no Run `#295` / ID `51423112712`, SHA `606be80e`).
- **Processo envolvido:** Workflow `E2E Isolated (Cypress)` (`.github/workflows/e2e.yml`, job `🧪 E2E isolado (Cypress + Testcontainers)`, step `#6` `Run E2E Isolated`).
- **Descrição:** O commit `fd766e6c` (*"ATT - DS-11 a PR-12 and Investigação"*) alterou a tag do autor em `components/Features/Testimonials/index.js` de `<h4 className={styles['dica-name']}>` para `<h3 className={styles['dica-name']}>` para corrigir a hierarquia de headings (`C4-M01`), mas não atualizou o seletor correspondente em `cypress/e2e/dicas.cy.js:24`. Com o Docker local parado durante a rodada, o spec não pôde ser reexecutado localmente antes do push e reprovou na CI.
- **Evidências:**
  - `logs/github-actions-snapshot.json`: `AssertionError: Timed out retrying after 10000ms: Expected to find content: 'Dica do fixture (um)' within the selector: 'h4' but never did.` (`exit code 1`).
  - `git show 606be80e -- cypress/`: troca de `cy.contains('h4', dica.name)` para `cy.contains('h3', dica.name)` em `cypress/e2e/dicas.cy.js:24`.
  - Runs `#295` (`51423112712`) a `#302` (`51656919367`) todos `success`.
- **Arquivos relacionados:** `components/Features/Testimonials/index.js`, `cypress/e2e/dicas.cy.js`, `.github/workflows/e2e.yml`.
- **Diagnóstico:** Acoplamento entre tag semântica de heading e seletor CSS/tag literal no Cypress, combinado com a ausência de varredura de consumidores em `cypress/e2e/` quando o daemon Docker está indisponível localmente.
- **Impacto:** Baixo — bloqueio pontual de `26 min` no gate E2E da `main` em `23/12`, sem impacto nos demais gates (`#300` Lint & Coverage e `#285` DB passaram) nem em produção.
- **Prioridade:** **Baixa**.
- **Recomendação:** Correção já aplicada em `606be80e`. Como prevenção contra recorrência, adotar checklist explícito de varredura de seletores de heading em `cypress/e2e/` (onde há `34` seletores acoplados a `h1`–`h3`) sempre que tags de título forem alteradas (ver `5.29`).

#### `OCOR-2026-12-24-02` — Atraso residual estabilizado no disparo `schedule` de `Load Tests (k6)` (`+5h49m`–`+7h37m`, `0` alertas)
- **Status:** **MITIGADO / ESTABILIZADO (monitoramento contínuo ativo via [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md); critérios de revisão não atingidos)**
- **Identificação:** `OCOR-2026-12-24-02` *(recorrência mitigada de `OCOR-2026-12-02-04` e `OCOR-2026-12-10-03`)*
- **Natureza:** Problema recorrente / Aviso operacional (infraestrutura externa do GitHub Actions)
- **Fonte:** `logs/github-actions-snapshot.json` (`scheduleCadence`, Runs `#77`–`#83`), `logs/diag-actions-cron.log` e `.github/workflows/load-tests.yml`.
- **Data:** `18/12/2026` a `24/12/2026` (`UTC`).
- **Processo envolvido:** Execução diária automatizada dos scripts de carga e segurança k6 (`.github/workflows/load-tests.yml`, `cron: '17 4 * * *'`).
- **Descrição:** Todos os `7` disparos `schedule` da janela (`#77`–`#83`) concluíram `success` sem omissões de slot (`missedScheduleSlots: []`) e sem escalada monotônica (`escalationDetected: false`, `consecutiveDelayIncreases: 1`, `warnings: []`). Em comparação com a semana auditada anteriormente (`03/12`–`10/12`, mediana `+11,23h` e pico `+16,68h` em `#69`), o atraso sobre `04:17 UTC` **recuou e estabilizou** na faixa de **`+5h49m` (`#78`) a `+7h37m` (`#80`)**, com mediana **`+7,26h`** e maior intervalo entre schedules **`25,71h`**, trazendo a execução para `07:05`–`08:53 BRT`.
- **Evidências:** `logs/github-actions-snapshot.json` (`maxDelayHours: 7.6130555555555555`, `medianDelayHours: 7.255833333333333`, `maxScheduleGapHours: 25.706944444444446`, `missedScheduleSlots: []`, `warnings: []`) e saída de `check-github-actions.js --from-snapshot` (`⏱️ Cadência (Load Tests (k6)): 7 schedule | 0 manual | atraso mediana +7.3h | máx +7.6h | maior intervalo 25.7h | tendência +6.3h → +7.3h (1 aumento(s) consecutivo(s)) | slots omitidos: 0`).
- **Arquivos relacionados:** `.github/workflows/load-tests.yml`, `scripts/diagnostics/github-actions-helper.js`, `scripts/diagnostics/check-github-actions.js`, `docs/adr/0061-k6-schedule-policy-and-cadence-observability.md`.
- **Diagnóstico:** Atraso inerente à fila externa do agendador `schedule` do GitHub Actions (`created_at` já nasce horas após `04:17 UTC`), sem relação com o código da aplicação ou `concurrency`. A faixa `5,8h–7,6h` está abaixo do limiar de alerta atual (`highDelayHours = 12`).
- **Impacto:** Médio (latente) — embora todos os `7/7` runs tenham concluído verdes e dentro da janela diária sem perda de slot, o agendamento continua sem garantir execução de madrugada (`01:17 BRT`).
- **Prioridade:** **Média**.
- **Recomendação:** Manter `cron: '17 4 * * *'`, a contingência manual `workflow_dispatch` e os critérios objetivos do [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md) (`>= 2` slots omitidos em `14` dias ou apagão `> 48h`). Avaliar opcionalmente aviso informativo separado para atraso moderado (`6h–12h`, ver `5.30`).

---

### 3.2. Categoria: Governança de Processo e Pipeline de Entrega

#### `OCOR-2026-12-24-03` — Micro-commits exclusivos pós-CI após atualização normativa de `AGENTS.md` §7.6
- **Status:** **ATIVO (aviso de governança de processo — sem impacto em runtime)**
- **Identificação:** `OCOR-2026-12-24-03`
- **Natureza:** Aviso ou comportamento suspeito (reincidência de padrão contra regra interna do projeto)
- **Fonte:** `git log --since="2026-12-17T20:09:41Z"`, `git show 9dc072b0 bc772493 1c34ac5d b2c5c60b`, `logs/github-actions-snapshot.json` e `AGENTS.md` §7.6.
- **Data:** `23/12/2026, 17:02:55 BRT` (`9dc072b0`) e `23/12/2026, 23:35:05 BRT` (`bc772493`); anteriormente na janela (antes da regra de `22/12`), `19/12/2026 21:15:17 BRT` (`b2c5c60b`) e `20/12/2026 22:50:28 BRT` (`1c34ac5d`).
- **Processo envolvido:** Fluxo de registro pós-CI e acionamento dos 3 workflows de `push` na branch `main`.
- **Descrição:** Em `22/12/2026` (`1891e6b3`), `AGENTS.md` §7.6 formalizou a diretriz *"nunca abrir commit exclusivo pós-CI só para anexar Run IDs no `CHANGELOG.md`"* (evidências e Run IDs devem permanecer em `logs/github-actions-snapshot.json`). Ainda assim, em `23/12/2026` ocorreram dois micro-commits exclusivos pós-CI para anexar Run IDs/resultados em documentação: `9dc072b0` (`CHANGELOG.md`, `PROJECT_cypress.md`, `PROJECT_tests.md`, `melhoria_design.md`) e `bc772493` (`PROJECT_cypress.md`, `PROJECT_tests.md`, `melhoria_design.md`), disparando `6` execuções redundantes na CI (`#287/#296/#302` e `#292/#301/#307`, com Docker/Testcontainers/Cypress completos).
- **Evidências:** `git show --stat 9dc072b0 bc772493` (exclusivamente markdown de docs/`CHANGELOG.md` com Run IDs) e entradas correspondentes em `logs/github-actions-snapshot.json`.
- **Arquivos relacionados:** `AGENTS.md` (§7.6), `CHANGELOG.md`, `docs/melhoria_design.md`, `docs/PROJECT_cypress.md`, `docs/PROJECT_tests.md`.
- **Diagnóstico:** Hábito operacional de registrar confirmação remota no mesmo documento em um push separado, sem `[skip ci]` nem agrupamento no próximo commit funcional.
- **Impacto:** Médio (eficiência de CI e ruído no histórico Git) — consumo desnecessário de `6` execuções completas pós-`22/12` (ou `12` na janela inteira contando `b2c5c60b` e `1c34ac5d`), sem impacto na integridade do sistema.
- **Prioridade:** **Média**.
- **Recomendação:** Reforçar a aderência a `AGENTS.md` §7.6 (manter Run IDs apenas em `logs/github-actions-snapshot.json` ou incluir eventual nota documental no próximo commit funcional) — ver `5.29`.

---

### 3.3. Categoria: Higiene de Logs Locais de Testes

#### `OCOR-2026-12-24-04` — Emissão de `185` ocorrências de `console.log` (`184` blocos de `5` scripts CLI) nos logs Jest locais
- **Status:** **ATIVO (informativo — não é erro e não bloqueia nenhum gate)**
- **Identificação:** `OCOR-2026-12-24-04`
- **Natureza:** Aviso ou comportamento suspeito (higiene/legibilidade de logs)
- **Fonte:** Varredura direta de `logs/tests-output.log` e `logs/coverage-output.log` + verificação de `npm run test:check-console-noise`.
- **Data:** `24/12/2026, 20:02:15Z`–`20:05:37Z` (`git_sha=2d394a6b`).
- **Processo envolvido:** Execução local da suíte Jest (`npm run test:log` e `npm run test:coverage:log`).
- **Descrição:** Embora `check-jest-console-noise.js` aprove ambos os logs com zero ruídos bloqueantes (`console.error=0`, `console.warn=0`, `act=0`, `jsdom_nav=0`), os testes de `5` scripts CLI imprimem `184` blocos `console.log` reais (total de `185` linhas contendo `console.log` em cada log), intercalando mensagens de execução em português com o resultado de suítes paralelas e inflando `logs/tests-output.log` (`291 KB`) e `logs/coverage-output.log` (`338 KB`).
- **Evidências:** Contagem agrupada por origem em `logs/tests-output.log`: `scripts/clean-orphaned-images.js` (`92`), `scripts/reset-db.js` (`33`), `scripts/seed-settings.js` (`27`), `scripts/backup.js` (`27`) e `scripts/seed-posts.js` (`5`).
- **Arquivos relacionados:** `scripts/clean-orphaned-images.js`, `scripts/reset-db.js`, `scripts/seed-settings.js`, `scripts/backup.js`, `scripts/seed-posts.js` e suas respectivas suítes unitárias em `tests/unit/`.
- **Diagnóstico:** As suítes unitárias desses scripts de manutenção não aplicam `jest.spyOn(console, 'log').mockImplementation(() => {})` (restaurado no `afterEach`), deixando a saída informativa padrão dos CLIs vazar para o stdout do Jest.
- **Impacto:** Baixo — reduz a legibilidade de logs locais e aumenta o tamanho dos artefatos de texto; não mascara erros nem afeta produção.
- **Prioridade:** **Baixa**.
- **Recomendação:** Silenciar `console.log` localmente via `spyOn` restaurado nas `5` suítes afetadas (mantendo intacta a saída real do CLI fora dos testes) — ver `5.30`.

---

### 3.4. Acompanhamento de Ocorrências de Auditorias Anteriores

| ID Anterior | Assunto Original | Situação na Auditoria Anterior (10/12–12/12/2026) | Situação na Janela Atual (17/12/2026–24/12/2026) |
|---|---|---|---|
| `OCOR-2026-12-10-01` | Falha Run `#231` (Knip / `throw` top-level em `cypress.config.js`) | Resolvido em `04/12` (`a278f819`) | **Sem nova ocorrência no período** (`npm run knip` `0` issues; `Lint & Test Coverage Gate` `23/23` `success`). |
| `OCOR-2026-12-10-02` | Falha Run `#219` (`admin_public_sync`/`customer_products_real`) | Resolvido em `03/12` (`a36c584e`) | **Sem nova ocorrência no período** (única falha E2E da semana foi `OCOR-2026-12-24-01` em `dicas.cy.js`). |
| `OCOR-2026-12-10-03` | Atraso progressivo `schedule` k6 (`+1h00m` → `+16h41m`) e omissão `03/12` | Mitigado/blindado em `10/12` ([ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md)); `#70` `+15h26m` | **Evoluiu para `OCOR-2026-12-24-02` (estabilizado):** `7/7` `success`, atraso reduzido para `+5h49m`–`+7h37m` (mediana `+7,26h`), `0` slots omitidos e `0` alertas. |
| `OCOR-2026-12-10-04` | Extração não-Jest + janela `--from-snapshot` em `check-github-actions.js` | Resolvido em `11/12` (`5.19`) | **Sem nova ocorrência no período** (diagnóstico `--from-snapshot --window=now` extraiu integralmente o `AssertionError` de Cypress do Run `#294`). |
| `OCOR-2026-12-10-05` | Deriva textual no comentário PR em `test-coverage.yml` | Resolvido em `11/12` (`5.18`) | **Sem nova ocorrência no período** (step segue lendo `jest.config.js` dinamicamente + `Verify Zero Skipped Tests` jsdom ativo). |
| `OCOR-2026-12-02-01`–`05` | ESLint `#208`, `rate-limit.js`, `console.error`, cron k6, rotação `diag-actions-cron.log` | `01–03, 05` resolvidos; `04` recorreu como `12-10-03` | **Sem nova ocorrência em `01`, `02`, `03` e `05`** (`diag-actions-cron.log` com `1` run / `13.969` B; `0` ruídos bloqueantes); `04` segue acompanhado como `OCOR-2026-12-24-02`. |
| `AVISO-01-MODELS-CHECK` | Ausência do binário `opencode` fora do host OpenCode | Saída `2` (`status: NÃO VERIFICADO`) | **Comportamento mantido sem regressões** (saída `2`, `status: NÃO VERIFICADO` em `24/12`; preset `zen` válido com `6` modelos e `1` reserva). |
| `OCOR-2026-11-23-01`–`07` | Ciclo anterior (`act`, jsdom nav, `Audit Dependencies`, paginação, `login.js`, ruído, `[log-meta]`) | Sem novas ocorrências | **Sem novas ocorrências no período** (guards e `[log-meta]` permaneceram operacionais em `2d394a6b`). |

---

## 4. Análise dos processos e testes existentes
- **Processos analisados na janela (`17/12/2026` a `24/12/2026`, `HEAD` `2d394a6b`):**
  - **Suíte unitária e de integração em jsdom (`logs/tests-output.log` e `logs/coverage-output.log` de `24/12/2026 20:02Z`–`20:05Z`, `sha=2d394a6b`, `exit_code=0`):**
    - **`276/276` suítes aprovadas** (`0` falhas, `0` skipped), **`2.678/2.678` testes aprovados**, **`6/6` snapshots aprovados**;
    - Tempo de execução: **`36,499 s`** (`jest`) e **`126,258 s`** (`jest --coverage --maxWorkers=2`);
    - Cobertura agregada medida: **`98,37% Stmts | 90,86% Branch | 98,14% Funcs | 98,37% Lines`** (acima do piso global `95 / 87 / 94 / 95` do [ADR-0060](adr/0060-gates-de-cobertura-por-arquivo-e-suite-de-banco.md));
    - Ruído de console bloqueante em ambos os logs: **`0` `console.error`**, **`0` `console.warn`**, **`0` `act(...)`**, **`0` `jsdom_nav`** (`185` ocorrências de `console.log` — `OCOR-2026-12-24-04`);
    - Crescimento desde `12/12/2026`: **`+4` suítes jsdom** (`272 → 276`), **`+121` testes jsdom** (`2.557 → 2.678`), **`+0,13 pp` Lines/Stmts**, **`+0,24 pp` Branch**, **`+0,35 pp` Funcs**, além da expansão de `tests/unit/tests-hygiene/css-tokens.test.js` para **`23` invariantes** (incluindo guarda de hexes e fallbacks CSS-in-JS em `2d394a6b`).
  - **Suíte com PostgreSQL real via Testcontainers (`jest.config.db.js` + `14` arquivos `tests/integration/domain/*.db.test.js`):** não executada localmente nesta auditoria devido ao daemon Docker parado (`unix:///var/run/docker.sock`); validada remotamente em `.github/workflows/test-db-coverage.yml` com **`23/23` execuções `success`** na janela, **`120` testes** (`+1` desde `12/12` — `customers.db.test.js` em `eaef63c2` para `google_linked`/`has_password`; `orders.db.test.js` em `12` testes). Cobertura física de tabelas de `EXPECTED_SCHEMA` (`19` tabelas): `tags` e `post_tags` permanecem com `0` referências em `*.db.test.js`, e `lib/maintenance/` não integra `collectCoverageFrom` de `jest.config.db.js` (`5.26`).
  - **Suíte E2E Cypress (`.github/workflows/e2e.yml`):** **`12` specs / `52` cenários** (`+1` cenário em `design_responsive_a11y.cy.js`, Chrome for Testing `158`); não executada localmente por Docker parado; validada remotamente com **`22/23` execuções `success`** (única falha histórica foi `#294` em `23/12`, corrigida em `606be80e`, seguida de `8/8` greens).
  - **Verificadores estáticos executados ao vivo em `24/12/2026` (`2d394a6b`):** `npm run lint` (`0` erros/avisos), `npm run lint:chars` (`882` arquivos, `0` erros), `npm run lint:workflows` (`actionlint 1.7.12`, `0` erros), `npm run knip` (`0` issues), `npm run security:check-sql` (`284` arquivos `.js`, `0` vulnerabilidades), `npm run security:check-credentials` (`119` arquivos `.js`/`.mjs`, `0` credenciais), `npm run test:check-console-noise` (`0` ruídos bloqueantes em ambos os logs) e `check-db-suites-ran.js --mode=jsdom` (`276/276` suítes, `2.678/2.678` testes, `0` skips).
  - **Preflight de modelos (`npm run models:check`):** código `2`, `status: NÃO VERIFICADO` (`spawnSync opencode ENOENT`; preset `zen` sintaticamente válido com `6` modelos e `1` reserva).
  - **Aviso lateral conhecido em desenvolvimento (`_clientMiddlewareManifest.js`, Next.js `16.5.3`):** investigado e documentado em `23/12/2026` (`8958e505` / [ADR-0067](adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md)). Trata-se de comportamento interno do handler virtual de `next dev` (que serve `_clientMiddlewareManifest.js` como `application/json` enquanto o HTML o declara como `<script>`). O bloqueio é inerte em dev (`page-loader` busca `_devMiddlewareManifest.json`; em produção o arquivo é JS real), e `X-Content-Type-Options: nosniff` global foi mantido e travado por `tests/unit/next.config.test.js`.

### Consolidação das Execuções Remotas do GitHub Actions (Janela `2026-12-17T20:09:41Z` – `2026-12-24T20:09:41Z` | Snapshot `2026-12-24T20:07:39.391Z`)

| Workflow | Total (7d) | Sucesso | Falhas | Eventos | Último Run Validado | Status Atual (`2d394a6b` / `bc772493`) |
|---|---|---|---|---|---|---|
| `Test Coverage Gate (banco real)` (`test-db-coverage.yml`) | 23 | 23 | 0 | `23 push` | **Run `#293`** (`ID: 51656919350`, `2026-12-24T19:55:49Z`) | **Verde (`success`)** — 14 `.db` / 120 testes |
| `Lint & Test Coverage Gate` (`test-coverage.yml`) | 23 | 23 | 0 | `23 push` | **Run `#308`** (`ID: 51656919376`, `2026-12-24T19:55:49Z`) | **Verde (`success`)** |
| `E2E Isolated (Cypress)` (`e2e.yml`) | 23 | 22 | 1 (`#294` superada em 26 min) | `23 push` | **Run `#302`** (`ID: 51656919367`, `2026-12-24T19:55:49Z`) | **Verde (`success`)** — 12 specs / 52 cenários |
| `Load Tests (k6)` (`load-tests.yml`) | 7 | 7 | 0 | `7 schedule` | **Run `#83`** (`ID: 51576495441`, `bc772493`, `2026-12-24T11:34:51Z`) | **Verde (`success`)** — `+7h18m`, `0` alertas |
| **Total agregado (17/12–24/12)** | **76** | **75** | **1 (histórica)** | **25 runs consecutivos verdes desde `#294` (`23/12 19:22Z`)** | **`#293`/`#308`/`#302` (`2d394a6b`)** | **0 falhas ativas** |

### Pontualidade das Execuções de `Load Tests (k6)` (Janela `17/12–24/12` — `cron: '17 4 * * *'`)

| Run | ID | Evento | Commit | Criação (`created_at` UTC) | Atraso vs `04:17 UTC` | Intervalo entre Schedules | Conclusão |
|---|---|---|---|---|---|---|---|
| `#77` | `50277525945` | `schedule` | `88e47833` | `2026-12-18T10:36:13Z` | `+6h19m` (`6,32h`) | Início da janela | `success` |
| `#78` | `50474224483` | `schedule` | `88e47833` | `2026-12-19T10:05:44Z` | **`+5h49m`** (`5,81h`) | `23,49h` | `success` |
| `#79` | `50611776668` | `schedule` | `63764a63` | `2026-12-20T10:11:22Z` | `+5h54m` (`5,91h`) | `24,09h` | `success` |
| `#80` | `50794787877` | `schedule` | `1c34ac5d` | `2026-12-21T11:53:47Z` | **`+7h37m`** (`7,61h`) | **`25,71h`** | `success` |
| `#81` | `51048372947` | `schedule` | `4b1f53ff` | `2026-12-22T11:41:17Z` | `+7h24m` (`7,40h`) | `23,79h` | `success` |
| `#82` | `51321731908` | `schedule` | `4d19f747` | `2026-12-23T11:32:21Z` | `+7h15m` (`7,26h`) | `23,85h` | `success` |
| `#83` | `51576495441` | `schedule` | `bc772493` | `2026-12-24T11:34:51Z` | `+7h18m` (`7,30h`) | `24,04h` | `success` |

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
| **02/12/2026 (Auditoria Inicial — `4368c67d`/`90b7e1d9`)** | 256 suítes (+14 `.db`) | 2.361 testes (+115 `.db`) | ~35,9 s (unit) / ~133,1 s (`--coverage --maxWorkers=2`) | 100% limpos | Cobertura 96,44% L / 88,01% B / 96,37% F; 82 runs CI (81 OK, 1 falha histórica `#208` superada, 4 workflows verdes em `90b7e1d9`); 1 `console.error` (`customer/orders.test.js`); bug em `rate-limit.js`; atrasos/omissão do cron k6 |
| **02/12/2026 (Pós-Plano de Ação — `90b7e1d9`)** | 257 suítes (+14 `.db`) | 2.371 testes (+115 `.db`) | ~59,8 s (unit) / ~193,3 s (`--coverage --maxWorkers=2`) | 100% limpos (Knip, ESLint, Actionlint, Chars, SQL, Creds) | Cobertura 96,56% L / 88,18% B / 96,38% F; 0 ruídos (`console.error=0`); `rate-limit.js` em 99,51% L / 85,61% B + `rate-limit-keys.js`; contrato estático + monitor de cadência/SHA/cron log em `check-github-actions.js` |
| **03/12/2026 (Blindagem e Revalidação — `e5a32583`)** | 258 suítes (+14 `.db`) | 2.377 testes (+115 `.db`) | ~49,2 s (unit `test:log`) / ~146,4 s (`--coverage --maxWorkers=2` em 19:50Z) | 100% limpos (ESLint, Knip, Actionlint 1.7.12, Chars `831`, SQL `274`, Creds `111`, Console Noise `0`, `diag:reusable-workflow`) | Cobertura 96,56% L / 88,18% B / 96,38% F (`19:50Z`); `test:check-console-noise` corrigido em `package.json:38` para argumento posicional + step bloqueante em `test-coverage.yml`; snapshot vivo `20:57Z` (`91` runs, `4` workflows verdes, `resolvedFailedRunDetails` `#220`/`#208`, Run `#61` `+23h37m` pós-meia-noite UTC); `diag-actions-cron.log` rotacionado |
| **03/12/2026 (Fechamento `5.13`–`5.17` — sobre `8ab0c69d`)** | 262 suítes (+14 `.db`) | 2.409 testes (+115 `.db`) | ~63,0 s (`test:log`) / ~185,2 s (`--coverage --maxWorkers=2`) | 100% limpos (ESLint, Knip, Actionlint 1.7.12, Chars, SQL, Creds, Console Noise `0`) | Cobertura `97,44% L / 89,66% B / 96,75% F`; `7/7` oportunidades (`5.11`–`5.17`) fechadas localmente e validadas no CI até `04/12` (`cb450842`) |
| **10/12/2026 (Auditoria Semanal — `e1a7ca99`)** | **269 suítes (+14 `.db`)** | **2.511 testes (+118 `.db`)** | **25,561 s (`jest`) / 131,483 s (`--coverage --maxWorkers=2`)** | **100% limpos (ESLint, Knip, Actionlint 1.7.12, Chars `862`, SQL `282`, Creds `119`, Console Noise `0`)** | **Cobertura `97,30% L / 89,28% B / 96,94% F` (global elevado para `95/87/94/95` + 10 thresholds por arquivo + thresholds DB em `jest.config.db.js`); `124` runs CI (`122 OK`, 2 históricas `#219`/`#231`, `99` verdes seguidas desde `04/12`, `4` workflows verdes em `e1a7ca99`/`afa9cfa5`); 12 specs E2E (`Chrome for Testing 158`); `diag-actions-cron.log` com sobrescrita limpa (`1` run)** |
| **10/12/2026 (Blindagem `OCOR-2026-12-10-03` / [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md))** | **270 suítes (+14 `.db`)** | **2.522 testes (+118 `.db`)** | **156,928 s (`--coverage --maxWorkers=2`)** | **100% limpos (ESLint, Knip, Actionlint 1.7.12, `diag:reusable-workflow`, Chars `864`, SQL `282`, Creds `119`, Console Noise `0`)** | **Cobertura `97,30% L / 89,28% B / 96,94% F` (`0` skipped); `missedScheduleSlots` + detecção de escalada + síntese CLI em `check-github-actions`; telemetria resiliente em `summarize-k6-reports.js`; contrato `load-tests-workflow.test.js` (`4/4`) e regressões (`25` + `13` testes) verdes** |
| **11/12/2026 (Fechamento `5.18`–`5.23` / `OCOR-2026-12-10-04` e `05` — sobre `892a31c8` + local)** | **271 suítes (+14 `.db`)** | **2.542 testes (+118 `.db`)** | **51,251 s (`jest`) / 172,98 s (`--coverage --maxWorkers=2`)** | **100% limpos (ESLint, Knip, Actionlint 1.7.12, `diag:reusable-workflow`, Chars `865`, SQL `282`, Creds `119`, Console Noise `0`, `Verify Zero Skipped Tests` jsdom, `next build`)** | **Cobertura `98,22% L / 90,47% B / 97,76% F` (`6/6` snapshots, `0` skipped); correção `return await` em `products.js`; os `5` gates ampliados nesta rodada com folga `>= +4,73 pp` B e `>= +2,00 pp` L, restando `4` gates não alterados com folga `< 1 pp`; `OCOR-2026-12-10-04`/`05` e `6/6` oportunidades `5.18`–`5.23` fechadas** |
| **12/12/2026 (Fechamento da margem residual do `ADR-0060` — follow-up de `5.21`)** | **272 suítes (+14 `.db`)** | **2.557 testes (+118 `.db`)** | **161,236 s (`--coverage --maxWorkers=2`)** | **`exit 0` com todos os thresholds do ADR-0060 verdes; ESLint nos `3` arquivos de teste alterados; `check-jest-console-noise` `0` ruídos (`logs/coverage-output.log`)** | **Cobertura `98,24% L / 90,62% B / 97,79% F`; `internal-products.js` `82,81% → 85,94% B` (`+3,94 pp`), `webhooks/mercadopago.js` `85,59% → 95,00% B` (`+10,00 pp`) e `customer/orders.js` `95,65% → 100% B`; só restam no teto do gate `permissions.js` (`100/100/100/100`) e as métricas `Lines/Funcs` de `customer/orders.js` (`gate = 100`)** |
| **12/12/2026 (Complemento `.db` do `5.20` — Docker local)** | **272 suítes jsdom (não reexecutada) (+14 `.db`)** | **2.557 testes jsdom / `119` `.db`** | **12,32 s (`jest --config jest.config.db.js --ci --coverage`)** | **`exit 0`; thresholds de `jest.config.db.js` verdes; `check-db-suites-ran.js` (`14/14` suítes / `119/119` testes, `0` skips) e `check-jest-console-noise` (`0` ruídos); ESLint no arquivo alterado sem erros; `lint:chars` em `870` arquivos** | **`orders.db.test.js` `10 → 11` testes: `mp_payload` de cancelamento (ADR-0052 item 4) + atomicidade/fail-closed da expiração via `SAVEPOINT` com retry idempotente; nenhuma alteração fora de `tests/integration/domain/`** |
| **24/12/2026 (Auditoria Semanal — `2d394a6b`)** | **276 suítes (+14 `.db`)** | **2.678 testes (+120 `.db`)** | **36,499 s (`jest`) / 126,258 s (`--coverage --maxWorkers=2`)** | **100% limpos (ESLint, Knip, Actionlint 1.7.12, Chars `882`, SQL `284`, Creds `119`, Console Noise `0`, `Verify Zero Skipped` jsdom)** | **Cobertura `98,37% L/S / 90,86% B / 98,14% F`; `76` runs CI (`75 OK`, `1` histórica `#294` superada em `26 min`, `25` verdes seguidas, `4` workflows verdes em `2d394a6b`/`bc772493`); `12` specs / `52` cenários E2E; k6 estabilizado em `+5h49m`–`+7h37m` (`0` alertas, `0` slots omitidos); `185` ocorrências `console.log` de `5` scripts CLI** |

### Pontos de Menor Cobertura e Margem nos Gates por Arquivo (`24/12/2026` — `2d394a6b`)

| Arquivo / Grupo | % Stmts / Lines | % Branch | % Funcs | Margem vs Threshold (ADR-0060/0062) / Linhas Descobertas |
|---|---|---|---|---|
| `components/UI/icons.js` | 100% | **50,00%** | 100% | `247` *(sem gate por arquivo)* |
| `components/Layout/Grid.js` | 94,27% | **60,00%** | 100% | `27-28,56,60,64-70` *(sem gate por arquivo)* |
| `components/UI/Alert.js` | 94,73% | **60,86%** | 100% | `54-56,61-63` *(sem gate por arquivo)* |
| `components/Admin/AdminCategories.js` | 98,72% | **66,66%** | 100% | `130-131` *(menor branch em `components/Admin/`)* |
| `pages/api/dicas.js` | 92,45% | **70,00%** | 100% | `22-23,45-46` *(`429 RATE_LIMIT_EXCEEDED` descoberto)* |
| `lib/domain/videos.js` | 95,23% | **73,68%** | 100% | `119-124` *(rollback de falhas parciais em `reorderVideos`)* |
| `pages/api/ip-diagnostico.js` | 91,14% | **74,46%** | 100% | `61-66,88-93,137,141,149,159,173` *(sem gate por arquivo)* |
| `hooks/useAdminCrud.js` | **86,88%** | **75,00%** | **88,88%** | `153-154,160-161,197-199,232-236,266-267,288-290,310-311,327-352,356-358` *(menor cobertura entre `hooks/`)* |
| `pages/api/admin/fetch-ml.js` | **90,09%** | 85,61% | 100% | `110-120` (anti-SSRF IPv6), `200-218` (streaming `2 MB`), `250-263` (redirects/anti-bot), `426-427,487-498` *(menor Lines em `pages/api/admin/*`)* |
| `pages/api/admin/posts.js` | **90,72%** | 80,70% | 100% | `55-59,62-63,66-67,128-129,156-160,173-174` *(sem gate por arquivo)* |
| `pages/checkout/[id].js` | 97,97% | **82,56%** | 100% | **Folga `+2,56 pp` B** vs gate `80%` *(queda frente a `83,81%` em `10/12`)*; `28-29,38-39,93-97,108-109,134-163,256-257,339-341,426-427,676,894-899` |
| `lib/maintenance/` (`expire-orders.js` + `order-expiration-scheduler.js`) | 97,16% *(96,87% / 97,36%)* | 87,35% *(84,84% / 88,88%)* | 100% | **Folga `+5,35 pp` B** vs gate `82%` (`115-117,124` / `111-115`); **sem cobertura em banco real (`*.db.test.js`)** |
| `pages/api/admin/internal-products.js` | **99,22%** | 86,36% | 100% | **Folga `+1,22 pp` L** vs gate `98%` *(queda de `100%` em `12/12`)*; `65-66` (`updateShippingCostSchema`) descoberto |
| `lib/domain/orders.js` | 100% | 86,95% | 100% | **Folga `+4,95 pp` B / `+6,00 pp` L** |
| `pages/api/checkout.js` | 100% | 93,12% | 100% | **Folga `+5,12 pp` B / `+2,00 pp` L** |
| `pages/api/webhooks/mercadopago.js` | 100% | 95,04% | 100% | **Folga `+10,04 pp` B / `+6,00 pp` L** |
| `pages/api/admin/orders.js` | 100% | 95,14% | 100% | **Folga `+13,14 pp` B / `+4,00 pp` L** |
| `pages/api/products.js` | 100% | 96,75% | 100% | **Folga `+6,75 pp` B / `+2,00 pp` L** |
| `pages/minha-conta.js` | 100% | 96,96% | 100% | `111,132,316`; **folga `+8,96 pp` B / `+8,00 pp` L** |
| `lib/api/permissions.js`, `lib/api/adminCrudHandler.js`, `lib/domain/posts.js`, `pages/api/customer/orders.js` | **100%** | **100%** | **100%** | `permissions.js` e `Lines/Funcs` de `customer/orders.js` operam no teto `100%` por desenho |
| **Ausentes de `collectCoverageFrom` (`jest.config.js`)** | — | — | — | `pages/entrar.js`, `pages/admin.js`, `pages/login.js`, `pages/index.js`, `pages/blog/index.js`, `pages/blog/[slug].js`, `pages/404.js` |

- **Limitações e pontos sem cobertura suficiente identificados em `24/12/2026`:**
  1. **Ramos defensivos de anti-SSRF IPv6, streaming `2 MB` e redirects/anti-bot em `pages/api/admin/fetch-ml.js` (`5.24`):** menor cobertura de linhas em `pages/api/admin/*` (`90,09%` L).
  2. **Coerção silenciosa para `0` e queda de margem em `pages/api/admin/internal-products.js` (`5.25`):** `updateStockSchema` e `updateShippingCostSchema` transformam strings não-numéricas/negativos em `0`, e linhas `65-66` ficaram descobertas (`99,22%` L, folga `+1,22 pp`).
  3. **Advisories de banco real em `lib/maintenance/` e tabelas sem referência `.db.test.js` (`5.26`):** `expire-orders.js` (advisory lock `724001336`) não é exercitado em PostgreSQL real; `tags`/`post_tags` seguem com `0` referências em `tests/integration/domain/*.db.test.js`.
  4. **Páginas críticas fora do `collectCoverageFrom` e queda de margem Branch em `checkout/[id].js` (`5.27`):** `pages/entrar.js`, `pages/admin.js` e `pages/login.js` têm testes unitários mas não entram na métrica nem no gate de cobertura; `pages/checkout/[id].js` caiu de `83,81%` (`10/12`) para `82,56%` B (`+2,56 pp` sobre `80%`).
  5. **Limitações externas mantidas:** mocks offline para Mercado Pago/Google JWKS, Docker parado no ambiente local nesta auditoria, CLI `opencode` ausente (`models:check` `NÃO VERIFICADO`) e `e2e.yml` sem gatilho `pull_request` pelo [ADR-0007](adr/0007-e2e-without-pull-request-trigger.md).

### Arquivos Consultados na Investigação Direcionada (Etapa 5)

| Arquivo consultado | Motivo da consulta |
|---|---|
| `AGENTS.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `CHANGELOG.md` | Regras de proteção, política `AGENTS.md` §7.6, histórico dos `26` commits da janela (`ADR-0063`–`0067`) e conformidade arquitetural |
| `docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md` | Verificação factual do aviso lateral `_clientMiddlewareManifest.js` no Next.js `16.5.3` e guarda em `tests/unit/next.config.test.js` |
| `docs/retorno_da_semana.md` | Preservação integral do histórico anterior e comparação incremental com `10/12–12/12/2026` |
| `logs/{tests-output,coverage-output,eslint}.log`, `logs/github-actions-snapshot.json`, `logs/diag-actions-cron.log` | Varredura de eventos na janela `17/12`–`24/12`, `185` ocorrências `console.log`, cobertura por arquivo e `76` runs remotos |
| `.github/workflows/{test-coverage,test-db-coverage,e2e,load-tests}.yml` | Conferência de gates, `Audit Dependencies` (sem upload de artifact), triggers e cron k6 |
| `scripts/diagnostics/{lint-workflows.sh,github-actions-helper.js,check-github-actions.js}`, `scripts/validate-schema.js` | Validação de limiares de cadência (`highDelayHours = 12`), lógica de janela `--window=now` e lista oficial das `19` tabelas de `EXPECTED_SCHEMA` |
| `package.json`, `jest.config.js`, `jest.config.db.js`, `tests/unit/tests-hygiene/jest-config.test.js` | Auditoria de `collectCoverageFrom`, `coverageThreshold` por arquivo/diretório e exclusão de `lib/maintenance/` na suíte DB |
| `lib/maintenance/{expire-orders,order-expiration-scheduler}.js`, `lib/domain/{products,videos,orders}.js`, `lib/api/utils.js`, `lib/auth/google-id-token.js` | Investigação do advisory lock `724001336`, `normalizePrice`, `reorderVideos`, `payment_webhook_events` e verificação Google `RS256`/nonce |
| `pages/api/admin/{internal-products,fetch-ml}.js`, `pages/api/dicas.js`, `pages/checkout/[id].js`, `hooks/useAdminCrud.js`, `components/Admin/AdminCategories.js` | Inspeção exata das linhas descobertas no `coverage-output.log` (anti-SSRF IPv6, `updateShippingCostSchema`, `429`, `toggleField`, `renderCustomFormField`) |
| `tests/integration/api/admin/internal-products.test.js`, `tests/integration/domain/*.db.test.js`, `cypress/e2e/*.cy.js` | Confronto da cobertura real de `stock`/`shipping_cost`, contagem de `120` testes DB por tabela, `52` cenários E2E e `34` seletores `h1`–`h3` |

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
- **5.8** *(Média — RESOLVIDO em 24/11/2026 e validado no CI):* Correção `audit_log` → `activity_logs` e extensão de `.db.test.js` / `schema-sources.test.js`.
- **5.9** *(Média — RESOLVIDO em 24/11/2026):* Paginação, timeout `10 s`, `[log-meta]` e snapshot offline em `check-github-actions.js`.
- **5.10** *(Baixa — RESOLVIDO em 24/11/2026):* Eliminação de ruído `act`/`jsdom`, guarda `package-lock-sync.test.js` e thresholds em `jest.config.js`.

---

### 5.B. Oportunidades da Auditoria de 02/12/2026 (100% Resolvidas e Validadas no CI até 04/12/2026)
- **5.11** *(Alta — RESOLVIDO em 02/12/2026):* Extração de `lib/api/rate-limit-keys.js`, correção `api:admin:backup:`, suporte IPv6 e contrato estático `rate-limit-keys.test.js`.
- **5.12** *(Média — RESOLVIDO em 03/12/2026):* `--include-resolved`, `resolvedFailedRunDetails`, `evaluateScheduledWorkflowCadence`, alerta SHA e rotação local + sobrescrita confirmada de `logs/diag-actions-cron.log` em `10/12`.
- **5.13** *(Média — RESOLVIDO e VALIDADO no CI desde `Run #210`):* Guard fail-closed `check-db-suites-ran.js`, captura `2>&1` em `test-db-coverage.yml` e inclusão de `lib/auth/` + `stats.js` em `jest.config.db.js`.
- **5.14** *(Média — RESOLVIDO e VALIDADO no CI desde `Runs #220`–`#223`):* Seeds `admin`/`products` em `e2e-isolated.js`, specs reais `admin_public_sync.cy.js`/`customer_products_real.cy.js` e `{ cache: 'no-cache' }` nos `6` consumidores públicos.
- **5.15** *(Baixa — RESOLVIDO em 03/12/2026):* Silenciamento em `customer/orders.test.js`, gate bloqueante `Verify Zero Jest Console Noise`, remoção de `global.suppressWarnings` e bloqueio de `console.warn` global.
- **5.16** *(Média — RESOLVIDO em 03/12/2026):* `AuthProvider.test.js` e expansão de branches críticas em `adminSession.js`, `orders.js`, `categories.js`, `fetch-youtube.js`, `CacheManager.js` e `IntegrityCheck.js`.
- **5.17** *(Baixa — RESOLVIDO em 03/12/2026):* `summarize-npm-audit.js` no `$GITHUB_STEP_SUMMARY` e expansão de fallbacks em `cache.js`, `db.js` e `redis.js`.

---

### 5.C. Oportunidades da Auditoria de 10/12/2026 (100% Resolvidas em 11–12/12/2026)
- **5.18** *(Média — RESOLVIDO em 11/12/2026):* Guard bloqueante `Verify Zero Skipped Tests` (`--mode=jsdom`) em `test-coverage.yml` e leitura dinâmica de `coverageThreshold.global` no comentário de PR (`test-coverage-comment.test.js`, `test-db-coverage-guard.test.js`).
- **5.19** *(Média — RESOLVIDO em 11/12/2026):* Extração de erros não-Jest (Knip, ESLint, Next.js, `actionlint`, contexto pré-exit-code de 8 linhas) e flags `--window=snapshot|now` / `--since <ISO>` em `check-github-actions.js` (`check-github-actions.test.js` `27/27`).
- **5.20** *(Alta — RESOLVIDO em 11/12/2026; complemento `.db` em 12/12/2026):* Cobertura dos `5` desfechos divergentes de `cancelPayment` em `lib/domain/orders.js` (`orders.test.js` `44/44`, `100%` L/S/F | `86,73%` B) e `SAVEPOINT` + verificação de `mp_payload` em `orders.db.test.js` com Docker local (`11/11`; suíte completa `14/14` / `119/119`).
- **5.21** *(Média — RESOLVIDO em 11/12/2026; margem residual fechada em 12/12/2026):* Correção de cinco `return handle*(req, res)` sem `await` em `pages/api/products.js`, criação de `adminCrudHandler.test.js` e ampliação das suítes de `posts.js`, `products.js`, `admin/orders.js`, `checkout.js`, `internal-products.js`, `webhooks/mercadopago.js` e `customer/orders.js`.
- **5.22** *(Média — RESOLVIDO em 11/12/2026):* Cobertura parametrizada de IPv6 misto, IPv6 inválido, `api:admin:<ip>` e fallbacks em `lib/api/rate-limit-keys.js` (`100%` L/S/B/F).
- **5.23** *(Baixa — RESOLVIDO em 11/12/2026):* Ampliação de `tests/unit/hooks/usePerformanceMetrics.test.js` (`100%` L/S/F | `92,85%` B) e avaliação formal mantendo `.github/workflows/e2e.yml` sem gatilho `pull_request` ([ADR-0007](adr/0007-e2e-without-pull-request-trigger.md)).

---

### 5.D. Novas Oportunidades Identificadas na Auditoria de 24/12/2026 (`7` propostas: `5.24`–`5.30`)

#### 5.24. Cobertura anti-SSRF IPv6, streaming `2 MB` e redirects/anti-bot em `pages/api/admin/fetch-ml.js`
- **Categoria:** Segurança / Testes Unitários e de Integração
- **Processo ou funcionalidade envolvida:** Importação de dados externos na Gestão de Produtos (`POST /api/admin/fetch-ml`, `pages/api/admin/fetch-ml.js`)
- **Situação atual:** `pages/api/admin/fetch-ml.js` possui a menor cobertura de linhas entre todas as rotas `pages/api/admin/*` (`90,09%` L / `85,61%` B / `100%` F).
- **O que ainda não está sendo verificado / Lacuna identificada:** Estão descobertas as linhas de bloqueio IPv6 privado/mapeado (`L110-120`: `fc/fd`, `fe80`, `::ffff:`), leitura streaming com limite `MAX_HTML_BYTES = 2 MB` e `reader.cancel()` (`L200-218`), limite `MAX_REDIRECTS = 3` e muro anti-bot `account-verification`/`suspicious-traffic-frontend` em redirect (`L250-263`), além de `plain_text` na descrição (`L426-427`) e catch genérico de `fetchFromHtmlStore` (`L487-498`).
- **Risco ou possibilidade de falha:** Regressão silenciosa na defesa anti-SSRF para endereços IPv6/IPv4-mapeados, consumo excessivo de memória em respostas HTML gigantes (DoS) ou mensagem incorreta ao operador em bloqueios anti-bot.
- **Melhoria recomendada:** Ampliar a suíte `tests/unit/pages/api/admin/fetch-ml.edge.test.js` cobrindo explicitamente todos os ramos defensivos descobertos.
- **Teste ou procedimento proposto:** Adicionar casos determinísticos para: (a) `fc00::1`, `fd12::1`, `fe80::1`, `::ffff:127.0.0.1` e `::ffff:7f00:1`; (b) `ReadableStream` excedendo `2 MB` confirmando `reader.cancel()` + `502`; (c) loop `> 3` redirects e `Location` com `account-verification` (`422`); (d) descrição com `plain_text` presente e catch não-`BusinessError`.
- **Resultado esperado:** Cobertura de `fetch-ml.js` elevada acima de `97%` L / `93%` B com validação real dos guardas anti-SSRF e DoS.
- **Benefício da implementação:** Blindagem contra regressões de segurança em requisições externas iniciadas pelo servidor.
- **Prioridade sugerida:** **Alta**.

#### 5.25. Coerção silenciosa para `0` em `stock`/`shipping_cost` inválidos e cobertura de `updateShippingCostSchema` em `internal-products.js`
- **Categoria:** Validação de Dados / Integridade Financeira e de Estoque
- **Processo ou funcionalidade envolvida:** Edição parcial de Produtos Internos (`PUT /api/admin/internal-products`, `pages/api/admin/internal-products.js`)
- **Situação atual:** `internal-products.js` caiu de `100%` L (`12/12`) para **`99,22%` L** (folga de apenas **`+1,22 pp`** sobre o gate `98%` do ADR-0060), com `L65-66` (`updateShippingCostSchema`) descobertas. Embora `stock: ''` e `shipping_cost: '   '` já devolvam `400`, strings não-numéricas (`"abc"`) e valores negativos (`-5`) ainda sofrem coerção silenciosa para `0` via `parseInt(value, 10) || 0` (`L57`) e `normalizePrice(value) ?? 0` (`L65-66`).
- **O que ainda não está sendo verificado / Lacuna identificada:** Falta de validação fail-closed para valores não numéricos/negativos no `PUT` parcial e ausência de caso de teste exercitando `normalizePrice` com entrada válida e inválida em `updateShippingCostSchema`.
- **Risco ou possibilidade de falha:** Erro de digitação do operador (ex.: `"19,90x"`, `"abc"` ou `-10`) zera silenciosamente o **estoque** (esgotando o produto na vitrine) ou o **frete** (prejuízo financeiro em cobrança interna) com resposta HTTP `200`.
- **Melhoria recomendada:** Rejeitar com `400 Bad Request` no `PUT` parcial qualquer `stock` que não seja inteiro `>= 0` ou `shipping_cost` que retorne `normalizePrice(value) === null`, e avaliar alinhamento equivalente no `POST`.
- **Teste ou procedimento proposto:** Ampliar `tests/integration/api/admin/internal-products.test.js` testando igualdade exata do payload validado no `PUT` parcial com `shipping_cost: '15,90'` (`L65-66`), `shipping_cost: 'abc'` (`400`), `shipping_cost: -1` (`400`), `stock: 'abc'` (`400`) e `stock: -5` (`400`) sem chamar `updateProduct`.
- **Resultado esperado:** Entradas inválidas falham fechadas com `400` e `internal-products.js` retorna a `100%` L (`+2,00 pp` de folga).
- **Benefício da implementação:** Previne zeramento acidental de estoque/frete e protege a margem do gate do ADR-0060.
- **Prioridade sugerida:** **Alta**.

#### 5.26. Teste em PostgreSQL real para advisory lock em `lib/maintenance/expire-orders.js` e inclusão em `jest.config.db.js`
- **Categoria:** Testes de Integração / Concorrência e Integridade de Pedidos
- **Processo ou funcionalidade envolvida:** Expiração automática e manual de pedidos (`lib/maintenance/expire-orders.js`, [ADR-0062](adr/0062-order-expiration-scheduler-in-server-process.md) / [ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md))
- **Situação atual:** O diretório `lib/maintenance/` é medido apenas na suíte jsdom (mockada, `97,16% L / 87,35% B`). O arquivo `jest.config.db.js` coleta `lib/domain/`, `lib/infra/`, `lib/auth/` e `pages/api/admin/stats.js`, mas não inclui `lib/maintenance/**/*.js`. Além disso, `tags` e `post_tags` permanecem com `0` referências em `tests/integration/domain/*.db.test.js`.
- **O que ainda não está sendo verificado / Lacuna identificada:** Contenção real do `pg_try_advisory_lock(724001336)` entre duas conexões PostgreSQL simultâneas, liberação efetiva com `pg_advisory_unlock` (inclusive em erro) e comportamento de `tags`/`post_tags` caso continuem previstas no schema.
- **Risco ou possibilidade de falha:** Regressões sutis de concorrência (lock não liberado em sessão pooled ou corrida entre scheduler, CLI e botão admin) passam invisíveis pelos mocks unitários.
- **Melhoria recomendada:** Criar teste `*.db.test.js` dedicado para `runExpireAbandonedOrders` com duas conexões concorrentes reais (esperando `{ skipped: true, reason: 'lock_not_acquired' }` na segunda) e incluir `lib/maintenance/**/*.js` em `jest.config.db.js`. Documentar explicitamente se `tags`/`post_tags` são tabelas legadas sem uso ativo ou adicionar smoke test mínimo.
- **Teste ou procedimento proposto:** Caso em `tests/integration/domain/orders.db.test.js` (ou `maintenance.db.test.js`) mantendo `pg_try_advisory_lock(724001336)` retido em cliente A enquanto invoca `runExpireAbandonedOrders` com cliente B, liberando A e revalidando a execução subsequente.
- **Resultado esperado:** Prova em PostgreSQL real da exclusão mútua e liberação do advisory lock na CI (`test-db-coverage.yml`).
- **Benefício da implementação:** Fecha o único ponto de concorrência crítico do ADR-0062/0064 validado apenas via mock.
- **Prioridade sugerida:** **Média**.

#### 5.27. Inclusão de `pages/entrar.js`, `pages/admin.js` e `pages/login.js` em `collectCoverageFrom` e reforço de Branch em `pages/checkout/[id].js`
- **Categoria:** Cobertura de Testes Automatizados / Proteção contra Regressões
- **Processo ou funcionalidade envolvida:** Páginas críticas de autenticação, painel e checkout (`jest.config.js`, `pages/checkout/[id].js`)
- **Situação atual:** `pages/entrar.js`, `pages/admin.js` e `pages/login.js` possuem suítes unitárias dedicadas (`entrar.test.js`, `admin.test.js`, `login.test.js`), mas **não constam** em `collectCoverageFrom` de `jest.config.js` (que inclui apenas `pages/checkout/[id].js` e `pages/minha-conta.js`). Paralelamente, `pages/checkout/[id].js` recuou de `83,81%` B (`10/12`) para **`82,56%` B** (`+2,56 pp` sobre o gate `80%`).
- **O que ainda não está sendo verificado / Lacuna identificada:** Queda de cobertura em `pages/entrar.js` (fluxo Google nonce/GIS), `pages/admin.js` e `pages/login.js` não é medida nem bloqueada na CI; em `pages/checkout/[id].js`, seguem descobertos `getMercadoPagoDeviceSessionId` (`L108-109`), `loadMercadoPagoSecurityScript` (`L93-97`), `extractCheckoutErrorMessage` (`L134-163`), `prepaid_card` (`L676`) e link de ação de erro (`L894-899`).
- **Risco ou possibilidade de falha:** Regressões no fluxo de login Google, preview/subabas admin ou fallback de bandeira pré-paga/fingerprint `security.js` podem ocorrer sem impacto nos números globais nem no gate.
- **Melhoria recomendada:** Incluir `pages/entrar.js`, `pages/admin.js` e `pages/login.js` em `collectCoverageFrom` (estabelecendo ratchet conservador após primeira medição) e reforçar casos unitários de `checkout/[id].js`.
- **Teste ou procedimento proposto:** Estender `tests/unit/pages/checkout.test.js` cobrindo `extractCheckoutErrorMessage` (string SSL, array `cause`, erro vazio), fallback `prepaid_card` em débito, script `security.js` idempotente e `errorAction.href`; rodar `jest --coverage` para calibrar thresholds de `entrar.js`/`admin.js`/`login.js`.
- **Resultado esperado:** Visibilidade e proteção anti-regressão sobre todas as páginas críticas autenticadas/financeiras, e folga `>= +5 pp` em Branch para `checkout/[id].js`.
- **Benefício da implementação:** Elimina ponto cego estrutural na medição de cobertura de UI.
- **Prioridade sugerida:** **Média**.

#### 5.28. Cobertura residual em `useAdminCrud.js`, `AdminCategories.js`, `dicas.js`, `videos.js` e cenários E2E de `googleNonce` e `X-Meli-Session-Id`
- **Categoria:** Testes Unitários, de Componentes e E2E
- **Processo ou funcionalidade envolvida:** `hooks/useAdminCrud.js`, `components/Admin/AdminCategories.js`, `pages/api/dicas.js`, `lib/domain/videos.js`, `cypress/e2e/checkout.cy.js`, fluxo `/entrar`
- **Situação atual:** `useAdminCrud.js` é o hook com menor cobertura (`86,88% L / 75,00% B / 88,88% F`); `AdminCategories.js` tem a menor branch em `components/Admin/` (`66,66%` B); `pages/api/dicas.js` não cobre `429` (`L22-23,45-46`); `lib/domain/videos.js` não cobre rollback parcial em `reorderVideos` (`L119-124`); e os fluxos entregues esta semana (`googleNonce` em `/entrar` e envio do header `X-Meli-Session-Id` em `/checkout/[id]`) não possuem asserções E2E em `cypress/e2e/`.
- **O que ainda não está sendo verificado / Lacuna identificada:** Reversão otimista + erro JSON não parseável + `401` em `toggleField` (`useAdminCrud.js:310-352`), campo desconhecido em `renderCustomFormField` (`AdminCategories.js:130-131`), `429` público em `dicas.js`, rollback transacional em `reorderVideos`, e integração real browser -> API para o desafio `googleNonce` e `X-Meli-Session-Id`.
- **Risco ou possibilidade de falha:** Falha silenciosa na reversão visual do selo Rascunho/Publicado, perda de atomicidade em reordenação de vídeos ou remoção acidental do header antifraude/nonce no fluxo real do navegador.
- **Melhoria recomendada:** Adicionar casos direcionados nas suítes unitárias existentes e asserções mínimas nos specs Cypress (`checkout.cy.js` e `design_responsive_a11y.cy.js` / spec `/entrar`).
- **Teste ou procedimento proposto:** Testes unitários para `toggleField` (reversão + `401` + `!ok` sem JSON), `429` em `dicas.test.js`, falha parcial em `videos.test.js`; no Cypress, assertar que `POST /api/checkout` inclui `X-Meli-Session-Id` quando `window.MP_DEVICE_SESSION_ID` está presente e validar requisição `GET /api/customer/auth?googleNonce=1` em `/entrar`.
- **Resultado esperado:** Cobertura elevada nos módulos residuais e confirmação E2E dos novos contratos de segurança/antifraude da semana.
- **Benefício da implementação:** Reduz risco de regressão em caminhos de falha e nas entregas `ADR-0063` e `ADR-0066`.
- **Prioridade sugerida:** **Média**.

#### 5.29. Governança anti-micro-commit pós-CI, checklist de seletores de heading E2E e persistência do `npm-audit-report.json`
- **Categoria:** Processos de CI / Governança e Segurança
- **Processo ou funcionalidade envolvida:** Fluxo de entrega em `main` (`AGENTS.md` §7.6), `.github/workflows/test-coverage.yml` (job `lint`) e suíte `cypress/e2e/*.cy.js`
- **Situação atual:** (1) Dois micro-commits exclusivos pós-CI (`9dc072b0`, `bc772493`) ocorreram após `1891e6b3` (`22/12`), disparando `6` runs redundantes; (2) `34` seletores em `cypress/e2e/*.cy.js` acoplam-se literalmente a `h1`–`h3` (causa de `OCOR-2026-12-24-01`); (3) no job `lint` de `test-coverage.yml:132-137`, `npm-audit-report.json` é impresso no `$GITHUB_STEP_SUMMARY`, mas não é publicado como artifact (diferente do `summary.md` do k6, publicado desde `12/12/2026`).
- **O que ainda não está sendo verificado / Lacuna identificada:** Não há visibilidade programática/offline do resultado de `Audit Dependencies` nos runs aprovados (limitação recorrente da auditoria semanal) nem checagem leve contra quebra de seletores `cy.contains('hN', ...)` após mudanças em tags de título.
- **Risco ou possibilidade de falha:** Desperdício recorrente de minutos de CI, falhas tardias em `e2e.yml` quando o Docker local está parado e perda de visibilidade histórica sobre vulnerabilidades `high`/`critical` de dependências reportadas em `continue-on-error: true`.
- **Melhoria recomendada:** (a) Cumprir estritamente `AGENTS.md` §7.6 (evidências de CI apenas em `logs/github-actions-snapshot.json`, sem commit exclusivo pós-CI); (b) incluir verificação de `grep` em `cypress/e2e/` no checklist ao alterar tags de heading ou preferir `data-testid`/role quando pertinente; e (c) publicar `npm-audit-report.json` como artifact com `retention-days: 7` (`if: ${{ always() }}`) em `test-coverage.yml`.
- **Teste ou procedimento proposto:** Step `Upload npm Audit Report` em `.github/workflows/test-coverage.yml` (validado por `npm run lint:workflows` / `actionlint 1.7.12`); checagem de aderência na próxima auditoria semanal via `git log`.
- **Resultado esperado:** Redução de runs redundantes na CI, zero deriva de seletores E2E por refatoração de heading e rastreabilidade completa de `npm audit` nas auditorias semanais.
- **Benefício da implementação:** Menor custo de CI e melhor visibilidade contínua de supply chain.
- **Prioridade sugerida:** **Média**.

#### 5.30. Silenciamento de `console.log` em testes de scripts CLI e aviso informativo opcional para atraso moderado no k6
- **Categoria:** Monitoramento e Geração de Logs
- **Processo ou funcionalidade envolvida:** Suítes unitárias de `scripts/{clean-orphaned-images,reset-db,seed-settings,backup,seed-posts}.js` e `scripts/diagnostics/github-actions-helper.js`
- **Situação atual:** Os logs locais acumulam `185` ocorrências de `console.log` (`184` blocos de saída dos `5` scripts CLI — `OCOR-2026-12-24-04`), e `evaluateScheduledWorkflowCadence` alerta apenas atraso `>= 12h` (`highDelayHours = 12`), silenciando atrasos consistentes de `6h–11,9h` (`+5h49m`–`+7h37m` nesta semana).
- **O que ainda não está sendo verificado / Lacuna identificada:** Falta higiene de stdout nas `5` suítes de CLI e distinção visual entre execução "no horário" e "atraso moderado (6h–12h)" na síntese CLI do k6.
- **Risco ou possibilidade de falha:** Dificulta leitura rápida de falhas locais nos logs Jest e pode dar falsa sensação de "zero atraso" ao ver `warnings: []` com mediana `+7,3h`.
- **Melhoria recomendada:** Adicionar `jest.spyOn(console, 'log').mockImplementation(() => {})` com `mockRestore()` nas `5` suítes unitárias afetadas e manter `highDelayHours = 12` como alerta principal, adicionando opcionalmente uma nota informativa (não-alerta) quando `medianDelayHours >= 6`.
- **Teste ou procedimento proposto:** Caso em `tests/unit/scripts/check-github-actions.test.js` validando que atraso `7,3h` não gera warning crítico e confirmar redução de `185 → 0` blocos `console.log` em `logs/tests-output.log` após silenciamento nas `5` suítes.
- **Resultado esperado:** Logs Jest mais enxutos e telemetria k6 ainda mais fiel.
- **Benefício da implementação:** Diagnóstico local mais rápido e interpretação precisa da cadência do cron.
- **Prioridade sugerida:** **Baixa**.

---

## 6. Processos sem ocorrências identificadas
*(Nota metodológica: a ausência de ocorrências registradas no período analisado não implica ausência absoluta de riscos; os registros abaixo refletem exclusivamente o escopo verificado pelas fontes e testes disponíveis.)*

- **Gates estáticos locais (`eslint .`, `lint:chars`, `lint:workflows`, `knip`, `security:check-sql`, `security:check-credentials`, `test:check-console-noise`, `check-db-suites-ran.js --mode=jsdom`):** Nenhuma ocorrência identificada no período analisado (`HEAD` `2d394a6b`, exit code `0` em todos; `882` arquivos em `lint:chars`, `284` em `security:check-sql`, `119` em `security:check-credentials`, `actionlint 1.7.12` limpo e `0` ruídos/skips bloqueantes). *Limitação:* análise estática não substitui testes dinâmicos de runtime ou DAST.
- **`Lint & Test Coverage Gate` (`test-coverage.yml`):** Nenhuma ocorrência identificada no período analisado (`23/23` execuções `success`, último Run `#308` em `2d394a6b`). *Limitação:* saída bruta de `Audit Dependencies` (`$GITHUB_STEP_SUMMARY`) não é persistida como artifact para leitura offline (`5.29`).
- **`Test Coverage Gate (banco real)` (`test-db-coverage.yml`):** Nenhuma ocorrência identificada no período analisado (`23/23` execuções `success`, último Run `#293` em `2d394a6b`, `14` suítes `.db` / `120` testes). *Limitação:* daemon Docker parado localmente nesta auditoria; `lib/maintenance/` não integra `jest.config.db.js` e `tags`/`post_tags` têm `0` referências em `*.db.test.js` (`5.26`).
- **Fluxos endurecidos na semana (`ADR-0063` Google `nonce`/H6, `ADR-0065`/`ADR-0066` Mercado Pago Orders API / `security.js` / boleto, Design System Ciclo 4 + `css-tokens.test.js` `23` invariantes, `ADR-0067` guarda `nosniff` sobre o aviso inerte `_clientMiddlewareManifest.js` em `next dev`):** Comportamento validado pelos testes disponíveis (`276/276` suítes jsdom, `2.678/2.678` testes, `12/12` specs / `52/52` cenários E2E verdes após `#294`). *Limitação:* cobertura de testes insuficiente para confirmar todos os cenários em `fetch-ml.js` (anti-SSRF IPv6 / stream `2 MB`, `5.24`), `internal-products.js` (coerção inválida no `PUT`, `5.25`), `pages/{entrar,admin,login}.js` (fora de `collectCoverageFrom`, `5.27`), E2E de `googleNonce`/`X-Meli-Session-Id` (`5.28`) e chamadas reais aos gateways externos (mocks offline).
- **Preflight de Catálogo de Modelos (`npm run models:check`):** Nenhuma ocorrência de erro de sintaxe ou configuração no período analisado (degradação honesta validada em `24/12/2026`, saída `2`, `status: NÃO VERIFICADO` por `ENOENT` em `opencode`, preset `zen` válido com `6` modelos e `1` reserva). *Limitação:* o catálogo vivo não pôde ser consultado fora do host OpenCode.
- **Higiene e Sobrescrita de `logs/diag-actions-cron.log`:** Nenhuma ocorrência identificada no período analisado (`1` execução limpa de `13.969` bytes / `211` linhas em `24/12/2026T20:07:33Z`).

---

## 7. Plano de ação recomendado
*(Todas as ações abaixo são recomendações técnicas para avaliação e implementação futura — nenhuma alteração foi executada nesta auditoria.)*

### Correções necessárias
1. **[Alta — `5.25`]** Rejeitar com `400 Bad Request` entradas não numéricas ou negativas em `stock` e `shipping_cost` no `PUT` parcial de `pages/api/admin/internal-products.js`, eliminando a coerção silenciosa para `0` (e avaliar o mesmo rigor no `POST`).

### Novos testes
1. **[Alta — `5.24`]** Expandir `tests/unit/pages/api/admin/fetch-ml.edge.test.js` cobrindo IPv6/IPv4-mapeado (`L110-120`), streaming `> 2 MB` (`L200-218`), limite de redirects / anti-bot (`L250-263`), `plain_text` (`L426-427`) e catch genérico (`L487-498`).
2. **[Alta — `5.25`]** Expandir `tests/integration/api/admin/internal-products.test.js` cobrindo `updateShippingCostSchema` (`L65-66`) e rejeição `400` para `"abc"` e negativos sem chamar `updateProduct`.
3. **[Média — `5.26`]** Adicionar teste em PostgreSQL real para contenção e liberação do advisory lock `724001336` em `lib/maintenance/expire-orders.js` e incluir `lib/maintenance/**/*.js` em `jest.config.db.js` (além de revisar o status de `tags`/`post_tags`).
4. **[Média — `5.27`]** Expandir `tests/unit/pages/checkout.test.js` (`extractCheckoutErrorMessage`, `prepaid_card`, script `security.js`, `errorAction.href`) para ampliar a margem Branch de `pages/checkout/[id].js`.
5. **[Média — `5.28`]** Ampliar cobertura unitária de `hooks/useAdminCrud.js` (`toggleField`), `components/Admin/AdminCategories.js`, `pages/api/dicas.js` (`429`) e `lib/domain/videos.js` (rollback `reorderVideos`), e adicionar asserções E2E para `googleNonce` (`/entrar`) e `X-Meli-Session-Id` (`/checkout/[id]`).

### Melhorias preventivas
1. **[Média — `5.27`]** Incluir `pages/entrar.js`, `pages/admin.js` e `pages/login.js` em `collectCoverageFrom` de `jest.config.js` com ratchet conservador após medição inicial.
2. **[Média — `5.29` / `OCOR-2026-12-24-03`]** Cumprir `AGENTS.md` §7.6 evitando micro-commits exclusivos pós-CI para anexar Run IDs em `CHANGELOG.md`/docs.
3. **[Média — `5.29` / `OCOR-2026-12-24-01`]** Adotar varredura explícita de seletores `cy.contains('hN', ...)` em `cypress/e2e/` sempre que tags de heading forem alteradas (especialmente com Docker local parado).

### Melhorias de segurança
1. **[Alta — `5.24`]** Validar em suíte automatizada todos os bloqueios anti-SSRF IPv6/IPv4-mapeado e proteção contra DoS por tamanho de resposta (`2 MB`) em `pages/api/admin/fetch-ml.js`.
2. **[Média — `5.29`]** Persistir `npm-audit-report.json` como artifact em `test-coverage.yml` para permitir revisão histórica e offline de vulnerabilidades `high`/`critical`.
3. **[Baixa — Contínua]** Manter acompanhamento regular do resumo publicado por `Audit Dependencies` (`summarize-npm-audit.js`).

### Melhorias de monitoramento
1. **[Baixa — `5.30` / `OCOR-2026-12-24-04`]** Silenciar `console.log` nas `5` suítes unitárias de scripts CLI (`clean-orphaned-images.js`, `reset-db.js`, `seed-settings.js`, `backup.js`, `seed-posts.js`) para reduzir ruído nos logs locais.
2. **[Baixa — `5.30` / `OCOR-2026-12-24-02`]** Avaliar nota informativa (não-alerta) em `evaluateScheduledWorkflowCadence` quando a mediana de atraso do cron k6 estiver na faixa moderada (`6h–12h`), mantendo o alerta principal em `>= 12h`.

### Melhorias nos workflows
1. **[Média — `5.29`]** Adicionar step `Upload npm Audit Report` (`if: ${{ always() }}`, `retention-days: 7`) no job `lint` de `.github/workflows/test-coverage.yml` (validando com `npm run lint:workflows`).
2. **[Baixa — Política mantida]** Manter `.github/workflows/e2e.yml` sem `pull_request` ([ADR-0007](adr/0007-e2e-without-pull-request-trigger.md)) e `.github/workflows/load-tests.yml` com `cron: '17 4 * * *'` e contingência `workflow_dispatch` ([ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md)).

### Status das ações da auditoria anterior (`10/12`–`12/12/2026`)
- **`OCOR-2026-12-10-01`, `02`, `04`, `05` e `5.18`–`5.23`:** Todas as entregas permaneceram íntegras e operacionais na janela `17/12`–`24/12/2026` (zero regressões no `Verify Zero Skipped Tests` jsdom, leitura dinâmica de `jest.config.js`, extrator de erros não-Jest e `--window=now`).
- **`OCOR-2026-12-10-03` ([ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md)):** Blindagem validada diariamente em produção (`#77`–`#83` todos `success`, atraso reduzido e estabilizado em `+5h49m`–`+7h37m`, `0` slots omitidos, `0` alertas).

---

## 8. Conclusão técnica
1. **Quais problemas foram efetivamente identificados?** Na janela `17/12`–`24/12/2026` foram catalogadas **`4` ocorrências** (`0` Críticas, `0` Altas, `2` Médias, `2` Baixas): `OCOR-2026-12-24-01` (erro histórico no Run `#294` de `dicas.cy.js`, já resolvido em `26 min`), `OCOR-2026-12-24-02` (atraso residual estabilizado no cron k6, `0` alertas), `OCOR-2026-12-24-03` (`2` micro-commits exclusivos pós-CI após endurecimento de `AGENTS.md` §7.6) e `OCOR-2026-12-24-04` (`185` ocorrências de `console.log` de `5` scripts CLI nos logs locais).
2. **Quais processos apresentaram maior quantidade ou gravidade de ocorrências?** Os processos de **CI / Governança de Entrega e Infraestrutura de Agendamento** concentraram as `2` ocorrências de prioridade Média (`OCOR-2026-12-24-02` e `OCOR-2026-12-24-03`), seguidos por uma falha pontual já resolvida em E2E (`OCOR-2026-12-24-01`) e ruído informativo em logs locais (`OCOR-2026-12-24-04`).
3. **Quais problemas são recorrentes?** A variabilidade externa de atraso no `schedule` de `Load Tests (k6)` (`OCOR-2026-12-24-02`, recorrência mitigada de `OCOR-2026-12-02-04`/`12-10-03`, agora **estabilizada** em `+5h49m`–`+7h37m`, sem omissão de slots nem alertas) e a prática de abrir micro-commits exclusivos pós-CI (`OCOR-2026-12-24-03`, vista antes e depois da atualização de `AGENTS.md` §7.6).
4. **Quais funcionalidades não apresentaram problemas identificados?** Os **gates estáticos locais**, `Lint & Test Coverage Gate` (`23/23`), `Test Coverage Gate (banco real)` (`23/23`), `diag-actions-cron.log`, `models:check` (degradação honesta) e os fluxos entregues esta semana (`ADR-0063`–`0067`) não apresentaram ocorrências nos registros analisados dentro do escopo dos testes disponíveis.
5. **Quais funcionalidades ainda possuem lacunas de validação?** Persistem lacunas concretas que impedem assumir cobertura completa: (a) anti-SSRF IPv6, streaming `2 MB` e redirects/anti-bot em `pages/api/admin/fetch-ml.js` (`5.24`); (b) coerção silenciosa para `0` em `stock`/`shipping_cost` inválidos no `PUT` parcial de `internal-products.js` (`5.25`); (c) ausência de teste em PostgreSQL real para o advisory lock `724001336` em `lib/maintenance/expire-orders.js` e `0` referências a `tags`/`post_tags` em `*.db.test.js` (`5.26`); (d) `pages/entrar.js`, `pages/admin.js` e `pages/login.js` fora de `collectCoverageFrom` e queda de margem Branch em `pages/checkout/[id].js` (`5.27`); (e) cobertura residual de `useAdminCrud.js`, `AdminCategories.js`, `dicas.js`, `videos.js` e E2E de `googleNonce`/`X-Meli-Session-Id` (`5.28`); e (f) limitações externas (mocks offline, Docker parado localmente, CLI `opencode` ausente, ausência de artifact para `npm-audit-report.json`).
6. **Quais novos testes ou procedimentos seriam recomendados?** Os **`7` blocos técnicos (`5.24`–`5.30`)** detalhados na Seção 5, com ênfase imediata nos testes anti-SSRF/DoS de `fetch-ml.js`, validação estrita de `stock`/`shipping_cost` em `internal-products.js` e concorrência real do advisory lock em `lib/maintenance/`.
7. **Quais melhorias devem ser priorizadas?** Primeiro as **Altas** (`5.24` e `5.25`, impacto direto em segurança SSRF/DoS e integridade de estoque/frete); em seguida as **Médias** (`5.26`, `5.27`, `5.28` e `5.29`, fechando pontos cegos de banco real, cobertura de páginas de auth/admin, E2E e `npm-audit-report.json`); por último a **Baixa** (`5.30`, higiene de logs e refinamento de telemetria).
8. **Existem riscos que merecem acompanhamento nas próximas auditorias?** Sim: (a) manter observação sobre eventual nova escalada ou perda de slot do cron k6 sob o [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md); (b) verificar se `OCOR-2026-12-24-03` (micro-commits pós-CI) cessa nas próximas semanas; (c) monitorar as margens apertadas nos gates por arquivo (`internal-products.js` `+1,22 pp` L e `checkout/[id].js` `+2,56 pp` B), além dos tetos intencionais (`permissions.js` e `Lines/Funcs` de `customer/orders.js`); e (d) acompanhar o aviso lateral `_clientMiddlewareManifest.js` (`ADR-0067`) quando houver próximo upgrade do Next.js.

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

### Auditoria de 02/12/2026 — Atualização, Blindagem, Fechamento de `5.11`–`5.17` e Validação Integral no CI até `04/12/2026` (`OCOR-2026-12-02-01` a `05`)
- **Período analisado:** 25/11/2026, 20:38:28 (BRT) a 02/12/2026, 20:38:28 (BRT), com fechamento das `7` oportunidades (`5.11`–`5.17`), correção pós-`Run #219` (`a36c584e`), saneamento do gate em banco real (`46b57bfc` / `ADR-0049`) e confirmação remota integral no snapshot de `2026-12-04T09:25:25.632Z` sobre `cb450842`.
- **Resumo:** Auditoria inicial sobre `logs/` e snapshot de `02/12` (`82` runs), seguida pelo fechamento de `5.11`–`5.17`. Após a falha pontual em `E2E Isolated (Cypress)` Run `#219` (`de7bb418`, `37/39`), as correções de seletor em `customer_products_real.cy.js:10`, espera pós-toast em `admin_public_sync.cy.js:52` e revalidação `{ cache: 'no-cache' }` nos `6` consumidores públicos (`a36c584e`) passaram a aprovar consecutivamente nos **Runs `#220`–`#223` (`success`)**, junto a **`Test Coverage Gate (banco real)` `#210`–`#214`** (`33/33`, validando `5.13` + ruído zero em PostgreSQL real), **`Lint & Test Coverage Gate` `#225`–`#229`** e **`Load Tests (k6)` `#62`** (`+1h00m`). Em `04/12/2026` foram ainda rotacionado `logs/diag-actions-cron.log` (`5` execuções → `1`), regerados os logs locais sobre `cb450842` (`0` alertas de SHA defasado e `0` ruídos) e sincronizadas as notas finais no `CHANGELOG.md` e em `docs/retorno_da_semana.md`.
- **Situação:** `OCOR-2026-12-02-01`–`03`, `05` e **`7/7` oportunidades (`5.11`–`5.17`) 100% concluídos e validados localmente e no CI** (`0` falhas ativas em `cb450842`); `OCOR-2026-12-02-04` **mitigada com melhora observada no Run `#62` (`+1h00m`)** e acompanhamento operacional da fila k6 / comando externo no host.

### Auditoria de 10/12/2026 (`OCOR-2026-12-10-01` a `05` / Oportunidades `5.18`–`5.23`), Blindagem de `OCOR-2026-12-10-03` (`ADR-0061`) e Fechamento de `11/12/2026`
- **Período analisado:** 03/12/2026, 18:31:10 (BRT) a 10/12/2026, 18:31:10 (BRT) (`2026-12-03T21:31:10Z` a `2026-12-10T21:31:10Z`), com blindagem de `OCOR-2026-12-10-03` em `10/12/2026` e execução integral do Plano de Ação de `OCOR-2026-12-10-04`, `05` e `5.18`–`5.23` em `11/12/2026`.
- **Resumo:** Auditoria semanal inicial sobre os 5 logs locais em `e1a7ca99` (`269/269` suítes jsdom, `2.511` testes, `0` skipped, `0` ruídos, cobertura `97,30% L / 89,28% B / 96,94% F`; `diag-actions-cron.log` com `1` execução limpa) e o snapshot fresco do GitHub Actions (`2026-12-10T21:32:17.491Z`, `124` runs na janela), seguida em `10/12` pela entrega de [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md) (`270/270` suítes, `2.522` testes). Em **`11/12/2026`**, foram executadas e validadas integralmente as `6/6` oportunidades (`5.18`–`5.23`) e resolvidas `OCOR-2026-12-10-04` e `05`, além de corrigido um bug real descoberto na confrontação de `5.21` (cinco `return handle*(req, res)` sem `await` dentro do `try/catch` em `pages/api/products.js`), criada `tests/unit/lib/api/adminCrudHandler.test.js` (`4` casos), ampliadas `orders.test.js` (`44` casos), `posts.test.js`, `products.test.js`, `admin/orders.test.js`, `checkout.test.js`, `rate-limit-keys.test.js`, `usePerformanceMetrics.test.js`, `check-github-actions.test.js` (`27` casos), `test-coverage-comment.test.js` e `test-db-coverage-guard.test.js`, e atualizado `.github/workflows/test-coverage.yml` (`Verify Zero Skipped Tests` jsdom + leitura dinâmica de `jest.config.js`), elevando a suíte para **`271/271` suítes jsdom / `2.542/2.542` testes** (`6/6` snapshots, `0` skipped, `0` ruídos, cobertura **`98,22% Stmts/Lines | 90,47% Branch | 97,76% Funcs`**) e `npm run build` + todos os gates estáticos verdes sobre `892a31c8` + alterações locais.
- **Situação dos pontos anteriores e atuais:** Todos os avanços históricos (`5.1`–`5.17`) e a sobrescrita limpa de `diag-actions-cron.log` permanecem preservados e operacionais; `OCOR-2026-12-10-01`, `02`, `04`, `05` e **`6/6` oportunidades (`5.18`–`5.23`) encerrados em `11/12/2026`**; `OCOR-2026-12-10-03` **mitigado e blindado no ferramental e contrato (`ADR-0061`)** com monitoramento contínuo da fila externa (`Runs #69` e `#70` verificados em `12/12/2026`, ambos `success`, atrasos `+16h41m` e `+15h26m`; telemetria endurecida validada em produção no `#70`, critérios de revisão não atingidos); limitações mantidas apenas para mocks offline do Mercado Pago, ausência local de Docker para `*.db.test.js` (`orders.db.test.js`), `npm run models:check` fora do host OpenCode e manutenção intencional de `.github/workflows/e2e.yml` sem gatilho `pull_request` conforme o [ADR-0007](adr/0007-e2e-without-pull-request-trigger.md).
- **Monitoramento pós-fechamento (`12/12/2026`):** Runs `#69` e `#70` conferidos ao vivo na API do GitHub Actions (`success`, `16/16` steps cada; `#69` `e1a7ca99`, `2026-12-11T20:57:57Z` → `21:15:45Z`, atraso `+16h41m`; `#70` `dce197e1`, `2026-12-12T19:43:27Z` → `20:01:24Z`, atraso `+15h26m`, intervalo `22h45m`). O `#70` foi o primeiro `schedule` a exercitar a blindagem do ADR-0061: digest reproduzido a partir do artifact `k6-load-test-reports` (`ID 16636381626`) com a linha `Gatilho: schedule (+15h26m sobre 04:17 UTC)` e `31/31 scripts passaram`. O `#71` (`ID 49025334483`, `workflow_dispatch`, `22de4d4c`, `2026-12-12T20:57:09Z` → `21:15:38Z`) validou a persistência do digest: `summary.md` de `1.758` B no artifact (`ID 16639039237`, `34` arquivos), idêntico ao reproduzido localmente. Snapshot atualizado (`capturedAt: 2026-12-12T21:16:26.232Z`, `117` runs, `8` runs de `Load Tests (k6)` — `7 schedule` / `1 manual`, `missedScheduleSlots: []`, `escalationDetected: false` — sequência monotônica interrompida); critérios do ADR-0061 não atingidos (ver `OCOR-2026-12-10-03`).

### Auditoria de 24/12/2026 (`OCOR-2026-12-24-01` a `04` / Oportunidades `5.24`–`5.30`)
- **Período analisado:** 17/12/2026, 17:09:41 (BRT) a 24/12/2026, 17:09:41 (BRT) (`2026-12-17T20:09:41Z` a `2026-12-24T20:09:41Z`), modo estritamente somente-leitura sobre `HEAD` `2d394a6b`.
- **Resumo:** Analisados os `5` logs locais alinhados a `2d394a6b` (`276/276` suítes jsdom, `2.678/2.678` testes, `6/6` snapshots, `0` skipped, `0` ruídos bloqueantes, cobertura **`98,37% Stmts/Lines | 90,86% Branch | 98,14% Funcs`**; `diag-actions-cron.log` com `1` execução limpa), o snapshot fresco `logs/github-actions-snapshot.json` (`capturedAt: 2026-12-24T20:07:39.391Z`, **`76` runs** na janela: `75 success`, `1 failure` histórica `#294` resolvida em `26 min`, `25` verdes consecutivas, `0` falhas ativas), `26` commits na `main` e todos os verificadores estáticos read-only (`eslint`, `lint:chars` `882`, `actionlint 1.7.12`, `knip`, `security:check-sql` `284`, `security:check-credentials` `119`, `check-jest-console-noise`, `check-db-suites-ran --mode=jsdom` — todos `exit 0`). Catalogadas `4` ocorrências (`OCOR-2026-12-24-01`: falha histórica em `dicas.cy.js:24` resolvida em `606be80e`; `02`: cron k6 estabilizado em `+5h49m`–`+7h37m` sem omissão de slots nem alertas; `03`: `2` micro-commits exclusivos pós-CI após `AGENTS.md` §7.6; `04`: `185` ocorrências de `console.log` de `5` scripts CLI nos logs locais) e `7` novas oportunidades (`5.24`–`5.30`: `2` Altas, `3` Médias, `2` Baixas).
- **Situação dos pontos anteriores e atuais:** Todos os pontos de `5.1`–`5.23` e `OCOR-2026-12-10-01`–`05` permaneceram íntegros/operacionais; `OCOR-2026-12-24-01` resolvido na CI; `OCOR-2026-12-24-02` mitigado e estabilizado (critérios do ADR-0061 não atingidos); `OCOR-2026-12-24-03` e `04` abertos para acompanhamento; `7` propostas (`5.24`–`5.30`) registradas apenas como recomendações para avaliação futura (nenhum outro arquivo do projeto alterado).
