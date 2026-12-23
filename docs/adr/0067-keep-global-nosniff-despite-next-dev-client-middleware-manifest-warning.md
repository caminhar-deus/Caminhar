# ADR-0067: Manter `X-Content-Type-Options: nosniff` global apesar do aviso de dev do Next.js (`_clientMiddlewareManifest.js`)

- **Status:** Aceito
- **Data:** 2026-12-23
- **Decisores:** dono do projeto
- **Relacionados:** [ADR-0047](0047-api-hardening-auth-refresh-uploads-rate-limit-and-cors.md), [`../../next.config.js`](../../next.config.js), [`../../tests/unit/next.config.test.js`](../../tests/unit/next.config.test.js), [`../../docs/melhoria_design.md`](../../docs/melhoria_design.md) (§6.9)

## Contexto

Em `23/12/2026`, durante a investigação de avisos observados em `npm run dev`, o console do navegador registrou o bloqueio de `/_next/static/development/_clientMiddlewareManifest.js` por MIME type: o servidor responde `Content-Type: application/json; charset=utf-8` e o header global `X-Content-Type-Options: nosniff` de `next.config.js:78` impede a execução do recurso como `<script>`.

O comportamento foi reproduzido ao vivo no Next.js `16.5.3`: a requisição devolve HTTP `200` com `Content-Type: application/json; charset=utf-8` e `X-Content-Type-Options: nosniff`; o HTML de `/` e `/404` contém `<script src="/_next/static/development/_clientMiddlewareManifest.js" defer="">`; e o corpo JSON traz os matchers de `proxy.js` (incluindo `/api/auth/login`).

A causa raiz está no próprio Next.js em modo de desenvolvimento:

- `node_modules/next/dist/server/lib/router-utils/setup-dev-bundler.js:1127-1130` registra como caminhos virtuais de dev `/.../_devMiddlewareManifest.json` e `/.../_clientMiddlewareManifest.js` (`node_modules/next/dist/shared/lib/constants.js:372-374`), e `:1144-1152` responde **a ambos** com `JSON_CONTENT_TYPE_HEADER` (`application/json; charset=utf-8`, `node_modules/next/dist/lib/constants.js:265`).
- `node_modules/next/dist/pages/_document.js:160-185` emite os `.js` listados em `buildManifest.lowPriorityFiles` como `<script src>`.

O bloqueio é inerte em desenvolvimento: `node_modules/next/dist/client/page-loader.js:79-99` (ramo de dev, `fetch` em `:87`) busca diretamente `/_next/static/${buildId}/_devMiddlewareManifest.json` e faz `res.json()`; em produção o manifesto é JavaScript real (`self.__MIDDLEWARE_MATCHERS = ...`, `node_modules/next/dist/build/index.js:1741`) e servido como script, e `page-loader.js:57-78` lê `window.__MIDDLEWARE_MATCHERS`. O `<script>` recusado em dev é, portanto, um artefato redundante do servidor de desenvolvimento — não há perda funcional.

`X-Content-Type-Options: nosniff` é um header global de segurança aplicado a `/(.*)` em `next.config.js:78` e protege toda a origem, inclusive `/uploads/*` e `/api/uploads/*`. O arquivo integra as âncoras do canário do bench (`scripts/bench/ground-truth.js:192-193` e `scripts/bench/orchestrator/gabarito.md:104-107`, que citam `next.config.js:78`, `:102-107` e `:108-113`).

## Decisão

Manter `X-Content-Type-Options: nosniff` global em `next.config.js:78`, sem abrir exceção para `/_next/*` e sem comentário/edição no arquivo que desloque as linhas-âncora do canário do bench. O aviso de console em `next dev` é aceito como comportamento lateral conhecido do Next.js `16.5.3`, sem relação com alterações da aplicação.

Para evitar que uma futura tentativa de silenciar o aviso introduza exceção ou sobrescrita, `tests/unit/next.config.test.js` ganha uma guarda que exige:

- que a única regra de `headers()` que declara `X-Content-Type-Options` seja `/(.*)`; e
- que o valor declarado seja exatamente `nosniff` (comparação da chave sem diferenciar caixa).

O mecanismo fica documentado em `docs/melhoria_design.md` (§6.9, fechamento do Ciclo 4).

## Alternativas consideradas

- **Remover o header `nosniff` global:** descartada; enfraquece a segurança de toda a origem (incluindo `/uploads/*` e respostas de API) apenas para eliminar um aviso inerte de desenvolvimento.
- **Exceção em `next.config.js` para `/_next/*` ou para `/_next/static/development/_clientMiddlewareManifest.js`:** descartada; `/_next/*` também serve assets de produção, e a exceção estreita criar dependência de um caminho interno não contratual do Next.js, além de exigir edição no `next.config.js` vigiado pelo canário do bench.
- **Renomear ou reescrever a tag `<script>` no `pages/_document.js`:** descartada; o caminho é injetado pelo próprio Next.js a partir de `lowPriorityFiles` e a correção pertence ao upstream, não à aplicação.
- **Não criar teste de guarda:** descartada; sem a guarda, a alternativa de exceção em `/_next/*` volta a ser uma regressão silenciosa plausível.

## Consequências

### Positivas

- A proteção global contra MIME sniffing permanece intacta em todas as rotas.
- A causa raiz, a inércia em dev e a decisão ficam registradas, evitando reabertura da investigação a cada aviso de console.
- O canário do bench permanece estável (nenhuma linha de `next.config.js` alterada).

### Negativas e riscos

- O console de `next dev` continua exibindo o aviso de bloqueio de `_clientMiddlewareManifest.js` pelo MIME type.
- Se uma versão futura do Next.js passar a servir `_clientMiddlewareManifest.js` como JavaScript em dev, o aviso desaparece sem ação; a guarda de `nosniff` continua válida.
- A guarda de `tests/unit/next.config.test.js` exige que qualquer novo header `X-Content-Type-Options` seja consolidado na regra global, não duplicado em regras específicas.

## Revisão

Reavaliar ao atualizar o Next.js (especialmente se o handler virtual de `setup-dev-bundler.js` passar a distinguir o `Content-Type` de `_clientMiddlewareManifest.js` em dev) ou se o header global passar a causar bloqueio funcional real em produção ou desenvolvimento.
