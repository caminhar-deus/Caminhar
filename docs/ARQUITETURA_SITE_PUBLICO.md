# ARQUITETURA DO SITE — LINK PÚBLICO

> Escopo: apenas a área pública (qualquer visitante). O painel administrativo está documentado em `docs/ARQUITETURA_SITE_PRIVADO.md`. Ambos os ambientes compartilham a mesma identidade visual (ancorada em `design-system/MASTER.md` e `pages/styles/variables.css`), preservando estruturas de navegação e responsabilidades próprias.
> Fonte: 12 capturas de tela do site em desenvolvimento + código-fonte atual + diretrizes do dono do projeto.
> Última atualização: 2026-12-26 (integridade financeira `REQ-MP-09` e `items[]` `REQ-MP-11` — `ADR-0070`; hardening parcial `ADR-0069`). Anterior: 2026-12-23
> Legenda: [PLANEJADO] = alvo ainda não implementado, informado pelo dono | [OBSERVADO] = visto nas imagens/estado legado | [HIPÓTESE] = inferido, confirmar antes de assumir.

---

## 1. Visão geral

- **Nome:** O CAMINHAR COM DEUS
- **Slogan:** "Reflexões e ensinamentos sobre a fé, espiritualidade e a jornada cristã"
- **Público:** Católico Cristão.
- **Idioma:** Português (pt-BR). Moeda: R$. Data no formato dd/mm/aaaa.
- **Tecnologia:** Next.js **Pages Router** (sem App Router — [ADR-0002](adr/0002-nextjs-pages-router.md)) + React; CSS Modules e tokens em `pages/styles/variables.css` (sem Tailwind); 404 canônico em `pages/404.js` (rotas inexistentes e `notFound: true`).
- **Dados:** PostgreSQL (`pg`) com SQL parametrizado e **sem ORM** ([ADR-0003](adr/0003-postgres-without-orm.md)); cache L1/L2 (Redis + fallback em memória — [ADR-0004](adr/0004-two-level-cache-with-memory-fallback.md)).
- **Validação, autenticação e APIs:** Zod; JWT `HttpOnly` + RBAC em `/login` para operadores ([ADR-0005](adr/0005-jwt-http-only-rbac.md)); contas de visitante isoladas em `/entrar` e `/minha-conta` (`customers`, §5.1). Rate limiting usa IP de `getClientIP(req)` (`lib/api/helpers.js`), ignorando `X-Forwarded-For` por padrão (`TRUST_PROXY=0`); `/uploads/:path*` e `/api/uploads/:path*` (`pages/api/uploads/[...path].js`) aplicam `fs.promises.realpath`, whitelist `CONTENT_TYPES`, `X-Content-Type-Options: nosniff` e `Content-Security-Policy: default-src 'none'; sandbox` (`next.config.js`).
- **Build e ferramentas:** Node.js/npm; `next-sitemap` (`next-sitemap.config.js` gera `robots.txt` e exclui explicitamente do sitemap e `robots.txt` as rotas `noindex`: `/entrar`, `/minha-conta`, `/checkout`, `/checkout/*` e `/login`), `web-vitals`, `sharp` e `formidable`.
- **Qualidade:** Jest/Testing Library, Testcontainers (PostgreSQL), Cypress (E2E — Chrome for Testing, [ADR-0050](adr/0050-cypress-chrome-for-testing-default-browser.md)), k6 (carga/segurança), ESLint, dependency-cruiser e knip.
- **Rotas e layout:** home única (`/`) com navegação horizontal em abas no cliente; complemento em `/blog`, `/blog/[slug]`, `/login` (operadores `/admin`), `/entrar`, `/minha-conta` e `/checkout/[id]` (§3.5 e §5.1). Superfície clara sobre fundo cinza suave e cartões em grade responsiva.

### 1.1 Identidade visual e padrões de interface (alinhamento com o Site Privado)

Site Público e Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md` §1.1) compartilham uma **identidade visual única**: clean, suave, minimalista e intuitiva, baseada em `pages/styles/variables.css`, `design-system/MASTER.md` e `design-system/pages/home.md`. Evitar excesso de cores, raios exagerados, animações bruscas e desvios sem justificativa funcional.

1. **Cores e contraste:**
   - **Superfícies:** página em `--color-bg-secondary` (`#f5f5f5`); cartões/controles em `--color-bg-primary` (`#fafafa`); divisores/apoio em `--color-bg-tertiary` (`#e5e5e5`).
   - **Primária:** `--color-primary-500` (`#2563eb`), hover `--color-hover-primary` (`#1d4ed8`), ativo `--color-active-primary` (`#1e40af`), realce `--color-primary-50` (`#eff6ff`) para aba ativa, links (`--color-text-link`), contadores, foco e ações primárias.
   - **Secundária:** `--color-secondary-500` (`#d4af37`) apenas em detalhes institucionais pontuais.
   - **Semânticos:** sucesso `--color-success-500` (`#10b981`), alerta `--color-warning-500` (`#f59e0b`), erro `--color-error-500` (`#ef4444`; `--color-error-50`/`--color-error-200`/`--color-error-800`) e desabilitado (componente inativo, não informação): botões/ações `opacity: var(--opacity-50)` + `cursor: not-allowed`; campos `--color-bg-secondary` + `--color-text-tertiary` + `cursor: not-allowed`; abas `--color-text-tertiary` + `opacity: var(--opacity-60)` + `cursor: not-allowed` (divergência `--opacity-60` registrada).
   - **Contraste e disciplina:** `--color-text-primary` (`#171717`, `15,9:1`) e `--color-text-secondary` (`#525252`, `7,5:1`) atendem WCAG AA (`≥ 4,5:1`); `--color-text-tertiary` (`#a3a3a3`) é reservado a placeholders/decorativos e ao estado desabilitado de componente inativo, nunca para informação. Em Músicas, busca/ordenação/paginação/contadores usam `--color-primary-500`, restringindo o verde da marca ao botão `"Ouvir no Spotify"` ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)).
