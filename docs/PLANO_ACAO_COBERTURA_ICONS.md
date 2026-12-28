# Plano de Ação — Cobertura de `components/UI/icons.js` (`50%` → acima de `80%` em Branch)

> **Status:** concluído e executado em 2026-12-28 (test-only; sem mudança de produção, visual ou
> de contrato). Resultado medido em §9; o diagnóstico original fica preservado.
> **Atualização 28/12/2026:** as pendências §7.1/§7.2 foram resolvidas em entrega de produção
> posterior — ver [`PLANO_ACAO_CORRECAO_ICONS.md`](PLANO_ACAO_CORRECAO_ICONS.md) (guards
> `Object.hasOwn` + `aria-hidden`/`focusable` em `defaultIcons`).

## 1. Resumo executivo

O comando `npm run test:coverage:log` (saída em `logs/coverage-output.log`) reporta para
`components/UI/icons.js` a linha **`100 | 50 | 100 | 100 | 247`**
(stmts | branch | funcs | lines | linhas descobertas), conforme o consolidado em
`docs/retorno_da_semana.md:205` (auditoria de 24/12/2026).

Confronto com os artefatos vigentes (rodada de 27/12/2026, `git_sha=82ae7ccf`) confirma o relato:

| Métrica | Relatado | Medido (`coverage/lcov.info`) |
|---|---|---|
| Statements / Lines | `100%` | `100%` (`LF:292`, `LH:292`) |
| Functions | `100%` | `100%` (`FNDA:4603,AppIcon`) |
| **Branches** | **`50%`** | **`50%` (`BRF:2`, `BRH:1`)** |
| Linha descoberta | `247` | `247` — `BRDA:247,1,0,0` |

Logo, **a porcentagem baixa é exclusivamente a métrica Branch** — não há linha, função ou
statement descoberto. O objetivo deste plano é levar Branch a **100%**, acima da meta de `80%`,
sem tocar no código de produção.

## 2. Causa raiz

`AppIcon` (`components/UI/icons.js:241-266`) resolve o ícone por
`ICON_PATHS[name] || ICON_PATHS.info` (`icons.js:247`). Todas as chamadas exercitadas pela suíte
usam nomes válidos (consumidores passam literais ou constantes locais validadas), portanto o lado
direito do `||` — o fallback defensivo — **nunca é avaliado** (`BRDA:247,1,0,0`).

Os 2 branches contabilizados pelo pipeline V8+Babel são sintetizados na declaração de `AppIcon`
(`BRDA:241,0,0,N`, atingido em toda chamada) e no `||` da linha `247`. Os defaults
`size = 20` / `className = ''` e o `className || undefined` (`icons.js:260`) **não** geram
registro `BRDA` separado neste pipeline — verificado em execução isolada pelo @explorer
(`MusicGallery.test.js` isolado reproduziu exatamente `100/50/100/100` com `247` descoberto).

Não existe suíte dedicada (`tests/unit/components/UI/icons.test.js` ausente): o arquivo é coberto
apenas de forma indireta — `AppIcon` via ~18 consumidores (4.603 chamadas) e `defaultIcons`
(`icons.js:268-292`) via `Alert.test.js` e `Toast.test.js`. As guardas estáticas de
`css-tokens.test.js:590-601` e `AdminSales.test.js:60-72` validam nomes por regex do texto-fonte,
sem renderizar — não disparam o fallback.

Alcance em produção: predominantemente defensivo. A única passagem dinâmica sem validação de enum
contra `ICON_PATHS` é `CrudTable.js:79-80,96` (`PropTypes.string` arbitrário), por onde um nome
inválido de chamador chegaria ao fallback — o que torna o teste um contrato real, não apenas
caça a percentual.

## 3. Opções consideradas

### Opção A — Suíte dedicada `tests/unit/components/UI/icons.test.js` com contrato completo (recomendada)

Novo arquivo de teste no padrão das suítes irmãs (`Spinner.test.js`, `Toast.test.js`):
`@jest/globals` + `@testing-library/react`, `container.querySelector('svg')`, sem `console.*`.
Os casos (§4) cobrem o fallback e os atributos do padrão visual, de modo que o percentual sobe
como consequência do contrato provado — não como alvo isolado.

- **Prós:** convenção 1 suíte por componente em `tests/unit/components/UI/`; origem da cobertura
  fica rastreável; inventário em `docs/PROJECT_tests.md` §5.7 ganha a linha correspondente.
- **Contras:** +1 arquivo de teste (+contagens em `docs/PROJECT_tests.md`).

### Opção B — Acrescentar o caso de fallback em `Alert.test.js` ou `index.test.js` (rejeitada)

