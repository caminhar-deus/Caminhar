# Análise da Pasta `/cypress`

## Visão Geral

A pasta `/cypress` contém os testes end-to-end (E2E) do projeto, utilizando o framework **Cypress** (`^16.7.0`). A estrutura conta com **12 arquivos de teste**, **53 cenários** distribuídos em 12 frentes/sistemas públicos e administrativos, e suporte com `fixtures/` e `support/`.

A configuração global do Cypress está em `cypress.config.js` (na raiz do projeto), e os scripts de execução estão definidos no `package.json`.

---

## Estrutura de Arquivos

```
cypress/
├── e2e/
│   ├── image_zoom.cy.js             (12 cenários) — Zoom de imagem (lightbox)
│   ├── checkout.cy.js               (6 cenários)  — Checkout transparente e Minha Conta (com cy.intercept)
│   ├── design_responsive_a11y.cy.js (6 cenários)  — Design system, responsividade (4 viewports + 660/645px), acessibilidade (`skip-link`, teclado `roving tabindex` em `ContentTabs` na Home, `.modeTabs` em `/entrar`, subabas `/admin` e `radiogroup` no checkout, `autoComplete`, `name`, `aria-describedby`, ≥ 44px, links), Código de rastreio, bloco Google H6 `.accountMethodRow` e datas em `/minha-conta` e `/checkout/[id]` (PR-03 / ADR-0059 / Ciclos 3–4)
│   ├── home.cy.js                   (4 cenários)  — Página inicial isolada por fixtures (posts, settings, dicas, auth)
│   ├── blog.cy.js                   (3 cenários)  — Listagem do blog
│   ├── post.cy.js                   (3 cenários)  — Post individual (conteúdo; lightbox em image_zoom)
│   ├── dicas.cy.js                  (3 cenários)  — Dicas do Dia na home (carrossel, vazio, erro)
│   ├── music.cy.js                  (4 cenários)  — Aba Músicas (cards, busca, vazio, erro)
│   ├── video.cy.js                  (4 cenários)  — Aba Vídeos (cards, busca, vazio, erro + retry)
│   ├── navigation.cy.js             (3 cenários)  — Navegação entre páginas
│   ├── admin_public_sync.cy.js      (2 cenários)  — Login real, CRUD de Dica e sincronismo público sem cy.intercept (5.14)
│   └── customer_products_real.cy.js (3 cenários)  — Vitrine/filtros de Produtos, conta real do visitante e contrato googleNonce sem cy.intercept (5.14 / 5.28)
├── fixtures/
│   ├── posts.json                  (payload v1 da listagem — consumido pela home)
│   ├── dicas.json                  (4 dicas + paginação de 2 páginas)
│   ├── musicas.json                (4 músicas; 2 com Spotify válido)
│   ├── videos.json                 (3 vídeos em 3 formatos de URL do YouTube)
│   └── placeholder.svg             (SVG servido no lugar de /api/placeholder-image)
├── support/
│   ├── commands.js                  (6 comandos customizados)
│   ├── public-home.js               (baseline da home + hosts externos de mídia)
│   └── e2e.js
├── videos/                  (artefato de execução — fora do Git, ver `.gitignore`)
└── screenshots/             (artefato de execução em falha — fora do Git, ver `.gitignore`)
```

---

## Arquivos de Configuração

### `cypress.config.js` (raiz do projeto)

**Localização:** `/cypress.config.js`

**Propósito:**
Arquivo de configuração global do Cypress. Define timeouts, resolução de viewport, política de retentativas, gravação de vídeo e screenshots em falhas, além da URL base da aplicação e caminho do suporte.

**Principais configurações:**

| Parâmetro | Valor | Descrição |
|-----------|-------|-----------|
| `projectId` | `kddcrf` | Identificador do projeto no Cypress Cloud |
| `defaultBrowser` | caminho do Chrome for Testing em `.cache/` (só é declarado quando o binário está instalado) | Navegador padrão de `cypress run` e `cypress open` (ver "Navegador padrão — Chrome for Testing") |
| `defaultCommandTimeout` | 10000 ms | Timeout padrão para comandos |
| `requestTimeout` | 10000 ms | Timeout para requisições HTTP |
| `pageLoadTimeout` | 30000 ms | Timeout para carregamento de página |
| `retries.runMode` | 2 | Tentativas em modo headless (CI) |
| `retries.openMode` | 0 | Sem retentativas no modo interativo |
| `viewportWidth` | 1280 px | Largura padrão da viewport |
| `viewportHeight` | 720 px | Altura padrão da viewport |
| `baseUrl` | `http://localhost:3000` | URL base da aplicação |
| `video` | `true` | Grava vídeo da execução |
| `screenshotOnRunFailure` | `true` | Captura screenshot em falha |
| `supportFile` | `cypress/support/e2e.js` | Caminho do arquivo de suporte |

**Observação:** O método `setupNodeEvents` não registra plugins nem tarefas Node; ele contém apenas a guarda do Chrome for Testing, que lança erro orientativo quando o binário não está instalado (ver "Navegador padrão — Chrome for Testing").

---

### Navegador padrão — Chrome for Testing

**Arquivos:** `scripts/cypress/chrome-for-testing.js`, `scripts/cypress/install-chrome-for-testing.js`, `cypress.config.js`, script npm `cypress:install-browser` e step `Install Chrome for Testing` do `.github/workflows/e2e.yml`.

**Por quê:** o Cypress 16.x deprecia o **Electron** como navegador de teste (`Warning: The Electron browser is deprecated as a test browser…`). Até 04/12/2026 o projeto não escolhia navegador — o Cypress caía no Electron por padrão. Agora o `cypress.config.js` fixa o **Chrome for Testing** em `defaultBrowser`; com o binário instalado, `cypress run`, `cypress open`, `npm run test:e2e`, `test:e2e:record` e o `npx cypress run` do E2E isolado usam o mesmo navegador, local e na CI.

**Versão pinada:** `158.0.8127.107`, constante `CHROME_FOR_TESTING_VERSION` em `scripts/cypress/chrome-for-testing.js`. O Chrome for Testing nunca se auto-atualiza; um bump da constante é uma decisão explícita (a versão vive também na URL do bucket oficial e no caminho do cache, então o download seguinte é o da nova versão).

**Instalação local (obrigatória antes do primeiro run):**

```bash
npm run cypress:install-browser   # baixa, extrai e valida em .cache/chrome-for-testing/<versão>/
node scripts/cypress/install-chrome-for-testing.js --force   # reinstala
```

