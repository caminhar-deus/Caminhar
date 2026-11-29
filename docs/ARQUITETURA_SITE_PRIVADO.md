# ARQUITETURA DO SITE — ÁREA PRIVADA (PAINEL ADMINISTRATIVO)

> Escopo: painel administrativo em `/admin` (acesso só com login). A área pública está em `docs/ARQUITETURA_SITE_PUBLICO.md`. Ambos os ambientes compartilham a mesma identidade visual (`design-system/MASTER.md` e `pages/styles/variables.css`), mantendo estruturas de navegação e responsabilidades próprias.
> Fonte: 23 capturas de tela do painel (`localhost:3000/admin`) + código-fonte atual + diretrizes do dono do projeto.
> Última atualização: 2026-11-29
> Legenda: [PLANEJADO] = alvo ainda não implementado, informado pelo dono | [OBSERVADO] = visto nas imagens/estado legado | [HIPÓTESE] = inferido, confirmar antes de assumir.

---

## 1. Visão geral

- **Nome:** Painel Administrativo do "O Caminhar com Deus".
- **URL e tecnologia:** `/admin` (`pages/admin.js`, Next.js Pages Router). Todas as telas e abas mantêm a mesma URL, com navegação interna controlada no cliente; sessões não autenticadas são redirecionadas para `/login?next=/admin`.
- **Autenticação:** sessão logada via JWT em cookie `httpOnly` (`ACCESS_TOKEN_EXPIRY = '1h'`, algoritmo `HS256` explícito e cabeçalho `Cache-Control: no-store, private` nas respostas). As rotas de `/api/auth/*` seguem controles específicos: `POST /api/auth/login` aplica rate limit em dupla camada por IP (`proxy.js` + rota, `5 req/min` via `getClientIP`/`TRUST_PROXY`) e backstop por usuário (`10` falhas em `5 min`), valida senha com `bcrypt`, emite cookies `token` (`HttpOnly; SameSite=Lax`) e `refreshToken` (`HttpOnly; SameSite=Strict; Path=/api/auth/refresh`) e registra auditoria; `POST /api/auth/refresh` aplica rate limit (`30 req/min`), executa consumo atômico de uso único (`UPDATE ... RETURNING`) na tabela `refresh_tokens`, valida a existência do usuário antes de emitir o novo token e omite `token`/`refresh_token` do corpo JSON padrão (aceitando `?response=body` apenas para `token`); `GET /api/auth/check` aplica rate limit (`60 req/min`), valida o JWT e carrega as permissões reais do cargo em `roles` (com indicador `permissionsLoaded`); e `POST /api/auth/logout` aceita apenas `POST` (`405` nos demais métodos contra CSRF de logout via navegação/`<img>`, com header `Allow`), revoga o `refreshToken` no banco e expira ambos os cookies. O cabeçalho administrativo exibe saudação ao operador ("Olá, **admin**") e ação destrutiva "Sair / Logout". Em qualquer área do painel (`/admin`), a sessão é encerrada automaticamente após **1 hora sem interação real do operador** (`useAdminInactivityTimeout` + `POST /api/auth/logout`, com sincronização entre abas e redirecionamento para `/login?next=/admin&reason=inactivity`); enquanto o operador permanece ativo, a sessão é renovada silenciosamente antes do vencimento do JWT via `POST /api/auth/refresh`, e qualquer resposta HTTP `401` das rotas administrativas redireciona de forma unificada para `/login?next=/admin&reason=expired` ([ADR-0043](adr/0043-admin-inactivity-timeout-and-unified-401-session-guard.md)). Essa autenticação é exclusiva dos operadores do painel; contas de visitante do Site Público estão em `docs/ARQUITETURA_SITE_PUBLICO.md` §5.1.
- **Autorização:** por cargos (roles) com permissões por aba (seção 6). Cada uma das 11 abas principais corresponde a uma permissão; abas sem permissão não são exibidas nem acessíveis na API. A aba Gestão de Vendas (§4.8) possui permissão própria `Gestão de Vendas`.
- **Infraestrutura vista na aba Segurança:** armazenamento de arquivos para uploads, backups criptografados (`.sql.gz.enc`), rate limiting por IP e log de auditoria. Banco de dados e cache: ver `docs/ARQUITETURA_SITE_PUBLICO.md` §1.
- **Layout:** interface administrativa estruturada com **barra de navegação vertical recolhível/expansível na lateral esquerda** (`Sidebar` em `components/Layout/Sidebar.js`, §2.2) + cabeçalho enxuto e área principal fluida (`min-width: 0`) à direita sobre fundo neutro claro (`--color-bg-secondary`), aproveitando integralmente o espaço horizontal para tabelas e formulários ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)).

### 1.1 Identidade visual e padrões de interface (alinhamento com o Site Público)

O Site Privado compartilha integralmente a identidade visual definida com o Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md` §1.1): proposta **clean, suave, minimalista, moderna, organizada e intuitiva**, ancorada nos tokens de `pages/styles/variables.css`, em `design-system/MASTER.md` e no override específico `design-system/pages/admin.md`. Diferenças em relação ao ambiente público existem apenas onde justificadas pela natureza operacional do painel (navegação lateral recolhível, listagens em tabelas densas com reordenação e formulários de gestão).

1. **Cores e semântica:**
   - **Superfícies e bordas:** fundo da aplicação em `--color-bg-secondary` (`#f5f5f5`); barra lateral, cabeçalho, cartões de métrica, tabelas e campos em `--color-bg-primary` (`#fafafa`); cabeçalhos de tabela, áreas de formulário em destaque sutil e hover neutro em `--color-bg-secondary` / `--color-bg-tertiary` (`#e5e5e5`); bordas em `--color-border-light` (`#e5e5e5`) e `--color-border-default` (`#d4d4d4`).
   - **Identidade e estados:** azul primário `--color-primary-500` (`#2563eb`, realce `--color-primary-50`) para aba selecionada, ações principais, links e foco; sucesso/Publicado em `--color-success-500` (badge em `--color-success-50` + texto `--color-success-800`); alerta/Rascunho em `--color-warning-500` (badge em `--color-warning-50` + texto `--color-warning-800`); erro/exclusão/logout em `--color-error-500` (`#ef4444`).
   - **Contraste e foco:** texto principal `--color-text-primary` (`#171717`) e secundário `--color-text-secondary` (`#525252`) com contraste AA (`≥ 4,5:1`); `--color-text-tertiary` restrito a placeholders. Todo controle interativo aplica o indicador de foco duplo do sistema (`outline: 2px solid var(--color-focus-primary); outline-offset: 2px; box-shadow: var(--color-focus-ring);`), exceto campos em erro focados (`--color-error-500` + `--color-error-halo`). Evita-se excesso de cores competitivas na mesma barra de ações (ver item 6).

2. **Tipografia e textos:**
   - **Famílias:** `--font-family-body` (`"Inter"`, sistema, sans-serif) em toda a interface operacional do painel (abas, tabelas, formulários, métricas e modais); `--font-family-mono` para identificadores técnicos, slugs ou nomes de arquivo de backup quando aplicável.
   - **Hierarquia:** título principal do painel `h1` único (`--font-size-2xl` a `3xl`, `bold`); títulos de seção `h2` (`--font-size-xl` a `2xl`, `semibold`/`bold`); subtítulos `h3` (`--font-size-lg`, `semibold`); textos de tabela, campos, botões e itens da navegação lateral (`--font-size-sm` `14px` a `--font-size-base` `16px`, pesos `normal` `400` para dados e `medium` `500` / `semibold` `600` para rótulos e cabeçalhos); contadores auxiliares, dicas de campo e mensagens de validação (`--font-size-xs` `12px` a `sm` `14px`). Labels sempre visíveis acima dos inputs, sem caixa alta em frases.

3. **Abas e navegação:**
   - **Disposição exclusiva do painel:** navegação principal vertical na lateral esquerda com modos recolhido e expandido (§2.2), complementada por subabas horizontais enxutas no topo das seções que possuem subdivisão interna (§2.3) — distinta da navegação horizontal pública (`docs/ARQUITETURA_SITE_PUBLICO.md` §2).
   - **Aparência e estados compartilhados:** ícones SVG vetoriais de traço uniforme (`AppIcon` em `components/UI/icons.js`, `aria-hidden="true"`), tipografia `--font-size-sm`, estado inativo em `--color-text-secondary` (`medium`), hover sutil em `--color-bg-secondary` + `--color-text-primary`, estado selecionado com destaque em `--color-primary-50` + texto/ícone `--color-primary-500` (`semibold`) + indicador ativo em `--color-primary-500`, e foco visível com anel duplo azul.

4. **Cards, painéis e tabelas:**
   - **Cards administrativos:** usados na Visão Geral (8 cartões interativos de métricas e painel de distribuição) e em Segurança (cartões de status de Integridade, Backup e Cache), com fundo `--color-bg-primary`, borda `1px solid var(--color-border-light)`, sombra suave (`--shadow-xs` / `--shadow-card`), raio `--border-radius-xl` (`12px`), espaçamento interno `--spacing-6` (`24px`) e hover discreto (`translateY(-2px)`) quando clicáveis.
   - **Tabelas operacionais (particularidade funcional do painel):** enquanto o Site Público exibe catálogos em grades de cartões, as listagens administrativas (CRUDs e Auditoria) utilizam tabelas limpas em `--color-bg-primary`, cabeçalho `--color-bg-secondary`, linhas com hover suave, células alinhadas e paginação inferior padronizada.

5. **Arredondamentos:**
   - **Botões, inputs, campos de busca, seletores, células de ação e itens de navegação (lateral e subabas):** `--border-radius-lg` (`0.5rem` / `8px`).
   - **Cards de métricas, seções de formulário inline, containers de preview e modais:** `--border-radius-xl` (`0.75rem` / `12px`).
   - **Miniaturas de imagem em tabela (`60×60px`):** `--border-radius-md` (`0.375rem` / `6px`).
   - **Selos/badges compactos (status, permissões vinculadas) e botões circulares de ícone:** `--border-radius-full` (`9999px`) ou `--border-radius-md` consistente por família. Sem arredondamentos exagerados em campos ou botões.

6. **Botões:**
   - **Dimensões e consistência:** altura padrão `40px–44px` em barras de ação e formulários (alvo de toque `≥ 44×44px`; variante compacta `sm` `32px` restrita a ações em linha de tabela com espaçamento seguro `gap: var(--spacing-2)`), fonte `--font-size-sm`, peso `medium`/`semibold`, raio `--border-radius-lg` (`8px`).
   - **Hierarquia unificada com o Site Público:**
     - **Primário (`--color-primary-500`):** ação principal da tela (`+ Novo ...`, `Salvar`, `Cadastrar ...`, `Realizar Backup Agora`).
     - **Secundário (`--color-bg-primary` / `--color-bg-secondary` com borda `--color-border-light` e texto `--color-text-primary`):** ações auxiliares e neutras (`Cancelar`, `Exportar CSV`, `Atualizar`, `Escolher arquivo`, `Puxar Dados`, `Editar` em linha e botões de paginação `Anterior`/`Próxima`).
     - **Perigo (`--color-error-500`):** ações destrutivas ou críticas (`Excluir`, `Limpar Cache Redis`, `Sair / Logout`).
   - **Estados:** hover suave, active discreto, `:focus-visible` com anel duplo azul, `loading` (spinner sem alterar largura + texto/estado acessível) e `disabled` (`opacity: var(--opacity-50)`, `cursor: not-allowed`).

