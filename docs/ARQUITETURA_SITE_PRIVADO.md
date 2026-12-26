# ARQUITETURA DO SITE — ÁREA PRIVADA (PAINEL ADMINISTRATIVO)

> Escopo: painel administrativo em `/admin` (acesso só com login). Área pública em `docs/ARQUITETURA_SITE_PUBLICO.md`. Ambos compartilham a mesma identidade visual (`design-system/MASTER.md` e `pages/styles/variables.css`), preservando estruturas de navegação e responsabilidades próprias.
> Fonte: 23 capturas de tela (`localhost:3000/admin`) + código-fonte atual + diretrizes do dono do projeto.
> Última atualização: 2026-12-26 (filtro unificado de boleto, lock atômico de estorno `claimOrderForRefund`/`releaseOrderRefundClaim`, alerta de órfãos pós-`503` em `AdminSales` e `Retry-After` em `admin/orders` — `ADR-0069`; estado desabilitado por família alinhado em 2026-12-26). Anterior: 2026-12-24
> Legenda: [PLANEJADO] = alvo não implementado | [OBSERVADO] = visto nas imagens/legado | [HIPÓTESE] = confirmar no código.

---

## 1. Visão geral

- **Nome:** Painel Administrativo do "O Caminhar com Deus".
- **URL e tecnologia:** `/admin` (`pages/admin.js`, Next.js Pages Router); abas mantêm a URL com navegação client-side; sessões sem login vão para `/login?next=/admin`.
- **Autenticação:** JWT em cookie `httpOnly` (operadores do painel; contas de visitante ficam em `docs/ARQUITETURA_SITE_PUBLICO.md` §5.1):
  - *Sessão e cabeçalhos:* `ACCESS_TOKEN_EXPIRY = '1h'`, assinatura `HS256`, `Cache-Control: no-store, private` em `/api/auth/*`, saudação "Olá, **admin**" e botão destrutivo "Sair / Logout".
  - *Login e renovação:* `POST /api/auth/login` usa rate limit em dupla camada por IP (`proxy.js` + rota, `5 req/min` via `getClientIP`/`TRUST_PROXY`) e backstop por usuário (`10` falhas/`5 min`), `bcrypt`, cookies `token` (`HttpOnly; SameSite=Lax`) e `refreshToken` (`HttpOnly; SameSite=Strict; Path=/api/auth/refresh`) e auditoria. `POST /api/auth/refresh` aplica `30 req/min`, consumo atômico (`UPDATE ... RETURNING`) em `refresh_tokens`, valida o usuário e omite `token`/`refresh_token` do JSON padrão (`?response=body` só `token`).
  - *Verificação e logout:* `GET /api/auth/check` (`60 req/min`) valida JWT e carrega permissões reais de `roles` (`permissionsLoaded`); `POST /api/auth/logout` aceita só `POST` (`405` + `Allow`), revoga `refreshToken` no banco e expira os cookies.
  - *Inatividade e guarda `401`:* encerra após **1 hora sem interação** (`useAdminInactivityTimeout` + `POST /api/auth/logout`, sincronizado entre abas → `/login?next=/admin&reason=inactivity`); ativo, renova silenciosamente e qualquer `401` redireciona para `/login?next=/admin&reason=expired` ([ADR-0043](adr/0043-admin-inactivity-timeout-and-unified-401-session-guard.md)).
- **Autorização:** RBAC por cargos; cada uma das 11 abas principais exige sua permissão (§6). Abas sem permissão não são exibidas nem acessíveis na API. Gestão de Vendas (§4.8) usa permissão `Gestão de Vendas`.
- **Infraestrutura (aba Segurança):** uploads, backups `.sql.gz.enc`, rate limiting e auditoria. Banco e cache: `docs/ARQUITETURA_SITE_PUBLICO.md` §1.
- **Layout:** **barra vertical recolhível/expansível na lateral esquerda** (`Sidebar` em `components/Layout/Sidebar.js`, §2.2) + cabeçalho enxuto + área fluida (`min-width: 0`) sobre `--color-bg-secondary` ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)).

### 1.1 Identidade visual e padrões de interface (alinhamento com o Site Público)

Compartilha a identidade clean, suave e minimalista de `docs/ARQUITETURA_SITE_PUBLICO.md` §1.1 (`pages/styles/variables.css`, `design-system/MASTER.md` e `design-system/pages/admin.md`), adaptada para barra lateral recolhível, tabelas e formulários:

1. **Cores e semântica:** superfícies `--color-bg-secondary` (`#f5f5f5`, fundo), `--color-bg-primary` (`#fafafa`, barra, cabeçalho, cards, tabelas, inputs), `--color-bg-tertiary` (`#e5e5e5`), bordas `--color-border-light` (`#e5e5e5`) e `--color-border-default` (`#d4d4d4`). Estados: `--color-primary-500` (`#2563eb`, realce `--color-primary-50`), Publicado `--color-success-500` (`50`/`800`), Rascunho `--color-warning-500` (`50`/`800`), perigo `--color-error-500` (`#ef4444`).
2. **Contraste e foco:** `--color-text-primary` (`#171717`) e `--color-text-secondary` (`#525252`) garantem AA (`≥ 4,5:1`); `--color-text-tertiary` fica só com placeholders/decorativos e estado desabilitado de componente inativo (nunca informação): botões/ações `opacity: var(--opacity-50)` + `cursor: not-allowed`; campos `--color-bg-secondary` + `--color-text-tertiary` + `cursor: not-allowed`; abas `--color-text-tertiary` + `opacity: var(--opacity-60)` + `cursor: not-allowed`; variantes de paginação/formulário em `--opacity-60` + `cursor: not-allowed` (divergência registrada, sem uniformizar; famílias em `ARQUITETURA_SITE_PUBLICO.md` §1.1 e `MASTER.md:37`). Foco duplo azul (`outline: 2px solid var(--color-focus-primary); outline-offset: 2px; box-shadow: var(--color-focus-ring);`); erro usa `--color-error-500` + `--color-error-halo`.
3. **Tipografia:** `--font-family-body` (`"Inter"`, sans-serif) e `--font-family-mono` (IDs/slugs/backups). `h1` (`2xl`–`3xl`, `bold`), `h2` (`xl`–`2xl`, `semibold`/`bold`), `h3` (`lg`, `semibold`), corpo/tabelas/inputs (`--font-size-sm` `14px`–`base` `16px`), auxiliares (`xs` `12px`–`sm` `14px`). Labels visíveis acima dos inputs, sem caixa alta em frases.
4. **Abas, cards e raios:** navegação usa `AppIcon` (`components/UI/icons.js`, `aria-hidden="true"`), `--font-size-sm`, inativa `--color-text-secondary`, ativa `--color-primary-50` + `--color-primary-500`. Cards em `--color-bg-primary`, borda `--color-border-light`, `--shadow-xs`/`--shadow-card`, `--border-radius-xl` (`12px`, cards/modais/previews/forms), `--border-radius-lg` (`8px`, botões/inputs/buscas/selects/células), `--border-radius-md` (`6px`, miniaturas `60×60px`), `--border-radius-full` (`9999px`, selos).
5. **Botões, buscas, espaçamentos e transições:** botões `40px–44px` (`≥ 44×44px`; `sm` `32px` em linhas com `gap: var(--spacing-2)`), Primário (`--color-primary-500`), Secundário (`--color-bg-primary`/`--color-bg-secondary`), Perigo (`--color-error-500`: `Excluir`, `Limpar Cache Redis`, `Sair / Logout`), `:focus-visible`, `loading`, `disabled` (por família, item 2; componente inativo). Buscas em CSS Modules (`crud.module.css`, `AdminSales.module.css`) com lupa SVG, limpar circular e volta à pág. 1 (`AdminCrudBase.js`, `AdminAudit.js`, `AdminSales.js`; Auditoria com `dd/mm/aaaa hh:mm` e `flex-wrap: wrap`). Escala `--spacing-*` (`4px`, `--spacing-2`–`8`), transições `150ms–300ms` (`--easing-standard`) e `prefers-reduced-motion: reduce` em `pages/styles/globals.css`.

## 2. Navegação principal (11 abas)

Ordem fixa exibida conforme as permissões do cargo:

| # | Aba | Ícone SVG (`AppIcon`) | Função |
|---|---|---|---|
| 1 | Visão Geral | `chart` | Painel de contagens (aba padrão ao entrar) |
| 2 | Posts/Artigos | `fileText` | CRUD de reflexões/estudos + categorias (toggle "Posts \| Categorias") |
| 3 | Gestão de Músicas | `music` | CRUD de músicas (Spotify) |
| 4 | Gestão de Vídeos | `video` | CRUD de vídeos (YouTube) |
| 5 | Gestão de Produtos | `package` | CRUD de produtos de link externo (Mercado Livre, Shopee, Amazon) |
| 6 | Gestão de Vendas | `shoppingBag` | Pedidos e produtos internos pagos via Mercado Pago (§4.8) |
| 7 | Gestão de Dicas | `lightbulb` | CRUD de dicas |
| 8 | Configuração de Cabeçalho | `palette` | Título, subtítulo e banner do site público |
| 9 | Segurança | `lock` | Integridade, backup, rate limiting, cache |
| 10 | Usuários | `users` | Usuários/admins e cargos |
| 11 | Auditoria | `history` | Histórico global de ações |

> **Gestão de Vendas (§4.8):** posição 6 da barra lateral, 2 subabas (**Pedidos | Produtos Internos**) e permissão **`Gestão de Vendas`** ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md)).
> **Ícones (`AppIcon`):** SVG uniformes (`components/UI/icons.js`, `24×24`, `strokeWidth="2"`, `aria-hidden="true"`) ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)).

### 2.1 Mapeamento entre abas (site privado × site público)

| Site privado — aba administrativa | Site público — aba de exibição |
|---|---|
| Posts/Artigos | Reflexões & Estudos |
| Gestão de Músicas | Músicas |
| Gestão de Vídeos | Vídeos |
| Gestão de Produtos | Produtos Religiosos — Modalidade A (link externo de marketplace) |
| Gestão de Vendas | Produtos Religiosos — Modalidade B (venda interna) + consulta de compras (§5.1) |
| Gestão de Dicas | Dicas do Dia |

Modalidades de Produtos Religiosos não se misturam (`docs/ARQUITETURA_SITE_PUBLICO.md` §3.5).

### 2.2 Particularidade exclusiva do Site Privado — Navegação lateral esquerda

Exclusiva do painel (`pages/admin.js` + `components/Layout/Sidebar.js`, [ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)):

1. **Recolhida (`width: 72px`):** coluna centralizada (`--spacing-1`, alvo `≥ 44×44px`) com apenas ícones `AppIcon` (`aria-label` + `title`); selecionada com `--color-primary-50`, `--color-primary-500` e `aria-current="page"`.
2. **Expandida (`width: 260px`):** ícones + nomes em linha única (`gap: var(--spacing-3)`, `white-space: nowrap`, `text-overflow: ellipsis`, `--font-size-sm`); ativa em `--color-primary-50`/`--color-primary-500` (`semibold` `600`) + marcador lateral.
3. **Alternância e responsividade:** botão persistente em `localStorage` (`aria-expanded`, `"Recolher menu lateral"` / `"Expandir menu lateral"`, foco duplo azul, `200ms–300ms`, `prefers-reduced-motion: reduce`). Em `≤ 1024px`, vira drawer com botão no topo (`≥ 44×44px`, `20px`), `overlay` e fechamento por `Escape`/seleção. Nunca aplicar ao Site Público.

### 2.3 Subabas internas de seção

Controles horizontais enxutos no topo da aba principal — todas as 4 seções listadas abaixo implementam contrato WAI-ARIA Tabs completo (`role="tablist"` com `aria-label`, `roving tabindex`, `ArrowLeft`/`ArrowRight`/`Home`/`End` via `utils/keyboardNavigation.js` e `role="tabpanel"`):
- **Posts/Artigos:** subabas **"Posts | Categorias"** (`aria-label="Seções de Posts e Artigos"`, §4.2).
- **Gestão de Vendas:** **Pedidos** e **Produtos Internos** (§4.8).
- **Segurança:** Verificação de Integridade, Backup do Sistema, Rate Limiting e Cache do Sistema (§5.1).
- **Usuários:** Gestão de Usuários e Admins e Gestão de Cargos (§5.2).

