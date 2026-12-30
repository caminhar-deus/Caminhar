# Plano de Ação — Pendências §9 de `icons.js`: SVGs decorativos, lookups e alvo de 44px do Toast

> **Status:** concluído e executado em 2026-12-28 (entrega de **produção**; resolve os itens 1–3 do §9 de
> [`PLANO_ACAO_CORRECAO_ICONS.md`](PLANO_ACAO_CORRECAO_ICONS.md), preservando os itens 4–6 como
> registro). Revisão do plano em §10; resultado medido em §11.

## 1. Resumo executivo

As três pendências registradas como fora de escopo no §9 do plano anterior são corrigidas
nesta entrega, por decisão do dono:

1. **SVGs decorativos sem o par completo (14 sítios):** adicionar `aria-hidden="true"` +
   `focusable="false"` aos `<svg>` decorativos de `Input`, `Select`, `TextArea`, `Modal`,
   `ImageLightbox`, `Sidebar` (Layout) e `ProductCard`, conforme `MASTER.md:183-184`.
2. **Lookups dinâmicos sem crash (dano real provado):** guards `Object.hasOwn` nos mapas
   nomeados (`exitMap`, `positionMap`, mapas de largura do `Sidebar`) + allowlist em
   `VARIANT_CONFIG` + helper compartilhado novo `utils/cssClass.js` para as indexações
   dinâmicas de `styles[x]` (guarda pelo **valor**, nunca `Object.hasOwn(styles, …)`).
3. **Alvo de toque do fechar do Toast:** de `24×24px` para `44×44px` (`--spacing-11`),
   botão em posicionamento absoluto + `padding-right` reservado via `:has()`, com
   `:focus-visible` no par exato do `MASTER.md` §7.

## 2. Confronto relato × evidência (2026-12-28, @explorer)

| Relato (§9 do plano anterior) | Evidência no código atual (`85596896`) | Veredito |
|---|---|---|
| §9.1: 14 SVGs sem o par completo nos 7 arquivos, linhas listadas | Inventário fechado em `components/`: 25 `<svg>`, 11 conformes, **os mesmos 14** nas mesmas linhas; todos decorativos (botão pai com `aria-label` ou texto irmão) | **Confirmado** |
| §9.2: lookups "sem crash demonstrável; resultado é `undefined`/classe estranha filtrada" | **Sem crash, mas o dano é real e "filtrada" é falso:** `filter(Boolean)` não filtra função/objeto truthy, e `join(' ')` stringifica — `Badge` com `position="constructor"` gera `"badge function Object() { [native code] }"`; `exitMap['constructor']` contorna o fallback `'exiting'` (animação de saída perdida); `VARIANT_CONFIG['constructor']` → `"stateMessage undefined"` **sem ícone**. Prova empírica Node executada | **Parcial / refutado no detalhe** — corrigir junto com a reescrita do §9.2 no plano anterior |
| §9.2: `styles[x]` em Alert/Toast/Badge/Spinner/Button/Input/BaseCard/Sidebar | **22 sítios / 23 indexações** em `components/UI/` (faltavam `Select`, `Modal`, `TextArea`) + `Layout/Sidebar.js:115,124` e mapas de largura `:109-111`, `Layout/Stack.js:35` (derivado local, não vulnerável), `Layout/Container.js:29` (omitido antes). CSS Modules de produção e `__mocks__/styleMock.js` são objetos comuns — `styles['constructor']` é função truthy nos dois | **Confirmado e ampliado** |
| §9.3: fechar do Toast `24×24px` (`Toast.module.css:98-104`), abaixo dos 44px do MASTER | `width/height: var(--spacing-6)` = 24px, sem `:focus-visible`; `.toast` flex com `overflow:hidden`, botão é flex item com margens negativas de −4px; token `--spacing-11` (44px) existe | **Confirmado** |
| (descoberta) botões limpar irmãos <44px | `Input` limpar 28px (com `:focus-visible`); `Select` limpar ~22px **sem** `:focus-visible` — abaixo até do mínimo WCAG 2.2 SC 2.5.8 (24px) | Lacuna irmã PR-05 → fora (ver §4) |

