# Análise da Pasta `lib/`

> **Data da análise:** 23/09/2026
> **Projeto:** O Caminhar com Deus
> **Objetivo:** Documentar de forma objetiva, técnica e organizada todos os arquivos da pasta `lib/` e suas subpastas, descrevendo localização, propósito, funcionalidades e responsabilidades de cada módulo.
> > **Atualização pontual:** 05/12/2026 — Ciclo 3 Mercado Pago (`ADR-0051`): `expireAbandonedOrders` com cursor `(created_at, id)`, preservação de `in_process`/`authorized` e status terminais via `syncOrderPaymentStatus`; `applyPaymentStatusTransition` grava `logistics_attention_required` em estorno/contestação após separação; `createMercadoPagoPayment`/`parseMercadoPagoError` separam diagnóstico operacional (`adminMessage`) de mensagem pública. **05/12/2026 — itens opcionais (`ADR-0052`/`ADR-0053`):** `cancelMercadoPagoOrder` + cancelamento ativo em `expireAbandonedOrders` (fail-closed) e idempotência durável do checkout em `orders.idempotency_key` (`findOrderByIdempotencyKey`, replay em corrida `23505`). **08/12/2026 (`ADR-0059`):** `lib/domain/orders.js` passa a gravar/preservar `paid_at` e `cancelled_at` nas transições de status (com cast explícito `::text` para evitar erro `42P18` no PostgreSQL), e `tableSchemas.orders` em `lib/crud/crud.js` inclui ambos os campos. **12/12/2026 (`ADR-0062`):** nova subpasta `lib/maintenance/` — `expire-orders.js` (execução compartilhada de `expireAbandonedOrders` por CLI, `/admin` e agendador) e `order-expiration-scheduler.js` (varredura automática a cada 5 min sob `pg_try_advisory_lock`, ligada por `instrumentation.js` na raiz, fail-closed sem `MP_ACCESS_TOKEN`). **19/12/2026 (Ciclo 4 — `ADR-0064`):** cancelamento administrativo manual preservado em `applyPaymentStatusTransition` (`admin_cancelled_without_api_refund` × aprovação repetida), advisory lock único `724001336` movido para `runExpireAbandonedOrders` (serializa agendador, CLI e `/admin`), `parseOptionalMs` para variáveis vazias do `.env.example`, `fetchMercadoPagoPaymentDetails` valida `MP_ORDER_ID_PATTERN` (`MP_INVALID_PAYMENT_ID`) e `cancelMercadoPagoOrder` rejeita pedido simulado em produção (`MP_SANDBOX_ORDER_IN_PRODUCTION`). **20/12/2026 (Ciclos 5 e 6 — `ADR-0065`/`ADR-0066`):** `getPaymentFeedback` resolve `high_risk`/`cc_rejected_high_risk` por `payment_method`; `TRANSIENT_PAYMENT_STATUSES` centralizado em `payment-status-messages.js` (consumido por `orders.js`, `reconcile-orders.js` e `checkout/[id].js`) com novos códigos Orders API (`in_review`, `pending_challenge`, `boleto`/`pec`); e `mercadopago.js` adiciona `X-meli-session-id`, `items[]`, `payer.phone`, `complement`, `config.location.state_id`, `additional_info`, `statement_descriptor`, `expiration_time` (`PT24H`/`P5D`), `id: 'boleto'`, HTTP `429`/`403`/`409`/`423` e `buildMercadoPagoWebhookManifest` compartilhado. **26/12/2026 (`ADR-0069` — fechamento dos `8` requisitos parcialmente conformes do Ciclo 7):** `lib/domain/orders.js` substitui `getAdminOrderById` por `claimOrderForRefund`/`releaseOrderRefundClaim` (lock lógico `refund_in_progress` `TTL 120s` sob `FOR UPDATE`), unifica filtro `['ticket','boleto','bolbradesco']` em `getAdminOrders`, falha fechado em `expireAbandonedOrders` sem `mp_payment_id` com gateway ativo (`needs_manual_reconciliation`) e adiciona fallback `mpTransactionId` para chargebacks; `lib/payment/mercadopago.js` adiciona `fetchMercadoPagoChargebackDetails`, `isValidMercadoPagoOrderId`, extração 3DS segura (`https:`), preservação de `statusCode`/`Retry-After` em lookup e validação real de pagador/boleto sem `'Cliente'`/`'Caminhar'`; `lib/payment/payment-status-messages.js` exporta `VALID_BR_STATES` e `sanitizeExternalHttpsUrl`; e `lib/payment/reconcile-orders.js` propaga `threeDsUrl`/`threeDsCreq`. **26/12/2026 (`ADR-0070` — fechamento de `REQ-MP-09` e `REQ-MP-11`):** `lib/payment/mercadopago.js` extrai `totalAmount`, `paidAmount`, `currencyId` e `externalReference` em `fetchMercadoPagoPaymentDetails`/`normalizeOrderResponse`, valida `picture_url` HTTPS pública (`<=256` chars) e inclui item `shipping` em `buildOrderItems` quando `shipping_cost > 0`; `lib/domain/orders.js` propaga `product_category`/`product_description`/`product_image_url` em `createInternalOrder` e aplica `validateOrderFinancialIntegrity` fail-closed em `attachOrderPaymentInfo`, `syncOrderPaymentStatus`, `processMercadoPagoWebhookEvent` e `expireAbandonedOrders`; `lib/payment/reconcile-orders.js` encaminha os metadados financeiros sem contar `financial_mismatch` em `syncedCount`; e `lib/payment/payment-status-messages.js` exibe aviso em verificação para `financial_mismatch`. **31/12/2026 (Cobertura de `lib/api/utils.js`):** §1.3 passa a registrar as `3` exportações do módulo (`parseImages`, `normalizePrice`, `normalizeProductCategory` — as duas últimas omitidas até então) e a suíte dedicada `tests/unit/lib/api/utils.test.js` leva o arquivo a `100%` em todas as métricas (antes Functions `66,66%` por `parseImages` nunca executado fora de mock) — ver [`PLANO_ACAO_COBERTURA_API_UTILS.md`](PLANO_ACAO_COBERTURA_API_UTILS.md).

---

## Índice

