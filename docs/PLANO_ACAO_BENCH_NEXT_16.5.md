# Plano de Ação — canário do bench quebrado pelo bump do Next 16.4.6 → 16.5.0

**Status:** executado e verificado em 03/12/2026.
**Origem:** job `coverage` do run `47090891033` (`Lint & Test Coverage Gate`, commit `9b0ea831`,
"ATT - Melhorias Agentes e Skills") — `https://github.com/caminhar-deus/Caminhar/actions/runs/47090891033/job/144199206836`.

## 1. Diagnóstico (evidência conferida)

| Evidência | Fato |
|---|---|
| `gh run view 47090891033` | `coverage` falhou em 2m59s; `lint` e `coverage-report` passaram. |
| Step que falhou | `Run Tests with Coverage` (exit 1). |
| Suíte | `tests/unit/scripts/bench-ground-truth.test.js:159` — `explorer está calibrado contra o disco`. |
| Total do job | 1 suíte falhou, 256 passaram; 1 teste falhou, 2370 passaram. |
| Problemas reportados | 3 âncoras + 1 afirmação, todas apontando `node_modules/next/dist/docs/01-app/...`. |
| Reprodução local | `npx jest tests/unit/scripts/bench-ground-truth.test.js` → mesmos 4 problemas (Next 16.5.0 instalado). |
| Causa raiz | O commit `9b0ea831` subiu `next` de `^16.4.6` para `^16.5.0`. O Next 16.5.0 **reorganizou a doc embutida**: `node_modules/next/dist/docs/01-app/03-api-reference/...` virou `node_modules/next/dist/docs/app/api-reference/...` (sem os prefixos numéricos). |

Consequência no instrumento do `explorer` (`scripts/bench/ground-truth.js` e
`scripts/bench/papeis/gabarito-explorer.md`, Parte B):

1. `route.md` citado em `01-app/03-api-reference/03-file-conventions/` não existe mais; o
   arquivo real é `app/api-reference/file-conventions/route.md` e a frase-chave
   ("You can [revalidate cached data]") passou da linha `270` para a `271`.
2. `headers.md` citado em `01-app/03-api-reference/05-config/01-next-config-js/` não existe
   mais; o conteúdo real está em `app/api-reference/config/next-config-js/headers.md`, com as
   âncoras nas linhas `397`, `424` e `431` (as mesmas de antes, só o caminho mudou).
3. O `headers.md` de `docs/pages/...` virou um stub de 466 bytes que aponta para o doc do App
   Router: a doc é **compartilhada** entre os dois routers, então o gabarito não deve mais
   chamá-la de "Pages Router".

O canário funcionou como projetado: a doc instalada mudou e o instrumento foi acusado. Pela
regra do `AGENTS.md` §7.1 / ADR-0008, a recalibração é obrigatória na mesma rodada.

## 2. Escopo

**Dentro:**

1. `scripts/bench/ground-truth.js` — instrumento `explorer`: caminhos das 3 âncoras e da
   afirmação de contagem (`route.md` sem `cache-control`).
2. `scripts/bench/papeis/gabarito-explorer.md` — Parte B: caminho, faixa de linhas, frase-chave
   em `:271`, anotação de versão (`16.5.0`) e correção de "Pages Router" para doc compartilhada.
3. `docs/adr/0008-modelos-free-por-agente-sem-repeticao.md` — seção datada registrando a
   recalibração (fonte oficial da decisão do bench).
4. `CHANGELOG.md` — bullet sob `## [Não publicado]` (sem tocar no item de MCP já presente e
   ainda não commitado por outra sessão).
5. Este plano, com revisão, execução e avaliação.

**Fora (não mexer):**

- Trechos históricos do ADR-0008 e de `docs/PENDENCIAS_scripts_testes.md` que citam o layout
  antigo: são registro do que foi medido na data, não contrato vigente.
- Comentário de `scripts/bench/citacoes.js:103-106` (descreve citações medidas em nov/2026).
- Arquivos com alteração não commitada de outra sessão (`.opencode/oh-my-opencode-slim.json`,
  `opencode.jsonc`, `docs/AGENTS_OPERACAO.md`, `docs/retorno_da_semana.md`, `CHANGELOG.md` no
  trecho de MCP, `docs/PLANO_ACAO_MCP_OPENCODE_CONSOLE.md`, `docs/adr/0048-...md`).

## 3. Passos

1. Atualizar os caminhos no `INSTRUMENTOS.explorer` de `ground-truth.js` (3 âncoras + 1
   afirmação), com comentário curto sobre a reestruturação do 16.5.0.
2. Reescrever a Parte B do `gabarito-explorer.md` com os caminhos e linhas conferidos no disco.
3. Rodar `npx jest tests/unit/scripts/bench-ground-truth.test.js` e a pasta
   `tests/unit/scripts/` inteira.
4. Rodar `npm run lint` e `npm run lint:chars` (gates do CI).
5. Registrar a decisão no ADR-0008 e no `CHANGELOG.md`.
6. Revisar o diff final e avaliar o resultado.

