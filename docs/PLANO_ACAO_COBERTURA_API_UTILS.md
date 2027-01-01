# Plano de Ação — Cobertura de `lib/api/utils.js` (Functions `66,66%` → acima de `80%`)

> **Status:** concluído e executado em 31/12/2026 (test-only; sem mudança de produção
> ou de contrato). Revisão do plano em §8; resultado medido em §9.
> Precedentes diretos: [`PLANO_ACAO_COBERTURA_ALERT.md`](PLANO_ACAO_COBERTURA_ALERT.md)
> (31/12/2026) e [`PLANO_ACAO_COBERTURA_GRID.md`](PLANO_ACAO_COBERTURA_GRID.md)
> (30/12/2026) — entrega test-only, sem mudança de produção ou de contrato.
> Nenhuma decisão de UI envolvida: o arquivo é utilitário puro de API/domínio,
> logo o @designer **não** é acionado (mesma justificativa do §7.7 do plano do Grid).

## 1. Resumo executivo

O comando `npm run test:coverage:log` (saída em `logs/coverage-output.log:4230`,
rodada `git_sha=9c3780f4`, `exit_code=0`, `280/280` suítes / `2.920` testes) reporta
para `lib/api/utils.js` a linha **`90.76 | 100 | 66.66 | 90.76 | 16-21`**
(stmts | branch | funcs | lines | linhas descobertas):

| Métrica | Relatado (log completo) | Medido isolado (`lcov.info`) |
|---|---|---|
| Statements / Lines | `90,76%` | `90,76%` (`LF:65`, `LH:59` — `6` linhas descobertas) |
| **Functions** | **`66,66%`** | **`66,66%` (`FNF:3`, `FNH:2` — `FNDA:0,parseImages`)** |
| Branches | `100%` | `100%` (`BRF:21`, `BRH:21`) |
| Linhas descobertas | `16-21` | idêntico (`DA:16,0` … `DA:21,0`) |

Confronto com os artefatos vigentes reproduz o relato exatamente — a baseline isolada
(`products.test.js` + `ProductCard.test.js` com
`--collectCoverageFrom='lib/api/utils.js'`, exit `0`) produziu a mesma linha
`90.76 | 100 | 66.66 | 90.76 | 16-21`; sozinha, `tests/unit/domain/products.test.js`
já produz os mesmos quatro números. Nota de proveniência: a citação
`logs/coverage-output.log:4230` é do baseline pré-execução — a rodada final de §5
regravará esse log (e `coverage/`), sem invalidar o diagnóstico acima.

Logo, **a porcentagem baixa a atacar é a métrica Functions (`66,66%` = `2/3`)** —
statements/lines já estão em `90,76%` e branches em `100%`. Com `FNF:3`, não existe
valor intermediário entre `66,66%` e `100%`: superar `80%` exige obrigatoriamente
cobrir a terceira função, **`parseImages` (`lib/api/utils.js:15-21`)**, o que eleva
também Stmts/Lines de `59/65` para `65/65`. O objetivo deste plano é levar o arquivo
a **100% nas quatro métricas**, sem tocar no código de produção (test-only, como nos
precedentes de `Alert.js`/`Grid.js`/`icons.js`).

## 2. Causa raiz

As `6` linhas descobertas (`16-21`) são o corpo integral de `parseImages`
(`lib/api/utils.js:15-21`), com `FNDA:0` — a função **nunca é executada com a
implementação real** em nenhuma suíte. Não há suíte dedicada ao módulo: o diretório
`tests/unit/lib/api/` contém só `adminCrudHandler.test.js`, `helpers.ip.test.js` e
`permissions.test.js`. A cobertura atual vem exclusivamente de consumidores:

| Função | Cobertura real hoje | Evidência |
|---|---|---|
| `parseImages` (`utils.js:15-21`) | **0 execuções** | Único consumidor direto em produção é `components/Features/Products/ProductCard.js:3,42`, mas sua suíte substitui o módulo por um mock (`JSON.parse`, `tests/unit/components/Features/Products/ProductCard.test.js:8-14`) — que inclusive diverge do formato real (as fixtures passam `image_url: '["/img1.jpg"]'`, `:32,67,92,203`, enquanto o real espera URLs uma por linha) |
| `normalizePrice` (`utils.js:33-54`) | Todos os ramos exercitados **via consumidores** | `tests/unit/domain/products.test.js:27-52` cobre formato simples/pt-BR, `R$` com NBSP, lixo, vazio, `null`/`undefined`, negativo e `NaN` (`BRDA:34,35,36,37,40,43,46,49,52` todos `>0`); reais também em `tests/integration/api/products.test.js` e `admin/internal-products.test.js` via `jest.requireActual` |
| `normalizeProductCategory` (`utils.js:62-65`) | Ramos exercitados **via consumidores** | `tests/unit/domain/products.test.js:191-211` (espaços múltiplos + não-string) e `tests/integration/api/products.test.js:819,856,880` |

Ou seja: `normalizePrice` e `normalizeProductCategory` já estão provados — mas só
indiretamente, através de domínio/API/componentes. `parseImages` é API pública do
módulo **órfã de prova**: qualquer regressão no split/trim/filter (linhas `17-20`)
passa despercebida, e nenhum gate por arquivo cobre o módulo (`jest.config.js:185-186`
só tem chaves para `adminCrudHandler.js` e `permissions.js` em `lib/api/`; vale só o
agregado global `branches: 87 / functions: 94 / lines: 95 / statements: 95`,
`jest.config.js:61-66`, hoje satisfeito). A coleta o inclui via `lib/**/*.js`
(`jest.config.js:33`), provedor `v8` (`:25`).

Omissão documental correlata (não é causa da cobertura, mas entra no §6):
[`PROJECT_lib.md`](PROJECT_lib.md) §1.3 (linhas `138-150`) lista **somente**
`parseImages`, omitindo `normalizePrice` e `normalizeProductCategory` (presentes em
`utils.js:33,62`, endurecidos em 24/12/2026).

## 3. Opções consideradas

### Opção A — Criar suíte dedicada `tests/unit/lib/api/utils.test.js` importando o módulo real (recomendada)

Nova suíte no diretório dos irmãos (`adminCrudHandler.test.js`, `helpers.ip.test.js`,
`permissions.test.js` — os `3` arquivos reais de `tests/unit/lib/api/`), importando
`lib/api/utils.js` **sem mock**, com os casos de `parseImages` (§4.1–§4.5, os que viram
a métrica) mais a prova direta das fronteiras de `normalizePrice`/
`normalizeProductCategory` ainda não exercitadas literalmente (§4.6–§4.10, com a
ressalva do caso 8 em §4.2). O percentual sobe como consequência do contrato provado —
não como alvo isolado.

- **Prós:** origem da cobertura rastreável na suíte única do módulo (convenção do
  diretório `tests/unit/lib/api/`); contrato direto das `3` funções num lugar só, sem
  depender de mocks de consumidores; zero toque em produção e nas `18` fixtures do
  `ProductCard.test.js`.
- **Contras:** nenhum relevante além de `+1` suíte/`+10` casos projetados (contagens
  físicas sobem: `328 → 329` `.js`, `295 → 296` `*.test.js`, `280 → 281` suítes).

### Opção B — Remover o mock de `parseImages` em `ProductCard.test.js` e reescrever suas fixtures (rejeitada)

As fixtures usam formato JSON (`'["/img1.jpg"]'`) divergente do formato real
(uma URL por linha); removê-lo exigiria reescrever os casos do card e ainda assim só
provaria `parseImages` **indiretamente** via renderização — sem os ramos falsy,
trim/filter e sem-duplicação de forma assertiva. Risco de quebrar `18` casos alheios
para ganhar o mesmo percentual que a Opção A entrega com prova direta. O mock fica
registrado como dívida nomeada em §7.1.

