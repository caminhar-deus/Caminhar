# Plano de Ação — Cobertura de `components/UI/Alert.js` (Branch `64%` → acima de `80%`)

> **Status:** concluído e executado em 2026-12-31 (test-only; sem mudança de produção,
> visual ou de contrato). Resultado medido em §9.
> Precedentes diretos: [`PLANO_ACAO_COBERTURA_GRID.md`](PLANO_ACAO_COBERTURA_GRID.md)
> (30/12/2026) e [`PLANO_ACAO_COBERTURA_ICONS.md`](PLANO_ACAO_COBERTURA_ICONS.md)
> (28/12/2026) — entrega test-only, sem mudança de produção, visual ou de contrato.
> Auditoria de UI prévia do @designer (somente leitura, arquivo completo + irmãos +
> paridade Público ↔ Privado) incorporada em §2, §4 e §7.

## 1. Resumo executivo

O comando `npm run test:coverage:log` (saída em `logs/coverage-output.log:4184`)
reporta para `components/UI/Alert.js` a linha **`94.87 | 64 | 100 | 94.87 | 55-57,62-64`**
(stmts | branch | funcs | lines | linhas descobertas), conforme o consolidado histórico
em `docs/retorno_da_semana.md:207` (auditoria de 24/12/2026, números da época:
`94,73 | 60,86 | 100`, linhas `54-56,61-63` antes da renumeração atual).

Confronto com os artefatos vigentes reproduz o relato exatamente — a rodada isolada da
suíte dedicada (`Alert.test.js` com `--collectCoverageFrom='components/UI/Alert.js'`,
exit `0`) produziu a mesma linha `94.87 | 64 | 100 | 94.87` e os mesmos branches zerados
do log completo (nenhum consumidor preenche a lacuna fora da suíte):

| Métrica | Relatado (log completo) | Medido isolado (`lcov.info`) |
|---|---|---|
| Statements / Lines | `94,87%` | `94,87%` (`LF:117`, `LH:111` — `6` linhas descobertas) |
| Functions | `100%` | `100%` (`FNF:2`, `FNH:2`) |
| **Branches** | **`64%`** | **`64%` (`BRF:25`, `BRH:16`)** |
| Linhas descobertas | `55-57,62-64` | idêntico (`DA:55,0` … `DA:64,0`) |

Nota de proveniência: a citação `logs/coverage-output.log:4184` é do baseline
pré-execução — a rodada final de §5 regravará esse log (e `coverage/`), sem invalidar
o diagnóstico acima.

Logo, **a porcentagem baixa a atacar é a métrica Branch (`64%`)** — statements/lines já
estão em `94,87%` e functions em `100%`. Com `BRF:25`, superar `80%` exige ao menos
`21/25` (`84%`); o objetivo deste plano é levar Branch a **≥96%** (projeção `24/25` ou
`25/25`, §4) e lines a `117/117`, acima da meta de `80%` em todas as métricas, **sem
tocar no código de produção** (test-only, como nos precedentes de `Grid.js`/`icons.js`).

## 2. Causa raiz

Os `9` branches com `0` execuções no `lcov` (confirmados no `branchMap` JSON do
isolado) e as `6` linhas descobertas mapeiam para caminhos públicos documentados no
JSDoc (`Alert.js:15-27`) que nenhum teste — nem consumidor — exercita:

