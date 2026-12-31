# Plano de Ação — Pendências remanescentes do §7 em `components/Layout/Grid.js`

> **Status:** concluído e executado em 2026-12-31 (revisão do plano
> @oracle: **APROVADO COM AJUSTES A1–A7**, §5; revisão final @oracle:
> **APROVADO COM RESSALVAS**, sem correção de código). Sem ADR (parecer
> §5). Resultado medido em §6.
> Caso de origem: pendências fora de escopo do `docs/PLANO_ACAO_GRID_PENDENCIAS.md`
> §7 (entrega anterior, commit `38bf0343`, contrato de fallback/`style`/`null`
> e prova de classes em `Grid.js`).

## 1. Resumo executivo e confronto

Caso citado: *"Pendências nomeadas (§7 do novo plano): API sem consumidor
fora do showcase (decisão do dono), ambiguidade justify* (01), cols${columns}
fora de 1–12 sem responsive e Infinity (observações pré-existentes),
consumidores externos NÃO DETERMINADO"* — itens 1, 2 e 4 (e o item 3) do §7
do plano anterior (`PLANO_ACAO_GRID_PENDENCIAS.md:268-284`).

Confronto com código, testes e consumidores vigentes (recon+auditoria
@designer, HEAD `38bf0343`, árvore limpa; `design-system/MASTER.md` sem
nenhuma ocorrência de `Grid`/`Layout` — silencioso sobre primitivas de
Layout, contrato hoje só no JSDoc de `Grid.js` e em `PROJECT_components.md`
§3.2):

| Pendência (§7 anterior) | Veredito | Evidência central |
|---|---|---|
| Item 1 — API sem consumidor de produção | Confirmada (escopo corrigido) | Produção só usa `Grid`/`Grid.Responsive` com `columns`+`gap` no showcase (`pages/design-system.js:138,180,331`). `Grid.Item`, `Grid.Auto`, `rowGap`, `columnGap`, `align`, `justify` não-default e `responsive` em `<Grid>` só em `Grid.test.js`. Export público em `components/Layout/index.js:7,13` |
| Item 2 (O1) — ambiguidade `justify*` | Confirmada | `Grid.module.css:53-59`: `justifyStart/Center/End` = `justify-items`; `justifyBetween/Around/Evenly` = `justify-content`. Divergência de `Stack.module.css:51-74` (flex, `justify-content` p/ os 6). Com trilhas `1fr` (`:7-18,98-100,103-129`) não há espaço livre: `between/around/evenly` são no-op efetivo; já `justify-items: start` (default `Grid.js:57`) tem efeito real |
| Item 4a — `cols${columns}` cru sem `responsive` | Confirmada | `Grid.js:83` sem guarda: fora de 1–12 gera chave inexistente. Em produção CSS Modules → `undefined` filtrado (`:91`, resultado já é "nenhuma classe"); sob o Proxy local (`Grid.test.js:7-28`) devolveria `'cols0'`/`'cols13'` — a suíte não prova o contrato. Assimetria: com `responsive`, `getColsValue` aceita qualquer `> 0` |
| Item 4b — `Infinity` em `getColsValue` | Confirmada | `Grid.js:22,28` só testam `> 0`: `Infinity` (e frações como `2.5`) passam → `repeat(Infinity/2.5, 1fr)` inválido no CSS computado. `-Infinity`/`NaN`/`0`/negativos já caem |
| Item 3 — consumidores externos | **NÃO DETERMINADO** | Inventário do repo acima é tudo o que se afirma; `package.json` sem chave `private` (verificado) e sem publicação npm conhecida — não prova ausência de cópia/fork/branch. Não inferir ausência (D5) |

Alcance real: nenhum consumidor de produção fora do showcase usa os
caminhos afetados por D3/D4 com valores inválidos; D3/D4 só alteram
saída para entradas que hoje já geram classe/CSS inválido ou inexistente.

## 2. Decisões (designer — contrato de UI/API)

### D1 — Manter toda a API; nenhuma remoção (item 1)

