# ADR-0055: Remoção dos documentos `UPGRADE_*.md` e limpeza das referências restantes

- **Status:** Aceito
- **Data:** 2026-12-07
- **Decisores:** dono do projeto (pedido de auditoria e limpeza)
- **Relacionados:** ADR-0001, ADR-0006, ADR-0008, ADR-0009, ADR-0012, commit `a3a3e570`, `scripts/bench/copia.js`, `tests/unit/scripts/bench-copia.test.js`, `docs/PENDENCIAS_scripts_testes.md` itens AG e AH

## Contexto

O conjunto `docs/UPGRADE_*.md` — 12 documentos de levantamento analítico (`components`, `cypress`, `data`, `hooks`, `lib`, `load-tests`, `mocks`, `pages`, `raiz`, `scripts`, `tests`, `utils`) — foi removido no commit `a3a3e570` ("ATT - Delete DOCS Upgrade.", 07/12/2026), que apagou **24.684 linhas**. O conteúdo continua recuperável em `git show a3a3e570^:docs/UPGRADE_<nome>.md`.

A remoção não deixou registro em `CHANGELOG.md` nem em `docs/adr/`, e uma auditoria posterior encontrou **18 arquivos** com **78 menções** ao conjunto removido, de naturezas distintas:

- **dependência ativa de teste/política:** `scripts/bench/copia.js` listava 4 caminhos `docs/UPGRADE_*.md` em `DOCS_DE_SUPERFICIE`, e `tests/unit/scripts/bench-copia.test.js` usava `docs/UPGRADE_pages.md` como fixture;
- **ponteiro de código:** `load-tests/helpers/network.js` (§2.2) e `scripts/warm-routes.js` (pendência 5.4);
- **ponteiro em documentação corrente:** 30 menções em `docs/PROJECT_{lib,scripts,load-tests,tests}.md`;
- **registro histórico:** `CHANGELOG.md`, `docs/melhoria_agente.md`, `docs/PROJECT_pages.md` e `docs/PENDENCIAS_scripts_testes.md`;
- **link/citação em ADRs aceitos:** 0001, 0006, 0008, 0009 e 0012;
- **artefato gerado:** `tree.txt`, que listava os 12 arquivos.

Restrições registradas pelo dono: não recriar os documentos removidos, não apagar arquivos inteiros por citarem `UPGRADE_*`, não descartar informação ainda válida sem realocação, não duplicar o que já está documentado, e não reescrever decisões aceitas (`docs/adr/README.md`).

## Decisão

1. **Não recriar** nenhum `UPGRADE_*.md`. O histórico analítico passa a viver no Git (`a3a3e570^`) e nos registros já consolidados em `docs/PROJECT_*.md`, `CHANGELOG.md` e `docs/adr/`.
2. **Mapa de fontes após a remoção:** estado atual em `docs/PROJECT_*.md`; mudança em `CHANGELOG.md`; decisão em `docs/adr/`; histórico analítico não promovido, no Git. Nenhum fato novo tem `UPGRADE_*.md` como fonte primária.
3. **Preservar os registros históricos** que citam os documentos com data: `CHANGELOG.md`, `docs/melhoria_agente.md`, entradas datadas de `docs/PROJECT_pages.md` e de `docs/PENDENCIAS_scripts_testes.md`.
4. **Não reescrever ADRs aceitos** (0001, 0006, 0008, 0009, 0012). Links para arquivos removidos ficam registrados neste ADR; a decisão original de cada um permanece intacta. A afirmação do ADR-0009 de que "o histórico vive em `UPGRADE_*.md`" descrevia o estado da época e hoje aponta para o Git.
5. **Remover os ponteiros mortos** de código e documentação corrente, mantendo integralmente as observações que descrevem o código atual: `load-tests/helpers/network.js`, `scripts/warm-routes.js`, `docs/PROJECT_{lib,scripts,load-tests,tests}.md`.
6. **Atualizar a lista de exclusão do bench** (`scripts/bench/copia.js`) removendo as 4 entradas de arquivos inexistentes e a fixture correspondente no teste (`tests/unit/scripts/bench-copia.test.js`). A política de contenção de resposta não muda: os `docs/PROJECT_*.md`, `docs/melhoria_API.md` e o ADR-0009 continuam excluídos dos papéis de arqueologia de código.
7. **Realocar o que ainda estava aberto** para o registro de pendências, antes de qualquer remoção de ponteiro: slugs fixos de `warm-routes.js` e os itens abertos da análise de `/cypress` ficam em `docs/PENDENCIAS_scripts_testes.md` (itens AG e AH), com cada afirmação verificada no código em 07/12/2026.
8. **Artefatos de árvore** (`tree.txt`, `estrutura.*`) não fazem parte desta decisão: foram regenerados pelo dono. Regenerar snapshot é operação de build, não decisão arquitetural.
9. **Memória do projeto:** a convenção `procedures/docs-fonte-unica-sem-duplicacao.md` deixa de nomear `UPGRADE_load-tests.md` como fonte de decisão/status, porque a fonte oficial é o ADR. A memória guarda recall e histórico de sessão; não duplica este ADR.

