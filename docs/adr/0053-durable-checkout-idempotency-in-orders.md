# ADR-0053: Idempotência durável do checkout em `orders.idempotency_key`

- **Status:** Aceito
- **Data:** 2026-12-05
- **Relacionados:** [ADR-0044](0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md), [ADR-0039](0039-mercadopago-checkout-tokenizacao-e-alinhamento-de-schema.md), `docs/PLANO_ACAO_MP_CANCELAMENTO_IDEMPOTENCIA.md`

## Contexto

Desde o [ADR-0044](0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md), o checkout deduplica tentativas com `getOrSetCache('checkout:idem:<customerId>:<key>', ..., 300)`. O mecanismo cobre duplo clique e retry de rede, mas perde a proteção:

- depois de 5 minutos;
- em eviction do Redis;
- com Redis indisponível e múltiplas instâncias sem cache compartilhado;
- após restart da aplicação.

O `docs/melhoria_mercadopago.md` §3.11 item 5 registrou a persistência em PostgreSQL como investigação futura para maior volume/múltiplas instâncias. O [ADR-0044](0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md) já previa reavaliar a decisão “se houver demanda de idempotência multi-dia”.

## Decisão

Persistir a chave `X-Idempotency-Key` do checkout em `orders.idempotency_key` (migration `025-orders-idempotency-key`), com índice único parcial por cliente:

```sql
UNIQUE (customer_id, idempotency_key) WHERE idempotency_key IS NOT NULL
```

O cache continua como caminho rápido (L1 memória + L2 Redis, com single-flight). O PostgreSQL passa a ser a fonte durável:

1. `pages/api/checkout.js` consulta `findOrderByIdempotencyKey(customerId, key)` quando o cache não tem a chave; se o pedido existir, devolve `201` com o mesmo pedido, sem recriar nem cobrar de novo.
2. `createInternalOrder` grava a chave no `INSERT`. Em violação da constraint `ux_orders_customer_idempotency_key` (código `23505`), o rollback desfaz a reserva de estoque e o pedido existente é devolvido com `idempotencyReplay: true`.
3. A mesma chave com `productId:quantity:paymentMethod` divergente continua respondendo `409`, preservando o contrato atual.
4. `cancelFailedCheckoutOrder` faz `idempotency_key = NULL` ao cancelar por falha de gateway, para que um retry legítimo com a mesma chave não receba um pedido morto.
5. O escopo é por `customer_id`, espelhando a chave de cache; a mesma chave de dois clientes não colide.
6. `EXPECTED_SCHEMA` e `tableSchemas` foram atualizados no mesmo commit para manter o drift zero.

## Alternativas consideradas

- **Manter apenas o cache Redis/memória:** descartada por perder a garantia em eviction, restart, Redis indisponível ou múltiplas instâncias.
- **Tabela dedicada `checkout_idempotency`:** descartada por duplicar o ciclo de vida do pedido e exigir limpeza/TTL própria; a coluna em `orders` já tem o dado e o índice certo.
- **Índice único global em `idempotency_key`:** descartada porque a chave é gerada pelo cliente e o escopo atual do cache é por comprador; global aumentaria colisões sem ganho.
- **Substituir o cache pelo banco:** descartada por adicionar uma query no caminho crítico e perder o single-flight; o cache e o banco são complementares.

## Consequências

### Positivas

- Idempotência sobrevive a restart, eviction, Redis offline e múltiplas instâncias.
- Corrida de checkouts concorrentes com a mesma chave é resolvida pelo banco sem duplicar pedido nem reserva de estoque.
- Nenhuma mudança de UI; o cabeçalho `X-Idempotency-Key` já era enviado pelo checkout.

### Negativas e riscos

- A coluna cresce com o histórico de pedidos; não há TTL (a linha do pedido também não tem). A limpeza, se necessária no futuro, deve preservar o contrato de replay.
- A chave de idempotência fica associada ao pedido mesmo depois de ele ser cancelado por expiração administrativa; nesse caso o replay devolve o pedido terminal (comportamento idempotente).
- O teste de integração com PostgreSQL real precisa de savepoint para simular o rollback da violação única dentro da transação do harness.

## Revisão

Reavaliar se: (a) o volume de pedidos exigir particionamento/expurgo de `orders`; (b) for necessário um TTL explícito para reutilização de chave; (c) o fingerprint precisar incluir endereço de entrega (hoje ele espelha o cache: `productId:quantity:paymentMethod`).