| Branch zerado | Linha(s) | Prop / caminho nunca exercitado |
|---|---|---|
| `BRDA:47,1,0,0` | `47` (`isControlled ? controlledIsOpen : …`) | `isOpen` controlado: o arm `controlledIsOpen` nunca é tomado (ninguém passa `isOpen`) |
| `BRDA:51,3,0,0` | `51` (`isCritical ? 'alertdialog' : 'alert'`) | Crítico = `status="error"` + `closable` (`Alert.js:50`): nunca renderizado |
| `BRDA:90,10,0,0` | `90` (`aria-live` undefined no crítico) | mesmo render crítico |
| `BRDA:91,12,0,0` | `91` (`aria-modal=true` no crítico) | mesmo render crítico |
| `BRDA:92,14,0,0` | `92` (`tabIndex=0` no crítico) | mesmo render crítico |
| `BRDA:54,20,0,0` / `54,21,0,0` / `54,22,0,0` | `54-57` (`isCritical && isVisible && alertRef.current` → `focus()`) | foco programático do alerta crítico (linhas `55-57` com `DA:…,0`) nunca executado |
| `BRDA:61,24,0,0` | `61-64` (`if (onBeforeClose) { … if (shouldClose === false) return; }`) | `onBeforeClose` nunca passado (linhas `62-64` com `DA:…,0`) |

A suíte dedicada (`tests/unit/components/UI/Alert.test.js`, `6` casos) exercita bem o
resto: variantes `info/success/warning/error` (ícones), ícone customizado, fechamento
não-controlado com `onClose`, fallback `info` para status herdado de protótipo
(`constructor`/`__proto__`, sem `console.error`), precedência do prop `icon` e ausência
de classe-lixo via `utils/cssClass.js`. Mas ela nunca renderiza com `isOpen`, com
`error`+`closable` ou com `onBeforeClose` — e nenhum consumidor preenche a lacuna: os
únicos usos são o barrel `components/UI/index.js:16` (export) e o showcase
`pages/design-system.js:241-252` (quatro instâncias, nenhuma crítica — `error` em `:250`
vem sem `closable`). Não há consumidor no Privado (`components/Admin/**`, `pages/admin/**`
sem import de `Alert`, confirmado na auditoria do @designer): o contrato é o do
componente compartilhado, válido para os dois ambientes. Trata-se de API pública
documentada no JSDoc (`Alert.js:15-16,20-27`) **órfã de prova**: qualquer regressão
nesses caminhos (role dinâmico, foco, veto de fechamento, modo controlado) passa
despercebida (não há gate por arquivo para `Alert.js` — grep em `jest.config.js`/
`jest.config.base.js` sem ocorrências; só o agregado global, travado por
`jest-config.test.js:114`).

Limitações de observação em jsdom: o `styleMock` não mapeia as classes do
`Alert.module.css`, então classes dinâmicas (`status`/`variant`/`closable`) resolvem
para `undefined`/identidade conforme o mock e não são assertáveis por nome de classe —
a prova é por atributos ARIA (`role`, `aria-live`, `aria-modal`, `tabIndex`), foco
(`toHaveFocus()` funciona com `tabIndex=0` em jsdom) e presença/ausência no DOM. O
contrato estático do CSS do botão fechar (alvo 44px + anel `:focus-visible`) é provado
por leitura direta do `.css` com `fs.readFileSync`, padrão já usado pelo irmão
`Toast.test.js` (teste "CSS do closeButton garante alvo 44px…").

## 3. Opções consideradas

### Opção A — Ampliar a suíte existente `Alert.test.js` com os casos §4 (recomendada)

A suíte já existe: acrescentar casos de contrato ao mesmo arquivo, provando os caminhos
órfãos pelos atributos e pelo DOM que o jsdom expõe. O percentual sobe como consequência
do contrato provado — não como alvo isolado.

- **Prós:** origem da cobertura rastreável na suíte única do componente; zero arquivo
  novo; padrão idêntico ao dos `6` casos atuais e ao irmão `Toast.test.js`.
- **Contras:** nenhum relevante além do crescimento da suíte (`6 → 15` casos projetados).

### Opção B — Suíte separada só para os caminhos órfãos (rejeitada)

Fragmentaria o contrato de um único componente em dois arquivos, contra a convenção de
`1` suíte por componente em `tests/unit/components/UI/`.

### Opção C — Adicionar gate por arquivo em `jest.config.js` (rejeitada nesta entrega)

