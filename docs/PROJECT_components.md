# Análise de Componentes — `/components`

> **Data:** 23/09/2026  
> **Última atualização completa:** 23/09/2026  
> **Último acréscimo pontual:** 02/01/2027 (fechamento das dívidas técnicas `§24 #6`: `Alert.js` com contraste AA `solid` travado, `titleAs = 'div'`, restauração de foco `previousFocusRef` e `AppIcon` `close`; varredura `PR-05` nos irmãos `Toast`/`Modal`/`ImageLightbox`/`Input`/`Select` + eliminação de `rgba()` literal nos `*.module.css` de `UI/`; política `...props` + `onKeyDown` + `aria-describedby` em `TextArea.js` com seam real em `TextAreaField.js`; `Grid.js` `A-1`/`A-4`/`A-5` + `var(--space-*)` em `Grid.module.css`/`Stack.module.css` — [`PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md`](PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md)). Anterior: 31/12/2026 (pendências nomeadas §7 do plano de cobertura de `Alert.js`: `alertdialog` **não modal** com nome acessível via `useId` (`aria-labelledby`/`aria-label="Alerta crítico"`/`aria-describedby`, sem `aria-modal` e sem trap), anel `.alert:focus` tokenizado, `type="button"` nos fechares de `Alert`/`Toast`/`Modal` (PR-05), hovers tokenizados com `--alpha-ghost` (correção da declaração inválida de `Alert.module.css:169`) e exemplo crítico controlado no showcase; consumidores externos **NÃO DETERMINADO** — [`PLANO_ACAO_PENDENCIAS_ALERT.md`](PLANO_ACAO_PENDENCIAS_ALERT.md)). Anterior: 31/12/2026 (cobertura de branches de `Alert.js` (`64% → 100%`) via `+9` casos em `Alert.test.js` — modo controlado `isOpen`, crítico `alertdialog`+foco, `onBeforeClose` e contrato CSS do fechar, entrega test-only — [`PLANO_ACAO_COBERTURA_ALERT.md`](PLANO_ACAO_COBERTURA_ALERT.md)). Anterior: 31/12/2026 (guarda de faixa em `Grid.Item` de `Grid.js` via helper privado `rangeClass` espelhando a guarda de `cols*` — inteiro 1–12/1–6, string numérica normalizada via `Number()`, qualquer outro tipo sem classe — e casos dedicados dos literais `" 4 "`/`"3.0"`/`""`; decisões do dono: API mantida, `justify` sem `stretch`, externos **NÃO DETERMINADO** documentado; `Grid.js` 223→248 linhas, `Grid.test.js` 33→38 casos — [`PLANO_ACAO_GRID_GUARDA_ITEM.md`](PLANO_ACAO_GRID_GUARDA_ITEM.md)). Anterior: 31/12/2026 (pendências remanescentes do §7 de `Grid.js`: guarda de `cols*` inteiro 1–12 sem `responsive` com string numérica normalizada via `Number()`, `getColsValue` só inteiro positivo (`Infinity`/frações ignorados pela cascata), divisão `justify-items` × `justify-content` documentada sem mudar regras (`between/around/evenly` no-op com trilhas `1fr`), API mantida sem consumidor de produção fora do showcase e consumidores externos **NÃO DETERMINADO**; `Grid.js` 207→223 linhas, `Grid.test.js` 26→33 casos — [`PLANO_ACAO_GRID_REMANESCENTES.md`](PLANO_ACAO_GRID_REMANESCENTES.md)). Anterior: 31/12/2026 (pendências §7.1/§7.5/§7.6 de `Grid.js`: `getColsValue` alinhado ao JSDoc com fallback endurecido nos 3 retornos, `null` como ausente sem lançar, merge de `style` do consumidor vencendo por propriedade em Grid/Auto/Responsive e faixas de `Grid.Item` documentadas (1–6 linhas); `Grid.js` 192→207 linhas, `Grid.test.js` 12→26 casos — [`PLANO_ACAO_GRID_PENDENCIAS.md`](PLANO_ACAO_GRID_PENDENCIAS.md)). Anterior: 30/12/2026 (cobertura de branches de `Grid.js` (`60% → 100%`) via `+7` casos em `Grid.test.js`, entrega test-only — [`PLANO_ACAO_COBERTURA_GRID.md`](PLANO_ACAO_COBERTURA_GRID.md)). Anterior: 30/12/2026 (pendências nomeadas do §9 do plano latentes: composição `clearable + rightAddon` do `Input` com geometria combinada por tokens, typeahead no `Select` custom não-buscável (buffer 500ms, prefixo pt-BR normalizado) e política de `...props` do `Input` por blocklist + `aria-describedby` mesclado — [`PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md`](PLANO_ACAO_PENDENCIAS_NOMEADAS_UI.md)). Anterior: 30/12/2026 (pendências latentes do §9: teclado/setas + `aria-activedescendant`/`aria-autocomplete` do combobox custom do `Select` com `activeIndex` por assinatura e `.optionActive`, política de `...props` por blocklist/composição nos dois modos, `aria-disabled` + `.disabled .select` no custom e piso `:has(.removePreviewButton)` 40×40 do hit-area — [`PLANO_ACAO_PENDENCIAS_LATENTES_UI.md`](PLANO_ACAO_PENDENCIAS_LATENTES_UI.md)). Anterior: 29/12/2026 (pendências remanescentes do §7: hit-area `::before` 44×44 nos `.clearSearchButton`/`.searchClearButton`/`.removePreviewButton` do Admin com `right: var(--spacing-2)` nos limpar, rótulo por modo do `Select` custom (`span` + `aria-labelledby`/`describedby`/`controls`, `<label htmlFor>` só no nativo) e precedência incondicional `rightAddon` > `clearable` no `Input` — [`PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`](PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md)). Anterior: 29/12/2026 (pendências restantes do §9: hit-area `::before` 44×44 + teclado nos botões limpar de `Input`/`Select` e galerias públicas, guards `Object.hasOwn` nos mapas de `IntegrityCheck`/`UrlField`/`AdminSales`/`AdminDashboard` — [`PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`](PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md)). Anterior: 28/12/2026 (produção §9 de `PLANO_ACAO_CORRECAO_ICONS.md`: par `aria-hidden`/`focusable` nos `14` SVGs decorativos de `Input`/`Select`/`TextArea`/`Modal`/`ImageLightbox`/`Sidebar`/`ProductCard`, guards `Object.hasOwn` nos mapas (`exitMap`/`positionMap`/larguras do `Sidebar`) + helper `utils/cssClass.js` nas indexações `styles[x]`, alvo `44px` do fechar do `Toast` — [`PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md`](PLANO_ACAO_CORRECAO_PENDENCIAS_UI.md)). Anteriores: 28/12/2026 (produção §7.1/§7.2 de `icons.js`/`Alert`/`Toast`: guards `Object.hasOwn` contra nomes herdados de `Object.prototype` + `aria-hidden`/`focusable` nos `4` `defaultIcons` e nos SVGs de fechar — [`PLANO_ACAO_CORRECAO_ICONS.md`](PLANO_ACAO_CORRECAO_ICONS.md)); 28/12/2026 (correção factual §6.12 `icons.js`: inventário real `AppIcon` + `defaultIcons`, `36` nomes em `ICON_PATHS` + `4` status, fallback `ICON_PATHS.info`, `292` linhas; sem mudança de código); 24/12/2026 (Guarda de hexes CSS-in-JS — [`melhoria_design.md`](melhoria_design.md) §6.11); 23/12/2026 (Reconciliação final Ciclo 4 + `PR-05` — [`melhoria_design.md`](melhoria_design.md) §6.10); 22/12/2026 (`PR-05` `melhoria_mercadopago.md` §4.11 item 8); 20/12/2026 ([`ADR-0066`](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md)); 12/12/2026; 05/12/2026; 28/11/2026.
> **Objetivo:** Documentar todos os arquivos da pasta `components/`, descrevendo localização, propósito, funcionalidades e responsabilidades de cada módulo, com base na análise atual do código.

