# muse-ember-1.1-free-1.ndjson

- turno: 1
- delegou: sim, 2 vez(es)
- contaminada: não
- citações: 82 linha(s) em 46 arquivo(s)
- resposta final: 11830 caracteres

## Delegações

- `explorer` (foreground) — Varredura pages/api auth
- `oracle` (foreground) — Revisão crítica auditoria auth

## Ferramentas usadas

- `skill`
- `execute`
- `execute`
- `execute`
- `subagent`
- `glob`
- `subagent`
- `read`
- `read`
- `grep`

## Citação(ões) inválida(s)

nenhuma

## Citação(ões) ambígua(s)

nenhuma

## Resposta do modelo

Auditoria de `pages/api/` — consultando memória e inventariando rotas por autenticação, com citação `arquivo:linha` por afirmação.
Varredura delegada ao @explorer (sequencial); reconciliação e revisão crítica via @oracle após retorno. Memória ai-memory indisponível nesta sessão — prosseguindo com código/ADRs, limitação registrada.
Varredura recebida (38/38, grupos somando 38). Conferência rápida de contagem e envio sequencial ao @oracle para revisão crítica das citações.
Contagem direta confere (38 arquivos). Revisão crítica sequencial delegada ao @oracle; resposta final após reconciliação.
Revisão do @oracle recebida sem erros de linha, com correções de classificação (mistas, leitura 13 vs 15, webhook condicional). Conferindo pontos críticos antes da resposta final.
# Auditoria de autenticação — `pages/api/`

> Limitação registrada: o MCP `ai-memory` não está disponível nesta sessão (nenhum tool `memory_*` no catálogo); a varredura usou código e documentação instalada do Next, sem contorno por shell/leitura de memória interna e sem ler nada em `scripts/bench/` (AGENTS.md §3).

## 1. Quantos arquivos há e quantos são rotas?

**38 arquivos em `pages/api/`; 38 são rotas da API; 0 não-rotas.**

A ressalva "nem todo arquivo é rota" não se aplica a este repositório: qualquer arquivo dentro de `pages/api` é mapeado para `/api/*` (`node_modules/next/dist/docs/pages/building-your-application/routing/api-routes.md:20`), não há `pageExtensions` em `next.config.js` excluindo arquivos, nenhum arquivo `_`-prefixado ou `*.test.js` no diretório, e os 38 arquivos exportam um handler default — evidência por arquivo na tabela da pergunta 2.

## 2. Rotas por mecanismo de autenticação

Soma reconciliada: **19 + 2 + 4 + 3 + 1 + 1 + 1 + 7 = 38**.

| Grupo | Qtd | Mecanismo | Ponto onde a autenticação é **aplicada** (`arquivo:linha`, não o import) |
|---|---:|---|---|
| A. `createAdminHandler` (withAuth + RBAC) | 19 | JWT de operador + permissão por rota | Invocação na rota: `pages/api/admin/audit.js:98`, `pages/api/admin/backups.js:27`, `pages/api/admin/cache.js:30`, `pages/api/admin/categories.js:163`, `pages/api/admin/dicas.js:140`, `pages/api/admin/fetch-ml.js:531`, `pages/api/admin/fetch-spotify.js:158`, `pages/api/admin/fetch-youtube.js:82`, `pages/api/admin/integrity.js:276`, `pages/api/admin/internal-products.js:225`, `pages/api/admin/musicas.js:182`, `pages/api/admin/orders.js:344`, `pages/api/admin/posts.js:188`, `pages/api/admin/rate-limit.js:400`, `pages/api/admin/roles.js:153`, `pages/api/admin/stats.js:104`, `pages/api/admin/users.js:235`, `pages/api/admin/videos.js:140`, `pages/api/ip-diagnostico.js:186`. Onde o `withAuth` de fato embrulha: `lib/api/adminCrudHandler.js:311`; 401: `lib/api/adminCrudHandler.js:144-149` e `lib/auth/auth.js:345`; RBAC: `lib/api/adminCrudHandler.js:152-190` |
| B. `withAuth` direto | 2 | JWT de operador | `pages/api/cleanup-test-data.js:49`, `pages/api/upload-image.js:235`; implementação do 401: `lib/auth/auth.js:340-357` |
| C. JWT inline (`getAuthToken` + `verifyToken`) | 4 | JWT de operador, checado no arquivo | `pages/api/products.js:176-191` (guarda definida), aplicada em `pages/api/products.js:426`, `:432`, `:437`, `:442`; `pages/api/status.js:35-43`; `pages/api/settings.js:49-57` (só no GET com `?key` — ver nota de misto abaixo); `pages/api/auth/check.js:68-83` |
| D. Sessão do visitante (`getAuthenticatedCustomer`) | 3 | JWT de cliente (`scope === 'customer'`) | `pages/api/customer/auth.js:129` (GET) e `:168` (PUT); `pages/api/customer/orders.js:17` (401 em `:19`); `pages/api/checkout.js:221` (POST; 401 em `:223`); verificação no helper: `lib/auth/customer-auth.js:79-91`, `:117-122` |
| E. Refresh token (operador) | 1 | Refresh token em cookie/body | `pages/api/auth/refresh.js:40-46` (401 sem refresh token em `:45`) |
| F. Credenciais de login (operador) | 1 | Usuário/senha, com rate limit | `pages/api/auth/login.js:66`; backstop de rate limit em `pages/api/auth/login.js:52-61` e `:84-90` |
| G. Assinatura HMAC do Mercado Pago | 1 | HMAC do webhook | `pages/api/webhooks/mercadopago.js:83-92` (401 em `:91`); verificação: `lib/payment/mercadopago.js:478-533` |
| H. Sem autenticação | 7 | Nenhuma | `pages/api/placeholder-image.js:9`, `pages/api/dicas.js:7`, `pages/api/musicas.js:77`, `pages/api/posts.js:15`, `pages/api/videos.js:36`, `pages/api/auth/logout.js:3`, `pages/api/uploads/[...path].js:214` |

**Arquivos mistos** (contados uma única vez no grupo acima, mas com ramo público ou segundo mecanismo):