1. [Subpasta `lib/api/`](#1-subpasta-libapi)
   - [1.1 `lib/api/adminCrudHandler.js`](#11-libapiadmincrudhandlerjs)
   - [1.2 `lib/api/helpers.js`](#12-libapihelpersjs)
   - [1.3 `lib/api/utils.js`](#13-libapiutilsjs)
   - [1.4 `lib/api/rate-limit-keys.js`](#14-libapirate-limit-keysjs)
2. [Subpasta `lib/auth/`](#2-subpasta-libauth)
   - [2.1 `lib/auth/auth.js`](#21-libauthauthjs)
   - [2.2 `lib/auth/google-id-token.js`](#22-libauthgoogle-id-tokenjs)
   - [2.3 `lib/auth/customer-auth.js`](#23-libauthcustomer-authjs)
3. [Subpasta `lib/cache/`](#3-subpasta-libcache)
   - [3.1 `lib/cache/cache.js`](#31-libcachecachejs)
4. [Subpasta `lib/crud/`](#4-subpasta-libcrud)
   - [4.1 `lib/crud/crud.js`](#41-libcrudcrudjs)
5. [Subpasta `lib/domain/`](#5-subpasta-libdomain)
   - [5.1 `lib/domain/audit.js`](#51-libdomainauditjs)
   - [5.2 `lib/domain/images.js`](#52-libdomainimagesjs)
   - [5.3 `lib/domain/musicas.js`](#53-libdomainmusicasjs)
   - [5.4 `lib/domain/permissions.js`](#54-libdomainpermissionsjs)
   - [5.5 `lib/domain/posts.js`](#55-libdomainpostsjs)
   - [5.6 `lib/domain/products.js`](#56-libdomainproductsjs)
   - [5.7 `lib/domain/query-schemas.js`](#57-libdomainquery-schemasjs)
   - [5.8 `lib/domain/settings.js`](#58-libdomainsettingsjs)
   - [5.9 `lib/domain/shared-pagination.js`](#59-libdomainshared-paginationjs)
   - [5.10 `lib/domain/videos.js`](#510-libdomainvideosjs)
   - [5.11 `lib/domain/customers.js`](#511-libdomaincustomersjs)
   - [5.12 `lib/domain/orders.js`](#512-libdomainordersjs)
6. [Subpasta `lib/infra/`](#6-subpasta-libinfra)
   - [6.1 `lib/infra/db.js`](#61-libinfradbjs)
   - [6.2 `lib/infra/logger.js`](#62-libinfraloggerjs)
   - [6.3 `lib/infra/redis.js`](#63-libinfraredisjs)
   - [6.4 `lib/infra/storage.js`](#64-libinfrastoragejs)
7. [Subpasta `lib/media/`](#7-subpasta-libmedia)
   - [7.1 `lib/media/spotify.js`](#71-libmediaspotifyjs)
   - [7.2 `lib/media/youtube.js`](#72-libmediayoutubejs)
8. [Subpasta `lib/payment/`](#8-subpasta-libpayment)
   - [8.1 `lib/payment/mercadopago.js`](#81-libpaymentmercadopagojs)
   - [8.2 `lib/payment/payment-status-messages.js`](#82-libpaymentpayment-status-messagesjs)
   - [8.3 `lib/payment/reconcile-orders.js`](#83-libpaymentreconcile-ordersjs)
9. [Subpasta `lib/seo/`](#9-subpasta-libseo)
   - [9.1 `lib/seo/config.js`](#91-libseoconfigjs)
10. [Subpasta `lib/maintenance/`](#10-subpasta-libmaintenance)
   - [10.1 `lib/maintenance/expire-orders.js`](#101-libmaintenanceexpire-ordersjs)
   - [10.2 `lib/maintenance/order-expiration-scheduler.js`](#102-libmaintenanceorder-expiration-schedulerjs)
11. [Resumo Consolidado](#11-resumo-consolidado)

---

## 1. Subpasta `lib/api/`

Camada de API: factory de handlers administrativos, helpers de IP/paginação/RBAC, mapeamento de prefixos de rate limit e utilitários compartilhados.

### 1.1 `lib/api/adminCrudHandler.js`

**Localização:** `/lib/api/adminCrudHandler.js`

**Propósito:** Factory de handlers CRUD para endpoints administrativos. Centraliza todo o boilerplate comum: verificação de método HTTP, autenticação, RBAC, detecção de IP spoofing, rate limiting em mutações, invalidação automática de cache, injeção de utilitários e try/catch unificado com tradução de erros do banco.

**Função exportada:**

| Função | Descrição |
|--------|-----------|
| `createAdminHandler(config)` | Cria o handler completo da rota a partir da configuração. O retorno **não** é mais o `withAuth(handler)` cru: é um wrapper externo `adminRequestHandler` que gera/saneia o `requestId`, seta o header `X-Request-Id` e delega para o handler autenticado dentro de `runWithRequestId` (ver Observações) |

**Configuração aceita:**
- `name` — Nome da entidade para logs e rate limit
- `permission` — Permissão(ões) exigida(s) (OR). Ex: `'Posts/Artigos'` ou `['Auditoria', 'Segurança']`
- `requireAdmin` — Se `true`, exige `role === 'admin'` sem consultar a tabela `roles`
- `handlers` — Mapeamento método → handler `{ GET: fn, POST: fn, ... }`
- `rateLimit` — `{ max, window, methods? }` aplicado em mutações (`POST`/`PUT`/`DELETE`), nos métodos declarados em `rateLimit.methods` ou automaticamente em `GET` quando o endpoint é `GET-only` (`allowedMethods = ['GET']`)
- `cacheKeys` — Chave(s) de cache invalidadas automaticamente após mutação bem-sucedida
- `allowedMethods` — Métodos permitidos (default: GET, POST, PUT, DELETE)

**Ordem de execução do handler:** antes de tudo, o wrapper externo gera/saneia o `requestId` e seta `X-Request-Id` (ver Observações); depois o handler autenticado executa:
1. Verificação de método HTTP → 405 com header `Allow`
2. Verificação de autenticação → 401 se `user` for nulo
3. RBAC via `requireAdmin` → 403 se não for admin
4. RBAC via permissão específica (consulta na tabela `roles`) → 403 se não possuir permissão
5. Detecção de IP spoofing (apenas mutações) → 403 se detectado
6. Rate limiting (mutações, `rateLimit.methods` ou `GET-only`) → 429 se exceder
7. Execução do handler específico com `req.adminUtils` injetado
8. Invalidação automática de cache em mutações bem-sucedidas (`res.statusCode < 400`)

**Injeções em `req.adminUtils`:**
- `logActivity(action, entityId, description)` — Registra auditoria via `lib/domain/audit.js`
- `invalidateCache(keys?)` — Invalida chaves de cache; usa `cacheKeys` da config se keys for omitido
- `user` — Dados do usuário autenticado
- `ip` — IP confiável extraído via `getClientIP`

**Observações:**

- **Wrapper externo de `requestId`:** `createAdminHandler` retorna `adminRequestHandler`, que envolve o `withAuth(handler)`. O wrapper precisa ficar FORA do `withAuth` porque o 401 nasce dentro dele, fora do `handler` — só assim o header vale para todas as respostas. O wrapper lê `x-request-id` do cliente (entrada não confiável: só aceita `/^[A-Za-z0-9._-]{1,128}$/`, senão gera `randomUUID()`), faz `res.setHeader('X-Request-Id', …)` uma única vez antes de qualquer resposta (vale para 401/403/405/429/500/503) e executa tudo dentro de `runWithRequestId` (`lib/infra/logger.js`), para que todos os logs da request carreguem o mesmo ID.
- **Classificação de erro no catch:** indisponibilidade de banco/rede (SQLSTATEs `53300/08000/08003/08006/57P01/57P02/57P03` ou padrões de rede de `lib/infra/db.js`) responde **503** com `Retry-After: 5`; os demais erros respondem **500** com mensagem **genérica** — `error.message` cru não vai mais ao cliente. Só as traduções de negócio (unique constraint, foreign key, not null) permanecem como textos específios. Motivo da política: [ADR-0011](adr/0011-erro-de-banco-503-e-refresh-token-fora-do-body.md).
- O bypass `role === 'admin'` (pula a checagem de permissão) tem comentário no código remetendo ao [ADR-0010](adr/0010-admin-como-cargo-e-validacao-de-nome.md) — o cargo `admin` é um cargo comum que contém todas as permissões por definição (migração 018).
- Em caso de falha na tabela `roles`, permite apenas usuários com role `admin`. As respostas de erro deste módulo usam formato próprio `{ error, message }`, divergente do formato `{ success, error: { code, message }, meta }` que o antigo `lib/api/response.js` padronizava (módulo removido do repositório).

---

### 1.2 `lib/api/helpers.js`

**Localização:** `/lib/api/helpers.js`

**Propósito:** Helpers compartilhados para endpoints da API — extração segura de IP do cliente e detecção de tentativas de IP spoofing.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `getClientIP(req, options)` | Extrai o IP real do cliente. Se `trustProxy: true`, confia no header `x-forwarded-for`; caso contrário, usa `req.socket.remoteAddress` (não falsificável pelo cliente). Normaliza `::1` para `127.0.0.1`. Fallback final garantido para `127.0.0.1` |
| `detectSpoofedIP(req, options)` | Compara o IP do socket com o header `x-forwarded-for` para detectar discrepância. Retorna `{ isSpoofed, socketIP, forwardedIP }`. Parâmetro `options.strictMode` (padrão `false`): quando `true`, detecta spoofing mesmo quando socket é localhost (usado em testes de segurança). Quando `false`, considera socket localhost como não-spoofing (comportamento normal do Next.js em dev). Detecta spoofing quando socket é privado e forwarded é público, ou quando socket é público e forwarded difere |
| `parsePositiveInt(value)` | Converte e valida identificador inteiro positivo (`>= 1`). Rejeita arrays, strings não numéricas, `0`, negativos, decimais e sufixos inválidos; retorna `number` ou `null` |

**Função interna:** `normalizeIP(ip)` — normaliza `::1` → `127.0.0.1` e `::ffff:x.x.x.x` → `x.x.x.x` (IPv4-mapped IPv6).

**Constantes exportadas** (fonte única das mensagens de erro de paginação/parâmetros — os literais são contrato público, assertados por testes de integração):

| Constante | Valor | Uso |
|-----------|-------|-----|
| `INVALID_PAGINATION_MESSAGE` | `'Parâmetros de paginação inválidos'` | 400 de `page`/`limit` fora do intervalo — importada por `dicas.js`, `musicas.js`, `posts.js`, `products.js` e `videos.js` |
| `INVALID_PARAMS_MESSAGE` | `'Parâmetros inválidos.'` | 400 genérico de Zod/body — importada por `musicas.js` e `settings.js` |

[Correção 16/10/2026] As duas constantes passaram a existir neste módulo (antes eram literais repetidos em 6 rotas de `pages/api/`). Ficam aqui — e não em `lib/api/pagination.js` — porque as rotas que validam paginação sem usar o helper já importam este módulo (ver [ADR-0011](adr/0011-erro-de-banco-503-e-refresh-token-fora-do-body.md), decisão 4). Consumo pelas rotas: ver `docs/PROJECT_pages.md`.

**Observações:** Para o middleware `proxy.js`, a resolução de IP usa `fromMiddlewareRequest(request)`, `resolveClientIP` e `UNKNOWN_IP` governados por `TRUST_PROXY` (com `socketIP: null` em middleware e normalização `::1`/`::ffff:`), sem referência a `detectSpoofedIP`, `NODE_ENV` ou `ENABLE_STRICT_SPOOFING` nesse arquivo. As demais entradas legadas desta seção sobre `adminCrudHandler.js` e `pages/api/auth/login.js` aguardam revisão dedicada se forem alteradas.

---

### 1.3 `lib/api/utils.js`

**Localização:** `/lib/api/utils.js`

**Propósito:** Utilitários compartilhados entre os módulos da API, eliminando duplicação de código.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `parseImages(imagesString)` | Transforma string de URLs separadas por quebra de linha em array de URLs limpas (trim + filter). Não valida formato URL nem remove duplicatas |
| `normalizePrice(value)` | Normaliza preço (`string`/`number`) para `number` com 2 casas ou `null` quando inválido: aceita `"R$ 89,90"`, `"89,90"`, `"89.90"`, `"R$ 1.234,56"` (ponto de milhar + vírgula decimal) e números finitos `>= 0`; rejeita `null`/`undefined`, vazio, `NaN`/infinito, negativo e lixo com caracteres fora de `[0-9.,-]`. Client-safe (sem dependência de banco) |
| `normalizeProductCategory(value)` | Normaliza a categoria de produto: `trim` + colapso de espaços internos múltiplos; qualquer valor não-`string` vira `''`. Client-safe |

[Correção 15/10/2026] `generateUUID()` e `generateMeta(customMeta)` foram removidos — ficaram órfãos com a remoção de `lib/api/` (seus únicos consumidores eram `errors.js`/`response.js`, também removidos).

[Registro 31/12/2026] As linhas de `normalizePrice`/`normalizeProductCategory` acima completam o inventário desta seção, que até então listava só `parseImages` (as duas foram endurecidas em 24/12/2026 e já são consumidas por `lib/domain/products.js`, `pages/api/products.js`, `pages/api/admin/internal-products.js`, `pages/api/admin/fetch-ml.js` e pelos formulários admin). Cobertura dedicada criada em `tests/unit/lib/api/utils.test.js` (`10` casos, import real sem mock — antes `parseImages` só era exercitado via mock divergente em `ProductCard.test.js`): `lib/api/utils.js` de `90,76% Stmts/Lines | 100% Branch | 66,66% Funcs` para `100%` em todas as métricas — ver [`PLANO_ACAO_COBERTURA_API_UTILS.md`](PLANO_ACAO_COBERTURA_API_UTILS.md).

---

### 1.4 `lib/api/rate-limit-keys.js`

**Localização:** `/lib/api/rate-limit-keys.js`

**Propósito:** Módulo puro centralizado (extraído em `02/12/2026`, `OCOR-2026-12-02-02`) com o mapa completo de prefixos e limites de rate limit (`rate_limit:<endpoint>:<ip>`) e helpers de normalização/extração segura de IPv4, IPv4-mapped e IPv6 consumidos por `pages/api/admin/rate-limit.js` e validados por contrato estático em `tests/unit/tests-hygiene/rate-limit-keys.test.js`.

**Constantes e funções exportadas:**

| Símbolo | Descrição |
|---------|-----------|
| `ENDPOINT_LIMITS` | Array de `45` tuplas `[prefixo, limite]` ordenadas do mais específico ao mais genérico (corrigindo `api:admin:backup:`, cobrindo todos os prefixos `api:admin:*`, separando `api:public:posts:search:` (`100`) vs `api:public:posts:list:` (`300`) e cobrindo `auth`, `public`, `customer` e `webhooks/mercadopago`) |
| `normalizeRateLimitIp(ip)` | Remove o prefixo `::ffff:` após `trim()`, garantindo paridade entre a whitelist administrativa e `checkRateLimit()` em `lib/cache/cache.js` |
| `extractIpAndLimit(redisKey, limits)` | Extrai `{ ip, limit }` preservando endereços IPv6 completos após o prefixo conhecido e aplicando fallback heurístico (`isLikelyIpv6`) para chaves `api:admin:*` ou `api:*` não mapeadas |

---

## 2. Subpasta `lib/auth/`

### 2.1 `lib/auth/auth.js`

**Localização:** `/lib/auth/auth.js`

**Propósito:** Sistema completo de autenticação do projeto. Gerencia hash de senhas (bcryptjs), tokens JWT, cookies de autenticação, login com rate limiting, refresh tokens com rotação e inicialização do admin padrão.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `hashPassword(password)` | Aplica hash bcrypt com 10 rounds de salt |
| `verifyPassword(password, hashedPassword)` | Compara senha com hash armazenado |
| `generateToken(user)` | Gera JWT assinado com `algorithm: 'HS256'` contendo `userId`, `username`, `role` e expiração de 1h |
| `verifyToken(token)` | Verifica e decodifica JWT exigindo `{ algorithms: ['HS256'] }` e rejeitando tokens de visitante (`scope === 'customer'`); retorna `null` se inválido (registra tipo da falha em `debug`, sem conteúdo do token) |
| `setAuthCookie(res, token, options)` | Define cookie `httpOnly` com o token. Usa `res.appendHeader` para não sobrescrever outros cookies |
| `getAuthCookie(req)` | Extrai token do cookie da requisição (`parseCookie` ignora nomes vazios e trata `URIError` por par via `try/catch`) |
| `getAuthToken(req)` | Extrai token do header `Authorization: Bearer` ou do cookie (fallback) |
| `authenticate(username, password)` | Autentica usuário contra o banco de dados |
| `authenticateAndGenerateToken(username, password, ip, _options)` | Login completo: valida campos, autentica, atualiza `last_login_at`, busca permissões do cargo, gera access token + refresh token. Em sucesso retorna `{ user, token, refreshToken, permissionsLoaded, error }` — `refreshToken` vem `null` quando o armazenamento do refresh token falhar e `permissionsLoaded` vem `false` quando a consulta de permissões falhar. O rate limit de login (5 tentativas/min, chave `api:auth:login`) é aplicado em ponto único pelo middleware `proxy.js` |
| `storeRefreshToken(userId, refreshToken)` | Armazena refresh token no banco com expiração de 30 dias |
| `validateRefreshToken(refreshToken)` | Valida refresh token no banco (não revogado e não expirado) |
| `revokeRefreshToken(refreshToken)` | Revoga um refresh token específico |
| `revokeAllUserRefreshTokens(userId)` | Revoga todos os refresh tokens de um usuário |
| `refreshAccessToken(refreshToken)` | Renovação atômica com rotação de uso único: consome o token via `UPDATE refresh_tokens SET revoked = true WHERE token = $1 AND revoked = false AND expires_at > NOW() RETURNING user_id`, confirma que o usuário ainda existe antes de emitir/gravar o novo refresh token, carrega permissões do cargo com fallback resiliente e retorna `{ accessToken, refreshToken, user, error: null }` |
| `setRefreshTokenCookie(res, token, options)` | Define cookie httpOnly com refresh token, path restrito a `/api/auth/refresh`, sameSite Strict |
| `getRefreshTokenCookie(req)` | Extrai refresh token do cookie |
| `withAuth(handler)` | Middleware que protege handlers exigindo token JWT válido; loga `warn` em acesso sem token ou com token inválido |
| `initializeAuth()` | Cria tabela `users` e `refresh_tokens` (se não existirem), migra coluna `role`, cria admin via variáveis de ambiente, cria índices |

**Observações:**
- `JWT_SECRET` é obrigatório fora dos ambientes `development`/`test` — sem ele, lança erro. Nesses dois ambientes, gera chave derivada via `createHash('sha256')` a partir do ambiente local.
- Funcionalidades de cookies (`parseCookie`, `serializeCookie`) são implementações manuais sem dependência externa.
- `initializeAuth` executa DDL (`CREATE TABLE`, `ALTER TABLE`) diretamente no código — importante garantir que `scripts/migrations/` seja a fonte canônica de schema.
- Os parâmetros `ADMIN_USERNAME` e `ADMIN_PASSWORD` são obrigatórios para a inicialização.
- O `withAuth` deste módulo retorna `{ message }` simples, divergente do formato padronizado da API.
- `authenticateAndGenerateToken` não aplica mais rate limit internamente — o limite de login (5 tentativas/min, chave `api:auth:login`) passou a ser contado em ponto único no middleware `proxy.js` (antes cada tentativa era contada duas vezes, na função e no proxy).

### 2.2 `lib/auth/google-id-token.js`

**Localização:** `/lib/auth/google-id-token.js`

**Propósito:** Verificação criptográfica local de ID tokens (`RS256`) emitidos pelo Sign in with Google via endpoint JWKS (`https://www.googleapis.com/oauth2/v3/certs`), eliminando round-trip síncrono a `oauth2.googleapis.com/tokeninfo` por login e sem novas dependências npm (`ADR-0042`).

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `createGoogleIdTokenVerifier(options)` | Factory que instancia verificador isolado (aceita `forcedRefreshCooldownMs`, `fetchFn`, `now` para testes) retornando `{ verify }` |
| `verifyGoogleIdToken(credential, options)` | Função principal consumida por `pages/api/customer/auth.js` usando instância singleton de módulo (aceita `{ expectedNonce }` opcional via `timingSafeEqual` — ADR-0063); retorna `{ googleSub, email, name }` |

**Mecanismos e invariantes (`ADR-0042` / `ADR-0063`):**
- **Criptografia:** usa `node:crypto.createPublicKey({ key: jwk, format: 'jwk' })` + `jsonwebtoken.verify` travado em `algorithms: ['RS256']`, rejeitando `alg=none`, `HS256` e tokens malformados (erro de `jwt.decode` normalizado para `INVALID_GOOGLE_TOKEN`).
- **Cache JWKS:** em memória por processo, respeita `Cache-Control: max-age` (ignorando `s-maxage`) dentro do intervalo `[5 min, 24 h]` (`clamp` de `max-age=0` para `5 min`; fallback `1 h`), com expiração *lazy* (sem `setInterval` para não prender workers Jest).
- **Single-flight e rotação de `kid`:** requisições simultâneas compartilham `inflightFetch`; quando surge `kid` ausente no cache válido, dispara no máximo 1 atualização forçada respeitando cooldown de `60 s` (preservado mesmo após falha upstream) e evitando refetch duplo após busca recente.
- **Validação fail-closed e códigos de erro:** exige `GOOGLE_CLIENT_ID` (ou fallback `NEXT_PUBLIC_GOOGLE_CLIENT_ID` com aviso via `logger.warn` sem expor valores quando divergirem) antes de consultar o JWKS; valida `aud` escalar estrito (ou `azp` correspondente quando array), `iss` (`https://accounts.google.com` ou `accounts.google.com`), `exp` finito e não expirado, `email_verified` (`true`/`'true'`), tipos estritamente `string` em `kid`, `sub`, `email` e `name` e, quando `{ expectedNonce }` é informado, compara `decoded.nonce` em tempo constante via `timingSafeEqual` (`GOOGLE_NONCE_MISSING` / `GOOGLE_NONCE_MISMATCH`). Falhas de rede/timeout/HTTP/JSON/JWKS lançam `GOOGLE_UPSTREAM_UNAVAILABLE` (HTTP `503` em `pages/api/customer/auth.js`).

### 2.3 `lib/auth/customer-auth.js`

**Localização:** `/lib/auth/customer-auth.js`

**Propósito:** Gestão de sessão JWT (`customerToken`) e refresh token opaco por cookie `HttpOnly` (`customerRefreshToken`) exclusiva de visitantes/compradores do site público, isolada da autenticação administrativa de `lib/auth/auth.js` (ADR-0046).

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `generateCustomerToken(customer)` | Assina JWT `HS256` (`algorithm: 'HS256'`, TTL `1h`) com `customerId`, `email`, `name` e `scope: 'customer'` |
| `verifyCustomerToken(token)` | Verifica JWT com `algorithms: ['HS256']` e exige `decoded.scope === 'customer'`, rejeitando tokens de operador |
| `setCustomerAuthCookie(res, token)` | Define cookie `customerToken` (`HttpOnly; Path=/; SameSite=Lax; Max-Age=3600`, com `Secure` em produção) |
| `clearCustomerAuthCookie(res)` | Expira o cookie `customerToken` (`Max-Age=0`) |
| `getAuthenticatedCustomer(req)` | Lê cookies via `parseCookie` resiliente a `URIError` (pares corrompidos preservam valor bruto sem derrubar cookies válidos) e valida `customerToken` |
| `generateCustomerRefreshToken()` | Gera refresh token opaco criptograficamente seguro (`48` bytes / `96` caracteres hex) |
| `hashCustomerRefreshToken(rawToken)` | Valida formato (`/^[a-f0-9]{96}$/i`) e retorna digest SHA-256 (`64` hex) ou `null` quando inválido |
| `setCustomerRefreshCookie(res, token)` | Define cookie `customerRefreshToken` (`HttpOnly; Path=/api/customer/auth; SameSite=Strict; Max-Age=2592000`, com `Secure` em produção) |
| `clearCustomerRefreshCookie(res)` | Expira o cookie `customerRefreshToken` (`Max-Age=0`) |
| `getCustomerRefreshTokenCookie(req)` | Extrai o valor bruto do cookie `customerRefreshToken` da requisição, se presente |
| `generateCustomerGoogleNonce()` | Gera desafio aleatório criptograficamente seguro (`32` bytes / `64` hex) para anti-replay no Google Sign-In ([ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)) |
| `hashCustomerGoogleNonce(rawNonce)` | Valida formato (`/^[a-f0-9]{64}$/i`) e retorna digest SHA-256 enviado ao GIS (`nonce`) ou `null` |
| `setCustomerGoogleNonceCookie(res, rawNonce)` | Define cookie `customerGoogleNonce` (`HttpOnly; Path=/api/customer/auth; SameSite=Strict; Max-Age=900`, `Secure` em prod) |
| `clearCustomerGoogleNonceCookie(res)` | Expira o cookie `customerGoogleNonce` (`Max-Age=0`) |
| `getCustomerGoogleNonceCookie(req)` | Extrai o valor bruto do cookie `customerGoogleNonce` da requisição, se presente |

**Observações:** exige `JWT_SECRET` fora de `development`/`test` (fail-closed na carga do módulo).

---

## 3. Subpasta `lib/cache/`

### 3.1 `lib/cache/cache.js`

**Localização:** `/lib/cache/cache.js`

**Propósito:** Camada de cache com dois níveis (L1: memória local, L2: Redis Upstash) com fallback completo e sistema de rate limit distribuído. Implementa padrão Cache-Aside com Single-Flight (request coalescing).

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `getOrSetCache(key, fetchFunction, ttlSeconds)` | Cache-Aside: memória L1 → Redis L2 → fetch. TTL padrão 1h. Serializa dados uma única vez e reutiliza para Redis e memória |
| `invalidateCache(keyPattern)` | Invalida por chave exata ou padrão com `*` (usa `SCAN` no Redis aceitando cursor numérico/string via `String(cursor)`). Sempre limpa também o cache L1 e o fallback `memoryCache` (`clearRedisMemoryCache`) |
| `clearAllCache(options)` | FLUSHDB com proteção — requer `{ confirm: true }`. Retorna `{ success, error? }` |
| `checkRateLimit(ip, endpoint, limit, windowMs)` | Rate limit via Redis INCR+EXPIRE com fallback em Map local. Contadores sob `rate_limit:${endpoint}:${ip}` (namespace único `rate_limit:*`, alinhado às chaves de whitelist/auditoria). Aceita `limit` como função. Whitelist para localhost e redes privadas |
| `getCacheMetrics()` | Métricas: hits/misses/erros Redis e memória, tamanhos dos maps, status Redis, single-flight hits |
| `cleanupRateLimitTimer()` | Limpa o timer de safety net (uso em testes) |
| `clearAppMemoryCache()` | Limpa cache L1 da aplicação e o fallback `memoryCache` do Redis (uso em testes) |
| `claimOneTimeKey(key, ttlSeconds)` | Reserva atomicamente chave de uso único (ex.: `google_nonce_used:<hash>`) via `redisSetIfNotExists` (`ADR-0063`) |
| `isOneTimeKeyClaimed(key)` | Verifica se chave de uso único já foi consumida (`redisGet`) antes de reaproveitar desafio ativo |

**Mecanismos internos:**

| Mecanismo | Descrição |
|-----------|-----------|
| **Single-Flight** | Múltiplas chamadas concorrentes para a mesma chave aguardam a mesma promise (`inflightPromises`), evitando N buscas simultâneas no banco |
| **Lazy eviction** | Entradas expiradas do Map de rate limit e do cache de aplicação são removidas sob demanda no acesso |
| **Safety net** | `setInterval` de 60s que só atua se o Map exceder 5000 entradas (rate limit) ou 2000 (cache app), removendo seletivamente. Não criado em ambiente de teste |
| **Whitelist rate limit** | IPs locais (`127.0.0.1`, `::1`, `localhost`, `::ffff:127.0.0.1`, `::ffff:0:0`) nunca são rate-limited; faixas privadas (`10.x`, `172.16-31.x`, `192.168.x`) são avaliadas sobre `normalizedIp` quando `TRUST_PROXY=0`, e `DISABLE_RATE_LIMIT=true` é ignorado em `NODE_ENV=production` |

**Observações:** Design tolerante a falhas: o sistema nunca quebra por indisponibilidade do Redis. O `checkRateLimit` tem try/catch externo que retorna `false` (nunca bloqueia por engano) em caso de erro inesperado. Métricas acumulam entre cenários de teste sem função de reset. O antigo bug em que `::ffff:192.168.x.x` escapava da checagem de faixas privadas foi corrigido validando as expressões sobre `normalizedIp` (`ADR-0047`).

---

## 4. Subpasta `lib/crud/`

### 4.1 `lib/crud/crud.js`

**Localização:** `/lib/crud/crud.js`

**Propósito:** Operações CRUD genéricas parametrizadas para qualquer tabela do banco. Centraliza toda a construção SQL, evitando repetição nas camadas de domínio. Inclui validação de schema por tabela e proteção contra SQL injection.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `raw(value)` | Marca valor como expressão SQL bruta (ex: `CURRENT_TIMESTAMP`). Usa Symbol para evitar uso acidental |
| `createRecord(table, data, options)` | INSERT com `RETURNING` customizável. Suporta transação via `options.client` |
| `updateRecords(table, data, where, options)` | UPDATE dinâmico com WHERE parametrizado |
| `deleteRecords(table, where, options)` | DELETE com RETURNING (default: `id`) |
| `upsertRecord(table, insertData, conflictTarget, updateData, options)` | INSERT ... ON CONFLICT (campo) DO UPDATE |

**Funções internas:**
- `_filterAllowedFields(table, data)` — Filtra campos do objeto permitindo apenas os do schema da tabela (mapa `tableSchemas`). Campos não permitidos são ignorados com warning
- `_validateIdentifier(identifier)` — Valida nomes de tabela/coluna com regex `[a-zA-Z0-9_]` para prevenir SQL injection
- `_buildSetClause(data, startingIndex)` — Constrói cláusulas SET com placeholders parametrizados
- `_buildInsertClauseParts(data, startingIndex)` — Constrói campos e placeholders para INSERT

**Tabelas com schema definido:** `musicas`, `posts`, `videos`, `settings`, `images`, `categories`, `tags`, `post_categories`, `post_tags`, `activity_logs`, `roles`, `users`, `dicas`, `products`, `customers`, `orders`.

**Observações:** Toda construção SQL é parametrizada. Nomes de tabelas/colunas são validados contra injeção. `raw()` permite funções SQL sem parametrização (uso consciente). Tabelas não mapeadas no schema operam sem filtro para compatibilidade. O mapa `tableSchemas` centraliza os campos válidos — qualquer alteração de schema no banco deve ser refletida aqui.

---

## 5. Subpasta `lib/domain/`

Camada de domínio: funções específicas por entidade de negócio, construídas sobre o CRUD genérico e o acesso ao banco.

### 5.1 `lib/domain/audit.js`

**Localização:** `/lib/domain/audit.js`

**Propósito:** Registro de log de auditoria na tabela `activity_logs`, rastreando ações dos usuários (CREATE, UPDATE, DELETE).

**Função exportada:**

| Função | Descrição |
|--------|-----------|
| `logActivity(username, action, entityType, entityId, details, ipAddress, options)` | Insere registro via SQL parametrizado. Suporta transação via `options.client`. Usa `log: false` (não gera log da própria operação) |

---

### 5.2 `lib/domain/images.js`

**Localização:** `/lib/domain/images.js`

**Propósito:** Persistência de metadados de imagens na tabela `images`, com validação via Zod antes do banco.

**Função exportada:**

| Função | Descrição |
|--------|-----------|
| `saveImage(filename, relativePath, type, fileSize, userId, options)` | Valida com `imageSchema` (Zod) e salva via `createRecord('images', ...)`. Suporta `options` (ex: `{ client }`) |

**Schema de validação:** `filename` (string obrigatória), `path` (string obrigatória), `type` (string obrigatória), `size` (número inteiro positivo obrigatório), `user_id` (número positivo, nullable).

---

### 5.3 `lib/domain/musicas.js`

**Localização:** `/lib/domain/musicas.js`

**Propósito:** Camada de domínio para operações com músicas — CRUD completo com paginação e busca.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `getAllMusicas(search)` | Lista todas as músicas com busca opcional por título/artista (ILIKE). Ordena por `position ASC, id ASC` (curadoria manual com desempate determinístico) |
| `getPaginatedMusicas(page, limit, search, publishedOnly, sort)` | Lista paginada via `paginate()` do `shared-pagination.js`. Aceita `sort`: `default` (`created_at DESC, id DESC`), `positioned` (`position ASC, id ASC`), `oldest` (`created_at ASC, id ASC`), `alpha` (`lower(unaccent(titulo)) ASC, id ASC`) e `alpha_desc` (`lower(unaccent(titulo)) DESC, id DESC`). Quando `sort` é omitido, usa `'default'` na vitrine pública (`publishedOnly=true`) e `'positioned'` no painel/uso interno (`publishedOnly=false`). Retorna `{ musicas, data, pagination }` |
| `createMusica(musica, options)` | Cria música via `transaction()`. Calcula `MAX(position)` + 1 dentro da transação (evita race condition). Usa `raw('CURRENT_TIMESTAMP')` para `created_at` |
| `updateMusica(id, musica, options)` | Atualização parcial — só inclui campos explicitamente fornecidos. Adiciona `updated_at: raw('CURRENT_TIMESTAMP')` condicionalmente |
| `deleteMusica(id, options)` | Remove música pelo ID |

**Observações:** `getPaginatedMusicas` retorna tanto `musicas` quanto `data` (alias) para compatibilidade com `AdminCrudBase` — duplicidade intencional no payload. A busca usa ILIKE com campos `titulo` e `artista`.

---

### 5.4 `lib/domain/permissions.js`

**Localização:** `/lib/domain/permissions.js`

**Propósito:** Lista imutável de permissões disponíveis para cargos administrativos.

**Exportação:**
- `permissionsList` — Array congelado (`Object.freeze`) com: `'Visão Geral'`, `'Posts/Artigos'`, `'Gestão de Músicas'`, `'Gestão de Vídeos'`, `'Gestão de Produtos'`, `'Gestão de Dicas'`, `'Configuração de Cabeçalho'`, `'Segurança'`, `'Usuários'`, `'Auditoria'`. [Correção 16/10/2026] Passou a ter **export nomeado** além do `default` — consumido pela validação de escrita de `pages/api/admin/roles.js` ([ADR-0010](adr/0010-admin-como-cargo-e-validacao-de-nome.md)).

**Observações:** Usado por componentes administrativos (checkboxes de permissões) e pelo RBAC do `adminCrudHandler.js`.

---

### 5.5 `lib/domain/posts.js`

**Localização:** `/lib/domain/posts.js`

**Propósito:** Camada de domínio para operações com posts do blog — CRUD completo com paginação, busca full-text e auditoria transacional.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `getRecentPosts(limit, page, search)` | Posts publicados com full-text search (`tsvector` em português via `to_tsvector` + `plainto_tsquery`) |
| `getAllPosts()` | Todos os posts (incluindo rascunhos) para admin, ordenados por `created_at DESC` |
| `getPaginatedPosts(page, limit, search)` | Posts paginados para admin (sem filtro de publicação), busca ILIKE no título |
| `createPost(post, options)` | Cria post com null safety (`excerpt`, `image_url`, `published`, `position`) |
| `updatePost(id, post, options)` | Atualização parcial — só inclui campos fornecidos. Adiciona `updated_at` condicionalmente |
| `deletePost(id, options)` | Remove post por ID |
| `createPostWithAudit(postData, auditData)` | Cria post + registra log de auditoria na mesma transação |

**Observações:** `getRecentPosts` usa busca semântica em português (`plainto_tsquery('portuguese', ...)`) — o único módulo com full-text search. `createPostWithAudit` demonstra o padrão de transação multi-operação. A ordenação da listagem pública é a padrão de `paginate()`.

---

### 5.6 `lib/domain/products.js`

**Localização:** `/lib/domain/products.js`

**Propósito:** Camada de domínio para operações com produtos (Modalidade A `'external'` e Modalidade B `'internal'`) — CRUD completo com paginação, filtros, isolamento por modalidade e formatação de moeda.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `getPaginatedProducts(page, limit, filters, sort)` | Produtos públicos paginados. Filtros: `search` (nome/descrição), `minPrice`, `maxPrice`, `category`, `modality` (`'internal'`/`'external'`). Suporta `sort` (`default`, `positioned`, `oldest`, `price_asc`, `price_desc`). Formata `formatted_price` (R$) via `Intl.NumberFormat('pt-BR')` |
| `getProductCategories()` | Lista ordenada de categorias distintas de produtos publicados para o filtro da vitrine |
| `getAllProducts(page, limit, search, modality)` | Todos os produtos paginados (admin), ordenados por `position ASC, id ASC`, com filtro opcional por `search` e `modality` (`'external'` \| `'internal'`) |
| `createProduct(data)` | Cria produto com cálculo automático de `MAX(position)` + 1, suportando `modality`, `stock`, `shipping_type` e `shipping_cost` |
| `updateProduct(id, data, options)` | Atualização parcial com suporte a `options.expectedModality` (isolamento estrito entre Modalidade A e Modalidade B — ADR-0044); grava só os campos `!== undefined`, preservando frete/estoque ausentes no `PUT` parcial (`ADR-0051`). Lança `NO_DATA_TO_UPDATE` se vazio |
| `deleteProduct(id, options)` | Remove produto por ID aplicando filtro `options.expectedModality` quando informado (ADR-0044) |
| `normalizePrice` | Reexportado de `lib/api/utils.js` para normalização monetária client-safe |

**Observações:** Este módulo **não** utiliza `shared-pagination.js` — a paginação é implementada inline com queries manuais. `createProduct` não aceita `options.client`. A formatação de moeda é duplicada entre `getPaginatedProducts` e `getAllProducts`.

---

### 5.7 `lib/domain/query-schemas.js`

**Localização:** `/lib/domain/query-schemas.js`

**Propósito:** Schemas Zod reutilizáveis de query string — validação de input (paginação e busca), sem dependência de SQL ou HTTP, para serem usados por qualquer rota ou por quem monta query na mão.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `createPaginationSchema(options)` | Schema de `page`/`limit` com transform de string para número e clamp de limite. Options: `defaultPage` (1), `defaultLimit` (10), `maxLimit` (100) |
| `createSearchSchema(options)` | Schema de `search` com min/max length. Options: `minLength` (1), `maxLength` (100) |

---

### 5.8 `lib/domain/settings.js`

**Localização:** `/lib/domain/settings.js`

**Propósito:** Gerenciamento de configurações dinâmicas do sistema na tabela `settings`.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `getSetting(key, defaultValue)` | Retorna valor de uma configuração específica ou default. Usa `log: false` |
| `getSettings()` | Retorna todas as configurações como objeto chave-valor. Otimizado com `json_object_agg` do PostgreSQL (sem loop em JS) |
| `updateSetting(key, value, type, description)` | Upsert (`INSERT ... ON CONFLICT (key) DO UPDATE`) via `upsertRecord`. Adiciona `updated_at: raw('CURRENT_TIMESTAMP')` |
| `getAllSettingsRaw()` | Retorna todos os registros como array bruto, ordenados por `key ASC` |

**Observações:** `getSetting` retorna o valor armazenado que "geralmente é JSON" — sem garantia de tipo. Os aliases antigos `setSetting` e `getAllSettings` foram removidos.

---

### 5.9 `lib/domain/shared-pagination.js`

**Localização:** `/lib/domain/shared-pagination.js`

**Propósito:** Helper compartilhado de paginação com busca textual. Centraliza a lógica que antes estava duplicada em `musicas.js`, `videos.js` e `posts.js`.

**Função exportada:**

| Função | Descrição |
|--------|-----------|
| `paginate(tableName, params)` | Executa paginação com busca em paralelo (COUNT + dados via `Promise.all`). Parâmetros: `page`, `limit`, `search`, `publishedOnly`, `publishedField` (**obrigatório** quando `publishedOnly=true` — sem default; ver §12.1 de `PROJECT_data.md`), `orderBy`, `searchOptions` |

**Estratégias de busca:**
- **ILIKE** (`searchOptions.fields`): Para músicas (`titulo`, `artista`) e vídeos (`titulo`, `descricao`). Usa `%termo%` com `ILIKE` e índice trigram
- **tsvector** (`searchOptions.tsvector`): Para posts com full-text search em português (`plainto_tsquery`)

**SELECT otimizado para listagens públicas:** O mapa `PUBLIC_SELECT_FIELDS` define colunas específicas por tabela (`posts`, `musicas`, `videos`) quando `publishedOnly=true`, evitando `SELECT *` (exclui colunas pesadas como `content`). A coluna de publicação diverge por tabela (`published` em posts, `publicado` em musicas/videos) e o mapa respeita os nomes reais. `products` e `dicas` **não** têm entrada no mapa — suas listagens públicas usam SQL próprio (`lib/domain/products.js`, `pages/api/dicas.js`); a listagem pública de vídeos inclui `thumbnail` (capa personalizada usada pelo `VideoCard`/`LazyIframe`).

**Observações:** O nome da tabela é interpolado diretamente no SQL sem validação de identificador. O termo de busca é normalizado com `.toLowerCase().trim()` em ambos os modos.

---

### 5.10 `lib/domain/videos.js`

**Localização:** `/lib/domain/videos.js`

**Propósito:** Camada de domínio para operações com vídeos — CRUD completo com paginação, busca, reordenação e filtro de publicação.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `getPaginatedVideos(page, limit, search, publishedOnly, orderBy)` | Vídeos paginados via `paginate()`. Busca ILIKE em `titulo` e `descricao`. Default de `orderBy`: `position ASC, id ASC` (curadoria do painel — ADR-0014 / ADR-0033) |
| `getPublicPaginatedVideos(page, limit, search, orderBy)` | Alias para `getPaginatedVideos` com `publishedOnly=true`. Default de `orderBy`: `created_at DESC, id DESC` (Mais recentes na vitrine pública) |
| `createVideo(videoData, options)` | Cria vídeo via `transaction()` — cálculo de `MAX(position)` + INSERT atômico. Aceita `options` repassado ao `createRecord` |
| `updateVideo(id, videoData, options)` | Atualização parcial — só inclui campos fornecidos. Adiciona `updated_at` condicionalmente. Aceita `options` |
| `deleteVideo(id)` | Remove vídeo por ID |
| `reorderVideos(items)` | Reordena posições em transação. Usa `Promise.allSettled` para capturar falhas parciais, loga cada `id`/`position` que falhou e relança erro para acionar ROLLBACK |

**Observações:** `deleteVideo` não aceita `options` (inconsistente com `updateVideo` e os demais módulos). `reorderVideos` é o único módulo de domínio com função de reordenação — `musicas`, `posts` e `products` não possuem.

### 5.11 `lib/domain/customers.js`

**Localização:** `/lib/domain/customers.js`

**Propósito:** Camada de domínio dos visitantes/compradores (`customers`), incluindo cadastro/login com senha (`bcryptjs`), vínculo OIDC com Google e atualização de perfil/endereço padrão (`address_json`).

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `registerCustomer({ name, email, password, phone })` | Valida unicidade do e-mail, gera hash bcrypt e cria registro em `customers` (`EMAIL_ALREADY_REGISTERED` em conflito) |
| `authenticateCustomer({ email, password })` | Autentica credenciais locais por e-mail/senha (`bcryptjs.compare`) e atualiza `last_login_at` |
| `upsertGoogleCustomer({ googleSub, email, name })` | Busca por `google_id`, vincula por `LOWER(email)` anulando `password_hash = NULL` com guarda `google_id IS NULL OR google_id = $1` (`GOOGLE_ACCOUNT_CONFLICT` em troca de titularidade), revoga refresh tokens anteriores no vínculo inicial e trata corrida `23505` no `INSERT` reconsultando por `google_id`/`email` |
| `getCustomerById(id)` | Busca cliente higienizado (`sanitizeCustomer`, expondo booleanos seguros `google_linked`/`has_password` sem vazar `google_id` ou `password_hash`) e converte `address_json` para `default_address` |
| `updateCustomerProfile(id, { name, phone, defaultAddress })` | Atualiza perfil e endereço mantendo campos omitidos; retorna `null` se o visitante não existir |
| `storeCustomerRefreshToken(customerId, tokenHash, ttlDays)` | Grava o hash SHA-256 em `customer_refresh_tokens` com expiração padrão de `30` dias |
| `validateCustomerRefreshToken(tokenHash)` | Busca refresh token ativo (`revoked = false AND expires_at > NOW()`) para renovação idempotente |
| `consumeCustomerRefreshToken(tokenHash)` | Consome atomicamente refresh token válido (`UPDATE ... SET revoked = true ... RETURNING`) para rotação de uso único |
| `revokeCustomerRefreshToken(tokenHash)` | Revoga um refresh token específico pelo seu hash SHA-256 |
| `revokeAllCustomerRefreshTokens(customerId)` | Revoga em lote todos os refresh tokens ativos de um visitante |

---

### 5.12 `lib/domain/orders.js`

**Localização:** `/lib/domain/orders.js`

**Propósito:** Camada de domínio de pedidos internos (Modalidade B — `orders` e `payment_webhook_events`), concentrando reserva atômica de estoque (`SELECT ... FOR UPDATE`), máquina de estados financeiros, reconciliação, processamento idempotente de webhooks, estorno via `/admin`, expiração de checkouts abandonados e registro imutável de `paid_at`/`cancelled_at` nas transições de status (`ADR-0037` / `ADR-0039` / `ADR-0044` / `ADR-0045` / `ADR-0059`).

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `calculateShippingCost(product, quantity)` | Calcula o frete do pedido conforme `shipping_type` (`free`, `fixed`, `calculated`) e `shipping_cost` |
| `createInternalOrder({ customerId, productId, quantity, deliveryAddress, paymentMethod, idempotencyKey })` | Reserva o produto interno em transação com `SELECT ... FOR UPDATE` (`PRODUCT_NOT_FOUND`, `PRODUCT_NOT_INTERNAL`, `INSUFFICIENT_STOCK`), debita `products.stock`, cria o pedido `awaiting_payment` e propaga `product_category`/`product_description`/`product_image_url` no retorno para `buildOrderItems`; persiste `idempotency_key` e, em corrida no índice único por cliente (`23505`), devolve o pedido existente com `idempotencyReplay: true` sem nova reserva — ADR-0053 / ADR-0070 |
| `attachOrderPaymentInfo(orderId, paymentResult)` | Associa `mp_payment_id`, `mp_payload` e status inicial ao pedido; em aprovação síncrona com metadados financeiros aplica `validateOrderFinancialIntegrity` fail-closed (retendo `pending`/`awaiting_payment` com `financial_mismatch` + `needs_manual_reconciliation` em divergência), grava `paid_at` quando aprovado ou `cancelled_at` e restaura estoque atomicamente uma única vez (`stock_restored = true`) em recusa/cancelamento imediato — ADR-0059 / ADR-0070 |
| `cancelFailedCheckoutOrder(orderId, reason)` | Cancela pedido cujo início no gateway falhou, grava `cancelled_at` e devolve o estoque reservado em transação única (`FOR UPDATE`) — ADR-0059 |
| `getCustomerOrders(customerId)` | Lista pedidos do visitante autenticado (`JOIN products`), normalizando `ticket_url` e `mp_payload` |
| `getCustomerOrderById(orderId, customerId)` | Retorna um pedido específico pertencente ao visitante (`WHERE o.id = $1 AND o.customer_id = $2`) |
| `getAdminOrders({ page, limit, search, paymentStatus, orderStatus, paymentMethod })` | Listagem administrativa paginada com filtros por texto, status de pagamento, status do pedido e meio de pagamento (agrupando `['ticket', 'boleto', 'bolbradesco']` via `ANY($n::text[])` — ADR-0069) |
| `claimOrderForRefund(orderId, { claimedBy, nowMs, ttlMs })` | Reivindica atomicamente sob `SELECT ... FOR UPDATE` o lock lógico `mp_payload.refund_in_progress` (TTL `120 s`), validando existência, `approved` e `mp_payment_id` antes de acionar `refundMercadoPagoOrder` (`REFUND_IN_PROGRESS` em concorrência — ADR-0069) |
| `releaseOrderRefundClaim(orderId, { errorMessage })` | Libera o lock lógico de estorno quando a chamada ao Mercado Pago falha, registrando opcionalmente `last_refund_error`/`last_refund_failed_at` (ADR-0069) |
| `updateAdminOrder(orderId, { orderStatus, trackingCode, refundResult })` | Atualiza rastreio, andamento logístico e/ou consolidação de estorno (`refundResult`, limpando `refund_in_progress`), impondo trava `ORDER_CANCELLED_CANNOT_REOPEN`, gravando `needs_manual_refund` quando aplicável, atualizando `paid_at`/`cancelled_at` e devolvendo estoque uma única vez sob `FOR UPDATE` — ADR-0059 / ADR-0069 |
| `syncOrderPaymentStatus(orderId, paymentDetails)` | Atualiza o pedido a partir da reconciliação ativa (`reconcilePendingOrders`) aplicando validação financeira fail-closed (`validateOrderFinancialIntegrity`: `externalReference`, moeda `BRL`, `totalAmount`/`paidAmount` ±R$ 0,01 — permitindo juros em `credit_card` apenas com `totalAmount` válido), máquina de estados, proteção terminal, preservação do cancelamento administrativo manual (`admin_cancelled_without_api_refund`/`late_approval_without_stock` — `late_approval_ignored`, sem reabrir nem re-reservar estoque) e atualização de `paid_at`/`cancelled_at` (limpando `cancelled_at` em recuperação tardia genuína para `paid`) — ADR-0059 / ADR-0064 / ADR-0070 |
| `processMercadoPagoWebhookEvent({ eventId, eventType, mpPaymentId, mpTransactionId, externalReference, totalAmount, paidAmount, currencyId, paymentStatus, paymentPayload })` | Localiza e trava o pedido **antes** de gravar `event_key` em `payment_webhook_events` (incluindo fallback por `mp_payload.mp_transaction_id` para chargebacks e `externalReference`; se `!current`, responde `{ orderNotFound: true }` sem queimar `event_key` — HTTP `503` retryable), valida integridade financeira fail-closed (`financialMismatch: true` sem promover status nem gravar `mp_payment_id` alheio em divergência), protege `refunded`/`charged_back` contra downgrade, trata aprovação tardia sobre pedido cancelado (sem reabrir cancelamento administrativo manual — ADR-0064), atualiza `paid_at`/`cancelled_at` e devolve estoque de forma idempotente — ADR-0059 / ADR-0069 / ADR-0070 |
| `expireAbandonedOrders({ pixMaxAgeMinutes, ticketMaxAgeMinutes, defaultMaxAgeMinutes, limit, dryRun, now, reconcilePayment, cancelPayment })` | Varre pedidos `awaiting_payment` além de `date_of_expiration` ou TTL por modalidade (`24h` PIX/cartão; `120h` boleto) com paginação por cursor `(created_at, id)` até completar o lote (teto de `20×limit`); reconcilia antes com `reconcilePayment` encaminhando metadados financeiros (retendo `financial_mismatch` em `summary.errors` sem contar em `reconciledToPaidCount`), falha fechado em órfãos sem `mp_payment_id` com gateway ativo (mantendo estoque e gravando `needs_manual_reconciliation`/`stage: 'missing_mp_payment_id'`), cancela no gateway com `cancelPayment` antes de devolver estoque, grava `cancelled_at` e restaura estoque sob `FOR UPDATE` — ADR-0052 / ADR-0059 / ADR-0069 / ADR-0070 |
| `findOrderByIdempotencyKey(customerId, idempotencyKey)` | Busca o pedido já criado para uma chave `X-Idempotency-Key` do checkout, escopada por cliente; base do replay durável quando o cache de `300s` não tem a chave — ADR-0053 |

---

## 6. Subpasta `lib/infra/`

Módulos de infraestrutura: conexão com banco, logging estruturado, cache distribuído e resolução de caminhos de armazenamento.

### 6.1 `lib/infra/db.js`

**Localização:** `/lib/infra/db.js`

**Propósito:** Gerenciamento da conexão com PostgreSQL via `pg.Pool`. Fornece a função `query` principal e utilitários de transação, health check e informações do banco.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `getPool()` | Obtém/cria o pool de conexões (lazy initialization) |
| `query(text, params, options)` | Executa SQL parametrizado. Opções: `log` (query logging em dev), `throwOnError`, `client` (transação). Retry automático (máx. 2) para erros de timeout/rede. Loga `{ code, message, query, duration, attempt }` em erro |
| `transaction(callback)` | Executa callback com BEGIN/COMMIT/ROLLBACK automático. `callback` recebe o `client` |
| `healthCheck()` | Verifica conectividade (`SELECT 1`) |
| `getDatabaseInfo()` | Retorna versão, conexões ativas e tamanho do banco |
| `closeDatabase()` | Fecha o pool e limpa health check timer |
| `resetPool()` | Reseta o pool (uso em testes) — desativa timers, remove listeners, fecha pool antigo |

**Configurações do pool:** `max: 50`, `min: 5`, `idleTimeoutMillis: 60000`, `connectionTimeoutMillis: 15000`. SSL vem de `resolveSslConfig()`/`DATABASE_SSL` (`true`/`1` → `{ rejectUnauthorized: false }`, `false`/`0` → sem SSL, ausente → o driver respeita o `sslmode` da `DATABASE_URL`) — **não** de `NODE_ENV`.

**Mecanismos internos:**
- **Lazy initialization** — pool criado apenas no primeiro uso, garantindo compatibilidade com Jest mocks
- **Health check periódico** — a cada 60s, verifica conectividade e recria o pool em caso de falha. Não inicia em ambiente de teste
- **Handler de erro fatal** — em caso de erro no pool, fecha o pool defeituoso e reseta a referência para recriação na próxima query
- **Pré-aquecimento** — no startup (não em teste), conecta imediatamente na criação do pool (sem `setTimeout`) com `SELECT 1`, garantindo que a primeira conexão já esteja sendo estabelecida antes do primeiro request

**Observações:** Re-exports removidos — importe diretamente dos módulos de origem (`crud.js`, `domain/settings.js`, `domain/audit.js`, `domain/posts.js`). O `max: 50` pode ser alto para ambientes limitados.

---

### 6.2 `lib/infra/logger.js`

**Localização:** `/lib/infra/logger.js`

**Propósito:** Logger estruturado e padronizado para todo o projeto. Níveis hierárquicos configuráveis, saída JSON em produção, correlação via `requestId` e transports plugáveis.

**Exportações:**

| Exportação | Descrição |
|------------|-----------|
| `logger.info(module, message, ...args)` | Log informativo |
| `logger.success(module, message, ...args)` | Log de sucesso (alias de `info` para nível) |
| `logger.warn(module, message, ...args)` | Log de aviso |
| `logger.error(module, message, ...args)` | Log de erro |
| `logger.debug(module, message, ...args)` | Log de debug |
| `setRequestId(id)` | Define `requestId` no contexto assíncrono atual (via `AsyncLocalStorage`) |
| `runWithRequestId(id, fn)` | Executa `fn` com `requestId` no contexto; descartado ao finalizar |

**Níveis configuráveis:** `LOG_LEVEL` aceita `error`, `warn`, `info` ou `debug`. Default por `NODE_ENV`: `error` (teste), `info` (produção), `debug` (desenvolvimento).

**Saída JSON em produção:** Em `NODE_ENV=production`, cada log é linha JSON com `{ timestamp, level, module, message, requestId?, args? }`. Em desenvolvimento/teste, formato legível com emojis (ℹ️ ✅ ⚠️ ❌ 🔍).

**Transports:**
- **Console** — sempre ativo
- **Arquivo** — opcional via `LOG_FILE_PATH`, com rotação simples a 10 MB (renomeia para `.1`)

**Sanitização:** `Error` → `{ name, message, stack }`; objetos circulares tratados via replacer com `WeakSet`; limite de profundidade (10 níveis); funções/símbolos serializados com descrição.

**Observações:** Implementação nativa sem dependências externas (`node:async_hooks`, `node:fs`). Contrato `logger.<method>(module, message, ...args)` preservado para compatibilidade com os consumidores existentes.

---

### 6.3 `lib/infra/redis.js`

**Localização:** `/lib/infra/redis.js`

**Propósito:** Inicialização segura do cliente Redis Upstash com validação de configuração e fallback em memória. Inicialização lazy para evitar duplicidade em contextos separados do Next.js.

**Exportações:**

| Exportação | Descrição |
|------------|-----------|
| `redis` | Sempre `null` — use `getRedisInstance()` |
| `getRedisInstance()` | Retorna instância Redis, inicializando sob demanda (lazy, apenas uma vez) |
| `clearRedisMemoryCache(keyPattern?)` | Limpa o cache em memória de fallback (chave exata, padrão com `*` ou tudo se `keyPattern` for omitido) |
| `closeRedis()` | Encerra a instância Redis ativa (chamando `.quit()` quando disponível), zera o estado singleton (`redisInstance`/`initializationAttempted`) e limpa `memoryCache`, sem disparar inicialização lazy no teardown |
| `redisGet(key)` | Obtém valor — tenta Redis uma única vez; fallback direto em memória |
| `redisSet(key, value, ttlSeconds)` | Salva valor no Redis com fallback em memória |
| `redisSetIfNotExists(key, ttlSeconds)` | Reserva chave de uso único com `SET key '1' EX ttl NX` no Redis (fallback atômico em memória — `ADR-0063`) |
| `redisDel(...keys)` | Deleta chave(s) do Redis e delega a limpeza em memória para `clearRedisMemoryCache` (suporta wildcard) |
| `redisScan(cursor, options)` | Escaneia chaves no Redis (fallback: `['0', []]`) |
| `redisIncr(key)` | Incrementa chave (rate limit) com fallback em memória |
| `redisExpire(key, seconds, nx?)` | Define expiração em chave |
| `redisFlushdb()` | Executa FLUSHDB e limpa cache em memória. Lança erro se Redis falhar |

**Fluxo de inicialização:**
1. `getRedisInstance()` chama `initializeRedis()` silenciosamente (guard `initializationAttempted`)
2. Prioridade 1: `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` — valida URL `https://` e token não ser URL (proteção contra variáveis trocadas)
3. Prioridade 2: `REDIS_URL` — loga aviso que `@upstash/redis` não suporta protocolo `redis://`; usa fallback em memória
4. Sem variáveis — fallback em memória

**Observações:** Cache em memória de fallback com lazy cleanup acima de 1000 entradas. Design tolerante a falhas — o app nunca quebra por indisponibilidade do Redis.

---

### 6.4 `lib/infra/storage.js`

**Localização:** `/lib/infra/storage.js`

**Propósito:** Resolução única dos diretórios de armazenamento de uploads. Centraliza a expressão `path.resolve(process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads'))`, que antes estava duplicada em quatro handlers de `pages/api/` em três formatos diferentes (funções locais, expressão inlined, array inline).

**Exportações:**

| Exportação | Descrição |
|------------|-----------|
| `MAX_UPLOAD_BYTES` | Limite de tamanho de um arquivo enviado — 5MB. Fonte única do valor, usada pelo `maxFileSize` do `formidable` (que interrompe o stream) e pela checagem defensiva pós-parse |
| `uploadsRoot()` | Diretório ativo dos uploads — `UPLOADS_DIR` quando definida, senão `<cwd>/uploads` |
| `legacyUploadsRoot()` | Diretório legado `<cwd>/public/uploads`, mantido apenas como fallback de leitura |
| `uploadRoots()` | `[uploadsRoot(), legacyUploadsRoot()]` — **na ordem de precedência**: ativo primeiro, legado depois. O primeiro diretório com candidato vence |

**Por que o acesso é dinamicamente resolvido:**

`UPLOADS_DIR` é intencionalmente uma variável de ambiente: aponta para o volume persistente no deploy com disco (ver `docs/DEPLOY_proxy_e_IP.md` §10). Filesystem de serverless é efêmero — um redeploy apagaria uploads e backups, o que elimina Vercel e qualquer execução serverless. `UPLOADS_DIR` é o que mantém essa porta aberta.

O Turbopack não resolve `process.env.UPLOADS_DIR` em build time; sem a marcação ele emitiria `Dynamic filesystem access causes tracing of the whole project`. **O aviso não indica defeito:** o `.nft.json` resultante não é consumido por nada — o projeto não define `output: 'standalone'` e o deploy roda `next start` com disco persistente, ou seja, o trace é gerado e nunca lido. Remover o aviso exigiria remover `UPLOADS_DIR`, o que destruiria o suporte a volume persistente.

Por isso a chamada de `path.resolve` em `uploadsRoot()` carrega a marcação `/*turbopackIgnore: true*/`, com comentário no próprio ponto; a escrita em `pages/api/upload-image.js` (`path.join(uploadDir, newFilename)`) carrega a mesma marcação, e o build fica sem avisos.

**Consumidores:**

| Consumidor | Uso |
|------------|-----|
| `pages/api/uploads/[...path].js` | `uploadsRoot()`, `legacyUploadsRoot()` em `findFile()` |
| `pages/api/upload-image.js` | `uploadsRoot()` — destino do upload e do `formidable`; `MAX_UPLOAD_BYTES` — limite de tamanho |
| `pages/api/placeholder-image.js` | `uploadRoots()` — descoberta do filename e resolução do arquivo |
| `pages/api/admin/integrity.js` | `uploadsRoot()`, `legacyUploadsRoot()` — diagnóstico de armazenamento |

**Observações:** Depende apenas de `node:path`. Não faz I/O — devolve caminhos; as chamadas `fs.*` ficam nos handlers. A proteção contra path traversal permanece em `resolveInside()` em `pages/api/uploads/[...path].js`, fora deste módulo.

---

## 7. Subpasta `lib/media/`

Utilitários de extração de IDs de plataformas de mídia.

### 7.1 `lib/media/spotify.js`

**Localização:** `/lib/media/spotify.js`

**Propósito:** Utilidade para extração de IDs do Spotify a partir de URLs.

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `extractSpotifyId(url)` | Extrai ID de track de formatos: `open.spotify.com/track/ID`, `spotify:track:ID`, `open.spotify.com/intl-XX/track/ID`. Retorna `null` se URL inválida |
| `getSpotifyEmbedUrl(url)` | Converte URL para embed (`https://open.spotify.com/embed/track/ID`). Retorna a URL original se não extrair ID |

**Observações:** Usado por `components/Admin/fields/UrlField.js` e `components/Features/Music/MusicCard.js`. Funções puras de manipulação de strings — sem dependências.

---

### 7.2 `lib/media/youtube.js`

**Localização:** `/lib/media/youtube.js`

**Propósito:** Utilidade para extração de IDs do YouTube a partir de URLs.

**Função exportada:**

| Função | Descrição |
|--------|-----------|
| `extractYoutubeId(url)` | Extrai ID de 11 caracteres de formatos: `youtube.com/watch?v=ID`, `youtu.be/ID`, `youtube.com/embed/ID`, `youtube.com/v/ID`, `youtube.com/e/ID`. Retorna `null` se inválida |

**Observações:** Usado por `components/Admin/fields/UrlField.js`, `components/Admin/AdminVideos.js` e `components/Performance/LazyIframe.js`. Função pura sem dependências.

---

## 8. Subpasta `lib/payment/`

Camada de integração com o Checkout Transparente do Mercado Pago (Orders API `/v1/orders`), validação de assinaturas HMAC v2, formatação/validação de pagamentos e reconciliação ativa.

### 8.1 `lib/payment/mercadopago.js`

**Localização:** `/lib/payment/mercadopago.js`

**Propósito:** Cliente servidor para a Orders API `/v1/orders` do Mercado Pago, consulta autoritativa de status, estorno total e validação criptográfica HMAC-SHA256 v2 de webhooks (`ADR-0038` / `ADR-0040` / `ADR-0044` / `ADR-0045`).

**Funções exportadas:**

| Função | Descrição |
|--------|-----------|
| `mapMercadoPagoStatus(rawStatus, rawDetail)` | Normaliza estados da Orders API (`processed`, `action_required` incluindo `pending_challenge` → `'in_process'`, `in_review`, `failed`, `canceled`, `refunded`, `charged_back`, etc.) para os estados internos do pedido (`ADR-0066`, `ADR-0069`) |
| `selectPrimaryOrderPayment(orderData)` | Seleciona a tentativa prioritária em `orderData.transactions.payments` (priorizando `processed`/`approved`/`accredited` sobre tentativas anteriores) |
| `isValidMercadoPagoOrderId(value)` | Valida formato alfanumérico (`3..128` chars, `/^[A-Za-z0-9_-]{3,128}$/`) de IDs da Orders API/chargebacks antes da consulta externa (`ADR-0069`) |
| `createMercadoPagoPayment(params)` | Cria ordem via `POST https://api.mercadopago.com/v1/orders` (PIX, crédito, débito `debelo`/pré-pago ou boleto `id: 'boleto'`) com validação real de nome sem fallback `'Cliente'`/`'Caminhar'` (`cardHolderName` + `logger.warn`), identificação módulo 11 e endereço completo obrigatório no boleto (`400 MP_INVALID_PAYER_DATA`), `X-Idempotency-Key`, `X-meli-session-id`, `items[]` completos (categoria sanitizada, `picture_url` HTTPS pública `<=256` chars e item `shipping` quando `shipping_cost > 0`), antifraude, propagação financeira (`totalAmount`/`paidAmount`/`currencyId`/`externalReference`) e extração segura de URL 3DS `https:` (`ADR-0066`, `ADR-0069`, `ADR-0070`) |
| `fetchMercadoPagoPaymentDetails(paymentId, { eventType })` | Consulta autoritativa em `GET /v1/orders/{id}` ou `/v1/payments/{id}` retornando `paymentStatus`, `rawStatus`, `mpOrderStatus`, `statusDetail`, `externalReference`, `transactionId`, `totalAmount`, `paidAmount`, `currencyId`, `threeDsUrl` e `threeDsCreq` (`https:` estrito); valida `isValidMercadoPagoOrderId` (`400 MP_INVALID_PAYMENT_ID`) e preserva `status`/`statusCode`/`retryAfterSeconds` (`502` em falha de rede) — `ADR-0064`, `ADR-0069`, `ADR-0070` |
| `fetchMercadoPagoChargebackDetails(chargebackId)` | Consulta autoritativa de contestação via `GET /v1/chargebacks/{id}`, retornando `chargebackId`, `orderId`, `paymentIds`, `externalReference`, `rawStatus`, `statusDetail`, `documentationRequired` e `coverageApplied`, preservando `statusCode`/`retryAfterSeconds` (`ADR-0069`) |
| `buildMercadoPagoWebhookManifest({ dataId, requestIdHeader, ts })` | Constrói o manifesto oficial HMAC v2 (`id:<lower>;request-id:...;ts:...;`) omitindo segmentos vazios e compartilhado com `verify-mp-webhook.js` e `check-mp-production-readiness.js` (`ADR-0066`) |
| `verifyMercadoPagoWebhookSignature({ signatureHeader, requestIdHeader, dataId, secret, nowSeconds, maxAgeSeconds })` | Valida manifesto v2 via `buildMercadoPagoWebhookManifest`, hex de `64` chars em `v1`, `timingSafeEqual` e janela anti-replay padrão de `±900s` (`15 min`) |
| `refundMercadoPagoOrder(mpOrderId, { orderId, idempotencyKey })` | Solicita estorno total via `POST /v1/orders/{id}/refund` com `X-Idempotency-Key` e propagação de `Retry-After` em HTTP `429` (emula estorno em pedidos simulados/sandbox locais fora de produção) |
| `cancelMercadoPagoOrder(mpOrderId, { orderId, idempotencyKey })` | Cancela a Order via `POST /v1/orders/{id}/cancel` com `X-Idempotency-Key` determinística; trata `404` e `409 order_already_canceled` de forma idempotente, `401/403` como `MP_AUTH_ERROR`, `429` (`Retry-After`)/`5xx`/rede como `MP_CANCEL_UNAVAILABLE` e demais recusas como `MP_CANCEL_REJECTED` (emula em pedidos `mp_*`/sandbox fora de produção e rejeita pedido simulado em produção com `400 MP_SANDBOX_ORDER_IN_PRODUCTION`) — ADR-0052 / ADR-0064 / ADR-0066 |

---

### 8.2 `lib/payment/payment-status-messages.js`

**Localização:** `/lib/payment/payment-status-messages.js`

**Propósito:** Regras compartilhadas (client + server) de feedback em pt-BR, validação de documentos, valores mínimos e formatação do detalhamento do gateway.

**Exportações:**

| Exportação | Descrição |
|------------|-----------|
| `MIN_PAYMENT_METHOD_AMOUNTS` | Mapa congelado dos valores mínimos por modalidade (`pix: 0.01`, `credit_card: 0.50`, `debit_card: 0.50`, `ticket: 4.00`) |
| `VALID_BR_STATES` | `Set` congelado com as `27` siglas de UF brasileiras válidas para entrega e boleto (`ADR-0069`) |
| `TRANSIENT_PAYMENT_STATUSES` | `Set(['pending', 'in_process', 'authorized'])` compartilhado entre `orders.js`, `reconcile-orders.js`, `pages/checkout/[id].js`, `pages/minha-conta.js` e `pages/api/webhooks/mercadopago.js` (`ADR-0066`, `ADR-0069`) |
| `isDebitCardEnabled(rawFlag)` | Avalia a habilitação comercial de `debit_card` via flag de ambiente (padrão `true`; `'false'` / `'0'` desabilita) |
| `getPaymentFeedback(order)` | Traduz estado, `status_detail` e sinalização `financial_mismatch` (`Pedido #X em verificação`) do pedido para título, descrição, severidade e instruções em pt-BR (para `/checkout/[id]` e `/minha-conta`); `high_risk`/`cc_rejected_high_risk` são resolvidos por `payment_method` (`pix`, `ticket`/`boleto`/`bolbradesco`, cartão e fallback) e inclui detalhes da Orders API (`card_insufficient_amount`, `amount_limit_exceeded`, `invalid_installments`, `invalid_card_token`, `duplicate_payment`, `3ds_challenge_expired`, `cc_rejected_blacklist`, `in_review`, `pending_challenge`) — [ADR-0065](adr/0065-method-aware-mercadopago-rejection-messages.md) / [ADR-0066](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md) / [ADR-0070](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md) |
| `formatCpfCnpj(rawValue)` | Formata string numérica para máscara de CPF ou CNPJ |
| `isValidCpfCnpjDigits(rawValue)` | Valida CPF (11 dígitos) e CNPJ (14 dígitos) pelos dois dígitos verificadores (módulo 11), rejeitando sequências repetidas |
| `normalizeMercadoPagoTicketUrl(rawUrl)` | Converte links Sandbox `/staging/payments/` para `/sandbox/payments/`, preservando links de produção (`/payments/`) |
| `sanitizeExternalHttpsUrl(rawUrl)` | Valida URLs externas de desafio 3DS aceitando estritamente protocolo `https:` (`null` caso contrário — `ADR-0069`) |
| `formatGatewayPaymentDetail(paymentPayload)` | Formata meio e bandeira reais processados no Mercado Pago gravados em `mp_payload` (ex.: `Pré-pago — Elo`, `Boleto bancário` para `boleto`, `Boleto — Pagamento na Lotérica` para `pec`) |

---

### 8.3 `lib/payment/reconcile-orders.js`

**Localização:** `/lib/payment/reconcile-orders.js`

**Propósito:** Reconciliação ativa *pull* de pedidos transitórios (`pending`, `in_process`, `authorized`) contra a API do Mercado Pago (`ADR-0041` / `ADR-0044`).

**Função exportada:**

| Função | Descrição |
|--------|-----------|
| `reconcilePendingOrders(orders, { maxOrders, force, cooldownMs })` | Consulta até `maxOrders` (padrão `5`) pedidos elegíveis usando cooldown em memória (`15s`) e single-flight (`reconcileInflightMap`); permite bypass via `force: true` (`sync=1`/`force=1`), persiste mudanças via `syncOrderPaymentStatus` (propagando `externalReference`, `totalAmount`, `paidAmount`, `currencyId`, `threeDsUrl` → `three_ds_url` e `threeDsCreq` → `three_ds_creq` e não incrementando `syncedCount` quando bloqueado por `financial_mismatch` — ADR-0069 / ADR-0070) e invalida `products:*` apenas quando há restauração efetiva de estoque |

---

## 9. Subpasta `lib/seo/`

### 9.1 `lib/seo/config.js`

**Estado (ADR-0032):** `lib/seo/config` enxugado — restam apenas `siteUrl` e `siteConfig` (usados por `pages/blog/index.js` e fallback do blog). As funções utilitárias mortas foram podadas.


## 10. Subpasta `lib/maintenance/`

Camada de manutenção agendada. Criada em 12/12/2026 ([ADR-0062](adr/0062-order-expiration-scheduler-in-server-process.md)) para tirar a expiração de pedidos abandonados do disparo exclusivamente manual.

### 10.1 `lib/maintenance/expire-orders.js`

**Localização:** `/lib/maintenance/expire-orders.js`

**Responsabilidade:** implementação única de `runExpireAbandonedOrders(options, deps)`, usada pelo CLI [`scripts/maintenance/expire-abandoned-orders.js`](/scripts/maintenance/expire-abandoned-orders.js) (que a reexporta), pelo agendador e pelo endpoint administrativo `PUT /api/admin/orders` (`expire_abandoned`).

- **Advisory lock único (`pg_try_advisory_lock(724001336)`)** em conexão dedicada do pool (`deps.pool || getPool()`): quando o lock está ocupado devolve `{ skipped: true, reason: 'lock_not_acquired' }` sem executar a varredura; se `pg_advisory_unlock` falhar, registra `logger.warn` e descarta a conexão (`client.release(err)`) para não devolver ao pool uma sessão com lock retido. Serializa scheduler, CLI e botão `"Expirar vencidos"`.
- Converte `pixHours`/`ticketHours` em minutos (`defaults` `24 h` / `120 h`, exportados como `DEFAULT_PIX_HOURS`, `DEFAULT_TICKET_HOURS` e `DEFAULT_EXPIRATION_LIMIT`), com `pixMaxAgeMinutes`/`ticketMaxAgeMinutes` (usados pelo admin) tendo precedência quando numéricos positivos; `''`, `null`, `undefined` e valores inválidos caem no default.
- Injeta `fetchMercadoPagoPaymentDetails` (reconciliação) e `cancelMercadoPagoOrder` (cancelamento ativo) **somente** quando existe `MP_ACCESS_TOKEN` e `noReconcile` não foi pedido.
- Invalida `products:*` apenas em execução real (`!dryRun`) quando há `expiredCount > 0 || reconciledTerminalCount > 0` (nunca no dry-run).
- Aceita injeção de dependências (`expireFn`, `invalidateFn`, `reconcileFn`, `cancelFn`, `pool`, `env`) e `options.now` para testes determinísticos.

### 10.2 `lib/maintenance/order-expiration-scheduler.js`

**Localização:** `/lib/maintenance/order-expiration-scheduler.js`

**Responsabilidade:** decidir **se** e **quando** a varredura roda no processo do servidor Next.js e garantir execução única.

- `resolveOrderExpirationSchedulerConfig(env)` — habilita só fora de `NODE_ENV=test` e da fase de build, com `MP_ACCESS_TOKEN` presente e sem `ORDER_EXPIRATION_SCHEDULER=off|false|0|disabled|no`; `ORDER_EXPIRATION_INTERVAL_MS` é limitado a `60 s`–`24 h` (padrão `5 min`) e `ORDER_EXPIRATION_INITIAL_DELAY_MS` a `0`–intervalo (padrão `15 s`). Variáveis vazias (`""`), só espaços, `null`/`undefined` ou não numéricas caem no fallback (`parseOptionalMs`), sem `Number("") === 0`. Devolve `disabledReason` (`disabled_by_env`, `test_environment`, `build_phase`, `missing_mp_token`).
- `runScheduledOrderExpiration({ env, expireFn, now })` — delega a `runExpireAbandonedOrders` (que concentra o advisory lock) e propaga `{ skipped: true, reason }`; registra `logger.info` quando há expirações, reconciliação paga/terminal ou pedidos mantidos em análise, `logger.warn` quando `errorCount > 0` e `logger.debug` nos ciclos sem atividade/ignorados.
- `startOrderExpirationScheduler({ env, sweepFn })` — idempotente por processo (`globalThis` + `Symbol.for('caminhar.orderExpirationScheduler')`), timers com `unref()`, `setTimeout` inicial + `setInterval`, guarda de não sobreposição (`isRunning`) e `stop()` para desligamento/testes.

---

## 11. Resumo Consolidado

### Arquivos por contexto/módulo

| Módulo | Arquivo | Responsabilidade Principal |
|--------|---------|---------------------------|
| **API — Admin** | `api/adminCrudHandler.js` | Factory de handlers CRUD administrativos |
| **API — Helpers** | `api/helpers.js` | Extração de IP e detecção de spoofing |
| **API — Rate Limit** | `api/rate-limit-keys.js` | Mapeamento `ENDPOINT_LIMITS` (45 prefixos), normalização `::ffff:` e extração IPv6-safe |
| **API — Utilitários** | `api/utils.js` | Parse de imagens e `normalizePrice` |
| **Autenticação** | `auth/auth.js` | JWT, bcrypt, cookies, refresh tokens, login com rate limit |
| **Autenticação** | `auth/customer-auth.js` | Sessão JWT (`HS256`, `1h`, `scope: 'customer'`), refresh token opaco/hash (`customerRefreshToken`, `30d`, `Strict`) e desafio `customerGoogleNonce` (`Strict`, `900s`) |
| **Autenticação** | `auth/google-id-token.js` | Verificação local `RS256` de ID tokens do Google via JWKS com cache, single-flight, cooldown e `expectedNonce` (`ADR-0042` / `ADR-0063`) |
| **Cache** | `cache/cache.js` | Cache multi-nível (memória + Redis), rate limit e trava atômica de uso único (`claimOneTimeKey`) |
| **CRUD Genérico** | `crud/crud.js` | Operações SQL genéricas parametrizadas com validação de schema |
| **Domínio** | `domain/audit.js` | Log de auditoria |
| **Domínio** | `domain/images.js` | Metadados de imagens |
| **Domínio** | `domain/musicas.js` | CRUD de músicas |
| **Domínio** | `domain/permissions.js` | Lista imutável de permissões de cargos |
| **Domínio** | `domain/posts.js` | CRUD de posts com full-text search |
| **Domínio** | `domain/products.js` | CRUD de produtos (`external`/`internal`) com isolamento `expectedModality` e formatação de moeda |
| **Domínio** | `domain/query-schemas.js` | Schemas Zod de query string (paginação e busca) |
| **Domínio** | `domain/settings.js` | Configurações dinâmicas do sistema |
| **Domínio** | `domain/shared-pagination.js` | Paginação genérica com busca e SELECT otimizado |
| **Domínio** | `domain/videos.js` | CRUD de vídeos com reordenação |
| **Domínio** | `domain/customers.js` | Cadastro, login, vínculo OIDC Google resiliente a `23505`, flags seguras `google_linked`/`has_password`, perfil e `customer_refresh_tokens` |
| **Domínio** | `domain/orders.js` | Pedidos internos, reserva `FOR UPDATE`, webhook idempotente, idempotência durável do checkout, estorno opt-in e expiração com cancelamento ativo (`expireAbandonedOrders`) |
| **Infra** | `infra/db.js` | Pool PostgreSQL + query + transações + health check |
| **Infra** | `infra/logger.js` | Logger estruturado (níveis, JSON, requestId, transports) |
| **Infra** | `infra/redis.js` | Cliente Redis Upstash com fallback em memória e trava atômica `redisSetIfNotExists` |
| **Infra** | `infra/storage.js` | Resolução única dos diretórios de upload (ativo + legado) |
| **Mídia** | `media/spotify.js` | Extração de IDs do Spotify |
| **Mídia** | `media/youtube.js` | Extração de IDs do YouTube |
| **Manutenção** | `maintenance/expire-orders.js` | Execução compartilhada de `expireAbandonedOrders` (CLI, `/admin` e agendador), com reconciliação/cancelamento MP só com token e invalidação de `products:*` apenas em expiração real |
| **Manutenção** | `maintenance/order-expiration-scheduler.js` | Agendador in-process (`instrumentation.js`): cadência configurável, `pg_try_advisory_lock`, execução única por processo e fail-closed sem `MP_ACCESS_TOKEN` (ADR-0062) |
| **Pagamento** | `payment/mercadopago.js` | Integração Orders API (`/v1/orders`), HMAC v2 anti-replay (`±900s`), estorno (`refundMercadoPagoOrder`) e cancelamento (`cancelMercadoPagoOrder`) |
| **Pagamento** | `payment/payment-status-messages.js` | Mensagens pt-BR sensíveis ao meio (`high_risk`/`cc_rejected_high_risk`), validação CPF/CNPJ módulo 11, flag `debit_card`, normalização `ticket_url` e `formatGatewayPaymentDetail` |
| **Pagamento** | `payment/reconcile-orders.js` | Reconciliação ativa com cooldown `15s` e deduplicação single-flight |
| **SEO** | `lib/seo/config.js` | Configurações de SEO (`siteUrl`/`siteConfig`). Funções utilitárias podadas em ADR-0032. |

### Fluxos de dependência principais

```
pages/api/ → lib/api/adminCrudHandler.js → lib/api/helpers.js, lib/auth/auth.js, lib/domain/audit.js, lib/cache/cache.js, lib/infra/db.js, lib/infra/logger.js
pages/api/admin/rate-limit.js → lib/api/rate-limit-keys.js, lib/infra/redis.js, lib/api/helpers.js, lib/infra/logger.js
pages/api/ → lib/domain/*.js → lib/crud/crud.js, lib/infra/db.js, lib/domain/shared-pagination.js
lib/domain/*.js → lib/crud/crud.js → lib/infra/db.js
lib/api/*.js → lib/infra/logger.js, lib/infra/db.js, lib/auth/auth.js, lib/cache/cache.js
pages/api/{uploads/[...path],upload-image,placeholder-image,admin/integrity}.js → lib/infra/storage.js
pages/api/customer/auth.js → lib/auth/customer-auth.js, lib/auth/google-id-token.js, lib/domain/customers.js, lib/cache/cache.js, lib/infra/logger.js
pages/api/{checkout,webhooks/mercadopago,customer/orders,admin/orders}.js → lib/payment/*.js, lib/domain/orders.js
instrumentation.js → lib/maintenance/order-expiration-scheduler.js → lib/maintenance/expire-orders.js → lib/domain/orders.js, lib/payment/mercadopago.js, lib/cache/cache.js
lib/maintenance/order-expiration-scheduler.js → lib/infra/db.js (advisory lock), lib/infra/logger.js
scripts/maintenance/expire-abandoned-orders.js → lib/maintenance/expire-orders.js
lib/cache/cache.js → lib/infra/redis.js, lib/infra/logger.js
```

> **Nota (correção 15/10/2026):** a linha `pages/api/ → lib/api/middleware.js → lib/auth/auth.js, lib/cache/cache.js, lib/api/response.js` foi removida deste grafo porque não existe no código atual — e o próprio `lib/api/middleware.js` (com `index.js`, `errors.js`, `response.js` e `validate.js`) foi removido do repositório em 15/10/2026. O `withAuth` usado pelas rotas de produção vem de `lib/auth/auth.js` via `lib/api/adminCrudHandler.js`.