# Plano de Ação — Pendências restantes do §9: limpar Input/Select, mapas Admin, checkout.cy.js e higiene do Toast.test.js

> **Status:** concluído e executado em 2026-12-29 (entrega de **produção**; resolve os itens
> §9.1, §9.6, §9.7 e §9.8 de [`PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md`](PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md),
> sobre `39c027da`). Confronto @explorer, decisão @designer (§4.3), revisão do plano @oracle em §8;
> resultado medido em §9.

## 1. Resumo executivo

Quatro pendências não-bloqueantes registradas no plano anterior, nesta ordem de execução:

1. **§9.8 — higiene do `doMock` no `Toast.test.js`** (primeiro: risco mínimo, destrava novos casos no arquivo).
2. **§9.6 — guards nos mapas de Admin** (`IntegrityCheck`, `UrlField`) + irmãos PR-05 da mesma classe.
3. **§9.1 — botões limpar `Input`/`Select` <44px + teclado** (decisão do @designer em §4; inclui os 3 `.clearButton` das galerias públicas).
4. **§9.7 — `checkout.cy.js` pré-existente** (diagnóstico dirigido antes de editar; correção preferencialmente só no spec).

Sem mudança estrutural (`AGENTS.md` §0.2.5): sem aba/campo/permitem/rota nova. Sem ADR e sem
`ARQUITETURA_*` — salvo se o diagnóstico do item 3 provar bug de produto MP, caso em que abre
lane própria com a varredura do §7.9 do `AGENTS.md`.

## 2. Confronto relato × evidência (2026-12-29, @explorer, sobre `39c027da`)

| Item | Relato (§9 do plano anterior) | Evidência atual | Veredito |
|---|---|---|---|
| §9.1 limpar | `Input` 28px com foco; `Select` ~22px sem `:focus-visible`; `tabIndex={-1}`; campos 32/40/48px | `Input.module.css:141-167` (`--spacing-7`=28px, foco duplo); `Select.module.css:177-195` (~22px, só `:hover`); `Input.js:118`/`Select.js:246` `tabIndex={-1}`; zero consumidores `clearable` em produção; `TextArea` sem `clearable`; irmãos de galeria 28/32px com uso real na home | **Confirmado** |
| §9.6 mapas Admin | `IntegrityCheck.js:79,220`, `UrlField.js:156` sem guard | `IntegrityCheck.js:7-19` mapas lidos em `:79`, `:220` **e `:240`** com `\|\|`; caminho real é `components/Admin/fields/UrlField.js:133-137,156` (não `Admin/Tools/`); dano = degradação silenciosa (classe `"undefined"`, placeholder stringificado), sem crash (`AppIcon` já usa `Object.hasOwn`); testes atuais não cobrem chave-protótipo | **Confirmado com correção de caminho e +1 sítio** |
| §9.7 checkout | `checkout.cy.js:220` falha por `x-meli-session-id` ausente, pré-existente em `85596896` | Spec em `cypress/e2e/checkout.cy.js:205,220`; produto lê global em `pages/checkout/[id].js:140-147`, injeta `security.js` só com `NEXT_PUBLIC_MP_PUBLIC_KEY` (`:356-360`), anexa header em `:809-819`; Chai omite valor esperado só quando a propriedade falta — compatível com ausente **ou** divergente. Causa raiz **NÃO DETERMINADO** estaticamente (H1: `security.js` real sobrescreve o stub quando a chave MP existe no build local; H2: stub não sobrevive até o submit) | **Pré-existência confirmada; causa NÃO DETERMINADO sem executar o spec** |
| §9.8 doMock | `jest.doMock` em `isolateModules` (`Toast.test.js:170-198`) vaza factory para o `MockState` | Confirmado: sem `try/finally`/`dontMock`/`resetModules`; único teste do projeto que combina `isolateModules`+`doMock`; inofensivo hoje (último caso de render é `:158-166`, o isolado é `:168-222`, o último só lê CSS de disco) | **Confirmado (latente, baixo)** |

