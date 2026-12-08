# ADR-0056: Fonte única dos posts do seed e política de 404 do pré-aquecimento

- **Status:** Aceito
- **Data:** 2026-12-07
- **Decisores:** dono do projeto (fechamento do item AG de `docs/PENDENCIAS_scripts_testes.md`)
- **Relacionados:** ADR-0055, `scripts/seed-posts-data.js`, `scripts/seed-posts.js`, `scripts/warm-routes.js`, `scripts/warm-routes-policy.js`, `scripts/e2e-isolated.js`, `tests/unit/scripts/{seed-posts,seed-posts-data,warm-routes-policy}.test.js`

## Contexto

`scripts/warm-routes.js` (hook `precypress:run`, antes de `npm run cypress:run`) mantinha uma **cópia manual** de seis slugs "do seed", enquanto `scripts/seed-posts.js` inseria oito posts, sete publicados. A cópia já tinha divergido: o post `o-caminho-da-fe` era publicado pelo seed e nunca era pré-aquecido.

A fase 5 do script classificava **todo** 404 SSR `notFound` como `skip` esperado. Um slug de seed ausente do banco — seed antigo, post renomeado ou despublicado —, então, não reprovava nada: o script aquecia `/blog/<slug>` inexistente e saía `0`, e o Cypress compilava a rota dinâmica real sob demanda (falha por timeout de compilação, não por defeito de página).

A fonte correta **não** é o seed do E2E isolado (`scripts/e2e-isolated.js`, quatro posts de apoio): aquele fluxo roda `npx cypress run` direto contra build de produção e não chama o warm-up (ver `docs/PROJECT_cypress.md`). O hook `precypress:run` aquece o **banco de desenvolvimento**, cuja fonte é `scripts/seed-posts.js`.

## Decisão

1. `scripts/seed-posts-data.js` passa a ser a **fonte única** dos posts do seed: `SEED_POSTS`, `getPublishedSeedSlugs()` e `PUBLISHED_SEED_SLUGS`. Módulo puro — sem `loadEnv`, sem pool, sem efeito no import.
2. `scripts/seed-posts.js` deriva o `INSERT` dessa lista, em **um único statement parametrizado** (48 placeholders), com `ON CONFLICT (slug) DO NOTHING` preservado e nenhum valor interpolado em SQL. O uso como CLI segue o padrão do projeto: `main()` exportada e guarda `process.argv[1].endsWith('seed-posts.js')` **sem** `await` (top-level await é `SyntaxError` no arquivo compilado como CommonJS pelo Babel do Jest).
3. `scripts/warm-routes.js` importa `PUBLISHED_SEED_SLUGS` no lugar da cópia. `TEST_SLUGS` (`mulher-virtuosa`, `post-inexistente`) continua fixo porque é contrato dos specs `cypress/e2e/post.cy.js` e `image_zoom.cy.js`, não lista de seed; `--slugs=` continua sobrescrevendo apenas ele.
4. `scripts/warm-routes-policy.js` concentra os detectores de 404 e `classifySlugResponse()`, com `EXPECTED_MISSING_SLUGS = ['post-inexistente']`. A fase 5 verifica `TEST_SLUGS ∪ SEED_SLUGS` e **reprova** (exit `1`) o 404 SSR de um post **do seed**, com mensagem apontando `npm run seed:all`. 404 SSR de **slug de teste** apenas avisa: a fixture não pertence ao seed de desenvolvimento (`mulher-virtuosa` é semeado pelo E2E isolado) e reprovar ali bloquearia a suíte inteira por um problema que a própria spec reporta.

## Alternativas consideradas

- **Manter a lista duplicada e sincronizar na mão:** era o estado anterior e já havia divergido (faltava `o-caminho-da-fe`).
- **Derivar do banco em tempo de execução** (`SELECT slug FROM posts WHERE published`): exigiria credencial de banco no warm-up, que hoje só conversa HTTP com o servidor; e o objetivo é pré-aquecer justamente o que o seed garante.
- **Derivar do seed do E2E isolado:** descartada por fato — aquele fluxo não roda o warm-up (build de produção, `npx cypress run` direto) e usa outra lista de apoio.
- **Manter todo 404 SSR como `skip`:** preservaria o falso verde que motivou o item.

## Consequências

### Positivas

- Incluir, renomear ou despublicar um post do seed propaga para o `INSERT` e para o warm-up no mesmo passo, sem segunda cópia.
- Slug de seed ausente reprova o pré-aquecimento com mensagem acionável, em vez de sair `0`; fixture de spec ausente avisa sem bloquear.
- Detectores e regra de 404 são testáveis sem subir Next.js — necessário porque `scripts/warm-routes.js` usa `import.meta.url`, que o Jest em CommonJS não importa.

### Negativas e riscos

- Banco de desenvolvimento semeado com versão antiga do seed passa a **falhar** `precypress:run` até `npm run seed:all` (idempotente) completar os posts. É o comportamento desejado, mas é mudança de exit code de um hook.
- `EXPECTED_MISSING_SLUGS` é lista explícita: um spec novo que dependa de outro slug 404 precisa ser adicionado ali, senão o warm-up reprova.

## Revisão

Reavaliar se o warm-up passar a rodar contra o E2E isolado ou se os specs deixarem de depender de `mulher-virtuosa`/`post-inexistente`.
