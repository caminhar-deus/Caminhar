# Plano de Ação — Pendências nomeadas do §7 em `components/Layout/Grid.js`

> **Status:** concluído e executado em 2026-12-31 (revisão do plano @oracle:
> **APROVADO COM AJUSTES A1–A6**, §5; revisão final @oracle: **APROVADO**).
> Sem ADR (parecer §5). Resultado medido em §6.
> Caso de origem: pendências fora de escopo do `docs/PLANO_ACAO_COBERTURA_GRID.md` §7
> (entrega anterior, commit `9fa45222`, cobertura de `Grid.js` em 100%).

## 1. Resumo executivo e confronto

Caso citado: *"divergência JSDoc × return 1 em getColsValue; typeof null ===
'object' e {...props} após style em Grid.js; demais classes de template literal
sem prova sob styleMock"* — itens §7.5, §7.6 e §7.1 do plano anterior.

Confronto com código, testes e consumidores vigentes (recon @explorer, HEAD
`9fa45222`, árvore limpa):

| Pendência | Veredito | Evidência central |
|---|---|---|
| §7.5 JSDoc × `return 1` | Confirmada | JSDoc `Grid.js:13-14` promete `fallbackCols` "quando não há definição para nenhum breakpoint"; o retorno final `:30` é o literal `1`. Só é alcançado com objeto sem `default`/inferiores. `Grid.Responsive:179-183` passa `columns.default` como fallback — argumento inútil sob o comportamento atual. Git: literal herdado do `\|\| 1` pré-extração (`6654edc3`→`047f6a93`); intenção formal **NÃO DETERMINADA** |
| §7.6 `typeof null === 'object'` | Parcial/latente | `Grid.js:19` trata `null` como objeto; em `Grid` é inacessível pelo guard `:63` (`responsive={null}` → grade fixa, sem erro); em `Grid.Responsive`, `columns={null}` lança **antes**, em `columns.default` (`:179`). Nenhum consumidor passa `null` (único uso de produção: showcase `pages/design-system.js:138,180,331`) |
| §7.6 `{...props}` após `style` | Confirmada | `Grid.js:87`, `:148` e `:185` espalham `{...props}` depois de `style={...}`: um `style` do consumidor **substitui** todas as `--cols-*`/`--min-width`. `Grid.Item:118` é imune (sem estilo interno). Nenhum consumidor passa `style` hoje — defeito latente, não observado em tela |
| §7.1 classes de template literal | Confirmada (mitigada em 2 nomes) | `__mocks__/styleMock.js` exporta só `skeletonBox`/`productsGridLoading` (`jest.config.js:206-209` mapeia todo CSS para ele); `css-tokens.test.js:624` só enxerga acesso estático `styles.foo`. Enumeração exaustiva: 73 nomes dinâmicos possíveis (7×3 + 4 + 6 + 12 + 12 + 12 + 6; contagem corrigida na execução — o "76" do recon era erro de soma), **todos presentes** em `Grid.module.css` dentro do domínio documentado (zero mismatch). Fora do domínio: `rowSpan≥7` e `colStart>12` geram classe inexistente. Só `.rowGapLg`/`.columnGapXl` têm prova (`Grid.test.js:59-61`, `fs.readFileSync`) |

Alcance real: nenhum consumidor de produção fora do showcase usa `style`,
`responsive={null}`, `columns={null}` ou objeto parcial sem `default`. As
correções são de contrato defensivo, sem impacto visual no showcase.

## 2. Decisões (designer — contrato de UI/API)

### D1 — Alinhar o código ao JSDoc em `getColsValue` (opção a, endurecida)

`columns` é o número base de colunas do `Grid`; ignorá-lo quando `responsive`
é objeto parcial sem `default` é a surpresa de API. Toda saída de
`getColsValue` é normalizada pela mesma regra (A1 da revisão): número `> 0`,
senão fallback seguro, senão `1`; valor explícito inválido/não positivo é
ignorado e a cascata continua (nunca vence a cascata):

```js
const safeFallback = Number(fallbackCols) > 0 ? Number(fallbackCols) : 1;
// ramo objeto (:24): const n = Number(responsive[key]); if (n > 0) return n;
// ramo booleano (:27) e retorno final (:30): return safeFallback;
```