7. **Barras de pesquisa, filtros e opções:**
   - **Padronização:** campos de busca em CSS Modules (`crud.module.css` e `AdminSales.module.css`) com ícone de lupa SVG à esquerda, altura `40px–44px`, fundo `--color-bg-primary`, borda `1px solid var(--color-border-light)`, raio `--border-radius-lg` (`8px`), botão interno circular de limpeza quando preenchido e foco com anel duplo azul (`AdminCrudBase.js`, `AdminAudit.js` e `AdminSales.js`).
   - **Organização:** nas telas de CRUD, busca alinhada na barra de cabeçalho à esquerda dos botões `Exportar CSV` e `+ Novo`; na Auditoria, busca acompanhada dos filtros de data/hora (`dd/mm/aaaa hh:mm`) e botões `Atualizar` / `Exportar CSV`, com quebra responsiva (`flex-wrap: wrap`) e retorno automático à página 1 ao filtrar.

8. **Espaçamentos:**
   - **Ritmo espacial (`--spacing-*`, múltiplos de `4px`):** padding da área principal de conteúdo em `--spacing-6` a `--spacing-8` (`24px–32px`; `16px` no mobile); separação entre cabeçalho da seção, formulário/filtros e tabela em `--spacing-5` a `--spacing-6` (`20px–24px`); `gap` entre cartões da Visão Geral e campos de formulário em `--spacing-5` (`20px`); células de tabela com padding `--spacing-3` a `--spacing-4` (`12px–16px`); `gap` entre botões de ação em `--spacing-2` a `--spacing-3` (`8px–12px`).

9. **Transições e fluidez:**
   - **Movimento suave e contido:** transições de cor, fundo e borda em `150ms–200ms` (`--easing-standard`); expansão/recolhimento da barra lateral esquerda, troca entre abas/subabas e abertura de formulários/modais em `200ms–300ms`, sem saltos bruscos de layout; skeletons discretos durante carregamento inicial de tabelas e métricas; continuidade tipográfica e cromática na transição entre `/login`, `/admin` e o Site Público; conformidade obrigatória com `@media (prefers-reduced-motion: reduce)` em `pages/styles/globals.css`.

## 2. Navegação principal (11 abas)

As 11 abas principais seguem a ordem funcional abaixo (exibidas conforme as permissões do cargo do usuário logado):

| # | Aba | Ícone SVG (`AppIcon`) | Função |
|---|---|---|---|
| 1 | Visão Geral | `chart` | Painel de contagens (aba padrão ao entrar) |
| 2 | Posts/Artigos | `fileText` | CRUD de reflexões e estudos + CRUD de categorias (toggle "Posts \| Categorias") |
| 3 | Gestão de Músicas | `music` | CRUD de músicas (Spotify) |
| 4 | Gestão de Vídeos | `video` | CRUD de vídeos (YouTube) |
| 5 | Gestão de Produtos | `package` | CRUD de produtos divulgados por link externo (Mercado Livre, Shopee, Amazon) |
| 6 | Gestão de Vendas | `shoppingBag` | Gestão de pedidos e produtos internos pagos via Mercado Pago (§4.8) |
| 7 | Gestão de Dicas | `lightbulb` | CRUD de dicas |
| 8 | Configuração de Cabeçalho | `palette` | Título, subtítulo e banner do site público |
| 9 | Segurança | `lock` | Integridade, backup, rate limiting, cache |
| 10 | Usuários | `users` | Usuários/admins e cargos |
| 11 | Auditoria | `history` | Histórico global de ações |

> **Gestão de Vendas (§4.8):** vendas internas do Site Público com pagamento pelo Mercado Pago, na **posição 6** da barra lateral esquerda (logo abaixo de `Gestão de Produtos`), dividida em 2 subabas horizontais (**Pedidos | Produtos Internos**) e vinculada à permissão própria **`Gestão de Vendas`** ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md)).

> **Ícones das abas:** todos os itens utilizam **ícones SVG vetoriais** de família única e traço uniforme (`AppIcon` em `components/UI/icons.js`, `24×24`, `strokeWidth="2"`, `aria-hidden="true"`), garantindo nitidez, alinhamento óptico preciso e identificação imediata tanto no modo expandido quanto no modo recolhido ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)).

### 2.1 Mapeamento entre abas (site privado × site público)

A correspondência entre as abas administrativas e suas abas públicas de exibição é a seguinte:

| Site privado — aba administrativa | Site público — aba de exibição |
|---|---|
| Posts/Artigos | Reflexões & Estudos |
| Gestão de Músicas | Músicas |
| Gestão de Vídeos | Vídeos |
| Gestão de Produtos | Produtos Religiosos — Modalidade A (cartões com link externo de marketplace) |
| Gestão de Vendas | Produtos Religiosos — Modalidade B (venda interna) + consulta de compras do visitante |
| Gestão de Dicas | Dicas do Dia |

Esse mapeamento deve ser mantido de forma consistente em toda a documentação. As duas modalidades de Produtos Religiosos estão descritas em `docs/ARQUITETURA_SITE_PUBLICO.md` §3.5.

### 2.2 Particularidade exclusiva do Site Privado — Navegação lateral esquerda

Diferentemente do Site Público (que utiliza navegação horizontal abaixo do banner), o Site Privado adota **exclusivamente** uma **barra de navegação vertical posicionada na lateral esquerda da interface** (`pages/admin.js` + `components/Layout/Sidebar.js`, [ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)), projetada para acomodar as 11 seções operacionais sem quebrar linhas no topo e liberar altura e largura úteis para tabelas e formulários.

1. **Modo recolhido:**
   - Exibe **somente os ícones** correspondentes a cada aba liberada ao usuário (`width` compacta de `72px`).
   - Oculta completamente os nomes/textos das abas e eventuais rótulos auxiliares de seção.
   - Mantém os ícones organizados verticalmente em coluna única centralizada, preservando alinhamento óptico e espaçamento vertical uniforme (`--spacing-1`, alvo clicável `≥ 44×44px` por item).
   - Garante identificação imediata de cada aba por meio de ícones SVG distintos e semânticos (`AppIcon`), `aria-label` com o nome completo da aba e dica visual discreta (`title` nativo em hover).
   - Mantém indicação visual inequívoca da aba atualmente selecionada: fundo em realce suave (`--color-primary-50`), ícone na cor primária (`--color-primary-500`), marcador vertical ativo à esquerda em `--color-primary-500` e `aria-current="page"`.

2. **Modo expandido:**
   - Exibe os **ícones posicionados à esquerda** acompanhados dos **respectivos nomes completos das abas** à direita (`width` confortável de `260px`, `gap: var(--spacing-3)`).
   - Garante alinhamento vertical rigoroso entre todos os ícones e rótulos da lista, sem quebra desordenada em múltiplas linhas (`white-space: nowrap`, `text-overflow: ellipsis`).
   - Preserva a hierarquia visual com tipografia `--font-size-sm` (`14px`), peso `medium` (`500`) e cor `--color-text-secondary` nas abas inativas, hover sutil (`--color-bg-secondary` + `--color-text-primary`) e espaçamento interno confortável (`padding` vertical e horizontal adequados à leitura).
   - Mantém a identificação clara da aba selecionada (fundo `--color-primary-50`, ícone e texto em `--color-primary-500` com peso `semibold` `600` e marcador lateral ativo).

3. **Controle de expansão e recolhimento:**
   - Controle dedicado e sempre visível na estrutura da barra lateral que permite **expandir**, **recolher** e **alternar** a qualquer momento entre os dois modos de visualização (com persistência opcional da preferência do operador em `localStorage`).
   - Acompanha `aria-expanded` refletindo o estado atual, `aria-label` descritivo ("Recolher menu lateral" / "Expandir menu lateral") e indicador de foco duplo azul.
   - Executa a transição de largura e exibição dos rótulos de forma suave e fluida (`200ms–300ms`, `--easing-standard`), sem tremulação de texto e respeitando `prefers-reduced-motion: reduce`.

4. **Comportamento, adaptação do conteúdo e usabilidade:**
   - **Adaptação em desktop (`> 1024px`):** a área principal de conteúdo à direita adapta dinamicamente sua largura útil conforme a barra lateral alterna entre expandida e recolhida, preservando o espaço disponível para tabelas e formulários sem sobreposições, cortes laterais ou deslocamentos bruscos dos componentes internos.
   - **Responsividade em telas menores (`≤ 1024px`):** para preservar todo o espaço horizontal do conteúdo principal, a barra lateral sai do fluxo fixo e opera como gaveta lateral retrátil (drawer) acionada por botão de menu no topo (`≥ 44×44px`), com `overlay` de fundo, modo expandido legível ao abrir e fechamento automático ao selecionar uma aba ou pressionar `Escape`. Em todos os tamanhos de tela e modos, os ícones mantêm proporção (`20px`), contraste e identificação visual consistente.
   - **Escopo exclusivo:** esta estrutura de navegação vertical recolhível na lateral esquerda é **exclusiva do Site Privado** e não deve ser aplicada ao Site Público.

### 2.3 Subabas internas de seção

Subdivisões internas de segundo nível permanecem como controles horizontais enxutos no topo da área de conteúdo da respectiva aba principal (nunca aninhadas como árvore complexa na barra lateral):
- **Posts/Artigos:** controle segmentado **"Posts | Categorias"** (§4.2).
- **Gestão de Vendas:** 2 subabas horizontais — **Pedidos** e **Produtos Internos** (§4.8).
- **Segurança:** 4 subabas horizontais — Verificação de Integridade, Backup do Sistema, Rate Limiting e Cache do Sistema (§5.1).
- **Usuários:** 2 subabas horizontais — Gestão de Usuários e Admins e Gestão de Cargos (§5.2).

## 3. Padrão comum das telas de conteúdo (Posts, Músicas, Vídeos, Produtos, Dicas)

Todas são construídas sobre `AdminCrudBase` (`components/Admin/AdminCrudBase.js`) e seguem o mesmo fluxo operacional e visual:

1. **Cabeçalho da seção:** título `h2` à esquerda ("Gerenciar Posts", "Gestão de Músicas", etc.) + contador "Total: N itens cadastrados" logo abaixo (`--color-text-secondary`).
2. **Barra de ações (à direita, responsiva com `flex-wrap`):** campo de busca "Buscar item..." (com ícone de lupa SVG à esquerda e botão circular interno de limpeza) → botão secundário neutro "Exportar CSV" → botão primário azul "+ Novo ..." (`--color-primary-500`).
3. **Tabela de listagem:** superfície `--color-bg-primary`, raio `--border-radius-lg`, rolagem horizontal segura em telas pequenas (`overflow-x: auto`). Nas 4 abas com curadoria manual (Posts, Músicas, Vídeos e Produtos), a primeira coluna exibe a alça de reordenação por arrastar (`☰`, posições 1-based via `utils/reorder.js`); em Categorias, Dicas, Usuários e Cargos não há coluna `☰`. Seguem-se as colunas específicas e a coluna "Ações" ("Editar" / "Excluir"). Estado vazio centralizado em `--color-text-secondary`.
4. **Formulário de criação/edição:** abre suavemente acima da tabela ao clicar em "+ Novo" ou "Editar", dentro de container `--color-bg-secondary` com borda `--color-border-light` e raio `--border-radius-xl` (`12px`). O botão de abertura alterna para "Cancelar" e o "Exportar CSV" permanece disponível.
5. **Publicação:** checkbox no formulário + selo clicável de alternância rápida na tabela ("Rascunho" em tom âmbar / "Publicado" em tom verde, com ícone SVG `AppIcon`, atualização otimista e reversão em erro). **Apenas registros com status Publicado são exibidos no site público. Registros com status Rascunho permanecem disponíveis no painel administrativo, mas não são exibidos nas abas públicas correspondentes.**
6. **Botão "Puxar Dados"** nos campos de link externo (Spotify em Músicas via `POST /api/admin/fetch-spotify`, YouTube em Vídeos via `POST /api/admin/fetch-youtube`, lojas em Produtos via `POST /api/admin/fetch-ml`): botão secundário padronizado com ícone SVG (`zap` / `clock`, `ExternalDataButton.js`) que importa metadados automaticamente a partir da URL informada, protegido no servidor por `createAdminHandler` (RBAC por aba + rate limit `30 req/min` + timeout de `8s` + auditoria + regras anti-SSRF).

### 3.1 Regras de cadastro e exibição

- **Quantidade ilimitada:** Nas abas **Posts/Artigos**, **Gestão de Músicas**, **Gestão de Vídeos**, **Gestão de Produtos** e **Gestão de Dicas**, **não há limite de registros cadastrados**. É permitido cadastrar quantos registros forem necessários, independentemente de estarem com status **Rascunho** ou **Publicado**.
- **Exibição exclusiva por publicação:** Somente registros com status **Publicado** são exibidos na aba pública correspondente, conforme o mapeamento da seção 2.1. Registros em **Rascunho** não devem ser exibidos no site público.
- **Sem mistura de conteúdos:** Cada aba pública exibe exclusivamente os registros publicados de sua respectiva aba administrativa, sem misturar conteúdos entre diferentes categorias. A exceção é Produtos Religiosos, que reúne na mesma vitrine os produtos de link externo (Gestão de Produtos) e os de venda interna (Gestão de Vendas), sempre identificados como modalidades distintas (`docs/ARQUITETURA_SITE_PUBLICO.md` §3.5).
- **Reflexo da publicação:** Ao alterar um registro de **Rascunho** para **Publicado** (ou vice-versa), essa mudança deve refletir na aba pública correspondente, respeitando as regras acima.

## 4. Detalhe das abas de conteúdo

### 4.1 Visão Geral
- **Título:** "Visão Geral do Sistema".
- **8 cartões interativos** (grade responsiva, clicáveis para navegar à respectiva aba/subaba quando o usuário possui a permissão correspondente) com ícone SVG (`AppIcon`), número grande e rótulo:
  | Cartão | Detalhe exibido |
  |---|---|
  | Artigos | "`N` publicados • `N` rascunhos" |
  | Músicas | idem |
  | Vídeos | idem |
  | Produtos | idem (produtos externos de marketplace, `modality = 'external'`) |
  | Gestão de Vendas | Duas colunas lado a lado separadas por traço vertical: **Pagamento** (`PIX (N)`, `Cartão de crédito (N)`, `Cartão de débito (N)`, `Boleto bancário (N)`) e **Andamento** (`Aguardando pagamento (N)`, `Pago (N)`, `Em separação (N)`, `Enviado (N)`, `Entregue (N)`, `Cancelado (N)`) (ícone `shoppingBag`; navega para a subaba Pedidos; empilhamento vertical das colunas em `≤ 480px`) |
  | Produtos Internos | "`N` publicados • `N` rascunhos" (`modality = 'internal'`, ícone `package`; navega para a subaba Produtos Internos em Gestão de Vendas) |
  | Dicas | "`N` publicados • `N` rascunhos" |
  | Usuários | "Ativos: Hoje (N) • Mês (N) • Ano (N)" |
- **Distribuição de Conteúdo:** 8 barras horizontais por categoria, com cores tokenizadas de contraste AA (`≥ 4,5:1` sobre texto branco): Artigos (`--color-primary-500`), Músicas (`--color-success-700`), Vídeos (`--color-error-600`), Produtos (`--color-warning-700`), Gestão de Vendas (`--color-info-700`), Produtos Internos (`--color-warning-800`), Dicas (`--color-secondary-800`), Usuários (`--color-primary-700`). Mostra o valor dentro da barra quando maior que zero.
- **Nota histórica:** nas capturas iniciais os contadores apareciam zerados (exceto Usuários = 1), situação esclarecida e validada em §8, item 1.

### 4.2 Posts/Artigos
- **Título:** "Gerenciar Posts". Botão: "+ Novo Post".
- **Toggle de visualização (desde 2026-10-27, ADR-0024):** no topo da aba, controle segmentado **"Posts | Categorias"** alterna entre o CRUD de posts e o CRUD de categorias (§4.2.1). Padrão: "Posts".
- **Tabela:** ☰ | ID | Título | Status | Data | Ações. Vazio: "Nenhum post encontrado."
- **Listagem e busca (2026-10-31):** a lista é paginada em **10 itens por página** (`Anterior`/`Próxima`/`Página X de Y`, mesmo padrão de Vídeos) e a busca do cabeçalho é **server-side** em título (`GET /api/admin/posts?search=...`, filtro `ILIKE` antes da contagem e da paginação). O contador do topo mostra o **total do conjunto filtrado** (todas as páginas), não apenas os itens da página; alterar a busca volta para a página 1. Antes, o painel não pedia paginação e a API admin devolvia só a primeira página (10 itens). O "Exportar CSV" continua exportando apenas os itens da página visível (comportamento documentado em §8, item 6).
- **Formulário:**
  | Campo | Obrigatório | Regra/dica |
  |---|---|---|
  | Título | Sim | "Título do post" |
  | Slug (URL amigável) | Sim | "Usado na URL do post. Ex: meusite.com/blog/exemplo-de-slug" |
  | Resumo | Não | até 500 caracteres, contador "0 / 500"; "Aparece na listagem do blog" |
  | Conteúdo | Não | área grande de texto livre ("Conteúdo completo do post...") |
  | Imagem de Capa | Não | URL (`https://...`) ou botão secundário "Upload" (com ícone SVG `upload`) |
  | Categorias | Não | grupo de checkboxes com as categorias cadastradas; "Opcional. Selecione uma ou mais categorias." Sem categorias cadastradas, exibe "Nenhuma categoria cadastrada. Crie na aba \"Categorias\"." |
  | Publicar post imediatamente | — | desmarcado por padrão → "Rascunho"; "Se desmarcado, o post será salvo como rascunho." |
  Botão final: "Salvar".
- **Ligação com o site público:** o Resumo alimenta o cartão de Reflexões & Estudos; a Imagem de Capa é a capa do cartão; o Slug forma a URL da leitura; as Categorias aparecem como chips no cartão público. O campo de Conteúdo opera em área de texto simples (`TextAreaField`, sem editor rico).

### 4.2.1 Categorias (dentro da aba Posts/Artigos)
- **API:** `/api/admin/categories` (CRUD completo; permissão **Posts/Artigos**; mutações invalidam o cache `posts:*`). `GET /api/admin/categories?all=1` devolve a lista completa sem paginação (usado pelo campo de seleção do formulário de post).
- **Listagem e busca (2026-10-31):** a listagem do CRUD é paginada em **10 por página** (`Anterior`/`Próxima`/`Página X de Y`, mesmo padrão de Vídeos) e a busca do cabeçalho é **server-side** em nome/slug (`GET /api/admin/categories?search=...`, filtro `ILIKE` antes da contagem e da paginação). O contador do topo mostra o **total do conjunto filtrado** (todas as páginas); alterar a busca volta para a página 1. Antes, o painel não pedia paginação e a API admin devolvia só a primeira página (10 itens); o `?all=1` (lista completa) continua sendo usado apenas pelo select do formulário de post.
- **Tabela:** ID (60px) | Nome | Slug. Vazio: "Nenhuma categoria cadastrada."
- **Formulário:**
  | Campo | Obrigatório | Regra/dica |
  |---|---|---|
  | Nome | Sim | "Nome da categoria"; ao sair do campo, gera o slug automaticamente (uma vez) se o slug estiver vazio |
  | Slug (URL amigável) | Sim | "Gerado automaticamente a partir do nome; pode ser editado."; apenas minúsculas, números e hífens |
- **Slug duplicado:** a API devolve **409** "Já existe uma categoria com esse slug"; o toast exibe a mensagem e o formulário permanece aberto.
- **Validações que devolvem 400:** `category_ids` com id de categoria inexistente é recusado antes do INSERT (o post não é criado/atualizado); nome sem nenhum caractere alfanumérico é recusado por não gerar slug.
- **Exclusão:** modal padrão de confirmação do painel; os vínculos post↔categoria são removidos em cascata (sem aviso adicional de posts afetados).
- **Decisão:** [ADR-0024](adr/0024-crud-categorias-posts-chips-display-only.md) — CRUD completo escolhido pelo dono; permissão reutilizada (sem permissão nova no RBAC); chips display-only na frente pública (links para arquivo por categoria ficam para evolução futura).

### 4.3 Gestão de Músicas
- **Botão:** "+ Nova Música".
- **Listagem e busca (2026-10-31 / curadoria alinhada em 2026-11-02):** a lista é paginada em **10 itens por página** (`Anterior`/`Próxima`/`Página X de Y`), ordenada pela curadoria manual (`position ASC, id ASC`, espelhando a opção `"Posicionados"` do site público — [ADR-0014](adr/0014-padrao-significa-mais-recentes-e-curadoria-como-posicionados.md)), e a busca do cabeçalho é **server-side** com paginação. O contador do topo mostra o **total do conjunto filtrado** (todas as páginas), não apenas os itens da página; alterar a busca volta para a página 1. Antes de 31/10/2026, o painel não pedia paginação e a API admin devolvia só a primeira página (10 itens): com **16 músicas** no banco, **6 ficavam invisíveis** e o contador mostrava "Total: 10". O "Exportar CSV" exporta apenas os itens da página visível.
- **Tabela:** ☰ | ID | Título | Artista | Spotify | Status | Ações. Vazio: "Nenhuma música cadastrada ainda."
- **Formulário:**
  - Título da Música * ("Nome da música")
  - Nome do Artista * ("Nome do artista")
  - Descrição (até 500 caracteres) — opcional, `TextAreaField` com contador (mesmo padrão de Vídeos)
  - Link do Spotify * (formato `https://open.spotify.com/track/...`) + botão "Puxar Dados" (com ícone SVG `zap`)
  - Publicar música imediatamente (desmarcado → Rascunho)
  - Botão "Cadastrar Música"
