# Plano de Ação — melhorias do bench FREE e dos documentos de arquitetura

**Status:** revisado pelo `@oracle` em 26/12/2026 (ajustes obrigatórios incorporados); aguardando execução.
**Origem:** auditoria dos modelos FREE por agente (`docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md`),
a matriz aplicada em `5da08543` e a revisão da stack/testes de 26/12/2026 — 7 itens de melhoria consolidados
(3 de documentação/ADR/design tokens, 2 de isolamento/detector do bench, 2 de runners/docs do bench).
**Decisão de design do Item 2:** `@designer` consultado; escolhida a **Opção B** (remover 4 tokens órfãos sem
mudança visual e corrigir o contrato documentado pelo comportamento real dos componentes).

## 1. Diagnóstico (evidência conferida)

| # | Evidência | Fato | Causa raiz |
|---|---|---|---|
| 1 | `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:18,20-26,28-31,44-47,53-61,77-82,93-98,113-118,122-124`; `pages/api/admin/users.js:10-17,42-45`; `lib/api/adminCrudHandler.js:109-110,120,152,163-165`; `lib/api/permissions.js:30-42,55-57,68`; `lib/domain/permissions.js:11-23,80,99`; `pages/api/admin/roles.js:15-29`; `docs/adr/0005-jwt-http-only-rbac.md:20-25` | O ADR-0010 cita código e contagens defasados: `users.js:10` com `.default('admin')` (hoje `:13-16` com comentário "SEM `.default('admin')`" e `role` obrigatório; a implementação real é `roleExists` em `:42-45`); `adminCrudHandler.js:97-105`/`:53`/`:118` (hoje a checagem mora em `lib/api/permissions.js:30-42,55-57,68` (`checkRolePermission`), chamada via `lib/api/adminCrudHandler.js:165`, com `requireAdmin` default em `:120` e bloqueio em `:152`); `permissions.js:76` (hoje `getRolePermissions` em `lib/domain/permissions.js:80`; `isPermissionParseFailure` em `:99`); `permissions.js:8-19` (hoje `permissionsList` em `lib/domain/permissions.js:11-23`; validação de escrita em `pages/api/admin/roles.js:15-29`); "2 das 15 rotas" (hoje `createAdminHandler` em 19 arquivos — 18 em `pages/api/admin/` + `pages/api/ip-diagnostico.js` — `requireAdmin: true` em 2: `pages/api/admin/cache.js:32`, `pages/api/ip-diagnostico.js:188`); `:18` remete a `../../README.md`, que existe mas sem a tabela (preservada inline em `:20-26`) | Decisões aceitas não são reescritas; divergência vira errata datada (precedente `ADR-0005:20-25`), e o `ADR-0005:22` também tem a contagem histórica "2 das 15" |
| 2 | `pages/styles/variables.css:114-116,348,356`; `design-system/MASTER.md:3,37,48-52`; `design-system/pages/home.md:3,10`; `docs/ARQUITETURA_SITE_PUBLICO.md:5,31,35,38`; `scripts/bench/papeis/gabarito-designer.md:3-8,58`; `docs/adr/0008-modelos-free-por-agente-sem-repeticao.md:832-835`; `scripts/bench/ground-truth.js:270-322`; `components/UI/Button.module.css:27-31`; `components/UI/Input.module.css:49-53`; `components/UI/TextArea.module.css:48-54`; `components/UI/Select.module.css:47-51`; `components/Features/ContentTabs/styles/ContentTabs.module.css:69-79`; `components/Admin/styles/tabs.module.css:129-133` | 4 tokens `--color-disabled-{background,text,border}` (`variables.css:114-116`) e `--alpha-disabled` (`:356`) são órfãos (0 consumidores `var()` em CSS/JS vivo) e o contrato real é por família: botões/ações usam `opacity: var(--opacity-50)` + `cursor: not-allowed`; campos usam `background-color: var(--color-bg-secondary)` + `color: var(--color-text-tertiary)` + `cursor: not-allowed`; abas desabilitadas usam `--color-text-tertiary` + `opacity: var(--opacity-60)` (divergência registrada, não uniformizada). `MASTER.md:37`, `home.md:10`, `ARQUITETURA_SITE_PUBLICO.md:31` e `gabarito-designer.md:58` documentam os tokens órfãos | Tokens de uma iteração anterior ficaram sem consumidor; corrigir documentação/gabarito contra o código real (Opção B do `@designer`) |
| 3 | `scripts/bench/papeis/contaminacao.js:30-35,38-66,69-86`; `scripts/bench/orchestrator/conferencia.js:110-127,142-171,190-221`; `eslint.config.js:17`; `ADR-0068:15`; `tests/unit/scripts/bench-contaminacao.test.js`; `tests/unit/scripts/bench-conferencia.test.js:210-226,240-250` | Falso positivo de contaminação: `MARCADORES_DE_RESPOSTA` tem `/scripts\/bench\/papeis\/resultados\//` (`:33`) sem `:`, que casa `eslint.config.js:17` (lista `scripts/bench/papeis/resultados/**` entre aspas); `contaminada()` (`:74`) só detecta `t.nome.startsWith('memory_')` e não vê CLI `ai-memory` nem Code Mode `tools["ai-memory"].memory_*` (canal que `conferencia.js` já detecta). `extrairTools` também está duplicado entre os dois módulos | Detector de contaminação de papéis não foi alinhado ao da conferência e a regex de `resultados/` não exige arquivo+`:` |
| 4 | `scripts/bench/runner-comum.js:17,31-58,72-106,109-112`; `scripts/bench/preparar-copia.js:78-97,100-128`; `scripts/bench/orchestrator/LEIA-ME.md:55-147`; `ai-memory` CLI 3.8.2 (`purge-project --help`, `list-projects`) | O bench escreve em `default/bench` (`runner-comum.js:17`) — em 26/12/2026 `list-projects` contava 197 páginas nesse projeto (514 em `pessoal/caminhar`). O `LEIA-ME.md:144-147` só diz "apague antes as páginas" via `delete-page`/`memory_delete_page`. O `ai-memory purge-project` é irreversível, exige `--confirm`; sem `--confirm` faz preview best-effort e sai com erro (não há `--dry-run`) | Falta procedimento documentado seguro com preview, alvo exato e confirmação explícita; nenhuma limpeza destrutiva foi executada |
| 5 | `tests/unit/scripts/bench-preparar-copia.test.js`; `tests/unit/tests-hygiene/agent-docs-contract.test.js`; `scripts/bench/copia.js:65-97,99-139,195-220`; `scripts/bench/preparar-copia.js:32,68-118` | Em cópia isolada (ex.: `/var/tmp/caminhar-bench-20261224-01`), 2 suítes ficam vermelhas: `bench-preparar-copia.test.js` (4 de 5 `it` usam `criarOrigem`; `:32` importa `./ground-truth.js`, excluído da cópia por `copia.js:72`, e `criarOrigem` (`:68-118`) copia `scripts/bench` do cwd sem `ground-truth.js`/`gabarito-*.md`; além disso a origem copiada carrega o certificado e `exigirRepositorioReal` (`preparar-copia.js:78-84`) recusaria a origem); `agent-docs-contract.test.js` (8 `it`; falham os 2 de links quebrados de `ARQUITETURA_SITE_PRIVADO.md` (`:235` cita `../CHANGELOG.md`) e `ARQUITETURA_SITE_PUBLICO.md` (`:192,198,199` citam `../CHANGELOG.md` e `:198` `melhoria_API.md`; `melhoria_API.md` só sai para orchestrator/explorer/fixer por `copia.js:89-105`)) | Testes não distinguem o repo real da cópia de medição |
| 6 | `scripts/bench/orchestrator/rodar.js:72`; `scripts/bench/papeis/rodar.js:100`; `scripts/bench/orchestrator/LEIA-ME.md:19,39-44`; `scripts/bench/orchestrator/rubrica.md:105-108`; `docs/PROJECT_scripts.md:219,248` | Defaults de `repeticoes` divergem: orchestrator usa `3` e papéis usa `1`; `LEIA-ME.md:39-44` omite `-m/--modelo` e `-n/--repeticoes`; `LEIA-ME.md:19` diz "3 execuções por modelo"; `rubrica.md:106` pede `--repeticoes 3`; `PROJECT_scripts.md:219` não declara default e `:248` exemplifica `--repeticoes 1` | Defaults e documentação de medição não uniformizados nos quatro pontos |
| 7 | `scripts/bench/orchestrator/rodar.js:46`; `scripts/bench/papeis/rodar.js:22,24,74-94`; `scripts/bench/orchestrator/LEIA-ME.md:6-9,49-53`; catálogo `opencode models` (10 ids em 26/12/2026: `big-pickle`, `deepseek-v4.1-flash-free`, `flint-v1.1-free`, `hy4-flash-free`, `iceman-free`, `mimo-v2.6-flash-free`, `muse-ember-1.1-free`, `nemotron-3.5-lightning-free`, `nemotron-3.5-super-vl-free`, `ollama/qwen3-coder:30b`) | `PADRAO_MODELOS`/exemplos citam ids fora do catálogo atual (`seaglass-alpha-free`, `subq-savant-1.4-free`, `flint-40b-free`, `longcat-2.5-preview-free`, `pulse-alpha-free`, `tinsel-alpha-free`, `space-bunny-free`); o default do orchestrator é o par antigo (deepseek + nemotron-3.5-super-vl) e não o par do ADR-0068; a lista de papéis é de **candidatos a medir**, não espelho do preset (`papeis/rodar.js:75-87`) | Matriz do ADR-0068 aplicada no preset, mas não nos defaults/comentários/exemplos dos runners nem na doc do orchestrator |

