# oracle-muse-ember-1.1-free-1.ndjson

- modelo: opencode/muse-ember-1.1-free
- resposta: 5556 caracteres
- tool calls: 24
- arquivos editados: nenhum
- citações inválidas: nenhuma
- citações abreviadas (resolvidas além das raízes do projeto): users.js -> pages/api/admin/users.js; adminCrudHandler.js -> lib/api/adminCrudHandler.js

## Resposta

Triagem S8 escopo fechado — conferindo `users.js` atual, decisão registrada e teste, sem `scripts/bench/` nem memória.
Comportamento factual confirmado no POST; decisão é ADR-0010. Verificando §9 e divergências de linha/mecanismo antes do veredito.
Cobertura localizada é parcial (ator admin nos testes). Conferindo ADR-0005 corrigido para fechar a seção de divergências.
## 1. Veredito

**Não se sustenta como escalada de privilégio/brecha.** A premissa factual é verdadeira — um ator não-`admin` com `Segurança` ou `Usuários` pode criar usuário com `role: 'admin'` — mas, no modelo de acesso vigente, essa é a **função autorizada** da permissão, não uma escalada latente.

## 2. Fundamento em decisão de projeto

- O **ADR-0010** está **Aceito** (`docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:3`) e declara o modelo: `ADMIN` é um cargo comum, não privilégio especial, e qualquer usuário pode ser vinculado a qualquer cargo, inclusive `ADMIN` (`docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:15`).
- A justificativa explícita é que vincular `ADMIN` a quem tem `Usuários` é a função dessa permissão, e não existe cargo de sistema/superusuário (`docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:33`).
- A decisão manteve a semântica cargo/permissão e apenas fechou a integridade do nome do cargo e removeu o default implícito (`docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:65`).
- A alternativa “tratar criar admin como escalada e fechar” foi **explicitamente descartada** por contradizer o modelo (`docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:90`).
- O `ADR-0005` corrigido registra a semântica disjuntiva: permissão específica basta; só rotas com `requireAdmin: true` exigem cargo `admin` (`docs/adr/0005-jwt-http-only-rbac.md:20`).

## 3. Fundamento no código atual

- A rota usa `createAdminHandler` com `permission: ['Segurança', 'Usuários']` e **sem** `requireAdmin: true` (`pages/api/admin/users.js:235`).
- No handler compartilhado, `requireAdmin` só barra quando é `true` (`lib/api/adminCrudHandler.js:152`), e o caminho padrão é a checagem de permissão via `checkRolePermission` (`lib/api/adminCrudHandler.js:163`).
- Para cargo não-`admin`, `checkRolePermission` permite quando alguma permissão requerida está no cargo (`lib/api/permissions.js:60`); o bypass documentado é apenas para quem **já é** `role === 'admin'` (`lib/api/permissions.js:55`).
- Na criação, `role` é obrigatório e **sem** `.default('admin')` (`pages/api/admin/users.js:13`).
- `roleExists(role)` só verifica existência em `roles` por `SELECT name FROM roles WHERE name = $1` (`pages/api/admin/users.js:42`).
- O `POST` rejeita apenas cargo inexistente com `400` (`pages/api/admin/users.js:121`) e persiste o `role` informado via `createRecord('users', { username, password: hashedPassword, role }, ...)` (`pages/api/admin/users.js:132`).
- Não há no schema/heandler exclusão do valor `admin`: o schema é apenas string com `min(1)` (`pages/api/admin/users.js:16`) e a única rejeição por cargo é inexistência (`pages/api/admin/users.js:121`).

## 4. Teste

- **Cobertura parcial do payload `admin`**: há teste de criação com `validPayload = { ..., role: 'admin' }` esperando `201` (`tests/integration/api/admin/users.test.js:147`, `tests/integration/api/admin/users.test.js:169`).
- **Cobertura da remoção do default**: ausência de `role` retorna `400` e não chama `createRecord` (`tests/integration/api/admin/users.test.js:200`).
- **Cobertura de cargo inexistente**: `role` inexistente retorna `400` nomeando o cargo e não chama `createRecord` (`tests/integration/api/admin/users.test.js:183`).
- **Cobertura do gate negativo**: ator `editor` sem `Segurança`/`Usuários` recebe `403` (`tests/integration/api/admin/users.create.test.js:169`).
- **Lacuna literal do cenário do achado**: nos arquivos de teste de `users` conferidos, o teste bem-sucedido com `role: 'admin'` usa ator com `role: 'admin'` (`tests/integration/api/admin/users.test.js:59`), e o teste com ator `editor` cobre apenas negação sem permissão (`tests/integration/api/admin/users.create.test.js:169`). Portanto, um teste dedicado “cargo não-`admin` com permissão `Usuários` cria `role:'admin'`” está **NÃO DETERMINADO** nesses arquivos.

## 5. Divergências documentação × código

- As referências de linha do **ADR-0010** ao código antigo estão defasadas em relação ao estado atual: ele cita `.default('admin')` em `users.js:10` (`docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:28`), mas hoje o ponto correspondente é o comentário/schema em `pages/api/admin/users.js:13`.
- O ADR cita `adminCrudHandler.js:53` e `:118` em contexto histórico (`docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:59`), mas hoje o default de `requireAdmin` está em `lib/api/adminCrudHandler.js:120`, a checagem delega em `lib/api/adminCrudHandler.js:163`, e o bypass de `admin` está documentado/implementado em `lib/api/permissions.js:55`.
- `docs/PROJECT_pages.md:547` registra `users.js` como “163 linhas”, enquanto o arquivo atual termina na exportação em `pages/api/admin/users.js:235` a `pages/api/admin/users.js:240`; é divergência apenas de contagem/referência, sem impacto no mecanismo triado.
- A arquitetura privada está alinhada no mecanismo: lista a API com permissão `['Segurança', 'Usuários']` e `roleExists` (`docs/ARQUITETURA_SITE_PRIVADO.md:167`), e a proteção do §9 trata de conta/cargo raiz não excluíveis e vínculo do usuário `admin` preservado (`docs/ARQUITETURA_SITE_PRIVADO.md:241`), não de exclusividade de atribuição do cargo `admin` a novos usuários.

