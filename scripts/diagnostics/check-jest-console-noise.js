#!/usr/bin/env node

/**
 * Gate anti-ruído para saídas do Jest (ADR-0020 / OCOR-2026-12-02-03).
 *
 * Falha com exit code 1 se o arquivo estiver ausente/vazio ou se detectar
 * blocos não filtrados de `console.error`, `console.warn`, avisos `act(...)`
 * ou erros `Not implemented: navigation`.
 *
 * Uso:
 *   node scripts/diagnostics/check-jest-console-noise.js logs/tests-output.log
 *   npm run test:check-console-noise -- coverage-output.txt
 */

import fs from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { summarizeJestLog } from './github-actions-helper.js';

const DEFAULT_LOG_REL = 'logs/tests-output.log';
const SPEC_OR_SUITE_LINE_RE = /^\s*(?:✓|✔|✕|×|○|(?:PASS|FAIL)\s)/;

/**
 * Extrai amostras legíveis dos primeiros blocos de ruído encontrados no log.
 * @param {string} content
 * @param {number} [maxSamples=5]
 * @returns {Array<{lineNumber: number, excerpt: string}>}
 */
export function extractConsoleNoiseSamples(content, maxSamples = 5) {
  const clean = stripVTControlCharacters(String(content || ''));
  const lines = clean.split(/\r?\n/);
  const samples = [];

  for (let i = 0; i < lines.length && samples.length < maxSamples; i += 1) {
    const line = lines[i];
    const isConsoleBlock = /^\s*console\.(?:error|warn)\b/.test(line);
    const isRuntimeNoise = !SPEC_OR_SUITE_LINE_RE.test(line)
      && (line.includes('not wrapped in act(') || line.includes('Not implemented: navigation'));

    if (!isConsoleBlock && !isRuntimeNoise) {
      continue;
    }

    const excerpt = lines
      .slice(i, i + 4)
      .map((entry) => entry.trimEnd())
      .filter((entry, idx) => idx === 0 || entry.trim() !== '')
      .join('\n');

    samples.push({ lineNumber: i + 1, excerpt });
  }

  return samples;
}

/**
 * Analisa uma saída do Jest (com eventual formatação ANSI) e consolida os
 * contadores de ruído de console mais amostras de contexto.
 * @param {string} content
 */
export function analyzeJestConsoleNoise(content) {
  const clean = stripVTControlCharacters(String(content || ''));
  const summary = summarizeJestLog(clean);
  const samples = summary.hasConsoleNoise ? extractConsoleNoiseSamples(clean) : [];

  return {
    ok: !summary.hasConsoleNoise,
    summary,
    samples,
  };
}

/**
 * Ponto de entrada CLI para validação fail-closed em scripts locais e CI.
 * @param {string[]} [argv=process.argv.slice(2)]
 */
export function main(argv = process.argv.slice(2)) {
  const targetRel = argv.find((arg) => arg && arg !== '--') || DEFAULT_LOG_REL;
  const targetAbs = path.resolve(process.cwd(), targetRel);

  if (!fs.existsSync(targetAbs)) {
    console.error(`❌ Arquivo de log não encontrado: ${targetRel}`);
    process.exit(1);
    return;
  }

  const content = fs.readFileSync(targetAbs, 'utf8');
  if (!content.trim()) {
    console.error(`❌ Arquivo de log vazio: ${targetRel} (impossível validar ruído de console).`);
    process.exit(1);
    return;
  }

  const { ok, summary, samples } = analyzeJestConsoleNoise(content);
  if (!ok) {
    console.error(
      `❌ Ruído de console detectado em ${targetRel}: `
      + `console.error=${summary.consoleErrors}, console.warn=${summary.consoleWarns}, `
      + `act=${summary.actWarnings}, jsdom_nav=${summary.jsdomNavigationErrors}`
    );
    for (const sample of samples) {
      console.error(`\n[linha ${sample.lineNumber}]\n${sample.excerpt}`);
    }
    console.error(
      '\nℹ️ Envolva logs esperados com filterConsoleError/filterConsoleWarn de tests/helpers/console.js '
      + '(com mockRestore em finally) e corrija avisos reais de act()/navegação (ADR-0020).'
    );
    process.exit(1);
    return;
  }

  console.log(
    `✅ Zero ruído de console em ${targetRel} `
    + `(console.error=0, console.warn=0, act=0, jsdom_nav=0).`
  );
}

if (process.argv[1] && process.argv[1].endsWith('check-jest-console-noise.js')) {
  main();
}
