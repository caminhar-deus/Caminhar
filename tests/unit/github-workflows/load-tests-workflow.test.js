/**
 * Contrato do workflow `.github/workflows/load-tests.yml` e paridade com os
 * scripts de observabilidade/telemetria (`github-actions-helper.js`,
 * `summarize-k6-reports.js` e `test-base.yml`) conforme ADR-0061.
 *
 * @jest-environment node
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from '@jest/globals';
import YAML from 'yaml';
import {
  DEFAULT_K6_SCHEDULE_CRON,
  evaluateScheduledWorkflowCadence,
  parseDailyCronUtc,
} from '../../../scripts/diagnostics/github-actions-helper.js';
import { buildScheduleMeta } from '../../../scripts/summarize-k6-reports.js';

const ROOT_DIR = process.cwd();
const LOAD_TESTS_WORKFLOW_PATH = path.resolve(ROOT_DIR, '.github/workflows/load-tests.yml');
const TEST_BASE_WORKFLOW_PATH = path.resolve(ROOT_DIR, '.github/workflows/test-base.yml');

function carregarYaml(filePath) {
  return YAML.parse(fs.readFileSync(filePath, 'utf8'));
}

describe('load-tests.yml — contrato de agendamento, segurança e observabilidade (ADR-0061)', () => {
  const wf = carregarYaml(LOAD_TESTS_WORKFLOW_PATH);
  const baseWf = carregarYaml(TEST_BASE_WORKFLOW_PATH);

  it('mantém nome, cron único com minuto != 0 e workflow_dispatch manual sem push/PR', () => {
    expect(wf.name).toBe('Load Tests (k6)');
    expect(wf.on.push).toBeUndefined();
    expect(wf.on.pull_request).toBeUndefined();

    expect(Array.isArray(wf.on.schedule)).toBe(true);
    expect(wf.on.schedule).toHaveLength(1);

    const cronExpr = wf.on.schedule[0]?.cron;
    const parsedCron = parseDailyCronUtc(cronExpr);
    expect(parsedCron).not.toBeNull();
    // Minuto != 0 evita disputar o pico do topo da hora no agendador do GitHub.
    expect(parsedCron.minuteUtc).not.toBe(0);

    const dispatchInputs = wf.on.workflow_dispatch?.inputs;
    expect(dispatchInputs).toBeDefined();
    expect(dispatchInputs['admin-username']?.default).toBe('admin');
    expect(dispatchInputs['admin-password']?.default).toBe('password123');
    expect(dispatchInputs['seed-db']?.default).toBe(true);
  });

  it('mantém paridade exata do cron entre YAML, helper de cadência e summarize-k6-reports', () => {
    const cronExpr = wf.on.schedule[0]?.cron;
    const parsedCron = parseDailyCronUtc(cronExpr);

    expect(cronExpr).toBe(DEFAULT_K6_SCHEDULE_CRON);
    expect(parsedCron).toEqual({
      minuteUtc: 17,
      hourUtc: 4,
      label: '04:17 UTC',
    });

    const probeTimestamp = '2026-12-04T05:17:04Z';
    const cadenceFromDefault = evaluateScheduledWorkflowCadence(
      [
        {
          id: 1,
          run_number: 62,
          name: 'Load Tests (k6)',
          event: 'schedule',
          conclusion: 'success',
          created_at: probeTimestamp,
        },
      ],
      { now: new Date('2026-12-04T06:00:00Z') }
    );
    const cadenceFromYaml = evaluateScheduledWorkflowCadence(
      [
        {
          id: 1,
          run_number: 62,
          name: 'Load Tests (k6)',
          event: 'schedule',
          conclusion: 'success',
          created_at: probeTimestamp,
        },
      ],
      {
        now: new Date('2026-12-04T06:00:00Z'),
        scheduledHourUtc: parsedCron.hourUtc,
        scheduledMinuteUtc: parsedCron.minuteUtc,
      }
    );
    expect(cadenceFromDefault.maxDelayHours).toBeCloseTo(cadenceFromYaml.maxDelayHours, 6);

    const meta = buildScheduleMeta({
      GITHUB_EVENT_NAME: 'schedule',
      GITHUB_RUN_CREATED_AT: probeTimestamp,
    });
    expect(meta.scheduledLabel).toBe(parsedCron.label);
    expect(meta.delayHours).toBeCloseTo(cadenceFromYaml.maxDelayHours, 6);
  });

  it('garante concurrency sem cancelamento em voo e permissão mínima contents: read', () => {
    expect(wf.concurrency).toEqual({
      group: '${{ github.workflow }}',
      'cancel-in-progress': false,
    });
    expect(wf.permissions).toEqual({ contents: 'read' });
  });

  it('configura o job load-tests via test-base.yml com resumo k6 antes do upload de artifacts', () => {
    const job = wf.jobs['load-tests'];
    expect(job).toBeDefined();
    expect(job.uses).toBe('./.github/workflows/test-base.yml');
    expect(job.with['test-type']).toBe('load');
    expect(job.with['run-command']).toBe('npm run test:load:safe');
    expect(job.with['skip-k6']).toBe(false);
    expect(job.with['skip-db-setup']).toBe(false);
    expect(job.with['timeout-minutes']).toBe(60);
    expect(String(job.with['seed-db'])).toContain("github.event_name == 'schedule'");
    expect(String(job.with['admin-username'])).toContain("'admin'");
    expect(String(job.with['admin-password'])).toContain("'password123'");

    const extraSteps = String(job.with['extra-steps']);
    expect(extraSteps).toContain('mkdir -p reports/k6-summaries');
    expect(extraSteps).toContain('node scripts/summarize-k6-reports.js');
    // O step summary não é exposto pela API: o digest é copiado para o diretório
    // publicado no artifact `k6-load-test-reports` (depois de ser gerado).
    expect(extraSteps).toContain(
      'cp "$GITHUB_STEP_SUMMARY" reports/k6-summaries/summary.md'
    );
    expect(extraSteps.indexOf('summarize-k6-reports.js')).toBeLessThan(
      extraSteps.indexOf('summary.md')
    );

    const baseSteps = baseWf.jobs['run-tests'].steps;
    const extraIdx = baseSteps.findIndex((step) => step.name === 'Extra Steps');
    const uploadIdx = baseSteps.findIndex((step) => step.name === 'Upload k6 Reports');
    expect(extraIdx).toBeGreaterThan(-1);
    expect(uploadIdx).toBeGreaterThan(extraIdx);
    expect(String(baseSteps[extraIdx].if)).toContain('always()');
    expect(String(baseSteps[uploadIdx].if)).toContain('always()');
    expect(baseSteps[uploadIdx].with['retention-days']).toBe(30);
    expect(baseSteps[uploadIdx].with['if-no-files-found']).toBe('ignore');
  });
});
