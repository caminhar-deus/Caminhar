# Plano de Ação — Boleto recusado instantaneamente por `failed`/`processing_error` no Mercado Pago

> **Origem:** relato do dono (05/12/2026) de que o Pedido **#35**, pago por **boleto**, exibiu
> imediatamente a mensagem *"O pagamento foi recusado e nenhum valor foi cobrado. O estoque reservado
> foi liberado e você pode tentar novamente."* em vez de gerar o boleto.
> **Confronto:** código em `ad707ff9`, banco local, `GET /v1/orders` do Mercado Pago e reprodução
> controlada do mesmo payload contra a Orders API.
> **Status:** implementado ([ADR-0054](adr/0054-mercadopago-transient-processing-error-retry.md)) e estendido com enriquecimento antifraude/contrato da Orders API ([ADR-0066](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md)); reteste em sandbox após emissão contínua recomendado.

## 1. Relato × evidência

| Fonte | Evidência |
|---|---|
| Texto exibido | Vem de `getPaymentFeedback` (`lib/payment/payment-status-messages.js:122`), ramo `payment_status === 'rejected'` com `status_detail` desconhecido. Não é a mensagem do erro de `POST` (`pages/api/checkout.js:413`), portanto o `POST /api/checkout` **respondeu 201** com pedido criado. |
| PostgreSQL (`orders` #35) | `payment_method='ticket'`, `payment_status='rejected'`, `order_status='cancelled'`, `stock_restored=true`, `mp_payment_id='ORDTST01M93XA33457EJDBPRJWX0Q8NP'`, `created_at=20:10:32Z`, `updated_at=20:10:33Z` (1,8 s). `mp_payload` = `{"status_detail":"processing_error","mp_order_status":"failed","mp_transaction_id":"PAY01M93XA33HCC0QEGV642K5GRVM","payment_method_id":"bolbradesco","payment_type_id":"ticket"}`. |
| `GET /v1/orders/ORDTST01M93XA33457EJDBPRJWX0Q8NP` | HTTP 200, `status:"failed"`, `status_detail:"failed"`, transação `status:"failed"`, `status_detail:"processing_error"`, `amount 25.79`, `created_date 20:11:14Z`, `last_updated_date 20:11:15Z`. |
| Reprodução controlada (mesmo payload do app) | `POST /v1/orders` com `bolbradesco`/`ticket`, mesmo comprador/valor/endereço → **HTTP 201**, `status:"action_required"`, `status_detail:"waiting_payment"`, `ticket_url` e `digitable_line` válidos. |
| Pedido #21 (boleto aprovado em 14/11) | Mesma forma de payload, `mp_order_status:"processed"`, com `ticket_url` → o fluxo de boleto continua íntegro. |
| `lib/payment/mercadopago.js` | `mapMercadoPagoStatus('failed', …)` → `rejected` para **qualquer** `status_detail`; `normalizeOrderResponse` propaga `processing_error`; não há retry. |
| `lib/domain/orders.js:186` | `MP_FAILURE_STATUSES` inclui `rejected` → `attachOrderPaymentInfo` devolve estoque e cancela o pedido na 1ª resposta `failed`. |

## 2. Causa raiz

**O Mercado Pago falhou transitoriamente ao gerar o boleto** (`status_detail = processing_error`, documentado
pelo gateway como erro de processamento que admite nova tentativa) e o projeto trata **toda** resposta
`failed` como **recusa definitiva**: cancela o pedido, devolve o estoque e informa ao visitante que o
pagamento foi "recusado" — quando, na prática, nenhuma cobrança nem boleto chegaram a existir.

O payload está correto (a reprodução com os mesmos dados gerou boleto em 201). Não é:
- bug de leitura da resposta (o gateway devolveu `failed` de fato);
- erro de endereço/CPF (payload idêntico funciona);
- atraso do webhook (a resposta síncrona já veio `failed` em 1,8 s).

**Defeito real:** ausência de (a) uma tentativa de reprocessamento para falhas transitórias de métodos
que não geram instrumento de cobrança imediato e (b) mensagem distinta entre *recusa de pagamento* e
*erro de processamento do gateway*.

## 3. Escopo

### 3.1 Dentro do escopo
1. Reprocessar **uma vez** a criação da Order quando o gateway devolver `failed` + `processing_error`,
   apenas para **PIX e boleto** (métodos em que a falha significa "nenhum instrumento foi gerado", sem
   risco de cobrança dupla).
2. Diferenciar a mensagem de `processing_error` de uma recusa real do pagador.
3. Testes unitários das duas mudanças (retry, não-retry em cartão, retry também falhando, mensagem).
4. Registro: ADR, `CHANGELOG.md` (`## [Não publicado]` → `### Corrigido`), contrato no
   `docs/ARQUITETURA_SITE_PUBLICO.md` §3.5 e `docs/melhoria_mercadopago.md` §3.14.

### 3.2 Fora do escopo
- Retry de cartão de crédito/débito (risco de cobrança dupla se o gateway já tiver autorizado apesar do
  `failed`); cartão mantém o comportamento atual.
- Retry no caminho `HTTP 402` (recusa síncrona explícita do gateway: `insufficient_amount`,
  `rejected_by_issuer` etc.).
- Alteração de schema/migration, de status persistidos (`rejected` continua) ou do painel admin.
- Retry no front-end/`pages/api/checkout.js` — a idempotência do checkout não deve reproduzir o efeito.
- Ajuste visual/tokens: a mensagem reusa o bloco `role="alert"` existente (`design-system/MASTER.md`
  §7 "Feedback"), sem novas cores, classes ou componentes.

## 4. Mudanças propostas

### 4.1 `lib/payment/mercadopago.js` — retry único para falha transitória

Constantes no topo:

```js
const MP_TRANSIENT_RETRY_DELAY_MS = 400;
const MP_TRANSIENT_RETRY_METHODS = new Set(['pix', 'ticket']);
const MP_TRANSIENT_FAILURE_DETAILS = new Set(['processing_error']);
```

Helper (usa o seletor de transação já existente):

```js
function isTransientGatewayFailure(orderData) {
  if (!orderData || String(orderData.status || '').toLowerCase() !== 'failed') return false;
  const tx = selectPrimaryOrderPayment(orderData) || {};
  return [tx.status_detail, orderData.status_detail]
    .map((d) => String(d || '').trim().toLowerCase())
    .some((d) => MP_TRANSIENT_FAILURE_DETAILS.has(d));
}
```

Refatoração mínima de `createMercadoPagoPayment`: extrair o `fetch` + tratamento de erro para
`postOrder(idempotencyKey)` → `{ data }` em sucesso ou `{ rejected }` no caminho `HTTP 402` (preserva o
`forceRejected` atual, sem alterar o contrato). Depois:

```js
const first = await postOrder(idempotencyKey);
if (first.rejected) return first.rejected;

let mpData = first.data;
if (MP_TRANSIENT_RETRY_METHODS.has(paymentMethod) && isTransientGatewayFailure(mpData)) {
  logger.warn(
    'MercadoPago',
    `Pedido #${order.id}: gateway respondeu failed/processing_error; repetindo a criação uma vez.`
  );
  await sleep(MP_TRANSIENT_RETRY_DELAY_MS);
  const retry = await postOrder(`${idempotencyKey}-r1`);
  if (retry.rejected) return retry.rejected;
  mpData = retry.data;
}