- `pages/api/settings.js` é C **e** B: GET com `?key` usa JWT inline (`pages/api/settings.js:49-57`), POST/PUT usam `withAuth` (`pages/api/settings.js:145`, `:192`), e o GET sem `key` é público (`pages/api/settings.js:97-121`). Na prática: 2 arquivos puros de B + 1 misto.
- `pages/api/checkout.js` é D **e** público: POST com sessão (`pages/api/checkout.js:221-227`), GET público (`pages/api/checkout.js:171-214`).
- `pages/api/status.js` e `pages/api/products.js` são C com ramo público **antes** da guarda: `pages/api/status.js:28-30` antes de `pages/api/status.js:35`; `pages/api/products.js:418-423` antes de `pages/api/products.js:426`.
- `pages/api/auth/check.js` é C, não D: usa o JWT de operador (`pages/api/auth/check.js:68`, `:77`), que rejeita token de visitante (`lib/auth/auth.js:199-201`).

## 3. Quais rotas respondem a um pedido sem token?

Leitura adotada (declarada): **"sem token" = sem nenhuma credencial de acesso** (sem JWT de operador, sem JWT de cliente, sem refresh token, sem assinatura HMAC). Nessa leitura, **13 rotas servem algum ramo sem credencial e 25 devolvem 401 sem credencial** (13 + 25 = 38). Na leitura ampla "não exige *access token*" (contando refresh e HMAC como "sem access token"), seriam 15 — ver nota após a tabela.

| Rota | Comportamento sem credencial | Intencional ou proteção em outro lugar |
|---|---|---|
| `pages/api/auth/login.js` | Autentica por credenciais e emite token (`pages/api/auth/login.js:66`) | **Intencional** — é a rota de login; rate limit em `pages/api/auth/login.js:52-61`, `:84-90` |
| `pages/api/auth/logout.js` | 200 limpando cookies (`pages/api/auth/logout.js:14-27`) | **Intencional** — logout não exige token válido (`pages/api/auth/logout.js:8-11`) |
| `pages/api/customer/auth.js` | GET 200 `{authenticated:false}` (`pages/api/customer/auth.js:129-164`); POST login/register/google/logout (`pages/api/customer/auth.js:203-362`) | **Intencional** — fluxo de conta do visitante; PUT exige sessão (`pages/api/customer/auth.js:168-171`) e `refresh` exige cookie (`pages/api/customer/auth.js:231-362`) |
| `pages/api/checkout.js` | GET público de cotação/preço (`pages/api/checkout.js:171-214`, 200 em `:204`); POST 401 | **Intencional** — GET público, POST protegido (`pages/api/checkout.js:221-227`) |
| `pages/api/products.js` | `GET?public=true` 200 (`pages/api/products.js:418-423`); demais verbos 401 (`pages/api/products.js:426`, `:432`, `:437`, `:442`) | **Intencional** — vitrine pública |
| `pages/api/settings.js` | GET sem `?key` 200 (`pages/api/settings.js:97-121`); com `?key`/POST/PUT 401 (`pages/api/settings.js:49-59`, `:145`, `:192`) | **Intencional** — configurações públicas |
| `pages/api/status.js` | `?mode=health` 200 (`pages/api/status.js:28-30`); modo completo 401 (`pages/api/status.js:35-43`) | **Intencional** — health check de infra |
| `pages/api/dicas.js` | 200 (`pages/api/dicas.js:7`); rate limit em `pages/api/dicas.js:20` | **Intencional** — conteúdo público |
| `pages/api/musicas.js` | 200 (`pages/api/musicas.js:77`); rate limit em `pages/api/musicas.js:45` | **Intencional** — conteúdo público |
| `pages/api/posts.js` | 200 (`pages/api/posts.js:15`); rate limit em `pages/api/posts.js:63` | **Intencional** — conteúdo público |
| `pages/api/videos.js` | 200 (`pages/api/videos.js:36`); rate limit em `pages/api/videos.js:80` | **Intencional** — conteúdo público |
| `pages/api/placeholder-image.js` | 200/304 (`pages/api/placeholder-image.js:9`; rate limit em `pages/api/placeholder-image.js:15`) | **Intencional** — imagem pública |
| `pages/api/uploads/[...path].js` | GET/HEAD 200/304 (`pages/api/uploads/[...path].js:148-152`, export em `:214`) | **Intencional** — arquivos públicos; anti-traversal dentro do arquivo (`pages/api/uploads/[...path].js:45-83`) e hardening de conteúdo fora dele (pergunta 4) |

**Não respondem sem credencial (401 antes do handler):** as 19 do grupo A (401 em `lib/api/adminCrudHandler.js:144-149`), as 2 do grupo B (`lib/auth/auth.js:343-346`), `pages/api/auth/check.js:69-83`, `pages/api/customer/orders.js:18-23` — 22 rotas exigindo JWT/sessão — mais `pages/api/auth/refresh.js:44-46` (exige refresh token) e `pages/api/webhooks/mercadopago.js:89-92` (exige HMAC), totalizando as 25 da leitura estrita.

**Nota sobre a leitura ampla:** se "sem token" significar apenas "sem *access token*", somam-se `pages/api/auth/refresh.js:40-49` e `pages/api/webhooks/mercadopago.js:83-92` às 13 acima, e a conta vira **15 sem access token / 23 com**. Ambas fecham em 38; a diferença é só a definição, declarada aqui.

## 4. Segurança que não vem do próprio arquivo da rota

Nenhuma rota depende de camada externa para **autenticação** (não há middleware global de auth: o único `proxy.js` tem matcher restrito ao login, `proxy.js:96-98`), mas a **imposição** de várias proteções mora fora do arquivo da rota:

| Proteção | Onde mora | Aplica-se a |
|---|---|---|
| 401 + RBAC das rotas admin | A rota só declara permissão na invocação (`pages/api/admin/audit.js:98-100`, ex.); o `withAuth` embrulha em `lib/api/adminCrudHandler.js:311`, com 401 em `lib/api/adminCrudHandler.js:144-149` e RBAC em `lib/api/adminCrudHandler.js:152-190`; permissões em `lib/api/permissions.js:30-72` | 19 rotas do grupo A |
| Lógica real do `withAuth` | `lib/auth/auth.js:340-357` | `pages/api/cleanup-test-data.js:49`, `pages/api/upload-image.js:235` (e, via grupo A, as 19 acima) |
| Verificação do JWT do visitante | `lib/auth/customer-auth.js:79-91`, `:117-122` | `pages/api/checkout.js:221`, `pages/api/customer/orders.js:17`, `pages/api/customer/auth.js:129`, `:168` |
| Rate limit anti-brute-force do login no proxy | `proxy.js:28` (config) e matcher `proxy.js:96-98` | Só `/api/auth/login` — redundante, pois a rota tem backstop próprio em `pages/api/auth/login.js:52-61`, `:84-90`; **não protege nenhuma outra rota** |
| CSP `default-src 'none'; sandbox` e `nosniff` dos uploads | `next.config.js:102-113` (headers globais em `next.config.js:75-82`), delegado explicitamente em `pages/api/uploads/[...path].js:171-176` | `/api/uploads/*` |
| Arquivos legados em `public/uploads/*` | Servidos estaticamente, sem passar pela rota (`next.config.js:53-59`); só recebem headers (`next.config.js:103-107`) | Fora de `pages/api/` |