## Alternativas consideradas

- **Recriar os documentos removidos:** descartada pelo dono. O conteúdo é analítico e a maior parte das correções já foi aplicada e está descrita nos `PROJECT_*`; recriar 24.684 linhas reintroduziria a duplicação que o ADR-0001 existe para combater.
- **Apagar os arquivos que citam `UPGRADE_*`:** descartada. A maioria são registros históricos legítimos ou documentação corrente cujo conteúdo continua válido; o defeito é o ponteiro, não o arquivo.
- **Editar os ADRs aceitos para tirar os links:** descartada pela regra de imutabilidade de `docs/adr/README.md`. Um ADR registra a decisão da época; o link quebrado é efeito do tempo, não erro de decisão.
- **Manter as entradas inertes de `DOCS_DE_SUPERFICIE`:** descartada. `deveExcluirDaCopia` só é exercitado pelos testes; entradas para caminhos inexistentes não protegem nada e dão a impressão falsa de cobertura, além de travar o teste numa fixture que não existe no repositório.
- **Registrar a remoção apenas no `CHANGELOG.md`:** descartada. O changelog registra a mudança; a mudança do mapa de fontes (ADR/`PROJECT_*`/`CHANGELOG`/Git) é decisão de arquitetura documental e precisa de ADR para não se perder no histórico de versões.

## Consequências

### Positivas

- Nenhuma referência ativa a documentos inexistentes em código, teste, política do bench ou documentação corrente.
- Os `PROJECT_*.md` passam a ser autossuficientes: descrevem o estado atual sem depender de um documento analítico que não existe.
- Os itens que ainda estavam abertos (slugs fixos do `warm-routes.js`; comando/fixture sem uso, slugs reais, isolamento da home, ausência de loading/erro e de code coverage no Cypress, credenciais padrão em `cy.login`) saem do limbo e ficam num registro com evidência de código.
- O mapa de fontes fica explícito: estado, mudança, decisão e histórico não se confundem mais.

### Negativas e riscos

- O texto analítico original só existe no Git; quem precisar do raciocínio detalhado de um item de 2026 precisa fazer `git show a3a3e570^:docs/UPGRADE_<nome>.md`.
- Links em ADRs antigos permanecem quebrados por decisão consciente. Quem ler um ADR de 2026 pode não saber que o alvo foi removido sem chegar a este ADR — mitigado pelo campo "Relacionados" dos ADRs que citam os documentos e por este registro.
- A lista do bench fica menor; a proteção efetiva depende de os `PROJECT_*` continuarem listados. Uma inclusão futura de documento de superfície que esqueça a lista não é detectada por teste.
- Permanece **NÃO DETERMINADO** se todos os achados de `UPGRADE_hooks.md` e `UPGRADE_data.md` já estão absorvidos pelos `PROJECT_*`; só uma comparação linha a linha contra `a3a3e570^` provaria isso.

## Revisão

Reavaliar se (a) algum item marcado como histórico em `CHANGELOG.md`/ADRs passar a ser citado como fonte corrente; (b) a política de exclusão do bench mudar de novo (nova entrada, novo papel ou fim da bateria); ou (c) o dono decidir minerar o histórico do Git para recuperar algum levantamento analítico específico.