- **Relação com o público:** o link Spotify gera o player incorporado e o botão "Ouvir no Spotify". Apenas **tracks** são suportados: o formulário, a API e o "Puxar Dados" (`POST /api/admin/fetch-spotify`, permissão `Gestão de Músicas`, rate limit `30 req/min`, timeout `8s`) recusam link não-track (playlist, álbum, episódio) e domínios arbitrários com validação estrita em `extractSpotifyId` (`lib/media/spotify.js` — apenas `spotify:track:` ou `open.spotify.com`/`spotify.com`), executando requisições externas exclusivamente para URLs canônicas em `https://open.spotify.com` (prevenção de SSRF). Decisão funcional em [ADR-0023](adr/0023-spotify-embed-limitado-a-tracks-com-fallback.md). No site público, URL não-track deixada de versões antigas exibe "Prévia indisponível" em vez de iframe quebrado (ver `docs/ARQUITETURA_SITE_PUBLICO.md` §3.3).

### 4.4 Gestão de Vídeos
- **Botão:** "+ Novo Vídeo".
- **Listagem e busca:** a lista é paginada em **10 itens por página** (`Anterior`/`Próxima`/`Página X de Y`), ordenada pela curadoria manual (`position ASC, id ASC`, espelhando `"Posicionados"` no site público — [ADR-0014](adr/0014-padrao-significa-mais-recentes-e-curadoria-como-posicionados.md) e [ADR-0033](adr/0033-videos-posicionados-indice-e-ordenacao-alfabetica.md)), com busca **server-side** em título/descrição (`GET /api/admin/videos?search=...`).
- **Tabela:** ☰ | ID | Título | YouTube | Status | Ações. Vazio: "Nenhum vídeo cadastrado ainda."
- **Formulário:**
  - Título do Vídeo * ("Nome do vídeo")
  - Descrição (até 500 caracteres)
  - Link do YouTube * (`https://www.youtube.com/watch?v=...`) + botão "Puxar Dados" (com ícone SVG `zap` → `POST /api/admin/fetch-youtube`, permissão `Gestão de Vídeos`, rate limit `30 req/min`, timeout `8s` e consulta restrita ao endpoint fixo `https://www.youtube.com/oembed`)
  - Capa Personalizada (URL ou "Upload"): "Opcional. Se vazio, usará a miniatura padrão do YouTube."
  - Publicar vídeo imediatamente (desmarcado → Rascunho)
  - Botão "Cadastrar Vídeo"
- **Relação com o público:** a descrição aparece sob o título no cartão. O erro "Video unavailable" vem do vídeo em si (removido, privado, bloqueado por direitos autorais ou sem permissão de incorporação), não do formulário.

### 4.5 Gestão de Produtos
- **Finalidade:** gerenciar **exclusivamente** os produtos divulgados por **link externo** de marketplace — **Mercado Livre, Shopee e Amazon** — que levam o visitante ao anúncio na plataforma (Modalidade A de Produtos Religiosos, `docs/ARQUITETURA_SITE_PUBLICO.md` §3.5). A compra acontece no marketplace: esta aba não gerencia vendas internas, pedidos, pagamentos nem o Mercado Pago, e cliques ou direcionamentos aos marketplaces não são vendas do Caminhar. Venda interna é da Gestão de Vendas (§4.8).
- **Botão:** "+ Novo Produto".
- **Tabela:** ☰ | ID | Status | Imagem | Produto | Valor | Link | Ações. Vazio: "Nenhum produto cadastrado. Comece adicionando um!"
- **Listagem e busca (2026-10-31; filtro e isolamento estrito de modalidade consolidados em 2026-11-21 e 2026-11-26):** a lista é paginada em **10 itens por página** (`Anterior`/`Próxima`/`Página X de Y`, mesmo padrão de Vídeos), ordenada pela curadoria manual (`position ASC, id ASC`, espelhando `"Posicionados"` na vitrine pública), e a rota `/api/products` aplica isolamento estrito à modalidade externa (`modality = 'external'`) em listagem administrativa (recusando `modality != 'external'` com `400`), criação, edição, exclusão e reordenação, mantendo paridade com o cartão **Produtos** da Visão Geral e sem tocar em registros de `Produtos Internos` (§4.8 e [ADR-0044](adr/0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md)). O contador do topo mostra o **total do conjunto filtrado** (todas as páginas), não apenas os itens da página; alterar a busca volta para a página 1. Antes, a API admin devolvia só a primeira página (10 itens) e ignorava `search`: o 11º produto ficava invisível e a busca parecia não filtrar.
- **Formulário:**
  - Nome do Produto * (ex.: "Bíblia de Estudo")
  - Valor * (ex.: "R$ 89,90") — aceita "R$ 89,90", "89,90" ou "89.90"; a API normaliza e grava como número (`NUMERIC(10,2)` desde a migration 019 — ADR-0027). **Preço zero é recusado** ("Valor deve ser maior que zero"): preço ausente não pode virar R$ 0,00 na vitrine. O filtro Mín/Máx do site público compara **número**, não texto. Na edição, o campo exibe o valor no formato pt-BR.
  - Imagens do Produto * — upload pelo botão "Adicionar imagem" (preview com remoção) **ou** colar URLs, uma por linha; a primeira imagem é a capa e as demais formam o carrossel.
  - Descrição ("Detalhes sobre o produto...")
  - Categoria (ex.: "livros", "terços"; vazio vira "geral") — alimenta o filtro de categoria da vitrine.
  - Link do Produto * (obrigatório no schema e no formulário — ADR-0037, ver `docs/ARQUITETURA_SITE_PUBLICO.md` §7, item 22) + botão secundário "Puxar Dados" (com ícone SVG `zap` → `POST /api/admin/fetch-ml`, permissão `Gestão de Produtos`, rate limit `30 req/min`, timeout `8s`) — aceita links da **Amazon, Mercado Livre e Shopee** e preenche nome, imagem e descrição lendo as meta tags da página. **Segurança anti-SSRF:** `detectStore` exige HTTP/HTTPS e bloqueia hosts locais, loopback (`127.0.0.0/8`, `::1`, `localhost`), metadados de nuvem/link-local (`169.254.0.0/16`, `fe80::/10`) e redes privadas (`10/8`, `172.16/12`, `192.168/16`, `fc00::/7`); além disso, o scraping HTML (`scrapeFromHtml`) é restrito aos domínios oficiais das três lojas (`trustedHost: true`), executa requisições manuais sem seguir redirecionamentos cegamente (`redirect: 'manual'`, limite `MAX_REDIRECTS = 3` com revalidação de protocolo/host confiável a cada salto) e limita a leitura do corpo HTML a `2 MB` (`MAX_HTML_BYTES`), enquanto URLs públicas externas com código `MLB` consultam exclusivamente a API oficial `api.mercadolibre.com`. **O preço não é importado do Mercado Livre**: o botão deixa o campo vazio e avisa para digitar o valor. Motivo (confirmado em 29/10/2026): desde abr/2025 a API do ML exige token OAuth — sem credencial, `/items` responde 403 e `/products` 401, e o preview servido ao robô de link-preview (`og:image`) traz **apenas a primeira imagem** e não traz preço. Com `ML_ACCESS_TOKEN` configurado no ambiente, a rota consulta `/items/{wid}` (ou `/products/{wid}`) e passa a trazer preço e o carrossel completo de imagens. Amazon e Shopee também podem falhar por anti-bot (preenchimento manual nesse caso).
  - Produto Publicado — **desmarcado por padrão** desde 29/10/2026 (ADR-0029: todo conteúdo nasce rascunho); marcar publica o produto na vitrine (selo "Publicado"). "Desmarque para transformar o produto em um Rascunho (ocultar da vitrine pública)."
  - Botão "Salvar Produto"
- **Regra única de nascimento (ADR-0029, 29/10/2026):** todos os tipos de conteúdo — Posts, Músicas, Vídeos, Produtos e Dicas — nascem como **rascunho** (`DEFAULT false` no banco; toggle dos formulários desmarcado). Nada é publicado sem ação consciente do operador.
- **Fluxo definido em 2026-10-28/29** (após análise aprovada pelo dono): cadastro → validação Zod no cliente e na API (paridade: nome, imagem, preço > 0 e link de marketplace obrigatórios — ADR-0037) → gravação normalizada → invalidação do cache `products:*` → auditoria. A vitrine pública filtra por busca, faixa de preço e categoria, ordena no servidor, exibe o preço formatado (`R$ 149,90`) e o aviso de afiliados no rodapé.

### 4.6 Gestão de Dicas
- **Título:** "Gestão de Dicas". Botões: "Exportar CSV" e "+ Novo" (padrão §3, igual às demais telas de conteúdo). O CSV traz o **conteúdo integral** da dica (a coluna "Conteúdo" da tabela trunca a 80 caracteres apenas para exibição).
- **Listagem, busca e API (2026-10-31; `DELETE` endurecido em 2026-11-22):** a lista é paginada em **10 itens por página** (`Anterior`/`Próxima`/`Página X de Y`) e a busca do cabeçalho é **server-side** em nome/conteúdo (`GET /api/admin/dicas?search=...`). Antes, o GET admin ignorava `search`, `page` e `limit` (listagem completa), de modo que a busca digitada não filtrava os resultados. O contador do topo mostra o **total do conjunto filtrado** (todas as páginas); alterar a busca volta para a página 1. O "Exportar CSV" exporta apenas os itens da página visível. A rota `/api/admin/dicas` usa `createAdminHandler` com permissão `Gestão de Dicas`, rate limit `30 req/min` em mutações e exige `id` obrigatório também no `DELETE` (aceitando `req.body.id` ou `req.query.id` e recusando com `400` quando ausente para garantir auditoria íntegra).
- **Tabela:** ID | Nome | Conteúdo | Status | Ações (sem coluna ☰). Vazio: "Nenhum item cadastrado ainda."
- **Formulário (2 colunas):**
  - Nome da Dica * (ex.: "Mensagem de fé")
  - Conteúdo da Mensagem * ("Digite a mensagem inspiradora...")
  - Status de Publicação — desmarcado por padrão desde 29/10/2026 (ADR-0029); "Ative para exibir esta dica no site público."
  - Botão "Salvar"
- **Relação com o público:** "Nome da Dica" é o autor/fonte em negrito e "Conteúdo" é o texto entre aspas no bloco "Dicas do Dia" (ex.: a dica de teste "Teste 10").