`Grid`, `Grid.Item`, `Grid.Auto`, `Grid.Responsive` e props (`columns`,
`gap`, `rowGap`, `columnGap`, `align`, `justify`, `responsive`,
`minWidth`) permanecem exportados como primitiva pública do design
system. Remover é breaking de API pública (`index.js:7,13`, showcase
`pages/design-system.js:352`) e decisão do dono; "sem consumidor de
produção" ≠ código morto num design system; custo de manter = zero em
runtime. Forma: nenhum código; só registro documental (§4) de que o
consumo de produção atual se restringe ao showcase. Risco: nenhum.

### D2 — Manter a divisão `justify-items` × `justify-content`; documentar (item 2/O1)

Os 6 valores e as regras (`Grid.module.css:53-59`) não mudam. Contrato
explícito: `start|center|end` alinham o **item dentro da trilha**
(`justify-items`); `between|around|evenly` distribuem as **trilhas no
contêiner** (`justify-content`), efetivos só com espaço livre — sem
efeito com as trilhas `1fr` atuais (só agiriam se `className` sobrescrever
`grid-template-columns`).

Rejeitadas: (ii) unificar em `justify-content` — muda o default
`justify='start'` ativo no showcase (itens voltariam a esticar = breaking
visual); (iii) unificar em `justify-items` — `between/around/evenly`
seriam declarações inválidas (perda de contrato); (iv) separar props —
breaking de API sem consumidor que justifique.

Forma exata (A4): JSDoc `justify` em `Grid.js:44` — *"`start|center|end`
alinham o item dentro da célula (justify-items). `between|around|evenly`
distribuem as trilhas no contêiner (justify-content) e só têm efeito
quando há espaço livre — com as trilhas `1fr` atuais são no-op, a menos
que `className`/override defina `grid-template-columns` com espaço
sobrando"*; comentário `Grid.module.css:53` —
`/* Justify: start/center/end = justify-items (item na célula);
between/around/evenly = justify-content (trilhas; no-op com 1fr sem
espaço livre) */` (nenhuma declaração tocada); nota de
paridade/divergência com `Stack` em `PROJECT_components.md` §3.2 e
tabela `:233` (*Stack* usa flex + `justify-content` p/ os 6 valores;
*Grid* mistura `justify-items`/`justify-content` por valor, contrato
documentado). Risco visual: zero. `design-system/**` não muda (MASTER
silencioso sobre Layout; nenhum token novo — ver §4).

### D3 — Não-responsivo: `colsN` só para inteiro 1–12; fora, nenhuma classe (item 4a)

Em `Grid`, `columns` sem `responsive` só gera classe se inteiro 1–12,
aceitando string numérica como hoje (`"4"` → `cols4`); qualquer outro
valor (`0`, `13`, `-1`, `2.5`, `'abc'`, `Infinity`, `true`, `null`) não
gera `cols*` — espelha o "fora da faixa, ignorado" de `Grid.Item`
(JSDoc `Grid.js:105-107`). Sem fallback 3 nem clamp (mascararia erro de
chamada e mudaria o implícito atual de 1 coluna).

```js
const columnCount =
  typeof columns === 'number' || typeof columns === 'string' ? Number(columns) : NaN;
const columnsClass =
  !responsive && Number.isInteger(columnCount) && columnCount >= 1 && columnCount <= 12
    ? styles[`cols${columnCount}`]
    : null;
```

(substituir `!responsive && styles[\`cols${columns}\`]` por
`columnsClass` em `:83`.) JSDoc `columns` (`:39`) ganha (A5): número/
string numérica; sem `responsive`, aceita apenas inteiro 1–12 (string
numérica normalizada via `Number()`, ex.: `'4'`/`'04'` → 4); fora de
1–12, não inteiro, booleano ou `null` = nenhuma classe `cols*`
(`undefined`/omitido cai no default `3` do destructuring, `:52`); com
`responsive`, o valor é repassado como fallback numérico (inteiro > 0)
para `getColsValue` — inteiro positivo qualquer vale via `repeat()` (a
faixa 1–12 é da escala de classes estáticas — assimetria documentada,
não alterada). Em produção o resultado já era "nenhuma classe"
(`undefined`+`filter(Boolean)`), logo risco zero ali; a guarda torna o
contrato explícito e impede o Proxy do teste de "mentir".