## 4. Riscos e reversão

- Risco baixo: só metadado de instrumento de medição, nenhum código de produto.
- Risco real: recalibrar contra a doc **errada** (ex.: citar o stub de `docs/pages/`). Mitigado
  conferindo o conteúdo das linhas antes de escrever e deixando o canário validar.
- Reversão: `git checkout -- scripts/bench/ground-truth.js scripts/bench/papeis/gabarito-explorer.md`.

## 5. Revisão do plano (antes de executar)

- **Premissa conferida:** a doc mudou de layout, não só de número de linha? Sim —
  `01-app/03-api-reference/03-file-conventions/` não existe; `app/api-reference/file-conventions/`
  existe.
- **Premissa conferida:** as três âncoras de `headers.md` continuam nas linhas `397/424/431`?
  Sim, `grep -n` confirmou.
- **Premissa conferida:** a frase de `route.md` ocorre uma única vez (o verificador exige todas
  as ocorrências cobertas)? Sim, `grep -c` → 1, na linha `271`.
- **Lacuna encontrada na 1ª versão do plano:** trocar só o caminho no `ground-truth.js` faria o
  canário falhar de novo, porque a âncora exige que o **gabarito** cite a linha exata e o
  gabarito aponta `:270`. Por isso o passo 2 é obrigatório, não cosmético.
- **Lacuna encontrada na 1ª versão do plano:** o gabarito chama o `headers.md` de "Pages
  Router"; no 16.5.0 esse arquivo é stub. Citar o stub deixaria o instrumento apontando para
  466 bytes sem as âncoras — corrigido no escopo (item 2).
- **Lacuna encontrada na 1ª versão do plano:** a anotação "Next 16.4.2 instalado" já estava
  velha (ADR-0008 registrava 16.4.4) e o ADR manda atualizá-la no próximo recalibramento —
  incluído no escopo.
- **Fora de escopo confirmado:** nenhum outro teste referencia `01-app` (`grep -rn "01-app"
  tests/` → vazio), então o conserto é local ao instrumento.

## 6. Execução (registro)

- `scripts/bench/ground-truth.js`: 3 âncoras e 1 afirmação do `explorer` apontando para
  `docs/app/api-reference/...`.
- `scripts/bench/papeis/gabarito-explorer.md`: Parte B recalibrada (`:269-293`, frase em
  `:271`, `headers.md` `:395-399`/`:424`/`:431`, versão `16.5.0`, doc compartilhada).
- `docs/adr/0008-...md`: seção "03/12/2026: bump do Next 16.5.0 reestruturou a doc instalada".
- `CHANGELOG.md`: bullet em `## [Não publicado]`.

## 7. Avaliação (depois de executar)

**Comandos e saídas (03/12/2026):**

| Comando | Resultado |
|---|---|
| `npx jest tests/unit/scripts/bench-ground-truth.test.js` | `16 passed` / `16 total` — os 5 instrumentos voltaram a fechar contra o disco. |
| `npx jest tests/unit/scripts` | `38 suites` / `345 tests` passando — nenhum outro teste dependia do layout antigo. |
| `npm run lint` | exit `0`. |
| `npm run lint:chars` | `OK: nenhum caractere não-latina inesperado em 829 arquivo(s)`. |
| `grep -rn "01-app" tests/` | vazio — o acoplamento era só o instrumento. |

**O que mudou:** 2 arquivos de instrumento (`scripts/bench/ground-truth.js`,
`scripts/bench/papeis/gabarito-explorer.md`), o registro no ADR-0008, o bullet no
`CHANGELOG.md` e este plano. Nenhum código de produto, nenhum teste de produto.

**O que ficou de fora (de propósito):** trechos históricos do ADR-0008 e de
`docs/PENDENCIAS_scripts_testes.md` que citam o layout `01-app/...` — registram o que foi
medido na data; o contrato vigente é o instrumento. O comentário de `citacoes.js:103-106`
também foi preservado (descreve citações medidas em nov/2026).

**Validação na CI (03/12/2026, run `47099886801`, commit `7d438033`):** `Lint & Test Coverage
Gate`, `Test Coverage Gate (banco real)` e `E2E Isolated (Cypress)` todos `success`. O job
`coverage` fechou com `PASS tests/unit/scripts/bench-ground-truth.test.js`, `257/257` suítes e
`2371/2486` testes (antes: `1 failed` / `256 passed`).

**Pendências:** nenhuma do conserto. O push saiu no commit `7d438033` ("ATT - Bench and
OpenCode_Console"), que agrupou este trabalho com a frente do `opencode_console`/ADR-0048 já
presente na árvore. Se o Next subir de minor de novo, o mesmo canário acusa e a recalibração é
a mesma receita.

**Risco residual:** baixo. O instrumento passou a citar caminhos que existem hoje no pacote
instalado; se o Next mudar a doc outra vez, o canário reprova de novo — que é o comportamento
desejado.

