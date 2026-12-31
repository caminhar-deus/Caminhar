# Plano de Ação — Cobertura de `components/Layout/Grid.js` (Branch `60%` → acima de `80%`)

> **Status:** concluído e executado em 2026-12-30 (test-only; sem mudança de produção, visual
> ou de contrato). Resultado medido em §9.
> Precedente direto: [`PLANO_ACAO_COBERTURA_ICONS.md`](PLANO_ACAO_COBERTURA_ICONS.md) (28/12/2026).
> **Resolução das pendências §7.1/§7.5/§7.6:** resolvidas em 31/12/2026 por
> [`PLANO_ACAO_GRID_PENDENCIAS.md`](PLANO_ACAO_GRID_PENDENCIAS.md) (correções em
> `Grid.js` + provas em `Grid.test.js`); notas datadas em cada item do §7 abaixo.
> §9 permanece como registro histórico desta entrega.

## 1. Resumo executivo

O comando `npm run test:coverage:log` (saída em `logs/coverage-output.log`) reporta para
`components/Layout/Grid.js` a linha **`94.27 | 60 | 100 | 94.27 | 27-28,56,60,64-70`**
(stmts | branch | funcs | lines | linhas descobertas), conforme o consolidado em
`docs/retorno_da_semana.md:206` (auditoria de 24/12/2026).

Confronto com os artefatos vigentes reproduz o relato exatamente — a rodada isolada da suíte
dedicada (`Grid.test.js` com `--collectCoverageFrom='components/Layout/Grid.js'`,
`/tmp/opencode/cov-grid-baseline`, exit `0`) produziu a mesma linha `94.27 | 60 | 100 | 94.27`
e os mesmos 6 branches zerados do log completo:

| Métrica | Relatado (log completo e `retorno_da_semana.md:206`) | Medido isolado (`lcov.info`) |
|---|---|---|
| Statements / Lines | `94,27%` | `94,27%` (`LF:192`, `LH:181` — `11` linhas descobertas) |
| Functions | `100%` | `100%` (`FN:5`, `FNH:5`) |
| **Branches** | **`60%`** | **`60%` (`BRF:15`, `BRH:9`)** |
| Linhas descobertas | `27-28,56,60,64-70` | idêntico (`DA:27,0` … `DA:70,0`) |

Nota de proveniência: a citação `logs/coverage-output.log:59` é do baseline pré-execução —
a rodada final de §5 regravará esse log (e `coverage/`), sem invalidar o diagnóstico acima.

Logo, **a porcentagem baixa a atacar é a métrica Branch (`60%`)** — statements/lines já estão
em `94,27%` e functions em `100%`. Com `BRF:15`, superar `80%` exige ao menos `13/15`
(`86,67%`); o objetivo deste plano é levar Branch a **100%** (`15/15`) e lines a `192/192`,
acima da meta de `80%` em todas as métricas, **sem tocar no código de produção** (test-only,
como no precedente de `icons.js`).

## 2. Causa raiz

Os `6` branches com `0` execuções no `lcov` e as `11` linhas descobertas mapeiam para a
superfície pública de props que nenhum teste — nem consumidor — exercita:

| Branch zerado | Linha(s) | Prop / caminho nunca exercitado |
|---|---|---|
| `BRDA:26,4,0,0` e `BRDA:26,5,0,0` | `27-28` (`return Number(fallbackCols)`) | `responsive={true}` (booleano) em `Grid`: `getColsValue` com `responsive` não-objeto só retorna em `i === 0`; todos os renders atuais passam objeto ou não passam `responsive` |
| `BRDA:56,8,0,0` | `56` (`styles[rowGap…]`) | `rowGap` informado em `Grid` (lado truthy do ternário) |
| `BRDA:60,9,0,0` | `60` (`styles[columnGap…]`) | `columnGap` informado em `Grid` (lado truthy do ternário) |
| `BRDA:64,10,0,0` | `64-70` (objeto `responsiveStyle`) | `responsive` truthy em `Grid` — injeta `--cols-{default,sm,md,lg,xl}` |
| `BRDA:80,11,0,0` | `80` (`responsive && styles.responsive`) | mesmo lado truthy do item anterior |