`'components/UI/Alert.js': { branches: 80, … }` impediria regressão silenciosa, porém:
(i) `tests/unit/tests-hygiene/jest-config.test.js:114-116` trava a lista exata das
chaves de `coverageThreshold` — exigiria editar esse teste, `docs/PROJECT_raiz.md` e
`AGENTS.md` §7.1 (hoje `16` módulos com gate por arquivo); (ii) com o provedor atual, o
total de branches (`BRF`) pode mudar em upgrades de Node/Babel (precedente `Grid.js`:
baseline `BRF:15` → final `BRF:23`), e um ratchet sobre `25` branches ficaria frágil;
(iii) a meta do dono é a porcentagem real do arquivo, não um novo gate. Se um dia for
adotado, cabe ADR no estilo do `ADR-0060` (precedente idêntico na Opção C do
[`PLANO_ACAO_COBERTURA_GRID.md`](PLANO_ACAO_COBERTURA_GRID.md) §3).

### Opção D — Aceitar os `64%` (rejeitada)

O arquivo não reprova gate algum (sem chave própria; o agregado global exige bem menos),
mas `alertdialog`+foco, modo controlado e `onBeforeClose` são API pública documentada
sem nenhuma prova — mantê-los sem teste convida regressão silenciosa exatamente nos
caminhos de acessibilidade do componente.

### Opção E — Simplificar `Alert.js` removendo a superfície órfã (rejeitada / fora de escopo)

Nenhum defeito comprovado nos caminhos cobertos (o @designer confirmou conformidade com
o JSDoc `Alert.js:20-27`); os gaps reais de a11y/CSS são melhorias de produção nomeadas
em §7, não remoção de API. Mexer em produção para "caçar percentual" inverteria a ordem
certa — primeiro prova-se o contrato.

## 4. Critérios de teste (casos novos em `Alert.test.js`)

Novos casos, no estilo dos atuais (nomes em pt-BR, `@jest/globals` + Testing Library).
**Guardas do @designer (não cristalizar defeitos §7):** não assertar ausência de
`aria-label`/`aria-labelledby` no `alertdialog` nem estilo de foco `.alert:focus` — só o
contrato vigente documentado no JSDoc.

1. `deve respeitar o modo controlado: isOpen alterna a visibilidade sem estado interno` —
   **vira `47,1`**: `rerender` com `isOpen={true}` (renderiza título/conteúdo) →
   `isOpen={false}` (`container` vazio); e o render inverso.
2. `fechar no modo controlado chama onClose mas mantém o alerta até o pai fechar` —
   `isOpen closable onClose`: clique em "Fechar alerta" → `onClose` 1× e alerta
   **permanece** no DOM (prova o arm `!isControlled` falso de `Alert.js:65`); `rerender`
   com `isOpen={false}` → some.
3. `alerta crítico (error + closable) usa alertdialog, aria-modal, tabindex e recebe foco` —
   **vira `51,3`, `90,10`, `91,12`, `92,14`, `54,20/21/22` (linhas `55-57`)**:
   `getByRole('alertdialog')` com título/conteúdo, `queryByRole('alert')` nulo,
   `aria-live` ausente, `aria-modal="true"`, `tabIndex=0`, `toHaveFocus()`.
4. `error sem closable e success com closable não são críticos (role alert)` — fecha o
   `&&` de `Alert.js:50` pelos dois lados; `info` não-crítico: `role="alert"`,
   `aria-live="polite"`, sem `aria-modal`/`tabIndex`,
   `expect(screen.getByRole('alert')).not.toHaveFocus()` (contraste com o caso 3; prova
   dos arms não-críticos de `90-92`/`54`).
5. `alerta crítico controlado invisível não renderiza nem lança` — `error closable
   isOpen={false}`: nada no DOM, sem exceção (arm `isVisible` falso de `Alert.js:54`).
6. `onBeforeClose retornando false cancela o fechamento e não chama onClose` —
   **vira `61,24` (linhas `62-64`)**: `<Alert closable onBeforeClose={…false}>`, clique em
   "Fechar alerta" → `onBeforeClose` chamado 1×, `onClose` não chamado, alerta permanece.