`Number(null)=0`, `Number(undefined)=NaN`, `Number('x')=NaN` e negativos caem
em `1` (sem `repeat(0/NaN/-2, 1fr)`), nos **três** pontos de retorno — sem
isso `columns={0}` booleano retornaria `0` em `:27` e `{{ default: 'abc' }}`
retornaria `NaN` em `:24`. JSDoc `:13-14` ganha precisão: fallback vale no
ramo não-objeto (booleano → `columns`) **ou** quando o objeto não define nenhum
breakpoint válido até o solicitado; inválidos/não positivos caem em 1 e valores
explícitos inválidos são ignorados pela cascata. Em `Grid` (`:41`):
*"Breakpoints omitidos herdam do menor definido; sem nenhum definido até o
breakpoint, vale columns."* O JSDoc também explicita que o objeto é um mapa
plano de breakpoints (`default|sm|md|lg|xl`) (S1 da revisão).

Delta comportamental: `<Grid columns={4} responsive={{ sm: 2 }}>` passa a
`--cols-default: 4` (antes `1`). `Grid.Responsive` sem `default`
(`columns={{ md: 2 }}`) segue em `1` pelo endurecimento.

### D2 — `null` = ausente, nunca erro

- `Grid.js:19` → `const isObject = responsive !== null && typeof responsive === 'object';`
- `Grid.js:179-183` → `columns?.default` nas cinco chamadas.
- Truthy não-objeto mantém o ramo booleano, agora documentado em `Grid` (`:41`):
  *"Qualquer valor truthy que não seja objeto é tratado como booleano (usa columns)."*
- JSDoc de `Grid.Responsive` (`:157`): `columns` undefined → preset 1/2/3/4/5;
  `null` ou `{}` → 1 coluna em todos.

### D3 — Mesclar `style` interno + do consumidor, consumidor vencendo por propriedade

Precedente `LazyIframe.js:165` (`{...internal, ...style}`); `ImageOptimized.js:69`
(interno vence) é justificável por CLS e não se aplica. O consumidor é o escape
hatch: vence **só** as propriedades que declara; as demais variáveis internas
sobrevivem (hoje `style={{ marginTop: 8 }}` apaga todas as `--cols-*`).

| Subcomponente | Forma |
|---|---|
| `Grid` (`:87`) | Destruturar `style`; `mergedStyle = responsiveStyle \|\| style ? { ...responsiveStyle, ...style } : undefined`; `<div className style={mergedStyle} {...props}>` (sem `style` nem interno nem do consumidor → nenhum atributo, preserva `Grid.test.js:44`) |
| `Grid.Auto` (`:147`) | `style={{ '--min-width': minWidth, ...style }}` |
| `Grid.Responsive` (`:178-185`) | Extrair `responsiveStyle` (5 `--cols-*`); `style={{ ...responsiveStyle, ...style }}` |
| `Grid.Item` (`:118`) | Sem mudança (já imune) |

Paridade de irmãos: `Container`/`Stack` sem estilo interno já repassam `style`
do consumidor intacto via `{...props}` — sem conflito e sem mudança.
Baseline `css-tokens.test.js` (`'components/Layout/Grid.js': 2` contando
`style={{`) **permanece 2** (A2): hoje são `:147` e `:178` (`:87` já é
`style={responsiveStyle}` e não conta); com D3, `Grid` vira
`style={mergedStyle}` (não conta) e Auto/Responsive seguem `style={{` —
total inalterado. Não editar o baseline salvo se a contagem real mudar.

### D4 — Faixas documentadas viram contrato; prova de classes em duas camadas

- JSDoc `Grid.Item` (`:95-97`): `colSpan` 1–12, `colStart` 1–12, `rowSpan` 1–6;
  fora da faixa, ignorado (`filter(Boolean)` já filtra o `undefined`).
  Não estender `Grid.module.css` com `rowSpan7-12`: sem consumidor, MASTER.md
  minimalista e silencioso sobre primitivas de Layout (**NÃO DETERMINADO** no
  MASTER; decisão apoia-se em ausência de uso + escala de 12 colunas).