A suíte dedicada (`tests/unit/components/Layout/Grid.test.js`, `5` casos) exercita bem o resto:
`Grid` base com `columns/gap/align/justify` explícitos, `Grid.Item` com os três spans,
`Grid.Auto` com `minWidth/gap` customizados e `Grid.Responsive` com objeto parcial e com
`columns={{}}` (fallback `1` da linha `30`). Mas ela nunca renderiza `Grid` com `rowGap`,
`columnGap` ou `responsive`, nem os defaults de `Grid`/`Grid.Item` sem spans/`Grid.Auto`/
`Grid.Responsive` — e nenhum consumidor preenche a lacuna: a única página que usa `Grid` é o
showcase `pages/design-system.js:138,180,331` (`columns`/`gap` e `Grid.Responsive` com objeto),
sem `rowGap`/`columnGap`/`responsive={true}`. Trata-se de API pública documentada no JSDoc
(`Grid.js:36-41`) **órfã de prova**: qualquer regressão silenciosa nesses caminhos passa
despercebida (não há gate por arquivo para `Grid.js` em `jest.config.js:60` — só o agregado
global `branches: 87`).

Limitação de observação em jsdom: `__mocks__/styleMock.js` exporta só `skeletonBox` e
`productsGridLoading`, então `styles.grid`/`cols*`/`gap*`/`rowGap*`/`columnGap*`/`align*`/
`justify*` resolvem para `undefined` e são filtrados pelo `filter(Boolean)`. As asserções
possíveis são, portanto: variáveis CSS inline (`--cols-*`, `--min-width` — consumidas por
`Grid.module.css:104-128`), texto/children, `className` customizada e props repassadas via
`{...props}`. O layout computado real não é provado em jsdom (idem suítes irmãs de Layout).

## 3. Opções consideradas

### Opção A — Ampliar a suíte existente `Grid.test.js` com os casos §4 (recomendada)

A suíte já existe (diferente de `icons.js`, que exigiu arquivo novo): acrescentar `7` casos de
contrato ao mesmo arquivo, provando os caminhos órfãos pelas variáveis CSS e atributos que o
DOM expõe. O percentual sobe como consequência do contrato provado — não como alvo isolado.

- **Prós:** origem da cobertura permanece rastreável na suíte única do componente; zero arquivo
  novo (contagens físicas de `tests/` inalteradas); padrão idêntico ao dos `5` casos atuais.
- **Contras:** nenhum relevante além do crescimento da suíte (`5 → 12` casos).

### Opção B — Suíte separada só para os caminhos órfãos (rejeitada)

Fragmentaria o contrato de um único componente em dois arquivos, contra a convenção
`1` suíte por componente em `tests/unit/components/Layout/`.

### Opção C — Adicionar gate por arquivo em `jest.config.js` (rejeitada nesta entrega)

`'components/Layout/Grid.js': { branches: 80, … }` impediria regressão silenciosa, porém:
(i) `tests/unit/tests-hygiene/jest-config.test.js:114-116` trava a lista exata das chaves de
`coverageThreshold` — exigiria editar esse teste, `docs/PROJECT_raiz.md` e `AGENTS.md` §7.1
(hoje `16` módulos com gate por arquivo); (ii) com `coverageProvider: 'v8'`
(`jest.config.js:25`), o total de branches (`BRF`) pode mudar em upgrades de Node/Babel, e um
ratchet sobre `15` branches ficaria frágil; (iii) a meta do dono é a porcentagem real do
arquivo, não um novo gate. Se um dia for adotado, cabe ADR no estilo do `ADR-0060`
(precedente idêntico na Opção C de `PLANO_ACAO_COBERTURA_ICONS.md` §3).

