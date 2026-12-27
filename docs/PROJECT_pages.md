# Análise da Pasta `/pages`

> **Data da análise:** 23/09/2026 (atualização integral — processo sequencial arquivo por arquivo)
> **Último acréscimo pontual:** 27/12/2026 (Proteção de `/pages/checkout/[id].js` contra `href-interpolation-failed`: `resolveValidCheckoutProductId` valida inteiro positivo `/^[1-9]\d*$/` antes de redirecionar para `/entrar` ou consultar `/api/checkout`, e `buildSafeCheckoutNextPath` protege fallbacks `401`). Anteriores: 26/12/2026 (Fechamento de `REQ-MP-09` e `REQ-MP-11` — [`ADR-0070`](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md): `/pages/api/webhooks/mercadopago.js` encaminha `totalAmount`/`paidAmount`/`currencyId` e sinaliza `financialMismatch: true` sem invalidar cache em divergência; `/pages/api/checkout.js` propaga metadados financeiros de `createMercadoPagoPayment` para `attachOrderPaymentInfo`); 26/12/2026 (`ADR-0069`).
> **Objetivo:** Documentar todos os arquivos da pasta `/pages`, descrevendo localização exata, arquivos acionados/relacionados, propósito e funcionalidades de cada um.
> **Total de arquivos analisados:** 42

---

## Índice