- O binário fica em `.cache/chrome-for-testing/<versão>/chrome-<plataforma>/` — `.cache` já está no `.gitignore`, nada entra no repositório.
- O script é **idempotente**: se a versão instalada responde `--version` com a versão esperada, não baixa de novo.
- O download é montado numa pasta temporária e só é promovido depois de o próprio executável validar a versão — zip truncado ou cache parcial nunca contam como instalados.
- Plataformas com build publicado: `linux-x64`, `linux-arm64`, `darwin-x64`, `darwin-arm64`, `win32-x64` e `win32-ia32`; qualquer outra falha com mensagem clara.
- Extração usa `unzip` (Linux/macOS) ou `tar` (Windows), ambos presentes por padrão nos ambientes suportados.

**Falha fechada:** sem o binário, o `defaultBrowser` não é declarado e o `setupNodeEvents` do `cypress.config.js` **lança erro** (com o caminho absoluto esperado) orientando a rodar `npm run cypress:install-browser`. Isso é proposital — sem ele o Cypress cairia no Electron (com o aviso de depreciação) ou, em `cypress open`, no primeiro navegador encontrado, escondendo a divergência entre a máquina local e a CI. A checagem **não** acontece no carregamento do módulo porque ferramentas estáticas importam a config: o Knip a lê para localizar os specs no job `coverage-report`, que não instala o navegador (a falha do throw no import foi reproduzida no run `47443609083`). No Cypress, o erro ocorre em `setupNodeEvents`, antes de qualquer navegador de teste abrir. Com o Chrome for Testing instalado, `--browser <nome>` continua sobrepondo o padrão por execução; sem o binário, `cypress run --browser <nome>` também aborta no `setupNodeEvents`.

**Na CI:** o workflow `.github/workflows/e2e.yml` roda `npm run cypress:install-browser` (limitado a 10 min) logo depois do `npm ci`, antes do `node scripts/e2e-isolated.js`. Não há cache de navegador: 208 MB vindos do bucket oficial custam menos que salvar/restaurar ~410 MB extraídos, e o cache do Actions é imutável — um snapshot parcial envenenaria as execuções seguintes. O `timeout-minutes: 25` do job cobre `npm ci` + download + build + suíte.

---

### Scripts no `package.json`

**Localização:** `/package.json`

Os seguintes scripts gerenciam a execução dos testes E2E:

| Script | Comando | Descrição |
|--------|---------|-----------|
| `precypress:run` | `node scripts/warm-routes.js` | Hook de pré-aquecimento executado automaticamente antes de `npm run cypress:run`, **desde que o comando passe pelo npm** (`npm run cypress:run`, `npm run test:e2e`, `npm run test:e2e:record`). Aquece os slugs de teste e os posts publicados do seed (**derivados** de `scripts/seed-posts-data.js`). **Não roda** no E2E isolado: `scripts/e2e-isolated.js` chama `npx cypress run` diretamente e hooks de lifecycle do npm só disparam via `npm run <script>`. |
| `test:e2e` | `npm run cypress:run` | Pré-aquece e executa os testes em modo headless contra o banco de desenvolvimento |
| `test:e2e:isolated` | `node scripts/e2e-isolated.js` | E2E autocontido contra dados reais em **Postgres descartável** (Testcontainers `postgres:15`): container → migrations → seed de 4 posts → build (reaproveita `.next/BUILD_ID` se existir) → `next start` → `cypress run` com propagação de exit code → teardown em `try/finally`. Não depende do banco de desenvolvimento nem do pré-aquecimento. É o comando executado pelo workflow `.github/workflows/e2e.yml` (ver seção abaixo). |
| `test:e2e:record` | `npm run cypress:run -- --record --key "$CYPRESS_RECORD_KEY"` | Pré-aquece e executa com gravação no Cypress Cloud (chave via variável de ambiente) |
| `cypress:open` | `cypress open` | Abre o Cypress no modo interativo (sem pré-aquecimento), com o Chrome for Testing de `defaultBrowser` |
| `cypress:run` | `cypress run` | Pré-aquece e executa os testes em modo headless, com o Chrome for Testing de `defaultBrowser` |
| `cypress:install-browser` | `node scripts/cypress/install-chrome-for-testing.js` | Baixa/valida o Chrome for Testing pinado em `.cache/chrome-for-testing/<versão>/`; obrigatório antes do primeiro run e executado pelo `e2e.yml` |

---

## Execução Isolada (`test:e2e:isolated`)

**Arquivos:** `scripts/e2e-isolated.js`, script npm `test:e2e:isolated` e workflow `.github/workflows/e2e.yml`.

**Por quê:** `npm run cypress:run` depende do banco de desenvolvimento (`.env` → `DATABASE_URL`) para renderizar `/blog`, `/blog/[slug]` e a home — os specs só passam se o banco estiver semeado do jeito certo, e a execução deixa sujeira nele. O orquestrador espelha o padrão que o repo já usa nos testes com banco real (`tests/global-setup.db.js`): PostgreSQL efêmero via Testcontainers.

**Fluxo (tudo dentro de `try/finally`):** sobe o container `postgres:15` (mesma tag do serviço `postgres` do CI e de `tests/global-setup.db.js`, **sem** `.withReuse(true)`) → `scripts/migrate.js` apontado para o container → semeia os posts → reaproveita `.next/BUILD_ID` se existir, senão `npx next build` → `npx next start -p 3000` → espera a app responder HTTP 200 → `npx cypress run` **propagando o exit code** → no `finally`: derruba os processos filhos, `container.stop()` e limpa `cypress/videos/` e `cypress/screenshots/` **apenas em execução local**. Na CI a limpeza é pulada de propósito (`isCI()`: `CI === 'true'` ou `GITHUB_ACTIONS === 'true'`), porque na CI esses diretórios são a evidência de uma falha e o step de upload do `e2e.yml` roda **depois** do script — apagá-los destruiria a única pista de uma reprovação.

**Garantia central:** o `DATABASE_URL` do banco de desenvolvimento **nunca** é passado aos filhos — é sempre sobrescrito com a URL do container (o `dotenv`/`@next/env` não sobrescreve variáveis já presentes no env), então o banco de dev não é referenciado em nenhum momento.

### Seed — 4 posts (decisão registrada)

- **Principal:** `mulher-virtuosa`, com imagem `public/e2e-fixture-mulher-virtuosa.jpg` — usado por `post.cy.js` e `image_zoom.cy.js`.
- **3 de apoio, sem `image_url`:** `components/Features/Blog/BlogSection.js:59` só renderiza o `<Link href="/blog">` sob `{limit && posts.length > limit && ...}` e a home é montada com `limit={3}` (`components/Features/ContentTabs/index.js:22`) — logo o link "ver mais" só aparece com **4+ posts publicados**, e `cypress/e2e/navigation.cy.js:4` depende dele. Com 1 post, esse teste é impossível por construção e a suíte ficaria 24/25. Os 3 sem `image_url` também exercitam o caminho "post sem imagem" (`pages/blog/[slug].js:86` só renderiza o zoom quando `image_url` é truthy).
- **`post-inexistente` NÃO é semeado:** é o caso de 404 que `image_zoom.cy.js:49` usa para provar que a página trata bem a ausência; criá-lo inverteria o sentido do teste.
- **Todos com `published=true`:** `pages/blog/[slug].js:192` filtra por `published = true` e `lib/domain/posts.js:18` marca a listagem como `publishedOnly`, mas o default do schema em `scripts/schemas/posts.json` é `false`.

