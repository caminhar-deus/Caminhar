# ARQUITETURA DO SITE — ÁREA PRIVADA (PAINEL ADMINISTRATIVO)

> Escopo: painel administrativo em `/admin` (acesso só com login). A área pública está em `docs/ARQUITETURA_SITE_PUBLICO.md`. Ambos os ambientes compartilham a mesma identidade visual (`design-system/MASTER.md` e `pages/styles/variables.css`), mantendo estruturas de navegação e responsabilidades próprias.
> Fonte: 23 capturas de tela do painel (`localhost:3000/admin`) + código-fonte atual + diretrizes do dono do projeto.
> Última atualização: 2026-12-05
> Legenda: [PLANEJADO] = alvo ainda não implementado, informado pelo dono | [OBSERVADO] = visto nas imagens/estado legado | [HIPÓTESE] = inferido, confirmar antes de assumir.

---

## 1. Visão geral

- **Nome:** Painel Administrativo do "O Caminhar com Deus".
- **URL e tecnologia:** `/admin` (`pages/admin.js`, Next.js Pages Router). Todas as telas e abas mantêm a mesma URL, com navegação interna controlada no cliente; sessões não autenticadas são redirecionadas para `/login?next=/admin`.
- **Autenticação:** sessão logada via JWT em cookie `httpOnly` (exclusiva dos operadores do painel; contas de visitante ficam em `docs/ARQUITETURA_SITE_PUBLICO.md` §5.1):
  - *Sessão e cabeçalhos:* `ACCESS_TOKEN_EXPIRY = '1h'`, assinatura explícita `HS256`, `Cache-Control: no-store, private` nas respostas de `/api/auth/*`, saudação "Olá, **admin**" e botão destrutivo "Sair / Logout" no cabeçalho.
  - *Login e renovação:* `POST /api/auth/login` aplica rate limit em dupla camada por IP (`proxy.js` + rota, `5 req/min` via `getClientIP`/`TRUST_PROXY`) e backstop por usuário (`10` falhas em `5 min`), valida senha com `bcrypt`, emite cookies `token` (`HttpOnly; SameSite=Lax`) e `refreshToken` (`HttpOnly; SameSite=Strict; Path=/api/auth/refresh`) e registra auditoria; `POST /api/auth/refresh` aplica `30 req/min`, consumo atômico de uso único (`UPDATE ... RETURNING`) em `refresh_tokens`, valida o usuário antes da emissão e omite `token`/`refresh_token` do JSON padrão (aceitando `?response=body` apenas para `token`).
  - *Verificação e logout:* `GET /api/auth/check` (`60 req/min`) valida o JWT e carrega permissões reais de `roles` (com indicador `permissionsLoaded`); `POST /api/auth/logout` aceita apenas `POST` (`405` nos demais métodos com header `Allow` contra CSRF de logout), revoga o `refreshToken` no banco e expira ambos os cookies.
  - *Inatividade e guarda `401`:* qualquer área do `/admin` encerra a sessão após **1 hora sem interação real** (`useAdminInactivityTimeout` + `POST /api/auth/logout`, sincronizado entre abas → `/login?next=/admin&reason=inactivity`); em uso ativo, renova silenciosamente antes do vencimento e qualquer HTTP `401` redireciona para `/login?next=/admin&reason=expired` ([ADR-0043](adr/0043-admin-inactivity-timeout-and-unified-401-session-guard.md)).
- **Autorização:** por cargos (roles) com permissões por aba (seção 6). Cada uma das 11 abas principais corresponde a uma permissão; abas sem permissão não são exibidas nem acessíveis na API. A aba Gestão de Vendas (§4.8) possui permissão própria `Gestão de Vendas`.
- **Infraestrutura vista na aba Segurança:** armazenamento de arquivos para uploads, backups criptografados (`.sql.gz.enc`), rate limiting por IP e log de auditoria. Banco de dados e cache: ver `docs/ARQUITETURA_SITE_PUBLICO.md` §1.
- **Layout:** interface administrativa estruturada com **barra de navegação vertical recolhível/expansível na lateral esquerda** (`Sidebar` em `components/Layout/Sidebar.js`, §2.2) + cabeçalho enxuto e área principal fluida (`min-width: 0`) à direita sobre fundo neutro claro (`--color-bg-secondary`), aproveitando integralmente o espaço horizontal para tabelas e formulários ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)).

### 1.1 Identidade visual e padrões de interface (alinhamento com o Site Público)

