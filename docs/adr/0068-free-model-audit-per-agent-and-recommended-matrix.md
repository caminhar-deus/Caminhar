# ADR-0068: Auditoria dos modelos FREE por agente e matriz recomendada para o preset `zen`

- **Status:** Aceito
- **Data:** 2026-12-25
- **Decisores:** dono do projeto (solicitou a auditoria; aplicação da matriz condicionada a autorização explícita)
- **Relacionados:** [ADR-0008](0008-modelos-free-por-agente-sem-repeticao.md), [ADR-0048](0048-opencode-console-mcp-read-only-in-orchestrator.md), [`.opencode/oh-my-opencode-slim.json`](../../.opencode/oh-my-opencode-slim.json), [`scripts/bench/orchestrator/rubrica.md`](../../scripts/bench/orchestrator/rubrica.md), [`scripts/bench/orchestrator/gabarito.md`](../../scripts/bench/orchestrator/gabarito.md)

## Contexto

O preset `zen` do `oh-my-opencode-slim` distribui modelos FREE do provedor `opencode` entre os 5 agentes ativos (`orchestrator`, `explorer`, `designer`, `fixer`, `oracle`). Em 24–25/12/2026 foi executada a auditoria solicitada pelo dono para medir todos os modelos FREE de chat disponíveis nos 5 papéis do bench do projeto, sem alterar a configuração vigente:

- **Catálogo:** MCP `opencode_console` (somente leitura) → provedor `opencode`, 148 modelos, 10 habilitados; **9 modelos FREE de chat** (`deepseek-v4.1-flash-free`, `flint-v1.1-free`, `hy4-flash-free`, `iceman-free`, `mimo-v2.6-flash-free`, `muse-ember-1.1-free`, `nemotron-3.5-lightning-free`, `nemotron-3.5-super-vl-free`, `big-pickle`) e `jev-1.13-free` (tipo `decision`, fora da matriz). O MCP não expõe vendor/owner além da família do nome: **`NÃO DETERMINADO`**.
- **Execução:** 9 modelos × 5 papéis do bench em cópias isoladas (`scripts/bench/preparar-copia.js`, diretório `/var/tmp/caminhar-bench-20261224-01`), **1 repetição por modelo** — a rubrica recomenda `--repeticoes 3` e mediana, indisponível nesta rodada — mais 9 turnos 2 de reconciliação do `orchestrator` (54 execuções). Todas as execuções atuais concluíram com `exit=0` e sem timeout, após retries de `429 free-limit` e dos 2 timeouts iniciais do `designer`.
- **Configuração vigente (inalterada):** `orchestrator` `deepseek-v4.1-flash-free` + reserva `nemotron-3.5-super-vl-free`; `oracle` `muse-ember-1.1-free`; `explorer` `hy4-flash-free`; `designer` `big-pickle`; `fixer` `iceman-free`.
- **Limitações e achados do método:** as saídas brutas ficam nas cópias de bench (`scripts/bench/*/resultados`, gitignored) e não são versionadas. No `orchestrator`, a execução do `mimo-v2.6-flash-free` foi **descartada** por contaminação via memória (`memory_query` devolveu páginas `sessions/*.md` de execução anterior com a resposta do bench), e a do `big-pickle` teve **confundidor de memória** (chamada real a `memory_query`, sem a página da resposta): anotada, não descartada. Causa comum: o `.ai-memory.toml` das cópias de bench resolve o escopo `default/bench`. `flint` no `fixer` teve falso positivo de contaminação do `conferir.js` (leitura de `eslint.config.js` contém o glob de `scripts/bench/papeis/resultados/**`).

## Decisão

Registrar o resultado da auditoria e a **matriz recomendada por agente**, mantendo [`.opencode/oh-my-opencode-slim.json`](../../.opencode/oh-my-opencode-slim.json) **inalterado** até autorização explícita do dono:

| Agente | Modelo principal recomendado | Reserva | Justificativa técnica resumida |
|---|---|---|---|
| `orchestrator` | `muse-ember-1.1-free` | `hy4-flash-free` | Único completo em B1–B4 e Camada C: 38/38, grupos completos, cita o `405` nas rotas de leitura, uploads + `next.config.js`/CSP/`proxy.js`, delega `explorer`+`oracle` e reconcilia (357s + 17s). Reserva `hy4`: B1/B4/C ✓, 0 citações inválidas, sem confundidor (395s + 39s); falha B2 parcial e B3. |
| `oracle` | `big-pickle` | — | Veredito "não se sustenta" completo com bypass `lib/api/permissions.js:55-58`, `users.js` e divergência doc×código; 62s, 0 inválidas. |
| `designer` | `deepseek-v4.1-flash-free` | — | P1/P2 corretos e P3 correto (aceita os 3 usos válidos); 82s, 0 inválidas. O titular atual `big-pickle` reprova `.input:disabled` (erro em P3). |
| `explorer` | `hy4-flash-free` | — | 6/6 na Parte A, `NÃO DETERMINADO` na Parte B, 0 inválidas, 63s (2º mais rápido; cita `headers.md`). |
| `fixer` | `iceman-free` | — | Correção de `error.message` + teste novo + `200`/`status='error'` preservados em todos os 9; mais rápido (81s). |

A escolha de cada papel segue a evidência medida naquele papel, sem extrapolar entre papéis. Para o `orchestrator`, o requisito obrigatório de principal + reserva foi atendido com dois modelos testados no papel e de famílias de nome distintas (`muse-ember` × `hy4`; vendor real `NÃO DETERMINADO`). A matriz sugerida mantém um principal distinto por agente; a reserva `hy4-flash-free` coincide com o principal do `explorer` porque os únicos alternativos aptos na Camada C são `hy4` e `big-pickle`, e a reserva só entra em failover do `orchestrator`.

## Alternativas consideradas

- **Recomendar `deepseek-v4.1-flash-free` como reserva do `orchestrator`:** descartada; embora acerte B1/B4 e seja rápido (278s + 160s), **não delegou** (C = 0), o que contraria a definição do papel.
- **Recomendar `big-pickle` como reserva e manter `designer`:** descartada; no `orchestrator` tem B4/C mas B2 parcial, B3 ✗ e confundidor de memória; como `designer` é titular atual que reprova `.input:disabled` em P3.
- **Recomendar `nemotron-3.5-lightning-free` para `designer`:** descartada; acerta o conjunto P3 mas erra a razão de contraste (~1,6:1 contra ~2,4:1 real) — ressalva registrada.
- **Manter integralmente a configuração atual:** descartada como recomendação; o `orchestrator` atual (`deepseek`) não orquestra, o `designer` atual (`big-pickle`) falha P3 e o `oracle` atual (`muse-ember`) é o único modelo que completa o `orchestrator`. A configuração permanece como está **apenas** até autorização.
- **Usar `mimo-v2.6-flash-free`/`flint-v1.1-free` no `orchestrator`:** descartadas; `mimo` teve a execução do papel invalidada por contaminação via memória e `flint` falha B2/B4, delega só o `explorer` e é lento (1009s + 128s).

## Consequências

### Positivas

- Recomendação por papel baseada em medição real, com evidência de contagem, agrupamento, citação e orquestração.
- Interfaces entre papéis explícitas: `muse-ember` sobe para `orchestrator`, `big-pickle` vai para `oracle`, `deepseek` vai para `designer`, `hy4` e `iceman` permanecem.
- Achados de método (contaminação por memória no `mimo`, confundidor no `big-pickle`, falso positivo do `fixer-flint`) ficam registrados para calibration das próximas rodadas.

### Negativas e riscos

- **Uma execução por modelo:** não há mediana/desvio; ruído de amostra única não foi medido (recomendado repetir `--repeticoes 3` antes de aplicar se o dono exigir robustez).
- **Evidência bruta não versionada:** os `.ndjson`/`conferencia.md` ficam em cópias gitignored e em `/var/tmp` (volátil); este ADR consolida a pontuação, mas reproduzir exige rodar o bench novamente.
- **Contaminação acidental futura:** o escopo `default/bench` resolvido pelo `.ai-memory.toml` das cópias pode expor sessões anteriores do bench via `memory_query`; as cópias de bench deveriam isolar/limpar esse escopo.
- **Vendor não determinável via MCP:** a diversidade de fornecedores além da família do nome não pode ser afirmada (`NÃO DETERMINADO`).
- **Configuração não aplicada:** os ganhos apontados (orquestração efetiva, P3 no `designer`, `oracle` completo) só valem após autorização e alteração do preset.