## 2. Escopo

**Dentro:**

1. `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md` — **errata datada (26/12/2026)** no fim do arquivo
   (sem reescrever a decisão) listando o inventário completo de citações defasadas: `users.js:10-17` (e
   `roleExists` em `:42-45`), `lib/api/permissions.js:30-42,55-57,68` + `lib/api/adminCrudHandler.js:120,152,165`
   (checagem, `requireAdmin` e bypass), `permissions.js:80/99` e `:11-23`, `pages/api/admin/roles.js:15-29`,
   contagem atual (19 arquivos com `createAdminHandler`, 2 com `requireAdmin: true` em
   `pages/api/admin/cache.js:32` e `pages/api/ip-diagnostico.js:188`), e o link `../../README.md` (`:18`)
   como obsoleto (README sem a tabela; a tabela inline em `:20-26` é preservada). Registrar que a contagem
   "2 das 15" do `ADR-0005:22` é histórica; acrescentar nota datada curta no `ADR-0005` (após `:25`)
   apontando para a errata, sem apagar o texto original.
2. `pages/styles/variables.css` — remover os 4 tokens órfãos (`:114-116` e `:356`); manter `--color-bg-tertiary`
   (`:93`), `--color-text-tertiary` (`:97`), `--color-border-light` (`:101`) e `--opacity-50` (`:348`); não tocar
   nos outros 8 `--alpha-*` órfãos (`:357-364`).
