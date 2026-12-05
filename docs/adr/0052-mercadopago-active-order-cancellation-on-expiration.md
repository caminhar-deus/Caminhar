# ADR-0052: Cancelamento ativo da Order no Mercado Pago ao expirar pedido abandonado

- **Status:** Aceito
- **Data:** 2026-12-05
- **Relacionados:** [ADR-0040](0040-integracao-mercadopago-orders-api.md), [ADR-0045](0045-mercadopago-refund-expiration-debit-flag-and-go-live.md), [ADR-0051](0051-mercadopago-cycle-3-webhook-expiration-and-api-validation.md), `docs/PLANO_ACAO_MP_CANCELAMENTO_IDEMPOTENCIA.md`

## Contexto

`expireAbandonedOrders` (`lib/domain/orders.js`) já reconciliava o pedido com a Orders API antes de expirar, mas o cancelamento era apenas local: `payment_status = 'cancelled'`, `order_status = 'cancelled'` e devolução de estoque no PostgreSQL. A Order no Mercado Pago permanecia ativa. Se o cliente pagasse o PIX/boleto depois da expiração local, o projeto dependia de mitigação reativa em `applyPaymentStatusTransition` (tentar re-reservar o estoque ou marcar `needs_manual_refund: true`).

O `docs/melhoria_mercadopago.md` §3.11 item 5 registrou o cancelamento ativo como investigação futura, com benefício operacional imediato em estoque enxuto: impedir pagamento tardio e estorno manual. O `POST /v1/orders/{id}/cancel` já era conhecido e validado em sandbox desde o [ADR-0040](0040-integracao-mercadopago-orders-api.md).

## Decisão

Ao expirar um pedido `pending` por `age_ttl` ou `date_of_expiration`, chamar `cancelMercadoPagoOrder` (`POST /v1/orders/{id}/cancel`) **antes** de devolver o estoque local, com semântica fail-closed:

1. A reconciliação prévia continua obrigatória; só chega ao cancelamento o pedido confirmado como `pending` no gateway.
2. Falha de cancelamento (`MP_CANCEL_UNAVAILABLE`, `MP_AUTH_ERROR`, status inesperado) mantém o pedido `awaiting_payment` e o estoque reservado; a próxima execução tenta novamente. O erro entra em `summary.errors` com `stage: 'cancel'` e faz o CLI sair com código `1`.
3. `approved`/`in_process`/`authorized` retornados pelo cancelamento são sincronizados como status reais, sem devolução de estoque.
4. `cancelled` prossegue para a transação local, que grava `gateway_cancelled`, `gateway_cancelled_at` e `gateway_cancel_mode` no `mp_payload`.
5. Pedidos simulados (`mp_*`) e ambientes sem `MP_ACCESS_TOKEN` usam o modo local de cancelamento.
6. `404` do gateway é tratado como cancelamento idempotente (a Order já não existe).
7. O resumo expõe `cancelledCount` e `cancelledOrderIds`; CLI e botão do `/admin` injetam o cancelador somente quando há credencial.

**Não** foi adicionado `expiration_time` ao corpo de `POST /v1/orders`: o nome, o nível e a aceitação do campo não estão confirmados contra a Orders API, e o endpoint rejeita propriedades desconhecidas (ADR-0040). Um palpite derrubaria toda a criação de pagamentos; o cancelamento ativo cobre o objetivo operacional.

## Alternativas consideradas

- **Enviar `expiration_time` no `POST /v1/orders`:** descartada na revisão do plano por contrato não confirmado e risco de `400` em todo o checkout. Fica como investigação futura com documentação oficial.
- **Cancelar apenas localmente e manter a mitigação reativa:** descartada por deixar PIX/boleto pagável após a devolução do estoque, exatamente o cenário de estoque enxuto.
- **Cancelar depois de devolver estoque / ignorar falha de cancelamento:** descartada por permitir overselling se o pagamento tardio for aprovado.
- **Cancelar sem reconciliação prévia:** descartada por poder cancelar um pagamento legítimo `in_process`/`authorized` ou já aprovado.

## Consequências

### Positivas

- PIX/boleto vencido deixa de ser pagável depois da expiração local.
- Reduz estornos manuais e risco de venda sem estoque.
- O erro de cancelamento é observável no resumo, no log do CLI e no `mp_payload`.
- Nenhuma mudança de schema ou de UI.

### Negativas e riscos

- Uma falha persistente do gateway mantém o pedido pendente e o estoque reservado até a próxima execução bem-sucedida (fail-closed intencional).
- O CLI passa a fazer uma chamada HTTP adicional por pedido vencido com `mp_payment_id` real.
- `expiration_time` continua ausente: o gateway não é instruído a expirar sozinho; a garantia vem do job de expiração.

## Revisão

Reavaliar se: (a) a Orders API documentar `expiration_time` de forma estável; (b) o volume de pedidos vencidos tornar o custo das chamadas de cancelamento relevante; (c) surgir necessidade de cancelar também pagamentos `in_process`/`authorized` com regra de negócio explícita.