### D4 — `getColsValue`: inteiro positivo nos dois pontos (item 4b)

Substituir `> 0` por `Number.isInteger(n) && n > 0` em `safeFallback`
(`:22`) e no ramo objeto (`:28`). Cobre `Infinity`/`-Infinity`/`NaN`/
`0`/negativos **e frações finitas** (`2.5`): `repeat()` exige
`<integer>` no CSS, então fração é tão inválida quanto `Infinity`
(inclusão explícita e justificada aqui, não silenciosa). Inválido =
ignorado/cascata→fallback→1, como no endurecimento A1 anterior.
Inteiros positivos > 12 no responsive seguem aceitos (CSS válido).

```js
const fallback = Number(fallbackCols);
const safeFallback = Number.isInteger(fallback) && fallback > 0 ? fallback : 1;
// ramo objeto: if (Number.isInteger(n) && n > 0) return n;
```

JSDoc `:14-16`: "inválidos, não positivos ou não inteiros (ex.: `0`,
negativos, frações, `NaN`, `Infinity`) são ignorados (caem no
fallback/cascata e, por fim, em 1)". Muda só a saída de entradas já
quebradas (CSS inválido → `repeat(1, 1fr)` explícito).

### D5 — Consumidores externos: afirmar só o inventário; resto NÃO DETERMINADO

Afirmável: nenhum consumidor de produção no repo fora do showcase;
nenhuma importação de `Grid` em `pages/api`, `components/` ou Cypress;
inteiro válido 1–12 estático e inteiro positivo responsivo preservam
saída; strings numéricas que já resolviam p/ o mesmo inteiro (`"4"`)
preservam; strings normalizáveis (`"04"`, `" 4 "`, `"3.0"`) e `""`
passam a ser normalizadas/rejeitadas de forma determinística — mudança
deliberada apenas sobre entradas que antes produziam classe
inexistente/inválida (A2: hoje `cols${columns}` usa a string crua);
D4 só altera entradas já inválidas em `repeat()`; D2 é documentação
pura; D1 não altera nada. **NÃO DETERMINADO:** se consumidor externo
(cópia, fork, branch) passa valores inválidos/`Infinity`/`style`/`null`
ou depende do `justify` híbrido. Registrar exatamente assim nos
docs (§4), sem promessa externa.

## 3. Execução

### 3.1 Produção — `components/Layout/Grid.js` + comentário em `Grid.module.css` (fixer, escopo fechado)

1. `getColsValue` (D4): `fallback`/`safeFallback` com `Number.isInteger`
   (`:22`); ramo objeto com `Number.isInteger(n) && n > 0` (`:28`);
   JSDoc `:14-16` conforme D4.
2. `Grid` (D3): `columnCount`/`columnsClass` conforme D3 (perto de
   `responsiveStyle`, antes de `gridClasses`); `:83` usa `columnsClass`;
   JSDoc `columns` (`:39`) e `justify` (`:44`) conforme D2/D3.
3. `Grid.module.css:53`: só o comentário da divisão `justify` (D2);
   nenhuma declaração alterada. `Grid.Item`/`Grid.Auto`/`Grid.Responsive`:
   sem mudança de código (guarda de faixa em `Grid.Item` = observação
   fora de escopo, §7).

### 3.2 Testes — `tests/unit/components/Layout/Grid.test.js`

Manter os 26 casos e as camadas 1/2 (73 nomes). Novos casos de contrato:

- D3 não-responsivo sem classe `cols*`: asserção normativa (A3) por
  tokenização explícita, p.ex.
  `const tokens = [...container.firstChild.classList]; expect(tokens.some((t) => /^cols\d+$/.test(t))).toBe(false);`
  (ou `className.split(/\s+/)` equivalente), **mais** asserção positiva
  de render válido (`toHaveClass('grid')`/conteúdo); não usar
  `not.toHaveClass('cols0')` isolado como prova (frágil sob Proxy).
  Valores: `columns={0}`, `{13}`, `{-1}` (inteiro fora da faixa, cobre
  os dois lados da guarda `>= 1`/`<= 12`), `{2.5}`, `{'abc'}`,
  `{Infinity}` (não inteiro), `{true}` e `{null}` (ramo `typeof` falso
  → `NaN`); `columns="4"` → `cols4`; caracterização S1:
  `columns="04"` → `cols4` (normalização deliberada de A2). `NaN` não
  exige caso separado (mesmo ramo "não inteiro" de `Infinity`/fração);
  `undefined` explícito não é caso observável distinto (default `3` do
  destructuring) — A5. Os ramos de `columnCount`/`columnsClass`
  precisam dos dois lados.
- D4: `Grid responsive columns={Infinity}` → todas `--cols-*` = `1`;
  `Grid responsive={{ default: Infinity, sm: 2 }} columns={3}` →
  `default: 3` (inválido ignora, fallback seguro é `columns`), `sm: 2`;
  `Grid.Responsive columns={{ default: 2.5, sm: 2 }}` → `default: 1`,
  demais `2` (fallback não inteiro); `Grid responsive={{ sm: 2 }}`
  `columns={2.5}` → `default: 1`, `sm: 2`; **A1/S2** — *"valor de
  breakpoint inteiro inválido (0) é ignorado"*:
  `Grid responsive={{ default: 0, sm: 2 }} columns={5}` → `default: 5`,
  `sm/md/lg/xl: 2` (fecha o lado `> 0` falso com `Number.isInteger(n)`
  verdadeiro no ramo objeto — sem ele `Grid.js` não fica 100% em
  branches, apesar de `columns={0}` como fallback já existir).
- Contagem final real de casos fecha o §6 e os docs (§4); `Grid.js`
  deve seguir `100%` nas 4 métricas (ramos novos cobertos).

### 3.3 Verificação (fixer foca; orquestrador reconcilia no fechamento)

```bash
npx jest tests/unit/components/Layout/Grid.test.js
npx jest tests/unit/tests-hygiene/css-tokens.test.js \
         tests/unit/tests-hygiene/agent-docs-contract.test.js \
         tests/unit/scripts/bench-ground-truth.test.js
npm run lint && npm run lint:chars && npm run knip
npm run test:coverage:log   # rodada final completa; Grid.js 100% nas 4 métricas
```

Baseline `css-tokens` de `Grid.js` permanece `2` (D3/D4 não adicionam
`style={{`). Sem `test:db:container` (zero SQL), sem Cypress (nenhum
spec usa `Grid`), sem recalibrar bench (`Grid.js`/`Grid.module.css`
fora dos alvos do canário — `scripts/bench/ground-truth.js` sem
referência a Grid, conferido pelo @oracle; suíte do canário só como
registro de verde).

Papéis nos gates (A7): o @fixer roda os comandos focados acima; o
**orquestrador roda a rodada completa `npm run test:coverage:log`
(obrigatória, `AGENTS.md` §7.1/§7.8)** no estado assentado e registra o
resultado medido em §6. Não declarar `lint:workflows`/`security:*`/CI
DB verdes sem execução/CI; a suíte jsdom não prova banco (sem impacto
nesta entrega, zero SQL).