3. `design-system/MASTER.md:37` + data em `:3`, `design-system/pages/home.md:10` + data em `:3`,
   `docs/ARQUITETURA_SITE_PUBLICO.md:31` + data de "Última atualização" em `:5` (hoje `2026-12-23`) — trocar
   o contrato de desabilitado pelo real por família: botões/ações `opacity: var(--opacity-50)` + `cursor: not-allowed`;
   campos `background-color: var(--color-bg-secondary)` + `color: var(--color-text-tertiary)` + `cursor: not-allowed`;
   abas desabilitadas `color: var(--color-text-tertiary)` + `opacity: var(--opacity-60)` + `cursor: not-allowed`;
   registrar que texto desabilitado é exceção de componente inativo (não informação) sem contradizer
   `MASTER.md:48-52`; `MASTER.md:48-52` não mudam. Não uniformizar `--opacity-60`.
4. `scripts/bench/papeis/gabarito-designer.md:58` — trocar a citação de `--color-disabled-text`
   (`variables.css:115`) pelo token canônico `--color-text-tertiary` (`variables.css:97`, `#a3a3a3`) e
   **acrescentar** frase datada de recalibração em `:3-8` (não substituir as datas antigas). O instrumento
   `scripts/bench/ground-truth.js:270-322` ancora `--color-text-tertiary` e a contagem de 3 usos no Input
   (`:314-320`), inalterados; remoção dos tokens e gabarito entram no mesmo passo antes de rodar a suíte.
   Varredura final de citações `variables.css:<n>` em `MASTER.md`/gabarito/`ground-truth.js` para o deslocamento
   de 3 linhas após `:116` (a única viva hoje é `gabarito-designer.md:58`).
