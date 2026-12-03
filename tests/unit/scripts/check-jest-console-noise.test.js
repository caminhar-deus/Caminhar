/** @jest-environment node */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, it, expect } from '@jest/globals';
import {
  analyzeJestConsoleNoise,
  extractConsoleNoiseSamples,
} from '../../../scripts/diagnostics/check-jest-console-noise.js';

const SCRIPT_PATH = path.resolve(
  process.cwd(),
  'scripts/diagnostics/check-jest-console-noise.js'
);

describe('check-jest-console-noise.js — gate anti-ruído do Jest', () => {
  it('aprova log limpo e ignora títulos de spec contendo console.error/warn ou act(...)', () => {
    const cleanLog = [
      'PASS tests/unit/tests-hygiene/console-no-global-assignment.test.js',
      '  ✓ nenhum arquivo sob tests/ faz atribuição direta a console.error (2 ms)',
      '  ✓ emite avisos de paridade Google via console.warn sem expor os Client IDs (1 ms)',
      '  ✓ garante ausência de not wrapped in act(...) após desmontagem (3 ms)',
      'Test Suites: 14 skipped, 257 passed, 257 of 271 total',
      'Tests:       115 skipped, 2371 passed, 2486 total',
    ].join('\n');

    const result = analyzeJestConsoleNoise(cleanLog);
    expect(result.ok).toBe(true);
    expect(result.samples).toEqual([]);
    expect(extractConsoleNoiseSamples(cleanLog)).toEqual([]);
  });

  it('detecta blocos com ANSI escape codes, console.warn, act(...) e navegação jsdom', () => {
    const noisyLog = [
      'FAIL tests/integration/api/customer/orders.test.js',
      '  \u001b[2mconsole.error\u001b[22m',
      '    [CustomerOrders] ❌ Erro ao consultar compras do visitante',
      '      at Object.<anonymous> (pages/api/customer/orders.js:58:12)',
      '  console.warn',
      '    Aviso inesperado de configuração',
      '  Warning: An update to MyComp inside a test was not wrapped in act(...).',
      '  Error: Not implemented: navigation (except hash changes)',
    ].join('\n');

    const result = analyzeJestConsoleNoise(noisyLog);
    expect(result.ok).toBe(false);
    expect(result.summary.consoleErrors).toBe(1);
    expect(result.summary.consoleWarns).toBe(1);
    expect(result.summary.actWarnings).toBe(1);
    expect(result.summary.jsdomNavigationErrors).toBe(1);
    expect(result.samples).toHaveLength(4);
    expect(result.samples[0].excerpt).toContain('console.error');
    expect(result.samples[0].excerpt).toContain('[CustomerOrders]');
  });

  it('CLI real aprova log limpo (exit 0) e reprova log ruidoso, ausente ou vazio (exit 1)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-console-noise-'));
    try {
      const cleanPath = path.join(tmpDir, 'clean.log');
      fs.writeFileSync(
        cleanPath,
        'PASS tests/unit/ok.test.js\nTest Suites: 1 passed, 1 total\n',
        'utf8'
      );

      const okOut = execFileSync(process.execPath, [SCRIPT_PATH, cleanPath], {
        encoding: 'utf8',
      });
      expect(okOut).toContain('Zero ruído de console');

      const noisyPath = path.join(tmpDir, 'noisy.log');
      fs.writeFileSync(
        noisyPath,
        '  console.error\n    Vazamento não filtrado\n',
        'utf8'
      );
      let noisyErr = null;
      try {
        execFileSync(process.execPath, [SCRIPT_PATH, noisyPath], {
          encoding: 'utf8',
          stdio: 'pipe',
        });
      } catch (err) {
        noisyErr = err;
      }
      expect(noisyErr).not.toBeNull();
      expect(noisyErr.status).toBe(1);
      expect(noisyErr.stderr).toContain('Ruído de console detectado');
      expect(noisyErr.stderr).toContain('filterConsoleError');

      const emptyPath = path.join(tmpDir, 'empty.log');
      fs.writeFileSync(emptyPath, '   \n', 'utf8');
      let emptyErr = null;
      try {
        execFileSync(process.execPath, [SCRIPT_PATH, emptyPath], {
          encoding: 'utf8',
          stdio: 'pipe',
        });
      } catch (err) {
        emptyErr = err;
      }
      expect(emptyErr).not.toBeNull();
      expect(emptyErr.status).toBe(1);
      expect(emptyErr.stderr).toContain('vazio');

      const missingPath = path.join(tmpDir, 'missing.log');
      let missingErr = null;
      try {
        execFileSync(process.execPath, [SCRIPT_PATH, missingPath], {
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

  it('repassa argumento posicional via npm run test:check-console-noise -- <arquivo>', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')
    );
    expect(pkg.scripts['test:check-console-noise']).toBe(
      'node scripts/diagnostics/check-jest-console-noise.js'
    );

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-npm-console-noise-'));
    try {
      const cleanPath = path.join(tmpDir, 'clean.log');
      fs.writeFileSync(
        cleanPath,
        'PASS tests/unit/ok.test.js\nTest Suites: 1 passed, 1 total\n',
        'utf8'
      );

      const okOut = execFileSync(
        'npm',
        ['run', 'test:check-console-noise', '--', cleanPath],
        {
          cwd: process.cwd(),
          encoding: 'utf8',
          stdio: 'pipe',
        }
      );
      expect(okOut).toContain('Zero ruído de console');
      expect(okOut).toContain(cleanPath);
      expect(okOut).not.toContain('logs/tests-output.log');

      const noisyPath = path.join(tmpDir, 'noisy.log');
      fs.writeFileSync(
        noisyPath,
        '  console.error\n    Vazamento via npm run\n',
        'utf8'
      );
      let noisyErr = null;
      try {
        execFileSync(
          'npm',
          ['run', 'test:check-console-noise', '--', noisyPath],
          {
            cwd: process.cwd(),
            encoding: 'utf8',
            stdio: 'pipe',
          }
        );
      } catch (err) {
        noisyErr = err;
      }
      expect(noisyErr).not.toBeNull();
      expect(noisyErr.status).toBe(1);
      expect(noisyErr.stderr).toContain('Ruído de console detectado');
      expect(noisyErr.stderr).toContain(noisyPath);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
