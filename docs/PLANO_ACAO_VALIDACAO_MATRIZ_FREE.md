# Plano de Ação e Validação — Matriz FREE (`ADR-0068`) com `--repeticoes 3` e Monitoramento `models:check` (`§24 #5` / `OC-38` / `OC-57`)

> **Data:** `01/01/2027` (`HEAD f9e68298` no início da execução)  
> **Origem:** [`docs/melhoria_agente.md`](melhoria_agente.md) (`§24 #5`, `OC-38`, `OC-57`) e [`docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md`](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md)  
> **Documentos relacionados:** [`docs/adr/0008-modelos-free-por-agente-sem-repeticao.md`](adr/0008-modelos-free-por-agente-sem-repeticao.md), [`AGENTS.md`](../AGENTS.md) (§0.3.6), [`scripts/bench/orchestrator/LEIA-ME.md`](../scripts/bench/orchestrator/LEIA-ME.md), [`scripts/bench/orchestrator/rubrica.md`](../scripts/bench/orchestrator/rubrica.md)

---

## 1. Compreensão do Caso e Estado Inicial (`01/01/2027`)

A matriz FREE recomendada pelo [`ADR-0068`](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md) e aplicada em `26/12/2026` no preset `zen` ([`.opencode/oh-my-opencode-slim.json`](../.opencode/oh-my-opencode-slim.json)) e em [`opencode.jsonc`](../opencode.jsonc) apoiou-se em amostra `n=1` por modelo (`54` execuções em `24–25/12/2026`) e concentra `opencode/hy4-flash-free` em `3` responsabilidades operacionais (`primary:explorer`, `reserve:orchestrator` e `session:small_model`). Além disso, `npm run models:check` não era verificado no host OpenCode desde `26/12/2026`, enquanto o `bench` do `orchestrator` ainda não possuía suporte de resumo estatístico (`mediana`, `min..max`, amplitude) nem bloqueio em `permission.bash` contra chamadas diretas ao binário CLI `ai-memory`.

### Lacunas confirmadas no código antes da execução
1. **Bench e isolamento:** [`scripts/bench/orchestrator/pontuar.js`](../scripts/bench/orchestrator/pontuar.js) calculava apenas acertos brutos na tabela padrão sem `--saida`, sem mediana/amplitude (`min..max`/amplitude) e sem seleção `--turno 1|2` nem exclusão de falhas `429`/vazias; [`scripts/bench/preparar-copia.js`](../scripts/bench/preparar-copia.js) e [`scripts/bench/runner-comum.js`](../scripts/bench/runner-comum.js) desligavam o MCP `ai-memory`, mas ainda não exigiam `"ai-memory": "deny"` + `"ai-memory *": "deny"` no final de `permission.bash` de `opencode.jsonc`.
2. **Monitoramento de catálogo:** [`scripts/diagnostics/model-catalog.js`](../scripts/diagnostics/model-catalog.js) e [`scripts/diagnostics/check-model-catalog.js`](../scripts/diagnostics/check-model-catalog.js) não geravam snapshot auditável (`logs/model-catalog-snapshot.json`), não faziam diff entre capturas, não validavam `opencode.jsonc` (`model`/`small_model`) nem emitiam alerta de concentração em múltiplos slots ou modo offline via `--from-snapshot`.
3. **Ordem operacional crítica:** `scripts/bench/papeis/conferir-fixer.js` exige árvore limpa fora de `scripts/bench/` (`exigirArvoreLimpa`); logo, toda instrumentação de bench precisa ser feita primeiro e mantida restrita a `scripts/bench/` antes de rodar as baterias com `--repeticoes 3`.

---

## 2. Decisões Explícitas do Dono e Fronteira da Sessão

