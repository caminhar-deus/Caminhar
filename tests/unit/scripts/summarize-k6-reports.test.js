/**
 * Testes do digest da bateria k6 (`scripts/summarize-k6-reports.js`).
 *
 * Seguem o padrão de `check-hardcoded-credentials.test.js`: fixtures em
 * `fs.mkdtempSync(os.tmpdir())`, importando as funções REAIS do script — nada
 * da lógica de leitura/inventário/markdown é reimplementado aqui.
 *
 * O contrato mais importante testado é o de "nunca derrubar o job": diretório
 * ausente não lança e devolve a mensagem de não-gerados, e `GITHUB_STEP_SUMMARY`
 * setado escreve no arquivo (append) em vez de poluir o stdout do step.
 */
import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach, jest } from '@jest/globals';
import fs from 'fs';
import os from 'os';
import path from 'path';

import {
  readReports,
  buildMarkdown,
  buildScheduleMeta,
  main,
} from '../../../scripts/summarize-k6-reports.js';

describe('summarize-k6-reports.js — digest da bateria k6', () => {
  let tmpDir;

  /** Escreve um `.json` de fixture no diretório temporário. */
  function writeJson(name, data) {
    fs.writeFileSync(path.join(tmpDir, name), JSON.stringify(data, null, 2), 'utf-8');
  }

  /** consolidação do orquestrador com 2 pass + 1 fail documentado. */
  function orchestratorFixture() {
    return {
      startTime: '2026-10-20T04:17:00.000Z',
      endTime: '2026-10-20T04:35:00.000Z',
      totalScripts: 3,
      passed: 2,
      failed: 1,
      skipped: 0,
      categories: [
        {
          name: '🧪 Performance Tests',
          total: 3,
          passed: 2,
          failed: 1,
          skipped: 0,
          scripts: [
            { name: 'musicas-load-test', status: 'pass' },
            { name: 'videos-load-test', status: 'pass' },
            {
              name: 'stress-test-combined',
              status: 'fail',
              exitCode: 99,
              details: {
                failedThresholds: [{ text: "http_req_duration{scenario:stress_test}: p(95) 3412 > 3000", counts: '234/240' }],
                failedChecks: [{ text: 'Checks de carga', counts: '3/5' }],
                consoleErrors: [],
              },
            },
          ],
        },
      ],
    };
  }

  /** Relatório k6 (payload de handleSummary) com gate de http_req_failed OK. */
  function reportFixtureA() {
    return {
      metrics: {
        http_req_duration: {
          type: 'trend',
          values: { 'p(95)': 412.5, avg: 120.1 },
          thresholds: { 'p(95)<2000': { ok: true } },
        },
        http_req_failed: {
          type: 'rate',
          values: { rate: 0 },
          thresholds: { 'rate<0.01': { ok: true } },
        },
        checks: { type: 'rate', values: { rate: 1 }, thresholds: { 'rate>0.95': { ok: true } } },
      },
    };
  }

  /** Relatório k6 com um threshold reprovado e SEM http_req_failed. */
  function reportFixtureB() {
    return {
      metrics: {
        http_req_duration: {
          type: 'trend',
          values: { 'p(95)': 810.7, avg: 300 },
          thresholds: { 'p(95)<500': { ok: false } },
        },
        checks: { type: 'rate', values: { rate: 0.7 }, thresholds: { 'rate>0.95': { ok: true } } },
      },
    };
  }

  /**
   * Relatório no formato LEGADO do k6 — o que os relatórios de 09/2026 ainda
   * guardados em `reports/k6-summaries/` têm: valores no PRÓPRIO objeto da
   * métrica (`'p(95)'` ao lado de `med`/`avg`) e o resultado do threshold como
   * BOOLEAN (`'p(95)<500': false`), não `{ ok: false }`. Sem o fallback, esses
   * relatórios apareceriam com p(95) `—` e os thresholds reprovados não seriam
   * contados.
   */
  function reportFixtureLegado() {
    return {
      metrics: {
        http_req_duration: {
          med: 16.5,
          'p(95)': 22.738,
          avg: 17.1,
          thresholds: { 'p(95)<500': false },
        },
        checks: { rate: 1, thresholds: { 'rate>0.95': true } },
      },
    };
  }

  let baseDir;

  beforeAll(() => {
    baseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'summarize-k6-'));
  });

  afterAll(() => {
    fs.rmSync(baseDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    // Diretório NOVO por teste: fixtures de um teste não podem vazar para a
    // varredura do próximo (todos leem o diretório inteiro).
    tmpDir = fs.mkdtempSync(path.join(baseDir, 'case-'));
  });

  afterEach(() => {
    delete process.env.GITHUB_STEP_SUMMARY;
    jest.restoreAllMocks();
  });

  describe('readReports() + buildMarkdown() — totais e duração', () => {
    it('reporta passed/total, reprovados e duração em minutos', () => {
      writeJson('orchestrator-results.json', orchestratorFixture());
      writeJson('musicas_load_test.json', reportFixtureA());
      writeJson('videos_load_test.json', reportFixtureB());

      const { results, reports } = readReports(tmpDir);
      const md = buildMarkdown({ results, reports });

      expect(md).toContain('## Load tests (k6)');
      expect(md).toContain('**2/3 scripts passaram**');
      expect(md).toContain('1 reprovado(s)');
      // 04:17 → 04:35 = 18,0 min (formato pt-BR com vírgula).
      expect(md).toContain('duração 18,0 min');
      expect(md).toContain('2026-10-20T04:17:00.000Z → 2026-10-20T04:35:00.000Z');
    });
  });

  describe('buildMarkdown() — scripts reprovados', () => {
    it('lista o script reprovado com exitCode e thresholds/checks reprovados', () => {
      writeJson('orchestrator-results.json', orchestratorFixture());
      const { results, reports } = readReports(tmpDir);
      const md = buildMarkdown({ results, reports });

      expect(md).toContain('### Scripts reprovados (1)');
      expect(md).toContain('`stress-test-combined` — exit code 99');
      expect(md).toContain('threshold reprovado: http_req_duration{scenario:stress_test}: p(95) 3412 > 3000 (234/240)');
      expect(md).toContain('check reprovado: Checks de carga (3/5)');
    });

    it('limita a seção de reprovados a ~20 linhas de corpo', () => {
      const fixture = orchestratorFixture();
      // 10 falhas × 2 detalhes cada = 20 linhas de corpo + 1 de truncamento.
      fixture.categories[0].scripts = Array.from({ length: 10 }, (_, i) => ({
        name: `falha-${i}`,
        status: 'fail',
        exitCode: 1,
        details: {
          failedThresholds: [{ text: 'a', counts: null }, { text: 'b', counts: null }],
          failedChecks: [{ text: 'c', counts: null }],
          consoleErrors: [],
        },
      }));
      fixture.failed = 10;
      fixture.passed = 0;
      writeJson('orchestrator-results.json', fixture);

      const { results, reports } = readReports(tmpDir);
      const md = buildMarkdown({ results, reports });
      const linhas = md.split('\n');
      const inicio = linhas.findIndex((l) => l.startsWith('### Scripts reprovados'));
      const fim = linhas.findIndex((l, i) => i > inicio && l.startsWith('### '));
      const secao = linhas.slice(inicio, fim === -1 ? undefined : fim);

      expect(secao.join('\n')).toContain('lista truncada');
      // Cabeçalho + título da seção + vazio + corpo: no máx. 23 linhas.
      expect(secao.length).toBeLessThanOrEqual(24);
    });
  });

  describe('buildMarkdown() — inventário de thresholds', () => {
    it('soma regras, marca reprovadas e conta quem declara http_req_failed', () => {
      writeJson('orchestrator-results.json', orchestratorFixture());
      writeJson('alpha.json', reportFixtureA()); // 3 regras, 0 violadas, http_req_failed
      writeJson('beta.json', reportFixtureB()); // 2 regras, 1 violada, sem http_req_failed

      const { results, reports } = readReports(tmpDir);
      const md = buildMarkdown({ results, reports });

      // 3 + 2 = 5 regras em 2 relatórios; 1 reprovada (p(95)<500 do beta).
      expect(md).toContain('5 regras de threshold em 2 relatório(s); 1 reprovada(s).');
      // 1 de 2 declara http_req_failed, com a regra citada.
      expect(md).toContain('1 de 2 relatório(s) declaram gate de `http_req_failed` (regras: `rate<0.01`).');
    });
  });

  describe('buildMarkdown() — formato legado do k6', () => {
    it('lê p(95) inline e conta threshold booleano reprovado', () => {
      writeJson('orchestrator-results.json', orchestratorFixture());
      writeJson('legado.json', reportFixtureLegado());

      const { results, reports } = readReports(tmpDir);
      const md = buildMarkdown({ results, reports });

      // Sem o fallback de `valoresDaMetrica`, esta linha sairia `| `legado` | — | 0 |`.
      expect(md).toContain('| `legado` | 22,7 ms | 1 |');
      // 2 regras (dur + checks), 1 reprovada (a booleana `false`).
      expect(md).toContain('2 regras de threshold em 1 relatório(s); 1 reprovada(s).');
    });
  });

  describe('readReports() — varredura de metrics', () => {
    it('NÃO conta orchestrator-results.json como relatório k6', () => {
      writeJson('orchestrator-results.json', orchestratorFixture());
      writeJson('alpha.json', reportFixtureA());
      // JSON sem `metrics` qualquer também é ignorado (caso do próprio orchestrator).
      writeJson('sem-metrics.json', { foo: 'bar' });

      const { results, reports } = readReports(tmpDir);

      expect(results).not.toBeNull();
      expect(results.totalScripts).toBe(3);
      expect(reports.map((r) => r.name)).toEqual(['alpha']);
    });

    it('JSON inválido não derruba a varredura', () => {
      writeJson('quebrado.json', '{ "metrics": {');
      writeJson('alpha.json', reportFixtureA());

      const { reports } = readReports(tmpDir);

      expect(reports.map((r) => r.name)).toEqual(['alpha']);
    });
  });

  describe('main() — contrato de "nunca falhar o job"', () => {
    it('diretório inexistente não lança e devolve a mensagem de não-gerados', () => {
      const inexistente = path.join(tmpDir, 'nao-existe');
      const stdout = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);

      expect(() => main([inexistente], {})).not.toThrow();
      const texto = stdout.mock.calls.map((c) => String(c[0])).join('');
      expect(texto).toContain('não foram gerados');

      // Também pela composição pura (readReports + buildMarkdown).
      const md = buildMarkdown(readReports(inexistente));
      expect(md).toContain('não foram gerados');
    });

    it('GITHUB_STEP_SUMMARY setado escreve no arquivo (append) e não imprime no stdout', () => {
      writeJson('orchestrator-results.json', orchestratorFixture());
      writeJson('alpha.json', reportFixtureA());

      const summaryFile = path.join(tmpDir, 'step-summary.md');
      fs.writeFileSync(summaryFile, '### Conteúdo de um step anterior\n', 'utf-8');

      const stdout = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);

      main([tmpDir], { GITHUB_STEP_SUMMARY: summaryFile });

      // Append: o conteúdo anterior sobrevive e o digest entra depois.
      const written = fs.readFileSync(summaryFile, 'utf-8');
      expect(written.startsWith('### Conteúdo de um step anterior\n')).toBe(true);
      expect(written).toContain('## Load tests (k6)');
      expect(written).toContain('**2/3 scripts passaram**');
      // Sem GITHUB_STEP_SUMMARY no env do emit, nada vai para o stdout.
      expect(stdout).not.toHaveBeenCalled();
    });

    it('emite telemetria de gatilho e atraso do cron no $GITHUB_STEP_SUMMARY quando GITHUB_EVENT_NAME é informado', () => {
      const delayedResults = {
        ...orchestratorFixture(),
        startTime: '2026-12-01T22:43:16.000Z',
        endTime: '2026-12-01T23:01:00.000Z',
      };
      writeJson('orchestrator-results.json', delayedResults);
      writeJson('alpha.json', reportFixtureA());

      const onTimeMeta = buildScheduleMeta(
        { GITHUB_EVENT_NAME: 'schedule' },
        { startTime: '2026-12-02T04:19:00.000Z' }
      );
      expect(onTimeMeta.highDelay).toBe(false);
      expect(onTimeMeta.delayHours).toBeCloseTo(2 / 60, 4);

      const wrappedMeta = buildScheduleMeta(
        { GITHUB_EVENT_NAME: 'schedule', GITHUB_RUN_CREATED_AT: '2026-12-03T01:17:00.000Z' },
        null
      );
      expect(wrappedMeta.highDelay).toBe(true);
      expect(wrappedMeta.delayHours).toBeCloseTo(21.0, 2);

      const wrappedMd = buildMarkdown({
        results: null,
        reports: [{ name: 'alpha', metrics: reportFixtureA().metrics }],
        scheduleMeta: wrappedMeta,
      });
      expect(wrappedMd).toContain('+21h00m sobre 04:17 UTC');

      const summaryFile = path.join(tmpDir, 'step-summary-cron.md');
      main([tmpDir], { GITHUB_STEP_SUMMARY: summaryFile, GITHUB_EVENT_NAME: 'schedule' });
      const writtenCron = fs.readFileSync(summaryFile, 'utf-8');
      expect(writtenCron).toContain('**Gatilho:** `schedule` (+18h26m sobre 04:17 UTC');
      expect(writtenCron).toContain('atraso elevado de agendamento');

      const summaryManual = path.join(tmpDir, 'step-summary-manual.md');
      main([tmpDir], { GITHUB_STEP_SUMMARY: summaryManual, GITHUB_EVENT_NAME: 'workflow_dispatch' });
      const writtenManual = fs.readFileSync(summaryManual, 'utf-8');
      expect(writtenManual).toContain('**Gatilho:** `workflow_dispatch` (execução manual).');
    });
  });

  describe('buildScheduleMeta() e telemetria resiliente sem relatórios', () => {
    it('prioriza GITHUB_RUN_CREATED_AT sobre results.startTime e fallbackTimestamp, registrando timestampSource', () => {
      const fromEnv = buildScheduleMeta(
        {
          GITHUB_EVENT_NAME: 'schedule',
          GITHUB_RUN_CREATED_AT: '2026-12-10T10:17:00.000Z',
        },
        { startTime: '2026-12-10T10:25:00.000Z' },
        { fallbackTimestamp: '2026-12-10T10:45:00.000Z' }
      );
      expect(fromEnv.timestampSource).toBe('github_run_created_at');
      expect(fromEnv.delayHours).toBeCloseTo(6.0, 4);

      const fromResults = buildScheduleMeta(
        { GITHUB_EVENT_NAME: 'schedule' },
        { startTime: '2026-12-10T06:17:00.000Z' },
        { fallbackTimestamp: '2026-12-10T10:45:00.000Z' }
      );
      expect(fromResults.timestampSource).toBe('orchestrator_start_time');
      expect(fromResults.delayHours).toBeCloseTo(2.0, 4);

      const fromFallback = buildScheduleMeta(
        { GITHUB_EVENT_NAME: 'schedule' },
        null,
        { fallbackTimestamp: '2026-12-10T17:17:00.000Z' }
      );
      expect(fromFallback.timestampSource).toBe('fallback_now');
      expect(fromFallback.highDelay).toBe(true);
      expect(fromFallback.delayHours).toBeCloseTo(13.0, 4);

      const noTimestamp = buildScheduleMeta({ GITHUB_EVENT_NAME: 'schedule' }, null);
      expect(noTimestamp.timestamp).toBeNull();
      expect(noTimestamp.timestampSource).toBeNull();
      expect(noTimestamp.delayHours).toBeNull();
    });

    it('deriva o horário agendado de GITHUB_EVENT_SCHEDULE e faz fallback seguro para 04:17 UTC', () => {
      const dynamicCron = buildScheduleMeta(
        {
          GITHUB_EVENT_NAME: 'schedule',
          GITHUB_EVENT_SCHEDULE: '23 6 * * *',
          GITHUB_RUN_CREATED_AT: '2026-12-10T08:23:00.000Z',
        },
        null
      );
      expect(dynamicCron.scheduledLabel).toBe('06:23 UTC');
      expect(dynamicCron.delayHours).toBeCloseTo(2.0, 4);

      const md = buildMarkdown({
        results: null,
        reports: [{ name: 'alpha', metrics: reportFixtureA().metrics }],
        scheduleMeta: dynamicCron,
      });
      expect(md).toContain('**Gatilho:** `schedule` (+2h00m sobre 06:23 UTC).');

      const invalidCron = buildScheduleMeta(
        {
          GITHUB_EVENT_NAME: 'schedule',
          GITHUB_EVENT_SCHEDULE: 'invalido',
          GITHUB_RUN_CREATED_AT: '2026-12-10T05:17:00.000Z',
        },
        null
      );
      expect(invalidCron.scheduledLabel).toBe('04:17 UTC');
      expect(invalidCron.delayHours).toBeCloseTo(1.0, 4);
    });

    it('emite telemetria mesmo quando não há relatórios ou diretório inexistente (falha precoce)', () => {
      const fallbackMeta = buildScheduleMeta(
        { GITHUB_EVENT_NAME: 'schedule' },
        null,
        { fallbackTimestamp: '2026-12-10T18:17:00.000Z' }
      );
      const mdNoReports = buildMarkdown({
        results: null,
        reports: [],
        scheduleMeta: fallbackMeta,
      });
      expect(mdNoReports).toContain('## Load tests (k6)');
      expect(mdNoReports).toContain('⚠️ **Gatilho:** `schedule` (+14h00m sobre 04:17 UTC; estimado no step de resumo — atraso elevado de agendamento do GitHub Actions).');
      expect(mdNoReports).toContain('⚠️ Relatórios k6 não foram gerados nesta execução — nada a resumir.');

      // Sem scheduleMeta, preserva exatamente a linha única anterior
      expect(buildMarkdown({ results: null, reports: [] })).toBe(
        '⚠️ Relatórios k6 não foram gerados nesta execução — nada a resumir.'
      );

      const inexistente = path.join(tmpDir, 'nao-existe-schedule');
      const summaryFile = path.join(tmpDir, 'step-summary-early-fail.md');
      main([inexistente], {
        GITHUB_STEP_SUMMARY: summaryFile,
        GITHUB_EVENT_NAME: 'schedule',
        GITHUB_EVENT_SCHEDULE: '17 4 * * *',
      });
      const written = fs.readFileSync(summaryFile, 'utf-8');
      expect(written).toContain('## Load tests (k6)');
      expect(written).toContain('**Gatilho:** `schedule`');
      expect(written).toContain('estimado no step de resumo');
      expect(written).toContain('não foram gerados');
    });
  });
});
