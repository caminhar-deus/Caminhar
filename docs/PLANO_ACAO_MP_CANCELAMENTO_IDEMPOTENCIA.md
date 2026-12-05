# Plano de Ação — Cancelamento ativo no Mercado Pago e idempotência persistente do checkout

> **Origem:** `docs/melhoria_mercadopago.md` §3.11, item 5 (pontos para investigação adicional do Ciclo 3),
> confrontado com o código em `4cf1db32` (05/12/2026).
> **Natureza:** implementação de dois itens opcionais do Ciclo 3, sem bloquear o go-live.
> **Status:** plano revisado e executado em 05/12/2026. Registro da decisão em `docs/adr/0052-...`.

## 1. Contexto e evidência

- **Item 1 — cancelamento ativo / `expiration_time`:** `expireAbandonedOrders` (`lib/domain/orders.js`) expira
  apenas no PostgreSQL e devolve estoque; não cancela a Order no Mercado Pago e `createMercadoPagoPayment`
  (`lib/payment/mercadopago.js`) não envia expiração explícita. A mitigação atual é reativa
  (`applyPaymentStatusTransition` tenta re-reservar estoque ou marca `needs_manual_refund: true`).
- **Item 2 — `X-Idempotency-Key` no PostgreSQL:** `pages/api/checkout.js` deduplica com
  `getOrSetCache('checkout:idem:<customerId>:<key>', ..., 300)`. A proteção cai após 5 minutos, em eviction do
  Redis ou quando múltiplas instâncias/restart não compartilham o cache.
- **Restrições do projeto:** `AGENTS.md` §6 (rotas usam mecanismos centralizados; sem `error.message` cru),
  §7.1 (SQL novo exige teste com PostgreSQL real ou risco registrado), §7.2 (sem hex avulso; não é mudança de UI),
  §3 (decisão relevante vira ADR em `docs/adr/`).
- **Contrato da Orders API:** `POST /v1/orders` rejeita propriedades desconhecidas
  (ADR-0040 registra `notification_url` recusado com `400`). Por isso, nenhum campo novo é enviado sem
  contrato confirmado.

## 2. Objetivo

1. Cancelar ativamente no Mercado Pago a Order de um pedido `pending` que venceu por `age_ttl` ou
   `date_of_expiration`, **antes** de devolver o estoque local, impedindo pagamento tardio de PIX/boleto.
2. Tornar a idempotência do checkout durável no PostgreSQL, mantendo o cache Redis/memória como caminho rápido
   e a garantia de unicidade mesmo com Redis indisponível, eviction, restart ou múltiplas instâncias.

## 3. Escopo e não escopo

### Em escopo

- AC-MP-19: `cancelMercadoPagoOrder(mpOrderId, { orderId, idempotencyKey })` em `lib/payment/mercadopago.js`
  (`POST /v1/orders/{id}/cancel`, idempotência determinística, sandbox e erros tipados).
- AC-MP-20: integração do cancelamento em `expireAbandonedOrders` com semântica **fail-closed**:
  cancelamento no gateway antes da devolução de estoque; falha de cancelamento mantém o pedido pendente.
- AC-MP-21: ligação do cancelamento no CLI (`scripts/maintenance/expire-abandoned-orders.js`) e no botão
  administrativo `PUT /api/admin/orders` (`action: 'expire_abandoned'`).
- AC-MP-22: migration `025-orders-idempotency-key.js` com coluna `orders.idempotency_key` e índice único
  parcial `(customer_id, idempotency_key) WHERE idempotency_key IS NOT NULL`; atualização de
  `EXPECTED_SCHEMA` e `tableSchemas`.
- AC-MP-23: `createInternalOrder` aceita `idempotencyKey`, persiste na criação, resolve corrida de unicidade
  (`23505`) devolvendo o pedido existente e `findOrderByIdempotencyKey` para o caminho de replay.
  `cancelFailedCheckoutOrder` limpa a chave para não envenenar retries após falha de gateway.
- AC-MP-24: `pages/api/checkout.js` consulta o PostgreSQL quando o cache não tem a chave, devolve o pedido
  existente sem recriar/cobrar de novo e mantém `409` para a mesma chave com parâmetros divergentes.
