# ADR-0035: Ativação completa do ai-memory no projeto, com LLM opcional por chave de ambiente

- **Status:** Aceito
- **Data:** 2026-11-06
- **Decisores:** dono do projeto (pacote de ações aprovado em sessão)
- **Relacionados:** página de memória `decisions/2026-10-04-llm-provider-desativado.md` (decisão anterior, revertida aqui); `AGENTS.md` §3; `.ai-memory.toml`; `~/.config/opencode/plugins/ai-memory-opencode2.ts`; `~/.config/opencode/opencode.json`; `docs/ai-memory-error.md`; ADR-0008 (benches); `scripts/bench/runner-comum.js`; `scripts/bench/orchestrator/LEIA-ME.md`

## Contexto

O ai-memory já estava instalado no projeto (servidor HTTP em `127.0.0.1:49374`, banco local, MCP registrado no OpenCode, hooks de captura), mas funcionava em modo parcial. Uma auditoria feita em 2026-11-06 encontrou cinco lacunas:

1. **Captura de subagentes descartada** — `drop_subagent_captures = "true"` no `.ai-memory.toml` fazia as sessões dos subagentes do slim não serem gravadas.
2. **Briefing desligado** — o bloco `[briefing]` não injetava o resumo do projeto no início da sessão, obrigando recalls manuais.
3. **Captura do assistente desligada** — o plugin do OpenCode gravava só prompts/tool calls, sem as respostas do assistente, e rodava fora do modo allowlist.
4. **LLM desativado** — o servidor respondia `no LLM provider configured` para `memory_query(answer=true)` e `memory_consolidate`, por decisão anterior registrada em `decisions/2026-10-04-llm-provider-desativado.md`.
5. **Higiene pendente** — projetos órfãos (`Caminhar/Caminhar`, `default/chain-test`, `default/scratch`), sessões abertas antigas, handoffs vencidos e 43 achados de lint (duplicatas de sessões de bench, páginas frias) acumulados.

Também foi observado *drift* de versão: servidor/container em **3.4.2** e cliente nativo em **3.4.3**. O `docker pull` da imagem `latest` informa "up to date", ou seja, o client mais novo ainda não tem imagem correspondente publicada — a compatibilidade de protocolo foi verificada e não bloqueia a captura.

## Decisão

Ativar o ai-memory por completo no projeto, com estas escolhas:

1. **Gravar capturas de subagentes**: `drop_subagent_captures = "false"` no `.ai-memory.toml` (subagentes passam a gerar sessões/observações; o custo é mais volume, avaliado como aceitável para o slim).
2. **Injetar briefing no início da sessão**: `[briefing] inject_on_session_start = "true"` com `max_chars = 4000`.
3. **Captura do assistente e allowlist**: reinstalar os hooks do OpenCode no modo `allowlist` com `--capture-assistant`, e manter `AI_MEMORY_CAPTURE_ASSISTANT=true` no ambiente do container. Repositórios sem marcador `.ai-memory.toml` não enviam nada.
4. **Habilitar LLM via provedor compatível com OpenAI** (`openai-compat`) apontando para o endpoint compatível do Google Gemini (`https://generativelanguage.googleapis.com/v1beta/openai`), com o modelo **`gemini-3.5-flash`** (validado por `ai-memory llm-test`), e a chave fornecida **apenas por arquivo de ambiente protegido** (`~/.config/ai-memory/llm.env`, `chmod 600`), nunca em linha de comando, prompt, `.env` versionado ou página de memória. Esta decisão **substitui** a de 2026-10-04 que mantinha o LLM desligado.
5. **Manter `AI_MEMORY_CONSOLIDATE_ON_SESSION_END` desligado** (padrão): a consolidação automática ao fim da sessão fica sob demanda, para não gerar custo de LLM sem intenção explícita.
6. **Higiene única**: encerrar sessões antigas, cancelar handoffs vencidos e remover projetos órfãos por `purge-project --confirm` (delete lógico). Não apagar páginas de sessão de bench só para zerar avisos de lint; elas são mantidas como histórico e o lint é informativo.
7. **Manter o servidor em loopback** (`127.0.0.1:49374`), sem autenticação, por ser acesso local de um único operador. Expor a porta exige, antes, `ai-memory auth enable`, restart do servidor e troca do MCP do OpenCode para o bridge stdio (`ai-memory mcp-bridge --server-url http://127.0.0.1:49374 --no-session-id`), porque o registro HTTP remoto não carrega token.
8. **Backup diário do data dir**: script `~/.local/bin/ai-memory-backup.sh` + timer systemd de usuário `ai-memory-backup.timer` (03:00, `Persistent=true`, `RandomizedDelaySec=300`), com retenção de 14 dias em `~/.cache/ai-memory-backups/ai-memory-AAAA-MM-DD.tar.gz`. O script valida o tarball com `tar -tzf`, grava em arquivo temporário e só então renomeia (snapshot anterior preservado em caso de falha). O destino precisa ficar sob `$HOME` ou o diretório do projeto: o wrapper roda em container auxiliar e não monta `/tmp`.

