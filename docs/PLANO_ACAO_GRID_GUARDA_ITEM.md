# Plano de Ação — Guarda de faixa em `Grid.Item` e literais normalizados de `Grid.js`

> **Status:** concluído e executado em 2026-12-31 (revisão do plano
> @oracle: **APROVADO COM AJUSTES A1–A5**, §5; revisão final @oracle:
> **APROVADO COM RESSALVAS**, só correções documentais). Sem ADR (parecer
> §5). Resultado medido em §6.
> Caso de origem: itens do §7 de `docs/PLANO_ACAO_GRID_REMANESCENTES.md`
> (entrega anterior, commit `d714fc63`) decididos pelo dono em perguntas
> explícitas nesta sessão (ver §1).

## 1. Resumo executivo e confronto

O dono decidiu sobre os 5 remanescentes do §7 anterior: **externos** →
manter risco documentado (**NÃO DETERMINADO** segue registrado); **remoção
de API** → manter a primitiva do design system; **`justify` sem stretch**
→ não adicionar. Os três se encerram como decisão, sem código. Restaram
dois itens executáveis, agora o caso:

| Item (§7 anterior) | Veredito | Evidência central |
|---|---|---|
| Item 3/A-2 — `Grid.Item` sem guarda de faixa | Confirmada | `Grid.js:133-139`: `colSpan && styles[\`span${colSpan}\`]` (idem `colStart`/`rowSpan`) sem checagem; só filtra em produção via `undefined` do CSS Modules — sob o Proxy local (`Grid.test.js:7-28`) `colSpan={13}` devolveria `'span13'`. JSDoc já promete "fora da faixa, ignorado". Nenhum consumidor de produção de `Grid.Item` (só `Grid.test.js`) |
| Item 5 — literais `" 4 "`/`"3.0"`/`""` sem caso dedicado | Confirmada (só teste) | O código já normaliza (`Grid.js:90-95`: `Number(" 4 ")=4`, `Number("3.0")=3`, `Number("")=0` fora de 1–12); os testes D3 cobrem só `"4"`/`"04"` e inválidos (`Grid.test.js:281-305`). Nenhuma mudança de produção |

Alcance: `Grid.Item` é o único ponto de `Grid.js` ainda dependendo de
`undefined` do CSS Modules para o contrato documentado. A guarda torna
o contrato explícito e testável sob o Proxy, sem mudar a saída em
produção **para todo valor do contrato documentado (`number|string`)**
— ver D1. Valores fora do contrato com `toString` numérico (ex.:
`colSpan={[2]}`) hoje são coagidos pelo template literal
(`Grid.js:135-137`) e deixam de gerar classe; narrowing deliberado,
alinhado ao `typeof` de `Grid.js:90-91` (A1).

## 2. Decisões (designer — contrato; escolhas do dono registradas em D3)

### D1 — Guarda em `Grid.Item`: helper local único `rangeClass`, espelhando D3

Helper privado (não exportado), inserido após `getColsValue` e antes do
JSDoc de `Grid`; JSDoc das props conforme o designer (abaixo):

```js
function rangeClass(value, prefix, min, max) {
  const count =
    typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  return Number.isInteger(count) && count >= min && count <= max
    ? styles[`${prefix}${count}`]
    : null;
}
// Grid.Item: rangeClass(colSpan, 'span', 1, 12), rangeClass(colStart, 'start', 1, 12),
//            rangeClass(rowSpan, 'rowSpan', 1, 6)
```