### Sítios irmãos PR-05 inventariados

- **Limpar:** `.clearButton` em `ProductList.module.css:100-125` (28px), `MusicGallery.module.css:78-105` (32px),
  `VideoGallery.module.css:78-105` (32px) — todos com `:focus-visible`, uso real na home. Fora do relato e
  fora desta entrega (família administrativa): `AdminSales.module.css:105-131` `.clearSearchButton` e
  `crud.module.css:92-118` `.searchClearButton` (28px, com foco duplo) → pendência registrada (§7).
- **Mapas:** mesma classe fora do relato — `AdminSales.js:945` `FINANCIAL_MISMATCH_REASON_LABELS[reason]`
  (reason vem de `payment_payload` externo do MP) e `AdminDashboard.js:205` `PERMISSION_ITEM_MAP[item.key]`
  (chave interna gerada). Já guardados na entrega anterior: `icons.js:247`, `Toast` `exitMap`,
  `Badge.positionMap`, `Sidebar.widthKey`, `utils/cssClass.js`.
- **Testes MP:** `tests/unit/pages/checkout.test.js:1922,2340` já cobre `security.js`/`MP_DEVICE_SESSION_ID`/header.

## 3. Causa raiz

1. **§9.8:** `jest.doMock` registra no estado explícito de mocks do arquivo, não no overlay do
   `isolateModules` — a factory persiste para casos futuros no mesmo arquivo.
2. **§9.6:** mapas constantes indexados por string livre (status de API, `platform`, motivos do MP):
   chave herdada de `Object.prototype` é truthy e escapa de `||`/`?.`, virando `undefined`/função.
3. **§9.1:** botões limpar desenhados como glifo dentro de campos de 32/40/48px sem caixa de 44px;
   `Select` nasceu sem `:focus-visible` e com `tabIndex={-1}` nos dois, tornando o foco inalcançável.
4. **§9.7:** NÃO DETERMINADO — adjudicar executando o spec (hipóteses H1/H2 em §2).

## 4. Decisões de escopo

### 4.1 §9.8 — higiene do `doMock` (`Toast.test.js`)

- Forma preferida (@oracle A7): manter o bloco e envolver em `try/finally` com
  `jest.dontMock('.../Toast.module.css')` e `jest.dontMock('react')` no `finally` — **sem**
  `resetModules` global (invalidaria a instância de React do topo; `jest.config.js`/`tests/setup.js`
  não fazem reset, logo o vazamento é real e o `finally` basta, sem reordenar casos).
  Alternativa aceita: `describe` isolado com `isolateModulesAsync`. Preservar: mesma instância de
  React do topo, `act`/renderização equivalentes, asserções idênticas, cobertura inalterada.
- **Prova:** suíte focada verde; nenhum outro caso do arquivo passa a receber o mock local de 17 chaves.

### 4.2 §9.6 — guards `Object.hasOwn` nos mapas de Admin

Padrão vigente no repo (mapa de entrada, nunca em `styles` — ver `utils/cssClass.js`):

| Sítio | Forma exigida |
|---|---|
| `IntegrityCheck.js` `CHECK_STATUS_CONFIG` (`:79`, e leitura associada em `:240`) | `Object.hasOwn(CHECK_STATUS_CONFIG, check.status) ? CHECK_STATUS_CONFIG[check.status] : CHECK_STATUS_CONFIG.unknown` |
| `IntegrityCheck.js` `OVERALL_STATUS_CONFIG` (`:220`, `:240`) | `const overallLabel = Object.hasOwn(OVERALL_STATUS_CONFIG, overallStatus) ? OVERALL_STATUS_CONFIG[overallStatus].label : overallStatus;` e `<span>{overallLabel}</span>` — guarda também o rótulo de `:240` (sem ele, `'constructor'` renderiza `function Object() { [native code] }`); preserva `'unknown'` literal p/ chave comum |
| `Admin/fields/UrlField.js:156` `platformPlaceholders` | `Object.hasOwn(platformPlaceholders, platform) ? platformPlaceholders[platform] : ''` (preservar o resultado atual para chave ausente) |
| `AdminSales.js:945` `FINANCIAL_MISMATCH_REASON_LABELS` (irmão PR-05, dado externo MP) | `Object.hasOwn(…, reason) ? …[reason] : reason` — preserva o fallback textual atual |
| `AdminDashboard.js:205` `PERMISSION_ITEM_MAP` (irmão PR-05, chave interna) | `Object.hasOwn(PERMISSION_ITEM_MAP, item.key) ? PERMISSION_ITEM_MAP[item.key] : undefined` (chaves estáticas; só reexecutar a suíte existente, sem caso de protótipo artificial) |

