# Área do Visitante (`/entrar`, `/minha-conta`, `/checkout/[id]`) — spec de implementação (override do MASTER)

> Última atualização: 2026-12-17 (Inclusão de `.accountMethodRow`/`.accountMethodHint` + selo `.badgeInfo` "Conta vinculada ao Google" em `/minha-conta` — `H6` / ADR-0063; anteriores: 2026-12-12 Ciclo 3 `PR-05`/`DS-08`/`DS-10`/`PR-09`; 2026-12-08 — ADR-0059 e `Código de rastreio`; 2026-11-28; 2026-11-26 — ADR-0045; 2026-11-19 — ADR-0037 e ADR-0042).
> Override de `design-system/MASTER.md`. Tudo aqui vence o MASTER; o que não for mencionado segue o MASTER. Stack: Next.js Pages Router + React + CSS Modules (`pages/styles/CustomerPages.module.css`) + variáveis CSS (`pages/styles/variables.css`, sem Tailwind). Idioma da interface: pt-BR. Tokens: sempre a variável, nunca hex avulso.

> Escopo: rotas públicas dedicadas à conta do visitante (`pages/entrar.js`, `pages/minha-conta.js`) e ao checkout transparente de venda interna (`pages/checkout/[id].js`), isoladas da rota administrativa `/login`.

## 0. Base compartilhada (`CustomerPages.module.css`)

- **Superfície externa (`.pageWrapper`):** altura mínima `100vh`, fundo `--color-bg-secondary` (`#f5f5f5`), padding `--spacing-8` vertical e `--spacing-4` horizontal.
- **Containers:** `.narrowCard` (`max-width: 480px`) para `/entrar`; `.container` (`max-width: var(--container-xl)`) para `/minha-conta` e `/checkout/[id]`.
- **Barra superior (`.topBar`):** `display: flex; justify-content: space-between; align-items: center; gap: var(--spacing-4); flex-wrap: wrap;` com `.backLink` (`min-height: 44px`, raio `--border-radius-lg`, `AppIcon name="chevronLeft"`, foco duplo azul).
- **Cabeçalhos internos:** `.pageTitle` (`h1` único da página, `--font-size-2xl`, `bold`, `--color-text-primary`) e `.pageSubtitle` (`--font-size-sm`, `--color-text-secondary`, `--line-height-relaxed`).
- **Cartões de seção (`.sectionCard`):** fundo `--color-bg-primary`, borda `--border-width-1` `--color-border-light`, raio `--border-radius-xl` (`12px`), padding `--spacing-6` (`--spacing-5` em `≤ 640px`), sombra `--shadow-sm`.
- **Formulários e foco:** labels visíveis (`.label`, `--font-size-sm`, `semibold`), campos `.input`/`.select` (`min-height: 44px`, raio `--border-radius-lg`, borda `--color-border-default`, `--font-size-base`), `border-color: var(--color-primary-500)` + foco duplo azul obrigatório (`outline: 2px solid var(--color-focus-primary); outline-offset: 2px; box-shadow: var(--color-focus-ring);`).
- **Navegação de acessibilidade e alvos de toque:** todas as 3 rotas exibem `<a href="#main-content" className="skip-link">` apontando para `<main id="main-content">`. Botões públicos de ação e auxiliares usam `<Button size="md" className={styles.touchButton}>` (`min-height: 44px; height: auto; white-space: normal`), links textuais usam `.inlineLink` (`--color-text-link`, sublinhado, foco duplo azul) e links externos de ação de pedido/pagamento usam `.actionLink` (`min-height: 44px`, ícone `AppIcon name="externalLink"`, `--border-radius-lg`, foco duplo azul; dentro de `.actionRow` usa `.actionRow .actionLink { margin-top: 0; }` para alinhamento horizontal com botões). Mensagens iniciais de carregamento usam `.pageSubtitle` com `role="status"`.
- **Alertas semânticos:** `.alertError`, `.alertInfo`, `.alertSuccess`, `.alertWarning` em `--border-radius-lg` (`8px`) usando tokens `-50` (fundo), `-800` (texto) e `-200` (borda). Zero `style={{` inline de layout: utilitários de margem e destaque vivem em `.mt3`, `.mt4`, `.mt6` e `.summaryProductName`.

## 1. Acesso e Cadastro (`/entrar` — `pages/entrar.js`)