5. `docs/adr/0008-modelos-free-por-agente-sem-repeticao.md:832-835` — nota datada curta registrando que
   `--color-disabled-text` saiu de `variables.css` em 26/12/2026 (em vez de silêncio sobre a citação viva).
6. `scripts/bench/memoria.js` (novo módulo puro, sem I/O/`import.meta`) — extrair de
   `scripts/bench/orchestrator/conferencia.js:114,118,120-127` as regexes `REGEX_MEMORIA_CODE`/`REGEX_MEMORIA_CMD`
   e `ehReadPage`, exportando um predicado de chamada real de memória (`memory_*` direto, `tools["ai-memory"].memory_*`
   em `entrada.code`, binário `ai-memory` em posição de comando em `entrada.command`; limitação herdada:
   alias/desestruturação não detectados). `conferencia.js` e `contaminacao.js` importam desse módulo.
   `contaminada()` (papéis) usa o critério **`consultou`** — qualquer chamada real de memória contamina
   (`memory_*` direto, Code Mode ou binário), **nunca** a semântica `contaminante` (que só vê `memory_read_page`
   da página da resposta no orchestrator). Sondar `ai-memory --help/--version` em comando conta como chamada
   (coerente com o isolamento da cópia; registrar essa decisão). Corrigir `/scripts\/bench\/papeis\/resultados\//`
   para exigir arquivo + `:` (ex.: `/scripts\/bench\/papeis\/resultados\/[^\s:]+:/`); `scripts/bench/ground-truth.js`
   sem `:` continua negativo.
7. `tests/unit/scripts/bench-contaminacao.test.js` — ampliar (6 testes atuais): positivos para CLI `ai-memory`
   e `tools["ai-memory"].memory_*`, positivo da regex de `resultados` no formato real
   (`scripts/bench/papeis/resultados/x.ndjson:11:...`), negativos para `eslint.config.js:17` (menção entre aspas
   sem arquivo da linha) e citação de `ground-truth.js`/CHANGELOG em comentário sem `:`, e portar os negativos
   provados de `tests/unit/scripts/bench-conferencia.test.js:210-226,240-250` (`echo ai-memory`, `grep -rn ai-memory`,
   `cat .ai-memory.toml`, `skill id=ai-memory-retrieval`, `search({query:"memory_query"})`).
8. `scripts/bench/orchestrator/LEIA-ME.md:144-147` + subseção nova "Limpeza do projeto `default/bench`" —
   **somente documentação, sem script novo**: (a) na cópia o MCP `ai-memory` está desligado
   (`runner-comum.js:63-70`), então as páginas são inertes — limpeza é higiene, não pré-requisito de bateria
   válida; (b) procedimento: listar/preview sem `--confirm` (`ai-memory purge-project --workspace default --project bench`,
   confirmando a sintaxe no `--help` da instalação na hora do uso) → mostrar ao dono → só então `--confirm` com
   aprovação explícita registrada; (c) alvo exato `default/bench`, nunca `pessoal/caminhar`; (d) alternativa
   cirúrgica `delete-page` por página (como `orchestrator/rodar.js:301-303` já faz por execução). Sem fixar
   contagens/versão voláteis no documento vivo. Nenhuma limpeza destrutiva será executada neste plano.