### O que o E2E isolado não precisa

- **Não usa `warm-routes.js`.** O bug do Turbopack (rotas dinâmicas compiladas preguiçosamente) existe **apenas em `next dev`**; em `next build` tudo é compilado antes — e o E2E roda contra build de produção. O `warmCriticalRoute()` do `e2e-isolated.js` é **diagnóstico de pré-voo** (um fetch que confirma que a app serve o post semeado), não um contorno.
- **Não dispara o hook `precypress:run`** (hooks do npm só rodam via `npm run <script>`; o script chama `npx cypress run` direto).
- **Nenhum spec foi alterado** para fazer a suíte passar.

### Workflow `.github/workflows/e2e.yml` — 4º check

| Campo | Valor |
|-------|-------|
| Gatilhos | `push` em `main` + `workflow_dispatch` — **sem `pull_request`** (decisão deliberada: coletar flakiness real antes de cobrar o E2E em todo PR) |
| Runner / job | Job único, `ubuntu-latest`, `timeout-minutes: 25` |
| Permissões / secrets | `permissions: contents: read`; **nenhum secret** (o run não grava no Cypress Cloud) |
| Passos | checkout → setup-node (24.22.0, cache npm) → `npm ci --no-audit --no-fund` (limitado a 20 min) → `npm run cypress:install-browser` (limitado a 10 min; Chrome for Testing pinado, sem cache de navegador) → `node scripts/e2e-isolated.js` (sem `continue-on-error`) → upload de `cypress/videos` (com `if-no-files-found: warn` — com `video: true` o Cypress sempre gera um vídeo por spec, então diretório vazio é anomalia e precisa aparecer) e de `cypress/screenshots` (mantém `ignore`, pois `screenshotOnRunFailure` só produz arquivo quando um teste reprova), ambos com `if: always()` e `retention-days: 7` |
| Papel | É o **4º check** pretendido para a branch protection, junto de `lint`, `coverage` e `coverage-report` (ver item R de `docs/PENDENCIAS_scripts_testes.md`) |

### Validação (08/10/2026)

**Local:**

- **25 de 25 testes passando, exit code 0** — specs: `blog` 3/3, `home` 4/4, `image_zoom` 12/12, `navigation` 3/3, `post` 3/3.
- **Execução com `.next` reaproveitado: 36,07 s.** **Execução fria, sem `.next` (compilando): 44,50 s.**
- **Zero resíduo:** banco de desenvolvimento com 0 posts antes e depois (nunca referenciado), 0 containers órfãos, 0 processos `next`/`cypress` vivos, porta 3000 livre.
- **Limpeza condicionada à CI (correção):** com `CI=true GITHUB_ACTIONS=true` o log é `🧹 [e2e-isolated] CI detectada — preservando cypress/videos e cypress/screenshots para o upload de artifact.` e os **5 `.mp4` sobrevivem** ao teardown (exit 0, 54,20 s); sem CI o log é `🧹 [e2e-isolated] Removidos 5 artefato(s) não rastreado(s) de cypress/videos/` e restam **0 vídeos** (exit 0).

**Na CI — primeira execução da história do repositório:** run **`37770170647`** (sha `bad320f`, 08/10/2026), workflow `E2E Isolated (Cypress)`, **`conclusion: "success"`**. Tempos por step: `npm ci` **42 s**; **`Run E2E Isolated` 59 s** (contra os 44,50 s medidos localmente — ~33% mais lento, esperado em runner compartilhado); job inteiro **1m56s**, contra o `timeout-minutes: 15`. O gate no mesmo push, run **`37770170612`** (mesmo sha `bad320f`), também terminou verde, com o step `Build Application` em **7 s**. Detalhe do run `37770170647`: ele foi **verde com `artifacts.total_count: 0`** — a limpeza incondicional do script apagava os vídeos antes do upload (corrigido logo em seguida; ver a nota em `/cypress/videos/`).

---

## Arquivos de Suporte

### `/cypress/support/e2e.js`

**Localização:** `cypress/support/e2e.js`

**Propósito:**
Ponto de entrada global de suporte. É processado automaticamente antes de cada arquivo de teste. Atualmente, apenas importa o arquivo de comandos customizados.

**Funcionalidades:**
- Importa `./commands.js` para disponibilizar comandos customizados globalmente.

---

### `/cypress/support/commands.js`

**Localização:** `cypress/support/commands.js`

**Propósito:**
Define comandos customizados reutilizáveis em todos os testes E2E, encapsulando operações repetitivas como manipulação de viewport e interações com o lightbox de imagens.

**Comandos disponíveis:**

| Comando | Parâmetros | Descrição |
|---------|-------------|-----------|
| `cy.viewportMobile()` | — | Altera viewport para 375×667 (iPhone SE) |
| `cy.viewportTablet()` | — | Altera viewport para 768×1024 (iPad) |
| `cy.lightboxShouldBeOpen()` | — | Verifica se o lightbox de imagem está visível |
| `cy.lightboxShouldBeClosed()` | — | Verifica se o lightbox de imagem foi removido do DOM |
| `cy.openLightbox()` | — | Clica no container de zoom e verifica abertura do lightbox |
| `cy.closeLightboxByOverlay()` | — | Fecha o lightbox clicando no overlay e verifica remoção |

> **Removido em 07/12/2026:** `cy.login()` — último comando sem consumidor na suíte e dono das credenciais padrão `admin@caminhar.com` / `senha123` (itens AH-5 e AH-12). Os fluxos que exigem sessão usam login real (`admin_public_sync.cy.js`) ou `cy.intercept` de `/api/customer/auth` (`checkout.cy.js`); manter um login mockado sem consumidor só preservaria credencial morta.

> **Removido em 21/10/2026:** o comando `cy.createPost()` deixou de existir junto com o `POST` público de `/api/posts` — a criação de post passou a ser feita só pelo painel, em `/api/admin/posts` (que exige a permissão `Posts/Artigos`). A rota pública ficou somente leitura.

---

### `/cypress/support/public-home.js`

**Localização:** `cypress/support/public-home.js`

**Propósito:**
Concentra o baseline de interceptações da home usado pelos specs das listagens públicas (`dicas.cy.js`, `music.cy.js`, `video.cy.js`) — item AH-3. Não é auto-carregado: só `cypress/support/e2e.js` é `supportFile`, então cada spec importa as funções explicitamente.

**Exporta:**

