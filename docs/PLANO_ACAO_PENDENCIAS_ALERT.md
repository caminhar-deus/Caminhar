# Plano de Ação — Pendências nomeadas do `Alert` (§7 de `PLANO_ACAO_COBERTURA_ALERT.md`)

> **Status:** revisado pelo @oracle em 2026-12-31 (APROVADO COM AJUSTES A1–A7,
> incorporados; ver §9) — pronto para execução. Diagnóstico e decisões do @designer
> em §2–§4; §10 registra o resultado medido.
> Origem: itens 1–6 e 10 do §7 de [`PLANO_ACAO_COBERTURA_ALERT.md`](PLANO_ACAO_COBERTURA_ALERT.md)
> (entrega test-only de cobertura de branches, commit `2f0c854c`, 31/12/2026), fora de
> escopo naquela entrega e aqui executados como entrega de produção — o plano anterior
> **não** é alterado (histórico datado).
> Auditoria de UI prévia do @designer (somente leitura, arquivo completo + irmãos +
> paridade Público ↔ Privado, regra anti-reincidência PR-05) incorporada em §2–§5.

## 1. Resumo executivo

Cinco pendências nomeadas do §7 do plano de cobertura do `Alert` são confirmadas no
código atual e viram correção de produção nesta entrega:

1. **Anel de foco do crítico**: `Alert.js:53-58` move o foco para o container
   (`tabIndex=0`), mas `Alert.module.css` não define `.alert:focus` — falta o par
   tokenizado do `MASTER.md` §7.
2. **`alertdialog` sem nome acessível e modalidade falsa**: `Alert.js:86-93` emite
   `role="alertdialog"` + `aria-modal="true"` sem `aria-labelledby`/`aria-label`, sem
   `aria-describedby` e sem qualquer contenção de foco — num banner **inline**, não
   num overlay. Decisão (§4): `alertdialog` **não modal** com nome acessível, sem trap.
3. **Botão de fechar sem `type="button"`** (achado PR-05): `Alert.js:102` e
   `Toast.js:128` — e, pela varredura horizontal dos irmãos, também `Modal.js:170`.
4. **Showcase sem exemplo crítico**: `pages/design-system.js:241-252` nunca demonstra
   `status="error" closable` (o ramo `alertdialog`); o exemplo entra **controlado**
   (`isOpen` inicia `false`) para não roubar o foco ao montar a página.
5. **`rgba()` literal em `Alert.module.css:180`**: tokenizar compondo
   `--alpha-ghost`; no mesmo passo corrige-se o defeito adjacente de `:169`
   (`background-color: var(--alpha-ghost)` com token numérico `0.2` — declaração
   inválida como cor, hover do `subtle` sem fundo hoje).

Consumidores internos confirmados: só barrel (`components/UI/index.js`) e showcase
(`pages/design-system.js`) para `Alert`/`Toast`; `Modal` tem consumidores
administrativos internos e o `type="button"` não muda a saída deles. **Consumidores
externos ao repositório: `NÃO DETERMINADO`** (inalcançável por inspeção do repo; as
mudanças são adições de atributos CSS/ARIA/`type` e a remoção do `aria-modal` falso,
sem remoção/renomeação de API pública).

Fora de escopo (registrados como pendências em §8): contraste AA dos variants
`solid`, `<h5>` fixo do título, foco não restaurado ao fechar, ícone de fechar inline
duplicado (§7.5 do plano anterior) e `aria-atomic` não declarado (§7.6, cosmético).

## 2. Confronto relatado × código e testes

Auditoria do @designer sobre a árvore limpa `2f0c854c` (arquivo completo tocado,
irmãos `Toast`/`Modal`/`icons`, `design-system/MASTER.md` §2/§7/§9, tokens em
`pages/styles/variables.css`, showcase e paridade Público ↔ Privado — `Alert`/`Toast`
não têm consumidor de produção em nenhum ambiente, só o showcase):