Site Privado e Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md` §1.1) seguem a mesma identidade visual (**clean, suave, minimalista e intuitiva**), ancorada em `pages/styles/variables.css`, `design-system/MASTER.md` e `design-system/pages/admin.md`, diferenciando-se apenas onde o uso operacional exige (barra lateral recolhível, tabelas densas e formulários).

1. **Cores e semântica:**
   - **Superfícies:** `--color-bg-secondary` (`#f5f5f5`) no fundo; `--color-bg-primary` (`#fafafa`) na barra lateral, cabeçalho, cards, tabelas e inputs; `--color-bg-secondary`/`--color-bg-tertiary` (`#e5e5e5`) em cabeçalhos de tabela e hover neutro; bordas em `--color-border-light` (`#e5e5e5`) e `--color-border-default` (`#d4d4d4`).
   - **Estados:** `--color-primary-500` (`#2563eb`, realce `--color-primary-50`) em aba ativa, ações primárias, links e foco; Publicado em `--color-success-500` (`--color-success-50`/`--color-success-800`); Rascunho em `--color-warning-500` (`--color-warning-50`/`--color-warning-800`); perigo/exclusão/logout em `--color-error-500` (`#ef4444`).
   - **Contraste e foco:** `--color-text-primary` (`#171717`) e `--color-text-secondary` (`#525252`) garantem AA (`≥ 4,5:1`); `--color-text-tertiary` restrito a placeholders. Foco duplo azul (`outline: 2px solid var(--color-focus-primary); outline-offset: 2px; box-shadow: var(--color-focus-ring);`), exceto inputs em erro (`--color-error-500` + `--color-error-halo`).
2. **Tipografia:** `--font-family-body` (`"Inter"`, sans-serif) na interface e `--font-family-mono` para IDs técnicos/slugs/backups. `h1` único (`2xl`–`3xl`, `bold`); `h2` (`xl`–`2xl`, `semibold`/`bold`); `h3` (`lg`, `semibold`); corpo/tabelas/inputs (`--font-size-sm` `14px`–`base` `16px`, `400` dados / `500`–`600` rótulos); auxiliares (`xs` `12px`–`sm` `14px`). Labels visíveis acima dos inputs, sem caixa alta em frases.
3. **Abas e navegação:** barra vertical na lateral esquerda (recolhida/expandida, §2.2) + subabas horizontais enxutas no topo quando aplicável (§2.3) — distinta da navegação horizontal pública. Usa `AppIcon` (`components/UI/icons.js`, `aria-hidden="true"`), `--font-size-sm`, inativa `--color-text-secondary` (`medium`), hover `--color-bg-secondary` + `--color-text-primary`, ativa `--color-primary-50` + texto/ícone `--color-primary-500` (`semibold`) + indicador ativo e foco duplo azul.
4. **Cards e tabelas:** cards em Visão Geral e Segurança usam `--color-bg-primary`, borda `1px solid var(--color-border-light)`, `--shadow-xs`/`--shadow-card`, raio `--border-radius-xl` (`12px`), padding `--spacing-6` (`24px`) e hover `translateY(-2px)` quando clicáveis. Listagens CRUD/Auditoria usam tabelas `--color-bg-primary`, cabeçalho `--color-bg-secondary` e paginação inferior.
5. **Arredondamentos:** botões/inputs/buscas/selects/células/itens de navegação em `--border-radius-lg` (`0.5rem` / `8px`); cards/formulários/previews/modais em `--border-radius-xl` (`0.75rem` / `12px`); miniaturas `60×60px` em `--border-radius-md` (`0.375rem` / `6px`); selos em `--border-radius-full` (`9999px`) ou `md`.
6. **Botões:** altura `40px–44px` (`≥ 44×44px`; `sm` `32px` apenas em ações de linha de tabela com `gap: var(--spacing-2)`), `--font-size-sm`, `medium`/`semibold`, `--border-radius-lg` (`8px`). Primário (`--color-primary-500`), Secundário (`--color-bg-primary`/`--color-bg-secondary`, borda `--color-border-light`, texto `--color-text-primary`), Perigo (`--color-error-500`: `Excluir`, `Limpar Cache Redis`, `Sair / Logout`). Estados: hover, active, `:focus-visible` duplo azul, `loading` e `disabled` (`--opacity-50`).
7. **Buscas e filtros:** CSS Modules (`crud.module.css`, `AdminSales.module.css`) com lupa SVG à esquerda, `40px–44px`, `--color-bg-primary`, borda `--color-border-light`, `--border-radius-lg` (`8px`), limpar circular e foco duplo azul (`AdminCrudBase.js`, `AdminAudit.js`, `AdminSales.js`), alinhados à esquerda dos botões de ação (em Auditoria, acompanhados de datas `dd/mm/aaaa hh:mm`), com `flex-wrap: wrap` e retorno automático à página 1.
8. **Espaçamentos (`--spacing-*`, escala `4px`):** área principal `--spacing-6`–`8` (`24px–32px`; `16px` mobile); entre seções `--spacing-5`–`6` (`20px–24px`); grid de cartões/campos `--spacing-5` (`20px`); células `--spacing-3`–`4` (`12px–16px`); botões `--spacing-2`–`3` (`8px–12px`).
9. **Transições:** cores/bordas `150ms–200ms` (`--easing-standard`); recolhimento lateral, abas/subabas e formulários/modais `200ms–300ms`; skeletons no carregamento; conformidade com `@media (prefers-reduced-motion: reduce)` em `pages/styles/globals.css`.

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