- Prova (teste), com significado explícito de cada camada (A4):
  **camada 1** (geração) — mock **local** por Proxy em `Grid.test.js`
  (precedentes `Input.test.js:5-26`, `AdminSales.test.js:9-30`: ignora symbols/
  `__esModule`/`$$typeof`/`then`, devolve `String(prop)`): amostragem
  representativa por gerador/forma (`gap2xl`, `justifyBetween`/`justifyEvenly`,
  extremos `cols12`/`span12`/`start12`/`rowSpan6`, ao menos um
  `rowGap`/`columnGap`/`align`) via `toHaveClass`. **camada 2** (existência) —
  `fs.readFileSync` exaustivo e programático (S2: gerar os nomes com
  `Array.from`, sem digitar a lista à mão) cobrindo os 73 nomes do domínio no
  CSS. Nenhum teste de runtime fora do domínio sob o Proxy (mentiria: devolveria
  o nome mesmo sem a classe existir). Mock **global**
  (`__mocks__/styleMock.js`) fora de escopo: raio de explosão nas 280 suítes.

## 3. Execução

### 3.1 Produção — `components/Layout/Grid.js` (fixer, escopo fechado)

1. `getColsValue` (A1, forma exata): guarda `responsive !== null` (`:19`);
   `const safeFallback = Number(fallbackCols) > 0 ? Number(fallbackCols) : 1;`
   no topo; ramo objeto (`:24`) só retorna `Number(responsive[key])` se `> 0`
   (inválido ignora e continua a cascata); ramos `:27` e retorno final `:30`
   retornam `safeFallback`. JSDoc `:13-14` preciso (fallback, inválidos
   ignorados/caem em 1, objeto = mapa plano de breakpoints).
2. `Grid`: destruturar `style`, mesclar conforme D3; JSDoc `:41` com cascata,
   fallback para `columns` e truthy-não-objeto = booleano.
3. `Grid.Auto`: `style={{ '--min-width': minWidth, ...style }}`.
4. `Grid.Responsive`: `const responsiveStyle = {...}` com `columns?.default`
   (×5), `style={{ ...responsiveStyle, ...style }}`; JSDoc `:157` (`null`/`{}`
   → 1; `undefined` → preset).
5. `Grid.Item`: só JSDoc de faixas (`:95-97`). `Grid.module.css`: **sem alteração**.
6. `design-system/**`: sem alteração (decisão do designer: MASTER silencioso
   sobre Layout; nenhum token/cor/foco novo).

### 3.2 Testes — `tests/unit/components/Layout/Grid.test.js`

1. Mock local Proxy (A3, forma exata): no topo de `Grid.test.js`, antes do import
   de `Grid`, `jest.mock('../../../../__mocks__/styleMock.js', () => { ... })`
   com factory **autocontida** (hoisting: sem vars externas), ignorando
   `symbol`/`__esModule`/`$$typeof`/`then` e retornando `String(prop)` —
   padrão de `Input.test.js:5-26`/`AdminSales.test.js:9-30`; `jest` já vem de
   `@jest/globals`. Isolado a esta suíte; revalidar os 12 casos atuais sob ele.
2. Atualizar o caso de objeto parcial (`:73-80`): renomear p/ refletir
   `columns` como fallback e assertar `--cols-default: 4` (hoje `1`).
   Manter `columns={{}}` → `1` (`:35-39`).
3. Casos novos de contrato:
   - `Grid.Responsive columns={{ sm: 2 }}` → `default: 1`, demais `2` (cascata);
   - endurecimento A1 (os três retornos): `columns={0}` com `responsive={{ sm: 2 }}`
     → `--cols-default: 1`; `Grid responsive columns={0}` (booleano, `:27`) →
     todas `1`; `Grid responsive={{ default: 'abc', sm: 2 }} columns={5}` →
     `default: 5` (inválido ignorado, cascata ao fallback seguro), `sm: 2`;
   - `Grid responsive={null}` → sem `style`, sem lançar;
   - `Grid.Responsive columns={null}` → não lança, `--cols-default: 1`;
   - `Grid responsive="sim" columns={3}` → todas `3` (ramo booleano documentado);
   - style D3: `Grid responsive columns={4} style={{ marginTop: '8px' }}` preserva
     `--cols-*` e aplica `marginTop`; `Grid style={{ color: 'red' }}` sem
     `responsive` não ganha `--cols-default`; `Grid.Auto` preserva `--min-width`
     com `style` extra e aceita `--min-width` do consumidor vencendo;
     `Grid.Responsive style={{ '--cols-default': 1 }}` vence só essa variável.
