# Plano de Ação — Pendências latentes do §9: teclado/`aria-activedescendant`
# do combobox custom, `...props`, `aria-disabled` e overflow do hit-area

> **Status:** concluído e executado em 2026-12-30 (sobre `08fca069`); resolve os 4 itens
> latentes nomeados no §9 de
> [`PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`](PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md)
> (linhas 368-375). Confronto @explorer em §2, decisões @designer em §4,
> revisão do plano @oracle em §8 (9 ajustes incorporados). O 5º item do §9 anterior
> (composição `clearable + rightAddon`) **não** está no pedido e permanece
> fora de escopo (precedência já vigente; sem consumidor).

## 1. Resumo executivo

Quatro itens, nesta ordem de execução:

1. **(a) Setas/`aria-activedescendant` do combobox custom:** `activeIndex`
   em `filteredOptions`, ids de opção, handler único div+input,
   `aria-activedescendant` no div **e** no input de busca,
   `aria-autocomplete="list"`, realce `.optionActive`.
2. **(b) `...props` no custom:** spread filtrado por blocklist **antes**
   dos atributos explícitos no controle primário (nativo e custom),
   composição de `onFocus`/`onBlur`/`onKeyDown`/`onClick`, merge de
   `aria-describedby`, `name` só no nativo; documentado no JSDoc.
3. **(c) `aria-disabled`/estilo do custom:** `aria-disabled` true/false
   no `div[role=combobox]`; `.disabled .select` espelhando
   `.select:disabled`; **+1 entrada** em `EXCECOES_TEXT_TERTIARY` de
   `css-tokens.test.js` (justificada em §4.3, ajuste A5/@oracle).
4. **(d) Overflow residual do `.removePreviewButton`:** CSS-only —
   `.uploadPreviewItem:has(.removePreviewButton)` com piso de
   40×40px (ajuste A6/@oracle: folga simétrica de 6px);
   contrato 44×44 + `top/right: var(--spacing-1)` preservado.

Sem mudança estrutural (`AGENTS.md` §0.2.5): nenhuma aba, seção, campo
de formulário, permissão, rota ou item de menu novo/removido/renomeado.
Sem ADR e sem `ARQUITETURA_*`: conformidade com norma já vigente
(`MASTER.md` §§2/7/8/10). `Select.module.css` é reaberto neste ciclo
(foi deixado intocado no anterior por decisão escopada aos 3 itens
daquela rodada).

## 2. Confronto relato × evidência (2026-12-29, @explorer, sobre `08fca069`)

Baseline focado: `Select.test.js` + `ImageUploadField.test.js` +
`css-tokens.test.js` + `bench-ground-truth.test.js` = **4 suítes,
94 testes verdes**.

| Item | Relato (§9 do plano anterior) | Evidência atual | Veredito |
|---|---|---|---|
| (a) setas/activedescendant | sem setas/`aria-activedescendant` no custom | `Select.js:203-228`: `onKeyDown` só Enter/Space/Escape, guard `e.target !== e.currentTarget` (`:217`); com `searchable` aberto o foco vai ao `<input>` (`:242`, `:121`) e o teclado dele nunca aciona o handler; sem ArrowDown/Up/Home/End, sem índice ativo, sem `aria-activedescendant`/`aria-autocomplete`, opções (`:267-285`) sem `id`; realce só `:hover`/`.optionSelected`. Testes: Enter/Escape (`:52-67`), foco no input (`:69-82`), guard (`:203-229`), `aria-selected` (`:239-246`), `aria-controls` (`:325-338`) — nenhum de setas | **Confirmado** (latente, zero consumidores custom) |
| (b) `...props` | não espalhado no combobox custom | `{...props}` só no `<select>` nativo (`Select.js:176`, por último, podendo sobrescrever explícitos); `div[role=combobox]`, `input.searchInput`, dropdown e opções ignoram `props` → `name`, `data-*`, `onBlur`, `aria-*` descartados. Nenhum caso em `Select.test.js` | **Confirmado** |
| (c) `aria-disabled`/estilo | `aria-disabled`/`.select:disabled` não estiliza o `div` | Sem `aria-disabled` no div (`:203-228`); `.select:disabled` (`Select.module.css:47-51`) só casa `<select>`; `.disabled .arrow` (`:127-129`) repete `var(--color-text-tertiary)` da base (`:79`) → no-op. Custom desabilitado não muda cor/fundo/cursor. Testes: não abre (`:84-89`), sem limpar (`:198-201`), label não foca (`:312-323`); nenhuma asserção de `aria-disabled`/estilo | **Confirmado** |
| (d) overflow hit-area | residual em imagem quebrada <~34px | `form.module.css:169-174` gap 10px; item (`:176-178`) sem dimensões mínimas nem `overflow`; img (`:180-186`) sem piso, sem `onError` (`ImageUploadField.js:167-171`); botão 28px `top/right --spacing-1` (`:188-203`); `::before` 44×44 (`:211-219`). Geometria: `::before` ocupa `x∈[W−40,W+4]`, `y∈[−4,40]`; vizinhos se sobrepõem quando `W<34px` ou `H<34px` (limite exato 34px nos dois eixos). Consumidor real `multiple`: `AdminProducts`, `AdminSales`. Contrato atual `ImageUploadField.test.js:345-354` | **Confirmado** (geométrico; 2 consumidores) |