### Opção D — Aceitar os `60%` (rejeitada)

O arquivo não reprova gate algum (sem chave própria; o agregado global exige `branches: 87`),
mas `responsive={true}`, `rowGap` e `columnGap` são API pública documentada sem nenhuma prova
— mantê-los sem teste convida regressão silenciosa exatamente nos caminhos de responsividade.

### Opção E — Simplificar `Grid.js` removendo a superfície órfã (rejeitada / fora de escopo)

Nenhum defeito comprovado no código: os caminhos são defensivos e coerentes com o CSS
(`rowGap*`/`columnGap*` existem em `Grid.module.css:30-45`; `--cols-*` em `:104-128`). Mexer em
produção para "caçar percentual" inverteria a ordem certa — primeiro prova-se o contrato.

## 4. Critérios de teste (casos novos em `Grid.test.js`)

Novos casos, no estilo dos atuais (nomes em pt-BR, `@jest/globals` + Testing Library):

1. `Grid deve renderizar com os valores padrão sem variáveis de colunas responsivas` —
   `<Grid>Item</Grid>` puro: texto renderizado e nenhuma `--cols-*` inline
   (`style.getPropertyValue('--cols-default') === ''` e
   `expect(container.firstChild).not.toHaveAttribute('style')`), executando os defaults
   (`columns=3`/`gap='md'`/`align='stretch'`/`justify='start'`) sem injetar variáveis
   responsivas — os defaults não são assertáveis por classe em jsdom sob o `styleMock` (§2).
2. `Grid deve aplicar rowGap, columnGap, className e repassar props` — **vira os branches
   `56` e `60`**: `rowGap="lg"`, `columnGap="xl"`, `className="grade-customizada"`, `id` e
   `data-testid` via `{...props}`; assertar classe/`id`/`data-testid`/texto. (As classes
   `rowGapLg`/`columnGapXl` são `undefined` no `styleMock` — §2 — logo a prova é de render e
   contrato de props, não da classe em si.)
3. `Grid com responsive booleano deve usar columns em todos os breakpoints` — **vira os
   branches `26,4`/`26,5` (linhas `27-28`), `64` (linhas `64-70`) e `80`**:
   `responsive` + `columns={4}`; assertar `--cols-default/sm/md/lg/xl` todos `4` (o
   `fallbackCols` de `getColsValue`, `Grid.js:27-28`).
4. `Grid com responsive objeto parcial deve aplicar cascata e fallback 1` —
   `responsive={{ sm: 2, lg: 6 }}` **com `columns={4}`**: assertar `default=1` (**não** `4` —
   contraste deliberado com o caso 3, em que o booleano usa `columns` como fallback; aqui o
   retorno literal da linha `30` ignora `fallbackCols`, ver §7.5), `sm=2`, `md=2` (herda de
   `sm`), `lg=6`, `xl=6` (herda de `lg`). Prova a cascata nomeada no JSDoc de `getColsValue`
   (`Grid.js:8-9`), até aqui só exercitada de forma parcial via `Grid.Responsive`.
5. `Grid.Item deve renderizar sem spans com className e props repassadas` — `<Grid.Item>`
   puro com `className` + `id`: os lados falsos de `colSpan`/`colStart`/`rowSpan` e o repasse
   de `className`/`id` via `{...props}`. Nota: o caso atual (`Grid.test.js:13`) **já** exercita
   o default `className=''` (não passa `className`) e os lados falsos não geram `BRDA`
   adicional neste pipeline (`branchMap` de `Grid.Item` tem só `BRDA:99,12`, 1 braço) —
   o valor do caso é o contrato de repasse, não o percentual.