Nenhum teste/snapshot cristaliza os defeitos (único snapshot de UI guarda nomes de export);
`StateMessages.js` é o único componente de `components/UI/` sem suíte dedicada.

## 3. Causa raiz

- Os SVGs inline nasceram antes/depois do contrato de `AppIcon` sem herdar o par
  `aria-hidden`+`focusable` do `MASTER.md`, e os mapas/`styles` são indexados por props de
  string livre: chave herdada de `Object.prototype` devolve função/objeto truthy que escapa
  de `||`/`filter(Boolean)` e vira classe-lixo (ou perda silenciosa do fallback pretendido).
- O fechar do Toast foi desenhado como glifo de 24px em fluxo flex com margem negativa — a
  caixa computada é o alvo, então "estender a área clicável" sem crescer a caixa não cumpre
  a mira de toque do `MASTER.md:115` (≥44×44px).

## 4. Decisões de escopo (@designer, binding)

**Dentro — SVGs (14):** par completo `aria-hidden="true" focusable="false"` ao final da tag
em todos (nos que já têm `aria-hidden`, só acrescentar `focusable="false"`; nos dois de
`Select` dentro de `<span aria-hidden="true">`, par no `<svg>` e span intacto — redundância
válida, pois `aria-hidden` do pai não governa a focabilidade do SVG). Sítios:
`Input.js:119,132`; `Select.js:189,247,253,291`; `TextArea.js:159`; `Modal.js:174`;
`ImageLightbox.js:130,140`; `Layout/Sidebar.js:167,198`; `Features/Products/ProductCard.js:138,155`.
Zero mudança visual (nenhum seletor CSS por atributo).

**Dentro — lookups nos mapas nomeados (`Object.hasOwn` no mapa, nunca em `styles`):**

| Sítio | Forma exigida |
|---|---|
| `Toast.js:95` `exitMap` | `Object.hasOwn(exitMap, pos) ? exitMap[pos] : 'exiting'` |
| `Badge.js:38` `positionMap` | `Object.hasOwn(positionMap, position) ? positionMap[position] : null` (preserva o ramo `position ? … : null` atual) |
| `Layout/Sidebar.js:109-111` largura | `const widthKey = Object.hasOwn(sidebarWidthMap, width) ? width : 'md';` e `(collapsed ? collapsedWidthMap : sidebarWidthMap)[widthKey]`; `widthKey` também em `styles[width]` (`:124`, via helper). `pointsLeft` (`:151`) depende de `position`/`collapsed`, **não** de `widthKey` — não tocar; `styles[position]` (`:115`) passa pelo helper com a chave crua (`cssClass(styles, position)`), sem necessidade de `positionKey` |
| `UI/StateMessages.js:27` | **Allowlist:** `const config = variant === 'empty' ? VARIANT_CONFIG.empty : VARIANT_CONFIG.error;` (equivale ao fallback atual p/ qualquer desconhecido; ambos os braços alcançáveis por `EmptyMessage`/`ErrorMessage`; chave-protótipo é inalcançável pela API pública — defesa em profundidade, sem export novo) |

**Dentro — `styles[x]` via helper novo `utils/cssClass.js`:**

```js
export function cssClass(styles, key) {
  const value = styles?.[key];
  return typeof value === 'string' ? value : '';
}
```

Semântica: em produção (valores string) preserva classes válidas e descarta protótipo
(função/objeto → `''`); no mock de teste (`styleMock` com 2 chaves) e no proxy de
`AdminSales.test.js` (`String(prop)`) preserva o que hoje funciona — por isso **proibido**
`Object.hasOwn(styles, key)`. Retorna `''` (encaixa em `filter(Boolean)` e em template
strings sem imprimir `"undefined"`). Substituir **todas** as indexações dinâmicas não
prefixadas — 26 em 13 arquivos: `BaseCard:52,57`; `Button:72,73`; `TextArea:50`;
`Input:70,79`; `Badge:42,43,98`; `Alert:74,75`; `Toast:100,101,102,153`; `Modal:142`;
`Select:148`; `Spinner:25,26,27`; `Layout/Container:29`; `Layout/Sidebar:115,124`;
`Layout/Stack:35` (derivado local; uniformidade). Import **uniforme `@/utils/cssClass` nos
13 arquivos tocados** (não existe hoje padrão `@/utils/*` em `components/UI`/`Layout`;
adota-se o alias `@/` já usado no projeto para um único pattern de diff — ajuste do @oracle).
**Não tocar** chaves com prefixo literal (`BaseCard:135`, `Container:24`, `Stack:36-38,97`,
`Grid:*` — imunes por construção) nem `pages/`.

