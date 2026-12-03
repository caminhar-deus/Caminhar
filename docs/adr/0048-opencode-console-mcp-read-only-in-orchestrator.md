# ADR-0048: MCP `opencode_console` no orchestrator, somente leitura

- **Status:** Aceito
- **Data:** 2026-12-03
- **Decisores:** mantenedor do projeto
- **Relacionados:** ADR-0022 (Front-End-Checklist), `.opencode/oh-my-opencode-slim.json`, `opencode.jsonc`, `docs/AGENTS_OPERACAO.md` §2, `docs/PLANO_ACAO_MCP_OPENCODE_CONSOLE.md`

## Contexto

O host mantém o MCP remoto `opencode_console` (`https://opencode.ai/console/mcp`) conectado por OAuth, com a credencial na tabela `credential` do banco do host e a workspace `Personal_Caminhar`. O servidor **não está declarado no disco** (`~/.config/opencode/opencode.json` lista apenas `ai-memory`): é injetado pelo serviço/Console.

O plugin slim compila `agents.<papel>.mcps` em permissões `<mcp>_*` e nega todo MCP disponível fora da lista. Medido em `opencode --standalone debug agents` (03/12/2026): os cinco papéis tinham `opencode_console_*: deny`, e por isso nenhuma tool do servidor aparecia no catálogo do agente.

A enumeração das tools **não** dependia dessa liberação: `tools/list` no endpoint, com a credencial já armazenada, devolveu 11 tools — 6 de leitura (`get_context`, `get_usage`, `list_providers`, `list_models`, `list_members`, `get_member_usage`) e 5 de mutação de workspace (`set_model_enabled`, `set_models_enabled`, `create_provider`, `create_model`, `update_model`). `get_context` confirmou papel `owner` na workspace, o que torna o risco das mutações concreto: desligar um modelo atinge todos os membros em cerca de um minuto.

## Decisão

Conceder `opencode_console` **apenas** ao orchestrator, via `agents.orchestrator.mcps` em `.opencode/oh-my-opencode-slim.json`, e negar no `opencode.jsonc` (`agent.orchestrator.permission`) as 5 tools de mutação de workspace. As 6 tools de leitura ficam liberadas.

A negação fica no host porque o `mcps` do slim só oferece granularidade por servidor (`<mcp>_*`); o bloco `agent.permission` do `opencode.jsonc` entra depois na lista compilada e a última regra que casar vence — conferido pela posição das regras (allow no índice 26, denies nos índices 52–56).

## Alternativas consideradas

- **Liberar o servidor inteiro (as 11 tools):** descartada. Daria ao agente poder de alterar o catálogo de modelos de todos os membros da workspace, sem necessidade para o caso de uso (conferir cota e catálogo).
- **Não liberar nada e manter só a enumeração por fora:** descartada como estado final. O pedido do mantenedor é que o agente consiga consultar cota/uso/modelos em sessão; a enumeração avulsa já tinha sido feita e não substitui o acesso.
- **Só `allow` por tool no `opencode.jsonc`, sem tocar em `mcps`:** não adotada. Não há evidência de que um `allow` posterior no host torne a tool visível ao agente quando o wildcard do plugin está em `deny`; o padrão já validado neste repositório (frontend-checklist, ADR-0022) é `mcps` + override no host.

## Consequências

### Positivas

- O orchestrator passa a conferir cota, uso por modelo, provedores e catálogo sem sair da sessão.
- As mutações de workspace continuam fora do alcance dos agentes, com a regra explícita e auditável no `opencode.jsonc`.
- A matriz de MCPs por papel fica documentada com a origem do servidor (injetado pelo Console, não declarado no disco).

### Negativas e riscos

- O grant é wildcard: **tool de mutação nova no servidor entra liberada** até ser adicionada ao bloco de `deny`. Revisar a lista quando o Console mudar o servidor.
- Depende da semântica “última regra que casar vence” do host; se ela mudar, os `deny` podem virar inertes. A verificação é a ordem na lista compilada.
- O slim não recarrega a quente: o catálogo do agente só muda no próximo start do host/serviço.
- O Console é serviço remoto: o uso continua exigindo autorização do usuário na sessão (AGENTS.md §6) e não deve receber código sensível.

## Revisão

Reavaliar se: (a) o servidor passar a expor tools de mutação além das 5 mapeadas; (b) o slim ganhar granularidade por tool em `mcps`; (c) o host mudar a ordem de precedência das permissões; ou (d) o mantenedor decidir que o acesso deve sair do orchestrator.