| Item (§7 do plano de cobertura) | Relato | Evidência atual | Veredito |
|---|---|---|---|
| §7.1 anel de foco | sem `.alert:focus` no `Alert.module.css` | `Alert.js:50-58,86-93`; CSS inteiro (191 linhas) sem `:focus` de container; `.closeButton:focus-visible:57-61` conforme; precedente `Login.module.css:97-101` (`.errorSummary:focus`) | **Confirmado** |
| §7.2 nome/modalidade | `alertdialog` sem nome acessível nem trap | `Alert.js:20-27` (JSDoc "modal"), `:50-51`, `:86-93`, `:98` (`<h5>` sem `id`); `Modal.js:104-109,118,139-143` é o precedente com `useId` + trap real | **Confirmado** |
| §7.3 showcase | sem exemplo crítico | `pages/design-system.js:241-252`; `error solid` sem `closable` em `:250`; `closable` só no `success` (`:244`) | **Confirmado** |
| §7.4 `rgba()` literal | `Alert.module.css:180` | `:180` literal; **e** `:169` usa `var(--alpha-ghost)` (numérico `0.2`, `variables.css:355`) como cor — declaração descartada; nenhum uso válido de `--alpha-*` como cor nem `color-mix` em CSS de produção | **Confirmado + defeito adjacente em `:169`** |
| §7.5 ícone inline | duplicado vs `AppIcon` | `Alert.js:107-109`, `Toast.js:133-135`, `Modal.js:176-179` (path análogo, não idêntico); `icons.js:153-155` tem `close` | Confirmado (dívida) — fora (§4) |
| §7.6 `aria-atomic` | não declarado; `Toast` declara | `Alert.js:86-93` sem; `Toast.js:111-117` com `"true"` | Confirmado (não é defeito) — fora (§4) |
| §7.10 `type` (PR-05) | `Alert.js:102`, `Toast.js:128` | idem; **varredura horizontal** achou também `Modal.js:170-174`; `Button.js` tem default `type='button'` e toda a família `components/UI/` restante já declara | **Confirmado + irmão `Modal.js:170`** |

Testes atuais: `Alert.test.js` (15 casos) asserta o crítico com `aria-modal="true"` e
foco (`:118-129`, **sem** cristalizar a ausência de nome — correção não quebra a
intenção) e o contrato CSS do `closeButton` por `fs.readFileSync` (`:196-206`);
`Toast.test.js:42` e `Modal.test.js:27,57,112` clicam os fechares por rótulo. Nenhum
teste cristaliza `rgba()` literal, `:169` inválido nem ausência de `type`.

Achado adjacente do @designer (fora do caso nomeado, registrado em §8): os variants
`solid` do `Alert` reprovam contraste AA para texto normal contra
`--color-text-inverse` (`solid.success` ≈ 2,4:1, `solid.warning` ≈ 2,1:1,
`solid.error` ≈ 3,6:1; `solid.info` ≈ 5,2:1 passa) — corrigir é decisão de cor de
variant, não deste escopo; o exemplo crítico novo do showcase usa o variant default.

## 3. Causa raiz

1. **Anel de foco**: o foco programático foi adicionado sem a regra CSS correspondente;
   o MASTER §7 exige `:focus` (não `:focus-visible`) para foco movido via código.
2. **`alertdialog`/`aria-modal`**: semântica de overlay copiada para um banner inline —
   sem overlay, sem `inert` no fundo e sem trap, o `aria-modal="true"` anuncia um
   modal que não existe; faltou também o nome acessível que o role exige.
3. **`type` ausente**: três `<button>` escritos à mão fora do `Button`, com o default
   HTML `submit` podendo submeter um `<form>` ancestral.
4. **Showcase**: o ramo crítico nunca foi demonstrado; adicioná-lo sem controle
   dispararia `focus()` na montagem da página (`Alert.js:53-58`).
5. **Literal/inválido**: `rgba(255,255,255,0.2)` escrito direto em vez de compor o
   token de alfa existente; e `--alpha-ghost` (número) colado como cor em `:169`.

## 4. Opções consideradas e decisão (binding do @designer)

### 4.1 Modalidade do `alertdialog` (§7.2)

| Opção | Avaliação | Veredito |
|---|---|---|
| (i) Manter `aria-modal="true"` + implementar trap de `Tab` | Prende o foco entre container e fechar numa faixa **inline** com o fundo visível/operável — hostil e contraditório com o comportamento real; `aria-modal` seguiria mentindo sobre o fundo | **Rejeitada** |
| (ii) `alertdialog` **não modal**: sem `aria-modal`, com nome acessível (`aria-labelledby` do título / `aria-label` de reserva) + `aria-describedby` + foco inicial, sem trap | A modalidade do dialog vem de `aria-modal`, não do role; dialog não modal não exige trap e o `Tab` sai naturalmente — comportamento real preservado, distinção de criticidade mantida | **Recomendada** |
| (iii) Rebaixar para `role="alert"` assertivo | Perde a distinção documentada `error`+`closable` que justifica o foco programático; anúncio assertivo bruto em todo erro fechável | **Rejeitada** (alternativa registrada se o dono quiser simplificar depois) |