> **Gestão de Vendas (§4.8):** posição 6 da barra lateral (abaixo de `Gestão de Produtos`), 2 subabas (**Pedidos | Produtos Internos**) e permissão **`Gestão de Vendas`** ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md)).
> **Ícones (`AppIcon`):** SVG vetoriais uniformes (`components/UI/icons.js`, `24×24`, `strokeWidth="2"`, `aria-hidden="true"`) nos modos expandido e recolhido ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)).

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

Exclusiva do painel (`pages/admin.js` + `components/Layout/Sidebar.js`, [ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md)), distinta da barra horizontal pública:

1. **Modo recolhido (`width: 72px`):** coluna única centralizada (`--spacing-1`, alvo `≥ 44×44px`) exibindo **somente ícones** `AppIcon` (`aria-label` + `title`), ocultando nomes/rótulos; aba selecionada com `--color-primary-50`, ícone e marcador lateral `--color-primary-500` e `aria-current="page"`.
2. **Modo expandido (`width: 260px`):** ícones à esquerda + nomes completos em linha única (`gap: var(--spacing-3)`, `white-space: nowrap`, `text-overflow: ellipsis`, `--font-size-sm` `14px`); inativas `medium` `--color-text-secondary`, hover `--color-bg-secondary` + `--color-text-primary`, ativa `--color-primary-50` + texto/ícone `--color-primary-500` (`semibold` `600`) + marcador lateral.
3. **Controle de alternância:** botão sempre visível na barra lateral com persistência opcional em `localStorage`, `aria-expanded`, `aria-label` ("Recolher menu lateral" / "Expandir menu lateral"), foco duplo azul e transição suave (`200ms–300ms`, `--easing-standard`, respeitando `prefers-reduced-motion: reduce`).
4. **Responsividade:** em desktop (`> 1024px`), a área principal adapta a largura dinamicamente sem sobreposições; em `≤ 1024px`, opera como drawer acionada por botão no topo (`≥ 44×44px`, ícones `20px`) com `overlay`, modo expandido ao abrir e fechamento por `Escape` ou seleção de aba. Nunca aplicar esta barra lateral ao Site Público.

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
- **API:** `GET /api/admin/stats` (`createAdminHandler`, permissão `Visão Geral`, rate limit `30 req/min`, `7` queries consolidadas com agregações condicionais `COUNT(*) FILTER` nas tabelas `posts`, `musicas`, `videos`, `products`, `users`, `dicas` e `orders`).
- **Nota histórica:** nas capturas iniciais os contadores apareciam zerados (exceto Usuários = 1), situação esclarecida e validada em §8, item 1.

### 4.2 Posts/Artigos
- **Título:** "Gerenciar Posts". Botão: "+ Novo Post".
- **Toggle de visualização (desde 2026-10-27, ADR-0024):** no topo da aba, controle segmentado **"Posts | Categorias"** alterna entre o CRUD de posts e o CRUD de categorias (§4.2.1). Padrão: "Posts".
- **Tabela:** ☰ | ID | Título | Status | Data | Ações. Vazio: "Nenhum post encontrado."
- **Listagem e busca:** paginada em **10 itens/página** (`Anterior`/`Próxima`/`Página X de Y`) e busca server-side em título (`GET /api/admin/posts?search=...`, filtro `ILIKE` antes da contagem/paginação). O contador mostra o **total do conjunto filtrado** (todas as páginas); buscar volta para pág. 1. "Exportar CSV" exporta apenas os itens da página visível (§8, item 6).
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
- **Ligação com o público:** Resumo, Imagem de Capa, Slug e Categorias alimentam os cartões/rotas de Reflexões & Estudos. Conteúdo opera em `TextAreaField` simples (sem editor rico).