**Dentro — CSS do Toast (decisão b do @designer; substituir `.closeButton`/`:hover` atuais
preservando explicitamente as declarações vigentes não contraditas — `padding: 0; border:
none; background: transparent; color: var(--color-text-secondary); cursor: pointer;
display: flex; align-items: center; justify-content: center;` — e **removendo** as margens
negativas `margin-top/margin-right: calc(-1 * var(--spacing-1))` do bloco atual; `:hover`
mantém `background-color`/`color` atuais):** `.toast:has(.closeButton)` com
`padding-right: calc(var(--spacing-11) + var(--spacing-3))` (56px); `.closeButton` absoluto
`top/right: var(--spacing-2)`, `44×44` via `--spacing-11`, flex centrado, `border-radius:
var(--border-radius-md)`, `transition: var(--transition-all)`; `:hover` e `:focus-visible`
(`outline: 2px solid var(--color-focus-primary); outline-offset: 2px; box-shadow:
var(--color-focus-ring)` — par exato do `MASTER.md` §7 e de `Alert.module.css`). Sem mudança
de JSX. Geometria completa no parecer do @designer (lane 2): absoluto+`:has()` vence flex
com margem −14px (recortaria o anel de foco no raio de 12px com `overflow:hidden`) e vence
pseudo-elemento (caixa computada seguiria 24px).

**Fora — pendências registradas (reescrever/atualizar no §9 do plano anterior):**

> Nota de auditoria PR-05 (ajuste do @oracle): `Input.module.css` e `Select.module.css` são
> **irmãos de arquivos tocados** nesta entrega e foram **auditados** — não corrigidos pelos
> motivos abaixo (canário de bench no Input; escopo/teclado no Select). A auditoria está
> cumprida; a correção é a pendência registrada.

- Botões limpar inline <44px (`Input.module.css` 28px; `Select.module.css` ~22px sem
  `:focus-visible`) + `tabIndex={-1}` de `Input.js:117`/`Select.js:245`: entrega própria
  "campos: limpar" (hit-area em campo de 32/40/48px + teclado); `Input.module.css` é canário
  de bench (recalibração desproporcional aqui). Prioridade alta p/ o `Select` (<24px).
- Chaves prefixadas imunes: nenhuma ação, por construção.

**Não-ação justificada:** `design-system/**` e `variables.css` intocados (norma já correta;
ambos são alvos de canário); sem ADR/`ARQUITETURA_*` (sem mudança estrutural §0.2.5 — o alvo
de 44px passa a **cumprir** a norma já escrita, não a cria); `scripts/bench/**` intocado
(nenhum alvo do canário é tocado — `Toast.module.css` fora da lista; conferir
`bench-ground-truth.test.js` verde sem recalibração).

## 5. Opções consideradas

- **A — helper `cssClass` + guards nos mapas + CSS absoluto do Toast (adotada):** fecha a
  classe inteira com um único ponto de manutenção/teste; custo é 1 arquivo novo + suíte.
- **B — allowlist inline por componente nos 26 sítios (rejeitada):** duplica as chaves
  válidas em JS (drift contra o CSS) e multiplica branches de cobertura.
- **C — `Object.hasOwn(styles, key)` (rejeitada, armadilha):** correta em produção, quebra
  silenciosamente os testes (mock com 2 chaves; classes legítimas virariam `undefined`).
- **D — só os `styles[x]` prioritários do Toast/Alert (rejeitada):** o mesmo defeito em 13
  arquivos geraria drift — reincidência PR-05.