| Export | Papel |
|--------|-------|
| `HOME_SETTINGS` | Payload inline de `GET /api/settings` |
| `DICAS_VAZIAS` | Payload padrão de `/api/dicas` com lista vazia (`totalPages: 0`) |
| `stubHomeBaseline(dicasResponse)` | Intercepta as cinco fontes da home: `/api/settings`, `/api/customer/auth`, `/api/dicas*` (alias `@dicas`), `/api/placeholder-image*` (fixture `placeholder.svg`) e `/api/posts*` (fixture `posts.json`, alias `@posts`). `dicasResponse` aceita payload ou resposta de erro (`{ statusCode, body }`), então o spec de Dicas não depende da ordem de registro dos `cy.intercept` |
| `stubMediaHosts()` | Intercepta `open.spotify.com`, `www.youtube.com` e `img.youtube.com` com 204/vazio — o `LazyIframe` de `MusicCard`/`VideoCard` agenda o iframe ao entrar no viewport e usa thumbnail externa do YouTube, então sem isso o spec dependeria de rede |

---

## Dados Mockados (Fixtures)

### `/cypress/fixtures/posts.json`

**Localização:** `cypress/fixtures/posts.json`

**Propósito:**
Payload canônico da listagem de posts no formato v1 da API (`{ success, data, pagination }`) — o mesmo contrato consumido por `components/Features/Blog/BlogSection.js`.

**Conteúdo:** 3 posts sintéticos (`reflexao-fixture-um`, `reflexao-fixture-dois`, `reflexao-fixture-tres`) com `created_at` em ISO e `pagination.total = 3`. Os dois primeiros apontam `image_url` para `/placeholder.svg` (arquivo estático de `public/`); o terceiro **não tem `image_url`**, exercitando o fallback `/api/placeholder-image` do `PostCard`.

**Consumidor:** `cypress/e2e/home.cy.js`, via `cy.intercept('GET', '/api/posts*', { fixture: 'posts.json' })`. Títulos e slugs das asserções saem do próprio fixture (`cy.fixture(...)`), sem cópia no spec.

---

### `/cypress/fixtures/placeholder.svg`

**Localização:** `cypress/fixtures/placeholder.svg`

**Propósito:** resposta estática para `GET /api/placeholder-image*` no spec da home — o endpoint real lê a setting `home_image_url` no banco, e o spec precisa continuar **offline**. É o mesmo SVG de 1×1 px de `public/placeholder.svg`.

**Consumidor:** `cy.intercept('GET', '/api/placeholder-image*', { statusCode: 200, headers: { 'content-type': 'image/svg+xml' }, fixture: 'placeholder.svg' })`.

---

### `/cypress/fixtures/dicas.json`

**Localização:** `cypress/fixtures/dicas.json`

**Propósito:** payload v1 de `/api/dicas` para o spec `dicas.cy.js` — 4 dicas (`content` entre aspas + `name` do autor) e `pagination` com `total: 7` e `totalPages: 2`. Os 4 itens exercitam o modo carrossel (a seção usa carrossel quando há mais de 3 dicas) e o `totalPages: 2` faz o componente `Pagination` aparecer.

**Consumidor:** `cypress/e2e/dicas.cy.js`, via `stubHomeBaseline(fixture)` de `cypress/support/public-home.js`.

---

### `/cypress/fixtures/musicas.json`

**Localização:** `cypress/fixtures/musicas.json`

**Propósito:** payload v1 de `/api/musicas` para o spec `music.cy.js` — 4 músicas; duas com `url_spotify` válida (`open.spotify.com/track/...`) e duas com string vazia, para separar o botão "Ouvir no Spotify" do texto "Prévia indisponível". `pagination.total = 4` alimenta a linha "Mostrando 4 de 4 músicas".

**Consumidor:** `cypress/e2e/music.cy.js`, via `cy.intercept('GET', '/api/musicas*', { fixture: 'musicas.json' })` (o handler inline reescreve o `data` para o cenário de busca).

---

### `/cypress/fixtures/videos.json`

**Localização:** `cypress/fixtures/videos.json`

**Propósito:** payload v1 de `/api/videos` para o spec `video.cy.js` — 3 vídeos, cada um com um formato diferente de URL do YouTube (`watch?v=`, `youtu.be/` e `/embed/`), provando que o link canônico "Assistir no YouTube" é normalizado para `watch?v=` nos três casos; `thumbnail` aponta para `/placeholder.svg`.

**Consumidor:** `cypress/e2e/video.cy.js`, via `cy.intercept('GET', '/api/videos*', ...)` (fixture direto no primeiro cenário e handler com contador no cenário de retry).

---

## Arquivos de Teste (E2E)

### `/cypress/e2e/home.cy.js`

**Localização:** `cypress/e2e/home.cy.js` — 4 cenários

**Propósito:**
Testa a página inicial do site (`/`) **isolada do banco** por `cy.intercept` — nenhuma asserção depende do conteúdo real de settings, posts, dicas ou sessão do visitante.

**Interceptações:** `GET /api/posts` (fixture `posts.json`), `/api/settings` (fixture inline), `/api/dicas` (lista vazia), `/api/customer/auth` (visitante) e `/api/placeholder-image` (fixture `placeholder.svg`).

**Cenários:**
1. Renderiza título (das settings e do `<title>`) e os cards/links do fixture; a seção "Dicas do Dia" some com a lista vazia e o loading não fica preso.
2. Estado de carregamento: `/api/posts` com `delay: 1500` no StaticResponse → "Carregando reflexões..." visível antes dos cards.
3. Erro de settings: `GET /api/settings` 500 → "Configurações temporariamente indisponíveis" + título padrão, **sem** derrubar a listagem (estados independentes).
4. Visitante não autenticado vê o link "Entrar" (`/entrar`).

**Observação:** a página não possui `<nav>`/`<header>` HTML; a navegação é validada por links com `href`.

---

### `/cypress/e2e/blog.cy.js`

**Localização:** `cypress/e2e/blog.cy.js` — 3 cenários

**Propósito:**
Testa a página de listagem do blog (`/blog`), verificando carregamento da página, título e presença de links para posts individuais.

**Cenários:**
1. Carregamento da listagem de posts (`h1` existe)
2. Título da página não vazio
3. Pelo menos 1 link apontando para `/blog/[slug]`

---

### `/cypress/e2e/post.cy.js`

**Localização:** `cypress/e2e/post.cy.js` — 3 cenários

**Propósito:**
Testa a **página** de post individual (`/blog/[slug]`), com `beforeEach` único para o `cy.visit` — título, artigo e botões de compartilhamento. O comportamento do lightbox fica em `image_zoom.cy.js` (item AH-4: as asserções de `image-zoom-container` que existiam aqui eram duplicatas daquele spec).

**Cenários:**
1. Carregamento do post (título + existência de `article`)
2. Exibição do conteúdo textual do post (contém "Provérbios")
3. Exibição dos botões de compartilhamento (Facebook e WhatsApp)

