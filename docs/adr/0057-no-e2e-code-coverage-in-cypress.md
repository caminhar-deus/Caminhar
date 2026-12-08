# ADR-0057: Não adotar code coverage de E2E no Cypress

- **Status:** Aceito
- **Data:** 2026-12-07
- **Decisores:** dono do projeto (fechamento do item AH-10 de `docs/PENDENCIAS_scripts_testes.md`)
- **Relacionados:** ADR-0050, `cypress.config.js`, `jest.config.js` (`coverageThreshold`), `.github/workflows/e2e.yml`, `.github/workflows/test-coverage.yml`, `scripts/e2e-isolated.js`

## Contexto

O item AH-10 registrou que `cypress.config.js` não registra nenhum plugin de instrumentação: a suíte E2E não produz cobertura. A cobertura do projeto é medida **só no Jest**, com `collectCoverageFrom` e `coverageThreshold` por diretório em `jest.config.js`, e o gate `Lint & Test Coverage Gate` reprova o push quando o piso cai.

O E2E roda em dois modos: contra o banco de desenvolvimento (`npm run test:e2e`, com o hook `precypress:run`) e no fluxo isolado (`npm run test:e2e:isolated`, o do CI), que sobe Postgres descartável, roda `next build` e serve o artefato com `next start` — ou seja, valida o **build de produção**.

`@cypress/code-coverage` depende de o código do app estar instrumentado (istanbul) no bundle servido ao navegador. Em Next.js isso significa injetar `babel-plugin-istanbul` (o que desliga o compilador SWC/Turbopack usado no build) ou um loader de webpack customizado; depois, enviar o objeto `window.__coverage__` ao final de cada spec e mesclar os resultados com `nyc` para juntar com a cobertura do Jest.

## Decisão

Não adotar `@cypress/code-coverage` (nem instrumentação equivalente) nesta suíte. A cobertura continua sendo medida e exigida apenas no Jest; o E2E segue validando o artefato de produção **sem instrumentação**.

Se a adoção for retomada no futuro, ela deve acontecer em um **build instrumentado separado**, usado só para medir cobertura e mesclado via `nyc` — nunca alterando o artefato que valida o comportamento funcional.

## Alternativas consideradas

- **`@cypress/code-coverage` + `babel-plugin-istanbul` no build do E2E:** descartada. Desligar o SWC/Turbopack muda o artefato testado e o tempo de build do job `E2E Isolated` (hoje 25 min de limite), além de adicionar dependência de desenvolvimento e uma etapa de merge `nyc` por execução.
- **Instrumentação só em um job de CI dedicado:** descartada por ora. Duplica build e execução da suíte para produzir um número que o Jest já cobre nas mesmas camadas; seria justificável só se o E2E passasse a ser a principal rede de segurança.
- **Cobertura V8 nativa (`NODE_V8_COVERAGE`):** descartada. Cobre o processo Node, não o bundle do navegador, e não se combina com a cobertura do Jest sem trabalho de mapeamento de source maps.

## Consequências

### Positivas

- O E2E continua testando exatamente o artefato que vai para produção, sem plugins e sem etapa de merge.
- Nenhuma dependência nova de desenvolvimento e nenhum risco novo de flakiness por envio de cobertura ao final de cada spec.
- O gate de cobertura continua único e determinístico (Jest), com pisos por diretório já calibrados.

### Negativas e riscos

- Fluxos que só existem no E2E (renderização SSR de `/blog/[slug]`, navegação real, integração admin ↔ público) não entram em nenhuma métrica de cobertura de linha; ficam cobertos apenas por asserção funcional.
- Um `it` de E2E pode passar sem exercitar o caminho que se pretendia medir — a proteção é a asserção, não a métrica.

## Revisão

Reavaliar se (a) a cobertura do Jest cair de forma persistente ou perder pisos por diretório, (b) algum fluxo crítico (checkout, webhook, autenticação) ficar sem cobertura unitária, ou (c) o E2E passar a ser executado em `pull_request` — quando a métrica de E2E agregaria valor ao gate.