- **E — Toast 44px em fluxo flex com margem negativa −14px (rejeitada):** recorta o anel de
  foco duplo no canto (raio 12px + `overflow:hidden`) ou come ~16px de conteúdo útil.
- **F — pseudo-elemento estendendo a hit-area (rejeitada):** caixa computada continua 24px;
  falha em auditoria de target size e o foco continua 24px.

## 6. Critérios de teste

1. **Nova suíte `tests/unit/utils/cssClass.test.js`** (determinística, independente do
   `styleMock` global): ramo string válida (preserva), chave ausente/`undefined` → `''`,
   chave-protótipo (`constructor`/`toString`/`__proto__`) em objeto comum → `''`,
   `styles` nulo/`undefined` → `''` (sem lançar), **proxy estilo AdminSales**
   (`get: (_t, prop) => String(prop)`) → string preservada (prova do não-`hasOwn`), e
   `{ toString: 'x' }` com chave `'toString'` → `'x'` (leitura por valor, não por herança).
2. **Nova suíte `tests/unit/components/UI/StateMessages.test.js`:** `ErrorMessage` (mensagem +
   SVG com o par), `EmptyMessage` (mensagem, sem ícone), `LoadingMessage` (texto default +
   `Spinner`/status) — exercita os dois braços da allowlist de §4.
3. **SVGs (7 suítes, par completo assertado nos 14 sítios — inclusive onde só faltava
   `focusable`):** `Input.test.js` (limpar `:119` ambos + erro `:132` par),
   `Select.test.js` (**quatro sítios nomeados**: seta nativa `:189`, limpar `:247`, seta
   custom `:253`, erro `:291` — os dois dentro de span `aria-hidden` assertam o par no próprio
   `<svg>`), `TextArea.test.js` (erro `:159`), `Modal.test.js` (fechar `:174`),
   `ImageLightbox.test.js` (nav `:130,:140`), `Sidebar.test.js` (toggle `:167`, colapsar
   `:198`), `ProductCard.test.js` (compra `:138`, link `:155`; nav `:85,:90` já assertado),
   seguindo o padrão de `ProductCard.test.js:79-84`.
4. **Lookups/className limpo (determinístico sob o `styleMock` atual):** `Toast`
   (`status`/`position`/`constructor`/`__proto__` → className sem `"function"`/`"[object"`/
   `"undefined"` literal e sem lançar; posição inválida **e** protótipo resolvem a chave de
   saída `'exiting'` — validar com mock local do CSS do Toast expondo as chaves de saída,
   pois o `styleMock` global não as expõe), `Alert` (status/variant-protótipo), `Badge`
   (position-protótipo), `Sidebar` (width/position-protótipo → `--main-margin` numérico
   válido, classe limpa) e, onde houver variant/size, `Input`/`Select`/`TextArea`/`Modal`/
   `Spinner`/`Button`/`BaseCard`/`Stack`/`Container` (classe-lixo ausente; **escopo do helper
   puro já provado na suíte do item 1**, sem depender de chave exposta pelo mock global).
5. **Toast 44px (contrato de CSS em teste, precedente `Card.test.js:32`):** ler
   `Toast.module.css` e assertar `--spacing-11` no `.closeButton`, `.toast:has(.closeButton)`
   e `:focus-visible` com o par de foco. Layout real (anel não recortado, sem sobreposição)
   valida-se no E2E §7, não em jsdom.
6. Nenhum snapshot de markup existe nos arquivos tocados (só o de nomes de export) — divergência
   de snapshot = parar e investigar.

## 7. Execução e verificação