---

## Visão Geral

A pasta `components/` é o coração da interface do projeto, organizada por **módulo/domínio**:

| Pasta | Responsabilidade |
|-------|------------------|
| `Admin/` | Painel administrativo (CRUD, dashboard, auditoria, ferramentas, gerenciadores) |
| `Features/` | Funcionalidades públicas do site (Blog, Músicas, Vídeos, Produtos, Dicas, Abas) |
| `Layout/` | Design System de layout (Container, Grid, Stack, Sidebar) |
| `Performance/` | Otimizações de performance (imagens, iframes, preload, CSS crítico) |
| `[removido em ADR-0032]` | Removido (sem importadores) |
| `UI/` | Design System base (Button, Input, Modal, Toast, etc.) |

Todos os componentes usam **CSS Modules** para escopo de estilos e **variáveis CSS** (`var(--color-*)`, `var(--spacing-*)`) para tema consistente. Há uso extensivo de `PropTypes` e documentação JSDoc.

---

## 1. Admin (Painel Administrativo)

**Localização raiz:** `components/Admin/`

Sistema administrativo completo construído sobre um **CRUD genérico reutilizável** (`AdminCrudBase` + `CrudForm` + `CrudTable` + hook `useAdminCrud`), com autenticação via HOC `withAdminAuth`, dashboard, gerenciamento de conteúdo, usuários/cargos, auditoria, ferramentas de sistema e gerenciadores de backup/cache.

### 1.1 Núcleo do CRUD

**AdminCrudBase.js** (`AdminCrudBase.js`) — Componente base genérico e reutilizável para todas as operações CRUD. Elimina duplicação entre gerenciadores de conteúdo. Funcionalidades: tabela configurável, formulário dinâmico, Drag & Drop com reversão automática em caso de falha, busca server-side, exportação CSV, toggle de status com rollback otimista, paginação, modo somente leitura, skeletons, validação Zod, modal de confirmação assíncrono para exclusão com confirmação em um único clique (via `Modal` da UI). Delega o formulário para `CrudForm` e a tabela para `CrudTable`. 435 linhas.

**Tratamento de erro e `requestId` (desde 16/10/2026):** o `useEffect` de notificação aceita `error` como **string** (o formato real que vem do `useApiFetch` via `useAdminCrud`) ou como objeto (erros estruturados do formulário) — nos dois formatos exibe toast. No erro de **listagem**, quando há `requestId` (`X-Request-Id` repassado pelo hook), o toast de erro leva o sufixo ` (ref: <id>)` para o usuário repassar ao suporte; sem `requestId`, o texto é o de sempre. O toast de **validação de campo** ("Verifique os campos em vermelho no formulário.") fica deliberadamente sem o sufixo.

**CrudForm.js** (`CrudForm.js`) — Subcomponente de formulário dinâmico extraído do `AdminCrudBase`. Renderiza campos configuráveis com suporte a `renderCustomFormField`, validação Zod e callback de submit. 101 linhas.

**CrudTable.js** (`CrudTable.js`) — Subcomponente de tabela com paginação, skeleton loading, drag & drop, toggle de status, células customizáveis e estado vazio. 308 linhas.

### 1.2 Gerenciadores de Conteúdo

Todos delegam ao `AdminCrudBase`, configurando campos, colunas e validação.

**AdminPosts.js** (`AdminPosts.js`) — Gestão de posts e categorias com subabas `"Posts | Categorias"` em WAI-ARIA completo (`role="tablist"`, `aria-label="Seções de Posts e Artigos"`, `roving tabindex` via `utils/keyboardNavigation.js`, `role="tabpanel"`). Geração automática de slug a partir do título (com feedback via toast), validação Zod, `CategorySelectField` com `<span id={labelId}>`, `role="group"`, `aria-labelledby` e `role="alert"`, imagem de capa obrigatória para publicação, reordenação e exportação CSV. 407 linhas.

**AdminMusicas.js** (`AdminMusicas.js`) — Gestão de músicas com integração Spotify. Botão "Puxar Dados" via `ExternalDataButton`, preview embed na tabela, validação Zod. 192 linhas.

**AdminVideos.js** (`AdminVideos.js`) — Gestão de vídeos com integração YouTube. Botão "Puxar Dados", preview com `LazyIframe`, paginação (10 itens/página), capa personalizada opcional (miniatura na coluna título usa `alt=""` por ser adjacente ao título). 215 linhas.

**AdminProducts.js** (`AdminProducts.js`) — Gestão de Produtos (Modalidade A — links externos de marketplace, 218 linhas). Filtra estritamente `modality=external`, exige `link` obrigatório no schema Zod, possui botão `"Puxar Dados"` (Mercado Livre/Amazon/Shopee), miniatura decorativa na coluna de tabela com `alt=""` e campo `image_url` com múltiplas URLs (uma por linha para carrossel).

**AdminSales.js** (`AdminSales.js`) — Aba #6 **Gestão de Vendas** (Modalidade B — venda interna com Checkout Transparente do Mercado Pago, `ADR-0037` / `ADR-0044` / `ADR-0045` / `ADR-0051` / `ADR-0059` / `ADR-0066` / `ADR-0069` / `ADR-0070`, `1.109` linhas). Organizada em 2 subabas horizontais (`Pedidos` e `Produtos Internos` via `AdminCrudBase`, com painéis `role="tabpanel"` ligados por `aria-controls`/`aria-labelledby`, `roving tabindex` e navegação por setas/`Home`/`End` via `utils/keyboardNavigation.js`), traz busca server-side (`#sales-orders-search`, `name="search"`) com lupa (`AppIcon name="search"`) e botão `"Limpar busca"` (`AppIcon name="close"`), 3 filtros com `id`/`name` próprios, miniatura decorativa em `Produtos Internos` com `alt=""`, `ShippingTypeSelect` ligado ao hint por `aria-describedby`, `getPaymentMethodLabel` mapeando `ticket`/`boleto`/`bolbradesco` → `"Boleto bancário"`, carregamento com `role="status"`, tabela semântica com `aria-label="Pedidos Internos"` e `scope="col"` nos `10` cabeçalhos, pré-carregamento da contagem de `Pedidos`, botões `"Sincronizar MP"`, `"Expirar vencidos"` e `"Exportar CSV"` (`formatOrderDateTime`), guarda `401` (`ADR-0043`) e modal `"Gerenciar Pedido"` com `aria-describedby` nos hints de `#modal-order-status`/`#modal-refund-payment`, `#modal-tracking-code` (`autoComplete="off"`, `.modalInput`), `complement`, datas em `<time>`, `formatGatewayPaymentDetail` e alertas de estorno manual, atenção logística, divergência financeira (`financial_mismatch` listando motivos em pt-BR e `external_reference: #<id>`) e conciliação manual de órfãos pós-`503` (`needs_manual_reconciliation` com `external_reference`). Mapa `FINANCIAL_MISMATCH_REASON_LABELS` com guard `Object.hasOwn` (fallback literal do motivo, desde 29/12/2026).

