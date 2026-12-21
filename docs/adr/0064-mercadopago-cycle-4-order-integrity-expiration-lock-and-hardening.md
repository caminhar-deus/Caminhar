# ADR-0064: Correções do Ciclo 4 do Mercado Pago — integridade de cancelamento administrativo, expiração unificada sob lock e hardening defensivo

- **Status:** Aceito
- **Data:** 2026-12-19
- **Decisores:** dono do projeto
- **Relacionados:** [`../../docs/melhoria_mercadopago.md`](../../docs/melhoria_mercadopago.md) (§4.6–§4.10), [`../../lib/domain/orders.js`](../../lib/domain/orders.js), [`../../pages/api/checkout.js`](../../pages/api/checkout.js), [`../../scripts/maintenance/check-mp-production-readiness.js`](../../scripts/maintenance/check-mp-production-readiness.js), [`../../lib/maintenance/expire-orders.js`](../../lib/maintenance/expire-orders.js), [`../../lib/maintenance/order-expiration-scheduler.js`](../../lib/maintenance/order-expiration-scheduler.js), [`../../pages/api/admin/orders.js`](../../pages/api/admin/orders.js), [`../../pages/api/webhooks/mercadopago.js`](../../pages/api/webhooks/mercadopago.js), [`../../lib/payment/mercadopago.js`](../../lib/payment/mercadopago.js), [`../../pages/api/customer/orders.js`](../../pages/api/customer/orders.js), [`../../pages/api/admin/internal-products.js`](../../pages/api/admin/internal-products.js), [`../../pages/checkout/[id].js`](../../pages/checkout/[id].js), [`../../components/Admin/AdminSales.js`](../../components/Admin/AdminSales.js), [`../../jest.config.js`](../../jest.config.js), ADR-0044, ADR-0045, ADR-0051, ADR-0052, ADR-0053, ADR-0054, ADR-0060, ADR-0062

## Contexto

A auditoria semanal do Ciclo 4 (`19/12/2026`, `HEAD = 63764a63`) confirmou oito diagnósticos (`MP-DIAG-19` a `MP-DIAG-26`) no fluxo de pagamento, expiração automática de pedidos, preflight de produção e cobertura:

1. Um pedido já `approved` e cancelado manualmente pelo operador (`manual_refund_reason = 'admin_cancelled_without_api_refund'`) podia ser reaberto para `paid` com re-reserva de estoque — ou ter o motivo sobrescrito para `late_approval_without_stock` — ao receber webhook/sync `approved` posterior (`applyPaymentStatusTransition`).
2. No checkout, um replay de `X-Idempotency-Key` durante corrida/multi-instância antes de `attachOrderPaymentInfo` podia devolver `HTTP 201` com `mp_payment_id = null` (sem QR Code/boleto) e cachear esse estado por `300 s`; além disso, falha de persistência em `attachOrderPaymentInfo` após `POST /v1/orders` bem-sucedido caía no mesmo rollback de falha do gateway.
3. `npm run mp:preflight` retornava `ready: true` mesmo com divergência de `debit_card`, aprova credenciais sem prefixo `APP_USR-` e mantinha checklist citando cron externo após o `ADR-0062`.
4. O agendador automático interpretava `""` de `.env.example` como `0` (`Number("") === 0`), o que encurtava o intervalo para `1 min` e o delay para `0 ms`; erro em `pg_advisory_unlock` devolvia conexão com lock pendente ao pool; `/admin` e CLI não compartilhavam o advisory lock nem `runExpireAbandonedOrders`; reconciliações caíam em `logger.debug`.
5. `reconciledTerminalCount > 0` não invalidava `products:*` nem gerava auditoria, e o toast de `"Expirar vencidos"` em `AdminSales.js` ignorava `reconciledTerminalCount`, `keptPendingCount` e `errorCount`.
6. Hardening defensivo pendente: `body.action`/`body.type` não assinados compunham o `eventId` do webhook; `cancelMercadoPagoOrder` não tinha a guarda `MP_SANDBOX_ORDER_IN_PRODUCTION` e `fetchMercadoPagoPaymentDetails` não validava `paymentId`; `customer/orders.js` usava `Number(req.query.orderId)`; `PUT` de `internal-products.js` convertia `stock: ''`/`shipping_cost: ''` em `0`; checkout não renovava sessão expirada (`401` pós-1h).
7. `instrumentation.js` estava fora de `collectCoverageFrom`, `lib/maintenance/` não tinha `coverageThreshold` dedicado e os cenários dos diagnósticos careciam de testes nominais.
8. Governança: asserção agregada no teste de preflight mascarou regressão, ausência de varredura de consumidores pós-`ADR-0062` e hiato de ciclo.

