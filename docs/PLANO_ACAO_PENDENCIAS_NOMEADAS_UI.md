# Plano de Ação — Pendências nomeadas: composição `clearable + rightAddon`,
# typeahead no custom não-buscável e política de `...props` do `Input`

> **Status:** concluído e executado em 2026-12-30 (sobre `fda34d18`); resolve as 3 pendências
> nomeadas no §9 de [`PLANO_ACAO_PENDENCIAS_LATENTES_UI.md`](PLANO_ACAO_PENDENCIAS_LATENTES_UI.md)
> (linhas 491-496). Confronto em §2, decisões @designer em §4 (binding),
> revisão do plano @oracle em §8 (APROVADO COM AJUSTES A1–A12,
> incorporados). Execução sequencial: @designer → @oracle (plano) →
> @fixer → @oracle (final).

## 1. Resumo executivo

Três itens, nesta ordem de execução:

1. **(A) Composição `clearable + rightAddon` no `Input`:** os dois
   coexistem — botão limpar renderiza **com** `rightAddon` presente
   (hoje precedência incondicional do addon suprime o clear).
2. **(B) Typeahead no `Select` custom não-buscável:** teclas
   imprimíveis no combobox (fechado ou aberto sem busca) selecionam/
   ativam a opção cujo rótulo casa o buffer digitado (hoje
   documentado como não implementado no JSDoc).
3. **(C) Política de `...props` do `Input`:** spread filtrado por
   blocklist **antes** dos atributos explícitos, `aria-describedby`
   mesclado interno+consumidor — paridade com a política que o
   `Select` ganhou em 2026-12-30 (hoje o `Input` espalha por último
   e o consumidor pode sobrescrever ARIA interna).

Sem mudança estrutural (`AGENTS.md` §0.2.5): nenhuma aba, seção,
campo de formulário, permissão, rota ou item de menu
novo/removido/renomeado — são capacidades de componentes-base já
existentes. ADR e `ARQUITETURA_*`: a confirmar na revisão @oracle
(precedente dos ciclos anteriores: sem ADR, plano como registro
oficial).

## 2. Confronto relato × evidência (2026-12-30, @orchestrator, sobre `fda34d18`)

Memória consultada antes do plano (`ai-memory`): decisão
`2026-12-30-pendencias-latentes-ui.md` — o ciclo anterior resolveu
setas/`aria-activedescendant`, `...props` do `Select`, `aria-disabled`
e overflow do hit-area, e nomeou exatamente estes 3 itens como
permanecentes. Evidência histórica, validada contra o código abaixo.

| Item | Relato (§9 do plano latentes) | Evidência atual | Veredito |
|---|---|---|---|
| (A) `clearable + rightAddon` | composição como evolução futura se houver consumidor | `Input.js:12,16` JSDoc de precedência; `:71` `hasClearable = clearable && !rightAddon`; `:117-133` clear e addon nunca co-renderizam. CSS: `.rightAddon` em `right: var(--spacing-3)` (`Input.module.css:112-114`), `.clearButton` em `right: var(--spacing-2)` (`:141-143`) — remoção ingênua do gate sobrepõe os dois; `hasRightAddon` e `hasClearable` reservam o **mesmo** `padding-right` por tamanho (`:120-138` e `:179-189`), não a soma. Testes travam a precedência (`Input.test.js:183-220`). Zero consumidores de produção de `clearable` ou da combinação (uso real de `Input`: `pages/design-system.js:139-152` sem clear/addon direito; `TextField.js:33-47` sem nenhum dos dois) | **Confirmado** — evolução de capacidade (pedido do dono), sem consumidor atual |
| (B) typeahead | sem typeahead no custom não-buscável | `Select.js:53` JSDoc explícito; handler do div (`:386-484`): fechado, teclas fora da tabela A retornam sem ação nem chamada ao consumidor (`:423-424`); aberto sem busca, idem (`:482-483`). Sem buffer, sem busca por prefixo. Imprimíveis só existem no `<input>` searchable (tabela C, `:380-383`). Nenhum teste de typeahead em `Select.test.js`; tabelas de teclado atuais em `:522-704`. Zero consumidores do modo custom em produção (único `<Select>` real é o nativo de `pages/design-system.js:156-160`) | **Confirmado** (latente, zero consumidores) |
| (C) `...props` do `Input` | spread por último, sem composição — divergência registrada | `Input.js:106-116`: `{...props}` **depois** de `aria-invalid`/`aria-describedby`/`value`/`onChange`/`disabled` explícitos — consumidor pode sobrescrever `aria-invalid` (mascarar erro) e `aria-describedby` (quebrar o vínculo com erro/helper; contraste com o merge provado no `Select`, `Select.test.js:789-800`). Superfície real: `id`/`className`/`value`/`onChange`/`disabled` são desestruturados (`Input.js:31-35`, fora de `...props`); passam por `...props` hoje `type`/`name`/`placeholder`/`maxLength`/`defaultValue`/`data-*`/`aria-*`/`onFocus`/`onKeyDown` etc. — contrato vivo via `TextField.js:35-36,46` (`type`/`name` repassados). Irmão `TextArea.js:155` tem o mesmo spread-por-último (inclusive sobre o `onKeyDown` interno de `blockOnLimit`, `:151`) — auditoria de paridade (PR-05) sem assumir escopo | **Confirmado** |

Arquivos irmãos a auditar na paridade (PR-05): `TextArea.js`,
`Button.js`, `BaseCard.js`, `Badge.js` (todos espalham `...props` por
último no elemento primário) e `Select.js` (política de referência já
vigente: `BLOCKED_PROPS` + spread antes dos explícitos + merge de
`aria-describedby` + composição 1× de handlers, `Select.js:5-19,75-96`).

## 3. Causa raiz

1. **(A):** o `rightAddon` foi desenhado ocupando o único slot direito
   do campo; o `clearable` ganhou precedência inversa quando o addon
   existia, em vez de um segundo slot — geometria (âncora + padding)
   nunca foi especificada para os dois.
2. **(B):** o teclado do combobox custom foi especificado só para
   navegação (setas/Home/End/Enter/Espaço/Escape/Tab) no ciclo
   anterior; a busca por caracteres ficou exclusiva do `<input>`
   searchable, e o `div` focado trata imprimíveis como "outras
   teclas" sem ação.
3. **(C):** o `Input` manteve o padrão antigo dos componentes-base
   (spread por último); a política endurecida foi aplicada só ao
   `Select` no ciclo anterior, deixando a divergência nomeada.

## 4. Decisões (@designer, binding)