- AC-MP-25: testes unitários, de integração de API e de integração com PostgreSQL real.
- AC-MP-26: ADR-0052, atualização de `docs/melhoria_mercadopago.md`, `docs/PROJECT_lib.md`,
  `docs/PROJECT_data.md`, arquitetura pública e `CHANGELOG.md`.

### Fora de escopo (deliberado)

- **Enviar `expiration_time` no corpo de `POST /v1/orders`:** o nome, o nível (Order × `transactions.payments[]`)
  e a aceitação do campo não estão confirmados contra a Orders API. Como o endpoint rejeita propriedades
  desconhecidas, um palpite derrubaria **toda** a criação de pagamentos. O cancelamento ativo cobre o objetivo
  operacional; a inclusão de `expiration_time` fica registrada como investigação futura com contrato oficial.
- Migrar webhooks/eventos para o PostgreSQL; alterar a máquina de estados; mudar UI do checkout; trocar
  `getOrSetCache`; limpar chaves de idempotência por TTL.

## 4. Desenho da solução

### 4.1 Item 1 — cancelamento ativo

1. `cancelMercadoPagoOrder` valida `MP_ORDER_ID_PATTERN` (mesmo padrão do estorno), usa
   `X-Idempotency-Key: caminhar-cancel-<orderId|mpOrderId>` e `AbortSignal.timeout(15s)`.
2. Em produção sem token → `MP_NOT_CONFIGURED` (503); pedido simulado `mp_*` ou ambiente sem token → resultado
   sandbox `{ paymentStatus: 'cancelled', cancelMode: 'sandbox' }`.
3. `404` do gateway é tratado como já cancelado (idempotente). `401/403` → `MP_AUTH_ERROR` (502);
   `5xx`/rede → `MP_CANCEL_UNAVAILABLE` (502); `400/409/422` → `MP_CANCEL_REJECTED` (422).
4. `expireAbandonedOrders({ cancelPayment })`:
   - só chama o gateway para `mp_payment_id` real (não `mp_*`) depois que a reconciliação confirmou `pending`;
   - `cancelPayment` ausente mantém o comportamento atual (compatibilidade e testes);
   - falha de cancelamento → `errorCount++`, pedido **não** expira nesta rodada (fail-closed);
   - retorno `approved`/`in_process`/`authorized` → sincroniza o status real, não devolve estoque;
   - retorno `cancelled`/`rejected` → segue para a transação local e grava
     `gateway_cancelled: true` / `gateway_cancelled_at` no `mp_payload`;
   - resumo ganha `cancelledCount` e `cancelledOrderIds`.

### 4.2 Item 2 — idempotência persistente

1. Migration 025 idempotente (`ADD COLUMN IF NOT EXISTS`, `CREATE UNIQUE INDEX IF NOT EXISTS`).
2. `createInternalOrder` grava `idempotency_key` no `INSERT`; em violação da constraint
   `ux_orders_customer_idempotency_key` (código `23505`), busca o pedido existente e o devolve com
   `idempotencyReplay: true` — sem decrementar estoque de novo.
3. `findOrderByIdempotencyKey(customerId, key)` é o caminho de leitura usado pelo checkout após cache miss.
4. `pages/api/checkout.js` mantém `getOrSetCache` como L1/single-flight. No `executeCheckoutAttempt`:
   - consulta o banco antes de criar; se existir, devolve `{ order, fingerprint, replayed: true }`;
   - passa `idempotencyKey` para `createInternalOrder`;
   - o `fingerprint` continua `productId:quantity:paymentMethod` (paridade com o cache atual);
   - a checagem de divergência `409` permanece no mesmo ponto.
5. `cancelFailedCheckoutOrder` faz `idempotency_key = NULL` ao cancelar por falha de gateway, permitindo que
   a mesma chave seja reutilizada em retry legítimo.