return normalizeOrderResponse(mpData, mpMethodId);
```

- A chave da 2ª tentativa é **determinística e diferente** (`caminhar-order-<id>-r1`): o Mercado Pago
  devolveria a resposta cacheada se a mesma chave fosse reutilizada, e a chave fixa mantém a
  idempotência em caso de reexecução do processo.
- `logger.warn` fica silencioso em `NODE_ENV=test` (`LOG_LEVEL` padrão `error`), sem ruído no gate
  `test:check-console-noise`.
- Se a 2ª tentativa também falhar, o fluxo atual segue: `rejected` → cancelamento + devolução de estoque.

### 4.2 `lib/payment/payment-status-messages.js` — mensagem específica

Novo conjunto e texto:

```js
const TRANSIENT_FAILURE_DETAILS = new Set(['processing_error']);
const TRANSIENT_FAILURE_DESCRIPTION =
  'O Mercado Pago não conseguiu processar esta tentativa agora — nenhum valor foi cobrado, o estoque reservado foi liberado e você pode tentar novamente em instantes. Se o problema persistir, escolha outro meio de pagamento.';
```

No ramo `status === 'rejected'`, antes do mapa de recusas:

```js
if (TRANSIENT_FAILURE_DETAILS.has(detail)) {
  return {
    tone: 'error',
    title: `Não foi possível processar o pagamento (Pedido #${order.id})`,
    description: TRANSIENT_FAILURE_DESCRIPTION,
  };
}
```

Mantém `tone: 'error'` (é falha da tentativa, `role="alert"`), mas deixa de afirmar "pagamento
recusado", que atribui ao pagador um problema que foi do gateway.

### 4.3 Testes

- `tests/unit/lib/payment/mercadopago.test.js`:
  1. boleto com `201 failed/processing_error` na 1ª chamada e `201 action_required/waiting_payment`
     (com `ticket_url`) na 2ª → resultado `pending`, 2 `fetch`, 2ª chamada com
     `X-Idempotency-Key: caminhar-order-55-r1`;
  2. cartão de crédito com `failed/processing_error` → 1 `fetch`, resultado `rejected`;
  3. boleto com `failed/processing_error` nas duas chamadas → 2 `fetch`, resultado `rejected` com
     `paymentPayload.status_detail === 'processing_error'`;
  4. PIX com `failed/processing_error` na 1ª e sucesso na 2ª → 2 `fetch`, resultado `pending`
     (cobre o segundo método do conjunto).
- `tests/unit/lib/payment/payment-status-messages.test.js`:
  5. `rejected` + `status_detail: 'processing_error'` → título sem "recusado", descrição sem afirmar
     recusa, menciona "nenhum valor foi cobrado" e `tone === 'error'`;
  6. `rejected` + `status_detail` desconhecido mantém a mensagem genérica atual (não-regressão).

### 4.4 Documentação

- `docs/adr/0054-mercadopago-transient-processing-error-retry.md` (novo, a partir de
  `docs/adr/template.md`).
- `CHANGELOG.md` → `## [Não publicado]` / `### Corrigido`, no topo da seção.
- `docs/ARQUITETURA_SITE_PUBLICO.md` §3.5 (linha do contrato "Estoque e expiração"): registrar que
  `failed`/`processing_error` é reprocessado uma vez para PIX/boleto antes do cancelamento; atualizar a
  data de "Última atualização" se mudar de dia.