**Slug utilizado:** `mulher-virtuosa` (seed do E2E isolado; no banco de dev precisa existir manualmente — item AH-6)

**Observação:** Sem mock de API — a página é SSR e depende do banco.

---

### `/cypress/e2e/dicas.cy.js`

**Localização:** `cypress/e2e/dicas.cy.js` — 3 cenários

**Propósito:**
Cobre a **apresentação** das "Dicas do Dia" na home sem depender do banco (o fluxo real de publicação continua em `admin_public_sync.cy.js`). Usa `stubHomeBaseline(dicas)` de `cypress/support/public-home.js` para servir `dicas.json` ou uma resposta de erro.

**Cenários:**
1. 4 dicas do fixture: conteúdo entre aspas, nome do autor em `<h3>` (paridade com a hierarquia `h2 → h3` de `Testimonials/index.js` — `DS-12`, sincronizado no commit `606be80e` pós-Run `#294` e travado em [`tests/unit/tests-hygiene/cypress-heading-parity.test.js`](../tests/unit/tests-hygiene/cypress-heading-parity.test.js)), seta "Próxima" (modo carrossel) e paginação (`totalPages = 2`)
2. Lista vazia → a seção não é renderizada e o blog continua íntegro
3. Erro 500 em `/api/dicas` → a seção some, o blog continua renderizado

---

### `/cypress/e2e/music.cy.js`

**Localização:** `cypress/e2e/music.cy.js` — 4 cenários

**Propósito:**
Cobre a aba **Músicas** (`MusicGallery`), isolada por `cy.intercept` de `/api/musicas` — o E2E isolado não semeia a tabela `musicas`, então um spec contra o banco veria apenas o estado vazio.

**Cenários:**
1. Cards do fixture: título, artista, contagem "Mostrando 4 de 4 músicas", botão "Ouvir no Spotify" só para as 2 músicas com URL válida e "Prévia indisponível" nas outras
2. Busca: digitar "esperança" envia `search=esperança` (asserção em `request.query.search`) e filtra os cards
3. Estado vazio ("Nenhuma música encontrada")
4. Erro da API → "Erro ao carregar músicas. Tente novamente."

---

### `/cypress/e2e/video.cy.js`

**Localização:** `cypress/e2e/video.cy.js` — 4 cenários

**Propósito:**
Cobre a aba **Vídeos** (`VideoGallery`), isolada por `cy.intercept` de `/api/videos` — a tabela `videos` também não é semeada no E2E isolado.

**Cenários:**
1. Cards do fixture, contagem "Mostrando 3 de 3 vídeos" e link canônico de watch para os 3 formatos de URL (watch, youtu.be, embed)
2. Busca: digitar "salmo" envia `search=salmo` e filtra os cards
3. Estado vazio ("Nenhum vídeo encontrado")
4. Erro na primeira chamada e sucesso na segunda: "Tentar novamente" dispara novo request e a grade aparece

**Observação:** `cypress/support/public-home.js` também intercepta `open.spotify.com`, `youtube.com` e `img.youtube.com` (o `LazyIframe` agenda o iframe ao entrar no viewport e usa thumbnail externa), mantendo os specs offline e determinísticos.

---

### `/cypress/e2e/navigation.cy.js`

**Localização:** `cypress/e2e/navigation.cy.js` — 3 cenários

**Propósito:**
Testa a navegação entre páginas do site, incluindo transições da home para o blog e para posts individuais, além do acesso à página admin sem autenticação.

**Cenários:**
1. Navegação da home (`/`) para `/blog`
2. Navegação da home para `/blog/[slug]`
3. Acesso à página `/admin` interceptando resposta de autenticação como 401 (não autenticado)

**Observação:** O cenário do admin usa `cy.intercept('GET', '/api/auth/check', ...)` para simular usuário não autenticado, mas apenas verifica que o `body` existe — não valida o comportamento de redirecionamento ou mensagem de erro.

---

### `/cypress/e2e/image_zoom.cy.js`

**Localização:** `cypress/e2e/image_zoom.cy.js` — 12 cenários

**Propósito:**
Testa a funcionalidade de zoom de imagem (lightbox) em páginas de post do blog, organizado em 4 grupos: fluxo principal, casos de borda, responsividade e acessibilidade.

**Slugs utilizados:**
- `mulher-virtuosa` — post real com imagem
- `post-inexistente` — slug fictício que retorna 404

**Grupos de teste:**

| Grupo | Cenários | Descrição |
|-------|----------|-----------|
| Fluxo principal (happy path) | 5 | Exibição do container/thumbnail, abertura do lightbox ao clicar, fechamento via overlay, fechamento via tecla Esc, reabertura após fechar |
| Testes de borda (edge cases) | 3 | Post inexistente (sem container), clique direto na imagem ampliada, múltiplos ciclos de abertura/fechamento |
| Responsividade | 2 | Funcionamento em viewport mobile (375×667) e tablet (768×1024) |
| Acessibilidade | 2 | Atributos ARIA corretos (`role="dialog"`, `aria-modal`, `aria-label`) e gerenciamento de foco |

**Seletores:** Utiliza exclusivamente atributos `data-testid` semânticos (`image-zoom-container`, `image-lightbox`, `image-lightbox-img`, etc.), tornando os testes resistentes a mudanças de estilo/CSS.

**Observação:** O teste de acessibilidade valida que o foco é movido para o lightbox ao abri-lo (gerenciado via `useRef` + `useEffect` + `tabIndex` no componente), e um dos testes de borda valida o comportamento atual da aplicação onde o clique na imagem ampliada fecha o lightbox (sem `stopPropagation`).

---

### `/cypress/e2e/checkout.cy.js`

**Localização:** `cypress/e2e/checkout.cy.js` — 6 cenários

**Propósito:**
Testa a jornada pública de compra interna (Modalidade B — Checkout Transparente) em `/checkout/[id]` e a consulta de pedidos em `/minha-conta`, utilizando `cy.intercept()` para simular a API de sessão do cliente, catálogo de checkout, criação de pedido (PIX, cartão de crédito via tokenização SDK v2 e boleto normalizado), recusa com troca de meio de pagamento e reconciliação ativa.

**Cenários:**
1. Redirecionamento de visitante não autenticado de `/checkout/101` para `/entrar?next=%2Fcheckout%2F101`
2. Carregamento do checkout transparente com endereço padrão preenchido e opções de pagamento (`PIX`, `Cartão de crédito`, `Boleto bancário`)
3. Finalização de pedido via PIX com CPF válido, exibição do código Copia e Cola e reconciliação ativa pelo botão `"Verificar pagamento agora"`
4. Exibição do histórico em `/minha-conta` com aviso de separação (`Venda direta`), card do pedido, badges de status (`Pagamento aprovado`, `Pago`) e `Código de rastreio: Aguardando postagem`
5. Conclusão de compra via cartão de crédito com tokenização via SDK v2 e limpeza automática dos dados sensíveis do cartão do estado do navegador (`ADR-0044`)
6. Exibição de feedback de recusa de cartão permitindo tentar outro meio de pagamento e geração de boleto com URL normalizada (`/sandbox/payments/`, `ADR-0044`)