## Decisão

Aplicar as oito ações do plano (`AC-MP-21` a `AC-MP-28`) com as seguintes decisões estruturais:

1. **Imutabilidade do cancelamento administrativo:** em `applyPaymentStatusTransition`, quando o pedido já estava `approved` e foi cancelado manualmente (`admin_cancelled_without_api_refund` ou `late_approval_without_stock`), um evento `approved` posterior mantém `order_status = 'cancelled'`, `stock_restored = true`, `cancelled_at` e `manual_refund_reason`, apenas registrando `late_approval_ignored`/`late_approval_ignored_at` e log de alerta — sem re-reservar estoque e sem reabrir o pedido. Aprovação tardia genuína (pedido ainda não `approved` no cancelamento) preserva o comportamento do `ADR-0044`.
2. **Replay durável e falha pós-MP:** replay encontrado com `mp_payment_id = null` e `order_status = 'awaiting_payment'` responde `HTTP 409` (`CHECKOUT_IN_PROGRESS`, `Retry-After: 2`) sem gravar no cache de `300 s`. O `try/catch` de `createMercadoPagoPayment` foi separado do de `attachOrderPaymentInfo`: se o gateway já criou o pagamento e a gravação local falhar, a rota responde `HTTP 503` (`CHECKOUT_PERSISTENCE_ERROR`), registra log crítico com o `mpPaymentId` e **não** cancela o pedido local (`cancelFailedCheckoutOrder`) nem limpa a chave de idempotência.
3. **Preflight fail-closed:** `evaluateMercadoPagoProductionReadiness` emite erro bloqueante para divergência entre `MP_ENABLE_DEBIT_CARD`/`NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` e para credenciais presentes fora do prefixo `APP_USR-`; o checklist manual passa a citar o agendador in-process (`instrumentation.js`, `ADR-0062`) mantendo `npm run orders:expire` como fallback.
4. **Expiração unificada sob um único lock:** `runExpireAbandonedOrders` (`lib/maintenance/expire-orders.js`) adquire `pg_try_advisory_lock(724001336)` em conexão dedicada, retorna `{ skipped: true, reason: 'lock_not_acquired' }` quando ocupado e descarta a conexão (`client.release(err)`) se `pg_advisory_unlock` falhar; scheduler, CLI e `PUT /api/admin/orders` (`expire_abandoned`) usam o mesmo helper. O scheduler interpreta `""`/espaços/`undefined`/`null` como fallback (`300000 ms`/`15000 ms`), registra `logger.info` quando expirou, reconciliou ou manteve pendente com contadores e `logger.warn` quando há `errorCount > 0`. `products:*` é invalidado quando há `expiredCount > 0 || reconciledTerminalCount > 0` fora de `dryRun`; a auditoria administrativa inclui os contadores reais e roda também com `reconciledTerminalCount > 0`/`errorCount > 0`. Em `AdminSales.js`, o toast diferencia erro (`toast.error`), aviso parcial, lock ocupado e resumo com todos os contadores, recarregando a lista/stats apenas quando o estado mudou.
5. **Hardening defensivo uniforme:**
   - `eventId` do webhook usa apenas `${canonicalEventType}_${dataId}_${paymentStatus}` (`order`/`payment`), sem `body.action`/`body.type` não assinados (`last_webhook_action` continua no payload);
   - `fetchMercadoPagoPaymentDetails` valida `MP_ORDER_ID_PATTERN` (`MP_INVALID_PAYMENT_ID`, `400`) e `cancelMercadoPagoOrder` rejeita pedido simulado em produção (`MP_SANDBOX_ORDER_IN_PRODUCTION`, `400`);
   - `GET /api/customer/orders` valida `orderId` com `parsePositiveInt`;
   - `PUT /api/admin/internal-products` rejeita `stock`/`shipping_cost` string vazia ou só com espaços (`400`), mantendo a normalização para `0` somente no `POST`;
   - no submit de `/checkout/[id]`, `401` de `POST /api/checkout` dispara **uma** tentativa de `POST /api/customer/auth { action: 'refresh' }`; com `authenticated === true`, repete o checkout **uma** vez com a mesma `X-Idempotency-Key` e o mesmo payload; refresh `401`/não autenticado redireciona para `/entrar?next=...`; falha transitória do refresh exibe erro amigável sem repetir o checkout; retry que retorna `401` redireciona sem segundo refresh.
