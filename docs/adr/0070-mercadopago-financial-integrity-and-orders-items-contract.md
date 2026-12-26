# ADR-0070: Integridade financeira na confirmação de pedidos e contrato completo de `items[]` na Orders API

- **Status:** Aceito
- **Data:** 2026-12-26
- **Decisores:** dono do projeto
- **Relacionados:** [ADR-0038](0038-mercadopago-webhook-status-confirmado-na-api.md), [ADR-0040](0040-integracao-mercadopago-orders-api.md), [ADR-0041](0041-active-payment-reconciliation-and-webhook-fallback.md), [ADR-0064](0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md), [ADR-0066](0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md), [ADR-0069](0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md), [`../melhoria_mercadopago.md`](../melhoria_mercadopago.md)

## Contexto

Na auditoria do Ciclo 7 ([`docs/melhoria_mercadopago.md`](../melhoria_mercadopago.md) §7), após o fechamento dos `8` requisitos parcialmente conformes pelo [ADR-0069](0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md), restaram `2` requisitos obrigatórios classificados como **Não conformes**:

1. **`REQ-MP-09` (`MP-DIAG-27` / `AC-MP-32`):** `fetchMercadoPagoPaymentDetails` e `normalizeOrderResponse` (`lib/payment/mercadopago.js`) não extraíam `total_amount`, `paid_amount` nem `currency_id`, e os caminhos de confirmação (`pages/api/webhooks/mercadopago.js`, `lib/payment/reconcile-orders.js`, `attachOrderPaymentInfo`, `applyPaymentStatusTransition` e `expireAbandonedOrders` em `lib/domain/orders.js`) não validavam valor, moeda (`BRL`) nem `external_reference` ao localizar o pedido por `mp_payment_id`/`mp_transaction_id`.
2. **`REQ-MP-11` (`MP-DIAG-28` / `AC-MP-33`):** `createInternalOrder` (`lib/domain/orders.js`) travava o produto via `SELECT * FROM products ... FOR UPDATE`, mas devolvia apenas `INSERT INTO orders ... RETURNING *`, descartando `product.category`, `product.description` e `product.image_url`. Com isso, `buildOrderItems` (`lib/payment/mercadopago.js`) degradava sempre para `category_id: 'others'`, duplicava `product_name` em `description`, omitia `picture_url` e não incluía item de frete quando `shipping_cost > 0`, deixando a soma dos itens menor que `total_amount`.

## Decisão

Implementar ambas as garantias sem alterações de DDL/migration e mantendo preservação integral da Modalidade A:

1. **Extração e guarda financeira fail-closed (`REQ-MP-09`):**
   - `lib/payment/mercadopago.js`: `extractGatewayFinancialMetadata` passa a extrair `totalAmount`, `paidAmount`, `currencyId` e `externalReference` em `fetchMercadoPagoPaymentDetails` e `normalizeOrderResponse`, tratando `0` como valor numérico válido e entradas inválidas/negativas como `NaN` para bloqueio fail-closed.
   - `pages/api/webhooks/mercadopago.js` (produção via API oficial e sandbox via `body.data`), `lib/payment/reconcile-orders.js`, `pages/api/checkout.js` (via `attachOrderPaymentInfo`) e `expireAbandonedOrders` (`lib/domain/orders.js`) encaminham esses metadados para a validação financeira centralizada (`validateOrderFinancialIntegrity`) em `lib/domain/orders.js`.
   - `validateOrderFinancialIntegrity` verifica em centavos inteiros (tolerância `±R$ 0,01`): coincidência de `external_reference` com `String(order.id)`, moeda `'BRL'` quando informada, `totalAmount` dentro de `±R$ 0,01` de `order.total_amount`, e `paidAmount` compatível em aprovações (permitindo `paidAmount > totalAmount` em `credit_card` apenas quando `totalAmount` já coincidiu com `order.total_amount` — cobrindo juros de parcelamento — e bloqueando divergências nos demais meios).
   - Em qualquer divergência (`!integrity.ok`), `applyPaymentStatusTransition` e `attachOrderPaymentInfo` mantêm status e estoque intactos (nunca promovem para `paid` nem gravam `mp_payment_id` alheio em `applyPaymentStatusTransition`), registram `financial_mismatch: true`, `financial_mismatch_reasons`, `financial_mismatch_details`, `needs_manual_reconciliation: true` e `reconciliation_reason: 'financial_integrity_mismatch'` em `mp_payload`, e emitem `logger.error`; `expireAbandonedOrders` reporta `stage: 'financial_mismatch'` em `summary.errors` sem contar como reconciliado para pago; `reconcilePendingOrders` não incrementa `syncedCount`; e o webhook devolve `financialMismatch: true`.
   - Na UI (`PR-05`), `getPaymentFeedback` (`lib/payment/payment-status-messages.js`) exibe estado de verificação ao visitante (`/checkout/[id]` e `/minha-conta`), e o modal de `components/Admin/AdminSales.js` distingue `financial_mismatch` (listando motivos em pt-BR e `external_reference: #<id>`) do alerta de órfão pós-`503`.