4. Classes D4 (A4+S2): **camada 1** — amostragem representativa por
   gerador/forma via `toHaveClass` (capitalizações `2xl`, `between`/`evenly`,
   extremos `cols12`/`span12`/`start12`/`rowSpan6`, ao menos um
   `rowGap`/`columnGap`/`align`/`justify`); **camada 2** — lista programática
   (`Array.from({length: 12}, ...)` etc., sem digitação manual da lista)
   exaustiva do domínio (7 `gap*`, 7 `rowGap*`, 7 `columnGap*`, 4 `align*`,
   6 `justify*`, `cols1..12`, `span1..12`, `start1..12`, `rowSpan1..6` — 73
   nomes) via `fs.readFileSync` no `Grid.module.css`. Sem teste de runtime fora
   do domínio sob o Proxy (o mock devolveria o nome e mentiria).
5. Manter `Grid` puro sem atributo `style` (`:44`).

### 3.3 Verificação (fixer foca; orquestrador reconcilia no fechamento)

Fechamento mínimo local (A6): focada → higiene → gates de lint → rodada completa.

```bash
npx jest tests/unit/components/Layout/Grid.test.js
npx jest tests/unit/tests-hygiene/css-tokens.test.js \
         tests/unit/tests-hygiene/agent-docs-contract.test.js \
         tests/unit/scripts/bench-ground-truth.test.js
npm run lint && npm run lint:chars && npm run knip
npm run test:coverage:log   # rodada final completa; Grid.js deve seguir 100% nas 4 métricas
```

`Grid.js` fora dos alvos do canário de bench (`AGENTS.md` §7.1) e sem threshold
por arquivo — suíte do canário entra só como registro de verde, sem recalibrar
`scripts/bench/`; a rodada completa confirma thresholds global/por diretório.
Sem `test:db:container` (zero SQL/migration), sem Cypress (nenhum spec usa
`Grid`). Gates exclusivos de CI (`security:check-sql`/`check-credentials`,
noise) **não** são declarados verdes localmente sem executá-los/CI.

## 4. Documentos envolvidos (atualizados nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_GRID_PENDENCIAS.md` (este) | confronto (§1), decisões (§2), execução (§3), revisão (§5), resultado medido (§6) |
| `docs/PLANO_ACAO_COBERTURA_GRID.md` status + §7.1/§7.5/§7.6 | nota datada de resolução apontando este plano (A5d; preserva o histórico; §9 intocado) |
| `components/Layout/Grid.js` | D1–D4 (§3.1) |
| `tests/unit/components/Layout/Grid.test.js` | §3.2 |
| `CHANGELOG.md` `## [Não publicado]` → `### Corrigido` | entrada curta das três correções de contrato (comportamento mudou: fallback/style/null), sem Run IDs pós-CI (`AGENTS.md` §7.6) |
| `docs/PROJECT_tests.md` §5.4 + acréscimo datado | contagem de casos de `Grid.test.js` (`12` → total final real) e do §5.4, natureza das provas (mock local + estática); formato de acréscimo datado mantido, históricos preservados (A5b) |
| `docs/PROJECT_components.md` cabeçalho + §3.2 | ponteiro do "Último acréscimo pontual" + cláusula de contrato/fallback/style/null; `Grid.js` `192 → 207` linhas, `26` casos (A5c; resultado em §6) |
| `docs/adr/` | **sem ADR** (parecer @oracle em §5: critérios de `docs/adr/README.md` não atingidos — reversível, 1 módulo, correção local do contrato declarado); CHANGELOG `### Corrigido` basta |
| `docs/ARQUITETURA_SITE_PUBLICO.md` / `docs/ARQUITETURA_SITE_PRIVADO.md`, `design-system/**`, `AGENTS.md`, `jest.config.js`, `__mocks__/styleMock.js`, `Grid.module.css`, `docs/retorno_da_semana.md`, `docs/PROJECT_mocks.md`, `docs/PROJECT_structure.md` | **sem alteração** (A5a/e) — zero ocorrência de `Grid` nas arquiteturas; sem token/estrutura nova; mock global intocado (mock é inline local); nenhum arquivo novo em `__mocks__/`; snapshot histórico preservado |
| ai-memory | página de decisão/recall ao concluir (ponteiro p/ este plano + commit, sem duplicar ADR); handoff só se restar pendência real inacabada |