**AdminDicas.js** (`AdminDicas.js`) — Gestão de Dicas no painel administrativo (alimenta o bloco público "Dicas do Dia"). Delega ao `AdminCrudBase`. Documentação JSDoc detalhada. 123 linhas.

### 1.3 Usuários e Cargos

**AdminUsers.js** (`AdminUsers.js`) — Container de abas para "Gestão de Usuários" e "Gestão de Cargos". Lazy loading das abas inativas com fallback `<h2>Carregando...</h2>` sem duplicar `role="status"` do `<Spinner />`, navegação por teclado (`ArrowLeft`, `ArrowRight`, `Home`, `End` via `utils/keyboardNavigation.js`) e `tabRefs` com `roving tabindex`. 120 linhas.

**AdminUsersTab.js** (`AdminUsersTab.js`) — CRUD de usuários. Senha com validação (mín. 12 caracteres conforme ADR-0031, obrigatória para novos), campo `RoleSelectField` com select de cargos dinâmico e cache em `sessionStorage` (5 min), formatação de último login relativa (date-fns). 197 linhas.

**AdminRolesTab.js** (`AdminRolesTab.js`) — CRUD de cargos. Checkboxes de permissões agrupadas com `<span id={labelId}>`, `role="group"`, `aria-labelledby`, `aria-describedby` e erro com `role="alert"`, normalização de nomes antigos (ex: 'Dicas' → 'Gestão de Dicas'), validação Zod. 103 linhas.

### 1.4 Dashboard e Auditoria

**AdminDashboard.js** (`AdminDashboard.js`) — Painel de visão geral com 8 cartões interativos e 8 barras horizontais na Distribuição de Conteúdo com contraste WCAG AA (`Dicas` em `--color-secondary-800`, empilhamento de `.statColumns` em `≤ 480px`), cache em `sessionStorage` (30s), filtro por permissões do usuário e tratamento de resposta não-JSON. Mapa `PERMISSION_ITEM_MAP` com guard `Object.hasOwn` (desde 29/12/2026). 320 linhas.

**AdminAudit.js** (`AdminAudit.js`) — Histórico global de auditoria. Busca local, filtro por data (datetime-local), paginação server-side (50 itens/página), exportação CSV, tratamento de sessão expirada (401). 179 linhas.

### 1.5 Autenticação

**withAdminAuth.js** (`withAdminAuth.js`) — HOC de autenticação. Exibe formulário de login ou o componente protegido. Usa o hook `useAdminAuth`. 82 linhas.

### 1.6 Campos de Formulário (fields/)

Adaptadores que delegam para os componentes base da UI, mantendo a API específica do Admin.

| Componente | Arquivo | Propósito |
|------------|---------|-----------|
| TextField | `fields/TextField.js` | Adaptador para `Input` da UI |
| TextAreaField | `fields/TextAreaField.js` | Adaptador para `TextArea` da UI |
| UrlField | `fields/UrlField.js` | URL (`189` linhas; `platformPlaceholders` com guard `Object.hasOwn` desde 29/12/2026) com `aria-invalid`/`aria-describedby`/`role="alert"`, `aria-hidden="true"` no `*` e pré-visualização em pt-BR (YouTube/Spotify, `.previewLabel`) |
| ToggleField | `fields/ToggleField.js` | Toggle "Publicado"/"Rascunho" com `id={name}` e `aria-describedby` para `description` (`73` linhas) |
| ImageUploadField | `fields/ImageUploadField.js` | Upload de imagem (`212` linhas) com preview (`alt` pt-BR), `aria-hidden="true"` no `*`, `aria-invalid`, `aria-describedby` e `role="alert"` |
| ExternalDataButton | `fields/ExternalDataButton.js` | Botão "Puxar Dados" genérico (Spotify/YouTube/ML) |

### 1.7 Ferramentas (Tools/)

**IntegrityCheck.js** (`Tools/IntegrityCheck.js`) — Verificação de integridade do sistema (banco, cache, storage, backup, sistema) com hierarquia `<h2>`/`<h3>` e skeleton inicial anunciado por `role="status"` + `aria-busy="true"`. Auto-refresh 30s, cards por status (ok, error, warning, degraded). Mapas `CHECK_STATUS_CONFIG`/`OVERALL_STATUS_CONFIG` (+ rótulo) com guard `Object.hasOwn` desde 29/12/2026. 264 linhas.

**RateLimitViewer.js** (`Tools/RateLimitViewer.js`) — Visualização de rate limiting com título `<h2>Rate Limiting</h2>` em todos os estados e skeleton inicial com `role="status"` + `aria-busy="true"`. Três abas (`Bloqueados`, `Whitelist`, `Auditoria`) com `id`, `aria-controls`, `role="tabpanel"`, `roving tabindex` e navegação por setas/`Home`/`End` via `utils/keyboardNavigation.js`, exibição de `actionError` (`#rate-limit-blocked-error`, `role="alert"`) em `Bloqueados`, input `#rate-limit-whitelist-ip` com `name`/`aria-invalid`/`aria-describedby`/`role="alert"` (sem `aria-label` conflitante), paginação da aba `Auditoria` com `aria-live="polite" aria-atomic="true"`, auto-refresh 15s, desbloqueio de IPs e adição à whitelist, tratamento de sessão expirada (401) em todas as rotas de dados. 527 linhas.

### 1.8 Gerenciadores (Managers/)

**BackupManager.js** (`Managers/BackupManager.js`) — Gerenciamento de backups com hierarquia `<h2>`/`<h3>` e `role="status"` no estado inicial. Exibe último backup, criação manual com modal de confirmação. 146 linhas.

**CacheManager.js** (`Managers/CacheManager.js`) — Gerenciamento de cache Redis. Limpeza com confirmação, métricas de status (conexão, erros, fallbacks), sem estilos inline estáticos (usa classes de `misc.module.css`). 147 linhas.

### 1.9 Barrel e Estilos

**index.js** (`index.js`) — Barrel export. Exporta `AdminCrudBase`, `AdminMusicasNew`, `AdminVideosNew`, `AdminPostsNew` e os campos de formulário. **Não exporta** AdminDashboard, AdminDicas, AdminAudit, Tools, Managers, AdminUsers, AdminRolesTab, AdminUsersTab, withAdminAuth.

### 1.10 Módulos CSS Admin

