# ADRs — decisões de arquitetura

Esta pasta registra o **porquê** das decisões técnicas: o `docs/PROJECT_*.md`
descreve o estado atual, o `CHANGELOG.md` descreve o que mudou, e o ADR guarda a
decisão versionada junto do código. O ai-memory guarda recall de sessão — é
apoio, não a fonte oficial; a decisão não é duplicada como página de memória.

## Índice

| Arquivo | Título | Status | Registrado em |
|---|---|---|---|
| [template.md](template.md) | Template a copiar | — | — |
| [0001](0001-record-architecture-decisions.md) | Registrar decisões de arquitetura em `docs/adr/` | Aceito | 2026-10-14 |
| [0002](0002-nextjs-pages-router.md) | Next.js 16 com Pages Router, sem App Router | Aceito | 2026-10-14 |
| [0003](0003-postgres-without-orm.md) | PostgreSQL com `pg` Pool nativo e SQL parametrizado, sem ORM | Aceito | 2026-10-14 |
| [0004](0004-two-level-cache-with-memory-fallback.md) | Cache em dois níveis (memória + Redis) com fallback em memória e single-flight | Aceito | 2026-10-14 |
| [0005](0005-jwt-http-only-rbac.md) | Autenticação com JWT, cookies httpOnly e RBAC | Aceito | 2026-10-14 |
| [0006](0006-jest-testcontainers-and-manual-pg-mock.md) | Estratégia de testes: Jest com Testcontainers e mock manual do `pg` | Aceito | 2026-10-14 |
| [0007](0007-e2e-without-pull-request-trigger.md) | E2E em push para `main` e `workflow_dispatch`, sem gatilho em `pull_request` | Aceito | 2026-10-14 |
| [0008](0008-modelos-free-por-agente-sem-repeticao.md) | Um modelo FREE distinto por agente, medido, sem repetição | Aceito | 2026-10-15 |
| [0009](0009-dead-code-removal-lib-api.md) | Remover o código morto de `lib/api/` e extrair os schemas de query | Aceito | 2026-10-15 |
| [0010](0010-admin-como-cargo-e-validacao-de-nome.md) | `ADMIN` é um cargo comum; autorização por cargo e permissão, com validação de nome | Aceito | 2026-10-16 |
| [0011](0011-erro-de-banco-503-e-refresh-token-fora-do-body.md) | Erro de banco no painel responde 503 e não vaza mensagem; refresh token fora do body | Aceito | 2026-10-16 |
| [0012](0012-gate-da-suite-k6-por-metrica-propria.md) | Na suíte k6, reprovação vem de métrica própria com threshold; `checks` agregado é diagnóstico | Aceito | 2026-10-17 |
| [0013](0013-agent-process-rules-vs-area-architecture-docs.md) | Regras de processo do agente no `AGENTS.md`; regras de proteção de cada área no seu documento de arquitetura | Aceito | 2026-10-21 |
| [0014](0014-padrao-significa-mais-recentes-e-curadoria-como-posicionados.md) | "Padrão" significa "Mais recentes" e a curadoria manual vira a opção "Posicionados" | Aceito | 2026-10-21 |
| [0015](0015-link-externo-assistir-no-youtube-no-cartao-de-video.md) | Link externo "Assistir no YouTube" no cartão de vídeo | Aceito | 2026-10-21 |
| [0016](0016-seletor-de-ordenacao-de-produtos-no-servidor.md) | Seletor de ordenação de Produtos com ordenação no servidor | Aceito | 2026-10-21 |
| [0017](0017-checagem-de-permissao-modulo-compartilhado-e-protecao-por-rota.md) | A checagem de permissão é um módulo compartilhado, e a proteção por rota passa a ser conferida no servidor | Aceito | 2026-10-21 |
| [0018](0018-rewrite-wip-history-before-publishing.md) | Reescrever o histórico de um WIP antes de publicar, nunca depois do merge | Aceito | 2026-10-22 |
| [0019](0019-pr-only-comment-steps-stay-in-coverage-report.md) | Os steps de comentário de PR ficam guardados dentro do job `coverage-report` | Aceito | 2026-10-22 |
| [0020](0020-supressao-de-console-error-local-por-teste.md) | Supressão de `console.error` é local ao teste que a provoca, nunca global no setup | Aceito | 2026-10-22 |
| [0021](0021-cobertura-do-handler-de-erro-fatal-do-pool-postgresql-em-lib-infra-db.js.md) | Cobertura do handler de erro fatal do pool PostgreSQL em `lib/infra/db.js` | Aceito | 2026-10-23 |
| [0022](0022-enable-frontend-checklist-remote-mcp.md) | Ligar o MCP remoto Front-End-Checklist, restrito a orchestrator e oracle | Aceito | 2026-10-23 |
| [0023](0023-spotify-embed-limitado-a-tracks-com-fallback.md) | Embed do Spotify limitado a tracks, com fallback gracioso no card | Aceito | 2026-10-27 |
| [0024](0024-crud-categorias-posts-chips-display-only.md) | CRUD completo de categorias de posts com chips display-only na frente pública | Aceito | 2026-10-27 |
| [0025](0025-reset-completo-banco-migrations-idempotentes-nomenclatura-publicacao.md) | Reset completo do banco via migrations idempotentes e nomenclatura de publicação documentada | Aceito | 2026-10-27 |
| [0026](0026-scanners-estaticos-no-gate-de-push-e-allowlist.md) | Scanners estáticos no gate de push e allowlist documentada por arquivo | Aceito | 2026-10-28 |
| [0027](0027-preco-produto-numeric-e-fluxo-cadastro.md) | Preço de produto como NUMERIC(10,2) e fluxo de cadastro de produtos definido | Aceito | 2026-10-29 |
| [0028](0028-importacao-mercado-livre-preview-e-preco-positivo.md) | Importação do Mercado Livre por preview de link, preço obrigatório maior que zero e correções da vitrine | Aceito | 2026-10-29 |
| [0029](0029-unificacao-published-default-false.md) | Unificação da nomenclatura de publicação (`published` em todas as tabelas) e default `false` — nada nasce publicado | Aceito | 2026-10-29 |
| [0030](0030-null-tolerant-admin-edit-schemas.md) | Schemas de edição do painel toleram `null` vindo do banco | Aceito | 2026-10-30 |
| [0031](0031-password-policy-12-complexity-shared-module.md) | Política de senha única (12 caracteres + complexidade) no painel | Aceito | 2026-10-30 |
| [0032](0032-site-name-unification-and-seo-cleanup.md) | Nome do site unificado no blog (settings do painel) e remoção do SEO morto | Aceito | 2026-10-30 |
| [0033](0033-videos-posicionados-indice-e-ordenacao-alfabetica.md) | Vídeos ganham "Posicionados", índice para recent/oldest e A-Z independente da colação | Aceito | 2026-11-01 |
| [0034](0034-standardize-admin-gestao-de-dicas-and-public-dicas-do-dia.md) | Padronização da nomenclatura "Gestão de Dicas" no ADMIN e "Dicas do Dia" no Site Público | Aceito | 2026-11-02 |
| [0035](0035-full-ai-memory-activation-with-optional-llm.md) | Ativação completa do ai-memory no projeto, com LLM opcional por chave de ambiente | Aceito | 2026-11-06 |
| [0036](0036-shared-visual-standard-and-admin-collapsible-sidebar.md) | Padrão visual compartilhado (público e privado) e barra lateral esquerda recolhível exclusiva no `/admin` | Aceito | 2026-11-07 |
| [0037](0037-internal-sales-mercadopago-and-customer-accounts.md) | Duas modalidades em Produtos Religiosos, Gestão de Vendas com Mercado Pago e Conta do Visitante isolada | Aceito | 2026-11-08 |
| [0038](0038-mercadopago-webhook-status-confirmado-na-api.md) | Webhook do Mercado Pago só aprova pedido com status confirmado na API | Aceito | 2026-11-12 |
| [0039](0039-mercadopago-checkout-tokenizacao-e-alinhamento-de-schema.md) | Alinhamento de schema de pedidos/clientes, tokenização via SDK v2 do Mercado Pago e rollback atômico de estoque | Aceito | 2026-11-12 |
| [0040](0040-integracao-mercadopago-orders-api.md) | Migração da integração de pagamentos para a Orders API (`/v1/orders`) do Mercado Pago | Aceito | 2026-11-12 |
| [0041](0041-active-payment-reconciliation-and-webhook-fallback.md) | Reconciliação ativa de pagamentos pendentes e fallback de webhook por referência externa | Aceito | 2026-11-14 |
| [0042](0042-google-id-token-local-jwks-verification.md) | Validação local de ID tokens do Google via JWKS (`RS256`) | Aceito | 2026-11-19 |
| [0043](0043-admin-inactivity-timeout-and-unified-401-session-guard.md) | Expiração automática por 1h de inatividade no `/admin` e guarda unificada de HTTP 401 | Aceito | 2026-11-21 |
| [0044](0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md) | Endurecimento do webhook Mercado Pago, isolamento estrito de modalidade e idempotência de checkout | Aceito | 2026-11-26 |
| [0045](0045-mercadopago-refund-expiration-debit-flag-and-go-live.md) | Controle comercial de debit_card, estorno opt-in via Orders API, expiração de pedidos abandonados e preflight de produção HTTPS | Aceito | 2026-11-26 |
| [0046](0046-customer-refresh-tokens-activation-and-revocation.md) | Ativação, rotação e revogação server-side em `customer_refresh_tokens` | Aceito | 2026-11-28 |
| [0047](0047-api-hardening-auth-refresh-uploads-rate-limit-and-cors.md) | Endurecimento transversal das APIs (refresh atômico, uploads seguros, rate limit, CORS e RBAC fail-closed) | Aceito | 2026-11-28 |
| [0048](0048-opencode-console-mcp-read-only-in-orchestrator.md) | MCP `opencode_console` no orchestrator, somente leitura | Aceito | 2026-12-03 |
| [0049](0049-console-noise-gate-for-real-db-suite-and-quiet-dotenv.md) | O gate anti-ruído cobre a suíte de banco real e o dotenv roda em `quiet` | Aceito | 2026-12-04 |
| [0050](0050-cypress-chrome-for-testing-default-browser.md) | Chrome for Testing como navegador padrão do Cypress | Aceito | 2026-12-04 |
| [0051](0051-mercadopago-cycle-3-webhook-expiration-and-api-validation.md) | Correções do Ciclo 3 do Mercado Pago: binding do webhook, expiração e validação de APIs | Aceito | 2026-12-05 |
| [0052](0052-mercadopago-active-order-cancellation-on-expiration.md) | Cancelamento ativo da Order no Mercado Pago ao expirar pedido abandonado | Aceito | 2026-12-05 |
| [0053](0053-durable-checkout-idempotency-in-orders.md) | Idempotência durável do checkout em `orders.idempotency_key` | Aceito | 2026-12-05 |
| [0054](0054-mercadopago-transient-processing-error-retry.md) | Reprocessamento único de `failed`/`processing_error` na criação da Order | Aceito | 2026-12-05 |
| [0055](0055-remocao-documentos-upgrade-e-limpeza-de-referencias.md) | Remoção dos documentos `UPGRADE_*.md` e limpeza das referências restantes | Aceito | 2026-12-07 |
| [0056](0056-single-source-of-seed-posts-and-warm-up-404-policy.md) | Fonte única dos posts do seed e política de 404 do pré-aquecimento | Aceito | 2026-12-07 |
| [0057](0057-no-e2e-code-coverage-in-cypress.md) | Não adotar code coverage de E2E no Cypress | Aceito | 2026-12-07 |
| [0058](0058-public-listings-tested-by-fixtures-not-seed.md) | Listagens públicas do site testadas por fixture, não por seed no E2E | Aceito | 2026-12-08 |
| [0059](0059-orders-status-timestamps-paid-at-and-cancelled-at.md) | Timestamps dedicados `paid_at` e `cancelled_at` em `orders` e exibição condicionada em `/minha-conta` | Aceito | 2026-12-08 |
| [0060](0060-gates-de-cobertura-por-arquivo-e-suite-de-banco.md) | Gates de cobertura por arquivo e threshold da suíte de banco | Aceito | 2026-12-10 |
| [0061](0061-k6-schedule-policy-and-cadence-observability.md) | Política de agendamento da suíte k6 (`17 4 * * *`) e observabilidade de cadência | Aceito | 2026-12-10 |
| [0062](0062-order-expiration-scheduler-in-server-process.md) | Varredura automática de expiração de pedidos no processo do servidor | Aceito | 2026-12-12 |
| [0063](0063-google-signin-nonce-anti-replay-and-account-link-indicator.md) | Nonce anti-replay no Google Sign-In, indicador de conta vinculada e diagnóstico operacional (H1/H4/H6 + ML_ACCESS_TOKEN) | Aceito | 2026-12-17 |
| [0064](0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md) | Correções do Ciclo 4 do Mercado Pago — cancelamento administrativo imutável, expiração unificada sob lock e hardening defensivo | Aceito | 2026-12-19 |
| [0065](0065-method-aware-mercadopago-rejection-messages.md) | Mensagens de recusa do Mercado Pago sensíveis ao meio de pagamento (`high_risk`) | Aceito | 2026-12-20 |
| [0066](0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md) | Alinhamento oficial da Orders API via MCP do Mercado Pago, antifraude e paridade de boleto | Aceito | 2026-12-20 |
| [0067](0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md) | Manter `X-Content-Type-Options: nosniff` global apesar do aviso de dev do Next.js (`_clientMiddlewareManifest.js`) | Aceito | 2026-12-23 |
| [0068](0068-free-model-audit-per-agent-and-recommended-matrix.md) | Auditoria dos modelos FREE por agente e matriz recomendada para o preset `zen` | Aceito | 2026-12-25 |
| [0069](0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md) | Hardening dos requisitos parcialmente conformes do Mercado Pago (chargebacks, 3DS, pagador/boleto, preflight e estorno atômico) | Aceito | 2026-12-26 |
| [0070](0070-mercadopago-financial-integrity-and-orders-items-contract.md) | Integridade financeira na confirmação de pedidos e contrato completo de `items[]` na Orders API | Aceito | 2026-12-26 |
| [0071](0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md) | Worktree e branch local isolados para auditorias semanais agendadas do Antigravity (`OC-54`) | Aceito | 2027-01-01 |
| [0072](0072-untrack-generated-dependency-cruiser-html-matrices.md) | Desversionar matrizes HTML geradas do dependency-cruiser (`estrutura*.html`) | Aceito | 2027-01-02 |

