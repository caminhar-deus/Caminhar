# Plano de Ação — Correção das pendências §7.1/§7.2 de `components/UI/icons.js`

> **Status:** concluído e executado em 2026-12-28 (entrega de **produção**; resolve as pendências
> §7.1/§7.2 de [`PLANO_ACAO_COBERTURA_ICONS.md`](PLANO_ACAO_COBERTURA_ICONS.md)). Revisão do
> plano em §10; resultado medido em §11. Datas desta sessão em `28/12/2026` (UTC; o relógio
> local `-03` ainda marcava `27/12` à noite) — coerência com o conjunto documental da sessão
> anterior, que também usa `28/12/2026`.

## 1. Resumo executivo

As duas pendências registradas como fora de escopo no §7 do plano de cobertura
(`PLANO_ACAO_COBERTURA_ICONS.md:162-170`, entrega test-only commitada em `239e3356`) foram
confirmadas no código e agora são corrigidas em **produção**, por decisão do dono nesta
sessão:

1. **§7.1 — `Object.prototype` em `ICON_PATHS[name]`:** `AppIcon` aceita qualquer string como
   `name`; as 12 chaves herdadas de `Object.prototype` contornam o fallback `ICON_PATHS.info`
   (`icons.js:247`). Correção: lookup com `Object.hasOwn(ICON_PATHS, name)`.
2. **§7.2 — `defaultIcons` sem `aria-hidden`/`focusable`:** os 4 SVGs de status
   (`icons.js:268-290`) não declaram os atributos que o `MASTER.md:183-184` exige de ícones
   decorativos. Correção: declarar `aria-hidden="true"` e `focusable="false"` nos 4 `<svg>`
   raiz — sem nenhuma mudança visual.

Esta entrega também fecha a mesma classe de problema nos dois únicos consumidores de
`defaultIcons` (`Alert.js`, `Toast.js`) — ver §4.

## 2. Confronto relato × evidência (2026-12-28, @explorer)

| Relato (§7 do plano de cobertura) | Evidência confirmada | Veredito |
|---|---|---|
| §7.1: `name="constructor"`/`"toString"` contornam o fallback (`icons.js:247`) | Prova empírica (Node `v24.22.0`, React `19.3.1`): os 12 nomes herdados têm `bypass: true` com `ICON_PATHS[name] || ICON_PATHS.info` e `Object.hasOwn` = `false` para todos | **Confirmado** |
| §7.1: "produzindo children inválidos" | 11 métodos → `console.error` *"Functions are not valid as a React child"* + `<svg></svg>` vazio; só `__proto__` (objeto) **lança** *"Objects are not valid as a React child"* | **Parcial** — severidade mista: crash só em `__proto__`; os demais degradam em silêncio com erro no console |
| §7.1: correção via `Object.hasOwn` é mudança de produção, decisão do dono | Precedente no codebase (`pages/api/settings.js:85`, `upload-image.js:156`, `uploads/[...path].js:77`); Node `24.22.0` + Babel `targets: node current` (sem polyfill); `Object.hasOwn` cobre `undefined`/`null`/número sem lançar | **Confirmado** — decisão do dono tomada no pedido desta sessão |
| §7.2: 4 SVGs sem `aria-hidden`/`focusable`, ao contrário de `MASTER.md:184` | `icons.js:268-290` sem os atributos; `AppIcon` declara ambos (`icons.js:258-259`); `admin.md:40` idem | **Confirmado** |
| §7.2: renderizados como decorativos ao lado de texto (`Alert.js:91-93`, `Toast.js:117-119`) | Confirmado; nenhum uso como conteúdo único; `Toast` já anuncia o status via `srOnly` (`Toast.js:122`); nada cristalizado em teste/snapshot (caso 7 de `icons.test.js` só exigia `viewBox`/`fill`; snapshot de `index` guarda só nomes de export) | **Confirmado** |
| Árvore e histórico | `git status --porcelain` vazio; entrega anterior em `239e3356` ("ATT - Test /UI/icons.js") | `icons.js` com 292 linhas físicas — não alterar o bloco `ICON_PATHS` (guardas regex em `css-tokens.test.js:590-601` e `icons.test.js:126-164` contam 36 chaves) |

## 3. Causa raiz

