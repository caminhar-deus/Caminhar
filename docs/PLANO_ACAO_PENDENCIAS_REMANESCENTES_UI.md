# Plano de Ação — Pendências remanescentes do §7: limpar Admin 44px,
# rótulo do Select custom e precedência clearable × rightAddon

> **Status:** concluído e executado em 2026-12-29 (sobre `de65e450`); resolve as 3
> pendências registradas no §7 de
> [`PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`](PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md)
> (§7 linhas 195-201, §9 linhas 269-271). Confronto @explorer em §2,
> decisões @designer em §4, revisão do plano @oracle em §8 (6 ajustes
> incorporados); resultado medido em §9.

## 1. Resumo executivo

Três itens, nesta ordem de execução:

1. **§7.1 — limpar do Admin <44px:** hit-area invisível 44×44
   (`.clearSearchButton`, `.searchClearButton`, padrão `::before` de
   `de65e450`) + irmão PR-05 `.removePreviewButton`
   (`components/Admin/styles/form.module.css:188-209`).
2. **§7.2 — `<label htmlFor>` → combobox custom do `Select`:** rótulo
   por modo (designer §4.2): `span` com `aria-labelledby` no modo
   custom; `<label htmlFor>` só no nativo.
3. **§7.3 — colisão `clearable + rightAddon` no `Input`:** precedência
   incondicional de `rightAddon` (designer §4.3); `clearable` ignorado
   quando `rightAddon` está presente. Inclui, no mesmo passe, a
   correção do IDREF de `aria-describedby` do `Input` (A2/@oracle).

Sem mudança estrutural (`AGENTS.md` §0.2.5): nenhuma aba, seção, campo
de formulário, permissão, rota ou item de menu novo/removido/renomeado
e nenhum texto visível novo (o `*` de obrigatório vira decorativo com
`aria-hidden`, ver §4.2). Sem ADR e sem `ARQUITETURA_*`:
conformidade com norma já vigente (`MASTER.md` §§6/7/8/10).

## 2. Confronto relato × evidência (2026-12-29, @explorer, sobre `de65e450`)

| Item | Relato (§7 do plano anterior) | Evidência atual | Veredito |
|---|---|---|---|
| §7.1 limpar Admin | `.clearSearchButton`/`.searchClearButton` <44px | `components/Admin/styles/AdminSales.module.css:105-132` e `components/Admin/styles/crud.module.css:92-119`: ambos 28px literais, `right: var(--spacing-1_5)`, já com `:focus-visible` par canônico (não só no `crud`); `<button>` focável, `aria-label="Limpar busca"`, ícones `aria-hidden` (`AdminSales.js:702-714`, `AdminCrudBase.js:295-307`, `AdminAudit.js:107-116`); wrappers `position: relative` sem `overflow: hidden`; `searchInput` com `padding-right: 36px` | **Confirmado** (caminho `/styles/` e foco nos dois) |
| §7.2 Select | `<label htmlFor>` → `<div role="combobox">` não rotulável (`Select.js:284`) | `Select.js:284` `<label htmlFor={selectId}>`; custom (`searchable\|\|clearable`, `:55`) põe `id` em `<div role="combobox">` (`:199-220`) sem `aria-labelledby/describedby/controls`; `errorId/helperId` só no nativo (`:165`); listbox (`:260`) sem `id`; único `htmlFor` → não-rotulável do repo; zero consumidores custom em produção; `Select.test.js:248-254` codifica o `htmlFor` atual | **Confirmado** (latente em produção) |
| §7.3 Input | Colisão `clearable + rightAddon` simultâneos, zero consumidores | `Input.js:83-84,114-130`: X em `right 8..36px` sobrepõe `rightAddon` em `12..28px` (`pointer-events: none`, pinta acima; clique passa); padding não aditivo (`Input.module.css:120-138,179-189` mesma especificidade/valores); `::before` 44px do X cobre a zona do addon; `clearable`/`rightAddon` nunca juntos em produção nem em testes (só `leftAddon` em `design-system.js`) | **Confirmado** (latente estrutural) |

### Irmão PR-05 inventariado

- `form.module.css:188-209` `.removePreviewButton` (28px, foco
  canônico), consumidor real `ImageUploadField.js:173-180`
  (`aria-label="Remover imagem N"`): mesma classe de botão circular
  <44px → **entra** nesta rodada (§4.1).