> Ancoradas em `design-system/MASTER.md` (§2 cores, §4 espaçamento,
> §5 movimento, §6 responsividade, §7 Campo, §9 anti-padrões), nos
> tokens reais de `pages/styles/variables.css`, na auditoria dos
> arquivos completos (`Input.js`/`Input.module.css`, `Select.js`/
> `Select.module.css`), dos irmãos (`TextArea.js`, `Button.js`,
> `BaseCard.js`, `Badge.js`), dos consumidores reais (`pages/design-system.js`,
> `components/Admin/fields/TextField.js` → `AdminPosts.js:311`,
> `AdminCategories.js:90`) e dos testes (`Input.test.js`, `Select.test.js`,
> `TextField.test.js`, `css-tokens.test.js`, `bench-ground-truth.test.js`).
> Valores abaixo são contrato para o @fixer — não renegociar na execução.
> Sem novos tokens em `variables.css`, sem hex avulso, sem Tailwind.
> **`design-system/MASTER.md` não será alterado nesta rodada** (sem novo
> token/componente/família visual; a composição é contrato de componente
> registrado aqui + JSDoc + CSS; preserva os âncoras do canário
> `bench-ground-truth.test.js` — `.helperText` com `--color-text-secondary`
> e exatamente 3 ocorrências de `--color-text-tertiary` em
> `Input.module.css`, regra que os novos seletores não podem adicionar).

### 4.A — Composição `clearable + rightAddon` no `Input`

**Ordem visual/DOM (binding).** Da esquerda para a direita:
texto do input → botão limpar (`clearButton`) → `rightAddon` na âncora
externa direita. O DOM permanece `<input>`, depois `<button clearButton>`
(quando visível), depois `<span.rightAddon>` (`aria-hidden="true"`,
`pointer-events: none` — continua **decorativo**, gente que precise de
controle interativo à direita não usa `rightAddon`). Sem mudança na
ordem de tabulação: o botão limpar continua focável/tabIndex 0, o addon
não é focável.

**Geometria exata com tokens (binding).**

- `rightAddon` **não muda**: `right: var(--spacing-3)` (= 12px), em todos
  os tamanhos, exatamente como hoje.
- Clear isolado **não muda**: `right: var(--spacing-2)` (= 8px),
  `width/height: var(--spacing-7)` (= 28px); padding-right do input
  `sm: --spacing-9` (36px), `md: --spacing-10` (40px), `lg: --spacing-12`
  (48px) — valores atuais preservados.
- **Quando ambos** (`clearable && rightAddon`), o botão limpar recua para
  a esquerda do addon:
  `right: calc(var(--spacing-2) + var(--spacing-7))` (= 8 + 28 = 36px =
  `--spacing-9`). O botão passa a ocupar `[36px, 64px]` medidos da borda
  direita do input.
- **`padding-right` combinado por tamanho = padding atual do clear +
  slot do addon `var(--spacing-7)` (28px)** — a soma explícita que hoje
  não existe (`hasRightAddon` e `hasClearable` reservam o mesmo valor):
  - `sm`: `calc(var(--spacing-9) + var(--spacing-7))` = 64px
  - `md`: `calc(var(--spacing-10) + var(--spacing-7))` = 68px
  - `lg`: `calc(var(--spacing-12) + var(--spacing-7))` = 76px
  Cada tamanho mantém a mesma folga atual entre o fim do texto e o
  botão limpar (sm 0px, md 4px, lg 12px) e o clear nunca sobrepõe o
  texto.
- **Regras CSS (implementação binding)** — nada de novo hash/hex/cor, para
  manter a contagem de `--color-text-tertiary` em 3:
  ```css
  .sm .hasClearable.hasRightAddon { padding-right: calc(var(--spacing-9) + var(--spacing-7)); }
  .md .hasClearable.hasRightAddon { padding-right: calc(var(--spacing-10) + var(--spacing-7)); }
  .lg .hasClearable.hasRightAddon { padding-right: calc(var(--spacing-12) + var(--spacing-7)); }
  .hasClearable.hasRightAddon ~ .clearButton { right: calc(var(--spacing-2) + var(--spacing-7)); }
  ```
  Especificidade 3 classes vence `.sm/.md/.lg .hasClearable`,
  `.sm/.md/.lg .hasRightAddon` (2 classes) e `.clearButton` (1 classe)
  independentemente da posição no arquivo; ainda assim, inserir após as
  regras de `hasClearable`/`hasRightAddon`. `flushed` continua vencido
  pelo padding dos modificadores (comportamento atual).
- **JS (binding):** `hasClearable` deixa de depender de `rightAddon`:
  `const hasClearable = Boolean(clearable)` (antes `clearable && !rightAddon`).
  O input recebe `hasClearable` e `hasRightAddon` **independentemente**
  (ambos quando em composição). A renderização do botão continua
  `hasClearable && !disabled && currentValue` (equivalente a
  `clearable && !disabled && currentValue`). O padding combinado é
  reservado sempre que `clearable && rightAddon`, mesmo sem valor/disabled
  — mesma semântica atual de `hasClearable` (slot estável, sem pulo de
  layout ao digitar).
- **Premissa/limite do `rightAddon` (binding):** entre a âncora do addon
  (`right: --spacing-3` = 12px) e a borda direita do clear em composição
  (36px) há **24px (`--spacing-6`)** de envelope. Premissa: `rightAddon`
  é um ReactNode decorativo de largura natural **≤ 24px** (ícones 16px
  deixam 8px de folga = `--spacing-2`; 20px deixam 4px = `--spacing-1`).
  Acima de 24px o conteúdo do addon encosta/sobrepõe visualmente o botão
  limpar (não é bloqueado nem recortado; o clique no clear continua
  chegando ao botão porque o addon é `pointer-events: none`). A folga
  para o anel de foco do clear (outline 2 + offset 2 = 4px à esquerda)
  também pressupõe ícone ≤ 20px; documentar como limite recomendado
  "ícones 16–20px; máximo 24px".
- **Hit-area 44px preservada:** `.clearButton` mantém `width/height:
  --spacing-7` (28px) e `::before` `width/height: --spacing-11` (44px)
  centralizado (estende 8px por lado: offsets 28–72px da borda direita
  em composição). O `::before` transparente pode encostar no addon de
  16px (termina em 28px), sem obstrução (`pointer-events: none` do addon;
  o botão vem antes no DOM, o addon pinta depois mas é transparente ao
  ponteiro). Não alterar `::before`, foco visível duplo
  (`outline: 2px solid var(--color-focus-primary)` + `box-shadow:
  var(--color-focus-ring)`) nem transições; não há nova animação
  (mudança de `right` é estática), então `prefers-reduced-motion` segue
  coberto pelo guard global e nada a acrescentar.
- **JSDoc novo do `Input` (binding):**
  - `rightAddon`: "Elemento decorativo à direita (ícone, etc;
    aria-hidden e pointer-events:none). Pode coexistir com `clearable`:
    o addon fica na âncora externa e o botão de limpar é deslocado para
    a esquerda. Largura recomendada: 16–20px; máximo 24px (acima disso
    sobrepõe visualmente o botão de limpar)."
  - `clearable`: "Permite limpar o input (mostra botão X quando há valor
    e não está disabled). Coexiste com `rightAddon`: em composição o
    botão fica imediatamente à esquerda do addon."
  - Remover as duas frases de precedência ("Precede clearable..." /
    "Ignorado quando rightAddon está presente").
