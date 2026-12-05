# ADR-0051: Correções do Ciclo 3 do Mercado Pago — binding do webhook, expiração e validação de APIs

- **Status:** Aceito
- **Data:** 2026-12-05
- **Decisores:** dono do projeto
- **Relacionados:** [`../../docs/melhoria_mercadopago.md`](../../docs/melhoria_mercadopago.md) (§3.6, §3.7 e §3.12), [`../../pages/api/webhooks/mercadopago.js`](../../pages/api/webhooks/mercadopago.js), [`../../pages/api/admin/internal-products.js`](../../pages/api/admin/internal-products.js), [`../../lib/domain/orders.js`](../../lib/domain/orders.js), [`../../pages/api/admin/orders.js`](../../pages/api/admin/orders.js), [`../../pages/api/checkout.js`](../../pages/api/checkout.js), [`../../lib/payment/mercadopago.js`](../../lib/payment/mercadopago.js), ADR-0010, ADR-0039, ADR-0041, ADR-0044, ADR-0045, ADR-0047

## Contexto

O Ciclo 3 da auditoria semanal do Mercado Pago (`04/12/2026`) confirmou sete diagnósticos (`MP-DIAG-12` a `MP-DIAG-18`) no fluxo de pagamento, produtos internos e expiração de pedidos:

1. O webhook aceitava `data.id` assinado na query e processava outro `data.id` vindo do corpo, usava `body.id` (não coberto pelo HMAC v2) como chave idempotente e não tinha guardas de tipo nem `Cache-Control`.
2. O schema base de produtos internos tinha `shipping_type.default('free')`; como `internalProductUpdateSchema` derivava dele com `.partial()`, todo `PUT` parcial — inclusive o toggle `Rascunho ↔ Publicado` — regravava o frete como grátis.
3. `expireAbandonedOrders` cancelava pagamentos legítimos `in_process`/`authorized`, sobrescrevia status terminais do gateway, sofria starvation por `LIMIT` antes do filtro de vencimento e o CLI devolvia `exit 0` em falha parcial.
4. `admin/orders.js` e `checkout.js` usavam `parseInt` permissivo e aceitavam filtros/IDs malformados; o checkout ainda repassava ao visitante a mensagem técnica do `401` do gateway.
5. `needs_manual_refund` exibia o mesmo texto para causas distintas, não havia alerta logístico para estorno/contestação após o pedido entrar em separação, o mock de cartão ignorava `lastFourDigits` e o CORS não anunciava `X-Idempotency-Key`.
6. k6 e `mp:preflight` não cobriam mismatch de `data.id`, pedido anônimo, `JWT_SECRET`/`DATABASE_URL`, coerência de `ALLOWED_ORIGINS` com `SITE_URL` nem credenciais sandbox.
7. A varredura horizontal de rotas irmãs e a asserção estrita de `PUT` parcial com Zod não estavam fixadas como regra de processo.

## Decisão

Aplicar as correções dos sete diagnósticos com as seguintes decisões estruturais:

1. **Webhook:** a query (`data.id`/`id`) é a única fonte aceita para o binding HMAC; se o corpo trouxer `data.id` diferente, a requisição é rejeitada com `400`. A chave idempotente é derivada apenas de `type`/`action`/`data.id`/`paymentStatus`; `body.id` não participa. Corpo primitivo/array, `data.id` repetido e `data.id` de tipo inválido respondem `400`, e todas as respostas levam `Cache-Control: no-store, private`.
2. **Produtos internos:** o default `'free'` fica exclusivamente no schema de criação; o schema de atualização permanece sem default para que o domínio preserve os campos ausentes.
3. **Expiração:** a varredura usa paginação por cursor `(created_at, id)` enquanto o lote vier cheio (com teto de `20×limit`), delega `approved`/`in_process`/`authorized`/terminais a `syncOrderPaymentStatus` e só expira quando o gateway confirma `pending` (ou não há reconciliador). O CLI retorna `1` se houver qualquer erro.
4. **APIs e erro público:** `admin/orders.js` e `checkout.js` usam `parsePositiveInt`, rejeitam arrays/enums inválidos e exigem corpo plano; a mensagem diagnóstica de `401` do Mercado Pago fica em `error.adminMessage`, com mensagem genérica ao visitante. No estorno pelo painel, o status do gateway é limitado a `{400, 409, 422, 502, 503}` (default `502`), para que um `401`/`403` inesperado não deslogue o administrador.
5. **Operação/UX:** a UI diferencia `admin_cancelled_without_api_refund` de `late_approval_without_stock`; estorno/contestação em `preparing`/`shipped`/`delivered` grava `logistics_attention_required` e emite `logger.warn`; o mock lê `lastFourDigits`; o CORS inclui `X-Idempotency-Key`.
6. **Processo:** `AGENTS.md` §7.9 obriga a varredura horizontal das rotas irmãs e proíbe `expect.objectContaining` solto e mock de erro de domínio em testes de `PUT` parcial.