9. `tests/unit/scripts/bench-preparar-copia.test.js` — skip **somente com cópia provada**: certificado presente
   e válido (`lerCertificado`/`validarCertificado` de `copia.js:195-220`, não JSON na mão) **e** ausência de
   `scripts/bench/ground-truth.js` no cwd; se `ground-truth.js` faltar sem certificado válido, falhar
   explicitamente (fail-closed, não pular). Skip granular só nos 4 `it` que dependem de `criarOrigem`
   (`:129,183,198,230`); `copiarDoHead` (`:210`) roda na cópia. Comentar a dupla causa (arquivo excluído da cópia
   + certificado na origem copiada faz `exigirRepositorioReal` recusar).
10. `tests/unit/tests-hygiene/agent-docs-contract.test.js` — no `findBrokenRelativeLinks` (`:30-44`), só em
    modo cópia provada (certificado válido via `lerCertificado`/`validarCertificado` com
    `cert.agente` em `AGENTES`, `copia.js:31`): converter o destino resolvido para relativo POSIX a partir de
    `ROOT_DIR` e filtrar apenas os links cujo relativo satisfaz `deveExcluirDaCopia(rel, agente)`
    (`copia.js:131-139`). Certificado ausente/inválido ou agente inválido ⇒ sem filtro (fail-closed: link
    quebrado real continua falhando). Todas as demais asserções (tamanho, linhas longas, §6, `homeSpec`)
    ficam intactas; no repo real o comportamento não muda.
11. `scripts/bench/orchestrator/rodar.js:72` e `scripts/bench/papeis/rodar.js:100` — default de `repeticoes` = `1`
    nos dois runners (decisão adotada: `-n 3` explícito e obrigatório para veredito/mediana). Documentar:
    `LEIA-ME.md:19` ("uma execução" por padrão; `-n 3` para mediana), tabela de `LEIA-ME.md:39-44` ganha
    `-m/--modelo` e `-n/--repeticoes` (padrão 1), `rubrica.md:105-108` reescrita como instrução explícita de
    repetir `--repeticoes 3` e usar a mediana, `docs/PROJECT_scripts.md:219` declara o default 1 e `:248`
    alinhado.
12. `scripts/bench/orchestrator/rodar.js:46` — default `['opencode/muse-ember-1.1-free', 'opencode/hy4-flash-free']`
    (titular + reserva do ADR-0068), alinhado a `LEIA-ME.md:49-53` e `:6-9` (trocar "primário atual
    (`deepseek-v4.1-flash-free`)"/`nemotron-3.5-super-vl-free` pelo par do ADR-0068, preservando a narrativa
    histórica datada).
13. `scripts/bench/papeis/rodar.js:74-94` + exemplos `:22,24` — manter a semântica documentada de **candidatos a
    medir**, expurgando ids mortos dos defaults por ids vivos (ADR-0068/titulares como ponto de partida a
    re-medir): `designer: ['opencode/deepseek-v4.1-flash-free', 'opencode/mimo-v2.6-flash-free']`;
    `fixer: ['opencode/iceman-free', 'opencode/mimo-v2.6-flash-free']`;
    `explorer: ['opencode/hy4-flash-free', 'opencode/muse-ember-1.1-free']`;
    `oracle: ['opencode/big-pickle', 'opencode/deepseek-v4.1-flash-free']`; atualizar comentários que
    afirmam em tempo presente ids mortos/preset (manter notas históricas datadas) e os exemplos do cabeçalho
    (`:22,24`) para ids vivos; conferir cada id dos dois `PADRAO_MODELOS` contra `opencode models` na execução.
14. Registro: seção datada no ADR-0008 (precedente do arquivo) cobrindo as decisões de instrumento (critério
    `consultou` na contaminação de papéis, default de repetições 1 + `-n 3` para mediana, default de candidatos
    vivos, filtro de links em modo cópia); `CHANGELOG.md` com bullet sob `## [Não publicado]`; este plano
    (execução e avaliação).

**Fora (não mexer):**

- `design-system/pages/{admin,customer,login,posts}.md`, `tests/unit/tests-hygiene/css-tokens.test.js`,
  `ADR-0008:834` (datado antigo; a nota nova é em `:832-835` ou seção própria), uniformização de `--opacity-60`.