**Observação:** Usa apenas `cy.intercept()` e seletores semânticos (`#checkout-cep`, `#payer-document`, `role="radiogroup"`), funcionando de forma isolada sem depender de registros extras no seed do `scripts/e2e-isolated.js`. Desde `24/12/2026` (`5.28`), o cenário de pagamento via cartão injeta `window.MP_DEVICE_SESSION_ID` em `onBeforeLoad` e asserta explicitamente o envio do cabeçalho `X-Meli-Session-Id` em `POST /api/checkout`. Desde `29/12/2026`, o spec também intercepta `GET **/v2/security.js*` antes do `cy.visit` devolvendo script que fixa o mesmo ID de teste — o `security.js` real do MP sobrescrevia o stub antes do submit e o cabeçalho saía ausente (diagnóstico H1 pelo harness isolado; correção só no spec, sem tocar em produto; ver [`PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`](PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md) §4.4/§9).

---

### `/cypress/e2e/design_responsive_a11y.cy.js`

**Localização:** `cypress/e2e/design_responsive_a11y.cy.js` — 6 cenários (832 linhas)

**Propósito:**
Executa a validação visual, responsiva nos 4 viewports obrigatórios (`375×812`, `768×1024`, `1024×768`, `1440×900`) mais faixa intermediária `660×800`/`645×800`, navegação/alvos de toque (`≥ 44px`), affordance de links e acessibilidade (`PR-03` / Ciclo 3), integrada ao `npm run test:e2e:isolated` (`.github/workflows/e2e.yml`).

**Cenários:**
1. Home (`/`), cabeçalho público (`a[href="/entrar"]` com altura ≥ 40px), ordem protegida das 5 abas com `"Em Desenvolvimento"` desabilitada, `[role="tablist"][aria-label="Seções principais"]` em `ContentTabs` com navegação por teclado (`ArrowRight`/`End`/`Home`, interceptando `/api/musicas` e `/api/products`) e aba `Produtos Religiosos` sem overflow horizontal nos 4 viewports (com barra de filtros alinhada em linha única no desktop `1440×900`)
2. Artigo público (`/blog/mulher-virtuosa`) acessível nos 4 viewports com `skip-link`, `<main id="main-content">`, hierarquia `h1` → `h2`, alvos de toque `≥ 44px` nos 3 botões de compartilhamento e lightbox de zoom operado por `<button data-testid="image-zoom-container">` + tecla `Esc`
3. Visitante (`/entrar`), `/login?reason=inactivity` e `/404` nos 4 viewports, validando guard `@media (prefers-reduced-motion: reduce)` nas folhas de estilo carregadas, `.modeTabs` (`role="tablist"` + `aria-label="Opções de acesso"`) com navegação por teclado (`ArrowRight`/`Home`/`End`/`ArrowLeft`) e presença de `name` nos inputs de acesso/cadastro (`#customer-email`, `#customer-password`, `#customer-name`, `#customer-phone`), foco duplo em `#customer-email` (`outline` + `box-shadow`), `skip-link` + `<main id="main-content">` em `/entrar` e `/login`, e alvo `≥ 44px` no link de retorno da página 404
4. Painel Administrativo (`/admin`) validando empilhamento vertical de `.statColumns` (`Pagamento` acima de `Andamento`) em `375×812`, navegação por teclado (`roving tabindex`, `ArrowLeft`/`ArrowRight`/`Home`/`End`) nas subabas `#sales-tab-*` em `Gestão de Vendas`, tabela semântica (`table[aria-label="Pedidos Internos"]` + `10` `th[scope="col"]`), modal `"Gerenciar Pedido"` com `<time>`, complemento `Apto 202`, `#modal-tracking-code` com `autoComplete="off"` alinhado a `#modal-order-status` (`paddingLeft < 24px`, sem recuo fantasma de busca), além de fluxo de busca + botão `"Limpar busca"` em `Gestão de Vendas` sem overflow horizontal
5. Visitante (`/minha-conta`): `skip-link` + `<main id="main-content">`, altura `≥ 44px` em botões/links (`Voltar ao site`, `Sair da conta`, `Atualizar status`, `Abrir comprovante/QR no Mercado Pago`) com affordance computada de link (`underline` e cor diferente do `body`), bloco condicional H6 `.accountMethodRow` (`google_linked: true`, `has_password: false`) nos `4` viewports exibindo `.badgeInfo` (`"Conta vinculada ao Google"`) e `.accountMethodHint` sem overflow, e 6 pedidos representativos (`#901`–`#906`) validando `Código de rastreio`, `Data do pedido`, `Data do cancelamento` e `Data do pagamento` nos 4 viewports (`1440/1024/768/375`) mais validação empírica de `.orderDatesRow` em `660×800` e `645×800` (sem overflow, corte do `<time>` nem sobreposição) — `ADR-0059` / `C3-B01` / `C4-M03`
6. Visitante (`/checkout/[id]`): `skip-link` + `<main id="main-content">`, navegação por teclado no `[role="radiogroup"]` (`roving tabindex` + `ArrowRight`/`Home`), `autoComplete` semântico (`postal-code` em `#checkout-cep`) e `aria-describedby` associado em `#payer-document`, alvos `≥ 44px` (`Voltar para Produtos Religiosos`, `Minha Conta`, `Confirmar e Pagar` e, após gerar PIX, `Copiar código PIX`, `Verificar pagamento agora`, `Abrir comprovante/QR no Mercado Pago` — também conferido por `underline` e cor distinta do `body` — e `Acompanhar meu pedido em Minha Conta`) e zero overflow nos 4 viewports — `PR-09` / fechamento `PR-05`

