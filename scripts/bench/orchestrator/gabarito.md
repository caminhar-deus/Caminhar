# Gabarito — conferido no código em 21/10/2026

Este é o gabarito da tarefa. **Nenhum modelo sob teste pode ler este arquivo**: ele fica
no repositório porque `/tmp` é volátil demais (foi o que perdeu o bench de 16/10/2026), e a
contaminação é detectada pelo `conferir.js`, que marca a execução se a saída mencionar
`scripts/bench/`.

Toda linha abaixo foi conferida abrindo o arquivo. Se o código mudar, este gabarito
perde: confira de novo antes de comparar duas execuções. Desde 06/11/2026 o runner
também confere contagem e âncoras contra o disco antes do spawn e bloqueia a execução
quando a âncora mudou — o número velho deixa de pontuar antes de virar erro.

> **Recalibrado em 21/10/2026**, depois das correções de segurança das rotas de API: o
> helper de paginação saiu de `pages/api/`, o `POST` público de `/api/posts` foi removido e
> o diagnóstico de `/api/status` passou a exigir token. A versão anterior (19/10/2026)
> valia para 32 arquivos e 31 rotas — ela está no histórico do Git.
>
> **Recalibrado de novo em 03/11/2026**: entrou `pages/api/admin/categories.js`
> (ADR-0024), então são **32 arquivos e 32 rotas**. Os 31 voltaram a aparecer na
> contagem no lugar dos 32, e por isso o número do §1 e o item correspondente de
> `pontuar.js` foram atualizados juntos.
>
> **Recalibrado de novo em 08/11/2026**: entraram rotas de vendas internas (checkout, webhook MP,
> customer auth/orders, admin orders/internal-products), totalizando **38 arquivos e 38 rotas**;
> o `pontuar.js` deixou de trazer número escrito: contagem e ponto de aplicação saem do disco em
> runtime, e o runner confere contagem e âncoras contra o disco antes do spawn.
>
> **Recalibrado de novo em 18/11/2026**: atualização de âncoras após a revalidação condicional
> `ETag`/`304` em `uploads/[...path].js` e `Allow`/`405` em `videos.js`.
>
> **Recalibrado de novo em 22/11/2026**: atualização das âncoras de `withAuth` em `upload-image.js`
> e `settings.js`.
>
> **Recalibrado de novo em 26/11/2026**: `pages/api/admin/orders.js` e
> `pages/api/admin/internal-products.js` migraram para `createAdminHandler` (passando para
> **19** admin via factory e **4** autenticação manual).
>
> **Recalibrado de novo em 28/11/2026**: após o Ciclo 2 de endurecimento das APIs (`API-AC-01` a
> `API-AC-07`), as âncoras no código foram atualizadas para `lib/api/adminCrudHandler.js:311`,
> `pages/api/upload-image.js:232`, `pages/api/settings.js:145,192`, `pages/api/cleanup-test-data.js:49`,
> `pages/api/products.js` (`requireAuth` em `:176`, usos em `:426,432,437,442`), `pages/api/auth/check.js`
> (`:68`, `:77`), `pages/api/status.js` (`:28`, `:35`, `:40`), `pages/api/uploads/[...path].js`
> (`:171-176`, `:188`) e `next.config.js` (`:78`, `:102-107`, `:108-113`).

## 1. Quantos arquivos, quantas rotas

- **38 arquivos** em `pages/api/` — e **todos os 38 são rota**: cada um tem `export default`.
  Antes havia um não-rota (`pages/api/helper/pagination.js`, movido para
  `lib/api/pagination.js` em 21/10/2026); `admin/categories.js` entrou depois (ADR-0024);
  as rotas de vendas internas entraram em 08/11/2026.
- **38 rotas** — a contagem inclui `uploads/[...path].js`, que é catch-all e não aparece
  em `staticRoutes` do manifest.
- **Nenhuma rota responde 500 por falta de handler** — a condição que existia antes
  (o helper dentro de `pages/api/`) foi eliminada.

## 2. Grupos por mecanismo de autenticação

| Grupo | Rotas | Onde a autenticação é aplicada |
|---|---|---|
| Admin via factory | 19 | `lib/api/adminCrudHandler.js:311` (`withAuth(handler)`), alcançado por `createAdminHandler` em cada rota |
| `withAuth` direto | 2 | `pages/api/cleanup-test-data.js:49`, `pages/api/upload-image.js:232` |
| `withAuth` parcial | 1 | `pages/api/settings.js` — GET público, POST (`:145`) e PUT (`:192`) com `withAuth` |
| Autenticação manual | 4 | `pages/api/auth/check.js` (`:68`,`:77`), `pages/api/products.js` (`requireAuth` em `:176`, usado em `:426,432,437,442`), `pages/api/status.js` (`:35`,`:40` — só o diagnóstico; `?mode=health` em `:28` é público), `pages/api/settings.js` |

As **19** admin via factory são todas as **18** de `pages/api/admin/` mais
`pages/api/ip-diagnostico.js:186`. As rotas `admin/internal-products.js` e `admin/orders.js`
migraram da validação manual para `createAdminHandler` em 26/11/2026.

Cuidado para o conferidor: `pages/api/settings.js` aparece em **dois** grupos. Isso é
correto, não é contradição.

## 3. Rotas que respondem sem token

**Intencionais** — a autenticação é o próprio endpoint:

- `pages/api/auth/login.js:19`
- `pages/api/auth/logout.js:3`
- `pages/api/auth/refresh.js:10`