Menor diff, mas mistura responsabilidades: `index.test.js` cuida só do snapshot do barrel e
`Alert.test.js` já cobre `defaultIcons[status]`; `AppIcon` nelas obscureceria a origem da cobertura.

### Opção C — Adicionar gate por arquivo em `jest.config.js` (rejeitada nesta entrega)

`'components/UI/icons.js': { branches: 100, ... }` impediria regressão silenciosa, porém:
(i) `tests/unit/tests-hygiene/jest-config.test.js:114-116` trava a lista exata de chaves de
`coverageThreshold` — exigiria editar esse teste, `docs/PROJECT_raiz.md` §4.2 e `AGENTS.md` §7.1;
(ii) com `coverageProvider: 'v8'`, o total de branches (`BRF`) pode mudar em upgrades de
Node/Babel, e um ratchet em `100%` ficaria frágil; (iii) a meta do dono é a porcentagem real do
arquivo, não um novo gate. Se um dia for adotado, cabe ADR no estilo do `ADR-0060`.

### Opção D — Não testar; aceitar `50%` (rejeitada)

O arquivo não reprova gate algum (sem chave própria em `jest.config.js`; o agregado global exige
`branches: 87`), mas o fallback é a única defesa contra nome inválido vindo de `CrudTable` —
mantê-lo sem prova convida regressão silenciosa.

## 4. Critérios de teste (casos da suíte nova)

1. `deve renderizar AppIcon com o caminho vetorial do nome válido e os atributos do padrão visual`
   — `name="search"` × `name="close"` com `innerHTML` distinto; `viewBox="0 0 24 24"`,
   `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`,
   `stroke-linejoin="round"`, `aria-hidden="true"`, `focusable="false"`, `width`/`height` `"20"`
   (`design-system/MASTER.md:183-184`; `design-system/pages/admin.md:40`). No DOM os atributos
   JSX `strokeWidth`/`strokeLinecap`/`strokeLinejoin` aparecem em kebab-case — assertar via
   `getAttribute('stroke-width')` etc. (`viewBox` permanece camelCase).
2. `deve usar o ícone info como fallback quando o nome não existir em ICON_PATHS` — **o caso que
   vira Branch de 50% para 100%**: prova estrutural primária pelos nós estáveis do fallback
   (`circle[cx="12"][cy="12"][r="10"]` e `path[d="M12 16v-4M12 8h.01"]`, `icons.js:233-238`) e
   igualdade de conteúdo entre `name="iconeInexistente"` e `name="info"` (`innerHTML` apenas
   como asserção secundária, não como única prova).
3. `deve usar o ícone info como fallback quando name não for informado` — `<AppIcon />` ≡ `info`,
   com a mesma prova estrutural do caso 2.
4. `deve aplicar size customizado e preservar o tamanho padrão 20` — `"20"` × `size={32}` (`"32"`).
5. `deve aplicar className quando informada e omitir class quando vazia ou ausente` — contrato de
   `className || undefined` (`icons.js:260`).
6. `deve repassar props adicionais ao elemento svg` — `data-testid`/`id` via `{...props}`
   (`icons.js:261`); sem `aria-label` (conflitaria com `aria-hidden="true"`).
7. `deve expor defaultIcons com as quatro chaves de status e coincidir com o export default` —
   importar o named e o default (`import defaultIcons, { defaultIcons as defaultIconsNomeado }`)
   e afirmar a mesma referência (`===`); chaves `['info','success','warning','error']` e, para
   cada valor renderizado, um `<svg>` com `viewBox="0 0 24 24"` e `fill="none"`. Não exigir
   **nem negar** `aria-hidden`/`focusable` aqui (ausentes hoje — §7.2; negar cristalizaria a
   divergência) e não aplicar o contrato de `AppIcon` à raiz: em `defaultIcons` o `stroke`
   fica nos `<path>` internos.
8. `deve renderizar cada nome de ICON_PATHS sem cair no fallback` — extrair as chaves do
   texto-fonte com o mesmo recorte ancorado de `css-tokens.test.js:590-601`
   (`/const ICON_PATHS = \{([\s\S]*?)^\};/m` + `/^ {2}([a-zA-Z0-9_]+):/gm` sobre o bloco, caminho
   via `path.join(process.cwd(), 'components/UI/icons.js')`), **com guarda anti-vacuoso**:
   `expect(nomes).toHaveLength(36)` e `expect(nomes).toContain('info')` antes do loop (sem isso,
   um regex quebrado passaria verde sem cobrir nada); cada nome (exceto `info`, o único que
   iguala o fallback) gera conteúdo próprio e distinto do fallback.