Rejeitadas: inline ×3 (triplica ramos, deriva entre props) e faixa sobre
o valor cru (`Number.isInteger("2")` é falso — quebraria string numérica
que hoje funciona em produção via template). Normalização via
`Number()` é obrigatória, como na D3: a normalização aceita **qualquer
string que `Number()` converta em inteiro** (não apenas decimal
estrito): `'02'`/`' 4 '`/`'3.0'`/`'0x2'` → 2/4/3/2 e `'1e1'` → 10;
simplicidade deliberada, espelhando `Grid.js:90-91`, sem validação de
formato (A2). `"2"` preserva; `"02"`/`" 4 "`/`"3.0"` passam a normalizar
(mudança deliberada tipo A2, só sobre entradas hoje sem classe).
JSDoc `Grid.Item` (§3.1) declara `number|string`, normalização (ex.:
`'2'`, `'02'`, `' 4 '`, `'3.0'`, `'0x2'` → 2) e "fora/não inteiro/
booleano/`null`/omitido ou qualquer outro tipo (inclusive objetos/
arrays com `toString` numérico) = nenhuma classe `span*`/`start*`/
`rowSpan*`" (A1). `null` na falha,
igual a `columnsClass`. `columnsClass` **não** é refatorado para usar o
helper nesta entrega (duplicação assumida; unificação = §7).

### D2 — Literais do item 5: só testes (nenhum código)

Três literais já normalizados por `Grid.js:90-95` ganham casos: no
`Grid` não-responsivo, `" 4 "` → `cols4`, `"3.0"` → `cols3`, `""` →
nenhuma `cols*` (e sem `style`, p/ provar que não caiu no default 3).
No `Grid.Item`, a normalização análoga é coberta nos casos da guarda
(`"02"`, `" 4 "`, `"3.0"`).

### D3 — Decisões do dono sem código (registradas, itens encerrados)

(1) Externos **NÃO DETERMINADO** mantido como risco documentado — repo é
a fonte da verdade, sem promessa externa. (2) API mantida integralmente
como primitiva pública — remoção só por decisão expressa futura.
(4) `justify` sem `stretch` — nenhum valor/classe novo; quem precisar
segue via `className`. Nenhuma ação de código/texto além deste registro
e das notas em §4.

## 3. Execução

### 3.1 Produção — somente `components/Layout/Grid.js` (fixer, escopo fechado)

1. Helper `rangeClass` conforme D1 (com JSDoc de 4 `@param` + `@returns`
   no formato do designer) logo após `getColsValue`.
2. `Grid.Item`: array usa `rangeClass(colSpan, 'span', 1, 12)`,
   `rangeClass(colStart, 'start', 1, 12)`, `rangeClass(rowSpan, 'rowSpan', 1, 6)`;
   JSDoc das três props conforme D1 (`number|string`, normalização via
   `Number()` com exemplos incl. `'0x2'`, fora da faixa/não inteiro/
   booleano/`null`/omitido **ou qualquer outro tipo, inclusive objetos/
   arrays com `toString` numérico** = nenhuma classe da prop — A1/A2).
3. Nada mais: `Grid`/`columnsClass`/`getColsValue`/`Auto`/`Responsive`
   intactos; `Grid.module.css` **sem alteração** (`span1..12`/
   `start1..12`/`rowSpan1..6` já existem); nenhum `style={{` novo
   (baseline `css-tokens` de `Grid.js` segue `2`); `rangeClass` não
   exportado.

### 3.2 Testes — `tests/unit/components/Layout/Grid.test.js` (5 `it` novos; 33 → 38)

1. **Item inválidos por prop**: loop 3 props ×
   `[0, -1, 13, 2.5, Infinity, 'abc', '', true, null]`; asserção
   `[...classList]` exatamente `['item']` + conteúdo (tokenização
   exata, padrão A3); `unmount()` ao fim de cada iteração (padrão de
   `Grid.test.js:284-294` — A3; são 27 renders). Cobre `typeof` outro,
   não inteiro, `>= min` falso (`0`, `-1`, `''`→0) e `<= max` falso (`13`).
2. **Item `rowSpan` teto 6**: `rowSpan={7}` sem `rowSpan*` (7 é válido
   p/ span/start — pina o teto próprio).
3. **Item string numérica normalizada**: asserir `[...classList]`
   **exatamente** em todos (A3 — fixa os prefixos contra
   `Grid.module.css:62-95`; typo `'rowspan'` seria silencioso em prod):
   `colSpan="2" colStart="2" rowSpan="2"` → `['item','span2','start2','rowSpan2']`
   (paridade com prod); `"02"` → `['item','span2']`; `" 4 "` →
   `['item','span4']`; `colStart="3.0" rowSpan=" 3 "` →
   `['item','start3','rowSpan3']`. (Cobre o ramo `typeof === 'string'`.)
