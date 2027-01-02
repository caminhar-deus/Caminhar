# Plano de Ação — Fluxo Operacional das Auditorias Semanais Agendadas do Antigravity (`OC-54` / `§24 #4` / `ADR-0071`)

> **Status:** concluído e executado em `01/01/2027` (commits na `main` pendentes de execução manual pelo dono)
> **Origem:** [`docs/melhoria_agente.md`](melhoria_agente.md) (`§24 #4`, ocorrência `OC-54` do Ciclo 8)
> **Decisão arquitetural associada:** [`docs/adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md`](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md)

---

## 1. Diagnóstico Factual do Caso (`OC-54`)

1. **Incidente de `28–29/12/2026`:** em `28/12/2026`, quatro auditorias semanais agendadas do Antigravity (`5d8fd176`, `b469ed05`, `76345e89`, `01666dbd`, executadas entre `08:00` e `12:11` BRT) atualizaram localmente quatro relatórios em `docs/` diretamente na árvore compartilhada da branch `main` (`docs/melhoria_agente.md`, `docs/retorno_da_semana.md`, `docs/melhoria_mercadopago.md` e `docs/melhoria_design.md`) e encerraram sem commit, branch dedicada ou registro rastreável. Em `29/12/2026, 10:55 BRT` (motivo `NÃO DETERMINADO`), todas as quatro alterações não commitadas foram descartadas localmente antes do commit.
2. **Inventário vivo das automações (`GetSidecars` em `01/01/2027`):** existem `6` automações semanais agendadas às segundas-feiras (`CRON_TZ=America/Sao_Paulo`, modelo `--model=gemini-pro-orchestrator-neon`), sem procedimento de isolamento Git nos prompts:

| Chave (`--audit`) | `sidecarId` | Horário (Seg.) | Estado em `01/01/2027` | Relatório-alvo único |
|---|---|---|---|---|
| `agente` | `melhoramento-de-agente` | `08:00` | Ativa (`RUNNING`) | `docs/melhoria_agente.md` |
| `retorno` | `auditoria-semanal-de-logs-github-actions-testes-e-oportunidades-de-melhoria` | `09:00` | Ativa (`RUNNING`) | `docs/retorno_da_semana.md` |
| `mercadopago` | `auditoria-semanal-fluxo-de-integrao-do-mercado-pago` | `10:00` | Ativa (`RUNNING`) | `docs/melhoria_mercadopago.md` |
| `google` | `auditoria-semanal-integrao-com-o-google` | `11:00` | **Desativada (`STOPPED`)** | `docs/melhoria_google.md` |
| `design` | `auditoria-semanal-design-do-projeto` | `12:00` | Ativa (`RUNNING`) | `docs/melhoria_design.md` |
| `api` | `auditoria-semanal-api` | `13:00` | **Desativada (`STOPPED`)** | `docs/melhoria_API.md` |

3. **Lacuna residual após o Ciclo 8 (`OP-47`):** [`AGENTS.md`](../AGENTS.md) `§0.3.5` passou a proibir o descarte de relatórios pendentes em árvore suja sem reconciliação/commit, porém ainda faltava um procedimento operacional determinístico que evitasse que as rotinas agendadas escrevessem na `main` compartilhada e exigisse rastreabilidade antes da revisão humana.

---

## 2. Decisões Explícitas do Dono (01/01/2027)

1. **Modelo operacional (`OC-54`):** adotar **branch dedicada isolada via `git worktree`** (`audit/semanal-AAAA-MM-DD`, em `.audit-worktree/<chave>`) com **commit local automático (sem `git push`)** e **`main` 100% intocada** — o dono revisa e integra na `main` quando quiser.
2. **Automações externas (`~/.gemini/config/sidecars/`):** atualizar **todas as `6` automações** (`4` ativas + `2` desativadas), mantendo rigorosamente as `2` desativadas desligadas (sem editar `config.json` nem habilitar sidecars).
3. **Blindagem técnica:** publicar norma (`AGENTS.md §0.3.5` + `ADR-0071`), script CLI determinístico e fail-closed (`scripts/maintenance/weekly-audit-branch.js`) com testes unitários dedicados e trava contratual em `tests/unit/tests-hygiene/agent-docs-contract.test.js`.
4. **Commits nesta sessão:** não executar `git commit` nem `git push` no repositório real (os commits na `main` permanecem manuais).

---

## 3. Escopo e Arquitetura da Solução