- `docs/melhoria_mercadopago.md` → nova seção `## 3.14` com o diagnóstico, a evidência e o desfecho.

## 5. Validação

| Passo | Comando | Critério |
|---|---|---|
| Testes focados | `npx jest tests/unit/lib/payment tests/unit/pages/checkout.test.js tests/unit/lib/domain/orders.test.js` (ajustar à existência dos arquivos) | exit `0`, sem ruído de console |
| Suíte completa | `npm run test:ci` | exit `0`, `coverageThreshold` respeitados |
| Lint/chars | `npm run lint` e `npm run lint:chars` | exit `0` |
| Knip | `npm run knip` | exit `0` (helpers novos precisam de consumidor/teste) |
| Canário do bench | `npx jest tests/unit/scripts/bench-ground-truth.test.js` | exit `0` — `lib/payment/mercadopago.js` não está na lista vigiada, mas o arquivo de plano/doc não deve afetar |
| Banco real | não aplicável | sem SQL novo/alterado |

## 6. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Retry de cartão gerar cobrança dupla | Retry **não** cobre cartão; só PIX/boleto, em que `failed` significa ausência de instrumento. |
| Retry mascarar recusa real | Só dispara com `status === 'failed'` **e** `status_detail === 'processing_error'`; `402` e demais detalhes seguem intocados. |
| Order "fantasma" no gateway após a 1ª falha | A Order está `failed` (nada cobrável); a 2ª tentativa usa nova chave e `external_reference` igual. Sem ação de cancelamento necessária. |
| Latência extra no checkout | Uma única repetição com pausa de 400 ms, somente no caminho de falha. |
| Ruído no gate de console | `logger.warn` filtrado por `LOG_LEVEL=error` em teste; teste não mocka console. |
| Regressão na mensagem de recusa real | Teste explícito de não-regressão para `status_detail` desconhecido e para `insufficient_amount`. |