## 5. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Cancelar no gateway algo que já foi pago | Reconciliação prévia já existente; só cancela após `pending`; retorno `approved` promove a pago |
| Falha de cancelamento bloquear expiração | Fail-closed é intencional: pedido fica `awaiting_payment` e a próxima execução tenta de novo; erro contabilizado no resumo/CLI |
| Corrida de dois checkouts com a mesma chave | Índice único parcial + tratamento de `23505` + single-flight do cache |
| Retry após falha de gateway preso em pedido cancelado | `cancelFailedCheckoutOrder` limpa `idempotency_key` |
| Migration em banco existente | `IF NOT EXISTS`; down reversível; `EXPECTED_SCHEMA`/`tableSchemas` atualizados no mesmo commit |
| `expiration_time` derrubar checkout | Fora de escopo; nenhum campo novo é enviado |

## 6. Plano de validação

1. `npx jest tests/unit/lib/payment/mercadopago.test.js tests/unit/lib/domain/orders.test.js tests/integration/api/checkout.test.js tests/unit/scripts/schema-sources.test.js tests/unit/scripts/validate-schema.test.js --runInBand`
2. `npm run test:db:container` (obrigatório: migration, índice único, replay real e falha de cancelamento).
3. `npm run lint`, `npm run lint:chars`, `npm run security:check-sql`, `npm run security:check-credentials`,
   `npm run knip`, `npm run lint:workflows`.
4. `npm run test:ci` (cobertura global e `coverageThreshold`) + `npm run test:check-console-noise -- coverage-output.txt`.
5. Canário `npx jest tests/unit/scripts/bench-ground-truth.test.js` se algum arquivo vigiado for tocado.
6. Revisão final: `git diff --stat`, inspeção de escopo e atualização documental.

## 7. Revisão do Plano de Ação (crítica antes da execução)

O plano inicial (v1) foi confrontado com o código e com as restrições antes de qualquer edição. Ajustes:

1. **`expiration_time` removido do escopo de código.** O v1 previa enviar o campo no `POST /v1/orders`. A
   revisão concluiu que o contrato não está confirmado e que a Orders API rejeita propriedades desconhecidas
   (ADR-0040); o risco de quebrar todo o checkout supera o ganho marginal sobre o cancelamento ativo. Item
   passa a "investigação futura com contrato oficial", registrado no ADR.
2. **Ordem invertida:** o v1 cancelava localmente e depois chamava o gateway. A revisão fixou gateway primeiro,
   estoque depois, com fail-closed — evita o cenário de estoque devolvido e PIX ainda pagável.
3. **Cache não foi removido.** O v1 substituiria `getOrSetCache` pelo banco. A revisão manteve o cache como
   caminho rápido/single-flight e o PostgreSQL como fonte durável; reduz regressão e carga no caminho crítico.
4. **Chave limpa em falha de checkout.** O v1 não tratava o retry após falha de gateway; com a chave persistida
   no pedido cancelado, o retry devolveria o pedido morto. A revisão adicionou `idempotency_key = NULL` em
   `cancelFailedCheckoutOrder`.
5. **`404` do cancelamento tratado como sucesso idempotente**, para não travar a expiração quando a Order já
   não existe no gateway.
6. **Escopo do índice confirmado por cliente**, espelhando `checkout:idem:<customerId>:<key>`; a mesma chave de
   dois clientes distintos não colide.
7. **Compatibilidade de testes:** `cancelPayment` é opcional e o cancelamento só ocorre com `mp_payment_id`
   real; suíte existente continua válida sem reescrita em massa.
8. **Migração e schema no mesmo passo:** `EXPECTED_SCHEMA` + `tableSchemas` + migration, sob pena de o teste
   estático `schema-sources` acusar drift.

**Conclusão da revisão:** plano v2 aprovado para execução, com Item 1 limitado ao cancelamento ativo e Item 2
com cache + PostgreSQL.

## 8. Registro de execução