## 3. Padrão comum das telas de conteúdo (Posts, Músicas, Vídeos, Produtos, Dicas)

Construídas sobre `AdminCrudBase` (`components/Admin/AdminCrudBase.js`):

1. **Cabeçalho e barra de ações:** `h2` à esquerda + contador `"Total: N itens cadastrados"` (total do conjunto filtrado); à direita (`flex-wrap`), busca server-side `"Buscar item..."` (lupa SVG + limpar, retorna à pág. 1), `"Exportar CSV"` (itens da página visível) e `"+ Novo ..."` (`--color-primary-500`, vira `"Cancelar"` quando aberto).
2. **Tabela e formulário:** paginada em **10 itens/página** (`Anterior`/`Próxima`/`Página X de Y`), rolagem `overflow-x: auto`. Posts, Músicas, Vídeos, Produtos e Produtos Internos têm alça `☰` 1-based (`utils/reorder.js`); Categorias, Dicas, Usuários e Cargos não têm `☰`. Formulário abre acima da tabela (`--color-bg-secondary`, `--border-radius-xl`); exclusão usa modal único Cancelar/Excluir.
3. **Publicação e "Puxar Dados":** checkbox no form (desmarcado por padrão — `DEFAULT false`, [ADR-0029](adr/0029-unificacao-published-default-false.md)) + selo clicável otimista Rascunho/Publicado na tabela. Botão `"Puxar Dados"` (`ExternalDataButton.js`, ícone `zap`/`clock`) chama `/api/admin/fetch-spotify`, `fetch-youtube` e `fetch-ml` (`createAdminHandler`, `30 req/min`, timeout `8s`, auditoria, anti-SSRF).

### 3.1 Regras de cadastro e exibição

- **Quantidade ilimitada:** não há limite de registros em Rascunho ou Publicado nas 5 abas de conteúdo.
- **Exibição exclusiva por publicação:** somente registros **Publicado** vão ao site público (§2.1); **Rascunho** fica oculto no público.
- **Sem mistura de conteúdos:** cada aba pública exibe apenas sua aba administrativa correspondente (exceção controlada: Produtos Religiosos Modalidade A × B, §3.5 do público).
- **Reflexo da publicação:** alternar Rascunho ↔ Publicado reflete na aba pública correspondente respeitando as regras acima.

## 4. Detalhe das abas de conteúdo

### 4.1 Visão Geral
- **Título:** `"Visão Geral do Sistema"`. **8 cartões interativos** (`AppIcon`, clicáveis conforme permissão): Artigos, Músicas, Vídeos, Produtos (`modality = 'external'`, "`N` publicados • `N` rascunhos"), **Gestão de Vendas** (`shoppingBag`; 2 colunas com traço vertical — empilha `≤ 480px`: **Pagamento** `PIX`, `Cartão de crédito`, `Cartão de débito`, `Boleto bancário` e **Andamento** `Aguardando pagamento`, `Pago`, `Em separação`, `Enviado`, `Entregue`, `Cancelado`; navega p/ Pedidos), **Produtos Internos** (`modality = 'internal'`, `package`, navega p/ Produtos Internos), Dicas ("`N` publicados • `N` rascunhos") e Usuários (`"Ativos: Hoje (N) • Mês (N) • Ano (N)"`).
- **Distribuição de Conteúdo:** 8 barras horizontais AA (`≥ 4,5:1`): Artigos (`--color-primary-500`), Músicas (`--color-success-700`), Vídeos (`--color-error-600`), Produtos (`--color-warning-700`), Gestão de Vendas (`--color-info-700`), Produtos Internos (`--color-warning-800`), Dicas (`--color-secondary-800`), Usuários (`--color-primary-700`).
- **API:** `GET /api/admin/stats` (`createAdminHandler`, permissão `Visão Geral`, `30 req/min`, `7` queries `COUNT(*) FILTER` em `posts`, `musicas`, `videos`, `products`, `users`, `dicas`, `orders`). Nota histórica: contadores zerados iniciais esclarecidos em §8 #1.

### 4.2 Posts/Artigos
- **Título:** `"Gerenciar Posts"` | `+ Novo Post` | subabas `role="tablist"` **"Posts | Categorias"** ([ADR-0024](adr/0024-crud-categorias-posts-chips-display-only.md)). Tabela: `☰ | ID | Título | Status | Data | Ações` (vazio: `"Nenhum post encontrado."`). Busca server-side em título (`GET /api/admin/posts?search=...`, `ILIKE`).
- **Formulário:** Título *, Slug (URL amigável) *, Resumo (até 500 chars, `"0 / 500"`), Conteúdo (`TextAreaField` simples), Imagem de Capa (URL `https://...` ou `"Upload"`), Categorias (checkboxes; vazio: `"Nenhuma categoria cadastrada. Crie na aba \"Categorias\"."`), Publicar post imediatamente (Rascunho default), botão `"Salvar"`. Alimenta Reflexões & Estudos.

#### 4.2.1 Categorias (subaba de Posts/Artigos)
- **API:** `/api/admin/categories` (permissão **Posts/Artigos**, invalida `posts:*`, `?all=1` lista completa, `?search=...` `ILIKE`). Tabela: `ID | Nome | Slug` (vazio: `"Nenhuma categoria cadastrada."`).
- **Formulário e regras:** Nome * (gera slug automático na saída se vazio) e Slug * (minúsculas, números e hífens). Duplicado → `409` `"Já existe uma categoria com esse slug"`; `400` em `category_ids` inexistente ou nome sem alfanumérico; exclusão remove vínculos em cascata ([ADR-0024](adr/0024-crud-categorias-posts-chips-display-only.md)).

### 4.3 Gestão de Músicas
- **Botão:** `+ Nova Música` | ordenação `position ASC, id ASC` ("Posicionados" — [ADR-0014](adr/0014-padrao-significa-mais-recentes-e-curadoria-como-posicionados.md)) | tabela: `☰ | ID | Título | Artista | Spotify | Status | Ações` (vazio: `"Nenhuma música cadastrada ainda."`).
- **Formulário:** Título da Música *, Nome do Artista *, Descrição (`TextAreaField`, 500 chars), Link do Spotify * (`https://open.spotify.com/track/...`) + `"Puxar Dados"`, Publicar imediatamente (Rascunho), `"Cadastrar Música"`.
- **Regras:** `POST /api/admin/fetch-spotify` (permissão `Gestão de Músicas`, `30 req/min`, `8s`) aceita só **tracks** via `extractSpotifyId` (`lib/media/spotify.js` — `spotify:track:` ou `open.spotify.com`/`spotify.com`) e busca só `https://open.spotify.com` (anti-SSRF; [ADR-0023](adr/0023-spotify-embed-limitado-a-tracks-com-fallback.md)). Links legados não-track exibem `"Prévia indisponível"` no público.

