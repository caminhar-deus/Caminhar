# Auditoria Semanal e Plano de Ação — Integração do Mercado Pago
## Projeto O Caminhar com Deus | Registro Central de Ciclos

> Este documento acumula as auditorias semanais e o Plano de Ação central da integração com o **Mercado Pago** (Modalidade B — venda interna em Produtos Religiosos, Checkout Transparente via Orders API `/v1/orders`, Webhooks HMAC-SHA256 v2, Reconciliação Ativa, Conta do Visitante associada e Gestão de Vendas no `/admin`).
> Cada novo ciclo é incorporado no topo sem descartar o histórico relevante dos ciclos anteriores.
> **Homologação Sandbox MCP aprovada (`95 / 100`, `homologationApprove: true`) e fix `/checkout/[id]` + `ALLOWED_DEV_ORIGINS` (27/12/2026, pós-`a263d487`):** progressão comprovada ao vivo via `mercadopago-mcp-server` (somente leitura/avaliação, app developer `4930770900643773`) sobre os Pedidos **#47** (`ORDTST01MAWM6QJ8QV6EAAJSJX6MYRX6`, `82 / 100`, destravou `id 107` `statement_descriptor: "OCAMINHAR"` e fechou `Aprovação dos pagamentos` em `50/50`), **#48** (`ORDTST01MAWPP0PFP6GCQZ1Z8QM25BEA`, `88 / 100`, webhook `order.processed` entregue via túnel HTTPS destravou `id 998` Notificações) e **#49** (`ORDTST01MAWSZKCRSN8XAW90TBWCTJN3`, **`95 / 100`**, `minScore: 73`, **`homologationApprove: true`**, `27/12/2026 22:34:36` UTC, executando `/checkout/20` diretamente sobre túnel HTTPS com `ALLOWED_DEV_ORIGINS` e destravando `id 82` `SDK do frontend` via `MercadoPago.js V2` `mp.createCardToken` sem exigir migração para Secure Fields). Todos os `12/12` itens obrigatórios (`73/73` pts) foram aprovados; o único item pontuado restante é `id 81` (`SDK do backend`, `-5`, opcional/`warning`, uso intencional de `fetch` em `lib/payment/mercadopago.js`). Incluída também a correção de `href-interpolation-failed` (`utils/resolve-next.js`, `pages/checkout/[id].js`) e `allowedDevOrigins` opt-in (`next.config.js`, `.env.example`, `tests/setup-env.js`, `scripts/maintenance/start-webhook-tunnel.sh`), com `277/277` suítes (`2.748/2.748` testes) verdes. A matriz de `22` requisitos passa a ter **`18` Conformes, `3` Parcialmente conformes (`REQ-MP-11`, `REQ-MP-12`, `REC-MP-09`), `0` Não conformes, `0` Impl. sem validação, `1` Não aplicável (`REC-MP-10`) e `0` Bloqueado = `22`**. Ver §7.14.
> **Revalidação ao vivo via MCP do Mercado Pago (27/12/2026, `HEAD = 1f30460f`):** executadas ao vivo `7` ferramentas somente leitura/avaliação do `mercadopago-mcp-server` (`application_list`, `quality_checklist`, `notifications_history`, `list_test_orders`, `search_order_logs` em `test`/`production`, `quality_evaluation` e `search_documentation` `pt`/`MLB`), sem acionar `get_credentials` nem as `6` ferramentas de escrita externa. `application_list` confirmou o ajuste da aplicação `4930770900643773` (`Caminhar`) para **`Checkout API (integrated API: orders)`** (`Homologated (payments scope): yes`, `Eligible for test user automation: yes`), já refletido no `quality_checklist` (`19` requisitos de implementação + `15` boas práticas; `back_urls` removido e `secure_form`/`web_front_end_sdk`/`issuer_id`/`device_id`/`ssl`/`tls` presentes). `search_documentation` (`pt`/`MLB`) confirmou que o Checkout Transparente padrão via Orders API usado no Caminhar (PIX, boleto, cartão, 3DS, cancelamento, reembolso, chargeback e medição de qualidade) **não** exige habilitação prévia adicional da conta (a exigência de conta habilitada aparece apenas em *Pagamentos Rápidos do Mercado Pago*, recurso não utilizado no Caminhar; habilitação comercial de débito direto segue `NÃO DETERMINADO`), promovendo **`REQ-MP-02` para Conforme**. `quality_evaluation` sobre `ORDTST01MAT1VFTSC07S0SCY2RDJW22F` (`27/12/2026 08:54:03`) retornou **`score: 36 / 100` (`minScore: 73`, `homologationApprove: false`)**: aprovou `payer.email` (`+36`) e `16` verificações de `peso 0`, mas reprovou em `statement_descriptor` / "Nome para extratos" (`id: 107`, `-36`, pois a Order avaliada era PIX e `mercadopago.js` envia `statement_descriptor` apenas em cartões) e em Notificações/Webhooks de Orders (`id: 998`, `-28`, confirmado por `notifications_history` vazio e `mp:preflight` com `3` bloqueadores), promovendo **`REC-MP-08` para Parcialmente conforme**. `list_test_orders` + `search_order_logs` (`test`: `4` requisições `20–27/12`; `production`: `0`) confirmaram `2` Orders PIX `HTTP 201` `processed (accredited)` (`21/12` e `26/12 17:49:38 BRT`), revertendo o padrão `402/high_risk` de `20/12`, porém anteriores a `54f358cf` (`18:44:56 BRT`) e `1f30460f` (`19:58:43 BRT`, `REQ-MP-11`) e sem testes recentes de boleto/cartão. A matriz de `22` requisitos passa a ter **`14` Conformes, `2` Parcialmente conformes (`REC-MP-08`, `REC-MP-09`), `0` Não conformes, `4` Impl. sem validação (`REQ-MP-11`, `REC-MP-01..03`), `1` Não aplicável (`REC-MP-10`) e `1` Bloqueado (`REQ-MP-12`) = `22`**. Ver §7.13.
> **Execução dos 8 Requisitos Parcialmente Conformes do Ciclo 7 (26/12/2026 — [ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)):** após confronto contra código e testes, revisão e execução integral do Plano de Ação sobre os `8` requisitos classificados como *Parcialmente conformes* no Ciclo 7 (`REQ-MP-04`, `06`, `08`, `10` e `REC-MP-04`, `05`, `07`, `09`), **`7` avançaram para Conforme** (`REQ-MP-04`, `06`, `08`, `10` e `REC-MP-04`, `05`, `07`), restando `REC-MP-09` como *Parcialmente conforme* (E2E PIX real sem `cy.intercept` permanece deferido). Em `54f358cf`, `Lint & Test Coverage Gate` e `E2E Isolated (Cypress)` foram aprovados e o job `Test Coverage Gate (banco real)` aprovou todo o SQL de produção (`123/125` testes, `0` ruídos e cobertura dentro dos thresholds), apontando `2` erros de fixture em `orders.db.test.js` e `admin-stats.db.test.js`, ambos corrigidos e reforçados (`126` testes em `15` suítes DB nesse corte). Ver §7.11.
> **Fechamento dos 2 Requisitos Não Conformes do Ciclo 7 (26/12/2026 — [ADR-0070](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)):** após confronto contra código e testes de `REQ-MP-09` (`MP-DIAG-27`) e `REQ-MP-11` (`MP-DIAG-28`), revisão e execução do Plano de Ação, **`REQ-MP-09` avançou para Conforme** (validação financeira fail-closed de `total_amount`/`paid_amount`, moeda `BRL` e `external_reference` em criação síncrona, webhook, reconciliação e expiração, com bloqueio `financial_mismatch` em `minha-conta.js` e `AdminSales.js`) e **`REQ-MP-11` avançou para Implementado sem validação** (propagação real de `product_category`/`product_description`/`product_image_url` em `createInternalOrder` → `buildOrderItems`, `picture_url` HTTPS `<= 256` chars e item de frete `shipping_cost > 0`, com prova em seam real sem rede e sandbox externo pendente). A matriz de `22` requisitos passa a ter **`13` Conformes, `1` Parcialmente conforme (`REC-MP-09`), `0` Não conformes, `4` Impl. sem validação (`REQ-MP-11`, `REC-MP-01..03`), `1` Não aplicável e `3` Bloqueados = `22`**. Validação local completa pós-edição: `277/277` suítes (`2.735/2.735` testes `jsdom`, `98,38%` Stmts/Lines | `90,60%` Branch | `97,69%` Funcs), `0` ruídos, `0` skipped, `lint`, `lint:chars`, `security:check-*`, `lint:workflows`, `knip` e `build` aprovados; `orders.db.test.js` (`15` testes / `127` DB totais) e E2E aguardam CI por daemon Docker local parado. Ver §7.12.
> **Ciclo 7 — Auditoria Técnica Completa, Validação MCP e Plano de Ação (25/12/2026, somente leitura, `HEAD = 724fe093`):** rotina exclusivamente de auditoria, análise, diagnóstico e planejamento sobre a janela móvel de 7 dias (`18/12/2026 09:03:20 BRT` a `25/12/2026 09:03:20 BRT`). A conexão ao vivo com o **`mercadopago-mcp-server`** foi **bloqueada por permissão do host** (`permission check failed: user denied permission`) nas `4` ferramentas somente leitura invocadas (`application_list`, `quality_checklist`, `search_documentation`, `notifications_history`); inventário completo das `14` ferramentas foi validado pelos schemas locais sincronizados em `25/12/2026 07:09 -03:00` e os critérios foram avaliados com separação explícita entre Fonte A (schemas MCP `25/12/2026`), Fonte B (base histórica `quality_checklist`/`search_documentation` do Ciclo 6 em `20/12/2026` — delta `20/12` → `25/12` **NÃO DETERMINADO**) e Fonte C (código/testes/CI em `25/12/2026`). Matriz de **`22` requisitos** (`12` obrigatórios + `10` recomendações/boas práticas): `5` conformes, `8` parcialmente conformes, `2` não conformes, `3` implementados sem validação, `0` não implementados, `0` não identificados, `1` não aplicável e `3` bloqueados. Identificados **`8` novos diagnósticos** (`MP-DIAG-27` a `MP-DIAG-34`) e **`8` ações recomendadas** (`AC-MP-32` a `AC-MP-39`), todos **abertos aguardando autorização**. Validados ao vivo `28/28` suítes Jest (`470/470` testes), `6/6` gates estáticos (`lint`, `lint:chars`, `security:check-sql`, `security:check-credentials`, `knip`, `lint:workflows`) e `npm run mp:preflight` (`ready: false`, `3` bloqueadores, `3` avisos); CI em `7` dias com `83/84` runs `success`. Nenhuma implementação foi realizada. Evidências em §7 (Ciclo 7).
> **Fechamento Backlog UI `PR-05` (§4.11 item 8 — 22/12/2026):** resolvidos os `7` achados não bloqueantes registrados pelo `@oracle` no Ciclo 4 (`B1` associação `aria-describedby`/`aria-invalid` e `id`/`name` em formulários/modais; `B2` navegação por teclado `roving tabindex` + setas/`Home`/`End` nas subabas do `/admin` e abas irmãs em `/entrar` e `ContentTabs`; `B3` `radiogroup` WAI-ARIA no checkout; `B4` `autoComplete` WHATWG no endereço do checkout e `off` em `#modal-tracking-code`; `B5` paridade de refresh `401` em `/minha-conta` e `verifyOrderStatus` + logout seguro; `B6` `alt=""` em miniaturas decorativas de tabela e `alt` em pt-BR no cabeçalho admin; `B7` `<h1>` antes de loading/erro/resumo com `<h2 className={styles.alertTitle}>`), com utilitários compartilhados (`utils/keyboardNavigation.js` e `utils/customerSessionRefresh.js`) e ampliação de testes (`276/276` suítes / `2.660/2.660` testes, `98,34%` Stmts/Lines | `90,81%` Branch | `98,02%` Funcs).
> **Ciclo 6 — Auditoria Completa, Confronto MCP e Alinhamento Orders API (20/12/2026, commit `d53101e8`, [ADR-0066](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md)):** confronto ponta a ponta contra o **Mercado Pago MCP Server** (`application_list`, `quality_checklist`, `search_documentation`, `notifications_history`, `list_test_orders` e `search_order_logs`). Confirmada divergência externa no painel MP (app `4930770900643773` registrado como `Checkout Pro`, webhook ausente e `6` Orders PIX em sandbox recusadas por `high_risk`/`402`, causa interna **NÃO DETERMINADO**). Código alinhado no checkout, backend e scripts (`security.js` + `X-meli-session-id` sem `trackingDisabled: true`, `items[]`, `payer.phone`, `complement`, `config.location.state_id`, `additional_info`, `statement_descriptor`, `expiration_time` `PT24H`/`P5D`, boleto padrão `boleto` com paridade UI em `/minha-conta` e `AdminSales.js`, `in_review`, códigos Orders API, HTTP `429`/`403`/`409`/`423` e eliminação de duplicidades em `TRANSIENT_PAYMENT_STATUSES` e `buildMercadoPagoWebhookManifest`), aprovado em **100% do CI pós-commit (`d53101e8`)** (`Lint & Test Coverage Gate` `#290`, `Test Coverage Gate (banco real)` `#275` e `E2E Isolated (Cypress)` `#284`, somando `55/55` runs `success` em 7 dias) e nos logs locais (`274/274` suítes / `2.637/2.637` testes, `98,25%` Stmts/Lines, `0` erros ESLint, `0` ruídos de console); seguem pendentes ações externas de painel/produção (`Checkout API`, URL HTTPS de webhook, credenciais produtivas `APP_USR-`, `quality_evaluation`) e o E2E PIX real deferido. Evidências em §6.
> **Ciclo 5 — Incidente Pedido #38 (20/12/2026):** o Pedido #38 (PIX) foi recusado pelo Mercado Pago na criação da Order (`status: failed`, `status_detail: high_risk`, ~1 s após criada, antes de gerar QR Code), levando ao cancelamento correto com devolução de estoque (`stock_restored = true`). O defeito real era de copy: `getPaymentFeedback` (`lib/payment/payment-status-messages.js`) recomendava "outro cartão ou via PIX" sem considerar o meio. Corrigido com mensagens por meio (`pix`, `ticket`, cartão e fallback) e testes nominais ([ADR-0065](adr/0065-method-aware-mercadopago-rejection-messages.md)); motivo interno do `high_risk` é **NÃO DETERMINADO**. Evidências em §5.
> **Ciclo 4 (Auditoria Semanal — 19/12/2026, 22:26 BRT):** rotina exclusivamente de auditoria, análise, diagnóstico e planejamento sobre a janela estrita de 7 dias (`12/12/2026 22:26 BRT` a `19/12/2026 22:26 BRT`), confrontada linha a linha contra o código vigente em `HEAD = 63764a63`. Na janela não houve commits diretos nos módulos de pagamento/pedidos (apenas `4` commits indiretos/transversais em conta do visitante/cache/env, dependências e guardas CI, dentre `18` commits totais), com **`52/52` execuções verdes no GitHub Actions** (`0` falhas). A inspeção linha a linha do código atual (incluindo evoluções pós-Ciclo 3 entregues antes da janela: `ADR-0052`–`0054`, `ADR-0059`–`0062`) e validações empíricas em Node/Jest (`33/33` suítes focadas, `549/549` testes) identificaram **8 diagnósticos abertos** (`MP-DIAG-19` a `MP-DIAG-26`: `1` P0/Crítica, `3` P1/Alta, `3` P2/Média e `1` P3/Baixa-Média), com **8 ações priorizadas** (`AC-MP-21` a `AC-MP-28`) documentadas para futura autorização. Nenhuma correção foi implementada nesta rotina.
> **Execução do Ciclo 4 (19–20/12/2026):** após autorização, o Plano de Ação foi revisado e executado integralmente (`AC-MP-21` a `AC-MP-28`) e revisado pelo `@oracle` (Front-End-Checklist) com correção dos achados. Os `8` diagnósticos (`MP-DIAG-19` a `MP-DIAG-26`) estão **resolvidos** em código, testes e documentação ([ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md)); permanecem apenas a pendência operacional histórica de go-live HTTPS (`live_mode: true`), o E2E PIX real sem `cy.intercept` (deferido com justificativa) e o `lint:workflows` não verificável no sandbox sem rede. Evidências em §4.12.
> **Ciclo 3 (Auditoria Semanal — 04/12/2026, 23:54 BRT):** rotina exclusivamente de auditoria, análise, diagnóstico e planejamento sobre a janela de 7 dias (`27/11/2026 23:54 BRT` a `04/12/2026 23:54 BRT`), confrontada linha a linha contra o código atual em `HEAD = 455d818b`. A auditoria nasceu somente leitura e identificou **7 diagnósticos** (`MP-DIAG-12` a `MP-DIAG-18`, incluindo **2 P0/Crítica** confirmados em código/runtime: dessincronização de `data.id` assinado × processado no webhook e sobrescrita silenciosa de `shipping_type` para `'free'` em `PUT` parcial de Produtos Internos), com **7 ações priorizadas** (`AC-MP-12` a `AC-MP-18`).
> **Execução do Ciclo 3 (05/12/2026):** o Plano de Ação foi revisado e executado: `AC-MP-12` a `AC-MP-16` concluídas, e `AC-MP-17`/`AC-MP-18` entregues em duas rodadas no mesmo dia — k6, preflight, processo e ampliação de [`checkout.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/pages/checkout.test.js) + [`minha-conta.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/pages/minha-conta.test.js) com ativação de `pages/checkout/[id].js` e `pages/minha-conta.js` em `collectCoverageFrom` e `coverageThreshold` no `jest.config.js`; permanece deferido com justificativa apenas o E2E PIX real sem `cy.intercept` em `e2e-isolated.js`. Evidências e pendências em §3.11 e §3.12. A pendência histórica de go-live em produção HTTPS (`live_mode: true`) permanece operacional.
> **Restrição histórica de 23/11/2026:** o Ciclo 2 nasceu como auditoria somente leitura. **Atualização em 26–27/11/2026 ([ADR-0044](adr/0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md) e [ADR-0045](adr/0045-mercadopago-refund-expiration-debit-flag-and-go-live.md)):** após confronto contra o código em `HEAD = 1d1d9adc`, revisão e execução completa do Plano de Ação (`AC-MP-01` a `AC-MP-11`), implementação das definições de produto e go-live, homologação ao vivo dos Pedidos `#32` e `#33` (incluindo estorno real e webhook `order.refunded`) e aprovação 100% verde de todos os workflows do CI em `4751bd49` (incluindo PostgreSQL real via Docker e `k6`), o Ciclo 2 foi encerrado restando o checklist de virada em produção HTTPS (`live_mode: true`) registrado na Seção 12.

---

## Convenções de Classificação

| Eixo | Rótulo | Significado |
|---|---|---|
| **Certeza** | **Confirmado** | Evidência direta verificada no código-fonte atual, histórico Git, logs ou execução local dos testes na auditoria. |
| **Certeza** | **Hipótese** | Causa provável ou risco inferido sujeito a confirmação adicional em ambiente/execução específica. |
| **Certeza** | **Não confirmado** | Informação dependente de acesso externo, rede, banco ao vivo ou histórico indisponível na sessão. |
| **Temporalidade** | **Novo** | Diagnosticado pela primeira vez neste ciclo semanal (mesmo que a origem técnica do código remonte à entrega inicial). |
| **Temporalidade** | **Recorrente** | Padrão que voltou a se repetir dentro da janela analisada ou entre ciclos. |
| **Temporalidade** | **Histórico** | Ocorrência já resolvida ou registrada em ciclo anterior, preservada para rastreabilidade. |

---

## Quadro Consolidado de Ciclos e Diagnósticos

| Ciclo | Data de Execução | Período Analisado | Síntese dos Resultados |
|---|---|---|---|
| **Homologação MCP (`95/100`) + Fix túnel HTTPS/checkout** | 27/12/2026 | Pedidos #47–#49 pós-`a263d487` + fix `/checkout/[id]` e `ALLOWED_DEV_ORIGINS` | Progressão ao vivo `36 → 82 → 88 → 95 / 100` (`minScore: 73`, **`homologationApprove: true`**, `27/12 22:34:36` UTC) com **`12/12` obrigatórios completos** (`id 107`, `id 998` via túnel HTTPS e `id 82` via `MercadoPago.js V2` `mp.createCardToken` sob HTTPS, restando só `id 81` opcional `-5`). Corrigido `href-interpolation-failed` (`utils/resolve-next.js`, `pages/checkout/[id].js`) e adicionado `allowedDevOrigins` opt-in (`ALLOWED_DEV_ORIGINS`, `0` bloqueios cross-origin no `next-development.log`). Matriz em **`18` Conformes, `3` Parcialmente conformes (`REQ-MP-11`, `REQ-MP-12`, `REC-MP-09`), `0` Não conformes, `0` Impl. sem validação, `1` Não aplicável, `0` Bloqueado = `22`** (`277/277` suítes / `2.748/2.748` testes `jsdom` aprovados). Ver §7.14. |
| **Revalidação MCP ao vivo (Ciclo 7)** | 27/12/2026 | Verificação ao vivo pós-ajuste no Painel Developer MP (`HEAD = 1f30460f`) | Executadas `7` ferramentas MCP somente leitura/avaliação + `mp:preflight` (sem mutação externa nem edição de código): app `4930770900643773` confirmado como `Checkout API (integrated API: orders)` (`Homologated: yes`), `quality_checklist` atualizado (`19` reqs + `15` boas práticas, sem `back_urls`), habilitação adicional restrita a *Pagamentos Rápidos* (não usado; débito direto segue `NÃO DETERMINADO`), `2` PIX `HTTP 201` em Sandbox (`21/12` e `26/12 17:49 BRT`, anteriores a `54f358cf`/`1f30460f`; sem boleto/cartão recente), `notifications_history` vazio e `quality_evaluation` em `ORDTST01MAT1VFTSC07S0SCY2RDJW22F` com `score: 36/100` (mín. `73`, reprovado nos itens `107` `-36` e `998` `-28`). **`REQ-MP-02` → Conforme e `REC-MP-08` → Parcialmente conforme** (`14` Conformes, `2` Parcialmente conformes, `0` Não conformes, `4` Impl. sem validação, `1` Não aplicável, `1` Bloqueado = `22`). Ver §7.13. |
| **Execução Ciclo 7 (`Não conformes`)** | 26/12/2026 | Fechamento dos `2` requisitos *Não conformes* do Ciclo 7 ([ADR-0070](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)) | Confronto código × testes e entrega de `REQ-MP-09` (extração/validação fail-closed de `total_amount`/`paid_amount` com tolerância `±R$ 0,01` e parcelamento em cartão, moeda `BRL`, `external_reference`, alerta `financial_mismatch` em `minha-conta.js` e `AdminSales.js`) e `REQ-MP-11` (propagação de `product_category`/`product_description`/`product_image_url` em `createInternalOrder` → `buildOrderItems`, `picture_url` HTTPS `<= 256` chars, frete em `items[]` quando `shipping_cost > 0`, prova de seam real). **`REQ-MP-09` promovido a Conforme e `REQ-MP-11` a Implementado sem validação (`0` Não conformes restantes)**: `13` Conformes, `1` Parcialmente conforme (`REC-MP-09`), `4` Impl. sem validação; `277/277` suítes (`2.735/2.735` testes, `98,38%` Stmts/Lines \| `90,60%` Branch, `0` ruídos, `build` e gates CI locais verdes; DB `15`/`127` e E2E aguardam CI por Docker parado; sandbox real pendente). Ver §7.12. |
| **Execução Ciclo 7 (`Parciais`)** | 26/12/2026 | Fechamento dos `8` requisitos *Parcialmente conformes* do Ciclo 7 ([ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)) | Confronto código × testes e entrega ponta a ponta para `REQ-MP-04` (`--confirm-live-credentials`/`MP_LIVE_MODE_CONFIRMED` no preflight), `REQ-MP-06` (pagador real sem `'Cliente'`/`'Caminhar'` + mod 11 + endereço/UF/CEP boleto), `REQ-MP-08`/`10` (`chargebacks`/`topic_chargebacks_wh`, `MP_INVALID_PAYMENT_ID` → `400`, `status_detail` seletivo em `eventId`, `Retry-After` em `429`), `REC-MP-04` (fingerprint com CEP + parcelas, órfão pós-`503` fail-closed + alerta em `AdminSales`), `REC-MP-05` (bloqueio crédito↔débito mantendo `prepaid_card`, reset parcelas BIN, 3DS `pending_challenge` HTTPS e `_document.js` sem `payment=()` + origens `.mercadopago.com.br`/`.mlstatic.com`), `REC-MP-07` (`statusCode`/`Retry-After` no lookup, filtro unificado `ticket`/`boleto`/`bolbradesco` em `orders.js`/`admin/orders`/`stats.js` e lock atômico `claimOrderForRefund`/`releaseOrderRefundClaim`). **`7/8` promovidos a Conforme** (`12` Conformes, `1` Parcialmente conforme [`REC-MP-09`]); `277/277` suítes (`2.727/2.727` testes, `98,44%` Stmts/Lines | `90,82%` Branch, `0` ruídos, `build` e gates CI locais verdes; DB/E2E aguardam CI por Docker parado). Ver §7.11. |
| **Ciclo 7 (Auditoria Técnica & MCP — somente leitura)** | 25/12/2026, 09:03 BRT | 18/12/2026 09:03 BRT a 25/12/2026 09:03 BRT (últimos 7 dias / 168 h) | `29` commits totais (`4` diretos em MP/Vendas/Checkout + transversais), `36` sessões `ai-memory` (`8.975` obs.), `83/84` runs `success` no CI (única falha: Run `#294` em `dicas.cy.js`, fora do fluxo MP, já corrigida). `mercadopago-mcp-server` com `14` schemas sincronizados (`25/12 07:09`), porém `0` chamadas ao vivo concluídas (bloqueio de permissão do host em `application_list`/`quality_checklist`/`search_documentation`/`notifications_history`). Matriz de `22` requisitos (`12` obrigatórios + `10` recomendações/boas práticas): `5` conformes, `8` parcialmente conformes, `2` não conformes, `3` implementados sem validação, `1` não aplicável e `3` bloqueados. Identificados `8` novos diagnósticos (`MP-DIAG-27` a `MP-DIAG-34`) e `8` ações (`AC-MP-32` a `AC-MP-39`). Validados ao vivo `28/28` suítes Jest (`470/470`), `6/6` gates estáticos e `mp:preflight` (`ready: false`, `3` bloqueadores). Nenhuma implementação realizada. Ver §7. |
| **Fechamento Backlog UI `PR-05` (§4.11 #8)** | 22/12/2026 | Itens não bloqueantes `B1`–`B7` + módulos irmãos Público ↔ Privado | Resolvidos integralmente `B1`–`B7`: utilitários [`utils/keyboardNavigation.js`](../utils/keyboardNavigation.js) e [`utils/customerSessionRefresh.js`](../utils/customerSessionRefresh.js); WAI-ARIA `roving tabindex` + setas/`Home`/`End` no `radiogroup` do checkout e nas `tablist` do `/admin` (`AdminSales.js`, `pages/admin.js`, `RateLimitViewer.js`, `AdminUsers.js`) e público (`pages/entrar.js`, `ContentTabs/index.js`); `autoComplete` WHATWG no endereço do checkout e `#modal-tracking-code`; `aria-describedby`/`aria-invalid` em formulários/modais (`checkout/[id].js`, `AdminSales.js`, `ImageUploadField.js`, `ToggleField.js`); paridade `401`/logout em `pages/minha-conta.js` e `verifyOrderStatus`; `alt=""` decorativo em miniaturas de tabela (`AdminSales.js`, `AdminProducts.js`, `AdminVideos.js`) e `alt` pt-BR em `pages/admin.js`; e hierarquia `<h1>` → `<h2 className={styles.alertTitle}>` no checkout e no erro de permissões do `/admin`. Validado com `276/276` suítes / `2.660/2.660` testes (`98,34%` Stmts/Lines | `90,81%` Branch), `0` ruídos, `lint`, `lint:chars`, `lint:workflows` (`actionlint 1.7.12`), `knip`, `security:check-*` e `npm run build` (`9/9`); DB container e E2E isolado pendentes de Docker local. |
| **Ciclo 6 (Auditoria & Alinhamento MCP)** | 20/12/2026 | Confronto ponta a ponta com Mercado Pago MCP + execução em `d53101e8` | Auditoria dos 4 meios (`PIX`, `Boleto`, `Crédito`, `Débito`), webhooks HMAC, idempotência e duplicidades (`DUP-01`–`DUP-08`) contra `search_documentation`/`quality_checklist`/`application_list`/`notifications_history`/`list_test_orders`/`search_order_logs`. Aplicado enriquecimento antifraude completo (`security.js`, `X-meli-session-id`, `items[]`, `payer.phone`, `complement`, `config.location.state_id`, `additional_info`, `statement_descriptor`, `expiration_time`), boleto `id: 'boleto'` + paridade UI, `in_review`, HTTP `429`/`403`/`409`/`423`, manifesto HMAC único e [ADR-0066](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md). Aprovado em `100%` dos gates locais e da CI em `d53101e8` (`#290`/`#275`/`#284`, `55/55` em 7 dias, `274/274` suítes / `2.637/2.637` testes, `98,25%` L/S); bloqueadores externos de painel/produção e E2E PIX real deferido documentados em §6. |
| **Ciclo 5 (Incidente Pedido #38)** | 20/12/2026 | 20/12/2026 (diagnóstico do Pedido #38) | PIX recusado com `status: failed` + `status_detail: high_risk` ~1 s após criar a Order (antes do QR Code), cancelado com estoque devolvido. Defeito de copy sensível ao meio corrigido em `lib/payment/payment-status-messages.js` (`AC-MP-29`–`31`), com testes nominais e [ADR-0065](adr/0065-method-aware-mercadopago-rejection-messages.md); motivo interno do `high_risk` **NÃO DETERMINADO**. |
| **Ciclo 4 (Auditoria)** | 19/12/2026, 22:26 BRT | 12/12/2026 22:26 BRT a 19/12/2026 22:26 BRT (últimos 7 dias / 168 h) | `18` commits no repositório (`0` diretos em gateway/pedidos + `4` indiretos/transversais em conta do visitante/cache/`check-env`, dependências e guardas CI) + `9` sessões no `ai-memory` (`5` `antigravity-cli`, `4` `open-code`) + `52/52` runs `success` no CI + revisão linha a linha em `HEAD = 63764a63` + `33/33` suítes Jest focadas (`549/549` testes), `6/7` gates estáticos locais e `3` provas empíricas em Node. Identificados **8 diagnósticos abertos** (`MP-DIAG-19` a `MP-DIAG-26`: `1` P0, `3` P1, `3` P2 e `1` P3) e planejadas **8 ações** (`AC-MP-21` a `AC-MP-28`); go-live HTTPS (`live_mode: true`) mantido como pendência operacional histórica. |
| **Execução Ciclo 4** | 19–20/12/2026 | Implementação de `AC-MP-21` a `AC-MP-28` | `MP-DIAG-19` a `MP-DIAG-26` resolvidos: cancelamento administrativo preservado em `applyPaymentStatusTransition`, replay `409 CHECKOUT_IN_PROGRESS`/`503 CHECKOUT_PERSISTENCE_ERROR` no checkout, preflight fail-closed em `debit_card`/`APP_USR-` e checklist `ADR-0062`, lock único `724001336` compartilhado entre agendador/CLI/`/admin` com `parseOptionalMs`/`client.release(err)` e logs `info`/`warn`, invalidação/auditoria em `reconciledTerminalCount` e toast fiel em `AdminSales.js`, hardening defensivo uniforme (webhook/gateway/rotas/refresh no checkout), gates de `instrumentation.js` e `lib/maintenance/` e governança adotada ([ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md)). Evidências e contagens em §4.12; E2E PIX real e go-live HTTPS seguem deferidos. |
| **Ciclo 3 (Auditoria)** | 04/12/2026, 23:54 BRT | 27/11/2026 23:54 BRT a 04/12/2026 23:54 BRT (últimos 7 dias / 168 h) | `36` commits no repositório (`15` diretos + `5` relacionados a CI/E2E/dependências/docs) + `22` sessões no `ai-memory` (`antigravity-cli` e `open-code`) + revisão linha a linha em `HEAD = 455d818b` + `27/27` suítes Jest focadas (`409/409` testes) e `7/7` gates estáticos aprovados ao vivo. Identificados **7 diagnósticos abertos** (`MP-DIAG-12` a `MP-DIAG-18`: `2` P0/Crítica, `1` P1, `1` P1/P2, `2` P2 e `1` P3) e planejadas **7 ações** (`AC-MP-12` a `AC-MP-18`); virada em produção HTTPS (`live_mode: true`) mantida como pendência operacional histórica. |
| **Execução Ciclo 3** | 05/12/2026 | Implementação de `AC-MP-12` a `AC-MP-18` | `MP-DIAG-12` a `MP-DIAG-16` resolvidos; `MP-DIAG-17`/`MP-DIAG-18` parciais (k6, preflight, processo e inclusão de `pages/checkout/[id].js` — `98,57% L / 83,81% B / 100% F` — e `pages/minha-conta.js` — `100% L / 96,29% B / 100% F` — em `collectCoverageFrom` e `coverageThreshold` do `jest.config.js`). Suíte completa `264` suítes/`2.443` testes (`97,47% L / 89,40% B / 96,91% F`), banco real `14` suítes/`116` testes, E2E isolado `39/39` em Chrome for Testing, `test:ci` com thresholds verdes e `0` ruído de console; gates estáticos e canário do bench verdes. Ver §3.12. |
| **Ciclo 1** | 16/11/2026 (homologação complementada até 18/11/2026) | 09/11/2026 10:00 BRT a 16/11/2026 10:00 BRT (+ Sandbox 16–18/11) | 4 ocorrências críticas resolvidas (`OC-01` a `OC-04`: migração Orders API `/v1/orders`, reconciliação ativa, URL de boleto `/sandbox/`, blindagem de webhook contra status forjado) e 3 ações concluídas (`Ação 01` a `Ação 03`: homologação Sandbox Pedidos #20–#31, E2E Cypress `checkout.cy.js`, túnel HTTPS `cloudflared` + webhook real). |
| **Ciclo 2 (Auditoria)** | 23/11/2026, 10:00 BRT | 16/11/2026 10:00 BRT a 23/11/2026 10:00 BRT (últimos 7 dias / 168 h) | 40 commits na janela + revisão integral do código e suítes (15 suítes Jest focadas MP/Vendas = 167/167 passando). Identificados **11 diagnósticos abertos** (`MP-DIAG-01` a `MP-DIAG-11`) e planejadas **11 ações** (`AC-MP-01` a `AC-MP-11`), sendo 1 P0 (Crítica/Alta), 5 P1 (Alta), 3 P2 (Média) e 2 P3 (Média-Baixa/Baixa-Média). |
| **Fechamento Ciclo 2** | 26/11/2026 | Confronto `1d1d9adc`–`ed8de005` + Execução `AC-MP-01`–`AC-MP-11` | Confrontados `MP-DIAG-01`..`MP-DIAG-11` com `1d1d9adc`/`ed8de005`, revisado o plano e executadas integralmente as implementações de código, cobertura Jest, Cypress E2E (`checkout.cy.js`: `6/6 passing` em `8s`), cenário k6 (`load-tests/security/mercadopago-security-test.js`), recalibração do bench, [ADR-0044](adr/0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md) e homologação pós-ADR-0044 do **Pedido #32** (àquela altura ainda pendentes as execuções remotas de Docker/`k6`, concluídas no ciclo seguinte). |
| **ADR-0045 + Fechamento CI** | 26–27/11/2026 | Commit `4751bd49` + homologação Sandbox/CI | Controle comercial de `debit_card` (`MP_ENABLE_DEBIT_CARD`/`NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD`), estorno opt-in via Orders API no `/admin` (`POST /v1/orders/{id}/refund`), expiração segura de pedidos abandonados (`npm run orders:expire` + botão `"Expirar vencidos"`), preflight HTTPS (`npm run mp:preflight`), exibição de meio/bandeira real (`formatGatewayPaymentDetail`), homologação ao vivo do **Pedido #33** com estorno real (`order.refunded`, devolução `+50` un.) e aprovação 100% verde do CI em `4751bd49` (`Test Coverage Gate banco real` Run `#181`, `Lint & Coverage` `#196`, `E2E` `#190` e `Load Tests k6` Run `#55` ID `46011348563`); pendente apenas a virada em produção HTTPS (`live_mode: true`). |

### Painel de Status dos Diagnósticos

#### Diagnósticos do Ciclo 7 — auditoria somente leitura (`25/12/2026`, `HEAD = 724fe093`)

| ID | Resumo do Diagnóstico | Origem / Classificação | Prioridade | Situação Atual |
|---|---|---|---|---|
| `MP-DIAG-27` | `fetchMercadoPagoPaymentDetails`, webhook e reconciliação não extraem nem validam `total_amount`/`paid_amount` nem moeda (`BRL`) contra `order.total_amount`, e `processMercadoPagoWebhookEvent` não cruza `external_reference` ao localizar por `mp_payment_id` | Novo no Ciclo 7 (auditoria linha a linha `HEAD = 724fe093`) — **Confirmado e Resolvido em 26/12/2026** | **P1 (Alta — integridade financeira)** | **Resolvido (26/12/2026 — [ADR-0070](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md))** — extração de `totalAmount`/`paidAmount`/`currencyId`/`externalReference` e validação fail-closed (`±R$ 0,01`, juros de parcelamento em cartão mantendo `total_amount`, moeda `BRL`, vínculo de `external_reference`) em criação síncrona, webhook, reconciliação e expiração, com bloqueio `financial_mismatch` e alerta em `minha-conta.js` e `AdminSales.js` |
| `MP-DIAG-28` | `createInternalOrder` retorna `orders RETURNING *` sem `product_category`/`product_description`, fazendo `buildOrderItems` cair sempre em `category_id: 'others'` e duplicar `product_name` (mascarado por fixture sintético); `items[]` omite `picture_url` e não reflete `shipping_cost > 0`; campos pós-`d53101e8` sem prova em sandbox real; parte pagador/boleto corrigida | Novo no Ciclo 7 (`HEAD = 724fe093`) + execuções em `26/12/2026` — **Confirmado** | **P1 (Alta — contrato Orders API)** | **Parcialmente resolvido em Sandbox (27/12/2026)** — pagador/CPF-CNPJ/CEP/UF ([ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)) e contrato de código ([ADR-0070](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)) implementados; Pedidos #47–#49 (`credit_card`, pós-`1f30460f`) provaram ao vivo `items[]` (`category_id: "terco"`, `description`, `external_code`, `title`, `quantity`, `unit_price`), `device_id` (`id 110`), `statement_descriptor` (`id 107`) e dados antifraude (`config.location.state_id`, `additional_info`, `payer.*`), promovendo `REC-MP-01..03` para **Conforme** e `REQ-MP-11` para **Parcialmente conforme**; seguem pendentes em Sandbox pós-`1f30460f` um pedido com `shipping_cost > 0` + `picture_url` HTTPS e testes de PIX, boleto e débito/pré-pago |
| `MP-DIAG-29` | Tópico `chargebacks` (recomendado no checklist manual) era ignorado em `webhooks/mercadopago.js`; `MP_INVALID_PAYMENT_ID` (`400`) virava `502` retryable; `eventId` descartava atualização de `status_detail`; HTTP `429` sem `Retry-After` | Novo no Ciclo 7 (`HEAD = 724fe093`) — **Confirmado** | **P1 (Alta — webhooks e notificações)** | **Resolvido (26/12/2026)** — suporte `chargebacks`/`topic_chargebacks_wh`, `400` em ID inválido, `eventId` seletivo por `status_detail`, `Retry-After` em `429` ([ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)) |
| `MP-DIAG-30` | `npm run mp:preflight` marcava `[OK]` em `mp_credential_environment` para credenciais `APP_USR-` de sandbox; bloqueadores externos de go-live permanecem abertos | Novo no Ciclo 7 (`HEAD = 724fe093`) — **Confirmado** | **P1 (Alta — separação de ambientes / go-live)** | **Parcialmente resolvido (27/12/2026)** — `mp_credential_environment` ([ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)), `REQ-MP-02` (`Checkout API`), `id 107` (`statement_descriptor`), `id 998` (webhook Orders em Sandbox via túnel HTTPS) e `id 82` (`SDK do frontend` sob HTTPS) confirmados e aprovados (**`homologationApprove: true`**, `95/100`); resta apenas a virada para produção (`live_mode: true`, domínio HTTPS definitivo, webhook produtivo `order` + `topic_chargebacks_wh`, `MP_WEBHOOK_SECRET` produtivo e `mp:preflight --confirm-live-credentials --strict`) |
| `MP-DIAG-31` | Após `503 CHECKOUT_PERSISTENCE_ERROR`, pedido sem `mp_payment_id` expirava localmente sem cancelar no gateway; `requestFingerprint` omitia `deliveryAddress` e `installments` | Novo no Ciclo 7 (`HEAD = 724fe093`) — **Confirmado** | **P1/P2 (Alta-Média — consistência e idempotência)** | **Resolvido (26/12/2026)** — `buildCheckoutFingerprint` inclui endereço+parcelas e `expireAbandonedOrders` falha fechado marcando `needs_manual_reconciliation` em `AdminSales` ([ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)) |
| `MP-DIAG-32` | Divergência crédito↔débito em `typeMismatch` de BIN; fallback estático `[1x..3x]` sem reset ao mudar BIN; falta fluxo 3DS (`pending_challenge`) + `frame-src` e meta `Permissions-Policy` com `payment=()` | Novo no Ciclo 7 (`HEAD = 724fe093`) — **Confirmado** | **P2 (Média — cartão, 3DS e políticas browser)** | **Resolvido (26/12/2026)** — bloqueio `credit_card`↔`debit_card` mantendo `prepaid_card`, reset de parcelas ao trocar/limpar BIN, bloco/link 3DS HTTPS e CSP/`Permissions-Policy` ([ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)) |
| `MP-DIAG-33` | `fetchMercadoPagoPaymentDetails` descartava `statusCode`/`retryAfterSeconds`; filtro `'ticket'`/`PAYMENT_METHOD_VALUES` omitia `'boleto'`/`'bolbradesco'`; estorno sem trava atômica transacional; lacunas de testes | Novo/Evolução no Ciclo 7 (`HEAD = 724fe093`) — **Confirmado** | **P2 (Média — observabilidade, filtros e testes)** | **Parcialmente resolvido (26/12/2026)** — lookup com `statusCode`/`Retry-After`, filtro unificado de boleto (`orders.js`/`admin/orders.js`/`stats.js`) e `claimOrderForRefund`/`releaseOrderRefundClaim` concluídos ([ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)); **E2E PIX real sem `cy.intercept` permanece deferido** (`REC-MP-09`) |
| `MP-DIAG-34` | Processo dos agentes e MCP: permissão do `mercadopago-mcp-server` não habilitada para leitura em `25/12/2026`; fixture sintético mascarou `items[]`; assimetria `chargebacks` entre preflight e webhook; premissa desatualizada sobre `quality_evaluation` (aceita `ORDTST...` de teste dos últimos `7` dias) | Recorrente/Evolução no Ciclo 7 (governança MCP e testes) — **Confirmado** | **P3 (Baixa — processo e governança)** | **Resolvido (27/12/2026)** — rotina MCP somente leitura/avaliação executada integralmente ao vivo (incluindo `quality_evaluation` nos Pedidos #47, #48 e #49 atingindo `95/100` e `homologationApprove: true`), sem acionar `get_credentials` nem escrita externa |

#### Diagnósticos do Ciclo 4 — auditoria somente leitura (`19/12/2026`) e execução (`19–20/12/2026`, [ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md))

| ID | Resumo do Diagnóstico | Origem / Classificação | Prioridade | Situação Atual |
|---|---|---|---|---|
| `MP-DIAG-19` | Reabertura silenciosa de pedido já cancelado pelo admin (`admin_cancelled_without_api_refund`) ou sobrescrita de motivo em `applyPaymentStatusTransition` (`orders.js:596-623`) ao receber webhook/sync `approved` repetido | Novo no Ciclo 4 (origem histórica `ed8de005`/`4751bd49` — ADR-0044/0045) — **Confirmado** | **P0 (Crítica — integridade pedido/estoque)** | **Resolvido (20/12/2026)** — `applyPaymentStatusTransition` preserva cancelamento administrativo (`late_approval_ignored`), sem reabrir nem re-reservar estoque |
| `MP-DIAG-20` | Replay durável de `X-Idempotency-Key` em `pages/api/checkout.js` pode devolver `HTTP 201` com pedido incompleto (`mp_payment_id = null`, sem QR Code/boleto) e cacheá-lo por `300 s` em corrida/multi-instância; erro em `attachOrderPaymentInfo` pós-MP cai no mesmo rollback | Novo no Ciclo 4 (origem histórica recente `e1eeb08f`, 05/12 — ADR-0053) — **Confirmado** | **P1 (Alta — checkout/concorrência)** | **Resolvido (20/12/2026)** — replay em processamento devolve `409 CHECKOUT_IN_PROGRESS` (`Retry-After: 2`) sem cache; falha pós-MP devolve `503 CHECKOUT_PERSISTENCE_ERROR` sem cancelar pedido local |
| `MP-DIAG-21` | `npm run mp:preflight` retorna `ready: true` (`exit 0`) mesmo com divergência de `debit_card` marcada `[FAIL]`, aprova credenciais sem prefixo `APP_USR-` e mantém checklist obsoleto de cron externo pós-ADR-0062 | Novo no Ciclo 4 (regressão em `230bb2ad`, 05/12 — AC-MP-17; comprovado empiricamente) — **Confirmado** | **P1 (Alta — prontidão de produção)** | **Resolvido (20/12/2026)** — divergência `debit_card` e prefixos fora de `APP_USR-` bloqueiam `ready`/`exit 1`; checklist 5 cita `instrumentation.js`/`ADR-0062` |
| `MP-DIAG-22` | `order-expiration-scheduler.js`: `Number("") === 0` faz `.env.example` rodar a cada `1 min` com delay `0 ms` (em vez de `5 min` / `15 s`), falha em `pg_advisory_unlock` devolve conexão travada ao pool (`client.release()` sem `true`), `/admin` e CLI não compartilham advisory lock nem `runExpireAbandonedOrders`, e reconciliações caem em `logger.debug` | Novo no Ciclo 4 (origem histórica recente `5625b88d`, 12/12 06:47 BRT — ADR-0062; comprovado empiricamente) — **Confirmado** | **P1 (Alta — expiração automática/pool PG)** | **Resolvido (20/12/2026)** — `parseOptionalMs` (`300000`/`15000`), `client.release(err)` no unlock, lock único `724001336` em `runExpireAbandonedOrders` (agendador, CLI e `/admin`) e logs `logger.info`/`warn` |
| `MP-DIAG-23` | `reconciledTerminalCount > 0` na expiração não invalida cache `products:*` (`expire-orders.js:49`, `admin/orders.js:189`) nem audita (`admin/orders.js:193`); botão `"Expirar vencidos"` em `AdminSales.js:469-480` ignora `reconciledTerminalCount`, `keptPendingCount` e `errorCount` (exibindo toast verde de sucesso mesmo com falhas no gateway!) | Novo no Ciclo 4 (origem `230bb2ad`/`5625b88d`) — **Confirmado** | **P2 (Média — consistência estoque/UX admin)** | **Resolvido (20/12/2026)** — invalidação `products:*` e auditoria com `reconciledTerminalCount`/`errorCount`; toast em `AdminSales.js` distingue erro, lock ocupado, parciais e contadores reais |
| `MP-DIAG-24` | Hardening defensivo: `body.action`/`body.type` não assinados no `eventId` do webhook (`webhooks/mercadopago.js:78,166`), ausência de trava `MP_SANDBOX_ORDER_IN_PRODUCTION` em `cancelMercadoPagoOrder` e validação de ID em `fetchMercadoPagoPaymentDetails`, `Number()` em `customer/orders.js:36` (aceita `'1e2'`/`'0x10'`), `stock: ''`/`shipping_cost: ''` → `0` em `PUT` de `internal-products.js` e falta de renovação transparente em `401` pós-1h no `/checkout/[id]` | Novo no Ciclo 4 (origem histórica `6424780`/`230bb2ad`/`e1eeb08f`) — **Confirmado** | **P2 (Média — segurança/validação/resiliência)** | **Resolvido (20/12/2026)** — `eventId` assinado canônico, `MP_ORDER_ID_PATTERN`/`MP_SANDBOX_ORDER_IN_PRODUCTION`, `parsePositiveInt`, `PUT` rejeita `''` com `400` e `/checkout/[id]` tenta um único refresh transparente em `401` |
| `MP-DIAG-25` | Lacunas de testes/gates: `instrumentation.js` fora de `collectCoverageFrom`, `lib/maintenance/` sem `coverageThreshold` dedicado (`order-expiration-scheduler.js` `91,82% L / 84,31% B`), ausência de testes unitários/DB para os defeitos `MP-DIAG-19`..`MP-DIAG-23` e manutenção do deferimento de E2E PIX real sem `cy.intercept` | Novo/Evolução no Ciclo 4 (inclui item histórico deferido de `MP-DIAG-17`) — **Confirmado** | **P2 (Média — testes e cobertura)** | **Resolvido (20/12/2026; E2E PIX real segue deferido com justificativa)** — `instrumentation.js` + `lib/maintenance/` gateados e suítes nominais para os cenários dos diagnósticos |
| `MP-DIAG-26` | Processo/governança: asserções agregadas em testes ocultando regressão pontual (`check-mp-production-readiness.test.js:116`), desatualização cruzada pós-ADR-0062 (`mp:preflight`/`admin/orders.js`), hiato de 14 dias sem ciclo em `melhoria_mercadopago.md`, `3` commits docs finais fora do snapshot local de `21:07 BRT` e pendência histórica de go-live `live_mode: true` | Recorrente/Evolução no Ciclo 4 (evolução de `MP-DIAG-18`) — **Confirmado** | **P3 (Baixa-Média — processo e governança)** | **Resolvido (20/12/2026)** — governança adotada (asserções nominais, testes de `.env.example`, varredura pós-ADR e cadência); go-live HTTPS permanece pendência operacional |

#### Diagnósticos do Ciclo 3 — estado após execução (`04/12/2026`, implementado em `05/12/2026`)

| ID | Resumo do Diagnóstico | Origem / Classificação | Prioridade | Situação Atual |
|---|---|---|---|---|
| `MP-DIAG-12` | Dessincronização entre `data.id` assinado (`req.query`) e processado (`req.body`) no webhook + `eventId` baseado em `body.id` não assinado + falta de guarda de tipo/cache | Novo no Ciclo 3 (origem histórica `6424780`/`ed8de005`) | **P0 (Crítica)** | **Resolvido (05/12/2026)** |
| `MP-DIAG-13` | Sobrescrita silenciosa de `shipping_type` para `'free'` em qualquer `PUT` parcial de `internal-products.js` (ex.: toggle `Rascunho ↔ Publicado`), causada por `.default('free')` mantido em `.partial()` do Zod | Novo no Ciclo 3 (origem histórica `6424780`; confirmado empiricamente em `zod@4.6.7`) | **P0 (Crítica — impacto financeiro direto)** | **Resolvido (05/12/2026)** |
| `MP-DIAG-14` | Falhas em `expireAbandonedOrders` (`orders.js`): cancelamento prematuro de `in_process`/`authorized`, downgrade de `refunded`/`charged_back`/`rejected`, *starvation* por `LIMIT` antes do vencimento, `eventType: 'order'` fixo e exit code `0` em falha parcial no CLI | Novo no Ciclo 3 (origem histórica recente `4751bd49`, 26/11 — ADR-0045) | **P1 (Alta)** | **Resolvido (05/12/2026)** |
| `MP-DIAG-15` | Assimetria de validação de entrada pós-`ADR-0047` (`077d71d7` omitiu `pages/api/admin/orders.js`; `parseInt` em `checkout.js`/`admin/orders.js`) e exposição de mensagem técnica de erro `401` do gateway ao cliente público | Novo no Ciclo 3 (assimetria introduzida/mantida em `077d71d7`, 29/11) | **P1/P2 (Alta-Média)** | **Resolvido (05/12/2026)** |
| `MP-DIAG-16` | Mensagem incorreta de `needs_manual_refund` em `AdminSales.js` (ignora `admin_cancelled_without_api_refund`), ausência de alerta/log em `refunded`/`charged_back` sobre pedido `preparing`, `card_last_digits` fixo `'0000'` no mock local e `X-Idempotency-Key` ausente em `Access-Control-Allow-Headers` | Novo no Ciclo 3 | **P2 (Média)** | **Resolvido (05/12/2026)** |
| `MP-DIAG-17` | Lacunas de testes/validação: falta E2E real (sem `cy.intercept`) concluindo checkout PIX até `/minha-conta` e `/admin`, `pages/checkout/[id].js` e `pages/minha-conta.js` fora de `collectCoverageFrom`, asserts frouxos em `internal-products.test.js`, k6 sem threshold de 429 e `mp:preflight` sem checar `JWT_SECRET`/`ALLOWED_ORIGINS`/`DATABASE_URL` | Novo/Evolução no Ciclo 3 | **P2 (Média)** | **Parcialmente resolvido (05/12/2026; E2E PIX real deferido)** |
| `MP-DIAG-18` | Padrões residuais de processo dos agentes na janela (`077d71d7` sem varredura em `admin/orders.js`, mocks ocultando bug de schema em `internal-products.test.js`, 4 quebras temporárias de CI pré-verificação e snapshot local defasado nos 4 commits finais de 04/12) | Recorrente na janela (`28/11–04/12`) | **P3 (Baixa-Média)** | **Parcialmente resolvido (05/12/2026; sobrescrita única do cron externo confirmada em 16–19/12; novas ocorrências de processo acompanhadas em MP-DIAG-26)** |

#### Diagnósticos Encerrados — Ciclo 2 (`23–27/11/2026`, preservados para rastreabilidade)

| ID | Resumo do Diagnóstico | Origem / Classificação | Prioridade | Situação Atual |
|---|---|---|---|---|
| `MP-DIAG-01` | `POST /api/webhooks/mercadopago` sem rate limit e sem janela de validade temporal (`ts`) na assinatura HMAC | Novo no Ciclo 2 (origem histórica `6424780`) | **P0 (Crítica/Alta)** | **Resolvido (26/11/2026)** |
| `MP-DIAG-02` | Ausência de filtro server-side de `modality` em `PUT`/`DELETE`/`reorder` de `internal-products.js` e `products.js` | Novo no Ciclo 2 (origem histórica `6424780`) | **P1 (Alta)** | **Resolvido (26/11/2026)** |
| `MP-DIAG-03` | Fallback direto de tokenização HTTP em `checkout/[id].js` sem trava estrita a `localhost`, `cardNumber` aceito no schema e estado de cartão não limpo | Novo no Ciclo 2 (origem histórica `819bcb1`) | **P1 (Alta)** | **Resolvido (26/11/2026)** |
| `MP-DIAG-04` | Webhook descarta metadados autoritativos da API (`fetchMercadoPagoPaymentDetails`) e grava campos vindos de `req.body` | Novo no Ciclo 2 (origem histórica `f46ebf4`) | **P1 (Alta)** | **Resolvido (26/11/2026)** |
| `MP-DIAG-05` | Evento de webhook em condição de corrida (`!current`) é gravado como processado e retorna HTTP 200, impedindo reenvio pelo MP | Novo no Ciclo 2 (origem histórica `6424780`) | **P1 (Alta)** | **Resolvido (26/11/2026)** |
| `MP-DIAG-06` | Lacunas na máquina de estados/estoque/idempotência (`refunded`/`charged_back`, aprovação sobre pedido cancelado, reabertura admin, cache `products:*`, duplo clique no checkout) | Novo no Ciclo 2 (origem histórica `6424780`/`819bcb1`) | **P1 (Alta)** | **Resolvido (26/11/2026)** |
| `MP-DIAG-07` | Lacunas de validação/mapeamento (`in_mediation`/`partially_refunded`, módulo 11 CPF/CNPJ, coerção de `quantity`/`installments`, `check-env.js` sem diagnóstico MP) | Novo no Ciclo 2 (origem histórica `819bcb1`/`6424780`) | **P2 (Média)** | **Resolvido (26/11/2026)** |
| `MP-DIAG-08` | Ausência de rate limit/limite de busca em `GET /api/admin/orders`, invalidação incondicional de cache no webhook, falta de cooldown na reconciliação e orçamento de performance | Novo no Ciclo 2 | **P2 (Média)** | **Resolvido (26/11/2026)** |
| `MP-DIAG-09` | Cobertura baixa em `AdminSales.js`, branches descobertos, falta de threshold em `lib/payment/` e `pages/api/webhooks/`, E2E parcial e sem k6 | Novo no Ciclo 2 (parcial em `0ab2716e`/`1d1d9adc`) | **P2 (Média)** | **Resolvido e validado ponta a ponta (26–27/11/2026 — Jest, Cypress `6/6`, `orders.db.test.js` em PostgreSQL real via CI Run `#181` e `Load Tests k6` com `mercadopago-security-test.js` no CI Run `#55` ID `46011348563`)** |
| `MP-DIAG-10` | Dívida de arquitetura/UX (`AdminOrders`/`InternalProducts` fora de `createAdminHandler`, rótulos crus em `AdminSales.js`, modal/CSV incompletos, 33 COUNTs em `stats.js`, array `payments[0]`) | Novo no Ciclo 2 | **P3 (Média-Baixa)** | **Resolvido (26/11/2026)** |
| `MP-DIAG-11` | Lacunas no processo dos agentes (revisões parciais sem checar rotas/irmãos, Cypress sem execução local, imprecisão residual no Ciclo 1, falta de timestamp/SHA em `logs/`) | Recorrente na janela (parcial em `ff57a203`) | **P3 (Baixa-Média)** | **Resolvido (24–26/11/2026)** |

---

# Ciclo 7 — 25/12/2026 (Auditoria Técnica Completa e Validação da Integração do Mercado Pago)

> Natureza deste ciclo: **exclusivamente auditoria, análise, diagnóstico e planejamento** (somente leitura). Nenhuma alteração de código, configuração, teste, credencial, banco de dados ou painel externo do Mercado Pago foi executada.

## 7.1. Resumo Executivo (§12.1)

- **Data e horário da execução:** `25/12/2026, 09:03:20 (America/Sao_Paulo / BRT)` (`2026-12-25T09:03:20-03:00`).
- **Período efetivamente analisado (últimos 7 dias móveis / 168 h):** `18/12/2026 09:03:20 BRT` até `25/12/2026 09:03:20 BRT`.
- **`HEAD` analisado:** `724fe09310427bbedd8f639dbdbda4c533adb0cc` (`724fe093`, `2026-12-25 07:31:21 -0300`, `ATT - Melhorias LOG - 5.24-5.30`), árvore limpa antes desta atualização documental.
- **Documentos centrais consultados (somente leitura):** [`AGENTS.md`](../AGENTS.md), [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md), [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md), [`docs/adr/0038`](adr/0038-mercadopago-webhook-status-confirmado-na-api.md), [`0040`](adr/0040-integracao-mercadopago-orders-api.md), [`0064`](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md), [`0066`](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md) e histórico integral dos Ciclos 1 a 6 neste arquivo.
- **Estado da conexão com `mercadopago-mcp-server`:** servidor configurado (`https://mcp.mercadopago.com/mcp`, Streamable HTTP + OAuth) com **`14` schemas de ferramentas** e `instructions.md` sincronizados em `2026-12-25 07:09 -03:00`, porém **execução ao vivo bloqueada por permissão do host** (`permission check failed: user denied permission`) nas `4` ferramentas somente leitura invocadas (`application_list`, `quality_checklist`, `search_documentation`, `notifications_history`). **`0` ferramentas MCP retornaram dados ao vivo nesta sessão.**
- **Situação geral da integração (sem declaração de conformidade geral):** o Caminhar possui base técnica sólida para **Checkout Transparente via Orders API (`POST /v1/orders`)** com boa higiene de segurança (JWT isolado, rate limits centralizados, HMAC-SHA256 v2, `X-Idempotency-Key` durável, advisory lock `724001336`, `SELECT ... FOR UPDATE`, `security.js`, cancelamento ativo na expiração e cobertura `95,5%`–`100%` Stmts/Lines nos módulos MP). Entretanto, **não é possível declarar conformidade geral com o Mercado Pago** devido a: (1) bloqueio da reconsulta ao vivo do MCP em `25/12/2026`; (2) `2` requisitos obrigatórios **Não conformes** (`MP-DIAG-27`, `MP-DIAG-28`); (3) lacunas em webhooks/preflight/consistência (`MP-DIAG-29` a `MP-DIAG-33`); e (4) bloqueadores externos de go-live (`Checkout Pro` → `Checkout API`, habilitação prévia da conta no Mercado Pago, webhook HTTPS e credenciais produtivas).

### Atividade Efetiva dos Últimos 7 Dias (`18/12 09:03` a `25/12 09:03 BRT`)

- **Repositório Git (`29` commits totais, `353e95b2` a `724fe093`):**
  - **`4` commits diretos em Mercado Pago / Vendas / Checkout / UI MP:**
    1. `d53101e8` (`20/12 22:34`): `ATT - MCP e Melhorias Mercado Pago` — consolidou Ciclos 4 (`ADR-0064`), 5 (`ADR-0065`) e 6 (`ADR-0066`).
    2. `1c34ac5d` (`20/12 22:50`): `ATT - MCP e Melhorias Mercado Pago e Logs` — consolidou evidências pós-commit (§6.3).
    3. `aa5fa96c` (`22/12 06:58`): `ATT - Achados não bloqueantes do Front-End-Checklist` — fechou `PR-05` (`B1`–`B7`) em `pages/checkout/[id].js`, `pages/minha-conta.js`, `components/Admin/AdminSales.js`, `utils/keyboardNavigation.js` e `utils/customerSessionRefresh.js`.
    4. `724fe093` (`25/12 07:31`): `ATT - Melhorias LOG - 5.24-5.30` — adicionou `tests/integration/domain/maintenance.db.test.js` (advisory lock `724001336` em PostgreSQL real), endureceu `pages/api/admin/internal-products.js` e `components/Admin/AdminSales.js` e ampliou `checkout.test.js`, `AdminSales.test.js`, `cypress/e2e/checkout.cy.js` e `cypress/e2e/customer_products_real.cy.js`.
  - **Commits transversais relevantes:** `eaef63c2` (`19/12`, Google Sign-In `H1/H4/H6`, `ADR-0063`, `minha-conta.js`, `check-env.js`), `fd766e6c`/`606be80e`/`69fc17fa`/`0adf3a85` (`23/12`, Design System, correção `dicas.cy.js` Run `#294`, `PR-05`), `2d394a6b` (`24/12`, guarda hexes CSS-in-JS) e `5ee369d3` (`24/12`, `cypress-heading-parity.test.js`).
- **Atividades dos agentes (`ai-memory`, últimos 7 dias):** `36` sessões (`8.975` observações, `53` páginas atualizadas) entre `antigravity-cli` e `open-code`. Sessões relacionadas a MP/Vendas: `16d9ea99`, `a54a854a`, `b32d0f6b`, `7f253ea4` e `818e4b42`.
- **GitHub Actions ([`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json), capturado em `2026-12-25T10:56:20.241Z`):** `84` runs na janela — **`83/84` `success`**:
  - `Lint & Test Coverage Gate`: `26/26` `success` (mais recente `HEAD 724fe093`: Run `#311`, ID `51771043426`).
  - `Test Coverage Gate (banco real)`: `26/26` `success` (mais recente `HEAD 724fe093`: Run `#296`, ID `51771043560` — cobre `orders.db.test.js`, `maintenance.db.test.js`, `customers.db.test.js`).
  - `E2E Isolated (Cypress)`: `25/26` `success` (única falha: Run `#294` em `fd766e6c`, `23/12`, seletor `h4` → `h3` em `dicas.cy.js`, fora do fluxo MP e já corrigida em `606be80e`; mais recente `HEAD 724fe093`: Run `#305`, ID `51771043457` `success`).
  - `Load Tests (k6)`: `6/6` `success`.
- **Logs locais (`logs/`, `25/12/2026 07:51–07:56 BRT`, `sha=724fe093`):** [`tests-output.log`](../logs/tests-output.log) (`277/277` suítes, `2.707/2.707` testes, `6/6` snapshots, `0` skipped, `exit=0`), [`coverage-output.log`](../logs/coverage-output.log) (`98,44%` Stmts/Lines | `91,26%` Branch | `97,64%` Funcs, `exit=0`) e [`eslint.log`](../logs/eslint.log) (`exit=0`, `0` erros/avisos).

### Principais Descobertas e Riscos

1. **Divergência entre schemas reais e premissas antigas (`25/12/2026 07:09`):** (a) `search_documentation` e `notifications_history` (não `search-documentation` nem `notifications_history_diagnostics`); (b) `quality_evaluation` aceita `order_id` de teste (`ORDTST...`) dos últimos `7` dias sem exigir produção; (c) `get_credentials.json` confirma que credenciais de teste da Orders API usam prefixo `APP_USR-`, revelando falso-positivo no `mp:preflight`.
2. **Riscos financeiros/integridade prioritários:** ausência de conferência de `total_amount`/`paid_amount`/`currency_id` (`BRL`) e de `external_reference` no caminho principal do webhook (`MP-DIAG-27`); `items[]` sempre degradando categoria para `'others'` e sem `picture_url`/frete, além de campos pós-`d53101e8` sem homologação em sandbox real (`MP-DIAG-28`); tópico `chargebacks` ignorado e erros no webhook (`MP-DIAG-29`); e pedido pós-`503` com `mp_payment_id = NULL` (`MP-DIAG-31`).

---

## 7.2. Verificação de Conexão e Inventário Completo do `mercadopago-mcp-server` (§3.1–§3.5, §12.2)

- **Endpoint e transporte:** `https://mcp.mercadopago.com/mcp` (Streamable HTTP com OAuth; configurado em `/home/gus/.gemini/config/mcp_config.json`, conforme registro histórico em `ai-memory` de `20/12/2026`).
- **Diretório de schemas inspecionados:** `/home/gus/.gemini/antigravity/mcp/mercadopago-mcp-server/` (`14` arquivos `.json` + `instructions.md`, atualizados em `2026-12-25 07:09 -03:00`).
- **Resultado da conexão nesta auditoria:** as `4` chamadas somente leitura efetuadas (`application_list`, `quality_checklist`, `search_documentation` com `language: "pt", siteId: "MLB"` e `notifications_history`) falharam na checagem de permissão do host (`permission check failed: user denied permission`). Em respeito à regra de não contornar negação de permissão, `list_test_orders` e `search_order_logs` não foram invocadas (também exigiriam `application_id` validado ao vivo). **Nenhuma resposta do MCP foi simulada ou reutilizada como se fosse ao vivo.**

### Inventário Real das 14 Ferramentas MCP (`25/12/2026 07:09`)

| Ferramenta (nome exato) | Finalidade | Parâmetros (tipos, enums e limites) | Obrigatoriedade | Permissões / Escopo | Natureza | Aplicabilidade ao Caminhar e Status em `25/12/2026` |
|---|---|---|---|---|---|---|
| `application_list` | Listar aplicações disponíveis para o usuário autenticado | `atz` (`string`, injetado automaticamente) | Nenhum obrigatório | OAuth do usuário | Somente leitura | Aplicável para obter `application_id` — **Invocada; bloqueada por permissão do host** |
| `quality_checklist` | Obter campos e boas práticas avaliados pelo Mercado Pago | `application_id` (`string`, opcional), `atz` (`string`, auto) | Nenhum obrigatório | OAuth / app padrão ou escolhida | Somente leitura | Prioritária (critérios oficiais) — **Invocada; bloqueada por permissão do host** |
| `search_documentation` | Pesquisar documentação oficial no Developers Site | `term` (`string`, `1..4096`, `\S`), `language` (`en`/`es`/`pt`), `siteId` (`MLA`/`MLB`/`MLC`/`MLM`/`MLU`/`MPE`/`MCO`), `limit` (`number`, `1..100`, default `30`), `atz` (`string`, auto) | `term`, `language`, `siteId` obrigatórios | Autenticação MCP | Somente leitura | Prioritária (Orders API `pt`/`MLB`) — **Invocada; bloqueada por permissão do host** |
| `notifications_history` | Diagnosticar entregas e falhas de webhooks | `application_id` (`string`, opcional), `atz` (`string`, auto) | Nenhum obrigatório | OAuth / app padrão ou escolhida | Somente leitura | Prioritária (auditoria webhook) — **Invocada; bloqueada por permissão do host** |
| `list_test_orders` | Listar Orders de sandbox e resumos de pagamentos | `application_id` (`string`, `^[1-9]\d{0,18}$`), `begin_date`/`end_date` (ISO c/ TZ, janela máx. `30` dias, default `7` dias), `page` (`integer`, `1..500`), `payment_method_type` (`^[A-Za-z0-9_-]{1,50}$`), `status` (`created`/`processing`/`action_required`/`processed`/`refunded`/`canceled`/`failed`/`expired`), `atz` (auto) | `application_id` obrigatório | OAuth (app desenvolvedora, não vendedora de teste) | Somente leitura (sandbox) | Aplicável (Orders API) — **Não invocada** (negativa do host + sem `application_id` ao vivo) |
| `search_order_logs` | Consultar metadados de requisições Orders API (sem corpos/headers) | `application_id` (`^[1-9]\d{0,18}$`), `environment` (`test`/`production`), `date_from`/`date_to` (ISO c/ TZ, default `24h`), `entity_id` (`^ORD[A-Z0-9]{1,29}$`), `limit` (`1..25`, default `20`), `page` (`1..100`), `request_method` (`POST`/`PUT`/`PATCH`/`DELETE`), `request_uri` (`^\/v1\/orders...`), `response_status` (`100..599`), `status_category` (`success`/`error`), `atz` (auto) | `application_id`, `environment` obrigatórios | OAuth (`production` exige escopo `write`) | Somente leitura | Aplicável somente com `environment: "test"` — **Não invocada** (negativa do host + sem `application_id` ao vivo) |
| `quality_evaluation` | Avaliar qualidade de uma integração com base em pagamento/Order de teste recente (`7` dias) | `application_id`, `order_id` (`ORDTST...`), `payment_id` (`number`), `lang` (`en`/`es`/`pt`), `product` (`checkout`/`in_person_payments`/`qr_orders`), `platform` (`platform`/`not_platform`), `site_id`, flag booleana de modalidade Checkout API, `form_values`, `notes`, `variables`, `atz` (auto) | Nenhum no schema (requer `order_id` em Orders API) | OAuth / app de teste | Leitura / avaliação | **Não executada** (vedada nesta rotina por §3.4; schema atual aceita `ORDTST...` de teste!) |
| `get_credentials` | Retornar credenciais e chaves privadas da aplicação | `application_id` (`string`, opcional), `atz` (auto) | Nenhum obrigatório | OAuth | Leitura sensível | **Estritamente vedada** (§3.4 e `AGENTS.md` §6) — **Não executada** |
| `create_application` | Criar nova aplicação no Mercado Pago | `name` (`<=50`), `payment_solution` (`online_payments`/`in_person_payments`), `product` (`checkout_pro`/`checkout_api`/`checkout_bricks`/`subscription`/`point`/`qr_code`/`smart_app`), `platform`, `other_platform_name`, `api_type` (`orders`/`payments`), `description` (`<=150`), `website_url`, `redirect_url`, `site_id`, `atz` | `name`, `payment_solution`, `product` obrigatórios | OAuth | Escrita externa | **Vedada** (§3.4 e `AGENTS.md` §6) — **Não executada** |
| `save_webhook` | Gravar/sobrescrever URLs HTTPS e tópicos de webhook | `application_id`, `callback` (`<=400`), `callback_sandbox` (`<=400`), `topics` (default `["payment"]`; enums: `mp-connect`, `topic_card_id_wh`, `topic_chargebacks_wh`, `topic_claims_integration_wh`, `delivery`, `stop_delivery_op_wh`, `topic_merchant_order_wh`, `order`, `payment`, `topic_wallet_integration`, `subscription_*`, `point_integration_wh`, `shipping`, `wallet_connect`), `atz` | Nenhum obrigatório no schema | OAuth | Escrita externa | **Vedada** (§3.4 e `AGENTS.md` §6) — **Não executada** |
| `create_test_user` | Criar usuário de teste (comprador/vendedor/integrador) | `site_id`, `description`, `profile` (`seller`/`buyer`/`integrator`), `amount` (default `1000`), `atz` | `site_id`, `description`, `profile` obrigatórios | OAuth | Escrita externa | **Vedada** (§3.4 e `AGENTS.md` §6) — **Não executada** |
| `add_money_test_user` | Creditar saldo em conta de teste | `test_user_id` (`number > 0`), `amount` (`number > 0`), `atz` | `test_user_id`, `amount` obrigatórios | OAuth | Escrita externa | **Vedada** (§3.4 e `AGENTS.md` §6) — **Não executada** |
| `simulate_test_order_status` | Simular mudança de status em Order sandbox (`ORDTST...`) | `application_id` (`^[1-9]\d{0,18}$`), `order_id` (`^ORDTST[A-Z0-9]{26}$`), `status` (`approved`/`canceled`/`refunded`), `atz` | Todos os `3` obrigatórios | OAuth | Escrita / dispara webhooks | **Vedada** (§3.4 e `AGENTS.md` §6) — **Não executada** |
| `form_homologation` | Coletar e salvar formulário guiado de homologação | `product_id` (`21`/`24`/`26`/`28`/`33`/`36`/`45`), `action` (`get_form`/`submit`), `application_id`, `form_values`, flag booleana de modalidade Checkout API, `lang`, `notes`, `platform`, `product`, `site_id`, `atz` | `product_id` obrigatório | OAuth | Leitura/Escrita externa | **Vedada** (`AGENTS.md` §6) — **Não executada** |

### Ferramentas Mencionadas no Roteiro × Nomes Reais no MCP (§3.2 / §3.5)

- `search-documentation` → nome real: **`search_documentation`**.
- `notifications_history_diagnostics` → nome real: **`notifications_history`**.
- O servidor também expõe `application_list` e `form_homologation` além das `12` citadas no roteiro.
- **Restrição operacional (§3.5):** como não houve conexão ao vivo em `25/12/2026`, nenhuma conclusão abaixo afirma validação ao vivo pelo MCP nesta data. O confronto diferencia rigorosamente: **Fonte A** (schemas MCP locais de `25/12/2026 07:09`), **Fonte B** (base histórica obtida no Ciclo 6 via MCP em `20/12/2026`, `ADR-0066` e observações `a54a854a`) e **Fonte C** (código, logs, CI e testes ao vivo de `25/12/2026`).

---

## 7.3. Checklist Oficial do Mercado Pago e Histórico de Critérios (§3.3, §10.1, §12.3)

> **Aviso de rastreabilidade (§10.1):** a reconsulta ao vivo do `quality_checklist` foi bloqueada em `25/12/2026`. O delta de requisitos entre `20/12/2026` e `25/12/2026` é **NÃO DETERMINADO** (pendente de reexecução quando a permissão MCP for concedida). Os critérios abaixo preservam a separação obrigatória entre Requisitos Obrigatórios, Recomendações Opcionais e Boas Práticas com sua fonte explícita.

### A. Requisitos Obrigatórios (`12`)

1. **`REQ-MP-01` — Produto e API alinhados (`checkout_api` + `orders`):** uso consistente do endpoint e contrato da Orders API (`POST /v1/orders`) em vez de misturar contratos de escrita (`Fonte A: create_application.json` + `Fonte B: search_documentation 20/12`).
2. **`REQ-MP-02` — Tipo da aplicação e habilitação da conta no Painel MP:** aplicação registrada como `Checkout API` (`orders`), e conta devidamente habilitada para operar/testar o fluxo (`Fonte B: application_list 20/12` + `Access notice` em `search_documentation 20/12`).
3. **`REQ-MP-03` — Proteção de credenciais no backend:** `MP_ACCESS_TOKEN` e `MP_WEBHOOK_SECRET` restritos ao servidor, sem exposição ao navegador ou logs (`Fonte B: search_documentation 20/12` + `Fonte A: get_credentials.json`).
4. **`REQ-MP-04` — Separação entre ambientes (`test` × `production`):** distinção verificável entre sandbox e produção; na Orders API ambos usam prefixo `APP_USR-`, logo prefixo isolado não prova ambiente (`Fonte A: get_credentials.json, list_test_orders.json, search_order_logs.json` + `Fonte B: ADR-0040`).
5. **`REQ-MP-05` — Tokenização segura de cartão no frontend:** inicialização correta do SDK v2 com `Public Key`, envio apenas do token seguro (sem PAN bruto em produção) e fallback HTTP bloqueado em prod (`Fonte B: quality_checklist/search_documentation 20/12`).
6. **`REQ-MP-06` — Dados obrigatórios do pagador e documento:** envio de `payer.email`, `payer.first_name`, `payer.last_name`, `payer.identification` (CPF/CNPJ) e `payer.address` completo no boleto (`Fonte B: quality_checklist/search_documentation 20/12`).
7. **`REQ-MP-07` — Chave de idempotência (`X-Idempotency-Key`):** proteção contra cobrança/estorno/cancelamento duplicados nas mutações (`POST /v1/orders`, `/cancel`, `/refund`) e no checkout (`Fonte B: search_documentation 20/12` + `ADR-0053`).
8. **`REQ-MP-08` — Assinatura HMAC-SHA256 v2 e anti-replay em webhooks:** manifesto v2 omitindo segmentos vazios, `data.id` alfanumérico em minúsculas, `ts` validado, `timingSafeEqual` e rejeição de divergência query × body (`Fonte B: search_documentation 20/12` + `ADR-0066`).
9. **`REQ-MP-09` — Confirmação autoritativa de status, valor, moeda e referência:** consultar a API oficial (`GET /v1/orders/{id}` ou `/v1/payments/{id}`) e validar integridade financeira (valor/moeda/referência externa) antes de liquidar pedido (`Fonte B: search_documentation 20/12` + `ADR-0038`).
10. **`REQ-MP-10` — Tópicos e estados oficiais da Orders API:** tratamento de `created`, `processing`, `in_review`, `action_required`, `processed`, `refunded`, `canceled`, `failed`, `expired`, `charged_back` e tópicos subscritos (`order`, `payment`, `topic_chargebacks_wh`) (`Fonte A: list_test_orders.json, save_webhook.json` + `Fonte B: search_documentation 20/12`).
11. **`REQ-MP-11` — Contrato estrito de `POST /v1/orders` e `items[]`:** sem propriedades rejeitadas (ex.: `notification_url`), valores string `"0.00"`, `items[]` consistentes (`external_code`, `title`, `description`, `category_id`, `quantity`, `unit_price`, `picture_url`) (`Fonte B: industry-data / search_documentation 20/12` + `ADR-0040`).
12. **`REQ-MP-12` — Webhook HTTPS configurado no painel e monitorado:** URL HTTPS pública (`/api/webhooks/mercadopago`), tópicos corretos, segredo sincronizado e verificação em `notifications_history` (`Fonte A: save_webhook.json` + `Fonte B: notifications_history 20/12`).

### B. Recomendações Opcionais (`8`) e Boas Práticas (`2`)

1. **`REC-MP-01` (Recomendação) — Device Fingerprint (`security.js` + `X-meli-session-id`):** SDK v2 sem `trackingDisabled: true`, script `v2/security.js` (`view="checkout"`) e header `X-meli-session-id` enviado ao gateway (`Fonte B: quality_checklist/search_documentation 20/12`).
2. **`REC-MP-02` (Recomendação) — `statement_descriptor` nos cartões:** `statement_descriptor_/_soft_descriptor` reduzindo chargebacks (`Fonte B: quality_checklist 20/12`).
3. **`REC-MP-03` (Recomendação) — Dados antifraude complementares:** `payer.phone`, `payer.address.complement`, `config.location.state_id` (`BR-<UF>`) e `additional_info` (`payer.authentication_type`, `payer.registration_date`) (`Fonte B: industry-data / search_documentation 20/12`).
4. **`REC-MP-04` (Recomendação) — Expiração explícita e cancelamento ativo:** `expiration_time` (`PT24H` PIX, `P5D` boleto) e cancelamento ativo no gateway antes da devolução de estoque (`Fonte B: search_documentation 20/12` + `ADR-0052/0062`).
5. **`REC-MP-05` (Recomendação) — 3DS (`pending_challenge` / `3ds_challenge_expired`) e políticas de browser:** tratamento do desafio bancário e compatibilidade CSP/`Permissions-Policy` (`Fonte B: search_documentation 20/12`).
6. **`REC-MP-06` (Boa prática) — Tratamento de erros HTTP e retentativa transitória:** `402`, `403`, `409` idempotente, `423`, `429` (`Retry-After`) e retry único de `failed`/`processing_error` apenas em PIX/boleto (`Fonte B: search_documentation 20/12` + `ADR-0054/0066`).
7. **`REC-MP-07` (Recomendação) — Observabilidade, filtros operacionais e estorno seguro:** rastreabilidade de `mp_payment_id`, `mp_transaction_id`, `status_detail`, filtros consistentes e estorno atômico no `/admin` (`Fonte C` + `ARQUITETURA_SITE_PRIVADO.md §4.8`).
8. **`REC-MP-08` (Recomendação) — `quality_evaluation`, `list_test_orders` e `search_order_logs`:** medição contínua com `ORDTST...` recente (`7` dias) e auditoria de logs `test` (`Fonte A: quality_evaluation.json, list_test_orders.json, search_order_logs.json`).
9. **`REC-MP-09` (Boa prática) — Cobertura de testes automatizados:** testes unitários, integração, banco real, E2E real sem `cy.intercept` e segurança k6 (`Fonte C` + `AGENTS.md §7`).
10. **`REC-MP-10` (Recomendação) — `back_urls`:** redirecionamento pós-pagamento aplicável a fluxos de redirect (Checkout Pro) (`Fonte B: quality_checklist 20/12`).

---

## 7.4. Matriz de Conformidade e Rastreabilidade do Caminhar (§4.1–§4.3, §12.4)

| ID | Requisito / Descrição | Origem | Obrigatoriedade | Componente / Arquivos | Evidência e Implementação | Teste Relacionado | Status (§4.2) | Pendência / Prioridade |
|---|---|---|---|---|---|---|---|---|
| `REQ-MP-01` | Modalidade Checkout Transparente via Orders API (`POST /v1/orders`) | Fonte A (`create_application.json`) + Fonte B (`20/12`) | Obrigatório | `lib/payment/mercadopago.js`, `pages/api/checkout.js` | `POST /v1/orders`, `type: 'online'`, `processing_mode: 'automatic'`; consulta legada `/v1/payments/{id}` apenas para IDs numéricos | `mercadopago.test.js`, `checkout.test.js` (`PASS` em `25/12`) | **Conforme** | — |
| `REQ-MP-02` | Tipo da aplicação `Checkout API` e habilitação de conta no Painel MP | Fonte A + Fonte B (`application_list`, `quality_checklist`, `search_documentation` `27/12/2026`) | Obrigatório | Painel Developer MP (externo) | `application_list` (`27/12/2026`) confirmou app `4930770900643773` como `Checkout API (integrated API: orders)`, `Homologated (payments scope): yes`, `Eligible for test user automation: yes`; `search_documentation` (`pt`/`MLB`) confirmou ausência de bloqueio de habilitação prévia para Checkout Transparente padrão (exigência restrita a *Pagamentos Rápidos*, não utilizado) | `application_list`, `quality_checklist`, `search_documentation` ao vivo (`27/12/2026`) | **Conforme** | — (reclassificação confirmada; habilitação adicional só se adotar Pagamentos Rápidos; débito direto segue `NÃO DETERMINADO`) |
| `REQ-MP-03` | Credenciais (`MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`) exclusivas de backend | Fonte A + Fonte B | Obrigatório | `.env.example`, `lib/payment/mercadopago.js`, `scripts/check-hardcoded-credentials.js` | Só `NEXT_PUBLIC_MP_PUBLIC_KEY` e `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` expostas ao cliente; `0` credenciais hardcoded | `security:check-credentials` (`119` arquivos, `exit 0`), `check-mp-production-readiness.test.js` | **Conforme** | — |
| `REQ-MP-04` | Separação estrita entre ambientes sandbox e produção | Fonte A (`get_credentials.json`) + Fonte B | Obrigatório | `scripts/maintenance/check-mp-production-readiness.js`, `scripts/check-env.js`, `.env.example`, `lib/payment/mercadopago.js` | `MP_SANDBOX_ORDER_IN_PRODUCTION` protege `mp_*`, e `mp:preflight` exige `--confirm-live-credentials` ou `MP_LIVE_MODE_CONFIRMED=true` (`status: 'warn'` caso omitido e bloqueio no `--strict`) | `check-mp-production-readiness.test.js` (`8/8`), `check-env.test.js` (`13/13`), `mp:preflight` | **Conforme** | Confirmar conta `live_mode: true` apenas no go-live operacional (`--confirm-live-credentials`) |
| `REQ-MP-05` | Tokenização segura de cartão (SDK v2, sem PAN bruto em prod) | Fonte B (`20/12`) + `quality_evaluation` (`27/12`) | Obrigatório | `pages/checkout/[id].js`, `pages/api/checkout.js` | `checkoutPostSchema` rejeita `cardNumber` bruto com MP ativo/prod; fallback `/v1/card_tokens` restrito a `http://localhost`/`127.0.0.1` fora de prod; **`id 82` (`SDK do frontend`, peso `7`) aprovado (`value: true`) ao vivo no Pedido #49 via túnel HTTPS + `ALLOWED_DEV_ORIGINS` (`mp.createCardToken` sem exigir Secure Fields)** | `tests/unit/pages/checkout.test.js`, `tests/integration/api/checkout.test.js`, `checkout.cy.js`, `quality_evaluation` (`27/12/2026`) | **Conforme** | — |
| `REQ-MP-06` | Dados obrigatórios do pagador (`email`, nome, CPF/CNPJ, endereço boleto) | Fonte B (`20/12`) | Obrigatório | `lib/payment/mercadopago.js`, `pages/api/checkout.js`, `lib/payment/payment-status-messages.js` | `VALID_BR_STATES` (`27` UFs) e CEP de `8` dígitos no checkout; mod 11 em `buildPayerIdentification`; sem fallback sintético `'Cliente'`/`'Caminhar'` (`cardHolderName` + `logger.warn` sem sobrenome); `ticket` exige endereço completo (`400 MP_INVALID_PAYER_DATA`) | `mercadopago.test.js`, `payment-status-messages.test.js`, `checkout.test.js` | **Conforme** | — (validação de `items[]` e sandbox seguem em `REQ-MP-11` / `REC-MP-01..03`) |
| `REQ-MP-07` | Idempotência (`X-Idempotency-Key` no gateway e `orders.idempotency_key`) | Fonte B + `ADR-0053` | Obrigatório | `pages/api/checkout.js`, `lib/domain/orders.js`, `lib/payment/mercadopago.js`, migration `025` | `caminhar-order-${id}`, `caminhar-refund-${id}`, `caminhar-cancel-${id}`, índice único `ux_orders_customer_idempotency_key`, replay `409 CHECKOUT_IN_PROGRESS` e fingerprint completo | `checkout.test.js`, `mercadopago.test.js`, `orders.db.test.js` | **Conforme** | — |
| `REQ-MP-08` | Assinatura HMAC-SHA256 v2 e anti-replay nos webhooks | Fonte B + `ADR-0066` | Obrigatório | `lib/payment/mercadopago.js`, `pages/api/webhooks/mercadopago.js`, `scripts/maintenance/verify-mp-webhook.js` | Manifesto único, `data.id` minúsculo, `ts` ±900 s, `timingSafeEqual`, hex `64` chars, binding query × body, `Retry-After: 60` no `429`, `400` em `MP_INVALID_PAYMENT_ID`/`isValidMercadoPagoOrderId` e sufixo `status_detail` seletivo (`DETAIL_KEY_STATUSES`) no `eventId` | `tests/integration/api/webhooks/mercadopago.test.js`, `verify-mp-webhook.test.js` | **Conforme** | — |
| `REQ-MP-09` | Confirmação autoritativa de status, valor, moeda (`BRL`) e `external_reference` | Fonte B + `ADR-0038` + `ADR-0070` | Obrigatório | `lib/payment/mercadopago.js`, `pages/api/webhooks/mercadopago.js`, `lib/payment/reconcile-orders.js`, `lib/domain/orders.js`, `lib/payment/payment-status-messages.js`, `components/Admin/AdminSales.js` | Extrai `totalAmount`/`paidAmount`/`currencyId`/`externalReference` no lookup e webhook e bloqueia fail-closed (`financial_mismatch` ±R$ 0,01, parcelamento cartão, `BRL`, `external_reference`) em criação síncrona, webhook, reconciliação e expiração, com feedback em `minha-conta.js` e alerta no modal de `AdminSales.js` | Suítes unitárias/integração (`orders.test.js`, `mercadopago.test.js`, `reconcile-orders.test.js`, `webhooks/mercadopago.test.js`, `payment-status-messages.test.js`, `AdminSales.test.js`) + `orders.db.test.js` (`15` testes; DB aguarda CI por Docker local parado) | **Conforme** | Fechado em `26/12/2026` ([ADR-0070](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)); executar `test-db-coverage.yml` no CI |
| `REQ-MP-10` | Tratamento dos tópicos e estados oficiais da Orders API | Fonte A (`list_test_orders.json`, `save_webhook.json`) + Fonte B | Obrigatório | `lib/payment/mercadopago.js`, `pages/api/webhooks/mercadopago.js`, `lib/domain/orders.js`, `scripts/maintenance/check-mp-production-readiness.js` | Mapeia estados oficiais incluindo `action_required`+`pending_challenge`→`in_process`, extrai URL 3DS HTTPS e processa `chargebacks`/`topic_chargebacks_wh` (`fetchMercadoPagoChargebackDetails` + consulta complementar + fallback `mpTransactionId`) | `mercadopago.test.js`, `webhooks/mercadopago.test.js`, `orders.test.js` | **Conforme** | — |
| `REQ-MP-11` | Contrato estrito de `POST /v1/orders` e `items[]` | Fonte B (`industry-data` `20/12`) + `ADR-0040` + `ADR-0070` | Obrigatório | `lib/domain/orders.js`, `lib/payment/mercadopago.js` | `createInternalOrder` propaga `product_category`/`product_description`/`product_image_url`; `buildOrderItems` envia `category_id`, `picture_url` HTTPS (`<= 256` chars) e item adicional de frete (`shipping_cost > 0`), mantendo soma igual a `total_amount` sem campos não documentados na raiz; **Pedidos #47–#49 pós-`1f30460f` (`credit_card`, `HTTP 201`) comprovaram `items[]` (`category_id: "terco"`, `description`, `external_code`, `title`, `quantity`, `unit_price`) e aprovaram `id 66/68/69/70/71` em `quality_evaluation`** | `mercadopago.test.js`, seam real em `orders.test.js`, `orders.db.test.js` (CI) + Pedidos #47–#49 (`list_test_orders`/`quality_evaluation` `27/12/2026`) | **Parcialmente conforme** | Falta validar em Sandbox pós-`1f30460f` 1 pedido com `shipping_cost > 0` + `picture_url` HTTPS e os meios PIX, boleto e débito/pré-pago (`MP-DIAG-28` / `AC-MP-33`, **P1**) |
| `REQ-MP-12` | Webhook HTTPS produtivo cadastrado e entregas auditadas em `notifications_history` | Fonte A (`save_webhook.json`) + Fonte B (`20/12`) + `quality_evaluation` (`27/12`) | Obrigatório | Painel MP + servidor HTTPS + `scripts/maintenance/check-mp-production-readiness.js` | Webhook HTTPS de Orders em Sandbox (túnel Cloudflare) entregou `order.processed` no **Pedido #48** e aprovou **`id 998` Notificações (`value: true`, `+6` pts) em `quality_evaluation`** (payload emitido com `application_id` do vendedor de teste `516565028360615`, correlacionado automaticamente ao app developer `4930770900643773`); pendente domínio HTTPS produtivo e `mp:preflight --strict` | Webhook `order.processed` (#48) + `quality_evaluation` (`27/12/2026`) + `mp:preflight` | **Parcialmente conforme** | No go-live produtivo: cadastrar URL HTTPS definitiva (`order` + `topic_chargebacks_wh`), sincronizar `MP_WEBHOOK_SECRET` produtivo e aprovar `mp:preflight --confirm-live-credentials --strict` (**P1**) |
| `REC-MP-01` | Device Fingerprint (`security.js` `v2/security.js` + `X-meli-session-id`) | Fonte B (`20/12`) + `quality_evaluation` (`27/12`) | Recomendado | `pages/checkout/[id].js`, `pages/api/checkout.js`, `lib/payment/mercadopago.js`, `next.config.js` | SDK v2 sem `trackingDisabled: true`, `v2/security.js` + `X-Meli-Session-Id` → `X-meli-session-id`; **Pedidos #47–#49 pós-`1f30460f` aprovaram `id 110` (`Device ID`, `+7`) e `id 82` (`SDK do frontend`, `+7`, sob HTTPS) como `complete` em `quality_evaluation`** | Unitários + `checkout.cy.js` + `quality_evaluation` nos Pedidos #47–#49 (`27/12/2026`) | **Conforme** | — |
| `REC-MP-02` | `statement_descriptor` sanitizado nos cartões | Fonte B (`quality_checklist` `20/12` + `27/12`) | Recomendado | `lib/payment/mercadopago.js`, `.env.example` | `MP_STATEMENT_DESCRIPTOR` (`OCAMINHAR`, máx. `13` ASCII) enviado e ecoado com sucesso nos **Pedidos #47–#49 (`credit_card`, pós-`1f30460f`)**, aprovando **`id 107` (`value: true`, `+7`) em `quality_evaluation`** | `mercadopago.test.js` + Pedidos #47–#49 + `quality_evaluation` (`27/12/2026`) | **Conforme** | — |
| `REC-MP-03` | Dados antifraude complementares (`phone`, `complement`, `state_id`, `additional_info`) | Fonte B (`20/12`) + `quality_evaluation` (`27/12`) | Recomendado | `lib/payment/mercadopago.js` | `config.location.state_id: "BR-SP"`, `additional_info.payer.authentication_type: "WEB"`, `additional_info.payer.registration_date`, `payer.phone` e `payer.address.*` aceitos com `HTTP 201` nos **Pedidos #47–#49 pós-`1f30460f`**, aprovando `50/50` em `Aprovação dos pagamentos` e todos os obrigatórios de `Transacional` | `mercadopago.test.js` + Pedidos #47–#49 + `quality_evaluation` (`27/12/2026`) | **Conforme** | — |
| `REC-MP-04` | Expiração explícita (`PT24H`/`P5D`) e cancelamento ativo antes de devolver estoque | Fonte B + `ADR-0052/0062/0069` | Recomendado | `pages/api/checkout.js`, `lib/domain/orders.js`, `components/Admin/AdminSales.js`, `lib/maintenance/` | Lock `724001336` unificado; `buildCheckoutFingerprint` inclui endereço+parcelas; `expireAbandonedOrders` falha fechado em órfãos pós-`503` (`mp_payment_id = null` + gateway ativo), marca `needs_manual_reconciliation` e alerta no modal `AdminSales` | `checkout.test.js`, `orders.test.js`, `orders.db.test.js` (CI pendente), `AdminSales.test.js` | **Conforme** | — |
| `REC-MP-05` | Fluxo 3DS (`pending_challenge`) e políticas de browser (`frame-src`, `Permissions-Policy`) | Fonte B (`20/12`) | Recomendado | `lib/payment/payment-status-messages.js`, `lib/payment/reconcile-orders.js`, `pages/checkout/[id].js`, `pages/minha-conta.js`, `pages/_document.js` | Bloqueio `credit_card`↔`debit_card` mantendo `prepaid_card`; reset de parcelas ao trocar/limpar BIN; card/link 3DS HTTPS (`sanitizeExternalHttpsUrl`) em `/checkout/[id]` e `/minha-conta`; CSP `.mercadopago.com.br`/`.mlstatic.com` e remoção de `payment=()` em `_document.js` | `document-csp.test.js`, `checkout.test.js` (UI/API), `minha-conta.test.js`, `reconcile-orders.test.js` | **Conforme** | — |
| `REC-MP-06` | Erros HTTP (`402`, `403`, `409` idempotente, `423`, `429` + `Retry-After`) e retry `processing_error` | Fonte B + `ADR-0054/0066` | Boa prática | `lib/payment/mercadopago.js`, `pages/api/checkout.js`, `lib/payment/payment-status-messages.js` | `parseMercadoPagoError`, `refundMercadoPagoOrder` e `cancelMercadoPagoOrder` tratam códigos e `Retry-After`; retry único restrito a PIX/boleto | `mercadopago.test.js`, `checkout.test.js` | **Conforme** | — |
| `REC-MP-07` | Observabilidade, filtros e estorno atômico no `/admin` | Fonte C + `ARQUITETURA_SITE_PRIVADO.md §4.8` | Recomendado | `lib/payment/mercadopago.js`, `pages/api/admin/orders.js`, `pages/api/admin/stats.js`, `lib/domain/orders.js` | Lookup preserva `statusCode`/`Retry-After`; filtro unificado `'ticket'`/`'boleto'`/`'bolbradesco'` em `getAdminOrders`/`stats.js` + `PAYMENT_METHOD_VALUES`; lock lógico atômico `claimOrderForRefund` (`TTL 120s`, `409`) / `releaseOrderRefundClaim` | `orders.test.js`, `orders.db.test.js` (CI), `admin/orders.test.js`, `stats.test.js`, `admin-stats.db.test.js` (CI), `mercadopago.test.js` | **Conforme** | — |
| `REC-MP-08` | Avaliação via `quality_evaluation` (`ORDTST...`) e logs `search_order_logs`/`list_test_orders` | Fonte A (`quality_evaluation.json`, `list_test_orders.json`, `search_order_logs.json`) | Recomendado | `mercadopago-mcp-server` (externo) | Executada ao vivo em `27/12/2026` nos Pedidos #47 (`82/100`), #48 (`88/100`) e #49 (`ORDTST01MAWSZKCRSN8XAW90TBWCTJN3`, `27/12 22:34:36` UTC): **`score: 95/100` (`minScore: 73`, `homologationApprove: true`)**, `12/12` itens obrigatórios completos (`73/73` pts); único item pontuado restante é `id 81` (`SDK do backend`, peso `5`, opcional/`warning`, uso intencional de `fetch` direto) | `quality_evaluation`, `list_test_orders`, `search_order_logs` ao vivo (`27/12/2026`) | **Conforme** | — (item opcional `id 81` não bloqueia homologação) |
| `REC-MP-09` | Cobertura automatizada (unitários, integração, DB real, E2E real e k6) | Fonte C + `AGENTS.md §7` | Boa prática | `tests/`, `cypress/e2e/`, `load-tests/security/mercadopago-security-test.js`, `jest.config*.js` | Suíte `jsdom` **`277/277` (`2.748/2.748` testes, `98,39%` L/S)** cobre `ADR-0069`/`0070` e o hardening `/checkout/[id]` + `ALLOWED_DEV_ORIGINS`; porém falta E2E PIX real sem `cy.intercept` (deferido) e `*.db.test.js`/E2E dependem de CI por Docker parado | `test:coverage:log` (`0` ruído) + `lint`/`knip`/`build` (`27/12`) | **Parcialmente conforme** | Planejar E2E PIX real em sandbox + validar `*.db.test.js` e `E2E` no CI (**P2**) |
| `REC-MP-10` | `back_urls` (retorno pós-redirect) | Fonte B (`quality_checklist` `20/12` + `27/12`) | Recomendado | — | Fluxo é Checkout Transparente no próprio domínio (`/checkout/[id]`), sem redirect para página do Mercado Pago; `quality_checklist` de `27/12/2026` já removeu `back_urls` após a reclassificação para `Checkout API` | `quality_checklist` ao vivo (`27/12/2026`) | **Não aplicável** | Exclusivo de Checkout Pro |

### Contagem Exata da Matriz (`22` Requisitos — Atualizada após Homologação MCP `27/12/2026`)

| Classificação | Obrigatórios | Recomendações / Boas Práticas | Total |
|---|---|---|---|
| **Conforme** | 10 (`REQ-MP-01` a `10`) | 8 (`REC-MP-01` a `08`) | **18** |
| **Parcialmente conforme** | 2 (`REQ-MP-11`, `REQ-MP-12`) | 1 (`REC-MP-09`) | **3** |
| **Não conforme** | 0 | 0 | **0** |
| **Implementado sem validação** | 0 | 0 | **0** |
| **Não implementado** | 0 | 0 | **0** |
| **Não identificado** | 0 | 0 | **0** |
| **Não aplicável** | 0 | 1 (`REC-MP-10`) | **1** |
| **Bloqueado** | 0 | 0 | **0** |
| **TOTAL** | **12** | **10** (`8` recomendações + `2` boas práticas) | **22** |

---

## 7.5. Diagnóstico Estrutural, Fluxos de Pagamento, Webhooks, Segurança e Testes (§5–§9, §12.5)

### Modalidade Efetiva e Isolamento Arquitetural (§5.1)

- **Modalidade efetiva:** **Checkout Transparente via Orders API (`POST /v1/orders`)**, com **SDK JS v2** no cliente (`pages/checkout/[id].js`) e suporte dual de consulta/webhook apenas para leitura de IDs numéricos legados (`GET /v1/payments/{id}`). Não há uso de Checkout Pro, Checkout Bricks nem criação de pagamentos via `/v1/payments`.
- **Separação Modalidade A × Modalidade B preservada:** `pages/api/products.js` isola `modality = 'external'` (links Shopee/Mercado Livre/Amazon, sem pedido nem Mercado Pago); `pages/api/admin/internal-products.js` isola `modality = 'internal'` (venda direta com Mercado Pago). `ProductCard.js` mantém rótulos e ações separados (`"Loja parceira"` × `"Venda direta"`).

### Caminho Completo de uma Operação de Pagamento (`11` etapas, §5.2)

1. **Início pelo usuário:** `components/Features/Products/ProductCard.js` (`/checkout/[id]`).
2. **Recebimento e sessão:** `pages/checkout/[id].js` valida `/api/customer/auth` (redirect `/entrar`), busca `/api/checkout?productId=`, carrega `sdk.mercadopago.com/js/v2` + `security.js` (`view="checkout"`).
3. **Validação client-side:** CEP/UF/endereço, CPF/CNPJ (`isValidCpfCnpjDigits`), mínimo por meio (`MIN_PAYMENT_METHOD_AMOUNTS`), validade/CVV e tokenização via SDK v2.
4. **Processamento backend:** `pages/api/checkout.js` (`POST`, `15 req/min`, `getAuthenticatedCustomer`, Zod estrito, bloqueio `cardNumber` bruto, `MP_ENABLE_DEBIT_CARD`, `X-Idempotency-Key` `300 s` + banco, `X-Meli-Session-Id`).
5. **Reserva e criação:** `lib/domain/orders.js` (`createInternalOrder` com `SELECT ... FOR UPDATE`, índice `ux_orders_customer_idempotency_key`).
6. **Comunicação com Mercado Pago:** `lib/payment/mercadopago.js` (`createMercadoPagoPayment` → `POST /v1/orders` com `X-Idempotency-Key` e `X-meli-session-id`, timeout `15 s`, retry único em `failed`/`processing_error` para PIX/boleto).
7. **Recebimento da resposta:** `normalizeOrderResponse` mapeia `HTTP 402` com `data.id` como `rejected`, normaliza `ticket_url` (`/staging/` → `/sandbox/`).
8. **Persistência e estoque:** `attachOrderPaymentInfo` (recusa imediata devolve estoque uma única vez; erro pós-gateway devolve `503 CHECKOUT_PERSISTENCE_ERROR` sem cancelar local).
9. **Notificações / reconciliação:** `pages/api/webhooks/mercadopago.js` (`120 req/min`, HMAC v2, lookup API, `processMercadoPagoWebhookEvent`), `lib/payment/reconcile-orders.js` (single-flight, cooldown `15 s`), `lib/maintenance/expire-orders.js` + `order-expiration-scheduler.js` (`instrumentation.js`, lock `724001336`).
10. **Confirmação de resultado:** `applyPaymentStatusTransition` (`FOR UPDATE`, proteção contra downgrade de terminais e reabertura de cancelamento admin).
11. **Atualização na UI:** polling `5 s` em `/checkout/[id]`, consulta em `/minha-conta` (`/api/customer/orders`) e gestão em `components/Admin/AdminSales.js` (`/api/admin/orders`).

### Matriz dos 4 Meios de Pagamento (§6)

| Meio | Especificação Orders API | Expiração | Regras/Validações | Lacunas Identificadas |
|---|---|---|---|---|
| **PIX** | `id: 'pix'`, `type: 'bank_transfer'` | `PT24H` (local `24h`) | Mín. `R$ 0,01`; CPF/CNPJ; retry `processing_error` (1×); QR Code + Copia e Cola + polling `5 s` | Sem prova sandbox pós-`d53101e8` (histórico `6` recusas `high_risk` em `20/12`, causa interna **NÃO DETERMINADO**); E2E PIX real deferido |
| **Cartão de crédito** | `id: <bandeira>`, `type: 'credit_card'`, `installments` `1..12` | Local `24h` se pendente | Mín. `R$ 0,50`; SDK v2; `statement_descriptor`; sem retry `processing_error` | Fallback estático `[1x..3x]`, falta reset de parcelas ao mudar BIN, sem desafio 3DS interativo (`MP-DIAG-32`) |
| **Cartão de débito / pré-pago** | `id: <bandeira>` (fallback `'debelo'`), `type: 'debit_card'` ou `'prepaid_card'` (sem `installments`) | Local `24h` se pendente | Mín. `R$ 0,50`; `MP_ENABLE_DEBIT_CARD` / `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD`; `installments: 1` no débito | `typeMismatch` grava `debit_card` local enquanto envia `credit_card` (`MP-DIAG-32`); habilitação comercial externa pendente |
| **Boleto bancário** | `id: 'boleto'` (compatível `bolbradesco`/`ticket`), `type: 'ticket'` | `P5D` (local `120h`) | Mín. `R$ 4,00`; CPF/CNPJ obrigatório; retry `processing_error` (1×); `normalizeMercadoPagoTicketUrl` | `PAYMENT_METHOD_VALUES` omite `'boleto'` e filtro `'ticket'` não agrega `'bolbradesco'` (`MP-DIAG-33`); `buildPayerAddress` sem obrigatoriedade explícita fora do checkout |

### Auditoria de Webhooks, Segurança e Confiabilidade (§7–§8)

- **Pontos fortes confirmados:** rate limit `120 req/min` (`api:webhooks:mercadopago`), `Cache-Control: no-store, private`, validação de tipo/duplicidade em `data.id` (`query` × `body`), manifesto HMAC v2 centralizado (`buildMercadoPagoWebhookManifest`) omitindo segmentos vazios e `data.id` em minúsculas, `timingSafeEqual` com regex hex `64` chars, janela `ts` ±900 s, resposta `503` em `!current` (sem queimar `event_key`), tabela `payment_webhook_events` com `UNIQUE(event_key)` e proteção contra downgrade de `refunded`/`charged_back`.
- **Riscos/lacunas encontrados:** (a) ausência de conferência de `total_amount`/`paid_amount`, moeda `BRL` e `external_reference` no caminho principal (`MP-DIAG-27`); (b) tópico `chargebacks` ignorado silenciosamente (`MP-DIAG-29`); (c) `MP_INVALID_PAYMENT_ID` tratado como `502` retryable; (d) `eventId` descarta variação de `status_detail` sob o mesmo `paymentStatus`; (e) `429` sem header `Retry-After`; (f) `mp:preflight` falso-verde para `APP_USR-` de sandbox (`MP-DIAG-30`).

### Testes Executados Ao Vivo e Não Executados (§9)

| Verificação (somente leitura, `25/12/2026`) | Escopo | Resultado |
|---|---|---|
| Jest focado MP/checkout/webhooks/pedidos/manutenção/contratos | `27` suítes (`mercadopago`, `payment-status-messages`, `reconcile-orders`, `orders`, `order-expiration-scheduler`, `instrumentation`, `checkout`, `minha-conta`, `AdminSales`, `check-mp-production-readiness`, `expire-abandoned-orders`, `verify-mp-webhook`, `check-env`, `customerSessionRefresh`, `format-order-date`, `api/checkout`, `api/webhooks/mercadopago`, `api/customer/orders`, `api/admin/orders`, `api/admin/internal-products`, `api/products`, `rate-limit-keys`, `api-handler-return`, `agent-docs-contract`, `cypress-heading-parity`, `jest-config`, `error-gate-coverage`) | **`27/27` suítes, `447/447` testes aprovados** (`13,337 s`, `exit 0`) |
| `tests/unit/tests-hygiene/css-tokens.test.js` | Tokens CSS, foco duplo, AA, `aria-label`, `roving tabindex`, `actionLink` MP | **`1/1` suíte, `23/23` testes aprovados** (`3,472 s`, `exit 0`) |
| Gates estáticos | `lint`, `lint:chars` (`884`), `security:check-sql` (`284`), `security:check-credentials` (`119`), `knip`, `lint:workflows` (`actionlint 1.7.12`) | **`6/6` aprovados (`exit 0`)** |
| `npm run mp:preflight` | Avaliação somente leitura sem expor segredos (`NODE_ENV=development`) | **`ready: false` (`3` bloqueadores, `3` avisos)**: `ALLOWED_ORIGINS` sem HTTPS, webhook `http://localhost:3000/...` |
| **Não executados localmente** (evitar container/servidor/efeito colateral) | `*.db.test.js` (`orders.db.test.js`, `maintenance.db.test.js`, `customers.db.test.js`), Cypress E2E e `k6` | Último resultado no CI sobre o mesmo `HEAD 724fe093`: `#296` DB `success`, `#305` E2E `success`; `k6` `6/6` `success` na janela |

**Cobertura nos logs locais (`logs/coverage-output.log`, `sha=724fe093`):** global `98,44%` Stmts/Lines | `91,26%` Branch | `97,64%` Funcs. Módulos MP/Vendas: `instrumentation.js` (`100%/100%/100%`), `customer/orders.js` (`100%/100%/100%`), `mercadopago.js` (`99,6%/87,47%/100%`), `payment-status-messages.js` (`100%/93,63%/100%`), `reconcile-orders.js` (`95,52%/84,9%/100%`), `orders.js` (`100%/86,95%/100%`), `expire-orders.js` (`96,87%/84,84%/100%`), `order-expiration-scheduler.js` (`97,36%/88,88%/100%`), `api/checkout.js` (`100%/93,12%/100%`), `api/webhooks/mercadopago.js` (`100%/95,04%/100%`), `api/admin/orders.js` (`100%/95,14%/100%`), `api/admin/internal-products.js` (`100%/90,12%/100%`), `api/products.js` (`100%/96,75%/100%`), `checkout/[id].js` (`98,91%/85,65%/100%`), `minha-conta.js` (`100%/96,96%/100%`), `AdminSales.js` (`99,34%/92,02%/100%`), `customerSessionRefresh.js` e `format-order-date.js` (`100%/100%/100%`).

---

## 7.6. Auditoria da Atuação dos Agentes nos Últimos 7 Dias (§10, §11)

- **Pontos positivos verificados:** aderência rigorosa ao `AGENTS.md` e aos documentos de arquitetura (zero mistura Modalidade A × B, zero hex avulso); fechamento efetivo do backlog `PR-05` com utilitários compartilhados (`utils/keyboardNavigation.js`, `utils/customerSessionRefresh.js`); criação de `maintenance.db.test.js` em PostgreSQL real (`724fe093`); documentação cruzada consistente (`ADR-0064`, `0065`, `0066`); e gates `6/6` verdes.
- **Falhas e pontos de atenção identificados (`MP-DIAG-34`):**
  1. **Permissão MCP não habilitada para leitura recorrente:** em `25/12/2026`, as `4` chamadas somente leitura do `mercadopago-mcp-server` foram negadas pelo host, impedindo revalidar o `quality_checklist` ao vivo.
  2. **Fixture sintético mascarando contrato real (`AGENTS.md §0.3.5`):** `mercadopago.test.js:1368-1369` passou `product_description`/`product_category` manualmente, ocultando que `createInternalOrder` não devolve esses campos.
  3. **Assimetria entre checklist manual e handler de webhook (Ciclo 6):** `check-mp-production-readiness.js:354` passou a recomendar inscrever `chargebacks`, mas `pages/api/webhooks/mercadopago.js` ignora o tópico.
  4. **Premissa desatualizada sobre `quality_evaluation`:** o Ciclo 6 registrou que `quality_evaluation` exigiria `order_id` produtivo, mas o schema real (`quality_evaluation.json`, `25/12/2026 07:09`) aceita `ORDTST...` de teste dos últimos `7` dias.

---

## 7.7. Diagnóstico Detalhado de Problemas (`MP-DIAG-27` a `MP-DIAG-34`, §12.6)

### `MP-DIAG-27` — Ausência de conferência de valor, moeda e `external_reference` na confirmação de pagamento
- **Evidências:** [`lib/payment/mercadopago.js`](../lib/payment/mercadopago.js#L559-L610) (`fetchMercadoPagoPaymentDetails` retorna apenas `paymentStatus`, `rawStatus`, `mpOrderStatus`, `statusDetail`, `externalReference`, `transactionId`), [`pages/api/webhooks/mercadopago.js`](../pages/api/webhooks/mercadopago.js), [`lib/payment/reconcile-orders.js`](../lib/payment/reconcile-orders.js) e [`lib/domain/orders.js`](../lib/domain/orders.js#L777-L805).
- **Requisito MP relacionado:** `REQ-MP-09`.
- **Causa:** foco histórico na confirmação de `status` (`ADR-0038`) sem validar atributos financeiros da Order.
- **Impacto / Risco:** divergência de valor pago, moeda diferente de `BRL` ou associação cruzada de `external_reference` passaria sem bloqueio ou alerta.
- **Situação atual / Prioridade:** **Aberto** — **P1 (Alta — integridade financeira)**.

### `MP-DIAG-28` — Degradação silenciosa de `items[]` pós-`d53101e8` e falta de validação em sandbox real
- **Evidências:** [`lib/domain/orders.js`](../lib/domain/orders.js#L121-L153) (`INSERT INTO orders ... RETURNING *` sem colunas `product_category`/`product_description`), [`lib/payment/mercadopago.js`](../lib/payment/mercadopago.js#L178-L208) (`category_id: rawCategory || 'others'`, sem `picture_url`, sem linha/ajuste de frete frente a `total_amount`), [`tests/unit/lib/payment/mercadopago.test.js`](../tests/unit/lib/payment/mercadopago.test.js#L1368-L1369) (fixture sintético).
- **Requisito MP relacionado:** `REQ-MP-11`, `REQ-MP-06`, `REC-MP-01`, `REC-MP-02`, `REC-MP-03`.
- **Causa:** enriquecimento antifraude feito sem propagar os atributos do registro `product` já travado em `createInternalOrder` e sem retestar contra a API real de sandbox após `d53101e8`.
- **Impacto / Risco:** sinais antifraude degradados (`category_id: 'others'`) e risco de `HTTP 400` por propriedade adicional ou formato inesperado na primeira compra real pós-`d53101e8`.
- **Situação atual / Prioridade:** **Aberto** — **P1 (Alta — contrato Orders API)**.

### `MP-DIAG-29` — Lacunas no webhook (`chargebacks`, `MP_INVALID_PAYMENT_ID`, `eventId`, `429 Retry-After`)
- **Evidências:** [`pages/api/webhooks/mercadopago.js`](../pages/api/webhooks/mercadopago.js#L31-L37) (`429` sem `Retry-After`), [`L100-L111`](../pages/api/webhooks/mercadopago.js#L100-L111) (ignora `chargebacks`/`topic_chargebacks_wh`), [`L148-L155`](../pages/api/webhooks/mercadopago.js#L148-L155) (`MP_INVALID_PAYMENT_ID` vira `502` retryable), [`L170`](../pages/api/webhooks/mercadopago.js#L170) (`eventId` sem `status_detail`); contradição com [`scripts/maintenance/check-mp-production-readiness.js`](../scripts/maintenance/check-mp-production-readiness.js#L354).
- **Requisito MP relacionado:** `REQ-MP-08`, `REQ-MP-10`.
- **Causa:** recomendação de inscrever `chargebacks` adicionada ao checklist sem o branch correspondente no handler.
- **Impacto / Risco:** notificações de contestação descartadas com `200 ignored: true`; loop de retentativas em IDs malformados; perda de atualização de `status_detail` sob o mesmo `paymentStatus`.
- **Situação atual / Prioridade:** **Aberto** — **P1 (Alta — webhooks e notificações)**.

### `MP-DIAG-30` — Falso-verde de `mp_credential_environment` no `mp:preflight` e bloqueadores de go-live
- **Evidências:** [`scripts/maintenance/check-mp-production-readiness.js`](../scripts/maintenance/check-mp-production-readiness.js#L195-L225), `.env.example:106-107`, `ADR-0040`, schema `get_credentials.json` e execução ao vivo de `npm run mp:preflight` em `25/12/2026`.
- **Requisito MP relacionado:** `REQ-MP-04`, `REQ-MP-02`, `REQ-MP-12`.
- **Causa:** na Orders API, credenciais de sandbox e produção compartilham o prefixo `APP_USR-`, mas o check assume que ausência de `TEST-` equivale a credenciais produtivas.
- **Impacto / Risco:** falso positivo operacional no go-live (subir credenciais de teste acreditando serem produtivas).
- **Situação atual / Prioridade:** **Aberto** — **P1 (Alta — separação de ambientes / go-live)**.

### `MP-DIAG-31` — Pedido órfão pós-`503 CHECKOUT_PERSISTENCE_ERROR` e fingerprint incompleto de idempotência
- **Evidências:** [`pages/api/checkout.js`](../pages/api/checkout.js#L303) (`requestFingerprint = ${productId}:${quantity}:${paymentMethod}`), [`L462-L477`](../pages/api/checkout.js#L462-L477) (`503` sem persistir `mp_payment_id`), [`lib/domain/orders.js`](../lib/domain/orders.js#L966-L970) e [`L1051-L1055`](../lib/domain/orders.js#L1051-L1055) (expiração pula reconciliação/cancelamento se `mp_payment_id` é nulo).
- **Requisito MP relacionado:** `REQ-MP-07`, `REC-MP-04`.
- **Causa:** ausência de fallback de busca por `external_reference` na reconciliação/expiração para pedidos com `mp_payment_id = NULL` e omissão de endereço/parcelas no fingerprint.
- **Impacto / Risco:** expiração local devolve estoque de um pedido com cobrança ativa no gateway (overselling); reenvio com endereço/parcelas diferentes sob mesma chave não é barrado como `409`.
- **Situação atual / Prioridade:** **Aberto** — **P1/P2 (Alta-Média — consistência e idempotência)**.

### `MP-DIAG-32` — Divergência de `typeMismatch` de BIN, parcelas estáticas, 3DS e `Permissions-Policy`
- **Evidências:** [`pages/checkout/[id].js`](../pages/checkout/[id].js#L297-L301), [`L505-L572`](../pages/checkout/[id].js#L505-L572), [`L661-L688`](../pages/checkout/[id].js#L661-L688), [`lib/payment/mercadopago.js`](../lib/payment/mercadopago.js#L260-L268) e [`pages/_document.js`](../pages/_document.js#L66) (`frame-src`) / [`L84`](../pages/_document.js#L84) (`payment=()`).
- **Requisito MP relacionado:** `REQ-MP-10`, `REC-MP-05`.
- **Causa:** gravação local do meio clicado em vez do `paymentTypeId` detectado; falta de reset de `installments` ao trocar BIN; e ausência de fluxo interativo de desafio 3DS.
- **Impacto / Risco:** registro inconsistente de débito × crédito/pré-pago em `orders`; tentativa com parcelas inválidas após troca de cartão; compras com desafio 3DS falhando ou expirando.
- **Situação atual / Prioridade:** **Aberto** — **P2 (Média — cartão, 3DS e políticas browser)**.

### `MP-DIAG-33` — Observabilidade, filtros de boleto, atomicidade de estorno e lacunas de testes
- **Evidências:** [`lib/payment/mercadopago.js`](../lib/payment/mercadopago.js#L591-L593), [`pages/api/admin/orders.js`](../pages/api/admin/orders.js#L40) e [`L218-L246`](../pages/api/admin/orders.js#L218-L246), [`lib/domain/orders.js`](../lib/domain/orders.js#L391-L394), e suítes de teste atuais.
- **Requisito MP relacionado:** `REC-MP-06`, `REC-MP-07`, `REC-MP-09`.
- **Causa:** evolução incremental da padronização `bolbradesco` → `boleto` e foco no caminho feliz das APIs.
- **Impacto / Risco:** perda de contexto HTTP `429`/`Retry-After` em lookup de status; pedidos `'boleto'` não filtráveis na API admin e legados `'bolbradesco'` ocultos sob filtro `'ticket'`; janela concorrente de duplo estorno entre pré-check e transação; lacunas de cobertura em E2E real e casos negativos.
- **Situação atual / Prioridade:** **Aberto** — **P2 (Média — observabilidade, filtros e testes)**.

### `MP-DIAG-34` — Governança de execução MCP, fixtures sintéticos e documentação de `quality_evaluation`
- **Evidências:** negativa do host nas `4` chamadas MCP em `25/12/2026`, `mercadopago.test.js:1368-1369`, `check-mp-production-readiness.js:354` e schema `quality_evaluation.json`.
- **Requisito MP relacionado:** `REC-MP-08`, `REQ-MP-02`.
- **Causa:** ausência de fluxo padronizado de pré-aprovação MCP somente leitura e revisão insuficiente do seam real antes de criar fixtures.
- **Impacto / Risco:** auditorias semanais ficam sem delta oficial atualizado do Mercado Pago e testes mockados podem ocultar bugs de contrato.
- **Situação atual / Prioridade:** **Aberto** — **P3 (Baixa — processo e governança)**.

---

## 7.8. Plano de Ação — Melhorias Recomendadas (`AC-MP-32` a `AC-MP-39`, §12.7)

| ID | Objetivo / Problema | Requisito MP | Arquivos Envolvidos | Alteração Proposta (futura, aguardando autorização) | Justificativa / Dependências / Riscos | Critérios de Validação |
|---|---|---|---|---|---|---|
| `AC-MP-32` | Garantir integridade financeira de valor, moeda (`BRL`) e `external_reference` (`MP-DIAG-27`) | `REQ-MP-09` | `lib/payment/mercadopago.js`, `pages/api/webhooks/mercadopago.js`, `lib/payment/reconcile-orders.js`, `lib/domain/orders.js`, testes | Extrair `totalAmount`, `paidAmount`, `currencyId` em `fetchMercadoPagoPaymentDetails`; validar contra `order.total_amount` (tolerância `0,01`) e `'BRL'` + cruzar `external_reference` antes de promover para `paid` | Evita liquidação incorreta por divergência financeira; risco baixo (se divergente, bloquear promoção automática, gravar alerta/log e sinalizar revisão manual) | Testes unitários/integração aprovando valor exato e barrando valor menor, moeda ≠ `BRL` e `external_reference` divergente |
| `AC-MP-33` | Propagar `items[]` reais e homologar payload pós-`d53101e8` em sandbox (`MP-DIAG-28`) | `REQ-MP-11`, `REQ-MP-06`, `REC-MP-01`..`03` | `lib/domain/orders.js`, `lib/payment/mercadopago.js`, `pages/api/checkout.js`, `mercadopago.test.js`, `orders.db.test.js` | Retornar `product_category`, `product_description`, `product_image_url` (sem alterar schema) via `createInternalOrder` para `buildOrderItems`; incluir `picture_url` válida e decidir inclusão/nota sobre `shipping_cost` frente a `total_amount`; validar completude de `payer.address` no boleto; homologar em sandbox real os 4 meios | Elimina degradação silenciosa para `'others'` e valida compatibilidade real com schema estrito da Orders API; depende de ambiente sandbox autorizado | Teste de seam real `createInternalOrder` → `createMercadoPagoPayment` verde + evidência real de criação `HTTP 201` nos 4 meios em sandbox |
| `AC-MP-34` | Endurecer webhook (`chargebacks`, `400`, `eventId`, `429 Retry-After`) (`MP-DIAG-29`) | `REQ-MP-08`, `REQ-MP-10` | `pages/api/webhooks/mercadopago.js`, `scripts/maintenance/check-mp-production-readiness.js`, `webhooks/mercadopago.test.js` | Tratar `topic_chargebacks_wh`/`chargebacks` (ou alinhar preflight se fora de escopo); responder `400` em `MP_INVALID_PAYMENT_ID` (não `502`); incluir `status_detail` normalizado (apenas valor vindo da API oficial) na deduplicação quando houver mudança relevante; incluir `Retry-After` no `429` | Fecha perda de eventos de contestação e evita loop de retentativa; atenção para preservar compatibilidade com chaves já persistidas em `payment_webhook_events` | Testes de integração para `chargebacks`, `MP_INVALID_PAYMENT_ID` → `400`, `429` com `Retry-After` e atualização de `status_detail` |
| `AC-MP-35` | Eliminar falso-verde de `APP_USR-` no `mp:preflight` e fechar bloqueadores externos (`MP-DIAG-30`) | `REQ-MP-04`, `REQ-MP-02`, `REQ-MP-12` | `scripts/maintenance/check-mp-production-readiness.js`, `check-mp-production-readiness.test.js`, Painel MP (externo) | Mudar `mp_credential_environment` para `warn` quando não houver confirmação explícita do ambiente (ex.: `--verify-live-mode` opcional ou checagem de conta/flag dedicada), documentando que `APP_USR-` existe em sandbox e produção; concluir ações externas de painel (reclassificar `Checkout API`, habilitar conta, webhook HTTPS, `SITE_URL`/`ALLOWED_ORIGINS` HTTPS) | Remove falsa sensação de prontidão de produção; depende de decisão do dono sobre política de flag e ações externas no painel MP | Teste nominal em `check-mp-production-readiness.test.js` provando que `APP_USR-` sem confirmação não gera `[OK]` de produção + `mp:preflight --strict` |
| `AC-MP-36` | Mitigar pedido órfão pós-`503` e completar `requestFingerprint` (`MP-DIAG-31`) | `REQ-MP-07`, `REC-MP-04` | `pages/api/checkout.js`, `lib/domain/orders.js`, `lib/payment/mercadopago.js`, testes | Incluir hash canônico de `deliveryAddress` e `installments` em `requestFingerprint`; na expiração de pedidos `mp_payment_id = NULL`, registrar alerta operacional (ou consultar por `external_reference` caso o gateway suporte) antes de devolver estoque automaticamente | Fecha lacuna residual de overselling pós-`503` e colisão de chave de idempotência; depende de verificar endpoint de busca por `external_reference` na Orders API | Testes de replay `409` ao variar endereço/parcelas + teste de expiração segura quando `mp_payment_id` é `NULL` pós-`503` |
| `AC-MP-37` | Alinhar `typeMismatch`, reset de parcelas, 3DS e `Permissions-Policy` (`MP-DIAG-32`) | `REQ-MP-10`, `REC-MP-05` | `pages/checkout/[id].js`, `pages/_document.js`, `pages/api/checkout.js`, `tests/unit/pages/checkout.test.js` | Resetar `installments` para `'1'` ao mudar BIN/bandeira; alinhar `orders.payment_method` com `paymentTypeId` efetivo (ou bloquear envio com `typeMismatch` claro); remover `payment=()` obsoleto ou documentar escopo; planejar fluxo interativo 3DS (`pending_challenge`) e revisão de `frame-src` | Melhora consistência contábil e taxa de aprovação em cartões com 3DS; baixo risco em parcelas/`Permissions-Policy`, médio em 3DS | Testes de reset de parcelas, comportamento em `typeMismatch` e validação de `frame-src`/3DS conforme documentação oficial MP |
| `AC-MP-38` | Melhorar observabilidade, filtro boleto, atomicidade de estorno e testes (`MP-DIAG-33`) | `REC-MP-06`, `REC-MP-07`, `REC-MP-09` | `lib/payment/mercadopago.js`, `pages/api/admin/orders.js`, `lib/domain/orders.js`, `tests/`, `cypress/e2e/` | Preservar `statusCode`/`retryAfterSeconds` em `fetchMercadoPagoPaymentDetails`; incluir `'boleto'` em `PAYMENT_METHOD_VALUES` e agrupar `ticket`/`boleto`/`bolbradesco` no filtro de `getAdminOrders`; aplicar lock/trava transacional antes do estorno externo; ampliar cobertura dos cenários negativos e planejar E2E PIX real em sandbox | Garante visibilidade fiel no `/admin`, previne estorno concorrente e fecha pontos cegos de teste | Testes de filtro `'boleto'`/`'ticket'`, `statusCode`/`retryAfterSeconds` em lookup, concorrência de estorno e suíte `test:ci` + `test:db:container` |
| `AC-MP-39` | Corrigir governança MCP e higiene de testes de contrato (`MP-DIAG-34`) | `REC-MP-08`, `REQ-MP-02` | Processo de auditoria / `AGENTS.md` (só se autorizado) / `tests/unit/lib/payment/` | Autorizar ferramentas somente leitura do `mercadopago-mcp-server` nas próximas auditorias semanais; autorizar execução pontual de `quality_evaluation` sobre `ORDTST...` de teste (`7` dias) em sessão futura; adotar testes de seam real para transformadores de payload | Permite reauditar o delta real do `quality_checklist` e evita regressões mascaradas por mocks | Próximo Ciclo 8 executando ao vivo `application_list`, `quality_checklist`, `search_documentation`, `notifications_history`, `list_test_orders` e `search_order_logs` |

---

## 7.9. Priorização, Sequência de Execução e Critérios de Aceite (§12.8–§12.10)

### Priorização (alinhada às 9 faixas de §12.8)

1. **Segurança e integridade financeira:** `AC-MP-32` (`MP-DIAG-27`).
2. **Requisitos obrigatórios não atendidos:** `AC-MP-33` (`MP-DIAG-28`), `AC-MP-35` (parte externa: `Checkout API`, habilitação de conta, webhook HTTPS).
3. **Falhas na comunicação com a API:** `AC-MP-33` (validação sandbox real pós-`d53101e8`), `AC-MP-38` (`statusCode`/`Retry-After` em lookup).
4. **Processamento incorreto de pagamentos:** `AC-MP-37` (`typeMismatch` e reset de parcelas).
5. **Webhooks e notificações:** `AC-MP-34` (`chargebacks`, `400`, `eventId`, `429 Retry-After`).
6. **Consistência de dados e estados:** `AC-MP-36` (órfão pós-`503` e `requestFingerprint`), `AC-MP-38` (estorno concorrente).
7. **Ausência de testes e validações:** `AC-MP-33` (seam real), `AC-MP-38` (testes negativos e E2E PIX real deferido).
8. **Problemas arquiteturais:** `AC-MP-35` (falso-verde `APP_USR-` no preflight), `AC-MP-37` (3DS/`Permissions-Policy`).
9. **Melhorias de qualidade e organização:** `AC-MP-38` (filtro `'boleto'`/`'ticket'`), `AC-MP-39` (governança MCP e `quality_evaluation` com `ORDTST...`).

### Sequência Lógica Recomendada

1. **Fase 0 — Desbloqueio externo/MCP (pré-requisito de revalidação):** conceder permissão de leitura ao `mercadopago-mcp-server`, reexecutar `quality_checklist` e `search_documentation` para capturar o delta `20/12` → atual, e alinhar a aplicação no Painel MP (`Checkout API`).
2. **Fase 1 — Integridade financeira e contrato (lote de maior impacto):** `AC-MP-32` → `AC-MP-33` (seam real + sandbox) → `AC-MP-34` (webhooks).
3. **Fase 2 — Consistência e prontidão:** `AC-MP-35` (`mp:preflight`) → `AC-MP-36` (pós-`503` + fingerprint).
4. **Fase 3 — Cartão/3DS, observabilidade e testes:** `AC-MP-37` → `AC-MP-38` → `AC-MP-39`.
5. **Fase 4 — Validação e Go-Live:** `npm run test:ci`, `npm run test:db:container`, `npm run test:e2e:isolated`, `npm run mp:preflight -- --strict --webhook-url=https://...`, `quality_evaluation` (em `ORDTST...` e depois em produção real) e atualização de `ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md` / `ADR`.

### Critérios Objetivos de Aceite Globais (§12.10)

- Todos os gates bloqueantes do CI (`lint`, `lint:chars`, `security:check-sql`, `security:check-credentials`, `lint:workflows`, `knip`, `test:ci`, `test:db:container` e `E2E`) verdes sem `skip` oculto.
- Zero `REQ-MP-*` em status `Não conforme`; pendências `Bloqueado` reduzidas apenas a decisões externas explícitas do dono.
- `npm run mp:preflight` sem falso-positivo para `APP_USR-` de sandbox.
- Evidência ao vivo de entrega de webhook e consulta no `mercadopago-mcp-server`.

---

## 7.10. Pendências, Limitações e Verificação das Restrições (§12.11, §14, §15)

### Pendências e Limitações Registradas

- **MCP bloqueado pelo host (`25/12/2026`):** `application_list`, `quality_checklist`, `search_documentation` e `notifications_history` negadas por permissão; `list_test_orders` e `search_order_logs` não invocadas; delta oficial `20/12` → `25/12` **NÃO DETERMINADO**.
- **Ferramentas vedadas nesta rotina:** `quality_evaluation` (não executada por §3.4; schema atual aceita `ORDTST...` de teste), `get_credentials`, `create_application`, `save_webhook`, `create_test_user`, `add_money_test_user`, `simulate_test_order_status` e `form_homologation`.
- **Bloqueadores externos de produção (históricos, mantidos abertos):** reclassificação do app `4930770900643773` (`Checkout Pro` → `Checkout API`), habilitação prévia da conta no Mercado Pago, URL HTTPS pública de webhook, `MP_WEBHOOK_SECRET`, `SITE_URL`/`ALLOWED_ORIGINS` HTTPS, `TRUST_PROXY`, credenciais produtivas da conta vendedora real e validação comercial de `debit_card`.
- **Testes não executados localmente:** `*.db.test.js`, Cypress E2E e `k6` (evidenciados apenas pelo CI sobre `HEAD 724fe093`: `#296`, `#305` e `k6` `6/6`). E2E PIX real sem `cy.intercept` permanece deferido.
- **Investigações adicionais recomendadas:** causa interna do `high_risk` em sandbox (`20/12`, **NÃO DETERMINADO**) e suporte oficial de consulta por `external_reference` na Orders API para reconciliar pedidos pós-`503`.

### Verificação das Restrições (§14 e §15.5)

- Nenhum código-fonte, teste, configuração, dependência ou variável de ambiente foi alterado.
- Nenhum documento além de `docs/melhoria_mercadopago.md` foi criado ou editado (`AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md` intactos).
- Nenhuma credencial, token ou chave privada foi lida ou exibida.
- Nenhuma operação financeira ou mutação externa no Mercado Pago foi executada.

---

## 7.11. Execução e Revisão dos 8 Requisitos Parcialmente Conformes (`26/12/2026`, `ADR-0069`)

- **Escopo estrito executado:** confronto contra o código vigente, elaboração e revisão do Plano de Ação e implementação exclusiva para os `8` requisitos classificados como **Parcialmente conformes** no Ciclo 7 (`REQ-MP-04`, `06`, `08`, `10`; `REC-MP-04`, `05`, `07`, `09`), com zero DDL/migration e preservação integral da Modalidade A. Ficaram intocados os `2` *Não conformes* (`REQ-MP-09`, `REQ-MP-11`), os `3` *Implementados sem validação* (`REC-MP-01`..`03`) e os `3` *Bloqueados* externos (`REQ-MP-02`, `12`, `REC-MP-08`).
- **Decisões e entregas implementadas ([ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)):**
  1. **`REQ-MP-04` (`MP-DIAG-30`):** [`scripts/maintenance/check-mp-production-readiness.js`](../scripts/maintenance/check-mp-production-readiness.js) agora exige `--confirm-live-credentials` ou `MP_LIVE_MODE_CONFIRMED=true|1|yes` (documentada em [`.env.example`](../.env.example), agora com `30` variáveis, e isolada em [`tests/setup-env.js`](../tests/setup-env.js)) para emitir `status: 'ok'` em `mp_credential_environment` — sem confirmação, `APP_USR-` emite `'warn'` e bloqueia `--strict`. Checklist #1 explicita `orders e chargebacks (order e topic_chargebacks_wh)`.
  2. **`REQ-MP-06` (`MP-DIAG-28` parcial):** [`lib/payment/payment-status-messages.js`](../lib/payment/payment-status-messages.js) exporta `VALID_BR_STATES` (`27` UFs) e `sanitizeExternalHttpsUrl`; [`pages/api/checkout.js`](../pages/api/checkout.js) valida CEP `8` dígitos + UF BR; [`lib/payment/mercadopago.js`](../lib/payment/mercadopago.js) aplica módulo 11 em `buildPayerIdentification`, remove o fallback sintético `'Cliente'`/`'Caminhar'` (`buildPayerName` usa tokens reais/`cardHolderName` + `logger.warn` sem sobrenome) e exige endereço completo e identificação para `ticket` (`400 MP_INVALID_PAYER_DATA`).
  3. **`REQ-MP-08`, `REQ-MP-10` e `REC-MP-07` lookup (`MP-DIAG-29`, `MP-DIAG-33`):** `lib/payment/mercadopago.js` exporta `isValidMercadoPagoOrderId` e `fetchMercadoPagoChargebackDetails` (`GET /v1/chargebacks/{id}`), mapeia `action_required` + `pending_challenge` → `'in_process'`, extrai `threeDsUrl`/`threeDsCreq` (`https:` estrito) e preserva `status`/`statusCode`/`retryAfterSeconds` (`502` em erro de rede) em `fetchMercadoPagoPaymentDetails`; [`pages/api/webhooks/mercadopago.js`](../pages/api/webhooks/mercadopago.js) suporta `chargebacks`/`topic_chargebacks_wh` (com consulta complementar e fallback por `mp_transaction_id` em [`lib/domain/orders.js`](../lib/domain/orders.js)), rejeita `MP_INVALID_PAYMENT_ID`/ID malformado com `400`, envia `Retry-After: 60` em `429` (padronizado também em `checkout.js`, `customer/orders.js` e `admin/orders.js`) e acrescenta sufixo de `status_detail` no `eventId` apenas para `DETAIL_KEY_STATUSES` (`pending`, `in_process`, `authorized`, `refunded`, `charged_back`), preservando idempotência legada de `approved`/`rejected`/`cancelled`.
  4. **`REC-MP-04` (`MP-DIAG-31`):** `pages/api/checkout.js` completa `buildCheckoutFingerprint` com hash SHA-256 do endereço normalizado (`cep` e demais campos) + parcelas (`installments` persistido no payload de `credit_card` quando omitido pelo gateway); `expireAbandonedOrders` (`lib/domain/orders.js`) falha fechado em pedidos pendentes vencidos sem `mp_payment_id` sob gateway ativo (sem cancelar/devolver estoque, gravando `orphan_missing_mp_payment_id`/`needs_manual_reconciliation` em `mp_payload`, `logger.error` e `summary.errors`), exibido no modal de [`components/Admin/AdminSales.js`](../components/Admin/AdminSales.js) com `external_reference`.
  5. **`REC-MP-05` (`MP-DIAG-32`):** [`pages/_document.js`](../pages/_document.js) libera `https://*.mercadopago.com.br` em `script-src`/`frame-src`, `https://*.mlstatic.com` em `frame-src` e remove `payment=()` da `Permissions-Policy`; `pages/api/checkout.js` e [`pages/checkout/[id].js`](../pages/checkout/[id].js) rejeitam cruzamento incompatível `credit_card` ↔ `debit_card` (mantendo `debit_card` + `prepaid_card` permitido); `/checkout/[id]` reseta `installments`/`installmentOptions` ao trocar/limpar BIN ou modalidade; [`lib/payment/reconcile-orders.js`](../lib/payment/reconcile-orders.js) propaga `threeDsUrl`/`threeDsCreq`; `/checkout/[id]` e [`pages/minha-conta.js`](../pages/minha-conta.js) renderizam `.pixBox` + `.actionLink` estritamente HTTPS em `pending_challenge`.
  6. **`REC-MP-07` (`MP-DIAG-33`):** `lib/domain/orders.js` unifica `['ticket', 'boleto', 'bolbradesco']` em `getAdminOrders` (`ANY($n::text[])`), [`pages/api/admin/stats.js`](../pages/api/admin/stats.js) agrega as três variantes em `payment_ticket` e [`pages/api/admin/orders.js`](../pages/api/admin/orders.js) inclui `'boleto'` em `PAYMENT_METHOD_VALUES`; remove-se `getAdminOrderById` em favor de `claimOrderForRefund` (`refund_in_progress` com TTL `120 s` sob `FOR UPDATE`, retornando `409` em concorrência) e `releaseOrderRefundClaim` (liberação em erro do gateway, mantendo bloqueio contra passthrough `401`/`403` e propagando `429` + `Retry-After`).
- **Verificações e revisão executadas (`26/12/2026`):**
  - `npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`: **`277/277` suítes / `2.727/2.727` testes**, `6/6` snapshots, `0` skipped, `0` ruídos de console (`console.error=0, console.warn=0, act=0, jsdom_nav=0`), todos os thresholds globais, de diretório e por arquivo (`jest.config.js`) aprovados; cobertura global **`98,44%` Stmts/Lines | `90,82%` Branch | `97,67%` Funcs** (`orders.js` `100% L / 85,20% B`, `mercadopago.js` `99,25% L / 85,61% B`, `payment-status-messages.js` `99,47% L / 93,22% B`, `reconcile-orders.js` `95,58% L / 85,96% B`, `api/checkout.js` `100% L / 88,78% B`, `api/webhooks/mercadopago.js` `100% L / 91,04% B`, `api/admin/orders.js` `99,45% L / 94,54% B`, `api/admin/stats.js` e `api/customer/orders.js` `100%`, `pages/checkout/[id].js` `98,90% L / 85,74% B`, `pages/minha-conta.js` `100% L / 97,08% B`, `AdminSales.js` `99,35% L / 92,08% B`).
  - Gates locais e auditoria UI `PR-05`: `npm run lint`, `npm run lint:chars` (`888` arquivos), `npm run security:check-sql` (`285`), `npm run security:check-credentials` (`120`), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip`, `npm run build` (`9/9` estáticas + `next-sitemap`), `css-tokens.test.js` (`23/23`), `api-handler-return.test.js`, `rate-limit-keys.test.js`, `cypress-heading-parity.test.js` (`13/13`), `bench-ground-truth.test.js` (`16/16`), `agent-docs-contract.test.js` e `npm run mp:preflight` (`ready: false`, `[WARN]` esperado em `APP_USR-` sem `--confirm-live-credentials`).
  - **Verificação do CI pós-commit (`54f358cf`) e correção das `2` suítes DB:** `Lint & Test Coverage Gate` (Run `52013283152`) e `E2E Isolated (Cypress)` (Run `52013283240`) encerraram em `success`; `Test Coverage Gate (banco real)` (Run `52013283121` / Job `160820400925`) reprovou exclusivamente `2` asserções de fixture nas suítes alteradas sem Docker local (`orders.db.test.js:711`, `Expected: 9, Received: 8` pelo acoplamento do pedido `boletoBradesco` ao estoque `10` compartilhado, e `admin-stats.db.test.js:207`, `Expected: 1, Received: 2` em `salesOrderAwaitingPayment` após a 5ª linha `'boleto'`), com `123/125` testes aprovados, `0` erros SQL em `lib/domain/orders.js` ou `pages/api/admin/stats.js`, `0` ruídos de console e cobertura DB dentro dos thresholds (`lib/domain/` `57,03% S | 47,01% B | 57,01% F | 59,46% L`; `stats.js` `100/35,39/100/100`). Na correção pós-CI, [`tests/integration/domain/orders.db.test.js`](../tests/integration/domain/orders.db.test.js) isolou o filtro unificado de boleto (`'ticket'`, `'boleto'`, `'bolbradesco'`) em um caso dedicado (`13 → 14` testes) com produto próprio e lookup real de chargeback via `mp_transaction_id`, e [`tests/integration/domain/admin-stats.db.test.js`](../tests/integration/domain/admin-stats.db.test.js) passou a inserir `6` pedidos cobrindo `'ticket'`/`'boleto'`/`'bolbradesco'`, `awaiting_payment` (`2`) e `cancelled` (`1`), totalizando `126` testes em `15` suítes DB.
  - **Pendências e limitações:** `npm run test:db:container` (revalidação de `orders.db.test.js` e `admin-stats.db.test.js`) não pôde executar localmente porque o daemon Docker segue parado e aguarda o próximo disparo de `test-db-coverage.yml`; E2E PIX real sem `cy.intercept` permanece deferido (`REC-MP-09`).

## 7.12. Confronto, Revisão de Plano e Fechamento de `REQ-MP-09` e `REQ-MP-11` (`26/12/2026` — `ADR-0070`)

Em `26/12/2026`, os `2` requisitos obrigatórios que permaneciam como *Não conformes* na matriz (`REQ-MP-09` / `MP-DIAG-27` e `REQ-MP-11` / `MP-DIAG-28`) foram confrontados linha a linha contra produção, testes e rotas irmãs antes da execução:

1. **Confronto de código e testes:**
   - Em `REQ-MP-09` confirmou-se que `fetchMercadoPagoPaymentDetails` (`lib/payment/mercadopago.js`), `pages/api/webhooks/mercadopago.js`, `lib/payment/reconcile-orders.js`, `attachOrderPaymentInfo`, `applyPaymentStatusTransition`, `syncOrderPaymentStatus` e `expireAbandonedOrders` (`lib/domain/orders.js`) não extraíam nem comparavam `total_amount`/`paid_amount`/`currency_id` (`BRL`), e `processMercadoPagoWebhookEvent` não validava `external_reference` quando localizava o pedido por `mp_payment_id` (em contraponto à criação síncrona, que também passou a validar antes de gravar status).
   - Em `REQ-MP-11` confirmou-se que `createInternalOrder` devolvia `orders RETURNING *` sem `product_category`, `product_description` nem `product_image_url`, obrigando `buildOrderItems` a cair em `category_id: 'others'` e duplicar `product_name` em `description` (o que o fixture sintético de `mercadopago.test.js` mascarava); além disso, `items[]` omitia `picture_url` e não representava `shipping_cost > 0`. Verificou-se também que `createMercadoPagoOrder` aceita campos adicionais restritos na raiz (`additionalProperties not allowed` no Orders API `/v1/orders`), exigindo modelar o frete como item dedicado dentro de `items[]` (`category_id: 'shipping'`) para manter `SUM(unit_price * quantity) == total_amount`.
2. **Execução técnica ([ADR-0070](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)):**
   - **`REQ-MP-09` (`MP-DIAG-27` → Resolvido / Conforme):** adicionados extratores internos (`parseGatewayAmount`, `extractGatewayCurrency`, `extractGatewayFinancialMetadata`) em `lib/payment/mercadopago.js`, parsing sandbox em `pages/api/webhooks/mercadopago.js` (propagando `totalAmount`, `paidAmount`, `currencyId` e `financialMismatch: true` sem invalidar cache no bloqueio), forwarding completo em `lib/payment/reconcile-orders.js` (incrementando `syncedCount` apenas na transição real de status) e validação fail-closed `validateOrderFinancialIntegrity` em `lib/domain/orders.js` (centavos inteiros com tolerância `±R$ 0,01`, permissão exclusiva de juros de parcelamento em `credit_card` quando `totalAmount` fecha com `order.total_amount`, moeda `BRL` quando informada e `external_reference` compatível) em `attachOrderPaymentInfo`, `applyPaymentStatusTransition`, `syncOrderPaymentStatus` e `expireAbandonedOrders`, preservando bloqueio em `financial_mismatch` (`payment_payload`) e expondo orientação clara em `lib/payment/payment-status-messages.js` (`minha-conta.js`) e alerta dedicado no modal de `components/Admin/AdminSales.js` (sem quebrar o fluxo `needs_manual_reconciliation` pós-`503`).
   - **`REQ-MP-11` (`MP-DIAG-28` → Implementado sem validação):** `createInternalOrder` passou a anexar `product_category`, `product_description` e `product_image_url` ao objeto retornado (sem alterar o SQL `INSERT ... RETURNING *` nem exigir migration), e `buildOrderItems` passou a sanitizar/validar `picture_url` (HTTPS obrigatório, `<= 256` caracteres, resolvendo caminhos relativos apenas contra `SITE_URL` HTTPS público e rejeitando HTTP, localhost/redes privadas, credenciais embutidas, `javascript:` e comprimentos excessivos) e incluir item de frete (`category_id: 'shipping'`) quando `shipping_cost > 0`.
   - **Varredura horizontal e revisão:** conferidos `pages/api/checkout.js`, `pages/api/customer/orders.js`, `pages/api/admin/orders.js`, `pages/api/admin/internal-products.js`, `pages/api/products.js` (Modalidade A intacta), `lib/maintenance/expire-orders.js`, `scripts/maintenance/check-mp-production-readiness.js`, `pages/minha-conta.js`, `pages/checkout/[id].js` e `components/Admin/AdminSales.js`, sem duplicação de middlewares ou vazamento de segredos/erros crus.
3. **Verificação pós-execução e pendências:**
   - **Testes ampliados (`+8` casos `jsdom`, `+1` caso DB):** `mercadopago.test.js`, `reconcile-orders.test.js`, `orders.test.js` (incluindo prova de seam real `createInternalOrder` → `createMercadoPagoPayment` com mock apenas de `global.fetch` e matriz completa de divergências), `api/webhooks/mercadopago.test.js`, `payment-status-messages.test.js`, `AdminSales.test.js` e `orders.db.test.js` (`15` testes / `127` DB totais em `15` arquivos `*.db.test.js`).
   - **Resultados verificados pós-edição final:** suíte completa `npm run test:coverage:log` (`277/277` suítes / `2.735/2.735` testes `jsdom`, `6/6` snapshots, `0` skipped, `0` ruídos via `test:check-console-noise` + `check-db-suites-ran.js`, cobertura global `98,38% Stmts/Lines | 90,60% Branch | 97,69% Funcs`, `orders.js` `98,89% L / 83,62% B`, `mercadopago.js` `98,54% L / 85,95% B`, `reconcile-orders.js` `95,86% L / 88,40% B`, `payment-status-messages.js` `99,48% L / 93,65% B`, `api/webhooks/mercadopago.js` `100% L / 90,21% B`, `AdminSales.js` `99,36% L / 91,54% B`), mais `lint`, `lint:chars`, `security:check-sql`, `security:check-credentials`, `lint:workflows`, `knip`, `build` e `tests/unit/tests-hygiene/agent-docs-contract.test.js` (`8/8`) aprovados.
   - **Pendências explícitas:** `npm run test:db:container` (`orders.db.test.js` com `15` testes) e `npm run test:e2e:isolated` não puderam rodar localmente porque o daemon Docker segue parado e aguardam execução no CI (`test-db-coverage.yml` e `e2e.yml`); `REQ-MP-11` permanece classificado como *Implementado sem validação* (zero *Não conformes* na matriz) até prova real no sandbox/API do Mercado Pago (`REC-MP-01..03`).

## 7.13. Revalidação ao vivo via `mercadopago-mcp-server` pós-ajuste do Painel Developer (`27/12/2026`)

- **Escopo e governança:** execução exclusivamente de verificação e avaliação (`HEAD = 1f30460f`, zero alterações de código ou mutações externas). Foram executadas ao vivo `7` ferramentas somente leitura/avaliação (`application_list`, `quality_checklist`, `notifications_history`, `list_test_orders`, `search_order_logs` em `test` e `production`, `quality_evaluation` e `search_documentation` `pt`/`MLB`), sem acionar `get_credentials`, `create_application`, `save_webhook`, `create_test_user`, `add_money_test_user`, `simulate_test_order_status` nem `form_homologation`.
- **Aplicação `4930770900643773` e delta do `quality_checklist`:**
  - `application_list` confirmou a alteração no Painel Developer do Mercado Pago: `AppID: 4930770900643773`, `AppName: Caminhar`, `Product: Checkout API (integrated API: orders)`, `Homologated (payments scope): yes`, `Eligible for test user automation: yes`.
  - `quality_checklist` já reflete o modelo `Checkout API`: **`19` requisitos de implementação** (`email`, `payer_first_name`, `payer_last_name`, `item_category_id`, `item_description`, `item_id`, `item_quantity`, `item_title`, `item_unit_price`, `device_id`, `issuer_id`, `webhooks_ipn`, `external_reference`, `back_end_sdk`, `web_front_end_sdk`, `statement_descriptor_/_soft_descriptor`, `ssl`, `tls`, `secure_form`) e **`15` boas práticas** (`address`, `payer_identification`, `payer_phone`, `payer_identification_mlm` [exclusivo MX], `payment_get_or_search_api`, `chargebacks_api`, `cancellation_api`, `refunds_api`, `settlement`, `release`, `binary_mode`, `auth_and_capt`, `logos`, `response_messages`, `payer_id_/_customer_id`), com remoção do antigo `back_urls` de Checkout Pro.
- **Habilitação prévia da conta no Mercado Pago:**
  - Consulta à documentação oficial via `search_documentation` (`pt`/`MLB`) esclareceu que o **Checkout Transparente padrão via Orders API** utilizado atualmente no Caminhar (PIX, boleto, cartão, 3DS, cancelamentos, reembolsos, chargebacks e medição de qualidade) **não** exige habilitação prévia adicional da conta e já cria Orders aprovadas em Sandbox (`HTTP 201`, `processed / accredited`).
  - A exigência de **conta habilitada** aparece apenas na documentação de **Pagamentos Rápidos do Mercado Pago** (`checkout-api-orders/payment-integration-fast-payments`), recurso que o Caminhar não utiliza. A habilitação comercial específica de **débito direto em bandeira** na conta vendedora segue **`NÃO DETERMINADO`** (não consultável via MCP). **`REQ-MP-02` avança para Conforme.**
- **Avaliação oficial `quality_evaluation` (`27/12/2026 08:54:03`):**
  - Order avaliada: `ORDTST01MAT1VFTSC07S0SCY2RDJW22F` → **`score: 36 / 100`**, **`minScore: 73`**, **`homologationApprove: false`**.
  - Decomposição dos **`3` itens obrigatórios ponderados (`100` pts)**:
    1. **`id 61` — E-mail do comprador (`payer.email`, peso `36`):** **`complete` (`+36`)**.
    2. **`id 107` — Descrição - Fatura do cartão (`statement_descriptor`, peso `36`):** **`mandatory_strong` (`0 / 36`)** — o avaliador recomenda enviar `statement_descriptor` ao criar o pedido ou preencher *"Nome para extratos"* na conta do Mercado Pago. Em [mercadopago.js](../lib/payment/mercadopago.js#L461-L490), `buildOrderPaymentMethodSpec` envia `statement_descriptor` apenas para cartões; como a Order avaliada foi **PIX** (`bank_transfer`) e o campo da conta não estava configurado, pontuou `0`.
    3. **`id 998` — Notificações (`Notifications`, peso `28`):** **`mandatory_strong` (`0 / 28`)** — exige configurar e receber webhooks de Orders, consistente com `notifications_history` retornando `No Notifications Found`.
  - Demais **`16` verificações (`peso 0`)** retornaram **`complete`** (`SSL`, `TLS`, `Idempotency-Key`, `Referência externa única`, `Informações sensíveis na referência externa`, `Lógica de backup das notificações`, `Reembolsos`, `Cancelamento via API`, `Pagamento aprovado`, `Pagamento recusado`, `Mensagens de resposta`, `Logotipos oficiais`, `Uso de Logs`, `Manual de implementação`, `Relatório Liberações`, `Relatório Dinheiro em conta`).
  - **Atenção ao corte (`minScore: 73`):** resolver apenas o item `107` soma `72` pontos (ainda `< 73`); é obrigatório atender **ambos** (`107` + `998`) para atingir **`100 / 100`** e aprovação. **`REC-MP-08` avança para Parcialmente conforme.**
- **Orders Sandbox, Logs (`search_order_logs`) e Preflight:**
  - `search_order_logs` (`test`, `20–27/12/2026`) + `list_test_orders` (`7` dias e `29` dias): `4` requisições `POST /v1/orders` na última semana (`26/12 17:49:38 BRT` `ORDTST01MAT1VFTSC07S0SCY2RDJW22F` `HTTP 201` PIX `R$ 25,79` `processed/accredited`; `20/12 22:27:11 BRT` `ORDTST01MAB3BD66YVND1GYWHCAQH5P7` `HTTP 201` PIX `R$ 25,79` `processed/accredited`; e `2× HTTP 402 failed/high_risk` em `20/12` antes de `d53101e8`). Em `29` dias há `13` Orders totais, sem boleto após `12/12` e sem cartão.
  - **Alerta de corte de código:** a última Order aprovada (`26/12 17:49:38 BRT`) foi executada **antes** dos commits `54f358cf` (`18:44:56 BRT`, [ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)) e `1f30460f` (`19:58:43 BRT`, [ADR-0070](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)), portanto `REQ-MP-11` (`items[]` enriquecidos e frete) e `REC-MP-01..03` permanecem *Implementados sem validação* em Sandbox real nos `4` meios.
  - `search_order_logs` (`production`, `20–27/12/2026`): `0` logs (esperado; ambiente produtivo ainda não ativado).
  - `npm run mp:preflight`: `ready: false` (`3` bloqueadores: `ALLOWED_ORIGINS` sem HTTPS e URL de webhook `http://localhost:3000/api/webhooks/mercadopago`; `4` avisos: `NODE_ENV=development`, `APP_USR-` sem `--confirm-live-credentials`, `SITE_URL` sem HTTPS e `TRUST_PROXY` desativado).
- **Próximos passos objetivos para fechar a homologação:**
  1. Configurar **"Nome para extratos"** na conta do Mercado Pago (e validar também compra Sandbox com cartão enviando `statement_descriptor`) para pontuar o item `107` (`+36`).
  2. Configurar webhook público HTTPS (`/api/webhooks/mercadopago`, tópicos `order` e `topic_chargebacks_wh`), atualizar `MP_WEBHOOK_SECRET` e comprovar entrega real em `notifications_history` (`+28` no item `998` e fechamento de `REQ-MP-12`).
  3. Executar bateria Sandbox no código atual (`1f30460f`) cobrindo os **`4` meios** (PIX, boleto, cartão de crédito e cartão pré-pago/débito) e reexecutar `quality_evaluation` visando **`score >= 73`** (`100/100`).
  4. Na virada produtiva (`live_mode: true`), rodar `npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --confirm-live-credentials --strict` e validar 1 compra controlada PIX + 1 cartão em produção.

## 7.14. Homologação Sandbox dos Pedidos #47, #48 e #49 (`95 / 100`, `homologationApprove: true`) e Fix `/checkout/[id]` + `ALLOWED_DEV_ORIGINS` (`27/12/2026`)

- **Governança MCP e correlação de aplicações:** validação realizada exclusivamente com ferramentas somente leitura/avaliação (`list_test_orders`, `search_order_logs` e `quality_evaluation`) sobre a aplicação developer **`4930770900643773` (`Caminhar`)**, sem acionar `get_credentials` nem ferramentas de escrita externa. Nos payloads de Order/webhook em Sandbox aparece o `application_id` espelho da conta vendedora de teste (`516565028360615`, `user_id: 3840680678`), que falha na consulta direta de `notifications_history` por ownership OAuth mas é correlacionado automaticamente pelo `quality_evaluation` da aplicação developer `4930770900643773`.
- **Progressão dos testes ao vivo em Sandbox (`26–27/12/2026`):**

| Pedido / Order ID | Cenário executado | `score` | `homologationApprove` | Marcos destravados / pendentes |
|---|---|---:|---|---|
| PIX `26/12` (`ORDTST01MAT1VFTSC07S0SCY2RDJW22F`) | PIX `R$ 25,79` (`processed/accredited`), antes de `ADR-0069`/`0070` | `36 / 100` | `false` | Base Orders API (`id 61` `+36`); reprovou `id 107` (`-36`) e `id 998` (`-28`) |
| **Pedido #47** (`ORDTST01MAWM6QJ8QV6EAAJSJX6MYRX6`) | Cartão `master` `1x` `R$ 25,79` (`27/12 20:48:49Z` / `17:48:49 BRT`, `processed/accredited`), em `localhost`, com `statement_descriptor: "OCAMINHAR"` | `82 / 100` | `false` | Aprovou **`id 107`** (`statement_descriptor`) e fechou `Aprovação dos pagamentos` em **`50/50`** (incl. `id 110` Device ID e `items[]` `terco`); faltavam `id 998` (`-6`), `id 82` (`-7`) e `id 81` (`-5`) |
| **Pedido #48** (`ORDTST01MAWPP0PFP6GCQZ1Z8QM25BEA`) | Cartão `master` `2x` (`total_amount: 25.79`, `total_paid_amount: 28.28`, `27/12 21:32:09Z` / `18:32:09 BRT`, `processed/accredited`), webhook `order.processed` entregue via túnel HTTPS | `88 / 100` | `false` | Aprovou **`id 998` (`Notifications`, `+6`)**; restou apenas `id 82` obrigatório (`-7`) por o checkout em `http://localhost:3000` cair no fallback `/v1/card_tokens` |
| **Pedido #49** (`ORDTST01MAWSZKCRSN8XAW90TBWCTJN3`) | Cartão `R$ 25,79` (`27/12 22:29:47Z` / `19:29:47 BRT`, `POST /v1/orders` `HTTP 201` em `1,9 s`, `processed/accredited`), checkout aberto via túnel HTTPS com `ALLOWED_DEV_ORIGINS` | **`95 / 100`** | **`true`** | Avaliado em `27/12/2026 22:34:36` UTC (`minScore: 73`): destravou **`id 82` (`SDK do frontend`, `+7`)** com `mp.createCardToken` nativo sob HTTPS (sem exigir migração para Secure Fields `mp.fields.create`) |

- **Decomposição por bloco no Pedido #49 (`ORDTST01MAWSZKCRSN8XAW90TBWCTJN3`):**
  - `Aprovação dos pagamentos`: `complete` (`50 / 50` pts — `4/4` obrigatórios + `6` opcionais aprovados, incl. `id 107` e `id 110`).
  - `Transacional`: `warning` (`38 / 43` pts — `7/7` obrigatórios aprovados, incl. `id 998`; único item pontuado pendente em toda a avaliação é `id 81` `SDK do backend`, peso `5`, opcional/`warning`, decorrente do uso deliberado de `fetch` direto em `lib/payment/mercadopago.js`).
  - `Segurança`: `complete` (`7 / 7` pts — `id 82` aprovado).
  - `Experiência de compra`, `Escalabilidade` e `Conciliação financeira`: todos `complete` (verificações de peso `0`).
  - **Total:** **`12/12` obrigatórios completos (`73/73` pts)** + `22` pts opcionais = **`95 / 100` (`homologationApprove: true`)**.
- **Correção aplicada no repositório para viabilizar o checkout sobre túnel HTTPS (`next dev`):**
  - **`href-interpolation-failed` em `/checkout/[id]`:** [`utils/resolve-next.js`](../utils/resolve-next.js) passou a rejeitar colchetes literais (`[`/`]`) ou codificados (`%5B`/`%5D`) apenas no `pathname` (preservando colchetes em query strings); `pages/checkout/[id].js` passou a validar `id` inteiro positivo (`/^[1-9]\d*$/`) via `resolveValidCheckoutProductId` antes de redirecionar para `/entrar` ou chamar `/api/checkout`, e a usar `buildSafeCheckoutNextPath` nos fallbacks `401`.
  - **`allowedDevOrigins` opt-in (`next dev`):** [`next.config.js`](../next.config.js) adiciona `parseAllowedDevOrigins` e popula `nextConfig.allowedDevOrigins` via `ALLOWED_DEV_ORIGINS` (adicionados após a linha `122`, preservando as âncoras `:78`, `:102-107` e `:108-113`), com documentação em [`.env.example`](../.env.example) (`31` variáveis), isolamento em [`tests/setup-env.js`](../tests/setup-env.js) e instrução em [`scripts/maintenance/start-webhook-tunnel.sh`](../scripts/maintenance/start-webhook-tunnel.sh). No `.next/dev/logs/next-development.log` do Pedido #49 foram confirmados **`0` avisos de `Blocked cross-origin request to Next.js dev resource`**.
  - **Validação local:** ampliadas `resolve-next.test.js`, `entrar.test.js`, `checkout.test.js` e `next.config.test.js` (`+13` testes); suíte completa `jsdom` verde com `277/277` suítes (`2.748/2.748` testes), `lint`, `lint:chars`, `security:check-*`, `lint:workflows`, `knip` e `build`.
- **Próximos passos remanescentes:**
  1. Cobertura funcional complementar em Sandbox pós-`1f30460f`: validar 1 pedido PIX, 1 boleto (`id: 'boleto'`), 1 cartão de débito/pré-pago e 1 pedido com `shipping_cost > 0` + `picture_url` HTTPS (fechando `REQ-MP-11`).
  2. Virada para produção HTTPS (`live_mode: true`): configurar domínio HTTPS definitivo, webhook produtivo (`order` + `topic_chargebacks_wh`), `MP_WEBHOOK_SECRET` produtivo, rodar `npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --confirm-live-credentials --strict` e validar compra controlada em produção (fechando `REQ-MP-12`), avaliando envio de `form_homologation` apenas com aprovação explícita do dono.

---

# Ciclo 6 — 20/12/2026 (Auditoria Completa, Confronto MCP e Alinhamento Orders API)

## 6.1. Confronto com o Mercado Pago MCP Server

- **Aplicação OAuth (`application_list`):** App `4930770900643773` (`Caminhar`) retornado como `Product: Checkout Pro (integrated API: orders)`, `Homologated (payments scope): yes`. O código do projeto implementa **Checkout Transparente via Orders API (`POST /v1/orders` — `Checkout API`)** — divergência operacional registrada para ajuste no Painel Developer do Mercado Pago.
- **`quality_checklist`, `notifications_history`, `list_test_orders` e `search_order_logs`:** `notifications_history` sem entregas registradas (webhook ainda não cadastrado para esta aplicação no painel); `list_test_orders` mostrou `13` Orders de sandbox nos últimos `30` dias (`6` PIX em `20/12/2026` todos com `HTTP 402` `failed`/`high_risk` confirmados via `search_order_logs` — causa interna **NÃO DETERMINADO** —, `4` boletos, `1` PIX expirado, `1` `prepaid_card` estornado e `1` PIX aprovado); `quality_evaluation` não executado por ausência de `order_id` produtivo.
- **Aviso das documentações oficiais (`Access notice`):** os guias consultados via MCP indicam que fluxos equivalentes exigem habilitação prévia da conta no Mercado Pago antes da execução/validação em produção.

## 6.2. Achados de Alinhamento, Duplicidades (`DUP-01`–`DUP-08`) e Ações (`T1`–`T7`)

- **Antifraude & Device Fingerprint:** removido `trackingDisabled: true` da inicialização de `window.MercadoPago` em [`pages/checkout/[id].js`](../pages/checkout/[id].js); adicionada injeção de `https://www.mercadopago.com/v2/security.js` (`view="checkout"`) e propagação de `window.MP_DEVICE_SESSION_ID` via cabeçalho `X-Meli-Session-Id` (`next.config.js` `Access-Control-Allow-Headers`) até o header oficial `X-meli-session-id` em `POST /v1/orders` (`pages/api/checkout.js` e [`lib/payment/mercadopago.js`](../lib/payment/mercadopago.js)). Payload enriquecido com `items[]`, `payer.phone`, `payer.address.complement`, `config.location.state_id`, `additional_info`, `statement_descriptor` sanitizado (`MP_STATEMENT_DESCRIPTOR`, padrão `OCAMINHAR`) e `expiration_time` (`PT24H` PIX, `P5D` boleto).
- **Meios, status e tratamento de erros:** boleto padronizado para `id: 'boleto'` (mantendo compatibilidade com `bolbradesco`/`ticket` em `orders.js` TTL `120h`, `payment-status-messages.js`, `/minha-conta` e `AdminSales.js` sob paridade `PR-05` sem duplicar rótulo `"Boleto bancário (Boleto bancário)"`); débito explicitado para escopo Orders API (`debelo`, débito virtual Caixa ou pré-pago); mapeamento de `in_review` → `in_process`; ampliação de `REJECTION_DETAIL_MESSAGES` e `IN_PROCESS_DETAIL_MESSAGES`; tratamento de HTTP `429` (com `Retry-After` propagado ao cliente), `403`, `409` (`order_already_canceled` idempotente em `cancelMercadoPagoOrder`) e `423`.
- **Resolução de duplicidades (`DUP-01`–`DUP-08`):** `TRANSIENT_PAYMENT_STATUSES` unificado em [`lib/payment/payment-status-messages.js`](../lib/payment/payment-status-messages.js) (consumido por `orders.js`, `reconcile-orders.js` e `pages/checkout/[id].js`); `buildMercadoPagoWebhookManifest` unificado em `lib/payment/mercadopago.js` (omitindo segmentos vazios e validando `v1` hex `64` chars, reutilizado por `verify-mp-webhook.js` e `check-mp-production-readiness.js`); preservadas com justificativa as variações legítimas de TTL local (`orders.js`) vs `expiration_time` (`mercadopago.js`), labels por contexto (`minha-conta.js` vs `AdminSales.js`) e regras estritas de `cardNumber` no servidor (`checkout.js`).
- **Pendências externas restantes:** ajuste do tipo da aplicação no painel MP (`Checkout Pro` → `Checkout API`), cadastro da URL HTTPS de webhook (`/api/webhooks/mercadopago`) e segredo oficial, credenciais `APP_USR-` produtivas da conta vendedora real, execução de `quality_evaluation` após o primeiro pedido produtivo e E2E PIX real sem `cy.intercept` (deferido). Ver decisão completa em [`ADR-0066`](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md).

## 6.3. Validação Pós-Commit e CI (commit `d53101e8`, `20–21/12/2026`)

- **GitHub Actions (`logs/github-actions-snapshot.json`, capturado em `2026-12-21T01:43:06.985Z`):** **`55/55` execuções `success`** na janela móvel de 7 dias (`14–21/12/2026`, `0` falhas):
  - `Lint & Test Coverage Gate` — Run `#290` ([ID `50708501717`](https://github.com/caminhar-deus/Caminhar/actions/runs/50708501717), `push` `d53101e8` em `2026-12-21T01:35:39Z`): `success` (inclui `lint:workflows` / `actionlint`).
  - `Test Coverage Gate (banco real)` — Run `#275` ([ID `50708501584`](https://github.com/caminhar-deus/Caminhar/actions/runs/50708501584), `push` `d53101e8` em `2026-12-21T01:35:39Z`): `success` (valida as suítes `*.db.test.js` em PostgreSQL real, fechando a limitação local de Docker do sandbox).
  - `E2E Isolated (Cypress)` — Run `#284` ([ID `50708501592`](https://github.com/caminhar-deus/Caminhar/actions/runs/50708501592), `push` `d53101e8` em `2026-12-21T01:35:39Z`): `success`.
  - `Load Tests (k6)` — Run `#79` ([ID `50611776668`](https://github.com/caminhar-deus/Caminhar/actions/runs/50611776668), `schedule` em `63764a63` às `2026-12-20T10:11:22Z`): `7/7` `success` na janela, mediana `+6,7 h`, `0` slots omitidos e sem escalada (`tendência +16,7 h → +5,9 h`, alerta informativo apenas do pico anterior `+20,2 h` em `15/12` sobre `04:17 UTC`).
- **Logs locais pós-commit (`sha=d53101e8`):**
  - [`logs/tests-output.log`](../logs/tests-output.log): `274/274` suítes, `2.637/2.637` testes (`6/6` snapshots, `0` skipped), `37,387 s`, `exit=0`, `0` ruídos de console.
  - [`logs/coverage-output.log`](../logs/coverage-output.log): `274/274` suítes, `2.637/2.637` testes (`135,602 s`), `All files = 98,25% Stmts/Lines | 90,73% Branch | 97,86% Funcs`, `exit=0`, `0` ruídos de console.
  - [`logs/eslint.log`](../logs/eslint.log): `8,792 s`, `exit=0`, `0` erros e `0` avisos.
  - [`logs/diag-actions-cron.log`](../logs/diag-actions-cron.log): snapshot reconciliado com `55/55` runs e zero falhas.

---

# Ciclo 5 — 20/12/2026 (Incidente Pedido #38 — PIX `high_risk`)

## 5.1. Diagnóstico do Incidente

- **Caso reportado:** o **Pedido #38** (`Forma de Pagamento: PIX`) foi recusado sem exibir QR Code e exibiu a mensagem `"Pagamento recusado pela análise antifraude. Recomendamos tentar com outro cartão ou via PIX."`.
- **Evidências de banco (`orders`):** linha `id = 38` com `payment_method = 'pix'`, `payment_status = 'rejected'`, `order_status = 'cancelled'`, `mp_payment_id = 'ORDTST01MA8RJPRFW1BYT92X3V6MEE4T'`, `stock_restored = true`, `cancelled_at = updated_at = 2026-12-20T03:39:40.458Z` e `mp_payload` contendo `status_detail = 'high_risk'`, `mp_order_status = 'failed'`, `mp_transaction_id = 'PAY01MA8RJPRV8NYQF49KZB5ZKDE0'`, `payment_method_id = 'pix'`, `payment_type_id = 'bank_transfer'`, `qr_code = null`, `ticket_url = null` e `date_of_expiration = '2026-12-21T03:40:28.148+00:00'`.
- **Evidência da API do Mercado Pago (`GET /v1/orders/ORDTST01MA8RJPRFW1BYT92X3V6MEE4T`, leitura):** Order criada em `2026-12-20T03:40:27.803Z` e atualizada em `2026-12-20T03:40:28.779Z` já com `status = 'failed'` e transação PIX `status_detail = 'high_risk'` (`payment_method.id = 'pix'`, `type = 'bank_transfer'`). A divergência de relógio entre os carimbos locais (`03:39:38`–`03:39:40Z`) e os do gateway (`03:40:27`–`03:40:28Z`) é uma observação de ambiente, não a causa.
- **Causa do "sem QR Code":** a recusa antifraude ocorreu na criação da Order (~1 s), **antes** de a transação PIX entrar no estado que devolve `qr_code`/`qr_code_base64`. `normalizeOrderResponse` (`lib/payment/mercadopago.js`) mapeia corretamente `failed` → `rejected`; `attachOrderPaymentInfo` (`lib/domain/orders.js`) cancela o pedido e devolve o estoque uma única vez (`stock_restored = true`); `/checkout/[id]` só renderiza `.pixBox` quando `payment_status === 'pending'` e há `qr_code`. O comportamento transacional está correto — não há QR Code porque o gateway nunca o emitiu.
- **Retentativa:** `high_risk` não é falha transitória (`isTransientGatewayFailure` cobre apenas `failed` + `processing_error`; [ADR-0054](adr/0054-mercadopago-transient-processing-error-retry.md)), então não deve ser repetido automaticamente — correto não repetir.
- **Defeito de UX confirmado:** `getPaymentFeedback` (`lib/payment/payment-status-messages.js`) aplicava `REJECTION_DETAIL_MESSAGES.high_risk` / `cc_rejected_high_risk` sem considerar `payment_method`. O texto é orientado a cartão ("tentar com outro cartão ou via PIX") e fica incoerente quando a tentativa recusada foi justamente PIX (ou boleto).
- **Não determinado:** o motivo interno da decisão antifraude do Mercado Pago (`high_risk`) não é exposto pela API — **NÃO DETERMINADO**; nenhuma causa foi inferida.

## 5.2. Plano de Ação

| ID | Ação | Arquivos | Validação |
|---|---|---|---|
| `AC-MP-29` | Tornar as mensagens de recusa `high_risk`/`cc_rejected_high_risk` sensíveis ao meio (`pix`, `ticket`, cartão e fallback), sem recomendar PIX para quem já tentou PIX; manter intocado o retry de `processing_error` e o contrato de cancelamento/estoque | `lib/payment/payment-status-messages.js` | Revisão de copy pelo `@designer`; `payment-status-messages.test.js` |
| `AC-MP-30` | Cobrir os cenários PIX, boleto, cartão e fallback em testes unitários nominais, sem alterar comportamento de status | `tests/unit/lib/payment/payment-status-messages.test.js` | `npx jest tests/unit/lib/payment/payment-status-messages.test.js tests/unit/pages/checkout.test.js tests/unit/pages/minha-conta.test.js` |
| `AC-MP-31` | Registrar o incidente, a decisão e as evidências na documentação oficial e validar contratos de docs/gates | `docs/melhoria_mercadopago.md`, `CHANGELOG.md`, `docs/PROJECT_lib.md`, `docs/PROJECT_tests.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, `docs/adr/0065-*.md`, `docs/adr/README.md` | `agent-docs-contract.test.js`, `lint:chars`, `lint` e revisão `@oracle` (`PR-05` Público ↔ Privado) |

## 5.3. Revisão do Plano

- **Escopo mínimo:** apenas copy + testes + documentação; sem migração, sem mudança de schema, sem alteração de retry (`ADR-0054`) e sem mudança visual/layout.
- **Regra de proteção:** o pedido do dono é uma correção funcional de feedback; não altera abas, navegação, permissões nem rotas — não é mudança estrutural. Ainda assim o contrato de feedback em `/checkout/[id]` e `/minha-conta` é documentado em `ARQUITETURA_SITE_PUBLICO.md` §3.5 para evitar divergência entre doc e código.
- **Paridade Público ↔ Privado (`PR-05`):** `getPaymentFeedback` alimenta `/checkout/[id]` e `/minha-conta` (Público); o módulo irmão do Privado (`AdminSales.js`) exibe `status_detail` bruto no modal e não consome essas mensagens — verificado sem necessidade de alteração.
- **Risco de copy:** mensagem precisa deixar claro que a recusa foi do Mercado Pago, que nada foi cobrado e que o estoque foi liberado, sem prometer motivo nem recomendar PIX após tentativa de PIX.

## 5.4. Execução e Validação

- **Implementação (`AC-MP-29`):** [`lib/payment/payment-status-messages.js`](../lib/payment/payment-status-messages.js) — removidas as chaves `high_risk` e `cc_rejected_high_risk` de `REJECTION_DETAIL_MESSAGES`; adicionados `HIGH_RISK_DETAILS` e `getHighRiskDescription(method)` (PIX: antes da geração do QR Code, sem recomendar PIX/cartão para quem tentou PIX; boleto: antes da emissão do boleto; cartão crédito/débito: outro cartão ou PIX; fallback neutro; todos com "Nenhum valor foi cobrado e o estoque reservado foi liberado"). `processing_error` permanece tratado antes e sem alteração (`ADR-0054`).
- **Testes (`AC-MP-30`):** [`tests/unit/lib/payment/payment-status-messages.test.js`](../tests/unit/lib/payment/payment-status-messages.test.js) — teste nominal cobrindo `high_risk`/`cc_rejected_high_risk` em PIX, boleto, `credit_card`, `debit_card`, método desconhecido e ausente, preservando os casos existentes de `processing_error`.
- **Copy:** aprovada previamente pelo `@designer` (leitura de `design-system/MASTER.md` e `design-system/pages/customer.md`; sem alteração de layout/componentes).
- **Documentação (`AC-MP-31`):** [`docs/melhoria_mercadopago.md`](melhoria_mercadopago.md) (§5 e resumos superiores), [`CHANGELOG.md`](../CHANGELOG.md) (`## [Não publicado]` → `### Corrigido`), [`docs/PROJECT_lib.md`](PROJECT_lib.md), [`docs/PROJECT_tests.md`](PROJECT_tests.md), [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) (§3.5, data `2026-12-20`), [ADR-0065](adr/0065-method-aware-mercadopago-rejection-messages.md) e [`docs/adr/README.md`](adr/README.md).
- **Validação:**
  - `npx jest tests/unit/lib/payment/payment-status-messages.test.js tests/unit/pages/checkout.test.js tests/unit/pages/minha-conta.test.js tests/unit/lib/payment/mercadopago.test.js --runInBand` → `4/4` suítes, `87/87` testes (`exit 0`).
  - `npm run test:ci` → `274/274` suítes, `2.627/2.627` testes, `6/6` snapshots, thresholds de cobertura verdes (`exit 0`); cobertura global `98,26% Stmts/Lines | 90,71% Branch | 97,85% Funcs`; `lib/payment/payment-status-messages.js` `100% L | 92,52% B | 100% F`.
  - `npx eslint lib/payment/payment-status-messages.js tests/unit/lib/payment/payment-status-messages.test.js` → `exit 0`; `npm run lint:chars` → `876` arquivos, `exit 0`.
  - `npx jest tests/unit/tests-hygiene/agent-docs-contract.test.js tests/unit/tests-hygiene/css-tokens.test.js --runInBand` → `2/2` suítes, `23/23` testes (`exit 0`).
- **Revisão `@oracle` (Front-End-Checklist local, `PR-05` Público ↔ Privado):** **aprovada sem achado bloqueante**. Cobriu `lib/payment/payment-status-messages.js`, `pages/checkout/[id].js`, `pages/minha-conta.js`, `components/Admin/AdminSales.js` (irmão do Privado) e o teste unitário; confirmou contraste AA, `role="alert"`, `.pixBox` só com `pending && qr_code`, ausência de divergência prejudicial no Privado (exibe `status_detail` bruto no modal, não usa `getPaymentFeedback`) e ausência de achado de segurança/SEO. Observações **não bloqueantes** registradas para eventual entrega futura: (1) formulário de `/checkout/[id]` sem foco programático/`aria-describedby`/`aria-invalid` (pré-existente); (2) a expressão "Tente novamente em instantes" em `high_risk` de PIX/boleto/fallback é uma tensão de clareza frente à recusa definitiva (copy decidida no ADR-0065 pelo `@designer`); (3) sem caso de renderização de página específico para `high_risk` em `checkout.test.js`/`minha-conta.test.js` (não bloqueante; função pura coberta com strings exatas).

---

# Ciclo 4 — 19/12/2026 (Auditoria Semanal)

## 4.1. Resumo da Auditoria

- **Data e horário da execução:** `19/12/2026, 22:26:57 (America/Sao_Paulo / BRT)` (`2026-12-19T22:26:57-03:00`).
- **Período efetivamente analisado:** `12/12/2026, 22:26:57 BRT` até `19/12/2026, 22:26:57 BRT` (últimos 7 dias móveis / 168 horas).
- **Fronteira histórica estrita:** as entregas entre `05/12` e `12/12 21:29 BRT` (`230bb2ad`, `4cf1db32`, `e1eeb08f`, `ef24753f`, `3649a375`, `ff03d38d`–`e28677c1` [ADR-0059], `afa9cfa5` [ADR-0060], `892a31c8` [ADR-0061], `5625b88d` [ADR-0062, `12/12 06:47 BRT`], `8f4bd29b` [`18:44 BRT`], `9f21cf65` [`19:14 BRT`] e `039d5610`/`cd30681b` [`20:35`–`21:29 BRT`]) são **anteriores à janela de 7 dias** e foram consultadas exclusivamente para compreender a arquitetura e a implementação vigentes em `HEAD = 63764a63`, nunca contabilizadas como atividades recentes desta semana. Defeitos descobertos agora em código anterior à janela estão classificados como *Novos no Ciclo 4* com indicação explícita da origem histórica.
- **Auditor:** Antigravity (Google DeepMind) — rotina semanal exclusivamente de auditoria, análise, diagnóstico e planejamento sobre `HEAD = 63764a63` (nenhuma implementação realizada).
- **Fontes consultadas e evidências verificadas:**
  - Documentos normativos e arquiteturais: [`AGENTS.md`](file:///home/gus/projetos/Caminhar/AGENTS.md), [`docs/ARQUITETURA_SITE_PUBLICO.md`](file:///home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md) (atualizado em `2026-12-17`), [`docs/ARQUITETURA_SITE_PRIVADO.md`](file:///home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md) (atualizado em `2026-12-17`), [`docs/melhoria_mercadopago.md`](file:///home/gus/projetos/Caminhar/docs/melhoria_mercadopago.md), [`docs/melhoria_google.md`](file:///home/gus/projetos/Caminhar/docs/melhoria_google.md), [`docs/retorno_da_semana.md`](file:///home/gus/projetos/Caminhar/docs/retorno_da_semana.md), [`CHANGELOG.md`](file:///home/gus/projetos/Caminhar/CHANGELOG.md), ADRs `0051`–`0063` e [`.env.example`](file:///home/gus/projetos/Caminhar/.env.example) (nenhum `.env*` real lido, conforme `AGENTS.md` §6).
  - Histórico Git completo na janela: **`18` commits** (`c11b8cb1` em `12/12 23:45 BRT` até `63764a63` em `19/12 22:04 BRT`), com **`0` commits diretos** em gateway/pedidos e **`4` commits indiretos/transversais** relevantes (`eaef63c2`, `1261724c`, `ef884fb4`, `db0f8542`), além de `39ae7f32`, `9043a2e0` e `b2c5c60b` em logs/snapshots.
  - Memória cross-harness (`ai-memory`, `workspace: "pessoal"`, `project: "caminhar"`): disponível e consultada em modo somente leitura (`memory_briefing`, `memory_recent`, `memory_query`, `memory_read_page`) — **`9` sessões** nos últimos 7 dias (`5` `antigravity-cli`, `4` `open-code`, excluindo a sessão auditora `9b9549de`), `2.691` observações e `29` páginas atualizadas; `_lint/report.md` (`2026-12-19T17:31:32Z`) apresenta `1` warning estrutural (`duplicate` em `sessions/7b89f081` × `sessions/d131809c`, alheio ao Mercado Pago).
  - Logs locais e snapshot CI: [`logs/github-actions-snapshot.json`](file:///home/gus/projetos/Caminhar/logs/github-actions-snapshot.json) (`capturedAt: 2026-12-20T00:07:46.493Z`, `52/52` execuções `success` na janela `13/12`–`20/12`: E2E Isolated `15/15` `#281`, Lint & Coverage `15/15` `#287`, Test Coverage DB Real `15/15` `#272`, Load Tests k6 `7/7` `#78` com mediana `+11,2h`, máx `+20,2h`, `0` slots omitidos), [`logs/coverage-output.log`](file:///home/gus/projetos/Caminhar/logs/coverage-output.log) (`2026-12-20T00:03:34.963Z`, `sha=1261724c`, `273/273` suítes, `2.591/2.591` testes, cobertura global `98,24% L/S | 90,72% B | 97,82% F`), [`logs/tests-output.log`](file:///home/gus/projetos/Caminhar/logs/tests-output.log), [`logs/eslint.log`](file:///home/gus/projetos/Caminhar/logs/eslint.log) (`exit_code=0`, `0` erros/avisos) e [`logs/diag-actions-cron.log`](file:///home/gus/projetos/Caminhar/logs/diag-actions-cron.log) (`1` única execução confirmando sobrescrita).
  - **Execuções read-only ao vivo em `19/12/2026` (`HEAD = 63764a63`):**
    - **`33/33` suítes Jest focadas (MP, Manutenção, Visitante, Produtos, APIs e Guardas):** `549/549` testes aprovados em `21,258 s`.
    - **`6/7` gates estáticos locais + zero ruído de console:** `npm run lint` (`0` erros/avisos), `npm run knip` (`0` issues), `npm run lint:chars` (`0` em `873` arquivos), `npm run security:check-sql` (`0` em `285` arquivos), `npm run security:check-credentials` (`0` em `120` arquivos) e `npm run test:check-console-noise -- logs/coverage-output.log` (`console.error=0, console.warn=0, act=0, jsdom_nav=0`). O `npm run lint:workflows` não pôde baixar `actionlint 1.7.12` no sandbox sem rede (`curl exit 22`).
    - **`3` provas empíricas isoladas em Node (`--input-type=module`):** confirmaram (a) `resolveOrderExpirationSchedulerConfig` com `""` de `.env.example` retornando `intervalMs: 60000, initialDelayMs: 0` (`MP-DIAG-22`); (b) `evaluateMercadoPagoProductionReadiness` retornando `ready: true, errors: []` com `debit_card_policy` em `status: "fail"` e com prefixos `INVALID_PREFIX_*` em `status: "ok"` (`MP-DIAG-21`); e (c) `internalProductUpdateSchema` em `PUT` parcial omitindo campos ausentes (`PARTIAL_OMITTED: {"published":true}`), mas convertendo `stock: ''` e `shipping_cost: ''` em `0` (`MP-DIAG-24`).

### Principais Atividades Identificadas na Janela (`12/12 22:26` a `19/12 22:26 BRT`)

Dos `18` commits da semana, nenhum alterou diretamente `lib/payment/`, `lib/domain/orders.js` ou `lib/maintenance/`; **`4` commits** tocaram áreas indiretas/transversais do ecossistema (além de `3` de snapshot/log):

1. **Conta do Visitante, Redis e Preflight (`17/12` — `eaef63c2`, [ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)):** adicionou desafio `nonce` anti-replay no Google Sign-In (`customerGoogleNonce` em [`lib/auth/customer-auth.js`](file:///home/gus/projetos/Caminhar/lib/auth/customer-auth.js), `redisSetIfNotExists` em [`lib/infra/redis.js`](file:///home/gus/projetos/Caminhar/lib/infra/redis.js), `claimOneTimeKey`/`isOneTimeKeyClaimed` em [`lib/cache/cache.js`](file:///home/gus/projetos/Caminhar/lib/cache/cache.js), `GET ?googleNonce=1` em [`pages/api/customer/auth.js`](file:///home/gus/projetos/Caminhar/pages/api/customer/auth.js)), flags `google_linked`/`has_password` em [`lib/domain/customers.js`](file:///home/gus/projetos/Caminhar/lib/domain/customers.js) e [`pages/minha-conta.js`](file:///home/gus/projetos/Caminhar/pages/minha-conta.js), correções em `validateGoogleEnv` ([`scripts/check-env.js`](file:///home/gus/projetos/Caminhar/scripts/check-env.js)) e endurecimento de `ML_ACCESS_TOKEN` em `pages/api/admin/fetch-ml.js` (Modalidade A, separado do Mercado Pago).
2. **Atualização de Dependências (`19/12` — `1261724c`):** bump de `next`/`@next/env` `16.5.1 → 16.5.3`, `cypress` `16.5.1 → 16.6.0`, `@testcontainers/postgresql` `12.2.2 → 12.2.3`, `jsdom` `31.2.0 → 31.3.0` e `knip` `6.55.0 → 6.57.0`, validado com `52/52` CI verde (`#272`, `#281`, `#287`).
3. **Guardas de Contrato e Higiene (`15/12` — `ef884fb4`, `db0f8542`):** criação da guarda [`tests/unit/tests-hygiene/jest-config.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/tests-hygiene/jest-config.test.js) (travando a separação jsdom × `*.db.test.js` e os thresholds por arquivo do `ADR-0060`), scanner anti-`return handle*` sem `await` em `api-handler-return.test.js` e remoção da contagem fixa `118 testes` em `.github/workflows/test-db-coverage.yml`.
4. **Snapshot CI e Logs (`16/12` e `19/12` — `39ae7f32`, `9043a2e0`, `b2c5c60b`):** validação da sobrescrita automática de [`logs/diag-actions-cron.log`](file:///home/gus/projetos/Caminhar/logs/diag-actions-cron.log) (`1` execução única) e consolidação documental pós-CI em `1261724c`.

### Situação Geral da Integração e Principais Descobertas

- **Maturidade geral:** toda a malha de CI está verde (`52/52` runs na janela, `98,24%` de cobertura global, `0` falhas em `549/549` testes focados e `7/7` k6 `schedule` aprovados). As correções do Ciclo 3 (`AC-MP-12`–`AC-MP-18`) e os ADRs `0052`–`0054` / `0059`–`0062` (entregues antes da janela) estão operacionais em `main`.
- **Descobertas abertas desta auditoria (`HEAD = 63764a63`):** a inspeção linha a linha revelou **8 diagnósticos abertos (`MP-DIAG-19` a `MP-DIAG-26`)**:
  1. **Reabertura silenciosa de pedido cancelado pelo admin (`MP-DIAG-19` — P0):** em `applyPaymentStatusTransition` (`lib/domain/orders.js:596-623`), um pedido `approved` cancelado manualmente pelo operador (`admin_cancelled_without_api_refund`) pode voltar silenciosamente a `paid` com re-reserva de estoque (ou ter `manual_refund_reason` sobrescrito para `late_approval_without_stock`) ao chegar um webhook/sync `approved` posterior.
  2. **Replay durável com pedido incompleto no checkout (`MP-DIAG-20` — P1):** em `pages/api/checkout.js:295-361,422-423`, um replay de `X-Idempotency-Key` durante corrida/multi-instância antes de `attachOrderPaymentInfo` pode devolver `HTTP 201` com `mp_payment_id = null` (sem QR Code/boleto) e cachear esse estado incompleto por `300 s`; erro de banco em `attachOrderPaymentInfo` após `POST /v1/orders` bem-sucedido cai no mesmo `catch` de rollback.
  3. **Preflight `mp:preflight` falso-verde (`MP-DIAG-21` — P1):** `evaluateMercadoPagoProductionReadiness` aprova `ready: true` (`exit 0`) mesmo quando `debit_card_policy` está `status: "fail"` ou quando credenciais não começam com `APP_USR-`, e o checklist manual ainda cita cron externo de `npm run orders:expire` pós-ADR-0062.
  4. **Configuração e lock do agendador automático (`MP-DIAG-22` — P1):** `Number("") === 0` em `resolveOrderExpirationSchedulerConfig` faz o template `.env.example` rodar a cada `1 min` com delay `0 ms` (não `5 min`/`15 s`); falha em `pg_advisory_unlock` libera conexão travada de volta ao pool (`client.release()` sem `true`); `/admin` e CLI não compartilham o advisory lock nem `runExpireAbandonedOrders`.

---

## 4.2. Mapeamento do Fluxo Atual (Atualizado em `19/12/2026` — `HEAD 63764a63`)

### Inventário Delta de Arquivos (Novos/Evoluídos desde o Ciclo 3)

| Camada | Arquivo (caminho real verificado) | Papel / Evolução Vigente |
|---|---|---|
| **Agendador & Manutenção** | [`instrumentation.js`](file:///home/gus/projetos/Caminhar/instrumentation.js), [`lib/maintenance/order-expiration-scheduler.js`](file:///home/gus/projetos/Caminhar/lib/maintenance/order-expiration-scheduler.js), [`lib/maintenance/expire-orders.js`](file:///home/gus/projetos/Caminhar/lib/maintenance/expire-orders.js) | Hook `register()` (runtime `nodejs`) iniciando varredura automática com `pg_try_advisory_lock(724001336)`, fail-closed sem `MP_ACCESS_TOKEN`, e núcleo compartilhado `runExpireAbandonedOrders` (ADR-0062). |
| **Migrations & Utilitários** | [`scripts/migrations/025-orders-idempotency-key.js`](file:///home/gus/projetos/Caminhar/scripts/migrations/025-orders-idempotency-key.js), [`scripts/migrations/026-orders-status-timestamps.js`](file:///home/gus/projetos/Caminhar/scripts/migrations/026-orders-status-timestamps.js), `utils/format-order-date.js` | `orders.idempotency_key` + índice único parcial `ux_orders_customer_idempotency_key` (ADR-0053); `paid_at` e `cancelled_at` com backfill e formatação `dd/mm/aaaa - HH:mm:ss` (ADR-0059). |
| **Conta do Visitante & Anti-Replay** | [`lib/infra/redis.js`](file:///home/gus/projetos/Caminhar/lib/infra/redis.js), [`lib/cache/cache.js`](file:///home/gus/projetos/Caminhar/lib/cache/cache.js), [`lib/auth/customer-auth.js`](file:///home/gus/projetos/Caminhar/lib/auth/customer-auth.js), [`lib/auth/google-id-token.js`](file:///home/gus/projetos/Caminhar/lib/auth/google-id-token.js), [`lib/domain/customers.js`](file:///home/gus/projetos/Caminhar/lib/domain/customers.js), [`pages/api/customer/auth.js`](file:///home/gus/projetos/Caminhar/pages/api/customer/auth.js) | `redisSetIfNotExists` / `claimOneTimeKey`, cookie `customerGoogleNonce` (`SameSite=Strict`, `Max-Age=900`), validação `timingSafeEqual` de `nonce`, `google_linked`/`has_password` em `/minha-conta` (ADR-0063, `eaef63c2`). |
| **Guardas & Testes Novos** | [`tests/unit/lib/maintenance/order-expiration-scheduler.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/maintenance/order-expiration-scheduler.test.js), [`tests/unit/tests-hygiene/jest-config.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/tests-hygiene/jest-config.test.js), [`jest.config.js`](file:///home/gus/projetos/Caminhar/jest.config.js), [`jest.config.db.js`](file:///home/gus/projetos/Caminhar/jest.config.db.js) | Cobertura do agendador ADR-0062, trava dos gates por arquivo/DB (`ADR-0060`) e exclusão de `*.db.test.js` do run jsdom (`0 skipped`). |

### As 6 Rotinas Ativas e Pontos de Validação

1. **Rotina 1 — Compra Direta / Checkout Transparente:** `ProductCard` (`modality === 'internal'`) → `/checkout/[id]` (refresh transparente único em `401`) → `POST /api/checkout` com `X-Idempotency-Key` (cache `300 s` + índice único parcial `orders.idempotency_key`, ADR-0053) → `createInternalOrder` (`FOR UPDATE`) → `createMercadoPagoPayment` (`POST /v1/orders`, retry único em `failed/processing_error` para PIX/boleto, ADR-0054) → `attachOrderPaymentInfo` ou `cancelFailedCheckoutOrder`. *(Endereçada no Ciclo 4: `409 CHECKOUT_IN_PROGRESS`/`503 CHECKOUT_PERSISTENCE_ERROR`, `ADR-0064`.)*
2. **Rotina 2 — Recepção Assíncrona de Webhooks:** `POST /api/webhooks/mercadopago` (`120 req/min`, HMAC v2 `±900 s`, binding estrito `query.data.id == body.data.id`, `400` em arrays/primitivos, `Cache-Control: no-store, private`, `503` retryable em `!current`, `eventId` canônico sem `body.action`/`body.type`). *(Endurecida no Ciclo 4, `ADR-0064`.)*
3. **Rotina 3 — Reconciliação Ativa Pull:** `reconcilePendingOrders` em `GET /api/customer/orders` (`parsePositiveInt` em `orderId`) e `GET /api/admin/orders` (cooldown `15 s` + single-flight por `mp_payment_id`, bypass `force=1`/`sync=1`). *(Endereçada no Ciclo 4, `ADR-0064`.)*
4. **Rotina 4 — Gestão Operacional, Estorno Opt-in e Produtos Internos:** `AdminSales.js` + `PUT /api/admin/orders` (trava `409` anti-reabertura, estorno `refund_payment: true`, `paid_at`/`cancelled_at` ADR-0059) e `PUT/POST/DELETE /api/admin/internal-products` isolado por `modality = 'internal'` (`PUT` rejeita `stock`/`shipping_cost` vazios). *(Endereçada no Ciclo 4, `ADR-0064`.)*
5. **Rotina 5 — Expiração Automática de Pedidos Abandonados:** `instrumentation.js` → `order-expiration-scheduler.js` (`parseOptionalMs`, `client.release(err)`, fail-closed sem `MP_ACCESS_TOKEN`) → `runExpireAbandonedOrders` (advisory lock único `724001336` compartilhado com CLI e `/admin`) → `expireAbandonedOrders` (cursor `(created_at, id)`, reconciliação prévia, `POST /v1/orders/{id}/cancel` antes de devolver estoque, invalidação `products:*`/auditoria em terminais, ADR-0052/0062/0064), além do CLI `npm run orders:expire` e do botão `"Expirar vencidos"` no `/admin`. *(Corrigida no Ciclo 4, `ADR-0064`.)*
6. **Rotina 6 — Preflight de Go-Live e Diagnóstico de Ambiente:** `npm run mp:preflight` (`evaluateMercadoPagoProductionReadiness` fail-closed em `debit_card`/prefixos `APP_USR-` + autoteste HMAC v2), `validateMercadoPagoEnv` (`scripts/check-env.js`) e `verify-mp-webhook.js`. *(Corrigida no Ciclo 4, `ADR-0064`; go-live HTTPS segue pendente.)*

### Cobertura Jest Atual do Ecossistema (`logs/coverage-output.log` — `19/12/2026`, `sha=1261724c`)

> **Baseline de auditoria (antes da execução do Ciclo 4):** os números desta tabela são o retrato de `19/12/2026` usado no diagnóstico `MP-DIAG-25`. A cobertura e as contagens pós-execução (`instrumentation.js` e `lib/maintenance/` gateados) estão no §4.12.

| Arquivo | % Stmts / Lines | % Branch | % Funcs | Gate / Notas |
|---|---|---|---|---|
| **Global do projeto (`All files`)** | **98,24%** | **90,72%** | **97,82%** | `273/273` suítes jsdom (`2.591` testes, `0` skipped; `14` `.db.test.js` isoladas em `jest.config.db.js`) |
| `lib/payment/mercadopago.js` | **99,50%** | **85,35%** | **100%** | Linhas descobertas: `371-372, 531-532` |
| `lib/payment/payment-status-messages.js` | **100%** | **91,91%** | **100%** | Linhas descobertas: `101, 188, 203, 224, 295-298, 309` |
| `lib/payment/reconcile-orders.js` | **95,52%** | **84,90%** | **100%** | Linhas descobertas: `13-18` (`pruneCooldownMap`) |
| `lib/maintenance/expire-orders.js` | **100%** | **84,61%** | **100%** | Sem `coverageThreshold` para `lib/maintenance/` (`MP-DIAG-25`) |
| `lib/maintenance/order-expiration-scheduler.js` | **91,82%** | **84,31%** | **100%** | Descobertas: `105-115, 123-128, 133` (`MP-DIAG-25`) |
| `instrumentation.js` | *Não coletado* | *Não coletado* | *Não coletado* | Fora de `collectCoverageFrom` em `jest.config.js` (`MP-DIAG-25`) |
| `lib/domain/orders.js` | **100%** | **86,73%** | **100%** | Gate arquivo: `94/82/100/94` |
| `lib/domain/products.js` | **100%** | **90,47%** | **100%** | — |
| `lib/domain/customers.js` | **100%** | **94,52%** | **100%** | — |
| `lib/auth/customer-auth.js` | **100%** | **98,30%** | **100%** | `customerGoogleNonce` (ADR-0063) |
| `lib/auth/google-id-token.js` | **96,83%** | **88,54%** | **100%** | — |
| `pages/api/checkout.js` | **100%** | **93,47%** | **100%** | Gate arquivo: `98/88/100/98` |
| `pages/api/webhooks/mercadopago.js` | **100%** | **95,00%** | **100%** | Gate arquivo: `94/85/100/94` |
| `pages/api/customer/orders.js` | **100%** | **100%** | **100%** | Gate arquivo: `100/95/100/100` |
| `pages/api/admin/orders.js` | **100%** | **98,07%** | **100%** | Gate arquivo: `96/82/100/96` |
| `pages/api/admin/internal-products.js` | **100%** | **85,93%** | **100%** | Gate arquivo: `98/82/100/98` |
| `pages/api/products.js` | **100%** | **96,75%** | **100%** | Gate arquivo: `98/90/100/98` |
| `pages/api/admin/stats.js` | **100%** | **100%** | **100%** | — |
| `pages/checkout/[id].js` | **98,58%** | **83,77%** | **100%** | Gate arquivo: `90/80/95/90` |
| `pages/minha-conta.js` | **100%** | **98,64%** | **100%** | Gate arquivo: `92/88/95/92` |
| `components/Admin/AdminSales.js` | **98,68%** | **87,71%** | **100%** | — |
| `components/Features/Products/ProductCard.js` | **100%** | **100%** | **100%** | — |
| `components/Features/Products/ProductList.js` | **100%** | **96,84%** | **100%** | — |
| `lib/api/rate-limit-keys.js` | **100%** | **100%** | **100%** | — |
| `hooks/usePerformanceMetrics.js` | **100%** | **92,85%** | **100%** | Subiu de `63,93% L` (Ciclo 3) para `100% L` |

### Participação dos Agentes na Janela (`ai-memory` × Git)

Todos os `18` commits da janela possuem autor Git único (`caminhar`). Cruzando com as `9` sessões da janela no `ai-memory`:
- **`antigravity-cli` (`5` sessões — `6ff0986b`, `2bd0c817`, `69c1e9cc`, `7b89f081`, `76190b98`):** commits `c11b8cb1` (CSS legado), `aaa78683`–`db0f8542` (Auditoria Agentes Ciclo 6 / `OC-32`–`41` / `OP-30`–`35`), `eaef63c2` (ADR-0063 Google H1/H4/H6 + `ML_ACCESS_TOKEN`) e `b2c5c60b` (consolidação documental pós-CI).
- **`open-code` (`4` sessões — `abe30ff0`, `fd5c34b2`, `9d66f59b`, `00e50fc9`):** commits `d6350a37` (verificação Design Ciclo 3), `39ae7f32`/`9043a2e0` (snapshot CI e validação do cron `diag-actions-cron.log`), `659ca130` (catálogo OpenCode `OC-38`) e `9053ea91`–`63764a63` (`ai-memory` upstream/colisão de títulos).
- **Commit sem sessão explícita no `ai-memory`:** `1261724c` (*ATT - Update and Skills*) — autoria individual de agente classificada como **não confirmada**.

---

## 4.3. Avaliação das Correções e Alterações Realizadas na Janela (`12/12 22:26` a `19/12 22:26 BRT`)

| Data / Commit | Escopo / Motivação | Arquivos Correlatos ao Ecossistema MP | Avaliação e Nível de Validação | Regressões / Lacunas |
|---|---|---|---|---|
| `15/12` (`ef884fb4`, `db0f8542`) | Ciclo 6 de agentes (`OC-32`–`41` / `OP-30`–`35`): guardas permanentes e remoção de pin/contagem fixa | `jest-config.test.js`, `api-handler-return.test.js`, `agent-docs-contract.test.js`, `.github/workflows/test-db-coverage.yml` | **Efetivamente validada** (CI `#262`/`#271`/`#277` e `#263`/`#272`/`#278` `success` + execuções Jest ao vivo `19/12`). | Nenhuma regressão. |
| `16/12` (`39ae7f32`, `9043a2e0`) | Validação do snapshot remoto do GitHub Actions e da sobrescrita do cron log | `docs/melhoria_agente.md` (`logs/diag-actions-cron.log` no host) | **Efetivamente validada** (CI `#264`/`#273`/`#279` e `#265`/`#274`/`#280` `success`; `diag-actions-cron.log` de `19/12` confirma `1` execução única). | Cadência externa do cron segue não determinada. |
| `17/12` (`eaef63c2`) | Google Sign-In `H1`/`H4`/`H6` e higiene `ML_ACCESS_TOKEN` (ADR-0063) | `redis.js`, `cache.js`, `customer-auth.js`, `google-id-token.js`, `customers.js`, `pages/api/customer/auth.js`, `pages/minha-conta.js`, `check-env.js`, `.env.example` | **Efetivamente validada** (CI `DB #271` ID `50544357430`, `E2E #280` ID `50544357274`, `Lint #286` ID `50544357414` + suítes locais `19/12`). | `ML_ACCESS_TOKEN` isolado em Modalidade A; `claimOneTimeKey` usa fallback local sem Upstash Redis (risco documentado no ADR-0063). |
| `19/12` (`1261724c`) | Update de dependências (`next 16.5.3`, `cypress 16.6.0`, `testcontainers 12.2.3`, `knip 6.57.0`) e skills | `package.json`, `package-lock.json`, `schema.knip.json` | **Efetivamente validada** (CI `DB #272` ID `50555994416`, `E2E #281` ID `50555994413`, `Lint #287` ID `50555994505` + `logs/coverage-output.log` `98,24%`). | Nenhuma regressão. |
| `19/12` (`b2c5c60b`) | Consolidação documental pós-CI em `1261724c` | `docs/PROJECT_tests.md`, `docs/melhoria_google.md`, `docs/melhoria_agente.md` | **Apenas documental / sem CI no snapshot** (posterior à captura de `21:07 BRT`; só Markdown). | Fora do snapshot local de `21:07 BRT` (`MP-DIAG-26`). |

> **Contexto histórico (anterior à janela, não contabilizado como atividade da semana):** as entregas de `05/12` a `12/12 21:29 BRT` (`ADR-0051`–`0054` e `ADR-0059`–`0062`, incluindo cancelamento ativo na expiração, idempotência durável, retry de `processing_error`, timestamps `paid_at`/`cancelled_at`, gates por arquivo/DB, agendador in-process e complementos de `orders.db.test.js`) já estão consolidadas em `main`. A revisão linha a linha do código vigente em `HEAD = 63764a63` identificou os defeitos `MP-DIAG-19`..`MP-DIAG-25` nesse conjunto histórico.

---

## 4.4. Validação dos 14 Processos do Mercado Pago (Estado Consolidado após a Execução do Ciclo 4 — `20/12/2026`)

> A coluna "Situação Real" foi reconciliada com a execução do Ciclo 4 ([ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md)); o retrato de auditoria de `19/12/2026` está preservado em §4.6 e as evidências de execução em §4.12.

| # | Processo Avaliado | Situação Real | Evidências e Observações Objetivas | Diagnósticos Relacionados |
|---|---|---|---|---|
| **1** | Comunicação entre o site e a API do Mercado Pago | **Implementado e validado** | `lib/payment/mercadopago.js` opera Orders API `/v1/orders` (`create`, `fetch`, `refund`, `cancel`), timeouts (`15 s`/`8 s`), `X-Idempotency-Key`, `selectPrimaryOrderPayment` e retry único em `failed/processing_error` (PIX/boleto). Ciclo 4 adicionou validação `MP_ORDER_ID_PATTERN` em `fetchMercadoPagoPaymentDetails` e guarda `MP_SANDBOX_ORDER_IN_PRODUCTION` em `cancelMercadoPagoOrder`. | `MP-DIAG-24` (resolvido) |
| **2** | Configuração de credenciais e ambientes | **Implementado e validado** *(go-live `live_mode: true` pendente)* | `check-env.js` coerente e `npm run mp:preflight` agora fail-closed em divergência `debit_card` e prefixos fora de `APP_USR-`/`TEST-`, com checklist 5 citando `instrumentation.js`/`ADR-0062`; `parseOptionalMs` aplica os defaults `300000`/`15000` mesmo com `""` em `.env.example`. Go-live `live_mode: true` pendente. | `MP-DIAG-21`, `MP-DIAG-22` (resolvidos) |
| **3** | Criação e identificação das transações | **Implementado e validado** | Reserva atômica `FOR UPDATE`, CPF/CNPJ módulo 11 e índice único parcial `ux_orders_customer_idempotency_key` ativos. Replay de pedido ainda em processamento (`mp_payment_id = null`) devolve `409 CHECKOUT_IN_PROGRESS` sem cache; falha de `attachOrderPaymentInfo` pós-MP devolve `503 CHECKOUT_PERSISTENCE_ERROR` sem cancelar o pedido local. | `MP-DIAG-20` (resolvido) |
| **4** | Processamento de pagamentos via PIX | **Implementado e validado** *(Sandbox/Jest/E2E mockado)* | QR Code, copia-e-cola, retry único `processing_error` (ADR-0054), polling `5 s` + `"Verificar pagamento agora"`. E2E PIX real sem `cy.intercept` segue deferido com justificativa (§4.12). | `MP-DIAG-25` (resolvido; E2E deferido) |
| **5** | Processamento de pagamentos via cartão de crédito | **Implementado e validado** *(Sandbox/Jest/E2E mockado)* | SDK JS v2, BIN, parcelas, recusa `402`, fallback `/v1/card_tokens` travado a `localhost` fora de produção, limpeza de estado e refresh transparente único em `401` no `/checkout/[id]` (dados do cartão não são reenviados se a sessão caducar e o pedido não é duplicado). | `MP-DIAG-24` (resolvido) |
| **6** | Processamento de pagamentos via cartão de débito | **Implementado e validado** *(débito direto depende de habilitação comercial externa)* | Pré-pago Elo validado no Sandbox e flag `MP_ENABLE_DEBIT_CARD` / `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` ativa; o preflight bloqueia divergência entre as duas flags (`AC-MP-23`). Débito direto segue dependente de habilitação externa no MP. | `MP-DIAG-21` (resolvido) |
| **7** | Processamento de pagamentos via boleto | **Implementado e validado** *(Sandbox/Jest/E2E mockado)* | Endereço completo, CPF/CNPJ módulo 11, linha digitável, `/staging/` → `/sandbox/`, retry único `processing_error` (ADR-0054), TTL `120 h`; agendador automático corrigido (§4.12). | `MP-DIAG-22` (resolvido) |
| **8** | Atualização dos estados das transações | **Implementado e validado** | `applyPaymentStatusTransition` protege `rejected`/`cancelled`/`refunded`/`charged_back` e preserva o cancelamento administrativo (`admin_cancelled_without_api_refund` → `late_approval_ignored`) contra reabertura em `approved` repetido; `reconciledTerminalCount > 0` invalida cache `products:*` e gera auditoria; agendador/CLI/`/admin` compartilham o advisory lock `724001336`. | `MP-DIAG-19`, `MP-DIAG-22`, `MP-DIAG-23` (resolvidos) |
| **9** | Recebimento e processamento de webhooks | **Implementado e validado** | `POST /api/webhooks/mercadopago` (`120/min`, `fetchMercadoPagoPaymentDetails` autoritativo, `503` retryable em `!current`, `no-store`, `400` em payloads inválidos); `eventId` canônico deriva apenas de campos assinados/determinísticos (`canonicalEventType_dataId_paymentStatus`), sem `body.action`/`body.type`. | `MP-DIAG-24` (resolvido) |
| **10** | Validação da autenticidade das notificações | **Implementado e validado** | HMAC-SHA256 v2 `±900 s`, binding estrito `query.data.id == body.data.id`, `400` em arrays/primitivos e cenário k6 de mismatch aprovado no CI; `eventId` estável mesmo com `body.action`/`body.type` variados. | `MP-DIAG-24` (resolvido) |
| **11** | Tratamento de pagamentos aprovados, pendentes, recusados e cancelados | **Implementado e validado** | Mensagens pt-BR, `formatGatewayPaymentDetail`, `paid_at`/`cancelled_at` (ADR-0059), estorno opt-in e proteção contra reabertura administrativa funcionam; `AdminSales.js` exibe toast fiel distinguindo erro, lock ocupado, resumo parcial, `keptPendingCount` e `reconciledTerminalCount`. | `MP-DIAG-19`, `MP-DIAG-23` (resolvidos) |
| **12** | Tratamento de erros e situações inesperadas | **Implementado e validado** | `AdminSales.js` não mascara `errorCount > 0`; `order-expiration-scheduler.js` libera a conexão com `client.release(err)` em falha de `pg_advisory_unlock`; `attachOrderPaymentInfo` pós-MP tem `503` próprio sem cancelar pedido local; `/checkout/[id]` renova sessão uma única vez em `401`. | `MP-DIAG-20`, `MP-DIAG-22`, `MP-DIAG-23`, `MP-DIAG-24` (resolvidos) |
| **13** | Segurança das operações | **Implementado e validado** | Isolamento `customers` × `users`, `customerGoogleNonce` (ADR-0063), `createAdminHandler` fail-closed, isolamento de `modality`, trava PCI, `no-store`, anti-`401` no estorno admin e hardening defensivo do Ciclo 4 (`parsePositiveInt`, `PUT` sem coerção de `''`, `APP_USR-` fail-closed). | `MP-DIAG-21`, `MP-DIAG-24` (resolvidos) |
| **14** | Testes automatizados e internos | **Implementado e validado** *(E2E PIX real deferido)* | `instrumentation.js` e `lib/maintenance/` incluídos em `collectCoverageFrom`/`coverageThreshold`; `jest.config.js` com gate dedicado (`branches: 82`, `functions: 95`, `lines: 92`, `statements: 92`); suítes nominais para `MP-DIAG-19`..`MP-DIAG-23`; evidências pós-execução em §4.12. E2E PIX real sem `cy.intercept` segue deferido. | `MP-DIAG-25`, `MP-DIAG-26` (resolvidos) |

---

## 4.5. Auditoria da Atuação dos Agentes (`12/12 22:26` a `19/12 22:26 BRT`)

### Pontos Positivos Verificados na Janela

1. **Disciplina de CI e pré-push:** **`52/52` execuções verdes** no GitHub Actions na janela (zero quebras de push, diferente das `4` falhas evitáveis registradas no Ciclo 3).
2. **Conformidade com `AGENTS.md` e documentos de arquitetura:** nenhuma mudança violou a separação Modalidade A × Modalidade B, a ordem das abas, o isolamento `customers` × `users` ou os contratos de `agent-docs-contract.test.js`; o commit `eaef63c2` atualizou `AGENTS`/arquiteturas/ADR-0063/`CHANGELOG.md` em conjunto e preservou `0` rotas novas e `0` ruído de console.
3. **Fortalecimento de guardas permanentes:** adição de `jest-config.test.js` (`ADR-0060`), scanner anti-`return handle*` sem `await` em `api-handler-return.test.js` e confirmação da sobrescrita única em `logs/diag-actions-cron.log`.

### Falhas e Pontos de Atenção no Processo (Alimentando `MP-DIAG-26`)

1. **Asserção agregada mascarando regressão em teste de preflight:** `tests/unit/scripts/check-mp-production-readiness.test.js:116` verifica `expect(reportBlocked.errors.length).toBeGreaterThanOrEqual(4)` sem checar individualmente o bloqueador de divergência `debit_card` nem prefixos inválidos — permitindo que `MP-DIAG-21` passasse verde.
2. **Contrato de `.env.example` não exercitado em teste unitário:** `order-expiration-scheduler.test.js` não testou valores vazios `""` (exatamente como o template `.env.example:140-142` declara), deixando escapar `Number("") === 0` (`MP-DIAG-22`).
3. **Sincronização cruzada incompleta pós-ADR-0062:** após criar `lib/maintenance/expire-orders.js` e o agendador in-process, `pages/api/admin/orders.js` manteve cópia inline da chamada a `expireAbandonedOrders` (sem advisory lock) e `check-mp-production-readiness.js:335` manteve o checklist manual citando cron externo de `npm run orders:expire`.
4. **Hiato de auditoria semanal e snapshot final:** `docs/melhoria_mercadopago.md` ficou 14 dias sem novo ciclo formal (`05/12` → `19/12`), e os `3` commits finais só-docs (`b2c5c60b`, `d3ff8c2e`, `63764a63`) ficaram após a captura de `logs/github-actions-snapshot.json` (`21:07 BRT`). No `ai-memory`, há `1` warning estrutural `duplicate` (`sessions/7b89f081` × `sessions/d131809c`, alheio ao MP).

> **Estado após a execução do Ciclo 4 (`20/12/2026`):** os 4 pontos acima foram endereçados por `AC-MP-28` ([ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md)) — asserções nominais por check, cobertura do parsing do `.env.example`, unificação do advisory lock em `runExpireAbandonedOrders` e cadência semanal de auditoria restabelecida (este ciclo). O `warning duplicate` do `ai-memory` é alheio ao Mercado Pago e permanece como item de manutenção.

---

## 4.6. Diagnóstico Detalhado dos Problemas (`MP-DIAG-19` a `MP-DIAG-26`)

### `MP-DIAG-19` — Reabertura silenciosa de pedido cancelado manualmente pelo admin em evento `approved` posterior
- **Identificação:** `MP-DIAG-19`
- **Classificação:** Novo no Ciclo 4 (origem histórica `ed8de005`/`4751bd49`, ADR-0044/0045) — **Confirmado**
- **Descrição:** Quando o operador cancela um pedido `approved` no `/admin` sem acionar estorno automático via API, `updateAdminOrder` (`lib/domain/orders.js:513-518`) grava `order_status = 'cancelled'`, `payment_status = 'approved'`, `stock_restored = true`, `needs_manual_refund = true` e `manual_refund_reason = 'admin_cancelled_without_api_refund'`. Se posteriormente chegar um webhook ou reconciliação ativa com `paymentStatus = 'approved'`, `applyPaymentStatusTransition` (`lib/domain/orders.js:596-623`) entra no ramo `nextPaymentStatus === 'approved' && current.order_status === 'cancelled'` sem checar `current.payment_status === 'approved'` nem `manual_refund_reason === 'admin_cancelled_without_api_refund'`:
  - se houver estoque disponível, o pedido é **reaberto silenciosamente para `order_status = 'paid'`**, re-reserva estoque, apaga `cancelled_at` (`L671`) e ainda mantém `needs_manual_refund = true`;
  - se faltar estoque, **sobrescreve** `manual_refund_reason` para `'late_approval_without_stock'` (`L613`), destruindo a trilha real de cancelamento administrativo.
- **Evidências:**
  - [`lib/domain/orders.js:513-518,596-623,668-671`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js#L513-L671).
  - [`components/Admin/AdminSales.js:838-846`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js#L838-L846) (depende de `manual_refund_reason === 'admin_cancelled_without_api_refund'` para instruir corretamente o operador).
- **Arquivos ou componentes envolvidos:** `lib/domain/orders.js`, `tests/unit/lib/domain/orders.test.js`, `tests/integration/domain/orders.db.test.js`.
- **Etapa em que ocorre:** Recepção de webhook/reconciliação ativa sobre pedido já aprovado e cancelado manualmente no painel.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* a regra de recuperação de aprovação tardia (`ADR-0044`) verificou apenas `nextPaymentStatus === 'approved' && current.order_status === 'cancelled'`, sem distinguir um pedido que *já estava* `approved` quando foi cancelado pelo operador (`ADR-0045`).
- **Impacto:** **Crítico (Integridade de Pedido / Estoque / Financeiro)** — um pedido cancelado pelo operador pode voltar a `paid`, consumir estoque já liberado, apagar `cancelled_at` e induzir envio físico indevido ou estorno duplicado.
- **Situação atual:** **Resolvido (20/12/2026)** — `MANUAL_REFUND_LOCKED_REASONS`/`applyPaymentStatusTransition` preserva `admin_cancelled_without_api_refund` (`late_approval_ignored`), sem reabrir o pedido nem re-reservar estoque; coberto em `orders.test.js` e `orders.db.test.js`.
- **Prioridade recomendada:** **P0 (Crítica)**

---

### `MP-DIAG-20` — Replay durável incompleto no checkout (`HTTP 201` sem cobrança) e rollback indiferenciado pós-MP
- **Identificação:** `MP-DIAG-20`
- **Classificação:** Novo no Ciclo 4 (origem histórica recente `e1eeb08f`, 05/12/2026 — ADR-0053) — **Confirmado**
- **Descrição:** Em `pages/api/checkout.js`, há duas vulnerabilidades de consistência na criação de pedidos:
  1. **Replay durável devolvendo pedido ainda sem `mp_payment_id`:** `createInternalOrder` grava `orders` com `idempotency_key` (`L308-315`) antes da chamada HTTP ao Mercado Pago (`L380`). Se uma segunda requisição com a mesma `X-Idempotency-Key` atingir outra instância (ou ignorar cache local) durante essa janela em voo (`1`–`15 s`), `findOrderByIdempotencyKey` (`L296`) ou o replay por `23505` (`L355`) devolve o registro com `mp_payment_id = null` (sem QR Code PIX nem linha digitável do boleto). O handler responde `HTTP 201` e `getOrSetCache` (`L423`) **ainda cacheia esse objeto incompleto por `300 s`**.
  2. **Falha de banco em `attachOrderPaymentInfo` pós-MP cai no rollback genérico:** na `L389-403`, se `createMercadoPagoPayment` tiver sucesso (cobrando/emitindo Order real no MP) mas `attachOrderPaymentInfo` falhar por erro transitório do PostgreSQL, o `catch` trata como erro do gateway e chama `cancelFailedCheckoutOrder`, podendo cancelar localmente e limpar `idempotency_key` sem cancelar a Order já criada no Mercado Pago.
- **Evidências:**
  - [`pages/api/checkout.js:295-304,355-361,378-403,421-426`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js#L295-L426).
  - [`lib/domain/orders.js:153-163,172-184`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js#L153-L184).
- **Arquivos ou componentes envolvidos:** `pages/api/checkout.js`, `lib/domain/orders.js`, `tests/integration/api/checkout.test.js`, `tests/integration/domain/orders.db.test.js`.
- **Etapa em que ocorre:** Submissão concorrente/retry com `X-Idempotency-Key` e persistência pós-resposta do gateway em `POST /api/checkout`.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* a camada durável do `ADR-0053` foi adicionada reusando `findOrderByIdempotencyKey` sem distinguir estado *em processamento* (`mp_payment_id === null && order_status === 'awaiting_payment'`), e `attachOrderPaymentInfo` ficou dentro do mesmo `try/catch` de `createMercadoPagoPayment`.
- **Impacto:** **Alto** — em rede instável ou múltiplas instâncias sem Redis compartilhado, o visitante recebe `201` sem instruções de pagamento por até `5 min` (ou tem cobrança criada no MP com pedido local cancelado se houver soluço do banco logo após o `POST /v1/orders`).
- **Situação atual:** **Resolvido (20/12/2026)** — `isCheckoutStillProcessing` devolve `409 CHECKOUT_IN_PROGRESS` com `Retry-After` sem cache; falha em `attachOrderPaymentInfo` após o gateway responde `503 CHECKOUT_PERSISTENCE_ERROR` sem cancelar o pedido local nem limpar a chave; coberto em `checkout.test.js` e `orders.db.test.js`.
- **Prioridade recomendada:** **P1 (Alta)**

---

### `MP-DIAG-21` — `npm run mp:preflight` falso-verde em divergência de `debit_card`, prefixos inválidos e checklist obsoleto
- **Identificação:** `MP-DIAG-21`
- **Classificação:** Novo no Ciclo 4 (regressão em `230bb2ad`, 05/12/2026 — AC-MP-17; comprovado empiricamente) — **Confirmado**
- **Descrição:** Três falhas em `scripts/maintenance/check-mp-production-readiness.js`:
  1. **Divergência `MP_ENABLE_DEBIT_CARD` × `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` não bloqueia `ready`:** o check `debit_card_policy` (`L324-328`) define `status: 'fail'`, mas não faz `errors.push(...)`. Como `ready` é `errors.length === 0` (`L339`), o CLI retorna `ready: true` (`exit 0`) com `[FAIL]` impresso.
  2. **Credenciais sem prefixo `APP_USR-` passam silenciosamente:** `L188-207` checa apenas `startsWith('TEST-')` e mistura `TEST-`/`APP_USR-`, aprovando qualquer string arbitrária em produção (ex.: `INVALID_PREFIX_TOKEN`).
  3. **Checklist manual desatualizado pós-ADR-0062:** `L335` ainda instrui agendar cron externo de `npm run orders:expire`, ignorando o agendador automático in-process (`instrumentation.js`).
- **Evidências:**
  - [`scripts/maintenance/check-mp-production-readiness.js:188-207,322-339`](file:///home/gus/projetos/Caminhar/scripts/maintenance/check-mp-production-readiness.js#L188-L339).
  - **Prova empírica executada ao vivo em `19/12/2026`:**
    - `PREFLIGHT_DEBIT_MISMATCH`: `{"ready":true,"errors":[],"debitCheck":{"id":"debit_card_policy","label":"Política comercial debit_card: backend=desabilitado, frontend=habilitado","status":"fail"}}`
    - `PREFLIGHT_INVALID_PREFIX`: `{"ready":true,"errors":[],"credCheck":{"id":"mp_credential_environment","status":"ok"}}`
- **Arquivos ou componentes envolvidos:** `scripts/maintenance/check-mp-production-readiness.js`, `tests/unit/scripts/check-mp-production-readiness.test.js`.
- **Etapa em que ocorre:** Gate pré-deploy de produção HTTPS (`npm run mp:preflight -- --strict`).
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* ausência de `errors.push(...)` ao construir o check `debit_card_policy`, checagem negativa (`!TEST-`) em vez de positiva (`APP_USR-`), e não atualização do texto estático ao entregar o `ADR-0062`.
- **Impacto:** **Alto** — permite ir a produção com `debit_card` visível no frontend mas bloqueado com `400` no backend (ou vice-versa), ou com credencial malformada/trocada sem reprovar o preflight.
- **Situação atual:** **Resolvido (20/12/2026)** — divergência de `debit_card` e prefixos fora de `APP_USR-`/`TEST-` empurram erro para `ready: false`/`exit 1`; checklist 5 cita `instrumentation.js`/`ADR-0062`; coberto por `check-mp-production-readiness.test.js`.
- **Prioridade recomendada:** **P1 (Alta)**

---

### `MP-DIAG-22` — Bugs de parsing de env (`"" → 0`), liberação de conexão PG travada e falta de lock compartilhado no agendador
- **Identificação:** `MP-DIAG-22`
- **Classificação:** Novo no Ciclo 4 (origem histórica recente `5625b88d`, 12/12/2026 06:47 BRT — ADR-0062; comprovado empiricamente) — **Confirmado**
- **Descrição:** Quatro fragilidades em `lib/maintenance/order-expiration-scheduler.js` e na integração com `admin/orders.js`:
  1. **`Number("") === 0` sobrepõe os defaults de `.env.example`:** em `L40-48`, `Number(env.ORDER_EXPIRATION_INTERVAL_MS)` converte `""` para `0` (`Number.isFinite(0) === true`). Como `.env.example:140-142` define `ORDER_EXPIRATION_INTERVAL_MS=""` e `ORDER_EXPIRATION_INITIAL_DELAY_MS=""`, copiar o template ativa varredura imediata no boot (`initialDelayMs: 0`) e **a cada `1 min` (`60000 ms`)** — 5× mais agressiva que o `5 min` / `15 s` do ADR-0062.
  2. **Conexão com advisory lock preso devolvida ao pool:** em `L119-134`, se `pg_advisory_unlock` lançar erro (ex.: falha transitória de rede), o `catch` apenas loga e o `finally` chama `client.release()` sem passar `true` (erro/descarte). Como o advisory lock é de sessão no PostgreSQL, uma conexão viva com o lock ainda retido volta ao pool e **bloqueia indefinidamente** os ciclos seguintes de expiração em todo o cluster.
  3. **Duplicação e falta de advisory lock em `PUT /api/admin/orders`:** `pages/api/admin/orders.js:180-187` chama `expireAbandonedOrders` diretamente (sem reusar `runExpireAbandonedOrders` nem o advisory lock `724001336`), podendo correr em paralelo ao agendador/CLI e disparar chamadas duplicadas de `GET`/`POST .../cancel` ao Mercado Pago. (O CLI também não usa o advisory lock.)
  4. **Invisibilidade operacional em produção:** quando `expiredCount === 0` mas há `reconciledToPaidCount > 0`, `keptPendingCount > 0` ou `reconciledTerminalCount > 0`, `L104-109` cai em `logger.debug`, invisível com `LOG_LEVEL=info` (padrão de produção).
- **Evidências:**
  - [`lib/maintenance/order-expiration-scheduler.js:40-48,104-109,119-134`](file:///home/gus/projetos/Caminhar/lib/maintenance/order-expiration-scheduler.js#L40-L134).
  - [`.env.example:138-142`](file:///home/gus/projetos/Caminhar/.env.example#L138-L142).
  - [`pages/api/admin/orders.js:180-187`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js#L180-L187).
  - **Prova empírica executada ao vivo em `19/12/2026`:** `SCHED_EMPTY: {"enabled":true,"disabledReason":null,"intervalMs":60000,"initialDelayMs":0,"hasMpToken":true,"isProduction":true}`.
- **Arquivos ou componentes envolvidos:** `lib/maintenance/order-expiration-scheduler.js`, `lib/maintenance/expire-orders.js`, `pages/api/admin/orders.js`, `scripts/maintenance/expire-abandoned-orders.js`, `tests/unit/lib/maintenance/order-expiration-scheduler.test.js`.
- **Etapa em que ocorre:** Boot do servidor, execução periódica de expiração de pedidos e acionamento manual via `/admin` ou CLI.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* uso de `Number(envVar)` sem checar string vazia antes de `Number.isFinite`, descarte omitido em `client.release(unlockError)` e criação do agendador sem migrar `admin/orders.js` para o helper/lock compartilhado.
- **Impacto:** **Alto** — carga 5× maior no PostgreSQL/Mercado Pago ao usar `.env.example`, risco de deadlock lógico do scheduler após falha transitória no unlock e chamadas duplicadas ao gateway em execuções concorrentes.
- **Situação atual:** **Resolvido (20/12/2026)** — `parseOptionalMs` trata `""` com defaults `300000`/`15000`, falha de unlock chama `client.release(err)` com `logger.warn`, `runExpireAbandonedOrders` concentra o lock `724001336` para agendador/CLI/`/admin` e a varredura loga em `info`/`warn`.
- **Prioridade recomendada:** **P1 (Alta)**

---

### `MP-DIAG-23` — Falha de invalidação/auditoria em `reconciledTerminalCount` e toast enganoso em `"Expirar vencidos"`
- **Identificação:** `MP-DIAG-23`
- **Classificação:** Novo no Ciclo 4 (origem `230bb2ad`/`5625b88d`) — **Confirmado**
- **Descrição:** Três lacunas de consistência e UX operacional na expiração de pedidos:
  1. **`reconciledTerminalCount > 0` não invalida cache `products:*`:** em `lib/maintenance/expire-orders.js:49` e `pages/api/admin/orders.js:189`, `invalidateCache('products:*')` só roda quando `summary.expiredCount > 0`. Se a reconciliação prévia descobrir `rejected`/`cancelled`/`refunded`/`charged_back`, `syncOrderPaymentStatus` devolve o estoque no banco, mas a vitrine pública permanece com cache desatualizado até expirar o TTL.
  2. **`reconciledTerminalCount > 0` não gera auditoria em `admin/orders.js:193`:** `logActivity` só dispara quando `expiredCount > 0 || reconciledToPaidCount > 0`.
  3. **Toast verde enganoso em `AdminSales.js:469-480`:** o botão `"Expirar vencidos"` lê apenas `expiredCount` e `reconciledToPaidCount`, ignorando `reconciledTerminalCount`, `keptPendingCount` e `errorCount`. Se o Mercado Pago falhar (`errorCount > 0`) e nenhum pedido expirar, o operador vê o toast **verde** `"Nenhum pedido vencido aguardando pagamento encontrado."` (sem saber da falha nem dos pedidos mantidos pendentes).
- **Evidências:**
  - [`lib/maintenance/expire-orders.js:49-51`](file:///home/gus/projetos/Caminhar/lib/maintenance/expire-orders.js#L49-L51).
  - [`pages/api/admin/orders.js:189-202`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js#L189-L202).
  - [`components/Admin/AdminSales.js:469-480`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js#L469-L480).
- **Arquivos ou componentes envolvidos:** `lib/maintenance/expire-orders.js`, `pages/api/admin/orders.js`, `components/Admin/AdminSales.js`.
- **Etapa em que ocorre:** Reconciliação e expiração manual/automática de pedidos `awaiting_payment`.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* quando `reconciledTerminalCount` e `keptPendingCount` foram adicionados ao resumo no Ciclo 3 (`AC-MP-14`), os consumidores (`expire-orders.js`, `admin/orders.js` e `AdminSales.js`) continuaram verificando apenas os contadores originais do `ADR-0045`.
- **Impacto:** **Médio** — vitrine exibindo produto como `"Esgotado"` após recusa/estorno reconciliado, lacuna de auditoria administrativa e ocultação de falhas do gateway ao operador.
- **Situação atual:** **Resolvido (20/12/2026)** — `expire-orders.js` invalida `products:*` e `admin/orders.js` audita quando `reconciledTerminalCount > 0`; `AdminSales.js` distingue erro, lock ocupado, resumo parcial e contadores reais.
- **Prioridade recomendada:** **P2 (Média)**

---

### `MP-DIAG-24` — Pontos residuais de hardening defensivo em webhook, gateway, APIs e sessão do checkout
- **Identificação:** `MP-DIAG-24`
- **Classificação:** Novo no Ciclo 4 (origem histórica `6424780`/`230bb2ad`/`e1eeb08f`) — **Confirmado**
- **Descrição:** Cinco pontos pontuais de endurecimento defensivo identificados na varredura horizontal:
  1. **`body.action` / `body.type` não assinados em `eventId` do webhook (`pages/api/webhooks/mercadopago.js:78,166`):** esses campos não integram o manifesto HMAC v2; um replay dentro de `±900 s` variando `body.action` gera novo registro em `payment_webhook_events` e nova chamada outbound `GET /v1/orders/{id}` (embora a transição de estado seja idempotente).
  2. **Assimetria de validação em `lib/payment/mercadopago.js`:** `cancelMercadoPagoOrder` (`L680-713`) não possui a guarda `MP_SANDBOX_ORDER_IN_PRODUCTION` que `refundMercadoPagoOrder` (`L565-572`) já impõe, e `fetchMercadoPagoPaymentDetails` (`L433-437`) não valida `paymentId` contra `MP_ORDER_ID_PATTERN` antes de montar o endpoint.
  3. **`Number(req.query.orderId)` em `pages/api/customer/orders.js:36`:** não usa `parsePositiveInt` (aceitando `'1e2'` como `100` ou `'0x10'` como `16` e strings com espaços; além de não rejeitar `typeof !== 'string'`).
  4. **Strings vazias em `PUT` parcial de `pages/api/admin/internal-products.js:37-48`:** comprovado empiricamente que `PUT { published: true, stock: '', shipping_cost: '' }` converte silenciosamente ambos para `0` (sobrescrevendo estoque/frete configurados caso o cliente envie campo vazio explícito).
  5. **Ausência de refresh transparente em `401` pós-1h em `pages/checkout/[id].js`:** como o `customerToken` dura `1 h` (`ADR-0046`), se o visitante abrir o checkout, aguardar >1 h preenchendo dados e enviar o pedido, `POST /api/checkout` retorna `401` sem tentativa automática de `POST /api/customer/auth { action: 'refresh' }`.
- **Evidências:**
  - [`pages/api/webhooks/mercadopago.js:78,166`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js#L78-L166).
  - [`lib/payment/mercadopago.js:433-437,565-572,680-713`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js#L433-L713).
  - [`pages/api/customer/orders.js:35-39`](file:///home/gus/projetos/Caminhar/pages/api/customer/orders.js#L35-L39).
  - [`pages/api/admin/internal-products.js:37-48`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js#L37-L48) — prova empírica: `PARTIAL_EMPTY_STR: {"success":true,"data":{"stock":0,"shipping_cost":0,"published":true}}`.
  - [`pages/checkout/[id].js:655-686`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js#L655-L686).
- **Arquivos ou componentes envolvidos:** `pages/api/webhooks/mercadopago.js`, `lib/payment/mercadopago.js`, `pages/api/customer/orders.js`, `pages/api/admin/internal-products.js`, `pages/checkout/[id].js`.
- **Etapa em que ocorre:** Webhook, chamadas outbound ao gateway, consulta de pedidos do cliente, `PUT` de produtos internos e submissão de checkout pós-1h.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* evoluções pontuais em datas distintas sem padronizar todos os helpers (`parsePositiveInt`, `MP_ORDER_ID_PATTERN`, `MP_SANDBOX_ORDER_IN_PRODUCTION` e tratamento de `''` no Zod).
- **Impacto:** **Médio** — exposição menor a amplificação de lookup no webhook, erro potencial de `stock`/`shipping_cost` zerado em `PUT` com `''`, validação ligeiramente frouxa em `orderId` e atrito de UX em checkout abandonado >1 h antes do envio.
- **Situação atual:** **Resolvido (20/12/2026)** — `eventId` canônico apenas com campos assinados, guarda `MP_ORDER_ID_PATTERN` em `fetchMercadoPagoPaymentDetails`, `MP_SANDBOX_ORDER_IN_PRODUCTION` em `cancelMercadoPagoOrder`, `parsePositiveInt` em `customer/orders.js`, `PUT` rejeita `stock`/`shipping_cost` vazios com `400` e `/checkout/[id]` tenta um único refresh transparente em `401`.
- **Prioridade recomendada:** **P2 (Média)**

---

### `MP-DIAG-25` — Lacunas de cobertura/gates em `instrumentation.js`/`lib/maintenance/`, regressões descobertas e E2E PIX real deferido
- **Identificação:** `MP-DIAG-25`
- **Classificação:** Novo/Evolução no Ciclo 4 (inclui item histórico deferido de `MP-DIAG-17`) — **Confirmado**
- **Descrição:** Embora a cobertura global esteja em `98,24%`:
  1. `instrumentation.js` não está em `collectCoverageFrom` (`jest.config.js:32-46`).
  2. `lib/maintenance/` não possui chave de `coverageThreshold` dedicada em `jest.config.js:56-166` (`order-expiration-scheduler.js` está em `91,82% L / 84,31% B`, com as linhas `105-115, 123-128, 133` descobertas — justamente o branch de erro no `pg_advisory_unlock` e logs de `errorCount`!).
  3. Ausência de testes unitários/DB dedicados para os cenários de `MP-DIAG-19` (`admin_cancelled_without_api_refund` + `approved`), `MP-DIAG-20` (corrida de replay com `mp_payment_id = null`), `MP-DIAG-21` (asserções individuais em `check-mp-production-readiness.test.js`), `MP-DIAG-22` (strings `""` de `.env.example` e erro em `pg_advisory_unlock`) e `MP-DIAG-23` (toast de erro/terminal em `AdminSales.test.js`).
  4. Permanece deferido (com justificativa técnica válida do Ciclo 3) o E2E real de compra PIX sem `cy.intercept` em `cypress/e2e/customer_products_real.cy.js`, pois `e2e-isolated.js` sobe `NODE_ENV=production` sem `MP_ACCESS_TOKEN`.
- **Evidências:**
  - [`jest.config.js:32-46,56-166`](file:///home/gus/projetos/Caminhar/jest.config.js#L32-L166).
  - [`logs/coverage-output.log`](file:///home/gus/projetos/Caminhar/logs/coverage-output.log) (`order-expiration-scheduler.js`: `91,82% L | 84,31% B`).
  - [`cypress/e2e/customer_products_real.cy.js`](file:///home/gus/projetos/Caminhar/cypress/e2e/customer_products_real.cy.js) (encerra antes do submit do pedido).
- **Arquivos ou componentes envolvidos:** `jest.config.js`, `tests/unit/lib/maintenance/order-expiration-scheduler.test.js`, `tests/unit/lib/domain/orders.test.js`, `tests/integration/domain/orders.db.test.js`, `tests/integration/api/checkout.test.js`, `tests/unit/scripts/check-mp-production-readiness.test.js`, `tests/unit/components/Admin/AdminSales.test.js`.
- **Etapa em que ocorre:** Qualidade contínua, cobertura e testes automatizados.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* `lib/maintenance/` e `instrumentation.js` foram criados em `12/12` (`ADR-0062`) depois dos gates do `ADR-0060` (`10/12`), sem atualização correspondente em `jest.config.js`.
- **Impacto:** **Médio** — deixa branches críticos do novo agendador sem trava contra regressão e permite reintrodução silenciosa dos bugs `MP-DIAG-19`..`MP-DIAG-23`.
- **Situação atual:** **Resolvido (20/12/2026; E2E PIX real segue deferido)** — `instrumentation.js` e `lib/maintenance/` entraram em `collectCoverageFrom`/`coverageThreshold` (`ADR-0064`), com suítes novas/ampliadas para `MP-DIAG-19`..`MP-DIAG-23`; o E2E PIX real sem `cy.intercept` permanece deferido por `e2e-isolated.js` subir `NODE_ENV=production` sem `MP_ACCESS_TOKEN` (§4.12).
- **Prioridade recomendada:** **P2 (Média)**

---

### `MP-DIAG-26` — Governança/processo dos agentes, asserções agregadas, hiato de ciclo e snapshot final
- **Identificação:** `MP-DIAG-26`
- **Classificação:** Recorrente/Evolução no Ciclo 4 (evolução de `MP-DIAG-18`) — **Confirmado**
- **Descrição:** Quatro pontos de processo/governança:
  1. Asserções agregadas (`errors.length >= 4` em `check-mp-production-readiness.test.js:116`) mascararam `MP-DIAG-21`.
  2. Falta de checklist pós-ADR verificando consumidores irmãos (`admin/orders.js` e `mp:preflight` não refletiram `ADR-0062`).
  3. Hiato de 14 dias entre o Ciclo 3 (`04/12`) e o Ciclo 4 (`19/12`) em `docs/melhoria_mercadopago.md` (deixando `ADR-0052`–`0054`/`0059`–`0062` sem auditoria semanal intermediária).
  4. `logs/github-actions-snapshot.json` (`21:07 BRT`) antecede os `3` commits só-docs finais (`b2c5c60b`, `d3ff8c2e`, `63764a63`), e o `ai-memory` mantém `1` warning estrutural `duplicate` (`sessions/7b89f081` × `sessions/d131809c`, alheio ao MP).
- **Evidências:**
  - [`tests/unit/scripts/check-mp-production-readiness.test.js:116`](file:///home/gus/projetos/Caminhar/tests/unit/scripts/check-mp-production-readiness.test.js#L116).
  - [`scripts/maintenance/check-mp-production-readiness.js:335`](file:///home/gus/projetos/Caminhar/scripts/maintenance/check-mp-production-readiness.js#L335).
  - [`logs/github-actions-snapshot.json`](file:///home/gus/projetos/Caminhar/logs/github-actions-snapshot.json) (`capturedAt: 2026-12-20T00:07:46.493Z`, `HEAD` do snapshot = `1261724c`).
- **Arquivos ou componentes envolvidos:** rotina semanal de auditoria, testes de preflight/scheduler, `docs/melhoria_mercadopago.md`, `logs/github-actions-snapshot.json`.
- **Etapa em que ocorre:** Revisão pós-ADR, escrita de testes e governança semanal.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* ausência de asserções nominais para cada check do preflight e falta de varredura de consumidores após a entrega do `ADR-0062`.
- **Impacto:** **Baixo-Médio** — aumenta risco de deriva documental/operacional e atrasa a detecção de bugs introduzidos em entregas intermediárias.
- **Situação atual:** **Resolvido (20/12/2026)** — asserções nominais no preflight, testes de parsing de `.env.example`, varredura pós-ADR dos consumidores e cadência semanal de auditoria adotadas (`ADR-0064`); go-live HTTPS (`live_mode: true`) permanece pendência operacional.
- **Prioridade recomendada:** **P3 (Baixa-Média)**

---

## 4.7. Plano de Ação Executado no Ciclo 4 (`AC-MP-21` a `AC-MP-28`)

> **Estado:** todos os itens abaixo foram implementados em `19–20/12/2026` sobre `HEAD 63764a63` e validados conforme §4.12 ([ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md)). O texto preserva o plano aprovado (objetivo, arquivos e critérios) como registro de rastreabilidade; os desvios pontuais de execução estão em §4.12.

### `AC-MP-21` — Bloquear reabertura de pedido cancelado pelo admin em evento `approved` posterior
- **Objetivo:** Impedir que `applyPaymentStatusTransition` reabra para `paid` ou altere `manual_refund_reason` de pedidos que já estavam `approved` quando cancelados manualmente pelo operador.
- **Problema que pretende resolver:** `MP-DIAG-19`.
- **Arquivos ou componentes envolvidos:** [`lib/domain/orders.js`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js), [`tests/unit/lib/domain/orders.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/domain/orders.test.js), [`tests/integration/domain/orders.db.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/domain/orders.db.test.js).
- **Alterações propostas:**
  1. Em `applyPaymentStatusTransition` (`lib/domain/orders.js:596-623`), antes de tentar re-reserva de estoque ou promover `order_status` para `'paid'`, verificar se `existingPayload?.manual_refund_reason === 'admin_cancelled_without_api_refund'` (ou se `current.payment_status === 'approved' && current.order_status === 'cancelled'`).
  2. Nesse caso, manter `order_status = 'cancelled'`, `stock_restored = true`, `cancelled_at` intacto, `needs_manual_refund = true` e `manual_refund_reason = 'admin_cancelled_without_api_refund'`, registrando apenas atualização de metadados informativos (`last_sync_at`/webhook) sem re-reservar estoque nem sobrescrever motivo.
  3. Adicionar testes unitários e em PostgreSQL real (`orders.db.test.js`) provando os dois cenários: (a) com estoque disponível e (b) sem estoque disponível.
- **Justificativa técnica:** Cancela a ambiguidade entre aprovação *tardia* (pedido expirou/foi cancelado enquanto ainda estava `pending`) e cancelamento *voluntário* de pedido já pago pelo operador.
- **Dependências:** Nenhuma mudança de schema ou API necessária.
- **Impactos esperados:** Integridade garantida de estoque, `cancelled_at` e instrução operacional no `/admin`.
- **Riscos:** Nenhum; aprovação tardia genuína (quando `current.payment_status !== 'approved'`) mantém 100% do comportamento de recuperação/alerta do `ADR-0044`.
- **Critérios de validação:** Novos testes em `orders.test.js` e `orders.db.test.js` comprovando preservação de `cancelled`, `cancelled_at`, estoque e `admin_cancelled_without_api_refund`.

---

### `AC-MP-22` — Endurecer replay durável incompleto e erro pós-MP em `POST /api/checkout`
- **Objetivo:** Impedir resposta `HTTP 201` cacheada com `mp_payment_id = null` em concorrência de `X-Idempotency-Key` e separar falhas de persistência pós-gateway do rollback de falha do Mercado Pago.
- **Problema que pretende resolver:** `MP-DIAG-20`.
- **Arquivos ou componentes envolvidos:** [`pages/api/checkout.js`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js), [`tests/integration/api/checkout.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/checkout.test.js), [`tests/integration/domain/orders.db.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/domain/orders.db.test.js).
- **Alterações propostas:**
  1. Ao detectar `replayed: true` em `pages/api/checkout.js` (`L297` ou `L355`), se `!existingOrder.mp_payment_id && existingOrder.order_status === 'awaiting_payment'`, responder **`HTTP 409`** com `Retry-After: 2` (`"Pedido em processamento; aguarde alguns segundos e consulte Minha Conta."`) e **não** gravar esse resultado no `getOrSetCache` de `300 s`.
  2. Separar o `try/catch` de `createMercadoPagoPayment` (`L379-387`) do `try/catch` de `attachOrderPaymentInfo` (`L389-392`): se o MP já devolveu `mpResult` e a gravação local falhar, **não** chamar `cancelFailedCheckoutOrder` (nem limpar `idempotency_key`); registrar `logger.error` crítico com `order.id` e `mpResult.mpPaymentId` para reconciliação operacional e responder `500`/`503` sem ocultar o risco de cobrança ativa.
- **Justificativa técnica:** Garante que uma corrida transitória multi-instância nunca envenene o cache nem entregue `201` sem QR Code/boleto, e impede cancelamento local silencioso sobre cobrança real já criada no gateway.
- **Dependências:** Atualizar testes em `checkout.test.js` (e verificar `bench-ground-truth.test.js` por tocar `pages/api/`).
- **Impactos esperados:** Checkout seguro sob retry rápido e deploys multi-instância.
- **Riscos:** Baixo; avaliar em `pages/checkout/[id].js` tratamento amigável para `409` em processamento.
- **Critérios de validação:** Testes em `checkout.test.js` provando `409` (não cacheado) para replay com `mp_payment_id = null` e não-execução de `cancelFailedCheckoutOrder` quando `attachOrderPaymentInfo` falha após `createMercadoPagoPayment` ter retornado sucesso.

---

### `AC-MP-23` — Tornar `npm run mp:preflight` fail-closed em `debit_card`, prefixos `APP_USR-` e atualizar checklist ADR-0062
- **Objetivo:** Eliminar falso-verde no preflight de produção e alinhar o checklist manual ao agendador automático in-process (`ADR-0062`).
- **Problema que pretende resolver:** `MP-DIAG-21`.
- **Arquivos ou componentes envolvidos:** [`scripts/maintenance/check-mp-production-readiness.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/check-mp-production-readiness.js), [`tests/unit/scripts/check-mp-production-readiness.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/scripts/check-mp-production-readiness.test.js).
- **Alterações propostas:**
  1. Quando `serverDebit !== clientDebit` (`L322-328`), chamar `errors.push(...)` explicando o desalinhamento entre `MP_ENABLE_DEBIT_CARD` e `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD`, para que `report.ready` seja `false` (`exit 1`).
  2. Em `mp_credential_environment` (`L188-207`), exigir `mpAccessToken.startsWith('APP_USR-') && mpPublicKey.startsWith('APP_USR-')` quando presentes (emitindo erro explícito se não atender).
  3. Atualizar o item 5 do `manualChecklist` (`L335`) para refletir que a expiração roda automaticamente via `instrumentation.js` / `ORDER_EXPIRATION_SCHEDULER` (`ADR-0062`), mantendo `npm run orders:expire` como execução manual/fallback.
  4. Substituir `expect(reportBlocked.errors.length).toBeGreaterThanOrEqual(4)` em `check-mp-production-readiness.test.js` por asserções nominais para cada bloqueador esperado.
- **Justificativa técnica:** Garante que o comando gate de go-live seja confiável e consistente com o status exibido em cada check.
- **Dependências:** Nenhuma.
- **Impactos esperados:** Bloqueio real de configurações inconsistentes antes de ativar `live_mode: true`.
- **Riscos:** Nenhum.
- **Critérios de validação:** `check-mp-production-readiness.test.js` validando explicitamente `ready: false` para divergência `debit_card` e para prefixos inválidos, além de confirmação do texto atualizado do checklist.

---

### `AC-MP-24` — Corrigir parsing de `""`, liberação de conexão PG com lock preso, lock compartilhado e observabilidade do agendador
- **Objetivo:** Assegurar que `.env.example` respeite `5 min`/`15 s`, que falhas no `pg_advisory_unlock` descartem a conexão com segurança, que `/admin` e CLI compartilhem o mesmo lock/helper e que reconciliações apareçam em `LOG_LEVEL=info`.
- **Problema que pretende resolver:** `MP-DIAG-22`.
- **Arquivos ou componentes envolvidos:** [`lib/maintenance/order-expiration-scheduler.js`](file:///home/gus/projetos/Caminhar/lib/maintenance/order-expiration-scheduler.js), [`lib/maintenance/expire-orders.js`](file:///home/gus/projetos/Caminhar/lib/maintenance/expire-orders.js), [`pages/api/admin/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js), [`scripts/maintenance/expire-abandoned-orders.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/expire-abandoned-orders.js), [`tests/unit/lib/maintenance/order-expiration-scheduler.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/maintenance/order-expiration-scheduler.test.js).
- **Alterações propostas:**
  1. Em `resolveOrderExpirationSchedulerConfig`: criar helper `parseOptionalMs(raw, fallback)` que trata `undefined`, `null` e `String(raw).trim() === ''` como `fallback` (`DEFAULT_INTERVAL_MS = 300000`, `DEFAULT_INITIAL_DELAY_MS = 15000`), evitando que `Number("") === 0` altere os defaults.
  2. Em `runScheduledOrderExpiration`: capturar erro de `pg_advisory_unlock` em `unlockErr` e chamar `client.release(unlockErr || undefined)` para destruir a conexão com lock pendente em vez de devolvê-la ao pool.
  3. Reutilizar um helper único com advisory lock `724001336` em `runExpireAbandonedOrders` (ou encapsular via `runScheduledOrderExpiration` respeitando flag `ignoreSchedulerToggle: true` em acionamento manual) tanto no botão `"Expirar vencidos"` (`pages/api/admin/orders.js`) quanto no CLI (`expire-abandoned-orders.js`), eliminando duplicação e corridas com o agendador.
  4. Em `runScheduledOrderExpiration`: emitir `logger.info` sempre que `expiredCount > 0 || reconciledToPaidCount > 0 || keptPendingCount > 0 || reconciledTerminalCount > 0`.
- **Justificativa técnica:** Elimina sobrecarga acidental 5× no banco/MP, previne travamento permanente do scheduler por lock retido em conexão reciclada e unifica o caminho de expiração.
- **Dependências:** Coordenar com `AC-MP-25` (invalidação de cache em `expire-orders.js`) e `AC-MP-27` (cobertura dos ramos de unlock/logs).
- **Impactos esperados:** Operação previsível e resiliente da expiração automática em single ou multi-instância.
- **Riscos:** Baixo; validar no `admin/orders.test.js` e `expire-abandoned-orders.test.js` o comportamento quando o lock já estiver ocupado (`skipped: true, reason: 'lock_not_acquired'`).
- **Critérios de validação:** Teste com `ORDER_EXPIRATION_INTERVAL_MS: ''` e `ORDER_EXPIRATION_INITIAL_DELAY_MS: ''` retornando `300000` / `15000`; teste com erro em `pg_advisory_unlock` provando `client.release(err)`; testes de `admin/orders.js` reusando o lock.

---

### `AC-MP-25` — Invalidação de cache, auditoria e feedback fiel em `"Expirar vencidos"` (`AdminSales.js`)
- **Objetivo:** Manter estoque em cache e trilha de auditoria sincronizados quando a expiração reconcilia status terminais, e reportar com transparência falhas e contadores reais ao operador.
- **Problema que pretende resolver:** `MP-DIAG-23`.
- **Arquivos ou componentes envolvidos:** [`lib/maintenance/expire-orders.js`](file:///home/gus/projetos/Caminhar/lib/maintenance/expire-orders.js), [`pages/api/admin/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js), [`components/Admin/AdminSales.js`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js), [`tests/unit/components/Admin/AdminSales.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/components/Admin/AdminSales.test.js), [`tests/integration/api/admin/orders.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/orders.test.js).
- **Alterações propostas:**
  1. Invalidar `products:*` quando `summary.expiredCount > 0 || summary.reconciledTerminalCount > 0` em `expire-orders.js` (única fonte após `AC-MP-24`).
  2. Registrar auditoria `EXPIRAR PEDIDOS ABANDONADOS` em `admin/orders.js` também quando `reconciledTerminalCount > 0` ou `errorCount > 0`, incluindo os `5` contadores reais.
  3. Em `AdminSales.js:469-480`: exibir `toast.error` (ou aviso parcial) quando `errorCount > 0`, incluir `reconciledTerminalCount` e `keptPendingCount` na mensagem de resumo e recarregar a lista / invalidar stats quando `expiredCount > 0 || reconciledToPaidCount > 0 || reconciledTerminalCount > 0`.
  4. Caso `runExpireAbandonedOrders` retorne `skipped: true, reason: 'lock_not_acquired'`, informar claramente `"Já existe uma verificação de vencidos em andamento. Tente novamente em instantes."`.
- **Justificativa técnica:** Evita que falhas do Mercado Pago pareçam ausência de pedidos vencidos e mantém o estoque público consistente.
- **Dependências:** Preferencialmente junto/após `AC-MP-24`.
- **Impactos esperados:** Diagnóstico imediato para o operador no `/admin` e cache consistente na vitrine.
- **Riscos:** Baixo.
- **Critérios de validação:** Novos casos em `AdminSales.test.js` (`errorCount > 0`, `reconciledTerminalCount > 0`, `keptPendingCount > 0`, `lock_not_acquired`) e `admin/orders.test.js`.

---

### `AC-MP-26` — Hardening defensivo em webhook (`eventId`), gateway, `customer/orders.js`, `internal-products.js` e refresh no checkout
- **Objetivo:** Fechar as 5 assimetrias defensivas identificadas na varredura horizontal.
- **Problema que pretende resolver:** `MP-DIAG-24`.
- **Arquivos ou componentes envolvidos:** [`pages/api/webhooks/mercadopago.js`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js), [`lib/payment/mercadopago.js`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js), [`pages/api/customer/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/customer/orders.js), [`pages/api/admin/internal-products.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js), [`pages/checkout/[id].js`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js).
- **Alterações propostas:**
  1. Em `pages/api/webhooks/mercadopago.js:166`: remover `action` não assinada da composição principal do `eventId` quando `x-signature` estiver presente (usar `${canonicalEventType}_${dataId}_${paymentStatus}`), evitando novas inserções e lookups `GET` apenas variando `body.action`.
  2. Em `lib/payment/mercadopago.js`: validar `MP_ORDER_ID_PATTERN` em `fetchMercadoPagoPaymentDetails` e adicionar a guarda `MP_SANDBOX_ORDER_IN_PRODUCTION` em `cancelMercadoPagoOrder` (espelhando `refundMercadoPagoOrder`).
  3. Em `pages/api/customer/orders.js:35-39`: substituir `Number(req.query.orderId)` por `parsePositiveInt` (rejeitando arrays, `'1e2'`, `'0x10'` com `400`).
  4. Em `pages/api/admin/internal-products.js:37-48`: no schema de `PUT`, rejeitar `stock: ''` / `shipping_cost: ''` com `400` ou ignorá-los como `undefined` (em vez de coagir silenciosamente para `0`).
  5. Em `pages/checkout/[id].js:655-686`: ao receber `401` no `POST /api/checkout`, tentar uma única vez `POST /api/customer/auth { action: 'refresh' }` (com a mesma `X-Idempotency-Key`) antes de exibir erro / redirecionar para `/entrar`.
- **Justificativa técnica:** Harmoniza validação, anti-replay e experiência pós-1h em todas as rotas irmãs do subsistema (`AGENTS.md` §7.9).
- **Dependências:** Respeitar os thresholds por arquivo em `jest.config.js` (especialmente `pages/api/customer/orders.js` `100/95/100/100` e `pages/api/webhooks/mercadopago.js` `94/85/100/94`).
- **Impactos esperados:** Superfície defensiva uniforme entre rotas públicas, admin, webhook e gateway.
- **Riscos:** Baixo; revisar testes existentes de webhook se algum cenário depender de dois eventos com mesmo `dataId` e `paymentStatus` mas `action` diferente (nenhuma transição de estado deve depender disso).
- **Critérios de validação:** Testes unitários/integração das 5 rotas + `rate-limit-keys.test.js` + `bench-ground-truth.test.js` verdes.

---

### `AC-MP-27` — Cobertura e gates para `instrumentation.js` / `lib/maintenance/` e suítes dos casos `MP-DIAG-19`..`23`
- **Objetivo:** Fechar a lacuna de thresholds pós-`ADR-0062` e travar com testes dedicados todas as correções das Fases 1 e 2.
- **Problema que pretende resolver:** `MP-DIAG-25`.
- **Arquivos ou componentes envolvidos:** [`jest.config.js`](file:///home/gus/projetos/Caminhar/jest.config.js), [`tests/unit/tests-hygiene/jest-config.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/tests-hygiene/jest-config.test.js), suítes de `order-expiration-scheduler`, `orders`, `orders.db`, `checkout`, `check-mp-production-readiness` e `AdminSales`.
- **Alterações propostas:**
  1. Adicionar `instrumentation.js` em `collectCoverageFrom` (com teste unitário curto validando guarda `NEXT_RUNTIME === 'nodejs'`).
  2. Adicionar chave `'lib/maintenance/'` em `coverageThreshold` (valores medidos arredondados para baixo após cobrir as linhas `105-115, 123-128, 133` de `order-expiration-scheduler.js`) e registrá-la em `jest-config.test.js`.
  3. Manter documentada a justificativa para o deferimento do E2E PIX real sem `cy.intercept` (ambiente `e2e-isolated.js` sem `MP_ACCESS_TOKEN`), ou criar modo opcional separado exclusivamente para homologação sandbox sob demanda.
- **Justificativa técnica:** Garante que o novo agendador crítico (`ADR-0062`) tenha a mesma proteção de ratchet que o resto do subsistema MP (`ADR-0060`).
- **Dependências:** Executar após `AC-MP-21`–`AC-MP-26`; rodar `npm test` + `npm run knip` (`AGENTS.md` §7.1, pois altera `jest.config.js`).
- **Impactos esperados:** Cobertura rastreada de ponta a ponta sobre todo o código de expiração automática.
- **Riscos:** Baixo.
- **Critérios de validação:** `npm run test:ci`, `npm run test:db:container`, `npm run knip` e `jest-config.test.js` verdes.

---

### `AC-MP-28` — Governança semanal, varredura pós-ADR e atualização do snapshot final
- **Objetivo:** Evitar novos hiatos de auditoria, asserções agregadas permissivas e deriva documental após ADRs.
- **Problema que pretende resolver:** `MP-DIAG-26`.
- **Arquivos ou componentes envolvidos:** rotina semanal de auditoria, `docs/melhoria_mercadopago.md` e execução de `npm run diag:actions:snapshot` no host.
- **Alterações propostas:**
  1. Manter cadência semanal regular em `docs/melhoria_mercadopago.md` (evitando hiato > 7–10 dias após entregas estruturais como `ADR-0052`–`0062`).
  2. Adotar como prática em revisões de preflight/config: exigir asserção nominal para cada erro/flag esperada (nunca `errors.length >= N` isolado) e testar sempre os valores literais de `.env.example` (incluindo `""`).
  3. Ao entregar novo ADR em `lib/maintenance/` ou `lib/payment/`, varrer no mesmo passo `scripts/maintenance/check-mp-production-readiness.js` e `pages/api/admin/orders.js` para evitar checklist ou duplicação desatualizados.
  4. Executar `npm run diag:actions:snapshot` após commits relevantes (nota: `b2c5c60b`/`d3ff8c2e`/`63764a63` são só-docs e dispensam micro-commit só para atualizar snapshot).
- **Justificativa técnica:** Reduz regressões silenciosas em testes de configuração e mantém a auditoria contínua alinhada ao código em produção.
- **Dependências:** Nenhuma técnica; depende apenas de adoção na próxima rodada autorizada.
- **Impactos esperados:** Auditorias mais precisas e menor risco de deriva pós-ADR.
- **Riscos:** Nenhum.
- **Critérios de validação:** Próximo ciclo semanal sem asserções agregadas em testes de preflight e com checklist `mp:preflight` 100% aderente aos ADRs aceitos.

---

## 4.8. Priorização (Alinhada às 7 Faixas do §8.5)

1. **Segurança e riscos críticos:**
   - `AC-MP-23` (`MP-DIAG-21` — **P1**: preflight `mp:preflight` falso-verde em `debit_card` divergente e prefixos não-`APP_USR-`)
   - `AC-MP-26` (`MP-DIAG-24` — **P2**: `action` não assinada no `eventId`, guarda `mp_*` em `cancelMercadoPagoOrder`, `parsePositiveInt` em `customer/orders.js`)
2. **Falhas que comprometem pagamentos e transações:**
   - `AC-MP-21` (`MP-DIAG-19` — **P0**: reabertura silenciosa de pedido `admin_cancelled_without_api_refund`)
   - `AC-MP-22` (`MP-DIAG-20` — **P1**: replay `201` incompleto no checkout e rollback pós-MP)
3. **Problemas de comunicação e processamento:**
   - `AC-MP-24` (`MP-DIAG-22` — **P1**: `Number("") === 0` no agendador e `client.release(err)` em falha de unlock)
   - `AC-MP-26` (`MP-DIAG-24` — **P2**: validação de `paymentId` em `fetchMercadoPagoPaymentDetails` e refresh `401` no checkout)
4. **Webhooks e atualização dos estados:**
   - `AC-MP-21` (`MP-DIAG-19` — proteção contra reabertura de cancelamento administrativo)
   - `AC-MP-25` (`MP-DIAG-23` — **P2**: invalidação `products:*`, auditoria e toast fiel em `AdminSales.js`)
   - `AC-MP-26` (`MP-DIAG-24` — `eventId` estável sem `body.action` não assinado)
5. **Testes e validações:**
   - `AC-MP-27` (`MP-DIAG-25` — **P2**: `instrumentation.js` e `lib/maintenance/` em `jest.config.js` + suítes dos casos `MP-DIAG-19`..`23`)
6. **Melhorias de arquitetura e organização:**
   - `AC-MP-24` (unificação `runExpireAbandonedOrders` + advisory lock entre scheduler, CLI e `/admin`)
   - `AC-MP-25` (UX e rastreabilidade operacional de `"Expirar vencidos"`)
7. **Melhorias nas instruções e procedimentos dos agentes:**
   - `AC-MP-28` (`MP-DIAG-26` — **P3**: asserções nominais, testes de `.env.example`, varredura pós-ADR e cadência semanal)

---

## 4.9. Sequência Lógica de Execução (Executada em `20/12/2026`)

> **Estado:** as Fases 1 a 3 foram concluídas na ordem abaixo; a Fase 4 teve `AC-MP-28` adotado como governança e o go-live HTTPS mantido como pendência operacional (§4.11/§4.12).

```
Fase 1 — Correções P0 e P1 de Integridade, Checkout, Preflight e Scheduler (Paralelo)
├── [Paralelo A] AC-MP-21 (orders.js: proteção admin_cancelled_without_api_refund)
├── [Paralelo B] AC-MP-22 (checkout.js: replay 409 em andamento + separação catch pós-MP)
├── [Paralelo C] AC-MP-23 (check-mp-production-readiness.js: fail-closed debit/APP_USR- + checklist ADR-0062)
└── [Paralelo D] AC-MP-24 (order-expiration-scheduler.js/expire-orders.js/admin/orders.js: "" + release(err) + lock único)

Fase 2 — Cache/UX Operacional e Hardening Defensivo
├── AC-MP-25 (depende de AC-MP-24: invalidação/auditoria terminal + toast fiel em AdminSales.js)
└── AC-MP-26 (eventId webhook, cancel/fetch guards, parsePositiveInt, PUT '', refresh 401 checkout)

Fase 3 — Blindagem de Cobertura e Gates (após Fases 1 e 2)
└── AC-MP-27 (instrumentation.js + lib/maintenance/ em jest.config.js + suítes unitárias/DB/API)

Fase 4 — Governança e Go-Live HTTPS Controlado (live_mode: true)
├── AC-MP-28 (práticas de revisão pós-ADR e cadência semanal)
└── Go-live HTTPS: npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict + compra controlada PIX/Cartão
```

---

## 4.10. Critérios de Validação para Futuras Implementações

1. **Testes Unitários, Integração e Cobertura (Jest):** `npm test` e `npm run test:ci` verdes (`0` falhas, `0` skipped, todos os thresholds respeitados incluindo `lib/maintenance/`), `npm run test:check-console-noise` com `0` ruídos.
2. **Provas dirigidas aos defeitos corrigidos:**
   - `orders.test.js` + `orders.db.test.js`: `approved` repetido não reabre `admin_cancelled_without_api_refund` nem altera `cancelled_at`/estoque;
   - `checkout.test.js`: replay com `mp_payment_id = null` devolve `409` sem cache `300 s`, e falha de `attachOrderPaymentInfo` pós-MP não chama `cancelFailedCheckoutOrder`;
   - `check-mp-production-readiness.test.js`: `ready: false` (`exit 1`) para divergência `debit_card` e prefixos diferentes de `APP_USR-`, com asserções nominais;
   - `order-expiration-scheduler.test.js`: `""` de `.env.example` resulta em `300000`/`15000` e erro em `pg_advisory_unlock` chama `client.release(err)`.
3. **PostgreSQL Real e E2E:** `npm run test:db:container` (ou CI `test-db-coverage.yml`) verde com `0` skips (`check-db-suites-ran.js`) e `npm run test:e2e:isolated` verde no Chrome for Testing.
4. **Gates Estáticos e Canário:** `npm run lint`, `npm run knip`, `npm run lint:workflows`, `npm run lint:chars`, `npm run security:check-sql`, `npm run security:check-credentials`, `rate-limit-keys.test.js`, `api-handler-return.test.js`, `jest-config.test.js` e `bench-ground-truth.test.js` com `0` erros.
5. **Preflight e Go-Live HTTPS:** `npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict` aprovado com `0` bloqueadores antes de ativar `live_mode: true`, seguido de 1 compra controlada PIX e 1 cartão validando webhook `200`, estoque, `/minha-conta`, `/admin` e logs do agendador in-process (`ADR-0062`).

---

## 4.11. Pendências e Limitações (Estado após a Execução do Ciclo 4 — `20/12/2026`)

1. **Diagnósticos:** `MP-DIAG-19` a `MP-DIAG-26` **resolvidos** em `20/12/2026` (`AC-MP-21` a `AC-MP-28`, [ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md)); não há diagnóstico aberto neste ciclo. Permanecem apenas as pendências operacionais e de ambiente listadas abaixo.
2. **Go-live HTTPS (`live_mode: true`) — pendência operacional, não de código:** exige domínio HTTPS definitivo e credenciais `APP_USR-`; o roteiro é `npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict` seguido de `1` compra controlada PIX e `1` cartão (§4.10, item 5). O preflight não foi executado contra `.env` real em respeito ao `AGENTS.md` §6 (avaliado por importação pura com variáveis sintéticas).
3. **E2E de compra PIX real (sem `cy.intercept`) — deferido desde o Ciclo 3:** `scripts/e2e-isolated.js` sobe `NODE_ENV=production` sem `MP_ACCESS_TOKEN`, então o fluxo real de gateway não é exercitável no harness isolado. Cobertura atual: Jest + integração + E2E mockado; a validação real fica para a janela de go-live (item 2).
4. **`npm run lint:workflows` — limitação do sandbox:** bloqueado sem rede ao baixar `actionlint 1.7.12` (`curl exit 22`); o gate roda no CI (`test-coverage.yml`) e não foi reexecutado localmente nesta rodada.
5. **Informações não confirmadas:** valores reais de `.env`/`.env.local` (ex.: `MP_*`, `ORDER_EXPIRATION_*`, `UPSTASH_REDIS_*`, `TRUST_PROXY`), autoria individual de agente no commit `1261724c` e periodicidade/configuração exata do cron externo de `diag:actions:snapshot` no host — **NÃO DETERMINADO**.
6. **Dependências externas:** domínio HTTPS definitivo, credenciais `APP_USR-` (`live_mode: true`), habilitação comercial de cartão de débito direto no Mercado Pago, publicação OAuth/origens HTTPS no Google Cloud Console (`H4`, `ADR-0063`) e eventual app OAuth do Mercado Livre para renovação automática de `ML_ACCESS_TOKEN` (`6 h`, Modalidade A).
7. **Pontos para investigação adicional:** suporte oficial a `expiration_time` na Orders API `/v1/orders` (registrado como não confirmado no `ADR-0052`) e comportamento do Mercado Pago quanto a reenvios do mesmo evento com `action` distinto sobre pedidos já cancelados manualmente pelo administrador — a guarda de `MP-DIAG-19` já cobre o efeito local, mas o comportamento do gateway segue **NÃO DETERMINADO**.
8. **Achados não bloqueantes da revisão Front-End-Checklist (`PR-05`) — Resolvido em `22/12/2026`:** todos os `7` itens (`B1`–`B7`) e respectivos módulos irmãos (`Público ↔ Privado`) foram confrontados, corrigidos e cobertos por testes sem violar regras de proteção nem criar novo ADR (`docs/adr/README.md`):
   - *`B1` (Associação de formulários):* [`pages/checkout/[id].js`](../pages/checkout/[id].js) centraliza `aria-describedby`/`aria-invalid` via `getFieldA11yProps` apontando para `#payer-document-helper`, `#card-number-helper` (`role="status"`) e `#checkout-form-error`, além de `name` nos campos; [`components/Admin/AdminSales.js`](../components/Admin/AdminSales.js) associa hints em `ShippingTypeSelect`, `#modal-order-status`, `#modal-refund-payment` e adiciona `id`/`name` na busca e filtros; [`components/Admin/fields/ImageUploadField.js`](../components/Admin/fields/ImageUploadField.js) e [`components/Admin/fields/ToggleField.js`](../components/Admin/fields/ToggleField.js) associam `hint`/`description`/`error` (`role="alert"` + `aria-invalid`).
   - *`B2` (Setas em `tablist`):* criado [`utils/keyboardNavigation.js`](../utils/keyboardNavigation.js) (`resolveRovingIndex`, `100%` de cobertura) aplicando `roving tabindex`, foco por `ref` e `ArrowLeft`/`ArrowRight`/`Home`/`End` em `AdminSales.js` (subabas de vendas), [`pages/admin.js`](../pages/admin.js) (`SECURITY_SUBTABS`), [`components/Admin/Tools/RateLimitViewer.js`](../components/Admin/Tools/RateLimitViewer.js) (incluindo `id`, `aria-controls` e `role="tabpanel"`), [`components/Admin/AdminUsers.js`](../components/Admin/AdminUsers.js) (`Home`/`End`), [`pages/entrar.js`](../pages/entrar.js) e [`components/Features/ContentTabs/index.js`](../components/Features/ContentTabs/index.js) (pulando `projeto1` desabilitado).
   - *`B3` (`radiogroup` do checkout):* opções de pagamento em `pages/checkout/[id].js` adotam `tabIndex={0/-1}` e `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`/`Home`/`End` com movimento de foco e limpeza de dados sensíveis do cartão.
   - *`B4` (`autoComplete`):* endereço em `pages/checkout/[id].js` recebe tokens padrão WHATWG (`postal-code` + `inputMode="numeric"`, `address-level1`, `address-line1`, `address-line2`, `address-level3`, `address-level2`), mantendo `#checkout-number` sem token inválido e `#modal-tracking-code` (`AdminSales.js`) com `autoComplete="off"`.
   - *`B5` (Paridade `401` e logout):* extraído [`utils/customerSessionRefresh.js`](../utils/customerSessionRefresh.js) (`refreshCustomerSession`, `100%` de cobertura), reutilizado em `pages/checkout/[id].js` (`handleCheckoutSubmit` e `verifyOrderStatus`) e [`pages/minha-conta.js`](../pages/minha-conta.js) (`GET /api/customer/orders` com refresh único, retry, redirect `/entrar?next=/minha-conta` e tratamento de `429`), além de `handleLogout` em `minha-conta.js` com estado `loggingOut` anti-duplo-clique, guarda `res.ok`/`try/catch` e sem redirecionar em erro.
   - *`B6` (`alt` duplicado / i18n):* miniaturas decorativas adjacentes ao nome/título em `AdminSales.js`, [`components/Admin/AdminProducts.js`](../components/Admin/AdminProducts.js) e [`components/Admin/AdminVideos.js`](../components/Admin/AdminVideos.js) passam a usar `alt=""`, e os previews de cabeçalho em `pages/admin.js` adotam `alt` em pt-BR.
   - *`B7` (Heading de erro/alertas):* `pages/checkout/[id].js` adiciona `<h1>Finalizar Compra</h1>` no carregamento e `<h1>Não foi possível carregar o checkout</h1>` no erro bloqueante antes do alerta, e em `completedOrder` move `<h1>Resumo do Pagamento (Mercado Pago)</h1>` para antes do alerta usando `<h2 className={styles.alertTitle}>{feedback.title}</h2>` (estilizado em [`pages/styles/CustomerPages.module.css`](../pages/styles/CustomerPages.module.css)); `pages/admin.js` promove o título de `permissionsLoadFailed` para `<h2 className={styles.alertTitle}>` (com [`components/Admin/styles/misc.module.css`](../components/Admin/styles/misc.module.css)).
   - *Validação desta entrega (`22/12/2026`):* criadas `2` suítes (`tests/unit/utils/{keyboardNavigation,customerSessionRefresh}.test.js`), ampliadas `12` suítes Jest e [`cypress/e2e/design_responsive_a11y.cy.js`](../cypress/e2e/design_responsive_a11y.cy.js); `npm run test:coverage:log` (**`276/276` suítes / `2.660/2.660` testes**, `0` skipped, `6/6` snapshots, global **`98,34% Stmts/Lines | 90,81% Branch | 98,02% Funcs`**), `test:check-console-noise` (`0` ruídos), `check-db-suites-ran.js --mode=jsdom`, `css-tokens.test.js` (`18/18`), `bench-ground-truth.test.js` (`16/16`), `lint:log`, `lint:chars` (`880`), `npm run lint:workflows` (`actionlint 1.7.12`), `security:check-sql` (`284`), `security:check-credentials` (`119`), `knip` e `npm run build` (`9/9`) todos `exit 0`; apenas as execuções com Docker (`test:db:container` / `test:e2e:isolated`, daemon `docker-down`) ficam pendentes de ambiente/CI.

---

## 4.12. Registro de Execução do Plano — Ciclo 4 (`19–20/12/2026`)

> Plano: §4.7–§4.10 (`AC-MP-21` a `AC-MP-28`). Decisão registrada em [ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md). Revisão de entrega: Front-End-Checklist (`PR-05`, arquivo completo tocado `AdminSales.js`/`pages/checkout/[id].js` e irmão cross-ambiente), com os achados A1–A4 corrigidos no fechamento do ciclo e os `7` achados não bloqueantes de §4.11 item 8 resolvidos em `22/12/2026`.

- **`AC-MP-21` (`MP-DIAG-19`) — cancelamento administrativo imutável:** `lib/domain/orders.js` introduz `MANUAL_REFUND_LOCKED_REASONS` (`admin_cancelled_without_api_refund`, `late_approval_without_stock`); em `applyPaymentStatusTransition`, um `approved` posterior sobre pedido já `approved` e cancelado manualmente mantém `order_status = 'cancelled'`, `stock_restored = true`, `cancelled_at` e `manual_refund_reason`, registrando apenas `late_approval_ignored`/`late_approval_ignored_at` e log de alerta — sem reabrir, sem re-reservar estoque e sem sobrescrever o motivo. Aprovação tardia genuína preserva o `ADR-0044`. Coberto em `orders.test.js` e `orders.db.test.js` (cenários com e sem estoque disponível).
- **`AC-MP-22` (`MP-DIAG-20`) — replay durável e falha pós-MP:** em `pages/api/checkout.js`, replay encontrado com `mp_payment_id = null` e `order_status = 'awaiting_payment'` (`isCheckoutStillProcessing`) responde `409 CHECKOUT_IN_PROGRESS` com `Retry-After: 2` e sem cache de `300 s`; o `catch` de `createMercadoPagoPayment` foi separado do de `attachOrderPaymentInfo`, que agora responde `503 CHECKOUT_PERSISTENCE_ERROR` (sem `cancelFailedCheckoutOrder` e sem limpar a chave de idempotência). Coberto em `checkout.test.js` e `orders.db.test.js`.
- **`AC-MP-23` (`MP-DIAG-21`) — preflight fail-closed:** `scripts/maintenance/check-mp-production-readiness.js` transforma divergência `MP_ENABLE_DEBIT_CARD` × `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` e credenciais fora de `APP_USR-`/`TEST-` em erro bloqueante (`ready: false`, exit `1`); o checklist manual (item 5) passa a citar o agendador in-process (`instrumentation.js`, `ADR-0062`), mantendo `npm run orders:expire` como fallback. Coberto por asserções nominais em `check-mp-production-readiness.test.js`.
- **`AC-MP-24` (`MP-DIAG-22`) — expiração unificada e lock único:** `lib/maintenance/expire-orders.js` (`runExpireAbandonedOrders`) concentra `pg_try_advisory_lock(724001336)` em conexão dedicada, devolve `{ skipped: true, reason: 'lock_not_acquired' }` quando ocupado, libera com `client.release(err)` e `logger.warn` se o unlock falhar e invalida `products:*` quando `!dryRun && (expiredCount > 0 || reconciledTerminalCount > 0)`. `lib/maintenance/order-expiration-scheduler.js` usa `parseOptionalMs` (`""` cai em `300000`/`15000`), delega a varredura ao helper, propaga `skipped`, registra `logger.info` para expirações/reconciliações/pendentes e `logger.warn` em erro. `pages/api/admin/orders.js` usa o mesmo helper e audita com os cinco contadores; o CLI `scripts/maintenance/expire-abandoned-orders.js` sai com `1` somente quando `errorCount > 0`.
- **`AC-MP-25` (`MP-DIAG-23`) — visibilidade operacional no `/admin`:** `components/Admin/AdminSales.js` (`handleExpireAbandonedOrders`) passou a ler `skipped`/`reason`, `reconciledTerminalCount`, `keptPendingCount` e `errorCount`; distingue lock ocupado, erro de conexão/HTTP, resumo parcial (`toast.error` com `duration: 10000`), resumo de sucesso (todos os contadores) e nenhum efeito; recarrega lista/stats apenas quando o estado mudou. (Ajustes A1/A3 da revisão: `keptPendingCount` incluído no resumo e `{ duration: 10000 }` nos toasts de pendência/erro.)
- **`AC-MP-26` (`MP-DIAG-24`) — hardening defensivo uniforme:** `pages/api/webhooks/mercadopago.js` deriva `eventId` apenas de `${canonicalEventType}_${dataId}_${paymentStatus}` (sem `body.action`/`body.type` não assinados); `lib/payment/mercadopago.js` valida `MP_ORDER_ID_PATTERN` em `fetchMercadoPagoPaymentDetails` (`400 MP_INVALID_PAYMENT_ID`) e `cancelMercadoPagoOrder` rejeita pedido simulado em produção (`400 MP_SANDBOX_ORDER_IN_PRODUCTION`); `pages/api/customer/orders.js` valida `orderId` com `parsePositiveInt`; `pages/api/admin/internal-products.js` rejeita `stock: ''`/`shipping_cost: ''` com `400` no `PUT` (mantendo a normalização para `0` no `POST`); e `pages/checkout/[id].js` renova a sessão uma única vez via `POST /api/customer/auth { action: 'refresh' }` quando `POST /api/checkout` retorna `401`, repetindo o checkout com a mesma `X-Idempotency-Key` (sem segundo refresh em novo `401`). (Ajustes A2/A4 da revisão: refresh `5xx`/erro de rede usa mensagem local genérica, `4xx` preserva a mensagem do servidor; `409`/`503` exibem orientação com link para `/minha-conta` dentro do `role="alert"` e não rotacionam a chave.)
- **`AC-MP-27` (`MP-DIAG-25`) — cobertura e gates:** `jest.config.js` inclui `instrumentation.js` em `collectCoverageFrom` (threshold por arquivo) e cria o grupo `'lib/maintenance/'` (`branches: 82`, `functions: 95`, `lines: 92`, `statements: 92`); criados `tests/unit/instrumentation.test.js` e ampliadas as suítes dos diagnósticos (`orders`, `checkout`, `webhooks`, `customer/orders`, `internal-products`, `mercadopago`, `order-expiration-scheduler`, `expire-abandoned-orders`, `check-mp-production-readiness`, `AdminSales`, `pages/checkout`). `jest-config.test.js` atualizado.
- **`AC-MP-28` (`MP-DIAG-26`) — governança:** asserções nominais por check no preflight (sem `objectContaining` agregado), testes de parsing do `.env.example`, varredura pós-ADR de consumidores irmãos ao alterar `lib/maintenance/`/`lib/payment/` e cadência semanal de auditoria adotadas; a regra de processo ficou registrada em `ADR-0064`.
- **Documentação reconciliada:** `docs/adr/0064-…md` + índice `docs/adr/README.md`, `docs/PROJECT_lib.md`, `docs/PROJECT_tests.md`, `CHANGELOG.md` e este documento (§4.2, §4.3, §4.4, §4.6, §4.7–§4.12).
- **Validação no estado final (árvore com as correções A1–A4, `HEAD 63764a63` + alterações não commitadas, `20/12/2026`):**
  - `npm run test:ci` — **exit `0`, `274/274` suítes, `2.626/2.626` testes, `6/6` snapshots**, cobertura global **`98,25% Stmts/Lines | 90,69% Branch | 97,84% Funcs`** (`instrumentation.js` `100/100/100/100`; `lib/maintenance/` `97,16% L | 87,35% B | 100% F` — `expire-orders.js` `96,87% L / 84,84% B`, `order-expiration-scheduler.js` `97,36% L / 88,88% B`).
  - `npm run test:db:container` — **exit `0`, `14/14` suítes, `120/120` testes** em PostgreSQL real (`jest.config.db.js`).
  - `npm run test:coverage:log` + `npm run test:check-console-noise -- logs/coverage-output.log` — **exit `0`**, `0` ruídos de console.
  - `npm run lint` (`exit 0`), `npm run lint:chars` (`exit 0`, `875` arquivos), `npm run security:check-sql` (`exit 0`, `285` arquivos), `npm run security:check-credentials` (`exit 0`, `120` arquivos), `npm run knip` (`exit 0`), `bench-ground-truth.test.js` (`16/16`) e `tests/unit/tests-hygiene/` (`7` suítes / `40` testes) — todos **exit `0`**.
  - **Limitação de ambiente:** `npm run lint:workflows` segue bloqueado no sandbox sem rede (`curl exit 22` ao baixar `actionlint 1.7.12`); o gate roda no CI.
- **Pendências remanescentes:** go-live HTTPS (`live_mode: true`) e E2E PIX real sem `cy.intercept` deferido (§4.11 itens 2 e 3); o backlog não bloqueante do Front-End-Checklist (§4.11 item 8) foi integralmente resolvido em `22/12/2026`.
# Ciclo 3 — 04/12/2026 (Auditoria Semanal)

## 3.1. Resumo da Auditoria

- **Data e horário da execução:** `04/12/2026, 23:54 (America/Sao_Paulo / BRT)` (`2026-12-04T23:54:16-03:00`).
- **Período efetivamente analisado:** `27/11/2026, 23:54 BRT` até `04/12/2026, 23:54 BRT` (últimos 7 dias móveis / 168 horas).
- **Fronteira histórica estrita:** os commits `4751bd49` (`26/11 22:58 BRT`, ADR-0045) e `98b4c186` (`27/11 19:14 BRT`), bem como os runs de CI de `27/11` manhã e as homologações Sandbox dos Pedidos `#20`–`#33` (`14/11`–`26/11`), pertencem a período anterior à janela e foram consultados exclusivamente para compreender a arquitetura e a implementação vigentes. Defeitos descobertos agora em código anterior à janela estão classificados como *Novos no Ciclo 3* com menção explícita à origem histórica.
- **Auditor:** Antigravity (Google DeepMind) — rotina semanal exclusivamente de auditoria, análise, diagnóstico e planejamento sobre `HEAD = 455d818b` (working tree limpo).
- **Fontes consultadas e evidências verificadas nesta rodada:**
  - Documentos normativos e arquiteturais: [`AGENTS.md`](file:///home/gus/projetos/Caminhar/AGENTS.md), [`docs/ARQUITETURA_SITE_PUBLICO.md`](file:///home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md) (atualizado em `2026-12-01`), [`docs/ARQUITETURA_SITE_PRIVADO.md`](file:///home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md) (atualizado em `2026-12-01`), [`docs/melhoria_mercadopago.md`](file:///home/gus/projetos/Caminhar/docs/melhoria_mercadopago.md), [`CHANGELOG.md`](file:///home/gus/projetos/Caminhar/CHANGELOG.md), ADRs [`0037`](file:///home/gus/projetos/Caminhar/docs/adr/0037-internal-sales-mercadopago-and-customer-accounts.md) a `0050` e [`.env.example`](file:///home/gus/projetos/Caminhar/.env.example) (nenhum `.env*` real lido, conforme `AGENTS.md` §6).
  - Histórico Git completo na janela: **`36` commits** (`e975f207` em `28/11 06:42 BRT` até `455d818b` em `04/12 23:50 BRT`), com leitura direta dos diffs relevantes (`077d71d7`, `e5c8bc6a`, `548100db`, `e975f207`, `835656d5`, `de7bb418`, `9b0ea831`, `775d925d`).
  - Memória cross-harness (`ai-memory`, `workspace: "pessoal"`, `project: "caminhar"`): disponível e consultada (`memory_briefing`, `memory_recent`, `memory_query`, `memory_read_page`) — **`22` sessões**, `9.166` observações e `28` páginas atualizadas nos últimos 7 dias (`_lint/report.md` com `0` warnings e `21` findings informativos em `2026-12-04T10:58:05Z`).
  - Logs locais e snapshot CI: [`logs/github-actions-snapshot.json`](file:///home/gus/projetos/Caminhar/logs/github-actions-snapshot.json) (`capturedAt: 2026-12-04T09:25:25.632Z`, `110` runs na janela `27/11–04/12`, `0` falhas ativas até `cb450842`, `3` falhas históricas superadas), [`logs/coverage-output.log`](file:///home/gus/projetos/Caminhar/logs/coverage-output.log) (`started_at=2026-12-05T02:36:53.399Z`, `git_sha=9451db21`, cobertura global `97,44% L | 89,66% B | 96,75% F`), `logs/tests-output.log`, `logs/eslint.log` e `logs/diag-actions-cron.log`.
  - **Execuções read-only ao vivo em `04/12/2026`:**
    - **27 suítes Jest focadas (MP, Vendas, Visitante, Produtos e Guardas de Higiene):** `27/27` suítes e `409/409` testes aprovados em `9,305 s`.
    - **7 gates estáticos e zero ruído de console:** `npm run lint` (`eslint .`, `0` erros/warnings), `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`, `0` erros), `npm run lint:chars` (`0` erros em `845` arquivos), `npm run security:check-sql` (`0` vulnerabilidades em `278` arquivos), `npm run security:check-credentials` (`0` ocorrências em `115` arquivos) e `npm run test:check-console-noise -- logs/coverage-output.log` (`console.error=0, console.warn=0, act=0, jsdom_nav=0`).
    - **Teste empírico isolado em `zod@4.6.7` (`--input-type=module`):** confirmou que `internalProductUpdateSchema.safeParse({ id: 10, published: true })` produz `{ success: true, data: { shipping_type: 'free', published: true } }`, comprovando o vazamento do default em `PUT` parcial (`MP-DIAG-13`).

### Principais Atividades Identificadas na Janela (`27/11 23:54` a `04/12 23:54 BRT`)

Dos `36` commits da semana, **`15` tocaram diretamente** componentes, rotas, domínio, testes ou documentação da integração Mercado Pago / Vendas Internas / Visitante / Produtos, e outros **`5`** alteraram infraestrutura correlata de CI, E2E, banco real e dependências:

1. **Conta do Visitante, Sessão de Checkout e `customer_refresh_tokens` (`28/11` — `e975f207`, `548100db`, `0618d3ab`, [ADR-0046](adr/0046-customer-refresh-tokens-activation-and-revocation.md)):**
   - Resiliência de [`pages/checkout/[id].js`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js) e [`pages/minha-conta.js`](file:///home/gus/projetos/Caminhar/pages/minha-conta.js) contra HTTP `429`/`5xx` em `GET /api/customer/auth` (exibindo `role="alert"` sem falso redirect para `/entrar`); adição de `Cache-Control: no-store, private` em [`pages/api/checkout.js`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js) e [`pages/api/customer/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/customer/orders.js); proteção `try/catch` em `customer/orders.js`; exclusão explícita de `/checkout`, `/checkout/*`, `/entrar` e `/minha-conta` do sitemap e `robots.txt` em `next-sitemap.config.js`.
   - Redução da validade stateless de `customerToken` (`24h` → `1h`, `HS256`) e ativação de `customerRefreshToken` opaco (`30d`, `SameSite=Strict; Path=/api/customer/auth`, hash SHA-256) com rotação atômica e revogação em `customer_refresh_tokens` ([`scripts/migrations/024-customer-refresh-tokens-indexes.js`](file:///home/gus/projetos/Caminhar/scripts/migrations/024-customer-refresh-tokens-indexes.js)).
2. **Design System e Responsividade em Vendas e Vitrine (`28/11` — `775d925d`, `67a13f4d`):**
   - Padronização visual da busca de Pedidos em [`components/Admin/AdminSales.js`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js) (lupa SVG + botão `"Limpar busca"`, raios `--border-radius-lg`), ajuste responsivo em `AdminDashboard.js` (empilhamento `.statColumns` em `≤ 480px`), contraste em `ProductCard.module.css`/`CustomerPages.module.css` e criação de `cypress/e2e/design_responsive_a11y.cy.js`.
3. **Endurecimento Transversal das APIs — Ciclo 2 (`29/11` — `077d71d7`, [ADR-0047](adr/0047-api-hardening-auth-refresh-uploads-rate-limit-and-cors.md)):**
   - Adição de header `Allow` em respostas `405` de `checkout.js`, `webhooks/mercadopago.js`, `customer/orders.js` e `customer/auth.js`; adição de `parsePositiveInt` + validação de tipo/tamanho de `search ≤ 200` em `pages/api/admin/internal-products.js` e `pages/api/products.js`; consolidação `18 → 7` queries em `pages/api/admin/stats.js` (mantendo 1 query agregada em `orders` e 1 em `products`); bloqueio de `DISABLE_RATE_LIMIT=true` em produção em `lib/cache/cache.js`; guarda permanente [`tests/unit/tests-hygiene/api-handler-return.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/tests-hygiene/api-handler-return.test.js) e novos thresholds em `jest.config.js`. *(Observação crítica: `pages/api/admin/orders.js` ficou fora da varredura deste commit — ver `MP-DIAG-15`.)*
4. **Correção do Filtro de Categoria e `staleTime` na Vitrine (`29/11` — `e5c8bc6a`):**
   - `hooks/useApiFetch.js` passou a controlar `staleTime` por chave completa (`url::options`), corrigindo descarte de filtros/paginação em `ProductList.js`; unificação de `normalizeProductCategory()`, `max(100)` e `category: item.category ?? ''` entre `pages/api/products.js`, `pages/api/admin/internal-products.js`, `AdminProducts.js` e `AdminSales.js`; inclusão do teste no seam real `ProductList.category.test.js` e cobertura SQL em `products.db.test.js`.
5. **Contratos Estáticos de SQL e Rate Limiting + Cobertura (`02–03/12` — `4279296d`, `835656d5`, `8ab0c69d`, `de7bb418`, `a36c584e`):**
   - Ampliação de `schema-sources.test.js` para validar SQL em `pages/api/`, `lib/auth/` e `lib/api/`, e criação de `admin-stats.db.test.js` (validando agregações em `orders` e `products` no PostgreSQL real).
   - Extração de [`lib/api/rate-limit-keys.js`](file:///home/gus/projetos/Caminhar/lib/api/rate-limit-keys.js) mapeando os prefixos `api:public:checkout:get:`, `api:public:checkout:`, `api:customer:orders:`, `api:webhooks:mercadopago:`, `api:admin:orders:get:`, `api:admin:order:` e `api:admin:internalproducts:` com contrato `rate-limit-keys.test.js`.
   - Silenciamento de ruído em `tests/integration/api/customer/orders.test.js`, criação do gate bloqueante `Verify Zero Jest Console Noise` (`test-coverage.yml`) e anti-skip `check-db-suites-ran.js` (`test-db-coverage.yml`), expansão de `tests/unit/lib/domain/orders.test.js` (`+106` linhas, `100% L / 83,17% B`), criação do E2E real sem mocks [`cypress/e2e/customer_products_real.cy.js`](file:///home/gus/projetos/Caminhar/cypress/e2e/customer_products_real.cy.js) e adição de `{ cache: 'no-cache' }` em `ProductList.js` (`a36c584e` após falha `#219`).
6. **Dependências, `coverage-db` e Migração do Cypress (`03–04/12` — `9b0ea831`, `46b57bfc`, `9451db21`, `a278f819`, `455d818b`):**
   - Bump `next` `16.4.6 → 16.5.0` e `cypress` `16.4.0 → 16.5.0` (`zod` mantido em `^4.6.7`); adição de `Verify Zero Jest Console Noise` ao `test-db-coverage.yml` ([ADR-0049](adr/0049-console-noise-gate-for-real-db-suite-and-quiet-dotenv.md)); e migração do Cypress do Electron para Chrome for Testing `158.0.8127.107` ([ADR-0050](adr/0050-cypress-chrome-for-testing-default-browser.md)) validando `checkout.cy.js` e `customer_products_real.cy.js` (`39/39` cenários).

### Situação Geral da Integração e Principais Descobertas

- **Maturidade geral:** a espinha dorsal (Orders API `/v1/orders`, HMAC v2, reconciliação ativa com cooldown/single-flight, estorno opt-in, expiração programática, isolamento de `modality`, `customer_refresh_tokens`, gates estáticos e cobertura global `97,44%`) está sólida e bem testada no CI.
- **Descobertas críticas desta auditoria (`HEAD = 455d818b`):** a inspeção linha a linha revelou **7 pontos em aberto (`MP-DIAG-12` a `MP-DIAG-18`)**, dos quais **2 são P0 (Críticos)** em código já presente no repositório e **1 é P1 (Alto)**:
  1. **Dessincronização entre o `data.id` autenticado e o processado no webhook (`MP-DIAG-12` — P0):** `pages/api/webhooks/mercadopago.js:29-30` assina `req.query['data.id']` mas processa `body.data.id` se ambos forem enviados com valores distintos, usa `body.id` (não autenticado pelo HMAC) como `eventId` na L117, e não valida tipos de `req.body`/`req.query`.
  2. **Regressão silenciosa de frete em `PUT` parcial de Produtos Internos (`MP-DIAG-13` — P0):** `internalProductFieldSchemas.shipping_type` (`pages/api/admin/internal-products.js:41`) usa `.optional().default('free')` e é reutilizado em `internalProductUpdateSchema` (`.partial()`). Qualquer `PUT` parcial — como alternar `Rascunho ↔ Publicado` via `toggleField` ou editar nome/preço enviando payload parcial — injeta `shipping_type: 'free'` na saída do Zod e **zera para `'free'` no PostgreSQL o frete configurado (`fixed` ou `calculated`)**. Comprovado empiricamente em `zod@4.6.7`.
  3. **Falhas lógicas na expiração automática `expireAbandonedOrders` (`MP-DIAG-14` — P1):** a rotina pode cancelar e restaurar estoque de pedidos cujo pagamento esteja `in_process`/`authorized` na API do MP (pois só preserva `details.paymentStatus === 'approved'`), pode sobrescrever `refunded`/`charged_back`/`rejected` como `'cancelled'`, aplica `LIMIT $1` antes do filtro de idade (causando *starvation* se houver `≥ 50` pedidos recentes), força `eventType: 'order'` para pagamentos legados e faz o CLI sair com código `0` mesmo com falhas de API se `expiredCount > 0`.

---

## 3.2. Mapeamento do Fluxo Atual (Atualizado em `04/12/2026`)

### Inventário Consolidado de Arquivos (Delta e Estado Atual)

Além dos módulos mapeados no Ciclo 2 (Seção 2.1), o ecossistema completo em `HEAD = 455d818b` inclui os seguintes arquivos criados/evoluídos após o Ciclo 2 ou durante a janela de `28/11`–`04/12`:

| Camada | Arquivo (caminho real verificado) | Papel / Evolução Atual |
|---|---|---|
| **Gateway & Mensagens** | [`lib/payment/mercadopago.js`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js), [`lib/payment/reconcile-orders.js`](file:///home/gus/projetos/Caminhar/lib/payment/reconcile-orders.js), [`lib/payment/payment-status-messages.js`](file:///home/gus/projetos/Caminhar/lib/payment/payment-status-messages.js) | Orders API `/v1/orders` (`create`, `fetch`, `refundMercadoPagoOrder`), `selectPrimaryOrderPayment`, HMAC v2 `±900s`, reconciliação com cooldown `15s` + single-flight (`force=1`/`sync=1`), `isDebitCardEnabled`, `formatGatewayPaymentDetail` e módulo 11 CPF/CNPJ. |
| **Domínio & Visitante** | [`lib/domain/orders.js`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js), [`lib/domain/products.js`](file:///home/gus/projetos/Caminhar/lib/domain/products.js), [`lib/domain/customers.js`](file:///home/gus/projetos/Caminhar/lib/domain/customers.js), [`lib/auth/customer-auth.js`](file:///home/gus/projetos/Caminhar/lib/auth/customer-auth.js) | `applyPaymentStatusTransition` (proteção `refunded`/`charged_back` + recuperação tardia), `updateAdminOrder` (trava `409` anti-reabertura + estorno), `expireAbandonedOrders`, `{ expectedModality }`, `normalizeProductCategory()` e `customer_refresh_tokens` (`1h` + `30d` rotativo). |
| **APIs & Rate Limit** | [`pages/api/checkout.js`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js), [`pages/api/webhooks/mercadopago.js`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js), [`pages/api/customer/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/customer/orders.js), [`pages/api/customer/auth.js`](file:///home/gus/projetos/Caminhar/pages/api/customer/auth.js), [`pages/api/admin/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js), [`pages/api/admin/internal-products.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js), [`pages/api/products.js`](file:///home/gus/projetos/Caminhar/pages/api/products.js), [`pages/api/admin/stats.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/stats.js), [`lib/api/rate-limit-keys.js`](file:///home/gus/projetos/Caminhar/lib/api/rate-limit-keys.js) | Idempotência `X-Idempotency-Key` `300s` (`getOrSetCache`), `Cache-Control: no-store, private` em checkout/customer, `createAdminHandler` em `admin/orders` e `internal-products`, isolamento de `modality`, `action: 'expire_abandoned'`, `refund_payment: true`, `7` queries agregadas em `stats.js` e mapa centralizado de prefixos `ENDPOINT_LIMITS`. |
| **Frontend Público & Admin** | [`pages/checkout/[id].js`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js), [`pages/minha-conta.js`](file:///home/gus/projetos/Caminhar/pages/minha-conta.js), [`pages/entrar.js`](file:///home/gus/projetos/Caminhar/pages/entrar.js), [`components/Features/Products/ProductCard.js`](file:///home/gus/projetos/Caminhar/components/Features/Products/ProductCard.js), [`components/Features/Products/ProductList.js`](file:///home/gus/projetos/Caminhar/components/Features/Products/ProductList.js), [`components/Admin/AdminSales.js`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js), [`hooks/useApiFetch.js`](file:///home/gus/projetos/Caminhar/hooks/useApiFetch.js), [`hooks/usePerformanceMetrics.js`](file:///home/gus/projetos/Caminhar/hooks/usePerformanceMetrics.js) | Trava HTTP local `/v1/card_tokens`, `X-Idempotency-Key` por tentativa, `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD`, tratamento `429`/`5xx`, `cache: 'no-cache'` e `staleTime` por chave na vitrine, botão `"Expirar vencidos"`, checkbox opt-in de estorno e exibição de `formatGatewayPaymentDetail`. |
| **Banco & Manutenção** | [`scripts/migrations/023-sales-customers-and-modalities.js`](file:///home/gus/projetos/Caminhar/scripts/migrations/023-sales-customers-and-modalities.js), [`scripts/migrations/024-customer-refresh-tokens-indexes.js`](file:///home/gus/projetos/Caminhar/scripts/migrations/024-customer-refresh-tokens-indexes.js), [`scripts/maintenance/check-mp-production-readiness.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/check-mp-production-readiness.js), [`scripts/maintenance/expire-abandoned-orders.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/expire-abandoned-orders.js), [`scripts/maintenance/verify-mp-webhook.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/verify-mp-webhook.js), [`scripts/check-env.js`](file:///home/gus/projetos/Caminhar/scripts/check-env.js) | Índices `customer_refresh_tokens`, preflight HTTPS `npm run mp:preflight`, cron CLI `npm run orders:expire`, homologação HMAC v2 e `validateMercadoPagoEnv`. |
| **Testes, E2E & Carga** | 17+ suítes Jest focadas MP/Visitante/Produtos + [`tests/integration/domain/orders.db.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/domain/orders.db.test.js) + `admin-stats.db.test.js` + `products.db.test.js` + `customers.db.test.js` + [`cypress/e2e/checkout.cy.js`](file:///home/gus/projetos/Caminhar/cypress/e2e/checkout.cy.js) + [`cypress/e2e/customer_products_real.cy.js`](file:///home/gus/projetos/Caminhar/cypress/e2e/customer_products_real.cy.js) + [`load-tests/security/mercadopago-security-test.js`](file:///home/gus/projetos/Caminhar/load-tests/security/mercadopago-security-test.js) | Cobertura de testes unitários/integração, SQL em PostgreSQL real, E2E mockado (`6` cenários em `checkout.cy.js`), E2E real (`2` cenários em `customer_products_real.cy.js`) e segurança/rate limit k6. |

### Rotinas Ativas e Pontos de Validação

1. **Rotina 1 — Compra Direta / Checkout Transparente:** `ProductCard` (`modality === 'internal'`) → `/checkout/[id]` (valida `/api/customer/auth` com tratamento de `429`/`5xx`, carrega `GET /api/checkout?productId=<id>`) → tokenização via SDK JS v2 (`localhost` fallback restrito fora de produção) → `POST /api/checkout` com `X-Idempotency-Key` (`getOrSetCache` `300s`, fingerprint `productId:quantity:paymentMethod`), rate limit `15/min`, `MP_ENABLE_DEBIT_CARD`, CPF/CNPJ módulo 11, reserva `SELECT ... FOR UPDATE`, `POST /v1/orders` e `attachOrderPaymentInfo` / `cancelFailedCheckoutOrder`.
2. **Rotina 2 — Recepção Assíncrona de Webhooks:** `POST /api/webhooks/mercadopago` (`120 req/min`, HMAC v2 `±900s`, `fetchMercadoPagoPaymentDetails` em produção ou com token sem status no corpo, `processMercadoPagoWebhookEvent` localizando pedido antes de gravar `event_key` e respondendo `503` retryable em `!current`, invalidando `products:*` apenas em `stockChanged`). *(Sujeita a `MP-DIAG-12`.)*
3. **Rotina 3 — Reconciliação Ativa Pull:** `reconcilePendingOrders` em `GET /api/customer/orders` (`60/min`) e `GET /api/admin/orders` (`60/min`), com cooldown `15s` + single-flight em memória e bypass `force=1`/`sync=1` para ações manuais (`"Verificar pagamento agora"` e `"Sincronizar MP"`).
4. **Rotina 4 — Gestão Operacional, Estorno Opt-in e Produtos Internos:** `AdminSales.js` + `PUT /api/admin/orders` (`createAdminHandler`, trava `409` anti-reabertura, estorno explícito `refund_payment: true` via `POST /v1/orders/{id}/refund`, auditoria `ESTORNAR E CANCELAR PEDIDO`) e `AdminCrudBase` em `/api/admin/internal-products` isolado por `modality = 'internal'`. *(Sujeita a `MP-DIAG-13` e `MP-DIAG-15`/`MP-DIAG-16`.)*
5. **Rotina 5 — Expiração Automática de Pedidos Abandonados:** `expireAbandonedOrders` via `npm run orders:expire` ou botão `"Expirar vencidos"` no `/admin` (`date_of_expiration` ou `24h` PIX/cartão / `120h` boleto, com reconciliação prévia quando há `MP_ACCESS_TOKEN`). *(Sujeita a `MP-DIAG-14`.)*
6. **Rotina 6 — Preflight de Go-Live e Diagnóstico de Ambiente:** `npm run mp:preflight` (`evaluateMercadoPagoProductionReadiness` + autoteste HMAC v2), `validateMercadoPagoEnv` (`scripts/check-env.js`) e `verify-mp-webhook.js`. *(Sujeita a `MP-DIAG-17`.)*

### Cobertura Jest Atual do Ecossistema (`logs/coverage-output.log` — `04/12/2026`, `sha=9451db21`)

| Arquivo | % Stmts / Lines | % Branch | % Funcs | Linhas / Notas |
|---|---|---|---|---|
| **Global do projeto (`All files`)** | **97,44%** | **89,66%** | **96,75%** | `262/276` suítes (`14` `.db.test.js` puladas localmente) |
| `lib/payment/mercadopago.js` | **99,67%** | **87,37%** | **100%** | Threshold `lib/payment/`: `90/80/95/90` |
| `lib/payment/payment-status-messages.js` | **100%** | **91,75%** | **100%** | Módulo 11 CPF/CNPJ, `isDebitCardEnabled`, `formatGatewayPaymentDetail` |
| `lib/payment/reconcile-orders.js` | **95,52%** | **84,90%** | **100%** | Descobertas L13–18 (`pruneCooldownMap > 500`) |
| `lib/domain/orders.js` | **100%** | **83,17%** | **100%** | Elevado na semana (`de7bb418`); `orders.db.test.js` cobre SQL real no CI |
| `lib/domain/products.js` | **100%** | **90,47%** | **100%** | `{ expectedModality }` e `normalizeProductCategory` |
| `lib/domain/customers.js` | **100%** | **94,52%** | **100%** | `customer_refresh_tokens` coberto em `customers.db.test.js` |
| `lib/auth/customer-auth.js` | **100%** | **97,91%** | **100%** | Subiu de `52,63% B` (Ciclo 2) para `97,91% B` |
| `pages/api/checkout.js` | **98,79%** | **87,28%** | **100%** | Descobertas L48–49, 137–138, 340 |
| `pages/api/webhooks/mercadopago.js` | **98,13%** | **87,62%** | **100%** | Threshold `pages/api/webhooks/`: `90/80/95/90` |
| `pages/api/customer/orders.js` | **100%** | **95,65%** | **100%** | — |
| `pages/api/admin/orders.js` | **97,61%** | **81,25%** | **100%** | Menor branch da camada API de pedidos |
| `pages/api/admin/internal-products.js` | **98,26%** | **79,36%** | **100%** | Menor branch entre APIs admin MP (`MP-DIAG-17`) |
| `pages/api/products.js` | **98,23%** | **89,26%** | **100%** | — |
| `pages/api/admin/stats.js` | **100%** | **100%** | **100%** | Coberto também em `admin-stats.db.test.js` |
| `components/Admin/AdminSales.js` | **98,60%** | **86,60%** | **100%** | Subiu de `32,25% F` (Ciclo 2) para `100% F` |
| `components/Features/Products/ProductCard.js` | **100%** | **100%** | **100%** | — |
| `components/Features/Products/ProductList.js` | **100%** | **96,84%** | **100%** | `ProductList.category.test.js` no seam real |
| `lib/api/rate-limit-keys.js` | **93,54%** | **66,66%** | **100%** | — |
| `hooks/usePerformanceMetrics.js` | **63,93%** | **70,96%** | **50%** | Sem suíte unitária dedicada de ciclo de vida |
| `pages/checkout/[id].js` e `pages/minha-conta.js` | *Não coletado* | *Não coletado* | *Não coletado* | Páginas excluídas de `collectCoverageFrom` em `jest.config.js` |

### Participação dos Agentes na Janela (`ai-memory` × Git)

Todos os `36` commits possuem autor Git único (`caminhar`). Cruzando os registros do `ai-memory` (`22` sessões na janela de 7 dias) com os timestamps e escopos dos commits:
- **`antigravity-cli`:** conduziu os Ciclos 4–6 da Auditoria Google/Visitante (`28/11` — `e975f207`, `548100db`, `0618d3ab`), correção de `useApiFetch`/categoria em Produtos (`29/11` — `e5c8bc6a`), auditorias de agentes e logs/CI/E2E (`01–04/12` — `4279296d`, `4368c67d`, `835656d5`, `8ab0c69d`, `de7bb418`, `a36c584e`, `6a459ce2`).
- **`open-code`:** conduziu manutenção de modelos FREE e `opencode_console` (`01–03/12` — `e5a32583`, `7d438033`), limpeza de `_lint/report.md` (`02/12`), correção do ruído `dotenv` em `coverage-db` (`04/12` — `46b57bfc`, ADR-0049) e migração do Cypress para Chrome for Testing (`04/12` — `9451db21`, `a278f819`, `455d818b`, ADR-0050).
- **Commits sem atribuição explícita de sessão:** `fd97b388`, `775d925d`, `67a13f4d`, `077d71d7`, `397b298c`, `9b0ea831` — autoria individual de agente classificada como **não confirmada** (embora o escopo técnico de `077d71d7` apareça documentado em páginas posteriores de auditoria).

---

## 3.3. Avaliação das Correções e Alterações Realizadas na Janela (`27/11 23:54` a `04/12 23:54 BRT`)

| Data / Commit | Problema Motivador | Arquivos MP/Relacionados | O Que Foi Feito | Avaliação e Nível de Validação | Regressões / Lacunas Restantes |
|---|---|---|---|---|---|
| 28/11 (`e975f207`, `548100db`, `0618d3ab`) | Hardening sessão visitante/Google, `noindex`, `Cache-Control` e ativação `customer_refresh_tokens` (ADR-0046) | `customer-auth.js`, `customers.js`, `pages/api/customer/{auth,orders}.js`, `pages/api/checkout.js`, `pages/checkout/[id].js`, `pages/minha-conta.js`, `next-sitemap.config.js`, migration `024` | JWT `1h` + refresh `30d` rotativo no banco, `no-store` em checkout/orders, guarda `429`/`5xx`, exclusão `noindex` no sitemap e índice DB. | **Efetivamente validada** (Jest local + PostgreSQL local `24/24` migrations + CI `test-db-coverage.yml` Run `46146061096` `12/12` suítes). | Mantém pendências externas do Google (`H1` nonce, `H4` smoke produção) fora de código MP. |
| 28/11 (`775d925d`, `67a13f4d`) | Alinhamento Design System em `AdminSales`, `CustomerPages` e `ProductCard` | `AdminSales.js`, `AdminSales.module.css`, `CustomerPages.module.css`, `ProductCard.module.css`, `AdminDashboard.js`, `design_responsive_a11y.cy.js` | Lupa/limpar busca em Pedidos, raios `8px`, empilhamento mobile `.statColumns`, contraste tokens e E2E 4 viewports. | **Efetivamente validada** (`AdminSales.test.js` + `css-tokens.test.js` + CI `E2E Isolated` `#197`). | Nenhuma regressão conhecida. |
| 29/11 (`077d71d7`) | Endurecimento transversal das APIs (ADR-0047): `Allow` `405`, `parsePositiveInt`, `stats` `18→7`, guarda `void` | `pages/api/{checkout,webhooks/mercadopago,products}.js`, `pages/api/customer/{orders,auth}.js`, `pages/api/admin/{internal-products,stats}.js`, `lib/cache/cache.js`, `jest.config.js` | `Allow` em `405`, `parsePositiveInt` e `search ≤ 200` em `internal-products.js`/`products.js`, `stats.js` consolidado, trava `DISABLE_RATE_LIMIT` em prod. | **Parcialmente validada** (gates CI `#204` verdes para as rotas alteradas). | **Lacuna de varredura (`MP-DIAG-15`):** omitiu `pages/api/admin/orders.js` (que continuou com `parseInt`, sem rejeitar arrays em `req.query` nem validar enums). |
| 29/11 (`e5c8bc6a`) | Filtro de Categoria intermitente em Produtos e paridade Produtos × Produtos Internos | `useApiFetch.js`, `ProductList.js`, `lib/domain/products.js`, `pages/api/products.js`, `pages/api/admin/internal-products.js`, `AdminSales.js` | `staleTime` por chave, `<select>` sem debounce, `normalizeProductCategory`, `max(100)`, `category: item.category ?? ''` em `AdminSales.js`. | **Efetivamente validada** (seam real `ProductList.category.test.js` + `products.db.test.js` + CI `#206`/`#191`/`#200`). | Não detectou o vazamento de `.default('free')` em `shipping_type` no `PUT` parcial de `internal-products.js` (`MP-DIAG-13`). |
| 02/12 (`4279296d`, `4368c67d`) | SQL fora de `lib/domain/` sem validação estática/DB e inchaço documental | `schema-sources.test.js`, `admin-stats.db.test.js`, `ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md` | Validação estática de SQL em `pages/api/` (incluindo `orders`/`products` em `stats.js`), teste Testcontainers em `stats.js` e compactação das arquiteturas. | **Efetivamente validada** (CI `test-db-coverage.yml` `#197`–`#198` `success`; `schema-sources.test.js` verde ao vivo). | `admin-stats.db.test.js` gerou `DeprecationWarning` em `pg` (corrigido em `46b57bfc`). |
| 02/12 (`835656d5`) | Lacunas de prefixos `rate-limit-keys` e ruído de `console.error` em `customer/orders.test.js` | `lib/api/rate-limit-keys.js`, `rate-limit-keys.test.js`, `tests/integration/api/customer/orders.test.js` | Mapeou todos os prefixos MP/Checkout/Webhook/AdminOrders/InternalProducts no painel de Rate Limiting e silenciou erro esperado em `orders.test.js`. | **Efetivamente validada** (`rate-limit-keys.test.js` + `customer/orders.test.js` verdes ao vivo e CI `#219`/`#213`). | Nenhuma regressão. |
| 03/12 (`9b0ea831`) | Bump `next`/`cypress` `16.4.6 → 16.5.0` e skills | `package.json`, `package-lock.json` (`zod` mantido `^4.6.7`) | Atualização de pacotes de runtime, build e E2E. | **Validada após hotfix** (`7d438033` / CI `#221`). | Quebrou temporariamente `Lint & Test Coverage Gate #220` no `bench-ground-truth.test.js` por mudança de path de docs em `next@16.5.0`. |
| 03/12 (`8ab0c69d`, `de7bb418`, `a36c584e`) | Cobertura `orders.js`, gate anti-skip DB, anti-ruído console e E2E real sem `cy.intercept` | `orders.test.js`, `customer_products_real.cy.js`, `ProductList.js`, `e2e-isolated.js`, `test-coverage.yml`, `test-db-coverage.yml` | Elevou `orders.js` para `100% L / 83,17% B`; criou E2E real listando vitrine `internal`/`external` + login + abertura `/checkout/[id]`; adicionou `{ cache: 'no-cache' }`. | **Validada no CI `#220`–`#223` após ajuste `a36c584e`**. | `de7bb418` quebrou `E2E Isolated #219` por cache `stale-while-revalidate` e colisão de seletor; `customer_products_real.cy.js` para antes de enviar o pedido (`MP-DIAG-17`). |
| 04/12 (`46b57bfc`, `9451db21`, `a278f819`, `455d818b`) | Ruído `dotenv` no `coverage-db` (ADR-0049) e migração Cypress Electron → Chrome for Testing (ADR-0050) | `test-db-coverage.yml`, `admin-stats.db.test.js`, `cypress.config.js`, `scripts/cypress/*`, `e2e.yml` | Gate anti-ruído em `coverage-db`; serialização `pg` em `admin-stats.db.test.js`; Chrome for Testing `158` (`39/39` E2E em 9 specs). | **Validada segundo `CHANGELOG.md`/sessão `8980baee`** (`a278f819` runs `47469075737`, `47469075678`, `47469075771`). | `9451db21` quebrou `knip` no CI `47443609083` sem `.cache/chrome-for-testing/` (corrigido em `a278f819`); snapshot local ficou em `cb450842`. |

---

## 3.4. Validação dos 14 Processos do Mercado Pago (Situação Real em `04/12/2026`)

| # | Processo Avaliado | Situação Real | Evidências e Observações Objetivas | Diagnósticos Relacionados |
|---|---|---|---|---|
| **1** | Comunicação entre o site e a API do Mercado Pago | **Implementado e validado** *(com ressalva em erro `401`)* | `lib/payment/mercadopago.js` implementa Orders API `/v1/orders` (`POST`, `GET /v1/orders/{id}`, `GET /v1/payments/{id}`, `POST /v1/orders/{id}/refund`), timeouts (`15s`/`8s`), `X-Idempotency-Key` e `selectPrimaryOrderPayment`. Falha apenas ao repassar `userMessage` técnico de credenciais `401` ao cliente público. | `MP-DIAG-15` |
| **2** | Configuração de credenciais e ambientes | **Implementado e validado** *(go-live `live_mode: true` pendente)* | `validateMercadoPagoEnv` (`scripts/check-env.js`) e `npm run mp:preflight` (`check-mp-production-readiness.js`) validam chaves `TEST-` vs `APP_USR-`, paridade de flags `debit_card`, URL HTTPS e autoteste HMAC v2. Ainda não checa `JWT_SECRET`/`ALLOWED_ORIGINS`/`DATABASE_URL` no preflight nem houve execução em produção `live_mode: true`. | `MP-DIAG-17` |
| **3** | Criação e identificação das transações | **Implementado e validado** *(melhoria menor em `parseInt` e mock)* | Reserva atômica `SELECT ... FOR UPDATE`, rollback em falha, idempotência `X-Idempotency-Key` (`300s` single-flight + fingerprint), validação estrita `quantity 1..99`, `installments 1..12` e CPF/CNPJ módulo 11 validados em Jest e `orders.db.test.js`. Pequenas lacunas em `parseInt` (`checkout.js:62,170`) e `card_last_digits` `'0000'` no mock. | `MP-DIAG-15`, `MP-DIAG-16` |
| **4** | Processamento de pagamentos via PIX | **Implementado e validado** *(Sandbox/Jest/E2E mockado)* | Emissão QR Code / copia-e-cola, reconciliação polling `5s` + `"Verificar pagamento agora"`, homologação Sandbox (Pedidos `#20`, `#32`), `checkout.test.js`, `orders.db.test.js` e `checkout.cy.js`. Falta fechamento ponta a ponta sem `cy.intercept` em `customer_products_real.cy.js`. | `MP-DIAG-17` |
| **5** | Processamento de pagamentos via cartão de crédito | **Implementado e validado** *(Sandbox/Jest/E2E mockado)* | SDK JS v2 client-side, detecção BIN, parcelas, recusa `402`, fallback `/v1/card_tokens` restrito a `localhost` fora de produção, limpeza de estado, bloqueio de `cardNumber` bruto em produção, homologação Sandbox (`#22`–`#29`) e `checkout.cy.js`. | `MP-DIAG-16` *(CORS `X-Idempotency-Key`)*, `MP-DIAG-17` |
| **6** | Processamento de pagamentos via cartão de débito | **Parcialmente implementado** | Pré-pago Elo (`prepaid_card`) validado no Sandbox (`#30`, `#33`) e flag comercial `MP_ENABLE_DEBIT_CARD` / `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` implementada e testada (ADR-0045). Débito direto em conta recebedora depende de habilitação comercial externa no Mercado Pago. | *(dependência externa)* |
| **7** | Processamento de pagamentos via boleto | **Implementado e validado** *(Sandbox/Jest/E2E mockado)* | Endereço completo obrigatório, CPF/CNPJ módulo 11, linha digitável, normalização `/staging/payments/` → `/sandbox/payments/`, expiração (`120h`), homologado no Sandbox (`#21`, `#31`), Jest e `checkout.cy.js`. | `MP-DIAG-14` *(expiração)* |
| **8** | Atualização dos estados das transações | **Com falhas identificadas** | Máquina principal (`applyPaymentStatusTransition` + `updateAdminOrder`) protege `approved`/`rejected`/`cancelled`/`refunded`/`charged_back`, trava reabertura (`409`) e trata aprovação tardia. Porém, `expireAbandonedOrders` pode cancelar `in_process`/`authorized`, sobrescrever `refunded`/`charged_back`/`rejected` e sofrer *starvation* no `LIMIT`; falta alerta quando estorno/contestação ocorre em pedido `preparing`. | `MP-DIAG-14`, `MP-DIAG-16` |
| **9** | Recebimento e processamento de webhooks | **Com falhas identificadas** | Rate limit `120/min`, suporte dual `order`/`payment`, `fetchMercadoPagoPaymentDetails` autoritativo, preservação de `event_key` em corrida (`HTTP 503` retryable) e invalidação seletiva `stockChanged`. Porém, `req.query['data.id']` pode divergir de `body.data.id`, `eventId` usa `body.id` não autenticado e falta guarda de tipo/cache. | `MP-DIAG-12` |
| **10** | Validação da autenticidade das notificações | **Com falhas identificadas** | `verifyMercadoPagoWebhookSignature` implementa manifesto v2 e janela `±900s` sobre `ts`; contudo, o handler permite validar a assinatura sobre `req.query['data.id']` enquanto consulta/processa um `body.data.id` diferente se ambos forem enviados. | `MP-DIAG-12` |
| **11** | Tratamento de pagamentos aprovados, pendentes, recusados e cancelados | **Com falhas identificadas** *(critico em frete de Produto Interno)* | Mensagens pt-BR, `formatGatewayPaymentDetail`, filtros/badges e estorno opt-in (`#33`) funcionam; porém, em `AdminSales.js` a mensagem de `needs_manual_refund` ignora cancelamento manual do operador (`MP-DIAG-16`), e **`PUT` parcial em `Produtos Internos` sobrescreve `shipping_type` para `'free'` (`MP-DIAG-13`)**, afetando o frete cobrado nos pedidos novos. | `MP-DIAG-13`, `MP-DIAG-16` |
| **12** | Tratamento de erros e situações inesperadas | **Com falhas identificadas** | Rollback atômico em falhas no checkout, `502`/`503` no webhook e `401`/`429`/`5xx` resilientes na UI do visitante estão ativos. Faltam guardas para `req.body` não-objeto/arrays em `webhooks/mercadopago.js` e `admin/orders.js`, separação da mensagem de erro `401` do gateway no checkout e exit code `1` em erro parcial de `orders:expire`. | `MP-DIAG-12`, `MP-DIAG-14`, `MP-DIAG-15` |
| **13** | Segurança das operações | **Com falhas identificadas** | `customers` isolado de `users` (`customer_refresh_tokens` `1h`/`30d`), `createAdminHandler` fail-closed, isolamento de `modality`, trava PCI `/v1/card_tokens`, `no-store` em checkout/customer. Contudo, a brecha de divergência `query` × `body` no webhook (`MP-DIAG-12`) e falta de validação de tipos/enums em `admin/orders.js` (`MP-DIAG-15`) permanecem abertas. | `MP-DIAG-12`, `MP-DIAG-15` |
| **14** | Testes automatizados e internos | **Parcialmente implementado** | `409/409` testes focados aprovados, `97,44%` cobertura global, `orders.db.test.js` em PostgreSQL real, `k6` (`31` scripts) e E2E (`checkout.cy.js` + `customer_products_real.cy.js`). Restam lacunas: `internal-products.test.js` mascarou `MP-DIAG-13`, falta E2E real fechando compra PIX, `checkout/[id].js`/`minha-conta.js` fora de `collectCoverageFrom`, e `k6` sem threshold de 429. | `MP-DIAG-17`, `MP-DIAG-18` |

---

## 3.5. Auditoria da Atuação dos Agentes (`27/11 23:54` a `04/12 23:54 BRT`)

### Pontos Positivos Verificados na Janela

1. **Conformidade estrutural e proteção arquitetural:** nenhuma alteração violou a separação entre Modalidade A (`Gestão de Produtos`) e Modalidade B (`Gestão de Vendas`), a ordem das abas ou a integridade dos documentos `ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md` (inclusive compactados em `4368c67d` sem perda de contrato).
2. **Fortalecimento de guardas permanentes e memória:** criação dos gates bloqueantes `Verify Zero Jest Console Noise` (em `test-coverage.yml` e `test-db-coverage.yml`), `check-db-suites-ran.js`, `api-handler-return.test.js`, `rate-limit-keys.test.js`, `admin-stats.db.test.js`, teste de seam real `ProductList.category.test.js` e zeramento dos `20` warnings em `_lint/report.md` do `ai-memory`.
3. **Disciplina de ADRs e rastreabilidade documental:** todas as decisões estruturais da janela foram formalizadas em ADRs (`0046` a `0050`) com atualização síncrona de `CHANGELOG.md`.

### Falhas de Processo Identificadas (Alimentando `MP-DIAG-18`)

1. **Varredura horizontal incompleta no Ciclo 2 de APIs (`077d71d7`):** o commit endureceu `internal-products.js`, `products.js`, `checkout.js` e `webhooks/mercadopago.js`, mas omitiu a rota irmã `pages/api/admin/orders.js` (que continuou usando `parseInt`, sem rejeição de arrays em `req.query` e sem validação Zod dos filtros) — repetindo o padrão apontado em `MP-DIAG-11`.
2. **Mocks e asserções permissivas mascarando bug crítico de Zod (`MP-DIAG-13`):** `tests/integration/api/admin/internal-products.test.js` usou `expect.objectContaining({ name: ... })` no teste de `PUT` parcial (`L325-331`), aceitando silenciosamente o campo espúrio `shipping_type: 'free'` injetado pelo schema, e mockou `updateProduct.mockRejectedValueOnce(new Error('NO_DATA_TO_UPDATE'))` no teste `PUT { id: 15 }` (`L417-427`), quando na execução real sem mock `validation.data` devolvia `{ shipping_type: 'free' }` e nunca chegaria a `NO_DATA_TO_UPDATE`.
3. **Quebras temporárias no CI antes de rodar verificações locais:** ocorreram `4` falhas evitáveis em pushes da semana (superadas posteriormente): `0d7b8385` (lint regex em `30/11`), `9b0ea831` (`bench-ground-truth.test.js` `#220` em `03/12` após bump do Next 16.5.0), `de7bb418` (`E2E Isolated #219` em `03/12`) e `9451db21` (`knip` em `04/12` sem `.cache/chrome-for-testing/`).
4. **Defasagem pontual de artefatos locais nos commits finais de `04/12`:** `logs/github-actions-snapshot.json` parou em `cb450842` (`06:25 BRT`), deixando os `4` commits finais (`6a459ce2`, `9451db21`, `a278f819`, `455d818b`) fora do snapshot local; `logs/diag-actions-cron.log` acumulou `5` execuções recomendando sobrescrita.

---

## 3.6. Diagnóstico Detalhado dos Problemas (`MP-DIAG-12` a `MP-DIAG-18`)

### `MP-DIAG-12` — Dessincronização entre `data.id` autenticado e processado no Webhook, `eventId` não assinado e falta de guarda de tipo/cache
- **Identificação:** `MP-DIAG-12`
- **Classificação:** Novo no Ciclo 3 (origem histórica nos commits `6424780` e `ed8de005`) — **Confirmado**
- **Descrição:** Em `POST /api/webhooks/mercadopago`, há três fragilidades combinadas de validação e idempotência:
  1. **Precedência invertida entre validação HMAC e processamento:** `signatureDataId` prioriza `req.query?.['data.id']` (`L29`), enquanto `dataId` prioriza `body?.data?.id` (`L30`). Se um chamador enviar `?data.id=<ID_A>` com assinatura válida para `<ID_A>`, mas colocar `body.data.id = <ID_B>`, `verifyMercadoPagoWebhookSignature` aprova `<ID_A>`, e o handler consulta/processa `<ID_B>` (permitindo apontar para outro pedido ou forçar consultas arbitrariamente na API do MP sem assinatura correspondente a `<ID_B>`).
  2. **Chave idempotente `eventId` baseada em `body.id` não assinado:** na `L117`, `body?.id` não integra o manifesto v2 (`id:<dataId>;request-id:<requestId>;ts:<ts>;`). Um replay dentro da janela de `900s` variando apenas `body.id` gera novas inserções em `payment_webhook_events` e novas chamadas `GET` à API do MP, enquanto `requestIdHeader` (`x-request-id`, que faz parte do manifesto assinado) não é utilizado na deduplicação.
  3. **Falta de guarda de tipos de entrada e `Cache-Control`:** `req.query['data.id']` pode ser array (ex.: `?data.id=1&data.id=2`, coagido via `String(...)` para `'1,2'`), `req.body` aceita primitivos/arrays (ex.: `[]` ou `'texto'`) sem responder `400`, e a rota omite `Cache-Control: no-store, private`.
- **Evidências:**
  - [`pages/api/webhooks/mercadopago.js:28-49`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js#L28-L49): `signatureDataId` (`L29`) vs `dataId` (`L30`) com ordens inversas de fallback.
  - [`pages/api/webhooks/mercadopago.js:117`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js#L117): `const eventId = body?.id || ...`.
  - [`lib/payment/mercadopago.js:465-466`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js#L465-L466): manifesto assinado cobre estritamente `id`, `request-id` e `ts`.
- **Arquivos ou componentes envolvidos:** `pages/api/webhooks/mercadopago.js`, `tests/integration/api/webhooks/mercadopago.test.js`.
- **Etapa em que ocorre:** Autenticação da assinatura HMAC e deduplicação de eventos em `POST /api/webhooks/mercadopago`.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* suporte simultâneo ao formato antigo (`query.data.id`) e ao payload JSON (`body.data.id`) sem exigir igualdade quando ambos existem, somado à escolha de `body.id` como chave de evento na entrega inicial (`6424780`) mantida em `ed8de005`.
- **Impacto:** **Crítico (Segurança / Integridade)** — possibilita *binding bypass* entre o `data.id` assinado e o `data.id` efetivamente consultado/atualizado, além de replay repetido dentro dos `15` minutos da janela HMAC por mutação de `body.id`.
- **Situação atual:** **Resolvido** em `05/12/2026` (`AC-MP-12`): `data.id` da query e do corpo precisam coincidir (`400` em divergência/ambiguidade), `eventId` deriva apenas de dados determinísticos (`type`/`action`/`data.id`/status) e a rota responde `400` a corpo primitivo/array, `data.id` repetido e envia `Cache-Control: no-store, private`.
- **Prioridade recomendada:** **P0 (Crítica)**

---

### `MP-DIAG-13` — Sobrescrita silenciosa de `shipping_type` para `'free'` em qualquer `PUT` parcial de Produtos Internos
- **Identificação:** `MP-DIAG-13`
- **Classificação:** Novo no Ciclo 3 (origem histórica `6424780`; confirmado empiricamente em `HEAD = 455d818b`) — **Confirmado**
- **Descrição:** Em `pages/api/admin/internal-products.js`, `internalProductFieldSchemas.shipping_type` é definido com `.optional().default('free')` (`L41`), e `internalProductUpdateSchema` é criado diretamente via `z.object(internalProductFieldSchemas).partial()` (`L53`). Em Zod, `.partial()` torna as chaves opcionais, **mas preserva `.default('free')`**: sempre que o campo `shipping_type` está ausente do payload do `PUT`, `safeParse` devolve `data.shipping_type = 'free'`. Como `lib/domain/products.js:259` aplica `if (data.shipping_type !== undefined) updateData.shipping_type = data.shipping_type;`, **toda atualização parcial** — como clicar no selo `Rascunho ↔ Publicado` da tabela (`useAdminCrud.toggleField` envia `{ id, published }`) ou chamadas parciais de API — **sobrescreve silenciosamente para `'free'` qualquer produto configurado com frete `'fixed'` ou `'calculated'`**. (Adicionalmente, o fallback `|| 0` em `stock` na `L40` e `?? 0` em `shipping_cost` na `L47` também exige atenção caso enviados como strings vazias em edições.)
- **Evidências:**
  - [`pages/api/admin/internal-products.js:41,53,155,165-167`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js#L41-L167).
  - [`lib/domain/products.js:259`](file:///home/gus/projetos/Caminhar/lib/domain/products.js#L259): `if (data.shipping_type !== undefined) updateData.shipping_type = data.shipping_type;`.
  - [`hooks/useAdminCrud.js:306-321`](file:///home/gus/projetos/Caminhar/hooks/useAdminCrud.js#L306-L321): `toggleField` envia apenas `{ id: item.id, [key]: newValue }`.
  - **Teste empírico executado ao vivo em `zod@4.6.7` durante a auditoria:** `internalProductUpdateSchema.safeParse({ id: 10, published: true })` retornou `{ success: true, data: { shipping_type: 'free', published: true } }`.
  - [`tests/integration/api/admin/internal-products.test.js:325-331,417-427`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/internal-products.test.js#L325-L427): o uso de `expect.objectContaining(...)` e o mock forçado de `NO_DATA_TO_UPDATE` ocultaram a presença indesejada de `shipping_type: 'free'`.
- **Arquivos ou componentes envolvidos:** `pages/api/admin/internal-products.js`, `lib/domain/products.js`, `tests/integration/api/admin/internal-products.test.js`, `tests/integration/domain/products.db.test.js`.
- **Etapa em que ocorre:** Edição parcial e alternância rápida de publicação (`Rascunho ↔ Publicado`) na subaba `Produtos Internos` de `Gestão de Vendas`.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* compartilhamento direto de `internalProductFieldSchemas` (com `.default('free')` pensado para criação) na construção de `internalProductUpdateSchema = z.object(...).partial()`.
- **Impacto:** **Crítico (Impacto Financeiro Direto)** — ao publicar ou despublicar um produto interno pela tabela do `/admin`, o frete pago (`fixed` ou `calculated`) é silenciosamente convertido para `Frete grátis`, fazendo o checkout cobrar `R$ 0,00` de frete do comprador.
- **Situação atual:** **Resolvido** em `05/12/2026` (`AC-MP-13`): o default `'free'` passou a existir apenas no schema de criação; `PUT` parcial preserva `shipping_type`/`stock`/`shipping_cost` ausentes, com teste exato na API e caso em `products.db.test.js` (PostgreSQL real).
- **Prioridade recomendada:** **P0 (Crítica)**

---

### `MP-DIAG-14` — Falhas de estado, *starvation* e diagnóstico em `expireAbandonedOrders` e `orders:expire`
- **Identificação:** `MP-DIAG-14`
- **Classificação:** Novo no Ciclo 3 (origem histórica recente `4751bd49`, 26/11/2026 — ADR-0045) — **Confirmado**
- **Descrição:** Cinco falhas lógicas foram identificadas na rotina de expiração automática de pedidos abandonados (`lib/domain/orders.js:792-941` e `scripts/maintenance/expire-abandoned-orders.js:107`):
  1. **Cancelamento indevido de pagamentos `in_process` / `authorized`:** a consulta SQL (`L812`) inclui `payment_status IN ('pending', 'in_process', 'authorized')`, mas o bloco após a reconciliação (`L867-882`) trata **exclusivamente** `details?.paymentStatus === 'approved'`. Se um pagamento em análise antifraude (`in_process`) ou aguardando captura (`authorized`) ainda estiver legítimo no Mercado Pago e ultrapassar o TTL de `24h`, o job cai no bloco de cancelamento (`L884-930`), cancela o pedido localmente e devolve o estoque mesmo com cobrança em análise no MP.
  2. **Sobrescrita de status terminais retornados na reconciliação:** se `reconcilePayment` retornar `rejected`, `cancelled`, `refunded` ou `charged_back`, `expireAbandonedOrders` ignora o status real retornado pela API e grava `'cancelled'` com `error_reason: 'Pedido expirado automaticamente...'` (`L914,919`), perdendo o `status_detail` real (ex.: `rejected_by_issuer`) e rebaixando eventualmente um `refunded`/`charged_back`.
  3. **Inanição (*starvation*) por `LIMIT $1` antes do filtro de vencimento:** a query busca os `50` pedidos `awaiting_payment` mais antigos (`L814-815`) e avalia o vencimento em memória (`L833`). Se houver `50` pedidos de boleto válidos (`120h`, ainda não vencidos) criados antes de pedidos PIX vencidos (`24h`), os boletos ocupam todo o lote e nenhum PIX vencido é expirado até aqueles boletos vencerem ou serem pagos.
  4. **`{ eventType: 'order' }` fixo na reconciliação (`L857`):** força lookup em `/v1/orders/{id}` mesmo se houver registro legado com ID numérico de `/v1/payments/{id}`, contrariando a autodetecção `/^ORD/i` já existente em `fetchMercadoPagoPaymentDetails`.
  5. **Código de saída `0` no CLI em falha parcial (`expire-abandoned-orders.js:107`):** `summary.errorCount > 0 && summary.expiredCount === 0 ? 1 : 0` mascara erros de comunicação com o MP retornando `exit 0` sempre que ao menos 1 outro pedido expirar no lote.
- **Evidências:**
  - [`lib/domain/orders.js:807-817,850-930`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js#L807-L930).
  - [`scripts/maintenance/expire-abandoned-orders.js:107`](file:///home/gus/projetos/Caminhar/scripts/maintenance/expire-abandoned-orders.js#L107).
- **Arquivos ou componentes envolvidos:** `lib/domain/orders.js`, `scripts/maintenance/expire-abandoned-orders.js`, `tests/unit/lib/domain/orders.test.js`, `tests/integration/domain/orders.db.test.js`, `tests/unit/scripts/expire-abandoned-orders.test.js`.
- **Etapa em que ocorre:** Expiração periódica via cron (`npm run orders:expire`) ou botão `"Expirar vencidos"` em `AdminSales`.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* reutilização de uma única query sem filtro de janela SQL somada ao `if (details?.paymentStatus === 'approved')` isolado em vez de delegar todos os status reconciliados para `syncOrderPaymentStatus`.
- **Impacto:** **Alto** — risco de cancelar pedido legítimo em análise antifraude (`in_process`) com cobrança ativa, perda de motivo real de recusa/estorno e travamento da fila de expiração de PIX por boletos ainda dentro de 5 dias.
- **Situação atual:** **Resolvido** em `05/12/2026` (`AC-MP-14`): reconciliação delega `in_process`/`authorized` e status terminais a `syncOrderPaymentStatus` (sem cancelar/devolver estoque), a varredura usa cursor `(created_at, id)` até completar o lote e o CLI sai com código `1` em qualquer falha parcial.
- **Prioridade recomendada:** **P1 (Alta)**

---

### `MP-DIAG-15` — Assimetria de validação pós-`ADR-0047` em `admin/orders.js` e `checkout.js` + exposição de mensagem `401` do gateway
- **Identificação:** `MP-DIAG-15`
- **Classificação:** Novo no Ciclo 3 (assimetria introduzida/mantida em `077d71d7`, `29/11/2026`) — **Confirmado**
- **Descrição:** Três lacunas de validação e tratamento de erro remanescentes após o Ciclo 2 das APIs (`077d71d7`):
  1. **`pages/api/admin/orders.js` omitido no `077d71d7`:** ao contrário de `internal-products.js` e `products.js`, `admin/orders.js` não usa `parsePositiveInt` em `updateOrderSchema.id` (`L33`, usando `parseInt(v, 10)` que aceita `'12abc'` como `12` e floats truncados), não rejeita arrays/valores não-string em `req.query` (`search`, `paymentStatus`, `orderStatus`, `paymentMethod` — `L60,68-70` convertem silenciosamente para `''`) e não valida os filtros contra os enums permitidos (`400 Bad Request`). Além disso, `action === 'expire_abandoned'` não exige apenas `PUT` controlado ou validação de `req.body` como objeto.
  2. **`parseInt` em `pages/api/checkout.js`:** `GET` (`L170`) e `checkoutPostSchema.productId` (`L62`) usam `parseInt` em vez de `parsePositiveInt` (`'12abc'` vira `12`).
  3. **Exposição de mensagem técnica de credencial `401` ao cliente público:** `lib/payment/mercadopago.js:68-70` define `userMessage = 'Falha de autenticação nas credenciais do Mercado Pago para a Orders API. Confira Access Token e permissões da aplicação.'`, e `pages/api/checkout.js:379` repassa `mpError.userMessage` diretamente na resposta HTTP `502` ao navegador do visitante público, vazando detalhes de configuração operacional interna em caso de token expirado/inválido.
- **Evidências:**
  - `git show 077d71d7 --stat` confirma ausência de `pages/api/admin/orders.js` nas correções do ADR-0047.
  - [`pages/api/admin/orders.js:33,60,68-70`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js#L33-L70).
  - [`pages/api/checkout.js:62,170,372-382`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js#L62-L382) e [`lib/payment/mercadopago.js:68-70`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js#L68-L70).
- **Arquivos ou componentes envolvidos:** `pages/api/admin/orders.js`, `pages/api/checkout.js`, `lib/payment/mercadopago.js`.
- **Etapa em que ocorre:** Consulta/edição de pedidos no `/admin` e tratamento de erro `401` do gateway no checkout.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* omissão de `admin/orders.js` na varredura de `077d71d7` e reaproveitamento da mesma `userMessage` de diagnóstico administrativo na resposta ao comprador final.
- **Impacto:** **Médio-Alto** — aceitação silenciosa de IDs/filtros malformados na API de pedidos e exposição de diagnóstico interno de credenciais ao visitante público se o token do Mercado Pago falhar.
- **Situação atual:** **Resolvido** em `05/12/2026` (`AC-MP-15`): `admin/orders.js` valida corpo plano, usa `parsePositiveInt` e rejeita filtros fora de enum/em array; `checkout.js` usa `parsePositiveInt` no `GET` e no `POST`; o `401` do gateway mantém o diagnóstico em `adminMessage` e devolve mensagem genérica ao visitante.
- **Prioridade recomendada:** **P1/P2 (Alta-Média)**

---

### `MP-DIAG-16` — Inconsistências operacionais/UX em `needs_manual_refund`, pós-aprovação logística, mock de cartão e CORS
- **Identificação:** `MP-DIAG-16`
- **Classificação:** Novo no Ciclo 3 — **Confirmado**
- **Descrição:** Quatro inconsistências pontuais entre domínio, gateway e interface:
  1. **Mensagem enganosa para `needs_manual_refund` em `AdminSales.js`:** quando o operador cancela um pedido `approved` no `/admin` sem marcar o estorno automático, `lib/domain/orders.js:470-471` grava `needs_manual_refund: true` e `manual_refund_reason: 'admin_cancelled_without_api_refund'`. Porém, `components/Admin/AdminSales.js:791-796` exibe sempre o texto fixo *"O pagamento foi aprovado tardiamente no Mercado Pago após o cancelamento deste pedido e sem estoque disponível para re-reserva"*, confundindo o operador em cancelamentos administrativos voluntários.
  2. **Ausência de alerta/log em estorno ou contestação sobre pedido já `preparing` (`Em separação`):** em `applyPaymentStatusTransition` (`lib/domain/orders.js:576-577`), `canAutoCancel` só cancela automaticamente `awaiting_payment` e `paid`. Se um estorno ou contestação (`refunded` / `charged_back`) chegar enquanto o pedido já estiver `preparing` (ou `shipped`/`delivered`), o `payment_status` muda corretamente para `refunded`/`charged_back`, mas nenhum `logger.warn` nem sinalização visual no modal de `AdminSales.js` alerta a equipe logística para segurar o envio.
  3. **`card_last_digits` fixo `'0000'` no mock local (`lib/payment/mercadopago.js:360`):** `pages/checkout/[id].js:644` envia `lastFourDigits` (não `cardNumber`) no fallback sem `NEXT_PUBLIC_MP_PUBLIC_KEY`, porém `mercadopago.js:360` lê apenas `paymentDetails.cardNumber || '0000'`.
  4. **Header `X-Idempotency-Key` ausente em `Access-Control-Allow-Headers` (`next.config.js:89`):** caso `ALLOWED_ORIGINS` seja configurado para algum consumidor cross-origin de `/api/checkout`, o preflight CORS não lista `X-Idempotency-Key` (hoje o frontend é same-origin, mitigando o risco imediato).
- **Evidências:**
  - [`components/Admin/AdminSales.js:791-796`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js#L791-L796) vs [`lib/domain/orders.js:470-471`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js#L470-L471).
  - [`lib/domain/orders.js:575-589`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js#L575-L589).
  - [`lib/payment/mercadopago.js:360`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js#L360) vs [`pages/checkout/[id].js:644`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js#L644).
  - [`next.config.js:89`](file:///home/gus/projetos/Caminhar/next.config.js#L89).
- **Arquivos ou componentes envolvidos:** `components/Admin/AdminSales.js`, `lib/domain/orders.js`, `lib/payment/mercadopago.js`, `next.config.js`.
- **Etapa em que ocorre:** Operação administrativa no `/admin`, eventos pós-venda e modo sandbox local.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* evolução incremental entre ADR-0044 (que criou a tela de alerta para aprovação tardia) e ADR-0045 (que reutilizou a flag `needs_manual_refund` no cancelamento manual sem atualizar a string da UI).
- **Impacto:** **Médio** — orientação incorreta ao operador sobre a causa do estorno pendente e risco logístico silencioso se um chargeback/estorno ocorrer durante a separação física do pacote.
- **Situação atual:** **Resolvido** em `05/12/2026` (`AC-MP-16`): a mensagem de `needs_manual_refund` diferencia cancelamento administrativo de aprovação tardia sem estoque; estorno/contestação em `preparing`/`shipped`/`delivered` grava `logistics_attention_required` + `logger.warn` e exibe alerta no modal; o mock lê `lastFourDigits` e o CORS anuncia `X-Idempotency-Key`.
- **Prioridade recomendada:** **P2 (Média)**

---

### `MP-DIAG-17` — Lacunas de cobertura E2E real, Jest (`checkout/[id].js`/`minha-conta.js`/branches), k6 e `mp:preflight`
- **Identificação:** `MP-DIAG-17`
- **Classificação:** Novo/Evolução no Ciclo 3 — **Confirmado**
- **Descrição:** Apesar do salto de qualidade na janela (e de `AdminSales.js` atingir `100%` de funções), cinco lacunas de validação automatizada permanecem:
  1. **Ausência de E2E real fechando uma compra de ponta a ponta:** `cypress/e2e/checkout.cy.js` usa `cy.intercept` em todas as chamadas de `/api/customer/*`, `/api/checkout` e `/api/customer/orders`, enquanto o novo `cypress/e2e/customer_products_real.cy.js` (criado em `de7bb418`) navega da vitrine até abrir `/checkout/[id]` autenticado, mas para antes de preencher e submeter o pedido real no PostgreSQL local (deixando sem prova E2E real a reserva de estoque, o redirecionamento para `/minha-conta` e a exibição do pedido em `/admin`).
  2. **Páginas críticas fora do `collectCoverageFrom` e branches abaixo de 82%:** `pages/checkout/[id].js` e `pages/minha-conta.js` continuam fora de `collectCoverageFrom` (`jest.config.js:27-39`), `pages/api/admin/internal-products.js` está em `79,36% Branch` (menor da camada admin MP), `pages/api/admin/orders.js` em `81,25% Branch` e `hooks/usePerformanceMetrics.js` em `63,93% L`.
  3. **Asserts em `internal-products.test.js`:** `PUT` parcial validado apenas por `expect.objectContaining` e erro `NO_DATA_TO_UPDATE` via mock forçado (permitindo `MP-DIAG-13`).
  4. **Cenário `k6` sem verificação estrita de rate limit nem cobertura de mismatch/customer:** `load-tests/security/mercadopago-security-test.js:108-117` apenas imprime `AVISO` em `console.log` se `429` não disparar (sem threshold `count>0` quando aplicável com IP não-local, nem teste de `GET /api/customer/orders` anônimo `401` ou mismatch `data.id` no webhook).
  5. **`mp:preflight` incompleto para requisitos críticos do runtime:** `scripts/maintenance/check-mp-production-readiness.js:194` filtra erros de `validateMercadoPagoEnv` por substring (`!msg.includes('ausentes')`) e não verifica `JWT_SECRET`, `DATABASE_URL` nem `ALLOWED_ORIGINS` (nem avisa quando `SITE_URL` e `ALLOWED_ORIGINS` divergem em produção).
- **Evidências:**
  - [`cypress/e2e/customer_products_real.cy.js:77-90`](file:///home/gus/projetos/Caminhar/cypress/e2e/customer_products_real.cy.js#L77-L90) e [`cypress/e2e/checkout.cy.js:48-265`](file:///home/gus/projetos/Caminhar/cypress/e2e/checkout.cy.js#L48-L265).
  - [`jest.config.js:27-39`](file:///home/gus/projetos/Caminhar/jest.config.js#L27-L39) e [`logs/coverage-output.log`](file:///home/gus/projetos/Caminhar/logs/coverage-output.log).
  - [`tests/integration/api/admin/internal-products.test.js:325-331,417-427`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/internal-products.test.js#L325-L427).
  - [`load-tests/security/mercadopago-security-test.js:32-36,108-117`](file:///home/gus/projetos/Caminhar/load-tests/security/mercadopago-security-test.js#L32-L117).
  - [`scripts/maintenance/check-mp-production-readiness.js:189-225`](file:///home/gus/projetos/Caminhar/scripts/maintenance/check-mp-production-readiness.js#L189-L225).
- **Arquivos ou componentes envolvidos:** `cypress/e2e/customer_products_real.cy.js`, `jest.config.js`, `tests/integration/api/admin/internal-products.test.js`, `tests/integration/api/admin/orders.test.js`, `load-tests/security/mercadopago-security-test.js`, `scripts/maintenance/check-mp-production-readiness.js`.
- **Etapa em que ocorre:** Testes automatizados (unitários, integração, E2E e carga) e checagem de prontidão pré-deploy.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* escopo focado da entrega `5.14` (`customer_products_real.cy.js`) até a navegação autenticada ao checkout e design conservador do `mp:preflight` focado apenas em variáveis `MP_*`/`TRUST_PROXY`/Redis.
- **Impacto:** **Médio** — deixa sem cobertura E2E real a persistência completa de um pedido e permite falsos positivos em testes unitários de API (`internal-products.test.js`).
- **Situação atual:** **Parcialmente resolvido** em `05/12/2026` (`AC-MP-17`): o k6 agora cobre mismatch `query.data.id` × `body.data.id` e `GET /api/customer/orders` anônimo; o preflight ganhou checagens estruturadas de `JWT_SECRET`/`DATABASE_URL`, `ALLOWED_ORIGINS` × `SITE_URL` e credenciais sandbox; e as suítes unitárias de `pages/checkout/[id].js` e `pages/minha-conta.js` foram ampliadas e ativadas em `collectCoverageFrom` e `coverageThreshold` no `jest.config.js`. Permanece deferido apenas o E2E real de compra PIX sem `cy.intercept` em `e2e-isolated.js` (ver §3.11 e §3.12).
- **Prioridade recomendada:** **P2 (Média)**

---

### `MP-DIAG-18` — Padrões residuais no processo dos agentes (varredura, mocks de schema e validação pré-push)
- **Identificação:** `MP-DIAG-18`
- **Classificação:** Recorrente na janela (`28/11`–`04/12/2026`) — **Confirmado**
- **Descrição:** Quatro desvios de processo observados na janela:
  1. **Varredura horizontal incompleta em `077d71d7`:** `pages/api/admin/orders.js` não foi incluído na rodada de endurecimento de inputs (`MP-DIAG-15`).
  2. **Testes mockando comportamento impossível do schema real:** `internal-products.test.js` testou `NO_DATA_TO_UPDATE` mockando erro do domínio enquanto o Zod real nunca entregava objeto vazio ao domínio (`MP-DIAG-13`).
  3. **Quebras temporárias no CI por não rodar guardas impactados antes do push:** `0d7b8385` (lint), `9b0ea831` (`bench-ground-truth.test.js` após atualização do `next`), `de7bb418` (`E2E #219`), `9451db21` (`knip` em `cypress.config.js`).
  4. **Defasagem de logs/snapshot local ao encerrar a sequência de `04/12`:** `logs/github-actions-snapshot.json` permaneceu em `cb450842` e `logs/coverage-output.log` em `9451db21` após os commits `a278f819` e `455d818b`.
- **Evidências:**
  - `git show 077d71d7 --stat`, `git show 9b0ea831 -- package.json`, [`logs/github-actions-snapshot.json`](file:///home/gus/projetos/Caminhar/logs/github-actions-snapshot.json) (runs `#219` e `#220` failed) e [`logs/diag-actions-cron.log`](file:///home/gus/projetos/Caminhar/logs/diag-actions-cron.log).
  - [`tests/integration/api/admin/internal-products.test.js:325-331,417-427`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/internal-products.test.js#L325-L427).
- **Arquivos ou componentes envolvidos:** fluxo operacional dos agentes (`AGENTS.md`), suítes de teste e cron local `diag:actions:snapshot`.
- **Etapa em que ocorre:** Revisão horizontal pós-mudança, escrita de testes de integração e fechamento pré-commit pela Definição de Pronto (`AGENTS.md` §7).
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* uso de mocks permissivos (`objectContaining`) em testes de API e confiança parcial na execução local sem simular estado limpo de CI (ex.: ausência de `.cache/chrome-for-testing/` ou alteração em `node_modules/next/dist/docs/`).
- **Impacto:** **Baixo-Médio** — gera rodadas corretivas subsequentes no CI e encobre defeitos sutis de contrato entre Zod e domínio.
- **Situação atual:** **Parcialmente resolvido** em `05/12/2026` (`AC-MP-18`): `AGENTS.md` §7.9 fixa a varredura horizontal das rotas irmãs e proíbe `objectContaining` solto/mocks de erro de domínio em `PUT` parcial; os testes de `internal-products` passaram a asserir igualdade exata. O ajuste do cron externo de `diag:actions:snapshot` e a adoção contínua dependem do host/semana seguinte (ver §3.12).
- **Prioridade recomendada:** **P3 (Baixa-Média)**

---

## 3.7. Plano de Ação — Correções e Melhorias Recomendadas (`AC-MP-12` a `AC-MP-18`)

### `AC-MP-12` — Unificação e travamento de `data.id`, `eventId` assinado e validação de entrada no Webhook
- **Objetivo:** Eliminar o risco de *binding bypass* entre o `data.id` assinado e o processado em `POST /api/webhooks/mercadopago` e impedir replay por manipulação de `body.id`.
- **Problema que pretende resolver:** `MP-DIAG-12`.
- **Arquivos ou componentes envolvidos:** [`pages/api/webhooks/mercadopago.js`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js), [`tests/integration/api/webhooks/mercadopago.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/webhooks/mercadopago.test.js), [`load-tests/security/mercadopago-security-test.js`](file:///home/gus/projetos/Caminhar/load-tests/security/mercadopago-security-test.js).
- **Alterações propostas:**
  1. Em `pages/api/webhooks/mercadopago.js`, validar logo no início que `req.body` (quando presente) é objeto plano não-array (`400 Bad Request` caso contrário) e rejeitar com `400` se `req.query['data.id']` ou `req.query.id` vierem como array.
  2. Extrair `queryDataId` (`req.query?.['data.id'] ?? req.query?.id`) e `bodyDataId` (`body?.data?.id`); se ambos estiverem presentes e não coincidirem (`String(queryDataId).trim() !== String(bodyDataId).trim()`), responder **`HTTP 400`** imediatamente (antes mesmo ou logo após a assinatura) e jamais processar ID divergente; usar exatamente o mesmo `canonicalDataId` na verificação HMAC e no lookup/gravação.
  3. Em `eventId` (`L117`), abandonar o uso isolado de `body?.id` não autenticado pelo manifesto v2: compor a chave idempotente usando identificadores autenticados/determinísticos (ex.: `${canonicalEventType}_${action || 'evt'}_${canonicalDataId}_${paymentStatus}${requestIdHeader ? `_${requestIdHeader}` : ''}`, ou incluir `requestIdHeader` quando `x-signature` estiver ativo, avaliando o impacto sobre reenvios do mesmo evento sem mudança de status).
  4. Definir `res.setHeader('Cache-Control', 'no-store, private')` no handler.
- **Justificativa técnica:** Garante que a assinatura HMAC-SHA256 v2 vincula integralmente o recurso consultado na API do Mercado Pago e impede duplicação artificial na tabela `payment_webhook_events` usando campos mutáveis não assinados do corpo.
- **Dependências:** Atualizar testes em `tests/integration/api/webhooks/mercadopago.test.js` (incluindo novo caso explícito de mismatch entre `query['data.id']` e `body.data.id`, arrays e `body.id` mutado).
- **Impactos esperados:** Bloqueio imediato de requisições manipuladas com `400` e proteção integral do fluxo push em produção.
- **Riscos:** Caso algum retry oficial do Mercado Pago altere `x-request-id` mantendo o mesmo `data.id` e `paymentStatus` para a mesma transição, a inserção com `requestIdHeader` diferente ainda respeitará `applyPaymentStatusTransition` (que é idempotente com `FOR UPDATE` e `stock_restored`), porém recomenda-se preferir chave determinística por `(eventType, action, canonicalDataId, paymentStatus)` quando não houver `id` assinado ou conferir em homologação o padrão de `x-request-id` em retries.
- **Critérios de validação:** Novos testes em `webhooks/mercadopago.test.js` provando `400` em mismatch `query['data.id']` vs `body.data.id`, `400` em payload array/primitivo, proteção contra replay variando `body.id` e `verify-mp-webhook.js --send` passando `200`.

---

### `AC-MP-13` — Separação dos schemas `create` e `update` em `internal-products.js` para preservar frete em `PUT` parcial
- **Objetivo:** Impedir que atualizações parciais de Produtos Internos (especialmente alternar `Rascunho ↔ Publicado`) sobrescrevam `shipping_type` para `'free'` (ou zerem `stock`/`shipping_cost`).
- **Problema que pretende resolver:** `MP-DIAG-13`.
- **Arquivos ou componentes envolvidos:** [`pages/api/admin/internal-products.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js), [`tests/integration/api/admin/internal-products.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/internal-products.test.js), [`tests/integration/domain/products.db.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/domain/products.db.test.js).
- **Alterações propostas:**
  1. Em `pages/api/admin/internal-products.js`, remover `.default('free')` da definição base de `shipping_type` compartilhada com `internalProductUpdateSchema`; aplicar `.default('free')` **exclusivamente** no `internalProductCreateSchema` (e garantir que no `PUT`, `shipping_type`, `stock` e `shipping_cost` só apareçam em `validation.data` quando explicitamente enviados no `body`).
  2. Revisar `tests/integration/api/admin/internal-products.test.js` para:
     - testar `PUT { id: 15, published: true }` e `PUT { id: 15, name: 'Novo' }` verificando com igualdade exata (`toEqual`) que **`shipping_type`, `stock` e `shipping_cost` NÃO estão presentes** no objeto enviado a `updateProduct`;
     - testar `PUT { id: 15 }` (sem mocks forçados em `updateProduct` ou com asserção sobre a resposta real) garantindo que retorna `400 NO_DATA_TO_UPDATE` de verdade sem injetar `shipping_type: 'free'`.
  3. Adicionar caso em `tests/integration/domain/products.db.test.js` confirmando no PostgreSQL real que alternar `published` após criar produto interno com `shipping_type = 'fixed'` preserva `shipping_type = 'fixed'` e `shipping_cost`.
- **Justificativa técnica:** Elimina imediatamente um defeito silencioso de perda de configuração comercial de frete em operação rotineira do painel.
- **Dependências:** Nenhuma alteração de banco ou frontend necessária (`AdminSales` e `useAdminCrud.toggleField` já enviam apenas os campos alterados no toggle).
- **Impactos esperados:** Toggle de publicação e edições parciais via API preservam 100% do frete e estoque configurados no produto interno.
- **Riscos:** Nenhum; em `POST`, o comportamento default `'free'` é integralmente preservado.
- **Critérios de validação:** Teste empírico `internalProductUpdateSchema.safeParse({ id: 10, published: true })` retornando `{ published: true }` sem `shipping_type`, `internal-products.test.js` 100% aprovado (inclusive elevando branch coverage) e `products.db.test.js` verde em PostgreSQL real.

---

### `AC-MP-14` — Correção da lógica de reconciliação, filtragem SQL e saída CLI em `expireAbandonedOrders`
- **Objetivo:** Garantir que a expiração de pedidos `awaiting_payment` nunca cancele pagamentos `in_process`/`authorized`, preserve status terminais reais do Mercado Pago, não sofra *starvation* por `LIMIT` e reporte falhas parciais corretamente.
- **Problema que pretende resolver:** `MP-DIAG-14`.
- **Arquivos ou componentes envolvidos:** [`lib/domain/orders.js`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js), [`scripts/maintenance/expire-abandoned-orders.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/expire-abandoned-orders.js), [`tests/unit/lib/domain/orders.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/domain/orders.test.js), [`tests/integration/domain/orders.db.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/domain/orders.db.test.js), [`tests/unit/scripts/expire-abandoned-orders.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/scripts/expire-abandoned-orders.test.js).
- **Alterações propostas:**
  1. Em `expireAbandonedOrders` (`lib/domain/orders.js`):
     - Pré-filtrar na própria consulta SQL os pedidos elegíveis por prazo mínimo (ex.: `created_at <= $now - min(pix, ticket, default)` ou varredura paginada por cursor `id > lastId` até completar `limit` expirados/avaliados), evitando *starvation* quando boletos recentes precedem PIX expirados.
     - Ao receber retorno de `reconcilePayment(row.mp_payment_id)` (sem forçar `{ eventType: 'order' }` quando não começar por `ORD`, ou omitindo `eventType` para respeitar autodetecção em `fetchMercadoPagoPaymentDetails`):
       - se `details.paymentStatus === 'approved'`, sincronizar via `syncOrderPaymentStatus` (`paid`);
       - se `details.paymentStatus === 'in_process' || details.paymentStatus === 'authorized'`, **não expirar nem devolver estoque**: apenas sincronizar metadados (`syncOrderPaymentStatus`) e contabilizar em `keptPendingCount`/`skippedCount`;
       - se `details.paymentStatus` já for terminal (`rejected`, `cancelled`, `refunded`, `charged_back`), delegar para `syncOrderPaymentStatus` (preservando `status_detail` e `refunded`/`charged_back`, sem sobrescrever como `'cancelled'`/`expired_automatically`).
       - Somente cancelar por expiração (`expired_automatically: true`) quando a consulta ao gateway confirmar que continua `'pending'` (ou fora de produção quando `reconcilePayment` for `null` / `mp_*` simulado).
  2. Em `scripts/maintenance/expire-abandoned-orders.js:107`: definir `process.exitCode = summary.errorCount > 0 ? 1 : 0;` (sinalizando erro ao agendador/cron em qualquer falha parcial de consulta ao Mercado Pago).
- **Justificativa técnica:** Impede falso cancelamento de transações em análise antifraude, preserva auditoria financeira real em `orders` e evita que boletos recentes bloqueiem a liberação de estoque de PIX vencidos.
- **Dependências:** Atualizar testes em `orders.test.js`, `orders.db.test.js` e `expire-abandoned-orders.test.js` cobrindo `in_process`, `refunded`, *starvation* com mistura PIX/boleto e exit code `1` em erro parcial.
- **Impactos esperados:** Cron `npm run orders:expire` seguro para operação contínua em produção.
- **Riscos:** Caso haja pedidos `authorized` abandonados por tempo indefinido sem captura, avaliar futuramente um TTL estendido específico (ex.: 7 dias) ou alerta em `AdminSales` em vez de cancelamento silencioso em 24h.
- **Critérios de validação:** Novos cenários aprovados em `orders.test.js`, `orders.db.test.js` e `expire-abandoned-orders.test.js`, provando preservação de `in_process`/`authorized`/`refunded` e expiração de PIX mesmo atrás de 50 boletos não vencidos.

---

### `AC-MP-15` — Padronização de validação em `admin/orders.js` e `checkout.js` + sanitização de erro `401` do gateway
- **Objetivo:** Fechar a assimetria deixada por `077d71d7` em `pages/api/admin/orders.js`, endurecer `parsePositiveInt` em `checkout.js` e remover detalhes internos de credenciais da resposta pública do checkout.
- **Problema que pretende resolver:** `MP-DIAG-15`.
- **Arquivos ou componentes envolvidos:** [`pages/api/admin/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js), [`pages/api/checkout.js`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js), [`lib/payment/mercadopago.js`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js), [`tests/integration/api/admin/orders.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/orders.test.js), [`tests/integration/api/checkout.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/checkout.test.js), [`tests/unit/lib/payment/mercadopago.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/payment/mercadopago.test.js).
- **Alterações propostas:**
  1. Em `pages/api/admin/orders.js`:
     - validar `req.query.{search,paymentStatus,orderStatus,paymentMethod,sync}` rejeitando arrays/não-strings com `400 Bad Request` e validando enums permitidos para os 3 filtros de status/método;
     - substituir `parseInt` em `updateOrderSchema.id` por validação estrita usando `parsePositiveInt` (e guardar `req.body` como objeto plano);
  2. Em `pages/api/checkout.js`: substituir `parseInt` no `GET` (`L170`) e em `checkoutPostSchema.productId` (`L62`) por `parsePositiveInt` (rejeitando `'12abc'` ou decimais com `400`).
  3. Em `lib/payment/mercadopago.js:68-70` e `pages/api/checkout.js:372-382`: manter a mensagem diagnóstica de credenciais `401` apenas em `error.adminMessage` (registrada via `logger.error`), definindo `error.userMessage` genérico e seguro para o visitante final (`'Serviço de pagamento temporariamente indisponível. Tente novamente em instantes.'`).
- **Justificativa técnica:** Alinha `admin/orders.js` e `checkout.js` ao padrão `ADR-0047` e segue `AGENTS.md` §6 (não vazar detalhes internos ao cliente final).
- **Dependências:** Conferir `tests/unit/scripts/bench-ground-truth.test.js` caso `pages/api/` tenha citações de linha vigiadas.
- **Impactos esperados:** Rejeição consistente de inputs malformados e respostas públicas seguras em falha de credencial do gateway.
- **Riscos:** Baixo; ajustar asserções de `mercadopago.test.js` se algum teste verificar o texto exato de `userMessage` no status `401`.
- **Critérios de validação:** Testes em `admin/orders.test.js`, `checkout.test.js` e `mercadopago.test.js` aprovados com cobertura para IDs malformados, filtros inválidos e `401` sanitizado; `bench-ground-truth.test.js` verde.

---

### `AC-MP-16` — Ajustes de UX operacional (`AdminSales.js`), alerta logístico pós-aprovação e paridade de mock/CORS
- **Objetivo:** Alinhar mensagens de estorno manual, alertar logística em `refunded`/`charged_back` pós-aprovação, corrigir `card_last_digits` em mock local e avaliar `X-Idempotency-Key` em CORS.
- **Problema que pretende resolver:** `MP-DIAG-16`.
- **Arquivos ou componentes envolvidos:** [`components/Admin/AdminSales.js`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js), [`lib/domain/orders.js`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js), [`lib/payment/mercadopago.js`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js), [`next.config.js`](file:///home/gus/projetos/Caminhar/next.config.js), suítes correspondentes.
- **Alterações propostas:**
  1. Em `components/Admin/AdminSales.js:791-796`: diferenciar o texto exibido quando `selectedOrder.payment_payload?.needs_manual_refund` estiver ativo:
     - se `manual_refund_reason === 'admin_cancelled_without_api_refund'`, informar claramente que o pedido foi cancelado no painel sem acionar o estorno automático na API do Mercado Pago (e que o estorno pode ser solicitado no painel do MP ou pela opção abaixo enquanto `payment_status === 'approved'`);
     - caso contrário (`late_approval_without_stock`), manter a mensagem de aprovação tardia sem estoque disponível.
  2. Em `lib/domain/orders.js:575-589` (`applyPaymentStatusTransition`): quando `MP_FAILURE_STATUSES.has(nextPaymentStatus)` ocorrer sobre pedido já em `preparing`, `shipped` ou `delivered`, registrar `logger.warn` explícito e gravar flag auxiliar em `mp_payload` (ex.: `logistics_attention_required: true`), exibindo alerta discreto no modal de `AdminSales.js`.
  3. Em `lib/payment/mercadopago.js:360`: ler `paymentDetails.lastFourDigits || paymentDetails.cardNumber || '0000'` para gerar `card_last_digits` real nos testes/dev locais.
  4. Em `next.config.js:89`: incluir `X-Idempotency-Key` em `Access-Control-Allow-Headers` quando `ALLOWED_ORIGINS` estiver definido (atualizando `tests/unit/next.config.test.js` se verificar a string exata).
- **Justificativa técnica:** Elimina ambiguidade operacional no atendimento de estornos e previne envio de pacote físico após estorno/chargeback.
- **Dependências:** Checar `tests/unit/scripts/bench-ground-truth.test.js` se `next.config.js` for alterado (arquivo vigiado pelo canário).
- **Impactos esperados:** Melhoria direta de clareza operacional no `/admin` sem custo de performance ou mudança de schema.
- **Riscos:** Baixo.
- **Critérios de validação:** Novos casos em `AdminSales.test.js`, `orders.test.js`, `mercadopago.test.js` e `next.config.test.js` aprovados; `bench-ground-truth.test.js` verde.

---

### `AC-MP-17` — Fechamento E2E real do checkout, ampliação de cobertura Jest, k6 e `mp:preflight`
- **Objetivo:** Provar ponta a ponta o checkout sem mocks no Chrome for Testing, ampliar visibilidade de cobertura nas páginas do cliente e endurecer o preflight de go-live e o script k6.
- **Problema que pretende resolver:** `MP-DIAG-17`.
- **Arquivos ou componentes envolvidos:** [`cypress/e2e/customer_products_real.cy.js`](file:///home/gus/projetos/Caminhar/cypress/e2e/customer_products_real.cy.js), [`jest.config.js`](file:///home/gus/projetos/Caminhar/jest.config.js), [`tests/integration/api/admin/internal-products.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/internal-products.test.js), [`tests/integration/api/admin/orders.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/orders.test.js), [`load-tests/security/mercadopago-security-test.js`](file:///home/gus/projetos/Caminhar/load-tests/security/mercadopago-security-test.js), [`scripts/maintenance/check-mp-production-readiness.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/check-mp-production-readiness.js).
- **Alterações propostas:**
  1. Em `cypress/e2e/customer_products_real.cy.js` (com `e2e-isolated.js` garantindo ambiente sem `MP_ACCESS_TOKEN`, ou modo sandbox local): concluir o envio real de 1 pedido PIX no `/checkout/[id]`, verificar a geração do código PIX real do backend, confirmar o pedido em `/minha-conta`, validar decremento real do estoque na vitrine e confirmar a visibilidade do pedido no `/admin` (`Gestão de Vendas`) — tudo com **zero `cy.intercept`**.
  2. Avaliar a inclusão de `pages/checkout/[id].js` e `pages/minha-conta.js` em `collectCoverageFrom` de `jest.config.js` (calibrando com `npm run test:coverage`) e elevar os branches de `pages/api/admin/internal-products.js` (`79,36%`) e `pages/api/admin/orders.js` (`81,25%`) para `≥ 85%`.
  3. Em `load-tests/security/mercadopago-security-test.js`: adicionar checagens para `POST /api/webhooks/mercadopago` com mismatch `query['data.id']` × `body.data.id` (`400`) e `GET /api/customer/orders` anônimo (`401`), avaliando métrica/threshold de rate limit compatível com execução sob `TRUST_PROXY=0` e `TRUST_PROXY=1`.
  4. Em `scripts/maintenance/check-mp-production-readiness.js`: substituir o filtro por substring `!msg.includes('ausentes')` por checagens estruturadas e adicionar verificação de `JWT_SECRET`, `DATABASE_URL` e `ALLOWED_ORIGINS` (coerência com `SITE_URL` HTTPS).
- **Justificativa técnica:** Garante que o fluxo comercial completo funcione em integração real com Next.js + PostgreSQL (não apenas em stubs) e reduz pontos cegos no go-live.
- **Dependências:** Executar após `AC-MP-12`..`AC-MP-15` para testar o contrato definitivo; lembrar de rodar `npx cypress run --spec cypress/e2e/customer_products_real.cy.js` (Chrome for Testing) e `npm test` após alterar `jest.config.js` (`AGENTS.md` §7.1).
- **Impactos esperados:** Cobertura E2E real completa e preflight de produção mais abrangente.
- **Riscos:** Incluir páginas em `jest.config.js` sem medir antes pode afetar o piso global de cobertura; validar localmente com `npm run test:ci` antes de commitar.
- **Critérios de validação:** `npm run test:ci` verde, `npm run test:e2e:isolated` verde no Chrome for Testing, `check-mp-production-readiness.test.js` atualizado e verde.

---

### `AC-MP-18` — Refinamentos de processo para agentes e sincronização de snapshot/logs
- **Objetivo:** Evitar repetição de omissões em varreduras horizontais, mocks que ocultam bugs de Zod e quebras evitáveis de CI.
- **Problema que pretende resolver:** `MP-DIAG-18`.
- **Arquivos ou componentes envolvidos:** [`AGENTS.md`](file:///home/gus/projetos/Caminhar/AGENTS.md) *(somente em futura rodada autorizada)*, suítes de integração em `tests/integration/api/`, cron externo no host de `diag:actions:snapshot`.
- **Alterações propostas:**
  1. Em futuras rodadas de endurecimento de API ou revisão de subsistema MP: checklist explícito conferindo **todas** as rotas irmãs (`pages/api/checkout.js`, `pages/api/webhooks/mercadopago.js`, `pages/api/customer/orders.js`, `pages/api/admin/orders.js`, `pages/api/admin/internal-products.js`, `pages/api/products.js`).
  2. Em testes de integração de rotas com `PUT` parcial + Zod: evitar `expect.objectContaining` solto nas asserções de payload enviado ao domínio e testar sem mockar erros de domínio que dependem de o Zod retornar apenas campos enviados.
  3. Antes de push após bump de dependências (`package.json`) ou alteração de `cypress.config.js`: rodar explicitamente `npx jest tests/unit/scripts/bench-ground-truth.test.js`, `npm run knip` e validar comportamento sem `.cache/` quando aplicável.
  4. No agendador do host: ajustar a invocação de `npm run diag:actions:snapshot` para sobrescrita (`> logs/github-actions-snapshot-run.log 2>&1` ou equivalente no `diag-actions-cron.log`) e atualizar o snapshot após merges de fim de dia.
- **Justificativa técnica:** Reduz retrabalho no CI e evita que bugs P0 como `MP-DIAG-13` passem pela suíte de testes.
- **Dependências:** Nenhuma técnica; depende apenas de adoção na próxima rodada autorizada.
- **Impactos esperados:** Menor taxa de falhas no CI e maior confiabilidade dos testes de contrato.
- **Riscos:** Nenhum.
- **Critérios de validação:** Próxima janela semanal com `0` omissões em rotas irmãs e `0` testes de `PUT` parcial usando `objectContaining` permissivo sobre schemas `.default()`.

---

## 3.8. Priorização (Alinhada às 7 Faixas do §8.5)

1. **Segurança e riscos críticos:**
   - `AC-MP-12` (`MP-DIAG-12` — **P0**: travamento `query['data.id']` == `body.data.id`, `eventId` não manipulável e validação de tipo no webhook)
   - `AC-MP-15` (`MP-DIAG-15` — **P1/P2**: validação em `admin/orders.js` / `checkout.js` e sanitização de erro `401` do MP ao cliente)
2. **Falhas que comprometem pagamentos e transações:**
   - `AC-MP-13` (`MP-DIAG-13` — **P0**: remoção de `.default('free')` do `PUT` parcial em `internal-products.js` para não zerar frete ao publicar/editar)
   - `AC-MP-14` (`MP-DIAG-14` — **P1**: correção de `expireAbandonedOrders` contra falso cancelamento de `in_process`/`authorized`, preservação de terminais, eliminação de *starvation* e exit code CLI)
3. **Problemas de comunicação e processamento:**
   - `AC-MP-15` (separação erro `401` administrativo vs público no checkout)
   - `AC-MP-16` (leitura de `lastFourDigits` no mock local e `X-Idempotency-Key` em CORS)
4. **Webhooks e atualização dos estados:**
   - `AC-MP-12` (consistência e autenticidade de `data.id` / `eventId` no webhook)
   - `AC-MP-14` (delegação de status reconciliados na expiração para `syncOrderPaymentStatus`)
   - `AC-MP-16` (alerta logístico quando estorno/contestação ocorre em pedido `preparing`)
5. **Testes e validações:**
   - `AC-MP-17` (`MP-DIAG-17` — **P2**: E2E real fechando compra PIX em `customer_products_real.cy.js`, `collectCoverageFrom`/branches e `k6`)
6. **Melhorias de arquitetura e organização:**
   - `AC-MP-16` (mensagem contextual de `needs_manual_refund` em `AdminSales.js`)
   - `AC-MP-17` (checagem estruturada completa no `mp:preflight`)
7. **Melhorias nas instruções e procedimentos dos agentes:**
   - `AC-MP-18` (`MP-DIAG-18` — **P3**: checklist de rotas irmãs, proibição de `objectContaining` permissivo em `PUT` parcial e rotina pré-push/cron)

---

## 3.9. Sequência Lógica de Execução Futura

```
Fase 1 — Correções Críticas P0 e P1 de Integridade Financeira e Segurança (Paralelo)
├── [Paralelo A] AC-MP-13 (schema PUT parcial internal-products.js + testes exatos + products.db.test.js)
├── [Paralelo B] AC-MP-12 (binding estrito query/body data.id, eventId seguro e tipos no webhook)
└── [Paralelo C] AC-MP-14 (correção de expireAbandonedOrders + CLI exit code + orders.db.test.js)

Fase 2 — Alinhamento de Contratos de API e UX Operacional
├── AC-MP-15 (paridade ADR-0047 em admin/orders.js, parsePositiveInt em checkout.js e 401 seguro)
└── AC-MP-16 (needs_manual_refund contextual, alerta preparing, lastFourDigits mock e CORS)

Fase 3 — Cobertura Ponta a Ponta, Carga e Preflight (após estabilizar Fases 1 e 2)
└── AC-MP-17 (E2E real PIX completo sem cy.intercept, Jest coverage/branches, k6 e mp:preflight completo)

Fase 4 — Processo dos Agentes e Virada Controlada para Produção HTTPS (live_mode: true)
├── AC-MP-18 (refinamentos de processo + cron diag:actions:snapshot com sobrescrita)
└── Go-live HTTPS: npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict + compra controlada PIX/Cartão
```

---

## 3.10. Critérios de Validação para Futuras Implementações

Qualquer execução futura autorizada dos itens `AC-MP-12` a `AC-MP-18` só deverá ser encerrada após cumprir integralmente:

1. **Testes Unitários, Integração e Higiene (Jest):**
   - `npm test` e `npm run test:ci` aprovados (`0` falhas e todos os `coverageThreshold` respeitados), com `npm run test:check-console-noise` acusando `0` ruídos.
   - `PUT { id, published: true }` em `/api/admin/internal-products` comprovadamente preservando `shipping_type = 'fixed'` / `'calculated'` em teste de integração **e** em `products.db.test.js`.
   - `POST /api/webhooks/mercadopago` retornando `400` para divergência `query['data.id']` × `body.data.id` e arrays/primitivos.
   - `expireAbandonedOrders` preservando `in_process`/`authorized`/`refunded` e expirando PIX vencido mesmo com `50` boletos recentes à frente.
2. **PostgreSQL Real:** `npm run test:db:container` (ou CI `test-db-coverage.yml`) verde com `0` skips (`check-db-suites-ran.js`) e `schema-sources.test.js` verde.
3. **E2E (Chrome for Testing):** `npm run test:e2e:isolated` (incluindo `checkout.cy.js` e o novo cenário PIX completo em `customer_products_real.cy.js`) `100%` aprovado.
4. **Gates Estáticos e Canário:** `npm run lint`, `npm run knip`, `npm run lint:workflows`, `npm run lint:chars`, `npm run security:check-sql`, `npm run security:check-credentials`, `rate-limit-keys.test.js`, `api-handler-return.test.js` e `bench-ground-truth.test.js` com `0` erros.
5. **Preflight e Go-Live HTTPS:** `npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict` aprovado com `0` bloqueadores antes de ativar `live_mode: true`, seguido de 1 compra controlada PIX e 1 cartão em produção verificando webhook `200`, estoque, `/minha-conta`, `/admin` e agendamento cron de `npm run orders:expire`.

---

## 3.11. Pendências e Limitações (Execução do Ciclo 3 — `05/12/2026`)

> A auditoria de `04/12/2026` foi somente leitura e registrava os `7` diagnósticos como abertos. Esta seção substitui aquele estado: o plano foi executado em `05/12/2026` e a evidência abaixo é do checkout local, não de produção.

1. **Estado dos diagnósticos:** `MP-DIAG-12`, `MP-DIAG-13`, `MP-DIAG-14`, `MP-DIAG-15` e `MP-DIAG-16` estão **resolvidos** em código e testes. `MP-DIAG-17` e `MP-DIAG-18` estão **parcialmente resolvidos** (k6, preflight, processo dos agentes e cobertura Jest de `pages/checkout/[id].js` + `pages/minha-conta.js` entregues; apenas o E2E PIX real em `e2e-isolated.js` e o cron externo no host seguem deferidos com justificativa abaixo e no §3.12).
2. **Evidências de validação local (`05/12/2026`):**
   - Jest focado (rodada inicial pós-implementação `230bb2ad`): `10` suítes / `187` testes aprovados (webhook, produtos internos, pedidos admin, checkout, `mercadopago`, domínio de pedidos, CLI de expiração, preflight, `next.config` e `AdminSales`).
   - Cobertura dedicada das páginas do cliente (rodada complementar `05/12/2026`): `tests/unit/pages/checkout.test.js` (`16` testes) + `tests/unit/pages/minha-conta.test.js` (`9` testes) = `25/25` aprovados, elevando `pages/checkout/[id].js` para `98,57% L / 83,81% B / 100% F` e `pages/minha-conta.js` para `100% L / 96,29% B / 100% F`, ambas ativadas em `collectCoverageFrom` e `coverageThreshold` no `jest.config.js`.
   - Suíte completa (`jest.config.js` atualizado): `264` suítes / `2.443` testes aprovados (`14` suítes de banco / `116` testes pulados no runner jsdom), cobertura global `97,47% Stmts/Lines | 89,40% Branch | 96,91% Funcs`, `test:ci` verde com todos os `coverageThreshold` respeitados e `test:check-console-noise` acusando `console.error=0`, `console.warn=0`, `act=0`, `jsdom_nav=0`.
   - PostgreSQL real (`230bb2ad`): `npm run test:db:container` → `14` suítes / `116` testes aprovados, incluindo `products.db.test.js` (`19`) e `orders.db.test.js` (`8`).
   - E2E isolado em Chrome for Testing (`230bb2ad`): `39/39` cenários em `9` specs, exit `0`, incluindo `checkout.cy.js`, `customer_products_real.cy.js` e `design_responsive_a11y.cy.js`.
   - Gates estáticos: `lint`, `lint:chars`, `knip`, `security:check-sql`, `security:check-credentials`, `lint:workflows` e canário `bench-ground-truth.test.js` (`16` testes) sem erros.
3. **Itens deferidos e justificativa:**
   - **E2E real de compra PIX sem `cy.intercept`:** o `e2e-isolated.js` sobe o Next com `NODE_ENV=production` e sem `MP_ACCESS_TOKEN`; nesse modo `createMercadoPagoPayment` lança `MP_NOT_CONFIGURED` (comportamento correto), então fechar a compra exigiria credencial sandbox e rede externa, indisponíveis na execução isolada. O cenário existente segue cobrindo vitrine, cadastro/login e abertura autenticada do checkout.
   - **Cron externo de `diag:actions:snapshot` com sobrescrita:** configuração vive no host/serviço de agendamento, fora do repositório; não é alterável por código versionado.
4. **Dependências externas e pendências operacionais para o go-live (`live_mode: true`):**
   - Cadastro da URL HTTPS definitiva (`https://<dominio>/api/webhooks/mercadopago`, tópico `Orders`) e `MP_WEBHOOK_SECRET` oficial de produção no painel do Mercado Pago, com credenciais `APP_USR-` da mesma aplicação.
   - Definição comercial sobre débito direto (`MP_ENABLE_DEBIT_CARD` / `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` antes do build de produção).
   - Execução de `npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict`, compra controlada real (PIX + cartão) e agendamento cron de `npm run orders:expire` *(correções de `MP-DIAG-14` já aplicadas)*.
5. **Pontos para investigação adicional (fechados em 05/12/2026):**
   - **Cancelamento ativo na Orders API (`POST /v1/orders/{id}/cancel`):** implementado em `cancelMercadoPagoOrder` e integrado a `expireAbandonedOrders` com cancelamento no gateway antes da devolução de estoque e semântica fail-closed — [ADR-0052](adr/0052-mercadopago-active-order-cancellation-on-expiration.md). `expiration_time` segue fora do corpo de `POST /v1/orders` por contrato não confirmado (a Orders API rejeita propriedades desconhecidas).
   - **Persistência de `X-Idempotency-Key` no PostgreSQL:** implementada pela migration `025-orders-idempotency-key` (`orders.idempotency_key` + índice único parcial por cliente), com o cache de `300s` mantido como caminho rápido — [ADR-0053](adr/0053-durable-checkout-idempotency-in-orders.md).

---

## 3.12. Registro de Execução do Plano — Ciclo 3 (`05/12/2026`)

> Decisão registrada em [ADR-0051](adr/0051-mercadopago-cycle-3-webhook-expiration-and-api-validation.md).

- **`AC-MP-12` — webhook:** precedência única de `data.id` (query assinada) com rejeição `400` de divergência/ambiguidade, corpo primitivo/array e `data.id` repetido; `eventId` deixou de usar `body.id` não assinado; `Cache-Control: no-store, private` em todas as respostas.
- **`AC-MP-13` — produtos internos:** `shipping_type.default('free')` movido para o schema de criação; `PUT` parcial envia apenas campos explícitos; testes com `toEqual` e caso real em PostgreSQL confirmam preservação de `fixed`/`12,50`/`stock`.
- **`AC-MP-14` — expiração:** varredura por cursor `(created_at, id)` até completar o lote (teto de `20×limit`), `in_process`/`authorized` mantidos via `syncOrderPaymentStatus` (`keptPendingCount`), terminais reais preservados (`reconciledTerminalCount`), consulta ao gateway sem `eventType` fixo e exit code `1` em qualquer erro parcial.
- **`AC-MP-15` — validação/erro:** `admin/orders.js` exige corpo plano, `parsePositiveInt` no `id` e enums nos filtros (`paymentStatus`, `orderStatus`, `paymentMethod`, `sync`); `checkout.js` usa `parsePositiveInt` no `GET` e no `POST`; `401` do gateway mantém diagnóstico em `adminMessage` e devolve mensagem genérica ao visitante; no estorno pelo painel, status inesperado do gateway (ex.: `401`) vira `502`, para não deslogar o admin como se a sessão tivesse expirado.
- **`AC-MP-16` — UX/operacional:** texto de `needs_manual_refund` diferencia `admin_cancelled_without_api_refund` de `late_approval_without_stock`; `logistics_attention_required` + `logger.warn` em estorno/contestação com pedido em `preparing`/`shipped`/`delivered` e alerta no modal; `card_last_digits` lê `lastFourDigits`; CORS anuncia `X-Idempotency-Key`.
- **`AC-MP-17` — testes/carga/preflight:** k6 cobre mismatch `query.data.id` × `body.data.id` (`400`) e `GET /api/customer/orders` anônimo (`401`), com threshold opcional de rate limit; preflight verifica `JWT_SECRET`, `DATABASE_URL`, `ALLOWED_ORIGINS` coerente com `SITE_URL` HTTPS e rejeita credenciais sandbox/misturadas; na rodada complementar de `05/12/2026`, `tests/unit/pages/checkout.test.js` (`16` testes) e `tests/unit/pages/minha-conta.test.js` (`9` testes) foram ampliadas e ambas as páginas passaram a integrar `collectCoverageFrom` e `coverageThreshold` em `jest.config.js` (`checkout/[id].js` com `98,57% L / 83,81% B / 100% F` e `minha-conta.js` com `100% L / 96,29% B / 100% F`). Apenas o E2E PIX real sem `cy.intercept` em `e2e-isolated.js` permanece deferido (§3.11).
- **`AC-MP-18` — processo:** `AGENTS.md` §7.9 fixa a varredura horizontal das rotas irmãs e a proibição de `objectContaining` solto/mock de erro de domínio em `PUT` parcial; testes de produtos internos passaram a asserir igualdade exata.

---

## 3.13. Fechamento dos Itens Opcionais — `05/12/2026`

> Plano, revisão e execução: [`PLANO_ACAO_MP_CANCELAMENTO_IDEMPOTENCIA.md`](PLANO_ACAO_MP_CANCELAMENTO_IDEMPOTENCIA.md). Decisões: [ADR-0052](adr/0052-mercadopago-active-order-cancellation-on-expiration.md) e [ADR-0053](adr/0053-durable-checkout-idempotency-in-orders.md).

- **`AC-MP-19` (cancelamento ativo):** `cancelMercadoPagoOrder` chama `POST /v1/orders/{id}/cancel` com `X-Idempotency-Key` determinística, trata `404` como já cancelado e distingue `MP_AUTH_ERROR`/`MP_CANCEL_UNAVAILABLE`/`MP_CANCEL_REJECTED`. `expireAbandonedOrders` cancela no gateway **antes** de devolver estoque e falha fechado quando o cancelamento falha; `approved`/`in_process`/`authorized`/terminais reais são preservados. CLI e botão do `/admin` injetam o cancelador quando há `MP_ACCESS_TOKEN`.
- **`AC-MP-20` (idempotência durável):** migration `025-orders-idempotency-key` adiciona `orders.idempotency_key` e o índice único parcial `ux_orders_customer_idempotency_key`; `createInternalOrder` persiste a chave e resolve corrida `23505` devolvendo o pedido existente; `findOrderByIdempotencyKey` alimenta o replay no checkout quando o cache não tem a chave; `cancelFailedCheckoutOrder` limpa a chave para não envenenar retry após falha de gateway. O cache de `300s` do ADR-0044 permanece como caminho rápido.
- **`expiration_time`:** deliberadamente **não** enviado no `POST /v1/orders` nesta rodada — contrato não confirmado e risco de `400` por `additionalProperties` (ADR-0040). Registrado como investigação futura no ADR-0052.
- **Validação:** Jest focado (7 suítes / 130 testes), PostgreSQL real (`14` suítes / `117` testes), gates estáticos e suíte completa/`test:ci` (evidência no fechamento desta execução).

## 3.14. Correção pós-Ciclo 3 — boleto cancelado por falha transitória do gateway (`05/12/2026`)

> Origem: relato do dono sobre o Pedido **#35** (boleto recusado instantaneamente). Plano, revisão e
> execução: [`PLANO_ACAO_MP_BOLETO_PROCESSING_ERROR.md`](PLANO_ACAO_MP_BOLETO_PROCESSING_ERROR.md).
> Decisão: [ADR-0054](adr/0054-mercadopago-transient-processing-error-retry.md).

- **Evidência:** `orders` #35 com `payment_method='ticket'`, `payment_status='rejected'`,
  `order_status='cancelled'`, `stock_restored=true`, criado e atualizado em `20:10:32–33Z` (~1,8 s).
  `mp_payload` com `status_detail='processing_error'`, `mp_order_status='failed'`,
  `payment_method_id='bolbradesco'`. `GET /v1/orders/ORDTST01M93XA33457EJDBPRJWX0Q8NP`
  devolveu `failed`/`processing_error`, e a reprodução controlada do **mesmo** payload devolveu `201`
  `action_required`/`waiting_payment` com `ticket_url` e linha digitável válidos.
- **Causa:** `mapMercadoPagoStatus` mapeava `failed` → `rejected` para qualquer `status_detail`, e
  `attachOrderPaymentInfo` tratava `rejected` como recusa definitiva (cancelamento + devolução de
  estoque + mensagem "pagamento recusado"). O payload estava correto; o gateway falhou de forma
  transitória.
- **Correção:** repetição única da criação da Order em `failed`/`processing_error`, restrita a PIX e
  boleto, com chave `caminhar-order-<id>-r1` e pausa de `400 ms`; cartão e `HTTP 402` sem retry. A
  mensagem de `processing_error` passou a ser "Não foi possível processar o pagamento", sem afirmar
  recusa do pagador.
- **Validação:** `npm run test:ci` exit `0` (`264` suítes / `2.460` testes; cobertura global `97,29%`
  Stmts/Lines / `89,18%` Branch / `96,93%` Funcs), `test:check-console-noise` com `0` ruídos, `lint`,
  `lint:chars`, `knip` e canário `bench-ground-truth` (`16` testes) verdes.
- **Risco residual:** se o gateway reportar `failed/processing_error` e ainda assim tiver emitido um
  boleto válido, a repetição cria um segundo boleto; o cliente vê apenas o segundo e não há cobrança
  dupla (só o boleto exibido é pagável).
- **Evidência operacional complementar — Pedido #34 (PIX), 06/12/2026:** criado em `05/12`
  `20:10:04Z` com `date_of_expiration` em `06/12` `20:10:46Z`; o gateway expirou a Order
  (`status='canceled'`, `status_detail='expired'`, `last_updated_date` `06/12` `20:16:47Z`) e a
  reconciliação ativa aplicou `payment_status='cancelled'`/`order_status='cancelled'` em `06/12`
  `23:53:58Z`, com `stock_restored=true` e `last_sync_status='cancelled'` (produto 20 com estoque
  atualizado no mesmo instante). Não há evento em `payment_webhook_events` nem registro em
  `activity_logs`: a baixa veio de `reconcilePendingOrders` (`last_sync_*` é escrito por
  `lib/payment/reconcile-orders.js`), não do botão do painel. Comportamento esperado pelas rotinas de
  expiração/cancelamento ([ADR-0045](adr/0045-mercadopago-refund-expiration-debit-flag-and-go-live.md),
  [ADR-0052](adr/0052-mercadopago-active-order-cancellation-on-expiration.md)); sem relação com o
  defeito do #35.

---

# Ciclo 2 — 23/11/2026 (Auditoria Semanal)

## 1. Resumo da Auditoria

- **Data e horário da execução:** `23/11/2026, 10:00 (America/Sao_Paulo / BRT)` (`2026-11-23T10:00:37-03:00`).
- **Período efetivamente analisado:** `16/11/2026, 10:00 BRT` até `23/11/2026, 10:00 BRT` (últimos 7 dias móveis / 168 horas).
- **Auditor:** Antigravity (Google DeepMind) — rotina semanal somente leitura.
- **Fontes consultadas nesta auditoria:**
  - Documentos normativos e arquiteturais: [`AGENTS.md`](file:///home/gus/projetos/Caminhar/AGENTS.md), [`docs/ARQUITETURA_SITE_PUBLICO.md`](file:///home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md) (atualizado em `2026-11-23`) e [`docs/ARQUITETURA_SITE_PRIVADO.md`](file:///home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md) (atualizado em `2026-11-23`).
  - Documentação técnica e relatórios: [`docs/melhoria_mercadopago.md`](file:///home/gus/projetos/Caminhar/docs/melhoria_mercadopago.md) (Ciclo 1), [`CHANGELOG.md`](file:///home/gus/projetos/Caminhar/CHANGELOG.md), ADRs [`0037`](file:///home/gus/projetos/Caminhar/docs/adr/0037-internal-sales-mercadopago-and-customer-accounts.md) a [`0043`](file:///home/gus/projetos/Caminhar/docs/adr/0043-admin-inactivity-timeout-and-unified-401-session-guard.md), [`docs/retorno_da_semana.md`](file:///home/gus/projetos/Caminhar/docs/retorno_da_semana.md), [`docs/melhoria_agente.md`](file:///home/gus/projetos/Caminhar/docs/melhoria_agente.md), [`docs/melhoria_google.md`](file:///home/gus/projetos/Caminhar/docs/melhoria_google.md) e [`docs/melhoria_design.md`](file:///home/gus/projetos/Caminhar/docs/melhoria_design.md).
  - Histórico Git e working tree: `git log` exato na janela (`40 commits` de `b37c9f1` em `16/11 11:58` até `ee4ed2e` em `22/11 17:18`) + inspeção das `18` alterações pré-existentes não commitadas de `23/11/2026` no working tree.
  - Varredura e leitura integral dos módulos de pagamento, checkout, webhooks, domínio de pedidos/produtos, APIs públicas/visitante/admin, componentes UI, segurança/CSP/headers, scripts de manutenção/schema e suítes de teste listados na Seção 2.
  - Execuções read-only em `23/11/2026`:
    - **15 suítes Jest focadas na integração Mercado Pago / Vendas Internas:** `15/15` suítes e `167/167` testes aprovados em `10,304 s` (sem falhas).
    - **Canário do bench (`tests/unit/scripts/bench-ground-truth.test.js`):** `14/14` testes aprovados (`1,998 s`).
    - **Gates estáticos completos:** `npm run lint` (0 erros/warnings), `npm run knip` (0 issues), `npm run lint:workflows` (`actionlint 1.7.12` — 0 erros), `npm run lint:chars` (0 erros em `785` arquivos), `npm run security:check-sql` (0 vulnerabilidades em `264` arquivos) e `npm run security:check-credentials` (0 ocorrências em `102` arquivos).
    - **Métricas locais de cobertura (`logs/coverage-output.log`, `mtime` 22/11/2026 17:18):** inspecionadas linha a linha para todos os módulos do Mercado Pago e Gestão de Vendas.

### Principais Atividades Identificadas nos Últimos 7 Dias (16/11 a 23/11/2026)

1. **`b37c9f1` (16/11 11:58 — *ATT - Melhoria Agente*):** criação da suíte com PostgreSQL real [`tests/integration/domain/orders.db.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/domain/orders.db.test.js) (6 testes cobrindo reserva `FOR UPDATE`, rollback, JOINs e idempotência) e [`tests/integration/domain/customers.db.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/domain/customers.db.test.js) (6 testes), eliminando o risco histórico de *schema drift* ocultado por mocks.
2. **`dc77185` (16/11 12:24) + `01a4a3f` (16/11 15:14):** criação de [`cypress/e2e/checkout.cy.js`](file:///home/gus/projetos/Caminhar/cypress/e2e/checkout.cy.js) (4 cenários E2E), adição da verificação estática de colunas `INSERT`/`UPDATE` de `orders.js`/`customers.js` em [`tests/unit/scripts/schema-sources.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/scripts/schema-sources.test.js) e correção emergencial do `cy.intercept` em `/api/customer/orders` após falha no CI `e2e.yml` (Runs `#137`/`#138`).
3. **`905712e` (16/11 12:33):** criação da versão inicial (Ciclo 1) deste documento [`docs/melhoria_mercadopago.md`](file:///home/gus/projetos/Caminhar/docs/melhoria_mercadopago.md).
4. **`dbcbbc0` (16/11 18:08) + `6b69224` (17/11 17:53):** entrega da Ação 03 com [`scripts/maintenance/verify-mp-webhook.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/verify-mp-webhook.js), [`scripts/maintenance/start-webhook-tunnel.sh`](file:///home/gus/projetos/Caminhar/scripts/maintenance/start-webhook-tunnel.sh) e [`tests/unit/scripts/verify-mp-webhook.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/scripts/verify-mp-webhook.test.js) (6 testes); remoção da função duplicada de verificação HMAC em `6b69224`; homologação ao vivo do **Pedido #22** (cartão de crédito R$ 0,50) e entrega real de webhook via túnel HTTPS `cloudflared` + Simulador oficial do painel do Mercado Pago (`payment_webhook_events.id = 14` e `16`).
5. **`554c056`, `711813c`, `c1c7219`, `2d425db`, `f28b4c3`, `fa8d2a9`, `6f1a785`, `6762b05`, `feb768a` (18/11 17:40–20:30):** série de 9 commits documentando a homologação prática no Sandbox e no PostgreSQL dos cenários adicionais: **Pedido #23** (recusa pelo emissor), **Pedido #24** (pagamento em análise `'CONT'` + reconciliação ativa), **Pedido #25** (`required_call_for_authorize` `'CALL'`), **Pedido #26** (`insufficient_amount` `'FUND'`), **Pedidos #27/#28/#29** (`bad_filled_card_data`), **Pedido #30** (cartão pré-pago Elo aprovado) e **Pedido #31** (boleto expirado/cancelado com devolução atômica de 400 unidades).
6. **`80478dd`, `75fb1cb`, `fad08f6`, `7d68032`, `f161227` (19/11):** consolidação do login Google do visitante (`/entrar`, pré-requisito direto do checkout interno, ADR-0042 JWKS local) mantendo os domínios do Mercado Pago na CSP de [`pages/_document.js`](file:///home/gus/projetos/Caminhar/pages/_document.js), inclusão de monitoramento do endpoint em [`hooks/usePerformanceMetrics.js`](file:///home/gus/projetos/Caminhar/hooks/usePerformanceMetrics.js) e correção do vazamento de `MP_WEBHOOK_SECRET` entre testes em [`tests/unit/lib/payment/mercadopago.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/payment/mercadopago.test.js) (`7d68032`).
7. **`a681cc5` (20/11 01:07 — *ATT - Melhorias Design*):** substituição de tokens CSS inexistentes em `AdminSales.module.css` e `ProductCard.module.css`, remoção de estilos inline `style={{` em [`pages/checkout/[id].js`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js) e [`components/Admin/AdminSales.js`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js), criação de `design-system/pages/customer.md` e do guard [`tests/unit/tests-hygiene/css-tokens.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/tests-hygiene/css-tokens.test.js).
8. **`25081d9` (21/11 12:12 — *ATT - Visão Geral do Sistema - Gestão de Vendas*):** ampliação de [`pages/api/admin/stats.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/stats.js) e `AdminDashboard` com os cartões de `Gestão de Vendas` (contagens por meio de pagamento e andamento logístico) e `Produtos Internos`, com atalho direto para a subaba correspondente.
9. **`00758a7` (21/11 14:45 — *ATT - Alinhamento Gestão de Produtos*):** adição do filtro `modality=external` na listagem `GET` da Gestão de Produtos para não misturar produtos internos da Modalidade B.
10. **`e934811` (21/11 20:16 — *ATT - Login 1 Hora*, ADR-0043):** adição de `credentials: 'include'` e tratamento unificado HTTP `401` em [`components/Admin/AdminSales.js`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js).
11. **`c676098` (21/11 21:33) + `ee4ed2e` (22/11 17:18):** alinhamento visual de botões em `AdminSales.js`, pré-carregamento silencioso da contagem da subaba `Pedidos` ao abrir diretamente em `Produtos Internos` (corrigindo `Pedidos (0)` falso) e criação/expansão de [`tests/unit/components/Admin/AdminSales.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/components/Admin/AdminSales.test.js) (8 testes).
12. **`28b6b17` (22/11 10:14 — *ATT - Melhorias API*):** adição de rate limiting em `GET /api/checkout` (`60 req/min`), `GET /api/customer/orders` (`60 req/min`) e `PUT /api/customer/auth` (`30 req/min`).
13. **Working tree pré-existente de 23/11 (não commitado):** paridade de `link` obrigatório em [`pages/api/products.js`](file:///home/gus/projetos/Caminhar/pages/api/products.js) (Modalidade A) e alinhamento documental de status/modalidades em `ARQUITETURA_SITE_PUBLICO.md` e `ARQUITETURA_SITE_PRIVADO.md`.

### Situação Geral da Integração e Principais Descobertas

- **Maturidade funcional no Sandbox:** a arquitetura de pagamentos com Orders API (`/v1/orders`), tokenização SDK v2 no cliente, fallback de reconciliação ativa (`reconcile-orders.js`) e assinatura HMAC-SHA256 v2 está funcionalmente completa e amplamente exercitada no Sandbox oficial (PIX, boleto, crédito, pré-pago) e nas 15 suítes Jest executadas ao vivo (`167/167` aprovadas).
- **Descoberta crítica da auditoria aprofundada (Ciclo 2):** apesar dos avanços da semana em homologação Sandbox, UI e endurecimento de várias APIs (`28b6b17`), a revisão linha a linha de todos os arquivos revelou **11 lacunas confirmadas** (`MP-DIAG-01` a `MP-DIAG-11`) que ainda expõem o fluxo em produção real:
  1. **Risco P0 de segurança/disponibilidade (`MP-DIAG-01`):** `POST /api/webhooks/mercadopago` não possui rate limit nem validação temporal do campo `ts` no cabeçalho `x-signature`, permitindo replay indefinido com `body.id` sintético e amplificação de chamadas outbound `GET /v1/orders/{id}`.
  2. **Quebra de isolamento RBAC entre Modalidade A e B (`MP-DIAG-02`):** `PUT`/`DELETE`/`reorder` em `/api/admin/internal-products` e `/api/products` filtram apenas por `id` sem restringir `modality`, permitindo que um operador com permissão apenas em `Gestão de Produtos` altere/exclua um produto interno de venda direta (e vice-versa).
  3. **Exposição desnecessária de superfície PCI-DSS (`MP-DIAG-03`):** fallback direto para `/v1/card_tokens` aceita qualquer origem `http:` (não restrita a `localhost`/`127.0.0.1`), `checkout.js` ainda aceita `cardNumber` no schema Zod e `checkout/[id].js` não limpa `cardNumber`/`cardExpiry` do estado React após a compra.
  4. **Webhook descartando dados autoritativos (`MP-DIAG-04`) e engolindo eventos em condição de corrida (`MP-DIAG-05`):** em produção, o webhook consulta `fetchMercadoPagoPaymentStatus` (descartando `externalReference`, `statusDetail`, `mpOrderStatus` e `transactionId` vindos da API) e grava `event_key` mesmo quando `!current` (retornando `HTTP 200` e perdendo o evento para sempre).
  5. **Lacunas de estado, estoque e duplo clique (`MP-DIAG-06`):** `refunded`/`charged_back` podem sofrer downgrade por webhook atrasado; aprovação tardia sobre pedido cancelado fica inconsistente; `updateAdminOrder` não invalida `products:*` nem bloqueia reabertura de pedido cancelado; e `POST /api/checkout` não suporta chave de idempotência de tentativa do cliente.

---

## 2. Mapeamento do Fluxo Atual

### 2.1. Inventário Completo de Arquivos e Componentes Envolvidos

| Camada | Arquivo (caminho real verificado) | Responsabilidade na Integração Mercado Pago |
|---|---|---|
| **Gateway MP** | [`lib/payment/mercadopago.js`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js) | `createMercadoPagoPayment` (`POST /v1/orders`), `fetchMercadoPagoPaymentDetails`/`Status` (`GET /v1/orders/{id}` e `/v1/payments/{id}`), `mapMercadoPagoStatus`, `verifyMercadoPagoWebhookSignature` (HMAC v2), tratamento de HTTP 402 e normalização de resposta. |
| **Reconciliação Ativa** | [`lib/payment/reconcile-orders.js`](file:///home/gus/projetos/Caminhar/lib/payment/reconcile-orders.js) | `reconcilePendingOrders` — consulta `GET /v1/orders/{id}` para até 5 pedidos transitórios (`pending`, `in_process`, `authorized`) com `mp_payment_id` não-mock quando há `MP_ACCESS_TOKEN`. |
| **Mensagens & Formatação** | [`lib/payment/payment-status-messages.js`](file:///home/gus/projetos/Caminhar/lib/payment/payment-status-messages.js) | `getPaymentFeedback` (pt-BR), `formatCpfCnpj`, `isValidCpfCnpjDigits`, `normalizeMercadoPagoTicketUrl` (`/staging/payments/` → `/sandbox/payments/`). |
| **Domínio de Pedidos** | [`lib/domain/orders.js`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js) | `calculateShippingCost`, `createInternalOrder` (`FOR UPDATE` no estoque), `attachOrderPaymentInfo`, `cancelFailedCheckoutOrder`, `getCustomerOrders`, `getCustomerOrderById`, `getAdminOrders`, `updateAdminOrder`, `syncOrderPaymentStatus`, `processMercadoPagoWebhookEvent` e `applyPaymentStatusTransition`. |
| **Domínio de Produtos** | [`lib/domain/products.js`](file:///home/gus/projetos/Caminhar/lib/domain/products.js) | Separação `modality` (`'external'` vs `'internal'`), `stock`, `shipping_type`, `shipping_cost` e listagens filtradas. |
| **Domínio & Sessão Cliente** | [`lib/domain/customers.js`](file:///home/gus/projetos/Caminhar/lib/domain/customers.js), [`lib/auth/customer-auth.js`](file:///home/gus/projetos/Caminhar/lib/auth/customer-auth.js), [`lib/auth/google-id-token.js`](file:///home/gus/projetos/Caminhar/lib/auth/google-id-token.js) | Cadastro/login de compradores (`customers`), cookie `customerToken` (`scope: 'customer'`, 24h) e endereço padrão persistido no checkout. |
| **API Checkout** | [`pages/api/checkout.js`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js) | `GET` (dados do produto interno, rate limit 60/min) e `POST` (sessão cliente, rate limit 15/min, Zod, reserva de estoque, criação da ordem no MP e rollback em erro). |
| **API Webhook** | [`pages/api/webhooks/mercadopago.js`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js) | `POST` recepção de notificações `order` e `payment`, validação `x-signature` HMAC v2, consulta oficial à API em produção, atualização idempotente e invalidação de cache. |
| **API Pedidos Visitante** | [`pages/api/customer/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/customer/orders.js) | `GET` escopado por `session.customerId` (`?orderId=<id>` ou lista), rate limit 60/min e reconciliação ativa (`sync !== '0'`). |
| **API Auth Visitante** | [`pages/api/customer/auth.js`](file:///home/gus/projetos/Caminhar/pages/api/customer/auth.js) | Login/cadastro/Google (`/entrar`) e atualização de endereço/perfil (`PUT` 30/min). |
| **APIs Admin Vendas/Produtos** | [`pages/api/admin/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js), [`pages/api/admin/internal-products.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js), [`pages/api/products.js`](file:///home/gus/projetos/Caminhar/pages/api/products.js), [`pages/api/admin/stats.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/stats.js) | Gestão de pedidos (`GET` com `?sync=1`, `PUT` status/rastreio), CRUD produtos internos (Modalidade B), CRUD produtos externos (Modalidade A) e métricas do dashboard. |
| **Frontend Público & Cliente** | [`components/Features/Products/ProductCard.js`](file:///home/gus/projetos/Caminhar/components/Features/Products/ProductCard.js), [`pages/checkout/[id].js`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js), [`pages/entrar.js`](file:///home/gus/projetos/Caminhar/pages/entrar.js), [`pages/minha-conta.js`](file:///home/gus/projetos/Caminhar/pages/minha-conta.js) | Vitrine diferenciada (`Comprar` vs `Link para <site>`), checkout transparente (SDK JS v2, BIN, parcelas, PIX QR, boleto, polling 5s, `"Verificar pagamento agora"`) e histórico `/minha-conta`. |
| **Frontend Admin** | [`components/Admin/AdminSales.js`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js), [`components/Admin/AdminDashboard.js`](file:///home/gus/projetos/Caminhar/components/Admin/AdminDashboard.js), [`pages/admin.js`](file:///home/gus/projetos/Caminhar/pages/admin.js) | Aba #6 Gestão de Vendas (`Pedidos` + `Produtos Internos`), modal de gerenciamento, botão `"Sincronizar MP"`, pré-contagem `Pedidos (N)` e cartões no Dashboard. |
| **Infra, Segurança & Env** | [`pages/_document.js`](file:///home/gus/projetos/Caminhar/pages/_document.js), [`next.config.js`](file:///home/gus/projetos/Caminhar/next.config.js), [`proxy.js`](file:///home/gus/projetos/Caminhar/proxy.js), [`hooks/usePerformanceMetrics.js`](file:///home/gus/projetos/Caminhar/hooks/usePerformanceMetrics.js), [`scripts/check-env.js`](file:///home/gus/projetos/Caminhar/scripts/check-env.js), [`.env.example`](file:///home/gus/projetos/Caminhar/.env.example) | CSP permitindo SDK/iframes MP, headers HTTP, rate limit de borda (apenas `/api/auth/login`), orçamento de 5s para `/api/checkout` e documentação de variáveis `MP_*`. |
| **Banco & Schema** | [`scripts/migrations/023-sales-customers-and-modalities.js`](file:///home/gus/projetos/Caminhar/scripts/migrations/023-sales-customers-and-modalities.js), [`lib/crud/crud.js`](file:///home/gus/projetos/Caminhar/lib/crud/crud.js), [`scripts/validate-schema.js`](file:///home/gus/projetos/Caminhar/scripts/validate-schema.js) | Colunas em `products` (`modality`, `stock`, `shipping_type`, `shipping_cost`) e tabelas `customers`, `customer_refresh_tokens`, `orders`, `payment_webhook_events`. |
| **Scripts de Homologação** | [`scripts/maintenance/verify-mp-webhook.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/verify-mp-webhook.js), [`scripts/maintenance/start-webhook-tunnel.sh`](file:///home/gus/projetos/Caminhar/scripts/maintenance/start-webhook-tunnel.sh) | Geração/assinatura HMAC v2, dry-run/envio de webhook e subida de túnel HTTPS (`cloudflared`/`ngrok`/`ssh`). |
| **Testes Automatizados** | 15 suítes Jest unitárias/integração + 2 suítes `.db.test.js` + `cypress/e2e/checkout.cy.js` | Detalhados na Seção 2.2 e na análise `MP-DIAG-09` (`167` testes Jest + `12` DB real + `4` E2E). |
| **Documentação & ADRs** | [`AGENTS.md`](file:///home/gus/projetos/Caminhar/AGENTS.md), [`docs/ARQUITETURA_SITE_PUBLICO.md`](file:///home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md), [`docs/ARQUITETURA_SITE_PRIVADO.md`](file:///home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md), `docs/adr/0037`..`0043`, `design-system/pages/{admin,customer}.md` | Regras de processo, arquitetura, proteção Modalidade A x B, decisões e design system. |

### 2.2. Rotinas, Sequência de Execução, Dependências e Validações Existentes

1. **Rotina 1 — Compra Direta / Checkout Transparente (`ProductCard` → `/checkout/[id]` → `POST /api/checkout` → `/v1/orders`):**
   - *Etapas:* visitante clica em `Comprar` (Modalidade B) → `/checkout/[id]` valida `/api/customer/auth` (redireciona a `/entrar?next=...` se deslogado) e carrega produto via `GET /api/checkout?productId=<id>` → preenche entrega, CPF/CNPJ e meio de pagamento → para cartões, `checkout/[id].js` carrega `sdk.mercadopago.com/js/v2`, detecta BIN (`getPaymentMethods`), busca parcelas (`getInstallments`) e gera token (`createCardToken` com fallback HTTP em `/v1/card_tokens`) → `POST /api/checkout` aplica rate limit (15/min), valida schema Zod, executa `createInternalOrder` com `SELECT ... FOR UPDATE` na tabela `products` (reservando estoque), atualiza endereço padrão do cliente em paralelo a `createMercadoPagoPayment` (`POST https://api.mercadopago.com/v1/orders` com `X-Idempotency-Key: caminhar-order-<id>` e timeout de 15 s) → em HTTP `200`/`201` ou HTTP `402` com `data.id`, grava `attachOrderPaymentInfo` (se recusa/falha imediata, restaura estoque) → em falha de rede/5xx/400/422, executa `cancelFailedCheckoutOrder` e devolve estoque.
   - *Dependências:* autenticação isolada de cliente (`customerToken`), produto `published = true` e `modality = 'internal'`, variáveis `MP_ACCESS_TOKEN` / `NEXT_PUBLIC_MP_PUBLIC_KEY` (modo simulado local quando ausentes fora de produção).
   - *Validações existentes:* Zod em endereço, enum de meio, documento não repetido, tokenização obrigatória com `MP_ACCESS_TOKEN`/produção, valores mínimos (`R$ 0,01` PIX, `R$ 0,50` cartão, `R$ 4,00` boleto) no cliente, `SELECT ... FOR UPDATE` no banco.

2. **Rotina 2 — Recepção Assíncrona de Webhooks (`POST /api/webhooks/mercadopago`):**
   - *Etapas:* extrai `data.id` (query ou body) e headers `x-signature` / `x-request-id` → valida HMAC-SHA256 v2 (`verifyMercadoPagoWebhookSignature`, `data.id` em minúsculas, `timingSafeEqual`; fail-closed se `MP_WEBHOOK_SECRET` configurado ou se `NODE_ENV=production`) → filtra tópicos (`order` / `payment`; demais tópicos como `merchant_order` retornam `200 { ignored: true }`) → decide status (`NODE_ENV=production`: consulta `fetchMercadoPagoPaymentStatus`; fora de produção: aceita status explícito do corpo, senão consulta API se houver token, senão `'approved'`) → executa `processMercadoPagoWebhookEvent` (insert `ON CONFLICT (event_key) DO NOTHING`, lookup por `mp_payment_id` com fallback numérico por `external_reference`, transição `applyPaymentStatusTransition` com lock `FOR UPDATE` e baixa/restauração única por `stock_restored`) → invalida cache `products:*`.

3. **Rotina 3 — Reconciliação Ativa Pull (`lib/payment/reconcile-orders.js`):**
   - *Etapas:* disparada em `GET /api/customer/orders` (lista ou `?orderId=<id>` com `sync !== '0'`, incluindo polling a cada 5 s — máximo 36 ciclos em aba visível — e botão `"Verificar pagamento agora"` no checkout) e em `GET /api/admin/orders` (lista ou botão `"Sincronizar MP"` com `?sync=1`) → filtra até `maxOrders = 5` (ou `1` por `?orderId`) pedidos transitórios (`pending`, `in_process`, `authorized`) não cancelados com `mp_payment_id` real (não iniciado por `mp_`) → chama `fetchMercadoPagoPaymentDetails` em `Promise.allSettled` → se houver mudança de status ou detalhe (`status_detail`/`mp_order_status`), grava via `syncOrderPaymentStatus` (`FOR UPDATE`) e invalida `products:*` apenas se `stock_restored` mudou para `true`.

4. **Rotina 4 — Gestão Operacional no `/admin` (`AdminSales.js` + `AdminDashboard.js`):**
   - *Etapas:* operador autenticado com permissão `Gestão de Vendas` acessa subaba `Pedidos` (busca, 3 filtros, paginação, exportação CSV, modal de atualização de `order_status` + `tracking_code` com devolução automática de estoque ao cancelar, botão `"Sincronizar MP"` com auditoria) ou subaba `Produtos Internos` (`AdminCrudBase`, curadoria 1-based, estoque, frete grátis/fixo/calculado). A Visão Geral (`stats.js`) exibe resumo das contagens e navega diretamente para cada subaba.

5. **Participação dos Agentes:** o processo definido no `AGENTS.md` §2 contempla OpenCode (`oh-my-opencode-slim`: orchestrator, explorer, designer, fixer, oracle) e Antigravity executando o ciclo ponta a ponta. Entretanto, todos os 40 commits da janela possuem autor Git único (`caminhar`), o MCP `ai-memory` foi negado por permissão nesta sessão e não há transcrições locais de OpenCode/sessões anteriores do Antigravity — portanto, **não é confirmado** qual agente individual executou cada commit específico da semana.

---

## 3. Avaliação das Correções Realizadas na Janela (16/11 a 23/11/2026)

| Data / Commit | Problema Motivador | Arquivos Principais | O Que Foi Feito | Avaliação e Nível de Validação | Regressões / Lacunas Restantes |
|---|---|---|---|---|---|
| 16/11 (`b37c9f1`) | *Schema drift* ocultado por mocks de `db.js` em `orders.js` e `customers.js` (ADR-0039) | `tests/integration/domain/orders.db.test.js`, `customers.db.test.js` | 12 testes contra PostgreSQL real via Testcontainers (`FOR UPDATE`, JSONs, JOINs, webhooks). | **Implementada — validação em CI remoto não confirmada nesta sessão** (8 suítes `.db.test.js` puladas localmente sem Docker; `schema-sources.test.js` validado 7/7 ao vivo). | Aderente à arquitetura (ADR-0039); pendente confirmar execução remota em `test-db-coverage.yml`. |
| 16/11 (`dc77185` → `01a4a3f`) | Ausência de cobertura E2E navegável para `/checkout/[id]` e `/minha-conta` | `cypress/e2e/checkout.cy.js`, `docs/PROJECT_cypress.md` | 4 cenários E2E (auth redirect, checkout com endereço, PIX + reconciliação, `/minha-conta`); `01a4a3f` corrigiu overload de `cy.intercept`. | **Efetivamente validada no ciclo anterior (Run #141, 4 passing após `01a4a3f`)**; não re-executada ao vivo nesta rodada read-only. | Falhou no 1º push por falta de execução local antes do commit; cobre apenas PIX (falta cartão/recusa/boleto — `MP-DIAG-09`). |
| 16–17/11 (`dbcbbc0` → `6b69224`) | Necessidade de homologar webhooks reais da nuvem do MP em `localhost` | `scripts/maintenance/{verify-mp-webhook.js,start-webhook-tunnel.sh}`, `verify-mp-webhook.test.js` | Scripts de assinatura HMAC v2/túnel + 6 testes unitários; `6b69224` removeu cópia duplicada de `verifyMercadoPagoWebhookSignature`. | **Efetivamente validada** (6/6 testes Jest ao vivo + entrega real via `cloudflared` e Simulador MP gravada em `payment_webhook_events` ids 14 e 16). | Regressão inicial de duplicação já corrigida em `6b69224`. |
| 18/11 (`554c056`–`feb768a`) | Cobertura de Sandbox limitada apenas a PIX/boleto/aprovação crédito | `docs/melhoria_mercadopago.md`, `docs/ARQUITETURA_SITE_PUBLICO.md` | Validação prática e documentação dos Pedidos #23–#31 (recusas, `'CONT'`, pré-pago Elo, boleto expirado). | **Homologação registrada** no documento e em commits da semana; estado atual do banco local não reconsultado nesta rodada. | Sem alterações de código; expôs ausência de validação de `debit_card` direto (depende de habilitação comercial). |
| 19/11 (`7d68032`) | Vazamento de `MP_WEBHOOK_SECRET` entre testes de `mercadopago.test.js` após inclusão em `.env`/setup | `tests/unit/lib/payment/mercadopago.test.js` | Adicionado `delete process.env.MP_WEBHOOK_SECRET` explícito nos dois cenários de segredo ausente. | **Efetivamente validada** (`22/22` testes passando ao vivo). | Sem efeitos colaterais. |
| 20/11 (`a681cc5`) | 24 tokens CSS inválidos e estilos inline em `AdminSales` e `checkout/[id]` | `AdminSales.module.css`, `ProductCard.module.css`, `checkout/[id].js`, `AdminSales.js`, `css-tokens.test.js` | Tokens corrigidos, `style={{` removido e guarda global CSS criada em `tests/unit/tests-hygiene/`. | **Efetivamente validada** (`7/7` testes de higiene CSS passando ao vivo). | Manteve contraste de `.linkShopee`/`.linkAmazon` tratado separadamente no `melhoria_design.md`. |
| 21/11 (`25081d9`) | Ausência de métricas de Vendas Internas e Produtos Internos na Visão Geral | `pages/api/admin/stats.js`, `AdminDashboard.js`, `AdminSales.js` | Cartões + barras de `Gestão de Vendas` e `Produtos Internos` com atalho por `initialSubTab`. | **Parcialmente validada** (testes de `stats.test.js` e `AdminDashboard.test.js` na semana). | Introduziu 11 novos `SELECT COUNT(*)` no endpoint (`MP-DIAG-10`) e dependeu de `ee4ed2e` para corrigir `Pedidos (0)`. |
| 21/11 (`00758a7`) | `Gestão de Produtos` podia listar produtos internos junto aos externos | `components/Admin/AdminProducts.js`, `AdminCrudBase.js`, `useAdminCrud.js` | Passou `modality=external` no `GET /api/products` do painel. | **Parcialmente resolvida** (`GET` isolado). | Deixou `PUT`/`DELETE`/`reorder` de `/api/products` e `/api/admin/internal-products` sem checagem de `modality` no servidor (`MP-DIAG-02`). |
| 21/11 (`e934811`) | Falha de UX após expiração de 1h do JWT no `/admin` | `AdminSales.js`, `pages/admin.js`, `utils/adminSession.js` | `credentials: 'include'` e interceptação unificada de HTTP `401` em `AdminSales`. | **Efetivamente validada** na suíte `AdminSales.test.js` (`8/8`). | Sem regressões conhecidas. |
| 21–22/11 (`c676098`, `ee4ed2e`) | Desalinhamento de botões e exibição falsa de `Pedidos (0)` ao abrir direto em `Produtos Internos` | `AdminSales.js`, `AdminSales.module.css`, `AdminSales.test.js` | Pré-carregamento silencioso de contagem (`limit=1&sync=0`) e 8 testes de UI. | **Efetivamente validada** (`8/8` testes passando ao vivo). | Baixa cobertura geral de funções em `AdminSales.js` permanece (`32,25%` — `MP-DIAG-09`) e `payment_method` cru (`MP-DIAG-10`). |
| 22/11 (`28b6b17`) | Falta de rate limit em rotas públicas e de visitante | `pages/api/checkout.js` (`GET`), `pages/api/customer/orders.js` (`GET`), `pages/api/customer/auth.js` (`PUT`) | Rate limiting 60/min em `GET checkout` e `GET customer/orders`, 30/min em `PUT customer/auth`. | **Efetivamente validada** nas rotas alteradas (testes 429 passando ao vivo). | Não alcançou `POST /api/webhooks/mercadopago` (`MP-DIAG-01`) nem `GET /api/admin/orders` (`MP-DIAG-08`). |

---

## 4. Validação dos Processos do Mercado Pago

Avaliação dos **14 processos previstos na Seção 6 da auditoria**, confrontando a implementação real com as evidências disponíveis:

| # | Processo Avaliado | Situação Real | Evidências e Observações Objetivas | Diagnósticos Relacionados |
|---|---|---|---|---|
| **1** | Comunicação entre o site e a API do Mercado Pago | **Implementado e validado** | `lib/payment/mercadopago.js` implementa `POST /v1/orders` (timeout 15s), `GET /v1/orders/{id}` e `/v1/payments/{id}` (timeout 8s), `X-Idempotency-Key` e tratamento de HTTP `402`. Requer atenção apenas para leitura de `payments[0]` e falta de idempotência de tentativa no checkout. | `MP-DIAG-06`, `MP-DIAG-10` |
| **2** | Configuração de credenciais e ambientes | **Parcialmente implementado** | `.env.example` documenta `MP_ACCESS_TOKEN`, `NEXT_PUBLIC_MP_PUBLIC_KEY` e `MP_WEBHOOK_SECRET`, e o app falha fechado em produção sem token/segredo; contudo, `scripts/check-env.js` não valida consistência/prontidão de produção do MP e a homologação ocorreu apenas em Sandbox. | `MP-DIAG-07` |
| **3** | Criação e identificação das transações | **Com falhas identificadas** | Reserva atômica `FOR UPDATE` e rollback em falha estão validados (`orders.db.test.js`), porém `POST /api/checkout` não possui chave de idempotência de tentativa do cliente (risco de duplicar pedido e cobrança em duplo clique/retry) e aceita `quantity` inválida coagida para `1` e CPF/CNPJ sem dígito verificador. | `MP-DIAG-06`, `MP-DIAG-07` |
| **4** | Processamento de pagamentos via PIX | **Implementado e validado** | Emissão de `qr_code`/`qr_code_base64`, normalização de `ticket_url`, reconciliação automática (polling 5s + botão `"Verificar pagamento agora"`), validado no Sandbox (Pedido #20), Jest e Cypress (`checkout.cy.js`). | — |
| **5** | Processamento de pagamentos via cartão de crédito | **Implementado e validado** | Tokenização client-side via SDK JS v2, detecção de BIN, parcelas e fluxo de aprovação/análise/recusa validados no Sandbox (Pedidos #22–#29) e Jest. Exige endurecimento no fallback HTTP `/v1/card_tokens`, limpeza de estado e ampliação do E2E. | `MP-DIAG-03`, `MP-DIAG-09` |
| **6** | Processamento de pagamentos via cartão de débito | **Parcialmente implementado** | Cartão pré-pago Elo (`prepaid_card`, sem `installments`) implementado e validado no Sandbox (Pedido #30). Débito direto (`debit_card` / `debelo`) possui tratamento de erro `payment_method_not_allowed_for_collector`, mas depende de habilitação comercial do recebedor no Mercado Pago para uso real. | *(dependência externa)* |
| **7** | Processamento de pagamentos via boleto | **Implementado e validado** | Linha digitável, `ticket_url` normalizado de `/staging/payments/` para `/sandbox/payments/`, endereço obrigatório do pagador e cancelamento/expiração com devolução de estoque validados no Sandbox (Pedidos #21 e #31) e Jest. | `MP-DIAG-09` *(E2E)* |
| **8** | Atualização dos estados das transações | **Com falhas identificadas** | Transições básicas estão cobertas com `FOR UPDATE`, mas `refunded`/`charged_back` não são protegidos contra downgrade, aprovação tardia sobre pedido cancelado gera estado inconsistente de estoque, `updateAdminOrder` reabre pedido cancelado sem re-reservar estoque e não invalida cache. | `MP-DIAG-06`, `MP-DIAG-07` |
| **9** | Recebimento e processamento de webhooks | **Com falhas identificadas** | Suporte dual `order`/`payment`, idempotência por `event_key` e fallback `external_reference` funcionam no cenário nominal, mas há falhas: ausência de rate limit, descarte dos metadados da API oficial em produção, perda definitiva de evento quando `!current` (race condition) e invalidação de cache incondicional. | `MP-DIAG-01`, `MP-DIAG-04`, `MP-DIAG-05`, `MP-DIAG-08` |
| **10** | Validação da autenticidade das notificações | **Com falhas identificadas** | `verifyMercadoPagoWebhookSignature` implementa manifesto v2 com `data.id` minúsculo e `timingSafeEqual`, porém não valida expiração temporal do campo `ts`, permitindo replay indefinido com `body.id` sintético. | `MP-DIAG-01` |
| **11** | Tratamento de pagamentos aprovados, pendentes, recusados e cancelados | **Implementado e validado** | Mensagens pt-BR centrais (`payment-status-messages.js`) e devolução única via `stock_restored` testadas no Sandbox e Jest; pendências cosméticas/operacionais em `AdminSales.js` (método de pagamento em inglês, `<select>` incompleto e modal sem status de pagamento). | `MP-DIAG-10` |
| **12** | Tratamento de erros e situações inesperadas | **Implementado e validado** | Falhas da API do MP retornam mensagens humanas sem vazar `error.message` cru, fazem rollback de estoque no checkout e retornam `502`/`503` no webhook em falha de consulta. Há branches de erro descobertos nos testes unitários. | `MP-DIAG-09` |
| **13** | Segurança das operações | **Com falhas identificadas** | Isolamento `customers` × `users`, `customerToken`, proteção `x-signature` e tokens client-side estão ativos; contudo permanecem abertos: webhook sem rate limit/anti-replay (`MP-DIAG-01`), mutações cruzadas de modalidade (`MP-DIAG-02`), brechas de higiene PCI no fallback/estado (`MP-DIAG-03`) e falta de rate limit em `GET /api/admin/orders` (`MP-DIAG-08`). | `MP-DIAG-01`, `MP-DIAG-02`, `MP-DIAG-03`, `MP-DIAG-08` |
| **14** | Testes automatizados e internos | **Parcialmente implementado** | 167 testes em 15 suítes Jest aprovados + 12 `.db.test.js` + 4 E2E Cypress. Contudo, `AdminSales.js` tem apenas 32,25% de funções testadas, faltam thresholds em `jest.config.js` para `lib/payment/` e `pages/api/webhooks/`, faltam cenários E2E para cartão/recusa/boleto e não há cenários de carga k6 para checkout/webhook. | `MP-DIAG-09` |

---

## 5. Auditoria da Atuação dos Agentes

### 5.1. Pontos Positivos Verificados na Janela

1. **Conformidade estrutural e arquitetural:** os agentes mantiveram rigorosamente a separação entre Modalidade A (Gestão de Produtos) e Modalidade B (Gestão de Vendas), o isolamento entre `customers` (`customerToken`) e `users`, e registraram as decisões da semana em ADRs e atualizações síncronas em `docs/ARQUITETURA_SITE_PUBLICO.md` e `docs/ARQUITETURA_SITE_PRIVADO.md`.
2. **Criação de guardas permanentes contra regressão:** destaque para [`tests/integration/domain/orders.db.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/domain/orders.db.test.js) (SQL real), ampliação da checagem estática de colunas em [`tests/unit/scripts/schema-sources.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/scripts/schema-sources.test.js), [`tests/unit/tests-hygiene/css-tokens.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/tests-hygiene/css-tokens.test.js) e autocorreção da duplicação em `verify-mp-webhook.js` no commit `6b69224`.
3. **Homologação abrangente no Sandbox:** validação metódica dos fluxos positivos, negativos e de borda (Pedidos #22 a #31 e entrega real via `cloudflared` + Simulador MP) sem comprometer o código de produção.
4. **Gates estáticos limpos:** zero ocorrências em `eslint`, `knip`, `lint:workflows`, `lint:chars`, `security:check-sql`, `security:check-credentials` e `bench-ground-truth.test.js`.

### 5.2. Falhas de Processo Identificadas (Alimentando `MP-DIAG-11`)

1. **Revisões parciais sem varredura de rotas irmãs e consumidores:**
   - Em `28b6b17` (*Melhorias API*), foram endurecidas `GET /api/checkout`, `GET /api/customer/orders` e `PUT /api/customer/auth`, mas `POST /api/webhooks/mercadopago` e `GET /api/admin/orders` ficaram sem revisão.
   - Em `00758a7` (*Alinhamento Gestão de Produtos*), o filtro `modality=external` foi adicionado apenas na UI/GET de `AdminProducts`, sem verificar os endpoints de mutação (`PUT`/`DELETE`/`reorder`) em `pages/api/products.js` e `pages/api/admin/internal-products.js`.
2. **Commit de spec Cypress sem execução local prévia (`dc77185` → `01a4a3f`):** a primeira versão de `checkout.cy.js` falhou no CI (`e2e.yml` Runs `#137`/`#138`) por sintaxe incorreta de `cy.intercept`.
3. **Quebra temporária por alteração de config de editor (`60acbc2` → `7d68032`):** mudança em `.vscode/settings.json` sem rodar `npm test` afetou 13 suítes por exposição de `.env` na execução do Jest (resolvido em `7d68032`, e nova regra já proposta no `melhoria_agente.md` / `AGENTS.md`).
4. **Imprecisão factual residual no Ciclo 1:** o relatório do Ciclo 1 afirmou na tabela inicial que `reconcile-orders.js` atuava "com lock", quando o mecanismo real de lock transacional (`SELECT ... FOR UPDATE`) fica apenas em `syncOrderPaymentStatus` (`lib/domain/orders.js`) — `reconcilePendingOrders` executa chamadas HTTP concorrentes sem single-flight/cooldown antes de gravar.
5. **Rastreabilidade de logs e autoria:** `logs/tests-output.log` e `logs/coverage-output.log` não gravam cabeçalho com data/hora nem SHA de commit, e o Git registra autor único sem identificar qual agente (OpenCode vs Antigravity) atuou em cada entrega.

---

## 6. Diagnóstico Detalhado dos Problemas

### `MP-DIAG-01` — Ausência de rate limiting e de expiração temporal (`ts`) no endpoint de Webhook
- **Identificação:** `MP-DIAG-01`
- **Classificação:** Novo no Ciclo 2 (origem histórica no commit `6424780`, 08/11/2026) — **Confirmado**
- **Descrição:** O endpoint `POST /api/webhooks/mercadopago` não aplica `checkRateLimit` em nenhuma etapa (nem no handler, nem em `proxy.js`), e `verifyMercadoPagoWebhookSignature` valida apenas o HMAC sobre `id:<dataId>;request-id:<requestId>;ts:<ts>;`, sem verificar se o timestamp `ts` está dentro de uma janela temporal recente. Como `body.id` não faz parte do manifesto assinado, qualquer requisição capturada com assinatura válida (ou sem assinatura fora de produção) pode ser retransmitida indefinidamente alterando apenas `body.id`.
- **Evidências:**
  - [`pages/api/webhooks/mercadopago.js:10-118`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js#L10-L118): ausência completa de chamada a `checkRateLimit` ou `getClientIP(req)`.
  - [`proxy.js:27-29,96-98`](file:///home/gus/projetos/Caminhar/proxy.js#L27-L29): `RATE_LIMIT_CONFIG` e `matcher` cobrem apenas `/api/auth/login`.
  - [`lib/payment/mercadopago.js:422-441`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js#L422-L441): extrai `const ts = parts.ts`, mas não impõe janela máxima (`|now - ts|`) nem valida se `ts` é numérico válido.
  - [`pages/api/webhooks/mercadopago.js:88`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js#L88): `const eventId = body?.id || ...` permite gerar chaves únicas infinitas na tabela `payment_webhook_events` caso `body.id` varie em replays.
- **Arquivos ou componentes envolvidos:** `pages/api/webhooks/mercadopago.js`, `lib/payment/mercadopago.js`.
- **Etapa em que ocorre:** Recepção e autenticação de webhooks (`POST /api/webhooks/mercadopago`).
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* prioridade dada à verificação da assinatura HMAC sem incluir camada de rate limiting por IP e verificação etária do timestamp `ts` (ambas ausentes na entrega inicial e não cobertas na revisão `28b6b17`).
  - *Hipótese:* assumiu-se que a assinatura `x-signature` bastaria contra abuso, desconsiderando ataques de replay com assinatura legítima antiga ou flood de requisições inválidas (`401`).
- **Impacto:** **Crítico/Alto** — flood de `POST` inválidos consome recursos do processo e logs; replay de evento assinado com variação de `body.id` provoca chamadas HTTP outbound repetidas contra `https://api.mercadopago.com/v1/orders/{id}` (risco de esgotamento de cota/rate limit da conta junto ao Mercado Pago) e crescimento artificial da tabela `payment_webhook_events`.
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P0 (Crítica/Alta)**

---

### `MP-DIAG-02` — Falta de isolamento server-side de `modality` em mutações e reordenação de produtos
- **Identificação:** `MP-DIAG-02`
- **Classificação:** Novo no Ciclo 2 (origem histórica no commit `6424780`, 08/11/2026) — **Confirmado**
- **Descrição:** Embora `GET /api/admin/internal-products` passe `modality = 'internal'` e a UI de `AdminProducts` passe `?modality=external` no `GET /api/products` (desde `00758a7`), nenhum dos dois endpoints nem o domínio `lib/domain/products.js` validam `modality` nas operações de `PUT` (edição), `DELETE` (exclusão) ou `PUT action: "reorder"`. Um operador autenticado apenas com a permissão `Gestão de Produtos` pode editar, publicar/despublicar, reordenar ou excluir um produto interno (`modality = 'internal'`) via `/api/products`, e um operador com permissão apenas em `Gestão de Vendas` pode fazer o inverso via `/api/admin/internal-products` (ou mesmo converter um produto externo em interno enviando seu ID).
- **Evidências:**
  - [`pages/api/admin/internal-products.js:165-167,196-199,224`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js#L165-L224): `updateRecords('products', { position }, { id })`, `updateProduct(updateId, ...)` e `deleteProduct(deleteId)` filtram apenas por `id` (e em L198 o `PUT` força `modality: 'internal'` sobre qualquer `id`).
  - [`pages/api/products.js:264-266,298,334`](file:///home/gus/projetos/Caminhar/pages/api/products.js#L264-L334): `updateRecords`, `updateProduct` e `deleteProduct` também filtram apenas por `id` e permitem que `handleAdminGet` sem `?modality=external` devolva produtos internos se chamado diretamente.
  - [`lib/domain/products.js:232-270`](file:///home/gus/projetos/Caminhar/lib/domain/products.js#L232-L270): `updateProduct(id, data)` e `deleteProduct(id)` não aceitam filtro opcional de `expectedModality`.
  - Violação direta da regra de proteção em `docs/ARQUITETURA_SITE_PRIVADO.md` §9 (separação Gestão de Produtos × Gestão de Vendas e autorização fail-closed).
- **Arquivos ou componentes envolvidos:** `pages/api/admin/internal-products.js`, `pages/api/products.js`, `lib/domain/products.js`, `components/Admin/AdminProducts.js`.
- **Etapa em que ocorre:** Gestão administrativa de produtos externos e internos no `/admin`.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* separação das modalidades construída originalmente apenas como filtro de consulta (`GET`) mantendo a mesma tabela `products` e funções genéricas de `updateProduct`/`deleteProduct` por `id`.
  - *Hipótese:* nenhum operador de teste possuía cargo granular sem todas as permissões durante a homologação, ocultando a brecha entre as duas abas.
- **Impacto:** **Alto** — quebra da fronteira de RBAC entre Gestão de Produtos (afiliados) e Gestão de Vendas (e-commerce com estoque/Mercado Pago), permitindo alteração acidental ou indevida de preço/estoque/exclusão de itens de outra área.
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P1 (Alta)**

---

### `MP-DIAG-03` — Superfície PCI-DSS desnecessária no fallback de tokenização, schema `cardNumber` e estado React do checkout
- **Identificação:** `MP-DIAG-03`
- **Classificação:** Novo no Ciclo 2 (origem histórica no commit `819bcb1`, 13/11/2026) — **Confirmado**
- **Descrição:** Três lacunas de higiene PCI-DSS foram identificadas no fluxo de cartão:
  1. Em `pages/checkout/[id].js`, quando `mp.createCardToken` falha com `'SSL certificate is required'` (exigência do SDK JS v2 em conexões sem HTTPS), o código realiza chamada direta via `fetch('https://api.mercadopago.com/v1/card_tokens?public_key=...')` sempre que `window.location?.protocol === 'http:'`, sem restringir a `localhost`/`127.0.0.1` e mantendo o bloco compilado também em produção.
  2. Em `pages/api/checkout.js`, `paymentDetails.cardNumber` continua declarado no schema Zod e aceito pelo `POST` sem rejeição em produção (embora seja apagado em L227 apenas quando `token` está presente).
  3. Após finalizar a compra (`setCompletedOrder(data.order)`), `pages/checkout/[id].js` limpa apenas `cardSecurityCode` (`L630`), mantendo `cardNumber` e `cardExpiry` preenchidos em memória React até o usuário sair da página.
- **Evidências:**
  - [`pages/checkout/[id].js:137-172`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js#L137-L172): `isHttpProtocol = typeof window !== 'undefined' && window.location?.protocol === 'http:'` sem validação de `NODE_ENV !== 'production'` nem de hostname local (`localhost` / `127.0.0.1`).
  - [`pages/checkout/[id].js:630`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js#L630): `setCardSecurityCode('');` sem limpar `setCardNumber('')` e `setCardExpiry('')`.
  - [`pages/api/checkout.js:41,227`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js#L41): `cardNumber: z.string().trim().optional()` ainda aceito no schema de entrada.
- **Arquivos ou componentes envolvidos:** `pages/checkout/[id].js`, `pages/api/checkout.js`, `lib/payment/mercadopago.js` (`L328` modo mock sem token).
- **Etapa em que ocorre:** Tokenização no navegador e recepção do payload de checkout de cartão.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* o fallback direto `/v1/card_tokens` foi introduzido para destravar testes no `http://localhost:3000` sem HTTPS (ADR-0039/0040), e o campo legado `cardNumber` foi mantido no schema apenas para o fallback de mock local sem `MP_ACCESS_TOKEN`.
- **Impacto:** **Alto** — em ambiente de staging/homologação HTTP não-local ou configuração incorreta sem HTTPS em produção, dados de cartão sairiam do fluxo oficial do SDK JS v2; além disso, aceitar `cardNumber` no payload do servidor aumenta escopo de auditoria PCI-DSS.
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P1 (Alta)**

---

### `MP-DIAG-04` — Webhook em produção descarta metadados da API oficial e persiste campos vindos do corpo da requisição
- **Identificação:** `MP-DIAG-04`
- **Classificação:** Novo no Ciclo 2 (origem histórica no commit `f46ebf4`, 14/11/2026) — **Confirmado**
- **Descrição:** O módulo `lib/payment/mercadopago.js` já oferece `fetchMercadoPagoPaymentDetails(id, { eventType })`, que retorna `{ paymentStatus, rawStatus, mpOrderStatus, statusDetail, externalReference, transactionId }` diretamente da API oficial do Mercado Pago. Porém, `pages/api/webhooks/mercadopago.js` chama apenas `fetchMercadoPagoPaymentStatus` (que descarta tudo exceto `paymentStatus`), enquanto lê `externalReference`, `bodyStatusDetail`, `resolvedOrderStatus` e `resolvedTxId` exclusivamente de `req.body` (que não é autenticado pelo HMAC em seu conteúdo completo, apenas `data.id`). Em notificações enxutas que trazem somente `{ type: 'order', data: { id: 'ORD...' } }` (ou se o corpo for adulterado em campos extras), o `external_reference` e os detalhes gravados em `mp_payload` ficam vazios ou divergentes da API oficial.
- **Evidências:**
  - [`pages/api/webhooks/mercadopago.js:58-86,90-105`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js#L58-L105): extrai `txPayment`, `bodyStatusDetail`, `resolvedOrderStatus`, `resolvedTxId` e `externalReference` do `body` nas linhas 58–66; nas linhas 73–75 chama `fetchMercadoPagoPaymentStatus` (em vez de `fetchMercadoPagoPaymentDetails`).
  - [`lib/payment/mercadopago.js:339-392`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js#L339-L392): `fetchMercadoPagoPaymentDetails` já existe e retorna os metadados autoritativos completos.
- **Arquivos ou componentes envolvidos:** `pages/api/webhooks/mercadopago.js`, `tests/integration/api/webhooks/mercadopago.test.js`.
- **Etapa em que ocorre:** Processamento de notificações webhook em produção / ambientes com `MP_ACCESS_TOKEN`.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* quando o ADR-0041 introduziu `fetchMercadoPagoPaymentDetails` para a reconciliação ativa (`reconcile-orders.js`), o handler de webhook manteve a chamada antiga `fetchMercadoPagoPaymentStatus` e adicionou leitura de metadados do `body` para acelerar o registro de `mp_payload`.
- **Impacto:** **Alto** — `external_reference` ausente no corpo impede o fallback de condição de corrida (`ADR-0041`); `status_detail` e `mp_transaction_id` no banco/UI podem ficar ausentes ou desalinhados com a API oficial do Mercado Pago.
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P1 (Alta)**

---

### `MP-DIAG-05` — Evento de webhook em condição de corrida (`!current`) é gravado como concluído e retorna HTTP 200
- **Identificação:** `MP-DIAG-05`
- **Classificação:** Novo no Ciclo 2 (origem histórica no commit `6424780`, 08/11/2026) — **Confirmado**
- **Descrição:** Em `processMercadoPagoWebhookEvent` (`lib/domain/orders.js`), o `INSERT INTO payment_webhook_events` acontece antes da localização do pedido por `mp_payment_id` / `external_reference`. Se o webhook chegar milissegundos antes de `attachOrderPaymentInfo` concluir a gravação de `mp_payment_id` (ou se ocorrer qualquer condição transitória em que `!current`), a transação faz `COMMIT` normalmente gravando `event_key` em `payment_webhook_events` e o endpoint responde `HTTP 200 { received: true, duplicate: false, orderId: null }`. Como o evento ficou registrado em `payment_webhook_events` e o MP recebeu `200 OK`, o Mercado Pago **nunca mais reenvia** o webhook e futuras tentativas com o mesmo `event_key` serão ignoradas como `duplicate: true`.
- **Evidências:**
  - [`lib/domain/orders.js:535-585`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js#L535-L585): insere em `payment_webhook_events` na L535–542 e retorna `{ duplicate: false, order: null }` na L583 sem desfazer o insert (commitando a transação).
  - [`pages/api/webhooks/mercadopago.js:109-113`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js#L109-L113): retorna sempre `200` mesmo quando `result.order` é `null` (diferenciando apenas tópico ignorado na L51).
  - Nota: embora `externalReference` reduza a chance no `attachOrderPaymentInfo` após `createInternalOrder`, caso ocorra atraso entre a chamada ao MP e a disponibilidade do registro ou falha temporária de visibilidade, o evento é permanentemente perdido do ponto de vista de push.
- **Arquivos ou componentes envolvidos:** `lib/domain/orders.js`, `pages/api/webhooks/mercadopago.js`.
- **Etapa em que ocorre:** Persistência de eventos de webhook em `processMercadoPagoWebhookEvent`.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* opção inicial de responder `200` para evitar retries infinitos quando eventos de outro ambiente/aplicação ou notificações legadas chegam para pedidos desconhecidos; porém, sem distinguir um `order` inexistente de um `order` com `externalReference` válido não localizado (ou sem rollback do `event_key`), um atraso real é engolido silenciosamente.
- **Impacto:** **Alto** — em condição de corrida no momento da criação da ordem ou notificação `order.processed` antecipada sem `external_reference` resolvível, o pagamento é perdido no fluxo push (dependendo exclusivamente de o comprador ou admin abrir a página para disparar reconciliação pull).
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P1 (Alta)**

---

### `MP-DIAG-06` — Lacunas na máquina de estados, consistência de estoque e ausência de idempotência contra duplo submit no checkout
- **Identificação:** `MP-DIAG-06`
- **Classificação:** Novo no Ciclo 2 (origem histórica nos commits `6424780` e `819bcb1`) — **Confirmado**
- **Descrição:** Cinco fragilidades foram verificadas na transição de estados e controle de estoque em `lib/domain/orders.js`, `pages/api/checkout.js` e `pages/api/admin/orders.js`:
  1. **Downgrade de `refunded` / `charged_back`:** `applyPaymentStatusTransition` (`orders.js:428-435`) impede downgrade apenas de `approved`, `rejected` e `cancelled` quando chega status transitório (`pending`/`in_process`/`authorized`). Se o pedido já estiver `refunded` ou `charged_back` e chegar um evento atrasado de `pending` ou `approved`, o status é rebaixado indevidamente.
  2. **Aprovação tardia sobre pedido já cancelado (`stock_restored = true`):** se um boleto ou pedido já estiver `cancelled` (com estoque devolvido) e posteriormente chegar `paymentStatus = 'approved'` (ex.: pagamento efetuado no limite do vencimento ou cancelamento manual antecipado pelo admin), `applyPaymentStatusTransition` grava `payment_status = 'approved'` mantendo `order_status = 'cancelled'` e `stock_restored = true`, sem sinalizar anomalia financeira nem gerar alerta/auditoria para conciliação de estorno ou re-reserva.
  3. **Reabertura administrativa sem reserva de estoque:** em `updateAdminOrder` (`orders.js:371-407`), se o operador mudar um pedido de `cancelled` (`stock_restored = true`) de volta para `paid`/`preparing`/`shipped`, o estoque devolvido não é re-reservado nem a transição é bloqueada, criando risco de venda dupla do estoque físico.
  4. **Cache `products:*` desatualizado no cancelamento admin:** `PUT /api/admin/orders` (`pages/api/admin/orders.js:140-158`) devolve estoque ao cancelar um pedido em `updateAdminOrder`, mas não chama `invalidateCache('products:*')`, deixando a vitrine pública mostrando estoque desatualizado (ou `"Esgotado"`) até o TTL expirar.
  5. **Ausência de idempotência de tentativa do cliente no `POST /api/checkout`:** `X-Idempotency-Key` no MP usa `caminhar-order-${order.id}`, mas cada chamada HTTP `POST /api/checkout` (duplo clique, timeout de rede no cliente com retry) cria um novo `order.id` em `createInternalOrder`, reservando estoque duas vezes e gerando duas ordens no Mercado Pago.
- **Evidências:**
  - [`lib/domain/orders.js:428-453`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js#L428-L453) (`applyPaymentStatusTransition`).
  - [`lib/domain/orders.js:371-407`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js#L371-L407) (`updateAdminOrder`).
  - [`pages/api/admin/orders.js:140-158`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js#L140-L158) (sem `invalidateCache('products:*')`).
  - [`pages/api/checkout.js:179-270`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js#L179-L270) e [`pages/checkout/[id].js:603-621`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js#L603-L621) (sem chave de idempotência por tentativa de checkout).
- **Arquivos ou componentes envolvidos:** `lib/domain/orders.js`, `pages/api/checkout.js`, `pages/checkout/[id].js`, `pages/api/admin/orders.js`.
- **Etapa em que ocorre:** Criação do pedido, transição de status de pagamento/pedido e atualização operacional no `/admin`.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* tratamento incremental das regras de estado (ADR-0039 protegeu `approved`/`rejected`/`cancelled` contra `pending`, mas omitiu estados pós-aprovação e reabertura admin; idempotência foi aplicada apenas entre servidor → MP).
- **Impacto:** **Alto** — risco real de dupla cobrança ao cliente em instabilidade de rede no checkout, divergência silenciosa entre pagamento aprovado no MP e pedido cancelado no site, e vitrine mostrando produto esgotado após cancelamento admin.
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P1 (Alta)**

---

### `MP-DIAG-07` — Lacunas de mapeamento de status, validação de documento/quantidade/parcelas e diagnóstico de ambiente
- **Identificação:** `MP-DIAG-07`
- **Classificação:** Novo no Ciclo 2 (origem histórica em `819bcb1`/`6424780`) — **Confirmado**
- **Descrição:** Foram detectadas 4 inconsistências de validação e mapeamento:
  1. `mapMercadoPagoStatus` (`lib/payment/mercadopago.js:10-41`) trata `in_mediation` e `partially_refunded` apenas como `detail` sob `status === 'processed'`, mas na API legada `/v1/payments` ou em respostas específicas, `status: 'in_mediation'` retorna `'in_mediation'` (sem mapear para `'charged_back'`) e `status: 'partially_refunded'` retorna sem normalizar para `'refunded'`.
  2. `isValidCpfCnpjDigits` (`lib/payment/payment-status-messages.js:162-166`) verifica apenas comprimento (`11` ou `14` dígitos) e repetição (`111...`), aceitando CPFs/CNPJs com dígito verificador inválido (ex.: `12345678900`), que só são rejeitados tardiamente pela API do Mercado Pago com `HTTP 400`/`422` após criar e cancelar pedido no banco.
  3. Em `pages/api/checkout.js`, `quantity` (`L30-33`) usa `Math.max(1, parseInt(v, 10) || 1)` (coagindo `0`, negativos ou strings inválidas como `'abc'` silenciosamente para `1` em vez de recusar com `HTTP 400`) e `installments` (`L42`) não valida inteiro entre `1` e `12` (`credit_card`) / `1` (`debit_card`), além de o servidor não recalcular/rejeitar previamente pedidos abaixo do valor mínimo do Mercado Pago antes de gravar `orders` no banco.
  4. Em `scripts/check-env.js`, a equipe adicionou em 19/11 validações de consistência para as credenciais do Google (`GOOGLE_CLIENT_ID` × `NEXT_PUBLIC_GOOGLE_CLIENT_ID`), mas **não existe verificação equivalente para o Mercado Pago** (ex.: alertar se `NODE_ENV=production` está sem `MP_ACCESS_TOKEN`/`MP_WEBHOOK_SECRET`/`NEXT_PUBLIC_MP_PUBLIC_KEY`, ou se há mistura entre prefixo `TEST-` e `APP_USR-`, ou se `MP_ACCESS_TOKEN` está definido sem `NEXT_PUBLIC_MP_PUBLIC_KEY` deixando o cartão sem tokenização no frontend).
- **Evidências:**
  - [`lib/payment/mercadopago.js:10-41`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js#L10-L41).
  - [`lib/payment/payment-status-messages.js:162-166`](file:///home/gus/projetos/Caminhar/lib/payment/payment-status-messages.js#L162-L166).
  - [`pages/api/checkout.js:30-49,50-89`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js#L30-L89).
  - [`scripts/check-env.js:46-59`](file:///home/gus/projetos/Caminhar/scripts/check-env.js#L46-L59) vs ausência de checagem MP.
- **Arquivos ou componentes envolvidos:** `lib/payment/mercadopago.js`, `lib/payment/payment-status-messages.js`, `pages/api/checkout.js`, `scripts/check-env.js`.
- **Etapa em que ocorre:** Boot do servidor (`check-env`), validação pré-checkout e normalização de retorno da API.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* validação simplificada de CPF/CNPJ e `quantity` mantida desde a primeira entrega; `check-env.js` recebeu validação detalhada apenas no ciclo de melhoria do Google (`f161227`).
  - *Hipótese:* o uso de documentos de teste no Sandbox influenciou a omissão do dígito verificador (observando-se que CPFs válidos sinteticamente como `19119119100` passam no módulo 11 e já são os usados nos testes atuais).
- **Impacto:** **Médio** — compras com CPF/CNPJ digitado errado criam/cancelam registros `orders` desnecessariamente antes de falhar no gateway; deploy em produção com `MP_ACCESS_TOKEN` sem `NEXT_PUBLIC_MP_PUBLIC_KEY` quebraria pagamentos com cartão na validação Zod do servidor (`Tokenização obrigatória`).
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P2 (Média)**

---

### `MP-DIAG-08` — Rate limit ausente em `GET /api/admin/orders`, cache no webhook, falta de cooldown na reconciliação e orçamento de métricas
- **Identificação:** `MP-DIAG-08`
- **Classificação:** Novo no Ciclo 2 — **Confirmado**
- **Descrição:** Quatro pontos de resiliência e eficiência em operação contínua:
  1. `GET /api/admin/orders` (`pages/api/admin/orders.js:69-118`) aplica `checkRateLimit` apenas no `PUT` (L122), deixando `GET` sem rate limit nem limite de tamanho em `search` (`≤ 200` chars). Como o `GET` dispara até 5 chamadas paralelas ao Mercado Pago por requisição (por `reconcilePendingOrders`), atualizações rápidas ou filtro abusivo amplificam chamadas externas ao MP e carga `ILIKE` no PostgreSQL.
  2. `pages/api/webhooks/mercadopago.js:107` chama `await invalidateCache('products:*')` incondicionalmente, mesmo quando `result.duplicate === true`, quando `!result.order` ou quando o evento não alterou estoque (`stock_restored` não mudou).
  3. `lib/payment/reconcile-orders.js:20-93` não possui lock/cooldown em memória/cache por `mp_payment_id` e olha apenas `orders.slice(0, maxOrders)` da listagem recebida. Se houver 6+ pedidos pendentes na lista ou polling concorrente no checkout (`5s`) + `/admin`, os primeiros 5 geram chamadas repetidas a cada consulta e pedidos a partir da 6ª posição nunca são reconciliados pelo lote.
  4. `hooks/usePerformanceMetrics.js:315` inclui `/api/checkout` no orçamento estendido de 5s (`GATEWAY_PATH_PREFIXES`), mas não inclui `/api/customer/orders` nem `/api/admin/orders`, que executam chamadas síncronas à API do Mercado Pago durante reconciliação ativa.
- **Evidências:**
  - [`pages/api/admin/orders.js:69-128`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js#L69-L128).
  - [`pages/api/webhooks/mercadopago.js:107`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js#L107).
  - [`lib/payment/reconcile-orders.js:20-84`](file:///home/gus/projetos/Caminhar/lib/payment/reconcile-orders.js#L20-L84).
  - [`hooks/usePerformanceMetrics.js:313-316`](file:///home/gus/projetos/Caminhar/hooks/usePerformanceMetrics.js#L313-L316).
- **Arquivos ou componentes envolvidos:** `pages/api/admin/orders.js`, `pages/api/webhooks/mercadopago.js`, `lib/payment/reconcile-orders.js`, `hooks/usePerformanceMetrics.js`.
- **Etapa em que ocorre:** Consultas de pedidos (visitante/admin), processamento de webhook e reconciliação ativa.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* o endurecimento de `28b6b17` focou apenas `GET /api/customer/orders` e rotas públicas, sem revisar `GET /api/admin/orders`; e a reconciliação nasceu sem throttle/single-flight para manter implementação simples.
- **Impacto:** **Médio** — chamadas redundantes à API do Mercado Pago, invalidações desnecessárias do cache de produtos da vitrine e falsos warnings de `[Performance] Slow resource` durante polling/reconciliação em desenvolvimento.
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P2 (Média)**

---

### `MP-DIAG-09` — Lacunas de cobertura de testes (unitários, integração, E2E e carga)
- **Identificação:** `MP-DIAG-09`
- **Classificação:** Novo no Ciclo 2 — **Confirmado**
- **Descrição:** Embora 15 suítes (167 testes) passem hoje, `logs/coverage-output.log` (22/11/2026) e a revisão dos arquivos de teste revelam buracos importantes:
  1. **`components/Admin/AdminSales.js`:** **75,89% Lines | 61,64% Branches | 32,25% Functions**. Não há teste algum exercitando o modal `"Gerenciar Pedido"` (`L642-707`), o submit `PUT /api/admin/orders` (`L388-419`), os filtros de busca/status/pagamento (`L510-552`), a subaba `Produtos Internos` (`L712-746`), `ShippingTypeSelect` (`L19-39`), `getPaymentBadge`/`getOrderBadge` (`L232-254`) ou `handleExportOrdersCsv` (`L422-441`).
  2. **Branches descobertos em rotas e módulos críticos:**
     - `lib/payment/mercadopago.js`: **68,44% Branches** (linhas `27, 29, 35, 37, 64-68, 87-88, 106-107, 170, 268-276, 439-440` — falha de rede/timeout, `invalid_transaction_amount`, CNPJ, `collector_id`, erro `timingSafeEqual`).
     - `pages/api/checkout.js`: **72,97% Branches** (linhas `55-60, 153-157, 171-175, 190-194, 201-202, 211-212, 265, 271-276` — rate limit 429 no POST, cliente inexistente, `PRODUCT_NOT_FOUND`, CPF inválido no schema, erro 500).
     - `lib/auth/customer-auth.js`: **52,63% Branches** (linhas `32-33, 38-39, 75-77` — falha de `JWT_SECRET` fora de dev/test e expiração de token).
     - `pages/api/admin/orders.js`: `tests/integration/api/admin/orders.test.js:138` passa `paymentStatus: 'paid'` no mock (um status de *pedido*, não de *pagamento* — `approved` é o valor real do filtro), o que mascara inconsistências semânticas em fixtures.
  3. **Thresholds ausentes em `jest.config.js:45-76`:** não existem pisos de cobertura específicos para `lib/payment/`, `pages/api/webhooks/` nem `pages/api/customer/`, e `pages/checkout/[id].js` e `pages/minha-conta.js` nem entram em `collectCoverageFrom` (`L27-35`).
  4. **Cobertura E2E e Carga incompletas:** `cypress/e2e/checkout.cy.js` testa apenas PIX (sem cenários para cartão de crédito/tokenização, recusa `402` + botão `"Tentar outro meio de pagamento"` ou boleto); e `load-tests/` não possui nenhum cenário k6 exercitando `/api/checkout`, `/api/webhooks/mercadopago` ou `/api/customer/orders`.
- **Evidências:**
  - `logs/coverage-output.log` (22/11/2026) — métricas verificadas linha a linha via `grep`.
  - [`jest.config.js:27-76`](file:///home/gus/projetos/Caminhar/jest.config.js#L27-L76).
  - [`tests/integration/api/admin/orders.test.js:138`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/orders.test.js#L138).
  - [`cypress/e2e/checkout.cy.js:1-159`](file:///home/gus/projetos/Caminhar/cypress/e2e/checkout.cy.js#L1-L159) e listagem de `load-tests/` (vazia para checkout/MP).
- **Arquivos ou componentes envolvidos:** `tests/unit/components/Admin/AdminSales.test.js`, `tests/unit/lib/payment/mercadopago.test.js`, `tests/integration/api/checkout.test.js`, `tests/integration/api/admin/orders.test.js`, `jest.config.js`, `cypress/e2e/checkout.cy.js`, `load-tests/`.
- **Etapa em que ocorre:** Validação contínua (Jest, cobertura, Cypress e testes de carga/segurança k6).
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* priorização compreensível da camada de domínio (`orders.js` com 98,82%) e do fluxo PIX durante a entrega inicial, enquanto `AdminSales.test.js` nasceu em `c676098` apenas para testar CSS/botões e `Pedidos (0)`.
- **Impacto:** **Médio** — regressões de lógica na UI administrativa de pedidos (`AdminSales`), em tratamentos de erro/timeout do Mercado Pago e no fluxo E2E de cartão/boleto não seriam detectadas automaticamente no CI.
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P2 (Média)**

---

### `MP-DIAG-10` — Dívida técnica de padronização, UX do `/admin`, consultas em `stats.js` e leitura de múltiplos pagamentos
- **Identificação:** `MP-DIAG-10`
- **Classificação:** Novo no Ciclo 2 — **Confirmado**
- **Descrição:** Conjunto de melhorias de manutenibilidade e operação interna:
  1. **Duplicação de middleware:** `pages/api/admin/orders.js` (`L29-66`) e `pages/api/admin/internal-products.js` (`L62-99`) replicam manualmente `requireAuth` + `requireSalesPermission`, em vez de utilizar `createAdminHandler` (`lib/api/adminCrudHandler.js`), contrariando a diretriz de reutilização do `AGENTS.md` §6 (nota: ao migrar, observar o padrão do canário `bench-ground-truth.test.js`).
  2. **UX da tabela e filtros em `AdminSales.js`:**
     - A coluna `"Pagamento"` (`L602`) renderiza `order.payment_method` cru em inglês (`pix`, `credit_card`, `debit_card`, `ticket`), enquanto `pages/minha-conta.js:33-38` já traduz para pt-BR (`PIX`, `Cartão de crédito`, `Cartão de débito`, `Boleto bancário`).
     - O `<select>` de filtro (`L204-212`) omite `Autorizado` (`authorized`) e `Contestado` (`charged_back`), e o badge (`L237-241`) funde `rejected` e `cancelled` em `"Recusado/Canc."` (dificultando distinguir recusa de cartão de boleto expirado/cancelado).
     - O modal `"Gerenciar Pedido"` (`L643-665`) não exibe `payment_method`, `payment_status`, `status_detail` nem `mp_transaction_id` (`PAY...`); e o CSV exportado (`L423-434`) omite `mp_payment_id` (`ORD...`) e `created_at`.
  3. **33 queries paralelas em `pages/api/admin/stats.js`:** `L19-53` dispara 33 `SELECT COUNT(*)` separados (11 apenas sobre `orders`), quando 1 única query com `COUNT(*) FILTER (WHERE ...)` sobre `orders` e 1 sobre `products` reduziriam drasticamente conexões simultâneas do pool.
  4. **Leitura de apenas `transactions.payments[0]` em `mercadopago.js`:** `L151` e `L372` assumem sempre o primeiro elemento do array `transactions.payments`, ignorando eventuais cenários multi-tentativa onde uma nova tentativa bem-sucedida fique após a primeira falha na mesma Order.
- **Evidências:**
  - [`pages/api/admin/orders.js:29-66`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js#L29-L66) e [`pages/api/admin/internal-products.js:62-99`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js#L62-L99).
  - [`components/Admin/AdminSales.js:204-245,423-434,602,643-665`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js#L204-L665).
  - [`pages/api/admin/stats.js:19-53`](file:///home/gus/projetos/Caminhar/pages/api/admin/stats.js#L19-L53).
  - [`lib/payment/mercadopago.js:151,372`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js#L151).
- **Arquivos ou componentes envolvidos:** `pages/api/admin/orders.js`, `pages/api/admin/internal-products.js`, `components/Admin/AdminSales.js`, `pages/api/admin/stats.js`, `lib/payment/mercadopago.js`, `scripts/bench/` (caso `createAdminHandler` altere contagem esperada).
- **Etapa em que ocorre:** Operação administrativa de vendas, dashboard e parsing de Orders API.
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* `orders.js` e `internal-products.js` possuem regras ligeiramente diferentes de rate limit apenas em mutação (POST/PUT/DELETE) vs GET, levando à cópia de `requireAuth`/`requireSalesPermission`; `stats.js` seguiu o padrão aditivo anterior.
- **Impacto:** **Médio-Baixo** — sobrecarga desnecessária de conexões no pool durante carregamento do Dashboard e experiência operacional menos clara para o operador de vendas (rótulos em inglês e falta de `status_detail` no modal).
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P3 (Média-Baixa)**

---

### `MP-DIAG-11` — Lacunas no processo dos agentes (varreduras parciais, execução E2E e rastreabilidade)
- **Identificação:** `MP-DIAG-11`
- **Classificação:** Recorrente na janela (16/11 a 23/11) — **Confirmado**
- **Descrição:** A análise dos commits da semana revelou falhas processuais recorrentes relacionadas à condução das tarefas pelos agentes:
  1. **Correções aplicadas por lote parcial sem checar rotas/operações irmãs:** `28b6b17` deixou de auditar `webhooks/mercadopago.js` e `GET admin/orders.js`; `00758a7` isolou apenas `GET` de produtos sem proteger `PUT`/`DELETE`/`reorder`.
  2. **Commit de spec Cypress sem execução local prévia:** `dc77185` quebrou no CI `e2e.yml` exigindo hotfix imediato em `01a4a3f` (já endereçado documentalmente no `AGENTS.md` §7 item 1 em 23/11, ainda pendente de fechamento de ciclo operacional).
  3. **Imprecisão técnica no relatório do Ciclo 1 e falta de metadados nos logs:** descrição incorreta de "lock" em `reconcile-orders.js` (o lock fica em `syncOrderPaymentStatus`) e ausência de timestamp/SHA em `logs/tests-output.log` e `logs/coverage-output.log` (além da impossibilidade de distinguir OpenCode vs Antigravity pelos commits).
- **Evidências:**
  - `git show 28b6b17`, `git show 00758a7`, `git show dc77185`, `git show 01a4a3f`, `git show 60acbc2`, `git show dbcbbc0`, `git show 6b69224`.
  - Seção 1 linha 33 do Ciclo 1 neste arquivo vs [`lib/payment/reconcile-orders.js:20-93`](file:///home/gus/projetos/Caminhar/lib/payment/reconcile-orders.js#L20-L93).
  - [`docs/retorno_da_semana.md`](file:///home/gus/projetos/Caminhar/docs/retorno_da_semana.md) (`OCOR-2026-11-23-07`).
- **Arquivos ou componentes envolvidos:** `AGENTS.md`, `package.json` (`scripts:log`), fluxo operacional OpenCode/Antigravity, `docs/melhoria_mercadopago.md`.
- **Etapa em que ocorre:** Planejamento, revisão e fechamento pela Definição de Pronto (`AGENTS.md` §7).
- **Causa identificada vs. Hipótese:**
  - *Causa identificada:* execução focada no sintoma imediato reportado (ex.: `Pedidos (0)` ou lista `AdminProducts`) sem checklist de varredura horizontal por subsistema (todas as rotas de pagamento ou todas as operações CRUD da entidade).
- **Impacto:** **Baixo-Médio** — gera retrabalho entre commits consecutivos e dificulta auditoria pós-incidente.
- **Situação atual:** **Aberto**
- **Prioridade recomendada:** **P3 (Baixa-Média)**

---

## 7. Plano de Ação — Correções e Melhorias Recomendadas

### `AC-MP-01` — Rate limiting e janela anti-replay temporal (`ts`) no Webhook do Mercado Pago
- **Objetivo:** Proteger `POST /api/webhooks/mercadopago` contra flood, negação de serviço, amplificação de chamadas outbound ao Mercado Pago e replay indefinido de notificações antigas.
- **Problema que pretende resolver:** `MP-DIAG-01`.
- **Arquivos ou componentes envolvidos:** [`pages/api/webhooks/mercadopago.js`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js), [`lib/payment/mercadopago.js`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js), [`tests/unit/lib/payment/mercadopago.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/payment/mercadopago.test.js), [`tests/integration/api/webhooks/mercadopago.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/webhooks/mercadopago.test.js), [`scripts/maintenance/verify-mp-webhook.js`](file:///home/gus/projetos/Caminhar/scripts/maintenance/verify-mp-webhook.js).
- **Alterações propostas:**
  1. Em `pages/api/webhooks/mercadopago.js`, aplicar `checkRateLimit(getClientIP(req), 'api:webhooks:mercadopago', 120, 60000)` antes do processamento pesado, retornando `429` quando excedido (respeitando IPs/limites compatíveis com rajadas legítimas do MP).
  2. Em `verifyMercadoPagoWebhookSignature` (`lib/payment/mercadopago.js`), validar que `ts` é numérico inteiro e está dentro de uma janela máxima de tolerância configurável (ex.: `maxAgeSeconds = 300` — ±5 minutos em torno de `Date.now() / 1000`, com opção explícita `ignoreTimestamp: true` somente se necessário em testes unitários legados com `ts=1700000000` após atualizar as suítes).
  3. Usar chave idempotente determinística preferindo `body.id` apenas se combinado com validação de assinatura fresca, ou normalizar `eventId` para evitar spam de chaves sintéticas sem mudança de `data.id` + `action` + `paymentStatus`.
- **Justificativa técnica:** A assinatura HMAC prova origem no instante de emissão, mas sem validação do `ts` e sem rate limit um atacante com payload capturado ou bots fazendo brute force de `POST` sobrecarregam o endpoint e a cota na API do Mercado Pago.
- **Dependências:** Atualizar timestamps nos mocks de `tests/integration/api/webhooks/mercadopago.test.js` (`ts=1700000000` e `tests/unit/lib/payment/mercadopago.test.js`) para usar `Math.floor(Date.now() / 1000)` (e testar explicitamente rejeição de `ts` expirado). Conferir `TRUST_PROXY` no ambiente de produção para que o IP do MP não caia em bucket errado.
- **Impactos esperados:** Bloqueio de replay antigo (`401`) e flood (`429`) sem afetar entregas legítimas do Mercado Pago em tempo real.
- **Riscos:** Rejeição de retries legítimos muito atrasados do Mercado Pago (> 5 min) caso o MP reutilize o mesmo `ts` original no reenvio. *Mitigação:* verificar em homologação se o MP re-assina com novo `ts` em retries e adotar janela segura (ex.: 15–30 min em produção, ou validar `ts` apenas se vier no futuro/muito antigo + `data.id` + `paymentStatus` como idempotência). Além disso, **reconciliação ativa** (`AC-MP-08`) garante convergência mesmo se algum retry tardio for rejeitado.
- **Critérios de validação:** Testes unitários validando aceitação dentro da janela e rejeição de `ts` expirado/não-numérico; teste de integração retornando `429` ao exceder rate limit; `verify-mp-webhook.js --send` gerando `ts` atual e respondendo `200`.

---

### `AC-MP-02` — Isolamento estrito de `modality` em todas as mutações e listagens de produtos
- **Objetivo:** Impedir que operações da Gestão de Produtos (`external`) modifiquem/excluam/reordenem produtos da Gestão de Vendas (`internal`) e vice-versa, garantindo a fronteira de RBAC (`ARQUITETURA_SITE_PRIVADO.md` §9).
- **Problema que pretende resolver:** `MP-DIAG-02`.
- **Arquivos ou componentes envolvidos:** [`lib/domain/products.js`](file:///home/gus/projetos/Caminhar/lib/domain/products.js), [`pages/api/products.js`](file:///home/gus/projetos/Caminhar/pages/api/products.js), [`pages/api/admin/internal-products.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js), [`tests/integration/api/products.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/products.test.js), [`tests/integration/api/admin/internal-products.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/internal-products.test.js).
- **Alterações propostas:**
  1. Estender `updateProduct(id, data, { expectedModality })` e `deleteProduct(id, { expectedModality })` em `lib/domain/products.js` (e suporte em `updateRecords`/`deleteRecords` ou query parametrizada `WHERE id = $1 AND modality = $2`) para exigir correspondência exata de `modality` quando informado.
  2. Em `pages/api/products.js`: no `handleAdminGet`, assumir `modality = 'external'` por padrão (ou restringir ao permitido pela permissão); no `handlePut` (edição e `reorder`) e `handleDelete`, restringir estritamente a `modality = 'external'` e nunca permitir alterar `modality` para `'internal'`, retornando `404` se o ID pertencer à outra modalidade.
  3. Em `pages/api/admin/internal-products.js`: no `PUT` (edição e `reorder`) e `DELETE`, restringir estritamente a `modality = 'internal'` no `WHERE` antes de modificar o banco ou registrar auditoria.
- **Justificativa técnica:** Segurança fail-closed no servidor exige que a autorização por permissão (`Gestão de Produtos` vs `Gestão de Vendas`) seja aplicada sobre os registros reais da respectiva modalidade, e não apenas ocultada na UI.
- **Dependências:** Verificar `tests/integration/api/products.test.js` (garantir compatibilidade dos mocks de `lib/domain/products.js`) e `scripts/bench/` caso altere assinatura de handler vigiado por `bench-ground-truth.test.js`.
- **Impactos esperados:** Isolamento 100% garantido no servidor entre Modalidade A e Modalidade B em todas as operações CRUD e drag-and-drop.
- **Riscos:** Baixo; testes que mockam `updateProduct` ou `deleteProduct` podem receber um 3º argumento opcional `{ expectedModality }` e precisam manter asserções compatíveis.
- **Critérios de validação:** Novos testes em `products.test.js` e `internal-products.test.js` provando retorno `404` / recusa quando `PUT`/`DELETE`/`reorder` tentar tocar um produto da modalidade oposta; `tests/integration/domain/` verde.

---

### `AC-MP-03` — Higiene PCI-DSS no checkout de cartão (trava de fallback, remoção de `cardNumber` e limpeza de estado)
- **Objetivo:** Restringir a superfície de dados de cartão no cliente e eliminar aceitação de número de cartão bruto no servidor quando em produção/Mercado Pago ativo.
- **Problema que pretende resolver:** `MP-DIAG-03`.
- **Arquivos ou componentes envolvidos:** [`pages/checkout/[id].js`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js), [`pages/api/checkout.js`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js), [`tests/unit/pages/checkout.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/pages/checkout.test.js), [`tests/integration/api/checkout.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/checkout.test.js).
- **Alterações propostas:**
  1. Em `pages/checkout/[id].js` (`tokenizeCardWithMercadoPago`): restringir o fallback direto para `/v1/card_tokens` estritamente a `process.env.NODE_ENV !== 'production'` **e** `hostname === 'localhost' || hostname === '127.0.0.1'`.
  2. Em `pages/checkout/[id].js`: após `setCompletedOrder(data.order)` e ao trocar de meio de pagamento, limpar também `setCardNumber('')`, `setCardExpiry('')` e `setCardSecurityCode('')`.
  3. Em `pages/api/checkout.js`: rejeitar com `400` no `.superRefine` qualquer envio de `paymentDetails.cardNumber` quando `requiresTokenizedCard` for verdadeiro (`MP_ACCESS_TOKEN` presente ou `NODE_ENV === 'production'`), garantindo que apenas `token` e `lastFourDigits` trafeguem para o backend.
- **Justificativa técnica:** Reduz risco de exposição acidental de PAN (Primary Account Number) no navegador e no servidor, mantendo alinhamento rigoroso ao ADR-0039 e às práticas PCI-DSS SAQ A-EP / SAQ A.
- **Dependências:** Garantir que os testes unitários de `checkout.test.js` em `http://localhost` continuem atendendo à condição estrita `hostname === 'localhost'` e `NODE_ENV === 'test'`.
- **Impactos esperados:** Menor exposição de dados sensíveis de cartão em memória do navegador e recusa explícita caso um cliente tente enviar número bruto ao backend.
- **Riscos:** Em ambiente de staging HTTP sem domínio HTTPS e fora de `localhost` (ex.: IP de rede local), a tokenização do MP exigirá túnel HTTPS (`cloudflared`/`ngrok`) ou HTTPS real — que é o comportamento seguro desejado.
- **Critérios de validação:** Testes unitários em `checkout.test.js` validando que o fallback bloqueia fora de `localhost`/`production` e limpa os estados do cartão após submit; teste em `checkout.test.js` (API) confirmando HTTP `400` se `cardNumber` for enviado com `MP_ACCESS_TOKEN` configurado.

---

### `AC-MP-04` — Uso integral dos dados autoritativos de `fetchMercadoPagoPaymentDetails` no Webhook
- **Objetivo:** Garantir que `external_reference`, `status_detail`, `mp_order_status` e `mp_transaction_id` gravados em produção pelo webhook venham diretamente da API oficial do Mercado Pago, não do corpo não autenticado da notificação.
- **Problema que pretende resolver:** `MP-DIAG-04`.
- **Arquivos ou componentes envolvidos:** [`pages/api/webhooks/mercadopago.js`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js), [`tests/integration/api/webhooks/mercadopago.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/webhooks/mercadopago.test.js).
- **Alterações propostas:**
  1. Em `pages/api/webhooks/mercadopago.js`, quando consultar a API do Mercado Pago (`isProduction || (!bodyStatus && process.env.MP_ACCESS_TOKEN)`), chamar `fetchMercadoPagoPaymentDetails(String(dataId), { eventType: isOrderEvent ? 'order' : 'payment' })` em vez de `fetchMercadoPagoPaymentStatus`.
  2. Usar `apiDetails.paymentStatus`, `apiDetails.externalReference` (com fallback ao corpo apenas fora de produção quando não consultou API), `apiDetails.statusDetail`, `apiDetails.mpOrderStatus` e `apiDetails.transactionId` ao chamar `processMercadoPagoWebhookEvent`.
  3. Manter a retrocompatibilidade ou atualizar mocks em `tests/integration/api/webhooks/mercadopago.test.js` para `fetchMercadoPagoPaymentDetails`.
- **Justificativa técnica:** Cumpre plenamente o princípio do ADR-0038 e resolve lacuna caso webhooks reais do MP venham com payload resumido sem `external_reference` ou `transactions.payments`.
- **Dependências:** Atualizar o mock de `fetchMercadoPagoPaymentStatus` → `fetchMercadoPagoPaymentDetails` em `tests/integration/api/webhooks/mercadopago.test.js` (preferencialmente antes ou junto com `AC-MP-05`).
- **Impactos esperados:** Metadados 100% confiáveis e consistentes entre push (webhook) e pull (reconciliação ativa), sem incremento de chamadas de rede (a consulta `GET` já era feita).
- **Riscos:** Baixo; exige apenas ajustar os testes de integração existentes do webhook para o retorno em objeto de `fetchMercadoPagoPaymentDetails`.
- **Critérios de validação:** Todos os 15+ cenários em `tests/integration/api/webhooks/mercadopago.test.js` aprovados, provando que `externalReference` e `statusDetail` forjados no corpo são ignorados em produção em favor do retorno da API oficial.

---

### `AC-MP-05` — Preservação de evento de webhook em condição de corrida (`!current` em `processMercadoPagoWebhookEvent`)
- **Objetivo:** Evitar perda permanente de notificação quando um webhook válido chega antes de o pedido ter `mp_payment_id` gravado ou ser visível na transação.
- **Problema que pretende resolver:** `MP-DIAG-05`.
- **Arquivos ou componentes envolvidos:** [`lib/domain/orders.js`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js), [`pages/api/webhooks/mercadopago.js`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js), [`tests/unit/lib/domain/orders.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/domain/orders.test.js), [`tests/integration/api/webhooks/mercadopago.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/webhooks/mercadopago.test.js), [`tests/integration/domain/orders.db.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/domain/orders.db.test.js).
- **Alterações propostas:**
  1. Em `processMercadoPagoWebhookEvent` (`lib/domain/orders.js`): se o pedido ainda não for encontrado (`!current`) **e** houver indício de corrida legítima (`externalReference` numérico válido não localizado ou `mpPaymentId` de pedido em andamento), fazer rollback ou não persistir `event_key` em `payment_webhook_events` (ou retornar sinalização `{ orderFound: false, retryable: true }`), deixando o endpoint `pages/api/webhooks/mercadopago.js` responder `HTTP 503` (ou `409` retryable) para acionar a fila de retentativa nativa do Mercado Pago — enquanto eventos de simulador/IDs sem `externalReference` válidos podem ser tratados de forma controlada sem poluir `payment_webhook_events` como processados.
  2. Alternativamente/complementarmente em `pages/api/checkout.js`: antes de gravar apenas no final, garantir que `external_reference` (`order.id`) já foi commitado na transação de `createInternalOrder` (o que já ocorre, portanto o único caso de corrida com `externalReference` válido seria replicação ou atraso; sem `externalReference`, seria `mp_payment_id` ainda não salvo por `attachOrderPaymentInfo` enquanto `createMercadoPagoPayment` acabou de retornar no MP).
- **Justificativa técnica:** Com `AC-MP-04` fornecendo `externalReference` da API oficial, quase todas as corridas entre `POST /v1/orders` e `attachOrderPaymentInfo` já encontram o pedido pelo `id`; quando nem assim houver visibilidade momentânea, não queimar a chave `event_key` e retornar `503` preserva a entrega via retry oficial do MP.
- **Dependências:** `AC-MP-04` (para garantir `externalReference` confiável da API) e atualização do teste unitário `"deve retornar duplicate false e order null se pedido com mpPaymentId não for encontrado"` em `orders.test.js` caso o contrato retorne flag explícita.
- **Impactos esperados:** Eliminação do risco de evento perdido em picos de concorrência no checkout.
- **Riscos:** Se um ambiente de Sandbox antigo enviar notificações de pedidos excluídos de outro banco local com o mesmo segredo, o MP tentará reenviar algumas vezes antes de desistir (comportamento padrão e limitado pelo MP). *Mitigação:* limitar `retryable` aos casos em que o pedido tem `externalReference` numérico plausível ou janela recente, ou logar alerta específico.
- **Critérios de validação:** Testes unitários, de integração e em PostgreSQL real (`orders.db.test.js`) provando que falha em localizar pedido não grava `event_key` permanente e reprocessamento subsequente atualiza o pedido para `paid`.

---

### `AC-MP-06` — Blindagem da máquina de estados, reabertura administrativa, cache e idempotência do checkout
- **Objetivo:** Garantir consistência integral entre status financeiro (MP), status logístico do pedido, estoque físico e cache da vitrine em cenários extremos e de duplo clique.
- **Problema que pretende resolver:** `MP-DIAG-06`.
- **Arquivos ou componentes envolvidos:** [`lib/domain/orders.js`](file:///home/gus/projetos/Caminhar/lib/domain/orders.js), [`pages/api/admin/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js), [`pages/api/checkout.js`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js), [`pages/checkout/[id].js`](file:///home/gus/projetos/Caminhar/pages/checkout/[id].js), [`lib/infra/logger.js`](file:///home/gus/projetos/Caminhar/lib/infra/logger.js), [`tests/unit/lib/domain/orders.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/domain/orders.test.js), [`tests/integration/api/admin/orders.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/orders.test.js), [`tests/integration/api/checkout.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/checkout.test.js).
- **Alterações propostas:**
  1. Em `applyPaymentStatusTransition` (`lib/domain/orders.js`): incluir `'refunded'` e `'charged_back'` no conjunto de estados protegidos contra downgrade por notificações atrasadas (`pending`, `in_process`, `authorized`, `approved`).
  2. Em `applyPaymentStatusTransition`: se chegar `nextPaymentStatus === 'approved'` para um pedido que já está `order_status === 'cancelled'` e `stock_restored === true`, tentar re-reservar o estoque dentro da mesma transação se houver saldo disponível (transicionando para `paid`, `stock_restored = false` e invalidando `products:*`); se não houver estoque suficiente, registrar alerta crítico (`logger.error` + campo `payment_payload.needs_manual_refund = true`) sem deixar status ambíguo silencioso.
  3. Em `updateAdminOrder` (`lib/domain/orders.js`): bloquear transição de saída de `order_status === 'cancelled'` (`stock_restored === true`) para qualquer outro status logístico quando não houver re-reserva atômica de estoque (lançando erro `ORDER_CANCELLED_CANNOT_REOPEN` tratado como `HTTP 409`), e em `pages/api/admin/orders.js`, chamar `await invalidateCache('products:*')` sempre que `updateAdminOrder` cancelar um pedido e restaurar estoque.
  4. Em `pages/checkout/[id].js` + `pages/api/checkout.js`: gerar um UUID de tentativa por submissão no checkout (mantido em `useRef` enquanto os dados do formulário daquela tentativa não mudarem ou via header `X-Idempotency-Key` / cache curto Redis `checkout:idempotency:<customerId>:<key>`) para impedir duplicação acidental de pedidos em cliques duplos ou retries de rede.
- **Justificativa técnica:** Fecha as quatro brechas conhecidas na máquina de estados e protege o comprador contra dupla reserva/cobrança acidental sem alterar o schema do banco de dados.
- **Dependências:** Testes unitários de `orders.test.js` e `orders.db.test.js` cobrindo os novos ramos de transição e erro `409` no `PUT /api/admin/orders`.
- **Impactos esperados:** Estoque 100% consistente com a vitrine pública, zero reabertura inconsistente no admin e zero compras duplicadas por duplo clique.
- **Riscos:** No mecanismo de idempotência de checkout, caso o cliente altere meio de pagamento ou quantidade após uma tentativa, uma nova chave deve ser gerada (mitigado gerando nova chave ao reiniciar/alterar produto, quantidade ou meio de pagamento).
- **Critérios de validação:** Novos casos em `orders.test.js`, `orders.db.test.js`, `admin/orders.test.js` e `checkout.test.js` validando proteção de `refunded`/`charged_back`, invalidação de `products:*` no cancelamento admin, recusa `409` ao reabrir pedido cancelado e bloqueio/reuso na mesma chave de idempotência.

---

### `AC-MP-07` — Refinamento de validação de entrada, mapeamento completo de status e diagnóstico MP no `check-env.js`
- **Objetivo:** Eliminar criações/cancelamentos evitáveis por CPF/CNPJ inválido, validar estritamente `quantity`/`installments`, cobrir `in_mediation`/`partially_refunded` e alertar divergências de configuração MP no boot.
- **Problema que pretende resolver:** `MP-DIAG-07`.
- **Arquivos ou componentes envolvidos:** [`lib/payment/mercadopago.js`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js), [`lib/payment/payment-status-messages.js`](file:///home/gus/projetos/Caminhar/lib/payment/payment-status-messages.js), [`pages/api/checkout.js`](file:///home/gus/projetos/Caminhar/pages/api/checkout.js), [`scripts/check-env.js`](file:///home/gus/projetos/Caminhar/scripts/check-env.js), suítes de teste correspondentes.
- **Alterações propostas:**
  1. Em `mapMercadoPagoStatus` (`lib/payment/mercadopago.js`): adicionar `case 'in_mediation': return 'charged_back';` e `case 'partially_refunded': return 'refunded';`.
  2. Em `isValidCpfCnpjDigits` (`lib/payment/payment-status-messages.js`): implementar validação oficial dos dois dígitos verificadores (módulo 11) para CPF (11 dígitos) e CNPJ (14 dígitos), mantendo compatibilidade com todos os CPFs/CNPJs válidos sinteticamente usados nos testes (`19119119100`, `12345678909`, etc. — validar previamente todas as fixtures em `tests/` e `cypress/`).
  3. Em `pages/api/checkout.js`: validar `quantity` como inteiro positivo (`1..99`) rejeitando `0`/negativos/não-numéricos com `HTTP 400`, e `installments` como inteiro `1..12` (rejeitando/forçando `1` em `debit_card`).
  4. Em `scripts/check-env.js`: emitir avisos não-fatais (e falha somente se critério explícito de produção for ativado) quando `MP_ACCESS_TOKEN` estiver definido sem `NEXT_PUBLIC_MP_PUBLIC_KEY`, quando `NODE_ENV === 'production'` estiver sem `MP_ACCESS_TOKEN` ou `MP_WEBHOOK_SECRET`, ou quando houver divergência entre prefixos (`TEST-` vs `APP_USR-`, exceto explicando que Orders API de Sandbox também usa `APP_USR-`).
- **Justificativa técnica:** Reduz falhas tardias no gateway, previne entradas malformadas no checkout e replica no Mercado Pago o bom padrão de diagnóstico preventivo adotado para o Google OAuth.
- **Dependências:** Antes de ativar módulo 11 em `isValidCpfCnpjDigits`, rodar grep em todos os testes (`tests/` e `cypress/`) para confirmar que nenhum fixture usa CPF sintético inválido no dígito verificador.
- **Impactos esperados:** Erros de digitação no documento pegos instantaneamente no navegador e servidor; deploy mal configurado detectado no `npm run check-env`.
- **Riscos:** Caso alguma fixture de teste ou conta de comprador Sandbox utilize CPF fictício sem dígito verificador válido (ex.: `11122233344`), passará a ser rejeitada até atualizar a fixture.
- **Critérios de validação:** Testes unitários cobrindo CPFs/CNPJs válidos e com DV errado, `in_mediation`/`partially_refunded`, `quantity` inválida (`400`) e saída de `check-env.js`.

---

### `AC-MP-08` — Rate limit em `GET /api/admin/orders`, invalidação seletiva no webhook, cooldown na reconciliação e métrica de performance
- **Objetivo:** Evitar exaustão de cota na API do Mercado Pago, invalidações desnecessárias de cache e falsos alertas de lentidão.
- **Problema que pretende resolver:** `MP-DIAG-08`.
- **Arquivos ou componentes envolvidos:** [`pages/api/admin/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js), [`pages/api/webhooks/mercadopago.js`](file:///home/gus/projetos/Caminhar/pages/api/webhooks/mercadopago.js), [`lib/payment/reconcile-orders.js`](file:///home/gus/projetos/Caminhar/lib/payment/reconcile-orders.js), [`hooks/usePerformanceMetrics.js`](file:///home/gus/projetos/Caminhar/hooks/usePerformanceMetrics.js), testes correspondentes.
- **Alterações propostas:**
  1. Em `pages/api/admin/orders.js`: aplicar `checkRateLimit(ip, 'api:admin:orders:get', 60, 60000)` no `GET` e limitar `search` a `≤ 200` caracteres (`400` se excedido, alinhado a `posts.js`).
  2. Em `pages/api/webhooks/mercadopago.js`: executar `invalidateCache('products:*')` somente quando `!result.duplicate && result.order` **e** o pedido tiver sido cancelado/restaurado (`result.order.stock_restored === true`).
  3. Em `lib/payment/reconcile-orders.js`: adicionar cache/cooldown curto in-process (ex.: 15s por `mp_payment_id` ou deduplicação *in-flight* por ID, ignorável via opção `{ force: true }` quando acionado pelo botão `"Sincronizar MP"` ou `"Verificar pagamento agora"`), evitando rajadas idênticas entre polling e admin.
  4. Em `hooks/usePerformanceMetrics.js`: incluir `/api/customer/orders` e `/api/admin/orders` em `GATEWAY_PATH_PREFIXES` (orçamento de 5s).
- **Justificativa técnica:** Preserva latência baixa, reduz pressão no Redis e evita throttling externo do Mercado Pago.
- **Dependências:** Nenhuma alteração de schema; manter testes de `reconcile-orders.test.js` limpos entre execuções (limpando ou injetando mapa de cooldown quando necessário).
- **Impactos esperados:** Redução drástica de invalidações ociosas de cache e consultas duplicadas ao MP.
- **Riscos:** Cooldown de reconciliação mal calibrado poderia atrasar um clique manual se aplicado sem flag `force` — mitigado mantendo `force: true` para ações manuais (`sync=1` e clique em `"Verificar pagamento agora"`).
- **Critérios de validação:** Testes unitários e de integração validando `429`/`400` no `GET /api/admin/orders`, não-invalidação de cache em webhook duplicado/sem estoque restaurado, deduplicação de reconciliação e orçamento em `usePerformanceMetrics.test.js`.

---

### `AC-MP-09` — Expansão de cobertura de testes (AdminSales, branches MP, thresholds Jest, Cypress e k6)
- **Objetivo:** Elevar a confiança automatizada de ponta a ponta cobrindo UI administrativa, ramos de falha/rede, contratos de E2E e carga/segurança básica.
- **Problema que pretende resolver:** `MP-DIAG-09`.
- **Arquivos ou componentes envolvidos:** [`tests/unit/components/Admin/AdminSales.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/components/Admin/AdminSales.test.js), [`tests/unit/lib/payment/mercadopago.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/payment/mercadopago.test.js), [`tests/integration/api/checkout.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/checkout.test.js), [`tests/integration/api/admin/orders.test.js`](file:///home/gus/projetos/Caminhar/tests/integration/api/admin/orders.test.js), [`tests/unit/lib/auth/customer-auth.test.js`](file:///home/gus/projetos/Caminhar/tests/unit/lib/auth/customer-auth.test.js) (ou arquivo equivalente), [`jest.config.js`](file:///home/gus/projetos/Caminhar/jest.config.js), [`cypress/e2e/checkout.cy.js`](file:///home/gus/projetos/Caminhar/cypress/e2e/checkout.cy.js), `load-tests/`.
- **Alterações propostas:**
  1. Expandir `AdminSales.test.js` para cobrir abertura e envio do modal `"Gerenciar Pedido"` (`PUT /api/admin/orders` + tratamento de erro), filtros de busca/status/meio de pagamento, troca para `Produtos Internos` (formulário de estoque e frete), badges de status e exportação CSV — elevando cobertura de funções de `32,25%` para `> 85%`.
  2. Completar branches descobertos em `mercadopago.test.js` (timeout/erro de rede `502`, `invalid_transaction_amount`, CNPJ, `collector_id`, `timingSafeEqual`), `checkout.test.js` (`429` no POST, `PRODUCT_NOT_FOUND`, `401` cliente ausente, `500`), `customer-auth.js` e corrigir fixture `paymentStatus: 'approved'` em `orders.test.js:138`.
  3. Adicionar thresholds por diretório em `jest.config.js` para `lib/payment/` e `pages/api/webhooks/` (e avaliar inclusão de `hooks/` / `utils/adminSession.js` conforme `docs/retorno_da_semana.md`).
  4. Adicionar cenários em `cypress/e2e/checkout.cy.js` para cartão de crédito com mock de `window.MercadoPago`, recusa + retry (`"Tentar outro meio de pagamento"`), boleto com link `/sandbox/` e criação de um cenário leve de segurança/rate limit k6 para `/api/checkout` e `/api/webhooks/mercadopago`.
- **Justificativa técnica:** Elimina pontos cegos críticos hoje encobertos pela média global de cobertura de `95,48%`.
- **Dependências:** Ideal executar após `AC-MP-01`..`AC-MP-08` para testar o comportamento final estabilizado (e lembrar da regra do `AGENTS.md` §7 item 1: alteração em `jest.config.js` exige `npm test`, e alteração em `cypress/e2e/checkout.cy.js` exige rodar `npx cypress run --spec cypress/e2e/checkout.cy.js`).
- **Impactos esperados:** Cobertura efetiva superior a 85% em funções/branches nos módulos de vendas e pagamentos e prevenção real de regressões na UI do `/admin`.
- **Riscos:** Mudar `jest.config.js` sem calibrar os novos thresholds pode quebrar o CI se algum arquivo recém-incluído estiver abaixo do piso — validar antes com `npm run test:coverage`.
- **Critérios de validação:** `npm run test:coverage` verde com todos os thresholds atingidos (incluindo os novos); `AdminSales.js` > 85% funções; `npx cypress run --spec cypress/e2e/checkout.cy.js` aprovado; `npm run knip` e `npm run lint` limpos.

---

### `AC-MP-10` — Padronização de código/UX em Vendas (`createAdminHandler`, pt-BR no `AdminSales`, `stats.js` consolidado e multi-payment MP)
- **Objetivo:** Reduzir duplicação em handlers administrativos, melhorar clareza operacional no `/admin`, otimizar queries do dashboard e tornar o parser de Orders resiliente a múltiplos itens em `transactions.payments`.
- **Problema que pretende resolver:** `MP-DIAG-10`.
- **Arquivos ou componentes envolvidos:** [`pages/api/admin/orders.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/orders.js), [`pages/api/admin/internal-products.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/internal-products.js), [`components/Admin/AdminSales.js`](file:///home/gus/projetos/Caminhar/components/Admin/AdminSales.js), [`pages/api/admin/stats.js`](file:///home/gus/projetos/Caminhar/pages/api/admin/stats.js), [`lib/payment/mercadopago.js`](file:///home/gus/projetos/Caminhar/lib/payment/mercadopago.js), [`docs/ARQUITETURA_SITE_PRIVADO.md`](file:///home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md), [`scripts/bench/`](file:///home/gus/projetos/Caminhar/scripts/bench/orchestrator/gabarito.md).
- **Alterações propostas:**
  1. Migrar `pages/api/admin/orders.js` e `pages/api/admin/internal-products.js` para `createAdminHandler` (ou wrapper padronizado em `lib/api/adminCrudHandler.js`), eliminando duplicação de `requireAuth`/`requireSalesPermission` (recalibrando `scripts/bench/` se necessário para manter `bench-ground-truth.test.js` verde).
  2. Em `AdminSales.js`: traduzir `order.payment_method` para pt-BR na coluna `"Pagamento"`, incluir `Autorizado` e `Contestado` em `PAYMENT_STATUS_OPTIONS` (ou documentar motivo se omitido), separar badges de `Recusado` e `Cancelado`, exibir forma/status do pagamento, `status_detail` e `mp_transaction_id` no modal `"Gerenciar Pedido"` e incluir `mp_payment_id` + `created_at` no CSV exportado. (Atualizar `docs/ARQUITETURA_SITE_PRIVADO.md` §4.8 na mesma rodada se filtros visíveis mudarem, por `AGENTS.md` §0.2 regra 5).
  3. Em `pages/api/admin/stats.js`: consolidar as 11 queries de `orders` em 1 query agregada com `FILTER (WHERE ...)` e as 6 queries de `products` em 1 query agregada.
  4. Em `lib/payment/mercadopago.js`: selecionar o pagamento mais relevante em `transactions.payments` (ex.: priorizar `processed`/`processing`/`action_required` antes do primeiro falho caso existam múltiplas tentativas na mesma Order).
- **Justificativa técnica:** Reduz dívida técnica e consumo do pool PostgreSQL, alinha a UX do painel ao vocabulário já existente em `/minha-conta` e evita ambiguidade operacional no atendimento ao cliente.
- **Dependências:** `AC-MP-09` (para garantir proteção de testes sobre `AdminSales.js`) e conferência obrigatória do canário `bench-ground-truth.test.js` ao alterar rotas de `pages/api/admin/`.
- **Impactos esperados:** Código administrativo mais enxuto, painel mais informativo em pt-BR e menos round-trips simultâneos ao PostgreSQL no Dashboard.
- **Riscos:** Mudanças no texto de filtros/badges em `AdminSales.js` precisam manter sincronia com `docs/ARQUITETURA_SITE_PRIVADO.md` §4.8 e `AdminSales.test.js`; `createAdminHandler` precisa manter o contrato exato de mensagens `401`/`403` esperado pelas suítes de integração.
- **Critérios de validação:** `tests/unit/scripts/bench-ground-truth.test.js` verde, `stats.test.js` e `AdminSales.test.js` atualizados e aprovados, `ARQUITETURA_SITE_PRIVADO.md` §4.8 sincronizado caso haja mudança visível.

---

### `AC-MP-11` — Ajustes de processo dos agentes e rastreabilidade de execução
- **Objetivo:** Evitar correções parciais em subsistemas críticos e melhorar a rastreabilidade de logs locais em futuras auditorias semanais.
- **Problema que pretende resolver:** `MP-DIAG-11`.
- **Arquivos ou componentes envolvidos:** [`AGENTS.md`](file:///home/gus/projetos/Caminhar/AGENTS.md), [`package.json`](file:///home/gus/projetos/Caminhar/package.json), [`docs/melhoria_mercadopago.md`](file:///home/gus/projetos/Caminhar/docs/melhoria_mercadopago.md).
- **Alterações propostas:**
  1. Em `AGENTS.md` (§0.3 passo 5 ou §6): explicitar que alterações de segurança em rotas de um subsistema (ex.: Mercado Pago/Vendas ou Produtos A × B) exigem varredura horizontal de todas as rotas irmãs da mesma área (incluindo webhooks, GETs administrativos com efeitos colaterais e mutações `PUT`/`DELETE`/`reorder`).
  2. Em `package.json`: nos scripts `test:log`, `test:coverage:log` e `lint:log`, gravar cabeçalho inicial com `date -Iseconds` e `git rev-parse --short HEAD` (em convergência com `OCOR-2026-11-23-07` de `docs/retorno_da_semana.md`) — lembrando a regra do `AGENTS.md` §7 item 1 de rodar `npm test` após alterar `package.json`.
  3. Neste documento (`docs/melhoria_mercadopago.md`): manter corrigida a referência sobre onde ocorre o lock transacional (`syncOrderPaymentStatus` em `lib/domain/orders.js`, e não diretamente em `reconcile-orders.js`).
- **Justificativa técnica:** Previne reincidência de descobertas assimétricas (como o endurecimento de `28b6b17` que protegeu o visitante mas não o webhook) e elimina ambiguidade temporal em auditorias futuras.
- **Dependências:** Nenhuma dependência técnica de código de negócio; alinhado às sugestões de `docs/retorno_da_semana.md`.
- **Impactos esperados:** Menos retrabalho entre commits de acabamento e evidências de teste com data/SHA explícitos.
- **Riscos:** Mínimos (respeitar sempre o limite de concisão do `AGENTS.md` — ver `docs/melhoria_agente.md` §22).
- **Critérios de validação:** `npm run lint`, `npm run knip`, `npm run lint:workflows`, `npm test` (se `package.json` mudar) e `bench-ground-truth.test.js` aprovados.

---

## 8. Priorização (Alinhada às 7 Faixas do §8.5)

1. **Segurança e riscos críticos:**
   - `AC-MP-01` (`MP-DIAG-01` — P0: rate limit + proteção temporal anti-replay `ts` em `POST /api/webhooks/mercadopago`)
   - `AC-MP-02` (`MP-DIAG-02` — P1: isolamento server-side de `modality` em `PUT`/`DELETE`/`reorder` de produtos externos/internos)
   - `AC-MP-03` (`MP-DIAG-03` — P1: trava de fallback PCI em `checkout/[id].js`, limpeza de estado de cartão e bloqueio de `cardNumber` em produção)
2. **Falhas que comprometem pagamentos e transações:**
   - `AC-MP-05` (`MP-DIAG-05` — P1: não descartar eventos de webhook em condição de corrida `!current`)
   - `AC-MP-06` (`MP-DIAG-06` — P1: proteção de `refunded`/`charged_back`, aprovação sobre pedido cancelado, trava de reabertura admin + invalidação de cache e idempotência contra duplo submit no checkout)
3. **Problemas de comunicação e processamento:**
   - `AC-MP-07` (`MP-DIAG-07` — P2: módulo 11 CPF/CNPJ, validação estrita de `quantity`/`installments`, `in_mediation`/`partially_refunded` e diagnóstico MP em `check-env.js`)
4. **Webhooks e atualização dos estados:**
   - `AC-MP-04` (`MP-DIAG-04` — P1: usar `fetchMercadoPagoPaymentDetails` autoritativo no webhook em produção)
   - `AC-MP-08` (`MP-DIAG-08` — P2: rate limit/busca em `GET /api/admin/orders`, invalidação seletiva no webhook, cooldown em `reconcile-orders.js` e orçamento de performance)
5. **Testes e validações:**
   - `AC-MP-09` (`MP-DIAG-09` — P2: cobertura de `AdminSales.js`, branches de `mercadopago.js`/`checkout.js`/`customer-auth.js`, thresholds no Jest, E2E cartão/boleto e k6)
6. **Melhorias de arquitetura e organização:**
   - `AC-MP-10` (`MP-DIAG-10` — P3: `createAdminHandler`, UX pt-BR e detalhamento em `AdminSales.js`, consolidação de queries em `stats.js`, multi-payment em `mercadopago.js`)
7. **Melhorias nas instruções e procedimentos dos agentes:**
   - `AC-MP-11` (`MP-DIAG-11` — P3: varredura horizontal de rotas irmãs no `AGENTS.md` e timestamp/SHA em scripts de log)

---

## 9. Sequência Lógica de Execução Futura

```
Fase 1 — Segurança Imediata e Blindagem de Webhook (Dependência base)
├── [Paralelo A] AC-MP-04 (fetchMercadoPagoPaymentDetails autoritativo no webhook)
│       └──► AC-MP-05 (tratamento de race condition !current sem queimar event_key)
│               └──► AC-MP-01 (rate limit + janela ts no webhook + atualização dos testes)
└── [Paralelo B] AC-MP-02 (isolamento modality em internal-products.js / products.js)
└── [Paralelo C] AC-MP-03 (trava PCI no fallback HTTP /v1/card_tokens + limpeza de estado)

Fase 2 — Integridade Transacional e Máquina de Estados
└── AC-MP-06 (refunded/charged_back, aprovação tardia em cancelado, trava reabertura admin + cache, idempotência duplo submit)

Fase 3 — Validação de Entradas, Resiliência de Polling e Ambiente
├── AC-MP-07 (CPF/CNPJ módulo 11, quantity/installments, in_mediation/partially_refunded, check-env.js MP)
└── AC-MP-08 (rate limit GET admin/orders, cache seletivo no webhook, cooldown na reconciliação, usePerformanceMetrics)

Fase 4 — Cobertura Automatizada (executar após estabilizar contratos das Fases 1–3)
└── AC-MP-09 (AdminSales.test.js > 85% funcs, branches MP/checkout, thresholds jest.config.js, Cypress cartão/boleto, k6)

Fase 5 — Refatoração Estrutural, UX Operacional e Processo
├── AC-MP-10 (createAdminHandler, UX pt-BR/modal/CSV em AdminSales, stats.js consolidado, payments[] + docs/bench)
└── AC-MP-11 (ajuste pontual AGENTS.md + scripts de log com timestamp/SHA no package.json)
```

---

## 10. Critérios de Validação para Futuras Implementações

Qualquer rodada futura que implemente ações deste plano só deverá ser considerada concluída após cumprir integralmente:

1. **Testes Unitários e de Integração (Jest):**
   - `npm test` — 100% aprovado (zero falhas).
   - `npm run test:coverage` — 100% aprovado respeitando todos os `coverageThreshold` globais e por diretório (incluindo `lib/payment/`, `pages/api/webhooks/` e elevação de `AdminSales.js`).
   - Execução focada das suítes MP/Vendas (`mercadopago.test.js`, `reconcile-orders.test.js`, `payment-status-messages.test.js`, `orders.test.js`, `checkout.test.js`, `webhooks/mercadopago.test.js`, `customer/orders.test.js`, `admin/orders.test.js`, `admin/internal-products.test.js`, `products.test.js`, `verify-mp-webhook.test.js`) sem warnings espúrios nem vazamento de `MP_WEBHOOK_SECRET`.
2. **Banco Real (PostgreSQL):**
   - `npm run test:db:container` (ou workflow `test-db-coverage.yml` no CI) com `orders.db.test.js` e `customers.db.test.js` 100% aprovados; `npm run validate-schema` e `tests/unit/scripts/schema-sources.test.js` verdes.
3. **E2E e Design System:**
   - `npx cypress run --spec cypress/e2e/checkout.cy.js` aprovado (inclusive após adição dos novos cenários de cartão/recusa/boleto).
   - `npx jest tests/unit/tests-hygiene/css-tokens.test.js` aprovado (zero tokens ausentes ou `style={{`).
4. **Gates Estáticos, Segurança e Canário:**
   - `npm run lint`, `npm run knip`, `npm run lint:workflows`, `npm run lint:chars`, `npm run security:check-sql`, `npm run security:check-credentials` e `npx jest tests/unit/scripts/bench-ground-truth.test.js` com **0 erros**.
5. **Homologação Controlada (Sandbox / Pré-Produção):**
   - Validação de `node scripts/maintenance/verify-mp-webhook.js --send` com `ts` atual (`200`) e com `ts` expirado (`401`).
   - Checklist de transição para produção antes de ativar credenciais reais: `MP_ACCESS_TOKEN` e `NEXT_PUBLIC_MP_PUBLIC_KEY` de produção da mesma aplicação *Orders*, `MP_WEBHOOK_SECRET` de produção configurado no painel do MP apontando para `https://<dominio>/api/webhooks/mercadopago` com tópico **`Order (Mercado Pago)`**, `TRUST_PROXY` ajustado ao proxy real, e execução de 1 compra real controlada de valor mínimo validando push + pull antes de abrir ao público.

---

## 11. Pendências e Limitações (Auditoria Ciclo 2 — 23/11/2026)

1. **Problemas ainda não resolvidos:** todos os 11 diagnósticos do Ciclo 2 (`MP-DIAG-01` a `MP-DIAG-11`) permanecem abertos e documentados aguardando autorização para implementação.
2. **Limitações de ambiente e acesso nesta auditoria:**
   - **MCP `ai-memory` negado por permissão:** chamadas a `memory_briefing`, `memory_query` e `memory_read_page` foram bloqueadas pela política de permissão da sessão. Conforme `AGENTS.md` §3, não houve tentativa de contorno por shell; a análise baseou-se no resumo injetado no `SessionStart` + código/Git/ADRs/relatórios versionados. **Aviso herdado do `SessionStart`:** o projeto possui **20 warnings** registrados em `_lint/report.md` da wiki que precisam ser revisados/limpos em uma sessão com MCP liberado.
   - **GitHub Actions remoto inacessível:** sem conectividade de rede no sandbox, o status remoto das execuções da semana posteriores a 17/11 (`test-db-coverage.yml` após `b37c9f1`, `e2e.yml` após `a681cc5`/`ee4ed2e` e `test-coverage.yml`) permanece **não confirmado**.
   - **Testes com PostgreSQL real (`*.db.test.js`) e Cypress ao vivo:** as 8 suítes `.db.test.js` (`96` testes, incluindo `orders.db.test.js` e `customers.db.test.js`) foram puladas localmente por ausência de Docker no ambiente, e `cypress/e2e/checkout.cy.js` não foi executado no navegador nesta rodada somente leitura.
   - **Autoria individual por agente no Git e histórico de sessões:** autor único `caminhar` nos 40 commits da janela e indisponibilidade de sessões locais do OpenCode/Antigravity impedem confirmar qual agente executou cada commit.
   - **`.env` e banco de dados local não inspecionados diretamente:** conforme regra de segurança (`AGENTS.md` §6), `.env` não foi lido; portanto, o estado atual das variáveis `MP_*` configuradas localmente e os registros históricos do PostgreSQL local (Pedidos #20–#31) constam como evidência documentada em 16–18/11, **não reconfirmada ao vivo em 23/11**.
   - **Logs locais sem timestamp/SHA internos:** `logs/tests-output.log` e `logs/coverage-output.log` têm `mtime` de `22/11/2026 17:16–17:18` e incluem suítes criadas na semana, mas não gravam data nem SHA em seu conteúdo.
3. **Dependências externas:**
   - Habilitação comercial de **débito direto em bandeira** (`debit_card` / `debelo` / `debvisa` / `debmaster`) junto ao Mercado Pago segue pendente de decisão comercial/habilitação da conta recebedora.
   - Homologação final em ambiente **público de produção com HTTPS** (`live_mode: true`) ainda pendente para momento de go-live.
4. **Pontos que exigem investigação/decisão adicional de produto:**
   - **Estorno integrado no `/admin`:** hoje cancelar um pedido já `paid` em `AdminSales` devolve estoque interno e muda `order_status` para `'cancelled'`, mas **não** aciona cancelamento/estorno financeiro na API do Mercado Pago (`POST /v1/orders/{id}/refund`) — exige definição de regra de negócio se o estorno será manual no painel MP ou integrado.
   - **Expiração automática de pedidos `awaiting_payment` abandonados:** pedidos PIX ou boleto antigos cujo webhook `order.canceled` eventualmente nunca chegue ou falhe mantêm o estoque reservado indefinidamente até reconciliação manual/acesso à página. Avaliar política de expiração/varredura periódica quando a loja entrar em operação contínua.

---

## 12. Registro de Execução e Fechamento do Plano de Ação (26/11/2026)

1. **Confronto prévio (`HEAD = 1d1d9adc`):** entre 23/11 e 24/11 (`ff57a203`, `0ab2716e`, `1d1d9adc`), parte de `MP-DIAG-09` (elevação de cobertura em `AdminSales.js`, `mercadopago.js`, `checkout.js` e `customer-auth.js` + thresholds iniciais em `jest.config.js`) e `MP-DIAG-11` (`run-with-log.js` com data/SHA nos logs) já havia sido implementada; os diagnósticos `MP-DIAG-01` a `MP-DIAG-08`, `MP-DIAG-10` e os itens restantes de `09`/`11` permaneciam ativos no disco.
2. **Ações executadas em 26/11/2026 ([ADR-0044](adr/0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md)):**
   - `AC-MP-01`, `AC-MP-04`, `AC-MP-05`: rate limit + janela `ts` `±900s` + `fetchMercadoPagoPaymentDetails` autoritativo no webhook + localização prévia de pedido antes de `event_key` com retorno `HTTP 503` em corrida e invalidação seletiva de `products:*`.
   - `AC-MP-02`: `{ expectedModality }` em `lib/domain/products.js` + isolamento estrito `'external'`/`'internal'` em `GET`, `POST`, `PUT`, `DELETE` e `reorder` de `/api/products` e `/api/admin/internal-products`.
   - `AC-MP-03`: trava de fallback `/v1/card_tokens` para `NODE_ENV !== 'production'` em `localhost`/`127.0.0.1`, limpeza automática dos campos do cartão e rejeição `400` de `cardNumber` bruto em `pages/api/checkout.js`.
   - `AC-MP-06`: idempotência via `X-Idempotency-Key` + `getOrSetCache`, proteção de `refunded`/`charged_back`, recuperação/alerta de aprovação tardia após cancelamento, trava `ORDER_CANCELLED_CANNOT_REOPEN` (`409`) e cache `products:*` no cancelamento admin.
   - `AC-MP-07`: módulo 11 em `isValidCpfCnpjDigits`, `in_mediation`/`partially_refunded`, validação estrita de `quantity`/`installments`/`MIN_PAYMENT_METHOD_AMOUNTS` e `validateMercadoPagoEnv` em `scripts/check-env.js`.
   - `AC-MP-08`: rate limit (`60 req/min`) e `search ≤ 200` em `GET /api/admin/orders`, cooldown `15s` + single-flight em `lib/payment/reconcile-orders.js` (com bypass `force=1`/`sync=1`), e `/api/customer/orders` + `/api/admin/orders` no orçamento 5s de `usePerformanceMetrics.js`.
   - `AC-MP-09` & `AC-MP-10` & `AC-MP-11`: migração de `admin/orders.js` e `admin/internal-products.js` para `createAdminHandler`, UX pt-BR/filtros/badges/modal/CSV em `AdminSales.js`, queries `COUNT(*) FILTER` em `stats.js`, `selectPrimaryOrderPayment` em `mercadopago.js` (inclusive no ramo dev do webhook), threshold de cobertura `pages/api/webhooks/` em `jest.config.js`, expansão de cobertura em `payment-status-messages.test.js` e `internal-products.test.js`, expansão e validação ao vivo de `cypress/e2e/checkout.cy.js` (`6/6 passing` em `8s`), criação do cenário k6 `load-tests/security/mercadopago-security-test.js` (com atualização do orquestrador/guardas para `31` scripts e cleanup Redis em `clear-test-auth-locks.js`), recalibração de `scripts/bench/orchestrator/{gabarito,rubrica}.md`, atualização de `AGENTS.md`, `ARQUITETURA_*`, `CHANGELOG.md` e criação do `ADR-0044`.
   - **Homologação prática pós-`ADR-0044` (26/11/2026):** **Pedido #32** (PIX `R$ 0,01`, `ORDTST01M8BHGF860ZS8JJFE55PTZGM2` / `PAY01M8BHGF98AFXW5JK627WNMKYX`) confirmado ponta a ponta no PostgreSQL local (`approved`/`paid`, `stock = 49949` com `stock_restored = false`, `ticket_url` `/sandbox/payments/`), reconciliação ativa e entrega ao vivo de webhook assinado HMAC-SHA256 v2 via `verify-mp-webhook.js --send` (`"duplicate": false` → `"duplicate": true`).
3. **Decisões de produto implementadas em 26/11/2026 ([ADR-0045](adr/0045-mercadopago-refund-expiration-debit-flag-and-go-live.md)):**
   - Habilitação comercial opcional de **débito direto** via `MP_ENABLE_DEBIT_CARD` / `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` (com default habilitado; recusa `HTTP 400` no servidor e ocultação no checkout quando desativada, mantendo paridade checada em `scripts/check-env.js`).
   - **Estorno explícito no `/admin` (`POST /v1/orders/{id}/refund`):** implementado como **opt-in** por checkbox no modal de `AdminSales` (`refundMercadoPagoOrder` + `PUT /api/admin/orders` com `refund_payment: true`), auditado com `ESTORNAR E CANCELAR PEDIDO`; cancelar pedido `approved` sem marcar o estorno mantém sinalização explícita `needs_manual_refund: true`. Validado ao vivo no Sandbox + PostgreSQL com o **Pedido #33** em `26/11/2026` (`22:30:27 BRT` / `2026-11-27T01:30:27.174Z`, `ORDTST01M8CV1T69YYPPKA7808CHG2JN`, `refund_mode: "live"`, devolução de `+50` un. em `products.id = 19` → `49949` e evento `order.refunded` v2 liquidado).
   - **Expiração automática de pedidos `awaiting_payment` abandonados:** implementada em `expireAbandonedOrders()` (`lib/domain/orders.js`) com TTL configurável (`24h` PIX/cartão, `120h` boleto ou `date_of_expiration`), reconciliação prévia anti-falso-cancelamento contra o Mercado Pago, script cron `npm run orders:expire` (`scripts/maintenance/expire-abandoned-orders.js`, validado ao vivo via `npm run orders:expire -- --dry-run` contra o PostgreSQL local em `26/11/2026`) e botão `"Expirar vencidos"` no `/admin`.
   - **Preflight de virada HTTPS (`live_mode: true`):** implementado em `npm run mp:preflight` (`scripts/maintenance/check-mp-production-readiness.js`) validando chaves, URL HTTPS definitiva, `TRUST_PROXY`, Redis e autoteste HMAC-SHA256 v2 sem expor valores sensíveis.
4. **Validações remotas concluídas em 27/11/2026 (`commit 4751bd49`):**
   - **`Test Coverage Gate (banco real)` — Run `#181` (`45925677606`, `2026-11-27T01:59:29Z`):** `success`, validando no PostgreSQL real via Docker as novas asserções de estorno e expiração em `tests/integration/domain/orders.db.test.js`.
   - **`Lint & Test Coverage Gate` — Run `#196` (`45925677605`) e `E2E Isolated (Cypress)` — Run `#190` (`45925677575`):** `success`.
   - **`Load Tests (k6)` — Run `#55` (`46011348563`, `2026-11-27T13:55:50Z`):** `success`, executado já sobre `4751bd49` incluindo a suíte completa de `31` scripts com `load-tests/security/mercadopago-security-test.js`.
5. **Sincronização documental e fechamento dos gates estáticos (28/11/2026):**
   - Atualizados e sincronizados os **12 documentos** da rodada (`docs/melhoria_mercadopago.md`, `CHANGELOG.md`, `docs/PROJECT_{scripts,load-tests,cypress,hooks,raiz,lib,pages,components,tests}.md` e `README.md`) cobrindo `ADR-0044`, `ADR-0045`, homologação dos Pedidos `#32`/`#33`, CI 100% verde em `4751bd49` e filtro de falhas ativas `partitionFailedRuns` em `diag:actions` (`98b4c186`).
   - Todos os gates estáticos validados em `28/11/2026`: `npm run lint` / `npm run lint:log` (`0` erros/warnings), `npm run lint:workflows` (`actionlint 1.7.12` em `node_modules/.cache/actionlint/actionlint-1.7.12` — `0` erros), `npm run lint:chars` (`0` erros em `808` arquivos) e `npm run knip` (`0` issues).
6. **Pendências operacionais exclusivas do go-live em produção HTTPS (`live_mode: true`):**
   - No ambiente final HTTPS (`live_mode: true`): rodar `npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict`, cadastrar URL definitiva e segredo oficial no painel do Mercado Pago para tópico `Orders`, decidir comercialmente por `MP_ENABLE_DEBIT_CARD`, agendar cron de `npm run orders:expire` e concluir 1 compra controlada PIX e 1 cartão em produção verificando webhook `200`, estoque, `/minha-conta` e `/admin`.

---
---

# Registro Histórico Preservado — Ciclo 1 (09/11/2026 a 16/11/2026 + Homologação Sandbox 16/11–18/11/2026)

> Seção histórica preservada integralmente para rastreabilidade dos ADRs `0038`–`0041` e das evidências canônicas de homologação do Sandbox referenciadas em `docs/ARQUITETURA_SITE_PUBLICO.md` §7 item 25.

## H1. Resumo Histórico do Ciclo 1

- **Data da execução inicial:** `16/11/2026, 10:00 (America/Sao_Paulo / BRT)` (atualizado com homologações práticas de 16/11 a 18/11/2026).
- **Período analisado:** `09/11/2026, 10:00` até `16/11/2026, 10:00` (+ validação Sandbox 16/11–18/11/2026).
- **Marcos concluídos no Ciclo 1:**
  1. Migração da API legada `/v1/payments` para **Orders API (`/v1/orders`)** (13/11/2026, commit `819bcb1`, `ADR-0040`).
  2. Tokenização client-side com SDK JS v2 e alinhamento de schema `orders`/`customers`/`payment_webhook_events` (13/11/2026, commit `819bcb1`, `ADR-0039`).
  3. Blindagem de webhook em produção para nunca assumir `'approved'` por fallback ou corpo da requisição (13/11/2026, commit `819bcb1`, `ADR-0038`).
  4. Reconciliação ativa pull (`lib/payment/reconcile-orders.js`) e normalização de URL de boleto `/staging/payments/` → `/sandbox/payments/` (14/11/2026, commit `f46ebf4`, `ADR-0041`).

## H2. Ocorrências Históricas Resolvidas no Ciclo 1

| ID | Problema | Data / Commit | Solução Aplicada |
|---|---|---|---|
| `OC-01-MP-ORDERS-API-MIGRATION` | Credenciais `APP_USR-` da aplicação "Checkout Transparente com Orders" incompatíveis com `/v1/payments` legado; rejeição de `notification_url` e `federal_unit`. | 13/11/2026 (`819bcb1`, `ADR-0040`) | Migração para `POST /v1/orders`, `payer.address.state`, omissão de `installments` em `prepaid_card` e tratamento de HTTP `402`. |
| `OC-02-MP-LOCAL-WEBHOOK-UNREACHABLE` | Pedidos PIX pagos no Sandbox permaneciam pendentes em `localhost` por falta de webhook público. | 14/11/2026 (`f46ebf4`, `ADR-0041`) | Criação de `lib/payment/reconcile-orders.js`, polling 5s em `/checkout/[id]`, `"Verificar pagamento agora"` e `"Sincronizar MP"`. |
| `OC-03-MP-SANDBOX-BOLETO-STAGING-URL` | Boletos no Sandbox retornavam `ticket_url` em `/staging/payments/...` dando HTTP 503. | 14/11/2026 (`f46ebf4`) | Função `normalizeMercadoPagoTicketUrl` convertendo `/staging/payments/` para `/sandbox/payments/` (preservando `/payments/` de produção). |
| `OC-04-MP-WEBHOOK-UNVERIFIED-STATUS` | Webhook confiava no `status` do corpo ou aplicava `'approved'` como fallback. | 13/11/2026 (`819bcb1`, `ADR-0038`) | Em `NODE_ENV=production`, consulta obrigatória à API do MP e retorno `502`/`503` em falha para retry. |

## H3. Ações do Ciclo 1 Concluídas e Validadas

- **Ação 01 (Validação Prática no Sandbox com Valor >= R$ 0,50 / R$ 4,00):** **Concluída e Validada (16/11–18/11/2026)** — homologados Pedidos `#22` a `#31` conforme tabela canônica abaixo.
- **Ação 02 (Implementação de Teste E2E de Checkout no Cypress):** **Concluída e Validada (16/11/2026)** — `cypress/e2e/checkout.cy.js` criado em `dc77185` e corrigido no intercept `/api/customer/orders` em `01a4a3f` (`4 passing`, CI Run `#141`).
- **Ação 03 (Roteiro e Scripts de Homologação de Webhook com Túnel Seguro):** **Concluída e Validada (16/11–17/11/2026)** — commits `dbcbbc0` e `6b69224`: scripts `scripts/maintenance/verify-mp-webhook.js`, `scripts/maintenance/start-webhook-tunnel.sh` e `tests/unit/scripts/verify-mp-webhook.test.js` (`6/6` testes). Validado ao vivo via túnel `cloudflared` (`https://provided-lights-explains-hopes.trycloudflare.com/api/webhooks/mercadopago`) e disparo oficial do Simulador de Notificações do painel do Mercado Pago (`application_id: "516565028360615"`). CI no GitHub Actions (commit `dbcbbc0`): Runs `#147` (`Lint & Test Coverage Gate`), `#141` (`E2E Isolated`) e `#132` (`Test Coverage Gate banco real`) aprovados.

## H4. Registro Canônico de Homologação no Sandbox e PostgreSQL (Pedidos #20–#33)

| Pedido | Data | Cenário / Meio de Pagamento | Valor | IDs Mercado Pago (`Order` / `Payment`) | Status MP (`status` / `status_detail`) | Estado em `orders` e Estoque (`products.id = 19`) | Evento Webhook (`payment_webhook_events`) |
|---|---|---|---|---|---|---|---|
| **#20** | 14/11/2026 | PIX aprovado + reconciliação ativa (`ADR-0041`) | — | Sandbox `ORD...` | `processed` / `accredited` | `payment_status = 'approved'`, `order_status = 'paid'` (reconciliado via pull) | — |
| **#21** | 14/11/2026 | Boleto emitido/aprovado + normalização `/sandbox/payments/` | — | Sandbox `ORD...` | `processed` / `accredited` | `ticket_url` normalizado e boleto visualizado no Sandbox | — |
| **#22** | 16–17/11/2026 | Cartão de crédito Mastercard `1x` — aprovação + webhook real `cloudflared` | R$ 0,50 | `ORDTST01M7JZQWF8JS91B32MM9DRDETA` / `PAY01M7JZQWFXWQE3K0CHK70QYX77` | `processed` / `accredited` | `payment_status = 'approved'`, `order_status = 'paid'` | `id = 14` (túnel assinado + idempotência `duplicate: true`) e `id = 16` (`event_key = 'order_order.processed_22_approved'`, `processed_at = '2026-11-17T20:30:07.782Z'`) |
| **#23** | 18/11/2026 | Cartão de crédito Mastercard `1x` — recusa pelo emissor | R$ 0,50 | `ORDTST01M7R579Z0GF1MHJKT03XKPZ34` / `PAY01M7R579ZQ3WDBPEZAG598G8NG` | `failed` / `rejected_by_issuer` | `rejected` / `cancelled`, `stock_restored = true` (estoque em `50000` sem dupla devolução) | `id = 17` (`event_key = 'order_order.failed_ORDTST01M7R579Z0GF1MHJKT03XKPZ34_rejected'`, `"duplicate": true` no reenvio) |
| **#24** | 18/11/2026 | Cartão de crédito Mastercard `1x` (titular `'CONT'`) — pagamento em análise | R$ 0,50 | `ORDTST01M7R6G0W4V9YNQ1H7W14WQCK9` / `PAY01M7R6G0WJYBZ4X09TPG46H22K` | `processing` / `in_process` | `in_process` / `awaiting_payment`, `stock_restored = false` (reserva ativa de 50 un.: `50000 → 49950`; `"Verificar pagamento agora"` validado) | — |
| **#25** | 18/11/2026 | Cartão de crédito Mastercard `1x` (titular `'CALL'`) — recusa exigindo autorização prévia | R$ 0,50 | `ORDTST01M7R9AR6JZVFTCBDAMR0DXGJN` / `PAY01M7R9AR6XK8K99E87QDA5NR80` | `failed` / `required_call_for_authorize` | `rejected` / `cancelled`, `stock_restored = true` (estoque mantido em `49950`) | `id = 19` (`event_key = 'order_order.failed_ORDTST01M7R9AR6JZVFTCBDAMR0DXGJN_rejected'`, `"duplicate": true` no reenvio) |
| **#26** | 18/11/2026 | Cartão de crédito Mastercard `1x` (titular `'FUND'`) — saldo/limite insuficiente | R$ 0,50 | `ORDTST01M7RAQ8PJ9G95FN31ZNFZTNKQ` / `PAY01M7RAQ8Q0ASE34P1MWG0MC9H0` | `failed` / `insufficient_amount` | `rejected` / `cancelled`, `stock_restored = true` (estoque mantido em `49950`) | `id = 21` (`event_key = 'order_order.failed_ORDTST01M7RAQ8PJ9G95FN31ZNFZTNKQ_rejected'`, `"duplicate": true` no reenvio) |
| **#27** | 18/11/2026 | Cartão de crédito Mastercard `1x` — dados do cartão ou CVV incorretos (1/3) | R$ 0,50 | `ORDTST01M7RBKHAGY0Y1VACQYZDYY57C` / `PAY01M7RBKHAZX74V9HX348P5G592` | `failed` / `bad_filled_card_data` | `rejected` / `cancelled`, `stock_restored = true` (estoque mantido em `49950`) | `id = 23` (`event_key = 'order_order.failed_ORDTST01M7RBKHAGY0Y1VACQYZDYY57C_rejected'`, `"duplicate": true` no reenvio) |
| **#28** | 18/11/2026 | Cartão de crédito Mastercard `1x` — dados do cartão ou CVV incorretos (2/3) | R$ 0,50 | `ORDTST01M7RC6GE85QJ1GT1DCTBF4FNP` / `PAY01M7RC6GEMCA17D5SSVANVV0B9` | `failed` / `bad_filled_card_data` | `rejected` / `cancelled`, `stock_restored = true` (estoque mantido em `49950`) | `id = 25` (`event_key = 'order_order.failed_ORDTST01M7RC6GE85QJ1GT1DCTBF4FNP_rejected'`, `"duplicate": true` no reenvio) |
| **#29** | 18/11/2026 | Cartão de crédito Mastercard `1x` — dados do cartão ou CVV incorretos (3/3) | R$ 0,50 | `ORDTST01M7RCZGFHSPFX3R3EVR6B7VCZ` / `PAY01M7RCZGFYXVXNXZXMYYW4EC05` | `failed` / `bad_filled_card_data` | `rejected` / `cancelled`, `stock_restored = true` (estoque mantido em `49950`) | `id = 27` (`event_key = 'order_order.failed_ORDTST01M7RCZGFHSPFX3R3EVR6B7VCZ_rejected'`, `"duplicate": true` no reenvio) |
| **#30** | 18/11/2026 | Cartão pré-pago Elo (`prepaid_card`) — aprovação imediata | R$ 0,50 | `ORDTST01M7RDE2JF3WNSSTCW3QNZPCDP` / `PAY01M7RDE2JZMNAZ02J6550WK0JP` | `processed` / `accredited` | `payment_method = 'debit_card'`, `approved` / `paid`, `stock_restored = false` (baixa definitiva 50 un.: `49950 → 49900`) | `id = 29` (`event_key = 'order_order.processed_ORDTST01M7RDE2JF3WNSSTCW3QNZPCDP_approved'`, `"duplicate": true` no reenvio) |
| **#31** | 18/11/2026 | Boleto bancário (`bolbradesco` / `ticket`) — expiração/cancelamento | R$ 4,00 | `ORDTST01M7RE283RCXAHMK564DRXW0XW` / `PAY01M7RE2843NDANF5RFG5QFGP9J` | `canceled` / `expired` | `payment_method = 'ticket'`, `cancelled` / `cancelled`, `stock_restored = true` (devolução única 400 un.: `49500 → 49900`) | `id = 31` (`event_key = 'order_order.canceled_ORDTST01M7RE283RCXAHMK564DRXW0XW_cancelled'`, `"duplicate": true` no reenvio) |
| **#32** | 26/11/2026 | PIX (`bank_transfer`) — revalidação pós-ADR-0044 (reconciliação ativa + webhook HMAC v2) | R$ 0,01 | `ORDTST01M8BHGF860ZS8JJFE55PTZGM2` / `PAY01M8BHGF98AFXW5JK627WNMKYX` | `processed` / `accredited` | `payment_method = 'pix'`, `approved` / `paid`, `stock_restored = false` (baixa definitiva 1 un. em `products.id = 19` → `49949`; `ticket_url` normalizado `/sandbox/payments/`) | Reconciliado em 26/11 `06:03:26-03` + webhook assinado `ts=1795693658`/`1795693665` validado ao vivo via `verify-mp-webhook.js --send` (`"duplicate": false` → `"duplicate": true`) |
| **#33** | 26/11/2026 | Cartão Elo pré-pago (`elo` / `prepaid_card`) sob opção `Cartão de débito` + estorno integrado via `/admin` (Orders API v1) | R$ 0,50 (50 un.) | `ORDTST01M8CV1T69YYPPKA7808CHG2JN` / `PAY01M8CV1T6RFV6PBHXPAGZ695HJ` | `processed` / `accredited` → `refunded` / `refunded` (`version: 2`, `refunded_amount = "0.50"`) | `payment_method = 'debit_card'`, `payment_status = 'refunded'`, `order_status = 'cancelled'`, `stock_restored = true` (devolução exata `+50` un. em `products.id = 19` → `49949`), `refund_mode = 'live'`, `refunded_by = 'admin'`, `refunded_at = '2026-11-27T01:30:27.174Z'`, `needs_manual_refund = false` (`formatGatewayPaymentDetail` → `Pré-pago — Elo`; painel web Sandbox do MP exibiu fallback visual *"Não identificado"* para `elo`/`prepaid_card`) | Webhook `order.processed` (`2026-11-26T21:09:15.257872001Z`) + webhook `order.refunded` (`2026-11-27T01:31:03.384270419Z`, `live_mode: false`) |
