# ADR-0059: Timestamps dedicados `paid_at` e `cancelled_at` em `orders` e exibição condicionada em `/minha-conta`

- **Status:** Aceito
- **Data:** 2026-12-08
- **Relacionados:** [ADR-0037](0037-internal-sales-mercadopago-and-customer-accounts.md), [ADR-0039](0039-mercadopago-checkout-tokenizacao-e-alinhamento-de-schema.md), [ADR-0053](0053-durable-checkout-idempotency-in-orders.md), `scripts/migrations/026-orders-status-timestamps.js`, `lib/domain/orders.js`, `pages/minha-conta.js`

## Contexto

A tela `/minha-conta` exibia apenas `Data do pedido` (`orders.created_at`). Com a necessidade de apresentar também `Data do cancelamento` (preenchida quando o andamento está em `Cancelado`) e `Data do pagamento` (preenchida quando o andamento está em `Pago`), usar apenas `orders.updated_at` causaria perda de precisão: edições operacionais posteriores — como inclusão/alteração do código de rastreio, avanço de `paid` para `preparing`/`shipped`/`delivered` ou sincronização de metadados do Mercado Pago — sobrescrevem `updated_at` continuamente.

## Decisão

1. **Colunas dedicadas em `orders` (`scripts/migrations/026-orders-status-timestamps.js`):** adicionar `paid_at TIMESTAMP WITH TIME ZONE` e `cancelled_at TIMESTAMP WITH TIME ZONE` na tabela `orders`, com backfill para pedidos históricos (`paid_at` para `paid`/`preparing`/`shipped`/`delivered` e `cancelled_at` para `cancelled`, usando `COALESCE(..., updated_at, created_at)`). Atualizar `EXPECTED_SCHEMA.orders` (`scripts/validate-schema.js`) e `tableSchemas.orders` (`lib/crud/crud.js`) no mesmo commit para manter drift zero.
2. **Manutenção nas transições em `lib/domain/orders.js`:** todas as rotas de escrita (`attachOrderPaymentInfo`, `cancelFailedCheckoutOrder`, `updateAdminOrder`, `applyPaymentStatusTransition` e `expireAbandonedOrders`) passam a gravar `paid_at = COALESCE(paid_at, CURRENT_TIMESTAMP)` ao transitar para `paid` (limpando em reversão para `awaiting_payment`) e `cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP)` ao transitar para `cancelled` (limpando apenas em recuperação tardia para `paid`), preservando o timestamp original em edições posteriores de rastreio ou metadados.
3. **Contrato da UI em `pages/minha-conta.js` e `utils/format-order-date.js`:** `resolveOrderDateTime` centraliza a formatação `dd/mm/aaaa - HH:mm:ss` e o timestamp ISO-8601. `Data do pedido`, `Data do cancelamento` e `Data do pagamento` são exibidos na mesma linha (`.orderDatesRow`), logo abaixo da linha de `Forma de pagamento` (`.orderDetailsGrid` com 5 itens). `Data do cancelamento` exibe `cancelled_at` (com fallback defensivo para `updated_at` em registros legados sem backfill) somente quando `order_status === 'cancelled'`, e `Data do pagamento` exibe `paid_at` (com fallback defensivo para `updated_at`) somente quando `order_status === 'paid'`; nos demais status, ambos ficam em branco.

## Alternativas consideradas

- **Usar exclusivamente `updated_at` sem migration:** descartada porque atualizar o código de rastreio, avançar a logística ou sincronizar o payload do gateway sobrescreve `updated_at`, alterando a data real de pagamento ou cancelamento.
- **Derivar datas apenas de chaves pontuais em `mp_payload`:** descartada porque transições iniciadas pelo painel administrativo (como mudança direta para `Pago` ou cancelamento manual) e pedidos sandbox nem sempre gravam timestamps uniformes no JSON do gateway, além de dificultar consultas futuras no banco.

## Consequências

### Positivas

- `paid_at` e `cancelled_at` permanecem imutáveis frente a edições posteriores de rastreio ou sincronizações repetidas.
- Backfill na migration 026 + fallback defensivo na UI garantem compatibilidade imediata para pedidos existentes e fixtures legadas.
- Os três campos de data alinham-se horizontalmente na mesma linha em desktop (`1440px`, `1024px`) e tablet (`768px`), logo abaixo de `Forma de pagamento`, mantendo empilhamento limpo no mobile (`≤ 640px`).

### Negativas e riscos

- Exige aplicar a migration 026 nos ambientes existentes (`npm run migrate`); enquanto não aplicada, `orders` sem a coluna falharia em escrita/leitura até rodar a migration.
- A reversão via `down` remove `paid_at` e `cancelled_at` com perda dos timestamps específicos registrados após a migração.

## Revisão

Reavaliar se no futuro for necessário exibir também a data do pagamento mesmo após o avanço logístico para `Em separação`/`Enviado`/`Entregue` ou manter histórico completo de todas as transições de status em uma tabela de eventos `order_status_history`.
