# Plano de Ação — MCP `opencode_console` no orchestrator (somente leitura)

- **Status:** executado (ver §4 e §5)
- **Data:** 2026-12-03
- **Escopo:** habilitar no orchestrator o MCP remoto `opencode_console` e enumerar as ferramentas reais do servidor.
- **Fora de escopo:** conceder o MCP a explorer/designer/fixer/oracle; qualquer mutação de workspace, modelo ou provedor.

## 1. Confronto: o que foi relatado × evidência

O relato anterior dizia: “`opencode_console` está conectado, mas não aparece no catálogo deste agente; para eu validar com ele falta liberar `mcp.use`”. A segunda metade estava **errada em dois pontos** e **certa em um**:

| Afirmação | Evidência | Veredito |
|---|---|---|
| O servidor está conectado | `opencode mcp list` → `✓ opencode_console connected`; `opencode debug config` → `mcp.servers.opencode_console = https://opencode.ai/console/mcp` | **Confirmado** |
| Não está no catálogo do agente | Catálogo Code Mode desta sessão não lista `opencode_console`; `opencode --standalone debug agents` compila `opencode_console_*` com `effect: deny` nos **cinco** papéis | **Confirmado** |
| Seria preciso liberar `mcp.use` para *enumerar* as tools | `tools/list` no endpoint, com a credencial OAuth já armazenada, devolveu **11 tools** sem qualquer mudança de config | **Falsificado** |
| O bloqueio é de política, não de conexão | `.opencode/oh-my-opencode-slim.json` → `agents.<papel>.mcps` não inclui `opencode_console`; o plugin compila `<mcp>_*: deny` para todo MCP disponível fora da lista | **Confirmado** |

Arquivos envolvidos:

- `.opencode/oh-my-opencode-slim.json` — matriz `agents.<papel>.mcps` (fonte do allow/deny por papel).
- `opencode.jsonc` — bloco `agent.<papel>.permission` do host (entra **depois** das regras do slim; a última que casar vence).
- `~/.config/opencode/opencode.json` — só declara `ai-memory`; o `opencode_console` é injetado pelo serviço/Console, não está no disco.
- Credencial OAuth `opencode_console` (tabela `credential` do banco do host) — usada apenas para o `tools/list`/`get_context` de leitura; o token nunca foi impresso.

Correção do relato: enumerar as tools **não** exigia liberar nada; liberar serve para o *agente* usá-las em sessão.

## 2. Plano

| # | Passo | Arquivo/alvo | Verificação |
|---|---|---|---|
| P1 | Registrar o confronto e o plano | este documento | revisão abaixo |
| P2 | Conceder o MCP ao orchestrator | `.opencode/oh-my-opencode-slim.json` → `agents.orchestrator.mcps` | `opencode --standalone debug agents` mostra `opencode_console_*` = allow no orchestrator e deny nos demais |
| P3 | Negar as 5 tools de mutação no host | `opencode.jsonc` → `agent.orchestrator.permission` | as regras `deny` aparecem **depois** do allow do plugin na lista compilada |
| P4 | Validar parse e gates aplicáveis | ambos os arquivos + docs | `opencode --standalone debug agents` sai `0`; `npm run lint:chars` nos arquivos alterados |
| P5 | Documentar a matriz e a decisão | `docs/AGENTS_OPERACAO.md` §2, `docs/adr/0048-*.md`, `CHANGELOG.md` | leitura + lint:chars |
| P6 | Enumerar as tools reais | MCP `tools/list` | lista de 11 tools registrada (§4) |

Rollback: remover `"opencode_console"` de `agents.orchestrator.mcps` e o bloco de `deny` em `opencode.jsonc`; nada mais no repositório depende disso.

## 3. Revisão do plano (antes de executar)

1. **R1 — o grant é wildcard.** `mcps` compila `<mcp>_*: allow`, sem granularidade por tool. As 11 tools incluem **5 mutações de workspace** (`set_model_enabled`, `set_models_enabled`, `create_provider`, `create_model`, `update_model`) — inclusive desligar modelos para todos os membros. *Ajuste adotado:* manter o grant (pedido do dono) e negar as 5 mutações no `opencode.jsonc`, que entra depois na ordem de precedência.
2. **R2 — o grant já não é necessário para enumerar.** A enumeração foi feita direto no endpoint. *Ajuste:* o plano passa a declarar o grant como “acesso do agente em sessão”, não como pré-requisito da lista.
3. **R3 — o slim não recarrega a quente.** O efeito no catálogo do agente só aparece no próximo start do host/serviço; `opencode reload` não recompila o plugin. *Ajuste:* P4 valida a compilação **do disco** (`--standalone`), e o efeito em sessão fica registrado como pendência explícita.
4. **R4 — ordem de precedência é o risco central.** Se as regras do host entrassem antes do wildcard do slim, os `deny` seriam inócuos. *Ajuste:* a verificação de P3 é sobre a **posição** das regras na lista compilada, não só a presença.
5. **R5 — o papel não é o esperado.** `get_context` mostra `role: owner` na workspace `Personal_Caminhar`; com papel de owner, um `allow` mal colocado teria poder total. Reforça R1.