## 4. Documentos envolvidos (a atualizar nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_GRID_REMANESCENTES.md` (este) | confronto (§1), decisões (§2), execução (§3), revisão (§5), resultado medido (§6) |
| `docs/PLANO_ACAO_GRID_PENDENCIAS.md` §7 | nota datada de resolução dos itens 1, 2 e 4 (D1–D4) apontando este plano; item 3 permanece **NÃO DETERMINADO** (D5); histórico preservado |
| `components/Layout/Grid.js` | D3/D4 + JSDoc D2 (§3.1) |
| `components/Layout/Grid.module.css` | só comentário `justify` em `:53` (D2), nenhuma declaração |
| `tests/unit/components/Layout/Grid.test.js` | casos novos D3/D4 (§3.2); contagem final real |
| `CHANGELOG.md` `## [Não publicado]` → `### Corrigido` | entrada curta (guarda 1–12 sem responsive, `Infinity`/frações no `getColsValue`, contrato `justify` documentado, API mantida/decisão do dono, externos NÃO DETERMINADO, strings normalizáveis `"04"`/`" 4 "`/`"3.0"`/`""` normalizadas/rejeitadas deterministicamente — A2); sem Run IDs pós-CI (`AGENTS.md` §7.6) |
| `docs/PROJECT_components.md` cabeçalho + §3.2 + tabela `:233` | ponteiro do acréscimo datado no cabeçalho; cláusula de contrato (guarda `cols*`, inteiros no `getColsValue`, divisão `justify` + no-op com `1fr`, paridade com `Stack`, consumo restrito ao showcase, externos NÃO DETERMINADO); contagens reais de linhas/casos |
| `docs/PROJECT_tests.md` §5.4 + acréscimo datado | contagem final de casos de `Grid.test.js` e do §5.4, natureza das provas novas; históricos preservados |
| `docs/adr/` | **sem ADR** (mesmo critério da entrega anterior: reversível, 1 módulo, correção do contrato declarado; plano + CHANGELOG + JSDoc respondem o "por quê") — sujeito a parecer do @oracle em §5 |
| `design-system/**`, `docs/ARQUITETURA_SITE_PUBLICO.md` / `docs/ARQUITETURA_SITE_PRIVADO.md`, `AGENTS.md`, `pages/design-system.js`, `__mocks__/styleMock.js`, `jest.config.js` | **sem alteração** — MASTER silencioso sobre Layout (D1/D2 §2); zero ocorrência de `Grid` nas arquiteturas; showcase intocado (nenhum valor inválido usado); mock global intocado |
| ai-memory | página de decisão/recall ao concluir (ponteiro p/ este plano + commit, sem duplicar ADR); handoff só se restar pendência real inacabada |

Reconciliação de contagens ao fechar (A6): linhas reais de
`Grid.js`/`Grid.module.css` (o comentário D2 pode aumentar linhas), nº
real de `it()` em `Grid.test.js`, e todas as menções em
`PROJECT_components.md` (cabeçalho "Último acréscimo pontual" + §3.2:
hoje "207 linhas/26 casos") e `PROJECT_tests.md` (§5.4 + acréscimo
datado) — não deixar contagem velha se o medido divergir.
`PROJECT_mocks.md` sem menção a `Grid` (grep do orquestrador, S4);
`PROJECT_structure.md` não existe no repo.

## 5. Revisão do plano (@oracle, 2026-12-31 — antes da execução)

**APROVADO COM AJUSTES (A1–A7, todos incorporados acima):**

- **A1** — caso D4 de breakpoint inteiro inválido
  (`default: 0` no objeto) p/ fechar o lado `> 0` falso com
  `Number.isInteger(n)` verdadeiro; sem ele o plano prometia 100% de
  branches sem entregar (§3.2, nome S2).
- **A2** — D5/§4/§7 corrigidos p/ strings normalizáveis
  (`"04"`/`" 4 "`/`"3.0"`/`""`): normalização deliberada sobre entradas
  antes inválidas, não "string numérica preserva" genérico.
- **A3** — asserção de ausência de `cols*` por tokenização explícita
  (`classList`/`split`), não `not.toHaveClass` isolado sob o Proxy.
- **A4** — texto-alvo mínimo do JSDoc `justify` e do comentário CSS
  (§2 D2), com a nota de paridade/divergência com `Stack` nos docs.
- **A5** — contrato D3 fechado no JSDoc: string numérica normalizada
  via `Number()`; `undefined` omitido = default 3; `NaN` sem caso
  separado; `true`/`null` cobrem o ramo `typeof` falso (§2 D3, §3.2).
