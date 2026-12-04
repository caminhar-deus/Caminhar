# ADR-0049: O gate anti-ruído cobre a suíte de banco real e o dotenv roda em `quiet`

- **Status:** Aceito
- **Data:** 2026-12-04
- **Decisores:** dono do projeto (pedido de correção do job `coverage-db`)
- **Relacionados:** ADR-0020, ADR-0039, run `47260464931` (job `144798357931`), `scripts/utils/load-env.js`, `.github/workflows/test-db-coverage.yml`, `tests/integration/domain/{permissions,auth-refresh,admin-stats}.db.test.js`, `tests/unit/scripts/utils/load-env.test.js`

## Contexto

O job `coverage-db` do run [`47260464931`](https://github.com/caminhar-deus/Caminhar/actions/runs/47260464931) (commit `aac6b575`) terminou `success` com `14` suítes e `115` testes, mas o log continha **2 blocos `console.error`**, ambos `◇ injected env (0) from .env`:

- `tests/integration/domain/permissions.db.test.js:114` importa `scripts/migrations/018-seed-default-roles.js:34`;
- `tests/integration/domain/auth-refresh.db.test.js:113` importa a mesma migração.

A migração chama `loadEnv()` no topo do módulo, e `scripts/utils/load-env.js` chamava `dotenv.config()` sem `quiet`. O `dotenv@18.0.10` imprime o banner de injeção por `console.error` (`node_modules/dotenv/dist/index.cjs`, função `W`), então cada import da migração emite uma linha por arquivo de env carregado: `1` na CI (só `.env`) e `2` localmente (`.env.local` + `.env`). A carga de variáveis sempre funcionou; o que vazava era o relatório do dotenv.

O `test-db-coverage.yml` já validava que as suítes realmente rodaram (`scripts/diagnostics/check-db-suites-ran.js`), mas **não** aplicava o gate anti-ruído (`scripts/diagnostics/check-jest-console-noise.js`) que o job `coverage` de `test-coverage.yml` usa desde o ADR-0020. Rodando o gate sobre o artefato real `coverage-db-output` do run, o resultado foi `exit=1` com `console.error=2`: o ruído era detectável e passava verde por falta de step.

O mesmo log trazia um `DeprecationWarning` do `pg` durante `admin-stats.db.test.js`: o adapter de teste mapeava `db.query` para o único cliente `tx`, e o handler de `/api/admin/stats` dispara as 7 queries em `Promise.all`. O `pg` não aceita queries concorrentes no mesmo client e remove esse comportamento no `pg@9`.

## Decisão

1. `loadEnv()` passa a chamar `dotenv.config({ path: '.env.local', quiet: true })` e `dotenv.config({ quiet: true })`. A supressão é **na fonte** (script compartilhado), não no setup de testes; a carga de variáveis não muda.
2. O job `coverage-db` ganha o step bloqueante `Verify Zero Jest Console Noise`, executando `npm run test:check-console-noise -- coverage-db-output.txt` sobre o mesmo arquivo capturado com `2>&1`.
3. O adapter de teste de `admin-stats.db.test.js` serializa as queries no único cliente da transação (fila de promessas), mantendo `Promise.all` no handler e a mesma transação/asserção.
4. Nenhum filtro global de `console.error` é adicionado a `tests/setup.db.js`. O invariante do ADR-0020 continua: supressão local ao teste que a provoca, com asserção de que o log intencional ocorreu.

## Alternativas consideradas

- **Filtrar o banner em `tests/setup.db.js` ou com spy local:** descartada. Esconderia a emissão de **todo** script que usa `loadEnv()` e violaria o ADR-0020 (supressão local com asserção). A causa é a fonte, não o teste.
- **Só corrigir o dotenv, sem o gate:** descartada. O ponto cego continuaria: qualquer novo `console.error` vindo do projeto na suíte de banco passaria verde.
- **Estender o detector a `DeprecationWarning` do Node:** não adotada agora. O gate atual cobre `console.error`, `console.warn`, `act(...)` e `Not implemented: navigation`; o aviso do `pg` foi corrigido na origem. Ampliar o detector fica para quando houver um caso real que ele não veja.
- **Aplicar `quiet: true` aos ~15 scripts que chamam `dotenv.config()` direto:** não adotada nesta rodada. Esses scripts não são importados pela suíte e não alcançam o gate; ficam registrados como dívida documentada.

## Consequências

### Positivas

- A suíte de banco real deixa de emitir `console.error` e o job passa a **falhar** se o ruído voltar, em paridade com o job `coverage`.
- O teste de regressão de `load-env` usa o dotenv real (sem mock) e prova a ausência do banner **e** a injeção da variável; ele falha antes da correção e passa depois.
- O adapter de teste deixa de usar um padrão removido no `pg@9`, sem mudar a asserção das 7 queries `COUNT(*) FILTER`.
- A decisão não cria filtro global nem enfraquece o ADR-0020: o ruído é removido na origem e o gate continua visível.

### Negativas e riscos

- O gate novo é **bloqueante**: um `console.error` legítimo e intencional na suíte de banco passa a exigir supressão local + asserção (ADR-0020), não um filtro global.
- `quiet: true` depende da opção suportada pelo dotenv em uso (18.0.10). Um downgrade para versão anterior a 17 pode ignorar a opção e o banner voltar; o gate acusaria.
- Os scripts que chamam `dotenv.config()` fora de `loadEnv()` continuam imprimindo o banner quando executados pela CLI; não são cobertos por esta decisão.
- O teste de `load-env` troca o `cwd` para um diretório temporário; se o Jest passar a rodar arquivos em `worker_threads` (onde `process.chdir` não é permitido), o teste precisa ser reescrito para um processo filho.

## Revisão

Reavaliar se: (a) o dotenv mudar o canal ou a semântica do banner; (b) a suíte de banco precisar de um `console.error` intencional (nesse caso, aplicar o helper local do ADR-0020 e manter o gate); (c) o gate acusar falso positivo recorrente; ou (d) o Jest mudar o modelo de execução e inviabilizar `process.chdir` no teste.
