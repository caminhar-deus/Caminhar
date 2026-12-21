# ADR-0066: Alinhamento oficial da Orders API via MCP do Mercado Pago, antifraude e paridade de boleto

- **Status:** Aceito
- **Data:** 2026-12-20
- **Decisores:** dono do projeto
- **Relacionados:** [ADR-0040](0040-integracao-mercadopago-orders-api.md), [ADR-0044](0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md), [ADR-0045](0045-mercadopago-refund-expiration-debit-flag-and-go-live.md), [ADR-0064](0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md), [ADR-0065](0065-method-aware-mercadopago-rejection-messages.md), [`../melhoria_mercadopago.md`](../melhoria_mercadopago.md), [`../../lib/payment/mercadopago.js`](../../lib/payment/mercadopago.js), [`../../pages/checkout/[id].js`](../../pages/checkout/[id].js)

## Contexto

Uma auditoria ponta a ponta confrontando o código de Vendas Diretas (Modalidade B) com as ferramentas oficiais do **Mercado Pago MCP Server** (`search_documentation` `pt`/`MLB`, `quality_checklist`, `application_list`, `notifications_history`, `list_test_orders` e `search_order_logs`) identificou lacunas entre a implementação em Orders API (`POST /v1/orders`) e o contrato oficial:

1. **Divergência externa de produto no painel MP:** `application_list` mostrou a aplicação conectada ao OAuth registrada como `Checkout Pro (integrated API: orders)`, enquanto o site implementa **Checkout Transparente via Orders API (`Checkout API`)**. O painel também ainda não possui URL de webhook registrada (`notifications_history` vazio) nem conta habilitada para `quality_evaluation` (dependente de ID produtivo). No Sandbox, todas as 6 Orders PIX recentes (`2026-12-20`) retornaram `HTTP 402` `failed`/`high_risk` (causa interna opaca — **NÃO DETERMINADO**).
2. **Sinalização antifraude ausente na criação da Order:** o cliente `SDK v2` iniciava com `trackingDisabled: true`, sem `security.js` (`MP_DEVICE_SESSION_ID` / header `X-meli-session-id`), sem `items[]`, `payer.phone`, `payer.address.complement`, `config.location.state_id`, `additional_info` (`payer.authentication_type`/`payer.registration_date`), `statement_descriptor` nos cartões nem `transactions.payments[].expiration_time` (`PT24H`/`P5D`).
3. **Alinhamento de meio/status/manifesto HMAC e duplicidades internas:** `buildOrderPaymentMethodSpec` usava `bolbradesco` fixo em vez do `id: 'boleto'` padrão da Orders API (exigindo compatibilidade cruzada em TTL/UI público e painel `/admin`); `in_review` e detalhes da Orders API faltavam nos mapas de status/mensagens; erros HTTP `429` (`Retry-After`), `403`, `409` (`order_already_canceled`) e `423` não tinham tratamento dedicado; `TRANSIENT_PAYMENT_STATUSES` estava duplicado em três arquivos e a construção do manifesto HMAC v2 estava replicada em três pontos.

## Decisão

Padronizar toda a integração de Vendas Diretas conforme a documentação oficial e o `quality_checklist` do Mercado Pago MCP, sem alterar a Modalidade A (links externos) nem quebrar contratos existentes:

1. **Device Fingerprint e cabeçalho `X-meli-session-id`:** remover `trackingDisabled: true` da inicialização de `window.MercadoPago` em `pages/checkout/[id].js`, carregar `https://www.mercadopago.com/v2/security.js` (`view="checkout"`, `data-mp-security="v2"`) quando houver public key configurada, ler `window.MP_DEVICE_SESSION_ID` validado por regex, propagar no header `X-Meli-Session-Id` de `POST /api/checkout` (liberado em `next.config.js` `Access-Control-Allow-Headers`) e repassar ao gateway em `X-meli-session-id` sem duplicar no payload do cliente.
2. **Enriquecimento do payload `POST /v1/orders`:** incluir `items[]` (derivado do item comprado no checkout direto, preservando `total_amount` como soma de `transactions.payments[].amount`), `payer.phone` normalizado (DDD + número BR quando válido em `customer.phone`), `payer.address.complement`, `config.location.state_id: "BR-<UF>"`, `additional_info` (`payer.authentication_type: 'WEB'` e `payer.registration_date` quando presente), `statement_descriptor` sanitizado (`MP_STATEMENT_DESCRIPTOR`, padrão `'OCAMINHAR'`, máx. 13 alfanuméricos) em cartões e `expiration_time` (`PT24H` para PIX, `P5D` para boleto), além de isolar `MP_STATEMENT_DESCRIPTOR` em `tests/setup-env.js` e `.env.example`.
3. **Boleto padrão `id: 'boleto'`, débito e novos estados/erros:** adotar `id: 'boleto'` como padrão da Orders API mantendo compatibilidade integral com `ticket` e `bolbradesco` em `orders.js` (TTL `120h`), `payment-status-messages.js`, `pages/minha-conta.js` (evitando rótulo duplicado como `"Boleto bancário (Boleto bancário)"`) e `components/Admin/AdminSales.js` (paridade `PR-05`); explicitar escopo de débito da Orders API (`debelo` / débito virtual Caixa / pré-pago); mapear `in_review` → `in_process` e novos códigos da Orders API (`card_insufficient_amount`, `amount_limit_exceeded`, `invalid_installments`, `invalid_card_token`, `duplicate_payment`, `3ds_challenge_expired`, `cc_rejected_blacklist`, `rejected_other_reason`, `pending_challenge`); e tratar HTTP `429` (`Retry-After`), `403`, `409` (`order_already_canceled` idempotente em `cancelMercadoPagoOrder`) e `423`.
4. **Fonte única compartilhada:** centralizar `TRANSIENT_PAYMENT_STATUSES` em `lib/payment/payment-status-messages.js` (consumido por `orders.js`, `reconcile-orders.js` e `checkout/[id].js`) e `buildMercadoPagoWebhookManifest` em `lib/payment/mercadopago.js` (omitindo segmentos vazios `id:`/`request-id:`/`ts:` conforme especificação v2 e verificando `v1` hex de 64 chars antes de `timingSafeEqual`, consumido também por `verify-mp-webhook.js` e `check-mp-production-readiness.js`).

## Alternativas consideradas

- **Migrar de `POST /v1/orders` para Checkout Pro (redirect) para bater com o tipo atual do app no painel MP:** descartada, pois o produto exige Checkout Transparente no próprio domínio (`/checkout/[id]`) conforme ADRs anteriores; o ajuste do tipo do app para Checkout Transparente / Checkout API deve ser feito no Painel Developer do Mercado Pago.
- **Adicionar `MP_NOTIFICATION_URL` no payload de `POST /v1/orders`:** descartada, pois na Orders API `notification_url` no payload não é aceito (ADR-0040); webhooks configuram-se exclusivamente no Painel Mercado Pago por aplicação.
- **Manter cópias locais de `TRANSIENT_PAYMENT_STATUSES` e de formatação do manifesto HMAC:** descartada, pois gera deriva silenciosa entre reconciliação, expiração, webhook e scripts de homologação.

## Consequências

### Positivas

- O payload enviado à Orders API passa a fornecer os sinais antifraude e de conciliação recomendados pelo `quality_checklist` do Mercado Pago sem quebrar testes nem contratos existentes de estoque, idempotência e Modalidade A.
- Erros de cota (`429` com `Retry-After`), política (`403`), bloqueio/idempotência (`409`/`423`), `in_review` e recusas específicas dos 4 meios têm resposta previsível em API, painel admin e conta do visitante.
- Redução real de duplicidades (`TRANSIENT_PAYMENT_STATUSES`, manifesto HMAC v2 e compatibilidade `boleto`/`bolbradesco` alinhada entre site público e painel).

### Negativas e riscos

- A reclassificação do tipo da aplicação no Painel Developer do Mercado Pago (`Checkout Pro` → `Checkout Transparente / Checkout API`), o cadastro da URL HTTPS do webhook (`/api/webhooks/mercadopago`), a geração do `MP_WEBHOOK_SECRET` produtivo, a obtenção das credenciais `APP_USR-` da conta vendedora real e a execução de `quality_evaluation` em ID produtivo continuam dependentes de ação externa no painel e ambiente de produção.
- A causa interna do `high_risk` no Sandbox permanece opaca (`NÃO DETERMINADO`), embora o checkout agora envie device fingerprint (`security.js` + `X-meli-session-id`) e dados completos de pagador/itens.

## Revisão

Reavaliar após a correção do tipo da aplicação para `Checkout Transparente / Checkout API` no Painel do Mercado Pago, o cadastro da URL HTTPS de webhook e a primeira validação com `quality_evaluation` usando um `order_id` produtivo real.