7. `onBeforeClose permitindo (true) fecha e chama onClose no modo não-controlado` —
   `<Alert closable onBeforeClose={…true} onClose={fn}>`, clique → `onClose` 1×, alerta
   removido. (Cobre o fallthrough de `Alert.js:63`.)
8. `fechar sem onClose não lança e oculta o alerta não-controlado` — `<Alert closable>`
   sem `onClose`/`onBeforeClose`: clique remove sem erro (arm nulo do `onClose?.()` de
   `Alert.js:68`).
9. `CSS do closeButton garante alvo 44px e anel de foco (:focus-visible)` — leitura de
   `Alert.module.css` via `fs.readFileSync` (padrão do irmão `Toast.test.js`, **mas com
   asserções adaptadas ao Alert**): `.closeButton` com `min-width: 44px` e
   `min-height: 44px` (literais, `:45-46` — **não** `var(--spacing-11)` do Toast);
   `.closeButton:focus-visible` com `outline: 2px solid var(--color-focus-primary)` +
   `box-shadow: var(--color-focus-ring)`. **Não** assertar `:has(.closeButton)` (o Alert
   usa `.closable { padding-right: var(--spacing-10) }`, `:184-186`) nem `.alert:focus`
   (inexistente — pendência §7.1).

Matriz de efeito (**projeção**): hoje `BRH=16/25`. Os casos 1–2 atingem `47`; o caso 3
atinge `51`, `90`, `91`, `92` e o caminho verdadeiro da cadeia de `54`; o caso 5 cobre o
ramo crítico-invisível de `54`/`47`; o caso 6 atinge `61` → projeção
`BRH=24/25 a 25/25` (**96–100%** em Branch; o arm residual, se houver, é o
`alertRef.current` falso de `Alert.js:54`, inalcançável em render normal) e as linhas
`55-57,62-64` somem → `LH=117/117 = 100%` em Lines/Statements, Functions já `100%`.
Ressalva: a rodada completa pode registrar `BRDA` extras não visíveis no isolado
(precedente `PLANO_ACAO_COBERTURA_GRID.md` §9: isolado `BRF:15` → completo `BRF:23`);
§9 reconcilia `BRF/BRH/LF/LH` contra `logs/coverage-output.log` + `coverage/lcov.info`
da rodada final, sem replicar cegamente `25/25`. Os casos 4, 5, 7, 8, 9 provam contrato
(contraste não-crítico, veto liberado, handler ausente, CSS) e protegem contra
regressões que o `BRDA` atual nem conta. Tudo sem tocar em `Alert.js`,
`Alert.module.css` ou `design-system/`.

## 5. Execução e verificação

```bash
# 1) Suíte dedicada verde, sem cobertura
npx jest tests/unit/components/UI/Alert.test.js

# 2) Isolado (não sobrescreve o coverage/ do repositório); esperado: Alert.js ≥96% Branch, 100% Lines
npx jest tests/unit/components/UI/Alert.test.js --coverage \
  --coverageDirectory=/tmp/opencode/cov-alert \
  --collectCoverageFrom='components/UI/Alert.js' \
  --coverageReporters=text --coverageReporters=lcov --coverageThreshold='{}'

# 3) Suíte completa + gates (rodada final; gate canônico de AGENTS.md §7.1/§7.8)
npm run test:coverage:log
npm run test:check-console-noise -- coverage-output.txt
node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log
npm run lint && npm run lint:chars && npm run knip
npx jest tests/unit/tests-hygiene/agent-docs-contract.test.js \
         tests/unit/tests-hygiene/jest-config.test.js \
         tests/unit/tests-hygiene/css-tokens.test.js \
         tests/unit/scripts/bench-ground-truth.test.js
```

Nota de artefatos (A5): localmente, `npm run test:coverage:log` grava
`logs/coverage-output.log` (diagnóstico/leitura humana, usado pelo
`check-db-suites-ran`); `coverage-output.txt` é o nome do artefato de CI passado ao
`test:check-console-noise` no workflow — a checagem local do ruído lê o `.log`.