6. `Grid.Auto deve usar a largura mínima padrão de 250px` — `<Grid.Auto>Item</Grid.Auto>` puro:
   assertar `--min-width: 250px` (default de `Grid.js:130`, casado com o fallback
   `var(--min-width, 250px)` de `Grid.module.css:99`). O caso atual cobre só o customizado.
7. `Grid.Responsive deve usar os breakpoints padrão 1/2/3/4/5` — `<Grid.Responsive>Item</Grid.Responsive>`
   sem `columns`: assertar os cinco `--cols-*` do objeto default de `Grid.js:161`
   (os casos atuais sempre passam `columns`).

Matriz de efeito (**projeção**): hoje `BRH=9/15`. O caso 3 atinge `26,4`, `26,5`, `64` e `80`;
o caso 2 atinge `56` e `60` → `BRH=15/15 = 100%` em Branch, e as linhas `27-28,56,60,64-70`
somem → `LH=192/192 = 100%` em Lines/Statements, Functions já `100%`. Ressalva: a rodada
completa pode registrar `BRDA` extras não visíveis no isolado (precedente
`PLANO_ACAO_COBERTURA_ICONS.md` §9: isolado `BRF:2` → completo `BRF:3`); §9 reconcilia
`BRF/BRH/LF/LH` contra `logs/coverage-output.log` + `coverage/lcov.info` da rodada final,
sem replicar cegamente `15/15`. Os casos 1, 4, 5, 6, 7 provam
contrato (defaults, cascata, falsos lados) e protegem contra regressões que o `BRDA` atual
nem conta. Tudo sem tocar em `Grid.js`, `Grid.module.css` ou `design-system/`.

## 5. Execução e verificação

```bash
# 1) Suíte dedicada verde, sem cobertura
npx jest tests/unit/components/Layout/Grid.test.js

# 2) Isolado (não sobrescreve o coverage/ do repositório); esperado: Grid.js | 100 | 100 | 100 | 100
npx jest tests/unit/components/Layout/Grid.test.js --coverage \
  --coverageDirectory=/tmp/opencode/cov-grid \
  --collectCoverageFrom='components/Layout/Grid.js' \
  --coverageReporters=text --coverageReporters=lcov --coverageThreshold='{}'

# 3) Suíte completa + gates (rodada final; gate canônico de AGENTS.md §7.1)
npm run test:coverage:log
npm run test:check-console-noise -- coverage-output.txt
node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log
npm run lint && npm run lint:chars && npm run knip
npx jest tests/unit/tests-hygiene/agent-docs-contract.test.js \
         tests/unit/tests-hygiene/jest-config.test.js \
         tests/unit/tests-hygiene/css-tokens.test.js \
         tests/unit/scripts/bench-ground-truth.test.js
```

Sem recalibração de bench: `Grid.js`/`Grid.test.js` não estão entre os alvos do canário
`bench-ground-truth.test.js` (`AGENTS.md` §7.1) — conferido por grep nos instrumentos ativos
(`scripts/bench/ground-truth.js`, `scripts/bench/papeis/*.md`,
`scripts/bench/orchestrator/*.md`): zero ocorrências de `Grid` (`PROJECT_tests.md` aparece
só em `scripts/bench/copia.js:94` como lista de cópia). O teste do canário entra no bloco
final acima só para registrar o verde.

