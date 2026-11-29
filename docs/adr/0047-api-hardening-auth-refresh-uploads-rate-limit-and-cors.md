# ADR-0047: Endurecimento transversal das APIs (refresh atômico, uploads seguros, rate limit, CORS e RBAC fail-closed)

- **Status:** Aceito
- **Data:** 2026-11-28
- **Decisores:** Equipe de desenvolvimento / Dono do projeto
- **Relacionados:** ADR-0008, ADR-0010, ADR-0011, ADR-0017, ADR-0039, ADR-0046, `docs/melhoria_API.md`, `lib/auth/auth.js`, `lib/api/adminCrudHandler.js`, `lib/cache/cache.js`, `next.config.js`

## Contexto

A auditoria semanal do fluxo de APIs registrada em `docs/melhoria_API.md` (`API-AC-01` a `API-AC-08`) e o confronto subsequente contra a base em `28/11/2026` confirmaram lacunas residuais após as entregas de novembro (Mercado Pago, conta de visitante e design):

1. `refreshAccessToken()` em `lib/auth/auth.js` validava e revogava `refresh_tokens` em duas etapas não atômicas, aceitava JWT sem restrição explícita de algoritmo (`algorithms: ['HS256']`), deixava `decodeURIComponent` sem proteção em `parseCookie()`, e `POST /api/auth/refresh` expunha `token` e `refresh_token` no corpo JSON padrão.
2. `lib/api/adminCrudHandler.js` ignorava rate limit em rotas `GET-only`; `lib/cache/cache.js` permitia `DISABLE_RATE_LIMIT=true` em produção e verificava faixas privadas sobre `ip` não normalizado (`::ffff:`); `pages/api/admin/rate-limit.js` e `pages/api/admin/integrity.js` instanciavam `@upstash/redis` diretamente fora do singleton `lib/infra/redis.js`.
3. `pages/api/upload-image.js` derivava extensão do nome original sem validar `metadata.format` do `sharp` e só chamava `checkRolePermission` se `req.user?.role` fosse truthy; `pages/api/uploads/[...path].js` não validava `fs.promises.realpath()` contra symlinks fora da raiz nem `CONTENT_TYPES` como whitelist explícita; `pages/api/settings.js` mantinha bypass hardcoded para `role === 'editor'` em `GET ?key=`; `pages/api/cleanup-test-data.js` aceitava ambiente de produção sem checar cargo `admin`, rate limit ou auditoria.
4. Rotas públicas e administrativas apresentavam lacunas pontuais de validação de paginação, `req.body`, `Cache-Control`, cabeçalhos `Allow` em `405`, SSRF em redirecionamentos HTML (`fetch-ml.js` / `fetch-youtube.js`), consolidação de queries (`stats.js`) e regras de CORS redundantes/vazias em `next.config.js`.

## Decisão

Adotar de forma padronizada nas APIs administrativas e públicas:

1. **Sessão e tokens (`/api/auth/*` e `lib/auth/auth.js`):** fixar `HS256` em `generateToken`/`verifyToken`; proteger `parseCookie()` por par com `try/catch`; consumir `refresh_tokens` em `UPDATE ... WHERE token = $1 AND revoked = false AND expires_at > NOW() RETURNING user_id` antes de emitir novo refresh token (e somente se o usuário ainda existir); definir `Cache-Control: no-store, private` nas rotas de `/api/auth/*` e omitir `token`/`refresh_token` do corpo JSON padrão de `/api/auth/refresh` (suportando `?response=body` opt-in apenas para `token`, sem `refresh_token`).
2. **Rate limiting e Redis compartilhado:** suportar `rateLimit.methods` em `createAdminHandler` com aplicação automática de `GET` em handlers `GET-only`; bloquear `DISABLE_RATE_LIMIT=true` em produção (com aviso em `scripts/check-env.js`); validar faixas privadas usando `normalizedIp`; e centralizar clientes Upstash em `getRedisInstance()`.
3. **RBAC fail-closed, uploads e settings:** remover qualquer atalho `if (req.user?.role)` em `upload-image.js` e o bypass `editor` em `GET /api/settings?key=` (exigindo cargo `admin` ou permissão explícita `Configuração de Cabeçalho` via `checkRolePermission`, além de `Object.hasOwn(DEFAULT_VALUES, key)`); mapear extensão de upload pelo `metadata.format` do `sharp`; verificar `realpath` + whitelist `CONTENT_TYPES` em `/api/uploads/[...path].js` + header CSP sandbox em `/api/uploads/:path*`; e restringir `/api/cleanup-test-data` a ambientes não-produção + cargo `admin` + rate limit + invalidação de cache e auditoria.
4. **Higiene transversal de entradas, SSRF, stats e CORS:** rejeitar arrays em `paginate()`, `search` e parâmetros numéricos (`parsePositiveInt`), checar retorno `{ success: false }` em `clearAllCache`, impedir follow cego de redirects e payloads > 2 MB em `fetch-ml.js`, validar ID/host oficial em `fetch-youtube.js`, consolidar contagens de `admin/stats` de 18 para 7 queries com `COUNT(*) FILTER`, emitir `/api/:path*` CORS no `next.config.js` apenas quando `ALLOWED_ORIGINS` estiver configurado (removendo regras duplicadas/mortas), incluir `Allow` em todas as respostas `405`, e adicionar `'proxy.js'` + threshold `'lib/auth/'` no `jest.config.js`.

## Alternativas consideradas

- **Manter o retorno padrão de `token`/`refresh_token` no JSON de `/api/auth/refresh`:** descartada porque o painel consome cookies `HttpOnly` e a exposição no corpo amplia o impacto de qualquer XSS; mantido apenas `?response=body` restrito ao access token para compatibilidade explícita (análogo ao ADR-0011).
- **Manter o bypass hardcoded de `editor` em `GET /api/settings?key=`:** descartada porque contradiz o modelo RBAC dinâmico por permissão e impedia restringir acesso granularmente pela Gestão de Cargos.
- **Remover totalmente suporte a `.svg` em `next.config.js` sem whitelist em `/api/uploads`:** descartada como solução única; a combinação de whitelist `CONTENT_TYPES` (`uploads/[...path].js`), extensão pelo `sharp` (`upload-image.js`) e `Content-Security-Policy: default-src 'none'; sandbox` (`/uploads/:path*` e `/api/uploads/:path*`) aplica defesa em profundidade sem quebrar assets existentes.

## Consequências

### Positivas

- Eliminação de condições de corrida no refresh token administrativo, SSRF via redirects/URLs arbitrárias, symlinks em `/api/uploads`, formula injection em CSVs de rate limit e vazamento de `error.message` em saúde/integridade/cache.
- Redução de 18 para 7 consultas SQL concorrentes em `GET /api/admin/stats` e de ~60 linhas de headers CORS duplicados/mortos em `next.config.js`.
- Monitoramento automático de `proxy.js` e piso dedicado para `lib/auth/` em `jest.config.js`.

### Negativas e riscos

- Integrações futuras que chamem `GET /api/settings?key=...` usando o cargo `editor` sem a permissão explícita `Configuração de Cabeçalho` passarão a receber `HTTP 403`.
- Consultas SQL alteradas em `lib/auth/auth.js` (`refreshAccessToken`) e `pages/api/admin/stats.js` dependem de PostgreSQL real (`npm run test:db:container` / `test-db-coverage.yml` no CI — ADR-0039) para validação física das colunas em runtime.

## Revisão

Reavaliar se surgir necessidade de múltiplas origens dinâmicas em `ALLOWED_ORIGINS` (via cabeçalho `Vary: Origin` por middleware de API) ou ao alterar tabelas/colunas de autenticação e estatísticas.