### 4.4 Gestão de Vídeos
- **Botão:** `+ Novo Vídeo` | ordenação `position ASC, id ASC` ([ADR-0014](adr/0014-padrao-significa-mais-recentes-e-curadoria-como-posicionados.md), [ADR-0033](adr/0033-videos-posicionados-indice-e-ordenacao-alfabetica.md)) | busca `GET /api/admin/videos?search=...` | tabela: `☰ | ID | Título | YouTube | Status | Ações` (vazio: `"Nenhum vídeo cadastrado ainda."`).
- **Formulário:** Título do Vídeo *, Descrição (500 chars), Link do YouTube * + `"Puxar Dados"` (`POST /api/admin/fetch-youtube`, permissão `Gestão de Vídeos`, `30 req/min`, `8s`, endpoint fixo `https://www.youtube.com/oembed`), Capa Personalizada (URL ou Upload; opcional, fallback miniatura YouTube), Publicar imediatamente, `"Cadastrar Vídeo"`. Erros `"Video unavailable"` decorrem do vídeo no YouTube.

### 4.5 Gestão de Produtos
- **Finalidade:** exclusivamente produtos de **link externo** (Mercado Livre, Shopee, Amazon — Modalidade A, `docs/ARQUITETURA_SITE_PUBLICO.md` §3.5). Não gerencia pedidos/pagamentos nem Mercado Pago.
- **Botão e listagem:** `+ Novo Produto` | `position ASC, id ASC` | tabela `☰ | ID | Status | Imagem | Produto | Valor | Link | Ações` (vazio: `"Nenhum produto cadastrado. Comece adicionando um!"`). `/api/products` isola estritamente `modality = 'external'` (recusa `modality != 'external'` com `400`, [ADR-0044](adr/0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md)), invalida `products:*` e registra auditoria.
- **Formulário:** Nome *, Valor * (`> 0`, `NUMERIC(10,2)`, migration 019, [ADR-0027](adr/0027-preco-produto-numeric-e-fluxo-cadastro.md)), Imagens * (upload c/ preview/remoção ou URLs uma/linha), Descrição, Categoria (até 100 chars, `normalizeProductCategory`, default `"geral"`), Produto Publicado (Rascunho default, [ADR-0029](adr/0029-unificacao-published-default-false.md)), `"Salvar Produto"`, Link do Produto * ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md)) + `"Puxar Dados"` (`POST /api/admin/fetch-ml`, permissão `Gestão de Produtos`, `30 req/min`, `8s`):
  - *Anti-SSRF:* `detectStore` exige HTTP/HTTPS e bloqueia localhost/loopback (`127.0.0.0/8`, `::1`), link-local/metadados (`169.254.0.0/16`, `fe80::/10`) e privadas (`10/8`, `172.16/12`, `192.168/16`, `fc00::/7`); `scrapeFromHtml` restringe domínios (`trustedHost: true`), `redirect: 'manual'`, `MAX_REDIRECTS = 3` (revalidados) e `2 MB` (`MAX_HTML_BYTES`); `MLB` consulta `api.mercadolibre.com`.
  - *OAuth ML:* sem `ML_ACCESS_TOKEN`, **não importa preço** (tenta `og:image` da 1ª imagem; `/items` `403`, `/products` `401`); com token, traz preço e carrossel ([ADR-0028](adr/0028-importacao-mercado-livre-preview-e-preco-positivo.md)), registrando `warn` sem vazar o token e caindo imediatamente no preview HTML em `401`/`403` (isolado em `.env.example` e `tests/setup-env.js` — [ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)).

### 4.6 Gestão de Dicas
- **Título e API:** `"Gestão de Dicas"` | `"Exportar CSV"` (conteúdo integral no CSV; tabela trunca a 80 chars) | `+ Novo` | `GET`/`POST`/`PUT`/`DELETE /api/admin/dicas` (`createAdminHandler`, permissão `Gestão de Dicas`, `30 req/min` mutações, `DELETE` exige `id` com `400` se ausente). Tabela: `ID | Nome | Conteúdo | Status | Ações` (vazio: `"Nenhum item cadastrado ainda."`).
- **Formulário e vínculo:** Nome da Dica * (autor/fonte), Conteúdo da Mensagem *, Status (Rascunho default, [ADR-0029](adr/0029-unificacao-published-default-false.md)), `"Salvar"`. Alimenta `"Dicas do Dia"` ([ADR-0034](adr/0034-standardize-admin-gestao-de-dicas-and-public-dicas-do-dia.md)).

### 4.7 Configuração de Cabeçalho
- **Campos e prévia:** Título da Página (`site_title`), Subtítulo (`site_subtitle`, valores canônicos no público §1–§2), Imagem Principal (`1100×320`, botão `"Escolher arquivo"` com `aria-live="polite"`, até 10 MB no cliente, `Cropper` `1100/320` + WebP c/ resumo de economia) e prévia ao vivo (`home_image_url`). Título público usa CSS `text-transform: uppercase` (`Home.module.css`) e `site_title` no SEO do blog ([ADR-0032](adr/0032-site-name-unification-and-seo-cleanup.md)).
- **APIs (`/api/upload-image` e `/api/settings`):**
  - `"Atualizar Imagem"` → `POST /api/upload-image` (`withAuth`, `30 req/min` `api:admin:upload-image`, `checkRolePermission` em permissão de mídia/conteúdo e obrigatoriamente **`Configuração de Cabeçalho`** para `uploadType = 'setting_home_image'` removendo temp c/ `safeUnlink` em `403`, `≤ 5 MB`, `≤ 1920×1920px`, MIME + magic bytes via `sharp`, UUID fora de `public/`, invalida `settings:*`, auditoria).
  - `"Cancelar"` descarta seleção. `"Salvar Configurações"` → `POST`/`PUT /api/settings` (`withAuth`, `Configuração de Cabeçalho`, `30 req/min` `api:admin:settings`, Zod não vazio, invalida cache, auditoria). `GET /api/settings?key=` exige JWT `admin` ou `Configuração de Cabeçalho`, `Cache-Control: no-store, private` e `Object.hasOwn(DEFAULT_VALUES, key)`.

