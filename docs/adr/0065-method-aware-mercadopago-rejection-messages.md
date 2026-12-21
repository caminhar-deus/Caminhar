# ADR-0065: Mensagens de recusa do Mercado Pago sensíveis ao meio de pagamento (`high_risk`)

- **Status:** Aceito
- **Data:** 2026-12-20
- **Decisores:** dono do projeto
- **Relacionados:** [ADR-0054](0054-mercadopago-transient-processing-error-retry.md), [`../../docs/melhoria_mercadopago.md`](../../docs/melhoria_mercadopago.md) (§5), [`../../lib/payment/payment-status-messages.js`](../../lib/payment/payment-status-messages.js), [`../../tests/unit/lib/payment/payment-status-messages.test.js`](../../tests/unit/lib/payment/payment-status-messages.test.js)

## Contexto

O Pedido #38 (PIX) foi recusado pelo Mercado Pago com `status = 'failed'` e `status_detail = 'high_risk'` cerca de 1 s após a criação da Order, antes de a transação PIX entrar no estado que devolve `qr_code`/`qr_code_base64`. O pedido foi marcado `payment_status = 'rejected'`/`order_status = 'cancelled'`, com estoque devolvido (`stock_restored = true`) e `cancelled_at` gravado. Como não houve QR Code emitido pelo gateway, a tela de checkout não exibiu `.pixBox` — comportamento correto diante do estado real.

O defeito observado foi de copy: `getPaymentFeedback` aplicava `REJECTION_DETAIL_MESSAGES.high_risk`/`cc_rejected_high_risk` ("Pagamento recusado pela análise antifraude. Recomendamos tentar com outro cartão ou via PIX.") sem considerar o meio tentado, orientando um pagador PIX a tentar PIX novamente. O motivo interno da classificação `high_risk` não é exposto pela API do Mercado Pago e permanece **NÃO DETERMINADO**; `high_risk` é recusa definitiva e não se enquadra na retentativa automática de `processing_error` do ADR-0054.

## Decisão

Em `lib/payment/payment-status-messages.js`, `getPaymentFeedback(order)` passa a resolver `status_detail` `high_risk` e `cc_rejected_high_risk` (quando `payment_status === 'rejected'`) com mensagens específicas por `payment_method`, mantendo `tone: 'error'` e o título `Pagamento recusado no Pedido #${order.id}`:

- `pix`: informa que a tentativa via PIX foi recusada pela análise de segurança **antes da geração do QR Code**, que nenhum valor foi cobrado e o estoque reservado foi liberado, orientando tentar novamente em instantes ou escolher outra forma de pagamento (cartão ou boleto).
- `ticket`: informa que a tentativa por boleto foi recusada pela análise de segurança **antes da emissão do boleto**, com as mesmas garantias, orientando tentar novamente ou escolher outra forma de pagamento.
- `credit_card`/`debit_card`: mantém a orientação de tentar com outro cartão ou escolher outra forma de pagamento, como PIX, com as mesmas garantias.
- outro/desconhecido: mensagem neutra de recusa pela análise de segurança com as mesmas garantias.

As chaves `high_risk`/`cc_rejected_high_risk` do mapa genérico são removidas para não manter texto duplicado. O retry de `processing_error` (ADR-0054), a máquina de estados de pedido/estoque, o schema do servidor e o layout/componentes não são alterados. Testes unitários nominais em `tests/unit/lib/payment/payment-status-messages.test.js` cobrem os quatro meios e o fallback.

## Alternativas consideradas

- **Manter uma mensagem genérica única para `high_risk`:** descartada porque perde a orientação útil ao meio e não deixa claro, para PIX/boleto, que a recusa ocorreu antes de emitir o instrumento correspondente.
- **Incluir `high_risk` na retentativa automática de PIX/boleto:** descartada porque `high_risk` é uma recusa definitiva de análise de segurança, não uma falha transitória de processamento; repetir contrariaria o ADR-0054 e poderia multiplicar tentativas recusadas.
- **Exigir `payerDocument` para PIX também no schema do servidor:** descartada nesta entrega porque a UI de `/checkout/[id]` já exige CPF/CNPJ válido antes de submeter (e o envia), enquanto o schema do servidor historicamente exige apenas para boleto; a mudança quebraria contrato e testes existentes sem evidência de relação com o `high_risk`.
- **Alterar layout/título ou criar novo componente de alerta:** descartada; o bloco `.alertError` já é acessível (`role="alert"`) e o título atual permanece preciso.

## Consequências

### Positivas

- A mensagem de recusa deixa de recomendar PIX a quem tentou PIX e diferencia PIX, boleto, cartão e fallback.
- PIX/boleto passam a explicar que a recusa ocorreu antes da geração do QR Code/emissão do boleto, junto com as garantias de não cobrança e devolução de estoque.
- Regressões de copy ficam travadas por testes unitários nominais, sem ampliar o escopo transacional.

### Negativas e riscos

- A causa interna do `high_risk` continua opaca; a mensagem usa "análise de segurança" de forma neutra e não promete aprovação em nova tentativa.
- Novos meios de pagamento ou novos `status_detail` do gateway exigem revisão do mapa de mensagens.

## Revisão

Reavaliar quando o Mercado Pago alterar o vocabulário de `status_detail`/motivos de recusa, expuser um motivo detalhado para `high_risk` ou um novo meio de pagamento for habilitado no checkout.