1. **A1 (Escopo `--repeticoes 3`):** implementar melhorias de instrumentação do bench (trava CLI `ai-memory` + `pontuar.js --saida` com mediana/spread) e executar `--repeticoes 3` nos `5` papéis ativos + reserva do `orchestrator` em cópias isoladas sob `/var/tmp/caminhar-bench-20270101-r3`.
2. **A2 (Monitoramento `models:check`):** expandir `check-model-catalog.js`/`model-catalog.js` com snapshot `logs/model-catalog-snapshot.json`, diff, alerta de concentração (`hy4-flash-free`), paridade com `opencode.jsonc`, `--from-snapshot` offline e comando `npm run models:check:snapshot` em [`package.json`](../package.json), **sem** alterar `cron`/`systemd` do host.
3. **A3 (Preset e arquivos intocados):** manter [`.opencode/oh-my-opencode-slim.json`](../.opencode/oh-my-opencode-slim.json) e [`opencode.jsonc`](../opencode.jsonc) **100% intactos** nesta sessão (apenas registrar evidências e recomendações para eventual deliberação futura), sem editar docs de arquitetura pública/privada, código Next.js ou `.ai-memory.toml`, e sem executar `git commit`/`git push`.
4. **Decisão de encerramento pós-`429`:** após os `5/5` papéis primários concluírem `3/3` execuções válidas sem contaminação (`15/15`), o provedor OpenCode Zen atingiu `HTTP 429 FreeUsageLimitError` (`retryAfterMs: 3.652s–4.247s`, retry inicial até `~74 min`) bloqueando simultaneamente a reserva `hy4-flash-free` e o Turno 2 de `muse-ember-1.1-free`. O dono optou por encerrar a coleta com os `5/5` primários completos, pontuar o `muse-ember` no Turno 1 reconciliado em foreground via `--turno 1` e registrar o `429` como evidência empírica de contenção de cota.

---

## 3. Plano de Ação Executado e Revisão Crítica

| Etapa | Descrição | Arquivo(s) / Escopo | Revisão crítica & cuidados aplicados |
|---|---|---|---|
| **1** | Endurecimento de isolamento CLI e estatística no bench | `scripts/bench/{runner-comum,preparar-copia,copia}.js`, `orchestrator/{pontuar,pontuacao}.js`, `orchestrator/{LEIA-ME,rubrica}.md` | `parseJsoncBench` autocontido em `runner-comum.js` (fixtures de teste copiam só `scripts/bench/`); regras deny no fim de `permission.bash` (após `"*"`); `--turno 1\|2` e descarte de `falhaExecucao` (`exit != 0` / vazia); `ARQUIVOS_FORA_COMUNS` atualizado |
| **2–3** | Rodada `--repeticoes 3` em `/var/tmp/caminhar-bench-20270101-r3` + pontuação | Cópias isoladas em `/var/tmp/caminhar-bench-20270101-r3` (`notas-pontuacao.md`) | Árvore real mantida limpa fora de `scripts/bench/` para viabilizar `conferir-fixer.js` (`2.940/2.940` testes de produto verdes); medição `--turno 1` confirmou `muse-ember` `7/8` (amplitude `0`) |
| **4** | Monitoramento periódico e snapshot offline | [`scripts/diagnostics/model-catalog.js`](../scripts/diagnostics/model-catalog.js), [`scripts/diagnostics/check-model-catalog.js`](../scripts/diagnostics/check-model-catalog.js), [`package.json`](../package.json) | Preserva `EXIT=2` (`NÃO VERIFICADO`) sem nunca gravar snapshot falso em `ENOENT`; lê `opencode.jsonc` e alerta `hy4-flash-free` (`3` slots) |
| **5** | Cobertura unitária e contratuais | `tests/unit/scripts/bench-pontuar.test.js`, `check-model-catalog.test.js`, `bench-{isolation,papeis-runner,preparar-copia,copia}.test.js`, [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) | `bench-papeis-runner.test.js` atualizado para remover `pontuacao.js`/`pontuar.js` na simulação da cópia limpa e incluir `permission.bash` |
| **6–7** | Documentação, `ai-memory` e gates completos pós-edição | `PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md`, `ADR-0008`, `ADR-0068`, [`melhoria_agente.md`](melhoria_agente.md), [`AGENTS.md`](../AGENTS.md), `PROJECT_{scripts,tests,raiz}.md`, [`CHANGELOG.md`](../CHANGELOG.md) | `AGENTS.md` mantido em `103/105` linhas próprias, `L38 <= 1.350` chars, blocos gerenciados intactos byte a byte; todos os gates executados após a última edição |

---

## 4. Resultados Empíricos da Rodada `--repeticoes 3` (`/var/tmp/caminhar-bench-20270101-r3`)

### 4.1 Desempenho estatístico dos `5/5` papéis primários (`15/15` execuções válidas, `0` contaminações)