- Fora da classe "botões limpar/remover": alvos Admin de 32/36/40px
  (`adminPosts`, `misc`, `tabs`, `DateTimeBRField`, células de
  arraste) — exceção do MASTER só com alvo efetivo ≥44px; **não**
  reabrir nesta rodada.
- Nenhum outro `htmlFor` → não-rotulável; nenhum outro componente com
  `rightAddon`/`clearable`. `TextArea` sem `clearable`.

## 3. Causa raiz

1. **§7.1:** botões limpar/remover do Admin desenhados como glifo
   circular de 28px dentro de campos de 40px, sem caixa de toque de
   44px (a entrega `de65e450` cobriu `Input`/`Select`/galerias
   públicas, não a família administrativa).
2. **§7.2:** o `Select` reusou o mesmo `<label htmlFor>` nos dois
   modos; no custom o `id` cai num `<div role="combobox">`, que não é
   elemento rotulável — `htmlFor` inerte e combobox sem nome acessível.
   Agrava: `aria-describedby` antigo apontava `errorId` com `error`
   sem `errorMessage` (erro só monta sob `error && errorMessage`),
   IDREF quebrado nos dois modos (idem no `Input.js:108`).
3. **§7.3:** `Input` trata `clearable` e `rightAddon` como slots
   independentes na mesma zona direita, com padding não aditivo —
   sobreposição por construção quando combinados.

## 4. Decisões (@designer, binding; ajustes @oracle A1–A6 incorporados)

### 4.1 §7.1 — hit-area 44px no Admin (3 CSS)

Bloco idêntico nos 3 arquivos, sem cor/token novo, inserido após o
`:focus-visible` existente (com uma linha em branco de separação):

```css
.<CLASSE>::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: var(--spacing-11);
  height: var(--spacing-11);
}
```

- `AdminSales.module.css` (`.clearSearchButton`): inserir após a
  linha 132; trocar `right: var(--spacing-1_5)` (linha 107) →
  `right: var(--spacing-2)`. Geometria: círculo 8–36px encosta no
  `padding-right: 36px` do input; `::before` ocupa 0–44px da borda
  direita externa do wrapper (com 6px passaria 2px da borda). Mesmo
  contrato do `.clearButton` do `Input`.
- `crud.module.css` (`.searchClearButton`): inserir após a linha 119;
  mesma troca de `right` (linha 94). Geometria: `min-height: 40px`
  (`:73`) + `padding-right: 36px` (`:74`) → `::before` ocupa 0–44px e
  projeta 2px acima/abaixo do campo, dentro do `gap` flex de 12px,
  sem tocar vizinhos (inclusive mobile, `:603-610` só muda largura).
- `form.module.css` (`.removePreviewButton`, PR-05): inserir após a
  linha 209; manter `top/right: var(--spacing-1)`. Geometria exata:
  centro a 18px do topo do botão → `::before` vai de `-4px` a `40px` e
  projeta 4px para fora do item; fica na folga de 10px de
  `.uploadPreviewList` (gap/`margin-top` 10px, `:169-174`) para
  miniaturas ≥30px, sem tocar vizinhos (só se tocaria com item <34px
  de largura). Exceção residual aceita: imagem quebrada minúscula.
- Os três botões já são `position: absolute` (containing block
  próprio): **não** adicionar `position: relative` nem `z-index`.
  Sem JSX novo: foco, `:focus-visible` existente, `aria-label` e
  clique preservados.
- **Provas CSS (contrato de fonte `fs.readFileSync`, padrão
  `Input.test.js:141-153`):** alocar em `AdminSales.test.js` (já
  importa `fs`/`path`), `AdminCrudBase.test.js` e
  `ImageUploadField.test.js`, com regex ancorados no seletor base:
  `\.<CLASSE>::before\s*\{[^}]*width:\s*var\(--spacing-11\)` e `height`
  com `/s`; `\.clearSearchButton\s*\{[^}]*right:\s*var\(--spacing-2\)`
  / idem `searchClearButton` (sem casar `:focus-visible`); no
  `removePreviewButton`, `top`/`right: var(--spacing-1)` preservados.
- **Prova de clique jsdom:** `AdminAudit.test.js:67` e
  `AdminSales.test.js:1372-1383` já clicam em `Limpar busca`;
  acrescentar em `AdminCrudBase.test.js` (hoje só digitação): render
  com `searchable`, digitar em `Buscar item...`, clicar no botão
  `Limpar busca` → input vazio, botão some e última chamada de
  `useAdminCrud` com `searchTerm === ''`.