## Isolamento do bench (2026-11-06)

A ativação completa expôs um efeito colateral da captura: os benches do projeto abrem **sessões reais** do OpenCode, e o plugin grava cada sessão no projeto do `.ai-memory.toml` mais próximo do cwd. A bateria 9×5 (03–04/11/2026) rodou em `/var/tmp/free-matrix`, mas o marcador da cópia declarava `workspace = "pessoal"` e `project = "caminhar"`; por isso ~55 sessões de medição (36 de `/tmp/opencode/free-matrix`, hoje removida, e 19 de `/var/tmp/free-matrix`) entraram no histórico real e respondem pelos 15 avisos de título duplicado do lint.

**Decisão:** o bench só roda numa **cópia isolada** cujo `.ai-memory.toml` declara `workspace = "default"` e `project = "bench"`, e essa alteração é **commitada na cópia** — os runners restauram arquivo rastreado com `git checkout --`, então um marcador apenas modificado voltaria ao valor antigo na primeira execução. Os dois runners (`scripts/bench/orchestrator/rodar.js` e `scripts/bench/papeis/rodar.js`) chamam `exigirIsolamentoDeBench()` de `scripts/bench/runner-comum.js` antes de qualquer spawn, inclusive do `opencode models`; marcador diferente aborta a bateria com a instrução de correção. O procedimento de preparação da cópia está em `scripts/bench/orchestrator/LEIA-ME.md` §"Isolamento da memória".

**Acréscimo de 14/11/2026 (ver ADR-0008 §"13/11/2026", "Instrumento"):** o isolamento do marcador impede sujar o histórico real, mas não o contrário — o projeto `default/bench` acumula as páginas de sessão de quem já rodou a tarefa, e `memory_query` as devolve ao modelo. A cópia passa a desligar o MCP `ai-memory` no `opencode.jsonc` (`"disabled": true`), e `exigirIsolamentoDeBench()` passou a ser a guarda única: `exigirMarcadorDeBench()` (projeto de medição) + `exigirMemoriaDesligada()` (MCP desligado), as duas fail-closed e cobertas por `tests/unit/scripts/bench-isolation.test.js`. As páginas antigas de `default/bench` permanecem como histórico, inertes porque ninguém as lê.

As sessões antigas permanecem em `pessoal/caminhar` como histórico, pela mesma decisão do item 6 de não apagar páginas para zerar lint. Depois da troca de projeto da cópia, o `ai-memory audit-contamination` pode apontar essas sessões históricas ao re-resolver o cwd: falso positivo histórico esperado.

### Alternativas descartadas nesta subdecisão