```bash
# 1) Focados das suítes tocadas/novas (pelo @fixer)
npx jest tests/unit/utils/cssClass.test.js tests/unit/components/UI/StateMessages.test.js \
  tests/unit/components/UI/Input.test.js tests/unit/components/UI/Select.test.js \
  tests/unit/components/UI/TextArea.test.js tests/unit/components/UI/Modal.test.js \
  tests/unit/components/UI/ImageLightbox.test.js tests/unit/components/UI/Badge.test.js \
  tests/unit/components/UI/Alert.test.js tests/unit/components/UI/Toast.test.js \
  tests/unit/components/UI/Spinner.test.js tests/unit/components/UI/Button.test.js \
  tests/unit/components/UI/Card.test.js tests/unit/components/Layout/Sidebar.test.js \
  tests/unit/components/Features/Products/ProductCard.test.js \
  tests/unit/components/Layout/Stack.test.js tests/unit/components/Layout/Container.test.js

# 2) Guardas textuais/estruturais (canário sem recalibração; tokens; contrato de docs)
npx jest tests/unit/scripts/bench-ground-truth.test.js tests/unit/tests-hygiene/css-tokens.test.js \
  tests/unit/tests-hygiene/jest-config.test.js tests/unit/tests-hygiene/agent-docs-contract.test.js

# 3) Gates finais (orquestrador, estado consolidado)
npm run lint && npm run lint:chars && npm run knip
npm run build && npm run security:check-sql && npm run security:check-credentials && npm run lint:workflows
npm run test:coverage:log
npm run test:check-console-noise -- logs/coverage-output.log   # equivalente local; ver §11 da sessão anterior
node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log

# 4) Visual/responsivo do Toast (AGENTS.md §7.2) — tentar; se o ambiente não tiver browser, registrar pendência
npm run test:e2e:isolated   # design_responsive_a11y.cy.js nos 4 viewports + checagem dirigida do Toast em 375/1440
```

## 8. Documentos envolvidos (atualizados nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md` (este) | confronto, decisões, critérios, revisão (§10) e resultado (§11) |
| `docs/PLANO_ACAO_CORRECAO_ICONS.md` | §9 itens 1–3 marcados **resolvidos** com ponteiro para este plano, **corrigindo** a afirmação falsa de que `filter(Boolean)` filtrava classe estranha; §11 "pendências que permanecem" atualizado; itens 4–6 do §9 preservados como histórico |
| `CHANGELOG.md` (`## [Não publicado]` → `### Corrigido`) | nova entrada no topo de `Corrigido`: par nos 14 SVGs, guards/`utils/cssClass.js` nos lookups, alvo 44px + `:focus-visible` do Toast; sem Run IDs pós-CI |
| `docs/PROJECT_components.md` | cabeçalho com acréscimo datado; entradas tocadas (§2.5 ProductCard, §3.1 Container, §3.3 Stack, §3.4 Sidebar, §6.1–6.11, §6.14 CSS UI, **nova §6.15 `ImageLightbox.js`** — o componente não tinha entrada; sua CSS ganha linha no §6.14): guards/`cssClass`, SVGs com o par, geometria 44px/`:has` do Toast; **reconciliar `wc -l`** de todos os arquivos tocados (há contagens já stale: Input, Select, TextArea, Modal, Badge, Button, Container, Sidebar, Toast, Alert) |
| `docs/PROJECT_tests.md` | §5.7: descrições das suítes ampliadas + linha da nova `StateMessages.test.js`; **nova subseção mínima de utilitários** (`tests/unit/utils/`, perto de §5.13 onde o documento já menciona o diretório) com a linha de `cssClass.test.js` — não deixar destino genérico "§5.x"; acréscimo datado reconciliando contagens físicas `326 → 328` `.js` / `293 → 295` `*.test.js` (`214 → 216` unit), suítes `278 → 280` e total de testes medido; snapshots históricos preservados |
| `docs/PROJECT_utils.md` | entrada de `utils/cssClass.js` (tabela/seção) + nota datada; contagem `8 → 9` (conferir a forma vigente no documento) |
| `design-system/**`, `pages/styles/variables.css`, `docs/ARQUITETURA_*.md`, `docs/adr/**`, `scripts/bench/**`, `AGENTS.md` | **sem alteração** — norma já correta, sem mudança estrutural, nenhum alvo de canário tocado (§4) |

## 9. Riscos e pendências registradas (fora de escopo)