2. **Tipografia:** `--font-family-display` (`"Playfair Display"`, serif) para destaques editoriais e `--font-family-body` (`"Inter"`, sans-serif) no restante. `h1` único (`--font-size-3xl`–`5xl`, `bold` `700`, `--line-height-tight` `1.25`); `h2` (`2xl`–`4xl`, `semibold`/`bold`); `h3` (`lg`, `semibold` `600`); corpo (`sm`/`base`, `400`, `--line-height-relaxed` `1.625`); abas/labels/botões (`sm`–`base`, `500`/`600`); metadados/avisos (`xs`–`sm`). Labels sempre visíveis (`htmlFor`/`id`); sem caixa alta em frases (salvo título do cabeçalho e chips de categoria).
3. **Abas e navegação:** navegação principal **horizontal** centralizada abaixo do banner (5 abas — barra lateral vertical é exclusiva do painel, `docs/ARQUITETURA_SITE_PRIVADO.md` §2.2), com `role="tablist"` (`aria-label="Seções principais"`), `roving tabindex` (`0`/`-1`), setas/`Home`/`End` via `utils/keyboardNavigation.js` (pulando `"Em Desenvolvimento"`) e `<Suspense>` fallback com `role="status"`.
   - Cada aba traz `AppIcon` (`components/UI/icons.js`, `aria-hidden="true"`, `strokeWidth="2"`) + rótulo: inativa `--color-text-secondary` (`medium`); hover `--color-text-primary`; selecionada (`aria-selected="true"`) `--color-text-primary` (`semibold`) + barra `--color-primary-500`; desabilitada `--color-text-tertiary`, opacidade reduzida e `cursor: not-allowed`; foco duplo azul (`outline: 2px solid var(--color-focus-primary); outline-offset: 2px; box-shadow: var(--color-focus-ring);`).
4. **Cards:** `BaseCard` (`components/UI/BaseCard.js`), superfície `--color-bg-primary`, borda `1px solid var(--color-border-light)`, `--shadow-xs`/`--shadow-card`, raio `--border-radius-xl` (`12px`), coluna flexível (`flex: 1` no corpo e `margin-top: auto` no rodapé) e hover `translateY(-3px)`/`--shadow-cardHover` entre `BaseCard` e `Testimonials` (respeitando `prefers-reduced-motion: reduce`).
5. **Arredondamentos:** controles/botões/campos/selects/paginação/abas em `--border-radius-lg` (`0.5rem` / `8px`); cartões/hero/modais em `--border-radius-xl` (`0.75rem` / `12px`); chips e botões circulares (carrossel, limpar `×`) em `--border-radius-full` (`9999px`).
6. **Botões:** alvo clicável obrigatório `≥ 44px` em páginas e features públicas (`size="lg"` `48px` ou classe com `min-height: 44px`, como `.touchButton`; `size="sm"` é vedado e `size="md"`/padrão sem elevação são bloqueados por `css-tokens.test.js`), `--font-size-sm` (`14px`) a `base` (`16px`), `medium`/`semibold`, `--border-radius-lg` (`8px`), sem `uppercase`. Primário (`--color-primary-500`/`--color-text-inverse`), secundário (`--color-bg-primary`/`--color-border-light`/`--color-text-primary`), link (`--color-text-link` para `Limpar filtros`, `Ler mais →`, `Assistir no YouTube`) e botões externos (Spotify, lojas parceiras). Estados: hover, `active` (`translateY(1px)`), `:focus-visible` duplo azul, `loading` e `disabled` (`--opacity-50`, `cursor: not-allowed`).
7. **Barras de busca e filtros:** container flex (`gap: var(--spacing-3)` a `var(--spacing-4); flex-wrap: wrap`), busca à esquerda (lupa SVG + limpar circular), controles de `44px` com `<label>` visível (`Ordenar por:`, `Categoria:`) e `Limpar filtros`; em `≤ 640px`, controles empilham em `100%`. Contador (`Mostrando X de Y ...` ou `X resultado(s) para "termo"`) e foco duplo azul uniformes em Músicas, Vídeos e Produtos.
8. **Espaçamentos (`--spacing-*`, escala `4px`):** `--container-xl` (`1280px`; banner `1100px`), respiro lateral `16px` mobile / `20px–32px` desktop; `--spacing-8`–`12` (`32px–48px`) entre seções; `--spacing-6`–`8` (`24px–32px`) filtros→grade; `gap` `32px` (`2rem`, 3 col. `≥ 1025px`), `24px` (`1.5rem`, 2 col. `769–1024px` e 1 col. `≤ 768px`) e `20px` (`1.25rem` `≤ 360px`); padding dos cards `--spacing-4`–`6` (`16px–24px`).
9. **Transições:** micro-interações `150ms–200ms` (`--easing-standard`); opacidade `0.4` na troca de página preservando `min-height`; troca client-side das abas mantém cabeçalho/banner/"Dicas do Dia" fixos; `@media (prefers-reduced-motion: reduce)` em `pages/styles/globals.css` desativa animações, transições e scroll suave.

## 2. Estrutura da página (de cima para baixo)

Todas as abas da home (`/`) compartilham o mesmo esqueleto:

1. **Cabeçalho:** link `skip-link` ("Pular para o conteúdo principal"), `h1` único `"O CAMINHAR COM DEUS"` (`text-transform: uppercase`, negrito, centralizado), subtítulo `--color-text-secondary` e acesso **"Entrar / Minha Conta"** (§5.1).
2. **Banner principal (hero):** `1100×320 px` (`--border-radius-xl`, `--shadow-md`). Lê `home_image_url` via `GET /api/settings` (somente leitura, cache + rate limit `600 req/min` → `429`), usando filename único por upload (`hero-image-<uuid>.<ext>`); sem setting, usa fallback `GET /api/placeholder-image` (`GET`/`HEAD` + `Allow` em `405`, `120 req/min` `api:public:placeholder-image`, `path.basename`, `HEAD` sem corpo, entrega binária `res.end()` retorno `void`, cache HTTP `5 min` sem `immutable`). Comum a todas as abas.
3. **Barra de abas (navegação horizontal pública):** `role="tablist"` (`aria-label="Seções principais"`) centralizada abaixo do banner (scroll horizontal discreto em telas estreitas; `roving tabindex` + `ArrowLeft`/`ArrowRight`/`Home`/`End` via `utils/keyboardNavigation.js` pulando `"Em Desenvolvimento"`), com `AppIcon` (`aria-hidden="true"`) + rótulo:
   | Ordem | Aba | Ícone SVG (`AppIcon`) | Estado |
   |---|---|---|---|
   | 1 | Reflexões & Estudos | `book` | Ativa; aba padrão ao abrir o site |
   | 2 | Em Desenvolvimento | `construction` | Visível mas desabilitada (`--color-text-tertiary`, sem clique) |
   | 3 | Músicas | `music` | Ativa |
   | 4 | Vídeos | `video` | Ativa |
   | 5 | Produtos Religiosos | `package` | Ativa |
   Aba ativa: `aria-selected="true"`, `semibold`, `--color-text-primary`, realce sutil e barra inferior `--color-primary-500`; demais ativas: `--color-text-secondary`.