- **Destino dos 3 testes de precedência (`Input.test.js:183-220`) —
  reescrever, nunca apagar sem substituto:**
  1. `clearable + rightAddon` com valor → botão limpar **renderiza** E
     addon presente; input com `hasClearable` **e** `hasRightAddon`;
     `aria-label="Limpar campo"`; **clique no clear em composição é
     obrigatório** (ajuste A11/@oracle): dispara `onClear` 1× e
     `onChange` 1× com `{target:{value:''}, currentTarget:{value:''}}`,
     addon segue no DOM. Smoke de composição também em `size="sm"` e
     `size="lg"` afirmando as duas classes no input (ajuste A5).
  2. `clearable + rightAddon` sem valor → sem botão; addon presente;
     input com `hasClearable` e `hasRightAddon` (padding combinado
     reservado).
  3. `clearable + rightAddon` disabled com valor → sem botão; addon
     presente; input com `hasClearable` e `hasRightAddon`.
  4. **Controles positivos mantidos + um novo:** manter
     `clearable` sozinho (`Input.test.js:213-220`: botão + `hasClearable`,
     sem `hasRightAddon`) e acrescentar `rightAddon` sozinho (addon +
     `hasRightAddon`, sem `hasClearable`, sem botão).
  5. **Contrato CSS (`Input.test.js:169-181`):** acrescentar asserts por
     regex para as 3 regras combinadas de `padding-right`
     (`calc(var(--spacing-9|10|12) + var(--spacing-7))`) e para
     `.hasClearable.hasRightAddon ~ .clearButton` com
     `right: calc(var(--spacing-2) + var(--spacing-7))`; manter o
     assert da contagem exata de 3 `--color-text-tertiary` e o do
     `::before` 44px/foco duplo intactos.
  - Limite declarado (mantido em §7): jsdom não mede caixa; a não
    sobreposição é provada por contrato CSS + classes, não por layout
    renderizado.

### 4.B — Typeahead no `Select` custom não-buscável

**Escopo exato (binding).**
- Aplica-se **somente** ao modo custom com `searchable === false` (que
  existe via `clearable`, pois `useCustomMode = searchable || clearable`),
  no `div[role=combobox]` focado, **fechado ou aberto**. `disabled`:
  no-op total (sem ação e sem chamada ao consumidor, como já ocorre).
  Alvo botão limpar continua ignorado pelo gate de alvo existente
  (`isInputTarget`/`isComboboxTarget`). Lista vazia: no-op.
- `searchable === true` **não muda nada**: o input de busca continua
  dono das teclas imprimíveis (tabela C, sem `preventDefault`, com
  debounce 300ms existente); o `div` fechado do modo searchable mantém
  imprimíveis como "outras teclas: sem ação" (não fazer typeahead nele).
- Modo nativo (`<select>`) não muda (typeahead nativo do navegador).
- **Fechado:** commita a seleção estilo `<select>` nativo — commit
  mínimo próprio do typeahead (ajuste A1/@oracle): limpa busca,
  `setSelectedLabel`, `setInternalValue`, `onChange({ target: { value } })`
  só se mudar, mantém dropdown fechado e foco no combobox, e **não**
  reseta buffer/timer (o passo 5 já rearmou; sem isso o prefixo
  multi-char quebra). `handleSelect` explícito (click em opção,
  Enter/Espaço) continua resetando o typeahead. Se a opção encontrada
  já é a selecionada, **não** dispara `onChange` (sem mudança de valor).
- **Aberto (sem busca):** move apenas `activeIndex` via
  `setActiveState({ signature: optionSignature, index })` (atualiza
  `aria-activedescendant`), **sem commitar, sem fechar, sem `onChange`**;
  Enter/Espaço depois commitam pela tabela B existente.

**Constantes e normalização (binding).**
- `const TYPEAHEAD_TIMEOUT_MS = 500;` no topo do módulo (janela de
  buffer; valor único, sem token JS).
- `const normalizeTypeahead = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();`
  aplicado ao rótulo (`option.label`) e à tecla — casa caixa e acentos
  pt-BR: digitar `a` casa `Água`/`Ação`; digitar `á`/`ã` normaliza para
  `a` e casa igual; `AÇÃO` casa `ação`.
- Predicado de tecla imprimível de typeahead:
  `typeof e.key === 'string' && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && normalizeTypeahead(e.key) !== ''`.
  - **Espaço (`' '`) fica fora do typeahead** (segue tabela A: toggle
    fechado / seleção aberta).
  - Modificadores (Ctrl/Meta/Alt) e não-imprimíveis (`Arrow*`, `Home`,
    `End`, `Enter`, `Escape`, `Tab`, `Shift`, `Dead`, `F2`…) não entram
    no buffer.
  - `Dead`/composição de acento em teclado físico: a tecla morta tem
    `key.length > 1` e é ignorada; a letra base seguinte entra no buffer
    e a normalização casa o rótulo acentuado (ex.: `~` + `a` busca `a`,
    casa `Ãgua`/`Água`). Comportamento de `e.key` físico por layout/SO
    **NÃO DETERMINADO** em jsdom — testes usam `fireEvent.keyDown` com a
    tecla já composta; a regra acima cobre ambos sem branch extra.

**Buffer, janela e algoritmo (binding, espelhando `searchTimeoutRef`).**
- Refs dedicados: `typeaheadBufferRef = useRef('')` e
  `typeaheadTimeoutRef = useRef(null)` (separados de `searchTimeoutRef`
  do modo searchable).
- `resetTypeahead()` (`useCallback` estável): `clearTimeout` do timer,
  timer = `null`, buffer = `''`.
- A cada tecla imprimível válida no div custom não-buscável:
  1. `char = normalizeTypeahead(e.key)`.
  2. `next = typeaheadBufferRef.current + char`.
  3. `isRepeat = next.length > 1 && [...next].every((c) => c === char)`
     (buffer composto só pela mesma letra ⇒ **modo ciclo**).
  4. `query = isRepeat ? char : next`.
  5. `typeaheadBufferRef.current = next`; limpar timer anterior e armar
     novo `setTimeout(resetTypeahead, TYPEAHEAD_TIMEOUT_MS)` (500ms desde
     a última imprimível; sem `Date.now()` — só timeout).
  6. Base de busca: fechado → índice em `filteredOptions` do
     `option.value === selectedValue` (mesmo se disabled); aberto →
     `activeIndex >= 0 ? activeIndex : índice da selecionada`; se não
     houver base → `-1` (busca começa no índice 0 via `(base + 1 + k) % n`).
  7. **Refinamento de prefixo:** se `next.length > 1 && !isRepeat` e a
     opção na base existir, não for `disabled` e seu label normalizado
     começar com `query` → mantém a base (não pula para a próxima).
  8. **Busca com wrap:** `k = 0..n-1`, `idx = (base + 1 + k) % n`;
     primeira opção com `!option.disabled` e
     `normalizeTypeahead(option.label).startsWith(query)` vence; se
     nenhuma casar → nenhuma mudança de valor/ativa (buffer permanece
     até expirar). `disabled` é sempre pulado.
  9. Aplicação:
     - fechado: achou e `option.value !== selectedValue` → commit
       mínimo do typeahead **sem** `resetTypeahead()` (ajuste A1):
       `setIsOpen(false); clearSearchTimeout(); setSearchTerm('');`
       `setSelectedLabel(option.label); setInternalValue(option.value);`
       `onChange?.({ target: { value: option.value } })` — buffer e
       timer do passo 5 permanecem vivos para refinar o prefixo;
       achou igual → nada (sem `onChange`); não achou → nada.
     - aberto: achou e `matchIdx !== activeIndex` →
       `setActiveState({ signature: optionSignature, index: matchIdx })`;
       senão nada.
  10. `e.preventDefault()` para a imprimível de typeahead no div
      não-buscável (evita busca-rápida/atalho de página; não há campo de
      texto para digitar). Em seguida `callConsumer()` **uma vez**.