- **Limite declarado:** jsdom prova texto da regra e handler no
  `<button>`, não a caixa do `::before` nem clique no anel invisível.
  E2E sem spec novo: reexecutar `design_responsive_a11y.cy.js`
  (`:398-400` já clica no centro em 1440px, nos 4 viewports);
  registrar a distinção em §9.

### 4.2 §7.2 — rótulo do `Select` por modo (Opção B)

- Rótulo em ternário na raiz, sob o mesmo `{label && (...)}` (nunca
  aninhar o `span` dentro de `<label htmlFor>`): no custom
  (`useCustomMode`, `Select.js:55`), `<span id={labelId}
  className={styles.label} onClick={...}>` (sem `role`/`tabIndex`:
  sem tab stop redundante; teclado continua no combobox); no nativo,
  `<label htmlFor={selectId} className={styles.label}>` intacto.
  Rejeitadas A (manter `htmlFor` inválido, clique morto) e C
  (`aria-label` duplicado, perde vínculo e o `*`).
- `labelId = ${selectId}-label`, `listboxId = ${selectId}-listbox`;
  `id={listboxId}` no `div.dropdown` `role="listbox"` (linha 260,
  montado só quando `isOpen`, linha 259).
- No `<div role="combobox">` (linha 199): manter `id`, `aria-expanded`,
  `aria-haspopup`, `aria-invalid`, `tabIndex`; acrescentar
  `aria-labelledby={label ? labelId : undefined}` (condicional:
  evita IDREF quebrado sem rótulo), `aria-describedby={describedBy}`,
  `aria-controls={isOpen ? listboxId : undefined}` (**só aberto** é
  intencional: fechado o listbox não existe no DOM).
- `describedBy` único, definido junto dos `id`s (~linha 48) e usado
  nos dois modos (substituindo a expressão da linha 165):
  `error && errorMessage ? errorId : !error && helperText ?
  helperId : undefined`.
- `const comboboxRef = useRef(null)` junto de `wrapperRef`/`inputRef`,
  ligado **no `div[role="combobox"]`** — não no `div.selectWrapper`
  (já com `wrapperRef`; perderia o `handleClickOutside`). Ref
  encaminhado do `<input>` de busca (linhas 223-227) inalterado.
  Clique no `span`: `if (!disabled) comboboxRef.current?.focus()`
  (não abre; `span` fora de `wrapperRef`, logo `mousedown` fora
  fecha dropdown aberto e o foco não reabre).
- `*` de obrigatório vira `<span className={styles.required}
  aria-hidden="true">*</span>` nos **dois** modos (nome acessível =
  texto exato do rótulo, sem `*`).
- **Sem alteração de CSS** (`Select.module.css` intocado; `span.label`
  reusa a classe, sem `cursor` extra).
- **No mesmo passe (`Input.js:108`, A2):** mesmo `describedBy`
  (`error && errorMessage ? errorId : !error && helperText ?
  helperId : undefined`) no `aria-describedby` do `Input` + teste
  `error` sem `errorMessage` (e com `helperText`) → sem atributo.
- Fora de escopo (registrar nominalmente em §9): setas/
  `aria-activedescendant` do custom, `...props` não espalhado no
  combobox, `aria-disabled`/`.select:disabled` que não estiliza o
  `div` no custom desabilitado (latente, zero consumidores).
- **Provas** (`Select.test.js`; sem `toHaveClass` de
  `Select.module.css` — a suíte não sobrescreve o `styleMock` global;
  assertar tag/ids/ARIA/nome): substituir o caso `:248-254` e cobrir:
  custom via `searchable` **e** `clearable` isolado →
  `getByRole('combobox', { name: 'Escolha' })` (sem `*`),
  `aria-labelledby="custom-select-label"`, `span` com `id` e filho
  `*` `aria-hidden`, nenhum `<label>` no custom; clique no `span`
  fechado → foco, `aria-expanded="false"`, sem `listbox`; aberto →
  `mouseDown` no `span` **antes** do `click` (ou `userEvent.click`,
  pois `handleClickOutside` escuta `mousedown` em `Select.js:90`) →
  listbox some e combobox focado; `disabled` → clique não foca nem
  abre; `aria-controls` ausente fechado / `= listbox.id` aberto;
  sem `label` → sem `aria-labelledby`; `aria-describedby` nos dois
  modos (helper → id do texto; `error+errorMessage` → id do `alert`;
  `error` sem `errorMessage` → sem atributo); ref externo com
  `searchable` aberto continua no `<input>` de busca; nativo em
  teste separado (`LABEL for`, `getByLabelText` sem `*`).