4. **Conteúdo da aba** (§3), em `role="tabpanel"` ligado por `aria-labelledby` e altura mínima reservada.
5. **Dicas do Dia** — bloco fixo global ao final de todas as abas (§4).

> **Rotas públicas complementares:** `/blog` (listagem paginada completa), `/blog/[slug]` (leitura do artigo), `/entrar`, `/minha-conta`, `/checkout/[id]` (§3.5 e §5.1) e `/login` (exclusiva de operadores do `/admin`). Todas as páginas com `<main>` mantêm `skip-link` para `#main-content` (`css-tokens.test.js`).

### 2.1 Mapeamento entre abas (site privado × site público)

A correspondência entre as abas administrativas e suas abas públicas de exibição é a seguinte:

| Site privado — aba administrativa | Site público — aba de exibição |
|---|---|
| Posts/Artigos | Reflexões & Estudos |
| Gestão de Músicas | Músicas |
| Gestão de Vídeos | Vídeos |
| Gestão de Produtos | Produtos Religiosos — Modalidade A (cartões com link externo de marketplace) |
| Gestão de Vendas | Produtos Religiosos — Modalidade B (venda interna) + consulta de compras do visitante (§5.1) |
| Gestão de Dicas | Dicas do Dia |

Esse mapeamento deve ser mantido de forma consistente em toda a documentação. Produtos Religiosos é a única aba pública com duas origens administrativas, e as duas não se misturam (§3.5).

## 3. Abas

### 3.1 Reflexões & Estudos (padrão)
- **Fonte:** aba **Posts/Artigos** (§2.1); cadastro ilimitado, exibição exclusiva de **Publicado** (§6). Propósito: reflexões e estudos católicos cristãos com imagens e textos.
- **Título:** "Reflexões & Estudos". **Subtítulo:** "Edifique sua fé com nossos artigos mais recentes".
- **Layout:** 3 colunas × 2 linhas = 6 cartões/pág. (2 col. tablet, 1 col. mobile) pedidos via `/api/posts?response=v1&limit=6` (`GET`-only `405`, `limit ≤ 100`, `search ≤ 200` → `400 Bad Request`, rate limit `300 req/min` listagem / `100 req/min` busca com `getOrSetCache`).
- **Ordenação:** sem seletor (`ORDER BY position ASC, created_at DESC`): `position = 0` exibe mais recentes; com curadoria 1-based no painel, segue a ordem curada (§7, item 10).
- **Cartão e rodapé:** chips de categoria (pill azul-claro, maiúsculas, display-only, retornados em `categories` no `/api/posts` e SSR de `/blog`) → capa (~370x200) → título → resumo → divisória → data (`dd/mm/aaaa`) + `"Ler mais →"` (`/blog/[slug]`). Rodapé alinhado à base (`BaseCard` flex column — §7, item 6). Abaixo da grade: `"Ver todas as postagens"` → `/blog` quando há mais posts publicados.

### 3.2 Em Desenvolvimento
- **Estado e regra:** visível mas desabilitada e sem clique; ideias `[PLANEJADO]` (Palavra Diária, links católicos). Não habilitar nem implementar sem pedido explícito do dono (§8).

### 3.3 Músicas
- **Fonte:** aba **Gestão de Músicas** (§2.1); cadastro ilimitado, exibição exclusiva de **Publicado** (§6). Propósito: catálogo Spotify.
- **Controles:** busca `"Pesquisar por música ou artista..."` (lupa SVG + limpar circular), `"Ordenar por:"` e contador `"Mostrando X de Y músicas"` (`--color-primary-500`).
- **Ordenação:** **Padrão** (`Mais recentes` `created_at DESC, id DESC`), **"Posicionados"** (curadoria manual `position ASC, id ASC` — [ADR-0014](adr/0014-padrao-significa-mais-recentes-e-curadoria-como-posicionados.md)), `"Mais antigos"` (`created_at ASC, id ASC`), `"A-Z"` e `"Z-A"` (`lower(unaccent(titulo))` — [ADR-0033](adr/0033-videos-posicionados-indice-e-ordenacao-alfabetica.md)).
- **Embed e fallback:** apenas **tracks** (`open.spotify.com/embed/track/<id>`); URL não-track não renderiza iframe e mostra `"Prévia indisponível"` + `"Ouvir no Spotify"` (`AppIcon`, [ADR-0023](adr/0023-spotify-embed-limitado-a-tracks-com-fallback.md); §7, itens 1 e 9).
- **Grade, cartão e paginação:** 3 col. × 4 linhas = 12/pág. (2 tablet, 1 mobile) via `GET /api/musicas` (`GET`-only, `limit ≤ 100`, `search ≤ 200`, enum `sort` Zod, `60 req/min` no `getOrSetCache`). Cartão: player Spotify → título → artista (`--color-text-secondary`) → `"Ouvir no Spotify"`. Paginação: `"❮ Anterior | Página X de Y (Z músicas) | Próxima ❯"` (oculta com ≤ 1 pág.; troca explícita rola suavemente ao topo respeitando `prefers-reduced-motion`).