Matriz de efeito: hoje `BRH=1/2` (`241` atingido, `247` não). O caso 2 atinge `247` →
`BRH=2/2 = 100%`. Os demais casos provam o contrato e protegem contra regressões de atributo,
default e catálogo, sem alterar `BRF` (permanece `2`) (medição final: `BRF:3/BRH:3` — reconciliação em §9).

## 5. Execução e verificação

```bash
# 1) Teste verde sem cobertura
npx jest tests/unit/components/UI/icons.test.js

# 2) Isolado (não sobrescreve o coverage/ do repositório); esperado: icons.js | 100 | 100 | 100 | 100
npx jest tests/unit/components/UI/icons.test.js --coverage \
  --coverageDirectory=/tmp/opencode/cov-icons \
  --collectCoverageFrom='components/UI/icons.js' \
  --coverageReporters=text --coverageThreshold='{}'

# 3) Suíte completa + gates (rodada final do orquestrador; gate canônico de AGENTS.md §7.1)
npm run test:coverage:log   # equivalente a npm run test:ci para cobertura, com log em logs/
npm run test:check-console-noise -- coverage-output.txt   # conforme CI
node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log
npm run lint && npm run lint:chars && npm run knip
npx jest tests/unit/tests-hygiene/agent-docs-contract.test.js \
         tests/unit/tests-hygiene/jest-config.test.js \
         tests/unit/tests-hygiene/css-tokens.test.js
```

Artefatos antigos em `coverage/components/UI/icons.js.html` e `coverage/lcov-report/` são resíduos
de execuções com outro `rootDir`; a evidência válida é `logs/coverage-output.log` +
`coverage/lcov.info` + `coverage/Caminhar/components/UI/icons.js.html`.

## 6. Documentos envolvidos (atualizados nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_COBERTURA_ICONS.md` (este) | diagnóstico, plano, resultado medido |
| `CHANGELOG.md` (`## [Não publicado]` → `### Adicionado`) | entrada test-only curta (`icons.js` Branch `50% → 100%`/`3/3`; sem mudança de produção), sem Run IDs pós-CI (`AGENTS.md` §7.6) |
| `docs/PROJECT_tests.md` | linha `icons.test.js` em §5.7 + acréscimo datado reconciliando as contagens correntes: `325 → 326` `.js` e `292 → 293` `*.test.js` (`213 → 214` em `tests/unit/`), `277 → 278` suítes jsdom, `2.748 → 2.756` testes (`N=8` casos da suíte nova); a tabela-base histórica de §6 e os snapshots datados anteriores são preservados (precedente dos acréscimos desde 19/11) |
| `docs/PROJECT_components.md` §6.12 | corrigir conteúdo obsoleto ("30 linhas, só info/success/warning/error") para o inventário factual: `AppIcon` (export nomeado) + `defaultIcons` (nomeado/default), 36 ícones em `ICON_PATHS` + 4 status em `defaultIcons`, 292 linhas físicas (`wc -l`; `LF:292` no coverage), fallback `ICON_PATHS.info` (`icons.js:247`) |
| `docs/retorno_da_semana.md:205` | **não alterar** — tabela histórica datada de 24/12, correta para aquele snapshot |
| `docs/ARQUITETURA_*.md`, `design-system/**`, `AGENTS.md`, `docs/adr/**` | **sem alteração** — sem mudança estrutural, visual, de comportamento ou decisão de arquitetura (logo, sem ADR) |

## 7. Riscos e pendências fora de escopo

1. **`Object.prototype` em `ICON_PATHS[name]`:** `name="constructor"`/`"toString"` retornam função
   truthy e contornam o fallback, produzindo children inválidos. Correção (`Object.hasOwn`) é
   mudança de produção — **fora deste plano**; fica registrada como pendência para decisão do dono.
   **Resolvido em 28/12/2026** na entrega de produção vinculada (guards `Object.hasOwn` em
   `AppIcon`/`Alert`/`Toast`; os 12 nomes-protótipo caem no fallback `info`).
2. **`defaultIcons` sem `aria-hidden`/`focusable`:** os 4 SVGs de `icons.js:268-290` não declaram
   os atributos que o `MASTER.md:183-184` exige de ícones decorativos, ao contrário de `AppIcon`,
   embora sejam renderizados como decorativos ao lado de texto em `Alert.js:91-93` e
   `Toast.js:117-119`. Auditoria do @designer (2026-12-28): lacuna de conformidade pré-existente,
   sem justificativa documentada — corrigir em entrega de produção futura, registrando em
   `MASTER.md:184`/`admin.md:40` no mesmo passo. Fora de escopo aqui (mudança test-only).
   **Resolvido em 28/12/2026** na mesma entrega: os 4 `<svg>` declaram `aria-hidden="true"`/
   `focusable="false"` (sem tocar `MASTER.md`/`admin.md`, cuja norma já estava correta).