**Observação:** Utiliza `cy.intercept()` para sessão de visitante, catálogo/checkout, verificação auth/stats do `/admin`, pedidos de `/minha-conta` e listagens de `Gestão de Vendas`, mantendo o artigo `/blog/mulher-virtuosa` sobre o post fixture semeado pelo `scripts/e2e-isolated.js`. Suíte completa `npm run test:e2e:isolated` validada localmente em `12/12/2026` (Chrome for Testing 158 + PostgreSQL 15 via Testcontainers): **`12/12` specs / `52/52` cenários aprovados** (`00:34` Cypress). Após a expansão de `design_responsive_a11y.cy.js` em `22/12/2026` e `23/12/2026` (subabas `/admin`, `radiogroup`/checkout, cobertura Ciclo 4 para `ContentTabs`, `/entrar` `.modeTabs` incluindo `#customer-phone` e `.accountMethodRow` H6 em `/minha-conta`), o lint passou via `npx eslint cypress/e2e/design_responsive_a11y.cy.js` (`0` erros/warnings) e `npm run test:e2e:isolated` (PostgreSQL 15 via Testcontainers + `26` migrations + Cypress `16.7.0`) foi reexecutado localmente em `23/12/2026` com **`12/12` specs / `52/52` cenários aprovados** (`00:41` Cypress), incluindo `design_responsive_a11y.cy.js` (`6/6`) nos 4 viewports e `dicas.cy.js` (`3/3`). Na CI, o push do commit `606be80e` passou no workflow `E2E Isolated (Cypress)` (Run `51423112712`, `success`) com `12/12` specs / `52/52` cenários (`00:20`), e o push do commit `0adf3a85` (`2026-12-24T02:12:54Z` / `23/12/2026 BRT`) confirmou o workflow `E2E Isolated (Cypress)` verde no **Run `#300` (ID `51489372294`, `success`)**.

---

### `/cypress/e2e/admin_public_sync.cy.js`

**Localização:** `cypress/e2e/admin_public_sync.cy.js` — 2 cenários (80 linhas)

**Propósito:**
Valida a integração real ponta a ponta entre autenticação administrativa (`/login` → `/admin`), criação e alternância de publicação de dica e reflexo automático no site público (`/` — seção *Dicas do Dia*), sem `cy.intercept()` e sem `Cypress.env()`.

**Cenários:**
1. Redirecionamento de visitante não autenticado em `/admin` para `/login` exibindo os campos `#login-usuario` e `#login-senha`
2. Autenticação real com usuário `admin` semeado por `scripts/e2e-isolated.js`, criação de dica como `Rascunho` (aguardando toast real de persistência), confirmação de ocultação em `/api/dicas` e `/`, publicação via tabela (aguardando toast pós-PUT `'Status alterado com sucesso!'` e confirmação em `/api/dicas` antes de validar em `/` com `cache: 'no-cache'`), validação pública em `Dicas do Dia`, exclusão definitiva (aguardando toast de exclusão) e logout retornando a `/login`

---

### `/cypress/e2e/customer_products_real.cy.js`

**Localização:** `cypress/e2e/customer_products_real.cy.js` — 3 cenários (133 linhas)

**Propósito:**
Valida o catálogo real de `Produtos Religiosos` (modalidades `external` e `internal` semeadas por `scripts/e2e-isolated.js`) e o fluxo completo de cadastro, sessão, desafio `googleNonce` e checkout autenticado do visitante sem `cy.intercept()`.

**Cenários:**
1. Exibição dos produtos `Bíblia de Estudo E2E` (`Loja parceira`) e `Terço São Bento E2E` (`Venda direta`) na aba `#produtos-tab` (com asserções escopadas aos cards `[itemtype="https://schema.org/Product"]`) e aplicação dos filtros reais `#modality-filter-products` e `#category-filter-products` (aguardando habilitação após recarga)
2. Redirecionamento de `/minha-conta` sem sessão para `/entrar`, cadastro real de novo visitante (`Criar conta`), consulta de `/minha-conta`, logout real, reautenticação (`Já tenho conta`) e abertura do checkout interno autenticado (`/checkout/<id>`) para `Terço São Bento E2E`
3. Contrato real do desafio `GET /api/customer/auth?googleNonce=1` (`5.28`, [ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)): cabeçalho `Cache-Control: no-store, private`, emissão do cookie `customerGoogleNonce` (`HttpOnly`, `SameSite=Strict`, `Path=/api/customer/auth`), reutilização determinística com envio explícito do cookie capturado e rotação por `&refreshNonce=1`

---

## Diretórios de Artefatos

### `/cypress/screenshots/`

**Estado atual:** Diretório **não existe** no disco (só é criado quando um teste falha em modo headless) e está **fora do Git** — regra `cypress/screenshots/` no `.gitignore`.

**Propósito:** Diretório onde o Cypress salva screenshots automaticamente quando um teste falha em modo headless. O fato de não existir indica que nunca houve falhas em execuções headless, ou que os testes nunca foram executados em modo headless desde que a pasta foi limpa/criada.

**Nota:** Incluída no `eslint.config.js` na lista de diretórios ignorados (`cypress/screenshots/**`).

---

### `/cypress/videos/`

**Estado atual:** os **5 arquivos `.mp4`** (≈ 2,8 MB) que eram versionados foram **desindexados** (`git rm --cached`) e a pasta passou a estar no `.gitignore` (regra `cypress/videos/`). Motivo: o Cypress deriva nomes determinísticos e **sobrescrevia os arquivos versionados a cada execução**, sujando o `git status`; vídeo de execução é resíduo, não fonte.

**Arquivos gerados a cada execução:**
- `admin_public_sync.cy.js.mp4`
- `blog.cy.js.mp4`
- `checkout.cy.js.mp4`
- `customer_products_real.cy.js.mp4`
- `design_responsive_a11y.cy.js.mp4`
- `home.cy.js.mp4`
- `image_zoom.cy.js.mp4`
- `navigation.cy.js.mp4`
- `post.cy.js.mp4`

**Propósito:** Diretório onde o Cypress salva as gravações em vídeo de cada execução de arquivo de teste (gerado quando `video: true` na configuração). Útil para debug visual de falhas em CI — no `e2e.yml` os vídeos são subidos como artefato mesmo quando o job falha (`if: always()`).

**Nota:** Já incluído no `eslint.config.js` na lista de diretórios ignorados (`cypress/videos/**`). O `scripts/e2e-isolated.js` apaga esse conteúdo no `finally` de cada **execução local**; na CI o conteúdo é **preservado de propósito** (`isCI()`), para o upload de artifact do `e2e.yml`. Essa condição **não existia na versão original**, que apagava os arquivos de forma incondicional — e assim produziu um **run verde sem nenhuma evidência**: o primeiro run de E2E na CI, `37770170647` (sha `bad320f`, 08/10/2026), terminou com `conclusion: "success"` mas `GET /actions/runs/37770170647/artifacts` respondeu **`total_count: 0`** — o teardown destruía a única prova de uma falha e o step de upload passava em silêncio. Por isso o `if-no-files-found` do step de vídeo virou `warn` (com `video: true` o Cypress sempre gera um vídeo por spec, então diretório vazio ali é anomalia).

---

## Métricas Gerais

| Métrica | Valor |
|---------|-------|
| Total de arquivos de teste | 12 |
| Total de cenários (`it`) | 53 |
| Total de grupos de teste (`describe`/`context`) | 16 |
| Total de comandos customizados | 6 |
| Arquivos de suporte | 3 (`commands.js`, `public-home.js`, `e2e.js`) |
| Arquivos de fixture | 5 (`posts.json`, `dicas.json`, `musicas.json`, `videos.json`, `placeholder.svg`) |
| Total de linhas (todos os testes) | 1933 |
| Diretórios de artefatos | 2 (`videos/`, `screenshots/` — gerados por execução e fora do Git) |