### 3.4 Vídeos
- **Fonte:** aba **Gestão de Vídeos** (§2.1); cadastro ilimitado, exibição exclusiva de **Publicado** (§6). Propósito: catálogo YouTube.
- **Controles:** busca `"Pesquisar por título ou descrição..."` (lupa SVG + limpar circular), `"Ordenar por:"` e contador `"Mostrando X de Y vídeos"`.
- **Ordenação:** **Padrão** (`created_at DESC`), **"Posicionados"** (`position ASC, id ASC` — [ADR-0033](adr/0033-videos-posicionados-indice-e-ordenacao-alfabetica.md)), `"Mais antigos"`, `"A-Z"` e `"Z-A"` (`lower(unaccent(titulo))`).
- **Grade, cartão e paginação:** 3 col. × 4 linhas = 12/pág. (2 tablet, 1 mobile) via `GET /api/videos` (`GET`-only, `limit ≤ 100`, `search ≤ 200`, enum `sort` Zod, `300 req/min` antes do cache). Cartão: embed YouTube (16:9) → título → descrição curta → `"Assistir no YouTube"` (`AppIcon`, `rel="noopener noreferrer"`, URL canônica por ID ou bruta — [ADR-0015](adr/0015-link-externo-assistir-no-youtube-no-cartao-de-video.md)). Paginação: `"❮ Anterior | Página X de Y (Z vídeos) | Próxima ❯"` (oculta com ≤ 1 pág.; troca explícita rola suavemente ao topo respeitando `prefers-reduced-motion`).

### 3.5 Produtos Religiosos
- **Propósito:** vitrine com **duas modalidades sempre diferenciadas** (Modalidade A = marketplace externo; Modalidade B = venda interna via Mercado Pago).

| | Modalidade A — link externo de marketplace | Modalidade B — venda interna |
|---|---|---|
| Estado | Implementada | Implementada ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md), `/checkout/[id]`, `/api/checkout`, `/api/webhooks/mercadopago`) |
| Origem no painel | **Gestão de Produtos** (`docs/ARQUITETURA_SITE_PRIVADO.md` §4.5) | **Gestão de Vendas** (`docs/ARQUITETURA_SITE_PRIVADO.md` §4.8) |
| Ação do cartão | Botão **"Link para `<site>`"** (`Mercado Livre`, `Shopee`, `Amazon`) em nova aba | Botão **Comprar** (ou estado esgotado quando estoque = `0`) |
| Onde ocorre a compra | No marketplace de destino (pedido/pagamento/entrega externos) | No Site Público via Mercado Pago (PIX, débito, crédito, boleto) |
| Registro no Caminhar | Nenhum | Pedido em Gestão de Vendas e na conta do comprador (§5.1) |