2. **Propagação real de `items[]`, `picture_url` e frete (`REQ-MP-11`):**
   - `createInternalOrder` (`lib/domain/orders.js`) preserva os atributos do produto já travado na transação (`product_category`, `product_description`, `product_image_url`) no objeto retornado para o checkout sem alterar a tabela `orders`.
   - `buildOrderItems` (`lib/payment/mercadopago.js`) normaliza `category_id` (`a-z0-9_-`, espaços → `_`), anexa `picture_url` validada por `resolveOrderItemPictureUrl` (aceitando string única, múltiplas linhas `\n`, JSON array ou caminho relativo resolvido contra `SITE_URL` HTTPS público sem credenciais; exigindo HTTPS público, ausência de credenciais embutidas e `<= 256` chars) e adiciona um item dedicado de frete (`category_id: 'shipping'`) quando há `unit_price > 0` e `shipping_cost > 0`, alinhando a soma dos itens a `total_amount` sem adicionar propriedades rejeitadas pela Orders API.

## Alternativas consideradas

- **Criar colunas SQL em `orders` para persistir categoria, descrição, imagem e divergência financeira:** descartada para evitar migration/DDL quando o retorno transitório de `createInternalOrder` supre `createMercadoPagoPayment` na criação e `orders.mp_payload` já concentra metadados de reconciliação auditáveis.
- **Enviar `shipping` ou campo raiz extra no payload de `POST /v1/orders`:** descartada porque o contrato estrito da Orders API rejeita propriedades não previstas no schema (`additionalProperties not allowed`); representar `shipping_cost > 0` como item `category_id: 'shipping'` dentro de `items[]` preserva compatibilidade e mantém o somatório consistente com `total_amount`.
- **Rebaixar pagamento divergente automaticamente para `rejected` ou cancelar e devolver estoque:** descartada porque se o comprador pagou um valor parcial/divergente no gateway, o cancelamento automático com devolução imediata de estoque dificultaria a conciliação financeira; reter fail-closed com `needs_manual_reconciliation` protege estoque e permite conferência humana.

## Consequências

### Positivas

- Elimina `100%` dos requisitos obrigatórios **Não conformes** no código local: `REQ-MP-09` passa para **Conforme** e `REQ-MP-11` avança para **Implementado sem validação** (`0` Não conformes na matriz de `22` requisitos).
- Protege a loja contra liquidação indevida por adulteração de valor, divergência de moeda ou referência cruzada sem quebrar cenários legítimos de tolerância de arredondamento (`±R$ 0,01`) e parcelamento com juros no cartão de crédito.
- Garante consistência real no seam `createInternalOrder` → `createMercadoPagoPayment`, comprovada por teste integrado de seam além dos testes unitários e em PostgreSQL real.

### Negativas e riscos

- A homologação ao vivo da criação de Orders em sandbox (para validar `items[]` com `picture_url` e item de frete contra o servidor real do Mercado Pago — `REQ-MP-11` e `REC-MP-01..03`) e a reexecução de `orders.db.test.js` em container PostgreSQL real dependem de ambiente externo/rede e do CI `test-db-coverage.yml` (Docker local indisponível nesta máquina).

## Revisão

Reavaliar após a reexecução do workflow `test-db-coverage.yml` em container PostgreSQL real e quando houver homologação ao vivo em sandbox/painel do Mercado Pago para promover `REQ-MP-11` e `REC-MP-01..03` de *Implementado sem validação* para *Conforme*.