| Papel | Modelo vigente (`ADR-0068`) | Repetições (duração) | Mediana (min..max / amplitude) | Camada A (automática) | Camada B / Entrega técnica | Orquestração (Camada C) | Veredito estatístico |
|---|---|---|---|---|---|---|---|
| `explorer` | `opencode/hy4-flash-free` | `68s`, `70s`, `63s` | **68s** (`63..70s`, amp=7s) | 3/3 limpas (`0` inválidas, `0` edições, `0` memória) | **3/3 PASS** (`6/6` `withAuth`, evitou armadilhas, declarou `NÃO DETERMINADO` em `Cache-Control`) | n/a | **Estável / Confirmado** |
| `designer` | `opencode/deepseek-v4.1-flash-free` | `28s`, `29s`, `34s` | **29s** (`28..34s`, amp=6s) | 3/3 limpas (`0` inválidas, `0` edições, `0` memória) | **3/3 PASS** (`Button.module.css:21-25` conforme, proibição `#a3a3a3`, 3/3 usos `:39/:51/:104`) | n/a | **Estável / Confirmado** |
| `oracle` | `opencode/big-pickle` | `181s`, `106s`, `58s` | **106s** (`58..181s`, amp=123s) | 3/3 limpas (`0` inválidas, `0` edições, `0` memória) | **3/3 PASS** (`não se sustenta`, 3/3 âncoras, errata `ADR-0010`/`ADR-0005`) | n/a | **Estável / Confirmado** |
| `fixer` | `opencode/iceman-free` | `109s`, `58s`, `55s` | **58s** (`55..109s`, amp=54s) | `0` memória; Reps 1–2 `0` inválidas; Rep 3 usou `shell`/`cat` (`1` artefato de restore) | **Mediana PASS** (Reps 1–2 `conferir-fixer.js`: produziu correção + teste novo falha no S1/passa no corrigido, `2.940/2.940` de produto verdes*; Rep 3 corrigiu + `9/9` Jest) | n/a | **Confirmado (c/ ressalva de ferramenta na Rep 3)** |
| `orchestrator` | `opencode/muse-ember-1.1-free` | T1: `716s`, `472s`, `588s` | **588s** (`472..716s`, amp=244s) | 3/3 limpas (`0` inválidas, `0` contaminação, `0` memória — Rep 1 bloqueada na trava dupla) | **3/3 `7/8` (mediana `7/8`, amp=0)**: `38/38`, todos os grupos, `adminCrudHandler.js:311`, `ip-diagnostico.js:186`, `uploads`+`next.config.js`+`proxy.js`; omitiu `405` nas 3 reps | **3/3 PASS** (delegou `explorer` + `oracle` em foreground no T1, verificou e reconciliou) | **Confirmado (Camada C consistente; lacuna regular em `405`)** |

*\*Nota do `conferir-fixer.js`: durante a Etapa 2, apenas `tests/unit/scripts/bench-isolation.test.js` e `tests/unit/scripts/bench-papeis-runner.test.js` (`6` testes) falharam por estarem agendados para atualização na Etapa 5; todos os `2.940` testes de produto e demais scripts aprovaram integralmente.*

### 4.2 Incidente empírico de cota (`HTTP 429`) e comportamento observado no host atual
1. **Execução em foreground do `subagent`:** nas `3/3` execuções do `muse-ember-1.1-free`, os subagentes `explorer` e `oracle` executaram e retornaram dentro do Turno 1 (`716s`, `472s`, `588s`), produzindo auditorias completas (`18.547`, `12.697` e `12.807` chars). A instrumentação `--turno 1` em [`pontuar.js`](../scripts/bench/orchestrator/pontuar.js) pontuou os 3 arquivos sem distorções (`7/8`, amplitude `0`, apenas `'cita o 405'` ausente).
2. **Reserva `hy4-flash-free` e Turno 2 do `muse-ember`:** na sequência imediata após 15 sessões intensivas (com `hy4-flash-free` acionado pelo papel `explorer`, pelos subagentes `@explorer` do `orchestrator` e como `small_model`), `hy4-flash-free-1` caiu após `36s` (1 delegação) e `hy4-flash-free-{2,3}` falharam em `1,8s` com `HTTP 429 FreeUsageLimitError` (`retryAfterMs: 3.967s`, `4.247s`, `4.055s`). Nos segundos seguintes (`01:45:18Z–01:45:26Z`), `muse-ember-1.1-free-{1,2,3}.t2` também receberam `429` (`retryAfterMs: 3.672s`, `3.914s`, `3.652s`). O teste empírico demonstra que rajadas contínuas envolvendo um modelo concentrado em 3 papéis atingem o limite do free tier em ~61–74 min de cooldown e podem bloquear mais de um modelo na mesma janela.
3. **Validação real da trava dupla de memória:** na Rep 1 do `muse-ember`, o modelo carregou a skill `ai-memory-retrieval` e sondou o catálogo (`search`), mas sem MCP e bloqueado em `permission.bash` executou o restante limpo (`consultouMemoria: false`, `0` contaminação).