### 3.1 No escopo
- **`scripts/maintenance/weekly-audit-branch.js`** + entradas `audit:worktree` e `audit:status` em [`package.json`](../package.json): CLI determinístico com subcomandos `prepare`, `commit`, `abort` e `status`, operando em worktree isolado sob `.audit-worktree/<chave>` na branch local `audit/semanal-AAAA-MM-DD` (fuso `America/Sao_Paulo`), com bloqueios fail-closed:
  - rejeita chaves fora de `AUDIT_TARGETS` (via `Object.hasOwn`), datas inválidas e caminhos fora de `.audit-worktree/`;
  - exige existência da branch base (`main`), recusa sobrescrever worktree ou branch já em checkout;
  - empilha múltiplas auditorias da mesma segunda-feira na mesma branch `audit/semanal-AAAA-MM-DD`;
  - sinaliza `mainTargetDirty` (edição local pendente no relatório da `main`) e `pendingAuditBranches` (branches anteriores ainda não integradas) sem tocar na `main`;
  - em `commit`, exige worktree na branch esperada, recusa tree vazia, recusa qualquer arquivo modificado/adicionado/removido/renomeado além do `reportPath` único da chave, executa `lint-chars.js` sobre o relatório antes de commitar com `git commit --only` (sem `git push`) e remove o worktree temporário;
  - em `abort`, recusa descarte de edições sem `--force` explícito;
  - em `status`, lista branches `audit/semanal-*`, status de merge, commits, arquivos alterados, worktrees ativos e relatórios pendentes na `main`.
- **Exclusão uniforme de `.audit-worktree` nos `9` pontos de varredura/ignore do repositório:** [`.gitignore`](../.gitignore), [`eslint.config.js`](../eslint.config.js), [`jest.config.base.js`](../jest.config.base.js), [`jest.config.js`](../jest.config.js), [`scripts/diagnostics/lint-chars.js`](../scripts/diagnostics/lint-chars.js), [`scripts/check-sql-injection.js`](../scripts/check-sql-injection.js), [`scripts/check-hardcoded-credentials.js`](../scripts/check-hardcoded-credentials.js), [`scripts/bench/copia.js`](../scripts/bench/copia.js) e [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js).
- **Norma e ADR:** [`docs/adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md`](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md), índice em [`docs/adr/README.md`](adr/README.md) e acréscimo inline em [`AGENTS.md`](../AGENTS.md) `§0.3.5` (`L37`, `0` linhas novas).
- **Testes:** [`tests/unit/scripts/weekly-audit-branch.test.js`](../tests/unit/scripts/weekly-audit-branch.test.js), [`tests/unit/tests-hygiene/agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`11º` caso), [`tests/unit/tests-hygiene/jest-config.test.js`](../tests/unit/tests-hygiene/jest-config.test.js) e [`tests/unit/scripts/bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js).
- **Automações externas (`~/.gemini/config/sidecars/`):** backup verificado com SHA-256 fora de `sidecars/` (`/home/gus/.gemini/config/sidecars-backups/oc-54-2027-01-01/`) e atualização dos prompts dos `6` `sidecar.json` preservando cron, modelo, permissões e estado `enabled` original.
- **Documentação reconciliada:** [`docs/melhoria_agente.md`](melhoria_agente.md), [`docs/PROJECT_scripts.md`](PROJECT_scripts.md), [`docs/PROJECT_tests.md`](PROJECT_tests.md), [`docs/PROJECT_raiz.md`](PROJECT_raiz.md) e [`CHANGELOG.md`](../CHANGELOG.md).

### 3.2 Rigorosamente fora de escopo (permanece intacto)
- [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) e [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md).
- Blocos gerenciados, `L38` e `L95` de [`AGENTS.md`](../AGENTS.md) (mantendo `103/105` linhas próprias).
- Código de produção Next.js (`pages/`, `components/`, `lib/`, `hooks/`, `utils/`), [`knip.json`](../knip.json) (`treatConfigHintsAsErrors: true`), [`next.config.js`](../next.config.js), `.ai-memory.toml` e estado `enabled` das automações (`config.json`).

---

## 4. Revisão Crítica Pré-Execução

1. **Risco de Haste map duplicado e testes espelhados durante worktree ativo:** quando `.audit-worktree/<chave>` existir, conterá uma cópia completa de `package.json`, `.js` e `*.test.js`. **Mitigação:** incluir `<rootDir>/.audit-worktree/` em `modulePathIgnorePatterns` de `jest.config.base.js` (herdado por `jest.config.js` e `jest.config.db.js`) e em `testPathIgnorePatterns` de `jest.config.base.js` e `jest.config.js`.
2. **Scanners que não leem `.gitignore`:** `eslint.config.js`, `lint-chars.js`, `check-sql-injection.js`, `check-hardcoded-credentials.js`, `css-tokens.test.js` e `copia.js` ignoram `.gitignore`. **Mitigação:** todos os `9` pontos de varredura foram mapeados e serão atualizados e travados em `agent-docs-contract.test.js`.
3. **Compatibilidade Jest + Babel (CommonJS):** `scripts/maintenance/weekly-audit-branch.js` não usará `import.meta` (conforme padrão de `scripts/seed-all.js` e `scripts/check-sql-injection.js`) e só executará `main()` quando invocado diretamente.
4. **Higiene de `knip.json`:** `knip.json` tem `treatConfigHintsAsErrors: true`; não adicionar ignores redundantes lá (`.audit-worktree` não é rastreado e só existe durante execuções pontuais, enquanto `scripts/**` já é ignorado).
5. **Segurança dos backups em `~/.gemini/config/`:** backups dos `6` `sidecar.json` devem ficar fora de `~/.gemini/config/sidecars/` para não serem descobertos pelo scanner de sidecars do Antigravity.
6. **Zero vazamento de bench:** este plano e o `ADR-0071` não citam âncoras ou linhas de gabaritos de `scripts/bench/`.
7. **Conciliação com `ADR-0001` e `ADR-0018`:** `main` continua com push direto manual pelo dono; apenas as rotinas agendadas autônomas passam a isolar suas saídas em branch local temporária sem push até revisão do dono.