## Quando criar um ADR

Crie quando a decisão:

1. **É cara de reverter** — ex.: adotar Testcontainers na suíte de integração.
2. **Afeta vários módulos** — ex.: cache em dois níveis usado por rate limit e CRUD.
3. **Escolhe entre alternativas reais** — ex.: Pages Router x App Router.
4. **Vai gerar a pergunta "por que fizemos assim?"** — ex.: E2E sem gatilho em PR.

## Quando NÃO criar

Na dúvida, **não crie**. ADR é para decisões duradouras, não para rotina:

- correção de bug (vai no `CHANGELOG.md`); refactor local que não muda contrato;
- renomeação de arquivo, função ou variável; ajuste de estilo ou formatação;
- decisão facilmente reversível (trocar uma lib utilitária pequena);
- inventário de ferramentas ou listagem do que já existe (isso é `PROJECT_*`).

Criar ADR demais dilui o valor da pasta e transforma o índice em ruído.

## Como criar

1. Copie [template.md](template.md) para o próximo número: `NNNN-titulo-em-kebab-case.md`.
2. Preencha; **Status `Aceito` já na criação** — o projeto faz push direto na
   `main`, sem pull request ([ADR-0001](0001-record-architecture-decisions.md)).
3. Atualize a tabela do índice **no mesmo commit**.
4. Status `Proposto` só para decisão genuinamente em aberto. Pull request é
   **opcional**: use quando a mudança for revisada por outra pessoa.

**Ciclo de status:** `Proposto` → `Aceito` (ou `Rejeitado`); no tempo,
`Obsoleto` ou `Substituído por ADR-NNNN`.

**Como mudar uma decisão:** não reescreva um ADR aceito — crie um novo e altere
**apenas** o campo Status do antigo (ex.: `Substituído por ADR-NNNN`).

## Convenções

- Nome `NNNN-titulo-em-kebab-case.md`, em inglês; conteúdo em **português do Brasil**; um ADR por decisão.
- Links relativos ao próprio `docs/adr/`; sem segredos, tokens ou dados pessoais.
- O ADR no repositório é a fonte oficial da decisão; o ai-memory não a duplica.
