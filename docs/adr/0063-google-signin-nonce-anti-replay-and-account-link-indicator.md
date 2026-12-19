# ADR-0063: Nonce anti-replay no Google Sign-In, indicador de conta vinculada e diagnóstico operacional de ambiente (H1/H4/H6 + ML_ACCESS_TOKEN)

- **Status:** Aceito
- **Data:** 2026-12-17
- **Decisores:** Equipe Caminhar com Deus
- **Relacionados:** [ADR-0028](0028-importacao-mercado-livre-preview-e-preco-positivo.md), [ADR-0042](0042-google-id-token-local-jwks-verification.md), [ADR-0046](0046-customer-refresh-tokens-activation-and-revocation.md), [melhoria_google.md](../melhoria_google.md), [melhoria_agente.md](../melhoria_agente.md), [DEPLOY_proxy_e_IP.md](../DEPLOY_proxy_e_IP.md)

> Status possíveis: Proposto | Aceito | Rejeitado | Obsoleto | Substituído por ADR-NNNN

## Contexto

O acompanhamento pós-Ciclo 6 mantinha quatro pendências herdadas em torno da integração Google Sign-In (`H1`, `H4`, `H6`, documentadas desde [`docs/melhoria_google.md`](../melhoria_google.md)) e da variável opcional `ML_ACCESS_TOKEN` ([ADR-0028](0028-importacao-mercado-livre-preview-e-preco-positivo.md)). O confronto direto entre a documentação e o código/testes em `17/12/2026` confirmou lacunas técnicas acionáveis ao lado de etapas estritamente externas:

1. **`H1` — Ausência de desafio `nonce` anti-replay no GIS (`RS256`):** [`pages/entrar.js`](../../pages/entrar.js) inicializava `google.accounts.id.initialize` sem `nonce`, e [`lib/auth/google-id-token.js`](../../lib/auth/google-id-token.js) / [`pages/api/customer/auth.js`](../../pages/api/customer/auth.js) não vinculavam o ID token a um desafio efêmero por sessão nem bloqueavam a reutilização do mesmo ID token dentro da janela de validade `exp`.
2. **`H4` — Divergência factual em [`scripts/check-env.js`](../../scripts/check-env.js) e checklist de go-live:** `validateGoogleEnv` alertava incorretamente que definir `NEXT_PUBLIC_GOOGLE_CLIENT_ID` sem `GOOGLE_CLIENT_ID` faria a verificação falhar com `GOOGLE_NOT_CONFIGURED`, contradizendo o fallback real de `lib/auth/google-id-token.js` e `pages/api/customer/auth.js`. Faltavam também validações de sufixo `.apps.googleusercontent.com` e de `SITE_URL` HTTPS em produção, além do checklist formal pós-deploy em [`docs/DEPLOY_proxy_e_IP.md`](../DEPLOY_proxy_e_IP.md) §8 (permanecendo externos o acesso ao Google Cloud Console e o smoke produtivo por inexistência de domínio em produção conforme §0).
3. **`H6` — Falta de indicação para contas com `password_hash = NULL`:** `sanitizeCustomer` em [`lib/domain/customers.js`](../../lib/domain/customers.js) omitia qualquer sinalização de método de vínculo, deixando o visitante sem indicação em [`pages/minha-conta.js`](../../pages/minha-conta.js) de que a conta foi vinculada ao Google sem senha local. No login convencional, a mensagem genérica `'E-mail ou senha incorretos.'` já protege contra enumeração de contas.
4. **`ML_ACCESS_TOKEN` — Higiene de ambiente, testes e tratamento de token expirado:** [`pages/api/admin/fetch-ml.js`](../../pages/api/admin/fetch-ml.js) tinha comentário obsoleto de antes da implementação do preview HTML, não curto-circuitava de imediato quando `/items` ou `/products` devolviam `401`/`403` (continuando para os demais códigos `MLB` com o mesmo token inválido) nem protegia explicitamente `plain_text || ''` nas descrições; `ML_ACCESS_TOKEN` também faltava em `VARS_TO_CLEAN` ([`tests/setup-env.js`](../../tests/setup-env.js)) e em [`.env.example`](../../.env.example).

Restrições do projeto: não adicionar novas rotas em `pages/api/` nem novos prefixos em `lib/api/rate-limit-keys.js` (guardados por `tests/unit/scripts/bench-ground-truth.test.js` e `tests/unit/tests-hygiene/rate-limit-keys.test.js`), preservar a assinatura padrão `{ googleSub, email, name }` de `verifyGoogleIdToken(credential)` e respeitar os tetos de [`AGENTS.md`](../../AGENTS.md) e dos documentos de arquitetura.

## Decisão

Implementar o fechamento acionável completo nos quatro eixos mantendo 100% da superfície de rotas existente:

1. **Desafio `nonce` criptográfico e bloqueio atômico de replay (`H1`):**
   - [`lib/infra/redis.js`](../../lib/infra/redis.js) passa a exportar `redisSetIfNotExists(key, ttlSeconds)` (`SET key '1' EX safeTtl NX` no Redis Upstash, com fallback atômico em memória local).
   - [`lib/cache/cache.js`](../../lib/cache/cache.js) expõe `claimOneTimeKey(key, ttlSeconds)` e `isOneTimeKeyClaimed(key)` sobre `redisSetIfNotExists`/`redisGet` (compartilhando o fallback em memória sem adicionar novo prefixo de rate limit).
   - [`lib/auth/customer-auth.js`](../../lib/auth/customer-auth.js) define o cookie `customerGoogleNonce` (`HttpOnly; SameSite=Strict; Path=/api/customer/auth; Max-Age=900`, com `Secure` em `NODE_ENV === 'production'`), contendo `32` bytes aleatórios em hex (`64` chars), e exporta `generateCustomerGoogleNonce`, `hashCustomerGoogleNonce` (SHA-256 enviado como `nonce` ao GIS), `setCustomerGoogleNonceCookie`, `clearCustomerGoogleNonceCookie` e `getCustomerGoogleNonceCookie`.
   - [`lib/auth/google-id-token.js`](../../lib/auth/google-id-token.js) passa a aceitar o parâmetro opcional `verifyGoogleIdToken(credential, { expectedNonce } = {})`: quando `expectedNonce` é informado, valida presença de `decoded.nonce` e igualdade em tempo constante via `crypto.timingSafeEqual` (`GOOGLE_NONCE_MISSING` / `GOOGLE_NONCE_MISMATCH`), preservando o retorno `{ googleSub, email, name }`.
   - [`pages/api/customer/auth.js`](../../pages/api/customer/auth.js) reutiliza o endpoint `GET` sob query `?googleNonce=1` (e `?refreshNonce=1`) para emitir/reaproveitar o desafio enquanto não autenticado e não consumido (`GOOGLE_NONCE_REPLAY_TTL_SECONDS = 3600` sob chave `google_nonce_used:<hash>`). No `POST action='google'` com `credential`: verifica primeiro `hasClientId` (`GOOGLE_NOT_CONFIGURED` antes de exigir cookie), valida o cookie `customerGoogleNonce` e `expectedNonce` via `verifyGoogleIdToken`, reivindica `claimOneTimeKey` somente após assinatura/claims válidas (lançando `GOOGLE_NONCE_REPLAY` se já usado) e limpa o cookie `customerGoogleNonce` uma única vez ao consumir ou em falhas não-`503` — preservando o cookie quando o endpoint JWKS responder `503` (`GOOGLE_UPSTREAM_UNAVAILABLE`).
   - [`pages/entrar.js`](../../pages/entrar.js) carrega `fetchGoogleNonce()` (`/api/customer/auth?googleNonce=1`, `cache: 'no-store'`) em paralelo ao script GIS, passa `nonce` em `googleId.initialize`, redireciona caso a sessão já esteja autenticada e solicita novo `nonce` incrementando `googleRetryCount` quando o `POST` falhar com status distinto de `503` e `429`.

2. **Alinhamento ambiental do Google Sign-In (`H4`):**
   - `validateGoogleEnv` em [`scripts/check-env.js`](../../scripts/check-env.js) corrige a mensagem para `NEXT_PUBLIC_GOOGLE_CLIENT_ID` sem `GOOGLE_CLIENT_ID` (esclarecendo o fallback ativo no backend e recomendando paridade explícita) e passa a emitir avisos sem vazar IDs literais quando um Client ID não termina em `.apps.googleusercontent.com` ou quando `SITE_URL` não usa `https://` em `NODE_ENV=production` com Google Sign-In ativo.
   - [`docs/DEPLOY_proxy_e_IP.md`](../DEPLOY_proxy_e_IP.md) §8 incorpora os itens `9`–`12` de go-live (Google Cloud Console, rebuild após definir `NEXT_PUBLIC_*`, `NODE_ENV=production npm run check-env` e smoke manual pós-deploy).

3. **Transparência segura de vínculo na conta (`H6`):**
   - `sanitizeCustomer` em [`lib/domain/customers.js`](../../lib/domain/customers.js) inclui apenas os booleanos derivados `google_linked: Boolean(row.google_id)` e `has_password: Boolean(row.password_hash)`, mantendo `google_id` e `password_hash` fora da resposta JSON.
   - [`pages/minha-conta.js`](../../pages/minha-conta.js) e [`pages/styles/CustomerPages.module.css`](../../pages/styles/CustomerPages.module.css) ([`design-system/pages/customer.md`](../../design-system/pages/customer.md)) exibem `.accountMethodRow` com o selo `.badgeInfo` `"Conta vinculada ao Google"` quando `customer.google_linked` é verdadeiro e `.accountMethodHint` orientando o uso de `"Continuar com o Google"` quando `!customer.has_password`. A resposta `'E-mail ou senha incorretos.'` no `POST action='login'` permanece inalterada (anti-enumeração).

