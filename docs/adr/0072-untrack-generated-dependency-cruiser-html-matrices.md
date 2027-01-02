# ADR-0072: Desversionar matrizes HTML geradas do dependency-cruiser (`estrutura*.html`)

- **Status:** Aceito
- **Data:** 2027-01-02
- **Decisores:** Dono do projeto
- **Relacionados:** [ADR-0071](0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md), [`.gitignore`](../../.gitignore), [`package.json`](../../package.json), [`scripts/bench/copia.js`](../../scripts/bench/copia.js), [`docs/PROJECT_raiz.md`](../PROJECT_raiz.md), [`docs/melhoria_agente.md`](../melhoria_agente.md)

## Contexto

Os três relatórios HTML interativos gerados pelo `dependency-cruiser` na raiz do repositório (`estrutura.html`, `estrutura_extras.html` e `estrutura_isolados.html`) vinham sendo versionados no Git desde os commits iniciais do projeto (`4db058b5`). Medição direta no repositório em `2027-01-02` mostrou:

- **Tamanho no disco:** `10.234.625` B (`estrutura.html`), `17.867.655` B (`estrutura_extras.html`) e `1.116.740` B (`estrutura_isolados.html`) — **`29,22 MB`** na raiz (frente a `~199 KB` somados dos três pares em texto `estrutura*.txt`).
- **Peso acumulado no histórico Git:** `500` objetos blob (`2.120,23 MiB` descomprimidos / `12,70 MiB` comprimidos no packfile).
- **Ruído em commits:** regenerações frequentes geravam `~3.000` linhas alteradas por commit (como em `c0c119fb` e `f9e68298`), sem haver nenhum consumidor em runtime, build, testes automatizados ou workflows de CI (`.github/workflows/`).
- **Impacto operacional em ferramentas:** matrizes HTML extensas na raiz aumentam o custo e ruído de indexação e buscas (`grep`/`rg`), inclusive em cópias isoladas de benchmark (`scripts/bench/copia.js`).

Em `2027-01-02`, ao avaliar a conveniência de manter `estrutura*.html` versionados em commits pequenos (`docs/melhoria_agente.md` §24 #6), o dono optou explicitamente por parar de versionar apenas os três arquivos `estrutura*.html`, preservando-os localmente no disco, mantendo os resumos `estrutura*.txt` versionados e disponibilizando comandos sob demanda.

## Decisão

1. **Remover apenas `estrutura.html`, `estrutura_extras.html` e `estrutura_isolados.html` do índice do Git** via `git rm --cached`, preservando os arquivos locais no diretório de trabalho e mantendo `estrutura.txt`, `estrutura_extras.txt` e `estrutura_isolados.txt` versionados.
2. **Ignorar `/estrutura.html`, `/estrutura_extras.html` e `/estrutura_isolados.html` em `.gitignore`**, impedindo que futuras regenerações voltem a ser commitadas acidentalmente (inclusive em commits pequenos).
3. **Adicionar scripts dedicados sob demanda em `package.json`** (`depcruise:html:core`, `depcruise:html:extras` e `depcruise:html:isolados`) executando `depcruise --output-type html --output-to ...` contra as três configurações segmentadas (`.dependency-cruiser.{core,extras,isolados}.cjs`).
4. **Excluir `estrutura.html`, `estrutura_extras.html` e `estrutura_isolados.html` de cópias isoladas de bench** em `ARQUIVOS_FORA_COMUNS` de `scripts/bench/copia.js`, garantindo proteção mesmo se existirem no disco do repositório de origem.
5. **Travar a política em `tests/unit/tests-hygiene/agent-docs-contract.test.js` e `tests/unit/scripts/bench-copia.test.js`**.

## Alternativas consideradas

- **Opção 1 (escolhida) — Parar de versionar apenas `estrutura*.html` (preservando locais) e manter `estrutura*.txt`:** elimina `99,3%` do volume de artefatos gerados (`29,22 MB` → `~199 KB`) e todo o ruído de diff HTML, mantendo versionado um grafo compacto e legível por linha (`estrutura*.txt`) para diffs arquiteturais.
- **Opção 2 — Parar de versionar todos os 6 artefatos (`estrutura*.html` e `estrutura*.txt`):** reduziria também os `~199 KB` dos `.txt`, mas perderia o rastro legível das arestas entre módulos em commits e inventários de referência (`docs/PROJECT_raiz.md`). Descartada por decisão do dono.
- **Opção 3 — Manter `estrutura*.html` versionados, regenerando apenas em marcos grandes:** reduziria a frequência dos diffs gigantes, mas manteria o crescimento contínuo do histórico Git e a poluição em commits de marco. Descartada por decisão do dono.

## Consequências

### Positivas

- Redução drástica de ruído em diffs (`-3.000` linhas HTML por commit de atualização) e estancamento do crescimento de blobs HTML no histórico `.git`.
- Regeneração visual HTML continua a um comando de distância (`npm run depcruise:html:core`, `depcruise:html:extras`, `depcruise:html:isolados`).
- Preservação do rastro leve e legível das dependências em `estrutura*.txt` e isolamento garantido em cópias de bench (`scripts/bench/copia.js`).

### Negativas e riscos

- Quem clonar o repositório do zero não receberá `estrutura*.html` pré-gerados no checkout inicial — mitigado pelos scripts `npm run depcruise:html:*` e pela permanência de `estrutura*.txt`.
- Objetos históricos antigos de `estrutura*.html` permanecem no packfile `.git` até eventual limpeza de histórico (fora de escopo, pois reescreveria commits já publicados).

## Revisão

Reavaliar esta decisão caso o projeto passe a publicar relatórios estáticos de arquitetura em artefatos de CI ou decida também desversionar `estrutura*.txt`.