### 4.2 Decisões de implementação

- **`.alert:focus`** logo após o bloco `.alert` (`Alert.module.css:2-9`), literal:
  `outline: 2px solid var(--color-focus-primary); outline-offset: 2px;`
  `box-shadow: var(--color-focus-ring);` — `:focus`, não `:focus-visible` (foco via JS
  não garante `:focus-visible`; MASTER §7 + precedente `Login.module.css:97-101`).
  Sem risco de anel duplo: container e botão nunca têm foco ao mesmo tempo. Sem token
  novo e sem exceção em `css-tokens.test.js` (a regra satisfaz o detector de foco duplo).
- **`Alert.js`**: importar `useId`; duas chamadas explícitas no padrão de
  `Modal.js:42-43` (`const titleId = useId(); const descriptionId = useId();` — A6); no
  container remover `aria-modal`, manter `aria-live`/`tabIndex` atuais e acrescentar
  `aria-labelledby={isCritical && title ? titleId : undefined}`,
  `aria-label={isCritical && !title ? 'Alerta crítico' : undefined}` e
  `aria-describedby={isCritical && children ? descriptionId : undefined}`; `id` nos
  elementos de título (`:98`) e descrição (`:99`). Sem listener de teclado/trap.
  JSDoc `:20-27` reescrito para o contrato não modal com nome acessível.
- **`type="button"`** como primeiro atributo dos fechares de `Alert.js:102`,
  `Toast.js:128` e `Modal.js:170` (varredura PR-05 completa: nenhum outro `<button>`
  sem `type` na família). Rótulos `aria-label` intactos.
- **Showcase** (`pages/design-system.js`): estado `criticalAlertOpen` (`useState(false)`)
  junto aos existentes (`:13-14`) e, ao fim do `<Stack>` de Alerts (`:240-253`), um
  `Button` "Mostrar alerta crítico" + `Alert` `error closable` **controlado**
  (`isOpen={criticalAlertOpen}`, `onClose` fecha) com o variant default — `isOpen`
  iniciando `false` é binding (nada renderiza nem foca na montagem; ao abrir, o foco
  vai ao alerta, demonstrando o ramo). Sem override em `design-system/pages/**`.
- **Hover tokenizado** (`Alert.module.css`): `:169` vira
  `background-color: color-mix(in srgb, currentColor calc(var(--alpha-ghost) * 100%), transparent);`
  (20% do `currentColor`, válido e na linha de base que o repo já assume com `:has()`);
  `:180` vira `background-color: rgb(255 255 255 / var(--alpha-ghost));` — cor final
  **idêntica** (branco 20%). Rejeitadas: token novo em `variables.css` (churn de
  canário/MASTER sem ganho) e `color-mix` com `--color-text-inverse` (troca o branco
  puro por `#fafafa` 20% — alteração visual).
- **Fora de escopo** (§7.5 ícone inline / §7.6 `aria-atomic`): mantidos como pendências
  nomeadas em §8 — migrar ícone quebraria paridade parcial com Modal/ImageLightbox sem
  defeito funcional; `role="alert"` já implica atomicidade. Sem ADR (decisão de
  componente registrada aqui; precedente dos ciclos anteriores, a confirmar no §9).

## 5. Critérios de teste

`tests/unit/components/UI/Alert.test.js` (sem cristalizar os defeitos remanescentes de §8):

1. **Atualizar** o caso crítico (`:118-129`): `getByRole('alertdialog', { name: 'Crítico' })`;
   `not.toHaveAttribute('aria-modal')` (substitui o assert atual); `aria-labelledby` =
   `id` do `<h5>`; `aria-describedby` = `id` da descrição + `toHaveAccessibleDescription`;
   demais asserts intactos (sem `alert`, sem `aria-live`, `tabindex=0`, foco).
2. **Novo**: crítico sem título → nome `'Alerta crítico'` via `aria-label`, sem
   `aria-labelledby`, com `aria-describedby` e foco.