4. **Literais em `Grid`**: `columns=" 4 "` → `cols4`; `columns="3.0"` →
   `cols3` (D2).
5. **String vazia em `Grid`**: `columns=""` → `grid` + conteúdo, nenhum
   token `/^cols\d+$/`, sem atributo `style` (não caiu no default).

Ramos já cobertos pelos 33 casos atuais (não repetir): válidos numéricos
incl. máximos `12/12/6`, omitidos (`undefined` = ramo `typeof` outro).
Camadas 1/2 e os 73 nomes intactos. Total de branches de `Grid.js`
muda (saem 3 `&&`, entra o helper ≈47 — não congelar em `44/44`); o
gate é `100%` nas 4 métricas no relatório real.

### 3.3 Verificação (fixer foca; orquestrador reconcilia no fechamento)

```bash
npx jest tests/unit/components/Layout/Grid.test.js --runInBand
npx eslint components/Layout/Grid.js tests/unit/components/Layout/Grid.test.js
npx jest tests/unit/tests-hygiene/css-tokens.test.js \
         tests/unit/tests-hygiene/agent-docs-contract.test.js \
         tests/unit/scripts/bench-ground-truth.test.js --runInBand
npm run lint && npm run lint:chars && npm run knip
npm run test:coverage:log   # orquestrador, rodada completa obrigatória; Grid.js 100% nas 4
npm run test:check-console-noise -- logs/coverage-output.log
node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log
```

Sem `test:db:container` (zero SQL), sem Cypress (nenhum spec usa
`Grid`), sem recalibrar bench (`Grid.js` fora dos alvos do canário —
suíte do canário só como registro de verde). Gates só-CI
(`lint:workflows`/`security:*`/CI DB) não declarados verdes sem
execução/CI (A5, `AGENTS.md` §7.8).

## 4. Documentos envolvidos (a atualizar nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_GRID_GUARDA_ITEM.md` (este) | confronto (§1), decisões (§2), execução (§3), revisão (§5), resultado medido (§6) |
| `docs/PLANO_ACAO_GRID_REMANESCENTES.md` §7 | nota datada de resolução: itens **2** (remoção de API) e **4** (`justify` sem `stretch`) encerrados por **decisão do dono sem código** (API mantida; nenhum valor/classe novo); itens **3** (A-2: guarda de faixa em `Grid.Item`) e **5** (literais `" 4 "`/`"3.0"`/`""` com casos dedicados) **executados nesta entrega**; item **1** (externos) permanece **NÃO DETERMINADO** aceito como risco documentado; histórico preservado (A4) |
| `components/Layout/Grid.js` | helper `rangeClass` + `Grid.Item` + JSDoc (D1, §3.1) |
| `tests/unit/components/Layout/Grid.test.js` | 5 casos novos (§3.2); contagem final real |
| `CHANGELOG.md` `## [Não publicado]` → `### Corrigido` | entrada curta (guarda de faixa do `Grid.Item` espelhando `cols*`, strings numéricas normalizadas tipo A2, literais `" 4 "`/`"3.0"`/`""` com casos); sem Run IDs pós-CI (`AGENTS.md` §7.6) |
| `docs/PROJECT_components.md` cabeçalho + §3.2 | ponteiro do acréscimo datado; cláusula do `Grid.Item` (guarda inteiro/faixa, normalização `Number()`); contagens reais de linhas/casos |
| `docs/PROJECT_tests.md` §5.4 + acréscimo datado | contagem final de casos de `Grid.test.js` e do §5.4; históricos preservados |
| `docs/adr/` | **sem ADR** (reversível, 1 módulo, contrato já declarado no JSDoc — mesmo critério das entregas anteriores); sujeito a parecer do @oracle em §5 |
| `design-system/**`, `Grid.module.css`, `docs/ARQUITETURA_SITE_PUBLICO.md` / `docs/ARQUITETURA_SITE_PRIVADO.md`, `AGENTS.md`, `pages/design-system.js`, `__mocks__/styleMock.js` | **sem alteração** — MASTER silencioso sobre Layout; CSS já tem as classes; zero ocorrência de `Grid.Item` nas arquiteturas/showcase |