### 4.7 Configuração de Cabeçalho
- **Campos:**
  - Título da Página (valor canônico em `docs/ARQUITETURA_SITE_PUBLICO.md` §1 e §2)
  - Subtítulo (valor canônico em `docs/ARQUITETURA_SITE_PUBLICO.md` §1 e §2)
  - Imagem Principal (`1100×320`) — botão em pt-BR "Escolher arquivo" (`aria-live="polite"` anunciando o arquivo selecionado ou "Nenhum arquivo escolhido", ver §8, item 9; limite de 10 MB no cliente). Ao selecionar um arquivo, abre ferramenta de recorte interativo (`Cropper` na proporção `1100/320` com controle de Zoom + "Recortar & Confirmar"), seguida de redimensionamento/otimização automática em WebP e resumo de tamanho original, otimizado e economia percentual.
- **Botões e segurança das APIs (`/api/upload-image` e `/api/settings`):**
  - "Atualizar Imagem" envia a imagem recortada para **`POST /api/upload-image`**: protegida por `withAuth`, aplica rate limit de `30 req/min` (`api:admin:upload-image`), exige via `checkRolePermission` permissão compatível de mídia/conteúdo (`Posts/Artigos`, `Gestão de Vídeos`, `Gestão de Produtos`, `Gestão de Vendas` ou `Configuração de Cabeçalho`) e, especificamente para `uploadType = 'setting_home_image'`, exige a permissão **`Configuração de Cabeçalho`** antes de gravar o arquivo (removendo o temporário com `safeUnlink` se negado com `403`), valida tamanho `≤ 5 MB`, MIME, magic bytes e dimensões `≤ 1920×1920px` via `sharp`, grava com UUID fora de `public/`, invalida `settings:*` e registra auditoria (`ATUALIZAR IMAGEM CABEÇALHO` / `UPLOAD IMAGEM`).
  - "Cancelar" descarta a seleção/recorte em andamento.
  - "Salvar Configurações" grava `site_title` e `site_subtitle` em **`PUT /api/settings`**: tanto `POST` quanto `PUT /api/settings` exigem JWT (`withAuth`), permissão **`Configuração de Cabeçalho`** via `checkRolePermission`, rate limit de `30 req/min` (`api:admin:settings`), validação Zod (proibindo `site_title`/`site_subtitle` vazios), invalidação de cache e auditoria (`CRIAR CONFIGURAÇÃO` / `ATUALIZAR CONFIGURAÇÃO`). A leitura unitária autenticada (`GET /api/settings?key=`) exige JWT com cargo `admin` ou permissão explícita `Configuração de Cabeçalho` (`checkRolePermission`, sem bypass hardcoded de outros cargos), emite `Cache-Control: no-store, private` e utiliza `Object.hasOwn(DEFAULT_VALUES, key)`.
- **Visualização:** bloco de prévia ao vivo exibindo título, subtítulo e a imagem principal (nova seleção ou banner atual salvo em `home_image_url`).
- **Relação com o público:** controla o cabeçalho e o banner que aparecem em todas as abas do site (e `site_title` no SEO do blog — ADR-0032). O cabeçalho da home pública aplica caixa alta ao título via CSS (`text-transform: uppercase` em `Home.module.css`).

### 4.8 Gestão de Vendas
- **Estado:** implementada em 2026-11-08 ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md)) e endurecida em 2026-11-26 ([ADR-0044](adr/0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md)) na posição 6 da barra lateral (`pages/admin.js`, `components/Admin/AdminSales.js`), com rotas administrativas `/api/admin/orders` e `/api/admin/internal-products` padronizadas via `createAdminHandler` e protegidas pela permissão `Gestão de Vendas` (`GET /api/admin/orders` com rate limit `60 req/min` e `search ≤ 200` chars; `PUT` com `30 req/min`, trava contra reabertura de pedido `cancelled` → `HTTP 409` e invalidação de `products:*` ao restaurar estoque), tabelas `orders`, `customers` e `payment_webhook_events`, e integração com o Mercado Pago.
- **Finalidade:** gerenciar o **fluxo comercial interno** do projeto — as vendas feitas pelo próprio Site Público com os produtos oferecidos para compra direta na aba Produtos Religiosos (Modalidade B, `docs/ARQUITETURA_SITE_PUBLICO.md` §3.5).
- **Escopo definido pelo dono:**
  - cadastros relacionados às vendas internas — inclusive os produtos oferecidos para compra direta, já que a Gestão de Produtos é exclusiva de links externos (§4.5);
  - consulta e gerenciamento das vendas realizadas pelo Site Público;
  - acompanhamento das informações dos pedidos e da situação dos pagamentos;
  - gerenciamento dos recebimentos por PIX, cartão de débito, cartão de crédito e boleto;
  - integração com o **Mercado Pago** para processar e acompanhar os pagamentos.
- **Fora do escopo:** compras feitas no Mercado Livre, na Shopee ou na Amazon e os cliques ou direcionamentos para essas plataformas (Modalidade A). Nunca misturá-los com os pedidos internos.
- **Relação com o público:** os pedidos gerenciados aqui são os mesmos que o comprador consulta na sua conta (`docs/ARQUITETURA_SITE_PUBLICO.md` §5.1).
- **Comportamento e estrutura definidos pelo dono (2026-11-08; evoluído em 2026-11-26):**
  - **Posição e permissão:** **posição 6** na barra lateral esquerda (logo abaixo de `Gestão de Produtos`), com permissão própria **`Gestão de Vendas`** em `lib/domain/permissions.js` e na Gestão de Cargos (§6 e §9).
  - **Subaba 1 — "Pedidos":** listagem paginada (10 itens por página), busca server-side (`≤ 200` chars) com ícone de lupa SVG (`AppIcon name="search"`) e botão `"Limpar busca"` (`AppIcon name="close"`), filtros por status de pagamento (`PAYMENT_STATUS_OPTIONS` com todas as 8 opções no `<select>`: `Aprovado`, `Aguardando pagamento`, `Em análise`, `Autorizado`, `Recusado`, `Cancelado`, `Reembolsado`, `Contestado`, correspondendo integralmente aos selos individuais da tabela), status do pedido e meio de pagamento (PIX, Cartão de débito, Cartão de crédito, Boleto bancário — exibidos em pt-BR na tabela e no modal), pré-carregamento silencioso da contagem da subaba `Pedidos` ao abrir diretamente em `Produtos Internos` via atalho da Visão Geral, botão **"Sincronizar MP"** (`GET /api/admin/orders?sync=1`, forçando consulta sem cooldown) e reconciliação automática com cooldown em memória (`15s`) junto ao Mercado Pago ([ADR-0041](adr/0041-active-payment-reconciliation-and-webhook-fallback.md)), botão **"Expirar vencidos"** (`PUT /api/admin/orders` com `{ action: 'expire_abandoned' }`, também disponível via CLI/cron `npm run orders:expire` com reconciliação prévia anti-falso-cancelamento e devolução única de estoque — [ADR-0045](adr/0045-mercadopago-refund-expiration-debit-flag-and-go-live.md)), exportação CSV (incluindo forma de pagamento em pt-BR, `ID Mercado Pago` e `Data do Pedido`) e modal detalhado do pedido (comprador vinculado à tabela `customers`, endereço de entrega, item e quantidade, frete/total, forma e status do pagamento, meio real processado pelo Mercado Pago via `formatGatewayPaymentDetail` — ex.: `Pré-pago — Elo`, `status_detail`, identificador de ordem e transação do Mercado Pago, alerta visual em caso de `needs_manual_refund`, checkbox **opt-in** explícito **"Solicitar estorno automático no Mercado Pago (Orders API)"** para cancelar/estornar via `POST /v1/orders/{id}/refund` com `payment_status = 'refunded'`, e bloqueio de alteração de situação para pedidos já cancelados mantendo o rastreio — e eventual estorno pendente de pedido aprovado — operáveis).
  - **Subaba 2 — "Produtos Internos":** CRUD completo dos produtos de venda direta (Modalidade B), construído sobre `AdminCrudBase` (§3) e isolado estritamente em `modality = 'internal'` em listagem, criação, edição, exclusão e reordenação (`PUT`/`DELETE`/`reorder`), com curadoria por posição (`☰`, 1-based), nome *, valor * (`> 0`), imagens *, descrição, categoria, **estoque disponível** *, **configuração de frete** (grátis, valor fixo por produto ou calculado) e status `Rascunho` / `Publicado` (nascendo rascunho — ADR-0029). Na vitrine pública, esses produtos exibem o selo `"Venda direta"` e o botão **"Comprar"** (ou estado esgotado quando estoque = `0`).
  - **Dois status independentes por venda:**
    - **Status do Pagamento** (sincronizado com o Mercado Pago via Checkout Transparente, Webhook, estorno explícito no `/admin` e reconciliação ativa): `Pendente`, `Em análise`, `Autorizado`, `Aprovado`, `Recusado`, `Cancelado`, `Reembolsado`, `Contestado`.
    - **Status do Pedido / Entrega** (gerenciado pelo operador): `Aguardando pagamento`, `Pago`, `Em separação`, `Enviado` (com campo para código de rastreio), `Entregue`, `Cancelado`.
  - **Auditoria:** toda criação, edição, exclusão ou reordenação de produto interno, sincronização manual com o Mercado Pago (`SINCRONIZAR PEDIDOS MP`), expiração automática/manual de pedidos vencidos (`EXPIRAR PEDIDOS ABANDONADOS`), estorno integrado (`ESTORNAR E CANCELAR PEDIDO`) e atualização operacional de pedido (`ATUALIZAR PEDIDO`) gera registro em `activity_logs` com identificador real (§5.3 e §9).

## 5. Segurança, Usuários e Auditoria

### 5.1 Segurança — subabas
Barra interna horizontal com 4 subabas e ícones SVG vetoriais (`AppIcon`): `shield` Verificação de Integridade | `database` Backup do Sistema | `lock` Rate Limiting | `zap` Cache do Sistema.

**Verificação de Integridade** (`GET /api/admin/integrity` — `createAdminHandler` com permissão `Segurança` e rate limit `30 req/min`, usando `getRedisInstance()`, `fs.promises`, `getAvailableBackups` e mensagens fixas em pt-BR sem expor `error.message` ao cliente; botão secundário "Atualizar" com ícone `refresh`; faixa verde "Sistema Saudável" com ícone `checkCircle`):
| Componente | Dados mostrados (valores observados) |
|---|---|
| Banco de Dados | Status Conectado; Latência 0 ms; Tamanho 9.3 MB; Conexões 5 |
| Cache/Redis | Status Conectado; Tipo Upstash Redis |
| Armazenamento | Arquivos 0; Tamanho 0 B |

**Backup do Sistema** (`GET`/`POST /api/admin/backups` — `createAdminHandler` com permissão `Segurança` e rate limit `10 req/min` em mutações):
- Texto: backups automáticos diários; backup manual possível.
- "Último Backup Realizado": nome do arquivo `.sql.gz.enc`, data extraída do próprio nome de criação do backup (`getAvailableBackups` — divergência histórica de `mtime` corrigida em 2026-10-27, ver §8, item 3) e tamanho em KB no formato pt-BR.
- Botão primário "Realizar Backup Agora" (com ícone SVG `download`; gera registro de auditoria `CRIAR BACKUP`).