1. **Botões limpar inline <44px — RESOLVIDO em 2026-12-29:** hit-area `::before` 44×44 nos
   `clearButton` de `Input`/`Select` e das galerias públicas, focáveis por teclado (sem
   `tabIndex={-1}`), `:focus-visible` par exato no `Select`, botão ausente com `disabled`,
   gabarito recalibrado (+10) — ver [`PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`](PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md) §4.3/§9.
2. **`StateMessages` via API pública:** chave-protótipo inalcançável hoje (`ErrorMessage`/
   `EmptyMessage` fixam `variant`); a allowlist é defesa em profundidade sem export novo.
3. **`:has()` no `.toast`:** Baseline 2023+ (Chrome 105+, Safari 15.4+, Firefox 121+) — mesmo
   pressuposto já aceito em `Alert.module.css:189`; sem `:has()`, o texto apenas perderia a
   reserva de padding (o botão absoluto seguiria 44px, sobrepondo o fim do texto).
4. **Sobreposição cosmética de ~3px** do botão absoluto com a `.progress` em toast de uma
   linha (altura ~52px): barra decorativa, sem impacto de leitura/clique — aceito pelo designer.
5. **Mock de styles em testes:** `cssClass` lê `styles[key]` — em suítes com proxy
   (`AdminSales.test.js`) o valor válido é string (`String(prop)`) e segue preservado;
   qualquer suíte que passe a assertar classe-protótipo deve fazê-lo pelo contrato novo (§6.4).
6. **Lookups irmãos no Admin — RESOLVIDO em 2026-12-29:** guards `Object.hasOwn` em
   `IntegrityCheck` (`CHECK_STATUS_CONFIG`/`OVERALL_STATUS_CONFIG` + rótulo), `UrlField`
   (`platformPlaceholders`), `AdminSales` (`FINANCIAL_MISMATCH_REASON_LABELS`) e `AdminDashboard`
   (`PERMISSION_ITEM_MAP`) — ver plano vinculado §4.2/§9.
7. **`checkout.cy.js` — RESOLVIDO em 2026-12-29 (H1, correção só no spec):** diagnóstico pelo
   harness isolado confirmou o `security.js` real sobrescrevendo o stub de `MP_DEVICE_SESSION_ID`
   (header ausente); intercept de `**/v2/security.js*` antes do `cy.visit` fixa o ID e o spec
   volta a **6/6**, sem tocar em produto MP — ver plano vinculado §4.4/§9.
8. **Higiene do mock no `Toast.test.js` — RESOLVIDO em 2026-12-29:** `try/finally` com
   `jest.dontMock` para o CSS do Toast e `react` ao redor do bloco `isolateModules`+`doMock`
   (sem `resetModules` global) — ver plano vinculado §4.1/§9.

## 10. Revisão do plano (2026-12-28, antes da implementação)

- **@oracle (revisão do plano):** **APROVADO COM AJUSTES** — estratégia "helper por valor +
  guard no mapa + CSS absoluto" correta e sem duplicar allowlists; sem tocar canários/
  bench/design-system. Os 6 ajustes obrigatórios foram incorporados antes da implementação:
  (1) import **uniforme `@/utils/cssClass`** nos 13 arquivos (não existia o padrão
  `@/utils/*` em `components/UI`/`Layout` — o plano não podia dizer "onde já é usado");
  (2) CSS do Toast com as declarações vigentes **preservadas nomeadas** (`padding:0; border:
  none; background:transparent; color:var(--color-text-secondary); cursor:pointer;
  display:flex; align-items/justify-content:center`) e a remoção explícita das margens
  negativas; (3) correção do texto do `Sidebar`: `pointsLeft` não depende de `widthKey` —
  `widthKey` cobre só os mapas de largura e `styles[width]`, e `styles[position]` vai pelo
  helper com a chave crua (sem `positionKey`); (4) critérios de teste **determinísticos sob o
  `styleMock` atual** (proxy estilo AdminSales e mock local do CSS do Toast p/ as chaves de
  saída; antes o critério "animação presente" era inobservável com o mock global);
  (5) tensão PR-05 registrada — `Input.module.css`/`Select.module.css` **auditados** como
  irmãos de arquivos tocados, não corrigidos (canário/escopo/teclado) — e destino concreto
  da suíte de utils em `PROJECT_tests.md` (subseção mínima junto a §5.13); (6) critério de
  SVGs explicitado por componente, com o par completo assertado nos 14 sítios (Select ×4
  nomeados). Opcional incorporado: caso `cssClass({toString:'x'},'toString')==='x'` no §6.1.
  O @oracle confirmou: semântica do helper nos 3 ambientes (prod/mock/proxy) e retorno `''`
  equivalente em `filter(Boolean).join(' ')` e superior em template literals; equivalência
  dos guards nos mapas p/ valores válidos e desconhecidos comuns; cobertura da allowlist de
  `StateMessages` sem gate dedicado e sem colisão com o mock de `ProductList.test.js`;
  geometria do Toast (anel de foco interno ao raio com `overflow:hidden`); corte dos botões
  limpar e de `pages/`; e completude dos docs (sem `PROJECT_layout.md` — Layout vive em
  `PROJECT_components.md` §3.x).