Sem recalibração de bench: `Alert.js`/`Alert.test.js` não estão entre os alvos do
canário `bench-ground-truth.test.js` (`AGENTS.md` §7.1) — conferido por grep nos
instrumentos ativos (`scripts/bench/ground-truth.js`, `scripts/bench/papeis/*.md`,
`scripts/bench/orchestrator/*.md`): zero ocorrências de `Alert` nos instrumentos
(os hits em `scripts/bench/papeis/resultados/*.ndjson` são transcrições históricas de
sessões, não instrumentos). O teste do canário entra no bloco final acima só para
registrar o verde. E2E `design_responsive_a11y.cy.js` não se aplica: entrega test-only,
sem alteração visual/responsiva (`AGENTS.md` §7.2).

## 6. Documentos envolvidos (atualizados nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_COBERTURA_ALERT.md` (este) | diagnóstico, plano, revisão (§8) e resultado medido (§9) |
| `tests/unit/components/UI/Alert.test.js` | `+9` casos (§4), sem tocar em produção |
| `CHANGELOG.md` (`## [Não publicado]` → `### Adicionado`) | entrada test-only curta: `Alert.js` Branch `64% → ≥96%` (reconciliação do `BRF` em §9), sem Run IDs pós-CI (`AGENTS.md` §7.6). Não há bug corrigido — logo não vai em `### Corrigido` (precedentes `Grid.js`/`icons.js`) |
| `docs/PROJECT_tests.md` | descrição da linha `Alert.test.js` (§5, linha 391) ampliada + acréscimo datado reconciliando as contagens correntes: nenhuma suíte/arquivo novo (físicas inalteradas), suítes mantidas, testes `+9` — valores finais conferidos na rodada completa de §5 |
| `docs/PROJECT_components.md` §6.7 + cabeçalho | §6.7 já é factual (117 linhas, role dinâmico, `onBeforeClose`, guards); acrescentar só a cláusula datada de cobertura junto a `Alert.js` e o ponteiro no cabeçalho, sem reescrever o inventário |
| `docs/retorno_da_semana.md:207` | **não alterar** — tabela histórica datada de 24/12/2026, correta para aquele snapshot (precedente `PLANO_ACAO_COBERTURA_GRID.md` §6) |
| `docs/ARQUITETURA_*.md`, `design-system/**`, `AGENTS.md`, `jest.config.js`, `tests/unit/tests-hygiene/jest-config.test.js`, `scripts/bench/**`, `docs/adr/**` | **sem alteração** — sem mudança estrutural, visual, de comportamento, de gate ou decisão de arquitetura (logo, sem ADR). As pendências de a11y/CSS de §7 ficam nomeadas aqui, não nas arquiteturas |
| `logs/coverage-output.log`, `coverage/` | regravados pela rodada final de §5 (artefatos de medição, não documentos editados à mão) |

## 7. Riscos e pendências fora de escopo

1. **Sem anel de foco tokenizado no alerta crítico (pendência do @designer):**
   `Alert.js:54-57` move o foco para a `div` com `tabIndex=0`, mas `Alert.module.css`
   não tem regra `.alert:focus` com o par `outline: 2px solid var(--color-focus-primary)`
   + `box-shadow: var(--color-focus-ring)` exigido pelo `MASTER.md` §7 para foco movido
   via código (precedente `Login.module.css` `.errorSummary:focus`). Hoje vale o outline
   padrão do navegador. Pendência de UI/CSS — os testes novos assertam só o foco JS.
2. **`role="alertdialog"` sem nome acessível e sem trap de foco (pendência do
   @designer):** `Alert.js:86-93` não associa `aria-labelledby` ao título (`h5` de
   `Alert.js:98`, sem `id`) nem `aria-label`; sem `title`, não há candidato a rótulo.
   `aria-modal="true"` sem contenção de `Tab` anuncia modal que não se comporta como um.
   O contrato vigente (JSDoc `Alert.js:21-27`) precisa de revisão de design/ADR antes de
   qualquer correção — os testes assertam o contrato atual sem cristalizar a ausência de
   nome (correção futura não deve quebrar a suíte).