- **Fonte (Modalidade A):** aba **Gestão de Produtos** (§2.1); cadastro ilimitado, exibição exclusiva de **Publicado** (§6).
- **Controles:** `"Buscar produtos por nome..."` (lupa), `"Mín (R$)"`, `"Máx (R$)"`, `"Categoria:"` (`"Todas"`, facet `categories` deduplicado e filtrado via `LOWER(BTRIM(category))`), modalidade (`"Todos"`, `"Venda direta"`, `"Lojas parceiras"`), `"Ordenar por:"` e `"Limpar filtros"`.
- **Ordenação (servidor via `sort` com desempate por `id` — [ADR-0016](adr/0016-seletor-de-ordenacao-de-produtos-no-servidor.md)):** **Padrão** (`created_at DESC, id DESC`), **"Posicionados"** (`position ASC, id ASC`), `"Mais antigos"` (`created_at ASC, id ASC`), `"Menor preço"` (`price ASC, id ASC`), `"Maior preço"` (`price DESC, id ASC`).
- **Grade e cartão (Modalidade A):** 3 col. × 4 linhas = 12/pág. (2 tablet, 1 mobile) via `GET /api/products?public=true` (sem `?public=true` exige JWT + `Gestão de Produtos`; público valida `limit ≤ 100`, `sort`, `modality`, `60 req/min` antes do cache). Cartão: capa/carrossel com lightbox → selo `"Loja parceira"` → título → descrição (`flex: 1`, 3 linhas) → preço (`R$ X,XX`) + `"Link para <site>"` (link obrigatório no painel — [ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md); `"Comprar"` exclusivo da Modalidade B).
- **Contador, paginação e afiliados:** `"Mostrando X de Y produtos"` ou `"X resultados para \"termo\""` (`--color-primary-500`); `"❮ Anterior | Página X de Y (Z produtos) | Próxima ❯"` (oculta com ≤ 1 pág.; troca explícita rola suavemente ao topo respeitando `prefers-reduced-motion`). Rodapé exibe aviso da Modalidade A: `"Alguns links são de afiliados: podemos receber uma comissão pelas compras realizadas, sem custo adicional para você."`
- **Fluxo de compra interna (Modalidade B — ADR-0037):**
  1. Vitrine filtrável por `"Todos"`, `"Venda direta"` ou `"Lojas parceiras"`.
  2. Produto interno exibe selo `"Venda direta"` e botão **"Comprar"** (ou esgotado se estoque = `0`).
  3. **Comprar** define a quantidade (compra direta do item, sem carrinho multi-produto).
  4. **Autenticação obrigatória:** se deslogado, redireciona para `/entrar` (§5.1) e retorna ao checkout.
  5. **Entrega e frete:** endereço completo + frete do produto (grátis, fixo ou calculado) + validação/reserva de estoque.
  6. **Pagamento no site (Checkout Transparente Orders API `/v1/orders` e SDK v2 Mercado Pago):**
     - *Antifraude, Device ID e payload Orders API:* **SDK v2** sem `trackingDisabled: true` + `security.js` (`v2/security.js`, `view="checkout"`) enviando `MP_DEVICE_SESSION_ID` em `X-Meli-Session-Id` (`next.config.js`) → `X-meli-session-id` ao gateway; `POST /v1/orders` inclui `items[]` completos (categoria, descrição, `picture_url` HTTPS pública e item `shipping` quando `shipping_cost > 0`, propagados de `createInternalOrder` — [ADR-0070](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)), `payer.phone`, `payer.address.complement`, `config.location.state_id`, `additional_info`, `statement_descriptor` (`OCAMINHAR`) e `expiration_time` (`PT24H` **PIX**, `P5D` **boleto**).
     - *Meios, cartão e 3DS:* CPF/CNPJ (módulo 11); **PIX**; **débito/pré-pago** (`MP_ENABLE_DEBIT_CARD`/`NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` — [ADR-0045](adr/0045-mercadopago-refund-expiration-debit-flag-and-go-live.md)); **crédito** (SDK v2 com reset de parcelas ao trocar/limpar BIN; `/v1/card_tokens` restrito a `localhost` fora de prod); bloqueio `credit_card`↔`debit_card` incompatível no cliente/servidor (mantendo `debit_card`+`prepaid_card`); **boleto** padrão `id: 'boleto'` (compatível `bolbradesco`/`ticket`, nome real sem `'Cliente'`/`'Caminhar'` + endereço completo CEP `8` dígitos/UF `VALID_BR_STATES` — [ADR-0066](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md), [ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)).
     - *Desafio 3DS e CSP:* em `action_required` + `pending_challenge` (`in_process`), `/checkout/[id]` e `/minha-conta` exibem card 3DS com link `.actionLink` validado como `https:` (`sanitizeExternalHttpsUrl`), apoiados por CSP `.mercadopago.com.br`/`.mlstatic.com` e ausência de `payment=()` em `pages/_document.js` (`ADR-0069`).
     - *Estoque e retentativa transitória:* falha/recusa (`HTTP 402`/`rejected`) devolve estoque automaticamente. Falha transitória na criação da Order (`status: "failed"` + `status_detail: "processing_error"`) é repetida **uma vez**, só em PIX/boleto (cartão e `HTTP 402` não são repetidos); se a repetição falhar, o pedido é cancelado com devolução de estoque e mensagem `"Não foi possível processar o pagamento"` ([ADR-0054](adr/0054-mercadopago-transient-processing-error-retry.md)).
     - *Feedback, status e erros do gateway:* `getPaymentFeedback` e `TRANSIENT_PAYMENT_STATUSES` (`lib/payment/payment-status-messages.js`, fonte única) adaptam `high_risk`/`cc_rejected_high_risk` ao meio ([ADR-0065](adr/0065-method-aware-mercadopago-rejection-messages.md)), mapeiam `in_review` → `in_process` e detalham códigos da Orders API (`card_insufficient_amount`, `amount_limit_exceeded`, `invalid_installments`, `invalid_card_token`, `duplicate_payment`, `3ds_challenge_expired`, `cc_rejected_blacklist`, `pending_challenge`), além de tratar HTTP `429` (`Retry-After`), `403`, `409` (`order_already_canceled` idempotente) e `423` ([ADR-0066](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md)).
     - *Expiração ativa:* `awaiting_payment` vencidos (`24h` PIX/cartão, `120h` boleto ou `date_of_expiration`) expiram com reconciliação e cancelamento ativo (`POST /v1/orders/{id}/cancel`) **antes** de devolver estoque — órfãos pós-`503` (`mp_payment_id = null` sob gateway ativo) falham fechado preservando estoque e gravando `needs_manual_reconciliation` (`ADR-0045`, `ADR-0052`, [ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)). Agendador (`instrumentation.js` → `order-expiration-scheduler.js`) roda a cada `5 min` sob lock `pg_try_advisory_lock`, fail-closed sem `MP_ACCESS_TOKEN` ([ADR-0062](adr/0062-order-expiration-scheduler-in-server-process.md)).
     - *Webhook e integridade financeira:* `POST /api/webhooks/mercadopago` (`order`, `payment`, `chargebacks`/`topic_chargebacks_wh` via `fetchMercadoPagoChargebackDetails` + fallback `mp_transaction_id`, `120 req/min` + `Retry-After: 60`, HMAC v2 `±900 s` via `buildMercadoPagoWebhookManifest`, binding `data.id` query + `isValidMercadoPagoOrderId` → `400`).
       Define `Cache-Control: no-store, private`, `eventId` base `${canonicalEventType}_${dataId}_${paymentStatus}` (sem `body.action`/`body.type` não assinados; sufixo `_<status_detail>` seletivo para `DETAIL_KEY_STATUSES`), `503` em `!current`, `Retry-After` propagado de lookup e zero downgrade terminal. Confirmação por webhook, reconciliação, expiração ou resposta síncrona valida `external_reference`, moeda `BRL` e `total_amount`/`paid_amount` (±R$ 0,01; juros permitidos no crédito se `total_amount` bater): divergência bloqueia promoção para `paid`, preserva estoque e marca `financial_mismatch`/`needs_manual_reconciliation` (`ADR-0070`).
     - *Reconciliação ativa e guardas MP:* `/api/customer/orders` (`orderId` validado com `parsePositiveInt` → `400`, cooldown `15s`, `&force=1` em `"Verificar pagamento agora"`); `lib/payment/mercadopago.js` impõe `MP_ORDER_ID_PATTERN` (`400`) e `MP_SANDBOX_ORDER_IN_PRODUCTION` (`400` barrando `mp_*` em produção no estorno/cancelamento) — [ADR-0038](adr/0038-mercadopago-webhook-status-confirmado-na-api.md), [ADR-0041](adr/0041-active-payment-reconciliation-and-webhook-fallback.md), [ADR-0064](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md) e `ADR-0039`/`0040`/`0044`/`0045`/`0051`.
     - *Contrato `/api/checkout`:* `GET` (`60 req/min` + `Retry-After: 60`, `productId` via `parsePositiveInt`, só `published = true` e `internal`); `POST` (`getAuthenticatedCustomer`, `15 req/min` + `Retry-After: 60`, Zod `quantity 1..99`, CEP `8` dígitos + UF BR, `installments`, bloqueio `credit_card`↔`debit_card`, CPF/CNPJ mod 11, bloqueio `cardNumber` bruto com MP ativo, mínimo por meio, `MP_ENABLE_DEBIT_CARD`, `X-Idempotency-Key` `300s` + replay `orders.idempotency_key` com fingerprint incluindo endereço + parcelas, [ADR-0053](adr/0053-durable-checkout-idempotency-in-orders.md), [ADR-0069](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md)).
       Replay com `mp_payment_id = null` e `awaiting_payment` retorna `409 CHECKOUT_IN_PROGRESS` (`Retry-After: 2`, sem gravar cache); payload divergente retorna `409`; falha pós-gateway em `attachOrderPaymentInfo` retorna `503 CHECKOUT_PERSISTENCE_ERROR` com log de `mpPaymentId`, sem rollback destrutivo (`cancelFailedCheckoutOrder` — `ADR-0064`).
     - *Diagnóstico e `ticket_url`:* `401` do gateway preserva o diagnóstico em `adminMessage` (server-side) com mensagem genérica ao visitante; `normalizeMercadoPagoTicketUrl` (`lib/payment/payment-status-messages.js`) troca `/staging/payments/` (Sandbox) por `/sandbox/payments/`, mantendo `/payments/` em produção. Mercado Pago **só** participa da Modalidade B.
  7. **Pós-compra:** pedido/pagamento (dois status independentes) visíveis em **Gestão de Vendas** (`docs/ARQUITETURA_SITE_PRIVADO.md` §4.8) e em `/minha-conta` (§5.1).

