# 📦 Análise da Pasta `/utils`

## Visão Geral

> **Atualização pontual (28/12/2026):** novo [`utils/cssClass.js`](../utils/cssClass.js) — leitura segura de classe de CSS Module por **valor** (`typeof styles[key] === 'string'`), descartando chaves herdadas de `Object.prototype` (`constructor`/`toString`/`__proto__`) sem `Object.hasOwn(styles, …)` (que quebraria o mock de teste); consumido pelas indexações dinâmicas de `styles[x]` em `components/UI/` e `components/Layout/` (ver §7). A pasta passa a **9 arquivos**. Anteriores: 27/12/2026 (endurecimento de [`utils/resolve-next.js`](../utils/resolve-next.js) para rejeitar colchetes literais (`[`/`]`) ou codificados (`%5B`/`%5D`) no `pathname` de `?next=`/`?returnUrl=` (preservando colchetes na query string), impedindo `href-interpolation-failed` em rotas dinâmicas do Pages Router. Anteriores: 22/12/2026 (`utils/keyboardNavigation.js` e `utils/customerSessionRefresh.js`, somando **8 arquivos** em `/utils`); 08/12/2026 (`utils/format-order-date.js`, `ADR-0059`).

A pasta `/utils` reunia originalmente **2 arquivos** responsáveis por funcionalidades utilitárias compartilhadas entre os componentes administrativos (`components/Admin/`), ampliando-se posteriormente com utilitários de sessão, redirecionamento, acessibilidade por teclado e formatação de pedidos:

| Arquivo | Localização | Responsabilidade |
|---|---|---|
| `csvExport.js` | `/utils/csvExport.js` | Exportação de dados para CSV no navegador |
| `reorder.js` | `/utils/reorder.js` | Reordenação (Drag & Drop) de itens no Admin |
| `format-order-date.js` | `/utils/format-order-date.js` | Formatação `dd/mm/aaaa - HH:mm:ss` e resolução `{ formatted, iso }` para pedidos em `/minha-conta` |
| `keyboardNavigation.js` | `/utils/keyboardNavigation.js` | Resolução de índice habilitado para navegação WAI-ARIA (`roving tabindex`, setas, `Home`, `End`) |
| `customerSessionRefresh.js` | `/utils/customerSessionRefresh.js` | Tentativa única e segura de renovação da sessão do visitante (`POST /api/customer/auth`) |
| `resolve-next.js` | `/utils/resolve-next.js` | Sanitização e validação fail-closed do destino pós-login (`?next=` / `?returnUrl=`) |
| `cssClass.js` | `/utils/cssClass.js` | Leitura segura de classe de CSS Module por valor (descarta chaves herdadas de `Object.prototype`) para os lookups dinâmicos de `styles[x]` |

---

## Estrutura de Arquivos e Pastas

```text
/utils
├── adminSession.js
├── cssClass.js
├── csvExport.js
├── customerSessionRefresh.js
├── empty-browser-module.js
├── format-order-date.js
├── keyboardNavigation.js
├── reorder.js
└── resolve-next.js
```

---

## 1. `utils/csvExport.js`

### Localização
`/utils/csvExport.js`

### Propósito
Helper compartilhado para exportação de dados para **CSV** no lado do cliente. Centraliza a lógica de geração de arquivo com BOM UTF-8, criação de Blob, link temporário e download automático — eliminando a duplicação dessa rotina entre componentes administrativos.

### Arquivos Acionados/Relacionados
- `/components/Admin/AdminCrudBase.js` — importa e utiliza `exportToCSV`
- `/components/Admin/AdminAudit.js` — importa e utiliza `exportToCSV`
- `/components/Admin/AdminSales.js` — importa e utiliza `exportToCSV`
- `/tests/unit/utils/csvExport.test.js` — testa diretamente geração, escape, validação de colunas, revogação de Blob e proteção no jsdom 31
- `/tests/unit/components/Admin/AdminCrudBase.test.js` — testa exportação via CRUD
- `/tests/unit/components/Admin/AdminAudit.test.js` — testa exportação na auditoria
- `/tests/unit/components/Admin/AdminSales.test.js` — testa exportação na Gestão de Vendas

### Funcionalidades

| Função | Descrição |
|---|---|
| `escapeCSV(val)` | Função interna que escapa valores para o formato CSV, tratando aspas duplas (`"` → `""`), vírgulas e quebras de linha. Valores com caracteres especiais são envolvidos em aspas. |
| `exportToCSV({ data, columns, filename, onEmpty })` | Função principal de exportação. Recebe os dados, a configuração de colunas, o nome base do arquivo e um callback opcional para lista/colunas vazias. |

### Comportamento detalhado de `exportToCSV`

1. **Validação de dados e colunas vazios** — Se `data` estiver vazio/ausente ou se `columns` não for um array não vazio, chama `onEmpty` (se fornecido) e encerra sem criar o arquivo.
2. **Geração de cabeçalhos** — Mapeia `columns[].header` para a primeira linha do CSV.
3. **Processamento das linhas** — Para cada item, extrai o valor pela chave `col.key` e aplica:
   - **Formatador customizado** (`col.format`) — função opcional para formatar o valor (ex.: `Date` → `'dd/mm/aaaa'`).
   - **Formatação de booleanos** — `true` → `'Publicado'`, `false` → `'Rascunho'`.
   - **Tratamento de `null`/`undefined`** — convertidos para string vazia.
   - **Escape CSV** — via `escapeCSV()`.
4. **Geração do arquivo** — Concatena cabeçalhos e linhas com `\n`, cria Blob com prefixo `\uFEFF` (BOM UTF-8) e `type: 'text/csv;charset=utf-8;'` para garantir compatibilidade com Excel.
5. **Download (com guarda jsdom 31)** — Cria elemento `<a>` temporário com atributo `download`, aplica listener `{ once: true }` chamando `event.preventDefault()` quando `navigator.userAgent` corresponde a `jsdom` (evitando erro `Not implemented: navigation to another Document` em testes sem afetar navegadores reais), anexa ao DOM, dispara o clique e remove do DOM.
6. **Liberação de memória** — Chama `URL.revokeObjectURL()` de forma assíncrona (com `setTimeout` de 1000ms), exceto em ambiente de teste onde é síncrono para evitar que timers mantenham o event loop aberto.

### Dependências
- Nenhuma dependência externa. Utiliza apenas APIs nativas do navegador (`Blob`, `URL.createObjectURL`, `URL.revokeObjectURL`, `document`).

### Consumidores

| Consumidor | Localização | Uso |
|---|---|---|
| `AdminCrudBase.js` | `/components/Admin/AdminCrudBase.js` | Exportação genérica de qualquer CRUD com `exportable={true}`, mapeando `columns` recebidas via props e gerando nome de arquivo a partir do `title`. |
| `AdminAudit.js` | `/components/Admin/AdminAudit.js` | Exportação de logs de auditoria com colunas específicas e nome de arquivo com data (`auditoria_export_YYYY-MM-DD`). |
| `AdminSales.js` | `/components/Admin/AdminSales.js` | Exportação CSV dos pedidos internos na subaba Pedidos (`pedidos_vendas_internas.csv`). |

### Cobertura de testes

Cobertura direta e de integração nos consumidores:
- `tests/unit/utils/csvExport.test.js` — valida `data`/`columns` vazias, BOM UTF-8, escape de vírgulas/aspas/quebras (`\n` e `\r\n`), formatadores, booleanos, nulos, atributo `download`, `revokeObjectURL` em `test` vs. `production` e ausência de erro jsdom 31 sem mock de âncora.
- `tests/unit/components/Admin/AdminCrudBase.test.js`, `AdminAudit.test.js` e `AdminSales.test.js` — validam a integração do botão "Exportar CSV" nos fluxos do painel.

---

## 2. `utils/reorder.js`

### Localização
`/utils/reorder.js`

### Propósito
Helper compartilhado para **reordenação (Drag & Drop)** de itens no painel administrativo. Substitui a lógica de `handleReorder` que anteriormente existia duplicada em `AdminMusicas.js`, `AdminPosts.js`, `AdminVideos.js` e `AdminProducts.js`.

### Arquivos Acionados/Relacionados
- `/components/Admin/AdminMusicas.js` — importa e utiliza `handleReorder`
- `/components/Admin/AdminPosts.js` — importa e utiliza `handleReorder`
- `/components/Admin/AdminVideos.js` — importa e utiliza `handleReorder`
- `/components/Admin/AdminProducts.js` — importa e utiliza `handleReorder`
- `/components/Admin/AdminCrudBase.js` — envolve o callback em `handleReorderWithFeedback`
- `/tests/unit/components/Admin/AdminCrudBase.test.js` — testa reversão em caso de falha
- `/tests/unit/components/Admin/AdminMusicas.test.js` — testa integração do D&D
- `/tests/unit/components/Admin/AdminPosts.test.js` — testa integração do D&D
- `/tests/unit/components/Admin/AdminVideos.test.js` — testa integração do D&D
- `/tests/integration/api/admin/musicas.test.js` — valida contrato `{ action: 'reorder', items }`
- `/tests/integration/api/admin/posts.test.js` — valida contrato `{ action: 'reorder', items }`
- `/tests/integration/api/admin/videos.test.js` — valida contrato `{ action: 'reorder', items }`

### Funcionalidades

| Função | Descrição |
|---|---|
| `handleReorder(endpoint, reorderedItems, currentPage = 1, itemsPerPage = 10)` | Envia a nova ordem dos itens para a API via `PUT`, calculando o offset correto com base na paginação atual. |

### Comportamento detalhado de `handleReorder`

1. **Cálculo de offset** — `(currentPage - 1) * itemsPerPage` para que as posições sejam absolutas no banco, mesmo com paginação ativa.
2. **Construção do payload** — Mapeia cada item para `{ id: item.id, position: offset + index }`, preservando a ordem visual do Drag & Drop.
3. **Requisição** — Envia `PUT` para o endpoint informado com header `Content-Type: application/json` e body `{ action: 'reorder', items: [...] }`.
4. **Tratamento de erro** — Lança `Error('Falha ao reordenar')` se a resposta não for `ok`.

### Dependências
- Nenhuma dependência externa. Utiliza apenas `fetch` nativo.

### Consumidores

| Consumidor | Localização | Uso |
|---|---|---|
| `AdminMusicas.js` | `/components/Admin/AdminMusicas.js` | `handleReorder('/api/admin/musicas', items, page, perPage)` |
| `AdminPosts.js` | `/components/Admin/AdminPosts.js` | `handleReorder('/api/admin/posts', items, page, perPage)` |
| `AdminVideos.js` | `/components/Admin/AdminVideos.js` | `handleReorder('/api/admin/videos', items, page, perPage)` |
| `AdminProducts.js` | `/components/Admin/AdminProducts.js` | `handleReorder('/api/products', items, page, perPage)` |

> **Nota:** Todos os consumidores passam o `handleReorder` como callback `onReorder` do `AdminCrudBase`, que por sua vez o envolve em `handleReorderWithFeedback` — responsável por reverter a ordem local em caso de falha e exibir toast de erro.

### Cobertura de testes

Não existem testes unitários diretos para `utils/reorder.js`. A cobertura é **indireta** através de:
- `tests/unit/components/Admin/AdminCrudBase.test.js` — valida comportamento de reversão em caso de falha na reordenação.
- `tests/unit/components/Admin/AdminMusicas.test.js`, `AdminPosts.test.js`, `AdminVideos.test.js` — valida integração do Drag & Drop com a API.
- Testes de API (`tests/integration/api/admin/musicas.test.js`, `posts.test.js`, `videos.test.js`) — validam o contrato `{ action: 'reorder', items: [...] }` no backend.

---

## 3. `utils/format-order-date.js`

### Localização
`/utils/format-order-date.js` (62 linhas)

### Propósito
Centralizar a formatação e resolução de datas/horas dos pedidos internos exibidos na tela pública `Minha Conta` (`/minha-conta`), garantindo padrão brasileiro (`dd/mm/aaaa - HH:mm:ss`, relógio 24h com zero-padding) e atributo `dateTime` ISO-8601 válido para `<time>`.

### Arquivos Acionados/Relacionados
- `/pages/minha-conta.js` — importa e utiliza `resolveOrderDateTime` para `Data do pedido`, `Data do cancelamento` e `Data do pagamento`
- `/tests/unit/utils/format-order-date.test.js` — testa diretamente `formatOrderDateTime` e `resolveOrderDateTime`
- `/tests/unit/pages/minha-conta.test.js` — valida integração das datas na renderização da tela

### Funcionalidades

| Função | Descrição |
|---|---|
| `formatOrderDateTime(value)` | Converte `Date`, string ISO ou timestamp numérico finito para `dd/mm/aaaa - HH:mm:ss` no fuso horário local (relógio 24h); retorna `'-'` para `null`, `undefined`, string vazia, boolean, `NaN`/`Infinity` ou data inválida. |
| `resolveOrderDateTime(value)` | Reaproveita `formatOrderDateTime(value)`; devolve `null` quando inválida/ausente (`'-'`) ou `{ formatted, iso }` com `date.toISOString()` para uso em `<time dateTime={...}>`. |

### Dependências
- Nenhuma dependência externa (`Date` nativo e `String.prototype.padStart`).

### Cobertura de testes
- `tests/unit/utils/format-order-date.test.js` + `tests/unit/pages/minha-conta.test.js` — **100%** Stmts, **100%** Branch, **100%** Funcs e **100%** Lines no Jest (`test:ci`).

---

## 4. `utils/keyboardNavigation.js`

### Localização
`/utils/keyboardNavigation.js`

### Propósito
Centralizar a lógica pura de resolução do próximo índice habilitado para navegação por teclado no padrão WAI-ARIA (`roving tabindex`), evitando duplicação entre grupos `tablist` (públicos e administrativos) e `radiogroup`.

### Função exportada
- `resolveRovingIndex(currentIndex, count, key, { includeVertical = false, isDisabled = null } = {})` — mapeia `ArrowRight`/`ArrowLeft` (e `ArrowUp`/`ArrowDown` quando `includeVertical = true`) com wrap circular e `Home`/`End`, pulando itens onde `isDisabled(index)` é verdadeiro e devolvendo `-1` para teclas não mapeadas, `count <= 0` ou ausência de itens habilitados.

### Consumidores
- `pages/checkout/[id].js` (`radiogroup` de formas de pagamento, `includeVertical: true`)
- `pages/entrar.js` (`tablist` `Já tenho conta` / `Criar conta`)
- `components/Features/ContentTabs/index.js` (`tablist` público principal, pulando `projeto1` desabilitado)
- `pages/admin.js` (subabas `SECURITY_SUBTABS`), `components/Admin/AdminSales.js` (subabas `Pedidos` / `Produtos Internos`), `components/Admin/AdminUsers.js` e `components/Admin/Tools/RateLimitViewer.js`

### Cobertura de testes
- `tests/unit/utils/keyboardNavigation.test.js` — **100%** Stmts/Branch/Funcs/Lines.

---

## 5. `utils/customerSessionRefresh.js`

### Localização
`/utils/customerSessionRefresh.js`

### Propósito
Padronizar a renovação silenciosa única da sessão do visitante via `POST /api/customer/auth` (`{ action: 'refresh' }`) sem propagar mensagens internas de erro `5xx` para a interface.

### Função exportada
- `refreshCustomerSession()` — devolve `{ status: 'refreshed', customer }`, `{ status: 'unauthenticated' }` (HTTP `401` ou `authenticated !== true`) ou `{ status: 'error', message }` (preservando mensagem amigável em `4xx` distintos de `401` e usando mensagem local genérica em `5xx` ou falha de rede).

### Consumidores
- `pages/checkout/[id].js` (`handleCheckoutSubmit` e `verifyOrderStatus` quando recebem HTTP `401`)
- `pages/minha-conta.js` (`loadAccountData` quando `GET /api/customer/orders` retorna HTTP `401`)

### Cobertura de testes
- `tests/unit/utils/customerSessionRefresh.test.js` — **100%** Stmts/Branch/Funcs/Lines.

---

## 6. `utils/resolve-next.js`

### Localização
`/utils/resolve-next.js` (41 linhas)

### Propósito
Sanitizar e validar em modo fail-closed o caminho de retorno pós-login (`next` ou `returnUrl` em `router.query`), evitando *open redirect* e erros de interpolação do Next.js Pages Router (`href-interpolation-failed`).

### Função exportada
- `resolveNext(query, fallback = '/admin')` — aceita strings iniciadas por `/` único (rejeita `//`, `\\`, caracteres de controle, URLs absolutas com esquema e paths onde `resolved.pathname` contenha colchetes literais `[` / `]` ou codificados `%5B` / `%5D`, mantendo colchetes válidos na query string).

### Consumidores
- `pages/login.js` (`fallback = '/admin'`)
- `pages/entrar.js` (`fallback = '/minha-conta'`)

### Cobertura de testes
- `tests/unit/utils/resolve-next.test.js` + `tests/unit/pages/entrar.test.js` — validam `open redirect`, paths vazios/array, preservação de colchetes na query string e rejeição de templates dinâmicos (`/checkout/[id]`, `/checkout/%5Bid%5D`).

---

## 7. `utils/cssClass.js`

### Localização
`/utils/cssClass.js` (15 linhas)

### Propósito
Resolver classes de CSS Modules em lookups dinâmicos (`styles[variant]`, `styles[status]`, …) sem vazar valores herdados de `Object.prototype`: chave-protótipo devolve função/objeto truthy, que escapava de `||`/`filter(Boolean)` e virava classe-lixo stringificada no `className`. A leitura é **por valor** (`typeof styles[key] === 'string'`), não por posse — `Object.hasOwn(styles, key)` descartaria classes legítimas sob o mock de teste (`__mocks__/styleMock.js` expõe só 2 chaves) e proxies de teste. Retorna `''` para chave ausente/não-string/`styles` nulo, encaixando em `filter(Boolean).join(' ')` e em template literals sem imprimir `"undefined"`.

### Função exportada
- `cssClass(styles, key)` — devolve a classe quando o valor resolvido é string; caso contrário, `''`.

### Consumidores
Indexações dinâmicas não prefixadas de `components/UI/` (`BaseCard`, `Button`, `TextArea`, `Input`, `Badge`, `Alert`, `Toast`, `Modal`, `Select`, `Spinner`) e de `components/Layout/` (`Container`, `Sidebar`, `Stack`) — 26 sítios em 13 arquivos (desde 28/12/2026). Chaves com prefixo literal (ex.: `footer${…}`, `gap…`) são imunes por construção e não usam o helper.

### Cobertura de testes
- `tests/unit/utils/cssClass.test.js` — **100%** Stmts/Branch/Funcs/Lines; cobre objeto comum (chaves-protótipo), proxy estilo `String(prop)`, chave própria colidente (`toString: 'x'`) e `styles` nulo/ausente.

---

## Resumo das Relações

```
┌─────────────────────────────────────────────────────────────┐
│                         /utils                              │
│  ┌──────────────────────┐       ┌─────────────────────────┐ │
│  │   csvExport.js       │       │      reorder.js         │ │
│  │   exportToCSV()      │       │   handleReorder()       │ │
│  └──────────┬───────────┘       └────────────┬────────────┘ │
└─────────────┼────────────────────────────────┼──────────────┘
              │                                │
              ▼                                ▼
┌──────────────────────────┐    ┌──────────────────────────────────────┐
│     AdminCrudBase.js     │    │  AdminCrudBase.js (onReorder)        │
│  handleExportCSV()       │    │  handleReorderWithFeedback()         │
│  (exportable=true)       │    │  (reorderable=true)                  │
└──────────────────────────┘    └──────────────┬───────────────────────┘
              │                                │
              ▼                                ▼
┌──────────────────────────┐    ┌──────────────────────────────────────┐
│      AdminAudit.js       │    │  AdminMusicas / AdminPosts /          │
│  (exportação de logs)    │    │  AdminVideos / AdminProducts          │
└──────────────────────────┘    └──────────────────────────────────────┘
```

## Observações Finais

- **Nenhum arquivo irrelevante** foi encontrado na pasta. Os módulos utilitários descritos são utilizados ativamente pelos componentes administrativos e pela página pública `/minha-conta`.
- Os arquivos seguem o padrão **ES Modules** (`import`/`export`) do projeto.
- Não há subpastas dentro de `/utils`.
- `csvExport.js`, `format-order-date.js`, `keyboardNavigation.js`, `customerSessionRefresh.js`, `resolve-next.js` e `cssClass.js` possuem suítes unitárias dedicadas (todas em `tests/unit/utils/`), enquanto `reorder.js` é coberto indiretamente via testes dos consumidores.
- A função `handleReorder` e a função `refreshCustomerSession` são **assíncronas** (`async function`) e retornam `Promise`.
- As funções `exportToCSV`, `formatOrderDateTime`, `resolveOrderDateTime`, `resolveRovingIndex`, `resolveNext` e `cssClass` são síncronas.