Premissa de consumidores confirmada: único `<Select>` em produção é o
nativo de `pages/design-system.js:156-160`; zero consumidores do modo
custom. `ImageUploadField` `multiple` (único modo com o botão) tem 2
consumidores reais. Arquivos irmãos auditados: `Input.js` (paridade de
`...props`/`describedBy`), `utils/keyboardNavigation.js` (precedente
de navegação, não adotado — ver §5).

## 3. Causa raiz

1. **(a):** o handler de teclado vive só no `div` e só para
   Enter/Space/Escape; no modo `searchable` o foco real está no
   `<input>` filho, fora do alcance do handler, e nunca houve o
   conceito de "opção ativa" (só "selecionada") no componente.
2. **(b):** o `...props` foi desenhado para o `<select>` nativo e nunca
   ganhou destino no ramo custom; por último no nativo, ainda pode
   sobrescrever atributos que o componente precisa garantir.
3. **(c):** o estado desabilitado foi implementado como comportamento
   (`tabIndex`, guardas), não como apresentação: o estilo `:disabled`
   é pseudo-classe de elementos formulários e não alcança o `div`.
4. **(d):** o hit-area de 44px foi ancorado num item sem piso de
   tamanho; com imagem íntegra o item é grande e a projeção cabe no
   gap, mas imagem quebrada/minúscula colapsa o item abaixo de 34px.

## 4. Decisões (@designer, binding)

### 4.1 (a) Teclado e ARIA do combobox custom

- Mantém `role="combobox"` no `div` (`Select.js:207`) — não mover para
  o `<input>` (quebraria `getByRole('combobox')` e os contratos de
  `aria-controls`/`aria-labelledby`/`aria-describedby` já provados).
- Estado `activeIndex` (índice em `filteredOptions`): nunca sobre
  opção `disabled`, nunca fora da faixa; `-1` fechado ou sem
  habilitada. **Derivação/sincronização durante o render** (ajuste
  A2/@oracle — `useEffect` sozinho deixa 1 render com
  `aria-activedescendant` inválido): estado composto
  `{ signature, index }` ajustado na fase de render; a assinatura
  escalar inclui `currentValue` —
  `filteredOptions.map(o => `${o.value}:${o.disabled ? 1 : 0}`).join('\u0000') + '|' + currentValue`
  (não o array cru, para não resetar a cada render com `options`
  inline; A7a prova o lado "assinatura inalterada não reseta"):
  se `!isOpen` → `-1`; se a assinatura mudou ou o índice caiu em
  opção ausente/`disabled` → selecionada habilitada → ela; senão
  1ª habilitada; senão `-1`. O DOM nunca renderiza IDREF quebrado.
- **Fonte da "selecionada"** (ajuste A8/@oracle, bug pré-existente
  incluído no escopo porque a invariante de (a) depende dele):
  `handleSelect` atualiza um estado interno de valor selecionado
  (hoje só `selectedLabel`); a fonte é `value` controlado quando
  presente, senão o estado interno (sincronizado na seleção e no
  clear). `aria-selected` e o reset do `activeIndex` usam essa
  fonte — sem isso, no modo não controlado, reabrir após selecionar
  via teclado apontava para o valor antigo (`defaultValue`).
- Ids: `listboxId = ${selectId}-listbox` (inalterado); opção
  `id={`${selectId}-option-${index}`}` (índice em `filteredOptions`);
  cada `role="option"` ganha ainda `aria-disabled` quando `disabled`;
  `aria-selected` inalterado. `activeOptionId` = id da ativa quando
  `isOpen && activeIndex >= 0`, senão `undefined`.
