#!/usr/bin/env node

/**
 * Guard bloqueante da suíte de banco real (`jest.config.db.js` / ADR-0039).
 *
 * Falha com exit code 1 se a saída do Jest estiver ausente/vazia, se não
 * contiver o resumo final `Test Suites:` / `Tests:` (ex.: `2>&1` omitido),
 * se houver qualquer suíte/teste falho, ou se houver qualquer skip (total ou
 * parcial) de suíte ou teste `*.db.test.js` no CI.
 *
 * Uso:
 *   node scripts/diagnostics/check-db-suites-ran.js coverage-db-output.txt
 */

import fs from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';

const DEFAULT_LOG_REL = 'coverage-db-output.txt';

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
 * Analisa a saída capturada do Jest para suítes `*.db.test.js`.
 * @param {string} content
 */
export function analyzeDbSuitesOutput(content) {
  const clean = stripVTControlCharacters(String(content || ''));
  const reasons = [];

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
      reasons.push(`Nenhuma suíte *.db.test.js foi aprovada (${suiteLine.trim()}).`);
    }
    if (suites.skipped > 0) {
      reasons.push(`Skip detectado em ${suites.skipped} suíte(s) *.db.test.js (${suiteLine.trim()}).`);
    }
    if (suites.failed > 0) {
      reasons.push(`Falha detectada em ${suites.failed} suíte(s) *.db.test.js (${suiteLine.trim()}).`);
    }
  }

  if (tests) {
    if (tests.passed < 1) {
      reasons.push(`Nenhum teste *.db.test.js foi aprovado (${testsLine.trim()}).`);
    }
    if (tests.skipped > 0) {
      reasons.push(`Skip detectado em ${tests.skipped} teste(s) *.db.test.js (${testsLine.trim()}).`);
    }
    if (tests.failed > 0) {
      reasons.push(`Falha detectada em ${tests.failed} teste(s) *.db.test.js (${testsLine.trim()}).`);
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
 * Ponto de entrada CLI fail-closed.
 * @param {string[]} [argv=process.argv.slice(2)]
 */
export function main(argv = process.argv.slice(2)) {
  const targetRel = argv.find((arg) => arg && arg !== '--') || DEFAULT_LOG_REL;
  const targetAbs = path.resolve(process.cwd(), targetRel);

  if (!fs.existsSync(targetAbs)) {
    console.error(`❌ Arquivo de saída do Jest DB não encontrado: ${targetRel}`);
    process.exit(1);
    return;
  }

  const content = fs.readFileSync(targetAbs, 'utf8');
  const analysis = analyzeDbSuitesOutput(content);

  if (!analysis.ok) {
    console.error('❌ Suítes com banco real (*.db.test.js) não executaram integralmente:');
    for (const reason of analysis.reasons) {
      console.error(`  - ${reason}`);
    }
    process.exit(1);
    return;
  }

  console.log(
    `✅ Suítes com banco real executaram integralmente sem skips `
    + `(${analysis.suites.passed}/${analysis.suites.total} suítes, `
    + `${analysis.tests.passed}/${analysis.tests.total} testes).`
  );
}

if (process.argv[1] && process.argv[1].endsWith('check-db-suites-ran.js')) {
  main();
}