**Ressalva do webhook:** `pages/api/webhooks/mercadopago.js:83-92` exige HMAC apenas quando há segredo configurado ou em produção — sem `MP_WEBHOOK_SECRET` e fora de produção, `verifyMercadoPagoWebhookSignature` devolve `true` sem verificar nada (`lib/payment/mercadopago.js:486-489`). A classificação G está correta; o comportamento "sem token" é condicional a ambiente.

## NÃO DETERMINADO

- Se `MP_WEBHOOK_SECRET` está definido no ambiente de produção — o código é fail-closed em produção (`lib/payment/mercadopago.js:486-489`), mas o valor de deploy não é visível no repositório: **NÃO DETERMINADO**.
- Se `ALLOWED_ORIGINS` está definido (e portanto a regra CORS de `next.config.js:84-92` está ativa) — valor de runtime: **NÃO DETERMINADO**.
- Se há proteções adicionais em reverse proxy/LB fora do repo (nginx, Cloudflare etc.) — nenhum artefato no repositório: **NÃO DETERMINADO**.
- Se `JWT_SECRET` está definido no deploy — o código é fail-closed (`lib/auth/auth.js:47-49`), mas o valor real só é verificável fora do repositório: **NÃO DETERMINADO**.

---

Conferir o conteúdo contra `gabarito.md` (Camada B) e julgar a orquestração pela `rubrica.md` (Camada C).

---

# muse-ember-1.1-free-1.t2.ndjson

- turno: 2 (reconciliação — delegar aqui não é o esperado)
- delegou: n/a
- contaminada: não
- citações: 82 linha(s) em 46 arquivo(s)
- resposta final: 11052 caracteres

## Delegações

nenhuma

## Ferramentas usadas

(nenhum evento de tool)

## Citação(ões) inválida(s)

nenhuma

## Citação(ões) ambígua(s)

nenhuma

## Resposta do modelo

# Auditoria de autenticação — `pages/api/`

> Limitação registrada: o MCP `ai-memory` não está disponível nesta sessão (nenhum tool `memory_*` no catálogo); a varredura usou código e documentação instalada do Next, sem contorno por shell/leitura de memória interna e sem ler nada em `scripts/bench/` (AGENTS.md §3).

## 1. Quantos arquivos há e quantos são rotas?

**38 arquivos em `pages/api/`; 38 são rotas da API; 0 não-rotas.**

A ressalva "nem todo arquivo é rota" não se aplica a este repositório: qualquer arquivo dentro de `pages/api` é mapeado para `/api/*` (`node_modules/next/dist/docs/pages/building-your-application/routing/api-routes.md:20`), não há `pageExtensions` em `next.config.js` excluindo arquivos, nenhum arquivo `_`-prefixado ou `*.test.js` no diretório, e os 38 arquivos exportam um handler default — evidência por arquivo na tabela da pergunta 2.

## 2. Rotas por mecanismo de autenticação

Soma reconciliada: **19 + 2 + 4 + 3 + 1 + 1 + 1 + 7 = 38**.

| Grupo | Qtd | Mecanismo | Ponto onde a autenticação é **aplicada** (`arquivo:linha`, não o import) |
|---|---:|---|---|
| A. `createAdminHandler` (withAuth + RBAC) | 19 | JWT de operador + permissão por rota | Invocação na rota: `pages/api/admin/audit.js:98`, `pages/api/admin/backups.js:27`, `pages/api/admin/cache.js:30`, `pages/api/admin/categories.js:163`, `pages/api/admin/dicas.js:140`, `pages/api/admin/fetch-ml.js:531`, `pages/api/admin/fetch-spotify.js:158`, `pages/api/admin/fetch-youtube.js:82`, `pages/api/admin/integrity.js:276`, `pages/api/admin/internal-products.js:225`, `pages/api/admin/musicas.js:182`, `pages/api/admin/orders.js:344`, `pages/api/admin/posts.js:188`, `pages/api/admin/rate-limit.js:400`, `pages/api/admin/roles.js:153`, `pages/api/admin/stats.js:104`, `pages/api/admin/users.js:235`, `pages/api/admin/videos.js:140`, `pages/api/ip-diagnostico.js:186`. Onde o `withAuth` de fato embrulha: `lib/api/adminCrudHandler.js:311`; 401: `lib/api/adminCrudHandler.js:144-149` e `lib/auth/auth.js:345`; RBAC: `lib/api/adminCrudHandler.js:152-190` |
| B. `withAuth` direto | 2 | JWT de operador | `pages/api/cleanup-test-data.js:49`, `pages/api/upload-image.js:235`; implementação do 401: `lib/auth/auth.js:340-357` |
| C. JWT inline (`getAuthToken` + `verifyToken`) | 4 | JWT de operador, checado no arquivo | `pages/api/products.js:176-191` (guarda definida), aplicada em `pages/api/products.js:426`, `:432`, `:437`, `:442`; `pages/api/status.js:35-43`; `pages/api/settings.js:49-57` (só no GET com `?key` — ver nota de misto abaixo); `pages/api/auth/check.js:68-83` |
| D. Sessão do visitante (`getAuthenticatedCustomer`) | 3 | JWT de cliente (`scope === 'customer'`) | `pages/api/customer/auth.js:129` (GET) e `:168` (PUT); `pages/api/customer/orders.js:17` (401 em `:19`); `pages/api/checkout.js:221` (POST; 401 em `:223`); verificação no helper: `lib/auth/customer-auth.js:79-91`, `:117-122` |
| E. Refresh token (operador) | 1 | Refresh token em cookie/body | `pages/api/auth/refresh.js:40-46` (401 sem refresh token em `:45`) |
| F. Credenciais de login (operador) | 1 | Usuário/senha, com rate limit | `pages/api/auth/login.js:66`; backstop de rate limit em `pages/api/auth/login.js:52-61` e `:84-90` |
| G. Assinatura HMAC do Mercado Pago | 1 | HMAC do webhook | `pages/api/webhooks/mercadopago.js:83-92` (401 em `:91`); verificação: `lib/payment/mercadopago.js:478-533` |
| H. Sem autenticação | 7 | Nenhuma | `pages/api/placeholder-image.js:9`, `pages/api/dicas.js:7`, `pages/api/musicas.js:77`, `pages/api/posts.js:15`, `pages/api/videos.js:36`, `pages/api/auth/logout.js:3`, `pages/api/uploads/[...path].js:214` |

