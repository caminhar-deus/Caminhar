/** @jest-environment node */

import { describe, it, expect, jest } from '@jest/globals';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_ACTIONS_SNAPSHOT_REL,
  DEFAULT_K6_SCHEDULE_CRON,
  DEFAULT_MAX_SNAPSHOT_AGE_HOURS,
  buildActionsSnapshot,
  buildRunsApiPath,
  evaluateActionsSnapshot,
  evaluateLocalLogFreshness,
  evaluateScheduledWorkflowCadence,
  extractErrorLinesFromJobLog,
  fetchRecentWorkflowRuns,
  filterSnapshotRunsByWindow,
  formatLogMetaEnd,
  formatLogMetaStart,
  parseDailyCronUtc,
  parseDiagnosticsCliArgs,
  parseLogMeta,
  partitionFailedRuns,
  summarizeCronLogHealth,
  summarizeEslintLog,
  summarizeJestLog,
  summarizeRunsByWorkflow,
  summarizeWorkflowRuns,
} from '../../../scripts/diagnostics/github-actions-helper.js';

describe('github-actions-helper e run-with-log', () => {
  describe('buildRunsApiPath', () => {
    it('monta query com created>=YYYY-MM-DD, per_page e page', () => {
      const apiPath = buildRunsApiPath({
        repo: 'caminhar-deus/Caminhar',
        sinceDateIso: '2026-11-17T08:00:00.000Z',
        page: 2,
        perPage: 100,
      });

      expect(apiPath).toBe(
        '/repos/caminhar-deus/Caminhar/actions/runs?per_page=100&created=%3E%3D2026-11-17&page=2'
      );
    });
  });

  describe('fetchRecentWorkflowRuns', () => {
    const sevenDaysAgo = new Date('2026-11-17T09:00:00.000Z');

    it('pagina múltiplas páginas (>100 runs) e deduplica por id', async () => {
      const page1Runs = Array.from({ length: 100 }, (_, i) => ({
        id: 1000 + i,
        created_at: '2026-11-23T10:00:00.000Z',
        name: 'Lint & Test Coverage Gate',
        conclusion: 'success',
      }));
      const page2Runs = [
        // Duplicado da página 1 para validar deduplicação
        { id: 1099, created_at: '2026-11-23T10:00:00.000Z', name: 'Lint', conclusion: 'success' },
        { id: 2001, created_at: '2026-11-18T12:00:00.000Z', name: 'E2E', conclusion: 'failure' },
      ];

      const requestFn = jest.fn()
        .mockResolvedValueOnce({
          statusCode: 200,
          data: JSON.stringify({ total_count: 101, workflow_runs: page1Runs }),
        })
        .mockResolvedValueOnce({
          statusCode: 200,
          data: JSON.stringify({ total_count: 101, workflow_runs: page2Runs }),
        });

      const result = await fetchRecentWorkflowRuns({
        repo: 'caminhar-deus/Caminhar',
        sevenDaysAgo,
        requestFn,
        perPage: 100,
        maxPages: 10,
      });

      expect(requestFn).toHaveBeenCalledTimes(2);
      expect(result.ok).toBe(true);
      expect(result.pagesFetched).toBe(2);
      expect(result.totalCount).toBe(101);
      expect(result.truncated).toBe(false);
      expect(result.recentRuns).toHaveLength(101);
      expect(result.latestRunOverall.id).toBe(1000);
    });

    it('interrompe paginação antecipadamente quando último run da página é anterior à janela', async () => {
      const page1Runs = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        created_at: i === 99 ? '2026-11-16T01:00:00.000Z' : '2026-11-22T10:00:00.000Z',
      }));

      const requestFn = jest.fn().mockResolvedValueOnce({
        statusCode: 200,
        data: JSON.stringify({ total_count: 250, workflow_runs: page1Runs }),
      });

      const result = await fetchRecentWorkflowRuns({
        repo: 'caminhar-deus/Caminhar',
        sevenDaysAgo,
        requestFn,
        perPage: 100,
        maxPages: 10,
      });

      expect(requestFn).toHaveBeenCalledTimes(1);
      expect(result.ok).toBe(true);
      expect(result.pagesFetched).toBe(1);
      expect(result.truncated).toBe(false);
      expect(result.recentRuns).toHaveLength(99);
    });

    it('sinaliza truncated: true quando atinge maxPages ainda dentro da janela', async () => {
      const makePage = (offset) =>
        Array.from({ length: 5 }, (_, i) => ({
          id: offset + i,
          created_at: '2026-11-23T12:00:00.000Z',
        }));

      const requestFn = jest.fn()
        .mockResolvedValueOnce({ statusCode: 200, data: JSON.stringify({ total_count: 50, workflow_runs: makePage(1) }) })
        .mockResolvedValueOnce({ statusCode: 200, data: JSON.stringify({ total_count: 50, workflow_runs: makePage(10) }) });

      const result = await fetchRecentWorkflowRuns({
        repo: 'caminhar-deus/Caminhar',
        sevenDaysAgo,
        requestFn,
        perPage: 5,
        maxPages: 2,
      });

      expect(result.ok).toBe(true);
      expect(result.pagesFetched).toBe(2);
      expect(result.truncated).toBe(true);
      expect(result.recentRuns).toHaveLength(10);
    });

    it('retorna { ok: false, statusCode } quando a API responde erro HTTP', async () => {
      const requestFn = jest.fn().mockResolvedValueOnce({ statusCode: 403, data: '{}' });

      const result = await fetchRecentWorkflowRuns({
        repo: 'caminhar-deus/Caminhar',
        sevenDaysAgo,
        requestFn,
      });

      expect(result).toEqual({ ok: false, statusCode: 403, page: 1 });
    });
  });

  describe('parseLogMeta, summarizeEslintLog e summarizeJestLog', () => {
    it('formata e extrai metadados [log-meta] de início e fim', () => {
      const startLine = formatLogMetaStart({
        startedAt: '2026-11-24T08:00:00.000Z',
        gitSha: '42541e0a',
        command: 'jest --coverage',
      });
      const endLine = formatLogMetaEnd({
        finishedAt: '2026-11-24T08:01:20.000Z',
        durationMs: 80000,
        exitCode: 0,
      });

      const parsed = parseLogMeta(`${startLine}\nsaida qualquer\n${endLine}\n`);
      expect(parsed).toEqual({
        startedAt: '2026-11-24T08:00:00.000Z',
        finishedAt: '2026-11-24T08:01:20.000Z',
        durationMs: 80000,
        exitCode: 0,
        gitSha: '42541e0a',
        command: 'jest --coverage',
      });
    });

    it('summarizeEslintLog trata arquivo 0B, arquivo limpo só com [log-meta] e arquivo com erro ESLint', () => {
      expect(summarizeEslintLog('', 0)).toMatchObject({ clean: true, problemLine: null, byteSize: 0 });

      const cleanContent = [
        formatLogMetaStart({ startedAt: '2026-11-24T08:00:00.000Z', gitSha: 'abc1234', command: 'eslint .' }),
        formatLogMetaEnd({ finishedAt: '2026-11-24T08:00:05.000Z', durationMs: 5000, exitCode: 0 }),
      ].join('\n');
      expect(summarizeEslintLog(cleanContent)).toMatchObject({ clean: true, problemLine: null });

      const dirtyContent = [
        formatLogMetaStart({ startedAt: '2026-11-24T08:00:00.000Z', gitSha: 'abc1234', command: 'eslint .' }),
        '/app/index.js:1:1 error Unused var',
        '✖ 1 problem (1 error, 0 warnings)',
        formatLogMetaEnd({ finishedAt: '2026-11-24T08:00:05.000Z', durationMs: 5000, exitCode: 1 }),
      ].join('\n');
      const dirtySummary = summarizeEslintLog(dirtyContent);
      expect(dirtySummary.clean).toBe(false);
      expect(dirtySummary.problemLine).toContain('1 problem');
    });

    it('summarizeJestLog resume execução aprovada e detecta falha por exit_code ou FAIL', () => {
      const okLog = [
        formatLogMetaStart({ startedAt: '2026-11-24T08:00:00.000Z', gitSha: 'abc1234', command: 'jest' }),
        'All files | 95.5 | 86.4 | 93.5 | 95.5 |',
        'Test Suites: 8 skipped, 245 passed, 245 of 253 total',
        'Tests:       96 skipped, 2110 passed, 2206 total',
        'Time:        20.1 s',
        formatLogMetaEnd({ finishedAt: '2026-11-24T08:00:20.100Z', durationMs: 20100, exitCode: 0 }),
      ].join('\n');

      const okSummary = summarizeJestLog(okLog);
      expect(okSummary.failed).toBe(false);
      expect(okSummary.allFilesCoverageLine).toContain('All files');
      expect(okSummary.suitesLine).toContain('245 passed');

      const failLog = [
        formatLogMetaStart({ startedAt: '2026-11-24T08:00:00.000Z', gitSha: 'abc1234', command: 'jest' }),
        'FAIL tests/unit/foo.test.js',
        formatLogMetaEnd({ finishedAt: '2026-11-24T08:00:02.000Z', durationMs: 2000, exitCode: 1 }),
      ].join('\n');
      expect(summarizeJestLog(failLog).failed).toBe(true);
    });

    it('detecta ruído real de console/act/jsdom em summarizeJestLog, contabiliza consoleLogs sem bloquear e ignora títulos de spec aprovados', () => {
      const cleanSpecTitlesLog = [
        'PASS tests/unit/tests-hygiene/console-no-global-assignment.test.js',
        '  ✓ nenhum arquivo sob tests/ faz atribuição direta a console.error (1 ms)',
        '  ✓ não emite erro jsdom 31 (Not implemented: navigation) ao clicar em <a> real (5 ms)',
        '  ✓ não emite o banner do dotenv em console.error/console.log e ainda injeta o .env (1 ms)',
        'Test Suites: 1 passed, 1 of 1 total',
      ].join('\n');

      const cleanSummary = summarizeJestLog(cleanSpecTitlesLog);
      expect(cleanSummary.hasConsoleNoise).toBe(false);
      expect(cleanSummary.consoleErrors).toBe(0);
      expect(cleanSummary.consoleWarns).toBe(0);
      expect(cleanSummary.consoleLogs).toBe(0);
      expect(cleanSummary.actWarnings).toBe(0);
      expect(cleanSummary.jsdomNavigationErrors).toBe(0);

      const infoOnlyLog = [
        '  console.log',
        '    Saída informativa CLI 1',
        '  console.log',
        '    Saída informativa CLI 2',
        'Test Suites: 1 passed, 1 of 1 total',
      ].join('\n');
      const infoSummary = summarizeJestLog(infoOnlyLog);
      expect(infoSummary.hasConsoleNoise).toBe(false);
      expect(infoSummary.consoleLogs).toBe(2);

      const noisyLog = [
        '  console.error',
        '    Warning: An update to AdminPostsNew inside a test was not wrapped in act(...)',
        '  console.error',
        '    Error: Not implemented: navigation to another Document',
        '  console.warn',
        '    Aviso simulado',
        'Test Suites: 1 passed, 1 of 1 total',
      ].join('\n');

      const noisySummary = summarizeJestLog(noisyLog);
      expect(noisySummary.hasConsoleNoise).toBe(true);
      expect(noisySummary.consoleErrors).toBe(2);
      expect(noisySummary.consoleWarns).toBe(1);
      expect(noisySummary.consoleLogs).toBe(0);
      expect(noisySummary.actWarnings).toBe(1);
      expect(noisySummary.jsdomNavigationErrors).toBe(1);
    });
  });

  describe('parseDiagnosticsCliArgs, summarizeWorkflowRuns e snapshot offline', () => {
    it('interpreta flags CLI padrão e com valores explícitos', () => {
      expect(parseDiagnosticsCliArgs([])).toEqual({
        writeSnapshotPath: null,
        fromSnapshotPath: null,
        maxAgeHours: DEFAULT_MAX_SNAPSHOT_AGE_HOURS,
        includeResolved: false,
        windowMode: 'snapshot',
        since: null,
      });

      expect(
        parseDiagnosticsCliArgs([
          '--write-snapshot',
          'logs/custom.json',
          '--from-snapshot=logs/read.json',
          '--max-snapshot-age-hours',
          '12',
          '--include-resolved',
          '--window=now',
          '--since=2026-12-03T21:31:10Z',
        ])
      ).toEqual({
        writeSnapshotPath: 'logs/custom.json',
        fromSnapshotPath: 'logs/read.json',
        maxAgeHours: 12,
        includeResolved: true,
        windowMode: 'now',
        since: '2026-12-03T21:31:10Z',
      });

      expect(
        parseDiagnosticsCliArgs([
          '--write-snapshot',
          '--from-snapshot',
          '--window',
          'now',
          '--since',
          '2026-12-04T00:00:00Z',
        ])
      ).toEqual({
        writeSnapshotPath: DEFAULT_ACTIONS_SNAPSHOT_REL,
        fromSnapshotPath: DEFAULT_ACTIONS_SNAPSHOT_REL,
        maxAgeHours: DEFAULT_MAX_SNAPSHOT_AGE_HOURS,
        includeResolved: false,
        windowMode: 'now',
        since: '2026-12-04T00:00:00Z',
      });
    });

    it('resume runs por conclusão e constrói/valida snapshot sanitizado com controle de frescor', () => {
      const runsResult = {
        totalCount: 2,
        pagesFetched: 1,
        truncated: false,
        recentRuns: [
          {
            id: 1,
            run_number: 201,
            name: 'Lint & Test Coverage Gate',
            event: 'push',
            head_branch: 'main',
            conclusion: 'success',
            status: 'completed',
            created_at: '2026-11-24T06:00:00.000Z',
            html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/1',
            head_commit: { id: 'abcdef123456', message: 'Fix ci\ndetails' },
            secret_token_field: 'should-not-leak',
          },
          {
            id: 2,
            run_number: 202,
            name: 'E2E',
            event: 'push',
            head_branch: 'main',
            conclusion: 'failure',
            status: 'completed',
            created_at: '2026-11-24T05:00:00.000Z',
            html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/2',
          },
        ],
        latestRunOverall: { id: 1, name: 'Lint & Test Coverage Gate', conclusion: 'success', created_at: '2026-11-24T06:00:00.000Z' },
      };

      const summary = summarizeWorkflowRuns(runsResult.recentRuns);
      expect(summary.runsByConclusion).toEqual({ success: 1, failure: 1 });
      expect(summary.failedRuns).toHaveLength(1);

      const snapshot = buildActionsSnapshot({
        repo: 'caminhar-deus/Caminhar',
        capturedAt: '2026-11-24T08:00:00.000Z',
        sevenDaysAgo: '2026-11-17T08:00:00.000Z',
        runsResult,
        failedRunDetails: [{ runId: 2, jobs: [] }],
      });

      expect(snapshot.schemaVersion).toBe(1);
      expect(snapshot.recentRuns[0]).not.toHaveProperty('secret_token_field');
      expect(snapshot.recentRuns[0].head_commit).toEqual({ id: 'abcdef123456', message: 'Fix ci' });

      const freshEval = evaluateActionsSnapshot(JSON.stringify(snapshot), {
        expectedRepo: 'caminhar-deus/Caminhar',
        now: new Date('2026-11-24T12:00:00.000Z'),
        maxAgeHours: 24,
      });
      expect(freshEval.valid).toBe(true);
      expect(freshEval.stale).toBe(false);
      expect(freshEval.ageHours).toBe(4);

      const staleEval = evaluateActionsSnapshot(snapshot, {
        expectedRepo: 'caminhar-deus/Caminhar',
        now: new Date('2026-11-26T10:00:00.000Z'),
        maxAgeHours: 24,
      });
      expect(staleEval.valid).toBe(true);
      expect(staleEval.stale).toBe(true);

      expect(
        evaluateActionsSnapshot(snapshot, { expectedRepo: 'outro/repo' }).valid
      ).toBe(false);
      expect(
        evaluateActionsSnapshot('{json-invalido', { expectedRepo: 'caminhar-deus/Caminhar' }).valid
      ).toBe(false);
    });

    it('extrai erros de alto sinal em logs do Jest e npm ci ignorando specs aprovados e npm help ci', () => {
      const jestRawLog = [
        '2026-11-18T20:20:34.3552493Z       ✓ em erro devolve fetchError com lista vazia (1 ms)',
        '2026-11-18T20:20:41.8935150Z     ✓ hook useToast deve suportar o status error (4 ms)',
        '2026-11-18T20:21:17.9672286Z       ✓ deve retornar [] para JSON inválido (fail-closed, sem lançar) (1 ms)',
        '2026-11-18T20:22:06.0582328Z Summary of all failing tests',
        '2026-11-18T20:22:06.0584439Z FAIL tests/unit/scripts/bench-ground-truth.test.js',
        '2026-11-18T20:22:06.0590000Z   ● Canário de ground truth › valida fatos',
        '2026-11-18T20:22:06.0600000Z     Expected: 10',
        '2026-11-18T20:22:06.0610000Z     Received: 9',
        '2026-11-18T20:22:06.0625738Z Test Suites: 1 failed, 8 skipped, 232 passed, 233 of 241 total',
        '2026-11-18T20:22:06.0626423Z Tests:       1 failed, 96 skipped, 1940 passed, 2037 total',
        '2026-11-18T20:22:06.5758435Z ##[error]Process completed with exit code 1.',
        '2026-11-18T20:22:06.5760000Z ##[end-action id=__self.__run;outcome=failure;conclusion=failure;duration_ms=100]',
      ].join('\n');

      const jestErrors = extractErrorLinesFromJobLog(jestRawLog, 15);
      expect(jestErrors.some((line) => line.includes('✓'))).toBe(false);
      expect(jestErrors.some((line) => line.includes('##[end-action'))).toBe(false);
      expect(jestErrors.some((line) => line.includes('FAIL tests/unit/scripts/bench-ground-truth.test.js'))).toBe(true);
      expect(jestErrors.some((line) => line.includes('Expected: 10'))).toBe(true);
      expect(jestErrors.some((line) => line.includes('##[error]Process completed with exit code 1.'))).toBe(true);

      const npmCiRawLog = [
        '2026-11-24T00:49:05.1000000Z npm error code EUSAGE',
        '2026-11-24T00:49:05.1010000Z npm error',
        '2026-11-24T00:49:05.1020000Z npm error `npm ci` can only install packages when your package.json and package-lock.json or npm-shrinkwrap.json are in sync. Please update your lock file with `npm install` before continuing.',
        '2026-11-24T00:49:05.1030000Z npm error',
        '2026-11-24T00:49:05.1040000Z npm error Missing: foo@1.0.0 from lock file',
        '2026-11-24T00:49:05.1050000Z npm error',
        '2026-11-24T00:49:05.1060000Z npm error Usage: npm ci',
        '2026-11-24T00:49:05.2354867Z npm error   --workspaces',
        '2026-11-24T00:49:05.2355545Z npm error     Set to true to run the command in the context of **all** configured',
        '2026-11-24T00:49:05.2360869Z npm error aliases: clean-install, ic, install-clean, isntall-clean',
        '2026-11-24T00:49:05.2361987Z npm error Run "npm help ci" for more info',
        '2026-11-24T00:49:05.2905240Z ##[error]Process completed with exit code 1.',
      ].join('\n');

      const npmErrors = extractErrorLinesFromJobLog(npmCiRawLog, 15);
      expect(npmErrors.some((line) => line.includes('code EUSAGE'))).toBe(true);
      expect(npmErrors.some((line) => line.includes('in sync'))).toBe(true);
      expect(npmErrors.some((line) => line.includes('Missing: foo@1.0.0'))).toBe(true);
      expect(npmErrors.some((line) => line.includes('aliases:'))).toBe(false);
      expect(npmErrors.some((line) => line.includes('--workspaces'))).toBe(false);
      expect(npmErrors.some((line) => line.includes('Run "npm help ci"'))).toBe(false);

      const manyLines = Array.from({ length: 10 }, (_, idx) => `FAIL suite-${idx}.test.js`).join('\n');
      const capped = extractErrorLinesFromJobLog(manyLines, 4);
      expect(capped).toEqual([
        'FAIL suite-0.test.js',
        'FAIL suite-1.test.js',
        'FAIL suite-8.test.js',
        'FAIL suite-9.test.js',
      ]);
    });

    it('extrai erros não-Jest (Knip, ESLint, Next build, actionlint) e preserva janela anterior a exit code', () => {
      const knipRawLog = [
        '2026-12-04T23:07:45.100Z > caminhar@1.4.0 knip',
        '2026-12-04T23:07:45.200Z > knip',
        '2026-12-04T23:07:48.100Z Error loading /home/runner/work/Caminhar/cypress.config.js',
        '2026-12-04T23:07:48.101Z Reason: Chrome for Testing não instalado.',
        '2026-12-04T23:07:48.102Z Unused files (1)',
        '2026-12-04T23:07:48.103Z Configuration hints (1)',
        '2026-12-04T23:07:48.701Z ##[error]Process completed with exit code 2.',
      ].join('\n');
      const knipErrors = extractErrorLinesFromJobLog(knipRawLog, 15);
      expect(knipErrors.some((l) => l.includes('Error loading'))).toBe(true);
      expect(knipErrors.some((l) => l.includes('Reason: Chrome for Testing'))).toBe(true);
      expect(knipErrors.some((l) => l.includes('Unused files (1)'))).toBe(true);
      expect(knipErrors.some((l) => l.includes('Configuration hints (1)'))).toBe(true);
      expect(knipErrors.some((l) => l.includes('exit code 2'))).toBe(true);

      const eslintRawLog = [
        '2026-12-04T10:00:00Z /app/scripts/foo.js',
        '2026-12-04T10:00:01Z 14:7  error  Unexpected control character(s)  no-control-regex',
        '2026-12-04T10:00:02Z ✖ 1 problem (1 error, 0 warnings)',
        '2026-12-04T10:00:03Z ##[error]Process completed with exit code 1.',
      ].join('\n');
      const eslintErrors = extractErrorLinesFromJobLog(eslintRawLog, 15);
      expect(eslintErrors.some((l) => l.includes('no-control-regex'))).toBe(true);
      expect(eslintErrors.some((l) => l.includes('✖ 1 problem'))).toBe(true);

      const nextBuildRawLog = [
        '2026-12-04T11:00:00Z Failed to compile.',
        '2026-12-04T11:00:01Z Module not found: Can\'t resolve \'./missing-mod\'',
        '2026-12-04T11:00:02Z .github/workflows/test-coverage.yml:10:5: unexpected key "foo"',
        '2026-12-04T11:00:03Z ##[error]Process completed with exit code 1.',
      ].join('\n');
      const nextErrors = extractErrorLinesFromJobLog(nextBuildRawLog, 15);
      expect(nextErrors.some((l) => l.includes('Failed to compile.'))).toBe(true);
      expect(nextErrors.some((l) => l.includes('Module not found:'))).toBe(true);
      expect(nextErrors.some((l) => l.includes('.github/workflows/test-coverage.yml:10:5:'))).toBe(true);

      const genericToolRawLog = [
        '2026-12-04T12:00:00Z Linha antiga irrelevante',
        '2026-12-04T12:00:01Z Verificando caracteres inválidos...',
        '2026-12-04T12:00:02Z docs/arquivo.md linha 42 contém U+200B zero-width space',
        '2026-12-04T12:00:03Z ##[error]Process completed with exit code 2.',
      ].join('\n');
      const genericErrors = extractErrorLinesFromJobLog(genericToolRawLog, 15);
      expect(genericErrors.some((l) => l.includes('U+200B zero-width space'))).toBe(true);
      expect(genericErrors.some((l) => l.includes('exit code 2'))).toBe(true);
    });

    it('agrega execuções por workflow ordenadas pelo último run', () => {
      const grouped = summarizeRunsByWorkflow([
        {
          id: 10,
          run_number: 100,
          name: 'E2E Isolated (Cypress)',
          event: 'push',
          conclusion: 'failure',
          status: 'completed',
          created_at: '2026-11-23T23:51:43Z',
          head_commit: { id: 'ae84c1870000' },
        },
        {
          id: 11,
          run_number: 101,
          name: 'E2E Isolated (Cypress)',
          event: 'push',
          conclusion: 'success',
          status: 'completed',
          created_at: '2026-11-24T11:22:00Z',
          head_commit: { id: '0ab2716e0000' },
        },
        {
          id: 12,
          run_number: 52,
          name: 'Load Tests (k6)',
          event: 'schedule',
          conclusion: 'success',
          status: 'completed',
          created_at: '2026-11-24T14:55:04Z',
          head_commit: { id: '0ab2716e0000' },
        },
      ]);

      expect(grouped).toEqual([
        {
          name: 'Load Tests (k6)',
          total: 1,
          success: 1,
          failure: 0,
          other: 0,
          latest: {
            run_number: 52,
            id: 12,
            conclusion: 'success',
            status: 'completed',
            event: 'schedule',
            created_at: '2026-11-24T14:55:04Z',
            sha: '0ab2716e',
          },
        },
        {
          name: 'E2E Isolated (Cypress)',
          total: 2,
          success: 1,
          failure: 1,
          other: 0,
          latest: {
            run_number: 101,
            id: 11,
            conclusion: 'success',
            status: 'completed',
            event: 'push',
            created_at: '2026-11-24T11:22:00Z',
            sha: '0ab2716e',
          },
        },
      ]);
    });
  });

  describe('check-github-actions.js (CLI offline e contingência por snapshot)', () => {
    const diagScriptPath = path.resolve(process.cwd(), 'scripts/diagnostics/check-github-actions.js');

    it('exibe snapshot explícito com --from-snapshot sem rede/token e falha quando inválido', () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-diag-actions-'));
      try {
        const logsDir = path.join(tmpDir, 'logs');
        fs.mkdirSync(logsDir, { recursive: true });
        const snapPath = path.join(logsDir, 'custom-snap.json');
        const snapshot = buildActionsSnapshot({
          repo: 'caminhar-deus/Caminhar',
          capturedAt: new Date().toISOString(),
          sevenDaysAgo: new Date(Date.now() - 86400000).toISOString(),
          runsResult: {
            totalCount: 1,
            pagesFetched: 1,
            truncated: false,
            recentRuns: [
              {
                id: 501,
                run_number: 99,
                name: 'Lint & Test Coverage Gate',
                event: 'push',
                head_branch: 'main',
                conclusion: 'success',
                status: 'completed',
                created_at: new Date().toISOString(),
              },
            ],
          },
        });
        fs.writeFileSync(snapPath, JSON.stringify(snapshot), 'utf8');

        const output = execFileSync(
          process.execPath,
          [diagScriptPath, '--from-snapshot', 'logs/custom-snap.json'],
          {
            cwd: tmpDir,
            env: { ...process.env, GITHUB_TOKEN: '' },
            encoding: 'utf8',
          }
        );

        expect(output).toContain('FONTE: SNAPSHOT LOCAL (logs/custom-snap.json');
        expect(output).toContain('Resumo por workflow (últimos 7 dias):');
        expect(output).toContain('Lint & Test Coverage Gate: 1 execuções (1 OK, 0 falha(s))');
        expect(output).toContain('Run #99 (ID: 501)');
        expect(output).toContain('Nenhuma falha identificada');

        let invalidErr = null;
        try {
          execFileSync(
            process.execPath,
            [diagScriptPath, '--from-snapshot', 'logs/nao-existe.json'],
            {
              cwd: tmpDir,
              env: { ...process.env, GITHUB_TOKEN: '' },
              encoding: 'utf8',
              stdio: 'pipe',
            }
          );
        } catch (err) {
          invalidErr = err;
        }
        expect(invalidErr).not.toBeNull();
        expect(invalidErr.status).toBe(1);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('usa snapshot fresco automaticamente na contingência e recusa snapshot expirado mantendo NÃO VERIFICADO', () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-diag-fallback-'));
      try {
        const logsDir = path.join(tmpDir, 'logs');
        fs.mkdirSync(logsDir, { recursive: true });
        const defaultSnapPath = path.join(logsDir, 'github-actions-snapshot.json');

        const freshSnapshot = buildActionsSnapshot({
          repo: 'caminhar-deus/Caminhar',
          capturedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
          sevenDaysAgo: new Date(Date.now() - 86400000).toISOString(),
          runsResult: {
            totalCount: 1,
            pagesFetched: 1,
            truncated: false,
            recentRuns: [
              {
                id: 700,
                run_number: 140,
                name: 'E2E',
                event: 'push',
                head_branch: 'main',
                conclusion: 'success',
                status: 'completed',
                created_at: new Date().toISOString(),
              },
            ],
          },
        });
        fs.writeFileSync(defaultSnapPath, JSON.stringify(freshSnapshot), 'utf8');

        const freshOut = execFileSync(process.execPath, [diagScriptPath], {
          cwd: tmpDir,
          env: { ...process.env, GITHUB_TOKEN: '' },
          encoding: 'utf8',
        });
        expect(freshOut).toContain('FONTE REMOTA: SNAPSHOT LOCAL PRÉ-COLETADO');
        expect(freshOut).toContain('Run #140 (ID: 700)');

        const staleSnapshot = {
          ...freshSnapshot,
          capturedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        };
        fs.writeFileSync(defaultSnapPath, JSON.stringify(staleSnapshot), 'utf8');

        const staleOut = execFileSync(process.execPath, [diagScriptPath], {
          cwd: tmpDir,
          env: { ...process.env, GITHUB_TOKEN: '' },
          encoding: 'utf8',
        });
        expect(staleOut).toContain('GitHub Actions remoto: status: NÃO VERIFICADO (contingência local)');
        expect(staleOut).toContain('Snapshot expirado');
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('partitionFailedRuns separa falhas ativas (inclusive com run in_progress mais novo) de falhas históricas e CLI oculta falhas superadas', () => {
      const runs = [
        // Workflow A: falha antiga superada por success mais recente
        { id: 10, run_number: 10, name: 'Lint & Test Coverage Gate', conclusion: 'failure', status: 'completed', created_at: '2026-11-24T00:48:46Z' },
        { id: 11, run_number: 11, name: 'Lint & Test Coverage Gate', conclusion: 'success', status: 'completed', created_at: '2026-11-24T00:55:03Z' },
        // Workflow B: falha ativa no último concluído, mesmo havendo run em andamento depois
        { id: 20, run_number: 20, name: 'E2E Isolated (Cypress)', conclusion: 'failure', status: 'completed', created_at: '2026-11-27T01:00:00Z', html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/20', head_commit: { id: 'abc1234', message: 'Quebrou E2E' } },
        { id: 21, run_number: 21, name: 'E2E Isolated (Cypress)', conclusion: null, status: 'in_progress', created_at: '2026-11-27T01:10:00Z' },
      ];

      const partitioned = partitionFailedRuns(runs);
      expect(partitioned.activeFailedRuns.map((r) => r.id)).toEqual([20]);
      expect(partitioned.resolvedFailedRuns.map((r) => r.id)).toEqual([10]);

      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-diag-active-fails-'));
      try {
        const logsDir = path.join(tmpDir, 'logs');
        fs.mkdirSync(logsDir, { recursive: true });

        // Caso 1: apenas falha histórica superada -> nenhuma falha ativa exibida
        const onlyResolvedSnap = buildActionsSnapshot({
          repo: 'caminhar-deus/Caminhar',
          capturedAt: '2026-11-27T02:00:00.000Z',
          sevenDaysAgo: '2026-11-20T02:00:00.000Z',
          runsResult: {
            totalCount: 2,
            pagesFetched: 1,
            truncated: false,
            recentRuns: runs.slice(0, 2),
          },
          failedRunDetails: [{ runId: 10, jobs: [{ id: 1, name: 'lint', status: 'completed', conclusion: 'failure', failedSteps: [], tailErrors: ['npm error code EUSAGE'] }] }],
        });
        const snap1 = path.join(logsDir, 'resolved-only.json');
        fs.writeFileSync(snap1, JSON.stringify(onlyResolvedSnap), 'utf8');

        const outResolvedOnly = execFileSync(
          process.execPath,
          [diagScriptPath, '--from-snapshot', 'logs/resolved-only.json'],
          { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8' }
        );
        expect(outResolvedOnly).toContain('Nenhuma falha ativa!');
        expect(outResolvedOnly).not.toContain('INVESTIGAÇÃO DETALHADA DAS FALHAS');
        expect(outResolvedOnly).not.toContain('npm error code EUSAGE');

        // Caso 2: falha histórica + falha ativa -> exibe apenas a falha ativa #20 e omite #10
        const mixedSnap = buildActionsSnapshot({
          repo: 'caminhar-deus/Caminhar',
          capturedAt: '2026-11-27T02:00:00.000Z',
          sevenDaysAgo: '2026-11-20T02:00:00.000Z',
          runsResult: {
            totalCount: 4,
            pagesFetched: 1,
            truncated: false,
            recentRuns: runs,
          },
          failedRunDetails: [
            { runId: 20, jobs: [{ id: 2, name: 'e2e', status: 'completed', conclusion: 'failure', failedSteps: [{ number: 5, name: 'Run Cypress' }], tailErrors: ['AssertionError: timed out'] }] },
          ],
        });
        const snap2 = path.join(logsDir, 'mixed.json');
        fs.writeFileSync(snap2, JSON.stringify(mixedSnap), 'utf8');

        const outMixed = execFileSync(
          process.execPath,
          [diagScriptPath, '--from-snapshot', 'logs/mixed.json'],
          { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8' }
        );
        expect(outMixed).toContain('INVESTIGAÇÃO DETALHADA DAS FALHAS ATIVAS (1 falha(s))');
        expect(outMixed).toContain('Falha no Run #20');
        expect(outMixed).not.toContain('Falha no Run #10');
        expect(outMixed).toContain('1 falha(s) histórica(s) já superada(s)');

        // Caso 3: --include-resolved exibe detalhes de resolvedFailedRunDetails sem quebrar padrão
        const snapWithResolvedDetails = buildActionsSnapshot({
          repo: 'caminhar-deus/Caminhar',
          capturedAt: '2026-11-27T02:00:00.000Z',
          sevenDaysAgo: '2026-11-20T02:00:00.000Z',
          runsResult: {
            totalCount: 2,
            pagesFetched: 1,
            truncated: false,
            recentRuns: runs.slice(0, 2),
          },
          resolvedFailedRunDetails: [
            {
              runId: 10,
              jobs: [
                {
                  id: 1,
                  name: 'lint',
                  status: 'completed',
                  conclusion: 'failure',
                  failedSteps: [{ number: 3, name: 'Run ESLint' }],
                  tailErrors: ['error no-control-regex'],
                },
              ],
            },
          ],
        });
        expect(snapWithResolvedDetails.resolvedFailedRunDetails).toHaveLength(1);
        const snap3 = path.join(logsDir, 'resolved-details.json');
        fs.writeFileSync(snap3, JSON.stringify(snapWithResolvedDetails), 'utf8');

        const outWithResolved = execFileSync(
          process.execPath,
          [diagScriptPath, '--from-snapshot', 'logs/resolved-details.json', '--include-resolved'],
          { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8' }
        );
        expect(outWithResolved).toContain('FALHAS HISTÓRICAS SUPERADAS NA JANELA (1 falha(s))');
        expect(outWithResolved).toContain('Run ESLint');
        expect(outWithResolved).toContain('error no-control-regex');
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('filterSnapshotRunsByWindow e --from-snapshot recortam runs fora da janela e respeitam --window=now / --since', () => {
      const nowIso = new Date().toISOString();
      const fourDaysAgoIso = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString();
      const nineDaysAgoIso = new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString();
      const twoDaysAgoIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

      const snapObj = {
        schemaVersion: 1,
        repo: 'caminhar-deus/Caminhar',
        capturedAt: nowIso,
        windowSince: fourDaysAgoIso,
        totalCount: 3,
        pagesFetched: 1,
        truncated: false,
        recentRuns: [
          { id: 1, run_number: 101, name: 'Lint & Test Coverage Gate', event: 'push', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: twoDaysAgoIso },
          { id: 2, run_number: 102, name: 'Lint & Test Coverage Gate', event: 'push', head_branch: 'main', conclusion: 'failure', status: 'completed', created_at: nineDaysAgoIso },
        ],
        failedRunDetails: [],
        resolvedFailedRunDetails: [{ runId: 2, jobs: [] }],
      };

      const filteredDefault = filterSnapshotRunsByWindow(snapObj);
      expect(filteredDefault.runs.map((r) => r.id)).toEqual([1]);
      expect(filteredDefault.droppedCount).toBe(1);
      expect(filteredDefault.resolvedFailedRunDetails).toEqual([]);

      const filteredSince = filterSnapshotRunsByWindow(snapObj, {
        since: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      });
      expect(filteredSince.runs.map((r) => r.id)).toEqual([1, 2]);
      expect(filteredSince.droppedCount).toBe(0);

      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-snap-window-'));
      try {
        const logsDir = path.join(tmpDir, 'logs');
        fs.mkdirSync(logsDir, { recursive: true });
        fs.writeFileSync(path.join(logsDir, 'snap.json'), JSON.stringify(snapObj), 'utf8');

        const outDefault = execFileSync(
          process.execPath,
          [diagScriptPath, '--from-snapshot', 'logs/snap.json'],
          { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8' }
        );
        expect(outDefault).toContain('Período analisado (snapshot):');
        expect(outDefault).toContain('1 execução(ões) fora da janela');
        expect(outDefault).toContain('Run #101 (ID: 1)');
        expect(outDefault).not.toContain('Run #102 (ID: 2)');

        const outNow = execFileSync(
          process.execPath,
          [diagScriptPath, '--from-snapshot', 'logs/snap.json', '--window=now'],
          { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8' }
        );
        expect(outNow).toContain('Período analisado (recorte temporal sobre snapshot):');
        expect(outNow).toContain('Run #101 (ID: 1)');
        expect(outNow).not.toContain('Run #102 (ID: 2)');

        const outSince = execFileSync(
          process.execPath,
          [
            diagScriptPath,
            '--from-snapshot',
            'logs/snap.json',
            `--since=${new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()}`,
          ],
          { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8' }
        );
        expect(outSince).toContain('Período analisado (recorte temporal sobre snapshot):');
        expect(outSince).toContain('1 execução(ões) fora da janela');

        let badSinceErr = null;
        try {
          execFileSync(
            process.execPath,
            [diagScriptPath, '--from-snapshot', 'logs/snap.json', '--since=data-invalida'],
            { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8', stdio: 'pipe' }
          );
        } catch (err) {
          badSinceErr = err;
        }
        expect(badSinceErr).not.toBeNull();
        expect(badSinceErr.status).toBe(1);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('evaluateScheduledWorkflowCadence detecta execução saudável, atraso alto, fallback manual e inatividade', () => {
      const now = new Date('2026-12-02T23:30:00Z');
      const healthy = evaluateScheduledWorkflowCadence(
        [
          { id: 1, run_number: 50, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-02T05:30:00Z' },
        ],
        { now }
      );
      expect(healthy.warnings).toEqual([]);
      expect(healthy.maxDelayHours).toBeCloseTo(1.216, 2);

      const delayedAndManual = evaluateScheduledWorkflowCadence(
        [
          { id: 2, run_number: 59, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-01T22:43:16Z' },
          { id: 3, run_number: 60, name: 'Load Tests (k6)', event: 'workflow_dispatch', conclusion: 'success', created_at: '2026-12-02T23:10:06Z' },
        ],
        { now }
      );
      expect(delayedAndManual.warnings).toHaveLength(2);
      expect(delayedAndManual.warnings[0]).toContain('workflow_dispatch');
      expect(delayedAndManual.warnings[1]).toContain('+18.4h');

      const staleOrMissing = evaluateScheduledWorkflowCadence(
        [
          { id: 4, run_number: 40, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-11-30T10:00:00Z' },
        ],
        { now }
      );
      expect(staleOrMissing.warnings[0]).toContain('> limite de 30h');

      // Wrap pós-meia-noite UTC (01:17Z pertence ao slot de 04:17Z do dia UTC anterior = +21.0h)
      const midnightWrapped = evaluateScheduledWorkflowCadence(
        [
          { id: 5, run_number: 61, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-03T01:17:00Z' },
        ],
        { now: new Date('2026-12-03T02:00:00Z') }
      );
      expect(midnightWrapped.maxDelayHours).toBeCloseTo(21.0, 2);
      expect(midnightWrapped.medianDelayHours).toBeCloseTo(21.0, 2);
      expect(midnightWrapped.warnings.some((w) => w.includes('+21.0h'))).toBe(true);

      // Mediana e lacuna intermediária (> 36h entre crons) mesmo com último run recente
      const intermediateGap = evaluateScheduledWorkflowCadence(
        [
          { id: 6, run_number: 58, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-02T05:17:00Z' },
          { id: 7, run_number: 56, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-11-30T05:17:00Z' },
          { id: 8, run_number: 55, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-11-29T10:17:00Z' },
        ],
        { now: new Date('2026-12-02T12:00:00Z') }
      );
      expect(intermediateGap.medianDelayHours).toBeCloseTo(1.0, 2);
      expect(intermediateGap.maxScheduleGapHours).toBeCloseTo(48.0, 2);
      expect(intermediateGap.warnings.some((w) => w.includes('> limite de 36h'))).toBe(true);

      // Schedule vencido (> 30h) mascarado por execução manual recente
      const maskedManual = evaluateScheduledWorkflowCadence(
        [
          { id: 9, run_number: 59, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-01T05:17:00Z' },
          { id: 10, run_number: 60, name: 'Load Tests (k6)', event: 'workflow_dispatch', conclusion: 'success', created_at: '2026-12-02T22:00:00Z' },
        ],
        { now: new Date('2026-12-02T23:30:00Z') }
      );
      expect(maskedManual.warnings.some((w) => w.includes('mascarado por execução manual'))).toBe(true);

      expect(evaluateScheduledWorkflowCadence([], { now }).warnings[0]).toContain('Nenhuma execução');
    });

    it('parseDailyCronUtc aceita crons diários válidos e rejeita inválidos ou semanais', () => {
      expect(parseDailyCronUtc(DEFAULT_K6_SCHEDULE_CRON)).toEqual({
        minuteUtc: 17,
        hourUtc: 4,
        label: '04:17 UTC',
      });
      expect(parseDailyCronUtc(' 5  0 * * * ')).toEqual({
        minuteUtc: 5,
        hourUtc: 0,
        label: '00:05 UTC',
      });
      expect(parseDailyCronUtc('60 4 * * *')).toBeNull();
      expect(parseDailyCronUtc('17 24 * * *')).toBeNull();
      expect(parseDailyCronUtc('17 4 * * 1')).toBeNull();
      expect(parseDailyCronUtc('17.5 4 * * *')).toBeNull();
      expect(parseDailyCronUtc('')).toBeNull();
      expect(parseDailyCronUtc(null)).toBeNull();
    });

    it('detecta slot diário omitido mesmo quando o intervalo bruto é < 36h (cenário #61 -> #62)', () => {
      const gapMasked = evaluateScheduledWorkflowCadence(
        [
          // #61: slot de 2026-12-02 04:17Z disparado em 2026-12-03T03:53:36Z (+23,61h)
          { id: 61, run_number: 61, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-03T03:53:36Z' },
          // #62: slot de 2026-12-04 04:17Z disparado em 2026-12-04T05:17:04Z (+1,00h) -> slot 2026-12-03 foi omitido
          { id: 62, run_number: 62, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-04T05:17:04Z' },
        ],
        { now: new Date('2026-12-04T12:00:00Z') }
      );

      expect(gapMasked.maxScheduleGapHours).toBeLessThan(36);
      expect(gapMasked.missedScheduleSlots).toEqual(['2026-12-03']);
      expect(gapMasked.warnings.some((w) => w.includes('Slot(s) diário(s) "schedule" omitido(s)') && w.includes('2026-12-03'))).toBe(true);
    });

    it('detecta escalada progressiva real (#62-#68) e não dispara falso positivo em deriva pequena ou recuperação', () => {
      const escalating = evaluateScheduledWorkflowCadence(
        [
          { id: 68, run_number: 68, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-10T19:45:51Z' },
          { id: 67, run_number: 67, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-09T17:57:37Z' },
          { id: 66, run_number: 66, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-08T15:33:22Z' },
          { id: 65, run_number: 65, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-07T15:30:44Z' },
          { id: 64, run_number: 64, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-06T13:35:56Z' },
          { id: 63, run_number: 63, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-05T13:25:03Z' },
          { id: 62, run_number: 62, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-04T05:17:04Z' },
        ],
        { now: new Date('2026-12-10T21:32:17Z') }
      );

      expect(escalating.missedScheduleSlots).toEqual([]);
      expect(escalating.consecutiveDelayIncreases).toBe(6);
      expect(escalating.escalationDetected).toBe(true);
      expect(escalating.delayDriftHours).toBeCloseTo(14.48, 2);
      expect(escalating.scheduleSeries.map((item) => item.run_number)).toEqual([62, 63, 64, 65, 66, 67, 68]);
      expect(escalating.warnings.some((w) => w.includes('Maior atraso de agendamento'))).toBe(true);
      expect(escalating.warnings.some((w) => w.includes('Escalada progressiva de atraso') && w.includes('6 aumento(s) consecutivo(s)'))).toBe(true);
      expect(escalating.notices).toEqual([]);

      // Controle negativo 1: deriva pequena (< 4h) não gera alerta de escalada
      const smallDrift = evaluateScheduledWorkflowCadence(
        [
          { id: 1, run_number: 1, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-01T05:17:00Z' },
          { id: 2, run_number: 2, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-02T05:23:00Z' },
          { id: 3, run_number: 3, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-03T05:29:00Z' },
          { id: 4, run_number: 4, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-04T05:35:00Z' },
        ],
        { now: new Date('2026-12-04T08:00:00Z') }
      );
      expect(smallDrift.consecutiveDelayIncreases).toBe(3);
      expect(smallDrift.escalationDetected).toBe(false);
      expect(smallDrift.warnings).toEqual([]);

      // Controle negativo 2: recuperação recente quebra a sequência crescente
      const recovered = evaluateScheduledWorkflowCadence(
        [
          { id: 1, run_number: 1, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-01T05:17:00Z' },
          { id: 2, run_number: 2, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-02T10:17:00Z' },
          { id: 3, run_number: 3, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-03T19:17:00Z' },
          { id: 4, run_number: 4, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-04T06:17:00Z' },
        ],
        { now: new Date('2026-12-04T08:00:00Z') }
      );
      expect(recovered.consecutiveDelayIncreases).toBe(0);
      expect(recovered.escalationDetected).toBe(false);
    });

    it('CLI --from-snapshot imprime síntese de cadência e alerta de escalada para Load Tests (k6)', () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-k6-cli-'));
      try {
        const logsDir = path.join(tmpDir, 'logs');
        fs.mkdirSync(logsDir, { recursive: true });
        const snap = buildActionsSnapshot({
          repo: 'caminhar-deus/Caminhar',
          capturedAt: '2026-12-10T21:32:17.491Z',
          sevenDaysAgo: '2026-12-03T21:32:09.322Z',
          runsResult: {
            totalCount: 7,
            pagesFetched: 1,
            truncated: false,
            recentRuns: [
              { id: 68, run_number: 68, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-10T19:45:51Z', html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/68' },
              { id: 67, run_number: 67, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-09T17:57:37Z', html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/67' },
              { id: 66, run_number: 66, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-08T15:33:22Z', html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/66' },
              { id: 65, run_number: 65, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-07T15:30:44Z', html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/65' },
              { id: 64, run_number: 64, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-06T13:35:56Z', html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/64' },
              { id: 63, run_number: 63, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-05T13:25:03Z', html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/63' },
              { id: 62, run_number: 62, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-04T05:17:04Z', html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/62' },
            ],
          },
        });
        fs.writeFileSync(path.join(logsDir, 'snap.json'), JSON.stringify(snap), 'utf8');

        const out = execFileSync(
          process.execPath,
          [diagScriptPath, '--from-snapshot', 'logs/snap.json'],
          { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8' }
        );
        expect(out).toContain('⏱️ Cadência (Load Tests (k6)): 7 schedule | 0 manual | atraso mediana +11.2h | máx +15.5h | maior intervalo 32.1h | tendência +1.0h → +15.5h (6 aumento(s) consecutivo(s)) | slots omitidos: 0');
        expect(out).toContain('⏱️ Alertas de cadência (Load Tests (k6)):');
        expect(out).toContain('Escalada progressiva de atraso em "Load Tests (k6)"');
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('emite nota informativa (notices) para atraso moderado estabilizado (6h–12h) sem gerar alerta crítico nem duplicar acima de 12h', () => {
      const stabilizedRuns = [
        { id: 77, run_number: 77, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-18T10:36:13Z' },
        { id: 78, run_number: 78, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-19T10:05:44Z' },
        { id: 79, run_number: 79, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-20T10:11:22Z' },
        { id: 80, run_number: 80, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-21T11:53:47Z' },
        { id: 81, run_number: 81, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-22T11:41:17Z' },
        { id: 82, run_number: 82, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-23T11:32:21Z' },
        { id: 83, run_number: 83, name: 'Load Tests (k6)', event: 'schedule', head_branch: 'main', conclusion: 'success', status: 'completed', created_at: '2026-12-24T11:34:51Z' },
      ];

      const stabilized = evaluateScheduledWorkflowCadence(stabilizedRuns, {
        now: new Date('2026-12-24T20:07:39Z'),
      });
      expect(stabilized.warnings).toEqual([]);
      expect(stabilized.notices).toHaveLength(1);
      expect(stabilized.notices[0]).toContain('Atraso moderado estabilizado em "Load Tests (k6)"');
      expect(stabilized.notices[0]).toContain('+7.3h');
      expect(stabilized.notices[0]).toContain('+7.6h');

      // Controle negativo 1: atraso < 6h não emite notice nem warning
      const healthy = evaluateScheduledWorkflowCadence(
        [
          { id: 1, run_number: 1, name: 'Load Tests (k6)', event: 'schedule', conclusion: 'success', created_at: '2026-12-24T05:30:00Z' },
        ],
        { now: new Date('2026-12-24T12:00:00Z') }
      );
      expect(healthy.warnings).toEqual([]);
      expect(healthy.notices).toEqual([]);

      // Validação CLI end-to-end para atraso moderado estabilizado e contador consoleLogs
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-k6-moderate-'));
      try {
        const logsDir = path.join(tmpDir, 'logs');
        fs.mkdirSync(logsDir, { recursive: true });
        const snap = buildActionsSnapshot({
          repo: 'caminhar-deus/Caminhar',
          capturedAt: '2026-12-24T20:07:39.391Z',
          sevenDaysAgo: '2026-12-17T20:07:33.455Z',
          runsResult: {
            totalCount: 7,
            pagesFetched: 1,
            truncated: false,
            recentRuns: stabilizedRuns,
          },
        });
        expect(snap.scheduleCadence.notices).toHaveLength(1);
        fs.writeFileSync(path.join(logsDir, 'snap.json'), JSON.stringify(snap), 'utf8');
        fs.writeFileSync(
          path.join(logsDir, 'tests-output.log'),
          '  console.log\n    bloco 1\nTest Suites: 1 passed, 1 of 1 total\n',
          'utf8'
        );

        const out = execFileSync(
          process.execPath,
          [diagScriptPath, '--from-snapshot', 'logs/snap.json'],
          { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8' }
        );
        expect(out).toContain('ℹ️ Observações de cadência (Load Tests (k6)):');
        expect(out).toContain('Atraso moderado estabilizado em "Load Tests (k6)"');
        expect(out).not.toContain('Alertas de cadência');
        expect(out).toContain('ℹ️ Logs informativos: 1 bloco(s) de console.log');
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('detecta apagão total (0 runs do k6) na CLI quando load-tests.yml existe no repo', () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-k6-outage-'));
      try {
        const workflowsDir = path.join(tmpDir, '.github', 'workflows');
        const logsDir = path.join(tmpDir, 'logs');
        fs.mkdirSync(workflowsDir, { recursive: true });
        fs.mkdirSync(logsDir, { recursive: true });
        fs.writeFileSync(path.join(workflowsDir, 'load-tests.yml'), 'name: Load Tests (k6)\n', 'utf8');

        const outageSnap = buildActionsSnapshot({
          repo: 'caminhar-deus/Caminhar',
          capturedAt: '2026-12-03T10:00:00.000Z',
          sevenDaysAgo: '2026-11-26T10:00:00.000Z',
          runsResult: {
            totalCount: 1,
            pagesFetched: 1,
            truncated: false,
            recentRuns: [
              {
                id: 700,
                run_number: 220,
                name: 'Lint & Test Coverage Gate',
                event: 'push',
                head_branch: 'main',
                conclusion: 'success',
                status: 'completed',
                created_at: '2026-12-03T09:00:00Z',
                html_url: 'https://github.com/caminhar-deus/Caminhar/actions/runs/700',
              },
            ],
          },
        });
        expect(outageSnap.scheduleCadence.total).toBe(0);
        expect(outageSnap.scheduleCadence.warnings[0]).toContain('Nenhuma execução');

        fs.writeFileSync(path.join(logsDir, 'snap.json'), JSON.stringify(outageSnap), 'utf8');
        const out = execFileSync(
          process.execPath,
          [diagScriptPath, '--from-snapshot', 'logs/snap.json'],
          { cwd: tmpDir, env: { ...process.env, GITHUB_TOKEN: '' }, encoding: 'utf8' }
        );
        expect(out).toContain('Alertas de cadência (Load Tests (k6))');
        expect(out).toContain('Nenhuma execução de "Load Tests (k6)"');
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('evaluateLocalLogFreshness e summarizeCronLogHealth detectam SHA defasado e rotação necessária', () => {
      expect(evaluateLocalLogFreshness({ gitSha: '90b7e1d9' }, '90b7e1d9')).toEqual({
        checked: true,
        stale: false,
        logSha: '90b7e1d9',
        headSha: '90b7e1d9',
      });
      expect(evaluateLocalLogFreshness({ gitSha: '4368c67d' }, '90b7e1d9').stale).toBe(true);
      expect(evaluateLocalLogFreshness({ gitSha: 'unknown' }, '90b7e1d9').checked).toBe(false);

      expect(summarizeCronLogHealth('AUDITORIA DO GITHUB ACTIONS\nok', 1024)).toEqual({
        runCount: 1,
        byteSize: 1024,
        needsRotation: false,
      });
      expect(
        summarizeCronLogHealth(
          'AUDITORIA DO GITHUB ACTIONS\nAUDITORIA DO GITHUB ACTIONS\nAUDITORIA DO GITHUB ACTIONS\n',
          4096
        ).needsRotation
      ).toBe(true);
    });
  });

  describe('run-with-log.js (execução real)', () => {
    const wrapperPath = path.resolve(process.cwd(), 'scripts/diagnostics/run-with-log.js');

    it('grava [log-meta] de início e fim e preserva exit code 0', () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-run-with-log-'));
      try {
        const logRel = path.join(tmpDir, 'ok.log');
        execFileSync(
          process.execPath,
          [wrapperPath, logRel, '--', process.execPath, '-e', 'console.log("ok-run")'],
          { encoding: 'utf8' }
        );
        const content = fs.readFileSync(logRel, 'utf8');
        const meta = parseLogMeta(content);
        expect(content).toContain('ok-run');
        expect(meta.startedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
        expect(meta.finishedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
        expect(meta.gitSha).toBeTruthy();
        expect(meta.exitCode).toBe(0);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('preserva exit code diferente de zero (exit code 2)', () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-run-with-log-'));
      try {
        const logRel = path.join(tmpDir, 'fail.log');
        let caught = null;
        try {
          execFileSync(
            process.execPath,
            [wrapperPath, logRel, '--', process.execPath, '-e', 'console.error("falha-simulada"); process.exit(2);'],
            { encoding: 'utf8', stdio: 'pipe' }
          );
        } catch (err) {
          caught = err;
        }
        expect(caught).not.toBeNull();
        expect(caught.status).toBe(2);
        const content = fs.readFileSync(logRel, 'utf8');
        const meta = parseLogMeta(content);
        expect(content).toContain('falha-simulada');
        expect(meta.exitCode).toBe(2);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });
  });
});