## 11. Resultado (medido em 2026-12-28)

- **Implementação (@fixer):** novo `utils/cssClass.js` (15 linhas; leitura por valor, retorna
  `''`) consumido pelas 26 indexações dinâmicas não prefixadas em 13 arquivos via import
  uniforme `@/utils/cssClass`; guards `Object.hasOwn` em `Toast.exitMap`, `Badge.positionMap`
  e larguras do `Sidebar` (`widthKey`, fallback `md` — para `width` inválido a CSS var
  `--main-margin` deixa de ser `"undefinedpx"`); allowlist em `StateMessages`
  (`variant === 'empty' ? empty : error`); par `aria-hidden`+`focusable` nos 14 SVGs
  (spans pais do `Select` intactos, `tabIndex={-1}` intocado); `Toast.module.css` com
  `.toast:has(.closeButton)` (reserva de 56px), `.closeButton` absoluto `44×44px`
  (`--spacing-11`, top/right 8px, declarações vigentes preservadas, margens negativas
  removidas) e `:focus-visible` no par do `MASTER.md`. Nenhum alvo de canário tocado.
- **Testes (+36 casos, 2 suítes novas):** `tests/unit/utils/cssClass.test.js` (6 casos:
  objeto comum/protótipo, proxy `String(prop)`, colisão própria `toString:'x'`, nulo) e
  `tests/unit/components/UI/StateMessages.test.js` (5 casos, import real, dois braços da
  allowlist a 100%); `+25` casos nas 15 suítes ampliadas (par nos 14 SVGs, className limpo
  para chave-protótipo, `--main-margin` numérico do `Sidebar`, saída `'exiting'` do Toast via
  mock local do CSS, contrato de fonte do CSS 44px). Focados nas 17 suítes: **155/155** —
  o @fixer usou `--forceExit` (travamento pós-run que o @oracle **não reproduziu**: reexecutou
  as 17 suítes sem a flag, `155/155` exit `0`, e `--detectOpenHandles` limpo nas suítes
  novas/Toast; nenhum handle vazado).
- **Revisão final (@oracle, Front-End-Checklist):** **APROVADO COM AJUSTES** — nenhuma
  correção de código/teste; ajustes apenas documentais (incorporados: §2.5/§6.15 no lugar de
  "§5.x", reconciliação exata de `wc -l`). MCP: `decorative-elements` conforme (**25/25**
  `<svg>` em `components/` com o par), `aria-hidden-focus` e `focus-styles` sem issues
  (`check_rule`), `button-name` 0 issues em 131 checks (`review_code`), `touch-targets` com
  falso-positivo do heurístico sobre `var(--spacing-11)` (0 issues com literal `44px` em 142
  checks; token confirma 44px). Paridade Público ↔ Privado e canário intactos; a remoção de
  `flex-shrink: 0` do botão absoluto é inócua; omitir `"undefined"` literal só no `Badge.Dot`
  está correto (chaves estáticas ausentes no mock, artefato pré-existente).
