# ADR-0054: Reprocessamento único de `failed`/`processing_error` na criação da Order

- **Status:** Aceito
- **Data:** 2026-12-05
- **Relacionados:** [ADR-0040](0040-integracao-mercadopago-orders-api.md), [ADR-0044](0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md), [ADR-0052](0052-mercadopago-active-order-cancellation-on-expiration.md), `docs/PLANO_ACAO_MP_BOLETO_PROCESSING_ERROR.md`, `lib/payment/mercadopago.js`, `lib/payment/payment-status-messages.js`

## Contexto

Em 05/12/2026 o Pedido **#35** (boleto, `bolbradesco`) recebeu do `POST /v1/orders` uma resposta
**HTTP 201** com `status: "failed"` e transação `status_detail: "processing_error"` em ~1,8 s. O
projeto mapeia qualquer `failed` para `rejected` (`mapMercadoPagoStatus`), o que faz
`attachOrderPaymentInfo` cancelar o pedido e devolver o estoque, e a página de checkout exibir
*"O pagamento foi recusado e nenhum valor foi cobrado…"*.

A investigação descartou erro de payload: a reprodução do **mesmo** corpo (comprador, valor e
endereço) contra a Orders API retornou `201` com `action_required`/`waiting_payment`, `ticket_url` e
`linha digitável` válidos. O próprio Mercado Pago classifica `processing_error` como falha de
processamento que admite nova tentativa, e não como recusa do pagador. Ou seja: o pedido era pagável,
o gateway falhou de forma transitória e o projeto transformou a falha em recusa definitiva, com
mensagem que atribui ao cliente um problema do gateway.

## Decisão

Reprocessar **uma única vez** a criação da Order quando o gateway devolver `status: "failed"` com
`status_detail: "processing_error"`, **somente** para métodos em que a falha significa "nenhum
instrumento de cobrança foi gerado":

- `MP_TRANSIENT_RETRY_METHODS = new Set(['pix', 'ticket'])`;
- a segunda tentativa usa a chave determinística `caminhar-order-<id>-r1` (a mesma chave devolveria a
  resposta cacheada do gateway);
- pausa de `400 ms` entre as tentativas;
- se a segunda tentativa também falhar, o fluxo atual permanece: `rejected`, cancelamento e devolução
  de estoque.

Cartão de crédito/débito **não** é reprocessado, porque repetir uma transação de cartão que o gateway
reportou como `failed` poderia cobrar duas vezes caso a autorização tenha ocorrido. O caminho
`HTTP 402` (recusa síncrona explícita) também não é reprocessado.

Em paralelo, `getPaymentFeedback` passou a distinguir `processing_error` de uma recusa real: o título
vira *"Não foi possível processar o pagamento (Pedido #N)"* e a descrição informa que nenhum valor foi
cobrado, que o estoque foi liberado e que a pessoa pode tentar novamente — sem afirmar que o pagamento
foi "recusado".

## Alternativas consideradas

- **Apenas melhorar a mensagem:** descartada como solução única; informaria melhor a falha, mas
  continuaria perdendo uma venda que o gateway aceitaria na tentativa seguinte.
- **Reprocessar todos os meios, inclusive cartão:** descartada pelo risco de cobrança dupla em um
  `failed` inconsistente do gateway.
- **Reprocessar também o `HTTP 402`:** descartada porque o `402` é a recusa síncrona explícita
  (`insufficient_amount`, `rejected_by_issuer`, `bad_filled_card_data`); repetir não muda o resultado e
  adiciona latência.
- **Retry no `pages/api/checkout.js`:** descartada por duplicar a lógica de gateway e interagir mal com
  o cache de idempotência do checkout; a decisão pertence ao módulo do Mercado Pago.
- **Mais de uma tentativa / backoff exponencial:** descartada em favor de uma repetição única com pausa
  curta — preserva a latência do checkout e resolve a falha observada.

## Consequências

### Positivas

- Falha transitória de boleto/PIX deixa de cancelar o pedido e devolver estoque por engano.
- A mensagem deixa de chamar o pagador de "recusado" quando o problema foi do gateway.
- A mudança é localizada (`lib/payment/mercadopago.js` e `lib/payment/payment-status-messages.js`), sem
  schema, migration, rota nova ou alteração de status persistidos.

### Negativas e riscos

- Se o gateway responder `failed/processing_error` **e**, ainda assim, tiver emitido um boleto válido, a
  segunda tentativa cria um segundo boleto; o cliente vê apenas o segundo e o primeiro permanece
  inutilizável (não há cobrança dupla, porque só o boleto exibido é pagável). Cenário considerado
  aceitável e sem ação de reconciliação.
- O caminho de falha ganha até `400 ms` de latência antes da resposta final.
- `processing_error` no `HTTP 402` continua sem retry, mas já recebe a mensagem de falha de gateway.

## Revisão

Reavaliar se: (a) o Mercado Pago passar a expor um campo de recomendação de retry ou documentar
`processing_error` como definitivo para boleto/PIX; (b) o retry único deixar de resolver incidentes
recorrentes; (c) surgir evidência de boleto pago gerado na tentativa descartada.