- `aria-activedescendant={activeOptionId}` **no div e no input de
  busca** (o foco real migra ao input quando `searchable` aberto; o
  leitor de tela lê do elemento focado). `aria-autocomplete="list"`
  no input e no div (só quando `searchable`); `aria-controls` também
  no input quando aberto (ajuste A3/@oracle — elemento focado do
  padrão); **não** pôr `aria-expanded`/`aria-haspopup` no input
  (inválidos sem `role="combobox"`).
- Handler `handleKeyDown` ligado **somente no div** (ajuste A1/
  @oracle — no div **e** no input a bolha input→div processaria a
  tabela C 2× e chamaria o consumidor 2×), resolvendo pelo alvo:
  `e.target === inputRef.current` → tabela C;
  `e.target === e.currentTarget` → tabelas A/B; **qualquer outro
  alvo (botão limpar) retorna antes de tudo** (preserva o guard e
  `Select.test.js:203-211`). `disabled` → retorno imediato, sem
  chamar o consumidor. Nos ramos válidos, `onKeyDown?.(e)` do
  consumidor é chamado **uma única vez, ao final**.
- Fechar: `Escape` e seleção devolvem foco ao div (`comboboxRef`);
  `Tab`/`Shift+Tab` só fecham/limpam, sem `preventDefault` nem roubo
  de foco; clique fora e botão limpar não roubam foco (atual).

Tabelas de teclas:

- **A) div focado, fechado:** Enter/Space abre (atual; searchable →
  foco ao input); `ArrowDown` abre ativando selecionada habilitada
  ou 1ª habilitada; `ArrowUp` idem ou última habilitada; Home/End
  no-op (não abre, não intercepta); Escape no-op; Tab nativo; sem
  typeahead no modo não-buscável (documentado no JSDoc).
- **B) div focado, aberto sem busca:** setas movem entre habilitadas
  **sem wrap** (para nas pontas; paridade com `<select>` nativo);
  Home/End = 1ª/última habilitada; Enter/Space confirma a ativa
  (fecha/limpa/`onChange`, foco fica no div) ou **fecha** se não há
  ativa (preserva `Select.test.js:52-67`); Escape fecha/limpa.
- **C) input focado (searchable aberto):** imprimíveis (inclusive
  Espaço) são digitação normal — Espaço não interceptado (preserva
  `:213-229`); setas/Home/End movem a ativa sem wrap, foco fica no
  input; Enter confirma a ativa (fecha, foco volta ao div) ou, sem
  ativa, não seleciona nem fecha; Escape fecha e devolve foco ao
  div; lista vazia: `.noOptions` como hoje, sem activedescendant.

- Realce: `.optionActive` **entre** `.option:hover` e
  `.optionSelected` — `background-color: var(--color-bg-secondary)`
  + `outline: 2px solid var(--color-focus-primary)` +
  `outline-offset: -2px` (tokens existentes; outline inset distingue
  de hover e de `.optionSelected` `--color-primary-50`). Hover **não**
  move `activeIndex`. Classe da opção:
  `` `${styles.option} ${selected} ${active} ${disabled}` ``.
- **Provas** (`Select.test.js`, sem `toHaveClass` — a suíte não
  sobrescreve o `styleMock` global): contratos atuais verdes sem
  alteração; casos novos — ArrowDown/Up fechado abre e ativa
  (selecionada ou 1ª/última habilitada); setas pulam `disabled` e
  param nas pontas; Home/End aberto, no-op fechado;
  `aria-activedescendant` = id da ativa no div (e no input quando
  searchable), ausente fechado/vazio; ids `${selectId}-option-${i}` e
  `aria-disabled` nas opções disabled; Enter/Espaço aberto seleciona
  a ativa (`onChange` `{target:{value}}`), fecha, foco no div;
  searchable: setas/Home/End no input movem a ativa mantendo foco,
  Enter/Escape no input fecham devolvendo foco ao div; debounce:
  filtro que esconde a selecionada reseta para a 1ª habilitada,
  lista vazia sem activedescendant; Tab aberto fecha/limpa (limite
  jsdom declarado); CSS por `fs.readFileSync`:
  `.optionActive` presente, `.optionSelected` intacto.
  Ajustes A7/@oracle: (A7a) `options` inline com assinatura
  inalterada **não** reseta a ativa; (A7b) lista aberta só com
  `disabled` → `activeIndex=-1`, sem activedescendant; (A7d)
  `ArrowUp` fechado sem selecionada ou com selecionada `disabled`
  → última habilitada; (A8) no modo não controlado, selecionar via
  teclado e reabrir mantém `aria-selected` no valor novo.

