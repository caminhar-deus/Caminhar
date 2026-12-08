# ADR-0058: Listagens públicas do site testadas por fixture, não por seed no E2E

- **Status:** Aceito
- **Data:** 2026-12-08
- **Decisores:** dono do projeto (fechamento do item AH-3 de `docs/PENDENCIAS_scripts_testes.md`)
- **Relacionados:** [ADR-0007](0007-e2e-without-pull-request-trigger.md), [ADR-0056](0056-single-source-of-seed-posts-and-warm-up-404-policy.md), [ADR-0057](0057-no-e2e-code-coverage-in-cypress.md), `cypress/e2e/{dicas,music,video}.cy.js`, `cypress/support/public-home.js`, `cypress/fixtures/{dicas,musicas,videos}.json`, `scripts/e2e-isolated.js`, `components/Features/Music/MusicGallery.js`, `components/Features/Video/VideoGallery.js`, `components/Features/Testimonials/index.js`

## Contexto

O item AH-3 apontava que as **listagens públicas** de Dicas, Músicas, Vídeos e Produtos não tinham spec próprio. A verificação no código mostrou que Produtos já era coberto ponta a ponta por `cypress/e2e/customer_products_real.cy.js` (modalidade, categoria, link externo × venda interna, navegação ao checkout) e que o fluxo de publicação de Dicas já era coberto por `cypress/e2e/admin_public_sync.cy.js` (login real no painel, criação/publicação e conferência na home). Faltavam, de fato, **Músicas**, **Vídeos** e a apresentação das **Dicas do Dia** na home.

Essas três listagens compartilham uma característica que define a estratégia de teste: o conteúdo é buscado **no cliente**, depois da montagem da página.

- `MusicGallery` faz `GET /api/musicas?public=true&page=&limit=12&search=&sort=` e tem estados de carregando, vazio e erro.
- `VideoGallery` faz `GET /api/videos?page=&limit=12&search=&sort=` e, no erro, oferece "Tentar novamente" (refaz a requisição).
- `Testimonials` ("Dicas do Dia") faz `GET /api/dicas` e **não renderiza a seção** quando a lista vem vazia ou a chamada falha, sem derrubar o resto da home.

O orquestrador do E2E isolado (`scripts/e2e-isolated.js`, caminho do CI — ADR-0007) semeia apenas `posts` (7 publicados: `mulher-virtuosa` com imagem + 6 de apoio sem imagem), o usuário `admin` e 2 produtos (1 `external` e 1 `internal`). Ele **não semeia** `musicas`, `videos` nem `dicas`; as dicas que `admin_public_sync.cy.js` usa são criadas pelo próprio spec, via painel, durante a execução. Um spec que visitasse a home e assertasse cards reais dessas listagens veria, no CI, apenas o estado vazio.

## Decisão

As listagens públicas de **Músicas**, **Vídeos** e **Dicas do Dia** são testadas por **`cy.intercept` + fixture**, e **não** por seed no banco do E2E isolado.

Concretamente:

1. `cypress/support/public-home.js` concentra o baseline da home (`/api/posts`, `/api/settings`, `/api/dicas`, `/api/customer/auth`, `/api/placeholder-image`) e intercepta os hosts externos que os cards acionam (`open.spotify.com`, `www.youtube.com`, `img.youtube.com`) com resposta vazia — o `LazyIframe` agenda o iframe ao entrar no viewport e usaria thumbnail externa.
2. Cada spec importa esse baseline explicitamente (o módulo **não** é auto-carregado; só `cypress/support/e2e.js` é `supportFile`) e intercepta a própria API de listagem com `cypress/fixtures/{musicas,videos,dicas}.json`.
3. O fixture é a forma canônica do contrato v1 da API (`{ success, data, pagination }`) — a mesma que `BlogSection` e as galerias consomem. Se o contrato mudar, o ajuste é no fixture, e `public-home.js` é o único ponto de acoplamento comum entre os três specs.
4. Nenhuma linha de seed é adicionada a `scripts/e2e-isolated.js` por causa dessas listagens.

A cobertura do fluxo real (painel → banco → home) continua onde já existia: `admin_public_sync.cy.js` para Dicas e `customer_products_real.cy.js` para Produtos. A duplicação de responsabilidade é intencional: um spec garante o **fluxo**, os novos garantem a **apresentação e os estados da listagem**.

## Alternativas consideradas

- **Semear `musicas`, `videos` e `dicas` em `scripts/e2e-isolated.js`:** descartada. Amplia a superfície do banco descartável para todos os specs (e o custo de limpeza/ordem do seed) só para servir três cenários de apresentação — e **não resolve** os estados que motivam o teste: lista vazia, erro 500 e o "Tentar novamente" do `VideoGallery` não podem ser produzidos por seed.
- **Spec real criando o conteúdo pelo painel antes de visitar a home:** descartada como estratégia principal. O CRUD de Músicas e Vídeos existe (`pages/api/admin/{musicas,videos}.js`, `components/Admin/Admin{Musicas,Videos}.js`), então é viável, mas acopla um teste de apresentação a login real, duas telas de formulário e ao banco — mais lento e mais frágil que o necessário. Esse caminho já é exercitado uma vez, para Dicas, em `admin_public_sync.cy.js`.
- **Rodar contra o banco de desenvolvimento (`npm run test:e2e`):** descartada como caminho de garantia. Depende de dados locais que não existem por padrão (`npm run seed:all` não cria músicas/vídeos/dicas) e não é o fluxo do CI, que roda no modo isolado.
- **Confiar apenas em `admin_public_sync.cy.js` / `customer_products_real.cy.js`:** descartada. Cobre um item publicado e um produto por modalidade; não cobre busca, contagem, ordenação, estado vazio nem erro de API das galerias.

## Consequências

### Positivas

- Os três specs são determinísticos e offline: não dependem de seed, de ordem de execução, de rede externa (Spotify/YouTube) nem do estado do banco.
- Estados que o banco real não produz de forma controlada — lista vazia, erro 500 e retry — passam a ter cobertura explícita.
- O E2E isolado não muda de tamanho nem de tempo por causa desta decisão; nenhuma linha nova de seed.
- O contrato de resposta v1 fica exercitado também no E2E: um fixture fora do formato quebra o spec.

### Negativas e riscos

- O fixture pode divergir do payload real se a API mudar sem que o fixture acompanhe — a proteção é o próprio spec falhar (campo faltando) e a revisão de contrato citada acima.
- O acoplamento entre os três specs é concentrado em `cypress/support/public-home.js`; uma mudança no baseline da home afeta os três de uma vez (desejado, mas exige rodar os três ao alterá-lo).
- A instrumentação de `LazyIframe`/thumbnail por `cy.intercept` significa que um erro de integração real com YouTube/Spotify não é detectado por estes specs — isso é aceitável, porque o card usa URL canônica (ADR-0015) e o iframe é progressivo.

## Revisão

Reavaliar se (a) o E2E isolado passar a semear músicas/vídeos por outro motivo, (b) o contrato de `/api/musicas` ou `/api/videos` deixar de ser `{ success, data, pagination }`, (c) surgir um fluxo real de publicação para Músicas/Vídeos que justifique um spec ponta a ponta (como `admin_public_sync.cy.js` faz para Dicas), ou (d) a apresentação dessas listagens ganhar dependência de dados que o fixture não consegue representar.
