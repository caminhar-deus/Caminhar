# Plano de Ação — Fechamento de Dívidas Técnicas de UI/Layout e Política de `estrutura*.html` (`02/01/2027`)

- **Data:** 02/01/2027
- **Status:** Concluído e validado
- **Origem:** [`docs/melhoria_agente.md`](melhoria_agente.md) §24 item 6 (dívidas remanescentes após o fechamento de `ProductCard.test.js` em `01/01/2027`)
- **Predecessores vinculados:** [`PLANO_ACAO_PENDENCIAS_ALERT.md`](PLANO_ACAO_PENDENCIAS_ALERT.md) (§8), [`PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md`](PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md) (§9) e [`PLANO_ACAO_GRID_GUARDA_ITEM.md`](PLANO_ACAO_GRID_GUARDA_ITEM.md) (§7)
- **Decisão arquitetural vinculada:** [`ADR-0072`](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md)

---

## 1. Diagnóstico e Confronto com o Código

O confronto direto com o repositório em `02/01/2027` confirmou todas as pendências nomeadas no item 6 de `§24` em [`melhoria_agente.md`](melhoria_agente.md) e identificou pontos irmãos necessários para fechamento horizontal completo (`PR-05` de [`AGENTS.md`](../AGENTS.md) §5):

1. **[`components/UI/Alert.js`](../components/UI/Alert.js) e [`Alert.module.css`](../components/UI/Alert.module.css) (`§8` de [`PLANO_ACAO_PENDENCIAS_ALERT.md`](PLANO_ACAO_PENDENCIAS_ALERT.md)):**
   - **Contraste AA `solid`:** `.solid.success`, `.solid.warning` e `.solid.error` ficavam abaixo de `4,5:1` contra `--color-text-inverse` (`#fafafa`); apenas `.solid.info` (`--color-primary-500`) já atingia `4,95:1`.
   - **`<h5>` fixo:** o título renderizava sempre `<h5>`, arriscando inversão ou salto de heading conforme o contexto de inserção.
   - **Restauração de foco:** alertas críticos (`error` + `closable`, `role="alertdialog"`) moviam o foco para o alerta, mas não o restauravam para o acionador ao fechar ou sair do estado crítico.
   - **Ícone de fechar duplicado e irmãos `UI`:** `Alert.js`, `Toast.js`, `Modal.js`, `Input.js` e `Select.js` replicavam `<svg>` inline de fechar e `ImageLightbox.js` usava entidade `&times;` literal, embora `AppIcon` (`close`) já existisse em [`components/UI/icons.js`](../components/UI/icons.js). `Toast.js` também renderizava título fixo em `<h6>`.
   - **Literais `rgba()` em `components/UI/*.module.css`:** permaneciam `21` ocorrências literais em `Badge.module.css` (`4`), `Button.module.css` (`4`), `ImageLightbox.module.css` (`10`), `Modal.module.css` (`1`) e `Spinner.module.css` (`1`), além da ausência de guarda contínua para impedir regressão.
   - **Observação cosmética mantida sem alteração:** ausência de `aria-atomic` explícito no `Alert` não crítico (já implícito em `role="alert"`).
2. **[`components/UI/TextArea.js`](../components/UI/TextArea.js) (`§9` de [`PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md`](PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md)):**
   - `{...props}` era espalhado no fim de `<textarea>`, permitindo sobrescrever `aria-invalid`, `aria-describedby`, `maxLength` (rompendo `blockOnLimit`), `onChange`, `onKeyDown` ou substituir `value`/`defaultValue`/`disabled`. Além disso, `error={true}` sem `errorMessage` emitia `aria-describedby` apontando para um ID inexistente e `onKeyDown` do consumidor não era composto com `blockOnLimit`.
   - Seam real verificado em [`components/Admin/fields/TextAreaField.js`](../components/Admin/fields/TextAreaField.js).