### 4.2 (b) Política de `...props` (ambos os modos, documentada no JSDoc)

- **Spread antes dos explícitos** no controle primário (`<select>`
  nativo / `div[role=combobox]` custom), sobre objeto **filtrado pela
  blocklist** (nunca repassado; o componente é dono): `role`,
  `tabIndex`, `aria-expanded`, `aria-haspopup`, `aria-controls`,
  `aria-activedescendant`, `aria-autocomplete`, `aria-selected`,
  `aria-disabled`, `aria-invalid`, `aria-labelledby`, `children`,
  `dangerouslySetInnerHTML`. Props já desestruturadas
  (`options`…`onChange`/`onClear`/`value`/`defaultValue`) nunca entram
  no repasse; `id` segue para o controle e `className` para o wrapper
  raiz, como hoje, nunca pelo spread.
- **Composição de handlers** (interno → consumidor, uma vez):
  `onFocus`/`onBlur` compostos com o estado interno nos dois modos
  (no custom, ligados ao div; foco do input borbulha e dispara uma
  vez). **Ajuste A4c/@oracle:** no custom o `onBlur` **não** fecha o
  dropdown (sem `setIsOpen(false)` ligado a ele) e transições
  internas de foco (div → input ao abrir `searchable`, input → div
  ao Escape/seleção) são ignoradas para o consumidor via
  `e.currentTarget.contains(e.relatedTarget)` — sem isso, abrir o
  buscável dispararia blur+focus espúrios e, com fechamento no
  blur, fecharia ao abrir; `onKeyDown` custom chama o do consumidor
  **uma vez, ao final** dos ramos válidos (alvos combobox/input;
  botão limpar e `disabled` não chamam — A1/A7f); `onClick` custom
  compõe após o toggle interno (cliques no input de busca têm
  `stopPropagation` e não chamam o consumidor — documentado, A7f);
  demais handlers repassados como estão.
- **Filtragem sem bindings mortos** (ajuste A4a/@oracle): o objeto
  repassado é montado por `Object.entries(props).filter(...)`
  contra um `Set` da blocklist — nada de desestruturar chaves da
  blocklist só para removê-las (variáveis não usadas quebram o
  lint). Só as props de composição (`onFocus`/`onBlur`/`onKeyDown`/
  `onClick`/`aria-describedby`/`name`) são desestruturadas
  nominalmente.
- **Destinos:** `data-*` e `aria-*` não bloqueadas → controle
  primário; `title`/`style` → controle primário; `name` explícito →
  **só o `<select>` nativo** (`<select name={name}>` nominal, ajuste
  A4b — hoje ele chega via `{...props}`; no custom é descartado —
  sem hidden input; limitação documentada). `required` permanece
  só no asterisco visual (comportamento pré-existente, A4b —
  documentar no JSDoc/§9, não "corrigir" neste ciclo);
  `aria-describedby` do consumidor é
  destruturado e **mesclado** ao interno:
  `[interno(errorId|helperId|undefined), ariaDescribedByProp].filter(Boolean).join(' ') || undefined`
  nos dois modos.
- `Input.js` **intocado** neste ciclo (superfície pública ampla; a
  divergência de política fica nomeada em §9 como pendência futura).
- **Provas** (`Select.test.js`): nativo recebe `name`/`data-testid`/
  `aria-label` e `onFocus`/`onBlur` do consumidor disparam junto ao
  estado interno; custom bloqueia `role`/`tabIndex`/`aria-expanded`/
  `aria-controls`/`aria-activedescendant` passados pelo consumidor
  (valores reais do componente prevalecem); `aria-describedby`
  mesclado com helper e com erro; `name` ausente no div custom e
  presente no `<select>`; `onKeyDown` do consumidor chamado uma vez
  após o interno em ArrowDown (div e input) e **não** no Enter do
  botão limpar; `onClick` chamado após o toggle; `id`/`className`
  nos lugares atuais. Ajustes A7/@oracle: (A7c) `aria-describedby`
  só do consumidor sem interno, e interno+consumidor simultâneos
  (helper e erro); (A7e) `onFocus`/`onBlur` do consumidor no custom
  — borbulha do input uma vez e a transição div→input ao abrir não
  dispara blur/focus espúrios nem fecha o dropdown (A4c); (A7f)
  clique no `searchInput` não chama `onClick` do consumidor;
  `onKeyDown` do consumidor não chamado quando `disabled`.