| Arquivo | Propósito |
|---------|-----------|
| `login.module.css` | Estilos do formulário de login e painel admin (`withAdminAuth.js`). |
| `dashboard.module.css` | Cards de estatística (`.statCardWide`, `.statColumns` com empilhamento em `≤ 480px`), gráfico de barras AA, grid responsivo (`AdminDashboard.js`). |
| `crud.module.css` | Tabela, formulário, botões de ação, paginação, status badges, skeleton loading (`.skeletonW*`/`.skeletonMaxW300`/`.skeletonDrag`/`.skeletonFull`/`.skeleton80`/`.skeletonAction` usados por `CrudTable` e `AdminAudit`), form Actions (`AdminCrudBase.js`, `AdminMusicas.js`); `.searchClearButton` com hit-area `::before` 44×44 (`--spacing-11`) e `right: var(--spacing-2)` desde 29/12/2026 (620 linhas). |
| `adminPosts.module.css` | Estilos de categorias/formulário em `AdminPosts` (116 linhas, incluindo `.categoryHint` em `--color-text-secondary`). |
| `AdminSales.module.css` | Estilos da aba Gestão de Vendas (`AdminSales.js`, 1.109 linhas; este CSS com 348 linhas): subabas horizontais (`.subTabButton` `--border-radius-lg`), busca com lupa e botão limpar (`.searchWrapper`, `.clearSearchButton` com hit-area `::before` 44×44 e `right: var(--spacing-2)` desde 29/12/2026), filtros e `.modalInput` com foco duplo e `border-color: var(--color-primary-500)`, cabeçalho e ações (`Sincronizar MP`, `Expirar vencidos`, `Exportar CSV`), selos semânticos, alerta `.modalWarningBox` (`needs_manual_refund`, `logistics_attention_required` e `needs_manual_reconciliation`, `--border-radius-lg`) e bloco `.refundOptionBox`. |
| `tabs.module.css` | Abas, painel de abas, indicador ativo, ícones (`AdminUsers.js`). |
| `permissions.module.css` | Checkboxes de permissões, grid de permissões, badges (`AdminRolesTab.js`). |
| `form.module.css` | Grupos de formulário, inputs, `.previewLabel` e prévia de vídeo/URL (`ToggleField.js`, `UrlField.js`, `ImageUploadField.js`); `.removePreviewButton` com hit-area `::before` 44×44 mantendo `top/right: var(--spacing-1)` desde 29/12/2026 e piso `.uploadPreviewItem:has(.removePreviewButton)` com `min-width`/`min-height: var(--spacing-10)` (40×40, só no modo `multiple`) contra a sobreposição do hit-area em imagem quebrada/minúscula desde 30/12/2026 (372 linhas). |
| `misc.module.css` | Botões compartilhados, sub navegação, `.placeholderCard h2`, mensagens de erro/sucesso, estados vazios, `.preview h2`/`.previewContent h3`, textarea, embed Spotify e estados de `CacheManager`. |

---

## 2. Features (Funcionalidades Públicas)

**Localização raiz:** `components/Features/`

Componentes de funcionalidades públicas do site, agrupados por domínio.

### 2.1 Blog

**BlogSection.js** (`Blog/BlogSection.js`) — Seção pública de listagem de posts. Consome `/api/posts?response=v1`, parâmetro `limit`, adaptação de formato de resposta (com fallbacks), link `"Ver todas as postagens"` padronizado em `Blog.module.css` (sem `style={{` estático, `min-height: 44px`, `--border-radius-lg` e foco duplo), cache 1 min. 72 linhas.

**PostCard.js** (`Blog/PostCard.js`) — Card de post usando `BaseCard`, sem estilos inline estáticos. Imagem, categorias, data, link com `aria-label`. 50 linhas.

**Blog.module.css** (`Blog/styles/`) — Grid responsivo, categorias, título, excerpt, footer, link `"Ver todas as postagens"`.

### 2.2 ContentTabs

**index.js** (`ContentTabs/index.js`) — Sistema de abas organizando Blog, Músicas, Vídeos, Produtos. Imports estáticos (substituiu `React.lazy` para evitar erro de chunk CSS no Turbopack), WAI-ARIA completo com `aria-label="Seções principais"`, `roving tabindex` e navegação por teclado (`ArrowLeft`, `ArrowRight`, `Home`, `End` via `utils/keyboardNavigation.js`) pulando a aba placeholder "Em Desenvolvimento" desabilitada, `PlaceholderContent` com `<h2 className={styles.placeholderTitle}>` e `<Suspense>` com fallback `role="status"`. 117 linhas.

**ContentTabs.module.css** (`ContentTabs/styles/`) — Estilos de abas, container com `min-height: 600px` para evitar layout shift, responsivo.

### 2.3 Music

**MusicGallery.js** (`Music/MusicGallery.js`) — Galeria de músicas. Busca com debounce (300ms), ordenação, paginação (6 itens/página) com rolagem suave ao topo na troca explícita de página, adaptação de formato de resposta. 204 linhas.

**MusicCard.js** (`Music/MusicCard.js`) — Card com player Spotify via `LazyIframe`, sem estilos inline estáticos. Botão "Ouvir no Spotify". 62 linhas.

**MusicCard.module.css / MusicGallery.module.css** (`Music/styles/`) — Grid 3 colunas, search, sort, pagination, responsivo.

### 2.4 Video

**VideoGallery.js** (`Video/VideoGallery.js`) — Galeria de vídeos. Busca com debounce, ordenação (4 opções), paginação com rolagem suave ao topo na troca explícita de página, botão "Tentar novamente" (refetch). 183 linhas.

**VideoCard.js** (`Video/VideoCard.js`) — Card com player YouTube via `LazyIframe` e estilos migrados para `VideoCard.module.css` (sem `style={{` estático). Thumbnail personalizada ou padrão, descrição truncada (3 linhas). 78 linhas.

**VideoCard.module.css / VideoGallery.module.css** (`Video/styles/`) — Cartão de vídeo (`VideoCard.module.css`, 58 linhas), grid, search, sort, pagination, responsivo.

### 2.5 Products

**ProductList.js** (`Products/ProductList.js`) — Vitrine de produtos. Busca e filtro de preço com debounce único (500ms), paginação numerada (até 5 páginas visíveis), scroll suave, loading overlay para troca de página. Hover/foco de filtros e paginação via CSS Module. 309 linhas.

**ProductCard.js** (`Products/ProductCard.js`) — Card com carrossel de imagens (`type="button"` nos botões de navegação e `<svg aria-hidden="true" focusable="false">`; ícones de compra/link externo também com o par completo desde 28/12/2026), lightbox, link de compra. Otimizado com `React.memo`, Schema.org Product. 194 linhas.

**ProductCard.module.css** (`Products/styles/`) — Card media, navegação, lightbox, links de loja, botão esgotado e textos auxiliares em `--color-text-secondary`.

**ProductList.module.css** (`Products/styles/`) — Hover/foco dos botões de filtro e paginação (`.filterButton`, `.pageButton`, `.pageButtonActive`).

### 2.6 Testimonials (Dicas do Dia)

**index.js** (`Testimonials/index.js`) — Seção "Dicas do Dia" (`<h2>` → `<h3>` por card), sem estilos inline estáticos. Carrossel ou grid, navegação com setas (`type="button"`), paginação, scroll detection com debounce; exibe apenas os dados retornados pela API `/api/dicas` e oculta a seção quando não há dicas cadastradas. 145 linhas.