4. **Isolamento, documentação e fallback imediato de `ML_ACCESS_TOKEN`:**
   - [`tests/setup-env.js`](../../tests/setup-env.js) inclui `'ML_ACCESS_TOKEN'` em `VARS_TO_CLEAN`, evitando contaminação dos testes unitários/integração por variáveis do shell local.
   - [`.env.example`](../../.env.example) documenta `ML_ACCESS_TOKEN=""` (comportamento sem token vs. token de 6 h), levando o template a `28` variáveis (`4` obrigatórias + `24` opcionais).
   - [`pages/api/admin/fetch-ml.js`](../../pages/api/admin/fetch-ml.js) corrige o comentário obsoleto de L14, registra `logger.warn` seguro via `warnRejectedMlToken(status)` (sem expor o valor do token) e interrompe imediatamente o loop da API oficial ao receber HTTP `401` ou `403` em `/items` ou `/products`, seguindo direto ao fallback de preview HTML; nas leituras de descrição (`/items/{id}/description`), normaliza `(await descRes.json())?.plain_text || ''`.

## Alternativas consideradas

- **Criar rota separada `/api/customer/google-nonce.js` (H1):** descartada por ampliar desnecessariamente a superfície pública de API, exigir novo registro de rate limit e alterar o contrato monitorado por `bench-ground-truth.test.js`. Reaproveitar `GET /api/customer/auth?googleNonce=1` sob o limite existente `api:customer:session` (`120 req/min`) resolve com segurança e zero novas rotas.
- **Alterar a mensagem de erro de senha no login para expor que a conta é só Google (H6):** descartada por introduzir enumeração de contas e provedores via formulário de login (`POST /api/customer/auth`). A informação é exibida apenas ao usuário já autenticado em `/minha-conta`.
- **Implementar criação/redefinição de senha para contas Google-only (H6):** adiada como decisão de produto separada para não misturar escopo nem abrir novos fluxos de e-mail transacional ou captura de credenciais sem especificação prévia.
- **Persistir cache negativo ou renovação automática OAuth do Mercado Livre:** descartada por ausência de aplicativo OAuth registrado no Mercado Livre (`ML_ACCESS_TOKEN` tem validade de `6h` emitida externamente; sem ele o preview HTML já opera como fallback previsto pelo [ADR-0028](0028-importacao-mercado-livre-preview-e-preco-positivo.md)).

## Consequências

### Positivas

- Elimina replay de ID tokens Google no servidor combinando assinatura de desafio (`SHA-256` em `nonce` + cookie `HttpOnly`/`Strict`) e reivindicação atômica de uso único no Redis/fallback em memória (`google_nonce_used:<hash>`).
- Corrige informação enganosa em `validateGoogleEnv` e amplia proteções preventivas para sufixo de Client ID e HTTPS em produção sem vazar identificadores nos logs.
- Esclarece na UI do visitante autenticado o vínculo com o Google sem enfraquecer a política anti-enumeração do login.
- Evita tentativas repetidas e inúteis contra a API do Mercado Livre com token expirado (`401`/`403`), garante ambiente limpo no Jest (`setup-env.js`) e documenta oficialmente `ML_ACCESS_TOKEN` no `.env.example`.

### Negativas e riscos

- **Single-instance fallback do anti-replay:** sem Upstash Redis configurado (`UPSTASH_REDIS_REST_*`), `claimOneTimeKey` usa `memoryCache` local por processo; em implantação multi-instância de produção é necessário habilitar Upstash Redis para compartilhamento global de `google_nonce_used:<hash>`.
- **Dependências estritamente externas mantidas em aberto:** publicação da tela OAuth e origens HTTPS no Google Cloud Console + smoke manual pós-deploy em domínio produtivo (`H4`), eventual decisão futura de fluxo de senha em contas Google (`H6`) e criação de aplicativo/renovação automática OAuth do Mercado Livre (`ML_ACCESS_TOKEN`).

## Revisão

Reavaliar esta decisão quando:
1. O projeto ganhar domínio HTTPS de produção e executar os itens `9`–`12` de [`docs/DEPLOY_proxy_e_IP.md`](../DEPLOY_proxy_e_IP.md) §8 (`H4`);
2. O dono decidir oferecer definição/redefinição de senha para contas vinculadas exclusivamente ao Google (`H6`); ou
3. Houver aplicativo OAuth oficial do Mercado Livre com refresh token persistido (`ML_ACCESS_TOKEN`).