Reconciliação ao fechar (como A6 anterior): linhas reais de `Grid.js`,
nº real de `it()` e menções em `PROJECT_components.md`/`PROJECT_tests.md`
não podem ficar com `223`/`33` se o medido divergir.

## 5. Revisão do plano (@oracle, 2026-12-31 — antes da execução)

**APROVADO COM AJUSTES (A1–A5, todos incorporados acima):**

- **A1** — frase "sem mudar a saída em produção" escopada ao contrato
  `number|string` (§1) + JSDoc com "qualquer outro tipo (inclusive
  objetos/arrays com `toString` numérico) = nenhuma classe" (§§2–3);
  narrowing de valores fora do contrato é deliberado.
- **A2** — normalização `Number()` ampla explícita em D1/JSDoc
  (`'0x2'`/`'1e1'` etc., sem validação de formato).
- **A3** — `unmount()` por iteração nos 27 renders (§3.2.1) e
  `[...classList]` exatamente também nos casos de string (§3.2.3,
  fixa os prefixos contra `Grid.module.css:62-95`).
- **A4** — nota no §7 anterior distingue decisão-sem-código (itens
  2/4) de execução (3/5) (§4); §7.4 com `!responsive && rangeClass(...)`.
- **A5** — gates locais §7.8 completos em §3.3 (`test:check-console-noise`
  + `check-db-suites-ran.js --mode=jsdom`), sem declarar só-CI verdes.
- Sem ADR confirmado; bench sem Grid; `CHANGELOG ### Corrigido` adequado.

## 6. Resultado (medido em 2026-12-31)

- **Produção:** `components/Layout/Grid.js` com `248` linhas (era `223`):
  helper privado `rangeClass` após `getColsValue` (JSDoc `:38-45`, função
  `:46-53`); JSDoc `Grid.Item` `number|string` com normalização e
  narrowing de outros tipos (`:136-148` aprox.); `itemClasses` com as três
  chamadas `rangeClass` (`:158-164`). `style={{` restantes em `:199`
  (Auto) e `:240` (Responsive) — baseline `css-tokens` segue `2`.
  `Grid.module.css` **sem alteração** (diff vazio confirmado).
  `columnsClass` não refatorado (D1). Referências de linha do corpo
  (§2/§3) são do arquivo pré-execução.
- **Testes:** `Grid.test.js` `33 → 38` casos (`+5`, 415 linhas): loop de
  inválidos 3 props × 9 valores com `classList` exato `['item']` +
  `textContent` exato + `unmount()` (27 renders); `rowSpan={7}` teto 6;
  strings do `Item` com `classList` exato (`"2"`, `"02"`, `" 4 "`,
  `"3.0"`/`" 3 "`); literais do `Grid` (`" 4 "`→`cols4`, `"3.0"`→`cols3`,
  `""`→sem `cols*`/`style`). Camadas 1/2 e os 73 nomes intactos.
  Focada: `38/38` verdes (exit `0`), eslint dos tocados `0`. Desvio
  transparente do fixer: no loop, `textContent` exato no lugar de
  `toHaveTextContent` (matcher normaliza o espaço final do caso `""`);
  asserção mais estrita, mesma intenção.
- **Suíte completa** (`npm run test:coverage:log`, exit `0`, orquestrador
  conforme §3.3/A5): **280/280 suítes / 2.909/2.909 testes** (antes
  `2.904`), `6/6` snapshots, `0` skipped, cobertura global
  **`98,37% Stmts/Lines | 90,91% Branch | 97,83% Funcs`**. `Grid.js`
  **`100 | 100 | 100 | 100`** (`logs/coverage-output.log:59`; lcov
  `LF:248/LH:248`, `FNF:6/FNH:6` — o helper é a 6ª função —,
  `BRF:49/BRH:49`; o total ≈47 estimado virou 49 real, sem congelar).