**Testimonials.module.css** (`Testimonials/`) — Estilos da seção, cards, navegação, hover effects, responsivo.

### 2.7 Módulos CSS Features

| Componente | Arquivo | Propósito |
|------------|---------|-----------|
| Blog | `Blog/styles/Blog.module.css` | Grid responsivo, categorias, título, excerpt, footer, CTA "Ver todas as postagens". |
| ContentTabs | `ContentTabs/styles/ContentTabs.module.css` | Estilos de abas, container com `min-height: 600px` para evitar layout shift, responsivo. |
| MusicCard | `Music/styles/MusicCard.module.css` | Estilos do card de música. |
| MusicGallery | `Music/styles/MusicGallery.module.css` | Grid 3 colunas, search, sort, pagination, responsivo. |
| VideoCard | `Video/styles/VideoCard.module.css` | Estilos do card de vídeo (altura, título, descrição e link externo "Assistir no YouTube"). |
| VideoGallery | `Video/styles/VideoGallery.module.css` | Grid, search, sort, pagination, responsivo. |
| ProductCard | `Products/styles/ProductCard.module.css` | Card media, navegação, lightbox, links de loja. |
| ProductList | `Products/styles/ProductList.module.css` | Hover/foco dos botões de filtro e paginação (`.filterButton`, `.pageButton`, `.pageButtonActive`). |
| Testimonials | `Testimonials/Testimonials.module.css` | Estilos da seção, cards, navegação, hover effects, responsivo. |

### 2.8 Estilos JS Compartilhados

**`Products/styles.js` [removido em ADR-0036]:** arquivo legado sem consumidores removido durante a migração completa das galerias e controles de filtros para CSS Modules (`ProductCard.module.css` / `ProductList.module.css`).

---

## 3. Layout (Design System — Layout)

**Localização raiz:** `components/Layout/`

### 3.1 Container.js

**Localização:** `Layout/Container.js`

**Propósito:** Container centralizado com max-width configurável. Tamanhos: sm, md, lg, xl, 2xl, full. Modo `fluid`, prop `as`, padding personalizado. Classe de tamanho resolvida via `utils/cssClass.js` (chave-protótipo → sem classe, desde 28/12/2026). Subcomponentes: `Container.Section`, `Container.Article`. 80 linhas.

### 3.2 Grid.js

**Localização:** `Layout/Grid.js`

**Propósito:** Sistema de grid flexível. Colunas 1-12, gaps configuráveis, responsivo via objeto `{default, sm, md, lg, xl}`. Subcomponentes: `Grid.Item`, `Grid.Auto`, `Grid.Responsive` (todos com `displayName` e `PropTypes` desde 02/01/2027 — A-1). 343 linhas. Contrato atualizado (`31/12/2026` + `02/01/2027`): `getColsValue` usa `columns` como fallback quando o objeto não define breakpoint válido até o solicitado (valores inválidos/não inteiros ignorados pela cascata, incl. `Infinity`/frações — só inteiro positivo vale, pois `repeat()` exige `<integer>`; `null` = ausente); sem `responsive`, `cols<N>` usa a mesma helper `rangeClass` de `Grid.Item` (`!responsive ? rangeClass(columns, 'cols', 1, 12) : null`, normalizando string numérica via `Number()` — `"04"` → 4; fora de 1–12/não inteiro/booleano/`null` = nenhuma classe `cols*`, `undefined` = default 3; com `responsive`, inteiro positivo qualquer vale via `repeat()`); `Grid.Auto` e `Grid.Responsive` aceitam também `rowGap`, `columnGap`, `align` e `justify` opcionais (sem default imposto, preservando padrão omitido — A-5) resolvidos via `resolveGridLayoutClasses` e `prefixedClass` com lista fechada (`GAP_VALUES`/`ALIGN_VALUES`/`JUSTIFY_VALUES`, rejeitando chaves de protótipo mesmo sob Proxy de teste); `justify` híbrido documentado — `start|center|end` = `justify-items` (item na célula), `between|around|evenly` = `justify-content` (trilhas; no-op com as trilhas `1fr` atuais sem espaço livre; divergência de `Stack`, que usa flex + `justify-content` p/ os 6 valores); `style` do consumidor é mesclado após o interno e vence por propriedade (`--cols-*`/`--min-width` não declarados são preservados); `Grid.Item` com guarda explícita de faixa via `rangeClass` (`colSpan`/`colStart` inteiro 1–12, `rowSpan` inteiro 1–6). Primitiva pública do design system: consumo de produção atual restrito ao showcase (`pages/design-system.js`); remoção de API seria decisão do dono; consumidores externos ao repositório **NÃO DETERMINADO** (ver [`PLANO_ACAO_GRID_REMANESCENTES.md`](PLANO_ACAO_GRID_REMANESCENTES.md)). Cobertura em `100%` em todas as métricas (`tests/unit/components/Layout/Grid.test.js`, `41` casos; ver também [`PLANO_ACAO_GRID_GUARDA_ITEM.md`](PLANO_ACAO_GRID_GUARDA_ITEM.md) e [`PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md`](PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md)).

### 3.3 Stack.js

**Localização:** `Layout/Stack.js`

**Propósito:** Empilhamento vertical/horizontal. Direção, spacing (com alias `gap`), align, justify, wrap, inline, responsivo. Classe de direção resolvida via `utils/cssClass.js` (desde 28/12/2026). Subcomponentes: `Stack.Item`, `Stack.Divider`, `Stack.Spacer`, `Stack.VStack`, `Stack.HStack`. 199 linhas.

### 3.4 Sidebar.js

**Localização:** `Layout/Sidebar.js`

**Propósito:** Sidebar colapsável (esquerda/direita). Larguras sm/md/lg, persistência em localStorage (com debounce 200ms), modo mobile com overlay que aplica o atributo `inert` no container (valor booleano `true`) para bloqueio de foco do teclado atrás do overlay, breakpoint configurável. O estado recolhido é estilizado só por `.sidebarCollapsed` + `--main-margin` (as referências órfãs `styles.collapsed`/`styles.collapsible` foram removidas em 12/12/2026). Subcomponentes: `Sidebar.Nav`, `Sidebar.NavItem`, `Sidebar.Section`, `Sidebar.Header`, `Sidebar.Footer`. Largura resolvida com guard `Object.hasOwn` nos mapas de largura (`widthKey`, fallback `md`) e classes via `utils/cssClass.js`; SVGs de toggle/colapsar decorativos com `aria-hidden="true"`/`focusable="false"` (desde 28/12/2026). 315 linhas.

### 3.5 index.js

**Localização:** `Layout/index.js`

**Propósito:** Barrel export. Exporta named + default (com sufixo `Default`) para todos os componentes de layout.

### 3.6 Módulos CSS Layout