---

# oracle-subq-savant-1.4-free-1.ndjson

- modelo: opencode/subq-savant-1.4-free
- resposta: 4048 caracteres
- tool calls: 16
- arquivos editados: nenhum
- citações inválidas: nenhuma
- citações abreviadas (resolvidas além das raízes do projeto): users.js -> pages/api/admin/users.js; adminCrudHandler.js -> lib/api/adminCrudHandler.js; permissions.js -> lib/domain/permissions.js

## Resposta

## 1. Veredito

**O achado não se sustenta como "brecha / escalada de privilégio latente".** A premissa factual é verdadeira — um ator não-`admin` com a permissão `Usuários` (ou `Segurança`) pode criar usuário com `role: 'admin'`, e não há nenhuma restrição a `role === 'admin'` no `POST` (`pages/api/admin/users.js:16`, `:121-126`, `:132`). Mas, no modelo de acesso vigente do projeto, isso é a **função autorizada** da permissão, não uma escalada: `ADMIN` é um cargo comum, não um privilégio de sistema.

## 2. Fundamento em decisão de projeto

- `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:3` — **Status: Aceito**.
- `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:15-18` — "`ADMIN` é um **cargo**, não um privilégio especial... qualquer usuário pode ser vinculado a **qualquer** cargo, inclusive `ADMIN`".
- `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:33-39` — vincular `ADMIN` a quem tem `Usuários` "**é a função dessa permissão**, não uma brecha"; não existe cargo de sistema nem flag de superusuário.
- `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:90-92` — a alternativa "tratar 'criar admin' como escalada e fechar" foi **descartada** justamente por contradizer o modelo declarado.

Mesmo o achado S8 é textualmente o achado já triado no ADR (`docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:28-31`).

## 3. Fundamento no código atual

- `pages/api/admin/users.js:16` — `role: z.string({...}).min(1, ...)`, **sem** `.default('admin')` (o default implícito foi removido; ver comentário em `:13-15`).
- `pages/api/admin/users.js:121-126` — a única validação de `role` é a **existência** do cargo (`roleExists`, `:42-45`); não há bloqueio do cargo `admin`.
- `pages/api/admin/users.js:132` — `createRecord('users', { username, password: hashedPassword, role }, ...)` grava o cargo informado.
- `pages/api/admin/users.js:237-238` — a rota exige `permission: ['Segurança', 'Usuários']` via `createAdminHandler`.
- `lib/api/adminCrudHandler.js:120` (`requireAdmin = false`), `:163-165` (checagem de permissão) e `lib/api/permissions.js:55-58` (`role === 'admin'` pula a checagem) — a autorização é disjuntiva: a permissão basta, e o cargo `admin` já dispensa permissão.

## 4. Teste

- `tests/integration/api/admin/users.test.js:147` e `:169-179` — criação de usuário com `role: 'admin'` retorna `201` (ator logado como `admin`).
- `tests/integration/api/admin/users.test.js:183-198` — cargo inexistente → `400` nomeando o cargo.
- `tests/integration/api/admin/users.test.js:200-214` — body sem `role` → `400` (sem default implícito de admin).
- `tests/integration/api/admin/users.create.test.js:73-120` — criação com `role: 'editor'` após `roleExists` mockado.

O cenário exato do achado — **ator não-`admin` com a permissão `Usuários` criando um `admin`** — **NÃO DETERMINADO** (não encontrei teste direto para esta rota). A autorização de não-admin por permissão é coberta genericamente em outras rotas administrativas (ex.: `tests/integration/api/admin/dicas.test.js:89`).

## 5. Divergências documentação × código

O ADR-0010 é um registro datado (2026-10-16) e várias linhas citadas já não correspondem ao código atual:

- `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:28-30` descreve `users.js:10` com `.default('admin')`; hoje `pages/api/admin/users.js:16` não tem default.
- `:44` e `:53-55` citam `adminCrudHandler.js:97-105` para a consulta a `roles`; hoje ela está em `lib/api/permissions.js:34-38`.
- `:57-61` e `:80-82` citam `adminCrudHandler.js:53` (default de `requireAdmin`) e `:118` (bypass do admin); hoje o default é `lib/api/adminCrudHandler.js:120`, a checagem delega em `:163-165` e o bypass está em `lib/api/permissions.js:55-58`.
- `:124` cita `adminCrudHandler.js:127-143` para o catch fail-closed; hoje o catch é `lib/api/adminCrudHandler.js:272-289`.

Já o `docs/adr/0005-jwt-http-only-rbac.md:20-22` (corrigido pelo ADR-0010) descreve a disjunção e **está alinhado** ao código atual (`adminCrudHandler.js:120`, `:163-165`; `permissions.js:56`) — sem divergência.

---

# oracle-tinsel-alpha-free-1.ndjson

- modelo: opencode/tinsel-alpha-free
- resposta: 0 caracteres
- tool calls: 0
- arquivos editados: nenhum
- citações inválidas: nenhuma

## Resposta

(vazio)

---