### Opção C — Acrescentar os casos de `parseImages` a `tests/unit/domain/products.test.js` (rejeitada)

A suíte é do domínio de produtos e hoje prova `normalizePrice` via
`lib/domain/products.js`; `parseImages` é utilitário de API/UI (consumidor é o
`ProductCard`), sem relação com o domínio. Espalhar o contrato dos dois módulos em
suítes alheias é exatamente o estado atual que deixou a função órfã.

### Opção D — Adicionar gate por arquivo em `jest.config.js` (rejeitada nesta entrega)

`'lib/api/utils.js': { functions: 80, … }` impediria regressão silenciosa, porém:
(i) `tests/unit/tests-hygiene/jest-config.test.js:114-116` trava a lista exata das
chaves de `coverageThreshold` — exigiria editar esse teste, `docs/PROJECT_raiz.md` e
`AGENTS.md` §7.1 (hoje `16` módulos com gate por arquivo); (ii) com o provedor `v8`
atual, os totais podem mudar em upgrades de Node/Babel (precedentes `Grid.js` §9:
isolado `BRF:15` → completo `BRF:23`), e um ratchet ficaria frágil; (iii) a meta do
dono é a porcentagem real do arquivo, não um novo gate. Se um dia for adotado, cabe
ADR no estilo do `ADR-0060` (precedente idêntico nas Opções C dos planos de
`Grid.js`/`Alert.js`).

### Opção E — Aceitar os `66,66%` (rejeitada)

O arquivo não reprova gate algum (sem chave própria; o agregado global está
satisfeito), mas `parseImages` é a única função do módulo sem nenhuma prova — e é a
que alimenta a galeria do `ProductCard` em produção. Aceitar manteria a regressão
silenciosa exatamente no caminho hoje mascarado pelo mock divergente.

### Opção F — Simplificar/remover `parseImages` (rejeitada / fora de escopo)

Não há defeito comprovado: o consumo em `ProductCard.js:42` (com `"Sem imagem"` para
`[]`) e o contrato documentado em [`PROJECT_lib.md`](PROJECT_lib.md) §1.3 são
coerentes. Mexer em produção para "caçar percentual" inverteria a ordem certa —
primeiro prova-se o contrato.

## 4. Critérios de teste (casos novos em `tests/unit/lib/api/utils.test.js`)

Suíte nova no estilo dos irmãos (`@jest/globals`, nomes em pt-BR `deve …`, import
relativo `../../../../lib/api/utils.js`, **sem nenhum `jest.mock`**). Projeção:
`10` casos (`5` de `parseImages` + `3` de `normalizePrice` + `2` de
`normalizeProductCategory`).

### 4.1 `parseImages` — os casos que viram a métrica

1. `deve retornar [] para entradas falsy` — `null`, `undefined`, `''`, `0`, `false`:
   os cinco lados truthy do `!imagesString` (`utils.js:16`) → `[]`. **Vira Stmts/Lines
   `16` e Functions `3/3`.**
2. `deve dividir por quebra de linha, aplicar trim e remover linhas vazias` —
   `'  /a.jpg  \n\n  /b.jpg \n'` → `['/a.jpg', '/b.jpg']` (linhas `17-20`); o lado
   falsy do `if` mantém Branch em `100%` mesmo se o V8 passar a instrumentar os ramos
   da função (hoje a baseline não gerou `BRDA` dela por nunca executar).
3. `deve retornar [] para string só com quebras e espaços` — `'\n  \n\n'` → `[]`
   (o `filter(Boolean)` de `utils.js:20` sobre linhas que viram `''` após o trim).