- `ICON_PATHS` é objeto literal (`icons.js:8-239`): a cadeia de protótipo responde por
  `constructor`, `toString`, …, `__proto__` com valores truthy, então o `||` nunca chega ao
  fallback para esses nomes. `CrudTable.js` repassa `name` dinâmico sem validar enum contra
  `ICON_PATHS`, e chamadores de `Alert`/`Toast` controlam `status` do mesmo modo — o caminho
  é alcançável, não apenas teórico.
- `defaultIcons` nasceu antes do contrato de `AppIcon`: cada status desenha o traço nos
  `<path>` internos e a raiz `<svg>` nunca ganhou os atributos decorativos do padrão visual —
  divergência com `MASTER.md:183-184`, não com o desenho (mesmo `viewBox`/traço/`20px`).

## 4. Decisões de escopo (@designer, binding; auditoria completa do arquivo e dos irmãos)

**Dentro da entrega (código):**

| Arquivo | Mudança |
|---|---|
| `components/UI/icons.js:5` | Comentário de cabeçalho cita também `focusable="false"` (mesma linha; sem deslocar linhas) |
| `components/UI/icons.js:247` | `const paths = Object.hasOwn(ICON_PATHS, name) ? ICON_PATHS[name] : ICON_PATHS.info;` |
| `components/UI/icons.js:270,275,281,286` | `aria-hidden="true"` + `focusable="false"` nos 4 `<svg>` raiz de `defaultIcons`; **não** mover `stroke` para a raiz, não alterar caminhos/`viewBox`/`fill`/`width`/`height`/CSS — zero mudança visual |
| `components/UI/Alert.js:92` | `const iconNode = icon \|\| (Object.hasOwn(defaultIcons, status) ? defaultIcons[status] : defaultIcons.info);` — mesma classe de crash nos únicos consumidores; precedência do prop `icon` mantida e visível |
| `components/UI/Alert.js:104-106` | `aria-hidden`/`focusable` no SVG de fechar (botão já tem `aria-label`) |
| `components/UI/Toast.js:108` | `const statusLabel = Object.hasOwn(STATUS_LABELS, status) ? STATUS_LABELS[status] : status;` (mesma classe: função como filho React) |
| `components/UI/Toast.js:118` | Guard de `defaultIcons[status]` com fallback `defaultIcons.info` |
| `components/UI/Toast.js:132-134` | `aria-hidden`/`focusable` no SVG de fechar |

**Fora — pendências registradas** (auditoria PR-05 encontrou; sem bug demonstrável de crash
ou fora do contrato `icons.js`/`defaultIcons`; detalhes em §9): SVGs decorativos sem
`focusable` (e, em alguns casos, sem `aria-hidden`) em `Input.js:119,132`, `Select.js:189,247,253,291`,
`TextArea.js:159`, `Modal.js:174`, `ImageLightbox.js:130,140`, `Sidebar.js:167,198`,
`ProductCard.js:138,155`; lookups sem crash em `Toast.js:95` (`exitMap`), `StateMessages.js:27`
(`VARIANT_CONFIG`), `Badge.js:38` (`positionMap`) e `styles[x]`; botão fechar do `Toast` com
alvo de `24px` (`Toast.module.css:98-104`, abaixo dos 44px do MASTER).

**Decisões de não-ação (justificadas):**

- `design-system/MASTER.md`/`pages/admin.md`: **não tocar** — o texto já exige o
  comportamento correto; a lacuna era do código. Editar o `MASTER.md` acionaria o canário de
  `bench-ground-truth` (`AGENTS.md` §7.1) sem ganho normativo.
- Sem ADR e sem `ARQUITETURA_SITE_PUBLICO/PRIVADO.md`: correção de conformidade a norma
  existente, sem mudança estrutural (`AGENTS.md` §0.2.5 — sem aba/seção/campo/rota/menu) e
  sem decisão de arquitetura nova; registro vai para este plano, `PROJECT_*` e `CHANGELOG.md`.

## 5. Opções consideradas

- **Opção A — correção em `icons.js` + guards/atributos nos dois consumidores (adotada):**
  fecha a classe inteira onde ela se manifesta (`AppIcon` e os únicos usuários de
  `defaultIcons`), com diff pequeno e mecânico; custo é tocar `Alert`/`Toast` (+ testes).