- **Apagar as ~55 páginas de sessão de bench:** destrói o mesmo histórico que o item 6 preservou; o lint é informativo, não gate.
- **Desligar a captura dos spawns por variável de ambiente (`AI_MEMORY_CAPTURE_OWNER`):** o `opencode run` conecta ao serviço de background por padrão e o plugin roda no processo do serviço, sem herdar o ambiente do filho; só `--standalone` permitiria isso, e mudaria o modo de execução que o bench mede.
- **Manter o marcador `pessoal/caminhar` na cópia e só filtrar o lint:** a poluição continua, e o recall do projeto real (`memory_query`, `answer=true`, briefing) passaria a devolver sessões de medição — confundidor já observado na bateria 9×5, quando execuções leram a página-resposta de uma execução anterior.

## Alternativas consideradas

- **Manter o LLM desligado** (decisão de 2026-10-04): descartada pelo dono; sem LLM não há `answer=true` nem consolidação automática, e o objetivo é usar o recall completo.
- **Consolidar automaticamente ao fim de cada sessão** (`AI_MEMORY_CONSOLIDATE_ON_SESSION_END=true`): descartada por custo e por gerar páginas sem revisão; a consolidação continua explícita.
- **Apagar as páginas duplicadas de sessões de bench**: descartada. Os 15 avisos de título duplicado vêm de execuções repetidas do mesmo benchmark; apagar ~200 páginas de sessão para limpar avisos informativos destrói histórico sem ganho funcional. O lint segue como sinal, não como gate.
- **Reinstalar o servidor em 3.4.3**: não há imagem publicada; a tentativa de `docker pull` não trouxe versão nova. Ficou registrado o *drift* e a decisão de não recompilar a imagem localmente.

## Consequências

### Positivas

- Recall de sessões e subagentes fica completo, incluindo o texto do assistente.
- O briefing automático reduz idas manuais à memória no começo de cada sessão.
- `memory_query(answer=true)` e consolidação passam a funcionar quando a chave for configurada.
- Estado limpo: 1 sessão aberta (a corrente), 0 handoffs pendentes, 2 projetos (`pessoal/caminhar` e `default/_global`).
- Índices verificados: FTS 1078/1078 páginas e 25790/25790 observações; embeddings 1078 linhas, 0 páginas sem vetor; spool vazio.

### Negativas e riscos

- **Custo de LLM**: consultas com `answer=true` e consolidações passam a consumir tokens do provedor escolhido.
- **Privacidade**: trechos de memória serão enviados ao provedor de LLM; a chave fica em arquivo protegido, mas o conteúdo sai da máquina. Não usar provedor sem contrato de dados adequado.
- **Contexto**: o briefing consome até 4000 caracteres em toda sessão; se o modelo local ficar apertado, reduzir ou desligar no marcador.
- **Drift de versão** 3.4.2 (servidor) × 3.4.3 (cliente) permanece até o upstream publicar a imagem; monitorar o changelog.
- **Backup automático cobre só o data dir**: o tar diário (~33 MB) inclui `wiki/`, `db/` e o `config.toml` interno; ficam de fora credenciais, configs externas (`~/.config/opencode/*`), ledgers crus, logs e a chave do LLM. A retenção de 14 dias ocupa ~460 MB. O teste de restore (`ai-memory restore --from <tar> --force`) ainda é manual.
- **Delete lógico**: os projetos purgados somem da API e da busca, mas os bytes permanecem no arquivo SQLite até um `VACUUM`/`--compact`.

## Revisão

- Reavaliar quando a imagem 3.4.3 (ou superior) for publicada e o container puder ser atualizado.
- Reavaliar custo/benefício do LLM após algumas semanas de uso real; se o custo ou a política de dados do provedor forem inaceitáveis, voltar ao modo sem LLM e registrar novo ADR.
- Reavaliar `max_chars` do briefing se o contexto do modelo principal ficar apertado.
- Reavaliar o projeto de medição `default/bench` se o ai-memory publicar override de projeto por execução ou se os benches passarem a rodar em ambiente dedicado permanente; a regra permanece: nenhuma sessão de bench no projeto real.
- Se a porta deixar de ser loopback, habilitar autenticação antes de expor, com backup de `~/.config/opencode/opencode.json` e SHA256, `ai-memory auth enable`, restart do servidor, MCP do OpenCode no bridge stdio e hooks reaplicados.
- Testar o restore do backup diário periodicamente (por exemplo, a cada trimestre) num data dir separado; o timer só prova que o tar é válido, não que o restore funciona.
- Revisar a retenção de 14 dias se o volume de dados crescer muito.