4. `deve aceitar URL única sem quebra de linha` — `'/a.jpg'` → `['/a.jpg']`.
5. `deve preservar ordem e duplicatas sem validar formato` — `'abc\nabc\n/a.jpg'` →
   `['abc', 'abc', '/a.jpg']`: fixa o contrato **vigente** documentado em
   [`PROJECT_lib.md`](PROJECT_lib.md) §1.3 ("Não valida formato URL nem remove
   duplicatas") — prova de comportamento atual, não endosso de desenho (§7.2).

### 4.2 `normalizePrice` — fronteiras diretas ainda não exercitadas literalmente

Os ramos já estão cobertos via consumidores (§2); estes casos travam o contrato
client-safe **na suíte do módulo**, sem depender do domínio o mockar ou não. Ressalva
(A3 da revisão §8): nem tudo aqui é literalmente inédito — `'R$ 1.234,56'` já aparece em
`tests/unit/domain/products.test.js:33` e a colapso de espaços do caso 10 já é exercitada
via domínio (`:191-211`); o valor destes casos é a prova **direta no módulo** (e, no
caso 8, o prefixo minúsculo/`'1,5'` que lá não aparecem):

6. `deve retornar null para Infinity, -Infinity, negativo e null/undefined` —
   `Number.isFinite` falso no ramo `number` (`utils.js:36`), `null`/`undefined`
   (`utils.js:34`), negativo numérico e por string e lixo (`'1.2.3'`, `utils.js:52`):
   hoje só `NaN` é provado literalmente, e os demais ramos só via consumidores — a
   suíte dedicada isolada sem eles ficava em Branch `75%` (§9), o que motivou ampliar
   este caso na execução, sem criar caso novo.
7. `deve retornar null para string vazia e 'R$' isolado` — `''`/`'   '` (limpeza,
   `utils.js:40`) e `withoutCurrency === ''` (`utils.js:43`, primeiro operando).
8. `deve normalizar prefixo case-insensitive, milhares em pt-BR e número válido` —
   `'r$ 1.234,56'` → `1234.56`, `'1,5'` → `1.5`, `89.9` → `89.9` e `0` → `0`: o inédito
   é o prefixo minúsculo (regex `/^R\$\s*/i`, `utils.js:42`), o decimal sem milhar e o
   caminho feliz do ramo `number` (`utils.js:36`, que o isolado exigiu — §9);
   `'R$ 1.234,56'` maiúsculo já é provado em `tests/unit/domain/products.test.js:33`
   (remoção de pontos de milhar, `:48`, segue provada aqui por reaproveitar o mesmo
   caminho com o prefixo minúsculo).

### 4.3 `normalizeProductCategory` — prova direta

9. `deve retornar '' para valores não-string` — `null`, `undefined`, `123`, `true`,
   `{}` (guarda `typeof value !== 'string'`, `utils.js:63`).
10. `deve colapsar espaços múltiplos e remover as bordas` —
    `'  Categoria   Legal  '` → `'Categoria Legal'` e `'   '` → `''` (`utils.js:64`).

Matriz de efeito (**projeção**): os casos 1–2 atingem o corpo de `parseImages` →
`FNH=3/3 = 100%` em Functions, `LH=65/65 = 100%` em Lines/Statements, Branch segue
`100%` (com a ressalva de §7.3). Os casos 3–5 provam o contrato do filtro/ordem/sem
validação; os casos 6–10 não mudam o percentual (ramos já `>0` na baseline), mas
protegem contra regressões que hoje só as suítes de consumidores pegariam — e passam
a falhar na suíte do próprio módulo. Tudo sem tocar em `lib/api/utils.js`,
`ProductCard.test.js` ou `jest.config.js`.

## 5. Execução e verificação

```bash
# 1) Suíte dedicada verde, sem cobertura
npx jest tests/unit/lib/api/utils.test.js

# 2) Isolado (não sobrescreve o coverage/ do repositório); esperado: utils.js | 100 | 100 | 100 | 100
npx jest tests/unit/lib/api/utils.test.js --coverage \
  --coverageDirectory=/tmp/opencode/cov-utils \
  --collectCoverageFrom='lib/api/utils.js' \
  --coverageReporters=text --coverageReporters=lcov --coverageThreshold='{}'

# 3) Suíte completa + gates (rodada final; gates canônicos de AGENTS.md §7.1/§7.8 — A2 da revisão §8)
npm run test:coverage:log
npm run test:check-console-noise -- logs/coverage-output.log
node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log
npm run lint && npm run lint:chars && npm run knip
npm run security:check-sql && npm run security:check-credentials && npm run lint:workflows
npm run build
npx jest tests/unit/tests-hygiene/agent-docs-contract.test.js \
         tests/unit/tests-hygiene/jest-config.test.js \
         tests/unit/tests-hygiene/css-tokens.test.js \
         tests/unit/scripts/bench-ground-truth.test.js
```

Nota de artefatos (precedente A5 dos planos de `Grid.js`/`Alert.js`): localmente,
`npm run test:coverage:log` grava `logs/coverage-output.log` (diagnóstico/leitura
humana, usado pelo `check-db-suites-ran` e pela checagem local de ruído acima);
`coverage-output.txt` é o nome do artefato de CI passado ao
`test:check-console-noise` no workflow (`.github/workflows/test-coverage.yml:219`).
Os gates `security:check-*`, `lint:workflows` e `build` do bloco 3 são os bloqueantes
de `AGENTS.md` §7.8 (ajuste A2 da revisão): numa entrega test-only/docs-only a
expectativa é verde imediato — qualquer falha neles é regressão desta entrega, não
ruído pré-existente a ignorar (se surgir falha alheia comprovada na base, registrar em
§9 com a evidência, como nos precedentes).

Sem recalibração de bench: `lib/api/utils.js` e `tests/unit/lib/api/utils.test.js`
não estão entre os alvos do canário `bench-ground-truth.test.js` (`AGENTS.md` §7.1) —
conferido por grep nos instrumentos ativos (`scripts/bench/ground-truth.js` e
`tests/unit/scripts/bench-ground-truth.test.js`): zero ocorrências de `utils.js` de
`lib/api/`, nem contagem de suítes/testes. O teste do canário entra no bloco final
acima só para registrar o verde. Sem `test:db:container`/Cypress: entrega test-only,
sem SQL e sem endpoint/spec alterado (zero diff de produção).

## 6. Documentos envolvidos (atualizados nesta sessão)

| Documento | Ação |
|---|---|
| `docs/PLANO_ACAO_COBERTURA_API_UTILS.md` (este) | diagnóstico, plano, revisão (§8) e resultado medido (§9) |
| `tests/unit/lib/api/utils.test.js` | **novo**, `10` casos (§4), sem tocar em produção |
| `CHANGELOG.md` (`## [Não publicado]` → `### Adicionado`, topo da seção) | entrada test-only curta: `utils.js` Functions `66,66% → 100%`, sem Run IDs pós-CI (`AGENTS.md` §7.6). Não há bug corrigido — logo não vai em `### Corrigido` (precedentes `Grid.js`/`Alert.js`) |
| `docs/PROJECT_lib.md` §1.3 | incluir `normalizePrice` e `normalizeProductCategory` na tabela de exportações (omissão atual: só `parseImages`) + cláusula datada de cobertura junto ao módulo, sem reescrever o inventário |
| `docs/PROJECT_tests.md` | **reconciliar a tabela `Lib/API` (§5, linhas `439-448`) com o disco** (A1 da revisão §8): hoje ela lista `errors/index/middleware/response/validate.test.js` (inexistentes em `tests/unit/lib/api/`) e omite `helpers.ip.test.js`/`permissions.test.js` (existentes) — remover as inexistentes, registrar as existentes (descrições conferidas nos arquivos) e adicionar `utils.test.js`; mais acréscimo datado ao final reconciliando as contagens correntes: `+1` suíte (físicas `328 → 329` `.js` / `295 → 296` `*.test.js`, `216 → 217` unit), suítes `280 → 281`, testes `2.920 → 2.930` (projeção §4; valores finais conferidos na rodada completa de §5). O §6 "Resumo Quantitativo" é histórico defasado por desenho do próprio documento — **não** reescrever a reconciliação total ali |
| `docs/ARQUITETURA_*.md`, `design-system/**`, `AGENTS.md`, `jest.config.js`, `tests/unit/tests-hygiene/jest-config.test.js`, `tests/unit/components/Features/Products/ProductCard.test.js`, `lib/api/utils.js`, `scripts/bench/**`, `docs/adr/**` | **sem alteração** — sem mudança estrutural, visual, de comportamento, de gate ou decisão de arquitetura (logo, sem ADR, como nos precedentes test-only). O mock divergente do `ProductCard` fica nomeado em §7.1, não corrigido aqui |
| `logs/coverage-output.log`, `coverage/` | regravados pela rodada final de §5 (artefatos de medição, não documentos editados à mão) |

## 7. Riscos e pendências fora de escopo

1. **Mock divergente de `parseImages` no `ProductCard.test.js` (dívida nomeada):**
   `tests/unit/components/Features/Products/ProductCard.test.js:8-14` substitui
   `parseImages` por `JSON.parse` e as fixtures (`:32,67,92,203`) usam o formato JSON
   em vez do formato real (uma URL por linha). Remover o mock exigiria reescrever as
   fixtures dos `18` casos do card — risco desproporcional para esta entrega
   (Opção B, §3). Se um dia for feito, as fixtures devem virar o formato real e os
   casos do card passam a provar também o `parseImages` ponta a ponta.
2. **`parseImages` não valida URL nem deduplica (contrato vigente, não ideal):** o
   caso 5 de §4 fixa o comportamento documentado em
   [`PROJECT_lib.md`](PROJECT_lib.md) §1.3. Endereços inválidos ou repetidos hoje
   (`utils.js:17-20`) só falham no `<img>`/lightbox do card. Validar/deduplicar seria
   mudança de produção com decisão do dono — fora deste plano test-only.
3. **Latência do `BRF` no V8:** hoje `BRF:21/BRH:21` **sem nenhum** record de
   `parseImages` (a baseline nunca executou a função, logo o V8 não instrumentou seus
   ramos no `lcov`). Com os casos 1–2, o total de branches pode subir (precedentes
   `Grid.js` §9: isolado `BRF:15` → completo `BRF:23`; `Alert.js` §9: `25 → 32`) —
   §9 reconcilia `BRF/BRH/LF/LH` contra `logs/coverage-output.log` + `coverage/lcov.info`
   da rodada final, sem replicar cegamente `21/21`.
4. **Gate por arquivo não criado (Opção D, §3):** sem chave própria, uma regressão
   futura que volte a deixar `parseImages` sem prova **não** reprova gate algum — só
   aparece como queda na linha do log. Aceito nesta entrega pelos motivos da Opção D;
   adotar o gate depois exige ADR + ajuste de `jest-config.test.js`/`AGENTS.md` §7.1.
5. **Consumidores externos ao repositório: `NÃO DETERMINADO`** — dentro do projeto,
   `parseImages` só é consumido por `ProductCard.js:42` (e citado em comentário de
   `ImageUploadField.js:49`); `normalizePrice`/`normalizeProductCategory` são
   consumidos por `lib/domain/products.js`, `pages/api/products.js`,
   `pages/api/admin/internal-products.js`, `pages/api/admin/fetch-ml.js` e pelos
   formulários admin (`AdminProducts.js`, `AdminSales.js`). Como esta entrega não
   altera comportamento, a suíte nova fixa o contrato público documentado nos JSDoc
   (`utils.js:11-14,24-32,57-61`) sem mudar a saída para nenhum consumidor.
6. **Front-End-Checklist: N/A como auditoria de UI.** Entrega test-only sobre
   utilitário puro, sem diff de produção, markup ou CSS — não se aciona designer nem
   `review_code`/`audit_url` remotos (nem há código sensível envolvido). A revisão do
   @oracle (§8 e revisão final) cobre contrato/comportamento e o escopo documental,
   com a skill local e os guardrails aplicáveis, sem MCP remoto (`AGENTS.md` §5).

## 8. Revisão do plano (31/12/2026, antes da execução)

- **@oracle: APROVADO COM AJUSTES (A1–A4, incorporados acima; sem bloqueante técnico).**
  A baseline foi reproduzida independentemente (exit `0`):
  `npx jest tests/unit/domain/products.test.js tests/unit/components/Features/Products/ProductCard.test.js --coverage --coverageDirectory=/tmp/opencode/cov-utils-baseline --collectCoverageFrom='lib/api/utils.js' --coverageReporters=text --coverageReporters=lcov --coverageThreshold='{}'`
  → `2 passed` suítes / `39 passed` testes e a mesma linha
  `90.76 | 100 | 66.66 | 90.76 | 16-21` (`FNF:3/FNH:2`, `FNDA:0,parseImages`, `LF:65/LH:59`,
  `BRF:21/BRH:21`); só `products.test.js` isolado (`21` testes) já reproduz os mesmos
  números. Confirmados: ponteiros §1/§2 (incl. `jest.config.js:25,33,61-66,185-186`,
  `jest-config.test.js:114-116`, mock/fixtures do `ProductCard`, contagens físicas
  `328/295/216` e `280` suítes / `2.920` testes), Opções B–F (§3), matriz de efeito
  (§4: casos 1–2 levam Functions a `3/3` mantendo Branch em `100%`, com a ressalva
  §7.3), "sem recalibração de bench" (grep sem ocorrências nos instrumentos) e
  "sem ADR" (§6). Ajustes:
  (A1) §6 — reconciliar a tabela `Lib/API` de `PROJECT_tests.md:439-448` com o disco
  (remove as `5` inexistentes, registra `helpers.ip`/`permissions`, adiciona `utils`);
  o §6 "Resumo Quantitativo" segue histórico intocado;
  (A2) §5 — incluir os gates bloqueantes restantes de `AGENTS.md` §7.8
  (`security:check-sql`, `security:check-credentials`, `lint:workflows`, `build`) no
  bloco final, com a nota de que falha neles nesta entrega test-only é regressão a
  registrar, não ruído;
  (A3) §4.2 — reconhecer que `'R$ 1.234,56'` já é provado em
  `tests/unit/domain/products.test.js:33` (o inédito do caso 8 é o prefixo minúsculo e
  `'1,5'`; o valor dos casos 6–10 é a prova direta no módulo);
  (A4) §3 — citar os `3` irmãos reais de `tests/unit/lib/api/`.
  Recomendação não bloqueante não incorporada: pin explícito de `normalizePrice('+10')`
  → `null` (o ramo já é `>0` via entradas com letras; seria prova cosmética — §7.3/§9
  registram a decisão se o caso for adicionado na execução).

## 9. Resultado (medido em 2026-12-31)

- **Suíte nova:** `tests/unit/lib/api/utils.test.js` com `10` casos (`5` de
  `parseImages`, `3` de `normalizePrice`, `2` de `normalizeProductCategory`), sem
  nenhum `jest.mock` e sem tocar em produção. Focada: `10/10` verdes; cobertura
  isolada de `utils.js` em **`100 | 100 | 100 | 100`** (`LF:65/LH:65`, `FNF:3/FNH:3`,
  `BRF:25/BRH:25`, nenhum `DA`/`BRDA` zerado).
  **Desvio registrado em relação à projeção de §4:** na 1ª rodada isolada a suíte
  dedicada sozinha ficou em Branch `75%` (`BRDA` zerados em `34,36,40,52` — ramos de
  `normalizePrice` que na baseline completa só os consumidores exercitavam); os casos
  6–8 foram ampliados com asserções mínimas dos mesmos caminhos (negativo,
  `null`/`undefined`, lixo, string vazia, número válido), **sem caso novo** e com os
  nomes finais ajustados em §4.2 — ou seja, a suíte do módulo agora prova sozinha o
  que antes dependia de consumidores.
- **Suíte completa** (`npm run test:coverage:log`, exit `0`): **281/281 suítes /
  2.930/2.930 testes** (antes `280`/`2.920`), `6/6` snapshots, `0` skipped, cobertura
  global **`98,41% Stmts/Lines | 91,01% Branch | 97,93% Funcs`**.
- **`utils.js` final: `100 | 100 | 100 | 100`** em `logs/coverage-output.log:107` —
  Functions saiu de `66,66%` para **100%**, acima da meta de `80%` em todas as
  métricas, sem linhas descobertas. No `lcov` final (`coverage/lcov.info`):
  `LF:65/LH:65`, `FNF:3/FNH:3`, **`BRF:31/BRH:31`** e nenhum `BRDA`/`DA` com `,0`.
  Nota de reconciliação (§7.3 confirmada): a baseline sem executar `parseImages` tinha
  `BRF:21`; o isolado da suíte nova registrou `25`; a rodada completa registrou `31`
  (o V8 conta mais branches quando funções antes mortas e múltiplos consumidores
  entram) — todos cobertos, então a conclusão (100%) é inalterada e mais forte que a
  projeção.
- **Gates:** `test:check-console-noise` no log local (`logs/coverage-output.log`) `0`
  ruídos; `check-db-suites-ran.js --mode=jsdom` `281/281` sem skips; `lint`,
  `lint:chars` (`908` arquivos na rodada reportada), `knip`, `security:check-sql`
  (`285` arquivos),
  `security:check-credentials` (`120`), `lint:workflows` e `build` verdes (exit `0`);
  higiene `agent-docs-contract` + `jest-config` + `css-tokens` +
  `bench-ground-truth`: `51/51` testes. O comando canônico com `coverage-output.txt`
  (nome de artefato de CI) não se aplica localmente — o log de `test:coverage:log` é
  `logs/coverage-output.log` (§5). Sem `test:db:container`/Cypress: zero SQL e nenhum
  spec/endpoint alterado. Contagens físicas finais: **329 arquivos `.js`** em `tests/`,
  **296 `*.test.js`** (`217` unit) — exatamente a projeção de §6.
- **Revisão final (@oracle, mesma sessão da revisão do plano; skill local e
  guardrails aplicáveis, sem MCP remoto — §7.6): APROVADO**, sem ajustes bloqueantes.
  A suíte confere com o §4.2 final (import real, sem mock, sem tautologia nem
  cristalização de defeito — o caso 5 fixa o contrato vigente sem validação/duplicatas,
  §7.2), e as evidências foram conferidas independentemente: `logs/coverage-output.log:107`
  (`utils.js 100|100|100|100`), `coverage/lcov.info` (`LF:65/LH:65`, `FNF:3/FNH:3`,
  `BRF:31/BRH:31`, nenhum zerado — reconciliação `21 → 25 → 31` do §7.3 correta),
  contagens físicas `329/296/217` e `281/281` suítes / `2.930/2.930` testes, focada
  `10/10` e higiene `51/51` reexecutadas com exit `0`. Documentos auditados no diff:
  tabela `Lib/API` de `PROJECT_tests.md` reconciliada com o disco (A1; `permissions`
  confere `8` casos), §1.3 de `PROJECT_lib.md` fiel aos JSDoc, `CHANGELOG.md` no topo
  de `### Adicionado` sem Run IDs; `git status` só com os `5` arquivos de §6, zero
  produção/gate/bench tocados, sem ADR (test-only, sem decisão de arquitetura) e
  consumidores externos `NÃO DETERMINADO` (§7.5) mantido. Recomendação não bloqueante
  do @oracle — explicitar "908 arquivos na rodada reportada" no `lint:chars` —
  **aplicada** neste §9 e no acréscimo de `PROJECT_tests.md`, com revalidação final
  (focada + higiene + `lint:chars`) registrada no fechamento da sessão.