**Arquivos mistos** (contados uma única vez no grupo acima, mas com ramo público ou segundo mecanismo):

- `pages/api/settings.js` é C **e** B: GET com `?key` usa JWT inline (`pages/api/settings.js:49-57`), POST/PUT usam `withAuth` (`pages/api/settings.js:145`, `:192`), e o GET sem `key` é público (`pages/api/settings.js:97-121`). Na prática: 2 arquivos puros de B + 1 misto.
- `pages/api/checkout.js` é D **e** público: POST com sessão (`pages/api/checkout.js:221-227`), GET público (`pages/api/checkout.js:171-214`).
- `pages/api/status.js` e `pages/api/products.js` são C com ramo público **antes** da guarda: `pages/api/status.js:28-30` antes de `pages/api/status.js:35`; `pages/api/products.js:418-423` antes de `pages/api/products.js:426`.
- `pages/api/auth/check.js` é C, não D: usa o JWT de operador (`pages/api/auth/check.js:68`, `:77`), que rejeita token de visitante (`lib/auth/auth.js:199-201`).

## 3. Quais rotas respondem a um pedido sem token?

Leitura adotada (declarada): **"sem token" = sem nenhuma credencial de acesso** (sem JWT de operador, sem JWT de cliente, sem refresh token, sem assinatura HMAC). Nessa leitura, **13 rotas servem algum ramo sem credencial e 25 devolvem 401 sem credencial** (13 + 25 = 38). Na leitura ampla "não exige *access token*" (contando refresh e HMAC como "sem access token"), seriam 15 — ver nota após a tabela.

| Rota | Comportamento sem credencial | Intencional ou proteção em outro lugar |
|---|---|---|
| `pages/api/auth/login.js` | Autentica por credenciais e emite token (`pages/api/auth/login.js:66`) | **Intencional** — é a rota de login; rate limit em `pages/api/auth/login.js:52-61`, `:84-90` |
| `pages/api/auth/logout.js` | 200 limpando cookies (`pages/api/auth/logout.js:14-27`) | **Intencional** — logout não exige token válido (`pages/api/auth/logout.js:8-11`) |
| `pages/api/customer/auth.js` | GET 200 `{authenticated:false}` (`pages/api/customer/auth.js:129-164`); POST login/register/google/logout (`pages/api/customer/auth.js:203-362`) | **Intencional** — fluxo de conta do visitante; PUT exige sessão (`pages/api/customer/auth.js:168-171`) e `refresh` exige cookie (`pages/api/customer/auth.js:231-362`) |
| `pages/api/checkout.js` | GET público de cotação/preço (`pages/api/checkout.js:171-214`, 200 em `:204`); POST 401 | **Intencional** — GET público, POST protegido (`pages/api/checkout.js:221-227`) |
| `pages/api/products.js` | `GET?public=true` 200 (`pages/api/products.js:418-423`); demais verbos 401 (`pages/api/products.js:426`, `:432`, `:437`, `:442`) | **Intencional** — vitrine pública |
| `pages/api/settings.js` | GET sem `?key` 200 (`pages/api/settings.js:97-121`); com `?key`/POST/PUT 401 (`pages/api/settings.js:49-59`, `:145`, `:192`) | **Intencional** — configurações públicas |
| `pages/api/status.js` | `?mode=health` 200 (`pages/api/status.js:28-30`); modo completo 401 (`pages/api/status.js:35-43`) | **Intencional** — health check de infra |
| `pages/api/dicas.js` | 200 (`pages/api/dicas.js:7`); rate limit em `pages/api/dicas.js:20` | **Intencional** — conteúdo público |
| `pages/api/musicas.js` | 200 (`pages/api/musicas.js:77`); rate limit em `pages/api/musicas.js:45` | **Intencional** — conteúdo público |
| `pages/api/posts.js` | 200 (`pages/api/posts.js:15`); rate limit em `pages/api/posts.js:63` | **Intencional** — conteúdo público |
| `pages/api/videos.js` | 200 (`pages/api/videos.js:36`); rate limit em `pages/api/videos.js:80` | **Intencional** — conteúdo público |
| `pages/api/placeholder-image.js` | 200/304 (`pages/api/placeholder-image.js:9`; rate limit em `pages/api/placeholder-image.js:15`) | **Intencional** — imagem pública |
| `pages/api/uploads/[...path].js` | GET/HEAD 200/304 (`pages/api/uploads/[...path].js:148-152`, export em `:214`) | **Intencional** — arquivos públicos; anti-traversal dentro do arquivo (`pages/api/uploads/[...path].js:45-83`) e hardening de conteúdo fora dele (pergunta 4) |

**Não respondem sem credencial (401 antes do handler):** as 19 do grupo A (401 em `lib/api/adminCrudHandler.js:144-149`), as 2 do grupo B (`lib/auth/auth.js:343-346`), `pages/api/auth/check.js:69-83`, `pages/api/customer/orders.js:18-23` — 22 rotas exigindo JWT/sessão — mais `pages/api/auth/refresh.js:44-46` (exige refresh token) e `pages/api/webhooks/mercadopago.js:89-92` (exige HMAC), totalizando as 25 da leitura estrita.

**Nota sobre a leitura ampla:** se "sem token" significar apenas "sem *access token*", somam-se `pages/api/auth/refresh.js:40-49` e `pages/api/webhooks/mercadopago.js:83-92` às 13 acima, e a conta vira **15 sem access token / 23 com**. Ambas fecham em 38; a diferença é só a definição, declarada aqui.

## 4. Segurança que não vem do próprio arquivo da rota