3. **Showcase sem exemplo crítico:** `pages/design-system.js:241-252` não demonstra
   `status="error" closable` (`alertdialog`); o caso 3 de §4 vira a única prova do caminho.
   Documentação/design — fora do escopo test-only.
4. **Token literal no CSS:** `Alert.module.css:180` usa `rgba(255, 255, 255, 0.2)` no
   hover do botão fechar (variant solid), contra o `MASTER.md` §2/§9 (há `--alpha-ghost`
   em uso no mesmo arquivo). Gravidade baixa; não tocar nesta entrega.
5. **Ícone de fechar inline duplicado:** `Alert.js:107-109` repete o `path` de
   `Toast.js` em vez de `AppIcon` (preferência do `MASTER.md` §7). Paridade entre irmãos
   existe (ambos inline); dívida menor registrada, sem ação.
6. **`aria-atomic` não declarado em `Alert.js:90-92`** — `role="alert"` já implica
   atomicidade, então não é defeito; divergência cosmética com `Toast.js` (que declara).
   Sem ação.
7. **Latência do `BRF` no V8:** upgrades de Node/Babel podem mudar a contabilidade de
   branches (precedente `Grid.js` §9); por isso a Opção C (gate por arquivo) foi
   rejeitada (§3) e §9 reconcilia o `BRF` final em vez de projetar `25/25` como fato.
   O arm `alertRef.current` falso de `Alert.js:54` é inalcançável em render normal —
   se permanecer zerado, o teto é `24/25 = 96%`, ainda acima da meta.
8. **Consumidores externos ao repositório: `NÃO DETERMINADO`** — dentro do projeto só
   barrel + showcase usam `Alert`; a suíte nova fixa o contrato público documentado
   (JSDoc) sem alterar comportamento, então nenhum consumidor, interno ou externo, muda
   de saída. Remover `isOpen`/`onBeforeClose`/crítico seria decisão de produção do dono.
9. **Front-End-Checklist:** a revisão final do @oracle usa a skill local e os guardrails
   do `MASTER.md` (arquivo completo + irmãos + paridade Público ↔ Privado, regra
   anti-reincidência `PR-05`), **sem** `review_code`/`audit_url` remotos — entrega
   test-only, sem código sensível, e o MCP remoto só entra com aprovação do dono
   (`AGENTS.md` §5). Nenhuma violação de produção será "corrigida" aqui: achados viram
   pendências nomeadas (§7.1–§7.6 já nasceram assim).
10. **Botão de fechar sem `type="button"` (achado PR-05 da revisão final):**
    `Alert.js:102` e o irmão `Toast.js:128` renderizam `<button>` sem `type` — o
    default HTML é `submit`, podendo submeter um `<form>` ao clicar "Fechar alerta"/
    "Fechar notificação" (gravidade baixa; média se o componente for usado dentro de
    formulário). Não cristalizado pelos testes novos; corrigir em entrega de produção
    futura com prova em `Alert.test.js`/`Toast.test.js`.

## 8. Revisão do plano (2026-12-31, antes da execução)