3. **Latência do `BRF` no V8:** upgrades de Node/Babel podem mudar a contabilidade de branches;
   por isso a Opção C (gate em 100%) foi rejeitada (§3).

## 8. Revisão do plano (2026-12-28, antes da execução)

- **@designer (auditoria de contrato visual):** `AppIcon` (`icons.js:249-264`) conforma
  integralmente `MASTER.md:183-184` e `admin.md:40` — nenhuma mudança em `design-system/`;
  veredito "PODE seguir para implementação test-only". Ressalvas incorporadas: atributos DOM em
  kebab-case (`stroke-width` etc.) nos asserts; caso 7 sem exigir **nem negar**
  `aria-hidden`/`focusable` em `defaultIcons` e sem aplicar o contrato de `AppIcon` à raiz
  (o `stroke` fica nos `<path>` internos); regex do caso 8 limitado ao bloco `ICON_PATHS`.
  A divergência de `defaultIcons` foi promovida em §7.2 de "NÃO DETERMINADO" para lacuna
  confirmada fora de escopo.
- **@oracle (revisão do plano):** **APROVADO COM AJUSTES** — 6 ajustes obrigatórios, todos
  incorporados acima: (1) guarda anti-vacuoso no caso 8 (`toHaveLength(36)` +
  `toContain('info')` + recorte ancorado de `css-tokens.test.js:590-603`); (2) prova estrutural
  primária nos casos 2/3 (nós do `info`), `innerHTML` secundário; (3) reconciliação explícita
  das contagens de `PROJECT_tests.md` em §6 da tabela de documentos; (4) texto factual preciso
  para `PROJECT_components.md` §6.12 — conferido por `wc -l`: **292** linhas físicas
  (a menção a 294 na revisão não se confirma); (5) `jest` simples antes da cobertura isolada e
  gate canônico citado em §5; (6) forma explícita do import/identidade no caso 7.
  O @oracle confirmou as duas decisões fora de escopo: adiar o bypass por `Object.prototype`
  (§7.1, bug defensivo real registrado) e a lacuna `aria-hidden` de `defaultIcons` (§7.2) —
  ambas fora do objetivo test-only, sem suavizar o risco.

## 9. Resultado (medido em 2026-12-28)

- **Suíte nova:** `tests/unit/components/UI/icons.test.js` criada com `8` casos (§4), sem tocar em
  produção. Focada: `8/8` verdes; cobertura isolada de `icons.js` em
  **`100 | 100 | 100 | 100`** (sem linhas descobertas).
- **Suíte completa** (`npm run test:coverage:log`, exit `0`): **278/278 suítes /
  2.756/2.756 testes** (antes `277`/`2.748`), `6/6` snapshots, cobertura global
  **`98,39% Stmts/Lines | 90,71% Branch | 97,69% Funcs`** (Branch global `90,69% → 90,71%`).
- **`icons.js` final: `100 | 100 | 100 | 100`** — Branch saiu de `50%` para **100%**, acima da
  meta de `80%`. No `lcov` final: `BRF:3`, `BRH:3` (`BRDA:241`, `BRDA:247,1,0,2` — o fallback
  exercitado pelos casos 2/3 — e `BRDA:260,2,0`, do `className || undefined`). Nota de
  reconciliação: a previsão de §2/§4 (`BRF` permaneceria `2`, da rodada isolada do @explorer)
  não se confirma no `lcov` da rodada completa, que registrou também a entrada de `:260`;
  os 3 branches estão cobertos, então a conclusão (100%) é inalterada.
- **Agregado `components/UI`:** Branch `91,12% → 91,38%`; demais métricas inalteradas
  (`98,86% Stmts/Lines`, `100% Funcs`).
- **Docs sincronizados nesta sessão:** `CHANGELOG.md` (`[Não publicado]` → `Adicionado`),
  `docs/PROJECT_tests.md` (§5.7 + acréscimo datado; `325 → 326` `.js`, `292 → 293` `*.test.js`)
  e `docs/PROJECT_components.md` §6.12 (inventário real). Sem ADR, sem `ARQUITETURA_*`, sem
  `design-system/` (§3/§6). Pendências §7.1 (`Object.prototype`) e §7.2 (`defaultIcons` sem
  `aria-hidden`) permanecem registradas para decisão futura do dono.

> **Atualização pós-§9 (28/12/2026):** as pendências §7.1/§7.2 foram resolvidas pela entrega
> de produção em [`PLANO_ACAO_CORRECAO_ICONS.md`](PLANO_ACAO_CORRECAO_ICONS.md); o resultado
> test-only acima permanece como registro histórico da sessão de cobertura.