### 4.2.1 Categorias (dentro da aba Posts/Artigos)
- **API:** `/api/admin/categories` (CRUD completo; permissão **Posts/Artigos**; mutações invalidam `posts:*`). `GET /api/admin/categories?all=1` devolve a lista completa para o formulário de post.
- **Listagem e busca:** paginada em **10/página** (`Anterior`/`Próxima`/`Página X de Y`) e busca server-side em nome/slug (`GET /api/admin/categories?search=...`, `ILIKE` antes da contagem/paginação). O contador mostra o **total do conjunto filtrado**; buscar volta à pág. 1.
- **Tabela:** ID (60px) | Nome | Slug. Vazio: "Nenhuma categoria cadastrada."
- **Formulário:**
  | Campo | Obrigatório | Regra/dica |
  |---|---|---|
  | Nome | Sim | "Nome da categoria"; ao sair do campo, gera o slug automaticamente (uma vez) se o slug estiver vazio |
  | Slug (URL amigável) | Sim | "Gerado automaticamente a partir do nome; pode ser editado."; apenas minúsculas, números e hífens |
- **Slug duplicado:** API devolve **409** "Já existe uma categoria com esse slug"; toast exibe a mensagem mantendo formulário aberto.
- **Validações `400`:** `category_ids` com id inexistente recusa antes do INSERT; nome sem alfanumérico recusa por não gerar slug.
- **Exclusão:** modal padrão; vínculos post↔categoria removidos em cascata.
- **Decisão:** [ADR-0024](adr/0024-crud-categorias-posts-chips-display-only.md) — permissão reutilizada; chips display-only na vitrine pública.

### 4.3 Gestão de Músicas
- **Botão:** "+ Nova Música".
- **Listagem e busca (alinhada em 2026-11-02):** paginada em **10 itens/página** (`Anterior`/`Próxima`/`Página X de Y`), ordenada por curadoria (`position ASC, id ASC`, espelhando `"Posicionados"` no público — [ADR-0014](adr/0014-padrao-significa-mais-recentes-e-curadoria-como-posicionados.md)) e busca server-side com contador total do conjunto filtrado (buscar volta à pág. 1). "Exportar CSV" exporta apenas os itens da página visível.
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
- **Listagem e busca (consolidado em 2026-11-26):** paginada em **10 itens/página** (`Anterior`/`Próxima`/`Página X de Y`), ordenada por `position ASC, id ASC` (`"Posicionados"` na vitrine) e busca server-side em nome/descrição (contador mostra total do conjunto filtrado; altera busca volta para pág. 1). `/api/products` isola estritamente `modality = 'external'` na listagem admin (recusa `modality != 'external'` com `400`), criação, edição, exclusão e reordenação, mantendo paridade com o cartão **Produtos** da Visão Geral sem tocar `Produtos Internos` (§4.8 e [ADR-0044](adr/0044-mercadopago-hardening-webhook-idempotency-and-modality-isolation.md)).
- **Formulário:**
  - Nome do Produto * (ex.: "Bíblia de Estudo")
  - Valor * (ex.: "R$ 89,90") — aceita "R$ 89,90", "89,90" ou "89.90"; API normaliza para `NUMERIC(10,2)` (migration 019 — ADR-0027). **Preço zero é recusado** ("Valor deve ser maior que zero"); filtro Mín/Máx público compara número; edição exibe em pt-BR.
  - Imagens do Produto * — upload ("Adicionar imagem" c/ preview e remoção) **ou** URLs (uma/linha; 1ª capa, demais carrossel).
  - Descrição ("Detalhes sobre o produto...")
  - Categoria (ex.: "livros", "terços"; até 100 caracteres, normalizada por `normalizeProductCategory` — trim e colapso de espaços internos; vazio vira "geral") — alimenta o filtro de categoria da vitrine.
  - Link do Produto * (obrigatório no schema e formulário — ADR-0037; §7 item 22 público) + **"Puxar Dados"** (`AppIcon` `zap` → `POST /api/admin/fetch-ml`, permissão `Gestão de Produtos`, `30 req/min`, timeout `8s`), aceitando **Amazon, Mercado Livre e Shopee**:
    - *Segurança anti-SSRF:* `detectStore` exige HTTP/HTTPS e bloqueia locais, loopback (`127.0.0.0/8`, `::1`, `localhost`), link-local/metadados (`169.254.0.0/16`, `fe80::/10`) e redes privadas (`10/8`, `172.16/12`, `192.168/16`, `fc00::/7`). `scrapeFromHtml` restringe-se aos domínios oficiais (`trustedHost: true`), sem seguir redirects cegamente (`redirect: 'manual'`, `MAX_REDIRECTS = 3` com revalidação a cada salto) e limite `2 MB` (`MAX_HTML_BYTES`); URLs com código `MLB` consultam exclusivamente `api.mercadolibre.com`.
    - *Política de preço e OAuth (ML):* **preço não é importado** sem credencial (campo fica vazio p/ preenchimento manual): desde abr/2025, `/items` responde `403` e `/products` `401` sem OAuth, e o preview (`og:image`) traz apenas a 1ª imagem. Com `ML_ACCESS_TOKEN`, consulta `/items/{wid}` ou `/products/{wid}` trazendo preço e carrossel; Amazon/Shopee podem exigir preenchimento manual por anti-bot.
  - Produto Publicado — **desmarcado por padrão** (ADR-0029: todo conteúdo nasce rascunho); marcar exibe na vitrine ("Publicado"); "Desmarque para transformar o produto em um Rascunho (ocultar da vitrine pública)."
  - Botão "Salvar Produto"