3. **[`components/Layout/Grid.js`](../components/Layout/Grid.js) (`§7` de [`PLANO_ACAO_GRID_GUARDA_ITEM.md`](PLANO_ACAO_GRID_GUARDA_ITEM.md)):**
   - **A-1:** os quatro componentes (`Grid`, `Grid.Item`, `Grid.Auto`, `Grid.Responsive`) não expunham `displayName` nem `PropTypes`.
   - **A-4:** `Grid.module.css` (21 regras de `gap`/`rowGap`/`columnGap`) e o irmão [`components/Layout/Stack.module.css`](../components/Layout/Stack.module.css) (8 declarações de gap/espacamento) ainda usavam literais `0` / `rem` em vez de `var(--space-*)`.
   - **A-5:** `Grid.Responsive` e `Grid.Auto` aceitavam apenas `gap`, faltando `rowGap`, `columnGap`, `align` e `justify` presentes em `Grid` base. Havia também duplicação entre a guarda `columns` em `Grid` e `rangeClass` em `Grid.Item`.
4. **Arquivos `estrutura*.html` versionados na raiz:**
   - Os três HTMLs do `dependency-cruiser` (`estrutura.html` `10.234.625` B, `estrutura_extras.html` `17.867.655` B, `estrutura_isolados.html` `1.116.740` B) somavam **`29,22 MB`** na raiz (contra `~199 KB` dos três `estrutura*.txt`), acumularam `500` objetos blob históricos no Git (`2.120,23 MiB` descomprimidos / `12,70 MiB` comprimidos), causavam ~3.000 linhas de ruído HTML por regeneração e possuíam **0** consumidores em runtime, build, testes ou CI.

---

## 2. Plano de Ação e Revisão Pré-Execução

- **Decisão do dono sobre `estrutura*.html`:** aprovada explicitamente a **Opção 1** — parar de versionar apenas `estrutura.html`, `estrutura_extras.html` e `estrutura_isolados.html` (`git rm --cached` preservando os arquivos locais no disco e adicionando-os ao `.gitignore`), mantendo `estrutura*.txt` versionados, criando comandos sob demanda (`npm run depcruise:html:core`, `depcruise:html:extras`, `depcruise:html:isolados`), isolando-os em `scripts/bench/copia.js` e formalizando em [`ADR-0072`](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md).
- **Critérios de revisão pré-execução aplicados:**
  1. Preservar `pages/styles/variables.css`, `design-system/MASTER.md`, `AGENTS.md`, `docs/ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md`, `scripts/bench/ground-truth.js` e o canário [`tests/unit/scripts/bench-ground-truth.test.js`](../tests/unit/scripts/bench-ground-truth.test.js) sem alterações de âncoras.
  2. Tornar explícita a proteção contra chaves de protótipo em `Grid.js` (`prefixedClass` com allowlist `GAP_VALUES`/`ALIGN_VALUES`/`JUSTIFY_VALUES`) após detecção de vazamento sob `identity-obj-proxy` durante a execução.
  3. Evitar conflito de regressão visual em `Grid.Auto` e `Grid.Responsive` mantendo `rowGap`/`columnGap`/`align`/`justify` com default `undefined` (só aplicam classe quando explicitamente informados).
  4. Consolidar as frentes em um único documento temático conforme [`AGENTS.md`](../AGENTS.md) §0.2 regra 5 (`docs/PLANO_ACAO_<tema>.md`) e executar varredura horizontal `PR-05` nos irmãos de `components/UI/`, `components/Layout/` e `components/Admin/fields/TextAreaField.js`.

---

## 3. Execução Realizada por Frente

### 3.1 `Alert.js` (`§8`), irmãos de `components/UI/` e remoção de `rgba()`