- **Testes:** casos `constructor`/`__proto__`/`toString` em `IntegrityCheck.test.js` (espelhar o caso
  `unknown_status` existente), `UrlField.test.js` (placeholder vazio/genérico, sem texto de função) e,
  se `AdminSales` entrar, em `AdminSales.test.js` (aviso sem texto de função). Sem mudar comportamento
  para chaves válidas/desconhecidas comuns.
- **Fora:** indexações de dados (não mapas constantes) em `AdminCrudBase`, `CrudForm`, `CrudTable`,
  `AdminMusicas/Products/Videos`, `ExternalDataButton` — não são a classe deste defeito.

### 4.3 §9.1 — limpar `Input`/`Select` <44px + teclado (@designer, binding)

> Decisão: manter o círculo visual de 28px (`--spacing-7`) e garantir alvo efetivo de 44×44px por área de
> toque estendida invisível (`.clearButton::before` 44×44 com `var(--spacing-11)`, centrada), tornando o
> botão focável por teclado com o par de foco canônico do MASTER. Rejeitados: caixa real 44×44 (transborda
> campos `sm`/`md`, cobre texto, aproxima da seta do `Select`), variação por tamanho, campos a 44px e
> manter `tabIndex={-1}`. `design-system/MASTER.md` **não muda** (norma já cobre em §6/§7/§10).

1. `components/UI/Input.module.css`: inserir `.clearButton::before` (conteúdo/posicionamento exatos do
   parecer) após o bloco `.clearButton` (L156), deslocando o resto **+10 linhas**; manter exatamente
   **3** usos de `--color-text-tertiary`.
2. `components/UI/Input.js`: desestruturar `disabled`, repassar ao `<input>`; botão só com
   `clearable && !disabled && currentValue`; remover `tabIndex={-1}` (L118); manter `aria-label`.
3. `components/UI/Select.module.css`: `.clearButton` vira círculo 28px (`--border-radius-full`,
   `position: relative`, `padding: 0`, mantendo `margin-right/flex-shrink/z-index`), hover com
   `--color-bg-secondary`/`--color-text-primary`, `.clearButton::before` 44×44 e
   `.clearButton:focus-visible` com par exato do MASTER.
4. `components/UI/Select.js`: guard `if (e.target !== e.currentTarget) return;` como primeira linha do
   `onKeyDown` do combobox (L208); botão só com `clearable && !disabled && selectedLabel`; remover
   `tabIndex={-1}` (L246); padronizar o SVG do X para 16×16.
5. Galeria públicas — mesmo `::before` após o `:focus-visible` existente, sem JSX:
   `ProductList.module.css` (após L125), `MusicGallery.module.css` e `VideoGallery.module.css` (após L105).
   **A2 (@oracle):** `ProductList.module.css:100` não tem `position: relative` — acrescentar
   `position: relative;` ao `.clearButton` antes do `::before` absoluto. Nos 5 CSS o bloco declara
   `content: ''; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);`
   `width/height: var(--spacing-11);` (sem cor nova).
6. **Canário:** recalibrar **só** `scripts/bench/papeis/gabarito-designer.md` pelo deslocamento +10
   (`:208`→`:218` nas referências; `:206-209`→`:216-219`; nota datada no cabeçalho).
   `scripts/bench/ground-truth.js` **não muda** (âncoras por texto; contagem segue 3).
   `variables.css` e `MASTER.md` intocados.