- **Regra única de nascimento (ADR-0029, 29/10/2026):** Posts, Músicas, Vídeos, Produtos e Dicas nascem como **rascunho** (`DEFAULT false`; toggles desmarcados).
- **Fluxo (2026-10-28/29):** cadastro → validação Zod cliente/API (nome, imagem, preço > 0 e link obrigatórios — ADR-0037) → gravação normalizada → invalidação `products:*` → auditoria. Vitrine filtra por busca, preço e categoria, ordena no servidor e exibe `R$ 149,90` + aviso de afiliados.

### 4.6 Gestão de Dicas
- **Título:** "Gestão de Dicas". Botões: "Exportar CSV" (conteúdo integral no CSV; tabela trunca a 80 chars) e "+ Novo" (§3).
- **Listagem, busca e API:** paginada em **10 itens/página** (`Anterior`/`Próxima`/`Página X de Y`), busca server-side (`GET /api/admin/dicas?search=...` em nome/conteúdo), contador com total filtrado (buscar volta à pág. 1) e CSV da página visível. Rota `/api/admin/dicas` usa `createAdminHandler` (permissão `Gestão de Dicas`, `30 req/min` em mutações) e exige `id` obrigatório no `DELETE` (`req.body.id` ou `req.query.id`; `400` se ausente para auditoria íntegra).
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
  - **Subaba 1 — "Pedidos":**
    - *Listagem, filtros e CSV:* 10 itens por página, busca server-side (`≤ 200` chars) com lupa SVG (`AppIcon name="search"`) e botão `"Limpar busca"` (`AppIcon name="close"`), filtros por status de pagamento (`PAYMENT_STATUS_OPTIONS` com todas as 8 opções no `<select>`: `Aprovado`, `Aguardando pagamento`, `Em análise`, `Autorizado`, `Recusado`, `Cancelado`, `Reembolsado`, `Contestado`, correspondendo aos selos da tabela), status do pedido e meio de pagamento (PIX, Cartão de débito, Cartão de crédito, Boleto bancário em pt-BR na tabela e no modal), pré-carregamento silencioso da contagem de `Pedidos` ao abrir diretamente em `Produtos Internos` via atalho da Visão Geral e exportação CSV (forma em pt-BR, `ID Mercado Pago` e `Data do Pedido`).
    - *Reconciliação e expiração:* botão **"Sincronizar MP"** (`GET /api/admin/orders?sync=1`, consulta sem cooldown), reconciliação automática com cooldown em memória (`15s`) junto ao Mercado Pago ([ADR-0041](adr/0041-active-payment-reconciliation-and-webhook-fallback.md)), botão **"Expirar vencidos"** (`PUT /api/admin/orders` com `{ action: 'expire_abandoned' }`) e CLI/cron `npm run orders:expire` com reconciliação prévia anti-falso-cancelamento, cancelamento ativo da Order no gateway (`POST /v1/orders/{id}/cancel`) antes da devolução do estoque — falha de cancelamento mantém o pedido pendente e o estoque reservado —, preservação de `in_process`/`authorized` e status terminais do gateway, varredura por cursor `(created_at, id)` e devolução única de estoque; o `PUT`/`GET` administrativo valida corpo plano, `parsePositiveInt` e enums de filtro ([ADR-0045](adr/0045-mercadopago-refund-expiration-debit-flag-and-go-live.md), [ADR-0051](adr/0051-mercadopago-cycle-3-webhook-expiration-and-api-validation.md), [ADR-0052](adr/0052-mercadopago-active-order-cancellation-on-expiration.md)).
    - *Modal de detalhes e estorno:* comprador vinculado à tabela `customers`, endereço de entrega, item/quantidade/frete/total, forma/status e meio real via `formatGatewayPaymentDetail` (ex.: `Pré-pago — Elo`), `status_detail`, IDs de ordem/transação do Mercado Pago, alerta visual para `needs_manual_refund` com texto específico (`admin_cancelled_without_api_refund` × aprovação tardia sem estoque) e alerta logístico `logistics_attention_required` quando estorno/contestação ocorre em `Em separação`/`Enviado`/`Entregue`, checkbox **opt-in** **"Solicitar estorno automático no Mercado Pago (Orders API)"** para cancelar/estornar via `POST /v1/orders/{id}/refund` (`payment_status = 'refunded'`; falha inesperada do gateway vira `502`, sem `401` que deslogaria o admin), e trava (`HTTP 409`) contra alteração de situação de pedidos já cancelados mantendo rastreio e eventual estorno pendente de pedido aprovado operáveis.
  - **Subaba 2 — "Produtos Internos":** CRUD completo dos produtos de venda direta (Modalidade B), construído sobre `AdminCrudBase` (§3) e isolado estritamente em `modality = 'internal'` em listagem, criação, edição, exclusão e reordenação (`PUT`/`DELETE`/`reorder`), com curadoria por posição (`☰`, 1-based), nome *, valor * (`> 0`), imagens *, descrição, categoria (até 100 chars, normalizada por `normalizeProductCategory`, com `hint` orientativo alinhado à Gestão de Produtos), **estoque disponível** *, **configuração de frete** (grátis, valor fixo por produto ou calculado) e status `Rascunho` / `Publicado` (nascendo rascunho — ADR-0029). O `PUT` parcial (inclusive o toggle `Rascunho ↔ Publicado`) envia só os campos explícitos e preserva frete/estoque já gravados; o default `Frete grátis` vale apenas na criação (`ADR-0051`). Na vitrine pública, esses produtos exibem o selo `"Venda direta"` e o botão **"Comprar"** (ou estado esgotado quando estoque = `0`).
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