- [`components/UI/Alert.js`](../components/UI/Alert.js) (`122 → 144` linhas): adicionados `ALLOWED_TITLE_TAGS` e prop `titleAs = 'div'` (substituindo `<h5>` fixo com fallback seguro contra tags inválidas/protótipo); restaurado o foco via `previousFocusRef` ao fechar ou ao deixar o estado crítico (`isCritical`), tolerando `activeElement` nulo, foco movido para fora do alerta, foco interno prévio e remoção do acionador do DOM; substituído o SVG inline de fechar por `<AppIcon name="close" size={16} />`.
- [`components/UI/Alert.module.css`](../components/UI/Alert.module.css) (`197` linhas): `.solid.success` atualizado para `--color-success-700` (`5,25:1`), `.solid.warning` para `--color-warning-700` (`4,81:1`) e `.solid.error` para `--color-error-600` (`4,63:1`); `.solid.info` mantido em `--color-primary-500` (`4,95:1`). Hovers e foco seguem tokenizados.
- **Irmãos `PR-05` em `components/UI/`:**
  - [`Toast.js`](../components/UI/Toast.js) (`185 → 183` linhas): título de `<h6>` para `<div>` e fechar usando `<AppIcon name="close" size={14} />`.
  - [`Modal.js`](../components/UI/Modal.js) (`215 → 214` linhas), [`Input.js`](../components/UI/Input.js) (`174 → 173` linhas), [`Select.js`](../components/UI/Select.js) (`777 → 776` linhas) e [`ImageLightbox.js`](../components/UI/ImageLightbox.js) (`166 → 167` linhas): padronizados no `<AppIcon name="close" ... />` (removendo `&times;` em `ImageLightbox` e os SVGs duplicados nos demais).
  - [`Badge.module.css`](../components/UI/Badge.module.css), [`Button.module.css`](../components/UI/Button.module.css), [`ImageLightbox.module.css`](../components/UI/ImageLightbox.module.css), [`Modal.module.css`](../components/UI/Modal.module.css) e [`Spinner.module.css`](../components/UI/Spinner.module.css): convertidos todos os `rgba()` literais para `rgb(... / var(--opacity-*|--alpha-*))` sem alterações de comportamento nem de âncoras de foco.
- **Guarda permanente:** [`css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) ganhou as invariantes de contraste WCAG AA `≥ 4,5:1` nos variants `solid` de `Alert.module.css` e proibição de `rgba()` literal em todos os CSS Modules de `components/UI/`.

### 3.2 Política `...props` em `TextArea.js` e seam real

- [`components/UI/TextArea.js`](../components/UI/TextArea.js) (`184 → 205` linhas): definida `BLOCKED_PROPS` (`role`, `aria-invalid`, `children`, `dangerouslySetInnerHTML`); `{...forwardedProps}` aplicado antes dos atributos explícitos do `<textarea>`; `aria-describedby` mesclado entre ID interno e prop do consumidor (retornando `undefined` quando `error` é verdadeiro sem `errorMessage`, alinhado ao footer para evitar IDREF pendente); `disabled` desestruturado explicitamente; `handleKeyDown` executando primeiro o bloqueio `blockOnLimit` (quando aplicável) e depois `onKeyDown?.(e)` uma única vez.
- Seam real validado em [`tests/unit/components/Admin/TextAreaField.test.js`](../tests/unit/components/Admin/TextAreaField.test.js) sem alterar `TextAreaField.js` (que já encaminha `...props`).

### 3.3 `Grid.js` (`A-1`, `A-4`, `A-5`) e `Stack.module.css`

- [`components/Layout/Grid.js`](../components/Layout/Grid.js) (`248 → 343` linhas): adicionados `PropTypes` e `displayName` em `Grid`, `Grid.Item`, `Grid.Auto` e `Grid.Responsive` (`A-1`); extraídos helpers privados `prefixedClass(prefix, value, allowedValues)` (com lista fechada contra chaves de protótipo/inválidas) e `resolveGridLayoutClasses`; unificada `columnsClass` no `Grid` com `!responsive ? rangeClass(columns, 'cols', 1, 12) : null`; adicionadas props opcionais `rowGap`, `columnGap`, `align` e `justify` (sem default imposto, preservando renderização anterior) em `Grid.Auto` e `Grid.Responsive` (`A-5`).
- [`components/Layout/Grid.module.css`](../components/Layout/Grid.module.css) (`133` linhas) e [`components/Layout/Stack.module.css`](../components/Layout/Stack.module.css) (`141` linhas): substituídos todos os literais `rem`/`0` das regras de espaçamento/gap pelos tokens `var(--space-*)` (`A-4`).

### 3.4 Desversionamento de `estrutura*.html` (`ADR-0072`)

- Removidos apenas do índice Git (`git rm --cached`) mantendo os arquivos locais (`10.234.625` B, `17.867.655` B, `1.116.740` B); adicionados `/estrutura.html`, `/estrutura_extras.html` e `/estrutura_isolados.html` em [`.gitignore`](../.gitignore) (`156 → 164` linhas); adicionados os `3` scripts `depcruise:html:{core,extras,isolados}` em [`package.json`](../package.json) (`84 → 87` scripts); incluídos os `3` arquivos em `ARQUIVOS_FORA_COMUNS` de [`scripts/bench/copia.js`](../scripts/bench/copia.js); formalizado em [`ADR-0072`](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md), indexado em [`docs/adr/README.md`](adr/README.md) e travado em [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`12 → 13` casos) e [`bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js).