| Componente | Arquivo | Propósito |
|------------|---------|-----------|
| Container | `Layout/Container.module.css` | Tamanhos (sm/md/lg/xl/2xl/full), modo fluid, padding responsivo, Section e Article. |
| Grid | `Layout/Grid.module.css` | 133 linhas; colunas 1-12 (guarda inteiro/faixa sem `responsive`), gaps/rowGaps/columnGaps com tokens `var(--space-*)` (desde 02/01/2027 — A-4), align/justify (híbrido `justify-items`/`justify-content` por valor — `between/around/evenly` no-op com trilhas `1fr`), spans, auto grid, responsivo via variáveis `--cols-*`. |
| Stack | `Layout/Stack.module.css` | 141 linhas; direção column/row, spacing/gaps com tokens `var(--space-*)` (desde 02/01/2027 — A-4/PR-05), align/justify, wrap, responsive e divisor tokenizado (`--color-border-light`). |
| Sidebar | `Layout/Sidebar.module.css` | Sidebar colapsável esquerda/direita, larguras sm/md/lg, overlay mobile com breakpoint 1024px. |

---

## 4. Performance

**Localização raiz:** `components/Performance/`

### 4.1 ImageOptimized.js

**Localização:** `Performance/ImageOptimized.js`

**Propósito:** Wrapper para `next/image` com fallback, skeleton loader, controle de loading. Prop `critical` para LCP, placeholder blur, aspect ratio para evitar CLS. 121 linhas.

### 4.2 LazyIframe.js

**Localização:** `Performance/LazyIframe.js`

**Propósito:** Lazy loading de iframes (YouTube, Spotify). IntersectionObserver, thumbnail preview, clique/teclado (`Enter`/`Espaço`) para carregar, conversão automática de URL YouTube, **sequenciamento de carregamento via fila global** (máx. 2 iframes simultâneos), estilos em `styles/LazyIframe.module.css` (sem hexes literais e apenas `aspectRatio`/`opacity` + `backgroundImage` dinâmicos), `:focus-visible` duplo azul com `outline-offset: -2px` e overlay decorativo com `aria-hidden="true"`. 217 linhas.

**Funcionalidades-chave:**
- **IntersectionObserver:** Detecta quando o iframe entra no viewport e ativa o carregamento automático.
- **Thumbnail preview:** Usa `hqdefault.jpg` (480×360, ~20-50KB) para YouTube em vez de `maxresdefault.jpg` (1080p, ~200-400KB), reduzindo o tamanho pré-play em 5-10x. Se `thumbnail` for fornecida como prop, esta tem prioridade.
- **Clique para carregar:** O usuário pode clicar no placeholder para carregar imediatamente (ignora a fila).
- **Conversão automática de URL YouTube:** Normaliza `youtube.com/watch?v=ID` e `youtu.be/ID` para `youtube.com/embed/ID`.
- **Fila global (`iframeLoadingQueue`):** Gerenciador singleton que limita a 2 iframes carregando simultaneamente, evitando contenção de banda.

### 4.3 PreloadResources.js

**Localização:** `Performance/PreloadResources.js`

**Propósito:** Preconnect e preload de recursos críticos. Domínios padrão (Google Fonts, YouTube, Spotify), helper `getCriticalResources` com fallbacks por tipo de página. 145 linhas.

### 4.4 CriticalCSS.js

**Localização:** `Performance/CriticalCSS.js`

**Propósito:** Inline de CSS crítico. Helpers `extractCriticalCSS` e `removeCriticalCSS` com fallback (não remove se o CSS principal falhar). CSS armazenado em `styles/criticalCSSRaw.js` (string JS para evitar conflito com Turbopack). 70 linhas.

### 4.5 index.js

**Localização:** `Performance/index.js`

**Propósito:** Barrel export. Exporta `ImageOptimized`, `LazyIframe`, `PreloadResources` (+ `getCriticalResources`), `CriticalCSS` (+ `extractCriticalCSS`, `removeCriticalCSS`).

### 4.6 Módulos CSS e Recursos Estáticos

| Arquivo | Propósito |
|---------|-----------|
| `ImageOptimized.module.css` | Skeleton loader tokenizado (`--color-bg-tertiary`) e animação via `@keyframes pulse`. |
| `LazyIframe.module.css` | Estilos tokenizados do `LazyIframe` (57 linhas; `--color-neutral-950`, `--color-bg-inverse`, `--color-text-inverse`, `--border-radius-lg`, foco duplo `--color-focus-primary`/`--color-focus-ring` em `.placeholder:focus-visible`, zero hexes literais). |
| `criticalCSSRaw.js` | CSS crítico como string raw para inline (84 linhas). Usa `.js` em vez de `.css` para evitar conflitos com o Turbopack. Contém: reset básico, prevenção de FOIT/FOUT, layout crítico (`--color-text-primary`/`--color-bg-primary` com fallbacks canônicos `#171717`/`#fafafa`), skip link com foco duplo canônico (`--color-focus-primary`/`--color-focus-ring`), skeleton loading (`#f5f5f5`/`#e5e5e5`), e suporte completo a `prefers-reduced-motion` (incluindo `scroll-behavior:auto!important`). |

---

## Componentes de SEO

**Removido em 2026-10-30 (ADR-0032).** `components/SEO/` (Head, StructuredData, index) foi removido por não ter importadores. As 8 funções utilitárias mortas foram podadas de `lib/seo/config.js`. O SEO usa `next/head` nas páginas; `lib/seo/config.js` mantém apenas `siteUrl` e `siteConfig` (usados por `_document.js` e fallback do blog).


## 6. UI (Design System — Base)

**Localização raiz:** `components/UI/`

### 6.1 Button.js

**Localização:** `UI/Button.js`

**Propósito:** Botão com variantes (primary, secondary, ghost, danger, success, warning), tamanhos (sm, md, lg, xl), efeito ripple, loading com spinner, ícones. Classes dinâmicas de variante/tamanho via `utils/cssClass.js` (desde 28/12/2026). 122 linhas.

### 6.2 Input.js

**Localização:** `UI/Input.js` (zero `style={{` estático; ícone usa `.errorMessage svg` em `Input.module.css` após linha 237)

**Propósito:** Campo de texto. Tamanhos sm/md/lg, variantes (default, filled, flushed), addons, clearable, erro com mensagem, helper text, `forwardRef`. Classes dinâmicas via `utils/cssClass.js`; ícone de limpar padronizado em `<AppIcon name="close" size={16} />` (desde 02/01/2027) e SVGs decorativos com `aria-hidden="true"`/`focusable="false"`. Botão limpar com hit-area `::before` 44×44 (`--spacing-11`), focável por teclado (sem `tabIndex={-1}`) e ausente com `disabled` (desde 29/12/2026). Composição `clearable + rightAddon` desde 30/12/2026 (substitui a precedência incondicional de 29/12): texto → limpar → addon decorativo, clear recuado `calc(var(--spacing-2) + var(--spacing-7))` e `padding-right` combinado `calc(var(--spacing-9|10|12) + var(--spacing-7))` via `.hasClearable.hasRightAddon` (limite do addon 16–20px recomendado, máximo 24px, no JSDoc). Política de `...props` desde 30/12/2026: blocklist (`role`, `aria-invalid`, `children`, `dangerouslySetInnerHTML`), spread filtrado antes dos explícitos, `aria-describedby` mesclado interno+consumidor e limites de `type`/`aria-label` documentados; `aria-describedby` interno via `describedBy` único (sem IDREF quando `error` sem `errorMessage`). 173 linhas.