**Rate Limiting** (`GET`/`POST`/`DELETE /api/admin/rate-limit`, `createAdminHandler`, permissão `Segurança`, `30 req/min` em mutações):
- *Back-end e diagnóstico:* cliente Redis compartilhado (`getRedisInstance()`), `?type=current_ip` via `getClientIP(req)`/`TRUST_PROXY`, `redisScan` paginado, cache de 15s, whitelist deduplicada, escape anti-CSV injection em `export_csv`, remoção por chave `rate_limit:<endpoint>:<ip>`, auditoria em mutações e set `rate_limit:whitelist` integrado em `checkRateLimit`; diagnóstico auxiliar em `GET /api/ip-diagnostico` (`requireAdmin: true` + rate limit).
- *Interface:* botão `"Atualizar"` (`refresh`), subfiltros `"Bloqueados (0)"` (`lock`), `"Whitelist (0)"` (`checkCircle`), `"Auditoria"` (`history`); vazio: `"Nenhum IP bloqueado no momento. Todas as requisições estão dentro dos limites configurados."`; rodapé: `"Atualização automática a cada 15s"`.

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
- **API:** `GET /api/admin/audit` (`createAdminHandler`, permissão `Auditoria`, rate limit `30 req/min`, busca textual e janela de datas validadas no servidor).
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
| 2 | **Log de vídeos:** campo `"undefined"` em `EXCLUIR VÍDEO`. | **corrigido em 2026-10-21** — grava o título excluído (`deletedVideo.titulo`, `pages/api/admin/videos.js:109`). |
| 3 | **Data do backup:** nome do arquivo divergia da data exibida (`mtime`). | **corrigido em 2026-10-27** — `/api/admin/backups` usa `getAvailableBackups` (`scripts/backup.js`), ordenado pela data do próprio nome do arquivo. |
| 8 | **Exclusão do `admin`:** UI exibia "Excluir" e API não bloqueava `admin` / cargo `admin`. | **corrigido em 2026-10-21** — API recusa com `400` excluir/rebaixar `ADMIN_USERNAME` (`admin`) ou excluir cargo `admin`; UI oculta `"Excluir"` via `canDelete` (`docs/PENDENCIAS_seguranca-rotas-api.md` S10). |
| 9 | **Formatos regionais:** campos de data em `mm/dd/yyyy` e upload em inglês. | **corrigido em 2026-10-27** — botão `"Escolher arquivo"` pt-BR (`aria-live`, foco tokenizado), `DateTimeBRField.js` (`dd/mm/aaaa hh:mm`, `aria-invalid`) e separador decimal pt-BR na exibição. |
| 11 | **Reordenação de posts enviava `position = 0` → `400`.** | **corrigido em 2026-10-21** — `utils/reorder.js` passou a enviar posições 1-based. |
| 12 | **Reordenação de produtos ausente:** `PUT /api/products` ignorava `action: "reorder"`. | **corrigido em 2026-10-21** — branch `reorder` adicionado em `pages/api/products.js` com invalidação de cache e auditoria. |
| 13 | **Reordenação sem auditoria e reorder de vídeos sem validação.** | **corrigido em 2026-10-21** — os três endpoints auditam com identificador real; vídeos validam `id`/`position`. |
| 14 | **"Puxar Dados" do Mercado Livre falhava com `500` sem OAuth e log usava variável livre `name`.** | **corrigido em 2026-10-29 ([ADR-0028](adr/0028-importacao-mercado-livre-preview-e-preco-positivo.md))** — só consulta API ML com `ML_ACCESS_TOKEN`; sem token lê `og:image` com UA link-preview (`422` anti-bot, `502` falha de leitura), reconhece `#wid`/`MLBU`, exige preço `> 0`, formata `formatted_price`, respeita `published` e corrige variável do log. |
| 15 | **Categoria vazia em produto gerava `"Bad Request"` sem apontar campo.** | **corrigido em 2026-10-29** — `category: ''` vira `undefined` no Zod (default `geral` no create); `useAdminCrud` prioriza `data.message` no toast e marca erros de campo; `category` alinhada no schema cliente. |
| 22 | **Expiração JWT pós-1h de inatividade no `/admin` exibia erros `401` crus.** | **corrigido em 2026-11-21 ([ADR-0043](adr/0043-admin-inactivity-timeout-and-unified-401-session-guard.md))** — timeout 1h (`useAdminInactivityTimeout.js`/`utils/adminSession.js`), renovação via `/api/auth/refresh`, guarda unificada `401` e banner em `pages/login.js`. |
| 25 | **Normalização e paridade de `Categoria` entre Produtos e Produtos Internos.** | **corrigido em 2026-11-29 (`e5c8bc6a`, [CHANGELOG.md](../CHANGELOG.md))** — `normalizeProductCategory()` em `lib/api/utils.js`, `max(100)`, tolerância a `null` (`item.category ?? ''`) e `hint` alinhado em `AdminSales.js`. |