- **Gates finais no estado consolidado (orquestrador, todos exit `0`):**
  `bench-ground-truth` + `css-tokens` + `jest-config` + `agent-docs-contract` (**51/51**, sem
  recalibração de bench); `lint`; `lint:chars` (`896` arquivos); `knip`; `security:check-sql`
  (`285`); `security:check-credentials` (`120`); `lint:workflows`; `build`;
  `npm run test:coverage:log` — **280/280 suítes / 2.796/2.796 testes** (antes `278`/`2.760`),
  `6/6` snapshots, `0` skipped, cobertura global **`98,39% Stmts/Lines | 90,78% Branch |
  97,70% Funcs`** (agregado `components/UI` Branch `92,77%`; `cssClass.js` e
  `StateMessages.js` a `100%` em todas as métricas); `test:check-console-noise` sobre
  `logs/coverage-output.log` com **zero ruído**; `check-db-suites-ran.js --mode=jsdom`
  (`280/280`, sem skips).
- **E2E visual (`npm run test:e2e:isolated`):** `design_responsive_a11y.cy.js` **6/6 ✔** nos
  4 viewports. A rodada completa saiu com exit `1` por **1 falha em `checkout.cy.js`**
  (5/6; `expected … to have property 'x-meli-session-id'` em `checkout.cy.js:220`,
  tokenização SDK) — **pré-existente comprovada**: a mesma falha ocorreu identicamente
  (mesma assertion, exit `1`, `design_responsive_a11y` 6/6) rodando o E2E isolado na árvore
  base `85596896` sem esta entrega (adjudicação via `git stash` + reexecução; stash
  restaurado sem conflito). Não é regressão desta mudança (nenhum caminho de
  checkout/MP/SDK tocado); registrada como pendência §9.7.
- **Docs sincronizados nesta sessão:** `CHANGELOG.md` (`[Não publicado]` → `Corrigido`, nova
  entrada no topo), `docs/PROJECT_components.md` (cabeçalho, §2.5, §3.1/§3.3/§3.4, §6.1–6.11,
  §6.14 com `ImageLightbox.module.css` e nota do `Toast.module.css`, **nova §6.15
  `ImageLightbox.js`**; `wc -l` reconciliado em todos os tocados, incl. correções de stale
  pré-existentes), `docs/PROJECT_tests.md` (§5.3/§5.4/§5.7 atualizadas, linhas de
  `ImageLightbox.test.js`/`StateMessages.test.js`, **nova §5.17** de utilitários, acréscimo
  datado com `328` `.js` / `295` `*.test.js` / `216` unit / `280` suítes / `2.796` testes;
  snapshots históricos preservados), `docs/PROJECT_utils.md` (cabeçalho `8 → 9`, árvore,
  tabela, **nova §7 `cssClass.js`**, observações) e
  `PLANO_ACAO_CORRECAO_ICONS.md` (§9.1–3 resolvidos com a correção da afirmação
  `filter(Boolean)`; §11 atualizado). Sem ADR, sem `ARQUITETURA_*`, sem `design-system/`,
  sem `scripts/bench/` (§4).
- **Pendências que permanecem registradas:** §9.1 (limpar `Input`/`Select` <44px + teclado),
  §9.6 (mapas de `Admin/Tools/IntegrityCheck`/`UrlField`), §9.7 (`checkout.cy.js`
  pré-existente) e §9.8 (higiene do `doMock` no `Toast.test.js`) — nenhuma bloqueia esta entrega.
  **Atualização 2026-12-29:** os quatro itens foram resolvidos em
  [`PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`](PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md) (§9.8 higiene
  do `Toast.test.js`; §9.6 guards Admin; §9.1 limpar 44px + teclado; §9.7 `checkout.cy.js` via
  intercept do `security.js`, spec-only). Permanecem apenas as pendências PR-05 administrativas
  e de a11y registradas no §7 daquele plano.
  **Atualização 2026-12-29:** essas pendências foram resolvidas em
  [`PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`](PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md)
  (§4.1 limpar Admin 44px + `.removePreviewButton`; §4.2 rótulo do `Select` custom;
  §4.3 precedência `rightAddon` no `Input`).