Drift observado e **fora** desta entrega: ponteiros `logs/coverage-output.log:59`
no plano anterior/`PROJECT_tests.md:742`/`CHANGELOG.md:69` (a linha atual é
`:4145` após regravação) — referência de snapshot, não corrigir em cadeia.

## 5. Revisão do plano (@oracle, 2026-12-30/31 — antes da execução)

**APROVADO COM AJUSTES (A1–A6, todos incorporados acima):**

- **A1** — hardening consistente nos 3 retornos de `getColsValue` (`safeFallback`;
  inválido `> 0` falho ignora e cascateia), com 2 casos novos (`columns={0}`
  booleano → 1; `{{ default: 'abc', sm: 2 }} columns={5}` → `default: 5`).
  Parecer item 2: **endurecer agora** — D1 sem A1 manteria `0`/`NaN`/negativo
  possíveis por caminhos diferentes a custo de 3–4 linhas locais.
- **A2** — baseline `css-tokens` de `Grid.js` **permanece 2** (não reduz): `:87`
  já não conta (`style={responsiveStyle}`); corrigida a expectativa no §2 D3.
- **A3** — forma exata do mock local: `jest.mock('../../../../__mocks__/styleMock.js',
  ...)` autocontido no topo de `Grid.test.js` (precedentes `Input`/`AdminSales`).
- **A4** — camada 1 = amostragem representativa; camada 2 = exaustiva programática
  dos 73 nomes (contagem corrigida na execução); sem teste de runtime fora do domínio sob o Proxy.
- **A5** — tabela de documentos completada (`PROJECT_mocks.md`/`PROJECT_structure.md`
  sem alteração; contagens de `PROJECT_tests.md`/`PROJECT_components.md`; nota no
  status + §7 do plano anterior).
- **A6** — gates de fechamento explícitos (§3.3): completa obrigatória; sem
  `test:db:container`/Cypress; gates só-CI não declarados verdes sem CI.
- **Item 3 (ADR): NÃO criar.** Critérios de `docs/adr/README.md` não atingidos
  (reversível, um módulo, correção do contrato já declarado no JSDoc); plano +
  CHANGELOG + JSDoc respondem o "por quê". Se o dono quiser, próximo número
  seria `0071-grid-contrato-fallback-style-null-safety.md`.
- Sugestões S1–S4 incorporadas (JSDoc de mapa plano; lista programática; §D1
  desambiguado; guarda `not.toHaveAttribute('style')` mantida).

## 6. Resultado (medido em 2026-12-31)

- **Produção:** `components/Layout/Grid.js` com `207` linhas (era `192`): bloco
  `getColsValue` em `:19-35` (`isObject` com guarda `!== null` `:21`,
  `safeFallback` `:22`, ramo objeto `:26-29`, booleano `:31-32`, final `:34`);
  `Grid` com `mergedStyle` (`:94`, render `:97`); `style={{` restantes em
  `:158` (Auto) e `:199` (Responsive) — baseline `css-tokens` segue `2` (A2).
  Referências de linha do corpo deste plano (§2/§3) são do arquivo pré-execução.
- **Testes:** `Grid.test.js` `12 → 26` casos (280 linhas; `+14` líquidos, 1
  atualizado — objeto parcial agora `--cols-default: 4`), mock local Proxy +
  camadas 1/2 (73 nomes; o "76" do recon era erro de soma, corrigido na execução
  e no título do caso). Focada: `26/26` verdes (exit `0`), eslint dos tocados `0`.