**A confirmar**

| # | Item | Status |
|---|---|---|
| 1 | **Painel vazio nas capturas iniciais vs site público com conteúdo.** | **confirmado em 2026-10-27 — divergência transiente sem defeito.** Limpeza auditada (20–25/10) e recomposição com `"Limpar Cache Redis"`; validação ao vivo (27/10 e 31/10) confirmou mesmo `DATABASE_URL`, invalidação automática Redis (`cacheKeys`) e CDN ≤ 5 min. |
| 5 | **Padrões de publicação divergentes entre tabelas.** | **encerrado em 2026-10-29 ([ADR-0029](adr/0029-unificacao-published-default-false.md))** — `published` (`DEFAULT false`) nas 5 tabelas (migration `020-unify-published-column`) travado por `schema-sources.test.js`. |
| 6 | **Dicas sem "Exportar CSV".** | **corrigido em 2026-10-27** — `AdminDicas` recebeu `exportable={true}` e `exportColumns` com conteúdo integral (`utils/csvExport.js`, página atual). |
| 10 | **Confirmação de exclusão nos CRUDs.** | **confirmado em 2026-10-27** — todos os 8 CRUDs usam `AdminCrudBase` + `onConfirmDelete` em modal único Cancelar/Excluir (sem `window.confirm` ativo). |

**Decisões do dono**

| # | Item | Status |
|---|---|---|
| 4 | **Nomenclatura (`Gestão de Dicas` × `Dicas do Dia`).** | **padronizado em 2026-11-02 ([ADR-0034](adr/0034-standardize-admin-gestao-de-dicas-and-public-dicas-do-dia.md))** — `"Gestão de Dicas"` (aba/título/permissão) no painel e `"Dicas do Dia"` no site público. |
| 7 | **Política de senha mínima de 6 caracteres.** | **executado em 2026-10-30 ([ADR-0031](adr/0031-password-policy-12-complexity-shared-module.md))** — `lib/auth/password-policy.js` exige ≥ **12 chars** (maiúscula, minúscula e número) ao criar/alterar usuário. |
| 16 | **Unificação de publicação (`published`, default `false`).** | **executado em 2026-10-29 ([ADR-0029](adr/0029-unificacao-published-default-false.md))** — migration `020` (`publicado`→`published`, `DEFAULT false`), índices da `012` e guarda `schema-sources.test.js`. |