## 6. Documentos envolvidos (atualizados nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_COBERTURA_GRID.md` (este) | diagnóstico, plano, revisão (§8) e resultado medido (§9) |
| `tests/unit/components/Layout/Grid.test.js` | `+7` casos (§4), sem tocar em produção |
| `CHANGELOG.md` (`## [Não publicado]` → `### Adicionado`) | entrada test-only curta: `Grid.js` Branch `60% → 100%` (reconciliação do `BRF` em §9), sem Run IDs pós-CI (`AGENTS.md` §7.6). Não há bug corrigido — logo não vai em `### Corrigido` (precedente `PLANO_ACAO_COBERTURA_ICONS.md` §6) |
| `docs/PROJECT_tests.md` | descrição da linha `Grid.test.js` em §5.4 ampliada + acréscimo datado no fim reconciliando as contagens correntes: nenhuma suíte/arquivo novo (físicas inalteradas: `328` `.js` / `295` `*.test.js`), suítes mantidas em `280`, testes `2.876 → 2.883` (`+7` casos) — valores finais conferidos na rodada completa de §5 |
| `docs/PROJECT_components.md` §3.2 + cabeçalho | §3.2 já é factual (inventário e subcomponentes corretos); acrescentar só a cláusula datada de cobertura junto a `Grid.js` e o ponteiro no "Último acréscimo pontual" do cabeçalho, sem reescrever o inventário |
| `docs/retorno_da_semana.md:206` | **não alterar** — tabela histórica datada de 24/12/2026, correta para aquele snapshot (precedente `PLANO_ACAO_COBERTURA_ICONS.md` §6) |
| `docs/ARQUITETURA_*.md`, `design-system/**`, `AGENTS.md`, `jest.config.js`, `tests/unit/tests-hygiene/jest-config.test.js`, `scripts/bench/**`, `docs/PROJECT_raiz.md` (citado só na Opção C), `docs/adr/**` | **sem alteração** — sem mudança estrutural, visual, de comportamento, de gate ou decisão de arquitetura (logo, sem ADR). Nota: `PROJECT_raiz.md:4` está defasado ("13 gates por arquivo" vs `16` em `jest-config.test.js:74-91`/`AGENTS.md` §7.1) — registro histórico pré-existente, não resultado desta sessão |
| `logs/coverage-output.log`, `coverage/` | regravados pela rodada final de §5 (artefatos de medição, não documentos editados à mão) |

## 7. Riscos e pendências fora de escopo

1. **Classes CSS invisíveis em jsdom:** `styleMock.js` não mapeia as classes do `Grid`, então
   os casos 2–3 provam variáveis/atributos, não a classe aplicada (ex.: `rowGapLg`). Trocar o
   mock global por um Proxy afetaria todas as suítes — fora de escopo. **Lacuna real
   verificada:** nenhum teste prova a existência das classes geradas por template literal
   (`rowGapLg`, `columnGapXl` etc.) — `css-tokens.test.js:45-52` só permite as variáveis CSS
   dinâmicas (`--cols-*`, `--min-width`) e `:1456-1494` valida apenas referências estáticas
   `styles.foo`; a conferência dessas classes foi por inspeção direta de
   `Grid.module.css:30-45`. Na revisão final, o caso 2 passou a assertar estaticamente
   `.rowGapLg`/`.columnGapXl` no CSS via `fs.readFileSync` (recomendação não bloqueante do
   @oracle, aplicada); as demais classes de template literal (`gap*`, `cols*`, `align*`,
   `justify*`, `span*`/`start*`/`rowSpan*`) seguem sem prova automatizada.
   **Resolvido em 31/12/2026:** prova em 2 camadas em `Grid.test.js` (mock local
   Proxy por gerador + lista programática dos 73 nomes do domínio no CSS) —
   [`PLANO_ACAO_GRID_PENDENCIAS.md`](PLANO_ACAO_GRID_PENDENCIAS.md) §2 D4.
2. **Latência do `BRF` no V8:** upgrades de Node/Babel podem mudar a contabilidade de branches;
   por isso a Opção C (gate por arquivo) foi rejeitada (§3).
3. **API órfã em produção:** `rowGap`/`columnGap`/`responsive={true}` não têm consumidor fora
   do showcase `pages/design-system.js`. Os casos novos viram o contrato que os protege;
   decidir remover a API seria mudança de produção para decisão do dono — fora deste plano.