### 4.8 Gestão de Vendas
- **Estado e escopo:** implementada em 2026-11-08 ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md)) e endurecida (`ADR-0044`/`0045`/`0051`/`0052`, [ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md), [ADR-0066](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md), [ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)), posição 6 (`AdminSales.js`), permissão **`Gestão de Vendas`**, exclusiva para vendas internas via Mercado Pago (Modalidade B; checkout em `docs/ARQUITETURA_SITE_PUBLICO.md` §3.5) e consulta em `/minha-conta`. Nunca misturar com Modalidade A (§4.5).
- **APIs e tabelas:** `createAdminHandler` `/api/admin/orders` (`GET` `60 req/min` com `Retry-After: 60` no `429`, `search ≤ 200`, `PAYMENT_METHOD_VALUES` com `pix`/`debit_card`/`credit_card`/`ticket`/`boleto`/`bolbradesco` e filtro unificado `['ticket','boleto','bolbradesco']` em `getAdminOrders` e `admin/stats.js`; `PUT` `30 req/min`, trava `ORDER_CANCELLED_CANNOT_REOPEN` → `409`, invalida `products:*` ao restaurar estoque) e `/api/admin/internal-products`; tabelas `orders`, `customers`, `payment_webhook_events`.
- **Subaba 1 — "Pedidos":**
  - *Listagem e CSV:* 10/pág., busca server-side (`≤ 200`, `AppIcon` `search`/`close`), `PAYMENT_STATUS_OPTIONS` (8 opções no `<select>` alinhadas aos selos), filtros de andamento e meio em pt-BR, pré-carregamento silencioso da contagem ao abrir direto em `Produtos Internos`, suporte uniforme a `boleto`/`bolbradesco`/`ticket` como `"Boleto bancário"` na tabela/modal/CSV (`getPaymentMethodLabel` e `formatGatewayPaymentDetail` sem duplicação, [ADR-0066](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md)) e datas pt-BR (`formatOrderDateTime`).
  - *Reconciliação e expiração:* **"Sincronizar MP"** (`GET /api/admin/orders?sync=1`, cooldown `15s` — [ADR-0041](adr/0041-active-payment-reconciliation-and-webhook-fallback.md)), **"Expirar vencidos"** (`PUT` `{ action: 'expire_abandoned' }`), `npm run orders:expire` e o agendador **automático** (`instrumentation.js` → `lib/maintenance/order-expiration-scheduler.js`, `5 min`, fail-closed sem `MP_ACCESS_TOKEN` — [ADR-0062](adr/0062-order-expiration-scheduler-in-server-process.md)).
    `runExpireAbandonedOrders` (`lib/maintenance/expire-orders.js`) compartilha o advisory lock `724001336` entre agendador, CLI e `PUT /api/admin/orders` (retorna `{ skipped: true, reason: 'lock_not_acquired' }` em concorrência e `client.release(err)` se unlock falhar), reconcilia e cancela no MP antes de devolver estoque, preserva `in_process`/`authorized`/terminais, invalida `products:*` fora de `dryRun` quando `expiredCount > 0 || reconciledTerminalCount > 0` e dirige o toast de `AdminSales.js` (diferenciando lock ocupado, `skipped`, reconciliados, mantidos em análise e falhas, recarregando lista/stats só em mudança de estado — `ADR-0064`).
  - *Modal de detalhes e órfãos:* comprador (`customers`), endereço, item/qty/frete/total, `<time>` (`resolveOrderDateTime`), meio real (`formatGatewayPaymentDetail`), `status_detail`, IDs MP, `needs_manual_refund` (`admin_cancelled_without_api_refund` × aprovação tardia sem estoque — imutável frente a `approved` posterior gravando `late_approval_ignored` sem reabrir nem re-reservar estoque em `lib/domain/orders.js`, `ADR-0064`), `logistics_attention_required` e `needs_manual_reconciliation` (órfão pós-`503` retido fail-closed exibindo `external_reference: #<id>`).
  - *Estorno atômico e trava 409:* estorno opt-in via `claimOrderForRefund` (`refund_in_progress` `TTL 120s` sob `FOR UPDATE` → `409` se em curso) / `POST /v1/orders/{id}/refund` / `releaseOrderRefundClaim` em falha (sem passthrough `401`/`403`, com `429` + `Retry-After`) e trava `409` em cancelado (rastreio/estorno seguem operáveis).
  - *Timestamps dedicados de pedidos:* em `lib/domain/orders.js`, `updateAdminOrder` e `expireAbandonedOrders` mantêm **`paid_at`** e **`cancelled_at`** em `orders` (`migration 026`, [ADR-0059](adr/0059-orders-status-timestamps-paid-at-and-cancelled-at.md)), exibidos em `/minha-conta` e no modal/CSV de `AdminSales` e preservados ao editar rastreio.
- **Subaba 2 — "Produtos Internos":** CRUD via `AdminCrudBase` (§3) isolado em `modality = 'internal'` (`PUT`/`DELETE`/`reorder`), curadoria `☰` 1-based, nome *, valor * (`> 0`), imagens *, descrição, categoria (`≤ 100`, `normalizeProductCategory`, `hint` alinhado a §4.5), **estoque** *, **frete** (grátis, fixo ou calculado) e Rascunho/Publicado (Rascunho default, ADR-0029).
  - *Validação (`POST` / `PUT` parcial):* `PUT` envia só campos enviados preservando frete/estoque (default grátis só no `POST` — ADR-0051); `POST` e `PUT` aplicam validação fail-closed (`400`) rejeitando `stock` não numérico, negativo ou fracionário e `shipping_cost` inválido ou negativo (alinhado a `AdminSales.js` e ao `normalizePrice` estrito em `lib/api/utils.js`), mantendo `0` só quando omitido ou vazio no `POST` e rejeitando `stock: ''` e `shipping_cost: ''` (ou espaços) no `PUT` (`ADR-0064`). Vitrine exibe `"Venda direta"` e **"Comprar"** (ou esgotado se estoque = `0`).