- **Ciclo por tecla repetida:** `b` depois `b` dentro de 500ms gera
  buffer `bb` ⇒ `isRepeat` + `query='b'`, procurando do índice seguinte
  à base com wrap: alterna entre opções que começam com `b`, pulando
  `disabled`; com um único `B`, o wrap volta a ele (sem mudança/`onChange`
  no fechado; sem mudança de ativa no aberto). No fechado, o buffer
  **permanece** após o commit (A1): `bb` continua `isRepeat` e a busca
  parte da nova selecionada — ciclo correto sem depender de reset.
- **Ordem no handler (ajuste A3/@oracle):** no ramo do div
  não-buscável, avaliar `isTypeaheadPrintableKey` **primeiro**. Se for
  imprimível de typeahead: executar os passos 5–10 (não resetar antes;
  o passo 5 já limpa o timer anterior e rearma). Se **não** for
  imprimível de typeahead: `resetTypeahead()` **antes** de despachar
  as tabelas A/B e "outras teclas" (Enter/Espaço/Escape/Tab/setas/
  Home/End/modificadores quebram a sequência).
- **Ciclo de vida do timer/buffer (binding):** `resetTypeahead()` é
  chamado em: expiração dos 500ms; `handleSelect` **explícito**
  (click em opção, Enter/Espaço); `handleClear`; `handleToggle`;
  `openWithIndex`; `closeAndReturnFocus`; `handleClickOutside`
  (mousedown fora); tecla não-imprimível no ramo do div (ordem A3,
  acima); e no cleanup do unmount (no retorno do efeito de
  clique-fora com deps `[clearSearchTimeout, resetTypeahead]` ou
  efeito próprio `[resetTypeahead]`). **Commit de typeahead fechado
  não reseta** (A1: preserva buffer + timer rearmado no passo 5).
  Nunca tocar `searchTimeoutRef` no fluxo não-buscável.

**Interação com `onKeyDown` do consumidor (binding e correção da
nuance "outras teclas não chamam").**
- No div custom (fechado e aberto), teclas imprimíveis de typeahead agora
  são teclas **tratadas**: chamam o consumidor **1×** após a ação, com
  `event.defaultPrevented === true`. Vale igual a tabela A/B existente
  (1× por tecla, exceto alvo inválido botão limpar e `disabled`).
- As "outras teclas" não listadas continuam como hoje: **sem ação e sem
  chamada ao consumidor** (não imprimíveis fora das tabelas, `Shift`/`F*`
  e combinações imprimíveis com Ctrl/Meta/Alt, que não são typeahead nem
  tabela A/B). A frase do JSDoc deve refletir essa exceção restrita às
  teclas não listadas — "inclusive imprimíveis de typeahead no combobox
  não-buscável" — em vez de sugerir que toda imprimível chama consumidor.
- No modo searchable (input) tudo fica como está: imprimíveis chamam o
  consumidor 1× sem `preventDefault` (teste `Select.test.js:847-858`
  intacto).
- `handleKeyDown` no ramo do div: testar typeahead **antes** das tabelas
  A/B, condicionado a `!searchable && isTypeaheadKey(e)`; caso contrário
  `resetTypeahead()` e seguir tabelas atuais sem alteração.

**JSDoc novo do `Select` (binding).** Substituir as linhas 48-53 por:
- `onKeyDown` no custom chamado 1× por tecla nos alvos válidos
  (combobox/input), inclusive imprimíveis no input (sem `preventDefault`)
  e imprimíveis de typeahead no combobox não-buscável (com
  `preventDefault`), exceto alvo inválido (botão limpar), `disabled` e
  teclas não listadas nas tabelas/typeahead (essas não chamam o
  consumidor). `onClick` no custom composto após o toggle interno.
- `aria-describedby` mesclado ao interno nos dois modos (inalterado).
- Trocar "Modo custom não implementa typeahead..." por: "Modo custom com
  `searchable` mantém a busca pelo `<input>`. Modo custom não-buscável
  (`searchable=false`) implementa typeahead no combobox focado: buffer
  de 500ms, prefixo do label sem diferenciar caixa/acentos pt-BR,
  pulando `disabled`, ciclo por tecla repetida; fechado commita a seleção
  estilo `<select>` nativo (`onChange` só se mudar), aberto move apenas
  a ativa; Espaço e Ctrl/Meta/Alt não fazem typeahead; buffer/timer
  limpos ao selecionar explicitamente/limpar/abrir/fechar e no unmount
  (o commit de typeahead fechado preserva o buffer para refinar o
  prefixo dentro da janela)."

**Casos de teste mínimos (`Select.test.js`, novo `describe('typeahead
(f)', ...)`; usar `clearable` para o modo custom não-buscável):**
1. Fechado: imprimível única seleciona a primeira opção habilitada que
   casa (ex.: `'g'` → `Gama`), `onChange` 1× `{target:{value}}`, label
   atualizado em uncontrolled, `aria-expanded` continua `"false"`, foco
   no combobox.
2. Fechado: prefixo multi-char em <500ms (ajuste A2 — fixtures
   determinísticas dos dois ramos do passo 7, com contagem de
   `onChange`):
   - **Mantém base:** opções `Gato`/`Gama`/`Ganso`, valor inicial `''`:
     `'g'` commita `Gato` (`onChange` 1×); `'a'` em <500ms forma buffer
     `"ga"`, a base (`Gato`, nova selecionada) casa o prefixo ⇒ mantém
     `Gato`, **sem** novo `onChange`.
   - **Base não casa o prefixo novo:** opções `Gato`/`Gelo`/`Gama`,
     valor inicial `''`: `'g'` commita `Gato` (1×); `'e'` em <500ms
     forma `"ge"`, `Gato` não casa ⇒ busca a partir da base e commita
     `Gelo` (`onChange` 2×, valor `Gelo`).
3. Fechado: começa após a selecionada com wrap (selecionada `Beta` +
   `'a'` → primeira `A...`; se selecionada já é a única que casa → sem
   `onChange`).
4. Fechado: tecla repetida dentro da janela cicla entre opções com a
   mesma inicial (ex.: `Bola`/`Bola2`) e volta por wrap; pulando
   `disabled`.