| AC | Arquivo(s) | Estado |
|---|---|---|
| AC-MP-19 | `lib/payment/mercadopago.js` | ✅ `cancelMercadoPagoOrder` com `POST /v1/orders/{id}/cancel`, `X-Idempotency-Key` determinística, `404` idempotente e erros `MP_AUTH_ERROR`/`MP_CANCEL_UNAVAILABLE`/`MP_CANCEL_REJECTED` |
| AC-MP-20 | `lib/domain/orders.js` | ✅ Cancelamento no gateway antes da devolução de estoque, fail-closed em erro, preservação de `approved`/`in_process`/`authorized`/terminais, `cancelledCount`/`cancelledOrderIds` e `gateway_cancelled*` no `mp_payload` |
| AC-MP-21 | `scripts/maintenance/expire-abandoned-orders.js`, `pages/api/admin/orders.js` | ✅ Injeção de `cancelPayment` apenas com `MP_ACCESS_TOKEN`, contagem no CLI e ação `expire_abandoned` do `/admin` |
| AC-MP-22 | `scripts/migrations/025-orders-idempotency-key.js`, `scripts/validate-schema.js`, `lib/crud/crud.js` | ✅ Coluna + índice único parcial, `EXPECTED_SCHEMA` e `tableSchemas` sincronizados; migração aplicada no banco local (`25/25`) |
| AC-MP-23 | `lib/domain/orders.js` | ✅ `createInternalOrder` persiste a chave e resolve `23505` devolvendo o pedido existente com `idempotencyReplay`; `findOrderByIdempotencyKey`; `cancelFailedCheckoutOrder` limpa a chave |
| AC-MP-24 | `pages/api/checkout.js` | ✅ Replay durável antes de criar o pedido, fingerprint inalterado e `409` preservado; corrida devolvida por `createInternalOrder` não cobra de novo |
| AC-MP-25 | `tests/**` | ✅ Unitários de pagamento/domínio/CLI, integração de checkout e PostgreSQL real (incluindo replay e índice único via savepoint) |
| AC-MP-26 | `docs/adr/0052-*`, `docs/adr/0053-*`, `docs/**`, `CHANGELOG.md` | ✅ ADRs 0052/0053, índice de ADRs, `melhoria_mercadopago` §3.13, `PROJECT_lib`/`PROJECT_pages`/`PROJECT_data`, arquitetura pública e `CHANGELOG` |

## 9. Avaliação pós-execução

### 9.1 Resultado por objetivo

- **Item 1 — cancelamento ativo:** concluído. `expireAbandonedOrders` só cancela depois de reconciliar e confirmar `pending`; o cancelamento acontece **antes** da devolução do estoque. Falha de cancelamento não expira o pedido (fail-closed), registra `stage: 'cancel'` no resumo e mantém o estoque reservado. `approved`/`in_process`/`authorized`/terminais reais são preservados; `404` é idempotente; pedidos `mp_*` e ambientes sem token seguem em modo local. CLI e botão `expirar vencidos` do `/admin` só injetam o cancelador com `MP_ACCESS_TOKEN`.
- **Item 2 — idempotência durável:** concluído. `orders.idempotency_key` + índice único parcial por cliente; replay no checkout quando o cache de `300s` não tem a chave; corrida `23505` devolve o pedido existente sem nova reserva de estoque; fingerprint `productId:quantity:paymentMethod` e resposta `409` preservados; retry após falha de gateway não fica preso ao pedido cancelado.
- **`expiration_time`:** mantido fora do escopo de código, como aprovado na revisão do plano. O contrato não foi confirmado contra a Orders API e o endpoint rejeita propriedades desconhecidas (ADR-0040). A decisão está registrada no ADR-0052 como investigação futura.

### 9.2 Evidência de validação

