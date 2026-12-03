/** @jest-environment node */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { jest, describe, it, expect } from '@jest/globals';
import {
  parseAuditJson,
  buildAuditSummaryMarkdown,
  main,
} from '../../../scripts/diagnostics/summarize-npm-audit.js';

describe('summarize-npm-audit.js — digest de dependências no Step Summary (5.17)', () => {
  it('gera tabela limpa quando não há vulnerabilidades high/critical', () => {
    const parsed = parseAuditJson(
      JSON.stringify({
        metadata: {
          vulnerabilities: { critical: 0, high: 0, moderate: 2, low: 1, info: 0, total: 3 },
        },
        vulnerabilities: {
          lodash: { severity: 'moderate', isDirect: false, fixAvailable: true },
        },
      })
    );

    expect(parsed.status).toBe('ok');
    expect(parsed.highOrCriticalPackages).toEqual([]);

    const md = buildAuditSummaryMarkdown(parsed);
    expect(md).toContain('## Segurança de Dependências (npm audit)');
    expect(md).toContain('| Critical | 0 |');
    expect(md).toContain('| High | 0 |');
    expect(md).toContain('| Moderate | 2 |');
    expect(md).toContain('Nenhuma vulnerabilidade `high` ou `critical` detectada.');
  });

  it('ordena critical antes de high e limita a lista em 15 pacotes', () => {
    const vulns = {};
    for (let i = 1; i <= 16; i += 1) {
      vulns[`pkg-high-${String(i).padStart(2, '0')}`] = {
        severity: 'high',
        isDirect: i === 1,
        fixAvailable: false,
      };
    }
    vulns['pkg-crit-z'] = { severity: 'critical', isDirect: true, fixAvailable: true };

    const parsed = parseAuditJson(
      JSON.stringify({
        metadata: {
          vulnerabilities: { critical: 1, high: 16, moderate: 0, low: 0, info: 0, total: 17 },
        },
        vulnerabilities: vulns,
      })
    );

    expect(parsed.highOrCriticalPackages[0].name).toBe('pkg-crit-z');
    const md = buildAuditSummaryMarkdown(parsed);
    expect(md).toContain('17 vulnerabilidade(s) `high`/`critical` reportada(s)');
    expect(md).toContain('`pkg-crit-z` — **critical** (direta, correção disponível)');
    expect(md).toContain('+2 pacote(s) adicional(is).');
  });

  it('degrada de forma segura quando o JSON está ausente, inválido ou com erro de rede', () => {
    expect(parseAuditJson('').status).toBe('unavailable');
    expect(parseAuditJson('{ inválido').status).toBe('unavailable');
    const errParsed = parseAuditJson(JSON.stringify({ error: { summary: 'ENOTFOUND registry' } }));
    expect(errParsed.status).toBe('unavailable');
    expect(errParsed.message).toContain('ENOTFOUND registry');

    const md = buildAuditSummaryMarkdown(errParsed);
    expect(md).toContain('⚠️');
    expect(md).toContain('ENOTFOUND registry');
  });

  it('grava em GITHUB_STEP_SUMMARY e só emite ::warning:: quando high/critical > 0', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-audit-summary-'));
    const stdoutSpy = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
    try {
      const reportClean = path.join(tmpDir, 'clean.json');
      const summaryClean = path.join(tmpDir, 'summary-clean.md');
      fs.writeFileSync(
        reportClean,
        JSON.stringify({
          metadata: { vulnerabilities: { critical: 0, high: 0, moderate: 0, low: 0, info: 0, total: 0 } },
          vulnerabilities: {},
        }),
        'utf8'
      );

      main([reportClean], { GITHUB_STEP_SUMMARY: summaryClean });
      expect(fs.readFileSync(summaryClean, 'utf8')).toContain('Nenhuma vulnerabilidade');
      expect(stdoutSpy).not.toHaveBeenCalled();

      const reportWarn = path.join(tmpDir, 'warn.json');
      const summaryWarn = path.join(tmpDir, 'summary-warn.md');
      fs.writeFileSync(
        reportWarn,
        JSON.stringify({
          metadata: { vulnerabilities: { critical: 1, high: 2, moderate: 0, low: 0, info: 0, total: 3 } },
          vulnerabilities: {
            crit: { severity: 'critical', isDirect: true, fixAvailable: true },
          },
        }),
        'utf8'
      );

      main([reportWarn], { GITHUB_STEP_SUMMARY: summaryWarn });
      const warnContent = fs.readFileSync(summaryWarn, 'utf8');
      expect(warnContent).toContain('| Critical | 1 |');
      expect(warnContent).toContain('| High | 2 |');
      expect(stdoutSpy).toHaveBeenCalledWith(expect.stringContaining('::warning::npm audit reportou 3 vulnerabilidade(s)'));
    } finally {
      stdoutSpy.mockRestore();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