### 4.3 (c) `aria-disabled` e estilo do custom

- `aria-disabled={disabled ? 'true' : 'false'}` — presença explícita
  nos dois estados — no `div[role=combobox]`; `tabIndex=-1` e guardas
  atuais preservados.
- Estilo: novo bloco **`.disabled .select`** no `Select.module.css`
  espelhando `.select:disabled` (`:47-51`):
  `background-color: var(--color-bg-secondary)`,
  `color: var(--color-text-tertiary)`, `cursor: not-allowed`.
  O wrapper já recebe `styles.disabled` nos dois modos
  (`Select.js:155`); especificidade (0,2,0) vence `cursor: pointer`
  da base. Vale para o nativo também (mesmos valores de
  `.select:disabled`, redundância inofensiva). Sem
  `.disabled .select:focus { outline: none }` (dispararia o detector
  de foco sem par canônico; elemento é `tabIndex=-1`/não focável).
  `.disabled .arrow` permanece como está (no-op conhecido, §2).
- **Allowlist (exceção consciente, ajuste A5/@oracle):**
  `detectarTextoTerciarioIndevido` de `css-tokens.test.js` só permite
  `--color-text-tertiary` em `:disabled`, `.disabled .arrow`,
  `.placeholder`, `.optionDisabled` etc. → `.disabled .select`
  falharia. Para não liberar o seletor no repo inteiro via regex
  global, a correção é **+1 entrada nominal** em
  `EXCECOES_TEXT_TERTIARY`:
  `'components/UI/Select.module.css|.disabled .select'` (mesmo
  padrão da entrada `.arrow` do mesmo arquivo). A alternativa
  `var(--color-text-secondary)` foi **rejeitada** (divergiria da
  família canônica de campos desabilitados do `MASTER §2` e do
  próprio componente: nativo tertiary × custom secondary).
- **Provas:** `searchable`/`clearable` disabled →
  `aria-disabled="true"`, habilitado → `"false"`; teclado não abre;
  contrato CSS por `fs.readFileSync` (`.disabled .select` com os 3
  valores; `.select:disabled` intacto); `css-tokens.test.js` verde
  com a entrada nova e nenhum outro seletor tertiary indevido.

### 4.4 (d) Contenção do hit-area `.removePreviewButton` (CSS-only)

- Novo bloco em `form.module.css`:
  ```css
  .uploadPreviewItem:has(.removePreviewButton) {
    min-width: var(--spacing-10);   /* 40px: hit-area não sai à esquerda */
    min-height: var(--spacing-10);  /* 40px: folga simétrica (A6) */
  }
  ```
  (`:has` tem precedente no repo: `Alert.module.css:189`,
  `Toast.module.css:16`.) Com o piso 40×40, sobram 6px no gap de
  10px **nos dois eixos** (ajuste A6/@oracle: com 36px a folga
  vertical seria só 2px, porque o `::before` sempre projeta 4px
  para cima); o sobressalto residual de 4px em topo/direita é
  absorvido pelo gap. Escopo `:has(.removePreviewButton)` = só o
  modo `multiple` (o botão só renderiza com `multiple`,
  `ImageUploadField.js:172`); modo single intocado; imagens
  normais (>40×40) inalteradas; imagem quebrada ocupa caixa mínima
  40×40 invisível (sem borda/fundo), `alt` legível.
- **Preservados:** botão 28px, `top/right: var(--spacing-1)`,
  `::before` 44×44 — contrato `ImageUploadField.test.js:345-354`
  verde sem alteração. Sem JSX novo (`ImageUploadField.js` intocado).
- **Provas:** acrescentar em `ImageUploadField.test.js` asserção
  `fs.readFileSync` do bloco `:has` com os dois pisos e sanidade de
  que os blocos base não ganharam min-dimensões. Limite declarado:
  jsdom não mede caixa/`:has`/sobreposição — prova geométrica é
  aritmética de tokens + contrato de fonte; E2E existente cobre
  toque nos 4 viewports.

### Guardas (todos os itens)

- `css-tokens.test.js`: única alteração é a linha de allowlist
  (§4.3); nenhum token novo, nenhum hex avulso.
- Canário de bench: `Select.module.css`/`form.module.css` fora do
  gabarito (`gabarito-designer.md`/`ground-truth.js` cobrem
  `Button`/`Input`/`BaseCard`/`variables.css`, intocados) → **sem
  recalibração**; `bench-ground-truth.test.js` deve ficar verde.