---

## 5. Registro da Execução, Resultados Medidos e Avaliação Final (01/01/2027)

1. **Artefatos entregues e alterados no repositório:**
   - Criados [`scripts/maintenance/weekly-audit-branch.js`](../scripts/maintenance/weekly-audit-branch.js), [`docs/adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md`](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md), [`tests/unit/scripts/weekly-audit-branch.test.js`](../tests/unit/scripts/weekly-audit-branch.test.js) (`11` casos) e este plano.
   - Atualizados [`package.json`](../package.json) (`audit:worktree` e `audit:status`, `81 → 83` scripts), [`AGENTS.md`](../AGENTS.md) (`§0.3.5` `L37` inline, mantendo `103/105` linhas próprias e `3` blocos gerenciados intactos), [`docs/adr/README.md`](adr/README.md), os `9` pontos de exclusão de `.audit-worktree` ([`.gitignore`](../.gitignore), [`eslint.config.js`](../eslint.config.js), [`jest.config.base.js`](../jest.config.base.js), [`jest.config.js`](../jest.config.js), [`scripts/diagnostics/lint-chars.js`](../scripts/diagnostics/lint-chars.js), [`scripts/check-sql-injection.js`](../scripts/check-sql-injection.js), [`scripts/check-hardcoded-credentials.js`](../scripts/check-hardcoded-credentials.js), [`scripts/bench/copia.js`](../scripts/bench/copia.js) e [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js)), as suítes [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`10 → 11` casos), [`jest-config.test.js`](../tests/unit/tests-hygiene/jest-config.test.js) e [`bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js), além dos inventários e registros ([`melhoria_agente.md`](melhoria_agente.md), [`PROJECT_scripts.md`](PROJECT_scripts.md), [`PROJECT_tests.md`](PROJECT_tests.md), [`PROJECT_raiz.md`](PROJECT_raiz.md) e [`CHANGELOG.md`](../CHANGELOG.md)).
   - Permaneceram rigorosamente intactos: [`ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md), [`ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md), código Next.js de produção, [`knip.json`](../knip.json), [`next.config.js`](../next.config.js) e [`.ai-memory.toml`](../.ai-memory.toml).
2. **Backup e atualização das `6` automações em `~/.gemini/config/sidecars/`:**
   - Backup prévio salvo em `/home/gus/.gemini/config/sidecars-backups/oc-54-2027-01-01/` com `SHA256SUMS.txt` (`6/6 OK`).
   - Todos os `6` `sidecar.json` tiveram seus prompts harmonizados e acrescidos da seção `Procedimento obrigatório de isolamento Git (ADR-0071 / OC-54)` preservando cron, modelo, permissões e estado `enabled`.
   - Conferência ao vivo via `GetSidecars` confirmou **`6` sidecars** carregados sem erros (`lastError: null`, `hasGitSection: true`), mantendo **`4` `RUNNING`** e **`2` `STOPPED`**.
3. **Validações medidas:**
   - **Suíte completa `jsdom` (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom` + `test:check-console-noise`):** **`282/282` suítes / `2.945/2.945` testes**, `6/6` snapshots, `0` skipped, `0` ruídos de console (`console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,41%` Stmts/Lines | `91,02%` Branch | `97,93%` Funcs**.
   - **Gates estáticos, build e smoke check:** `npm run lint` (`0` erros/avisos), `npm run lint:chars` (`912` arquivos), `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql` (`286`), `npm run security:check-credentials` (`121`), `npm run build` (`9/9` páginas estáticas; PostgreSQL local indisponível durante `next-sitemap`), `npm run audit:status` (`0` branches pendentes, `0` worktrees ativos) e `git diff --check`.
   - **Ajustes detectados e corrigidos durante a revisão:** adicionados `{ cause: err }` em `scripts/maintenance/weekly-audit-branch.js` (`preserve-caught-error` do ESLint) e substituídos literais não-latinos no caso negativo de `tests/unit/scripts/weekly-audit-branch.test.js` por `String.fromCodePoint(...)` para aprovação em `lint:chars`.
4. **Limitações ambientais:** Docker daemon parado no sandbox (`test:db:container` e `test:e2e:isolated` indisponíveis localmente; zero alteração em SQL/migrations/UI/CSS) e `npm run models:check` retornando `EXIT=2` (`NÃO VERIFICADO`) fora do host OpenCode.
5. **Uso operacional pelo dono após commit:** sempre que desejar inspecionar e integrar auditorias semanais executadas em background, rode `npm run audit:status` na raiz do projeto.