- **A6** — reconciliação obrigatória de contagens reais ao fechar
  (§4, pós-tabela; `PROJECT_mocks.md` sem `Grid` — S4 confirmado por
  grep do orquestrador; `PROJECT_structure.md` inexistente).
- **A7** — papéis explícitos nos gates: fixer = focados; orquestrador
  = rodada completa obrigatória; nada de CI declarado verde sem CI (§3.3).
- **Sem ADR**: confirmado pelo @oracle (critérios de
  `docs/adr/README.md` não atingidos; reversível, 1 módulo).
- **Correção factual registrada:** o parecer afirmou
  `package.json` com `"private": true`; verificado pelo orquestrador —
  a chave `private` **não existe** no arquivo (vale a forma do §1/D5).
  A-1..A-5 do designer confirmados fora de escopo (§7).

## 6. Resultado (medido em 2026-12-31)

- **Produção:** `components/Layout/Grid.js` com `223` linhas (era `207`):
  `getColsValue` com `fallback`/`safeFallback` inteiro>0 (`:22-23`), ramo
  objeto `Number.isInteger(n) && n > 0` (`:29`), JSDoc de inválidos/frações/
  `Infinity` (`:14-17`); JSDoc de `columns` com normalização/`undefined`→3
  (`:40-45`) e de `justify` com a divisão `justify-items`/`justify-content`
  (`:50-53`); guarda `columnCount`/`columnsClass` (`:90-95`, uso em `:99`).
  `style={{` restantes em `:174` (Auto) e `:215` (Responsive) — baseline
  `css-tokens` segue `2`. `Grid.module.css`: só o comentário `justify` em
  `:53`, nenhuma declaração alterada. Referências de linha do corpo deste
  plano (§2/§3) são do arquivo pré-execução.
- **Testes:** `Grid.test.js` `26 → 33` casos (`+7`, 351 linhas): D3 sem
  `cols*` nos 8 valores inválidos (tokenização `classList` + prova positiva),
  `"4"`/`"04"` → `cols4`, D4 `Infinity` (booleano/objeto) e frações `2.5`
  (fallback e ramo objeto) e A1 breakpoint `default: 0` ignorado. Camadas
  1/2 e os 73 nomes intactos. Focada: `33/33` verdes (exit `0`), eslint dos
  tocados `0`.
- **Suíte completa** (`npm run test:coverage:log`, exit `0`, rodada do
  orquestrador conforme A7): **280/280 suítes / 2.904/2.904 testes** (antes
  `2.897`), `6/6` snapshots, `0` skipped, cobertura global
  **`98,37% Stmts/Lines | 90,89% Branch | 97,83% Funcs`**. `Grid.js` segue
  **`100 | 100 | 100 | 100`** (`logs/coverage-output.log:59`; lcov
  `LF:223/LH:223`, `FNF:5/FNH:5`, `BRF:44/BRH:44` — os branches novos de
  D3/D4 cobertos).
- **Gates:** higiene (`css-tokens` + `agent-docs-contract` +
  `bench-ground-truth`) `47/47`; `lint`, `lint:chars` (`903` arquivos,
  `+1` = este plano), `knip` exit `0`; `test:check-console-noise` no log
  local `0` ruídos; `check-db-suites-ran.js --mode=jsdom
  logs/coverage-output.log` `280/280` sem skips. Sem `test:db:container`/
  Cypress (§3.3); gates só-CI não executados nesta sessão.
- **Revisão final (@oracle, Front-End-Checklist): APROVADO COM RESSALVAS**
  sem correção de código obrigatória — D1–D5/A1–A7 conformes no arquivo
  completo, irmãos de `Layout` e showcase (Público; Privado não usa
  `Grid`), paridade com `Stack` registrada; regras consultadas via MCP
  somente-leitura (`embedded-or-inline-css` N/A justificado só-variáveis
  dinâmicas, `css-custom-properties` conforme, `content-without-css`
  sem risco, `zoom-reflow` sem regressão, `specificity-management`
  conforme; `focus-styles`/labels/headings N/A — `div` não interativo),
  **sem** `review_code`/`audit_url`. Ressalvas não obrigatórias em §7:
  guarda de faixa de `Grid.Item` segue observação (A-2) e literais
  `" 4 "`/`"3.0"`/`""` são normalizados pelo mesmo caminho sem caso
  de teste dedicado.