3. **Novo**: crítico sem children → sem `aria-describedby`, nome mantido.
4. **Novo (CSS, `fs.readFileSync` ao lado de `:196-206`)**: bloco `.alert:focus` com o
   par tokenizado + `outline-offset: 2px`, com regex **ancorada em `:focus`** (não
   `:focus-visible`, para não colidir com `.closeButton:focus-visible` existente — A2);
   `.solid .closeButton:hover` com `rgb(255 255 255 / var(--alpha-ghost))`;
   `.subtle .closeButton:hover` contendo `var(--alpha-ghost)` e **não** a declaração
   nua `background-color: var(--alpha-ghost);\s*;` (A2); CSS sem `rgba(` literal.
   Regex tolerantes a espaços.
5. **Novo**: fechar com `type="button"` (crítico e não-crítico já cobertos pelos casos).
6. Manter intactos os asserts de `role="alert"` não-crítico (sem exigir nome neles).

**Matriz mínima de ramos (A7, sustenta 100% branches de `Alert.js`):**
crítico (`error`+`closable`) × título × children — (com título+children → nome por
`aria-labelledby`/`aria-describedby`, caso 1); (sem título, com children → `aria-label`
`"Alerta crítico"` + `aria-describedby`, caso 2); (com título, sem children → sem
`aria-describedby`, caso 3); não-crítico nos três sabores já cobertos (caso 4 atual);
controlado `isOpen` true/false já coberto (`:92-116`); `onBeforeClose` false/true já
coberto por `Alert.test.js:160-184` (entrega de cobertura de 31/12 — ver reconciliação
A1 no §9; o executor só confirma o verde, sem duplicar casos).

`Toast.test.js` / `Modal.test.js`: assertar `type="button"` nos fechares já exercitados
(`'Fechar notificação'` / `'Fechar modal'`), sem outro comportamento novo. Showcase sem
suíte de página (não criar): validado por `npm run build` + e2e de §6.

## 6. Execução e verificação

```bash
npx jest tests/unit/components/UI/Alert.test.js tests/unit/components/UI/Toast.test.js \
         tests/unit/components/UI/Modal.test.js
npx jest tests/unit/tests-hygiene/css-tokens.test.js \
         tests/unit/tests-hygiene/agent-docs-contract.test.js \
         tests/unit/scripts/bench-ground-truth.test.js
npm run lint && npm run lint:chars && npm run knip
npm run build
npm run test:e2e:isolated   # design_responsive_a11y nos 4 viewports (alteração visual §7.2); se o ambiente local falhar por infra, registrar e valer o CI e2e.yml pós-push
npm run test:coverage:log   # rodada final: Alert.js segue 100% (ramos novos dos aria-* cobertos pelos casos de §5) e global verde
npm run test:check-console-noise -- logs/coverage-output.log   # log local de test:coverage:log (A3; coverage-output.txt é o nome do artefato de CI no workflow)
node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log
```

Sem recalibração de bench: `variables.css`/`MASTER.md` intocados e nenhum alvo do
canário `bench-ground-truth` é tocado (`Alert`/`Toast`/`Modal` fora da lista do
`AGENTS.md` §7.1) — o teste entra só para registrar o verde. Sem mudança estrutural
(aba/seção/campo/rota): `ARQUITETURA_*` intocadas.

## 7. Documentos envolvidos (atualizados nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_PENDENCIAS_ALERT.md` (este) | diagnóstico, plano, revisão (§9) e resultado medido (§10) |
| `components/UI/Alert.js`, `Alert.module.css`, `Toast.js`, `Modal.js`, `pages/design-system.js` | implementação de §4 |
| `tests/unit/components/UI/{Alert,Toast,Modal}.test.js` | casos de §5 |
| `docs/PROJECT_components.md` | §6.7 `Alert.js` (**substituir** o contrato "alertdialog crítico com `aria-modal=\"true\"`" pelo "alertdialog não modal, nome acessível (`aria-labelledby`/`aria-label`), `aria-describedby` quando houver descrição, sem `aria-modal`, sem trap" + `useId` + `.alert:focus` + `type="button"` — A4/A7), §6.6 `Toast.js` e §6.5 `Modal.js` (`type="button"`), `wc -l` real pós-edição dos três componentes, cabeçalho datado |
| `docs/PROJECT_tests.md` | linhas `Alert.test.js`/`Toast.test.js`/`Modal.test.js` + acréscimo datado com contagens reconciliadas pós-execução |
| `CHANGELOG.md` (`## [Não publicado]` → `### Corrigido`) | entrada única de correção de a11y/higiene, sem Run IDs pós-CI (`AGENTS.md` §7.6) |
| `docs/PLANO_ACAO_COBERTURA_ALERT.md`, `docs/retorno_da_semana.md` | **não alterar** (históricos datados) |
| `design-system/**`, `pages/styles/variables.css`, `docs/ARQUITETURA_*.md`, `docs/adr/**` | **sem alteração** — sem token novo, sem mudança estrutural, sem decisão de arquitetura nova (sem ADR; confirmar no §9) |