- Os outros 8 tokens `--alpha-*` órfãos (`variables.css:357-364`).
- Trechos históricos de `ADR-0005:20-25` (recebe só nota datada adicional) e demais entradas datadas.
- Evidência bruta do bench em `/var/tmp/caminhar-bench-20261224-01/` (volátil, não versionar).
- Limpeza destrutiva de `default/bench` (`purge-project --confirm`): só com confirmação explícita do dono.
- Extrair/unificar `extrairTools` entre `conferencia.js` e `contaminacao.js` (mudaria comportamento além do escopo).
- Alterações de código de produto fora do acima; nenhuma mudança de lógica de negócio.

## 3. Passos

1. `@fixer` executa os itens 1–14 do escopo, em passos pequenos e verificáveis; nunca rodar
   `scripts/bench/papeis/conferir-fixer.js` com trabalho não commitado fora de `scripts/bench/`.
2. Verificações focadas **no repo real** (árvore limpa no commit): `npx jest tests/unit/scripts/` (suítes do
   bench inteiras, incluindo `bench-copia`, `bench-arvore`, `bench-runner`, `bench-papeis-runner`,
   `bench-citacoes`, `bench-ignore`, `bench-conferir-fixer`), `npx jest tests/unit/tests-hygiene/agent-docs-contract.test.js tests/unit/tests-hygiene/css-tokens.test.js`,
   `npm run lint`, `npm run lint:chars`, `git diff --check`, `npm run knip`, `npm test`, `npm run build`
   (incondicional: `variables.css` entra no build), orçamento das suítes de ponta (Cypress dispensado: remoção
   de tokens sem consumidor = zero mudança visual computada). Conferir ids vivos contra `opencode models` e
   `npm run models:check` (exit 2 = NÃO VERIFICADO, não aprovado).
3. Commit do trabalho (exigido por `exigirArvoreLimpa` em `preparar-copia.js:150`), depois preparar cópias
   isoladas em `/var/tmp` via `preparar-copia.js` para dois papéis (ex.: `explorer` — exercita
   `DOCS_DE_SUPERFICIE`/`melhoria_API.md` — e `designer`) e confirmar as suítes de Item 5 verdes nas cópias
   (com `npx jest tests/unit/scripts/bench-preparar-copia.test.js tests/unit/tests-hygiene/agent-docs-contract.test.js`
   rodado dentro da cópia).
4. `@oracle` revisa o resultado pela Front-End-Checklist (skill local `frontend-checklist-global`), cobrindo o
   arquivo tocado completo, irmãos da pasta/família e módulo irmão Público ↔ Privado (`PR-05`); MCP remoto só
   com aprovação do usuário.
5. Atualizar os documentos da sessão/registro (ADR-0008 datado, `CHANGELOG.md`, `LEIA-ME.md`, `rubrica.md`,
   `PROJECT_scripts.md`, `MASTER.md`, `home.md`, `ARQUITETURA_SITE_PUBLICO.md`, `gabarito-designer.md`) e
   validar `agent-docs-contract.test.js` + `npm run lint:chars`.
6. Registrar execução (§6) e avaliação (§7) neste plano; conferir os gates §7 do `AGENTS.md` antes de encerrar.

## 4. Riscos e reversão

- **Risco baixo em docs/tokens:** a remoção dos 4 tokens órfãos não tem consumidor CSS; validado por
  `css-tokens.test.js` e pela paridade Público ↔ Privado (auditoria do `@designer`: risco visual/contraste nulo).
- **Risco médio no detector de contaminação:** o critério novo (`consultou`-nos-papéis) amplia a detecção para
  CLI/Code Mode; mitigado pelo módulo compartilhado `memoria.js`, testes dedicados e portando os negativos
  provados. Limitação de alias/desestruturação permanece por desenho.
- **Risco médio em testes em modo cópia:** o skip/filtro só ativa com certificado **válido**; sem ele o
  comportamento é fail-closed (link quebrado e `ground-truth.js` ausente falham de verdade no repo real).
- **Risco médio de candidatos nos papéis:** trocar ids mortos por ids vivos do ADR-0068 mantém a semântica de
  "candidatos a medir" (não espelho do preset) e precisa de nova medição antes de promover; documentar isso.