- **Gates:** higiene (`css-tokens` + `agent-docs-contract` +
  `bench-ground-truth`) `47/47`; `lint`, `lint:chars` (`904` arquivos,
  `+1` = este plano), `knip` exit `0`; `test:check-console-noise` no log
  local `0` ruídos; `check-db-suites-ran.js --mode=jsdom
  logs/coverage-output.log` `280/280` sem skips. Sem `test:db:container`/
  Cypress (§3.3); gates só-CI não executados nesta sessão.
- **Revisão final (@oracle, Front-End-Checklist): APROVADO COM
  RESSALVAS**, sem correção de código/teste — D1–D3/A1–A5 conformes no
  arquivo completo, irmãos de `Layout` (`rangeClass` complementar ao
  `cssClass` do `Stack`: faixa numérica ≠ lookup por chave) e
  Público↔Privado (zero `Grid.Item` fora dos testes); desvio
  `textContent` exato **aceito** (mais estrito que o matcher);
  regras via MCP somente-leitura (`embedded-or-inline-css` conforme,
  baseline 2; `css-custom-properties` conforme, sem token novo;
  `content-without-css` conforme — `children` incondicional;
  `css-grid` conforme; alvos/labels/headings N/A), **sem**
  `review_code`/`audit_url`. Únicas correções obrigatórias foram
  documentais (escopo da frase de produção no `CHANGELOG` e este
  fechamento), aplicadas nesta entrega.
- **Docs atualizados nesta sessão:** este plano (§§5–6), nota datada no
  `PLANO_ACAO_GRID_REMANESCENTES.md` §7, `CHANGELOG.md` (`### Corrigido`),
  `docs/PROJECT_tests.md` (§5.4 + acréscimo datado),
  `docs/PROJECT_components.md` (cabeçalho + §3.2). Sem ADR (§§4–5).

## 7. Pendências remanescentes nomeadas (fora de escopo)

1. **Consumidores externos — NÃO DETERMINADO** (aceito pelo dono como
   risco documentado, D3): idem entrega anterior.
2. **Remoção de API — decisão do dono** (mantida por ora, D3): remover
   `Grid.Item`/`Grid.Auto`/`rowGap`/etc. exigiria decisão expressa
   futura; `justify` sem `stretch` idem (dono disse não adicionar agora).
3. **Achados antigos ainda abertos** (do §7 anterior, não nomeados
   nesta entrega): (A-1) `Grid.js` sem `PropTypes`/`displayName`;
   (A-4) gaps em `rem` literal vs `var(--space-*)`; (A-5) assimetria
   `Grid.Responsive` (só `gap`).
4. **Refatoração futura opcional:** unificar `columnsClass` (guarda D3
   de `cols*`) para `!responsive && rangeClass(columns, 'cols', 1, 12)`
   (sem o `!responsive` a unificação geraria `cols*` indevidamente em
   modo responsivo — A4) — hoje duplicação assumida entre os dois
   mecanismos (D1); os testes das duas guardas travam o comportamento
   simétrico, então é refactor seguro quando houver motivo.

> **Nota de encerramento (`02/01/2027`):** os itens **A-1** (`PropTypes` + `displayName` nos 4 componentes), **A-4** (`var(--space-*)` em [`Grid.module.css`](../components/Layout/Grid.module.css) e no irmão [`Stack.module.css`](../components/Layout/Stack.module.css)), **A-5** (`rowGap`, `columnGap`, `align` e `justify` opcionais em `Grid.Auto` e `Grid.Responsive`) e a unificação opcional de `columnsClass` no [`Grid.js`](../components/Layout/Grid.js) foram **resolvidos em `02/01/2027`** — ver [`PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md`](PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md) (`Sidebar.js` permaneceu fora de escopo).