## 4. Dicas do Dia (global)
- **Posição:** fim da página em todas as abas (componente único e irremovível — §8).
- **Título:** "Dicas do Dia". **Subtítulo:** "Pequenas porções de sabedoria, fé e oração para inspirar e fortalecer a sua jornada diária."
- **Cartão e layout:** `--color-bg-primary`, `--border-radius-xl`, texto entre aspas (`--color-text-secondary`) e autor/fonte (`semibold`, `--color-text-primary`) alinhado ao fundo. Até 3 dicas em grade (~300 px); com 4+, carrossel horizontal (320 px, setas `44×44px`). Paginação de 6 dicas (`"← Anterior | Página X de Y | Próximo →"`) via `GET /api/dicas` (`GET`-only `405`, `published = true`, `60 req/min` no `getOrSetCache`).

## 5. Fluxos do visitante
1. Abre `/` → Reflexões & Estudos (padrão) com cabeçalho, banner e "Dicas do Dia".
2. Troca de aba ativa no cliente sem recarregar nem deslocar cabeçalho, banner e "Dicas do Dia" (URL permanece `/`).
3. Em Reflexões: `"Ler mais →"` → `/blog/[slug]`; `"Ver todas as postagens"` → `/blog`.
4. Em Músicas/Vídeos/Produtos (Modalidade A): busca/ordena/pagina; `"Ouvir no Spotify"`, `"Assistir no YouTube"` e `"Link para <site>"` abrem em nova aba. Na Modalidade B, `"Comprar"` inicia a compra interna (§3.5).
5. `/login` → `/admin`: operadores encontram a mesma identidade visual, adaptada à barra lateral do painel.

### 5.1 Conta do visitante e consulta de compras
**Implementação ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md)):**
- **Acesso e rotas `noindex`:** botão **"Entrar"** (ou **"Minha Conta"**) no cabeçalho leva a `/entrar` (cadastro/login convencional e **Sign in with Google** via OAuth 2.0 / OIDC) e `/minha-conta` (exclusivas do visitante; `/login` é só para `/admin`). As rotas `/entrar`, `/minha-conta` e `/checkout/[id]` possuem política `noindex` e são excluídas do sitemap e `robots.txt` em `next-sitemap.config.js` (§1). Login é obrigatório antes do pagamento em `/checkout/[id]` (§3.5, passo 4).
- **Consulta em `/minha-conta`:** exibe apenas **compras internas** (Modalidade B; Modalidade A não aparece): ID, item, quantidade, unitário, frete/total, meio escolhido + `formatGatewayPaymentDetail` (ex.: `Pré-pago — Elo`), endereço de entrega, **status do pagamento** (`Aguardando pagamento`, `Em análise`, `Autorizado`, `Aprovado`, `Recusado`, `Cancelado`, `Reembolsado`, `Contestado`) e **andamento do pedido** (`Aguardando pagamento`, `Pago`, `Em separação`, `Enviado`, `Entregue`, `Cancelado`).
  - *Vínculo de conta Google (H6):* `sanitizeCustomer` expõe apenas booleanos derivados `google_linked` e `has_password` (nunca `google_id` nem `password_hash`); quando autenticado com Google vinculado, `/minha-conta` exibe o selo `.badgeInfo` `"Conta vinculada ao Google"` e, quando `!customer.has_password`, exibe `.accountMethodHint` orientando o uso de `"Continuar com o Google"` ([ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)).
  - *Rastreio, datas e 3DS:* código de rastreio usa código com `trim` (ou `'Aguardando pagamento'`, `'Aguardando postagem'` em `paid`/`preparing`/`shipped`/`delivered` e em branco em `cancelled`); linha abaixo de `Forma de pagamento` mostra `Data do pedido`, `Data do cancelamento` (`cancelled_at` só em `Cancelado`, [ADR-0059](adr/0059-orders-status-timestamps-paid-at-and-cancelled-at.md)) e `Data do pagamento` (`paid_at` só em `Pago`). Em status transitórios com `status_detail === 'pending_challenge'`, exibe card `.pixBox` de verificação 3DS e link `.actionLink` estritamente `https:` (`sanitizeExternalHttpsUrl`, `ADR-0069`).