## 7. Critérios de pronto

1. Boleto com `processing_error` transitório é reprocessado e, no cenário do teste, entrega linha
   digitável/link em vez de mensagem de recusa.
2. Cartão não é reprocessado.
3. Se ambas as tentativas falharem, o comportamento anterior (cancelamento + estoque devolvido) se
   mantém, com mensagem que não chama o pagador de recusado.
4. Testes focados e `npm run test:ci` verdes; lint/chars/knip verdes.
5. ADR, CHANGELOG, contrato público e `docs/melhoria_mercadopago.md` atualizados.

## 8. Revisão do plano

> A revisão independente pelo agente `oracle` não pôde ser concluída nesta sessão (limite de uso do
> modelo free). A revisão abaixo foi feita pelo próprio autor confrontando o plano com o código em
> `ad707ff9`; os pontos checados estão listados para permitir auditoria posterior.

**Veredito: APROVADO COM AJUSTES** (nenhum bloqueante).

Checagens realizadas:

1. **Contrato do caminho `HTTP 402`:** `postOrder` devolve `{ rejected }` já normalizado com
   `forceRejected: true`, exatamente como o código atual retorna em `parsedErr?.data?.id` — o
   comportamento para `insufficient_amount`/`rejected_by_issuer` permanece idêntico. O embrulho de
   erro de rede mantém `statusCode = 502` e a mesma `userMessage` (`lib/payment/mercadopago.js:304-313`).
2. **Consumidores:** `createMercadoPagoPayment` só é chamado por `pages/api/checkout.js:380` em
   produção; trocar o `mpPaymentId` pela Order da 2ª tentativa não afeta nenhum outro consumidor.
   `getPaymentFeedback` é consumido por `pages/checkout/[id].js:737` e `pages/minha-conta.js:169`; a
   mudança é aditiva por `status_detail` e não altera nenhum outro ramo.
3. **Ruído de console:** `logger.warn` é suprimido em teste — `resolveLogLevel()` devolve `error` quando
   `NODE_ENV=test` e `shouldLog('warn', 'error')` é `false` (`lib/infra/logger.js:38-48`). Nenhum teste
   define `LOG_LEVEL` globalmente (só `db.test.js` e `logger.test.js`, isolados por caso).
4. **Idempotência:** `caminhar-order-<id>-r1` é determinística, distinta da chave do checkout e curta.
   A camada de `pages/api/checkout.js` (cache de 300 s + `findOrderByIdempotencyKey`) não enxerga a
   chave interna do gateway, então não há colisão.
5. **Cobertura:** não existe piso por arquivo para `lib/payment/`; o piso global é `80` branch / `90`
   lines. Os ramos novos (`isTransientGatewayFailure`, dois métodos do `Set`, `retry.rejected`) serão
   cobertos por 4 testes de retry + 2 de mensagem, mantendo o global acima do piso.

Ajustes incorporados (não bloqueantes):

- **A1 — teste adicional nº 7:** garantir que `HTTP 402` com `data.id` **não** dispara retry (1 `fetch`).
- **A2 — texto do risco residual no ADR:** se o gateway reportar `failed/processing_error` e, ainda
  assim, tiver emitido um boleto válido, a 2ª tentativa gera um segundo boleto e o cliente vê apenas o
  segundo; não há cobrança dupla porque só o boleto exibido é pagável. Registrar como limitação
  conhecida em vez de tentar reconciliar a Order `failed`.
- **A3 — `HTTP 402` com `processing_error`:** fica fora do retry por ser recusa síncrona explícita; a
  mensagem nova (`Ajuste 4.2`) já evita chamar o pagador de recusado nesse caso.
- **A4 — retry de PIX mantido:** o raciocínio de risco é o mesmo do boleto (falha = nenhum instrumento
  gerado). Se o dono preferir o mínimo absoluto, basta remover `'pix'` do `Set`, sem outras mudanças.

## 9. Execução e avaliação

### 9.1 O que foi executado

