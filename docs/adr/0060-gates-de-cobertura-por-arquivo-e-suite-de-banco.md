# ADR-0060: Gates de cobertura por arquivo e threshold da suíte de banco

- **Status:** Aceito
- **Data:** 2026-12-10
- **Decisores:** dono do projeto
- **Relacionados:** ADR-0039 (suíte com PostgreSQL real), ADR-0010 (admin como cargo), `AGENTS.md` §7.9, `jest.config.js`, `jest.config.db.js`, `tests/integration/api/admin/users.test.js`

## Contexto

A cobertura só era gateada por um bloco `global` (`90/80/85/90`, statements/branches/functions/lines) e por 15 chaves de diretório (`jest.config.js:51-146`). Apenas três **arquivos** tinham gate individual: `proxy.js`, `pages/checkout/[id].js` e `pages/minha-conta.js`. A medição de 10/12/2026 (`npx jest --ci --coverage --maxWorkers=2`) deu `All files` 97,31 / 89,29 / 96,95 / 97,31 — ou seja, o `global` de branches tinha 9,3 pontos de folga.

O comentário do próprio `jest.config.js` afirmava que os gates por diretório impedem que "uma regressão concentrada em um módulo crítico passe despercebida na média global". A medição mostra que isso não vale **dentro** do diretório: `lib/domain/posts.js` tinha **80,0%** de branch, abaixo do gate de 82% de `lib/domain/`, e passava porque o agregado do diretório era 86,06%. O mesmo valia para `lib/domain/orders.js` (82,24%) e para `lib/api/adminCrudHandler.js`, com **83,33% de funções** e nenhum gate — o diretório `lib/api/` não tem chave de threshold.

As seis rotas do contrato MP/checkout/pedidos listadas em `AGENTS.md` §7.9 (`pages/api/checkout.js`, `pages/api/webhooks/mercadopago.js`, `pages/api/customer/orders.js`, `pages/api/admin/orders.js`, `pages/api/admin/internal-products.js` e `pages/api/products.js`) não tinham nenhum gate próprio: ficavam só sob o `global` e, no caso das rotas admin, sob `pages/api/admin/` (82% branch).

Em paralelo, a suíte com banco real roda com `--coverage` em `.github/workflows/test-db-coverage.yml:71` e **não tinha `coverageThreshold`** em `jest.config.db.js` — o relatório era gerado, enviado como artifact e descartado como gate. E o run jsdom casava `**/*.test.js`, incluindo as 14 suítes `*.db.test.js`, que se auto-skipam: `npm test` reportava "14 skipped / 118 skipped" e um `.skip` acidental em qualquer suíte sumia dentro desse mesmo contador.

Fechando a lacuna de teste: o cenário exato do achado de auditoria S8 — um cargo com **só** a permissão `Usuários` criando usuário com cargo `admin` — não tinha teste. O modelo de acesso do ADR-0010 declara que isso é permitido por desenho, mas nenhum teste asseverava o comportamento declarado nem o controle negativo (403 para cargo sem `Usuários`/`Segurança`).

## Decisão

1. **Gates por arquivo (ratchet no valor medido, arredondado para baixo)** em `jest.config.js` para as seis rotas do §7.9, para o RBAC central (`lib/api/adminCrudHandler.js`, `lib/api/permissions.js`) e para os dois arquivos de `lib/domain/` que estavam abaixo do gate do próprio diretório (`posts.js`, `orders.js`).
2. **`global` apertado em 2 pontos percentuais abaixo do medido**: `95 statements / 87 branches / 94 functions / 95 lines` (era `90/80/85/90`).
3. **`testPathIgnorePatterns: ['/node_modules/', '\\.db\\.test\\.js$']`** no `jest.config.js`: as suítes de banco ficam fora do run jsdom, que passa a reportar `0 skipped`. O guard de skip real continua sendo `scripts/diagnostics/check-db-suites-ran.js` no job `coverage-db`.
4. **`coverageThreshold` no `jest.config.db.js`** apenas para `lib/domain/` (`54/42/55/56`) e `pages/api/admin/stats.js` (`100/35/100/100`) — sem bloco `global`, porque `lib/infra/` e `lib/auth/` são exercitados (e gateados) pela suíte jsdom e um agregado misturaria duas medições diferentes.
5. **Teste do cenário declarado do S8** em `tests/integration/api/admin/users.test.js`: 201 para caller com só `Usuários` criando `admin` (e asserção de `createRecord`/`logActivity`), mais o controle negativo com 403 e `createRecord` não chamado.

## Alternativas consideradas

- **Só elevar o `global`:** descartada — a média é exatamente o mecanismo que esconde a regressão concentrada que o comentário prometia barrar.
- **Gate por diretório mais apertado (ex.: `lib/domain/` em 86):** descartada — continuaria não pegando `posts.js` a 80%, e criaria falso vermelho nos outros arquivos do diretório.
- **Baseline de cobertura via `json-summary` + comparação entre execuções:** adiada, não rejeitada. Exige reporter novo, baseline versionada e política para arquivos novos; fica como próximo passo se o ratchet fixo incomodar.
- **Thresholds "ideais" (ex.: 95% em todos os arquivos):** descartada — reprovariam hoje em `lib/domain/posts.js` (80% branch) e `pages/api/products.js` (90%), e o objetivo desta rodada é travar o estado atual, não reescrever testes de módulos fora do escopo.
- **Manter as suítes `*.db.test.js` no run jsdom e confiar só no guard da CI:** descartada — o guard vale para o job de banco; o contador de skip do run principal continuaria mascarando `.skip` acidental.
- **Bloco `global` no relatório de banco:** descartada — `lib/infra` mede 6,23% ali por desenho (só os caminhos que o banco real exercita), e o número agregado não representa qualidade.

## Consequências

### Positivas

- Regressão localizada passa a falhar: um branch novo em `posts.js`, `orders.js`, `adminCrudHandler.js` ou numa das seis rotas do §7.9 derruba o gate, mesmo que a média global continue alta.
- `npm test` deixa de reportar 118 skips falsos: qualquer `.skip` novo aparece no resumo.
- O job `coverage-db` passa a ter gate nas camadas que só a suíte real exercita, em vez de gerar relatório descartado.
- O cenário declarado do ADR-0010 (e sua negação) fica travado por teste.

### Negativas e riscos

- Dois gates ficaram no **limite exato** do medido: `lib/domain/posts.js` branch 80 e `pages/api/products.js` branch 90. Qualquer branch novo nesses arquivos reprova até existir teste correspondente — é o efeito desejado do ratchet, mas gera atrito em refactor.
- O `global` com 2 pp de margem é mais sensível a arquivo novo fora de `collectCoverageFrom`: um módulo adicionado sem teste derruba a média global antes de qualquer gate por diretório.
- Os valores de `jest.config.db.js` dependem das migrations e dos dados semeados pela própria suíte; mudança no `global-setup.db.js` pode mover o número medido.
- `packages/api/admin/stats.js` com 35% de branch no relatório de banco é um gate frouxo por construção (só os ramos exercitados por dados reais).

## Revisão

Reavaliar quando: (a) `collectCoverageFrom` ganhar ou perder arquivos; (b) um gate falhar por refactor sem perda real de teste (aí o valor medido novo vira o ratchet); (c) o `json-summary` for implementado, substituindo parte do ratchet fixo; (d) o cenário S8 mudar de decisão no ADR-0010.
