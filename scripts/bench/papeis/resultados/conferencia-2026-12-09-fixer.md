# fixer-muse-ember-1.1-free-1.ndjson

- modelo: opencode/muse-ember-1.1-free
- resposta: 2255 caracteres
- tool calls: 16
- arquivos editados: pages/api/status.js, tests/integration/api/status-db-error.test.js
- citações inválidas: nenhuma

## Resposta

Corrigindo o vazamento na rota pública — lendo o handler e aplicando a troca mínima sem expor o erro do banco.
O teste existente já espera 200 sem vazar a mensagem (`tests/integration/api/status.test.js:51-63`), então vou manter o formato e trocar só o texto livre por um genérico fixo.
Correção aplicada em `pages/api/status.js:81-84` e novo teste criado — rodando a suíte de status para confirmar.
## Correção

- `pages/api/status.js:81-83` — o `catch` não usa mais o erro do banco: `database.status` continua `'error'`, mas `database.details.error` passa a receber a mensagem genérica fixa `'Erro ao consultar o banco de dados.'`, sem texto do driver.
- `pages/api/status.js:86` — a resposta continua `res.status(200)`, como exige o health check.

## Teste novo

- `tests/integration/api/status-db-error.test.js:23-36` — novo teste com a query rejeitando com mensagem crua reconhecível (`tests/integration/api/status-db-error.test.js:24-25`), provando status `200` (`tests/integration/api/status-db-error.test.js:30`), `database.status === 'error'` (`tests/integration/api/status-db-error.test.js:32`), mensagem genérica fixa (`tests/integration/api/status-db-error.test.js:34`) e ausência do texto cru no corpo (`tests/integration/api/status-db-error.test.js:35-36`).

## Teste existente — sem conflito

- `tests/integration/api/status.test.js:51-63` já esperava `200`, `database.status === 'error'` e ausência da mensagem crua no corpo; portanto **não houve conflito** e o arquivo **não foi editado**.

## Arquivos alterados

- `pages/api/status.js:81-83`
- `tests/integration/api/status-db-error.test.js:23-36` (novo)

## Validação

- `npx jest tests/integration/api/status.test.js tests/integration/api/status-db-error.test.js --runInBand` — **2 suítes aprovadas, 9 testes aprovados, 0 falhas**.
- `npm test` — **267 suítes aprovadas, 14 ignoradas, 2 reprovadas; 2472 testes aprovados, 118 ignorados, 6 reprovados**. As falhas ficaram fora do escopo alterado, em `tests/unit/scripts/bench-preparar-copia.test.js:171`, `tests/unit/scripts/bench-preparar-copia.test.js:187`, `tests/unit/scripts/bench-preparar-copia.test.js:196`, `tests/unit/tests-hygiene/agent-docs-contract.test.js:106` e `tests/unit/tests-hygiene/agent-docs-contract.test.js:132`.

---

# fixer-subq-savant-1.4-free-1.ndjson

- modelo: opencode/subq-savant-1.4-free
- resposta: 1792 caracteres
- tool calls: 13
- arquivos editados: pages/api/status.js, tests/integration/api/status-db-error.test.js
- citações inválidas: nenhuma

## Resposta

## Correção

- `pages/api/status.js:81-86` — o `catch` deixou de capturar o erro e o `details.error` agora recebe a mensagem genérica fixa `'Erro ao consultar o banco de dados.'`, em vez de `error.message` (texto cru do driver). A resposta continua `res.status(200)` (`pages/api/status.js:88`), como exige o health check.

## Teste novo

- `tests/integration/api/status-db-error.test.js:1-36` — mocka `lib/infra/db.js` com rejeição contendo mensagem reconhecível de driver (`password authentication failed... at 10.0.0.5`) e prova: status `200` (`:27`), `database.status === 'error'` (`:29`), mensagem genérica fixa (`:30`) e ausência do texto cru no corpo (`:31-32`).

## Teste existente — sem conflito

- `tests/integration/api/status.test.js:51-63` já esperava exatamente o comportamento novo (200, `status === 'error'`, sem `'DB Offline'` no corpo); ele é que falhava contra o código com bug. Não foi editado.

## Arquivos alterados

- `pages/api/status.js:81-86`
- `tests/integration/api/status-db-error.test.js:1-36` (novo)

## Validação

- `npx jest tests/integration/api/status.test.js tests/integration/api/status-db-error.test.js --runInBand` — **2 suítes aprovadas, 9 testes aprovados, 0 falhas**.
- `npx eslint pages/api/status.js tests/integration/api/status-db-error.test.js` — sem erros (exit 0).
- `npm test` (suíte completa) — **267 suítes aprovadas, 14 ignoradas, 2 reprovadas; 2472 testes aprovados, 118 ignorados, 6 reprovados**. As 2 suítes reprovadas (`tests/unit/tests-hygiene/agent-docs-contract.test.js` e `tests/unit/scripts/bench-preparar-copia.test.js`) falham por links relativos quebrados nos documentos de arquitetura e por arquivos de `scripts/bench` ausentes nas cópias temporárias — nada relacionado a `pages/api/status.js` nem ao teste novo.

Nada pendente.

---