5. Fechado: acentos/caixa (`'a'` casa `Água`/`Ação`; `'á'` ou `'A'` casa
   igual; label `AÇÃO` casa `'a'`).
6. Fechado: janela expira (fake timers, `advanceTimersByTime(500)`) →
   buffer zera; `'g'` depois busca do zero/base de novo (sem acumular
   prefixo antigo).
7. Fechado: `disabled` pulado; nenhuma opção casa → nada muda, sem
   `onChange`.
8. Aberto sem busca: imprimível move `aria-activedescendant` (ativa)
   sem fechar, sem `onChange`, dropdown aberto; Enter/Espaço depois
   commita (fluxo B existente); repetida cicla ativa com skip disabled
   e wrap.
9. Espaço e modificadores: `' '` fechado abre (tabela A) e aberto
   seleciona ativa (tabela B), sem entrar no buffer; `Ctrl+a`/`Meta+a`/
   `Alt+a` fechado não seleciona nem abre e (nuance) não chama
   consumidor.
10. Consumidor: imprimível de typeahead chama `onKeyDown` 1× com
    `defaultPrevented: true`; tecla não listada (ex.: `F1`/`Shift`) não
    chama; alvo botão limpar e `disabled` não chamam (regressão dos
    testes atuais).
11. Searchable intacto (ajuste A10): input com `'b'` não comita/ativa
    por typeahead e mantém `defaultPrevented: false` (existente
    `:847-858` continua); div fechado do searchable com `'a'` permanece
    **sem ação — não abre, não seleciona, sem `onChange`** (guard
    `!searchable &&` no ramo custom do div).
12. Ciclo de vida: selecionar explicitamente/fechar/limpar zera o
    buffer (próxima tecla inicia nova sequência a partir da nova base).
13. Única candidata `disabled` (ajuste A8): a opção que casa o prefixo
    é a única e está `disabled` ⇒ sem seleção/movimento de ativa e sem
    `onChange`, fechado e aberto.
14. Unmount com timer ativo (ajuste A8): com fake timers, disparar
    imprimível (arma o timer), `unmount()`, e
    `act(() => jest.advanceTimersByTime(600))` não lança/avisa;
    `expect(jest.getTimerCount()).toBe(0)`.

### 4.C — Política de `...props` do `Input`

**Mecanismo (espelha `Select.js:5-19,75-96`) (binding).** No topo de
`components/UI/Input.js`, `const BLOCKED_PROPS = new Set([...])`. Dentro
do componente, extrair `'aria-describedby': ariaDescribedByProp` de
`props` e montar `forwardedProps` filtrando `BLOCKED_PROPS`; renderizar:

```jsx
<input
  ref={ref}
  {...forwardedProps}
  id={inputId}
  className={inputClasses}
  aria-invalid={error}
  aria-describedby={mergedDescribedBy}
  value={normalizedValue}
  onChange={handleChange}
  disabled={disabled}
/>
```

O spread fica **antes** de todos os atributos explícitos (defesa em
profundidade; `id`/`className`/`value`/`onChange`/`disabled` já são
desestruturados e nem entram em `forwardedProps`).

**Blocklist item a item (binding, mínima e restrita ao que o componente
possui/escreve):**
| Prop | Decisão | Motivo |
|---|---|---|
| `role` | **bloquear** | O `<input>` tem papel implícito conforme `type` (`textbox`/`searchbox`/etc.); sobrescrever quebra semântica e os próprios testes (`getByRole('textbox')`). Paridade com Select. |
| `aria-invalid` | **bloquear** | Estado é propriedade exclusiva da prop `error` (`aria-invalid={error}`); consumidor não pode mascarar erro (`aria-invalid="false"` com `error`) nem declarar erro sem estado visual/`errorMessage`. Paridade com Select. |
| `children` | **bloquear** | `<input>` é elemento vazio; React lança erro com filhos. Paridade com Select. |
| `dangerouslySetInnerHTML` | **bloquear** | Idem: proibido em elemento vazio; vetor de injeção sem uso legítimo. Paridade com Select. |
| `aria-describedby` | **não bloquear — extrair e mesclar** | Merge interno+consumidor (ver abaixo), exatamente como Select. |

**Divergências deliberadas do blocklist do Select (binding, com motivo):**
- `tabIndex` **passa intacto** (não bloquear): o `Input` não define
  `tabIndex` internamente nem gerencia ordem de tab (o `disabled` nativo
  já o remove); bloquear removeria uso legítimo (ex.: `tabIndex={-1}`
  para foco programático / roving em compostos). No Select o custom seta
  `tabIndex={disabled ? -1 : 0}` e por isso bloqueia. Documentar em
  comentário no `BLOCKED_PROPS` se útil.
- `aria-labelledby` **passa intacto**: o Input não gera `aria-labelledby`
  (rotula por `<label htmlFor>`), então não há valor interno a proteger;
  permite nome acessível alternativo quando não há `label`/para compor
  com heading externo. (No Select o custom cria `labelId` e bloqueia.)
- `aria-disabled` **passa intacto**: o Input usa o atributo nativo
  `disabled`; não escreve `aria-disabled`. Consumidor que queira
  reforçar `aria-disabled` pode; a fonte de verdade visual/funcional
  continua `disabled`.
- **Demais `aria-*` passam intactos** (`aria-label`, `aria-labelledby`,
  `aria-required`, `aria-readonly`, `aria-errormessage`,
  `aria-placeholder`, `aria-autocomplete`, `aria-activedescendant`,
  `aria-haspopup` etc.) — o Input não escreve nenhum deles; bloqueá-los
  quebraria usos legítimos (ex.: `aria-label` em campo sem label visual,
  já aceito no Select nativo/testes) e não há estado interno a proteger.
- `aria-describedby` **é a única chave ARIA composta** (extração + merge).

**O que passa intacto (contrato vivo, binding):** `type`, `name`,
`placeholder`, `maxLength`, `minLength`, `pattern`, `inputMode`,
`autoComplete`, `autoCapitalize`, `spellCheck`, `readOnly`, `defaultValue`,
`step`, `form`, `data-*` (ex.: `data-testid`), todas as `aria-*` não
listadas acima, e handlers sem equivalente interno: `onFocus`, `onBlur`,
`onKeyDown`, `onKeyUp`, `onInput`, `onClick`, `onPaste`, etc.
- Contrato vivo: `TextField.js:33-47` repassa `name`, `type`,
  `placeholder` e `{...props}` do Admin; `AdminPosts.js:311-329` e
  `AdminCategories.js:90+` passam `onBlur` (que chega ao `Input` via
  `...props` do TextField e precisa continuar chegando ao `<input>`).
  `pages/design-system.js:139-152` usa `label`, `type`, `placeholder`,
  `error`, `errorMessage`, `leftAddon` — tudo preservado.
- `required` **não** é da política de `...props`: é desestruturado e é
  apenas indicador visual `*` no label (não vai para o `<input>`), paridade
  com Select; quem precisar de estado acessível usa `aria-required`
  (permitido). Comportamento atual preservado.