## Adendo — 2026-12-08: modelo do LLM trocado para `gemini-3.1-flash-lite`

O item 4 da decisão fixava o modelo `gemini-3.5-flash`; ele passa a ser **`gemini-3.1-flash-lite`** por pedido do dono, sem mudança de provedor (`openai-compat`), endpoint (`https://generativelanguage.googleapis.com/v1beta/openai`), chave (`LLM_API_KEY` por ambiente) ou escopo de uso. O motivo declarado foi apenas a troca do modelo; nenhum outro motivo foi registrado.

- **Aplicação:** container `ai-memory` recriado em 2026-12-08 com o mesmo volume `ai-memory-data:/data`, a mesma porta `127.0.0.1:49374`, `--restart unless-stopped` e as demais variáveis inalteradas (`AI_MEMORY_DATA_DIR`, `AI_MEMORY_ALLOWED_HOSTS`, `AI_MEMORY_IN_CONTAINER`, `AI_MEMORY_CAPTURE_ASSISTANT`); só `AI_MEMORY_LLM_MODEL` mudou. A chave foi lida do ambiente do container anterior via `export` e repassada com `-e LLM_API_KEY`, nunca pela linha de comando.
- **Verificação:** o catálogo do Gemini lista `models/gemini-3.1-flash-lite`; `ai-memory status` reporta `llm: openai-compat/gemini-3.1-flash-lite`; `ai-memory llm-test --server` respondeu `ok: true` em 3570 ms.
- **Consequência:** as referências ao modelo em `decisions/2026-10-04-llm-provider-desativado.md` descrevem o estado anterior a este adendo. O restante da decisão (LLM opcional, consolidação sob demanda, chave fora do repositório) permanece válido.

## Adendo — 2026-12-15: alinhamento de versão em `ai-memory 3.7.5` (client e server)

- **Contexto:** o *drift* histórico registrado na criação deste ADR (`3.4.2` servidor × `3.4.3` cliente) foi superado com as atualizações subsequentes do serviço local.
- **Verificação (`ai-memory status` em `2026-12-15`):** confirmou **`ai-memory 3.7.5 (server)`** e **`ai-memory 3.7.5 (client)`** alinhados na mesma versão (`llm: openai-compat/gemini-3.1-flash-lite`, `embedding: local/all-MiniLM-L6-v2 (384d)`).
- **Consequência:** o item de monitoramento do *drift* `3.4.2 × 3.4.3` está encerrado, mantendo-se integralmente as regras de escopo, privacidade e backup deste ADR.

## Adendo — 2026-12-16: desambiguação pós-geração de títulos de sessão duplicados (`OC-39`)