- **Alternância de modo (`.modeTabs`):** `role="tablist"` com 2 abas (`Já tenho conta` / `Criar conta`) em `.modeTabButton` / `.modeTabButtonActive` (`min-height: 44px`, ativo em `--color-primary-50`, `--color-primary-700`, borda `--color-primary-600`, foco duplo azul).
- **Ação primária:** `<Button variant="primary" size="lg" fullWidth loading={submitting}>`.
- **Sign in with Google (GIS — `accounts.google.com/gsi/client`):**
  - Separador `.divider` (`"ou"`, em `--color-text-secondary` para contraste AA) exibido quando `googleStatus !== 'unconfigured'`.
  - Contêiner `.googleSection` centralizado; `.googleButtonHost` (`min-height: 44px`, largura `100%`) recebe o botão oficial renderizado por `google.accounts.id.renderButton` com largura calculada por `resolveGoogleButtonWidth` no intervalo `200px–400px` (fallback `200px–360px` conforme `window.innerWidth`, ou `320px`).
  - Estado carregando/submissão: `.googleButtonHostDisabled` (`pointer-events: none; opacity: var(--opacity-50)`) e texto `.googleLoadingText` (`role="status"`).
  - Quando não configurado ou em erro: host oculto via `.googleButtonHostHidden`; em erro de carregamento do script, exibe aviso com botão de retry `.googleButton` (`min-height: 44px`, foco duplo azul).

## 2. Consulta de Compras (`/minha-conta` — `pages/minha-conta.js`)

- **Cabeçalho de seção (`.sectionHeaderRow`):** `h2` `"Minhas Compras Internas"` alinhado à esquerda e botão secundário `"Atualizar status"` (`size="md"`, `className={styles.touchButton}`, `AppIcon name="refresh"`) à direita; botão `"Sair da conta"` (`size="md"`, `className={styles.touchButton}`, `AppIcon name="logout"`) no `.topBar`; no estado vazio sem pedidos, link `"Produtos Religiosos"` usa `.inlineLink`.
- **Vínculo de conta Google (`.accountMethodRow`):** quando `customer?.google_linked` é verdadeiro, exibe abaixo do subtítulo o selo `.badgeInfo` `"Conta vinculada ao Google"` e, quando `!customer.has_password`, exibe `.accountMethodHint` (`--font-size-xs`, `--color-text-secondary`, `--line-height-normal`) orientando que o acesso é feito pelo botão `"Continuar com o Google"`.
- **Cartão de pedido (`.orderCard`):** fundo `--color-bg-secondary`, borda `--color-border-light`, raio `--border-radius-lg`, padding `--spacing-5`.
- **Selos de status (`.badgeGroup` + `.statusBadge`):** dois selos independentes (status do pagamento e andamento do pedido) mapeados para `.badgeSuccess`, `.badgeWarning`, `.badgeError` e `.badgeInfo` (`--border-radius-full`, `--font-size-xs`, `semibold`, tokens `-50`/`-800`/`-200`).
- **Grade de detalhes (`.orderDetailsGrid`) e linha de datas (`.orderDatesRow`):**
  - `.orderDetailsGrid` usa `repeat(3, minmax(0, 1fr))` no desktop (`> 1024px`) e em `≤ 1024px` (com `.orderPaymentMethodItem` em `grid-column: span 2` para manter `Quantidade`, `Frete` e `Total` na linha 1, e `Forma de pagamento` + `Código de rastreio` na linha 2), `repeat(2, minmax(0, 1fr))` em `≤ 768px` (com `.orderQuantityItem` em `span 2` e `.orderPaymentMethodItem` em `span 1`) e `1fr` em `≤ 640px`.
  - `.orderDatesRow` fica imediatamente abaixo da linha `Forma de pagamento`, em `repeat(3, minmax(0, 1fr))` (`margin-top: var(--spacing-3)` e gaps horizontais alinhados à grade superior; `≤ 768px` usa `gap: var(--spacing-2_5) var(--spacing-3)`), colapsando para `1fr` apenas em `≤ 640px`. Reúne na ordem: `Data do pedido`, `Data do cancelamento` e `Data do pagamento`.
  - Cada campo usa `.orderDetailItem` (`min-width: 0`, `--line-height-normal`, `overflow-wrap: break-word`) e rótulo `.orderDetailLabel` (`--color-text-primary`, `semibold`).
- **Campos de data (`.orderDateValue`):** renderizam `<time dateTime={...}>` formatado como `dd/mm/aaaa - HH:mm:ss` (via `resolveOrderDateTime` em `utils/format-order-date.js`), com `white-space: nowrap` e `font-variant-numeric: tabular-nums` para evitar quebra entre data e hora:
  - `Data do pedido:`: exibe `created_at` (ou `'-'` quando ausente/inválido).
  - `Data do cancelamento:`: exibe `cancelled_at` (fallback defensivo `updated_at`) **somente** quando `order_status === 'cancelled'` (`Cancelado`); nos demais status o valor fica em branco.
  - `Data do pagamento:`: exibe `paid_at` (fallback defensivo `updated_at`) **somente** quando `order_status === 'paid'` (`Pago`); nos demais status o valor fica em branco.