7. `TextArea` auditado: sem `clearable`, nada a fazer.

**Provas:** jsdom — `tabIndex === 0`, botão ausente com `disabled`, Enter no clear não abre listbox,
clique continua limpando, espaço no `searchInput` não fecha o listbox; contrato de CSS nos 5 arquivos
(`.clearButton::before` com `--spacing-11` 44×44; par de foco no `Select`; contagem 3 de
`--color-text-tertiary`), com as asserções dos 5 CSS alocadas nas suítes de `Input`/`Select` e das
galerias (`ProductList.test.js`, `MusicGallery.test.js`, `VideoGallery.test.js`); `bench-ground-truth`
verde; `design_responsive_a11y.cy.js` 6/6 nos 4 viewports.

### 4.4 §9.7 — `checkout.cy.js` (diagnóstico primeiro)

1. **Diagnosticar antes de editar:** rodar pelo harness isolado (`npm run test:e2e:isolated`, ou Cypress
   contra servidor+Postgres de `scripts/e2e-isolated.js`) — nunca `cypress run --spec` sem app/DB.
   Registrar exit e a asserção exata (ausente vs divergente) e aferir a presença de
   `NEXT_PUBLIC_MP_PUBLIC_KEY` só como booleano em `process.env`/build (sem ler `.env*`; o workflow
   `e2e.yml` não declara a chave e o harness propaga `process.env`, o que viabiliza H1 só local).
   Hipóteses refinadas: **H1a** security.js real sobrescreve o stub com valor divergente;
   **H1b** valor real fora de `/^[A-Za-z0-9._:-]{4,256}$/` → rejeitado em `pages/checkout/[id].js:146`
   → header ausente; **H2** stub não sobrevive.
2. **Se H1a/H1b (security.js sobrescreve/rejeita):** correção só no spec — antes de `cy.visit`:
   `cy.intercept('GET', '**/v2/security.js*', { statusCode: 200, headers: { 'content-type': 'application/javascript' }, body: 'window.MP_DEVICE_SESSION_ID = "e2e_meli_session_2026";' })`,
   mantendo `onBeforeLoad`/`stubMercadoPagoSdk` e a asserção literal (`checkout.cy.js:220`); o valor
   satisfaz o regex validado em `pages/api/checkout.js:362`, preservando ADR-0066. Não tocar em produto.