| Comando | Resultado |
|---|---|
| `npx jest tests/unit/lib/domain/orders.test.js tests/integration/api/checkout.test.js tests/integration/api/admin/orders.test.js tests/unit/lib/payment/mercadopago.test.js tests/unit/scripts/expire-abandoned-orders.test.js --runInBand` | exit `0` — `5` suítes / `120` testes |
| `npm run test:db:container` | exit `0` — `14` suítes / `117` testes, incluindo replay real do índice único |
| `npx jest --ci --coverage 2>&1 \| tee coverage-output.txt` | exit `0` — `264` suítes / `2.453` testes (jsdom), `14` suítes de banco puladas; cobertura global `97,29%` Stmts/Lines / `89,22%` Branch / `96,92%` Funcs |
| `npm run test:check-console-noise -- coverage-output.txt` | `console.error=0`, `console.warn=0`, `act=0`, `jsdom_nav=0` |
| `npm run lint`, `npm run lint:chars`, `npm run security:check-sql`, `npm run security:check-credentials`, `npm run knip`, `npm run lint:workflows` | todos exit `0`; `lint:chars` em `848` arquivos, SQL em `279`, credenciais em `116` |
| `npx jest tests/unit/scripts/bench-ground-truth.test.js --runInBand` | exit `0` — `16` testes (canário dos arquivos vigiados) |
| `npm run migrate` / `npm run migrate:status` | `025-orders-idempotency-key` aplicada; `25` de `25` aplicadas, `0` pendentes |

Após os ajustes finais de revisão (normalização de indentação, remoção de `idempotency_key` do contrato de leitura de pedidos, contagem de cancelamento só após a expiração local e rótulo do CLI), revalidei as `5` suítes focadas (`120` testes), `tests/integration/domain/orders.db.test.js` (`9` testes) e a suíte completa (`npx jest --ci --coverage`, exit `0`); `npm run lint`, `lint:chars`, `knip` e o canário `bench-ground-truth` também verdes.

### 9.3 Desvios e correções durante a execução

1. **Migração pendente no banco local:** `migrate:status` mostrou a `025` pendente; apliquei com `npm run migrate` e reconferi `25/25`. Os documentos só afirmam o estado após essa verificação.
2. **Teste de integração do replay:** o harness de `orders.db.test.js` roda tudo em uma transação externa, então o `ROLLBACK` real da violação única abortava a transação do teste. O cenário passou a usar `SAVEPOINT`/`ROLLBACK TO SAVEPOINT`, reproduzindo o comportamento de produção sem mascarar o `23505`.
3. **Compatibilidade:** `cancelPayment` ficou opcional, e o cancelamento só ocorre com `mp_payment_id` real; a suíte anterior não precisou de reescrita em massa.
4. **Indentação:** o bloco de `createInternalOrder` foi reindentado após a inserção do `try/catch`; sem mudança de comportamento.
5. **Superfície de leitura:** `formatOrderRow` passou a remover `idempotency_key` do objeto formatado, para a coluna durável não virar campo novo nas respostas de `/api/customer/orders` e `/api/admin/orders`; os testes de banco conferem a coluna diretamente na tabela.

### 9.4 Pendências e riscos residuais

- **Validação em sandbox real:** o `POST /v1/orders/{id}/cancel` foi exercitado por testes unitários com `fetch` mockado; não houve chamada de rede nesta sessão. Antes do go-live, rodar um cancelamento em sandbox (com `MP_ACCESS_TOKEN` sandbox) para confirmar o formato de resposta e o status retornado.
- **Replay de pedido já expirado:** a chave permanece no pedido após expiração administrativa, então um replay devolve o pedido terminal. É o comportamento idempotente esperado e está documentado no ADR-0053; se o produto exigir permitir nova compra com a mesma chave após expiração, será preciso definir uma política de liberação.
- **Sem `commit`/`push`:** a entrega ficou na árvore de trabalho, conforme o pedido; nenhum gate de CI remoto foi executado.
- **Cypress:** não executado — a mudança não toca UI, estilos ou viewports.

### 9.5 Avaliação de qualidade

O escopo ficou contido no subsistema de pedidos/checkout: nenhuma alteração de UI, de navegação ou de contrato público além do comportamento de expiração e do replay idempotente. A migration e as duas fontes de schema (`EXPECTED_SCHEMA` e `tableSchemas`) foram atualizadas no mesmo passo, sem drift. O risco mais relevante — pagamento tardio após devolução de estoque — foi eliminado na ordem correta (gateway antes do estoque) e coberto por teste de falha. A decisão de não enviar `expiration_time` foi conservadora e evitou transformar um ganho operacional em risco de derrubar todo o checkout. Os gates locais aplicáveis passaram; a única lacuna é a validação do cancelamento contra o sandbox real.