- **Suíte completa** (`npm run test:coverage:log`, exit `0`): **280/280 suítes /
  2.897/2.897 testes** (antes `2.883`), `6/6` snapshots, `0` skipped, cobertura
  global **`98,37% Stmts/Lines | 90,88% Branch | 97,83% Funcs`**. `Grid.js` segue
  **`100 | 100 | 100 | 100`** (`logs/coverage-output.log:59`; lcov `LF:207/LH:207`,
  `FNF:5/FNH:5`, `BRF:35/BRH:35` — os branches novos do endurecimento/merge
  também cobertos).
- **Gates:** higiene (`css-tokens` + `agent-docs-contract` + `bench-ground-truth`)
  `47/47`; `lint`, `lint:chars` (`902` arquivos), `knip` exit `0`;
  `test:check-console-noise` no log local `0` ruídos (o nome canônico
  `coverage-output.txt` é de CI); `check-db-suites-ran.js --mode=jsdom`
  `280/280` sem skips. Sem `test:db:container`/Cypress (§3.3/A6); gates só-CI
  não executados nesta sessão.
- **Revisão final (@oracle, Front-End-Checklist): APROVADO** sem ajustes
  obrigatórios — D1–D4 conferidos no arquivo completo, paridade com irmãos de
  `Layout` e showcase sem regressão; regras consultadas via MCP somente-leitura:
  `embedded-or-inline-css` (N/A justificado: só variáveis dinâmicas),
  `css-custom-properties` (OK), `focus-styles` (N/A), `content-without-css` (OK);
  sem `review_code`/`audit_url`. Observações não obrigatórias registradas no §7.
- **Docs atualizados nesta sessão:** este plano (§§5–6), notas datadas no
  `PLANO_ACAO_COBERTURA_GRID.md` (status + §7.1/§7.5/§7.6), `CHANGELOG.md`
  (`### Corrigido`), `docs/PROJECT_tests.md` (§5.4 + acréscimo datado),
  `docs/PROJECT_components.md` (cabeçalho + §3.2). Sem ADR (parecer §5).

## 7. Pendências remanescentes nomeadas (fora de escopo)

1. **API sem consumidor de produção** (plano anterior §7.3): `rowGap`/`columnGap`/
   `responsive` seguem usados só pelo showcase — remover a API seria decisão do
   dono, fora deste caso.
2. **O1 do designer**: `justifyStart/Center/End` usam `justify-items` e
   `justifyBetween/Around/Evenly` usam `justify-content` em `Grid.module.css` —
   contrato visual ambíguo; decidir o que "justify horizontal" significa no
   `Grid` é do dono.
3. **Consumidores externos ao repositório** — **NÃO DETERMINADO** se alguém passa
   `style`/`columns={null}`/`rowSpan>6` fora do repo; a nova precedência (D3) é a
   compatível com o precedente `LazyIframe`.
4. **Observações da revisão final (@oracle, pré-existentes/não nomeadas):**
   `Grid` sem `responsive` ainda gera `cols${columns}` cru (`columns={0}` →
   `cols0`, inexistente e filtrado) — fora de `getColsValue`, sem regressão;
   `Infinity` como valor/`fallbackCols` passaria no `> 0` (caso não nomeado).
   Endurecer seria ampliar o escopo — decisão futura do dono se importar.

> **Resolução (31/12/2026):** itens 1, 2 e 4 decididos/executados em
> [`PLANO_ACAO_GRID_REMANESCENTES.md`](PLANO_ACAO_GRID_REMANESCENTES.md)
> (revisão do plano @oracle APROVADO COM AJUSTES A1–A7, §5; resultado
> medido §6): API mantida como primitiva pública — consumo de produção
> restrito ao showcase, remoção segue decisão do dono (item 1/D1);
> divisão `justify-items` × `justify-content` documentada no JSDoc/CSS
> sem mudar regras, `between/around/evenly` no-op com trilhas `1fr`
> (item 2/D2); sem `responsive`, `cols*` só p/ inteiro 1–12 com string
> numérica normalizada via `Number()` (`"04"`→4), fora disso nenhuma
> classe (item 4a/D3); `getColsValue` só inteiro positivo —
> `Infinity`/frações ignorados pela cascata (item 4b/D4). Item 3 segue
> **NÃO DETERMINADO** (consumidores externos, D5): só entradas já
> inválidas/inexistentes no CSS mudam de saída.