### 4.3 §7.3 — precedência `rightAddon` > `clearable` no `Input`

- `const hasClearable = clearable && !rightAddon;` em `Input.js`;
  `inputClasses` usa `hasClearable && styles.hasClearable`; o JSX
  usa `hasClearable && !disabled && currentValue`. Exclusão
  **incondicional**: com `rightAddon` presente, o botão "Limpar
  campo" nunca renderiza (com ou sem valor/disabled) e `hasClearable`
  não é aplicada (padding de `hasRightAddon` é idêntico, sem mudança
  de layout). Motivo: `rightAddon` é slot explícito do consumidor;
  `clearable` é afordância auxiliar embutida.
- JSDoc (`Input.js:11-17`): documentar a precedência nos dois
  `@param`s. `Input.module.css` **intocado** (compor os dois exigiria
  classe aditiva + deslocar o addon; sem consumidor, custo sem
  demanda — evolução futura registrada).
- **Provas** (`Input.test.js`): atenção ao `styleMock` global —
  `__mocks__/styleMock.js` só exporta `skeletonBox`/
  `productsGridLoading`; sem mock local as classes são `undefined` e
  a asserção falha/vacila. Adicionar mock local Proxy no padrão exato
  de `AdminSales.test.js:9-30` (preserva `prop in target`; mantém
  verde o caso de chaves-protótipo `Input.test.js:129-139`). Casos:
  `clearable + rightAddon="R"` com valor, sem valor e `disabled` com
  valor → sem botão limpar, addon presente, input com
  `hasRightAddon` e sem `hasClearable`; controle positivo não-vacuo
  `clearable` sozinho com valor → botão presente, `hasClearable` sem
  `hasRightAddon`. Contratos CSS Admin usam `fs.readFileSync`, sem
  override de `styleMock`.

### Canário e guardas (todos os itens)

- `Input.module.css` intocado → âncoras de
  `scripts/bench/papeis/gabarito-designer.md` e os 3 usos de
  `--color-text-tertiary` preservados; `ground-truth.js` sem
  recalibração; `MASTER.md`/`variables.css` intocados.
- `css-tokens.test.js`/allowlist intocados (nenhum token de cor novo).

## 5. Opções consideradas

- **§7.1:** caixa real 44px (rejeitada já em `de65e450`: transborda o
  campo, cobre texto); manter `right: 6px` com `::before`
  extrapolando 2px (rejeitada: paridade exata com o `Input`).
- **§7.2:** A (manter `htmlFor` inválido) e C (`aria-label`
  duplicado) rejeitadas em §4.2.
- **§7.3:** B (compor ambos com padding aditivo) rejeitada em §4.3:
  hit-area do X ainda cruzaria a zona do addon.

## 6. Critérios de teste e verificação

```bash
# Focados (§7.1, §7.2, §7.3)
npx jest tests/unit/components/UI/Input.test.js \
  tests/unit/components/UI/Select.test.js \
  tests/unit/components/Admin/AdminSales.test.js \
  tests/unit/components/Admin/AdminCrudBase.test.js \
  tests/unit/components/Admin/AdminAudit.test.js \
  tests/unit/components/Admin/ImageUploadField.test.js

# Guardas (canário, tokens, docs)
npx jest tests/unit/scripts/bench-ground-truth.test.js \
  tests/unit/tests-hygiene/css-tokens.test.js \
  tests/unit/tests-hygiene/agent-docs-contract.test.js

# E2E (mudança visual/CSS): harness isolado, 4 viewports
npm run test:e2e:isolated

# Gates finais no estado consolidado (orquestrador)
npm run lint && npm run lint:chars && npm run knip
npm run build && npm run security:check-sql \
  && npm run security:check-credentials && npm run lint:workflows
npm run test:coverage:log
npm run test:check-console-noise -- logs/coverage-output.log
node scripts/diagnostics/check-db-suites-ran.js \
  --mode=jsdom logs/coverage-output.log
```

Notas de execução dos gates:

- `test:e2e:isolated` sobe PostgreSQL efêmero via Testcontainers
  (`postgres:15`) e exige Docker ativo. Se indisponível, **não**
  reportar E2E verde nem tratar erro de container como regressão:
  registrar o motivo exato em §9 e validar no CI `E2E Isolated`
  após push (admitido por `AGENTS.md` §7.1, sem spec novo/alterado).
- `test:coverage:log` já aplica os `coverageThreshold`; sem SQL/
  migrations/MP tocados, não exige `test:db:container` nem
  `mp:preflight`. Sem `--forceExit` nos focados.

## 7. Documentos envolvidos

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md` (este) | confronto (§2), decisões (§4), revisão (§8), resultado (§9) |
| `docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md` | §7 (`:195-201`) e §9 (`:269-271`): 3 itens marcados resolvidos em 2026-12-29 com ponteiro para este plano, preservando o histórico |
| `docs/PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md` | §11 Resultado, linhas 335-338 (não §9 item 1, já resolvido): anexar atualização 2026-12-29 com link para este plano |
| `CHANGELOG.md` (`## [Não publicado]` → `### Corrigido`, `:11-13`) | entrada única no topo cobrindo os 3 CSS Admin + PR-05, rótulo por modo do `Select`, precedência do `Input` e `describedBy`; `+N` casos e `2.812 → <total>` medidos; sem Run IDs pós-CI |
| `docs/PROJECT_components.md` | `:5` nova entrada datada (cadeia `Anterior:`); §6.2 `Input.js` precedência + `wc -l` pós-fix; §6.4 `Select.js` **substituir** a frase "`htmlFor`" por `span`/`aria-labelledby` + `wc -l`; §1.10 (`:112,114,117`) hit-area nos 3 CSS, corrigir `(:114)` "`AdminSales.js`, 338 linhas" (338 é o CSS; `AdminSales.js` = 1.109) e medir `wc -l` pós-fix (cada `::before` ≈ +11 linhas) |
| `docs/PROJECT_tests.md` | acréscimo datado (formato de `:734`): sem arquivo novo (**328 `.js`** / **295 `*.test.js`**, 280 suítes), informar `2.812 → <N real>` e `+K` casos medidos, `0` skipped/ruído |
| `docs/PROJECT_cypress.md` | **sem alteração** (nenhum spec muda); reexecução/pendência E2E só em §9 e logs/CI |
| `design-system/**`, `variables.css`, `ARQUITETURA_*`, `docs/adr/**` | **sem alteração** (conformidade, não estrutural) |

## 8. Revisão do plano (2026-12-29, antes da implementação)

- **@oracle: APROVADO COM AJUSTES** — decisões do @designer
  confirmadas no código (baseline medido: 6 suítes focadas
  **136/136**, 3 guardas **47/47**; MCP só `search_rules`/`get_rule`,
  nenhum código enviado). Ajustes incorporados antes do @fixer:
  **A1** mock local Proxy de `styleMock` em `Input.test.js` (sem ele
  `hasRightAddon`/`hasClearable` são `undefined`) + controle
  positivo (§4.3); **A2** `describedBy` sem IDREF quebrado no
  `Select` e no `Input`, rótulo em ternário sem `<label>` no custom,
  `comboboxRef` no `div[role="combobox"]` (§4.2); **A3** provas do
  `Select` com `mousedown` ao fechar, `aria-controls` por estado,
  `label` ausente, `error` sem `errorMessage`, ref externo (§4.2);
  **A4** geometria exata dos `::before`, regex ancorados, clique em
  `AdminCrudBase.test.js`, limite declarado de jsdom/E2E (§4.1);
  **A5** contingência Docker/Testcontainers sem afirmar E2E não
  executado (§6); **A6** sincronia exata em
  `PROJECT_components.md:321,114`, ponteiro em §11 do plano anterior
  e contagens medidas (§7).

## 9. Resultado (medido em 2026-12-29)

- **§7.1 — limpar do Admin 44px (@designer):** `.clearSearchButton::
  before` e `.searchClearButton::before` 44×44 (`--spacing-11`) com
  `right: var(--spacing-2)` nos dois (`AdminSales.module.css`,
  `crud.module.css`) e `.removePreviewButton::before` 44×44 no irmão
  PR-05 (`form.module.css`, `top/right` preservados); foco duplo,
  `aria-label` e clique intactos, sem JSX novo. Contratos CSS por
  `fs.readFileSync` nas 3 suítes Admin + clique real de
  `Limpar busca` em `AdminCrudBase.test.js` (antes só digitação).