## 8. Riscos e pendências fora de escopo

1. **Consumidores externos ao repositório: `NÃO DETERMINADO`** — internos confirmados
   (barrel + showcase; `Modal` em consumidores administrativos sem mudança de saída).
   As mudanças são aditivas (`aria-labelledby/label/describedby`, `id`s, `type`,
   `:focus`, tokenização com cor idêntica no solid) exceto a retirada do
   `aria-modal="true"` falso; nenhum consumidor quebra por assinatura.
2. **Contraste AA dos variants `solid`** (`success` ≈ 2,4:1, `warning` ≈ 2,1:1,
   `error` ≈ 3,6:1 contra `--color-text-inverse`): exige decisão de cor de variant;
   fora desta entrega (o showcase novo não usa `solid`).
3. **Hierarquia de heading**: título do `Alert` é `<h5>` fixo (`Alert.js:98`) —
   pré-existente; sem ação.
4. **Foco não restaurado** ao fechar o crítico (`Alert.js:60-69`) — pré-existente em
   banner não modal; sem ação.
5. **Ícone de fechar inline duplicado** (§7.5 do plano anterior): dívida nomeada;
   migração exige varredura de todos os SVGs de fechar (Alert/Toast/Modal/ImageLightbox).
6. **`aria-atomic` não declarado** (§7.6 do plano anterior): cosmético, `role="alert"`
   já implica atomicidade; sem ação.
7. **`rgba()` literal em outros CSS da família** (`Badge`, `Button`, `Modal`,
   `ImageLightbox`, `Spinner`): fora da pendência nomeada (`Alert.module.css:180`);
   entrega própria se desejado.
8. **Hover do `subtle` muda de aparência por construção**: hoje a declaração é
   inválida (sem fundo); com `color-mix` a 20% de `currentColor` o hover passa a
   pintar — mudança deliberada e mínima, coerente com a intenção original do `:169`.
9. **Foco no showcase ao abrir/fechar o crítico (A5)**: clicar "Mostrar alerta
   crítico" move o foco ao alerta (esperado — demonstra o ramo); ao fechar, o foco
   não é restaurado (§8.4) e cai no `body` — consequência menor, só no showcase,
   aceitável e não deve ser lida como regressão na conferência manual.
10. **`useId`×SSR/hidratação (A6)**: risco baixo — `useId` é estável para SSR no
    React 19/Next 16 (precedente `Modal.js:42-43` em produção); nenhum aviso de
    hidratação é esperado, mas o `npm run build` de §6 é a prova.

> **Nota de encerramento (`02/01/2027`):** as pendências nomeadas desta seção para [`Alert.js`](../components/UI/Alert.js) e irmãos `components/UI/` (item 2: contraste AA `solid` em [`Alert.module.css`](../components/UI/Alert.module.css); item 3: `<h5>` → `titleAs = 'div'`; item 4: restauração segura de foco via `previousFocusRef`; item 5: unificação do ícone de fechar em `AppIcon`; item 7: eliminação integral de `rgba()` literal nos CSS Modules de `components/UI/`) foram **resolvidas em `02/01/2027`** em [`PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md`](PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md) (permanecendo fora de escopo apenas `aria-atomic` cosmético do item 6 e variants `solid` de `Button`/`Badge`).

## 9. Revisão do plano (2026-12-31, antes da execução)

- **@oracle: APROVADO COM AJUSTES (A1–A7, incorporados acima).** Confirmados: decisão
  (ii) não modal (precedente `Modal.js:104-121,139-156`); `Modal.js:170` entra pelo
  PR-05; defeito `:169` no mesmo passo; §7.5/§7.6 fora com justificativa; sem ADR e
  sem tocar `ARQUITETURA_*`/`MASTER.md`/`variables.css`. Ajustes: (A2) regex CSS
  ancorada em `.alert:focus` + negação da declaração nua; (A3) console-noise local em
  `logs/coverage-output.log`; (A4) `PROJECT_components.md` §6.7 substitui explicitamente
  o contrato `aria-modal="true"`; (A5) nota de foco do showcase (§8.9); (A6) duas
  chamadas `useId()` explícitas (§4.2) + nota SSR (§8.10); (A7) matriz mínima de ramos
  crítico×título×children×controlado no §5.