**Rate Limiting** (`GET`/`POST`/`DELETE /api/admin/rate-limit` — `createAdminHandler` com permissão `Segurança`, rate limit `30 req/min` em mutações, cliente Redis compartilhado via `getRedisInstance()`, `?type=current_ip` resolvido via `getClientIP(req)` respeitando `TRUST_PROXY`, varredura paginada `redisScan`, cache de 15s, filtragem/deduplicação da whitelist na listagem de bloqueados, escape anti-CSV injection em `export_csv`, remoção por padrão de chave `rate_limit:<endpoint>:<ip>`, registro de auditoria nas mutações e integração do set `rate_limit:whitelist` em `checkRateLimit` no pipeline do Redis; diagnóstico auxiliar de topologia em `GET /api/ip-diagnostico` com `requireAdmin: true` e rate limit): botão secundário "Atualizar" (ícone `refresh`); subfiltros com ícones SVG "Bloqueados (0)" (`lock`), "Whitelist (0)" (`checkCircle`), "Auditoria" (`history`). Vazio: "Nenhum IP bloqueado no momento. Todas as requisições estão dentro dos limites configurados." Rodapé: "Atualização automática a cada 15s".

**Cache do Sistema** (`GET`/`POST`/`DELETE /api/admin/cache` — `createAdminHandler` com `requireAdmin: true`, restrito exclusivamente ao cargo `admin` por executar `FLUSHDB` global com confirmação `{ confirm: true }`, respondendo `HTTP 503` sem expor `error.message` se `clearAllCache` retornar `{ success: false }`, rate limit `10 req/min` e auditoria `LIMPAR CACHE`): explica que limpar o cache força buscar dados novos do banco ("use se as alterações não estiverem aparecendo no site"). Botão destrutivo vermelho "Limpar Cache Redis". Status: "Redis Conectado" (com ícone `checkCircle`), Erros 0, Fallbacks 0, Tamanho Local 0 entradas, Última Falha Nenhuma.

> **Rota auxiliar `/api/status`:** `?mode=health` permanece público e enxuto (`{ status: 'ok' }` — ADR-0017); sem `?mode=health`, retorna o diagnóstico do sistema exigindo JWT válido (`getAuthToken` + `verifyToken`), nunca expondo `error.message` cru do driver em falhas de banco.

### 5.2 Usuários — subabas
**Gestão de Usuários e Admins:**
- **Finalidade:** é onde se controlam os usuários e as senhas com acesso ao Painel Administrativo. Cada usuário é vinculado a um cargo, e é o cargo que define o que ele pode usar.
- Botão "+ Novo Usuário"; "Total: N usuário(s) cadastrado(s)".
- Tabela: ID | Usuário | Cargo (selo) | Último Login (tempo relativo, ex. "há 7 minutos") | Ações ("Editar", "Excluir").
- Registro raiz: ID 1, `admin`, cargo `admin`.
- **Usuário `admin` (implementado — ver §8, item 8 e §9):** é o administrador raiz. Nasce e permanece vinculado ao cargo `admin`, e não pode ser excluído, renomeado nem ter seu cargo alterado (trava na API e ocultação do botão "Excluir" na tabela).
- Formulário: Nome de Usuário / E-mail * (ex.: "novo.admin"); Senha (política unificada em `lib/auth/password-policy.js`, [ADR-0031](adr/0031-password-policy-12-complexity-shared-module.md), ver §8, item 7: **mínimo de 12 caracteres**, com letra maiúscula, minúscula e número; armazenada com hash seguro; em branco na edição mantém a senha atual); Cargo / Permissão (lista "Selecione um cargo", obrigatória — "O cargo define os níveis de acesso deste usuário no sistema"); botão "Salvar".

**Gestão de Cargos:**
- **Finalidade:** cada cargo reúne as permissões que liberam o acesso às ferramentas do Painel Administrativo. As permissões são as próprias abas do painel (seção 6): o que o cargo não listar, o usuário não vê.
- Título "Gestão de Cargos e Permissões"; botão "+ Novo Cargo"; "Total: N cargo(s) cadastrado(s)".
- Tabela: ID | Nome do Cargo | Permissões Vinculadas (etiquetas azuis) | Ações (Editar/Excluir).
- Registro raiz: ID 3, `admin`, com as 11 permissões.
- **Cargo `admin` (implementado — ver §8, item 8 e §9):** é o único cargo que vem habilitado por padrão com todas as permissões existentes (as 11 da seção 6) e não pode ser excluído nem renomeado.
- Formulário: Nome do Cargo * (ex.: "Editor de Conteúdo") + 11 caixas de permissão (pelo menos uma é obrigatória): Visão Geral, Posts/Artigos, Gestão de Músicas, Gestão de Vídeos, Gestão de Produtos, Gestão de Vendas, Gestão de Dicas, Configuração de Cabeçalho, Segurança, Usuários, Auditoria. Botão "Salvar".
- **APIs (`/api/admin/users` e `/api/admin/roles`):** ambas usam `createAdminHandler` com permissão `['Segurança', 'Usuários']` e rate limit `30 req/min` em mutações, validam IDs positivos (`parsePositiveInt`) e protegem a conta `admin` e o cargo `admin` contra exclusão ou renomeação; `/api/admin/users` verifica unicidade case-insensitive (`LOWER(username)`), valida existência do cargo (`roleExists`) e responde `404` antes de gravar auditoria caso o alvo do `PUT` não exista; `/api/admin/roles` valida as permissões contra `permissionsList` (`lib/domain/permissions.js`) usando apenas payload validado no `PUT`.
- A permissão "Gestão de Dicas" corresponde à aba administrativa "Gestão de Dicas", cujos registros publicados alimentam o bloco "Dicas do Dia" no site público ([ADR-0034](adr/0034-standardize-admin-gestao-de-dicas-and-public-dicas-do-dia.md)).
- O ID 3 indica que os cargos 1 e 2 já existiram e foram removidos (a auditoria mostra a exclusão do cargo `user`).

### 5.3 Auditoria
- **Título:** "Histórico Global de Auditoria".
- **Filtros:** campo de busca textual "Buscar ações, usuários ou detalhes...", campos de período inicial e final em formato pt-BR com máscara `dd/mm/aaaa hh:mm` (`DateTimeBRField`, ver §8, item 9), botão "Exportar CSV" e botão "Atualizar".
- **Tabela rolável com cabeçalho fixo (`sticky`) e paginação:** colunas Data/Hora | Usuário | Ação Executada | Detalhes; paginada em **50 registros por página** (`Anterior | Página X de Y | Próxima` quando há mais de uma página).
- **Registros históricos observados nas capturas iniciais (20/10/2026):**
  | Hora | Usuário | Ação | Detalhes |
  |---|---|---|---|
  | 17:16:44 | admin | EXCLUIR CARGO | Removeu o cargo: user |
  | 17:13:10 | admin | EXCLUIR DICA | Removeu a dica: Teste 10 |
  | 17:13:05 até 17:12:56 | admin | EXCLUIR VÍDEO (6 registros) | Removeu o vídeo: undefined *(bug corrigido em 2026-10-21 — ver §8, item 2)* |
- **Padrão de ação:** `VERBO + OBJETO` em caixa alta (ex.: `CRIAR POST`, `ATUALIZAR PRODUTO`, `REORDENAR VÍDEOS`, `EXCLUIR CARGO`), sempre acompanhado de título/identificador real nos detalhes.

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
| Posts/Artigos | Reflexões & Estudos | Somente registros **publicados** aparecem em cartões/páginas da aba Reflexões & Estudos. Registros em **Rascunho** não são exibidos. |
| Gestão de Músicas | Músicas | Somente registros **publicados** aparecem na grade da aba Músicas. Registros em **Rascunho** não são exibidos. |
| Gestão de Vídeos | Vídeos | Somente registros **publicados** aparecem na grade da aba Vídeos. Registros em **Rascunho** não são exibidos. |
| Gestão de Produtos | Produtos Religiosos (Modalidade A) | Somente registros **publicados** aparecem na vitrine da aba Produtos Religiosos, como cartões com botão **"Link para `<site>`"** para Mercado Livre, Shopee ou Amazon. Registros em **Rascunho** não são exibidos. |
| Gestão de Vendas | Produtos Religiosos (Modalidade B) e conta do visitante | Produtos de venda interna com botão "Comprar" e pagamento pelo Mercado Pago; os pedidos resultantes são gerenciados no painel e consultados pelo comprador na sua conta (`docs/ARQUITETURA_SITE_PUBLICO.md` §3.5 e §5.1). |
| Gestão de Dicas | Dicas do Dia | Somente registros **publicados** aparecem no bloco "Dicas do Dia" no fim de todas as abas. Registros em **Rascunho** não são exibidos. |
| Configuração de Cabeçalho | Todas as abas públicas | Título, subtítulo e banner 1100×320 de todas as abas |
| Cache do Sistema | Todas as abas públicas | Se uma alteração não aparecer no site, limpar o cache Redis |

**Regras gerais de exibição:**
- Não há limite de quantidade de registros cadastrados nas cinco abas administrativas de conteúdo acima (Posts/Artigos, Gestão de Músicas, Gestão de Vídeos, Gestão de Produtos e Gestão de Dicas), seja o status **Rascunho** ou **Publicado**.
- A quantidade de registros **publicados** exibidos no site público não está sujeita a um limite definido por essas regras — são exibidos todos os registros com status **Publicado** de cada respectiva aba.
- Cada aba pública apresenta exclusivamente os registros publicados de sua aba administrativa correspondente, sem mistura de conteúdos entre categorias diferentes (exceção controlada: Produtos Religiosos, §3.1).

A aba pública "Em Desenvolvimento" não tem gestão no painel.

## 8. Estado atual e inconsistências

**Bugs — corrigir no código**