- **Status independentes:** **Pagamento** (`Aguardando pagamento`, `Em análise`, `Autorizado`, `Aprovado`, `Recusado`, `Cancelado`, `Reembolsado`, `Contestado`) e **Pedido/Entrega** (`Aguardando pagamento`, `Pago`, `Em separação`, `Enviado` c/ código de rastreio, `Entregue`, `Cancelado`).
- **Auditoria:** mutações em produtos internos, `SINCRONIZAR PEDIDOS MP`, `EXPIRAR PEDIDOS ABANDONADOS` (com os `5` contadores reais — `expiredCount`, `reconciledToPaidCount`, `reconciledTerminalCount`, `keptPendingCount`, `errorCount` — disparando também em `reconciledTerminalCount > 0` ou `errorCount > 0`, `ADR-0064`), `ESTORNAR E CANCELAR PEDIDO` e `ATUALIZAR PEDIDO` gravam em `activity_logs` com identificador real.

## 5. Segurança, Usuários e Auditoria

### 5.1 Segurança — subabas
4 subabas horizontais (`AppIcon`): `shield` Verificação de Integridade | `database` Backup do Sistema | `lock` Rate Limiting | `zap` Cache do Sistema.

- **Verificação de Integridade** (`GET /api/admin/integrity`, `createAdminHandler`, `Segurança`, `30 req/min`, `getRedisInstance()`, `fs.promises`, `getAvailableBackups`, sem `error.message`; botão `"Atualizar"` `refresh`; faixa `"Sistema Saudável"` `checkCircle`): Banco (Conectado, latência, tamanho, conexões), Redis (Conectado, Upstash Redis) e Armazenamento (arquivos, tamanho).
- **Backup do Sistema** (`GET`/`POST /api/admin/backups`, `createAdminHandler`, `Segurança`, `10 req/min` mutações): backups diários + manual; `"Último Backup Realizado"` lista `.sql.gz.enc` e data extraída do nome via `getAvailableBackups` (`scripts/backup.js`, §8 #3) + tamanho KB pt-BR; botão `"Realizar Backup Agora"` (`download`, audita `CRIAR BACKUP`).
- **Rate Limiting** (`GET`/`POST`/`DELETE /api/admin/rate-limit`, `createAdminHandler`, `Segurança`, `30 req/min` mutações):
  - *Back-end e chaves:* `getRedisInstance()`, `?type=current_ip` via `getClientIP(req)`/`TRUST_PROXY`, `redisScan` paginado, cache `15s`, whitelist deduplicada, anti-CSV em `export_csv`, remoção por `rate_limit:<endpoint>:<ip>`, auditoria e set `rate_limit:whitelist`; diagnóstico em `GET /api/ip-diagnostico` (`requireAdmin: true` + rate limit). Prefixos centralizados em **`lib/api/rate-limit-keys.js`** (`45` prefixos reais do mais específico ao genérico — ex. `api:admin:backup:`, `api:public:posts:{list,search}:` — com normalização `::ffff:` na whitelist, preservação de IPv6 sem truncamento pelo último `:` e guarda `tests/unit/tests-hygiene/rate-limit-keys.test.js`).
  - *UI:* `"Atualizar"` (`refresh`), `"Bloqueados (0)"` (`lock`), `"Whitelist (0)"` (`checkCircle`), `"Auditoria"` (`history`), vazio `"Nenhum IP bloqueado no momento..."`, rodapé `"Atualização automática a cada 15s"`.
- **Cache do Sistema** (`GET`/`POST`/`DELETE /api/admin/cache`, `createAdminHandler` com `requireAdmin: true` — exclusivo cargo `admin` por executar `FLUSHDB` com `{ confirm: true }`, `503` sem `error.message` se falhar, `10 req/min`, audita `LIMPAR CACHE`): botão vermelho `"Limpar Cache Redis"`, status `"Redis Conectado"` (`checkCircle`), Erros, Fallbacks, Tamanho Local, Última Falha.
- **Rota auxiliar `/api/status`:** `?mode=health` público (`{ status: 'ok' }` — [ADR-0017](adr/0017-checagem-de-permissao-modulo-compartilhado-e-protecao-por-rota.md)); sem `?mode=health`, exige JWT (`getAuthToken` + `verifyToken`) sem expor `error.message`.

### 5.2 Usuários — subabas
- **Gestão de Usuários e Admins:** `+ Novo Usuário`, `"Total: N usuário(s) cadastrado(s)"`, tabela `ID | Usuário | Cargo | Último Login | Ações` (`Editar`, `Excluir`). Raiz: ID 1, `admin`, cargo `admin` (não pode ser excluído, renomeado nem ter cargo alterado; botão `Excluir` oculto). Form: Nome de Usuário/E-mail *, Senha (`lib/auth/password-policy.js`, [ADR-0031](adr/0031-password-policy-12-complexity-shared-module.md): **mínimo 12 caracteres** com maiúscula, minúscula e número, hash seguro, em branco na edição preserva atual), Cargo/Permissão *, `"Salvar"`.
- **Gestão de Cargos:** `"Gestão de Cargos e Permissões"`, `+ Novo Cargo`, tabela `ID | Nome do Cargo | Permissões Vinculadas | Ações`. Raiz: ID 3, `admin` (único com todas as 11 permissões por padrão; protegido contra exclusão/renomeação; IDs 1 e 2 removidos historicamente). Form: Nome * + 11 permissões (≥ 1 obrigatória), `"Salvar"`.
- **APIs (`/api/admin/users` e `/api/admin/roles`):** `createAdminHandler`, permissão `['Segurança', 'Usuários']`, `30 req/min` mutações, `parsePositiveInt`, proteção `admin`, `LOWER(username)`, `roleExists`, `404` pré-auditoria no `PUT`, validação por `permissionsList` (`lib/domain/permissions.js`) usando só payload validado; `Gestão de Dicas` sincronizada ao público ([ADR-0034](adr/0034-standardize-admin-gestao-de-dicas-and-public-dicas-do-dia.md)).

### 5.3 Auditoria
- **Título e API:** `"Histórico Global de Auditoria"` | `GET /api/admin/audit` (`createAdminHandler`, permissão `Auditoria`, `30 req/min`, busca e janela de datas validadas no servidor).
- **Filtros e tabela:** busca `"Buscar ações, usuários ou detalhes..."`, datas `dd/mm/aaaa hh:mm` (`DateTimeBRField`), `"Exportar CSV"`, `"Atualizar"`; cabeçalho `sticky`, `Data/Hora | Usuário | Ação Executada | Detalhes`, **50 registros/página**. Padrão `VERBO + OBJETO` em caixa alta com identificador real.
- **Capturas iniciais (20/10/2026):** `17:16:44 admin EXCLUIR CARGO (user)`, `17:13:10 admin EXCLUIR DICA (Teste 10)`, `17:13:05–17:12:56 admin EXCLUIR VÍDEO (6x undefined — bug corrigido em 21/10, §8 #2)`.

## 6. Mapa permissão → aba
| Permissão | Aba do painel (`AppIcon` + rótulo) |
|---|---|
| Visão Geral | `chart` — Visão Geral |
| Posts/Artigos | `fileText` — Posts/Artigos |
| Gestão de Músicas | `music` — Gestão de Músicas |
| Gestão de Vídeos | `video` — Gestão de Vídeos |
| Gestão de Produtos | `package` — Gestão de Produtos |
| Gestão de Vendas | `shoppingBag` — Gestão de Vendas |
| Gestão de Dicas | `lightbulb` — Gestão de Dicas |
| Configuração de Cabeçalho | `palette` — Configuração de Cabeçalho |
| Segurança | `lock` — Segurança |
| Usuários | `users` — Usuários |
| Auditoria | `history` — Auditoria |

## 7. Ligação entre painel e site público

| Site privado — aba administrativa | Site público — aba de exibição | Efeito no site público |
|---|---|---|
| Posts/Artigos | Reflexões & Estudos | Só registros **Publicado** aparecem em cartões/páginas (§3.1). |
| Gestão de Músicas | Músicas | Só registros **Publicado** aparecem na grade (§3.1). |
| Gestão de Vídeos | Vídeos | Só registros **Publicado** aparecem na grade (§3.1). |
| Gestão de Produtos | Produtos Religiosos (Modalidade A) | Só **Publicado** aparecem com botão **"Link para `<site>`"** (ML/Shopee/Amazon). |
| Gestão de Vendas | Produtos Religiosos (Modalidade B) e conta | Produtos internos c/ "Comprar" (MP) e consulta do comprador (`docs/ARQUITETURA_SITE_PUBLICO.md` §3.5, §5.1). |
| Gestão de Dicas | Dicas do Dia | Só **Publicado** aparecem no bloco fixo ao fim das abas. |
| Configuração de Cabeçalho | Todas as abas públicas | Título, subtítulo e banner 1100×320 em todas as abas. |
| Cache do Sistema | Todas as abas públicas | Limpa o cache Redis caso alterações não reflitam imediatamente. |

As regras gerais de quantidade ilimitada, exibição exclusiva de `Publicado` e não mistura seguem a definição única em **§3.1**. A aba pública `"Em Desenvolvimento"` não tem gestão no painel.

## 8. Estado atual e inconsistências

Todos os 25 itens históricos levantados no painel foram verificados/encerrados no código (`docs/adr/`, `CHANGELOG.md`):

| # | Item | Resolução / Referência |
|---|---|---|
| 1 | Painel vazio nas capturas vs site público | **Confirmado (27/10/2026):** divergência transiente sem defeito; mesmo `DATABASE_URL`, Redis (`cacheKeys`) e CDN ≤ 5 min validados |
| 2 | Log `EXCLUIR VÍDEO` gravava `undefined` | **Corrigido (21/10/2026):** registra `deletedVideo.titulo` (`pages/api/admin/videos.js`) |
| 3 | Data do backup divergia do nome (`mtime`) | **Corrigido (27/10/2026):** `/api/admin/backups` usa `getAvailableBackups` ordenado pela data do nome |
| 4 | Nomenclatura `Gestão de Dicas` × `Dicas do Dia` | **Padronizado (02/11/2026, [ADR-0034](adr/0034-standardize-admin-gestao-de-dicas-and-public-dicas-do-dia.md)):** painel e permissão `Gestão de Dicas`; público `Dicas do Dia` |
| 5 | Padrões de publicação divergentes | **Encerrado (29/10/2026, [ADR-0029](adr/0029-unificacao-published-default-false.md)):** `published DEFAULT false` nas 5 tabelas (migration `020`) + `schema-sources.test.js` |
| 6 | Dicas sem `"Exportar CSV"` | **Corrigido (27/10/2026):** `AdminDicas` com `exportable` e `exportColumns` (`utils/csvExport.js`) |
| 7 | Política de senha mínima de 6 caracteres | **Executado (30/10/2026, [ADR-0031](adr/0031-password-policy-12-complexity-shared-module.md)):** `lib/auth/password-policy.js` exige ≥ 12 chars (A-Z, a-z, 0-9) |
| 8 | Exclusão/alteração do usuário/cargo `admin` | **Corrigido (21/10/2026):** API recusa `400`; UI oculta `"Excluir"` via `canDelete` |
| 9 | Data `mm/dd/yyyy` e upload em inglês | **Corrigido (27/10/2026):** `"Escolher arquivo"` (`aria-live`), `DateTimeBRField.js` (`dd/mm/aaaa hh:mm`) e decimal pt-BR |
| 10 | Confirmação de exclusão nos CRUDs | **Confirmado (27/10/2026):** todos os 8 CRUDs usam modal único Cancelar/Excluir em `AdminCrudBase` |
| 11 | Reordenação de posts enviava `position = 0` | **Corrigido (21/10/2026):** `utils/reorder.js` passou a enviar posições 1-based |
| 12 | `PUT /api/products` ignorava `reorder` | **Corrigido (21/10/2026):** branch `reorder` em `pages/api/products.js` com cache e auditoria |
| 13 | Reordenação sem auditoria/validação em vídeos | **Corrigido (21/10/2026):** 3 endpoints auditam identificador real e validam `id`/`position` |
| 14 | `"Puxar Dados"` ML `500` sem OAuth e log `name` | **Corrigido (29/10/2026, [ADR-0028](adr/0028-importacao-mercado-livre-preview-e-preco-positivo.md)):** exige `ML_ACCESS_TOKEN` para API; fallback `og:image` (`422`/`502`), preço `> 0`, `#wid`/`MLBU` |
| 15 | Categoria vazia em produto dava `"Bad Request"` | **Corrigido (29/10/2026):** `category: ''` vira `undefined` (`geral` no create); `useAdminCrud` exibe `data.message` e erro de campo |
| 16 | Unificação de publicação (`published`, `false`) | **Executado (29/10/2026, [ADR-0029](adr/0029-unificacao-published-default-false.md)):** migration `020` (`publicado`→`published`), índices `012` e guarda estática |
| 17 | Navegação lateral recolhível/drawer `≤ 1024px` | **Implementado (07/11/2026, [ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)):** `Sidebar.js` (`72px`/`260px`, `inert`, `Escape`), subabas horizontais e limpeza `AdminUsers.js` |
| 18 | Ícones SVG uniformes no lugar de emojis | **Implementado (07/11/2026, [ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)):** `AppIcon` (`components/UI/icons.js`, `24×24`, `strokeWidth="2"`) |
| 19 | Semântica unificada de botões | **Implementado (07/11/2026, [ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)):** CSS alinhado a `--color-primary-500`, `--color-border-light` e `--color-error-500` |
| 20 | Raios (`8px`/`12px`), buscas e fim de `style` inline | **Implementado (07/11/2026, [ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)):** CSS Modules c/ foco duplo azul e remoção de seletores mortos |
| 21 | Gestão de Vendas (§4.8), MP e clientes | **Implementado (08/11/2026, [ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md)):** `AdminSales.js`, `/api/admin/{orders,internal-products}`, webhook e contas |
| 22 | Expiração JWT pós-1h dava `401` crus | **Corrigido (21/11/2026, [ADR-0043](adr/0043-admin-inactivity-timeout-and-unified-401-session-guard.md)):** timeout 1h (`useAdminInactivityTimeout.js`), `/api/auth/refresh`, guarda `401` e banner `login.js` |
| 23 | Hardening Ciclo 1 (`settings`/`upload`/`fetch`/`rate`/`dicas`) | **Corrigido (22/11/2026):** RBAC `Configuração de Cabeçalho` + `safeUnlink` `403`, rate limit `30`, auditoria, anti-SSRF e `DELETE dicas` `400` |
| 24 | Hardening Ciclo 2 (`API-AC-01`–`08`, `PA-01`–`03`) | **Corrigido (28–29/11/2026, `077d71d7`, [ADR-0047](adr/0047-api-hardening-auth-refresh-uploads-rate-limit-and-cors.md), [CHANGELOG.md](../CHANGELOG.md)):** `HS256`/refresh atômico/`sharp`/RBAC fail-closed/`rate-limit`/`stats` `7`q/`503` cache/redirects/`void` |
| 25 | Normalização e paridade de `Categoria` | **Corrigido (29/11/2026, `e5c8bc6a`, [CHANGELOG.md](../CHANGELOG.md)):** `normalizeProductCategory()` em `lib/api/utils.js`, `max(100)`, `null`→`''` e `hint` |

## 9. Regras de proteção do painel administrativo
- Não renomear abas, permissões nem a ordem das abas sem pedido; renomear uma permissão exige migração dos cargos já salvos.
- A navegação principal do painel segue o modelo exclusivo de **barra vertical na lateral esquerda** com modos recolhido (somente ícones) e expandido (ícones + nomes das abas) e controle suave de alternância (§2.2); não aplicar essa barra lateral automaticamente ao Site Público.
- Toda nova aba do painel deve ter uma permissão correspondente em Gestão de Cargos e aparecer na tabela da seção 6.
- **Gestão de Produtos × Gestão de Vendas:** a Gestão de Produtos (§4.5) cuida só dos produtos com link externo de marketplace (Mercado Livre, Shopee, Amazon); a Gestão de Vendas (§4.8) cuida só das vendas internas pagas pelo Mercado Pago. Não misturar pedidos internos com compras, cliques ou direcionamentos para os marketplaces, nem levar pagamento ou pedido para a Gestão de Produtos.
- **Proteção do `admin` (implementadas — ver §8, item 8):**
  - O usuário `admin` e o cargo `admin` não podem ser excluídos: a API deve recusar a exclusão e o painel não deve oferecer a ação.
  - O usuário `admin` vem e permanece vinculado ao cargo `admin`; esse vínculo não pode ser alterado.
  - O cargo `admin` é o único que vem habilitado por padrão com todas as permissões existentes; os demais cargos nascem com as permissões marcadas no formulário.
- Toda ação de criar, editar, excluir ou configurar deve gerar um registro de Auditoria com título/identificador real (nunca `undefined`).
- A reordenação por arrastar grava posições **1-based** (`utils/reorder.js`): a primeira posição da página 1 é `1`. Os schemas dos endpoints exigem `position` positiva — não voltar a 0-based.
- Manter a identidade visual compartilhada com o Site Público (§1.1 e `design-system/MASTER.md`), utilizando exclusivamente os tokens de `pages/styles/variables.css`, e o padrão estrutural e de fluxo da seção 3 em novas telas de conteúdo.
- Nunca expor senhas; manter o hash seguro. Não registrar senhas nos logs.
- **Autorização server-side obrigatória (fail-closed):** toda rota administrativa (`/api/admin/*` e operações administrativas em `/api/products`, `/api/settings`, `/api/upload-image`, `/api/ip-diagnostico`, `/api/cleanup-test-data` — esta última também bloqueada com `404` em produção, restrita ao cargo `admin`, `10 req/min` e auditada) deve validar JWT e permissão no servidor via `checkRolePermission` (`lib/api/permissions.js`) ou `requireAdmin`, em modo fail-closed para cargos não-`admin` — nunca depender apenas da ocultação de abas/botões na UI.
- **Anti-SSRF, rate limit e erros seguros nas APIs:** integrações externas iniciadas pelo servidor (`fetch-ml`, `fetch-spotify`, `fetch-youtube`) devem restringir domínios/protocolos permitidos, bloquear loopback/redes privadas/link-local e aplicar timeout e rate limit; falhas inesperadas (`HTTP 500`) nunca devem expor `error.message` cru do banco, driver ou stack ao cliente.

> As regras de processo do agente estão em `AGENTS.md` §0.2.