- **§7.2 — `Select` custom (Opção B):** `span#${selectId}-label` com
  clique focando o combobox sem abrir, `<label htmlFor>` só no
  nativo, `aria-labelledby/describedBy/controls` (só aberto) e
  `*` `aria-hidden` nos dois modos; `describedBy` único também no
  `Input.js:108` (A2). Premissa ajustada com evidência: a prova
  nativa exigia `getByLabelText('Categoria')` exato, mas o
  `textContent` do `<label>` inclui o `*` (falha inicial registrada
  pelo @fixer); substituída por `getByRole('combobox', { name })` +
  `getByLabelText(/^Categoria/)` — nome acessível sem `*` provado,
  aceito pelo @oracle.
- **§7.3 — precedência no `Input`:** `hasClearable = clearable &&
  !rightAddon` (botão e classe suprimidos incondicionalmente com
  `rightAddon`; JSDoc atualizado; `Input.module.css` intocado,
  canário verde). Mock local Proxy de `styleMock` em
  `Input.test.js` (A1) com controle positivo não-vacuo; reforço
  pós-revisão: asserções explícitas `not.toContain('constructor')`/
  `not.toContain('toString')` no caso de chave-protótipo (17/17).
- **Revisão final (@oracle): APROVADO COM RESSALVAS** — diff
  `+336/−18` restrito aos 10 arquivos do escopo (+ plano); focados
  reexecutados **6/6 suítes, 155/155 testes**, guardas **47/47**;
  nenhuma violação bloqueante de `touch-targets`/`form-labels`/
  `aria-valid-attr-value`/`button-name` etc. (única ressalva, baixa
  e de teste, endereçada pelo reforço acima).
- **Gates finais no estado consolidado (orquestrador, todos exit
  `0`):** `lint`; `lint:chars` (`898` arquivos); `knip`;
  `security:check-sql` (`285`); `security:check-credentials`
  (`120`); `lint:workflows`; `build`; `test:coverage:log` —
  **280/280 suítes / 2.831/2.831 testes** (+19 líquidos sobre
  `2.812`, sem suíte nova), `6/6` snapshots, `0` skipped, cobertura
  **`98,4% Stmts/Lines | 90,81% Branch | 97,8% Funcs`** (tabela do
  log); `test:check-console-noise` zero ruído;
  `check-db-suites-ran.js --mode=jsdom` (`280/280`, sem skips);
  `test:e2e:isolated` exit `0` — **53/53 specs** (inclui
  `design_responsive_a11y.cy.js` nos 4 viewports, que clica no
  `Limpar busca` de Vendas em 1440px; jsdom/E2E não medem clique no
  anel invisível do `::before` — limite declarado em §4.1).
- **Docs sincronizados nesta sessão:** este plano (§9),
  `PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md` (§7/§9 com ponteiro
  "resolvido em"), `PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md` (§11
  linhas 335-338), `CHANGELOG.md` (`[Não publicado]` → `Corrigido`,
  entrada no topo), `PROJECT_components.md` (`:5`, §1.10 `:112/
  :114/:117` com `wc -l` medido — corrigido o rótulo "`AdminSales.js`,
  338 linhas" (338 era o CSS), §6.2 `Input.js` 150→153, §6.4
  `Select.js` frase `htmlFor` substituída + 308→327) e
  `PROJECT_tests.md` (acréscimo datado `2.812 → 2.831`, `328 .js` /
  `295 *.test.js` / `280` suítes mantidos). Sem ADR, sem
  `ARQUITETURA_*`, sem `design-system/`, sem `variables.css`
  (conformidade, não estrutural); `PROJECT_cypress.md` sem alteração.
- **Pendências que permanecem nomeadas (fora de escopo, latentes):**
  **resolvidas em 2026-12-30** (ver
  [`PLANO_ACAO_PENDENCIAS_LATENTES_UI.md`](PLANO_ACAO_PENDENCIAS_LATENTES_UI.md)
  §9): setas/`aria-activedescendant` no combobox custom; `...props` não
  espalhado no combobox custom; `aria-disabled`/estilo de
  `disabled` do custom (`Select.module.css` intocado por decisão);
  overflow residual do hit-area do `.removePreviewButton` em imagem
  quebrada/minúscula (<~34px). **Permanece nomeada:** composição
  `clearable + rightAddon` como evolução futura se houver consumidor.
  Nenhuma bloqueia esta entrega.