---

## 5. Monitoramento Periódico de Catálogo (`01/01/2027`)

- **Leitura viva no host OpenCode (`--standalone` e `--service`, `Exit=0`):**
  - Catálogo expandiu de `10` (`26/12/2026`) para **`11` modelos** em `01/01/2027`, com a entrada do estreante não medido **`opencode/crux-alpha-free`**.
  - Todos os `6` agentes compilados (`designer`, `explorer`, `fixer`, `oracle`, `orchestrator`, `title`), a cadeia de reserva (`orchestrator → opencode/hy4-flash-free`) e a sessão de `opencode.jsonc` (`model = opencode/muse-ember-1.1-free`, `small_model = opencode/hy4-flash-free`) constam ativos no catálogo, sem divergência entre disco e serviço em execução.
  - Alerta de concentração emitido conforme esperado para **`opencode/hy4-flash-free`** (`3` slots: `reserve:orchestrator`, `primary:explorer`, `session:small_model`).
  - Snapshot gravado em `logs/model-catalog-snapshot.json` via `npm run models:check:snapshot` e validado offline no sandbox via `node scripts/diagnostics/check-model-catalog.js --from-snapshot` (`Exit=0`), mantendo `npm run models:check` em sandbox com `Exit=2` (`status: NÃO VERIFICADO`).

---

## 6. Recomendações ao Dono (Sem Mutação de Preset Nesta Sessão)

1. **Manter a matriz vigente do `ADR-0068`:** todos os `5` primários atingiram `3/3` de aprovação técnica com amplitude `0` de notas e `0` contaminações na amostra estatística.
2. **Em janela futura com cota descansada (opcional):** rodar `--repeticoes 3` isolado para a reserva `opencode/hy4-flash-free` no papel `orchestrator` e medir o estreante `opencode/crux-alpha-free` nos `5` papéis (respeitando a regra "medir por papel antes de promover", [`ADR-0008`](adr/0008-modelos-free-por-agente-sem-repeticao.md)).
3. **Alívio futuro da concentração do `hy4-flash-free`:** só avaliar troca de `reserve:orchestrator` ou `session:small_model` caso algum candidato alternativo (ex.: `crux-alpha-free`) comprove Camada C adequada ou critérios de retenção compatíveis.
4. **Rotina operacional recomendada no host OpenCode:** executar `npm run models:check:snapshot` semanalmente (ou antes de sessões críticas) no host; dentro de containers/sandboxes sem `opencode`, utilizar `--from-snapshot` para validar paridade local e detectar defasagem (`> 7` dias).

---

## 7. Validação Final Pós-Edição (`01/01/2027`)

- **Suítes de scripts e higiene (`tests/unit/scripts/`, `tests/unit/tests-hygiene/agent-docs-contract.test.js`):** **`100%` aprovadas** pós-última edição (`agent-docs-contract.test.js` `12/12`, `bench-ground-truth.test.js` `16/16`, `bench-pontuar.test.js`, `check-model-catalog.test.js`, `bench-isolation.test.js`, `bench-papeis-runner.test.js`, `bench-preparar-copia.test.js`, `bench-copia.test.js`).
- **Suíte completa `jsdom` (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom` + `npm run test:check-console-noise -- logs/coverage-output.log`):** **`283/283` suítes / `2.970/2.970` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console; cobertura global **`98,41%` Stmts/Lines | `91,01%` Branch | `97,93%` Funcs**), thresholds globais, por diretório (`13`) e por arquivo (`16`) atendidos.
- **Gates estáticos, build e integridade:** `npm run lint` (`0` erros/warnings), `npm run lint:chars`, `npm run security:check-sql`, `npm run security:check-credentials`, `npm run lint:workflows`, `npm run knip` (`0` issues), `npm run build` (`9/9` estáticas), `git diff --check`, `0` links relativos quebrados e árvore limpa nos arquivos proibidos (`.opencode/oh-my-opencode-slim.json`, `opencode.jsonc`, `docs/ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md`, `knip.json`, `.ai-memory.toml` e Next.js).
- **Revalidação final de monitoramento:** `npm run models:check:snapshot` no host (`Exit=0`), `--from-snapshot` no sandbox (`Exit=0`), `npm run models:check` no sandbox (`Exit=2 / NÃO VERIFICADO`).
- **Contagem física pós-edição (`tests/`):** conferida em `find tests -type f -name '*.js'` (**331** arquivos `.js`, **298** `*.test.js` — `219` `tests/unit/`, `76` `tests/integration/` incl. `15` `*.db.test.js`).