- **Campo `Código de rastreio:` (`resolveTrackingCodeDisplay` em `pages/minha-conta.js`):** exibe `tracking_code` normalizado (`.trim()`) quando cadastrado; sem código cadastrado, fica em branco em `order_status === 'cancelled'` (`Cancelado`), exibe `'Aguardando postagem'` quando `order_status` está em `['paid', 'preparing', 'shipped', 'delivered']` e exibe `'Aguardando pagamento'` nos demais status (incluindo `'awaiting_payment'`).
- **Endereço de entrega (`.orderAddress`):** parágrafo dedicado abaixo da grade com divisória superior `--border-width-1` `--color-border-light`, `padding-top`/`margin-top` `--spacing-3`, `--font-size-sm`, `--line-height-normal` e `--color-text-secondary` (mantendo `.helperText` inalterado para `/entrar` e `/checkout/[id]`). Textos auxiliares seguem em `.helperText` (`--color-text-secondary`, nunca `--color-text-tertiary`).
- **Instruções pendentes:** bloco `.pixBox` e `.qrImage` (`200×200px`) em `--border-radius-lg`, `.codeBox` (`--font-family-mono`, `--font-size-xs`) e links externos normalizados via `normalizeMercadoPagoTicketUrl` com classe `.actionLink` (`min-height: 44px` + `AppIcon name="externalLink"`).

## 3. Checkout Transparente (`/checkout/[id]` — `pages/checkout/[id].js`)

- **Grade principal (`.checkoutGrid`):** duas colunas em desktop (`1.5fr 1fr`, gap `--spacing-6`, coluna esquerda com endereço + pagamento, `<aside>` direito com resumo sticky/alinhado ao topo).
- **Meios de pagamento (`.paymentMethodGrid`):** `repeat(2, 1fr)`, opções `.paymentMethodOption` / `.paymentMethodOptionActive` (`role="radio"`, `min-height: 48px`, `AppIcon`, foco duplo azul). Quando `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` está definida como `'false'`/`'0'`, a opção `Cartão de débito` é omitida e a seleção permanece em `PIX`; quando habilitada e selecionada, exibe aviso discreto `.alertInfo` + `.mt3` sobre habilitação comercial do emissor/recebedor e suporte a pré-pago.
- **Aviso de valor mínimo:** `.alertWarning` + `.mt3` com ação secundária rápida (`size="md"`, `className={styles.touchButton}`) para ajustar quantidade mínima exigida pelo Mercado Pago.
- **Resumo do pedido:** `.summaryProductName`, linhas `.summaryRow`, linha final `.summaryTotal` com borda superior `--color-border-light`, alerta de erro `.alertError` + `.mt4` e CTA primário `"Confirmar e Pagar"` dentro de `.mt6`.
- **Pós-submissão:** exibe feedback semântico por status, `.pixBox` (`--border-radius-lg`, QR Code PIX / linha digitável de boleto + botões de cópia em `size="md"` + `.touchButton` e links de comprovante/boleto com `.actionLink` + `.actionRow .actionLink` dentro de `.actionRow`), reconciliação ativa com `"Verificar pagamento agora"` e recuperação `"Tentar outro meio de pagamento"` (ambos com `.touchButton` ≥ `44px`).

## 4. Responsividade

- **`≤ 1024px`:** `.orderDetailsGrid` e `.orderDatesRow` mantêm 3 colunas (`repeat(3, minmax(0, 1fr))`) com gap `--spacing-3` `--spacing-4`.
- **`≤ 768px` e validação `645–660px`:** `.checkoutGrid`, `.formGrid` e `.paymentMethodGrid` colapsam para `1fr`; `.formGroupFull` passa a `grid-column: span 1`; `.orderDetailsGrid` reduz para `repeat(2, minmax(0, 1fr))` (`.orderQuantityItem` em `span 2`, `.orderPaymentMethodItem` em `span 1`) e `.orderDatesRow` mantém 3 colunas com gap `--spacing-2_5` `--spacing-3` — validado empiricamente em `660×800` e `645×800` no `design_responsive_a11y.cy.js` sem overflow, sem corte do `<time>` e sem sobreposição entre colunas.
- **`≤ 640px`:** `.narrowCard` reduz padding para `--spacing-6`, `.sectionCard` reduz para `--spacing-5`, `.orderCard` reduz para `--spacing-4`, `.orderDetailsGrid` e `.orderDatesRow` colapsam para `1fr` com gap `--spacing-2_5` (`margin-top: var(--spacing-2_5)` em `.orderDatesRow`) e `.orderQuantityItem`/`.orderPaymentMethodItem` voltam a `span 1`.