---

## 4. Revisão e Avaliação Pós-Execução (`Front-End-Checklist` + `PR-05`)

- **Escopo revisado localmente** (checklist `frontend-checklist-global` + [`design-system/MASTER.md`](../design-system/MASTER.md) + `css-tokens.test.js`, sem uso de ferramentas remotas): arquivos completos de `Alert`, `Toast`, `Modal`, `ImageLightbox`, `Input`, `Select`, `TextArea`, `TextAreaField`, `Grid`, `Stack` e seus módulos CSS, além das suítes unitárias associadas.
- **Conformidades verificadas:**
  - Semântica de headings preservada (`Alert` e `Toast` não injetam `<h5>`/`<h6>` por padrão); zero salto ou inversão de heading.
  - Foco restaurado no `Alert` crítico sem prender foco movido externamente e sem erro se o acionador for desmontado; anéis `:focus` / `:focus-visible` preservados nos módulos CSS.
  - Unificação dos ícones de fechar no `AppIcon` compartilhado (`aria-hidden="true"`, `focusable="false"`), eliminando SVGs duplicados e entidade `&times;` visual em botão.
  - Zero `rgba()` literal em `components/UI/*.module.css` e zero `rem`/`0` literal nos gaps/espaçamentos de `Grid.module.css` e `Stack.module.css`.
  - Precedência segura de `...props` e `aria-describedby` sem IDREF pendurado em `TextArea.js`, comprovada tanto unitariamente quanto no seam real com `TextAreaField`.
- **Itens conscientemente fora de escopo (registrados para transparência, sem dívida oculta):**
  1. **Variants `solid` de outros irmãos de UI (`Button` / `Badge`):** apenas `Alert.module.css` integrou a pendência nomeada e ganhou trava AA; ajustes em variantes visuais de `Button`/`Badge` (como paletas de alerta/sucesso) demandariam decisão de design própria.
  2. **`Sidebar.js` em `components/Layout/`:** `PropTypes`/`displayName` e eventuais literais em módulos além de `Grid.module.css`/`Stack.module.css` ficaram fora do recorte de `A-1`/`A-4`.
  3. **`aria-atomic` no `Alert`:** permanece implícito via `role="alert"` (observação cosmética já registrada em `PLANO_ACAO_PENDENCIAS_ALERT.md` §8.6).
  4. **Consumidores externos desconhecidos:** impacto fora deste repositório segue **NÃO DETERMINADO** (risco baixo para `titleAs = 'div'` e defaults omitidos de `Grid.Auto`/`Grid.Responsive`).