1. [Visão Geral](#visão-geral)
2. [Estrutura de Arquivos e Pastas](#estrutura-de-arquivos-e-pastas)
3. [Páginas Raiz (`/pages`)](#1-páginas-raiz)
4. [API Pública (`/pages/api`)](#2-api-pública)
5. [API Admin (`/pages/api/admin`)](#3-api-admin)
6. [API Autenticação (`/pages/api/auth`)](#4-api-autenticação)
7. [Helper de API (`/pages/api/helper`)](#5-helper-de-api)
8. [Blog (`/pages/blog`)](#6-blog)
9. [Estilos (`/pages/styles`)](#7-estilos)

---

## Visão Geral

A pasta `/pages` é o coração do frontend e das rotas de API do projeto Next.js "Caminhar". Ela concentra:

- **6 páginas raiz** — o app wrapper, o documento HTML customizado, a home pública, o painel administrativo, a vitrine do Design System e a página de login (`/login`).
- **10 endpoints de API pública** — conteúdos acessíveis sem autenticação (posts, músicas, vídeos, dicas, produtos, configurações, status, upload, placeholder, cleanup) com cache, rate limiting e paginação padronizados.
- **16 endpoints administrativos** — 15 em `pages/api/admin/` (CRUDs e ferramentas de gestão, todos protegidos pelo handler factory `createAdminHandler()`) **mais `pages/api/ip-diagnostico.js`**, que fica na raiz de `pages/api/` mas usa o mesmo factory com `requireAdmin: true`.
- **4 endpoints de autenticação** — login, logout, verificação de token e renovação via refresh token.
- **1 helper** reutilizável de paginação e **1 rota de uploads** (`pages/api/uploads/[...path].js`, alvo do `rewrite` de `/uploads/*`).
- **2 páginas de blog + 1 CSS Module** — listagem e detalhe de posts com SSR direto ao banco.
- **5 arquivos de estilo** — tokens CSS, reset global e CSS Modules de home, login e design system.

Arquivos com função puramente utilitária (helper) ou de suporte visual (CSS) foram agrupados em suas respectivas seções para facilitar a leitura.

---

## Estrutura de Arquivos e Pastas

```text
/pages
├── 404.js                      # Página 404 canônica (/404)
├── _app.js                     # App wrapper global (providers, Toaster, router events)
├── _document.js                # Documento HTML customizado (SEO, CSP, CSS crítico)
├── index.js                    # Home pública
├── admin.js                    # Painel administrativo
├── login.js                    # Página de login geral (/login)
├── entrar.js                   # Acesso/cadastro de visitante e Sign in with Google (/entrar)
├── minha-conta.js              # Painel do visitante e compras internas (/minha-conta)
├── design-system.js            # Vitrine do Design System
├── checkout/
│   └── [id].js                 # Checkout transparente Mercado Pago (/checkout/[id])
├── api/
│   ├── checkout.js             # Criação e consulta de pagamento interno (Modalidade B)
│   ├── customer/
│   │   ├── auth.js             # Sessão, cadastro, perfil e login Google do visitante
│   │   └── orders.js           # Pedidos internos e reconciliação ativa do visitante
│   ├── posts.js                # Posts: GET público (rota somente leitura)
│   ├── musicas.js              # Músicas públicas (paginado, busca, ordenação)
│   ├── videos.js               # Vídeos públicos (paginado, busca, ordenação)
│   ├── dicas.js                # Dicas públicas (paginado)
│   ├── products.js             # Produtos: GET público + painel (exige 'Gestão de Produtos')
│   ├── settings.js             # Configurações do sistema (GET/POST/PUT)
│   ├── status.js               # Health check e diagnóstico
│   ├── upload-image.js         # Upload de imagens (multipart)
│   ├── placeholder-image.js    # Serve a imagem hero da home
│   ├── cleanup-test-data.js    # Limpeza de dados de teste (DELETE)
│   ├── ip-diagnostico.js       # Diagnóstico de topologia XFF (admin-only, GET)
│   ├── auth/
│   │   ├── login.js            # Login (web + API externa)
│   │   ├── logout.js           # Logout e revogação de refresh token
│   │   ├── check.js            # Verificação de token JWT
│   │   └── refresh.js          # Renovação de access token
│   ├── admin/
│   │   ├── posts.js            # CRUD admin de posts
│   │   ├── musicas.js          # CRUD admin de músicas
│   │   ├── videos.js           # CRUD admin de vídeos
│   │   ├── dicas.js            # CRUD admin de dicas
│   │   ├── users.js            # CRUD admin de usuários
│   │   ├── roles.js            # Gestão de papéis e permissões
│   │   ├── audit.js            # Consulta de logs de auditoria
│   │   ├── stats.js            # Estatísticas do dashboard
│   │   ├── integrity.js        # Diagnóstico de integridade (5 dimensões)
│   │   ├── backups.js          # Gestão de backups do banco
│   │   ├── cache.js            # Gestão e métricas do cache
│   │   ├── rate-limit.js       # Gestão de rate limiting (Redis)
│   │   ├── fetch-youtube.js    # Metadados de vídeo do YouTube (oEmbed)
│   │   ├── fetch-spotify.js    # Metadados de música do Spotify
│   │   ├── fetch-ml.js         # Dados de produto do Mercado Livre
│   │   ├── orders.js           # Gestão admin de pedidos internos, estorno opt-in e expiração
│   │   └── internal-products.js # CRUD admin de produtos internos (Modalidade B)
│   ├── webhooks/
│   │   └── mercadopago.js      # Webhook Mercado Pago HMAC-SHA256 v2 (Orders API)
│   ├── uploads/
│   │   └── [...path].js        # Serve arquivos de <cwd>/uploads (rewrite de /uploads/*)
│   └── helper/
│       └── pagination.js       # Helper de paginação (não é endpoint)
├── blog/
│   ├── index.js                # Listagem de posts (SSR)
│   ├── [slug].js               # Detalhe de post (SSR)
│   └── Blog.module.css         # CSS Module do blog
└── styles/
    ├── globals.css             # Reset + base tipográfica
    ├── variables.css           # Design tokens (CSS Custom Properties)
    ├── Home.module.css         # CSS Module da home
    ├── Login.module.css        # CSS Module da página de login
    ├── DesignSystem.module.css # CSS Module da vitrine
    ├── NotFound.module.css     # CSS Module da página 404
    └── CustomerPages.module.css # CSS Module de /entrar, /minha-conta e /checkout/[id]
```

> **Nota:** o CRUD administrativo de produtos não existe como rota separada — é gerenciado pelo endpoint público `/pages/api/products.js` em modo autenticado (sem `?public=true`).

---

## 1. Páginas Raiz

### `/pages/_app.js`

- **Caminho:** `/pages/_app.js`
- **Arquivos acionados/relacionados:**
  - `pages/styles/globals.css` — estilos globais importados na inicialização.
  - `hooks/index.js` (via `../hooks`) — fornece `PerformanceProvider` e `usePerformance`.
  - `react-hot-toast` (dependência externa) — componente `<Toaster>`.
  - `next/router` — eventos de rota (`routeChangeComplete`).
  - Envolve todas as páginas da aplicação (toda a árvore renderizada passa por ele).
- **Propósito:** Componente raiz Next.js que envolve todas as páginas da aplicação.
- **Funcionalidades:**
  - Importa os estilos globais (`globals.css`).
  - Configura o sistema de notificações `react-hot-toast` (`<Toaster>`) posicionado no topo direito, com duração de 5 segundos e estilos de sucesso/erro baseados nas CSS Custom Properties (`--color-success-100`/`--color-success-800` e `--color-error-100`/`--color-error-800`) com os 8 fallbacks hex canônicos vigiados e validados por contraste AA (`≥ 4,5:1`) pelo invariante `#23` de `css-tokens.test.js`.
  - Monitora mudanças de rota via `router.events` — o log `[Router] Route changed to:` só é ativado quando `NEXT_PUBLIC_LOG_ROUTE_CHANGES=true` (variável de ambiente configurável).
  - Realiza cleanup do event listener (`router.events.off`) para evitar memory leaks.
  - **Monitoramento de performance:** envolve toda a árvore com `<PerformanceProvider>` e monta o componente `<PerformanceMonitor />` (que chama `usePerformance()` e não renderiza nada no DOM), ativando a coleta de Web Vitals em todas as páginas.

### `/pages/_document.js`

- **Caminho:** `/pages/_document.js`
- **Arquivos acionados/relacionados:**
  - `lib/seo/config.js` — objeto `siteConfig` (idioma `pt-BR`, URL canônica, nomes da aplicação, `msapplication-tooltip`).
  - `components/Performance/CriticalCSS.js` — `extractCriticalCSS()` (o CSS bruto vive em `components/Performance/styles/criticalCSSRaw.js`).
  - `public/favicon.ico` — favicon referenciado no `<Head>`.
- **Propósito:** Personaliza o HTML document raiz com otimizações de performance, segurança e SEO.
- **Funcionalidades:**
  - **CSS crítico inline** gerado por `extractCriticalCSS()` e **cacheado em nível de módulo** (`cachedCriticalCSS`) — executado apenas na primeira requisição SSR e reaproveitado nas demais.
  - **Preconnect** para domínios essenciais: `fonts.googleapis.com`, `fonts.gstatic.com`, `www.youtube.com`, `img.youtube.com`, `open.spotify.com`, `i.scdn.co`.
  - **DNS prefetch** para os mesmos domínios de fontes, YouTube e Spotify.
  - **Google Fonts** com `font-display: swap`: Inter (400–700) e Playfair Display (400–700, normal/itálico) — evita FOIT.
  - **Referrer Policy & Content Security Policy (CSP):** `<meta name="referrer" content="strict-origin-when-cross-origin" />` alinhada a `next.config.js` e CSP restritiva: `default-src 'self'`, scripts de YouTube, Spotify, Mercado Pago (`sdk.mercadopago.com`, `*.mercadopago.com`, `*.mercadopago.com.br`, `*.mercadolibre.com`, `http2.mlstatic.com`) e Sign in with Google (`https://accounts.google.com/gsi/client`, além de `'unsafe-eval' 'unsafe-inline'` para o Next.js), estilos de Google Fonts e `https://accounts.google.com/gsi/style`, imagens de `data:`/`https:`/`blob:`, frames de YouTube, Spotify, Mercado Pago/3DS (`*.mercadopago.com`, `*.mercadopago.com.br`, `*.mercadolibre.com`, `*.mlstatic.com`) e `https://accounts.google.com/gsi/`, `connect-src 'self' https: https://accounts.google.com/gsi/`, `object-src 'none'`, `upgrade-insecure-requests`.
  - **Permissions Policy** restritiva (geolocation, câmera, microfone, USB, accelerometer, magnetometer bloqueados; `gyroscope=(self)`, sem `payment=()` para viabilizar desafio 3DS em iframe — `ADR-0069`).
  - **Meta tags PWA**: `theme-color` adaptável (light `#fafafa` / dark `#171717`), `apple-mobile-web-app-capable`, `apple-mobile-web-app-title`, `msapplication-*` (tooltip, starturl, navbutton-color `#fafafa`) — os 3 hexes obrigatórios em `<meta>` seguem `--color-bg-primary` e `--color-bg-inverse` via allowlist token-backed do invariante `#23` de `css-tokens.test.js`.
  - Link canônico base e favicon.
  - Script inline que remove o CSS crítico após o `load` completo da página (com `setTimeout` de 100ms) e registra `performance.mark('document_loaded')`.

### `/pages/index.js`

- **Caminho:** `/pages/index.js`
- **Arquivos acionados/relacionados:**
  - `pages/styles/Home.module.css` — CSS Module da página.
  - `pages/api/settings.js` — `fetch('/api/settings')` para título e subtítulo dinâmicos.
  - `pages/api/placeholder-image.js` — URL estável da imagem hero (`/api/placeholder-image`).
  - `components/Features/ContentTabs` e `components/Features/Testimonials` — componentes renderizados abaixo do hero.
  - `public/favicon.ico` — ícone declarado no `<Head>`.
- **Propósito:** Página inicial pública do projeto "O Caminhar com Deus".
- **Funcionalidades:**
  - Carrega configurações (título e subtítulo) via `fetch('/api/settings')` com **cache em `sessionStorage`** (TTL de 1 minuto) e fallback para valores padrão.
  - Usa URL **estável** da imagem hero (`/api/placeholder-image`) — o timestamp `?t=${Date.now()}` foi removido, evitando anular a cada carregamento o cache agressivo (`immutable`) definido no endpoint.
  - Exibe header com título, subtítulo, indicador de erro de configurações e imagem hero (`<img loading="lazy">`).
  - Renderiza os componentes `ContentTabs` e `Testimonials`.
  - SEO dinâmico via `next/head` (title e meta description).
  - **Feedback de erro:** estado `settingsError` exibe a mensagem "Configurações temporariamente indisponíveis" abaixo do subtítulo quando a API falha ou retorna status não-OK.

### `/pages/admin.js`

- **Caminho:** `/pages/admin.js`
- **Arquivos acionados/relacionados:**
  - `components/Admin/styles/login.module.css`, `tabs.module.css`, `form.module.css`, `misc.module.css` — CSS Modules mapeados manualmente em um objeto `styles` unificado (evita conflito de classes homônimas entre módulos).
  - `components/Admin/AdminDashboard`, `AdminPosts`, `AdminMusicas`, `AdminVideos`, `AdminProducts`, `AdminDicas`, `AdminUsers`, `AdminAudit` — componentes de gestão por aba.
  - `components/Admin/Tools/IntegrityCheck`, `Tools/RateLimitViewer` e `Managers/BackupManager`, `Managers/CacheManager` — sub-abas de Segurança.
  - `pages/api/auth/login.js`, `auth/check.js`, `auth/logout.js` — autenticação.
  - `pages/api/settings.js` — leitura e gravação de título/subtítulo (GET e PUT).
  - `pages/api/upload-image.js` — upload da imagem principal (`uploadType=setting_home_image`).
  - `react-easy-crop` (Cropper) e `react-hot-toast` — dependências externas.
- **Propósito:** Painel administrativo completo para gestão de todo o conteúdo do site (934 linhas).
- **Funcionalidades:**
  - **Autenticação:** login via `POST /api/auth/login` com `credentials: 'include'`, verificação de sessão via `GET /api/auth/check` (com `AbortController` para cancelamento), redirect pós-login para `/admin` e logout que limpa a sessão e recarrega a página.
  - **Controle de permissões:** cada aba é exibida conforme `hasPermission(permission)` — usuários com `role === 'admin'` têm acesso total; demais dependem do array `permissions`.
  - **Upload e crop de imagens:** `react-easy-crop` com proporção 1100:320, zoom ajustável (1–3), funções utilitárias `resizeImage()` (máx. 1100px de largura) e `getCroppedImg()` (saída WebP), preview com estatísticas de compressão (economia percentual).
  - **Abas de gestão:** Visão Geral (dashboard), Posts/Artigos, Gestão de Músicas, Gestão de Vídeos, Gestão de Produtos, Gestão de Dicas.
  - **Configuração de Cabeçalho:** edição de título, subtítulo e imagem principal com preview em tempo real e envio para `/api/upload-image` (`uploadType=setting_home_image`).
  - **Segurança:** quatro sub-abas — Verificação de Integridade (`<h2>`/`<h3>` e skeleton com `role="status"`/`aria-busy="true"`), Backup do Sistema (`<h2>`/`<h3>` e `role="status"`), Rate Limiting (`<h2>`, skeleton com `role="status"`/`aria-busy="true"`, erro inline `#rate-limit-blocked-error`, input whitelist com `name`/`aria-invalid`/`aria-describedby` e paginação `aria-live="polite"`) e Cache do Sistema — com ícone de subaba marcado `aria-hidden="true"` e navegação por teclado (`roving tabindex`, `ArrowLeft`/`ArrowRight`/`Home`/`End` via `utils/keyboardNavigation.js` mantendo `checkAdminInactivity()`).
  - **Acessibilidade, previews e pt-BR (`22/12/2026` e `23/12/2026`):** alerta `permissionsLoadFailed` usa `<h2 className={styles.alertTitle}>`, prévia do cabeçalho usa hierarquia `h1 → h2` (`Visualização`) `→ h3` (`{title}`), tela de carregamento mantém `role="status"` único no `<Spinner />` (sem duplicar no `<p aria-hidden="true">`), campos `site_title`/`site_subtitle` definem `name`, prévias de cabeçalho usam `alt` em pt-BR (`"Pré-visualização do cabeçalho selecionado"` via estado `imagePreviewUrl` com `useEffect` + `URL.revokeObjectURL` no cleanup / `"Pré-visualização da imagem selecionada"`). (`933` linhas.)

### `/pages/design-system.js`

- **Caminho:** `/pages/design-system.js`
- **Arquivos acionados/relacionados:**
  - `components/UI` (índice) — `Button`, `Input`, `TextArea`, `Select`, `Card`, `Modal`, `Spinner`, `Badge`, `Alert`, `Toast`.
  - `components/Layout` (índice) — `Container`, `Grid` (inclui `Grid.Responsive`), `Stack`, `Sidebar`.
  - `pages/styles/DesignSystem.module.css` — CSS Module da página.
- **Propósito:** Página de demonstração e documentação visual do Design System da aplicação.
- **Funcionalidades:**
  - SEO marcado com `<meta name="robots" content="noindex, nofollow" />` (fora do sitemap público).
  - Exibe a paleta de cores: primária (Azul Serenidade), secundária (Dourado Luz) e cores de feedback (sucesso, erro, aviso, info).
  - Demonstra todos os componentes UI: Button (6 variantes, 4 tamanhos, 3 estados), Input (4 variações, incluindo erro e com ícone `AppIcon`), Select, TextArea (com contador de caracteres).
  - Cards em 3 variantes (default, elevated, outlined) + interativo + com header/footer + com mídia.
  - Badges (8 variantes + Counter + Dot com pulse), Alerts (4 variantes), Spinners (5 variantes + Container).
  - Modal demonstrativo e Toast de notificação.
  - Componentes de layout: Stack (vertical/horizontal) e Grid Responsivo.
  - Utiliza ícones vetoriais `AppIcon` (`components/UI/icons.js`, substituindo emojis decorativos desde 28/11/2026) e mantém referência funcional ao catálogo de tokens e componentes.

### `/pages/login.js`

- **Caminho:** `/pages/login.js`
- **Arquivos acionados/relacionados:**
  - `pages/styles/Login.module.css` — CSS Module da página.
  - `components/UI` (`Button`) e `utils/resolve-next` (`resolveNext` — destino pós-login, lido de `router.query`).
  - Contrato da API: `POST /api/auth/login` com `{ username, password }` (cookie `httpOnly`).
- **Propósito:** página de login geral do site, na rota `/login` (spec em `design-system/pages/login.md`, override do MASTER).
- **Funcionalidades:**
  - Formulário com validação por campo no `blur` e no submit, com mensagens próprias para credenciais inválidas, rate limit, falha de rede e campos vazios (`MSG`), acessível via `<a href="#main-content" className="skip-link">` → `<main id="main-content">`.
  - Envio via `fetch('/api/auth/login', …)` e, no sucesso, `router.push(resolveNext(router.query))`.
  - Campo de senha com botão mostrar/ocultar (`EyeIcon` inline), `aria-invalid`/`aria-describedby` ligados às mensagens de erro e `aria-busy` no submit; inputs desabilitados durante o carregamento; `noValidate` no `<form>` (a validação é a própria).
- **Observação:** arquivo **criado em 03/10/2026** (commit `73dbc86`, depois ajustado em 04/10/2026 por `5beabc7`) — ambos posteriores à análise de 23/09/2026, data do cabeçalho deste documento; ver "Histórico de Mudanças Relevantes".

### `/pages/404.js`

- **Caminho:** `/pages/404.js`
- **Arquivos acionados/relacionados:**
  - `pages/styles/NotFound.module.css` — CSS Module exclusivo da página 404 (substituiu os estilos inline em 28/11/2026).
  - `lib/seo/config.js` — `siteConfig.name`.
- **Propósito:** Página canônica de erro 404 do Pages Router (criada em 02/11/2026).
- **Funcionalidades:**
  - Renderizada estaticamente para rotas inexistentes ou respostas SSR com `{ notFound: true }`.
  - SEO marcado com `<meta name="robots" content="noindex, follow" />`.
  - Acessibilidade com `<a href="#main-content" className="skip-link">`, `<main id="main-content">` e botão de retorno para `/` (`.homeLink`) com área mínima de toque (`min-height: 44px`), `--border-radius-lg` e foco duplo `:focus-visible`.

---

### Área do Visitante e Fluxo Google (pós-08/10/2026 — ADR-0037 / ADR-0042 / ADR-0063)

- **`/pages/entrar.js` (`515` linhas):** página pública de login/cadastro do visitante e botão oficial Sign in with Google (`https://accounts.google.com/gsi/client`, `ux_mode: 'popup'`). Obtém o desafio `nonce` via `fetchGoogleNonce()` (`GET /api/customer/auth?googleNonce=1`, `cache: 'no-store'`) em paralelo ao SDK GIS, injeta `nonce` em `google.accounts.id.initialize(...)` (redirecionando se já autenticado) e renova `nonce` incrementando `googleRetryCount` em erros distintos de `503` e `429`. Suas abas de acesso (`Já tenho conta` / `Criar conta`) implementam `roving tabindex`, `aria-controls="panel-customer-auth"`, `role="tabpanel"` e navegação por teclado via `utils/keyboardNavigation.js`; todos os `4` campos (`name`, `email`, `phone`, `password`) declaram `name`, `aria-invalid` e `aria-describedby="customer-auth-error"`. Usa `utils/resolve-next` para redirecionamento pós-login, deriva `googleStatus` sincronamente (`loading` ou `unconfigured`) para evitar flash do divisor `"ou"`, aplica timeout de `10 s` no carregamento do SDK com botão de retry, bloqueia submissão dupla concorrente via `submittingRef` e aplica `inert` no contêiner do botão Google durante `submitting`. Spec em `design-system/pages/customer.md` (CSS Module `pages/styles/CustomerPages.module.css`).
- **`/pages/minha-conta.js`:** painel do visitante autenticado (`GET/PUT /api/customer/auth` e `GET /api/customer/orders`), anunciando `"Carregando informações da sua conta..."` com `role="status"` apenas enquanto `loading` for verdadeiro (evitando falso anúncio em falha `!customer && !loading`, onde exibe `.pageSubtitle`), exibindo perfil, indicador condicional `.accountMethodRow` (`.badgeInfo` `"Conta vinculada ao Google"` quando `customer.google_linked` e `.accountMethodHint` orientando `"Continuar com o Google"` quando `!customer.has_password` — ADR-0063), endereço padrão, compras internas (Modalidade B), status de pagamento, rastreamento via `lib/payment/payment-status-messages.js` (suportando `ticket`/`boleto`/`bolbradesco` sem duplicar rótulo e card 3DS com link `.actionLink` HTTPS `sanitizeExternalHttpsUrl` quando `status_detail === 'pending_challenge'` em status transitório — `ADR-0066`/`ADR-0069`), renovação única em `401` de `/api/customer/orders` via `utils/customerSessionRefresh.js` (e alerta de `429`), logout protegido contra duplo clique (`loggingOut`) e sem redirecionamento em erro, campo `Código de rastreio` condicionado ao andamento (`resolveTrackingCodeDisplay`) e datas formatadas por `utils/format-order-date.js` (`resolveOrderDateTime` em `dd/mm/aaaa - HH:mm:ss` em `.orderDetailsGrid` + `.orderDatesRow`) — `design-system/pages/customer.md` e `ADR-0059`.
- **`/pages/checkout/[id].js`:** checkout transparente para compra direta com Mercado Pago (PIX, débito `debelo`/pré-pago condicional via `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD`, crédito com reset de parcelas ao trocar/limpar BIN e boleto `id: 'boleto'`), bloqueando no submit cruzamentos incompatíveis `credit_card` ↔ `debit_card` antes de tokenizar (mantendo `debit_card` + `prepaid_card` com aviso `typeMismatch`), validando `id` inteiro positivo (`/^[1-9]\d*$/`) via `resolveValidCheckoutProductId` antes de redirecionar para `/entrar` (`buildSafeCheckoutNextPath` garante `?next=/checkout/<id>` seguro e protege fallbacks `401`, evitando `href-interpolation-failed` em URLs com template `/checkout/[id]`) ou consultar `/api/checkout`, inicializando SDK v2 sem `trackingDisabled: true`, carregando `https://www.mercadopago.com/v2/security.js` (`view="checkout"`) e propagando `MP_DEVICE_SESSION_ID` em `X-Meli-Session-Id` (`ADR-0066`), consumindo `TRANSIENT_PAYMENT_STATUSES` compartilhado e `utils/customerSessionRefresh.js` (`handleCheckoutSubmit` e `verifyOrderStatus`). Aplica `radiogroup` WAI-ARIA (`roving tabindex` + setas/`Home`/`End` via `utils/keyboardNavigation.js`), tokens `autoComplete` WHATWG no endereço, associação de hints/erros via `aria-describedby`/`aria-invalid`, card `"Verificação de Segurança 3DS"` com link `.actionLink` estritamente `https:` (`sanitizeExternalHttpsUrl`) em `pending_challenge`, links de comprovante em `.actionLink` e hierarquia `<h1>` → `<h2>` (`.alertTitle`) nos estados de loading, erro bloqueante e resumo (`ADR-0069`).

---

## 2. API Pública

Todos os endpoints públicos seguem o mesmo padrão: validação de método HTTP, paginação, cache via `getOrSetCache`, rate limiting via `checkRateLimit` e respostas padronizadas `{ error, message }` em caso de falha.

> **Fora desta seção, mas na raiz de `pages/api/`:** `ip-diagnostico.js` é admin-only (`requireAdmin: true`) e está documentado na seção 3 (API Admin) — ele não conta entre os 10 públicos.

### `/lib/api/pagination.js`

- **Caminho:** `/lib/api/pagination.js`
- **Arquivos acionados/relacionados:**
  - Importado por `pages/api/dicas.js` (`paginate`, `buildPaginationMeta`, `paginatedResponse`) e `pages/api/products.js` (`paginate`).
  - Não importa nenhum arquivo — é um módulo puro, sem dependências.
- **Propósito:** Helper reutilizável de paginação (não é endpoint HTTP).
- **Movido em 21/10/2026:** morava em `pages/api/helper/pagination.js`. Dentro de
  `pages/api/`, o Next.js o registrava como rota estática — e, como não tem
  `export default`, `/api/helper/pagination` respondia 500, alcançável por qualquer
  visitante. Fora de `pages/api/`, ele é só código compartilhado.
- **Funcionalidades:**
  - `paginate(rawPage, rawLimit, maxLimit=100)` — parseia e valida parâmetros (rejeitando valores em array com `INVALID_PAGINATION_PARAMS`), retorna `{ page, limit, offset }`; lança `INVALID_PAGINATION_PARAMS` se inválidos (page/limit < 1 ou limit > maxLimit; defaults: page 1, limit 10).
  - `buildPaginationMeta(page, limit, total)` — retorna `{ page, limit, total, totalPages }`.
  - `paginatedResponse(data, pagination)` — monta resposta `{ success, data, pagination }`.
- **Uso atual:** importado por `dicas.js` e `products.js`. `posts.js` e `videos.js` reimplementam manualmente a lógica de parse/validação.

### `/pages/api/dicas.js`

- **Caminho:** `/pages/api/dicas.js`
- **Arquivos acionados/relacionados:**
  - `lib/infra/db.js` — `query()` (PostgreSQL).
  - `lib/cache/cache.js` — `getOrSetCache` e `checkRateLimit`.
  - `lib/api/pagination.js` — `paginate`, `buildPaginationMeta`, `paginatedResponse`.
  - `lib/api/helpers.js` — `getClientIP`, `INVALID_PAGINATION_MESSAGE`.
  - `lib/infra/logger.js` — `logger`.
- **Propósito:** Endpoint público de listagem de dicas com paginação.
- **Funcionalidades:**
  - Método GET apenas (405 com header `Allow` para outros).
  - Paginação via helper `paginate()`.
  - Cache via `getOrSetCache` com chave `dicas:public:published:${page}:${limit}`.
  - Rate limiting (`api:public:dicas`, 60 req/min) **dentro do callback de cache** para não penalizar cache hits.
  - Query com `SELECT COUNT(*)` + `SELECT ... WHERE published = true ORDER BY id ASC LIMIT/OFFSET` (parametrizado) em `Promise.all`.
  - Cache-Control: `public, max-age=0, s-maxage=300, stale-while-revalidate=600`.
  - Tratamento de `RATE_LIMIT_EXCEEDED` (429) e `INVALID_PAGINATION_PARAMS` (400 — mensagem via `INVALID_PAGINATION_MESSAGE` de `lib/api/helpers.js`, constante desde 16/10/2026).

### `/pages/api/musicas.js`

- **Caminho:** `/pages/api/musicas.js`
- **Arquivos acionados/relacionados:**
  - `lib/domain/musicas.js` — `getPaginatedMusicas()` (busca paginada).
  - `lib/cache/cache.js` — `getOrSetCache` e `checkRateLimit`.
  - `lib/api/helpers.js` — `getClientIP`, `INVALID_PAGINATION_MESSAGE`, `INVALID_PARAMS_MESSAGE`.
  - `lib/infra/logger.js` — `logger`.
  - `zod` (dependência externa) — validação de query params.
- **Propósito:** Endpoint público de listagem de músicas com paginação, busca e ordenação.
- **Funcionalidades:**
  - Método GET apenas (405 com header `Allow` para outros).
  - Validação de query params via **Zod** (`z.coerce.number().int().positive()` para page/limit, `search` máx. 200 chars, `sort` enum `default|recent|alpha`), com erros de campo retornados em `errors` (400).
  - **[Correção 16/10/2026]** `limit` ganhou `.max(100)` — antes `?limit=1000` devolvia 200 com 1000 itens, enquanto as demais rotas paginadas (`posts`, `videos`, `products`, `dicas`) já devolviam 400 (mesmo teto do `createPaginationSchema`). O 400 de `page`/`limit` usa `INVALID_PAGINATION_MESSAGE` e o de `search`/`sort` usa `INVALID_PARAMS_MESSAGE` (constantes de `lib/api/helpers.js`).
  - Cache via `getOrSetCache` com chave `musicas:${page}:${limit}:${sort}:${search}`.
  - Rate limiting (`api:public:musicas`, 60 req/min) dentro do callback de cache.
  - Delega a busca para `getPaginatedMusicas()` em `lib/domain/musicas.js` (filtrando apenas músicas publicadas).
  - Cache-Control: `public, max-age=0, s-maxage=300, stale-while-revalidate=600`.

### `/pages/api/posts.js`

- **Caminho:** `/pages/api/posts.js`
- **Arquivos acionados/relacionados:**
  - `lib/domain/posts.js` — `getRecentPosts()`.
  - `lib/cache/cache.js` — `getOrSetCache`, `checkRateLimit`.
  - `lib/api/helpers.js` — `getClientIP`, `INVALID_PAGINATION_MESSAGE`.
  - `lib/infra/logger.js` — `logger`.
- **Propósito:** Endpoint público de posts — **somente leitura**. A criação de post é feita pelo painel, em `/api/admin/posts` (que exige a permissão `Posts/Artigos`).
- **Funcionalidades:**
  - **GET** (público): paginação manual (`parseInt` sem helper), busca textual, chaves de cache diferenciadas (`posts:list:` para listagens com TTL 2h e `posts:search:` para buscas com TTL 30min), rate limiting dentro do callback de cache com chaves desacopladas (`api:public:posts:search`, 100 req/min com busca; `api:public:posts:list`, 300 req/min sem busca — separadas em `02/12/2026` no fechamento de `OCOR-2026-12-02-02`). O 400 de paginação (page/limit fora do intervalo) usa `INVALID_PAGINATION_MESSAGE` de `lib/api/helpers.js` (constante desde 16/10/2026).
  - **[Correção 21/10/2026]** O `POST` foi **removido**: era protegido só por `withAuth`, sem conferir cargo — um caminho de escrita duplicado, já que o painel cria post em `/api/admin/posts` (permissão `Posts/Artigos`). A rota responde **405** a qualquer método que não seja GET, e `zod`, `withAuth` e `createPost` saíram do arquivo.
  - Suporta `?response=v1` para compatibilidade com formato `{ success, data, pagination, timestamp }`.
  - Cache-Control: `public, max-age=0, s-maxage=300, stale-while-revalidate=600`.

### `/pages/api/videos.js`

- **Caminho:** `/pages/api/videos.js`
- **Arquivos acionados/relacionados:**
  - `lib/domain/videos.js` — `getPublicPaginatedVideos()`.
  - `lib/cache/cache.js` — `getOrSetCache`, `checkRateLimit`.
  - `lib/api/helpers.js` — `getClientIP`, `INVALID_PAGINATION_MESSAGE`, `INVALID_PARAMS_MESSAGE`.
  - `zod` — validação do query string (`page`, `limit`, `search`, `sort`).
  - `lib/infra/logger.js` — `logger`.
- **Propósito:** Endpoint público de listagem de vídeos com paginação, busca e ordenação.
- **Funcionalidades:**
  - Método GET apenas (405 com header `Allow: ['GET']` para outros).
  - **[Correção 23/10/2026]** Paginação/parâmetros validados com Zod (mesmo padrão de `musicas.js`): `page` (inteiro positivo, default 1), `limit` (1–100, default 10 — o 400 usa `INVALID_PAGINATION_MESSAGE` de `lib/api/helpers.js`), `search` (string, máximo 200 caracteres) e `sort` (enum **estreito** `recent | oldest | alpha | alpha_desc`, default `recent`). Valor fora do enum devolve **400** com `INVALID_PARAMS_MESSAGE` — antes havia fallback silencioso para `recent`, que fazia um script de carga que mandasse `sort=created_at` validar o default em vez do parâmetro.
  - Ordenação via `SORT_MAP` com desempate determinístico por `id` na MESMA direção da coluna principal (`created_at DESC, id DESC`, `created_at ASC, id ASC`, `titulo ASC, id ASC`, `titulo DESC, id DESC`) — sem ele, itens empatados poderiam trocar de posição entre páginas.
  - **Rate limiting antes do cache** (`api:public:videos`) — diferente de `musicas.js`/`posts.js`/`dicas.js`, que aplicam dentro do callback.
  - Cache via `getOrSetCache` com chave `public_videos:${page}:${limit}${search ? ':'+search : ''}:${sort}`, usando `sort`/`search` **já validados** (nunca o valor cru da query).
  - Delega a busca para `getPublicPaginatedVideos()` em `lib/domain/videos.js`.
  - Cache-Control: `public, max-age=0, s-maxage=300, stale-while-revalidate=600`.

### `/pages/api/products.js`

- **Caminho:** `/pages/api/products.js`
- **Arquivos acionados/relacionados:**
  - `lib/domain/products.js` — `getPaginatedProducts`, `getAllProducts`, `createProduct`, `updateProduct`, `deleteProduct`.
  - `lib/domain/audit.js` — `logActivity` (auditoria nas mutações).
  - `lib/auth/auth.js` — `getAuthToken`, `verifyToken` (middleware `requireAuth` inline).
  - `lib/cache/cache.js` — `getOrSetCache`, `checkRateLimit`, `invalidateCache`.
  - `lib/api/pagination.js` — `paginate`.
  - `lib/api/permissions.js` — `checkRolePermission` (guarda de permissão).
  - `lib/api/helpers.js` — `getClientIP`, `INVALID_PAGINATION_MESSAGE`.
  - `lib/infra/logger.js` — `logger`.
- **Propósito:** CRUD completo de produtos com modo público e administrativo.
- **Funcionalidades:**
  - **GET** `?public=true` (público): paginação via helper `paginate()`, filtros (search, minPrice, maxPrice) na chave de cache, rate limiting antes do cache (`api:public:products`, 60 req/min), delega para `getPaginatedProducts()` em `lib/domain/products.js`. O catch de `INVALID_PAGINATION_PARAMS` responde 400 com `INVALID_PAGINATION_MESSAGE` (constante desde 16/10/2026).
  - **GET** (autenticado): listagem via `getAllProducts(page, limit)` — mesmo tratamento do 400 de paginação. **[Correção 21/10/2026]** passa a exigir a permissão `Gestão de Produtos`.
  - **POST/PUT/DELETE** (autenticado): cria, atualiza e remove via camada de domínio, com rate limiting em mutações (`api:admin:products`, 30 req/min), invalidação de cache (`products:*`) e `logActivity()` para auditoria. **[Correção 21/10/2026]** passam a exigir a permissão `Gestão de Produtos` — inclusive o branch de reordenação (`action: 'reorder'`), que reescreve o `position` de qualquer produto.
  - **Autenticação:** middleware `requireAuth()` definido inline (encapsula `getAuthToken()` + `verifyToken()`) — não usa `createAdminHandler()` nem `withAuth`. A **permissão** é conferida em separado, por `requirePermission()`, que chama `checkRolePermission()` de `lib/api/permissions.js` (módulo compartilhado com o `adminCrudHandler`; o cargo `admin` passa por desenho — ADR-0010). O `GET` com `?public=true` continua **sem** autenticação e **sem** permissão.
  - Validação mínima em POST (nome e preço obrigatórios) e tratamento de `NO_DATA_TO_UPDATE` no PUT.
  - GET admin e mutações delegam para `lib/domain/products.js`, mas sem validação Zod nos dados de entrada.

### `/pages/api/settings.js`

- **Caminho:** `/pages/api/settings.js`
- **Arquivos acionados/relacionados:**
  - `lib/domain/settings.js` — `getSettings`, `getSetting`, `updateSetting`, `getAllSettingsRaw`.
  - `lib/domain/audit.js` — `logActivity`.
  - `lib/auth/auth.js` — `withAuth`, `getAuthToken`, `verifyToken`.
  - `lib/api/permissions.js` — `checkRolePermission`.
  - `lib/cache/cache.js` — `getOrSetCache`, `invalidateCache`, `checkRateLimit`.
  - `lib/api/helpers.js` — `getClientIP`, `INVALID_PARAMS_MESSAGE`.
  - `lib/infra/logger.js` — `logger`.
  - `zod` (dependência externa) — validação.
- **Propósito:** Endpoint unificado de configurações do sistema.
- **Funcionalidades:**
  - **GET** (público, sem `?key`): retorna configurações via `getSettings()`/`getAllSettingsRaw()` com cache `settings:all` (TTL 2h; `settings:v1:all` no modo v1), Cache-Control `public, s-maxage=120, stale-while-revalidate=600`, e rate limit efetivo (`api:public:settings`, 600 req/min → `429` quando excedido).
  - **GET** (autenticado, com `?key`): validação estrita de string, verificação manual de token (`getAuthToken` + `verifyToken`), RBAC fail-closed via `checkRolePermission(decoded.role, 'Configuração de Cabeçalho')` (cargo `admin` ou permissão explícita — sem bypass hardcoded `editor`), `Cache-Control: no-store, private`, cache `settings:${key}` (TTL 2h), fallback via `Object.hasOwn(DEFAULT_VALUES, key)` (`site_title`, `site_description`, `posts_per_page`, `videos_per_page`, `musicas_per_page`) e `404` se a chave não existir.
  - **POST** (autenticado via `withAuth`, permissão `Configuração de Cabeçalho` e rate limit `30 req/min`): validação Zod (`postSchema`), cria/atualiza via `updateSetting()`, invalida caches `settings:${key}`, `settings:all`, `settings:v1:all` e registra auditoria (`CRIAR CONFIGURAÇÃO`).
  - **PUT** (autenticado via `withAuth`, permissão `Configuração de Cabeçalho` e rate limit `30 req/min`): validação Zod, atualiza via `updateSetting()`, invalida os mesmos caches e registra auditoria (`ATUALIZAR CONFIGURAÇÃO`). Em POST e PUT, o 400 de validação usa `INVALID_PARAMS_MESSAGE` de `lib/api/helpers.js` (constante desde 16/10/2026).
  - Suporta `?response=v1` para compatibilidade com formato `{ success, data, timestamp }`.

### `/pages/api/status.js`

- **Caminho:** `/pages/api/status.js`
- **Arquivos acionados/relacionados:**
  - `lib/infra/db.js` — `query()` (teste `SELECT 1` de conexão).
  - `lib/auth/auth.js` — `getAuthToken`, `verifyToken` (verificação manual do token).
- **Propósito:** Endpoint de diagnóstico e health check do sistema.
- **Funcionalidades:**
  - **GET** `?mode=health`: retorna apenas `{ status: 'ok' }` para health checks de infraestrutura. **Público** — sem token e sem permissão.
  - **GET** (padrão): retorna diagnóstico completo — versão da API, ambiente, timestamp, status do banco PostgreSQL (teste `SELECT 1`), e métricas do sistema (Node.js, plataforma, uptime, memória RSS/heap — comentário do código indica uso em monitoramento via k6). **[Correção 21/10/2026]** **passa a exigir token válido** (401 sem token ou com token inválido) — é o que fecha a exposição de fingerprinting do processo por rota sem autenticação. A rota não exige permissão nem cargo: é diagnóstico, não painel. O cenário k6 `memory_monitor` passou a enviar o token.
  - Em caso de falha de conexão com o banco, mantém status 200 com `database.status = 'error'`. **[Correção 21/10/2026]** o detalhe passou a ser uma mensagem **fixa** (`'Falha ao conectar ao banco de dados'`) — a mensagem crua do driver não chega mais ao cliente; ela fica no log do servidor (`lib/infra/db.js`).

### `/pages/api/upload-image.js`

- **Caminho:** `/pages/api/upload-image.js`
- **Arquivos acionados/relacionados:**
  - `formidable`, `sharp`, `crypto`, `fs`, `path` (dependências/módulos) — parse multipart, validação de conteúdo e geração de nome seguro.
  - `lib/domain/settings.js` — `updateSetting()` (atualiza `home_image_url` quando `uploadType=setting_home_image`).
  - `lib/domain/audit.js` — `logActivity`.
  - `lib/auth/auth.js` — `withAuth`.
  - `lib/api/permissions.js` — `checkRolePermission`.
  - `lib/api/helpers.js` — `getClientIP`.
  - `lib/cache/cache.js` — `checkRateLimit`, `invalidateCache`.
  - `lib/infra/logger.js` — `logger`.
  - `lib/infra/storage.js` — `uploadsRoot()` (resolução única do diretório, no lugar da expressão inlined) e `MAX_UPLOAD_BYTES` (limite de tamanho).
  - Pasta **`<cwd>/uploads/`** — destino dos arquivos (criada se não existir), fora de `public/`; caminho configurável por **`UPLOADS_DIR`** (volume persistente em filesystem efêmero). Servida pela rota nova `pages/api/uploads/[...path].js` via `rewrites()` em `next.config.js` (`/uploads/:path*` → `/api/uploads/:path*`) — a URL pública continua `/uploads/<arquivo>` (ver item U de `docs/PENDENCIAS_scripts_testes.md`). O diretório pode receber arquivo posto lá por fora, e o `Content-Security-Policy: default-src 'none'; sandbox` é aplicado no `next.config.js` (`headers()`) tanto em `/uploads/:path*` quanto em `/api/uploads/:path*` — vale para os dois caminhos, inclusive o legado servido estaticamente. O `nosniff` vem da regra global do mesmo arquivo.
- **Propósito:** Endpoint de upload de imagens com múltiplas camadas de segurança.
- **Funcionalidades:**
  - Método POST (`Allow: ['POST']` em `405`) protegido por `withAuth`, rate limit (`30 req/min` via `api:admin:upload-image`) e RBAC incondicional (fail-closed) via `checkRolePermission` (`Posts/Artigos`, `Gestão de Vídeos`, `Gestão de Produtos`, `Gestão de Vendas` ou `Configuração de Cabeçalho`; e `Configuração de Cabeçalho` obrigatória antes de persistir `uploadType=setting_home_image`); `bodyParser: false` (usa `formidable`).
  - **Limite de tamanho:** `MAX_UPLOAD_BYTES` (5MB), declarado em `lib/infra/storage.js`. É aplicado como `maxFileSize` do `formidable`, que **interrompe o stream antes de o arquivo inteiro ir para o disco** — por isso ele não pode ser removido em favor da checagem pós-parse, que só roda com o arquivo já gravado. Excedente responde **413** com mensagem amigável (a checagem pós-parse é defesa em profundidade). Tipos permitidos (JPEG, PNG, WebP, GIF) validados por `mimetype`.
  - **Validação de conteúdo real e extensão** via `sharp.metadata()` — impede arquivos com extensão falsa ou SVG/HTML disfarçado. O `sharp` lê **só o header**: exige `metadata.format` dentro da whitelist `SHARP_FORMAT_TO_EXT` (`jpeg`, `png`, `webp`, `gif`), usando o formato real para definir a extensão (`.jpg`, `.png`, `.webp`, `.gif`). Falha responde 400.
  - **Limite de dimensões:** 1920×1920px com mensagem de erro informativa.
  - **Nome aleatório seguro:** `crypto.randomUUID()` com prefixo `hero-image-` ou `post-image-` conforme `uploadType`.
  - Se `uploadType === 'setting_home_image'`, atualiza `home_image_url` no banco, invalida `settings:*` e registra auditoria (`ATUALIZAR IMAGEM CABEÇALHO` / `UPLOAD IMAGEM`).
  - Limpeza segura de arquivos temporários via `safeUnlink()` em cenários de validação ou negação `403`.

### `/pages/api/placeholder-image.js`

- **Caminho:** `/pages/api/placeholder-image.js`
- **Arquivos acionados/relacionados:**
  - `lib/domain/settings.js` — `getSetting('home_image_url')`.
  - `lib/cache/cache.js` — `checkRateLimit`.
  - `lib/api/helpers.js` — `getClientIP`.
  - `lib/infra/logger.js` — `logger`.
  - `lib/infra/storage.js` — `uploadRoots()` (resolução única dos dois diretórios, preservando a ordem ativo→legado).
  - Pastas **`<cwd>/uploads/`** (ativo, `UPLOADS_DIR`) e **`public/uploads/`** (legado) — leitura dos arquivos de imagem, nesta ordem.
  - `fs` (`promises`) e `path` (módulos nativos).
- **Propósito:** Endpoint para servir a imagem principal da home (hero).
- **Funcionalidades:**
  - Aceita apenas `GET` e `HEAD` (`405` com header `Allow: ['GET', 'HEAD']` nos demais métodos) e aplica rate limit por IP (`120 req/min`, chave `api:public:placeholder-image`).
  - Busca `home_image_url` diretamente no banco (`getSetting`, sem cache em memória do filename para refletir trocas imediatas do banner) e extrai o nome do arquivo via `path.basename`.
  - Fallback: procura o arquivo `hero-image-*` mais recente nos **dois** diretórios — `<cwd>/uploads/` (`UPLOADS_DIR`) e `public/uploads/` (legado), nesta ordem (ordenação por nome).
  - Fallback final: gera um SVG placeholder inline (1100×320) com `#e5e5e5` (`--color-bg-tertiary`) e `#525252` (`--color-text-secondary`), coberto pela allowlist token-backed e validação de contraste AA (`6,20:1`) no invariante `#23` de `css-tokens.test.js`.
  - Cache moderado para imagem em disco (`public, max-age=300`, sem `immutable`), `ETag` (`"filename"`), `Last-Modified` e `Content-Length`; cache de `public, max-age=86400, immutable` restrito ao SVG placeholder estático.
  - Revalidação HTTP e `HEAD`: responde **304** em `If-None-Match` e **200 sem corpo** em `HEAD` (sem ler o buffer do disco), enviando a resposta via `res.status(...).end(...)` seguido de `return;` (retorno `void`, sem aviso do `apiResolver` no Next.js 16 dev).
  - Content-Type detectado pela extensão (`image/png`, `image/webp`, `image/jpeg`).

### `/pages/api/cleanup-test-data.js`

- **Caminho:** `/pages/api/cleanup-test-data.js`
- **Arquivos acionados/relacionados:**
  - `lib/auth/auth.js` — `withAuth`.
  - `lib/infra/db.js` — `query()` (DELETE em `posts`).
  - `lib/cache/cache.js` — `checkRateLimit`, `invalidateCache`.
  - `lib/domain/audit.js` — `logActivity`.
  - `lib/api/helpers.js` — `getClientIP`.
  - `lib/infra/logger.js` — `logger`.
- **Propósito:** Endpoint auxiliar (restrito fora de produção) para limpeza de dados de teste gerados em carga.
- **Funcionalidades:**
  - Bloqueado em `NODE_ENV === 'production'` (responde `404 Not Found`).
  - Método `DELETE` apenas (`Allow: ['DELETE']` em `405`), protegido por `withAuth`, exigindo `req.user?.role === 'admin'` (`403` caso contrário — ADR-0010) e rate limit (`10 req/min` via `api:admin:cleanup-test-data`).
  - Executa `DELETE FROM posts WHERE slug LIKE 'post-carga-%'`, invalida cache `posts:*`, registra auditoria (`LIMPAR DADOS TESTE`) e retorna `{ message, changes: result.rowCount }`.

### APIs de Visitante e Checkout (pós-08/10/2026 — ADR-0037 / ADR-0042 / ADR-0063)

- **`/pages/api/customer/auth.js`:** sessão (`GET`, rate limit `120 req/min` em `api:customer:session`, reemite `customerToken` `1h` de forma idempotente quando há `customerRefreshToken` válido em `customer_refresh_tokens`, ou emite/reaproveita cookie `customerGoogleNonce` `HttpOnly`/`Strict` de `900 s` sob `?googleNonce=1` retornando apenas o hash SHA-256), atualização de perfil (`PUT`, rate limit `30 req/min` em `api:customer:profile`, retorna `404` + limpeza dos cookies se conta não existir) e autenticação/cadastro/rotação (`POST` `register`/`login`/`google`/`refresh` sob `20 req/min` em `api:customer:auth`, e `logout` sob `30 req/min` em `api:customer:logout` com revogação do hash no banco e limpeza de ambos os cookies; verificação JWKS `RS256` local via `lib/auth/google-id-token.js` com `expectedNonce`, trava atômica `google_nonce_used:<hash>` de `3600 s` sem queimar nonce em `503` e `ALLOW_GOOGLE_DEV_BYPASS` bloqueado em produção). Define `Cache-Control: no-store, private`. (ADR-0042 / ADR-0046 / ADR-0063)
- **`/pages/api/customer/orders.js`:** consulta de compras do visitante autenticado e reconciliação ativa com Mercado Pago (`GET`, rate limit `60 req/min` com `Retry-After: 60` no `429` em `api:customer:orders`, `orderId` validado com `parsePositiveInt`, isolamento anti-IDOR por `session.customerId`, autenticação e rate limit protegidos por `try/catch` e header `Cache-Control: no-store, private`).
- **`/pages/api/checkout.js`:** criação e consulta de pagamento interno (`GET` com rate limit `60 req/min` + `Retry-After: 60` restrito a produtos publicados `modality = 'internal'` e `productId` via `parsePositiveInt`; `POST` exige `getAuthenticatedCustomer`, rate limit `15 req/min` + `Retry-After: 60`, validação Zod estrita com CEP `8` dígitos, UF `VALID_BR_STATES`, bloqueio `credit_card`↔`debit_card` incompatível, `parsePositiveInt` em `productId`, CPF/CNPJ módulo 11, `deviceSessionId` / header `X-Meli-Session-Id` e bloqueio de `cardNumber` bruto com gateway ativo, verificação `MP_ENABLE_DEBIT_CARD` → `400`, chave `X-Idempotency-Key` com fingerprint completo incluindo endereço normalizado + parcelas e replay durável em `orders.idempotency_key` / `409 CHECKOUT_IN_PROGRESS`, reserva transacional `FOR UPDATE`, rollback em falha pré-gateway e HTTP `503` sem cancelar em falha pós-gateway). Propaga HTTP `429` (`Retry-After`) do gateway, mantém diagnóstico `401`/`403` em `adminMessage` com mensagem genérica ao visitante e define `Cache-Control: no-store, private` (`ADR-0037` / `ADR-0044` / `ADR-0045` / `ADR-0051` / `ADR-0053` / `ADR-0064` / `ADR-0066` / `ADR-0069`).
- **`/pages/api/webhooks/mercadopago.js`:** recepção assíncrona de notificações `order`, `payment` e `chargebacks`/`topic_chargebacks_wh` (`POST`, rate limit `120 req/min` com `Retry-After: 60` no `429`, assinatura HMAC-SHA256 v2 via `buildMercadoPagoWebhookManifest` `±900s`, binding `data.id` restrito à query assinada + `isValidMercadoPagoOrderId` → `400`; `Cache-Control: no-store, private`, consulta autoritativa `fetchMercadoPagoChargebackDetails` + consulta complementar / `fetchMercadoPagoPaymentDetails`, extração/encaminhamento de `totalAmount`, `paidAmount` e `currencyId` em produção/sandbox, fallback por `mp_transaction_id`, HTTP `400` em `MP_INVALID_PAYMENT_ID` e propagação de `Retry-After` em erro de lookup; `event_key` com sufixo seletivo de `status_detail` apenas para `DETAIL_KEY_STATUSES`, retorno `HTTP 503` em `!current`, resposta `{ financialMismatch: true }` quando bloqueado pela guarda financeira e invalidação seletiva `products:*` apenas em `stockChanged`). (`ADR-0038` / `ADR-0044` / `ADR-0051` / `ADR-0064` / `ADR-0066` / `ADR-0069` / `ADR-0070`)

---

## 3. API Admin

> **Padrão arquitetural:** Os **15 endpoints de `pages/api/admin/`** — e também **`pages/api/ip-diagnostico.js`**, que fica na raiz de `pages/api/` — utilizam o **handler factory `createAdminHandler()`** de `lib/api/adminCrudHandler.js`, que centraliza: verificação de método HTTP + 405 padronizado em português, autenticação via `withAuth`, RBAC (checagem de permissão na tabela `roles`), rate limiting em mutações, invalidação automática de cache (via `cacheKeys`), injeção de `req.adminUtils.logActivity()` / `req.adminUtils.user` e try/catch unificado com classificação de erros de banco. Desde 16/10/2026 toda resposta admin também carrega o header `X-Request-Id` (wrapper externo que cobre inclusive o 401 do `withAuth`) e indisponibilidade de banco responde 503 com `Retry-After: 5` — o detalhe desses dois mecanismos fica em [`docs/PROJECT_lib.md`](PROJECT_lib.md) §1.1, não se repete aqui.

### CRUDs de Conteúdo

#### `/pages/api/admin/posts.js`

- **Caminho:** `/pages/api/admin/posts.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler` (factory que envolve todos os handlers).
  - `lib/domain/posts.js` — `getPaginatedPosts`, `createPost`, `updatePost`, `deletePost`.
  - `lib/crud/crud.js` — `updateRecords` (reordenação em massa).
  - `lib/infra/db.js` — `query` (busca do título para log de auditoria no DELETE).
  - `zod` (dependência externa) — schemas `postCreateSchema`, `postUpdateDataSchema`, `reorderSchema`.
- **Propósito:** CRUD administrativo de posts/artigos.
- **Funcionalidades:**
  - GET com `Cache-Control: no-store` (sempre atualizado), paginação e busca via `getPaginatedPosts()`.
  - POST com validação Zod (`postCreateSchema`) — título e slug obrigatórios, `image_url` validada (http ou caminho local).
  - PUT com validação Zod (`postUpdateDataSchema`), suporte a **reordenação em massa** via `action: 'reorder'` (atualiza `position` com `updateRecords`), e 400 se nenhum dado for enviado.
  - DELETE com busca do título para o log de auditoria.
  - Config: `permission: 'Posts/Artigos'`, `rateLimit: 300/min`, `cacheKeys: 'posts:*'`.

#### `/pages/api/admin/musicas.js`

- **Caminho:** `/pages/api/admin/musicas.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/domain/musicas.js` — `getPaginatedMusicas`, `createMusica`, `updateMusica`, `deleteMusica`.
  - `lib/crud/crud.js` — `updateRecords` (reordenação).
  - `zod` (dependência externa) — `musicaSchema`, `reorderSchema`.
- **Propósito:** CRUD administrativo de músicas.
- **Funcionalidades:**
  - GET com `Cache-Control: no-store`, paginação/busca via `getPaginatedMusicas()` (inclui não publicadas).
  - POST com validação Zod (`musicaSchema`) — título, artista e `url_spotify` obrigatórios; validação de URL do Spotify via `isValidSpotifyUrl()` (contém `spotify.com` ou `spotify:`); `publicado` default `false`.
  - PUT com validação Zod flexível (campos opcionais para toggle rápido de `publicado`), suporte a reordenação via `updateRecords('musicas', { position }, { id })`.
  - DELETE com extração do ID de query ou body.
  - Config: `rateLimit: 300/min`, `cacheKeys: 'musicas:*'` (sem `permission` explícita na config).

#### `/pages/api/admin/videos.js`

- **Caminho:** `/pages/api/admin/videos.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/domain/videos.js` — `getPaginatedVideos`, `createVideo`, `updateVideo`, `deleteVideo`, `reorderVideos`.
  - `zod` (dependência externa) — `videoSchema` e `getValidationMessage`.
- **Propósito:** CRUD administrativo de vídeos.
- **Funcionalidades:**
  - GET com `Cache-Control: no-store`, paginação/busca via `getPaginatedVideos()`.
  - POST com validação Zod (`videoSchema`) + validação de URL do YouTube via regex (`youtube.com/watch?v=` ou `youtu.be/` com ID de 11 caracteres).
  - PUT com validação parcial (Zod `partial()`), reordenação delegada a `reorderVideos()` de `lib/domain/videos.js`.
  - Extração da mensagem de erro de validação centralizada na função exportada `getValidationMessage(validationError)` (primeiro erro de `fieldErrors` ou fallback `'Erro de validação desconhecido.'`), usada no POST e no PUT.
  - DELETE com ID de query ou body e log de auditoria.
  - Config: `permission: 'Gestão de Vídeos'`, `rateLimit: 300/min`, `cacheKeys: 'public_videos:*'`.

#### `/pages/api/admin/dicas.js`

- **Caminho:** `/pages/api/admin/dicas.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/infra/db.js` — `query()` (SQL direto na tabela `dicas`).
  - `lib/cache/cache.js` — `invalidateCache('dicas:public:*')`.
  - `zod` (dependência externa) — `dicaSchema`, `dicaUpdateSchema`.
- **Propósito:** CRUD administrativo de dicas.
- **Funcionalidades:**
  - GET com paginação (limite padrão 10) e busca em name/content, inclui não publicadas.
  - POST com validação Zod (`dicaSchema`) — nome e conteúdo obrigatórios, `published` default `true`; invalida `dicas:public:*`.
  - PUT com esquema de **atualização parcial**: se campos faltarem, busca valores atuais e faz merge antes de validar (`dicaUpdateSchema`); invalida `dicas:public:*`.
  - DELETE com invalidação de `dicas:public:*` e log de auditoria.
  - Config: `rateLimit: 30/min` (sem `permission` explícita na config).

#### `/pages/api/admin/users.js`

- **Caminho:** `/pages/api/admin/users.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/infra/db.js` — `query()`.
  - `lib/crud/crud.js` — `createRecord`, `updateRecords`, `deleteRecords`.
  - `lib/auth/auth.js` — `hashPassword`.
  - `zod` (dependência externa) — `userCreateSchema`, `userUpdateSchema`.
- **Propósito:** CRUD administrativo de usuários (163 linhas).
- **Funcionalidades:**
  - GET com paginação (limite padrão 100) e busca por username (`LIKE` com `lower()`), **nunca retorna senhas** (seleciona apenas `id, username, role, created_at, last_login_at`).
  - POST com validação Zod (`userCreateSchema`), verificação de duplicidade de username e hash de senha via `hashPassword()`.
  - PUT com validação parcial, hash automático se nova senha enviada (senha vazia é ignorada).
  - DELETE: impede auto-exclusão do próprio usuário logado e registra auditoria.
  - Config: `permission: ['Segurança', 'Usuários']`, `rateLimit: 30/min`.
  - **[Correção 16/10/2026]** `role` no `userCreateSchema` deixou de ter `.default('admin')` — é obrigatório (`Cargo é obrigatório`); criação de admin implícita não existe mais. Nova função interna `roleExists()` valida o cargo contra a tabela `roles` no **POST** e no **PUT** (quando o PUT envia `role`): cargo inexistente responde **400** nomeando o cargo, em vez de gravar string livre que depois virava 403 genérico. `roleExists()` não tem `try/catch` de propósito — falha de banco sobe para o `adminCrudHandler`, que trata falha de leitura de `roles` como negação fechada (não vira 400 mentindo sobre o cargo). Ver [ADR-0010](adr/0010-admin-como-cargo-e-validacao-de-nome.md).
  - [Correção 16/10/2026] As três chamadas de `req.adminUtils.logActivity(...)` (linhas 99, 139 e 155) tinham `await await` duplicado — o `adminUtils.logActivity` já é `async` e retorna `Promise` (`lib/domain/audit.js:12`), então o segundo `await` apenas re-esperava um valor já resolvido. Removido.

#### `/pages/api/admin/roles.js`

- **Caminho:** `/pages/api/admin/roles.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/infra/db.js` — `query()`.
  - `lib/crud/crud.js` — `createRecord`, `updateRecords`, `deleteRecords`.
  - `zod` (dependência externa) — `roleSchema`, `roleUpdateSchema`.
- **Propósito:** Gerenciamento de papéis (roles) e permissões.
- **Funcionalidades:**
  - GET: lista roles e devolve `permissions` já normalizado como array via `getRolePermissions` (`lib/domain/permissions.js`); a coluna `roles.permissions` é `TEXT` com string JSON. A tabela é criada pela migração `000-create-base-schema` e os cargos padrão (`admin` com as permissões de `lib/domain/permissions.js`, `user` com "Visão Geral") são semeados pela migração `018-seed-default-roles` — não há DDL/DML no path de request. Se a tabela não existir (código `42P01`), responde 500 com orientação para rodar `npm run migrate`.
  - POST/PUT com validação Zod (`roleSchema`/`roleUpdateSchema`); `permissions` serializado como string JSON (coluna `TEXT`). **[Correção 16/10/2026]** `permissions` deixou de ser `z.array(z.string())` e passou a ser validado contra a lista oficial (`permissionsList` de `lib/domain/permissions.js`) via `superRefine`: permissão fora da lista responde **400** nomeando a permissão inválida, em vez de gravar nome errado e criar cargo que não concede nada. Ver [ADR-0010](adr/0010-admin-como-cargo-e-validacao-de-nome.md).
  - DELETE com log de auditoria.
  - Config: `permission: ['Segurança', 'Usuários']`, `rateLimit: 30/min`.

### Ferramentas e Diagnóstico

#### `/pages/api/admin/audit.js`

- **Caminho:** `/pages/api/admin/audit.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/infra/db.js` — `query()` (tabela `activity_logs`).
- **Propósito:** Consulta de logs de auditoria (`activity_logs`).
- **Funcionalidades:**
  - GET com paginação e **filtro por intervalo de datas** (`startDate`/`endDate`) montado dinamicamente com parâmetros parametrizados ($1, $2).
  - Ordenação por `created_at DESC`.
  - Se a tabela `activity_logs` não existir (código `42P01`), responde 500 com orientação para `npm run migrate` — sem auto-criação no path de request: a tabela é criada pela migração `006-create-activity-logs` (com `entity_id BIGINT` desde a `011`).
  - Normaliza `user_id` para o `username` registrado no log.
  - Config: `permission: ['Auditoria', 'Segurança']`, `rateLimit: 30/min`.

#### `/pages/api/admin/stats.js`

- **Caminho:** `/pages/api/admin/stats.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/infra/db.js` — `query()` (contagens em `posts`, `musicas`, `videos`, `products`, `users`, `dicas`).
- **Propósito:** Estatísticas do dashboard administrativo.
- **Funcionalidades:**
  - GET com **7 queries em `Promise.all`** usando agregações condicionais `COUNT(*) FILTER (WHERE ...)` por tabela: total/publicado/rascunho de posts, músicas, vídeos, produtos externos (`modality = 'external'`), produtos internos (`modality = 'internal'`), dicas; vendas (`orders`, agregando `('ticket', 'boleto', 'bolbradesco')` em `payment_ticket` — `ADR-0069` — e por status logístico); e usuários (total e logados hoje/mês/ano).
  - Retorna objeto consolidado de métricas.
  - Config: `permission: 'Visão Geral'`, `rateLimit: 30/min` (aplicado automaticamente no `GET` pelo `createAdminHandler` em handlers `GET-only`).

#### `/pages/api/admin/integrity.js`

- **Caminho:** `/pages/api/admin/integrity.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/infra/db.js` — `query()`.
  - `lib/infra/redis.js` — `getRedisInstance()` (cliente Redis compartilhado).
  - `lib/infra/logger.js` — `logger`.
  - `scripts/backup.js` — `getAvailableBackups(100)`.
  - `lib/infra/storage.js` — `uploadsRoot()` e `legacyUploadsRoot()` (resolução única dos diretórios, no lugar das expressões inlined).
  - `fs` (`promises`), `path`, `os` (módulos nativos) — verificações assíncronas de armazenamento e sistema.
  - Pastas **`<cwd>/uploads/`** (`UPLOADS_DIR`, ativo), **`public/uploads/`** (legado) e `data/backups/` — alvo das verificações.
- **Propósito:** Diagnóstico completo de integridade do sistema.
- **Funcionalidades:**
  - GET com verificação de 5 dimensões (retornando mensagens fixas amigáveis em pt-BR sem expor `error.message` cru ao cliente em falhas de banco, Redis ou storage):
    - **Banco de dados:** conexão (`SELECT 1`), latência, tamanho (`pg_database_size`), conexões ativas (`pg_stat_database`).
    - **Cache/Redis:** ping via `getRedisInstance()`; status `warning` se não configurado (fallback para memória).
    - **Armazenamento:** tamanho e contagem assíncrona (`fs.promises.readdir`/`stat`) nos **dois** diretórios de upload — `<cwd>/uploads` (`UPLOADS_DIR`) e o legado `public/uploads`, somados (recursivo), reportando `uploadsPath` e `legacyUploadsPath`; espaço livre/total do disco via `fs.promises.statfs`.
    - **Backup:** listagem via `getAvailableBackups(100)` (data extraída do próprio nome do arquivo, com fallback `fs.promises.stat` se necessário) em `data/backups`, último backup com idade formatada.
    - **Sistema:** versão Node, plataforma, arquitetura, hostname, uptime, memória RSS, CPU cores, ambiente.
  - Calcula status geral: `healthy` (tudo ok), `degraded` (algum erro), `warning` (algum aviso).
  - Inclui utilitários `formatBytes`, `formatUptime`, `formatTimeAgo`.
  - Config: `permission: 'Segurança'`, apenas `GET`, `rateLimit: { max: 30, window: 60000 }`.

#### `/pages/api/admin/backups.js`

- **Caminho:** `/pages/api/admin/backups.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `scripts/backup.js` — `createBackup()` (importado sem extensão `.js` explícita).
  - `fs` e `path` (módulos nativos) — leitura de `data/backups/`.
- **Propósito:** Gerenciamento de backups do banco de dados.
- **Funcionalidades:**
  - GET: lista arquivos de backup em `data/backups` (.sql/.gz/.enc) ordenados por data (mais recente primeiro) com nome, data e tamanho; retorna `{ latest, backups }`.
  - POST: cria backup via `createBackup()` de `scripts/backup` e registra auditoria.
  - Config: `rateLimit: 10/min` (sem `permission` explícita na config).
  - ⚠️ **Ponto de atenção:** importa `createBackup` de `'../../../scripts/backup'` **sem extensão `.js`** — no padrão ESM do projeto, isso pode gerar erro `ERR_MODULE_NOT_FOUND` (outros arquivos usam `'.js'` explícito).

#### `/pages/api/admin/cache.js`

- **Caminho:** `/pages/api/admin/cache.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/cache/cache.js` — `clearAllCache`, `getCacheMetrics`.
- **Propósito:** Gerenciamento e monitoramento do cache.
- **Funcionalidades:**
  - GET: retorna métricas do cache via `getCacheMetrics()`.
  - POST/DELETE: limpa todo o cache com `clearAllCache({ confirm: true })` (proteção contra FLUSHDB acidental) e registra auditoria.
  - Config: `requireAdmin: true`, `rateLimit: 10/min`.

#### `/pages/api/admin/rate-limit.js`

- **Caminho:** `/pages/api/admin/rate-limit.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/api/rate-limit-keys.js` — `ENDPOINT_LIMITS` (45 prefixos específicos→genéricos cobrindo rotas públicas, admin, visitante, auth e webhook), `extractIpAndLimit` (preservação integral de IPv6 e fallback heurístico) e `normalizeRateLimitIp` (normalização `::ffff:` alinhada a `lib/cache/cache.js`).
  - `lib/infra/redis.js` — `getRedisInstance` (instância única compartilhada) e `redisScan` (SCAN paginado centralizado, mesma primitiva usada por `invalidateCache`).
  - `lib/api/helpers.js` — `getClientIP`.
  - `lib/infra/logger.js` — `logger`.
  - `zod` (dependência externa) — `ipSchema`.
- **Propósito:** Gerenciamento completo de rate limiting no Redis (Upstash).
- **Funcionalidades:**
  - **GET** (sem `type`): lista IPs bloqueados via **SCAN paginado** (`redisScan` de `lib/infra/redis.js`; count 100, cap 2000) no lugar de `KEYS`, com `pipeline` restrita às chaves de contador (get + ttl em uma requisição), filtrando IPs na whitelist (`rate_limit:whitelist`, normalizados com `normalizeRateLimitIp`) e aplicando limites reais por prefixo (`ENDPOINT_LIMITS` via `extractIpAndLimit`) com deduplicação por IP e preservação de IPv6. Resultado agregado é cacheado em memória (TTL 15s) e invalidado em POST/DELETE bem-sucedidos.
  - **GET** `type=current_ip`: retorna IP atual do requisitante via `getClientIP(req)` (modelo `TRUST_PROXY`, normaliza `::1`).
  - **GET** `type=whitelist`: lista IPs via `smembers('rate_limit:whitelist')`.
  - **GET** `type=audit`: lista logs de auditoria (lista `rate_limit:audit_logs` com limite de 100 registros) com paginação e filtros por data/busca (`parseAndFilterLogs`, tolerante a JSON string ou objeto).
  - **GET** `type=export_csv`: exporta logs em CSV (`text/csv; charset=utf-8`) com escape anti-injeção de fórmulas (`escapeCsvCell`).
  - **POST**: normaliza `::ffff:` via `normalizeRateLimitIp()`, adiciona IP à whitelist (`sadd`), remove chaves legadas (`rate_limit:<ip>` / normalizada) e chaves prefixadas correspondentes ao IP exato extraído em `deleteRateLimitKeysForIp` e registra auditoria local + `req.adminUtils.logActivity()`.
  - **DELETE**: valida `ip` estritamente como string não vazia (`400` se inválido) e remove da whitelist (`srem` cobrindo forma original e normalizada) ou desbloqueia chaves exatas do IP via `deleteRateLimitKeysForIp` (evitando colisão de sufixo em IPv6) com auditoria `logActivity()`.
  - **Função `redisSafe()`:** trata erros de rate limit do Upstash como fallback silencioso e propaga erros graves (timeout/conexão) para o handler superior.
  - Retorna 501 se Redis não estiver configurado (gerenciamento remoto indisponível no modo em memória).
  - Config: `permission: 'Segurança'`, `rateLimit: { max: 30, window: 60000 }`.

#### `/pages/api/ip-diagnostico.js`

- **Caminho:** `/pages/api/ip-diagnostico.js` — **na raiz de `pages/api/`, não em `admin/`**, mas protegido pelo mesmo factory: `createAdminHandler({ …, requireAdmin: true })`.
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/api/helpers.js` — `fromNodeRequest`, `getTrustedProxyHops`, `resolveClientIP`.
  - Procedimento de uso e leitura da resposta: `docs/DEPLOY_proxy_e_IP.md` §6 — aqui ficam só a existência da rota e a contagem.
- **Propósito:** diagnóstico de topologia de proxy — relata **fatos** sobre como a requisição chegou (IP do socket, cadeia crua de `X-Forwarded-For`, hops efetivos, IP resolvido) e **incoerências verificáveis**, para o operador decidir o `TRUST_PROXY` com evidência.
- **Funcionalidades:**
  - GET admin-only, **sem efeito colateral** (não escreve em disco nem em banco).
  - **Não sugere número de hops**: o comprimento da cadeia é controlável pelo cliente (ele escreve as entradas à esquerda), então não mede quantos proxies existem — hops é fato do deploy. A resposta traz `fatos` e `sinais` (cada sinal com `ok` e o texto do que fazer, montado por `montarOrientacao`).
  - Helpers internos: `isLoopback`/`isPrivate` (classificação do IP), `parseChain` (quebra o header na ordem de chegada).
- **Observação:** arquivo **criado em 05/10/2026** (commit `8fa3944`) — posterior à análise de 23/09/2026, que não o incluía; ver "Histórico de Mudanças Relevantes".

### Integrações Externas (Fetchers)

Os três endpoints abaixo são usados pelo painel admin para **importar metadados automaticamente** a partir de URLs. Todos usam `createAdminHandler` com apenas método POST e compartilham a função `fetchWithTimeout()` com **timeout de 8 segundos** via `AbortController` (código duplicado nos três arquivos).

#### `/pages/api/admin/fetch-youtube.js`

- **Caminho:** `/pages/api/admin/fetch-youtube.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `zod` (dependência externa) — `urlSchema`.
  - API externa: `https://www.youtube.com/oembed` (oEmbed público).
- **Propósito:** Busca metadados de vídeo do YouTube.
- **Funcionalidade:** valida host oficial do YouTube (`ALLOWED_YOUTUBE_HOSTS`) e ID de 11 caracteres (`extractYoutubeId`), monta URL canônica (`https://www.youtube.com/watch?v=<id>`) anti-SSRF antes de consultar a API **oEmbed** pública (`youtube.com/oembed?url=...&format=json`), retorna `502` se o oEmbed falhar e `{ title }` em sucesso; registra auditoria. Timeout de 8s via `fetchWithTimeout()` com `AbortController` (`permission: 'Gestão de Vídeos'`, `rateLimit: { max: 30, window: 60000 }`).

#### `/pages/api/admin/fetch-spotify.js`

- **Caminho:** `/pages/api/admin/fetch-spotify.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `lib/media/spotify.js` — `extractSpotifyId`.
  - `zod` (dependência externa) — `urlSchema`.
  - `lib/infra/logger.js` — `logger`.
  - APIs externas: `open.spotify.com/oembed`, `open.spotify.com/embed/track/{id}` e a página pública do Spotify.
- **Propósito:** Busca metadados de música do Spotify.
- **Funcionalidades:** valida `extractSpotifyId(url)` e consulta sempre `https://open.spotify.com/track/<id>` em cascata (timeout de 8s cada):
  1. **oEmbed oficial** (`open.spotify.com/oembed`) — retorna o título com precisão.
  2. **Extração do Iframe de Embed** (`open.spotify.com/embed/track/{id}`) — obtém o artista pelo JSON interno do HTML.
  3. **Scraping com User-Agent de Googlebot** — extrai o artista da meta description (`og:description`, padrão "Artista · Música · Ano").
  - Decodifica entidades HTML no título/artista (`&quot;`, `&#39;`, `&amp;`), retorna `502` em erro de negócio (`BusinessError`) sem vazar `error.message` e `{ title, artist }` com fallback "Artista não identificado".

#### `/pages/api/admin/fetch-ml.js`

- **Caminho:** `/pages/api/admin/fetch-ml.js`
- **Arquivos acionados/relacionados:**
  - `lib/api/adminCrudHandler.js` — `createAdminHandler`.
  - `zod` (dependência externa) — `urlSchema`.
  - `lib/infra/logger.js` — `logger`.
  - APIs externas: `api.mercadolibre.com/items/{id}`, `/items/{id}/description`, `/products/{id}` e a página pública do Mercado Livre/Amazon/Shopee.
- **Propósito:** Busca dados de produto do Mercado Livre, Amazon e Shopee para importação facilitada.
- **Funcionalidades:** valida protocolo/host anti-SSRF (`detectStore` + `isPrivateOrLocalHost` bloqueando loopback/privadas/link-local), extrai códigos `MLB` (regex `MLB[-_]?\d+`, remove duplicatas), prioriza `item_id` explícito (se presente) e tenta (timeout de 8s cada):
  1. **API de Items** (`api.mercadolibre.com/items/{id}`) + descrição (`plain_text || ''`); em `401`/`403` chama `warnRejectedMlToken(status)` sem vazar token e interrompe o loop imediatamente rumo ao fallback HTML (`ADR-0063`).
  2. **API de Products/Catálogo** (`api.mercadolibre.com/products/{id}`) com `buy_box_winner`; também curto-circuita `401`/`403` com `logger.warn` seguro e `plain_text || ''` na descrição.
  3. **Scraping HTML controlado** (`scrapeFromHtml` restrito a `trustedHost: true`, com `redirect: 'manual'`, limite `MAX_REDIRECTS = 3` revalidando cada salto e leitura limitada a `2 MB` em `MAX_HTML_BYTES`) — extrai meta tags `og:title`, `og:image`, `og:description`, `product:price:amount` e faz parse de preço (retornando `422` em anti-bot ou `502` em erro de rede/redirecionamento não confiável).
  - Retorna `{ title, price, images, description }`; registra auditoria.

### Vendas Internas e Produtos Internos (pós-08/10/2026 — ADR-0037 / ADR-0044 / ADR-0045)

- **`/pages/api/admin/orders.js`:** gestão de pedidos internos via `createAdminHandler()` (permissão `'Gestão de Vendas'`, métodos `['GET', 'PUT']`, `rateLimit: { max: 30, window: 60000 }`). O `GET` aplica rate limit `60 req/min` (`api:admin:orders:get` com `Retry-After: 60` no `429`), valida `search` até `200` caracteres e rejeita filtros em array ou fora de enum (`PAYMENT_METHOD_VALUES` incluindo `'boleto'` ao lado de `'ticket'`/`'bolbradesco'`), e executa reconciliação ativa (`?sync=1`). O `PUT` exige corpo plano, `parsePositiveInt` no `id`, suporta `{ action: 'expire_abandoned' }` (`runExpireAbandonedOrders`), estorno financeiro explícito `{ refund_payment: true }` com lock lógico atômico via `claimOrderForRefund` (`409` em concorrência `REFUND_IN_PROGRESS`), `refundMercadoPagoOrder` (`POST /v1/orders/{id}/refund`), liberação via `releaseOrderRefundClaim` em falha (sem passthrough `401`/`403` e com `429` + `Retry-After`), auditoria `ESTORNAR E CANCELAR PEDIDO` e atualização logística com trava `ORDER_CANCELLED_CANNOT_REOPEN` (`HTTP 409`) e invalidação `products:*` (`ADR-0069`).
- **`/pages/api/admin/internal-products.js`:** CRUD e reordenação (`PUT action: 'reorder'`) de produtos internos da Modalidade B via `createAdminHandler()` (permissão `'Gestão de Vendas'`, `rateLimit: { max: 30, window: 60000 }`). Aplica isolamento estrito `modality = 'internal'` no `GET`, `POST`, `PUT` (`expectedModality: 'internal'`), `DELETE` (`expectedModality: 'internal'`) e `reorder`, invalidando `products:*` e gravando auditoria nas mutações. O default `shipping_type = 'free'` existe apenas no schema de criação; no `PUT` parcial o campo ausente permanece `undefined` e o domínio preserva `fixed`/`calculated`, `stock` e `shipping_cost` (`ADR-0051`). Tanto no `POST` quanto no `PUT` parcial, `stock` aceita apenas inteiro `>= 0` (`parseNonNegativeIntStock`) e `shipping_cost` usa o `normalizePrice` estrito de `lib/api/utils.js` (rejeitando com `400` entradas não numéricas, negativas ou fracionárias, mantendo `0` apenas para campo omitido ou vazio no `POST` e rejeitando strings vazias no `PUT`, `5.25`).

---

## 4. API Autenticação

### `/pages/api/auth/login.js`

- **Caminho:** `/pages/api/auth/login.js`
- **Arquivos acionados/relacionados:**
  - `lib/auth/auth.js` — `authenticateAndGenerateToken`, `setAuthCookie`, `setRefreshTokenCookie`.
  - `lib/api/helpers.js` — `detectSpoofedIP`, `getClientIP`.
  - `lib/infra/logger.js` — `logger`.
- **Propósito:** Endpoint de autenticação (login) — unificado para web e API externa.
- **Funcionalidades:**
  - POST apenas (405 com header `Allow` para outros).
  - **Detecção de IP spoofing** via `detectSpoofedIP()` com controle de `strictMode` baseado em `NODE_ENV`:
    - Em desenvolvimento (`NODE_ENV !== 'production'`): `strictMode=false` para evitar falsos positivos em testes de carga.
    - Em produção (`NODE_ENV === 'production'`): `strictMode=true` para detectar spoofing mesmo em localhost.
    - Suporte opcional à variável `ENABLE_STRICT_SPOOFING=true` para ativar o modo estrito em desenvolvimento (testes de segurança).
  - Rate limiting por IP (5 tentativas/60s) aplicado dentro de `authenticateAndGenerateToken()`.
  - Modo web (padrão): define cookies httpOnly `token` e `refreshToken` via `setAuthCookie()`/`setRefreshTokenCookie()` e retorna `{ success, user }`. O cookie `refreshToken` só é definido quando o refresh token foi persistido com sucesso; `user` inclui `permissionsLoaded` indicando se as permissões do cargo foram carregadas.
  - Modo API externa (`?response=body`): retorna `{ token, token_type, expires_in, refresh_token_stored, user }` no corpo. **[Correção 16/10/2026]** `refresh_token` e `refresh_token_expires_in` saíram do body: nenhum consumidor lia esses campos (a varredura em `load-tests/`, único usuário do modo, não os encontra), portanto expor a credencial de 30 dias aqui não tinha contrapartida. Ver [`ADR-0011`](adr/0011-erro-de-banco-503-e-refresh-token-fora-do-body.md). O `refresh_token_stored` permanece por ser booleano, não credencial.
  - Tratamento de erros específicos: `RATE_LIMITED` (429), `INVALID_CREDENTIALS` (401), `MISSING_FIELDS` (400).

### `/pages/api/auth/check.js`

- **Caminho:** `/pages/api/auth/check.js`
- **Arquivos acionados/relacionados:**
  - `lib/auth/auth.js` — `getAuthToken`, `verifyToken`.
  - `lib/infra/logger.js` — `logger`.
- **Propósito:** Verificação de autenticação do token JWT.
- **Funcionalidades:**
  - GET apenas (`405` com header `Allow: ['GET']` e `Cache-Control: no-store, private` em todas as respostas).
  - **Não usa `withAuth`** — valida manualmente com `getAuthToken(req)` (prioriza header `Authorization: Bearer` com fallback para cookie `token`) e `verifyToken(token)`.
  - Retorna 401 se token ausente ou inválido/expirado.
  - **[Correção 21/10/2026]** Rate limit por IP: 60 req/min, chave `api:auth:check` (o IP vem de `getClientIP`, que aplica o modelo `TRUST_PROXY`).
  - Sucesso: `{ success: true, data: { authenticated: true, user: { userId, username, role, permissions, permissionsLoaded } }, message }`.

### `/pages/api/auth/refresh.js`

- **Caminho:** `/pages/api/auth/refresh.js`
- **Arquivos acionados/relacionados:**
  - `lib/auth/auth.js` — `refreshAccessToken`, `setAuthCookie`, `setRefreshTokenCookie`, `getRefreshTokenCookie`.
  - `lib/infra/logger.js` — `logger`.
- **Propósito:** Renovação do access token via refresh token.
- **Funcionalidades:**
  - POST apenas (`405` com header `Allow: ['POST']` e `Cache-Control: no-store, private` em todas as respostas).
  - **[Correção 21/10/2026]** Rate limit por IP: 30 req/min, chave `api:auth:refresh` (o IP vem de `getClientIP`, que aplica o modelo `TRUST_PROXY`).
  - Obtém refresh token do **cookie HttpOnly** (`getRefreshTokenCookie`) primeiro ou do **body** (`req.body.refreshToken`, validado como `string`).
  - Delega a rotação atômica de uso único (`UPDATE refresh_tokens ... RETURNING user_id`, checando usuário antes de emitir novo refresh token) a `refreshAccessToken()` de `lib/auth/auth.js`.
  - Sucesso: atualiza cookies `token`/`refreshToken` e **omite `token` e `refresh_token` do corpo JSON padrão** (retornando `{ expires_in, user }`; aceita `?response=body` opt-in para expor apenas `{ token, token_type: 'Bearer' }`, nunca `refresh_token`).
  - Falha: limpa cookies antigos (`maxAge: 0`) e retorna 401.

### `/pages/api/auth/logout.js`

- **Caminho:** `/pages/api/auth/logout.js`
- **Arquivos acionados/relacionados:**
  - `lib/auth/auth.js` — `setAuthCookie`, `setRefreshTokenCookie`, `getRefreshTokenCookie`, `revokeRefreshToken`.
- **Propósito:** Endpoint de logout.
- **Funcionalidades:**
  - **[Correção 21/10/2026]** Aceita **apenas `POST`** — os demais métodos respondem **405**. Antes aceitaria qualquer método, e um `GET` deslogava a sessão.
  - Extrai o refresh token do cookie e invalida no banco via `revokeRefreshToken()` (falha na revogação não impede o logout).
  - Limpa os cookies `token` e `refreshToken` com `maxAge: 0` usando as mesmas funções de criação (opções consistentes).
  - Retorna `{ success: true, message }`.

---

## 5. Helper de API

### `/lib/api/pagination.js`

Já documentado na seção [2. API Pública](#2-api-pública) — serve de suporte para todos os endpoints que precisam de paginação padronizada. **Movido para `lib/` em 21/10/2026** (ver o motivo na seção 2): dentro de `pages/api/` ele virava uma rota que só respondia 500.

---

## 6. Blog

### `/pages/blog/index.js`

- **Caminho:** `/pages/blog/index.js`
- **Arquivos acionados/relacionados:**
  - `pages/blog/Blog.module.css` — CSS Module compartilhado do blog.
  - `components/Features/Blog/PostCard` — card de cada post.
  - `lib/infra/db.js` — `query()` (query SSR direta ao banco).
  - `next/head` e `next/link` — SEO e navegação.
- **Propósito:** Página de listagem dos posts do blog com paginação SSR.
- **Funcionalidades:**
  - `getServerSideProps` com **query direta ao banco** (`SELECT * FROM posts WHERE published = true ORDER BY created_at DESC LIMIT $1 OFFSET $2` + `COUNT(*)`) — sem fetch HTTP interno.
  - Paginação nativa via `LIMIT/OFFSET`; 9 posts por página.
  - Renderiza o componente `PostCard` (de `components/Features/Blog/PostCard`).
  - Navegação "Anterior"/"Próxima" com indicação de página atual.
  - **Estados diferenciados:** erro (`fetchError`) exibe mensagem amigável em destaque; lista vazia exibe "Nenhum post publicado ainda."
  - SEO via `next/head`.

### `/pages/blog/[slug].js`

- **Caminho:** `/pages/blog/[slug].js`
- **Arquivos acionados/relacionados:**
  - `pages/blog/Blog.module.css` — CSS Module compartilhado do blog (migrado de estilos inline em 28/11/2026 — `DS-04`).
  - `lib/infra/db.js` — `query()` (query SSR direta ao banco).
  - `next/head` e `next/link` — SEO e navegação.
  - `public/default-og-image.jpg` — imagem OG padrão quando o post não tem imagem.
- **Propósito:** Página de detalhe de post do blog (rota canônica).
- **Funcionalidades:**
  - `getServerSideProps` com query direta ao banco (`SELECT * FROM posts WHERE slug = $1 AND published = true`), retornando `notFound: true` se não existir ou em erro.
  - **SEO completo** com Open Graph (`og:type=article`, `og:url`, `og:title`, `og:description`, `og:image`, `og:site_name`, `og:locale`, `article:published_time`) e Twitter Cards — URLs absolutas usando `SITE_URL` com fallback para localhost.
  - **Acessibilidade e estrutura (`DS-04`):** link `<a href="#main-content" className="skip-link">`, contêiner `<main id="main-content">`, data de publicação em `--color-text-secondary` e seção de compartilhamento estruturada com `<h2>`.
  - **Lightbox de imagem:** zoom acionado por `<button type="button">` (`className={styles.imageZoomButton}`, foco visível duplo), fechamento com tecla `Esc`, foco automático ao abrir, `role="dialog"`, `aria-modal="true"`, `aria-label`.
  - **Compartilhamento:** botões para Facebook, WhatsApp e Instagram/Copiar Link (que usa `navigator.share` com fallback para `navigator.clipboard`) estilizados via `.shareButton` + `.shareFacebook`/`.shareWhatsapp`/`.shareInstagram` (`min-height: 44px` e contraste AA `≥ 4,5:1`).
  - Renderiza o conteúdo com `white-space: pre-wrap`.
  - Link de voltar para a home.

### `/pages/blog/Blog.module.css`

- **Caminho:** `/pages/blog/Blog.module.css`
- **Arquivos acionados/relacionados:**
  - Importado por `pages/blog/index.js` e `pages/blog/[slug].js`.
  - Consome CSS Custom Properties de `pages/styles/variables.css` (via `globals.css`).
- **Propósito:** Estilos CSS Module compartilhados entre as páginas do blog.
- **Estilos definidos:** listagem (`.container` com background `--color-bg-secondary`, `.header`, `.title`, `.subtitle`, `.grid` responsiva `minmax(300px, 1fr)`), detalhe do artigo (`.postHeader`, `.postTitle`, `.postDate` em `--color-text-secondary`, `.imageZoomButton` com foco duplo `:focus-visible`, `.postImage`, `.postContent`, `.shareSection`, `.shareTitle`, `.shareActions`, `.shareButton` com `min-height: 44px` e variantes AA `.shareFacebook`/`.shareWhatsapp`/`.shareInstagram`) e media query em `768px` (incluindo `.title` e `.postTitle`).

---

## 7. Estilos

> **Nota sobre a estrutura:** Os arquivos de design tokens JS (`/pages/styles/tokens/*.js`) e o gerador `generateTokensCSS.js` foram **removidos** do projeto por serem código morto (nenhum arquivo os importava). O `variables.css` (CSS estático pré-gerado) permanece como única fonte das CSS Custom Properties.

### `/pages/styles/variables.css`

- **Caminho:** `/pages/styles/variables.css`
- **Arquivos acionados/relacionados:**
  - Importado por `pages/styles/globals.css` via `@import` (único ponto de entrada — nenhum outro arquivo o importa diretamente).
  - Consumido indiretamente por toda a aplicação através das CSS Custom Properties.
- **Propósito:** **348 CSS Custom Properties** no `:root` (em 386 linhas) — a fonte única dos Design Tokens.
- **Categorias:** Primary/Secondary/Neutral/Feedback/Semantic/State/Spiritual Colors, Spacing e Spacing Semântico, Typography, Borders, Shadows (inclui `--shadow-glow` duplicada nas linhas 278 e 290), Breakpoints, Animation, Opacity e Z-Index.
- **Nota:** o comentário de cabeçalho do arquivo ainda diz "Gerado automaticamente a partir de /pages/styles/tokens/", mas essa pasta foi removida — o arquivo é hoje a fonte estática única (ver nota da seção).

### `/pages/styles/globals.css`

- **Caminho:** `/pages/styles/globals.css`
- **Arquivos acionados/relacionados:**
  - Importa `pages/styles/variables.css` via `@import`.
  - Importado por `pages/_app.js` (ponto de entrada dos estilos globais da aplicação).
  - `body.modal-open` é gerenciado pelo componente `Modal` (`components/UI`).
- **Propósito:** Estilos globais — reset CSS e base tipográfica.
- **Funcionalidades:**
  - Importa `variables.css` via `@import`.
  - Reset (`box-sizing`, `margin`, `padding` em `*`).
  - `html, body` com `font-family: var(--font-family-body)`, background `var(--color-bg-secondary)`, texto `var(--color-text-primary)`, `overflow-y: auto`.
  - `body.modal-open { overflow: hidden; }` — **lock de scroll** para modais (gerenciado pelo componente Modal).
  - `.skip-link` (`border-radius: var(--border-radius-lg)`) e `.skip-link:focus` com anel duplo visível (`outline: 2px solid var(--color-focus-primary)` + `box-shadow: var(--color-focus-ring)`).
  - Guard global `@media (prefers-reduced-motion: reduce)` desligando animações, transições e rolagem suave.
  - Links herdam cor e perdem sublinhado.

### `/pages/styles/Home.module.css`

- **Caminho:** `/pages/styles/Home.module.css`
- **Arquivos acionados/relacionados:**
  - Importado por `pages/index.js` (home).
  - Consome CSS Custom Properties de `variables.css`.
- **Propósito:** Estilos CSS Module da página inicial.
- **Características:** layout flex column (min-height 100vh), `.title` uppercase com `letter-spacing: 2px` (sem gradiente), `.subtitle` com largura máxima 800px, `.settingsError` (itálico, cor terciária), `.imageContainer` (máx. 1100px, altura 320px, border-radius, sombra) e `.heroImage` con hover scale (1.05). Responsivo para 768px e 480px. Todos os valores usam CSS Custom Properties.

### `/pages/styles/Login.module.css`

- **Caminho:** `/pages/styles/Login.module.css`
- **Arquivos acionados/relacionados:**
  - Importado por `pages/login.js` — **único consumidor** (confirmado por grep no repositório).
  - Consome CSS Custom Properties de `variables.css`.
- **Propósito:** Estilos CSS Module da página de login (`/login`).
- **Características:** 318 linhas, 22 seletores de topo (`.page`, `.card`, `.header`, `.title`, `.subtitle`, `.form`, `.field`, `.label`, `.input` com `--border-radius-lg` e foco `border-color: var(--color-primary-500)`, `.inputWrap`, `.hasToggle`, `.toggle`, `.inputInvalid` com `var(--color-error-halo)`, `.fieldError`, `.errorSummary`, `.summaryList`, `.forgotRow`, `.link`, `.footer`, `.loadingStatus`, `.requiredNote`, `.eyebrow`), responsivo em `@media (min-width: 640px)` e com `@media (prefers-reduced-motion: reduce)` desligando as animações.
- **Observação:** criado em **03/10/2026** junto com `pages/login.js` (commit `73dbc86`; ajustado em `5beabc7`, 04/10/2026); fora da análise de 23/09/2026.

### `/pages/styles/DesignSystem.module.css`

- **Caminho:** `/pages/styles/DesignSystem.module.css`
- **Arquivos acionados/relacionados:**
  - Importado por `pages/design-system.js`.
  - Consome CSS Custom Properties de `variables.css`.
- **Propósito:** Estilos CSS Module da página de demonstração do Design System.
- **Características:** header com gradiente azul (`primary-500` → `primary-700`), seções com card/sombra, classes de paleta de cores (`primary50`...`primary900`, `secondary50`...`secondary700`, `success/error/warning/info`), componentes de demonstração (`demoStack`, `demoBox`), lista de documentação e footer escuro. Responsivo para 768px. Todos os valores usam CSS Custom Properties.

### `/pages/styles/NotFound.module.css`

- **Caminho:** `/pages/styles/NotFound.module.css`
- **Arquivos acionados/relacionados:** importado por `pages/404.js` (`70` linhas).
- **Propósito:** estilos exclusivos da página 404 canônica usando apenas tokens de `variables.css` (substituindo estilos inline em 28/11/2026), com `.main`, `.card`, `.code`, `.title`, `.message` (`--color-text-secondary`) e `.homeLink` (`min-height: 44px`, `--border-radius-lg` e foco duplo `:focus-visible`).

### `/pages/styles/CustomerPages.module.css`

- **Caminho:** `/pages/styles/CustomerPages.module.css`
- **Arquivos acionados/relacionados:** importado por `pages/entrar.js`, `pages/minha-conta.js` e `pages/checkout/[id].js` (`design-system/pages/customer.md`).
- **Propósito:** estilos do portal de visitante e checkout transparente usando exclusivamente tokens de `variables.css` (`691` linhas, validado pelo guard `tests/unit/tests-hygiene/css-tokens.test.js`), com `.alertTitle` para títulos `h2` de feedback pós-checkout, estado `.googleButtonHostBusy`, `.accountMethodRow`/`.accountMethodHint` para vínculo Google em `/minha-conta` (`ADR-0063`), controles e alertas/caixas (`.alert*`, `.pixBox`, `.qrImage`) unificados em `--border-radius-lg`, `.divider` em `--color-text-secondary`, `.inlineLink`, `.actionLink` (`min-height: 44px`, com `.actionRow .actionLink { margin-top: 0; }` em `/checkout/[id]`), `.touchButton` (`min-height: 44px`), `border-color: var(--color-primary-500)` no foco, foco duplo acessível e classes responsivas dos cartões de pedido em `/minha-conta` (`.orderDetailsGrid`, `.orderQuantityItem`, `.orderPaymentMethodItem`, `.orderDatesRow`, `.orderDateValue`, `.orderAddress`).

---

## Resumo Quantitativo

| Categoria | Quantidade |
|-----------|:----------:|
| Páginas raiz | 6 |
| APIs públicas | 10 |
| APIs admin | 16 |
| APIs autenticação | 4 |
| Helper de API | 1 |
| Rota de uploads | 1 |
| Páginas blog | 2 |
| CSS Module blog | 1 |
| Estilos globais e módulos | 5 |
| **Total** | **46** |

> **Contagens conferidas no repositório em 08/10/2026** (`find pages -type f` = **46** arquivos: 40 `.js` + 6 `.css`). Detalhe das linhas: **Páginas raiz 6** = `_app`, `_document`, `index`, `admin`, `design-system`, **`login`**; **APIs admin 16** = os 15 de `pages/api/admin/` **+ `ip-diagnostico.js`**, que fica na raiz de `pages/api/` mas é `requireAdmin` (por isso não está entre os 10 públicos); **Rota de uploads 1** = `pages/api/uploads/[...path].js` (alvo do `rewrite` `/uploads/*`, que a tabela anterior não listava); **Estilos 5** = `globals`, `variables`, `Home`, **`Login`**, `DesignSystem`. As omissões de `login.js`, `Login.module.css`, `ip-diagnostico.js` e `uploads/[...path].js` vêm de entradas de arquivo posteriores à análise de 23/09/2026 (ver histórico abaixo).

---

## Histórico de Mudanças Relevantes (documentação de apoio)

- **12–13/05/2026:** Endpoints `/api/v1/*` removidos e unificados na raiz; `[slug].js` catch-all removido (migrado para `blog/[slug].js`); 14 endpoints admin refatorados para `createAdminHandler()`; tokens CSS aplicados; validação Zod adicionada em endpoints admin; timeouts de 8s adicionados nos fetchers externos.
- **13/06/2026:** try/catch adicionado no `login.js` em torno de `authenticateAndGenerateToken()`.
- **28–30/07/2026:** Documentação consolidada em `PROJECT_pages.md` e `UPGRADE_pages.md`.
- **01/08/2026:** Nova análise profunda dos 42 arquivos atuais — corrigidos pontos divergentes (Cache-Control real dos endpoints, `check.js` sem `withAuth`, `globals.css` com `body.modal-open`, `Home.module.css` sem gradiente), identificado bug `await await` em `admin/users.js` e outros pontos registrados no `UPGRADE_pages.md`.
- **04/09/2026:** `admin/dicas.js` passa a invalidar `dicas:public:*` também no POST e no DELETE (o PUT já invalidava) — dica criada ou excluída no Painel Administrativo reflete imediatamente na página pública.
- **05/09/2026:** `admin/videos.js` centraliza a extração da mensagem de validação na função exportada `getValidationMessage()` (usada no POST e no PUT), eliminando a lógica duplicada na camada de rota.
- **09/09/2026:** Controle de `strictMode` baseado em `NODE_ENV` — `proxy.js` e `pages/api/auth/login.js` passam a controlar o parâmetro `strictMode` da função `detectSpoofedIP` com base no ambiente (`NODE_ENV`), evitando falsos positivos em testes de carga durante o desenvolvimento e mantendo a proteção em produção. Suporte opcional à variável `ENABLE_STRICT_SPOOFING=true` para testes de segurança em desenvolvimento.
- **23/09/2026:** Reanálise completa dos 42 arquivos com processo sequencial (análise → atualização → releitura → validação). Adicionadas a seção "Estrutura de Arquivos e Pastas" e o campo "Arquivos acionados/relacionados" em todas as seções; corrigido o total de custom properties de `variables.css` (348 propriedades em 386 linhas — o número anterior confundia linhas com propriedades); registradas ausências de `permission` explícita na config de `admin/musicas.js`, `admin/dicas.js`, `admin/backups.js` e `admin/rate-limit.js`; detalhado o modo API externa do `login.js` (`refresh_token_stored`); confirmados os pontos de atenção existentes (`await await` em `admin/users.js`, import sem extensão em `admin/backups.js`, 405 sem `Allow` em `check.js` e `videos.js`).
- **08/10/2026:** Reconciliação das contagens com o repositório — o total voltou a ser conferido com `find pages -type f` e passou de **42 para 46 arquivos** (a frase "42 arquivos" das entradas de 01/08 e 23/09 acima descreve o estado daquelas datas, e continua sendo o retrato delas). Quatro entradas posteriores à análise de 23/09 não estavam refletidas nem na árvore nem nas seções e foram acrescentadas: **`pages/login.js`** + **`pages/styles/Login.module.css`** (criados em `73dbc86`, 03/10/2026, ajustados em `5beabc7`, 04/10/2026), **`pages/api/ip-diagnostico.js`** (`8fa3944`, 05/10/2026, admin-only na raiz da API) e **`pages/api/uploads/[...path].js`** — este já constava na árvore mas faltava no "Resumo Quantitativo", e **ainda não está commitado** (arquivo novo no working tree; `git log --diff-filter=A` não retorna nada para ele). Os blocos "Visão Geral", árvore, seção 3 (agora "15 endpoints em `admin/` + `ip-diagnostico.js`") e a tabela de resumo foram ajustados; a diferença entre "10 endpoints de API pública" e os 11 arquivos `.js` na raiz de `pages/api/` é justamente o `ip-diagnostico.js`.
- **09/10/2026:** A resolução do diretório de uploads — `path.resolve(process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads'))` — foi extraída de quatro handlers para o novo módulo `lib/infra/storage.js`, eliminando a duplicação. Quatro endpoints passaram a importar a resolução única em vez de expressá-la inline: **`uploads/[...path].js`** (as funções locais `uploadsRoot()` e `legacyUploadsRoot()` foram removidas e agora vêm do módulo), **`upload-image.js`**, **`placeholder-image.js`** (o array `uploadDirs` inline virou `uploadRoots()`, preservando a ordem ativo→legado) e **`admin/integrity.js`**. Nenhuma lógica de runtime mudou: ordem de resolução das raízes, cache de 5 minutos do `placeholder-image.js` e a proteção contra path traversal em `resolveInside()` foram preservados. O motivo da extração foi eliminar os 12 avisos `Dynamic filesystem access causes tracing of the whole project` do Turbopack (Next.js 16), buildando limpo. Os avisos restantes foram marcados com `/*turbopackIgnore: true*/`, que declara o acesso intencional em vez de mascará-lo.
- **16/10/2026:** Reconciliação com o commit `524074c` (motivo e contexto em [`ADR-0010`](adr/0010-admin-como-cargo-e-validacao-de-nome.md) e [`ADR-0011`](adr/0011-erro-de-banco-503-e-refresh-token-fora-do-body.md)). O ponto de atenção `await await` em `admin/users.js` foi resolvido — o `await` duplicado nas três chamadas de `logActivity` foi removido. `admin/users.js`: `role` ficou obrigatório no create (saiu o `.default('admin')`) e passou a ser verificado contra a tabela `roles` por `roleExists()` em POST e PUT (400 nomeando o cargo inexistente). `admin/roles.js`: `permissions` validado contra a lista oficial via `superRefine` (400 nomeando a permissão inválida). `musicas.js`: `limit` ganhou `.max(100)`, alinhando o teto às demais rotas paginadas. As seis rotas públicas com 400 de paginação/parâmetros (`dicas`, `musicas`, `posts`, `products`, `settings`, `videos`) passaram a importar `INVALID_PAGINATION_MESSAGE`/`INVALID_PARAMS_MESSAGE` de `lib/api/helpers.js` (definição e detalhe em [`PROJECT_lib.md`](PROJECT_lib.md) §1.2). `login.js`: `refresh_token`/`refresh_token_expires_in` saíram do body de `?response=body`. O wrapper de `requestId` e a política 503/500 do `createAdminHandler` afetam todas as respostas admin e ficam documentados em [`PROJECT_lib.md`](PROJECT_lib.md) §1.1, não neste documento.
- **27/11/2026:** Sincronização da descrição de `/pages/_document.js` (remoção da menção obsoleta a Montserrat, inclusão de Playfair Display, `<meta name="referrer" content="strict-origin-when-cross-origin" />` e origens GIS na CSP incluindo `connect-src`) e adição das rotas/páginas de visitante e pagamento (`/entrar`, `/minha-conta`, `/checkout/[id]`, `/api/customer/auth`, `/api/customer/orders`, `/api/checkout` e `CustomerPages.module.css`, preservando o recorte histórico de contagens de 08/10/2026 no resumo).
- **28/11/2026:** Inclusão dos arquivos da área do visitante e checkout diretamente na árvore de diretórios do topo, além da resiliência a `429`/`5xx` em `GET /api/customer/auth` nas páginas `/minha-conta` e `/checkout/[id]`, `Cache-Control: no-store, private` em `/api/checkout` e ativação completa de `customer_refresh_tokens` em `/api/customer/auth` (`ADR-0046`).
- **28/11/2026 (Mercado Pago / Vendas Internas):** Sincronização documental das rotas `/pages/api/webhooks/mercadopago.js`, `/pages/api/admin/orders.js` e `/pages/api/admin/internal-products.js` na árvore e seções correspondentes, além do detalhamento de rate limit, idempotência, anti-replay, flag `MP_ENABLE_DEBIT_CARD`, estorno opt-in e expiração em `/api/checkout.js` (`ADR-0044` / `ADR-0045`).
- **28/11/2026 (Design System / Ciclo 2):** Inclusão de `pages/404.js` e `pages/styles/NotFound.module.css` na árvore e seções 1/7 (substituição de estilos inline, `skip-link` e `noindex, follow`), atualização de `pages/design-system.js` (`AppIcon` e `noindex, nofollow`), `pages/blog/[slug].js` e `pages/blog/Blog.module.css` (migração de estilos inline, zoom via `<button>`, `skip-link`, `h1`→`h2` e contraste AA nos botões sociais — `DS-04`), `globals.css` (`.skip-link:focus` + `prefers-reduced-motion`), `Login.module.css` (`--border-radius-lg` + `var(--color-error-halo)`) e `CustomerPages.module.css` (raios `--border-radius-lg`, `border-color: var(--color-primary-500)` no foco e `.divider` em `--color-text-secondary`). Contagem física conferida via `find pages -type f`: **58 arquivos** no diretório.
- **28–29/11/2026 (APIs / Ciclo 2 — `ADR-0047` e `PA-01`–`PA-03`):** Endurecimento transversal de `/api/auth/*` (`Cache-Control: no-store, private`, omissão de tokens no body padrão de `refresh.js` e `Allow` em `check.js`), `/api/settings` (remoção do bypass `editor`, `Object.hasOwn` e rate limit bloqueante), `/api/upload-image` (RBAC fail-closed e extensão via `sharp`), `/api/uploads/[...path]` (`realpath` + `CONTENT_TYPES`), `/api/cleanup-test-data` (`404` em produção, cargo `admin`, rate limit e auditoria), `/api/admin/stats` (`18 → 7` queries), `/api/admin/integrity` (`getRedisInstance()`, `fs.promises`, `getAvailableBackups`, mensagens sem `error.message` e rate limit `30/min`), `/api/admin/rate-limit` (`getRedisInstance()`, `getClientIP`, whitelist/CSV/chaves por endpoint e auditoria), `/api/admin/fetch-{youtube,spotify,ml}` (`502`/anti-SSRF/`redirect: 'manual'`/`2 MB`), `/api/admin/{users,roles}` (proteção contra renomeação do `admin` e `parsePositiveInt`), headers `Allow` em todos os `405` públicos e correção do contrato `void` em `pages/api/placeholder-image.js` (`res.end()` sem `return`, eliminando aviso em `next dev`).
- **02/12/2026 (Rate Limiting e chaves por endpoint — `OCOR-2026-12-02-02`):** `/pages/api/posts.js` passou a usar chaves distintas `api:public:posts:search` (`100`) e `api:public:posts:list` (`300`), enquanto `/pages/api/admin/rate-limit.js` migrou `ENDPOINT_LIMITS`, `extractIpAndLimit` e `normalizeRateLimitIp` para `lib/api/rate-limit-keys.js`, passou a normalizar `::ffff:` na whitelist (`GET`/`POST`/`DELETE`) e comparar o IP exato extraído em `deleteRateLimitKeysForIp`.
- **05/12/2026 (Ciclo 3 Mercado Pago — `ADR-0051`):** Sincronização das rotas de pagamento: binding de `data.id` restrito à query assinada e `Cache-Control: no-store, private` no webhook; `parsePositiveInt` e mensagem pública genérica para `401` do gateway no checkout; validação de corpo plano/enums/`parsePositiveInt` e whitelist de status `{400, 409, 422, 502, 503}` no estorno de `admin/orders.js`; default de `shipping_type` restrito à criação em `admin/internal-products.js`. Ver [`docs/melhoria_mercadopago.md`](melhoria_mercadopago.md) §3.12.
- **08/12/2026 (Datas em `/minha-conta` — `ADR-0059`):** Atualização de `/pages/minha-conta.js` e `CustomerPages.module.css` (`612` linhas) para exibir `Data do pedido`, `Data do cancelamento` (somente `Cancelado`) e `Data do pagamento` (somente `Pago`) na mesma linha (`.orderDatesRow`) abaixo da linha `Forma de pagamento:`, consumindo `resolveOrderDateTime` de `utils/format-order-date.js`. Ver [`design-system/pages/customer.md`](../design-system/pages/customer.md) e [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) §5.1.
- **12/12/2026 (Design System / Ciclo 3 — `DS-08`, `DS-10`, `PR-09`):** Adição de `<a href="#main-content" className="skip-link">` em `pages/minha-conta.js`, `pages/checkout/[id].js`, `pages/entrar.js` e `pages/login.js` (mais `id="main-content"` em `pages/login.js`); criação de `.inlineLink`, `.actionLink` (`min-height: 44px` + `AppIcon name="externalLink"`) e `.touchButton` (`min-height: 44px`) em `CustomerPages.module.css` (`664` linhas) aplicados aos links/botões de `minha-conta.js` e `checkout/[id].js`; unificação de `.alert*`, `.pixBox`, `.qrImage` e `.skip-link` (`globals.css`) para `--border-radius-lg`; e remoção de fallbacks hex redundantes em `pages/blog/Blog.module.css`. Contagem física inalterada: **58 arquivos**.
- **12/12/2026 (Fechamento estrutural `PR-05` — paridade e acessibilidade):** Migração dos links externos de comprovante PIX e boleto em `pages/checkout/[id].js` (`1.274` linhas) de `styles.backLink` para `styles.actionLink` (com `.actionRow .actionLink { margin-top: 0; }` em `CustomerPages.module.css`, `668` linhas) e padronização do estado de carregamento com `.pageSubtitle` + `role="status"` em `pages/checkout/[id].js` e `pages/minha-conta.js` (`360` linhas). Contagem física inalterada: **58 arquivos**.
- **17/12/2026 (Fechamento `H1`/`H6`/`ML_ACCESS_TOKEN` — [`ADR-0063`](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)):** `pages/api/customer/auth.js` (`434` linhas) passa a emitir/validar desafio `customerGoogleNonce` sob `GET ?googleNonce=1` e `POST action='google'` com trava atômica anti-replay (`google_nonce_used:<hash>`) sem queimar o nonce em `503`; `pages/entrar.js` (`481` linhas) injeta `nonce` no GIS e renova o desafio fora de `503`/`429`; `pages/minha-conta.js` (`370` linhas) exibe `.accountMethodRow` (`.badgeInfo` `"Conta vinculada ao Google"` + `.accountMethodHint`) consumindo `.accountMethodRow`/`.accountMethodHint` em `CustomerPages.module.css` (`682` linhas); e `pages/api/admin/fetch-ml.js` (`555` linhas) registra `warnRejectedMlToken(status)` e cai imediatamente no preview HTML em `401`/`403` da API do Mercado Livre com `plain_text || ''` na descrição. Contagem física inalterada: **58 arquivos**.
- **20/12/2026 (Ciclo 6 Mercado Pago — [`ADR-0066`](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md)):** `pages/checkout/[id].js` remove `trackingDisabled: true` do SDK v2, carrega `security.js` (`view="checkout"`) e envia `X-Meli-Session-Id` (`MP_DEVICE_SESSION_ID`), além de reutilizar `TRANSIENT_PAYMENT_STATUSES` e explicitar escopo de débito na Orders API; `pages/api/checkout.js` propaga `deviceSessionId`/`X-Meli-Session-Id` e repassa HTTP `429` (`Retry-After`); e `pages/minha-conta.js` passa a aceitar `payment_method="boleto"` sem duplicar `"Boleto bancário (Boleto bancário)"` (`PR-05`). Contagem física inalterada: **58 arquivos**.
- **22/12/2026 (Fechamento do backlog UI/acessibilidade `PR-05` — [`docs/melhoria_mercadopago.md`](melhoria_mercadopago.md) §4.11 item 8):** `pages/checkout/[id].js` ganha `radiogroup` WAI-ARIA por teclado (`utils/keyboardNavigation.js`), `autoComplete` WHATWG nos campos de endereço, associação centralizada de hints/erros via `aria-describedby`/`aria-invalid`, renovação única em `401` também em `verifyOrderStatus` (`utils/customerSessionRefresh.js`) e hierarquia `<h1>` → `<h2>` (`.alertTitle` em `CustomerPages.module.css`) em loading, erro e `completedOrder`; `pages/minha-conta.js` adota refresh único `401` em `/api/customer/orders` + tratamento de `429` e logout seguro com `loggingOut`; `pages/entrar.js` adiciona `roving tabindex` + teclado e `role="tabpanel"` nas abas de acesso; e `pages/admin.js` adiciona navegação por teclado nas subabas `SECURITY_SUBTABS`, `<h2>` em `permissionsLoadFailed` e `alt` em pt-BR no cabeçalho. Contagem física inalterada: **58 arquivos**.
- **23/12/2026 (Fechamento e reconciliação do Ciclo 4 de Design System — [`docs/melhoria_design.md`](melhoria_design.md) §6.9–§6.10):** `pages/admin.js` sincroniza headings (`Visualização` `<h2>` → prévia `<h3>`), `<Spinner>` único com `role="status"`, `name="site_title"`/`name="site_subtitle"`, `aria-hidden="true"` nos ícones de `SECURITY_SUBTABS` e estado `imagePreviewUrl` com `URL.revokeObjectURL` em cleanup (`useEffect`); `pages/entrar.js` adiciona `name`, `aria-invalid` e `aria-describedby="#customer-auth-error"` nos inputs de login/cadastro sob `.modeTabs` (`aria-label="Opções de acesso"`); e `pages/minha-conta.js` restringe `<p role="status">Carregando informações da sua conta...</p>` ao estado `loading` (exibindo `.pageSubtitle` em `!customer && !loading`). Contagem física inalterada: **58 arquivos**.
- **24/12/2026 (Guarda de hexes CSS-in-JS — [`docs/melhoria_design.md`](melhoria_design.md) §6.11):** corrigida a referência obsoleta de `theme-color` (`#2c3e50`/`#1a252f` → `#fafafa`/`#171717`) em `/pages/_document.js` e documentada a cobertura pelo invariante `#23` de `css-tokens.test.js` em `/pages/_app.js`, `/pages/_document.js` e `/pages/api/placeholder-image.js`. Contagem física inalterada: **58 arquivos**.
- **26/12/2026 (Execução dos `8` requisitos parcialmente conformes do Ciclo 7 MP — [`ADR-0069`](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)):** `/pages/_document.js` inclui `https://*.mercadopago.com.br` (`script-src`/`frame-src`), `https://*.mlstatic.com` (`frame-src`) e remove `payment=()` da `Permissions-Policy`; `/pages/checkout/[id].js` reseta parcelas ao trocar/limpar BIN, bloqueia cruzamento incompatível `credit_card`↔`debit_card` mantendo `debit_card`+`prepaid_card` e exibe card 3DS com link `https:` em `pending_challenge` (acompanhado por `/pages/minha-conta.js`); `/pages/api/checkout.js` valida CEP/UF, bloqueia incompatibilidade crédito↔débito no servidor e completa fingerprint de idempotência com endereço + parcelas; `/pages/api/webhooks/mercadopago.js` suporta `chargebacks`/`topic_chargebacks_wh`, `400` em ID inválido, `status_detail` seletivo e `Retry-After` (`60s` no `429`, replicado em `checkout.js`, `customer/orders.js` e `admin/orders.js`); e `/pages/api/admin/orders.js` + `/pages/api/admin/stats.js` unificam `'ticket'`/`'boleto'`/`'bolbradesco'` e adotam `claimOrderForRefund`/`releaseOrderRefundClaim`. Contagem física inalterada: **58 arquivos**.
- **26/12/2026 (Fechamento de `REQ-MP-09` e `REQ-MP-11` — [`ADR-0070`](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)):** `/pages/api/webhooks/mercadopago.js` passa a encaminhar `totalAmount`, `paidAmount` e `currencyId` (produção e sandbox) e expor `financialMismatch: true` sem invalidar cache quando a guarda financeira retém o pedido; `/pages/api/checkout.js` propaga esses metadados da resposta síncrona de `createMercadoPagoPayment` até `attachOrderPaymentInfo`; e `/pages/checkout/[id].js` + `/pages/minha-conta.js` exibem aviso de pedido em verificação via `getPaymentFeedback`. Contagem física inalterada: **58 arquivos**.