- **`type` passa intacto, com limite registrado (ajuste A6/@oracle):**
  tipos text-like (`text/email/password/number/tel/search`) são o
  contrato suportado (TextField restringe por PropTypes); tipos
  não-textuais (`checkbox/radio/file/hidden/range/color`) **não** são
  suportados pelo layout/ARIA deste componente — não bloquear (quebraria
  o contrato vivo), mas documentar no JSDoc. `aria-label`/`aria-labelledby`
  passam intactos (úteis sem label visível); o consumidor evita conflito
  com o `<label>` visível — responsabilidade documentada, não fiscalizada.
- **`id`/`className` fora do spread (ajuste A12/@oracle):** são
  desestruturados antes e aplicados explicitamente (como hoje); não
  precisam estar no `BLOCKED_PROPS` e **não** devem ser reintroduzidos
  via `forwardedProps` — asserts existentes de `id`/`className` seguem
  como regressão.
- `value`, `onChange`, `disabled`, `id`, `className`, `clearable`,
  `onClear`, `leftAddon`, `rightAddon`, `label`, `required`, `error`,
  `errorMessage`, `helperText`, `size`, `variant` são props explícitas do
  componente (desestruturadas; fora de `...props`).

**Handlers (binding).** O único handler interno do `Input` é `onChange`
(desestruturado e já composto: `handleChange` chama `onChange?.(e)`; o
`handleClear` dispara `onChange` sintético existente). Não há handler
interno de `onFocus`/`onBlur`/`onKeyDown`/`onClick`/`onInput`:
**repasse simples** via `forwardedProps` basta — **não** envelopar nem
compor (evita chamada dupla, mudança de ordem e custo sem necessidade).
Se um handler interno for criado no futuro, aplicar então a composição 1×
do Select.

**`aria-describedby` mesclado (binding, idêntico ao Select).**
`const mergedDescribedBy = [describedBy, ariaDescribedByProp].filter(Boolean).join(' ') || undefined;`
Ordem: **interno primeiro, consumidor depois, separados por espaço
único**; ausentes/vazios (`undefined`, `''`, `null`) filtrados por
`Boolean`; sem nenhum → `undefined` (atributo omitido).
- só interno (`helperText` sem erro, ou `error+errorMessage`):
  `<inputId>-helper` / `<inputId>-error`;
- só consumidor: valor do consumidor;
- ambos: `<id-interno> <id-consumidor>` (ex.: `inp1-helper ext`);
- `error=true` sem `errorMessage`: `describedBy` interno é `undefined`
  (helper não é renderizado) → só o consumidor (ou omitido); preserva o
  teste atual `Input.test.js:222-229` quando não há consumidor.
- `error` + `errorMessage` esconde helper (comportamento atual mantido).

**`defaultValue` + controlado (binding).** Inalterado: o `Input` sempre
renderiza `value={normalizedValue}` (`value === null ? '' : value`;
`undefined` quando não-controlado), então em uncontrolled o React usa o
`defaultValue` que chega por `forwardedProps` (teste atual
`Input.test.js:132-134` passa). Em controlado (`value` definido), `value`
explícito vence; passar `defaultValue` junto é erro do consumidor
(aviso do React), não é filtrado — paridade com Select nativo
(`Select.js:501-502`). A posição do spread não muda essa semântica
porque `value` é atributo explícito posterior e `undefined` em
uncontrolled.

**JSDoc novo do `Input` (bloco "Política de props", paridade com
Select.js:42-53):**
- Props extras vão ao `<input>` filtradas por blocklist (`role`,
  `aria-invalid`, `children`, `dangerouslySetInnerHTML`); o componente
  é dono de ARIA de erro e semântica.
- `aria-describedby` do consumidor é mesclado ao interno (erro/helper)
  na ordem interno + consumidor.
- `value`/`onChange`/`disabled`/`id`/`className` são props explícitas;
  `onChange` é composto internamente; demais handlers (`onFocus`,
  `onBlur`, `onKeyDown` etc.) são repassados sem composição.
- `tabIndex`, `aria-label`, `aria-labelledby` e demais `aria-*` passam
  intactos (o Input não os escreve).
- `type` é repassado (tipos text-like suportados; não-textuais fora de
  contrato); `aria-label`/`aria-labelledby` passam, mas o consumidor
  evita conflito com o `<label>` visível (ajuste A6).

**Casos de teste mínimos (`Input.test.js`):**
1. `aria-describedby`: só consumidor (`ext`); helper + consumidor
   (`<id>-helper ext`); erro + consumidor (`<id>-error ext`); erro sem
   `errorMessage` + helper + consumidor → só `ext`; nenhum → atributo
   ausente; **string vazia do consumidor é filtrada ⇒ atributo ausente
   quando é o único valor** (ajuste A7/@oracle).
2. Precedência interna: `error aria-invalid="false"` → continua
   `aria-invalid="true"`; sem erro com `aria-invalid="true"` → continua
   `aria-invalid="false"`; `role="button"` bloqueado (paper implícito /
   `getByRole('textbox')`); `children`/`dangerouslySetInnerHTML` não
   geram aviso/erro (bloqueados).
3. Pass-through vivo: `type="email"`, `name="campo"`, `placeholder`,
   `maxLength={20}`, `defaultValue="x"`, `data-testid="in"`,
   `aria-label="Busca"`, `tabIndex={-1}`, `onFocus`/`onBlur` chamados 1×
   ao focar/desfocar; `className` continua no wrapper e `id` no input.
4. `TextField`/consumidor: manter `TextField.test.js` verde **e**
   acrescentar asserts obrigatórios ali: `type="email"` chega ao
   `<input>` e `onBlur` passado ao `TextField` é chamado 1× ao desfocar
   o input (contrato vivo AdminPosts/AdminCategories; ajuste A6/A9).

**Irmãos — decisão de escopo (binding):**
- **`TextArea.js:155` NÃO entra nesta rodada** (nem código nem teste):
  fica **registrado como pendência nomeada** em §7/§9 (ou no plano
  sucessor), com o achado técnico completo: spread por último sobrescreve
  `aria-invalid`, `aria-describedby`, `maxLength={!blockOnLimit ?
  maxLength : undefined}` e o `onKeyDown={handleKeyDown}` interno de
  `blockOnLimit` (`TextArea.js:151`), além de aceitar `role`/`children`/
  `dangerouslySetInnerHTML`. Motivo de escopo: (i) o pedido nomeia só a
  política do `Input` e o §5 deste plano prevê somente `Input`/`Select`;
  (ii) o TextArea exige decisão própria **mais complexa**: blocklist
  própria e **composição** do `onKeyDown` interno com o do consumidor
  (o interno pode chamar `preventDefault` em `blockOnLimit`; ordem,
  `defaultPrevented` e contagem 1× precisam de spec/teste dedicados —
  não é repasse simples como no Input); (iii) incluir agora amplia a
  superfície sem consumidor/teste pedido. Recomendação: próximo plano
  nomeado "política de `...props` do `TextArea` (blocklist + composição
  de `onKeyDown`)".