- `Input.js`/`Input.module.css`, `MASTER.md`, `variables.css`
  intocados → âncoras do canário e os 3 usos de
  `--color-text-tertiary` do `Input.module.css` preservados.

## 5. Opções consideradas

- **(a):** mover `role="combobox"` ao `<input>` (rejeitada: quebra
  contratos e o modo `clearable` sem input); `aria-activedescendant`
  só no div (rejeitada: foco real está no input no `searchable`);
  wrap-around nas setas (rejeitada: diverge do nativo; Home/End
  cobrem o salto); realce ativo só com tint de seleção (rejeitada:
  confundiria ativa × selecionada); reusar `utils/keyboardNavigation.js`
  (rejeitado: navegação por foco DOM entre elementos, não por índice
  com activedescendant — conceito distinto).
- **(b):** manter `{...props}` por último no nativo (rejeitada:
  sobrescreve atributos garantidos); allowlist de props permitidas
  (rejeitada: engole `data-*`/`aria-*` legítimos e cresce sem
  demanda); espalhar em dropdown/opções (rejeitada: handlers em
  elementos não focados); hidden input para `name` no custom
  (rejeitada: sem consumidor, muda DOM/estilos); alterar `Input.js`
  junto (rejeitada: superfície pública ampla — evolução futura
  nomeada).
- **(c):** seletor `[aria-disabled="true"]` (rejeitado: exige a mesma
  linha de allowlist sem reusar o `.disabled` do wrapper);
  `--color-text-secondary` (rejeitado: 4ª variante de disabled fora
  do MASTER §2); só `opacity`/`cursor` (rejeitado, idem); classe nova
  `.selectDisabled` (rejeitada: wrapper já tem o estado).
- **(d):** piso no `.uploadPreviewImg` (rejeitado: altera o box
  visível também no single); piso no item sem `:has` (rejeitado:
  espaço invisível no single); `overflow: hidden` (rejeitado:
  cortaria o `::before` e regrediria o alvo para 28px); reduzir o
  `::before` ou aumentar o gap (rejeitados: quebram o contrato de
  44px / não resolvem o eixo vertical).

## 6. Critérios de teste e verificação

```bash
# Focados ((a)(b)(c)(d))
npx jest tests/unit/components/UI/Select.test.js \
  tests/unit/components/Admin/ImageUploadField.test.js

# Guardas (tokens, canário, docs)
npx jest tests/unit/tests-hygiene/css-tokens.test.js \
  tests/unit/scripts/bench-ground-truth.test.js \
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

- `Select.js` ganha ramos novos (teclado, reset, composição de
  handlers): os casos novos de §4.1–§4.3 precisam cobrir os dois
  lados de cada ramo para não derrubar o `coverageThreshold` global
  e por arquivo (baseline atual 98,4% Stmts/Lines | 90,81% Branch |
  97,8% Funcs em 280 suítes/2.831 testes).
- **Contagens a medir na execução** (ajuste A9a/@oracle — não assumir
  as herdadas do ciclo anterior): `find tests -name '*.js' | wc -l`,
  `find tests -name '*.test.js' | wc -l` e suítes do log de cobertura;
  §9/PROJECT_tests registram os valores medidos.
- `test:e2e:isolated` sobe PostgreSQL efêmero via Testcontainers e
  exige Docker ativo. Se indisponível, **não** reportar E2E verde
  nem tratar erro de container como regressão: registrar o motivo
  exato em §9 e validar no CI `E2E Isolated` após push (admitido
  por `AGENTS.md` §7.1, sem spec novo/alterado).
- Sem `--forceExit` nos focados. Sem SQL/migrations/MP tocados → sem
  `test:db:container` nem `mp:preflight`.

## 7. Documentos envolvidos

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md` (este) | confronto (§2), decisões (§4), revisão (§8), resultado (§9) |
| `docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md` | §9: remover os 4 itens da lista de latentes (`:368-375`) e anexar resultado datado deste ciclo com ponteiro para este plano (5º item `clearable+rightAddon` permanece nomeado) |
| `CHANGELOG.md` (`## [Não publicado]` → `### Corrigido`) | entrada única no topo cobrindo (a) teclado/activedescendant, (b) política de `...props`, (c) `aria-disabled`+`.disabled .select`+allowlist, (d) piso `:has` do preview; `+N` casos e `2.831 → <total>` medidos; sem Run IDs pós-CI |
| `docs/PROJECT_components.md` | entrada datada (`:5`, cadeia `Anterior:`); §6.4 `Select.js` (teclado/ARIA, política de props, `aria-disabled`, `wc -l` pós-fix); §1.10 `form.module.css`/`ImageUploadField` (piso `:has`, `wc -l` medido) |
| `tests/unit/tests-hygiene/css-tokens.test.js` | **+1 entrada** em `EXCECOES_TEXT_TERTIARY`: `'components/UI/Select.module.css|.disabled .select'` (A5) |
| `docs/PROJECT_tests.md` | acréscimo datado (formato do anterior): sem arquivo novo (contagens `.js`/`*.test.js`/suítes **medidas na execução**, A9a), informar `2.831 → <N real>` e `+K` casos medidos, `0` skipped/ruído; registrar a entrada de allowlist em `css-tokens.test.js` |
| `docs/PROJECT_cypress.md` | **sem alteração** (nenhum spec muda); reexecução/pendência E2E só em §9 e logs/CI |
| `design-system/**`, `variables.css`, `ARQUITETURA_*`, `docs/adr/**` | **sem alteração** (conformidade, não estrutural) |