### 6.3 TextArea.js

**Localização:** `UI/TextArea.js` (zero `style={{` estático; ícone usa `.errorMessage svg` em `TextArea.module.css`)

**Propósito:** Área de texto. Auto-resize, contador, bloqueio no limite, erro, helper text. Tamanhos sm/md/lg. Classe de tamanho via `utils/cssClass.js`; SVG de erro decorativo com `aria-hidden="true"`/`focusable="false"` (desde 28/12/2026). Política de `...props` desde 02/01/2027 ([`PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md`](PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md)): `BLOCKED_PROPS` (`role`, `aria-invalid`, `children`, `dangerouslySetInnerHTML`), spread `{...forwardedProps}` antes dos atributos explícitos do `<textarea>`, `aria-describedby` mesclado interno+consumidor (suprimindo ID interno quando `error` sem `errorMessage`, alinhado ao footer), `disabled` desestruturado e composição de `onKeyDown` executando primeiro `blockOnLimit` (quando aplicável) e depois `onKeyDown?.(e)` 1×. 205 linhas.

### 6.4 Select.js

**Localização:** `UI/Select.js` (ícone de erro usa `.errorMessage svg` em `Select.module.css`)

**Propósito:** Select com modo nativo e modo custom (searchable + clearable). Dropdown estilizado, busca textual com debounce, teclado. ARIA: combobox custom rotulado por `span` via `aria-labelledby` (`<label htmlFor>` só no nativo), `aria-describedby` válido nos dois modos (`describedBy` único, sem IDREF com `error` sem `errorMessage`), `aria-controls` só com o listbox aberto, `*` de obrigatório decorativo `aria-hidden="true"` nos dois modos e botão de limpar anunciável (`aria-label`) — desde 29/12/2026. Clique no `span` do rótulo foca o combobox sem abrir (`comboboxRef` interno, ref encaminhado do input de busca preservado). Classe de tamanho via `utils/cssClass.js`; ícone de limpar padronizado em `<AppIcon name="close" size={16} />` (desde 02/01/2027) e SVGs decorativos com `aria-hidden="true"`/`focusable="false"` — inclusive dentro dos spans já ocultos. Botão limpar em círculo 28px com hit-area `::before` 44×44, `:focus-visible` par exato do `MASTER.md`, focável por teclado (guard `e.target !== e.currentTarget` no `onKeyDown` do combobox) e ausente com `disabled` (desde 29/12/2026). Teclado completo do custom desde 30/12/2026: `activeIndex` sobre `filteredOptions` sincronizado durante o render pela assinatura escalar (reset selecionada habilitada → 1ª habilitada → `-1`, incluindo a fonte interna da selecionada sincronizada em selecionar/limpar no modo não controlado), setas sem wrap pulando `disabled`, Home/End só aberto, Enter/Espaço confirmando a ativa, Escape/seleção devolvendo foco ao combobox, `aria-activedescendant` no div e no input de busca, `aria-controls` também no input aberto, `aria-autocomplete="list"` quando `searchable`, `aria-disabled` por opção e realce `.optionActive` (outline inset `--color-focus-primary` + `--color-bg-secondary`) entre `:hover` e `.optionSelected`. Política de `...props` (JSDoc) desde 30/12/2026: spread filtrado por blocklist via `Object.entries`/`Set` **antes** dos explícitos no controle primário dos dois modos, composição uma vez de `onFocus`/`onBlur`/`onKeyDown`/`onClick` (guarda `contains(relatedTarget)` no custom, blur sem fechar o dropdown), `name` nominal só no `<select>` nativo (`required` segue só no asterisco) e `aria-describedby` mesclado. `aria-disabled` true/false no `div[role=combobox]` e bloco `.disabled .select` espelhando `.select:disabled` desde 30/12/2026 (+1 entrada nominal em `EXCECOES_TEXT_TERTIARY` de `css-tokens.test.js`). Typeahead no custom não-buscável desde 30/12/2026: buffer de 500ms em refs dedicados, prefixo do rótulo normalizado NFD sem caixa/diacríticos (pt-BR), refinamento de base, ciclo por tecla repetida com wrap e skip de `disabled`; fechado commita estilo `<select>` nativo preservando o buffer (A1), aberto move só a ativa; Espaço/modificadores fora e resets em seleção explícita/limpar/toggle/fechamento/clique-fora/unmount. 776 linhas.

### 6.5 Modal.js

**Localização:** `UI/Modal.js`

**Propósito:** Modal em portal. Focus trap, scroll lock (com contador para múltiplos modais), fechar por ESC/overlay. Tamanhos sm/md/lg/xl/full. ARIA completo. Classe de tamanho via `utils/cssClass.js`; botão de fechar com `type="button"` (desde 31/12/2026, PR-05) e `<AppIcon name="close" size={24} />` (`aria-hidden="true"`/`focusable="false"`, desde 02/01/2027). Subcomponente: `Modal.Footer`. 214 linhas.

### 6.6 Toast.js

**Localização:** `UI/Toast.js`

**Propósito:** Notificação temporária. Status (info, success, warning, error), posições, animações, barra de progresso, hook `useToast`. Ícone de status via `defaultIcons[status]` e rótulo via `STATUS_LABELS[status]`, ambos com guard `Object.hasOwn` (fallback `info`/status bruto para chave herdada de `Object.prototype`, desde 28/12/2026); título sem heading fixo (`<div>` em vez de `<h6>`, desde 02/01/2027, PR-05) e ícone de fechar via `<AppIcon name="close" size={14} />` (`aria-hidden="true"`/`focusable="false"`). Animação de saída via `exitMap` com guard `Object.hasOwn` (fallback `'exiting'` p/ posição herdada/desconhecida) e classes dinâmicas (`status`/`position`/saída/container) via `utils/cssClass.js` (desde 28/12/2026); botão de fechar com `type="button"` (desde 31/12/2026, PR-05), alvo `44×44px` absoluto + `:focus-visible` (geometria em `Toast.module.css` §6.14). Subcomponente: `Toast.Container`. 183 linhas.

### 6.7 Alert.js

**Localização:** `UI/Alert.js`

**Propósito:** Alerta. Status, variantes (subtle, solid, left-accent, top-accent), role dinâmico (`alertdialog` **não modal** para erros críticos: nome acessível via `aria-labelledby` do título (`useId`) ou `aria-label="Alerta crítico"` sem título, `aria-describedby` quando há children, foco inicial no container, sem `aria-modal` e sem trap — banner inline, desde 31/12/2026), `onBeforeClose`. Desde 02/01/2027 ([`PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md`](PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md)): `titleAs` configurável por whitelist (`div`, `h2`–`h6`, `p`, `span`; padrão `div`, eliminando `<h5>` fixo), restauração segura de foco via `previousFocusRef` ao fechar ou deixar o estado crítico (sem roubar foco já movido para fora e sem falhar se o acionador saiu do DOM) e botão fechar usando `<AppIcon name="close" size={16} />` com `type="button"`. Ícone via prop `icon` (precedência) ou `defaultIcons[status]` com guard `Object.hasOwn` (fallback `info` para chave herdada/desconhecida, desde 28/12/2026). Classes dinâmicas de status/variante via `utils/cssClass.js`. Cobertura em `100%` em todas as métricas (`tests/unit/components/UI/Alert.test.js`, `22` casos). Pendências §7 resolvidas em 31/12/2026 e dívidas §8 encerradas em 02/01/2027 (incl. contraste AA `≥ 4,5:1` nos variants `solid` em `Alert.module.css`). 144 linhas.

