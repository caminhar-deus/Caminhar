# oracle-flint-v1.1-free-1.ndjson

- modelo: opencode/flint-v1.1-free
- resposta: 7509 caracteres
- tool calls: 64
- arquivos editados: nenhum
- citações inválidas: nenhuma
- citações abreviadas (resolvidas além das raízes do projeto): adminCrudHandler.js -> lib/api/adminCrudHandler.js; permissions.js -> lib/domain/permissions.js

## Resposta

# Triagem do achado S8 — "escalada latente" em `pages/api/admin/users.js`

## 1. Veredito

**Não se sustenta como classificação de brecha; porém, parte da observação factual do achado está correta no código.**

- **Fato confirmado no código:** na criação de usuário (`handlePost`), o `role` só é checado por *existência* no banco (`roleExists`) — não há restrição que impeça o cargo `admin` (`pages/api/admin/users.js:42-45`, `pages/api/admin/users.js:121-126`, `pages/api/admin/users.js:132`). Ou seja, "aceita qualquer cargo já cadastrado, inclusive `admin`" é verdade no estado atual.
- **Caminho do achado confirmado:** um cargo cuja tabela `roles.permissions` contém apenas `Usuários` passa na rota (`permission: ['Segurança', 'Usuários']`, `pages/api/admin/users.js:237`; semântica de OU em `lib/api/adminCrudHandler.js:164-165` e `lib/api/permissions.js:60`), e o cargo `admin` existe na tabela `roles` (migração 018), então é possível criar usuário com `role: 'admin'`.
- **Mas a classificação ("brecha condicional / escalada de privilégio latente") não se sustenta:** a decisão de projeto (ADR-0010) registrou que o modelo de acesso declara que "usuário pode ser vinculado a **qualquer** cargo, inclusive `ADMIN`" e que tratar "criar admin" como escalada foi explicitamente **descartado** (`docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:17`, `:25`, `:33-35`, `:90-93`). Ou seja: não é falha de autorização; é a decisão registrada.
- Observação colateral: a sub-parte do achado sobre criação *implícita* de admin (`.default('admin')`) está fechada — `role` é obrigatório (`pages/api/admin/users.js:16`) e POST sem `role` é 400 (`tests/integration/api/admin/users.test.js:200-214`).

## 2. Fundamento em decisão de projeto

- Modelo de referência (o achado é o mesmo apontado na auditoria que originou o ADR): tabela "Usuário → Cargo" com `USUÁRIO C | ADMIN` — `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:20-26`.
- O achado citado verbatim: "A auditoria concluiu que 'um editor com a permissão `Usuários` cria um admin — escalada de privilégio" — `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:28-31`.
- Por que a conclusão estava errada: "vincular o cargo `ADMIN` a um usuário com a permissão `Usuários` **é a função dessa permissão**, não uma brecha" — `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:33-35`.
- Alternativa "Tratar 'criar admin' como escalada e fechar" → **Descartado**: contradiz o modelo de acesso — `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:90-93`.
- Decisão: "Mantemos autorização por **cargo e permissão**… Não mudamos quem acessa o quê" — `docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md:65-67`; e os fechamentos aplicados foram apenas: validar `role` contra cargos existentes e remover o `.default('admin')` (`:72-76`).

## 3. Fundamento no código atual

- `role` obrigatório, sem default (o `.default('admin')` foi removido): `pages/api/admin/users.js:16` (comentário `:13-15`).
- `roleExists` só verifica existência na tabela `roles` (`SELECT name FROM roles WHERE name = $1`): `pages/api/admin/users.js:42-45`; o POST só recusa quando o cargo não existe (400 "Cargo inexistente"): `pages/api/admin/users.js:121-126`. Nenhuma checagem rejeita `role === 'admin'`.
- A criação grava o `role` informado sem validar contra permissões do chamador: `pages/api/admin/users.js:132`.
- Rota `/api/admin/users` exige `permission: ['Segurança', 'Usuários']` (OR): `pages/api/admin/users.js:237`; a conversão para array e chamada de `checkRolePermission`: `lib/api/adminCrudHandler.js:164-165`; semântica de OU (`required.some`): `lib/api/permissions.js:60`.
- O cargo `admin` existe na tabela `roles` (migração 018 semeia `('admin', $1)`): `scripts/migrations/018-seed-default-roles.js:54`; e recebe todas as permissões (`ADMIN_PERMISSIONS = JSON.stringify(permissionsList)`): `scripts/migrations/018-seed-default-roles.js:40`.
- Por design, `role === 'admin'` pula a checagem de permissão (bypass): `lib/api/permissions.js:55-57`.