- **Opção B — só o literal de `icons.js:247,268-290` (rejeitada):** deixaria o crash idêntico
  em `Alert`/`Toast` (`status="__proto__"`) e os SVGs de fechar sem aria nos mesmos arquivos —
  exatamente a reincidência que a regra PR-05 manda evitar.
- **Opção C — `Object.create(null)` para `ICON_PATHS` (rejeitada):** também mata a herança,
  mas muda a semântica do objeto, não tem precedente no codebase e é menos legível que o
  `Object.hasOwn` já usado em rotas de API.
- **Opção D — não corrigir (rejeitada):** o dono pediu expressamente esta execução; o
  `__proto__` já demonstra exceção de renderização alcançável via `name`/`status` dinâmicos.

## 6. Critérios de teste

1. `icons.test.js` — novo caso: loop pelos 12 nomes de protótipo renderizando
   `<AppIcon name={nome} />` com `jest.spyOn(console, 'error')` **envolvido em
   `try/finally` (ou `afterEach`) com `spy.mockRestore()` no `finally`** — se uma asserção
   falhar no meio, o spy não vaza para os casos seguintes nem mascara o gate de ruído: sem
   exceção, prova estrutural do fallback (`circle[cx="12"][cy="12"][r="10"]` +
   `path[d="M12 16v-4M12 8h.01"]`), `innerHTML` igual ao de `name="info"` e `console.error`
   **não** chamado. Não esperar `toThrow()` — após a correção o fallback renderiza limpo (e
   antes dela o teste reprovaria pelo spy/conteúdo, sem sujar o gate de ruído silenciosamente).
2. `icons.test.js` caso 7: para as 4 chaves de `defaultIcons`, assertar
   `aria-hidden="true"`, `focusable="false"`, `viewBox="0 0 24 24"`, `fill="none"`,
   `width`/`height` `"20"` e traço nos `<path>` internos (`stroke="currentColor"`,
   `stroke-width="2"`), sem exigir `stroke` na raiz.
3. `Alert.test.js`: `status="constructor"`/`"__proto__"` sem crash nem `console.error`, ícone
   `info` de fallback; SVG de status e de fechar com os dois atributos; e
   `<Alert status="constructor" icon={<span data-testid="custom-icon" />}>` continua
   renderizando o ícone customizado (precedência de `icon` preservada), sem o fallback `info`.
4. `Toast.test.js`: `status="constructor"`/`"__proto__"` sem crash nem `console.error`; ícone
   de fallback `info`; `srOnly` renderiza o status bruto como texto seguro
   (`"constructor: "` / `"__proto__: "`) — mesmo comportamento do fallback atual para status
   desconhecido, só que sem indexar protótipo (fallback para `"Informação"` seria mudança de
   comportamento e está fora); SVG de status e de fechar com os dois atributos.
5. Cobertura: o ternário de `:247` é exercitado nos dois lados (nomes válidos ×
   protótipo/inexistente); conferir se `icons.js` permanece `100%` em
   `logs/coverage-output.log` (o total de branches do V8 pode mudar com o ternário).

## 7. Execução e verificação

```bash
# 1) Focados (testes dos 3 arquivos tocados)
npx jest tests/unit/components/UI/icons.test.js tests/unit/components/UI/Alert.test.js tests/unit/components/UI/Toast.test.js

# 2) Cobertura isolada de icons.js (esperado: 100 | 100 | 100 | 100)
npx jest tests/unit/components/UI/icons.test.js --coverage \
  --coverageDirectory=/tmp/opencode/cov-icons \
  --collectCoverageFrom='components/UI/icons.js' \
  --coverageReporters=text --coverageThreshold='{}'

# 3) Guardas e gates finais (rodada do orquestrador após reconciliar os writers)
npx jest tests/unit/tests-hygiene/css-tokens.test.js tests/unit/tests-hygiene/jest-config.test.js \
         tests/unit/tests-hygiene/agent-docs-contract.test.js
npm run lint && npm run lint:chars && npm run knip
npm run build && npm run security:check-sql && npm run security:check-credentials && npm run lint:workflows
npm run test:coverage:log
npm run test:check-console-noise -- coverage-output.txt
node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log
```