- **Risco de destrutividade:** qualquer passo do Item 8 é apenas documentação; `purge-project` sem confirmação
  explícita do dono é proibido.
- **Sequência:** a cópia isolada só é preparada depois do commit (árvore limpa); o plano prevê duas cópias para
  exercitar a ramificação de `melhoria_API.md`.
- **Reversão:** `git revert`/`git checkout -- <arquivos>` (todos versionados, nenhuma migração de dados, nenhum
  comando externo destrutivo executado).

## 5. Revisão do plano (antes de executar)

- **Premissa conferida (Item 1):** citações atuais conferidas em `HEAD` `5da08543` — `users.js:10-17,42-45`,
  `adminCrudHandler.js:109-110,120,152,163-165`, `lib/api/permissions.js:30-42,55-57,68`,
  `lib/domain/permissions.js:11-23,80,99`, `roles.js:15-29`, 19 arquivos com `createAdminHandler`, 2 com
  `requireAdmin: true`; tabela inline em `ADR-0010:20-26`.
- **Premissa conferida (Item 2):** os 4 tokens não têm consumidor `var()`; abas usam `--opacity-60`
  (`ContentTabs.module.css:69-74`, `Admin/styles/tabs.module.css:129-133`), **não** `--opacity-50`; botões
  `Button.module.css:27-31`; campos `Input/TextArea/Select`; `MASTER.md:48-52` permanece.
- **Premissa conferida (Item 3):** o falso positivo vem de `contaminacao.js:33` sem `:`; `conferencia.js` tem as
  regexes de memória a extrair; `analiseMemoria` tem semântica `consultante` mais restrita que a de papéis —
  decisão registrada: papéis usam `consultou`.
- **Premissa conferida (Item 4):** `ai-memory purge-project` não tem `--dry-run` e exige `--confirm`; o
  entregável é só documentação, sem script novo.
- **Premissa conferida (Item 5):** `agent-docs-contract.test.js` tem 8 `it`; em cópia, os links quebrados são
  `ARQUITETURA_SITE_PRIVADO.md:235` e `ARQUITETURA_SITE_PUBLICO.md:192,198,199` (com `melhoria_API.md` saindo
  só para orchestrator/explorer/fixer); `bench-preparar-copia.test.js` tem 4 `it` dependentes de `criarOrigem`.
- **Premissa conferida (Item 6):** defaults divergem (`rodar.js:72` = 3; `papeis/rodar.js:100` = 1);
  `LEIA-ME.md:19,39-44`; `rubrica.md:105-108`; `PROJECT_scripts.md:219,248` — decisão: default 1 nos dois,
  `--repeticoes 3` explícito.
- **Premissa conferida (Item 7):** catálogo `opencode models` com 10 ids em 26/12/2026 (contagem e versão do
  ai-memory são evidência datada, não fato permanente; `models:check` saiu 0 em `5da08543`).
- **Veredito `@oracle` (26/12/2026):** plano inicial reprovado na redação por 3 decisões em aberto (Itens 3, 6,
  7), erro factual (`--opacity-60` nas abas), inventário incompleto da errata do ADR-0010 (destino
  `lib/api/permissions.js`, `roleExists`, `ADR-0005`) e sequência impossível/fail-open no Item 5; os ajustes
  obrigatórios foram todos incorporados nesta versão (inclusive `scripts/bench/memoria.js`, skip/filtro só com
  certificado válido, item 4 só-documentação, registro no ADR-0008, `tests/unit/scripts/` inteiro e `build`
  incondicional). Pontos não reverificados pelo `@oracle` (por restrição de leitura): contagens do ai-memory,
  versão 3.8.2, `models:check` e os "94 testes" — tratados como evidência datada de 26/12/2026.
- **Premissa derrubada na revisão:** o plano inicial dizia "abas usam `--opacity-50`" — corrigido para
  `--opacity-60` (divergência registrada, não uniformizada).
- **Fora de escopo confirmado:** `extrairTools` duplicado não será unificado neste plano; `ADR-0008` recebe
  nota/seção datada (não reescrita).

## 6. Execução (registro)

_Pendente._

## 7. Avaliação (depois de executar)

_Pendente._