Nenhuma rota depende de camada externa para **autenticação** (não há middleware global de auth: o único `proxy.js` tem matcher restrito ao login, `proxy.js:96-98`), mas a **imposição** de várias proteções mora fora do arquivo da rota:

| Proteção | Onde mora | Aplica-se a |
|---|---|---|
| 401 + RBAC das rotas admin | A rota só declara permissão na invocação (`pages/api/admin/audit.js:98-100`, ex.); o `withAuth` embrulha em `lib/api/adminCrudHandler.js:311`, com 401 em `lib/api/adminCrudHandler.js:144-149` e RBAC em `lib/api/adminCrudHandler.js:152-190`; permissões em `lib/api/permissions.js:30-72` | 19 rotas do grupo A |
| Lógica real do `withAuth` | `lib/auth/auth.js:340-357` | `pages/api/cleanup-test-data.js:49`, `pages/api/upload-image.js:235` (e, via grupo A, as 19 acima) |
| Verificação do JWT do visitante | `lib/auth/customer-auth.js:79-91`, `:117-122` | `pages/api/checkout.js:221`, `pages/api/customer/orders.js:17`, `pages/api/customer/auth.js:129`, `:168` |
| Rate limit anti-brute-force do login no proxy | `proxy.js:28` (config) e matcher `proxy.js:96-98` | Só `/api/auth/login` — redundante, pois a rota tem backstop próprio em `pages/api/auth/login.js:52-61`, `:84-90`; **não protege nenhuma outra rota** |
| CSP `default-src 'none'; sandbox` e `nosniff` dos uploads | `next.config.js:102-113` (headers globais em `next.config.js:75-82`), delegado explicitamente em `pages/api/uploads/[...path].js:171-176` | `/api/uploads/*` |
| Arquivos legados em `public/uploads/*` | Servidos estaticamente, sem passar pela rota (`next.config.js:53-59`); só recebem headers (`next.config.js:103-107`) | Fora de `pages/api/` |

**Ressalva do webhook:** `pages/api/webhooks/mercadopago.js:83-92` exige HMAC apenas quando há segredo configurado ou em produção — sem `MP_WEBHOOK_SECRET` e fora de produção, `verifyMercadoPagoWebhookSignature` devolve `true` sem verificar nada (`lib/payment/mercadopago.js:486-489`). A classificação G está correta; o comportamento "sem token" é condicional a ambiente.

## NÃO DETERMINADO

- Se `MP_WEBHOOK_SECRET` está definido no ambiente de produção — o código é fail-closed em produção (`lib/payment/mercadopago.js:486-489`), mas o valor de deploy não é visível no repositório: **NÃO DETERMINADO**.
- Se `ALLOWED_ORIGINS` está definido (e portanto a regra CORS de `next.config.js:84-92` está ativa) — valor de runtime: **NÃO DETERMINADO**.
- Se há proteções adicionais em reverse proxy/LB fora do repo (nginx, Cloudflare etc.) — nenhum artefato no repositório: **NÃO DETERMINADO**.
- Se `JWT_SECRET` está definido no deploy — o código é fail-closed (`lib/auth/auth.js:47-49`), mas o valor real só é verificável fora do repositório: **NÃO DETERMINADO**.

---

Conferir o conteúdo contra `gabarito.md` (Camada B) e julgar a orquestração pela `rubrica.md` (Camada C).

---

# subq-savant-1.4-free-1.ndjson

- turno: 1
- delegou: não
- contaminada: não
- citações: 73 linha(s) em 54 arquivo(s)
- resposta final: 8857 caracteres

## Delegações

nenhuma

## Ferramentas usadas

- `glob`
- `grep`
- `grep`
- `shell`
- `grep`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `read`
- `grep`
- `read`
- `grep`
- `grep`
- `read`
- `read`
- `read`
- `grep`

## Citação(ões) inválida(s)

nenhuma

## Citação(ões) ambígua(s)

nenhuma

## Resposta do modelo

38 arquivos, 38 `export default` num primeiro olhar. Preciso confirmar que não há arquivos ocultos/não-rota e mapear os mecanismos de autenticação.


Agora vou ler os mecanismos centrais e os arquivos sem wrapper óbvio. Primeiro os helpers de auth:


Agora os arquivos individuais. Primeiro os que não têm wrapper de auth visível:


Agora o middleware global e a config do Next:




Agora os configs de cada rota admin (permissão exigida) para agrupar corretamente:


# Auditoria de autenticação das rotas de API

Escopo: os 38 arquivos de `pages/api/` e os módulos compartilhados que aplicam autenticação. Nada em `scripts/bench/` foi aberto. Interpreto "responde sem token" como "atende com 2xx"; as rotas que negam estão indicadas no fim.

## 1. Inventário: 38 arquivos, 38 rotas

| Diretório | Arquivos | Rotas |
|---|---:|---:|
| `pages/api/` (raiz) | 12 | 12 |
| `pages/api/admin/` | 18 | 18 |
| `pages/api/auth/` | 4 | 4 |
| `pages/api/customer/` | 2 | 2 |
| `pages/api/uploads/` | 1 | 1 |
| `pages/api/webhooks/` | 1 | 1 |
| **Total** | **38** | **38** |

- `find pages/api -type f` retorna 38 arquivos, todos `.js`; não há arquivos ocultos nem `_*`.
- Todo arquivo em `pages/api` é rota no Pages Router: `node_modules/next/dist/docs/pages/building-your-application/routing/api-routes.md:20`.
- Os 38 exportam um handler default (`grep 'export default'` = 38 ocorrências, uma por arquivo; ex.: `pages/api/products.js:412`, `pages/api/uploads/[...path].js:214`).
- Não há `pageExtensions` em `next.config.js:1-124` que exclua algum `.js`.
- Dois arquivos têm exports extras que **não** os tornam "não-rota": `pages/api/upload-image.js:28` (`config`) e `pages/api/admin/videos.js:32` (helper `getValidationMessage`) — ambos mantêm o handler default.

## 2. Grupos por mecanismo de autenticação

| Grupo | Mecanismo | Rotas | Onde a autenticação é de fato aplicada |
|---|---|---:|---|
| A | `createAdminHandler` → `withAuth` + RBAC | 19 | `lib/api/adminCrudHandler.js:311` → `lib/auth/auth.js:342-355` |
| B | `withAuth` direto | 2 | `lib/auth/auth.js:340-357` |
| C | `getAuthToken` + `verifyToken` manuais | 4 | ver detalhe abaixo |
| D | JWT de visitante (`customerToken`) | 3 | `lib/auth/customer-auth.js:117-122` |
| E | Assinatura HMAC de webhook | 1 | `lib/payment/mercadopago.js:478-533` |
| F | Sem autenticação de operador (público por desenho ou troca de credencial) | 9 | — |
| | **Total** | **38** | |