4. **`responsive` como objeto com chaves herdadas/proto:** `getColsValue` lê
   `responsive[key]` para chaves fixas de breakpoint (`default/sm/md/lg/xl`), nenhuma colide
   com `Object.prototype` — nenhum risco novo introduzido; endurecer com `Object.hasOwn`
   seria mudança de produção sem defeito demonstrado.
5. **Divergência JSDoc × código em `fallbackCols` (pré-existente):** o JSDoc de
   `getColsValue` (`Grid.js:13-14`) afirma que `fallbackCols` vale também "quando não há
   definição para nenhum breakpoint", mas o retorno final (`Grid.js:30`) é o literal `1`,
   ignorando `fallbackCols` — inclusive o `columns.default` que `Grid.Responsive` passa em
   `Grid.js:179-183`. O caso 4 fixa o comportamento real (`default=1` mesmo com
   `columns={4}`); corrigir produção ou JSDoc é decisão fora deste plano test-only.
   **Resolvido em 31/12/2026:** código alinhado ao JSDoc com fallback endurecido
   nos 3 retornos (`safeFallback`; objeto parcial sem `default` usa `columns`) —
   [`PLANO_ACAO_GRID_PENDENCIAS.md`](PLANO_ACAO_GRID_PENDENCIAS.md) §2 D1.
6. **`typeof responsive === 'object'` e `...props` vs `style`:** `null` conta como objeto em
   `Grid.js:19` (inacessível em `Grid` pelo guard `:63`, mas `Grid.Responsive` com
   `columns={null}` lançaria em `:179`), e truthy não-objeto (ex.: string) cai no ramo
   booleano, embora o JSDoc prometa `boolean|object`. Ademais, `{...props}` vem **depois**
   de `style={...}` em `Grid.js:87`, `:148` e `:185` — um `style` do consumidor sobrescreve
   todas as `--cols-*`/`--min-width`; os casos novos por isso não passam `style` junto das
   asserções de variáveis. Nenhum caso novo cobre esses cantos (exigem mudança de produção
   ou cristalizar comportamento não contratado).
   **Resolvido em 31/12/2026:** guarda `responsive !== null` + `columns?.default`
   (`null` = ausente, sem lançar) e merge `{...interno, ...style}` nos 3
   subcomponentes com estilo interno (consumidor vence por propriedade) —
   [`PLANO_ACAO_GRID_PENDENCIAS.md`](PLANO_ACAO_GRID_PENDENCIAS.md) §2 D2/D3.
7. **Front-End-Checklist: N/A.** Entrega test-only com zero diff de produção/UI — não se
   aciona `review_code`/`audit_url` remotos (nem há código sensível envolvido); a conferência
   do contrato visual foi direta contra `Grid.module.css` (§2), sem decisão de design.

## 8. Revisão do plano (2026-12-30, antes da execução)

- **@oracle: APROVADO COM AJUSTES (A1–A9, todos incorporados acima).** A matriz de branches foi
  confirmada por inspeção do `branchMap` JSON do V8: `4` = `26:17-26:28`
  (`!isObject && i === 0`), `5` = `26:30-28:5` (`return Number(fallbackCols)`),
  `8` = `56` (`styles.rowGap*`), `9` = `60` (`styles.columnGap*`), `10` = `64-70`
  (`responsiveStyle`), `11` = `80:14-80:35` (`styles.responsive`); só os casos 2 e 3 são
  necessários para virar os 6 branches, os demais provam contrato. Ajustes incorporados:
  (A1) caso 1 sem afirmar prova de defaults por classe — só texto + ausência de variáveis,
  com `not.toHaveAttribute('style')`; (A2) caso 5 corrigido — o caso atual já exercita o
  default `className=''` e os lados falsos não geram `BRDA` extra; (A3) caso 4 passa a usar
  `columns={4}` asserindo `default=1` (contraste com o caso 3) + divergência
  JSDoc × `Grid.js:30` registrada em §7.5; (A4) `15/15`/`192/192` marcados como projeção,
  com reconciliação obrigatória em §9 e nota de que §5 regravará `logs/coverage-output.log`;
  (A5) §7.1 corrigido — `css-tokens.test.js` não prova as classes de template literal
  (lacuna por inspeção de `Grid.module.css:30-45`); (A6) riscos novos em §7.6/§7.7
  (`typeof null === 'object'`, `{...props}` depois de `style`, Front-End-Checklist N/A sem
  `review_code` remoto); (A7) canário de bench conferido também em `papeis/*.md` e
  `orchestrator/*.md`, com `bench-ground-truth.test.js` no bloco final de §5; (A8) ponteiros
  de `Grid.module.css` corrigidos (`--min-width` em `:99`, `--cols-*` em `:104-128`);
  (A9) `CHANGELOG.md` em `### Adicionado` (não `### Corrigido`) e linha de "sem alteração"
  ampliada (`jest-config.test.js`, `scripts/bench/**`, `PROJECT_raiz.md`, artefatos regravados).
  Designer não acionado: entrega test-only sem decisão visual (mesma justificativa de §7.7).