**Alinhamento visual e navegação lateral**

| # | Item | Status |
|---|---|---|
| 17 | **Navegação lateral esquerda recolhível/expansível (`72px`/`260px` + drawer `≤ 1024px`).** | **implementado em 2026-11-07 ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md))** — `pages/admin.js` + `Sidebar.js` (`localStorage`, `aria-expanded`, `aria-current="page"`, `inert`, `Escape`), subabas horizontais e remoção de `.adminPanel` duplicado em `AdminUsers.js`. |
| 18 | **Ícones SVG vetoriais uniformes no lugar de emojis.** | **implementado em 2026-11-07 ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md))** — `AppIcon` (`components/UI/icons.js`, `24×24`, `strokeWidth="2"`, `aria-hidden="true"`) em abas, subabas, cards, selos e ferramentas. |
| 19 | **Semântica unificada de botões (primário/secundário/perigo).** | **implementado em 2026-11-07 ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md))** — CSS do painel (`crud`/`form`/`misc`/`tabs`/`login`) alinhado a `--color-primary-500`, `--color-border-light` e `--color-error-500`. |
| 20 | **Raios (`8px`/`12px`), buscas com lupa SVG e eliminação de `style` inline.** | **implementado em 2026-11-07 ([ADR-0036](adr/0036-shared-visual-standard-and-admin-collapsible-sidebar.md))** — raios nos primitivos `components/UI/`, buscas/filtros/tabelas em CSS Modules com limpar/foco duplo azul e poda de seletores mortos. |

**Vendas internas**

| # | Item | Status |
|---|---|---|
| 21 | **Gestão de Vendas (§4.8), `customers`/`orders`/`payment_webhook_events` e Mercado Pago.** | **implementado em 2026-11-08 ([ADR-0037](adr/0037-internal-sales-mercadopago-and-customer-accounts.md))** — aba posição 6 (`AdminSales.js`), `/api/admin/{orders,internal-products}` sob permissão `Gestão de Vendas`, auditoria e Webhook (`docs/ARQUITETURA_SITE_PUBLICO.md` §7, itens 20–22). |

**Segurança de APIs**

| # | Item | Status |
|---|---|---|
| 23 | **Endurecimento Ciclo 1 (`settings`, `upload-image`, `fetch-*`, `rate-limit`, `dicas`).** | **corrigido em 2026-11-22** — RBAC (`Configuração de Cabeçalho` e mídia + `safeUnlink` `403`), `checkRateLimit` `30 req/min` + `logActivity`, `429` em `GET /api/settings`, anti-SSRF (`isPrivateOrLocalHost`, `trustedHost`), `getClientIP(req)` e `id` obrigatório (`400`) em `DELETE dicas`. |
| 24 | **Endurecimento transversal Ciclo 2 (`API-AC-01`–`API-AC-08`) e retorno `void` (`PA-01`–`PA-03`).** | **corrigido em 2026-11-28/29 (`077d71d7`, [ADR-0047](adr/0047-api-hardening-auth-refresh-uploads-rate-limit-and-cors.md), [melhoria_API.md](melhoria_API.md), [CHANGELOG.md](../CHANGELOG.md)):** `parseCookie`/`HS256`/consumo atômico `refresh_tokens`/body sem token + `no-store` em `/api/auth/*`; `sharp` `SHARP_FORMAT_TO_EXT` + RBAC fail-closed em `upload-image`; remoção bypass `editor` em `settings?key=`; `GET-only`/bloqueio `DISABLE_RATE_LIMIT` em prod/`normalizedIp`; `rate-limit.js` (`getRedisInstance()`, anti-CSV, whitelist, auditoria); proteção renomeação `admin`/`roles` + `parsePositiveInt` + `404` pré-auditoria; `503` em `admin/cache`; `18 → 7` queries em `stats`; `integrity` sem `error.message`; redirects manuais + `2 MB` em `fetch-ml` e `502`/ID estrito em YouTube/Spotify; `404` prod em `cleanup-test-data`; CORS limpo; e guarda `api-handler-return.test.js`. |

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