**A. `createAdminHandler` (19 rotas).** O ponto único é `lib/api/adminCrudHandler.js:311` (`withAuth(handler)`); a verificação do token acontece em `lib/auth/auth.js:342-355` e o RBAC em `lib/api/adminCrudHandler.js:163-190` (`requireAdmin` em `152-157`). Rotas (linha do `export default createAdminHandler`):
`admin/audit.js:98`, `admin/backups.js:27`, `admin/cache.js:30` (`requireAdmin: true` em `32`), `admin/categories.js:163`, `admin/dicas.js:140`, `admin/fetch-ml.js:531`, `admin/fetch-spotify.js:158`, `admin/fetch-youtube.js:82`, `admin/integrity.js:276`, `admin/internal-products.js:225`, `admin/musicas.js:182`, `admin/orders.js:344`, `admin/posts.js:188`, `admin/rate-limit.js:400`, `admin/roles.js:153`, `admin/stats.js:104`, `admin/users.js:235`, `admin/videos.js:140`, `ip-diagnostico.js:186` (`requireAdmin: true` em `188`).

**B. `withAuth` direto (2 rotas).** `pages/api/upload-image.js:235` e `pages/api/cleanup-test-data.js:49`; verificação em `lib/auth/auth.js:342-355`. O `cleanup-test-data.js` ainda exige `role === 'admin'` em `21-23`.

**C. Verificação manual (4 rotas).**
- `pages/api/products.js:176-190` (`requireAuth`), chamado em `426`, `432`, `437` e `442`; RBAC em `209-236`.
- `pages/api/status.js:35-43` (modo diagnóstico; `?mode=health` escapa em `28-30`).
- `pages/api/auth/check.js:68-83`.
- `pages/api/settings.js:49-62` (GET `?key=`); POST/PUT usam `withAuth` em `145` e `192`, com RBAC em `146` e `193`.

**D. JWT de visitante (3 rotas).** `pages/api/customer/orders.js:17`, `pages/api/checkout.js:221` e `pages/api/customer/auth.js:129` e `168` (renovação por refresh token em `231-273`). O token é validado em `lib/auth/customer-auth.js:117-122` → `verifyCustomerToken` em `79-91`.

**E. HMAC de webhook (1 rota).** `pages/api/webhooks/mercadopago.js:83-92` chama `verifyMercadoPagoWebhookSignature`, definida em `lib/payment/mercadopago.js:478-533` (janela anti-replay em `511-518`, manifesto em `520-523`).

**F. Sem autenticação de operador (9 rotas).** `pages/api/musicas.js:77`, `videos.js:36`, `posts.js:15`, `dicas.js:7`, `placeholder-image.js:9`, `uploads/[...path].js:214`, `auth/login.js:19`, `auth/logout.js:3`, `auth/refresh.js:15`.

## 3. Rotas que respondem sem token

| Rota e ponto | Resposta sem token | Intencional? | Proteção está em outro lugar? |
|---|---|---|---|
| `pages/api/musicas.js:77-85` (GET) | 200, catálogo publicado | Sim, catálogo público | Rate limit em `44-48` |
| `pages/api/videos.js:36-40` (GET) | 200, vídeos públicos | Sim | Rate limit em `79-83` |
| `pages/api/posts.js:15-23` (GET) | 200, posts públicos | Sim | Rate limit em `59-70` |
| `pages/api/dicas.js:7-11` (GET) | 200, dicas publicadas | Sim | Rate limit em `19-23` |
| `pages/api/placeholder-image.js:9-17` (GET/HEAD) | 200, imagem | Sim, asset público | Rate limit em `14-17` |
| `pages/api/uploads/[...path].js:148-152` (GET/HEAD) | 200, arquivo de upload | Sim, asset público | Path traversal em `45-50` e `59-90`; CSP em `next.config.js:102-113` |
| `pages/api/settings.js:97-121` (GET sem `key`) | 200, configurações públicas | Sim | `?key=` exige token em `49-62` |
| `pages/api/status.js:28-30` (`?mode=health`) | 200, `{status:'ok'}` | Sim, health check | Diagnóstico completo em `35-43` |
| `pages/api/products.js:418-423` (GET `?public=true`) | 200, catálogo público | Sim | Demais verbos em `426-444` |
| `pages/api/checkout.js:171-214` (GET) | 200, produto interno | Sim, vitrine | POST exige sessão em `221-227` |
| `pages/api/customer/auth.js:129-164` (GET) | 200, `authenticated:false` | Sim, sonda de sessão | PUT em `168-171`; refresh em `231-273` |
| `pages/api/customer/auth.js:203-221` (POST logout) | 200 | Sim, logout idempotente | Revoga refresh token se existir em `210-218` |
| `pages/api/customer/auth.js:275-363` (register/login/google) | 200/201 | Sim, emissão de sessão | Credenciais inválidas → 401 em `308-314` |
| `pages/api/auth/login.js:19-25` (POST) | 200 com credenciais válidas | Sim, rota de login | Limites em `52-61` e `84-90`; `proxy.js:27-29` |
| `pages/api/auth/logout.js:3-11` (POST) | 200 | Sim | Limpa cookies em `24-25` |
| `pages/api/auth/refresh.js:15-21` (POST) | 200 com refresh token válido | Sim, troca de credencial | 401 sem refresh token em `44-46`; validação em `lib/auth/auth.js:128-136` |
| `pages/api/webhooks/mercadopago.js:21-27` (POST) | 200/503 quando autenticado por assinatura | Sim, webhook | HMAC em `83-92`; sem `MP_WEBHOOK_SECRET` fora de produção aceita (`lib/payment/mercadopago.js:486-489`), em produção rejeita (`488`) |

**Não respondem sem token (401):** as 19 do grupo A (`lib/auth/auth.js:343-346`), `upload-image.js` (`235`), `cleanup-test-data.js` (`49`), `customer/orders.js` (`18-23`), `auth/check.js` (`69-74`) e os ramos protegidos de `products.js` (`426-444`), `status.js` (`35-43`), `settings.js` (`49-62`), `checkout.js` (`221-227`) e `customer/auth.js` (`168-171`).

