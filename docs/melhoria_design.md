# Auditoria Semanal — Fluxo de Design
## Projeto Caminhar | Registro central de auditorias e Planos de Ação

> Este documento acumula as auditorias semanais do fluxo de design. Cada ciclo é acrescentado ao final (§ "Histórico de ciclos"). Nenhum ciclo anterior deve ser apagado; apenas o **status** dos problemas e das ações pode ser atualizado quando houver evidência.
> Rotina somente de análise: **nenhuma alteração de código, CSS, componente, configuração ou documentação existente foi feita**. A implementação depende de autorização específica posterior.

**Convenção de classificação** (usada em todo o documento):

| Rótulo | Significado |
|---|---|
| **Confirmado** | Há evidência concreta (código, diff, cálculo reproduzível). |
| **Indício** | Há sinais, mas falta confirmar impacto real (ex.: validação visual). |
| **Hipótese** | Causa ou risco a investigar; não é erro confirmado. |
| **Processo validado** | Funcionamento adequado, com evidência indicada. |

**Convenção de IDs:** `DS-nn` = problema de **implementação/design** (o que está no código ou no CSS). `PR-nn` = problema de **processo** (como o trabalho é conduzido, validado e documentado). Os IDs são estáveis entre ciclos: um problema que reaparece reutiliza o ID e ganha uma linha em "Ocorrências".

**Registro consolidado (atualizar a cada ciclo):**

| ID | Resumo | Prioridade | Situação | Visto no ciclo |
|---|---|---|---|---|
| DS-01 | Tokens CSS inexistentes em `Home`, `ProductCard` e `AdminSales` (24 declarações) | Alta | Corrigido (19/11/2026; mantido verde em 23/11/2026) | 1 |
| DS-02 | Botões de marketplace: texto 12px com contraste < 4,5:1 e hex avulso | Média | Corrigido (19/11/2026; mantido verde em 23/11/2026; recorrência de classe em `DS-04`) | 1 |
| DS-03 | Estilo inline e campo duplicado em `AdminSales`/`checkout`; texto informativo em `--color-text-tertiary` | Baixa | Corrigido nos 2 arquivos originais (19/11/2026); recorrências sistêmicas residuais fechadas globalmente em 28/11/2026 (`13` `style={{` + `13` `--color-text-tertiary`, commit `67a13f4d`) | 1 |
| PR-01 | Correção e guard de tokens restritos a um único arquivo | Alta | Corrigido para tokens `var(--*)` e `outline: none` nos 43 `.css` (19–20/11/2026; recorrência parcial de escopo fechada globalmente em `PR-05`, `775d925d`/`67a13f4d`) | 1 |
| PR-02 | Páginas do visitante e Gestão de Vendas sem override em `design-system/pages/` | Média | Corrigido (19/11/2026; lacunas residuais de sincronia fechadas em `PR-06`) | 1 |
| PR-03 | Nenhuma validação visual, responsiva ou de acessibilidade registrada na janela | Média | Corrigido (`11` invariantes estáticos no Jest + spec `cypress/e2e/design_responsive_a11y.cy.js` nos 4 viewports + trava em `AGENTS.md` §7.2 entregues em `67a13f4d` e validados na CI em 28/11/2026 via `E2E Isolated (Cypress)` Run `#197` / ID `46189108173`; fortalecido em 08/12/2026 com validação de `/minha-conta` nos 4 viewports em `ff03d38d`/`ccf4fe43`/`b8f9462f` e `29/29` runs E2E verdes na janela; lacunas residuais de `/checkout/[id]`, alvos `>= 44px` em `/minha-conta` e validação empírica em `660×800`/`645×800` fechadas em `12/12/2026` no `design_responsive_a11y.cy.js` [`6/6` cenários / `52/52` E2E]; Opção 2B `axe-core` + `cypress-axe` preservada apenas como evolução futura opcional sob decisão do dono) | 1, 2, 3 |
| PR-04 | Rastreabilidade: commits `ATT - …` sem escopo e sem histórico por agente | Média | Encerrado por decisão do dono (20/11/2026 — Opção 1A: padrão atual mantido) | 1 |
| DS-04 | Correção parcial em `pages/blog/[slug].js` (`54ed1f3`): 12 `style={{`, falhas WCAG AA (WhatsApp 1,98:1 e data 2,31:1), zoom inacessível por teclado e sem `skip-link`/`<main>` | Alta | Corrigido (28/11/2026, commits `775d925d` e `67a13f4d` — inclui saneamento global das recorrências de `style={{` e `--color-text-tertiary`) | 2 |
| DS-05 | Inconsistência de busca/foco/raios em `AdminSales` (`Pedidos`) e mistura `--border-radius-md`/`-lg` em `CustomerPages` (e `Login`) | Média | Corrigido (28/11/2026, commit `775d925d`) | 2 |
| DS-06 | Contraste < 4,5:1 na barra `Dicas` de `AdminDashboard` (`--color-secondary-700`, 4,09:1) e aperto potencial de `.statColumns` em 375px | Média | Corrigido (28/11/2026, commit `775d925d` — `--color-secondary-800` 5,69:1 e empilhamento em `≤ 480px`) | 2 |
| DS-07 | Assimetria de UX na paginação das galerias irmãs (`ProductList` × `MusicGallery`/`VideoGallery`) e dívidas menores pré-existentes (`Pagination`, `pages/404.js`, `pages/design-system.js`) | Baixa | Corrigido (28/11/2026, commit `775d925d`) | 2 |
| PR-05 | Guards de `style={{` (2 arquivos) e par de foco duplo (4 de 43 `.css`) restritos em `css-tokens.test.js`, somados a ajustes pontuais sem revisão de arquivo completo/irmãos | Alta | **Fechada reincidência parcial do Ciclo 4 (`23/12/2026`, confronto e complementação estrutural)** — corrigido nos guards originais (28/11/2026, commits `775d925d` e `67a13f4d` — `11` invariantes); reincidência parcial em `pages/minha-conta.js` (08/12/2026) corrigida em `12/12/2026` (`039d5610` + `AGENTS.md` §5/§7.2, `18` invariantes e `4` guardas em `agent-docs-contract.test.js`); reincidência parcial de `22/12/2026` (`aa5fa96c`, lacunas adjacentes em arquivo completo/irmãos vinculadas a `DS-12`, `DS-13` e `PR-11`) tratada inicialmente em `23/12/2026` (`fd766e6c`, `20` invariantes e `7º` caso em `agent-docs-contract.test.js`) e **fechada estruturalmente** após novo confronto na mesma data: `AGENTS.md` §5/§7.2 e os `4` anexos slim (`oracle`, `designer`, `orchestrator`, `fixer`) passam a vedar limitação a bullets literais de backlog e exigir irmãos da mesma pasta/família (`agent-docs-contract.test.js` `7/7`), foram sanadas as lacunas residuais adjacentes (`minha-conta.js`, `RateLimitViewer.js`, `IntegrityCheck.js`, `AdminPosts.js`, `AdminRolesTab.js`, `UrlField.js`, `ImageUploadField.js` e `pages/admin.js`), corrigido o mascaramento de JSX por `accept="image/*"` no parser de comentários e ampliado `css-tokens.test.js` para **`22` invariantes** (`#21` `<label>` órfão e `#22` hierarquia de headings) | 2, 3, 4 |
| PR-06 | Lacunas residuais em overrides (`login.md`, `posts.md`, `customer.md`, `/blog`) e conflito de `designer_append.md` saneado apenas no working tree em 23/11 | Média | Corrigido (23/11 OpenCode/AGENTS em `084568e6`/`6c37ecae`; 28/11 todos os overrides em `design-system/pages/` e inventários sincronizados em `775d925d` e `67a13f4d`) | 2 |
| PR-07 | Observabilidade limitada entre OpenCode e Antigravity (`ai-memory` MCP negado + 20 warnings em `_lint/report.md`, `models:check` não verificado fora do host, 20 arquivos em working tree) | Baixa | Corrigido (working tree e `models:check` em 23/11 nos commits `6c37ecae`..`d3d3e3de`; 20 warnings originais de `_lint/report.md` saneados no OpenCode em 23–24/11; 8 grants globais do MCP `ai-memory` liberados no Antigravity em 25/11; em 28/11 confrontado ao vivo via MCP com `_lint/report.md` a `0` warnings; reconfirmado ao vivo em 12/12/2026 via MCP `ai-memory` com `0` warnings, atribuição `antigravity-cli` × `open-code` visível e `models:check` validado no host OpenCode em 09–10/12 em `c67ba24e`/`c8af84dc`, retornando `NÃO VERIFICADO` esperado fora do host) | 2, 3 |
| DS-08 | Acessibilidade e affordance em `pages/minha-conta.js` (e irmãs do visitante): links invisíveis sob `globals.css`, botões `< 44px` e ausência de `skip-link` / `id="main-content"` em `login.js` | Alta | Corrigido (12/12/2026) | 3 |
| DS-09 | Assimetria Site Público × Painel pós-ADR-0059: datas (`created_at`/`paid_at`/`cancelled_at`) ausentes no modal de `AdminSales`, CSV sem `formatOrderDateTime` e rótulo `pending` divergente (`Aguardando pagamento` × `Pendente`) | Média | Corrigido (12/12/2026) | 3 |
| DS-10 | Dívidas visuais/técnicas menores fora dos detectores ativos: 4 hexes avulsos não-marca (+ 2 fallbacks hex), mistura de `--border-radius-md`/`-lg` em `CustomerPages`/`globals.css`, 11 `style={{` estáticos na baseline e indício de aperto de `.orderDatesRow` em `641–680px` | Baixa | Corrigido (12/12/2026) | 3 |
| PR-08 | `css-tokens.test.js` não ignora `coverage-db/` (criado no ADR-0060 em 10/12), varrendo 2 CSS gerados do Istanbul e mascarando contagem mínima (`47` vs `45`) | Alta | Corrigido (12/12/2026) | 3 |
| PR-09 | Lacunas de cobertura no E2E (`/checkout/[id]` fora de `design_responsive_a11y.cy.js`; altura `>= 44px` não assertada em `/minha-conta`) e no guard estático (`skip-link`, `Button size="sm"` público e hexes não-marca) | Média | Corrigido (12/12/2026) | 3 |
| PR-10 | Trechos obsoletos/contraditórios em overrides de `design-system/pages/` (`posts.md` §3.2 instruindo `style={{` já migrado em `AdminPosts.js`; `home.md` §1.6/§8 com notas resolvidas) | Baixa | Corrigido (12/12/2026) | 3 |
| DS-11 | Divergência estrutural nas subabas de Posts/Artigos (`AdminPosts.js` em `role="group"`/`aria-pressed` × `ARQUITETURA_SITE_PRIVADO.md` §2.3 e `admin.md` §1.4 declarando WAI-ARIA `tablist`/`keyboardNavigation`/`tabpanel`) e `role="tablist"` sem `aria-label` em `ContentTabs/index.js:53` | Alta | **Corrigido (23/12/2026)** — Opção A adotada em `AdminPosts.js` (`tablist`/`tab`/`tabpanel` + `resolveRovingIndex` + `utils/keyboardNavigation.js`) e `aria-label="Seções principais"` + `role="status"` no fallback em `ContentTabs/index.js` | 4 |
| DS-12 | Inversão e saltos de hierarquia de headings (`h1 → h3 → h2` em `pages/admin.js:802-804`; `h1 → h3` em `AdminUsers.js:97`, `RateLimitViewer.js`, `IntegrityCheck.js` e `BackupManager.js` vs `h2` em `CacheManager.js`; e `h2 → h4` pré-existente em `Testimonials/index.js:120`) | Média | **Corrigido (23/12/2026)** — hierarquia corrigida (`h1 → h2 → h3` no painel e `h2 → h3` em `Testimonials`) com sincronização de seletores em `misc.module.css` (`.placeholderCard h2`, `.preview h2`, `.previewContent h3`) | 4 |
| DS-13 | Lacunas residuais de a11y e idioma em campos/estados irmãos adjacentes a `aa5fa96c`: `UrlField.js` sem `aria-invalid`/`aria-describedby`/`role="alert"` + `<label>` órfão/`title` em inglês, `ImageUploadField.js:169` `alt="Preview..."`, `minha-conta.js:197` sem `role="status"`, `entrar.js` sem `name`/`aria-describedby` e `AdminRolesTab`/`AdminPosts` sem `role="alert"` | Média | **Corrigido (23/12/2026)** — `aria-invalid`/`aria-describedby`/`role="alert"`, `name`, `<p className={styles.previewLabel}>`, `title`/`alt` em pt-BR, `role="status"` em `minha-conta.js` e `Spinner` único em `pages/admin.js`/`AdminUsers.js` + campos `site_title`/`site_subtitle` e `#rate-limit-whitelist-ip` | 4 |
| PR-11 | Desincronia documental introduzida em `aa5fa96c` (22/12): `ContentTabs/index.js` alterado sem atualizar `design-system/pages/home.md` nem `ARQUITETURA_SITE_PUBLICO.md` (§1.1/§2), e redação superabrangente em `ARQUITETURA_SITE_PRIVADO.md` §2.3 e `admin.md` §1.4 contradizendo `AdminPosts.js` e `posts.md` §3.2 | Alta | **Corrigido (23/12/2026)** — `ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md`, `design-system/pages/{home,posts,admin,customer}.md` e `agent-docs-contract.test.js` (`7/7`, travando a sincronia `PR-11`/`DS-11`) atualizados em conjunto | 4 |
| PR-12 | Lacunas de cobertura E2E (`ContentTabs`, `/entrar` `.modeTabs` e bloco Google H6 `.accountMethodRow` em `/minha-conta` fora de `design_responsive_a11y.cy.js`) e de guard estático (`css-tokens.test.js` sem regra para `aria-label` em `tablist`/`radiogroup` nem `alt`/`title` `"Preview"`), somadas a Docker local parado bloqueando E2E pré-push | Média | **Corrigido (23/12/2026)** — `css-tokens.test.js` ampliado para **`20` invariantes** (#19 e #20), `design_responsive_a11y.cy.js` (`831` linhas) ampliado e validado via `npx eslint`; com o daemon Docker restabelecido em `23/12/2026`, `npm run test:e2e:isolated` passou localmente (**`12/12` specs / `52/52` cenários**, `exit 0`) e `npm run test:db:container` também (**`14/14` suítes / `120/120` testes**, `exit 0`), incluindo `dicas.cy.js` (`3/3`) com o seletor do autor sincronizado (`h4 → h3`, `DS-12`); confirmado na CI no commit `606be80e` (`E2E Isolated (Cypress)` Run `51423112712`, `Lint & Test Coverage Gate` Run `51423112691` e `Test Coverage Gate (banco real)` Run `51423112749`, todos `success`) | 4 |

---

# Ciclo 1 — 19/11/2026

## 6.1 Identificação da auditoria

- **Data e horário da execução:** 19/11/2026, 23:29 (America/Sao_Paulo, BRT).
- **Período auditado:** **12/11/2026 23:29 → 19/11/2026 23:29** (7 dias móveis). Na janela há **35 commits** (`git log --since`), o mais antigo em 13/11 07:53 e o mais recente em 19/11 22:28.
- **Executor:** Antigravity (rotina semanal). Primeira auditoria deste fluxo: não havia `melhoria_design.md` (verificado), então todos os registros são novos.
- **Escopo:** fluxo de design do Site Público e do Painel — tokens, CSS Modules, componentes, páginas do visitante (`/entrar`, `/minha-conta`, `/checkout/[id]`), Gestão de Vendas, ícones, documentação de design e validações. Fora de escopo: regras de negócio de pagamento e autenticação Google (têm `docs/melhoria_mercadopago.md` e `docs/melhoria_google.md`).
- **Fontes consultadas (somente leitura):**
  - Orientação: `AGENTS.md` (§0 a §7), `docs/ARQUITETURA_SITE_PUBLICO.md` (completo), `docs/ARQUITETURA_SITE_PRIVADO.md` (§1 a §2), `design-system/MASTER.md` (completo), `design-system/pages/*.md` (existência e buscas), `docs/adr/README.md`, `docs/melhoria_google.md` (formato de referência).
  - Git: `git log --since`, `git show`/`git blame` de `75fb1cb`, `80478dd`, `f161227`, `6424780`, `819bcb1`, `f46ebf4`; `git status` (árvore limpa).
  - Código: `pages/styles/variables.css`, `pages/styles/CustomerPages.module.css`, `pages/styles/Home.module.css`, `components/Features/Products/styles/ProductCard.module.css`, `components/Admin/styles/AdminSales.module.css`, `components/Admin/AdminSales.js`, `pages/checkout/[id].js`, `pages/entrar.js`, `components/UI/icons.js`, `components/Layout/Grid.js` e `Sidebar.js` (origem de variáveis dinâmicas), `pages/design-system.js` (cabeçalho).
  - Testes e logs: `tests/unit/pages/minha-conta.test.js` (diff de `75fb1cb`), `logs/tests-output.log` e `logs/coverage-output.log` (19/11 22:10–22:14), `cypress/e2e/*`.
  - Varredura própria (somente leitura, saída em `/tmp`, fora do projeto): lista de todos os `var(--*)` usados em 43 arquivos `.css` comparada com as 348 propriedades definidas em `variables.css`.
- **Limitações (nada foi presumido a partir delas):**
  1. **ai-memory (MCP) negado** nesta execução (`memory_query`): sessões e decisões do período só puderam ser inferidas do git e do que o hook injetou (handoff e sessão da auditoria do Google, sem relação com design). Não houve tentativa de contornar a negativa.
  2. **Histórico do OpenCode indisponível** (`~/.local/share/opencode` não existe; só há configuração em `~/.config/opencode`) e **só o transcript desta execução** existe no Antigravity. Não é possível atribuir commits a OpenCode ou Antigravity, nem confirmar quais documentos cada agente leu. Todos os commits têm o mesmo autor Git.
  3. **Nada foi renderizado.** Não foram abertos navegador, capturas de tela, Lighthouse ou axe. Impactos visuais abaixo são deduzidos do CSS e marcados como **Indício** quando dependem de ver a tela.
  4. **Testes não executados** nesta rodada (restrição de não alterar estado). Os logs de 19/11 22:10–22:14 indicam `235 suítes passaram, 1998 testes passaram, 8 suítes e 96 testes ignorados`, mas são **anteriores ao commit `f161227` (22:28)**.
  5. `.env*` não lido (`AGENTS.md` §6); GitHub Actions inacessível (sem rede).

## 6.2 Resumo do diagnóstico

O fluxo de design da semana teve **pouca atividade visual direta**: dos 35 commits, só três tocaram CSS ou apresentação (`819bcb1` 13/11, `80478dd` 19/11 e `75fb1cb` 19/11 — este último é o único dedicado a padrão visual, "Standards"). Nenhum commit alterou `design-system/MASTER.md`, os overrides de página ou os dois documentos de arquitetura **por motivo de design**; as edições em `ARQUITETURA_SITE_PUBLICO.md` foram de pagamentos e Google, em conformidade com `AGENTS.md` §0.2 item 5.

O achado principal é um **defeito sistêmico incompleto**: o commit `6424780` (08/11) escreveu CSS com tokens que não existem em `variables.css` (`--border-width-thin`, `--color-border-primary`, `--color-*-bg/-dark/-border`, `--transition-colors`). Em 19/11, `75fb1cb` corrigiu **só** `CustomerPages.module.css` e acrescentou um teste que vigia **só esse arquivo**. Os mesmos tokens inválidos continuam em outros três arquivos de CSS (24 declarações), com efeito visível provável: selos de status do painel sem cor, selos de modalidade dos produtos sem cor, e o botão "Entrar / Minha Conta" do cabeçalho público sem borda.

Foram registrados **7 problemas** (3 de implementação, 4 de processo), **nenhum corrigido por completo**. Há **reincidência dentro da janela** (mesma classe de defeito em 4 arquivos, corrigida em 1). Não há reincidência de ciclos anteriores, pois este é o primeiro.

## 6.3 Fluxo de trabalho identificado

**Rotinas e atores (segundo `AGENTS.md`, confirmado no código e nos documentos):**
- Tarefa de design identifica a área (público, painel ou ambas) e lê o documento de arquitetura da área (§0.1 e §0.3), depois `MASTER.md` e o override da página, se existir (§4).
- No `oh-my-opencode-slim`: orchestrator planeja, designer decide UI/UX e grava `design-system/`, fixer implementa, oracle revisa com o checklist. Fora dele (Antigravity), um único agente acumula os papéis (§2).
- Definição de pronto (§7): testes, design conforme MASTER, pendências da área conferidas, revisão do checklist, arquitetura e data atualizadas se houve mudança estrutural, `knip` e `lint:workflows`.

**Etapas observadas na janela (inferidas do git, não de transcritos):**
1. Mudança de produto (pagamento 13–18/11, Google 19/11) entra por commits grandes e misturados.
2. A documentação de arquitetura pública é atualizada junto (conforme §0.2 item 5).
3. Uma passada de "Standards" (`75fb1cb`, 19/11 12:13, ~32 min após `80478dd`) alinha CSS e ícones aos tokens e ao MASTER.
4. Validação por testes de Jest e Cypress (`checkout.cy.js` alterado em 16/11); sem verificação visual registrada.

**Onde o fluxo diverge do desenho:** a etapa de revisão do checklist e o designer não deixam rastro verificável (nenhum arquivo de `design-system/` mudou) e a revisão "Standards" foi limitada aos arquivos tocados pela mudança (ver PR-01).

## 6.4 Problemas encontrados

### DS-01 — Tokens CSS inexistentes em três arquivos
- **Descrição:** `variables.css` não define `--border-width-thin`, `--color-border-primary`, `--transition-colors` nem `--color-{success,warning,error,info}-{bg,dark,border}`. O uso inválido invalida a declaração inteira no momento do cálculo (`border`, `transition`, `background-color`, `color` voltam ao valor inicial).
- **Evidência (Confirmado):** varredura de 43 arquivos `.css` contra as 348 propriedades de `variables.css`. Restam: `Home.module.css` linhas 27 e 33 (`.accountLink`); `ProductCard.module.css` linhas 105–107, 114 e 200 (`.badgeInternal`, `.badgeExternal`, `.soldOutButton`); `AdminSales.module.css` linhas 10, 20, 27, 56, 71 e 101–124 (subabas, caixas e quatro selos de status). Total: **24 declarações**. As demais variáveis ausentes (`--cols-*`, `--min-width`, `--stack-gap`, `--main-margin`) são definidas em linha por `Grid.js`/`Sidebar.js` ou nas próprias classes de `Stack.module.css`, e têm *fallback*; **não são defeito**. Origem: `git blame` aponta `6424780` (08/11, anterior à janela). Em 19/11, `75fb1cb` trocou os mesmos tokens em `CustomerPages.module.css` (`--border-width-thin → --border-width-1`, `--color-border-primary → --color-border-light`, `--color-success-bg → --color-success-50` etc.).
- **Arquivos:** os três acima e `pages/styles/variables.css`.
- **Etapa:** implementação (escrita do CSS) e revisão (a passada de padrões não varreu os arquivos irmãos).
- **Causa:** tokens usados de memória, sem conferir `variables.css`; nenhuma verificação automática por token (PR-01).
- **Impacto:** (a) painel, Gestão de Vendas: selos de status de pagamento e pedido sem fundo, cor e borda, perdendo a semântica exigida por `design-system/pages/admin.md`; (b) vitrine: selos "Venda direta"/"Loja parceira" e botão "Esgotado" sem borda ou cor de estado; (c) cabeçalho público: botão "Entrar / Minha Conta" sem borda e sem transição, sobre fundo `#fafafa` em página `#f5f5f5` (**Indício**: contraste do contorno depende de validação visual). Afeta consistência entre público e painel e contraria `MASTER.md` §2 e §9.
- **Situação:** **parcialmente corrigido** (1 de 4 arquivos).

### DS-02 — Botões de marketplace com contraste insuficiente e hex avulso
- **Descrição:** `.linkShopee` usa `#fff` sobre `#ee4d2d` e `.linkAmazon` usa `#fff` sobre `#ff9900`, com texto `--font-size-xs` (12px), negrito, `min-height: 44px`.
- **Evidência (Confirmado por cálculo WCAG):** contraste ≈ **3,7:1** (Shopee) e ≈ **2,1:1** (Amazon), abaixo de 4,5:1 exigido para texto normal (`MASTER.md` §2 e §10). Mercado Livre (`#333` sobre `#ffe600`, ≈ 10:1) passa. Fonte de 12px também está abaixo do `--font-size-sm` previsto para botões (`ARQUITETURA_SITE_PUBLICO.md` §1.1 item 6).
- **Arquivos:** `components/Features/Products/styles/ProductCard.module.css` linhas ~174–187 (`.linkMercadoLivre`, `.linkShopee`, `.linkAmazon`).
- **Etapa:** projeto visual (decisão de cores de marca) e revisão de acessibilidade.
- **Causa/hipótese:** `MASTER.md` §7 autoriza cor de marca externa só na ação direta ao serviço, mas não registra a exceção de hex nem exige contraste. Origem anterior à janela; **verificado como estado atual**.
- **Impacto:** legibilidade do rótulo "Link para Shopee/Amazon" para baixa visão; hex fora de `variables.css` (anti-padrão do §9).
- **Situação:** aberto. Requer decisão do dono (ver ação M-01), pois muda aparência de marca.

### DS-03 — Estilo inline, campo duplicado e texto informativo em cor terciária
- **Descrição:** `AdminSales.js` define `ShippingTypeSelect` com `style={{…}}` próprio (label, contêiner e dica) em vez de usar o componente compartilhado de campo; a dica usa `--color-text-tertiary`. `checkout/[id].js` usa `style={{ marginTop… }}` em 5 pontos e `AdminSales.js` em cerca de 10.
- **Evidência (Confirmado):** `AdminSales.js` linhas 20–35, 489–493, 600 e 621; `pages/checkout/[id].js` linhas 999, 1008, 1129, 1169 e 1174. `git blame`: majoritariamente `6424780` (08/11), com ~22 linhas do checkout de `819bcb1` (13/11, dentro da janela). `MASTER.md` §9 proíbe "estilo inline no lugar de CSS Modules" e §2 restringe `--color-text-tertiary` a placeholder.
- **Etapa:** implementação.
- **Causa:** atalhos de espaçamento sem classe; reuso do componente `Input`/`Select` não conferido (hipótese).
- **Impacto:** manutenção e consistência; contraste da dica (`#a3a3a3`) abaixo de AA. Os valores inline usam tokens, então não há hex avulso.
- **Situação:** aberto.

### PR-01 — Correção e guard de tokens restritos a um único arquivo
- **Descrição:** a passada "Standards" (`75fb1cb`) e o teste novo cobrem só `CustomerPages.module.css`.
- **Evidência (Confirmado):** o teste está em `tests/unit/pages/minha-conta.test.js` e lê apenas esse CSS; não existe `stylelint` (nenhum `.stylelintrc*`; `package.json` sem a dependência); `npm run knip` e `lint:workflows` não verificam tokens. O mesmo defeito permaneceu em três arquivos (DS-01). Isto é **correção isolada com risco de inconsistência** (`§4.6` do pedido).
- **Etapa:** validação final.
- **Causa:** revisão orientada ao arquivo tocado, sem varredura global; guard escrito dentro do teste de uma página.
- **Impacto:** a mesma classe de erro pode voltar sem aviso (reincidência), como já ocorreu em 4 arquivos na mesma origem.
- **Situação:** aberto.

### PR-02 — Páginas do visitante e Gestão de Vendas sem override de design
- **Descrição:** `AGENTS.md` §4 manda persistir overrides em `design-system/pages/<pagina>.md`. Existem apenas `admin.md`, `home.md`, `login.md` e `posts.md`. O cabeçalho do `MASTER.md` (08/11) afirma especificar `/entrar`, `/minha-conta` e `/checkout/[id]`, mas o corpo não tem seção sobre elas (busca por `entrar|minha-conta|checkout` só encontra o próprio cabeçalho). `home.md` §198 cobre apenas o botão do cabeçalho.
- **Evidência (Confirmado):** listagem de `design-system/pages/` e `grep` em `MASTER.md`. Na janela, `/entrar` recebeu 283 linhas em `80478dd` (botão do Google com largura calculada, estados de carregamento) e `CustomerPages.module.css` recebeu ~150 linhas, sem contrapartida em `design-system/`.
- **Divergência documento × documento:** por `AGENTS.md` §0.2 item 4, **apontada ao dono; nada foi alterado** — decidir se o `MASTER.md` ou um novo override passa a ser a fonte dessas telas.
- **Etapa:** análise e planejamento (contexto de design).
- **Impacto:** o agente não tem contrato visual para as telas de maior mudança da semana; decisões ficam implícitas no CSS.
- **Situação:** aberto.

### PR-03 — Sem validação visual, responsiva ou de acessibilidade registrada
- **Descrição:** a Definição de pronto (§7) pede "Design segue o MASTER" e revisão do checklist; `MASTER.md` §10 pede 375/768/1024/1440, contraste e foco. Nenhum registro disso nos commits, ADRs ou logs da janela.
- **Evidência:** `cypress/e2e/` não tem teste de acessibilidade (`axe`/`a11y` ausentes em `package.json` e `cypress/`) nem captura visual; os testes de página verificam DOM e ícones; só um teste valida tokens, de um arquivo. Os defeitos DS-01 a DS-03 passam por testes e por `eslint` sem alerta (`logs/eslint.log` vazio).
- **Classificação:** **Hipótese / necessita investigação.** A validação pode ter ocorrido manualmente (o ADR-0042 cita validação ao vivo do Google), mas sem registro verificável para design.
- **Etapa:** validação final.
- **Impacto:** regressões visuais e de acessibilidade só aparecem em uso real.
- **Situação:** necessita investigação.

### PR-04 — Rastreabilidade das atividades de design
- **Descrição:** os 35 commits seguem o padrão `ATT - <tema>` e misturam código, documentação e arquivos gerados (`estrutura.html`, `estrutura.txt`, `docs/PROJECT_*`). Não há commit de design isolado e não é possível separar o trabalho de OpenCode e Antigravity.
- **Evidência:** `git log` da janela; `80478dd` altera 19 arquivos (auth, CSS, CSP, docs, testes e HTML gerado); histórico dos agentes indisponível (limitação 2).
- **Classificação:** **Hipótese** quanto ao efeito (dificulta auditar e reverter); a ausência de granularidade é **Confirmada**.
- **Etapa:** processo (comunicação e registro).
- **Impacto:** a auditoria semanal de design depende de inferência; difícil reverter só a parte visual.
- **Situação:** necessita investigação.

## 6.5 Pontos positivos

- **Documentação de arquitetura em dia onde houve mudança estrutural:** `ARQUITETURA_SITE_PUBLICO.md` foi atualizado em cada commit relevante da semana (Última atualização 19/11) e o privado em 14/11, última data com mudança no painel. Processo validado (evidência: `git log` dos dois arquivos).
- **Disciplina de tokens onde foi aplicada:** o CSS novo de 19/11 (`80478dd`) já usa `--border-width-1`, `--color-border-default`, `--transition-background` etc.; a passada `75fb1cb` corrigiu o arquivo inteiro e cobriu responsividade (`@media (max-width: 640px)` em `.narrowCard` e `.sectionCard`).
- **Ícones no padrão:** `chevronLeft` e `logout` entraram no `AppIcon` (`components/UI/icons.js`, mesmo traço) em vez de emoji ou SVG solto, com teste que impede o fallback "info". Nenhum emoji como ícone foi encontrado nas páginas auditadas.
- **Acessibilidade de base preservada:** o guard `prefers-reduced-motion` existe em `pages/styles/globals.css`; nenhum `outline: none` seco em `CustomerPages` e `AdminSales`; ambos têm `:focus`/`:focus-visible`.
- **Escopo protegido:** nenhum arquivo de abas, ordem de navegação ou regra de proteção foi alterado; mudanças dentro dos padrões do `AGENTS.md` §0.2.
- **Gate de qualidade ativo:** testes e cobertura verdes em 19/11 22:10–22:14 (235 suítes, 1998 testes), `eslint.log` vazio (0 linhas).
- **Sem decisão de arquitetura de design pendente de ADR:** nenhum ADR novo da janela (0038 a 0042) trata de design; as mudanças visuais seguiram o padrão do ADR-0036 já vigente.

## 6.6 Oportunidades de melhoria

| # | Oportunidade | Justificativa concreta |
|---|---|---|
| 1 | Verificação automática de tokens CSS para **todos** os `.css` | DS-01 permaneceu por 11 dias em 3 arquivos mesmo após uma correção parcial. |
| 2 | Contrato de design para `/entrar`, `/minha-conta`, `/checkout/[id]` | Maior volume de CSS novo da semana sem documento de referência (PR-02). |
| 3 | Registro curto de validação visual por entrega (viewports, foco, contraste) | `MASTER.md` §10 existe, mas não há evidência de execução (PR-03). |
| 4 | Contraste dos botões de marketplace | Falha de AA calculada (DS-02). |
| 5 | Usar `components/UI` e classes de módulo no lugar de estilo inline | Reduz duplicação em `AdminSales`/`checkout` e mantém a coerência público × painel (DS-03). |
| 6 | Mensagens de commit que indiquem a área (ex.: `design:`) | Permite auditar e reverter apenas a camada visual (PR-04). |

Nenhuma recomendação é estética: todas se apoiam em evidência de regra existente (`MASTER.md`, `AGENTS.md` ou WCAG).

## 6.7 Plano de Ação por prioridade

> **Nenhuma ação abaixo foi executada.** Implementar somente após autorização específica. Ordem de execução global: **A-01 → A-02 → M-01 → M-02 → M-03 → B-01 → M-04 → B-02 → B-03**.

### Prioridade alta (2 ações)

#### A-01 — Substituir os tokens inexistentes pelos equivalentes de `variables.css` (resolve DS-01)
- **Objetivo / problema:** restaurar bordas, transições e cores semânticas de status em `Home`, `ProductCard` e `AdminSales`.
- **Arquivos:** `pages/styles/Home.module.css` (`.accountLink`), `components/Features/Products/styles/ProductCard.module.css` (`.badgeInternal`, `.badgeExternal`, `.soldOutButton`), `components/Admin/styles/AdminSales.module.css` (subabas, caixas, selos).
- **Alterações recomendadas:** aplicar o **mesmo mapeamento já validado em `75fb1cb`**: `--border-width-thin → --border-width-1`; `--color-border-primary → --color-border-light` (ou `-default` onde o controle é interativo, como em `CustomerPages`); `--transition-colors → --transition-background, --transition-color` (+ `--transition-border` quando houver borda); `--color-X-bg/-dark/-border → --color-X-50/-800/-200` para `success`, `warning`, `error`, `info`.
- **Dependências e impactos:** muda aparência (selos ganham cor, botão ganha borda); alinha ao `admin.md` e ao padrão já usado em `CustomerPages`.
- **Riscos:** o selo de modalidade ficar mais forte que o esperado pelo dono; contraste de `--color-warning-800` sobre `-50`.
- **Cuidados:** não criar tokens novos nem renomear; reutilizar o mapeamento; não tocar nas variáveis dinâmicas de `Grid`/`Sidebar`; comparar com `CustomerPages.module.css` para manter paridade; conferir `design-system/pages/admin.md` e `home.md` §198 antes.
- **Validação:** varredura repetida retorna **0** tokens ausentes (exceto as 8 variáveis dinâmicas listadas em DS-01); inspeção visual em 375/768/1024/1440 do cabeçalho, vitrine e Gestão de Vendas; `npm test` e `npm run lint`.

#### A-02 — Transformar o guard de tokens em verificação global (resolve PR-01)
- **Objetivo / problema:** impedir reincidência de token inexistente em qualquer CSS.
- **Arquivos:** novo teste em `tests/unit/` (ou regra de CSS no gate) que percorra todos os `*.css` e compare com `pages/styles/variables.css`; remover/realocar o guard hoje dentro de `tests/unit/pages/minha-conta.test.js`.
- **Alterações recomendadas:** lista de exceções explícita e comentada para as variáveis dinâmicas definidas por componente (`--cols-*`, `--min-width`, `--stack-gap`, `--main-margin`); reportar arquivo e linha.
- **Dependências:** executar **depois de A-01**, senão o teste nasce vermelho. Não exige dependência nova (a varredura já foi feita com `grep`); se for preferido `stylelint`, é instalação e precisa de autorização (`AGENTS.md` §4 e §6).
- **Riscos:** falso positivo em variáveis locais; teste lento se mal escrito.
- **Cuidados:** não duplicar o guard existente (substituir); manter o padrão de testes do projeto.
- **Validação:** o teste falha ao reintroduzir um token falso e passa no estado corrigido; `npm test`.

### Prioridade média (4 ações)

#### M-01 — Decidir o contraste dos botões de marketplace (resolve DS-02)
- **Objetivo:** texto ≥ 4,5:1 nos botões Shopee e Amazon, sem perder a identificação da loja.
- **Arquivos:** `ProductCard.module.css` (`.linkShopee`, `.linkAmazon`, `.linkButton`); `design-system/MASTER.md` §7 (registrar exceção de cor de marca) — **só com autorização**, pois são arquivos protegidos de processo.
- **Alterações recomendadas (decisão do dono):** texto escuro (`--color-text-primary`) sobre o laranja da Amazon, ou fundo mais escuro da marca; elevar a fonte para `--font-size-sm`; registrar a exceção de hex de marca no `MASTER.md`.
- **Dependências/impactos:** aparência de marca; tem relação com o aviso de afiliados (§3.5).
- **Riscos:** descaracterizar a cor da marca parceira.
- **Cuidados:** manter o botão como ação direta do serviço (`MASTER.md` §7); não reutilizar a cor de marca fora dele.
- **Validação:** cálculo de contraste ≥ 4,5:1; inspeção em 375px.

#### M-02 — Definir o contrato de design das páginas do visitante (resolve PR-02)
- **Objetivo:** dar fonte de verdade a `/entrar`, `/minha-conta` e `/checkout/[id]`.
- **Arquivos:** `design-system/pages/` (novos overrides) ou seção própria em `MASTER.md`; ajuste do cabeçalho de `MASTER.md` que hoje declara uma especificação inexistente.
- **Alterações recomendadas:** descrever cartão estreito, botão do Google (largura 200–400px), estados de pagamento (PIX, cartão, boleto), selos de status e responsividade ≤ 640px, usando o que já está implementado (sem inventar padrão novo).
- **Dependências:** **decisão do dono** sobre onde documentar (§0.2 item 4); executar depois de A-01 para que o texto descreva o estado corrigido.
- **Riscos:** documentar comportamento que ainda é defeito.
- **Cuidados:** o override vence o MASTER (`AGENTS.md` §4); evitar duplicar `home.md` §198 e `login.md`.
- **Validação:** cada regra do novo texto confere com o CSS atual; data de "Última atualização" atualizada.

#### M-03 — Registrar validação visual, responsiva e de acessibilidade por entrega (resolve PR-03)
- **Objetivo:** tornar verificável o item "Design segue o MASTER" da Definição de pronto.
- **Arquivos:** hoje nenhum; possíveis: checklist no ADR/CHANGELOG da entrega e, se aprovado, teste Cypress com verificação de acessibilidade.
- **Alterações recomendadas:** registrar, por entrega de UI, viewports verificados (375/768/1024/1440), foco por teclado e contraste; avaliar teste de acessibilidade automatizado nas rotas `/`, `/entrar`, `/minha-conta`, `/checkout/[id]`.
- **Dependências:** autorização para qualquer dependência nova; estabilizar A-01 antes.
- **Riscos:** custo de manutenção dos testes; falsos positivos.
- **Cuidados:** não criar rotina paralela às de `AGENTS.md` §7; reutilizar o Cypress existente.
- **Validação:** a próxima auditoria encontra o registro para cada commit de UI.

#### M-04 — Padronizar mensagens de commit por área (resolve PR-04)
- **Objetivo:** separar trabalho de design e permitir auditoria e reversão.
- **Arquivos:** nenhum de código; convenção a ser discutida e, se aceita, registrada pelo dono em `AGENTS.md` (arquivo protegido).
- **Alterações recomendadas:** prefixo ou escopo curto (`design:`, `fix(css):`) e separar arquivos gerados (`estrutura.*`, `PROJECT_*`) do commit funcional.
- **Dependências:** decisão do dono; investigar se o OpenCode mantém histórico exportável.
- **Riscos:** burocracia sem ganho se não houver adesão.
- **Cuidados:** não reescrever histórico (`AGENTS.md` §6).
- **Validação:** na próxima janela, pelo menos os commits visuais são identificáveis sem abrir o diff.

### Prioridade baixa (3 ações)

#### B-01 — Substituir estilo inline por classes de módulo e reusar o campo compartilhado (resolve DS-03)
- **Objetivo:** consistência com o `MASTER.md` §9 e com o restante do painel.
- **Arquivos:** `components/Admin/AdminSales.js` (`ShippingTypeSelect`, linhas ~489–493 e 600–621), `pages/checkout/[id].js` (5 pontos).
- **Alterações:** mover para `AdminSales.module.css` e `CustomerPages.module.css`; verificar se `components/UI` (`Input`/`Select`) atende antes de manter o campo local; trocar `--color-text-tertiary` por `--color-text-secondary` nas dicas.
- **Dependências:** vem depois de A-01 (mesmos arquivos CSS).
- **Riscos:** regressão de espaçamento; testes de `AdminSales`.
- **Cuidados:** não criar novo componente se o existente servir; não refatorar além do inline.
- **Validação:** sem `style={{` de layout nesses pontos; testes de `AdminSales` e checkout passam; inspeção visual.

#### B-02 — Cobrir `.css` fora de `pages/styles` e `components/` no guard (complemento de A-02)
- **Objetivo:** garantir que o guard varra todo o repositório (43 arquivos hoje).
- **Cuidados:** excluir `node_modules`, `.next` e `coverage`. **Validação:** teste lista a contagem de arquivos varridos.

#### B-03 — Avaliar a exposição da rota `pages/design-system.js` (hipótese)
- **Objetivo:** confirmar se a página de demonstração fica acessível ao público em produção.
- **Evidência:** a rota existe (`pages/design-system.js`, última alteração em 10/07/2026); **não avaliada quanto à exposição**, por estar fora da janela e sem informação de configuração de produção.
- **Cuidados:** apenas investigar; qualquer mudança exige decisão do dono. **Validação:** conclusão registrada no próximo ciclo.

## 6.8 Pendências e acompanhamento

Para reavaliar no **Ciclo 2** (a partir de 26/11/2026):

1. **Validação futura — Opção 2B (`axe-core` + `cypress-axe` no Cypress):** item planejado mediante autorização futura do dono (a decisão atual manteve a **Opção 2A** em Jest sem instalar dependências). Especificação para implementação posterior:
   - **Pacotes necessários (sob autorização prévia):** `axe-core` e `cypress-axe` em `devDependencies` do `package.json`.
   - **Rotas-alvo:** `/`, `/blog`, `/entrar`, `/minha-conta` e `/checkout/[id]`.
   - **Exclusões obrigatórias:** excluir iframes e widgets de terceiros (embeds do Spotify em Músicas, YouTube em Vídeos, Google GSI em `/entrar` e scripts/iframes do Mercado Pago em `/checkout/[id]`) para evitar falsos positivos externos ao código do Caminhar.
   - **Critério de aceitação:** zero violações de severidade `critical` ou `serious` para WCAG 2.2 AA nas rotas próprias do projeto, executando apenas no fluxo E2E (`npm run test:e2e:isolated` / `npm run test:e2e`) sem onerar o `npm test` rápido do Jest.
2. **Inspeção visual ao vivo nos 4 viewports (`375×812`, `768×1024`, `1024×768` e `1440×900`):** tentativa no navegador integrado em 20/11/2026 foi bloqueada por permissão `execute_url` negada (`BLOCKED / ORIGIN_PERMISSION_REQUIRED`, `visited_origins: none`, `latest_screenshot: none` confirmados pelo host). A conferência visual ao vivo do botão `.accountLink`, dos cartões de `ProductCard`, de `/entrar` e de `Gestão de Vendas` permanece para verificação manual no navegador local com `npm run dev` em `http://localhost:3000`.
3. **Itens encerrados ou mitigados no Ciclo 1:** `DS-01` a `DS-03` e `PR-01` a `PR-03` (Opção 2A) estão cobertos pelos **7** invariantes de `tests/unit/tests-hygiene/css-tokens.test.js`; `PR-04` foi encerrado por decisão do dono (**Opção 1A**, mantendo o padrão atual `ATT - ...` sem alteração em `AGENTS.md`); `B-03` foi mitigado com `noindex, nofollow` e exclusão no sitemap.
4. **Acompanhamento de processo no próximo ciclo:** verificar se o histórico do OpenCode/ai-memory estará acessível e acompanhar eventuais novas alterações de CSS no período.

## 6.9 Conclusão

O fluxo de design da semana respeita o `AGENTS.md` nos pontos verificáveis: leu os documentos de arquitetura certos, manteve a identidade visual, atualizou a documentação nas mudanças estruturais e não alterou regras de proteção. A fragilidade está na **validação**: uma correção boa (`75fb1cb`) ficou limitada a um arquivo, e a verificação protegeu só esse arquivo, deixando 24 declarações com tokens inexistentes e efeito visual provável no painel, na vitrine e no cabeçalho público. Também não há registro verificável de validação visual/responsiva, nem contrato de design para as páginas do visitante.

**Próximos passos recomendados, depois da autorização:** A-01, depois A-02 (fecham o defeito e impedem a volta), seguidos de M-01 e M-02, que dependem de decisão do dono. Nada foi implementado nesta etapa.

## 6.10 Revisão pós-implementação e validação do processo (19/11/2026)

Após autorização do dono do projeto, todas as ações planejadas foram implementadas na sequência definida (**A-01 → A-02 → M-01 → M-02 → M-03 → B-01 → M-04 → B-02 → B-03**) e submetidas à revisão de processo e aos gates técnicos do repositório.

### Resumo do que foi implementado por ação

- **A-01 (DS-01 — Corrigido):** substituídos os tokens inexistentes em `pages/styles/Home.module.css` (`.accountLink` com `--border-width-1`, `--color-border-light` e `--transition-background/color/border/shadow`; `.settingsError` migrado para `--color-text-secondary`), `components/Features/Products/styles/ProductCard.module.css` (`.badgeInternal` com `--color-success-50`/`-800`/`-200`, `.badgeExternal` e `.soldOutButton` com `--border-width-1` e `--color-border-light`, `.stockHint` em `--color-text-secondary`) e `components/Admin/styles/AdminSales.module.css` (`.subTabsBar`, `.subTabButton`, `.filtersRow`, `.searchInput`, `.filterSelect` com `--border-radius-lg` e os 4 selos `.badgeApproved`, `.badgePending`, `.badgeRejected`, `.badgeInfo` nos tokens `-50`/`-800`/`-200`).
- **M-01 (DS-02 — Corrigido):** `.linkButton` elevado para `--font-size-sm` (`14px`) e `--font-weight-semibold`; contrastes de marca ajustados para conformidade WCAG AA (`≥ 4,5:1`): Mercado Livre (`#ffe600` + `--color-text-primary` `#171717`, **14,15:1**), Shopee (`#c53316` + `--color-text-inverse` `#fafafa`, **5,21:1**) e Amazon (`#ff9900` + `--color-text-primary` `#171717`, **8,37:1**), com a exceção e os pares documentados em `design-system/pages/home.md` §7.
- **B-01 (DS-03 — Corrigido):** removidas todas as ocorrências de `style={{` em `components/Admin/AdminSales.js` (8 ocorrências, substituídas pelas classes `.fieldWrapper`, `.fieldLabel`, `.fieldHint` em `--color-text-secondary`, `.ordersTableContainer`, `.ordersStatusMessage` e `.fullWidthControl` em `AdminSales.module.css`) e em `pages/checkout/[id].js` (5 ocorrências, substituídas por `.mt3`, `.mt4`, `.mt6` e `.summaryProductName` em `CustomerPages.module.css`).
- **A-02 e B-02 (PR-01 — Corrigido):** criado `tests/unit/tests-hygiene/css-tokens.test.js`, que varre todos os **43** arquivos `.css` do repositório contra `pages/styles/variables.css` (com suporte a propriedades definidas localmente e allowlist documentada para variáveis injetadas por `Grid.js` e `Sidebar.js`), testa sanidade do detector, bloqueia retorno de `style={{` nos arquivos auditados e verifica matematicamente o contraste WCAG AA (`≥ 4,5:1`) dos botões de marketplace. Removido o guard local duplicado de `tests/unit/pages/minha-conta.test.js`.
- **M-02 (PR-02 — Corrigido):** criado o override `design-system/pages/customer.md` cobrindo `/entrar`, `/minha-conta` e `/checkout/[id]`; adicionada a seção `## 5. Gestão de Vendas` em `design-system/pages/admin.md`; atualizada a linha 3 de `design-system/MASTER.md` preservando integralmente a numeração de linhas do arquivo.
- **M-03 (PR-03 — Opção 2A implementada; Opção 2B documentada para validação futura):** por decisão do dono em 20/11/2026, foi adotada a **Opção 2A** sem instalar novas dependências. O guard `tests/unit/tests-hygiene/css-tokens.test.js` foi ampliado de 4 para **7 testes** aprovados no Jest: (1) tokens `var(--*)` em todos os 43 `.css`, (2) sanidade do detector de tokens, (3) ausência de `style={{` em `AdminSales.js` e `pages/checkout/[id].js`, (4) contraste WCAG AA (`≥ 4,5:1`) dos botões de marketplace em `ProductCard.module.css`, (5) proibição de `outline: none` / `outline: 0` em seletores `:focus` / `:focus-visible` em todos os 43 `.css` (com sanidade), (6) par de foco duplo (`outline: 2px solid var(--color-focus-primary)` + `box-shadow: var(--color-focus-ring)`) em todos os blocos `:focus`/`:focus-visible` dos 4 CSS Modules auditados (`Home`, `CustomerPages`, `ProductCard`, `AdminSales`) e (7) presença do guard global `prefers-reduced-motion: reduce` em `pages/styles/globals.css`. A **Opção 2B** (`axe-core` + `cypress-axe` no Cypress) ficou formalmente documentada em §6.8 para validação futura. A inspeção visual ao vivo nos viewports `375`/`768`/`1024`/`1440` pelo navegador integrado foi bloqueada por permissão `execute_url` negada (`visited_origins: none`).
- **M-04 (PR-04 — Encerrado por decisão do dono: Opção 1A):** por decisão do dono em 20/11/2026, foi mantido o padrão atual de mensagens de commit (`ATT - ...`), sem adicionar nova regra em `AGENTS.md` e mantendo a filtragem por arquivos alterados para as auditorias futuras.
- **B-03 (Resolvido quanto à indexação):** adicionada `<meta name="robots" content="noindex, nofollow" />` em `pages/design-system.js` e incluído `'/design-system'` em `disallow` e `exclude` de `next-sitemap.config.js`, preservando a rota no código como consumidora dos componentes de `components/UI` e `components/Layout` para manter o `npm run knip` verde.

### Revisão do processo executado

1. **Aderência à hierarquia (`AGENTS.md` §0.1, §0.3, §4, §7):** todos os documentos pertinentes foram consultados antes das edições (`AGENTS.md`, `ARQUITETURA_SITE_PUBLICO.md`, `ARQUITETURA_SITE_PRIVADO.md`, `design-system/MASTER.md`, `home.md`, `admin.md`). Não houve mudança estrutural nas abas, rotas, campos ou permissões, mantendo `AGENTS.md` e os documentos de arquitetura intocados.
2. **Proteção de calibração do bench (`scripts/bench/ground-truth.js`):** a edição de `design-system/MASTER.md` restringiu-se à linha de cabeçalho sem alterar quebras de linha, e `pages/styles/variables.css` / `components/UI/Input.module.css` não foram tocados. Todos os **5** instrumentos do bench (`orchestrator`, `explorer`, `oracle`, `fixer`, `designer`) passaram com `ok: true` e `0` problemas.
3. **Checklist de pré-entrega (`MASTER.md` §10):** contraste AA verificado em código e por cálculo nos botões de marketplace e textos informativos; `:focus-visible` duplo preservado; zero tokens inexistentes nos 43 `.css`; zero estilos inline nos arquivos corrigidos; `prefers-reduced-motion` preservado; `knip` sem exports órfãos. Ponto fora do alcance desta execução: inspeção visual em navegador vivo (`localhost:3000`) nos quatro viewports.
4. **Gates executados após as edições:**
   - `npx jest tests/unit/tests-hygiene/css-tokens.test.js` (após ampliação da Opção 2A em 20/11): **1/1 suíte, 7/7 testes aprovados**.
   - `npx jest tests/unit/tests-hygiene/css-tokens.test.js tests/unit/pages/minha-conta.test.js tests/unit/components/Features/Products/ProductCard.test.js tests/unit/pages/entrar.test.js` (na entrega de 19/11, antes dos 3 invariantes extras da Opção 2A): **4/4 suítes, 32/32 testes aprovados**.
   - `npm test` (na entrega de 19/11): **236/236 suítes executadas aprovadas** (`8` suítes / `96` testes `skipped` — testes condicionais de banco/container), **2001 testes aprovados**, **6 snapshots aprovados** (`42,828 s`).
   - `npm run lint`, `npm run knip`, `npm run lint:workflows` e `npm run lint:chars`: reexecutados em 20/11 após a atualização final — todos aprovados com **0 erros** (`777 arquivo(s)` no `lint:chars`, `actionlint 1.7.12` sem erros, `knip` com `0 issues`).
   - `scripts/bench/ground-truth.js`: `orchestrator`, `explorer`, `oracle`, `fixer` e `designer` todos com `ok: true` e `0` problemas.

---

# Ciclo 2 — 23/11/2026

## 6.1 Identificação da auditoria

- **Data e horário da execução:** 23/11/2026, 12:00 (America/Sao_Paulo, BRT — `2026-11-23T12:00:51-03:00`).
- **Período auditado:** **16/11/2026 12:00 → 23/11/2026 12:00 (BRT)** (últimos 7 dias móveis exclusivos).
  - **Commits no período:** **39 commits** na branch `main` (`dc77185` de 16/11 12:24 até `ee4ed2e` de 22/11 17:18), dos quais **11 commits** tocaram diretamente UI, CSS, componentes visuais, páginas públicas/privadas ou `design-system/` (`80478dd`, `75fb1cb`, `f161227` em 19/11 — já cobertos na janela do Ciclo 1 — e **8 commits novos pós-Ciclo 1**: `a681cc5` em 20/11; `c1dd831`, `c64424a`, `54ed1f3`, `25081d9`, `00758a7`, `e934811`, `c676098` em 21/11; `ee4ed2e` em 22/11).
  - **Alterações locais não commitadas pré-existentes no working tree (23/11/2026):** 20 arquivos modificados antes do início desta auditoria, incluindo `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, `docs/AGENTS_OPERACAO.md`, `.opencode/oh-my-opencode-slim/designer_append.md`, `.opencode/oh-my-opencode-slim/orchestrator_append.md`, `.opencode/oh-my-opencode-slim.json`, `CHANGELOG.md` e `docs/melhoria_agente.md`. Todos foram apenas consultados e preservados intactos.
- **Executor:** Antigravity (auditoria semanal somente de análise e planejamento — nenhuma implementação autorizada).
- **Escopo da análise:** fluxo completo de design do Site Público e do Painel Administrativo (`/admin`) — aderência ao `AGENTS.md` e aos dois documentos de arquitetura, overrides em `design-system/`, tokens em `pages/styles/variables.css`, todos os 43 arquivos `.css`, componentes e páginas alterados na janela, responsividade, acessibilidade (contraste WCAG AA, foco duplo, semântica, teclado, `prefers-reduced-motion`), higiene de testes/gates e configuração dos agentes (`@designer` / `@oracle`). Fora de escopo: regras de negócio de Mercado Pago (`docs/melhoria_mercadopago.md`), OAuth Google (`docs/melhoria_google.md`) e CI/cobertura geral (`docs/retorno_da_semana.md`).
- **Fontes consultadas (somente leitura):**
  - Hierarquia normativa e arquitetura: `AGENTS.md` (completo), `docs/ARQUITETURA_SITE_PUBLICO.md` (completo), `docs/ARQUITETURA_SITE_PRIVADO.md` (completo), `docs/AGENTS_OPERACAO.md`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/designer_append.md`, `.opencode/oh-my-opencode-slim/orchestrator_append.md`, `docs/adr/0043-admin-inactivity-timeout-and-unified-401-session-guard.md`, `CHANGELOG.md`, `docs/melhoria_design.md` (Ciclo 1), `docs/melhoria_agente.md` e `docs/retorno_da_semana.md` (contexto cruzado).
  - Design System: `design-system/MASTER.md` e todos os 5 overrides em `design-system/pages/` (`admin.md`, `customer.md`, `home.md`, `login.md`, `posts.md`).
  - Git: `git log --since="2026-11-16T12:00:51-03:00" --until="2026-11-23T12:00:51-03:00"`, `git show` de `a681cc5`, `c1dd831`, `c64424a`, `54ed1f3`, `25081d9`, `00758a7`, `e934811`, `c676098`, `ee4ed2e`; `git diff` (somente leitura) do working tree pré-existente; `git blame`/`git log` para separar origem pré-existente de alterações na janela.
  - Código e estilos: `pages/styles/variables.css`, `pages/styles/Home.module.css`, `pages/styles/CustomerPages.module.css`, `pages/styles/Login.module.css`, `pages/blog/[slug].js`, `pages/blog/index.js`, `pages/blog/Blog.module.css`, `components/Features/Products/ProductList.js`, `ProductList.module.css`, `ProductCard.module.css`, `components/Features/Music/MusicGallery.js`, `MusicGallery.module.css`, `MusicCard.module.css`, `components/Features/Video/VideoGallery.js`, `VideoGallery.module.css`, `components/Admin/AdminDashboard.js`, `dashboard.module.css`, `components/Admin/AdminSales.js`, `AdminSales.module.css`, `components/Admin/AdminCrudBase.js`, `crud.module.css`, `tabs.module.css`, `components/UI/Button.module.css`, `Input.module.css`, `Pagination.module.css`.
  - Verificações automatizadas somente leitura executadas em 23/11/2026:
    - `npx jest tests/unit/tests-hygiene/css-tokens.test.js tests/unit/scripts/bench-ground-truth.test.js --no-coverage` → **2/2 suítes, 21/21 testes aprovados** (7/7 no guard CSS; 14/14 no canário do bench, com os 5 papéis `orchestrator`, `explorer`, `oracle`, `fixer`, `designer` calibrados).
    - `npm run knip` (0 issues), `npm run lint` (0 erros), `npm run lint:workflows` (`actionlint 1.7.12`, 0 erros), `npm run lint:chars` (0 erros em 785 arquivos).
    - `npm run models:check` → `NÃO VERIFICADO (spawnSync opencode ENOENT)`; sintaxe de `.opencode/oh-my-opencode-slim.json` válida (preset `zen`, 6 modelos, 1 reserva).
    - Varreduras estáticas em memória (`node -e`, sem gravar arquivos): 43 arquivos `.css` contra 348 tokens de `variables.css` (tokens, hex fora de `variables.css`, blocos `:focus`/`:focus-visible`, `outline: none`, `--color-text-tertiary`); todos os `.js`/`.jsx` em `pages/` (exceto `api/`) e `components/` para `style={{`, hex literal e emojis; cálculo exato de contraste WCAG 2.x para 23+ pares de cores.
    - Timestamps de logs locais: `logs/tests-output.log` (22/11 17:16), `logs/coverage-output.log` (22/11 17:18), `logs/eslint.log` (21/11 18:09, 0 bytes).
- **Limitações registradas (conforme `AGENTS.md` §3 e §0.3 item 6):**
  1. **MCP `ai-memory` negado por permissão** nesta execução (`memory_briefing`, `memory_recent`, `memory_read_page`, `memory_query`): nenhum contorno por shell foi tentado. Trabalhou-se com o resumo injetado no `SessionStart` + Git + código + ADRs. **Aviso sinalizado ao operador:** o hook `SessionStart` reportou **20 warnings em `_lint/report.md`** do `ai-memory` (não legíveis sem o MCP).
  2. **Atribuição individual OpenCode × Antigravity indisponível:** todos os 39 commits têm autor Git único (`caminhar`) e o histórico local do OpenCode não está acessível no sandbox; portanto a separação por agente por commit é `NÃO DETERMINADO`.
  3. **`npm run models:check` retornou `NÃO VERIFICADO`:** esperado fora do host do OpenCode (`spawnSync opencode ENOENT`); o catálogo vivo dos modelos (`designer`: `opencode/big-pickle`; `oracle`: `opencode/beam-free` no working tree) precisa ser verificado no host do OpenCode.
  4. **Sem renderização em navegador vivo nesta rodada:** por ser auditoria somente de leitura/análise, não foi aberto navegador nem capturado screenshot. Aspectos dependentes de renderização real (ex.: `.statColumns` em 375px e largura da barra de filtros de `ProductList` em 1024–1440px) são classificados explicitamente como **Indício**.
  5. **`.env*` não lido** (`AGENTS.md` §6).

## 6.2 Resumo do diagnóstico

O período de **16/11 a 23/11/2026** marcou um **salto real de maturidade** no fluxo de design em comparação ao Ciclo 1: todas as 9 ações do Ciclo 1 (`A-01` a `B-03`) foram executadas em `a681cc5` (20/11), zerando os 24 tokens inexistentes (`DS-01`), corrigindo o contraste dos botões de marketplace (`DS-02`), criando `design-system/pages/customer.md` (`PR-02`) e instalando o guard permanente `tests/unit/tests-hygiene/css-tokens.test.js` com 7 invariantes (`PR-01`/`PR-03` Opção 2A). Além disso, entre 21/11 e 22/11, houve **alta atividade visual e estrutural** (8 commits pós-Ciclo 1) acompanhada, na maioria dos casos, de atualização síncrona dos overrides (`home.md`, `admin.md`, `login.md`) e dos documentos de arquitetura.

Contudo, a auditoria identificou **7 novos problemas** (4 de implementação: `DS-04` a `DS-07`; 3 de processo: `PR-05` a `PR-07`) e **1 reincidência de problema do Ciclo 1** (`PR-03`), revelando dois padrões centrais:
1. **Proteção assimétrica e intervenções parciais (`DS-04` + `PR-05`):** embora `css-tokens.test.js` vigie tokens `var(--*)` e `outline: none` em todos os 43 `.css`, seus guards de `style={{` (2 arquivos) e de par de foco duplo (4 arquivos) ficaram presos ao recorte do Ciclo 1. No dia seguinte (`21/11`), o commit `54ed1f3` editou `pages/blog/[slug].js` corrigindo apenas o botão "Voltar" e deixando intactos no mesmo arquivo **12 `style={{`**, **2 falhas severas de contraste WCAG AA** (WhatsApp `1,98:1` e data do artigo `2,31:1` em `--color-text-tertiary`), zoom de imagem inacessível por teclado e ausência de `skip-link`/`<main>`.
2. **Desalinhamentos residuais em telas editadas na semana e ausência de validação visual ao vivo (`DS-05`, `DS-06`, `PR-03`, `PR-06`):** `AdminSales` (`Pedidos`) ainda destoa de `AdminCrudBase`/`AdminAudit` (busca sem lupa nem botão limpar; `.subTabButton` em `6px` em vez de `8px`; `:focus-visible` sem `border-color`), `CustomerPages.module.css` mistura raios `6px` e `8px`, a barra `Dicas` de `AdminDashboard` (`--color-secondary-700`) mede **4,09:1** (< 4,5:1 AA apesar da afirmação em `ARQUITETURA_SITE_PRIVADO.md` §4.1), e os **6 commits visuais de 21/11** foram entregues sem registro de inspeção em viewports (`375/768/1024/1440`) nem validação ao vivo.

### Diferenciação temporal (regra de temporalidade)
- **Aconteceu na janela (`16/11 12:00 → 23/11 12:00`):** implementação completa do Ciclo 1 (`a681cc5`, 20/11); ajustes de barra de filtros (`c1dd831`), rolagem (`c64424a`) e botão Voltar do post (`54ed1f3`); ampliação da Visão Geral para 8 cartões/barras (`25081d9`); filtro `modality=external` em Produtos (`00758a7`); banner `.sessionNotice` no login (`e934811`, ADR-0043); cabeçalho/botões/ícone/CSV de `AdminSales` (`c676098`) e pré-contagem `Pedidos` (`ee4ed2e`); saneamento no working tree (23/11, não commitado) de `designer_append.md` e `AGENTS.md` §7.1–§7.2.
- **Pré-existente (anterior a 16/11), exposto ou mantido durante o período:** corpo inline de `pages/blog/[slug].js` (exposto durante `54ed1f3`), cor `--color-secondary-700` da barra `Dicas` em `AdminDashboard.js` (07/11, reafirmada como AA em `25081d9`), raios `6px` em `CustomerPages.module.css` (cristalizados em `customer.md` em 19/11), `Login.module.css` com `12px` e `rgba(...)` (revisitado em `e934811`), `Pagination.module.css` `.totalInfo` em `--color-text-tertiary`, `pages/404.js` inline e 10 emojis de demonstração em `pages/design-system.js` (tocado em `a681cc5`).

### Validação crítica do fluxo (10 critérios)

| # | Critério avaliado | Resultado | Evidência / Classificação |
|---|---|---|---|
| 1 | Instruções do `AGENTS.md` seguidas corretamente | **Parcial (em melhoria)** | **Confirmado:** arquitetura e overrides atualizados em 5 de 6 commits visuais pós-Ciclo 1; porém `54ed1f3` não checou o restante do arquivo nem `posts.md`, e `AGENTS.md` §7.2 (reforçando irmãos + `css-tokens.test.js`) só entrou no working tree em 23/11. |
| 2 | Agentes executando tarefas de design adequadamente | **Parcial (`NÃO DETERMINADO` por agente)** | **Indício / Confirmado em artefatos:** qualidade de tokens e testes melhorou muito pós-`a681cc5`, mas `AdminSales` precisou de 5 commits em 3 dias para convergir (`a681cc5`→`ee4ed2e`) e `designer_append.md` esteve contraditório até 23/11. |
| 3 | Análises acontecendo antes das implementações | **Parcial** | **Confirmado:** `a681cc5`, `25081d9`, `e934811` (ADR-0043) e `c676098` refletem análise prévia e atualização de spec; já `54ed1f3` e `c64424a` evidenciam correções reativas pontuais sem análise de irmãos/arquivo inteiro. |
| 4 | Arquivos corretos identificados e utilizados | **Sim (com ressalva em irmãos)** | **Confirmado:** nenhum componente duplicado novo foi criado na janela (`AdminCrudBase`, `Button`, `AppIcon`, `Blog.module.css` foram reutilizados); faltou inspecionar arquivos irmãos (`MusicGallery`/`VideoGallery`, `pages/blog/index.js`). |
| 5 | Divergências entre arquitetura documentada e código real | **Sim (3 pontuais de design)** | **Confirmado:** (a) `ARQUITETURA_SITE_PRIVADO.md` §4.1 afirma AA `≥ 4,5:1` nas 8 barras, mas `Dicas` (`--color-secondary-700`) é `4,09:1`; (b) §1.1 item 7 exige lupa + limpar na busca admin, ausentes em `AdminSales` (`Pedidos`); (c) `MASTER.md` §5/§1.1 exige `8px` (`--border-radius-lg`) em controles, mas `AdminSales` `.subTabButton` e `CustomerPages` usam `6px`. *(Divergências não-visuais de API/status já foram saneadas no working tree de 23/11 pela auditoria de agentes.)* |
| 6 | Procedimentos redundantes ou desnecessários | **Baixo (saneado)** | **Confirmado:** o guard duplicado em `minha-conta.test.js` foi removido em `a681cc5`. Permanece apenas ruído de arquivos gerados (`estrutura*.html`/`tree.txt`) misturados em commits funcionais (`PR-04`, encerrado pelo dono). |
| 7 | Problemas identificados recebendo soluções definitivas | **Sim para Ciclo 1; parcial para novos** | **Confirmado:** `DS-01` e `DS-02` estão resolvidos definitivamente com teste; `DS-03` e `PR-01` tiveram solução definitiva nos arquivos originais, mas escopo restrito permitiu recorrência de classe (`DS-04`, `PR-05`). |
| 8 | Validações realizadas são suficientes | **Não (lacuna em validação visual e cobertura do guard)** | **Confirmado:** gates estáticos e 2.090 testes Jest garantem integridade funcional e de tokens, mas faltam inspeção visual nos 4 viewports (`PR-03`) e ampliação de `css-tokens.test.js` para `style={{` e `:focus` globais (`PR-05`). |
| 9 | Melhorias propostas preservam funcionamento atual | **Sim** | **Confirmado:** nenhuma regra de proteção (§8 público / §9 privado) foi quebrada na janela; todas as ações do Ciclo 2 preservam navegação horizontal pública, sidebar lateral privada, abas, permissões e contratos de API. |
| 10 | Oportunidades para tornar o fluxo mais eficiente e previsível | **Sim** | **Confirmado:** consolidar baseline global no `css-tokens.test.js` (`C2-A02`), checklist curto de validação visual em viewports (`C2-M04`), commitar o alinhamento de `designer_append.md`/`AGENTS.md` (`C2-M03`) e fechar `DS-04`/`DS-05`/`DS-06`. |

## 6.3 Fluxo de trabalho identificado

### 4.1 Rotinas e atores
- **Fluxo prescrito (`AGENTS.md` §0–§7 + working tree 23/11):**
  1. Identificação da área (Público, Privado ou ambos) e leitura obrigatória de `ARQUITETURA_SITE_PUBLICO.md` (§1.1, §2, §7, §8) e/ou `ARQUITETURA_SITE_PRIVADO.md` (§1.1, §2, §8, §9).
  2. Leitura/atualização de `design-system/MASTER.md` e do override `design-system/pages/<pagina>.md` **antes** de codar (§4).
  3. No `oh-my-opencode-slim` (OpenCode): `orchestrator` (`deepseek-v4.1-flash-free`, reserva `nemotron-3.5-super-vl-free` no working tree 23/11) → `explorer` (`hy4-flash-free`, trocado na noite de 23/11 por latência medida — ADR-0008 §"23/11/2026") → `designer` (`big-pickle` + skill `ui-ux-pro-max`, sem MCPs) → `fixer` (`iceman-free`) → `oracle` (`beam-free` + `frontend-checklist-global` + MCP `frontend-checklist`). Fora do slim (Antigravity), o mesmo agente executa as fases sequencialmente usando guardrails locais (`frontend-checklist-global` + `MASTER.md`).
  4. Fechamento pela Definição de Pronto (§7): testes (`npm test`), canário `bench-ground-truth.test.js` (que vigia `MASTER.md`, `variables.css`, `components/UI/{Button,Input,BaseCard}.module.css`), guard `css-tokens.test.js`, `npm run knip`, `npm run lint:workflows`, `npm run lint` e atualização de arquitetura/data em mudança estrutural.
- **Rotinas padronizadas nesta janela:** criação do guard automatizado `tests/unit/tests-hygiene/css-tokens.test.js` (`a681cc5`) e inclusão explícita dele e do canário de design no `AGENTS.md` §7.1–§7.2 (working tree 23/11).
- **Rotinas ainda sem padronização efetiva:** validação visual nos 4 viewports (`375/768/1024/1440`) e checagem de contraste/acessibilidade em navegador real (`PR-03`).

### 4.2 Etapas e 4.3 Processos observados na janela (`16/11–23/11`)
1. **Recebimento e compreensão:** correções e evoluções visuais surgiram de duas frentes — (a) execução estruturada do Plano de Ação do Ciclo 1 (`a681cc5`) e de entregas planejadas com ADR (`25081d9`, `e934811` / ADR-0043); (b) ajustes pontuais de usabilidade detectados no uso (`c1dd831`, `c64424a`, `54ed1f3`, `00758a7`, `c676098`, `ee4ed2e`).
2. **Consulta prévia e atualização documental:** nos commits estruturais ou de layout (`a681cc5`, `c1dd831`, `25081d9`, `e934811`, `c676098`), os overrides em `design-system/pages/` e/ou `ARQUITETURA_SITE_PRIVADO.md` foram atualizados **no mesmo commit** — salto claro em relação ao Ciclo 1. Exceção: `54ed1f3` (`pages/blog/[slug].js`) não atualizou nenhum override (não existe spec para `/blog/[slug]`).
3. **Execução e validação:** todos os 8 commits pós-Ciclo 1 vieram acompanhados de testes unitários/integração dedicados (ex.: `AdminSales.test.js` +466 linhas entre `c676098` e `ee4ed2e`, `AdminDashboard.test.js` +173 linhas, `ProductList.test.js` +57 linhas, `blog.slug.test.js` +14 linhas) e mantiveram os gates estáticos 100% verdes (`241 suítes / 2.090 testes` em 22/11; `knip`/`eslint`/`lint:workflows`/`lint:chars`/`bench-ground-truth` verdes em 23/11). A lacuna de processo permanece na **revisão visual e de escopo ampliado** (arquivo inteiro + módulos irmãos + viewports).
4. **Conflito de instruções de agente detectado e em saneamento:** durante toda a janela até 23/11, `.opencode/oh-my-opencode-slim/designer_append.md` ainda instruía `design-system/<projeto>/MASTER.md` e `"HTML + Tailwind"`. Em 23/11 (working tree, ainda não commitado), esse anexo foi corrigido e `AGENTS.md` §2 passou a declarar precedência explícita sobre `*_append.md`.

### 4.6 Procedimentos que devem ser evitados (reforço baseado em ocorrências reais da janela)
- **Correções parciais em arquivo já aberto:** editar o topo de um arquivo com dívida visual (como `54ed1f3` em `pages/blog/[slug].js`) sem revisar nem registrar as 12 declarações `style={{` e falhas de contraste logo abaixo.
- **Guards automatizados restritos apenas aos arquivos do incidente anterior:** manter allowlists fechadas de 2 ou 4 arquivos em `css-tokens.test.js` gera falsa sensação de cobertura global (`PR-05`).
- **Ajustes em um módulo sem conferir irmãos e consumidores:** corrigir rolagem só em `ProductList.js` sem avaliar `MusicGallery`/`VideoGallery`, ou alterar `AdminSales` em 5 rodadas separadas por desalinhamento com `AdminCrudBase`, `AppIcon` (`"products"` vs `"package"`), `exportToCSV` e atalhos de `AdminDashboard`.
- **Cristalizar desvios do CSS ao escrever overrides:** transcrever `--border-radius-md` em `customer.md` quando `MASTER.md` §5 define `--border-radius-lg`, sem decisão explícita de override.
- **Criar componentes duplicados, hex avulsos fora de exceção documentada ou `style={{` de layout:** preservar reuso de `components/UI/` (`Button`, `Input`, `BaseCard`, `Modal`, `Pagination`, `AppIcon`) e `pages/styles/variables.css`.
- **Misturar padrões de navegação entre ambientes:** manter navegação horizontal exclusiva no Site Público e barra lateral esquerda recolhível exclusiva no `/admin`.

### 4.7 Correções realizadas nos últimos 7 dias (evidência de execução e validação)

| Data / Commit | Escopo / Problema resolvido | Aderência aos padrões | Retrabalho / Pendência |
|---|---|---|---|
| 19/11 `80478dd` + `75fb1cb` + `f161227` | UI do Google Sign-In em `/entrar` (`CustomerPages.module.css`), ícones `chevronLeft`/`logout` no `AppIcon`, remoção de botão morto quando não configurado | Alta em `CustomerPages` (tokens e `@media 640px`), mas `75fb1cb` corrigiu 1 de 4 arquivos (`DS-01`) | Gerou `a681cc5` no dia seguinte; cobertura funcional validada ao vivo (ADR-0042) |
| 20/11 `a681cc5` | Implementação integral do Ciclo 1 (`DS-01`..`DS-03`, `PR-01`..`PR-04`, `B-03`): 24 tokens corrigidos, contraste AA Shopee/Amazon/ML, 0 `style={{` em `AdminSales`/`checkout`, `customer.md`, `css-tokens.test.js` (7 testes), `noindex` em `design-system.js` | Alta — respeitou `bench-ground-truth` (5/5 `ok: true`) e todos os gates | Sem retrabalho nos itens fechados; inspeção visual em 4 viewports ficou bloqueada por permissão (`PR-03`) e escopo do guard ficou restrito em 2 testes (`PR-05`) |
| 21/11 `c1dd831` | Alinhamento em linha única da barra de filtros de `ProductList` em desktop (`ProductList.module.css` + `home.md`) | Alta — usou tokens, manteve `44px`, atualizou `home.md` | Sem inspeção visual registrada em 1024/1440/375 (`PR-03`) |
| 21/11 `c64424a` | Corrigida rolagem indesejada ao carregar/filtrar `ProductList.js` (`scrollIntoView` restrito à troca de página + teste) | Boa — comportamento limpo com teste unitário | Não verificou irmãs `MusicGallery`/`VideoGallery` (`DS-07`) |
| 21/11 `54ed1f3` | Alinhado link `← Voltar` e container `<article>` de `pages/blog/[slug].js` via `Blog.module.css` (`.postBackLinkWrapper`, `.article`, `.backLink` 44px + foco duplo) | **Parcial** — deixou 12 `style={{`, data `2,31:1`, WhatsApp `1,98:1` e zoom inacessível no mesmo arquivo (`DS-04`) | **Correção incompleta** — exige ação `C2-A01` |
| 21/11 `25081d9` | Visão Geral ampliada para 8 cartões/barras (`Gestão de Vendas` largo em 2 colunas + `Produtos Internos`), atualizando `dashboard.module.css`, `admin.md` e `ARQUITETURA_SITE_PRIVADO.md` | Alta nos 2 itens novos (barras AA `6,42:1` e `6,79:1`, foco duplo, `admin.md` atualizado) | Manteve barra `Dicas` em `4,09:1` e requer conferência de `.statColumns` em 375px (`DS-06`); gerou ajustes subsequentes em `00758a7`/`ee4ed2e` |
| 21/11 `00758a7` | Filtro `modality=external` na `Gestão de Produtos` (`AdminProducts`/`AdminCrudBase`/`useAdminCrud`) garantindo paridade com o cartão da Visão Geral | Alta — estendeu `AdminCrudBase` sem duplicar componente | Sem retrabalho |
| 21/11 `e934811` | Banner `.sessionNotice` (`role="status"`, `--color-warning-50`/`-800`/`-200`, contraste `6,84:1`) em `pages/login.js`, `Login.module.css` e `login.md` (ADR-0043) | Alta na parte nova — tokens canônicos, contraste AA e ADR | `login.md` ficou sem `Última atualização:` e com notas antigas (`PR-06`) |
| 21/11 `c676098` | Alinhamento do cabeçalho e botões `Sincronizar MP`/`Exportar CSV` de `AdminSales` (`Pedidos Internos`), correção do ícone inexistente `"products"` → `"package"`, correção da assinatura `exportToCSV`, atualização de `admin.md` | Alta — reaproveitou `crudStyles.sectionHeader` e `<Button>` com `.buttonLabel` | Retrabalho sobre entregas anteriores (`AdminSales`); busca sem lupa/limpar e `.subTabButton` `6px` permaneceram (`DS-05`) |
| 22/11 `ee4ed2e` | Pré-carregamento silencioso da contagem da subaba `Pedidos` em `AdminSales.js` (evitando `Pedidos (0)` falso ao entrar via atalho `Produtos Internos`) | Alta — corrigiu inconsistência visual de estado inicial + testes | 5º ajuste em `AdminSales` na janela; encerrado com testes |
| 23/11 *(working tree, não commitado)* | Alinhamento de `.opencode/oh-my-opencode-slim/designer_append.md` (CSS Modules + `design-system/MASTER.md`), `AGENTS.md` (§0.3, §2, §3, §7.1, §7.2) e documentos de arquitetura | Alta — elimina conflito normativo histórico do `@designer` | Pendente de commit e validação de `models:check` no host OpenCode (`PR-06`/`PR-07`) |

## 6.4 Problemas encontrados

### Reavaliação dos itens do Ciclo 1 (`DS-01`..`DS-03`, `PR-01`..`PR-04`)
- **`DS-01` (Tokens inexistentes):** **Corrigido e mantido verde** em 23/11 (`css-tokens.test.js` → 0 violações em 43 `.css`). Sem reincidência.
- **`DS-02` (Contraste botões de marketplace):** **Corrigido e mantido verde** em 23/11 (Mercado Livre `14,15:1`, Shopee `5,21:1`, Amazon `8,37:1`). *Recorrência da mesma classe (botão externo com hex avulso e contraste < 4,5:1)* identificada em `pages/blog/[slug].js` → registrada em **`DS-04`**.
- **`DS-03` (Estilo inline e `--color-text-tertiary` em `AdminSales`/`checkout`):** **Corrigido nos 2 arquivos originais** (0 `style={{` confirmados em 23/11). *Recorrência da mesma classe* identificada em `pages/blog/[slug].js` (`54ed1f3`) → registrada em **`DS-04`**.
- **`PR-01` (Correção/guard restrito a 1 arquivo):** **Corrigido para tokens `var(--*)` e `outline: none` em 43 `.css`**. *Recorrência parcial de escopo* nos demais invariantes de `css-tokens.test.js` (`style={{` em 2 arquivos; foco duplo em 4 arquivos) → registrada em **`PR-05`**.
- **`PR-02` (Overrides ausentes para visitante/Vendas):** **Corrigido** (`customer.md` criado; `admin.md`, `home.md`, `login.md` atualizados). *Lacunas residuais de sincronia* em `login.md`, `posts.md`, `customer.md` e `/blog` → registradas em **`PR-06`**.
- **`PR-03` (Validação visual/responsiva/acessibilidade — REINCIDÊNCIA):** **Parcialmente corrigido.** Opção 2A no Jest está ativa e passando (7 testes), porém **reincidiu nos 6 commits visuais de 21/11** (`c1dd831`, `c64424a`, `54ed1f3`, `25081d9`, `e934811`, `c676098`), nenhum deles com registro verificável de inspeção nos 4 viewports (`375/768/1024/1440`), teclado ou navegador real. A inspeção ao vivo pendente desde 20/11 e a Opção 2B (`axe-core` + `cypress-axe`) seguem abertas.
- **`PR-04` (Mensagens de commit `ATT - ...`):** **Encerrado por decisão do dono (Opção 1A, 20/11)** — decisão preservada sem reabertura.

---

### Novos problemas identificados no Ciclo 2

#### DS-04 — Correção parcial em `pages/blog/[slug].js` (`54ed1f3`): 12 estilos inline, 2 falhas WCAG AA (WhatsApp 1,98:1 e data 2,31:1), zoom inacessível por teclado e ausência de `skip-link`/`<main>`
- **Classificação:** **Confirmado** *(recorrência de classe de `DS-02` e `DS-03` em arquivo editado na janela)*.
- **Descrição:** Ao ajustar o botão "Voltar" no commit `54ed1f3` (21/11), apenas 3 `style={{` no topo de `pages/blog/[slug].js` foram migrados para `Blog.module.css`, mantendo imediatamente abaixo 12 blocos `style={{`, hexes avulsos, texto informativo em `--color-text-tertiary`, contraste reprovado no botão do WhatsApp, imagem clicável sem acesso por teclado, salto de heading e ausência de landmarks de acessibilidade.
- **Evidências:**
  - `pages/blog/[slug].js` L67, L68, L69, L78, L85, L100, L104, L105, L106, L111, L120, L138: **12 `style={{`** (viola `MASTER.md` §9).
  - `pages/blog/[slug].js:69`: data de publicação em `color: 'var(--color-text-tertiary)'` (`#a3a3a3`) sobre `--color-bg-secondary` (`#f5f5f5`) = **2,31:1** (< 4,5:1; viola `MASTER.md` §2 e §9).
  - `pages/blog/[slug].js:111,120,138`: botões de compartilhamento com hexes avulsos (`#3b5998` = 6,84:1; **`#25D366` + `white` = 1,98:1 — reprovado WCAG AA**; `#C13584` = 5,11:1), `borderRadius: '6px'` (vs `8px` `--border-radius-lg`), altura < 44px (`padding: '10px 20px'` + ícone `18px`), sem `:focus-visible` de anel duplo, `<svg>` inline sem `aria-hidden="true"`/`focusable="false"` e `<button>` na L125 sem `type="button"`.
  - `pages/blog/[slug].js:76-80`: `<div data-testid="image-zoom-container" onClick={() => setIsImageZoomed(true)}>` com `cursor: 'zoom-in'` sem `<button>` nem `role`/`tabIndex`/`onKeyDown`/foco visível.
  - `pages/blog/[slug].js:68,105`: salto de hierarquia `<h1>` → `<h3>` (sem `<h2>`).
  - Comparação com irmão `pages/blog/index.js:57,76`: `index.js` tem `<a href="#main-content" className="skip-link">` e `<main id="main-content">`, ausentes em `[slug].js`.
- **Arquivos/componentes relacionados:** `pages/blog/[slug].js`, `pages/blog/Blog.module.css`, `pages/blog/index.js`, `tests/unit/pages/blog.slug.test.js`.
- **Etapa em que ocorre:** implementação e revisão de entrega (`54ed1f3`).
- **Causa identificada:** ajuste estritamente pontual no botão "Voltar" sem auditoria do arquivo completo nem proteção de `pages/blog/[slug].js` no guard `css-tokens.test.js` (`PR-05`).
- **Impactos:** baixa legibilidade da data e do botão WhatsApp para pessoas com baixa visão; usuários de teclado/leitores de tela não conseguem acionar o zoom da imagem nem pular para o conteúdo principal; inconsistência visual e de manutenção na página pública de leitura de artigos.
- **Situação atual:** **aberto** (Prioridade Alta).

#### DS-05 — Inconsistências de busca, foco e raios em `AdminSales` (`Pedidos`) e mistura de `--border-radius-md`/`-lg` em `CustomerPages` (e `Login`)
- **Classificação:** **Confirmado**.
- **Descrição:** Controles interativos editados na janela (`a681cc5`, `c676098`, `e934811`) apresentam desvios de padronização em relação ao `MASTER.md` §5, `ARQUITETURA_SITE_PRIVADO.md` §1.1 itens 5 e 7, `ARQUITETURA_SITE_PUBLICO.md` §1.1 item 5 e aos componentes irmãos.
- **Evidências:**
  - `components/Admin/AdminSales.js:506-516` e `components/Admin/styles/AdminSales.module.css:67-88`: o campo de busca de `Pedidos` é um `<input>` puro sem ícone `AppIcon name="search"` nem botão interno `×` de limpar (ao contrário de `AdminCrudBase.js:278-308`, `AdminAudit.js` e `design-system/pages/admin.md` §4); além disso, `.searchInput:focus-visible`/`.filterSelect:focus-visible` omite `border-color: var(--color-primary-500)` e usa `:focus-visible` em vez de `:focus` (divergindo de `Input.module.css:42` e `ProductList.module.css:84,221`).
  - `components/Admin/styles/AdminSales.module.css:21`: `.subTabButton` usa `border-radius: var(--border-radius-md)` (`6px`), divergindo de `design-system/pages/admin.md` §3 (`--border-radius-lg` `8px`) e de `components/Admin/styles/tabs.module.css:105` (`--border-radius-lg --border-radius-lg 0 0`).
  - `pages/styles/CustomerPages.module.css`: mistura `--border-radius-md` (`6px`) em `.backLink` (L41), `.modeTabButton` (L83), `.input`/`.select` (L133) e `.paymentMethodOption` (L379) com `--border-radius-lg` (`8px`) em `.googleButton` (L250) e `<Button>` (`Button.module.css:10`), contrariando `MASTER.md` §5 (`8px` em campos e botões).
  - `pages/styles/Login.module.css:163,188,195` *(origem pré-existente, arquivo revisitado em `e934811`)*: `.input` usa `--border-radius-xl` (`12px`) em vez de `--border-radius-lg` (`8px`), e `.inputInvalid` usa `rgba(239, 68, 68, 0.1)` literal em vez do token já existente `--color-error-halo` (`variables.css`, usado em `Input.module.css:190`).
- **Arquivos/componentes relacionados:** `components/Admin/AdminSales.js`, `components/Admin/styles/AdminSales.module.css`, `pages/styles/CustomerPages.module.css`, `design-system/pages/customer.md`, `pages/styles/Login.module.css`, `design-system/pages/login.md`.
- **Etapa em que ocorre:** implementação e criação/atualização de overrides.
- **Causa identificada:** criação/edição isolada de CSS Modules sem conferência cruzada contra `AdminCrudBase`, `tabs.module.css`, `Input.module.css` e `MASTER.md` §5.
- **Impactos:** quebra sutil de unidade visual entre telas do painel (`Pedidos` vs demais CRUDs/subabas) e entre telas do visitante (`/entrar`, `/checkout/[id]`, `/login`) e o restante do Site Público.
- **Situação atual:** **aberto** (Prioridade Média).

#### DS-06 — Contraste abaixo de WCAG AA na barra `Dicas` de `AdminDashboard` (`4,09:1`) e aperto potencial de `.statColumns` em 375px (`25081d9`)
- **Classificação:** **Confirmado** (contraste da barra `Dicas`) / **Indício** (layout de `.statColumns` em 375px).
- **Descrição:** Em `25081d9` (21/11), `AdminDashboard` passou a exibir 8 cartões e 8 barras, e `ARQUITETURA_SITE_PRIVADO.md` §4.1 (L169) afirmou que todas as 8 barras usam cores tokenizadas de contraste AA (`≥ 4,5:1` sobre texto branco). As 2 novas barras (`Gestão de Vendas` `--color-info-700` = `6,42:1`; `Produtos Internos` `--color-warning-800` = `6,79:1`) passam com folga, mas a barra `Dicas` permanece em `--color-secondary-700`, abaixo de 4,5:1. Adicionalmente, o novo cartão largo `.statCardWide` mantém 2 colunas lado a lado mesmo abaixo de 640px.
- **Evidências:**
  - `components/Admin/AdminDashboard.js:185` e `pages/styles/variables.css`: `--color-text-inverse` (`#fafafa`) sobre `--color-secondary-700` (`#967628`) com `--font-size-xs` (`12px`, bold) = **4,09:1** (< 4,5:1 WCAG AA). O token vizinho já existente `--color-secondary-800` (`#7d5f26`) atinge **5,69:1** (AA aprovado). *(Origem da cor em `7955585` de 07/11; reafirmada como AA na atualização de `25081d9` em 21/11.)*
  - `components/Admin/styles/dashboard.module.css:131-165, 230-252` (criado em `25081d9`): em `@media (max-width: 640px)`, `.statCardWide` vira `grid-column: span 1; flex-direction: column; padding: var(--spacing-4)`, mas `.statColumns` mantém `grid-template-columns: 1fr 1fr`. Em viewport `375px` (descontando `16px×2` de `.adminMainContainer`, `16px×2` de `.adminPanel` e `16px×2` de `.statCardWide`), sobram ~`279px` (~`127px` úteis por coluna após `gap` e `padding-left`), o que tende a quebrar rótulos como `"Aguardando pagamento (0)"` em múltiplas linhas (**Indício** — exige conferência visual real em 375px).
- **Arquivos/componentes relacionados:** `components/Admin/AdminDashboard.js` (L185), `components/Admin/styles/dashboard.module.css` (L131–165, L230–252), `docs/ARQUITETURA_SITE_PRIVADO.md` (§4.1 L169), `design-system/pages/admin.md` (§4).
- **Etapa em que ocorre:** implementação (`25081d9`) e validação (contraste não recalculado para as 8 barras; 375px não inspecionado).
- **Causa identificada:** confiança na nota pré-existente do documento sem verificação matemática automatizada das cores de barra nem inspeção visual em 375px.
- **Impactos:** divergência real entre documento e código quanto a WCAG AA na barra `Dicas`; possível aperto visual no cartão de `Gestão de Vendas` em celulares estreitos.
- **Situação atual:** **aberto** (Prioridade Média).

#### DS-07 — Assimetria de UX na paginação das galerias públicas irmãs e dívidas menores pré-existentes fora do recorte auditado
- **Classificação:** **Confirmado**.
- **Descrição:** Melhorias aplicadas apenas em `ProductList.js` (`c64424a`, 21/11) não foram avaliadas para as galerias irmãs; além disso, a varredura global de 23/11 revelou pequenos desvios pré-existentes fora dos arquivos do Ciclo 1.
- **Evidências:**
  - `components/Features/Products/ProductList.js:108-120` (`c64424a`, 21/11) aplica rolagem suave controlada (`shouldScrollOnPageChange` + `scrollIntoView`), `pageLoading` suave e `min-height: 600px` anti-CLS (`.listViewport`); já `components/Features/Music/MusicGallery.js:86-88` e `components/Features/Video/VideoGallery.js:56-58` apenas chamam `setCurrentPage(page)` sem rolagem ao topo nem reserva de altura na troca de página.
  - *Dívidas menores pré-existentes (anteriores a 16/11, registradas para acompanhamento sem inflar prioridade):*
    - `components/UI/Pagination.module.css:58`: `.totalInfo` (`(Z itens)`) usa `--color-text-tertiary` sobre `--color-bg-secondary` = **2,31:1** (< 4,5:1, herdado de `home.md:126`);
    - `pages/styles/globals.css`: `.skip-link:focus` aplica `outline: 2px solid var(--color-focus-primary); outline-offset: 2px;` sem `box-shadow: var(--color-focus-ring)`;
    - `pages/404.js`: 6 ocorrências de `style={{` e 1 hex literal `#ffffff` (L90);
    - `pages/design-system.js` (tocado em `a681cc5` para `noindex, nofollow`): mantém 10 emojis decorativos em subtítulos/demo (`🎨`, `🔘`, `📝`, `🔍`, `🏷️`, `⚠️`, `🪟`, `🍞`, `📐`, `📚`) — página interna de demonstração fora da indexação.
- **Arquivos/componentes relacionados:** `components/Features/Music/MusicGallery.js`, `components/Features/Video/VideoGallery.js`, `components/UI/Pagination.module.css`, `pages/styles/globals.css`, `pages/404.js`, `pages/design-system.js`.
- **Etapa em que ocorre:** evolução incremental por aba e legado anterior ao Ciclo 1.
- **Causa identificada:** ajustes de UX feitos aba por aba sem revisão transversal das três galerias públicas; foco inicial nas rotas comerciais/visitante.
- **Impactos:** experiência de paginação levemente diferente entre Produtos e Músicas/Vídeos; baixo contraste no sufixo `(Z itens)` da paginação.
- **Situação atual:** **aberto** (Prioridade Baixa).

#### PR-05 — Escopo restrito nos guards de `style={{` e foco duplo em `css-tokens.test.js` + intervenções pontuais sem revisão de arquivo completo/irmãos
- **Classificação:** **Confirmado** *(vinculado/evolução de `PR-01`)*.
- **Descrição:** Embora `tests/unit/tests-hygiene/css-tokens.test.js` (`a681cc5`, 20/11) tenha globalizado a checagem de tokens `var(--*)` e de `outline: none` em `:focus` para todos os 43 `.css`, dois dos seus testes-chave permaneceram restritos a listas fixas pequenas, permitindo que defeitos da mesma classe passassem despercebidos já em 21/11.
- **Evidências:**
  - `tests/unit/tests-hygiene/css-tokens.test.js:171-188`: checagem de `style={{` restrita a **2 arquivos** (`AdminSales.js`, `pages/checkout/[id].js`), enquanto a varredura global de 23/11 encontrou **66 `style={{` em 27 arquivos** (parte legítima/dinâmica como `--cols-*`, `--main-margin`, `width: %`, `gridColumn`; parte estática indevida como os 12 de `pages/blog/[slug].js` e os 6 de `pages/404.js`).
  - `tests/unit/tests-hygiene/css-tokens.test.js:236-254`: checagem do par de foco duplo (`outline` + `box-shadow: var(--color-focus-ring)`) restrita a **4 de 43 `.css`** (`Home`, `CustomerPages`, `ProductCard`, `AdminSales`), deixando de fora `ProductList.module.css`, `Blog.module.css`, `dashboard.module.css`, `Login.module.css` e outros 35 arquivos.
  - Nenhum teste valida contraste das barras de `AdminDashboard.js` (`DS-06`) nem bloqueia `outline: none` em regra base sem reposição em `:focus`/`:focus-visible`.
  - No fluxo da janela, `AdminSales.js` sofreu **5 commits em 3 dias** (`a681cc5`, `25081d9`, `e934811`, `c676098`, `ee4ed2e`), incluindo correções reativas de ícone `"products"` inexistente, classes CSS erradas (`headerRow`/`headerControls`), assinatura antiga de `exportToCSV` e contagem falsa `Pedidos (0)`.
- **Arquivos/componentes relacionados:** `tests/unit/tests-hygiene/css-tokens.test.js`, `AGENTS.md` (§0.3 passo 5 e §7 item 2 — reforçados no working tree em 23/11).
- **Etapa em que ocorre:** validação final e definição de guards.
- **Causa identificada:** criação do guard espelhando apenas os arquivos do Ciclo 1, sem adotar modelo de baseline global com allowlist documentada para estilos estritamente dinâmicos.
- **Impactos:** risco contínuo de regressões visuais e de acessibilidade em qualquer arquivo fora da lista curta de 2/4 arquivos (já materializado em `54ed1f3`).
- **Situação atual:** **aberto** (Prioridade Alta).

#### PR-06 — Lacunas residuais em overrides de `design-system/pages/` e conflito histórico em `designer_append.md` (saneado apenas no working tree em 23/11)
- **Classificação:** **Confirmado** *(vinculado a `PR-02`)*.
- **Descrição:** Apesar do grande avanço na atualização de `customer.md`, `home.md`, `admin.md` e `login.md` na janela, restam imprecisões pontuais nos overrides e falta de cobertura documental para `/blog` e `/blog/[slug]`. Além disso, o anexo do agente `@designer` no OpenCode esteve contraditório durante toda a semana até 23/11.
- **Evidências:**
  - `design-system/pages/login.md` (editado em `e934811`, 21/11): não tem cabeçalho `> Última atualização:`, mantém aviso obsoleto na L212 (`npm run lint quebra no repo com 429 erros pré-existentes em .opencode/skills/**` — hoje `npm run lint` tem 0 erros) e mantém `rgba(239,68,68,.1)` (L109–110, L122–123) em vez de `--color-error-halo`.
  - `design-system/pages/posts.md:208`: mantém o mesmo aviso obsoleto sobre 429 erros no `npm run lint`, e cobre apenas chips de `PostCard` + CRUD de categorias — não existe override cobrindo a página `/blog` nem `/blog/[slug]` (exatamente onde ocorreu `DS-04`).
  - `design-system/pages/customer.md:15` (criado em `a681cc5`, 19/11): registrou `--border-radius-md` (`6px`) para `.input`/`.select` sem justificar divergência frente ao `MASTER.md` §5 (`8px`).
  - `.opencode/oh-my-opencode-slim/designer_append.md`: até 23/11 orientava `design-system/<projeto>/MASTER.md` e `"HTML + Tailwind"` (conflito direto com `AGENTS.md` §4). Foi corrigido no working tree local em 23/11 (junto com precedência explícita em `AGENTS.md` §2), mas segue **não commitado**.
- **Arquivos/componentes relacionados:** `design-system/pages/login.md`, `design-system/pages/posts.md`, `design-system/pages/customer.md`, `.opencode/oh-my-opencode-slim/designer_append.md`, `AGENTS.md`.
- **Etapa em que ocorre:** análise/planejamento e governança de prompts dos agentes.
- **Causa identificada:** atualizações incrementais nos overrides sem revisão de cabeçalho/notas antigas; anexos de outubro/2026 sem checagem de aderência ao `AGENTS.md`.
- **Impactos:** agentes podem seguir instruções obsoletas (pular `npm run lint`, manter `6px` em controles ou trabalhar sem contrato em `/blog/[slug]`).
- **Situação atual:** **parcialmente corrigido** (`designer_append.md` e `AGENTS.md` ajustados no working tree em 23/11, pendentes de commit; overrides de `design-system/pages/` abertos — Prioridade Média).

#### PR-07 — Observabilidade limitada do fluxo de design entre OpenCode e Antigravity + indisponibilidade de `ai-memory` (MCP) e `models:check` no ambiente de auditoria
- **Classificação:** **Confirmado** (limitação de fontes) / **Hipótese** (impacto operacional no OpenCode).
- **Descrição:** Pelo segundo ciclo consecutivo, a auditoria semanal não teve acesso ao MCP `ai-memory` nem ao histórico local do OpenCode; o catálogo vivo de modelos do OpenCode (`@designer` em `big-pickle`, `@oracle` migrado no working tree de 23/11 para `beam-free`) não pôde ser verificado neste host (`ENOENT`), o `_lint/report.md` do `ai-memory` acumula 20 warnings, e há 20 arquivos alterados no working tree em 23/11 ainda sem commit.
- **Evidências:** recusa de permissão em todas as chamadas `ai-memory/*` em 23/11; aviso do `SessionStart` (`20 warnings` em `_lint/report.md`); `npm run models:check` retornando `NÃO VERIFICADO (spawnSync opencode ENOENT)`; ausência de evidência de execução do MCP remoto `frontend-checklist` na janela; `git status --short` listando 20 arquivos modificados em 23/11.
- **Arquivos/componentes relacionados:** `.opencode/oh-my-opencode-slim.json`, `.ai-memory.toml`, `scripts/diagnostics/check-model-catalog.js`.
- **Etapa em que ocorre:** governança e monitoramento contínuo.
- **Causa identificada:** isolamento de permissões/ambiente do Antigravity em relação ao host do OpenCode e ao MCP `ai-memory`.
- **Impactos:** reduz visibilidade sobre quais etapas de design foram feitas por `@designer`/`@oracle` no OpenCode e mantém risco de id morto no catálogo caso `models:check` não seja rodado no host OpenCode após a troca do `@oracle` em 23/11.
- **Situação atual:** **aberto** (Prioridade Baixa — acompanhamento operacional pelo dono no host).

## 6.5 Pontos positivos

- **Fechamento disciplinado e completo do Ciclo 1 (`a681cc5`, 20/11):** todas as 9 ações (`A-01`..`B-03`) foram executadas na ordem planejada, zerando 24 tokens inexistentes (`DS-01`), regularizando contrastes de marketplace (`14,15:1`, `5,21:1`, `8,37:1`), eliminando 13 `style={{` em `AdminSales`/`checkout`, protegendo `/design-system` com `noindex, nofollow` e criando o guard permanente `css-tokens.test.js`. **Processo validado.**
- **Sincronização real entre código e `design-system/pages/` na semana:** em 4 entregas distintas após o Ciclo 1 (`c1dd831` → `home.md`; `25081d9` e `c676098` → `admin.md`; `e934811` → `login.md`), o override foi atualizado no **mesmo commit** do código — evoluindo claramente sobre o Ciclo 1. **Processo validado.**
- **Qualidade das peças novas criadas em 21/11:** `.sessionNotice` em `Login.module.css` (contraste `6,84:1`, `role="status"`, tokens canônicos), as duas novas barras de `AdminDashboard` (`6,42:1` e `6,79:1`), o alinhamento do cabeçalho de `AdminSales` reaproveitando `crudStyles.sectionHeader` + `<Button>` com `.buttonLabel` (estável em estado `loading`) e o uso correto de `AppIcon` (`package`, `shoppingBag`, `refresh`, `download`, sem emojis nas telas de produção). **Processo validado.**
- **Zero duplicação de componentes na janela:** nenhum componente UI novo redundante foi introduzido; `AdminCrudBase` recebeu `queryParams` (`00758a7`) em vez de bifurcar `AdminProducts`, e `Blog.module.css` foi reutilizado em `54ed1f3`.
- **Regras de proteção preservadas 100%:** navegação horizontal pública (5 abas na ordem, "Em Desenvolvimento" desabilitada, "Dicas do Dia" global), barra lateral recolhível exclusiva do `/admin` (11 abas + RBAC) e separação Modalidade A × Modalidade B mantidas intactas.
- **Gates estáticos e canário do bench 100% verdes em 23/11/2026:** `css-tokens.test.js` (7/7), `bench-ground-truth.test.js` (14/14, todos os 5 papéis calibrados), `npm run knip` (0 issues), `npm run lint` (0 erros), `npm run lint:workflows` (`actionlint 1.7.12`, 0 erros), `npm run lint:chars` (0 erros em 785 arquivos) e suíte Jest com `241 suítes / 2.090 testes` aprovados em 22/11.
- **Fortalecimento preventivo de `AGENTS.md` e `designer_append.md` (working tree 23/11):** correção do conflito de stack/caminho do `@designer`, explicitação da precedência de `AGENTS.md` §2 e inclusão de `css-tokens.test.js`, arquivos irmãos e alvos de design do canário do bench em `AGENTS.md` §7.1–§7.2.

## 6.6 Oportunidades de melhoria

| # | Oportunidade | Justificativa concreta (regra / evidência) |
|---|---|---|
| 1 | Saneamento completo de `pages/blog/[slug].js` em `Blog.module.css` | Elimina 12 `style={{` (`MASTER.md` §9), corrige 2 falhas severas WCAG AA (WhatsApp `1,98:1` e data `2,31:1`), habilita teclado no zoom e adiciona `skip-link`/`<main>` como no irmão `pages/blog/index.js` (`DS-04`). |
| 2 | Ampliar `css-tokens.test.js` com política de baseline global | Impede reincidência de `style={{` estático, falta de par de foco duplo e contraste < 4,5:1 em qualquer arquivo além dos 2/4 originais (`PR-05`). |
| 3 | Padronizar busca/foco/raios em `AdminSales` e harmonizar raios em `CustomerPages` / `Login` | Alinha `Pedidos` a `AdminCrudBase`/`AdminAudit` (`ARQUITETURA_SITE_PRIVADO.md` §1.1 item 7) e unifica raios de controles interativos em `--border-radius-lg` (`8px`, `MASTER.md` §5) (`DS-05`). |
| 4 | Corrigir contraste da barra `Dicas` (`--color-secondary-800`) e validar `.statColumns` em 375px | Cumpre WCAG AA (`5,69:1` vs `4,09:1` atual) prometido por `ARQUITETURA_SITE_PRIVADO.md` §4.1 e garante legibilidade do cartão largo no mobile (`DS-06`). |
| 5 | Sincronizar overrides (`login.md`, `posts.md`, `customer.md`, `/blog`) e consolidar saneamento do OpenCode | Remove notas obsoletas (429 erros de lint), cria contrato para `/blog/[slug]` e fecha o ciclo das alterações de `designer_append.md`/`AGENTS.md` de 23/11 (`PR-06`). |
| 6 | Executar inspeção visual nos 4 viewports e reavaliar Opção 2B (`axe-core` + `cypress-axe`) | Fecha `PR-03` nos 6 commits visuais de 21/11 e na pendência aberta desde 20/11. |
| 7 | Alinhar paginação das galerias irmãs (`MusicGallery`/`VideoGallery`), `.totalInfo` de `Pagination` e `pages/404.js` | Unifica UX de troca de página nas 3 galerias públicas, corrige contraste `2,31:1` de `.totalInfo` e elimina os últimos estilos inline estáticos relevantes (`DS-07`). |

Nenhuma recomendação é por preferência estética ou tendência: todas se apoiam em WCAG 2.2 AA, `design-system/MASTER.md`, `AGENTS.md` ou nos dois documentos de arquitetura.

## 6.7 Plano de Ação por prioridade

> **Nenhuma ação abaixo foi executada.** Aguardar autorização específica do dono antes de iniciar qualquer edição.
> **Ordem recomendada de execução:** **`C2-A01` → `C2-M01` → `C2-M02` → `C2-A02` → `C2-M03` → `C2-M04` → `C2-B01` → `C2-B02`** *(executar `C2-A02` após `C2-A01`/`C2-M01`/`C2-M02` garante que o guard ampliado já nasça verde com baseline mínimo, ou incluir baseline explícita transitória se o dono optar por rodar `C2-A02` imediatamente após `C2-A01`)*.

### Prioridade alta (2 ações)

#### C2-A01 — Saneamento completo de `pages/blog/[slug].js` e `pages/blog/Blog.module.css`
- **Objetivo:** adequar a página pública de leitura de artigos ao `MASTER.md`, à acessibilidade WCAG 2.2 AA e ao padrão do irmão `pages/blog/index.js`.
- **Problema que pretende resolver:** `DS-04` (recorrência de classe de `DS-02` e `DS-03`).
- **Arquivos e componentes envolvidos:** `pages/blog/[slug].js`, `pages/blog/Blog.module.css`, `tests/unit/pages/blog.slug.test.js` (e `design-system/pages/posts.md` em `C2-M03`).
- **Alterações recomendadas:**
  1. Migrar todos os 12 `style={{` de `pages/blog/[slug].js` para classes semânticas em `pages/blog/Blog.module.css` usando exclusivamente tokens de `pages/styles/variables.css`.
  2. Trocar a cor da data de publicação de `--color-text-tertiary` (`2,31:1`) para `--color-text-secondary` (`7,17:1` sobre `--color-bg-secondary`).
  3. Padronizar os 3 botões de compartilhamento em `Blog.module.css` (`min-height: 44px`, `border-radius: var(--border-radius-lg)`, `:focus-visible` com anel duplo azul, `aria-hidden="true"` e `focusable="false"` nos `<svg>`, `type="button"` no botão Instagram/Copiar Link) e corrigir o contraste do botão WhatsApp para `≥ 4,5:1` (**decisão do dono:** texto escuro `--color-text-primary` sobre `#25D366` = **`9,04:1`** — mesmo padrão de Mercado Livre/Amazon/Spotify — ou fundo `--color-success-700` `#047857` com `--color-text-inverse` = **`5,25:1`**), registrando a exceção de cor de marca no override de design.
  4. Substituir o `<div data-testid="image-zoom-container" onClick={...}>` por `<button type="button" data-testid="image-zoom-container" ...>` (com `aria-label` descritivo e `:focus-visible` de anel duplo), preservando o `data-testid` e o funcionamento do `ImageLightbox`.
  5. Corrigir o salto de heading `<h3>` → `<h2>` em `"Compartilhe esta reflexão:"` e adicionar `<a href="#main-content" className="skip-link">Pular para o conteúdo principal</a>` + `<main id="main-content">` envolvendo `<article>`, espelhando `pages/blog/index.js`.
- **Dependências e impactos:** requer decisão do dono sobre o par de cores do botão WhatsApp; melhora acessibilidade de teclado, leitores de tela e contraste sem alterar SSR, SEO/OpenGraph nem rotas.
- **Riscos:** testes existentes que consultam `getByRole('heading', { level: 3 })` ou seletor específico no DOM de `blog.slug.test.js` precisarem de ajuste; quebra visual do zoom se o `<button>` herdar padding/borda padrão do navegador.
- **Cuidados para evitar duplicidades e regressões:** resetar `border: none; padding: 0; width: 100%; background` na classe do botão de zoom em `Blog.module.css`; manter `data-testid="image-zoom-container"` e `data-testid="image-zoom-thumb"`; não mexer em `getServerSideProps` nem no cache `settings:site_title`; conferir `pages/blog/index.js` para preservar estilos compartilhados de `Blog.module.css` (`.container`, `.backLink`).
- **Critérios de validação:** zero `style={{` e zero hex literal em `pages/blog/[slug].js`; contraste calculado `≥ 4,5:1` na data e nos 3 botões; navegação por `Tab` + `Enter`/`Space` abre o `ImageLightbox`; `npx jest tests/unit/pages/blog.slug.test.js tests/unit/tests-hygiene/css-tokens.test.js`, `npm run lint` e `npm run knip` verdes.
- **Ordem recomendada de execução:** **1º**.

#### C2-A02 — Expandir `tests/unit/tests-hygiene/css-tokens.test.js` com política de baseline global
- **Objetivo:** fechar a brecha que permitiu `DS-04`, `DS-05` e `DS-06` passarem sem alerta, transformando o guard em proteção contínua do repositório inteiro.
- **Problema que pretende resolver:** `PR-05` (evolução de `PR-01`).
- **Arquivos e componentes envolvidos:** `tests/unit/tests-hygiene/css-tokens.test.js`.
- **Alterações recomendadas:**
  1. Ampliar o teste de par de foco duplo (`outline` + `box-shadow: var(--color-focus-ring)`) dos 4 CSS Modules atuais para **todos os 43 `.css`**, permitindo explicitamente exceções válidas e documentadas (`--color-error-500` em campos inválidos, modificadores secundários como `.filled:focus`/`.flushed:focus` e combinadores decorativos como `.select:focus + .arrow`).
  2. Adicionar detector de `outline: none` / `outline: 0` em regra base que verifique se existe bloco `:focus` ou `:focus-visible` correspondente no mesmo arquivo repondo `outline`.
  3. Expandir a verificação de `style={{` para varrer `pages/` (exceto `api/`) e `components/`, distinguindo via allowlist explícita os usos estritamente dinâmicos (`--cols-*`, `--min-width`, `--main-margin`, `width: %` de gráfico/skeleton, `left/top` de ripple, `gridColumn`, `animationDuration`, `opacity` de carga) e mantendo baseline fechada (zero novos arquivos com `style={{` estático; `pages/blog/[slug].js` zerado após `C2-A01`).
  4. Adicionar checagem matemática WCAG AA (`≥ 4,5:1`) para as cores das barras de `AdminDashboard.js` (após `C2-M02`) e para os botões de compartilhamento em `Blog.module.css` (após `C2-A01`).
- **Dependências e impactos:** executar após `C2-A01` e `C2-M02` (ou com allowlist temporária documentada se rodado antes); zero dependências npm novas; mantém execução rápida (< 300 ms no Jest).
- **Riscos:** falsos positivos em seletores CSS compostos (ex.: `:focus-within`, combinadores `+`/`>`) ou estilos inline dinâmicos legítimos em `LazyIframe`/`ImageOptimized`.
- **Cuidados para evitar duplicidades e regressões:** incluir testes de sanidade (caso válido e caso inválido) para cada novo detector; não duplicar testes em arquivos de página; não alterar `components/UI/{Button,Input,BaseCard}.module.css` nem `variables.css` (vigiados por `bench-ground-truth.test.js`).
- **Critérios de validação:** cada detector reprova regressão plantada e passa no código limpo; `npx jest tests/unit/tests-hygiene/css-tokens.test.js` e `npm test` 100% verdes.
- **Ordem recomendada de execução:** **4º** (logo após `C2-A01`, `C2-M01` e `C2-M02`).

---

### Prioridade média (4 ações)

#### C2-M01 — Padronizar busca, foco e raios em `AdminSales` e harmonizar raios em `CustomerPages` (e `Login`)
- **Objetivo:** eliminar divergências de arredondamento e comportamento de busca/foco entre telas administrativas e entre páginas do visitante e o `MASTER.md`.
- **Problema que pretende resolver:** `DS-05`.
- **Arquivos e componentes envolvidos:** `components/Admin/AdminSales.js`, `components/Admin/styles/AdminSales.module.css`, `pages/styles/CustomerPages.module.css`, `pages/styles/Login.module.css`, `design-system/pages/customer.md`, `design-system/pages/admin.md`, `design-system/pages/login.md`, `tests/unit/components/Admin/AdminSales.test.js`.
- **Alterações recomendadas:**
  1. Em `AdminSales.js` (subaba `Pedidos`), envolver `.searchInput` num wrapper com `AppIcon name="search"` à esquerda e botão circular interno `×` (`aria-label="Limpar busca"`, `AppIcon name="close"`) quando `search` estiver preenchido, alinhado a `AdminCrudBase.js:278–308` e `ARQUITETURA_SITE_PRIVADO.md` §1.1 item 7.
  2. Em `AdminSales.module.css`, trocar `.subTabButton` de `--border-radius-md` para `--border-radius-lg` (`8px`), e ajustar `.searchInput:focus, .filterSelect:focus` adicionando `border-color: var(--color-primary-500)` junto ao anel duplo.
  3. Em `CustomerPages.module.css`, unificar `.backLink`, `.modeTabButton`, `.input`, `.select` e `.paymentMethodOption` de `--border-radius-md` (`6px`) para `--border-radius-lg` (`8px`), alinhando com `.googleButton`, `<Button>` e `MASTER.md` §5 (e atualizar `design-system/pages/customer.md` §0).
  4. *(Opcional sob aprovação do dono)* Em `Login.module.css`, alinhar `.input` de `--border-radius-xl` (`12px`) para `--border-radius-lg` (`8px`) e trocar `rgba(239, 68, 68, 0.1)` por `var(--color-error-halo)` (mantendo `design-system/pages/login.md` sincronizado).
- **Dependências e impactos:** muda ligeiramente o raio visual de 6px → 8px em controles de `/entrar`, `/minha-conta`, `/checkout/[id]` e subabas de `AdminSales`, aproximando-os do padrão global.
- **Riscos:** testes de `AdminSales` que consultam o input de busca diretamente pelo pai ou classe; espaçamento da barra `.filtersRow` com o ícone de lupa e botão limpar.
- **Cuidados para evitar duplicidades e regressões:** reaproveitar `AppIcon` (sem novo componente de busca); preservar `aria-label="Buscar pedidos"` e reset de página para `1` ao limpar busca; não alterar `components/UI/Input.module.css` nem `Button.module.css` (vigiados pelo `bench-ground-truth.test.js`).
- **Critérios de validação:** busca de `Pedidos` exibe lupa e botão limpar funcional; zero mistura `6px`/`8px` nos controles auditados; `npx jest tests/unit/components/Admin/AdminSales.test.js tests/unit/pages/entrar.test.js tests/unit/pages/minha-conta.test.js tests/unit/pages/login.test.js tests/unit/tests-hygiene/css-tokens.test.js` verdes.
- **Ordem recomendada de execução:** **2º**.

#### C2-M02 — Corrigir contraste AA da barra `Dicas` em `AdminDashboard` e validar/ajustar `.statCardWide` em 375px
- **Objetivo:** restaurar conformidade WCAG AA (`≥ 4,5:1`) nas 8 barras de Distribuição de Conteúdo e garantir leitura confortável do cartão `Gestão de Vendas` em mobile estreito.
- **Problema que pretende resolver:** `DS-06`.
- **Arquivos e componentes envolvidos:** `components/Admin/AdminDashboard.js`, `components/Admin/styles/dashboard.module.css`, `docs/ARQUITETURA_SITE_PRIVADO.md` (§4.1 L169), `design-system/pages/admin.md` (§4), `tests/unit/components/Admin/AdminDashboard.test.js`.
- **Alterações recomendadas:**
  1. Em `components/Admin/AdminDashboard.js:185`, alterar a cor da barra `Dicas` de `var(--color-secondary-700)` (`4,09:1`) para `var(--color-secondary-800)` (`#7d5f26`, contraste **`5,69:1`** sobre `--color-text-inverse` `#fafafa`).
  2. Atualizar a referência de token da barra `Dicas` em `docs/ARQUITETURA_SITE_PRIVADO.md` §4.1 (L169) de `--color-secondary-700` para `--color-secondary-800` (apenas após aprovação do dono).
  3. Inspecionar `.statCardWide`/`.statColumns` em viewport `375px`: caso haja aperto ou quebra excessiva dos rótulos (`"Aguardando pagamento (N)"`), adicionar `@media (max-width: 480px)` em `dashboard.module.css` passando `.statColumns` para `grid-template-columns: 1fr` e trocando a divisória vertical (`border-left`) por divisória horizontal (`border-top` + `padding-top`).
- **Dependências e impactos:** troca de 1 token já existente em `variables.css` (sem criar token novo); impacto visual discreto (dourado escuro ligeiramente mais profundo na barra `Dicas`).
- **Riscos:** mínimo; conferir se `AdminDashboard.test.js` faz asserção literal na string `--color-secondary-700`.
- **Cuidados para evitar duplicidades e regressões:** não alterar `pages/styles/variables.css`; manter as demais 7 cores de barra (todas já `≥ 4,63:1`).
- **Critérios de validação:** todas as 8 barras de `AdminDashboard` com contraste calculado `≥ 4,5:1` sobre `#fafafa`; leitura limpa em `375px`, `768px`, `1024px`, `1440px`; `npx jest tests/unit/components/Admin/AdminDashboard.test.js` verde.
- **Ordem recomendada de execução:** **3º**.

#### C2-M03 — Sincronizar overrides de `design-system/pages/` e consolidar o saneamento de agentes do OpenCode
- **Objetivo:** eliminar notas obsoletas, completar metadados de atualização, documentar o contrato visual de `/blog` e `/blog/[slug]`, e consolidar no Git o saneamento de `designer_append.md` e `AGENTS.md`.
- **Problema que pretende resolver:** `PR-06`.
- **Arquivos e componentes envolvidos:** `design-system/pages/login.md`, `design-system/pages/posts.md` (ou novo `design-system/pages/blog.md`, sob decisão do dono), `design-system/pages/customer.md`, além do commit + validação no host OpenCode de `.opencode/oh-my-opencode-slim/designer_append.md` e `AGENTS.md` (já alterados no working tree em 23/11).
- **Alterações recomendadas:**
  1. Em `design-system/pages/login.md`, adicionar cabeçalho `> Última atualização: YYYY-MM-DD`, remover a nota obsoleta sobre 429 erros de `npm run lint` (L212) e alinhar a referência de `rgba(...)` para `--color-error-halo` (se `C2-M01` aprovado).
  2. Em `design-system/pages/posts.md`, remover a nota obsoleta sobre 429 erros de `npm run lint` (L208) e acrescentar seção cobrindo o layout de `/blog` e `/blog/[slug]` (ou criar `design-system/pages/blog.md`, conforme decisão do dono) após a execução de `C2-A01`, registrando inclusive a exceção de cor de marca dos botões de compartilhamento.
  3. Commitar as correções locais de 23/11 em `designer_append.md`, `orchestrator_append.md`, `AGENTS.md` e `oh-my-opencode-slim.json`, e executar `npm run models:check` no host do OpenCode para confirmar o catálogo vivo (`@designer` `big-pickle` e `@oracle` `beam-free`).
- **Dependências e impactos:** executar a parte de `/blog` após `C2-A01` para documentar o estado corrigido; não tocar `design-system/MASTER.md` sem revalidar `bench-ground-truth.test.js` (que vigia linhas de `MASTER.md`).
- **Riscos:** desalinhar linhas vigiadas se `MASTER.md` for alterado desnecessariamente.
- **Cuidados para evitar duplicidades e regressões:** manter cada tela com uma única fonte de verdade em `design-system/pages/`; rodar `npx jest tests/unit/scripts/bench-ground-truth.test.js` se qualquer arquivo vigiado for tocado.
- **Critérios de validação:** todos os overrides com `Última atualização:` consistente e zero referências obsoletas; `npm run lint:chars` e `bench-ground-truth.test.js` verdes; `npm run models:check` aprovado no host OpenCode.
- **Ordem recomendada de execução:** **5º**.

#### C2-M04 — Fechar a validação visual em 4 viewports e decidir cronograma da Opção 2B (`axe-core` + `cypress-axe`)
- **Objetivo:** encerrar a reincidência de `PR-03` garantindo evidência visual e de acessibilidade em navegador real para as telas alteradas em 19–21/11.
- **Problema que pretende resolver:** `PR-03` (reincidência no Ciclo 2).
- **Arquivos e componentes envolvidos:** nenhum arquivo de código inicialmente (checagem manual guiada em `http://localhost:3000` com `npm run dev` + registro curto na entrega / `CHANGELOG.md` ou §6.8); se o dono autorizar a Opção 2B, `package.json` (`axe-core`, `cypress-axe`) e spec dedicada em `cypress/e2e/`.
- **Alterações recomendadas:**
  1. Inspecionar ao vivo em `375×812`, `768×1024`, `1024×768` e `1440×900` (mais teclado `Tab`/`Shift+Tab` e `prefers-reduced-motion`): cabeçalho `.accountLink`, aba Produtos (`ProductList` barra de filtros em linha única em 1024/1440 e empilhada em 375 + `ProductCard`), `/blog/[slug]` (pós-`C2-A01`), `/entrar`, `/login?reason=inactivity`, `AdminDashboard` (8 cartões + `.statCardWide` em 375px) e `AdminSales` (`Pedidos` + `Produtos Internos`).
  2. Registrar um bloco curto de verificação (data, viewports, foco e anomalias = 0) no fechamento de entregas de UI.
  3. Reapresentar ao dono a autorização futura da **Opção 2B** (`axe-core` + `cypress-axe` apenas no fluxo E2E, excluindo iframes de terceiros Spotify/YouTube/Google GSI/Mercado Pago).
- **Dependências e impactos:** depende de `npm run dev` local (ou navegador com permissão liberada) e de autorização prévia do dono caso opte por instalar pacotes da Opção 2B (`AGENTS.md` §4 e §6).
- **Riscos:** falsos positivos em widgets externos se a exclusão de iframes não for aplicada na Opção 2B.
- **Cuidados para evitar duplicidades e regressões:** não rodar `axe` dentro do `npm test` rápido do Jest; manter separado no fluxo E2E existente.
- **Critérios de validação:** registro verificável dos 4 viewports sem corte horizontal, foco visível em todos os controles e zero violações `critical`/`serious` nas rotas próprias (quando Opção 2B ativada).
- **Ordem recomendada de execução:** **6º** (preferencialmente logo após `C2-A01`, `C2-M01` e `C2-M02` para validar o conjunto de uma só vez).

---

### Prioridade baixa (2 ações)

#### C2-B01 — Alinhar paginação nas galerias irmãs (`MusicGallery`/`VideoGallery`) e contraste de `.totalInfo` em `Pagination`
- **Objetivo:** unificar a experiência de troca de página entre as três galerias públicas e eliminar contraste `2,31:1` no contador de itens da paginação.
- **Problema que pretende resolver:** `DS-07` (parcial).
- **Arquivos e componentes envolvidos:** `components/Features/Music/MusicGallery.js`, `components/Features/Video/VideoGallery.js`, `components/UI/Pagination.module.css`, `design-system/pages/home.md` (L126), testes das galerias.
- **Alterações recomendadas:**
  1. Avaliar e aplicar em `MusicGallery.js` e `VideoGallery.js` o mesmo padrão `shouldScrollOnPageChange` + `scrollIntoView({ behavior: 'smooth', block: 'start' })` (apenas na troca explícita de página, sem rolar em busca/ordenação) já validado em `ProductList.js` (`c64424a`).
  2. Em `components/UI/Pagination.module.css:58`, trocar `.totalInfo` de `--color-text-tertiary` (`2,31:1`) para `--color-text-secondary` (`7,17:1` sobre `--color-bg-secondary`), atualizando a referência em `design-system/pages/home.md:126`.
- **Dependências e impactos:** baixo impacto visual; melhora coerência entre abas públicas e legibilidade do total de itens na paginação.
- **Riscos:** testes existentes de `MusicGallery`/`VideoGallery` precisarem mockar `HTMLElement.prototype.scrollIntoView` (como feito em `ProductList.test.js`).
- **Cuidados para evitar duplicidades e regressões:** respeitar `prefers-reduced-motion` (já coberto pelo guard global `scroll-behavior: auto !important` em `globals.css`); não alterar `Button`/`Input`/`BaseCard.module.css`.
- **Critérios de validação:** troca de página rola suavemente nas 3 abas (e busca/ordenação não rola); `.totalInfo` com contraste `≥ 4,5:1`; testes unitários das 3 galerias e `css-tokens.test.js` verdes.
- **Ordem recomendada de execução:** **7º**.

#### C2-B02 — Migrar `pages/404.js` para CSS Module, limpar emojis em `pages/design-system.js` e tratar alertas operacionais (`PR-07`)
- **Objetivo:** eliminar os estilos inline e hex literal da página 404, remover os últimos emojis decorativos da rota interna de catálogo e restabelecer plena saúde operacional da memória e do catálogo de modelos.
- **Problema que pretende resolver:** `DS-07` (parcial) e `PR-07`.
- **Arquivos e componentes envolvidos:** `pages/404.js`, novo `pages/styles/NotFound.module.css` (ou reutilização de módulo existente), `pages/design-system.js`; operação externa no host para `_lint/report.md` (`ai-memory`) e `npm run models:check`.
- **Alterações recomendadas:**
  1. Migrar os 6 `style={{` e `#ffffff` de `pages/404.js` para CSS Module usando tokens canônicos e `<Button>` / `.backLink` com foco duplo azul.
  2. *(Opcional)* Substituir os 10 emojis de subtítulos/demo de `pages/design-system.js` por `AppIcon`, preservando `noindex, nofollow` e os imports dos componentes de `components/UI` e `components/Layout` (consumidos pelo `knip`).
  3. No host do operador, revisar os **20 warnings de `_lint/report.md`** do `ai-memory` e confirmar `npm run models:check` no host OpenCode.
- **Dependências e impactos:** nenhum impacto em regras de negócio; reduz o ruído de `style={{` no repositório facilitando `C2-A02`.
- **Riscos:** quebrar o `knip` se algum componente deixar de ser referenciado em `pages/design-system.js`.
- **Cuidados para evitar duplicidades e regressões:** manter rota `pages/404.js` com comportamento SSR/estático intacto e `pages/design-system.js` fora do sitemap (`next-sitemap.config.js`).
- **Critérios de validação:** zero `style={{` em `pages/404.js`; `npm test`, `npm run knip` e `npm run lint` verdes; zero erros em `npm run models:check` no host OpenCode.
- **Ordem recomendada de execução:** **8º**.

## 6.8 Pendências e acompanhamento

Para reavaliar no **Ciclo 3** (a partir de **30/11/2026**):

1. **Ações do Ciclo 2 abertas aguardando autorização do dono:** `C2-A01`, `C2-A02` (Alta), `C2-M01`..`C2-M04` (Média) e `C2-B01`..`C2-B02` (Baixa).
2. **Inspeção visual ao vivo nos 4 viewports (`375×812`, `768×1024`, `1024×768`, `1440×900` — `PR-03`):** segue aberta desde 20/11, agora incluindo também as entregas de 21/11 (`ProductList` linha única em desktop, `/blog/[slug]`, `/login?reason=inactivity`, `AdminDashboard` `.statCardWide`/`.statColumns` em 375px e `AdminSales` cabeçalho/botões).
3. **Validação futura — Opção 2B (`axe-core` + `cypress-axe` no Cypress E2E — `PR-03`):** especificação preservada do Ciclo 1 (pacotes sob autorização prévia, rotas `/`, `/blog`, `/blog/[slug]`, `/entrar`, `/minha-conta`, `/checkout/[id]`, exclusão obrigatória de iframes de terceiros Spotify/YouTube/Google GSI/Mercado Pago, zero violações `critical`/`serious`).
4. **Decisões pendentes do dono:**
   - Par de cores WCAG AA do botão WhatsApp em `pages/blog/[slug].js` (`#171717` sobre `#25D366` `9,04:1` vs `--color-text-inverse` sobre `--color-success-700` `5,25:1`);
   - Se a especificação de `/blog` e `/blog/[slug]` entra em `design-system/pages/posts.md` ou em novo `design-system/pages/blog.md`;
   - Se `.input` de `Login.module.css` converge para `--border-radius-lg` (`8px`) + `var(--color-error-halo)`.
5. **Pendências operacionais do host (fora do código):**
   - Commitar (quando o dono concluir a rodada de 23/11) os 20 arquivos do working tree pré-existente (incluindo `designer_append.md`, `AGENTS.md` e `oh-my-opencode-slim.json`);
   - Rodar `npm run models:check` no host do OpenCode para confirmar no catálogo vivo `@designer` (`opencode/big-pickle`) e `@oracle` (`opencode/beam-free`);
   - Inspecionar os **20 warnings em `_lint/report.md`** do `ai-memory` (sinalizados no `SessionStart`) e verificar se o MCP `ai-memory` estará acessível na próxima auditoria.

## 6.9 Conclusão

Na janela de **16/11 a 23/11/2026**, o fluxo de design do Caminhar evoluiu de forma expressiva: o Plano de Ação do Ciclo 1 foi integralmente entregue e protegido por testes (`a681cc5`), os overrides em `design-system/pages/` passaram a acompanhar as mudanças de UI na maioria dos commits de 21/11, todos os gates estáticos e o canário `bench-ground-truth.test.js` estão verdes, e o conflito histórico em `designer_append.md` foi sanado no working tree em 23/11.

As fragilidades restantes estão claramente delimitadas em **dois pontos prioritários**: (1) a correção incompleta em `pages/blog/[slug].js` (`DS-04`), que deixou 12 estilos inline, duas falhas WCAG AA (`1,98:1` e `2,31:1`) e imagem clicável sem teclado; e (2) o escopo ainda restrito de dois testes em `css-tokens.test.js` (`PR-05`) somado à ausência recorrente de validação visual em viewports (`PR-03`).

**Próximos passos recomendados após autorização expressa do dono:** executar `C2-A01` (saneamento de `/blog/[slug]`), `C2-M01` (padronização de `AdminSales`/`CustomerPages`) e `C2-M02` (barra `Dicas` AA `5,69:1` + conferência 375px), travar a proteção global em `C2-A02`, sincronizar overrides/commit do OpenCode em `C2-M03` e realizar a validação visual nos 4 viewports em `C2-M04`. Nenhuma implementação foi realizada nesta etapa.

## 6.10 Revisão pós-implementação e validação do processo (28/11/2026)

Em **28/11/2026**, o registro do Ciclo 2 foi confrontado com o estado real do repositório (`HEAD` `fd97b388`, working tree limpo), resultando na elaboração, revisão e execução integral do Plano de Ação técnico para fechar os itens confirmados em aberto.

### Confronto prévio (23/11 × 28/11/2026)

- **Já resolvidos antes desta rodada (evitado retrabalho):**
  - Os 20 arquivos do working tree de 23/11 (`AGENTS.md`, documentos de arquitetura, `.opencode/oh-my-opencode-slim/*` e `docs/melhoria_design.md`) foram commitados em `084568e6` e `6c37ecae`.
  - `npm run models:check` foi endurecido para `--standalone` e validado no host OpenCode (`93fe9600`, `86b81950`, `3d0136c6`, `d3d3e3de`).
  - `components/Admin/AdminSales.js` e `AdminSales.module.css` evoluíram em 26/11 (`ed8de005`, `4751bd49`) com o botão `Expirar vencidos`, `.modalWarningBox`, `.refundOptionBox`, `.refundCheckbox` e guarda estática de classes CSS/AppIcon em `tests/unit/components/Admin/AdminSales.test.js` (preservados e estendidos nesta rodada).
- **Confirmados 100% abertos no disco e tratados:** `DS-04`, `DS-05`, `DS-06`, `DS-07`, `PR-05` e a sincronização de `design-system/pages/` em `PR-06`.

### Resumo do que foi implementado por ação

- **C2-A01 (`DS-04` — Corrigido):** `pages/blog/[slug].js` teve todos os `12` `style={{` migrados para `pages/blog/Blog.module.css` usando tokens de `pages/styles/variables.css`; data de publicação corrigida para `--color-text-secondary` (`7,17:1` sobre `--color-bg-secondary`); `<div data-testid="image-zoom-container">` substituído por `<button type="button">` com `aria-label` e foco duplo azul; heading corrigido para `h1` → `h2` em `"Compartilhe esta reflexão:"`; adicionados `skip-link` e `<main id="main-content">`; 3 botões de compartilhamento padronizados (`min-height: 44px`, `--border-radius-lg`, foco duplo, `aria-hidden="true" focusable="false"` nos `<svg>`, `type="button"` no Instagram e WhatsApp ajustado para `--color-text-primary` sobre `#25d366` = `9,04:1`, Facebook `6,56:1`, Instagram `4,90:1`). Suíte `tests/unit/pages/blog.slug.test.js` ampliada para cobrir todos os pontos.
- **C2-M01 (`DS-05` — Corrigido):** `components/Admin/AdminSales.js` e `AdminSales.module.css` receberam `.searchWrapper` com `AppIcon name="search"` à esquerda e botão `Limpar busca` (`AppIcon name="close"`, com cobertura em `AdminSales.test.js`), `.subTabButton` e `.modalWarningBox` unificados em `--border-radius-lg` (`8px`), e `.searchInput:focus`/`.filterSelect:focus` com `border-color: var(--color-primary-500)` + anel duplo azul. Em `pages/styles/CustomerPages.module.css`, `.backLink`, `.modeTabButton`, `.input`, `.select` e `.paymentMethodOption` foram unificados para `--border-radius-lg` e o foco de `.input`/`.select` passou a aplicar `border-color: var(--color-primary-500)` + anel duplo azul em `:focus` e `:focus-visible`. Em `pages/styles/Login.module.css`, `.input` foi alinhado para `--border-radius-lg` e `.inputInvalid` / `.inputInvalid:focus` passaram a usar `var(--color-error-halo)`.
- **C2-M02 (`DS-06` — Corrigido):** `components/Admin/AdminDashboard.js` alterou a barra `Dicas` de `var(--color-secondary-700)` (`4,09:1`) para `var(--color-secondary-800)` (`5,69:1` sobre `--color-text-inverse`), com atualização correspondente de `docs/ARQUITETURA_SITE_PRIVADO.md` §4.1 e data `2026-11-28`; `components/Admin/styles/dashboard.module.css` recebeu `@media (max-width: 480px)` empilhando `.statColumns` (`1fr`) e trocando a divisória para `border-top` + `padding-top`.
- **C2-B01 e C2-B02 (`DS-07` — Corrigido):** `components/Features/Music/MusicGallery.js` e `components/Features/Video/VideoGallery.js` ganharam `listRef` + `shouldScrollOnPageChange` (`scrollIntoView` suave exclusivo para troca explícita de página, espelhando `ProductList.js`, com testes novos em `MusicGallery.test.js` e `VideoGallery.test.js`); `components/UI/Pagination.module.css` alterou `.totalInfo` para `--color-text-secondary`; `pages/styles/globals.css` adicionou `box-shadow: var(--color-focus-ring)` em `.skip-link:focus`; `pages/404.js` migrou seus `6` `style={{` e `#ffffff` para o novo `pages/styles/NotFound.module.css` com `skip-link` (validado em `404.test.js`); `pages/design-system.js` substituiu os `12` emojis decorativos por `AppIcon` preservando todos os imports de `components/UI` e `components/Layout`, e `DesignSystem.module.css` ajustou `.sectionDescription`/`.groupLabel` para `--color-text-secondary`.
- **C2-A02 (`PR-05` — Corrigido):** `tests/unit/tests-hygiene/css-tokens.test.js` foi expandido de `7` para **`10` invariantes globais**: tokens `var(--*)` em todos os **44** `.css`, política global contra regressão de `style={{` em `pages/` (exceto `api/`) e `components/` com baseline congelada e `0` obrigatório em arquivos saneados/novos, contraste WCAG AA (`≥ 4,5:1`) em `ProductCard.module.css`, `Blog.module.css` e nas `8` barras de `AdminDashboard.js`, proibição de `outline: none`/`0` em `:focus`/`:focus-visible`, detector global de `outline: none`/`0` em regra base sem restauração no mesmo arquivo, verificação de anel de foco duplo em **todos os 44 `.css`** (com exceções documentadas e validadas apenas para foco de erro semântico e variantes/combinadores secundários) e guard global `prefers-reduced-motion`.
- **C2-M03 (`PR-06` — Corrigido):** todos os 5 overrides em `design-system/pages/` (`admin.md`, `customer.md`, `home.md`, `login.md`, `posts.md`) foram atualizados para `2026-11-28`, removendo notas obsoletas de lint e documentando `/blog` + `/blog/[slug]` (incluindo exceção de cor de marca dos botões de compartilhamento).

### Revisão e avaliação final

1. **Aderência às regras e guardrails (`AGENTS.md` §0–§7):**
   - Os 5 arquivos de design vigiados pelo canário `bench-ground-truth.test.js` (`design-system/MASTER.md`, `pages/styles/variables.css`, `components/UI/{Button,Input,BaseCard}.module.css`) permaneceram intactos.
   - Nenhuma dependência npm nova foi instalada (`axe-core`/`cypress-axe` seguem pendentes de autorização em `C2-M04`).
   - Navegação pública (5 abas horizontais, "Em Desenvolvimento" desabilitada, "Dicas do Dia", separação Modalidade A × B) e administrativa (sidebar recolhível, 11 abas, RBAC) integralmente preservadas.
2. **Resultados verificados dos gates (28/11/2026):**
   - `npx jest tests/unit/tests-hygiene/css-tokens.test.js --no-coverage`: **1/1 suíte, 10/10 testes aprovados**.
   - `npx jest tests/unit/scripts/bench-ground-truth.test.js --no-coverage`: **1/1 suíte, 14/14 testes aprovados** (todos os 5 instrumentos calibrados).
   - `npm test`: **249/249 suítes executadas aprovadas** (`12` suítes / `110` testes de container PostgreSQL `skipped`), **2.258 testes aprovados** (`2.368` totais), **6 snapshots aprovados** (`52,1 s`).
   - `npm run lint`, `npm run knip`, `npm run lint:workflows` e `npm run lint:chars`: **0 erros** (`actionlint 1.7.12` sem erros, `knip` com `0 issues`, `809` arquivos limpos em `lint:chars`).
3. **Pendências legítimas remanescentes após esta entrega:**
   - **`C2-M04` / `PR-03`:** inspeção visual ao vivo em navegador real nos 4 viewports (`375×812`, `768×1024`, `1024×768`, `1440×900`) e decisão sobre autorização futura para **Opção 2B** (`axe-core` + `cypress-axe` no Cypress E2E).
   - **`PR-07`:** manutenção operacional no host fora do código (revisar os `20` warnings em `_lint/report.md` do `ai-memory` e acesso MCP).

### Fechamento dos "Problemas recorrentes" (28/11/2026 — commit `67a13f4d`)

- **Confronto realizado em `775d925d`:** embora o fechamento anterior tivesse corrigido `pages/blog/[slug].js` e ampliado `css-tokens.test.js` para `10` testes, o confronto sobre os **3 pontos de "Problemas recorrentes"** identificou que permaneciam em aberto: (1) ausência de spec E2E cobrindo os 4 viewports (`PR-03`); (2) **`13` ocorrências de `style={{` puramente estáticos** em `7` componentes (`BlogSection.js`, `PostCard.js`, `VideoCard.js`, `MusicCard.js`, `Testimonials/index.js`, `CacheManager.js`, `StateMessages.js`) e **`13` usos de `--color-text-tertiary` (`< 4,5:1` sobre claro)** em textos informativos/controles ativos de `9` CSS Modules (`DS-04`/`DS-03`); (3) ausência de trava no `css-tokens.test.js` contra novos usos indevidos de `--color-text-tertiary` (`PR-05`/`PR-01`).
- **Ações executadas:**
  1. **Saneamento dos `13` `style={{` estáticos (`7` componentes):** migrados integralmente para `components/Features/Blog/styles/Blog.module.css` (`BlogSection.js` e `PostCard.js` — botão `"Ver todas as postagens"` elevado para `min-height: 44px`, `--border-radius-lg` e `:focus-visible` duplo), `VideoCard.module.css` (`VideoCard.js`), `MusicCard.module.css` (`MusicCard.js`), `Testimonials.module.css` (`Testimonials/index.js`), `misc.module.css` (`CacheManager.js`) e novo [StateMessages.module.css](file:///home/gus/projetos/Caminhar/components/UI/StateMessages.module.css) (`StateMessages.js` com `.error` em `--color-error-700`, `5,94:1` AA).
  2. **Substituição dos `13` usos indevidos de `--color-text-tertiary` (`9` CSS Modules):** ajustados para `--color-text-secondary` (e `:hover` de botões para `--color-text-primary`) em `adminPosts.module.css`, `form.module.css`, `crud.module.css`, `misc.module.css`, `Sidebar.module.css`, `Toast.module.css`, `Select.module.css`, `ProductCard.module.css` (`.imageLoading`/`.noImage`) e `CustomerPages.module.css` (`.divider`), preservando `Input.module.css`, `BaseCard.module.css`, placeholders e estados desabilitados.
  3. **11º invariante em `css-tokens.test.js` (`PR-05`):** removidos os `7` arquivos saneados da `BASELINE_STYLE_INLINE` (agora `18` estritamente dinâmicos; `11` arquivos em zero obrigatório), contagem mínima elevada para `45` `.css`, e adicionada a regra global que proíbe `color: var(--color-text-tertiary)` fora de `::placeholder`, `:disabled`, ícones decorativos listados, fundo escuro e âncoras do bench.
  4. **Spec responsiva em 4 viewports (`PR-03`) e governança (`AGENTS.md`):** criada `cypress/e2e/design_responsive_a11y.cy.js` (`375×812`, `768×1024`, `1024×768`, `1440×900`, overflow horizontal, alvos `≥ 44px`, zoom `/blog`, empilhamento de `.statColumns` em `375px` no `/admin`, busca/limpar de `AdminSales`, foco visível e `prefers-reduced-motion`) e adicionada menção explícita em `AGENTS.md` §7.2; `design-system/pages/posts.md` e `home.md` sincronizados.
  5. **Sincronização documental e commit (`67a13f4d`):** atualizados `docs/PROJECT_{cypress,pages,components,tests,raiz}.md`, `README.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `design-system/pages/{admin,customer}.md` e `CHANGELOG.md`, e regenerados `tree.txt` e `estrutura*.{html,txt}` — tudo consolidado em **`67a13f4d`** (`ATT - Problemas Recorrentes Design`, `28/11/2026 17:57 -03`, `43` arquivos, já em `origin/main`).
- **Validação desta entrega (28/11/2026 — commit `67a13f4d`):**
  - `npm test`: **249/249 suítes executadas aprovadas** (`12` DB container `skipped`), **2.259 testes aprovados** (`2.369` totais, `6` snapshots), incluindo **11/11** em `css-tokens.test.js` e **14/14** em `bench-ground-truth.test.js` (`5/5` instrumentos calibrados).
  - `npm run lint` (`0` erros/warnings), `npm run knip` (`0 issues`), `npm run lint:workflows` (`actionlint 1.7.12`, `0` erros) e `npm run lint:chars` (`811` arquivos, `0` erros).
  - **Validação na CI pós-push (`npm run diag:actions`, 28/11/2026):**
    - **`67a13f4d` (`push` em `main`, `2026-11-28T20:57:59Z`):** `E2E Isolated (Cypress)` **Run `#197`** (`ID: 46189108173`, `success` — validando ao vivo os `7` specs / `35` cenários, incluindo `design_responsive_a11y.cy.js` nos 4 viewports), `Lint & Test Coverage Gate` **Run `#203`** (`ID: 46189108154`, `success`) e `Test Coverage Gate (banco real)` **Run `#188`** (`ID: 46189108225`, `success`).
    - *(Referência complementar)* Rodada anterior `775d925d` (`2026-11-28T19:56:26Z`) também 100% verde (`E2E #196` `46183752691`, `Coverage #202` `46183752652`, `DB #187` `46183752633`); `Load Tests (k6)` **Run `#56`** (`46147883285`, `0618d3ab`, `2026-11-28T13:05:41Z`, `success`); **0 falhas ativas** nos 4 workflows (`76` execuções OK e `6` falhas históricas já superadas nos últimos 7 dias).
    - Pendência de execução E2E real de `PR-03` **encerrada**; seguem apenas a decisão futura opcional sobre Opção 2B (`axe-core` + `cypress-axe`) e `PR-07` no host.

### Fechamento de PR-07 — saúde da wiki ai-memory e validação do MCP (28/11/2026)

- **Confronto realizado em 28/11/2026:** confirmação ao vivo de que os `20` warnings originais de 23/11 já haviam sido saneados no OpenCode em 23–24/11 (`docs/melhoria_agente.md` §25.1 d / §25.4 item 5; projeto `default/bench` reconfirmado em `0` achados via `memory_lint(dry_run: true, no_llm: true)`), de que os `8` grants globais do MCP `ai-memory` já haviam sido liberados no Antigravity em 25/11 (`sessions/a232b874-e5c1-5914-8a3b-ad1f988d98bc.md`), e de que o `_lint/report.md` então vigente (`2026-11-28T10:55:17Z`, `ai-memory/3.6.4`) listava `20` achados totais sendo **`19 stale (info)`** (`memory_forget_sweep(dry_run: true)` avaliou `382` candidatas com `evicted: []`, mantidos para decaimento natural) e apenas **`1 duplicate (warning)`** (`sessions/baa0d35b-8a40-4594-b179-4fa7b349768a.md` × `sessions/ec087225-5936-4375-a1b1-c1d105eec99d.md`).
- **Ações executadas:**
  1. Desambiguado exclusivamente o H1 de `sessions/baa0d35b-8a40-4594-b179-4fa7b349768a.md` (inativa desde 20/11) para `Auditoria Semanal — Integração com o Google | Projeto Caminhar — sessão baa0d35b` (`memory_write_page`, `ai-memory/3.6.5`), preservando metadados (`session_id`, `agent`, `sources`, `tier`, `abstract`) e 100% do corpo abaixo do H1 (4 hashes `sha256` idênticos) e mantendo `sessions/ec087225-5936-4375-a1b1-c1d105eec99d.md` intacta por atividade em `2026-11-28T15:01:12Z` (`ended: false`).
  2. Atualizada a página `gotchas/lint-duplicate-em-sessions-e-ruido-estrutural.md` via `memory_patch_page` com o registro factual de 28/11/2026 (incluindo a comprovação de preservação de metadados em `sessions/*` com `session_id` + `tier: "episodic"` + `abstract`).
  3. Regerado `_lint/report.md` via `memory_lint(dry_run: false, no_llm: true)` (`title: "Lint report 2026-11-29"`, `2026-11-29T02:17:44Z`, `ai-memory/3.6.5`).
- **Validação pós-execução:**
  - `memory_lint`, `_lint/report.md` e `memory_briefing` em `pessoal/caminhar` passaram a reportar **`0` warnings** (`warning_pages: []`, `44` achados puramente `info`: `19 stale` + `25 similarity_candidate`), e o acesso MCP `ai-memory` no Antigravity foi validado ao vivo (`memory_status`, `memory_briefing`, `memory_read_page`, `memory_handoff_list`, `memory_lint`, `memory_forget_sweep`, `memory_write_page`, `memory_patch_page`).
  - Gates estáticos locais após atualização documental: `npm run lint`, `npm run knip`, `npm run lint:workflows` e `npm run lint:chars` aprovados sem erros.
- **Acompanhamento externo natural (sem bloqueio de `PR-07`):** confirmar após o próximo disparo semanal agendado (`30/11/2026`) os transcripts dos sidecars headless com os `8` grants globais e a geração do título sem `#` no sidecar do Google (além da limitação estrutural conhecida de `npm run models:check` fora do host OpenCode já tratada por `AGENTS.md` §0.3 item 6).

---

# Ciclo 3 — 12/12/2026

## 6.1 Identificação da auditoria

- **Data e horário da execução:** 12/12/2026, 19:24 (America/Sao_Paulo, BRT — `2026-12-12T19:24:35-03:00`).
- **Período auditado:** **05/12/2026 19:24 → 12/12/2026 19:24 (BRT)** (últimos 7 dias móveis exclusivos).
  - **Commits na janela:** **32 commits** na branch `main` (`3649a375` em 06/12 21:13 até `9f21cf65` em 12/12 19:14; working tree limpo em `main...origin/main`), dos quais:
    - **3 commits de UI/CSS/Design System** (todos em 08/12, focados em `/minha-conta`): `ff03d38d` (`ATT - Minha Conta Data Hora`), `ccf4fe43` (`ATT - Minha Conta Data Hora Cancelamento e Pagamento`, ADR-0059) e `b8f9462f` (`ATT - Código de Rastreio`), além de **3 micro-commits apenas de `CHANGELOG.md`** em 08/12 (`0ef83d4c`, `bc01db1b`, `e28677c1`);
    - **2 commits de E2E público** (07–08/12): `3ca1303a` (`home.cy.js` + `placeholder.svg`) e `37c4fb39` (`music.cy.js`, `video.cy.js`, `dicas.cy.js`, `post.cy.js`);
    - **8 commits de governança, agentes, bench e infraestrutura com reflexo no fluxo de design**: `fd26f74f`, `22d35a1d`, `c148095f` (08/12 — `AGENTS.md`, compactação de `ARQUITETURA_SITE_PRIVADO.md`, quebra de linhas em `ARQUITETURA_SITE_PUBLICO.md` e `agent-docs-contract.test.js`), `c67ba24e`, `c8af84dc` (10/12 — bateria de modelos no OpenCode, promoção de `@oracle` para `muse-ember-1.1-free` e medição de `@designer`/`@oracle`), `afa9cfa5` (10/12 — `jest.config.db.js` com `coverage-db/`), `a757a470` e `e1a7ca99` (10/12 — calibração do canário `bench-ground-truth`).
  - **Sessões e CI na janela:** **24 sessões** no `ai-memory` (`6.066` observações, `42` páginas atualizadas, atribuindo claramente `antigravity-cli` × `open-code`) e **95 runs** de GitHub Actions no snapshot `logs/github-actions-snapshot.json` (`2026-12-12T21:16:26.232Z`): `29/29` `E2E Isolated (Cypress)`, `29/29` `Lint & Test Coverage Gate`, `29/29` `Test Coverage Gate (banco real)` e `8/8` `Load Tests (k6)` — **100% `success`, 0 falhas**.
- **Executor:** Antigravity (auditoria semanal somente de análise e planejamento — nenhuma implementação ou alteração em arquivos protegidos/código autorizada).
- **Escopo da análise:** fluxo completo de design do Site Público e do Painel Administrativo (`/admin`) — hierarquia normativa (`AGENTS.md`), aderência dos dois documentos de arquitetura, `design-system/MASTER.md` e os 5 overrides em `design-system/pages/`, tokens em `pages/styles/variables.css`, estilos globais e CSS Modules (`45` arquivos `.css` do app + `2` gerados em `coverage-db/`), páginas públicas e privadas (`minha-conta.js`, `entrar.js`, `checkout/[id].js`, `login.js`, `blog/[slug].js`, `blog/index.js`, `404.js`, `admin.js`), componentes de UI e painel (`AdminSales.js`, `AdminPosts.js`, `Button.module.css`), `tests/unit/tests-hygiene/css-tokens.test.js`, `cypress/e2e/design_responsive_a11y.cy.js`, `bench-ground-truth.test.js` e operação `@designer`/`@oracle`. Fora de escopo: regras de negócio puras de Mercado Pago, k6 e DB coverage já tratadas em `docs/melhoria_mercadopago.md` e `docs/retorno_da_semana.md`.
- **Fontes consultadas (somente leitura):**
  - Hierarquia normativa e arquitetura: `AGENTS.md` (completo, 279 linhas), `docs/ARQUITETURA_SITE_PUBLICO.md` (completo, 206 linhas), `docs/ARQUITETURA_SITE_PRIVADO.md` (completo, 253 linhas), `docs/melhoria_design.md` (Ciclos 1 e 2), `docs/adr/0059-orders-status-timestamps-paid-at-and-cancelled-at.md`, `CHANGELOG.md` (linhas 1–260).
  - Design System e agentes: `design-system/MASTER.md`, `design-system/pages/{admin,customer,home,login,posts}.md`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/designer_append.md`, `scripts/bench/papeis/gabarito-designer.md`, `scripts/bench/papeis/resultados/conferencia-2026-12-09-{designer,oracle}.md`, `conferencia-2026-12-10-oracle.md`.
  - Código, testes e configuração: `pages/minha-conta.js`, `pages/entrar.js`, `pages/checkout/[id].js`, `pages/styles/{CustomerPages.module.css,globals.css,variables.css}`, `components/Admin/{AdminSales.js,AdminPosts.js}`, `components/UI/Button.module.css`, `lib/domain/orders.js`, `jest.config.db.js`, `.gitignore`, `tests/unit/tests-hygiene/css-tokens.test.js`, `cypress/e2e/design_responsive_a11y.cy.js`, `logs/github-actions-snapshot.json`.
  - Git e memória (`ai-memory` MCP ativo ao vivo): `git status -sb`, `git log --since`/`git diff` (`ff03d38d~1..b8f9462f`), `memory_briefing`, `memory_recent`, `memory_query`, `memory_read_page` (`notes/minha-conta-*.md`, `notes/auditoria-agentes-ciclo-5-2026-12-08.md`, `sessions/{5a6eb218,50db3362,9db1d591}*.md`) e `memory_handoff_list`.
  - Verificações somente leitura executadas em `12/12/2026`:
    - `npx jest tests/unit/tests-hygiene/css-tokens.test.js tests/unit/tests-hygiene/agent-docs-contract.test.js tests/unit/scripts/bench-ground-truth.test.js --no-coverage` → **3/3 suítes, 30/30 testes aprovados** (`11/11` `css-tokens`, `3/3` `agent-docs-contract`, `16/16` `bench-ground-truth` com `5/5` papéis calibrados).
    - `npm run lint` (`0` erros), `npm run lint:chars` (`0` erros em `870` arquivos), `npm run knip` (`0 issues`), `npm run lint:workflows` (`actionlint 1.7.12`, `0` erros).
    - `npm run models:check` → `EXIT=2` (`NÃO VERIFICADO — spawnSync opencode ENOENT`, esperado fora do host OpenCode; sintaxe válida: preset `zen`, `6` modelos, `1` reserva).
    - Varreduras estáticas em memória (`node -e`, sem gravar arquivos): todos os `47` `.css` encontrados (`45` do projeto + `2` gerados em `coverage-db/lcov-report/`), todas as `10` páginas de `pages/` (exceto `api/`, `_app.js`, `_document.js`) para `skip-link`/`<main>`/`<h1>`–`<h3>`/`Button size="sm"`/links sem classe, todos os `35` `style={{` listados em `BASELINE_STYLE_INLINE`, literais hex/`rgba()` fora de `variables.css` e cálculo WCAG 2.x para os pares de `CustomerPages.module.css` (`4,74:1` a `16,44:1`).
- **Limitações registradas:**
  1. **Sem renderização em navegador vivo nesta rodada:** por ser auditoria somente de análise e planejamento, nenhum navegador foi aberto manualmente; a sobreposição potencial de `.orderDatesRow` em `641–680px` é classificada como **Indício**. Os 4 viewports principais (`375×812`, `768×1024`, `1024×768`, `1440×900`) tiveram evidência E2E recente na CI (`29/29` runs verdes).
  2. **`npm run models:check` retornou `NÃO VERIFICADO` neste host:** comportamento esperado fora do host OpenCode (`AGENTS.md` §0.3 item 6); a última validação viva no host OpenCode ocorreu em `09–10/12` (`c67ba24e`/`c8af84dc`).
  3. **`.env*` não lido** (`AGENTS.md` §6).

## 6.2 Resumo do diagnóstico

O período de **05/12 a 12/12/2026** consolidou a **estabilidade estrutural e operacional** alcançada ao fim do Ciclo 2: **nenhuma regressão** ocorreu nos `14` problemas dos Ciclos 1 e 2 (`DS-01`..`DS-07`, `PR-01`..`PR-07`), todos os `95/95` runs de CI na janela fecharam com `success` (`29/29` E2E Cypress, `29/29` Lint & Coverage, `29/29` DB Coverage, `8/8` Load Tests), o MCP `ai-memory` operou normalmente com `_lint/report.md` em **`0` warnings** (`PR-07`), e as `3` evoluções visuais da semana em `/minha-conta` (`ff03d38d`, `ccf4fe43`, `b8f9462f`) seguiram integralmente os tokens de `variables.css`, atualizaram `customer.md` e `ARQUITETURA_SITE_PUBLICO.md` no mesmo commit e validaram os `4` viewports em `cypress/e2e/design_responsive_a11y.cy.js`.

Entretanto, a auditoria revelou **6 novos problemas** (**3 de implementação/design**: `DS-08` Alta, `DS-09` Média, `DS-10` Baixa; **3 de processo**: `PR-08` Alta, `PR-09` Média, `PR-10` Baixa) e **1 reincidência parcial de padrão** (`PR-05` — foco exclusivo no trecho alterado sem auditar o restante do arquivo tocado), concentrados em quatro eixos concretos:
1. **Acessibilidade e affordance pré-existentes expostos em `pages/minha-conta.js` (`DS-08` + `PR-05`):** embora os blocos novos de 08/12 tenham contraste `4,74:1`–`16,44:1` e layout limpo, `pages/minha-conta.js` foi editada 3 vezes no mesmo dia mantendo intactos: (a) **3 links nus sem `className`** (`<Link href="/">Produtos Religiosos</Link>` e 2 `<a href={normalizeMercadoPagoTicketUrl(...)}>` de PIX/boleto), que herdam `color: inherit; text-decoration: none` de `pages/styles/globals.css:30-33` ficando visualmente indistinguíveis do texto comum; (b) **2 botões `<Button size="sm">`** (`32px` de altura) no topo da área pública (e `3` similares em `pages/checkout/[id].js`), abaixo da meta de `≥ 44×44px` do `MASTER.md` §6; e (c) **ausência de `skip-link`** (presente em `index.js`, `404.js`, `blog/`, `admin.js`, mas ausente em `minha-conta.js`, `entrar.js`, `checkout/[id].js` e `login.js`).
2. **Vazamento silencioso de `coverage-db/` em `css-tokens.test.js` (`PR-08`):** o ADR-0060 (`afa9cfa5`, 10/12) criou `coverage-db/` (gerado pelo Jest com `lcov-report/base.css` e `prettify.css`), mas `tests/unit/tests-hygiene/css-tokens.test.js:23` ignora apenas `coverage`, fazendo o guard varrer **47 arquivos `.css`** (2 deles artefatos locais do Istanbul) e mascarar a contagem mínima `>= 45`.
3. **Assimetria pós-ADR-0059 entre Site Público e Painel (`DS-09`):** `lib/domain/orders.js` já entrega `paid_at` e `cancelled_at` em `getAdminOrders`/`getAdminOrderById` (`SELECT o.*`), mas `components/Admin/AdminSales.js` não exibe `created_at`, `paid_at` nem `cancelled_at` no modal nem formata `created_at` no CSV, além de rotular `pending` como `"Pendente"` na tabela/badge e `"Aguardando pagamento"` no filtro/público.
4. **Lacunas pontuais de cobertura e documentação (`PR-09`, `PR-10`, `DS-10`):** `/checkout/[id]` segue fora de `design_responsive_a11y.cy.js`, `posts.md` §3.2 ainda descreve `style={{` já migrado para `adminPosts.module.css`, e permanecem pequenas dívidas de legado (`4` hexes não-marca em `Stack`/`ImageOptimized`/`ImageLightbox`, `11` `style={{` estáticos na `BASELINE_STYLE_INLINE` e indício de aperto em `.orderDatesRow` na faixa estreita `641–680px`).

### Diferenciação temporal (regra de temporalidade)
- **Aconteceu na janela (`05/12 19:24 → 12/12 19:24`):** entregas visuais/layout de `/minha-conta` (`ff03d38d`, `ccf4fe43` / ADR-0059, `b8f9462f` em `08/12`) e atualização de `customer.md`, `ARQUITETURA_SITE_PUBLICO.md` e `design_responsive_a11y.cy.js`; `3` micro-commits de `CHANGELOG.md` em `08/12` seguidos da regra preventiva `OP-29` em `AGENTS.md` §7.6 (`fd26f74f`); compactação de `ARQUITETURA_SITE_PRIVADO.md` + criação de `agent-docs-contract.test.js` (`22d35a1d`); specs E2E públicos (`3ca1303a`, `37c4fb39`); criação de `coverage-db/` sem exclusão em `css-tokens.test.js` (`afa9cfa5`, `10/12`); promoção de `@oracle` para `muse-ember-1.1-free` e medições de `@designer`/`@oracle` (`c67ba24e`, `c8af84dc`, `09–10/12`).
- **Pré-existente (anterior a `05/12`), exposto ou mantido durante o período:** links sem classe sob `globals.css` e `Button size="sm"` em `minha-conta.js` e `checkout/[id].js` (expostos ao revisar/editar `minha-conta.js` em `08/12`), ausência de `skip-link` nas `4` páginas de visitante/login (`entrar`, `minha-conta`, `checkout/[id]`, `login`), `<h1>` duplicado condicional em `checkout/[id].js` (L762 × L896 — mutuamente exclusivos na árvore renderizada, portanto 1 `<h1>` visível por estado), `4` hexes legados fora de `variables.css`, `11` `style={{` estáticos na `BASELINE_STYLE_INLINE` (dos `35` totais) e trecho legado em `posts.md` §3.2 (`style={{` já migrado em `AdminPosts.js`).

### Validação crítica do fluxo (10 critérios do §5)

| # | Critério avaliado | Resultado | Origem / Classificação | Evidência verificada |
|---|---|---|---|---|
| 1 | Instruções do `AGENTS.md` seguidas corretamente | **Sim (com ressalva em escopo de arquivo)** | **Processo validado** (documentação/testes) + **Confirmado** (lacuna `PR-05`/`PR-08`) | `customer.md`, `ARQUITETURA_SITE_PUBLICO.md` e `ADR-0059` atualizados nos mesmos commits (`ff03d38d`/`ccf4fe43`/`b8f9462f`); `OP-29` aplicado em `08/12`; porém revisões em `minha-conta.js` não checaram links/botões/`skip-link` do resto do arquivo e `afa9cfa5` não atualizou `css-tokens.test.js`. |
| 2 | Agentes executando tarefas de design adequadamente | **Sim (`antigravity-cli`); `open-code` apenas em bench** | **Processo validado** | `ai-memory` comprova que todas as `3` tarefas reais de UI (`5a6eb218`, `50db3362`, `9db1d591`) rodaram no `antigravity-cli` acumulando papéis com guardrails locais. No `open-code`, `@designer` (`big-pickle`) e `@oracle` (`muse-ember-1.1-free`) passaram no bench (`0` citações inválidas), sem entrega visual real em campo na janela. |
| 3 | Análises acontecendo antes das implementações | **Sim nos itens alterados; parcial quanto a irmãos/painel** | **Processo validado** (público) / **Confirmado** (`DS-09`) | As `3` entregas de `/minha-conta` consultaram `customer.md` e `ARQUITETURA_SITE_PUBLICO.md` antes de codar e geraram o `ADR-0059` com alternativas avaliadas; faltou análise espelho em `AdminSales.js` (`DS-09`). |
| 4 | Arquivos corretos identificados e utilizados | **Sim (zero duplicação)** | **Processo validado** | Reutilizados `CustomerPages.module.css` (sem criar CSS paralelo), `Button`, `AppIcon`, `utils/format-order-date.js` e `design_responsive_a11y.cy.js`. |
| 5 | Divergências entre arquitetura documentada e código real | **Sim (4 divergências pontuais identificadas)** | **Confirmado** | (a) `MASTER.md` §6 exige toque `≥ 44px`, mas `minha-conta.js` e `checkout/[id].js` usam `<Button size="sm">` (`32px`); (b) `posts.md` §3.2 descreve `style={{` já migrado em `AdminPosts.js` (`adminPosts.module.css`); (c) `AdminSales.js` exibe `"Pendente"` vs `"Aguardando pagamento"` documentado em `ARQUITETURA_SITE_PRIVADO.md` §4.8; (d) `css-tokens.test.js` lê `coverage-db/` apesar do comentário declarar cobertura apenas dos arquivos do projeto. |
| 6 | Procedimentos redundantes ou desnecessários | **Baixo (1 erro de processo corrigido na própria janela)** | **Processo validado** | Em `08/12`, `3` micro-commits exclusivos de `CHANGELOG.md` (`0ef83d4c`, `bc01db1b`, `e28677c1`) dispararam `9` runs extras de CI; corrigido no mesmo dia pela regra `OP-29` (`AGENTS.md` §7.6, `fd26f74f`), zerando recorrências de `09/12` a `12/12`. |
| 7 | Problemas identificados recebendo soluções definitivas | **Sim para Ciclos 1–2; novos abertos aguardam plano** | **Processo validado** | Todos os `14` problemas anteriores permaneceram resolvidos (`css-tokens.test.js` `11/11` e `29/29` E2E verdes). Os novos defeitos (`DS-08`..`PR-10`) ainda não tinham sido mapeados. |
| 8 | Validações realizadas são suficientes | **Forte em CI/E2E, com lacunas de escopo específicas** | **Confirmado** (`PR-08`, `PR-09`) | `29/29` runs E2E em 4 viewports e `30/30` testes de higiene/canário são robustos, porém não validam `/checkout/[id]` no E2E responsivo, altura `≥ 44px` em `/minha-conta`, links sem estilo visível sob `globals.css`, `skip-link` nem ignoram `coverage-db/`. |
| 9 | Melhorias propostas preservam funcionamento atual | **Sim** | **Processo validado** | Todas as ações propostas (`C3-A01`..`C3-B02`) preservam `100%` das regras de proteção (§8 público / §9 privado), os `5` arquivos vigiados pelo `bench-ground-truth.test.js` e as APIs/schemas existentes. |
| 10 | Oportunidades para tornar o fluxo mais eficiente e previsível | **Sim** | **Confirmado** | Isolar `coverage-db/` (`C3-A02`), blindar `skip-link`/links/botões públicos (`C3-A01`/`C3-M02`), alinhar `AdminSales` ao `ADR-0059` (`C3-M01`) e atualizar `posts.md`/`home.md` (`C3-B01`). |

## 6.3 Fluxo de trabalho identificado

### 4.1 Rotinas e atores
- **Fluxo prescrito (`AGENTS.md` §0–§7):**
  1. Identificação da área (`Site Público`, `Site Privado` ou ambos) e leitura obrigatória dos documentos de arquitetura (`§0.1` e `§0.3`).
  2. Leitura/atualização de `design-system/MASTER.md` e `design-system/pages/<pagina>.md` **antes** de codar (`§4`).
  3. Execução: no `oh-my-opencode-slim`, `orchestrator` (`deepseek-v4.1-flash-free` / reserva `nemotron-3.5-super-vl-free`) → `explorer` (`hy4-flash-free`) → `designer` (`opencode/big-pickle` + skill `ui-ux-pro-max`, sem MCPs) → `fixer` (`iceman-free`) → `oracle` (`opencode/muse-ember-1.1-free` desde `10/12`, reserva documentada `mimo-v2.6-flash-free`, com skill `frontend-checklist-global` + MCP `frontend-checklist`). Fora do slim (`antigravity-cli`), o agente acumula os papéis sequencialmente com guardrails locais (`frontend-checklist-global` + `MASTER.md`).
  4. Fechamento (`§7`): testes Jest, `css-tokens.test.js`, `agent-docs-contract.test.js` (novo em `08/12`), `bench-ground-truth.test.js` (vigiando `MASTER.md`, `variables.css`, `components/UI/{Button,Input,BaseCard}.module.css`), `cypress/e2e/design_responsive_a11y.cy.js` nos `4` viewports, `lint`, `lint:chars`, `knip`, `lint:workflows`, atualização de docs e snapshot CI.
- **Rotinas reais observadas na janela (`05/12–12/12`):**
  - **Execução real de UI no `antigravity-cli`:** `100%` das tarefas visuais da janela (`ff03d38d`, `ccf4fe43`, `b8f9462f`) seguiram o fluxo sequencial completo em sessão única (pesquisa → ADR/código/CSS → `customer.md` + `ARQUITETURA_SITE_PUBLICO.md` → Jest + `test:e2e:isolated` nos `4` viewports → CI).
  - **Calibração e governança no `open-code`:** o `open-code` executou `14` sessões na janela dedicadas a testes, CI/k6, cobertura e bateria de modelos (`c67ba24e`, `c8af84dc`), confirmando `@designer` (`big-pickle`) e promovendo `@oracle` para `muse-ember-1.1-free` (`50 s`, `3/3`, `0` erros).
  - **Rotina que precisa de ajuste:** revisão de arquivo inteiro ao editar tela existente (checklist do arquivo completo em vez de apenas o diff novo) e acoplamento entre novos diretórios de saída (`coverage-db/`) e filtros de varredura de higiene (`css-tokens.test.js`).

### 4.2 Etapas e 4.3 Processos observados na janela (`05/12–12/12`)
1. **Recebimento e compreensão:** solicitações claras do operador focadas na tela `/minha-conta` (`5a6eb218` Data do pedido, `50db3362` Data do cancelamento/pagamento, `9db1d591` Código de rastreio) e nas suítes E2E públicas (`3ca1303a`, `37c4fb39`).
2. **Análise e arquitetura:** consulta prévia comprovada a `ARQUITETURA_SITE_PUBLICO.md` e `customer.md`; quando houve necessidade de schema (`paid_at`/`cancelled_at`), foi criado o `ADR-0059` com avaliação de alternativas antes da implementação.
3. **Execução e sincronia documental:** `customer.md`, `ARQUITETURA_SITE_PUBLICO.md`, `README.md`, `PROJECT_*.md` e `CHANGELOG.md` foram atualizados no mesmo passo; `ARQUITETURA_SITE_PRIVADO.md` foi compactado (`63.492 → 39.249 B`) em `22d35a1d` cabendo em leitura única com guarda automatizada (`agent-docs-contract.test.js`).
4. **Validação final:** todas as `3` entregas visuais foram validadas com Jest (`minha-conta.js` `100%` Stmts/Lines/Funcs, `98,59%` Branch), `npm run test:e2e:isolated` (`12/12` specs / `51/51` cenários com `Chrome for Testing 158`) e os `3` workflows de CI em `github-actions-snapshot.json`.
5. **Desvio pontual corrigido e desvio residual:** os `3` commits exclusivos de `CHANGELOG.md` em `08/12` foram corrigidos por `AGENTS.md` §7.6 (`fd26f74f`); o único desvio de processo que cruzou a janela aberto foi `PR-08` (`coverage-db/` em `10/12`).

### 4.6 Procedimentos que devem ser evitados (baseados nas ocorrências da janela)
- **Revisar apenas o diff de uma tela reeditada:** editar `pages/minha-conta.js` `3` vezes mantendo links nus invisíveis, `<Button size="sm">` público e ausência de `skip-link` repete o padrão de revisão parcial visto em `DS-04`/`PR-05`.
- **Evoluir entidade compartilhada (pedidos internos / ADR-0059) só no Site Público:** omitir `paid_at`/`cancelled_at`/`created_at` no modal de `AdminSales.js` cria assimetria de informação entre visitante e operador (`DS-09`).
- **Criar diretórios gerados (`coverage-db/`) sem revisar varreduras estáticas:** permite que testes de higiene varram HTML/CSS de terceiros (`Istanbul`), mascarando contagens mínimas (`PR-08`).
- **Renderizar `<Link>`/`<a>` sem `className` ou `<Button size="sm">` em páginas públicas:** `globals.css:30-33` remove sublinhado e cor de link por padrão (`color: inherit; text-decoration: none`), tornando o link invisível se não estilizado; `size="sm"` (`32px`) viola o alvo mínimo de `44×44px` (`MASTER.md` §6).
- **Tocar nos `5` arquivos vigiados pelo canário (`MASTER.md`, `variables.css`, `Button/Input/BaseCard.module.css`) sem reexecutar `bench-ground-truth.test.js`.**

### 4.7 Correções e entregas realizadas nos últimos 7 dias (evidência de execução e validação)

| Data / Commit / Agente | Escopo / Problema resolvido | Aderência aos padrões | Retrabalho / Pendência |
|---|---|---|---|
| 07–08/12 `3ca1303a`, `37c4fb39` (`open-code` / `antigravity-cli`) | Isolamento de `home.cy.js` com fixtures + `placeholder.svg` e criação de `music.cy.js`, `video.cy.js`, `dicas.cy.js` (ADR-0057 / ADR-0058) | Alta — valida loading/erro/cards reais sem quebrar o layout | Nenhum retrabalho; faltam os fluxos visuais de `/checkout/[id]` em `design_responsive_a11y.cy.js` (`PR-09`) |
| 08/12 `ff03d38d` (`antigravity-cli` `5a6eb218`) | `Data do pedido` em `dd/mm/aaaa - HH:mm:ss` (`format-order-date.js`), `<time dateTime>`, `tabular-nums`, `.orderDetailsGrid` `3/2/1` cols e `.orderAddress` em `CustomerPages.module.css` | Alta na parte nova — tokens canônicos, contraste `7,17:1`–`16,44:1`, `customer.md` + `ARQUITETURA_SITE_PUBLICO.md` + E2E 4 viewports | Remodelado horas depois em `ccf4fe43` para acomodar `Data do cancelamento` e `Data do pagamento` (`3` sessões sequenciais) |
| 08/12 `ccf4fe43` (`antigravity-cli` `50db3362`) | ADR-0059 (`paid_at`/`cancelled_at` em `orders`), `.orderDetailsGrid` (`5` itens c/ spans por breakpoint) + `.orderDatesRow` (`3` colunas até `768px`, `1fr` em `≤ 640px`) | Alta na parte nova — `customer.md`, `ARQUITETURA_SITE_PUBLICO.md`, `orders.db.test.js` e `design_responsive_a11y.cy.js` validados | Exposição de links nus / `Button size="sm"` / ausência de `skip-link` em `minha-conta.js` não detectada (`DS-08`); modal `AdminSales` não espelhou as novas datas (`DS-09`) |
| 08/12 `b8f9462f` (`antigravity-cli` `9db1d591`) | Regra condicionada de `Código de rastreio` (`resolveTrackingCodeDisplay`) em `pages/minha-conta.js` e `6` cenários de pedido no E2E | Alta — zero regressão visual, `minha-conta.test.js` (`12/12`), `checkout.cy.js` e `design_responsive_a11y.cy.js` (`5/5`) verdes | Mesmos achados pré-existentes mantidos em `minha-conta.js` (`DS-08`) |
| 08/12 `0ef83d4c`, `bc01db1b`, `e28677c1` (`antigravity-cli`) | `3` micro-commits exclusivos para registrar Run IDs de CI no `CHANGELOG.md` | Baixa eficiência (gerou `9` runs de CI extras sem alteração funcional) | Resolvido no mesmo dia por `AGENTS.md` §7.6 (`fd26f74f` / `OP-29`) |
| 08/12 `fd26f74f`, `22d35a1d`, `c148095f` (`antigravity-cli`) | Compactação de `ARQUITETURA_SITE_PRIVADO.md` (`39.249 B`), quebra de linhas `≤ 850` chars no Público, criação de `agent-docs-contract.test.js`, guardrail `ai-memory` `Stop` | Alta — todos os docs de arquitetura cabem em leitura única integral (`3/3` em `agent-docs-contract`) | Sem pendência de design |
| 10/12 `c67ba24e`, `c8af84dc` (`open-code`) | Bateria de modelos free no OpenCode, promoção de `@oracle` para `muse-ember-1.1-free` (`50 s`, `3/3`, `0` erros) e medições no papel `@designer` | Alta — `models:check` verde no host OpenCode e `bench-ground-truth.test.js` (`16/16`) calibrado | Nenhuma entrega de UI real rodou no OpenCode na janela (acompanhar no Ciclo 4) |
| 10/12 `afa9cfa5` (`open-code`) | Gates de cobertura por arquivo (`jest.config.js` e `jest.config.db.js`) criando diretório `coverage-db/` | Parcial no ecossistema de design — `coverage-db/` não foi excluído em `css-tokens.test.js` | Gerou `PR-08` (aberto) |

## 6.4 Problemas encontrados

### Reavaliação dos itens dos Ciclos 1 e 2 (`DS-01`..`DS-07`, `PR-01`..`PR-07`)
- **`DS-01` a `DS-07` (Implementação/Design):** todos os **7 problemas** permanecem **corrigidos e estáveis** em 12/12/2026 (`css-tokens.test.js` `11/11` verde, `0` tokens ausentes nos `45` `.css` do app, `0` regressões de `style={{` nos arquivos saneados e `0` usos indevidos de `--color-text-tertiary`).
- **`PR-01`, `PR-02`, `PR-04`, `PR-06`:** permanecem **corrigidos/encerrados**; uma lacuna residual distinta de sincronia nos overrides legados (`posts.md` §3.2 e `home.md` §1.6/§8) foi registrada como **`PR-10`** sem reabrir `PR-06`.
- **`PR-03` (Validação visual/responsiva/acessibilidade):** **mantido corrigido e fortalecido** — a cobertura em `design_responsive_a11y.cy.js` foi ampliada em `08/12` para validar `/minha-conta` nos 4 viewports (`29/29` runs E2E verdes na janela). Lacunas específicas remanescentes (`/checkout/[id]` fora do spec responsivo e ausência de assertiva de altura `≥ 44px` em `/minha-conta`) são registradas como **`PR-09`**. A **Opção 2B** (`axe-core` + `cypress-axe`) segue preservada como evolução opcional sob decisão do dono.
- **`PR-05` (Revisão restrita ao diff sem checar arquivo completo/irmãos — REINCIDÊNCIA PARCIAL):** os guards automatizados do Ciclo 2 estão verdes, porém a revisão humana/agente voltou a incidir apenas nos trechos novos de `pages/minha-conta.js` durante as `3` entregas de `08/12`, deixando expostos defeitos pré-existentes no mesmo arquivo (`DS-08`) e no módulo irmão `AdminSales.js` (`DS-09`).
- **`PR-07` (Observabilidade e `ai-memory`):** **reconfirmado resolvido** — acesso MCP `ai-memory` validado ao vivo em `12/12/2026`, `_lint/report.md` com **`0` warnings** (`23` achados apenas `info`), atribuição `antigravity-cli` × `open-code` visível nas `24` sessões da janela e `models:check` validado no host OpenCode em `09–10/12` (`EXIT=2` `NÃO VERIFICADO` no Antigravity conforme `AGENTS.md` §0.3 item 6).

---

### Novos problemas identificados no Ciclo 3

#### DS-08 — Acessibilidade e affordance em `pages/minha-conta.js` (e irmãs do visitante): links invisíveis sob `globals.css`, botões `size="sm"` (`32px < 44px`) e ausência de `skip-link`
- **Classificação:** **Confirmado** *(defeitos pré-existentes expostos durante as `3` edições de `08/12` em `minha-conta.js` e confirmados nas páginas irmãs do visitante)*.
- **Descrição:** Três falhas de conformidade com `MASTER.md` §3/§6/§7/§9/§10 e `ARQUITETURA_SITE_PUBLICO.md` §1.1/§2 coexistem na área do visitante:
  1. **Links nus invisíveis sob o reset global:** `pages/styles/globals.css:30-33` aplica `a { color: inherit; text-decoration: none; }`. Em `pages/minha-conta.js:169` (`<Link href="/">Produtos Religiosos</Link>`), L299–305 (`Abrir comprovante/QR no Mercado Pago`) e L317–323 (`Abrir boleto para pagamento`), e em `pages/login.js:203` (`<a href={item.href}>{item.text}</a>`), os links não possuem `className` que restaure cor/sublinhado/foco, ficando visualmente idênticos ao texto comum e sem `outline`/`box-shadow` padronizado de foco (viola WCAG 2.2 SC 1.4.1 / 2.4.7 e `MASTER.md` §2/§7).
  2. **Alvos clicáveis de `32px` em páginas públicas:** `pages/minha-conta.js:125` (`Sair da conta`) e L153 (`Atualizar status`), além de `pages/checkout/[id].js:788`, L824 e L1083 (`Copiar código PIX`, `Copiar linha digitável`, `Ajustar quantidade...`), utilizam `<Button size="sm">`, que em `components/UI/Button.module.css:35-39` possui `height: var(--spacing-8)` (`32px`), abaixo do mínimo de `40px–44px` (`≥ 44×44px`) exigido pelo `MASTER.md` §6 e `ARQUITETURA_SITE_PUBLICO.md` §1.1 item 6 para páginas públicas.
  3. **Ausência de `skip-link` nas rotas do visitante e login:** `pages/404.js`, `pages/index.js`, `pages/blog/index.js`, `pages/blog/[slug].js` e `pages/admin.js` já possuem `<a href="#main-content" className="skip-link">`, mas `pages/minha-conta.js:118`, `pages/entrar.js:287`, `pages/checkout/[id].js:706` e `pages/login.js` têm `<main id="main-content">` sem o `skip-link`.
- **Evidências encontradas:** leitura integral e varredura AST/regex em `pages/minha-conta.js` (L118, L125, L153, L169, L299–305, L317–323), `pages/checkout/[id].js` (L706, L788, L824, L1083), `pages/entrar.js` (L287), `pages/login.js` (L203), `pages/styles/globals.css` (L30–33, L36–56) e `components/UI/Button.module.css` (L35–39).
- **Arquivos/componentes relacionados:** `pages/minha-conta.js`, `pages/checkout/[id].js`, `pages/entrar.js`, `pages/login.js`, `pages/styles/CustomerPages.module.css`, `pages/styles/Login.module.css`.
- **Etapa em que ocorre:** implementação original e revisão das entregas de `08/12` (`ff03d38d`, `ccf4fe43`, `b8f9462f`).
- **Causa identificada:** reset global `a { color: inherit; text-decoration: none; }` sem classe de link padrão aplicada nesses `<Link>`/`<a>`; escolha de `size="sm"` do painel administrativo (`32px`) em telas públicas; revisão concentrada exclusivamente nas linhas do diff de `08/12` (`PR-05`).
- **Impactos:** baixa visibilidade de links de ação (PIX, boleto e retorno à vitrine), desconforto/erro de toque em dispositivos móveis (`32px < 44px`) e navegação por teclado sem salto ao `<main>` nas páginas de conta, login e checkout.
- **Situação atual:** **corrigido (12/12/2026)** — ver `### Fechamento do Ciclo 3 (12/12/2026)` (Prioridade Alta; nota de confronto: `.summaryList a` em `pages/login.js` já era estilizado por `Login.module.css:111-125` e foi mantido intacto, enquanto `id="main-content"` faltante em `pages/login.js` e os 2 botões `size="md"` de `40px` em `pages/checkout/[id].js` também foram corrigidos).

#### DS-09 — Assimetria Site Público × Painel Administrativo pós-ADR-0059: datas (`created_at`/`paid_at`/`cancelled_at`) ausentes no modal de `AdminSales`, CSV sem `formatOrderDateTime` e rótulo `pending` divergente
- **Classificação:** **Confirmado**.
- **Descrição:** Embora `lib/domain/orders.js` (`getAdminOrders` e `getAdminOrderById`, via `SELECT o.*`) já retorne `created_at`, `paid_at` e `cancelled_at` após a migration `026` (ADR-0059, `08/12`), o painel em `components/Admin/AdminSales.js` não recebeu a contrapartida visual:
  1. O modal `"Gerenciar Pedido #..."` (`AdminSales.js:742-806`) não exibe `Data do pedido`, `Data do pagamento` nem `Data do cancelamento` — informações que o próprio cliente passa a ver em `/minha-conta`.
  2. O CSV exportado (`AdminSales.js:497`) envia `order.created_at` cru (ISO UTC) em vez de `formatOrderDateTime` (`dd/mm/aaaa - HH:mm:ss` já criado em `utils/format-order-date.js`), enquanto `AdminAudit` e os textos do sistema adotam formato `dd/mm/aaaa`.
  3. O mapeamento de status `pending` em `AdminSales.js` diverge entre si e com o documento de arquitetura: o `<select>` (`L209`) e `ARQUITETURA_SITE_PRIVADO.md` §4.8 + `/minha-conta` usam `"Aguardando pagamento"`, mas `getPaymentBadge('pending')` (`L245`) exibe `"Pendente"` na tabela e no modal.
- **Evidências encontradas:** `components/Admin/AdminSales.js` (`created_at: 1` ocorrência em L497; `paid_at: 0`, `cancelled_at: 0`, `formatOrderDateTime: 0`; L209 vs L245; L742–806), `lib/domain/orders.js` (`getAdminOrders` e `getAdminOrderById`), `utils/format-order-date.js`, `docs/ARQUITETURA_SITE_PRIVADO.md` §4.8.
- **Arquivos/componentes relacionados:** `components/Admin/AdminSales.js`, `utils/format-order-date.js`, `tests/unit/components/Admin/AdminSales.test.js`, `docs/ARQUITETURA_SITE_PRIVADO.md` (§4.8).
- **Etapa em que ocorre:** implementação (`ccf4fe43`) e análise transversal Público × Privado.
- **Causa identificada:** entrega do ADR-0059 focada exclusivamente na demanda do visitante (`/minha-conta`), sem verificação de paridade no módulo irmão administrativo (`AdminSales.js`).
- **Impactos:** operador do painel não visualiza no modal quando o pedido foi pago ou cancelado nem obtém datas legíveis em pt-BR no CSV, além de ambiguidade terminológica (`Pendente` × `Aguardando pagamento`).
- **Situação atual:** **corrigido (12/12/2026)** — datas `<time>` (`Data do pedido`, `Data do pagamento`, `Data do cancelamento`) no modal e CSV em pt-BR com 3 colunas em `AdminSales.js`, e selo `pending` unificado como `"Aguardando pagamento"` em código e docs (Prioridade Média).

#### DS-10 — Dívidas visuais/técnicas menores fora dos detectores ativos: 4 hexes avulsos não-marca, mistura de `--border-radius-md`/`-lg`, 11 `style={{` estáticos na baseline e indício de aperto de `.orderDatesRow` em `641–680px`
- **Classificação:** **Confirmado** (hexes, raios e `style={{` estáticos) / **Indício** (largura de `.orderDatesRow` em `641–680px`).
- **Descrição:** Varredura completa dos `45` `.css` e dos `35` `style={{` restantes na `BASELINE_STYLE_INLINE` de `css-tokens.test.js` aponta quatro dívidas menores concentradas e rastreáveis:
  1. **4 hexes literais não-marca fora de `variables.css`:** `Stack.module.css:121` (`#e5e5e5`, idêntico a `var(--color-border-light)`/`var(--color-bg-tertiary)`), `ImageOptimized.module.css:11` (`#f0f0f0`, sem token equivalente ou substituível por `var(--color-bg-tertiary)`/`var(--color-bg-secondary)`) e `ImageLightbox.module.css:60,94` (`#ffffff`, substituível por `var(--color-text-inverse)` ou token de branco puro; as demais ocorrências em `ProductCard`/`MusicCard`/`Blog.module.css` são cores de marca documentadas ou fallbacks de `var(--color-error-*)`).
  2. **Mistura residual de raios `--border-radius-md` (`6px`) vs `--border-radius-lg` (`8px`):** `CustomerPages.module.css:153,163,174,184,471,494` (`.alert*`, `.pixBox`, `.qrImage`) e `globals.css:45` (`.skip-link`) mantêm `6px` (`--border-radius-md`), enquanto `MASTER.md` §5 preconiza `8px` (`--border-radius-lg`) ou `12px` (`--border-radius-xl`) para caixas/contêineres e `customer.md` deixou os alertas fora da unificação do Ciclo 2.
  3. **`11` ocorrências estáticas dentro da `BASELINE_STYLE_INLINE`:** embora `24` dos `35` `style={{` restantes em `pages/`/`components/` sejam genuinamente dinâmicos (`--cols-*`, `--main-margin`, `gridColumn`, `opacity`, `animationDuration`, `left/top`, props de `ImageOptimized`/`LazyIframe`), **`11`** são puramente estáticos (`AdminAudit.js:164-167` — `4` larguras de skeleton; `CrudTable.js:141,145,151,152` — `4` dimensões de skeleton; `Input.js:132`, `Select.js:291`, `TextArea.js:159` — `3` `<svg style={{ flexShrink: 0 }}>`).
  4. **Indício de aperto horizontal de `.orderDatesRow` em `641–680px`:** `CustomerPages.module.css:579-582` mantém `.orderDatesRow` em `repeat(3, minmax(0, 1fr))` até `≤ 768px` (colapsando para `1fr` só em `≤ 640px`), enquanto cada `.orderDateValue` tem `white-space: nowrap` (`dd/mm/aaaa - HH:mm:ss` ≈ `145px` + rótulo `Data do cancelamento:` em linha anterior ou ao lado). O E2E valida `768px` e `375px`, mas não a faixa `641–680px`.
- **Evidências encontradas:** varreduras estáticas em `components/Layout/Stack.module.css:121`, `components/Performance/styles/ImageOptimized.module.css:11`, `components/UI/ImageLightbox.module.css:60,94`, `pages/styles/CustomerPages.module.css:153-184,471,494,579-606`, `pages/styles/globals.css:45` e listagem das `35` linhas `style={{` de `BASELINE_STYLE_INLINE`.
- **Arquivos/componentes relacionados:** os arquivos citados acima + `components/Admin/{AdminAudit.js,CrudTable.js}` e `components/UI/{Input,Select,TextArea}.js`.
- **Etapa em que ocorre:** legado pré-Ciclo 1 + regra `@media (max-width: 768px)` de `ccf4fe43` (`08/12`).
- **Causa identificada:** legado não incluído nas ondas de `67a13f4d` e recorte do E2E em `4` breakpoints fixos (`375/768/1024/1440`).
- **Impactos:** baixo no curto prazo (nenhum defeito crítico em `768px` ou `375px`), porém mantém dívida residual na baseline e potencial sobreposição/corte de `.orderDatesRow` em larguras intermediárias (`641–680px`).
- **Situação atual:** **corrigido (12/12/2026)** — hexes e fallbacks redundantes tokenizados, raios alinhados para `--border-radius-lg`, `11` `style={{` estáticos migrados para CSS Modules (`35 → 24` estritamente dinâmicos) e `.orderDatesRow` confirmado empiricamente sem corte/sobreposição em `660×800` e `645×800` (Prioridade Baixa).

#### PR-08 — `css-tokens.test.js` não ignora `coverage-db/`, varrendo CSS gerados do Istanbul e mascarando a contagem real
- **Classificação:** **Confirmado**.
- **Descrição:** O commit `afa9cfa5` (`10/12/2026`, ADR-0060) passou a usar `coverageDirectory: 'coverage-db'` em `jest.config.db.js:22` (já listado no `.gitignore:57`). Porém, `tests/unit/tests-hygiene/css-tokens.test.js:23` define `DIRETORIOS_IGNORADOS = new Set(['node_modules', '.next', 'coverage', '.git'])`, omitindo `'coverage-db'`. Quando `npm run test:db:container` ou `jest --config jest.config.db.js --coverage` é executado localmente, os artefatos `coverage-db/lcov-report/base.css` e `coverage-db/lcov-report/prettify.css` passam a ser varridos por todos os detectores do `css-tokens.test.js` (tokens, `:focus`, `outline`, `--color-text-tertiary`) e inflam a contagem de arquivos `.css` de `45` (reais do projeto) para `47`.
- **Evidências encontradas:** `jest.config.db.js:22`, `tests/unit/tests-hygiene/css-tokens.test.js:23,347-348,452-453,500-501`, e saída da varredura de `12/12/2026` listando `coverage-db/lcov-report/base.css` e `coverage-db/lcov-report/prettify.css` entre os `47` `.css` (com dezenas de hexes de relatório do Istanbul).
- **Arquivos/componentes relacionados:** `tests/unit/tests-hygiene/css-tokens.test.js`, `jest.config.db.js`.
- **Etapa em que ocorre:** governança de testes/guards após introdução de `coverage-db/` (`10/12`).
- **Causa identificada:** criação de novo diretório ignorado no `.gitignore` sem atualização espelho em `DIRETORIOS_IGNORADOS` dos testes de higiene que varrem o repositório.
- **Impactos:** risco real de falso negativo ou falso positivo — se o relatório HTML do Istanbul passar a incluir `:focus` sem halo duplo, `var(--*)` ou `--color-text-tertiary`, o `css-tokens.test.js` passa a quebrar localmente após rodar testes de banco real; além disso, `expect(arquivosCss.length).toBeGreaterThanOrEqual(45)` fica artificialmente inflado para `47` mesmo se `2` CSS do projeto fossem apagados.
- **Situação atual:** **corrigido (12/12/2026)** — `'coverage-db'` e `'.eslintcache'` adicionados a `DIRETORIOS_IGNORADOS` em `css-tokens.test.js` com prova em disco e fixture temporária (Prioridade Alta).

#### PR-09 — Lacunas de cobertura no E2E (`/checkout/[id]` e altura `≥ 44px` em `/minha-conta`) e no guard estático (`skip-link`, `Button size="sm"` público, hexes não-marca)
- **Classificação:** **Confirmado**.
- **Descrição:** Embora `design_responsive_a11y.cy.js` e `css-tokens.test.js` tenham evoluído muito nos Ciclos 2 e 3, os defeitos confirmados em `DS-08` passaram sem qualquer alerta porque:
  1. `cypress/e2e/design_responsive_a11y.cy.js` valida `/`, `/blog/mulher-virtuosa`, `/entrar`, `/login`, `/404`, `/admin` e `/minha-conta`, mas **não visita `/checkout/[id]`** nos `4` viewports (o `checkout.cy.js` testa fluxo funcional em viewport padrão) e, no teste de `/minha-conta`, valida apenas os campos de pedido sem checar altura `≥ 44px` dos botões/links nem visibilidade diferenciada de links.
  2. `tests/unit/tests-hygiene/css-tokens.test.js` não verifica presença de `skip-link` nas páginas com `<main>`, não alerta sobre `Button size="sm"` em páginas públicas nem vigia hexes literais fora de `variables.css` (exceto marcas autorizadas).
- **Evidências encontradas:** leitura integral de `cypress/e2e/design_responsive_a11y.cy.js` (`532` linhas) e `tests/unit/tests-hygiene/css-tokens.test.js` (`562` linhas), confrontadas com os achados reais em `DS-08` e `DS-10`.
- **Arquivos/componentes relacionados:** `cypress/e2e/design_responsive_a11y.cy.js`, `tests/unit/tests-hygiene/css-tokens.test.js`.
- **Etapa em que ocorre:** definição e manutenção da suíte de validação automatizada.
- **Causa identificada:** expansão reativa dos testes conforme os incidentes anteriores, sem cobertura preventiva para affordance de links, toque `≥ 44px` em telas públicas, `skip-link` e rota `/checkout/[id]`.
- **Impactos:** regressões de acessibilidade e responsividade na rota de checkout e em páginas de conta/login podem entrar em produção sem falhar nos gates locais nem na CI.
- **Situação atual:** **corrigido (12/12/2026)** — cenário `/checkout/[id]`, alvos `≥ 44px`, affordance de links e faixa `645/660px` cobertos em `design_responsive_a11y.cy.js` (`6/6`), mais 3 novos invariantes estáticos no `css-tokens.test.js` (`15/15`) (Prioridade Média).

#### PR-10 — Trechos obsoletos/contraditórios em overrides de `design-system/pages/` (`posts.md` §3.2 e `home.md` §1.6/§8)
- **Classificação:** **Confirmado**.
- **Descrição:** Embora `customer.md` tenha sido mantido exemplarmente atualizado em `08/12`, dois overrides anteriores mantêm seções que contradizem o estado atual já saneado:
  1. `design-system/pages/posts.md:120-140` (§3.2) ainda apresenta snippet com `style={{ ... }}` inline para o toggle `"Posts | Categorias"` e observa que `"inline segue o padrão atual de AdminPosts.js"`, quando na realidade `AdminPosts.js:328-346` já foi migrado para CSS Module (`adminPosts.module.css` classes `.toggle`, `.toggleButton`, `.toggleButtonActive`) e `style={{` nesse contexto é proibido pelo `css-tokens.test.js`.
  2. `design-system/pages/home.md:59` (§1.6) ainda afirma `"o seletor de Vídeos hoje viola a norma (apenas anel cru 0 0 0 3px rgba(52,152,219,0.1) + outline: none)"` — defeito já corrigido antes mesmo do Ciclo 2 — e a seção §8 (`L212-218`) segue escrita no futuro (`"O que o doc (ARQUITETURA_SITE_PUBLICO.md) deverá passar a dizer"`), já integralmente conciliado.
- **Evidências encontradas:** leitura de `design-system/pages/posts.md:120-140`, `components/Admin/AdminPosts.js:321-346` e `design-system/pages/home.md:59,212-218`.
- **Arquivos/componentes relacionados:** `design-system/pages/posts.md`, `design-system/pages/home.md`.
- **Etapa em que ocorre:** governança e manutenção dos contratos de design (`design-system/pages/`).
- **Causa identificada:** atualizações de `28/11` adicionaram notas no topo e em §7 sem revisar o corpo histórico das seções anteriores dos arquivos.
- **Impactos:** agentes que consultam `posts.md` §3.2 podem tentar reintroduzir `style={{` inline em `AdminPosts.js` e falhar nos gates; notas antigas em `home.md` geram ruído de interpretação.
- **Situação atual:** **corrigido (12/12/2026)** — `design-system/pages/posts.md` (§3.2) e `home.md` (§1.6 e §8) sincronizados com a implementação vigente (Prioridade Baixa).

## 6.5 Pontos positivos

- **Execução disciplinada e sincronia exemplar em `/minha-conta` (`08/12`, `ff03d38d`, `ccf4fe43`, `b8f9462f`):** `100%` dos estilos novos em `CustomerPages.module.css` usaram tokens canônicos de `variables.css` (`4,74:1` a `16,44:1`), zero `style={{`, `tabular-nums`, `<time dateTime>`, `ADR-0059` bem fundamentado e atualização simultânea de `customer.md`, `ARQUITETURA_SITE_PUBLICO.md` e `design_responsive_a11y.cy.js`. **Processo validado.**
- **Maturação do E2E responsivo e das listagens públicas (`3ca1303a`, `37c4fb39`, `08/12`):** `design_responsive_a11y.cy.js` passou a validar geometria real da grade de pedidos nos `4` viewports (`375/768/1024/1440`), e a home ganhou specs isolados com fixtures cobrindo loading, erro e cards em `home.cy.js`, `music.cy.js`, `video.cy.js` e `dicas.cy.js` (`29/29` runs verdes na CI). **Processo validado.**
- **Leitura integral garantida e guarda contratual de documentos (`22d35a1d`, `08/12`):** `ARQUITETURA_SITE_PRIVADO.md` foi compactado de `63.492 B` para `39.249 B` (`0` linhas > `850` chars, leitura única sem truncamento até §9) e protegido por `agent-docs-contract.test.js` (`3/3` testes verdes). **Processo validado.**
- **Auto-correção rápida do fluxo de commits (`OP-29` / `fd26f74f`, `08/12`):** após `3` micro-commits só de `CHANGELOG.md`, `AGENTS.md` §7.6 formalizou o registro pós-push em `logs/github-actions-snapshot.json`, eliminando micro-commits redundantes no restante da janela. **Processo validado.**
- **Plena saúde de `ai-memory`, canário e catálogo OpenCode (`PR-07`):** MCP `ai-memory` operacional ao vivo, `_lint/report.md` em **`0` warnings**, separação clara `antigravity-cli` × `open-code`, `bench-ground-truth.test.js` **`16/16`** (`5/5` papéis calibrados) e `@oracle` promovido com evidência para `muse-ember-1.1-free` (`50 s`, `0` erros). **Processo validado.**
- **Preservação integral das regras de proteção e gates:** `100%` dos `95/95` runs de CI verdes na janela; `lint` (`0`), `lint:chars` (`870` arquivos, `0`), `knip` (`0`), `lint:workflows` (`0`) e `css-tokens.test.js` (`11/11`) todos aprovados; zero duplicação de componentes UI e zero violação das regras §8 (público) e §9 (privado).

## 6.6 Oportunidades de melhoria

| # | Oportunidade | Justificativa concreta (regra / evidência) |
|---|---|---|
| 1 | Isolar `coverage-db/` e corrigir contagem no `css-tokens.test.js` | Impede que relatórios gerados do Istanbul contaminem os `11` invariantes de design e restaura a contagem real exata (`45` `.css` do projeto) (`PR-08`). |
| 2 | Corrigir links nus, `Button size="sm"` e adicionar `skip-link` em `minha-conta.js` e irmãs do visitante | Cumpre `MASTER.md` §2/§6/§7/§9 (`≥ 44px` no público, links distinguíveis além de `globals.css:30-33`) e equipara `skip-link` ao padrão de `index.js`, `blog/` e `404.js` (`DS-08`). |
| 3 | Exibir `created_at`/`paid_at`/`cancelled_at` em `AdminSales`, formatar CSV e unificar rótulo `pending` | Fecha a assimetria funcional e terminológica entre `/minha-conta` e Gestão de Vendas pós-ADR-0059 reaproveitando `formatOrderDateTime` e `SELECT o.*` já existente (`DS-09`). |
| 4 | Expandir `design_responsive_a11y.cy.js` (`/checkout/[id]` + toque `≥ 44px`) e incluir guards de `skip-link`/`size="sm"`/hexes não-marca | Fecha a brecha de validação automatizada que permitiu `DS-08` e `DS-10` passarem invisíveis (`PR-09`). |
| 5 | Limpar trechos obsoletos em `posts.md` §3.2 / `home.md` §1.6,§8 e validar `.orderDatesRow` em `641–680px` | Evita que agentes sigam instrução antiga de `style={{` em `AdminPosts.js` (`PR-10`) e elimina risco de aperto em tablets estreitos (`DS-10`). |
| 6 | Tokenizar os `4` hexes legados não-marca, alinhar raios `CustomerPages`/`globals.css` e zerar os `11` `style={{` estáticos da baseline | Reduz dívida técnica da `BASELINE_STYLE_INLINE` (`35 → 24` estritamente dinâmicos) e elimina literais de cor legados (`DS-10`). |

Nenhuma recomendação decorre de preferência estética: todas se apoiam em WCAG 2.2 AA, `design-system/MASTER.md`, `AGENTS.md` ou nos dois documentos de arquitetura.

## 6.7 Plano de Ação por prioridade

> **Nenhuma ação abaixo foi executada.** Aguardar autorização específica do dono antes de iniciar qualquer edição.
> **Ordem recomendada de execução:** **`C3-A02` → `C3-A01` → `C3-M01` → `C3-M02` → `C3-B01` → `C3-B02`** *(executar `C3-A02` primeiro limpa a contaminação de `coverage-db/` antes de ampliar regras em `css-tokens.test.js` em `C3-M02`)*.

### Prioridade alta (2 ações)

#### C3-A02 — Excluir `coverage-db` da varredura de `css-tokens.test.js`
- **Objetivo:** impedir que arquivos gerados por `jest.config.db.js` contaminem os `11` invariantes estáticos de CSS e restaurem o baseline real de `45` arquivos `.css`.
- **Problema que pretende resolver:** `PR-08`.
- **Arquivos e componentes envolvidos:** `tests/unit/tests-hygiene/css-tokens.test.js`.
- **Alterações recomendadas:** incluir `'coverage-db'` (e, preventivamente, `'.eslintcache'` se aplicável) em `DIRETORIOS_IGNORADOS` (`tests/unit/tests-hygiene/css-tokens.test.js:23`) e validar que `listarArquivosCss()` retorna exatamente os `45` arquivos `.css` do projeto mesmo após rodar `npm run test:db:container`.
- **Dependências e impactos:** zero alteração de código de produção; sem dependências externas.
- **Riscos:** mínimo; apenas assegurar que nenhuma pasta legítima do código comece ou se chame `coverage-db`.
- **Cuidados para evitar duplicidades e regressões:** manter a checagem `>= 45` e todas as `11` suítes existentes intactas; não tocar em `jest.config.db.js` nem em `variables.css`.
- **Critérios de validação:** com `coverage-db/` presente no disco, `listarArquivosCss()` ignora `coverage-db/lcov-report/*.css`, retorna `45` arquivos e `npx jest tests/unit/tests-hygiene/css-tokens.test.js` passa `11/11`.
- **Ordem recomendada de execução:** **1º**.

#### C3-A01 — Corrigir links invisíveis, elevar botões públicos `size="sm"` para `≥ 44px` e adicionar `skip-link` na área do visitante
- **Objetivo:** garantir affordance visível de links, conformidade de alvo de toque (`≥ 44×44px`) e navegação por teclado (`skip-link`) em todas as páginas da conta do visitante, checkout e login.
- **Problema que pretende resolver:** `DS-08` (e fechar a reincidência parcial de revisão em `PR-05`).
- **Arquivos e componentes envolvidos:** `pages/minha-conta.js`, `pages/checkout/[id].js`, `pages/entrar.js`, `pages/login.js`, `pages/styles/CustomerPages.module.css`, `pages/styles/Login.module.css`, `design-system/pages/customer.md`, `design-system/pages/login.md`, `tests/unit/pages/{minha-conta,checkout,entrar,login}.test.js`.
- **Alterações recomendadas:**
  1. Criar classe `.inlineLink` (ou `.actionLink`) em `CustomerPages.module.css` (`color: var(--color-text-link)`, `text-decoration: underline`, hover `--color-text-link-hover`, foco duplo azul em `:focus-visible`) e aplicá-la aos `3` links sem classe em `pages/minha-conta.js` (L169, L299, L317); aplicar classe análoga em `Login.module.css` para o link dentro de `.summaryList` ou manter regra `.summaryList a` com `color: var(--color-text-link); text-decoration: underline` em `pages/login.js:203`.
  2. Elevar os botões públicos de `<Button size="sm">` (`32px`) para `size="md"` + `min-height: 44px` (via classe dedicada em `CustomerPages.module.css` ou `size="lg"` = `48px` onde apropriado, **sem editar `components/UI/Button.module.css`** que é vigiado pelo `bench-ground-truth.test.js`): `pages/minha-conta.js:125,153` (`Sair da conta`, `Atualizar status`) e `pages/checkout/[id].js:788,824,1083` (`Copiar código PIX`, `Copiar linha digitável`, `Ajustar quantidade...`).
  3. Adicionar `<a href="#main-content" className="skip-link">Pular para o conteúdo principal</a>` logo após a abertura do wrapper em `pages/minha-conta.js`, `pages/entrar.js`, `pages/checkout/[id].js` e `pages/login.js` (todos já possuem `<main id="main-content">`).
  4. Atualizar `design-system/pages/customer.md` e `login.md` sincronizando as classes e o padrão `≥ 44px`.
- **Dependências e impactos:** melhora acessibilidade e usabilidade móvel sem alterar contratos de API, SSR ou lógica de pagamento.
- **Riscos:** quebra de snapshot ou seletor em testes unitários/Cypress que chequem classe ou altura exata dos botões/links; em `pages/login.js`, cuidar para não alterar `.summaryList a { min-height: 44px }` além do estilo visual do link.
- **Cuidados para evitar duplicidades e regressões:** **NÃO** alterar `components/UI/Button.module.css`, `Input.module.css`, `BaseCard.module.css`, `variables.css` nem `MASTER.md` (vigiados pelo `bench-ground-truth.test.js`); não duplicar regra `.skip-link` já definida em `pages/styles/globals.css`.
- **Critérios de validação:** zero `<Link>`/`<a>` sem estilização visível em `minha-conta.js`/`login.js`; todos os botões interativos em `minha-conta.js` e `checkout/[id].js` com altura computada `≥ 44px`; `skip-link` presente em todas as páginas com `<main>`; `css-tokens.test.js`, `bench-ground-truth.test.js`, suítes de página e `npm run test:e2e:isolated` verdes.
- **Ordem recomendada de execução:** **2º**.

---

### Prioridade média (2 ações)

#### C3-M01 — Alinhar `AdminSales` ao ADR-0059 (datas no modal, CSV formatado e rótulo de status `pending`)
- **Objetivo:** garantir simetria informacional e terminológica entre `/minha-conta` (Site Público) e `Gestão de Vendas` (`/admin`) usando os campos já retornados pelo domínio (`created_at`, `paid_at`, `cancelled_at`).
- **Problema que pretende resolver:** `DS-09`.
- **Arquivos e componentes envolvidos:** `components/Admin/AdminSales.js`, `design-system/pages/admin.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` (§4.8, se houver mudança estrutural de campos visíveis, mediante aval), `tests/unit/components/Admin/AdminSales.test.js`.
- **Alterações recomendadas:**
  1. No modal `"Gerenciar Pedido #..."` (`AdminSales.js:742-806`), exibir **Data do pedido** (`formatOrderDateTime(selectedOrder.created_at)`), e condicionalmente **Data do pagamento** (quando `selectedOrder.paid_at`) e **Data do cancelamento** (quando `selectedOrder.cancelled_at`), reutilizando `utils/format-order-date.js`.
  2. Em `handleExportOrdersCsv` (`AdminSales.js:497`), formatar `created_at` com `formatOrderDateTime` (mantendo fallback `'-'`) e avaliar inclusão de colunas `Data Pagto`/`Data Cancelamento` sem quebrar consumidores existentes.
  3. **Decisão do dono:** unificar o rótulo de `payment_status === 'pending'` em `getPaymentBadge` (`L245`) para `"Aguardando pagamento"` (alinhado ao `<select>` L209, a `/minha-conta` e a `ARQUITETURA_SITE_PRIVADO.md` §4.8) ou manter `"Pendente"` ajustando a arquitetura.
- **Dependências e impactos:** requer aval do dono sobre o rótulo de `pending` e sobre atualização de `ARQUITETURA_SITE_PRIVADO.md` §4.8; não exige nova query SQL nem mudança em `lib/domain/orders.js` (`SELECT o.*` já entrega as colunas).
- **Riscos:** testes em `AdminSales.test.js` que consultem literalmente o texto `'Pendente'` ou o formato ISO no CSV precisarem de atualização alinhada.
- **Cuidados para evitar duplicidades e regressões:** reutilizar `formatOrderDateTime` de `utils/format-order-date.js` (nunca criar segunda função de formatação); manter integridade da trava de pedido cancelado (`ORDER_STATUS_OPTIONS` / estorno).
- **Critérios de validação:** modal de `AdminSales` exibe datas corretas em `dd/mm/aaaa - HH:mm:ss`; CSV exporta data pt-BR; zero divergência entre badge, filtro e documentação; `AdminSales.test.js`, `lint` e `knip` verdes.
- **Ordem recomendada de execução:** **3º**.

#### C3-M02 — Expandir `design_responsive_a11y.cy.js` (`/checkout/[id]` + toque `≥ 44px`) e reforçar `css-tokens.test.js`
- **Objetivo:** blindar automaticamente as lacunas descobertas em `DS-08`, `PR-08` e `PR-09` para impedir novas regressões.
- **Problema que pretende resolver:** `PR-09`.
- **Arquivos e componentes envolvidos:** `cypress/e2e/design_responsive_a11y.cy.js`, `tests/unit/tests-hygiene/css-tokens.test.js`.
- **Alterações recomendadas:**
  1. Em `cypress/e2e/design_responsive_a11y.cy.js`, incluir cenário da rota `/checkout/[id]` (usando `cy.intercept` de `/api/customer/auth` e `/api/checkout` sem dependências externas) validando os `4` viewports (`375×812`, `768×1024`, `1024×768`, `1440×900`) sem overflow horizontal, além de verificar `height >= 44` nos botões/links interativos de `/minha-conta` e `/checkout/[id]` e cor/sublinhado distinto em links inline.
  2. Em `tests/unit/tests-hygiene/css-tokens.test.js`, após `C3-A01`/`C3-A02`: (a) exigir `<a ... className="skip-link"` em toda página pública/privada que declare `<main` (exceto `design-system.js` se mantida fora ou incluída conforme aval); (b) proibir `size="sm"` em `<Button>` nas páginas públicas (`pages/` exceto `admin.js`/`design-system.js` e `components/Features/`); (c) bloquear introdução de novos hexes literais fora de `variables.css` com allowlist explícita e comentada apenas para cores de marca (`#ffe600`, `#c53316`, `#ff9900`, `#1db954`, `#3b5998`, `#25d366`, `#c13584`) e fallbacks documentados.
- **Dependências e impactos:** depende de `C3-A02` e `C3-A01` executados antes para que os novos testes nasçam verdes.
- **Riscos:** aumento marginal no tempo do E2E isolado (+5–10 s); falsos positivos em `regex` JSX se não houver testes de sanidade (válido vs inválido).
- **Cuidados para evitar duplicidades e regressões:** adicionar teste de sanidade para cada novo detector no `css-tokens.test.js`; manter `cy.intercept` sem chamadas reais ao Mercado Pago/Google no spec responsivo.
- **Critérios de validação:** cada detector falha em regressão plantada e passa no código limpo; `css-tokens.test.js` e `npm run test:e2e:isolated` 100% verdes.
- **Ordem recomendada de execução:** **4º**.

---

### Prioridade baixa (2 ações)

#### C3-B01 — Atualizar trechos obsoletos em `posts.md`/`home.md` e validar `.orderDatesRow` na faixa `641–680px`
- **Objetivo:** eliminar instruções contraditórias em `design-system/pages/` e confirmar empiricamente (ou ajustar) o comportamento da linha de datas em `/minha-conta` na faixa estreita `641–680px`.
- **Problema que pretende resolver:** `PR-10` e parte de `DS-10`.
- **Arquivos e componentes envolvidos:** `design-system/pages/posts.md`, `design-system/pages/home.md`, `pages/styles/CustomerPages.module.css`, `design-system/pages/customer.md`, `cypress/e2e/design_responsive_a11y.cy.js`.
- **Alterações recomendadas:**
  1. Em `design-system/pages/posts.md` §3.2 (`L120-140`), substituir o snippet com `style={{ ... }}` pela referência às classes reais de `components/Admin/styles/adminPosts.module.css` (`.toggle`, `.toggleButton`, `.toggleButtonActive`) e atualizar `Última atualização:`.
  2. Em `design-system/pages/home.md`, atualizar §1.6 (`L59`, removendo a afirmação de que o seletor de Vídeos "hoje viola a norma") e §8 (`L212-218`, marcando como já conciliado no `ARQUITETURA_SITE_PUBLICO.md`).
  3. **Inspeção visual/E2E na faixa `641–680px`:** testar `/minha-conta` em `660×800` (entre o breakpoint `768px` e `640px`). Caso `.orderDatesRow` em `3` colunas aperte ou gere overflow dentro de `.orderCard`, alterar o colapso de `.orderDatesRow` de `≤ 640px` para `≤ 768px` (ou `repeat(auto-fit, minmax(210px, 1fr))`), atualizando `customer.md` caso haja mudança.
- **Dependências e impactos:** sem impacto em regras de negócio ou APIs; previne desvios futuros de agentes em `AdminPosts.js`.
- **Riscos:** mínimo; alteração do breakpoint de `.orderDatesRow` só deve ser feita se a verificação em `660px` confirmar aperto real (para não quebrar o layout de `768px` já validado).
- **Cuidados para evitar duplicidades e regressões:** preservar a linha horizontal única de `.orderDatesRow` em `1440px`, `1024px` e `768px` exigida pelo `ADR-0059` e por `design_responsive_a11y.cy.js:505-515`.
- **Critérios de validação:** `design-system/pages/posts.md` sem menção a `style={{` como padrão atual; zero overflow nem corte em `660×800` e nos `4` viewports oficiais.
- **Ordem recomendada de execução:** **5º**.

#### C3-B02 — Tokenizar os 4 hexes legados não-marca, alinhar raios e zerar os 11 `style={{` estáticos da baseline
- **Objetivo:** concluir a limpeza residual de `BASELINE_STYLE_INLINE` (`35 → 24` estritamente dinâmicos), eliminar os últimos `4` hexes não-marca fora de `variables.css` e harmonizar raios `6px → 8px` em caixas de `CustomerPages`/`globals.css`.
- **Problema que pretende resolver:** `DS-10` (restante).
- **Arquivos e componentes envolvidos:** `components/Layout/Stack.module.css`, `components/Performance/styles/ImageOptimized.module.css`, `components/UI/ImageLightbox.module.css`, `components/Admin/{AdminAudit.js,CrudTable.js,styles/crud.module.css}`, `components/UI/{Input,Select,TextArea}.{js,module.css}`, `pages/styles/{CustomerPages.module.css,globals.css}`, `tests/unit/tests-hygiene/css-tokens.test.js`, `design-system/pages/customer.md`.
- **Alterações recomendadas:**
  1. Substituir os `4` hexes legados não-marca: `Stack.module.css:121` `#e5e5e5 → var(--color-border-light)`; `ImageLightbox.module.css:60,94` `#ffffff → var(--color-text-inverse)` (ou manter com nota de branco puro se preferido pelo dono); `ImageOptimized.module.css:11` `#f0f0f0 → var(--color-bg-tertiary)` (ou token existente equivalente).
  2. Migrar os `11` `style={{` estáticos (`AdminAudit.js:164-167`, `CrudTable.js:141,145,151,152`, `Input.js:132`, `Select.js:291`, `TextArea.js:159`) para classes nos CSS Modules correspondentes (mantendo `Input.module.css` **intacto** se tocar nela impactar âncoras de `bench-ground-truth.test.js` — verificar previamente!).
  3. **Decisão do dono:** alinhar `--border-radius-md` (`6px`) → `--border-radius-lg` (`8px`) em `.alert*`/`.pixBox` de `CustomerPages.module.css` e `.skip-link` de `globals.css`.
- **Dependências e impactos:** exige verificar antes quais linhas/classes de `components/UI/Input.module.css` são vigiadas por `bench-ground-truth.test.js` / `gabarito-designer.md` (`L39`, `L51`, `L104`, `L208`) para evitar quebra ou necessidade de recalibrar o bench sem necessidade.
- **Riscos:** alterar `Input.module.css` pode deslocar números de linha citados em `gabarito-designer.md` / `bench-ground-truth.test.js`.
- **Cuidados para evitar duplicidades e regressões:** caso alterar `Input.module.css` desloque linhas vigiadas pelo `bench-ground-truth`, optar por classe em `globals.css`/wrapper ou recalibrar o bench na mesma rodada conforme `AGENTS.md` §7.1; atualizar `BASELINE_STYLE_INLINE` removendo os `5` arquivos zerados.
- **Critérios de validação:** `css-tokens.test.js`, `bench-ground-truth.test.js`, `npm test`, `npm run lint` e `npm run knip` 100% verdes.
- **Ordem recomendada de execução:** **6º**.

## 6.8 Pendências e acompanhamento

Para reavaliar no **Ciclo 4** (a partir de **19/12/2026**):

1. **Ações do Ciclo 3 (`C3-A02`, `C3-A01`, `C3-M01`, `C3-M02`, `C3-B01`, `C3-B02`):** **todas concluídas e validadas em `12/12/2026`** (ver `### Fechamento do Ciclo 3 (12/12/2026)` abaixo) e **reconferidas em `14/12/2026`** contra código e testes (ver `### Reconciliação de verificação do Ciclo 3 (14/12/2026)`).
2. **Decisões concluídas / evoluções opcionais mantidas:**
   - Rótulo de `payment_status === 'pending'` unificado em `"Aguardando pagamento"` e modal/CSV de `AdminSales` exibindo as 3 datas (`created_at`, `paid_at`, `cancelled_at`) em pt-BR (`C3-M01` concluído);
   - Alertas/caixas de `CustomerPages.module.css` e `.skip-link` de `globals.css` unificados para `--border-radius-lg`, e breakpoint de `.orderDatesRow` mantido inalterado após confirmação empírica em `660×800` e `645×800` sem corte nem sobreposição (`C3-B01`/`C3-B02` concluídos);
   - Manter ou autorizar futuramente a **Opção 2B** (`axe-core` + `cypress-axe` no E2E, especificada desde o Ciclo 1 no §6.8).
   - Avaliar (decisão do dono) ampliar a invariante de hexes de `css-tokens.test.js` para CSS-in-JS, hoje restrita a `.css`: restam fallbacks `var(--token, #hex)`/SVG em `components/Performance/styles/criticalCSSRaw.js`, `pages/_app.js` e `pages/api/placeholder-image.js` (ver item 4 da reconciliação de `14/12/2026`). **Concluído em `24/12/2026`** — ver `§6.11`.
3. **Acompanhamento operacional do fluxo:**
   - Observar o primeiro ciclo real de tarefa visual executado no **OpenCode** com o novo trio calibrado (`@designer` `opencode/big-pickle` → `@fixer` `opencode/iceman-free` → `@oracle` `opencode/muse-ember-1.1-free` + MCP `frontend-checklist`), validando aderência em campo;
   - Higiene rotineira no `ai-memory` (fora do escopo desta auditoria): revisão pelo operador de eventuais auto-handoffs residuais de sessões não-design (`AGENTS.md` §3).

## 6.9 Conclusão

Na janela de **05/12 a 12/12/2026**, o fluxo de design do Caminhar atingiu seu **melhor nível de previsibilidade e estabilidade operacional** até aqui: `0` regressões nos `14` problemas dos Ciclos 1 e 2, `95/95` runs verdes na CI (`29/29` E2E nos `4` viewports), sincronia documental exemplar nas `3` entregas de `/minha-conta`, compactação bem-sucedida dos documentos de arquitetura com guarda automatizada e plena observabilidade no `ai-memory` (`0` warnings em `_lint/report.md`).

Os desvios específicos mapeados na auditoria (`DS-08`..`DS-10`, `PR-08`..`PR-10`) foram confrontados com o código, corrigidos integralmente e blindados por novos testes/guards no fechamento abaixo.

### Fechamento do Ciclo 3 (12/12/2026)

Em **12/12/2026** (mesma data após autorização do usuário), o relatório do Ciclo 3 (`26d92fea`) foi confrontado linha a linha contra os arquivos reais do projeto e dos testes, gerando plano de ação revisado e execução integral das `6` ações (`C3-A02` → `C3-A01` → `C3-M01` → `C3-B02` → `C3-M02` → `C3-B01`), sem tocar nos arquivos protegidos do canário (`MASTER.md`, `variables.css`, `Button.module.css`, `BaseCard.module.css` nem linhas 1–209 de `Input.module.css`).

1. **Confronto e 5 refinamentos/discrepâncias encontrados em relação ao diagnóstico inicial:**
   - **Falso positivo em `DS-08` (`pages/login.js:203`):** `.summaryList a` já possuía estilização completa em `pages/styles/Login.module.css:111-125` (`color: var(--color-error-800)`, `text-decoration: underline`, `min-height: 44px` e `:focus-visible` com anel duplo azul — conforme `design-system/pages/login.md` §3.4); mantido intacto.
   - **Defeito omitido em `DS-08` (`pages/login.js`):** o relatório assumiu que todas as 4 páginas já tinham `<main id="main-content">`, mas `pages/login.js` tinha `<main className={styles.card}>` sem `id="main-content"`; corrigido junto ao `<a href="#main-content" className="skip-link">`.
   - **Botões `size="md"` (`40px < 44px`) adicionais em `pages/checkout/[id].js`:** além dos `3` botões `size="sm"`, `"Verificar pagamento agora"` e `"Tentar outro meio de pagamento"` também mediam `40px` (`size="md"`); todos receberam `className={styles.touchButton}` (`min-height: 44px`) sem alterar `Button.module.css`.
   - **Divergência nos dois documentos de arquitetura em `DS-09`:** além de `AdminSales.js` (`getPaymentBadge('pending')`), `docs/ARQUITETURA_SITE_PRIVADO.md` §4.8 e `docs/ARQUITETURA_SITE_PUBLICO.md` §5.1 ainda grafavam `"Pendente"` no resumo de status de pagamento enquanto `/minha-conta`, o filtro `<select>` de `AdminSales.js` e a descrição do cabeçalho já adotavam `"Aguardando pagamento"`; código e ambos os docs foram unificados em `"Aguardando pagamento"`.
   - **Fallbacks hex redundantes e preservação de `Input.module.css` (`DS-10`):** além dos `4` hexes citados (`Stack`, `ImageOptimized`, `ImageLightbox`), `pages/blog/Blog.module.css` tinha `2` fallbacks hex redundantes (`#991b1b`, `#fee2e2`), também removidos para restringir a allowlist de `css-tokens.test.js` apenas às `7` cores de marca externa; e a regra `.errorMessage svg` em `Input.module.css` foi anexada após a linha `209`, preservando todas as âncoras do `bench-ground-truth.test.js`.

2. **Resumo das entregas executadas:**
   - **`C3-A02` (`PR-08`):** `tests/unit/tests-hygiene/css-tokens.test.js` passou a incluir `'coverage-db'` e `'.eslintcache'` em `DIRETORIOS_IGNORADOS`, com teste dedicado em disco e fixture temporária (`fs.mkdtempSync`).
   - **`C3-A01` (`DS-08` / `PR-05`):** `pages/styles/CustomerPages.module.css` ganhou `.inlineLink`, `.actionLink` (`min-height: 44px`, ícone `externalLink`, `:focus-visible`) e `.touchButton` (`min-height: 44px`); `skip-link` + `#main-content` adicionados em `pages/minha-conta.js`, `pages/checkout/[id].js`, `pages/entrar.js` e `pages/login.js`; links e botões elevados em `minha-conta.js` e `checkout/[id].js` com cobertura unitária nas `4` suítes de página.
   - **`C3-M01` (`DS-09`):** `components/Admin/AdminSales.js` exibe `Data do pedido`, `Data do pagamento` (`paid_at`) e `Data do cancelamento` (`cancelled_at`) em `<time>` no modal `"Gerenciar Pedido"`, formata as `3` colunas de data em pt-BR no CSV via `formatOrderDateTime` e unifica `getPaymentBadge('pending')` para `"Aguardando pagamento"`, validado em `AdminSales.test.js` (`18/18`).
   - **`C3-B02` (`DS-10`):** tokenizados `#e5e5e5` (`Stack.module.css`), `#f0f0f0` (`ImageOptimized.module.css`), `#ffffff` (`ImageLightbox.module.css`) e `#991b1b`/`#fee2e2` (`Blog.module.css`); unificados `.alert*`, `.pixBox`, `.qrImage` (`CustomerPages.module.css`) e `.skip-link` (`globals.css`) para `--border-radius-lg`; migrados todos os `11` `style={{` estáticos de `AdminAudit.js` (`4`), `CrudTable.js` (`4` + `.skeleton*` em `crud.module.css`), `Input.js`, `Select.js` e `TextArea.js` (`3` `.errorMessage svg`), reduzindo `BASELINE_STYLE_INLINE` de `18` para `13` arquivos (`35 → 24` usos estritamente dinâmicos) e ampliando `arquivosZeroObrigatorio` para `16`.
   - **`C3-M02` + `C3-B01` (`PR-09`, `PR-10`, `.orderDatesRow`):** `css-tokens.test.js` ampliado de `11` para `15` invariantes (incluindo `skip-link` + `#main-content`, proibição de `<Button size="sm">` no público e proibição de hexes não-marca); `cypress/e2e/design_responsive_a11y.cy.js` ampliado para `6` cenários (incluindo `/checkout/[id]` nos `4` viewports, alvos `≥ 44px`, affordance de link e validação empírica de `.orderDatesRow` em `660×800` e `645×800`, onde passou sem overflow, sem corte do `<time>` e sem sobreposição — mantendo o breakpoint atual); overrides `design-system/pages/{posts,home,customer,login,admin}.md`, `ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md`, `PROJECT_{pages,components,tests,cypress}.md` e `CHANGELOG.md` sincronizados.

3. **Revisão pelo Front-End Checklist (`AGENTS.md` §5) e integridade:** zero violações pendentes (contraste WCAG AA, alvos `≥ 44px` no público, foco visível duplo, `skip-link` + `#main-content`, `<time dateTime>`, `noindex` e zero alterações nas regras de proteção §8 público / §9 privado).

4. **Validação final verificada após todas as alterações:**
   - Jest completo (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`): **`272/272` suítes, `2.566/2.566` testes, `6/6` snapshots, `0` skipped, `0` ruídos de console**, cobertura global **`98,24%` Stmts/Lines | `90,62%` Branch | `97,79%` Funcs** (`AdminSales.js`: `98,67% L / 87,61% B / 100% F`; `minha-conta.js`: `100% L / 98,59% B / 100% F`; `checkout/[id].js`: `98,58% L / 83,77% B / 100% F`);
   - Guardas contratuais pós-edição documental: `css-tokens.test.js` **`15/15`**, `bench-ground-truth.test.js` **`16/16`** (`5/5` papéis calibrados), `agent-docs-contract.test.js` **`3/3`** (`34/34` total);
   - Build e E2E: `npm run build` (`9/9` páginas estáticas, exit `0`) e `npm run test:e2e:isolated` (Chrome for Testing 158 + PostgreSQL 15 Testcontainers) com **`12/12` specs e `52/52` cenários aprovados** (`design_responsive_a11y.cy.js` `6/6`, `checkout.cy.js` `6/6`);
   - Estáticos: `npm run lint`, `npm run lint:chars`, `npm run knip`, `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql` e `npm run security:check-credentials` todos exit `0`.

### Fechamento Estrutural da Reincidência PR-05 (12/12/2026)

Em **12/12/2026** (sessão posterior ao `039d5610`), o registro de reincidência `PR-05` foi confrontado diretamente contra as regras dos agentes, os arquivos envolvidos (`pages/minha-conta.js`, `pages/checkout/[id].js`, `components/Admin/AdminSales.js`) e os testes de higiene/E2E, identificando e fechando **3 camadas residuais**:

1. **Causa raiz normativa fechada (`AGENTS.md` + `.opencode/oh-my-opencode-slim/*_append.md`):**
   - `AGENTS.md` §5 (`L78`) e §7.2 (`L95`) ainda instruíam revisão `"só no que mudou"` e não exigiam checagem cruzada Público ↔ Privado; `.opencode/oh-my-opencode-slim/oracle_append.md` (`L3`) ainda orientava revisão `"focado no diff"`, e `designer_append.md`/`orchestrator_append.md` não explicitavam auditoria do arquivo completo tocado nem paridade entre módulos irmãos do outro ambiente.
   - Todas as instruções normativas foram reescritas (mantendo `AGENTS.md` em `102` linhas próprias, dentro do teto `105`), exigindo revisão do arquivo completo tocado e verificação de paridade no módulo irmão do outro ambiente (`Público ↔ Privado`), travadas por novo teste contratual em `tests/unit/tests-hygiene/agent-docs-contract.test.js` (`3 → 4` testes).
2. **Defeitos e assimetrias remanescentes corrigidos (`AdminSales`, `checkout/[id]`, `minha-conta`):**
   - `components/Admin/styles/AdminSales.module.css` + `AdminSales.js`: criada classe `.modalInput` (`padding: var(--spacing-2) var(--spacing-3)` e foco duplo azul) para `#modal-tracking-code` — eliminando o recuo fantasma de `36px` herdado de `.searchInput`; exibido `delivery_address.complement` no modal (paridade com `pages/minha-conta.js:297`); adicionados `aria-label="Pedidos Internos"` e `scope="col"` nos `10` `<th>` da tabela; ligadas as subabas aos painéis `role="tabpanel"` via `aria-controls`/`aria-labelledby`; e adicionado `role="status"` em `"Carregando pedidos..."`.
   - `pages/checkout/[id].js` + `CustomerPages.module.css` + `pages/minha-conta.js`: links externos de comprovante PIX e boleto em `/checkout/[id]` migrados de `styles.backLink` para `styles.actionLink` (paridade com `/minha-conta` e `customer.md`, com `.actionRow .actionLink { margin-top: 0; }`) e mensagens iniciais de carregamento padronizadas com `.pageSubtitle` + `role="status"`.
3. **Blindagem automatizada ampliada (`18` invariantes em `css-tokens.test.js` + unitários + E2E):**
   - `tests/unit/tests-hygiene/css-tokens.test.js` passou de `15` para **`18` invariantes** e endureceu o detector de `<Button>` público (`>= 44px` via `size="lg"/"xl"` ou classe `.module.css` com `min-height >= 44px`), adicionando: (#16) bloqueio global de `<a>`/`<Link>` nus sem `className` (exceto exceção única documentada `.summaryList a` em `pages/login.js`) e paridade `.actionLink` nos links Mercado Pago; (#17) integridade global de `AppIcon` e classes `.module.css` (com allowlist congelada de `3` referências legadas fora de escopo em `Sidebar.js`/`BaseCard.js`); e (#18) obrigatoriedade global de `aria-label`/`aria-labelledby` em `<table>` e `scope` em `<th>`.
   - Ampliados `AdminSales.test.js` (`18 → 19`), `checkout.test.js` (`17`), `minha-conta.test.js` (`13`) e `cypress/e2e/design_responsive_a11y.cy.js` (cenário `/admin` validando tabela, modal, `<time>`, `Apto 202` e alinhamento `paddingLeft < 24px` de `#modal-tracking-code`; cenário `/checkout/[id]` validando `underline` e cor distinta do link MP).
4. **Validação completa após execução:**
   - Jest completo (`npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`): **`272/272` suítes, `2.571/2.571` testes, `6/6` snapshots, `0` skipped, `0` ruídos de console**, cobertura global **`98,24%` Stmts/Lines | `90,63%` Branch | `97,79%` Funcs** (`AdminSales.js`: `98,68% L / 87,71% B / 100% F`; `minha-conta.js`: `100% L / 98,59% B / 100% F`; `checkout/[id].js`: `98,58% L / 83,77% B / 100% F`);
   - Guardas contratuais e canário: `css-tokens.test.js` (`18/18`), `agent-docs-contract.test.js` (`4/4`), `bench-ground-truth.test.js` (`16/16`, `5/5` papéis calibrados);
   - Build e E2E isolado (`npm run build` `9/9` + `npm run test:e2e:isolated` com PostgreSQL 15 Testcontainers e Chrome for Testing 158): **`12/12` specs / `52/52` cenários verdes** (`design_responsive_a11y.cy.js` `6/6` em `5s`, `checkout.cy.js` `6/6` em `4s`);
   - Estáticos (`lint`, `lint:chars` `870` arquivos, `security:check-sql` `284`, `security:check-credentials` `119`, `lint:workflows` `actionlint 1.7.12`, `knip`): todos exit `0`.
5. **Limpeza posterior da allowlist legada da invariante #17 (12/12/2026, após `cd30681b`):**
   - As `3` referências órfãs congeladas em `EXCECOES_CLASSE_CSS_LEGADA` vinham de maio/2026: `styles.collapsed` e `styles.collapsible` em `components/Layout/Sidebar.js` (seletores removidos de `Sidebar.module.css` em `01c75d80`, quando a margem migrou para `--main-margin`; o recolhimento real já usa `.sidebarCollapsed`) e `styles.mediaImage` em `components/UI/BaseCard.js` (regra perdida na unificação `Card` → `BaseCard` em `a53be3c6`). Sem efeito nas páginas reais — os cards de `Features/` passam `media` como JSX —, mas a `<img>` de mídia em string (exemplo em `pages/design-system.js`) ficava sem largura/recorte.
   - Correção: removidas as duas referências mortas de `Sidebar.js`; restaurada `.mediaImage` (`display: block`, `width: 100%`, `aspect-ratio: 2 / 1`, `object-fit: cover`) **no fim** de `components/UI/BaseCard.module.css`, preservando a âncora `BaseCard.module.css:130` citada por `scripts/bench/ground-truth.js` e `gabarito-designer.md` (sem recalibrar o bench); allowlist removida de `css-tokens.test.js` (invariante #17 agora estrita, sem exceções) e contrato estático de `.mediaImage` adicionado em `tests/unit/components/UI/Card.test.js` (`8 → 9` casos).
   - Validação: Jest completo **`272/272` suítes, `2.572/2.572` testes**, `0` skipped, `0` ruídos, cobertura global **`98,24%` Stmts/Lines | `90,62%` Branch | `97,79%` Funcs**; `css-tokens.test.js` `18/18`, `bench-ground-truth.test.js` `16/16` (`5/5` papéis), `bench-preparar-copia`/`bench-papeis-runner` verdes; `npm run build` `9/9`; `npm run test:e2e:isolated` **`12/12` specs / `52/52` cenários**; `lint`, `lint:chars`, `knip`, `lint:workflows` e `security:check-*` exit `0`.

### Reconciliação de verificação do Ciclo 3 (14/12/2026)

Em **14/12/2026**, sem nova auditoria semanal e sem alteração de código, CSS ou configuração, o resumo de prioridades do Ciclo 3 — **`6` ações no total, `2` Alta (`C3-A02`, `C3-A01`), `2` Média (`C3-M01`, `C3-M02`) e `2` Baixa (`C3-B01`, `C3-B02`)** — foi reconfrontado contra o código, os testes e os documentos de inventário, partindo de `c11b8cb1` com árvore limpa em `main`/`origin/main`.

1. **Verificação estática (arquivo e linha) e dinâmica (suítes focadas) das `6` ações:**

| Ação | Prioridade | Evidência no código/testes (14/12/2026) | Situação |
|---|---|---|---|
| `C3-A02` | Alta | `tests/unit/tests-hygiene/css-tokens.test.js:24-31` (`coverage-db` e `.eslintcache` em `DIRETORIOS_IGNORADOS`) + caso dedicado em `:672-690` com fixture em `fs.mkdtempSync` | Confirmada |
| `C3-A01` | Alta | `pages/styles/CustomerPages.module.css` com `.inlineLink`/`.actionLink`/`.touchButton` (`min-height: 44px`); `skip-link` + `#main-content` presentes em `pages/minha-conta.js`, `pages/checkout/[id].js`, `pages/entrar.js` e `pages/login.js` | Confirmada |
| `C3-M01` | Média | `components/Admin/AdminSales.js` exibe `Data do pedido`/`Data do pagamento`/`Data do cancelamento` (`:782-800`), formata as `3` colunas no CSV (`:504-514`) e unifica `pending`/`awaiting_payment` como `"Aguardando pagamento"` (`:210-246`); `AdminSales.test.js` `19/19` | Confirmada |
| `C3-M02` | Média | `css-tokens.test.js` com `18` invariantes, incluindo `skip-link`, proibição de `<Button size="sm">` público e hexes não-marca; `cypress/e2e/design_responsive_a11y.cy.js` com `6` cenários, um deles `/checkout/[id]` nos `4` viewports | Confirmada |
| `C3-B01` | Baixa | `design-system/pages/posts.md` (§3.2 sem `style={{` legado) e `home.md` (§1.6/§8 reconciliados) com data `12/12/2026`; `.orderDatesRow` mantido em `repeat(3, minmax(0, 1fr))` e validado empiricamente no spec em `660×800` e `645×800` (`:610-611`) | Confirmada |
| `C3-B02` | Baixa | Hexes legados ausentes de `Stack.module.css`, `ImageOptimized.module.css`, `ImageLightbox.module.css` e `Blog.module.css`; `.alert*`/`.pixBox`/`.qrImage` e `.skip-link` em `--border-radius-lg`; `BASELINE_STYLE_INLINE` em **`13`** arquivos /**`24`** usos e `arquivosZeroObrigatorio` com **`16`** entradas | Confirmada |

2. **Evidências dinâmicas desta reconciliação:** `css-tokens.test.js` **`18/18`**, `agent-docs-contract.test.js` **`4/4`**, `AdminSales.test.js` **`19/19`**, `minha-conta.test.js` `13`, `checkout.test.js` `17`, `entrar.test.js` `14` e `login.test.js` `6` — **`50/50` nas `4` suítes de página**. Contagens físicas conferidas: `45` arquivos `.css` no escopo do guard, `12` specs Cypress e `52` cenários estáticos, `319` arquivos `.js` / `286` `*.test.js` em `tests/`.

3. **Divergência documental encontrada e corrigida:** `docs/PROJECT_tests.md` §5.16 (linha do `css-tokens.test.js`) ainda anunciava **`15` invariantes** e enumerava apenas os `15` primeiros — os invariantes #16 (bloqueio de `<a>`/`<Link>` nus + paridade `.actionLink`), #17 (integridade de `AppIcon` e classes `.module.css`) e #18 (`aria-label`/`aria-labelledby` em `<table>` e `scope` em `<th>`) não constavam do inventário corrente, embora estivessem descritos nas notas datadas de `12/12/2026`. A linha foi atualizada para **`18` invariantes** com a enumeração completa; nenhum outro documento de estado corrente manteve contagem desatualizada (as menções a `11`/`15` que restam são registros históricos datados e foram preservadas).

4. **Observação residual para o Ciclo 4 (não corrigida nesta sessão, por estar fora do escopo das `6` ações):** a invariante de hexes varre apenas arquivos `.css`, então fallbacks hex embutidos em CSS-in-JS continuam fora do alcance do guard — `components/Performance/styles/criticalCSSRaw.js:61` (`#f0f0f0`/`#e0e0e0`), `pages/_app.js:53-58` (`#fee2e2`/`#991b1b`) e `pages/api/placeholder-image.js:130` (`#e5e5e5`). Os três são fallbacks de `var(--token, valor)` ou de SVG gerado, portanto não são hexes avulsos de estilo; ampliar a invariante para `.js` exige allowlist explícita e decisão do dono.

5. **Resultado:** as `6` ações do Ciclo 3 permanecem integralmente implementadas e verdes; a reconciliação produziu apenas correção documental, sem tocar em arquivos protegidos do canário (`MASTER.md`, `variables.css`, `Button.module.css`, `BaseCard.module.css` e linhas `1–209` de `Input.module.css`) nem reabrir nenhum item do `Registro consolidado`.

---

# Ciclo 4 — 23/12/2026

## 6.1 Identificação da auditoria

- **Data e horário da execução:** 23/12/2026, 11:55 (America/Sao_Paulo, BRT — `2026-12-23T11:55:28-03:00`).
- **Período auditado:** **16/12/2026 11:55 → 23/12/2026 11:55 (BRT)** (últimos 7 dias móveis exclusivos / 168 h).
  - **Commits na janela (`main...origin/main`, árvore limpa):** **19 commits** (`7bae139a` em 16/12 12:45 até `33a3c074` em 23/12 11:46; os 4 commits da manhã de 16/12 até 08:16 ficam fora da janela), sendo:
    - **3 commits diretos de UI, CSS, acessibilidade ou Design System:** `eaef63c2` (19/12 18:51 — Google Sign-In H1/H4/H6 + `CustomerPages.module.css` + `customer.md`, ADR-0063), `d53101e8` (20/12 22:34 — Mercado Pago Ciclos 4–6, `AdminSales.js`, `pages/checkout/[id].js`, `pages/minha-conta.js`, ADR-0064/0065/0066) e `aa5fa96c` (22/12 06:58 — fechamento dos `7` achados não bloqueantes `B1`–`B7` do Front-End-Checklist em `48` arquivos, novos `utils/keyboardNavigation.js` e `utils/customerSessionRefresh.js`, `CustomerPages.module.css`, `misc.module.css`, `design-system/pages/{admin,customer}.md` e `design_responsive_a11y.cy.js`);
    - **1 commit de bump de dependências/skills:** `1261724c` (19/12 20:50 — `next 16.5.1 → 16.5.3`, `cypress 16.5.1 → 16.6.0`, `eslint-plugin-cypress`, `knip`, `@testcontainers/postgresql`);
    - **4 commits de governança e catálogo com impacto no fluxo:** `4b1f53ff` (22/12 — Ciclo 7 Plano de Melhoria Agente), `1891e6b3` (22/12 — `AGENTS.md`, `ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md`, `agent-docs-contract.test.js`), `4d19f747` (23/12 — `OP-36`..`OP-41`, `agent-docs-contract.test.js` `6/6`) e `33a3c074` (23/12 11:46 — conferência viva `models:check` `--standalone`/`--service` no host OpenCode);
    - **11 commits de tracking upstream `ai-memory`/logs/higiene:** `7bae139a`, `2d4f4a09`, `88e47833`, `353e95b2`, `b2c5c60b`, `d3ff8c2e`, `63764a63`, `1c34ac5d`, `1509b1cc`, `30507e65`, `1817f2f9`.
  - **Sessões `ai-memory` e CI na janela:**
    - `ai-memory` MCP ativo ao vivo (`pessoal/caminhar`, `activity_7d`: `21` sessões, `5.298` observações, `27` páginas atualizadas; `recent_sessions` na janela exata: `22` sessões anteriores + atual = `23`, sendo **`14` `open-code`** [incluindo `1f76c5fc` + `9` subagentes sequenciais em 20/12, `40ab9452`, `00e50fc9`, `1f95a05f`, `b1fc89d8`] e **`8` `antigravity-cli`** anteriores); `_lint/report.md` em **`0` warnings** (`59` achados `info`);
    - `logs/github-actions-snapshot.json` (capturado em `2026-12-23T03:30:58Z`, até `4d19f747`): **`52/52` runs `success` (`0` falhas)** na janela exata (`15` `E2E Isolated (Cypress)`, `15` `Test Coverage Gate (banco real)`, `15` `Lint & Test Coverage Gate`, `7` `Load Tests (k6)`). O commit `33a3c074` (23/12 11:46, `2` arquivos `.md`) ocorreu após a captura do snapshot.
- **Executor:** Antigravity (rotina semanal exclusivamente de análise, diagnóstico e planejamento — nenhuma implementação ou alteração em arquivos protegidos/código autorizada).
- **Escopo da análise:** fluxo completo de design do Site Público e do Painel Administrativo (`/admin`) — hierarquia normativa (`AGENTS.md`), aderência dos dois documentos de arquitetura, `design-system/MASTER.md` e overrides em `design-system/pages/`, tokens em `pages/styles/variables.css`, `45` arquivos `.css` reais, `76` arquivos `.js`/`.jsx` em `pages/` + `components/`, utilitários `utils/keyboardNavigation.js` e `utils/customerSessionRefresh.js`, guards `css-tokens.test.js` / `agent-docs-contract.test.js` / `bench-ground-truth.test.js`, spec `cypress/e2e/design_responsive_a11y.cy.js` e operação `@designer`/`@oracle` no OpenCode e no Antigravity.
- **Fontes consultadas (somente leitura):**
  - Hierarquia normativa e arquitetura: `AGENTS.md` (completo), `docs/ARQUITETURA_SITE_PUBLICO.md` (completo), `docs/ARQUITETURA_SITE_PRIVADO.md` (completo), `docs/melhoria_design.md` (Ciclos 1–3), `CHANGELOG.md`, `docs/melhoria_agente.md` (Ciclo 7).
  - Design System e agentes: `design-system/MASTER.md`, `design-system/pages/{admin,customer,home,posts}.md`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/{designer,oracle}_append.md`.
  - Código, testes e logs: `tests/unit/tests-hygiene/css-tokens.test.js`, `cypress/e2e/design_responsive_a11y.cy.js`, `components/Features/ContentTabs/index.js`, `components/Features/Products/ProductList.js`, `components/Features/Testimonials/index.js`, `components/Admin/{AdminPosts,AdminUsers,AdminRolesTab}.js`, `components/Admin/fields/{TextField,TextAreaField,UrlField,ImageUploadField,ToggleField}.js`, `components/Admin/Tools/{RateLimitViewer,IntegrityCheck}.js`, `components/Admin/Managers/BackupManager.js`, `pages/{admin,entrar,minha-conta}.js`, `pages/styles/CustomerPages.module.css`, `logs/{github-actions-snapshot.json,eslint.log,tests-output.log,coverage-output.log}`.
  - Git e memória (`ai-memory` MCP ativo ao vivo): `git status -sb`, `git log --since`, `git show` (`eaef63c2`, `1261724c`, `d53101e8`, `aa5fa96c`), `memory_briefing`, `memory_recent`, `memory_query`, `memory_handoff_list`, `memory_read_page` (`notes/fechamento-backlog-ui-pr05-2026-12-22.md`, `sessions/b32d0f6b-*.md`, `sessions/1f76c5fc-*.md`, `notes/auditoria-google-ciclo-7-h1-h4-h6-ml-access-token-2026-12-17.md`, `notes/auditoria-agentes-ciclo-7-2026-12-22.md`, `sessions/b1fc89d8-*.md`).
  - Verificações somente leitura executadas ao vivo em `23/12/2026`:
    - `npx jest tests/unit/tests-hygiene/css-tokens.test.js tests/unit/tests-hygiene/agent-docs-contract.test.js tests/unit/scripts/bench-ground-truth.test.js --no-coverage` → **`3/3` suítes, `40/40` testes aprovados** (`18/18` `css-tokens`, `6/6` `agent-docs-contract`, `16/16` `bench-ground-truth` com `5/5` papéis calibrados);
    - `npm run lint` (`0` erros), `npm run lint:chars` (`880` arquivos, `0` erros), `npm run knip` (`0 issues`), `npm run lint:workflows` (`actionlint 1.7.12`, `0` erros);
    - `npm run models:check` → `EXIT=2` (`NÃO VERIFICADO — spawnSync opencode ENOENT`, esperado fora do host OpenCode; conferido ao vivo no host OpenCode em `23/12 ~11:40 BRT` no commit `33a3c074` via `--standalone` e `--service`, `11` ids, `6` agentes + reserva `ok`);
    - Cálculos WCAG 2.x nos novos estilos da janela: `.accountMethodHint` (`#525252` sobre `#fafafa` = **`7,49:1`**), `.badgeInfo` (`#1e40af` sobre `#eff6ff` = **`8,01:1`**), `.alertError` (`7,60:1`), `.alertSuccess` (`7,29:1`), `.alertWarning` (`6,84:1`) — todos `≥ 4,5:1`;
    - Varredura estática global em memória nos `76` arquivos `.js`/`.jsx` de `pages/` + `components/` e `45` arquivos `.css` reais (tablists/radiogroups, `<img>`/`ImageOptimized`, headings `h1`–`h6`, campos admin/UI e cobertura E2E).
- **Limitações registradas:**
  1. **Sem renderização em navegador vivo nesta rodada de análise:** nenhum navegador foi aberto manualmente; a validação responsiva nos `4` viewports é sustentada pelos `15/15` runs `E2E Isolated (Cypress)` `success` na CI.
  2. **`npm run models:check` retorna `NÃO VERIFICADO` fora do host OpenCode:** comportamento esperado neste host (`AGENTS.md` §0.3 item 6), compensado pela conferência ao vivo no host OpenCode em `33a3c074` (23/12).
  3. **`.env*` não lido** (`AGENTS.md` §6).
  4. **Snapshot CI anterior ao último commit documental:** `33a3c074` (23/12 11:46, somente `2` arquivos `.md` de agentes/ADR-0008) é posterior ao snapshot de `logs/github-actions-snapshot.json` (`03:30Z`).

## 6.2 Resumo do diagnóstico

O período de **16/12 a 23/12/2026** foi altamente produtivo para acessibilidade e paridade Público ↔ Privado: **`0` regressões** nos `10` itens de implementação anteriores (`DS-01`..`DS-10`), **`52/52` runs verdes na CI**, **primeiro ciclo real em campo** do trio OpenCode (`@designer` → `@fixer` → `@oracle` na sessão `1f76c5fc`, 20/12, originando `A1`–`A4` corrigidos na hora e o backlog `B1`–`B7`) e fechamento substancial de `B1`–`B7` no Antigravity (`aa5fa96c`, 22/12, criando `utils/keyboardNavigation.js` e `utils/customerSessionRefresh.js` com `100%` de cobertura).

Contudo, a auditoria identificou **`5` novos problemas** (**`3` de implementação/design:** `DS-11` Alta, `DS-12` Média, `DS-13` Média; **`2` de processo:** `PR-11` Alta, `PR-12` Média) e **`1` reincidência parcial vinculada a `PR-05`**, concentrados em quatro eixos:
1. **Contradição documento × código em `AdminPosts.js` e `tablist` sem `aria-label` em `ContentTabs` (`DS-11` + `PR-11`):** `ARQUITETURA_SITE_PRIVADO.md` §2.3 e `admin.md` §1.4 passaram em `aa5fa96c` a declarar WAI-ARIA `tablist`/`keyboardNavigation`/`tabpanel` para as `4` seções com subabas (incluindo `Posts/Artigos`), mas `components/Admin/AdminPosts.js:328-349` e `design-system/pages/posts.md` §3.2 operam em `role="group"`/`aria-pressed`; na frente pública, `components/Features/ContentTabs/index.js:53` renderiza `role="tablist"` sem `aria-label`/`aria-labelledby`.
2. **Desincronia documental após alteração de `ContentTabs/index.js` (`PR-11`):** `aa5fa96c` (22/12) adicionou navegação por teclado com `resolveRovingIndex` em `ContentTabs/index.js`, mas `design-system/pages/home.md` permaneceu datado em `2026-12-12` e `docs/ARQUITETURA_SITE_PUBLICO.md` foi atualizado em `2026-12-22` apenas em §5.1 (sem atualizar §1.1 item 3 / §2 item 3).
3. **Inversão/saltos de headings e lacunas residuais em campos/estados irmãos (`DS-12`, `DS-13`, reincidência `PR-05`):** embora `B1`–`B7` tenham sido bem aplicados nos alvos do backlog, permaneceram intactos nos mesmos arquivos/pastas tocados: `h1 → h3 → h2` em `pages/admin.js:802-804`, `h1 → h3` em `AdminUsers.js:97`, `RateLimitViewer.js`, `IntegrityCheck.js` e `BackupManager.js` (vs `h2` em `CacheManager.js`), `UrlField.js` sem `aria-invalid`/`aria-describedby`/`role="alert"` + `<label>` órfão/`title` em inglês, `ImageUploadField.js:169` com `alt="Preview..."`, `pages/minha-conta.js:197` sem `role="status"`, `pages/entrar.js` sem `name`/`aria-describedby` nos `4` inputs e `AdminRolesTab`/`AdminPosts` sem `role="alert"`.
4. **Lacunas de cobertura E2E, guards estáticos e ambiente local (`PR-12`):** `design_responsive_a11y.cy.js` não cobre teclado em `ContentTabs`, `.modeTabs` em `/entrar` nem renderização responsiva do bloco Google H6 `.accountMethodRow` em `/minha-conta`; `css-tokens.test.js` (`18` invariantes) não verifica `aria-label`/`aria-labelledby` em `tablist`/`radiogroup` nem `alt`/`title` `"Preview"` em inglês; e o daemon Docker local esteve parado nas entregas de 19/12 e 22/12, postergando a validação E2E/DB real exclusivamente à CI pós-push.

### Diferenciação temporal (regra de temporalidade)
- **Aconteceu na janela (`16/12 11:55 → 23/12 11:55`):** entrega de H6 `.accountMethodRow`/`.accountMethodHint` em `/minha-conta` e `fetchGoogleNonce` em `/entrar` (`eaef63c2`, ADR-0063, 19/12); bump `next 16.5.3`/`cypress 16.6.0` (`1261724c`, 19/12); 1º ciclo real `@designer` → `@fixer` → `@oracle` no OpenCode e alinhamento MP (`1f76c5fc`/`d53101e8`, ADR-0064/0065/0066, 20/12); fechamento de `B1`–`B7` em `48` arquivos (`aa5fa96c`, 22/12 — que também introduziu a divergência documental em `ARQUITETURA_SITE_PRIVADO.md` §2.3/`admin.md` §1.4 e omitiu `home.md`/`ARQUITETURA_SITE_PUBLICO.md` para `ContentTabs`); e endurecimento normativo + conferência viva `models:check` (`4b1f53ff`, `1891e6b3`, `4d19f747`, `33a3c074`, 22–23/12).
- **Pré-existente (anterior a `16/12`), exposto ou mantido durante o período:** `pages/admin.js:802-804` (`h3 → h2` e `L762` `"Pré-visualização"`), `AdminUsers.js:97` (`h3` sem `role="status"`), `RateLimitViewer.js`/`IntegrityCheck.js`/`BackupManager.js` (`h3`/`h4`), `components/Admin/fields/UrlField.js` (erro/hint/label/title em inglês), `ImageUploadField.js:169` (`alt="Preview..."`), `pages/minha-conta.js:197` (sem `role="status"`), `pages/entrar.js:390-449` (sem `name`/`aria-describedby`), `AdminPosts.js:100` e `AdminRolesTab.js:33-47` (`role="group"`/`role="alert"`), `ContentTabs/index.js:53,94` (`role="tablist"` sem `aria-label` e fallback sem `role="status"`) e `Testimonials/index.js:120` (`h2 → h4`).

### Validação crítica do fluxo (10 critérios do §5)

| # | Critério avaliado | Resultado | Origem / Classificação | Evidência verificada |
|---|---|---|---|---|
| 1 | Instruções do `AGENTS.md` seguidas corretamente | **Parcial (falha pontual de sincronia e varredura)** | **Processo validado** (regras/testes) + **Confirmado** (`PR-11`, `PR-05`) | `customer.md`, `admin.md`, `CHANGELOG.md` e `agent-docs-contract.test.js` (`6/6`) atualizados; porém `aa5fa96c` omitiu `home.md` e `ARQUITETURA_SITE_PUBLICO.md` §1.1/§2 ao alterar `ContentTabs`, e generalizou §2.3/`admin.md` §1.4 sobre `AdminPosts.js`. |
| 2 | Agentes executando tarefas de design adequadamente | **Sim (estreia real do OpenCode + Antigravity)** | **Processo validado** | Trio `open-code` (`@designer` `big-pickle` → `@fixer` `iceman-free` → `@oracle` `muse-ember-1.1-free`) rodou em campo em `1f76c5fc` (20/12), gerando `A1`–`A4` + `B1`–`B7`; `antigravity-cli` executou `eaef63c2` (19/12) e `aa5fa96c` (22/12). Ressalva: `@designer` no OpenCode ainda não editou CSS/`design-system/pages/*.md` em campo. |
| 3 | Análises acontecendo antes das implementações | **Sim nos itens do backlog; incompleta nos adjacentes** | **Processo validado** (`B1`–`B7`/`H6`) / **Confirmado** (`PR-05`) | Sessões `1f76c5fc` e `b32d0f6b` confrontaram o código antes de editar; faltou estender a análise às linhas/campos vizinhos (`UrlField.js`, `admin.js:802-804`, `ImageUploadField.js:169`, `minha-conta.js:197`). |
| 4 | Arquivos corretos identificados e utilizados | **Sim (zero duplicação)** | **Processo validado** | Criados utilitários compartilhados `utils/keyboardNavigation.js` e `utils/customerSessionRefresh.js` (`100%` cobertura), reaproveitando `CustomerPages.module.css` e `misc.module.css` sem CSS paralelo. |
| 5 | Divergências entre arquitetura documentada e código real | **Sim (`2` divergências confirmadas)** | **Confirmado** (`DS-11`, `PR-11`) | (a) `ARQUITETURA_SITE_PRIVADO.md` §2.3 e `admin.md` §1.4 afirmam que `Posts/Artigos` usa `roving tabindex`/`keyboardNavigation`/`tabpanel`, mas `AdminPosts.js:328-349` e `posts.md` §3.2 usam `role="group"`/`aria-pressed`; (b) `home.md` e `ARQUITETURA_SITE_PUBLICO.md` §1.1/§2 não refletem o `roving tabindex` adicionado a `ContentTabs/index.js`. |
| 6 | Procedimentos redundantes ou desnecessários | **Baixo em design; médio em tracking** | **Processo validado** (mitigado) | Na janela houve `11/19` commits de tracking/logs/docs (mitigado por `AGENTS.md` §7.6 / `1891e6b3` em 22/12); no fluxo de UI não houve retrabalho de código CSS. |
| 7 | Problemas identificados recebendo soluções definitivas | **Sim para Ciclos 1–3; novos abertos aguardam plano** | **Processo validado** | `0` regressões em `DS-01`..`DS-10` (`css-tokens.test.js` `18/18`); os `7` itens `B1`–`B7` foram resolvidos em `aa5fa96c`; novos achados `DS-11`..`PR-12` ficam documentados neste plano. |
| 8 | Validações realizadas são suficientes | **Fortes na CI, com brechas pontuais de escopo** | **Confirmado** (`PR-12`) | `52/52` runs CI verdes (`15/15` E2E), porém `design_responsive_a11y.cy.js` não cobre `ContentTabs`, `/entrar` `.modeTabs` nem `.accountMethodRow` (H6); `css-tokens.test.js` não vigia `aria-label` em `tablist`/`radiogroup` nem `Preview` em inglês; Docker local parado adiou E2E à CI. |
| 9 | Melhorias propostas preservam funcionamento atual | **Sim** | **Processo validado** | As `6` ações (`C4-A01`..`C4-B01`) preservam `100%` das regras §8 (público) / §9 (privado), os `5` arquivos vigiados por `bench-ground-truth.test.js` e todos os contratos de API/banco. |
| 10 | Oportunidades para tornar o fluxo mais eficiente e previsível | **Sim** | **Confirmado** | Resolver divergência `AdminPosts` + sincronizar `home.md`/`ARQUITETURA_SITE_PUBLICO.md` (`C4-A01`), corrigir headings/campos irmãos (`C4-M01`/`C4-M02`), blindar `css-tokens.test.js` (`C4-A02`) e cobrir blocos novos no E2E (`C4-M03`). |

## 6.3 Fluxo de trabalho identificado

### 4.1 Rotinas e atores
- **Fluxo prescrito (`AGENTS.md` §0–§7):** identificação da área (`Site Público`, `Site Privado` ou ambas) → leitura integral de `ARQUITETURA_SITE_*.md` → leitura/atualização de `design-system/MASTER.md` e `design-system/pages/<pagina>.md` → execução (`orchestrator` → `explorer` → `designer` `opencode/big-pickle` → `fixer` `opencode/iceman-free` → `oracle` `opencode/muse-ember-1.1-free` + MCP `frontend-checklist`, ou acúmulo sequencial no `antigravity-cli` com guardrails locais) → validação (`css-tokens.test.js`, `agent-docs-contract.test.js`, `bench-ground-truth.test.js`, `design_responsive_a11y.cy.js`, `lint`, `lint:chars`, `knip`, `lint:workflows`).
- **Rotinas reais observadas na janela (`16/12–23/12`):**
  - **Estreia em campo do trio OpenCode (`1f76c5fc`, 20/12):** `@designer` revisou os toasts de `AdminSales.js` (aprovando sem edição de CSS/spec) e `@oracle` aplicou o checklist de arquivo completo + módulo irmão (`PR-05`), corrigindo `A1`–`A4` na hora e registrando `B1`–`B7` em `docs/melhoria_mercadopago.md` §4.11 #8.
  - **Execuções diretas de UI/CSS no Antigravity:** `eaef63c2` (19/12, H6 `.accountMethodRow`) e `aa5fa96c` (22/12, fechamento de `B1`–`B7` em `48` arquivos) rodaram no `antigravity-cli`, gerando utilitários reutilizáveis com `100%` de cobertura unitária.
  - **Ponto de atenção:** `@designer` no OpenCode ainda não realizou uma edição real completa de CSS e `design-system/pages/*.md` em campo — acompanhar no próximo ciclo.

### 4.2 Etapas e 4.3 Processos observados na janela (`16/12–23/12`)
1. **Descoberta cruzada entre agentes:** `@oracle` (OpenCode, 20/12) gerou backlog estruturado (`B1`–`B7`) em `docs/melhoria_mercadopago.md` §4.11 #8; `antigravity-cli` (22/12) consumiu o backlog, confrontou no código, implementou e publicou em `aa5fa96c`.
2. **Encadeamento de árvore suja (mitigado na janela):** em 20/12, a sessão `1f76c5fc` encerrou sem commit (33 arquivos modificados) e a sessão seguinte empilhou `ADR-0066` no mesmo mega-commit `d53101e8` (`58` arquivos). Em 22/12 (`1891e6b3`), `AGENTS.md` §0.3.5 passou a vedar empilhar novo ADR sobre árvore suja de outro agente sem fechar commit e sincronia documental.
3. **Validação e CI:** todas as entregas de código passaram `100%` na CI (`52/52` runs `success` na janela exata, incluindo `15/15` `E2E Isolated (Cypress)` com `Chrome for Testing`), porém localmente o Docker esteve parado em `19/12` e `22/12`, adiando o E2E para depois do push.
4. **Higiene de catálogo e memória:** `npm run models:check` foi confirmado ao vivo no host OpenCode em `23/12` (`33a3c074`, `--standalone` e `--service`, `11` ids, `6` agentes + reserva `ok`), e `_lint/report.md` permaneceu em `0` warnings.

### 4.6 Procedimentos que devem ser evitados (baseados nas ocorrências da janela)
- **Generalizar redação em `ARQUITETURA_*` ou `design-system/pages/*.md` para uma lista inteira de seções sem confirmar cada item no código:** levou `ARQUITETURA_SITE_PRIVADO.md` §2.3 e `admin.md` §1.4 a contradizerem `AdminPosts.js` e `posts.md` §3.2 (`DS-11` / `PR-11`).
- **Alterar componente público central (`ContentTabs/index.js`) sem atualizar seu override (`home.md`) e `ARQUITETURA_SITE_PUBLICO.md` (§1.1/§2):** quebra a rastreabilidade de contrato (`PR-11`).
- **Executar backlog de acessibilidade focado apenas nos bullets listados, ignorando linhas/campos irmãos no mesmo arquivo ou pasta:** repetiu `PR-05` em `pages/admin.js:802-804`, `ImageUploadField.js:169`, `UrlField.js`, `minha-conta.js:197`, `entrar.js`, `AdminUsers.js:97` e `RateLimitViewer.js:461` (`DS-12` / `DS-13`).
- **Entregar novos padrões WAI-ARIA ou blocos visuais sem asserção em `design_responsive_a11y.cy.js` nem invariante em `css-tokens.test.js`:** permite regressões silenciosas em `ContentTabs`, `/entrar` `.modeTabs` e `.accountMethodRow` (`PR-12`).
- **Empilhar novo ADR ou grande refatoração sobre árvore suja de outro agente:** dificulta auditoria e reversão isolada (observado em `d53101e8`, vedado em `AGENTS.md` §0.3.5 desde `1891e6b3`).

### 4.7 Correções e entregas realizadas nos últimos 7 dias (evidência de execução e validação)

| Data / Commit / Agente | Escopo / Problema resolvido | Aderência aos padrões | Retrabalho / Pendência |
|---|---|---|---|
| 19/12 `eaef63c2` (`antigravity-cli` `76190b98`) | Google Sign-In H1/H4/H6 (ADR-0063): `fetchGoogleNonce()` em `/entrar` e selo `.badgeInfo` `"Conta vinculada ao Google"` + `.accountMethodHint` em `/minha-conta` (`CustomerPages.module.css`, `customer.md`) | Alta — tokens canônicos (`7,49:1` e `8,01:1`), `customer.md` e `ARQUITETURA_SITE_PUBLICO.md` atualizados; CI `#271`/`#280`/`#286` verdes | Bloco `.accountMethodRow` ainda não coberto em `design_responsive_a11y.cy.js` (`PR-12`); `minha-conta.js:197` e inputs de `entrar.js` ficaram pendentes (`DS-13`) |
| 19/12 `1261724c` (autor git `caminhar`) | Bump de dependências (`next 16.5.3`, `cypress 16.6.0`, `eslint-plugin-cypress`, `knip`, `@testcontainers/postgresql`) e skills | Alta — `bench-ground-truth.test.js` (`16/16`) e CI `#272`/`#281`/`#287` verdes | Nenhum retrabalho |
| 20/12 `d53101e8` (`open-code` `1f76c5fc` + sessão seguinte) | Mercado Pago Ciclos 4–6 (ADR-0064/0065/0066): toasts em `AdminSales.js`, `security.js`/boleto/`401` em `checkout/[id].js` e paridade em `minha-conta.js`; 1º ciclo real `@designer` → `@fixer` → `@oracle` no OpenCode | Boa no código — `A1`–`A4` corrigidos e `B1`–`B7` documentados; CI `#275`/`#284`/`#290` verdes | Mega-commit `58` arquivos empilhou árvore suja; gerou `OC-42`/`OC-43` (fechados em `1891e6b3`) e backlog `B1`–`B7` (fechado em `aa5fa96c`) |
| 22/12 `aa5fa96c` (`antigravity-cli` `b32d0f6b`) | Fechamento dos `7` achados não bloqueantes `B1`–`B7` do Front-End-Checklist em `48` arquivos (`utils/keyboardNavigation.js`, `utils/customerSessionRefresh.js`, `CustomerPages.module.css`, `misc.module.css`, `admin.md`, `customer.md`, `design_responsive_a11y.cy.js`) | Alta nos alvos `B1`–`B7` — `276/276` suítes (`2.660` testes), `98,34%` Stmts/Lines, CI `#278`/`#287`/`#293` verdes | Introduziu `PR-11` (redação superabrangente sobre `AdminPosts.js` e omissão de `home.md`/`ARQUITETURA_SITE_PUBLICO.md`); deixou adjacentes `DS-11`..`DS-13` (`PR-05` parcial) e lacuna E2E `PR-12` |
| 22–23/12 `4b1f53ff`, `1891e6b3`, `4d19f747` (`antigravity-cli`) | Ciclo 7 dos agentes (`OC-42`–`OC-50` / `OP-36`–`OP-41`): `AGENTS.md` §0.2.5/§0.3.5/§3/§6/§7.1/§7.6/§7.9, `ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md` e `agent-docs-contract.test.js` (`6/6`) | Alta — `276/276` suítes (`2.662` testes), `0` ruídos, CI `#291`/`#282`/`#297` verdes | Não detectou a contradição de `AdminPosts.js` em §2.3 (`PR-11`) por não ser foco de MP/agentes |
| 23/12 `33a3c074` (`open-code` `b1fc89d8`) | Conferência complementar viva de `models:check` no host OpenCode (`--standalone` e `--service`, `11` ids, `6` agentes + reserva `ok`) | Alta — `agent-docs-contract` + `check-model-catalog` `28/28` | Commit posterior ao snapshot `logs/github-actions-snapshot.json` (`03:30Z`) |

## 6.4 Problemas encontrados

### Reavaliação dos itens dos Ciclos 1, 2 e 3 (`DS-01`..`DS-10`, `PR-01`..`PR-10`)
- **`DS-01` a `DS-10` (Implementação/Design):** todos os **`10` problemas** permanecem **corrigidos e sem regressão** em `23/12/2026` (`css-tokens.test.js` `18/18` verde, `0` tokens inexistentes nos `45` `.css` reais, `0` hexes não-marca, `0` links nus, `0` `<Button size="sm">` públicos, `0` tabelas sem `aria-label`/`scope`).
- **`PR-01` a `PR-04`, `PR-06` a `PR-10` (Processo):** permanecem **corrigidos/encerrados** (`PR-07` reconfirmado ao vivo em `23/12` via MCP `ai-memory` com `_lint/report.md` em **`0` warnings** e `models:check` validado no host OpenCode em `33a3c074`). A **Opção 2B** (`axe-core` + `cypress-axe`) segue preservada como evolução opcional sob decisão do dono.
- **`PR-05` (Revisão restrita ao escopo imediato sem auditar arquivo completo/irmãos — REINCIDÊNCIA PARCIAL EM 22/12):** embora os `18` invariantes de `css-tokens.test.js` e os `6` testes de `agent-docs-contract.test.js` sigam verdes e `aa5fa96c` tenha corretamente alcançado abas irmãs (`ContentTabs`, `entrar`, `AdminUsers`, `RateLimitViewer`), a revisão voltou a se restringir aos itens literais de `B1`–`B7`, deixando expostos defeitos adjacentes nos mesmos arquivos/pastas tocados: `pages/admin.js:802-804` (`h3 → h2` e `L762` `"Pré-visualização"`), `ImageUploadField.js:169` (`alt="Preview..."`), `UrlField.js` (irmão na mesma pasta `components/Admin/fields/`), `pages/minha-conta.js:197` (loading sem `role="status"`), `pages/entrar.js` (`name`/`aria-describedby` nos `4` inputs), `AdminUsers.js:97` e `RateLimitViewer.js:461` (`h3`). Vinculada a `DS-12`, `DS-13` e `PR-11`.

---

### Novos problemas identificados no Ciclo 4

#### DS-11 — Divergência estrutural nas subabas de Posts/Artigos (`AdminPosts.js` × docs) e `role="tablist"` sem `aria-label` em `ContentTabs/index.js`
- **Classificação:** **Confirmado** *(divergência documento × código sujeita à decisão do dono conforme `AGENTS.md` §0.2 item 4)*.
- **Descrição:**
  1. `docs/ARQUITETURA_SITE_PRIVADO.md` §2.3 e `design-system/pages/admin.md` §1.4 (atualizados em `aa5fa96c`, 22/12) passaram a declarar que todas as `4` seções com subabas — listando explicitamente **Posts/Artigos** (`toggle "Posts | Categorias"`) — seguem contrato WAI-ARIA Tabs completo (`roving tabindex`, `ArrowLeft`/`ArrowRight`/`Home`/`End` via `utils/keyboardNavigation.js` e `role="tabpanel"`). No código real, porém, `components/Admin/AdminPosts.js:328-349` implementa `role="group"` + `aria-pressed` (alinhado a `design-system/pages/posts.md` §3.2), sem `roving tabindex`, sem `keyboardNavigation.js` e sem `role="tabpanel"`.
  2. Em `components/Features/ContentTabs/index.js:53`, o container `<div className={styles.tabsContainer} role="tablist">` não possui `aria-label` nem `aria-labelledby`, sendo o **único** `tablist`/`radiogroup` do repositório sem nome acessível (os outros `6` possuem: `pages/admin.js:842`, `pages/checkout/[id].js:1228`, `pages/entrar.js:351`, `AdminSales.js:585`, `AdminUsers.js:62` e `RateLimitViewer.js:474`).
- **Evidências encontradas:** `components/Admin/AdminPosts.js:328-349`, `design-system/pages/posts.md` §3.2, `docs/ARQUITETURA_SITE_PRIVADO.md` §2.3, `design-system/pages/admin.md` §1.4 e `components/Features/ContentTabs/index.js:53` (varredura global nos `76` `.js`/`.jsx`).
- **Arquivos/componentes relacionados:** `components/Admin/AdminPosts.js`, `components/Features/ContentTabs/index.js`, `design-system/pages/{admin,posts,home}.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`.
- **Etapa em que ocorre:** implementação e sincronização documental de `aa5fa96c` (22/12).
- **Causa identificada:** aplicação seletiva de `B2` (`utils/keyboardNavigation.js`) combinada com redação genérica nos documentos de arquitetura/admin que não excetuou `AdminPosts.js`; omissão de `aria-label` pré-existente no `role="tablist"` de `ContentTabs`.
- **Impactos:** inconsistência de navegação por teclado dentro do `/admin`, divergência explícita entre arquitetura documentada e código real, e nome acessível ausente na navegação principal de abas do site público (WAI-ARIA APG / WCAG 2.2 SC 4.1.2).
- **Situação atual:** **corrigido (`23/12/2026`)** — Opção A adotada em `AdminPosts.js` (`tablist`/`tab`/`tabpanel` + `utils/keyboardNavigation.js`) e último `<label>` órfão em `CategorySelectField` migrado para `<span id={labelId}>`.

#### DS-12 — Inversão e saltos de hierarquia de headings em páginas e subabas do painel e no bloco público de dicas
- **Classificação:** **Confirmado**.
- **Descrição:** Apesar do fechamento pontual de `B7` em `pages/checkout/[id].js` e `pages/admin.js:613`, a varredura global de `<h1>`–`<h6>` revelou três inconsistências ativas de hierarquia:
  1. **Inversão `h1 → h3 → h2` na aba `Configuração de Cabeçalho`:** `pages/admin.js:802` renderiza `<h3>Visualização</h3>` imediatamente acima de `<h2>{title}</h2>` (`L804`), sob o `<h1>Painel Administrativo</h1>` (`L594`).
  2. **Salto `h1 → h3` nas subabas de `Segurança` e `Usuários`:** `components/Admin/AdminUsers.js:97` (`<h3>Carregando...</h3>`, sem `role="status"`), `components/Admin/Tools/RateLimitViewer.js:204,221,461` (`<h3>Rate Limiting</h3>`), `components/Admin/Tools/IntegrityCheck.js:88,179,196,223` (`<h3>`/`<h4>`) e `components/Admin/Managers/BackupManager.js:70,87` (`<h3>`/`<h4>`) pulam o nível `<h2>`, divergindo de `CacheManager.js:71,115` (`<h2>`/`<h3>`), `AdminDashboard.js` (`<h2>`/`<h3>`), `AdminSales.js:626` (`<h2>`) e `AdminAudit.js:93` (`<h2>`).
  3. **Salto pré-existente `h2 → h4` em `Dicas do Dia`:** `components/Features/Testimonials/index.js:120` usa `<h4 className={styles['dica-name']}>` logo abaixo de `<h2>Dicas do Dia</h2>` (`L90`).
- **Evidências encontradas:** varredura estática global `h1`–`h6` nos `76` `.js`/`.jsx` e leitura direta de `pages/admin.js:801-820`, `AdminUsers.js:90-101`, `RateLimitViewer.js:204,221,461`, `IntegrityCheck.js:88,179,196,223`, `BackupManager.js:70,87` e `Testimonials/index.js:90,120`.
- **Arquivos/componentes relacionados:** os arquivos listados acima + respectivos CSS Modules.
- **Etapa em que ocorre:** implementação pré-existente não coberta pelo recorte `B7` de `aa5fa96c` (`PR-05`).
- **Causa identificada:** ausência de verificação global de hierarquia de headings durante o fechamento de `B7` e falta de regra automatizada.
- **Impactos:** degradação da navegação por cabeçalhos em leitores de tela (WCAG 2.2 SC 1.3.1 / boa prática semântica) e assimetria entre as 4 subabas de `Segurança`.
- **Situação atual:** **corrigido (`23/12/2026`)** — hierarquia `h1 → h2 → h3` corrigida nos módulos apontados e protegida pelo invariante `#22` de `css-tokens.test.js`.

#### DS-13 — Lacunas residuais de acessibilidade e idioma em campos e estados irmãos adjacentes a `aa5fa96c`
- **Classificação:** **Confirmado**.
- **Descrição:** Embora `ImageUploadField.js`, `ToggleField.js`, `checkout/[id].js`, `AdminSales.js` e `minha-conta.js` tenham recebido melhorias importantes em `aa5fa96c`, arquivos irmãos na mesma pasta ou trechos vizinhos nos mesmos arquivos mantêm lacunas:
  1. **`components/Admin/fields/UrlField.js`:** input (`L145-154`) sem `aria-invalid` nem `aria-describedby`; erro (`L155-159`) sem `id`/`role="alert"`; dica (`L160-162`) sem `id`; `<label>Pré-visualização</label>` órfão sem `htmlFor` (`L93`, `L112`); e `title` em inglês (`"Preview do vídeo"` `L102`, `"Preview do Spotify"` `L123`).
  2. **`components/Admin/fields/ImageUploadField.js:169`:** `alt={multiple ? \`Preview ${index + 1}\` : 'Preview'}` em inglês (contrasta com os `alt` traduzidos em `pages/admin.js:809,815` no mesmo commit `aa5fa96c`; além disso `pages/admin.js:762` ainda usa `alt="Pré-visualização"` genérico).
  3. **`pages/minha-conta.js:197`:** `"Carregando informações da sua conta..."` sem `role="status"` (enquanto `"Carregando seus pedidos..."` em `L234` possui).
  4. **`pages/entrar.js:378-450`:** os `4` inputs (`#customer-name`, `#customer-email`, `#customer-phone`, `#customer-password`) não possuem `name`, `aria-invalid` nem `aria-describedby` apontando para o alerta de erro (`L378-382`).
  5. **`components/Admin/AdminPosts.js:100` e `components/Admin/AdminRolesTab.js:33-47`:** mensagens de erro inline sem `role="alert"`; em `AdminRolesTab.js`, `permissionsGrid` não tem `role="group"`/`aria-labelledby` e o `<label>` de `L33` não tem `id`/`htmlFor`.
- **Evidências encontradas:** leitura integral dos `5` componentes em `components/Admin/fields/`, `AdminPosts.js`, `AdminRolesTab.js`, `pages/entrar.js:378-450`, `pages/minha-conta.js:197` e `pages/admin.js:762`.
- **Arquivos/componentes relacionados:** os `7` arquivos citados acima e suas suítes unitárias.
- **Etapa em que ocorre:** implementação pré-existente exposta na varredura irmã pós-`aa5fa96c`.
- **Causa identificada:** execução de `B1`/`B6` restrita aos itens literais do backlog de `melhoria_mercadopago.md` §4.11 #8 (`PR-05`).
- **Impactos:** anúncio incompleto de erros/loading em leitores de tela, texto em inglês na interface pt-BR e perda de associação semântica em formulários de administração e cadastro.
- **Situação atual:** **corrigido (`23/12/2026`)** — paridade a11y/pt-BR entregue no fechamento do Ciclo 4 (`fd766e6c`) e complementada no confronto da reincidência `PR-05` (`minha-conta.js`, `RateLimitViewer.js`, `IntegrityCheck.js`, `AdminPosts.js`, `AdminRolesTab.js`, `UrlField.js`, `ImageUploadField.js` e `pages/admin.js`), com invariante `#21` (`<label>` órfão) ativo em `css-tokens.test.js`.

#### PR-11 — Desincronia documental introduzida em `aa5fa96c` (`ContentTabs` × `home.md`/`ARQUITETURA_SITE_PUBLICO.md` e `AdminPosts` × `ARQUITETURA_SITE_PRIVADO.md`/`admin.md`)
- **Classificação:** **Confirmado**.
- **Descrição:** O commit `aa5fa96c` (22/12) gerou duas dessincronizações documentais no próprio passo de entrega:
  1. Alterou `components/Features/ContentTabs/index.js` adicionando `roving tabindex` + `resolveRovingIndex`, mas **não** atualizou `design-system/pages/home.md` (última data segue `2026-12-12`) nem `docs/ARQUITETURA_SITE_PUBLICO.md` §1.1 item 3 / §2 item 3 (atualizado em `2026-12-22` apenas em §5.1).
  2. Redigiu `docs/ARQUITETURA_SITE_PRIVADO.md` §2.3 e `design-system/pages/admin.md` §1.4 de forma superabrangente, afirmando que todas as `4` subabas (incluindo `Posts/Artigos`) usam WAI-ARIA `tablist`/`keyboardNavigation`/`tabpanel` — contradizendo `AdminPosts.js:328-349` e `design-system/pages/posts.md` §3.2 (`role="group"`/`aria-pressed`).
- **Evidências encontradas:** `git show aa5fa96c -- design-system/ docs/ARQUITETURA_SITE_PUBLICO.md docs/ARQUITETURA_SITE_PRIVADO.md`, `design-system/pages/home.md:3`, `design-system/pages/posts.md:125-147` e `components/Admin/AdminPosts.js:328-349`.
- **Arquivos/componentes relacionados:** `design-system/pages/{home,admin,posts}.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`.
- **Etapa em que ocorre:** fechamento documental da entrega `aa5fa96c` (22/12).
- **Causa identificada:** ausência de verificação item a item dos documentos afetados ao agrupar mudanças transversais em um único commit (`48` arquivos) e falta de cobertura contratual específica em `agent-docs-contract.test.js` para a matriz de subabas.
- **Impactos:** orienta incorretamente agentes e humanos sobre o comportamento real das abas de `Posts/Artigos` e oculta a evolução de teclado da barra horizontal pública `ContentTabs`.
- **Situação atual:** **corrigido (`23/12/2026`)** — `AdminPosts.js` migrado para WAI-ARIA Tabs completo e `ContentTabs/index.js` atualizado com `aria-label="Seções principais"` e fallback `<p role="status">`, travado pelo `7º` caso de `agent-docs-contract.test.js`.

#### PR-12 — Lacunas de cobertura E2E e guard estático pós-entregas da janela, somadas ao Docker local parado
- **Classificação:** **Confirmado**.
- **Descrição:** Três lacunas de validação ficaram abertas ao final do período:
  1. `cypress/e2e/design_responsive_a11y.cy.js` não testa: (a) navegação por teclado em `ContentTabs` na Home (inclusive pulo de `"Em Desenvolvimento"` desabilitada); (b) `.modeTabs` (`tablist` + `ArrowRight`/`Home`/`End`) em `/entrar`; (c) renderização responsiva nos `4` viewports do novo bloco Google H6 `.accountMethodRow`/`.accountMethodHint` em `/minha-conta` (`eaef63c2`, 19/12).
  2. `tests/unit/tests-hygiene/css-tokens.test.js` (`18` invariantes) não cobra `aria-label`/`aria-labelledby` em `role="tablist"`/`role="radiogroup"` (com `tabIndex` gerenciado em `role="tab"`/`role="radio"`) nem impede `alt`/`title` de pré-visualização em inglês (`Preview`) nas telas pt-BR.
  3. Nas entregas `eaef63c2` (19/12) e `aa5fa96c` (22/12), o daemon Docker esteve indisponível no ambiente local, impedindo `npm run test:e2e:isolated` e `npm run test:db:container` antes do push (ambos rodaram com sucesso na CI pós-push).
- **Evidências encontradas:** busca em `cypress/e2e/design_responsive_a11y.cy.js` (`google_linked: false`, `Conta vinculada: false`, `ContentTabs: false`, `security: false`, `RateLimit: false`, `AdminUsers: false`), leitura integral de `tests/unit/tests-hygiene/css-tokens.test.js` (`18` testes) e notas de sessão `76190b98`/`b32d0f6b` no `ai-memory`.
- **Arquivos/componentes relacionados:** `cypress/e2e/design_responsive_a11y.cy.js`, `tests/unit/tests-hygiene/css-tokens.test.js`.
- **Etapa em que ocorre:** validação final e manutenção da suíte automatizada.
- **Causa identificada:** expansão parcial do spec E2E em `aa5fa96c` (cobrindo apenas `AdminSales` e `/checkout/[id]`), ausência de invariantes WAI-ARIA/idioma no guard estático e indisponibilidade recorrente do Docker local.
- **Impactos:** regressões em `ContentTabs`, `/entrar` `.modeTabs`, `.accountMethodRow` e `alt`/`title` em inglês podem passar invisíveis no `npm test` local e no `design_responsive_a11y.cy.js`.
- **Situação atual:** **fechado em 23/12/2026** — itens 1 e 2 cobertos por `css-tokens.test.js` (`20` invariantes no Ciclo 4, ampliado para `22` invariantes no confronto `PR-05` em §6.9) e `design_responsive_a11y.cy.js`; item 3 destravado com o Docker restabelecido (`npm run test:e2e:isolated` `12/12` specs / `52/52` cenários e `npm run test:db:container` `14/14` suítes / `120/120` testes, ambos `exit 0`), incluindo a sincronização do seletor de `cypress/e2e/dicas.cy.js` (`h4 → h3`).

## 6.5 Pontos positivos

- **Estreia em campo do trio OpenCode (`1f76c5fc`, 20/12):** primeira entrega real de revisão visual/checklist no OpenCode (`@designer` `opencode/big-pickle` → `@fixer` `opencode/iceman-free` → `@oracle` `opencode/muse-ember-1.1-free`), validando na prática `PR-05` e gerando o backlog estruturado `B1`–`B7`. **Processo validado.**
- **Fechamento substancial de `B1`–`B7` com zero duplicação (`aa5fa96c`, 22/12):** criação de `utils/keyboardNavigation.js` (`resolveRovingIndex`) e `utils/customerSessionRefresh.js` (`refreshCustomerSession`), ambos com **`100%` de cobertura** (Stmts/Branches/Funcs/Lines) e reutilização limpa entre Site Público e Painel. **Processo validado.**
- **Zero regressões nos `10` problemas de implementação anteriores (`DS-01`..`DS-10`):** `css-tokens.test.js` **`18/18`**, `agent-docs-contract.test.js` **`6/6`**, `bench-ground-truth.test.js` **`16/16`** (`5/5` papéis calibrados mesmo após bump `next 16.5.3` em `1261724c`), `eslint` `0` erros, `lint:chars` `880` arquivos limpos, `knip` `0` issues e `actionlint 1.7.12` `0` erros. **Processo validado.**
- **Conformidade WCAG AA comprovada em todos os novos estilos da janela:** `.accountMethodHint` (`7,49:1`), `.badgeInfo` (`8,01:1`), `.alertError` (`7,60:1`), `.alertSuccess` (`7,29:1`) e `.alertWarning` (`6,84:1`), todos usando exclusivamente tokens de `pages/styles/variables.css`. **Processo validado.**
- **Estabilidade de CI, observabilidade e preservação de escopo:** `52/52` runs `success` na janela exata (`15` E2E, `15` DB, `15` Coverage, `7` k6), `_lint/report.md` em **`0` warnings**, `models:check` conferido ao vivo no host OpenCode em `23/12` (`33a3c074`, `--standalone` e `--service`) e regras de proteção §8 (público) e §9 (privado) integralmente preservadas.

## 6.6 Oportunidades de melhoria

| # | Oportunidade | Justificativa concreta (regra / evidência) |
|---|---|---|
| 1 | Alinhar `AdminPosts.js` × `ARQUITETURA_SITE_PRIVADO.md` §2.3/`admin.md` §1.4, adicionar `aria-label` em `ContentTabs/index.js:53` e sincronizar `home.md`/`ARQUITETURA_SITE_PUBLICO.md` | Elimina contradição documento × código (`AGENTS.md` §0.2 item 4), cumpre WAI-ARIA APG em `ContentTabs` e fecha a desincronia de `aa5fa96c` (`DS-11`, `PR-11`). |
| 2 | Corrigir inversão `h1 → h3 → h2` em `pages/admin.js:802-804` e unificar headings das subabas de `Segurança` e `AdminUsers.js:97` | Cumpre semântica WCAG 2.2 SC 1.3.1 e uniformiza `RateLimitViewer`, `IntegrityCheck` e `BackupManager` com `CacheManager`/`AdminSales`/`AdminAudit` (`DS-12`). |
| 3 | Completar a11y/idioma nos campos e estados irmãos (`UrlField.js`, `ImageUploadField.js`, `minha-conta.js:197`, `entrar.js`, `AdminPosts`/`AdminRolesTab`) | Fecha a reincidência parcial de `PR-05` nos arquivos adjacentes a `aa5fa96c` (`DS-13`). |
| 4 | Expandir `css-tokens.test.js` (`18 → 20` invariantes) para `aria-label` em `tablist`/`radiogroup` e `alt`/`title` `"Preview"` em inglês | Impede regressões estruturais de WAI-ARIA e idioma pt-BR diretamente no gate rápido do Jest (`PR-12`). |
| 5 | Ampliar `design_responsive_a11y.cy.js` com `ContentTabs`, `/entrar` `.modeTabs` e bloco Google H6 `.accountMethodRow` em `/minha-conta` | Fecha lacuna de validação E2E nos 4 viewports para os blocos alterados em `eaef63c2` e `aa5fa96c` (`PR-12`). |
| 6 | Polir `Testimonials/index.js:120` (`h2 → h4`), import `@/` e `role="status"` em `ContentTabs/index.js:3,94` e consolidar decisões opcionais herdadas | Elimina salto semântico pré-existente em `Dicas do Dia`, padroniza alias e organiza pendências opcionais (`DS-12`, `PR-12`). |

Nenhuma recomendação decorre de preferência estética: todas se apoiam em WCAG 2.2 AA, WAI-ARIA APG, `design-system/MASTER.md`, `AGENTS.md` ou nos dois documentos de arquitetura.

## 6.7 Plano de Ação por prioridade

> **Status:** **Executado integralmente em `23/12/2026`** (`fd766e6c` / `606be80e`) e complementado na mesma data pelo fechamento estrutural da reincidência parcial `PR-05` (§6.9). Registro histórico original de planejamento abaixo preservado para rastreabilidade.
> **Ordem recomendada de execução:** **`C4-A01` → `C4-M01` → `C4-M02` → `C4-A02` → `C4-M03` → `C4-B01`** *(executar `C4-A01` e `C4-M02` antes de `C4-A02` para que os 2 novos invariantes do `css-tokens.test.js` nasçam verdes)*.

### Prioridade alta (2 ações)

#### C4-A01 — Resolver divergência `AdminPosts.js` × docs, adicionar `aria-label` em `ContentTabs` e sincronizar `home.md`/`ARQUITETURA_SITE_PUBLICO.md`
- **Objetivo:** eliminar a divergência documento × código nas subabas de `Posts/Artigos`, dar nome acessível ao `role="tablist"` público principal e sincronizar os contratos da Home com `aa5fa96c`.
- **Problema que pretende resolver:** `DS-11` e `PR-11`.
- **Arquivos e componentes envolvidos:** `components/Features/ContentTabs/index.js`, `components/Admin/AdminPosts.js`, `design-system/pages/{home,admin,posts}.md`, `docs/ARQUITETURA_SITE_PUBLICO.md` (§1.1 item 3 / §2 item 3), `docs/ARQUITETURA_SITE_PRIVADO.md` (§2.3 / §4.2), `tests/unit/components/Features/ContentTabs/ContentTabs.test.js`, `tests/unit/components/Admin/AdminPosts.test.js`.
- **Alterações recomendadas:**
  1. Em `components/Features/ContentTabs/index.js:53`, adicionar `aria-label="Seções principais"` ao `<div className={styles.tabsContainer} role="tablist">`.
  2. **Decisão do dono (`AGENTS.md` §0.2 item 4) sobre `Posts/Artigos`:**
     - **Opção A (recomendada pela consistência):** migrar o toggle de `components/Admin/AdminPosts.js:328-349` para `role="tablist"` + `aria-label="Seções de Posts e Artigos"` + `roving tabindex` + `resolveRovingIndex` (`utils/keyboardNavigation.js`) + `role="tabpanel"`, atualizando `design-system/pages/posts.md` §3.2;
     - **Opção B (mínima):** preservar `role="group"`/`aria-pressed` em `AdminPosts.js` e corrigir `docs/ARQUITETURA_SITE_PRIVADO.md` §2.3 e `design-system/pages/admin.md` §1.4 para excetuar explicitamente o toggle `Posts | Categorias`.
  3. Atualizar `design-system/pages/home.md` (data e contrato `roving tabindex`/`resolveRovingIndex` + `aria-label` em `ContentTabs`) e `docs/ARQUITETURA_SITE_PUBLICO.md` (§1.1 item 3 / §2 item 3), respeitando os tetos de `agent-docs-contract.test.js` (`≤ 46.080` B formatados, `≤ 850` chars/linha).
- **Dependências e impactos:** depende de escolha do dono (Opção A vs Opção B) para `AdminPosts.js`; zero alteração de API, banco ou ordem das abas protegidas.
- **Riscos:** na Opção A, testes unitários de `AdminPosts.js` que consultem `aria-pressed` ou `role="group"` precisarão ser atualizados para `role="tab"`/`aria-selected`; risco de estourar o teto de bytes/chars de `ARQUITETURA_*.md` se não compactado.
- **Cuidados para evitar duplicidades e regressões:** reutilizar `utils/keyboardNavigation.js` (nunca reimplementar handler de setas); **NÃO** alterar `design-system/MASTER.md`, `pages/styles/variables.css` nem `components/UI/{Button,Input,BaseCard}.module.css` (vigiados por `bench-ground-truth.test.js`); preservar `"Em Desenvolvimento"` desabilitada e a ordem das `5` abas públicas.
- **Critérios de validação:** `ContentTabs` com `aria-label` no `role="tablist"` e testes verdes; zero contradição entre `AdminPosts.js`, `posts.md`, `admin.md` e `ARQUITETURA_SITE_PRIVADO.md`; `agent-docs-contract.test.js` e `bench-ground-truth.test.js` verdes.
- **Ordem recomendada de execução:** **1º**.

#### C4-A02 — Ampliar `css-tokens.test.js` (`18 → 20` invariantes) para `aria-label` em `tablist`/`radiogroup` e `alt`/`title` `"Preview"` em inglês
- **Objetivo:** travar automaticamente a integridade de nome acessível em grupos WAI-ARIA de abas/rádios e impedir regressões de atributos `alt`/`title` de pré-visualização em inglês nas telas pt-BR.
- **Problema que pretende resolver:** `PR-12` (prevenção de reincidência de `DS-11` e `DS-13`).
- **Arquivos e componentes envolvidos:** `tests/unit/tests-hygiene/css-tokens.test.js` e `docs/PROJECT_tests.md` (§5.16, reconciliando contagem `18 → 20`).
- **Alterações recomendadas:**
  1. Invariante #19: exigir `aria-label` ou `aria-labelledby` em toda tag com `role="tablist"` ou `role="radiogroup"` em `pages/` (exceto `api/`) e `components/`, com teste de sanidade (válido vs inválido).
  2. Invariante #20: proibir literais `alt`/`title` contendo `"Preview"` isolado (em inglês) em `pages/` e `components/`, exigindo `"Pré-visualização"` em pt-BR, com teste de sanidade.
- **Dependências e impactos:** executar **após** `C4-A01` e `C4-M02` para que os 2 novos invariantes nasçam verdes; zero impacto em código de produção.
- **Riscos:** falso positivo em comentários ou strings que não sejam atributos JSX `alt`/`title` — usar `removerComentariosJsPreservandoLinhas` e `extrairTagsAberturaJsx` já existentes no próprio arquivo.
- **Cuidados para evitar duplicidades e regressões:** reaproveitar integralmente os helpers já presentes em `css-tokens.test.js` (zero duplicação); manter todos os `18` invariantes existentes intactos.
- **Critérios de validação:** cada detector falha em regressão plantada e passa no código limpo (`20/20` em `css-tokens.test.js`); `npm run lint` e `npm run knip` verdes.
- **Ordem recomendada de execução:** **4º**.

---

### Prioridade média (3 ações)

#### C4-M01 — Corrigir inversão de headings em `pages/admin.js:802-804` e unificar headings das subabas de `Segurança` e `AdminUsers.js:97`
- **Objetivo:** eliminar a inversão `h1 → h3 → h2` na aba `Configuração de Cabeçalho` e padronizar o nível `<h2>`/`<h3>` nas subabas de `Segurança` e no fallback de `AdminUsers`.
- **Problema que pretende resolver:** `DS-12` (parte do painel).
- **Arquivos e componentes envolvidos:** `pages/admin.js`, `components/Admin/AdminUsers.js`, `components/Admin/Tools/{RateLimitViewer,IntegrityCheck}.js`, `components/Admin/Managers/BackupManager.js`, respectivos CSS Modules (se necessário para preservar escala visual), `design-system/pages/admin.md`, e testes unitários correspondentes.
- **Alterações recomendadas:**
  1. Em `pages/admin.js:802-804`, ajustar `<h3>Visualização</h3>` para `<h2>` e `<h2>{title}</h2>` (preview interno) para `<h3>` ou `<p className={...}>` (preservando aparência visual com classes existentes).
  2. Em `RateLimitViewer.js:204,221,461`, `IntegrityCheck.js:88,179,196,223` e `BackupManager.js:70,87`, promover o título principal da subaba de `<h3>` para `<h2>` (e subtítulos internos de `<h4>` para `<h3>`), alinhando ao padrão de `CacheManager.js:71,115`, `AdminSales.js:626` e `AdminAudit.js:93`.
  3. Em `AdminUsers.js:97`, trocar `<h3>Carregando...</h3>` por `<h2 ...>` ou `<p role="status">`, garantindo anúncio acessível do loading.
- **Dependências e impactos:** baixo risco visual; sem alteração de APIs ou RBAC.
- **Riscos:** testes unitários que consultem `getByRole('heading', { level: 3 })` precisarem de ajuste para `level: 2`.
- **Cuidados para evitar duplicidades e regressões:** preservar integralmente a aparência tipográfica via classes CSS Modules existentes (sem hex avulso nem estilo inline); manter `h1` único (`"Painel Administrativo"`).
- **Critérios de validação:** zero inversão `h3 → h2` ou salto `h1 → h3` nas abas do `/admin`; testes unitários afetados, `css-tokens.test.js` e `npm run lint` verdes.
- **Ordem recomendada de execução:** **2º**.

#### C4-M02 — Alinhar acessibilidade e idioma nos campos e estados irmãos adjacentes a `aa5fa96c`
- **Objetivo:** concluir a paridade de acessibilidade e idioma pt-BR nos campos/estados irmãos deixados fora do recorte de `B1`–`B7`.
- **Problema que pretende resolver:** `DS-13` (e fechamento da reincidência parcial de `PR-05`).
- **Arquivos e componentes envolvidos:** `components/Admin/fields/UrlField.js`, `components/Admin/fields/ImageUploadField.js`, `pages/admin.js:762`, `pages/minha-conta.js:197`, `pages/entrar.js:378-450`, `components/Admin/AdminPosts.js:100`, `components/Admin/AdminRolesTab.js:33-47`, e respectivas suítes unitárias.
- **Alterações recomendadas:**
  1. `UrlField.js`: adicionar `aria-invalid`, `aria-describedby`, `id` + `role="alert"` no erro e `id` no hint; trocar `<label>Pré-visualização</label>` órfão (`L93`, `L112`) por `<span className={...}>` ou associar via `aria-labelledby`; traduzir `title` para `"Pré-visualização do vídeo"` e `"Pré-visualização do Spotify"`.
  2. `ImageUploadField.js:169`: alterar `alt` para `multiple ? \`Pré-visualização ${index + 1}\` : 'Pré-visualização'`; em `pages/admin.js:762`, detalhar `alt="Pré-visualização da imagem selecionada"`.
  3. `pages/minha-conta.js:197`: adicionar `role="status"` em `"Carregando informações da sua conta..."`.
  4. `pages/entrar.js:378-450`: adicionar `name` nos `4` inputs (`name`, `email`, `phone`, `password`) e `id="customer-auth-error"` no alerta + `aria-describedby`/`aria-invalid` quando houver erro de formulário.
  5. `AdminPosts.js:100` e `AdminRolesTab.js:33-47`: adicionar `role="alert"` nos erros inline; em `AdminRolesTab.js`, adicionar `id` no `<label>`, `role="group"` + `aria-labelledby` em `permissionsGrid` (espelhando `CategorySelectField` de `AdminPosts.js`).
- **Dependências e impactos:** zero impacto em payloads de API (mantém valores/controles existentes); melhora conformidade WCAG 2.2 AA e consistência pt-BR.
- **Riscos:** testes unitários que busquem `alt="Preview"` ou `title="Preview..."` precisarão ser atualizados.
- **Cuidados para evitar duplicidades e regressões:** reaproveitar o padrão exato já aplicado em `ImageUploadField.js`/`ToggleField.js` e `CategorySelectField` (`AdminPosts.js`) — sem criar novo wrapper de campo.
- **Critérios de validação:** zero `"Preview"` em inglês em `alt`/`title`; `aria-invalid`/`aria-describedby`/`role="alert"` consistentes nos campos listados; suítes unitárias afetadas, `lint` e `knip` verdes.
- **Ordem recomendada de execução:** **3º**.

#### C4-M03 — Expandir `design_responsive_a11y.cy.js` para `ContentTabs`, `/entrar` `.modeTabs` e bloco Google H6 em `/minha-conta`
- **Objetivo:** validar em navegador real (4 viewports e teclado) as entregas de `eaef63c2` (H6) e `aa5fa96c` (`ContentTabs` e `/entrar`).
- **Problema que pretende resolver:** `PR-12` (lacuna E2E).
- **Arquivos e componentes envolvidos:** `cypress/e2e/design_responsive_a11y.cy.js` e `docs/PROJECT_cypress.md`.
- **Alterações recomendadas:**
  1. Na Home (`/`), testar navegação por teclado (`ArrowRight`/`Home`/`End`) em `ContentTabs`, confirmando `aria-label`, `tabindex` `0`/`-1` e pulo da aba `"Em Desenvolvimento"` desabilitada.
  2. Em `/entrar`, testar `.modeTabs` com `ArrowRight`/`ArrowLeft`/`Home`/`End` e foco gerenciado (`aria-selected="true"` + `.and('have.focus')`).
  3. Em `/minha-conta`, estender o intercept `customer` com `google_linked: true` e `has_password: false` e validar presença, contraste/visibilidade e ausência de overflow de `.accountMethodRow`/`.accountMethodHint` nos `4` viewports (`375×812`, `768×1024`, `1024×768`, `1440×900`).
- **Dependências e impactos:** depende de `C4-A01` (para assertar `aria-label` em `ContentTabs`); exige Docker ativo localmente ou validação na CI `e2e.yml`.
- **Riscos:** aumento marginal no tempo do spec (`~2–4 s`).
- **Cuidados para evitar duplicidades e regressões:** manter `cy.intercept` sem chamadas externas reais ao Google/Mercado Pago; seguir o padrão já usado em `AdminSales` (`L350-360`) e `/checkout/[id]` (`L730-742`).
- **Critérios de validação:** `npx cypress run --spec cypress/e2e/design_responsive_a11y.cy.js` (ou CI `E2E Isolated`) verde nos `4` viewports sem overflow e com todas as asserções de teclado passando.
- **Ordem recomendada de execução:** **5º**.

---

### Prioridade baixa (1 ação)

#### C4-B01 — Polimento residual (`Testimonials`, alias e `role="status"` em `ContentTabs`) e revisão de decisões opcionais herdadas
- **Objetivo:** eliminar o salto `h2 → h4` pré-existente em `Dicas do Dia`, padronizar import e anúncio de fallback em `ContentTabs`, e consolidar decisões opcionais/ambiente.
- **Problema que pretende resolver:** `DS-12` (parte pública) e dívida residual de `PR-12`.
- **Arquivos e componentes envolvidos:** `components/Features/Testimonials/index.js`, `components/Features/ContentTabs/index.js`, `docs/PROJECT_components.md` (se necessário).
- **Alterações recomendadas:**
  1. Em `components/Features/Testimonials/index.js:120`, trocar `<h4 className={styles['dica-name']}>` por `<h3>` (ou `<p>` semântico preservando `.dica-name`).
  2. Em `components/Features/ContentTabs/index.js:3`, trocar `'../../../utils/keyboardNavigation'` por `'@/utils/keyboardNavigation'`; em `L94`, adicionar `role="status"` no fallback `<div className={styles.loading}>Carregando...</div>`.
  3. **Decisões opcionais a reconfirmar com o dono (sem edição automática):** manter ou agendar a **Opção 2B** (`axe-core` + `cypress-axe` no E2E) e a extensão opcional do guard de hexes para fallbacks CSS-in-JS (`criticalCSSRaw.js`, `_app.js`, `placeholder-image.js`); verificar disponibilidade do daemon Docker antes de entregas extensas de UI.
- **Dependências e impactos:** baixo risco; sem mudança de layout ou regras de proteção (`Dicas do Dia` permanece global e irremovível).
- **Riscos:** mínimo; testes de `Testimonials` que busquem heading nível `4` precisarão ser ajustados.
- **Cuidados para evitar duplicidades e regressões:** preservar integralmente estilos visuais de `.dica-name` e `ContentTabs`; não instalar `axe-core`/`cypress-axe` sem autorização explícita (`AGENTS.md` §4 e §6).
- **Critérios de validação:** zero salto `h2 → h4` em `Testimonials`; `Testimonials.test.js`, `ContentTabs.test.js`, `npm run lint` e `npm run knip` verdes.
- **Ordem recomendada de execução:** **6º**.

## 6.8 Pendências e acompanhamento

Para reavaliar no **Ciclo 5** (a partir de **30/12/2026**):

1. **Ações do Ciclo 4 concluídas em 23/12/2026:** `C4-A01`, `C4-A02` (Alta), `C4-M01`, `C4-M02`, `C4-B01` concluídas integralmente; `C4-M03` escrita em `cypress/e2e/design_responsive_a11y.cy.js` e validada sintaticamente (`npx eslint`), com execução browser completa validada localmente em `23/12/2026` via `npm run test:e2e:isolated` (`12/12` specs / `52/52` cenários, `exit 0`).
2. **Decisões resolvidas vs melhorias opcionais preservadas:**
   - **Resolvida (`AdminPosts.js`, `DS-11` / `PR-11` / `C4-A01`):** adotada a **Opção A** — migração das subabas `"Posts | Categorias"` para WAI-ARIA Tabs completo (`role="tablist"`, `aria-label`, `roving tabindex` via `utils/keyboardNavigation.js` e `role="tabpanel"`), mantendo conformidade estrita com `ARQUITETURA_SITE_PRIVADO.md` §2.3 e `design-system/pages/admin.md` §1.4 sem abertura de exceção nem necessidade de novo ADR;
   - **Opção 2B** (`axe-core` + `cypress-axe` no Cypress E2E — preservada desde o Ciclo 1 como decisão opcional futura mediante autorização prévia de pacotes);
   - **Concluída em `24/12/2026` (`§6.11`):** estendida a guarda de hexes e fallbacks CSS-in-JS em `tests/unit/tests-hygiene/css-tokens.test.js` (invariante `#23`), com alinhamento prévio de `components/Performance/styles/criticalCSSRaw.js` e migração de `components/Performance/LazyIframe.js` para `components/Performance/styles/LazyIframe.module.css`.
3. **Acompanhamento operacional do fluxo:**
   - Observar a primeira entrega real no **OpenCode** onde `@designer` (`opencode/big-pickle`) edite CSS e `design-system/pages/*.md` ponta a ponta (em 20/12 `1f76c5fc`, `@designer` apenas aprovou toasts sem edição de CSS/spec);
   - Restabelecer o daemon Docker no ambiente local para destravar `npm run test:e2e:isolated` (incluindo os cenários ampliados do Ciclo 4 em `design_responsive_a11y.cy.js`) e `npm run test:db:container` pré-push, validando-os na CI após o push quando Docker local não estiver ativo — **feito em `23/12/2026`:** `npm run test:e2e:isolated` (`12/12` specs / `52/52` cenários) e `npm run test:db:container` (`14/14` suítes / `120/120` testes) executados com `exit 0`; confirmado na CI no push do commit `606be80e` (`E2E Isolated (Cypress)` Run `51423112712`, `Lint & Test Coverage Gate` Run `51423112691` e `Test Coverage Gate (banco real)` Run `51423112749`, todos `success`);
   - Higiene no `ai-memory`: auto-handoff obsoleto `01a2a377-579e-7007-9ae9-2030312658ab` cancelado em `23/12/2026`, mantendo fila de handoffs abertos limpa (`handoffs: []`).

## 6.9 Conclusão

Na janela de **16/12 a 23/12/2026**, o fluxo de design do Caminhar demonstrou **maturidade sólida e alta capacidade de entrega**: `0` regressões nos `10` itens dos Ciclos 1–3 (`DS-01`..`DS-10`), `52/52` runs verdes na CI (`15/15` E2E), estreia em campo do trio OpenCode (`@designer` → `@fixer` → `@oracle`), fechamento de `B1`–`B7` (`aa5fa96c`), validação viva de `models:check` no host OpenCode (`33a3c074`) e, em **23/12/2026**, execução completa e validação do Plano de Ação do Ciclo 4.

Com o fechamento do Ciclo 4 (`C4-A01` → `C4-B01` → `C4-M01` → `C4-M02` → `C4-A02` → `C4-M03` + revisão e sincronização documental), foram eliminadas as divergências estruturais e documentais em `AdminPosts.js` e `ContentTabs/index.js`, corrigidas todas as inversões/saltos de headings (`admin.js`, `AdminUsers.js`, `RateLimitViewer.js`, `IntegrityCheck.js`, `BackupManager.js`, `Testimonials/index.js`), fechadas as lacunas adjacentes de acessibilidade e pt-BR (`UrlField.js`, `ImageUploadField.js`, `minha-conta.js`, `entrar.js`, `AdminRolesTab.js`), elevados os guards estáticos (`css-tokens.test.js` `20/20` e `agent-docs-contract.test.js` `7/7`) e expandido `cypress/e2e/design_responsive_a11y.cy.js`. Os arquivos-âncora protegidos do canário (`MASTER.md`, `variables.css`, `Button`/`Input`/`BaseCard.module.css`, `pages/api/*`, `AGENTS.md`) permaneceram intactos, mantendo `bench-ground-truth.test.js` em `16/16`.

### Fechamento do Ciclo 4 (23/12/2026)

1. **Confronto e refinos técnicos incorporados na execução:**
   - **`Spinner` com `role="status"` único:** como `components/UI/Spinner.js` já rende `role="status" aria-label={accessibilityLabel}`, evitou-se duplicação em `pages/admin.js` (mantido `<Spinner size="lg" label="Verificando permissões de acesso..." />` com `aria-hidden="true"` no `<p>` visual) e `AdminUsers.js` (removido `role="status"` excedente mantendo `<h2>Carregando...</h2>`), preservando `getByRole('status')` único nos testes e leitores de tela.
   - **Seletores CSS dependentes de tag sincronizados sem alterar o visual:** ao promover headings e substituir `<label>` órfão por `<p>`, atualizaram-se `components/Admin/styles/misc.module.css` (`.placeholderCard h2` com `font-size: var(--font-size-lg);`, `.preview h2`, `.previewContent h3` na base e no `@media (max-width: 768px)`) e `components/Admin/styles/form.module.css` (`.previewLabel`), preservando `100%` da integridade de classes CSS na invariante #17.
   - **Varredura anti-`PR-05` adicional concluída:** além dos pontos listados na auditoria, corrigiram-se no mesmo passo `name="site_title"`/`name="site_subtitle"` e `alt="Pré-visualização da imagem selecionada"` em `pages/admin.js:762`, `name="ip"` + `aria-invalid`/`aria-describedby` em `#rate-limit-whitelist-ip` (`RateLimitViewer.js`), `<label id={labelId}>` preservado com `role="alert"` no erro de `CategorySelectField` (`AdminPosts.js`), e remoção de chamada HTTP duplicada em `cypress/e2e/design_responsive_a11y.cy.js` devido ao `staleTime: 5000` de `ProductList.js`.
2. **Entregas executadas por ação:**
   - **`C4-A01` (`DS-11` / `PR-11` — Opção A):** `ContentTabs/index.js` (`aria-label="Seções principais"`, `resolveRovingIndex` via `utils/keyboardNavigation.js`, `<Suspense>` com `role="status"`), `AdminPosts.js` (migração de `"Posts | Categorias"` para WAI-ARIA `tablist`/`tab`/`tabpanel` com `resolveRovingIndex` e `role="alert"` em `CategorySelectField`) + testes unitários atualizados (`ContentTabs.test.js`, `AdminPosts.test.js`).
   - **`C4-B01` (`DS-12`):** `Testimonials/index.js` (`<h4 className={styles['dica-name']}>` → `<h3>` sob `<h2>Dicas do Dia</h2>`) + `Testimonials/index.test.js`.
   - **`C4-M01` (`DS-12` + `AdminUsers` fallback):** `pages/admin.js` (`h3 → h2` em `"Visualização"` e `h2 → h3` no título da prévia), `AdminUsers.js` (`<h2>Carregando...</h2>`), `RateLimitViewer.js` (`<h3>Rate Limiting</h3>` → `<h2>` em L204/L221/L461 + `#rate-limit-whitelist-ip`), `IntegrityCheck.js` (`<h2>` em `toolTitle` e `<h3>` em `checkCardTitle`) e `BackupManager.js` (`<h2>Backup do Sistema</h2>`, `<h3>Último Backup Realizado</h3>`, `role="status"` no estado inicial) + respectivas suítes unitárias e `misc.module.css`.
   - **`C4-M02` (`DS-13`):** `UrlField.js` (`<p className={styles.previewLabel}>Pré-visualização</p>`, `title` em pt-BR `"Pré-visualização do vídeo"` / `"Pré-visualização do Spotify"`, `aria-invalid`/`aria-describedby`/`role="alert"`), `ImageUploadField.js` (`alt` em pt-BR `"Pré-visualização..."`), `pages/minha-conta.js` (`role="status"` no loading inicial), `pages/entrar.js` (`name` nos `4` campos, `id="customer-auth-error"` + `aria-invalid`/`aria-describedby`) e `AdminRolesTab.js` (`role="group"`/`aria-labelledby`/`aria-describedby` + `role="alert"`) + `form.module.css` e suítes unitárias.
   - **`C4-A02` (`PR-12` — guard estático):** `tests/unit/tests-hygiene/css-tokens.test.js` ampliado de `18` para **`20` invariantes** (#19 exige `aria-label`/`aria-labelledby` em `role="tablist"`/`role="radiogroup"`, validando `>= 8` grupos; #20 proíbe `\bpreview\b` em inglês em JSX `alt`/`title`/`aria-label`).
   - **`C4-M03` (`PR-12` — E2E):** `cypress/e2e/design_responsive_a11y.cy.js` (`831` linhas) ampliado com testes de teclado em `ContentTabs` e `.modeTabs` (`/entrar`), verificação de `name` em `/entrar` e validação H6 `.accountMethodRow` (`google_linked: true, has_password: false`) em `/minha-conta` nos `4` viewports (`1440/1024/768/375`), validado por `npx eslint`.
   - **Sincronização documental (`PR-11`) e contrato (`7/7`):** atualizados `docs/ARQUITETURA_SITE_PUBLICO.md` (`213` linhas, `42.175` B formatados, `máx. 797 chars/linha`), `docs/ARQUITETURA_SITE_PRIVADO.md` (`255` linhas, `42.106` B formatados, `máx. 750 chars/linha`), `design-system/pages/{home,posts,admin,customer}.md`, `tests/unit/tests-hygiene/agent-docs-contract.test.js` (`7/7` casos), inventários `docs/PROJECT_{tests,cypress,components,pages}.md` e `CHANGELOG.md`; cancelado auto-handoff obsoleto no `ai-memory` (`handoffs: []`).
3. **Revisão Front-End-Checklist (`AGENTS.md` §5) pós-implementação:** auditados na íntegra todos os componentes/páginas tocados e seus pares Público ↔ Privado (`ContentTabs` ↔ `AdminPosts`/`AdminUsers`/`RateLimitViewer`, `entrar.js`/`minha-conta.js` ↔ `admin.js`/`AdminRolesTab`/`UrlField`/`ImageUploadField`), mantendo `AGENTS.md`, `design-system/MASTER.md` e `pages/styles/variables.css` intocados (`bench-ground-truth.test.js` `16/16`). Zero violações bloqueantes encontradas.
4. **Validação executada em `23/12/2026`:** `npm run test:coverage:log` (**`276/276` suítes / `2.672/2.672` testes**, `0` skipped, `6/6` snapshots, cobertura global **`98,34% Stmts/Lines | 90,87% Branch | 98,03% Funcs`**), `npm run test:check-console-noise` (`0` ruídos), `check-db-suites-ran.js --mode=jsdom` (`OK`), `css-tokens.test.js` (`20/20`), `agent-docs-contract.test.js` (`7/7`), `bench-ground-truth.test.js` (`16/16`), `npm run lint`, `npx eslint cypress/e2e/design_responsive_a11y.cy.js`, `npm run lint:chars` (`880` arquivos), `npm run security:check-sql` (`284` arquivos), `npm run security:check-credentials` (`119` arquivos), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip` e `npm run build` (`Next.js 16.5.3` + `next-sitemap`) todos aprovados (`exit 0`). Com o daemon Docker restabelecido em `23/12/2026`, `npm run test:e2e:isolated` passou com **`12/12` specs / `52/52` cenários** (`exit 0`, incluindo `design_responsive_a11y.cy.js` `6/6` nos 4 viewports e `dicas.cy.js` `3/3` após sincronizar o seletor do autor `h4 → h3`) e `npm run test:db:container` com **`14/14` suítes / `120/120` testes** (`exit 0`); o push do commit `606be80e` confirmou os três workflows na CI (`E2E Isolated (Cypress)` Run `51423112712`, `Lint & Test Coverage Gate` Run `51423112691` e `Test Coverage Gate (banco real)` Run `51423112749`, todos `success`).
5. **Investigação pós-execução de avisos de Hydration em `npm run dev` (`23/12/2026`):**
   - **Problema identificado:** logs em `.next/dev/logs/next-development.log` (`15:06`–`15:14 -0300`) apontaram `2` avisos de *React Hydration Mismatch* na primeira abertura simultânea da Home (`/` em `00:00:20`, `aria-label="Seções principais"` ausente no cliente) e do Painel (`/admin` em `00:07:50`, `<Spinner>` com `+ aria-label="Carregando..."` / `- aria-label="Verificando permissões de acesso..."`, `<p>` sem `aria-hidden="true"` e `+ Verificando permissões de acesso...`).
   - **Causa raiz comprovada e relação com as alterações não comitadas:** não há defeito de SSR/CSR no código da aplicação (os atributos em `components/Features/ContentTabs/index.js:53` e `pages/admin.js:538-541` são literais estáticos idênticos no servidor e no cliente). Inspeção forense em `.next/dev/trace`, `.next/dev/static/chunks/` e `node_modules/react-dom/cjs/react-dom-client.development.js:2339-2405` provou **artifact skew** no `next dev`: o Turbopack reaproveitou `.next/dev/` pré-existente (`missing-next-dir: false`) gerado em `22/12` (`HEAD`) sem alterar o grafo de imports, preservando os mesmos nomes de chunk dev (`[root-of-the-server]__14um1w-cnz1ue._.js` para `/` e `_06ob-4xapzozg._.js` para `/admin`) servidos com `Cache-Control: no-cache, must-revalidate` (`router-server.js:503-508`), enquanto o HTML SSR veio atualizado (`Cache-Control: no-store`, `base-server.js:1331`) e o cliente hidratou com o bundle antigo em cache/aba (`-` = SSR novo do Ciclo 4; `+` = cliente antigo de `22/12`; `+ Verificando permissões de acesso...` no diff do React 19 é artefato de formatação de `describeElementDiff` para props divergentes quando `children` coincide). As recargas seguintes em `.next/dev/trace` (`+82.296s`, `+145.489s`) e `2` sessões ao vivo subsequentes via `npm run dev` + Chromium (`/` e `/admin`, além de `/entrar`, `/login`, `/minha-conta` e `/404`) registraram **`0` avisos de Hydration Mismatch**.
   - **Diferenciação de mensagens normais:** respostas HTTP `200`/`304` decorrem da política padrão dev (`no-cache, must-revalidate` + `ETag`); HTTP `401` em `GET /api/auth/check` ao abrir `/admin` sem cookie `auth-token` é o fluxo esperado até o redirecionamento para `/login?next=/admin` e posterior `POST /api/auth/login` `200`; o bloqueio de `_clientMiddlewareManifest.js` (`application/json` barrado por `X-Content-Type-Options: nosniff` em `next.config.js:78`) é comportamento lateral pré-existente do Next.js `16.5.3` em dev sem relação com as alterações não comitadas (mantido `nosniff` intacto).
   - **Aprofundamento do aviso lateral `_clientMiddlewareManifest.js` (`23/12/2026`, [ADR-0067](adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md)):** reproduzido ao vivo em `next dev` — a URL `/_next/static/development/_clientMiddlewareManifest.js` devolve HTTP `200`, `Content-Type: application/json; charset=utf-8` e `X-Content-Type-Options: nosniff`, o HTML de `/` e `/404` contém `<script src="/_next/static/development/_clientMiddlewareManifest.js" defer="">` e o corpo JSON traz os matchers de `proxy.js` (incluindo `/api/auth/login`). Causa raiz no Next.js `16.5.3`: `node_modules/next/dist/server/lib/router-utils/setup-dev-bundler.js:1127-1130` registra `/.../_devMiddlewareManifest.json` e `/.../_clientMiddlewareManifest.js` como caminhos virtuais de dev (`node_modules/next/dist/shared/lib/constants.js:372-374`) e `:1144-1152` responde **a ambos** com `JSON_CONTENT_TYPE_HEADER` (`application/json; charset=utf-8`, `node_modules/next/dist/lib/constants.js:265`), enquanto `node_modules/next/dist/pages/_document.js:160-185` emite os `.js` de `buildManifest.lowPriorityFiles` como `<script src>`. O bloqueio é inerte em dev: `node_modules/next/dist/client/page-loader.js:79-99` (`fetch` em `:87`) busca `/_next/static/${buildId}/_devMiddlewareManifest.json` e faz `res.json()`, e em produção o manifesto é JavaScript real (`self.__MIDDLEWARE_MATCHERS = ...`, `node_modules/next/dist/build/index.js:1741`, lido em `page-loader.js:57-78`). Decisão ([ADR-0067](adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md)): manter `nosniff` global, sem exceção para `/_next/*`, sem editar `next.config.js` (preserva as âncoras do canário do bench) e travar a decisão com teste de guarda em [`tests/unit/next.config.test.js`](../tests/unit/next.config.test.js) (única regra com `X-Content-Type-Options` deve ser `/(.*)` com valor exato `nosniff`). O aviso de console em `next dev` permanece conhecido e aceito.
   - **Solução e validações:** zero edição paliativa em código de produção ou `next.config.js`; adicionados **`2` testes determinísticos de regressão `SSR -> hydrateRoot`** em [`tests/unit/components/Features/ContentTabs/ContentTabs.test.js`](../tests/unit/components/Features/ContentTabs/ContentTabs.test.js) (`7/7`) e [`tests/unit/pages/admin.test.js`](../tests/unit/pages/admin.test.js) (`12/12`), validados na suíte completa (`276/276` suítes / `2.672/2.672` testes) e em reexecução ao vivo com `npm run dev` + navegador (`0` erros de hidratação no browser e em `.next/dev/logs/next-development.log`). Procedimento operacional recomendado após edições grandes com `next dev` parado: reiniciar com `npm run dev:clean` e hard reload no navegador.

### Confronto e Fechamento Estrutural da Reincidência PR-05 do Ciclo 4 (`23/12/2026`)

Confronto direto do registro *"Problemas recorrentes: 1 reincidência parcial vinculada a `PR-05` (`aa5fa96c`, 22/12)..."* no `HEAD` `12314e15` contra os `7` arquivos/linhas apontados, seus irmãos na mesma pasta/família, os testes unitários/higiene e este documento identificou que o commit `fd766e6c` já havia tratado os `7` sintomas literais originais, mas ainda restavam **`4` camadas abertas**:

1. **Causa raiz normativa da `3ª` reincidência (`PR-05`):** [`AGENTS.md`](../AGENTS.md) (`§5` e `§7.2`) e [`.opencode/oh-my-opencode-slim/`](../.opencode/oh-my-opencode-slim/) ainda não explicitavam auditoria obrigatória nos **irmãos da mesma pasta/família** (`fields/*`, `Tools/*`, `Managers/*`, subabas irmãs) nem impediam limitar execuções/revisões aos bullets literais de backlogs itemizados; [`fixer_append.md`](../.opencode/oh-my-opencode-slim/fixer_append.md) também estava fora do contrato. Atualizados `AGENTS.md` (mantendo **`103`** linhas próprias `≤ 105` e os `3` blocos gerenciados intactos), `oracle_append.md`, `designer_append.md`, `orchestrator_append.md` e `fixer_append.md`, travados em [`tests/unit/tests-hygiene/agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`7/7`).
2. **Lacunas residuais adjacentes nos módulos tocados e irmãos:**
   - [`pages/minha-conta.js`](../pages/minha-conta.js): quando `GET /api/customer/auth` falhava (`429`/`500`/erro de rede, `!customer && !loading`), a página continuava exibindo `<p role="status">Carregando informações da sua conta...</p>` — alterado para renderizar esse `role="status"` apenas enquanto `loading` for verdadeiro e exibir `<p className={styles.pageSubtitle}>` fora de loading.
   - [`components/Admin/Tools/RateLimitViewer.js`](../components/Admin/Tools/RateLimitViewer.js): skeletons de carregamento envolvidos em `<div role="status" aria-label="Carregando dados de rate limiting..." aria-busy="true">`; `actionError` (`role="alert"`, `#rate-limit-blocked-error`) renderizado também na aba `Bloqueados` (`handleUnblock`); removido `aria-label` conflitante em `#rate-limit-whitelist-ip` (preservando `<label htmlFor="rate-limit-whitelist-ip">` via WCAG 2.5.3); e paginação da aba `Auditoria` com `aria-live="polite" aria-atomic="true"`.
   - [`components/Admin/Tools/IntegrityCheck.js`](../components/Admin/Tools/IntegrityCheck.js): skeletons envolvidos em `<div role="status" aria-label="Carregando verificação de integridade..." aria-busy="true">`.
   - [`components/Admin/AdminPosts.js`](../components/Admin/AdminPosts.js) e [`components/Admin/AdminRolesTab.js`](../components/Admin/AdminRolesTab.js): os `2` últimos `<label id={labelId}>` órfãos remanescentes no código (`CategorySelectField` e `PermissionsSelectField`) migrados para `<span id={labelId}>` mantendo `role="group"` e `aria-labelledby`.
   - [`components/Admin/fields/UrlField.js`](../components/Admin/fields/UrlField.js) e [`components/Admin/fields/ImageUploadField.js`](../components/Admin/fields/ImageUploadField.js): `<span className={styles.requiredMark} aria-hidden="true">*</span>` ocultando o asterisco decorativo de leitores de tela.
   - [`pages/admin.js`](../pages/admin.js): substituídas as `2` chamadas inline repetidas de `URL.createObjectURL(imageFile)` no render por estado `imagePreviewUrl` gerenciado em `useEffect` único com `URL.revokeObjectURL(objectUrl)` no cleanup, e adicionado `aria-hidden="true"` ao `<span>` de ícone das subabas `SECURITY_SUBTABS`.
   - Testes unitários atualizados para cobrir todas essas garantias em [`minha-conta.test.js`](../tests/unit/pages/minha-conta.test.js), [`RateLimitViewer.test.js`](../tests/unit/components/Admin/Tools/RateLimitViewer.test.js), [`IntegrityCheck.test.js`](../tests/unit/components/Admin/Tools/IntegrityCheck.test.js), [`AdminPosts.test.js`](../tests/unit/components/Admin/AdminPosts.test.js), [`AdminRolesTab.test.js`](../tests/unit/components/Admin/AdminRolesTab.test.js), [`UrlField.test.js`](../tests/unit/components/Admin/UrlField.test.js) e [`admin.test.js`](../tests/unit/pages/admin.test.js).
3. **Bug de parser e ampliação de [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) (`20 → 22` invariantes):** corrigido `removerComentariosJsPreservandoLinhas` para preservar strings JSX de linha única antes de buscar `/* ... */` (impedindo que `accept="image/*"` em `pages/admin.js` e `ImageUploadField.js` mascarasse blocos inteiros de JSX até o próximo `*/`); adicionados os invariantes `#21` (proíbe `<label>` órfão sem `htmlFor` nem controle aninhado em `pages/` e `components/`) e `#22` (valida hierarquia semântica de headings em `pages/`, `components/Admin/` e `components/Features/`, sem saltos nem inversão no mesmo bloco).
4. **Reconciliação documental:** corrigidos os desvios internos de status (`aberto → corrigido` em `DS-11`–`DS-13` e `PR-11`, cabeçalho §6.7, linha `PR-05` e `Histórico de ciclos` neste arquivo) e sincronizados [`design-system/pages/admin.md`](../design-system/pages/admin.md), [`design-system/pages/posts.md`](../design-system/pages/posts.md), [`design-system/pages/customer.md`](../design-system/pages/customer.md), [`docs/PROJECT_tests.md`](PROJECT_tests.md), [`docs/PROJECT_components.md`](PROJECT_components.md), [`docs/PROJECT_pages.md`](PROJECT_pages.md) e [`CHANGELOG.md`](../CHANGELOG.md).
- **Validações executadas após a edição do código e dos testes:** suíte focada (`13/13` suítes / `183/183` testes), suíte completa em `jsdom` via `npm run test:coverage:log` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom` (**`276/276` suítes / `2.675/2.675` testes**, `6/6` snapshots, `0` skipped, `0` ruídos de console; cobertura global **`98,36% Stmts/Lines | 90,87% Branch | 98,03% Funcs`**; `RateLimitViewer.js` `98,67% L / 85,71% B`, `minha-conta.js` `100% L / 96,96% B`, `IntegrityCheck.js` `100% L / 96,25% B`, `AdminPosts.js` `100% L / 90,76% B`, `AdminRolesTab.js`/`AdminUsers.js`/`ImageUploadField.js`/`CacheManager.js` `100%`, `UrlField.js` `98,94% L / 94,59% B`, `BackupManager.js` `97,26% L / 87,50% B`), `css-tokens.test.js` **`22/22`**, `agent-docs-contract.test.js` **`7/7`**, `bench-ground-truth.test.js` **`16/16`** (`0` toques nos arquivos protegidos do canário), `npm run lint`, `npm run lint:chars` (`881` arquivos), `npm run security:check-sql` (`284` arquivos `.js`), `npm run security:check-credentials` (`119` arquivos `.js/.mjs`), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip` e `npm run build` (`9/9` páginas estáticas + `next-sitemap`) todos `exit 0`. **Limitações locais registradas:** `test:db:container` (`*.db.test.js`) e `test:e2e:isolated` não executaram localmente porque o daemon Docker estava parado no ambiente (nenhuma migration SQL ou spec Cypress foi alterada; validação plena segue via CI/Docker).

### 6.10 Confronto e Reconciliação das 6 Melhorias Recomendadas do Ciclo 4 (23/12/2026)

Após a execução inicial do Ciclo 4 (`fd766e6c` / `606be80e`) e o fechamento estrutural `PR-05` (§6.9), todas as **6 ações recomendadas** do Ciclo 4 foram novamente confrontadas ponta a ponta contra o código, os testes unitários/de higiene, a suíte E2E Cypress e a documentação viva:

| Item | Escopo original | Situação encontrada no confronto | Ação executada na reconciliação |
|---|---|---|---|
| `C4-A01` | `AdminPosts.js` × docs + `aria-label` em `ContentTabs` + sync `home.md`/público | Já implementado (`fd766e6c`), porém `PlaceholderContent` em `ContentTabs/index.js:107` ainda renderizava `<h3>Projeto Futuro</h3>` sob `<h1>` e `design-system/pages/customer.md` omitia `aria-label="Opções de acesso"` em `.modeTabs` | `PlaceholderContent` ajustado para `<h2 className={styles.placeholderTitle}>` em `ContentTabs/index.js`, asserção `heading level 2` em `ContentTabs.test.js` e sincronia em `home.md`, `customer.md` e `PROJECT_components.md` |
| `C4-M01` | Inversão/saltos de headings no `/admin` | Já corrigido e travado pelo invariante `#22` (`pages/`, `components/Admin/`, `components/Features/`) | Verificado sem regressões após `PlaceholderContent` `h3 → h2`; nenhuma pendência residual de heading no código |
| `C4-M02` | A11y/idioma pt-BR nos campos e estados irmãos | Já implementado nos campos/estados irmãos (`UrlField`, `ImageUploadField`, `AdminPosts`, `AdminRolesTab`, `RateLimitViewer`, `IntegrityCheck`, `BackupManager`, `entrar`, `minha-conta`); `PROJECT_components.md:63` mantinha referência obsoleta (`mín. 6 caracteres` / `184 linhas`) em `AdminUsersTab.js` | Reconciliado `docs/PROJECT_components.md` com `AdminUsersTab.js` (`mín. 12 caracteres` conforme ADR-0031, `RoleSelectField`, `197 linhas`) e `docs/PROJECT_pages.md` (`934 linhas` em `pages/admin.js` + entrada `23/12/2026`) |
| `C4-A02` | Ampliar `css-tokens.test.js` (então `18 → 20`, depois `22`) | `#19` checava apenas `aria-label`/`aria-labelledby` em `tablist`/`radiogroup`, sem verificar `tabIndex` + `aria-selected`/`aria-checked` em `role="tab"`/`role="radio"` (previsto em `PR-12` item 2) | Ampliado `#19` em `css-tokens.test.js` com `detectarItensAriaSemRoving` (verificando `>= 8` grupos e `>= 8` itens sem violações, mais 5 casos de sanidade), preservando o total de `22` invariantes |
| `C4-M03` | Expandir `design_responsive_a11y.cy.js` | Spec já cobria `ContentTabs`, `.modeTabs` e `.accountMethodRow`, porém omitia `#customer-phone` em `/entrar` e `docs/PROJECT_cypress.md` trazia 3 desvios (`^16.5.1`, `"Modo de acesso"`, `ArrowDown`/`ArrowRight`) + contagens anteriores | Adicionada checagem de `#customer-phone` (`name="phone"`) em `design_responsive_a11y.cy.js` (`832` linhas) e atualizados `docs/PROJECT_cypress.md` (`^16.7.0`, `"Opções de acesso"`, `ArrowRight`/`Home`, `832` / `1887` linhas) e `docs/PROJECT_tests.md` |
| `C4-B01` | `Testimonials/index.js:120` + alias/anúncio em `ContentTabs` | Hierarquia `h2 → h3` e `role="status"` em `Suspense` já entregues, porém botões de carrossel em `Testimonials/index.js` e no irmão `ProductCard.js` estavam sem `type="button"` e os `<svg>` de `ProductCard.js` estavam sem `aria-hidden="true" focusable="false"` | Adicionados `type="button"` em `Testimonials/index.js` e `ProductCard.js` + `aria-hidden="true" focusable="false"` nos `<svg>` decorativos de `ProductCard.js` (mantendo `style={{ opacity: imageLoading ? 0 : 1 }}` na baseline da invariante), com asserções em `Testimonials/index.test.js` e `ProductCard.test.js` |

- **Decisões opcionais preservadas para o dono (sem alteração automática):** Opção 2B (`axe-core` + `cypress-axe`); a guarda de hexes/fallbacks CSS-in-JS foi posteriormente concluída em `24/12/2026` (ver `§6.11`).
- **Validações executadas pós-edição, higiene `ai-memory` e CI pós-push (`0adf3a85`):** suíte jsdom (`logs/tests-output.log` em `40,3 s` e `logs/coverage-output.log` em `125,962 s` + `test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`) com **`276/276` suítes / `2.675/2.675` testes** (`6/6` snapshots, `0` skipped, `0` ruídos de console; cobertura global **`98,36% Stmts/Lines | 90,87% Branch | 98,03% Funcs`**; `ProductCard.js` `100%`, `ContentTabs/index.js` `99,14% L / 90,47% B`, `Testimonials/index.js` `98,62% L / 90,90% B`), `css-tokens.test.js` **`22/22`**, `agent-docs-contract.test.js` **`7/7`**, `bench-ground-truth.test.js` **`16/16`** (`0` arquivos protegidos tocados), `logs/eslint.log` (`0` erros/avisos), `npm run lint`, `npx eslint cypress/e2e/design_responsive_a11y.cy.js`, `npm run lint:chars` (`881`), `npm run security:check-sql` (`284`), `npm run security:check-credentials` (`119`), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip`, `npm run build` (`9/9` estáticas + `next-sitemap`) e `npm run test:e2e:isolated` (Docker + Testcontainers PostgreSQL 15 com `26` migrations + Cypress `16.7.0`, **`12/12` specs / `52/52` cenários** em `00:41`) todos `exit 0`; na CI sobre `0adf3a85` (`2026-12-24T02:12:54Z` / `23/12/2026 BRT`, `logs/github-actions-snapshot.json` com `0` falhas ativas), `Lint & Test Coverage Gate` `#306` ([ID `51489372216`](https://github.com/caminhar-deus/Caminhar/actions/runs/51489372216)), `E2E Isolated (Cypress)` `#300` ([ID `51489372294`](https://github.com/caminhar-deus/Caminhar/actions/runs/51489372294)) e `Test Coverage Gate (banco real)` `#291` ([ID `51489372342`](https://github.com/caminhar-deus/Caminhar/actions/runs/51489372342)), além de `Load Tests (k6)` `#82` ([ID `51321731908`](https://github.com/caminhar-deus/Caminhar/actions/runs/51321731908)), concluíram em `success`; auto-handoffs obsoletos encerrados no `ai-memory` (`0` em aberto).

### 6.11 Confronto e Implementação da Guarda de Hexes CSS-in-JS (24/12/2026)

Em **24/12/2026**, a pendência opcional preservada desde o Ciclo 3 (*"Guarda de hexes CSS-in-JS: estender opcionalmente `css-tokens.test.js` para os fallbacks JS em `criticalCSSRaw.js`, `_app.js` e `placeholder-image.js`"*) foi confrontada integralmente contra todos os `.js`/`.jsx` em `pages/` (incluindo `pages/api/`), `components/`, `utils/` e `lib/` e contra `pages/styles/variables.css`, resultando em Plano de Ação revisado, execução completa, auditoria Front-End-Checklist e atualização documental.

1. **Confronto direto (5 arquivos reais / 24 hexes e 5 discrepâncias em relação ao relato anterior):**

| Arquivo | Relato anterior | Situação real encontrada no código | Ação executada |
|---|---|---|---|
| `components/Performance/styles/criticalCSSRaw.js` | Citado apenas L61 (`#f0f0f0`/`#e0e0e0`) como fallback de `var()` | `7` hexes no total: **L48 (`background:#000;`) era hex literal avulso** (não `var()`), mais `4` fallbacks com deriva (`#333` vs `#171717`, `#fff` vs `#fafafa`, `#f0f0f0` vs `#f5f5f5` ×2, `#e0e0e0` vs `#e5e5e5`); além de `.skip-link:focus` sem par de foco duplo e `prefers-reduced-motion` sem `scroll-behavior:auto!important` | Alinhados todos os fallbacks e `background:var(--color-bg-inverse, #171717)` a `variables.css`; adicionado foco duplo em `.skip-link:focus` e `scroll-behavior:auto!important`; ampliado `CriticalCSS.test.js` |
| `pages/_app.js` | Citado apenas L53–58 (`error`: `#fee2e2`/`#991b1b`) | `8` hexes no total (omitidos L43–48 `success`: `#d1fae5`/`#065f46`), todos já alinhados em `var(--color-{success,error}-{100,800}, #hex)` com WCAG AA (`6,78:1` e `6,80:1`) | Mantido intacto e protegido pelo invariante `#23` (sem entrada em allowlist) |
| `pages/api/placeholder-image.js` | Citado apenas L130 (`#e5e5e5`) | `3` hexes no SVG servido como `image/svg+xml` (omitidos L131 e L134 `fill="#525252"`), já alinhados a `--color-bg-tertiary`/`--color-text-secondary` com `6,20:1` AA | Mantido intacto e incluído na allowlist token-backed (`HEXES_JS_TOKENS_PERMITIDOS`) com checagem AA no `#23` |
| `components/Performance/LazyIframe.js` | **Omitido do relato** | `3` hexes avulsos em `style={{` (`#000`, `#1a1a1a` inexistente em `variables.css`, `#fff`), `2` blocos `style={{` estáticos, placeholder sem `:focus-visible` duplo azul e valores literais (`8px`, `14px`, `20px`) | Criado `components/Performance/styles/LazyIframe.module.css` tokenizado (zero hexes, foco duplo azul com `outline-offset: -2px`), reduzido `BASELINE_STYLE_INLINE` de `5 → 2` (`24 → 21` total), ampliado `LazyIframe.test.js` |
| `pages/_document.js` | **Omitido do relato** | `3` hexes em `<meta name="theme-color">` / `msapplication-navbutton-color` (`#fafafa`, `#171717`, `#fafafa`), todos já alinhados a `--color-bg-primary`/`--color-bg-inverse`; `docs/PROJECT_pages.md` ainda citava valores antigos `#2c3e50`/`#1a252f` | Código mantido intacto e incluído em `HEXES_JS_TOKENS_PERMITIDOS` (token-backed); corrigido `docs/PROJECT_pages.md` |

2. **Entregas de código, testes e proteção do canário:**
   - **`tests/unit/tests-hygiene/css-tokens.test.js` (`22 → 23` invariantes, `45 → 46` `.css`, `BASELINE_STYLE_INLINE` `24 → 21` em `13` arquivos):** adicionado o invariante `#23` (`detectarHexesEFallbacksEmJs`, `normalizarValorTokenCss`, `resolverHexesPermitidosJs`, `ehHexEmContextoVisualJs`) varrendo todos os `.js`/`.jsx` em `pages/` (incluindo `pages/api/`) e `components/` para validar tokens e igualdade de fallbacks `var(--token, fallback)` contra `pages/styles/variables.css`, vetar hexes avulsos com allowlist estritamente token-backed apenas para `<meta>` (`pages/_document.js`) e SVG servido como `image/svg+xml` (`pages/api/placeholder-image.js`), e verificar contraste WCAG AA (`>= 4,5:1`) em `_app.js`, `placeholder-image.js` e `criticalCSSRaw.js`.
   - **Arquivos protegidos preservados (`bench-ground-truth.test.js` `16/16`, `agent-docs-contract.test.js` `7/7`):** zero alterações em `design-system/MASTER.md`, `pages/styles/variables.css`, `components/UI/{Button,Input,BaseCard}.module.css`, `AGENTS.md`, `docs/ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md`, `proxy.js`, `next.config.js` e rotas de `pages/api/`. Sem novo ADR (extensão natural da guarda do `ADR-0036`).
3. **Revisão Front-End-Checklist (`AGENTS.md` §5) e validações executadas após as edições (`24/12/2026`):**
   - Auditados na íntegra `criticalCSSRaw.js`, `LazyIframe.js`, `LazyIframe.module.css`, irmãos em `components/Performance/` (`CriticalCSS.js`, `ImageOptimized.js`, `PreloadResources.js`), `pages/_app.js`, `pages/_document.js` e `pages/api/placeholder-image.js` — zero violações pendentes de contraste AA, foco visível duplo, `prefers-reduced-motion`, semântica ou tokens.
   - Suíte focada (`8/8` suítes / `79/79` testes); suíte completa em `jsdom` via `npm run test:coverage:log` + `npm run test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log`: **`276/276` suítes / `2.678/2.678` testes**, **`6/6` snapshots**, **`0` skipped**, **`0` ruídos de console**, cobertura global **`98,37% Stmts/Lines | 90,88% Branch | 98,14% Funcs`** (`criticalCSSRaw.js` `100%`, `LazyIframe.js` `98,61% L / 97,87% B / 100% F`, `CriticalCSS.js` `94,28% L / 81,81% B / 100% F`); `css-tokens.test.js` **`23/23`**, `agent-docs-contract.test.js` **`7/7`**, `bench-ground-truth.test.js` **`16/16`**, `npm run lint`, `npm run lint:chars` (`882` arquivos), `npm run security:check-sql` (`284` arquivos `.js`), `npm run security:check-credentials` (`119` arquivos `.js/.mjs`), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip` e `npm run build` (`9/9` páginas estáticas + `next-sitemap`) todos `exit 0`.
   - **Limitação local registrada:** `test:db:container` (`*.db.test.js`) e `test:e2e:isolated` não executaram localmente porque o daemon Docker estava parado no ambiente (`dial unix /var/run/docker.sock: connect: no such file or directory`); nenhuma migration SQL ou spec Cypress foi alterada (validação plena em banco/E2E segue via CI/Docker).

---

# Histórico de ciclos

| Ciclo | Data | Período | Problemas novos | Atualizados | Observação |
|---|---|---|---|---|---|
| 1 | 19/11/2026 23:29 | 12/11 23:29 → 19/11 23:29 | 7 (DS-01 a DS-03, PR-01 a PR-04) | 7 (pós-implementação em 19–20/11) | Auditoria + ações A-01..B-03 + decisões 1A/2A (7 testes no guard CSS) e Opção 2B documentada para validação futura |
| 2 | 23/11/2026 12:00 | 16/11 12:00 → 23/11 12:00 | 7 (DS-04 a DS-07, PR-05 a PR-07) | 15 (reavaliação em 23/11 + 3 rodadas em 28/11) | Auditoria de 23/11 seguida da entrega de C2-A01..C2-B02 (`775d925d`), fechamento dos "Problemas recorrentes" + sincronização documental em `67a13f4d` (`11` invariantes no guard CSS, `0` estilos inline estáticos residuais e `design_responsive_a11y.cy.js`), aprovação completa na CI (`E2E #197`, `Coverage #203`, `DB #188` em `28/11/2026`) e fechamento de `PR-07` (`_lint/report.md` em `0` warnings e MCP `ai-memory` validado ao vivo no Antigravity); restam apenas a decisão opcional da Opção 2B e o acompanhamento natural dos sidecars agendados em `30/11/2026` |
| 3 | 12/12/2026 19:24 | 05/12 19:24 → 12/12 19:24 | 6 (DS-08 a DS-10, PR-08 a PR-10) | 9 (PR-03, PR-05, PR-07 + fechamento integral de DS-08..DS-10, PR-08..PR-10 e fechamento estrutural PR-05 em 12/12) | Auditoria semanal (`26d92fea`), execução do Ciclo 3 (`039d5610`) e fechamento estrutural de `PR-05` (`12/12/2026`): causa raiz normativa corrigida em `AGENTS.md` §5/§7.2 + `*_append.md` (`4/4` em `agent-docs-contract`), paridade/a11y em `AdminSales`/`checkout`/`minha-conta` (`.modalInput`, `complement`, `aria-label`+`scope`, `role="tabpanel"`, `actionLink`, `role="status"`), `css-tokens.test.js` em `18` invariantes, E2E em `52/52` cenários (`design_responsive_a11y.cy.js` `6/6`), `272/272` suítes Jest (`2.571` testes, `98,24%` Lines) e documentação sincronizada; na sequência, a allowlist legada da invariante #17 foi zerada (`Sidebar.js` sem `styles.collapsed`/`collapsible`, `.mediaImage` restaurada em `BaseCard.module.css`, `2.572` testes); restam apenas a decisão opcional da Opção 2B e o acompanhamento natural de campo no OpenCode; reconciliação de verificação em `14/12/2026` reconfirmou as `6` ações contra código e testes e corrigiu a contagem de invariantes do guard CSS no inventário `docs/PROJECT_tests.md` (`15 → 18`) |
| 4 | 23/12/2026 11:55 | 16/12 11:55 → 23/12 11:55 | 5 (DS-11 a DS-13, PR-11 a PR-12) | 6 (DS-11 a DS-13, PR-11 a PR-12 e reincidência PR-05 encerrados e reconciliados em 23/12) | Auditoria semanal, execução integral do Plano de Ação e investigação de artifact skew SSR (`fd766e6c` / `606be80e`: `C4-A01`, `C4-B01`, `C4-M01`, `C4-M02`, `C4-A02`, `C4-M03`, CI `51423112691` / `51423112712` / `51423112749` `success`), guarda `nosniff` (`8958e505` / `ADR-0067`), **fechamento estrutural `PR-05` (§6.9)** (`AGENTS.md` + `4` anexos slim `7/7`, `css-tokens.test.js` **`22` invariantes** `#21`–`#22`), **reconciliação final das 6 melhorias recomendadas (§6.10, commit `0adf3a85`)** (`PlaceholderContent` `<h2>`, `Testimonials`/`ProductCard` `type="button"` + `<svg aria-hidden>`, `#19`, `#customer-phone`, CI `#306`/`#300`/`#291` `success`) e **confronto e implementação da guarda de hexes CSS-in-JS em `24/12/2026` (§6.11)**: alinhados `criticalCSSRaw.js` e `LazyIframe.js` (`LazyIframe.module.css`, `BASELINE_STYLE_INLINE` `24 → 21`), ampliado `css-tokens.test.js` para **`23` invariantes** sobre **`46` `.css`** + JS/JSX (`276/276` suítes / `2.678/2.678` testes, `98,37%` Stmts/Lines, `90,88%` Branch, `0` skipped, `0` ruídos, `bench-ground-truth.test.js` `16/16`, `lint`/`lint:chars`/`security`/`lint:workflows`/`knip`/`build` `exit 0`) |