## 8. Revisão do plano (2026-12-29, antes da implementação)

- **@oracle: APROVADO COM AJUSTES** — diagnóstico §2, tabelas A/B/C,
  `role="combobox"` no div, realce `.optionActive`, `aria-disabled`
  explícito, piso `:has`, canário sem recalibração e gates §6
  confirmados no código (baseline 4 suítes/94 verdes; MCP só
  `search_rules`/`get_rule`: `aria-valid-attr-value`,
  `focus-management`, `keyboard-navigation`, `focus-styles`,
  `form-labels`, `aria-input-field-name`, `search-input`).
  Ajustes incorporados antes do @fixer: **A1** handler só no div
  (bolha input→div dobraria a tabela C e o consumidor);
  **A2** reset do `activeIndex` durante o render com `currentValue`
  na assinatura (sem janela de IDREF inválido); **A3**
  `aria-controls` também no input aberto; **A4** filtragem por
  `Object.entries`+`Set` (sem bindings mortos), `name` nominal no
  nativo, `required` só asterisco documentado, `onBlur` do custom
  sem fechar o dropdown e guarda de transição interna de foco;
  **A5** allowlist via `EXCECOES_TEXT_TERTIARY` nominal (não regex
  global); **A6** `min-height: var(--spacing-10)` (folga vertical
  6px, não 2px); **A7** casos de cobertura dos dois lados (A7a–f);
  **A8** fonte interna da selecionada sincronizada em
  selecionar/limpar (bug pré-existente do modo não controlado);
  **A9** contagens medidas na execução e `css-tokens.test.js` na
  tabela de documentos.

## 9. Resultado (medido em 2026-12-30)

- **(a) Teclado/`aria-activedescendant` (@designer):** `activeIndex`
  composto `{signature, index}` sincronizado **durante o render**
  (assinatura escalar da lista + fonte da selecionada; nenhum render
  com IDREF inválido), handler único no div resolvendo por alvo
  (input → tabela C; combobox → A/B; limpar → retorno imediato),
  setas sem wrap pulando `disabled`, Home/End só aberto, Enter/
  Espaço confirmam a ativa, Escape/seleção devolvem foco ao div,
  `aria-activedescendant` no div **e** no input de busca,
  `aria-controls` também no input aberto, `aria-autocomplete="list"`
  quando `searchable`, ids `${selectId}-option-${i}`,
  `.optionActive` (outline inset + `--color-bg-secondary`) entre
  `:hover` e `.optionSelected`. Fonte interna da selecionada
  sincronizada em selecionar/limpar no modo não controlado (A8).
- **(b) Política de `...props` (@designer):** spread filtrado por
  `Object.entries` + `Set` de blocklist **antes** dos explícitos no
  controle primário dos dois modos; `name` nominal só no `<select>`;
  `aria-describedby` mesclado interno+consumidor; composição de
  `onFocus`/`onBlur`/`onKeyDown`/`onClick` uma vez por evento nos
  alvos válidos (guarda `contains(relatedTarget)` no custom; blur do
  custom não fecha o dropdown); JSDoc fiel. `Input.js` intocado.