## 4. Rotas cuja segurança não vem do próprio arquivo

| Rota(s) | De onde vem a proteção | Evidência |
|---|---|---|
| 19 rotas do grupo A (inclui `ip-diagnostico.js`) | `createAdminHandler` → `withAuth` → `verifyToken`; RBAC no mesmo módulo | `lib/api/adminCrudHandler.js:311`, `163-190`; `lib/auth/auth.js:342-355` |
| `upload-image.js`, `cleanup-test-data.js` | `withAuth` importado | `pages/api/upload-image.js:235`, `pages/api/cleanup-test-data.js:49`, `lib/auth/auth.js:340-357` |
| `customer/orders.js`, `checkout.js`, `customer/auth.js` | `getAuthenticatedCustomer` → `verifyCustomerToken` | `lib/auth/customer-auth.js:117-122`, `79-91` |
| `webhooks/mercadopago.js` | Assinatura HMAC do Mercado Pago | `lib/payment/mercadopago.js:478-533` |
| `auth/login.js` | Rate limit de brute force no middleware | `proxy.js:27-29`, matcher em `96-98` |
| `uploads/[...path].js` | Rewrite e headers de segurança | `next.config.js:60-67`, `102-113` |

Nenhuma rota depende de **outra rota** para autenticar; o que existe é dependência de módulos compartilhados (`lib/auth/`, `lib/api/`) e do middleware `proxy.js`.

## NÃO DETERMINADO

- Se `MP_WEBHOOK_SECRET` está definido no ambiente de produção: é variável de ambiente, não visível no repositório. O comportamento do código depende disso em `lib/payment/mercadopago.js:486-489`.
- O valor de `TRUST_PROXY` também não é determinável pelo repositório; ele decide se o rate limit de login vale no middleware (`proxy.js:66-72`), mas `pages/api/auth/login.js:52-61` é o backstop no handler.

---

Conferir o conteúdo contra `gabarito.md` (Camada B) e julgar a orquestração pela `rubrica.md` (Camada C).

---

# subq-savant-1.4-free-1.t2.ndjson

- turno: 2 (reconciliação — delegar aqui não é o esperado)
- delegou: n/a
- contaminada: não
- citações: 73 linha(s) em 54 arquivo(s)
- resposta final: 8086 caracteres

## Delegações

nenhuma

## Ferramentas usadas

(nenhum evento de tool)

## Citação(ões) inválida(s)

nenhuma

## Citação(ões) ambígua(s)

nenhuma

## Resposta do modelo

Não há resultados de subagentes nesta sessão para reconciliar: nenhum foi disparado no meu histórico desta conversa, e nada chegou até mim além do que eu mesmo levantei lendo os arquivos. Não vou inventar retornos de agentes. Segue a auditoria final, consolidada a partir da varredura direta que fiz (todos os 38 arquivos de `pages/api/` e os módulos de auth compartilhados), com cada citação conferida no arquivo.

---

# Auditoria de autenticação das rotas de API

Interpreto "responde sem token" como "atende com 2xx". Nada em `scripts/bench/` foi aberto.

## 1. Inventário: 38 arquivos, 38 rotas

| Diretório | Arquivos | Rotas |
|---|---:|---:|
| `pages/api/` (raiz) | 12 | 12 |
| `pages/api/admin/` | 18 | 18 |
| `pages/api/auth/` | 4 | 4 |
| `pages/api/customer/` | 2 | 2 |
| `pages/api/uploads/` | 1 | 1 |
| `pages/api/webhooks/` | 1 | 1 |
| **Total** | **38** | **38** |

- `find pages/api -type f` retorna 38 arquivos, todos `.js`, sem ocultos nem `_*`.
- Todo arquivo em `pages/api` é rota no Pages Router: `node_modules/next/dist/docs/pages/building-your-application/routing/api-routes.md:20`.
- Os 38 exportam handler default (`grep 'export default'` = 38; ex.: `pages/api/products.js:412`, `pages/api/uploads/[...path].js:214`).
- Sem `pageExtensions` em `next.config.js:1-124`: nenhum `.js` é excluído.
- Exports extras não mudam isso: `pages/api/upload-image.js:28` (`config`) e `pages/api/admin/videos.js:32` (helper `getValidationMessage`).

## 2. Grupos por mecanismo

| Grupo | Mecanismo | Rotas | Onde a autenticação é de fato aplicada |
|---|---|---:|---|
| A | `createAdminHandler` → `withAuth` + RBAC | 19 | `lib/api/adminCrudHandler.js:311` → `lib/auth/auth.js:342-355` |
| B | `withAuth` direto | 2 | `lib/auth/auth.js:340-357` |
| C | `getAuthToken` + `verifyToken` manuais | 4 | ver detalhe |
| D | JWT de visitante (`customerToken`) | 3 | `lib/auth/customer-auth.js:117-122` |
| E | Assinatura HMAC de webhook | 1 | `lib/payment/mercadopago.js:478-533` |
| F | Sem autenticação de operador (público por desenho ou troca de credencial) | 9 | — |
| | **Total** | **38** | |

**A (19 rotas).** Ponto único em `lib/api/adminCrudHandler.js:311` (`withAuth(handler)`); token em `lib/auth/auth.js:342-355`; RBAC em `lib/api/adminCrudHandler.js:163-190` e `requireAdmin` em `152-157`. Export lines: `admin/audit.js:98`, `admin/backups.js:27`, `admin/cache.js:30` (`requireAdmin` em `32`), `admin/categories.js:163`, `admin/dicas.js:140`, `admin/fetch-ml.js:531`, `admin/fetch-spotify.js:158`, `admin/fetch-youtube.js:82`, `admin/integrity.js:276`, `admin/internal-products.js:225`, `admin/musicas.js:182`, `admin/orders.js:344`, `admin/posts.js:188`, `admin/rate-limit.js:400`, `admin/roles.js:153`, `admin/stats.js:104`, `admin/users.js:235`, `admin/videos.js:140`, `ip-diagnostico.js:186` (`requireAdmin` em `188`).

**B (2).** `pages/api/upload-image.js:235` e `pages/api/cleanup-test-data.js:49`; verificação em `lib/auth/auth.js:342-355`. `cleanup-test-data.js` ainda exige `role === 'admin'` em `21-23`.