- **Contexto:** automações agendadas (sidecars do Antigravity, ex.: `~/.gemini/config/sidecars/auditoria-semanal-design-do-projeto/sidecar.json`) reexecutam o mesmo prompt semanal estático; como o título de uma página `sessions/<id>.md` deriva do primeiro prompt, cada execução gera H1 idêntico (`# # AUDITORIA SEMANAL — …`). O backstop de colisão do `ai-memory 3.7.5` não sufixou a irmã mais nova (`_lint/report.md` mantinha `1` warning `duplicate` em `sessions/26a4bb95` × `sessions/eb5d1bed`). O prompt do sidecar é externo ao repositório e sem expansão de data/hora documentada.
- **Decisão:** manter o ruído sob controle **depois da geração**, no repositório, sem editar sidecars nem depender de correção upstream: o script `scripts/diagnostics/ai-memory-session-titles.js` lê `memory_lint` (dry-run, sem LLM), trata apenas achados `duplicate` cujos caminhos são todos `sessions/*`, mantém a página guardiã (maior `total_chars`) com o H1 limpo (sem `#`/`# #` herdados do prompt) e reescreve somente o H1 das irmãs com o sufixo ` — sessão <id8>`. Em `--apply`, grava via `ai-memory call memory_write_page` com `expected_page_id`, `session_id`, `tier: "episodic"` e `abstract`, preservando corpo e metadados (custo conhecido: `consolidated: true`/`consolidated_by: agent`). A regra operacional é registrada em `AGENTS.md` §3; o procedimento e o histórico ficam no gotcha `gotchas/lint-duplicate-em-sessions-e-ruido-estrutural.md` no `ai-memory` (recall, não decisão duplicada).
- **Alternativas consideradas:** (a) editar o prompt do sidecar para incluir data/hora — configuração fora do repositório e sem expansão de placeholders confirmada no runner, além de não garantir unicidade; (b) aguardar o backstop de colisão do `ai-memory` — contraexemplo real em `3.7.5`; (c) manter o warning como ruído estrutural conhecido — descartado após autorização explícita do dono para desambiguar e ajustar as novas gerações.
- **Consequências:** `_lint/report.md` fica em `0` warnings após a execução (`51` achados, todos `info`); novas execuções semanais podem reincidir e devem ser normalizadas pelo script (`dry-run` e depois `--apply`), sem alterar o corpo das páginas.
- **Validação:** desambiguação aplicada em `16/12/2026` nas duas páginas (corpo idêntico fora do H1 e metadados preservados); `memory_lint` posterior sem `duplicate`; `agent-docs-contract.test.js` (`5/5`), `eslint` e `lint:chars` verdes.
- **Upstream (`16/12/2026`):** a causa do backstop não disparar foi localizada no `ai-memory 3.7.5` — `existing_session_page_titles()` lê `briefing_for_project`, que trunca `recent_pages_limit` em `100` (`reader.rs:11333`), então a página em colisão fora da janela recente não é comparada (o `lint` varre todas). Encaminhada a issue [#2960](https://github.com/akitaonrails/ai-memory/issues/2960) com reprodução, causa e correção sugerida (consulta dedicada a todas as páginas visíveis, separada do briefing limitado do prompt); o contorno local permanece válido até a correção upstream. O PR [#2962](https://github.com/akitaonrails/ai-memory/pull/2962) implementa a consulta dedicada (`latest_titles_and_paths`) e o teste de regressão; em `17/12/2026` foi atualizado com `main`, passou em todos os checks (inclusive `dashboard mutation checks`) e o fix (`3e48d918`) entrou em `main` pelo merge `099011c6` (`Merge pull request #2962`; o PR do fork foi fechado manualmente), com a issue [#2960](https://github.com/akitaonrails/ai-memory/issues/2960) fechada pelo mantenedor. A última release segue `v3.7.5` (`12/12/2026`), sem o fix; o contorno local permanece válido até a atualização da release/imagem.

## Adendo — 2026-12-17: follow-ups upstream do fix de colisão de títulos (#3004/#3005)

- **Contexto:** com o fix `3e48d918` já em `main` (via `099011c6`, último commit do clone `c2ed139`) e a última release ainda em `v3.7.5`, a inspeção do código achou dois pontos relacionados ao assunto ainda não cobertos.
- **Encaminhamento:** abertas duas novas issues no upstream em `17/12/2026`: [#3004](https://github.com/akitaonrails/ai-memory/issues/3004) — o guard de colisão (`existing_session_page_titles`, caminhos de hook zero-LLM e `memory_write_page` com `session_id`) ainda roda o `briefing_for_project` completo antes de `latest_titles_and_paths` e descarta o resultado no sucesso; se o briefing falhar, a consulta completa não é tentada; e `latest_titles_and_paths` mantém `ORDER BY updated_at DESC` sem uso (retomando também as duas notas do PR #2962); [#3005](https://github.com/akitaonrails/ai-memory/issues/3005) — primeiro prompt iniciado por heading Markdown mantém `# ` no `title` e `render_body` gera H1 duplicado `# # ...`, confirmado no banco local, sem quebra do `retitle_leading_h1` e sem issue prévia cobrindo o caso.
- **Consequências:** ambas as issues foram abertas em estado `OPEN`; o contorno local (script `scripts/diagnostics/ai-memory-session-titles.js` + `AGENTS.md` §3) permanece necessário até uma release/imagem que contenha o fix de #2960.
- **Validação:** `npm run lint:chars`, `tests/unit/tests-hygiene/agent-docs-contract.test.js` e `git diff --check` executados após a edição; estado registrado em `docs/melhoria_agente.md` §25.8.

## Adendo — 2026-12-18: PRs #3006 e #3007 validados para as issues #3004/#3005

- **Contexto:** as issues [#3004](https://github.com/akitaonrails/ai-memory/issues/3004) e [#3005](https://github.com/akitaonrails/ai-memory/issues/3005) (follow-ups do fix de colisão de títulos) receberam PRs de `mdiniz97` em `17/12/2026`.
- **Validação dos PRs:** [#3006](https://github.com/akitaonrails/ai-memory/pull/3006) (`04948b9d`, fixa #3005) aplica `strip_atx_heading` (1–6 `#`, indentação, fechamento `#`, preservando `#hashtag` e não-headings) nos dois caminhos zero-LLM (`PromptTitleScan::push` e `session_end_equivalence::derive_title`), com testes de tabela/síntese/equivalência; [#3007](https://github.com/akitaonrails/ai-memory/pull/3007) (`4fa6d2c6`, fixa #3004) faz `existing_session_page_titles` consultar `latest_titles_and_paths` direto (briefing apenas como fallback em erro), mantém o briefing no `session_page_title_context` para o prompt LLM preenchendo `raw` mesmo quando o briefing falha, remove `ORDER BY updated_at DESC` e adiciona teste de guarda independente do briefing. Ambos estão `OPEN`, `MERGEABLE`/`CLEAN` sobre `main` (`c2ed139`) e com todos os checks verdes; nenhum defeito bloqueante foi encontrado.
- **Resposta publicada:** comentários de validação em [#3006](https://github.com/akitaonrails/ai-memory/pull/3006#issuecomment-7848056356) e [#3007](https://github.com/akitaonrails/ai-memory/pull/3007#issuecomment-7848056754), com duas sugestões não bloqueantes (checar `looks_like_scaffolding` no texto pós-strip no #3006; teste opcional de `session_page_title_context` com briefing falhando no #3007).
- **Consequências:** o contorno local (`scripts/diagnostics/ai-memory-session-titles.js` + `AGENTS.md` §3) permanece necessário até uma release/imagem com os fixes; histórico detalhado em `docs/melhoria_agente.md` §25.8.
- **Validação:** `npm run lint:chars`, `tests/unit/tests-hygiene/agent-docs-contract.test.js` e `git diff --check`.

## Adendo — 2026-12-19: merge dos PRs #3006/#3007 e fechamento de #3004/#3005

- **Contexto:** os PRs [#3006](https://github.com/akitaonrails/ai-memory/pull/3006) e [#3007](https://github.com/akitaonrails/ai-memory/pull/3007) foram mergeados em `19/12/2026` e as issues [#3004](https://github.com/akitaonrails/ai-memory/issues/3004) e [#3005](https://github.com/akitaonrails/ai-memory/issues/3005) fechadas como `COMPLETED`; o mantenedor respondeu em ambas que os fixes já estão em `main` e sairão na próxima patch release.
- **Commits em `main`:** `c5dce89c` (merge de #3006, com `589bffbb` apenas reposicionando a entrada no `CHANGELOG.md`) e `314af4eb` (merge de #3007, com `a1fe2f22` ordenando o fixture de `bounded_session_load.rs` e reembrulhando o comentário de `latest_titles_and_paths` após remover `ORDER BY updated_at DESC`). Conferido em `main` (`7b2349d3`): `existing_session_page_titles` consulta `latest_titles_and_paths` direto, briefing só em fallback, `session_page_title_context` preserva o briefing para os exemplos do prompt, `strip_atx_heading` é aplicado nos dois caminhos zero-LLM e não há `ORDER BY` residual.
- **Links relacionados:** [#3016](https://github.com/akitaonrails/ai-memory/pull/3016) (fecha [#3015](https://github.com/akitaonrails/ai-memory/issues/3015), mergeado no mesmo intervalo) altera apenas as regras de redaction de `auth_header`/`token` em `sanitize.rs`, sem conflito com `strip_atx_heading`; [#484](https://github.com/akitaonrails/ai-memory/issues/484), [#2450](https://github.com/akitaonrails/ai-memory/issues/2450), [#2805](https://github.com/akitaonrails/ai-memory/issues/2805), [#2960](https://github.com/akitaonrails/ai-memory/issues/2960) e [#2962](https://github.com/akitaonrails/ai-memory/pull/2962) seguem fechados e sem pendência aberta.
- **Ressalva não bloqueante:** o nit do #3006 continua em `main` — `PromptTitleScan::push` e `session_end_equivalence::derive_title` avaliam `looks_like_scaffolding` no título original antes de usar o texto pós-strip; um heading que embrulhe scaffolding (`# <system-reminder>...`) seria aceito como título. Aberta a issue [#3038](https://github.com/akitaonrails/ai-memory/issues/3038) no upstream em `19/12/2026` para esse follow-up.
- **Consequências:** a última release ainda é `v3.7.5` (`12/12/2026`), sem os fixes; o contorno local (`scripts/diagnostics/ai-memory-session-titles.js` + `AGENTS.md` §3) permanece até a próxima release/imagem. Histórico detalhado em `docs/melhoria_agente.md` §25.8.
- **Validação:** `npm run lint:chars`, `tests/unit/tests-hygiene/agent-docs-contract.test.js` e `git diff --check`.

## Adendo — 2026-12-21: releases `v3.7.6`/`v3.7.7` com os fixes e fechamento de #3038

- **Contexto:** conferência dos links upstream em `21/12/2026` mostrou que os PRs [#3006](https://github.com/akitaonrails/ai-memory/pull/3006) e [#3007](https://github.com/akitaonrails/ai-memory/pull/3007) seguem mergeados sem novos comentários após `19/12/2026`, que as issues [#3004](https://github.com/akitaonrails/ai-memory/issues/3004)/[#3005](https://github.com/akitaonrails/ai-memory/issues/3005) seguem fechadas `COMPLETED` e que a issue [#3038](https://github.com/akitaonrails/ai-memory/issues/3038) foi fechada `COMPLETED` em `2026-12-20T15:40:59Z`.
- **Fix de #3038 validado:** o mantenedor comentou em `2026-12-20T16:40:17Z` que os dois caminhos de título agora avaliam `looks_like_scaffolding` no texto que se torna título depois de remover o marcador de heading (cobrindo markup block, machine turn, T3 Code sender note e shell prompt decorado; nenhuma regra de `looks_like_scaffolding` depende de `#` inicial), com um novo teste que verifica o título nos dois caminhos mais regressão unitária. O commit `7aaf43cf` (`fix(hooks): judge the stripped heading when rejecting scaffolding titles`, pai `7b2349d3`, `2026-12-20T15:10:53Z`) troca `looks_like_scaffolding` do original pelo `heading` pós-strip em `PromptTitleScan::push` (`synth.rs`) e `derive_title` (`session_end_equivalence.rs`), adiciona `heading_wrapped_scaffolding_is_not_a_title_in_either_path` e o caso unitário `a_heading_wrapping_scaffolding_never_titles_the_page`; entrou em `main` pelo merge `a60f8637` (`Merge branch #3038`, pais `9e2f5d06`/`7aaf43cf`). O hash `f1820a682` citado no comentário do mantenedor é o merge seguinte do branch #3041 (pais `a60f8637`/`85810713`), não o commit do fix. O PR draft [#3040](https://github.com/akitaonrails/ai-memory/pull/3040) (`ducnt3`, aberto em `2026-12-20T10:03:44Z`) foi fechado sem merge em `2026-12-20T16:40:23Z`, pois o mantenedor fez a correção diretamente.
- **Releases:** `v3.7.6` (publicada em `2026-12-21T04:03:38Z`, tag `d1ec85f6`) inclui os fixes de [#2960](https://github.com/akitaonrails/ai-memory/issues/2960)/[#3004](https://github.com/akitaonrails/ai-memory/issues/3004)/[#3005](https://github.com/akitaonrails/ai-memory/issues/3005)/[#3038](https://github.com/akitaonrails/ai-memory/issues/3038) — `099011c6`, `c5dce89c`, `314af4eb` e `7aaf43cf` são ancestrais da tag e o `CHANGELOG.md` na tag referencia #3004, #3005 e #3038; `v3.7.7` (publicada em `2026-12-21T15:08:52Z`, tag `d2494451`) inclui também o relacionado [#3073](https://github.com/akitaonrails/ai-memory/pull/3073) (`fix(wiki): follow CommonMark ATX H1 rules in derive_title`, merge `20efec29`), que aplica as regras ATX H1 (indentação, tab, sequência de fechamento) na derivação de título da wiki e no `strip_leading_h1` do `/web`.
- **Estado operacional local:** o CLI e o container `ai-memory` reportam `3.7.7` (imagem criada em `2026-12-21T14:57:55Z`; container iniciado em `2026-12-21T19:15:03Z`), e `ai-memory status` confirma `ai-memory 3.7.7 (server)`/`(client)`. A condição de permanência do contorno local (`scripts/diagnostics/ai-memory-session-titles.js` + `AGENTS.md` §3) está cumprida; o script e a regra não foram alterados nesta verificação — a aposentadoria do contorno fica pendente de decisão do dono.
- **Validação:** `npm run lint:chars`, `tests/unit/tests-hygiene/agent-docs-contract.test.js` e `git diff --check` executados após a edição.

## Adendo — 2026-12-21: aposentadoria do contorno local de títulos de sessão

- **Decisão do dono (opção 1):** com os fixes de #2960/#3004/#3005/#3038 nas releases `v3.7.6`/`v3.7.7` e o runtime local em `3.7.7` (adendo anterior), aposentar imediatamente o contorno local de desambiguação de títulos, em vez de mantê-lo como fallback.
- **Saneamento final antes da remoção:** `node scripts/diagnostics/ai-memory-session-titles.js --apply` resolveu o último grupo `duplicate` legado em `sessions/*` (`sessions/7b89f081-6bc8-4829-b0f3-c253c3eeeece.md` × `sessions/d131809c-3aaa-4645-9b93-c1dbbb0ad1f2.md`; `2` páginas regravadas, somente o `H1`, corpo e metadados preservados, `grupos=1 gravadas=2 erros=0`, exit `0`); `memory_lint` dry-run seguinte retornou `0` `duplicate` (`58` achados, todos `info`).
- **Removido:** `scripts/diagnostics/ai-memory-session-titles.js` e a regra correspondente em `AGENTS.md` §3; `docs/PROJECT_scripts.md` reconciliado (`Diagnósticos` `18 → 17`: `16` `.js` + `1` `.sh`; `scripts/` `179/253 → 178/252`), com registro em `docs/melhoria_agente.md` §25.8 e em `CHANGELOG.md` (`### Removido`). As notas datadas anteriores (16–21/12/2026) permanecem como registro histórico.
- **Consequência:** nova ocorrência de `duplicate` em `sessions/*` causada por prompt estático passa a ser tratada como regressão do upstream (reportar/reabrir issue), sem contorno local no repositório; o custo `consolidated: true`/`consolidated_by: agent` decorrente de reescritas via `memory_write_page` deixa de ser aplicado automaticamente.
- **Validação:** `npm run lint:chars`, `tests/unit/tests-hygiene/agent-docs-contract.test.js` e `git diff --check` executados após a edição.