| # | Item | Status |
|---|---|---|
| 2 | **Log de vídeos:** campo "undefined" nos registros de EXCLUIR VÍDEO. | **corrigido em 2026-10-21** — o log grava o título do vídeo excluído (`deletedVideo.titulo`, `pages/api/admin/videos.js:109`). |
| 3 | **Data do backup:** nome do arquivo (2026-05-22) divergia da data exibida (02/10/2026). | **corrigido em 2026-10-27** — a API `/api/admin/backups` passou a reutilizar a listagem do `scripts/backup.js` (`getAvailableBackups`), ordenada pela data de criação gravada no próprio nome do arquivo; o mtime (que cópias do diretório reescrevem) deixou de ser usado |
| 8 | **Exclusão do admin:** o botão "Excluir" existia no usuário `admin` e no cargo `admin`, e a API não tinha trava — a de usuário só impedia excluir a própria conta logada (`pages/api/admin/users.js`), e a de cargo não verificava nada (`pages/api/admin/roles.js`). | **corrigido em 2026-10-21** — a API recusa com 400 nomeado: excluir o usuário administrador (`process.env.ADMIN_USERNAME`, default `admin`), trocar o cargo dele para não-`admin` e excluir o cargo `admin`; o painel não renderiza mais o botão "Excluir" nas linhas protegidas (`canDelete` em `CrudTable`, repassado por `AdminUsersTab`/`AdminRolesTab`). Detalhes em `docs/PENDENCIAS_seguranca-rotas-api.md` (S10). |
| 9 | **Formatos regionais:** campos de data em mm/dd/yyyy e botão de arquivo em inglês, diferentes do pt-BR do restante. | **corrigido em 2026-10-27** — o upload do banner usa botão "Escolher arquivo" em pt-BR (input nativo oculto); os filtros de período da Auditoria usam campo com máscara dd/mm/aaaa hh:mm (`components/Admin/fields/DateTimeBRField.js`) no lugar do `datetime-local` nativo; valores exibidos (KB, economia, `R$`) usam separador decimal pt-BR. O campo de edição de preço mantém o formato de dado original. A revisão do checklist (27/10) acrescentou nomes acessíveis aos novos controles (`htmlFor`/`aria-label`), `aria-live` no nome do arquivo selecionado, mensagem de erro inline com `aria-invalid` no campo de data e foco `:focus-visible` tokenizado no botão e no campo |
| 11 | **Reordenação de posts sempre falhava:** o helper enviava `position = 0` (0-based) e o schema exige posição positiva → HTTP 400 e a curadoria nunca persistia. | **corrigido em 2026-10-21** — `utils/reorder.js` passou a enviar posições 1-based. |
| 12 | **Reordenação de produtos inexistente:** o painel chamava `PUT /api/products` com `action: "reorder"`, mas a rota pública não tratava essa ação → HTTP 400. | **corrigido em 2026-10-21** — branch de reordenação adicionado em `pages/api/products.js`, com invalidação de cache e registro de Auditoria. |
| 13 | **Reordenação sem registro de Auditoria:** reordenar posts, músicas ou vídeos não gerava registro na Auditoria, contra a regra de §9 ("toda ação de … configurar deve gerar um registro"); o reorder de vídeos ainda não validava `id`/`position`. | **corrigido em 2026-10-21** — os três endpoints registram a ação com identificador real; vídeos passaram a validar o payload. |
| 14 | **"Puxar Dados" do Mercado Livre falhava com HTTP 500 e mensagem falsa ("anúncio inativo ou link inválido").** A API do ML deixou de ser pública em abr/2025 (403 `PA_UNAUTHORIZED_RESULT_FROM_POLICIES` sem token) e o fallback de scraping era desviado para o muro anti-bot `/gz/account-verification`, que não tem meta tags. | **corrigido em 2026-10-29 (ADR-0028)** — a rota só consulta a API quando existe `ML_ACCESS_TOKEN`; sem token lê o preview da página (nome, imagem, descrição) com UA de link-preview; bloqueio anti-bot devolve **422** e "não consegui ler" devolve **502**, ambos com orientação de preenchimento manual; o `wid` do fragmento `#` é reconhecido e links com `MLBU` (user product) não são mais recusados. O preço não vem no preview e é digitado pelo operador; preço zero passou a ser recusado. Corrigido também o preço cru na vitrine (`formatted_price`), o `published` ignorado na criação e o **log de criação que usava a variável livre `name`** (em produção lançava `ReferenceError` depois do INSERT e o operador recebia 500 com o produto já gravado). |
| 15 | **Salvar produto com o campo Categoria vazio dava "Bad Request"** — o formulário sempre envia `category: ''` (valor inicial do campo), e o schema da API exigia `min(1)` quando a chave existia (`.optional()` só tolera chave ausente). Só apareceu depois do conserto do "Puxar Dados", porque antes o fluxo não chegava ao Salvar; os testes não pegaram porque o POST de teste não enviava `category`. O toast, além disso, mostrava só "Bad Request" (o hook preferia `data.error` a `data.message`) e não indicava o campo culpado. | **corrigido em 2026-10-29** — categoria vazia vira `undefined` no schema (create aplica o default `geral` prometido no §4.5; update pula o campo em vez de gravar string vazia); o hook compartilhado (`useAdminCrud`) passou a preferir a mensagem humana da API no toast e a propagar os erros de campo para o formulário (campo em vermelho + "Verifique os campos em vermelho no formulário"). Paridade: `category` entrou no schema Zod do cliente. |
| 22 | **Erro ao trocar de área no `/admin` após inatividade prolongada:** após 1 hora sem interação, o JWT (`maxAge: 3600`) expirava enquanto a SPA permanecia montada em `/admin`; ao clicar em outra aba ou disparar ações, as APIs respondiam HTTP `401` e a maioria das telas exibia erro/toast cru (ou sucesso falso em `Configuração de Cabeçalho`) sem retornar ao login. | **corrigido em 2026-11-21 (ADR-0043)** — adicionado monitoramento de inatividade de 1 hora em `pages/admin.js` (`hooks/useAdminInactivityTimeout.js`, `utils/adminSession.js`) com logout e redirecionamento automático para `/login?next=/admin&reason=inactivity`, renovação silenciosa em uso ativo (`POST /api/auth/refresh`), validação imediata na troca de abas/subabas, tratamento unificado de HTTP `401` nos hooks e componentes do painel para `/login?next=/admin&reason=expired` e banner informativo em `pages/login.js`. |
| 25 | **Normalização e paridade de `Categoria` entre Gestão de Produtos e Produtos Internos:** registros com `category = null` falhavam na validação Zod do cliente ao editar (`mapItemToFormData` repassava `null`), faltava limite `max(100)` alinhado a `VARCHAR(100)` no cliente e nas APIs (`/api/products` e `/api/admin/internal-products`), múltiplos espaços internos não eram colapsados e `AdminSales.js` não exibia o `hint` orientativo do campo `Categoria`. | **corrigido e validado na CI em 2026-11-29 (`e5c8bc6a`)** — adicionada `normalizeProductCategory()` em `lib/api/utils.js` (compartilhada com domínio e APIs de ambas as modalidades), limite `max(100)` e tolerância a `null` nos schemas Zod, `category: item.category ?? ''` no `mapItemToFormData` de `AdminProducts.js` e `AdminSales.js`, e `hint` alinhado em Produtos Internos (validado na CI em `29/11/2026`: `#206`/`46323857197`, `#191`/`46323857139` e `#200`/`46323857047`, todos `success`, `0` falhas ativas). |

**A confirmar**

| # | Item | Status |
|---|---|---|
| 1 | **Painel vazio, site público com conteúdo:** nas capturas do site público havia 3 posts, 18 músicas, 18 vídeos e 1 dica; neste painel Artigos, Músicas, Vídeos, Produtos e Dicas aparecem com 0. A auditoria mostra exclusão de dica e de vídeos, então o painel provavelmente foi limpo depois. Se o site público ainda mostrar conteúdo antigo, usar "Limpar Cache Redis". Confirmar também se posts e músicas foram apagados. | **confirmado em 2026-10-27 — divergência transiente, já resolvida.** A auditoria do banco comprova a limpeza do painel entre 20 e 25/10 (9 EXCLUIR POST, 43 EXCLUIR MÚSICA, 19 EXCLUIR VÍDEO, 1 EXCLUIR DICA) — as capturas do site público retratavam o período anterior. Posts e músicas foram apagados e recriados: o conteúdo voltou entre 25 e 27/10 (41 músicas importadas via Spotify, posts, dicas e categorias), com "Limpar Cache" executado em 25/10. Estado atual do banco: 2 posts (2 publicados), 16 músicas (14 publicadas), 2 dicas (1 publicada), 0 vídeos e 0 produtos (vídeos e produtos vazios por exclusão deliberada — as abas públicas exibem mensagem de estado vazio adequada). **Validação em 27/10/2026 com o servidor no ar:** as APIs públicas retornam exatamente os registros publicados do banco (`/api/posts` 2, `/api/musicas` 14, `/api/videos` 0, `/api/dicas` 1, `/api/products` 0) — painel e site público estão consistentes. Painel e site público leem o mesmo banco (`DATABASE_URL` único) e a invalidação de cache Redis é automática nas mutações do painel (`cacheKeys` no handler admin); o cache CDN expira em até 5 min. Não há defeito de implementação. **Atualização em 31/10/2026:** o banco voltou a ter **11 produtos de teste** (10 publicados e 1 rascunho), criados pelo dono para validar o fluxo; painel e vitrine refletem esse estado (a vitrine mostra os 10 publicados). |
| 5 | **Padrões de publicação divergentes:** Posts, Músicas e Vídeos nascem como rascunho; Produtos e Dicas nascem publicados. | **confirmado em 2026-10-27 — executado e encerrado em 2026-10-29 (ADR-0029).** A divergência foi unificada: coluna `published` nas 5 tabelas de conteúdo (a migration `020-unify-published-column` renomeou `musicas.publicado`/`videos.publicado`, preservando dados) e `DEFAULT false` em todas — Posts, Músicas, Vídeos, Produtos e Dicas nascem rascunho, e os formulários abrem com o toggle desmarcado. Paridade das 4 fontes de schema travada por `tests/unit/scripts/schema-sources.test.js` |
| 6 | **Dicas sem "Exportar CSV"**, diferente das outras seções de conteúdo. | **confirmado e corrigido em 2026-10-27** — a causa era o `AdminDicas` não passar `exportable={true}` ao `AdminCrudBase` (prop default `false`; as outras 4 telas de conteúdo passavam). Habilitado, com `exportColumns` própria no CSV para o conteúdo integral (o `format` da tabela trunca a 80 caracteres só para exibição). Mecanismo de export inalterado (`utils/csvExport.js`, client-side, dados da página atual) |
| 10 | **Confirmação de exclusão:** não observada nas imagens. Verificar se existe diálogo de confirmação. | **confirmado em 2026-10-27** — existe e é padronizado: todos os 8 CRUDs (Posts, Músicas, Vídeos, Produtos, Dicas, Categorias, Usuários, Cargos) usam o `AdminCrudBase`, cujo `useAdminCrud` chama `onConfirmDelete` antes de qualquer DELETE — um único modal com Cancelar/Excluir (`components/Admin/AdminCrudBase.js`). Não há `window.confirm` nativo em uso (só fallback no hook para usos futuros sem modal) |

**Decisões do dono**

