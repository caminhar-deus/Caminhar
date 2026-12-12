/** @jest-environment node */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import yaml from 'js-yaml';
import { describe, it, expect } from '@jest/globals';
import { analyzeDbSuitesOutput, analyzeJestSuitesOutput } from '../../../scripts/diagnostics/check-db-suites-ran.js';
import jestDbConfig from '../../../jest.config.db.js';

const ROOT = process.cwd();
const WORKFLOW_PATH = path.resolve(ROOT, '.github/workflows/test-db-coverage.yml');
const SCRIPT_PATH = path.resolve(ROOT, 'scripts/diagnostics/check-db-suites-ran.js');

describe('test-db-coverage.yml e guard de execução real de banco (5.13)', () => {
  const wf = yaml.load(fs.readFileSync(WORKFLOW_PATH, 'utf8'));
  const steps = wf.jobs['coverage-db'].steps;
  const stepDe = (name) => steps.find((step) => step.name === name);

  it('mantém captura 2>&1, pipefail, menor privilégio e timeout adequado', () => {
    expect(wf.permissions).toEqual({ contents: 'read' });
    expect(wf.concurrency['cancel-in-progress']).toBe("${{ github.event_name == 'pull_request' }}");
    expect(wf.jobs['coverage-db']['timeout-minutes']).toBe(20);

    const runStep = stepDe('Run DB Tests with Coverage');
    expect(runStep.run).toContain('set -o pipefail');
    expect(runStep.run).toContain('npx jest --config jest.config.db.js --ci --coverage 2>&1 | tee coverage-db-output.txt');

    const verifyStep = stepDe('Verify DB Suites Actually Ran');
    expect(verifyStep.run).toContain('node scripts/diagnostics/check-db-suites-ran.js coverage-db-output.txt');

    // ADR-0049: a suíte de banco real também passa pelo gate anti-ruído do
    // ADR-0020, sobre o mesmo arquivo capturado com `2>&1`.
    const noiseStep = stepDe('Verify Zero Jest Console Noise');
    expect(noiseStep).toBeTruthy();
    expect(noiseStep.run).toContain('npm run test:check-console-noise -- coverage-db-output.txt');

    const stepNames = steps.map((step) => step.name);
    expect(stepNames.indexOf('Verify DB Suites Actually Ran'))
      .toBeLessThan(stepNames.indexOf('Verify Zero Jest Console Noise'));
  });

  it('inclui lib/auth/**/*.js e pages/api/admin/stats.js em jest.config.db.js', () => {
    expect(jestDbConfig.collectCoverageFrom).toContain('lib/domain/**/*.js');
    expect(jestDbConfig.collectCoverageFrom).toContain('lib/infra/**/*.js');
    expect(jestDbConfig.collectCoverageFrom).toContain('lib/auth/**/*.js');
    expect(jestDbConfig.collectCoverageFrom).toContain('pages/api/admin/stats.js');
  });

  it('aprova execução integral com ANSI e reprova skip parcial, skip total ou resumo ausente', () => {
    const okOut = [
      '\u001b[1mPASS\u001b[22m tests/integration/domain/orders.db.test.js',
      'Test Suites: \u001b[32m14 passed\u001b[39m, 14 total',
      'Tests:       \u001b[32m115 passed\u001b[39m, 115 total',
      'Snapshots:   0 total',
    ].join('\n');
    expect(analyzeDbSuitesOutput(okOut).ok).toBe(true);

    const totalSkip = [
      'Test Suites: 14 skipped, 0 of 14 total',
      'Tests:       115 skipped, 0 of 115 total',
    ].join('\n');
    const resTotalSkip = analyzeDbSuitesOutput(totalSkip);
    expect(resTotalSkip.ok).toBe(false);
    expect(resTotalSkip.reasons.length).toBeGreaterThanOrEqual(2);

    const partialSuiteSkip = [
      'Test Suites: 1 skipped, 13 passed, 13 of 14 total',
      'Tests:       3 skipped, 112 passed, 112 of 115 total',
    ].join('\n');
    const resPartial = analyzeDbSuitesOutput(partialSuiteSkip);
    expect(resPartial.ok).toBe(false);
    expect(resPartial.reasons.some((r) => r.includes('Skip detectado em 1 suíte(s)'))).toBe(true);
    expect(resPartial.reasons.some((r) => r.includes('Skip detectado em 3 teste(s)'))).toBe(true);

    const noSummaryOnlyCoverage = [
      '----------|---------|----------|---------|---------|',
      'All files |   82.10 |    70.00 |   80.00 |   82.10 |',
    ].join('\n');
    const resNoSummary = analyzeDbSuitesOutput(noSummaryOnlyCoverage);
    expect(resNoSummary.ok).toBe(false);
    expect(resNoSummary.reasons.some((r) => r.includes('Test Suites:'))).toBe(true);
  });

  it('CLI real aprova saída íntegra (exit 0) e reprova skip parcial, ausente ou vazio (exit 1)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-db-guard-'));
    try {
      const okFile = path.join(tmpDir, 'ok.txt');
      fs.writeFileSync(
        okFile,
        'Test Suites: 14 passed, 14 total\nTests:       115 passed, 115 total\n',
        'utf8'
      );
      const stdout = execFileSync(process.execPath, [SCRIPT_PATH, okFile], {
        encoding: 'utf8',
      });
      expect(stdout).toContain('14/14 suítes, 115/115 testes');

      const partialFile = path.join(tmpDir, 'partial.txt');
      fs.writeFileSync(
        partialFile,
        'Test Suites: 1 skipped, 13 passed, 13 of 14 total\nTests:       5 passed, 5 total\n',
        'utf8'
      );
      let partialErr = null;
      try {
        execFileSync(process.execPath, [SCRIPT_PATH, partialFile], {
          encoding: 'utf8',
          stdio: 'pipe',
        });
      } catch (err) {
        partialErr = err;
      }
      expect(partialErr).not.toBeNull();
      expect(partialErr.status).toBe(1);
      expect(partialErr.stderr).toContain('Skip detectado em 1 suíte(s)');

      const emptyFile = path.join(tmpDir, 'empty.txt');
      fs.writeFileSync(emptyFile, '   \n', 'utf8');
      let emptyErr = null;
      try {
        execFileSync(process.execPath, [SCRIPT_PATH, emptyFile], {
          encoding: 'utf8',
          stdio: 'pipe',
        });
      } catch (err) {
        emptyErr = err;
      }
      expect(emptyErr).not.toBeNull();
      expect(emptyErr.status).toBe(1);

      const missingFile = path.join(tmpDir, 'missing.txt');
      let missingErr = null;
      try {
        execFileSync(process.execPath, [SCRIPT_PATH, missingFile], {
          encoding: 'utf8',
          stdio: 'pipe',
        });
      } catch (err) {
        missingErr = err;
      }
      expect(missingErr).not.toBeNull();
      expect(missingErr.status).toBe(1);
      expect(missingErr.stderr).toContain('não encontrado');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('suporta --mode=jsdom para barrar skips na suíte principal preservando mensagens do modo DB', () => {
    const okJsdom = [
      'Test Suites: 270 passed, 270 total',
      'Tests:       2522 passed, 2522 total',
    ].join('\n');
    expect(analyzeJestSuitesOutput(okJsdom, { suiteLabel: 'suíte principal (jsdom)' }).ok).toBe(true);

    const skipJsdom = [
      'Test Suites: 1 skipped, 269 passed, 269 of 270 total',
      'Tests:       2 skipped, 2520 passed, 2520 of 2522 total',
    ].join('\n');
    const skipAnalysis = analyzeJestSuitesOutput(skipJsdom, { suiteLabel: 'suíte principal (jsdom)' });
    expect(skipAnalysis.ok).toBe(false);
    expect(skipAnalysis.reasons.some((r) => r.includes('suíte principal (jsdom)'))).toBe(true);

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-jsdom-guard-'));
    try {
      const okFile = path.join(tmpDir, 'coverage-ok.txt');
      fs.writeFileSync(okFile, okJsdom, 'utf8');
      const stdout = execFileSync(process.execPath, [SCRIPT_PATH, '--mode=jsdom', okFile], {
        encoding: 'utf8',
      });
      expect(stdout).toContain('Suíte principal (jsdom) executou integralmente sem skips (270/270 suítes, 2522/2522 testes).');

      const skipFile = path.join(tmpDir, 'coverage-skip.txt');
      fs.writeFileSync(skipFile, skipJsdom, 'utf8');
      let skipErr = null;
      try {
        execFileSync(process.execPath, [SCRIPT_PATH, '--mode', 'jsdom', skipFile], {
          encoding: 'utf8',
          stdio: 'pipe',
        });
      } catch (err) {
        skipErr = err;
      }
      expect(skipErr).not.toBeNull();
      expect(skipErr.status).toBe(1);
      expect(skipErr.stderr).toContain('Skip detectado em 1 suíte(s)');
      expect(skipErr.stderr).toContain('Skip detectado em 2 teste(s)');

      let invalidModeErr = null;
      try {
        execFileSync(process.execPath, [SCRIPT_PATH, '--mode=invalido', okFile], {
          encoding: 'utf8',
          stdio: 'pipe',
        });
      } catch (err) {
        invalidModeErr = err;
      }
      expect(invalidModeErr).not.toBeNull();
      expect(invalidModeErr.status).toBe(1);
      expect(invalidModeErr.stderr).toContain('Modo inválido');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