- **Isolamento e segurança das APIs de visitante:**
  - *Tabela e cookies:* `customers` isolada de `users`; cookies `HttpOnly`: `customerToken` (`SameSite=Lax; Path=/`, `1h`, `scope: 'customer'`, `HS256`, rejeitado por `verifyToken` admin, `parseCookie` resiliente a `URIError`, `JWT_SECRET` obrigatório fora dev/test), `customerRefreshToken` (`SameSite=Strict; Path=/api/customer/auth`, `48` bytes / `96` chars hex, `30d`, hash SHA-256 em `customer_refresh_tokens` — [ADR-0046](adr/0046-customer-refresh-tokens-activation-and-revocation.md)) e `customerGoogleNonce` (`SameSite=Strict; Path=/api/customer/auth`, `32` bytes / `64` chars hex, `Max-Age=900`, `Secure` em prod — [ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)). Nunca acessam `/admin` nem `/api/admin/*` (`docs/ARQUITETURA_SITE_PRIVADO.md` §5.2 e §9).
  - *Contrato `/api/customer/auth` e Google:* `/api/customer/auth`, `/api/customer/orders` e `/api/checkout` emitem `Cache-Control: no-store, private`. `GET` (`120 req/min` `api:customer:session`) reemite `customerToken` via refresh válido ou emite/reaproveita o hash SHA-256 de `customerGoogleNonce` sob `?googleNonce=1` (`&refreshNonce=1` para rotacionar); `PUT` (`30 req/min` `api:customer:profile`, `404` + limpeza se ausente).
  - *Mutação e anti-replay (`POST /api/customer/auth`):* `POST` aplica `20 req/min` (`api:customer:auth`) em `register`/`login`/`google`/`refresh` (rotação atômica sem tokens no body, `ALLOW_GOOGLE_DEV_BYPASS` bloqueado em prod, Google `RS256` JWKS + `expectedNonce` via `timingSafeEqual` e reserva atômica de uso único `google_nonce_used:<hash>` por `3600s` sem queimar `nonce` em `503`) e `30 req/min` (`api:customer:logout`) em `logout` revogando no banco e limpando cookies. `upsertGoogleCustomer` zera `password_hash`, revoga refresh tokens antigos, retorna `409` em conflito de `google_id` e trata `23505` idempotentemente.
  - *Pedidos e UI:* `GET /api/customer/orders` valida sessão e rate limit (`60 req/min` `api:customer:orders`) em `try/catch`, isolando por `session.customerId` (anti-IDOR) na reconciliação ativa. Em `/minha-conta` e `/checkout/[id]`, `429`/`5xx` de `GET /api/customer/auth` exibem alerta sem redirecionar; `401` em `/api/checkout`, `/api/customer/orders` ou `verifyOrderStatus` tenta um refresh único via `utils/customerSessionRefresh.js`, e `handleLogout` em `/minha-conta` impede duplo clique sem redirecionar se falhar.

## 6. Origem dos dados
- Banner, posts, músicas, vídeos, produtos e dicas são gerenciados no painel administrativo (§2.1).
- **Fluxo de publicação:** cada conteúdo cadastrado nasce ou fica em **Rascunho** (oculto no público) ou muda para **Publicado** (exibido integralmente na aba pública correspondente, sem limite de quantidade).
- **Revalidação client-side vs CDN:** os 6 consumidores públicos client-side (`BlogSection`, `MusicGallery`, `VideoGallery`, `ProductList`, `Testimonials` e `pages/index.js`) enviam `{ cache: 'no-cache' }` para evitar leitura stale do cache privado do navegador após mutações no `/admin`, preservando os headers `Cache-Control` de CDN/`load-tests`.
- Persistência em PostgreSQL (`pg`, §1); vendas internas em `orders`, `customers`, `customer_refresh_tokens` e `payment_webhook_events` (§4.8 do privado).