| # | Item | Status |
|---|---|---|
| 4 | **Nomenclatura:** a permissão é "Gestão de Dicas" e a aba era "Dicas do Dia". | **decidido e padronizado em 2026-11-02 (ADR-0034)** — o painel administrativo adota uniformemente "Gestão de Dicas" (aba, título e permissão), enquanto o site público mantém "Dicas do Dia" (bloco e títulos públicos), estabelecendo paridade 1:1 estrita no painel e preservando o vínculo funcional |
| 7 | **Senha mínima de 6 caracteres:** fraca. Considerar elevar para pelo menos 10 a 12 e exigir senha forte para admin. | **decidido e executado em 2026-10-30 (ADR-0031)** — política única em `lib/auth/password-policy.js`: mínimo de **12 caracteres** com letra maiúscula, minúscula e número, aplicada à criação e à troca de senha no painel de Usuários (server + client). A senha atual do admin continua válida até a próxima troca; o login não valida comprimento |
| 16 | **Unificação da nomenclatura de publicação:** coluna `published` em todas as tabelas de conteúdo e default `false` (nada nasce publicado; formulários abrem com o toggle desmarcado) — executa a "evolução futura" registrada no ADR-0025 (item 3). | **decidido e executado em 2026-10-29 (ADR-0029)** — migration `020-unify-published-column` (rename `publicado`→`published` em musicas/videos, preservando dados; `SET DEFAULT false` em musicas, videos, dicas e products); sweep em lockstep no código, testes e schemas (guarda `schema-sources.test.js`); índices da migration 012 atualizados para replay pós `db:reset`. **Deploy: rodar `npm run migrate` no banco de produção** |

**Alinhamento visual e navegação lateral**

| # | Item | Status |
|---|---|---|
| 17 | **Navegação lateral esquerda recolhível/expansível:** substituir a barra horizontal de abas em 3 linhas e o cartão fixo de `1000px` (`pages/admin.js`, `components/Admin/styles/tabs.module.css`) pela barra vertical esquerda com modo recolhido (somente ícones), modo expandido (ícones à esquerda + nomes à direita), controle de alternância suave e adaptação fluida da área de conteúdo + gaveta responsiva em telas `≤ 1024px` (reaproveitando e alinhando `components/Layout/Sidebar.js`). | **implementado em 2026-11-07 (ADR-0036)** — `pages/admin.js` e `components/Layout/Sidebar.js` implementam a barra vertical esquerda (`72px` recolhida / `260px` expandida, persistência em `localStorage`, `aria-expanded`, `aria-current="page"`, área principal fluida com `min-width: 0` e gaveta responsiva `≤ 1024px` com `overlay`, `inert` no `<main>` e fechamento por `Escape` ou seleção de aba), mantendo horizontais apenas as subabas de 2º nível (Posts/Categorias, Segurança e Usuários/Cargos) e eliminando o aninhamento duplicado de `.adminPanel` em `AdminUsers.js` |
| 18 | **Ícones vetoriais uniformes:** substituir emojis nas 10 abas principais, nas 4 subabas de Segurança, nos cartões da Visão Geral e nos botões de ação ("⚡ Puxar Dados", "🔄 Atualizar", "📥 Realizar Backup Agora") por ícones SVG de família única e traço consistente (`MASTER.md` §7). | **implementado em 2026-11-07 (ADR-0036)** — família `AppIcon` (`components/UI/icons.js`, SVG `24×24`, `strokeWidth="2"`, `aria-hidden="true"`) adotada nas 10 abas principais, subabas de Segurança e Usuários, cartões da Visão Geral, selos de status, links externos e ferramentas `ExternalDataButton`, `ImageUploadField`, `UrlField`, `IntegrityCheck`, `RateLimitViewer`, `BackupManager`, `CacheManager` e `AdminAudit` |
| 19 | **Semântica unificada de botões:** convergir cores divergentes de botões no painel (`components/Admin/styles/crud.module.css`, `AdminAudit.js`, `pages/admin.js` — verde em criar/editar/exportar-auditoria, azul-info em exportar-CRUD, cinza sólido em cancelar/paginar) para o padrão compartilhado com o Site Público (primário `--color-primary-500`, secundário neutro com borda `--color-border-light`, perigo `--color-error-500`). | **implementado em 2026-11-07 (ADR-0036)** — todos os estilos administrativos (`crud.module.css`, `form.module.css`, `misc.module.css`, `tabs.module.css`, `login.module.css`) convergiram para primário `--color-primary-500`, secundário neutro com borda `--color-border-light` e perigo `--color-error-500` |
| 20 | **Arredondamentos, barras de busca e estilos inline:** padronizar raios em `--border-radius-lg` (`8px`) para controles/botões/inputs (incluindo `components/UI/Button.module.css` e `Input.module.css`, hoje em `12px`) e `--border-radius-xl` (`12px`) para cards/painéis, migrando campos de busca e tabelas com estilos inline (`AdminCrudBase.js`, `AdminAudit.js`, `pages/admin.js`) para CSS Modules com lupa SVG, botão limpar e anel de foco duplo azul. | **implementado em 2026-11-07 (ADR-0036)** — raios padronizados em `8px`/`12px` nos primitivos `components/UI/` e CSS do painel; barras de busca, filtros e tabelas migrados de `style` inline para CSS Modules com lupa SVG, botão interno de limpeza e foco duplo azul; removidos seletores mortos duplicados em `misc.module.css` e `crud.module.css` |

**Vendas internas**

| # | Item | Status |
|---|---|---|
| 21 | **Gestão de Vendas (§4.8):** aba administrativa de vendas internas, permissão `Gestão de Vendas`, subabas "Pedidos" e "Produtos Internos", tabelas `customers`/`orders`/`payment_webhook_events` e integração com o Mercado Pago. | **implementado em 2026-11-08 (ADR-0037)** — aba adicionada na posição 6 da barra lateral (`pages/admin.js`, `components/Admin/AdminSales.js`), rotas `/api/admin/orders` e `/api/admin/internal-products` protegidas por `Gestão de Vendas`, auditoria completa e sincronização via Mercado Pago + Webhook (`docs/ARQUITETURA_SITE_PUBLICO.md` §7, itens 20 a 22) |

**Segurança de APIs**

| # | Item | Status |
|---|---|---|
| 23 | **Endurecimento de Segurança das APIs (auditoria de endpoints):** `PUT /api/settings` e `POST /api/upload-image` possuíam apenas autenticação (`withAuth`) sem RBAC server-side nem rate limit/auditoria; `GET /api/settings` descartava o retorno de `checkRateLimit`; `/api/admin/fetch-ml` e `/api/admin/fetch-spotify` (`lib/media/spotify.js`) permitiam vetores de SSRF no fallback HTML; `fetch-ml`, `fetch-spotify`, `fetch-youtube` e `rate-limit` não configuravam rate limit no `createAdminHandler`; `GET /api/admin/rate-limit?type=current_ip` lia `X-Forwarded-For` cru; `DELETE /api/admin/dicas` não validava `id` obrigatório. | **corrigido em 2026-11-22** — aplicado RBAC via `checkRolePermission('Configuração de Cabeçalho')`, rate limit (`30 req/min`) e `logActivity` em `POST`/`PUT /api/settings` e `/api/upload-image` (com RBAC geral de mídia, invalidação `settings:*` e `safeUnlink` em `403`); ativado `await checkRateLimit` com `429` em `GET /api/settings`; bloqueio anti-SSRF (`isPrivateOrLocalHost`, `trustedHost` para scraping em `fetch-ml`, validação de domínio + URL canônica em `fetch-spotify`/`spotify.js`); adicionado `rateLimit: { max: 30, window: 60000 }` em `fetch-ml`, `fetch-spotify`, `fetch-youtube` e `rate-limit`; `getClientIP(req)` aplicado em `rate-limit?type=current_ip`; validação de `id` obrigatório (`400`) em `DELETE /api/admin/dicas`. |
| 24 | **Endurecimento transversal do Ciclo 2 (`API-AC-01`–`API-AC-08`) e guarda de retorno `void` em handlers (`PA-01`–`PA-03`):** refresh token admin em duas etapas e JSON padrão expondo tokens; bypass `editor` em `GET /api/settings?key=`; bypass `if (req.user?.role)` e extensão por filename em `upload-image`; ausência de rate limit em handlers `GET-only` (`stats`, `audit`, `integrity`, `ip-diagnostico`); cliente Redis direto/CSV injection/whitelist em `rate-limit`; falhas silenciosas em `admin/cache` e `admin/dicas`; renomeação possível do usuário/cargo `admin`; `33` queries em `stats`; `fetch-ml` seguindo redirects cegamente; CORS redundante em `next.config.js`; e retorno de objeto `res` via `return res.end(...)`. | **corrigido em 2026-11-28/29 ([ADR-0047](adr/0047-api-hardening-auth-refresh-uploads-rate-limit-and-cors.md) e [melhoria_API.md](melhoria_API.md)); validado na CI em `2026-11-29` (`077d71d7`):** `parseCookie` tolerante a `URIError`, `HS256` explícito, consumo atômico em `refresh_tokens`, remoção de tokens no body padrão de `/api/auth/refresh` e `Cache-Control: no-store, private` em `/api/auth/*`; RBAC fail-closed em `upload-image` + extensão via `sharp` (`SHARP_FORMAT_TO_EXT`); remoção do bypass `editor` em `GET /api/settings?key=`; `createAdminHandler` com `rateLimit.methods`/`GET-only`, bloqueio de `DISABLE_RATE_LIMIT=true` em produção e checagem privada sobre `normalizedIp`; refatoração de `rate-limit.js` (`getRedisInstance()`, anti-CSV injection, whitelist e auditoria); bloqueio contra renomeação do `admin` e cargo `admin` + `parsePositiveInt` + `404` antes de auditar em `users`/`dicas`; `503` em falha de `admin/cache`; consolidação `18 → 7` queries em `stats`; `fs.promises`/`getRedisInstance()`/sem `error.message` em `integrity`; anti-SSRF manual + `2 MB` em `fetch-ml` e `502`/ID estrito em `fetch-youtube`/`fetch-spotify`; bloqueio `404` em produção em `cleanup-test-data`; CORS limpo em `next.config.js`; e guarda estática `tests/unit/tests-hygiene/api-handler-return.test.js` proibindo retorno de valor via `res.end/write/redirect` — **validado na CI em `29/11/2026` (`Lint & Test Coverage Gate` `#204`/`46254675522`, `Test Coverage Gate (banco real)` `#189`/`46254675479` e `E2E Isolated (Cypress)` `#198`/`46254675518`, todos `success`, `0` falhas ativas).** |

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
- **Autorização server-side obrigatória (fail-closed):** toda rota administrativa (`/api/admin/*` e operações administrativas em `/api/products`, `/api/settings`, `/api/upload-image`, `/api/ip-diagnostico`) deve validar JWT e permissão no servidor via `checkRolePermission` (`lib/api/permissions.js`) ou `requireAdmin`, em modo fail-closed para cargos não-`admin` — nunca depender apenas da ocultação de abas/botões na UI.
- **Anti-SSRF, rate limit e erros seguros nas APIs:** integrações externas iniciadas pelo servidor (`fetch-ml`, `fetch-spotify`, `fetch-youtube`) devem restringir domínios/protocolos permitidos, bloquear loopback/redes privadas/link-local e aplicar timeout e rate limit; falhas inesperadas (`HTTP 500`) nunca devem expor `error.message` cru do banco, driver ou stack ao cliente.

> As regras de processo do agente estão em `AGENTS.md` §0.2.