`Alert.test.js`/`Toast.test.js` não assertam atributos de SVG hoje e o snapshot de
`index.test.js` guarda só nomes de export — nenhuma atualização de snapshot é esperada; se
algum snapshot divergir, parar e investigar antes de atualizar.

## 8. Documentos envolvidos (atualizados nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_CORRECAO_ICONS.md` (este) | confronto, decisões, critérios, revisão (§10) e resultado (§11) |
| `docs/PLANO_ACAO_COBERTURA_ICONS.md` | status §3-4 ganha nota datada; §7.1/§7.2 marcados **resolvidos** com ponteiro para este plano; demais afirmações históricas preservadas |
| `CHANGELOG.md` (`## [Não publicado]`) | nova entrada `### Corrigido` (`Object.hasOwn` em `AppIcon`/`Alert`/`Toast` + `aria-hidden`/`focusable` em `defaultIcons` e SVGs de fechar), sem Run IDs pós-CI (`AGENTS.md` §7.6); entrada test-only de `28/12` preservada como histórico |
| `docs/PROJECT_components.md` | cabeçalho (linha 5): novo acréscimo datado, removendo/atualizando o trecho "hoje sem `aria-hidden`/`focusable` no `<svg>` raiz — lacuna pré-existente…§7.2"; §6.12 (`icons.js`, linha 369): idem + fallback via `Object.hasOwn` + contagem de linhas conferida; §6.6/§6.7 (`Alert.js`/`Toast.js`, linhas 329-340): mencionar guard de status-protótipo/fallback `info` em `defaultIcons[status]` (e `STATUS_LABELS` no Toast) e `aria-hidden`/`focusable` no SVG de fechar, pois hoje não descrevem esse comportamento |
| `docs/PROJECT_tests.md` | §5.7 (linha 395): descrição de `icons.test.js` inclui nomes-protótipo e `aria-hidden`/`focusable` nos `defaultIcons`; acrescentar nota datada **sem alterar contagens de arquivos** (`.js`/`*.test.js` permanecem `326`/`293` — esta entrega não cria arquivo novo; altera `icons.test.js` existente e `Alert.test.js`/`Toast.test.js`) reconciliando apenas o nº de casos dos 3 arquivos tocados (acréscimo de 28/12, linha 718, e/ou acréscimo próprio desta correção); snapshots históricos preservados |
| `design-system/**`, `AGENTS.md`, `docs/ARQUITETURA_*.md`, `docs/adr/**`, `docs/retorno_da_semana.md` | **sem alteração** — norma já correta (§4), sem mudança estrutural (logo, sem ADR); `retorno_da_semana.md:205` é tabela histórica datada, não tocar |

## 9. Riscos e pendências registradas (fora de escopo)

1. **SVGs decorativos de irmãos sem o par `aria-hidden`+`focusable`** (auditoria do
   @designer, 2026-12-28): `Input.js:119` (sem ambos), `Input.js:132`/`Select.js:291`/
   `TextArea.js:159`/`Modal.js:174`/`ImageLightbox.js:130,140`/`Sidebar.js:167,198`/
   `ProductCard.js:138,155` (só `aria-hidden`), `Select.js:189,247,253` (sem ambos no próprio
   SVG). Mesma classe do §7.2, mas fora do contrato `icons.js` e cruzando Público ↔ Privado —
   entrega própria de a11y, não esta.
   **Resolvido em 28/12/2026** na entrega [`PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md`](PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md)
   (par completo nos 14 SVGs, inventário fechado em `components/`).
2. **Lookups de protótipo sem crash demonstrável:** `Toast.js:95` (`exitMap[pos]`),
   `StateMessages.js:27` (`VARIANT_CONFIG[variant]`), `Badge.js:38` (`positionMap[position]`)
   e os `styles[x]` de `Alert`/`Toast`/`Badge`/`Spinner`/`Button`/`Input`/`BaseCard`/`Sidebar`
   — resultado é `undefined`/classe estranha filtrada, sem filho React inválido. Hardening
   opcional futuro. **Correção posterior (28/12/2026):** a afirmação "classe estranha filtrada"
   estava **errada** — `filter(Boolean)` não filtra função/objeto-protótipo truthy; o dano medido
   foi classe-lixo via `join(' ')` (ex.: `"badge function Object() { [native code] }"`) e perda
   silenciosa dos fallbacks de `exitMap`/`VARIANT_CONFIG`, sem crash. **Resolvido em 28/12/2026**
   na entrega vinculada (guards `Object.hasOwn` nos mapas + helper `utils/cssClass.js` nos
   `styles[x]` + allowlist em `VARIANT_CONFIG`).