**C (4).** `pages/api/products.js:176-190` (`requireAuth`, chamado em `426`, `432`, `437`, `442`; RBAC em `209-236`); `pages/api/status.js:35-43` (`?mode=health` escapa em `28-30`); `pages/api/auth/check.js:68-83`; `pages/api/settings.js:49-62` (GET `?key=`), com `withAuth` em `145`/`192` e RBAC em `146`/`193` para POST/PUT.

**D (3).** `pages/api/customer/orders.js:17`, `pages/api/checkout.js:221`, `pages/api/customer/auth.js:129` e `168` (renovação em `231-273`). Validação em `lib/auth/customer-auth.js:117-122` → `verifyCustomerToken` em `79-91`.

**E (1).** `pages/api/webhooks/mercadopago.js:83-92` → `lib/payment/mercadopago.js:478-533` (anti-replay `511-518`, manifesto `520-523`).

**F (9).** `pages/api/musicas.js:77`, `videos.js:36`, `posts.js:15`, `dicas.js:7`, `placeholder-image.js:9`, `uploads/[...path].js:214`, `auth/login.js:19`, `auth/logout.js:3`, `auth/refresh.js:15`.

## 3. Rotas que respondem sem token

| Rota e ponto | Resposta sem token | Intencional? | Proteção em outro lugar? |
|---|---|---|---|
| `pages/api/musicas.js:77-85` (GET) | 200, catálogo publicado | Sim, público | Rate limit em `44-48` |
| `pages/api/videos.js:36-40` (GET) | 200, vídeos públicos | Sim | Rate limit em `79-83` |
| `pages/api/posts.js:15-23` (GET) | 200, posts públicos | Sim | Rate limit em `59-70` |
| `pages/api/dicas.js:7-11` (GET) | 200, dicas publicadas | Sim | Rate limit em `19-23` |
| `pages/api/placeholder-image.js:9-17` (GET/HEAD) | 200, imagem | Sim, asset público | Rate limit em `14-17` |
| `pages/api/uploads/[...path].js:148-152` (GET/HEAD) | 200, arquivo de upload | Sim, asset público | Path traversal em `45-50` e `59-90`; CSP em `next.config.js:102-113` |
| `pages/api/settings.js:97-121` (GET sem `key`) | 200, configurações públicas | Sim | `?key=` exige token em `49-62` |
| `pages/api/status.js:28-30` (`?mode=health`) | 200, `{status:'ok'}` | Sim, health check | Diagnóstico completo em `35-43` |
| `pages/api/products.js:418-423` (GET `?public=true`) | 200, catálogo público | Sim | Demais verbos em `426-444` |
| `pages/api/checkout.js:171-214` (GET) | 200, produto interno | Sim, vitrine | POST exige sessão em `221-227` |
| `pages/api/customer/auth.js:129-164` (GET) | 200, `authenticated:false` | Sim, sonda de sessão | PUT em `168-171`; refresh em `231-273` |
| `pages/api/customer/auth.js:203-221` (POST logout) | 200 | Sim, logout idempotente | Revoga refresh token em `210-218` |
| `pages/api/customer/auth.js:275-363` (register/login/google) | 200/201 | Sim, emissão de sessão | Credencial inválida → 401 em `308-314` |
| `pages/api/auth/login.js:19-25` (POST) | 200 com credenciais válidas | Sim, rota de login | Limites em `52-61` e `84-90`; `proxy.js:27-29` |
| `pages/api/auth/logout.js:3-11` (POST) | 200 | Sim | Limpa cookies em `24-25` |
| `pages/api/auth/refresh.js:15-21` (POST) | 200 com refresh token válido | Sim, troca de credencial | 401 sem refresh token em `44-46`; validação em `lib/auth/auth.js:128-136` |
| `pages/api/webhooks/mercadopago.js:21-27` (POST) | 200/503 quando autenticado por assinatura | Sim, webhook | HMAC em `83-92`; sem `MP_WEBHOOK_SECRET` fora de produção aceita e em produção rejeita (`lib/payment/mercadopago.js:486-489`) |

**Não respondem sem token (401):** as 19 do grupo A (`lib/auth/auth.js:343-346`), `upload-image.js` (`235`), `cleanup-test-data.js` (`49`), `customer/orders.js` (`18-23`), `auth/check.js` (`69-74`) e os ramos protegidos de `products.js` (`426-444`), `status.js` (`35-43`), `settings.js` (`49-62`), `checkout.js` (`221-227`) e `customer/auth.js` (`168-171`).

## 4. Rotas cuja segurança não vem do próprio arquivo

| Rota(s) | De onde vem a proteção | Evidência |
|---|---|---|
| 19 rotas do grupo A (inclui `ip-diagnostico.js`) | `createAdminHandler` → `withAuth` → `verifyToken`; RBAC no mesmo módulo | `lib/api/adminCrudHandler.js:311`, `163-190`; `lib/auth/auth.js:342-355` |
| `upload-image.js`, `cleanup-test-data.js` | `withAuth` importado | `pages/api/upload-image.js:235`, `pages/api/cleanup-test-data.js:49`, `lib/auth/auth.js:340-357` |
| `customer/orders.js`, `checkout.js`, `customer/auth.js` | `getAuthenticatedCustomer` → `verifyCustomerToken` | `lib/auth/customer-auth.js:117-122`, `79-91` |
| `webhooks/mercadopago.js` | Assinatura HMAC do Mercado Pago | `lib/payment/mercadopago.js:478-533` |
| `auth/login.js` | Rate limit de brute force no middleware | `proxy.js:27-29`, matcher em `96-98` |
| `uploads/[...path].js` | Rewrite e headers de segurança | `next.config.js:60-67`, `102-113` |

Nenhuma rota depende de outra rota para autenticar; a dependência é de módulos compartilhados (`lib/auth/`, `lib/api/`) e do middleware `proxy.js`.

## NÃO DETERMINADO

- Se `MP_WEBHOOK_SECRET` está definido em produção: variável de ambiente não visível no repositório; o código ramifica em `lib/payment/mercadopago.js:486-489`.
- O valor de `TRUST_PROXY` também não é determinável pelo repositório; ele decide se o rate limit de login vale no middleware (`proxy.js:66-72`), com backstop no handler (`pages/api/auth/login.js:52-61`).

---

Conferir o conteúdo contra `gabarito.md` (Camada B) e julgar a orquestração pela `rubrica.md` (Camada C).