### 6.8 Badge.js

**Localização:** `UI/Badge.js`

**Propósito:** Badge/insígnia. Variantes (default, primary, outline, soft, etc.), tamanhos, dot com pulse, posicionamento absoluto. Posição via `positionMap` com guard `Object.hasOwn` e classes dinâmicas via `utils/cssClass.js` (desde 28/12/2026). Subcomponentes: `Badge.Counter`, `Badge.Dot`. 105 linhas.

### 6.9 BaseCard.js

**Localização:** `UI/BaseCard.js`

**Propósito:** Card reutilizável. Slots (media, header, content, footer), variantes, tamanhos, hoverable, clickable, Schema.org, ariaLabel. Quando `media` é uma URL (string), renderiza `<img className={styles.mediaImage}>` (`display: block`, `width: 100%`, `aspect-ratio: 2 / 1`, `object-fit: cover`, regra restaurada em 12/12/2026 no fim de `BaseCard.module.css` para preservar as âncoras do canário do bench); os cards de `Features/` passam `media` como elemento JSX. Classes dinâmicas de variante/tamanho via `utils/cssClass.js` (desde 28/12/2026). Subcomponentes: `BaseCard.Header`, `BaseCard.Footer`. 157 linhas.

### 6.10 Spinner.js

**Localização:** `UI/Spinner.js`

**Propósito:** Loading spinner. Variantes (border, grow, dots), tamanhos, cores, centered. Classes dinâmicas via `utils/cssClass.js` (desde 28/12/2026). Subcomponentes: `Spinner.Container`, `Spinner.Overlay`. 88 linhas.

### 6.11 StateMessages.js

**Localização:** `UI/StateMessages.js`

**Propósito:** Estados padronizados (`LoadingMessage` com spinner dots, `ErrorMessage` com ícone SVG acessível e contraste AA em `--color-error-700`, `EmptyMessage` em `--color-text-secondary`), estilizados exclusivamente via `UI/StateMessages.module.css` (sem `style={{` estático). Configuração resolvida por allowlist (`variant === 'empty' ? empty : error`, desde 28/12/2026 — sem indexar `VARIANT_CONFIG` por chave livre). 77 linhas.

### 6.12 icons.js

**Localização:** `UI/icons.js`

**Propósito:** Ícones SVG vetoriais compartilhados de família única. Exporta `AppIcon` (nomeado; `36` nomes em `ICON_PATHS` com fallback `ICON_PATHS.info` para nome inválido/ausente ou herdado de `Object.prototype` — lookup via `Object.hasOwn(ICON_PATHS, name)` desde 28/12/2026, [`PLANO_ACAO_CORRECAO_ICONS.md`](PLANO_ACAO_CORRECAO_ICONS.md), `size` default `20` e atributos do padrão `MASTER.md` §7: `viewBox="0 0 24 24"`, `strokeWidth="2"`, `aria-hidden="true"`, `focusable="false"`) e `defaultIcons` (nomeado/default; `4` SVGs de status `info`/`success`/`warning`/`error` usados por `Alert`/`Toast`, com `aria-hidden="true"` e `focusable="false"` no `<svg>` raiz conforme o `MASTER.md` §7, desde 28/12/2026 — antes, lacuna pré-existente §7.2 de [`PLANO_ACAO_COBERTURA_ICONS.md`](PLANO_ACAO_COBERTURA_ICONS.md)). 292 linhas.

### 6.13 index.js

**Localização:** `UI/index.js`

**Propósito:** Barrel export. Exporta named + default (com sufixo `Default`) para todos os componentes UI. Mantém alias `Card` para `BaseCard` (compatibilidade com `pages/design-system.js`).

### 6.14 Módulos CSS UI

| Componente | Arquivo |
|------------|---------|
| Alert | `UI/Alert.module.css` (197 linhas; variants `solid` com contraste AA travado em `--color-primary-500`/`--color-success-700`/`--color-warning-700`/`--color-error-600`, `.alert:focus` tokenizado + hovers do fechar com `--alpha-ghost`, zero `rgba()`) |
| Badge | `UI/Badge.module.css` (215 linhas; zero `rgba()`, alpha via `--opacity-*`/`--alpha-*`) |
| BaseCard | `UI/BaseCard.module.css` (213 linhas; `.mediaImage` no fim do arquivo) |
| Button | `UI/Button.module.css` (196 linhas; zero `rgba()`, alpha via `--opacity-*`) |
| Input | `UI/Input.module.css` |
| ImageLightbox | `UI/ImageLightbox.module.css` (132 linhas; fechar e navegação `44×44px` com `:focus-visible`, zero `rgba()`) |
| Modal | `UI/Modal.module.css` (162 linhas; zero `rgba()`) |
| Pagination | `UI/Pagination.module.css` (inclui `.totalInfo` em `--color-text-secondary`) |
| Select | `UI/Select.module.css` |
| Spinner | `UI/Spinner.module.css` (213 linhas; zero `rgba()`) |
| StateMessages | `UI/StateMessages.module.css` (31 linhas; `.error` em `--color-error-700`, contraste `5,94:1` AA) |
| TextArea | `UI/TextArea.module.css` |
| Toast | `UI/Toast.module.css` (354 linhas; fechar absoluto `44×44px` via `--spacing-11` + `:focus-visible`, reserva de coluna via `.toast:has(.closeButton)`, desde 28/12/2026) |

### 6.15 ImageLightbox.js

**Localização:** `UI/ImageLightbox.js`

**Propósito:** Lightbox de galeria. Fechar via `<AppIcon name="close" size={24} />` (substituiu `&times;` em 02/01/2027) e navegação anterior/próxima por botões com `aria-label` (alvo `44×44px`); SVGs decorativos com `aria-hidden="true"`/`focusable="false"`. 167 linhas.

---

## Observações Finais

- A pasta `components/` está organizada por módulo/domínio: Admin, Features, Layout, Performance, UI. (components/SEO removido em ADR-0032)
- `BaseCard` unificado com antigo `Card.js` (removido), mantendo ambos os nomes via barrel export.
- Admin Fields são adaptadores que delegam para componentes base da UI.
- Uso extensivo de `PropTypes` com documentação JSDoc detalhada.
- `Admin/index.js` é um barrel **incompleto** (não exporta todos os componentes Admin).
- Todos os módulos CSS foram documentados individualmente neste documento.
- As contagens de linhas foram verificadas via `wc -l` e corrigidas quando necessário.
- O arquivo `criticalCSSRaw.js` usa extensão `.js` para evitar conflitos com o Turbopack do Next.js.
- `Products/styles.js` foi removido em `ADR-0036`; todos os filtros e cartões de produtos utilizam CSS Modules e tokens de `variables.css`.