- **Reconciliação A1 (orquestrador):** o ajuste pedia casos de `onBeforeClose`
  "descoberto" com base no `BRDA:61,24` da baseline pré-cobertura — mas a entrega de
  31/12 já os adicionou (`Alert.test.js:160-184`, veto `false` e liberação `true`,
  `Alert.js` a 100% branches). Logo A1 fica satisfeito pela prova existente (entra na
  matriz do §5 como cobertura confirmada, sem duplicar casos); a rodada de §6
  reconfirma `Alert.js` em 100% com os ramos novos dos `aria-*`.

## 10. Resultado (medido em 2026-12-31)

- **Implementação (@fixer, exatamente §4/§5):** `Alert.js` 117→122 linhas (`useId` ×2,
  `alertdialog` não modal com `aria-labelledby`/`aria-label`/`aria-describedby`, sem
  `aria-modal`/trap, JSDoc reescrito, `type="button"`); `Alert.module.css` 191→197
  (`.alert:focus` tokenizado; hovers com `--alpha-ghost` — `:169` inválido corrigido
  com `color-mix` e `:180` sem `rgba(` literal); `Toast.js` 184→185 e `Modal.js`
  214→215 (`type="button"`, PR-05); showcase com exemplo crítico controlado
  (`criticalAlertOpen` inicia `false`). Diff reconciliado linha a linha pelo
  orquestrador (8 arquivos, sem desvio; único ajuste próprio: nome do caso crítico
  em `Alert.test.js`).
- **Testes:** `Alert.test.js` `15 → 17` casos (crítico atualizado para o contrato não
  modal + sem título + sem children + CSS `.alert:focus`/hovers/sem `rgba(`);
  asserts de `type="button"` em `Toast.test.js`/`Modal.test.js` sem caso novo;
  `onBeforeClose` segue coberto pelos casos de 31/12 (matriz A7).
- **Gates (exit `0` em todos):** focadas Alert/Toast/Modal `38/38`; higiene
  (`css-tokens` `23/23`, `agent-docs-contract`, `bench-ground-truth`); `lint`,
  `lint:chars`, `knip`, `security:check-sql` (285 arquivos),
  `security:check-credentials` (120), `lint:workflows`, `build`;
  `test:e2e:isolated` **53/53** (`design_responsive_a11y.cy.js` 6/6 nos 4 viewports);
  suíte completa `npm run test:coverage:log`: **280/280 suítes, 2.920 testes**
  (antes 2.918), `0` skipped, global `98,39% Stmts/Lines | 91,01% Branch |
  97,83% Funcs`, **`Alert.js` 100% em todas as métricas**
  (`logs/coverage-output.log:72`); console-noise local `0` ruídos (em
  `logs/coverage-output.log`, A3) e `check-db-suites-ran --mode=jsdom` 280/280.
- **Docs atualizados:** este plano, `PROJECT_components.md` (cabeçalho + §6.5/§6.6/
  §6.7/§6.14 com `wc -l` reais), `PROJECT_tests.md` (linhas Alert/Modal/Toast +
  acréscimo datado `2.918 → 2.920`) e um registro em `CHANGELOG.md` `### Corrigido`,
  sem Run IDs pós-CI. Sem ADR, sem tocar `ARQUITETURA_*`/`MASTER.md`/`variables.css`
  (§7–§8); o plano de cobertura anterior permanece histórico intocado.
- **Revisão final (@oracle, Front-End-Checklist local, sem MCP remoto — arquivo
  completo + irmãos + paridade, PR-05): APROVADO COM AJUSTES somente documentais**
  (nenhum obrigatório). Confirmados: ramos do `alertdialog` não modal sem IDREF
  pendurado/nome vazio; `.alert:focus` sem anel duplo com o fechar; hovers válidos;
  zero `<button>` sem `type` na família; testes provam contrato (nome acessível,
  `aria-describedby`, CSS ancorado) sem tautologia; showcase controlado sem roubo de
  foco na montagem; contagens/`wc -l`/contrato nos docs batem; pendências §8
  corretamente fora. Ajuste aplicado: nota histórica de `PROJECT_tests.md:750`
  rotulada como contrato de então (suplantado pelo acréscimo seguinte), e
  `agent-docs-contract`/`lint:chars` revalidados após o ajuste.