- **(c) `aria-disabled`/estilo (@designer):** `aria-disabled`
  true/false explícito no `div[role=combobox]`;
  `.disabled .select` espelhando `.select:disabled`
  (`--color-bg-secondary`/`--color-text-tertiary`/`not-allowed`);
  **+1 entrada nominal** em `EXCECOES_TEXT_TERTIARY` de
  `css-tokens.test.js` (A5 — sem afrouxar a regex global).
- **(d) Hit-area (@designer):** `.uploadPreviewItem:has(.removePreviewButton)`
  com `min-width/min-height: var(--spacing-10)` (40×40; folga
  simétrica de 6px no gap de 10px, A6), CSS-only; contrato
  44×44 + `top/right: var(--spacing-1)` preservado, single intocado.
- **Revisão final (@oracle): REPROVADO → corrigido → APROVADO** —
  1 bloqueante encontrado e corrigido no mesmo ciclo (nativo
  descartava `onKeyDown`/`onClick` do consumidor após a nova
  desestruturação; encaminhamento nominal + prova), ressalva de
  imprimíveis no input searchable também corrigida (consumidor 1×,
  sem `preventDefault`) e prova A7e fortalecida (relativa + contagem
  exata do guard). Focados reexecutados: **119/119** (baseline 94).
- **Gates finais no estado consolidado (orquestrador, todos exit
  `0`):** `lint`; `lint:chars` (`899` arquivos); `knip`;
  `security:check-sql` (`285`); `security:check-credentials`
  (`120`); `lint:workflows`; `build`; `test:coverage:log` —
  **280/280 suítes / 2.856/2.856 testes** (+25 líquidos sobre
  `2.831`, sem suíte nova), `6/6` snapshots, `0` skipped, cobertura
  **`98,32% Stmts/Lines | 90,78% Branch | 97,82% Funcs`** (tabela
  do log); `test:check-console-noise` zero ruído;
  `check-db-suites-ran.js --mode=jsdom` (`280/280`, sem skips);
  `test:e2e:isolated` exit `0` — **53/53 specs** (inclui
  `design_responsive_a11y.cy.js` nos 4 viewports; nenhum spec novo;
  limites de jsdom declarados em §4.1/§4.2 permanecem).
- **Docs sincronizados nesta sessão:** este plano (§9),
  `PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md` (§9: 4 itens marcados
  resolvidos em 2026-12-30 com ponteiro para este plano, 5º item
  preservado), `CHANGELOG.md` (`[Não publicado]` → `Corrigido`,
  entrada no topo), `PROJECT_components.md` (`:5`, §1.10
  `form.module.css` 367→372 com o piso `:has`, §6.4 `Select.js`
  327→659 com teclado/`...props`/`aria-disabled`),
  `PROJECT_tests.md` (acréscimo datado `2.831 → 2.856`; contagens
  medidas na execução: **328 `.js`** / **295 `*.test.js`** /
  **280 suítes**). Sem ADR, sem `ARQUITETURA_*`, sem
  `design-system/`, sem `variables.css` (conformidade, não
  estrutural); `PROJECT_cypress.md` sem alteração.
- **Pendências que permanecem nomeadas (fora de escopo):**
  composição `clearable + rightAddon` como evolução futura se
  houver consumidor (5º item do §9 anterior, não citado no pedido)
  — **resolvida em 2026-12-30** (composição com geometria por tokens
  e limite de 24px do addon; ver
  [`PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md`](PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md));
  typeahead no custom não-buscável — **resolvido em 2026-12-30**
  (buffer 500ms, prefixo pt-BR normalizado, fechado commita/aberto
  move a ativa; mesmo plano); política de `...props` do
  `Input.js` (spread por último, sem composição — divergência
  registrada, evolução futura) — **resolvida em 2026-12-30**
  (blocklist + spread antes dos explícitos + `aria-describedby`
  mesclado; mesmo plano); `name` inerte no custom (decisão
  documentada no JSDoc); `required` do `Select` nativo só no
  asterisco visual (pré-existente); prova A7e sem simulação
  end-to-end de foco DOM em browser real (limite do jsdom — guard
  coberto por prova relativa + contagem exata manual); nuance menor
  de precisão do JSDoc (`onKeyDown` do consumidor não é chamado nas
  teclas não navegacionais sobre o `div` aberto/fechado — comportamento
  seguro, sem consumidor afetado; as imprimíveis de typeahead passaram
  a ser teclas tratadas que chamam o consumidor 1× em 2026-12-30, ver
  plano nomeado acima). Nenhuma bloqueia esta entrega.