3. **Alvo de toque do fechar do `Toast`:** `24×24px` (`Toast.module.css:98-104`), abaixo dos
   44px do `MASTER.md` — lacuna pré-existente de CSS, separada desta correção.
   **Resolvido em 28/12/2026** na entrega vinculada (alvo `44×44px` absoluto `--spacing-11` +
   `:focus-visible`, reserva via `.toast:has(.closeButton)`).
4. **Latência do `BRF` no V8:** o ternário em `:247` pode alterar a contabilidade de branches;
   se `icons.js` sair de `100%`, investigar o lado descoberto antes de aceitar (critério §6.5).
5. **Mudança de comportamento observável — `status={undefined}` no `Alert`:** com o guard,
   `status` fora do default (`undefined`/não-own) passa a renderizar o fallback `info` em vez
   de ícone vazio (antes `defaultIcons[undefined]` → `undefined`). Comportamento mais seguro;
   validar que nenhum teste existente depende do vazio. No `Toast`, `STATUS_LABELS` com
   `status={undefined}` continua `undefined` → `srOnly` `"undefined: "` como hoje (comportamento igual).
6. **`Object.hasOwn` em runtime antigo:** é built-in ES2022 (não é sintaxe transpilável nem
   polyfillada pelo Babel) — pressuposto é o runtime moderno do projeto (Node `24.22.0`,
   browsers atuais via Next 16/React 19), mesmo pressuposto dos usos existentes em
   `pages/api/*.js`. SSR/hydration: os atributos novos são estáticos/determinísticos no
   markup servidor e cliente — sem mismatch esperado.

## 10. Revisão do plano (2026-12-28, antes da implementação)

- **@oracle (revisão do plano):** **APROVADO COM AJUSTES** — tecnicamente correto no
  essencial (causa, forma do `Object.hasOwn`, escopo PR-05, sem mudança estrutural/ADR/
  `design-system`). Os 5 ajustes obrigatórios foram incorporados antes da implementação:
  (1) `try/finally` com `spy.mockRestore()` no §6.1 e caso de precedência do prop `icon` no
  §6.3; (2) expectativa explícita do `srOnly` do Toast para status-protótipo no §6.4 (status
  bruto como texto; fallback para `"Informação"` fora); (3) `build` + `security:check-sql` +
  `security:check-credentials` + `lint:workflows` no passo 3 de §7 (DoD/CI de `AGENTS.md`
  §7.1/§7.8 cumpridos em vez de omitidos); (4) §8 explicitado — `PROJECT_tests.md` **sem**
  alteração de contagens de arquivos (esta entrega não cria arquivo novo; só casos novos nos
  3 arquivos existentes) e `PROJECT_components.md` §6.6/§6.7 (`Alert`/`Toast`) além de §6.12;
  (5) §9.5 registra a mudança observável de `status={undefined}` no `Alert` (fallback `info`
  em vez de ícone vazio) e a igualdade de comportamento no `Toast`. Opcionais incorporados:
  forma literal dos guards no §4, risco de runtime ES2022 no §9.6 e `retorno_da_semana.md`
  na lista de não-alteração do §8. O @oracle confirmou: corretude do `Object.hasOwn` para
  ausente/não-string/símbolo; justificativa da expansão `Alert`/`Toast` (únicos consumidores
  de `defaultIcons`) e do corte "fora"; dispensa de ADR/ARQUITETURA/`design-system`.

## 11. Resultado (medido em 2026-12-28)

- **Implementação (@fixer, diff de 3 arquivos de código):** `icons.js:5` (cabeçalho cita
  `focusable="false"`, mesma linha), `:247` (`Object.hasOwn(ICON_PATHS, name) ? … : ICON_PATHS.info`),
  4 `<svg>` de `defaultIcons` com `aria-hidden="true"`/`focusable="false"` — bloco `ICON_PATHS`
  e arquivo seguem com 292 linhas; `Alert.js` guard com precedência de `icon` + SVG de fechar
  decorativo; `Toast.js` guards em `STATUS_LABELS`/`defaultIcons[status]` + SVG de fechar
  decorativo. Zero mudança visual, zero mudança em `design-system/`.