## 7. Pendências e bugs conhecidos (prioridade)
| # | Item | Prioridade | Status |
|---|---|---|---|
| 1 | Embeds Spotify com "Page not found" e faixa incorreta | Alta | **resolvido em 2026-10-27** — só tracks + fallback `"Prévia indisponível"` ([ADR-0023](adr/0023-spotify-embed-limitado-a-tracks-com-fallback.md)). |
| 2 | 6/6 vídeos indisponíveis / bloqueio de direitos autorais | Alta | **obsoleto em 2026-10-27** — tabela limpa; mitigação via `"Assistir no YouTube"` (§3.4). |
| 3 | Capa quebrada no post "Fé em Tempos Difíceis" | Média | **obsoleto em 2026-10-27** — post removido da tabela `posts`. |
| 4 | Dados de teste em "Dicas do Dia" ("Teste 10") | Média | **obsoleto em 2026-10-27** — registro excluído de `dicas`. |
| 5 | Banner principal sem imagem / cache preso | Média | **resolvido em 2026-10-27** — `home_image_url` única/upload e `/api/placeholder-image` sem `immutable`. |
| 6 | Cartões de post com rodapé desalinhado | Baixa | **resolvido em 2026-10-21** — `.content` em `flex-direction: column` (§3.1). |
| 7 | Aba "Em Desenvolvimento" sem definição | Planejamento | aberto |
| 8 | Produtos sem cadastro e falha busca/paginação admin | Planejamento | **obsoleto/resolvido em 2026-10-31** — massa validada; `search` e 10/pág. em `/api/products`. |
| 9 | Fallback quando embed falhar | Sugestão | **resolvido em 2026-10-27** — Vídeos (§3.4, ADR-0015) e Spotify (§3.3, ADR-0023). |
| 10 | Reorder de posts enviava `position = 0` → 400 | Alta | **resolvido em 2026-10-21** — `utils/reorder.js` 1-based (§3.1). |
| 11 | Reorder de produtos sem suporte em `PUT /api/products` | Alta | **resolvido em 2026-10-21** — `reorder` + cache + auditoria + `"Posicionados"` (§3.5). |
| 12 | `/blog` ignorava curadoria e divergência no CTA | Média | **resolvido em 2026-10-27** — `getRecentPosts`, CTA `"Ler mais →"`, 9/pág. (§3.1). |
| 13 | Chips de categoria ausentes nos cards de post | Baixa | **resolvido em 2026-10-27** — API retorna `categories` ([ADR-0024](adr/0024-crud-categorias-posts-chips-display-only.md)). |
| 14 | Fontes divergentes de nome do site (`site_title` × `siteConfig`) | Planejamento | **resolvido em 2026-10-30 ([ADR-0032](adr/0032-site-name-unification-and-seo-cleanup.md))** — `/blog` e `/blog/[slug]` leem `site_title`; `_document.js` estático. |
| 15 | Código morto em `components/SEO/` e `lib/seo/config.js` | Baixa | **resolvido em 2026-10-30 ([ADR-0032](adr/0032-site-name-unification-and-seo-cleanup.md))** — `components/SEO/` removido e 8 helpers podados. |
| 16 | Ausência de `pages/404.js` e `SyntaxError` Redis | Alta | **resolvido em 2026-11-02** — `pages/404.js`, `automaticDeserialization: false` e parse seguro em `cache.js`. |
| 17 | Emojis como ícones em `ContentTabs` e `MusicCard` | Planejamento | **resolvido em 2026-11-07 ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md))** — `AppIcon` (`components/UI/icons.js`, SVG `24×24`). |
| 18 | Raios e elevações divergentes no CSS público | Planejamento | **resolvido em 2026-11-07 ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md))** — `8px`/`12px` e hover `translateY(-3px)`. |
| 19 | Buscas assimétricas e `#1DB954` em `MusicGallery` | Planejamento | **resolvido em 2026-11-07 ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md))** — lupa, limpar, foco duplo, `"Ordenar por:"` e `--color-primary-500`. |
| 20 | Venda interna (Modalidade B): checkout Mercado Pago + Webhook | Planejamento | **implementado em 2026-11-08 ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md))** — `/checkout/[id]`, `/api/checkout`, `/api/webhooks/mercadopago`, `SELECT ... FOR UPDATE`. |
| 21 | Conta do visitante (`/entrar`, `/minha-conta`, Google Sign-In) | Planejamento | **implementado em 2026-11-08 ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md)), [ADR-0042](adr/0042-google-id-token-local-jwks-verification.md) e [ADR-0046](adr/0046-customer-refresh-tokens-activation-and-revocation.md)** — cookies isolados + `RS256` JWKS + CSP/COOP ([melhoria_google.md](melhoria_google.md), [CHANGELOG.md](../CHANGELOG.md)). |
| 22 | Diferenciação Modalidade A × B e `link` obrigatório | Planejamento | **implementado em 2026-11-08 ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md))** — `ProductCard`, filtro em `ProductList` e `link` obrigatório em `AdminProducts`. |
| 23 | Pedido PIX travado sem webhook em `localhost` | Alta | **resolvido em 2026-11-14 ([ADR-0041](adr/0041-active-payment-reconciliation-and-webhook-fallback.md))** — `reconcile-orders.js`, `"Verificar pagamento agora"` e fallback `external_reference`. |
| 24 | Boleto `503` por URL `/staging/payments/` no Sandbox | Alta | **resolvido em 2026-11-14** — `normalizeMercadoPagoTicketUrl` (`/staging/` → `/sandbox/`). |
| 25 | Homologação Sandbox (crédito/débito/boleto/PIX/webhook HTTPS) | Alta | **concluído em 2026-11-17 e consolidado em 2026-11-26** — `cloudflared` (HMAC v2 + `payment_webhook_events`), `formatGatewayPaymentDetail`, `/refund`, `MP_ENABLE_DEBIT_CARD`, `orders:expire`, `mp:preflight` ([ADR-0044](adr/0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md), [ADR-0045](adr/0045-mercadopago-refund-expiration-debit-flag-and-go-live.md), [melhoria_mercadopago.md](melhoria_mercadopago.md)). |
| 26 | Endurecimento APIs públicas/visitantes (`GET`/`HEAD`, rate limits) | Média | **resolvido em 2026-11-22** — `checkRateLimit` em `settings`/`checkout`/`customer/orders`/`PUT customer/auth`; `search ≤ 200`; `GET`/`HEAD` `placeholder-image`. |
| 27 | Endurecimento complementar ([ADR-0047](adr/0047-api-hardening-auth-refresh-uploads-rate-limit-and-cors.md), `PA-01`–`PA-03`) | Média | **resolvido em 2026-11-28/29 (`077d71d7`, [melhoria_API.md](melhoria_API.md), [CHANGELOG.md](../CHANGELOG.md))** — `/api/uploads/*`, CORS por `ALLOWED_ORIGINS`, `Allow` `405`, `paginate()`, `sharp` fail-closed, remoção bypass `editor`, `404` `cleanup-test-data` e `/api/placeholder-image` (`void` / `api-handler-return.test.js`). |
| 28 | Filtro Categoria intermitente e paginação sob `staleTime` | Alta | **resolvido em 2026-11-29 (`e5c8bc6a`, [CHANGELOG.md](../CHANGELOG.md))** — `useApiFetch.js` por chave completa, `ProductList.js` sem debounce em selects + `filterKey` + `URLSearchParams`, `LOWER(BTRIM(category))` e `cacheKey` encodada. |

## 8. Regras de proteção do site público
- A ordem das abas, o nome do site e os textos fixos (título, subtítulos e rótulos) só mudam com pedido explícito do dono.
- A navegação principal do site público permanece **horizontal em abas** abaixo do banner (a barra lateral vertical recolhível é exclusiva do painel administrativo).
- O bloco "Dicas do Dia" continua no fim de todas as abas.
- A aba "Em Desenvolvimento" não é habilitada nem implementada sem pedido explícito do dono.
- Músicas levam ao Spotify e vídeos ao YouTube — não hospedar mídia própria.
- Produtos Religiosos mantém as duas modalidades separadas (§3.5): a Modalidade A leva a Amazon/Mercado Livre/Shopee e não gera pedido nem cobrança no Caminhar; só a Modalidade B (venda interna) usa o Mercado Pago e aparece na Gestão de Vendas e na conta do visitante.
- Pedido só passa a pago com status confirmado na API do Mercado Pago (webhook ou reconciliação ativa — ADR-0038 e ADR-0041). Em produção, nunca assumir `approved` por fallback, erro de rede ou status vindo só do corpo do webhook; fora de produção vale o modo sandbox descrito no ADR-0038.
- Manter a identidade visual compartilhada com o painel administrativo (§1.1 e `design-system/MASTER.md`), utilizando exclusivamente os tokens de `pages/styles/variables.css`.
- **Segurança das APIs públicas e de visitantes:** rotas públicas de catálogo expõem apenas registros com `published = true`, aceitam somente leitura (`GET`), validam paginação e busca (`search ≤ 200` chars) e aplicam rate limiting com IP resolvido via `getClientIP(req)` (`TRUST_PROXY`); arquivos servidos em `/uploads/:path*` e `/api/uploads/:path*` mantêm `CSP: default-src 'none'; sandbox` e `X-Content-Type-Options: nosniff`; cookies de visitante (`customerToken` `1h` com `scope: 'customer'` e `customerRefreshToken` `30d` confinado a `Path=/api/customer/auth`) são isolados do painel `/admin` e consultas em `/api/customer/orders` são sempre restritas ao `customerId` autenticado.

> As regras de processo do agente estão em `AGENTS.md` §0.2.