## 9. Resultado (medido em 2026-12-30)

- **Suíte ampliada:** `tests/unit/components/Layout/Grid.test.js` com `12` casos (`5 → 12`,
  `+7` de §4), sem tocar em produção. Focada: `12/12` verdes; cobertura isolada de `Grid.js`
  em **`100 | 100 | 100 | 100`** (sem linhas descobertas).
- **Suíte completa** (`npm run test:coverage:log`, exit `0`): **280/280 suítes /
  2.883/2.883 testes** (antes `280`/`2.876`), `6/6` snapshots, `0` skipped, cobertura global
  **`98,37% Stmts/Lines | 90,87% Branch | 97,83% Funcs`**.
- **`Grid.js` final: `100 | 100 | 100 | 100`** em `logs/coverage-output.log:59` — Branch saiu
  de `60%` para **100%**, acima da meta de `80%` em todas as métricas. No `lcov` final
  (`coverage/lcov.info`): `LF:192/LH:192`, `FNF:5/FNH:5`, **`BRF:23/BRH:23`** e nenhum `BRDA`
  com `,0`. Nota de reconciliação (ressalva A4 de §8): a projeção de §4 era `BRF/BRH 15/15`
  (baseline isolado); com os caminhos novos exercitados, o V8 registrou `23` branches no
  arquivo — todos cobertos, então a conclusão (100%) é inalterada e mais forte que a projeção.
- **Gates:** `test:check-console-noise` (log local `logs/coverage-output.log`) `0` ruídos;
  `check-db-suites-ran.js --mode=jsdom` `280/280` sem skips; `lint`, `lint:chars`, `knip`
  verdes; higiene `agent-docs-contract` + `jest-config` + `css-tokens` +
  `bench-ground-truth`: `51/51` testes. O comando canônico com `coverage-output.txt` (nome do
  artefato de CI) não se aplica localmente — o log de `test:coverage:log` é
  `logs/coverage-output.log`.
- **Revisão final (@oracle, mesma sessão): APROVADO**, sem ajustes obrigatórios — casos
  provam contrato (não tautologias), números/documentos/links conferem, nenhum sibling de
  `Layout` abaixo de `80%` em Branch no log final (`Container`/`Stack` `85,71%`), escopo
  documental idêntico ao §6. Recomendações não bloqueantes: (1) reforçar o caso 2 com o
  contrato estático das classes no CSS — **aplicada** (`fs.readFileSync` em
  `Grid.module.css`, suíte revalidada `12/12` focada e completa `2.883/2.883`); (2) remover
  uma das asserções equivalentes do caso 1 — **não aplicada de propósito**: a duplicação
  (`not.toHaveAttribute('style')` + `--cols-default` vazio) foi o ajuste A1 da revisão do
  plano e documenta as duas faces do caminho `!responsive`.