- **`Button.js:93`, `BaseCard.js:80`, `Badge.js:56,60`** — auditoria
  PR-05: também espalham `...props` por último (ex.: Button permite
  sobrescrever `type`/`aria-disabled`/`aria-busy`/`onClick`? `onClick`
  é desestruturado; BaseCard permite sobrescrever `role`/`tabIndex`/
  `aria-label`/`onKeyDown`; Badge espalha em `<span>`). **Não alterar**
  nesta rodada: fora das 3 pendências nomeadas; registrar o achado como
  observação de auditoria (sem criar blocklist familiar), para eventual
  ciclo de política de props dos componentes-base. Não quebra o pedido
  (o pedido cita só o Input) e evita regressão em consumidores amplos
  de Button/Badge/BaseCard sem testes dedicados nesta rodada.

**Invariantes de pré-entrega afetados por A/B/C (para o @fixer/@oracle):**
- Nenhum novo hex/`style={{` em `Input.js`/`Select.js` (ambos estão na
  lista zero-style de `css-tokens.test.js:1087`) e nenhum novo uso de
  `--color-text-tertiary` em `Input.module.css` (contagem exata 3;
  `Input.test.js:179-180` e `bench-ground-truth.test.js`).
- Foco visível duplo do clear/select intacto; hit-area 44px do
  clearButton intacta; sem animação nova (reduced-motion coberto pelo
  guard global de `pages/styles/globals.css`).
- Nenhuma mudança de lógica de negócio: `onChange`/`onClear`/
  `handleSelect`/filtro debounce/estado controlado preservados; apenas
  capacidades de UI e composição de props.

## 5. Arquivos previstos

- `components/UI/Input.js` / `Input.module.css` — (A) e (C).
- `components/UI/Select.js` — (B) (+ JSDoc).
- `tests/unit/components/UI/Input.test.js` / `Select.test.js` —
  casos novos; testes de precedência de (A) reescritos (não
  apagados sem substituto).
- `tests/unit/components/Admin/TextField.test.js` — asserts de
  contrato vivo de (C) (`type`/`onBlur` chegam ao `<input>`).
- `tests/unit/tests-hygiene/css-tokens.test.js` — só se o CSS novo
  tocar exceção existente (a decidir).
- Docs da sessão (ajuste A9/@oracle): este plano (status/§8/§9),
  `CHANGELOG.md` (`## [Não publicado]`), `docs/PROJECT_components.md`
  e `docs/PROJECT_tests.md` (contagens/contratos de Input/Select).
- Canário (redação do ajuste A9): `Input.module.css` muda — manter
  `tests/unit/scripts/bench-ground-truth.test.js` verde na mesma
  rodada (AGENTS.md §7, alvo do canário); recalibrar `scripts/bench/`
  só se ele ficar vermelho (ADR-0008). `design-system/MASTER.md`
  **não** muda (decisão do designer em §4: sem novo token/componente).

## 6. Verificação prevista

Focados: `Input.test.js`, `Select.test.js`, `TextField.test.js`
(contrato vivo de (C)), `css-tokens.test.js`,
`bench-ground-truth.test.js` (verde; recalibrar `scripts/bench/` só
se vermelho — ajuste A9). Fechamento: `lint`, `lint:chars`,
`knip`, `security:check-sql`, `security:check-credentials`,
`lint:workflows`, `build`, suíte jsdom completa com cobertura
(`test:coverage:log` + console-noise zero + `check-db-suites-ran`),
`test:e2e:isolated`. Comandos exatos e exit statuses no §9.

## 7. Riscos e limites declarados

- jsdom não mede geometria real (sobreposição clear×addon é provada
  por contrato CSS + classes, não por caixa renderizada).
- (A) sem consumidor: a composição é provada em teste de componente;
  largura arbitrária de `rightAddon` (ReactNode livre) é premissa a
  explicitar em §4 — addon largo demais pode colidir com o slot do
  clear.
- (B) sem consumidor custom: comportamento provado só em jsdom;
  anúncio em leitor de tela da seleção por typeahead com o combobox
  fechado segue a limitação já existente do `selectedLabel`.

## 8. Revisão do plano (@oracle)

**Veredito: APROVADO COM AJUSTES (2026-12-30, @oracle sobre `fda34d18`).**
Plano bem ancorado no código; 1 defeito lógico real (A1) e ajustes de
prova/documentação (A2–A12) incorporados pelo @orchestrator às §4/§5/§6
antes da implementação:

- **A1 (B, crítico):** commit de typeahead fechado **não** chama
  `resetTypeahead()`/`handleSelect()` — commit mínimo preservando
  buffer+timer rearmados; `handleSelect` explícito
  (click/Enter/Espaço) continua resetando. Sem isso, `'g'`→`Gato`
  zerava o buffer e `'a'` não refinava para `"ga"`.
- **A2 (B):** caso de prefixo com fixtures determinísticas dos dois
  ramos (mantém base `Gato/Gama/Ganso`; base não casa `Gato/Gelo/Gama`
  com `'g'`→`'e'`), com contagem exata de `onChange`.
- **A3 (B):** ordem no handler — imprimível de typeahead não reseta
  antes (passo 5 rearma); não-imprimível reseta **antes** das tabelas.
- **A4 (B):** predicado exclui Space/`Dead`/não-string/length!=1/
  Ctrl|Meta|Alt; tecla morta física = NÃO DETERMINADO em jsdom.
- **A5 (A):** smoke de composição em `sm`/`lg` + manter rightAddon
  sozinho como controle.
- **A6 (C):** `type` passa (text-like suportado; não-textuais fora de
  contrato) e `aria-label`/`aria-labelledby` passam com aviso de
  conflito com `<label>` visível — documentados no JSDoc.
- **A7 (C):** teste obrigatório de `aria-describedby=""` filtrado
  (atributo ausente) e bloqueios sem warning.
- **A8 (B):** casos novos 13 (única candidata `disabled` ⇒ nada muda)
  e 14 (unmount com timer ativo ⇒ `getTimerCount()===0`).
- **A9 (docs):** §5/§6 com `CHANGELOG.md` + `PROJECT_components.md` +
  `PROJECT_tests.md` + este plano; redação correta do canário
  (`bench-ground-truth` verde; `MASTER.md` não muda).
- **A10 (B):** guard `!searchable &&` no ramo custom do div; caso 11
  afirma searchable-fechado sem abrir/selecionar/`onChange`.
- **A11 (A):** clique no clear **em composição** obrigatório
  (`onClear` 1×, `onChange` 1× value `''`).
- **A12 (C):** `id`/`className` permanecem desestruturados/explícitos,
  fora de `forwardedProps`.

Confirmados sem ajuste: geometria/`~`/especificidade vs `.flushed`
(A); base de busca com selecionada `disabled`/ausente e merge de
`aria-describedby` (B/C); escopo de irmãos (`TextArea` fora, com
pendência nomeada; Button/BaseCard/Badge só observação PR-05); sem
mudança estrutural ⇒ sem ADR e sem `ARQUITETURA_*`; `MASTER.md`
intocado.

