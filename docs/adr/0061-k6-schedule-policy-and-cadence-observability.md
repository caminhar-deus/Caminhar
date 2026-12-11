# ADR-0061: Política de agendamento da suíte k6 (`17 4 * * *`) e observabilidade de cadência

- **Status:** Aceito
- **Data:** 2026-12-10
- **Decisores:** dono do projeto
- **Relacionados:** ADR-0007 (gatilhos E2E), ADR-0012 (gates da suíte k6), `.github/workflows/load-tests.yml`, `.github/workflows/test-base.yml`, `scripts/diagnostics/github-actions-helper.js`, `scripts/diagnostics/check-github-actions.js`, `scripts/summarize-k6-reports.js`, `tests/unit/github-workflows/load-tests-workflow.test.js`, `docs/retorno_da_semana.md` (`OCOR-2026-12-02-04`, `OCOR-2026-12-10-03`), `docs/PROJECT_load-tests.md`

## Contexto

O workflow [`load-tests.yml`](../../.github/workflows/load-tests.yml) executa diariamente os 31 scripts k6 (carga, performance, funcional, segurança e stress) via `cron: '17 4 * * *'` (`04:17 UTC` / `01:17 BRT`), reutilizando [`.github/workflows/test-base.yml`](../../.github/workflows/test-base.yml). Desde outubro de 2026, medições via API do GitHub Actions mostram atrasos sistemáticos de criação (`created_at`) antes de qualquer step do repositório rodar — excluindo bloqueio por `concurrency` ou fila interna de jobs:

1. **Outubro/2026 (Runs `#1`–`#16`):** atrasos entre `+4h19` e `+7h46` (mediana `+6h34`), levando à correção documental que removeu a premissa falsa de "execução na madrugada brasileira".
2. **26/11–03/12/2026 (`OCOR-2026-12-02-04`, Runs `#54`–`#61`):** escalada de `+8h49` (`#54`) para `+18h26` (`#59`) até atingir `+23h37m` no slot de `02/12` (`#61` criado apenas em `2026-12-03T03:53:36Z`, pós-meia-noite UTC), exigindo cobertura manual preventiva via `workflow_dispatch` (`#60` em `02/12 23:10Z`).
3. **03/12–10/12/2026 (`OCOR-2026-12-10-03`, Runs `#62`–`#68`):** o confronto de [`logs/github-actions-snapshot.json`](../../logs/github-actions-snapshot.json) com o histórico revelou que o retorno de `#62` para `+1h00m` em `04/12T05:17:04Z` **não** foi recuperação estável: o slot diário de **`2026-12-03 04:17 UTC` foi omitido** entre `#61` e `#62` (12 runs `schedule` em 13 dias entre `28/11` e `10/12`), enquanto `evaluateScheduledWorkflowCadence` não acusou o buraco porque o intervalo bruto entre `#61` e `#62` foi de `25,39h` (abaixo do teto `maxGapHours = 36h`). Em seguida, os 7 runs `#62`–`#68` (`7/7 success`) voltaram a subir monotonicamente de `+1h00m` (`04/12`) para `+15h29m` (`#68`, `10/12T19:45:51Z`), com mediana `+11,23h` e todos os intervalos consecutivos acima de `24h` (`24,04h` a `32,13h`).

Além disso, a auditoria do ferramental apontou três lacunas operacionais: (a) ausência de detecção de slots diários omitidos (`missedScheduleSlots`) e de escalada monotônica em `github-actions-helper.js`, além de omissão da síntese numérica de cadência na saída do CLI `check-github-actions.js`; (b) em `scripts/summarize-k6-reports.js`, `GITHUB_RUN_CREATED_AT` não tinha prioridade sobre `results?.startTime`, o horário `04:17 UTC` era fixo em string e falhas anteriores à geração de relatórios retornavam antes de emitir a linha de gatilho/atraso no `$GITHUB_STEP_SUMMARY`; e (c) `.github/workflows/load-tests.yml` não possuía guarda automatizada de contrato em `tests/unit/github-workflows/`.

## Decisão

