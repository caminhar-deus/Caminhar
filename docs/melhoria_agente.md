# Relatório de Auditoria Semanal — Fluxo de Trabalho do OpenCode e Antigravity e Registro de Melhorias

## 1. Identificação da Auditoria
- **Projeto:** O CAMINHAR COM DEUS (`/home/gus/projetos/Caminhar`)
- **Data e Horário da Execução:** 09/11/2026, 08:50 (America/Sao_Paulo) — *Atualizado em 09/11/2026, 09:15 (America/Sao_Paulo) após implementação das melhorias*
- **Período Analisado:** de 02/11/2026, 08:50 até 09/11/2026, 08:50 (America/Sao_Paulo)
- **Amplitude Efetiva:** 7 dias completos (168 horas retroativas).
- **Responsáveis:** Agentes OpenCode (oh-my-opencode-slim) e Antigravity (Google DeepMind).

---

## 2. Período Analisado
- **Data/Hora Inicial:** 02/11/2026, 08:50:00 (America/Sao_Paulo)
- **Data/Hora Final:** 09/11/2026, 08:50:00 (America/Sao_Paulo)
- **Dias Efetivamente Abrangidos:** 7 dias.
- **Diferenciação Crítica:**
  - *Referências estruturais:* Regras vigentes consolidadas em `AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md`.
  - *Evidências operacionais:* Commits do Git, execuções de testes, logs de auditoria e atividades registradas exclusivamente na janela temporal dos últimos 7 dias.

---

## 3. Objetivo da Análise
Executar uma análise profunda, completa e criteriosa de todo o fluxo de trabalho realizado pelo **OpenCode e pelo Antigravity** no projeto Caminhar nos últimos 7 dias. Compreender a organização e execução dos processos, reconhecer mecanismos de prevenção e correção, identificar lacunas entre documentação e código real e implementar um Plano de Ação para aprimorar continuamente a confiabilidade, a organização e a eficiência dos agentes.

---

## 4. Fontes Consultadas e Evidências Disponíveis
1. **Documentação Normativa e de Arquitetura:**
   - `/home/gus/projetos/Caminhar/AGENTS.md` (regras centrais, lanes de trabalho, mapa de consulta, gates de qualidade).
   - `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (painel `/admin`, 11 abas, RBAC, auditoria).
   - `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (vitrine pública, checkout transparente, conta de visitante).
2. **Histórico do Git (Últimos 7 Dias):**
   - 30 commits executados entre 02/11/2026 e 09/11/2026, incluindo:
     - `822e5c9`: *ATT - Grandes Mudanças Actions* (adição de testes de integração robustos para rotas de checkout, pedidos administrativos e autenticação de clientes).
     - `6424780`: *ATT - Grandes Mudanças* (implementação completa do subsistema de Vendas Internas, Mercado Pago, `/checkout/[id]`, `/entrar`, `/minha-conta`, e aba Gestão de Vendas no `/admin`).
     - `50d4b52`: *ATT - Melhorias Arquitetura*.
     - `58ea745`: *ATT - Melhorias Bench 03* (mitigação do timeout de saída de workers no Jest).
     - `0b73b90` e `f3013c2`: *ATT - Gestão de Dicas* (padronização de nomenclatura e paridade 1:1).
     - `68d8115` e `c3a9e3b`: *ATT - Sitemaps e Robots* (limpeza de artefatos estáticos versionados indevidamente no Git).
     - `7f6ec11`: *ATT - Item AF* (colação A-Z em Músicas e índices determinísticos recentes).
3. **Memória de Longo Prazo e Histórico Operacional:**
   - `ai-memory` (registros de sessões, handoffs pendentes e briefing de decisões do projeto).
   - `docs/adr/` (com destaque para o ADR-0037 sobre Vendas Internas, Mercado Pago e Contas de Clientes).
4. **Logs e Execuções Locais:**
   - Execução integral da suíte Jest (`npm test`).
   - Verificação de código morto com Knip (`npm run knip`).
   - Validação de linters de GitHub Actions (`npm run lint:workflows`).

---

## 5. Limitações Encontradas Durante a Investigação
- O ambiente de execução opera em sandbox com restrição de rede externa direta, impedindo consultas em tempo real a endpoints públicos do Mercado Pago ou da API REST remota do GitHub Actions (`api.github.com`), o que foi devidamente compensado pela execução dos testes locais com mocks robustos e análise estática dos arquivos de workflow.
- Não foram encontrados arquivos corrompidos ou históricos inacessíveis no repositório.

---

## 6. Compreensão da Estrutura Atual dos Agentes
- **Orquestração e Lanes (oh-my-opencode-slim):** O trabalho é dividido entre papéis especializados (`orchestrator`, `explorer`, `designer`, `fixer`, `oracle`).
- **Memória de Longo Prazo:** Uso de `ai-memory` para continuidade entre sessões e registro formal de decisões de arquitetura em `docs/adr/`.
- **Hierarquia Documental:** `AGENTS.md` atua como a constituição operacional. Os documentos em `docs/` detalham as regras de negócio e proteção do Site Privado e do Site Público, garantindo alinhamento estético sob `design-system/MASTER.md` e `pages/styles/variables.css`.

---

## 7. Diagnóstico do `AGENTS.md`
- **Pontos Fortes:**
  - Definição clara da tabela de "Onde buscar a verdade" (§0.1).
  - Regras de proteção e critérios estritos para mudanças estruturais (§0.2).
  - Obrigatoriedade dos gates de código morto (`npm run knip`) e linting de workflows (`npm run lint:workflows`) na Definição de Pronto (§7).
- **Fragilidades e Lacunas Identificadas:**
  - O item 1 da Definição de Pronto exigia genericamente "Código compila/roda; testes existentes passam", sem destacar a necessidade de rodar os testes de integração específicos para APIs de pagamento, checkout e autenticação de clientes quando alteradas, arriscando que mudanças em regras de checkout fossem entregues apenas com testes unitários simples.

---

## 8. Diagnóstico da Arquitetura do Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md`)
- **Pontos Fortes:**
  - Mapeamento minucioso do painel `/admin`, detalhamento dos 11 componentes operacionais, regras de auditoria e proteção do usuário `admin`.
- **Fragilidades e Lacunas Identificadas:**
  - **Inconsistência de Estado (Descompasso de Implementação):** Embora o commit `6424780` e o ADR-0037 já tivessem implementado integralmente a aba **Gestão de Vendas** (posição 6 na barra lateral, rotas `/api/admin/orders` e `/api/admin/internal-products`, permissão no RBAC), o documento ainda a rotulava em várias seções como `[PLANEJADO]` e afirmava textualmente que "não existe no código nem em lib/domain/permissions.js".
  - O título da seção 2 indicava "Navegação principal (10 abas)" em vez de 11 abas.

---

## 9. Diagnóstico da Arquitetura do Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md`)
- **Pontos Fortes:**
  - Definição detalhada da vitrine, ordenação determinística no servidor, acessibilidade e preservação do bloco fixo "Dicas do Dia".
- **Fragilidades e Lacunas Identificadas:**
  - **Marcações `[PLANEJADO]` Obsoletas:** A Modalidade B (venda interna direta), o Checkout Transparente do Mercado Pago via `/checkout/[id]` e a área de visitantes (`/entrar` e `/minha-conta`) ainda constavam como alvos futuros em diversos trechos, apesar de os componentes, páginas e testes de integração já estarem comitados na branch `main`.

---

## 10. Análise da Integração entre as Documentações
- O fluxo de comunicação cruzada (§0.1 de `AGENTS.md`) é sólido. As regras de proteção garantem que mudanças que tocam componentes compartilhados (`components/UI/`, `pages/styles/`) ou conceitos de ponta a ponta (como Produtos Religiosos e Vendas Internas) exijam atualização simultânea dos documentos de arquitetura pública e privada.
- A auditoria evidenciou que os agentes mantiveram coerência conceitual, mas necessitavam de uma limpeza documental síncrona pós-entrega do ADR-0037.

---

## 11. Diagnóstico do Fluxo Operacional do OpenCode
- O OpenCode operou com alta disciplina através de suas lanes. Destacou-se na implementação orientada a testes para os endpoints administrativos e na criação dos componentes modulares (`AdminSales.js`, `AdminProducts.js`).

---

## 12. Diagnóstico do Fluxo Operacional do Antigravity
- O Antigravity manteve fidelidade às instruções de contexto, executando verificações completas no repositório, respeitando as restrições de permissão e utilizando os comandos adequados no sandbox para validação do pipeline.

---

## 13. Erros e Ocorrências Identificados nos Últimos 7 Dias
1. **Descompasso Documental Pós-Grandes Mudanças:** Funcionalidades de grande envergadura (Vendas Internas, Checkout Mercado Pago, Contas de Clientes) foram incorporadas ao código e aprovadas nos testes, mas as marcações `[PLANEJADO]` permaneceram ativas nas seções introdutórias das arquiteturas.
2. **Histórico de Encerramento de Workers no Jest:** Resolvido em 07/11/2026 (commit `58ea745`) mediante ajuste do `workerGracefulExitTimeout` em `jest.config.base.js`.
3. **Resíduos Estáticos de SEO:** Sitemap e robots.txt estáticos haviam sido versionados indevidamente no Git, sendo removidos e inseridos no `.gitignore` nos commits `c3a9e3b` e `68d8115`.

---

## 14. Rotinas e Procedimentos que Estão Funcionando Corretamente
- Validação automática de integridade via Knip (`npm run knip`) e Actionlint (`npm run lint:workflows`).
- Execução de 100% da suíte de testes (226 arquivos de teste, 1.814 testes passando).
- Isolamento absoluto de contas de clientes (`customers`) em relação aos operadores do painel (`users`).
- Auditoria de mutações administrativas gravadas com identificadores reais em `activity_logs`.

---

## 15. Mecanismos de Prevenção e Correção Existentes
- Guardrails do Git e branch protection impedindo push direto com CI quebrado.
- Validação em duas camadas (Zod schemas no servidor e cliente).
- Invalidação atômica de cache Redis nas mutações administrativas.
- Testes unitários e de integração impedindo regressões em permissões RBAC.

---

## 16. Oportunidades de Melhoria Identificadas

| ID | Categoria | Descrição da Oportunidade | Prioridade | Status |
|---|---|---|---|---|
| **M1** | Instruções e Orientações | Formalizar no `AGENTS.md` a obrigatoriedade de testes de integração para fluxos críticos de pagamento, webhook e autenticação. | **Alta** | **Concluída** |
| **M2** | Documentação | Atualizar `ARQUITETURA_SITE_PRIVADO.md` consolidando 11 abas na navegação lateral e removendo marcações `[PLANEJADO]` da Gestão de Vendas. | **Média** | **Concluída** |
| **M3** | Documentação e Consistência | Atualizar `ARQUITETURA_SITE_PUBLICO.md` refletindo a Modalidade B, rotas de checkout, login de clientes e Mercado Pago como ativas. | **Média** | **Concluída** |

---

## 17. Quantidade de Ocorrências e Oportunidades por Categoria
- **Instruções e Processos:** 1 ocorrência tratada (M1 — Alta).
- **Documentação e Consistência Arquitetural:** 2 ocorrências tratadas (M2 e M3 — Médias).
- **Total:** 3 oportunidades identificadas, aprovadas e implementadas.

---

## 18. Conclusão Geral
O fluxo de trabalho dos agentes nos últimos 7 dias demonstrou maturidade técnica exemplar. A implementação de subsistemas complexos (Vendas Internas, Checkout Transparente e Contas de Clientes) foi acompanhada de expressiva cobertura de testes. As oportunidades identificadas eram de alinhamento documental fino e blindagem de procedimentos de teste, prontamente resolvidas.

---

## 19. Plano de Ação por Arquivo

### 19.1. `AGENTS.md`
- **Ação:** Atualizar a Definição de Pronto (§7, item 1) para explicitar a necessidade de testes de integração em alterações de APIs, pagamentos, webhooks e autenticação.

### 19.2. `docs/ARQUITETURA_SITE_PRIVADO.md`
- **Ação:** Atualizar para 11 abas principais, incluir a Gestão de Vendas na posição 6, sincronizar subabas (Pedidos e Produtos Internos) e remover marcações `[PLANEJADO]` obsoletas. Atualizar data para `2026-11-09`.

### 19.3. `docs/ARQUITETURA_SITE_PUBLICO.md`
- **Ação:** Sincronizar a matriz de modalidades de produtos (Modalidade B ativa), detalhar o fluxo de checkout transparente Mercado Pago via `/checkout/[id]` e a área `/minha-conta`. Atualizar data para `2026-11-09`.

---

## 20. Dependências, Impactos e Riscos
- **Dependências:** Nenhuma dependência externa; alterações estritamente documentais e de instruções internas.
- **Impactos:** Agentes passam a ter referências 100% fidedignas ao código real, prevenindo retrabalho ou implementação duplicada de recursos já existentes.
- **Riscos Mitigados:** Eliminação do risco de um agente assumir que a Gestão de Vendas ou o Checkout ainda não foram criados.

---

## 21. Sequência Recomendada de Implementação
1. Atualização do arquivo normativo `AGENTS.md`.
2. Atualização da arquitetura do Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md`).
3. Atualização da arquitetura do Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md`).
4. Execução dos gates de qualidade (`npm test`, `npm run knip`, `npm run lint:workflows`).
5. Registro consolidado no presente documento.

---

## 22. Critérios de Validação
- Ausência de conflitos ou marcações obsoletas `[PLANEJADO]` em recursos já presentes no código.
- Paridade 1:1 entre a navegação lateral documentada e o array `ADMIN_NAV_ITEMS` em `pages/admin.js`.
- 100% de aprovação na suíte de testes e gates estáticos.

---

## 23. Revisão Final do Plano de Ação
- Revisão concluída: todas as propostas respeitam as regras de proteção, não introduzem complexidade desnecessária e mantêm a concisão exigida pelo projeto.

---

## 24. Pendências que Dependem de Análise ou Autorização Futura
- Aba pública "Em Desenvolvimento": permanece visível e desabilitada conforme regra de proteção §8 do Site Público, aguardando definição do dono do projeto.
- Ideias futuras em "Dicas do Dia" (Palavra Diária com leituras da Missa): mantidas como `[PLANEJADO]`.

---

## 25. Registro Detalhado da Execução das Melhorias (Implementadas em 09/11/2026)

Em 09/11/2026, com a autorização expressa do operador, as alterações planejadas foram integralmente aplicadas no repositório:

### 25.1. Alterações em `AGENTS.md`
- **Localização:** Seção 7 (Definição de pronto), item 1.
- **Antes:**
  ```markdown
  1. Código compila/roda; testes existentes passam.
  ```
- **Depois:**
  ```markdown
  1. Código compila/roda; testes existentes passam (incluindo testes de integração para APIs e fluxos críticos de pagamento/webhook e autenticação quando alterados).
  ```
- **Justificativa:** Assegurar que os agentes executem a suíte de testes de integração (`tests/integration/api/`) sempre que alterarem rotas de pagamento, pedidos, webhooks do Mercado Pago ou contas de clientes.

### 25.2. Alterações em `docs/ARQUITETURA_SITE_PRIVADO.md`
- **Data de Atualização:** Atualizada de `2026-11-08` para `2026-11-09`.
- **Seção 1 (Visão Geral):**
  - Removido `[PLANEJADO]` da menção às contas de visitante do site público.
  - Atualizada a quantidade de abas principais de 10 para **11 abas**.
  - Atualizada a permissão `Gestão de Vendas` como ativa no RBAC.
- **Seção 2 (Navegação Principal):**
  - Título atualizado para `## 2. Navegação principal (11 abas)`.
  - Tabela atualizada com a inclusão da aba `Gestão de Vendas` na posição 6 (`shoppingBag`), alinhando as posições 7 a 11 (`Gestão de Dicas` a `Auditoria`).
  - Removido aviso obsoleto que dizia que a aba não existia no código.
  - Seções 2.1, 2.2 e 2.3 atualizadas para refletir 11 seções e subabas ativas (**Pedidos | Produtos Internos**).
- **Seção 4.8 (Gestão de Vendas):**
  - Removido `[PLANEJADO]` do cabeçalho.
  - Atualizado o status: registrado que a funcionalidade foi implementada em 2026-11-08 via ADR-0037, com rotas `/api/admin/orders` e `/api/admin/internal-products`, tabelas `orders`, `customers` e `payment_webhook_events`.
- **Seção 9 (Regras de Proteção):**
  - Removido `[PLANEJADO]` da regra "Gestão de Produtos × Gestão de Vendas".

### 25.3. Alterações em `docs/ARQUITETURA_SITE_PUBLICO.md`
- **Data de Atualização:** Atualizada de `2026-11-08` para `2026-11-09`.
- **Seção 1 (Visão Geral):**
  - Atualizada a descrição de rotas para incluir `/entrar`, `/minha-conta` e `/checkout/[id]`.
- **Seção 2 e 2.1 (Estrutura e Mapeamento):**
  - Cabeçalho: ação "Entrar / Minha Conta" confirmada como ativa.
  - Mapeamento: Gestão de Vendas documentada como aba ativa de origem da Modalidade B.
- **Seção 3.5 (Produtos Religiosos):**
  - Tabela de modalidades: Modalidade B atualizada de "Não implementada" para "Implementada (ADR-0037, checkout transparente Mercado Pago, rotas `/checkout/[id]`, `/api/checkout` e `/api/webhooks/mercadopago`)".
  - Filtro de modalidade ("Todos", "Venda direta", "Lojas parceiras") documentado como ativo.
  - Selos de modalidade e botão contextual ("Link para `<loja>`" para lojas parceiras e "Comprar" para venda direta) documentados como ativos.
  - Fluxo de compra interna atualizado com o status implementado via ADR-0037.
- **Seção 5.1 (Conta do Visitante):**
  - Removido `[PLANEJADO]` do cabeçalho.
  - Seção atualizada descrevendo a implementação ativa com autenticação convencional e Google Sign-In, cookie isolado `customerToken` (`scope: 'customer'`) e painel de pedidos.
- **Seção 6 (Origem dos Dados):**
  - Atualizada a menção a Vendas Internas como ativas e sincronizadas via webhook com Mercado Pago.

### 25.4. Resultados das Validações Executadas
1. **Jest Suite Completa (`npm test`):**
   - **Resultado:** 226 suítes passaram, 0 falharam (6 skipped intencionais).
   - **Total de Testes:** 1.814 testes aprovados (84 skipped).
   - **Tempo:** 111.691 s.
2. **Knip (`npm run knip`):**
   - **Resultado:** *✂️ Excellent, Knip found no issues.*
3. **Actionlint (`npm run lint:workflows`):**
   - **Resultado:** 100% aprovado sem erros de sintaxe ou schema nos workflows.

# Relatório de Auditoria Semanal — Ciclo 2 (16/11/2026)
## Fluxo de Trabalho do OpenCode e Antigravity e Plano de Melhoria dos Agentes

## 1. Identificação da Auditoria
- **Projeto:** O CAMINHAR COM DEUS (`/home/gus/projetos/Caminhar`)
- **Data e Horário da Execução:** 16/11/2026, 08:00:20 (America/Sao_Paulo)
- **Período Analisado:** de 09/11/2026, 08:00:20 até 16/11/2026, 08:00:20 (America/Sao_Paulo)
- **Amplitude Efetiva:** 7 dias completos (168 horas retroativas).
- **Responsáveis:** Agentes OpenCode (oh-my-opencode-slim) e Antigravity (Google DeepMind).
- **Status da Auditoria:** Análise, diagnóstico e elaboração de Plano de Ação concluídos. Nenhuma implementação foi executada nos arquivos de origem.

---

## 2. Período Analisado
- **Data/Hora Inicial:** 09/11/2026, 08:00:20 (America/Sao_Paulo)
- **Data/Hora Final:** 16/11/2026, 08:00:20 (America/Sao_Paulo)
- **Dias Efetivamente Abrangidos:** 7 dias completos.
- **Diferenciação Crítica:**
  - *Referências estruturais:* Regras vigentes consolidadas em `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` e `docs/ARQUITETURA_SITE_PUBLICO.md`.
  - *Evidências operacionais:* Commits do Git, execuções de testes, logs de auditoria, ADRs e atividades registradas exclusivamente na janela temporal dos últimos 7 dias.

---

## 3. Objetivo da Análise
Executar uma análise profunda, completa e criteriosa de todo o fluxo de trabalho realizado pelo **OpenCode e pelo Antigravity** no projeto Caminhar nos últimos 7 dias. Compreender como os processos estão organizados e executados, identificar o que funciona corretamente, reconhecer falhas e dificuldades operacionais, verificar os mecanismos de prevenção e correção existentes, e propor um **Plano de Ação detalhado** para aprimoramento contínuo dos três arquivos de referência, sem realizar nenhuma alteração de código ou documentação de origem nesta etapa.

---

## 4. Fontes Consultadas e Evidências Disponíveis
1. **Documentação Normativa e de Arquitetura:**
   - `/home/gus/projetos/Caminhar/AGENTS.md` (regras do projeto, mapa de consulta, lanes de trabalho, gates de qualidade).
   - `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (painel `/admin`, 11 abas, RBAC, auditoria, Gestão de Vendas).
   - `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (vitrine pública, checkout transparente, reconciliação ativa, conta de visitante).
2. **Histórico do Git (Últimos 7 Dias — 13 Commits Registrados):**
   - `c35e393` (15/11 19:45): *fix(bench): consolidate citation resolver, validate reserve chain, unblock lint:chars*
   - `f46ebf4` (14/11 15:35): *ATT - Melhorias no Pagamento* (reconciliação ativa, ADR-0041, normalização de ticket_url de boletos)
   - `fa5b948` (14/11 00:08): *test(bench): give the papel runner E2E fixture the memory-off config*
   - `83be1f6` (14/11 00:07): *fix(bench): keep the measurement project unreadable to the model* (isolamento estrito de memória)
   - `fccb2a4` (13/11 23:53): *docs(models): close the longcat orchestrator cell in ADR-0008* (correção em pontuar.js para citações em tabela)
   - `819bcb1` (13/11 23:11): *ATT - Mercado Pago* (ADRs 0038, 0039, 0040 — integração Orders API /v1/orders, webhook estrito, tokenização)
   - `b88173b` (13/11 07:53): *docs(models): close four of five longcat cells in ADR-0008*
   - `82b22aa` (12/11 11:05): *docs(models): correct longcat table for the orchestrator cell that never ran*
   - `aa138c6` (12/11 11:02): *docs(models): record partial longcat measurement in ADR-0008*
   - `f15e9ae` (12/11 10:29): *feat(models): add catalog preflight and document retention per model* (npm run models:check, troca mimo -> minimax)
   - `adf05a4` (11/11 23:04): *bench(models): rerun 12x5 free batch and reassign oracle/designer*
   - `85a9104` (11/11 13:32): *ATT - Env.Example*
   - `93d34c6` (11/11 09:45): *ATT - Melhorias em processos internos* (consolidação do Ciclo 1 de melhorias de agentes)
3. **Decisões de Arquitetura (ADRs Criados/Atualizados no Período):**
   - `ADR-0008`: Atribuição de modelos free por papel, avaliação empírica, preflight de catálogo e cadeia de reserva.
   - `ADR-0038`: Webhook do Mercado Pago só aprova com status confirmado na API (eliminação de auto-aprovação insegura).
   - `ADR-0039`: Alinhamento de schema de pedidos/clientes, tokenização SDK v2 Mercado Pago e rollback atômico de estoque.
   - `ADR-0040`: Integração Mercado Pago via Orders API (/v1/orders) em substituição a preferências legadas.
   - `ADR-0041`: Reconciliação ativa de pagamentos e webhook fallback (mecanismo pull complementar ao push).
4. **Memória de Longo Prazo e Continuidade:**
   - `ai-memory`: briefing de decisões (`decisions/2026-11-09-vendas-internas-mercadopago-contas-clientes.md`, `decisions/2026-11-11-revisao-catalogo-free-bateria-12x5.md`, `decisions/2026-11-07-aviso-worker-jest-timeout-saida.md`), handoff de continuidade de pagamentos e registros de sessões anteriores.
5. **Gates de Qualidade e Ferramental de Diagnóstico:**
   - `npm run knip`: varredura de exports/código morto (status: zero defeitos).
   - `npm run lint:workflows`: validação de workflows do GitHub Actions via actionlint (status: 100% aprovado).
   - `npx jest tests/unit/scripts/check-model-catalog.test.js tests/unit/scripts/bench-citacoes.test.js`: 29 testes unitários dos scripts de diagnóstico aprovados.
   - `npm run models:check`: diagnóstico do catálogo de modelos do OpenCode.

---

## 5. Limitações Encontradas Durante a Investigação
1. **Disponibilidade do binário `opencode` por ambiente:** O comando `npm run models:check` invoca diretamente `execFileSync('opencode', ...)`. No ambiente de execução do Antigravity (ou em containers de CI sem o CLI global do OpenCode instalado), a execução falha com `ENOENT`. Essa limitação é operacional/ambiental, e não lógica: os testes unitários do script passam com 100% de sucesso.
2. **Ambiente Sandbox sem túnel HTTPS externo:** O sandbox de execução não expõe porta pública (ngrok/cloudflared), impedindo o disparo de webhooks assíncronos remotos do Mercado Pago em tempo real contra a máquina de teste local. Isso foi mitigado com a introdução da reconciliação ativa (ADR-0041) e testes integrados com mocks detalhados.

---

## 6. Compreensão da Estrutura Atual dos Agentes
- **Papéis Especializados (oh-my-opencode-slim):**
  - `orchestrator`: Planeja, consulta a memória, delega para as lanes e reconcilia as entregas. Não implementa trechos grandes. Modelo primário: `deepseek-v4.1-flash-free` (reserva: `nemotron-3.5-super-vl-free`, desde 23/11/2026 — o `glm-5.3-flash-free` saiu do catálogo).
  - `explorer`: Mapeia o repositório e realiza pesquisas externas. Não edita arquivos.
  - `designer`: Responsável pela consistência de UI/UX segundo o `design-system/MASTER.md` e tokens de `pages/styles/variables.css`.
  - `fixer`: Implementa tarefas bem delimitadas e codifica com precisão. Não toma decisões estruturais de arquitetura ou design.
  - `oracle`: Revisa código, bugs, aderência ao Front-End Checklist e conformidade com as regras de proteção.
- **Antigravity (Google DeepMind):**
  - Atua com visão sistêmica, ampla capacidade de análise multimodal, ferramentas avançadas de diagnóstico e auditoria minuciosa de processos e qualidade.
- **Divisão de Responsabilidades e Regras de Proteção:**
  - A verdade funcional está particionada com rigor: `AGENTS.md` governa os processos dos agentes; `ARQUITETURA_SITE_PRIVADO.md` governa o painel administrativo; `ARQUITETURA_SITE_PUBLICO.md` governa o portal público.

---

## 7. Diagnóstico do `AGENTS.md`
- **Pontos Fortes:**
  - Mapa de consulta (§0.1) objetivo, reduzindo overhead de leitura em tarefas isoladas.
  - Regra de proteção (§0.2) preserva a integridade estrutural das rotas e exige atualização do documento de arquitetura em mudanças estruturais.
  - Inclusão no Ciclo 1 (§7, item 1) da obrigatoriedade de testes de integração para pagamentos, webhooks e autenticação.
  - Inclusão do passo 6 em §0.3 exigindo checagem de modelos com `npm run models:check`.
- **Fragilidades e Lacunas Identificadas:**
  - **Falta de instrução sobre o contexto de execução de `npm run models:check`:** O passo 6 de §0.3 orienta rodar o comando sem ressalvar que ele depende estritamente do CLI `opencode` presente no PATH. Quando executado pelo Antigravity ou em ambientes de CI, gera erro `spawnSync opencode ENOENT`, podendo induzir o agente a supor que a branch está corrompida.
  - **Ausência de protocolo explícito para validação de integridade de Schema de Banco:** Conforme demonstrado no ADR-0039, o schema drift em `customers` e `orders` passou desapercebido pelos testes unitários porque mockavam `lib/infra/db.js`. O `AGENTS.md` deve orientar a execução de `node scripts/validate-schema.js` ou validação direta com o PostgreSQL real em alterações de persistência.
  - **Falta de diretriz sobre o isolamento do `ai-memory` em tarefas de benchmark:** O `AGENTS.md` detalha bem o uso do ai-memory no fluxo normal, mas não deixava explícito o risco de leitura cruzada em ambientes replicados/benches (sanado no código pelo ADR-0035/commit `83be1f6`).

---

## 8. Diagnóstico da Arquitetura do Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md`)
- **Pontos Fortes:**
  - Atualização exemplar realizada no commit `f46ebf4` (14/11/2026), documentando o botão **"Sincronizar MP"** (`GET /api/admin/orders?sync=1`), a reconciliação ativa (ADR-0041) e a expansão dos status de pagamento (`Autorizado`, `Contestado`).
  - Mapeamento preciso das 11 abas e regras estritas de proteção do usuário `admin` e RBAC.
- **Fragilidades e Lacunas Identificadas:**
  - O documento está em excelente estado e alinhado ao código. A única oportunidade é manter a tabela da seção 8 (§8 — Estado atual e inconsistências) atualizada com o fechamento das pendências de pagamento já validadas no Sandbox.

---

## 9. Diagnóstico da Arquitetura do Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md`)
- **Pontos Fortes:**
  - Atualização impecável realizada em 14/11/2026 (`f46ebf4`), documentando a reconciliação ativa na API (`/api/customer/orders`), o botão **"Verificar pagamento agora"**, o polling de status no checkout e a função de sanitização de links de boletos (`normalizeMercadoPagoTicketUrl`).
- **Fragilidades e Lacunas Identificadas:**
  - A tabela de pendências (§7, item 25) registra com precisão os itens em aberto: validação de cartão de crédito/débito no Sandbox (valor mínimo R$ 0,50) e recebimento de webhook em URL pública real via túnel.
  - O documento não apresenta inconsistências textuais ou estruturais com o código comitado.

---

## 10. Análise da Integração entre as Documentações
- A integração entre os três arquivos operou perfeitamente nos últimos 7 dias. Durante a grande rodada de melhorias de pagamento (ADRs 0038, 0039, 0040 e 0041), ambos os documentos de arquitetura (`ARQUITETURA_SITE_PUBLICO.md` e `ARQUITETURA_SITE_PRIVADO.md`) foram atualizados em sincronia no commit `f46ebf4`, respeitando rigorosamente a regra §0.2 do `AGENTS.md`.

---

## 11. Diagnóstico do Fluxo Operacional do OpenCode
- **Pontos Fortes:**
  - Excelente condução na implementação da tokenização via SDK v2 do Mercado Pago no cliente (`pages/checkout/[id].js`) e no desacoplamento de webhooks com fail-closed em produção (ADR-0038).
  - Capacidade analítica avançada na resolução de falso-positivos de benchmarking (`scripts/bench/citacoes.js`, `conferir.js`, `pontuar.js`).
- **Dificuldades e Ocorrências:**
  - **Timeout e falta de delegação do modelo `glm-5.3-flash-free` e `longcat-2.5-free` no papel de `orchestrator`:** O bench identificou que o GLM não realiza chamadas à ferramenta `subagent`, realizando o trabalho de forma monolítica. O `AGENTS.md` e o preset foram devidamente alertados (ADR-0008).
  - **Falso negativo de pontuação:** `pontuar.js` quebrava quando o modelo formatava caminhos e linhas em colunas separadas de tabela markdown (`arquivo | :linha`).
  - **Contaminação de memória em bench:** A cópia isolada de teste conseguia consultar o projeto real no `ai-memory`, exigindo a criação de trava estrita (`exigirIsolamentoDeBench`).

---

## 12. Diagnóstico do Fluxo Operacional do Antigravity
- **Pontos Fortes:**
  - Rigor analítico na execução de comandos de verificação (`git log`, `git status`, `knip`, `actionlint`, `jest`).
  - Fiel observância às restrições de "NÃO IMPLEMENTAR" impostas nas solicitações de auditoria, preservando a árvore de trabalho limpa.
  - Raciocínio holístico cruzando histórico git, ADRs e estado dos arquivos locais.

---

## 13. Erros e Ocorrências Identificados nos Últimos 7 Dias
1. **Divergência de Schema (Schema Drift — ADR-0039):** Consultas SQL de domínio referenciavam colunas inexistentes na migração `023`. Testes unitários antigos não pegavam por utilizarem mock em `lib/infra/db.js`.
2. **Auto-Aprovação Indevida de Pagamento (ADR-0038):** O endpoint de webhook do Mercado Pago assumia `'approved'` por fallback na ausência de resposta da API ou em erros de rede. Corrigido com exigência de status confirmado pela API em produção.
3. **URL Quebrada de Boleto no Sandbox Mercado Pago (ADR-0041):** A API do Mercado Pago retornava `ticket_url` com `/staging/payments/` em vez de `/sandbox/payments/`, gerando erro 503 ao usuário final. Corrigido com `normalizeMercadoPagoTicketUrl`.
4. **Dessincronia de Pedidos em Ambiente Local (ADR-0041):** Pagamentos aprovados no sandbox não chegavam ao `localhost` devido à impossibilidade de entrega de webhook sem túnel HTTPS. Corrigido pela introdução de reconciliação ativa (pull).
5. **Falso Negativo no Avaliador de Citações do Bench (commit `fccb2a4` e `c35e393`):** Respostas de modelos com caminhos e linhas em tabelas markdown eram marcadas como erradas por `pontuar.js`. Corrigido com normalização de citações em tabela.
6. **Leitura Cruzada de Memória em Ambiente de Teste Replicado (commit `83be1f6`):** Sessões de bench liam memórias antigas via MCP `ai-memory`. Corrigido desabilitando o MCP na cópia e inserindo a guarda `exigirIsolamentoDeBench`.
7. **Falha de Execução de `npm run models:check` em Ambientes sem o CLI `opencode`:** Execução falha com `ENOENT` no Antigravity e ambientes sem `opencode` global.

---

## 14. Rotinas e Procedimentos que Estão Funcionando Corretamente
- **Pipeline de Gates Estáticos:** Knip (`npm run knip`) e Actionlint (`npm run lint:workflows`) mantêm 100% de conformidade.
- **Suíte de Testes Unitários e Integrados:** Execução com alta estabilidade e sem vazamento de timers de workers.
- **Governança de Decisões via ADR:** Todos os desvios técnicos complexos foram formalizados em ADRs (`0038` a `0041`).
- **Sincronização Bidirecional de Arquiteturas:** Atualização simultânea das documentações pública e privada ao alterar recursos compartilhados.

---

## 15. Mecanismos de Prevenção e Correção Existentes
- **Preflight de Catálogo de Modelos (`scripts/diagnostics/check-model-catalog.js`):** Valida modelos primários e secundários contra o catálogo ativo, prevenindo quebras silenciosas por `provider.no-route`.
- **Guarda de Isolamento de Benchmarks (`scripts/bench/runner-comum.js`):** Bloqueia a execução se o MCP de memória estiver ativo na cópia isolada.
- **Reconciliação Ativa e Fallback de Webhook (`lib/payment/reconcile-orders.js`):** Evita que pedidos fiquem presos em pendência quando webhooks falham ou atrasam.
- **Lock Transacional Atômico (`SELECT ... FOR UPDATE`):** Previne concorrência e venda duplicada de estoque físico em `lib/domain/orders.js`.

---

## 16. Oportunidades de Melhoria Identificadas

| ID | Categoria | Descrição da Oportunidade | Evidências / Causa | Consequências | Melhoria Recomendada | Arquivo Envolvido | Prioridade |
|---|---|---|---|---|---|---|---|
| **OP-01** | Instruções e Orientações | Tratamento de compatibilidade em `npm run models:check` para ambientes sem o CLI `opencode` instalado. | Falha de execução com `ENOENT` no Antigravity ao rodar o comando indicado em §0.3 de `AGENTS.md`. | Agentes podem interromper o fluxo ou inferir erroneamente que a árvore está corrompida. | Esclarecer no `AGENTS.md` que o comando deve ser executado no ambiente onde o CLI `opencode` está disponível, ou orientar fallback gracioso. | `AGENTS.md` | **Média** |
| **OP-02** | Prevenção de Erros / Processos | Instituir diretriz obrigatória de validação de schema real (`validate-schema.js`) antes de entregas com mutação de banco. | Schema drift identificado no ADR-0039 em colunas de `customers` e `orders` que passou batido por mocks de banco nos testes. | Risco de quebra em tempo de execução em consultas SQL diretas quando novos campos são adicionados. | Incluir na Definição de Pronto (§7) a verificação de integridade de queries SQL com o schema canônico ou via `scripts/validate-schema.js`. | `AGENTS.md` | **Alta** |
| **OP-03** | Confiabilidade e Governança | Documentar diretriz de isolamento de memória e mitigação de alucinações históricas em ambientes de replicação/testes. | Descoberta registrada no commit `83be1f6` onde `ai-memory` vazava histórico de sessões em cópias de teste. | Risco de agentes consumirem dados de testes ou sessões antigas como se fossem verdade do código atual. | Reforçar na Seção 3 de `AGENTS.md` a proibição de acionar a memória do projeto em árvores de benchmark/medição. | `AGENTS.md` | **Média** |
| **OP-04** | Documentação e Manutenção | Fechamento e consolidação de itens de validação de pagamento na tabela de pendências de `ARQUITETURA_SITE_PUBLICO.md`. | Itens 23 e 24 do §7 resolvidos com sucesso no ADR-0041 (reconciliação ativa e ticket_url); item 25 requer testes de cartão. | Histórico de pendências acumula itens já sanados sem sumário executivo de conclusão. | Consolidar no §7 os itens resolvidos e destacar claramente o que resta aberto para autorização futura (item 25). | `docs/ARQUITETURA_SITE_PUBLICO.md` | **Baixa** |

---

## 17. Quantidade de Ocorrências e Oportunidades por Categoria
- **Instruções e Orientações:** 1 oportunidade (OP-01 — Média).
- **Prevenção de Erros e Processos:** 1 oportunidade (OP-02 — Alta).
- **Confiabilidade e Governança:** 1 oportunidade (OP-03 — Média).
- **Documentação e Manutenção:** 1 oportunidade (OP-04 — Baixa).
- **Total:** 4 oportunidades de melhoria mapeadas.

---

## 18. Conclusão Geral
O fluxo de trabalho dos agentes OpenCode e Antigravity nos últimos 7 dias demonstrou um salto de robustez excepcional. A arquitetura de integração com o Mercado Pago foi completamente refundada sobre padrões de excelência: adoção da Orders API oficial, tokenização no cliente, eliminação de fallback inseguro de aprovação (ADR-0038), reconciliação ativa (ADR-0041) e tratamento de inconsistências de links do Sandbox.
Os erros detectados foram rapidamente convertidos em mecanismos definitivos de prevenção (como o preflight de catálogo de modelos e a guarda de isolamento de memória em benchmarks).
As melhorias propostas são cirúrgicas e têm foco em blindar os processos de validação de schema SQL no `AGENTS.md` e garantir clareza no uso de utilitários de diagnóstico entre diferentes ambientes.

---

## 19. Plano de Ação por Arquivo

### 19.1. Arquivo: `/home/gus/projetos/Caminhar/AGENTS.md`
- **Objetivo:** Adicionar verificação de schema real na Definição de Pronto e esclarecer os pré-requisitos de execução de `npm run models:check`.
- **Seção Afetada 1:** §0.3, passo 6.
  - *Situação Atual:* "Antes de confiar num modelo por papel, rode `npm run models:check`..."
  - *Melhoria Proposta:* Esclarecer que o script consulta o CLI global `opencode` e que, em ambientes onde o binário não estiver no PATH (ex.: containers ou ferramentas auxiliares), o teste unitário `npx jest tests/unit/scripts/check-model-catalog.test.js` valida a lógica do parser.
- **Seção Afetada 2:** §7 (Definição de pronto), item 1.
  - *Situação Atual:* "Código compila/roda; testes existentes passam (incluindo testes de integração para APIs e fluxos críticos de pagamento/webhook e autenticação quando alterados)."
  - *Melhoria Proposta:* Complementar com a exigência de validação de compatibilidade com o schema canônico (`node scripts/validate-schema.js` ou execução de testes com banco PostgreSQL ativo) quando houver alteração em tabelas, consultas SQL ou camadas de domínio (`lib/domain/`).

### 19.2. Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`
- **Status:** **Manter inalterado.** O arquivo já reflete integralmente a implementação ativa da Gestão de Vendas, botões de reconciliação e auditoria (atualizado em 14/11/2026). Não há divergências operacionais a tratar.

### 19.3. Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`
- **Status:** **Preservação prioritária / Ajuste pontual futuro.** O documento está rigorosamente sincronizado com os ADRs 0038-0041. Quando os testes de cartão de crédito e débito no Sandbox forem autorizados e concluídos pelo operador, o item 25 do §7 poderá ser arquivado como resolvido.

---

## 20. Dependências, Impactos e Riscos
- **Dependências:** Nenhuma dependência externa ou alteração de pacotes npm.
- **Impacto no OpenCode:** Ganho de segurança em alterações de banco de dados, impedindo bugs de schema drift.
- **Impacto no Antigravity:** Clareza imediata sobre quais comandos de diagnóstico dependem de binários externos, evitando interpretações equivocadas de erro.
- **Riscos Mitigados:** Eliminação do risco de quebra de queries SQL em produção por falta de conferência contra o schema real.

---

## 21. Sequência Recomendada de Implementação
1. Aprovação formal do presente Plano de Ação pelo operador.
2. Atualização pontual do `AGENTS.md` (§0.3 passo 6 e §7 item 1).
3. Execução dos gates de validação (`npm run knip`, `npm run lint:workflows`, `npx jest tests/unit/scripts/check-model-catalog.test.js`).
4. Registro de conclusão no relatório.

---

## 22. Critérios de Validação
- O `AGENTS.md` permanece conciso, direto e sem duplicações.
- O gate de código morto (`knip`) e linters continuam passando com zero erros.
- Os agentes conseguem seguir os passos da Definição de Pronto sem ambiguidades operacionais.

---

## 23. Revisão Final do Plano de Ação
- A revisão confirma que o escopo é estritamente documental e preventivo.
- Nenhuma alteração não autorizada foi executada nos arquivos de origem.
- O histórico de auditoria anterior (Ciclo de 09/11/2026) foi integralmente preservado.

---

## 24. Pendências que Dependem de Análise ou Autorização Futura
1. **Validação de Cartão de Crédito e Débito no Sandbox Mercado Pago (Item 25 do §7 do Site Público):** Aguarda bateria de testes manuais pelo operador com cartões de teste do Mercado Pago (valor >= R$ 0,50).
2. **Entrega de Webhook Real com Túnel HTTPS Público:** Depende da autorização do usuário para subir túnel ngrok/cloudflared em ambiente local.
3. **Aba "Em Desenvolvimento" no Site Público:** Permanece visível e desabilitada conforme regra de proteção §8.

---

## 25. Registro da Implementação — Ciclo 2 (16/11/2026, 11:30, America/Sao_Paulo)

Autorização do operador: implementar o tratamento das 7 ocorrências da seção 13 e atualizar os documentos necessários. Antes de editar, as premissas da auditoria foram conferidas no código; três estavam imprecisas e foram corrigidas (ver 25.3).

### 25.1. Situação de cada ocorrência

| # | Ocorrência | Correção no código (anterior à auditoria) | Ação documental desta implementação | Status |
|---|---|---|---|---|
| 1 | Schema drift em `customers`/`orders` (ADR-0039) | `819bcb1` alinhou as consultas à migration `023` | `AGENTS.md` §7, item 1: SQL novo/alterado em `lib/domain/` ou migration exige `npm run test:db:container` (PostgreSQL real) ou o job `test-db-coverage.yml`; sem `*.db.test.js` da tabela, registrar o risco no resumo | **Resolvida** (prevenção documentada) |
| 2 | Webhook aprovava pagamento por fallback (ADR-0038) | `819bcb1` | `ARQUITETURA_SITE_PUBLICO.md` §8: nova regra de proteção — pedido só vira pago com status confirmado na API do Mercado Pago | **Resolvida** (invariante protegida) |
| 3 | `ticket_url` do Sandbox em `/staging/` (erro 503) | `f46ebf4` (`normalizeMercadoPagoTicketUrl`) | Nenhuma: já documentada no §7, item 24, do Site Público | **Resolvida** (sem ação) |
| 4 | Pedido local dessincronizado sem webhook (ADR-0041) | `f46ebf4` (reconciliação ativa) | Nenhuma: já documentada no §3.5 e no §7, item 23, do Site Público e no §4.8 do Site Privado | **Resolvida** (sem ação) |
| 5 | Falso negativo do `pontuar.js` com citação em tabela | `fccb2a4` e `c35e393` | Nenhuma: instrumento de bench, documentado no ADR-0008 e em `scripts/bench/orchestrator/LEIA-ME.md` | **Resolvida** (sem ação) |
| 6 | Bench lia a memória das execuções anteriores | `83be1f6` (`exigirIsolamentoDeBench`, fail-closed antes do spawn) | Nenhuma: a guarda no código já bloqueia; uma regra no `AGENTS.md` duplicaria a proteção e gastaria contexto em toda sessão | **Resolvida** (sem ação) |
| 7 | `npm run models:check` falha com `ENOENT` fora do host do OpenCode | `--standalone` como padrão + código de saída `2` (23/11/2026) | `AGENTS.md` §0.3, passo 6: `ENOENT` = "não verificado" (saída `2`, distinta de falha real `1`), nunca "aprovado"; não substituir por testes unitários. O preflight lê a config **do disco** (`--standalone`, padrão) e `--service` mostra o host em execução. O passo também cita a cadeia de reserva, validada desde `c35e393` | **Resolvida** (instrução e código) |

### 25.2. Status das oportunidades da seção 16

| ID | Status | Observação |
|---|---|---|
| OP-01 | **Concluída, com ajuste** | A proposta original (usar o teste unitário como alternativa) daria falsa garantia: o teste valida o parser, não o catálogo. O texto aplicado manda relatar "não verificado". |
| OP-02 | **Concluída, com ajuste** | A proposta original citava `validate-schema`, que não detecta o defeito do ADR-0039 (ver 25.3). O texto aplicado aponta os testes com banco real. |
| OP-03 | **Descartada** | Já coberta pela guarda fail-closed `exigirIsolamentoDeBench`, com testes. |
| OP-04 | **Pendente** | Depende dos testes de cartão no Sandbox (item 25 do §7 do Site Público). |

### 25.3. Errata da auditoria do Ciclo 2

1. **`validate-schema` (seções 7, 16 e 19.1):** `npm run validate-schema` (`scripts/cli/validate-schema.js` → `scripts/validate-schema.js`) compara as colunas do **banco vivo** com a lista `EXPECTED_SCHEMA`. Ele **não** lê as consultas SQL de `lib/domain/`, então não teria pego o defeito do ADR-0039 (consulta citando coluna inexistente). Quem pega são os testes `*.db.test.js` (`npm run test:db:container`, Testcontainers).
2. **Ocorrência 3 (seção 13):** a correção do `ticket_url` não faz parte do ADR-0041. Foi entregue no commit `f46ebf4` e está documentada no §7, item 24, do Site Público.
3. **Seção 19.3:** o Site Público não ficou inalterado. Recebeu uma regra de proteção (ocorrência 2) e a data de "Última atualização" passou para 2026-11-16. O Site Privado segue sem alteração.

### 25.4. Arquivos alterados

- `AGENTS.md` — cabeçalho (inclusão do Antigravity), §0.3 (passo 6), §2 (operação fora do slim), §5 (escopo do MCP `frontend-checklist`) e §7 (item 1).
- `docs/ARQUITETURA_SITE_PUBLICO.md` — §8 (uma regra nova) e data de "Última atualização".
- `docs/melhoria_agente.md` — esta seção.
- `tests/integration/domain/customers.db.test.js` — nova suíte de integração com PostgreSQL real via Testcontainers cobrindo todas as funções de `lib/domain/customers.js` e constraints da migração `023`.
- `tests/integration/domain/orders.db.test.js` — nova suíte de integração com PostgreSQL real via Testcontainers cobrindo todas as funções de `lib/domain/orders.js`, locks transacionais (`SELECT ... FOR UPDATE`), reserva/devolução atômica de estoque, `JOIN customers` e idempotência de `payment_webhook_events`.
- **Inalterado:** `docs/ARQUITETURA_SITE_PRIVADO.md`.

Não houve mudança estrutural (§0.2, regra 5) nem decisão de arquitetura nova: a regra de proteção do Site Público só torna visível uma decisão que já existe (ADR-0038). Portanto, nenhum ADR novo.

### 25.5. Pendências novas (dependem de autorização)

1. **`orders` e `customers` sem teste com banco real — IMPLEMENTADA / EXECUÇÃO EM CONTAINER PENDENTE (16/11/2026, 11:54):** com autorização do operador, foram implementados `tests/integration/domain/customers.db.test.js` (6 casos) e `tests/integration/domain/orders.db.test.js` (6 casos), integrados automaticamente ao script `npm run test:db:container` (`jest.config.db.js`) e ao workflow `.github/workflows/test-db-coverage.yml`. Validados estaticamente com ESLint, Knip, Actionlint, `lint:chars` e pelo runner `jest.config.db.js` (auto-skip seguro quando Docker está inacessível no sandbox local). **Pendente:** execução de `npm run test:db:container` com Docker ativo pelo operador para validar as 12 asserções ao vivo contra o container `postgres:15`.
2. **`AGENTS.md` não cita o Antigravity — CONCLUÍDA (16/11/2026, 11:46):** com autorização do operador, o cabeçalho de `AGENTS.md` passou a listar explicitamente o Antigravity, o §2 documentou que fora do `oh-my-opencode-slim` o agente acumula os papéis em sequência (planejamento/memória → design → implementação → revisão), e o §5 esclareceu o comportamento quando o MCP remoto `frontend-checklist` não está presente no host.


---

# Relatório de Auditoria Semanal — Ciclo 3 (23/11/2026)
## Fluxo de Trabalho do OpenCode e Antigravity e Plano de Melhoria dos Agentes

## 1. Identificação da Auditoria
- **Projeto:** O CAMINHAR COM DEUS (`/home/gus/projetos/Caminhar`)
- **Data e Horário da Execução:** 23/11/2026, 08:00:43 (America/Sao_Paulo / BRT, `-03:00`)
- **Período Analisado:** de 16/11/2026, 08:00:43 até 23/11/2026, 08:00:43 (America/Sao_Paulo / BRT)
- **Amplitude Efetiva:** 7 dias completos (168 horas retroativas).
- **Agentes Auditados:** OpenCode (`oh-my-opencode-slim`) e Antigravity (Google DeepMind).
- **Executor desta Auditoria:** Antigravity (rotina semanal de diagnóstico — modo exclusivamente analítico).
- **Status da Auditoria:** Análise, diagnóstico e Plano de Ação concluídos e revisados. **Nenhuma implementação ou alteração nos arquivos de origem foi executada.**

---

## 2. Período Analisado
- **Data/Hora Inicial:** 16/11/2026, 08:00:43 `-03:00` (`America/Sao_Paulo`)
- **Data/Hora Final:** 23/11/2026, 08:00:43 `-03:00` (`America/Sao_Paulo`)
- **Quantidade de Dias Efetivamente Abrangidos:** 7 dias.
- **Diferenciação Estrita entre Referências e Evidências:**
  - **Referências estruturais (lidas integralmente, independentemente da data de modificação):** `AGENTS.md` (264 linhas), `docs/ARQUITETURA_SITE_PRIVADO.md` (446 linhas; última atualização `2026-11-22`) e `docs/ARQUITETURA_SITE_PUBLICO.md` (251 linhas; última atualização `2026-11-22`), complementadas por `docs/AGENTS_OPERACAO.md`, `CLAUDE.md`, `.ai-memory.toml`, `opencode.jsonc` e `.opencode/oh-my-opencode-slim/*_append.md`.
  - **Evidências operacionais (estritamente da janela de 7 dias):** 40 commits no Git (de `b37c9f1` em 16/11/2026 11:58:44 `-0300` até `ee4ed2e` em 22/11/2026 17:18:50 `-0300`), ADRs criados ou atualizados no período (`0042`, `0043`, atualizações em `0037` e `0041`), auditorias produzidas na janela (`docs/retorno_da_semana.md`, `docs/melhoria_mercadopago.md`, `docs/melhoria_google.md`, `docs/melhoria_design.md` e §25 do Ciclo 2 em `docs/melhoria_agente.md`), logs locais de teste/cobertura de 22/11/2026 (17:16–17:18), gates estáticos rodados em modo somente leitura em 23/11/2026 e o contexto passivo injetado pelo hook `SessionStart` do `ai-memory` em 23/11/2026.

### Atualização de Status dos Itens Abertos do Ciclo 2 (16/11/2026)

| Item do Ciclo 2 | Situação anterior (16/11) | Status atualizado em 23/11/2026 | Evidência na janela |
|---|---|---|---|
| **OP-04** (`ARQUITETURA_SITE_PUBLICO.md` §7 item 25) | Pendente | **Resolvida (17–18/11/2026)** | Pedidos #22–#31 validados no Sandbox e webhook real via `cloudflared` gravado em `payment_webhook_events` (`id` 14, 16, 17, 19, 21, 23, 25, 27, 29, 31); `debit_card` direto mantido como decisão comercial opcional do recebedor (commits `dbcbbc0`, `6b69224`, `554c056`–`feb768a`). |
| **§24 item 1** (cartões Sandbox) | Pendente | **Resolvida (16–18/11/2026)** | Homologação completa documentada em `docs/melhoria_mercadopago.md` e `ARQUITETURA_SITE_PUBLICO.md` §7 item 25. |
| **§24 item 2** (webhook real via túnel HTTPS) | Pendente | **Resolvida (17/11/2026)** | Túnel `cloudflared` + Simulador de Notificações do Mercado Pago gravado no banco (`dbcbbc0`, `6b69224`). |
| **§24 item 3** (aba "Em Desenvolvimento") | Pendente | **Permanece pendente** | Mantida visível e desabilitada conforme regra de proteção §8 do Site Público. |
| **§25.5 item 1** (`.db.test.js` no Docker) | Pendente de execução | **Parcialmente reaberta** | Validada no CI `test-db-coverage.yml` (Runs `#128`, `#129`, `#132` para o código de 16/11), mas `lib/domain/customers.js` e `customers.db.test.js` receberam novo SQL em 19/11 (`f161227`), ainda pendente de confirmação com Docker/CI (`docs/melhoria_google.md` Ciclo 2 §3). |
| **§25.5 item 2** (`AGENTS.md` citar Antigravity) | Concluída | **Concluída (16/11/2026)** | Aplicada no cabeçalho, §2 e §5 de `AGENTS.md` (commit `b37c9f1`). |

---

## 3. Objetivo da Análise
Executar uma investigação profunda, completa e baseada em evidências de todo o fluxo operacional realizado pelo **OpenCode** e pelo **Antigravity** no projeto Caminhar nos últimos 7 dias, avaliando aderência às regras de `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` e `docs/ARQUITETURA_SITE_PUBLICO.md`, identificando falhas, recorrências, acertos e mecanismos de prevenção, para elaborar um **Plano de Ação detalhado** sem alterar nenhum arquivo de origem nesta execução.

---

## 4. Fontes Consultadas e Evidências Disponíveis
1. **Documentos de referência estrutural (lidos na íntegra):**
   - `/home/gus/projetos/Caminhar/AGENTS.md` (L1–264).
   - `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (L1–446).
   - `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (L1–251).
2. **Documentos operacionais e configurações dos agentes:**
   - `docs/AGENTS_OPERACAO.md`, `CLAUDE.md` (`@AGENTS.md`), `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim/{orchestrator,explorer,designer,fixer,oracle}_append.md` e `.agents/skills/ai-memory-retrieval/SKILL.md`.
3. **Histórico Git (40 commits de 16/11 11:58 a 22/11 17:18 BRT):**
   - **16/11:** `b37c9f1` (implementação Ciclo 2 + `.db.test.js`), `dc77185` (Retorno da Semana + `NÃO VERIFICADO` em `models:check` + guarda SQL estática + `checkout.cy.js`), `905712e` (`melhoria_mercadopago.md`), `01a4a3f` (fix overload `cy.intercept`), `9289fb0` (estrutura), `dbcbbc0` (Ação 03 webhook/túnel).
   - **17/11:** `6b69224` (validação real de webhook via `cloudflared` + Pedido #22).
   - **18/11:** `8b5da20` (bump `jsdom` 31 / `next` 16.4.6 / `eslint` 10.15 / `cypress` 16.3 / `knip` 6.45 + fix `LazyIframe.test.js`), `b3e06eb` (Docs/CHANGELOG), `6e94332` (performance `/uploads/[...path].js` `ETag` + `res.end`), `eaeb298` (recalibração do gabarito do bench), e 9 commits incrementais de homologação Sandbox Mercado Pago (`554c056`, `711813c`, `c1c7219`, `2d425db`, `f28b4c3`, `fa8d2a9`, `6f1a785`, `6762b05`, `feb768a` — Pedidos #23–#31).
   - **19/11:** `60acbc2` (`.vscode/settings.json` `python.terminal.useEnvFile: true`), `80478dd` (Google GIS + CSP + COOP), `75fb1cb` (Standards CSS `CustomerPages`), `fad08f6` (ADR-0042 JWKS local), `7d68032` (isolamento env Jest `tests/setup-env.js` + `melhoria_google.md`), `3946444` (Docs), `cca0956` (skill `ai-memory`), `f161227` (implementação Ciclo 2 `melhoria_google.md`).
   - **20/11:** `a681cc5` (implementação `melhoria_design.md` — 24 tokens CSS, contraste AA, remoção de inline, `customer.md`, guard global `css-tokens.test.js`).
   - **21/11:** `c1dd831` (ajuste ordenação Produtos), `c64424a` (fix rolagem `ProductList`), `54ed1f3` (ajuste botão Voltar blog), `25081d9` (Visão Geral com 8 cards incluindo Gestão de Vendas e Produtos Internos), `00758a7` (filtro `modality=external` em Gestão de Produtos), `e934811` (ADR-0043 timeout de 1h no `/admin` + guarda 401 unificada), `c676098` (alinhamento botões/ícone/`exportToCSV` em `AdminSales`), `3547934` (Estrutura).
   - **22/11:** `28b6b17` (endurecimento de segurança em 13 rotas de API + atualização de `AGENTS.md`, `ARQUITETURA_*` e gabaritos de bench), `0091855` (integração `rate_limit:whitelist` em `lib/cache/cache.js`), `ee4ed2e` (pré-carregamento da contagem `Pedidos (0)` em `AdminSales`).
4. **ADRs e Relatórios produzidos/atualizados na janela:** `docs/adr/0041`, `0042`, `0043`, `0037`, `docs/adr/README.md`, `docs/retorno_da_semana.md`, `docs/melhoria_mercadopago.md`, `docs/melhoria_google.md`, `docs/melhoria_design.md`, `CHANGELOG.md`.
5. **Confronto direto no código-fonte:** `pages/admin.js`, `pages/minha-conta.js`, `components/Admin/AdminSales.js`, `components/Admin/AdminProducts.js`, `pages/api/products.js`, `pages/api/admin/fetch-ml.js`, `scripts/bench/ground-truth.js`, `package.json`.
6. **Logs locais e gates estáticos executados em modo somente leitura (23/11/2026):**
   - `logs/tests-output.log` (22/11 17:16) e `logs/coverage-output.log` (22/11 17:18): `241 passed, 8 skipped (249 total)` suítes; `2.090 passed, 96 skipped (2.186 total)` testes; `6 snapshots`.
   - `logs/eslint.log` (21/11 18:09): 0 bytes (0 erros/warnings).
   - Executados em 23/11/2026: `npm run knip` (`0 issues`), `npm run lint:workflows` (`actionlint 1.7.12`, OK), `npm run security:check-sql` (264 arquivos, OK), `npm run security:check-credentials` (102 arquivos, OK), `npm run lint:chars` (785 arquivos, OK), `npx jest tests/unit/scripts/bench-ground-truth.test.js tests/unit/tests-hygiene/css-tokens.test.js tests/unit/scripts/schema-sources.test.js` (`3 passed, 28 passed`), `npm run models:check` (`EXIT=1`, `status: NÃO VERIFICADO`, `spawnSync opencode ENOENT`, preset `zen` válido com 6 modelos e 1 reserva).
7. **Contexto passivo injetado pelo hook `SessionStart` do `ai-memory` (23/11/2026):** handoff pendente de `antigravity-cli` (23/11 00:17:10 BRT) relatando dúvida sobre `"Puxar Dados"` do Mercado Livre trazer apenas a primeira imagem; alerta de `_lint/report.md` (23/11 07:48:42 BRT) listando **20 warnings** na wiki; briefing de decisões pinadas.

---

## 5. Limitações Encontradas Durante a Investigação
1. **MCP `ai-memory` negado por permissão:** as chamadas `memory_briefing`, `memory_recent`, `memory_handoff_list`, `memory_read_page` e `memory_status` foram bloqueadas por negativa de permissão no MCP; não houve contorno. Por isso, não foi possível inspecionar a lista completa de sessões dos últimos 7 dias nem os 20 warnings de `_lint/report.md`.
2. **Histórico nativo de sessões anteriores indisponível:** no sandbox, `/home/gus/.gemini/antigravity/brain/` contém apenas a conversa atual, e não há acesso a logs locais de sessões do OpenCode (`~/.local/share/opencode`). Como todos os 40 commits têm autor único (`caminhar`), é **`NÃO DETERMINADO`** qual agente executou individualmente cada commit fora dos relatórios em `docs/` que identificam explicitamente o executor.
3. **Catálogo vivo do OpenCode não verificado:** `npm run models:check` sai com `ENOENT` fora do host do OpenCode (`status: NÃO VERIFICADO`), impedindo atestar em 23/11 que os 6 modelos + 1 reserva do preset `zen` permanecem disponíveis em `opencode models`.
4. **Sem Docker nem rede externa no sandbox:** `npm run test:db:container` (8 suítes `*.db.test.js`, 96 testes) e a API remota do GitHub Actions não puderam ser executados/consultados ao vivo.
5. **`.env*` não inspecionado (`AGENTS.md` §6):** valores reais de credenciais e chaves (como `ML_ACCESS_TOKEN` ou Client IDs do Google) não foram lidos.

---

## 6. Compreensão da Estrutura Atual dos Agentes
- **OpenCode (`oh-my-opencode-slim`):** opera com 5 papéis especializados (`orchestrator`, `explorer`, `designer`, `fixer`, `oracle`; com o antigo `librarian` fundido ao `explorer` desde 18/10/2026). Regras gerais ficam em `AGENTS.md`; matriz de pesquisa e regras de MCP ficam em `docs/AGENTS_OPERACAO.md` e `opencode.jsonc`; complementos por papel ficam em `.opencode/oh-my-opencode-slim/*_append.md`. Tem acesso ao CLI `opencode` (`models:check`), ao MCP remoto `frontend-checklist` (`orchestrator` e `oracle`) e ao `ai-memory`.
- **Antigravity:** explicitamente documentado em `AGENTS.md` (cabeçalho, §2 e §5) desde 16/11 (`b37c9f1`). Executa o ciclo de ponta a ponta acumulando os papéis em sequência (`planejamento/memória → design → implementação → revisão`), aplicando integralmente §0, §1 e §3–§7, usando os guardrails locais (`frontend-checklist-global` + `design-system/MASTER.md`) em vez do MCP remoto `frontend-checklist`, e relatando `"não verificado"` quando comandos dependem de `opencode` ou Docker ausentes no sandbox.
- **Hierarquia documental e acionamento:** `AGENTS.md` (§0.1–§0.3) atua como roteador central: mudanças no site público obrigam leitura integral de `ARQUITETURA_SITE_PUBLICO.md` + §7 (pendências) + §8 (proteção); mudanças no painel `/admin` obrigam leitura integral de `ARQUITETURA_SITE_PRIVADO.md` + §8 + §9; mudanças cruzadas ou em `components/UI/`, `pages/styles/` e rotas compartilhadas (`/api/settings`, `/api/products`, `/api/upload-image`, `/api/status`, `/api/uploads/[...path]`) exigem leitura dos dois documentos. Decisões arquiteturais oficiais vão para `docs/adr/` (`template.md`); recall e handoffs ficam no `ai-memory`.

---

## 7. Diagnóstico do `AGENTS.md`
- **Pontos Fortes (preservar):**
  - Mantido enxuto (98 linhas próprias fora dos blocos gerenciados `ai-memory` e `nextjs-agent-rules`) e atualizado com rigor em duas rodadas da semana (`b37c9f1` em 16/11 e `28b6b17` em 22/11).
  - Mapa "Onde buscar a verdade" (§0.1), regras de mudança estrutural (§0.2), roteiro de execução (§0.3), adaptação para Antigravity (§2 e §5), padrão de segurança em `pages/api/` (§6) e inclusão dos gates estáticos de segurança (`security:check-sql`, `security:check-credentials`) em §7.8 são claros e aplicáveis.
- **Fragilidades e Lacunas Identificadas (com evidências da semana):**
  1. **Escopo restrito do alerta do canário `bench-ground-truth.test.js` (§7 item 1):** atualmente menciona apenas rotas em `pages/api/` que adicionem/removam rotas ou desloquem `withAuth`/`requireAuth`/`createAdminHandler`. Na realidade (`scripts/bench/ground-truth.js`), o canário falha também ao deslocar âncoras em rotas sem auth como `pages/api/uploads/[...path].js` (o que ocorreu em `6e94332` → `eaeb298`), além de `next.config.js`, `proxy.js`, `lib/auth/auth.js`, `lib/api/permissions.js`, `design-system/MASTER.md`, `pages/styles/variables.css` e `components/UI/{Button,Input,BaseCard}.module.css`.
  2. **Ausência de verificação de specs E2E Cypress novos/alterados (§7 item 1):** `cypress/e2e/checkout.cy.js` (`dc77185`) quebrou o CI `e2e.yml` (`#137–#138`) por erro de overload em `cy.intercept`, corrigido em `01a4a3f` após rodar `npx cypress run --spec`.
  3. **Falta de referência ao guard global de CSS e aos overrides de página (§4 e §7 item 2):** a passada "Standards" (`75fb1cb`) corrigiu só `CustomerPages.module.css` e deixou 24 declarações inválidas em 3 arquivos irmãos (`OC-06`), além da falta do override `design-system/pages/customer.md` e da seção em `admin.md`. O guard `tests/unit/tests-hygiene/css-tokens.test.js` foi criado em `a681cc5`, mas `AGENTS.md` ainda não orienta usá-lo nem proíbe correções isoladas sem varrer arquivos irmãos.
  4. **Ausência de protocolo quando o MCP `ai-memory` é negado/indisponível (§3):** em 3 auditorias da semana (19/11 Google, 19/11 Design, 23/11 Agentes), as chamadas `ai-memory` foram negadas por permissão; `AGENTS.md` §3 manda consultar `memory_query`, mas não diz como degradar com honestidade (usar hook + código/Git, não contornar a negativa e registrar a limitação).
  5. **Ausência de regra explícita de precedência sobre os anexos de papel do OpenCode (§2):** `.opencode/oh-my-opencode-slim/designer_append.md` e `orchestrator_append.md` conflitam com `AGENTS.md` §3 e §4 (caminhos `design-system/<projeto>/`, `"HTML + Tailwind"`, gravar decisão na memória em vez de ADR).
  6. **Falta de lembrete para rodar `npm test` ao alterar configs de editor/ambiente (§7 item 1):** o commit `60acbc2` alterou `.vscode/settings.json` (`python.terminal.useEnvFile: true`) sem validar os testes e derrubou 13 suítes / 27 testes (`7d68032`).

---

## 8. Diagnóstico da Arquitetura do Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md`)
- **Pontos Fortes (preservar):**
  - Sincronizado ativamente em múltiplos commits da semana (`25081d9`, `00758a7`, `e934811`, `28b6b17`, `0091855`; data `2026-11-22`), documentando os 8 cartões/barras da Visão Geral, o isolamento `modality=external` na Gestão de Produtos, o timeout de 1h + guarda 401 unificada (ADR-0043), controles detalhados de `/api/auth/*`, `/api/settings`, `/api/upload-image`, `rate_limit:whitelist` e novas regras de proteção em §9 (autorização fail-closed e anti-SSRF/erros seguros).
- **Inconsistências e Lacunas Confirmadas no Código:**
  1. **Contradição interna em §4.5 (L241 vs L245) e divergência real formulário × API:** L241 afirma `Link do Produto * (obrigatório no schema e no formulário — ADR-0037)`, porém L245 ainda mantém o trecho antigo de 28–29/10 `"(paridade: nome, imagem e preço > 0 obrigatórios; link opcional válido)"`. No código real, `components/Admin/AdminProducts.js:28` exige `link` obrigatório (`min(1)` + `.url()`), mas `pages/api/products.js:42` aceita `link: z.string().url('URL inválida').optional().or(z.literal(''))` — configurando **divergência real entre documento/formulário e schema da API** (reportada para decisão do dono conforme `AGENTS.md` §0.2 regra 4).
  2. **Divergência de nomenclatura em §4.8 (L287):** o status logístico aparece como **`Em preparo`**, enquanto §4.1 (L165) e o código real (`components/Admin/AdminSales.js:218`, `components/Admin/AdminDashboard.js:162`, `pages/minha-conta.js:27`) usam **`Em separação`**.
  3. **Categorização imprecisa em §8 (L423–428):** o item 23 (`Endurecimento de Segurança das APIs`) foi adicionado em `28b6b17` abaixo do subtítulo **`Vendas internas`**, embora trate de `/api/settings`, `/api/upload-image`, `fetch-ml`, `fetch-spotify`, `fetch-youtube`, `rate-limit` e `dicas`.
  4. **Lacunas de precisão em §4.5 e §4.8:**
     - Em §4.5 L241, merece explicitação mais direta que, **sem `ML_ACCESS_TOKEN`**, o `"Puxar Dados"` do Mercado Livre lê `og:image` do preview HTML (`pages/api/admin/fetch-ml.js:227,244`) e traz **apenas a primeira imagem** — o carrossel completo vem somente da API oficial com token (`:324,351`). Essa clareza teria prevenido a dúvida registrada no handoff pendente de 23/11 00:17 BRT.
     - Em §4.8 L283/L286, os 8 badges exibidos na tabela (`getPaymentBadge` em `AdminSales.js:232-245`) diferem das 6 opções de filtro no `<select>` (`PAYMENT_STATUS_OPTIONS` em `:204-212`, sem `authorized` e `charged_back`), e em `ee4ed2e` foi adicionado pré-carregamento silencioso da contagem da subaba `Pedidos` ao abrir diretamente em `Produtos Internos`.

---

## 9. Diagnóstico da Arquitetura do Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md`)
- **Pontos Fortes (preservar):**
  - Atualizado em todas as mudanças relevantes da semana (`b37c9f1`, `dbcbbc0`, `6b69224`, `554c056`–`feb768a`, `80478dd`, `fad08f6`, `28b6b17`; data `2026-11-22`), incorporando ADR-0038 em §8, ativação e validação JWKS local do Google Sign-In (ADR-0042), homologação no Sandbox Mercado Pago e a regra de proteção de segurança das APIs públicas e de visitantes em §8.
- **Inconsistências e Lacunas Confirmadas no Código:**
  1. **Contradição interna em §3.5 (L145):** preserva a frase residual pré-ADR-0037 `"Os itens de 'Fonte de dados' até o aviso de afiliados descrevem a vitrine implementada hoje, que tem só a Modalidade A."`, contradizendo a tabela logo abaixo (L149: Modalidade B implementada), L157 (filtro `"Todos", "Venda direta", "Lojas parceiras"`) e L164–171 (fluxo ativo de compra interna).
  2. **Divergência código × documento em §5.1 (L199–200):**
     - L199 lista apenas 5 status de pagamento (`Pendente`, `Aprovado`, `Recusado`, `Cancelado`, `Reembolsado`), omitindo **`Em análise`**, **`Autorizado`** e **`Contestado`**, implementados em `pages/minha-conta.js:13-22` (e listados no Site Privado §4.8 L286).
     - L200 lista o andamento do pedido omitindo **`Pago`** e usando **`Em preparo`** em vez de **`Em separação`**, enquanto `pages/minha-conta.js:24-31` implementa os 6 status: `Aguardando pagamento`, `Pago`, `Em separação`, `Enviado`, `Entregue`, `Cancelado`.
  3. **Inchaço e duplicação em §7 item 25 (L237):** durante os 9 commits de 18/11, a célula única do item 25 atingiu ~4.300 caracteres repetindo todos os IDs `ORDTST...`, `PAY...` e `payment_webhook_events.id` já registrados em `docs/melhoria_mercadopago.md`. Isso infla o arquivo (60 KB) e consome contexto em toda sessão que consulta a área pública.

---

## 10. Análise da Integração entre as Documentações
- **Fluxo de acionamento cruzado:** a regra de `AGENTS.md` §0.1 para mudanças que cruzam público/privado ou tocam rotas compartilhadas foi bem aplicada em `28b6b17` (atualizando simultaneamente `AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md` com divisão clara entre leitura pública e mutação/RBAC/auditoria no painel) e em `e934811` / `fad08f6` / `0091855`.
- **Desalinhamentos entre arquivos identificados:**
  1. **Vocabulário desalinhado entre Público e Privado:** status de pedido (`Em separação` vs `Em preparo`, omissão de `Pago` no Público §5.1) e contagem de status de pagamento (8 no código/Privado vs 5 no Público §5.1).
  2. **Sobreposição de escopo entre `ARQUITETURA_SITE_PUBLICO.md` §7 e `docs/melhoria_mercadopago.md`:** evidências operacionais granulares de testes Sandbox (IDs de transação e webhook) foram replicadas integralmente na tabela de pendências da arquitetura pública.
  3. **Conflito entre `AGENTS.md` (canônico) e anexos do OpenCode:** `.opencode/oh-my-opencode-slim/designer_append.md` ainda orienta `design-system/<projeto>/MASTER.md` e `"HTML + Tailwind"` (contra `design-system/MASTER.md` e CSS Modules sem Tailwind em `AGENTS.md` §4 e `ARQUITETURA_SITE_PUBLICO.md` §1); `orchestrator_append.md` orienta registrar decisão relevante na memória (contra ADR em `docs/adr/` e não duplicação em `AGENTS.md` §3); e `docs/AGENTS_OPERACAO.md` L34 afirma que `webfetch` passou a ser `deny` para `explorer`, contradizendo a própria tabela da L24 e `opencode.jsonc:162` (que definem `ask`).
  4. **Fronteira de registro de entregas (`CHANGELOG.md` × `ARQUITETURA_*`):** `CHANGELOG.md` foi atualizado até `f161227` (19/11), mas as entregas de 20–22/11 (`a681cc5`, `25081d9`, `00758a7`, `e934811`, `c676098`, `28b6b17`, `0091855`, `ee4ed2e`) não foram lançadas nele.

---

## 11. Diagnóstico do Fluxo Operacional do OpenCode
> *Nota de transparência:* todos os 40 commits da janela possuem autor Git único (`caminhar`) e não há histórico local de sessões do OpenCode acessível no sandbox (Limitação 2). Portanto, a atribuição individual por commit é `NÃO DETERMINADO`; a avaliação abaixo se apoia nos artefatos, configurações e calibrações verificáveis no repositório.

- **Pontos Fortes Verificados:**
  - **Segurança e privacidade de configuração (`opencode.jsonc`):** `share: "disabled"`, bloqueio de leitura para `.env*`/`*.pem`/`*.key`, negação de comandos destrutivos e escapes em `bash`, e separação estrita de edição (`edit` e `ast_grep_replace` em `deny` para `explorer` e `oracle`).
  - **Evolução do preflight de modelos (`dc77185`):** `scripts/diagnostics/model-catalog.js` e `check-model-catalog.js` passaram a pré-validar sintaticamente `.opencode/oh-my-opencode-slim.json` (preset `zen`, 6 modelos e 1 reserva) e distinguir `NÃO VERIFICADO` (`ENOENT`) de erro real do catálogo.
  - **Instrumentos de bench calibrados (`eaeb298`, `28b6b17`):** `tests/unit/scripts/bench-ground-truth.test.js` passa integralmente em 23/11 (`13/13` testes, todos os 5 papéis com `ok: true` e `0` problemas).
- **Fragilidades Detectadas:**
  - **Anexos de papel desatualizados (`.opencode/oh-my-opencode-slim/*_append.md`):** datados de `01/10/2026` (`designer`, `orchestrator`, `fixer`, `oracle`), antes da criação de `AGENTS.md` moderno e dos ADRs `0013`–`0043`, gerando instruções contraditórias se não houver precedência explícita de `AGENTS.md`. Há também pequeno erro de digitação (`"duas duas"`) em `explorer_append.md`.
  - **Nota defasada em `docs/AGENTS_OPERACAO.md` L34:** diz que `webfetch` é `deny` para `explorer`, enquanto a tabela da L24 e `opencode.jsonc:162` aplicam `ask`.
  - **Catálogo vivo pendente de checagem no host:** `npm run models:check` não pôde consultar `opencode models` a partir do ambiente Antigravity.

---

## 12. Diagnóstico do Fluxo Operacional do Antigravity
- **Pontos Fortes Confirmados:**
  - **Formalização no fluxo do projeto (`b37c9f1`, 16/11):** cabeçalho, §2 (execução sequencial dos papéis fora do slim) e §5 (guardrails locais sem MCP remoto) incorporados em `AGENTS.md`.
  - **Qualidade investigativa e honestidade técnica:** nas auditorias da semana (`retorno_da_semana.md`, `melhoria_mercadopago.md`, `melhoria_google.md`, `melhoria_design.md`), houve rigoroso respeito à restrição `"NÃO IMPLEMENTAR"`, diferenciação explícita entre fato confirmado, indício e hipótese, e **confronto prévio de premissas antes de editar** — como nas erratas do Ciclo 2 de `melhoria_agente.md` (§25.3) e do Ciclo 2 de `melhoria_google.md` (§1.1, descartando `MG-05` e `MG-09` ao validar o código real).
  - **Conversão de falhas em guardas permanentes:** criou na semana `tests/unit/tests-hygiene/css-tokens.test.js` (7 invariantes), ampliou `schema-sources.test.js` e criou `tests/setup-env.js`.
- **Dificuldades Operacionais Observadas na Janela:**
  1. **Bloqueio recorrente do MCP `ai-memory`:** negado nas auditorias de 19/11 (Google e Design) e em 23/11 (Agentes), limitando a continuidade ao hook `SessionStart`.
  2. **Limitações de ambiente no sandbox:** ausência do CLI `opencode` (`models:check` → `NÃO VERIFICADO`) e de daemon Docker (`8` suítes `.db.test.js` em auto-skip local, dependendo do CI `test-db-coverage.yml`).
  3. **Bloqueio de inspeção visual em navegador (`20/11`):** em `melhoria_design.md` §6.8, tentativa de validar visualmente `localhost:3000` nos 4 viewports falhou por permissão `execute_url` negada.
  4. **Handoff de sessão interrompida (`antigravity-cli`, 23/11 00:17 BRT):** dúvida operacional sobre múltiplas imagens em `"Puxar Dados"` do Mercado Livre deixou handoff aberto por falta de destaque explícito no §4.5 da arquitetura privada quanto à dependência de `ML_ACCESS_TOKEN`.

---

## 13. Erros e Ocorrências Identificados (Últimos 7 Dias)

| ID | Tipo | Data / Commits | Ocorrência | Origem / Causa Raiz | Status em 23/11 |
|---|---|---|---|---|---|
| **OC-01** | Nova | 16/11 (`dc77185` → `01a4a3f`) | 4º cenário de `cypress/e2e/checkout.cy.js` falhou no CI `e2e.yml` (`#137–#138`). | Erro de overload em `cy.intercept('GET', { pathname, query }, ...)` interpretado pelo Cypress como `url: 'GET'`; spec não havia sido rodada ao vivo antes do commit inicial. | **Resolvida** |
| **OC-02** | Recorrência | 18/11 (`6e94332` → `eaeb298`) | Descalibração de linhas em `scripts/bench/orchestrator/gabarito.md` ao alterar `pages/api/uploads/[...path].js`. | Rota alterada não usava `withAuth` e `AGENTS.md` §7.1 ainda não alertava sobre o canário `bench-ground-truth.test.js` (regra entrou só em 22/11, mas ainda incompleta — ver `OP-05`). | **Resolvida** (parcial na prevenção) |
| **OC-03** | Nova | 18/11 (`6e94332`) | `[Performance] Slow resource` ao servir `/uploads/*` e bloqueio de rotas concorrentes como `/api/products`. | `res.send(buffer)` no Next 16.4.6 executava `JSON.stringify(buffer)` + hash síncrono travando o event loop (~90–117 ms/imagem). Corrigido com `ETag` fraco, `304` e `res.end(buffer)`. | **Resolvida** |
| **OC-04** | Nova | 19/11 (`60acbc2` → `7d68032`) | 13 suítes (27 testes) quebraram + erro `redisInstance.quit is not a function` no `globalTeardown` do Jest. | `.vscode/settings.json` ativou `python.terminal.useEnvFile: true`, vazando `.env` local para os testes, somado à ausência de `tests/setup-env.js` e ao `.quit()` incompatível com `@upstash/redis`. | **Resolvida** |
| **OC-05** | Nova | 19/11 (`80478dd` → `75fb1cb` → `fad08f6` → `f161227`) | Retrabalho em 4 rodadas no Google Sign-In (`tokeninfo` → `JWKS` → endurecimento: atalho dev sem opt-in, risco de pré-sequestro, exposição de `NEXT_PUBLIC_GOOGLE_CLIENT_ID` em botão morto, ausência de runbook). | Implementação inicial priorizou fazer funcionar no navegador antes de fechar modelagem de ameaça e operação; sanada após ADR-0042 e auditoria `melhoria_google.md`. | **Resolvida** (DB real pendente de CI) |
| **OC-06** | Recorrência | 19–20/11 (`75fb1cb` → `a681cc5`) | Passada "Standards" corrigiu tokens CSS inexistentes em 1 arquivo (`CustomerPages.module.css`), mantendo 24 declarações inválidas em 3 arquivos irmãos, contraste < 4,5:1 em Shopee/Amazon, `style={{` inline e falta de `customer.md`. | Revisão restrita ao arquivo da tarefa sem varredura global nem guard automatizado para todos os `.css`. Sanada em `a681cc5` com guard de 7 invariantes (`css-tokens.test.js`). | **Resolvida** |
| **OC-07** | Nova | 21–22/11 (`00758a7`, `c676098`, `ee4ed2e`) | Três defeitos sequenciais de paridade/acabamento em Produtos e Vendas (`AdminProducts` sem `modality=external`; `AdminSales` com ícone `"products"` inexistente, classes erradas e `exportToCSV` com assinatura antiga; contagem falsa `Pedidos (0)` ao abrir em `Produtos Internos`). | Alterações anteriores entre `AdminProducts`, `AdminSales` e `AdminDashboard` não verificaram filtros cruzados, assinaturas de helpers compartilhados nem estado inicial de atalhos. | **Resolvida** |
| **OC-08** | Nova | 21/11 (`e934811`, ADR-0043) | Erro cru / sucesso falso ao navegar entre abas do `/admin` após 1h de inatividade. | JWT de 1h expirava na SPA sem monitoramento de ociosidade e com tratamento de `401` em apenas 4 pontos isolados. | **Resolvida** |
| **OC-09** | Recorrência | 22/11 (`28b6b17`, `0091855`) | Lacunas de segurança em rotas compartilhadas e admin (`settings`/`upload-image` sem RBAC/rate limit/auditoria, SSRF em `fetch-ml`/`fetch-spotify`, `checkRateLimit` ignorado em `GET /api/settings`, `X-Forwarded-For` cru em `rate-limit`, `DELETE dicas` sem `id` obrigatório, `rate_limit:whitelist` ignorada). | Endurecimentos anteriores cobriram rotas isoladas sem checagem uniforme de todas as rotas compartilhadas e auxiliares. Corrigida em `28b6b17`/`0091855` e documentada em `AGENTS.md` §6. | **Resolvida** |
| **OC-10** | Recorrência | **Ativa em 23/11/2026** | Inconsistências ativas entre documentação, código e anexos de agentes: (a) contradições em `ARQUITETURA_SITE_PRIVADO.md` (§4.5 L241 vs L245 + divergência real com `pages/api/products.js:42`, §4.8 L287 `"Em preparo"`, §8 item 23 sob "Vendas internas"); (b) contradições em `ARQUITETURA_SITE_PUBLICO.md` (§3.5 L145, §5.1 L199–200, §7 L237 inchado); (c) conflito entre `AGENTS.md` e `.opencode/*_append.md` + `AGENTS_OPERACAO.md:34`; (d) MCP `ai-memory` negado + 20 warnings em `_lint/report.md`; (e) `CHANGELOG.md` sem registros de 20–22/11. | Atualizações incrementais rápidas na janela sem revisão cruzada final contra os trechos legados das arquiteturas e anexos antigos de 01/10. | **Ativa** (tratada no Plano de Ação e §24) |

---

## 14. Rotinas e Procedimentos que Estão Funcionando Corretamente
1. **Gates estáticos e de segurança automatizados:** `knip` (0 issues), `lint:workflows` (`actionlint 1.7.12`), `security:check-sql` (264 arquivos), `security:check-credentials` (102 arquivos), `lint:chars` (785 arquivos) e `eslint` (0 erros) — todos aprovados em 23/11/2026.
2. **Estabilidade e expansão da suíte Jest:** cresceu de 232 suítes / 1.926 testes (16/11) para **241 suítes / 2.090 testes aprovados** (+8 suítes / 96 testes `.db.test.js`, 6 snapshots) em 22/11, sem aviso de saída de worker e com ambiente isolado em `tests/setup-env.js`.
3. **Novos guardas permanentes criados na semana:** `tests/unit/tests-hygiene/css-tokens.test.js` (7 invariantes sobre todos os 43 `.css`), `tests/unit/scripts/schema-sources.test.js` (drift zero + colunas SQL de `customers`/`orders`), `tests/setup-env.js` e classificação clara `NÃO VERIFICADO` em `scripts/diagnostics/model-catalog.js`.
4. **Canário do bench (`tests/unit/scripts/bench-ground-truth.test.js`):** 13/13 testes passando em 23/11, garantindo alinhamento exato dos 5 instrumentos contra o disco.
5. **Confronto de premissas antes da execução:** praticado com rigor no Ciclo 2 de `melhoria_agente.md` (§25.3) e no Ciclo 2 de `melhoria_google.md` (§1.1), evitando edições baseadas em hipóteses falsas ou desatualizadas.
6. **Governança de ADRs e atualização cruzada:** ADRs `0042` e `0043` seguiram `docs/adr/template.md` e atualizaram `docs/adr/README.md` no mesmo commit; em `28b6b17`, os 3 documentos principais foram atualizados em conjunto.
7. **Homologação de ponta a ponta:** Sandbox completo do Mercado Pago (Pedidos #20–#31 + webhook via `cloudflared` HMAC-SHA256 v2) e Google Sign-In local via JWKS `RS256` validados na janela.

---

## 15. Mecanismos de Prevenção e Correção Existentes
- **Ativos e eficazes na prática:**
  - Segurança centralizada de rotas (`createAdminHandler`, `checkRolePermission` fail-closed, `getClientIP(req)` com `TRUST_PROXY`, Zod, `logActivity`, bloqueio anti-SSRF em `fetch-ml`/`fetch-spotify`, `checkRateLimit` integrado com `rate_limit:whitelist` em `lib/cache/cache.js`).
  - Guardas estáticos no Jest (`schema-sources.test.js`, `css-tokens.test.js`, `bench-ground-truth.test.js`) e `tests/setup-env.js`.
  - Preflight fail-closed de catálogo de modelos (`models:check` diferenciando `NÃO VERIFICADO`).
  - Proteção de sessão administrativa (`useAdminInactivityTimeout` + `utils/adminSession.js` + ADR-0043).
  - Gates de CI/push (`knip`, `lint:workflows`, `security:check-sql`, `security:check-credentials`, `lint:chars`).
- **Lacunas preventivas identificadas na janela:**
  1. Falta de checklist em `AGENTS.md` cobrindo **todos** os alvos do canário `bench-ground-truth.test.js` (não apenas rotas com `withAuth`/`requireAuth`/`createAdminHandler`), specs Cypress (`npx cypress run --spec`) e alterações em configs de ambiente (`.vscode/settings.json`, `jest.config*`).
  2. Ausência de alerta explícito contra correções visuais em arquivo único sem conferir irmãos e overrides em `design-system/pages/` (já mitigado no CSS pelo novo guard `css-tokens.test.js`, mas ainda ausente do texto normativo de `AGENTS.md`).
  3. Falta de checagem automatizada ou lembrete de paridade de schemas Zod cliente × API (permitiu a divergência atual `AdminProducts.js:28` vs `pages/api/products.js:42`).
  4. Anexos antigos do OpenCode (`.opencode/oh-my-opencode-slim/*_append.md`) sem verificação de alinhamento frente ao `AGENTS.md`.

---

## 16. Oportunidades de Melhoria Identificadas

| ID | Categoria | Descrição Resumida | Arquivo(s) Envolvido(s) | Prioridade |
|---|---|---|---|---|
| **OP-05** | Prevenção de erros | Ampliar escopo do canário do bench, gate Cypress e proteção de CSS/overrides no `AGENTS.md` | `AGENTS.md` (§7 itens 1 e 2) | **Alta** |
| **OP-06** | Documentação | Resolver contradição em §4.5, apontar divergência real de `link` em `products.js` e corrigir `"Em preparo"` em §4.8 | `docs/ARQUITETURA_SITE_PRIVADO.md` (+ decisão sobre `pages/api/products.js:42`) | **Alta** |
| **OP-07** | Documentação | Remover frase pré-ADR-0037 em §3.5 e alinhar os 8 status de pagamento e 6 de pedido em §5.1 ao código real | `docs/ARQUITETURA_SITE_PUBLICO.md` (§3.5 L145, §5.1 L199–200) | **Alta** |
| **OP-08** | Integração entre agentes | Definir protocolo de degradação honesta quando MCP `ai-memory` é negado ou `_lint/report.md` traz warnings | `AGENTS.md` (§3) | **Média** |
| **OP-09** | Eficiência e organização | Compactar item 25 inchado do Site Público (remetendo IDs a `melhoria_mercadopago.md`) e realocar item 23 do Site Privado fora de "Vendas internas" | `docs/ARQUITETURA_SITE_PUBLICO.md` (§7 L237) e `docs/ARQUITETURA_SITE_PRIVADO.md` (§8 L423–428) | **Média** |
| **OP-10** | Integração entre agentes | Declarar precedência explícita de `AGENTS.md` sobre anexos `*_append.md` do OpenCode (e registrar saneamento futuro desses anexos e de `AGENTS_OPERACAO.md:34`) | `AGENTS.md` (§2) + pendência futura em `.opencode/oh-my-opencode-slim/` e `docs/AGENTS_OPERACAO.md` | **Média** |
| **OP-11** | Prevenção de erros | Exigir `npm test` ao alterar configs de ambiente/editor e conferir paridade/atalhos ao ajustar telas administrativas cruzadas | `AGENTS.md` (§0.3 passo 5 e §7 item 1) | **Média** |
| **OP-12** | Identificação e investigação | Explicitar em §4.5 que sem `ML_ACCESS_TOKEN` o "Puxar Dados" traz apenas 1 imagem (`og:image`), e documentar filtros vs badges e pré-contagem de Pedidos em §4.8 | `docs/ARQUITETURA_SITE_PRIVADO.md` (§4.5 L241, §4.8 L283/L286) | **Baixa** |
| **OP-13** | Documentação | Avaliar inclusão opcional de lembrete de `CHANGELOG.md` em `AGENTS.md` §7 item 6 (preservando padrão de commits `ATT - ...`) | `AGENTS.md` (§7 item 6 — opcional) + pendência `CHANGELOG.md` | **Baixa** |

### Detalhamento Completo das Oportunidades

#### OP-05 — Completar escopo do canário do bench, gate Cypress e guarda visual no `AGENTS.md`
- **Identificação única:** `OP-05`
- **Categoria:** Prevenção de erros
- **Descrição:** Em `AGENTS.md` §7 item 1, o aviso sobre `tests/unit/scripts/bench-ground-truth.test.js` cobre apenas `pages/api/` com `withAuth`/`requireAuth`/`createAdminHandler`, não citando rotas sem auth (`pages/api/uploads/[...path].js`), `next.config.js`, `proxy.js`, `design-system/MASTER.md`, `pages/styles/variables.css` nem `components/UI/{Button,Input,BaseCard}.module.css`. Além disso, §7 item 1 não menciona validação de specs Cypress novas/alteradas, e §7 item 2 não referencia o guard global `css-tokens.test.js` nem os overrides em `design-system/pages/`.
- **Evidências encontradas:** `eaeb298` (18/11) precisou recalibrar `gabarito.md` após `6e94332` mexer em `pages/api/uploads/[...path].js`; `01a4a3f` (16/11) corrigiu `cypress/e2e/checkout.cy.js` após falha no CI `e2e.yml`; `a681cc5` (20/11) corrigiu `OC-06` criando `css-tokens.test.js` e `design-system/pages/customer.md` após falha de revisão parcial em `75fb1cb`.
- **Origem ou causa:** Inclusões incrementais em `AGENTS.md` §7 focaram o incidente imediato de cada semana sem generalizar a superfície real dos instrumentos (`scripts/bench/ground-truth.js`) e das novas suítes de higiene.
- **Consequências:** Novas quebras evitáveis de gabarito em edições de design/config, falhas de E2E descobertas só no GitHub Actions e risco de ajustes visuais sem override documentado.
- **Melhoria recomendada:** Em §7 item 1, resumir o escopo real do canário (`pages/api/`, `proxy.js`, `next.config.js`, `design-system/MASTER.md`, `pages/styles/variables.css`, `components/UI/*.module.css`) e orientar validar specs Cypress alteradas (`npx cypress run --spec` ou registrar pendência se sem display/servidor); em §7 item 2, citar `design-system/pages/<pagina>.md`, varredura de arquivos irmãos e o guard `tests/unit/tests-hygiene/css-tokens.test.js`.
- **Arquivo ou procedimento envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§7 itens 1 e 2).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Evita retrabalho recorrente em CI/bench (`OC-01`, `OC-02`) e protege diretamente a consistência visual garantida em `OC-06`.

#### OP-06 — Eliminar contradição em §4.5, apontar divergência real de `products.js` e corrigir nomenclatura em §4.8 do Site Privado
- **Identificação única:** `OP-06`
- **Categoria:** Documentação
- **Descrição:** `docs/ARQUITETURA_SITE_PRIVADO.md` possui duas contradições confirmadas no código: (1) §4.5 L241 declara `Link do Produto * (obrigatório no schema e no formulário — ADR-0037)`, mas §4.5 L245 ainda afirma `"link opcional válido"`, sendo que `AdminProducts.js:28` exige `link` obrigatório enquanto `pages/api/products.js:42` aceita opcional/vazio; (2) §4.8 L287 chama o status logístico de `"Em preparo"`, divergindo de §4.1 L165 (`"Em separação (N)"`), `AdminSales.js:218`, `AdminDashboard.js:162` e `pages/minha-conta.js:27` (`"Em separação"`).
- **Evidências encontradas:** Leitura direta de `docs/ARQUITETURA_SITE_PRIVADO.md` L165, L241, L245, L287 confrontada com `components/Admin/AdminProducts.js:28`, `pages/api/products.js:42`, `components/Admin/AdminSales.js:218`, `components/Admin/AdminDashboard.js:162` e `pages/minha-conta.js:27`.
- **Origem ou causa:** Atualizações de ADR-0037 (08/11) e ADR-0041 (14/11) alteraram trechos pontuais mantendo frases legadas de 28–29/10 e rótulos prévios sem busca global no arquivo.
- **Consequências:** Agentes podem reverter erroneamente a obrigatoriedade do `link` na UI ou criar mismatch de rótulo/schema em filtros e testes de pedidos.
- **Melhoria recomendada:** (a) Apontar ao dono a divergência `AdminProducts.js:28` × `pages/api/products.js:42` (`AGENTS.md` §0.2 regra 4) para decidir se a API também exigirá `link` em produtos externos; (b) atualizar §4.5 L245 alinhando ao contrato decidido (removendo `"link opcional válido"` caso obrigatório para Modalidade A); (c) substituir `"Em preparo"` por `"Em separação"` em §4.8 L287.
- **Arquivo ou procedimento envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (§4.5 L241/L245 e §4.8 L287) + decisão prévia sobre `pages/api/products.js:42`.
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Contradição ativa dentro do documento de arquitetura e divergência real entre formulário Zod e API Zod em área comercial crítica.

#### OP-07 — Remover resíduo pré-ADR-0037 e sincronizar status em `/minha-conta` no Site Público
- **Identificação única:** `OP-07`
- **Categoria:** Documentação
- **Descrição:** Em `docs/ARQUITETURA_SITE_PUBLICO.md`, §3.5 L145 afirma que a vitrine implementada `"tem só a Modalidade A"`, contradizendo a própria tabela da L149 (Modalidade B implementada); além disso, §5.1 L199–200 lista apenas 5 status de pagamento (omitindo `Em análise`, `Autorizado`, `Contestado`) e 5 status de pedido (omitindo `Pago` e grafando `Em preparo` em vez de `Em separação`).
- **Evidências encontradas:** `docs/ARQUITETURA_SITE_PUBLICO.md` L145, L149, L199–200 comparado com `pages/minha-conta.js:13-31` e `docs/ARQUITETURA_SITE_PRIVADO.md` L165 e L286.
- **Origem ou causa:** Quando a Modalidade B (ADR-0037) e os status adicionais (ADR-0041 / `554c056`–`feb768a`) foram implementados, §3.5 L145 e §5.1 L199–200 não foram revisados por inteiro.
- **Consequências:** Agentes que consultam apenas o Site Público para ajustes em `/minha-conta` recebem lista incompleta de badges e nomenclatura divergente do código.
- **Melhoria recomendada:** Remover a frase residual de §3.5 L145 e atualizar §5.1 L199–200 com os 8 status de pagamento (`Pendente`, `Em análise`, `Autorizado`, `Aprovado`, `Recusado`, `Cancelado`, `Reembolsado`, `Contestado`) e os 6 status de pedido (`Aguardando pagamento`, `Pago`, `Em separação`, `Enviado`, `Entregue`, `Cancelado`) de `pages/minha-conta.js`.
- **Arquivo ou procedimento envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (§3.5 L145 e §5.1 L199–200).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Contradição ativa sobre funcionalidade central (Modalidades A/B) e especificação incorreta de status visíveis ao cliente final.

#### OP-08 — Definir protocolo de degradação honesta quando `ai-memory` (MCP) é negado ou indisponível
- **Identificação única:** `OP-08`
- **Categoria:** Integração entre agentes
- **Descrição:** `AGENTS.md` §3 determina consultar `memory_query` antes de propor arquitetura, mas não define como o agente deve proceder quando o MCP `ai-memory` é negado pelo usuário ou indisponível no host, nem orienta sobre alertas de `_lint/report.md` injetados no `SessionStart`.
- **Evidências encontradas:** MCP `ai-memory` negado por permissão nas auditorias de 19/11 (`melhoria_google.md` §1 limitação 1, `melhoria_design.md` §6.1 limitação 1) e nesta execução de 23/11/2026; hook `SessionStart` reportou 20 warnings em `_lint/report.md` em 23/11.
- **Origem ou causa:** A regra foi escrita assumindo MCP `ai-memory` sempre liberado para chamadas ativas.
- **Consequências:** Sem orientação explícita, um agente pode ficar travado ou tentar alternativas fora do caminho permitido; quando aceita sem protocolo, deixa de registrar a limitação no diagnóstico.
- **Melhoria recomendada:** Acrescentar 1–2 linhas em `AGENTS.md` §3 indicando que, se o MCP `ai-memory` estiver negado ou indisponível, o agente **não** deve contornar a negativa nem acessar arquivos internos da memória via shell: prossegue com o resumo injetado no `SessionStart` + código/Git/ADRs e registra explicitamente a limitação (sinalizando também ao operador quando `_lint/report.md` acumular warnings).
- **Arquivo ou procedimento envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§3).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Ocorreu em 3 sessões de auditoria na mesma semana; garante comportamento previsível, seguro e transparente sem depender de tentativa e erro.

#### OP-09 — Reduzir duplicação de evidências no Site Público (§7) e corrigir agrupamento no Site Privado (§8)
- **Identificação única:** `OP-09`
- **Categoria:** Eficiência e organização
- **Descrição:** Em `ARQUITETURA_SITE_PUBLICO.md` §7 item 25 (L237), todos os IDs brutos dos Pedidos #22–#31 e de `payment_webhook_events` estão duplicados em uma célula única de ~4.300 caracteres, embora já constem em `docs/melhoria_mercadopago.md`. Em `ARQUITETURA_SITE_PRIVADO.md` §8 (L423–428), o item 23 (`Endurecimento de Segurança das APIs`) foi colocado sob a subtabela `**Vendas internas**`, apesar de abranger `settings`, `upload-image`, `fetch-ml`, `fetch-spotify`, `fetch-youtube`, `rate-limit` e `dicas`.
- **Evidências encontradas:** Contagem direta de `ARQUITETURA_SITE_PUBLICO.md` L237 (~4.300 chars, commits `554c056`–`feb768a`) vs `docs/melhoria_mercadopago.md` §4 e §6; e `ARQUITETURA_SITE_PRIVADO.md` L423–428 (commit `28b6b17`).
- **Origem ou causa:** Acréscimos sucessivos em linhas já existentes sem mover evidências de homologação para o relatório próprio nem abrir subtabela temática em §8.
- **Consequências:** Consumo elevado de tokens toda vez que o Site Público é lido na íntegra (conforme obrigatório por `AGENTS.md` §0.1) e dificuldade para localizar o histórico de segurança de APIs no Site Privado.
- **Melhoria recomendada:** Compactar a célula do item 25 em `ARQUITETURA_SITE_PUBLICO.md` mantendo o resumo objetivo dos fluxos homologados (PIX, boleto, cartão aprovado/recusado/em análise, pré-pago, boleto expirado, webhook via `cloudflared` + nota sobre `debit_card`) com referência direta a `docs/melhoria_mercadopago.md`; e separar o item 23 em `ARQUITETURA_SITE_PRIVADO.md` §8 sob subtabela própria (`**Segurança de APIs**`).
- **Arquivo ou procedimento envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (§7 L237) e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (§8 L423–428).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Reduz ruído e gasto de contexto em leituras obrigatórias sem perda de rastreabilidade histórica.

#### OP-10 — Estabelecer precedência de `AGENTS.md` sobre anexos de papel do OpenCode
- **Identificação única:** `OP-10`
- **Categoria:** Integração entre agentes
- **Descrição:** Os arquivos `.opencode/oh-my-opencode-slim/designer_append.md` e `orchestrator_append.md` (não editados desde 01/10/2026) contêm instruções incompatíveis com `AGENTS.md` §3 e §4 (`design-system/<projeto>/MASTER.md`, `"HTML + Tailwind"`, gravar decisões na memória em vez de ADR), enquanto `docs/AGENTS_OPERACAO.md` L34 diverge da própria tabela L24 e de `opencode.jsonc:162` sobre `webfetch` do `explorer`.
- **Evidências encontradas:** Leitura direta de `.opencode/oh-my-opencode-slim/*.md`, `docs/AGENTS_OPERACAO.md` L24 vs L34, `opencode.jsonc:162` e `AGENTS.md` §3–§4.
- **Origem ou causa:** Os anexos de papel foram criados na configuração inicial do slim em outubro e não acompanharam a consolidação de `AGENTS.md` e dos ADRs `0013`–`0043`.
- **Consequências:** Agentes subinvocados no OpenCode recebem instruções conflitantes sobre onde persistir arquivos do design system, qual stack usar e onde registrar decisões arquiteturais.
- **Melhoria recomendada:** Adicionar uma linha objetiva em `AGENTS.md` §2 declarando que `AGENTS.md` prevalece sobre qualquer anexo local em `.opencode/oh-my-opencode-slim/` em caso de conflito, e programar (em §24) o saneamento futuro dos anexos e de `docs/AGENTS_OPERACAO.md` L34.
- **Arquivo ou procedimento envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§2) + pendência futura em `.opencode/oh-my-opencode-slim/*_append.md` e `docs/AGENTS_OPERACAO.md`.
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Elimina ambiguidade real entre a constituição do projeto e os prompts injetados nos subagentes do OpenCode com apenas 1 frase no `AGENTS.md`.

#### OP-11 — Incluir guarda para alterações de config de editor/ambiente e verificação de paridade em telas administrativas cruzadas
- **Identificação única:** `OP-11`
- **Categoria:** Prevenção de erros
- **Descrição:** Alterações de configuração de ambiente/IDE (`.vscode/settings.json` em `60acbc2`) não dispararam suíte de testes e derrubaram 13 suítes (`7d68032`); além disso, ajustes pontuais em abas administrativas (`00758a7`, `c676098`, `ee4ed2e`) revelaram desalinhamentos de filtro de modalidade, assinatura de helper compartilhado (`exportToCSV`) e contagem inicial ao navegar por atalho.
- **Evidências encontradas:** Commits `60acbc2`, `7d68032`, `00758a7`, `c676098`, `ee4ed2e`.
- **Origem ou causa:** Mudanças vistas como "apenas de editor" ou "apenas visuais em um componente" não incluíram conferência dos consumidores nem reexecução mínima de `npm test`.
- **Consequências:** Regressões silenciosas na suíte de testes local ou na coerência entre cartões da Visão Geral, Gestão de Produtos e Gestão de Vendas.
- **Melhoria recomendada:** Em `AGENTS.md` §7 item 1, deixar claro que alterações em configs de tooling/IDE/testes (`.vscode/settings.json`, `jest.config*`, `next.config.js`) também exigem rodar `npm test`; e em §0.3 passo 5, lembrar de conferir consumidores/atalhos cruzados e assinaturas de helpers compartilhados (`AdminCrudBase`, `exportToCSV`, `AppIcon`) ao editar telas de `/admin`.
- **Arquivo ou procedimento envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§0.3 passo 5 e §7 item 1).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Trata diretamente as causas de `OC-04` e `OC-07` com mínimo acréscimo textual.

#### OP-12 — Detalhar limite de 1 imagem sem `ML_ACCESS_TOKEN` e diferenças de filtros/pré-contagem em Gestão de Vendas
- **Identificação única:** `OP-12`
- **Categoria:** Identificação e investigação
- **Descrição:** Em `docs/ARQUITETURA_SITE_PRIVADO.md` §4.5 L241, o comportamento de `Puxar Dados` no Mercado Livre sem `ML_ACCESS_TOKEN` já diz que o carrossel depende do token, mas não deixa explícito que sem ele vem **somente a primeira imagem (`og:image`)**; e §4.8 L283/L286 não registra que o `<select>` de filtro de pagamento oferece 6 opções (contra 8 badges na tabela) nem o pré-carregamento da contagem da subaba `Pedidos` ao abrir diretamente em `Produtos Internos` (`ee4ed2e`).
- **Evidências encontradas:** Handoff pendente de 23/11 00:17 BRT (operador questionando por que apenas a primeira imagem veio no link MLBU), `pages/api/admin/fetch-ml.js:227,244,324,351`, `components/Admin/AdminSales.js:204-245` e commit `ee4ed2e`.
- **Origem ou causa:** Detalhe de comportamento de fallback (`og:image` unitária) e ajuste fino de UI (`ee4ed2e`) não explicitados na documentação.
- **Consequências:** Sessões futuras investigam do zero por que apenas 1 imagem foi importada ou por que o select de filtro não lista `Autorizado`/`Contestado`.
- **Melhoria recomendada:** Acrescentar 1 frase em §4.5 L241 explicitando o retorno apenas da imagem principal (`og:image`) sem `ML_ACCESS_TOKEN`, e atualizar §4.8 L283/L286 sobre as opções do filtro de pagamento e a pré-contagem de `Pedidos`.
- **Arquivo ou procedimento envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (§4.5 L241 e §4.8 L283/L286).
- **Prioridade sugerida:** **Baixa**
- **Justificativa da prioridade:** Melhora a velocidade de diagnóstico em atendimento ao operador sem impactar contratos críticos de segurança.

#### OP-13 — Avaliar lembrete opcional de atualização do `CHANGELOG.md` na Definição de Pronto
- **Identificação única:** `OP-13`
- **Categoria:** Documentação
- **Descrição:** Durante a janela, o `CHANGELOG.md` recebeu entradas detalhadas até 19/11 (`f161227`), mas os commits relevantes de 20–22/11 (`a681cc5`, `25081d9`, `00758a7`, `e934811` / ADR-0043, `28b6b17`, `0091855`, `ee4ed2e`) não foram registrados nele.
- **Evidências encontradas:** `git log` de 20–22/11 vs `CHANGELOG.md` L1–130.
- **Origem ou causa:** `AGENTS.md` §7 (Definição de pronto) exige ADR quando aplicável e atualização dos documentos de arquitetura em mudanças estruturais, mas não menciona `CHANGELOG.md`.
- **Consequências:** Histórico cronológico de alterações notáveis fica parcial quando comparado aos ADRs e documentos de arquitetura.
- **Melhoria recomendada:** Submeter à avaliação do dono se deseja acrescentar menção curta ao `CHANGELOG.md` em `AGENTS.md` §7 item 6 para entregas funcionais ou de segurança notáveis (mantendo intacto o padrão de mensagens de commit `ATT - ...` já escolhido pelo dono em 20/11).
- **Arquivo ou procedimento envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§7 item 6 — opcional) + pendência futura em `CHANGELOG.md`.
- **Prioridade sugerida:** **Baixa**
- **Justificativa da prioridade:** Desejável para continuidade histórica, sem risco operacional imediato e sujeito à preferência do dono para não gerar burocracia excessiva.

---

## 17. Quantidade de Ocorrências e Oportunidades por Categoria

### Ocorrências nos Últimos 7 Dias (`OC-01` a `OC-10`)
- **Total identificado:** **10 ocorrências** (7 novas, 3 recorrências; **9 resolvidas** dentro da janela e **1 ativa** [`OC-10`] endereçada no Plano de Ação e em §24).

### Oportunidades de Melhoria Identificadas (`OP-05` a `OP-13`)
- **Total de oportunidades no Ciclo 3:** **9 oportunidades** (sem duplicidade entre categorias):

| Categoria | Quantidade | IDs e Prioridades |
|---|---|---|
| **Documentação** | **3** | `OP-06` (Alta), `OP-07` (Alta), `OP-13` (Baixa) |
| **Prevenção de erros** | **2** | `OP-05` (Alta), `OP-11` (Média) |
| **Integração entre agentes** | **2** | `OP-08` (Média), `OP-10` (Média) |
| **Eficiência e organização** | **1** | `OP-09` (Média) |
| **Identificação e investigação** | **1** | `OP-12` (Baixa) |
| **Instruções e orientações / Rotinas e processos / Correções e validações / Confiabilidade e segurança / Outras** | **0** | *(aspectos preventivos e processuais agrupados sem duplicidade nas categorias primárias acima)* |

- **Distribuição por Prioridade:**
  - **Crítica:** **0**
  - **Alta:** **3** (`OP-05`, `OP-06`, `OP-07`)
  - **Média:** **4** (`OP-08`, `OP-09`, `OP-10`, `OP-11`)
  - **Baixa:** **2** (`OP-12`, `OP-13`)

---

## 18. Conclusão Geral
- **Como está funcionando o fluxo do OpenCode e do Antigravity:** O fluxo opera com alto nível de maturidade técnica e disciplina de verificação. Nos últimos 7 dias foram entregues 40 commits com evolução expressiva de qualidade: homologação completa de pagamentos no Sandbox Mercado Pago + webhook real via `cloudflared`, validação local JWKS de Google Sign-In (ADR-0042), controle de inatividade de 1h no `/admin` (ADR-0043), endurecimento amplo de segurança em rotas de API (`28b6b17`, `0091855`) e criação de novos guardas automatizados (`css-tokens.test.js`, ampliação de `schema-sources.test.js`, `tests/setup-env.js`).
- **O que está funcionando e deve ser preservado:** A arquitetura documental enxuta (um `AGENTS.md` curto como constituição de processo + dois documentos de arquitetura por área + ADRs oficiais), o acionamento cruzado em mudanças compartilhadas, a cultura de confrontar premissas no código antes de editar, a suíte Jest de 241 suítes / 2.090 testes e todos os gates estáticos (`knip`, `lint:workflows`, `security:check-sql`, `security:check-credentials`, `lint:chars`, `bench-ground-truth.test.js`).
- **Principais dificuldades e ocorrências evitáveis:** Três incidentes da semana (`OC-01` E2E Cypress, `OC-04` vazamento de `.env` por `.vscode/settings.json`, `OC-06` revisão de CSS restrita a 1 de 4 arquivos) mostraram brechas preventivas na Definição de Pronto, enquanto atualizações sucessivas nas duas documentações de arquitetura deixaram contradições internas pontuais (`OC-10`, como `"Em preparo"` vs `"Em separação"`, frase residual pré-ADR-0037 e `link` obrigatório vs opcional em `products.js`) e inflaram a tabela §7 do Site Público.
- **Distribuição de responsabilidades e melhorias necessárias:** Não há necessidade de reestruturar os arquivos nem alterar o padrão de commits `ATT - ...` já decidido pelo dono. Ajustes cirúrgicos e pontuais nos três documentos de referência — somados à decisão do dono sobre o contrato de `link` em `pages/api/products.js:42` e ao saneamento futuro dos anexos antigos do OpenCode — resolvem 100% das fragilidades identificadas preservando tudo o que já funciona.

---

## 19. Plano de Ação por Arquivo

### 19.0 Objetivo das Melhorias e Escopo Exato
- **Objetivo:** Eliminar contradições reais entre documentos e código-fonte, reduzir gasto desnecessário de contexto por duplicação, explicitar a precedência de `AGENTS.md` sobre anexos locais e fechar as lacunas preventivas reveladas pelos incidentes de 16/11–23/11.
- **Dentro do escopo futuro de alteração:** apenas ajustes pontuais nas seções identificadas de `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` e `docs/ARQUITETURA_SITE_PUBLICO.md` (mediante autorização expressa do operador).
- **Fora do escopo desta etapa (permanecem intactos até autorização separada):** código-fonte (inclusive `pages/api/products.js`), testes, `.opencode/oh-my-opencode-slim/*_append.md`, `docs/AGENTS_OPERACAO.md`, `CHANGELOG.md` e páginas do `ai-memory` (listados em §24).

---

### 19.1 Arquivo: `/home/gus/projetos/Caminhar/AGENTS.md`
- **Por que precisa ser alterado:** Fechar as lacunas preventivas evidenciadas em `OC-01`, `OC-02`, `OC-04`, `OC-06`, `OC-07`, falta de protocolo para `ai-memory` negado e conflitos com anexos de 01/10 (`OP-05`, `OP-08`, `OP-10`, `OP-11`, e opcionalmente `OP-13`).
- **Alterações propostas por seção:**
  1. **§0.3 passo 5 (`OP-11`):**
     - *Como está:* `"Implemente e feche pelo §7 (Definição de pronto): atualize o documento e a data se a mudança foi estrutural."`
     - *Problema:* Alterações em uma aba administrativa ou helper compartilhado ocasionalmente deixam de checar filtros cruzados e consumidores no painel (`OC-07`).
     - *O que melhorar:* Acrescentar orientação curta para conferir assinaturas e consumidores compartilhados (ex.: `AdminCrudBase`, `exportToCSV`, filtros de modalidade entre Visão Geral/Produtos/Vendas) antes de finalizar edições no `/admin`.
     - *Comportamento esperado:* Menos defeitos sequenciais de acabamento e paridade entre abas administrativas.
  2. **§2 (`OP-10`):**
     - *Como está:* Tabela de papéis do `oh-my-opencode-slim`, regra para agentes fora do slim e ponteiro para `docs/AGENTS_OPERACAO.md`.
     - *Problema:* Anexos `.opencode/oh-my-opencode-slim/*_append.md` contêm instruções conflitantes de outubro/2026 sem regra clara de hierarquia.
     - *O que melhorar:* Inserir uma frase objetiva determinando que `AGENTS.md` e os documentos em `docs/` prevalecem sobre anexos locais em `.opencode/oh-my-opencode-slim/` em caso de conflito.
     - *Comportamento esperado:* Subagentes no OpenCode seguem `design-system/MASTER.md` (sem Tailwind) e `docs/adr/` sem hesitação.
  3. **§3 (`OP-08`):**
     - *Como está:* Exige consultar `memory_query` antes de propor arquitetura e registra regras de ADR e não confiança.
     - *Problema:* Quando o MCP `ai-memory` é negado por permissão (3 vezes na semana), não há regra clara de degradação honesta.
     - *O que melhorar:* Incluir 1 linha orientando: se o MCP `ai-memory` estiver negado ou indisponível, nunca contornar por shell/arquivos locais; apoiar-se no contexto do hook `SessionStart` + código/Git/ADRs e relatar a limitação (sinalizando também warnings de `_lint/report.md` quando houver).
     - *Comportamento esperado:* Comportamento uniforme, seguro e transparente sob restrição de permissão.
  4. **§7 item 1 (`OP-05`, `OP-11`):**
     - *Como está:* Cita testes de integração de pagamento/webhook/auth, `test:db:container` e o canário `bench-ground-truth.test.js` restrito a linhas `withAuth`/`requireAuth`/`createAdminHandler` em `pages/api/`.
     - *Problema:* Omite os demais arquivos vigiados pelo canário (`uploads/[...path].js`, `next.config.js`, `proxy.js`, `MASTER.md`, `variables.css`, `components/UI/*.module.css`), specs Cypress alteradas (`OC-01`) e alterações em configs de tooling/IDE (`.vscode/settings.json`, `OC-04`).
     - *O que melhorar:* Ampliar a frase do canário para citar explicitamente rotas de API, `proxy.js`, `next.config.js` e arquivos base de design vigiados por `scripts/bench/ground-truth.js`; orientar validar specs Cypress novas/alteradas (`npx cypress run --spec` ou registrar pendência se indisponível) e rodar `npm test` após alterações em arquivos de config/ambiente (`.vscode/settings.json`, `jest.config*`).
     - *Comportamento esperado:* Zero surpresas pós-push em gabaritos, E2E ou quebra silenciosa do Jest por variáveis de editor.
  5. **§7 item 2 (`OP-05`):**
     - *Como está:* `"2. Design segue o MASTER (e o override da página)."`
     - *Problema:* Não previne correção isolada de 1 arquivo CSS ignorando arquivos irmãos (`OC-06`), nem lembra de atualizar `design-system/pages/` ou de citar o guard global criado em 20/11.
     - *O que melhorar:* Expandir para: `"2. Design segue o MASTER (e o override da página em design-system/pages/); ao alterar CSS ou tokens, verificar arquivos irmãos, manter overrides sincronizados e garantir tests/unit/tests-hygiene/css-tokens.test.js verde."`
     - *Comportamento esperado:* Prevenção explícita contra reincidência de `DS-01/PR-01`.
  6. **§7 item 6 — Opcional (`OP-13`, sujeito à decisão do dono):**
     - *Avaliação:* Acrescentar ou não breve menção a atualizar `CHANGELOG.md` em entregas notáveis de produto/segurança, sem alterar o padrão de commit `ATT - ...`.
- **O que deve ser preservado:** Todo o restante das seções próprias (§0.1, §0.2, §1, §4, §5, §6, §7.3–7.8) e **integralmente** os blocos gerenciados `<!-- ai-memory:start/end -->` e `<!-- BEGIN/END:nextjs-agent-rules -->`.
- **Impacto nos demais arquivos:** Nenhum efeito quebrante; reforça a leitura e validação cruzada dos dois documentos de arquitetura e de `design-system/`.

---

### 19.2 Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`
- **Por que precisa ser alterado:** Eliminar contradição interna em §4.5 e erro de nomenclatura em §4.8 (`OP-06`), reorganizar item 23 em §8 (`OP-09`) e precisar o comportamento de `Puxar Dados` e filtros em Gestão de Vendas (`OP-12`).
- **Alterações propostas por seção:**
  1. **§4.5 L241 e L245 (`OP-06`, `OP-12`):**
     - *Como está:* L241 informa que `link` é obrigatório no schema e no formulário (ADR-0037) e que `ML_ACCESS_TOKEN` traz carrossel e preço; L245 mantém `"paridade: nome, imagem e preço > 0 obrigatórios; link opcional válido"`. No código, `AdminProducts.js:28` exige `link`, mas `pages/api/products.js:42` aceita opcional.
     - *O que melhorar:* (a) Sob decisão do dono quanto a `pages/api/products.js:42`, atualizar L245 para alinhar com L241 (removendo `"link opcional válido"` caso obrigatório para Modalidade A, ou registrando explicitamente a regra escolhida); (b) em L241, deixar explícito que sem `ML_ACCESS_TOKEN` o `"Puxar Dados"` do Mercado Livre extrai `og:image` do preview HTML e traz **apenas a primeira imagem** (o carrossel completo exige o token).
  2. **§4.8 L283, L286 e L287 (`OP-06`, `OP-12`):**
     - *Como está:* L287 lista o status logístico **`Em preparo`**; L283/L286 não distinguem os 8 badges exibidos na tabela das 6 opções de filtro no `<select>` (`PAYMENT_STATUS_OPTIONS`) nem a pré-contagem silenciosa da subaba `Pedidos`.
     - *O que melhorar:* Trocar **`Em preparo`** por **`Em separação`** em L287 (alinhado a §4.1 L165 e `AdminSales.js:218`) e adicionar nota curta em L283/L286 sobre a diferença entre badges da tabela e opções do filtro `<select>`, além da pré-contagem silenciosa de `Pedidos` ao abrir diretamente em `Produtos Internos`.
  3. **§8 L423–428 (`OP-09`):**
     - *Como está:* O item 23 (`Endurecimento de Segurança das APIs`) aparece dentro da subtabela `**Vendas internas**`.
     - *O que melhorar:* Mover o item 23 para uma subtabela própria `**Segurança de APIs**` (logo abaixo de `**Vendas internas**`), preservando integralmente seu texto técnico.
- **O que deve ser preservado:** Todas as 11 abas, ordem e tabela da §2, barra lateral esquerda recolhível exclusiva (§2.2), subabas (§2.3), regras de proteção (§9), permissões (§6) e demais históricos de §8.
- **Impacto nos demais arquivos:** Alinha 1:1 vocabulário e status logístico com `docs/ARQUITETURA_SITE_PUBLICO.md` §5.1.

---

### 19.3 Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`
- **Por que precisa ser alterado:** Remover frase obsoleta em §3.5 (`OP-07`), alinhar os status em §5.1 ao código real e ao Site Privado (`OP-07`), e compactar o item 25 de §7 removendo duplicação de IDs brutos já guardados em `docs/melhoria_mercadopago.md` (`OP-09`).
- **Alterações propostas por seção:**
  1. **§3.5 L145 (`OP-07`):**
     - *Como está:* `"Os itens de 'Fonte de dados' até o aviso de afiliados descrevem a vitrine implementada hoje, que tem só a Modalidade A."`
     - *O que melhorar:* Remover essa frase residual pré-ADR-0037 (a tabela L147–153 e os itens L155–171 já distinguem claramente Modalidade A e Modalidade B implementadas).
  2. **§5.1 L199–200 (`OP-07`):**
     - *Como está:* L199 lista 5 status de pagamento (`Pendente`, `Aprovado`, `Recusado`, `Cancelado`, `Reembolsado`); L200 lista 5 status de pedido (`Aguardando pagamento`, `Em preparo`, `Enviado`..., `Entregue`, `Cancelado`).
     - *O que melhorar:* Alinhar exatamente a `pages/minha-conta.js:13-31` e `ARQUITETURA_SITE_PRIVADO.md`: 8 status de pagamento (`Pendente`, `Em análise`, `Autorizado`, `Aprovado`, `Recusado`, `Cancelado`, `Reembolsado`, `Contestado`) e 6 status de andamento (`Aguardando pagamento`, `Pago`, `Em separação`, `Enviado` com código de rastreio e endereço de entrega, `Entregue`, `Cancelado`).
  3. **§7 item 25 L237 (`OP-09`):**
     - *Como está:* Célula única com ~4.300 caracteres detalhando cada `ORDTST...`, `PAY...` e `payment_webhook_events.id` dos Pedidos #22–#31.
     - *O que melhorar:* Compactar mantendo o sumário objetivo de todos os cenários validados (PIX Pedido #20, boleto aprovado #21 e expirado #31, crédito aprovado #22, recusas #23/#25–#29, em análise #24, pré-pago #30, webhook real via `cloudflared` com HMAC-SHA256 v2 e idempotência, mais nota sobre `debit_card` opcional), remetendo os identificadores detalhados a `docs/melhoria_mercadopago.md`.
- **O que deve ser preservado:** Ordem das 5 abas, navegação horizontal pública, "Dicas do Dia", "Em Desenvolvimento" visível e desabilitada, regras de proteção (§8) e demais itens de §7.

---

### 19.4 Itens que NÃO Devem ser Modificados (Preservação Obrigatória)
1. Blocos gerenciados `<!-- ai-memory:start/end -->` e `<!-- BEGIN/END:nextjs-agent-rules -->` em `AGENTS.md`.
2. `CLAUDE.md` (`@AGENTS.md`).
3. Regras de proteção em `docs/ARQUITETURA_SITE_PUBLICO.md` §8 e `docs/ARQUITETURA_SITE_PRIVADO.md` §9, ordem e nomenclatura das 5 abas públicas e 11 abas administrativas, navegação horizontal pública e barra lateral esquerda recolhível do painel.
4. Padrão de mensagens de commit `ATT - ...` (decisão expressa do dono em 20/11 — Opção 1A registrada em `docs/melhoria_design.md`).
5. Conteúdo histórico dos Ciclos 1 e 2 em `docs/melhoria_agente.md` e ADRs aceitos em `docs/adr/` (exceto eventual atualização de status se o dono aprovar novo ADR).

---

## 20. Dependências, Impactos e Riscos
- **Dependências:**
  - `OP-06` em `ARQUITETURA_SITE_PRIVADO.md` §4.5 (L245) depende de decisão prévia do dono sobre a divergência `AdminProducts.js:28` × `pages/api/products.js:42`.
  - `OP-06` (§4.8 L287) e `OP-07` (§5.1 L199–200) devem ser aplicados juntos para manter sincronismo 1:1 do vocabulário de pedidos e pagamentos entre Site Privado e Site Público.
  - `OP-05`, `OP-08`, `OP-10` e `OP-11` em `AGENTS.md` são independentes e podem ser aplicados em paralelo ou antes das atualizações nas arquiteturas.
- **Impactos Avaliados:**
  - **No OpenCode:** elimina conflito silencioso entre `AGENTS.md` e anexos `*_append.md`, reforça checagem do canário do bench e previne regressões em CSS/E2E/editor.
  - **No Antigravity:** formaliza o protocolo diante de negativa do MCP `ai-memory`, reforça verificação cruzada de abas administrativas e evita investigações repetidas sobre imagens do Mercado Livre.
  - **Na interpretação e acionamento das documentações:** zera as contradições internas de §3.5/§4.5/§4.8/§5.1 e reduz o custo de tokens na leitura de `ARQUITETURA_SITE_PUBLICO.md` mantendo os mesmos fatos.
- **Riscos e Cuidados na Implementação Futura:**
  - **Inchaço do `AGENTS.md`:** o arquivo é carregado em toda sessão; as inclusões de `OP-05`, `OP-08`, `OP-10` e `OP-11` devem ser formuladas de forma ultra-concisa (acréscimo líquido estimado de 5–8 linhas na seção própria).
  - **Perda de rastreabilidade ao compactar `OP-09`:** manter link explícito e nomes dos arquivos/cenários no resumo do item 25, preservando os IDs completos em `docs/melhoria_mercadopago.md`.
  - **Edição não autorizada de código:** não alterar `pages/api/products.js` durante a atualização documental sem aval explícito do dono para a divergência apontada.

---

## 21. Sequência Recomendada de Implementação
1. **Decisão do dono sobre pendências abertas:** (a) definir se `pages/api/products.js:42` deve exigir `link` obrigatório para Modalidade A em paridade com `AdminProducts.js:28`; (b) decidir se inclui lembrete de `CHANGELOG.md` em `AGENTS.md` §7.6 (`OP-13`); (c) indicar se deseja incluir na mesma rodada o saneamento dos itens operacionais de §24 (`.opencode/*_append.md`, `docs/AGENTS_OPERACAO.md`).
2. **Atualização de `AGENTS.md`:** aplicar `OP-05`, `OP-08`, `OP-10`, `OP-11` (e `OP-13` se aprovado), mantendo intocados os blocos gerenciados.
3. **Atualização sincronizada das arquiteturas:** aplicar juntos `OP-06`, `OP-09` e `OP-12` em `docs/ARQUITETURA_SITE_PRIVADO.md` e `OP-07` e `OP-09` em `docs/ARQUITETURA_SITE_PUBLICO.md`, atualizando a data de `"Última atualização"` nos documentos alterados.
4. **Execução integral dos critérios de validação (§22).**
5. **Registro do resumo de implementação no final de `docs/melhoria_agente.md`** (seguindo o padrão de §25 dos Ciclos 1 e 2).

---

## 22. Critérios de Validação
1. **Clareza e concisão:** `AGENTS.md` permanece enxuto (seção própria antes de `<!-- ai-memory:start -->` ≤ 115 linhas) e seus dois blocos gerenciados permanecem idênticos byte a byte.
2. **Coerência código × documentação:**
   - Busca por `"Em preparo"` e `"que tem só a Modalidade A"` retorna **0 ocorrências** em `docs/ARQUITETURA_SITE_PRIVADO.md` e `docs/ARQUITETURA_SITE_PUBLICO.md`.
   - Status de pagamento (8) e de pedido (6) em `ARQUITETURA_SITE_PUBLICO.md` §5.1 e `ARQUITETURA_SITE_PRIVADO.md` §4.8 conferem 1:1 com `pages/minha-conta.js:13-31` e `components/Admin/AdminSales.js:214-245`.
   - `ARQUITETURA_SITE_PRIVADO.md` §4.5 L241 e L245 concordam entre si e refletem exatamente a decisão do dono para `pages/api/products.js`.
3. **Eliminação de duplicação e organização:**
   - Célula do item 25 em `ARQUITETURA_SITE_PUBLICO.md` §7 fica resumida (< 800 caracteres) preservando link para `docs/melhoria_mercadopago.md`.
   - Item 23 em `ARQUITETURA_SITE_PRIVADO.md` §8 aparece em subtabela própria fora de `"Vendas internas"`.
4. **Gates e testes sem regressão:** `npm run lint`, `npm run lint:chars`, `npm run knip`, `npm run lint:workflows`, `npm run security:check-sql`, `npm run security:check-credentials` e `npx jest tests/unit/scripts/bench-ground-truth.test.js` executados e aprovados com 0 erros após as edições.
5. **Aplicabilidade para os dois agentes:** OpenCode e Antigravity têm comportamento explícito e sem conflito para MCP `ai-memory` negado, canário do bench, specs Cypress, guard `css-tokens.test.js` e precedência sobre `*_append.md`.

---

## 23. Revisão Final do Plano de Ação
Revisão crítica executada conforme a Seção 9 da solicitação:
- **Cobertura completa da janela:** todas as 40 entregas de 16/11–22/11, os 4 relatórios semanais da janela, os ADRs recentes e os 3 documentos de referência completos foram confrontados diretamente com o código atual.
- **Zero duplicação ou inflação indevida:** as propostas mantêm o `AGENTS.md` enxuto, reduzem redundância no Site Público (`OP-09`) e removem contradições internas sem propor reestruturações amplas onde ajustes pontuais resolvem.
- **Compatibilidade com regras e decisões do dono:** todas as regras de proteção (§8 Público e §9 Privado) e a decisão de 20/11 sobre mensagens de commit (`ATT - ...`) foram preservadas; divergências código × doc (`pages/api/products.js:42`) foram separadas explicitamente para decisão do dono antes de qualquer edição.
- **Restrição de escrita verificada:** nenhuma alteração foi realizada em `AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md`, `ARQUITETURA_SITE_PUBLICO.md`, código, testes ou configs durante esta auditoria.

---

## 24. Pendências que Dependem de Análise ou Autorização Futura
1. **Divergência `AdminProducts.js:28` × `pages/api/products.js:42` (`AGENTS.md` §0.2 regra 4):** decidir se `pages/api/products.js` passará a exigir `link` obrigatório na criação (e não vazio na atualização) para produtos externos (`modality = 'external'`), alinhando servidor, formulário e ADR-0037.
2. **Saneamento dos anexos do OpenCode e `docs/AGENTS_OPERACAO.md`:** autorizar atualização de `.opencode/oh-my-opencode-slim/designer_append.md` (trocar `design-system/<projeto>/` e `"HTML + Tailwind"` por `design-system/` + tokens de `variables.css`), `orchestrator_append.md` (alinhar decisões oficiais para `docs/adr/`), `explorer_append.md` (corrigir `"duas duas"`) e `docs/AGENTS_OPERACAO.md` L34 (alinhar nota de `webfetch` do `explorer` com `ask`). *(Resolvida em `6c37ecae` — ver §25.4.)*
3. **Execução de `npm run models:check` no host do OpenCode:** validar o catálogo vivo (`opencode models`) para os 6 modelos + 1 reserva do preset `zen`.
4. **Validação em PostgreSQL real (`test-db-coverage.yml` ou Docker local) pós-`f161227`:** confirmar a execução das novas asserções de `tests/integration/domain/customers.db.test.js` (`password_hash = NULL` e `GOOGLE_ACCOUNT_CONFLICT`). *(Resolvida em 26–29/11/2026 — ver Ciclo 4 §2; reconfirmada no CI e localmente em 02/12/2026 — ver §25.5.)*
5. **Limpeza dos 20 warnings em `_lint/report.md` da wiki do `ai-memory` (23/11 07:48 BRT):** requer sessão com permissão liberada no MCP `ai-memory`. *(Resolvida em 23–24/11/2026 — ver §25.4.)*
6. **Handoff pendente (`23/11 00:17 BRT`, `antigravity-cli`):** avaliar com o operador se deseja configurar `ML_ACCESS_TOKEN` para importar todas as imagens do carrossel do Mercado Livre no `"Puxar Dados"` (`pages/api/admin/fetch-ml.js`).
7. **Atualização retroativa opcional de `CHANGELOG.md` (20–22/11):** registrar ou consolidar as entregas de `a681cc5`, `25081d9`, `00758a7`, `e934811` (ADR-0043), `c676098`, `28b6b17`, `0091855` e `ee4ed2e`.
8. **Pendências de ciclos anteriores aguardando definição do dono/ambiente:** (a) aba pública `"Em Desenvolvimento"`; (b) `Opção 2B` de `docs/melhoria_design.md` (`axe-core` + `cypress-axe`) e inspeção visual ao vivo em `localhost:3000` nos 4 viewports; (c) habilitação comercial opcional de `debit_card` direto no Mercado Pago.


---

## 25. Registro da Implementação — OC-10 e Oportunidades do Ciclo 3 (23/11/2026)

Com autorização do operador (`"ajuste o que é necessário para ficar ok"` sobre o caso `OC-10`, seguida da aprovação para incluir `OP-05`, `OP-11`, `OP-12` e `OP-13`), foram aplicadas todas as correções e oportunidades do Ciclo 3 (9/9 oportunidades concluídas), preservando integralmente o histórico dos Ciclos 1, 2 e 3 e os blocos gerenciados de `AGENTS.md`.

### 25.1. Situação dos Subitens do OC-10

| Subitem | Escopo | Ação aplicada | Status |
|---|---|---|---|
| **(a)** Privado + `/api/products` | `pages/api/products.js:42` e `docs/ARQUITETURA_SITE_PRIVADO.md` | `productFieldSchemas.link` passou a exigir string não vazia e URL válida (paridade com `AdminProducts.js:28` e ADR-0037), com 2 novos casos e payloads atualizados em `tests/integration/api/products.test.js`; `ARQUITETURA_SITE_PRIVADO.md` atualizado para `2026-11-23` (§4.5 L241 explicitando 1 imagem via `og:image` sem `ML_ACCESS_TOKEN`; §4.5 L245 alinhado; §4.8 L287 corrigido de `"Em preparo"` para `"Em separação"`; §8 item 23 movido para subtabela `Segurança de APIs`). | **Resolvido** |
| **(b)** Site Público | `docs/ARQUITETURA_SITE_PUBLICO.md` | Atualizado para `2026-11-23`: removida a frase residual pré-ADR-0037 em §3.5 L145; §5.1 L199–200 sincronizado com os 8 status de pagamento e 6 de andamento de `pages/minha-conta.js`; §7 item 25 compactado mantendo resumo completo e ponteiro para `docs/melhoria_mercadopago.md`. | **Resolvido** |
| **(c)** `AGENTS.md` × OpenCode | `AGENTS.md`, `.opencode/oh-my-opencode-slim/{designer,orchestrator,explorer}_append.md`, `docs/AGENTS_OPERACAO.md` | Explicitada em `AGENTS.md` §2 a prevalência de `AGENTS.md` e `docs/` sobre anexos locais; `designer_append.md` alinhado a `design-system/MASTER.md` e CSS Modules + `variables.css` (sem Tailwind); `orchestrator_append.md` alinhado a ADRs em `docs/adr/`; corrigido typo `"duas duas"` em `explorer_append.md`; corrigida nota de `webfetch` do `explorer` (`ask`) em `docs/AGENTS_OPERACAO.md:34`. | **Resolvido** |
| **(d)** MCP `ai-memory` + lint | `AGENTS.md` §3 e wiki `_lint/report.md` | Adicionado protocolo de degradação honesta em `AGENTS.md` §3 (`6c37ecae`). Saneamento da wiki executado no OpenCode (`ai-memory` `3.6.0`, 23–24/11): reescrita `decisions/slim-3-0-5-librarian-virou-parte-do-explorer.md` (`explorer = hy4-flash-free`, `orchestrator = deepseek-v4.1-flash-free`, ADR-0008; `feedback_flagged` eliminado); saneados os `20` grupos `duplicate` em `sessions/*` (`59` stubs `<= 5` obs apagados, `86` H1 desambiguados com ` — sessão <id8>`, `7` guardiões limpos; `default/bench` de `5` warnings para `0` achados), levando `pessoal/caminhar` a **`0` warnings** (`15 stale` + `25 similarity_candidate` info); registrado `gotchas/lint-duplicate-em-sessions-e-ruido-estrutural.md` e aberta issue upstream `akitaonrails/ai-memory#2447`. | **Resolvido** |
| **(e)** `CHANGELOG.md` | `CHANGELOG.md` (`## [Não publicado]`) | Registradas as alterações relevantes de 20–22/11 (`a681cc5`, `25081d9`, `00758a7`, `e934811` / ADR-0043, `c676098`, `c1dd831`, `c64424a`, `54ed1f3`, `28b6b17`, `0091855`, `ee4ed2e`) e a paridade/alinhamento de 23/11. | **Resolvido** |

### 25.2. Status Atualizado das Oportunidades do Ciclo 3 (§16)

| ID | Status | Observação |
|---|---|---|
| **OP-05** | **Concluída** | Ampliado `AGENTS.md` §7 item 1 com todos os alvos do canário `bench-ground-truth.test.js` e gate para specs Cypress novas/alteradas; atualizado §7 item 2 com sincronização de `design-system/pages/`, varredura de arquivos irmãos e guard `css-tokens.test.js`. |
| **OP-06** | **Concluída** | Paridade de `link` aplicada em `pages/api/products.js` e `ARQUITETURA_SITE_PRIVADO.md` §4.5/§4.8 corrigido. |
| **OP-07** | **Concluída** | `ARQUITETURA_SITE_PUBLICO.md` §3.5 L145 e §5.1 L199–200 sincronizados ao código. |
| **OP-08** | **Concluída** | Protocolo de degradação honesta para `ai-memory` indisponível/negado adicionado em `AGENTS.md` §3. |
| **OP-09** | **Concluída** | Item 25 do Site Público compactado e item 23 do Site Privado movido para subtabela `Segurança de APIs`. |
| **OP-10** | **Concluída** | Regra de prevalência em `AGENTS.md` §2 + saneamento de `*_append.md` e `AGENTS_OPERACAO.md`. |
| **OP-11** | **Concluída** | Incluído em `AGENTS.md` §0.3 passo 5 o checklist de paridade/helpers/atalhos em telas administrativas e em §7 item 1 a obrigatoriedade de `npm test` ao alterar configs de ambiente/ferramentas. |
| **OP-12** | **Concluída** | §4.5 L241 (`og:image` única sem `ML_ACCESS_TOKEN`) e §4.8 L283 (`PAYMENT_STATUS_OPTIONS` com 6 opções vs 8 badges e pré-carregamento da contagem de `Pedidos`) documentados integralmente. |
| **OP-13** | **Concluída** | Adicionado em `AGENTS.md` §7 item 6 o registro de entregas funcionais ou de segurança notáveis em `CHANGELOG.md`, mantendo intacto o padrão de commits `ATT - ...`. |

### 25.3. Arquivos Alterados e Validações
- **Arquivos modificados:** `pages/api/products.js`, `tests/integration/api/products.test.js`, `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, `docs/AGENTS_OPERACAO.md`, `.opencode/oh-my-opencode-slim/designer_append.md`, `.opencode/oh-my-opencode-slim/orchestrator_append.md`, `.opencode/oh-my-opencode-slim/explorer_append.md`, `CHANGELOG.md` e `docs/melhoria_agente.md`.
- **Validação executada sobre o código e documentos:**
  - `npm test -- --silent` (após as alterações em `pages/api/products.js` e `tests/integration/api/products.test.js`): `241 passed, 8 skipped (249 total)` suítes (`2.092 passed, 96 skipped`, `6 snapshots`), incluindo `tests/integration/api/products.test.js` (`39/39`) e `tests/unit/scripts/schema-sources.test.js` (`7/7`). *(As 8 suítes `*.db.test.js` seguem aguardando Docker/CI `test-db-coverage.yml`, sem alteração em `lib/domain/`).*
  - `npx jest tests/unit/scripts/bench-ground-truth.test.js tests/unit/tests-hygiene/css-tokens.test.js --silent` (após as atualizações finais em `AGENTS.md` e `docs/`): `2/2` suítes (`21/21` testes aprovados).
  - `npm run lint`, `npm run knip`, `npm run lint:workflows` e `npm run lint:chars` (após a última edição): todos com `0` erros/avisos (`security:check-sql` e `security:check-credentials` também verdes sobre a base JS inalterada desde o passo anterior).
  - Conferência de ausência de termos legados em `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md` (`"Em preparo"`, `"que tem só a Modalidade A"`, `"link opcional válido"`): `0` ocorrências; blocos gerenciados de `AGENTS.md` intactos e seção própria antes de `<!-- ai-memory:start -->` dentro do limite de concisão.

### 25.4. Situação Consolidada das Pendências do §24 (atualizado em 24/11/2026)

Preservando o §24 como retrato original da auditoria de `23/11/2026 08:00:43`, o estado atual de cada pendência após as entregas de `23–24/11/2026` (`6c37ecae` → `3d0136c6` e sessão OpenCode no `ai-memory` `3.6.0`) é:

| Item do §24 | Status atual | Evidência / Observação |
|---|---|---|
| **1.** Paridade de `link` em `pages/api/products.js:42` | **Resolvida** | Aplicada em `6c37ecae` (`§25.1 a`, `OP-06`). |
| **2.** Saneamento de `*_append.md` e `docs/AGENTS_OPERACAO.md` | **Resolvida** | Aplicada em `6c37ecae` (`§25.1 c`, `OP-10`). |
| **3.** Catálogo vivo do OpenCode (`npm run models:check`) | **Resolvida** | Validado no host do OpenCode e endurecido nos commits `084568e6`, `d3d3e3de`, `93fe9600`, `86b81950`, `9c0907a7` e `3d0136c6` (ADR-0008: `explorer = hy4-flash-free`, `--standalone` padrão, saída `2` para `NÃO VERIFICADO` fora do host, `expectedAgents` com `extends` e `disabled_agents`, `22/22` testes em `check-model-catalog.test.js`). |
| **4.** Validação em PostgreSQL real pós-`f161227` | **Pendente** | Aguarda execução de `npm run test:db:container` com Docker ativo ou job `test-db-coverage.yml` no CI. |
| **5.** Limpeza dos 20 warnings em `_lint/report.md` (`ai-memory`) | **Resolvida** | Saneada via OpenCode (`ai-memory` `3.6.0`): `pessoal/caminhar` com **`0` warnings** (`15 stale` + `25 similarity_candidate` info) e `default/bench` com **`0` achados**; causa raiz histórica já bloqueada em duas camadas (`ai-memory >= 3.4.7` #2300 e `exigirIsolamentoDeBench()` em `scripts/bench/runner-comum.js`, `9/9` testes em `bench-isolation.test.js`, ADR-0035 / ADR-0008). Lacuna residual de `memory_write_page` com `title` explícito duplicado reportada em `akitaonrails/ai-memory#2447` (acompanhamento externo opcional). |
| **6.** Handoff sobre `ML_ACCESS_TOKEN` em `fetch-ml.js` | **Pendente** | Decisão de produto/operação do dono (comportamento atual sem token já explicitado em `ARQUITETURA_SITE_PRIVADO.md` §4.5). |
| **7.** Atualização retroativa de `CHANGELOG.md` (20–22/11) | **Resolvida** | Aplicada em `6c37ecae` (`§25.1 e`, `OP-13`). |
| **8.** Pendências de ciclos anteriores (`Em Desenvolvimento`, `axe-core` + 4 viewports, `debit_card`) | **Pendente** | Seguem aguardando definição do dono/ambiente. |

---

# Relatório de Auditoria Semanal — Ciclo 4 (01/12/2026)
## Fluxo de Trabalho do OpenCode e Antigravity e Plano de Melhoria dos Agentes

## 1. Identificação da Auditoria
- **Projeto:** O CAMINHAR COM DEUS (`/home/gus/projetos/Caminhar`)
- **Data e Horário da Execução:** 01/12/2026, 23:33:04 (`America/Sao_Paulo` / BRT, `-03:00`)
- **Período Analisado:** de 24/11/2026, 23:33:04 até 01/12/2026, 23:33:04 (`America/Sao_Paulo` / BRT)
- **Amplitude Efetiva:** 7 dias completos (168 horas retroativas).
- **Agentes Auditados:** OpenCode (`oh-my-opencode-slim`) e Antigravity (Google DeepMind).
- **Executor desta Auditoria:** Antigravity (rotina semanal de diagnóstico — modo exclusivamente analítico).
- **Status da Auditoria:** Análise, diagnóstico e Plano de Ação concluídos e revisados. **Nenhuma implementação ou alteração nos arquivos de origem foi executada.**

---

## 2. Período Analisado
- **Data/Hora Inicial:** 24/11/2026, 23:33:04 `-03:00` (`America/Sao_Paulo`)
- **Data/Hora Final:** 01/12/2026, 23:33:04 `-03:00` (`America/Sao_Paulo`)
- **Quantidade de Dias Efetivamente Abrangidos:** 7 dias.
- **Corte Estrito de Fronteira Temporal:** os 5 commits registrados em `24/11/2026` entre `00:58:28` e `18:08:57 -03:00` (`42541e0a`, `ff57a203`, `0ab2716e`, `16558ec8`, `1d1d9adc`) são anteriores ao limite exato de 168 horas (`24/11/2026 23:33:04 -03:00`) e **não** foram contabilizados como evidências operacionais do Ciclo 4 (constando apenas como linha de base histórica já fechada no Ciclo 3 §25.4).
- **Diferenciação Estrita entre Referências e Evidências:**
  - **Referências estruturais (consultadas integralmente, independentemente da data de modificação):** `/home/gus/projetos/Caminhar/AGENTS.md` (266 linhas, 26.460 bytes; 100 linhas próprias antes de `<!-- ai-memory:start -->`), `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (453 linhas, 84.079 bytes; última atualização `2026-11-29`) e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (253 linhas, 61.574 bytes; última atualização `2026-11-29`), complementadas por `docs/AGENTS_OPERACAO.md`, `CLAUDE.md`, `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/*_append.md`, `.github/workflows/{test-coverage,test-db-coverage,e2e}.yml`, `eslint.config.js`, `scripts/bench/ground-truth.js`, `scripts/diagnostics/lint-chars.js` e `package.json`.
  - **Evidências operacionais (exclusivamente dos últimos 7 dias):** 18 commits no Git (de `ed8de005` em `26/11 08:59:09 -03:00` até `a737937b` em `01/12 17:31:22 -03:00`), 4 ADRs criados (`0044` a `0047`) e 2 atualizados (`0042` e `0008`), 4 relatórios temáticos atualizados (`melhoria_mercadopago.md`, `melhoria_google.md`, `melhoria_design.md`, `melhoria_API.md`), `CHANGELOG.md`, 57 runs do GitHub Actions capturados na janela em `logs/github-actions-snapshot.json`, logs locais de `01/12/2026` (`tests-output.log`, `coverage-output.log`, `eslint.log`), resultados dos gates estáticos e canários executados em modo somente leitura em `01/12/2026 23:35 BRT`, e o contexto passivo injetado pelo hook `SessionStart` do `ai-memory` em `01/12/2026 23:32 BRT`.

### Atualização de Status dos Itens Abertos do Ciclo 3 (§24 e §25.4)

| Item do Ciclo 3 | Situação em 24/11 (§25.4) | Status atualizado em 01/12/2026 | Evidência na janela (24/11 23:33 → 01/12 23:33) |
|---|---|---|---|
| **4.** Validação em PostgreSQL real pós-`f161227` | Pendente | **Resolvida (26–29/11/2026)** | Workflow `Test Coverage Gate (banco real)` concluiu **17/17 runs com `success`** na janela — destaque para Run `#185` (`46146061096`, `28/11`, `12/12` suítes / `110/110` testes validando `customers.db.test.js` com `23505`, `password_hash = NULL`, `GOOGLE_ACCOUNT_CONFLICT` e `customer_refresh_tokens`) e Run `#191` (`46323857139`, `29/11`, validando `products.db.test.js`). *(Ressalva nova aberta para SQL fora de `lib/domain/` em `lib/auth/auth.js` e `pages/api/admin/stats.js` — ver `OC-17`.)* |
| **6.** Handoff sobre `ML_ACCESS_TOKEN` em `fetch-ml.js` | Pendente | **Permanece pendente** | Comportamento atual sem token (1 imagem via `og:image`) segue explicitado em `ARQUITETURA_SITE_PRIVADO.md` §4.5; configuração da credencial depende do dono. |
| **8a.** Aba pública `"Em Desenvolvimento"` | Pendente | **Permanece pendente** | Mantida visível e desabilitada conforme regra de proteção §8 do Site Público. |
| **8b.** `Opção 2B` (`axe-core` + `cypress-axe`) e 4 viewports | Pendente | **Parcialmente resolvida (28/11/2026)** | Validação automatizada nos 4 viewports (`375×812`, `768×1024`, `1024×768`, `1440×900`) implementada em `cypress/e2e/design_responsive_a11y.cy.js` (`67a13f4d`) e aprovada no CI (`E2E Isolated #197` a `#204`); permanece aberta apenas a decisão opcional de adicionar `axe-core` + `cypress-axe`. |
| **8c.** Habilitação comercial de `debit_card` direto no MP | Pendente | **Evoluída para configurável (26/11/2026)** | Flags `MP_ENABLE_DEBIT_CARD` e `NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD` implementadas no ADR-0045 (`4751bd49`); decisão comercial final permanece pendente para o go-live em produção HTTPS (`live_mode: true`). |

---

## 3. Objetivo da Análise
Executar uma auditoria profunda, completa, criteriosa e estritamente baseada em evidências dos últimos 7 dias sobre todo o fluxo operacional do **OpenCode** e do **Antigravity** no projeto Caminhar, avaliando organização, clareza, precisão, consistência, prevenção, correções e integração entre `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` e `docs/ARQUITETURA_SITE_PUBLICO.md`, a fim de elaborar um **Plano de Ação detalhado** para aprimoramento contínuo desses três arquivos de referência sem realizar nenhuma implementação nesta etapa.

---

## 4. Fontes Consultadas e Evidências Disponíveis
1. **Referências estruturais e configurações de agentes (lidas integralmente):**
   - `/home/gus/projetos/Caminhar/AGENTS.md` (L1–266), `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (L1–453) e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (L1–253).
   - `docs/AGENTS_OPERACAO.md`, `CLAUDE.md`, `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/{orchestrator,explorer,designer,fixer,oracle}_append.md`.
   - `.github/workflows/test-coverage.yml`, `.github/workflows/test-db-coverage.yml`, `.github/workflows/e2e.yml`, `eslint.config.js`, `scripts/bench/ground-truth.js`, `scripts/diagnostics/lint-chars.js` e `package.json`.
2. **Histórico Git estritamente dos últimos 7 dias (18 commits cronológicos, de `26/11` a `01/12`):**
   - **26/11:** `ed8de005` (*ATT - Melhorias Mercado Pago* — ADR-0044, 52 arquivos), `30f83199` (*ATT - Melhorias Mercado Pago 02* — k6 security + E2E checkout, 19 arquivos), `4751bd49` (*ATT - Melhorias Mercado Pago 03* — ADR-0045, estorno opt-in, `orders:expire`, `mp:preflight`, 42 arquivos).
   - **27/11:** `98b4c186` (*ATT - diag:actions* — filtro `partitionFailedRuns` de falhas ativas em `check-github-actions.js`, 6 arquivos).
   - **28/11:** `e975f207` (*ATT - Problemas e erros encontrados Google* — `MG-11` a `MG-15`, 24 arquivos), `548100db` (*ATT - Correções e melhorias identificadas Google* — Ciclo 5, `429`/`5xx`, `next-sitemap`, 23 arquivos), `0618d3ab` (*ATT - Melhorias Google e Docs* — ADR-0046, `customer_refresh_tokens` + migration `024`, 24 arquivos), `fd97b388` (*ATT - DOCS* — sincronização de inventários `PROJECT_*` e relatórios, 14 arquivos), `775d925d` (*ATT - Problemas Identificados Design* — `DS-04`–`DS-07`, `PR-05`–`PR-06`, 10 invariantes CSS, 35 arquivos), `67a13f4d` (*ATT - Problemas Recorrentes Design* — fechamento global `style={{`/`--color-text-tertiary`, 11º invariante e `design_responsive_a11y.cy.js`, 43 arquivos).
   - **29/11:** `077d71d7` (*ATT - Melhorias e Refinamentos API* — ADR-0047 + `PA-01`–`PA-03` + `api-handler-return.test.js`, 97 arquivos), `f2cbc279` (*ATT - DOCS* — validação CI de `077d71d7`, 5 arquivos), `e5c8bc6a` (*ATT - Produtos Gategorias* — fix `useApiFetch` `staleTime` por chave + `ProductList` + `normalizeProductCategory()`, 25 arquivos), `397b298c` (*ATT - DOCS* — validação CI de `e5c8bc6a`, 5 arquivos).
   - **30/11:** `0d7b8385` (*ATT - Ajustes Refinados Bench* — ADR-0008 §30/11, `copia.js`, `preparar-copia.js`, `contaminacao.js`, 21 arquivos), `254069fc` (*ATT - Fix bench lint errors* — fix ESLint pós-CI `#208` + inclusão de `npm run lint` em `AGENTS.md` §7.8, 4 arquivos).
   - **01/12:** `6992fb0f` (*ATT - Update structure* — atualização de `.agents/skills/ai-memory-*` e mapas `estrutura*`/`tree.txt`, 8 arquivos), `a737937b` (*ATT - Proxy* — `tests/unit/proxy.test.js` 18 casos e 100% de cobertura em `proxy.js`, 13 arquivos).
3. **ADRs, relatórios e changelog produzidos/atualizados na janela:**
   - Novos ADRs: `0044`, `0045`, `0046`, `0047` + `docs/adr/README.md`; atualizações em `0042` (`e975f207`) e `0008` (`0d7b8385`).
   - Relatórios atualizados na janela: `docs/melhoria_mercadopago.md`, `docs/melhoria_google.md`, `docs/melhoria_design.md`, `docs/melhoria_API.md` e `CHANGELOG.md`.
4. **Confronto direto no código-fonte e auditoria estrutural dos 3 documentos:**
   - Inspeção direta em `pages/admin.js`, `components/Admin/{AdminDashboard,AdminProducts,AdminSales}.js`, `components/Features/{Music/MusicGallery,Video/VideoGallery,Products/ProductList}.js`, `pages/minha-conta.js`, `pages/api/auth/{login,refresh,check,logout}.js`, `pages/api/{cleanup-test-data,ip-diagnostico,settings,upload-image,videos,products}.js`, `pages/api/admin/{audit,stats}.js`, `lib/cache/cache.js`, `lib/domain/products.js`, `next-sitemap.config.js`, `tests/unit/scripts/schema-sources.test.js` e `tests/unit/tests-hygiene/api-handler-return.test.js`.
   - Varredura programática de links Markdown, caminhos citados entre crases e comprimento de linhas/bytes nos 3 documentos de referência.
5. **Logs locais e snapshot de CI (`01/12/2026`):**
   - `logs/github-actions-snapshot.json` (capturado em `01/12/2026 08:53:02 BRT`): **57 runs** estritamente na janela (`56 success`, `1 failure` histórica superada: `Lint & Test Coverage Gate` Run `#208` / ID `46552017818` no commit `0d7b8385`, corrigida em 15 minutos no `#209` / `254069fc`; `0` falhas ativas). Distribuição por workflow: `Lint & Test Coverage Gate` (17), `Test Coverage Gate (banco real)` (17), `E2E Isolated (Cypress)` (17), `Load Tests (k6)` (6).
   - `logs/tests-output.log` (`01/12 17:27 BRT`): `256 passed, 12 skipped (268 total)` suítes | `2.360 passed, 111 skipped (2.471 total)` testes | `6 snapshots` (`exit_code=0`).
   - `logs/coverage-output.log` (`01/12 17:29 BRT`): cobertura global **`96.44% Stmts | 88.01% Branch | 96.37% Funcs | 96.44% Lines`** (`exit_code=0`).
   - `logs/eslint.log` (`01/12 17:30 BRT`): `exit_code=0`.
6. **Gates estáticos e canários executados ao vivo em modo somente leitura (`01/12/2026 23:35 BRT`):**
   - `npm run lint`: `0` erros/warnings.
   - `npm run knip`: `0` issues (`Excellent, Knip found no issues`).
   - `npm run lint:workflows`: `0` erros (`actionlint 1.7.12`).
   - `npm run lint:chars`: `0` caracteres inesperados em `822` arquivos.
   - `npm run security:check-sql`: `0` vulnerabilidades em `272` arquivos.
   - `npm run security:check-credentials`: `0` credenciais hardcoded em `110` arquivos.
   - `npm run models:check`: `EXIT=2`, `status: NÃO VERIFICADO` (`spawnSync opencode ENOENT`, preset local `zen` sintaticamente válido com `6` modelos e `1` reserva).
   - Suítes Jest canário/higiene (`bench-ground-truth`, `css-tokens`, `api-handler-return`, `schema-sources`, `proxy`, `check-model-catalog`): **`6 passed, 6 total` suítes (`75/75` testes)**.
7. **Contexto passivo injetado pelo hook `SessionStart` (`01/12/2026 23:32 BRT`):**
   - Handoff pendente de sessão única (`antigravity-cli`, `01/12 17:45:46 BRT`, `sessions/192dc899-c69e-40a2-884f-4e1a7886de58.md`), defaults de perfil, briefing de decisões pinadas e ausência de alerta `_lint/report.md` (consistente com `0` warnings saneados em `28/11`).

---

## 5. Limitações Encontradas Durante a Investigação
1. **MCP `ai-memory` negado por permissão nesta sessão:** as chamadas `memory_briefing`, `memory_recent` e `memory_status` foram bloqueadas por negativa de permissão no MCP. Seguindo `AGENTS.md` §3, não houve tentativa de contorno por shell ou leitura de arquivos internos da memória; a investigação apoiou-se no contexto injetado no `SessionStart` e nos artefatos versionados em código/Git/ADRs/relatórios. *(Contraste registrado: em `28/11`, durante o fechamento de `PR-07` em `docs/melhoria_design.md`, o MCP `ai-memory` esteve liberado ao vivo no Antigravity; em `01/12`, voltou a estar negado.)*
2. **Atribuição individual por agente nos commits (`NÃO DETERMINADO`):** todos os 18 commits da janela têm autor Git único (`caminhar`), o diretório `/home/gus/.gemini/antigravity/brain/` contém no sandbox apenas a conversa atual e não há acesso a `~/.local/share/opencode/opencode.db`. Por isso, a atribuição entre OpenCode e Antigravity em cada entrega específica permanece `NÃO DETERMINADO` fora dos registros explícitos em `docs/adr/0008-*` e nos relatórios em `docs/melhoria_*.md`.
3. **Catálogo vivo do OpenCode não verificável fora do host (`EXIT=2`):** `npm run models:check` retorna `status: NÃO VERIFICADO` (`spawnSync opencode ENOENT`) no ambiente do Antigravity. O último registro vivo (`EXIT=0`) consta em `ADR-0008` §30/11/2026 (confirmando `11` free + `1` local, `tidepool` fora no upstream e zero trocas de atribuição).
4. **Defasagem parcial do snapshot local do CI:** `logs/github-actions-snapshot.json` foi capturado em `01/12/2026 08:53 BRT` (após `6992fb0f`), não incluindo ainda o commit `a737937b` (`ATT - Proxy`, `01/12 17:31 BRT`); o sandbox não possui acesso de rede externa para consultar `api.github.com` em tempo real.
5. **Ausência de runtime Docker local e proteção de `.env*`:** as `12` suítes `*.db.test.js` permanecem em `auto-skip` no sandbox local (compensadas pelos `17/17` runs verdes do `Test Coverage Gate (banco real)` no CI até `6992fb0f`), e arquivos `.env*` não foram lidos (`AGENTS.md` §6).

---

## 6. Compreensão da Estrutura Atual dos Agentes
- **Como `AGENTS.md` orienta os agentes:** atua como constituição operacional carregada em toda sessão por OpenCode (`oh-my-opencode-slim`), Antigravity e Claude Code (via `CLAUDE.md` `@AGENTS.md`). Define em `100` linhas próprias o roteamento obrigatório (`§0.1`), regras de trabalho com documentos (`§0.2`), passo a passo de execução (`§0.3`), idioma/estilo (`§1`), divisão de papéis (`§2`), governança de memória/ADRs (`§3`), design system (`§4`), revisão de front-end (`§5`), segurança/limites e padrão de rotas (`§6`) e Definição de Pronto (`§7`). Os dois blocos gerenciados ao final (`ai-memory` e `nextjs-agent-rules`) completam as `266` linhas totais.
- **OpenCode (`oh-my-opencode-slim`):** opera com 5 papéis em `preset: "zen"` (`orchestrator`: `deepseek-v4.1-flash-free` + reserva `nemotron-3.5-super-vl-free`; `oracle`: `beam-free`; `explorer`: `hy4-flash-free`; `designer`: `big-pickle`; `fixer`: `iceman-free`; `small_model`: `beam-free`). Anexos `.opencode/oh-my-opencode-slim/*_append.md` e `docs/AGENTS_OPERACAO.md` foram saneados em `23/11` e mantiveram 100% de aderência a `AGENTS.md` na janela. Na medição empírica de modelos (`scripts/bench/`), o commit `0d7b8385` substituiu o `cp -a` anterior por cópia limpa sem resposta (`preparar-copia.js` + `copia.js`), certificado vinculado ao `HEAD` e conferência fora da cópia.
- **Antigravity:** executa o ciclo de ponta a ponta acumulando os papéis na sequência (`planejamento/memória → design → implementação → revisão`, `AGENTS.md` §2), utilizando os guardrails locais de `frontend-checklist-global` + `design-system/MASTER.md` em vez do MCP remoto `frontend-checklist` (§5), degradando de forma honesta com `SessionStart` + código/Git/ADRs quando `ai-memory` é negado (§3) e relatando `NÃO VERIFICADO` quando `opencode` ou Docker estão ausentes (§0.3.6 e §7.1).
- **Acionamento das documentações complementares:** `AGENTS.md` §0.1 exige leitura integral de `ARQUITETURA_SITE_PUBLICO.md` para qualquer ajuste na área pública, leitura integral de `ARQUITETURA_SITE_PRIVADO.md` para o painel `/admin`, e leitura de **ambos** quando a alteração cruza os dois ambientes (`components/UI/`, `pages/styles/`, Produtos/Vendas/Contas de visitante e rotas compartilhadas `/api/settings`, `/api/products`, `/api/upload-image`, `/api/status`, `/api/uploads/[...path]`). Decisões arquiteturais oficiais vão para `docs/adr/` e entregas notáveis para `CHANGELOG.md`.

---

## 7. Diagnóstico do `AGENTS.md`
- **Pontos Fortes (preservar):**
  - Mantém concisão exemplar (**100 linhas próprias** antes dos blocos gerenciados; `26.460` bytes totais) apesar de ter incorporado três ajustes cirúrgicos na semana (`ed8de005` em `26/11`, `67a13f4d` em `28/11` e `254069fc` em `30/11`).
  - As evoluções do Ciclo 3 (`OP-05`, `OP-08`, `OP-10`, `OP-11`, `OP-13`) funcionaram na prática: `CHANGELOG.md` foi atualizado em toda entrega notável da janela, a precedência sobre `*_append.md` não apresentou conflito, e o protocolo de degradação para `ai-memory` negado orientou corretamente esta sessão.
  - A regra de varredura horizontal em `§0.3` passo 5 (`ed8de005`) e a exigência de `--color-text-secondary` + `cypress/e2e/design_responsive_a11y.cy.js` em `§7.2` (`67a13f4d`) fecharam falhas recorrentes da semana anterior.
  - Nenhum link ou caminho interno do repositório está quebrado (`0` erros).
- **Fragilidades e Lacunas Verificadas (evidências dos últimos 7 dias):**
  1. **Lista de gates bloqueantes do CI ainda incompleta em `§7.8` e `§7.1` (`OC-11`):** após o commit `0d7b8385` quebrar o workflow `Lint & Test Coverage Gate` (Run `#208`) no ESLint, `254069fc` incluiu `npm run lint` em `§7.8`. Contudo, `.github/workflows/test-coverage.yml` (L106–125) reprova também em **`npm run lint:chars`** (`Run Character Lint`), **`npm run security:check-sql`** e **`npm run security:check-credentials`** em **todo** push (não apenas quando se alteram APIs/SQL/auth), além de exigir `npm run build` + `npx jest --ci --coverage` (aplicando `coverageThreshold` que `npm test` puro sem `--coverage` não verifica).
  2. **Escopo da regra SQL (ADR-0039) em `§7.1` limitado a `lib/domain/` (`OC-17`):** a redação atual cita `"SQL novo ou alterado em lib/domain/ ou em migration"`, mas a varredura real do código mostra **18 arquivos com `query(` direta fora de `lib/domain/`** (5 em `lib/` e 13 em `pages/api/`). O ADR-0047 (`077d71d7`) alterou SQL exatamente em `lib/auth/auth.js` (`refreshAccessToken`) e `pages/api/admin/stats.js` (`COUNT(*) FILTER`), que não são cobertos por `tests/unit/scripts/schema-sources.test.js` (restrito a `lib/domain/*.js`) nem possuem `*.db.test.js`.
  3. **Falta de referência à guarda `api-handler-return.test.js` em `§6`/`§7.1` (`OC-13`):** o incidente `PA-01`–`PA-03` (`077d71d7`) revelou que `return res.end(...)` passa silenciosamente em `node-mocks-http` mas gera aviso no `api-resolver.js` real do Next.js; a guarda estática já existe em `tests/unit/tests-hygiene/api-handler-return.test.js`, mas ainda não está citada nas regras de API do `AGENTS.md`.
  4. **Varredura horizontal de `§0.3` passo 5 ainda restrita ao backend/admin (`OC-12`, `OC-14`):** a regra manda varrer rotas irmãs e verbos CRUD, mas em `548100db` o endurecimento de `GET /api/customer/auth` (rate limit `429`) provocou falso redirecionamento para `/entrar` no frontend (`minha-conta.js` e `checkout/[id].js`), e em `e5c8bc6a` o `staleTime` de `useApiFetch` só era pego testando o componente consumidor (`ProductList`) junto ao hook real (sem mockar `useApiFetch`).
  5. **Ausência de diretriz anti-inchaço documental em `§0.2` regra 5 (`OC-18`):** sem um lembrete curto de que IDs de execução de CI, histórico minuto a minuto e evidências detalhadas pertencem a `CHANGELOG.md` e `docs/melhoria_*.md` (não às arquiteturas), os dois documentos de arquitetura voltaram a inchar além de 46 KB.
  6. **Ressalva operacional do OpenCode em `§0.3` passo 6 e CI snapshot (`OC-16`, `OC-20`):** `ADR-0008` (§30/11) comprovou na prática que **`id` listado em `opencode models` pode estar morto no upstream** (`tidepool-alpha-free` falhando com `"Model is unavailable"` em 1 s) e que benches rodam exclusivamente em `/var/tmp` via `scripts/bench/preparar-copia.js`.

---

## 8. Diagnóstico da Arquitetura do Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md`)
- **Pontos Fortes (preservar):**
  - **Zero contradições diretas com o código-fonte:** todas as 11 abas e permissões conferem 1:1 com `ADMIN_NAV_ITEMS` (`pages/admin.js:31-43`); os 8 cartões e tokens de cor de `AdminDashboard.js:106-196` conferem integralmente com §4.1; `PAYMENT_STATUS_OPTIONS` (`8` opções) e `ORDER_STATUS_OPTIONS` (`6` opções, com `Em separação`) de `AdminSales.js:206-226` batem 1:1 com §4.8; as 4 subabas de Segurança, proteção do usuário/cargo `admin`, rate limits e regras dos ADRs `0044`, `0045` e `0047` conferem com o código, e há `0` links quebrados.
  - Em `397b298c`, o item 25 de §8 sincronizou a correção de `Categoria` entre `AdminProducts.js` e `AdminSales.js`.
- **Fragilidades, Redundâncias e Lacunas Verificadas:**
  1. **Inchaço severo que impede leitura em chamada única (`OC-18`):** com **84.079 bytes** (`453` linhas), o arquivo quase dobra o teto de `46.080` bytes de `read_file`. A primeira leitura trunca na linha `274` (meio do §4.8), deixando **§5 (Segurança/Usuários/Auditoria), §6 (Mapa de Permissões), §7, §8 e toda a §9 (Regras de Proteção)** fora da primeira janela! Há **12 linhas entre 973 e 2.318 caracteres** (`L14` 2.118, `L234` 1.046, `L241` 1.715, `L283` 2.098, `L307` 1.020, `L402` 1.811, `L434` 1.373, `L435` 2.318). Especificamente, `§8` itens `24` e `25` (`L396` e `L435`) duplicam IDs crus de runs do GitHub Actions (`#204`/`46254675522`, `#189`/`46254675479`, `#198`/`46254675518`, `#206`/`46323857197`, etc.) já registrados no `CHANGELOG.md` e em `docs/melhoria_API.md`.
  2. **Omissões pontuais pós-ADR-0047 e `e5c8bc6a` (`OC-20a`):**
     - `§9` L450 lista explicitamente rotas administrativas fora de `/api/admin/*` (`/api/products`, `/api/settings`, `/api/upload-image`, `/api/ip-diagnostico`), mas omite **`/api/cleanup-test-data`** (que no ADR-0047 recebeu bloqueio `404` em produção, exigência exclusiva de `req.user?.role === 'admin'`, rate limit `10 req/min` e auditoria `LIMPAR DADOS TESTE`, estando hoje citado só de passagem dentro do item 24 de §8).
     - `§4.1` (Visão Geral) e `§5.3` (Auditoria) não informam os contratos reais de suas APIs (`GET /api/admin/stats` com rate limit `30 req/min` e `7` queries consolidadas; `GET /api/admin/audit` com rate limit `30 req/min` e `50` itens/página), diferentemente de §4.2–§4.8 e §5.1–§5.2.
     - `§4.5` L240 e `§4.8` L284 ainda não explicitam no corpo funcional da aba que `Categoria` tem teto de `100` caracteres (`VARCHAR(100)`) e normalização compartilhada (`normalizeProductCategory()`), informação hoje isolada no item 25 de §8.

---

## 9. Diagnóstico da Arquitetura do Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md`)
- **Pontos Fortes (preservar):**
  - **Zero contradições diretas com o código-fonte:** todos os rate limits verificados (`settings` 600, `placeholder-image` 120, `posts` 300/100, `musicas` 60, `videos` 300, `products` 60, `dicas` 60, `checkout` 60/15, `customer/auth` 120/20/30, `customer/orders` 60, `webhooks/mercadopago` 120), os 8 status de pagamento, os 6 status de pedido, `customerRefreshToken` (ADR-0046), `MP_ENABLE_DEBIT_CARD` / `orders:expire` (ADR-0045), `ts ±900s` / `503` (ADR-0044), `realpath` + `CONTENT_TYPES` em `/api/uploads` (ADR-0047) e a correção de categorias (`e5c8bc6a`) conferem exatamente com o código-fonte.
  - Todas as correções do Ciclo 3 (`OP-07`) permanecem íntegras e não há links Markdown quebrados (`0` erros). *(Nota: a menção a `components/Features/Products/styles.js` aparece apenas em texto histórico de item resolvido em `§7` L231 explicando sua remoção.)*
- **Fragilidades, Redundâncias e Lacunas Verificadas:**
  1. **Reincidência de inchaço e truncamento crítico antes de §7 e §8 (`OC-18`):** após a compactação feita no Ciclo 3 (`OP-09`), o arquivo voltou a crescer para **61.574 bytes** (`253` linhas) — acima do limite de `46.080` bytes de leitura única. O truncamento corta na linha `222` (§7), escondendo os itens 11–28 e **toda a §8 (Regras de Proteção do Site Público)** da primeira leitura! O problema concentra-se em 2 bullets gigantes em corpo de texto e 4 células de §7:
     - `§3.5` L170 (passo 6 do checkout): **3.679 caracteres** em um único parágrafo denso (misturando fluxo UX do comprador, detalhes internos de webhook, API `/api/checkout`, HMAC, sandbox `ticket_url` e 6 ADRs).
     - `§5.1` L202 (isolamento e segurança de APIs de visitante): **2.482 caracteres** em um único bullet misturando contrato de sessão, rate limits, tratamento `429`/`5xx`, `ALLOW_GOOGLE_DEV_BYPASS` e concorrência `23505`.
     - `§7` itens `21` (`L233`, 1.327 chars), `25` (`L237`, **1.685 chars** — reincidindo sobre o corte `< 800` de `OP-09`), `27` (`L239`, 1.455 chars) e `28` (`L240`, 1.205 chars) carregam IDs crus de runs de CI (`46146061096`, `#204`/`46254675522`, `#206`/`46323857197`, etc.) já salvos em `CHANGELOG.md` e `docs/melhoria_*.md`.
  2. **Omissões pontuais pós-`548100db`/`775d925d`/`e5c8bc6a` (`OC-20b`):**
     - `§1` / `§5.1` não registra que rotas `noindex` (`/entrar`, `/minha-conta`, `/checkout`, `/checkout/*`, `/login`) são explicitamente excluídas em `next-sitemap.config.js` e `robots.txt` (`548100db`).
     - `§3.3` e `§3.4` ainda não registram a rolagem suave ao topo na troca explícita de página (uniformizada entre `ProductList`, `MusicGallery` e `VideoGallery` em `775d925d`), embora §1.1 cite o padrão visual compartilhado.
     - `§3.5` L157 não explicita que o filtro `Categoria:` realiza comparação e deduplicação *case-insensitive* com `trim` (`LOWER(BTRIM(category))` em `lib/domain/products.js`), dado presente hoje apenas no item 28 de §7.

---

## 10. Análise da Integração entre as Documentações
- **O que funciona bem e deve ser preservado:**
  - A divisão conceitual entre processo (`AGENTS.md`), área privada (`ARQUITETURA_SITE_PRIVADO.md`) e área pública (`ARQUITETURA_SITE_PUBLICO.md`) está madura e sem contradições de regras de negócio: `AGENTS.md` §0.1 aciona ambos corretamente em entregas cruzadas (`ed8de005`, `4751bd49`, `077d71d7`, `397b298c`).
  - Os anexos do OpenCode (`.opencode/oh-my-opencode-slim/*_append.md`) e `docs/AGENTS_OPERACAO.md` permaneceram alinhados a `AGENTS.md` durante toda a semana (nenhuma regressão pós-Ciclo 3).
  - Decisões técnicas relevantes seguiram o fluxo oficial `docs/adr/` (`0044`–`0047`) + `CHANGELOG.md`.
- **Desalinhamentos e gargalos de integração identificados:**
  1. **Sobreposição de papel entre `ARQUITETURA_*.md` e `CHANGELOG.md` / `docs/melhoria_*.md` (`OC-18`):** os documentos de arquitetura vêm recebendo cópia integral dos resumos de commits e números de runs do GitHub Actions em tabelas históricas (`§7` Público / `§8` Privado) e em bullets longos (`L170`, `L202`, `L14`, `L283`). Isso triplica o registro (mesmo fato em `CHANGELOG.md`, `melhoria_*.md` e `ARQUITETURA_*.md`) e empurra os dois guias para além do limite de leitura de 46 KB, degradando justamente o consumo obrigatório previsto em `AGENTS.md` §0.1.
  2. **Proliferação de commits de sincronização posterior (`fd97b388`, `f2cbc279`, `397b298c`, `6992fb0f`):** parte da documentação secundária (`PROJECT_*.md`, mapas `estrutura*`, validação pós-CI) é atualizada em rodadas posteriores separadas, criando micro-janelas em que o commit de código ainda não espelha os resultados finais do CI ou inventários — aceitável nos inventários automáticos (`estrutura*`), mas problemático quando envolve injeção de IDs de CI dentro das arquiteturas.
  3. **Assimetria de cobertura entre `AGENTS.md` e os workflows/guardas reais (`OC-11`, `OC-13`, `OC-17`):** o código e o CI evoluíram mais rápido que a lista de verificações em `AGENTS.md` §7.1/§7.8 (`lint:chars`, `test:ci`, `api-handler-return.test.js` e SQL fora de `lib/domain/`).

---

## 11. Diagnóstico do Fluxo Operacional do OpenCode
> *Nota de transparência:* como todos os 18 commits possuem autor único (`caminhar`) e o histórico local do host (`opencode.db`) não é acessível pelo sandbox, a atribuição individual por commit é `NÃO DETERMINADO`; a análise abaixo baseia-se nas configurações versionadas, em `ADR-0008` (§30/11) e nos scripts/testes em `scripts/bench/`.

- **Pontos Fortes Verificados:**
  - **Configuração íntegra e aderente (`opencode.jsonc`, `.opencode/oh-my-opencode-slim.json` e `*_append.md`):** nenhuma deriva nas permissões (`edit`/`ast_grep_replace` em `deny` para `explorer` e `oracle`, bloqueio de leitura de `.env*`/`*.pem`/`*.key`, precedência clara em `AGENTS.md` §2).
  - **Rigor metodológico na revisão de catálogo de `30/11` (`ADR-0008`):** nenhum modelo foi promovido sem medição no papel e sem conferência de privacidade na fonte (`opencode.ai/docs/console/models/#privacy`), vetando `seaglass-alpha-free` da reserva do `orchestrator` após confirmar retenção/treino durante o período grátis.
  - **Resolução estrutural do vazamento no bench (`0d7b8385`):** substituição do `cp -a` por `scripts/bench/preparar-copia.js` + `copia.js` (removendo resposta, `.git`, `docs/PROJECT_*` e `docs/UPGRADE_*` nos papéis de código), isolamento da memória (`default/bench`), certificado amarrado ao baseline e criação do detector de saída `scripts/bench/papeis/contaminacao.js`.
- **Dificuldades e Fragilidades Observadas na Janela:**
  1. **Falha no CI `Lint & Test Coverage Gate #208` após `0d7b8385` (`OC-11`):** erros de ESLint (`no-control-regex` em `bench-ignore.test.js` e `no-regex-spaces` em `bench-ground-truth.test.js`) só foram detectados no GitHub Actions e corrigidos em `254069fc` (`15` minutos depois), motivando a inclusão de `npm run lint` em `AGENTS.md` §7.8.
  2. **Quatro incidentes combinados na bateria de `30/11` (`OC-16`):** (a) cópia inicial em `/tmp/opencode/bench-2026-11-30` foi apagada pelo ambiente no meio da execução, exigindo reconstrução via `opencode.db` e reforço da regra de usar sempre `/var/tmp`; (b) 7 de 20 sessões de papel sofreram contaminação por saída de `grep` antes de o detector passar a inspecionar outputs; (c) bug de detecção byte-a-byte em `verificarRegressao` e drift de citação do canário `fixer`; (d) `tidepool-alpha-free` apareceu em `opencode models`, mas retornou `Model is unavailable` em ~1 s nas 5 sessões.
  3. **Limitação recorrente de delegação nos candidatos do `orchestrator`:** nenhum dos 5 modelos testados no turno 1 em `30/11` delegou aos especialistas (mantendo o incumbent `deepseek-v4.1-flash-free` insubstituível no papel).

---

## 12. Diagnóstico do Fluxo Operacional do Antigravity
- **Pontos Fortes Confirmados:**
  - **Confronto sistemático contra o estado real antes de agir:** em todas as grandes entregas da janela (`melhoria_mercadopago.md` §12, `melhoria_google.md` Ciclos 4–6, `melhoria_API.md` §7.1), os planos anteriores foram confrontados contra commits intermediários e código vivo, descartando itens já concluídos e evitando duplicações.
  - **Conversão disciplinada de falhas em guardas automatizados:** criação e expansão de `tests/unit/tests-hygiene/css-tokens.test.js` (`7 → 11` invariantes), `tests/unit/tests-hygiene/api-handler-return.test.js`, `cypress/e2e/design_responsive_a11y.cy.js`, `load-tests/security/mercadopago-security-test.js`, `tests/unit/components/Features/Products/ProductList.category.test.js` (testando o seam real sem mockar `useApiFetch`), `partitionFailedRuns` em `diag:actions`, e `tests/unit/proxy.test.js` (`100%` de cobertura em `proxy.js`).
  - **Respeito rigoroso a `NÃO IMPLEMENTAR` e degradação honesta:** nesta auditoria e nas auditorias temáticas da semana, manteve leitura integral das referências, diferenciou fatos observados no código/logs de limitações externas e acatou a negativa do MCP `ai-memory` sem tentar contorno.
- **Dificuldades Operacionais Observadas na Janela:**
  1. **Oscilação de disponibilidade/permissão do MCP `ai-memory` (`OC-19`):** funcionou ao vivo em `28/11` durante o fechamento de `PR-07`, mas voltou a ser negado por permissão nesta execução de `01/12`, além do registro de uma sessão anterior (`192dc899`, `01/12 17:45 BRT`) interrompida logo após o prompt inicial.
  2. **Fator de atrito por inchaço das arquiteturas (`OC-18`):** `ARQUITETURA_SITE_PRIVADO.md` (84 KB) e `ARQUITETURA_SITE_PUBLICO.md` (61,6 KB) exigiram duas chamadas de leitura por arquivo para atingir §8 e §9 — aumentando consumo de contexto e o risco de leituras incompletas em sessões com janela menor.
  3. **Efeito colateral no frontend após mudança de API (`OC-12`) e revisão visual em duas passadas (`OC-15`):** o endurecimento inicial de `GET /api/customer/auth` (`e975f207`) exigiu correção subsequente em `minha-conta.js`/`checkout/[id].js` (`548100db`), e o saneamento de design exigiu segunda rodada (`775d925d` → `67a13f4d`) até zerar todos os `13` `style={{` estáticos e `13` `--color-text-tertiary` remanescentes.

---

## 13. Erros e Ocorrências Identificados (Últimos 7 Dias)

| ID | Tipo | Data / Commits | Ocorrência | Origem / Causa Raiz | Status em 01/12 |
|---|---|---|---|---|---|
| **OC-11** | Recorrência | 30/11 (`0d7b8385` → `254069fc`, CI `#208`) | Workflow `Lint & Test Coverage Gate` falhou em `Run ESLint` (`no-control-regex` e `no-regex-spaces`); `AGENTS.md` §7.8 foi atualizado para incluir `npm run lint`, mas ainda omite `npm run lint:chars` e trata scanners rodados em todo push como condicionais. | Gate local do `AGENTS.md` §7.8 listava só `knip` e `lint:workflows` (e `security:*` condicionais), desatualizado frente a `.github/workflows/test-coverage.yml:106-125`. | **Resolvida no código; prevenção parcial** (`OP-14`) |
| **OC-12** | Nova | 28/11 (`e975f207` → `548100db`) | Após rate limit em `GET /api/customer/auth`, `minha-conta.js` e `checkout/[id].js` redirecionavam falsamente o visitante para `/entrar` sob `429`/`5xx`; `/api/checkout` omitia `Cache-Control: no-store, private`; e `next-sitemap.config.js` ainda indexava rotas `noindex`. | Endurecimento da API em `e975f207` não verificou o tratamento de status não-`ok` nos consumidores de UI nem a coerência com `next-sitemap.config.js` (`AGENTS.md` §0.3.5 cobria apenas rotas irmãs). | **Resolvida** (`OP-17` previne classe) |
| **OC-13** | Nova | 29/11 (`077d71d7`, `PA-01`–`PA-03`) | `return res.status(...).end(...)` em `pages/api/placeholder-image.js` disparava `"API handler should not return a value, received object."` em `npm run dev`. | `ServerResponse.prototype.end()` retorna `this` no runtime real do Next.js (`api-resolver.js`), enquanto `node-mocks-http` retornava `undefined`; faltava guarda estática e menção no `AGENTS.md`. | **Resolvida no código**; guarda fora de `AGENTS.md` (`OP-15`) |
| **OC-14** | Nova | 29/11 (`e5c8bc6a`) | Filtro de Categoria em Produtos Religiosos falhava de forma intermitente e paginação ficava travada em troca rápida (`< 5s` em `ProductList`, `< 60s` em `Testimonials`); além disso, `category = null` no banco quebrava edição Zod no admin. | `hooks/useApiFetch.js` controlava `staleTime` apenas pelo tempo desde o último fetch sem chavear `${url}::${options}`; `ProductList` aplicava `useDebounce` em `<select>` e trocava categoria sem acoplar página à `filterKey`; faltava teste no seam real e `normalizeProductCategory()`. | **Resolvida** (`OP-17` cobre seams) |
| **OC-15** | Recorrência | 28/11 (`775d925d` → `67a13f4d`) | Mesmo após fechar `DS-04`–`DS-07` (`775d925d`), restavam `13` `style={{` estáticos em 7 componentes e `13` usos indevidos de `--color-text-tertiary` em 9 CSS Modules. | O guard `css-tokens.test.js` (`10` invariantes até `775d925d`) ainda não bloqueava `--color-text-tertiary` globalmente nem todos os `style={{` estáticos fora do recorte inicial. | **Resolvida** (11º invariante + `design_responsive_a11y.cy.js`) |
| **OC-16** | Recorrência | 30/11 (`0d7b8385`, ADR-0008 §30/11) | Quatro incidentes na bateria do OpenCode: (a) `/tmp/opencode/bench-2026-11-30` apagado durante o teste; (b) 7/20 sessões contaminadas na saída de `grep` + vazamento em prosa em `docs/PROJECT_*`; (c) `verificarRegressao` byte-a-byte e drift no canário do `fixer`; (d) `tidepool-alpha-free` no catálogo retornou `Model is unavailable` em ~1 s. | Uso de `/tmp` em vez de `/var/tmp`, cópia por `cp -a`, detector olhando apenas input e instabilidade upstream no Zen (`tidepool`). | **Resolvida no bench**; instabilidade upstream e ressalva em `AGENTS.md` (`OP-20`) |
| **OC-17** | Nova | 29/11 (`077d71d7`, ADR-0047) | Consultas SQL alteradas em `lib/auth/auth.js` (`refresh_tokens`) e `pages/api/admin/stats.js` (`COUNT(*) FILTER`) ficaram fora do alcance de `AGENTS.md` §7.1, `schema-sources.test.js` e `*.db.test.js`. | `AGENTS.md` §7.1 e `schema-sources.test.js` restringem a regra ADR-0039 a `lib/domain/` e `migrations/`, ignorando os `18` arquivos que chamam `query(` fora de `lib/domain/` (`5` em `lib/`, `13` em `pages/api/`). | **Ativa** (`OP-15` + §24 item 1) |
| **OC-18** | Recorrência | 26–29/11 (`ed8de005`..`397b298c`) | `ARQUITETURA_SITE_PRIVADO.md` atingiu `84.079` bytes (corte na L274, antes de §5–§9) e `ARQUITETURA_SITE_PUBLICO.md` voltou a `61.574` bytes (corte na L222, antes de §8); bullets até `3.679` chars e repetição de IDs crus de CI (`46...`) em `§7` Público / `§8` Privado. | Ausência de limite/política anti-inchaço em `AGENTS.md` §0.2 regra 5 levou os agentes a replicarem changelogs e run IDs do GitHub Actions dentro das arquiteturas obrigatórias. | **Ativa** (`OP-16`) |
| **OC-19** | Recorrência | 28/11–01/12 (sessão atual e `192dc899`) | MCP `ai-memory` negado novamente por permissão em `01/12` (embora tenha funcionado em `28/11` no fechamento de `PR-07`) e sessão anterior `antigravity-cli` (`192dc899`, `01/12 17:45 BRT`) interrompida com handoff de prompt único. | Oscilação de permissão do host/MCP fora do controle do repositório; protocolo de degradação honesta de `AGENTS.md` §3 mitigou o impacto nesta sessão. | **Ativa (operacional no host)** (§24 item 2) |
| **OC-20** | Nova | 28/11–01/12 (`548100db`, `775d925d`, `077d71d7`, `e5c8bc6a`) | Lacunas menores de sincronização pós-entregas: `/api/cleanup-test-data` ausente em `ARQUITETURA_SITE_PRIVADO.md` §9 L450, `stats`/`audit` sem contrato em §4.1/§5.3, `max(100)`/`normalizeProductCategory()` fora de §4.5/§4.8; `next-sitemap` `noindex` e scroll das 3 galerias ausentes no Site Público; `logs/github-actions-snapshot.json` ausente de referência rápida no `AGENTS.md`. | Atualizações finais concentraram o detalhe nos itens de histórico (`§7`/`§8`) e no `CHANGELOG.md`, sem repassar as seções operacionais específicas. | **Ativa** (`OP-18`, `OP-19`, `OP-21`) |

---

## 14. Rotinas e Procedimentos que Estão Funcionando Corretamente
1. **Excelência e estabilidade da suíte de testes:** evoluiu de `241` suítes / `2.090` testes (`23/11`) para **`256 passed, 12 skipped (268 total)`** e **`2.360 passed, 111 skipped (2.471 total)`** em `01/12/2026`, com cobertura global de **`96,44% Stmts | 88,01% Branch | 96,37% Funcs | 96,44% Lines`** (`proxy.js` elevado de `0%` para `100%` em `a737937b`).
2. **Taxa de sucesso de 98,2% no GitHub Actions na janela:** **`56/57` runs concluídos com `success`** no snapshot capturado até `01/12 08:53 BRT`, sendo **`17/17` em `Test Coverage Gate (banco real)`** (`12/12` suítes `*.db.test.js` em PostgreSQL real), **`17/17` em `E2E Isolated (Cypress)`** (incluindo `design_responsive_a11y.cy.js` nos 4 viewports), **`6/6` em `Load Tests (k6)`** (`31` scripts incluindo `mercadopago-security-test.js`) e `0` falhas ativas.
3. **Gates estáticos 100% verdes ao vivo em `01/12`:** `npm run lint`, `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run lint:chars` (`822` arquivos), `npm run security:check-sql` (`272` arquivos), `npm run security:check-credentials` (`110` arquivos) e `6/6` suítes canário/higiene (`75/75` testes).
4. **Governança de ADRs e `CHANGELOG.md`:** ADRs `0044`, `0045`, `0046` e `0047` seguiram rigorosamente `docs/adr/template.md` com atualização simultânea de `docs/adr/README.md`, e o `CHANGELOG.md` (`OP-13`) registrou todas as entregas relevantes da janela.
5. **Confronto prévio de premissas antes de executar alterações:** aplicado com consistência antes de implementar melhorias em `melhoria_mercadopago.md` §12, `melhoria_google.md` Ciclos 4–6 e `melhoria_API.md` §7.1, eliminando retrabalho sobre itens já corrigidos.
6. **Paridade 1:1 de regras de negócio entre código e arquiteturas:** zero contradições diretas encontradas em `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md` (superando o cenário do Ciclo 3) e zero links Markdown quebrados.
7. **Isolamento de benchmarks no OpenCode (`0d7b8385`):** `preparar-copia.js` + `copia.js` garantem cópias sem resposta nem histórico Git, com memória isolada (`default/bench`) e conferência externa no repositório real.

---

## 15. Mecanismos de Prevenção e Correção Existentes
- **Mecanismos ativos e comprovadamente eficazes na janela:**
  - **Camada centralizada de APIs e segurança:** `createAdminHandler`, `checkRolePermission` fail-closed, `getClientIP(req)` com `TRUST_PROXY`, `parseCookie` resiliente a `URIError`, `HS256` explícito, consumo atômico em `refresh_tokens`/`customer_refresh_tokens`, anti-SSRF manual com limite `2 MB` em `fetch-ml`, header `Allow` em `405` e `Cache-Control: no-store, private` em auth/checkout/settings.
  - **Guardas estáticos automatizados no Jest:** `tests/unit/tests-hygiene/css-tokens.test.js` (`11` invariantes globais), `tests/unit/tests-hygiene/api-handler-return.test.js` (`return res.end/write/redirect`), `tests/unit/scripts/schema-sources.test.js` (`lib/domain/*.js`), `tests/unit/scripts/bench-ground-truth.test.js` (`16` testes) e `tests/unit/scripts/check-model-catalog.test.js` (`22` testes).
  - **Blindagem comercial e go-live Mercado Pago:** `X-Idempotency-Key` com `getOrSetCache`, janela anti-replay `±900s`, resposta `HTTP 503` em corrida `!current` do webhook, trava `ORDER_CANCELLED_CANNOT_REOPEN`, `expireAbandonedOrders` com reconciliação prévia anti-falso-cancelamento, `npm run orders:expire` e `npm run mp:preflight`.
  - **Diagnóstico e prevenção no pipeline:** `npm run diag:actions` com `partitionFailedRuns` (filtrando apenas falhas ativas), `validateGoogleEnv`/`validateMercadoPagoEnv` em `scripts/check-env.js`, e `scripts/bench/copia.js` + `preparar-copia.js` + `contaminacao.js`.
- **Lacunas preventivas identificadas (o que ainda escapou):**
  1. Falta de citação de `npm run lint:chars` e distinção `npm test` vs `npm run test:ci` em `AGENTS.md` §7.1/§7.8 (`OC-11`).
  2. Cobertura da regra SQL (ADR-0039) e de `schema-sources.test.js` limitada a `lib/domain/`, deixando `18` arquivos com `query(` direta sem verificação equivalente (`OC-17`).
  3. Ausência da guarda `api-handler-return.test.js` e de verificação de efeitos colaterais no frontend / seams reais de hooks em `AGENTS.md` (`OC-12`, `OC-13`, `OC-14`).
  4. Ausência de política de concisão/anti-duplicação para os documentos de arquitetura (`OC-18`).

---

## 16. Oportunidades de Melhoria Identificadas

| ID | Categoria | Descrição Resumida | Arquivo(s) Envolvido(s) | Prioridade |
|---|---|---|---|---|
| **OP-14** | Prevenção de erros | Alinhar `AGENTS.md` §7.1 e §7.8 aos gates reais bloqueantes do CI (`lint:chars`, `test:ci`/cobertura e scanners em todo push) | `AGENTS.md` (§7 itens 1 e 8) | **Alta** |
| **OP-15** | Prevenção de erros | Estender regra SQL (ADR-0039) em §7.1 para consultas fora de `lib/domain/` e citar guarda `api-handler-return.test.js` em §6/§7.1 | `AGENTS.md` (§6 e §7 item 1) | **Alta** |
| **OP-16** | Eficiência e organização | Instituir regra anti-inchaço em `AGENTS.md` §0.2 regra 5 e compactar blocos longos / IDs de CI duplicados em `ARQUITETURA_SITE_PUBLICO.md` e `ARQUITETURA_SITE_PRIVADO.md` | `AGENTS.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` | **Alta** |
| **OP-17** | Rotinas e processos | Estender varredura horizontal (§0.3 passo 5) para consumidores de UI (`401`/`429`/`5xx`, `Cache-Control`) e testes no seam real de hooks compartilhados | `AGENTS.md` (§0.3 passo 5) | **Média** |
| **OP-18** | Documentação | Fechar omissões pós-ADR-0047/e5c8bc6a em `ARQUITETURA_SITE_PRIVADO.md` (`/api/cleanup-test-data` em §9 L450, contratos em §4.1/§5.3, `max(100)` + `normalizeProductCategory()` em §4.5/§4.8) | `docs/ARQUITETURA_SITE_PRIVADO.md` | **Média** |
| **OP-19** | Documentação | Registrar exclusão SEO `noindex` em `next-sitemap.config.js`, rolagem suave nas 3 galerias e deduplicação case-insensitive de categorias no Site Público | `docs/ARQUITETURA_SITE_PUBLICO.md` | **Baixa** |
| **OP-20** | Integração entre agentes | Registrar em `AGENTS.md` §0.3 passo 6 a distinção `id no catálogo ≠ modelo servido` (`tidepool`) e o caminho de bench `/var/tmp` via `preparar-copia.js` | `AGENTS.md` (§0.3 passo 6) | **Média** |
| **OP-21** | Identificação e investigação | Avaliar menção curta/opcional a `logs/github-actions-snapshot.json` / `npm run diag:actions` como referência de evidência de CI em `AGENTS.md` §7.6 | `AGENTS.md` (§7 item 6 — opcional) | **Baixa** |

### Detalhamento Completo das Oportunidades

#### OP-14 — Alinhar 100% dos gates bloqueantes de CI em `AGENTS.md` §7.1 e §7.8
- **Identificação única:** `OP-14`
- **Categoria:** Prevenção de erros
- **Descrição do problema ou oportunidade:** Em `AGENTS.md` §7 item 8, o commit `254069fc` adicionou `npm run lint` após a falha do CI Run `#208`, porém o workflow `.github/workflows/test-coverage.yml` (job `lint`, L106–125) executa e reprova em **cinco** passos em todo push: `npm run lint`, `npm run lint:chars`, `npm run security:check-sql`, `npm run security:check-credentials` (além de `npm run lint:workflows` e `npm run knip` no job `coverage-report`, e `npm run build` + `npx jest --ci --coverage` no job `coverage`). Hoje §7.8 omite completamente `npm run lint:chars` e apresenta `security:check-sql`/`security:check-credentials` como se rodassem apenas ao alterar APIs/SQL/auth; ademais, §7.1 manda rodar `npm test` sem diferenciar que apenas `npm run test:ci` / `npm run test:coverage` acionam os `coverageThreshold`.
- **Evidências encontradas:** `.github/workflows/test-coverage.yml:106-196`, `AGENTS.md:93,100`, commit `0d7b8385` → CI Run `#208` (`46552017818`, `failure`) → `254069fc` (`ATT - Fix bench lint errors`).
- **Origem ou causa identificada:** `AGENTS.md` §7.8 foi atualizado reativamente ao erro específico de ESLint em `254069fc` sem comparar item a item todos os steps do `.github/workflows/test-coverage.yml`.
- **Consequências atuais ou potenciais:** Quebras evitáveis no CI por caractere não-latino (`lint:chars`), scanner estático ou regressão de `coverageThreshold` descobertas somente após o `git push`.
- **Melhoria recomendada:** Em `AGENTS.md` §7.8, incluir `npm run lint:chars` junto a `lint`, `knip` e `lint:workflows` como gate contínuo de CI (e esclarecer que `security:check-sql` e `security:check-credentials` também rodam no job `lint` de todo push); em §7.1, registrar `npm run test:ci` (ou `npm run test:coverage`) para validar thresholds quando aplicável.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§7 itens 1 e 8).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Evita falhas recorrentes pós-push no gate obrigatório do GitHub Actions (`OC-11`).

#### OP-15 — Ampliar regra SQL (ADR-0039) fora de `lib/domain/` e citar guarda `api-handler-return.test.js`
- **Identificação única:** `OP-15`
- **Categoria:** Prevenção de erros
- **Descrição do problema ou oportunidade:** `AGENTS.md` §7 item 1 limita o alerta do ADR-0039 a `"SQL novo ou alterado em lib/domain/ ou em migration"`, enquanto uma varredura no código revela **18 arquivos executando `query(` diretamente fora de `lib/domain/`** (`5` em `lib/`, `13` em `pages/api/`), inclusive `lib/auth/auth.js` e `pages/api/admin/stats.js` alterados no ADR-0047 (`077d71d7`), que ficam descobertos de `schema-sources.test.js` e de testes `*.db.test.js`. Paralelamente, `077d71d7` revelou que `return res.end(...)` passa em mocks mas quebra `next dev` (`PA-01`–`PA-03`), motivando a nova guarda `tests/unit/tests-hygiene/api-handler-return.test.js`, ainda ausente de `AGENTS.md` §6/§7.1.
- **Evidências encontradas:** `grep` em `lib/` e `pages/api/` (`18` arquivos fora de `lib/domain/`), `docs/adr/0047-*.md:43`, `docs/melhoria_API.md:629-631,645`, `tests/unit/scripts/schema-sources.test.js:149-155`, `tests/unit/tests-hygiene/api-handler-return.test.js:1-66`.
- **Origem ou causa identificada:** O texto do Ciclo 2 em `AGENTS.md` §7.1 assumiu que toda consulta SQL de produção residia em `lib/domain/`; a guarda de retorno `void` de handlers foi criada só no fim da semana (`29/11`).
- **Consequências atuais ou potenciais:** Schema drift silencioso em queries de auth/stats/rotas diretas e regressão de `return res.end/write/redirect` mascarada por `node-mocks-http`.
- **Melhoria recomendada:** Em `AGENTS.md` §7.1, ampliar `"SQL novo ou alterado em lib/domain/ ou em migration"` para `"SQL novo ou alterado (em lib/domain/, lib/auth/, lib/api/, pages/api/ ou migration)"`; em §6 ou §7.1, citar em 1 trecho curto que handlers de API não devem retornar objeto `res` (`res.end/write/redirect`, guardado por `api-handler-return.test.js`).
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§6 e §7 item 1).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Fecha ponto cego real de integridade de banco em runtime (auth e stats) e previne quebra silenciosa do servidor Next.js em produção/dev (`OC-13`, `OC-17`).

#### OP-16 — Instituir regra anti-inchaço documental e compactar `ARQUITETURA_SITE_PUBLICO.md` e `ARQUITETURA_SITE_PRIVADO.md`
- **Identificação única:** `OP-16`
- **Categoria:** Eficiência e organização
- **Descrição do problema ou oportunidade:** Apesar da compactação feita no Ciclo 3 (`OP-09`), `ARQUITETURA_SITE_PUBLICO.md` cresceu para **61.574 bytes** e `ARQUITETURA_SITE_PRIVADO.md` atingiu **84.079 bytes**. Como `read_file` trunca em `46.080` bytes e `AGENTS.md` §0.1 exige leitura integral desses documentos, qualquer primeira leitura corta antes de §8 (Site Público) e §5–§9 (Site Privado) — escondendo justamente as **Regras de Proteção** se o agente não ler em múltiplas chamadas. Há bullets/células de `1.685` a `3.679` caracteres repetindo IDs crus de runs de CI (`#204`/`46254675522`, `#206`/`46323857197`, etc.) já salvos no `CHANGELOG.md` e em `docs/melhoria_*.md`.
- **Evidências encontradas:** Leitura real de `ARQUITETURA_SITE_PRIVADO.md` (truncada em `L274`, `12` linhas > 900 chars até `2.318` chars) e `ARQUITETURA_SITE_PUBLICO.md` (truncada em `L222`, `8` linhas > 900 chars, destacando `L170` com `3.679` chars, `L202` com `2.482` chars e `L237` com `1.685` chars); comparação com `CHANGELOG.md` e `docs/melhoria_*.md`.
- **Origem ou causa identificada:** Ausência de regra em `AGENTS.md` §0.2 delimitando o que vai para `ARQUITETURA_*.md` (contrato vigente e resumo objetivo) versus o que fica em `CHANGELOG.md` / `docs/melhoria_*.md` / `docs/adr/` (evidências de execução, números de runs de CI e histórico detalhado).
- **Consequências atuais ou potenciais:** Alto consumo de tokens em toda tarefa, truncamento automático ocultando regras de proteção na primeira leitura e manutenção onerosa com tripla duplicação.
- **Melhoria recomendada:** (a) Adicionar 1 frase em `AGENTS.md` §0.2 regra 5 definindo que documentos de arquitetura guardam o contrato atual e decisões concisas (remetendo IDs de CI, métricas de cobertura e evidências granulares para `CHANGELOG.md`, `docs/adr/` e `docs/melhoria_*.md`); (b) em `ARQUITETURA_SITE_PUBLICO.md` (`L170`, `L202`, `L233`, `L237`, `L239`, `L240`) e `ARQUITETURA_SITE_PRIVADO.md` (`L14`, `L283`, `L396`, `L435`), desmembrar bullets densos em subitens concisos e remover IDs crus de CI duplicados substituindo-os por ponteiros aos ADRs/`CHANGELOG.md`/`melhoria_*.md`, mantendo 100% dos fatos técnicos, rate limits e regras de proteção.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§0.2 regra 5), `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`, `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`.
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Impede truncamento silencioso das Regras de Proteção (`§8` Público e `§9` Privado) na leitura padrão e resolve a reincidência direta de `OC-18`.

#### OP-17 — Estender a varredura horizontal de `AGENTS.md` §0.3 passo 5 aos consumidores de UI e seams reais
- **Identificação única:** `OP-17`
- **Categoria:** Rotinas e processos
- **Descrição do problema ou oportunidade:** A melhoria de `ed8de005` em `AGENTS.md` §0.3 passo 5 instruiu varredura horizontal em rotas irmãs e verbos CRUD no backend. Contudo, os incidentes `OC-12` (`548100db` — falso redirecionamento em `minha-conta.js` e `checkout/[id].js` após `429` em `GET /api/customer/auth`) e `OC-14` (`e5c8bc6a` — `staleTime` de `useApiFetch` invisível quando testes do componente mockam o hook) mostraram lacuna na varredura horizontal entre API/hook e componentes consumidores.
- **Evidências encontradas:** Commits `e975f207` → `548100db` (`docs/melhoria_google.md` Ciclo 5 §1) e `e5c8bc6a` (`ProductList.category.test.js` + `CHANGELOG.md:44-48`).
- **Origem ou causa identificada:** Rotina de varredura focada exclusivamente na camada de rotas (`pages/api/`) e telas CRUD do `/admin`, sem mencionar os consumidores de página/hook no cliente nem testes integrados no seam real.
- **Consequências atuais ou potenciais:** Ajustes em rate limit, status HTTP (`401`/`429`/`5xx`) ou cache de hooks quebram fluxos de UI apenas descobertos depois por usuário ou auditoria subsequente.
- **Melhoria recomendada:** Refinar 1 frase de `AGENTS.md` §0.3 passo 5 lembrando de conferir consumidores de UI (`401`/`429`/`5xx`, `Cache-Control`) ao endurecer APIs de sessão/checkout e de incluir teste no seam real (hook + componente sem mockar o hook investigado) ao corrigir hooks compartilhados.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§0.3 passo 5).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Elimina duas classes concretas de retrabalho ocorridas na janela (`OC-12`, `OC-14`) com ajuste mínimo de texto.

#### OP-18 — Fechar lacunas residuais pós-ADR-0047 e `e5c8bc6a` em `ARQUITETURA_SITE_PRIVADO.md`
- **Identificação única:** `OP-18`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** Embora sem contradições diretas, `ARQUITETURA_SITE_PRIVADO.md` omitiu nas seções operacionais quatro detalhes implementados e validados na janela: (1) `/api/cleanup-test-data` fora da lista de rotas protegidas em §9 L450 (apesar de endurecido no ADR-0047 com `404` em produção, `admin`-only, `10 req/min` e auditoria); (2) contrato de `GET /api/admin/stats` (`30 req/min`, `7` queries consolidadas) em §4.1; (3) contrato de `GET /api/admin/audit` (`30 req/min`, `50` itens/página) em §5.3; e (4) teto `max(100)` (`VARCHAR(100)`) e normalização compartilhada (`normalizeProductCategory()`) de `Categoria` diretamente em §4.5 L240 e §4.8 L284.
- **Evidências encontradas:** Leitura de `ARQUITETURA_SITE_PRIVADO.md` L156–170, L240, L284, L333–343, L450 confrontada com `pages/api/cleanup-test-data.js`, `pages/api/admin/stats.js`, `pages/api/admin/audit.js` e `components/Admin/{AdminProducts,AdminSales}.js`.
- **Origem ou causa identificada:** Atualizações de `077d71d7` e `e5c8bc6a` concentraram os registros no item de histórico `§8` (`L396` e `L435`) em vez de completar as seções específicas correspondentes.
- **Consequências atuais ou potenciais:** Agente que consulta §9 ou §4.1/§4.5/§4.8/§5.3 antes de ajustar rotas ou formulários pode não enxergar de imediato `/api/cleanup-test-data` ou as restrições de `stats`/`audit`/`Categoria`.
- **Melhoria recomendada:** Incluir `/api/cleanup-test-data` na enumeração de §9 L450 e acrescentar 1 frase objetiva em §4.1 (`GET /api/admin/stats`, `30 req/min`), §5.3 (`GET /api/admin/audit`, `30 req/min`) e §4.5/§4.8 (`Categoria` até `100` chars via `normalizeProductCategory()`).
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (§4.1, §4.5, §4.8, §5.3 e §9).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Fecha paridade 100% nas seções operacionais e de proteção do painel administrativo sem exigir alteração de código.

#### OP-19 — Registrar alinhamentos de SEO (`next-sitemap`), rolagem das galerias e categoria no Site Público
- **Identificação única:** `OP-19`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** `ARQUITETURA_SITE_PUBLICO.md` não registra explicitamente três melhorias consolidadas na janela: (1) exclusão das rotas `noindex` (`/entrar`, `/minha-conta`, `/checkout`, `/checkout/*`, `/login`) em `next-sitemap.config.js` e `robots.txt` (`548100db`); (2) rolagem suave uniforme ao topo apenas na troca explícita de página em Músicas, Vídeos e Produtos (`775d925d`); e (3) deduplicação e filtragem *case-insensitive*/trim de categorias (`LOWER(BTRIM(category))`) diretamente em §3.5 L157 (`e5c8bc6a`).
- **Evidências encontradas:** `next-sitemap.config.js:26-76`, `MusicGallery.js:24,75-103`, `VideoGallery.js:24,45-73`, `ProductList.js:27,133-157`, `lib/domain/products.js:69,118-121` vs `ARQUITETURA_SITE_PUBLICO.md` L19, L127–142, L157, L192–202.
- **Origem ou causa identificada:** Entregas registradas no `CHANGELOG.md` e em §7 item 28 sem breve anotação nas seções §1/§3.
- **Consequências atuais ou potenciais:** Agente que altera galerias ou rotas autenticadas pode esquecer de preservar a política `noindex` no sitemap ou a assimetria corrigida de scroll entre galerias.
- **Melhoria recomendada:** Acrescentar notas de 1 linha em §1 L19 / §5.1 (exclusão em `next-sitemap.config.js`), §3.3–§3.5 (scroll ao topo apenas em troca de página) e §3.5 L157 (`LOWER(BTRIM(category))` no facet e filtro) dentro da própria rodada de compactação (`OP-16`).
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (§1, §3.3, §3.4, §3.5).
- **Prioridade sugerida:** **Baixa**
- **Justificativa da prioridade:** Aperfeiçoamento documental de precisão sem risco operacional imediato, ideal para ser aplicado em conjunto com `OP-16`.

#### OP-20 — Esclarecer em `AGENTS.md` §0.3 passo 6 a falha upstream de catálogo e o isolamento de bench em `/var/tmp`
- **Identificação única:** `OP-20`
- **Categoria:** Integração entre agentes
- **Descrição do problema ou oportunidade:** A bateria do OpenCode de `30/11/2026` (`ADR-0008`) revelou na prática que (1) um ID presente em `opencode models` (`tidepool-alpha-free`) pode estar indisponível no upstream (`"Model is unavailable"`), logo `models:check` verde prova presença no catálogo e não saúde runtime; e (2) benches devem rodar exclusivamente em cópia isolada em `/var/tmp` via `scripts/bench/preparar-copia.js`, nunca em `/tmp` (que foi apagado no meio da execução).
- **Evidências encontradas:** `docs/adr/0008-modelos-free-por-agente-sem-repeticao.md` §30/11/2026 (`"Incidente de infraestrutura"` e `tidepool-alpha-free`), commit `0d7b8385`.
- **Origem ou causa identificada:** Lições operacionais registradas somente no ADR-0008 e no `LEIA-ME.md` do bench, ainda sem ponte curta no passo 6 de `AGENTS.md` §0.3.
- **Consequências atuais ou potenciais:** Nova execução de bench em `/tmp` perder artefatos no meio da bateria, ou operador presumir que `models:check` com saída `0` garante resposta do modelo no servidor remoto.
- **Melhoria recomendada:** Acrescentar 1 frase concisa ao final de `AGENTS.md` §0.3 passo 6 registrando que catálogo (`opencode models`) não garante disponibilidade upstream e que medições de bench rodam apenas em cópia preparada em `/var/tmp` via `scripts/bench/preparar-copia.js`.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§0.3 passo 6).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Protege a integridade das medições de modelos do OpenCode e evita interpretações falsas de `models:check`.

#### OP-21 — Avaliar menção curta/opcional a `diag:actions` e `logs/github-actions-snapshot.json` em `AGENTS.md` §7.6
- **Identificação única:** `OP-21`
- **Categoria:** Identificação e investigação
- **Descrição do problema ou oportunidade:** Na janela, `npm run diag:actions:snapshot` (`logs/github-actions-snapshot.json`) e o filtro `partitionFailedRuns` (`98b4c186`) consolidaram-se como fonte padrão de evidência remota do CI em auditorias, enquanto as arquiteturas passaram a copiar seus Run IDs para dentro de §7/§8 (`OC-18`). Contudo, `AGENTS.md` §7 não menciona esse artefato nem o comando como fonte de consulta/registro.
- **Evidências encontradas:** Commit `98b4c186`, `logs/github-actions-snapshot.json`, `docs/melhoria_API.md:633`, `docs/melhoria_mercadopago.md:740`, `docs/ARQUITETURA_SITE_PRIVADO.md:396,435`.
- **Origem ou causa identificada:** Ferramental de diagnóstico de CI amadurecido após a redação inicial de `AGENTS.md` §7.
- **Consequências atuais ou potenciais:** Sem ponteiro no `AGENTS.md`, agentes continuam duplicando números de runs em arquiteturas ou desconhecem o filtro de falhas ativas em `diag:actions`.
- **Melhoria recomendada:** Submeter ao dono se deseja acrescentar breve referência em `AGENTS.md` §7 item 6 (ou §7.1) orientando citar o snapshot/CI no `CHANGELOG.md` ou relatório temático quando aplicável, em vez de nos documentos de arquitetura.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§7 item 6 — opcional).
- **Prioridade sugerida:** **Baixa**
- **Justificativa da prioridade:** Conveniência organizacional complementar a `OP-16`, sem urgência isolada e sujeita à preferência do dono para preservar o tamanho mínimo de `AGENTS.md`.

---

## 17. Quantidade de Ocorrências e Oportunidades por Categoria

### Ocorrências nos Últimos 7 Dias (`OC-11` a `OC-20`)
- **Total identificado:** **10 ocorrências** (`5` novas e `5` recorrências; **`3` totalmente resolvidas**, **`3` resolvidas no código/bench com pendência documental ou externa** [`OC-11`, `OC-13`, `OC-16`], e **`4` ativas** [`OC-17`, `OC-18`, `OC-19`, `OC-20`]).

### Oportunidades de Melhoria Identificadas (`OP-14` a `OP-21`)
- **Total de oportunidades no Ciclo 4:** **8 oportunidades** (classificação única por categoria primária, sem duplicações):

| Categoria | Quantidade | IDs e Prioridades |
|---|---|---|
| **Prevenção de erros** | **2** | `OP-14` (Alta), `OP-15` (Alta) |
| **Eficiência e organização** | **1** | `OP-16` (Alta) |
| **Documentação** | **2** | `OP-18` (Média), `OP-19` (Baixa) |
| **Rotinas e processos** | **1** | `OP-17` (Média) |
| **Integração entre agentes** | **1** | `OP-20` (Média) |
| **Identificação e investigação** | **1** | `OP-21` (Baixa) |
| **Instruções e orientações / Correções e validações / Confiabilidade e segurança / Outras** | **0** | *(itens preventivos e documentais consolidados sem duplicidade nas categorias acima)* |

- **Distribuição por Prioridade:**
  - **Crítica:** **0**
  - **Alta:** **3** (`OP-14`, `OP-15`, `OP-16`)
  - **Média:** **3** (`OP-17`, `OP-18`, `OP-20`)
  - **Baixa:** **2** (`OP-19`, `OP-21`)

---

## 18. Conclusão Geral
- **Como está funcionando o fluxo do OpenCode e do Antigravity:** O fluxo operacional amadureceu significativamente e entrega alta qualidade técnica com estabilidade: `18` commits coesos em 7 dias, `4` novos ADRs (`0044`–`0047`), `256` suítes (`2.360` testes) aprovadas com `96,44%` de cobertura de linhas, `56/57` runs verdes no CI (`17/17` com PostgreSQL real e `17/17` no E2E Cypress) e zero contradições diretas de contrato nas arquiteturas pública e privada.
- **O que funciona corretamente e deve ser preservado:** A separação arquitetural `AGENTS.md` + `ARQUITETURA_SITE_PRIVADO.md` + `ARQUITETURA_SITE_PUBLICO.md` + `docs/adr/`, os anexos saneados do OpenCode, o fluxo de bench sem resposta em cópia isolada (`0d7b8385`), o confronto prévio de premissas antes de executar melhorias, todos os guardas estáticos/Jest (`knip`, `lint`, `lint:workflows`, `lint:chars`, `security:check-*`, `css-tokens`, `api-handler-return`, `bench-ground-truth`, `schema-sources`) e todas as regras de proteção (§8 Público e §9 Privado).
- **Dificuldades, erros relevantes e recorrências nos últimos 7 dias:** As ocorrências mais relevantes foram a falha de CI por ESLint após `0d7b8385` (`OC-11`), o efeito colateral de UI sob `429`/`5xx` após endurecer `/api/customer/auth` (`OC-12`), o retorno `return res.end()` mascarado por mocks em `placeholder-image.js` (`OC-13`), o bug de `staleTime` global em `useApiFetch.js` (`OC-14`), a contaminação/infra de `/tmp` no bench OpenCode (`OC-16`), o SQL fora de `lib/domain/` sem guarda equivalente ao ADR-0039 (`OC-17`), a reincidência de inchaço nas arquiteturas além de 46 KB (`OC-18`) e a intermitência do MCP `ai-memory` (`OC-19`).
- **Falhas que poderiam ter sido evitadas e instruções a aprimorar:** `OC-11` e o risco de `OC-17`/`OC-13` derivam diretamente de lacunas na Definição de Pronto (`AGENTS.md` §7.1 e §7.8); `OC-12` e `OC-14` refletem necessidade de ampliar `§0.3` passo 5 para consumidores de UI e seams reais; `OC-18` decorre da falta de regra anti-inchaço em `§0.2` regra 5.
- **Responsabilidades e organização documental:** A divisão de papéis entre OpenCode (`oh-my-opencode-slim` + bench empírico) e Antigravity (execução sequencial com guardrails locais e auditorias) está bem distribuída e sem conflitos. O único gargalo documental real é a mistura entre contratos permanentes nas arquiteturas e históricos/IDs de CI que já pertencem a `CHANGELOG.md` e `docs/melhoria_*.md`.
- **Forma recomendada de evolução:** **Não** reestruturar os arquivos nem reescrever procedimentos que já funcionam. Aplicar exclusivamente ajustes cirúrgicos em `AGENTS.md` (`OP-14`, `OP-15`, `OP-16`, `OP-17`, `OP-20`, e `OP-21` se aprovado) e compactação + complemento pontual em `ARQUITETURA_SITE_PUBLICO.md` (`OP-16`, `OP-19`) e `ARQUITETURA_SITE_PRIVADO.md` (`OP-16`, `OP-18`), preservando integralmente regras de proteção, blocos gerenciados e contratos técnicos.

---

## 19. Plano de Ação por Arquivo

### 19.0 Objetivo das Melhorias e Escopo Exato
- **Objetivo:** (1) alinhar a Definição de Pronto e o roteiro de `AGENTS.md` aos gates reais do CI (`lint:chars`, `test:ci`), às consultas SQL fora de `lib/domain/`, à guarda `api-handler-return.test.js`, ao impacto em consumidores de UI/seams reais e às lições do bench em `/var/tmp`; (2) eliminar o inchaço reincidente (> 46 KB) e IDs de CI duplicados em `ARQUITETURA_SITE_PUBLICO.md` e `ARQUITETURA_SITE_PRIVADO.md` para garantir leitura integral com Regras de Proteção visíveis; e (3) fechar as pequenas omissões pós-ADR-0047 e `e5c8bc6a` nas duas arquiteturas.
- **Dentro do escopo futuro de alteração (somente após aprovação expressa do operador):** seções indicadas de `/home/gus/projetos/Caminhar/AGENTS.md`, `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`.
- **Fora do escopo desta etapa (permanecem integralmente intactos):** código-fonte (`lib/`, `pages/`, `components/`, `hooks/`, `scripts/`), suítes de testes (inclusive `schema-sources.test.js` e novas `*.db.test.js` — registradas para autorização separada em §24), configs OpenCode (`opencode.jsonc`, `.opencode/*`), `CLAUDE.md`, `docs/AGENTS_OPERACAO.md`, `docs/adr/*`, `CHANGELOG.md`, workflows `.github/workflows/*` e o histórico dos Ciclos 1–3 em `docs/melhoria_agente.md`.

---

### 19.1 Arquivo: `/home/gus/projetos/Caminhar/AGENTS.md`
- **Por que precisa ser alterado:** Fechar lacunas preventivas comprovadas por `OC-11`, `OC-12`, `OC-13`, `OC-14`, `OC-16`, `OC-17` e `OC-18` (`OP-14`, `OP-15`, `OP-16`, `OP-17`, `OP-20` e opcional `OP-21`).
- **Diagnóstico específico:** O arquivo está bem organizado, enxuto (100 linhas próprias) e sem contradições internas, mas seus itens §0.2.5, §0.3.5, §0.3.6, §6, §7.1 e §7.8 ficaram um passo atrás dos novos guardas (`api-handler-return.test.js`), do job `lint` do CI (`lint:chars`, `test:ci`), das consultas SQL fora de `lib/domain/`, e precisam de diretriz explícita contra inchaço nas arquiteturas.
- **Alterações propostas por seção:**
  1. **§0.2 regra 5 (`OP-16` — `AGENTS.md:28`):**
     - *Como está:* define `"Mudança estrutural"` e manda atualizar o documento da área afetada e a data de `"Última atualização"`.
     - *Problema:* não delimita fronteira contra duplicação de changelogs e IDs de CI dentro das arquiteturas, levando à reincidência de `OC-18`.
     - *O que melhorar:* acrescentar 1 frase concisa ao final: `"Mantenha nas arquiteturas apenas o contrato vigente em bullets objetivos; IDs de runs de CI, métricas de cobertura e evidências de execução ficam em CHANGELOG.md, docs/adr/ e docs/melhoria_*.md."`
     - *Comportamento esperado:* documentos de arquitetura voltam a caber em leitura enxuta sem duplicar o `CHANGELOG.md`.
  2. **§0.3 passo 5 (`OP-17` — `AGENTS.md:37`):**
     - *Como está:* orienta conferir abas/subabas/helpers no admin e fazer varredura horizontal em rotas irmãs e verbos CRUD ao corrigir segurança, rate limit, modalidade ou cache.
     - *Problema:* não inclui consumidores de frontend ao endurecer APIs (`OC-12`) nem testes em seam real ao depurar hooks compartilhados (`OC-14`).
     - *O que melhorar:* inserir no trecho da varredura horizontal: `"...do mesmo subsistema (e consumidores de UI para 401/429/5xx, Cache-Control e hooks no seam real) antes de encerrar;"`.
     - *Comportamento esperado:* alterações em auth/rate-limit/cache já verificam na mesma rodada o efeito nas páginas e componentes consumidores.
  3. **§0.3 passo 6 (`OP-20` — `AGENTS.md:38`):**
     - *Como está:* explica `npm run models:check` (`--standalone`, `--service`, saída `2` `NÃO VERIFICADO`).
     - *Problema:* não registra que id listado em `opencode models` ainda pode falhar no upstream (`tidepool` em `30/11`) nem que medições de bench devem usar `/var/tmp` via `preparar-copia.js` (`OC-16`).
     - *O que melhorar:* acrescentar 1 frase curta no fim do item: `"Id listado no catálogo não garante disponibilidade no upstream; medições em scripts/bench/ usam sempre cópia em /var/tmp via preparar-copia.js (nunca /tmp)."`
     - *Comportamento esperado:* evita perda de artefatos de bench em `/tmp` e confiança cega na saúde runtime por leitura de catálogo.
  4. **§6 (`OP-15` — `AGENTS.md:90`):**
     - *Como está:* define o padrão de segurança e implementação para rotas em `pages/api/` (`createAdminHandler`, `checkRateLimit`, Zod, `logActivity`, 500 seguro, anti-SSRF).
     - *Problema:* não lembra a regra de retorno `void` em handlers (`OC-13` / `PA-01`–`PA-03`).
     - *O que melhorar:* acrescentar ao final do bullet de rotas: `"e handlers sem retorno de valor via res.end/write/redirect (guarda api-handler-return.test.js)."`
     - *Comportamento esperado:* novos handlers já nascem livres do aviso runtime do Next.js.
  5. **§7 item 1 (`OP-14`, `OP-15` — `AGENTS.md:93`):**
     - *Como está:* exige testes existentes e integração, cita SQL apenas em `"lib/domain/ ou em migration"`, `test:db:container`, `bench-ground-truth.test.js`, Cypress e configs.
     - *Problema:* deixa de fora SQL alterado em `lib/auth/`, `lib/api/` e `pages/api/` (`OC-17`, 18 arquivos) e não cita `npm run test:ci` / `npm run test:coverage` para validar thresholds.
     - *O que melhorar:* trocar `"SQL novo ou alterado em lib/domain/ ou em migration"` por `"SQL novo ou alterado (lib/domain/, lib/auth/, lib/api/, pages/api/ ou migration)"` e citar `npm run test:ci` (ou `test:coverage`) para validar `coverageThreshold` ao alterar código coberto.
     - *Comportamento esperado:* alterações em queries fora de `lib/domain/` passam a exigir a mesma disciplina de risco/banco real e thresholds são checados antes do push.
  6. **§7 item 6 — Opcional (`OP-21` — `AGENTS.md:98`):**
     - *Avaliação:* se o dono aprovar, incluir breve parêntese citando `logs/github-actions-snapshot.json` (`npm run diag:actions:snapshot`) como referência de CI nos relatórios/changelog (sem inflar arquiteturas).
  7. **§7 item 8 (`OP-14` — `AGENTS.md:100`):**
     - *Como está:* `"npm run lint, npm run knip e npm run lint:workflows sem erros (o CI reprova nos três...); ao alterar APIs, queries SQL ou autenticação, rodar também npm run security:check-sql e npm run security:check-credentials."`
     - *Problema:* omite `npm run lint:chars` e não explicita que `security:check-sql` e `security:check-credentials` também executam em **todo** push no job `lint` de `test-coverage.yml`.
     - *O que melhorar:* reescrever de forma enxuta como: `"Gate estático de CI sem erros (todo push em test-coverage.yml exige npm run lint, npm run lint:chars, npm run security:check-sql, npm run security:check-credentials, npm run lint:workflows e npm run knip — com treatConfigHintsAsErrors: true)."`
     - *Comportamento esperado:* alinhamento 1:1 entre o gate local do agente e os dois workflows bloqueantes de análise estática no CI.
- **O que deve ser preservado:** Todo o restante das seções próprias (`§0.1`, `§0.2.1–4` e `6`, `§0.3.1–4`, `§1` a `§5`, `§7.2–5`, `§7.7`) e **integralmente byte a byte** os blocos gerenciados `<!-- ai-memory:start/end -->` e `<!-- BEGIN/END:nextjs-agent-rules -->`.
- **Impacto nos demais arquivos:** Orienta a compactação coordenada das duas arquiteturas (`OP-16`) e uniformiza a validação antes do push para OpenCode e Antigravity.

---

### 19.2 Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`
- **Por que precisa ser alterado:** Reduzir o tamanho excessivo (`84.079` bytes → corte antes de §5–§9, `OP-16`) removendo linhas gigantes e IDs de CI duplicados, e fechar as omissões pontuais pós-ADR-0047/`e5c8bc6a` (`OP-18`).
- **Diagnóstico específico:** Zero contradições factuais contra o código atual e zero links quebrados, porém com alta densidade em 4 trechos longos (`L14`, `L283`, `L396`, `L435`) e omissão de `/api/cleanup-test-data` em §9, contratos de `stats`/`audit` em §4.1/§5.3 e regras de `Categoria` em §4.5/§4.8.
- **Alterações propostas por seção:**
  1. **§1 (`L14` — `OP-16`):**
     - *Como está:* parágrafo único de `2.118` chars condensando JWT, `login`, `refresh`, `check`, `logout`, inatividade 1h e redirecionamento 401.
     - *Problema:* bloco longo de difícil varredura visual.
     - *O que melhorar:* quebrar em sub-bullets concisos por endpoint/mecanismo sem suprimir nenhuma regra (mantendo `HS256`, `no-store, private`, `5 req/min` + `10/5 min`, `30 req/min` atômico, `60 req/min`, `POST`-only `405` + `Allow`, 1h de inatividade e ADR-0043).
     - *Comportamento esperado:* leitura imediata sem perda técnica.
  2. **§4.1 e §5.3 (`L156-170`, `L333-343` — `OP-18`):**
     - *Como está:* não citam `GET /api/admin/stats` nem `GET /api/admin/audit` nem seus rate limits.
     - *Problema:* assimetria frente a §4.2–§4.8 e §5.1–§5.2.
     - *O que melhorar:* incluir 1 frase curta em §4.1 (`GET /api/admin/stats`, `createAdminHandler`, permissão `Visão Geral`, `30 req/min`, `7` queries consolidadas) e em §5.3 (`GET /api/admin/audit`, `createAdminHandler`, permissão `Auditoria`, `30 req/min`).
     - *Comportamento esperado:* todas as 11 abas documentam explicitamente sua API e rate limit.
  3. **§4.5 (`L240`) e §4.8 (`L283`, `L284`) (`OP-16`, `OP-18`):**
     - *Como está:* `L283` tem `2.098` chars; `L240` e `L284` ainda não citam limite `100` chars nem `normalizeProductCategory()`.
     - *Problema:* excesso de densidade em `L283` e detalhe de `Categoria` isolado em §8.
     - *O que melhorar:* dividir `L283` em sub-bullets curtos (listagem/filtros, reconciliação/expiração, modal/estorno opt-in) preservando todos os fluxos e ADRs; acrescentar `(até 100 chars, normalizada por normalizeProductCategory)` em `Categoria` de §4.5 e §4.8.
     - *Comportamento esperado:* contratos de `Categoria` e subaba `Pedidos` claros à primeira vista.
  4. **§8 (`L396`, `L435` — `OP-16`):**
     - *Como está:* `L435` tem `2.318` chars e repete os Run IDs do CI (`#204`/`46254675522`, `#189`/`46254675479`, `#198`/`46254675518`); `L396` repete `#206`/`46323857197`, `#191`/`46323857139`, `#200`/`46323857047`.
     - *Problema:* duplicação direta de dados já gravados em `CHANGELOG.md` e `docs/melhoria_API.md`.
     - *O que melhorar:* compactar os dois resumos removendo os IDs crus do GitHub Actions e referenciando `[CHANGELOG.md](../CHANGELOG.md)` e `[melhoria_API.md](melhoria_API.md)` para evidências de CI.
     - *Comportamento esperado:* redução de ruído e de tamanho total do documento.
  5. **§9 (`L450` — `OP-18`):**
     - *Como está:* enumera `(/api/products, /api/settings, /api/upload-image, /api/ip-diagnostico)`.
     - *Problema:* omite `/api/cleanup-test-data` (que também fica fora de `/api/admin/*` e exige `role === 'admin'`, `404` em produção, rate limit `10 req/min` e auditoria pelo ADR-0047).
     - *O que melhorar:* incluir `/api/cleanup-test-data` na lista parentética da regra em §9 L450.
     - *Comportamento esperado:* regra de proteção cobre 100% das rotas administrativas/restritas fora de `/api/admin/*`.
- **O que deve ser preservado:** Todas as 11 abas, ordem e tabela de §2, navegação lateral esquerda recolhível exclusiva (§2.2), subabas (§2.3), tabela §6, mapa §7 e todas as regras de proteção de §9.
- **Impacto nos demais arquivos:** Reduz o custo de leitura conjunta exigida por `AGENTS.md` §0.1 e mantém paridade total com `ARQUITETURA_SITE_PUBLICO.md` e `AGENTS.md`.

---

### 19.3 Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`
- **Por que precisa ser alterado:** Eliminar o truncamento antes de §8 Regras de Proteção (`61.574` bytes → alvo `< 50.000` bytes / ideal `< 46.080` bytes, `OP-16`) e adicionar as 3 notas breves de `OP-19`.
- **Diagnóstico específico:** Zero contradições contra o código atual e zero links quebrados, mas sofre reincidência de `OC-18` em dois parágrafos longos (`L170` com `3.679` chars; `L202` com `2.482` chars) e em 4 linhas da tabela §7 (`L233`, `L237`, `L239`, `L240`) carregadas de IDs crus de CI e detalhes já mantidos em `CHANGELOG.md`, `docs/adr/` e `docs/melhoria_*.md`.
- **Alterações propostas por seção:**
  1. **§1 (`L19` e `L21`) e §5.1 (`L192` — `OP-19`):**
     - *Como está:* cita `next-sitemap` na geração do sitemap, mas não menciona a exclusão explícita de rotas autenticadas/noindex.
     - *Problema:* falta visibilidade da regra de SEO de `548100db`.
     - *O que melhorar:* acrescentar `(excluindo rotas noindex: /entrar, /minha-conta, /checkout, /checkout/* e /login)` junto a `next-sitemap` em §1 L19.
     - *Comportamento esperado:* previne exposição acidental no sitemap/robots.
  2. **§3.3, §3.4 e §3.5 (`L132`, `L142`, `L157` — `OP-19`):**
     - *Como está:* não citam a rolagem suave ao topo na troca de página em Músicas/Vídeos/Produtos nem `LOWER(BTRIM(category))` no seletor `Categoria:` em §3.5 L157.
     - *Problema:* omissão documental frente a `775d925d` e `e5c8bc6a`.
     - *O que melhorar:* inserir 1 frase curta em §3.3/§3.4/§3.5 (`rolagem suave ao topo apenas na troca explícita de página`) e `(deduplicadas e filtradas via LOWER(BTRIM(category)))` em §3.5 L157.
     - *Comportamento esperado:* alinhamento integral das 3 galerias na documentação.
  3. **§3.5 passo 6 (`L170` — `OP-16`):**
     - *Como está:* único item enumerado de **`3.679` caracteres** misturando meios de pagamento, PCI/tokenização, devolução de estoque, expiração, webhook HMAC, reconciliação ativa, contrato completo de `/api/checkout` e normalização de `ticket_url`.
     - *Problema:* densidade extrema dificulta leitura rápida e consome bytes excessivos.
     - *O que melhorar:* desdobrar o passo 6 em **3 sub-bullets curtos** (Meios/tokenização; Confirmação assíncrona/reconciliação/expiração; Contrato e segurança de `/api/checkout` + `ticket_url`), removendo repetições verbais de rótulos já listados nos ADRs `0038`–`0045` sem perder nenhum parâmetro técnico (`±900s`, `503`, `15s`/`force=1`, `60`/`15 req/min`, `MP_ENABLE_DEBIT_CARD`, `X-Idempotency-Key`, `normalizeMercadoPagoTicketUrl`).
     - *Comportamento esperado:* leitura limpa por subtópico e menor peso.
  4. **§5.1 (`L202` — `OP-16`):**
     - *Como está:* único bullet de **`2.482` caracteres** agrupando cookies, flags, `no-store`, `429`/`5xx`, todos os sub-endpoints de `/api/customer/auth`, `upsertGoogleCustomer` e `/api/customer/orders`.
     - *Problema:* bloco monolítico difícil de consultar.
     - *O que melhorar:* dividir em 3 sub-bullets objetivos (Sessão e cookies `customerToken`/`customerRefreshToken`; Regras de `/api/customer/auth` e vínculo Google; Isolamento e `429`/`5xx` em `/api/customer/orders` e UI) mantendo 100% das taxas, caminhos e invariantes.
     - *Comportamento esperado:* especificação igualmente completa com metade do atrito de leitura.
  5. **§7 (`L233`, `L237`, `L239`, `L240` — `OP-16`):**
     - *Como está:* células entre `1.205` e `1.685` chars contendo IDs de CI (`46146061096`, `#204`/`46254675522`, `#206`/`46323857197`), listagens longas de pedidos e duplicação da descrição detalhada dos ADRs `0044`–`0047` e `e5c8bc6a`.
     - *Problema:* reincidência de `OP-09` e principal causa do estouro de `46.080` bytes que oculta §8.
     - *O que melhorar:* compactar `L233`, `L237`, `L239` e `L240` para resumos objetivos (~400–650 chars cada) preservando o veredito de resolução, os cenários validados e os ponteiros para `[melhoria_mercadopago.md](melhoria_mercadopago.md)`, `[melhoria_google.md](melhoria_google.md)`, `[melhoria_API.md](melhoria_API.md)`, `[CHANGELOG.md](../CHANGELOG.md)` e os respectivos ADRs (`0042`, `0044`–`0047`).
     - *Comportamento esperado:* redução estimada de `~4.000–5.500` caracteres e retorno do documento para perto/abaixo de `46 KB`, tornando **§8 Regras de Proteção** legível sem truncamento.
- **O que deve ser preservado:** Ordem e nomes das 5 abas públicas, navegação horizontal pública, bloco fixo `"Dicas do Dia"`, aba `"Em Desenvolvimento"` desabilitada, mídia externa exclusiva (Spotify/YouTube), separação Modalidade A × Modalidade B, todas as regras de §8 e o histórico de resolução de todos os itens 1–28 de §7.

---

### 19.4 Itens que NÃO Devem ser Modificados (Preservação Obrigatória)
1. Blocos gerenciados `<!-- ai-memory:start/end -->` e `<!-- BEGIN/END:nextjs-agent-rules -->` em `AGENTS.md`.
2. `CLAUDE.md` (`@AGENTS.md`), `docs/AGENTS_OPERACAO.md`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json` e os 5 anexos `*_append.md` (já alinhados desde `23/11`).
3. Regras de proteção em `docs/ARQUITETURA_SITE_PUBLICO.md` §8 e `docs/ARQUITETURA_SITE_PRIVADO.md` §9, ordem/nomenclatura das 5 abas públicas e 11 administrativas, navegação horizontal pública e barra lateral esquerda recolhível do painel.
4. Padrão de mensagens de commit `ATT - ...` (decisão do dono em `20/11`, `docs/melhoria_design.md`).
5. ADRs aceitos em `docs/adr/` e registros históricos dos Ciclos 1, 2 e 3 em `docs/melhoria_agente.md`.
6. Código-fonte e testes (qualquer expansão de `schema-sources.test.js` ou novas suítes `*.db.test.js` depende de autorização própria em §24).

---

## 20. Dependências, Impactos e Riscos
- **Dependências:**
  - `OP-16` em `AGENTS.md` §0.2 regra 5 estabelece a diretriz normativa antes (ou na mesma rodada) da compactação em `ARQUITETURA_SITE_PUBLICO.md` e `ARQUITETURA_SITE_PRIVADO.md`.
  - `OP-14`, `OP-15`, `OP-17`, `OP-20` (e `OP-21` se aprovado) em `AGENTS.md` são independentes entre si e não bloqueiam outras tarefas.
  - `OP-18` (Site Privado) e `OP-19` (Site Público) devem ser aplicados na mesma passagem que `OP-16` para evitar múltiplas edições e múltiplos commits documentais consecutivos.
- **Impactos Avaliados:**
  - **No OpenCode:** reduz o risco de falhas de lint/chars no CI (`OC-11`), garante uso exclusivo de `/var/tmp` via `preparar-copia.js` no bench (`OC-16`), e melhora a leitura integral das arquiteturas em modelos com menor janela efetiva (`OC-18`).
  - **No Antigravity:** elimina o truncamento sistemático de §8 Regras de Proteção (Site Público) e §5–§9 (Site Privado) na primeira chamada de `read_file`, e uniformiza a varredura de consumidores UI e queries SQL fora de `lib/domain/`.
  - **Na interpretação e acionamento:** torna `AGENTS.md` 100% fiel aos workflows `.github/workflows/test-coverage.yml` e `test-db-coverage.yml`, mantendo a fronteira clara entre contrato arquitetural (`ARQUITETURA_*.md`) e evidência/histórico (`CHANGELOG.md`, `docs/melhoria_*.md`, `docs/adr/`).
  - **Na manutenção futura e validação:** reduz o custo de sincronização pós-entrega e a necessidade de commits corretivos `ATT - DOCS` em cascata.
- **Riscos e Cuidados:**
  - **Risco de inchaço do `AGENTS.md`:** editar as frases existentes nos itens `§0.2.5`, `§0.3.5–6`, `§6`, `§7.1` e `§7.8` sem criar novas seções nem passar de **108 linhas** na parte própria antes de `<!-- ai-memory:start -->` (atualmente `100` linhas).
  - **Risco de perda de informação técnica ao compactar (`OP-16`):** nunca remover nomes de rotas, números de rate limit, algoritmos (`HS256`, `RS256`, módulo 11), códigos HTTP (`400`, `401`, `403`, `405`, `409`, `429`, `503`), nomes de helpers/flags (`MP_ENABLE_DEBIT_CARD`, `normalizeMercadoPagoTicketUrl`, `normalizeProductCategory`) nem ponteiros de ADR/relatório; remover apenas redundância textual e IDs crus de runs de CI já preservados no `CHANGELOG.md` / `melhoria_*.md`.
  - **Risco de acionar o canário do bench (`bench-ground-truth.test.js`):** o canário vigia `MASTER.md`, `variables.css`, `Button/Input/BaseCard.module.css`, `pages/api/`, `proxy.js`, `next.config.js`, `lib/auth/auth.js`, `lib/api/`, mas validar sempre toda a suíte canário após editar qualquer doc.

---

## 21. Sequência Recomendada de Implementação
1. **Aprovação e decisões do dono sobre o Plano de Ação:** confirmar aplicação de `OP-14` a `OP-20`, decidir sobre o opcional `OP-21`, e informar se deseja abrir autorização separada para o item 1 de §24 (`schema-sources.test.js` / `*.db.test.js` para `lib/auth/auth.js` e `stats.js`).
2. **Atualização cirúrgica de `/home/gus/projetos/Caminhar/AGENTS.md`:** aplicar `OP-14`, `OP-15`, regra de `OP-16`, `OP-17`, `OP-20` (e `OP-21` se aprovado), preservando os dois blocos gerenciados intactos.
3. **Compactação e complemento sincronizado das duas arquiteturas:** aplicar `OP-16` + `OP-19` em `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` e `OP-16` + `OP-18` em `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`, atualizando a linha `"Última atualização"` nos arquivos alterados apenas se houver inclusão contratual/estrutural (§0.2 regra 5).
4. **Execução integral dos critérios de validação (§22).**
5. **Registro de implementação (§25)** ao final de `docs/melhoria_agente.md` seguindo o padrão dos Ciclos 1, 2 e 3.

---

## 22. Critérios de Validação
1. **Concisão e integridade de `AGENTS.md`:** seção própria antes de `<!-- ai-memory:start -->` ≤ `108` linhas; blocos `<!-- ai-memory:start/end -->` e `<!-- BEGIN/END:nextjs-agent-rules -->` idênticos byte a byte; presença explícita de `lint:chars`, `test:ci`, SQL fora de `lib/domain/`, `api-handler-return.test.js`, regra anti-inchaço em §0.2.5, consumidores UI/seams em §0.3.5 e `/var/tmp` via `preparar-copia.js` em §0.3.6.
2. **Compactação sem perda nas arquiteturas (`OP-16`):**
   - `0` IDs crus de runs do GitHub Actions (ex.: `#204`/`46254675522`, `#206`/`46323857197`, `46146061096`) duplicados em `ARQUITETURA_SITE_PUBLICO.md` §7 ou `ARQUITETURA_SITE_PRIVADO.md` §8.
   - Redução comprovada de bytes em ambos os arquivos (alvo: `ARQUITETURA_SITE_PUBLICO.md` ≤ `54.000` bytes / ideal ≤ `46.080` bytes para caber em leitura única; redução proporcional em `ARQUITETURA_SITE_PRIVADO.md`) e quebra de `L14`, `L170`, `L202` e `L283` em sub-bullets legíveis.
   - `100%` dos rate limits, algoritmos, códigos HTTP, nomes de rotas, status de pedidos/pagamentos e regras de proteção §8/§9 preservados.
3. **Fechamento de omissões (`OP-18` e `OP-19`) e coerência de links:**
   - `/api/cleanup-test-data` presente em `ARQUITETURA_SITE_PRIVADO.md` §9 L450; `GET /api/admin/stats` em §4.1; `GET /api/admin/audit` em §5.3; `100` chars + `normalizeProductCategory()` em §4.5/§4.8.
   - Exclusão em `next-sitemap.config.js`, rolagem suave nas 3 galerias e `LOWER(BTRIM(category))` presentes em `ARQUITETURA_SITE_PUBLICO.md`.
   - `0` links Markdown quebrados nos 3 arquivos de referência.
4. **Gates e suítes verdes após a edição:** `npm run lint`, `npm run lint:chars`, `npm run knip`, `npm run lint:workflows`, `npm run security:check-sql`, `npm run security:check-credentials` e `npx jest tests/unit/scripts/bench-ground-truth.test.js tests/unit/tests-hygiene/css-tokens.test.js tests/unit/tests-hygiene/api-handler-return.test.js tests/unit/scripts/schema-sources.test.js` aprovados com `0` erros.

---

## 23. Revisão Final do Plano de Ação
Segunda análise crítica executada conforme a Seção 9 da solicitação:
- **Cobertura integral da janela:** todos os `18` commits entre `24/11 23:33` e `01/12 23:33 BRT` (excluindo corretamente os 5 commits anteriores de `24/11`), os `57` runs do CI no período, os `4` ADRs criados (`0044`–`0047`) e `2` atualizados (`0042`, `0008`), e as `4` auditorias temáticas atualizadas na janela foram verificados diretamente no repositório.
- **Leitura completa e relação cruzada:** `AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md` foram lidos na íntegra, confrontados entre si e validados linha a linha contra o código-fonte real (`0` contradições diretas e `0` links quebrados; `18` arquivos com `query(` fora de `lib/domain/` verificados exatamente).
- **Zero duplicação com ciclos anteriores ou regras existentes:** todas as ocorrências (`OC-11`–`OC-20`) e oportunidades (`OP-14`–`OP-21`) são novas ou recorrências inéditas desta janela, sem repetir `OP-01`–`OP-13` nem propor reestruturações amplas desnecessárias.
- **Preservação e não conflito:** todas as regras de proteção (§8 Público e §9 Privado), ordem/nomes de abas, navegação horizontal vs barra lateral recolhível, blocos gerenciados e padrão `ATT - ...` permanecem preservados; pendências de código e operação externa ficam estritamente separadas em §24.
- **Restrição de escrita verificada:** nesta execução, apenas `/home/gus/projetos/Caminhar/docs/melhoria_agente.md` foi atualizado (por anexação preservando 100% dos Ciclos 1–3); `AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md`, `ARQUITETURA_SITE_PUBLICO.md` e todos os demais arquivos permaneceram rigorosamente intocados.

---

## 24. Pendências que Dependem de Análise ou Autorização Futura
1. **Cobertura de SQL fora de `lib/domain/` (`OC-17` / ADR-0047):** avaliar autorização futura para expandir `tests/unit/scripts/schema-sources.test.js` (e/ou criar suítes `*.db.test.js` dedicadas) cobrindo consultas em `lib/auth/auth.js` (`refresh_tokens`), `pages/api/admin/stats.js` (`COUNT(*) FILTER`) e demais `16` rotas/helpers com `query(` direta fora de `lib/domain/`.
2. **Estabilidade de permissão do MCP `ai-memory` no Antigravity e sessão `192dc899` (`OC-19`):** investigar no host do operador por que as chamadas `ai-memory` liberadas em `28/11` voltaram a ser negadas em `01/12`, bem como verificar eventual motivo da interrupção da sessão `192dc899` (`01/12 17:45 BRT`).
3. **Atualização de snapshot remoto do CI pós-`a737937b`:** capturar `npm run diag:actions:snapshot` em ambiente com rede para registrar o resultado remoto do commit `a737937b` (`ATT - Proxy`, `01/12 17:31 BRT`, que já rodou local com `256/256` suítes e `proxy.js` em `100%`).
4. **Operação externa de go-live HTTPS (`live_mode: true`) e Google Sign-In:**
   - **Mercado Pago (ADR-0045):** rodar `npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict`, cadastrar URL/segredo oficial para tópico `Orders`, decidir sobre `MP_ENABLE_DEBIT_CARD`, agendar cron `npm run orders:expire` e executar compra controlada PIX + cartão em produção.
   - **Google Sign-In (`melhoria_google.md`):** decidir sobre `H1` (`nonce` contra replay), `H4` (smoke manual + Google Cloud Console em produção) e `H6` (fluxo de criação/redefinição de senha para contas vinculadas com `password_hash = NULL`).
5. **Decisões de produto/qualidade herdadas de ciclos anteriores:** configurar ou não `ML_ACCESS_TOKEN` em `fetch-ml.js`; definir destino futuro da aba pública `"Em Desenvolvimento"`; decidir sobre inclusão opcional de `axe-core` + `cypress-axe` (`Opção 2B` de `docs/melhoria_design.md`).
6. **Acompanhamento externo do catálogo Zen (`ADR-0008` §30/11):** reavaliar `tidepool-alpha-free` quando voltar a responder no upstream, manter `seaglass-alpha-free` vetado enquanto retiver/usar dados para treino, e remedir `explorer`/`fixer` caso a distribuição de papéis venha a ser reaberta.

---

## 25. Registro da Implementação e Avaliação Final — Ciclo 4 (01–02/12/2026)

Após autorização explícita do dono do projeto para confrontar as `10` ocorrências (`OC-11` a `OC-20`), revisar e executar integralmente o Plano de Ação e avaliar o conjunto ao final, todas as entregas internas aplicáveis no repositório foram concluídas:

### 25.1 Confronto Direto das 10 Ocorrências × Arquivos Reais
| ID | Classificação no Ciclo 4 | Confronto no repositório real | Ação executada | Situação final |
|---|---|---|---|---|
| `OC-11` | Recorrente ativa | Confirmada em `.github/workflows/test-coverage.yml` L106–125 (`lint:chars`, `security:check-sql`, `security:check-credentials`, `lint`, `lint:workflows`, `knip`, `build`, `jest --ci --coverage`) vs `AGENTS.md` §7.1/§7.8 | `OP-14` aplicado em `AGENTS.md` §7.1 e §7.8 | **Resolvida** |
| `OC-12` | Resolvida no código (`548100db`) c/ pendência preventiva/doc | Código confirmado (`429`/`5xx`, `no-store`, `next-sitemap.config.js`); faltava varredura UI em `AGENTS.md` e nota de sitemap no doc público | `OP-17` (`AGENTS.md` §0.3.5) + `OP-19` (`ARQUITETURA_SITE_PUBLICO.md` §1) | **Resolvida** |
| `OC-13` | Resolvida no código (`077d71d7`) c/ pendência normativa | Código e guarda `api-handler-return.test.js` confirmados; regra `void` faltava em `AGENTS.md` §6 | `OP-15` aplicado em `AGENTS.md` §6 | **Resolvida** |
| `OC-14` | Resolvida no código (`e5c8bc6a`) c/ pendência preventiva/doc | `ProductList.category.test.js` e `products.db.test.js` confirmados; faltava explicitar seams reais de hooks em `AGENTS.md` e normalização de `Categoria` nas duas arquiteturas | `OP-17` (`AGENTS.md` §0.3.5) + `OP-18` (`ARQUITETURA_SITE_PRIVADO.md` §4.5/§4.8) + `OP-19` (`ARQUITETURA_SITE_PUBLICO.md` §3.5) | **Resolvida** |
| `OC-15` | Totalmente resolvida (`67a13f4d`) | `css-tokens.test.js` (`11` invariantes), `design_responsive_a11y.cy.js` e `AGENTS.md` §7.2 confirmados; restava apenas nota da rolagem suave (`775d925d`) nas 3 galerias públicas | `OP-19` aplicado em `ARQUITETURA_SITE_PUBLICO.md` §3.3–§3.5 | **Resolvida** |
| `OC-16` | Resolvida no bench (`0d7b8385`); `tidepool` externo Zen | `copia.js`/`preparar-copia.js` confirmados; faltava regra curta em `AGENTS.md` §0.3.6 sobre catálogo ≠ upstream e `/var/tmp` | `OP-20` aplicado em `AGENTS.md` §0.3.6 (`tidepool` mantido como externo) | **Resolvida no repo** *(upstream Zen externo)* |
| `OC-17` | Nova ativa (`ADR-0047`) | Confirmados `18` arquivos com `query(` fora de `lib/domain/` e ausência de cobertura em `schema-sources.test.js` e `*.db.test.js` para `lib/auth/auth.js` e `pages/api/admin/stats.js` | `OP-15` (`AGENTS.md` §7.1) + expansão estática de `schema-sources.test.js` + novas suítes `auth-refresh.db.test.js` e `admin-stats.db.test.js` | **Resolvida** *(validada em PostgreSQL real no CI Run `#197` / ID `46804403318` sobre `4279296d`)* |
| `OC-18` | Recorrente ativa | Confirmados `61.574` bytes (truncamento em L222 antes de §8 Público) e `84.079` bytes (truncamento em L274 antes de §5–§9 Privado), com IDs crus de CI e blocos monolíticos (`L14`, `L170`, `L202`, `L283`) | `OP-16` aplicado em `AGENTS.md` §0.2.5 e nas duas arquiteturas | **Resolvida** |
| `OC-19` | Recorrente ativa (externa/host) | Negação de permissão do MCP `ai-memory` no Antigravity (`01/12`) e interrupção da sessão `192dc899` confirmadas fora do alcance de edição do repositório (`AGENTS.md` §3 impede contorno) | Registrada honestamente sem contorno por shell | **Pendente (host/operador)** |
| `OC-20` | Nova ativa (`7` omissões doc) | Confirmadas todas as `7` omissões (`cleanup-test-data`, `stats`, `audit`, `Categoria 100 chars`, `next-sitemap.config.js`, rolagem suave, `LOWER(BTRIM(category))` e ponteiro `logs/github-actions-snapshot.json`) | `OP-18` + `OP-19` + `OP-21` integralmente aplicados | **Resolvida** |

### 25.2 Arquivos Alterados / Criados e Métricas Objetivas
1. **`/home/gus/projetos/Caminhar/AGENTS.md`:** preservou `100` linhas próprias antes de `<!-- ai-memory:start -->` (limite máximo `108`) e manteve os blocos gerenciados `<!-- ai-memory:start/end -->` e `<!-- BEGIN/END:nextjs-agent-rules -->` intactos byte a byte. Aplicou `OP-14` (§7.1/`test:ci` e §7.8/6 gates), `OP-15` (§6/`void` + §7.1/SQL fora de `lib/domain/`), `OP-16` (§0.2.5 anti-inchaço), `OP-17` (§0.3.5 UI/`seams`), `OP-20` (§0.3.6 catálogo/upstream/`/var/tmp (nunca /tmp)`) e `OP-21` (§7.6 `npm run diag:actions:snapshot`/`logs/github-actions-snapshot.json`).
2. **`/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (`84.079` → `62.453` bytes, `-21.626` bytes / `-25,7%`):** data atualizada para `2026-12-01`; blocos monolíticos (`§1`, `§4.5`, `§4.8`, `§5.1`) desdobrados em sub-bullets legíveis (zero linhas acima de `1.000` chars); incluídos `GET /api/admin/stats` (§4.1), `normalizeProductCategory()`/`100` chars (§4.5 e §4.8), `GET /api/admin/audit` (§5.3) e `/api/cleanup-test-data` (§9); narrativas históricas e §8 compactadas com `0` IDs crus de CI e preservação integral das `11` abas, barra lateral recolhível e regras de proteção §9.
3. **`/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (`61.574` → `34.864` bytes, `-26.710` bytes / `-43,4%`, abaixo do teto único `≤ 46.080` bytes):** data atualizada para `2026-12-01`; incluídos `next-sitemap.config.js` (`sitemap`, `robots.txt` e rotas `noindex` em §1 e §5.1), rolagem suave nas 3 galerias (§3.3–§3.5) e `LOWER(BTRIM(category))` (§3.5); `§1.1`, `§2`, `§3`, `§5.1` e `§7` compactados sem perda técnica (zero linhas acima de `1.000` chars, `0` IDs crus de CI), garantindo leitura integral até `§8 Regras de proteção` em chamada única e preservando as `5` abas, navegação horizontal, `Dicas do Dia`, `Em Desenvolvimento` e Modalidade A × B.
4. **`/home/gus/projetos/Caminhar/tests/unit/scripts/schema-sources.test.js`:** expandido com validação estática de `INSERT`, `UPDATE`, `DELETE`, `RETURNING` e `SELECT ... FILTER (WHERE ...)` para `lib/auth/`, `lib/api/` e `pages/api/` contra `EXPECTED_SCHEMA` (sem alterar código de produção e mantendo o canário `bench-ground-truth.test.js` intacto).
5. **`/home/gus/projetos/Caminhar/tests/integration/domain/auth-refresh.db.test.js` e `admin-stats.db.test.js`:** novas suítes Testcontainers (`isDockerAvailable() ? describe : describe.skip`) cobrindo `refresh_tokens`/`users`/`roles` em `lib/auth/auth.js` e as `7` queries `COUNT(*) FILTER` de `/api/admin/stats` (**validadas em PostgreSQL real no CI** via `Test Coverage Gate (banco real)` Run `#197` / ID `46804403318`, commit `4279296d`, `success`).
6. **`/home/gus/projetos/Caminhar/CHANGELOG.md` e `/home/gus/projetos/Caminhar/docs/melhoria_agente.md`:** entrega documentada em `## [Não publicado]` e encerramento completo registrado nesta seção §25.

### 25.3 Avaliação Crítica do Fechamento
- **O que ficou 100% fechado:** todas as lacunas documentais e preventivas internas (`OC-11`–`OC-15`, `OC-17`, `OC-18`, `OC-20`, e parte documental/preventiva de `OC-16`), incluindo a execução real em PostgreSQL 15 no CI (`Run #197` / ID `46804403318` sobre `4279296d`) e a validação remota completa em CI de toda a sequência do Ciclo 4 (`4279296d`, `4368c67d`, `61808e18`) até o `HEAD` (`d77686b2`), sem tocar em arquivos de produção e preservando integralmente os contratos funcionais, tokens de design e regras de proteção.
- **Limites residuais transparentes:** apenas itens externos ao repositório permanecem abertos — `OC-19` (permissões do MCP `ai-memory` no host Antigravity e sessão `192dc899`) e a disponibilidade upstream do modelo `tidepool-alpha-free` no OpenCode Zen.

### 25.4 Confronto Nominal e Encerramento Final de `OP-14` a `OP-21` (`02/12/2026`)
Segunda auditoria direta de cada oportunidade (`OP-14`–`OP-21`) contra os arquivos reais e criação/execução de plano complementar de fechamento residual:

| ID | Prioridade | Confronto inicial pós-Ciclo 4 | Ajuste residual executado em 02/12/2026 | Estado final |
|---|---|---|---|---|
| `OP-14` | Alta | `AGENTS.md` §7.1/§7.8 já alinhado 1:1 aos `6` gates de `test-coverage.yml` e `test:ci` | Nenhum ajuste necessário | **100% cumprida** |
| `OP-15` | Alta | `AGENTS.md` §6/§7.1 + `schema-sources.test.js` + `*.db.test.js` já alinhados | Nenhum ajuste necessário *(validada em PostgreSQL real no CI Run `#197` / ID `46804403318`)* | **100% cumprida** |
| `OP-16` | Alta | `ARQUITETURA_SITE_PUBLICO.md` (`53.096` B) ainda excedia `46.080` B cortando §8; `ARQUITETURA_SITE_PRIVADO.md` (`81.750` B) mantinha monolitos > `1.000` chars | Compactação sem perda levando Público a `34.864` B (leitura única integral confirmada) e Privado a `62.453` B, com `0` linhas > `1.000` chars | **100% cumprida** |
| `OP-17` | Média | `AGENTS.md` §0.3.5 já cobria consumidores UI e seams reais de hooks | Nenhum ajuste necessário | **100% cumprida** |
| `OP-18` | Média | `ARQUITETURA_SITE_PRIVADO.md` já incluía `/api/cleanup-test-data` (§9), `stats` (§4.1), `audit` (§5.3) e `normalizeProductCategory` (§4.5/§4.8) | Nenhum ajuste necessário | **100% cumprida** |
| `OP-19` | Baixa | Faltava explicitar `robots.txt` em §1 L19 e política `noindex` em §5.1 Público | Adicionados `robots.txt` (§1) e exclusão `noindex` de `/entrar`, `/minha-conta` e `/checkout/[id]` (§5.1) | **100% cumprida** |
| `OP-20` | Média | Faltava aviso explícito `(nunca /tmp)` ao final de `AGENTS.md` §0.3.6 | Adicionado `(nunca /tmp)` em `AGENTS.md:38` | **100% cumprida** |
| `OP-21` | Baixa | `AGENTS.md:98` citava `npm run diag:actions` em vez do script que grava o snapshot | Corrigido para `npm run diag:actions:snapshot` conforme `package.json:30` | **100% cumprida** |

### 25.5 Registro dos Commits e Validação Remota no CI (02/12/2026)
- **Commit `4279296d572e42a41feb35d74efe4a20e931197c` (`4279296d`, `2026-12-02 00:40:34 -0300`, `ATT - Melhorias Agents`, `13` arquivos):** enviou as alterações iniciais do Ciclo 4 (`AGENTS.md`, `CHANGELOG.md`, `docs/ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md`, `docs/melhoria_agente.md`, `tests/unit/scripts/schema-sources.test.js`, `tests/integration/domain/{auth-refresh,admin-stats}.db.test.js` e regeneração de `estrutura*.{html,txt}`/`tree.txt`). Validado integralmente no GitHub Actions em `2026-12-02T03:41:22Z`, conforme [`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json) (`capturedAt: 2026-12-02T03:44:47.407Z`):
  - `Test Coverage Gate (banco real)`: Run `#197` / ID `46804403318` → **`success`** (comprova em PostgreSQL 15 as 2 novas suítes `auth-refresh.db.test.js` e `admin-stats.db.test.js`).
  - `E2E Isolated (Cypress)`: Run `#206` / ID `46804403294` → **`success`**.
  - `Lint & Test Coverage Gate`: Run `#212` / ID `46804403376` → **`success`**.
- **Commit `4368c67d0a9d00d0dd05919e208f2eb4f48f92cb` (`4368c67d`, `2026-12-02 06:06:33 -0300`, `ATT - Oportunidades de melhoria`, `5` arquivos):** enviou a rodada complementar de fechamento de `OP-14`–`OP-21` para `origin/main` após validação local (`BROKEN_LINKS: 0`, `0` erros nos `6` gates de CI e `npm test` `256` suítes passed / `14` skipped / `2361` tests passed / `6/6` snapshots). Validado integralmente no GitHub Actions em `2026-12-02T09:07:20Z` (`06:07:20 BRT`), conforme [`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json): `Lint & Test Coverage Gate` Run `#213` / ID `46847806573`, `Test Coverage Gate (banco real)` Run `#198` / ID `46847806497` e `E2E Isolated (Cypress)` Run `#207` / ID `46847806484` (todos `success`).
- **Confirmação remota do commit anterior `a737937b` (`ATT - Proxy`, `2026-12-01 17:31:22 -0300`):** também confirmada `100%` verde em `logs/github-actions-snapshot.json` (`Lint & Test Coverage Gate` Run `#211` / ID `46738799332`, `Test Coverage Gate (banco real)` Run `#196` / ID `46738799460`, `E2E Isolated (Cypress)` Run `#205` / ID `46738799342` e `Load Tests (k6)` Run `#59` / ID `46762689771`, todos `success`), encerrando o item 3 da seção `§24`.
- **Limitação explícita de memória (`OC-19`):** o servidor MCP `ai-memory` permaneceu bloqueado por negação de permissão no host Antigravity durante esta sessão (`01–02/12/2026`). Seguindo `AGENTS.md` §3, não houve contorno via shell; todo o registro oficial foi gravado em `CHANGELOG.md` e nesta seção `§25`.
- **Sincronização pós-commit de inventários e comentários de testes (`AJ-01`–`AJ-05`, commit `61808e18`, `2026-12-02 12:33:00 -0300`, `7` arquivos):** após confronto direto contra o repositório (`303` `.js` em `tests/`, `270` `*.test.js`, `14` `*.db.test.js` somando `115` testes via `jest.config.db.js`, e `5` workflows em `.github/workflows/`), foram atualizados [`docs/PROJECT_tests.md`](PROJECT_tests.md) (§4.5 listando todas as `14` suítes `.db.test.js`, §5.13 com `schema-sources.test.js` e §6), [`README.md`](../README.md), [`.github/workflows/test-db-coverage.yml`](../.github/workflows/test-db-coverage.yml) (preservando a linha `46` `runs-on: ubuntu-latest`), [`docs/PROJECT_raiz.md`](PROJECT_raiz.md) (§6 `test-db-coverage.yml`), [`docs/melhoria_API.md`](melhoria_API.md) (`API-AC-01`, `API-AC-06` e §7.2) e [`CHANGELOG.md`](../CHANGELOG.md). Validado no GitHub Actions em `2026-12-02T15:33:46Z`: `Lint & Test Coverage Gate` Run `#214` / ID `46916103561`, `Test Coverage Gate (banco real)` Run `#199` / ID `46916103890` e `E2E Isolated (Cypress)` Run `#208` / ID `46916103612` (todos `success`).
- **Snapshot remoto consolidado pós-`4368c67d` até o `HEAD` (`d77686b2`, `2026-12-02T21:19:28.301Z` / `18:19:28 BRT`):** execução de `npm run diag:actions:snapshot` atualizou [`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json) com **`75` execuções nos últimos 7 dias** (`74` `success`, `1` falha histórica já superada em `01/12`, **`0` falhas ativas**), encerrando a pendência **`B`**. Confirmou ainda 100% verdes os commits subsequentes `9d0d173a` (`ATT - DOCS`, `19:43:13Z`: `#215`/`46955156326`, `#200`/`46955156337`, `#209`/`46955156356`) e `d77686b2` (`ATT - DOCS`, `HEAD`, `19:54:06Z`: `Lint & Test Coverage Gate` `#216`/`46957240720`, `Test Coverage Gate (banco real)` `#201`/`46957241039`, `E2E Isolated (Cypress)` `#210`/`46957240937`), somados ao último `Load Tests (k6)` `#59`/`46762689771` (`success`).
- **Validação remota do novo `HEAD` `51232b2a` (`ATT - diag:actions:snapshot`, `2026-12-02 18:43:59 -0300`, `1` arquivo) e reconfirmação do item 4 do §24 do Ciclo 3 (`02/12/2026`):** os `3` workflows concluíram `success` em `2026-12-02T21:44:45Z` — `Lint & Test Coverage Gate` Run `#217` / ID `46977637801`, `Test Coverage Gate (banco real)` Run `#202` / ID `46977637860` e `E2E Isolated (Cypress)` Run `#211` / ID `46977638144`. No job `coverage-db`, `14/14` suítes e `115/115` testes aprovados com `0 skipped` (guard `Verify DB Suites Actually Ran` verde), incluindo `tests/integration/domain/customers.db.test.js` — reconfirmando em PostgreSQL real as asserções `password_hash = NULL` (`L174`) e `GOOGLE_ACCOUNT_CONFLICT` (`L190`) do item 4 do §24 do Ciclo 3. Reconfirmado também localmente com Testcontainers (`npx jest --config jest.config.db.js tests/integration/domain/customers.db.test.js`: `8/8` testes, `exit 0`). O snapshot `logs/github-actions-snapshot.json` (`capturedAt: 2026-12-02T21:19:28Z`) antecede este run, por isso ainda não o lista; a próxima execução de `npm run diag:actions:snapshot` o incorpora.

---

# Relatório de Auditoria Semanal — Ciclo 5 (08/12/2026)
## Fluxo de Trabalho do OpenCode e Antigravity e Plano de Melhoria dos Agentes

## 1. Identificação da Auditoria
- **Projeto:** O CAMINHAR COM DEUS (`/home/gus/projetos/Caminhar`)
- **Data e Horário da Execução:** 08/12/2026, 20:31:03 (`America/Sao_Paulo` / BRT, `-03:00`)
- **Período Analisado:** de 01/12/2026, 20:31:03 até 08/12/2026, 20:31:03 (`America/Sao_Paulo` / BRT)
- **Amplitude Efetiva:** 7 dias completos (168 horas retroativas).
- **Agentes Auditados:** OpenCode (`oh-my-opencode-slim`) e Antigravity (Google DeepMind).
- **Executor desta Auditoria:** Antigravity (rotina semanal de diagnóstico — modo exclusivamente analítico).
- **Status da Auditoria:** Análise, diagnóstico e Plano de Ação concluídos e revisados. **Nenhuma implementação ou alteração nos arquivos de origem foi executada.**

---

## 2. Período Analisado
- **Data/Hora Inicial:** 01/12/2026, 20:31:03 `-03:00` (`America/Sao_Paulo` / `2026-12-01T23:31:03Z`)
- **Data/Hora Final:** 08/12/2026, 20:31:03 `-03:00` (`America/Sao_Paulo` / `2026-12-08T23:31:03Z`)
- **Quantidade de Dias Efetivamente Abrangidos:** 7 dias.
- **Corte Estrito de Fronteira Temporal:** os commits `6992fb0f` (`01/12 08:29:28 -03:00`) e `a737937b` (`01/12 17:31:22 -03:00`), a sessão `192dc899` (`01/12 17:45:46 -03:00`) e `1` run de CI anterior a `2026-12-01T23:31:03Z` no snapshot local são anteriores ao corte exato de 168 horas e **não** foram contabilizados como evidências operacionais do Ciclo 5 (já encerrados no Ciclo 4).
- **Diferenciação Estrita entre Referências e Evidências:**
  - **Referências estruturais (consultadas integralmente, independentemente da data de modificação):** `/home/gus/projetos/Caminhar/AGENTS.md` (`278` linhas, `29.020` bytes; `101` linhas próprias antes de `<!-- ai-memory:start -->`), `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (`417` linhas, `63.492` bytes; última atualização `2026-12-05`) e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (`200` linhas, `36.964` bytes; última atualização `2026-12-08`), complementadas por `docs/AGENTS_OPERACAO.md`, `CLAUDE.md`, `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/*_append.md`, `.github/workflows/{test-coverage,test-db-coverage}.yml`, `scripts/bench/ground-truth.js`, `scripts/maintenance/check-mp-production-readiness.js` e `package.json`.
  - **Evidências operacionais (exclusivamente dos últimos 7 dias):** `42` commits no Git (de `4279296d` em `02/12 00:40:34 -03:00` até `e28677c1` em `08/12 18:12:32 -03:00`), `12` ADRs criados (`0048` a `0059`) e `2` atualizados (`0008` §03/12 e `0035` §08/12), `CHANGELOG.md`, `130` runs do GitHub Actions na janela em `logs/github-actions-snapshot.json` (`capturedAt: 08/12 18:06:49 BRT`), `29` sessões anteriores capturadas pelo MCP `ai-memory` (excluindo a sessão corrente `c59eb077`, somando `8.286` observações, `39` páginas atualizadas, `5` gotchas novos e `5` handoffs abertos), logs locais de `08/12 17:58–18:06 BRT` (`tests-output.log`, `coverage-output.log`, `eslint.log`, `diag-actions-cron.log`) e gates estáticos/canários executados ao vivo em modo somente leitura em `08/12/2026 20:35 BRT`.

### Atualização de Status dos Itens Abertos do Ciclo 4 (§24 e §25.3)

| Item do Ciclo 4 | Situação em 02/12 (§25.3) | Status atualizado em 08/12/2026 | Evidência na janela (01/12 20:31 → 08/12 20:31) |
|---|---|---|---|
| **1.** Cobertura de SQL fora de `lib/domain/` (`OC-17` / ADR-0047) | Resolvida (`4279296d`) | **Consolidada e encerrada (02–04/12)** | `schema-sources.test.js` expandido, `auth-refresh.db.test.js` + `admin-stats.db.test.js` aprovadas, `jest.config.db.js` ampliado (`de7bb418`), `check-db-suites-ran.js` e `Verify Zero Jest Console Noise` ativos em `test-db-coverage.yml` (`46b57bfc`, ADR-0049) e **`41/41` runs verdes** (`14/14` suítes, `118/118` testes em PostgreSQL 15). |
| **2.** Estabilidade de permissão do MCP `ai-memory` no Antigravity (`OC-19`) | Pendente (host/operador) | **Resolvida no acesso; evoluída para higiene de sessões/handoffs (`OC-29`)** | MCP `ai-memory` voltou a operar ao vivo no Antigravity (`04–08/12`, inclusive nesta auditoria `c59eb077`), permitindo leitura integral de `memory_briefing`, `memory_recent`, `memory_handoff_list`, páginas e observações. Surgiu novo problema operacional de `5` handoffs abertos obsoletos e `6/7` sessões `antigravity-cli` sem `session-end` (`OC-29`). |
| **3.** Snapshot remoto do CI pós-`a737937b` | Resolvida (`51232b2a`) | **Mantida atualizada (08/12)** | `logs/github-actions-snapshot.json` atualizado em `08/12 18:06:49 BRT` (`b8f9462f`, `0` falhas ativas; apenas o commit de `1` linha `e28677c1` ocorreu 6 min depois). |
| **4.** Go-live HTTPS Mercado Pago (`live_mode: true`) e Google Sign-In (`H1`/`H4`/`H6`) | Pendente (produção/operador) | **Evoluída no código; go-live externo permanece pendente** | ADRs `0051`–`0054` endureceram webhook, `PUT` parcial, expiração com cancelamento ativo, idempotência durável, retry `processing_error` e `mp:preflight` (`230bb2ad`, `e1eeb08f`, `ef24753f`, `3649a375`). Virada HTTPS oficial e itens Google `H1`/`H4`/`H6` continuam dependendo do operador em produção. |
| **5.** Decisões herdadas (`ML_ACCESS_TOKEN`, `"Em Desenvolvimento"`, `axe-core` + `cypress-axe`) | Pendente | **Permanece pendente** | Sem alteração nem pedido do dono; regra de proteção §8 do Site Público preservada. |
| **6.** Catálogo Zen (`tidepool-alpha-free`, `seaglass-alpha-free` e `ADR-0008`) | Pendente (upstream externo) | **Evoluída em 03/12; volatilidade persiste (`OC-28`)** | `beam-free` saiu do catálogo (`e5a32583`, 03/12) → `oracle` migrou para `mimo-v2.6-flash-free` e `small_model` para `hy4-flash-free`; `tidepool-alpha-free` seguiu indisponível (`1s`); `seaglass-alpha-free` mantido vetado por retenção/treino; subagente `oracle` (`33cdbdcb`) retornou `stop` vazio em `05/12`. |

---

## 3. Objetivo da Análise
Executar uma auditoria profunda, completa, criteriosa e baseada em evidências exclusivas dos últimos 7 dias sobre todo o fluxo de trabalho do **OpenCode** e do **Antigravity** no projeto Caminhar, avaliando as instruções em `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` e `docs/ARQUITETURA_SITE_PUBLICO.md`, o funcionamento real dos agentes (rotinas, etapas, falhas, prevenções e correções) e a integração entre as documentações, elaborando ao final um **Plano de Ação detalhado e revisado** para aprimoramento contínuo desses três arquivos de referência sem realizar nenhuma implementação nesta execução.

---

## 4. Fontes Consultadas e Evidências Disponíveis
1. **Referências estruturais e configurações de agentes (lidas integralmente):**
   - `/home/gus/projetos/Caminhar/AGENTS.md` (L1–278), `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (L1–417) e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (L1–200).
   - `docs/AGENTS_OPERACAO.md`, `CLAUDE.md`, `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/{orchestrator,explorer,designer,fixer,oracle}_append.md`.
   - `.github/workflows/{test-coverage,test-db-coverage}.yml`, `package.json`, `scripts/bench/ground-truth.js`, `scripts/maintenance/check-mp-production-readiness.js` e `docs/melhoria_agente.md` (Ciclos 1–4 preservados).
2. **Histórico Git estritamente dos últimos 7 dias (`42` commits cronológicos, de `02/12` a `08/12`):**
   - **02/12 (`8` commits):** `4279296d` (*ATT - Melhorias Agents*, fechamento Ciclo 4 + `schema-sources.test.js` + `auth-refresh`/`admin-stats.db.test.js`), `4368c67d` (*ATT - Oportunidades de melhoria*, compactação final `OP-14`–`OP-21`), `61808e18` (*ATT - Pequenos ajustes opcionais pós-commit*), `9d0d173a` / `d77686b2` / `51232b2a` / `90b7e1d9` (3 verificações de pendências já resolvidas em `§24` + snapshot CI), `835656d5` (*ATT - Quantidade de ocorrências identificadas*, `lib/api/rate-limit-keys.js` + `rate-limit-keys.test.js` + `diag:actions`).
   - **03/12 (`7` commits):** `9b0ea831` (*ATT - Melhorias Agentes e Skills*, bump `next 16.5.0`/`cypress 16.5.0`/`knip 6.50.0` + skills), `7d438033` (*ATT - Bench and OpenCode_Console*, recalibração `explorer` Next 16.5.0 + ADR-0048 `opencode_console`), `61e508c1` (*ATT - DOCS bench canary CI validation*), `e5a32583` (*ATT - Beach and Models FREE*, saída do `beam-free`, `oracle` → `mimo`, `small_model` → `hy4`), `8ab0c69d` (*ATT - Quantidade de problemas recorrentes: 2*, `check-jest-console-noise.js` + `Verify Zero Jest Console Noise` + k6 cadence), `de7bb418` (*ATT - Quantidade de oportunidades de melhoria: 7 novas oportunidades*, `check-db-suites-ran.js`, `summarize-npm-audit.js`, E2E real `5.14`, branches `5.16`), `a36c584e` (*ATT - Correções das Oportunidades de Melhorias*, `cache: 'no-cache'` nos 6 consumidores públicos + correção specs E2E `5.14`).
   - **04/12 (`7` commits):** `aac6b575` (*ATT - E2E Isolated (Cypress)*, `/*turbopackIgnore: true*/` em `upload-image.js` + recalibração bench), `46b57bfc` (*ATT - Coverage-DB - Console.Error*, ADR-0049 `dotenv quiet: true` + gate console noise em `test-db-coverage.yml` + serialização `admin-stats.db.test.js`), `cb450842` (*ATT - Coverage-DB ChangeLOG*), `6a459ce2` (*ATT - Pontos menores de atenção*, fechamento `retorno_da_semana.md`), `9451db21` (*ATT - Chrome for Testing*, ADR-0050), `a278f819` (*ATT - Melhorias Chrome for Testing*, fix Knip movendo guarda para `setupNodeEvents` + `cypress-config.test.js`), `455d818b` (*ATT - Docs Chrome for Testing*).
   - **05/12 (`5` commits):** `230bb2ad` (*ATT - Plano MP-DIAG-12 a MP-DIAG-18*, ADR-0051 + `AGENTS.md` §7.9), `4cf1db32` (*ATT - Rodada de testes de checkout/[id].js e minha-conta.js*, thresholds dedicados), `e1eeb08f` (ADR-0052 cancelamento ativo + ADR-0053 idempotência durável + migration `025`), `ad707ff9` (*ATT - Next Agent*, bloco `nextjs-agent-upgrade` em `AGENTS.md`), `ef24753f` (*ATT - Retry Mercado Pago transient processing_error on boleto/PIX*, ADR-0054).
   - **06/12 (`1` commit):** `3649a375` (*ATT - Record PIX order 34 expiration and cancellation evidence*).
   - **07/12 (`4` commits):** `a3a3e570` (*ATT - Delete DOCS Upgrade.*, remoção de 12 `docs/UPGRADE_*.md`), `d6f304db` (*ATT - Delete Registros DOCS Upgrade*, ADR-0055 limpeza de 78 referências em 18 arquivos), `1ef3e32b` (*ATT - 0056-single-source-of-seed-posts-and-warm-up-404-policy*), `3ca1303a` (*ATT - AH — decisões sobre /cypress*, ADR-0057 + remoção `cy.login()` + `home.cy.js` com fixtures).
   - **08/12 (`10` commits):** `37c4fb39` (*ATT - Cypress ajustes novos*, specs `music`/`video`/`dicas` + `post.cy.js`), `97b91ccc` (*ATT - Docs and ADR 35 e 58*), `f45b6586` (*ATT - Tree ADR 58*), `a66ae83c` (*ATT - Pendencia*), `ff03d38d` (*ATT - Minha Conta Data Hora*), `ccf4fe43` (*ATT - Minha Conta Data Hora Cancelamento e Pagamento*, migration `026` + ADR-0059), `0ef83d4c` / `bc01db1b` (atualizações pós-CI em `CHANGELOG.md`), `b8f9462f` (*ATT - Código de Rastreio*), `e28677c1` (*ATT - ChangeLOG Código de Rastreio.*).
3. **ADRs e documentação produzidos/atualizados na janela:**
   - `12` novos ADRs (`0048` a `0059`), 100% aderentes a `docs/adr/template.md` e indexados em `docs/adr/README.md`, mais adendos em `0008` (`03/12`) e `0035` (`08/12`), além de `CHANGELOG.md`, `docs/retorno_da_semana.md`, `docs/melhoria_mercadopago.md` e `docs/PLANO_ACAO_*.md`.
4. **MCP `ai-memory` (ativo ao vivo nesta sessão, escopo `workspace="pessoal"`, `project="caminhar"`):**
   - `memory_briefing`, `memory_recent`, `memory_handoff_list`, `memory_read_page` (`_lint/report.md`, `gotchas/{pendencia-de-relatorio-de-ciclo-pode-ja-estar-resolvida,cypress-config-importado-por-ferramentas-estaticas,postgres-42p18-parametro-reutilizado-varchar-case,zod-default-em-schema-partial-sobrescreve-put,stale-while-revalidate-browser-cache-public-apis}.md`, `procedures/docs-fonte-unica-sem-duplicacao.md`, `notes/{auditoria-semanal-2026-12-02-a-04,minha-conta-cancelamento-pagamento-2026-12-08,minha-conta-codigo-rastreio-2026-12-08}.md`, `sessions/{6a6a7ce4,91678b84,8980baee,1cdce4b9,dd529b10}.md`) e `memory_read_session_observations` dos `7` subagentes OpenCode (`3fe12c4e`, `b8d6e84c`, `8eccd1f5`, `6052b659`, `a528b220`, `dd529b10`, `33cdbdcb`).
   - Total estritamente na janela (excluindo a sessão atual `c59eb077`): **`29` sessões anteriores** (`22` `open-code` [`15` principais + `7` subagentes] e `7` `antigravity-cli`), **`8.286` observações**, **`39` páginas atualizadas**, **`0` warnings** em `_lint/report.md` (`23` achados `stale (info)`) e **`5` handoffs abertos**.
5. **Snapshot de CI e logs locais (`08/12/2026`):**
   - `logs/github-actions-snapshot.json` (`capturedAt: 08/12 18:06:49 BRT`, até `b8f9462f`): **`130` runs** na janela estrita (**`127` `success` = `97,7%`**, **`3` `failure` históricas resolvidas**, **`0` falhas ativas**): `Test Coverage Gate (banco real)` `41/41`, `E2E Isolated (Cypress)` `40/41` (falha `#219`), `Lint & Test Coverage Gate` `39/41` (falhas `#220` e `#231`), `Load Tests (k6)` `7/7` (`1` alerta de atraso `+23.6h` sobre `04:17 UTC`).
   - `logs/tests-output.log` (`08/12 17:58 BRT`, `b8f9462f`): `268 passed, 14 skipped (282 total)` suítes | `2.484 passed, 118 skipped (2.602 total)` testes | `6/6` snapshots (`exit_code=0`).
   - `logs/coverage-output.log` (`08/12 18:00 BRT`, `b8f9462f`): cobertura global **`97,30% Stmts/Lines | 89,26% Branch | 96,94% Funcs`**, `0` ruídos de console (`exit_code=0`).
   - `logs/eslint.log` (`08/12 18:06 BRT`, `b8f9462f`): `0` erros/avisos (`exit_code=0`).
6. **Confronto direto no código-fonte e execução ao vivo de gates somente leitura (`08/12/2026 20:35 BRT`):**
   - Confronto linha a linha em `lib/api/rate-limit-keys.js`, `lib/domain/orders.js`, `pages/minha-conta.js`, `components/Admin/AdminSales.js`, `components/Features/{Products/ProductList,Blog/BlogSection,Video/VideoGallery,Music/MusicGallery,Testimonials/index}.js`, `pages/index.js` e `scripts/maintenance/check-mp-production-readiness.js`.
   - Varredura programática de tamanhos, linhas longas, links Markdown (`0` quebrados nos 3 arquivos) e termos obsoletos.
   - `npm run lint` (`0`), `npm run lint:chars` (`0` em `860` arquivos), `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`, `0`), `npm run security:check-sql` (`0` em `282` arquivos), `npm run security:check-credentials` (`0` em `119` arquivos), `npm run models:check` (`EXIT=2`, `status: NÃO VERIFICADO`, `spawnSync opencode ENOENT`, preset local `zen` sintaticamente válido com `6` modelos e `1` reserva), e `13/13` suítes Jest de canário/higiene/workflows (`107/107` testes aprovados).

---

## 5. Limitações Encontradas Durante a Investigação
1. **Catálogo vivo do OpenCode não verificável fora do host (`EXIT=2`):** no ambiente do Antigravity, `npm run models:check` retorna `status: NÃO VERIFICADO` (`spawnSync opencode ENOENT`); a última checagem viva (`EXIT=0`) consta na sessão OpenCode `6a6a7ce4` / `ADR-0008` §03/12 (após migrar `oracle` → `mimo` e `small_model` → `hy4`).
2. **Atribuição parcial de commits manuais/rápidos sem sessão registrada (`NÃO DETERMINADO`):** embora o `ai-memory` tenha permitido atribuir com evidência quase todo o trabalho da semana entre `open-code` (`22` sessões) e `antigravity-cli` (`7` sessões), todos os `42` commits carregam autor Git único (`caminhar`). Commits pontuais sem sessão associada explícita (ex.: `9b0ea831`, `a3a3e570`, `ad707ff9`) permanecem `NÃO DETERMINADO` quanto a terem sido disparados por agente ou diretamente pelo operador.
3. **Ausência de acesso de rede no sandbox para consultar o commit final `e28677c1`:** o snapshot `logs/github-actions-snapshot.json` foi gerado em `08/12 18:06:49 BRT` (cobrindo `b8f9462f` e `130` runs da janela); o commit `e28677c1` (`1` linha em `CHANGELOG.md`, `18:12:32 BRT`) ocorreu 6 minutos depois e seu resultado remoto ainda não consta no snapshot.
4. **Ausência de daemon Docker no sandbox local e proteção de `.env*`:** as `14` suítes `*.db.test.js` (`118` testes) operam em `auto-skip` no sandbox (plenamente compensadas por `41/41` runs verdes do `Test Coverage Gate (banco real)` no CI até `b8f9462f`), e arquivos `.env*` não foram lidos (`AGENTS.md` §6).
5. **Memória tratada como evidência histórica não confiável:** todas as afirmações recuperadas do `ai-memory` foram cruzadas contra Git, ADRs, código-fonte e logs antes de entrar neste diagnóstico (`AGENTS.md` §3).

---

## 6. Compreensão da Estrutura Atual dos Agentes
- **`AGENTS.md` como constituição operacional única:** carregado por OpenCode (`oh-my-opencode-slim`), Antigravity e Claude Code (via `CLAUDE.md` `@AGENTS.md`). Em `101` linhas próprias (seguidas por **3** blocos gerenciados: `ai-memory`, `nextjs-agent-rules` e o recém-adicionado `nextjs-agent-upgrade` de `ad707ff9`), concentra mapa de consulta (`§0.1`), governança documental (`§0.2`), passo a passo (`§0.3`), idioma (`§1`), papéis (`§2`), memória/ADRs (`§3`), design (`§4`), checklist front-end (`§5`), segurança/padrão de rotas (`§6`) e Definição de Pronto (`§7.1`–`§7.9`).
- **OpenCode (`oh-my-opencode-slim`):** opera no `preset: "zen"` atualizado em `03/12` (`orchestrator`: `deepseek-v4.1-flash-free` + reserva `nemotron-3.5-super-vl-free`; `oracle`: `mimo-v2.6-flash-free`; `explorer`: `hy4-flash-free`; `designer`: `big-pickle`; `fixer`: `iceman-free`; `small_model`: `hy4-flash-free`), com MCP `opencode_console` liberado em modo estritamente leitura para o `orchestrator` (`ADR-0048`) e anexos `.opencode/oh-my-opencode-slim/*_append.md` alinhados a `AGENTS.md`. Nesta semana, **delegou ativamente subagentes em sessões reais** (`7` execuções capturadas em `ai-memory`).
- **Antigravity:** executa o ciclo completo sequencialmente (`planejamento/memória → design → implementação → revisão`, `AGENTS.md` §2), usando `frontend-checklist-global` + `design-system/MASTER.md` (§5) e, nesta semana, operou com o MCP `ai-memory` plenamente funcional e executou validações locais de `test:db:container` e `test:e2e:isolated` (Chrome for Testing) antes do push.
- **Acionamento das documentações complementares:** `AGENTS.md` §0.1 aciona `ARQUITETURA_SITE_PUBLICO.md` para área pública, `ARQUITETURA_SITE_PRIVADO.md` para `/admin` e ambos para mudanças cruzadas (`components/UI/`, `pages/styles/`, Produtos/Vendas/Contas e rotas compartilhadas). Decisões oficiais vão para `docs/adr/` e entregas para `CHANGELOG.md`.

---

## 7. Diagnóstico do `AGENTS.md`
- **Pontos Fortes (preservar):**
  - Mantém-se compacto (`101` linhas próprias, `29.020` bytes, leitura única sem truncamento) e com `0` links quebrados.
  - As melhorias do Ciclo 4 (`OP-14`–`OP-21`) produziram efeito imediato: zero falhas por ESLint/`lint:chars` no CI durante os 7 dias, zero IDs crus de CI nas duas arquiteturas, uso sistemático de `/var/tmp` na bateria do `oracle` (`03/12`) e captura preventiva de `42P18` via `test:db:container` (`08/12`).
- **Fragilidades, Duplicações e Lacunas Verificadas (evidências dos últimos 7 dias):**
  1. **Duplicação, miscelânea e comando inadequado em `§7.9` × `§7.1` × `§0.3.5` (`OC-22`, `OC-25`, `OC-26`):** `§7.9` (criado em `230bb2ad`) repete a regra de varredura horizontal de `§0.3.5`, mistura ao final uma regra global sobre bump de dependências e `cypress.config.js`/`next.config.js` (que pertence a `§7.1`, onde o canário `bench-ground-truth.test.js` e as configs já vivem) e ordena rodar **`mp:preflight`** após mudar `cypress.config.js` ou fazer bump genérico — mas `scripts/maintenance/check-mp-production-readiness.js` valida prontidão HTTPS de produção do Mercado Pago (`APP_USR-`, `SITE_URL` HTTPS), gerando erro falso fora do contexto de pagamento! Além disso, `§7.1` não avisa que bump de `next` quebra `bench-ground-truth.test.js` (`node_modules/next/dist/docs/`, CI `#220`) nem que `cypress.config.js` é importado estaticamente pelo Knip sem navegador instalado (CI `#231`, guarda em `setupNodeEvents`).
  2. **Gates bloqueantes de `test-db-coverage.yml` e `rate-limit-keys.test.js` ausentes de `§7.8` e `§6` (`OC-24`, `OC-30`):** `§7.8` cita apenas `.github/workflows/test-coverage.yml` e o arquivo de CI `coverage-output.txt` (sem mencionar `logs/coverage-output.log` local), omitindo os dois novos gates bloqueantes de **`.github/workflows/test-db-coverage.yml`**: `Verify DB Suites Actually Ran` (`check-db-suites-ran.js`, `0` skipped) e `Verify Zero Jest Console Noise` (ADR-0049, `46b57bfc`) + a guarda `console-no-global-assignment.test.js` (agora bloqueando `console.warn`). Em `§6`, `checkRateLimit` ainda não referencia `lib/api/rate-limit-keys.js` / `rate-limit-keys.test.js` (`835656d5`). Em `§7.1`, a justificativa de `test:db:container` cita apenas "colunas existem", subestimando inferência de tipos (`42P18`) e índices/constraints (`23505`).
  3. **Lacunas procedimentais em `§0.2.5`, `§0.3.3–4` e `§3`/`§7.6` (`OC-21`, `OC-27`, `OC-29`):** faltam três regras curtas provadas por incidentes da semana: (a) ao remover documento/artefato de referência, varrer e limpar/realocar ponteiros ativos em código, testes e docs correntes no mesmo passo (ADR-0055, `a3a3e570` → `78` referências mortas); (b) antes de executar pendência de `docs/melhoria_*.md` ou `docs/PENDENCIAS_*.md`, conferir tabelas posteriores de status (`§25`) e `git log` (3 pendências fantasma em `02/12`); (c) não abrir/deixar handoffs para entregas já concluídas nem gravar trabalho de outro repositório sob `pessoal/caminhar` (`5` handoffs abertos obsoletos em `08/12`).
  4. **Micro-desalinhamentos factuais no cabeçalho e em `§2` (`OC-30`):** linha 4 cita `(ai-memory, clonedeps)` em vez dos 3 blocos reais do arquivo (`ai-memory`, `nextjs-agent-rules` e o novo `nextjs-agent-upgrade` de `ad707ff9`), e `§2` L57 lista 5 recursos de `docs/AGENTS_OPERACAO.md` omitindo `frontend-checklist` e `opencode_console` (ADR-0048).

---

## 8. Diagnóstico da Arquitetura do Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md`)
- **Pontos Fortes (preservar):**
  - **Zero contradições diretas com o código-fonte e zero links quebrados:** as 11 abas, ordem, barra lateral recolhível (`72px`/`260px` + drawer `≤ 1024px`), subabas, mapa de permissões (§6), ADRs `0051`/`0052` em §4.8 e regras de proteção §9 conferem integralmente com o código atual, e há `0` IDs crus de CI duplicados.
- **Fragilidades, Redundâncias e Lacunas Verificadas:**
  1. **Persistência de truncamento acima de `46.080` bytes (`OC-30`):** com **`63.492` bytes** (`417` linhas), o arquivo cresceu `+1.039` bytes desde a compactação do Ciclo 4 (`62.453` B) e **continua truncando na L282 (meio de §5.2)** na primeira chamada de `read_file` — escondendo **§5.3 (Auditoria), §6 (Mapa de permissões), §7, §8 e toda a §9 (Regras de Proteção)**. O peso concentra-se em `§4` (`23.891` B, com `L243` de `1.095` chars e `L244`/`L245` > `920` chars repetindo detalhes do checkout público) e `§8` (`8.528` B dedicados a **25 itens todos já encerrados/resolvidos**, nenhum aberto, mais repetição da regra de quantidade ilimitada/rascunho entre §3.1 e §7).
  2. **Duas omissões operacionais pós-02/12 (`OC-30`):**
     - **§5.1 Rate Limiting (L268–270):** não registra a centralização em `lib/api/rate-limit-keys.js` (`45` prefixos reais, `api:admin:backup:`, `api:public:posts:{list,search}:`, normalização `::ffff:` na whitelist, preservação IPv6 e guarda `rate-limit-keys.test.js` de `835656d5`).
     - **§4.8 Gestão de Vendas (L243–248):** não registra que as transições de andamento disparadas pelo painel (`updateAdminOrder` e `expireAbandonedOrders` em `lib/domain/orders.js`) agora gravam e preservam os timestamps dedicados `paid_at` e `cancelled_at` em `orders` (migration `026`, ADR-0059, `ccf4fe43`), exibidos ao comprador em `/minha-conta` e preservados em edições de rastreio.

---

## 9. Diagnóstico da Arquitetura do Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md`)
- **Pontos Fortes (preservar):**
  - **Excelente compactação e paridade 1:1 com o código-fonte:** permanece em **`36.964` bytes** (`200` linhas — leitura única integral até `§8 Regras de Proteção` sem truncamento!), `0` links quebrados, `0` IDs crus de CI e sincronizado até `2026-12-08` incluindo ADRs `0051`–`0054`, ADR-0059 (`paid_at`/`cancelled_at` em `/minha-conta`) e `resolveTrackingCodeDisplay` (`b8f9462f`).
- **Fragilidades e Lacunas Pontuais Verificadas:**
  1. **Omissão do contrato `{ cache: 'no-cache' }` nos 6 consumidores públicos client-side (`OC-23`, `OC-30`):** após a falha de `E2E Isolated #219` (`a36c584e`), todos os 6 consumidores (`BlogSection`, `MusicGallery`, `VideoGallery`, `ProductList`, `Testimonials` e `pages/index.js`) passaram a usar `{ cache: 'no-cache' }` para evitar que o cache HTTP privado do navegador (`stale-while-revalidate`) devolva JSON antigo logo após mutações no `/admin` sem alterar os headers de CDN. Sem registro explícito em §1/§6, uma futura refatoração pode remover a opção e reintroduzir o defeito.
  2. **Reincidência localizada de 4 linhas acima de `1.000` caracteres (`OC-30`):** `L126` (`1.030`), `L127` (`1.167`), `L128` (`1.095`) e `L146` (`1.206`) cresceram nos acréscimos de 05/12 e 08/12 e ganham legibilidade com divisão simples em sub-bullets curtos (mantendo o arquivo `< 39 KB`). *(Opcional em §1 L20: anotar `Cypress (E2E — Chrome for Testing, ADR-0050)`.)*

---

## 10. Análise da Integração entre as Documentações
- **O que funciona bem e deve ser preservado:**
  - Separação nítida de responsabilidades: processo em `AGENTS.md`, contrato privado em `ARQUITETURA_SITE_PRIVADO.md`, contrato público em `ARQUITETURA_SITE_PUBLICO.md`, decisões em `docs/adr/` (`12/12` ADRs novos 100% conformes), entregas em `CHANGELOG.md` e operação do slim em `docs/AGENTS_OPERACAO.md` (`0` deriva nos 5 `*_append.md`).
  - A regra anti-inchaço do Ciclo 4 (`AGENTS.md` §0.2.5) funcionou de forma comprovada: nenhum dos `42` commits da semana voltou a injetar Run IDs de CI nas duas arquiteturas.
- **Desalinhamentos e pontos de atrito identificados:**
  1. **Acúmulo aditivo sem consolidação em `AGENTS.md` §7:** o `§7.9` foi anexado diretamente ao fim da lista durante o Ciclo 3 do Mercado Pago (`230bb2ad`) repetindo parte de `§0.3.5` e absorvendo regras de `§7.1` (`cypress.config.js`, bump de deps) acopladas a `mp:preflight`.
  2. **Assimetria de peso entre as duas arquiteturas:** `ARQUITETURA_SITE_PUBLICO.md` cabe folgado em `36,9 KB` (1 leitura), mas `ARQUITETURA_SITE_PRIVADO.md` (`63,5 KB`) ainda força 2 leituras e oculta `§9` na primeira chamada, principalmente por manter `§8` extenso (`8,5 KB`) com 25 itens históricos já fechados.
  3. **Fluxo entre `docs/melhoria_*.md`, `CHANGELOG.md` e `logs/github-actions-snapshot.json`:** falta de ponteiros inline em snapshots antigos gerou `3` acionamentos de pendências fantasma (`OC-21`), e a prática de abrir commits exclusivos para colar Run IDs no `CHANGELOG.md` respondeu por `12/42` commits (`28,6%`), multiplicando runs redundantes de CI (`OC-31`).

---

## 11. Diagnóstico do Fluxo Operacional do OpenCode
> *Base factual verificada via MCP `ai-memory` (`22` sessões `open-code`: `15` principais + `7` subagentes), Git, ADRs (`0008`, `0048`–`0058`) e configs versionadas.*

- **Pontos Fortes Comprovados:**
  - **Delegação real a subagentes funcionando em produção:** o `orchestrator` delegou `7` tarefas reais de investigação e revisão somente leitura (`explorer` `3fe12c4e`; revisões `oracle` `b8d6e84c`, `8eccd1f5`, `6052b659`, `a528b220`, `dd529b10` e `33cdbdcb`), com destaque para a migração Chrome for Testing (`8980baee`, ciclo completo auditoria → revisão de plano → revisão final → revisão da correção) e a revisão de `229` observações do Ciclo 3 do Mercado Pago (`dd529b10`, 0 edições indevidas).
  - **Disciplina metodológica em incidentes e governança:** entregou ADRs `0048`–`0058`, liberou `opencode_console` em modo estritamente leitura com `5` denies explícitos pós-wildcard (`7d438033`), conduziu bateria limpa do `oracle` em `/var/tmp/bench-oracle-2026-12-03` (`e5a32583`), interceptou as 3 pendências fantasma sem reexecutar trabalho concluído (`40271290`, `b2cd7f89`, `28e3a3d7`) e converteu todas as falhas da semana em testes permanentes (`cypress-config.test.js`, `test-db-coverage-guard.test.js`, `seed-posts*`, `warm-routes-policy.js`).
  - **Encerramento limpo na maioria das sessões:** `18/22` sessões `open-code` finalizaram com `ended: true`.
- **Dificuldades e Fragilidades Observadas na Janela:**
  1. **Volatilidade de catálogo e retorno vazio do novo `oracle` (`OC-28`):** saída do `beam-free` (`03/12`), `tidepool-alpha-free` morto no upstream (`1s`) e subagente `33cdbdcb` (`05/12 17:38 BRT`, `mimo-v2.6-flash-free`) encerrando em `7,5 s` com `stop` de corpo vazio (`""`) após ler 5 arquivos, sem entregar o parecer técnico solicitado.
  2. **Escapes até o CI em cenários fora do estado local (`OC-25`):** mesmo com 3 revisões de subagente na migração do Chrome for Testing (`8980baee`), o `throw` no import de `cypress.config.js` só quebrou no CI (`#231`, `knip` sem `.cache/chrome-for-testing`), corrigido em seguida (`a278f819`) com `cypress-config.test.js`.
  3. **Higiene de escopo e fechamento de handoffs (`OC-29`):** `4` sessões mais recentes (`1cdce4b9`, `87122041`, `91678b84`, `536fd247`) ficaram `ended: false`; o handoff de `87122041` permaneceu aberto após commit `97b91ccc`; e `536fd247` (`08/12 20:18 BRT`) rodou tarefa externa (`ai-memory-web`) a partir de `cwd: /home/gus/projetos/Caminhar`, criando handoff alheio no projeto Caminhar.

---

## 12. Diagnóstico do Fluxo Operacional do Antigravity
> *Base factual verificada via MCP `ai-memory` (`7` sessões `antigravity-cli` anteriores na janela: `d07e7800`, `be8acc89`, `ef62e5d6`, `27491f5b`, `50db3362`, `5a6eb218`, `9db1d591` + auditoria atual `c59eb077`), Git, ADRs e logs locais.*

- **Pontos Fortes Comprovados:**
  - **Recuperação integral do MCP `ai-memory` e execução ponta a ponta com rigor:** conduziu o fechamento do Ciclo 4 (`4279296d`, `4368c67d`, `61808e18`), a auditoria semanal `retorno_da_semana.md` (`835656d5` → `6a459ce2`, incluindo `rate-limit-keys.js`, `check-jest-console-noise.js`, `check-db-suites-ran.js`, `summarize-npm-audit.js` e elevação da cobertura global para `97,30%`), a auditoria Mercado Pago Ciclo 3 (`27491f5b`) e as 3 entregas full-stack de `/minha-conta` em `08/12` (`ff03d38d`, `ccf4fe43` + ADR-0059, `b8f9462f`) com 100% de aprovação direta nos 3 workflows do CI.
  - **Validação preventiva em banco real e 4 viewports antes do commit:** na sessão `50db3362` (`ccf4fe43`), rodar `npm run test:db:container` localmente interceptou o erro `42P18` do PostgreSQL antes do push (`gotchas/postgres-42p18-parametro-reutilizado-varchar-case.md`), e todas as entregas de UI de `08/12` validaram `design_responsive_a11y.cy.js` nos 4 viewports (`375/768/1024/1440`) via `npm run test:e2e:isolated` com Chrome for Testing 158.
- **Dificuldades e Fragilidades Observadas na Janela:**
  1. **Quebra de E2E real no primeiro push de `5.14` (`OC-23`):** em `ef62e5d6`, `de7bb418` quebrou `E2E Isolated #219` (`47217040670`) porque os 2 novos specs reais expuseram o cache privado `stale-while-revalidate` do navegador e armadilhas de seletor/toast em `toggleField` (corrigido em 44 minutos no `a36c584e`, `#220`).
  2. **Sessões `antigravity-cli` não encerram `session-end` e acumulam handoffs automáticos obsoletos (`OC-29`):** `6` de `7` sessões `antigravity-cli` na janela ficaram com `ended: false` (`d07e7800`, `ef62e5d6`, `27491f5b`, `50db3362`, `5a6eb218`, `9db1d591`), e as 3 sessões de `08/12` deixaram `3` handoffs abertos com `"Continue from last request: Registre o AI-MEMORY e encerre a sessão"` após trabalho já commitado — levando o hook `SessionStart` desta sessão a injetar um handoff superado (`0ef83d4c`) em vez do `HEAD` real (`e28677c1`).
  3. **Micro-commits pós-CI em `CHANGELOG.md` (`OC-31`):** em `08/12`, as 3 entregas de `/minha-conta` geraram 3 commits adicionais exclusivos de 1–2 linhas em `CHANGELOG.md` (`0ef83d4c`, `bc01db1b`, `e28677c1`), disparando 9 runs completos extras de CI.

---

## 13. Erros e Ocorrências Identificados (Últimos 7 Dias)

| ID | Tipo | Data / Evidência | Ocorrência | Origem / Causa Raiz | Status em 08/12 |
|---|---|---|---|---|---|
| **OC-21** | Nova | 02/12 (`9d0d173a`, `d77686b2`, `90b7e1d9`; `open-code` `40271290`/`b2cd7f89`/`28e3a3d7`) | `3` acionamentos no mesmo dia de "pendências fantasma" listadas no snapshot `§24` do Ciclo 3 de `docs/melhoria_agente.md`, todas já resolvidas em `§25.4`/Git. | Snapshot `§24` sem ponteiro inline + ausência de instrução em `AGENTS.md` §0.3 para conferir `§25` e `git log` antes de planejar item de `docs/melhoria_*.md`. | **Resolvida nos 3 itens**; lacuna preventiva em `AGENTS.md` (`OP-25`) |
| **OC-22** | Recorrência | 03/12 (`9b0ea831` → CI `#220` / `47090891033` `failure` → `7d438033` / `#221`) | Bump de `next` (`16.4.6 → 16.5.0`) quebrou `bench-ground-truth.test.js` (`explorer está calibrado contra o disco`, 4 erros) por reorganização de `node_modules/next/dist/docs/`. | `AGENTS.md` §7.1 não listava upgrade de `next` (`node_modules/next/dist/docs/`) nos alvos do canário, e o bump foi pushado sem rodar `bench-ground-truth.test.js`. | **Resolvida no código/bench**; instrução mal alocada em `§7.9` (`OP-22`) |
| **OC-23** | Nova | 03/12 (`de7bb418` → CI `#219` / `47217040670` `failure` → `a36c584e` / `#220`; `antigravity-cli` `ef62e5d6`) | Falha dos 2 novos specs E2E reais (`5.14`): navegador serviu JSON stale de `/api/dicas` via `stale-while-revalidate` após mutação no `/admin` + corrida em `toggleField` otimista + colisão de `cy.contains` com `<option>`. | Cache HTTP privado do navegador sob `stale-while-revalidate` sem `{ cache: 'no-cache' }` nos 6 consumidores públicos e falta de espera por toast pós-servidor no spec. | **Resolvida no código**; contrato `no-cache` ausente do Site Público (`OP-27`) |
| **OC-24** | Nova | 04/12 (`46b57bfc`, ADR-0049; `open-code` `dcb6900b`) | Job `coverage-db` (`test-db-coverage.yml`) passou verde no run `47260464931` emitindo `console.error` do `dotenv@18.0.10` (`injected env`) e `DeprecationWarning` do `pg` por queries concorrentes no mesmo cliente em `admin-stats.db.test.js`. | `test-db-coverage.yml` não possuía o step `Verify Zero Jest Console Noise` (presente só em `test-coverage.yml`), e `load-env.js` não passava `{ quiet: true }`. | **Resolvida no código/CI**; `AGENTS.md` §7.8 omite gates de `test-db-coverage.yml` (`OP-23`) |
| **OC-25** | Nova | 04/12 (`9451db21` → CI `#231` / `47443609083` `failure` → `a278f819` / `#232`; `open-code` `8980baee`) | `npm run knip` falhou com exit 2 no job `coverage-report` após migração para Chrome for Testing porque `cypress.config.js` lançava erro no import quando `.cache/chrome-for-testing` não existia. | Plugin Cypress do Knip importa `cypress.config.js` sem instalar navegador; validação local rodou apenas com `.cache` presente, sem testar estado sem binário. | **Resolvida no código** (`setupNodeEvents` + `cypress-config.test.js`); regra em `AGENTS.md` §7.9 mal alocada (`OP-22`) |
| **OC-26** | Nova | 05/12 (`230bb2ad`, `MP-DIAG-13`, ADR-0051; `antigravity-cli` `27491f5b` / `open-code` `3d75306d`) | `.default('free')` mantido em `.partial()` do Zod em `internal-products.js` sobrescrevia `shipping_type` em todo `PUT` parcial (inclusive toggle Rascunho/Publicado), mascarado por `expect.objectContaining`. O ajuste criou `AGENTS.md` §7.9 duplicando §0.3.5 e exigindo `mp:preflight` fora de contexto. | Semântica `.default()` + `.partial()` do Zod + teste frouxo; redação aditiva em `AGENTS.md` §7.9 misturou regras de Mercado Pago com `cypress.config.js` e bump de deps. | **Resolvida no código**; `AGENTS.md` §7.1/§7.9 precisa consolidação (`OP-22`) |
| **OC-27** | Nova | 07/12 (`a3a3e570` → `d6f304db`, ADR-0055; `open-code` `91678b84`) | Remoção em massa de `12` arquivos `docs/UPGRADE_*.md` (`24.684` linhas) sem varredura prévia nem ADR/CHANGELOG deixou `78` referências mortas em `18` arquivos (incluindo `scripts/bench/copia.js` e `bench-copia.test.js`) e itens `AG`/`AH` órfãos. | Ausência de regra em `AGENTS.md` §0.2.5 exigindo varredura e limpeza/realocação de referências ativas no mesmo passo ao remover documentos. | **Resolvida no código/ADR-0055**; regra preventiva ausente em `AGENTS.md` (`OP-25`) |
| **OC-28** | Recorrência | 03/12 e 05/12 (`e5a32583`, ADR-0008 §03/12; `open-code` `6a6a7ce4` e subagente `33cdbdcb`) | `beam-free` saiu do catálogo Zen quebrando `oracle` e `small_model`; `tidepool-alpha-free` seguiu indisponível no upstream (`1s`); em `05/12`, o novo `oracle` (`mimo-v2.6-flash-free`) retornou `stop` com corpo vazio (`""`) em `7,5 s` após ler 5 arquivos. | Rotatividade e volatilidade do provedor gratuito OpenCode Zen (risco já anotado para o `mimo` em `.opencode/oh-my-opencode-slim.json`). | **Mitigada na troca de 03/12**; volatilidade externa sob monitoramento (§24) |
| **OC-29** | Recorrência evoluída | 02–08/12 (`ai-memory` `memory_briefing` & `memory_handoff_list`) | `5` handoffs abertos obsoletos acumulados (`3` auto-gerados de sessões `antigravity-cli` já commitadas, `1` manual do `open-code` já commitado e `1` de tarefa externa `ai-memory-web` rodada no `cwd` do Caminhar); `6/7` sessões `antigravity-cli` sem `session-end` (`ended: false`), injetando handoff defasado (`0ef83d4c`) no `SessionStart`. | Falta de limpeza/fechamento de handoffs concluídos, comportamento do hook `antigravity-cli` ao encerrar sessão e execução de tarefa de outro repo dentro do `cwd` do Caminhar. | **Ativa** (`OP-25` + higiene operacional em §24) |
| **OC-30** | Recorrência parcial | 02–08/12 (`AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md`, `ARQUITETURA_SITE_PUBLICO.md`) | `ARQUITETURA_SITE_PRIVADO.md` segue em `63.492` B (> `46.080` B, truncando L282 antes de §5.3–§9) e omite `lib/api/rate-limit-keys.js` (§5.1) e `paid_at`/`cancelled_at` (§4.8); `ARQUITETURA_SITE_PUBLICO.md` omite `cache: 'no-cache'` e tem 4 linhas > `1.000` chars (`L126–128`, `L146`); `AGENTS.md` L4 cita `clonedeps` e omite `nextjs-agent-rules`/`nextjs-agent-upgrade`, §2 L57 omite `frontend-checklist`/`opencode_console`, e §6 omite `rate-limit-keys.test.js`. | Evolução intensa da semana (`42` commits) sem nova passada de compactação em §8 Privado e pequenos descompassos de atualização documental. | **Ativa** (`OP-23`, `OP-24`, `OP-26`, `OP-27`, `OP-28`) |
| **OC-31** | Nova | 02–08/12 (`12/42` commits + `ccf4fe43` `42P18`) | (a) `12` de `42` commits (`28,6%`) foram micro-commits de `1–5` linhas apenas para anotar Run IDs no `CHANGELOG.md` ou atualizar `tree.txt`, disparando `~36` runs redundantes de CI; (b) em `ccf4fe43`, erro PostgreSQL `42P18` (`$N` reutilizado em `VARCHAR` e `CASE`) foi capturado antes do commit graças a `npm run test:db:container`. | Interpretação literal de registrar Run IDs em `CHANGELOG.md` via novo commit após push (em vez de manter no snapshot local ou consolidar no próximo commit); limitação intrínseca de mocks Jest em tipos SQL. | **Ativa (eficiência de commits)** (`OP-29` opcional; lição `42P18` em `OP-23`) |

---

## 14. Rotinas e Procedimentos que Estão Funcionando Corretamente
1. **Crescimento consistente da suíte de testes e cobertura:** evoluiu de `256` suítes / `2.360` testes (`96,44%` Lines, `88,01%` Branch em `01/12`) para **`268` suítes passed + `14` DB (`282` total) / `2.484` testes passed + `118` DB (`2.602` total)** e **`97,30%` Stmts/Lines | `89,26%` Branch | `96,94%` Funcs**, com `0` ruídos de console e pisos dedicados em `pages/checkout/[id].js` e `pages/minha-conta.js`.
2. **Estabilidade de 97,7% no GitHub Actions em volume recorde:** **`127/130` runs com `success`** na janela (`41/41` em `Test Coverage Gate (banco real)`, `40/41` em `E2E Isolated (Cypress)` já sobre Chrome for Testing 158, `39/41` em `Lint & Test Coverage Gate` e `7/7` em `Load Tests (k6)`), com todas as `3` falhas corrigidas no mesmo dia e **`0` falhas ativas**.
3. **Zero falhas nos gates estáticos ao vivo (`08/12 20:35 BRT`):** `lint`, `lint:chars` (`860` arquivos), `knip` (`0` issues), `lint:workflows` (`actionlint 1.7.12`), `security:check-sql` (`282` arquivos), `security:check-credentials` (`119` arquivos) e `13/13` suítes canário/higiene/workflows (`107/107` testes) 100% verdes.
4. **Governança exemplar de ADRs (`12` novos ADRs `0048`–`0059`):** 100% aderentes a `docs/adr/template.md` e indexados em `docs/adr/README.md`, sem duplicar o rol de alternativas na wiki do `ai-memory`.
5. **Eficácia comprovada da regra anti-inchaço e do `test:db:container`:** `ARQUITETURA_SITE_PUBLICO.md` manteve-se em `36.964` bytes (leitura única integral), zero IDs crus de CI voltaram a poluir as arquiteturas, e `npm run test:db:container` impediu que o erro PostgreSQL `42P18` chegasse ao commit `ccf4fe43`.
6. **Delegação multi-agente real no OpenCode e cooperação entre os dois agentes:** OpenCode orquestrou `7` subagentes read-only (`explorer`/`oracle`) com `0` edições indevidas; Antigravity entregou auditorias completas e features full-stack com validação de 4 viewports em Chrome for Testing; a wiki do `ai-memory` manteve `0` warnings em `_lint/report.md`.
7. **Zero contradições de negócio e zero links quebrados** nos 3 arquivos de referência (`AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md`, `ARQUITETURA_SITE_PUBLICO.md`) e nos 5 anexos `*_append.md`.

---

## 15. Mecanismos de Prevenção e Correção Existentes
- **Mecanismos consolidados e reforçados nesta semana:**
  - **Gates automatizados de CI e higiene:** `check-jest-console-noise.js` (`Verify Zero Jest Console Noise`) agora ativo tanto em `test-coverage.yml` quanto em `test-db-coverage.yml` (ADR-0049); `check-db-suites-ran.js` (`Verify DB Suites Actually Ran`, fail-closed contra skip parcial/total); `summarize-npm-audit.js` no `$GITHUB_STEP_SUMMARY`; `console-no-global-assignment.test.js` cobrindo `console.error` e `console.warn`; `rate-limit-keys.test.js` travando `45` prefixos reais em `lib/api/rate-limit-keys.js`; `cypress-config.test.js` garantindo import sem binário; `bench-ground-truth.test.js` (`16` testes) e `schema-sources.test.js` (cobrindo `lib/domain/`, `lib/auth/`, `lib/api/`, `pages/api/`).
  - **Migração de E2E e cobertura real sem mocks:** Chrome for Testing 158 (`ADR-0050`), specs E2E reais (`admin_public_sync.cy.js`, `customer_products_real.cy.js`), specs de listagens públicas por fixture (`ADR-0058`) e fonte única `seed-posts-data.js` + `warm-routes-policy.js` (`ADR-0056`).
  - **Resiliência Mercado Pago e banco real:** cancelamento ativo fail-closed na expiração (`ADR-0052`), idempotência durável `ux_orders_customer_idempotency_key` (`ADR-0053`), retry único de `processing_error` em PIX/boleto (`ADR-0054`) e timestamps dedicados `paid_at`/`cancelled_at` (`ADR-0059`).
  - **Segurança do OpenCode:** MCP `opencode_console` read-only com 5 denies explícitos (`ADR-0048`) e preflight `npm run models:check` + bench isolado em `/var/tmp`.
- **Lacunas preventivas identificadas (o que ainda escapou ou precisa ajuste nos 3 documentos):**
  1. `AGENTS.md` §7.9 fragmentado/duplicado com §0.3.5 e §7.1, exigindo `mp:preflight` fora de contexto e sem explicitar `next` docs nem top-level import de `cypress.config.js` (`OC-22`, `OC-25`, `OC-26`).
  2. `AGENTS.md` §7.8 omitindo os 2 gates bloqueantes de `test-db-coverage.yml` e §6 omitindo `lib/api/rate-limit-keys.js` (`OC-24`, `OC-30`).
  3. Ausência de guardrails em `AGENTS.md` para pendências fantasma em `docs/melhoria_*.md`, varredura de referências na remoção de docs e higiene de handoffs/escopo no `ai-memory` (`OC-21`, `OC-27`, `OC-29`).
  4. Truncamento persistente de `ARQUITETURA_SITE_PRIVADO.md` (`63,5 KB` > `46 KB`) ocultando §5.3–§9 na primeira leitura (`OC-30`) e omissão de `cache: 'no-cache'` em `ARQUITETURA_SITE_PUBLICO.md` (`OC-23`).

---

## 16. Oportunidades de Melhoria Identificadas

| ID | Categoria | Descrição Resumida | Arquivo(s) Envolvido(s) | Prioridade |
|---|---|---|---|---|
| **OP-22** | Prevenção de erros | Consolidar `AGENTS.md` §7.1 e §7.9: eliminar duplicação com §0.3.5, mover `bench-ground-truth`/bump `next`/`cypress.config.js` (sem throw no import) para §7.1 e restringir `mp:preflight` ao subsistema de pagamento | `AGENTS.md` (§7 itens 1 e 9) | **Alta** |
| **OP-23** | Prevenção de erros | Atualizar `AGENTS.md` §6, §7.1 e §7.8 com os gates de `test-db-coverage.yml` (`check-db-suites-ran.js`, `Verify Zero Jest Console Noise`), `logs/coverage-output.log`, `rate-limit-keys.test.js` e alcance real do `test:db:container` (`42P18`/`23505`) | `AGENTS.md` (§6, §7 itens 1 e 8) | **Alta** |
| **OP-24** | Eficiência e organização | Compactar `ARQUITETURA_SITE_PRIVADO.md` (`63.492` B → alvo `≤ 46.080` B) enxugando §8 (25 itens já fechados) e repetições entre §3.1/§4.8/§7 para garantir leitura única incluindo §9 Regras de Proteção | `docs/ARQUITETURA_SITE_PRIVADO.md` (§3.1, §4.8, §7, §8) | **Alta** |
| **OP-25** | Rotinas e processos | Adicionar 3 guardrails curtos em `AGENTS.md`: varrer referências ao remover docs (§0.2.5), conferir `§25`/`git log` antes de executar pendência de relatório (§0.3.3–4) e higiene de handoffs/escopo de projeto (§3/§7.6) | `AGENTS.md` (§0.2.5, §0.3.3–4, §3/§7.6) | **Alta** |
| **OP-26** | Documentação | Sincronizar `ARQUITETURA_SITE_PRIVADO.md` §5.1 (`lib/api/rate-limit-keys.js`, `45` prefixos, `::ffff:`/IPv6, `rate-limit-keys.test.js`) e §4.8 (`paid_at`/`cancelled_at` em `updateAdminOrder`/`expireAbandonedOrders`, ADR-0059) | `docs/ARQUITETURA_SITE_PRIVADO.md` (§4.8 e §5.1) | **Média** |
| **OP-27** | Documentação | Registrar `{ cache: 'no-cache' }` nos 6 consumidores públicos client-side (`a36c584e`) e quebrar as 4 linhas > `1.000` chars (`L126–128`, `L146`) em `ARQUITETURA_SITE_PUBLICO.md` | `docs/ARQUITETURA_SITE_PUBLICO.md` (§1/§6, §3.5, §5.1) | **Média** |
| **OP-28** | Instruções e orientações | Corrigir linha 4 de `AGENTS.md` (`ai-memory, nextjs-agent-rules, nextjs-agent-upgrade` no lugar de `clonedeps`) e atualizar resumo de `docs/AGENTS_OPERACAO.md` em §2 L57 (`frontend-checklist`, `opencode_console`) | `AGENTS.md` (L4 e §2 L57) | **Baixa** |
| **OP-29** | Eficiência e organização | Avaliar diretriz opcional em `AGENTS.md` §7.6 dispensando commits exclusivos de 1 linha só para anotar Run IDs no `CHANGELOG.md` (usando `logs/github-actions-snapshot.json` ou consolidando no próximo commit) | `AGENTS.md` (§7 item 6 — opcional) | **Baixa** |

### Detalhamento Completo das Oportunidades

#### OP-22 — Consolidar `AGENTS.md` §7.1 e §7.9 (bump `next`, `cypress.config.js` e escopo de `mp:preflight`)
- **Identificação única:** `OP-22`
- **Categoria:** Prevenção de erros
- **Descrição do problema ou oportunidade:** O item `§7.9` (adicionado em `230bb2ad`) gerou três problemas: (1) repete a regra de varredura horizontal de `§0.3.5`; (2) desloca para o fim de um item de Mercado Pago a verificação de bump de dependências e `cypress.config.js`/`next.config.js` (que pertence a `§7.1`); e (3) manda rodar `mp:preflight` após mudanças em `cypress.config.js` ou bump genérico, quando `scripts/maintenance/check-mp-production-readiness.js` valida credenciais `APP_USR-` e URL HTTPS de produção do Mercado Pago (falhando em dev/sandbox). Paralelamente, `§7.1` não lista `next` (`node_modules/next/dist/docs/`) entre os gatilhos do canário `bench-ground-truth.test.js` (CI `#220`) nem avisa que `cypress.config.js` é importado pelo Knip sem navegador instalado (CI `#231`, guarda em `setupNodeEvents` + `cypress-config.test.js`, Chrome for Testing via `npm run cypress:install-browser` — ADR-0050).
- **Evidências encontradas:** `AGENTS.md:37,93,101`, CI `#220` (`47090891033` em `9b0ea831`), CI `#231` (`47443609083` em `9451db21`), `scripts/maintenance/check-mp-production-readiness.js:143-250`, `gotchas/cypress-config-importado-por-ferramentas-estaticas.md`, `gotchas/zod-default-em-schema-partial-sobrescreve-put.md`.
- **Origem ou causa identificada:** Adição incremental de `§7.9` durante o fechamento de `MP-DIAG-12`–`18` sem reconciliar com `§0.3.5` e `§7.1`.
- **Consequências atuais ou potenciais:** Agentes rodam `mp:preflight` sem sentido em tarefas de Cypress/deps e se deparam com falhas falsas; futuras edições em `cypress.config.js` ou bumps do `next` podem repetir `#220` ou `#231`.
- **Melhoria recomendada:** Em `§7.1`, incluir bump de dependências (especialmente `next`, que altera `node_modules/next/dist/docs/`) nos gatilhos de `bench-ground-truth.test.js`, adicionar `cypress.config.js` às configs exigindo `npm test` + `npm run knip` sem `throw` no import (`setupNodeEvents` + `cypress-config.test.js`) e anotar `npm run cypress:install-browser` (Chrome for Testing, ADR-0050). Enxugar `§7.9` para manter apenas: lista das 6 rotas MP/checkout/produtos (como complemento de §0.3.5), regra de igualdade exata/`400` real em `PUT` parcial com Zod (sem `.default()` em `.partial()`) e `mp:preflight` restrito a mudanças de Mercado Pago/env de pagamento.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§7 itens 1 e 9).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Ataca diretamente a causa raiz das 2 falhas de `Lint & Test Coverage Gate` da semana (`#220` e `#231`) e corrige uma instrução incorreta já presente em `AGENTS.md`.

#### OP-23 — Alinhar `AGENTS.md` §6, §7.1 e §7.8 aos gates de `test-db-coverage.yml`, `rate-limit-keys.test.js` e `42P18`
- **Identificação única:** `OP-23`
- **Categoria:** Prevenção de erros
- **Descrição do problema ou oportunidade:** `AGENTS.md` §7.8 referencia apenas `.github/workflows/test-coverage.yml` e `coverage-output.txt` (gerado só no CI; localmente usa-se `logs/coverage-output.log` via `npm run test:coverage:log`), omitindo que **`.github/workflows/test-db-coverage.yml`** agora também reprova em `Verify DB Suites Actually Ran` (`scripts/diagnostics/check-db-suites-ran.js`, `0` skipped) e `Verify Zero Jest Console Noise` (`npm run test:check-console-noise -- coverage-db-output.txt`, ADR-0049), além da proibição de atribuição global a `console.error`/`console.warn` (`console-no-global-assignment.test.js`). Em `§6`, falta citar o mapa centralizado `lib/api/rate-limit-keys.js` (`rate-limit-keys.test.js`, `835656d5`). Em `§7.1`, a justificativa de `test:db:container` menciona apenas existência de colunas, sem cobrir erros de inferência de tipos (`42P18`) e índices/constraints (`23505`).
- **Evidências encontradas:** `.github/workflows/test-db-coverage.yml:81-89`, `AGENTS.md:90,93,100`, commits `835656d5`, `8ab0c69d`, `de7bb418`, `46b57bfc`, `e1eeb08f`, `ccf4fe43` e `gotchas/postgres-42p18-parametro-reutilizado-varchar-case.md`.
- **Origem ou causa identificada:** Três guardas novas foram criadas em `02–04/12` depois do fechamento do Ciclo 4 (`01–02/12`), sem sincronizar §6/§7.1/§7.8.
- **Consequências atuais ou potenciais:** Novas rotas com `checkRateLimit` quebram `rate-limit-keys.test.js`; `console.error`/banner de `dotenv` ou skip em suítes DB passam despercebidos antes do push; agentes subestimam `test:db:container` para alterações de SQL sem novas colunas.
- **Melhoria recomendada:** Em §7.8, citar `test-db-coverage.yml` (`check-db-suites-ran.js` + `Verify Zero Jest Console Noise`), o log local `logs/coverage-output.log` e `console-no-global-assignment.test.js`; em §6, citar `lib/api/rate-limit-keys.js` (`rate-limit-keys.test.js`) junto a `checkRateLimit`; em §7.1, ampliar a frase de SQL para `"não prova schema, tipos PostgreSQL (ex.: 42P18) nem índices/constraints"`.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§6, §7 itens 1 e 8).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Mantém paridade 1:1 entre a Definição de Pronto local e os dois workflows bloqueantes de Jest/CI do projeto (`OC-24`, `OC-30`).

#### OP-24 — Compactar `ARQUITETURA_SITE_PRIVADO.md` para caber em leitura única (`≤ 46.080` bytes)
- **Identificação única:** `OP-24`
- **Categoria:** Eficiência e organização
- **Descrição do problema ou oportunidade:** Enquanto `ARQUITETURA_SITE_PUBLICO.md` coube com folga em `36.964` bytes após o Ciclo 4, `ARQUITETURA_SITE_PRIVADO.md` permanece em **`63.492` bytes** (`417` linhas), truncando na L282 (meio de §5.2) e ocultando **§5.3 (Auditoria), §6 (Mapa permissão → aba), §7, §8 e toda a §9 (Regras de Proteção)** na primeira chamada de `read_file`. A medição por seção aponta que `§8` consome `8.528` bytes exclusivamente com 25 itens históricos já fechados (nenhum aberto), `§4` consome `23.891` bytes (com `L243` de `1.095` chars e `L242`–`L245` repetindo detalhes já documentados em `ARQUITETURA_SITE_PUBLICO.md` §3.5) e a regra de quantidade ilimitada/rascunho se repete quase idêntica em §3.1 e §7.
- **Evidências encontradas:** Leitura real de `docs/ARQUITETURA_SITE_PRIVADO.md` (truncamento exato em `46.080` bytes / L282) e contagem programática por seção (`Header` 717 B, `§1` 7.893 B, `§2` 4.524 B, `§3` 3.721 B, `§4` 23.891 B, `§5` 7.984 B, `§6` 672 B, `§7` 2.409 B, `§8` 8.528 B, `§9` 3.154 B).
- **Origem ou causa identificada:** `OP-16` do Ciclo 4 reduziu o documento de `84 KB` para `62,4 KB`, mas ainda manteve prosa extensa em §4 e §8 em vez de ponteiros enxutos aos ADRs/`CHANGELOG.md`.
- **Consequências atuais ou potenciais:** Todo agente que altera o painel gasta 2 leituras (~65 KB de contexto) e corre risco de não enxergar `§9 Regras de Proteção` se interromper na primeira janela.
- **Melhoria recomendada:** Compactar `§8` (resumo tabular de 1 linha por item `#1`–`#25` com data + ADR/ponteiros, sem excluir IDs), enxugar `§1.1`/`§3.1`/`§4.2`–`§4.8`/`§7` eliminando redundâncias verbais já descritas em §1.1 do Público e em §3.5 do Público (trocando repetições por ponteiros explícitos) e mantendo `100%` dos campos, rotas, rate limits, permissões, 11 abas, barra lateral recolhível e regras de §9, com alvo **`≤ 46.080` bytes** (e `0` linhas > `850` chars).
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (§1.1, §3.1, §4, §7, §8).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Fecha definitivamente o risco de truncamento silencioso das Regras de Proteção (§9) do painel administrativo (`OC-30`).

#### OP-25 — Guardrails procedimentais em `AGENTS.md`: pendências fantasma, remoção de docs e higiene de handoffs
- **Identificação única:** `OP-25`
- **Categoria:** Rotinas e processos
- **Descrição do problema ou oportunidade:** Três incidentes operacionais concretos da semana não têm prevenção explícita em `AGENTS.md`: (1) `3` pendências fantasma acionadas em `02/12` (`OC-21`) porque agentes/operador leram o snapshot `§24` sem cruzar `§25` e `git log`; (2) remoção de `12` arquivos `docs/UPGRADE_*.md` (`a3a3e570`) deixando `78` referências mortas em `18` arquivos (`OC-27`, ADR-0055); e (3) `5` handoffs abertos obsoletos em `08/12` — incluindo `3` auto-gerados de entregas já commitadas e `1` de repositório externo (`ai-memory-web`) executado no `cwd` do Caminhar (`OC-29`), fazendo o `SessionStart` injetar handoff defasado (`0ef83d4c`).
- **Evidências encontradas:** `gotchas/pendencia-de-relatorio-de-ciclo-pode-ja-estar-resolvida.md`, `docs/adr/0055-remocao-documentos-upgrade-e-limpeza-de-referencias.md`, `procedures/docs-fonte-unica-sem-duplicacao.md`, `memory_handoff_list` (`5` handoffs abertos) e `memory_briefing` (`6/7` sessões `antigravity-cli` com `ended: false`).
- **Origem ou causa identificada:** `AGENTS.md` cobre conferência de `[HIPÓTESE]`/`[PLANEJADO]` e criação de handoff em sessão incompleta, mas silencia sobre reconciliação de relatórios de ciclo (`§25`/`git log`), varredura de referências na exclusão de docs e limpeza/escopo de handoffs.
- **Consequências atuais ou potenciais:** Retrabalho sobre itens já fechados, quebra de testes/bench após deletar documentação e perda de continuidade real entre sessões quando o `SessionStart` injeta handoff antigo ou de outro projeto.
- **Melhoria recomendada:** Inserir 3 frases curtas em `AGENTS.md`: (a) em **§0.2 regra 5**: ao remover/renomear documento ou artefato de referência, varrer e limpar/realocar ponteiros ativos em código, testes e docs correntes no mesmo passo (preservando registros históricos datados e ADRs aceitos — ADR-0055); (b) em **§0.3 passo 4**: ao receber item de `docs/melhoria_*.md` ou `docs/PENDENCIAS_*.md`, conferir tabelas posteriores de status (`§25`) e `git log -- <arquivos>` antes de planejar; (c) em **§3 / §7.6**: só abrir handoff se houver trabalho pendente real; encerrar/não manter handoffs de entregas já commitadas e nunca registrar tarefas de outros repositórios sob `pessoal/caminhar`.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§0.2 regra 5, §0.3 passo 4, §3 e §7 item 6).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Previne 3 classes de retrabalho comprovadas com múltiplas ocorrências nesta mesma semana (`OC-21`, `OC-27`, `OC-29`).

#### OP-26 — Sincronizar `rate-limit-keys.js` (§5.1) e `paid_at`/`cancelled_at` (§4.8) em `ARQUITETURA_SITE_PRIVADO.md`
- **Identificação única:** `OP-26`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** Duas evoluções administrativas consolidadas na janela ainda não constam nas seções operacionais do Site Privado: (1) §5.1 Rate Limiting não cita a centralização em `lib/api/rate-limit-keys.js` (`45` prefixos, `api:admin:backup:`, `api:public:posts:{list,search}:`, normalização `::ffff:` na whitelist, preservação IPv6 sem truncamento pelo último `:` e guarda `rate-limit-keys.test.js`, commit `835656d5`); e (2) §4.8 Gestão de Vendas não cita que `updateAdminOrder` e `expireAbandonedOrders` (`lib/domain/orders.js`) agora mantêm os timestamps dedicados `paid_at` e `cancelled_at` em `orders` (migration `026`, ADR-0059, `ccf4fe43`), exibidos ao cliente em `/minha-conta` e preservados ao editar rastreio.
- **Evidências encontradas:** `lib/api/rate-limit-keys.js:13-89`, `tests/unit/tests-hygiene/rate-limit-keys.test.js`, `lib/domain/orders.js:494,523,545-546,1172`, `docs/adr/0059-orders-status-timestamps-paid-at-and-cancelled-at.md` vs `docs/ARQUITETURA_SITE_PRIVADO.md:243-249,268-270`.
- **Origem ou causa identificada:** `835656d5` focou `retorno_da_semana.md`/`CHANGELOG.md` e `ccf4fe43` atualizou apenas `ARQUITETURA_SITE_PUBLICO.md` (onde a UI mudou), sem nota curta no lado administrativo que grava `paid_at`/`cancelled_at`.
- **Consequências atuais ou potenciais:** Agente alterando `pages/api/admin/rate-limit.js` ou `lib/domain/orders.js` pelo painel pode desconhecer o mapa `rate-limit-keys.js` ou a regra de preservação de `paid_at`/`cancelled_at`.
- **Melhoria recomendada:** Acrescentar 1 cláusula em §5.1 Rate Limiting e 1 cláusula em §4.8 Gestão de Vendas dentro da mesma edição de `OP-24`, atualizando `"Última atualização"`.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (§4.8 e §5.1).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Fecha paridade contratual completa do Site Privado sem custo extra ao ser aplicado junto com `OP-24`.

#### OP-27 — Documentar `{ cache: 'no-cache' }` nos 6 consumidores públicos e quebrar 4 linhas densas em `ARQUITETURA_SITE_PUBLICO.md`
- **Identificação única:** `OP-27`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** Em `a36c584e` (correção de `E2E Isolated #219`), os 6 consumidores públicos client-side (`BlogSection`, `MusicGallery`, `VideoGallery`, `ProductList`, `Testimonials` e `pages/index.js`) passaram a enviar `{ cache: 'no-cache' }` para evitar leitura stale do cache privado do navegador sob `stale-while-revalidate` sem alterar os headers de CDN. Essa decisão não está registrada em `ARQUITETURA_SITE_PUBLICO.md`. Além disso, 4 linhas (`L126` `1.030`, `L127` `1.167`, `L128` `1.095`, `L146` `1.206` chars) voltaram a passar de `1.000` chars após os acréscimos de 05/12 e 08/12.
- **Evidências encontradas:** `grep` em `components/Features/*` e `pages/index.js` (`6` usos de `cache: 'no-cache'`), `gotchas/stale-while-revalidate-browser-cache-public-apis.md` e medição de linhas de `docs/ARQUITETURA_SITE_PUBLICO.md:126-128,146`.
- **Origem ou causa identificada:** `a36c584e` registrou o padrão no `CHANGELOG.md` e no `ai-memory`, mas não no contrato público; os acréscimos de `05/12` e `08/12` foram anexados inline nos mesmos bullets.
- **Consequências atuais ou potenciais:** Novo consumidor público ou refatoração de `useApiFetch` pode omitir `cache: 'no-cache'` e quebrar novamente a sincronização imediata `/admin` → `/` e o E2E `admin_public_sync.cy.js`.
- **Melhoria recomendada:** Adicionar 1 frase curta em §1 (ou §6) registrando o contrato `{ cache: 'no-cache' }` nos 6 consumidores públicos client-side (preservando `Cache-Control` de CDN/`load-tests`), anotar `(Chrome for Testing, ADR-0050)` em §1 L20 e quebrar `L126–128` e `L146` em sub-bullets legíveis sem perda técnica (mantendo o arquivo `< 39 KB`).
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (§1, §3.5, §5.1, §6).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Preserva no contrato oficial do Site Público a correção de um bug real que derrubou o E2E no CI (`OC-23`).

#### OP-28 — Alinhar cabeçalho de blocos gerenciados (L4) e ponteiro de `docs/AGENTS_OPERACAO.md` (§2 L57) em `AGENTS.md`
- **Identificação única:** `OP-28`
- **Categoria:** Instruções e orientações
- **Descrição do problema ou oportunidade:** A linha 4 de `AGENTS.md` diz `Blocos entre marcadores (ai-memory, clonedeps) são gerenciados por ferramentas: não edite dentro deles.`, citando `clonedeps` (inexistente como bloco no arquivo) e omitindo os dois blocos reais gerenciados pelo Next.js (`nextjs-agent-rules` e o novo `nextjs-agent-upgrade`, commit `ad707ff9`). Já a linha 57 (§2) resume `docs/AGENTS_OPERACAO.md` citando apenas 5 recursos e omitindo `frontend-checklist` (ADR-0022) e `opencode_console` (ADR-0048).
- **Evidências encontradas:** `AGENTS.md:4,57,103-278`, commit `ad707ff9` (`05/12`), `docs/AGENTS_OPERACAO.md:13-26`.
- **Origem ou causa identificada:** Evolução incremental (`ad707ff9` e `7d438033`) sem atualizar as duas frases-resumo existentes em `AGENTS.md`.
- **Consequências atuais ou potenciais:** Agente pode editar acidentalmente os blocos `nextjs-agent-*` ou não saber que a governança do MCP `opencode_console` está em `docs/AGENTS_OPERACAO.md`.
- **Melhoria recomendada:** Atualizar L4 para `(ai-memory, nextjs-agent-rules, nextjs-agent-upgrade)` e L57 para incluir `frontend-checklist` e `opencode_console` (ou resumir como `"matriz de pesquisa/MCPs"`).
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (L4 e §2 L57).
- **Prioridade sugerida:** **Baixa**
- **Justificativa da prioridade:** Ajuste factual cirúrgico de 2 linhas, sem urgência isolada, ideal para aplicar junto com `OP-22`/`OP-23`/`OP-25`.

#### OP-29 — Avaliar diretriz opcional contra micro-commits exclusivos de Run IDs de CI em `CHANGELOG.md`
- **Identificação única:** `OP-29`
- **Categoria:** Eficiência e organização
- **Descrição do problema ou oportunidade:** `12` dos `42` commits da semana (`28,6%`) foram commits de `1–5` linhas exclusivos para registrar Run IDs do GitHub Actions no `CHANGELOG.md` (ou atualizar `tree.txt`) após a entrega já validada, disparando `~36` execuções completas extras dos 3 workflows de CI (Testcontainers + Cypress Chrome for Testing).
- **Evidências encontradas:** `git log` de `02–08/12` (`9d0d173a`, `d77686b2`, `51232b2a`, `90b7e1d9`, `61e508c1`, `cb450842`, `6a459ce2`, `455d818b`, `f45b6586`, `0ef83d4c`, `bc01db1b`, `e28677c1`) e `130` runs no `logs/github-actions-snapshot.json`.
- **Origem ou causa identificada:** `AGENTS.md` §7.6 diz que evidências de CI ficam em `logs/github-actions-snapshot.json` ou no `CHANGELOG.md`, sem explicitar que não é necessário abrir novo commit só para colar Run IDs no `CHANGELOG.md`.
- **Consequências atuais ou potenciais:** Consumo desnecessário de minutos/quota de GitHub Actions e poluição do histórico Git com commits de 1 linha.
- **Melhoria recomendada:** Submeter ao dono se deseja acrescentar em `AGENTS.md` §7.6 uma cláusula curta orientando manter a evidência pós-push apenas em `logs/github-actions-snapshot.json` (consolidando Run IDs no `CHANGELOG.md` apenas na próxima entrega ou quando solicitado explicitamente).
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§7 item 6 — opcional).
- **Prioridade sugerida:** **Baixa**
- **Justificativa da prioridade:** Otimização operacional sujeita à preferência de rastreabilidade do dono no histórico Git.

---

## 17. Quantidade de Ocorrências e Oportunidades por Categoria

### Ocorrências nos Últimos 7 Dias (`OC-21` a `OC-31`)
- **Total identificado:** **`11` ocorrências** (`7` novas e `4` recorrências; **`7` resolvidas no código/CI com pendência documental ou preventiva** [`OC-21`–`OC-27`], **`1` mitigada com volatilidade externa** [`OC-28`], e **`3` ativas** [`OC-29`, `OC-30`, `OC-31`]).

### Oportunidades de Melhoria Identificadas (`OP-22` a `OP-29`)
- **Total de oportunidades no Ciclo 5:** **`8` oportunidades** (classificação única por categoria primária, sem duplicações):

| Categoria | Quantidade | IDs e Prioridades |
|---|---|---|
| **Prevenção de erros** | **2** | `OP-22` (Alta), `OP-23` (Alta) |
| **Eficiência e organização** | **2** | `OP-24` (Alta), `OP-29` (Baixa — opcional) |
| **Rotinas e processos** | **1** | `OP-25` (Alta) |
| **Documentação** | **2** | `OP-26` (Média), `OP-27` (Média) |
| **Instruções e orientações** | **1** | `OP-28` (Baixa) |
| **Identificação e investigação / Correções e validações / Integração entre agentes / Confiabilidade e segurança / Outras** | **0** | *(itens correlatos consolidados sem duplicidade nas categorias primárias acima)* |

- **Distribuição por Prioridade:**
  - **Crítica:** **0**
  - **Alta:** **4** (`OP-22`, `OP-23`, `OP-24`, `OP-25`)
  - **Média:** **2** (`OP-26`, `OP-27`)
  - **Baixa:** **2** (`OP-28`, `OP-29` opcional)

---

## 18. Conclusão Geral
- **Como está funcionando atualmente o fluxo do OpenCode e do Antigravity:** O fluxo atingiu o maior ritmo e maturidade já registrados no projeto — **`42` commits**, **`12` ADRs novos** (`0048`–`0059`), **`29` sessões** coordenadas via `ai-memory` (com `7` delegações reais de subagentes no OpenCode), **`127/130` runs verdes no CI (97,7%)**, **`41/41` em banco PostgreSQL real**, migração bem-sucedida do Cypress para Chrome for Testing 158 e cobertura global de **`97,30%` Lines / `89,26%` Branch** com `0` ruídos de console e `0` contradições de contrato nas arquiteturas.
- **O que está funcionando corretamente e deve ser preservado:** A separação entre `AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md`, `ARQUITETURA_SITE_PUBLICO.md`, `docs/AGENTS_OPERACAO.md` e `docs/adr/`; a regra anti-inchaço que manteve o Site Público em `36,9 KB` e eliminou IDs de CI das arquiteturas; a delegação read-only de `explorer`/`oracle` no OpenCode; a execução prévia de `test:db:container` e `test:e2e:isolated` (4 viewports) no Antigravity; todos os `6` gates estáticos + `2` gates de banco real + `13` suítes canário/higiene; e todas as regras de proteção (§8 Público e §9 Privado).
- **Dificuldades, erros relevantes e recorrências nos últimos 7 dias:** As ocorrências de maior impacto foram as 3 falhas de CI (todas já corrigidas: canário `bench-ground-truth` no bump `next 16.5.0` `OC-22`, cache privado `stale-while-revalidate` em E2E real `OC-23`, e `throw` no import de `cypress.config.js` quebrando Knip `OC-25`), o ponto cego de `console.error` no `test-db-coverage.yml` (`OC-24`), o bug `.default()`+`.partial()` no Zod (`OC-26`), as `78` referências mortas após remoção de `UPGRADE_*.md` (`OC-27`), os 3 acionamentos de pendências fantasma (`OC-21`), a volatilidade do catálogo Zen e o retorno vazio do `oracle` `mimo` em `33cdbdcb` (`OC-28`), o acúmulo de `5` handoffs abertos obsoletos / `ended: false` no `ai-memory` (`OC-29`) e o truncamento persistente de `ARQUITETURA_SITE_PRIVADO.md` (`63,5 KB`, `OC-30`).
- **Instruções a aprimorar, distribuição de responsabilidades e melhor forma de evolução:** A divisão de papéis entre OpenCode e Antigravity está saudável e complementar (não há responsabilidades mal distribuídas). Os problemas remanescentes não exigem reestruturação de processos — bastam **ajustes cirúrgicos e consolidadores** nos 3 arquivos de referência: limpar e realocar `AGENTS.md` §7.9/§7.1/§7.8/§6/§0.2.5/§0.3.4/§3/L4/L57 (`OP-22`, `OP-23`, `OP-25`, `OP-28`, e opcional `OP-29`), compactar `ARQUITETURA_SITE_PRIVADO.md` abaixo de `46 KB` adicionando `rate-limit-keys.js` e `paid_at`/`cancelled_at` (`OP-24`, `OP-26`), e registrar `{ cache: 'no-cache' }` + quebra de 4 linhas densas em `ARQUITETURA_SITE_PUBLICO.md` (`OP-27`).

---

## 19. Plano de Ação por Arquivo

### 19.0 Objetivo das Melhorias e Escopo Exato
- **Objetivo:** (1) eliminar duplicação e imprecisão em `AGENTS.md` (`§7.9` × `§0.3.5`/`§7.1`, `mp:preflight`), alinhar `§6`/`§7.8` aos novos gates (`test-db-coverage.yml`, `rate-limit-keys.test.js`) e fechar os 3 guardrails operacionais da semana (pendências fantasma, remoção de docs e higiene de handoffs); (2) compactar `ARQUITETURA_SITE_PRIVADO.md` para `≤ 46.080` bytes garantindo leitura integral de `§9 Regras de Proteção` e sincronizar `§4.8`/`§5.1`; e (3) registrar `{ cache: 'no-cache' }` e quebrar 4 linhas > `1.000` chars em `ARQUITETURA_SITE_PUBLICO.md`.
- **Dentro do escopo futuro de alteração (somente após autorização expressa do operador):** seções específicas indicadas abaixo em `/home/gus/projetos/Caminhar/AGENTS.md`, `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`.
- **Fora do escopo desta etapa (permanecem integralmente intactos):** todo o código-fonte (`pages/`, `components/`, `lib/`, `hooks/`, `utils/`, `scripts/`), suítes de testes (`tests/`, `cypress/`, `load-tests/`), workflows `.github/workflows/*` (nota sobre comentário `115 → 118` em `test-db-coverage.yml` fica em §24), configs OpenCode (`opencode.jsonc`, `.opencode/*`, `docs/AGENTS_OPERACAO.md`, `CLAUDE.md`), ADRs aceitos (`docs/adr/*`), blocos gerenciados de `AGENTS.md`, regras de proteção (§8 Público e §9 Privado) e os Ciclos 1–4 de `docs/melhoria_agente.md`.

---

### 19.1 Arquivo: `/home/gus/projetos/Caminhar/AGENTS.md`
- **Por que precisa ser alterado:** Fechar lacunas preventivas comprovadas por `OC-21`, `OC-22`, `OC-24`, `OC-25`, `OC-26`, `OC-27`, `OC-29`, `OC-30` e `OC-31` (`OP-22`, `OP-23`, `OP-25`, `OP-28` e opcional `OP-29`), reduzindo duplicação interna entre `§0.3.5`, `§7.1` e `§7.9`.
- **Diagnóstico específico:** Enxuto (`101` linhas próprias) e eficaz, porém acumulou duplicação/imprecisão no item `§7.9` (`mp:preflight` acoplado a `cypress.config.js`), omitiu os novos gates de `test-db-coverage.yml` e `rate-limit-keys.test.js`, e apresenta 2 micro-desalinhamentos factuais (L4 e L57) mais 3 guardrails procedimentais ausentes.
- **Alterações propostas por seção:**
  1. **Cabeçalho L4 (`OP-28`):**
     - *Como está:* `Blocos entre marcadores (ai-memory, clonedeps) são gerenciados por ferramentas: não edite dentro deles.`
     - *Problema:* cita `clonedeps` (inexistente no arquivo) e omite `nextjs-agent-rules` e `nextjs-agent-upgrade` (`ad707ff9`).
     - *O que melhorar:* trocar por `(ai-memory, nextjs-agent-rules, nextjs-agent-upgrade)`.
     - *Comportamento esperado:* protege explicitamente todos os 3 blocos gerenciados do arquivo.
  2. **§0.2 regra 5 (`OP-25` — `AGENTS.md:28`):**
     - *Como está:* define mudança estrutural e política anti-inchaço das arquiteturas.
     - *Problema:* não previne referências mortas ao remover ou renomear documentos (`OC-27`, `78` menções em `18` arquivos).
     - *O que melhorar:* acrescentar ao final: `"Ao remover ou renomear documento/artefato, varra e limpe/realoque referências ativas em código, testes e docs correntes no mesmo passo (preservando registros históricos datados e ADRs aceitos — ADR-0055)."`
     - *Comportamento esperado:* elimina limpezas corretivas posteriores após remoção de docs.
  3. **§0.3 passo 4 (`OP-25` — `AGENTS.md:36`):**
     - *Como está:* manda confirmar `[HIPÓTESE]` e `[PLANEJADO]` no código antes de implementar.
     - *Problema:* não manda checar tabelas de encerramento (`§25`) e `git log` ao receber item de relatório de ciclo (`OC-21`, 3 casos em `02/12`).
     - *O que melhorar:* acrescentar: `"Antes de executar item de docs/melhoria_*.md ou docs/PENDENCIAS_*.md, confira tabelas posteriores de status (§25) e git log -- <arquivos> para não reabrir pendência já resolvida."`
     - *Comportamento esperado:* zera pendências fantasma sem reescrever snapshots históricos.
  4. **§2 L57 (`OP-28`):**
     - *Como está:* lista `websearch/webfetch/gh_grep/context7/ai-memory`.
     - *Problema:* omite `frontend-checklist` e o novo `opencode_console` (ADR-0048).
     - *O que melhorar:* atualizar para `websearch/webfetch/gh_grep/context7/ai-memory/frontend-checklist/opencode_console`.
     - *Comportamento esperado:* ponteiro fiel à matriz atual de `docs/AGENTS_OPERACAO.md`.
  5. **§3 e §7 item 6 (`OP-25` e opcional `OP-29` — `AGENTS.md:66,98`):**
     - *Como está:* orienta enviar `workspace`/`project` e criar handoff se a sessão terminar incompleta; cita `logs/github-actions-snapshot.json` ou `CHANGELOG.md`.
     - *Problema:* `5` handoffs obsoletos abertos + tarefa externa (`ai-memory-web`) gravada em `pessoal/caminhar` (`OC-29`); `12/42` micro-commits só para Run IDs em `CHANGELOG.md` (`OC-31`).
     - *O que melhorar:* em §3/§7.6, registrar que só se cria handoff quando há pendência real inacabada, não se mantêm handoffs de entregas já commitadas e não se gravam tarefas de outros repositórios sob `pessoal/caminhar`. *(Opcional `OP-29`, se aprovado pelo dono: explicitar que Run IDs pós-push ficam em `logs/github-actions-snapshot.json` sem exigir novo commit só para atualizar `CHANGELOG.md`.)*
     - *Comportamento esperado:* `SessionStart` passa a refletir sempre continuidade real do projeto Caminhar.
  6. **§6 (`OP-23` — `AGENTS.md:90`):**
     - *Como está:* cita `checkRateLimit` com `getClientIP(req)` sem citar o mapa de chaves.
     - *Problema:* novos prefixos sem registro em `lib/api/rate-limit-keys.js` quebram `rate-limit-keys.test.js` (`835656d5`).
     - *O que melhorar:* inserir `(registrado em lib/api/rate-limit-keys.js, guardado por rate-limit-keys.test.js)` junto a `checkRateLimit`.
     - *Comportamento esperado:* novos endpoints já atualizam o mapa de rate limit na mesma rodada.
  7. **§7 item 1 e §7 item 9 (`OP-22`, `OP-23` — `AGENTS.md:93,101`):**
     - *Como está:* `§7.1` lista alvos do canário sem `next`/`node_modules/next/dist/docs/` e configs sem `cypress.config.js`, e diz apenas `"não prova que as colunas existem"`; `§7.9` duplica §0.3.5 e manda rodar `mp:preflight` após editar `cypress.config.js` ou bump genérico.
     - *Problema:* gerou CI `#220`, `#231` e instrução enganosa de `mp:preflight` (`OC-22`, `OC-25`, `OC-26`).
     - *O que melhorar:*
       - Em **§7.1**: trocar `"não prova que as colunas existem"` por `"não prova schema, tipos PostgreSQL (ex.: 42P18) nem índices/constraints"`; incluir `bump de next (node_modules/next/dist/docs/)` nos gatilhos do canário `bench-ground-truth.test.js`; incluir `cypress.config.js` na lista de configs (exigindo `npm test` + `npm run knip` sem `throw` no import — guarda fail-closed em `setupNodeEvents`, coberta por `cypress-config.test.js` — e `npm run cypress:install-browser` para Chrome for Testing, ADR-0050).
       - Em **§7.9**: remover a duplicação da regra geral de varredura e o trecho deslocado de `cypress.config.js`/`next.config.js`; manter de forma limpa o complemento específico de **MP/checkout/pedidos** (as 6 rotas irmãs, proibição de `.default()` em `.partial()` e de `expect.objectContaining` solto em `PUT` parcial com Zod exigindo igualdade exata + `400` real, e `npm run mp:preflight` / `check-mp-production-readiness.test.js` restrito a mudanças de Mercado Pago/env de pagamento).
     - *Comportamento esperado:* zero duplicação entre §0.3.5/§7.1/§7.9, prevenção real contra `#220`/`#231` e `mp:preflight` acionado apenas quando aplicável.
  8. **§7 item 8 (`OP-23` — `AGENTS.md:100`):**
     - *Como está:* cita apenas `.github/workflows/test-coverage.yml` e `coverage-output.txt`.
     - *Problema:* omite os 2 gates bloqueantes de `.github/workflows/test-db-coverage.yml` (`46b57bfc`, `de7bb418`), o log local e `console-no-global-assignment.test.js`.
     - *O que melhorar:* incluir `.github/workflows/test-db-coverage.yml` (`check-db-suites-ran.js` contra skips e `Verify Zero Jest Console Noise`, além de `console-no-global-assignment.test.js` e checagem local em `logs/coverage-output.log` via `npm run test:coverage:log`).
     - *Comportamento esperado:* cobertura 100% fiel dos gates de ambos os workflows bloqueantes.
- **O que deve ser preservado:** Toda a estrutura das seções `§0` a `§7`, concisão (`≤ 105` linhas próprias antes de `<!-- ai-memory:start -->`), `§0.1`, `§0.2.1–4` e `6`, `§0.3.1–3` e `6`, `§1`, `§4`, `§5`, `§7.2–5`, `§7.7` e **integralmente byte a byte** os 3 blocos gerenciados (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`).
- **Impacto nos demais arquivos:** Uniformiza a verificação antes do push para OpenCode e Antigravity e sustenta a compactação do Site Privado.

---

### 19.2 Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`
- **Por que precisa ser alterado:** Eliminar o truncamento acima de `46.080` bytes (`63.492` B → alvo `≤ 46.080` B, `OP-24`) para que `§9 Regras de Proteção` volte a ser lido na primeira chamada, e sincronizar `§4.8` e `§5.1` com `835656d5` e `ccf4fe43` (`OP-26`).
- **Diagnóstico específico:** Zero contradições diretas e zero links quebrados, mas `§8` (`8.528` B de itens 100% resolvidos) e verbosidade em `§4` (`23.891` B) mantêm o arquivo `17,4 KB` acima do limite de leitura única; faltam menções a `lib/api/rate-limit-keys.js` (§5.1) e `paid_at`/`cancelled_at` (§4.8).
- **Alterações propostas por seção:**
  1. **§1.1, §3.1 e §7 (`OP-24`):**
     - *Como está:* a regra de quantidade ilimitada e exibição exclusiva de `Publicado` aparece repetida integralmente em §3.1 e em §7, e detalhes visuais de §1.1 repetem definições gerais do `MASTER.md`.
     - *Problema:* consome ~3 KB extras sem acrescentar contrato novo.
     - *O que melhorar:* manter a regra normativa única e completa em §3.1 e referenciá-la em 1 linha concisa em §7; condensar prosa redundante de §1.1 preservando todos os tokens (`--color-*`, raios, tamanhos, foco duplo, `prefers-reduced-motion`).
     - *Comportamento esperado:* manutenção em ponto único e economia imediata de bytes.
  2. **§4.1–§4.8 (`OP-24`, `OP-26`):**
     - *Como está:* `§4` soma `23.891` B, com `L243` (`1.095` chars), `L244` (`923`), `L245` (`968`) repetindo detalhes do gateway já documentados no Site Público §3.5, e §4.8 não cita `paid_at`/`cancelled_at` (ADR-0059).
     - *Problema:* excesso de densidade em §4.8 e omissão da atualização de `orders` em `updateAdminOrder`/`expireAbandonedOrders`.
     - *O que melhorar:* enxugar descrições repetitivas de formulários/exemplos mantendo 100% dos campos, validações, rotas, rate limits e permissões; em §4.8, quebrar `L242–245` em sub-bullets curtos apontando ao Site Público §3.5 nos detalhes exclusivos do checkout e incluir `paid_at`/`cancelled_at` (`ADR-0059`, migration `026`, preservados em edições de rastreio).
     - *Comportamento esperado:* §4 objetivo, sem linhas > `850` chars e 100% atualizado até `08/12`.
  3. **§5.1 Rate Limiting (`OP-26` — `L268–270`):**
     - *Como está:* descreve `GET`/`POST`/`DELETE /api/admin/rate-limit` sem mencionar o módulo de chaves nem normalização IPv6/`::ffff:`.
     - *Problema:* desatualizado frente a `835656d5`.
     - *O que melhorar:* acrescentar referência objetiva a `lib/api/rate-limit-keys.js` (`45` prefixos reais ordenados do mais específico ao genérico, `api:admin:backup:`, `api:public:posts:{list,search}:`, normalização `::ffff:` na whitelist, preservação IPv6 e guarda `rate-limit-keys.test.js`).
     - *Comportamento esperado:* contrato de rate limiting administrativo 100% fiel ao código.
  4. **§8 Estado atual e inconsistências (`OP-24` — `L344–400`):**
     - *Como está:* `8.528` bytes distribuídos em 6 subtabelas para 25 itens históricos todos já resolvidos/encerrados (`L399` com `986` chars).
     - *Problema:* principal foco de inchaço redundante com `§1`–`§5`, `docs/adr/` e `CHANGELOG.md`.
     - *O que melhorar:* consolidar os 25 itens encerrados em tabela compacta de 1 linha objetiva por ID (`#` | Item | Resolução + ADR/ponteiro, ≤ `200` chars/linha), preservando todos os números `#1`–`#25` e todas as referências de ADR/data sem perder nenhuma decisão histórica.
     - *Comportamento esperado:* redução de `~4.500–5.500` bytes só em §8, levando o arquivo inteiro para `≤ 46.080` bytes (leitura única até o fim de §9) e atualizando `"Última atualização"`.
- **O que deve ser preservado:** Todas as 11 abas, ordem e tabela §2, barra lateral esquerda recolhível exclusiva (§2.2), subabas (§2.3), tabela §6, mapa §7, todos os rate limits/permissões/campos e **integralmente** §9 Regras de Proteção.
- **Impacto nos demais arquivos:** Permite leitura integral simultânea das duas arquiteturas em mudanças cruzadas (`AGENTS.md` §0.1) em 2 chamadas totais (1 por arquivo) em vez de 3.

---

### 19.3 Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`
- **Por que precisa ser alterado:** Registrar o contrato `{ cache: 'no-cache' }` nos 6 consumidores públicos client-side (`a36c584e`, prevenção de `OC-23`) e quebrar as 4 linhas > `1.000` chars (`L126–128`, `L146`) mantendo o arquivo abaixo de `40 KB` (`OP-27`).
- **Diagnóstico específico:** Saudável (`36.964` B, leitura única, `0` links quebrados, atualizado até `2026-12-08`), necessitando apenas de ajuste pontual sem reestruturação.
- **Alterações propostas por seção:**
  1. **§1 (`L17`/`L20`) ou §6 (`L154`) (`OP-27`):**
     - *Como está:* cita cache L1/L2 (Redis) e fluxo `Rascunho → Publicado`, mas omite o `{ cache: 'no-cache' }` client-side.
     - *Problema:* risco de regressão de cache privado do navegador (`stale-while-revalidate`) e falha no E2E `admin_public_sync.cy.js`.
     - *O que melhorar:* acrescentar 1 frase em §6 (ou §1): `"Os 6 consumidores públicos client-side (BlogSection, MusicGallery, VideoGallery, ProductList, Testimonials e pages/index.js) enviam { cache: 'no-cache' } para revalidar contra a origem após mutações no /admin sem alterar os headers Cache-Control de CDN."` e opcionalmente `(Chrome for Testing — ADR-0050)` junto a `Cypress (E2E)` em §1 L20.
     - *Comportamento esperado:* contrato de cache cliente × CDN preservado em futuras edições.
  2. **§3.5 passo 6 (`L126–128`) e §5.1 (`L146`) (`OP-27`):**
     - *Como está:* 4 linhas entre `1.030` e `1.206` caracteres após os acréscimos de ADR-0051–0054 e ADR-0059.
     - *Problema:* densidade excessiva em linhas únicas.
     - *O que melhorar:* quebrar cada uma em 2 sub-bullets curtos preservando 100% dos fatos técnicos, ADRs e regras de exibição.
     - *Comportamento esperado:* zero linhas > `850` chars, mantendo o documento total em `~37–38 KB` (`≤ 46.080` B).
- **O que deve ser preservado:** Ordem e nomes das 5 abas públicas, navegação horizontal pública, bloco fixo `"Dicas do Dia"`, aba `"Em Desenvolvimento"` desabilitada, mídia externa exclusiva (Spotify/YouTube), separação Modalidade A × B, todos os itens 1–28 de §7 e integralmente §8 Regras de Proteção.
- **Impacto nos demais arquivos:** Alinha o lado público com o `§7` do Site Privado sobre reflexo imediato de publicação.

---

### 19.4 Itens que NÃO Devem ser Modificados (Preservação Obrigatória)
1. Os 3 blocos gerenciados em `AGENTS.md` (`<!-- ai-memory:start/end -->`, `<!-- BEGIN/END:nextjs-agent-rules -->`, `<!-- BEGIN/END:nextjs-agent-upgrade -->`).
2. `CLAUDE.md` (`@AGENTS.md`), `docs/AGENTS_OPERACAO.md`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json` e os 5 anexos `*_append.md` (já 100% alinhados).
3. Todas as regras de proteção em `ARQUITETURA_SITE_PUBLICO.md` §8 e `ARQUITETURA_SITE_PRIVADO.md` §9, ordem/nomes das 5 abas públicas e 11 administrativas, navegação horizontal pública e barra lateral esquerda recolhível exclusiva do painel.
4. Padrão de mensagens de commit `ATT - ...` e imutabilidade dos ADRs aceitos (`docs/adr/0001`–`0059`).
5. Histórico completo dos Ciclos 1, 2, 3 e 4 em `docs/melhoria_agente.md`.
6. Todo código-fonte, testes e workflows (ajustes fora dos 3 docs de referência ficam em §24 para autorização própria).

---

## 20. Dependências, Impactos e Riscos
- **Dependências:**
  - `OP-22`, `OP-23`, `OP-25`, `OP-28` (e opcional `OP-29`) em `AGENTS.md` são independentes entre si e podem ser aplicados em uma única passada limpa.
  - `OP-24` e `OP-26` em `ARQUITETURA_SITE_PRIVADO.md` devem ser executados juntos para garantir que o saldo final após as 2 adições de `OP-26` permaneça `≤ 46.080` bytes.
  - `OP-27` em `ARQUITETURA_SITE_PUBLICO.md` é independente e pode ser aplicado na mesma rodada documental.
- **Impactos Avaliados:**
  - **No OpenCode:** elimina instrução falsa de `mp:preflight` em tarefas de Cypress/deps, previne quebras de Knip/canário antes do push (`OC-22`, `OC-25`), reduz o contexto consumido ao ler `ARQUITETURA_SITE_PRIVADO.md` (beneficiando modelos free de janela menor) e reforça limpeza de referências ao remover docs (`OC-27`).
  - **No Antigravity:** elimina o truncamento de `ARQUITETURA_SITE_PRIVADO.md` (garantindo leitura integral de §9 na primeira chamada), formaliza o contrato `{ cache: 'no-cache' }` (evitando regressão de `OC-23`) e corrige o acúmulo de handoffs obsoletos (`OC-29`).
  - **Na interpretação e acionamento:** restaura unicidade de regra em `AGENTS.md` (sem choque entre §0.3.5, §7.1 e §7.9) e mantém 100% de fidelidade aos workflows `test-coverage.yml` e `test-db-coverage.yml`.
- **Riscos e Cuidados:**
  - **Risco de crescimento de `AGENTS.md`:** ao consolidar §7.9 e editar frases existentes em §0.2.5/§0.3.4/§3/§6/§7.1/§7.8, manter a parte própria **≤ `105` linhas** (atualmente `101` linhas) sem criar novas seções.
  - **Risco de perda de detalhe técnico ao compactar `ARQUITETURA_SITE_PRIVADO.md` (`OP-24`):** nunca apagar nomes de rotas, permissões, rate limits, campos de formulário, códigos HTTP, nomes de helpers (`normalizeProductCategory`, `getClientIP`, `createAdminHandler`, `rate-limit-keys.js`, `paid_at`/`cancelled_at`) nem ponteiros de ADR; remover exclusivamente duplicação textual interna e verbosidade histórica de §8 já preservada em `CHANGELOG.md` e `docs/adr/`.
  - **Risco de quebrar `lint:chars` ou links Markdown:** validar com todos os gates locais após editar.

---

## 21. Sequência Recomendada de Implementação
1. **Revisão e aprovação do dono:** aprovar `OP-22` a `OP-28`, decidir sobre o opcional `OP-29` e sobre os itens operacionais externos de §24 (limpeza dos 5 handoffs abertos no `ai-memory`, atualização de comentário `115 → 118` em `test-db-coverage.yml` e go-live).
2. **Edição consolidada de `/home/gus/projetos/Caminhar/AGENTS.md`:** aplicar `OP-22`, `OP-23`, `OP-25`, `OP-28` (e `OP-29` se aprovado), preservando byte a byte os 3 blocos gerenciados.
3. **Compactação + sincronização de `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`:** aplicar `OP-24` + `OP-26` em passagem única, conferindo tamanho final `≤ 46.080` bytes e atualizando `"Última atualização"`.
4. **Ajuste pontual de `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`:** aplicar `OP-27` mantendo tamanho `< 40.000` bytes e atualizando `"Última atualização"`.
5. **Execução integral dos critérios de validação (§22)** e registro de fechamento em §25 ao final deste arquivo.

---

## 22. Critérios de Validação
1. **Integridade e concisão de `AGENTS.md`:**
   - Parte própria antes de `<!-- ai-memory:start -->` ≤ `105` linhas;
   - Blocos `<!-- ai-memory:start/end -->`, `<!-- BEGIN/END:nextjs-agent-rules -->` e `<!-- BEGIN/END:nextjs-agent-upgrade -->` idênticos byte a byte;
   - L4 lista os 3 blocos reais (sem `clonedeps`); L57 inclui `frontend-checklist` e `opencode_console`;
   - §7.1 cobre bump de `next` (`node_modules/next/dist/docs/`), `cypress.config.js` (sem `throw` no import, `setupNodeEvents`, `cypress-config.test.js`, Chrome for Testing) e tipos/constraints PostgreSQL (`42P18`/`23505`); §7.9 sem duplicação de §0.3.5 e com `mp:preflight` restrito a Mercado Pago/pagamento; §7.8 cita `test-db-coverage.yml` (`check-db-suites-ran.js`, `Verify Zero Jest Console Noise`, `console-no-global-assignment.test.js`, `logs/coverage-output.log`); §6 cita `lib/api/rate-limit-keys.js` (`rate-limit-keys.test.js`); §0.2.5, §0.3.4 e §3/§7.6 incluem os 3 guardrails de `OP-25`.
2. **Compactação sem perda e paridade em `ARQUITETURA_SITE_PRIVADO.md`:**
   - Tamanho total **`≤ 46.080` bytes** (confirmado com `read_file` sem truncamento até a última linha de §9) e `0` linhas > `850` chars;
   - `lib/api/rate-limit-keys.js` (`45` prefixos, `::ffff:`/IPv6, `rate-limit-keys.test.js`) presente em §5.1; `paid_at`/`cancelled_at` (`ADR-0059`) presente em §4.8;
   - `100%` das 11 abas, permissões §6, barra lateral recolhível §2.2, subabas §2.3, rate limits, IDs `#1`–`#25` de §8 e regras de proteção §9 preservados.
3. **Alinhamento em `ARQUITETURA_SITE_PUBLICO.md`:**
   - `{ cache: 'no-cache' }` nos 6 consumidores públicos client-side presente; `0` linhas > `850` chars; tamanho total `< 40.000` bytes; `100%` das 5 abas, Modalidade A × B e §8 preservados.
4. **Links e gates automatizados:** `0` links Markdown quebrados nos 3 documentos; `npm run lint`, `npm run lint:chars`, `npm run knip`, `npm run lint:workflows`, `npm run security:check-sql`, `npm run security:check-credentials` e `npx jest tests/unit/scripts/bench-ground-truth.test.js tests/unit/scripts/schema-sources.test.js tests/unit/tests-hygiene/` aprovados com `0` erros.

---

## 23. Revisão Final do Plano de Ação
Segunda análise crítica realizada conforme a Seção 9 da solicitação:
- **Cobertura integral da janela de 7 dias:** todos os `42` commits entre `01/12 20:31:03` e `08/12 20:31:03 BRT` (com exclusão estrita de `6992fb0f`, `a737937b` e `192dc899` já auditados no Ciclo 4), `12` ADRs novos (`0048`–`0059`) + `2` atualizados (`0008`, `0035`), `130` runs do GitHub Actions no snapshot e `29` sessões anteriores do `ai-memory` (`22` `open-code` + `7` `antigravity-cli`) foram verificados diretamente.
- **Leitura integral e confronto direto com o código:** `AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md` foram lidos na íntegra e confrontados com o código atual (`0` links quebrados, `0` contradições de negócio; falha real da instrução `mp:preflight` em `§7.9` confirmada em `scripts/maintenance/check-mp-production-readiness.js`).
- **Zero duplicação e coerência aritmética:** `11` ocorrências (`OC-21`–`OC-31`) e `8` oportunidades (`OP-22`–`OP-29`: `0` Crítica, `4` Alta, `2` Média, `2` Baixa; soma por categoria `2+2+1+2+1 = 8`) sem repetir `OP-01`–`OP-21`, inclusive **removendo** duplicação existente em `AGENTS.md` §7.9 e em `ARQUITETURA_SITE_PRIVADO.md`.
- **Preservação e restrição de escrita verificadas:** nenhuma regra de proteção (§8 Público, §9 Privado), bloco gerenciado, config de agente ou arquivo de código foi alterado; exclusivamente `/home/gus/projetos/Caminhar/docs/melhoria_agente.md` recebeu o anexo do Ciclo 5 preservando integralmente os Ciclos 1–4.

---

## 24. Pendências que Dependem de Análise ou Autorização Futura
1. **Limpeza operacional dos `5` handoffs abertos no `ai-memory` (`OC-29`):** autorizar o cancelamento/fechamento via `memory_handoff_cancel` dos `4` handoffs já concluídos (`01a25553`, `01a256fe`, `01a256ae`, `01a2576c`) e do handoff de projeto externo (`01a257f3` — `ai-memory-web`), além de verificar no host por que o hook `antigravity-cli` deixou `6/7` sessões sem `session-end`.
2. **Estabilidade do `oracle` e catálogo Zen (`OC-28` / `ADR-0008`) — atualizado em 09/12/2026:** o titular do `oracle` passou a `muse-ember-1.1-free` (3/3 no S8 em 50 s, 0 erro verificável, contra 260 s do `mimo` em 03/12) com `mimo-v2.6-flash-free` como **reserva documentada**, porque o fallback anterior (`flint-40b-free`) **saiu do catálogo**. O sucessor `flint-v1.1-free` foi medido no papel em 10/12 (3/3, 0 erro, mas 440 s e treina com os dados no período free) e **não** supera o `mimo` como reserva. Segue manual o monitoramento do retorno vazio da delegação `33cdbdcb` (`05/12`): não existe vigia automático para `stop` vazio; se ele reincidir, acionar a reserva documentada (`mimo-v2.6-flash-free`), e `npm run models:check` continua sendo a conferência obrigatória antes de confiar na cadeia (presença no catálogo não prova serviço — `tinsel-alpha-free` responde 410 `ModelDeprecated`). Ver `ADR-0008` §"09/12/2026".
3. **Atualização pontual de comentário em `.github/workflows/test-db-coverage.yml` (fora dos 3 docs):** linhas 4 e 47 ainda citam `115 testes`, enquanto a suíte atual possui `118 testes` (`e1eeb08f` + `ccf4fe43`).
4. **Atualização de snapshot pós-`e28677c1` e aplicação de migration `026` em deploy:** rodar `npm run diag:actions:snapshot` na próxima rodada com rede para incorporar o commit `e28677c1` (`1` linha em `CHANGELOG.md`) e lembrar de executar `npm run migrate` + `npm run validate-schema` em staging/produção (`026-orders-status-timestamps`, ADR-0059).
5. **Pendências externas herdadas do Ciclo 4 (sem mudança de status):** virada HTTPS `live_mode: true` do Mercado Pago (`npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict`, decisão sobre `MP_ENABLE_DEBIT_CARD`, cron `npm run orders:expire`), Google Sign-In (`H1`, `H4`, `H6`), `ML_ACCESS_TOKEN`, destino futuro da aba `"Em Desenvolvimento"`, decisão opcional sobre `axe-core` + `cypress-axe`, e cron externo do `Load Tests (k6)` (alerta `+23.6h` sobre `04:17 UTC` no snapshot de `08/12`).


---

## 25. Registro da Implementação e Avaliação Final — Ciclo 5 (08/12/2026)

Após o diagnóstico e revisão do Plano de Ação do Ciclo 5 (`§1`–`§24`), o plano completo para as `11` ocorrências (`OC-21` a `OC-31`) e `8` oportunidades (`OP-22` a `OP-29`) foi executado, validado e avaliado em `08/12/2026` (`America/Sao_Paulo`).

### 25.1 Resumo do Tratamento das Ocorrências (`OC-21` a `OC-31`)

| Ocorrência | Situação ao fim da janela | Ação executada neste fechamento (`08/12/2026`) | Status final em `08/12` |
|---|---|---|---|
| **OC-21** (`3` pendências fantasma de `§24` em `02/12`) | Resolvida nos 3 itens sem guardrail em `AGENTS.md` | Incluído em [AGENTS.md](../AGENTS.md) §0.3.4 o dever de conferir `§25` e `git log` antes de planejar item de `docs/melhoria_*.md`/`PENDENCIAS_*.md` (`OP-25`) | **Resolvida e prevenida** |
| **OC-22** (Bump `next` `16.5.0` vs `bench-ground-truth`, CI `#220`) | Resolvida no código/bench; gatilho fora de `§7.1` | Incluído bump de `next` (`node_modules/next/dist/docs/`) nos alvos do canário em [AGENTS.md](../AGENTS.md) §7.1; canário revalidado (`16/16` verdes) (`OP-22`) | **Resolvida e prevenida** |
| **OC-23** (`stale-while-revalidate` em E2E real `#219` → `a36c584e`) | Resolvida no código; contrato ausente do Site Público | Documentado `{ cache: 'no-cache' }` nos `6` consumidores públicos client-side em [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) §6 (`OP-27`) | **Resolvida e documentada** |
| **OC-24** (`dotenv`/`pg` noise no `test-db-coverage.yml`, ADR-0049) | Resolvida no CI; gates omitidos em `AGENTS.md` §7.8 | Atualizado [AGENTS.md](../AGENTS.md) §7.8 com `.github/workflows/test-db-coverage.yml` (`check-db-suites-ran.js`, `Verify Zero Jest Console Noise`), `console-no-global-assignment.test.js` e `logs/coverage-output.log` (`OP-23`) | **Resolvida e alinhada** |
| **OC-25** (`knip` falhando em `cypress.config.js` no CI `#231`) | Resolvida (`setupNodeEvents` + `cypress-config.test.js`); regra em `§7.9` | Movida guarda de `cypress.config.js` (sem `throw` no import + `npm run knip` + `npm run cypress:install-browser`, ADR-0050) para §7.1 e removida instrução incorreta de `mp:preflight` (`OP-22`) | **Resolvida e consolidada** |
| **OC-26** (`.default()` em `.partial()` Zod + `§7.9` duplicado) | Resolvida no código; `§7.9` duplicava `§0.3.5` | Limpo `AGENTS.md` §7.9 mantendo apenas o contrato MP/checkout/pedidos (`6` rotas irmãs, sem `.default()` em `.partial()`, igualdade exata/`400` real e `mp:preflight` restrito a pagamento) (`OP-22`) | **Resolvida e consolidada** |
| **OC-27** (Exclusão `UPGRADE_*.md` c/ `78` refs mortas, ADR-0055) | Resolvida no repo; regra ausente em `AGENTS.md` | Inserida em [AGENTS.md](../AGENTS.md) §0.2.5 a varredura e limpeza/realocação de referências ativas no mesmo passo ao excluir ou renomear documentos (`OP-25`) | **Resolvida e prevenida** |
| **OC-28** (Volatilidade Zen e retorno vazio do `oracle` `33cdbdcb`) | Mitigada em `03/12` sob volatilidade upstream | Registrada limitação externa; `npm run models:check` retorna `EXIT=2` (`status: NÃO VERIFICADO`) fora do host OpenCode (monitoramento contínuo em §24 item 2) | **Mitigada (externa)** |
| **OC-29** (`5` handoffs obsoletos + `ai-memory-web` no `cwd` Caminhar + `ended: false`) | Ativa (`5` handoffs abertos em `08/12`) | Cancelados os `5` handoffs obsoletos da janela (`01a25553`, `01a256fe`, `01a256ae`, `01a2576c`, `01a257f3`) mais o handoff automático intermediário `01a2580c` (`memory_handoff_list` → `handoffs: []`) e incluídas regras em `AGENTS.md` §3 e §7.6 (`OP-25`) | **Mitigada (hooks do host em §24)** |
| **OC-30** (`ARQUITETURA_SITE_PRIVADO.md` em `63,5 KB` truncando L282 + lacunas) | Ativa nos 3 arquivos de referência | Privado compactado para `39.249 B` (`253` linhas, leitura integral até `§9` sem truncamento) com `rate-limit-keys.js` (`§5.1`) e `paid_at`/`cancelled_at` (`§4.8`); Público ajustado (`37.174 B`); `AGENTS.md` L4/§2 L57/§6 atualizados (`OP-23`–`OP-28`) | **Resolvida integralmente** |
| **OC-31** (`12/42` micro-commits em `CHANGELOG.md` + erro SQL `42P18`) | Ativa (eficiência de commits + tipos SQL) | Incluída orientação em [AGENTS.md](../AGENTS.md) §7.6 dispensando micro-commits exclusivos para Run IDs pós-push (`logs/github-actions-snapshot.json`) (`OP-29`) e ampliada §7.1 com tipos/constraints SQL (`42P18`/`23505`) (`OP-23`) | **Endereçada no processo** |

### 25.2 Execução do Plano de Ação (`OP-22` a `OP-29`)

| Oportunidade | Prioridade | Escopo executado | Resultado |
|---|---|---|---|
| **OP-22** | Alta | Consolidação de `AGENTS.md` §7.1 e §7.9 (gatilho `next`, guarda `cypress.config.js`, `mp:preflight` restrito a pagamento, fim da duplicação com §0.3.5) | **Executada e validada** |
| **OP-23** | Alta | Atualização de `AGENTS.md` §6 (`lib/api/rate-limit-keys.js` + `rate-limit-keys.test.js`), §7.1 (`42P18`/`23505`) e §7.8 (`test-db-coverage.yml`, `check-db-suites-ran.js`, `Verify Zero Jest Console Noise`, `console-no-global-assignment.test.js`, `logs/coverage-output.log`) | **Executada e validada** |
| **OP-24** | Alta | Compactação estrutural de `docs/ARQUITETURA_SITE_PRIVADO.md` (`§1.1`, `§3.1`, `§4`, `§7`, `§8` `#1`–`#25` em tabela única) sem remoção de contrato ou alteração de `§9` | **Executada e validada (`63.492 → 39.249 B`)** |
| **OP-25** | Alta | Adição dos 3 guardrails em `AGENTS.md` (`§0.2.5`, `§0.3.4`, `§3`/`§7.6`) + cancelamento dos handoffs obsoletos no MCP `ai-memory` | **Executada e validada** |
| **OP-26** | Média | Sincronização de `docs/ARQUITETURA_SITE_PRIVADO.md` §5.1 (`lib/api/rate-limit-keys.js`, `45` prefixos, `::ffff:`/IPv6, `rate-limit-keys.test.js`) e §4.8 (`paid_at`/`cancelled_at`, migration `026`, ADR-0059) | **Executada e validada** |
| **OP-27** | Média | Registro de `{ cache: 'no-cache' }` nos `6` consumidores públicos client-side (`§6`), `Chrome for Testing, ADR-0050` (`§1`) e quebra das `4` linhas > `1.000` chars (`§3.5`, `§5.1`) em `docs/ARQUITETURA_SITE_PUBLICO.md` | **Executada e validada** |
| **OP-28** | Baixa | Correção de `AGENTS.md` L4 (`ai-memory, nextjs-agent-rules, nextjs-agent-upgrade`) e §2 L57 (`frontend-checklist`, `opencode_console`) | **Executada e validada** |
| **OP-29** *(opcional)* | Baixa | Inclusão em `AGENTS.md` §7.6 da diretriz de registrar Run IDs pós-push em `logs/github-actions-snapshot.json` sem abrir micro-commits exclusivos no `CHANGELOG.md` | **Executada e validada** |

### 25.3 Métricas Medidas e Evidências de Validação Pós-Edição (`08/12/2026`)
- **Arquivos alterados:** [AGENTS.md](../AGENTS.md), [docs/ARQUITETURA_SITE_PRIVADO.md](ARQUITETURA_SITE_PRIVADO.md), [docs/ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md), [CHANGELOG.md](../CHANGELOG.md) e [docs/melhoria_agente.md](melhoria_agente.md) (`§25` em apêndice); nenhum arquivo de código-fonte, teste, workflow, config do OpenCode ou ADR aceito foi modificado.
- **Integridade e compactação dos documentos:**
  - `AGENTS.md`: `279` linhas (`29.020 → 30.304 B`), **`101` linhas próprias** antes de `<!-- ai-memory:start -->` (abaixo do teto de `105`), todos os `3` blocos gerenciados (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`) **idênticos byte a byte ao `HEAD`** e `0` links quebrados.
  - `docs/ARQUITETURA_SITE_PRIVADO.md`: `417 → 253` linhas, **`63.492 → 39.249` bytes brutos** (`-24.243` B / **`-38,2%`**; `40.407` B formatados com prefixos de linha), **`0` linhas > `850` chars** (máximo `829`), lido integralmente até a última linha de `§9` em **chamada única de `read_file` sem truncamento**, com `§8` (`25/25` itens `#1`–`#25`), `§9` idêntico ao `HEAD` e `0` links quebrados.
  - `docs/ARQUITETURA_SITE_PUBLICO.md`: `200 → 206` linhas, `36.964 → 37.174` bytes, **`0` linhas > `850` chars** (máximo `747`), `§8` idêntico ao `HEAD` e `0` links quebrados.
- **Higiene do `ai-memory`:** `5` handoffs obsoletos da janela (`01a25553`, `01a256fe`, `01a256ae`, `01a2576c`, `01a257f3`) + `1` handoff intermediário gerado automaticamente no encerramento da solicitação anterior (`01a2580c`) cancelados via `memory_handoff_cancel`; verificação final `memory_handoff_list` confirmou **`handoffs: []`**.
- **Gates estáticos e suítes Jest após ajustes nos 3 docs:**
  - `npm run lint`, `npm run lint:chars` (`860` arquivos), `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql` (`282` arquivos) e `npm run security:check-credentials` (`119` arquivos): todos concluídos com código `0`.
  - `npx jest tests/unit/scripts/bench-ground-truth.test.js tests/unit/scripts/schema-sources.test.js tests/unit/scripts/check-model-catalog.test.js tests/unit/scripts/cypress-config.test.js tests/unit/tests-hygiene/ tests/unit/github-workflows/`: **`13 passed, 13 total` suítes (`107 passed, 107 total` testes, `0` falhas)**.
  - Limitações ambientais registradas sem extrapolar resultado: `npm run models:check` retorna `EXIT=2` (`NÃO VERIFICADO`) fora do host OpenCode e suítes Docker `test:db:container`/E2E não foram reexecutadas localmente por nenhuma alteração de código-fonte, teste ou workflow ter sido realizada.

### 25.4 Avaliação Crítica da Entrega e Pendências Externas Remanescentes
- **Ganhos concretos comprovados:** O principal gargalo documental do Ciclo 5 (`OC-30`, truncamento de `ARQUITETURA_SITE_PRIVADO.md`) foi eliminado com ampla margem (`39.249` B vs limite de `46.080` B), permitindo que qualquer agente leia simultaneamente as duas arquiteturas completas em apenas `2` leituras totais sem ocultar `§9`. A Definição de Pronto em `AGENTS.md` deixou de conter instruções conflitantes (`mp:preflight` fora de contexto) ou omissões de CI (`test-db-coverage.yml`, `rate-limit-keys.js`, `cypress.config.js`), mantendo apenas `101` linhas próprias.
- **Pendências fora do escopo desta rodada documental (permanecem abertas em §24):** atualização do comentário `115 → 118 testes` em `.github/workflows/test-db-coverage.yml` (código/workflow fora do escopo), apuração no host do hook `session-end` em sessões `antigravity-cli`, monitoramento do `oracle` (`mimo-v2.6-flash-free`) via `models:check` no host OpenCode, execução de `npm run diag:actions:snapshot` quando houver rede e itens externos de go-live herdados (Mercado Pago HTTPS `live_mode: true`, Google Sign-In, `ML_ACCESS_TOKEN`, aba `"Em Desenvolvimento"`, `axe-core`/`cypress-axe` e cron do k6).

### 25.5 Confronto com Arquivos do Projeto e Testes — Ajustes Complementares (08/12/2026)

Em nova revisão posterior ao commit `fd26f74f`, todas as `8` oportunidades (`OP-22` a `OP-29`) foram confrontadas item a item com os arquivos reais do projeto, workflows e suítes de testes.

- **Itens confirmados em 100% de conformidade entre doc, código e testes:** `cypress.config.js` + `cypress-config.test.js`; `lib/api/rate-limit-keys.js` (`45` prefixos) + `rate-limit-keys.test.js`; `scripts/maintenance/check-mp-production-readiness.js` + `.test.js`; `pages/api/admin/internal-products.js` + `internal-products.test.js` (`PUT` parcial sem `.default()` e igualdade exata); `lib/domain/orders.js` (`paid_at`/`cancelled_at`, migration `026`) + `orders.db.test.js` + `minha-conta.test.js`; os `6` consumidores públicos client-side com `{ cache: 'no-cache' }` e suas `6` suítes unitárias; `docs/AGENTS_OPERACAO.md`; e `AGENTS.md` (`L4`, `L57`, `§0.2.5`, `§0.3.4`, `§3`, `§6`, `§7.6`, `§7.8`, `§7.9`).
- **Divergências e lacunas reais identificadas no confronto e corrigidas:**
  1. **`tests/integration/api/products.test.js` vs `AGENTS.md` §7.9 (`OP-22`):** o mock `Number(v)` para `normalizePrice` (`L13`) convertia preços pt-BR (`'20,00'`, `'149,90'`, `'49,90'`) em `NaN` silencioso no Zod, enquanto `L365` usava `expect.objectContaining({ name: 'Meia' })` mascarando `price: NaN` no `PUT` parcial e `L373` testava `404` com corpo sem campos editáveis. O mock foi trocado pelo `normalizePrice` real de [lib/api/utils.js](../lib/api/utils.js), a asserção do `PUT` foi convertida para igualdade exata (`{ name: 'Meia', price: 20 }`) e foram adicionados testes de `PUT` parcial (`{ published: true }`) e `400` real (`NO_DATA_TO_UPDATE`), espelhando [pages/api/products.js](../pages/api/products.js).
  2. **Chave inexistente e links sem âncora em `docs/ARQUITETURA_SITE_PRIVADO.md` (`OP-24`):** `§4.7 L134` mencionava `home_title`, chave inexistente no código (apenas `site_title` é usada em `pages/admin.js`, `pages/index.js` e `pages/api/settings.js`). Corrigido para `` `site_title` `` e adicionados hyperlinks para `ADR-0027`, `ADR-0032` e `ADR-0017` (além de `ADR-0050` em [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md)).
  3. **Âncora omitida em `AGENTS.md` §7.1 (`OP-22`):** adicionada `tests/integration/api/status.test.js` à lista de arquivos vigiados pelo canário em [scripts/bench/ground-truth.js](../scripts/bench/ground-truth.js), mantendo `101` linhas próprias e os `3` blocos gerenciados intactos byte a byte.
  4. **Comentários defasados em [.github/workflows/test-db-coverage.yml](../.github/workflows/test-db-coverage.yml) (`OP-23` / `§24` item 3):** atualizadas as linhas `4` e `47` de `115` para **`118` testes** (total real das `14` suítes `tests/integration/domain/*.db.test.js`).
  5. **Blindagem contínua anti-regressão (`OC-30` / `OP-24`, `OP-27`, `OP-28`):** criada a suíte [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) para travar no CI concisão e blocos de `AGENTS.md`, leitura única (`≤ 46.080` bytes formatados e `≤ 850` chars/linha), paridade de permissões com `lib/domain/permissions.js`, IDs `#1`–`#25`, ausência de `home_title`, contrato `{ cache: 'no-cache' }` nos `6` consumidores reais e `0` links relativos quebrados nos `3` documentos.


### 25.6 Diagnóstico da Pendência OC-29 — Hook `session-end`, `ended: false` e Auto-Handoffs no `Stop` (08–09/12/2026)

Em investigação solicitada sobre a pendência residual de `OC-29` (`§12`, `§13`, `§24` item 1, `§25.1` e `§25.4`), todo o conteúdo documentado em [docs/melhoria_agente.md](melhoria_agente.md) foi confrontado com a especificação local de hooks do Antigravity, as configurações versionadas do projeto ([AGENTS.md](../AGENTS.md), [.ai-memory.toml](../.ai-memory.toml), `.agents/skills/ai-memory-*`) e os registros diretos de observações, páginas de sessão e handoffs no MCP `ai-memory` (`process:ai-memory/3.7.4`).

- **Confronto direto com os arquivos e especificação de hooks:**
  1. **Especificação oficial de hooks do Antigravity (`/home/gus/.gemini/antigravity/builtin/skills/agy-customizations/docs/hooks.md`, L65–107 e L421–468):** o Antigravity suporta exclusivamente **`6` eventos** de ciclo de vida (`SessionStart`, `PreToolUse`, `PostToolUse`, `PreInvocation`, `PostInvocation` e `Stop`). **Não existe evento `SessionEnd`** no contrato do cliente, e o evento `Stop` dispara ao término do loop de execução de **cada turno** (ex.: `terminationReason: "NO_TOOL_CALL"`), não apenas no encerramento definitivo da sessão.
  2. **Configuração local do repositório sem defeito:** [.ai-memory.toml](../.ai-memory.toml) (`37` linhas) contém apenas `workspace = "pessoal"`, `project = "caminhar"`, `drop_subagent_captures = "false"`, `[briefing]` (`inject_on_session_start = "true"`, `max_chars = 4000`) e `[capture].ignore_paths` — não existe parâmetro de repositório para controlar `session-end` ou desativar auto-handoffs; não há `.agents/hooks.json` no repositório; e as skills `.agents/skills/ai-memory-*` correspondem à instalação padrão do plugin.
  3. **Confronto histórico das sessões `antigravity-cli` e `open-code` no `ai-memory` (`memory_read_session_observations` e `memory_read_page`):**
     - A contagem **`6` de `7`** sessões `antigravity-cli` da janela com `ended: false` informada em `§12` (`L1885`) está **confirmada nos registros atuais**:
       - `be8acc89` (`02/12`, `started_at: 22:11:56Z`): único caso `ended: true` (`session-end` em `04/12 20:31:30Z` sem turnos posteriores).
       - `d07e7800` (`02/12`, `ai-memory/3.6.7`), `ef62e5d6` (`02–03/12`, `ai-memory/3.7.0`) e `27491f5b` (`05/12`, `ai-memory/3.7.3`): embora tenham recebido um evento `session-end` após janelas de inatividade (`~5h28m`–`~7h53m`), registrando `ended_at` na fotografia inicial da página de sessão, receberam novos turnos (`stop`) posteriores ao `session-end`, voltando ao estado `ended_at: null` (`ended: false`).
       - `5a6eb218`, `50db3362`, `9db1d591` (`08/12`) e a sessão corrente `c59eb077` (`08–09/12`), todas sob **`process:ai-memory/3.7.4`**: passaram a registrar **`0` eventos `session-end`**, mantendo `ended_at: null`, emitindo imediatamente em `sessions/<id>.md` o aviso `"A stop was recorded but no session end; the session may have exited mid-task."` e gerando um **handoff `open` automático** (`"Continue from last request: ..."`) ~`500–700 ms` após cada `stop` (comportamento reproduzido `5` vezes ao vivo na sessão `c59eb077`: `01a2580c`, `01a2581d`, `01a25853`, `01a25877` e `01a2587d`). Em `08/12`, também sessões `open-code` sob `ai-memory/3.7.4` (`87122041` e `536fd247`) exibiram o mesmo aviso de ausência de `session-end` após `stop`.
- **Causa raiz e reclassificação da pendência (`§24` item 1):**
  - **Causa raiz dupla, externa ao repositório Caminhar:** (a) ausência estrutural do evento `SessionEnd` no contrato de hooks do Antigravity (`Stop` por turno) combinada com (b) a política do `ai-memory 3.7.4` de tratar `stop` sem `session-end` como possível interrupção no meio da tarefa, mantendo `ended: false` e criando auto-handoffs a cada encerramento de turno (sendo apenas inferência — `NÃO DETERMINADO` diretamente nos binários do container sem código-fonte — se os `session-end` anteriores à `3.7.4` vinham de varredura de inatividade no servidor).
  - **Reclassificação:** o item 1 de `§24` deixa de ser falha de hook configurável no projeto e passa a **diagnosticado como limitação arquitetural externa (Antigravity + `ai-memory 3.7.4`)**, mitigada operacionalmente em [AGENTS.md](../AGENTS.md) §3 e documentada na wiki `ai-memory` (`gotchas/antigravity-sem-hook-session-end-gera-auto-handoff-no-stop.md`), permanecendo [ARQUITETURA_SITE_PRIVADO.md](ARQUITETURA_SITE_PRIVADO.md) e [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) inalterados.
- **Limitações registradas e conferência opcional no host pelo operador:**
  - Por proteção explícita de acesso e sandbox, `~/.gemini/config/hooks.json` (leitura negada pelo usuário), `~/.gemini/antigravity/hooks.json` (regra de proteção do sistema) e `/home/gus/.local/bin/ai-memory` (sem `/var/run/docker.sock` no sandbox) não foram inspecionados nesta execução.
  - Caso o operador deseje confirmar localmente no host fora do sandbox ou ajustar/reportar upstream no `ai-memory`, pode executar apenas comandos de leitura/consulta:
    - `jq '.' ~/.gemini/config/hooks.json` (verificar eventos configurados para `antigravity-cli`);
    - `ai-memory --version` e inspeção da configuração/flags de auto-handoff no `ai-memory` (ou abertura de issue em `akitaonrails/ai-memory` solicitando flag para suprimir auto-handoff em `stop` para `antigravity-cli` enquanto o cliente não emitir `SessionEnd`).
  - **Observação transparente:** enquanto essa limitação externa existir no host, o próprio encerramento da resposta final do agente continuará disparando `Stop`, podendo gerar um novo auto-handoff no `ai-memory` após o cancelamento feito durante o turno.


### 25.7 Confronto e Encerramento Operacional da Pendência §24 Item 4 — Migration `026` e Checklist de Deploy (08/12/2026)

Em confronto direto da pendência residual de `§24` item 4 ([docs/melhoria_agente.md](melhoria_agente.md), L2251: snapshot pós-`e28677c1` + `npm run migrate` / `npm run validate-schema` para [026-orders-status-timestamps.js](../scripts/migrations/026-orders-status-timestamps.js), [ADR-0059](adr/0059-orders-status-timestamps-paid-at-and-cancelled-at.md) em staging/produção) com o repositório atual, verificou-se:

- **O que já estava concluído ou coerente no código:**
  1. **Snapshot pós-`e28677c1`:** já incorporado em [logs/github-actions-snapshot.json](../logs/github-actions-snapshot.json) (`2026-12-09T01:38:13Z`), cobrindo `e28677c1`, `fd26f74f` e `22d35a1d` (`0` falhas ativas).
  2. **Staging/produção ainda não existem:** [DEPLOY_proxy_e_IP.md](DEPLOY_proxy_e_IP.md) §0 declara que o projeto está exclusivamente em desenvolvimento, sem ambiente remoto de staging/produção ou workflow de deploy em `.github/workflows/`. No banco local de desenvolvimento, [PROJECT_data.md](PROJECT_data.md) (`§13`), [README.md](../README.md) e [CHANGELOG.md](../CHANGELOG.md) registram `26/26` migrações aplicadas em `08/12/2026`.
  3. **Cadeia completa da migration `026` alinhada:** [026-orders-status-timestamps.js](../scripts/migrations/026-orders-status-timestamps.js) (idempotente com `ADD COLUMN IF NOT EXISTS`, backfill `COALESCE`, `ANALYZE orders`, `down()` reversível e sem `BEGIN`/`COMMIT` internos), `EXPECTED_SCHEMA.orders` em [validate-schema.js](../scripts/validate-schema.js), `tableSchemas.orders` em [lib/crud/crud.js](../lib/crud/crud.js), `5` fluxos de escrita em [lib/domain/orders.js](../lib/domain/orders.js), UI com fallback defensivo em [pages/minha-conta.js](../pages/minha-conta.js) e prova em banco real em [orders.db.test.js](../tests/integration/domain/orders.db.test.js) (`§679–763`).
- **Divergências e lacunas reais identificadas no confronto e corrigidas nesta rodada:**
  1. **Comando inexistente `npm run init-db`:** [validate-schema.js](../scripts/validate-schema.js) (`L119`) e [init-server.js](../scripts/init-server.js) (`L50`) citavam `npm run init-db`, inexistente em [package.json](../package.json). Corrigido para **`npm run migrate, npm run db:init`** / **`npm run db:init`**.
  2. **Omissão de banco/migrações no checklist oficial de deploy:** [DEPLOY_proxy_e_IP.md](DEPLOY_proxy_e_IP.md) (`§8`) passou a incluir os itens `5`–`8` obrigatórios antes do `npm start` (`npm run backup:create` → `npm run migrate:status` → `npm run migrate` → `npm run validate-schema` → `npm run db:init` apenas no primeiro bootstrap), ancorando explicitamente a `026-orders-status-timestamps` ([ADR-0059](adr/0059-orders-status-timestamps-paid-at-and-cancelled-at.md)) contra erro SQL `42703`.
  3. **Defasagem em [PROJECT_scripts.md](PROJECT_scripts.md):** atualizados `migrate.js` (`257 → 315 linhas` + `withMigrationLock`), `validate-schema.js` (`19` tabelas de `EXPECTED_SCHEMA`, incluindo `orders` com `paid_at`/`cancelled_at` e sugestão `db:init`) e a tabela resumo (`Migrações: 27 → 29` cobrindo `000`–`026` exceto `010`; `Total: 106 → 108`).
  4. **Cobertura unitária de regressão da `026`:** [validate-schema.test.js](../tests/unit/scripts/validate-schema.test.js) ganhou reset isolado de mocks por teste e casos para colunas ausentes (`orders.paid_at`/`cancelled_at` + sugestão `npm run migrate, npm run db:init`) e tabela ausente (`orders`); [migrate.test.js](../tests/unit/scripts/migrate.test.js) passou a cobrir `up`/`down` idempotentes da migration `026`.
- **Limitação ambiental registrada e reclassificação de `§24` item 4:** no sandbox sem acesso ao PostgreSQL do host, `npm run validate-schema` retorna `connect ECONNREFUSED 127.0.0.1:5432` (não determinável diretamente sobre o daemon local a partir do sandbox). A pendência `§24` item 4 fica reclassificada como **concluída no snapshot e no checklist oficial de deploy ([DEPLOY_proxy_e_IP.md](DEPLOY_proxy_e_IP.md) §8 itens `5`–`8`), aguardando apenas a criação/primeiro deploy de ambiente remoto (inexistente em §0)**.


---

# Relatório de Auditoria Semanal — Ciclo 6 (15/12/2026)
## Fluxo de Trabalho do OpenCode e Antigravity e Plano de Melhoria dos Agentes

## 1. Identificação da Auditoria
- **Projeto:** O CAMINHAR COM DEUS (`/home/gus/projetos/Caminhar`)
- **Data e Horário da Execução:** 15/12/2026, 07:39:13 (America/Sao_Paulo) (`2026-12-15T10:39:13Z`)
- **Período Analisado:** de 08/12/2026, 07:39:13 até 15/12/2026, 07:39:13 (America/Sao_Paulo)
- **Amplitude Efetiva:** 7 dias completos (168 horas retroativas).
- **Agentes Avaliados:** OpenCode (`oh-my-opencode-slim`, preset `zen`) e Antigravity (Google DeepMind).
- **Modo de Execução:** **Exclusivamente análise, diagnóstico e elaboração do Plano de Ação.** Nenhuma implementação foi aplicada em `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, código-fonte, testes, workflows, configurações ou `ai-memory`. Único arquivo atualizado: `/home/gus/projetos/Caminhar/docs/melhoria_agente.md`.

---

## 2. Período Analisado
- **Data/Hora da Execução:** `15/12/2026, 07:39:13` (`America/Sao_Paulo`, `-03:00`)
- **Data/Hora Inicial do Período:** `08/12/2026, 07:39:13` (`America/Sao_Paulo`, `-03:00` / `2026-12-08T10:39:13Z`)
- **Data/Hora Final do Período:** `15/12/2026, 07:39:13` (`America/Sao_Paulo`, `-03:00` / `2026-12-15T10:39:13Z`)
- **Quantidade de Dias Efetivamente Abrangidos:** `7` dias completos (`168` horas).
- **Corte Estrito de Fronteira e Sobreposição Parcial com o Ciclo 5:**
  - Commits anteriores ao corte exato de `168h` (como `37c4fb39` em `08/12 01:38:52 -03:00` e `3ca1303a` em `07/12 23:57:54 -03:00`) foram excluídos das evidências operacionais.
  - Como o Ciclo 5 encerrou em `08/12 20:31:03 BRT`, há uma faixa de sobreposição de `12h52m` (`08/12 07:39:13` → `08/12 20:31:03 BRT`, contendo `9` commits: `97b91ccc` a `e28677c1`). Os **`31` commits** da janela estrita são contabilizados integralmente (`9` na faixa de sobreposição + **`22` commits exclusivos pós-Ciclo 5**, de `fd26f74f` em `08/12 21:37:52 BRT` até `d6350a37` em `14/12 08:48:32 BRT`), mas ocorrências já encerradas no Ciclo 5 (`OC-21`–`OC-31`, como `42P18` em `ccf4fe43` e micro-commits de `08/12`) **não são duplicadas** — somente eventos novos ou efeitos detectados depois do Ciclo 5 (ex.: `PR-05` em `12/12`) compõem `OC-32`–`OC-41`.
- **Diferenciação Estrita entre Referências e Evidências:**
  - **Referências estruturais (consultadas integralmente, independentemente da data de modificação):** `/home/gus/projetos/Caminhar/AGENTS.md` (`279` linhas úteis / `280` linhas com quebra final, `102` linhas próprias antes de `<!-- ai-memory:start -->`, `31.161` B brutos / `32.454` B formatados), `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (`253` linhas úteis, `39.967` B brutos / `41.130` B formatados; última atualização `2026-12-12`) e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (`206` linhas úteis, `37.753` B brutos / `38.681` B formatados; última atualização `2026-12-12`), complementadas por `docs/AGENTS_OPERACAO.md`, `CLAUDE.md`, `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/*_append.md`, `.github/workflows/{test-coverage,test-db-coverage,load-tests}.yml`, `jest.config.js`, `jest.config.db.js`, `tests/unit/tests-hygiene/{agent-docs-contract,css-tokens}.test.js`, `scripts/bench/{ground-truth,copia}.js` e `package.json`.
  - **Evidências operacionais (exclusivamente dos últimos 7 dias):** `31` commits no Git (`97b91ccc`..`d6350a37`, sendo `22` exclusivos pós-Ciclo 5), `3` ADRs novos pós-Ciclo 5 (`0060`, `0061`, `0062`) + `ADR-0059` na sobreposição + adendos em `ADR-0008` (`09–10/12`) e `ADR-0035` (`08/12`), `CHANGELOG.md`, `docs/retorno_da_semana.md`, `docs/melhoria_design.md`, `93` runs do GitHub Actions na janela em `logs/github-actions-snapshot.json` (`capturedAt: 12/12 21:43:28 BRT`), `27` sessões anteriores capturadas pelo MCP `ai-memory` (excluindo a sessão corrente `7b89f081`, somando `6.757` observações, `47` páginas atualizadas, `8` gotchas novos/atualizados, `1` warning em `_lint/report.md` e `2` handoffs abertos), logs locais de `12/12` (`tests-output.log`, `coverage-output.log`, `eslint.log`, `diag-actions-cron.log`) e gates estáticos/canários executados ao vivo em modo somente leitura em `15/12/2026`.

### Atualização de Status dos Itens Abertos do Ciclo 5 (§24 e §25)

| Item do Ciclo 5 | Situação em 08/12 (§24 / §25) | Status atualizado em 15/12/2026 | Evidência na janela (08/12 07:39 → 15/12 07:39) |
|---|---|---|---|
| **OP-22 a OP-29** (Plano do Ciclo 5 nos 3 docs) | Executadas e validadas (`fd26f74f`, `22d35a1d`, `c148095f`) | **Encerradas e comprovadas em operação** | `agent-docs-contract.test.js` (`4/4`) verde; `ARQUITETURA_SITE_PRIVADO.md` mantido em `41.130 B` formatados (leitura única até `§9`); micro-commits exclusivos de Run ID no `CHANGELOG.md` caíram de `12/42` (`28,6%`) para **`0/22` (`0%`)** pós-Ciclo 5; guardrail anti-pendência-fantasma (`OP-25`) impediu reabertura em `d6350a37`. |
| **§24 #1.** Handoffs obsoletos e hook `session-end` (`OC-29`) | `5` handoffs cancelados; causa externa diagnosticada em `§25.6` (`ai-memory 3.7.4`) | **Evoluída sob `ai-memory 3.7.5` (`OC-39`)** | `7/27` sessões anteriores ficaram `ended: false` (`4` `open-code` + `3` `antigravity-cli`); em `15/12 10:38–10:39Z` foram abertos `2` auto-handoffs (`01a27948` em `open-code` `abe30ff0` 1 s após cancelar handoffs, e `01a27949` no encerramento tardio de `d07e7800` de `02/12`). `_lint/report.md` voltou a ter `1` warning (`duplicate` estrutural). |
| **§24 #2.** Estabilidade do `oracle` e catálogo Zen (`OC-28` / ADR-0008) | Monitoramento manual de `mimo`; atualizado em `09–10/12` (`c67ba24e`, `c8af84dc`) | **Mitigada na troca; volatilidade externa persiste (`OC-38`)** | `flint-40b-free` saiu do catálogo e `tinsel-alpha-free` respondeu `410 ModelDeprecated`; `oracle` migrou para `muse-ember-1.1-free` (`3/3` em `50 s`, `0` erro, `5×` mais rápido que `mimo`); `flint-v1.1-free` medido em `10/12` (`440 s`, treina no free) descartado; `mimo` segue reserva documentada. |
| **§24 #3.** Comentário `115 → 118` em `test-db-coverage.yml` | Corrigido para `118` em `22d35a1d` (`§25.5`) | **Reaberta por evolução real (`118 → 119`) (`OC-35`)** | Commit `9f21cf65` (`12/12`, `5.20`) adicionou teste `SAVEPOINT` em `orders.db.test.js`, levando a suíte DB para `14` arquivos / `119` testes; linhas `4` e `47` de `test-db-coverage.yml` ainda citam `118 testes`. |
| **§24 #4.** Snapshot pós-`e28677c1` e migration `026` no deploy | Encerrada em `§25.7` (`a2f8b10c`, `DEPLOY_proxy_e_IP.md` §8 itens `5`–`8`) | **Encerrada no checklist; snapshot recapturado até `39ae7f32` em `16/12/2026`** | Checklist oficial de deploy atualizado (`a2f8b10c`); snapshot até `cd30681b` (`12/12 21:43 BRT`) foi substituído pela captura manual de `16/12 06:02 BRT` (`71/71` `success` na janela `09/12`–`16/12`), pela captura automática do cron externo às `06:16 BRT` (`74` runs, `3` ainda `in_progress`) e pela recaptura manual às `06:23 BRT` (`capturedAt: 2026-12-16T09:23:40.601Z`) já com **`74/74` `success`**, incorporando `c11b8cb1`, `d6350a37`, `aaa78683`, `ef884fb4`, `db0f8542` e os k6 `#72`–`#74` (ver `§24` #4). |
| **§24 #5.** Pendências externas herdadas (MP go-live, cron `orders:expire`, k6, Google `H1`/`H4`/`H6`, `ML_ACCESS_TOKEN`, `"Em Desenvolvimento"`, `axe-core`) | Pendente | **Parcialmente resolvida (`orders:expire`, k6, Google `H1`/`H6`/preflight `H4` e código/docs de `ML_ACCESS_TOKEN`); etapas estritamente externas permanecem** | **Resolvido:** `orders:expire` automático ([ADR-0062](adr/0062-order-expiration-scheduler-in-server-process.md)); cron k6 ([ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md)); e fechamento acionável de `H1`/`H4`/`H6` + `ML_ACCESS_TOKEN` em `17/12/2026` ([ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)). **Externos/produto:** MP `live_mode: true`, Console/smoke prod `H4`, futura senha `H6`, app OAuth `ML_ACCESS_TOKEN` (`6h`), `"Em Desenvolvimento"`, `axe-core` e resumo de `Audit Dependencies`. |

---

## 3. Objetivo da Análise
Executar uma análise profunda, completa, criteriosa e restrita às evidências operacionais dos últimos 7 dias sobre todo o fluxo de trabalho do **OpenCode** e do **Antigravity** no projeto Caminhar, confrontando a operação real com as instruções normativas de `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` e `docs/ARQUITETURA_SITE_PUBLICO.md`, avaliando a integração entre as documentações, verificando mecanismos de prevenção e correção e elaborando um **Plano de Ação detalhado e revisado** para os três arquivos de referência — sem executar nenhuma implementação nesta etapa.

---

## 4. Fontes Consultadas e Evidências Disponíveis
1. **Referências estruturais e configurações de agentes (lidas integralmente):**
   - `/home/gus/projetos/Caminhar/AGENTS.md` (L1–279), `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (L1–253) e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (L1–206).
   - `docs/AGENTS_OPERACAO.md`, `CLAUDE.md`, `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/{orchestrator,explorer,designer,fixer,oracle}_append.md`.
   - `.github/workflows/{test-coverage,test-db-coverage,load-tests}.yml`, `jest.config.js`, `jest.config.db.js`, `package.json`, `tests/unit/tests-hygiene/{agent-docs-contract,css-tokens}.test.js`, `scripts/bench/{ground-truth,copia}.js` e `docs/melhoria_agente.md` (Ciclos 1–5 preservados).
2. **Histórico Git estritamente dos últimos 7 dias (`31` commits cronológicos, de `08/12 08:05` a `14/12 08:48 BRT`):**
   - **08/12 — faixa de sobreposição com o Ciclo 5 (`9` commits já auditados no Ciclo 5):** `97b91ccc`, `f45b6586`, `a66ae83c`, `ff03d38d`, `ccf4fe43` (`ADR-0059`), `0ef83d4c`, `bc01db1b`, `b8f9462f`, `e28677c1`.
   - **08/12 — pós-Ciclo 5 (`4` commits):** `fd26f74f` (*ATT - Agente - Ocorrencias OC-21 a OC-31*, fechamento do Ciclo 5), `22d35a1d` (*ATT - Agente - OP-22 a OP-29*, `agent-docs-contract.test.js` + `products.test.js` + `test-db-coverage.yml` `118`), `c148095f` (*ATT - AI-MEMORY Agente*, diagnóstico `OC-29` §25.6 + `AGENTS.md` §3 L68), `a2f8b10c` (*ATT - AT-MEMORY Banco em staging/produção*, §25.7 + `DEPLOY_proxy_e_IP.md` §8 + fix `init-db` → `db:init`).
   - **10/12 (`5` commits):** `c67ba24e` (*ATT - Agent - oracle to muse-ember and 09/12 bench evidence*, `oracle` → `muse-ember-1.1-free`, `ADR-0008` §09/12), `c8af84dc` (*ATT - Agent - measure flint-v1.1 on oracle, no role change*), `afa9cfa5` (*ATT - Tests - per-file coverage gates and S8 scenario test*, `ADR-0060`, exclusão `*.db.test.js` no jsdom + thresholds por arquivo/DB), `a757a470` (*ATT - Ajuste Teste Bench*, bump `next 16.5.0 → 16.5.1`/`cypress 16.5.1`/`knip 6.55.0` + recalibração `explorer`), `e1a7ca99` (*Fix bench false positives: HEAD fixture for fixer and memory detector by real call*).
   - **11/12 (`2` commits):** `892a31c8` (*ATT - OCOR-2026-12-10-03, OCOR-2026-12-02-04*, `ADR-0061` cadência k6 + `load-tests-workflow.test.js`), `fd200596` (*ATT - 5.18 a 5.23*, `Verify Zero Skipped Tests` jsdom, PR comment dinâmico, fix `return await` em `pages/api/products.js`, cobertura `5.20`–`5.23`).
   - **12/12 (`10` commits):** `5625b88d` (*ATT - Cancelamento Automático*, `ADR-0062` `instrumentation.js` + `lib/maintenance/order-expiration-scheduler.js`), `dce197e1` (*ATT - Skills and Package*, bump `eslint 10.17.0`/`jsdom 31.2.0`/`@babel 8.1.7` + skills), `22de4d4c` (*ATT - summary.md*, persistência do digest k6 no artifact), `b222b7d2` (*ATT - K6 summar.md*, evidência Run `#71`), `8f4bd29b` (*ATT - Acompanhamento de margem < 1 pp*, fechamento folga ADR-0060), `9f21cf65` (*ATT - Complemento opcional em orders.db.test.js (5.20)*, teste `SAVEPOINT`, `119` testes DB), `26d92fea` (*ATT - Melhoria Design - Ciclo 3*, auditoria Design), `039d5610` (*ATT - 3 de implementação/design, e 3 de processo*, fechamento `DS-08`–`DS-10` / `PR-08`–`PR-10`), `cd30681b` (*ATT - PR-05, Defeitos residuais reais no par irmão, Lacunas na blindagem de testes*, `AGENTS.md` §5/§7.2 + `*_append.md` + `agent-docs-contract.test.js` `4/4` + `css-tokens.test.js` `18/18`), `c11b8cb1` (*ATT - 3 referências CSS legadas*, limpeza allowlist `#17` preservando `BaseCard.module.css:130`).
   - **14/12 (`1` commit):** `d6350a37` (*ATT - Verify Design Cycle 3 actions and correct css-tokens invariant count*, reconciliação `15 → 18` invariantes em `docs/PROJECT_tests.md` + `docs/melhoria_design.md`).
3. **ADRs e relatórios produzidos/atualizados na janela:**
   - `3` novos ADRs pós-Ciclo 5 (`0060`, `0061`, `0062`) + `ADR-0059` (na faixa de sobreposição), 100% aderentes a `docs/adr/template.md` e indexados em `docs/adr/README.md`, mais adendos em `ADR-0008` (`09–10/12`) e `ADR-0035` (`08/12`), `CHANGELOG.md`, `docs/retorno_da_semana.md`, `docs/melhoria_design.md` e `docs/DEPLOY_proxy_e_IP.md`.
4. **MCP `ai-memory` (ativo ao vivo nesta sessão, escopo `workspace="pessoal"`, `project="caminhar"`):**
   - `memory_briefing`, `memory_handoff_list`, `memory_read_page` (`_lint/report.md`, `gotchas/{arquitetura-docs-limite-de-850-caracteres-por-linha,return-sem-await-em-try-catch-api-handler,jest-jsdom-0-skipped-nao-significa-db-testado,bench-conferir-restaura-arvore-e-apaga-edicoes}.md`, `notes/{reconciliacao-verificacao-ciclo-3-2026-12-14,auditoria-design-ciclo-3-2026-12-12,auditoria-semanal-2026-12-10,bench-ground-truth-explorer-next-16-5-1-2026-12-10,2026-12-12-complemento-db-5.20-savepoint-orders}.md`, `decisions/{2026-12-12-fechamento-margem-residual-gates-adr-0060,2026-12-12-digest-k6-persistido-no-artifact}.md`, `sessions/{140219ae,cfa8eed9,c2203ecd,26a4bb95,eb5d1bed}.md`) e `memory_read_session_observations` (`abe30ff0`, `d07e7800`, `f2c31567`, `1c86ccf9`, `3b6e0b41`, `a4d91963`, `bcf91a1f`, `f998580b`, `5f8f9998`, `e63fa56d`, `6248f414`, `6ff0986b`, `1a074fa1`, `5aef1256`, `a7c6cb60`, `40e7cb5f`).
   - Total estritamente na janela (excluindo a sessão corrente `7b89f081`): **`27` sessões anteriores** (`16` `open-code` [`10` principais + `6` subagentes] e `11` `antigravity-cli`), **`6.757` observações**, **`47` páginas atualizadas**, **`1` warning** em `_lint/report.md` (`duplicate` estrutural + `23` `stale (info)`) e **`2` handoffs abertos** (`01a27948`, `01a27949`).
5. **Snapshot de CI e logs locais (`12/12/2026`):**
   - `logs/github-actions-snapshot.json` (`capturedAt: 12/12 21:43:28 BRT`, até `cd30681b`): **`93` runs** na janela estrita — **`93/93` `success` (`100%` de aprovação, `0` falhas!)**: `Lint & Test Coverage Gate` `29/29`, `Test Coverage Gate (banco real)` `29/29`, `E2E Isolated (Cypress)` `29/29`, `Load Tests (k6)` `6/6`.
   - `logs/coverage-output.log` (`12/12 23:37 BRT`): `272/272` suítes, `2.572/2.572` testes, `6/6` snapshots, `0` skipped, cobertura global **`98,24%` Stmts/Lines | `90,63%` Branch | `97,79%` Funcs**, `0` ruídos de console (`exit=0`).
   - `logs/tests-output.log` (`12/12 21:40 BRT`, `cd30681b`): `272/272` suítes, `2.571/2.571` testes, `0` skipped, `0` ruídos (`exit=0`); `logs/eslint.log`: `0` erros/avisos (`exit=0`).
6. **Confronto direto no código-fonte e execução ao vivo de gates somente leitura (`15/12/2026`):**
   - Confronto direto em `lib/api/rate-limit-keys.js` (`45` entradas em `ENDPOINT_LIMITS`), `pages/minha-conta.js`, `pages/api/{posts,musicas,settings,products}.js`, `jest.config.js`, `jest.config.db.js`, `.github/workflows/{test-coverage,test-db-coverage}.yml`, `tests/unit/tests-hygiene/{agent-docs-contract,css-tokens}.test.js`, `scripts/bench/{ground-truth,copia}.js` e `.opencode/oh-my-opencode-slim.json`.
   - Gates estáticos ao vivo: `npm run lint` (`0`), `npm run lint:chars` (`0` em `870` arquivos), `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`, `0`), `npm run security:check-sql` (`0` em `284` arquivos), `npm run security:check-credentials` (`0` em `119` arquivos), `npm run models:check` (`EXIT=2`, `status: NÃO VERIFICADO`, `spawnSync opencode ENOENT`, preset local `zen` sintaticamente válido com `6` modelos e `1` reserva), e **`15/15` suítes Jest** de canário/higiene/workflows (**`125/125` testes aprovados**, incluindo `agent-docs-contract.test.js` `4/4`, `css-tokens.test.js` `18/18` e `bench-ground-truth.test.js` `16/16`).

---

## 5. Limitações Encontradas Durante a Investigação
1. **Snapshot remoto do CI defasado em `2` commits e `2` dias de cron k6:** `logs/github-actions-snapshot.json` foi capturado em `12/12 21:43:28 BRT` (até `cd30681b`). Sem acesso de rede no sandbox para rodar `npm run diag:actions:snapshot`, o resultado remoto no GitHub Actions dos commits `c11b8cb1` (`12/12 23:45 BRT`) e `d6350a37` (`14/12 08:48 BRT`), bem como os runs diários de `Load Tests (k6)` de `13–15/12`, permanece `NÃO DETERMINADO` a partir do snapshot local (embora validados localmente pelos respectivos registros e pelos gates ao vivo hoje). **Superada em `16/12/2026`:** `npm run diag:actions:snapshot` foi executado no host com rede às `06:02 BRT` (`71/71` `success` na janela `09/12`–`16/12`, incluindo `c11b8cb1`, `d6350a37`, `aaa78683`, `ef884fb4`, `db0f8542` e os k6 `#72`–`#74`) e, às `06:16 BRT`, o cron externo do host sobrescreveu `logs/github-actions-snapshot.json` (`74` runs, `3` ainda `in_progress` de `39ae7f32`); após a conclusão dos `3` em `success`, nova captura manual às `06:23 BRT` fechou o snapshot com **`74/74` `success`** (`capturedAt: 2026-12-16T09:23:40.601Z`), encerrando o `NÃO DETERMINADO` deste item (ver `§24` #4).
2. **Catálogo vivo do OpenCode não verificável fora do host (`EXIT=2`):** no ambiente do Antigravity, `npm run models:check` retorna `status: NÃO VERIFICADO` (`spawnSync opencode ENOENT`); a última consulta viva do catálogo consta nos commits `c67ba24e`/`c8af84dc` (`09–10/12`, `ADR-0008`).
3. **Atribuição de commits sem sessão explícita (`NÃO DETERMINADO`):** todos os `31` commits usam autor Git único (`caminhar`). O `ai-memory` permitiu atribuir com segurança quase todas as entregas entre `open-code` e `antigravity-cli`, mas commits pontuais sem sessão dedicada visível (ex.: `dce197e1` *ATT - Skills and Package*) permanecem `NÃO DETERMINADO` quanto à autoria direta do operador ou de um agente.
4. **Ambiente sandbox sem daemon Docker e sigilo de `.env*`:** as `14` suítes `*.db.test.js` (`119` testes) não foram reexecutadas localmente no sandbox (plenamente compensadas por `29/29` runs verdes do `Test Coverage Gate (banco real)` no snapshot e pela execução real em Docker registrada na sessão `5f8f9998` em `12/12`), e nenhum arquivo `.env*` ou segredo foi lido (`AGENTS.md` §6).
5. **Memória tratada como evidência histórica não confiável:** todas as informações obtidas via MCP `ai-memory` foram cruzadas contra código-fonte, Git, ADRs e logs antes de entrar neste diagnóstico (`AGENTS.md` §3).

---

## 6. Compreensão da Estrutura Atual dos Agentes
- **`AGENTS.md` (constituição operacional única):** lido por OpenCode (`oh-my-opencode-slim`), Antigravity e Claude Code (via `CLAUDE.md` `@AGENTS.md`). Possui **`102` linhas próprias** (teto `105` travado por `agent-docs-contract.test.js`) seguidas de `3` blocos gerenciados intactos (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`). Centraliza mapa de consulta (`§0.1`), governança documental (`§0.2`), roteiro de execução (`§0.3`), idioma (`§1`), papéis (`§2`), memória/ADRs (`§3`), design (`§4`), checklist front-end reforçado contra `PR-05` (`§5`), segurança de rotas (`§6`) e Definição de Pronto (`§7.1`–`§7.9`).
- **OpenCode (`oh-my-opencode-slim`):** opera no `preset: "zen"` atualizado em `09–10/12` (`orchestrator`: `deepseek-v4.1-flash-free` + reserva `nemotron-3.5-super-vl-free`; `oracle`: **`muse-ember-1.1-free`** [reserva documentada `mimo-v2.6-flash-free`]; `explorer`: `hy4-flash-free`; `designer`: `big-pickle`; `fixer`: `iceman-free`; `small_model`: `hy4-flash-free`). Permissões de rede e bloqueios `edit`/`ast_grep_replace` (`explorer`/`oracle`) vivem em `opencode.jsonc`; regras de conduta por papel vivem nos `5` arquivos `.opencode/oh-my-opencode-slim/*_append.md` (sincronizados contra `PR-05` em `cd30681b`). Na janela, delegou `6` subagentes reais (`oracle` e `fixer`) com alta disciplina.
- **Antigravity:** executa o ciclo sequencial completo (`planejamento/memória → design → implementação → revisão`, `AGENTS.md` §2), seguindo `frontend-checklist-global` + `design-system/MASTER.md`, com MCP `ai-memory` ativo ao vivo e validação local de `npm run test:e2e:isolated` (Chrome for Testing 158) e `npm run test:coverage:log`.
- **Acionamento das documentações complementares:** `AGENTS.md` §0.1 aciona `ARQUITETURA_SITE_PUBLICO.md` para área pública, `ARQUITETURA_SITE_PRIVADO.md` para `/admin` e ambos para mudanças cruzadas (`components/UI/`, `pages/styles/`, Produtos/Vendas/Contas e rotas compartilhadas). Hoje **ambos** cabem em leitura única (`≤ 46.080` B formatados) e têm sua integridade estrutural travada no CI por `tests/unit/tests-hygiene/agent-docs-contract.test.js` (`4/4`).

---

## 7. Diagnóstico do `AGENTS.md`
- **Pontos Fortes (preservar):**
  - **Eficácia comprovada das melhorias do Ciclo 5 (`OP-22`–`OP-29`) e do fechamento `PR-05` (`cd30681b`):** zero falhas nos `93` runs de CI da janela (`100%` `success`); micro-commits de `CHANGELOG.md` zeraram pós-`OP-29` (`0/22` vs `12/42` antes); o guardrail `§0.3.4` (`OP-25`) evitou reabrir as `6` ações já entregues do Ciclo 3 de Design na sessão `abe30ff0` (`d6350a37`); a regra anti-`PR-05` em `§5`/`§7.2` e nos anexos slim já está travada por `agent-docs-contract.test.js` (`4/4`).
  - Zero links quebrados e `3` blocos gerenciados preservados byte a byte.
- **Fragilidades, Lacunas e Riscos Verificados (evidências dos últimos 7 dias):**
  1. **Ausência de advertência sobre o efeito destrutivo dos conferidores do bench em `§0.3.6` (`OC-32`):** `§0.3.6` protege baterias em `/var/tmp`, mas não alerta que `scripts/bench/papeis/conferir-fixer.js` e `scripts/bench/orchestrator/conferir.js` executam `git checkout --` via `scripts/bench/arvore.js` e apagam silenciosamente alterações unstaged fora de `scripts/bench/` — incidente real em `10/12` (`cfa8eed9`/`f2c31567`) com perda de `4` docs unstaged.
  2. **Omissão dos limites travados por `agent-docs-contract.test.js` em `§0.2.5`/`§7.5` (`OC-33`):** `AGENTS.md` manda atualizar as arquiteturas em mudanças estruturais, mas não cita os tetos de `agent-docs-contract.test.js` (`≤ 46.080` B formatados e `≤ 850` chars/linha em `ARQUITETURA_*.md`, `≤ 105` linhas próprias em `AGENTS.md`), fazendo `5625b88d` (`c2203ecd`) derrubar `npm run test:ci --bail` ao deixar `L127` com `1.003` chars.
  3. **Defasagem de `§7.1` frente ao ADR-0060 e aperto estrutural (`OC-35`, `OC-41`):** `§7.1` atingiu **`1.905` caracteres** numa única linha (enquanto `AGENTS.md` já está em **`102` de `105` linhas próprias**, apenas `3` linhas de folga!) e ainda não adverte que, após `afa9cfa5` (ADR-0060), `jest.config.js` ignora `*.db.test.js` — portanto `"0 skipped"` em `npm test`/`npm run test:ci` **não** significa que as `14` suítes de banco (`119` testes) rodaram (e `jest.config.db.js` + `13` arquivos críticos possuem `coverageThreshold` próprios).
  4. **Três micro-lacunas factuais em `§3` (L68), `§6` (L91) e `§0.2.5` (L28) (`OC-36`, `OC-39`, `OC-41`):** (a) `§3` L68 fixa `"ai-memory 3.7.4"` e atribui `ended: false`/auto-handoffs só ao Antigravity, quando o serviço já está em **`3.7.5`** e produz o mesmo auto-handoff pós-turno concluído em `open-code` (`abe30ff0` em `15/12`); (b) `§6` L91 não alerta contra `return handle*(req, res)` sem `await` dentro de `try/catch` (`fd200596`, `5` linhas corrigidas em `pages/api/products.js`); e (c) `§0.2.5` não lembra de reconciliar resumos/contagens correntes ao anexar notas datadas em `docs/PROJECT_*.md`/`retorno_da_semana.md` (`8f4bd29b`, `d6350a37`).

---

## 8. Diagnóstico da Arquitetura do Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md`)
- **Pontos Fortes (preservar integralmente):**
  - **Compactação do Ciclo 5 consolidada com folga:** permanece em **`39.967` bytes brutos / `41.130` bytes formatados** (`253` linhas úteis — `4.950` B de folga abaixo do teto `46.080` B de leitura única até o final de `§9`), com **`0` linhas > `850` caracteres** (máximo `829` em L140) e `0` links quebrados.
  - **Paridade 100% verificada com o código-fonte em `15/12/2026`:**
    - `11/11` abas, ordem, barra lateral recolhível (`72px`/`260px` + drawer `≤ 1024px`), subabas e permissões em `§6` conferem integralmente com `lib/domain/permissions.js` (`agent-docs-contract.test.js` verde).
    - `§4.8` Gestão de Vendas já incorpora o agendador automático de expiração (`instrumentation.js` → `lib/maintenance/order-expiration-scheduler.js`, `ADR-0062`, `5625b88d`), as `3` datas formatadas (`Data do pedido`, `Data do pagamento`, `Data do cancelamento` — `ADR-0059`) no modal e CSV, e o rótulo unificado **`Aguardando pagamento`** (`039d5610`).
    - `§5.1` Rate Limiting confere exatamente com `lib/api/rate-limit-keys.js` (`45` entradas reais em `ENDPOINT_LIMITS`, normalização `::ffff:`, IPv6 e `rate-limit-keys.test.js`).
    - `§8` preserva todos os `25` IDs (`#1`–`#25`) e `§9` preserva todas as regras de proteção sem contradições.
- **Conclusão para o arquivo:** **nenhuma divergência, redundância ou lacuna que justifique edição.** Este arquivo **deverá permanecer preservado e inalterado**.

---

## 9. Diagnóstico da Arquitetura do Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md`)
- **Pontos Fortes (preservar):**
  - **Excelente compactação e saúde contratual:** permanece em **`37.753` bytes brutos / `38.681` bytes formatados** (`206` linhas úteis — `7.399` B abaixo do limite de leitura única), **`0` linhas > `850` caracteres** (máximo `747` em L154) e `0` links quebrados.
  - Sincronizado até `2026-12-12`: já documenta `{ cache: 'no-cache' }` nos `6` consumidores públicos (`§6`, verificado por `agent-docs-contract.test.js`), o agendador automático de expiração de pedidos (`ADR-0062` em `§3.5`), o rótulo unificado **`Aguardando pagamento`** (`039d5610` em `§5.1`), `paid_at`/`cancelled_at` (`ADR-0059` em `§5.1`) e todas as regras de proteção em `§8`.
- **Descompasso Pontual Verificado (`OC-34` → `OP-34`):**
  1. **§1.1 item 6 (`Botões`, L37) × invariante `#14` de `css-tokens.test.js` (`039d5610`):** a linha 37 ainda diz `"altura md 40px–44px / lg 48px (área ≥ 44×44px)"`. Após o fechamento do Ciclo 3 de Design (`039d5610`), `tests/unit/tests-hygiene/css-tokens.test.js` passou a **bloquear** qualquer `<Button>` em `pages/` (exceto `pages/api`) e `components/Features/` abaixo de `44px` — incluindo `size="sm"` (`32px`) e `size="md"` (`40px`) sem classe que eleve `min-height: 44px` (como `.touchButton`). Explicitar essa regra objetiva em §1.1 item 6 (e registrar que o `skip-link` para `#main-content` vale em toda página pública com `<main>`, não apenas na home `/` em §2 L46 — invariante `#13`) alinha 100% o contrato público aos `18` guardrails atuais de `css-tokens.test.js`.

---

## 10. Análise da Integração entre as Documentações
- **O que funciona com excelência e deve ser preservado:**
  - A triangulação `AGENTS.md` (processo) ↔ `ARQUITETURA_SITE_PUBLICO.md` (contrato público) ↔ `ARQUITETURA_SITE_PRIVADO.md` (contrato privado), agora **protegida por teste automatizado no CI** (`tests/unit/tests-hygiene/agent-docs-contract.test.js`), manteve ambos os documentos de arquitetura em leitura única (`38,7 KB` e `41,1 KB` formatados) mesmo após entregas relevantes como `ADR-0062` (`5625b88d`) e Ciclo 3 de Design (`039d5610`).
  - Quando uma mudança cruzou os dois ambientes (`ADR-0062` em `5625b88d` e rótulo `Aguardando pagamento` em `039d5610`), os dois documentos de arquitetura foram atualizados em sincronia no mesmo commit, respeitando `AGENTS.md` §0.1 e §0.2.
  - Em `cd30681b`, a regra anti-`PR-05` foi propagada em bloco para `AGENTS.md` e para os `3` anexos slim relevantes (`orchestrator_append.md`, `designer_append.md`, `oracle_append.md`) e travada em `agent-docs-contract.test.js` (`4/4`).
- **Pontos residuais de atrito identificados:**
  1. **Teste de contrato documental desconhecido no próprio `AGENTS.md`:** `agent-docs-contract.test.js` impõe tetos rígidos (`≤ 850` chars/linha nos `ARQUITETURA_*.md`, `≤ 46.080` B formatados, `≤ 105` linhas próprias em `AGENTS.md`), mas `AGENTS.md` ainda não informa esses tetos ao agente que edita os documentos (`OC-33`).
  2. **Pequena deriva entre contratos de testes novos e `AGENTS.md`/`ARQUITETURA_SITE_PUBLICO.md`:** as conquistas da semana — `ADR-0060` (`0 skipped` no jsdom excluindo DB), `css-tokens.test.js` `#13/#14` (`skip-link` + `<Button>` público `≥ 44px`), e a lição `conferir-fixer` destrutivo — ficaram registradas no `ai-memory` e em testes, mas ainda não refletidas nos trechos correspondentes dos dois documentos normativos (`OP-30`–`OP-34`).
  3. **Sincronização entre notas datadas e inventários correntes (`docs/PROJECT_*.md` e `docs/retorno_da_semana.md`):** duas entregas consecutivas (`8f4bd29b` e `d6350a37`) precisaram corrigir contradições entre seções datadas recentes e o cabeçalho/inventário corrente do mesmo arquivo (`OC-41` → `OP-35`).

---

## 11. Diagnóstico do Fluxo Operacional do OpenCode
> *Base factual verificada via MCP `ai-memory` (`16` sessões `open-code`: `10` principais + `6` subagentes), Git, ADRs (`0008`, `0060`, `0062`), `.opencode/oh-my-opencode-slim.json` e `opencode.jsonc`.*

- **Pontos Fortes Comprovados:**
  - **Orquestração multi-agente madura e verificável:** na sessão `cfa8eed9` (`09–10/12`), o `orchestrator` conduziu `6` delegações sequenciais reais (`f998580b` smoke test, `bcf91a1f` implementação do `ADR-0060` pelo `@fixer`, `a4d91963` revisão de plano pelo `@oracle`, `1c86ccf9` 2 rodadas de implementação pelo `@fixer`, `3b6e0b41` revisão de diff staged pelo `@oracle`, e `f2c31567` revisão documental pelo `@oracle`), mantendo `0` edições indevidas nos papéis read-only.
  - **Qualidade técnica elevada nas entregas:** entregou `ADR-0060` (`afa9cfa5`, gates de cobertura por arquivo e DB), troca validada do `oracle` para `muse-ember-1.1-free` (`c67ba24e`, `5×` mais rápido que `mimo` com `0` erro), fechamento dos `2` falsos positivos do bench (`e1a7ca99`), `ADR-0062` (`5625b88d`, expiração automática com advisory lock e fail-closed, cancelando o Pedido `#36`), persistência de `summary.md` no artifact k6 validada no Run `#71` (`22de4d4c`/`b222b7d2`), fechamento da margem residual de cobertura (`8f4bd29b`), complemento `SAVEPOINT` em Docker real (`9f21cf65`, `119/119` testes DB) e reconciliação disciplinada do Ciclo 3 de Design (`d6350a37`, sem reabrir ações já concluídas!).
- **Dificuldades e Fragilidades Observadas na Janela:**
  1. **Incidente destrutivo de revisão com `conferir-fixer` (`OC-32`):** em `10/12` (`cfa8eed9`/`f2c31567`), o subagente `@oracle` executou `conferir-fixer` no repositório principal para validar a entrega e o `git checkout --` interno apagou silenciosamente `4` arquivos de documentação unstaged (recuperados manualmente a partir do transcript).
  2. **Tropeço em `agent-docs-contract.test.js` durante `ADR-0062` (`OC-33`):** na sessão `c2203ecd` (`12/12`), a atualização de `ARQUITETURA_SITE_PUBLICO.md` ultrapassou `850` chars na linha `127`, abortando `npm run test:ci --bail` antes do ajuste da quebra de linha.
  3. **Auto-handoff pós-encerramento no `ai-memory 3.7.5` (`OC-39`):** `4` sessões `open-code` recentes (`6248f414`, `e63fa56d`, `5f8f9998`, `abe30ff0`) permaneceram `ended: false` com `handed_off: true`; em `abe30ff0` (`15/12 10:38:23Z`), um novo auto-handoff (`01a27948`) foi gerado `1 s` depois de o agente encerrar explicitamente e zerar os handoffs abertos.
  4. **Volatilidade externa do catálogo Zen (`OC-38`):** saída do `flint-40b-free` e `HTTP 410 ModelDeprecated` em `tinsel-alpha-free` exigiram nova bateria em `/var/tmp` e migração do `oracle` (`c67ba24e`, `c8af84dc`).

---

## 12. Diagnóstico do Fluxo Operacional do Antigravity
> *Base factual verificada via MCP `ai-memory` (`11` sessões `antigravity-cli` anteriores na janela: `50db3362`, `5a6eb218`, `9db1d591`, `c59eb077`, `140219ae`, `40e7cb5f`, `a7c6cb60`, `5aef1256`, `eb5d1bed`, `1a074fa1`, `6ff0986b` + auditoria atual `7b89f081`), Git, ADRs e logs locais.*

- **Pontos Fortes Comprovados:**
  - **Zero falhas de CI em todas as entregas da janela:** conduziu o fechamento completo do Ciclo 5 (`fd26f74f`, `22d35a1d`, `c148095f`, `a2f8b10c`), a recalibração local preventiva do canário para `next 16.5.1` (`a757a470`), o endurecimento do k6 com `ADR-0061` (`892a31c8`), o fechamento completo de `5.18`–`5.23` com descoberta e correção do bug `return await` em `pages/api/products.js` (`fd200596`), a auditoria Design Ciclo 3 (`26d92fea`), sua execução integral (`039d5610`), o fechamento estrutural `PR-05` (`cd30681b`) e a limpeza final da allowlist `#17` preservando `BaseCard.module.css:130` (`c11b8cb1`).
  - **Aumento expressivo da blindagem automatizada:** elevou `agent-docs-contract.test.js` (`4/4`), `css-tokens.test.js` (`11 → 18` invariantes sem allowlist de classes legadas), `design_responsive_a11y.cy.js` (`5 → 6` cenários em `4` viewports, `52/52` E2E em Chrome for Testing 158) e a cobertura global de `97,30%` para **`98,24%` Stmts/Lines | `90,63%` Branch | `97,79%` Funcs** com `0` ruídos de console e `0` skipped.
  - **Aderência estrita ao modo somente análise:** em `26d92fea` (Ciclo 3 de Design) e `5aef1256` (Auditoria de Logs `10/12`), manteve a árvore intacta e atualizou exclusivamente o relatório autorizado.
- **Dificuldades e Fragilidades Observadas na Janela:**
  1. **Reincidência parcial de `PR-05` nas entregas de UI de `08/12` (`OC-34`):** nas sessões `50db3362`, `5a6eb218` e `9db1d591`, a revisão concentrou-se nos trechos alterados de `pages/minha-conta.js`, deixando passar defeitos pré-existentes no mesmo arquivo e a falta de paridade em `AdminSales.js` — diagnosticada e corrigida pelo próprio Antigravity em `12/12` (`26d92fea` → `039d5610` → `cd30681b`).
  2. **Limitações ambientais do sandbox (`OC-35`, `OC-38`, §5):** ausência de daemon Docker local nas sessões de `11/12` (`a7c6cb60` adiou o complemento DB `5.20`, fechado depois pelo OpenCode em `9f21cf65` com Docker ativo), ausência do binário `opencode` (`models:check` `EXIT=2`) e impossibilidade de atualizar `logs/github-actions-snapshot.json` sem rede.
  3. **Acúmulo residual de `ended: false`, auto-handoff híbrido e `duplicate` no lint (`OC-39`):** `3` sessões `antigravity-cli` recentes (`5aef1256`, `eb5d1bed`, `1a074fa1`) ficaram `ended: false`; o encerramento tardio de `d07e7800` (`02/12`) em `15/12 10:39:41Z` produziu o handoff obsoleto `01a27949`; e a repetição do prompt semanal de Design em `eb5d1bed` gerou o `1` warning `duplicate` em `_lint/report.md` (ruído estrutural).

---

## 13. Erros e Ocorrências Identificados (Últimos 7 Dias)

| ID | Tipo | Data / Evidência | Ocorrência | Origem / Causa Raiz | Status em 15/12 |
|---|---|---|---|---|---|
| **OC-32** | Nova | 10/12 (`cfa8eed9` / `@oracle` `f2c31567` / `e1a7ca99`; `gotchas/bench-conferir-restaura-arvore-e-apaga-edicoes.md`) | Execução de `conferir-fixer` no repositório principal durante revisão de entrega apagou silenciosamente `4` documentos unstaged (`CHANGELOG.md`, `PROJECT_scripts.md`, `PROJECT_tests.md`, `ADR-0008`), exigindo reconstrução manual do transcript. | `scripts/bench/arvore.js` faz `git checkout --` em rastreados fora de `scripts/bench/`; `AGENTS.md` §0.3.6 não adverte contra rodar conferidores sobre working tree com edições unstaged. | **Resolvida na sessão**; lacuna preventiva em `AGENTS.md` (`OP-30`) |
| **OC-33** | Nova | 12/12 (`5625b88d`, `open-code` `c2203ecd`; `gotchas/arquitetura-docs-limite-de-850-caracteres-por-linha.md`) | `npm run test:ci` interrompeu por `--bail` em `164/272` porque a linha `127` de `ARQUITETURA_SITE_PUBLICO.md` atingiu `1.003` chars (> `850` de `agent-docs-contract.test.js`). | `AGENTS.md` §0.2.5/§7.5 exige atualizar as arquiteturas mas não informa os tetos travados por `agent-docs-contract.test.js` (`≤ 850` chars/linha, `≤ 46.080` B formatados, `≤ 105` linhas próprias). | **Resolvida no commit `5625b88d`**; lacuna preventiva em `AGENTS.md` (`OP-31`) |
| **OC-34** | Recorrência parcial | 08–12/12 (`26d92fea` → `039d5610` → `cd30681b` → `c11b8cb1`; `antigravity-cli` `eb5d1bed`/`1a074fa1`/`6ff0986b`) | Reincidência parcial de `PR-05` (revisão restrita ao diff em `/minha-conta` deixando defeitos no arquivo completo e falta de paridade em `AdminSales.js`). Após o fechamento, `ARQUITETURA_SITE_PUBLICO.md` §1.1 item 6 ainda cita `"md 40px–44px"` diante da nova invariante `#14` (`≥ 44px` obrigatório em `<Button>` público). | Texto anterior de `AGENTS.md` §5 (`"só no que mudou"`) e `oracle_append.md` (`"focado no diff"`), já corrigido em `cd30681b`; detalhe residual em `ARQUITETURA_SITE_PUBLICO.md` §1.1 L37. | **Resolvida no código/regras**; micro-ajuste documental em `ARQUITETURA_SITE_PUBLICO.md` (`OP-34`) |
| **OC-35** | Nova | 10–12/12 (`afa9cfa5` ADR-0060, `9f21cf65`, `gotchas/jest-jsdom-0-skipped-nao-significa-db-testado.md`) | Exclusão de `*.db.test.js` do runner jsdom fez `npm test`/`test:ci` reportarem `"0 skipped"` sem rodar as `14` suítes DB (`119` testes), podendo induzir falso senso de cobertura DB; comentários de `test-db-coverage.yml` (L4/L47) voltaram a defasar (`118` vs `119`). | `AGENTS.md` §7.1 não foi sincronizado após o `ADR-0060` (exclusão de DB no jsdom + `coverageThreshold` por arquivo e em `jest.config.db.js`); contagem hardcoded em comentário YAML. | **Ativa na documentação normativa** (`OP-32`; comentário do workflow em `§24`) |
| **OC-36** | Nova | 11/12 (`fd200596` `5.21`, `antigravity-cli` `a7c6cb60`; `gotchas/return-sem-await-em-try-catch-api-handler.md`) | `5` chamadas `return handle*(req, res)` sem `await` dentro do `try/catch` de `pages/api/products.js` deixavam rejeições assíncronas escaparem sem retornar HTTP `500` JSON padronizado. | Ausência do padrão `return await` em `try/catch` em `AGENTS.md` §6 e cobertura prévia insuficiente de ramos de erro em `products.js`. | **Resolvida no código/testes** (`fd200596`); alerta preventivo em `AGENTS.md` §6 (`OP-33`) |
| **OC-37** | Recorrência mitigada | 10/12 (`a757a470`, `e1a7ca99`; `antigravity-cli` `140219ae` + `open-code` `cfa8eed9`) | Bump de patch `next 16.5.0 → 16.5.1` deslocou `+4` linhas em `headers.md` quebrando `bench-ground-truth.test.js` (capturado **localmente antes do push**); `2` falsos positivos no instrumento de bench (`bench-preparar-copia.test.js` e `orchestrator/conferir.js`) corrigidos no mesmo dia. | Sensibilidade do canário a linhas de `node_modules/next/dist/docs/` + fixture copiando disco sujo e regex frouxa de memória no conferidor. | **Resolvida localmente sem falha de CI** (`PLANO_ACAO_BENCH_NEXT_16.5.md` em `copia.js` registrado em `§24`) |
| **OC-38** | Recorrência externa | 09–10/12 (`c67ba24e`, `c8af84dc`; `ADR-0008` §09–10/12; `open-code` `cfa8eed9`) | Saída do fallback `flint-40b-free` do catálogo Zen, `tinsel-alpha-free` retornando `HTTP 410 ModelDeprecated` apesar de listado, `subq-savant-1.4-free` sem delegação e `flint-v1.1-free` lento (`440 s`) com treino no período free. | Volatilidade e rotatividade externa dos modelos gratuitos do provedor OpenCode Zen. | **Mitigada** (`oracle` → `muse-ember-1.1-free`, reserva `mimo`; monitoramento em `§24`; conferida viva em `16/12/2026` com `EXIT=0`) |
| **OC-39** | Recorrência evoluída | 12–15/12 (`ai-memory 3.7.5`; `memory_briefing`, `memory_handoff_list`, `_lint/report.md`) | `7/27` sessões anteriores com `ended: false` (`4` `open-code` + `3` `antigravity-cli`); recriação automática de handoff `01a27948` `1 s` após `abe30ff0` (`open-code`) zerar handoffs em `15/12 10:38:23Z`; handoff obsoleto `01a27949` gerado no encerramento tardio de `d07e7800` (`02/12`); e `1` warning `duplicate` em `_lint/report.md` (`sessions/26a4bb95` × `eb5d1bed`). | Comportamento externo do `ai-memory 3.7.5` no `Stop` (agora também em `open-code`) + ruído estrutural de prompts semanais; `AGENTS.md` §3 L68 ainda cita só `3.7.4` e só Antigravity. | **Ativa** (`OP-33` em `AGENTS.md` §3; limpeza operacional em `§24`) |
| **OC-40** | Recorrência externa blindada | 10–12/12 (`892a31c8`, `22de4d4c`, `b222b7d2`, `ADR-0061`; `antigravity-cli` `40e7cb5f` + `open-code` `6248f414`) | Omissão silenciosa de slot (`2026-12-03`) + escalada monotônica de atrasos (`+1h → +16,7h`) no cron `Load Tests (k6)` e impossibilidade de ler `$GITHUB_STEP_SUMMARY` via API REST do GitHub. | Fila externa do agendador `schedule` do GitHub Actions + limitação da API REST do GitHub (sem exposição de step summaries). | **Blindada** (`ADR-0061`, `summary.md` no artifact validado no Run `#71`; monitoramento em `§24`) |
| **OC-41** | Nova | 12–15/12 (`8f4bd29b`, `d6350a37`, medição direta de `AGENTS.md`) | (a) Contradição interna em `docs/retorno_da_semana.md` (resumo vs `§4/§7/§8`, corrigida em `8f4bd29b`); (b) contagem defasada `15 → 18` invariantes de `css-tokens.test.js` em `docs/PROJECT_tests.md` §5.16 (corrigida em `d6350a37`); e (c) `AGENTS.md` em `102/105` linhas próprias com `§7.1` atingindo `1.905` caracteres numa única linha. | Notas datadas anexadas sem atualizar o inventário corrente no mesmo passo + acúmulo de cláusulas na linha única `§7.1` de `AGENTS.md`. | **(a)/(b) resolvidas; (c) ativa** (`OP-32` e `OP-35`) |

---

## 14. Rotinas e Procedimentos que Estão Funcionando Corretamente
1. **Taxa perfeita de 100% no GitHub Actions na janela (`93/93` `success`):** `29/29` `Lint & Test Coverage Gate`, `29/29` `Test Coverage Gate (banco real)`, `29/29` `E2E Isolated (Cypress)` (Chrome for Testing 158) e `6/6` `Load Tests (k6)` no snapshot até `cd30681b`, com **`0` falhas** (avanço sobre `97,7%` no Ciclo 5).
2. **Qualidade de testes e cobertura em novo patamar histórico:** **`272/272` suítes jsdom / `2.572/2.572` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), **`14/14` suítes DB / `119/119` testes reais em PostgreSQL**, cobertura global **`98,24%` Stmts/Lines | `90,63%` Branch | `97,79%` Funcs** (era `97,30%` / `89,26%` / `96,94%` no Ciclo 5), com `13` gates por arquivo e gate próprio de banco (`ADR-0060`) todos com folga confortável (`8f4bd29b`).
3. **100% dos gates estáticos e suítes de contrato verdes ao vivo (`15/12/2026`):** `lint`, `lint:chars` (`870` arquivos), `knip` (`0` issues), `lint:workflows` (`actionlint 1.7.12`), `security:check-sql` (`284` arquivos), `security:check-credentials` (`119` arquivos) e **`15/15` suítes de canário/higiene/workflows (`125/125` testes)** — incluindo `agent-docs-contract.test.js` (`4/4`) e `css-tokens.test.js` (`18/18` sem allowlist de classes legadas).
4. **Eficácia comprovada das melhorias do Ciclo 5 (`OP-22`–`OP-29`):**
   - `OP-22`: bump `next 16.5.1` (`a757a470`) capturado **localmente** antes do push (zero falha no CI).
   - `OP-24`/`OP-26`/`OP-27`: `ARQUITETURA_SITE_PRIVADO.md` (`41.130 B` formatados) e `ARQUITETURA_SITE_PUBLICO.md` (`38.681 B` formatados) mantidos em leitura única com `0` linhas > `850` chars.
   - `OP-25`: reconciliação de `d6350a37` conferiu o código e **não reabriu** nenhuma das `6` ações já entregues do Ciclo 3 de Design.
   - `OP-29`: micro-commits exclusivos de Run ID no `CHANGELOG.md` caíram de **`12/42` (`28,6%`)** no Ciclo 5 para **`0/22` (`0%`)** pós-Ciclo 5!
5. **Governança de ADRs (`0060`–`0062`), delegação multi-agente no OpenCode e trabalho complementar com o Antigravity:** todos os novos ADRs respeitam `docs/adr/template.md` sem duplicação na wiki `ai-memory`; OpenCode operou `6` subagentes read-only/fixer com sucesso; e todas as regras de proteção (§8 Público e §9 Privado) foram rigorosamente preservadas.

---

## 15. Mecanismos de Prevenção e Correção Existentes
- **Mecanismos novos ou fortalecidos nos últimos 7 dias (preservar):**
  - **Contratos documentais e de design no CI:** `tests/unit/tests-hygiene/agent-docs-contract.test.js` (`4/4` — trava concisão de `AGENTS.md ≤ 105` linhas, leitura única `≤ 46.080` B formatados e `≤ 850` chars/linha nos `ARQUITETURA_*.md`, `11/11` permissões, `25/25` itens `§8`, `cache: 'no-cache'` nos `6` consumidores, `0` links quebrados e cláusulas anti-`PR-05` em `AGENTS.md` + anexos slim) e `tests/unit/tests-hygiene/css-tokens.test.js` (`18/18` — ganhou invariantes `#13` `skip-link`, `#14` `<Button>` público `≥ 44px`, `#15` hexes não-marca, `#16` `<a>`/`<Link>` estilizados, `#17` integridade global de `AppIcon`/classes CSS Modules sem allowlist legada, e `#18` acessibilidade de tabelas `aria-label`/`scope`).
  - **Gates de cobertura e zero skips (`ADR-0060` + `fd200596`):** thresholds por arquivo (`13` módulos críticos) e `global` (`95/87/94/95`) em `jest.config.js`, exclusão de `*.db.test.js` do jsdom com `Verify Zero Skipped Tests` (`check-db-suites-ran.js --mode=jsdom`) em `test-coverage.yml`, `coverageThreshold` dedicado em `jest.config.db.js` e comentário de PR dinâmico (`test-coverage-comment.test.js`).
  - **Observabilidade k6 e expiração automática (`ADR-0061`, `ADR-0062`):** `load-tests-workflow.test.js`, `missedScheduleSlots`/escalada monotônica em `github-actions-helper.js`, `summary.md` no artifact `k6-load-test-reports`, e agendador in-process fail-closed com `pg_try_advisory_lock` em `instrumentation.js`/`lib/maintenance/order-expiration-scheduler.js`.
  - **Endurecimento do instrumento de bench:** `copiarDoHead` para `DO_FIXER` em `bench-preparar-copia.test.js` e detecção de uso real de memória em `scripts/bench/orchestrator/conferencia.js` (`e1a7ca99`).
- **Lacunas preventivas remanescentes nos 3 arquivos de referência:**
  1. Falta de aviso contra execução destrutiva (`git checkout --`) de `conferir-fixer`/`orchestrator/conferir` no repo principal (`AGENTS.md` §0.3.6 — `OC-32`).
  2. Falta de referência aos tetos de `agent-docs-contract.test.js` ao atualizar os 3 documentos (`AGENTS.md` §0.2.5/§7.5 — `OC-33`).
  3. Falta de alerta sobre `"0 skipped"` jsdom × `*.db.test.js` e thresholds do `ADR-0060` + excesso de densidade em `AGENTS.md` §7.1 (`1.905` chars — `OC-35`, `OC-41`).
  4. Descompassos pontuais em `AGENTS.md` §3 L68 (`3.7.4`/só Antigravity), §6 L91 (`return await` em `try/catch`), §0.2.5 (reconciliação de resumos correntes) e `ARQUITETURA_SITE_PUBLICO.md` §1.1 item 6 (`md 40px–44px` vs `≥ 44px` obrigatório) (`OC-34`, `OC-36`, `OC-39`, `OC-41`).

---

## 16. Oportunidades de Melhoria Identificadas

| ID | Categoria | Descrição Resumida | Arquivo(s) Envolvido(s) | Prioridade |
|---|---|---|---|---|
| **OP-30** | Prevenção de erros | Advertir em `AGENTS.md` §0.3.6 que `conferir-fixer.js` e `orchestrator/conferir.js` executam `git checkout --` (apagando edições unstaged fora de `scripts/bench/`) e só devem rodar sobre árvore limpa/staged ou diretório de evidências | `AGENTS.md` (§0.3 passo 6) | **Alta** |
| **OP-31** | Prevenção de erros | Explicitar em `AGENTS.md` §0.2.5 e §7.5 os tetos travados por `agent-docs-contract.test.js` (`≤ 46.080` B formatados e `≤ 850` chars/linha nos `ARQUITETURA_*.md`, `≤ 105` linhas próprias em `AGENTS.md`, `0` links quebrados) e orientar executá-lo ao editar os 3 docs | `AGENTS.md` (§0.2 regra 5 e §7 item 5) | **Alta** |
| **OP-32** | Correções e validações | Sincronizar e enxugar `AGENTS.md` §7.1 (hoje `1.905` chars) com o contrato do `ADR-0060`: `"0 skipped"` no runner jsdom exclui `*.db.test.js` (não prova banco real), existem gates por arquivo (`13` módulos) e `coverageThreshold` em `jest.config.db.js` | `AGENTS.md` (§7 item 1) | **Alta** |
| **OP-33** | Instruções e orientações | Atualizar `AGENTS.md` §3 L68 (remover pin `3.7.4` e incluir sessões `open-code` no aviso de `ended: false`/auto-handoffs) e acrescentar em §6 L91 o padrão `return await` para subhandlers assíncronos dentro de `try/catch` | `AGENTS.md` (§3 L68 e §6 L91) | **Média** |
| **OP-34** | Documentação | Alinhar `ARQUITETURA_SITE_PUBLICO.md` §1.1 item 6 (e §2) às invariantes `#13/#14` de `css-tokens.test.js` (`<Button>` público obrigatoriamente `≥ 44px` via `lg` ou `.touchButton`, vedando `sm`/`md` sem elevação, e `skip-link` para `#main-content` em toda página pública com `<main>`) | `docs/ARQUITETURA_SITE_PUBLICO.md` (§1.1 item 6 e §2) | **Média** |
| **OP-35** | Documentação | Registrar em `AGENTS.md` §0.2.5 a regra de reconciliar resumos e contagens correntes ao anexar notas datadas em inventários/relatórios vivos (`docs/PROJECT_*.md`, `docs/retorno_da_semana.md`, `docs/melhoria_*.md`) | `AGENTS.md` (§0.2 regra 5) | **Baixa** |

### Detalhamento Completo das Oportunidades

#### OP-30 — Blindar `AGENTS.md` §0.3.6 contra restauração destrutiva dos conferidores do bench
- **Identificação única:** `OP-30`
- **Categoria:** Prevenção de erros
- **Descrição do problema ou oportunidade:** `AGENTS.md` §0.3.6 já proíbe rodar baterias fora de `/var/tmp`, mas omite que `scripts/bench/papeis/conferir-fixer.js` e `scripts/bench/orchestrator/conferir.js` restauram a árvore via `git checkout --` (`scripts/bench/arvore.js`), apagando silenciosamente qualquer arquivo rastreado unstaged fora de `scripts/bench/`.
- **Evidências encontradas:** Sessão OpenCode `cfa8eed9` + subagente `@oracle` `f2c31567` (`10/12/2026`, `e1a7ca99`), `gotchas/bench-conferir-restaura-arvore-e-apaga-edicoes.md`, `scripts/bench/arvore.js` e `AGENTS.md:38`.
- **Origem ou causa identificada:** O comportamento destrutivo dos conferidores só existia no código de `arvore.js` e em nota pós-incidente na wiki `ai-memory`, não na instrução de todo turno em `AGENTS.md`.
- **Consequências atuais ou potenciais:** Perda silenciosa de trabalho unstaged (código, ADRs, `CHANGELOG.md`, `PROJECT_*.md`) durante revisões de entrega por agentes ou subagentes `@oracle`.
- **Melhoria recomendada:** Acrescentar ao final de `AGENTS.md` §0.3.6 (inline, preservando o limite de `105` linhas): `"Nunca rode conferir-fixer.js nem orchestrator/conferir.js no repositório principal com alterações unstaged (eles executam git checkout -- via arvore.js e apagam rastreados fora de scripts/bench/): use árvore limpa/staged ou --saida isolado, instruindo revisores (@oracle) explicitamente."`
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§0.3 passo 6; reforço complementar em `.opencode/oh-my-opencode-slim/oracle_append.md` listado em `§24`).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Previne o único incidente real de perda de arquivos/retrabalho de reconstrução manual ocorrido nos últimos 7 dias (`OC-32`).

#### OP-31 — Documentar os tetos e a execução de `agent-docs-contract.test.js` em `AGENTS.md`
- **Identificação única:** `OP-31`
- **Categoria:** Prevenção de erros
- **Descrição do problema ou oportunidade:** Desde `22d35a1d` (`08/12/2026`), `tests/unit/tests-hygiene/agent-docs-contract.test.js` bloqueia o CI se `AGENTS.md` ultrapassar `105` linhas próprias ou se `ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md` ultrapassarem `46.080` bytes formatados ou **`850` caracteres em qualquer linha** (ou tiverem links relativos quebrados). `AGENTS.md` §0.2.5 e §7.5 mandam atualizar os documentos mas não mencionam esse contrato nem a guarda.
- **Evidências encontradas:** Sessão OpenCode `c2203ecd` (`12/12/2026`, `5625b88d`), `gotchas/arquitetura-docs-limite-de-850-caracteres-por-linha.md`, `tests/unit/tests-hygiene/agent-docs-contract.test.js:9-11,55-56,82-83,113-114` e `AGENTS.md:28,98`.
- **Origem ou causa identificada:** A suíte `agent-docs-contract.test.js` foi adicionada no fechamento complementar (`§25.5`) depois de `AGENTS.md` já ter sido editado no Ciclo 5.
- **Consequências atuais ou potenciais:** Qualquer adição de frase em bullet longo de `ARQUITETURA_*.md` ou acréscimo de `> 3` linhas em `AGENTS.md` derruba `npm run test:ci` (abortando com `--bail`) e gera retrabalho.
- **Melhoria recomendada:** Citar explicitamente `agent-docs-contract.test.js` em `AGENTS.md` §7.5 (e a regra de quebrar linhas `≤ 850` chars / leitura única `≤ 46.080` B formatados / `AGENTS.md ≤ 105` linhas próprias em §0.2.5).
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§0.2 regra 5 e §7 item 5).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Evita falhas recorrentes no gate de contrato documental tanto pelo OpenCode quanto pelo Antigravity (`OC-33`, e protege a margem crítica de `102/105` linhas próprias de `AGENTS.md`).

#### OP-32 — Alinhar e enxugar `AGENTS.md` §7.1 com o contrato do `ADR-0060` (`0 skipped` no jsdom × suíte DB e gates por arquivo)
- **Identificação única:** `OP-32`
- **Categoria:** Correções e validações
- **Descrição do problema ou oportunidade:** Após o `ADR-0060` (`afa9cfa5`, `10/12/2026`), `jest.config.js` passou a excluir `*.db.test.js` via `testPathIgnorePatterns` e adotou `coverageThreshold` por arquivo (`13` módulos críticos) + `global` (`95/87/94/95`), enquanto `jest.config.db.js` ganhou `coverageThreshold` próprio. Hoje `AGENTS.md` §7.1 acumula `1.905` caracteres numa única linha e não avisa que `"0 skipped"` em `npm test`/`npm run test:ci` **não prova** que as `14` suítes de banco (`119` testes) rodaram.
- **Evidências encontradas:** `docs/adr/0060-gates-de-cobertura-por-arquivo-e-suite-de-banco.md`, `jest.config.js:22,56-184`, `jest.config.db.js:36-39`, `gotchas/jest-jsdom-0-skipped-nao-significa-db-testado.md` e `AGENTS.md:94` (`1.905` chars).
- **Origem ou causa identificada:** `ADR-0060` atualizou configs de Jest e `test-coverage.yml`, mas não refletiu a nova semântica de `"0 skipped"` em `AGENTS.md` §7.1.
- **Consequências atuais ou potenciais:** Agente pode interpretar `"272 passed, 0 skipped"` do runner jsdom como validação completa de banco após alterar SQL/migrations, ou ser surpreendido pelos thresholds rígidos por arquivo ao editar rotas de §7.9 / `lib/domain/`.
- **Melhoria recomendada:** Enxugar ligeiramente a redação prolixa de `AGENTS.md` §7.1 (mantendo `100%` dos gatilhos existentes — inclusive `bench-ground-truth`, `cypress.config.js`, `schema-sources.test.js` e `validate-schema` — e sem ultrapassar `105` linhas próprias) e explicitar: `"test:ci/npm test (jsdom) excluem *.db.test.js (0 skipped não prova banco — ADR-0060) e aplicam coverageThreshold por arquivo; test:db:container/test-db-coverage.yml aplicam jest.config.db.js."`
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§7 item 1).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** Fecha um ponto cego conceitual direto sobre a confiabilidade da validação de banco real após mudança estrutural no runner de testes (`OC-35`, `OC-41`).

#### OP-33 — Atualizar aviso de auto-handoffs (`ai-memory 3.7.5`, §3) e regra `return await` em `try/catch` (§6) em `AGENTS.md`
- **Identificação única:** `OP-33`
- **Categoria:** Instruções e orientações
- **Descrição do problema ou oportunidade:** Dois pequenos descompassos comprovados na semana: (1) `AGENTS.md` §3 L68 fixa a versão antiga `"ai-memory 3.7.4"` e restringe o comportamento de `ended: false`/auto-handoffs ao Antigravity, quando o host já opera em **`ai-memory 3.7.5`** e recria auto-handoffs no `Stop` também em sessões `open-code` (provado por `abe30ff0` em `15/12 10:38:23Z` e pelas `4` sessões `open-code` `ended: false`); (2) `AGENTS.md` §6 L91 trata do encerramento `void` contra `return res.end/write/redirect`, mas não alerta contra `return handle*(req, res)` sem `await` dentro de `try/catch` (bug real corrigido em `5` linhas de `pages/api/products.js` no commit `fd200596`).
- **Evidências encontradas:** `memory_briefing`, `memory_handoff_list` (`01a27948`, `01a27949`), `_lint/report.md` (`process:ai-memory/3.7.5`), `gotchas/return-sem-await-em-try-catch-api-handler.md`, commit `fd200596` e `AGENTS.md:68,91`.
- **Origem ou causa identificada:** Upgrade do binário `ai-memory` (`3.7.4 → 3.7.5`) e achado de bug em `5.21` sem atualização correspondente das duas frases em `AGENTS.md`.
- **Consequências atuais ou potenciais:** Agentes OpenCode podem confiar em auto-handoffs obsoletos julgando que o aviso de §3 vale só no Antigravity; novos handlers de API com `try { switch ... } catch` podem repetir o vazamento de rejeições não capturadas.
- **Melhoria recomendada:** (a) em `AGENTS.md` §3 L68, trocar `"o ai-memory 3.7.4 mantém..."` por redação sem versão fixa abrangendo Antigravity (sem `SessionEnd`) e sessões `open-code` sem `session-end` no `ai-memory` (`3.7.4+`), reforçando validação contra `git log`/`memory_recent`; (b) em `AGENTS.md` §6 L91, acrescentar `"usar return await em subhandlers assíncronos dentro de try/catch"` ao lado do encerramento `void`.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§3 L68 e §6 L91).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Correções factuais e preventivas de baixo custo (edição inline em 2 linhas existentes, 0 linhas adicionais), diretamente sustentadas por evidências da janela (`OC-36`, `OC-39`).

#### OP-34 — Alinhar `ARQUITETURA_SITE_PUBLICO.md` §1.1 item 6 (e §2) às invariantes `#13/#14` de `css-tokens.test.js`
- **Identificação única:** `OP-34`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** Em `ARQUITETURA_SITE_PUBLICO.md` §1.1 item 6 (L37), lê-se `"altura md 40px–44px / lg 48px (área ≥ 44×44px)"`, o que sugere que `Button size="md"` (`40px`) isolado é aceito em páginas públicas. Desde o commit `039d5610` (`12/12/2026`, `C3-A01`), a invariante `#14` de `tests/unit/tests-hygiene/css-tokens.test.js` proíbe qualquer `<Button>` em `pages/` (exceto `pages/api`) e `components/Features/` abaixo de `44px` — exigindo `size="lg"` ou elevação explícita com `min-height: 44px` (ex.: `.touchButton`) e barrando `size="sm"` e `size="md"` nus. Adicionalmente, `§2` L46 cita o `skip-link` apenas no cabeçalho da home `/`, quando a invariante `#13` o exige em **toda** página pública com `<main>` (`/`, `/blog`, `/blog/[slug]`, `/entrar`, `/minha-conta`, `/checkout/[id]`).
- **Evidências encontradas:** `tests/unit/tests-hygiene/css-tokens.test.js` (invariantes `#13` e `#14`), `pages/minha-conta.js:118,132,165`, `pages/checkout/[id].js`, `pages/styles/CustomerPages.module.css`, commit `039d5610` e `docs/ARQUITETURA_SITE_PUBLICO.md:37,46`.
- **Origem ou causa identificada:** O commit `039d5610` atualizou `design-system/pages/*` e `ARQUITETURA_SITE_PUBLICO.md` §5.1 (rótulo `Aguardando pagamento`), sem ajustar as duas frases introdutórias de §1.1 L37 e §2 L46.
- **Consequências atuais ou potenciais:** Um agente que leia apenas `ARQUITETURA_SITE_PUBLICO.md` antes de criar um novo botão público pode usar `<Button size="md">` nu e falhar `css-tokens.test.js` ou omitir `skip-link` em nova página complementar.
- **Melhoria recomendada:** Ajustar §1.1 item 6 (L37) para deixar inequívoco que todo `<Button>` em páginas/features públicas exige área clicável `≥ 44px` (`size="lg"` ou classe com `min-height: 44px` como `.touchButton`, vedando `size="sm"` e `size="md"` sem elevação — `css-tokens.test.js`), e complementar a nota de rotas complementares em §2 (L60) ou L46 indicando `skip-link` (`#main-content`) obrigatório em toda página com `<main>`. Manter `0` linhas > `850` chars e tamanho `< 39.500` B formatados.
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (§1.1 item 6 e §2).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** Elimina uma ambiguidade real entre o contrato público e um gate bloqueante de `css-tokens.test.js` recém-introduzido (`OC-34`).

#### OP-35 — Reconciliar resumos/contagens correntes ao anexar notas datadas em inventários e relatórios vivos
- **Identificação única:** `OP-35`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** Em duas ocasiões na janela (`8f4bd29b` em `docs/retorno_da_semana.md` e `d6350a37` em `docs/PROJECT_tests.md`), notas datadas corretas foram anexadas ao final do documento sem atualizar a linha de resumo ou contagem corrente no topo/inventário, criando contradições internas (`"todos os gates com folga >= +4,73 pp"` vs `4` arquivos `< 1 pp`; `15` vs `18` invariantes de `css-tokens.test.js`) que exigiram novas sessões de reconciliação.
- **Evidências encontradas:** Commits `8f4bd29b` (`12/12`) e `d6350a37` (`14/12`), `decisions/2026-12-12-fechamento-margem-residual-gates-adr-0060.md` e `notes/reconciliacao-verificacao-ciclo-3-2026-12-14.md`.
- **Origem ou causa identificada:** `AGENTS.md` §0.2.5 orienta limpeza de referências ao remover/renomear docs, mas não lembra explicitamente de reconciliar o inventário corrente quando se acrescenta nota datada em relatórios/inventários vivos.
- **Consequências atuais ou potenciais:** Derivas de contagem interna levam o operador a abrir novas rodadas de verificação desnecessárias sobre itens já fechados.
- **Melhoria recomendada:** Acrescentar meia frase em `AGENTS.md` §0.2.5 (na mesma edição de `OP-31`, sem acrescentar linhas): `"e ao anexar notas datadas em docs/PROJECT_*.md ou relatórios vivos, reconcilie também as contagens/resumos correntes no mesmo passo."`
- **Arquivo ou procedimento possivelmente envolvido:** `/home/gus/projetos/Caminhar/AGENTS.md` (§0.2 regra 5).
- **Prioridade sugerida:** **Baixa**
- **Justificativa da prioridade:** Aperfeiçoamento cirúrgico de baixo custo (meia frase inline), baseado em `2` recorrências documentadas na janela (`OC-41`), sem urgência isolada.

---

## 17. Quantidade de Ocorrências e Oportunidades por Categoria

### Ocorrências nos Últimos 7 Dias (`OC-32` a `OC-41`)
- **Total identificado:** **`10` ocorrências** (`5` novas e `5` recorrências/evoluções; **`6` resolvidas ou mitigadas no código/CI com ajuste documental/preventivo pendente ou em §24** [`OC-32`, `OC-33`, `OC-34`, `OC-36`, `OC-37`, `OC-40`], **`1` mitigada sob volatilidade externa** [`OC-38`], e **`3` ativas** [`OC-35`, `OC-39`, `OC-41(c)`]).

### Oportunidades de Melhoria Identificadas (`OP-30` a `OP-35`)
- **Total de oportunidades no Ciclo 6:** **`6` oportunidades** (classificação única por categoria primária, sem duplicações):

| Categoria | Quantidade | IDs e Prioridades |
|---|---|---|
| **Prevenção de erros** | **2** | `OP-30` (Alta), `OP-31` (Alta) |
| **Correções e validações** | **1** | `OP-32` (Alta) |
| **Instruções e orientações** | **1** | `OP-33` (Média) |
| **Documentação** | **2** | `OP-34` (Média), `OP-35` (Baixa) |
| **Rotinas e processos / Identificação e investigação / Integração entre agentes / Eficiência e organização / Confiabilidade e segurança / Outras** | **0** | *(itens correlatos consolidados sem duplicidade nas categorias primárias acima)* |

- **Distribuição por Prioridade:**
  - **Crítica:** **0**
  - **Alta:** **3** (`OP-30`, `OP-31`, `OP-32`)
  - **Média:** **2** (`OP-33`, `OP-34`)
  - **Baixa:** **1** (`OP-35`)

---

## 18. Conclusão Geral
- **Como está funcionando atualmente o fluxo de trabalho do OpenCode e do Antigravity:** Em excelente nível de maturidade operacional. Nos últimos 7 dias foram entregues `31` commits (`22` exclusivos pós-Ciclo 5), `3` novos ADRs (`0060`–`0062`), **`93/93` runs verdes no GitHub Actions (`100%`, `0` falhas)**, cobertura global elevada para **`98,24%` Lines / `90,63%` Branch / `97,79%` Funcs** em `272` suítes (`2.572` testes, `0` skipped, `0` ruídos) mais `14` suítes DB (`119` testes reais), `18` invariantes de design em `css-tokens.test.js` e `4/4` em `agent-docs-contract.test.js`.
- **Quais procedimentos estão funcionando corretamente e devem ser preservados:** A arquitetura documental de 3 arquivos com leitura única travada por `agent-docs-contract.test.js`; a delegação multi-agente sequencial no OpenCode (`6` subagentes sem edições indevidas); os gates estáticos e de CI (`lint`, `lint:chars`, `knip`, `lint:workflows`, `security:check-*`, `Verify Zero Skipped Tests`, `Verify Zero Jest Console Noise`); a prevenção de micro-commits de `CHANGELOG.md` (`0/22` pós-`OP-29`); o guardrail anti-pendência-fantasma (`OP-25`, provado em `d6350a37`); a regra anti-`PR-05` em `AGENTS.md` + anexos slim; e todas as regras de proteção (§8 Público e §9 Privado).
- **Quais dificuldades foram identificadas e quais erros têm maior relevância:** O incidente operacional mais relevante foi a perda silenciosa de `4` documentos unstaged quando o `@oracle` rodou `conferir-fixer` no repositório principal (`OC-32`). Em seguida, destacam-se a quebra de `npm run test:ci --bail` pelo limite não documentado de `850` chars/linha em `ARQUITETURA_SITE_PUBLICO.md` (`OC-33`), a reincidência parcial de `PR-05` em `/minha-conta` ↔ `AdminSales.js` (já fechada no código e regras em `039d5610`/`cd30681b`, `OC-34`), o risco conceitual de `"0 skipped"` no runner jsdom mascarar a não-execução das `14` suítes DB após o `ADR-0060` (`OC-35`), e o bug `return handle*(...)` sem `await` em `try/catch` (`OC-36`, já corrigido).
- **Problemas recorrentes e falhas que poderiam ter sido evitadas:** Recorreram externamente a volatilidade do catálogo Zen (`OC-38`, mitigada com `muse-ember-1.1-free`), os atrasos do cron `Load Tests (k6)` (`OC-40`, blindado por `ADR-0061` + `summary.md`) e os auto-handoffs pós-conclusão do `ai-memory` (`OC-39`, agora também em `open-code` sob `3.7.5`). A quebra local do canário no bump `next 16.5.1` (`OC-37`) recorreu por natureza da doc do Next, mas foi barrada antes do push. `OC-32` e `OC-33` teriam sido diretamente evitadas com duas frases curtas em `AGENTS.md`.
- **Responsabilidades, duplicações e melhor forma de aperfeiçoar o fluxo:** A divisão de responsabilidades entre OpenCode e Antigravity está equilibrada e produtiva (não há redistribuição necessária). Não há duplicações relevantes nem necessidade de reestruturar nenhum arquivo: **`docs/ARQUITETURA_SITE_PRIVADO.md` deve permanecer integralmente inalterado**, enquanto ajustes cirúrgicos e enxutos em **`AGENTS.md`** (`OP-30`, `OP-31`, `OP-32`, `OP-33`, `OP-35`, respeitando rigorosamente o teto de `105` linhas próprias) e um alinhamento pontual em **`docs/ARQUITETURA_SITE_PUBLICO.md`** (`OP-34`) fecham todas as lacunas reais da semana sem adicionar complexidade.

---

## 19. Plano de Ação por Arquivo

### 19.0 Objetivo das Melhorias e Escopo Exato
- **Objetivo:** Incorporar às instruções normativas de `AGENTS.md` e ao contrato visual de `docs/ARQUITETURA_SITE_PUBLICO.md` as proteções provadas pelos incidentes e evoluções dos últimos 7 dias (conferidores destrutivos do bench, tetos de `agent-docs-contract.test.js`, semântica de `"0 skipped"`/gates do `ADR-0060`, `ai-memory 3.7.5` multi-cliente, `return await` em `try/catch`, reconciliação de contagens em inventários e paridade `<Button> ≥ 44px`/`skip-link`), preservando integralmente `docs/ARQUITETURA_SITE_PRIVADO.md` e todas as rotinas já saudáveis.
- **Dentro do escopo futuro de alteração (somente após autorização expressa do operador):** trechos delimitados em `/home/gus/projetos/Caminhar/AGENTS.md` (§0.2.5, §0.3.6, §3 L68, §6 L91, §7.1 e §7.5) e `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md` (§1.1 item 6 e §2).
- **Fora do escopo desta etapa (permanecem integralmente intactos):** `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`, todo código-fonte (`pages/`, `components/`, `lib/`, `hooks/`, `utils/`, `scripts/`, `instrumentation.js`), suítes de testes (`tests/`, `cypress/`, `load-tests/`), workflows `.github/workflows/*`, configs OpenCode (`opencode.jsonc`, `.opencode/*`, `docs/AGENTS_OPERACAO.md`, `CLAUDE.md`), ADRs aceitos (`docs/adr/0001`–`0062`), blocos gerenciados de `AGENTS.md`, regras de proteção (§8 Público e §9 Privado) e os Ciclos 1–5 de `docs/melhoria_agente.md`.

---

### 19.1 Arquivo: `/home/gus/projetos/Caminhar/AGENTS.md`
- **Por que precisa ser alterado:** Fechar as lacunas preventivas comprovadas por `OC-32`, `OC-33`, `OC-35`, `OC-36`, `OC-39` e `OC-41` (`OP-30`, `OP-31`, `OP-32`, `OP-33`, `OP-35`) mantendo o arquivo estritamente dentro do teto de `105` linhas próprias (`agent-docs-contract.test.js`).
- **Diagnóstico específico:** Enxuto (`102` linhas próprias, apenas `3` linhas de folga), com `0` links quebrados e `3` blocos gerenciados íntegros; porém omite a destrutividade de `conferir-fixer`/`orchestrator/conferir`, os tetos de `agent-docs-contract.test.js`, a exclusão de `*.db.test.js` no runner jsdom (`ADR-0060`) e o `return await` em `try/catch`, mantém `§3` L68 preso a `3.7.4`/só Antigravity e concentra `1.905` caracteres na linha única `§7.1`.
- **Alterações propostas por seção (edições inline, `0` a `+1` linha líquida, preservando `≤ 105` linhas próprias):**
  1. **§0.2 regra 5 (`OP-31`, `OP-35` — `AGENTS.md:28`):**
     - *Como está:* define mudança estrutural, política anti-inchaço das arquiteturas e varredura de referências ao remover/renomear docs.
     - *Problema:* não informa os tetos travados por `agent-docs-contract.test.js` nem lembra de reconciliar resumos/contagens correntes ao anexar notas datadas em inventários vivos (`OC-33`, `OC-41`).
     - *O que melhorar:* acrescentar ao final da regra: `"Nos 3 docs de referência, respeite agent-docs-contract.test.js (AGENTS.md ≤ 105 linhas próprias; ARQUITETURA_*.md ≤ 46.080 B formatados e ≤ 850 chars/linha; 0 links quebrados); ao anexar notas datadas em docs/PROJECT_*.md ou relatórios vivos, reconcilie também as contagens/resumos correntes no mesmo passo."`
     - *Comportamento esperado:* zera quebras de `agent-docs-contract.test.js` por linha longa e previne contradições internas em inventários.
  2. **§0.3 passo 6 (`OP-30` — `AGENTS.md:38`):**
     - *Como está:* orienta `npm run models:check` e declara que baterias rodam em `/var/tmp` via `preparar-copia.js`.
     - *Problema:* omite o comportamento destrutivo dos conferidores do bench sobre arquivos unstaged (`OC-32`).
     - *O que melhorar:* acrescentar ao final: `"Nunca rode conferir-fixer.js nem orchestrator/conferir.js no repo principal com edições unstaged (arvore.js faz git checkout -- e apaga rastreados fora de scripts/bench/): use árvore limpa/staged ou --saida isolado e instrua revisores (@oracle) explicitamente."`
     - *Comportamento esperado:* impede perda silenciosa de trabalho unstaged em revisões do OpenCode/Antigravity.
  3. **§3 Memória (`OP-33` — `AGENTS.md:68`):**
     - *Como está:* `"No Antigravity não existe hook SessionEnd (apenas Stop a cada turno), pelo que o ai-memory 3.7.4 mantém sessões ended: false e pode gerar auto-handoffs 'Continue from last request: ...' ao fim de turnos já concluídos..."`
     - *Problema:* pin de versão obsoleto (`3.7.4` vs `3.7.5` real) e atribuição exclusiva ao Antigravity quando `open-code` sob `3.7.5` também deixa `ended: false` e gera auto-handoffs pós-turno concluído (`OC-39`).
     - *O que melhorar:* trocar por `"No Antigravity (sem hook SessionEnd, apenas Stop por turno) e em sessões open-code sem session-end, o ai-memory mantém sessões ended: false e pode gerar auto-handoffs 'Continue from last request: ...' ao fim de turnos já concluídos: valide sempre contra git log/memory_recent antes de segui-los e descarte os obsoletos com memory_handoff_cancel."`
     - *Comportamento esperado:* ambos os agentes validam auto-handoffs contra `git log`/`memory_recent` sem falso conforto de versão ou cliente.
  4. **§6 Segurança e limites (`OP-33` — `AGENTS.md:91`):**
     - *Como está:* cita encerramento `void` contra `return res.end/write/redirect` (`api-handler-return.test.js`).
     - *Problema:* não alerta contra `return handle*(req, res)` sem `await` dentro de `try/catch` (`OC-36`, `fd200596`).
     - *O que melhorar:* inserir `"usar return await ao delegar subhandlers assíncronos dentro de try/catch"` logo antes de `"e encerramento void em handlers..."`.
     - *Comportamento esperado:* evita rejeições assíncronas não capturadas em novos handlers de API.
  5. **§7 item 1 (`OP-32` — `AGENTS.md:94`):**
     - *Como está:* linha única de `1.905` caracteres que não menciona a exclusão de `*.db.test.js` no runner jsdom nem os gates de cobertura por arquivo e de banco real (`ADR-0060`).
     - *Problema:* risco de interpretar `"0 skipped"` do jsdom como validação de banco (`OC-35`) + densidade excessiva da linha (`OC-41`).
     - *O que melhorar:* condensar redação repetitiva mantendo 100% dos gatilhos (`coverageThreshold`, `lib/domain/`..`pages/api/`, `42P18`/`23505`, `schema-sources.test.js`, `validate-schema`, todos os alvos de `bench-ground-truth.test.js`, specs Cypress, `cypress.config.js` sem `throw` no import/`setupNodeEvents`/`cypress-config.test.js`/Chrome for Testing) e incorporar de forma enxuta: `"npm test/test:ci (jsdom) excluem *.db.test.js — logo '0 skipped' não prova banco (ADR-0060) — e aplicam coverageThreshold global e por arquivo; para SQL/migrations, rode npm run test:db:container (jest.config.db.js + coverageThreshold próprio) ou valide no CI test-db-coverage.yml."`
     - *Comportamento esperado:* clareza total sobre a separação jsdom × PostgreSQL real e menor densidade em §7.1.
  6. **§7 item 5 (`OP-31` — `AGENTS.md:98`):**
     - *Como está:* exige respeitar regras de proteção e atualizar documento de arquitetura + data em mudança estrutural.
     - *Problema:* não exige validar o contrato documental após editar os 3 docs (`OC-33`).
     - *O que melhorar:* acrescentar ao final: `", validando tests/unit/tests-hygiene/agent-docs-contract.test.js."`
     - *Comportamento esperado:* captura imediata de qualquer linha > `850` chars, link quebrado ou excesso de bytes antes do `test:ci`.
- **O que deve ser preservado:** Toda a estrutura `§0`–`§7`, concisão (`≤ 105` linhas próprias antes de `<!-- ai-memory:start -->`), `§0.1`, `§0.2.1–4` e `6`, `§0.3.1–5`, `§1`, `§2`, `§4`, `§5` (cláusulas anti-`PR-05` travadas em `agent-docs-contract.test.js`), `§7.2`–`§7.4`, `§7.6`–`§7.9` e **integralmente byte a byte** os `3` blocos gerenciados (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`).
- **Impacto nos demais arquivos:** Reforça o respeito automático aos limites de `ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md` e evita regressões no bench, no Jest DB e nos handlers de API para ambos os agentes.

---

### 19.2 Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`
- **Decisão:** **PRESERVAR INTEGRALMENTE INALTERADO.**
- **Justificativa concreta:** Confrontado linha a linha com o código-fonte em `15/12/2026`, apresenta `0` contradições, `0` links quebrados, `0` linhas > `850` chars (máximo `829`), `41.130 B` formatados (`4.950 B` abaixo do limite de leitura única até `§9`), paridade `11/11` de permissões, `45/45` prefixos em `lib/api/rate-limit-keys.js`, `25/25` itens em `§8` e sincronização integral até `2026-12-12` (`ADR-0059`, `ADR-0062` e Ciclo 3 de Design). Nenhuma edição se justifica.

---

### 19.3 Arquivo: `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`
- **Por que precisa ser alterado:** Eliminar o descompasso pontual entre §1.1 item 6 / §2 e as invariantes `#13` e `#14` de `tests/unit/tests-hygiene/css-tokens.test.js` introduzidas em `039d5610` (`OC-34` → `OP-34`).
- **Diagnóstico específico:** Saudável (`38.681 B` formatados, leitura única, `0` linhas > `850` chars, `0` links quebrados, atualizado até `2026-12-12`), necessitando apenas de ajuste cirúrgico em `2` linhas existentes, sem reestruturação.
- **Alterações propostas por seção:**
  1. **§1.1 item 6 — `Botões` (`OP-34` — `docs/ARQUITETURA_SITE_PUBLICO.md:37`):**
     - *Como está:* `6. **Botões:** altura md 40px–44px / lg 48px (área ≥ 44×44px)...`
     - *Problema:* sugere que `Button size="md"` (`40px`) sem elevação atende ao contrato público, quando `css-tokens.test.js` invariante `#14` reprova `<Button>` público abaixo de `44px` (`size="sm"` ou `size="md"` sem classe `min-height: 44px`).
     - *O que melhorar:* ajustar para `"6. **Botões:** alvo clicável obrigatório ≥ 44px em páginas e features públicas (size=\"lg\" 48px ou elevação explícita como .touchButton min-height: 44px; size=\"sm\" e size=\"md\" nus são bloqueados por css-tokens.test.js), --font-size-sm..."` mantendo a linha `≤ 850` caracteres (quebrando em continuação indentada se necessário).
     - *Comportamento esperado:* agentes já aplicam `size="lg"` ou `.touchButton` na primeira implementação pública sem falhar `css-tokens.test.js`.
  2. **§2 nota de rotas complementares (`OP-34` — `docs/ARQUITETURA_SITE_PUBLICO.md:60`):**
     - *Como está:* lista `/blog`, `/blog/[slug]`, `/entrar`, `/minha-conta`, `/checkout/[id]` e `/login`, enquanto `skip-link` aparece citado só no cabeçalho da home `/` (L46).
     - *Problema:* não explicita que o `skip-link` para `#main-content` é obrigatório em toda página com `<main>` (invariante `#13` de `css-tokens.test.js`).
     - *O que melhorar:* acrescentar ao final da nota L60: `"Todas as páginas com <main> mantêm skip-link para #main-content (css-tokens.test.js)."` e atualizar `"Última atualização"` na implementação.
     - *Comportamento esperado:* novas páginas públicas já nascem com `skip-link` + `#main-content`.
- **O que deve ser preservado:** Ordem e nomes das `5` abas públicas, navegação horizontal pública, bloco fixo `"Dicas do Dia"`, aba `"Em Desenvolvimento"` desabilitada, mídia externa exclusiva (Spotify/YouTube), separação Modalidade A × B, `{ cache: 'no-cache' }` nos `6` consumidores (§6), todos os itens `1`–`28` de §7 e integralmente `§8 Regras de Proteção`.
- **Impacto nos demais arquivos:** Alinha o contrato público à blindagem de `css-tokens.test.js` sem alterar o Site Privado nem `AGENTS.md`.

---

### 19.4 Itens que NÃO Devem ser Modificados (Preservação Obrigatória)
1. `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md` (integralmente preservado).
2. Os `3` blocos gerenciados em `AGENTS.md` (`<!-- ai-memory:start/end -->`, `<!-- BEGIN/END:nextjs-agent-rules -->`, `<!-- BEGIN/END:nextjs-agent-upgrade -->`) e as frases travadas por `agent-docs-contract.test.js` (anti-`PR-05` em `§5` e `§7.2`).
3. Todas as regras de proteção em `ARQUITETURA_SITE_PUBLICO.md` §8 e `ARQUITETURA_SITE_PRIVADO.md` §9, ordem/nomes das `5` abas públicas e `11` administrativas, navegação horizontal pública e barra lateral esquerda recolhível exclusiva do painel.
4. `CLAUDE.md`, `docs/AGENTS_OPERACAO.md`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json` e `*_append.md` (eventual réplica do aviso de `conferir-fixer` em `oracle_append.md` fica separada em `§24`).
5. Imutabilidade dos ADRs aceitos (`docs/adr/0001`–`0062`) e histórico completo dos Ciclos 1–5 em `docs/melhoria_agente.md`.
6. Todo código-fonte, testes e workflows (ajustes fora dos `3` docs de referência ficam em `§24` para autorização própria).

---

## 20. Dependências, Impactos e Riscos
- **Dependências:**
  - `OP-30`, `OP-31`, `OP-32`, `OP-33` e `OP-35` em `AGENTS.md` são independentes entre si e devem ser aplicadas juntas em passagem única para controlar a contagem final de linhas próprias (`≤ 105`).
  - `OP-34` em `docs/ARQUITETURA_SITE_PUBLICO.md` é totalmente independente e pode ser aplicada na mesma rodada documental ou isoladamente.
  - Nenhum item depende de alteração de código, teste ou workflow.
- **Impactos Avaliados:**
  - **No OpenCode:** impede diretamente que `@orchestrator`/`@oracle` repitam a perda de docs unstaged com `conferir-fixer` (`OC-32`), evita abortos de `test:ci` por linha > `850` chars nas arquiteturas (`OC-33`), elimina a falsa leitura de `"0 skipped"` no jsdom (`OC-35`) e aplica o aviso de auto-handoffs `ai-memory 3.7.5` também às sessões OpenCode (`OC-39`).
  - **No Antigravity:** reforça validação de `agent-docs-contract.test.js` ao editar docs, evita `return handle*` sem `await` em novos handlers (`OC-36`) e alinha novas entregas públicas de UI à regra `<Button> ≥ 44px` + `skip-link` desde a fase de design (`OC-34`).
  - **Na interpretação, execução de rotinas, acionamento e manutenção:** zero alteração na tabela §0.1 de acionamento das arquiteturas; zero duplicação entre os 3 arquivos; manutenção futura facilitada pela explicitação dos tetos já enforçados pelo CI.
- **Riscos e Cuidados:**
  - **Risco principal — estourar `MAX_AGENTS_OWN_LINES = 105` em `AGENTS.md`:** hoje o arquivo tem **`102` linhas próprias** (`3` linhas de margem). **Cuidado obrigatório:** aplicar `OP-30`, `OP-31`, `OP-32`, `OP-33` e `OP-35` **editando inline os bullets existentes**, sem criar novas seções nem novos parágrafos soltos, mantendo o total em **`102` linhas próprias** (`≤ 105`) e preservando integralmente os tokens exigidos por `agent-docs-contract.test.js` (`arquivo de UI completo tocado`, `módulo irmão do outro ambiente`, `PR-05`, cabeçalho L4 e marcadores gerenciados).
  - **Risco em `ARQUITETURA_SITE_PUBLICO.md` — estourar `850` caracteres na linha `37`:** ao detalhar `OP-34` na L37 (hoje `438` chars), conferir comprimento final `≤ 850` (ou quebrar em linha de continuação indentada) e manter `≤ 46.080` bytes formatados.
  - **Risco de caractere inesperado em `lint:chars` ou link quebrado:** validar ao final com os critérios objetivos da §22.

---

## 21. Sequência Recomendada de Implementação
1. **Revisão e aprovação do operador:** revisar este Ciclo 6, aprovar `OP-30`–`OP-35` (confirmando a preservação intacta de `docs/ARQUITETURA_SITE_PRIVADO.md`) e decidir separadamente sobre os itens operacionais externos de `§24`.
2. **Edição consolidada de `/home/gus/projetos/Caminhar/AGENTS.md`:** aplicar `OP-30`, `OP-31`, `OP-32`, `OP-33` e `OP-35` inline nas seções §0.2.5, §0.3.6, §3 L68, §6 L91, §7.1 e §7.5, preservando `≤ 105` linhas próprias e os `3` blocos gerenciados byte a byte.
3. **Ajuste pontual de `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PUBLICO.md`:** aplicar `OP-34` em §1.1 item 6 e §2, mantendo `≤ 850` chars/linha e `< 40.000` B formatados, e atualizar `"Última atualização"`.
4. **Conferência de preservação de `/home/gus/projetos/Caminhar/docs/ARQUITETURA_SITE_PRIVADO.md`:** verificar `git diff -- docs/ARQUITETURA_SITE_PRIVADO.md` vazio.
5. **Execução integral dos critérios de validação (§22)** e registro de fechamento em `§25` ao final deste documento.

---

## 22. Critérios de Validação
1. **Integridade, concisão e contratos de `AGENTS.md`:**
   - Parte própria antes de `<!-- ai-memory:start -->` **`≤ 105` linhas** (alvo `102`);
   - Blocos `<!-- ai-memory:start/end -->`, `<!-- BEGIN/END:nextjs-agent-rules -->` e `<!-- BEGIN/END:nextjs-agent-upgrade -->` **idênticos byte a byte** ao `HEAD`;
   - Presença objetiva de: aviso contra `conferir-fixer.js`/`orchestrator/conferir.js` com unstaged (§0.3.6), tetos + chamada de `agent-docs-contract.test.js` (§0.2.5/§7.5), reconciliação de contagens em notas datadas (§0.2.5), aviso `ai-memory` sem pin `3.7.4` abrangendo `open-code` (§3 L68), `return await` em `try/catch` (§6 L91) e separação jsdom `"0 skipped"` × `*.db.test.js` / `ADR-0060` (§7.1);
   - Preservação integral das cláusulas anti-`PR-05` em `§5` e `§7.2`.
2. **Alinhamento sem regressão em `docs/ARQUITETURA_SITE_PUBLICO.md`:**
   - §1.1 item 6 exige `<Button>` público `≥ 44px` (`size="lg"` ou `.touchButton`, vedando `size="sm"`/`size="md"` nus conforme `css-tokens.test.js`) e §2 registra `skip-link` (`#main-content`) em toda página com `<main>`;
   - Tamanho formatado `< 40.000` B (`≤ 46.080` B) e **`0` linhas > `850` caracteres**; `100%` das `5` abas, Modalidade A × B, `{ cache: 'no-cache' }` e `§8` preservados.
3. **Preservação intacta de `docs/ARQUITETURA_SITE_PRIVADO.md`:**
   - `git diff -- docs/ARQUITETURA_SITE_PRIVADO.md` retorna vazio (`0` alterações).
4. **Gates automatizados obrigatórios pós-edição (todos com exit `0`):**
   - `npx jest tests/unit/tests-hygiene/agent-docs-contract.test.js` (`4/4` verdes — prova automaticamente limites de linhas/bytes/850 chars, blocos gerenciados, `0` links quebrados e paridade anti-`PR-05`);
   - `npm run lint`, `npm run lint:chars`, `npm run knip`, `npm run lint:workflows`, `npm run security:check-sql`, `npm run security:check-credentials` e `npx jest tests/unit/scripts/bench-ground-truth.test.js tests/unit/scripts/schema-sources.test.js tests/unit/tests-hygiene/ tests/unit/github-workflows/`.

---

## 23. Revisão Final do Plano de Ação
Segunda análise crítica executada conforme a Seção 9 da solicitação:
- **Cobertura completa e corte temporal rigoroso:** todos os `31` commits entre `08/12 07:39:13` e `15/12 07:39:13 BRT` (diferenciando claramente os `9` da faixa de sobreposição já encerrados no Ciclo 5 dos `22` novos pós-Ciclo 5, e excluindo `37c4fb39` anterior ao corte), `3` ADRs novos (`0060`–`0062`) + adendos (`0008`, `0035`), `93` runs do GitHub Actions no snapshot e `27` sessões anteriores do `ai-memory` (`16` `open-code` + `11` `antigravity-cli`) foram auditados diretamente.
- **Análise integral dos 3 arquivos de referência e confronto direto com o código:** `AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md` foram lidos por completo e validados contra código-fonte, workflows, `jest.config*.js`, `agent-docs-contract.test.js` e `css-tokens.test.js` (`15/15` suítes e `6/6` gates estáticos verdes ao vivo). Confirmou-se objetivamente que `ARQUITETURA_SITE_PRIVADO.md` não precisa de alteração e deve ser preservado.
- **Zero duplicação e coerência aritmética verificadas:** `10` ocorrências (`OC-32`–`OC-41`, sem duplicar `OC-21`–`OC-31`) e `6` oportunidades (`OP-30`–`OP-35`: `0` Crítica, `3` Alta, `2` Média, `1` Baixa; soma por categoria `2 + 1 + 1 + 2 = 6`). Nenhuma proposta repete instrução existente nem conflita com regras de proteção (§8 Público, §9 Privado) ou com `agent-docs-contract.test.js`.
- **Risco crítico verificado na revisão:** a margem apertada de `AGENTS.md` (`102/105` linhas próprias) foi explicitada no Plano de Ação (§19.1, §20, §22) exigindo edições estritamente inline para não violar `MAX_AGENTS_OWN_LINES`.
- **Restrição de escrita verificada:** nenhum dos `3` arquivos de referência, código, testes, workflows, configs ou páginas do `ai-memory` foi modificado; exclusivamente `/home/gus/projetos/Caminhar/docs/melhoria_agente.md` recebeu o anexo do Ciclo 6 preservando integralmente os Ciclos 1–5.

---

## 24. Pendências que Dependem de Análise ou Autorização Futura
1. **Higiene operacional do `ai-memory` (`OC-39` — fora dos `3` docs) — RESOLVIDO em `16/12/2026`:** descartado o auto-handoff obsoleto aberto (`01a27e77-a310-72d0-a5b1-4cc31c8c4277`, sessão `9d66f59b`) via `memory_handoff_cancel` (`handoffs: []`) e desambiguado o `1` warning `duplicate` de `_lint/report.md` (`sessions/26a4bb95` × `sessions/eb5d1bed`): renomeado somente o H1 via `memory_write_page` (guardiã limpa; irmã com ` — sessão eb5d1bed`), criado `scripts/diagnostics/ai-memory-session-titles.js` para novas gerações e registrada a regra em `AGENTS.md` §3 (detalhes e validação em `§25.8`).
2. **Comentário de contagem de testes DB em `.github/workflows/test-db-coverage.yml` (`OC-35` — fora dos `3` docs):** linhas `4` e `47` ainda citam `118 testes`, enquanto a suíte atual possui **`119` testes** após `9f21cf65` (`5.20`). Avaliar atualizar para `119` (ou remover o número fixo do comentário para eliminar manutenção repetitiva a cada novo teste DB).
3. **Reforço complementar fora dos `3` docs para o bench (`OC-32`, `OC-37`):** (a) replicar em `.opencode/oh-my-opencode-slim/oracle_append.md` a proibição de rodar `conferir-fixer.js`/`orchestrator/conferir.js` no repositório principal com arquivos unstaged; e (b) avaliar inclusão de `docs/PLANO_ACAO_BENCH_NEXT_16.5.md` em `ARQUIVOS_FORA_COMUNS` de `scripts/bench/copia.js` antes de futura bateria do `explorer`.
4. **Atualização do snapshot remoto do CI (requer rede) — `RESOLVIDO` em `16/12/2026`:** a recaptura manual (`npm run diag:actions:snapshot`, `capturedAt: 2026-12-16T09:02:20.456Z` = `06:02 BRT`) fechou a lacuna registrando **`71/71` `success`** na janela `09/12 09:02Z`–`16/12 09:02Z`, com os `5` commits pendentes (`c11b8cb1` `4` runs, `d6350a37` `4`, `aaa78683` `4`, `ef884fb4` `3`, `db0f8542` `3`) e os k6 `#72` (`13/12`, slot `2026-12-13`, `+14,88h`), `#73` (`14/12`, slot `2026-12-14`, `+16,70h`) e `#74` (`15/12`, slot `2026-12-15`, `+20,16h`). Em seguida, às `06:16 BRT` (`capturedAt: 2026-12-16T09:16:30.927Z`), o **cron externo do host voltou a rodar** e sobrescreveu `logs/diag-actions-cron.log` (uma única execução, `13.942` B / `212` linhas — sobrescrita `>` sem acúmulo e sem erros, `HTTP 4xx/5xx` ou contingência) e o próprio snapshot, que passou a `86` execuções retornadas em `1` página (`truncated: false`) e **`74` runs na janela: `71` `success` + `3` `in_progress`** do novo `HEAD` `39ae7f32` (`ATT - Snapshot atualizado 1612`; Runs `#273` `E2E Isolated (Cypress)`, `#264` `Test Coverage Gate (banco real)` e `#279` `Lint & Test Coverage Gate`, criados `09:16:43Z`). Verificação ao vivo por `gh run view` mostrou `#273` e `#264` `completed`/`success` e `#279` ainda `in_progress`; após os `3` concluírem `success`, uma terceira captura manual às `06:23 BRT` (`capturedAt: 2026-12-16T09:23:40.601Z`) fechou o snapshot em `86` execuções retornadas em `1` página (`truncated: false`) e **`74/74` `success`** na janela — `E2E Isolated (Cypress)` `22/22`, `Lint & Test Coverage Gate` `22/22`, `Test Coverage Gate (banco real)` `22/22` e `Load Tests (k6)` `8/8`, com `0` falhas ativas e `0` históricas. Os logs locais também foram regerados no `HEAD` `39ae7f32`: `tests-output.log` (`273/273` suítes, `2.579/2.579` testes, `exit=0`, `0` ruídos), `coverage-output.log` (`98,24%` Stmts/Lines | `90,62%` Branch | `97,79%` Funcs, `exit=0`) e `eslint.log` (`0` erros/avisos), eliminando o aviso de log defasado emitido na captura do cron. Cadência k6 (idêntica nas três capturas): mediana `+15,5h`, máximo `+20,2h`, maior intervalo `27,5h`, `missedScheduleSlots: []` e `escalationDetected: false` (`2` aumentos consecutivos, `6,48h` de deriva) — critérios de revisão do `ADR-0061` (`>= 2` slots omitidos em `14` dias / apagão `> 48h`) **não atingidos**, restando apenas o alerta informativo de atraso máximo sobre `04:17 UTC`. A cadência real do agendador externo permanece `NÃO DETERMINADO` (últimas execuções registradas: `13/12 00:43Z` e `16/12 09:16Z`); sua configuração vive fora do repositório (sem `crontab` do usuário e com `systemd` indisponível na sessão).
5. **Acompanhamentos e decisões herdadas (sem alteração de escopo nesta auditoria):**
   - **Catálogo Zen / `oracle` (`OC-38`, `ADR-0008`):** manter monitoramento de `muse-ember-1.1-free` (reserva documentada `mimo-v2.6-flash-free`) rodando `npm run models:check` no host OpenCode. **Conferência viva executada em `16/12/2026` no host (`opencode v2.5.1`, `HEAD` `9043a2e0`)**: `npm run models:check` e `npm run models:check -- --service` saíram com **`EXIT=0`** (`12` ids no catálogo; `5` papéis + `title` e a reserva do `orchestrator` `nemotron-3.5-super-vl-free` no catálogo, sem diferença disco × serviço); a reserva documentada `mimo-v2.6-flash-free` (fora da cadeia em array, não conferida pelo script) foi validada à parte em `opencode models` e está **presente**; `tinsel-alpha-free` não está mais listado e `flint-v1.1-free` segue listado (descartado por medição). Nenhuma troca de modelo foi feita; permanece apenas o acompanhamento externo de volatilidade (ver `§25.7` e `ADR-0008` §"16/12/2026").
   - **Cron `Load Tests (k6)` e `Audit Dependencies` (`OC-40`, `ADR-0061`):** monitorar os gatilhos objetivos de revisão do `ADR-0061` (`>= 2` slots omitidos em 14 dias ou apagão `> 48h`) e decidir se `Audit Dependencies` (`summarize-npm-audit.js`) também deverá persistir resumo em artifact.
   - **Design Ciclo 4 (`d6350a37` / `docs/melhoria_design.md` §6.8) — `RESOLVIDO` em `24/12/2026`:** após confronto completo de todos os `.js`/`.jsx` em `pages/` e `components/` contra `pages/styles/variables.css`, foram alinhados `criticalCSSRaw.js` (hex `#000`, `4` fallbacks com deriva, `.skip-link:focus` duplo e `scroll-behavior:auto!important`) e `LazyIframe.js` (migrado para `LazyIframe.module.css` sem hexes avulsos e com `:focus-visible` duplo), e implementado o invariante `#23` em `tests/unit/tests-hygiene/css-tokens.test.js` com allowlist token-backed restrita a `pages/_document.js` (`<meta>`) e `pages/api/placeholder-image.js` (SVG `image/svg+xml`); detalhes em [`docs/melhoria_design.md`](melhoria_design.md) §6.11.
   - **Go-live externo e decisões de produto:** virada HTTPS `live_mode: true` do Mercado Pago (`npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --strict`, decisão sobre `MP_ENABLE_DEBIT_CARD`), etapas estritamente externas pós-[ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md) (Console Google + smoke em prod `H4`, eventual fluxo futuro de definição de senha em contas Google `H6`, e aplicativo OAuth dedicado do Mercado Livre para renovação `6h` de `ML_ACCESS_TOKEN`), destino futuro da aba `"Em Desenvolvimento"`, decisão opcional sobre `axe-core` + `cypress-axe` e execução do checklist de banco (`DEPLOY_proxy_e_IP.md` §8 itens `5`–`12`) quando surgir ambiente remoto de staging/produção.


---

## 25. Registro da Implementação, Confronto com Código/Testes e Avaliação Final — Ciclo 6 (15/12/2026)

Após a auditoria e revisão do Plano de Ação do Ciclo 6 (`§1`–`§24`), todas as **`10` ocorrências (`OC-32` a `OC-41`)** e **`6` oportunidades (`OP-30` a `OP-35`)** mais os itens acionáveis de `§24` foram confrontados diretamente com os arquivos do projeto, testes, workflows e `ai-memory`, resultando em plano revisado, implementação, blindagem automatizada e validação final em `15/12/2026`.

### 25.1 Resumo do Tratamento das Ocorrências (`OC-32` a `OC-41`)

| Ocorrência | Situação no diagnóstico (§13) | Ação executada neste fechamento (`15/12/2026`) | Status final em `15/12` |
|---|---|---|---|
| **OC-32** (`conferir-fixer` apagou `4` docs unstaged em `10/12`) | Resolvida na sessão; lacuna preventiva em `AGENTS.md` | Corrigida divergência factual no código: `orchestrator/conferir.js` e `papeis/conferir.js` são read-only; [conferir-fixer.js](../scripts/bench/papeis/conferir-fixer.js) foi endurecido com `exigirArvoreLimpa`/`restaurarArvore` ([arvore.js](../scripts/bench/arvore.js)) + `try/finally` e guarda [bench-conferir-fixer.test.js](../tests/unit/scripts/bench-conferir-fixer.test.js); atualizados [AGENTS.md](../AGENTS.md) §0.3.6, [oracle_append.md](../.opencode/oh-my-opencode-slim/oracle_append.md) e o gotcha no `ai-memory` | **Resolvida na causa raiz e blindada** |
| **OC-33** (`ARQUITETURA_SITE_PUBLICO.md` L127 > `850` chars quebrou `test:ci`) | Resolvida em `5625b88d`; lacuna preventiva em `AGENTS.md` | Explicitados em [AGENTS.md](../AGENTS.md) §0.2.5 e §7.5 os tetos de `agent-docs-contract.test.js` (`≤ 105` linhas próprias; `≤ 46.080` B formatados; `≤ 850` chars/linha; `0` links quebrados) e a obrigação de validá-lo ao editar os `3` docs | **Resolvida e prevenida** |
| **OC-34** (`PR-05` + `ARQUITETURA_SITE_PUBLICO.md` §1.1 item 6 vs `#14`) | Resolvida no código; micro-ajuste documental | Alinhados [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) §1.1 item 6 (`<Button>` público `≥ 44px` via `size="lg"` ou `.touchButton`, vetando `sm`/`md` nus) e §2 (`skip-link` para `#main-content` em toda página com `<main>`) e travado o contrato em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) | **Resolvida integralmente** |
| **OC-35** (`"0 skipped"` jsdom × `*.db.test.js` / `ADR-0060` + `118` no YAML) | Ativa na doc normativa; comentário `118` vs `119` no YAML | Atualizado [AGENTS.md](../AGENTS.md) §7.1 com a separação `jsdom` × `*.db.test.js` (`ADR-0060`) e gates por arquivo/DB; ampliado [jest-config.test.js](../tests/unit/tests-hygiene/jest-config.test.js) travando `testPathIgnorePatterns` + os `14` gates (`global` + `13` arquivos) e `jest.config.db.js`; removida contagem hardcoded `118` em [test-db-coverage.yml](../.github/workflows/test-db-coverage.yml) | **Resolvida e blindada** |
| **OC-36** (`return handle*(req, res)` sem `await` em `try/catch`) | Resolvida em `fd200596`; alerta ausente em `AGENTS.md` | Varredura horizontal em `pages/api/`, `lib/api/` e `lib/auth/` confirmou `0` ocorrências restantes; incluído `return await` em [AGENTS.md](../AGENTS.md) §6 e criada guarda estática em [api-handler-return.test.js](../tests/unit/tests-hygiene/api-handler-return.test.js) | **Resolvida e prevenida** |
| **OC-37** (`next 16.5.1` no canário + `PLANO_ACAO_BENCH_NEXT_16.5.md`) | Resolvida localmente; exclusão pendente em `copia.js` | Incluído `docs/PLANO_ACAO_BENCH_NEXT_16.5.md` em `ARQUIVOS_FORA_COMUNS` de [copia.js](../scripts/bench/copia.js) e travado em [bench-copia.test.js](../tests/unit/scripts/bench-copia.test.js) | **Resolvida e protegida** |
| **OC-38** (Volatilidade externa do catálogo Zen no `oracle`) | Mitigada (`oracle` → `muse-ember-1.1-free`) | Mantido monitoramento externo via `npm run models:check` no host OpenCode (`ADR-0008`); fora do host OpenCode retorna `EXIT=2` (`NÃO VERIFICADO`). **Conferência viva em `16/12/2026` no host: `EXIT=0` em `--standalone` e `--service`, `12` ids no catálogo, `mimo-v2.6-flash-free` presente à parte (ver `§25.7`)** | **Mitigada (externa)** |
| **OC-39** (`ai-memory 3.7.5 (client)` e `ai-memory 3.7.5 (server)`: `ended: false` / auto-handoffs + `duplicate`) | Ativa (`3.7.4` fixo em `§3` L68; `2` handoffs em `§24`) | Removido pin de versão de [AGENTS.md](../AGENTS.md) §3 L68 e incluídas sessões `open-code` sem `session-end`; confirmado ao vivo `ai-memory 3.7.5 (client)` e `ai-memory 3.7.5 (server)` via `ai-memory status`; travado bloqueio anti-pin por regex em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js); confirmado `memory_handoff_list` vazio (`handoffs: []`) e preservadas páginas de sessão auto-geradas | **Resolvida na norma; limitação externa do hook** |
| **OC-40** (Cadência externa `Load Tests (k6)` e `summary.md`) | Blindada (`ADR-0061` + artifact Run `#71`) | Contrato `cron: '17 4 * * *'` e persistência de `summary.md` verificados verdes em [load-tests-workflow.test.js](../tests/unit/github-workflows/load-tests-workflow.test.js) (`4/4`) e `npm run lint:workflows` | **Blindada (monitoramento em `§24`)** |
| **OC-41** (Contagens defasadas em inventários + `AGENTS.md` `§7.1` denso) | (a)/(b) resolvidas; (c) ativa (`102/105`, `1.905` chars) | Incluída regra de reconciliação de contagens/resumos correntes em [AGENTS.md](../AGENTS.md) §0.2.5; condensado `§7.1` de **`1.905 → 1.612`** chars mantendo `102/105` linhas próprias; e reconciliadas §5.13, §5.16 e §6 em [PROJECT_tests.md](PROJECT_tests.md) | **Resolvida integralmente** |

### 25.2 Execução do Plano de Ação (`OP-30` a `OP-35` + Itens Acionáveis de `§24`)

| Item | Prioridade | Escopo executado | Resultado |
|---|---|---|---|
| **OP-30** | Alta | Endurecimento fail-closed de [conferir-fixer.js](../scripts/bench/papeis/conferir-fixer.js) via [arvore.js](../scripts/bench/arvore.js), criação de [bench-conferir-fixer.test.js](../tests/unit/scripts/bench-conferir-fixer.test.js), atualização de [AGENTS.md](../AGENTS.md) §0.3.6 e [oracle_append.md](../.opencode/oh-my-opencode-slim/oracle_append.md) (`§24` #3a) e correção do gotcha no `ai-memory` | **Executada e validada** |
| **OP-31** | Alta | Explicitação dos tetos (`105` linhas, `46.080` B formatados, `850` chars/linha, `0` links quebrados) e chamada de `agent-docs-contract.test.js` em [AGENTS.md](../AGENTS.md) §0.2.5 e §7.5 | **Executada e validada** |
| **OP-32** | Alta | Condensação de [AGENTS.md](../AGENTS.md) §7.1 (`1.905 → 1.612` chars) explicitando exclusão de `*.db.test.js` no `jsdom` (`ADR-0060`) e ampliação de [jest-config.test.js](../tests/unit/tests-hygiene/jest-config.test.js) | **Executada e validada** |
| **OP-33** | Média | Atualização de [AGENTS.md](../AGENTS.md) §3 L68 (sem pin hardcoded de versão — ambiente vigente `ai-memory 3.7.5 (client)` e `ai-memory 3.7.5 (server)` —, incluindo `open-code`) e §6 L91 (`return await` em `try/catch`) + guardas em [api-handler-return.test.js](../tests/unit/tests-hygiene/api-handler-return.test.js) e regex anti-pin em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) | **Executada e validada** |
| **OP-34** | Média | Alinhamento de [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) §1.1 item 6 (`≥ 44px`/`.touchButton`) e §2 (`skip-link` em todas as páginas com `<main>`), com data `2026-12-15` e guarda em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) | **Executada e validada** |
| **OP-35** | Baixa | Regra de reconciliação de contagens/resumos correntes ao anexar notas datadas em [AGENTS.md](../AGENTS.md) §0.2.5 e reconciliação completa de [PROJECT_tests.md](PROJECT_tests.md) (§5.13, §5.16, §6 e rodapé) | **Executada e validada** |
| **§24 #2 e #3b** | Complementar | Remoção da contagem fixa `118` em [test-db-coverage.yml](../.github/workflows/test-db-coverage.yml) e exclusão de `docs/PLANO_ACAO_BENCH_NEXT_16.5.md` em [copia.js](../scripts/bench/copia.js) + [bench-copia.test.js](../tests/unit/scripts/bench-copia.test.js) | **Executados e validados** |

### 25.3 Divergências Factuais Descobertas no Confronto com Código/Testes e Corrigidas

1. **Papel real dos conferidores do bench (`OC-32`):** o relato inicial e o gotcha atribuíam restauração destrutiva tanto a `conferir-fixer.js` quanto a `orchestrator/conferir.js` via `arvore.js` e recomendavam `--saida isolado`. O confronto revelou que `orchestrator/conferir.js` (e `papeis/conferir.js`) não tocam na árvore, que `conferir-fixer.js` não usava `arvore.js` (tinha `restaurar()` própria sem `exigirArvoreLimpa()`), e que `--saida` não isolava `RAIZ`. A causa raiz foi corrigida no próprio `conferir-fixer.js` e a redação normativa + gotcha foram alinhados aos fatos.
2. **Tamanho da linha `37` de `docs/ARQUITETURA_SITE_PUBLICO.md` (`OC-34`):** `§20` citava `438` caracteres, mas a medição exata era **`594`** caracteres antes da edição; após o ajuste, ficou em **`749`** caracteres (`0` linhas > `850`).
3. **Handoffs do `ai-memory` (`OC-39` / `§24 #1`):** `memory_handoff_list` já retornou **`handoffs: []`** na execução (os `2` auto-handoffs citados em `§24 #1` já não estavam abertos); o único item em `_lint/report.md` permanece sendo `1` warning `duplicate` estrutural em páginas de sessão auto-geradas.
4. **Defasagens vivas em `docs/PROJECT_tests.md` (`OC-41`):** §5.16 omitia `agent-docs-contract.test.js` e citava a versão anterior da invariante `#14` em `css-tokens.test.js`, e §6 ainda trazia `318 .js / 285 *.test.js` (`271` suítes / `2.542` testes) frente aos acréscimos de `12/12` (`319 / 286`, `272 / 2.572`) — tudo reconciliado com a contagem atual pós-Ciclo 6 (**`320` `.js` / `287` `*.test.js`**, **`273` suítes / `2.578` testes**).

### 25.4 Métricas Medidas e Evidências de Validação Pós-Edição (`15/12/2026`)

- **Integridade dos `3` arquivos de referência:**
  - `AGENTS.md`: **`102` linhas próprias** (`≤ 105`), `§7.1` reduzido de `1.905` para **`1.612`** caracteres, `3` blocos gerenciados **idênticos byte a byte ao `HEAD`** e `0` links quebrados.
  - `docs/ARQUITETURA_SITE_PUBLICO.md`: **`38.933` bytes formatados** (`≤ 46.080` B, `206` linhas úteis), **`0` linhas > `850` chars** (máximo `749`), `Última atualização: 2026-12-15`, `§8` preservado e `0` links quebrados.
  - `docs/ARQUITETURA_SITE_PRIVADO.md`: **preservado integralmente inalterado** (`git diff -- docs/ARQUITETURA_SITE_PRIVADO.md` vazio).
- **Suíte completa e gates executados após a última edição:**
  - `npm run test:coverage:log`: **`273/273` suítes / `2.578/2.578` testes** (`0` skipped, `6/6` snapshots, `exit 0`), cobertura global **`98,24%` Stmts/Lines | `90,62%` Branch | `97,79%` Funcs** (todos os thresholds `global`, por diretório e `13` arquivos individuais verdes).
  - `node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom logs/coverage-output.log` e `npm run test:check-console-noise -- logs/coverage-output.log`: `273/273` sem skips e `0` ruídos (`console.error=0, console.warn=0, act=0, jsdom_nav=0`).
  - Suítes focalizadas (`tests/unit/tests-hygiene/`, `bench-{arvore,copia,conferir-fixer,ground-truth,preparar-copia}.test.js`, `schema-sources.test.js`, `tests/unit/github-workflows/`): **`17/17` suítes / `143/143` testes aprovados** (incluindo `agent-docs-contract.test.js` `5/5`, `css-tokens.test.js` `18/18` e `bench-ground-truth.test.js` `16/16`).
  - Gates estáticos e build: `npm run lint`, `npm run lint:chars`, `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql`, `npm run security:check-credentials` e `npm run build`: **todos `exit 0`**.
  - Versão e docs de memória: `ai-memory status` confirmou **`ai-memory 3.7.5 (server)`** e **`ai-memory 3.7.5 (client)`** (`llm: openai-compat/gemini-3.1-flash-lite`, `embedding: local/all-MiniLM-L6-v2 (384d)`); atualizados em sincronia [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (regex anti-pin sem menção à versão antiga), [ADR-0035](adr/0035-full-ai-memory-activation-with-optional-llm.md) (adendo `2026-12-15`), [ai-memory-error.md](ai-memory-error.md), [PROJECT_raiz.md](PROJECT_raiz.md) (§10.1) e o gotcha `gotchas/antigravity-sem-hook-session-end-gera-auto-handoff-no-stop.md` no `ai-memory`.
  - Conferência documental automatizada: `0` links relativos quebrados nos arquivos atualizados/referenciados e paridade exata de contagens em [PROJECT_tests.md](PROJECT_tests.md) (`320` `.js` / `287` `*.test.js`, `14` `*.db.test.js` com `119` testes) e [PROJECT_scripts.md](PROJECT_scripts.md) (`178` versionados).

### 25.5 Avaliação Crítica Final e Limitações Ambientais

- **Resultado líquido:** todas as ocorrências acionáveis da janela (`OC-32`–`OC-37`, `OC-39` na norma e `OC-41`) estão fechadas e protegidas por testes automatizados, elevando a robustez sem inchar os arquivos normativos (`AGENTS.md` mantido em `102` linhas próprias, `ARQUITETURA_SITE_PRIVADO.md` intacto e `ARQUITETURA_SITE_PUBLICO.md` em `38.933` B formatados).
- **Limitações ambientais registradas (não verificadas no sandbox):**
  1. `npm run models:check` retorna `EXIT=2` (`status: NÃO VERIFICADO`, `spawnSync opencode ENOENT`) fora do host OpenCode (`OC-38`) — **executado no host em `16/12/2026` com `EXIT=0`** (`--standalone` e `--service`, ver `§25.7`); fora do host o código `2` continua sendo a resposta correta e não é "aprovado".
  2. `npm run test:db:container` exige daemon Docker (nenhum SQL/migration foi alterado nesta rodada; as `14` suítes / `119` testes seguem cobertas pelo workflow `test-db-coverage.yml` no CI).
  3. `npm run diag:actions:snapshot` — **resolvido em `16/12/2026`** no host com rede: recaptura manual às `06:02 BRT` (`71/71` `success`, janela `09/12`–`16/12`) seguida da captura automática do cron externo às `06:16 BRT` (`74` runs, `3` ainda `in_progress`) e da recaptura manual às `06:23 BRT` (`capturedAt: 2026-12-16T09:23:40.601Z`) já com `74/74` `success` até `39ae7f32` e os k6 `#72`–`#74`, encerrando o `§24` item 4; permanece aberto apenas o `§24` item 5 (acompanhamento externo de `OC-38`/`OC-40`/Design Ciclo 4/go-live externo).

### 25.6 Confronto Dedicado e Fechamento Verificado das Oportunidades (`OP-30` a `OP-35`, 15/12/2026)

Após o commit `ef884fb4`, foi realizado um confronto dedicado específico do conjunto **`OP-30` a `OP-35`** diretamente contra [AGENTS.md](../AGENTS.md), [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md), [ARQUITETURA_SITE_PRIVADO.md](ARQUITETURA_SITE_PRIVADO.md), os scripts do bench, as suítes de contrato/higiene, os inventários `docs/PROJECT_*.md` e o `ai-memory`, identificando e encerrando `5` lacunas residuais reais sem alterar `AGENTS.md` (`102` linhas próprias) nem `docs/ARQUITETURA_SITE_PRIVADO.md` (`git diff` vazio):

| Oportunidade | Estado encontrado em `ef884fb4` | Lacuna residual real identificada | Ação executada e evidência final |
|---|---|---|---|
| **OP-30** (`conferir-fixer.js` / `arvore.js` em `AGENTS.md` §0.3.6 e `oracle_append.md`) | Implementada no código, `AGENTS.md` §0.3.6, `oracle_append.md` e `3` testes | `bench-conferir-fixer.test.js` ainda não exercitava a restauração no `finally` após erro pós-`aplicarRegressao`; `agent-docs-contract.test.js` não cobria `arvore.js`/`--saida` | Adicionado 4º caso em [bench-conferir-fixer.test.js](../tests/unit/scripts/bench-conferir-fixer.test.js) (fixture com `pages/api/status.js` e falha em `aplicarEscritas` restaura `status.js` com `git status` limpo) e travados `arvore.js` e `--saida` em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-31** (Tetos e chamada de `agent-docs-contract.test.js` em `AGENTS.md` §0.2.5/§7.5) | Implementada em `AGENTS.md` §0.2.5 e §7.5 | `agent-docs-contract.test.js` ainda não validava explicitamente os tetos numéricos (`105`, `46.080`, `850`) no texto de `AGENTS.md` | Incluídas asserções para `105`, `46.080` e `850` no 5º teste de [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-32** (Separação `jsdom` × `*.db.test.js` e thresholds `ADR-0060` em `AGENTS.md` §7.1) | Implementada em `AGENTS.md` §7.1 (`1.612` chars) e `jest-config.test.js` | `jest-config.test.js` não verificava os `12` gates por diretório de `jest.config.js`; `agent-docs-contract.test.js` omitia `"0 skipped"` e `jest.config.db.js`; gotcha `jest-jsdom-0-skipped-nao-significa-db-testado` ainda citava `118` testes | Incluídos os `12` gates por diretório em [jest-config.test.js](../tests/unit/tests-hygiene/jest-config.test.js), travados `"0 skipped"` e `jest.config.db.js` em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) e atualizado o gotcha no `ai-memory` para `119` testes |
| **OP-33** (`ai-memory` sem pin + `open-code` em §3 e `return await` em `try/catch` em §6) | Implementada em `AGENTS.md` §3/§6, `agent-docs-contract.test.js` e `api-handler-return.test.js` | Gotcha `return-sem-await-em-try-catch-api-handler` no `ai-memory` ainda dizia que `api-handler-return.test.js` proibia apenas `return res...`; `2` auto-handoffs obsoletos abertos (`01a27c93`, `01a27c90`) | Cancelados os `2` handoffs via `memory_handoff_cancel` (`handoffs: []`) e atualizado o gotcha no `ai-memory` refletindo `api-handler-return.test.js` e `AGENTS.md` §6 |
| **OP-34** (`ARQUITETURA_SITE_PUBLICO.md` §1.1 item 6 e §2 alinhados a `#13/#14`) | Implementada em §1.1 item 6 e §2 (`2026-12-15`) | Redação `"size=\"sm\" e size=\"md\" nus"` sugeria que `size="sm"` com `.touchButton` seria aceito, mas `css-tokens.test.js:522-525` sempre bloqueia `size="sm"` no público | Precisão contratual aplicada na L37 de [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) (`size="sm"` vedado; `774` chars `≤ 850`, `38.962` B formatados), caso explícito `<Button size="sm" className={styles.touchButton}>` em [css-tokens.test.js](../tests/unit/tests-hygiene/css-tokens.test.js) e guarda em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-35** (Reconciliação de contagens e resumos correntes ao anexar notas datadas) | Regra em `AGENTS.md` §0.2.5 e reconciliação de `PROJECT_tests.md` | [PROJECT_scripts.md](PROJECT_scripts.md) mantinha `140` versionados/`214` no disco e omitia `scripts/bench/` e `scripts/bench/papeis/`; [PROJECT_raiz.md](PROJECT_raiz.md) mantinha `35` vs `36` arquivos na raiz frente a `38` reais no disco | Reconciliados integralmente [PROJECT_scripts.md](PROJECT_scripts.md) (`178` versionados / `252` no disco, `bench/orchestrator/pontuar.js` e tabela completa `scripts/bench/` + `scripts/bench/papeis/`), [PROJECT_raiz.md](PROJECT_raiz.md) (`38` no disco: `36` versionados + `.env`/`.env.local`, data `15/12/2026` e path `/home/gus/projetos/Caminhar/`) e [PROJECT_tests.md](PROJECT_tests.md) (`273` suítes / `2.579` testes) |

- **Avaliação final pós-edição (`15/12/2026`):**
  - `AGENTS.md` preservado em **`102` linhas próprias** (`≤ 105`) com os `3` blocos gerenciados intactos (`git diff -- AGENTS.md docs/ARQUITETURA_SITE_PRIVADO.md` vazio); [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) com `0` linhas `> 850` chars (máximo `774` na L37) e `38.962` B formatados (`≤ 46.080`).
  - Suíte completa jsdom (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom` + `test:check-console-noise`): **`273/273` suítes / `2.579/2.579` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,24%` Stmts/Lines | `90,62%` Branch | `97,79%` Funcs**; suítes focalizadas de higiene/bench/workflows e `npm run build` + todos os gates estáticos (`lint`, `lint:chars`, `knip`, `lint:workflows`, `security:check-sql`, `security:check-credentials`) verdes com `0` links relativos quebrados nos documentos atualizados.



### 25.7 Conferência Viva do Catálogo OpenCode no Host (`OC-38`, 16/12/2026)

Executada no host OpenCode (`opencode v2.5.1`, árvore limpa no `HEAD` `9043a2e0`), fechando a limitação ambiental registrada em `§25.5` item 1 e o acompanhamento de `§24` #5:

- **`npm run models:check` (`--standalone`, config do disco; exit `0`):** catálogo com **`12` ids** (`opencode models`); `designer` `opencode/big-pickle`, `explorer` `opencode/hy4-flash-free`, `fixer` `opencode/iceman-free`, `oracle` `opencode/muse-ember-1.1-free`, `orchestrator` `opencode/deepseek-v4.1-flash-free` e `title` `opencode/hy4-flash-free`, todos `ok`; `cadeia de reserva (preset zen): orchestrator opencode/nemotron-3.5-super-vl-free ok (reserva)`.
- **`npm run models:check -- --service` (config compilada pelo serviço em execução; exit `0`):** mesma lista de 6 agentes e mesma reserva `ok` — disco × serviço em sincronia, sem restart pendente.
- **Reserva documentada do `oracle` fora da cadeia em array:** o script confere apenas cadeias `model: [a, b]`; a reserva documentada `mimo-v2.6-flash-free` (decisão de `09/12`, `provider.no-route` não é failover) foi conferida à parte em `opencode models` e está **presente** no catálogo.
- **Catálogo observado:** `ollama/qwen3-coder:30b`, `opencode/big-pickle`, `opencode/deepseek-v4.1-flash-free`, `opencode/flint-v1.1-free`, `opencode/hy4-flash-free`, `opencode/iceman-free`, `opencode/mimo-v2.6-flash-free`, `opencode/muse-ember-1.1-free`, `opencode/nemotron-3.5-lightning-free`, `opencode/nemotron-3.5-super-vl-free`, `opencode/subq-savant-1.4-free`, `opencode/tidepool-alpha-free`. `tinsel-alpha-free` (o `410 ModelDeprecated` de `09/12`) não está mais listado; `flint-v1.1-free` segue listado (descartado por medição em `10/12`, não por morte).
- **Resultado:** nenhuma troca de modelo ou de preset foi necessária; `OC-38` segue **mitigada (externa)** sob apenas o acompanhamento de volatilidade do catálogo. Evidência registrada também em [ADR-0008](adr/0008-modelos-free-por-agente-sem-repeticao.md) §"16/12/2026".

### 25.8 Desambiguação de títulos duplicados em `sessions/*` e ajuste para novas gerações (`OC-39`, 16/12/2026)

- **Problema confirmado (`_lint/report.md`):** `1` warning `duplicate` entre `sessions/26a4bb95-996f-419a-8066-d45be13fa3f1.md` (`ai-memory/3.5.1`, 20/11/2026, 338 observações, 18.564 chars) e `sessions/eb5d1bed-0a32-4344-832d-93ea0ff532e4.md` (`ai-memory/3.7.5`, 12/12/2026, 211 observações, 12.052 chars), ambas com H1 `# # AUDITORIA SEMANAL — FLUXO DE DESIGN E PLANO DE MELHORIA DO PROJETO CAMINHAR`. Causa: o primeiro prompt do sidecar estático `~/.gemini/config/sidecars/auditoria-semanal-design-do-projeto/sidecar.json` (`args[5]`, cron `CRON_TZ=America/Sao_Paulo 0 12 * * 1`) não tem expansão de data/hora documentada, e o backstop de colisão do `ai-memory 3.7.5` não sufixou a irmã mais nova.
- **Higiene de handoffs:** cancelado via `memory_handoff_cancel` o auto-handoff obsoleto aberto (`01a27e77-a310-72d0-a5b1-4cc31c8c4277`, sessão `9d66f59b`); `memory_handoff_list` retornou `handoffs: []`.
- **Desambiguação aplicada:** via `memory_write_page` com `expected_page_id`, `session_id`, `tier: "episodic"` e `abstract`, somente o H1 foi reescrito: a guardiã (`26a4bb95`, maior conteúdo) para `# AUDITORIA SEMANAL — FLUXO DE DESIGN E PLANO DE MELHORIA DO PROJETO CAMINHAR` (sem o `# #`) e a irmã (`eb5d1bed`) para `# AUDITORIA SEMANAL — … — sessão eb5d1bed`. O corpo fora da linha 1 ficou idêntico byte a byte (372 e 238 linhas); `session_id`, `agent`, `sources`, `tier`, `type` e `generated` preservados; `summary`/`description` migrados para `abstract` e `consolidated: true`/`consolidated_by: agent` (custo conhecido da renomeação).
- **Ajuste para novas gerações:** criado `scripts/diagnostics/ai-memory-session-titles.js` (dry-run por padrão; `--apply` grava via `ai-memory call`), que lê `memory_lint` sem LLM, filtra `duplicate` só de `sessions/*`, limpa o H1 da guardiã (maior `total_chars`) e sufixa as irmãs com ` — sessão <id8>` preservando corpo/metadados; regra registrada em `AGENTS.md` §3, nota datada em `gotchas/lint-duplicate-em-sessions-e-ruido-estrutural.md` no `ai-memory` e decisão registrada como adendo em [ADR-0035](adr/0035-full-ai-memory-activation-with-optional-llm.md).
- **Validação:** `memory_lint` pós-aplicação deixou `_lint/report.md` com `0` warnings (`51` achados, todos `info`: `25` `stale`, `1` `rule_suggestion`, `25` `similarity_candidate`); o script em dry-run pós-aplicação retornou `zero grupos duplicate em sessions/*` (exit `0`); `agent-docs-contract.test.js` (`5/5`), `eslint` no script/`AGENTS.md` e `npm run lint:chars` (`872` arquivos) verdes; inventário reconciliado em [PROJECT_scripts.md](PROJECT_scripts.md) (`179` versionados / `253` no disco; `18` arquivos em `Diagnósticos`).
- **Causa raiz no upstream e encaminhamento (16/12/2026):** o backstop do `ai-memory` lê os títulos via `briefing_for_project`, cujo limite de páginas recentes é truncado em `100` (`reader.rs`, `clamp(1, 100)`), embora `EXISTING_TITLES_QUERY_LIMIT` peça `200`; com `469` páginas latest no projeto (e `>=187` mais novas que a sessão de 20/11), a página antiga ficou fora da janela e o `lint` (que varre todas) acusou o `duplicate` que o write-time guard não via. Aberta a issue [#2960](https://github.com/akitaonrails/ai-memory/issues/2960) com reprodução, causa, sugestão de correção (consulta dedicada sobre todas as páginas visíveis, mantendo o briefing limitado só aos exemplos do prompt) e pedido de teste de regressão com `>100` páginas mais novas; sem PR local porque o host não tem toolchain Rust (`cargo`/`rustc` ausentes). Em `16/12/2026` foi aberto o PR [#2962](https://github.com/akitaonrails/ai-memory/pull/2962) (`fix(consolidate)`, `5` arquivos, `+142/-5`) implementando a consulta dedicada (`latest_titles_and_paths`) e o teste de regressão; a única checagem vermelha era o anchor de mutação `advance-usage-before-enqueue`, já corrigido em `main` por `4ddfe17`. Em `17/12/2026` o PR foi atualizado com `main` (commit `26fac7d72`), todos os checks ficaram verdes (inclusive `dashboard mutation checks`), o fix (`3e48d918`) entrou em `main` pelo merge `099011c6` (`Merge pull request #2962`; o PR do fork foi fechado manualmente) e a issue [#2960](https://github.com/akitaonrails/ai-memory/issues/2960) foi fechada pelo mantenedor. A última release segue `v3.7.5` (`12/12/2026`), sem o fix, então a imagem local e o contorno do script + regra no `AGENTS.md` §3 permanecem até a atualização da release/imagem.
- **Follow-ups identificados no `main` (`17/12/2026`, HEAD `c2ed139`):** a inspeção do código já corrigido achou dois pontos ainda abertos e ambos foram reportados ao upstream como novas issues: (1) [#3004](https://github.com/akitaonrails/ai-memory/issues/3004) — o guard de colisão (`existing_session_page_titles`, usado pelos hooks zero-LLM e pelo `memory_write_page` com `session_id`) ainda executa o `briefing_for_project` completo antes de `latest_titles_and_paths` e descarta o resultado no sucesso (o `.prompt` nem é lido; se o briefing falhar, a consulta completa não é tentada; e `latest_titles_and_paths` ordena por `updated_at DESC` sem uso), além de retomar as duas notas do PR #2962 ainda não incorporadas; (2) [#3005](https://github.com/akitaonrails/ai-memory/issues/3005) — primeiro prompt iniciado por heading Markdown (`# ...`) mantém o `# ` no `title`/frontmatter e o `render_body` gera H1 duplicado `# # ...`, confirmado no banco local (`title = "# AUDITORIA SEMANAL — …"`, body iniciando em `# # AUDITORIA SEMANAL — …`), sem quebra do `retitle_leading_h1` e sem issue prévia cobrindo o caso. As issues seguem `OPEN`; o contorno local não muda enquanto a release `v3.7.5` for a última.
- **PRs upstream abertos e validados (`18/12/2026`):** os dois itens receberam PRs em `17/12/2026` (autor `mdiniz97`), ambos `OPEN`, `MERGEABLE`/`CLEAN` sobre `main` (`c2ed139`) e com todos os checks verdes (inclusive `clippy`, testes, `dashboard mutation checks`, changelog e CodeQL):
  - PR [#3006](https://github.com/akitaonrails/ai-memory/pull/3006) (`04948b9d`, `fix(hooks): drop a heading marker from a prompt-derived session title`, fixa #3005): `strip_atx_heading` em `ai-memory-core/sanitize.rs` remove 1–6 `#` + espaço/tab/EOL (com indentação e sequência de fechamento `#`) preservando `#hashtag`, `####### seven`, `fix #3005`, `# C# tips`; título só-marcador é pulado; aplicado nos dois caminhos zero-LLM (`PromptTitleScan::push` — inclusive corpo do preâmbulo de subagente — e `session_end_equivalence::derive_title`), com testes de tabela, síntese e equivalência; título da observação e `## Prompts` ficam inalterados.
  - PR [#3007](https://github.com/akitaonrails/ai-memory/pull/3007) (`4fa6d2c6`, `fix(consolidate): read latest titles directly for the session-title guard`, fixa #3004): `existing_session_page_titles` consulta `latest_titles_and_paths` direto (briefing só como fallback em erro), `session_page_title_context` mantém o briefing como fonte dos exemplos do prompt LLM e continua preenchendo `raw` com a consulta completa quando o briefing falha, `ORDER BY updated_at DESC` removido (o único consumidor usa `HashSet` via `title_collision_key`) e teste `collision_guard_does_not_depend_on_the_briefing` reproduz a falha antiga.
  - **Validação e resposta:** revisão dos diffs contra o caso local e o `main` não achou defeito bloqueante; comentários publicados confirmando a correção e deixando uma sugestão não bloqueante em cada PR (checar `looks_like_scaffolding` também no texto pós-strip no #3006; opcional cobrir `session_page_title_context` com briefing falhando no #3007): [#3006](https://github.com/akitaonrails/ai-memory/pull/3006#issuecomment-7848056356) e [#3007](https://github.com/akitaonrails/ai-memory/pull/3007#issuecomment-7848056754). Os PRs seguiam `OPEN` naquele momento; o contorno local permanecia enquanto a release `v3.7.5` fosse a última.
- **Merge upstream e fechamento (`19/12/2026`):** os dois PRs foram mergeados em `19/12/2026` e as issues [#3004](https://github.com/akitaonrails/ai-memory/issues/3004)/[#3005](https://github.com/akitaonrails/ai-memory/issues/3005) fechadas como `COMPLETED`; o mantenedor comentou em ambas "Fixed by #3007/#3006, now on `main`. It will ship in the next patch release." Entraram em `main`: `c5dce89c` (`Merge pull request #3006`, com o commit `589bffbb` do mantenedor que só moveu a entrada do `CHANGELOG.md` para baixo do topo de `[Unreleased]` para não conflitar com #3016) e `314af4eb` (`Merge pull request #3007`, com o commit `a1fe2f22` do mantenedor que ordena o fixture de `bounded_session_load.rs` para o teste de byte-identity não depender do plano de consulta após remover `ORDER BY updated_at DESC`, e reembrulha o doc comment de `latest_titles_and_paths`). O código em `main` (`7b2349d3`) confere: guard direto via `latest_titles_and_paths` (briefing só em fallback), `strip_atx_heading` nos dois caminhos zero-LLM e nenhum `ORDER BY` remanescente. A última release segue `v3.7.5` (`12/12/2026`), sem os fixes; o contorno local permanece até a próxima patch release. Nit não bloqueante ainda presente em `main`: `PromptTitleScan::push` e `session_end_equivalence::derive_title` checam `looks_like_scaffolding` no título original antes de usar o texto pós-strip, então um heading que embrulhe scaffolding (`# <system-reminder>...`) passaria como título; reportado como issue [#3038](https://github.com/akitaonrails/ai-memory/issues/3038) em `19/12/2026`.
- **Links relacionados conferidos (`19/12/2026`):** [#3016](https://github.com/akitaonrails/ai-memory/pull/3016) (mergeado no mesmo intervalo, fecha [#3015](https://github.com/akitaonrails/ai-memory/issues/3015)) altera só as regras de redaction de `auth_header`/`token` em `sanitize.rs`, sem sobreposição com `strip_atx_heading`; [#484](https://github.com/akitaonrails/ai-memory/issues/484), [#2450](https://github.com/akitaonrails/ai-memory/issues/2450), [#2805](https://github.com/akitaonrails/ai-memory/issues/2805) (contexto histórico de derivação/filtragem de título) e [#2960](https://github.com/akitaonrails/ai-memory/issues/2960)/[#2962](https://github.com/akitaonrails/ai-memory/pull/2962) (caso anterior) seguem fechados; os timelines de #3004/#3005 não mostram outro vínculo aberto.
- **Conferência dos links e fechamento de #3038 (`21/12/2026`):** os PRs [#3006](https://github.com/akitaonrails/ai-memory/pull/3006) e [#3007](https://github.com/akitaonrails/ai-memory/pull/3007) seguem mergeados, sem novos comentários após `19/12/2026` (2 comentários cada, atualizados em `2026-12-19T15:22Z`); [#3004](https://github.com/akitaonrails/ai-memory/issues/3004)/[#3005](https://github.com/akitaonrails/ai-memory/issues/3005) seguem fechadas `COMPLETED`; a issue [#3038](https://github.com/akitaonrails/ai-memory/issues/3038) foi fechada `COMPLETED` em `2026-12-20T15:40:59Z`. O mantenedor comentou em `2026-12-20T16:40:17Z` que os dois caminhos de título agora avaliam `looks_like_scaffolding` no texto que se torna título após remover o heading (markup block, machine turn, T3 Code sender note e shell prompt decorado; nenhuma regra depende de `#` inicial), com novo teste nos dois caminhos e regressão unitária. Código validado em `7aaf43cf` (`fix(hooks): judge the stripped heading when rejecting scaffolding titles`, filho de `7b2349d3`, `2026-12-20T15:10:53Z`): `!looks_like_scaffolding(&obs.title)` → `!looks_like_scaffolding(heading)` em `session_end_equivalence::derive_title` e `!looks_like_scaffolding(title)` → `!looks_like_scaffolding(heading)` em `PromptTitleScan::push`, mais `heading_wrapped_scaffolding_is_not_a_title_in_either_path` e `a_heading_wrapping_scaffolding_never_titles_the_page`; entrou em `main` pelo merge `a60f8637` (`Merge branch #3038`, pais `9e2f5d06`/`7aaf43cf`). O hash `f1820a682` citado no comentário do mantenedor é o merge seguinte do branch #3041 (pais `a60f8637`/`85810713`), não o commit do fix. O PR draft [#3040](https://github.com/akitaonrails/ai-memory/pull/3040) de `ducnt3` (aberto em `2026-12-20T10:03:44Z`) foi fechado sem merge em `2026-12-20T16:40:23Z`, pois o mantenedor fez a correção diretamente.
- **Releases e runtime local (`21/12/2026`):** `v3.7.6` (tag `d1ec85f6`, publicada em `2026-12-21T04:03:38Z`) inclui os fixes de #2960/#3004/#3005/#3038 — `099011c6`, `c5dce89c`, `314af4eb` e `7aaf43cf` são ancestrais da tag e o `CHANGELOG.md` da tag referencia as três issues; `v3.7.7` (tag `d2494451`, publicada em `2026-12-21T15:08:52Z`) inclui ainda o relacionado PR [#3073](https://github.com/akitaonrails/ai-memory/pull/3073) (`fix(wiki): follow CommonMark ATX H1 rules in derive_title`, merge `20efec29`), sobre regras ATX H1 na wiki e no `strip_leading_h1` do `/web`. O CLI e o container `ai-memory` reportam `3.7.7` (`ai-memory status`: server/client `3.7.7`; imagem criada em `2026-12-21T14:57:55Z`, container iniciado em `2026-12-21T19:15:03Z`), cumprindo a condição de permanência do contorno local (`scripts/diagnostics/ai-memory-session-titles.js` + `AGENTS.md` §3); o contorno foi mantido sem alteração e sua aposentadoria fica pendente de decisão do dono. Validação: `npm run lint:chars`, `tests/unit/tests-hygiene/agent-docs-contract.test.js` e `git diff --check`.
- **Aposentadoria do contorno local (`21/12/2026`, opção 1 escolhida pelo dono):** com `v3.7.6`/`v3.7.7` e runtime local `3.7.7`, rodada uma última vez `node scripts/diagnostics/ai-memory-session-titles.js --apply` para sanear o `duplicate` legado (`sessions/7b89f081-6bc8-4829-b0f3-c253c3eeeece.md` × `sessions/d131809c-3aaa-4645-9b93-c1dbbb0ad1f2.md`; `grupos=1 gravadas=2 erros=0`, exit `0`; `memory_lint` dry-run seguinte com `0` `duplicate` / `58` achados `info`), removidos o script e a regra de `AGENTS.md` §3, reconciliados [PROJECT_scripts.md](PROJECT_scripts.md) (`Diagnósticos` `17` arquivos: `16` `.js` + `1` `.sh`; `scripts/` `178` versionados / `252` no disco), [CHANGELOG.md](../CHANGELOG.md) (`### Removido`) e [ADR-0035](adr/0035-full-ai-memory-activation-with-optional-llm.md) (adendo `21/12/2026`). Validação: `npm run lint:chars`, `tests/unit/tests-hygiene/agent-docs-contract.test.js` e `git diff --check`.

### 25.9 Confronto e Fechamento Acionável de Google Sign-In (`H1`/`H4`/`H6`) e `ML_ACCESS_TOKEN` (17/12/2026)

- **Confronto e decisão ([ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md) e [melhoria_google.md](melhoria_google.md) §Ciclo 7):** confrontados os relatos herdados com código, testes e ambiente:
  - **`H1` (anti-replay `nonce`):** implementado ponta a ponta sem novas rotas em `pages/api/` (`redisSetIfNotExists` em `lib/infra/redis.js`, `claimOneTimeKey`/`isOneTimeKeyClaimed` em `lib/cache/cache.js`, cookie `customerGoogleNonce` em `lib/auth/customer-auth.js`, `expectedNonce` via `timingSafeEqual` em `lib/auth/google-id-token.js`, `GET ?googleNonce=1` + reivindicação única `google_nonce_used:<hash>` em `pages/api/customer/auth.js` preservando cookie em `503`, e `fetchGoogleNonce()` + `nonce` GIS em `pages/entrar.js`).
  - **`H4` (preflight + go-live):** corrigida divergência factual em `scripts/check-env.js` (`validateGoogleEnv` sobre fallback de `NEXT_PUBLIC_GOOGLE_CLIENT_ID`) + novos avisos sem vazar IDs (`.apps.googleusercontent.com` e `SITE_URL` HTTPS em prod) e itens `9`–`12` no checklist oficial [`DEPLOY_proxy_e_IP.md`](DEPLOY_proxy_e_IP.md) §8; Google Cloud Console e smoke produtivo seguem estritamente externos (§0).
  - **`H6` (`password_hash = NULL`):** expostos apenas booleanos seguros `google_linked`/`has_password` em `sanitizeCustomer` (`lib/domain/customers.js`) e exibidos selo `"Conta vinculada ao Google"` + orientação em `pages/minha-conta.js` (`pages/styles/CustomerPages.module.css`, [`design-system/pages/customer.md`](../design-system/pages/customer.md)), preservando anti-enumeração no login (`'E-mail ou senha incorretos.'`).
  - **`ML_ACCESS_TOKEN`:** isolado em `tests/setup-env.js` (`VARS_TO_CLEAN`), documentado em `.env.example` (`28` variáveis no template), e `pages/api/admin/fetch-ml.js` corrigido em L14 + curto-circuito `401`/`403` com `warnRejectedMlToken(status)` direto ao fallback HTML e `plain_text || ''` nas descrições.
- **Validação final da entrega (`17/12/2026`):** `npm run test:coverage:log` (`273/273` suítes, `2.591/2.591` testes, `0` skipped, `6/6` snapshots, cobertura global `98,24% Stmts/Lines | 90,72% Branch | 97,82% Funcs`), `agent-docs-contract.test.js` (`5/5`), `bench-ground-truth.test.js` (`16/16`), `css-tokens.test.js` (`18/18`), `test:check-console-noise` (`0` ruídos), gates estáticos e `npm run build` verdes com `0` links quebrados nos docs atualizados (Docker ausente no sandbox para `test:db:container`, mantendo `customers.db.test.js` sob cobertura do CI `test-db-coverage.yml`).
- **Validação remota pós-push no CI e logs locais em `HEAD` (`19/12/2026`):** snapshot oficial [`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json) (`capturedAt: 2026-12-20T00:07:46.493Z`, janela `13/12`–`20/12`, `1` página, `truncated: false`) registra **`52/52` `success`** (`E2E Isolated (Cypress)` `15/15`, `Lint & Test Coverage Gate` `15/15`, `Test Coverage Gate (banco real)` `15/15`, `Load Tests (k6)` `7/7`, `0` falhas): aprovados `eaef63c2` (`Test Coverage Gate (banco real)` `#271` ID `50544357430` comprovando `customers.db.test.js` em PostgreSQL real no CI, `E2E` `#280` ID `50544357274` e `Lint & Coverage` `#286` ID `50544357414`) e o `HEAD` atual `1261724c` (*ATT - Update and Skills*, `#272` ID `50555994416`, `#281` ID `50555994413`, `#287` ID `50555994505`, com bump `next 16.5.1 → 16.5.3` mantendo `bench-ground-truth.test.js` `16/16` verde). Logs locais regenerados em `1261724c` (`2026-12-20T00:02–00:07Z`): `tests-output.log` (`273/273` suítes, `2.591/2.591` testes, `30,8 s`, `exit=0`, `0` ruídos), `coverage-output.log` (`98,24%` L / `90,72%` B / `97,82%` F, `113,9 s`, `exit=0`, `0` ruídos) e `eslint.log` (`exit=0`, `0` erros/avisos). Cadência `Load Tests (k6)` (`#72`–`#78`, `7/7` `schedule`, `0` manual): mediana `+11,2 h`, máx `+20,2 h` (`#74`), maior intervalo `27,5 h`, tendência de queda `+14,9 h → +5,8 h` (`delayDriftHours: -9,06 h`, `0` aumentos consecutivos, `missedScheduleSlots: []`, `escalationDetected: false` — critérios do [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md) não atingidos).

---

# Relatório de Auditoria Semanal — Ciclo 7 (22/12/2026)
## Fluxo de Trabalho do OpenCode e Antigravity e Plano de Melhoria dos Agentes

## 1. Identificação da Auditoria
- **Projeto:** O CAMINHAR COM DEUS (`/home/gus/projetos/Caminhar`)
- **Data e Horário da Execução:** 22/12/2026, 07:18:04 (America/Sao_Paulo, -03:00 / `2026-12-22T10:18:04Z`) *(solicitação recebida às 07:17:48 BRT)*
- **Período Analisado:** de 15/12/2026, 07:18:04 até 22/12/2026, 07:18:04 (America/Sao_Paulo)
- **Amplitude Efetiva:** 7 dias completos (168 horas retroativas).
- **Agentes Avaliados:** OpenCode (`oh-my-opencode-slim`, preset `zen`) e Antigravity (Google DeepMind).
- **Modo de Execução:** **Exclusivamente análise, diagnóstico e elaboração do Plano de Ação.** Nenhuma implementação foi aplicada em `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, código-fonte, testes, workflows, configurações ou `ai-memory`. Único arquivo atualizado: `/home/gus/projetos/Caminhar/docs/melhoria_agente.md`.

---

## 2. Período Analisado
- **Data/Hora da Execução:** `22/12/2026, 07:18:04` (`America/Sao_Paulo`, `-03:00`)
- **Data/Hora Inicial do Período:** `15/12/2026, 07:18:04` (`America/Sao_Paulo`, `-03:00` / `2026-12-15T10:18:04Z`)
- **Data/Hora Final do Período:** `22/12/2026, 07:18:04` (`America/Sao_Paulo`, `-03:00` / `2026-12-22T10:18:04Z`)
- **Quantidade de Dias Efetivamente Abrangidos:** `7` dias completos (`168` horas).
- **Corte Estrito de Fronteira e Sobreposição Parcial com o Ciclo 6:**
  - Commits anteriores ao corte exato de `168h` (como `d6350a37` em `14/12`) foram excluídos das evidências operacionais.
  - Como o Ciclo 6 executou em `15/12/2026, 07:39:13 BRT`, existe uma faixa de sobreposição de **`21 min`** (`15/12 07:18:04` → `15/12 07:39:13 BRT`): **`0` commits Git** caem nessa faixa (o 1º commit da janela é `aaa78683` às `15/12 07:57:48 BRT`). Apenas **`1` sessão `ai-memory`** (`abe30ff0`, última atividade `15/12 07:38:22 BRT` / `10:38:22Z`) cai nessa faixa e já foi auditada no Ciclo 6 — contabilizada no total de `22` sessões anteriores da janela estrita, sem duplicar ocorrências antigas.
- **Diferenciação Estrita entre Referências Estruturais e Evidências Operacionais:**
  - **Referências estruturais (lidas integralmente, independentemente da data de modificação):**
    - [`AGENTS.md`](../AGENTS.md): `279` linhas úteis (`280` c/ quebra final), **`102/105` linhas próprias** antes de `<!-- ai-memory:start -->`, `31.678` B brutos / `32.971` B formatados, maior linha `1.612` chars (`§7.1`, L94), `3` blocos gerenciados intactos (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`), `0` links quebrados.
    - [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md): `253` linhas úteis, `40.347` B brutos / **`41.510/46.080` B formatados** (`4.570` B de folga), maior linha **`829/850` chars na L140** (`21` chars de folga), `Última atualização: 2026-12-22`, `0` links quebrados.
    - [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md): `210` linhas úteis, `40.659` B brutos / **`41.607/46.080` B formatados** (`4.473` B de folga; cresceu **`+2.926` B** frente a `38.681` B no Ciclo 6), maior linha **`797/850` chars na L156**, `Última atualização: 2026-12-22`, `0` links quebrados.
    - Complementos: [`docs/AGENTS_OPERACAO.md`](AGENTS_OPERACAO.md), [`CLAUDE.md`](../CLAUDE.md), `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/*_append.md`, `jest.config.js`, `jest.config.db.js`, `tests/unit/tests-hygiene/{agent-docs-contract,jest-config}.test.js` e schemas MCP (`ai-memory`, `mercadopago-mcp-server`).
  - **Evidências operacionais (exclusivamente `15/12 07:18:04` → `22/12 07:18:04 BRT`):** `21` commits Git (`aaa78683`..`aa5fa96c`), `4` ADRs novos (`0063`, `0064`, `0065`, `0066`) + adendos em `ADR-0035` e `ADR-0008`, [`CHANGELOG.md`](../CHANGELOG.md), [`docs/melhoria_mercadopago.md`](melhoria_mercadopago.md) (Ciclos 4, 5, 6 e Backlog UI `B1`–`B7`), [`docs/melhoria_google.md`](melhoria_google.md) (Ciclo 7), `61/61` runs do GitHub Actions em [`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json) (`capturedAt: 22/12 07:08:10 BRT`), `22` sessões anteriores capturadas pelo MCP `ai-memory` (`5.710` observações, `37` páginas atualizadas, `2` warnings em `_lint/report.md`, `2` handoffs abertos), logs locais em `HEAD aa5fa96c` (`22/12 07:04–07:07 BRT`) e execução ao vivo de gates estáticos/canários somente leitura em `22/12/2026`.

### Atualização de Status dos Itens Abertos do Ciclo 6 (§24 e §25)

| Item do Ciclo 6 | Situação em 15/12 (§24 / §25) | Status atualizado em 22/12/2026 | Evidência na janela (15/12 07:18 → 22/12 07:18) |
|---|---|---|---|
| **OP-30 a OP-35** (Plano do Ciclo 6) | Implementadas e fechadas (`ef884fb4`, `db0f8542`) | **Encerradas e comprovadas em operação** | `OP-30` evitou execução destrutiva de `conferir-fixer.js` (`df6b7057`, `214a983d`, `ff6a5069` avisaram e respeitaram explicitamente); `OP-31` manteve `agent-docs-contract.test.js` (`5/5`) verde toda a semana; `OP-33` atravessou 3 upgrades do `ai-memory` (`3.7.5 → 3.7.8`) sem drift de versão em `AGENTS.md` §3 nem regressão de `return await`. |
| **§24 #1.** `OC-39` (`ai-memory` `duplicate` / handoffs) | Aberto no upstream (`v3.7.5`) | **Resolvida no upstream (`v3.7.6`/`v3.7.7`, contorno aposentado em `30507e65`); recorrência residual evoluída sob `3.7.8` (`OC-46`)** | Issues `#2960`/`#3004`/`#3005`/`#3038` corrigidas em `v3.7.6`/`v3.7.7` e script local removido em `30507e65`; porém em `22/12` há `2` novos auto-handoffs obsoletos (`01a29d40`, `01a29d42`) e `_lint/report.md` congelado em `21/12 19:09:18Z` com `2` warnings antigos (`duplicate`) porque a checagem pós-limpeza rodou só em `dry_run`. |
| **§24 #2.** Comentário `118` em `test-db-coverage.yml` (`OC-35`) | Reaberta (`118 → 119`) | **Encerrada** | Resolvida em `ef884fb4` com texto sem contagem fixa; suíte DB avançou para **`120` testes** (`14` suítes) em `d53101e8` sem quebrar comentário. |
| **§24 #3.** `oracle_append.md` + `copia.js` | Pendente | **Encerrada** | Ajustes aplicados e travados por testes em `ef884fb4`/`db0f8542`. |
| **§24 #4.** Snapshot de CI | Pendente recaptura | **Encerrada** | Recapturado em `16/12` (`39ae7f32`/`9043a2e0`) e novamente em `22/12 07:08:10 BRT` (`61/61` `success` até `HEAD aa5fa96c`). |
| **§24 #5.** Pendências externas herdadas (`OC-38`, Google `H1`/`H4`/`H6`, `ML_ACCESS_TOKEN`, go-live MP, `"Em Desenvolvimento"`, `axe-core`) | Pendente | **Parcialmente encerrada** | **Resolvido:** `OC-38` validada ao vivo no host (`16/12`, `EXIT=0`, `659ca130`); Google `H1`/`H4`/`H6` e código/docs `ML_ACCESS_TOKEN` fechados em `eaef63c2` ([ADR-0063](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md)). **Permanecem externos:** painel MP (`Checkout Pro → Checkout Transparente / Orders API`, webhook HTTPS, `high_risk` Sandbox, `live_mode: true` — `OC-50`), Google Console/smoke prod `H4`, futura senha `H6`, app OAuth `ML_ACCESS_TOKEN` (`6h`), `"Em Desenvolvimento"`, `axe-core`, Design Ciclo 4 e resumo `Audit Dependencies`. |

---

## 3. Objetivo da Análise
Executar uma análise profunda, completa, criteriosa e restrita às evidências operacionais dos últimos 7 dias sobre todo o fluxo de trabalho do **OpenCode** e do **Antigravity** no projeto Caminhar, confrontando a operação real com as instruções normativas de `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` e `docs/ARQUITETURA_SITE_PUBLICO.md`, avaliando a integração entre as documentações, verificando mecanismos de prevenção e correção e elaborando um **Plano de Ação detalhado e revisado** para os três arquivos de referência — sem executar nenhuma implementação nesta etapa.

---

## 4. Fontes Consultadas e Evidências Disponíveis
1. **Referências estruturais e configurações de agentes (lidas integralmente):**
   - [`AGENTS.md`](../AGENTS.md) (L1–279), [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) (L1–253) e [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) (L1–210).
   - [`docs/AGENTS_OPERACAO.md`](AGENTS_OPERACAO.md), [`CLAUDE.md`](../CLAUDE.md), `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/{orchestrator,explorer,designer,fixer,oracle}_append.md`, `jest.config.js`, `jest.config.db.js`, `tests/unit/tests-hygiene/{agent-docs-contract,jest-config}.test.js`, schemas MCP (`ai-memory`, `mercadopago-mcp-server`) e [`docs/melhoria_agente.md`](melhoria_agente.md) (Ciclos 1–6 preservados).
2. **Histórico Git estritamente dos últimos 7 dias (`21` commits cronológicos, `15/12 07:57` → `22/12 06:58 BRT`, `0` sobreposição com o Ciclo 6):**
   - **15/12 (`3` commits):** `aaa78683` (Ciclo 6 auditoria), `ef884fb4` (`OC-32` a `OC-41`), `db0f8542` (`OP-30` a `OP-35`).
   - **16/12 (`5` commits):** `39ae7f32` (snapshot 16/12), `9043a2e0` (snapshot 16/12 B), `659ca130` (conferência viva do catálogo OpenCode `OC-38`), `9053ea91` (script `ai-memory-session-titles.js`), `7bae139a` (tracking issue `#2960`).
   - **17/12 (`2` commits):** `2d4f4a09` (tracking `#2960` B), `88e47833` (tracking `#3004`/`#3005`).
   - **18/12 (`1` commit):** `353e95b2` (validação PRs `#3006`/`#3007`).
   - **19/12 (`5` commits):** `eaef63c2` (`ADR-0063`: Google Sign-In `H1`/`H4`/`H6` + `ML_ACCESS_TOKEN`), `1261724c` (bump `next 16.5.3` / `cypress 16.6.0` / skills), `b2c5c60b` (`ATT - LOG`), `d3ff8c2e` (merge upstream `#3006`/`#3007`), `63764a63` (tracking issue `#3038`).
   - **20/12 (`2` commits):** `d53101e8` (mega-commit `58` arquivos: `ADR-0064` + `ADR-0065` + `ADR-0066`), `1c34ac5d` (`3` arquivos, `16 min` depois: Run IDs pós-CI em `CHANGELOG.md`, `PROJECT_tests.md` e `melhoria_mercadopago.md`).
   - **21/12 (`2` commits):** `1509b1cc` (releases `v3.7.6`/`v3.7.7` e fechamento `#3038`), `30507e65` (aposentadoria do contorno `ai-memory-session-titles.js`).
   - **22/12 (`1` commit):** `aa5fa96c` (`48` arquivos: achados não bloqueantes `B1`–`B7` do Front-End-Checklist / `PR-05`).
3. **ADRs e relatórios produzidos/atualizados na janela:**
   - `4` ADRs novos ([`0063`](adr/0063-google-signin-nonce-anti-replay-and-account-link-indicator.md), [`0064`](adr/0064-mercadopago-cycle-4-order-integrity-expiration-lock-and-hardening.md), [`0065`](adr/0065-method-aware-mercadopago-rejection-messages.md), [`0066`](adr/0066-mercadopago-orders-api-mcp-alignment-and-antifraud-enrichment.md)), adendos em [`ADR-0035`](adr/0035-full-ai-memory-activation-with-optional-llm.md) e [`ADR-0008`](adr/0008-modelos-free-por-agente-sem-repeticao.md), [`CHANGELOG.md`](../CHANGELOG.md), [`docs/melhoria_mercadopago.md`](melhoria_mercadopago.md) (Ciclos 4, 5, 6 e Backlog UI `B1`–`B7`) e [`docs/melhoria_google.md`](melhoria_google.md) (Ciclo 7).
4. **MCP `ai-memory` ao vivo (escopo `workspace="pessoal"`, `project="caminhar"`):**
   - `memory_status`: `481` `pages_latest`, `2.025` `pages_all`, `370` sessões, `70.959` observações, `191` `evidence_rows`.
   - `memory_briefing`: `22` sessões anteriores na janela de 7 dias (`15` `open-code`: `6` principais [`abe30ff0` na sobreposição de `21 min`, `fd5c34b2`, `9d66f59b`, `00e50fc9`, `1f76c5fc`, `40ab9452`] + `9` subagentes sequenciais em `20/12`; `7` `antigravity-cli`: `7b89f081`, `2bd0c817`, `69c1e9cc`, `76190b98`, `9b9549de`, `a54a854a`, `b32d0f6b`), `5.710` observações, `37` páginas atualizadas, `2` warnings / `35` achados em `_lint/report.md` (`updated_at: 2026-12-21T19:09:18Z`) e `2` handoffs abertos (`01a29d40`, `01a29d42`).
   - Leitura integral de notas, sessões, `_lint/report.md`, `_rules/auditoria-de-agentes-revisao-completa.md`, gotchas e observações dos `9` subagentes OpenCode de `20/12` (`ace52176`, `e8b09c12`, `17364f87`, `00be1be2`, `ff6a5069`, `df6b7057`, `3c0bbc78`, `74565878`, `214a983d`) e das sessões Antigravity (`76190b98`, `a54a854a`, `b32d0f6b`).
5. **Snapshot de CI e logs locais em `HEAD aa5fa96c`:**
   - [`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json) (`capturedAt: 2026-12-22T10:08:10.153Z` / `07:08:10 BRT`, `pagesFetched: 1`, `truncated: false`): **`61/61` runs `success` (`100%`, `0` falhas)** — `Lint & Test Coverage Gate` `18/18` (`#293`), `Test Coverage Gate (banco real)` `18/18` (`#278`), `E2E Isolated (Cypress)` `18/18` (`#287`), `Load Tests (k6)` `7/7` (`#80`, `0` slots perdidos, `escalationDetected: false`, mediana `+6,7 h`, máx `+20,2 h`, tendência `+20,2 h → +7,6 h`).
   - Logs locais (`22/12 07:04–07:07 BRT`): `276/276` suítes jsdom, **`2.660/2.660` testes** (`0` skipped, `6/6` snapshots, `0` ruído de console), cobertura global **`98,34%` Stmts/Lines | `90,81%` Branch | `98,02%` Funcs** (acima de `98,24% / 90,63% / 97,79%` no Ciclo 6), [`logs/eslint.log`](../logs/eslint.log) `0` erros/avisos e `14/14` suítes DB reais (`120` testes após `d53101e8`).
6. **Confronto direto no código-fonte e gates somente leitura ao vivo (`22/12/2026`):**
   - Confronto em `lib/domain/orders.js`, `lib/maintenance/expire-orders.js`, `lib/payment/mercadopago.js`, `pages/api/{checkout,webhooks/mercadopago,customer/orders,admin/orders,admin/internal-products}.js` e `components/Admin/AdminSales.js`.
   - Gates estáticos ao vivo: `npm run lint` (`0`), `npm run lint:chars` (`0` em `880` arquivos), `npm run knip` (`0`), `npm run security:check-sql` (`0` em `284` arquivos), `npm run security:check-credentials` (`0` em `119` arquivos), `npm run lint:workflows` (`actionlint 1.7.12`, `0`), `npm run models:check` (`EXIT=2`, `status: NÃO VERIFICADO`, `spawnSync opencode ENOENT`; preset local `zen` sintaticamente válido com `6` modelos e `1` reserva), e **`14/14` suítes Jest** de higiene/canários/workflows (**`110/110` testes aprovados**, incluindo `agent-docs-contract.test.js` `5/5`, `css-tokens.test.js` `18/18`, `bench-ground-truth.test.js` `16/16` e `jest-config.test.js` `4/4`).

---

## 5. Limitações Encontradas Durante a Investigação
1. **`npm run models:check` (`EXIT=2`, `NÃO VERIFICADO`):** `opencode` não está no PATH do sandbox do Antigravity (`spawnSync opencode ENOENT`), conforme previsto em `AGENTS.md` §0.3.6. Última conferência viva no host OpenCode: `16/12/2026` (`EXIT=0`, commit `659ca130`).
2. **Daemon Docker parado no sandbox:** impede executar `npm run test:db:container` e `npm run test:e2e:isolated` localmente; compensado pela evidência remota oficial em [`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json) (`18/18` DB `#278` e `18/18` E2E `#287` aprovados até `HEAD aa5fa96c`).
3. **Causa interna do `HTTP 402 failed/high_risk` em `6/6` PIX Orders Sandbox (`20/12`):** **`NÃO DETERMINADO`** — decisão interna do motor antifraude do Mercado Pago, sem visibilidade de regras server-side do gateway (`OC-50`).
4. **Sessões `ended: false` no `ai-memory` (`13/22`):** ausência de hook `SessionEnd` no Antigravity e nos subagentes do OpenCode; mitigado pelo cruzamento integral com `git log`, ADRs e código-fonte.
5. **Segredos e `.env*`:** não lidos nem exibidos (`AGENTS.md` §6).

---

## 6. Compreensão da Estrutura Atual dos Agentes
- **OpenCode (`oh-my-opencode-slim`, preset `zen`):** opera com `5` papéis especializados (`orchestrator`, `explorer`, `designer`, `fixer`, `oracle`) e anexos `*_append.md` em `.opencode/oh-my-opencode-slim/`. Possui o MCP remoto `frontend-checklist` (`orchestrator` e `oracle`), mas **não** tem `mercadopago-mcp-server`.
- **Antigravity (Google DeepMind):** acumula os `5` papéis em sequência (planejamento/memória → design → implementação → revisão), opera em fluxo Plan/Execute com guardrails locais de `frontend-checklist-global` + `design-system/MASTER.md` (sem o MCP remoto `frontend-checklist`), e passou em `20/12` a dispor globalmente do MCP OAuth `mercadopago-mcp-server` (`14` ferramentas).
- **Acionamento das 3 referências:** `AGENTS.md` define processo, divisão de trabalho, memória, segurança e Definition of Done (`§0`–`§7`); `ARQUITETURA_SITE_PUBLICO.md` rege vitrine, compra interna/checkout, conta do visitante e proteções (`§8`); `ARQUITETURA_SITE_PRIVADO.md` rege painel `/admin`, Gestão de Produtos/Vendas, RBAC, auditoria e proteções (`§9`). Fluxos cruzados (Produtos/Vendas/Google/Checkout) exigem leitura e atualização sincronizada dos dois documentos (`AGENTS.md` §0.1).
- **Continuidade:** apoiada em `ai-memory` (recall/histórico), ADRs em `docs/adr/` (fonte oficial de decisões), `CHANGELOG.md` e relatórios vivos `docs/melhoria_*.md`.

---

## 7. Diagnóstico do `AGENTS.md`
- **O que funciona e deve ser preservado:** `102/105` linhas próprias, `3` blocos gerenciados intactos (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`), regras de segurança em rotas (`§6`), `PR-05` (`§5`/`§7.2`), `OP-30`–`OP-35` comprovadas em operação e teto monitorado por `agent-docs-contract.test.js` (`5/5`).
- **Lacunas e problemas reais da janela:**
  1. **Ausência de governança para `mercadopago-mcp-server` em `§6` (`OC-44`):** ferramentas `get_credentials` e `6` mutações externas (`create_application`, `save_webhook`, `create_test_user`, `add_money_test_user`, `simulate_test_order_status`, `form_homologation`) não têm regra de proibição/autorização explícita nem menção à assimetria Antigravity × OpenCode.
  2. **Regras pós-`ADR-0064` (`AC-MP-28`) não propagadas a `§7.1` e `§7.9` (`OC-43`):** `jest.config.js` passou a ter `13` gates por diretório (adicionando `lib/maintenance/`) e cobertura de `instrumentation.js`, enquanto `§7.9` ainda não exige varredura horizontal em `lib/maintenance/`/`lib/payment/`/`scripts/maintenance/check-mp-production-readiness.js` e ambos `ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md`, nem asserções nominais (sem `errors.length >= N`), nem teste de strings vazias `""` literais do `.env.example`.
  3. **Erosão da regra `§7.6` contra micro-commits pós-CI (`OC-45`):** `1c34ac5d` alterou `CHANGELOG.md` 16 min após `d53101e8` só para anexar Run IDs; além disso, `7` commits de tracking passo a passo de issues upstream elevaram os micro-commits para `11/21` (`52,4%`).
  4. **Nota ausente em `§3` sobre `memory_lint` sem `dry_run` (`OC-46`):** `_lint/report.md` permanece congelado com `2` warnings antigos após limpeza se o check seguinte usar apenas `dry_run`.
  5. **Orçamento estreito (`102/105` linhas próprias):** apenas `3` linhas de margem — todas as melhorias propostas precisam caber inline (ou no máximo `+1` linha → `103/105`).

---

## 8. Diagnóstico da Arquitetura do Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md`)
- **Métricas atuais:** `253` linhas úteis, `40.347` B brutos / **`41.510/46.080` B formatados** (`4.570` B de margem), maior linha **`829/850` chars na L140** (`21` chars de margem!), `Última atualização: 2026-12-22`, `§9` preservado.
- **Descompasso documental confirmado no código (`OC-42`):** o mega-commit `d53101e8` alterou `components/Admin/AdminSales.js`, `pages/api/admin/orders.js`, `pages/api/admin/internal-products.js`, `lib/domain/orders.js` e `lib/maintenance/expire-orders.js`, mas **não atualizou `ARQUITETURA_SITE_PRIVADO.md` §4.8** (editado apenas depois em `aa5fa96c` por `B1`–`B7`). Ficam omitidos em `§4.8` (L140–150):
  1. Proteção imutável de alertas `admin_cancelled_without_api_refund` e `late_approval_ignored` (`lib/domain/orders.js:519,564,610`, `ADR-0064`).
  2. Compartilhamento do advisory lock `724001336` entre agendador automático, CLI e `PUT /api/admin/orders` (`expire_abandoned`), retornando `{ skipped: true, reason: 'lock_not_acquired' }` em concorrência (`lib/maintenance/expire-orders.js:14,31,81`, `ADR-0064`).
  3. Invalidação de `products:*` e auditoria com os `5` contadores também quando `reconciledTerminalCount > 0` (`lib/maintenance/expire-orders.js:95`, `pages/api/admin/orders.js:188,196`, `ADR-0064`).
  4. Toast detalhado em `AdminSales.js` reportando bloqueio por concorrência, reconciliados e falhas (`ADR-0064`).
  5. `PUT /api/admin/internal-products` rejeitando `stock: ''` e `shipping_cost: ''` com `400` (`ADR-0064`).
  6. Paridade do rótulo uniforme `payment_method = 'boleto'` sem duplicação no modal/CSV (`ADR-0066`).
- **Risco estrutural (`OC-47`):** a L140 (`829/850` chars) não comporta nenhuma adição inline sem quebrar `agent-docs-contract.test.js` — precisa ser fatiada primeiro.

---

## 9. Diagnóstico da Arquitetura do Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md`)
- **Métricas atuais:** `210` linhas úteis, `40.659` B brutos / **`41.607/46.080` B formatados** (`4.473` B de margem — cresceu **`+2.926` B** desde `38.681` B no Ciclo 6), maior linha `797/850` chars (L156), `Última atualização: 2026-12-22`, `§8` preservado.
- **Atualizações corretas realizadas na janela:** `ADR-0063` (Google `nonce`/`H6`), `ADR-0065` (`high_risk` por meio), `ADR-0066` (antifraude Orders API, `TRANSIENT_PAYMENT_STATUSES`, manifesto HMAC unificado, `boleto`) e `aa5fa96c` (`B5` refresh `401` em `/minha-conta` e `/checkout/[id]`, já refletido na L159 — sem necessidade de proposta duplicada).
- **Descompasso documental confirmado no código (`OC-42`):** `§3.5` (L131–133) omitiu os contratos introduzidos por `ADR-0064`:
  1. `POST /api/checkout`: resposta `409 CHECKOUT_IN_PROGRESS` (`Retry-After: 2`, sem gravar cache) em concorrência single-flight e `503 CHECKOUT_PERSISTENCE_ERROR` sem rollback destrutivo caso a persistência pós-gateway falhe (`pages/api/checkout.js:310,380,468`).
  2. `POST /api/webhooks/mercadopago`: `eventId` canônico sem depender de `body.action`/`body.type` não assinados (`ADR-0064`).
  3. `GET /api/customer/orders`: validação estrita `parsePositiveInt` em `orderId` (`ADR-0064`).
  4. `lib/payment/mercadopago.js` / preflight: guardas `MP_ORDER_ID_PATTERN` e `MP_SANDBOX_ORDER_IN_PRODUCTION` (`lib/payment/mercadopago.js:553,723,869`).
- **Pressão de bytes (`OC-47`):** com crescimento de `+2.926` B em 7 dias, manter o ritmo atual sem compactar redundâncias levaria ao teto de `46.080` B em cerca de `2` ciclos.

---

## 10. Análise da Integração entre as Documentações
- **Onde o acoplamento funcionou:** Google Sign-In (`ADR-0063`, `eaef63c2`) e Front-End-Checklist `B1`–`B7` (`aa5fa96c`) atualizaram corretamente os lados envolvidos (incluindo `design-system/pages/{admin,customer}.md` e ambos os documentos de arquitetura).
- **Onde falhou:** no fluxo cruzado **OpenCode → Antigravity** do commit `d53101e8`, `ADR-0064` ficou ausente **dos dois** documentos de arquitetura e `ADR-0066` entrou apenas em `ARQUITETURA_SITE_PUBLICO.md` — quebrando a simetria exigida por `AGENTS.md` §0.1 e §0.3.5. Além disso, regras de processo aprovadas em `ADR-0064` (`AC-MP-28`) ficaram só no ADR/relatório sem subir para `AGENTS.md` (violando `§3`: *"Regras de todo turno ficam aqui"*).
- **Assimetria de ferramentas não refletida em `AGENTS.md`:** `frontend-checklist` remoto existe apenas no OpenCode (já documentado em `§5`); `mercadopago-mcp-server` passou a existir apenas no Antigravity (ainda ausente em `§6`).

---

## 11. Diagnóstico do Fluxo Operacional do OpenCode
- **Volume na janela:** `15` sessões `ai-memory` (`6` principais: `abe30ff0` [sobreposição 21m], `fd5c34b2`, `9d66f59b`, `00e50fc9`, `1f76c5fc`, `40ab9452`; e **`9` subagentes sequenciais em `20/12`** sob `1f76c5fc`: `ace52176`, `e8b09c12`, `17364f87`, `00be1be2`, `ff6a5069`, `df6b7057`, `3c0bbc78`, `74565878`, `214a983d`).
- **Acertos comprovados:** separação estrita dos `5` papéis em `20/12` (`@designer` decidindo UI/copy sem tocar em lógica; `@fixer` implementando fases A/B/D e Ciclo 5 com testes reais; `@oracle` rodando `PR-05` completo e respeitando `OP-30` sem executar `conferir-fixer.js` sobre árvore suja — **`0` edições fora do escopo em todos os `9` subagentes**); conferência viva `models:check` (`16/12`, `EXIT=0`, `659ca130`).
- **Fragilidades:** (a) encerrou Ciclo 4/5 (`ADR-0064`/`ADR-0065`) sem commit e sem atualizar `ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md`, deixando árvore suja para outro agente (`OC-42`); (b) todos os `9` subagentes + `2` sessões principais (`00e50fc9`, `1f76c5fc`) ficaram `ended: false`, e `40ab9452` gerou auto-handoff obsoleto `01a29d42` em `22/12` (`OC-46`); (c) `7` commits fragmentados acompanhando issues upstream do `ai-memory` (`7bae139a`..`1509b1cc`, `OC-45`); (d) falha offline de `lint:workflows` por cache `actionlint` ausente em `20/12` (`OC-49`).

---

## 12. Diagnóstico do Fluxo Operacional do Antigravity
- **Volume na janela:** `7` sessões `ai-memory` (`7b89f081`, `2bd0c817`, `69c1e9cc`, `76190b98`, `9b9549de`, `a54a854a`, `b32d0f6b`).
- **Acertos comprovados:** fechamento disciplinado de `OC-32`–`OC-41` e `OP-30`–`OP-35` (`ef884fb4`, `db0f8542`), entrega ponta a ponta de Google `H1`/`H4`/`H6` + `ML_ACCESS_TOKEN` (`eaef63c2`, `ADR-0063`), auditoria somente leitura limpa do MP Ciclo 4 (`9b9549de`), auditoria MCP + implementação `ADR-0066` (`a54a854a`), e fechamento `B1`–`B7` (`aa5fa96c`, `b32d0f6b`) levando a suíte a `2.660/2.660` testes e `98,34%` de cobertura com `0` falhas no CI.
- **Fragilidades:** (a) empilhou `ADR-0066` sobre a árvore suja do OpenCode no mega-commit `d53101e8` (`58` arquivos) e atualizou `ARQUITETURA_SITE_PUBLICO.md` sem sincronizar `ARQUITETURA_SITE_PRIVADO.md` nem incorporar os contratos de `ADR-0064` (`OC-42`); (b) criou micro-commit `1c34ac5d` exclusivamente para Run IDs pós-CI em `CHANGELOG.md` contrariando `AGENTS.md` §7.6 (`OC-45`); (c) operou o novo MCP `mercadopago-mcp-server` sem governança prévia em `AGENTS.md` §6 (`OC-44`); (d) `2/7` sessões `ended: false` (`76190b98`, `b32d0f6b`), auto-handoff obsoleto `01a29d40` em `22/12` e eventos `user-prompt` duplicados (`9b9549de`, `a54a854a`) (`OC-46`); (e) Docker parado no sandbox exigiu validação DB/E2E remota no CI (`OC-49`).

---

## 13. Erros e Ocorrências Identificados

| ID | Tipo | Categoria | Descrição e Evidências | Causa Raiz | Consequências | Agente(s) |
|---|---|---|---|---|---|---|
| **OC-42** | Nova | Documentação | Quebra de sincronização bidirecional Público ↔ Privado no mega-commit `d53101e8` (`58` arquivos, `ADR-0064`/`0065`/`0066`): `ARQUITETURA_SITE_PRIVADO.md` §4.8 não recebeu `ADR-0064`/`0066` (alertas imutáveis, lock `724001336`/`lock_not_acquired`, `products:*` + `5` contadores em `reconciledTerminalCount > 0`, toast `AdminSales`, `PUT` `'' → 400`, `boleto` uniforme); `ARQUITETURA_SITE_PUBLICO.md` §3.5 não recebeu `ADR-0064` (`409 CHECKOUT_IN_PROGRESS`, `503 CHECKOUT_PERSISTENCE_ERROR`, `eventId` canônico, `parsePositiveInt` em `orderId`, `MP_ORDER_ID_PATTERN`/`MP_SANDBOX_ORDER_IN_PRODUCTION`). | OpenCode deixou `ADR-0064`/`0065` sem commit e sem atualizar arquiteturas; Antigravity empilhou `ADR-0066` por cima e atualizou só o doc público. | Divergência entre código real e docs de referência (`AGENTS.md` §0.1/§0.2.5). | OpenCode + Antigravity |
| **OC-43** | Nova | Instruções e orientações | Regras de processo aprovadas em `ADR-0064` (`AC-MP-28`: asserções nominais sem `errors.length >= N`, teste de `""` literais do `.env.example`, varredura em `lib/maintenance/`/`lib/payment/`/`check-mp-production-readiness.js`) e `lib/maintenance/` (`13º` gate de diretório em `jest.config.js` + `instrumentation.js`) não foram propagadas a `AGENTS.md` §7.1 e §7.9. | Atualização ficou restrita ao ADR/relatório de MP, não subindo para a norma de todo turno (`AGENTS.md` §3). | Risco de reincidência de asserts agregados e regressões de env vazia `""` em sessões futuras. | OpenCode |
| **OC-44** | Nova | Confiabilidade e segurança | Novo MCP remoto OAuth `mercadopago-mcp-server` configurado globalmente no Antigravity (`20/12`, `14` ferramentas: `7` leitura, `1` de credenciais `get_credentials`, `6` mutações externas) sem governança em `AGENTS.md` §6 e ausente no OpenCode. | Adição de integração MCP externa fora do fluxo normativo do repositório. | Risco de chamada acidental a `get_credentials` ou mutação na conta MP sem autorização prévia; assimetria não documentada. | Antigravity |
| **OC-45** | Recorrência | Eficiência e organização | Retorno de micro-commit pós-CI (`1c34ac5d`, `20/12`, `16 min` após `d53101e8`, adicionando Run IDs em `CHANGELOG.md`) contrariando `AGENTS.md` §7.6; somado a `2` commits de snapshot (`39ae7f32`, `9043a2e0`), `b2c5c60b` (`ATT - LOG`) e `7` commits de tracking upstream `ai-memory` (`7bae139a`..`1509b1cc`), totalizando **`11/21` (`52,4%`)** micro-commits de docs/logs/tracking (`33` runs de CI acionados). | Hábito de registrar evidência pós-push e cada comentário de issue upstream em commits separados no `main`. | Consumo evitável de fila/tempo de CI e ruído no histórico Git. | Antigravity + OpenCode |
| **OC-46** | Recorrência evoluída (`OC-39`) | Prevenção de erros | Sob `ai-memory 3.7.5 → 3.7.8`: upstream corrigiu `#2960`/`#3004`/`#3005`/`#3038` (`v3.7.6`/`v3.7.7`, contorno aposentado em `30507e65`), mas persistem (a) `2` auto-handoffs obsoletos abertos em `22/12` (`01a29d40` de `b32d0f6b`, `01a29d42` de `40ab9452`), (b) `_lint/report.md` congelado em `21/12 19:09:18Z` com `2` warnings antigos (`duplicate`) por `memory_lint` pós-limpeza ter rodado só em `dry_run`, (c) `13/22` sessões `ended: false` e `user-prompt` duplicados no Antigravity. | Hooks `SessionEnd` ausentes no Antigravity e subagentes OpenCode; `dry_run` não sobrescreve `_lint/report.md`. | `SessionStart` exibe avisos antigos e snapshot de handoff obsoleto. | Externo (`ai-memory`) + Ambos |
| **OC-47** | Nova | Documentação | Crescimento acelerado de `ARQUITETURA_SITE_PUBLICO.md` (**`+2.926` B** em 7d: `38.681 → 41.607/46.080` B formatados) e margem crítica de **`21` chars** em `ARQUITETURA_SITE_PRIVADO.md` L140 (`829/850` chars); `AGENTS.md` em `102/105` linhas próprias. | Adição cumulativa de cláusulas longas sem fatiamento ou compactação. | Próxima adição inline em L140 do Privado quebrará `agent-docs-contract.test.js`; Público atingirá `46.080` B em ~2 ciclos. | OpenCode + Antigravity |
| **OC-48** | Nova | Correções e validações | Falhas técnicas de produto/UI encontradas e corrigidas na semana: `validateGoogleEnv` factual (`eaef63c2`), `8` bugs MP Ciclo 4 (`ADR-0064`), copy PIX `high_risk` do Pedido #38 (`ADR-0065`), lacunas antifraude/Orders API/triplicação HMAC (`ADR-0066`) e `7` achados `B1`–`B7` (`aa5fa96c`, incluindo `B5`, onde refresh `401` fora aplicado só em `checkout/[id].js` no Ciclo 4 sem espelhar `pages/minha-conta.js` até `22/12`). | Ausência prévia de varredura sistemática `PR-05` no par irmão e de asserts nominais de config/env vazia. | Bugs reais detectados antes de produção, exigindo retrabalho corretivo multi-ciclo. | Ambos |
| **OC-49** | Recorrência ambiental | Outras oportunidades | Cache de `actionlint` (`node_modules/.cache/actionlint`) ausente após bump `1261724c`, quebrando `npm run lint:workflows` offline em `9b9549de` (`19/12`) e `1f76c5fc` (`20/12`) até re-cache no host (`22/12`); daemon Docker parado no sandbox bloqueando `test:db:container` e `test:e2e:isolated` localmente. | Limpeza/ausência de cache offline no sandbox e indisponibilidade de Docker no ambiente local do agente. | Validação local incompleta em ambiente offline, compensada pelo CI remoto. | Ambiente |
| **OC-50** | Nova externa | Outras oportunidades | Bloqueio externo Mercado Pago confirmado via `mercadopago-mcp-server` (`20/12`, `ADR-0066`): app OAuth `4930770900643773` registrado como `Checkout Pro` em vez de `Checkout Transparente / Orders API`, `notifications_history` vazio e `6/6` PIX Orders Sandbox retornando `HTTP 402 failed/high_risk` (causa interna `NÃO DETERMINADO`). | Configuração externa da aplicação no Painel de Desenvolvedores MP fora do controle do repositório. | Impede homologação ponta a ponta de PIX/webhook no Sandbox e go-live em produção. | Externo (dono) |

### Correções Relevantes Realizadas no Período (§4.5)

| Entrega / Commit | Problema Original | Solução Aplicada | Tipo | Validação e Resultado |
|---|---|---|---|---|
| `ef884fb4`, `db0f8542` (15/12) | Lacunas `OC-32`–`OC-41` e `OP-30`–`OP-35` do Ciclo 6 | Travas em `agent-docs-contract.test.js`, `jest-config.test.js`, `bench-conferir-fixer.test.js`, `css-tokens.test.js`, reconciliação `PROJECT_*.md` e texto dinâmico em `test-db-coverage.yml` | **Estrutural** | `100%` eficaz na semana (`OP-30`–`OP-35` comprovadas); sem efeitos colaterais |
| `9053ea91` → `30507e65` (16–21/12) | Colisão de títulos `sessions/*` (`#2960`/`#3004`/`#3005`/`#3038`) | Contorno temporário `ai-memory-session-titles.js`, abertura/validação de issues/PRs upstream e aposentadoria após `v3.7.6`/`v3.7.7` | **Pontual → Estrutural (upstream)** | Resolvido no upstream; resíduo apenas em `_lint/report.md` dry-run e auto-handoffs (`OC-46`) |
| `eaef63c2` (19/12, `ADR-0063`) | Replay `nonce` Google `H1`, preflight `H4`, UX `H6`, isolamento `ML_ACCESS_TOKEN` | Nonce único `timingSafeEqual`, `google_linked`/`has_password`, fix `validateGoogleEnv`, curto-circuito `401`/`403` ML | **Estrutural** | CI `#271`/`#280`/`#286` verdes (incluindo `customers.db.test.js` em Postgres real) |
| `1261724c` (19/12) | Dependências desatualizadas (`next 16.5.1 → 16.5.3`, `cypress 16.6.0`, skills) | Bump controlado mantendo canários e suítes | **Pontual** | `bench-ground-truth.test.js` `16/16` e CI `#272`/`#281`/`#287` verdes |
| `d53101e8` (20/12, `ADR-0064`/`0065`/`0066`) | Integridade/lock de pedidos MP, copy `high_risk`, antifraude Orders API, `boleto`, HMAC unificado | Lock `724001336`, alertas imutáveis, `409`/`503`, `TRANSIENT_PAYMENT_STATUSES`, `buildMercadoPagoWebhookManifest`, `X-meli-session-id` | **Estrutural** | CI `#275`/`#284`/`#290` verdes; **colateral:** deixou `OC-42` e `OC-43` (docs descompassados) |
| `aa5fa96c` (22/12, `B1`–`B7`) | Achados não bloqueantes a11y/PR-05 (`B5` refresh `401` assimétrico, navegação por teclado, etc.) | `utils/customerSessionRefresh.js`, `utils/keyboardNavigation.js`, ajustes em `AdminSales`/`minha-conta`/`checkout`/`ContentTabs` | **Estrutural** | `2.660/2.660` testes, `98,34%` cobertura, CI `#278`/`#287`/`#293` verdes |

---

## 14. Rotinas e Procedimentos que Estão Funcionando Corretamente
- **Pipeline de CI e qualidade de testes:** **`61/61` runs `success` (`100%`)** na janela; **`2.660/2.660`** testes jsdom (`0` skipped, `0` ruído de console), cobertura global **`98,34%` Stmts/Lines | `90,81%` Branch | `98,02%` Funcs** e **`14/14` suítes DB reais (`120` testes)** aprovadas no CI (`#278`).
- **Guardrails de contrato e canário:** `agent-docs-contract.test.js` (`5/5`), `css-tokens.test.js` (`18/18`), `bench-ground-truth.test.js` (`16/16`, sobreviveu ao bump `next 16.5.3`), `jest-config.test.js` (`4/4`), `knip` (`0`), `lint` (`0`), `lint:chars` (`0` em `880` arquivos), `security:check-sql` (`0`), `security:check-credentials` (`0`) e `lint:workflows` (`actionlint 1.7.12`, `0`).
- **Eficácia comprovada do Ciclo 6 (`OP-30`–`OP-35`):** `OP-30` bloqueou execuções perigosas de `conferir-fixer.js`; `OP-33` evitou drift em `3` upgrades do `ai-memory`; texto dinâmico em `test-db-coverage.yml` absorveu o `120º` teste DB sem retrabalho.
- **Divisão de papéis no OpenCode:** os `9` subagentes sequenciais de `20/12` executaram estritamente dentro de seus respectivos papéis (`@designer`, `@fixer`, `@oracle`) com `0` edições não autorizadas.
- **Disciplina de auditoria somente leitura:** sessão `9b9549de` (MP Ciclo 4) e o próprio Ciclo 6 respeitaram integralmente o limite sem escrita indevida.
- **Governança de ADRs e k6:** `ADR-0063` a `ADR-0066` 100% aderentes ao template oficial e indexados em `docs/adr/README.md`; `Load Tests (k6)` `7/7` (`0` slots perdidos, `escalationDetected: false`).

---

## 15. Mecanismos de Prevenção e Correção Existentes
- **Mecânicos (altamente eficazes):** gates do CI (`test-coverage.yml`, `test-db-coverage.yml`, `e2e.yml`, `load-tests.yml`), suítes de higiene (`agent-docs-contract`, `css-tokens`, `jest-config`, `rate-limit-keys`, `api-handler-return`, `console-no-global-assignment`, `package-lock-sync`), `bench-ground-truth.test.js`, `check-db-suites-ran.js`, `check-console-noise`, `mp:preflight`.
- **Normativos (eficazes, com lacunas pontuais reveladas na semana):** `AGENTS.md` (não cobre `mercadopago-mcp-server`, `AC-MP-28` nem refresh não-dry-run de `memory_lint`), `*_append.md` e proteções `§8` Público / `§9` Privado. **Ponto cego principal:** nenhum gate automatizado verifica se mudanças em `pages/api/admin/*` ou `ADR-*` atualizaram os **dois** `ARQUITETURA_SITE_*.md`, nem impede micro-commits pós-CI em `CHANGELOG.md` — dependem de disciplina processual (que falhou em `d53101e8` e `1c34ac5d`).

### Avaliação da Qualidade do Fluxo nos 10 Critérios (§5)

| Critério | Avaliação | Fundamentação em Evidências da Janela |
|---|---|---|
| **Organização** | **Alto** | `5` papéis OpenCode estritos (`9/9` subagentes sem desvios), ADRs indexados e `21` commits rastreáveis; ressalva para transferência de árvore suja em `20/12` (`OC-42`). |
| **Clareza** | **Bom com ressalva** | `AGENTS.md` claro e objetivo; porém `AC-MP-28` e governança MCP ficaram fora do arquivo principal (`OC-43`, `OC-44`). |
| **Consistência** | **Atenção** | Quebra de simetria Público ↔ Privado em `d53101e8` (`OC-42`) e refresh `401` assimétrico antes de `aa5fa96c` (`B5`, `OC-48`). |
| **Eficiência** | **Bom com ressalva** | `11/21` (`52,4%`) micro-commits de docs/logs/tracking (`1c34ac5d` + `7` tracking upstream) disparando `33` runs de CI (`OC-45`). |
| **Precisão** | **Alto** | Diagnósticos profundos de MP Ciclo 4/5/6, Google `H1`/`H4`/`H6` e `B1`–`B7` confirmados diretamente no código e banco real. |
| **Prevenção** | **Alto** | `14/14` suítes higiene/canários verdes e `OP-30`–`OP-35` eficazes; lacuna em regras MCP (`OC-44`) e `_lint/report.md` dry-run (`OC-46`). |
| **Confiabilidade** | **Muito Alto** | `61/61` CI `success`, `2.660/2.660` testes, `98,34%` cobertura, `120` testes DB reais e `0` ruído de console. |
| **Continuidade** | **Bom com ressalva** | ADRs e `melhoria_*.md` impecáveis; ruído residual de `13/22` sessões `ended: false` e `2` auto-handoffs obsoletos (`OC-46`). |
| **Documentação** | **Atenção** | `ARQUITETURA_SITE_PRIVADO.md` defasado pós-`d53101e8` com L140 em `829/850` chars; `ARQUITETURA_SITE_PUBLICO.md` cresceu `+2.926` B (`OC-42`, `OC-47`). |
| **Manutenção** | **Bom** | Estrutura modular aguenta ajustes cirúrgicos sem reestruturação; `AGENTS.md` exige rigor no orçamento de `102/105` linhas próprias. |

---

## 16. Oportunidades de Melhoria Identificadas (`OP-36` a `OP-41`)

### OP-36
- **Identificação única:** `OP-36`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** `docs/ARQUITETURA_SITE_PRIVADO.md` §4.8 não reflete os contratos de `ADR-0064` e `ADR-0066` implementados em `d53101e8`, e sua L140 está com `829/850` chars (`21` chars de margem).
- **Evidências encontradas:** `d53101e8` alterou `AdminSales.js`, `admin/orders.js`, `admin/internal-products.js`, `lib/domain/orders.js` e `lib/maintenance/expire-orders.js` sem tocar o doc privado; presença confirmada no código de `admin_cancelled_without_api_refund`, `late_approval_ignored`, lock `724001336`/`lock_not_acquired`, `reconciledTerminalCount > 0`, toast detalhado e `PUT` rejeitando `''`; L140 medida com `829` chars.
- **Origem ou causa identificada:** transferência de árvore suja OpenCode → Antigravity em `20/12` e adições inline acumuladas em L140.
- **Consequências atuais ou potenciais:** agentes que leem apenas o doc privado antes de alterar `AdminSales.js`/APIs admin desconhecem locks, alertas imutáveis e validações; próxima edição inline em L140 quebra `agent-docs-contract.test.js`.
- **Melhoria recomendada:** fatiar a L140 em `2`–`3` linhas curtas (`< 750` chars) e adicionar de forma enxuta em `§4.8` os `6` contratos de `ADR-0064`/`0066`, atualizando `Última atualização`.
- **Arquivo ou procedimento envolvido:** [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) (`§4.8`, L140–150).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** documento normativo de referência está factualmente incompleto em regras de concorrência/estorno/auditoria e à beira de falhar no gate automático de `850` chars/linha.

### OP-37
- **Identificação única:** `OP-37`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** `docs/ARQUITETURA_SITE_PUBLICO.md` §3.5 omitiu `4` contratos de `ADR-0064` e cresceu `+2.926` B em 7 dias (`38.681 → 41.607/46.080` B formatados).
- **Evidências encontradas:** `d53101e8` atualizou `§3.5` apenas para `ADR-0065`/`0066`, omitindo `409 CHECKOUT_IN_PROGRESS` (`Retry-After: 2`, sem cache), `503 CHECKOUT_PERSISTENCE_ERROR` sem rollback (`pages/api/checkout.js:310,380,468`), `eventId` canônico sem `body.action`/`body.type` não assinados, `parsePositiveInt` em `orderId` (`GET /api/customer/orders`) e guardas `MP_ORDER_ID_PATTERN`/`MP_SANDBOX_ORDER_IN_PRODUCTION` (`lib/payment/mercadopago.js:553,723,869`).
- **Origem ou causa identificada:** mesma omissão de `ADR-0064` no commit `d53101e8` somada à redação cumulativa sem compactar referências redundantes.
- **Consequências atuais ou potenciais:** perda de referência de erro/idempotência em checkout e webhook, além de aproximação rápida ao teto de `46.080` B.
- **Melhoria recomendada:** incorporar os `4` contratos de `ADR-0064` em `§3.5` (L131–134) com compactação cirúrgica de trechos redundantes/listas longas de ADRs já indexados em `docs/adr/`, mantendo o arquivo `≤ 42.500` B formatados e `≤ 850` chars/linha.
- **Arquivo ou procedimento envolvido:** [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) (`§3.5`, L124–135).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** protege contratos críticos de pagamento/webhook/anti-replay e evita bloqueio próximo do teto de `46.080` B.

### OP-38
- **Identificação única:** `OP-38`
- **Categoria:** Confiabilidade e segurança
- **Descrição do problema ou oportunidade:** o MCP remoto OAuth `mercadopago-mcp-server` (`14` ferramentas, incluindo `get_credentials` e `6` ferramentas de mutação externa) opera no Antigravity sem regras explícitas em `AGENTS.md` §6.
- **Evidências encontradas:** configuração global adicionada em `20/12` (`~/.gemini/config/mcp_config.json`, sem registro no repo); schemas MCP confirmam `get_credentials` e mutações (`create_application`, `save_webhook`, `create_test_user`, `add_money_test_user`, `simulate_test_order_status`, `form_homologation`); ausência total de menção em `AGENTS.md` §6 e ausência do servidor no OpenCode.
- **Origem ou causa identificada:** integração instalada no host fora de revisão conjunta com `AGENTS.md`.
- **Consequências atuais ou potenciais:** risco severo de exposição acidental de credenciais (`get_credentials`) ou alteração não autorizada da conta Mercado Pago (`save_webhook`, `create_application`, etc.).
- **Melhoria recomendada:** adicionar cláusula concisa inline em `AGENTS.md` §6 (mantendo `≤ 105` linhas próprias): ferramentas de leitura só com autorização na sessão; **`get_credentials` estritamente vedada**; `6` ferramentas de mutação exigem aprovação explícita prévia do dono; registrar que o servidor está disponível apenas no Antigravity (não no `oh-my-opencode-slim`).
- **Arquivo ou procedimento envolvido:** [`AGENTS.md`](../AGENTS.md) (`§6`).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** envolve acesso potencial a credenciais e mutação em serviço externo de pagamentos — alinhamento direto com a política de segurança de `AGENTS.md` §6.

### OP-39
- **Identificação única:** `OP-39`
- **Categoria:** Correções e validações
- **Descrição do problema ou oportunidade:** as regras de processo aprovadas em `ADR-0064` (`AC-MP-28`) e o `13º` gate de diretório (`lib/maintenance/` + `instrumentation.js` em `jest.config.js`) ainda não constam em `AGENTS.md` §7.1 e §7.9.
- **Evidências encontradas:** `MP-DIAG-21`/`22`/`26` revelaram bugs reais por `errors.length >= 4` em `check-mp-production-readiness.test.js`, strings vazias `""` não testadas (`Number("") === 0`) e varredura incompleta de consumidores irmãos pós-`ADR-0062`; `jest.config.js` já cobra `13` diretórios (com `lib/maintenance/`).
- **Origem ou causa identificada:** fechamento do Ciclo 4 sem propagar as lições normativas para `AGENTS.md`.
- **Consequências atuais ou potenciais:** risco de regressão silenciosa em futuras validações de MP/checkout/schedulers e divergência documental em `§7.1`/`§7.9`.
- **Melhoria recomendada:** atualizar inline `AGENTS.md` §7.9 (estendendo a varredura horizontal para `lib/maintenance/`, `lib/payment/`, `scripts/maintenance/check-mp-production-readiness.js` e ambos `ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md`; exigindo asserts nominais por check — nunca `errors.length >= N` — e testes com valores literais `""` do `.env.example`) e citar `lib/maintenance/`/`instrumentation.js` em `§7.1` (`0` linhas novas líquidas).
- **Arquivo ou procedimento envolvido:** [`AGENTS.md`](../AGENTS.md) (`§7.1` e `§7.9`).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** previne regressões reais já ocorridas na janela, embora os testes atuais já estejam verdes.

### OP-40
- **Identificação única:** `OP-40`
- **Categoria:** Eficiência e organização
- **Descrição do problema ou oportunidade:** `52,4%` dos commits da janela (`11/21`) foram micro-commits de docs/logs/tracking (`1c34ac5d` reintroduziu commit pós-CI só para Run IDs em `CHANGELOG.md`; `7` commits acompanharam passo a passo issues upstream do `ai-memory`), além da transferência de trabalho grande não commitado entre OpenCode e Antigravity em `20/12`.
- **Evidências encontradas:** `git log` da janela (`1c34ac5d`, `39ae7f32`/`9043a2e0`, `b2c5c60b`, `7bae139a`..`1509b1cc`) acionando `33` runs completos de CI; `d53101e8` acumulou `3` ADRs / `58` arquivos em um único commit.
- **Origem ou causa identificada:** `AGENTS.md` §7.6 proíbe micro-commit só para Run ID, mas não orienta explicitamente agrupar acompanhamento upstream em notas do `ai-memory` nem proíbe empilhar novo ADR sobre árvore suja de outro agente sem fechar commit/arquiteturas.
- **Consequências atuais ou potenciais:** desperdício de tempo/fila de CI e aumento do risco de omissões documentais como `OC-42`.
- **Melhoria recomendada:** reforçar inline `AGENTS.md` §7.6 (reafirmando zero commit exclusivo pós-CI para Run IDs; tracking intermediário de issues upstream fica em notas do `ai-memory`, entrando em docs/ADRs do repo só em marcos — merge, release ou criação/aposentadoria de contorno) e §0.3.5 (não empilhar novo ADR sobre árvore suja de outro agente sem fechar sync dos docs afetados).
- **Arquivo ou procedimento envolvido:** [`AGENTS.md`](../AGENTS.md) (`§7.6` e `§0.3.5`).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** melhora higiene do histórico Git, eficiência de CI e reduz risco direto de repetir `OC-42`.

### OP-41
- **Identificação única:** `OP-41`
- **Categoria:** Prevenção de erros
- **Descrição do problema ou oportunidade:** após sanear warnings `duplicate` no `ai-memory`, rodar `memory_lint` em modo `dry_run` não atualiza `_lint/report.md`, mantendo avisos antigos visíveis no `SessionStart`.
- **Evidências encontradas:** `_lint/report.md` congelado em `21/12 19:09:18Z` (`3.7.6`) ainda exibindo `2` warnings antigos (`duplicate`) apesar da limpeza já executada em `30507e65` (`dry_run` reportou `0` `duplicate`).
- **Origem ou causa identificada:** ausência de instrução operacional sobre a diferença entre `dry_run` e refresh real de `_lint/report.md`.
- **Consequências atuais ou potenciais:** falsos positivos recorrentes na abertura de sessões, induzindo investigações repetidas e desnecessárias.
- **Melhoria recomendada:** incluir frase compacta inline em `AGENTS.md` §3 indicando que, após limpar warnings do `ai-memory`, deve-se rodar `memory_lint` sem `dry_run` para atualizar `_lint/report.md` (e monitorar folga de bytes nos `ARQUITETURA_*.md` antes de inserir parágrafos longos).
- **Arquivo ou procedimento envolvido:** [`AGENTS.md`](../AGENTS.md) (`§3`).
- **Prioridade sugerida:** **Baixa**
- **Justificativa da prioridade:** impacto exclusivamente de clareza operacional e higiene de memória, sem risco imediato a código ou segurança.

---

## 17. Quantidade de Ocorrências e Oportunidades por Categoria

| Categoria | Qtd. Ocorrências | IDs de Ocorrências | Qtd. Oportunidades | IDs e Prioridade |
|---|---|---|---|---|
| 1. Instruções e orientações | 1 | `OC-43` | 0 | *(endereçada em `OP-39`, cat. 5)* |
| 2. Rotinas e processos | 0 | — | 0 | — |
| 3. Identificação e investigação | 0 | — | 0 | — |
| 4. Prevenção de erros | 1 | `OC-46` | 1 | `OP-41` (Baixa) |
| 5. Correções e validações | 1 | `OC-48` | 1 | `OP-39` (Média) |
| 6. Integração entre agentes | 0 | *(fator em `OC-42`, `OC-44`)* | 0 | — |
| 7. Documentação | 2 | `OC-42`, `OC-47` | 2 | `OP-36` (Alta), `OP-37` (Alta) |
| 8. Eficiência e organização | 1 | `OC-45` | 1 | `OP-40` (Média) |
| 9. Confiabilidade e segurança | 1 | `OC-44` | 1 | `OP-38` (Alta) |
| 10. Outras oportunidades (ambiente/externas) | 2 | `OC-49`, `OC-50` | 0 | *(acompanhadas em §24)* |
| **Total** | **9** | **`OC-42` a `OC-50`** | **6** | **`OP-36` a `OP-41`** |

- **Distribuição das `9` ocorrências por origem:** `5` novas internas (`OC-42`, `OC-43`, `OC-44`, `OC-47`, `OC-48`), `2` recorrências/evoluídas (`OC-45`, `OC-46`), `2` ambientais/externas (`OC-49`, `OC-50`).
- **Distribuição das `6` oportunidades por prioridade:**
  - **Crítica:** `0`
  - **Alta:** `3` (`OP-36`, `OP-37`, `OP-38`)
  - **Média:** `2` (`OP-39`, `OP-40`)
  - **Baixa:** `1` (`OP-41`)

---

## 18. Conclusão Geral
1. **Como está funcionando o fluxo:** em maturidade operacional muito alta — `61/61` runs de CI verdes (`100%`), `2.660/2.660` testes (`98,34%` cobertura), `120` testes DB reais, `0` ruído de console, `9/9` subagentes OpenCode sem desvios e entregas robustas em ambos os agentes (`ADR-0063`–`0066` e `aa5fa96c`).
2. **O que deve ser preservado:** todo o núcleo de `OP-30`–`OP-35`, a divisão de trabalho de `5` papéis do OpenCode, `PR-05`, as proteções `§8`/`§9`, os gates mecânicos do CI/higiene/canário e o formato oficial de ADRs.
3. **Principais dificuldades da janela:** descompasso documental Público ↔ Privado no mega-commit `d53101e8` (`OC-42`), ausência de governança para o novo MCP `mercadopago-mcp-server` (`OC-44`), não propagação de `AC-MP-28` (`OC-43`), pressão de tamanho/linha nos docs de arquitetura (`OC-47`) e retorno de micro-commits pós-CI/tracking upstream (`OC-45`).
4. **Ocorrências mais relevantes:** `OC-44` (segurança/credenciais MCP externo), `OC-42` (sincronização `ADR-0064`/`0066`) e `OC-47` (`21` chars de folga em L140 do Privado e `+2.926` B no Público).
5. **Problemas recorrentes:** micro-commits pós-CI (`OC-45`), resíduos do `ai-memory` (`OC-46`: auto-handoffs e `_lint/report.md` dry-run) e limitações offline/Docker do sandbox (`OC-49`).
6. **O que poderia ter sido evitado:** `OC-42` e `OC-43` (se o OpenCode tivesse fechado commit/arquiteturas antes de passar a árvore e se `AC-MP-28` tivesse subido para `AGENTS.md`), `OC-44` (política MCP criada junto com a conexão) e `OC-45` (`1c34ac5d` vetado pela regra já existente em `§7.6`).
7. **Instruções a aprimorar:** `§3`, `§0.3.5`, `§6`, `§7.1`, `§7.6` e `§7.9` de `AGENTS.md`, `§4.8` de `ARQUITETURA_SITE_PRIVADO.md` e `§3.5` de `ARQUITETURA_SITE_PUBLICO.md`.
8. **Distribuição de responsabilidades:** bem definida entre OpenCode e Antigravity; o único ponto novo é documentar a assimetria de MCP (`mercadopago-mcp-server` só no Antigravity; `frontend-checklist` remoto só no OpenCode).
9. **Duplicações ou má organização:** não há duplicação estrutural grave; há necessidade de compactação leve em `ARQUITETURA_SITE_PUBLICO.md` §3.5 para recuperar margem de bytes.
10. **Melhorias mais importantes:** `OP-38` (governança MCP MP), `OP-36` (sincronização + fatiamento L140 do Privado) e `OP-37` (sincronização `ADR-0064` + folga no Público).
11. **Alterações realmente necessárias:** apenas as `6` propostas cirúrgicas (`OP-36`–`OP-41`). `OC-49` e `OC-50` não justificam alteração nos 3 docs de referência.
12. **Melhor caminho sem regressão:** **não reestruturar** nenhum arquivo; aplicar ajustes inline/localizados em lote ordenado, mantendo `AGENTS.md ≤ 105` linhas próprias e ambos `ARQUITETURA_*.md ≤ 46.080` B e `≤ 850` chars/linha.

---

## 19. Plano de Ação por Arquivo

### 19.1 Objetivo das Melhorias (§8.1)
Fechar a defasagem documental criada por `d53101e8` (`OC-42`, `OC-43`), estabelecer governança explícita de segurança para `mercadopago-mcp-server` (`OC-44`), recuperar margem de linha/bytes nos documentos de arquitetura (`OC-47`) e reduzir micro-commits evitáveis e warnings fantasmas do `ai-memory` (`OC-45`, `OC-46`).

### 19.2 Escopo Exato — Incluído × Intacto (§8.2)
- **No escopo (para implementação futura após aprovação):** somente os trechos delimitados de `AGENTS.md` (`§0.3.5`, `§3`, `§6`, `§7.1`, `§7.6`, `§7.9`), `docs/ARQUITETURA_SITE_PRIVADO.md` (`§4.8`, L140–150 + data `Última atualização`) e `docs/ARQUITETURA_SITE_PUBLICO.md` (`§3.5`, L124–135 + data `Última atualização`).
- **Fora do escopo (permanecem intactos):** código-fonte, testes, workflows GitHub Actions, scripts, `.opencode/`, `opencode.jsonc`, `CLAUDE.md`, `design-system/`, `docs/AGENTS_OPERACAO.md`, `docs/adr/`, `CHANGELOG.md`, blocos gerenciados de `AGENTS.md` e seções de proteção `§8` (Público) e `§9` (Privado).

### 19.3 Arquivos Envolvidos e Justificativa (§8.3)

| Arquivo | Propostas | Por que alterar (na etapa futura) | Preservar intacto |
|---|---|---|---|
| [`AGENTS.md`](../AGENTS.md) | `OP-38`, `OP-39`, `OP-40`, `OP-41` | Cobrir governança do `mercadopago-mcp-server` (`§6`), propagar `AC-MP-28` + `lib/maintenance/` (`§7.1`/`§7.9`), reforçar `§7.6`/`§0.3.5` e nota `memory_lint` (`§3`). | `3` blocos gerenciados, `§0.1`–`§0.2`, `§1`, `§2`, `§4`, `§5`, `OP-30`–`OP-35`, teto `≤ 105` linhas próprias. |
| [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) | `OP-36` | Incorporar `6` contratos de `ADR-0064`/`0066` em `§4.8` e fatiar L140 (`829/850` chars). | `§1`–`§4.7`, `§5`–`§9`, data atualizada só no ato da edição. |
| [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) | `OP-37` | Incorporar `4` contratos de `ADR-0064` em `§3.5` e compactar redundâncias para recuperar folga `< 42.500` B. | `§1`–`§3.4`, `§4`–`§8` (incluindo `B5` já presente na L159), data atualizada só no ato da edição. |

*Todos os demais arquivos do repositório não possuem proposta de alteração e deverão permanecer rigorosamente inalterados.*

### 19.4 Diagnóstico Separado por Arquivo (§8.4)
- **`AGENTS.md`:** íntegro e estável (`102/105` linhas próprias), porém com `4` lacunas pontuais de governança (`OC-43`, `OC-44`, `OC-45`, `OC-46`).
- **`docs/ARQUITETURA_SITE_PRIVADO.md`:** íntegro nas proteções `§9`, mas `§4.8` ficou para trás após `d53101e8` e L140 está a `21` chars do limite automático (`OC-42`, `OC-47`).
- **`docs/ARQUITETURA_SITE_PUBLICO.md`:** atualizado para `ADR-0063`/`0065`/`0066` e `B5`, mas `§3.5` omitiu `ADR-0064` e cresceu `+2.926` B em 7 dias (`OC-42`, `OC-47`).

### 19.5 Alterações Propostas Detalhadas (§8.5)

1. **`OP-38` — `AGENTS.md`, `§6` (L89–90, inline ou `+1` linha → máx `103/105`):**
   - *Como está:* L89 trata genericamente de `websearch`, `webfetch` e MCPs remotos.
   - *Problema:* nenhuma proteção específica para o `mercadopago-mcp-server` (OAuth, credenciais e mutações externas no Antigravity).
   - *O que melhorar:* acrescentar regra concisa proibindo estritamente `get_credentials`, exigindo autorização explícita prévia do dono para as `6` ferramentas de mutação (`create_application`, `save_webhook`, `create_test_user`, `add_money_test_user`, `simulate_test_order_status`, `form_homologation`), restringindo leituras à autorização na sessão e registrando que o servidor está configurado só no Antigravity (não no `oh-my-opencode-slim`).
   - *Comportamento esperado:* nenhum agente expõe credenciais ou altera conta MP sem consentimento explícito.
2. **`OP-39` — `AGENTS.md`, `§7.1` (L94) e `§7.9` (L102, inline, `0` linhas novas):**
   - *Como está:* `§7.1` cita `13` módulos mas não menciona `lib/maintenance/`/`instrumentation.js`; `§7.9` cobre só as `6` rotas irmãs e `PUT` parcial.
   - *Problema:* lições `AC-MP-28` do `ADR-0064` não estão normatizadas em todo turno.
   - *O que melhorar:* em `§7.1` citar brevemente `lib/maintenance/`/`instrumentation.js` junto aos gates de diretório; em `§7.9` estender a varredura horizontal a `lib/maintenance/`, `lib/payment/`, `scripts/maintenance/check-mp-production-readiness.js` e ambos `ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md`, exigindo asserções nominais por check (nunca `errors.length >= N`) e testes de strings vazias `""` literais do `.env.example`.
   - *Comportamento esperado:* futuras mudanças em pagamento/scheduler passam pela varredura completa e por asserts específicos.
3. **`OP-40` — `AGENTS.md`, `§0.3.5` (L37) e `§7.6` (L99, inline, `0` linhas novas):**
   - *Como está:* `§7.6` já cita snapshot sem novo commit para Run IDs, mas foi contornado em `1c34ac5d`; não orienta sobre tracking passo a passo de issues upstream nem sobre árvore suja entre agentes.
   - *Problema:* `11/21` (`52,4%`) micro-commits e empilhamento `d53101e8`.
   - *O que melhorar:* explicitar em `§7.6` que acompanhamento intermediário de issues upstream fica em notas do `ai-memory` (atualizando ADRs/docs do repo apenas em marcos: merge, release ou criação/aposentadoria de contorno) e reafirmar proibição de commit exclusivo pós-CI para Run IDs; em `§0.3.5`, orientar fechar commit e sincronia documental antes de empilhar novo ADR sobre trabalho de outro agente.
   - *Comportamento esperado:* menos runs de CI redundantes e zero mega-commits com docs assimétricos.
4. **`OP-41` — `AGENTS.md`, `§3` (L68, inline, `0` linhas novas):**
   - *Como está:* L68 trata de sessões `ended: false` e auto-handoffs obsoletos, sem mencionar `memory_lint` `dry_run`.
   - *Problema:* `_lint/report.md` congelado exibe warnings antigos após limpeza (`OC-46`).
   - *O que melhorar:* anexar uma frase curta ao fim da L68 instruindo rodar `memory_lint` sem `dry_run` após sanear warnings `duplicate` (e conferir folga `≤ 46.080` B em `ARQUITETURA_*.md` antes de expandir parágrafos).
   - *Comportamento esperado:* `_lint/report.md` reflete o estado real após cada saneamento.
5. **`OP-36` — `docs/ARQUITETURA_SITE_PRIVADO.md`, `§4.8` (L140–150 + L5 `Última atualização`):**
   - *Como está:* L140 acumula `829/850` chars; `§4.8` omite os contratos `ADR-0064` e o rótulo uniforme `boleto` (`ADR-0066`).
   - *Problema:* descompasso código × doc e risco iminente de estourar `850` chars/linha.
   - *O que melhorar:* quebrar L140 em `2`–`3` itens concisos (`< 750` chars cada) e incorporar: (a) proteção imutável de `admin_cancelled_without_api_refund`/`late_approval_ignored`; (b) advisory lock compartilhado `724001336` retornando `lock_not_acquired` quando concorrente; (c) invalidação de `products:*` + auditoria com os `5` contadores em `reconciledTerminalCount > 0`; (d) toast detalhado em `AdminSales.js`; (e) `PUT /api/admin/internal-products` rejeitando `stock: ''`/`shipping_cost: ''` com `400`; (f) rótulo uniforme `payment_method = 'boleto'` no modal/CSV.
   - *Comportamento esperado:* `§4.8` 100% fiel ao código atual, `< 43.000` B formatados e todas as linhas `≤ 850` chars (meta `< 780`).
6. **`OP-37` — `docs/ARQUITETURA_SITE_PUBLICO.md`, `§3.5` (L124–135 + L5 `Última atualização`):**
   - *Como está:* `§3.5` documenta `ADR-0065`/`0066`, mas omite `ADR-0064` e elevou o arquivo a `41.607/46.080` B formatados.
   - *Problema:* falta de contratos de checkout/webhook/customer e crescimento rápido de bytes.
   - *O que melhorar:* compactar listas extensas de ADRs históricos já indexados em `docs/adr/` e frases redundantes de `§3.5` e inserir os `4` contratos de `ADR-0064`: (a) `POST /api/checkout` `409 CHECKOUT_IN_PROGRESS` (`Retry-After: 2`, sem cache) e `503 CHECKOUT_PERSISTENCE_ERROR` sem rollback destrutivo; (b) `eventId` canônico no webhook sem `body.action`/`body.type` não assinados; (c) `parsePositiveInt` em `orderId` (`GET /api/customer/orders`); (d) guardas `MP_ORDER_ID_PATTERN` e `MP_SANDBOX_ORDER_IN_PRODUCTION`.
   - *Comportamento esperado:* `§3.5` completo e alinhado a `§4.8`, `≤ 42.500` B formatados e `≤ 850` chars/linha.

### 19.6 Itens que NÃO Devem ser Modificados (§8.10)
- `AGENTS.md`: os `3` blocos gerenciados (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`), `§0.1`–`§0.2`, `§1`, `§2`, `§4`, `§5` e regras já validadas de `OP-30`–`OP-35`.
- `docs/ARQUITETURA_SITE_PUBLICO.md`: `§8` (regras de proteção), ordem das abas, `"Dicas do Dia"`, `"Em Desenvolvimento"`, separação Modalidade A × B e trecho `B5` (L159).
- `docs/ARQUITETURA_SITE_PRIVADO.md`: `§9` (regras de proteção), navegação lateral recolhível, RBAC/fail-closed, proteção do `admin`, separação Gestão de Produtos × Gestão de Vendas.
- Demais arquivos do projeto: código-fonte, testes, workflows, scripts, `.opencode/`, `opencode.jsonc`, `CLAUDE.md`, `design-system/`.

---

## 20. Dependências, Impactos e Riscos (§8.6 e §8.7)
- **Dependências:** `OP-38`–`OP-41` editam `AGENTS.md` e devem ser aplicadas em lote único para controlar o orçamento de `105` linhas próprias; `OP-36` e `OP-37` são tecnicamente independentes entre si, mas devem ser revisadas juntas para assegurar simetria `§3.5` ↔ `§4.8`.
- **Impactos avaliados:**
  - *OpenCode:* ganha regras claras em `§7.1`/`§7.6`/`§7.9`/`§0.3.5` e fica ciente de que `mercadopago-mcp-server` não está disponível no slim.
  - *Antigravity:* passa a ter trava explícita em `§6` sobre `mercadopago-mcp-server`, regra `memory_lint` não-dry-run e referência completa de `§4.8`/`§3.5`.
  - *Interpretação das instruções:* elimina ambiguidades sobre tracking upstream, asserts nominais e concorrência de pedidos.
  - *Execução das rotinas e acionamento documental:* reduz o risco de mega-commit assimétrico sem aumentar o volume de leitura obrigatória.
  - *Manutenção futura:* fatiamento da L140 e compactação de `§3.5` restauram folga confortável sob `agent-docs-contract.test.js`.
  - *Investigação/implementação/validação:* torna obrigatória a conferência em `lib/maintenance/`/`lib/payment/`/`check-mp-production-readiness.js` e ambos os documentos de arquitetura.
- **Riscos e cuidados:** (1) ultrapassar `105` linhas próprias em `AGENTS.md`; (2) ultrapassar `850` chars/linha ou `46.080` B formatados nos `ARQUITETURA_*.md`; (3) alterar acidentalmente um bloco gerenciado; (4) introduzir pin de versão `ai-memory` proibido por `agent-docs-contract.test.js`; (5) duplicar no Privado detalhes exclusivos do checkout Público (ou vice-versa).

---

## 21. Sequência Recomendada de Implementação (§8.8)
1. **Etapa 1 — `AGENTS.md` (`OP-38` + `OP-39` + `OP-40` + `OP-41`):** aplicar em lote único inline (`102–103/105` linhas próprias), cobrindo primeiro a trava de segurança MCP (`OP-38`).
2. **Etapa 2 — `docs/ARQUITETURA_SITE_PRIVADO.md` (`OP-36`):** fatiar L140 antes de adicionar os `6` contratos de `ADR-0064`/`0066` e atualizar `Última atualização`.
3. **Etapa 3 — `docs/ARQUITETURA_SITE_PUBLICO.md` (`OP-37`):** compactar redundâncias em `§3.5`, incluir os `4` contratos de `ADR-0064` e atualizar `Última atualização`.
4. **Etapa 4 — Validação integral:** executar os critérios de `§22` (e, separadamente se autorizado, a higiene operacional do `ai-memory` listada em `§24 #2`).

---

## 22. Critérios de Validação (§8.9)
Após a futura implementação autorizada, aprovar somente quando **todos** os itens abaixo estiverem verdes:
1. `npx jest tests/unit/tests-hygiene/agent-docs-contract.test.js` → `5/5` aprovados.
2. Medição direta: `AGENTS.md` com `≤ 105` linhas próprias (`3` blocos gerenciados idênticos byte a byte ao `HEAD`); `ARQUITETURA_SITE_PRIVADO.md` `< 43.000` B formatados e `maxLine ≤ 850` (meta `< 780`); `ARQUITETURA_SITE_PUBLICO.md` `≤ 42.500` B formatados e `maxLine ≤ 850`.
3. `npm run lint`, `npm run lint:chars` e `git diff --check` → exit `0`.
4. `0` links relativos quebrados nos `3` documentos alterados.
5. Conferência cruzada: `§3.5` (Público) ↔ `§4.8` (Privado) cobrem `ADR-0064`/`0065`/`0066` sem contradições nem duplicação indevida.
6. Verificação de preservação: `§8` (Público), `§9` (Privado), `OP-30`–`OP-35` e nenhum arquivo fora dos `3` docs modificado.
7. Clareza operacional: `OP-38` explicita claramente vedação a `get_credentials`, aprovação prévia para mutações e assimetria Antigravity × OpenCode.

---

## 23. Revisão Final do Plano de Ação (§9)

| Verificação Obrigatória (§9) | Status | Conferência Aplicada |
|---|---|---|
| Todas as ocorrências relevantes dos últimos 7 dias consideradas? | OK | `21` commits, `22` sessões `ai-memory`, `61/61` runs CI e `4` ADRs cobertos (`OC-42`–`OC-50`). |
| Informações corretamente ligadas às evidências disponíveis? | OK | Símbolos/linhas conferidos diretamente em `lib/domain/orders.js`, `lib/maintenance/expire-orders.js`, `pages/api/checkout.js`, `pages/api/admin/orders.js`, `lib/payment/mercadopago.js`, `git show` e snapshot CI. |
| Três arquivos principais analisados integralmente? | OK | Lidos por completo e medidos em bytes, linhas próprias e comprimento máximo de linha. |
| Relações entre as documentações consideradas? | OK | `§10` mapeou simetria funcionada (`ADR-0063`, `aa5fa96c`) × quebrada (`d53101e8`). |
| Responsabilidades de OpenCode e Antigravity corretas? | OK | `§6`, `§11` e `§12` diferenciam os `5` papéis slim, o fluxo Plan/Execute e a assimetria MCP. |
| Problemas ou oportunidades omitidos? | OK | Checagem confirmou `OC-42`–`OC-50` sem lacunas; `OC-49`/`OC-50` corretamente mantidos fora dos `3` docs (`§24`). |
| Alguma proposta repete instrução já existente? | OK | **Ajuste aplicado:** confirmado que `B5` já consta em `ARQUITETURA_SITE_PUBLICO.md` L159 (`aa5fa96c`) — não foi proposto novamente; `OP-40` referencia explicitamente a regra existente em `§7.6` em vez de duplicá-la. |
| Alguma recomendação conflita com regras atuais? | OK | Todas respeitam `§8`, `§9`, blocos gerenciados e ausência de pin de versão `ai-memory`. |
| Há melhorias desnecessárias ou sem justificativa? | OK | Todas as `6` propostas têm evidência concreta; não há reestruturação gratuita. |
| Riscos identificados? | OK | Orçamento `102/105` linhas, `829/850` chars na L140, crescimento `+2.926` B no Público e blocos gerenciados (`§20`). |
| Sequência de implementação adequada? | OK | Segurança crítica primeiro (`AGENTS.md`), fatiamento antes de adição no Privado, compactação junto com adição no Público, validação ao final (`§21`). |
| Critérios de validação objetivos e suficientes? | OK | `7` critérios mensuráveis com comandos/limites exatos (`§22`). |
| Plano detalhado o suficiente para execução futura? | OK | Especifica linhas, estado atual, problema, mudança exata e comportamento esperado para `OP-36`–`OP-41`. |

---

## 24. Pendências que Dependem de Análise ou Autorização Futura
1. **Implementação de `OP-36` a `OP-41` — RESOLVIDO em `22/12/2026`:** aplicado integralmente em `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, blindado em `tests/unit/tests-hygiene/agent-docs-contract.test.js`, `jest-config.test.js` e `check-mp-production-readiness.test.js`, e reconciliado em `docs/PROJECT_raiz.md` e `docs/PROJECT_tests.md` (detalhes em `§25`, incluindo o confronto dedicado `§25.7`).
2. **Higiene operacional no `ai-memory` (fora dos `3` docs, `OC-46`) — RESOLVIDO em `22/12/2026`:** `memory_handoff_list` confirmou `handoffs: []` (os `2` auto-handoffs já não estavam abertos) e `memory_lint` (`dry_run: false, no_llm: true`) atualizou `_lint/report.md` para `2026-12-22T14:10:22Z` (`process:ai-memory/3.7.8`) com **`0` warnings** (`57` achados `info`).
3. **Bloqueio externo Mercado Pago (`OC-50` / `ADR-0066`) — Parcialmente resolvido em `27/12/2026` (revalidação e homologação Sandbox via `mercadopago-mcp-server`, ver [`melhoria_mercadopago.md`](melhoria_mercadopago.md) §7.13 e §7.14):** app OAuth `4930770900643773` **confirmado como `Checkout API (integrated API: orders)`** (`Homologated: yes`), e `quality_evaluation` nos Pedidos **#47 (`82/100`)**, **#48 (`88/100`)** e **#49 (`ORDTST01MAWSZKCRSN8XAW90TBWCTJN3`, `95/100`, `homologationApprove: true`)** aprovou todos os `12/12` obrigatórios (`73/73` pts, incluindo `id 107` `statement_descriptor`, `id 998` Notificações via túnel HTTPS e `id 82` `SDK do frontend` sob HTTPS). Permanecem abertos apenas a bateria Sandbox complementar pós-`1f30460f` (PIX, boleto, débito/pré-pago, `shipping_cost > 0` e `picture_url` HTTPS) e a ativação produtiva HTTPS (`live_mode: true`) com webhook definitivo e `mp:preflight --strict`.
4. **Acompanhamentos externos/produto herdados (sem regressão na semana):** `models:check` periódico no host OpenCode (`OC-38`) (última conferência viva: `23/12/2026`, `11` ids, `6` agentes + reserva `ok`, `--standalone` e `--service` exit `0`, saída de `tidepool-alpha-free` e reserva `mimo` presente — ver `§25.6`), k6 sob política `ADR-0061` + resumo de `Audit Dependencies`, Design Ciclo 4 (hexes CSS-in-JS residuais), Google Cloud Console/smoke prod `H4`, futura senha `H6`, app OAuth `ML_ACCESS_TOKEN` (`6h`), definição de `"Em Desenvolvimento"`, `axe-core`/`cypress-axe` e execução de [`DEPLOY_proxy_e_IP.md`](DEPLOY_proxy_e_IP.md) `§8` itens `5`–`12` quando houver ambiente remoto.

---

## 25. Registro da Implementação, Confronto com Código/Testes e Avaliação Final — Ciclo 7 (22/12/2026)

Após a auditoria e revisão do Plano de Ação do Ciclo 7 (`§1`–`§24`), todas as **`9` ocorrências (`OC-42` a `OC-50`)** e **`6` oportunidades (`OP-36` a `OP-41`)**, além de `§24 #2`, foram confrontadas diretamente com o código-fonte, suítes de testes, configuração do OpenCode e estado ao vivo do `ai-memory`, resultando em plano revisado, implementação, blindagem automatizada e validação integral em `22/12/2026`.

### 25.1 Resumo do Tratamento das `9` Ocorrências (`OC-42` a `OC-50`)

| Ocorrência | Tipo | Situação no diagnóstico (§13) | Ação executada neste fechamento (`22/12/2026`) | Status final em `22/12` |
|---|---|---|---|---|
| **OC-42** (`d53101e8` deixou `ADR-0064` fora das duas arquiteturas e `ADR-0066` fora do Privado) | Nova interna | Descompasso documental em `§4.8` e `§3.5` | Confrontados e sincronizados todos os `6` contratos em [ARQUITETURA_SITE_PRIVADO.md](ARQUITETURA_SITE_PRIVADO.md) `§4.8` e os `4` contratos em [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) `§3.5`, travados por novo teste em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) | **Resolvida e travada em contrato** |
| **OC-43** (`AC-MP-28` + `lib/maintenance/`/`instrumentation.js` ausentes de `AGENTS.md`) | Nova interna | Regras restritas a `ADR-0064`/`melhoria_mercadopago.md` | Propagado para [AGENTS.md](../AGENTS.md) `§7.1` (`13` gates por diretório com `lib/maintenance/` + `instrumentation.js`) e `§7.9` (varredura horizontal estendida, asserts nominais sem `errors.length >= N` e `""` literais do `.env.example`); corrigida também defasagem `12 → 13` em [PROJECT_tests.md](PROJECT_tests.md) `§5.16` | **Resolvida integralmente** |
| **OC-44** (`mercadopago-mcp-server` sem governança em `AGENTS.md` §6) | Nova interna | MCP OAuth no Antigravity ausente do OpenCode | Adicionada regra condicional em [AGENTS.md](../AGENTS.md) `§6` (leitura com autorização na sessão, `get_credentials` estritamente vedada, `6` mutações externas mediante aprovação explícita prévia do dono e registro da assimetria Antigravity × `oh-my-opencode-slim`) | **Resolvida na norma** |
| **OC-45** (`11/21` micro-commits pós-CI / tracking upstream + árvore suja entre agentes) | Recorrência / evoluída | Erosão de `§7.6` e empilhamento `d53101e8` | Reforçados [AGENTS.md](../AGENTS.md) `§0.3.5` (não empilhar novo ADR sobre árvore suja de outro agente sem fechar commit e sync documental) e `§7.6` (zero commit pós-CI para Run IDs; tracking intermediário de issues upstream fica no `ai-memory` entrando no repo só em marcos) | **Resolvida na norma** |
| **OC-46** (`ai-memory`: auto-handoffs + `_lint/report.md` congelado com `2` warnings antigos) | Recorrência evoluída (`OC-39`) | Hooks `SessionEnd` ausentes e `dry_run` anterior | Confirmado `memory_handoff_list` já vazio (`handoffs: []`); executado `memory_lint` (`dry_run: false, no_llm: true`) atualizando `_lint/report.md` para `2026-12-22T14:10:22Z` (`0` warnings / `57` achados `info`); registrada regra em [AGENTS.md](../AGENTS.md) `§3` | **Resolvida no índice e normatizada** |
| **OC-47** (Privado L140 `829/850` chars; Público `+2.926` B em 7d; `AGENTS.md` `102/105`) | Nova interna | Risco iminente de quebra em `agent-docs-contract.test.js` | Fatiada L140 do Privado (`maxLen: 829 → 750` chars, `41.962/46.080` B formatados), compactada redundância de links em `§3.5` do Público (`41.768/46.080` B, `maxLen: 797`), mantido `AGENTS.md` em `103/105` linhas próprias e adicionada orientação prévia em `AGENTS.md` `§0.2.5` | **Resolvida e margem recuperada** |
| **OC-48** (Bugs `eaef63c2`, `ADR-0064`–`0066` e `B1`–`B7` em `aa5fa96c`) | Nova interna | Já corrigida e validada no código antes da auditoria | Mantida integridade de `B5` (L159 do Público) e reforçada prevenção normativa contra omissões de config/irmãos em [AGENTS.md](../AGENTS.md) `§7.9` | **Fechada no código e prevenida** |
| **OC-49** (Cache `actionlint` offline + Docker parado no sandbox) | Recorrência ambiental | Cache `actionlint 1.7.12` restaurado; Docker parado | Confirmado `npm run lint:workflows` verde ao vivo (`actionlint 1.7.12`); Docker segue indisponível no sandbox (sem alteração de SQL/migration/UI nesta entrega; suítes DB/E2E validadas no CI até `aa5fa96c`) | **Mitigada / limitação ambiental mantida** |
| **OC-50** (App OAuth `4930770900643773` `Checkout Pro`, webhook ausente, `high_risk` Sandbox) | Nova externa | Bloqueio externo no Painel MP (`NÃO DETERMINADO`) | Preservado em `§24 #3` para ação externa do dono no Painel Developer do Mercado Pago e homologação pós-reclassificação | **Pendente externa (fora do repo)** |

### 25.2 Execução do Plano de Ação (`OP-36` a `OP-41` + `§24 #2` + Blindagem)

| Item | Prioridade | Escopo executado | Resultado |
|---|---|---|---|
| **OP-36** | Alta | Fatiamento de `§4.8` L140 e inclusão dos `6` contratos de `ADR-0064`/`0066` em [ARQUITETURA_SITE_PRIVADO.md](ARQUITETURA_SITE_PRIVADO.md) (`maxLen: 750`, `41.962` B formatados) | **Executada e validada** |
| **OP-37** | Alta | Compactação de links/redundâncias em `§3.5` e inclusão dos `4` contratos de `ADR-0064` em [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) (`41.768` B formatados, `maxLen: 797`) | **Executada e validada** |
| **OP-38** | Alta | Inclusão da governança do MCP `mercadopago-mcp-server` em [AGENTS.md](../AGENTS.md) `§6` (`+1` linha → `103/105` linhas próprias, condicional à ativação na sessão) | **Executada e validada** |
| **OP-39** | Média | Atualização de [AGENTS.md](../AGENTS.md) `§7.1` (`lib/maintenance/` + `instrumentation.js`) e `§7.9` (`AC-MP-28`) + correção de `12 → 13` diretórios em [PROJECT_tests.md](PROJECT_tests.md) `§5.16` | **Executada e validada** |
| **OP-40** | Média | Reforço de [AGENTS.md](../AGENTS.md) `§0.3.5` (não empilhar ADR em árvore suja de outro agente) e `§7.6` (zero commit pós-CI para Run IDs + tracking upstream no `ai-memory`) | **Executada e validada** |
| **OP-41** | Baixa | Regra `memory_lint` sem `dry_run` em [AGENTS.md](../AGENTS.md) `§3` e conferência prévia de folga bytes/chars em `§0.2.5` (mantendo zero pin numérico de versão `ai-memory`) | **Executada e validada** |
| **§24 #2 + Blindagem** | Complementar | Conferido `handoffs: []`, atualizado `_lint/report.md` sem warnings via `memory_lint(dry_run=false, no_llm=true)` e ampliado [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`5 → 6` casos) | **Executados e validados** |

### 25.3 Divergências Factuais e Achados Extras Descobertos no Confronto

1. **Filtro de query `PAYMENT_METHOD_VALUES` vs rótulo defensivo `"boleto"` (`OC-42`):** em `pages/api/admin/orders.js:40`, `PAYMENT_METHOD_VALUES` mantém `['pix', 'debit_card', 'credit_card', 'ticket', 'bolbradesco']` porque `/api/checkout` sempre persiste `'ticket'` em `orders.payment_method`; `'boleto'` é o `payment_method.id` da Orders API no `payment_payload`, tratado defensivamente por `getPaymentMethodLabel` e `formatGatewayPaymentDetail` em tabela, modal e CSV de `AdminSales.js`. Documentado em `ARQUITETURA_SITE_PRIVADO.md` `§4.8` com essa distinção exata.
2. **Defasagem extra encontrada em `docs/PROJECT_tests.md` `§5.16` (`OC-43`):** a tabela ainda descrevia `jest-config.test.js` com `12` gates por diretório, quando `jest.config.js` e `jest-config.test.js` já cobrem **`13` diretórios** (incluindo `lib/maintenance/`) mais `instrumentation.js`. Corrigido no mesmo passo.
3. **Ausência do `mercadopago-mcp-server` no runtime desta sessão (`OC-44`):** `opencode.jsonc` e `.opencode/oh-my-opencode-slim.json` confirmam que o servidor não existe no OpenCode/slim, e nesta sessão do Antigravity ele tampouco estava anexado em `<mcp_servers>` (apenas `ai-memory` e `context7_context7`). A regra de `AGENTS.md` `§6` foi redigida de forma condicional (*"quando ativo na sessão"*).
4. **Estado ao vivo de handoffs e lint no `ai-memory` (`OC-46`):** `memory_handoff_list` já retornou `handoffs: []` antes da execução (nenhum dos `2` auto-handoffs citados em `§24 #2` restava aberto) e `memory_lint` em `dry_run: true` já acusava `0` warnings antes da escrita — confirmando que os `2` warnings `duplicate` em `_lint/report.md` eram puramente resíduo congelado de `21/12/2026`.

### 25.4 Métricas Medidas e Evidências de Validação Pós-Edição (`22/12/2026`)

- **Integridade dos `3` arquivos de referência:**
  - [`AGENTS.md`](../AGENTS.md): **`103` linhas próprias** (`≤ 105`), `3` blocos gerenciados (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`) **idênticos byte a byte ao `HEAD`** (`managedBlocksByteIdentical: true`), `0` menções numéricas de versão `ai-memory` na parte própria e `0` links relativos quebrados.
  - [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md): **`41.962` bytes formatados** (`≤ 46.080` B; meta `< 43.000` B cumprida), linha mais longa **`750` chars** (`L31`, `≤ 850` chars), `0` links quebrados, `§1`–`§4.7` e `§5`–`§9` preservados.
  - [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md): **`41.768` bytes formatados** (`≤ 46.080` B; meta `≤ 42.500` B cumprida), linha mais longa **`797` chars** (`L157`, `≤ 850` chars), `0` links quebrados, `§8` e `B5` preservados.
- **Suíte completa, focalizada, build e gates estáticos (após a última edição):**
  - `npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom` + `test:check-console-noise`: **`276/276` suítes / `2.661/2.661` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,34%` Stmts/Lines | `90,81%` Branch | `98,02%` Funcs** (todos os thresholds verdes).
  - Suítes focalizadas (`tests/unit/tests-hygiene/`, `bench-ground-truth.test.js`, `schema-sources.test.js`, `tests/unit/github-workflows/`): `100%` aprovadas (`agent-docs-contract.test.js` **`6/6`**, `css-tokens.test.js` **`18/18`**, `bench-ground-truth.test.js` **`16/16`**, `jest-config.test.js` **`4/4`**).
  - Gates estáticos, build e higiene: `npm run lint`, `npm run lint:chars`, `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql`, `npm run security:check-credentials`, `npm run build` e `git diff --check` — todos **`exit 0`**, com `0` links relativos quebrados nos `6` documentos tocados e apenas os `7` arquivos do escopo modificados. `npm run models:check` no sandbox: `EXIT=2` (`NÃO VERIFICADO`); conferido depois no host (ver `§25.6`).
  - `_lint/report.md` (`ai-memory`): `title: Lint report 2026-12-22`, `findings: 57` (`info`), **`warnings: 0`**, `warning_pages: []`.

### 25.5 Avaliação Crítica Final e Limitações Ambientais

- **Resultado líquido:** todas as `6` oportunidades (`OP-36`–`OP-41`), as `7` ocorrências internas/evolutivas acionáveis (`OC-42`–`OC-48`) e `§24 #1/#2` foram fechadas com evidência direta no repositório e travadas por `agent-docs-contract.test.js` (`6/6`), sem qualquer modificação em código de produção, scripts, workflows ou regras de proteção (`§8` Público / `§9` Privado).
- **Limitações ambientais registradas (não aplicáveis ou indisponíveis localmente):**
  1. **Daemon Docker parado no sandbox (`OC-49`):** impede `npm run test:db:container` e `npm run test:e2e:isolated` localmente; nenhuma query SQL, migration, página ou CSS foi alterada nesta entrega, e as `14` suítes DB (`120` testes) + `E2E` seguem validadas no CI até o `HEAD aa5fa96c`.
  2. **`npm run models:check` (`OC-38`):** retorna `EXIT=2` (`status: NÃO VERIFICADO`, `spawnSync opencode ENOENT`) fora do host OpenCode (`AGENTS.md` §0.3.6) — **conferido no host OpenCode em `22/12/2026` (~23:35 BRT) pelo dono**: todos os primários e a reserva no catálogo (ver `§25.6`); conferência complementar em `23/12/2026` fechou `--service` (`exit 0`), a saída de `12 → 11` ids (`tidepool-alpha-free`) e a reserva `mimo` presente (ver `§25.6`).
  3. **Bloqueio externo Mercado Pago (`OC-50`):** segue exclusivamente em `§24 #3` aguardando ação do dono no Painel Developer do Mercado Pago.

### 25.6 Conferência Viva do Catálogo OpenCode no Host (`OC-38`, 22/12/2026)

Executada pelo dono no host OpenCode (`~23:35 BRT`), fechando a limitação ambiental registrada em `§25.5` item 2:

- **Comando e modo (`--standalone`, config do disco):** `npm run models:check` (`node scripts/diagnostics/check-model-catalog.js`); modo `--service` não executado nesta conferência e código de saída numérico `NÃO DETERMINADO` (não impresso na saída, embora a mensagem corresponda ao caminho de sucesso).
- **Catálogo (`11` ids em `opencode models`) — `6` agentes `ok`:** `designer` `opencode/big-pickle`, `explorer` `opencode/hy4-flash-free`, `fixer` `opencode/iceman-free`, `oracle` `opencode/muse-ember-1.1-free`, `orchestrator` `opencode/deepseek-v4.1-flash-free` e `title` `opencode/hy4-flash-free` (`todos os primários estão no catálogo`).
- **Cadeia de reserva (preset `zen`):** `orchestrator` `opencode/nemotron-3.5-super-vl-free` `ok (reserva)`.
- **Comparação com `16/12/2026` (`§25.7` do Ciclo 6):** contagem caiu de `12 → 11` ids; qual id saiu do catálogo é `NÃO DETERMINADO` (a saída do script não lista os ids do catálogo), sem impacto porque nenhum primário nem a reserva da cadeia foram afetados.
- **Reserva documentada do `oracle` (`mimo-v2.6-flash-free`):** status `NÃO DETERMINADO` nesta conferência porque está fora da cadeia em array e o script valida apenas cadeias `model: [a, b]`; quando necessário confirmar à parte, executar `opencode models | grep mimo` no host.
- **Resultado:** nenhuma troca de modelo ou de preset; `OC-38` segue **mitigada (externa)**, restando apenas o acompanhamento contínuo de volatilidade do catálogo.
- **Complemento verificado em `23/12/2026` (~11:40 BRT, host OpenCode `v2.6.7`, `HEAD` `4d19f747`, árvore limpa):** fechados os três `NÃO DETERMINADO` desta conferência:
  - **`--service` (config compilada pelo serviço em execução):** `npm run models:check -- --service` → **exit `0`**, mesma lista de `6` agentes e reserva `opencode/nemotron-3.5-super-vl-free` (`ok`); `opencode debug agents` com e sem `--standalone` devolve os mesmos `6` agentes — disco × serviço em sincronia.
  - **Código de saída de `--standalone`:** `npm run models:check` → **exit `0`** (mesma saída de `22/12`: `11` ids, `6` agentes + reserva `ok`).
  - **Id que saiu (`12 → 11`):** `opencode/tidepool-alpha-free`, presente no catálogo observado em `16/12/2026` (`§25.7` do Ciclo 6) e ausente em `opencode models` hoje; os outros `11` ids seguem os mesmos (`ollama/qwen3-coder:30b`, `opencode/big-pickle`, `deepseek-v4.1-flash-free`, `flint-v1.1-free`, `hy4-flash-free`, `iceman-free`, `mimo-v2.6-flash-free`, `muse-ember-1.1-free`, `nemotron-3.5-lightning-free`, `nemotron-3.5-super-vl-free`, `subq-savant-1.4-free`). `tidepool-alpha-free` já estava morto no upstream desde `30/11` (`ADR-0008`) e fora do preset; sem impacto nos modelos ativos.
  - **Reserva documentada do `oracle` (`mimo-v2.6-flash-free`):** `opencode models | grep mimo` → `opencode/mimo-v2.6-flash-free` (exit `0`); **presente** no catálogo. Continua fora do preset (o `oracle` declara só o primário em string), por isso o script não a valida.
  - **Confronto com script e testes:** `scripts/diagnostics/check-model-catalog.js` imprime apenas a contagem do catálogo (`catalog.size`) e a cadeia do preset — não os ids; `presetModels` valida `model: [a, b]` e modelos em string do preset, então a reserva documentada fora do preset não é conferida por design. `tests/unit/scripts/check-model-catalog.test.js` segue íntegro (`22/22` testes).
  - **Evidência também em [ADR-0008](adr/0008-modelos-free-por-agente-sem-repeticao.md) §"23/12/2026".**

### 25.7 Confronto Dedicado e Fechamento Verificado das Oportunidades (`OP-36` a `OP-41`, 22/12/2026)

Após `1817f2f9`, foi realizado um confronto dedicado específico do conjunto **`OP-36` a `OP-41`** diretamente contra [AGENTS.md](../AGENTS.md), [ARQUITETURA_SITE_PRIVADO.md](ARQUITETURA_SITE_PRIVADO.md), [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md), o código-fonte de pedidos/pagamento/expiração, as configurações do Jest e do OpenCode, as suítes de contrato/higiene/preflight, os inventários [PROJECT_raiz.md](PROJECT_raiz.md) e [PROJECT_tests.md](PROJECT_tests.md) e o estado ao vivo do `ai-memory` e dos servidores MCP da sessão, encerrando `5` lacunas residuais reais (`L1`–`L5`) sem alterar `ARQUITETURA_SITE_PRIVADO.md` nem `ARQUITETURA_SITE_PUBLICO.md` (`git diff` vazio):

| Oportunidade | Estado encontrado em `1817f2f9` | Lacuna residual real identificada | Ação executada e evidência final |
|---|---|---|---|
| **OP-36** (`ARQUITETURA_SITE_PRIVADO.md` §4.8: L140 + `6` contratos `ADR-0064`/`0066`) | L140 fatiada (`maxLen: 750`, `41.962` B), `§9` intacto e `6/6` contratos confirmados no código (`orders.js`, `expire-orders.js`, `admin/orders.js`, `internal-products.js`, `AdminSales.js`) | `agent-docs-contract.test.js` (6º teste) ainda não travava `admin_cancelled_without_api_refund`, `client.release(err)`, `stock: ''`, `shipping_cost: ''`, `PAYMENT_METHOD_VALUES` e `boleto` em `ARQUITETURA_SITE_PRIVADO.md` | Mantido [ARQUITETURA_SITE_PRIVADO.md](ARQUITETURA_SITE_PRIVADO.md) intocado e adicionadas as `6` asserções contratuais em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-37** (`ARQUITETURA_SITE_PUBLICO.md` §3.5: compactação + `4` contratos `ADR-0064`) | Compactada (`41.768` B, `maxLen: 797`), `§8`/`B5` intactos e `4/4` contratos confirmados no código (`checkout.js`, `webhooks/mercadopago.js`, `customer/orders.js`, `mercadopago.js`) | `agent-docs-contract.test.js` (6º teste) ainda não travava `Retry-After: 2`, `${canonicalEventType}_${dataId}_${paymentStatus}`, `body.action` e `parsePositiveInt` em `ARQUITETURA_SITE_PUBLICO.md` | Mantido [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) intocado e adicionadas as `4` asserções contratuais em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-38** (Governança de `mercadopago-mcp-server` em `AGENTS.md` §6) | Regra condicional em `AGENTS.md` §6 L90 (`103/105` linhas próprias); servidor ausente em `opencode.jsonc`/`.opencode/oh-my-opencode-slim.json`; nesta sessão Antigravity o servidor está ativo com exatamente `14` tools (`7` leitura + `get_credentials` + `6` mutações) | `agent-docs-contract.test.js` ainda não travava as `6` ferramentas de mutação (`create_application`, `save_webhook`, `create_test_user`, `add_money_test_user`, `simulate_test_order_status`, `form_homologation`) nem a assimetria `oh-my-opencode-slim` | Confirmado zero acionamento de ferramentas do `mercadopago-mcp-server` e travadas as `6` mutações + `oh-my-opencode-slim` em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-39** (`AC-MP-28` + `13` gates por diretório + `instrumentation.js` em `AGENTS.md` §7.1/§7.9) | `AGENTS.md` §7.1/§7.9 atualizados, mas L95 misturava `instrumentation.js` dentro de `por diretório (13, incluindo lib/maintenance/ + instrumentation.js)` em vez de `collectCoverageFrom`; `jest-config.test.js` não checava igualdade de chaves; `check-mp-production-readiness.test.js` não cobria o pacote de `""` do `.env.example`; [PROJECT_raiz.md](PROJECT_raiz.md) §4.2/§4.3 estava defasado (`166`/`35` linhas, `80/85/90/90`, `12` diretórios) | Imprecisão textual em `AGENTS.md` §7.1 L95; ausência de igualdade exata de chaves em `jest-config.test.js`; ausência de caso nominal com literais `""` do `.env.example` em `check-mp-production-readiness.test.js`; cobertura contratual parcial em `agent-docs-contract.test.js`; defasagem em [PROJECT_raiz.md](PROJECT_raiz.md) §4.2/§4.3 | Ajustada L95 inline em [AGENTS.md](../AGENTS.md) (`instrumentation.js` em `collectCoverageFrom`, `0` linhas novas); travadas chaves exatas em [jest-config.test.js](../tests/unit/tests-hygiene/jest-config.test.js); adicionado 8º caso nominal (`""` do `.env.example` e divergência `debit_card`) em [check-mp-production-readiness.test.js](../tests/unit/scripts/check-mp-production-readiness.test.js); travados termos `AC-MP-28` em `agent-docs-contract.test.js`; reconciliado [PROJECT_raiz.md](PROJECT_raiz.md) §4.2/§4.3 (`192`/`45` linhas, `87/94/95/95`, `13`+`13` gates) |
| **OP-40** (Anti-micro-commit pós-CI, tracking upstream no `ai-memory` e árvore suja em `AGENTS.md` §0.3.5/§7.6) | Regras vigentes em `AGENTS.md` §0.3.5 L37 e §7.6 L100 | `agent-docs-contract.test.js` travava apenas `árvore suja` e `marcos`, omitindo `nunca abrir commit exclusivo pós-CI` e `Run IDs` | Adicionadas as asserções `nunca abrir commit exclusivo pós-CI` e `Run IDs` em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-41** (`memory_lint` sem `dry_run` + folga prévia em `AGENTS.md` §3/§0.2.5) | Regras vigentes em `AGENTS.md` §3 L68 e §0.2.5 L28; `memory_handoff_list` vazio (`handoffs: []`) e `_lint/report.md` sem warnings | `agent-docs-contract.test.js` não travava `_lint/report.md` nem `fatiando/compactando` | Travados `_lint/report.md` e `fatiando/compactando` em [agent-docs-contract.test.js](../tests/unit/tests-hygiene/agent-docs-contract.test.js) e revalidado `memory_lint(dry_run=false, no_llm=true)` com `0` warnings no `ai-memory` |

- **Métricas finais medidas pós-edição (`22/12/2026`):**
  - [AGENTS.md](../AGENTS.md): **`103/105` linhas próprias**, `3` blocos gerenciados **idênticos byte a byte ao `HEAD`**, `0` pins numéricos `ai-memory` e `0` links quebrados; [ARQUITETURA_SITE_PRIVADO.md](ARQUITETURA_SITE_PRIVADO.md) e [ARQUITETURA_SITE_PUBLICO.md](ARQUITETURA_SITE_PUBLICO.md) inalterados (`git diff` vazio).
  - **Suíte completa jsdom (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log` + `check-jest-console-noise.js logs/coverage-output.log`):** **`276/276` suítes / `2.662/2.662` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console — `console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,34%` Stmts/Lines | `90,81%` Branch | `98,02%` Funcs**; `9/9` suítes focalizadas (`65/65` testes: `agent-docs-contract.test.js` `6/6`, `jest-config.test.js` `4/4`, `check-mp-production-readiness.test.js` `8/8`, `bench-ground-truth.test.js` `16/16`, `css-tokens.test.js` `18/18`), `npm run lint`, `npm run lint:chars` (`880` arquivos), `npm run security:check-sql` (`284`), `npm run security:check-credentials` (`119`), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run knip` (`0` issues), `npm run build` (`9/9` páginas estáticas; PostgreSQL local indisponível no sandbox durante o build/`next-sitemap`) e `git diff --check` todos aprovados com `0` links relativos quebrados nos `7` arquivos do escopo.
  - **Arquivos pré-modificados fora de escopo (intocados):** os `4` arquivos `.agents/skills/ai-memory-{durable-pages,handoff,messaging,routing-install}/SKILL.md` modificados externamente às `23:55` antes desta sessão permaneceram intocados.


---

# Relatório de Auditoria Semanal — Ciclo 8 (01/01/2027)
## Fluxo de Trabalho do OpenCode e Antigravity e Plano de Melhoria dos Agentes

## 1. Identificação da Auditoria
- **Projeto:** O CAMINHAR COM DEUS (`/home/gus/projetos/Caminhar`)
- **Data e Horário da Execução:** 01/01/2027, 00:50:28 (`America/Sao_Paulo`, `-03:00` / `2027-01-01T03:50:28Z`) *(solicitação recebida às `00:50:11 BRT`)*
- **Período Analisado:** de 25/12/2026, 00:50:28 até 01/01/2027, 00:50:28 (`America/Sao_Paulo`)
- **Amplitude Efetiva:** `7` dias completos (`168` horas retroativas).
- **Agentes Avaliados:** OpenCode (`oh-my-opencode-slim`, preset `zen` atualizado pelo [ADR-0068](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md) em `26/12/2026`) e Antigravity (Google DeepMind).
- **Modo de Execução:** **Exclusivamente análise, diagnóstico e elaboração do Plano de Ação.** Nenhuma implementação foi aplicada em `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md`, `docs/ARQUITETURA_SITE_PUBLICO.md`, código-fonte, testes, workflows, configurações, scripts ou `ai-memory`. Único arquivo atualizado: `/home/gus/projetos/Caminhar/docs/melhoria_agente.md`.

---

## 2. Período Analisado
- **Data/Hora da Execução:** `01/01/2027, 00:50:28` (`America/Sao_Paulo`, `-03:00`)
- **Data/Hora Inicial do Período:** `25/12/2026, 00:50:28` (`America/Sao_Paulo`, `-03:00` / `2026-12-25T03:50:28Z`)
- **Data/Hora Final do Período:** `01/01/2027, 00:50:28` (`America/Sao_Paulo`, `-03:00` / `2027-01-01T03:50:28Z`)
- **Quantidade de Dias Efetivamente Abrangidos:** `7` dias completos (`168` horas).
- **Corte Estrito de Fronteira e Continuidade com o Ciclo 7:**
  - Zero sobreposição com o Ciclo 7 (`22/12/2026, 07:18:04 BRT`). Commits anteriores ao corte (`5ee369d3`, `7d1f2fe7` e `2d394a6b`, em `24/12/2026`) foram excluídos das evidências operacionais desta janela.
  - Em `28/12/2026`, `4` auditorias semanais agendadas do Antigravity (`5d8fd176`, `b469ed05`, `76345e89`, `01666dbd`) gravaram alterações locais nos relatórios em `docs/` (`melhoria_agente.md`, `melhoria_design.md`, `melhoria_mercadopago.md`, `retorno_da_semana.md`) que foram posteriormente descartadas (`29/12/2026, 10:55 BRT`, motivo **`NÃO DETERMINADO`**) e nunca commitadas (`OC-54`). Por essa razão, este Ciclo 8 sucede diretamente o Ciclo 7 no histórico de `HEAD`.
- **Diferenciação Estrita entre Referências Estruturais e Evidências Operacionais:**
  - **Referências estruturais (lidas integralmente em `01/01/2027`, independentemente da data de modificação):**
    - [`AGENTS.md`](../AGENTS.md): `280` linhas úteis (`103/105` linhas próprias antes de `<!-- ai-memory:start -->` — **`2` linhas de folga**), `33.355` B brutos / `34.653` B formatados; maiores linhas: `L95` (`§7.1`, `1.700` chars), `L38` (`§0.3.6`, `1.590` chars), `L18` (`1.101` chars), `L28` (`1.091` chars), `L103` (`1.037` chars); `3` blocos gerenciados intactos (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`); `0` pins numéricos `ai-memory`; `0` links quebrados.
    - [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md): `255` linhas úteis, `42.571` B brutos / **`43.744 / 46.080` B formatados** (**`2.336` B de folga**, `+1.782` B desde o Ciclo 7); maior linha **`L28` com `844 / 850` chars** (**`6` chars de folga**), seguidas por `L140` (`782` chars) e `L31` (`775` chars); `Última atualização: 2026-12-26`; `11/11` permissões, `45/45` prefixos em `lib/api/rate-limit-keys.js`, `25/25` itens em `§8`, `§9` intacto, `0` links quebrados.
    - [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md): `213` linhas úteis, `42.631` B brutos / **`43.594 / 46.080` B formatados** (**`2.486` B de folga**, `+1.826` B em `7` dias e `+4.913` B em `14` dias); maior linha **`L127` com `804 / 850` chars**, seguidas por `L159` (`797` chars) e `L38` (`774` chars); `Última atualização: 2026-12-26`; `5` abas, `6/6` consumidores `cache: 'no-cache'`, `28` itens em `§7`, `§8` intacto, `0` links quebrados.
    - Complementos: [`docs/AGENTS_OPERACAO.md`](AGENTS_OPERACAO.md), `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/*_append.md`, `jest.config.js`, `jest.config.db.js`, `scripts/bench/copia.js`, `scripts/bench/orchestrator/LEIA-ME.md`, `tests/unit/tests-hygiene/{agent-docs-contract,jest-config}.test.js`.
  - **Evidências operacionais (exclusivamente `25/12 00:50:28` → `01/01 00:50:28 BRT`):** `30` commits Git (`724fe093`..`b7f63e8f`), `3` ADRs novos ([`0068`](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md), [`0069`](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md), [`0070`](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md)) + erratas/adendos em [`0005`](adr/0005-jwt-http-only-rbac.md)/[`0008`](adr/0008-modelos-free-por-agente-sem-repeticao.md)/[`0010`](adr/0010-admin-como-cargo-e-validacao-de-nome.md), `15` novos `docs/PLANO_ACAO_*.md` (`385.537` B / `5.189` linhas), [`CHANGELOG.md`](../CHANGELOG.md), `85` runs do GitHub Actions em [`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json) (`capturedAt: 01/01/2027 00:03:29 BRT`), logs locais em `HEAD b7f63e8f`, `88` sessões / `13.083` observações / `48` páginas atualizadas / `35` handoffs no MCP `ai-memory` (`v3.8.5`, `pessoal/caminhar`), confronto direto com código-fonte e execução ao vivo de `6/6` gates estáticos + `15/15` suítes Jest de higiene/canários/workflows.

### Atualização de Status dos Itens Abertos do Ciclo 7 (§24 e §25)

| Item do Ciclo 7 | Situação em 22/12 (§24 / §25) | Status atualizado em 01/01/2027 | Evidência na janela (25/12 00:50 → 01/01 00:50 BRT) |
|---|---|---|---|
| **OP-36 a OP-41** (Plano do Ciclo 7) | Implementadas e travadas em `agent-docs-contract.test.js` | **Encerradas e majoritariamente eficazes; ressalva de erosão de folga (`OC-53`)** | `OP-38` (`mercadopago-mcp-server`), `OP-40` (`0` micro-commits pós-CI de Run IDs), `OP-41` (`_lint/report.md` com `0` warnings em `31/12`) e sincronia `ADR-0069`/`0070` nas duas arquiteturas funcionaram; porém novas adições em `26/12` voltaram a apertar `ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md` (`43.744` B / `L28` `844` chars e `43.594` B). |
| **§24 #1 e #2** (Ciclo 7 + higiene `ai-memory`) | Resolvidas em `22/12` | **Mantidas encerradas** | `_lint/report.md` atualizado em `31/12/2026 13:40:25Z` (`process:ai-memory/3.8.5`) com **`0` warnings** e `31` achados `info`; `0` handoffs abertos em `01/01/2027`. |
| **§24 #3** (`OC-50` Bloqueio externo Mercado Pago) | Bloqueio externo no Painel MP | **Grande avanço — homologação Sandbox aprovada (`95/100`)** | App `4930770900643773` confirmado como `Checkout API (integrated API: orders)` (`Homologated: yes`); `quality_evaluation` nos Pedidos #47 (`82/100`), #48 (`88/100`) e #49 (`ORDTST01MAWSZKCRSN8XAW90TBWCTJN3`, **`95/100`, `homologationApprove: true`**, `12/12` obrigatórios em `27/12`, `82ae7ccf`). Matriz MP: `18` Conformes, `3` Parciais, `0` Não conformes, `0` Bloqueados. Restam bateria complementar pós-`1f30460f` (PIX, boleto `id: 'boleto'`, débito/pré-pago, frete + `picture_url` HTTPS) e virada `live_mode: true`. |
| **§24 #4** (Acompanhamentos herdados) | Pendentes externos/produto | **Parcialmente encerrada** | **Resolvidos:** Design Ciclo 4 / hexes CSS-in-JS (`2d394a6b`, `24/12`, invariante `#23`), `Upload npm Audit Report` em `test-coverage.yml` (`724fe093`, `25/12`), nova auditoria FREE `ADR-0068` + conferência `models:check` no host (`26/12`, `exit 0`, `10` ids). **Seguem externos:** monitoramento contínuo `models:check` (`OC-38`), k6 (`7/7` `success`, mediana `+7,65h`, `0` alertas), Google Cloud Console/smoke prod `H4`, futura senha `H6`, app OAuth `ML_ACCESS_TOKEN` (`6h`), `"Em Desenvolvimento"`, `axe-core`/`cypress-axe` e checklist remoto [`DEPLOY_proxy_e_IP.md`](DEPLOY_proxy_e_IP.md) §8 (`5`–`12`). |

---

## 3. Objetivo da Análise
Executar uma análise profunda, completa, criteriosa e restrita às evidências operacionais dos últimos `7` dias sobre todo o fluxo de trabalho do **OpenCode** e do **Antigravity** no projeto Caminhar, confrontando a operação real com as instruções normativas vigentes de `AGENTS.md`, `docs/ARQUITETURA_SITE_PRIVADO.md` e `docs/ARQUITETURA_SITE_PUBLICO.md`, avaliando a integração entre as documentações, verificando mecanismos de prevenção e correção e elaborando um **Plano de Ação detalhado e revisado** para os três arquivos de referência — sem executar nenhuma implementação nesta etapa.

---

## 4. Fontes Consultadas e Evidências Disponíveis
1. **Referências estruturais e configurações de agentes (lidas integralmente):**
   - [`AGENTS.md`](../AGENTS.md) (`L1–280`), [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) (`L1–255`) e [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) (`L1–213`).
   - [`docs/AGENTS_OPERACAO.md`](AGENTS_OPERACAO.md), `.ai-memory.toml`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.opencode/oh-my-opencode-slim/{orchestrator,explorer,designer,fixer,oracle}_append.md`, `jest.config.js`, `jest.config.db.js`, `scripts/bench/copia.js`, `scripts/bench/orchestrator/LEIA-ME.md`, `tests/unit/tests-hygiene/{agent-docs-contract,jest-config}.test.js` e [`docs/melhoria_agente.md`](melhoria_agente.md) (Ciclos 1–7 preservados).
2. **Histórico Git estritamente dos últimos 7 dias (`30` commits, `25/12 07:31` → `31/12 23:54 BRT`):**
   - **Distribuição por dia:** `25/12` (`3`), `26/12` (`10`), `27/12` (`4`), `28/12` (`1`), `29/12` (`2`), `30/12` (`3`), `31/12` (`7`).
   - **Classificação por natureza:** `16` `prod/mixed` (`724fe093`, `a7b5cd41`, `a716bd95`, `54f358cf`, `1f30460f`, `82ae7ccf`, `85596896`, `39c027da`, `de65e450`, `08fca069`, `fda34d18`, `a873dc0b`, `38bf0343`, `d714fc63`, `9defbca3`, `9c3780f4`), `7` `docs-only` (`ef74c46e`, `cffe81a9`, `86ed19ad`, `ef4b51e2`, `9ac0ab4a`, `9feb4a15`, `a263d487`), `5` `test+docs` (`97f55586`, `239e3356`, `9fa45222`, `2f0c854c`, `b7f63e8f`) e `2` `config/deps` (`5da08543`, `d89565f4`).
   - **Atribuição por agente (cruzada com `ai-memory`):** `22` commits atribuídos ao OpenCode (`cffe81a9`, `5da08543`, `a7b5cd41`..`9feb4a15`, `239e3356`..`9defbca3`, `2f0c854c`..`b7f63e8f`), `7` ao Antigravity (`724fe093`, `ef74c46e`, `54f358cf`, `97f55586`, `1f30460f`, `a263d487`, `82ae7ccf`) e `1` de manutenção/deps (`d89565f4`, origem `NÃO DETERMINADO`).
3. **ADRs, planos e relatórios criados/atualizados na janela:**
   - `3` ADRs novos: [`0068`](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md) (matriz FREE por agente), [`0069`](adr/0069-mercadopago-partial-compliance-hardening-chargebacks-3ds-and-atomic-refund.md) (`8` parciais MP) e [`0070`](adr/0070-mercadopago-financial-integrity-and-orders-items-contract.md) (`REQ-MP-09`/`11`). Todos indexados em [`docs/adr/README.md`](adr/README.md). Erratas/adendos datados em [`ADR-0005`](adr/0005-jwt-http-only-rbac.md), [`ADR-0008`](adr/0008-modelos-free-por-agente-sem-repeticao.md) e [`ADR-0010`](adr/0010-admin-como-cargo-e-validacao-de-nome.md).
   - `15` novos `docs/PLANO_ACAO_*.md` (`385.537` B / `5.189` linhas): `MELHORIAS_BENCH_E_DOCS`, `COBERTURA_ICONS`, `CORRECAO_ICONS`, `CORRECAO_PENDENCIAS_UI`, `PENDENCIAS_RESTANTES_UI`, `PENDENCIAS_REMANESCENTES_UI`, `PENDENCIAS_LATENTES_UI`, `PENDENCIAS_NOMEADAS_UI`, `COBERTURA_GRID`, `GRID_PENDENCIAS`, `GRID_REMANESCENTES`, `GRID_GUARDA_ITEM`, `COBERTURA_ALERT`, `PENDENCIAS_ALERT`, `COBERTURA_API_UTILS`.
   - [`CHANGELOG.md`](../CHANGELOG.md) (`## [Não publicado]`), [`docs/melhoria_mercadopago.md`](melhoria_mercadopago.md) (Ciclo 7 + revalidação/homologação `95/100`) e [`docs/retorno_da_semana.md`](retorno_da_semana.md) (`724fe093`).
4. **MCP `ai-memory` ao vivo (escopo `workspace="pessoal"`, `project="caminhar"`, `v3.8.5`):**
   - `memory_status`: `547` `pages_latest`, `2.483` `pages_all`, `478` sessões, `89.314` observações, `290` `evidence_rows`.
   - `memory_briefing`: `activity_7d` = **`88` sessões**, **`13.083` observações**, **`48` páginas atualizadas** (`26` `sessions/`, `16` `decisions/`, `3` `notes/`, `2` `gotchas/`, `1` `_lint/report.md` com `0` warnings e `31` `info`).
   - `memory_handoff_list`: **`0` handoffs abertos**; `35` na janela (`18` `accepted`, `17` `expired`; `16` `open-code`, `19` `antigravity-cli`).
   - Páginas lidas: `decisions/` da semana, `notes/` (`auditoria-semanal-2026-12-24.md`, `auditoria-mercadopago-ciclo-7-2026-12-25.md`, `revalidacao-mercadopago-mcp-2026-12-27.md`), `gotchas/test-db-fixtures-docker-down.md`, `gotchas/cypress-heading-parity-enforcement.md`, `_lint/report.md`, `_rules/auditoria-de-agentes-revisao-completa.md` e observações brutas de sessões (`5d8fd176`, `b469ed05`, `76345e89`, `01666dbd`, `614bf66b`, `f390d1a6`, `0ee0de85`, `7f253ea4`).
5. **Snapshot de CI e logs locais em `HEAD b7f63e8f`:**
   - [`logs/github-actions-snapshot.json`](../logs/github-actions-snapshot.json) (`capturedAt: 2027-01-01T03:03:29.115Z` = `00:03:29 BRT`, `pagesFetched: 1`, `truncated: false`): **`84/85` `success` (`98,82%`)**, `1` falha histórica resolvida (`Run #302` / `52013283121` em `54f358cf`, `Test Coverage Gate (banco real)` `123/125`, corrigida em `97f55586`) — `Lint & Test Coverage Gate` `26/26`, `E2E Isolated (Cypress)` `26/26`, `Test Coverage Gate (banco real)` `25/26`, `Load Tests (k6)` `7/7` (`#84`–`#90`, mediana `+7,65h`, máx `+8,96h`, `0` slots perdidos, `0` warnings).
   - Logs locais (`HEAD b7f63e8f`, `01/01 02:59–03:03Z`): `281/281` suítes jsdom, **`2.930/2.930` testes** (`0` skipped, `6/6` snapshots, `0` ruídos), cobertura global **`98,41%` Stmts/Lines | `91,01%` Branch | `97,93%` Funcs**, [`logs/eslint.log`](../logs/eslint.log) `0` erros/avisos e `15` `*.db.test.js` (`127` testes, `19/19` tabelas de `EXPECTED_SCHEMA`).
6. **Validação somente leitura ao vivo em `01/01/2027`:**
   - Gates estáticos: `npm run lint` (`0`), `npm run lint:chars` (`0` em `908` arquivos), `npm run knip` (`0`), `npm run lint:workflows` (`actionlint 1.7.12`, `0`), `npm run security:check-sql` (`0` em `285`), `npm run security:check-credentials` (`0` em `120`).
   - Suítes Jest de higiene/canários/workflows: **`15/15` suítes / `146/146` testes aprovados** (incluindo `agent-docs-contract.test.js` `8/8`, `css-tokens.test.js` `23/23`, `bench-ground-truth.test.js` `16/16`, `jest-config.test.js` `4/4`, `check-model-catalog.test.js` `22/22`, `schema-sources.test.js` `8/8`).
   - `npm run models:check`: `EXIT=2` (`status: NÃO VERIFICADO`, `spawnSync opencode ENOENT`; preset local `zen` sintaticamente válido com `6` modelos e `1` reserva).

---

## 5. Limitações Encontradas Durante a Investigação
1. **`npm run models:check` (`EXIT=2`, `NÃO VERIFICADO`):** CLI `opencode` ausente no PATH do sandbox do Antigravity (`spawnSync opencode ENOENT`), conforme previsto em `AGENTS.md` §0.3.6. Última conferência viva no host OpenCode: `26/12/2026` (`10` ids, `exit 0`, commit `5da08543` / `a716bd95`).
2. **Daemon Docker parado no sandbox:** impede executar `npm run test:db:container` e `npm run test:e2e:isolated` localmente; compensado pelo CI remoto (`26/26` E2E e `25/26` DB até `HEAD b7f63e8f`).
3. **Descarte local das `4` auditorias de `28/12/2026` (`OC-54`):** o motivo exato pelo qual as alterações locais de `5d8fd176`, `b469ed05`, `76345e89` e `01666dbd` foram revertidas/descartadas em `29/12 10:55 BRT` é **`NÃO DETERMINADO`** (sem commit no Git nem justificativa no `ai-memory`).
4. **Teto de paginação de `recent_sessions` no `memory_briefing`:** limite máximo de `50` entradas; diante de `88` sessões em `7` dias, cobriu apenas `29/12 15:32Z`–`01/01 03:50Z`. Compensado por `memory_recent` (`100` páginas), `memory_handoff_list` (`50` handoffs) e leituras dirigidas das sessões de `25/12`–`28/12`.
5. **Dados externos não determináveis:** vendor real dos modelos FREE além da família do nome no `opencode_console` e existência de consumidores externos de `Grid`/`Alert`/`lib/api/utils` permanecem **`NÃO DETERMINADO`**.
6. **Segredos e `.env*`:** não lidos nem exibidos (`AGENTS.md` §6).

---

## 6. Compreensão da Estrutura Atual dos Agentes
- **OpenCode (`oh-my-opencode-slim`, preset `zen` recalibrado pelo [ADR-0068](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md) em `26/12/2026`):** `orchestrator` = `muse-ember-1.1-free` (reserva `hy4-flash-free`), `oracle` = `big-pickle`, `designer` = `deepseek-v4.1-flash-free`, `explorer` = `hy4-flash-free`, `fixer` = `iceman-free`, `small_model` = `hy4-flash-free`. Possui `frontend-checklist` remoto (`orchestrator`/`oracle`) e `opencode_console` somente leitura (`orchestrator`); **não** possui `mercadopago-mcp-server`.
- **Antigravity (Google DeepMind):** acumula os `5` papéis em fluxo sequencial Plan/Execute com guardrails locais (`frontend-checklist-global` + `design-system/MASTER.md`), dispõe do MCP OAuth `mercadopago-mcp-server` (`14` tools, governado em `AGENTS.md` §6) e executa também rotinas semanais agendadas em `gemini-flash-worker-agy`.
- **Hierarquia documental e acionamento:** `AGENTS.md` rege processo, papéis, memória, segurança e Definition of Done (`§0`–`§7`); `ARQUITETURA_SITE_PUBLICO.md` rege vitrine, checkout, contas de visitante e proteções (`§8`); `ARQUITETURA_SITE_PRIVADO.md` rege `/admin`, RBAC, Gestão de Produtos/Vendas, auditoria e proteções (`§9`). Contratos e tetos são travados por [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`8/8`).

---

## 7. Diagnóstico do `AGENTS.md`
- **O que funciona e deve ser preservado:** `103/105` linhas próprias, `3` blocos gerenciados intactos (`ai-memory`, `nextjs-agent-rules`, `nextjs-agent-upgrade`), eficácia comprovada de `OP-30`–`OP-41` e `OCOR-01..04` (`0` micro-commits pós-CI de Run IDs, `0` violações a `get_credentials`/mutações MP, `0` warnings no `_lint/report.md`, `16` gates por arquivo + `13` diretórios alinhados a `jest.config.js`).
- **Fragilidades e lacunas identificadas na janela:**
  1. **Orçamento crítico e linhas superdensas (`OC-53`):** apenas **`2` linhas de folga** (`103/105`) com linhas muito densas (`L95` `1.700` chars, `L38` `1.590` chars, `L18` `1.101`, `L28` `1.091`, `L103` `1.037`).
  2. **Política de isolamento de bench incompleta em `§0.3.6` (`OC-51`):** não exige incluir novos ADRs/planos que revelem âncoras ou respostas de bench em `ARQUIVOS_FORA_COMUNS` de `scripts/bench/copia.js` nem referencia o procedimento de limpeza/isolamento de `default/bench`.
  3. **Lacunas de verificação em `§7.1` e de curadoria de memória em `§3` (`OC-52`, `OC-58`):** `§7.1` não orienta isolamento de fixtures em `*.db.test.js` quando Docker local está parado nem alerta contra mocks que mascaram contratos reais (ex.: `ProductCard.test.js` mascarando `parseImages` e `mercadopago.test.js` mascarando `createInternalOrder`); `§3` L63 não destaca que gotchas auto-gerados (`auto_improve`) podem fabricar causalidade falsa e precisam de verificação contra código/CI antes de serem seguidos.
  4. **Proliferação de planos encadeados em `§0.2.5`/`§7.6` (`OC-56`):** sem diretriz para consolidar `docs/PLANO_ACAO_*.md` em rodadas iterativas do mesmo módulo (`15` arquivos / `385,5 KB` em `7` dias) nem para agrupar ajustes de revisão documental antes do commit.
  5. **Alterações pendentes de auditorias automáticas em `§0.3.5` (`OC-54`):** a regra de árvore suja cobre apenas novos ADRs, sem orientar como reconciliar/preservar relatórios modificados localmente por rotinas agendadas (`docs/melhoria_*.md`, `docs/retorno_da_semana.md`).

---

## 8. Diagnóstico da Arquitetura do Site Privado (`docs/ARQUITETURA_SITE_PRIVADO.md`)
- **Métricas atuais:** `255` linhas úteis, `42.571` B brutos / **`43.744 / 46.080` B formatados** (**`2.336` B / `5,1%` de margem**; cresceu `+1.782` B desde o Ciclo 7), maior linha **`L28` com `844 / 850` chars** (**`6` chars de margem**), seguidas por `L140` (`782` chars) e `L31` (`775` chars). `Última atualização: 2026-12-26`.
- **Pontos fortes:** sincronia completa de `ADR-0069` (`claimOrderForRefund`/`releaseOrderRefundClaim`, filtro unificado `ticket`/`boleto`/`bolbradesco`, órfãos pós-`503`) e `ADR-0070` (`financial_mismatch` no modal `AdminSales`), `11/11` permissões, `45/45` prefixos em `lib/api/rate-limit-keys.js`, `25/25` itens em `§8`, `§9` intacto e `0` links quebrados.
- **Fragilidades (`OC-53`):**
  1. **`L28` a `6` caracteres do bloqueio automático:** duplica literalmente as `3` famílias de estado desabilitado já canônicas em `ARQUITETURA_SITE_PUBLICO.md` §1.1 `L31` e `design-system/MASTER.md:37`.
  2. **Pressão de bytes em `§4.8` e `§8`:** `§4` já ocupa `15.166` B e `§8` ocupa `5.464` B com `25/25` itens históricos já encerrados; `L140` (`782` chars) acumula links repetidos de ADRs já indexados em `docs/adr/README.md`.

---

## 9. Diagnóstico da Arquitetura do Site Público (`docs/ARQUITETURA_SITE_PUBLICO.md`)
- **Métricas atuais:** `213` linhas úteis, `42.631` B brutos / **`43.594 / 46.080` B formatados** (**`2.486` B / `5,4%` de margem**; cresceu `+1.826` B em `7` dias e **`+4.913` B em `14` dias**), maior linha **`L127` com `804 / 850` chars**, seguidas por `L159` (`797` chars) e `L38` (`774` chars). `Última atualização: 2026-12-26`.
- **Pontos fortes:** sincronia exemplar de `ADR-0069` (3DS `pending_challenge`, `VALID_BR_STATES`, `chargebacks`/`topic_chargebacks_wh`, `Retry-After: 60`, fingerprint com endereço/parcelas, órfãos pós-`503`) e `ADR-0070` (`validateOrderFinancialIntegrity`/`financial_mismatch`, `items[]` + `picture_url` HTTPS + item `shipping`), `6/6` `cache: 'no-cache'`, `§8` intacto e `0` links quebrados.
- **Fragilidades (`OC-53`, `OC-57`):**
  1. **Crescimento insustentável rumo ao teto de `46.080` B:** no ritmo de `+1.8` a `+2.9` KB/semana, atingirá o limite em **`1`–`2` ciclos**; `§3` concentra `15.022` B e `§7` concentra `6.645` B com `27/28` itens já encerrados ou obsoletos.
  2. **Pequena defasagem pós-`82ae7ccf` (`27/12/2026`):** não menciona a validação de `id` inteiro positivo em `/checkout/[id]`, o bloqueio de colchetes em `utils/resolve-next.js`, o suporte fail-closed `ALLOWED_DEV_ORIGINS` em `next.config.js` (somente dev/túnel HTTPS), nem atualiza o `§7` item `25` com o marco `95/100` (`homologationApprove: true`, Pedido #49).

---

## 10. Análise da Integração entre as Documentações
- **Evolução positiva clara frente ao Ciclo 7 (`OC-42`):** em `54f358cf` (`ADR-0069`) e `1f30460f` (`ADR-0070`), ambos `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md` foram atualizados **no mesmo commit**; em `a7b5cd41`→`a716bd95`, a revisão do `@oracle` garantiu espelhamento imediato da política de estado desabilitado nos dois documentos.
- **Lacunas remanescentes na integração:**
  1. Duplicação literal das `3` famílias de estado desabilitado entre `PUBLICO` `L31` e `PRIVADO` `L28` empurrou `L28` para `844/850` chars.
  2. `82ae7ccf` atualizou `melhoria_mercadopago.md`, `melhoria_agente.md` e `PROJECT_*.md`, mas omitiu menção concisa em `ARQUITETURA_SITE_PUBLICO.md` (`OC-57`).
  3. Falta de ponte normativa em `AGENTS.md` §0.3.6 ligando novos ADRs/planos de bench à lista de exclusão `ARQUIVOS_FORA_COMUNS` de `scripts/bench/copia.js` (`OC-51`).
  4. Falta de regra de consolidação para `docs/PLANO_ACAO_*.md` encadeados (`OC-56`).

---

## 11. Diagnóstico do Fluxo Operacional do OpenCode
- **Volume:** `22` commits na semana e ampla maioria das `88` sessões `ai-memory` (`49/50` nas mais recentes).
- **Virada estrutural positiva pós-`ADR-0068` (`26/12/2026`):** após aplicar a matriz medida (`orchestrator` `muse-ember-1.1-free` + reserva `hy4-flash-free`, `oracle` `big-pickle`, `designer` `deepseek-v4.1-flash-free`, `explorer` `hy4-flash-free`, `fixer` `iceman-free`), o OpenCode executou delegação sequencial completa (`@explorer` → `@designer` → `@oracle` plano → `@fixer` → `@oracle` revisão final → validação documental) em `14` entregas consecutivas, entregando **`0` falhas no CI**, **`0` violações de papel**, **`+223` testes** e correções profundas (`Object.prototype`, `utils/cssClass.js`, `::before` 44px + teclado, typeahead `Select`, `Grid.js`, `Alert.js`, `lib/api/utils.js`).
- **Fragilidades:**
  1. Não atualizou `ARQUIVOS_FORA_COMUNS` em `scripts/bench/copia.js` ao criar `ADR-0068` e `PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md`, expondo âncoras de resposta do bench (`OC-51`).
  2. Gerou `15` `docs/PLANO_ACAO_*.md` (`385,5 KB`) em rodadas encadeadas + `4` commits `DOCS -` consecutivos em `26/12` (`86ed19ad`..`9feb4a15`, `OC-56`).
  3. Com `drop_subagent_captures = "false"` em `.ai-memory.toml`, a delegação intensa produziu explosão de sessões `ended: false` e `16` auto-handoffs pós-commit (`OC-55`).
  4. Matriz `ADR-0068` aplicada com apenas `1` repetição por modelo (limitação reconhecida frente a `--repeticoes 3`) e reuso de `hy4-flash-free` em `explorer`/reserva/`small_model` (`OC-57`).
  5. Mensagem de commit `39c027da` (`chore(ui): registrar itens fora de escopo pendentes de correção`) não refletiu a amplitude real dos `46` arquivos alterados (`OC-56`).

---

## 12. Diagnóstico do Fluxo Operacional do Antigravity
- **Volume:** `7` commits técnicos (`724fe093`, `ef74c46e`, `54f358cf`, `97f55586`, `1f30460f`, `a263d487`, `82ae7ccf`) + `4` auditorias agendadas (`gemini-flash-worker-agy`) em `28/12` (`5d8fd176`, `b469ed05`, `76345e89`, `01666dbd`).
- **Acertos:** fechamento integral de `5.24`–`5.30` (`724fe093`, elevando `jest.config.js` a `16` gates por arquivo, `15` suítes DB/`19/19` tabelas e adicionando `Upload npm Audit Report`), entrega cirúrgica de `ADR-0069` e `ADR-0070` com sincronia simultânea nas duas arquiteturas, e homologação Sandbox via `mercadopago-mcp-server` (`36 → 82 → 88 → 95/100`, `homologationApprove: true`) cumprindo `100%` de `AGENTS.md` §6 (`0` `get_credentials`, `0` mutações externas).
- **Fragilidades:**
  1. Quebra do CI `Run #302` (`54f358cf`) por editar `orders.db.test.js` e `admin-stats.db.test.js` com fixtures acopladas sob `DOCKER_DOWN` (`OC-52`, resolvida em `27 min` em `97f55586`).
  2. As `4` auditorias agendadas de `28/12` deixaram alterações locais não commitadas descartadas em `29/12 10:55 BRT`; `01666dbd` gerou auto-handoff `70h` após o início (`OC-54`).
  3. `19` auto-handoffs pós-turno na janela (`OC-55`).
  4. Omissão menor da atualização de `82ae7ccf` em `ARQUITETURA_SITE_PUBLICO.md` (`OC-57`).
  5. Bloqueio pontual de permissão MCP em `25/12` (`ef74c46e`) e erros OAuth esperados em `search_order_logs`/`list_test_orders` (`account espelho` Sandbox) em `27/12` (`OC-59`).

---

## 13. Erros e Ocorrências Identificados

| ID | Tipo | Categoria | Descrição e Evidências | Causa Raiz | Consequências | Agente(s) |
|---|---|---|---|---|---|---|
| **OC-51** | Nova | Prevenção de erros | [`ADR-0068`](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md) (`38/38`, `permissions.js:55-58`, `headers.md`, `405`, `proxy.js`) e [`PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md`](PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md) (`lib/api/permissions.js:30-42,55-57,68`, `19 arquivos`, `gabarito-designer.md`) **não** constam em `ARQUIVOS_FORA_COMUNS` de [`scripts/bench/copia.js`](../scripts/bench/copia.js). | Criação de novos docs/ADRs com âncoras de resposta sem gatilho normativo para atualizar `copia.js`. | Futuras cópias de bench podem vazar respostas para os modelos sob medição, invalidando baterias. | OpenCode |
| **OC-52** | Nova | Correções e validações | Única falha de CI da semana: `Run #302` (`52013283121`) em `54f358cf` (`Test Coverage Gate (banco real)` `123/125`) por fixtures acopladas em `orders.db.test.js` (`Expected: 9, Received: 8`) e `admin-stats.db.test.js` (`Expected: 1, Received: 2`). **Agravante:** `auto_improve` no `ai-memory` gerou `gotchas/test-db-fixtures-docker-down.md` atribuindo erroneamente a falha a `DOCKER_DOWN` quando a causa real era acoplamento de fixture (corrigida em `97f55586`). | Ausência de validação Docker local combinada com compartilhamento de estado entre testes na mesma suíte DB; heurística `auto_improve` confundiu erro de asserção com ausência de container. | Quebra evitável no CI e poluição da memória com causalidade falsa. | Antigravity + Externo (`ai-memory`) |
| **OC-53** | Recorrência agravada (`OC-47`) | Documentação | Erosão aguda de folga nos `3` documentos de referência: `ARQUITETURA_SITE_PRIVADO.md` em **`43.744/46.080` B** (`+1.782` B em 7d) e **`L28` com `844/850` chars (`6` chars de folga!)**; `ARQUITETURA_SITE_PUBLICO.md` em **`43.594/46.080` B** (`+1.826` B em 7d / `+4.913` B em 14d, `L127` `804/850`); `AGENTS.md` em **`103/105` linhas próprias** (`L95` `1.700` chars, `L38` `1.590` chars). | Duplicação literal de famílias de estado desabilitado (`PRIVADO` `L28` vs `PUBLICO` `L31`), acúmulo de histórico encerrado em `§8`/`§7` e adições cumulativas sem compactação prévia. | Próximo ajuste inline em `L28` quebrará `agent-docs-contract.test.js`; arquiteturas atingirão `46.080` B em `1`–`2` ciclos. | OpenCode + Antigravity |
| **OC-54** | Nova | Rotinas e processos | Em `28/12/2026`, `4` auditorias semanais agendadas do Antigravity (`5d8fd176`, `b469ed05`, `76345e89`, `01666dbd`) gravaram alterações em `4` relatórios `docs/`, posteriormente descartadas localmente em `29/12 10:55 BRT` (motivo **`NÃO DETERMINADO`**) sem commit; `01666dbd` ficou aberta `70h 33m` até gerar auto-handoff tardio em `31/12`. | Execução de auditorias automáticas escrevendo na árvore compartilhada sem fluxo de commit/preservação nem regra específica em `AGENTS.md` §0.3.5. | Perda completa de um ciclo de relatórios de auditoria e handoff fantasma com atraso de `3` dias. | Antigravity |
| **OC-55** | Recorrência evoluída (`OC-46`) | Prevenção de erros | Explosão de sessões `ended: false` (`88` sessões em `7` dias; `50/50` das mais recentes `ended: false`, `49/50` `open-code`) e **`35` auto-handoffs** (`18` `accepted`, `17` `expired`; `16` `open-code`, `19` `antigravity-cli`), quase todos `"Continue from last request: Commit realizado..."` de turnos já concluídos. | `drop_subagent_captures = "false"` em `.ai-memory.toml` + ausência de hook `SessionEnd` no Antigravity e em subagentes OpenCode. | Saturação de `recent_sessions` (`50` max em `memory_briefing`), ruído de contexto e custo evitável de triagem. | Externo (`ai-memory`) + Ambos |
| **OC-56** | Nova | Eficiência e organização | Proliferação de `15` novos `docs/PLANO_ACAO_*.md` (`385.537` B / `5.189` linhas) em cadeias de micro-ciclos (`4` para `Grid.js`, `5` para pendências UI, `2` para `Alert.js`), `4` commits `DOCS -` consecutivos em `26/12` (`86ed19ad`..`9feb4a15`) e mensagem imprecisa no commit `39c027da` (`46` arquivos). | Ausência de orientação para consolidar planos iterativos do mesmo módulo em um único arquivo vivo e agrupar ajustes documentais de revisão antes de commitar. | Fragmentação documental, ruído no histórico Git e runs extras de CI (`7` `docs-only` = `21+` runs). | OpenCode |
| **OC-57** | Nova | Documentação | Duas lacunas menores: (a) `82ae7ccf` (`27/12`) não refletiu em `ARQUITETURA_SITE_PUBLICO.md` a validação de `id` inteiro positivo em `/checkout/[id]`, o bloqueio de colchetes em `utils/resolve-next.js`, `ALLOWED_DEV_ORIGINS` em `next.config.js` e o marco `95/100` (`§7` item `25`); (b) matriz `ADR-0068` aplicada com `n=1` repetição e `hy4-flash-free` compartilhado entre `explorer`, reserva do `orchestrator` e `small_model`. | Foco da entrega `82ae7ccf` em `melhoria_mercadopago.md`/`PROJECT_*.md` sem tocar a arquitetura pública; trade-off consciente de tempo/cota na auditoria `ADR-0068`. | Pequena defasagem no contrato público e risco de correlação de cota no `hy4-flash-free`. | Antigravity + OpenCode |
| **OC-58** | Nova | Correções e validações | Mocks divergentes ocultaram contratos reais até auditoria direcionada: `ProductCard.test.js:8-14` substituía `parseImages` por `JSON.parse` (mascarando `66,66%` Funcs em `lib/api/utils.js`) e `mercadopago.test.js:1368-1369` supria `category`/`description` sintéticos (mascarando `REQ-MP-11` em `createInternalOrder`). | Ausência de verificação explícita de alinhamento entre mock de consumidor e retorno real do produtor. | Cobertura aparente sem exercício real de código e bugs latentes só detectados em auditorias posteriores. | Ambos |
| **OC-59** | Nova ambiental/externa | Outras oportunidades | Bloqueio pontual de permissão do host nas `4` leituras `mercadopago-mcp-server` em `25/12` (`ef74c46e`) e erros OAuth em `search_order_logs`/`list_test_orders` em `27/12` (`account espelho` Sandbox `516565028360615`), além de Docker local parado e `opencode` fora do PATH do sandbox (`models:check` `EXIT=2`). | Política de permissão do host, ownership OAuth de conta teste MP e limites do sandbox local. | Leituras iniciais adiadas e validações DB/E2E dependentes do CI remoto. | Ambiente / Externo |

### Correções Relevantes Realizadas no Período (§4.5)

| Entrega / Commit | Problema Original | Solução Aplicada | Tipo | Validação e Resultado |
|---|---|---|---|---|
| `724fe093` (25/12, Antigravity) | Itens `5.24`–`5.30` (borda `fetch-ml`, `stock`/`shipping_cost`, `maintenance.db.test.js`, `entrar`/`admin`/`login`, artifact audit) | Gates de cobertura `16` arquivos + `15` `.db.test.js` (`19/19` tabelas) + `Upload npm Audit Report` | **Estrutural** | `3/3` CI verdes (`#311`/`#296`/`#305`); `0` `console.log` |
| `5da08543` (26/12, OpenCode) | `orchestrator` anterior não delegava; `designer` reprovava P3 (`ADR-0068`) | Matriz `muse-ember`+`hy4`, `big-pickle`, `deepseek`, `hy4`, `iceman` em `oh-my-opencode-slim.json` + `opencode.jsonc` | **Estrutural** | `models:check` `exit 0` (`10` ids); gerou `14` entregas sequenciais sem falha |
| `a7b5cd41`/`a716bd95`/`9feb4a15` (26/12, OpenCode) | Tokens órfãos `--color-disabled-*`, falso positivo de contaminação, `default/bench` e cópias isoladas | `scripts/bench/memoria.js`, prova fail-closed de cópia, errata `ADR-0010`, purga lógica `default/bench` | **Estrutural** | `49/49` suítes foco + cópias `-ef4b51e2` verdes; **colateral:** `PRIVADO` `L28` subiu a `844` chars (`OC-53`) |
| `54f358cf`/`97f55586` (26/12, Antigravity) | `8` requisitos parciais MP (`ADR-0069`) | Chargebacks, 3DS, `VALID_BR_STATES`, `Retry-After: 60`, órfãos pós-`503`, `claimOrderForRefund`, `MP_LIVE_MODE_CONFIRMED` | **Estrutural** | **Colateral:** `Run #302` falhou por fixture (`OC-52`), corrigida em `97f55586` (`27 min`) |
| `1f30460f` (26/12, Antigravity) | `2` requisitos não conformes MP (`ADR-0070`) | `validateOrderFinancialIntegrity`/`financial_mismatch` + propagação real de `items[]`/`picture_url`/`shipping` | **Estrutural** | `3/3` CI verdes; `0` Não conformes na matriz MP |
| `82ae7ccf` (27/12, Antigravity) | Erro `href-interpolation-failed` em `/checkout/[id]` e SSL para SDK v2 | `resolve-next.js` (bloqueia `[`/`]`), `resolveValidCheckoutProductId`, `ALLOWED_DEV_ORIGINS` | **Estrutural** | Pedido #49 **`95/100` (`homologationApprove: true`)**; **colateral:** omitido em `PUBLICO` (`OC-57`) |
| `239e3356`–`a873dc0b` (27–30/12, OpenCode) | Cobertura `icons.js`, `Object.prototype`, `26` lookups `styles[x]`, alvos `44px`, `Select` a11y/typeahead, `Input` `...props`, `checkout.cy.js` | `utils/cssClass.js`, `::before` 44px + teclado, typeahead NFD, `BLOCKED_PROPS`, intercept `security.js` | **Estrutural** | `280/280` suítes (`2.876` testes), E2E `53/53`, `0` falhas CI |
| `9fa45222`–`9defbca3` (30–31/12, OpenCode) | `Grid.js` branches `60%`, fallback `getColsValue`, `null`, `style`, `cols*`, `Grid.Item` | `rangeClass`, inteiros positivos, merge de `style`, prova das `73` classes CSS, `justify` documentado | **Estrutural** | `Grid.js` `100%` em todas as métricas (`2.909` testes) |
| `2f0c854c`–`9c3780f4` (31/12, OpenCode) | `Alert.js` branches `64%`, `aria-modal` falso, anel de foco, `type="button"` em `Alert`/`Toast`/`Modal` | `alertdialog` não modal com `useId`, `--alpha-ghost`/`color-mix`, `type="button"`, showcase controlado | **Estrutural** | `Alert.js` `100%` (`2.920` testes), E2E `53/53` |
| `b7f63e8f` (31/12, OpenCode) | `lib/api/utils.js` `66,66%` Funcs (`parseImages` nunca rodava real) | Nova suíte `tests/unit/lib/api/utils.test.js` (`10` casos sem mocks) + reconciliação `PROJECT_lib`/`PROJECT_tests` | **Pontual (test-only)** | `utils.js` `100%` (`281/281` suítes / `2.930` testes, `3/3` CI verdes) |

---

## 14. Rotinas e Procedimentos que Estão Funcionando Corretamente
- **Pipeline de CI e estabilidade de testes:** **`84/85` runs `success` (`98,82%`, `0` falhas ativas)**; **`281/281` suítes / `2.930/2.930` testes jsdom** (`0` skipped, `6/6` snapshots, `0` ruídos de console), cobertura global **`98,41%` Stmts/Lines | `91,01%` Branch | `97,93%` Funcs** e **`15/15` suítes DB reais (`127` testes, `19/19` tabelas de `EXPECTED_SCHEMA`)**.
- **Guardrails mecânicos e canários (100% verdes ao vivo em `01/01/2027`):** `agent-docs-contract.test.js` (`8/8`), `css-tokens.test.js` (`23/23`), `bench-ground-truth.test.js` (`16/16`), `jest-config.test.js` (`4/4`), `check-model-catalog.test.js` (`22/22`), `schema-sources.test.js` (`8/8`), `lint` (`0`), `lint:chars` (`908` arquivos), `knip` (`0`), `lint:workflows` (`actionlint 1.7.12`), `security:check-sql` (`285`) e `security:check-credentials` (`120`).
- **Eficácia comprovada das normas do Ciclo 7 (`OP-38`, `OP-40`, `OP-41`):** `0` micro-commits pós-CI para anexar Run IDs; `0` chamadas a `get_credentials` e `0` mutações externas no `mercadopago-mcp-server`; `_lint/report.md` atualizado em `31/12/2026` com **`0` warnings** (`31` `info`).
- **Orquestração multiagente pós-`ADR-0068`:** delegação sequencial real (`@explorer` → `@designer` → `@oracle` plano → `@fixer` → `@oracle` revisão) validada em `14` entregas consecutivas do OpenCode com zero violação de escopo.
- **Sincronização `ADR-0069`/`0070` e homologação Mercado Pago:** ambos os documentos de arquitetura foram atualizados juntos nos dois commits, e a avaliação oficial atingiu **`95/100` (`homologationApprove: true`, `12/12` obrigatórios)**.
- **Cadência `Load Tests (k6)`:** `7/7` `success` (`#84`–`#90`, mediana `+7,65h`, máx `+8,96h`, `0` slots perdidos, `0` warnings).

---

## 15. Mecanismos de Prevenção e Correção Existentes
- **Mecânicos (excelentes):** `test-coverage.yml`, `test-db-coverage.yml`, `e2e.yml`, `load-tests.yml`, `agent-docs-contract.test.js` (`8/8`), `css-tokens.test.js` (`23/23`), `jest-config.test.js` (`4/4`), `bench-ground-truth.test.js` (`16/16`), `schema-sources.test.js` (`8/8`), `check-db-suites-ran.js`, `check-jest-console-noise.js`, `mp:preflight`.
- **Normativos (eficazes, com pontos cegos mapeados nesta semana):** `AGENTS.md`, `*_append.md` e `§8`/`§9` das arquiteturas. **Pontos cegos principais:** nenhum gate automático verifica (a) se novos ADRs/planos com âncoras de bench entraram em `scripts/bench/copia.js` (`OC-51`), (b) se mocks em consumidores ocultam contratos reais (`OC-58`), (c) se fixtures de `*.db.test.js` compartilham estado mutável (`OC-52`) ou (d) se relatórios locais editados por auditorias agendadas foram commitados antes de serem descartados (`OC-54`).

### Avaliação da Qualidade do Fluxo nos 10 Critérios (§5)

| Critério | Avaliação | Fundamentação em Evidências da Janela |
|---|---|---|
| **Organização** | **Muito Alto** | `5` papéis OpenCode em operação plena pós-`ADR-0068`, `3` ADRs indexados e `15` planos estruturados; ressalva para proliferação de planos encadeados (`OC-56`). |
| **Clareza** | **Bom com ressalva** | Regras vigentes claras e funcionais; porém `L95` (`1.700` chars) e `L38` (`1.590` chars) em `AGENTS.md` estão excessivamente densas (`OC-53`). |
| **Consistência** | **Alto** | `ADR-0069`/`0070` sincronizaram Público ↔ Privado no mesmo commit; apenas `82ae7ccf` omitiu `ARQUITETURA_SITE_PUBLICO.md` (`OC-57`). |
| **Eficiência** | **Bom com ressalva** | `0` micro-commits pós-CI de Run IDs (forte melhora!); ainda há `7` `docs-only` (`4` seguidos em `26/12`) e `15` planos encadeados (`OC-56`). |
| **Precisão** | **Muito Alto** | Confrontos refutaram premissas incorretas (`Object.prototype`, `H1` do `checkout.cy.js`, `onBeforeClose`, `parseImages`); ressalva para gotcha falso `DOCKER_DOWN` (`OC-52`). |
| **Prevenção** | **Alto** | `15/15` suítes de higiene/canário e `6/6` gates estáticos verdes; lacunas em `copia.js` (`OC-51`) e mocks divergentes (`OC-58`). |
| **Confiabilidade** | **Muito Alto** | `84/85` CI `success` (`0` ativas), `2.930/2.930` testes (`98,41%` L/S), `127` testes DB em `19/19` tabelas e homologação MP `95/100`. |
| **Continuidade** | **Atenção** | `0` warnings no `_lint/report.md` e `0` handoffs abertos agora, mas `88` sessões/`50/50` `ended: false`, `35` auto-handoffs (`OC-55`) e perda das `4` auditorias de `28/12` (`OC-54`). |
| **Documentação** | **Atenção (alerta de teto)** | `PRIVADO` em `43.744/46.080` B (`L28` `844/850` chars), `PUBLICO` em `43.594/46.080` B (`+4.913` B/14d) e `AGENTS.md` em `103/105` linhas (`OC-53`). |
| **Manutenção** | **Bom** | Estrutura saudável que comporta ajustes cirúrgicos sem reestruturação; exige compactação imediata para não travar entregas futuras. |

---

## 16. Oportunidades de Melhoria Identificadas (`OP-42` a `OP-47`)

### OP-42
- **Identificação única:** `OP-42`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** `docs/ARQUITETURA_SITE_PRIVADO.md` atingiu `43.744 / 46.080` B formatados (`2.336` B de folga) e `L28` atingiu **`844 / 850` chars** (`6` chars de folga).
- **Evidências encontradas:** medição direta em `01/01/2027` via lógica exata de `agent-docs-contract.test.js`; `L28` duplica integralmente as `3` famílias de estado desabilitado já definidas em `ARQUITETURA_SITE_PUBLICO.md` §1.1 `L31` e `design-system/MASTER.md:37`; `§8` consome `5.464` B com `25/25` itens encerrados e `L140` (`782` chars) repete links de ADRs.
- **Origem ou causa identificada:** adições incrementais de `a716bd95`, `54f358cf` e `1f30460f` sem compactação/desduplicação simultânea.
- **Consequências atuais ou potenciais:** qualquer adição `>= 7` chars em `L28` quebrará `agent-docs-contract.test.js` no CI; margem total de bytes pode se esgotar em `1`–`2` ciclos.
- **Melhoria recomendada:** substituir em `L28` a repetição textual das `3` famílias por ponteiro conciso para `ARQUITETURA_SITE_PUBLICO.md` §1.1 e `MASTER.md:37` (mantendo apenas o que é específico do painel — variantes de paginação/formulário e foco duplo azul), e enxugar descrições históricas já fechadas em `§4.8` (`L140`) e `§8` preservando os IDs `1`–`25` e todas as âncoras travadas por `agent-docs-contract.test.js`. Meta: `≤ 41.500` B formatados e `maxLine ≤ 760` chars.
- **Arquivo ou procedimento envolvido:** [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) (`§1.1 L28`, `§4.8 L140`, `§8`).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** risco imediato de falha no gate automático `agent-docs-contract.test.js` (`6` chars restantes em `L28`).

### OP-43
- **Identificação única:** `OP-43`
- **Categoria:** Documentação
- **Descrição do problema ou oportunidade:** `docs/ARQUITETURA_SITE_PUBLICO.md` atingiu `43.594 / 46.080` B formatados (`+4.913` B em `14` dias, `2.486` B de folga, `L127` `804/850` chars) e não reflete as garantias de `82ae7ccf` (`27/12/2026`).
- **Evidências encontradas:** medição direta em `01/01/2027`; `§3` concentra `15.022` B e `§7` concentra `6.645` B com `27/28` itens encerrados/obsoletos; ausência de menção a `resolveValidCheckoutProductId` (`pages/checkout/[id].js`), rejeição de colchetes em `utils/resolve-next.js`, `ALLOWED_DEV_ORIGINS` (`next.config.js`, dev-only) e ao marco `95/100` (`homologationApprove: true`, Pedido #49) no `§7` item `25`.
- **Origem ou causa identificada:** crescimento cumulativo sem poda de links/redações redundantes e atualização de `82ae7ccf` restrita a `melhoria_mercadopago.md`/`PROJECT_*.md`.
- **Consequências atuais ou potenciais:** esgotamento do teto de `46.080` B em `1`–`2` ciclos e pequena defasagem documental no fluxo de `/checkout/[id]`.
- **Melhoria recomendada:** compactar listas redundantes em `§3.5` e linhas históricas já encerradas em `§7` (preservando os `28` itens, todos os contratos travados por `agent-docs-contract.test.js` e `§8`), e inserir de forma enxuta as garantias de `82ae7ccf` e o marco `95/100` no `§7` item `25`, atualizando `Última atualização`. Meta: `≤ 41.500` B formatados e `maxLine ≤ 780` chars.
- **Arquivo ou procedimento envolvido:** [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) (`§3.5`, `§7`, cabeçalho `L5`).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** evita estouro iminente do limite de leitura única (`46.080` B) e mantém o contrato de checkout fiel ao código real.

### OP-44
- **Identificação única:** `OP-44`
- **Categoria:** Prevenção de erros
- **Descrição do problema ou oportunidade:** falta gatilho normativo em `AGENTS.md` §0.3.6 exigindo atualizar `ARQUIVOS_FORA_COMUNS` (`scripts/bench/copia.js`) sempre que um novo ADR ou plano registrar âncoras/respostas de bench, bem como ponteiro ao isolamento de `default/bench`.
- **Evidências encontradas:** [`ADR-0068`](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md) (`38/38`, `permissions.js:55-58`, `headers.md`, `405`, `proxy.js`) e [`PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md`](PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md) (`lib/api/permissions.js:30-42,55-57,68`, `19 arquivos`, `gabarito-designer.md`) não constam em `scripts/bench/copia.js:65-76`.
- **Origem ou causa identificada:** `AGENTS.md` §0.3.6 cobre `models:check` e `conferir-fixer.js`, mas não o ciclo de criação de docs que contêm respostas do bench.
- **Consequências atuais ou potenciais:** contaminação silenciosa de futuras baterias em cópia isolada (`rg`/leitura direta de `ADR-0068` ou do plano).
- **Melhoria recomendada:** acrescentar frase inline compacta em `AGENTS.md` §0.3.6 (`0` linhas novas) instruindo incluir em `ARQUIVOS_FORA_COMUNS` (`scripts/bench/copia.js`) todo novo ADR/plano que exponha respostas ou âncoras de bench e apontando para `scripts/bench/orchestrator/LEIA-ME.md` sobre `default/bench` (correção em `copia.js` separada em `§24 #2`).
- **Arquivo ou procedimento envolvido:** [`AGENTS.md`](../AGENTS.md) (`§0.3.6`, `L38`).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** protege diretamente a validade científica das futuras auditorias de modelos FREE (`ADR-0008`/`ADR-0068`).

### OP-45
- **Identificação única:** `OP-45`
- **Categoria:** Correções e validações
- **Descrição do problema ou oportunidade:** reforçar prevenção contra (a) fixtures acopladas em `*.db.test.js` sob `DOCKER_DOWN`, (b) mocks de consumidores que mascaram contratos reais de produtores e (c) gotchas auto-gerados (`auto_improve`) com causalidade incorreta.
- **Evidências encontradas:** falha `Run #302` (`54f358cf`, `OC-52`), gotcha incorreto `gotchas/test-db-fixtures-docker-down.md`, `ProductCard.test.js:8-14` mascarando `parseImages` (`lib/api/utils.js`) e `mercadopago.test.js:1368-1369` mascarando `REQ-MP-11` (`OC-58`).
- **Origem ou causa identificada:** ausência dessas diretrizes explícitas em `AGENTS.md` §7.1 e §3 L63.
- **Consequências atuais ou potenciais:** regressões evitáveis no CI DB, falsa sensação de cobertura em módulos utilitários/domínio e diagnóstico enviesado por memória.
- **Melhoria recomendada:** em edição inline (`0` linhas novas): em `AGENTS.md` §7.1, exigir casos isolados em `*.db.test.js` (sem compartilhar estoque/linhas mutáveis entre testes) e alertar para não usar mocks divergentes do retorno real do produtor; em `AGENTS.md` §3 L63, reforçar explicitamente que gotchas `auto_improve` também são evidência não confiável e devem ser validados/corrigidos quando contradisserem logs ou CI.
- **Arquivo ou procedimento envolvido:** [`AGENTS.md`](../AGENTS.md) (`§3 L63` e `§7.1 L95`).
- **Prioridade sugerida:** **Alta**
- **Justificativa da prioridade:** ataca a causa raiz da única falha de CI da semana e das duas principais descobertas de mascaramento por mock.

### OP-46
- **Identificação única:** `OP-46`
- **Categoria:** Eficiência e organização
- **Descrição do problema ou oportunidade:** reduzir proliferação de arquivos `docs/PLANO_ACAO_*.md` em rodadas encadeadas do mesmo módulo e micro-commits `DOCS -` consecutivos de revisão.
- **Evidências encontradas:** `15` novos `docs/PLANO_ACAO_*.md` (`385,5 KB` / `5.189` linhas) em `7` dias (incluindo `4` só para `Grid.js`, `5` para pendências UI e `2` para `Alert.js`), `4` commits `DOCS -` seguidos em `26/12` (`86ed19ad`..`9feb4a15`) e mensagem `39c027da` imprecisa para `46` arquivos (`OC-56`).
- **Origem ou causa identificada:** cada rodada incremental cria um novo arquivo de plano e commita ajustes menores de revisão separadamente.
- **Consequências atuais ou potenciais:** fragmentação da trilha documental, aumento de leitura necessária para contexto e runs extras de CI (`7` commits `docs-only`).
- **Melhoria recomendada:** acrescentar frase compacta inline em `AGENTS.md` §0.2.5 / §7.6 (`0` linhas novas) recomendando consolidar iterações sequenciais do mesmo módulo em um único `docs/PLANO_ACAO_<tema>.md` (seções datadas) e agrupar ajustes documentais de revisão no mesmo commit antes de abrir novo push, com mensagem refletindo o escopo real.
- **Arquivo ou procedimento envolvido:** [`AGENTS.md`](../AGENTS.md) (`§0.2.5 L28` e `§7.6 L100`).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** melhora legibilidade, tempo de contexto e eficiência de CI sem risco funcional imediato.

### OP-47
- **Identificação única:** `OP-47`
- **Categoria:** Rotinas e processos
- **Descrição do problema ou oportunidade:** proteger alterações locais produzidas por auditorias agendadas (`docs/melhoria_*.md`, `docs/retorno_da_semana.md`) e aliviar a densidade extrema das linhas `L38` (`1.590` chars) e `L95` (`1.700` chars) de `AGENTS.md` sem estourar `105` linhas próprias.
- **Evidências encontradas:** descarte local em `29/12 10:55 BRT` das `4` auditorias de `28/12` (`5d8fd176`..`01666dbd`, `OC-54`); `AGENTS.md` em `103/105` linhas próprias com `L38` e `L95` superdensas (`OC-53`).
- **Origem ou causa identificada:** `AGENTS.md` §0.3.5 restringe o alerta de árvore suja a "novo ADR"; adições sucessivas dos Ciclos 6 e 7 foram compactadas nas mesmas linhas.
- **Consequências atuais ou potenciais:** perda silenciosa de ciclos semanais de auditoria e dificuldade de leitura/edição futura em `AGENTS.md` sem risco de ultrapassar `105` linhas.
- **Melhoria recomendada:** em `AGENTS.md` §0.3.5 (`L37`, inline), estender o cuidado com árvore suja aos relatórios vivos pendentes de auditorias automáticas (`docs/melhoria_*.md`, `docs/retorno_da_semana.md`); em `L38` e `L95`, reescrever frases redundantes reduzindo ≥ `15%` de chars em cada linha (mantendo `100%` dos tokens exigidos por `agent-docs-contract.test.js` e total `≤ 103/105` linhas próprias).
- **Arquivo ou procedimento envolvido:** [`AGENTS.md`](../AGENTS.md) (`§0.3.5 L37`, `§0.3.6 L38`, `§7.1 L95`).
- **Prioridade sugerida:** **Média**
- **Justificativa da prioridade:** previne perda de histórico de auditorias e melhora manutenibilidade do arquivo normativo principal.

---

## 17. Quantidade de Ocorrências e Oportunidades por Categoria

| Categoria | Qtd. Ocorrências | IDs de Ocorrências | Qtd. Oportunidades | IDs e Prioridade |
|---|---|---|---|---|
| 1. Instruções e orientações | 0 | — | 0 | *(regras de escrita inline cobertas em `OP-44`–`OP-47`)* |
| 2. Rotinas e processos | 1 | `OC-54` | 1 | `OP-47` (Média) |
| 3. Identificação e investigação | 0 | — | 0 | — |
| 4. Prevenção de erros | 2 | `OC-51`, `OC-55` | 1 | `OP-44` (Alta) |
| 5. Correções e validações | 2 | `OC-52`, `OC-58` | 1 | `OP-45` (Alta) |
| 6. Integração entre agentes | 0 | — | 0 | *(operou muito bem pós-`ADR-0068`)* |
| 7. Documentação | 2 | `OC-53`, `OC-57` | 2 | `OP-42` (Alta), `OP-43` (Alta) |
| 8. Eficiência e organização | 1 | `OC-56` | 1 | `OP-46` (Média) |
| 9. Confiabilidade e segurança | 0 | — | 0 | *(`OP-38`/`§6` cumpridos integralmente)* |
| 10. Outras oportunidades (ambiente/externas) | 1 | `OC-59` | 0 | *(acompanhadas em `§24`)* |
| **Total** | **9** | **`OC-51` a `OC-59`** | **6** | **`OP-42` a `OP-47`** |

- **Distribuição das `9` ocorrências por origem:** `6` novas internas (`OC-51`, `OC-52`, `OC-54`, `OC-56`, `OC-57`, `OC-58`), `2` recorrências agravadas/evoluídas (`OC-53`, `OC-55`), `1` ambiental/externa (`OC-59`).
- **Distribuição das `6` oportunidades por prioridade:**
  - **Crítica:** `0`
  - **Alta:** `4` (`OP-42`, `OP-43`, `OP-44`, `OP-45`)
  - **Média:** `2` (`OP-46`, `OP-47`)
  - **Baixa:** `0`

---

## 18. Conclusão Geral
1. **Como está funcionando o fluxo:** em seu melhor patamar de qualidade técnica e engenharia até hoje — **`84/85` CI `success` (`98,82%`, `0` falhas ativas)**, **`2.930/2.930` testes (`98,41%` L/S | `91,01%` B | `97,93%` F)**, **`15/15` suítes DB (`127` testes, `19/19` tabelas)**, homologação Sandbox Mercado Pago aprovada em **`95/100`** e virada estrutural comprovada na delegação sequencial do OpenCode pós-[ADR-0068](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md).
2. **O que deve ser preservado:** a nova matriz FREE do `ADR-0068`, a delegação sequencial `5` papéis, `OP-30`–`OP-41`, `PR-05`, `§6` (`mercadopago-mcp-server`), os gates mecânicos do CI/higiene/canário, o formato oficial de ADRs e as proteções `§8` (Público) e `§9` (Privado).
3. **Principais dificuldades dos últimos 7 dias:** pressão crítica de espaço nos `3` docs de referência (`PRIVADO` `L28` com `6` chars de margem; `PUBLICO` `+4.913` B em `14` dias; `AGENTS.md` `103/105`), exposição de âncoras de bench em `ADR-0068`/`PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md` fora de `copia.js`, falha `Run #302` por fixture acoplada seguida de gotcha falso do `auto_improve`, perda das `4` auditorias de `28/12`, enxurrada de sessões/auto-handoffs `ai-memory` e proliferação de `15` `PLANO_ACAO_*.md`.
4. **Ocorrências mais relevantes:** `OC-53` (risco imediato de quebra em `agent-docs-contract.test.js`), `OC-51` (vazamento potencial de respostas do bench), `OC-52` (única quebra de CI + gotcha falso) e `OC-54` (descarte de `4` auditorias semanais).
5. **Problemas recorrentes:** erosão de folga em `ARQUITETURA_*.md` (`OC-47` → `OC-53`) e ruído de sessões `ended: false`/auto-handoffs no `ai-memory` (`OC-39` → `OC-46` → `OC-55`).
6. **O que poderia ter sido evitado:** `Run #302` (`OC-52`), `L28` a `6` chars do teto (`OC-53`), ausência de `ADR-0068`/plano em `copia.js` (`OC-51`) e omissão menor de `82ae7ccf` em `ARQUITETURA_SITE_PUBLICO.md` (`OC-57`).
7. **Instruções a aprimorar:** `§0.2.5`, `§0.3.5`, `§0.3.6`, `§3`, `§7.1` e `§7.6` de `AGENTS.md`, `§1.1`/`§4.8`/`§8` de `ARQUITETURA_SITE_PRIVADO.md` e `§3.5`/`§7` de `ARQUITETURA_SITE_PUBLICO.md`.
8. **Distribuição de responsabilidades:** equilibrada e claramente funcional após `ADR-0068`; OpenCode conduziu `22` entregas de UI/testes/bench e Antigravity conduziu `7` entregas de MP/CI/auditoria sem conflitos de papel.
9. **Duplicações ou má organização:** duplicação literal de estado desabilitado entre `PRIVADO` `L28` e `PUBLICO` `L31`, histórico encerrado excessivo em `§7`/`§8` e proliferação de planos encadeados (`15` arquivos).
10. **Melhorias mais importantes:** `OP-42` (desarmar `L28` e recuperar folga no Privado), `OP-43` (compactar Público e sincronizar `82ae7ccf`), `OP-44` (gatilho `copia.js` em `AGENTS.md`) e `OP-45` (fixtures DB isoladas, mocks reais e validação de gotchas `auto_improve`).
11. **Alterações realmente necessárias:** apenas as `6` propostas cirúrgicas (`OP-42`–`OP-47`); `OC-55` (config `.ai-memory.toml`) e `OC-59` (ambiente/OAuth) ficam corretamente em `§24`.
12. **Melhor caminho sem regressão:** **não reestruturar** nenhum dos `3` arquivos; desduplicar/compactar primeiro as duas arquiteturas e aplicar `OP-44`–`OP-47` inline em `AGENTS.md` mantendo **`≤ 103/105` linhas próprias** e `agent-docs-contract.test.js` `8/8`.

---

## 19. Plano de Ação por Arquivo

### 19.1 Objetivo das Melhorias (§8.1)
Restaurar folga confortável de bytes e comprimento de linha nos `3` documentos de referência (`OC-53`), fechar lacunas de isolamento de bench (`OC-51`), elevar a confiabilidade de fixtures DB, mocks e gotchas `auto_improve` (`OC-52`, `OC-58`), proteger auditorias agendadas (`OC-54`), conter fragmentação de planos (`OC-56`) e sincronizar `82ae7ccf` no documento público (`OC-57`).

### 19.2 Escopo Exato — Incluído × Intacto (§8.2)
- **No escopo (para implementação futura após aprovação):** apenas os trechos delimitados de `docs/ARQUITETURA_SITE_PRIVADO.md` (`§1.1 L28`, `§4.8 L140`, `§8`), `docs/ARQUITETURA_SITE_PUBLICO.md` (`§3.5`, `§7`, `L5`) e `AGENTS.md` (`§0.2.5`, `§0.3.5`, `§0.3.6`, `§3 L63`, `§7.1`, `§7.6`).
- **Fora do escopo (permanecem intactos):** código-fonte, testes, workflows, scripts (`scripts/bench/copia.js` tratado à parte em `§24 #2`), `.ai-memory.toml`, `.opencode/`, `opencode.jsonc`, `design-system/`, `docs/adr/`, `CHANGELOG.md`, blocos gerenciados de `AGENTS.md` e proteções `§8` (Público) / `§9` (Privado).

### 19.3 Arquivos Envolvidos e Justificativa (§8.3)

| Arquivo | Propostas | Por que alterar (na etapa futura) | Preservar intacto |
|---|---|---|---|
| [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) | `OP-42` | Desarmar `L28` (`844/850` chars) removendo duplicação de `§1.1` e compactar `§4.8`/`§8` (`43.744 → ≤ 41.500` B). | `§2`–`§4.7`, `§5`–`§7`, `§9`, `11/11` permissões, IDs `1`–`25` em `§8` e tokens travados em `agent-docs-contract.test.js`. |
| [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) | `OP-43` | Compactar `§3.5`/`§7` (`43.594 → ≤ 41.500` B, `L127 ≤ 750` chars) e sincronizar `82ae7ccf` + marco `95/100`. | `§1`–`§3.4`, `§4`–`§6`, `§8`, `5` abas, `6/6` `cache: 'no-cache'`, IDs `1`–`28` em `§7` e tokens travados. |
| [`AGENTS.md`](../AGENTS.md) | `OP-44`, `OP-45`, `OP-46`, `OP-47` | Gatilho `copia.js`, fixtures DB/mocks/gotchas `auto_improve`, consolidação de `PLANO_ACAO_*.md`, proteção de relatórios agendados e descompressão de `L38`/`L95`. | `3` blocos gerenciados byte a byte, `§0.1`, `§1`, `§2`, `§4`, `§5`, `§6`, `§7.2`–`§7.5`, `§7.7`–`§7.9`, `0` pins `ai-memory` e `≤ 103/105` linhas próprias. |

*Todos os demais arquivos do repositório não possuem proposta de alteração e deverão permanecer rigorosamente inalterados.*

### 19.4 Diagnóstico Separado por Arquivo (§8.4)
- **`docs/ARQUITETURA_SITE_PRIVADO.md`:** funcionalmente fiel ao código pós-`ADR-0070`, mas em estado de alerta estrutural (`L28` `844/850` chars e `43.744/46.080` B).
- **`docs/ARQUITETURA_SITE_PUBLICO.md`:** fiel a `ADR-0069`/`0070`, mas com pressão severa de bytes (`43.594/46.080` B, `+4.913` B em `14`d) e omissão menor de `82ae7ccf`.
- **`AGENTS.md`:** maduro e eficaz (`103/105` linhas próprias), precisando apenas de `4` ajustes inline cirúrgicos e alívio de densidade em `L38`/`L95`.

### 19.5 Alterações Propostas Detalhadas (§8.5)

1. **`OP-42` — `docs/ARQUITETURA_SITE_PRIVADO.md`, `§1.1 L28`, `§4.8 L140` e `§8`:**
   - *Como está:* `L28` (`844` chars) repete por extenso as `3` famílias de estado desabilitado já canônicas em `ARQUITETURA_SITE_PUBLICO.md` §1.1 `L31` e `MASTER.md:37`; `L140` (`782` chars) lista `5` links longos de ADRs; `§8` (`5.464` B) mantém prose extensa de `25` itens encerrados.
   - *Problema:* `6` chars de folga em `L28` e apenas `2.336` B livres no arquivo inteiro.
   - *O que melhorar:* em `L28`, trocar a enumeração repetida das `3` famílias por `"estado desabilitado de componente inativo segue as 3 famílias em ARQUITETURA_SITE_PUBLICO.md §1.1 / MASTER.md:37 (mais variantes de paginação/formulário em --opacity-60 + cursor: not-allowed)"`, mantendo `--color-text-primary`/`--color-text-secondary`/`--color-text-tertiary` e foco duplo azul; em `L140`, trocar links redundantes por IDs curtos (`ADR-0037`..`0070` preservando `ADR-0064`/`0066`/`0069`/`0070`); em `§8`, compactar textos longos preservando IDs `1`–`25`, datas e status.
   - *Comportamento esperado:* `≤ 41.500` B formatados, `maxLine ≤ 760` chars e `0` duplicação desnecessária com o documento público.
2. **`OP-43` — `docs/ARQUITETURA_SITE_PUBLICO.md`, `§3.5`, `§7` e `L5`:**
   - *Como está:* `43.594/46.080` B formatados (`L127` `804` chars); `§3.5` não menciona `resolveValidCheckoutProductId`, rejeição de colchetes em `utils/resolve-next.js` nem `ALLOWED_DEV_ORIGINS`; `§7` item `25` encerra em `26/11`.
   - *Problema:* proximidade do limite de `46.080` B e omissão de `82ae7ccf`.
   - *O que melhorar:* enxugar descrições e links repetidos em `§3.5` (quebrando `L127` em subitens se necessário) e compactar os `27` itens encerrados/obsoletos em `§7` (mantendo `1`–`28` e referências `ADR-*`); incluir frase concisa em `§3.5` sobre `id` inteiro positivo em `/checkout/[id]`, bloqueio de `[`/`]`/`%5B`/`%5D` em `utils/resolve-next.js` e `ALLOWED_DEV_ORIGINS` (dev/túnel HTTPS fail-closed); atualizar `§7` item `25` com `95/100` (`homologationApprove: true`, Pedido #49) e `Última atualização`.
   - *Comportamento esperado:* `≤ 41.500` B formatados, `maxLine ≤ 780` chars e contrato público `100%` alinhado ao `HEAD`.
3. **`OP-44` — `AGENTS.md`, `§0.3.6` (`L38`, inline, `0` linhas novas):**
   - *Como está:* `L38` (`1.590` chars) cobre `models:check`, `/var/tmp` e `conferir-fixer.js`/`arvore.js`/`--saida`.
   - *Problema:* não obriga adicionar novos ADRs/planos com respostas de bench a `scripts/bench/copia.js`.
   - *O que melhorar:* ao compactar `L38` (`OP-47`), incluir: `"Todo novo ADR/plano com âncoras ou respostas de bench deve entrar em ARQUIVOS_FORA_COMUNS (scripts/bench/copia.js); limpeza/isolamento de default/bench em scripts/bench/orchestrator/LEIA-ME.md."`
   - *Comportamento esperado:* nenhum novo ADR/plano vaza resposta em futuras cópias de bench.
4. **`OP-45` — `AGENTS.md`, `§3` (`L63`) e `§7.1` (`L95`, inline, `0` linhas novas):**
   - *Como está:* `L63` trata genericamente memória recuperada como evidência não confiável; `L95` (`1.700` chars) cobre `jsdom` × `*.db.test.js` e thresholds.
   - *Problema:* ausência de alerta explícito sobre gotchas `auto_improve`, fixtures compartilhadas em `*.db.test.js` e mocks divergentes do produtor.
   - *O que melhorar:* em `L63`, explicitar `"(inclusive gotchas auto_improve — valide contra logs/CI antes de confiar)"`; em `L95`, ao condensar `L95` (`OP-47`), inserir: `"em *.db.test.js isole fixtures/estoque entre testes (evite acoplamento sob DOCKER_DOWN); não mascare contratos reais com mocks divergentes do produtor."`
   - *Comportamento esperado:* menos falhas de CI DB por fixture compartilhada e menos cobertura aparente enganosa.
5. **`OP-46` — `AGENTS.md`, `§0.2.5` (`L28`) e `§7.6` (`L100`, inline, `0` linhas novas):**
   - *Como está:* `§0.2.5` e `§7.6` cobrem contratos de docs e proibição de micro-commit pós-CI, mas não mencionam consolidação de `docs/PLANO_ACAO_*.md`.
   - *Problema:* `15` arquivos `PLANO_ACAO_*.md` (`385,5 KB`) em `7` dias e `4` commits `DOCS -` consecutivos.
   - *O que melhorar:* em `§0.2.5`, adicionar `"em rodadas encadeadas do mesmo módulo, consolide seções datadas em um único docs/PLANO_ACAO_<tema>.md"`; em `§7.6`, adicionar `"agrupe ajustes documentais de revisão no mesmo commit com mensagem fiel ao escopo."`
   - *Comportamento esperado:* menor fragmentação documental e histórico Git mais limpo.
6. **`OP-47` — `AGENTS.md`, `§0.3.5` (`L37`), `§0.3.6` (`L38`) e `§7.1` (`L95`, inline, `0` linhas novas):**
   - *Como está:* `L37` cita apenas `"não empilhe novo ADR sobre árvore suja de outro agente"`; `L38` (`1.590` chars) e `L95` (`1.700` chars) concentram prosa repetida.
   - *Problema:* `4` auditorias agendadas descartadas em `29/12` (`OC-54`) e alta densidade textual nas duas maiores linhas de `AGENTS.md`.
   - *O que melhorar:* em `L37`, ampliar para `"não empilhe novo ADR nem descarte relatórios pendentes de auditorias automáticas (docs/melhoria_*.md, retorno_da_semana.md) sobre árvore suja sem reconciliar/commitar"`; reescrever `L38` e `L95` eliminando repetições verbais (alvo: redução ≥ `15%` de chars em cada linha, preservando integralmente todos os tokens exigidos por `agent-docs-contract.test.js`).
   - *Comportamento esperado:* preservação de ciclos agendados e `AGENTS.md` mais legível e sustentável em `≤ 103/105` linhas próprias.

### 19.6 Itens que NÃO Devem ser Modificados (§8.10)
- **`AGENTS.md`:** os `3` blocos gerenciados (`<!-- ai-memory:start/end -->`, `<!-- BEGIN/END:nextjs-agent-rules -->`, `<!-- BEGIN/END:nextjs-agent-upgrade -->`), `§0.1`, `§1`, `§2`, `§4`, `§5`, `§6`, `§7.2`–`§7.5`, `§7.7`–`§7.9`, ausência de pin numérico `ai-memory` e todos os tokens travados por [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`8/8`).
- **`docs/ARQUITETURA_SITE_PUBLICO.md`:** `§8` (regras de proteção), ordem e rótulos das `5` abas, `"Dicas do Dia"`, `"Em Desenvolvimento"`, separação Modalidade A × B, `6/6` consumidores `cache: 'no-cache'`, IDs `1`–`28` de `§7` e contratos travados no teste.
- **`docs/ARQUITETURA_SITE_PRIVADO.md`:** `§9` (regras de proteção), navegação lateral esquerda recolhível, `11/11` permissões, proteção do `admin`, separação Gestão de Produtos × Gestão de Vendas, IDs `1`–`25` de `§8` e contratos travados no teste.
- **Todo o restante do repositório:** código-fonte, testes, workflows, scripts, `.ai-memory.toml`, `.opencode/`, `opencode.jsonc`, `design-system/`, `docs/adr/` e `CHANGELOG.md`.

---

## 20. Dependências, Impactos e Riscos (§8.6 e §8.7)
- **Dependências:** `OP-42` e `OP-43` são independentes entre si, porém devem ser revisadas juntas para manter simetria `§1.1` (ponteiro de desabilitados) e `§3.5` ↔ `§4.8`; `OP-44`–`OP-47` editam `AGENTS.md` e devem ser aplicadas em lote único para manter `≤ 103/105` linhas próprias. Nenhum item depende de alteração de código, teste ou workflow.
- **Impactos Avaliados:**
  - *OpenCode:* evita vazamentos futuros de bench (`OP-44`), reduz proliferação de `PLANO_ACAO_*.md` (`OP-46`) e mantém `L28`/`L127` longe do bloqueio no CI (`OP-42`/`OP-43`).
  - *Antigravity:* previne fixtures acopladas em `*.db.test.js` (`OP-45`), protege relatórios de auditorias agendadas (`OP-47`) e alinha `/checkout/[id]` no doc público (`OP-43`).
  - *Interpretação das instruções:* reduz ruído de linhas superdensas (`L38`, `L95`) e elimina duplicação de `§1.1` no Privado.
  - *Execução de rotinas e acionamento documental:* zero mudança na tabela `§0.1`; acionamento mais claro de `copia.js` e `LEIA-ME.md`.
  - *Manutenção futura:* recupera `~2.200` B no Privado e `~2.100` B no Público (totalizando `~4.500` B de folga em cada arquivo), estendendo a vida útil por múltiplos ciclos.
  - *Investigação, implementação e validação:* melhora qualidade de mocks/fixtures e evita diagnósticos enviesados por gotchas `auto_improve`.
- **Riscos e Cuidados:** (1) quebrar alguma asserção literal do `8/8` em `agent-docs-contract.test.js` ao compactar `L38`, `L95`, `L140`, `§3.5` ou `§7`/`§8` (mitigado rodando o teste imediatamente após cada arquivo); (2) ultrapassar `105` linhas próprias em `AGENTS.md` (`0` linhas novas líquidas permitidas); (3) alterar byte de bloco gerenciado; (4) introduzir pin numérico `ai-memory` vedado pelo regex anti-pin; (5) perder detalhe normativo indispensável ao desduplicar `PRIVADO` `L28` (manter ponteiro explícito para `PUBLICO` §1.1 e `MASTER.md:37`).

---

## 21. Sequência Recomendada de Implementação (§8.8)
1. **Etapa 1 — `docs/ARQUITETURA_SITE_PRIVADO.md` (`OP-42`):** desarmar primeiro o risco imediato `L28` (`844/850` chars) e compactar `§4.8`/`§8` até `≤ 41.500` B formatados.
2. **Etapa 2 — `docs/ARQUITETURA_SITE_PUBLICO.md` (`OP-43`):** compactar `§3.5`/`§7` até `≤ 41.500` B formatados e sincronizar `82ae7ccf` + marco `95/100` no `§7` item `25`.
3. **Etapa 3 — `AGENTS.md` (`OP-44` + `OP-45` + `OP-46` + `OP-47`):** aplicar em lote único inline (`0` linhas novas, mantendo `≤ 103/105` linhas próprias) e descomprimir `L38`/`L95`.
4. **Etapa 4 — Validação integral (`§22`):** rodar todos os gates e medições obrigatórias.
5. **Etapa 5 (separada, mediante autorização própria):** avaliar e executar os itens operacionais fora dos `3` docs listados em `§24`.

---

## 22. Critérios de Validação (§8.9)
Após autorização e futura implementação, aprovar somente quando **todos** os `7` critérios abaixo forem atendidos:
1. `npx jest tests/unit/tests-hygiene/agent-docs-contract.test.js --no-coverage` → **`8/8` aprovados**.
2. Medição direta dos `3` docs: `AGENTS.md` com **`≤ 103/105` linhas próprias** (`3` blocos gerenciados idênticos byte a byte ao `HEAD`, redução ≥ `15%` em `L38`/`L95`); `ARQUITETURA_SITE_PRIVADO.md` **`≤ 41.500` B formatados** e `maxLine ≤ 760`; `ARQUITETURA_SITE_PUBLICO.md` **`≤ 41.500` B formatados** e `maxLine ≤ 780`.
3. `npm run lint`, `npm run lint:chars` e `git diff --check` → **exit `0`**.
4. **`0` links relativos quebrados** nos `3` documentos alterados.
5. Conferência cruzada: `PRIVADO` `L28` sem duplicação textual das `3` famílias (com ponteiro correto para `PUBLICO` §1.1/`MASTER.md:37`) e `PUBLICO` `§3.5`/`§7 #25` refletindo `82ae7ccf` e marco `95/100`.
6. Verificação de preservação: `§8` (Público), `§9` (Privado), `11/11` permissões, `6/6` `cache: 'no-cache'`, IDs `1`–`25` (`§8` Privado) e `1`–`28` (`§7` Público), `0` pins numéricos `ai-memory`.
7. Escopo limpo: **`0` arquivos modificados fora dos `3` docs autorizados** (código, testes, workflows e configs intactos).

---

## 23. Revisão Final do Plano de Ação (§9)

| Verificação Obrigatória (§9) | Status | Conferência Aplicada |
|---|---|---|
| Todas as ocorrências relevantes dos últimos 7 dias consideradas? | OK | `30` commits, `85` runs CI, `88` sessões `ai-memory`, `3` ADRs, `15` planos e `4` auditorias descartadas cobertos (`OC-51`–`OC-59`). |
| Informações corretamente ligadas às evidências disponíveis? | OK | Símbolos, linhas, SHAs, métricas e falhas conferidos diretamente em Git, código, logs, snapshot CI e `ai-memory`. |
| Três arquivos principais analisados integralmente? | OK | Lidos por completo e medidos em bytes formatados, linhas próprias e maiores linhas. |
| Relações entre as documentações consideradas? | OK | `§10` analisou simetria `ADR-0069`/`0070`, duplicação `PRIVADO` `L28` × `PUBLICO` `L31`, `82ae7ccf` e elo `copia.js`. |
| Responsabilidades de OpenCode e Antigravity corretas? | OK | `§6`, `§11` e `§12` refletem matriz `ADR-0068`, `5` papéis slim, `mercadopago-mcp-server` e auditorias agendadas. |
| Problemas ou oportunidades omitidos? | OK | `OC-51`–`OC-59` e `OP-42`–`OP-47` cobrem todas as falhas internas; itens externos/config ficaram em `§24`. |
| Alguma proposta repete instrução já existente? | OK | Verificado contra `AGENTS.md` atual: nenhuma proposta duplica `OP-30`–`OP-41`; `OP-47` estende explicitamente regra existente de `§0.3.5`. |
| Alguma recomendação conflita com regras atuais? | OK | Todas preservam `§8`, `§9`, blocos gerenciados, ausência de pin `ai-memory` e asserções de `agent-docs-contract.test.js`. |
| Há melhorias desnecessárias ou sem justificativa? | OK | Todas as `6` propostas têm evidência concreta medida nesta janela; nenhuma reestruturação gratuita. |
| Riscos identificados? | OK | Margens `103/105`, `844/850`, `43.744/46.080`, `43.594/46.080`, blocos gerenciados e assertions literais listados em `§20`. |
| Sequência de implementação adequada? | OK | Risco imediato (`L28` Privado) → folga e sync Público → lote inline em `AGENTS.md` → validação → itens `§24`. |
| Critérios de validação objetivos e suficientes? | OK | `7` critérios mensuráveis com limites numéricos e comandos exatos (`§22`). |
| Plano detalhado o suficiente para execução futura? | OK | Especifica seção/linha, estado atual, problema, melhoria exata e resultado esperado para `OP-42`–`OP-47`. |

---

## 24. Pendências que Dependem de Análise ou Autorização Futura
1. **Implementação de `OP-42` a `OP-47` nos `3` documentos de referência — RESOLVIDO em `01/01/2027`:** aplicado integralmente em [`AGENTS.md`](../AGENTS.md), [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) e [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md), travado no `9º` caso de [`tests/unit/tests-hygiene/agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (detalhes em `§25`).
2. **Isolamento de bench fora dos `3` docs (`OC-51`) — RESOLVIDO em `01/01/2027`:** incluídos em `ARQUIVOS_FORA_COMUNS` de [`scripts/bench/copia.js`](../scripts/bench/copia.js) os `2` arquivos apontados ([`docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md`](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md) e [`docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md`](PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md)), os `4` vazadores da primeira varredura ([`docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md`](adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md), [`docs/melhoria_design.md`](melhoria_design.md), [`docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`](PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md) e [`docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`](PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md)) e mais `2` vazadores descobertos no confronto dedicado de `OP-42`–`OP-47` ([`docs/adr/0022-enable-frontend-checklist-remote-mcp.md`](adr/0022-enable-frontend-checklist-remote-mcp.md) e [`docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md`](PLANO_ACAO_PENDENCIAS_LATENTES_UI.md)), além de [`docs/PROJECT_raiz.md`](PROJECT_raiz.md) em `DOCS_DE_SUPERFICIE`, com cobertura dedicada em [`tests/unit/scripts/bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js) e registro em [`docs/PROJECT_scripts.md`](PROJECT_scripts.md) / [`docs/PROJECT_tests.md`](PROJECT_tests.md).
3. **Higiene e política do `ai-memory` (`OC-52`, `OC-55`) — RESOLVIDO em `01/01/2027`:** (a) **RESOLVIDO em `01/01/2027`** — `gotchas/test-db-fixtures-docker-down.md` reescrito com causalidade factual (`source_files` em `93e63307`), cancelados os `2` auto-handoffs obsoletos abertos (`01a2d08e-2b36-730f-8d97-0c4a2bc8f8ef` e `01a2d08a-e9f9-7742-9e21-48287efd6669`, confirmando `handoffs: []`) e atualizado `_lint/report.md` via `memory_lint` (`dry_run: false, no_llm: true`, **`0` warnings**); (b) **RESOLVIDO em `01/01/2027`** — ativado `drop_subagent_captures = "true"` em [`.ai-memory.toml`](../.ai-memory.toml), registrado Adendo `2027-01-01` no [`ADR-0035`](adr/0035-full-ai-memory-activation-with-optional-llm.md) e blindado no `10º` caso de [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (ver `§25.7`); (c) **RESOLVIDO em `01/01/2027`** — Opção A aplicada pelo dono para `info` #31 de `_lint/report.md`: página `_rules/auditoria-de-agentes-revisao-completa.md` removida via `memory_delete_page` (checkpoint `0658b43fa745c7bf55701f55376610b7f77dff83`, restaurável via `memory_restore_page`) e `_lint/report.md` atualizado via `memory_lint` (`dry_run: false, no_llm: true`, `54` achados `info`, `0` `rule_suggestion`, **`0` warnings**, `briefing.rules = []`, ver `§25.7`).
4. **Fluxo das `4` auditorias semanais agendadas do Antigravity (`OC-54`) — RESOLVIDO em `01/01/2027`:** definido o procedimento operacional via worktree isolado `.audit-worktree/<chave>` e branch local dedicada `audit/semanal-AAAA-MM-DD` (sem `git push`, mantendo `main` 100% intocada até revisão/integração manual pelo dono) pelo [`ADR-0071`](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md), CLI [`scripts/maintenance/weekly-audit-branch.js`](../scripts/maintenance/weekly-audit-branch.js) (`npm run audit:worktree` / `npm run audit:status`), norma inline em [`AGENTS.md`](../AGENTS.md) `§0.3.5`, exclusão uniforme de `.audit-worktree` nos `9` scanners/ignores, trava contratual (`11º` caso de [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js)) e atualização com backup SHA-256 das `6` automações agendadas em `~/.gemini/config/sidecars/` (`4` ativas + `2` desativadas mantidas desligadas — ver `§25.8` e [`PLANO_ACAO_AUDITORIAS_SEMANAIS_ANTIGRAVITY.md`](PLANO_ACAO_AUDITORIAS_SEMANAIS_ANTIGRAVITY.md)).
5. **Matriz `ADR-0068` e monitoramento `models:check` (`OC-38`, `OC-57`) — RESOLVIDO em `01/01/2027` (`5/5` primários com `--repeticoes 3` + `models:check:snapshot`; follow-up opcional da reserva `hy4` pós-cooldown `429` e do estreante `crux-alpha-free`):** executada rodada estatística `--repeticoes 3` nos `5/5` papéis primários (`15/15` válidas, `0` contaminações), endurecida trava dupla MCP+CLI no bench, adicionado `--saida`/`--turno 1|2`/mediana em `pontuar.js`, implantado monitoramento `npm run models:check:snapshot` (`logs/model-catalog-snapshot.json`, diff, paridade `opencode.jsonc`, alerta `hy4-flash-free`, `--from-snapshot` offline) e registrada contenção `429` na reserva `hy4` + entrada de `opencode/crux-alpha-free` (ver `§25.9` e [`PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md`](PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md)).
6. **Dívidas técnicas nomeadas no código da semana (fora dos `3` docs) — RESOLVIDO em `02/01/2027`:** ~~mock divergente de `parseImages` em `ProductCard.test.js:8-14`~~ (**RESOLVIDO em `01/01/2027`**); ~~pendências em `§8` de `Alert.js` (contraste `solid`, `<h5>`, restauração de foco, ícone duplicado, `rgba()`), política `...props` em `TextArea.js`, `Grid.js` (`A-1` PropTypes/displayName, `A-4` gaps em `rem`, `A-5` `Grid.Responsive`) e conveniência de manter `estrutura*.html` versionados em commits pequenos~~ (**RESOLVIDO em `02/01/2027`** — código, varredura horizontal `PR-05` nos irmãos `components/UI/` e `Stack.module.css`, testes em `100%` `Alert.js`/`Grid.js` e desversionamento de `estrutura*.html` com arquivos locais preservados; detalhes em [`PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md`](PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md), [`ADR-0072`](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md) e `§25.11`).
7. **Acompanhamentos externos herdados atualizados:** bateria Sandbox complementar Mercado Pago pós-`1f30460f` (PIX, boleto `id: 'boleto'`, débito/pré-pago, `shipping_cost > 0` + `picture_url` HTTPS) e virada produtiva HTTPS (`live_mode: true`, `npm run mp:preflight -- --webhook-url=https://<dominio>/api/webhooks/mercadopago --confirm-live-credentials --strict`); cadência k6 sob `ADR-0061`; Google Cloud Console/smoke prod `H4` e futura senha `H6`; app OAuth `ML_ACCESS_TOKEN` (`6h`); definição de `"Em Desenvolvimento"`; decisão sobre `axe-core`/`cypress-axe`; e checklist remoto [`DEPLOY_proxy_e_IP.md`](DEPLOY_proxy_e_IP.md) §8 (`5`–`12`). *(Encerrados e removidos desta lista: Design Ciclo 4 / hexes CSS-in-JS e `Upload npm Audit Report`.)*

---

## 25. Registro da Implementação, Confronto com Código/Testes e Avaliação Final — Ciclo 8 (01/01/2027)

Após a elaboração e revisão do Plano de Ação do Ciclo 8 (`§1`–`§24`), todas as **`9` ocorrências (`OC-51` a `OC-59`)** e **`6` oportunidades (`OP-42` a `OP-47`)** foram confrontadas diretamente com o repositório (`HEAD 93e63307`), as suítes de testes e o estado ao vivo do `ai-memory` (`workspace="pessoal"`, `project="caminhar"`), resultando na implementação completa do plano revisado, blindagem automatizada e validação integral pós-edição em `01/01/2027`.

### 25.1 Resumo do Tratamento das `9` Ocorrências (`OC-51` a `OC-59`)

| Ocorrência | Tipo | Situação no diagnóstico (§13) | Ação executada neste fechamento (`01/01/2027`) | Status final em `01/01/2027` |
|---|---|---|---|---|
| **OC-51** (`ADR-0068` e `PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md` fora de `copia.js`) | Nova interna | Âncoras de bench expostas na cópia | Incluídos os `2` arquivos e mais `4` vazadores descobertos na varredura horizontal (`ADR-0067`, `melhoria_design.md`, `PLANO_ACAO_PENDENCIAS_{REMANESCENTES,RESTANTES}_UI.md`) em `ARQUIVOS_FORA_COMUNS` de [`scripts/bench/copia.js`](../scripts/bench/copia.js), cobertos em [`bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js) e normatizados em [`AGENTS.md`](../AGENTS.md) §0.3.6 (`OP-44`) | **Resolvida e travada em testes** |
| **OC-52** (`Run #302` por fixture DB + gotcha falso `DOCKER_DOWN`) | Nova interna + `ai-memory` | Falha DB já corrigida em `97f55586`; gotcha falso ativo | Confirmado em `tests/global-setup.db.js:68-73` e `tests/helpers/db-test.js:15-18` que `DOCKER_DOWN` pula as suítes DB (não gera `Expected: X, Received: Y`); reescrito `gotchas/test-db-fixtures-docker-down.md` no `ai-memory` (`source_files` em `93e63307`) e reforçados [`AGENTS.md`](../AGENTS.md) §3 e §7.1 (`OP-45`) | **Resolvida na norma e na memória** |
| **OC-53** (Erosão aguda de folga em `PRIVADO`, `PUBLICO` e `AGENTS.md`) | Recorrência agravada (`OC-47`) | `PRIVADO` `43.744` B / `L28` `844` chars; `PUBLICO` `43.594` B; `AGENTS.md` `103/105` | Desduplicado `PRIVADO` §1.1 `L28`, encurtada `L31`, compactados `§4.8`/`§8` (`41.177` B, `maxLine 695`); compactados `PUBLICO` `§3.5`/`§5.1 L160`/`§7` (`40.472` B, `maxLine 774`); comprimidas `AGENTS.md` `L38` (`1.590 → 1.109` chars) e `L95` (`1.700 → 1.422` chars) mantendo `103/105` linhas próprias | **Resolvida com folga recuperada** |
| **OC-54** (Descarte local de `4` auditorias agendadas de `28/12`) | Nova interna | Sem commit e motivo `NÃO DETERMINADO` | Ampliada [`AGENTS.md`](../AGENTS.md) §0.3.5 (`OP-47` e procedimento `ADR-0071`), criado [`scripts/maintenance/weekly-audit-branch.js`](../scripts/maintenance/weekly-audit-branch.js), adicionados `9` pontos de exclusão de `.audit-worktree`, travado no `11º` caso de [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) e atualizadas todas as `6` automações agendadas com backup SHA-256 (ver `§25.8`) | **Resolvida integralmente (`ADR-0071`)** |
| **OC-55** (Sessões `ended: false` e `35` auto-handoffs no `ai-memory`) | Recorrência evoluída (`OC-46`) | `.ai-memory.toml` com `drop_subagent_captures = "false"` | Cancelados os `2` auto-handoffs obsoletos abertos, atualizado `_lint/report.md` (`0` warnings) e ativado `drop_subagent_captures = "true"` em [`.ai-memory.toml`](../.ai-memory.toml) ([Adendo `ADR-0035`](adr/0035-full-ai-memory-activation-with-optional-llm.md) + `10º` caso em [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js), ver `§25.7`) | **Resolvida (higiene + `drop_subagent_captures = "true"` em §25.7); limitação externa de `SessionEnd` monitorada** |
| **OC-56** (`15` `PLANO_ACAO_*.md` encadeados e `4` commits `DOCS -`) | Nova interna | Fragmentação documental e histórico | Incorporadas em [`AGENTS.md`](../AGENTS.md) §0.2.5 (consolidar seções datadas em um único `docs/PLANO_ACAO_<tema>.md`) e §7.6 (agrupar ajustes de revisão no mesmo commit com mensagem fiel ao escopo) (`OP-46`) | **Resolvida na norma** |
| **OC-57** (Omissão de `82ae7ccf` em `PUBLICO` e `n=1` em `ADR-0068`) | Nova interna | `PUBLICO` sem `82ae7ccf`/`95/100`; matriz `n=1` | Sincronizados `resolveValidCheckoutProductId`, `utils/resolve-next.js` (colchetes), `ALLOWED_DEV_ORIGINS`/`parseAllowedDevOrigins` (`§3.5`) e marco `95/100` (`homologationApprove: true`, Pedido #49 `ORDTST01MAWSZKCRSN8XAW90TBWCTJN3`, `§7 #25`) em [`ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) (`OP-43`); executada rodada complementar `--repeticoes 3` (`5/5` primários completos, `15/15` válidas) e implantado `npm run models:check:snapshot` (`§25.9`) | **Resolvida (`PUBLICO` + `--repeticoes 3` + `models:check:snapshot`; reserva `hy4` pós-`429` e `crux-alpha-free` em `§25.9`)** |
| **OC-58** (Mocks divergentes ocultando contratos reais) | Nova interna | `ProductCard.test.js` com mock `JSON.parse`; `REQ-MP-11` já fechado em `1f30460f` | Removido o mock divergente de `lib/api/utils` em [`ProductCard.test.js`](../tests/unit/components/Features/Products/ProductCard.test.js) (alinhado ao formato real `\n`, `19` casos, sem import `jest` ocioso) e normatizada proibição em [`AGENTS.md`](../AGENTS.md) §7.1 (`OP-45`) | **Resolvida e prevenida** |
| **OC-59** (Permissões/OAuth MP, Docker local parado e `models:check` `EXIT=2`) | Ambiental/externa | Limites do sandbox/host | Documentada como limitação ambiental sem contorno (`DOCKER=DOWN`, `models:check` `EXIT=2`, `0` chamadas a `mercadopago-mcp-server`); conferência remota do CI concluída em `02/01/2027` confirmando `3/3` workflows de `push` verdes (Lint, DB real e E2E) em `cdbcf553`, `d1ebac87` e toda a sequência até `HEAD c0c119fb` + `Load Tests (k6)` `#91` e snapshot `models:check:snapshot` `ok` (ver `§25.10`) | **Conferência CI encerrada (`02/01/2027`); limitações ambientais monitoradas (externa)** |

### 25.2 Execução do Plano de Ação (`OP-42` a `OP-47` + Ações Complementares)

| Item | Prioridade | Escopo executado | Resultado |
|---|---|---|---|
| **OP-42** | Alta | Desduplicação de `§1.1 L28`, encurtamento de `L31` e compactação de `§4.8`/`§8` em [`ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) (`41.177` B formatados, `maxLine 695`) | **Executada e validada** |
| **OP-43** | Alta | Compactação de `§3.5`/`§5.1 L160`/`§7` e sincronização de `82ae7ccf` + marco `95/100` em [`ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) (`40.472` B formatados, `maxLine 774`) | **Executada e validada** |
| **OP-44** | Alta | Gatilho `ARQUIVOS_FORA_COMUNS` (`scripts/bench/copia.js`) e ponteiro `default/bench` (`scripts/bench/orchestrator/LEIA-ME.md`) em [`AGENTS.md`](../AGENTS.md) §0.3.6 (`L38` reduzida em `30,25%`: `1.590 → 1.109` chars) | **Executada e validada** |
| **OP-45** | Alta | Alerta explícito sobre gotchas `auto_improve` em [`AGENTS.md`](../AGENTS.md) §3 (`L63`) + isolamento de fixtures em `*.db.test.js` (`DOCKER_DOWN`) e veto a mocks divergentes em §7.1 (`L95` reduzida em `16,35%`: `1.700 → 1.422` chars) | **Executada e validada** |
| **OP-46** | Média | Consolidação de `PLANO_ACAO_*.md` encadeados em [`AGENTS.md`](../AGENTS.md) §0.2.5 (`L28`) e agrupamento documental com mensagem fiel em §7.6 (`L100`) | **Executada e validada** |
| **OP-47** | Média | Proteção contra descarte de relatórios pendentes (`docs/melhoria_*.md`, `docs/retorno_da_semana.md`) em [`AGENTS.md`](../AGENTS.md) §0.3.5 (`L37`) e descompressão ≥ `15%` em `L38`/`L95` mantendo `103/105` linhas próprias | **Executada e validada** |
| **Complementares (`OC-51`, `OC-52`, `OC-55`, `OC-58`)** | Alta / Média | `+6` docs em `scripts/bench/copia.js` + `bench-copia.test.js`; remoção do mock divergente em `ProductCard.test.js` (`19` casos); `9º` caso em `agent-docs-contract.test.js`; saneamento `ai-memory` (gotcha `test-db-fixtures-docker-down.md`, `-2` auto-handoffs, `memory_lint` `0` warnings); reconciliação `PROJECT_scripts.md`, `PROJECT_tests.md` e `CHANGELOG.md` | **Executados e validados** |

### 25.3 Achados Extras e Nuances Descobertas no Confronto

1. **Mais `4` documentos vazadores de bench (`OC-51`):** além de `ADR-0068` e `PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md`, a varredura em `docs/` identificou [`adr/0067-...`](adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md), [`melhoria_design.md`](melhoria_design.md), [`PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`](PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md) e [`PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`](PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md) expondo âncoras exatas dos gabaritos — todos adicionados a `ARQUIVOS_FORA_COMUNS`.
2. **Linhas secundárias acima das metas de linha (`OC-53`):** além de `PRIVADO L28` (`844` chars) e `PUBLICO L127` (`804` chars), `PRIVADO L31` (`775` chars) e `PUBLICO L159` (`797` chars — `*Tabela e cookies:*`) excediam as metas de `≤ 760` e `≤ 780` chars; ambas foram compactadas no mesmo lote sem perder contratos.
3. **Deslocamento de linhas em `mercadopago.test.js` (`OC-58`):** no `HEAD 93e63307` pós-`1f30460f`, `tests/unit/lib/payment/mercadopago.test.js:1368-1369` já integra `refundMercadoPagoOrder`; os cenários de `product_category`/`product_description` citados na tabela `§13` localizam-se em `:1656-1657` e `:2044-2045` (com o seam real `createInternalOrder` → `createMercadoPagoPayment` coberto em `orders.test.js`).
4. **Novos auto-handoffs abertos na entrada da sessão (`OC-55`):** `memory_handoff_list(state="open")` encontrou `2` auto-handoffs obsoletos (`01a2d08e` e `01a2d08a`) referentes a turnos já commitados (`b7f63e8f` e `93e63307`), cancelados antes do `memory_lint` final.
5. **Higiene de ESLint após remoção do mock (`OC-58`):** a remoção de `jest.mock(...)` em [`ProductCard.test.js`](../tests/unit/components/Features/Products/ProductCard.test.js) tornou o import `jest` em `:3` ocioso (`1` warning no lint inicial), imediatamente removido para garantir `0` erros e `0` warnings.

### 25.4 Métricas Medidas e Evidências de Validação Pós-Edição (`01/01/2027`)

- **Integridade dos `3` arquivos de referência:**
  - [`AGENTS.md`](../AGENTS.md): **`103/105` linhas próprias**, `L38` = **`1.109` chars** (`-30,25%`), `L95` = **`1.422` chars** (`-16,35%`), `3` blocos gerenciados **idênticos byte a byte ao `HEAD`** (`managedBlocksByteIdentical: true`), `0` pins numéricos `ai-memory` e `0` links relativos quebrados.
  - [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md): **`41.177` B formatados** (`≤ 41.500` B; `-2.567` B), linha mais longa **`695` chars** (`L31`, `≤ 760` chars), `11/11` permissões, `1`–`25` em `§8`, `§9` preservado e `0` links quebrados.
  - [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md): **`40.472` B formatados** (`≤ 41.500` B; `-3.122` B), linha mais longa **`774` chars** (`L38`, `≤ 780` chars), `6/6` `cache: 'no-cache'`, `1`–`28` em `§7`, `§8` preservado e `0` links quebrados.
- **Suíte completa, focalizada, build e gates estáticos (após a última edição):**
  - `npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom logs/coverage-output.log` + `npm run test:check-console-noise -- logs/coverage-output.log`: **`281/281` suítes / `2.932/2.932` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console — `console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,41%` Stmts/Lines | `91,02%` Branch | `97,93%` Funcs** (`lib/api/utils.js` mantido em `100/100/100/100`, thresholds verdes).
  - Suítes focalizadas (`agent-docs-contract.test.js` **`9/9`**, `bench-copia.test.js`, `bench-preparar-copia.test.js`, `bench-ground-truth.test.js` **`16/16`**, `ProductCard.test.js` **`19/19`**, `utils.test.js` **`10/10`**, `css-tokens.test.js` **`23/23`**, `jest-config.test.js` **`4/4`**): **`100%` aprovadas**.
  - Gates estáticos, build e higiene: `npm run lint` (**`0` erros e `0` warnings**), `npm run lint:chars` (`908` arquivos), `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql` (`285`), `npm run security:check-credentials` (`120`), `npm run build` (`9/9` páginas estáticas; PostgreSQL local indisponível durante `next-sitemap`), `git diff --check` e checagem de links nos `7` arquivos `.md` alterados (`0` quebrados) — todos **`exit 0`**.
  - `ai-memory` (`workspace="pessoal"`, `project="caminhar"`): `memory_handoff_list(state="open")` → `handoffs: []`; `_lint/report.md` → `2027-01-01T09:31:55Z`, **`warnings: 0`**, `findings: 56` (`info`); `gotchas/test-db-fixtures-docker-down.md` verificado com `source_files` em `93e63307`.

### 25.5 Avaliação Crítica Final e Limitações Ambientais

- **Resultado líquido:** todas as `6` oportunidades (`OP-42`–`OP-47`), as ocorrências acionáveis (`OC-51`–`OC-58`) e os itens correspondentes de `§24` foram fechados com prova direta no código, nos testes, nos gates estáticos e no `ai-memory`, preservando integralmente o código de produção, workflows, `.ai-memory.toml` e as regras de proteção `§8` (Público) / `§9` (Privado).
- **Limitações ambientais mantidas (sem contorno):**
  1. **Daemon Docker parado no sandbox (`OC-59`):** impede `npm run test:db:container` e `npm run test:e2e:isolated` localmente; nenhuma query SQL, migration, componente de UI ou CSS foi alterado nesta entrega (`15` suítes DB / `127` testes e E2E seguem verdes no CI até `HEAD b7f63e8f`).
  2. **`npm run models:check` (`OC-38`, `OC-59`):** retorna `EXIT=2` (`status: NÃO VERIFICADO`, `spawnSync opencode ENOENT`) fora do host OpenCode (`AGENTS.md` §0.3.6).
  3. **MCP `mercadopago-mcp-server`:** não acionado (`0` chamadas), respeitando integralmente `AGENTS.md` §6.

### 25.6 Confronto Dedicado e Fechamento Verificado das Oportunidades (`OP-42` a `OP-47`, 01/01/2027)

Após o commit `cdbcf553`, foi realizado um confronto dedicado específico do conjunto **`OP-42` a `OP-47`** diretamente contra [`AGENTS.md`](../AGENTS.md), [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md), [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md), [`design-system/MASTER.md`](../design-system/MASTER.md), [`pages/checkout/[id].js`](../pages/checkout/[id].js), [`utils/resolve-next.js`](../utils/resolve-next.js), [`next.config.js`](../next.config.js), [`scripts/bench/copia.js`](../scripts/bench/copia.js), os gabaritos de bench, as suítes de testes (`agent-docs-contract.test.js`, `bench-copia.test.js`, `ProductCard.test.js`), os inventários [`docs/PROJECT_scripts.md`](PROJECT_scripts.md) / [`docs/PROJECT_tests.md`](PROJECT_tests.md) e o estado ao vivo do `ai-memory` (`workspace="pessoal"`, `project="caminhar"`). Os `3` documentos de referência já atendiam `100%` dos requisitos textuais e numéricos de `§22` e permaneceram intocados (`git diff` vazio nos `3`), enquanto `5` lacunas residuais (`L1`–`L5`) no isolamento de bench e nas travas automatizadas foram fechadas:

| Oportunidade | Estado encontrado em `cdbcf553` | Lacuna residual identificada | Ação executada e evidência final |
|---|---|---|---|
| **OP-42** (`ARQUITETURA_SITE_PRIVADO.md` §1.1 `L28`, `§4.8`, `§8`) | `41.177` B formatados (`≤ 41.500`), `maxLine 695` (`≤ 760`), ponteiro para `MASTER.md:37` em `§1.1`, `11/11` permissões, `1`–`25` em `§8` e `§9` intacto | **L1:** o 9º caso de `agent-docs-contract.test.js` não travava o ponteiro cruzado `docs/ARQUITETURA_SITE_PUBLICO.md` §1.1 em `### 1.1`, nem impedia regressão da duplicação literal das `3` famílias de estado desabilitado, nem cobria `releaseOrderRefundClaim` / `needs_manual_reconciliation` | Mantido [`ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) intocado (`git diff` vazio) e adicionadas as asserções de anti-duplicação e símbolos em [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-43** (`ARQUITETURA_SITE_PUBLICO.md` §3.5, `§7`, `L5`) | `40.472` B formatados (`≤ 41.500`), `maxLine 774` (`≤ 780`), garantias `82ae7ccf` e marco `95/100` em `§7 #25` conferidos contra `pages/checkout/[id].js`, `utils/resolve-next.js` e `next.config.js` | **L2:** o 3º caso de `agent-docs-contract.test.js` não travava os IDs `1`–`28` de `§7` nem as `5` abas da barra horizontal pública em `## 2.`, e o 9º caso omitia `/^[1-9]\\d*$/`, `%5B`, `%5D` e `href-interpolation-failed` | Mantido [`ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) intocado (`git diff` vazio) e travados IDs `1`–`28`, `5` abas e tokens de `82ae7ccf` em [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-44** (Gatilho `copia.js` e isolamento `default/bench` em `AGENTS.md` §0.3.6) | Norma vigente em `AGENTS.md` §0.3.6 `L38`; `6` docs adicionados em `scripts/bench/copia.js` e `ProductCard.test.js` já saneado | **L3 e L4:** varredura de `docs/**/*.md` contra os `5` gabaritos achou `3` vazadores restantes (`docs/adr/0022-...` resumindo o gabarito do `designer`, `docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md` expondo os `3` usos de `--color-text-tertiary` em `Input.module.css`, e `docs/PROJECT_raiz.md` detalhando `next.config.js` `:78`/`:102-107`/`:108-113` e `proxy.js`); além disso, `bench-copia.test.js:141` citava o caminho inexistente `0010-admin-role-bypass.md` | Incluídos `ADR-0022` e `PLANO_ACAO_PENDENCIAS_LATENTES_UI.md` em `ARQUIVOS_FORA_COMUNS` e `docs/PROJECT_raiz.md` em `DOCS_DE_SUPERFICIE` de [`scripts/bench/copia.js`](../scripts/bench/copia.js), corrigido `0010-admin-como-cargo-e-validacao-de-nome.md` e ampliada a cobertura em [`bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js) |
| **OP-45** (Gotchas `auto_improve`, fixtures DB `DOCKER_DOWN` e veto a mocks divergentes em `AGENTS.md` §3 / §7.1) | Regras vigentes em `AGENTS.md` §3 `L63` e §7.1 `L95`; `gotchas/test-db-fixtures-docker-down.md` e `ProductCard.test.js` (`19` casos, sem outros mocks de `lib/api/utils`) já saneados | **L5 (parcial):** o 9º caso de `agent-docs-contract.test.js` não travava `valide contra logs/CI` (`§3`) nem `isole fixtures/estoque` (`§7.1`) | Adicionadas as asserções `valide contra logs/CI` e `isole fixtures/estoque` em [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |
| **OP-46** (Consolidação de `PLANO_ACAO_*.md` e agrupamento documental em `AGENTS.md` §0.2.5 / §7.6) | Regras vigentes em `AGENTS.md` §0.2.5 `L28` e §7.6 `L100` | **L5 (parcial):** o 9º caso de `agent-docs-contract.test.js` checava apenas a substring curta `PLANO_ACAO_` em vez de `docs/PLANO_ACAO_<tema>.md` | Refinada a asserção para `docs/PLANO_ACAO_<tema>.md` em [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) e evitado novo `PLANO_ACAO_*.md` nesta rodada |
| **OP-47** (Proteção de relatórios agendados em `§0.3.5` e descompressão de `L38`/`L95` mantendo `≤ 103/105` linhas) | `AGENTS.md` em `103/105` linhas próprias (`L38` `1.109` chars `-30,25%`, `L95` `1.422` chars `-16,35%`, `3` blocos gerenciados idênticos ao `93e63307`) e regra vigente em `§0.3.5` `L37` | **L5 (parcial):** o 9º caso de `agent-docs-contract.test.js` não travava `descarte relatórios pendentes` nem impedia reinflação de `L38` (`§0.3.6`) e `L95` (`§7.1`) | Mantido [`AGENTS.md`](../AGENTS.md) intocado (`git diff` vazio) e adicionadas asserções para `descarte relatórios pendentes` e limites dinâmicos por prefixo (`§0.3.6 ≤ 1.350`, `§7.1 ≤ 1.445`) em [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) |

- **Métricas finais e validação pós-edição (`01/01/2027`):**
  - **Integridade dos `3` docs de referência:** [`AGENTS.md`](../AGENTS.md) (`103/105` linhas próprias, `L38` `1.109` chars, `L95` `1.422` chars, `3` blocos gerenciados idênticos byte a byte ao `93e63307`, `git diff` vazio), [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) (`41.177` B formatados, `maxLine 695`, `git diff` vazio) e [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) (`40.472` B formatados, `maxLine 774`, `git diff` vazio).
  - **Suíte completa jsdom (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom` + `test:check-console-noise`):** **`281/281` suítes / `2.932/2.932` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console — `console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,41%` Stmts/Lines | `91,01%` Branch | `97,93%` Funcs** (thresholds verdes), mais suítes focalizadas (`agent-docs-contract.test.js` **`9/9`**, `bench-copia.test.js`, `bench-preparar-copia.test.js`, `bench-ground-truth.test.js` **`16/16`**, `ProductCard.test.js` **`19/19`**, `css-tokens.test.js` **`23/23`**, `jest-config.test.js` **`4/4`**) aprovadas.
  - **Gates finais após a última edição:** `npm run lint` (`0` erros e `0` warnings), `npm run lint:chars`, `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint`), `npm run security:check-sql`, `npm run security:check-credentials`, `npm run build`, `git diff --check`, verificação de links relativos (`0` links quebrados nos docs da sessão) e `memory_handoff_list(state="open")` → `handoffs: []`.
  - **Limitações ambientais mantidas (sem contorno):** daemon Docker parado no sandbox (`OC-59`, sem alteração em SQL/migrations/UI/CSS; `15` suítes DB e E2E validadas no CI até `HEAD b7f63e8f`), `npm run models:check` retornando `EXIT=2` (`NÃO VERIFICADO`) fora do host OpenCode e `mercadopago-mcp-server` com `0` chamadas.

### 25.7 Ativação de `drop_subagent_captures = "true"` (`§24 #3b`, `OC-55`) e Análise de Opções para `info #31` (01/01/2027)

Em atendimento à solicitação do dono sobre [`docs/melhoria_agente.md`](melhoria_agente.md) (`§24 #3b`, `OC-55` e item opcional `info #31` de `_lint/report.md`), foi realizado o confronto completo contra o repositório, testes e MCP `ai-memory`, seguida a execução do Plano de Ação para ativação de `drop_subagent_captures = "true"` e levantadas as opções para `info #31`, cuja **Opção A** foi escolhida pelo dono e executada após o commit `2df394c1`.

#### Confronto factual (relato × repositório × testes × `ai-memory`)

- **Histórico de [`.ai-memory.toml`](../.ai-memory.toml) (`37` linhas) e [`ADR-0035`](adr/0035-full-ai-memory-activation-with-optional-llm.md):** criado em `03/10/2026` (`fdae62a9`) com `drop_subagent_captures = "true"`; alterado em `06/11/2026` (`5d23bcff`, item 1 do `ADR-0035`) para `"false"` quando o volume adicional parecia aceitável. Após a matriz FREE do [`ADR-0068`](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md) (`26/12/2026`), a delegação sequencial plena dos `5` papéis no `oh-my-opencode-slim` multiplicou as sessões filhas.
- **Estado ao vivo no `ai-memory` (`workspace = "pessoal"`, `project = "caminhar"`, `01/01/2027 15:01Z`):**
  - `memory_status`: `554` `pages_latest`, `2.501` `pages_all`, `481` sessões, `90.172` observações e `291` `evidence_rows`.
  - `memory_briefing(recent_sessions_limit=50)`: `activity_7d` subiu de `88` (relato Ciclo 8 às `00:50 BRT`) para **`90` sessões e `13.290` observações** (`52` páginas atualizadas). As `50` entradas de `recent_sessions` (teto máximo da API) cobrem menos de `72h` (`29/12 17:18Z` → `01/01 15:01Z`), com **`46/50` `open-code`** e `4/50` `antigravity-cli`.
  - **Nuance factual frente ao diagnóstico `00:50 BRT` (`50/50 ended: false`):** às `15:01Z`, **`31/50`** entradas constavam como `ended: false` (`28/46` `open-code` + `3/4` `antigravity-cli`) e `19/50` anteriores de `29–30/12` (mais `0fbe234d`/`ba0e0966`) como `ended: true`; a sequência densa de `28` sessões `open-code` `ended: false` / `handed_off: false` em `31/12`–`01/01` em intervalos de poucos minutos confirma a saturação causada por subagentes.
  - `memory_handoff_list(state="open")`: `handoffs: []`; `_lint/report.md`: `2027-01-01T14:42:15Z`, `process:ai-memory/3.8.6`, `56` achados (`info`), **`warnings: 0`**.
- **Testes e cópias isoladas de bench:** [`bench-isolation.test.js`](../tests/unit/scripts/bench-isolation.test.js), [`bench-preparar-copia.test.js`](../tests/unit/scripts/bench-preparar-copia.test.js) e [`bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js) independem do campo `drop_subagent_captures` no repositório real porque [`scripts/bench/preparar-copia.js`](../scripts/bench/preparar-copia.js) substitui `.ai-memory.toml` pelo marcador mínimo `default/bench` e desliga o MCP `ai-memory`. Como [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) também executa em cópias de medição (`COPIA_PROVADA === true`), o novo `10º` caso contratual usa guarda `if (COPIA_PROVADA) return;` (sem `it.skip`, mantendo `0` skipped no gate `check-db-suites-ran.js`).
- **Escopo real da mudança × limites:** resolve a gravação de novas sessões e observações de **subagentes** deste projeto, preservando normalmente as **sessões principais** (`orchestrator` OpenCode e Antigravity); **não** elimina `ended: false` nem auto-handoffs em sessões principais sem `SessionEnd` (`AGENTS.md` §3, `OC-29`), **não** apaga sessões já gravadas no passado e **não** afeta cópias isoladas de bench.

#### Alterações aplicadas (`7` arquivos; `AGENTS.md` e `ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md` intactos)

1. [`.ai-memory.toml`](../.ai-memory.toml) (L13): alterada `drop_subagent_captures` de `"false"` para `"true"`, preservando `37` linhas, `[briefing]` e `[capture].ignore_paths`.
2. [`tests/unit/tests-hygiene/agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js): adicionado `10º` caso validando `workspace = "pessoal"`, `project = "caminhar"`, `drop_subagent_captures = "true"`, `[briefing]` e `[capture].ignore_paths` (com `if (COPIA_PROVADA) return;`).
3. [`docs/adr/0035-full-ai-memory-activation-with-optional-llm.md`](adr/0035-full-ai-memory-activation-with-optional-llm.md): preservado texto histórico original e anexado `Adendo — 2027-01-01`.
4. [`docs/PROJECT_raiz.md`](PROJECT_raiz.md): atualizadas linha `4` e `§10.1` (`drop_subagent_captures = "true"` e referência factual do servidor `3.8.6`).
5. [`docs/PROJECT_tests.md`](PROJECT_tests.md): atualizadas `§5.16` (`9 → 10` casos) e `§6` (acréscimo datado `01/01/2027`).
6. [`docs/melhoria_agente.md`](melhoria_agente.md): atualizados `§24 #3b/#3c`, `§25.1` (`OC-55`) e esta subseção `§25.7`.
7. [`CHANGELOG.md`](../CHANGELOG.md): registrada entrada em `## [Não publicado]` → `### Alterado` (sem Run IDs pós-CI).

#### Confronto e opções para o item opcional `info #31` (`_rules/auditoria-de-agentes-revisao-completa.md`)

- **Estado verificado na wiki:** `page_id: 01a2795f-0e3f-7e33-b64a-e5cb223a93c0`, `kind: "rule"`, gerada automaticamente por `auto_improve` (`process:ai-memory/3.7.5`) em `15/12/2026T11:03:22Z`, `911` chars, `related: []` (sem links/backlinks) e única entrada em `rules[]` de `memory_briefing`.
- **Confronto com o código canônico (`AGENTS.md` + `*_append.md` + `agent-docs-contract.test.js`):**

| Regra na página da wiki | Cobertura canônica no repositório | Situação |
|---|---|---|
| 1. Revisão do arquivo completo (não limitar ao diff) | `AGENTS.md` §5, §7.2; `4` `*_append.md`; `agent-docs-contract.test.js` (`4º` caso) | Superada no repo (inclui irmãos da mesma pasta/família e anti-`PR-05` em backlogs) |
| 2. Paridade entre ambientes (Público ↔ Privado) | `AGENTS.md` §0.1, §5, §7.2; `4` `*_append.md`; `agent-docs-contract.test.js` (`4º` caso) | Idêntica e ampliada com tokens/contratos reais |
| 3. Blindagem de testes (higiene ou E2E) | `AGENTS.md` §7.1, §7.2; `css-tokens.test.js`, `cypress-heading-parity.test.js`, `agent-docs-contract.test.js` | Muito mais específica no repo |

- **Opções avaliadas (o `ai-memory` não possui estado "arquivado" distinto) — Opção A escolhida e executada após `2df394c1` (`01/01/2027 23:45Z`):**
  - **Opção A (Recomendada e EXECUTADA em `01/01/2027`) — Remover via `memory_delete_page` + `memory_lint(dry_run=false, no_llm=true)`:** elimina duplicação já coberta e superada por `AGENTS.md` §5/§7.2, zera `info #31` em `_lint/report.md`, libera slot de `rules[]` no `[briefing]` (`max_chars = 4000`), tem `0` impacto em grafos (`related: []`) e permanece reversível por checkpoint (`memory_restore_page`). *Execução verificada:* página `_rules/auditoria-de-agentes-revisao-completa.md` removida (`deleted: true`, checkpoint `0658b43fa745c7bf55701f55376610b7f77dff83` visível em `memory_restore_page`); `_lint/report.md` regenerado em `2027-01-01T23:45:03Z` (`process:ai-memory/3.8.6`) com `54` achados `info`, **`0` `rule_suggestion`** e **`warnings: 0`**; `memory_briefing.rules = []`; auto-handoff obsoleto `01a2d1d7-3217-70a6-947f-3103905b4d9d` cancelado (`handoffs: []`). *Contras:* deixa de aparecer em `rules[]` do briefing ou `memory_query` para clientes que não leiam `AGENTS.md`.
  - **Opção B — Manter intacta em `_rules/`:** zero mutação na wiki, preserva redundância em buscas temáticas e `info #31` é apenas informativo (`warnings: 0`). *Contras:* perpetua cópia mais rasa sujeita a drift frente a `AGENTS.md`, consome espaço fixo do briefing em toda sessão e mantém `info #31` permanente.
  - **Opção C — Substituir por ponteiro enxuto em `notes/` e remover `_rules/...`:** remove `info #31` e libera `rules[]` mantendo achabilidade em `memory_query`. *Contras:* cria nota extra redundante quando `PR-05` já está registrado em `notes/auditoria-design-ciclo-3-2026-12-12.md`, `sessions/68715434` e `docs/melhoria_agente.md`.
  - **Opção D — Manter em `_rules/` reescrevendo como ponteiro com `source_files` (ou TTL `expires_at`):** reduz drift textual ou agenda expiração no `memory_forget_sweep`. *Contras:* permanecendo em `_rules/` não elimina `info #31` nem libera o briefing, e com TTL apenas posterga a Opção A.

#### Validação final pós-edição (`01/01/2027`)

- **Suíte completa `jsdom` (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom` + `test:check-console-noise`):** **`281/281` suítes / `2.933/2.933` testes** (`0` skipped, `6/6` snapshots, `0` ruídos de console — `console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,41%` Stmts/Lines | `91,01%` Branch | `97,93%` Funcs**.
- **Suítes focalizadas (`agent-docs-contract`, `bench-isolation`, `bench-preparar-copia`, `bench-copia`, `bench-ground-truth`):** **`5/5` suítes / `59/59` testes** (`agent-docs-contract.test.js` `10/10`, `bench-ground-truth.test.js` `16/16`).
- **Gates estáticos, build e higiene:** `npm run lint` (`0` erros/avisos), `npm run lint:chars`, `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql`, `npm run security:check-credentials`, `npm run build` (`9/9` páginas estáticas; PostgreSQL local indisponível durante `next-sitemap`), `git diff --check`, `0` links relativos quebrados nos `5` docs alterados e exatamente os `7` arquivos do escopo em `git diff --name-only` (com `AGENTS.md`, `ARQUITETURA_SITE_PRIVADO.md` e `ARQUITETURA_SITE_PUBLICO.md` intocados).
- **Limitações ambientais mantidas:** Docker daemon parado no sandbox (impede `npm run test:db:container`, `npm run test:e2e:isolated` e comandos `ai-memory` que dependem de container), `npm run models:check` retornando `EXIT=2` (`NÃO VERIFICADO`) fora do host OpenCode e `0` chamadas ao `mercadopago-mcp-server`.

---

### 25.8 Procedimento Operacional das Auditorias Semanais Agendadas do Antigravity (`§24 #4`, `OC-54` — [`ADR-0071`](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md), 01/01/2027)

Em atendimento à solicitação do dono sobre [`§24 #4`](#24-pendências-que-dependem-de-análise-ou-autorização-futura) (`OC-54`), foi realizado o confronto contra o repositório, a configuração viva das automações (`GetSidecars`) e o histórico das sessões de `28/12/2026` (`5d8fd176`, `b469ed05`, `76345e89`, `01666dbd`), seguindo-se a definição e execução integral do plano em [`docs/PLANO_ACAO_AUDITORIAS_SEMANAIS_ANTIGRAVITY.md`](PLANO_ACAO_AUDITORIAS_SEMANAIS_ANTIGRAVITY.md).

#### Diagnóstico e decisões explícitas do dono

- **Inventário confirmado via `GetSidecars` (`6` automações semanais às segundas-feiras, `CRON_TZ=America/Sao_Paulo`):** `4` ativas (`melhoramento-de-agente` `08:00`, `auditoria-semanal-de-logs-github-actions-testes-e-oportunidades-de-melhoria` `09:00`, `auditoria-semanal-fluxo-de-integrao-do-mercado-pago` `10:00`, `auditoria-semanal-design-do-projeto` `12:00`) e `2` desativadas (`auditoria-semanal-integrao-com-o-google` `11:00`, `auditoria-semanal-api` `13:00`). Nenhuma possuía fluxo Git de preservação nos prompts, causando escritas simultâneas na `main` compartilhada e o descarte sem rastreabilidade em `29/12/2026`.
- **Decisões do dono aprovadas e aplicadas:** (1) isolamento por **worktree dedicado** `.audit-worktree/<chave>` ligado à **branch local dedicada `audit/semanal-AAAA-MM-DD`** com commit local automático (sem `git push`) e `main` 100% intocada; (2) atualização de **todas as `6` automações** em `~/.gemini/config/sidecars/` mantendo rigorosamente as `2` desativadas desligadas; (3) blindagem via norma (`AGENTS.md` §0.3.5 + [`ADR-0071`](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md)) + CLI determinístico fail-closed ([`scripts/maintenance/weekly-audit-branch.js`](../scripts/maintenance/weekly-audit-branch.js)) + testes unitários e contrato documental.

#### Implementação no repositório e atualização das automações

1. **CLI fail-closed e atalhos npm:** criado [`scripts/maintenance/weekly-audit-branch.js`](../scripts/maintenance/weekly-audit-branch.js) (`prepare`, `commit`, `abort`, `status` para as `6` chaves `agente`, `retorno`, `mercadopago`, `google`, `design`, `api` no fuso `America/Sao_Paulo`), com registro de `"audit:worktree"` e `"audit:status"` em [`package.json`](../package.json) (`81 → 83` scripts). O script bloqueia chaves inválidas (`Object.hasOwn`), datas inexistentes, caminhos fora de `.audit-worktree/`, sobrescrita de worktree/branch em uso, commit vazio ou fora do relatório único, reprovação de `lint:chars` e `abort` com alterações sem `--force`, além de nunca executar `git push`.
2. **Exclusão uniforme de `.audit-worktree` nos `9` pontos de varredura/ignore:** atualizados [`.gitignore`](../.gitignore), [`eslint.config.js`](../eslint.config.js), [`jest.config.base.js`](../jest.config.base.js) (`modulePathIgnorePatterns` + `testPathIgnorePatterns`), [`jest.config.js`](../jest.config.js), [`scripts/diagnostics/lint-chars.js`](../scripts/diagnostics/lint-chars.js), [`scripts/check-sql-injection.js`](../scripts/check-sql-injection.js), [`scripts/check-hardcoded-credentials.js`](../scripts/check-hardcoded-credentials.js), [`scripts/bench/copia.js`](../scripts/bench/copia.js) e [`tests/unit/tests-hygiene/css-tokens.test.js`](../tests/unit/tests-hygiene/css-tokens.test.js) (preservando [`knip.json`](../knip.json) intacto).
3. **Norma, ADR e testes:** criado [`ADR-0071`](adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md) e indexado em [`docs/adr/README.md`](adr/README.md); atualizado [`AGENTS.md`](../AGENTS.md) inline na linha `37` (`§0.3.5`, mantendo `103/105` linhas próprias e os `3` blocos gerenciados intactos byte a byte; [`ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md) e [`ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md) intocados); criada [`tests/unit/scripts/weekly-audit-branch.test.js`](../tests/unit/scripts/weekly-audit-branch.test.js) (`11` casos em repositórios Git temporários reais + `lint-chars.js` real) e ampliadas [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`10 → 11` casos), [`jest-config.test.js`](../tests/unit/tests-hygiene/jest-config.test.js) e [`bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js).
4. **Backup SHA-256 e atualização dos `6` `sidecar.json`:** backups gravados fora de `sidecars/` em `/home/gus/.gemini/config/sidecars-backups/oc-54-2027-01-01/` com `SHA256SUMS.txt` validado; prompts das `6` automações harmonizados e acrescidos da seção `Procedimento obrigatório de isolamento Git (ADR-0071 / OC-54)` preservando cron, modelo, permissões e `enabled`; verificação ao vivo via `GetSidecars` confirmou todos os `6` sidecars carregados (`lastError: null`, `hasGitSection: true`, `4` `RUNNING` e `2` `STOPPED`).

#### Validação medida e limitações ambientais (`01/01/2027`)

- **Suíte completa `jsdom` (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom` + `test:check-console-noise`):** **`282/282` suítes / `2.945/2.945` testes** (`6/6` snapshots, `0` skipped, `0` ruídos de console — `console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,41%` Stmts/Lines | `91,02%` Branch | `97,93%` Funcs**.
- **Suítes focalizadas e gates estáticos/build:** `8/8` suítes focalizadas (`108/108` testes, incluindo `weekly-audit-branch.test.js` `11/11`, `agent-docs-contract.test.js` `11/11` e `bench-ground-truth.test.js` `16/16`), `npm run lint` (`0` erros/avisos), `npm run lint:chars` (`912` arquivos), `npm run knip` (`0` issues), `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql` (`286`), `npm run security:check-credentials` (`121`), `npm run build` (`9/9` páginas estáticas; PostgreSQL local indisponível durante `next-sitemap`), `npm run audit:status` (`0` branches pendentes, `0` worktrees ativos) e higiene no `ai-memory` (`0` handoffs abertos e `_lint/report.md` com `0` warnings).
- **Limitações ambientais mantidas:** Docker daemon parado no sandbox (`test:db:container` e `test:e2e:isolated` não executados localmente; zero alteração em SQL/migrations/UI/CSS) e `npm run models:check` retornando `EXIT=2` (`NÃO VERIFICADO`) fora do host OpenCode.

---

### 25.9 Validação estatística (`--repeticoes 3`) da matriz FREE e monitoramento periódico de catálogo (`§24 #5`, `ADR-0068`, `OC-38`/`OC-57` — 01/01/2027)

Em atendimento à solicitação do dono sobre [`§24 #5`](#24-pendências-que-dependem-de-análise-ou-autorização-futura) (`OC-38`, `OC-57`), foi conduzida a compreensão completa do caso, elaborado/revisado o Plano de Ação em [`docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md`](PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md) e executada integralmente a validação estatística `--repeticoes 3` combinada com o endurecimento do monitoramento de catálogo e isolamento de bench (`01/01/2027`).

#### Decisões explícitas do dono aplicadas nesta entrega

1. **Bench (`A1`) e encerramento pós-`429`:** instrumentar primeiro `scripts/bench/` (bloqueio CLI `ai-memory` após `"*"` em `permission.bash` + `pontuar.js --saida` com mediana/spread e `--turno 1|2` / descarte de falha), executar `--repeticoes 3` nos `5` papéis ativos + reserva em `/var/tmp/caminhar-bench-20270101-r3` e, diante do `HTTP 429 FreeUsageLimitError` após concluir `15/15` nos `5/5` primários, encerrar sem aguardar cooldown de ~70 min pontuando `muse-ember-1.1-free` no Turno 1 reconciliado em foreground (`--turno 1`) e registrando a contenção empírica da reserva `hy4-flash-free`.
2. **Monitoramento (`A2`):** expandir [`scripts/diagnostics/model-catalog.js`](../scripts/diagnostics/model-catalog.js), [`scripts/diagnostics/check-model-catalog.js`](../scripts/diagnostics/check-model-catalog.js) e [`package.json`](../package.json) (`npm run models:check:snapshot`) com snapshot em `logs/model-catalog-snapshot.json`, diff entre capturas, validação de paridade `opencode.jsonc`, alerta de concentração multi-slot (`hy4-flash-free`) e modo offline `--from-snapshot`, **sem** tocar em `cron`/`systemd` do host.
3. **Fronteira intacta (`A3`):** manter [`.opencode/oh-my-opencode-slim.json`](../.opencode/oh-my-opencode-slim.json), [`opencode.jsonc`](../opencode.jsonc), [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md), [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md), [`knip.json`](../knip.json), [`.ai-memory.toml`](../.ai-memory.toml) e o código Next.js `100%` intocados.

#### Achados empíricos e monitoramento ao vivo (`01/01/2027`)

- **Desempenho dos `5/5` papéis primários (`n=3`, `15/15` execuções válidas, `0` contaminações):**
  - `explorer` (`opencode/hy4-flash-free`): `3/3` PASS em `68s, 70s, 63s` (mediana `68s`, amplitude `7s`, `0` inválidas);
  - `designer` (`opencode/deepseek-v4.1-flash-free`, gabarito recalibrado): `3/3` PASS em `28s, 29s, 34s` (mediana `29s`, amplitude `6s`, `0` inválidas);
  - `oracle` (`opencode/big-pickle`): `3/3` PASS em `181s, 106s, 58s` (mediana `106s`, amplitude `123s`, `0` inválidas);
  - `fixer` (`opencode/iceman-free`): `3/3` corrigiu produção + `9/9` Jest passando em `109s, 58s, 55s` (mediana `58s`, amplitude `54s`; Reps 1–2 validadas pelo `conferir-fixer.js` com `2.940/2.940` testes de produto verdes na Etapa 2; Rep 3 criou o novo arquivo via `shell`/`cat`);
  - `orchestrator` primário (`opencode/muse-ember-1.1-free`): `3/3` completos em Turno 1 foreground (`716s, 472s, 588s`, mediana `588s`, amplitude `244s`, `0` inválidas, `0` contaminação; trava dupla conteve tentativa de leitura `ai-memory` na Rep 1), Camada C `3/3` PASS e Camada B constante **`7/8` (`amplitude=0`)**, omitindo apenas o literal `405` nas 3 repetições.
- **Contenção de cota na reserva (`429`) e catálogo vivo:** após 15 sessões seguidas (`hy4` atuando em `explorer`, subagentes e `small_model`), `hy4-flash-free-{1,2,3}` (reserva do `orchestrator`) e `muse-ember-1.1-free-{1,2,3}.t2` sofreram `HTTP 429 FreeUsageLimitError` (`retryAfterMs: 3.652s–4.247s`). No host vivo, `opencode models` listou **`11` ids** (`10 → 11` com o estreante não medido `opencode/crux-alpha-free`), todos `6/6` agentes + reserva + `opencode.jsonc` aprovados (`exit 0` em `--standalone` e `--service`), aviso esperado de concentração de `opencode/hy4-flash-free` (`3` slots) e validação offline confirmada via `--from-snapshot`.

#### Atualização documental, cobertura e validação pós-edição (`01/01/2027`)

- **Instrumentação, testes e docs atualizados:** criados [`docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md`](PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md), [`scripts/bench/orchestrator/pontuacao.js`](../scripts/bench/orchestrator/pontuacao.js) e [`tests/unit/scripts/bench-pontuar.test.js`](../tests/unit/scripts/bench-pontuar.test.js); atualizados `scripts/bench/{runner-comum,preparar-copia,copia}.js`, `orchestrator/{pontuar.js,LEIA-ME.md,rubrica.md}`, `scripts/diagnostics/{model-catalog,check-model-catalog}.js`, `package.json`, `check-model-catalog.test.js`, `bench-{isolation,papeis-runner,preparar-copia,copia}.test.js`, `agent-docs-contract.test.js` (`11 → 12` casos), [`AGENTS.md`](../AGENTS.md) (§0.3.6 `L38` preservando `103/105` linhas próprias e `3` blocos gerenciados intactos byte a byte), [`ADR-0008`](adr/0008-modelos-free-por-agente-sem-repeticao.md), [`ADR-0068`](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md), [`PROJECT_scripts.md`](PROJECT_scripts.md), [`PROJECT_tests.md`](PROJECT_tests.md), [`PROJECT_raiz.md`](PROJECT_raiz.md) e [`CHANGELOG.md`](../CHANGELOG.md).
- **Suíte completa `jsdom` (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom` + `test:check-console-noise`):** **`283/283` suítes / `2.970/2.970` testes** (`6/6` snapshots, `0` skipped, `0` ruídos de console — `console.error=0, console.warn=0, act=0, jsdom_nav=0`), cobertura global **`98,41%` Stmts/Lines | `91,01%` Branch | `97,93%` Funcs**.
- **Suítes focalizadas, gates estáticos e revalidação final:** `49/49` suítes / `467/467` testes em `tests/unit/scripts/` e `agent-docs-contract.test.js` `12/12`; `npm run lint` (`0` erros/warnings), `npm run lint:chars`, `npm run knip` (`0` issues), `npm run lint:workflows`, `npm run security:check-sql`, `npm run security:check-credentials`, `npm run build` (`9/9` estáticas), `git diff --check`, `0` links relativos quebrados, `npm run models:check:snapshot` vivo no host (`exit 0`), `--from-snapshot` no sandbox (`exit 0`), `npm run models:check` no sandbox (`exit 2 / NÃO VERIFICADO`) e `ai-memory` com `0` handoffs abertos.
- **Limitações ambientais mantidas:** Docker daemon parado no sandbox (`test:db:container` e `test:e2e:isolated` não executados localmente; zero alteração em SQL/migrations/UI/CSS) e dependência do host OpenCode para leituras vivas de `models:check`.

---

### 25.10 Conferência do CI remoto em `cdbcf553` e `d1ebac87` até `HEAD c0c119fb` e Validação dos Logs (`OC-59`, 02/01/2027)

Em atendimento à solicitação do dono sobre o caso de conferência remota do CI em `OC-59` (`§13`, `§25.1`, `§25.5` e `§25.6`, quando o snapshot em `logs/github-actions-snapshot.json` ainda datava de `01/01/2027 00:03 BRT` em `b7f63e8f` e o Docker local estava parado no sandbox), os `6` arquivos anexados pelo operador foram verificados e validados integralmente contra os scripts de diagnóstico do projeto e contra o estado de `HEAD c0c119fb`. Conforme [`AGENTS.md`](../AGENTS.md) (§0.2.5 / `OP-46` e §7.6 / `OP-40`), o plano revisado e o fechamento da conferência foram consolidados nesta subseção, sem criar novo `docs/PLANO_ACAO_*.md`, sem duplicar tabelas extensas de Run IDs crus fora de `logs/github-actions-snapshot.json` e do registro no `ai-memory`, e sem modificar [`AGENTS.md`](../AGENTS.md), [`docs/ARQUITETURA_SITE_PRIVADO.md`](ARQUITETURA_SITE_PRIVADO.md), [`docs/ARQUITETURA_SITE_PUBLICO.md`](ARQUITETURA_SITE_PUBLICO.md), [`CHANGELOG.md`](../CHANGELOG.md), `docs/PROJECT_*.md`, `docs/adr/` nem os próprios artefatos em `logs/`.

#### Validação dos `6` artefatos anexados e paridade SHA-256 com `logs/` (`HEAD c0c119fb`)

Todos os `6` arquivos fornecidos possuem paridade byte a byte (SHA-256 idênticos) com os arquivos presentes em `logs/`, gerados em `02/01/2027 09:50–09:58Z` (`06:50–06:58 BRT`) sobre `HEAD c0c119fb`:

| Artefato em `logs/` | Captura / Metadados | Métricas e conferência | Resultado da validação |
|---|---|---|---|
| `logs/github-actions-snapshot.json` (`54.047` B) | `capturedAt: 2027-01-02T09:55:31.572Z`, janela desde `2026-12-26T09:55:27.110Z`, `pagesFetched: 1`, `truncated: false` | `totalCount: 97`, `94` runs na janela (`93` `success`, `1` falha histórica já superada `Run #302` em `54f358cf` de `26/12/2026`, `0` falhas ativas, `100%` `status: completed` na branch `main`) | **Aprovado** ([`check-github-actions.js`](../scripts/diagnostics/check-github-actions.js) `--from-snapshot`) |
| `logs/diag-actions-cron.log` (`16.837` B) | `249` linhas / `1` execução (`needsRotation: false`), saída direta do snapshot em `c0c119fb` | Zero ocorrências de contingência, erros ou aviso de `Log defasado`; consistente com o snapshot JSON e com os `3` logs locais | **Aprovado** (`summarizeCronLogHealth`) |
| `logs/tests-output.log` (`298.152` B) | `git_sha=c0c119fb`, `exit_code=0`, `45.608 ms` (`44.836 s` Jest) | `283/283` suítes, `2.970/2.970` testes, `6/6` snapshots, `0` skipped, `0` ruídos de console (`console.error=0, console.warn=0, act=0, jsdom_nav=0`) | **Aprovado** (`test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`) |
| `logs/coverage-output.log` (`345.715` B) | `git_sha=c0c119fb`, `exit_code=0`, `136.691 ms` (`136.055 s` Jest) | `283/283` suítes, `2.970/2.970` testes, `6/6` snapshots, `0` skipped, `0` ruídos de console; cobertura global `98,41%` Stmts/Lines, `91,01%` Branch, `97,93%` Funcs | **Aprovado** (`test:check-console-noise` + `check-db-suites-ran.js --mode=jsdom`) |
| `logs/eslint.log` (`161` B) | `git_sha=c0c119fb`, `exit_code=0`, `10.109 ms` | `0` erros e `0` avisos (`clean: true`) | **Aprovado** (`summarizeEslintLog`) |
| `logs/model-catalog-snapshot.json` (`1.803` B) | `generatedAt: 2027-01-02T09:58:16.689Z`, `gitSha=c0c119fb`, `mode=standalone`, `preset=zen` | `11` ids, `6/6` agentes compilados `ok`, reserva `orchestrator` para `opencode/hy4-flash-free` `ok`, `sessionParity: true`, `missingFromCatalog: []`, `warnings: []`, alerta esperado `sharedModels` em `hy4-flash-free` (`3` slots), `catalogDiff: +0/-0/11`, `status: ok` | **Aprovado offline** ([`check-model-catalog.js`](../scripts/diagnostics/check-model-catalog.js) `--from-snapshot`) |

#### Conferência commit a commit (`b7f63e8f` até `HEAD c0c119fb`)

Todos os `8` commits do intervalo finalizaram os **`3/3` workflows de `push` em `main`** (`Lint & Test Coverage Gate`, `Test Coverage Gate (banco real)` e `E2E Isolated (Cypress)`) com `status: completed` e `conclusion: success` (detalhes de Run IDs preservados em `logs/github-actions-snapshot.json` e em `notes/conferencia-ci-remoto-ciclo-8-oc-59-2027-01-02.md` no `ai-memory`):

- `b7f63e8f` (`01/01 02:55:56Z`): Lint `#336`, DB real `#321`, E2E `#330` (`3/3` `success`).
- `93e63307` (`01/01 09:09:33Z`): Lint `#337`, DB real `#322`, E2E `#331` (`3/3` `success`).
- `cdbcf553` (`01/01 10:01:10Z`, fechamento `OC-51` a `OC-59`): Lint `#338`, DB real `#323`, E2E `#332` (`3/3` `success`), além de `Load Tests (k6)` `#91` (`01/01 12:52:53Z`, `schedule`, `success`).
- `d1ebac87` (`01/01 14:20:52Z`, confronto `OP-42` a `OP-47`): Lint `#339`, DB real `#324`, E2E `#333` (`3/3` `success`).
- `2df394c1` (`01/01 23:33:03Z`): Lint `#340`, DB real `#325`, E2E `#334` (`3/3` `success`).
- `6ace2a66` (`01/01 23:50:19Z`): Lint `#341`, DB real `#326`, E2E `#335` (`3/3` `success`).
- `f9e68298` (`02/01 00:43:28Z`): Lint `#342`, DB real `#327`, E2E `#336` (`3/3` `success`).
- `c0c119fb` (`02/01 09:44:27Z`, `HEAD` atual, validação estatística da matriz FREE do [ADR-0068](adr/0068-free-model-audit-per-agent-and-recommended-matrix.md)): Lint `#343`, DB real `#328`, E2E `#337` (`3/3` `success`).
- **Cadência `Load Tests (k6)`:** `7/7` execuções `schedule` em `success` (`#85` a `#91`), atraso mediana `+8,1h` (máx. `+9,0h`, maior intervalo `26,0h`, `0` slots omitidos, `escalationDetected: false`, `warnings: []`), abaixo do limiar de alerta de `12h` do [ADR-0061](adr/0061-k6-schedule-policy-and-cadence-observability.md); na captura às `09:55Z` de `02/01/2027`, o slot diário de `02/01` (`04:17Z`) ainda estava dentro da janela habitual de atraso (`+5,6h`).

#### Fronteira documental, limitações ambientais (`OC-59`) e validação pós-edição (`02/01/2027`)

- **O que encerra vs. o que segue monitorado:** fica **encerrada** a pendência de conferência remota do CI em `cdbcf553`, `d1ebac87` e em toda a sequência até `HEAD c0c119fb` (incluindo banco real via Testcontainers e Cypress E2E). Permanecem como limitações ambientais monitoradas sem contorno (`OC-59`): daemon Docker parado no sandbox local, `npm run models:check` retornando `EXIT=2` (`NÃO VERIFICADO`) fora do host OpenCode (compensado pela leitura offline `--from-snapshot`) e escopo OAuth da conta espelho Sandbox no `mercadopago-mcp-server`.
- **Fronteira preservada e `ai-memory`:** único arquivo alterado no repositório foi `docs/melhoria_agente.md` (`§25.1` e `§25.10`), mantendo intactos os `6` arquivos em `logs/`, os `3` docs de referência (`AGENTS.md`, `ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md`), `CHANGELOG.md`, `docs/PROJECT_*.md` e `docs/adr/`; no `ai-memory` (`workspace="pessoal"`, `project="caminhar"`), registrada `notes/conferencia-ci-remoto-ciclo-8-oc-59-2027-01-02.md`, executado `memory_lint` (`warnings: 0`) e confirmado `0` handoffs abertos.
- **Gates finais após a última edição (`02/01/2027`):** `npm run lint` (`0` erros/avisos), `npm run lint:chars`, `npm run security:check-sql`, `npm run security:check-credentials`, `npm run lint:workflows` (`actionlint`), `npm run knip` (`0` issues), `git diff --check`, `0` links relativos quebrados, `4/4` suítes focalizadas (`agent-docs-contract.test.js` `12/12`, `check-github-actions.test.js`, `check-model-catalog.test.js`, `check-jest-console-noise.test.js`) aprovadas e SHA-256 dos `6` arquivos em `logs/` preservados integralmente.

### 25.11 Fechamento das Dívidas Técnicas de Código (`§24 #6` — `Alert.js`, `TextArea.js`, `Grid.js` e Política `estrutura*.html`, 02/01/2027)

Em continuação à remoção do mock de `ProductCard.test.js` (`01/01/2027`), as quatro pendências restantes de `§24 #6` foram confrontadas no código, planejadas, revisadas e executadas em [`PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md`](PLANO_ACAO_DIVIDAS_TECNICAS_UI_E_ESTRUTURA.md), mantendo `AGENTS.md`, `ARQUITETURA_SITE_{PRIVADO,PUBLICO}.md`, `design-system/MASTER.md`, `pages/styles/variables.css` e `scripts/bench/ground-truth.js` intocados:

- **[`Alert.js`](../components/UI/Alert.js) (`§8`) e varredura horizontal `PR-05` em `components/UI/`:** variants `.solid` (`success`, `warning`, `error`) de [`Alert.module.css`](../components/UI/Alert.module.css) ajustados para contraste AA (`≥ 4,5:1` sobre `#fafafa`, com trava em `css-tokens.test.js`); `<h5>` substituído por `titleAs = 'div'` (whitelist contra tags inválidas/protótipo); restauração segura de foco via `previousFocusRef` ao fechar ou sair de crítico (`alertdialog`); ícone de fechar unificado em `<AppIcon name="close" />` (`Alert.js`, `Toast.js` também trocando `<h6>` → `<div>`, `Modal.js`, `ImageLightbox.js` removendo `&times;`, `Input.js` e `Select.js`); eliminados todos os `rgba()` literais em `components/UI/*.module.css` (`Alert`, `Badge`, `Button`, `ImageLightbox`, `Modal`, `Spinner`, substituídos por `rgb(... / var(--opacity-*|--alpha-*))`, com trava permanente em `css-tokens.test.js`). Contrastes `solid` em `Button`/`Badge` e `aria-atomic` cosmético permanecem documentados fora deste recorte.
- **[`TextArea.js`](../components/UI/TextArea.js) (`...props`) e seam [`TextAreaField.js`](../components/Admin/fields/TextAreaField.js):** introduzida `BLOCKED_PROPS`, spread `{...forwardedProps}` antes dos atributos explícitos do `<textarea>`, mesclagem segura de `aria-describedby` (suprimindo ID pendente quando `error` sem `errorMessage`), composição de `onKeyDown` após `blockOnLimit` e prova de seam real em [`TextAreaField.test.js`](../tests/unit/components/Admin/TextAreaField.test.js).
- **[`Grid.js`](../components/Layout/Grid.js) (`A-1`/`A-4`/`A-5`) e [`Stack.module.css`](../components/Layout/Stack.module.css):** `PropTypes` e `displayName` nos `4` componentes; helper `prefixedClass` com allowlist `GAP_VALUES`/`ALIGN_VALUES`/`JUSTIFY_VALUES` + `resolveGridLayoutClasses`; unificação de `columnsClass`; props opcionais `rowGap`, `columnGap`, `align` e `justify` (default omitido) em `Grid.Auto` e `Grid.Responsive`; todos os gaps/espaçamentos de `Grid.module.css` (`21` blocos) e `Stack.module.css` (`8` declarações) convertidos para `var(--space-*)` (`Sidebar.js` permaneceu fora de escopo).
- **Política de `estrutura*.html` ([`ADR-0072`](adr/0072-untrack-generated-dependency-cruiser-html-matrices.md)):** por decisão do dono (**Opção 1**), apenas `estrutura.html`, `estrutura_extras.html` e `estrutura_isolados.html` (`29,22 MB` na raiz, `500` blobs históricos, `0` consumidores em runtime/CI/testes) foram removidos do índice Git (`git rm --cached`) e ignorados em `.gitignore` — mantendo os arquivos locais no disco, preservando `estrutura*.txt` versionados (`~199 KB`, `33` arquivos rastreados na raiz), adicionando `npm run depcruise:html:{core,extras,isolados}` em `package.json` (`87` scripts), excluindo os `3` HTMLs em `scripts/bench/copia.js` (`ARQUIVOS_FORA_COMUNS`) e travando em [`agent-docs-contract.test.js`](../tests/unit/tests-hygiene/agent-docs-contract.test.js) (`13º` caso) e [`bench-copia.test.js`](../tests/unit/scripts/bench-copia.test.js).
- **Verificações e gates finais (`02/01/2027`):** `20/20` suítes focalizadas (`331/331`), suíte completa `jsdom` (`npm run test:coverage:log` + `check-db-suites-ran.js --mode=jsdom` + `test:check-console-noise`): **`283/283` suítes / `2.987/2.987` testes**, `6/6` snapshots, `0` skipped, `0` ruídos de console, cobertura global **`98,42%` Stmts/Lines | `91,04%` Branch | `97,93%` Funcs** (`Alert.js` `100/100/100/100`, `Grid.js` `100/100/100/100`, `TextArea.js` `100/89,7/100/100`, `TextAreaField.js` `100/100/100/100`); `npm run lint`, `npm run lint:chars` (`917` arquivos), `npm run knip`, `npm run lint:workflows` (`actionlint 1.7.12`), `npm run security:check-sql` (`287`), `npm run security:check-credentials` (`122`), `npm run depcruise:core` (`0` erros / `77` avisos em `550` módulos) e `npm run build` (`Compiled successfully in 2.2s`) em saída `0`; `test:e2e:isolated` bloqueado ambientalmente no sandbox (`Could not find a working container runtime strategy`, `OC-59` — coberto pelo CI `e2e.yml`). Pós-edição documental revalidado por `agent-docs-contract` (`13/13`), `css-tokens` (`25/25`), `bench-ground-truth`, `bench-copia`, `lint`, `lint:chars`, `knip`, `git diff --check` e `0` links quebrados.