3. **Se H2 (stub não sobrevive) ou valor divergente sem security.js:** investigar o ponto de perda
   (timing do `onBeforeLoad` vs navegação SPA); correção mínima no spec (ex.: definir a global também
   no `before` do submit, ou asserção por regex de formato — só se o contrato real for "header presente
   e válido", nunca relaxar para "qualquer valor" sem justificativa).
4. **Se provar bug real de produto** (`getMercadoPagoDeviceSessionId`/`loadMercadoPagoSecurityScript`):
   **parar** e abrir lane própria com `AGENTS.md` §7.9 (6 rotas irmãs MP + `lib/payment/` +
   `lib/maintenance/` + `check-mp-production-readiness.js` + ambos `ARQUITETURA_*` + `mp:preflight`),
   sem relaxar o antifraude de ADR-0066. Registrar a decisão no §9/§11 deste plano.
5. **Prova:** spec verde isolado (ou, se a causa for de ambiente/CI, evidência registrada e pendência
   reclassificada com mecanismo nomeado — nunca "pré-existente" genérico sem prova).

## 5. Opções consideradas

- **§9.1:** caixa 44 real / por tamanho / manter `tabIndex={-1}` — rejeitadas (§4.3). Hit-area por
  `::before` preserva geometria, anel de foco e padding existentes.
- **§9.6:** allowlist por componente com chaves duplicadas — rejeitada (drift vs mapas; duplica o
  padrão `Object.hasOwn` já vigente). `AdminDashboard` incluído pelo custo mínimo apesar do risco nulo.
- **§9.8:** arquivo de suíte separado só para o caso isolado — válida; `try/finally` + `dontMock`
  preserva o arquivo atual com menos churn. Decisão final do @fixer dentro da restrição de §4.1.
- **§9.7:** corrigir produto por impulso — rejeitada sem diagnóstico; §7.9 só se houver bug provado.

## 6. Critérios de teste e verificação

```bash
# Focados (§9.8, §9.6, §9.1)
npx jest tests/unit/components/UI/Toast.test.js tests/unit/components/UI/Input.test.js \
  tests/unit/components/UI/Select.test.js tests/unit/components/Admin/Tools/IntegrityCheck.test.js \
  tests/unit/components/Admin/UrlField.test.js tests/unit/components/Admin/AdminSales.test.js \
  tests/unit/components/Admin/AdminDashboard.test.js tests/unit/components/Features/Products/ProductList.test.js \
  tests/unit/components/Features/Music/MusicGallery.test.js tests/unit/components/Features/Video/VideoGallery.test.js

# Guardas (canário sem tocar ground-truth; tokens; docs)
npx jest tests/unit/scripts/bench-ground-truth.test.js tests/unit/tests-hygiene/css-tokens.test.js \
  tests/unit/tests-hygiene/agent-docs-contract.test.js

# Gates finais no estado consolidado (orquestrador)
npm run lint && npm run lint:chars && npm run knip
npm run build && npm run security:check-sql && npm run security:check-credentials && npm run lint:workflows
npm run test:coverage:log
npm run test:check-console-noise -- logs/coverage-output.log
node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log

# E2E (§9.1 regressão visual + §9.7 diagnóstico/correção)
npm run test:e2e:isolated   # design_responsive_a11y 6/6 nos 4 viewports; checkout.cy.js conforme §4.4
```

## 7. Documentos envolvidos e pendências registradas

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md` (este) | confronto, decisões, revisão (§8), resultado (§9) |
| `docs/PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md` | §9.1/§9.6/§9.7/§9.8 marcados resolvidos (ou reclassificados) com ponteiro para este plano; §11 "pendências que permanecem" atualizado |
| `CHANGELOG.md` (`## [Não publicado]` → `Corrigido`) | entrada única no topo: 44px+teclado nos limpar, guards nos mapas Admin, higiene do `Toast.test.js` e resultado do `checkout.cy.js`; sem Run IDs pós-CI |
| `docs/PROJECT_components.md` | entradas de `Input`/`Select`/`IntegrityCheck`/`UrlField` (+ `AdminSales`/`AdminDashboard`), galerias; `:307` "após linha 209" → "após linha 219" (+10 no `Input.module.css`); `wc -l` reconciliado: `AdminSales.js` 1.105, `AdminDashboard.js` 318, `UrlField.js` 189, `IntegrityCheck.js` 257, `Input.js` 149, `Select.js` 308 (medir de novo pós-fix) |
| `docs/PROJECT_tests.md` | suítes ampliadas; manter `295 *.test.js` / `280` suítes se só houver ampliação, atualizando `2.796 → 2.796+N` testes medidos |
| `docs/PROJECT_cypress.md` | contrato do caso `x-meli-session-id` corrigido (só item §9.7; descrever o intercept de `security.js` se H1, sem alterar 6 cenários / 53 total) |
| `scripts/bench/papeis/gabarito-designer.md` | recalibração +10 do `Input.module.css` (§4.3.6) |
| `design-system/**`, `pages/styles/variables.css`, `ARQUITETURA_*`, `docs/adr/**`, `AGENTS.md` | **sem alteração** (sem mudança estrutural; norma já correta) |

**Pendências que permanecem (fora desta entrega, registradas):**

- PR-05 administrativo: `AdminSales.module.css:105-131` `.clearSearchButton` e
  `crud.module.css:92-118` `.searchClearButton` <44px — mesmo `::before` em rodada própria.
  **Resolvido em 2026-12-29** em
  [`PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`](PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md)
  (§4.1, com o irmão `.removePreviewButton`).
- A11y pré-existente do `Select` custom: `<label htmlFor>` → `<div role="combobox">` não rotulável
  (`Select.js:284`); avaliar `aria-labelledby` em rodada própria.
  **Resolvido em 2026-12-29** no mesmo plano (§4.2).
- Colisão pré-existente `Input` com `clearable` + `rightAddon` simultâneos (zero consumidores hoje).
  **Resolvido em 2026-12-29** no mesmo plano (§4.3, precedência de `rightAddon`).

## 8. Revisão do plano (2026-12-29, antes da implementação)

- **@oracle: APROVADO COM AJUSTES** — cobertura exata dos 4 itens sem reabrir a entrega anterior;
  inventário de mapas Admin completo; recalibração do gabarito exata; `touch-targets` endossa o
  pseudo-elemento de hit-area com `position: relative`. Ajustes incorporados antes do @fixer:
  **A1** `IntegrityCheck.js:240` também guarda o rótulo (`overallLabel`, §4.2); **A2**
  `ProductList.module.css` ganha `position: relative` e o bloco `::before` canônico nos 5 CSS (§4.3.5);
  **A3** suítes de `AdminDashboard` e das 3 galerias no comando focado, guard do `AdminDashboard`
  sem caso artificial de protótipo e asserções de contrato dos 5 CSS alocadas nas suítes de
  `Input`/`Select`/galerias (§4.3.7/§6); **A4** diagnóstico §9.7 só pelo harness isolado, presença da
  chave MP só como booleano, hipóteses H1a/H1b/H2 (§4.4.1); **A5** contrato exato do intercept de
  `security.js` antes do `cy.visit`, sem tocar em produto (§4.4.2); **A6** pontos concretos de
  reconciliação nos `PROJECT_*` (§7); **A7** `try/finally` + `dontMock` sem `resetModules` global (§4.1).
  Ordem confirmada: §9.8 → §9.6 → §9.1 → §9.7 (diagnóstico §9.7 pode ser antecipado para confirmar
  H1/H2 sobre `39c027da`, sem misturar variáveis de build locais).

## 9. Resultado (medido em 2026-12-29)

- **§9.8 — `Toast.test.js`:** bloco `isolateModules`+`doMock` envolvido em `try/finally` com
  `jest.dontMock('.../Toast.module.css')` e `jest.dontMock('react')`; sem `resetModules` global.
  Suíte **12/12**, zero console noise.
- **§9.6 — guards nos mapas de Admin:** `Object.hasOwn` em `CHECK_STATUS_CONFIG` (fallback
  `unknown`), `OVERALL_STATUS_CONFIG` (fallback `warning` + `overallLabel` literal — A1),
  `platformPlaceholders` (`UrlField`, fallback `''`), `FINANCIAL_MISMATCH_REASON_LABELS`
  (`AdminSales`, fallback literal do motivo) e `PERMISSION_ITEM_MAP` (`AdminDashboard`, fallback
  `undefined`). Casos de protótipo (`__proto__`/`constructor`/`toString`) em `IntegrityCheck`,
  `UrlField` e `AdminSales`. Suítes Admin focadas **67/67**.
- **§9.1 — limpar 44px + teclado (@designer):** `.clearButton::before` 44×44 (`--spacing-11`)
  nos 5 CSS (`Input`, `Select`, `ProductList`, `MusicGallery`, `VideoGallery` — esta com
  `position: relative` novo, A2); `Select` com círculo 28px + `:focus-visible` par exato do
  MASTER; `tabIndex={-1}` removido nos dois (botão focável, names intactos); botão não renderiza
  com `disabled`; guard `e.target !== e.currentTarget` no `onKeyDown` do combobox (Enter no clear
  não abre o listbox; espaço no `searchInput` não fecha). `Input.module.css` com **3** usos de
  `--color-text-tertiary` preservados; `gabarito-designer.md` recalibrado (+10:
  `:208`→`:218`, `:206-209`→`:216-219`, nota datada); `ground-truth.js`, `MASTER.md`,
  `variables.css` intocados. Focados **80/80** nas 5 suítes.
- **§9.7 — `checkout.cy.js` (H1 confirmado, correção só no spec):** diagnóstico pelo harness
  isolado (`npm run test:e2e:isolated`, sem filtro por spec) exit `1` — `checkout.cy.js` 5/6,
  header `x-meli-session-id` **ausente** em `:220`; presença de `NEXT_PUBLIC_MP_PUBLIC_KEY` no
  processo = `false` (booleano, sem ler `.env*`). Adjudicação: **H1** — o `security.js` real
  (build prévia do `.next` do harness) sobrescreveu/invalidou o stub de `MP_DEVICE_SESSION_ID`
  antes do submit; **sem afirmar** H1a (valor divergente) nem H1b (valor fora do regex), pois o
  valor real escrito pelo script externo não foi observado. Correção spec-only: `cy.intercept`
  de `**/v2/security.js*` antes do `cy.visit` devolvendo script que fixa
  `MP_DEVICE_SESSION_ID = 'e2e_meli_session_2026'`, mantendo `onBeforeLoad`/`stubMercadoPagoSdk`
  e a asserção literal; **nenhum arquivo de produto MP tocado** (sem lane §7.9, sem relaxar
  ADR-0066). Reexecução: exit `0`, `checkout.cy.js` **6/6**, `design_responsive_a11y.cy.js` **6/6**
  nos 4 viewports.
- **Revisão final (@oracle): APROVADO COM RESSALVAS** — nenhuma correção de código; ressalvas
  apenas documentais (este §9 e os `PROJECT_*`/`CHANGELOG`, atualizados nesta sessão). Focados
  reexecutados pelo @oracle: **13/13 suítes, 206/206 testes**, `review_code` 0 issues de
  toque/foco/teclado/aria/nome (1 `naming-conventions` pré-existente do projeto). Checklist endossa
  o padrão `::before` de hit-area (`touch-targets`).
- **Gates finais no estado consolidado (orquestrador, todos exit `0`):** `lint`; `lint:chars`
  (`897` arquivos); `knip`; `security:check-sql` (`285`); `security:check-credentials` (`120`);
  `lint:workflows`; `build`; `npm run test:coverage:log` — **280/280 suítes / 2.812/2.812 testes**
  (+16 sobre `2.796`, sem suíte nova), `6/6` snapshots, `0` skipped, cobertura global
  **`98,39% Stmts/Lines | 90,81% Branch | 97,70% Funcs`**; `test:check-console-noise` com **zero
  ruído**; `check-db-suites-ran.js --mode=jsdom` (`280/280`, sem skips).
- **Docs sincronizados nesta sessão:** este plano (§9), `PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md`
  (§9.1/§9.6/§9.7/§9.8 resolvidos; §11 atualizado), `CHANGELOG.md` (`[Não publicado]` →
  `Corrigido`, entrada no topo), `PROJECT_components.md` (Input/Select/IntegrityCheck/UrlField/
  AdminSales/AdminDashboard, `:307` → "após linha 219", `wc -l` reconciliado), `PROJECT_tests.md`
  (acréscimo datado `2.796 → 2.812`, suítes `280`, `295 *.test.js` mantidos) e `PROJECT_cypress.md`
  (intercept de `security.js`; 6 cenários / 53 total inalterados). Sem ADR, sem `ARQUITETURA_*`,
  sem `design-system/`, sem `variables.css` (conformidade, não estrutural).
- **Pendências que permanecem registradas:** §7 (PR-05 administrativo `.clearSearchButton`/
  `.searchClearButton` <44px; a11y do `<label htmlFor>` → combobox custom do `Select`; colisão
  `clearable + rightAddon` no `Input`) — nenhuma bloqueia esta entrega.
  **Atualização 2026-12-29:** as três foram resolvidas em
  [`PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`](PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md).