## Alternativas consideradas

- **Filtrar o vencimento apenas no SQL (`created_at <= now - min(TTL)`):** descartada porque o TTL varia por meio de pagamento (PIX 24 h, boleto 120 h) e porque os testes unitários existentes simulam uma única consulta com lote incompleto; a paginação por cursor preserva esses seams.
- **Manter `body.id` como `eventId` quando presente:** descartada — `body.id` não está no manifesto HMAC v2 e permite replay com chave nova dentro da janela de 15 min.
- **Incluir `pages/checkout/[id].js` e `pages/minha-conta.js` em `collectCoverageFrom` nesta rodada:** adiada — a medição isolada (`84,87%`/`61,11%`/`59,25%` e `85,86%`/`50%`/`72,72%`) ficou abaixo dos pisos globais (`90/85/80`) e reprovaria `test:ci` sem uma rodada dedicada de testes.
- **Fechar a compra PIX real no E2E isolado:** adiada — `e2e-isolated.js` roda `NODE_ENV=production` sem `MP_ACCESS_TOKEN`, e o código corretamente lança `MP_NOT_CONFIGURED`; a prova exigiria credencial sandbox e rede externa.

## Consequências

### Positivas

- Elimina o *binding bypass* entre o `data.id` assinado e o processado, e fecha o replay por mutação de `body.id`.
- Impede perda silenciosa de frete pago no toggle de publicação de produtos internos.
- Evita cancelamento de pagamentos em análise e preserva status reais (`refunded`/`charged_back`) na expiração.
- Padroniza validação de IDs/filtros e deixa de vazar diagnóstico operacional ao comprador.
- Impede que uma falha `401`/`403` do gateway no estorno seja interpretada pelo painel como sessão expirada.
- Dá visibilidade operacional a estorno pós-separação e corrige o último dígito do cartão no mock.
- Torna o processo de endurecimento de APIs repetível via `AGENTS.md`.

### Negativas e riscos

- Rejeitar `400` para `data.id` divergente pode quebrar integrações que enviavam corpo e query inconsistentes; o comportamento é intencional e coberto por k6/testes.
- O teto de `20×limit` ainda pode deixar pedidos além da janela em cenários extremos; o próximo passo é avaliar TTL no SQL por meio de pagamento.
- E2E real e cobertura das páginas do cliente seguem como pendência explícita, com risco de regressão visual não detectada por teste isolado.

## Revisão

Reavaliar quando: (a) houver credencial sandbox estável para o E2E PIX completo; (b) os testes de `pages/checkout/[id].js`/`minha-conta.js` permitirem incluí-las em `collectCoverageFrom` sem reprovar os pisos; ou (c) o volume de pedidos justificar filtro de TTL no SQL em vez de cursor.

> **Atualização (05/12/2026):** critério `(b)` atendido na rodada complementar de testes (`tests/unit/pages/checkout.test.js` ampliada para `16` testes e `tests/unit/pages/minha-conta.test.js` para `9` testes), com inclusão de ambas as páginas em `collectCoverageFrom` e `coverageThreshold` no `jest.config.js` e `npm run test:ci` verde (`0` ruído de console). Permanecem para reavaliação futura os critérios `(a)` e `(c)`.