- **Docs atualizados nesta sessão:** este plano (§§5–6), nota datada no
  `PLANO_ACAO_GRID_PENDENCIAS.md` §7, `CHANGELOG.md` (`### Corrigido`),
  `docs/PROJECT_tests.md` (§5.4 + acréscimo datado),
  `docs/PROJECT_components.md` (cabeçalho + §3.2 + tabela). Sem ADR (§§4–5).

## 7. Pendências remanescentes nomeadas (fora de escopo)

1. **Consumidores externos ao repositório — NÃO DETERMINADO** (D5): se
   alguém fora do repo usa valores inválidos/`Infinity`/`style`/`null`
   (incl. strings normalizáveis `"04"`/`" 4 "`/`"3.0"` — A2) ou depende
   do `justify` híbrido. D2/D3/D4 só mudam saída de entradas já
   inválidas/inexistentes no CSS (ou as normalizam deterministicamente).
2. **Remoção de API sem consumidor de produção — decisão do dono**
   (D1): manter hoje; remover `Grid.Item`/`Grid.Auto`/`rowGap`/
   `columnGap`/`responsive` etc. exigiria decisão expressa do dono.
3. **Achados de auditoria do @designer (não incluídos; para o dono/@oracle):**
   (A-1) `Grid.js` sem `PropTypes`/`displayName` (único em `Layout/` —
   `Stack.js:55,57-78`); (A-2) `Grid.Item` sem guarda explícita de faixa
   (`span`/`start`/`rowSpan` fora do domínio só filtram via `undefined`
   do CSS Modules em produção; sob o Proxy devolveriam o nome — guardar
   seria simetria com D3, mas amplia escopo/branches); (A-3) `justify`
   sem valor `stretch` (default `justify-items: start` não estica item
   na trilha; novo valor seria API nova/74º nome); (A-4) gaps em `rem`
   literal em vez de `var(--space-*)` (valores batem com MASTER §4);
   (A-5) assimetria: `Grid.Responsive` só aceita `gap` (sem
   `rowGap`/`columnGap`/`align`/`justify`).
4. **Unificação/semântica nova de `justify`** (D2 rejeitou ii–iv)): se o
   dono quiser `justify` único (`justify-content`) ou props separadas
   `justifyItems`/`justifyContent`, é mudança de contrato/API própria,
   fora desta entrega.
5. **Normalização de literais sem caso dedicado** (ressalva da revisão
   final): `" 4 "`/`"3.0"`/`""` seguem o mesmo caminho `Number()` de
   `"4"`/`"04"` (provado) e estão documentados (A2), mas não têm `it`
   próprio; risco baixo, só explicitá-los se o dono quiser a A2
   totalmente assertada.

> **Resolução (31/12/2026, decisões do dono + entrega
> [`PLANO_ACAO_GRID_GUARDA_ITEM.md`](PLANO_ACAO_GRID_GUARDA_ITEM.md)):**
> item **2** (remoção de API) encerrado por **decisão do dono sem
> código** — API mantida integralmente como primitiva pública; item
> **4** (`justify` sem `stretch`) idem — nenhum valor/classe novo;
> item **3** (A-2: guarda de faixa em `Grid.Item`) **executado** lá
> (helper `rangeClass` espelhando a guarda de `cols*`, `number|string`
> normalizado via `Number()`); item **5** (literais `" 4 "`/`"3.0"`/
> `""`) **executado** lá (casos dedicados no `Grid` e no `Grid.Item`);
> item **1** (externos) permanece **NÃO DETERMINADO**, aceito pelo dono
> como risco documentado. Resultado medido no §6 daquele plano.