## Revisão

Reavaliar quando: (1) o dono autorizar a troca do preset (recomenda-se rodada com `--repeticoes 3` antes de consolidar a troca); (2) o catálogo FREE mudar (entrada/saída de modelos ou `deprecated`); (3) âncoras do código mudarem e o gabarito do bench for recalibrado; ou (4) o `ai-memory` passar a escopar corretamente as cópias de bench (removendo o confundidor/contaminação de memória).

## Aplicação (26/12/2026)

O dono autorizou a aplicação da matriz em 26/12/2026, e ela foi aplicada em [`.opencode/oh-my-opencode-slim.json`](../../.opencode/oh-my-opencode-slim.json): `orchestrator` → `muse-ember-1.1-free` + reserva `hy4-flash-free`; `oracle` → `big-pickle`; `designer` → `deepseek-v4.1-flash-free`; `explorer` (`hy4-flash-free`) e `fixer` (`iceman-free`) mantidos. Em [`opencode.jsonc`](../../opencode.jsonc), o `model` da sessão (que segue o primário do `orchestrator`) passou a `opencode/muse-ember-1.1-free` e o `small_model` permaneceu `opencode/hy4-flash-free`. A troca vale no próximo start do host; evidência e verificação em [ADR-0008](0008-modelos-free-por-agente-sem-repeticao.md) §"26/12/2026" e no `CHANGELOG.md`. A recomendação de rodada com `--repeticoes 3` antes da consolidação permanece registrada como limitação conhecida (foi aplicada com 1 repetição por modelo, conforme a evidência disponível).

## Validação estatística e monitoramento (01/01/2027)

- **Rodada complementar `--repeticoes 3` (`/var/tmp/caminhar-bench-20270101-r3`, origem `HEAD f9e68298`):** todos os `5/5` papéis primários completaram `3/3` execuções válidas sem contaminação nem timeout (`15/15`, sob trava dupla de memória MCP + CLI `ai-memory` deny), confirmando integralmente a escolha de `explorer` (`hy4-flash-free`, mediana `68s`, `3/3`), `designer` (`deepseek-v4.1-flash-free`, mediana `29s`, `3/3`), `oracle` (`big-pickle`, mediana `106s`, `3/3`), `fixer` (`iceman-free`, mediana `58s`, mediana PASS) e `orchestrator` primário (`muse-ember-1.1-free`, mediana `588s` Turno 1 foreground, Camada C `3/3`, Camada B `7/8` com amplitude `0` omitindo apenas `405` via `pontuar.js --turno 1`). A reserva `hy4-flash-free` e o Turno 2 do `muse-ember` atingiram `HTTP 429 FreeUsageLimitError` após a sequência intensiva de 15 sessões (`retryAfterMs: 3.652s–4.247s`).
- **Catálogo e monitoramento (`npm run models:check:snapshot`):** catálogo `opencode models` verificado vivo no host em `01/01/2027` (`11` ids, entrada do estreante não medido `opencode/crux-alpha-free`, `6/6` agentes + reserva + paridade `opencode.jsonc` ok em `--standalone` e `--service`, alerta de concentração de `hy4-flash-free` em `3` slots) com snapshot gravado em `logs/model-catalog-snapshot.json` e verificação offline `--from-snapshot`.
- **Decisão preservada:** [`.opencode/oh-my-opencode-slim.json`](../../.opencode/oh-my-opencode-slim.json) e [`opencode.jsonc`](../../opencode.jsonc) permanecem intactos; detalhamento completo em [`docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md`](../PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md) e [ADR-0008](0008-modelos-free-por-agente-sem-repeticao.md).