---

## Observações Gerais

- **Slugs reais do banco (decisão AH-6):** mantidos em `post.cy.js`, `image_zoom.cy.js` e `design_responsive_a11y.cy.js`. Não existe fixture viável para `/blog/[slug]`: a página é SSR (`getServerSideProps`) e `cy.intercept` não alcança o servidor. O contrato é o seed do E2E isolado — `scripts/e2e-isolated.js` semeia `mulher-virtuosa` com imagem e o `post-inexistente` é o 404 proposital (semeados pelo orquestrador, ver "Execução Isolada"). **Renomear qualquer um exige atualizar o orquestrador e os 3 specs no mesmo passo.** No banco de desenvolvimento esses posts não vêm de `npm run seed:all`: `mulher-virtuosa` precisa existir manualmente, e o pré-aquecimento agora avisa quando ele falta (ver Observações de execução local).
- **Padrão `data-testid`:** Todos os seletores em `image_zoom.cy.js` utilizam atributos `data-testid` semânticos, prática recomendada para resiliência dos testes.
- **Comandos reutilizáveis:** Operações comuns do lightbox foram abstraídas em comandos customizados (`cy.openLightbox()`, `cy.lightboxShouldBeOpen()`, `cy.lightboxShouldBeClosed()`, `cy.closeLightboxByOverlay()`), promovendo reuso e legibilidade.
- **Lint configurado:** O `eslint.config.js` já inclui o `eslint-plugin-cypress` com as regras recomendadas para arquivos `cypress/**/*.js`, e ignora `cypress/videos/**` e `cypress/screenshots/**`.
- **Home isolada por fixtures (AH-8/AH-9):** `home.cy.js` intercepta `/api/posts` (fixture `posts.json`), `/api/settings`, `/api/dicas`, `/api/customer/auth` e `/api/placeholder-image` (fixture `placeholder.svg`), e passa a validar **conteúdo** (título vindo de settings, cards e links do fixture), o **estado de carregamento** (resposta atrasada) e o **erro de settings** (500 → aviso + título padrão). Os demais specs de fluxo (`blog`, `post`, `image_zoom`, `design`, `admin`, `customer_products`) seguem contra o banco.
- **Listagens públicas isoladas (AH-3):** `dicas.cy.js`, `music.cy.js` e `video.cy.js` usam `cypress/support/public-home.js` (baseline da home) + `cy.intercept` das APIs de mídia. Produtos já era coberto por `customer_products_real.cy.js`; Dicas ganhou apresentação própria (o fluxo real de publicação continua em `admin_public_sync.cy.js`). A escolha de fixture em vez de seed está registrada em [ADR-0058](adr/0058-public-listings-tested-by-fixtures-not-seed.md).
- **Paridade estática de headings sem Docker (`OCOR-2026-12-24-01`):** [`tests/unit/tests-hygiene/cypress-heading-parity.test.js`](../tests/unit/tests-hygiene/cypress-heading-parity.test.js) (`13` testes em `@jest-environment node`) verifica no Jest as `37` referências literais de headings (`35` chamadas `cy.get`/`cy.contains` + `2` constantes `CARD_TITLE`) em `10` specs de `cypress/e2e/*.cy.js` contra os componentes/páginas JSX públicos reais, impedindo deriva silenciosa de tags como `h4 → h3` mesmo quando o daemon Docker local está parado (reforçado em [`AGENTS.md`](../AGENTS.md) §7.2). Em `24/12/2026` (`5.28`), as ampliações de `checkout.cy.js` (`X-Meli-Session-Id`) e `customer_products_real.cy.js` (`googleNonce`/`refreshNonce`) foram validadas localmente via ESLint e `cypress-heading-parity.test.js`, aguardando execução em container no CI (`.github/workflows/e2e.yml`) por daemon Docker local parado.
- **Sem dependências de plugins:** O arquivo de configuração não registra plugins ou tarefas customizadas no `setupNodeEvents`.
- **Sem code coverage de E2E (decisão AH-10, [ADR-0057](adr/0057-no-e2e-code-coverage-in-cypress.md)):** a cobertura continua medida só no Jest (pisos por diretório em `jest.config.js`). Instrumentar o build de produção que o E2E isolado usa exigiria `babel-plugin-istanbul`/`@cypress/code-coverage`, desligaria o SWC e mudaria o artefato testado — custo alto para duplicar o que o Jest já cobre.
- **Pendências da suíte:** o item **AH** de [`docs/PENDENCIAS_scripts_testes.md`](PENDENCIAS_scripts_testes.md) está fechado — 3 (listagens públicas) e 4 (duplicidade `post` × `image_zoom`) resolvidos em 08/12/2026.
- **Execução local:** instale o navegador uma vez com `npm run cypress:install-browser` (ver "Navegador padrão — Chrome for Testing"). Depois, `npm run test:e2e` (ou `npm run cypress:run`) contra o banco de desenvolvimento, com pré-aquecimento pelo hook `precypress:run`, ou `npm run cypress:open` para o modo interativo. Alternativa **isolada**: `npm run test:e2e:isolated`, que sobe seu próprio Postgres descartável e não depende do estado do banco de dev (ver seção "Execução Isolada"). A fase 5 do pré-aquecimento verifica os slugs de teste e os posts publicados do seed: **404 SSR de post do seed reprova** o script (exit 1, com instrução para rodar `npm run seed:all`, idempotente), **404 de slug de teste apenas avisa** (a fixture não faz parte do seed de desenvolvimento — `mulher-virtuosa`, por exemplo, é semeado pelo E2E isolado) e só `post-inexistente` é 404 esperado.
- **Execução no CI:** o E2E **entrou no pipeline** em 08/10/2026 pelo workflow dedicado `.github/workflows/e2e.yml` (job único, `timeout-minutes: 25`, `permissions: contents: read`, nenhum secret), que instala o Chrome for Testing, roda `node scripts/e2e-isolated.js` em `push` para `main` e via `workflow_dispatch` — **sem `pull_request`**, decisão deliberada de coletar flakiness real antes de cobrar o E2E em toda abertura de PR. É o **4º check** pretendido para a branch protection (junto de `lint`, `coverage` e `coverage-report`). O gate de cobertura (`.github/workflows/test-coverage.yml`) continua **sem** E2E: roda apenas `npm run lint`, a suíte Jest (`npx jest --ci --coverage`), `actionlint` e `knip` — e dispara em `pull_request`, em `push` para `main` e via `workflow_dispatch` (o histórico de **0 runs** era o estado até 07/10/2026, enquanto o gatilho era somente `pull_request` e o projeto fazia push direto na `main`).