- **Testes (+4 casos, nenhum arquivo novo):** `icons.test.js` `8 → 9` (loop dos 12 nomes-protótipo
  com spy em `try/finally`; caso 7 com os dois atributos + traço interno), `Alert.test.js` `3 → 5`
  (protótipo + precedência de `icon`), `Toast.test.js` `8 → 9` (protótipo + `srOnly` como texto).
  Focados nos 3 arquivos: **23/23**, exit `0`; nenhum snapshot alterado/criado.
- **Revisão final (@oracle, Front-End-Checklist):** **APROVADO** sem correção obrigatória —
  `review_code` (accessibility) com `0` issues provados em `111` checks; regras
  `decorative-elements`/`aria-hidden-focus`/`button-name` conformes nos arquivos tocados;
  paridade Público ↔ Privado confirmada (componentes compartilhados, nenhum módulo-irmão com
  cópia própria); lista "fora" do §9 reconfirmada como pendência pré-existente.
- **Gates finais no estado consolidado (orquestrador, todos exit `0`):**
  `css-tokens`/`jest-config`/`agent-docs-contract` (`35/35`); `lint`; `lint:chars`
  (`892` arquivos); `knip`; `security:check-sql` (`285` arquivos); `security:check-credentials`
  (`120`); `lint:workflows` (actionlint `1.7.12`); `build`; `npm run test:coverage:log` —
  **278/278 suítes / 2.760/2.760 testes** (antes `2.756`), `6/6` snapshots, `0` skipped,
  cobertura global **`98,39% Stmts/Lines | 90,72% Branch | 97,69% Funcs`** (agregado
  `components/UI` Branch `91,38% → 91,74%`); `icons.js` **`100|100|100|100`** também no `lcov`
  da rodada completa — `BRF:4/BRH:4` (o ternário do `Object.hasOwn` adicionou um branch ao
  `BRF:3` anterior, exercitado nos dois lados; a latência §9.4 não se materializou como perda);
  `check-db-suites-ran.js --mode=jsdom` (`278/278`, sem skips). Ruído de console: o comando
  literal com `coverage-output.txt` não se aplica localmente (é o nome do artefato de CI —
  arquivo ausente, exit `1` por esse motivo); o equivalente local sobre
  `logs/coverage-output.log` (artefato do `test:coverage:log`) passou com **zero ruído**
  (`console.error=0, console.warn=0, act=0, jsdom_nav=0`), exit `0`.
- **Docs sincronizados nesta sessão:** `CHANGELOG.md` (`[Não publicado]` →
  `Corrigido`; a entrada test-only de `Adicionado` foi preservada como histórico),
  `docs/PROJECT_components.md` (cabeçalho, §6.6/§6.7 com contagens `183`/`116` linhas conferidas
  por `wc -l`, §6.12), `docs/PROJECT_tests.md` (§5.7 nos 3 arquivos + acréscimo datado com os
  totais reconciliados; contagens de arquivos `326`/`293` inalteradas e snapshots históricos
  preservados) e `PLANO_ACAO_COBERTURA_ICONS.md` (status + §7.1/§7.2 marcados resolvidos com
  ponteiro para este plano; diagnóstico/resultado test-only preservados). Sem ADR, sem
  `ARQUITETURA_*`, sem `design-system/` (§4).
- **Pendências que permanecem registradas:** as do §9 (SVGs decorativos de irmãos sem o par
  completo de atributos; lookups sem crash em `exitMap`/`VARIANT_CONFIG`/`positionMap`/
  `styles[x]`; alvo de toque de `24px` do fechar do Toast) — nenhuma bloqueia esta entrega.

> **Atualização pós-§11 (28/12/2026):** os itens 1–3 do §9 foram resolvidos pela entrega em
> [`PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md`](PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md) (ver §9
> atualizado); permanecem apenas as pendências novas registradas no §9 daquele plano
> (botões limpar inline <44px de `Input`/`Select` + teclado).