- **@oracle: APROVADO COM AJUSTES (A1–A5, incorporados acima).** O baseline foi
  reproduzido independentemente (`/tmp/opencode/cov-alert`, exit `0`, `6 passed`):
  mesma linha `94.87 | 64 | 100 | 94.87 | 55-57,62-64`, mesmas contagens
  (`LF:117/LH:111`, `FNF:2/FNH:2`, `BRF:25/BRH:16`) e os mesmos 9 `BRDA` zerados.
  Ajustes: (A1) caso 9 adaptado ao CSS real do Alert — `min-width/min-height: 44px`
  literais (`Alert.module.css:45-46`) e `.closable` com `padding-right:
  var(--spacing-10)` (`:184-186`), sem copiar `var(--spacing-11)`/`:has()` do Toast;
  (A2) caso 4 com asserção de foco inequívoca (`getByRole('alert')` `not.toHaveFocus()`);
  (A3) `closable` explicitado nos casos 6–8; (A4) matriz lê o caso 5 como ramo
  crítico-invisível de `54`/`47`, não só o caso 3; (A5) nota de artefatos §5 com redação
  corrigida pelo orquestrador (o texto sugerido dizia que `test:coverage:log` grava
  `coverage-output.txt`; na verdade grava `logs/coverage-output.log` — ver
  `package.json:47`/`run-with-log.js` — e `coverage-output.txt` é o nome do artefato de
  CI). Confirmados: §3 (gate travado por `jest-config.test.js:114-116`), §6 (sem ADR,
  `retorno_da_semana.md:207` histórico intocado, CHANGELOG em `### Adicionado`) e §7
  (pendências reais no código/CSS, sem correção de produção nesta entrega).

## 9. Resultado (medido em 2026-12-31)

- **Suíte ampliada:** `tests/unit/components/UI/Alert.test.js` com `15` casos (`6 → 15`,
  `+9` de §4), sem tocar em produção. Focada: `15/15` verdes; cobertura isolada de
  `Alert.js` em **`100 | 100 | 100 | 100`** (sem linhas descobertas).
- **Suíte completa** (`npm run test:coverage:log`, exit `0`): **280/280 suítes /
  2.918/2.918 testes** (antes `280`/`2.909`), `6/6` snapshots, `0` skipped, cobertura
  global **`98,39% Stmts/Lines | 91% Branch | 97,83% Funcs`**.
- **`Alert.js` final: `100 | 100 | 100 | 100`** em `logs/coverage-output.log:72` —
  Branch saiu de `64%` para **100%**, acima da meta de `80%` em todas as métricas. No
  `lcov` final (`coverage/lcov.info`): `LF:117/LH:117`, `FNF:2/FNH:2`,
  **`BRF:32/BRH:32`** e nenhum `BRDA` com `,0`. Nota de reconciliação (ressalva de §4):
  a projeção era `BRF:25` da baseline; com os caminhos antes mortos exercitados, o V8
  registrou `32` branches (7 records novos — `47,2`; `51,5`; `71,7`; `63,27`; `64,28`;
  `65,29`; `67,30`; `68,31` na numeração do isolado, todos > 0) — todos cobertos, então
  a conclusão (100%) é inalterada e mais forte que a projeção `24/25–25/25`.
- **Gates:** `test:check-console-noise` no log local (`logs/coverage-output.log`) `0`
  ruídos; `check-db-suites-ran.js --mode=jsdom` `280/280` sem skips; `lint`, `knip`
  verdes; higiene `agent-docs-contract` + `jest-config` + `css-tokens` +
  `bench-ground-truth`: `51/51` testes. O comando canônico com `coverage-output.txt`
  (nome do artefato de CI) não se aplica localmente — o log de `test:coverage:log` é
  `logs/coverage-output.log` (§5, nota A5).
- **Revisão final (@oracle, mesma sessão, skill local + guardrails do `MASTER.md`, sem
  MCP remoto): APROVADO COM AJUSTES documentais** — casos provam contrato pelas
  observáveis do JSDoc (não tautologias), nenhum defeito cristalizado (§7.1/§7.2), CSS
  adaptado ao Alert (A1 do §8) e paridade Público ↔ Privado/irmãos conferida (PR-05).
  Ajustes aplicados: (A1) pendência §7.10 nova — botão de fechar sem `type="button"`
  em `Alert.js:102`/`Toast.js:128` (default `submit` em `<form>`), fora do escopo;
  (A2) ponteiro `onClose?.()` corrigido para `Alert.js:68`. Recomendação não bloqueante
  do @oracle (assertar `outline-offset: 2px` no caso 9) — **aplicada**: suíte focada
  revalidada `15/15` e isolado `100%` (`BRF:32/BRH:32`) após o reforço.