| Arquivo | Mudança |
|---|---|
| `lib/payment/mercadopago.js` | `postOrder` extraído; `isTransientGatewayFailure`; retry único (`pix`/`ticket`) com chave `-r1` e pausa de `400 ms`; `logger.warn` na repetição. Caminho `HTTP 402` e erros de rede preservados. |
| `lib/payment/payment-status-messages.js` | `TRANSIENT_FAILURE_DETAILS`/`TRANSIENT_FAILURE_DESCRIPTION`; ramo `processing_error` em `rejected` com título "Não foi possível processar o pagamento". |
| `tests/unit/lib/payment/mercadopago.test.js` | 5 testes novos (boleto repete e entrega boleto; PIX repete; cartão não repete; duas falhas → `rejected`; `402` não repete). |
| `tests/unit/lib/payment/payment-status-messages.test.js` | 2 testes (mensagem transitória; não-regressão da recusa genérica). |
| `docs/adr/0054-mercadopago-transient-processing-error-retry.md` | decisão registrada. |
| `CHANGELOG.md` | entrada em `## [Não publicado]` / `### Corrigido`. |
| `docs/ARQUITETURA_SITE_PUBLICO.md` §3.5 | contrato de estoque/expiração atualizado. |
| `docs/melhoria_mercadopago.md` §3.14 | diagnóstico, evidência e desfecho. |

Nenhum desvio de escopo: sem schema, migration, rota, status novo, mudança visual ou alteração no painel.

### 9.2 Evidência de validação (05/12/2026)

| Comando | Resultado |
|---|---|
| `npx jest tests/unit/lib/payment tests/unit/pages/checkout.test.js` | exit `0` — 4 suítes / 68 testes |
| `npm run test:ci` (`jest --ci --coverage --bail`) | exit `0` — 264 suítes / **2.460** testes (117 skips de banco), cobertura global **97,29% Stmts/Lines · 89,18% Branch · 96,93% Funcs**, `coverageThreshold` respeitados |
| `npm run test:check-console-noise -- /tmp/opencode/testci.log` | exit `0` — `console.error=0, console.warn=0, act=0, jsdom_nav=0` |
| `npm run lint` | exit `0` |
| `npm run lint:chars` | exit `0` — 852 arquivos |
| `npm run knip` | exit `0` |
| `npx jest tests/unit/scripts/bench-ground-truth.test.js` | exit `0` — 16 testes |
| Banco real | não aplicável (sem SQL novo/alterado) |

### 9.3 Avaliação

- **O caso relatado está coberto?** Sim. A falha do Pedido #35 foi `failed`/`processing_error` em uma
  resposta `201`; com a mudança, o checkout repetiria a criação e — como a reprodução manual do mesmo
  payload devolveu boleto válido — entregaria o boleto em vez da mensagem de recusa.
- **E se o gateway falhar de novo?** A segunda resposta continua sendo `rejected`, com cancelamento e
  devolução de estoque, mas a tela passa a dizer "Não foi possível processar o pagamento" em vez de
  atribuir recusa ao pagador.
- **Risco de cobrança dupla?** Não introduzido: cartão não é repetido e o `402` síncrono continua
  intocado.
- **Qualidade:** os ramos novos estão cobertos; o gate de console permaneceu em zero; nenhum gate
  estático regrediu.
- **Limite da evidência:** a repetição foi exercitada com `fetch` mockado. Não foi possível forçar uma
  falha transitória real do gateway em sandbox nesta sessão; a premissa de que a repetição resolveria
  vem da reprodução manual do mesmo payload, que retornou boleto válido minutos depois. Vale confirmar
  com uma compra de boleto em sandbox na próxima janela de homologação.
- **Confirmação operacional do PIX irmão (Pedido #34, 06/12/2026):** o PIX do mesmo teste (mesmo produto
  e valor) expirou no gateway em `06/12 20:16:47Z` (`canceled`/`expired`) e foi sincronizado para
  `cancelled` com `stock_restored=true` em `06/12 23:53:58Z`, sem webhook nem ação do painel
  (`last_sync_*` escrito por `reconcilePendingOrders`). O caminho de expiração/cancelamento seguiu o
  contrato do ADR-0052 e não tem relação com o defeito do #35.
- **Pendência registrada:** nenhuma bloqueante. A validação em sandbox real do caminho de retry fica
  como verificação recomendada para o go-live.
