#!/usr/bin/env node

/**
 * Guard bloqueante de execução integral das suítes Jest sem skips (`jest.config.db.js`
 * / ADR-0039 e suíte principal jsdom / ADR-0060).
 *
 * Falha com exit code 1 se a saída do Jest estiver ausente/vazia, se não
 * contiver o resumo final `Test Suites:` / `Tests:` (ex.: `2>&1` omitido),
 * se houver qualquer suíte/teste falho, ou se houver qualquer skip (total ou
 * parcial) no CI.
 *
 * Uso:
 *   node scripts/diagnostics/check-db-suites-ran.js coverage-db-output.txt
 *   node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom coverage-output.txt
 */

import fs from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';

const DEFAULT_DB_LOG_REL = 'coverage-db-output.txt';
const DEFAULT_JSDOM_LOG_REL = 'coverage-output.txt';

/**
 * Extrai contadores numéricos de uma linha de resumo do Jest (`Test Suites:` ou `Tests:`).
 * @param {string} line
 * @returns {{ failed: number, skipped: number, passed: number, total: number }}
 */
function parseJestSummaryCounts(line) {
  const readCount = (label) => {
    const match = line.match(new RegExp(`(\\d+)\\s+${label}\\b`, 'i'));
    return match ? Number.parseInt(match[1], 10) : 0;
  };
  const totalMatch = line.match(/(\d+)\s+total\b/i);
  return {
    failed: readCount('failed'),
    skipped: readCount('skipped'),
    passed: readCount('passed'),
    total: totalMatch ? Number.parseInt(totalMatch[1], 10) : 0,
  };
}

/**
 * Analisa a saída capturada do Jest para garantir execução integral sem falhas ou skips.
 * @param {string} content
 * @param {{ suiteLabel?: string }} [options]
 */
export function analyzeJestSuitesOutput(content, { suiteLabel = '*.db.test.js' } = {}) {
  const clean = stripVTControlCharacters(String(content || ''));
  const reasons = [];
  const labelSuffix = suiteLabel
    ? (suiteLabel === '*.db.test.js' ? ` ${suiteLabel}` : ` — ${suiteLabel}`)
    : '';

  if (!clean.trim()) {
    return {
      ok: false,
      reasons: ['Saída do Jest vazia — resumo de execução indisponível.'],
      suites: null,
      tests: null,
    };
  }

  const lines = clean.split(/\r?\n/);
  const suiteLine = [...lines].reverse().find((line) => /^\s*Test Suites:\s*/.test(line));
  const testsLine = [...lines].reverse().find((line) => /^\s*Tests:\s*/.test(line));

  if (!suiteLine) {
    reasons.push('Linha de resumo "Test Suites:" ausente na saída (verifique redirecionamento 2>&1).');
  }
  if (!testsLine) {
    reasons.push('Linha de resumo "Tests:" ausente na saída (verifique redirecionamento 2>&1).');
  }

  const suites = suiteLine ? parseJestSummaryCounts(suiteLine) : null;
  const tests = testsLine ? parseJestSummaryCounts(testsLine) : null;

  if (suites) {
    if (suites.passed < 1) {
      reasons.push(`Nenhuma suíte${labelSuffix} foi aprovada (${suiteLine.trim()}).`);
    }
    if (suites.skipped > 0) {
      reasons.push(`Skip detectado em ${suites.skipped} suíte(s)${labelSuffix} (${suiteLine.trim()}).`);
    }
    if (suites.failed > 0) {
      reasons.push(`Falha detectada em ${suites.failed} suíte(s)${labelSuffix} (${suiteLine.trim()}).`);
    }
  }

  if (tests) {
    if (tests.passed < 1) {
      reasons.push(`Nenhum teste${labelSuffix} foi aprovado (${testsLine.trim()}).`);
    }
    if (tests.skipped > 0) {
      reasons.push(`Skip detectado em ${tests.skipped} teste(s)${labelSuffix} (${testsLine.trim()}).`);
    }
    if (tests.failed > 0) {
      reasons.push(`Falha detectada em ${tests.failed} teste(s)${labelSuffix} (${testsLine.trim()}).`);
    }
  }

  return {
    ok: reasons.length === 0,
    reasons,
    suites,
    tests,
  };
}

/**
 * Analisa a saída capturada do Jest para suítes `*.db.test.js`.
 * @param {string} content
 */
export function analyzeDbSuitesOutput(content) {
  return analyzeJestSuitesOutput(content, { suiteLabel: '*.db.test.js' });
}

function parseGuardArgs(argv = []) {
  let mode = 'db';
  let targetRel = null;
  const args = Array.isArray(argv) ? argv : [];

  for (let i = 0; i < args.length; i += 1) {
    const arg = String(args[i]);
    if (!arg || arg === '--') continue;

    if (arg === '--mode') {
      const next = args[i + 1];
      if (!next) {
        return { valid: false, error: 'Valor ausente para --mode (use "db" ou "jsdom").' };
      }
      mode = String(next);
      i += 1;
      continue;
    }

    if (arg.startsWith('--mode=')) {
      mode = arg.slice('--mode='.length).trim();
      continue;
    }

    if (!arg.startsWith('--') && !targetRel) {
      targetRel = arg;
    }
  }

  if (mode !== 'db' && mode !== 'jsdom') {
    return { valid: false, error: `Modo inválido "${mode}" (use "db" ou "jsdom").` };
  }

  return {
    valid: true,
    mode,
    targetRel: targetRel || (mode === 'jsdom' ? DEFAULT_JSDOM_LOG_REL : DEFAULT_DB_LOG_REL),
  };
}

/**
 * Ponto de entrada CLI fail-closed.
 * @param {string[]} [argv=process.argv.slice(2)]
 */
export function main(argv = process.argv.slice(2)) {
  const parsed = parseGuardArgs(argv);
  if (!parsed.valid) {
    console.error(`❌ ${parsed.error}`);
    process.exit(1);
    return;
  }

  const { mode, targetRel } = parsed;
  const isJsdom = mode === 'jsdom';
  const targetAbs = path.resolve(process.cwd(), targetRel);

  if (!fs.existsSync(targetAbs)) {
    const missingLabel = isJsdom ? 'Jest' : 'Jest DB';
    console.error(`❌ Arquivo de saída do ${missingLabel} não encontrado: ${targetRel}`);
    process.exit(1);
    return;
  }

  const content = fs.readFileSync(targetAbs, 'utf8');
  const analysis = analyzeJestSuitesOutput(content, {
    suiteLabel: isJsdom ? 'suíte principal (jsdom)' : '*.db.test.js',
  });

  if (!analysis.ok) {
    const failHeader = isJsdom
      ? '❌ Suíte principal (jsdom) não executou integralmente sem skips:'
      : '❌ Suítes com banco real (*.db.test.js) não executaram integralmente:';
    console.error(failHeader);
    for (const reason of analysis.reasons) {
      console.error(`  - ${reason}`);
    }
    process.exit(1);
    return;
  }

  const okHeader = isJsdom
    ? '✅ Suíte principal (jsdom) executou integralmente sem skips'
    : '✅ Suítes com banco real executaram integralmente sem skips';
  console.log(
    `${okHeader} `
    + `(${analysis.suites.passed}/${analysis.suites.total} suítes, `
    + `${analysis.tests.passed}/${analysis.tests.total} testes).`
  );
}

if (process.argv[1] && process.argv[1].endsWith('check-db-suites-ran.js')) {
  main();
}