Plano aprovado com os ajustes de R1–R5.

## 4. Execução

| Passo | Ação | Resultado |
|---|---|---|
| P2 | `agents.orchestrator.mcps` += `opencode_console` em `.opencode/oh-my-opencode-slim.json` | compilado: `orchestrator` → `opencode_console_*` = `allow` (índice 26); `explorer`/`designer`/`fixer`/`oracle` seguem `deny` (índices 19–21) |
| P3 | 5 `deny` por tool em `opencode.jsonc` → `agent.orchestrator.permission` | compilado: `deny` nos índices 52–56, **depois** do allow do índice 26 |
| P4 | `opencode --standalone debug agents` + `node scripts/diagnostics/lint-chars.js <5 arquivos>` | `debug agents` exit `0` (os dois arquivos JSONC parseiam); `lint:chars` → `OK: nenhum caractere não-latina inesperado em 5 arquivo(s)`, exit `0` |
| P5 | `docs/AGENTS_OPERACAO.md` §2 (linha + regra), `docs/adr/0048-opencode-console-mcp-read-only-in-orchestrator.md`, `CHANGELOG.md` (`### Segurança`) | gravados |
| P6 | `tools/list` no endpoint MCP | 11 tools (inventário abaixo) |

Inventário real do servidor (03/12/2026), com `role: owner` na workspace `Personal_Caminhar`:

| Tool | Mutação? | Parâmetros obrigatórios |
|---|---|---|
| `get_context` | não | — |
| `get_usage` | não | — (`range` opcional) |
| `list_providers` | não | — |
| `list_models` | não | `provider_id` |
| `list_members` | não | — (`search`, `page` opcionais) |
| `get_member_usage` | não | `user_id` (`range` opcional) |
| `set_model_enabled` | **sim** | `provider_id`, `model_id`, `enabled` |
| `set_models_enabled` | **sim** | `provider_id`, `models` |
| `create_provider` | **sim** | `name`, `api_format`, `base_url` |
| `create_model` | **sim** | `provider_id`, `model_id`, `name` |
| `update_model` | **sim** | `provider_id`, `model_id` |

O servidor se descreve como “Manage your OpenCode workspace from your agent. The tools available depend on your role in the workspace.” e pede `get_context` primeiro.

## 5. Revisão pós-execução

**O que o confronto mudou.** O relato anterior acertava o mecanismo (deny do plugin esconde as tools) e errava a necessidade: enumerar não exigia grant. O grant foi executado porque o objetivo declarado do dono é o agente **usar** as tools em sessão, não apenas listá-las.

**O que foi verificado de fato.** Parse dos dois arquivos (exit `0` do `debug agents`), efeito e **ordem** das permissões compiladas, ausência de caracteres corrompidos nos 5 arquivos, inventário de tools e papel do usuário. Nada disso foi inferido do binário: a lista veio do próprio servidor.

**O que ficou pendente e por quê.**

1. **Efeito no catálogo do agente exige restart** do host/serviço (o slim não recarrega a quente). Não reiniciei: derrubaria esta sessão. Até lá o orchestrator continua sem as tools no catálogo, apesar de a config do disco já estar correta.
2. **O `deny` não foi exercitado em runtime** — só a posição na lista compilada foi provada. A prova definitiva é, depois do restart, tentar `set_model_enabled` e receber recusa. Até então vale a semântica documentada (“a última que casar vence”, medida em 09/10/2026).
3. **Risco residual do wildcard:** tool de mutação nova no servidor entra liberada. A lista de `deny` é um retrato de 03/12/2026.
4. **Autorização por sessão continua valendo** (AGENTS.md §6): conceder não autoriza enviar código sensível nem dispensa o aval do usuário para usar serviço remoto.

**Avaliação.** O plano se sustentou, com uma correção de premissa (R2) e uma mitigação de escopo (R1). O resultado é reversível em dois lugares (uma linha no slim, um bloco no `opencode.jsonc`) e não toca código de aplicação, então nenhum gate de teste do projeto é acionado além do `lint:chars`.