1. **Manter `cron: '17 4 * * *'` sem mudança especulativa de horário:** o minuto `17` evita o pico do minuto `0`, e os atrasos de `+1h` a `+23h37m` ocorrem na fila externa do agendador do GitHub Actions; deslocar o horário sem garantia de SLA apenas moveria a execução de forma imprevisível (e se o atraso encolher, voltaria a cair em horário comercial sem aviso).
2. **Manter `workflow_dispatch` como contingência manual explícita e sem gatilhos `push`/`pull_request`:** testes de carga em PR/push seguem proibidos (custo de ~18 min, Postgres/Redis dedicados e variabilidade de runner compartilhado). Caso ocorra omissão de slot ou atraso `> 24h`, o operador dispara manualmente via `workflow_dispatch` (`seed-db: true`).
3. **Endurecer a observabilidade local e de CI sobre o agendamento:**
   - [`scripts/diagnostics/github-actions-helper.js`](../../scripts/diagnostics/github-actions-helper.js) passa a exportar `DEFAULT_K6_SCHEDULE_CRON` e `parseDailyCronUtc()`, e `evaluateScheduledWorkflowCadence()` passa a calcular `missedScheduleSlots` (slots diários entre o primeiro e o último run `schedule` não cobertos), `consecutiveDelayIncreases`, `delayDriftHours`, `escalationDetected` e `scheduleSeries`, emitindo alertas acionáveis tanto para omissão mascarada por `gap < 36h` quanto para escalada progressiva (`>= 3` aumentos consecutivos e deriva `>= 4h`).
   - [`scripts/diagnostics/check-github-actions.js`](../../scripts/diagnostics/check-github-actions.js) imprime linha resumida `⏱️ Cadência (Load Tests (k6))` com contagem `schedule`/`manual`, mediana, máximo, maior intervalo, tendência e slots omitidos, mantendo `⏱️ Alertas de cadência`.
   - [`scripts/summarize-k6-reports.js`](../../scripts/summarize-k6-reports.js) prioriza `GITHUB_RUN_CREATED_AT` > `results.startTime` > `fallbackTimestamp` (com `timestampSource`), deriva o horário alvo via `GITHUB_EVENT_SCHEDULE` / `DEFAULT_K6_SCHEDULE_CRON` e registra o gatilho/atraso no `$GITHUB_STEP_SUMMARY` mesmo quando nenhum relatório k6 foi gerado (falha precoce).
4. **Travar o contrato do workflow por teste unitário:** [`tests/unit/github-workflows/load-tests-workflow.test.js`](../../tests/unit/github-workflows/load-tests-workflow.test.js) lê `.github/workflows/load-tests.yml` e `.github/workflows/test-base.yml` do disco e garante paridade exata do `cron` (`minuto !== 0`) com `DEFAULT_K6_SCHEDULE_CRON`, `evaluateScheduledWorkflowCadence` e `buildScheduleMeta`, além de `concurrency.cancel-in-progress: false`, `permissions: { contents: 'read' }`, `timeout-minutes: 60` e execução de `summarize-k6-reports.js` com `always()` antes de `Upload k6 Reports`.

## Alternativas consideradas

- **Trocar `cron: '17 4 * * *'` para outro horário/minuto (ex.: `02:13 UTC` ou `00:37 UTC`):** descartada como mudança principal porque atrasos observados variam de `+1h` a `+23h37m`; sem SLA de despacho do `schedule` gratuito do GitHub, antecipar o cron não garante janela fixa e pode até piorar a previsibilidade se a fila mudar de perfil.
- **Adicionar segundo `cron` no mesmo dia ou disparar k6 em `push`/`pull_request`:** descartada pelo alto custo de runner (~18 min por bateria de 31 scripts) e pelo risco de contaminação de fila/medições, além de violar a política registrada no cabeçalho de `load-tests.yml`.
- **Substituir imediatamente o `schedule` do GitHub por um agendador externo (ex.: cron no host disparando `workflow_dispatch` via API com `GITHUB_TOKEN`):** adiada, não rejeitada — adiciona dependência de máquina local ligada e credencial de disparo remoto quando o `schedule` nativo ainda entregou `7/7` execuções na janela `04–10/12` apesar da escalada. Fica definida como opção objetiva na seção Revisão caso haja novas perdas de dia.

## Consequências

### Positivas

- Omissões de slot mascaradas por recuperação no dia seguinte (como `2026-12-03` entre `#61` e `#62`) deixam de passar silenciosas e geram alerta explícito.
- Tendências em escada (`+1h → +15,5h`) são detectadas antes de cruzarem novamente `24h` ou gerarem perda de dia.
- Falhas precoces em `load-tests.yml` passam a exibir o gatilho e o atraso no `$GITHUB_STEP_SUMMARY`, e o alinhamento entre YAML e scripts de observabilidade fica protegido por teste automatizado.

### Negativas e riscos

- A causa raiz externa (fila do agendador `schedule` do GitHub Actions) permanece fora do controle do repositório: atrasos em horário diurno e eventuais omissões continuam possíveis e precisam ser monitorados semanalmente.
- Como `GITHUB_RUN_CREATED_AT` não é variável nativa injetada automaticamente pelo runner sem exposição explícita no workflow, execuções que abortam antes do `Run Tests` usam o fallback `fallback_now` (`estimado no step de resumo`, acrescentando ~2 min de setup ao atraso real de criação).

## Revisão

Reavaliar esta decisão e migrar o disparo diário para agendador externo via `workflow_dispatch` (ou ajustar o fluxo) caso ocorra qualquer um dos sinais objetivos abaixo: (a) `>= 2` slots diários omitidos (`missedScheduleSlots`) em uma janela de 14 dias consecutivos; (b) apagão `> 48h` sem execução automática `schedule`; ou (c) o repositório passar a depender de garantia estrita de janela noturna para os testes de carga.
