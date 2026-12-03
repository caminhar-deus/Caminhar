#!/usr/bin/env node

/**
 * Digest da auditoria de dependências (`npm audit --audit-level=high --json`)
 * para o `$GITHUB_STEP_SUMMARY` (`5.17`).
 *
 * CONTRATO DE EXIT CODE: este script NUNCA falha o job. A política atual do
 * workflow mantêm `continue-on-error: true`, portanto ausências ou falhas no
 * relatório JSON geram apenas aviso legível no summary e saída `0`.
 *
 * Uso:
 *   node scripts/diagnostics/summarize-npm-audit.js [arquivo-json]
 */

import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_REPORT_REL = 'npm-audit-report.json';
const MAX_PACKAGE_LINES = 15;

/**
 * Interpreta o payload JSON do `npm audit --json` (npm v7+).
 * @param {string} raw
 */
export function parseAuditJson(raw) {
  if (!raw || !String(raw).trim()) {
    return {
      status: 'unavailable',
      message: 'Relatório JSON do npm audit está vazio ou indisponível.',
    };
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (error) {
    return {
      status: 'unavailable',
      message: `Não foi possível interpretar o JSON do npm audit (${error.message}).`,
    };
  }

  const metaVulns = data?.metadata?.vulnerabilities;
  if (!metaVulns || typeof metaVulns !== 'object') {
    if (data?.error) {
      return {
        status: 'unavailable',
        message: `npm audit retornou erro de consulta (${data.error.summary || data.error.code || 'erro desconhecido'}).`,
      };
    }
    return {
      status: 'unavailable',
      message: 'Estrutura metadata.vulnerabilities ausente no relatório do npm audit.',
    };
  }

  const counts = {
    critical: Number(metaVulns.critical || 0),
    high: Number(metaVulns.high || 0),
    moderate: Number(metaVulns.moderate || 0),
    low: Number(metaVulns.low || 0),
    info: Number(metaVulns.info || 0),
    total: Number(metaVulns.total || 0),
  };

  const severityOrder = { critical: 0, high: 1 };
  const affected = [];
  const vulnMap = data?.vulnerabilities && typeof data.vulnerabilities === 'object'
    ? data.vulnerabilities
    : {};

  for (const [pkgName, entry] of Object.entries(vulnMap)) {
    const severity = String(entry?.severity || '').toLowerCase();
    if (severity !== 'critical' && severity !== 'high') continue;

    affected.push({
      name: pkgName,
      severity,
      isDirect: Boolean(entry?.isDirect),
      fixAvailable: Boolean(entry?.fixAvailable),
    });
  }

  affected.sort((a, b) => {
    const sevDiff = (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9);
    return sevDiff !== 0 ? sevDiff : a.name.localeCompare(b.name);
  });

  return {
    status: 'ok',
    counts,
    highOrCriticalPackages: affected,
  };
}

/**
 * Gera o Markdown tabular em pt-BR para o `$GITHUB_STEP_SUMMARY`.
 * @param {ReturnType<typeof parseAuditJson>} parsed
 * @returns {string}
 */
export function buildAuditSummaryMarkdown(parsed) {
  const lines = ['## Segurança de Dependências (npm audit)', ''];

  if (!parsed || parsed.status !== 'ok') {
    lines.push(`⚠️ ${parsed?.message || 'Resumo de auditoria indisponível.'}`);
    return lines.join('\n');
  }

  const { counts, highOrCriticalPackages } = parsed;
  lines.push(
    '| Severidade | Quantidade |',
    '| --- | ---: |',
    `| Critical | ${counts.critical} |`,
    `| High | ${counts.high} |`,
    `| Moderate | ${counts.moderate} |`,
    `| Low | ${counts.low} |`,
    `| Info | ${counts.info} |`,
    `| **Total** | **${counts.total}** |`,
    ''
  );

  const urgentCount = counts.critical + counts.high;
  if (urgentCount === 0 && highOrCriticalPackages.length === 0) {
    lines.push('✅ Nenhuma vulnerabilidade `high` ou `critical` detectada.');
    return lines.join('\n');
  }

  lines.push(
    `⚠️ **${urgentCount} vulnerabilidade(s) \`high\`/\`critical\` reportada(s)** (step configurado com \`continue-on-error: true\`).`
  );

  if (highOrCriticalPackages.length > 0) {
    lines.push('', '### Pacotes afetados (`critical` / `high`)', '');
    for (const pkg of highOrCriticalPackages.slice(0, MAX_PACKAGE_LINES)) {
      const originLabel = pkg.isDirect ? 'direta' : 'transitiva';
      const fixLabel = pkg.fixAvailable ? 'correção disponível' : 'sem correção automática';
      lines.push(`- \`${pkg.name}\` — **${pkg.severity}** (${originLabel}, ${fixLabel})`);
    }
    if (highOrCriticalPackages.length > MAX_PACKAGE_LINES) {
      lines.push(
        `- … +${highOrCriticalPackages.length - MAX_PACKAGE_LINES} pacote(s) adicional(is).`
      );
    }
  }

  return lines.join('\n');
}

function emitMarkdown(markdown, env) {
  const summaryPath = env?.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    fs.appendFileSync(summaryPath, `${markdown}\n`);
    return;
  }
  process.stdout.write(`${markdown}\n`);
}

/**
 * Ponto de entrada CLI fail-safe (sempre exit 0).
 * @param {string[]} [args=process.argv.slice(2)]
 * @param {object} [env=process.env]
 */
export function main(args = process.argv.slice(2), env = process.env) {
  const targetRel = args.find((arg) => arg && arg !== '--') || DEFAULT_REPORT_REL;
  const targetAbs = path.resolve(process.cwd(), targetRel);

  try {
    const raw = fs.existsSync(targetAbs) ? fs.readFileSync(targetAbs, 'utf8') : '';
    const parsed = parseAuditJson(raw);
    const markdown = buildAuditSummaryMarkdown(parsed);
    emitMarkdown(markdown, env);

    if (parsed.status === 'ok') {
      const urgentCount = parsed.counts.critical + parsed.counts.high;
      if (urgentCount > 0) {
        process.stdout.write(
          `::warning::npm audit reportou ${urgentCount} vulnerabilidade(s) high/critical `
          + `(${parsed.counts.critical} critical, ${parsed.counts.high} high — consulta não bloqueante).\n`
        );
      }
    }
  } catch (error) {
    process.stdout.write(
      `⚠️ Falha ao montar o resumo de segurança do npm audit (${error.message}).\n`
    );
  }
}

if (process.argv[1] && process.argv[1].endsWith('summarize-npm-audit.js')) {
  main();
}