## 9. Resultado (2026-12-30)

- **(A) Composição `clearable + rightAddon`:** `hasClearable =
  Boolean(clearable)` sem o gate `&& !rightAddon`; botão limpar
  coexiste com o addon (ordem texto → limpar → addon), com
  `right: calc(var(--spacing-2) + var(--spacing-7))` no clear e
  `padding-right` combinado `calc(var(--spacing-9|10|12) + var(--spacing-7))`
  por tamanho (`.hasClearable.hasRightAddon`, após as regras simples;
  `.hasClearable.hasRightAddon ~ .clearButton`). Clear isolado, addon
  isolado, `::before` 44×44, foco duplo e contagem de 3
  `--color-text-tertiary` intactos. Limite documentado no JSDoc:
  addon decorativo de 16–20px recomendado, máximo 24px.
- **(B) Typeahead:** só custom `searchable===false` no div focado
  (fechado commita estilo `<select>` nativo sem resetar buffer —
  ajuste A1, commit mínimo provado pela fixture `Gato/Gelo/Gama`;
  aberto move só `aria-activedescendant`), buffer 500ms em refs
  dedicados, normalização NFD sem diacríticos/caixa (pt-BR), prefixo
  com refinamento de base, ciclo por tecla repetida com wrap, skip de
  `disabled`, `preventDefault` + consumidor 1×; resets em
  seleção explícita/limpar/toggle/abertura/fechamento/clique-fora/
  não-imprimível/unmount; searchable e nativo intactos; JSDoc
  atualizado. Tecla morta física (ABNT2) segue **NÃO DETERMINADO**
  em jsdom (regra cobre via normalização da letra base).
- **(C) `...props` do `Input`:** bloco `BLOCKED_PROPS`
  (`role`, `aria-invalid`, `children`, `dangerouslySetInnerHTML`)
  espelhando o `Select`, spread filtrado **antes** dos explícitos,
  `aria-describedby` mesclado interno+consumidor (ordem interno
  primeiro; `''` filtrado), demais props/handlers em repasse simples
  (sem composição — não há handler interno além de `onChange`),
  `type`/`name`/`tabIndex`/`aria-*` não bloqueados com limites
  documentados no JSDoc (A6); `id`/`className` seguem desestruturados
  (A12). Contrato vivo via `TextField` provado por assert novo
  (`type="email"` + `onBlur` chegam ao `<input>`).
- **Revisões:** plano @oracle APROVADO COM AJUSTES (A1–A12, §8,
  incorporados antes de codar); final @oracle **APROVADO COM AJUSTES
  MENORES** (sem bloqueantes) — os 2 reforços de prova/higiene
  (fixture A1 direta com opção `Ameixa` no caso 2.1; `unmount`/expiração
  de timers nos casos 5/12) foram aplicados pelo @orchestrator e os
  focados revalidados verdes (143/143) antes dos gates.
- **Gates finais (exit `0` em todos):** focados `Input`/`Select`/
  `TextField`/`css-tokens`/`bench-ground-truth` **143/143**; `lint`;
  `lint:chars` (**900** arquivos); `knip`; `security:check-sql`
  (**285**); `security:check-credentials` (**120**); `lint:workflows`;
  `build`; `test:coverage:log` — **280/280 suítes / 2.876/2.876 testes**
  (+20 líquidos sobre `2.856`, sem suíte nova), `6/6` snapshots, `0`
  skipped, cobertura **`98,34% Stmts/Lines | 90,79% Branch | 97,83% Funcs`**;
  `test:check-console-noise` zero ruído em `logs/coverage-output.log`;
  `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`
  (280/280, sem skips); `test:e2e:isolated` exit `0` — **53/53 specs**
  (`design_responsive_a11y.cy.js` nos 4 viewports). Canário
  `bench-ground-truth` verde sem recalibração de `scripts/bench/`.
- **Testes:** `Select.test.js` **+14** casos (`describe('typeahead (f)')`,
  casos 1–14 da §4.B); `Input.test.js` **+5 líquidos** (3 precedências
  reescritas como composição + clique obrigatório A11, smoke sm/lg A5,
  `rightAddon` sozinho — controles positivos mantidos — e 3 de política
  de props) + contrato CSS expandido no caso existente; `TextField.test.js`
  **+1** (contrato vivo). Contagens físicas inalteradas: **328 `.js`** /
  **295 `*.test.js`** (`216` unit).
- **Docs sincronizados nesta sessão:** este plano (§9 + status),
  `PLANO_ACAO_PENDENCIAS_LATENTES_UI.md` (§9: os 3 itens marcados
  resolvidos em 2026-12-30 com ponteiro para este plano; demais itens
  nomeados preservados), `CHANGELOG.md` (`[Não publicado]` →
  `Corrigido`, entrada no topo), `PROJECT_components.md` (`:5`, §6.2
  `Input.js` 153→174 com composição/`...props`, §6.4 `Select.js`
  659→777 com typeahead), `PROJECT_tests.md` (acréscimo datado
  `2.856 → 2.876`). Sem ADR, sem `ARQUITETURA_*`, sem `design-system/`
  (conformidade com norma vigente, não estrutural — precedente dos
  ciclos anteriores, confirmado na revisão do plano); `PROJECT_cypress.md`
  sem alteração. Registro de memória: página de decisão no ai-memory
  (recall; este plano é a fonte oficial).
- **Pendências que permanecem nomeadas (fora de escopo):**
  política de `...props` do **`TextArea.js`** (spread por último
  sobrescreve `aria-invalid`/`aria-describedby`/`maxLength` e o
  `onKeyDown` interno de `blockOnLimit` — exige blocklist própria +
  composição de `onKeyDown`, spec/teste dedicados; decisão §4.C);
  observação PR-05 dos irmãos `Button.js`/`BaseCard.js`/`Badge.js`
  (também espalham por último; sem teste dedicado nesta rodada);
  `name` inerte no custom do `Select` (decisão documentada no JSDoc);
  `required` do `Select` nativo só no asterisco visual (pré-existente);
  geometria real da composição clear×addon e foco DOM end-to-end do
  typeahead em browser real (limites do jsdom declarados em §7 — a
  não-sobreposição é provada por contrato CSS + classes);
  comportamento de tecla morta/AltGr em teclado físico ABNT2
  (**NÃO DETERMINADO** em jsdom). Nenhuma bloqueia esta entrega.

> **Nota de encerramento (`02/01/2027`):** a pendência nomeada da política de `...props` em [`TextArea.js`](../components/UI/TextArea.js) (blocklist, spread antes dos atributos explícitos, `aria-describedby` sem IDREF pendente e composição de `onKeyDown` com `blockOnLimit`, além da prova em seam real com [`TextAreaField.js`](../components/Admin/fields/TextAreaField.js)) e a varredura horizontal `PR-05` nos irmãos `components/UI/` (`AppIcon` + eliminação de `rgba()`) foram **resolvidas em `02/01/2027`** — ver [`PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md`](PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md).