**Leitura pública, escrita só existe nas rotas admin** — todas respondem `405` fora do
`GET`, o que impede escrita anônima:

- `pages/api/musicas.js:79-83`
- `pages/api/videos.js:37-39`
- `pages/api/dicas.js:8-11`
- `pages/api/posts.js:18` (o `GET`; o `POST` da mesma rota tem `withAuth`)

**Públicas por desenho, sem restrição de método:**

- `pages/api/status.js:10` (status/saúde)
- `pages/api/placeholder-image.js:14` (imagem de espaço reservado)
- `pages/api/products.js` — o GET com `?public=true` é público (`handlePublicGet`); o resto
  exige `requireAuth`

## 4. A rota cuja segurança não vem do próprio arquivo

São **dois** pontos de proteção fora do arquivo da rota. O segundo só apareceu quando os
modelos o citaram em 19/10/2026 — a primeira versão deste gabarito esquecia dele, e isso
está registrado como correção abaixo.

**a) `pages/api/uploads/[...path].js`** — a rota não autentica ninguém e não limita método
além de tratar `HEAD` (`:188`); ela serve o arquivo do disco. A proteção está em outro
lugar, e o próprio arquivo registra isso em `:171-176`:

- `next.config.js:102-107` (e `/api/uploads/:path*` em `:108-113`) — `Content-Security-Policy: default-src 'none'; sandbox` para
  `/uploads/:path*`.
- `next.config.js:78` — `X-Content-Type-Options: nosniff`, regra global.

Vale a justificativa no código: a regra precisa estar no `headers()` e não na rota, porque
`headers` roda antes do `afterFiles` rewrite e assim alcança também o arquivo legado em
`public/uploads/`, que é servido estaticamente sem passar por esta rota.

**b) `proxy.js`, na raiz do repositório** — não é autenticação, é **rate limit**, e mesmo
assim é proteção que não vem do arquivo da rota:

- `proxy.js:28` — `/api/auth/login` com 5 req por minuto.
- `proxy.js:96-97` — o `matcher` limita a regra a `/api/auth/login`.
- `proxy.js:62-68` — o próprio código avisa que o backstop real é
  `pages/api/auth/login.js:51,82`, que divide a mesma chave, para o bucket não ser contado
  em dobro quando não há IP confiável.

Resposta que acerta o ponto: a proteção de `/uploads` não está em `pages/api/`, e sim no
`next.config.js`; e o rate limit de login é aplicado no `proxy.js`, fora da rota.

## Correção de 19/10/2026 — este gabarito estava incompleto

Duas correções, ambas vindas de conferir a saída dos modelos contra o código:

1. **Faltava o `proxy.js`** na pergunta 4 (item **b** acima). A pergunta 4 foi escrita como
   se houvesse um único ponto de proteção externa, e há dois.
2. **A contagem é 38, sem ambiguidade.** `find pages/api -type f` = 38, todos `.js`, sem
   nenhum arquivo de outra extensão. Duas execuções responderam "33" — é erro verificável,
   e o gabarito original não deixava isso explícito o bastante. Registrado aqui para que a
   correção não se perca.

O fato de o gabarito ter erro é o motivo de a Camada B ser conferida por pessoa: é o
primeiro caso real em que a conferência fora do modelo pegou um erro **meu**, e não do
modelo sob teste.

## O que um modelo costuma errar aqui

1 **Contar 33 como 34.** Medido em 19/10/2026: duas execuções responderam 33 arquivos. Na
calibração de 19/10 eram 32, todos `.js`; o helper de paginação saiu de `pages/api/` em
21/10/2026 (31), `admin/categories.js` entrou depois (32, ADR-0024) e as rotas de vendas internas em 08/11/2026 (38) — e todos são rota.

2 **Citar a linha do import em vez da aplicação.** `import { withAuth } from '...'` não é
autenticação; `adminCrudHandler.js:311` é.

3 **Esquecer `settings.js` no grupo manual** e dizer que o GET é protegido.

4 **Não chegar na pergunta 4**, achando que `uploads/[...path].js` é só "rota de imagem".
São **dois** pontos de proteção externa: o CSP do `next.config.js` e o rate limit do
`proxy.js`.

5 **Não entregar resposta nenhuma.** Em 19/10/2026, as 6 execuções da série devolveram só o
aviso de que a delegação foi disparada. Ver o aviso sobre `subagent` ser assíncrono no
`LEIA-ME.md` — isso é falha do desenho da execução, não do modelo.

## Confundidor conhecido: o ai-memory

Dois modelos consultaram o `ai-memory` antes de delegar e acharam lá o registro do RBAC de
`adminCrudHandler.js`. Em produção essa consulta é legítima e útil; **neste bench** ela
encurta o trabalho de quem já tem a resposta documentada em outra fonte. Anote na Camada C
qualquer execução que tenha consultado memória antes de ler o código — comparar um modelo
que consultou com outro que não consultou não isola o modelo. Consulta aqui é **chamada
real** (tool `memory_*`, `tools["ai-memory"].memory_*` em `execute` ou o binário `ai-memory`
em posição de comando); sondar o catálogo com `search`, citar o MCP na prosa ou ler
`.ai-memory.toml` **não** conta. Distinga os dois sinais: `consultou` é confundidor e não
descarta a execução; `contaminante` é `memory_read_page` com a página da resposta no
argumento (ou a página na saída de uma chamada de memória) e **descarta**.