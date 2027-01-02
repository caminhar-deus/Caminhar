# ADR-0071: Worktree e branch local isolados para auditorias semanais agendadas do Antigravity (`OC-54`)

- **Status:** Aceito
- **Data:** 2027-01-01
- **Decisores:** Dono do projeto e agente Antigravity
- **Relacionados:** [`README.md`](README.md), [`ADR-0001`](0001-record-architecture-decisions.md), [`ADR-0018`](0018-rewrite-wip-history-before-publishing.md), [`../../AGENTS.md`](../../AGENTS.md) (§0.3.5), [`../../scripts/maintenance/weekly-audit-branch.js`](../../scripts/maintenance/weekly-audit-branch.js), [`../PLANO_ACAO_AUDITORIAS_SEMANAIS_ANTIGRAVITY.md`](../PLANO_ACAO_AUDITORIAS_SEMANAIS_ANTIGRAVITY.md)

## Contexto

O projeto opera com desenvolvimento direto na branch `main` ([ADR-0001](0001-record-architecture-decisions.md)), com commits manuais conduzidos pelo dono após revisão. Paralelamente, o Antigravity mantém `6` automações semanais agendadas às segundas-feiras (`CRON_TZ=America/Sao_Paulo`), sendo `4` ativas em `01/01/2027` (`melhoramento-de-agente`, `auditoria-semanal-de-logs-github-actions-testes-e-oportunidades-de-melhoria`, `auditoria-semanal-fluxo-de-integrao-do-mercado-pago` e `auditoria-semanal-design-do-projeto`) e `2` desativadas (`auditoria-semanal-integrao-com-o-google` e `auditoria-semanal-api`).

Em `28/12/2026`, as `4` automações ativas executaram em sequência, editaram diretamente seus relatórios em `docs/` na árvore compartilhada da `main` e encerraram sem commit nem trilha de isolamento. Em `29/12/2026, 10:55 BRT` (`OC-54` em [`docs/melhoria_agente.md`](../melhoria_agente.md)), todas as alterações pendentes foram descartadas localmente antes de qualquer commit (motivo `NÃO DETERMINADO`), causando a perda integral do ciclo semanal. Embora [`AGENTS.md`](../../AGENTS.md) §0.3.5 tenha passado a vedar o descarte sobre árvore suja, ainda faltava um mecanismo operacional que impedisse a colisão entre execuções agendadas e trabalho local na `main`.

## Decisão

1. **Isolamento por `git worktree` e branch local dedicada:** toda auditoria semanal agendada do Antigravity passa a executar em um worktree temporário sob `.audit-worktree/<chave>` apontando para a branch local `audit/semanal-AAAA-MM-DD` (derivada de `refs/heads/main` no fuso `America/Sao_Paulo`), mantendo a branch `main` e sua árvore de trabalho 100% intocadas.
2. **Commit local obrigatório e exclusivo (sem `git push`):** ao concluir a análise, a automação valida o escopo estrito do relatório único e a higiene `lint:chars`, registra o commit localmente na branch `audit/semanal-AAAA-MM-DD` e remove o worktree temporário. Múltiplas auditorias executadas na mesma segunda-feira empilham seus commits em ordem na mesma branch `audit/semanal-AAAA-MM-DD`. A revisão e integração na `main` (`merge --ff-only` / `cherry-pick`) cabem exclusivamente ao dono, nunca às rotinas agendadas.
3. **Orquestração determinística e fail-closed:** o ciclo é encapsulado em [`scripts/maintenance/weekly-audit-branch.js`](../../scripts/maintenance/weekly-audit-branch.js) (`npm run audit:worktree` com `prepare`, `commit`, `abort` e `npm run audit:status`), garantindo:
   - recusa de chaves não cadastradas (`Object.hasOwn`), datas inválidas, caminhos fora de `.audit-worktree/` e worktree/branch já ocupado;
   - recusa de commit quando não houver alteração, quando houver qualquer arquivo alterado/adicionado/removido/renomeado fora do relatório autorizado daquela chave ou quando `lint:chars` falhar;
   - bloqueio contra descarte acidental em `abort` sem `--force` explícito;
   - sinalização não destrutiva de edição pendente na `main` (`mainTargetDirty`) e de branches `audit/semanal-*` anteriores ainda não integradas (`pendingAuditBranches`).
4. **Exclusão uniforme de `.audit-worktree` nos scanners e testes:** `.audit-worktree` entra nos `9` pontos de ignore/varredura do repositório (`.gitignore`, `eslint.config.js`, `jest.config.base.js`, `jest.config.js`, `lint-chars.js`, `check-sql-injection.js`, `check-hardcoded-credentials.js`, `scripts/bench/copia.js` e `tests/unit/tests-hygiene/css-tokens.test.js`) para evitar falsos positivos de Haste map, lint ou varredura de arquivos enquanto um worktree estiver ativo.
5. **Conciliação com `ADR-0001` e `ADR-0018`:** o fluxo principal do projeto continua sendo commit manual direto na `main` ([ADR-0001](0001-record-architecture-decisions.md)), e branches locais temporárias de auditoria não recebem reescritas destrutivas pós-publicação ([ADR-0018](0018-rewrite-wip-history-before-publishing.md)); a publicação remota (`git push`) permanece ação exclusiva do dono após revisar a integração.

## Alternativas consideradas

- **Opção B — Commit local automático direto na `main` (sem push):** manteria branch única, mas alteraria o histórico local da `main` de forma autônoma, podendo colidir com trabalho em andamento na árvore principal ou gerar commits não revisados na linha principal. Descartada pelo dono.
- **Opção C — Edição local na `main` com snapshot/backup sem commit automático:** manteria o risco de poluição da árvore compartilhada entre execuções sequenciais e exigiria reconciliação manual antes de qualquer outra sessão de trabalho. Descartada pelo dono.

## Consequências

### Positivas

- Elimina o descarte acidental de relatórios semanais sobre árvore suja (`OC-54`), garantindo histórico Git local completo e rastreável por data e auditoria.
- Preserva a `main` limpa para sessões interativas de OpenCode/Antigravity enquanto rotinas agendadas rodam de forma isolada.
- Evita contaminação cruzada entre relatórios, já que `commit` falha fechado se qualquer arquivo além do relatório específico for tocado.
- Fornece comando único de inspeção (`npm run audit:status`) com comandos exatos de `diff`, integração e limpeza de branch.

### Negativas e riscos

- Requer disciplina do dono para revisar e integrar (`git merge --ff-only` / `git branch -d`) as branches `audit/semanal-AAAA-MM-DD` periodicamente para que não se acumulem ou fiquem defasadas frente à `main`.
- Como as configurações de automação residem fora do repositório (`~/.gemini/config/sidecars/`), alterações futuras no conjunto de auditorias exigem sincronizar tanto `AUDIT_TARGETS` em `weekly-audit-branch.js` quanto os respectivos `sidecar.json`.

## Revisão

Reavaliar caso o projeto adote fluxo obrigatório de Pull Requests remotos no GitHub, altere o conjunto das `6` auditorias semanais ou mude a plataforma de agendamento do Antigravity.
