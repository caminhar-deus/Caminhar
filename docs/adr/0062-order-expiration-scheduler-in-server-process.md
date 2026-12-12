# ADR-0062: Varredura automática de expiração de pedidos no processo do servidor

- **Status:** Aceito
- **Data:** 2026-12-12
- **Decisores:** dono do projeto (pedido de expiração automática do boleto)
- **Relacionados:** [ADR-0045](0045-mercadopago-refund-expiration-debit-flag-and-go-live.md), [ADR-0052](0052-mercadopago-active-order-cancellation-on-expiration.md), [ADR-0059](0059-orders-status-timestamps-paid-at-and-cancelled-at.md), [`instrumentation.js`](../../instrumentation.js), [`lib/maintenance/order-expiration-scheduler.js`](../../lib/maintenance/order-expiration-scheduler.js), [`lib/maintenance/expire-orders.js`](../../lib/maintenance/expire-orders.js)

## Contexto

- O **Pedido #36** (boleto `bolbradesco`, sandbox `ORDTST01M95JNQX05Q7CKJTQCRKS2VGG`) foi criado em `2026-12-06T11:43:06Z` com `date_of_expiration` em `2026-12-10T02:59:59Z`. Em `2026-12-12T02:11:29Z` ele continuava `payment_status = 'pending'` / `order_status = 'awaiting_payment'`, `stock_restored = false`, sem evento em `payment_webhook_events`, sem `last_sync_*` e sem registro em `activity_logs`; o gateway ainda respondia `action_required` / `waiting_payment`, ou seja, o boleto seguia pagável.
- A rotina `expireAbandonedOrders()` (`lib/domain/orders.js`) já cobre a regra correta: `date_of_expiration` do gateway ou TTL por modalidade (`24 h` PIX/cartão, `120 h` boleto), reconciliação prévia contra o Mercado Pago, cancelamento ativo da Order (`POST /v1/orders/{id}/cancel`) **antes** de devolver o estoque e preservação de `in_process`/`authorized`/terminais (ADR-0045 e ADR-0052).
- O que faltava era **disparo**: só existiam `npm run orders:expire` (manual) e o botão "Expirar vencidos" no `/admin`. O próprio ADR-0045 registrou que "a execução contínua da expiração depende do agendamento periódico (cron/worker) de `npm run orders:expire` no host de produção ou acionamento periódico pelo operador". Não há `vercel.json`, cron do Next nem workflow de GitHub Actions que execute `orders:expire`.
- O projeto é **self-hosted** com `next start` (processo Node.js de longa duração), Next.js `16.5.1` no Pages Router. O hook `instrumentation.js` (`register()`) é chamado uma vez por instância de servidor iniciada, conforme a documentação instalada em `node_modules/next/dist/docs/app/guides/instrumentation.md`.
- O dry-run de `npm run orders:expire -- --dry-run --json` classificou o Pedido #36 como `expiredCount: 1` / `expiredOrderIds: [36]`, sem erros — a regra de vencimento já estava correta; o pedido só não foi cancelado porque ninguém executou a varredura.

## Decisão

- Iniciar um **agendador no próprio processo do Next.js** a partir de `instrumentation.js`, restrito ao runtime `nodejs`, implementado em `lib/maintenance/order-expiration-scheduler.js`.
- A varredura reutiliza o mesmo caminho do CLI (`runExpireAbandonedOrders`, extraído para `lib/maintenance/expire-orders.js`), sem duplicar regra de negócio: `awaiting_payment` + status transitórios, reconciliação, cancelamento no gateway, devolução única de estoque, `cancelled_at` e invalidação de `products:*`.
- Cadência padrão: primeira execução **15 s** após o boot e depois a cada **5 min**. Configurável por `ORDER_EXPIRATION_INTERVAL_MS` (mínimo `60 s`, máximo `24 h`) e `ORDER_EXPIRATION_INITIAL_DELAY_MS`; desligável com `ORDER_EXPIRATION_SCHEDULER=off` (`false/0/disabled/no`).
- **Uma varredura por vez no cluster:** `pg_try_advisory_lock(724001336)` em uma conexão dedicada do pool; o lock é liberado no `finally` e cai automaticamente se a conexão morrer, então múltiplas instâncias do Next não duplicam cancelamento/devolução.
- **Fail-closed:** o agendador só roda com `MP_ACCESS_TOKEN` presente. Sem token ele não inicia e a varredura retorna `{ skipped: true, reason: 'missing_mp_token' }` — cancelar localmente sem cancelar a cobrança no gateway criaria risco de pagamento tardio e overselling. Também fica desligado em `NODE_ENV=test` e na fase de build (`NEXT_PHASE=phase-production-build`).
- O agendador é idempotente por processo (`globalThis` + `Symbol.for`), usa timers com `unref()` e não bloqueia o `register()`/startup.

## Alternativas consideradas

- **Cron/worker externo no host (crontab, systemd timer) chamando `npm run orders:expire`:** descartada como solução principal porque não deixa artefato versionado que garanta o comportamento e exigiria alterar configuração fora do repositório; continua disponível como fallback desligando o agendador interno (`ORDER_EXPIRATION_SCHEDULER=off`).
- **Vercel Cron / cron do Next:** descartada — o projeto é self-hosted (`next start`), não há `vercel.json` e o deployment de produção é o host Node.
- **Workflow SDK ou fila durável:** descartada por exigir dependência e worker adicionais (World) para uma varredura idempotente e barata; complexidade desproporcional.
- **`setInterval` sem lock:** descartada — com duas instâncias do servidor, o mesmo pedido poderia ser cancelado/devolvido duas vezes (ainda que a transação `FOR UPDATE` reduza a janela, a chamada ao gateway seria duplicada).
- **Expirar apenas na leitura (`GET /api/admin/orders` ou `/api/customer/orders`):** descartada — o cancelamento dependeria de alguém abrir a tela/conta e não cumpriria "automático de verdade".

## Consequências

### Positivas

- Pedido `awaiting_payment` vencido é cancelado sem intervenção manual, inclusive o boleto do Pedido #36, com o mesmo contrato de segurança já validado (reconciliar → cancelar no gateway → devolver estoque).
- Nenhuma dependência nova e um único ponto de regra (`runExpireAbandonedOrders`) para CLI, `/admin` e agendador.
- Kill switch e cadência configuráveis por ambiente, sem novo deploy de código.

### Negativas e riscos

- A varredura só ocorre enquanto o processo do servidor estiver no ar; paradas longas atrasam o cancelamento, mas o primeiro ciclo após o boot recupera o atraso (a regra é por `created_at`/`date_of_expiration`, não por "tempo desde o start").
- Múltiplas instâncias dependem do advisory lock do PostgreSQL para não duplicar chamadas ao gateway; um lock preso é liberado junto com a conexão.
- O agendador in-process não é adequado a plataformas serverless (onde o processo congela entre requests). Se o deploy mudar para serverless ou houver worker dedicado, migrar para cron/worker externo.
- O cancelamento automático continua dependente da disponibilidade do Mercado Pago: falha de consulta/cancelamento mantém o pedido pendente e o estoque reservado para o próximo ciclo (fail-closed), e o resumo é registrado no logger, não em `activity_logs` (sem atribuição falsa a um operador).

## Revisão

Reavaliar se o deploy deixar de ser `next start` de longa duração, se o volume de pedidos tornar a varredura de 5 min custosa, ou se surgir um worker/cron dedicado no host — nesse caso, desligar o agendador interno (`ORDER_EXPIRATION_SCHEDULER=off`) e mover a execução para o agendador externo.