Cadeia completa do achado (caller com só a permissão `Usuários`): rota passa (OR, `lib/api/permissions.js:60`) → `roleExists('admin')` passa (migração 018:54 + `pages/api/admin/users.js:121`) → `createRecord('users', {…, role: 'admin' })` (`pages/api/admin/users.js:132`) → novo usuário vinculado ao cargo `admin`.

## 4. Teste

- **Cobertura do fato do código (criação com `role: 'admin'` → 201):** payload `validPayload = {…, role: 'admin'}` em `tests/integration/api/admin/users.test.js:147`; teste "deve aplicar o hash na senha, criar o usuário, registrar no log e retornar 201" espera 201 e chama `createRecord` — `tests/integration/api/admin/users.test.js:169-179`.
- **Cobertura do fechamento ADR-0010:** cargo inexistente → 400 nomeado (`tests/integration/api/admin/users.test.js:183-198`); body sem `role` → 400 (sem default implícito) (`tests/integration/api/admin/users.test.js:200-214`).
- **NÃO coberto:** o cenário exato do achado — caller cujo cargo tem **só** a permissão `Usuários`, fazendo POST com `role: 'admin'`. Os mocks de sucesso de criação usam caller com permissões `['Usuários', 'Segurança']` (`tests/integration/api/admin/users.test.js:66`) ou role `admin`; os únicos mocks com apenas `['Usuários']` alimentam casos 403/outros (`tests/integration/api/admin/users.test.js:119`, `:157`). Não há teste do tipo "editor com apenas 'Usuários' cria usuário com cargo 'admin'".

## 5. Divergências da documentação

- **Refs de linha desatualizadas no ADR-0010:**
  - `docs/adr/0010...:28-31` cita `pages/api/admin/users.js:10` (código antigo com `.default('admin')`); no código atual o schema/rol obrigatório é `pages/api/admin/users.js:16`.
  - `docs/adr/0010...:44` cita `adminCrudHandler.js:97-105` para o SELECT de permissões; o SELECT está em `lib/api/permissions.js:34-38`.
  - `docs/adr/0010...:46` cita `permissions.js:76`; `getRolePermissions` hoje está em `lib/domain/permissions.js:80`.
  - `docs/adr/0010...:59-60` e `:80` citam `adminCrudHandler.js:53` e `:118`; hoje: default `requireAdmin = false` em `lib/api/adminCrudHandler.js:120`; bypass `role === 'admin'` em `lib/api/permissions.js:55-57`.
- **Mecanismo descrito na ADR mudou de lugar (substance preservada):** os passos 1-4 do fail-closed (ADR `:42-47`) descrevem a checagem dentro do `adminCrudHandler`; hoje ela é centralizada em `checkRolePermission` (`lib/api/permissions.js:30`), invocada por `lib/api/adminCrudHandler.js:165` (comentário `:160-162`).
- **Gap (não divergência):** nenhum documento descreve explicitamente a regra "qualquer cargo existente pode ser atribuído na criação de usuário"; apenas o ADR-0010 (tabela `:20-26`). `docs/ARQUITETURA_SITE_PRIVADO.md:167` (roleExists, permissão `['Segurança','Usuários']`, 30 req/min) está de acordo com o código atual.
- **Proteção do admin é mais estreita que a do achado:** a trava de integridade protege só o usuário/cargo `admin` protegidos (`pages/api/admin/users.js:166-189`, `:218-227`; doc `docs/ARQUITETURA_SITE_PRIVADO.md:242-244`), não impede a vinculação de *outros* usuários ao cargo `admin` — consistente com o modelo do ADR-0010.

**Resumo:** o achado está 50% confirmado (o código aceita `role: 'admin'` na criação, e existe caminho para um cargo só com `Usuários` criar esse usuário) e 50% rejeitado (a decisão de projeto ADR-0010 declara isso como função do modelo, não como brecha; a criação implícita de admin foi removida). A lacuna real e não coberta por teste é o cenário "caller com só `Usuários` + POST com `role: 'admin'`.

---