---

## 5. Resultados Medidos, Gates e Limitações Ambientais

- **Suíte focalizada (`20` suítes):** `20/20` suítes (`331/331` testes) aprovadas (`exit 0`).
- **Suíte completa `jsdom` (`npm run test:coverage:log` + log gates):**
  - **`283/283` suítes / `2.987/2.987` testes**, **`6/6` snapshots**, `0` skipped (`check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`).
  - Zero ruído de console (`npm run test:check-console-noise -- logs/coverage-output.log`: `console.error=0, console.warn=0, act=0, jsdom_nav=0`).
  - Cobertura global `All files`: **`98,42%` Stmts | `91,04%` Branch | `97,93%` Funcs | `98,42%` Lines**.
  - Arquivos principais do escopo: **`Alert.js`** `100% / 100% / 100% / 100%`, **`Grid.js`** `100% / 100% / 100% / 100%`, **`TextAreaField.js`** `100% / 100% / 100% / 100%`, **`TextArea.js`** `100% Stmts/Funcs/Lines | 89,7% Branch` (linhas de guarda defensiva restantes em branches sem falha de threshold).
- **Gates estáticos, segurança, arquitetura e build (todos `exit 0`):**
  - `npm run lint`: `0` erros e `0` avisos.
  - `npm run lint:chars`: `OK: nenhum caractere não-latina inesperado em 917 arquivo(s)`.
  - `npm run knip`: `0` issues.
  - `npm run lint:workflows`: `actionlint 1.7.12` aprovado.
  - `npm run security:check-sql`: `287` arquivos `.js`, `0` vulnerabilidades.
  - `npm run security:check-credentials`: `122` arquivos `.js/.mjs`, `0` credenciais.
  - `npm run depcruise:core`: `0 errors, 77 warnings, 550 modules, 1255 dependencies cruised`.
  - `npm run build`: `Compiled successfully in 2.2s`, `9/9` páginas estáticas geradas e `next-sitemap` concluído (banco local desligado no sandbox durante healthcheck/sitemap dinâmico — esperado).
  - Canário `tests/unit/scripts/bench-ground-truth.test.js` verde sem recalibração de `scripts/bench/`.
- **Limitações ambientais (`OC-59`):**
  - `npm run test:e2e:isolated` falhou na subida do `Testcontainers` (`Error: Could not find a working container runtime strategy`) por ausência de runtime Docker no sandbox, e os `15` testes `*.db.test.js` não rodaram localmente (nenhuma query SQL foi alterada nesta entrega). Validação integral de E2E (incluindo `design_responsive_a11y.cy.js`) e DB real segue coberta pelos workflows `e2e.yml` e `test-db-coverage.yml` em `push`.

---

## 6. Documentos Atualizados e Validação Pós-Edição

- Documentos atualizados/criados na sessão: [`ADR-0072`](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md), [`docs/adr/README.md`](adr/README.md), este plano consolidado, [`melhoria_agente.md`](melhoria_agente.md) (§24 #6 e §25.11), notas datadas de encerramento em [`PLANO_ACAO_PENDENCIAS_ALERT.md`](PLANO_ACAO_PENDENCIAS_ALERT.md) (§8), [`PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md`](PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md) (§9) e [`PLANO_ACAO_GRID_GUARDA_ITEM.md`](PLANO_ACAO_GRID_GUARDA_ITEM.md) (§7), além de [`PROJECT_components.md`](PROJECT_components.md), [`PROJECT_raiz.md`](PROJECT_raiz.md), [`PROJECT_tests.md`](PROJECT_tests.md), [`CHANGELOG.md`](../CHANGELOG.md) e nota de recall no `ai-memory`.
- Arquivos protegidos preservados integralmente sem edição: `AGENTS.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `design-system/MASTER.md`, `pages/styles/variables.css`, `scripts/bench/ground-truth.js` e `scripts/bench/papeis/gabarito-*.md`.