6. **Cobertura e governança:** `instrumentation.js` entra em `collectCoverageFrom` com teste unitário de guarda `NEXT_RUNTIME`; `lib/maintenance/` ganha `coverageThreshold` próprio (`82/95/92/92` — branches/functions/lines/statements), registrado em `jest-config.test.js`. O teste de preflight passa a usar asserções nominais; a regra de processo passa a exigir asserção nominal por check e varredura de consumidores irmãos ao alterar `lib/maintenance/`/`lib/payment/`.

## Alternativas consideradas

- **Reabrir o pedido como `paid` e registrar novo estorno:** descartada porque duplicaria reserva de estoque sobre um pedido que o operador já decidiu cancelar e transformaria um cancelamento administrativo (sem estorno automático) em venda ativa por replay de webhook.
- **Ignorar `409` de replay e devolver o pedido existente:** descartada — devolver `201` sem `mp_payment_id` engana a UI e envenena o cache; o `409` com `Retry-After` sinaliza tentativa em andamento sem esconder o estado real.
- **Devolver `201` após falha de `attachOrderPaymentInfo` e pedir para o cliente consultar `Minha Conta`:** descartada — o pedido não tem `mp_payment_id` persistido; a resposta explícita `503` sem rollback local evita que o operador cancele no gateway uma cobrança ativa e deixa rastro para reconciliação.
- **Manter lock separado no scheduler e no handler admin:** descartada — não impede execução concorrente entre `instrumentation.js`, CLI e botão `"Expirar vencidos"`; o lock passa a ser responsabilidade do helper único.
- **Rejeitar `stock: ''`/`shipping_cost: ''` no `POST` também:** descartada para não alterar o contrato de criação já coberto por testes; o `POST` mantém a normalização para `0`.
- **Tentar refresh em loop no checkout:** descartada — uma única tentativa evita amplificação e laço em sessão revogada; a segunda resposta `401` redireciona para login.

## Consequências

### Positivas

- Cancelamento administrativo de pedido pago fica imune a reabertura silenciosa por webhook/sync posterior, preservando estoque, `cancelled_at` e motivo de estorno manual.
- Corrida de idempotência não entrega mais `201` incompleto nem cacheia estado intermediário; falha pós-gateway não cancela cobrança ativa.
- Preflight de produção bloqueia configurações inseguras; expiração automática respeita os defaults do `.env.example`, não duplica execução entre processos e tem observabilidade de reconciliação em `info`.
- Visão operacional fiel no `/admin` (`errorCount`, pendentes, terminais) e cache da vitrine consistente após reconciliação terminal.
- Superfície defensiva uniforme entre webhook, gateway, rotas pública/admin e checkout; sessão expirada durante o preenchimento é renovada sem perda do pedido.
- Regressões dos diagnósticos passam a ser travadas por testes nominais e gates de cobertura, inclusive para `instrumentation.js` e `lib/maintenance/`.

### Negativas e riscos

- O `eventId` sem `action`/`type` muda as chaves gravadas em `payment_webhook_events` para eventos futuros; eventos antigos já persistidos não são migrados (a idempotência continua por evento já processado).
- O `409` de replay em andamento exige que a UI trate o status; enquanto o pedido não recebe `mp_payment_id`, o usuário precisa aguardar `Retry-After` ou consultar `Minha Conta`.
- O `503` pós-MP deixa um pedido possivelmente sem vínculo local com a Order até a reconciliação operacional; exige acompanhamento de logs com `mpPaymentId`.
- O lock único serializa varreduras e o botão admin — se uma varredura longa estiver em curso, o acionamento manual retorna `skipped` (UX informa o operador).
- Rejeitar `''` no `PUT` de produtos internos pode quebrar clientes que enviavam strings vazias esperando `0`; o erro `400` é explícito e documentado.
- A cobertura de `lib/maintenance/` usa piso conservador (`82%` branches) e ainda há linhas de erro raras cobertas apenas por mocks.

## Revisão

Reavaliar quando: (a) houver evidência de eventos legítimos do Mercado Pago que mudem `paymentStatus`/`dataId` sem novo `eventId` (ex.: necessidade de incluir `status_detail`); (b) o volume de pedidos exigir expiração/consulta separada do lock único ou worker dedicado; (c) o go-live HTTPS (`live_mode: true`) for concluído e os fluxos reais de PIX/cartão/boleto forem homologados com o preflight fail-closed; ou (d) novos clientes precisarem do contrato antigo de `PUT` com string vazia.
