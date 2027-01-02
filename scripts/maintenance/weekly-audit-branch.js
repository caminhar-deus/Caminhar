/**
 * Isolamento operacional das auditorias semanais agendadas do Antigravity (ADR-0071 / OC-54).
 *
 * Gerencia worktrees temporários em `.audit-worktree/<chave>` ligados à branch local
 * dedicada `audit/semanal-AAAA-MM-DD`, garantindo commit local rastreável sem `git push`
 * e mantendo a branch `main` intocada até revisão e integração manual pelo dono.
 *
 * Uso CLI:
 *   node scripts/maintenance/weekly-audit-branch.js prepare --audit <chave> [--date AAAA-MM-DD] [--base main] [--json]
 *   node scripts/maintenance/weekly-audit-branch.js commit  --audit <chave> [--date AAAA-MM-DD] [--message "..."] [--base main] [--json]
 *   node scripts/maintenance/weekly-audit-branch.js abort   --audit <chave> [--force] [--json]
 *   node scripts/maintenance/weekly-audit-branch.js status  [--base main] [--json]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const WORKTREE_ROOT_DIR = '.audit-worktree';
export const BRANCH_PREFIX = 'audit/semanal-';
export const SAO_PAULO_TZ = 'America/Sao_Paulo';

export const AUDIT_TARGETS = Object.freeze({
  agente: Object.freeze({
    reportPath: 'docs/melhoria_agente.md',
    label: 'Melhoramento de Agente',
    sidecarId: 'melhoramento-de-agente',
  }),
  retorno: Object.freeze({
    reportPath: 'docs/retorno_da_semana.md',
    label: 'Auditoria Semanal de Logs, GitHub Actions, Testes e Oportunidades de Melhoria',
    sidecarId: 'auditoria-semanal-de-logs-github-actions-testes-e-oportunidades-de-melhoria',
  }),
  mercadopago: Object.freeze({
    reportPath: 'docs/melhoria_mercadopago.md',
    label: 'Auditoria Semanal — Fluxo de Integração do Mercado Pago',
    sidecarId: 'auditoria-semanal-fluxo-de-integrao-do-mercado-pago',
  }),
  google: Object.freeze({
    reportPath: 'docs/melhoria_google.md',
    label: 'Auditoria Semanal — Integração com o Google',
    sidecarId: 'auditoria-semanal-integrao-com-o-google',
  }),
  design: Object.freeze({
    reportPath: 'docs/melhoria_design.md',
    label: 'Auditoria Semanal - Design do Projeto',
    sidecarId: 'auditoria-semanal-design-do-projeto',
  }),
  api: Object.freeze({
    reportPath: 'docs/melhoria_API.md',
    label: 'Auditoria Semanal - API',
    sidecarId: 'auditoria-semanal-api',
  }),
});

function toPosixPath(targetPath) {
  return targetPath.split(path.sep).join('/');
}

/**
 * Formata uma data no fuso `America/Sao_Paulo` no formato ISO `AAAA-MM-DD`.
 *
 * @param {Date} [date]
 * @returns {string}
 */
export function formatSaoPauloDate(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error('Data inválida fornecida para formatação.');
  }
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: SAO_PAULO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

/**
 * Valida a chave da auditoria contra `AUDIT_TARGETS` usando `Object.hasOwn`.
 *
 * @param {string} auditKey
 */
export function validateAuditKey(auditKey) {
  if (typeof auditKey !== 'string' || !Object.hasOwn(AUDIT_TARGETS, auditKey)) {
    const valid = Object.keys(AUDIT_TARGETS).join(', ');
    throw new Error(`Chave de auditoria inválida "${String(auditKey)}". Valores aceitos: ${valid}.`);
  }
  return AUDIT_TARGETS[auditKey];
}

/**
 * Valida data no formato `AAAA-MM-DD` e verifica existência real no calendário.
 *
 * @param {string} dateStr
 * @returns {string}
 */
export function validateIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error(`Data inválida "${String(dateStr)}". Esperado formato AAAA-MM-DD.`);
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year
    || utcDate.getUTCMonth() !== month - 1
    || utcDate.getUTCDate() !== day
  ) {
    throw new Error(`Data inexistente no calendário: "${dateStr}".`);
  }
  return dateStr;
}

function validateBranchRefName(branchName, label = 'branch') {
  if (
    typeof branchName !== 'string'
    || !branchName
    || branchName.startsWith('-')
    || branchName.includes('..')
    || /[\s~^:?*[\]\\]/.test(branchName)
  ) {
    throw new Error(`Nome inválido para ${label}: "${String(branchName)}".`);
  }
  return branchName;
}

/**
 * Monta o nome da branch dedicada da semana (`audit/semanal-AAAA-MM-DD`).
 *
 * @param {string} dateStr
 * @returns {string}
 */
export function buildAuditBranchName(dateStr) {
  return `${BRANCH_PREFIX}${validateIsoDate(dateStr)}`;
}

/**
 * Resolve o caminho absoluto do worktree isolado sob `.audit-worktree/<chave>`.
 *
 * @param {string} repoRoot
 * @param {string} auditKey
 * @returns {string}
 */
export function resolveWorktreePath(repoRoot, auditKey) {
  validateAuditKey(auditKey);
  const baseDir = path.resolve(repoRoot, WORKTREE_ROOT_DIR);
  const resolved = path.resolve(baseDir, auditKey);
  if (resolved === baseDir || !resolved.startsWith(`${baseDir}${path.sep}`)) {
    throw new Error(`Caminho de worktree fora do diretório permitido: "${resolved}".`);
  }
  return resolved;
}

/**
 * Interpreta a saída de `git status --porcelain=v1 -z`.
 *
 * @param {string} stdout
 */
export function parsePorcelainZ(stdout) {
  if (!stdout) return [];
  const parts = stdout.split('\0');
  const entries = [];
  for (let i = 0; i < parts.length; i += 1) {
    const raw = parts[i];
    if (!raw) continue;
    const code = raw.slice(0, 2);
    const entryPath = toPosixPath(raw.slice(3));
    const renamedOrCopied = /[RC]/.test(code);
    const originalPath = renamedOrCopied && i + 1 < parts.length
      ? toPosixPath(parts[++i])
      : undefined;
    entries.push({ code, path: entryPath, originalPath, renamedOrCopied });
  }
  return entries;
}

function runGit(cwd, args) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    const stderr = err.stderr ? String(err.stderr).trim() : '';
    const stdout = err.stdout ? String(err.stdout).trim() : '';
    const detail = stderr || stdout || err.message;
    throw new Error(`Falha ao executar git ${args.join(' ')}: ${detail}`, { cause: err });
  }
}

function tryGit(cwd, args) {
  try {
    const stdout = execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, stdout, stderr: '' };
  } catch (err) {
    return {
      ok: false,
      stdout: err.stdout ? String(err.stdout) : '',
      stderr: err.stderr ? String(err.stderr) : err.message,
    };
  }
}

function ensureGitRepoAndBaseBranch(repoRoot, baseBranch) {
  validateBranchRefName(baseBranch, 'branch base');
  const top = tryGit(repoRoot, ['rev-parse', '--show-toplevel']);
  if (!top.ok) {
    throw new Error(`Diretório "${repoRoot}" não é um repositório Git válido.`);
  }
  const refCheck = tryGit(repoRoot, ['show-ref', '--verify', '--quiet', `refs/heads/${baseBranch}`]);
  if (!refCheck.ok) {
    throw new Error(`Branch base "${baseBranch}" não existe localmente em "${repoRoot}".`);
  }
}

function listWorktrees(repoRoot) {
  const output = runGit(repoRoot, ['worktree', 'list', '--porcelain']);
  const worktrees = [];
  let current = null;
  for (const line of output.split(/\r?\n/)) {
    if (!line.trim()) {
      if (current) {
        worktrees.push(current);
        current = null;
      }
      continue;
    }
    if (line.startsWith('worktree ')) {
      if (current) worktrees.push(current);
      current = { path: line.slice('worktree '.length), branch: null, detached: false };
    } else if (current && line.startsWith('branch ')) {
      current.branch = line.slice('branch '.length);
    } else if (current && line === 'detached') {
      current.detached = true;
    }
  }
  if (current) worktrees.push(current);
  return worktrees;
}

function cleanupEmptyWorktreeRoot(repoRoot) {
  const rootDir = path.resolve(repoRoot, WORKTREE_ROOT_DIR);
  if (!fs.existsSync(rootDir)) return;
  if (fs.readdirSync(rootDir).length === 0) {
    fs.rmdirSync(rootDir);
  }
}

function listRefsMatchingPrefix(repoRoot, extraArgs = []) {
  const stdout = runGit(repoRoot, [
    'for-each-ref',
    '--sort=-refname',
    '--format=%(refname:short)',
    ...extraArgs,
    `refs/heads/${BRANCH_PREFIX}*`,
  ]);
  return stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Prepara worktree isolado sob `.audit-worktree/<chave>` na branch `audit/semanal-AAAA-MM-DD`,
 * mantendo a branch `main` intocada.
 */
export function prepareAuditWorktree({
  auditKey,
  date,
  repoRoot = process.cwd(),
  baseBranch = 'main',
  now = new Date(),
}) {
  const target = validateAuditKey(auditKey);
  const resolvedDate = date ? validateIsoDate(date) : formatSaoPauloDate(now);
  const branchName = buildAuditBranchName(resolvedDate);
  ensureGitRepoAndBaseBranch(repoRoot, baseBranch);

  // Limpa apenas metadados administrativos órfãos cujo diretório já não existe.
  runGit(repoRoot, ['worktree', 'prune']);

  const worktreePath = resolveWorktreePath(repoRoot, auditKey);
  if (fs.existsSync(worktreePath)) {
    throw new Error(
      `Worktree já existe em "${worktreePath}". Conclua com "commit" ou descarte explicitamente com "abort".`
    );
  }

  const activeWorktrees = listWorktrees(repoRoot);
  const branchRef = `refs/heads/${branchName}`;
  const branchInUse = activeWorktrees.find((wt) => wt.branch === branchRef);
  if (branchInUse) {
    throw new Error(
      `A branch "${branchName}" já está em checkout no worktree "${branchInUse.path}". Conclua ou aborte a execução ativa antes de iniciar outra.`
    );
  }

  const branchExists = tryGit(repoRoot, ['show-ref', '--verify', '--quiet', branchRef]).ok;
  fs.mkdirSync(path.dirname(worktreePath), { recursive: true });

  if (branchExists) {
    runGit(repoRoot, ['worktree', 'add', worktreePath, branchName]);
  } else {
    runGit(repoRoot, ['worktree', 'add', '-b', branchName, worktreePath, `refs/heads/${baseBranch}`]);
  }

  const mainStatusOut = runGit(repoRoot, ['status', '--porcelain=v1', '-z', '--', target.reportPath]);
  const mainTargetDirty = parsePorcelainZ(mainStatusOut).length > 0;
  const pendingAuditBranches = listRefsMatchingPrefix(repoRoot, [
    `--no-merged=refs/heads/${baseBranch}`,
  ]).filter((name) => name !== branchName);

  return {
    auditKey,
    date: resolvedDate,
    branchName,
    baseBranch,
    worktreePath,
    reportPath: target.reportPath,
    worktreeReportPath: path.join(worktreePath, target.reportPath),
    branchCreated: !branchExists,
    mainTargetDirty,
    pendingAuditBranches,
  };
}

/**
 * Valida escopo único e higiene de caracteres, faz commit local exclusivo na branch
 * `audit/semanal-AAAA-MM-DD` (nunca `git push`) e remove o worktree temporário.
 */
export function commitAuditWorktree({
  auditKey,
  date,
  message,
  repoRoot = process.cwd(),
  baseBranch = 'main',
  lintCharsScriptPath,
  skipLintChars = false,
  now = new Date(),
}) {
  const target = validateAuditKey(auditKey);
  const resolvedDate = date ? validateIsoDate(date) : formatSaoPauloDate(now);
  const branchName = buildAuditBranchName(resolvedDate);
  ensureGitRepoAndBaseBranch(repoRoot, baseBranch);

  const worktreePath = resolveWorktreePath(repoRoot, auditKey);
  if (!fs.existsSync(worktreePath)) {
    throw new Error(`Worktree não encontrado em "${worktreePath}". Execute "prepare" antes do commit.`);
  }

  const currentBranch = runGit(worktreePath, ['rev-parse', '--abbrev-ref', 'HEAD']).trim();
  if (currentBranch !== branchName) {
    throw new Error(
      `Worktree "${worktreePath}" está na branch "${currentBranch}", esperado "${branchName}". Operação abortada.`
    );
  }

  const entries = parsePorcelainZ(runGit(worktreePath, ['status', '--porcelain=v1', '-z', '-uall']));
  if (entries.length === 0) {
    throw new Error(
      `Nenhuma alteração detectada em "${target.reportPath}" dentro de "${worktreePath}". Worktree mantido para inspeção.`
    );
  }

  const unexpected = entries.filter(
    (entry) =>
      entry.path !== target.reportPath
      || entry.renamedOrCopied
      || entry.code.includes('D')
      || entry.code.includes('U')
  );
  if (unexpected.length > 0) {
    const details = unexpected.map((e) => `${e.code.trim() || '??'} ${e.path}`).join(', ');
    throw new Error(
      `Alterações não autorizadas fora de "${target.reportPath}": ${details}. Commit recusado; worktree preservado em "${worktreePath}".`
    );
  }

  const worktreeReportPath = path.join(worktreePath, target.reportPath);
  if (!fs.existsSync(worktreeReportPath)) {
    throw new Error(`Relatório esperado não encontrado em "${worktreeReportPath}".`);
  }

  if (!skipLintChars) {
    const linter = lintCharsScriptPath || path.join(repoRoot, 'scripts', 'diagnostics', 'lint-chars.js');
    try {
      execFileSync(process.execPath, [linter, worktreeReportPath], {
        cwd: worktreePath,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      const stderr = err.stderr ? String(err.stderr).trim() : '';
      const stdout = err.stdout ? String(err.stdout).trim() : '';
      throw new Error(
        `Falha na validação lint:chars de "${worktreeReportPath}": ${stderr || stdout || err.message}`,
        { cause: err }
      );
    }
  }

  const commitMessage = (typeof message === 'string' && message.trim())
    ? message.trim()
    : `audit(weekly): update ${target.reportPath} (${resolvedDate})`;

  runGit(worktreePath, ['add', '--', target.reportPath]);
  runGit(worktreePath, ['commit', '--only', '-m', commitMessage, '--', target.reportPath]);

  const commitSha = runGit(worktreePath, ['rev-parse', 'HEAD']).trim();
  const shortSha = commitSha.slice(0, 8);

  runGit(repoRoot, ['worktree', 'remove', worktreePath]);
  runGit(repoRoot, ['worktree', 'prune']);
  cleanupEmptyWorktreeRoot(repoRoot);

  return {
    auditKey,
    date: resolvedDate,
    branchName,
    baseBranch,
    reportPath: target.reportPath,
    commitSha,
    shortSha,
    commitMessage,
    worktreeRemoved: true,
    reviewCommands: {
      log: `git log ${baseBranch}..${branchName} --stat`,
      diff: `git diff ${baseBranch}...${branchName}`,
      integrateFastForward: `git merge --ff-only ${branchName}`,
      integrateCherryPick: `git cherry-pick ${shortSha}`,
      deleteBranch: `git branch -d ${branchName}`,
    },
  };
}

/**
 * Remove um worktree ativo sob `.audit-worktree/<chave>`, falhando fechado se houver
 * edições locais não commitadas sem `--force`.
 */
export function abortAuditWorktree({
  auditKey,
  repoRoot = process.cwd(),
  force = false,
}) {
  validateAuditKey(auditKey);
  const worktreePath = resolveWorktreePath(repoRoot, auditKey);
  if (!fs.existsSync(worktreePath)) {
    throw new Error(`Worktree não encontrado em "${worktreePath}".`);
  }

  const entries = parsePorcelainZ(runGit(worktreePath, ['status', '--porcelain=v1', '-z', '-uall']));
  if (entries.length > 0 && !force) {
    const paths = entries.map((e) => e.path).join(', ');
    throw new Error(
      `Worktree "${worktreePath}" possui alterações não commitadas (${paths}). Use --force para descartar explicitamente.`
    );
  }

  const removeArgs = ['worktree', 'remove', ...(force ? ['--force'] : []), worktreePath];
  runGit(repoRoot, removeArgs);
  runGit(repoRoot, ['worktree', 'prune']);
  cleanupEmptyWorktreeRoot(repoRoot);

  return {
    auditKey,
    worktreePath,
    removed: true,
    forced: Boolean(force),
    discardedFiles: entries.map((e) => e.path),
  };
}

/**
 * Lista branches `audit/semanal-*`, worktrees ativos e relatórios com alterações na branch base.
 */
export function getAuditStatus({
  repoRoot = process.cwd(),
  baseBranch = 'main',
} = {}) {
  ensureGitRepoAndBaseBranch(repoRoot, baseBranch);

  const allBranches = listRefsMatchingPrefix(repoRoot);
  const mergedSet = new Set(
    listRefsMatchingPrefix(repoRoot, [`--merged=refs/heads/${baseBranch}`])
  );

  const branches = allBranches.map((branch) => {
    const merged = mergedSet.has(branch);
    const aheadRaw = runGit(repoRoot, [
      'rev-list',
      '--count',
      `refs/heads/${baseBranch}..refs/heads/${branch}`,
    ]).trim();
    const aheadCount = Number.parseInt(aheadRaw, 10) || 0;

    let commits = [];
    let filesChanged = [];
    if (aheadCount > 0) {
      const logOut = runGit(repoRoot, [
        'log',
        '--format=%H\t%h\t%s',
        `refs/heads/${baseBranch}..refs/heads/${branch}`,
      ]);
      commits = logOut
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const [sha, shortSha, ...subjectParts] = line.split('\t');
          return { sha, shortSha, subject: subjectParts.join('\t') };
        });

      const diffOut = runGit(repoRoot, [
        'diff',
        '--name-only',
        `refs/heads/${baseBranch}...refs/heads/${branch}`,
      ]);
      filesChanged = diffOut
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
    }

    return {
      branch,
      merged,
      aheadCount,
      commits,
      filesChanged,
      reviewCommands: {
        log: `git log ${baseBranch}..${branch} --stat`,
        diff: `git diff ${baseBranch}...${branch}`,
        integrateFastForward: `git merge --ff-only ${branch}`,
        deleteBranch: `git branch -d ${branch}`,
      },
    };
  });

  const worktreeBase = path.resolve(repoRoot, WORKTREE_ROOT_DIR);
  const activeWorktrees = listWorktrees(repoRoot).filter((wt) => {
    const resolved = path.resolve(wt.path);
    return resolved.startsWith(`${worktreeBase}${path.sep}`);
  });

  const reportPaths = Object.values(AUDIT_TARGETS).map((target) => target.reportPath);
  const mainStatusOut = runGit(repoRoot, ['status', '--porcelain=v1', '-z', '--', ...reportPaths]);
  const dirtyMainReports = parsePorcelainZ(mainStatusOut).map((entry) => entry.path);

  return {
    baseBranch,
    branches,
    pendingBranches: branches.filter((b) => !b.merged && b.aheadCount > 0),
    activeWorktrees,
    dirtyMainReports,
  };
}

/**
 * Faz o parse de argumentos da linha de comando em modo fail-closed.
 *
 * @param {string[]} argv
 */
export function parseCliArgs(argv) {
  const result = {
    command: null,
    auditKey: undefined,
    date: undefined,
    message: undefined,
    baseBranch: 'main',
    repoRoot: undefined,
    force: false,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      result.help = true;
      continue;
    }
    if (arg === '--force') {
      result.force = true;
      continue;
    }
    if (arg === '--json') {
      result.json = true;
      continue;
    }

    const eqIdx = arg.indexOf('=');
    const hasInlineValue = arg.startsWith('--') && eqIdx !== -1;
    const flag = hasInlineValue ? arg.slice(0, eqIdx) : arg;

    const readValue = () => {
      if (hasInlineValue) return arg.slice(eqIdx + 1);
      if (i + 1 >= argv.length) {
        throw new Error(`Flag "${flag}" requer um valor.`);
      }
      i += 1;
      return argv[i];
    };

    if (flag === '--audit') {
      result.auditKey = readValue();
    } else if (flag === '--date') {
      result.date = readValue();
    } else if (flag === '--message' || flag === '-m') {
      result.message = readValue();
    } else if (flag === '--base') {
      result.baseBranch = readValue();
    } else if (flag === '--repo') {
      result.repoRoot = readValue();
    } else if (!arg.startsWith('-') && !result.command) {
      result.command = arg;
    } else {
      throw new Error(`Argumento desconhecido ou inesperado: "${arg}".`);
    }
  }

  return result;
}

function formatHelpText() {
  const validKeys = Object.keys(AUDIT_TARGETS).join(' | ');
  return [
    'Uso: node scripts/maintenance/weekly-audit-branch.js <comando> [opções]',
    '',
    'Comandos:',
    '  prepare   Cria worktree isolado em .audit-worktree/<chave> na branch audit/semanal-AAAA-MM-DD',
    '  commit    Valida relatório único + lint:chars, commita na branch da semana (sem push) e remove o worktree',
    '  abort     Remove um worktree ativo (exige --force se houver alterações não commitadas)',
    '  status    Lista branches audit/semanal-*, worktrees ativos e relatórios pendentes na main',
    '',
    'Opções:',
    `  --audit <chave>     ${validKeys}`,
    '  --date <AAAA-MM-DD> Sobrescreve a data padrão (hoje em America/Sao_Paulo)',
    '  --message <texto>   Mensagem de commit personalizada (em commit)',
    '  --base <branch>     Branch base (padrão: main)',
    '  --force             Autoriza descarte em abort quando há edições no worktree',
    '  --json              Imprime saída em JSON estruturado',
    '  -h, --help          Exibe esta ajuda',
    '',
  ].join('\n');
}

function formatHumanOutput(command, payload) {
  if (command === 'prepare') {
    const lines = [
      `Worktree preparado: ${payload.worktreePath}`,
      `Branch: ${payload.branchName} (${payload.branchCreated ? 'criada' : 'reutilizada'} a partir de ${payload.baseBranch})`,
      `Relatório autorizado: ${payload.worktreeReportPath}`,
    ];
    if (payload.mainTargetDirty) {
      lines.push(`AVISO: ${payload.reportPath} possui alterações pendentes em ${payload.baseBranch}.`);
    }
    if (payload.pendingAuditBranches.length > 0) {
      lines.push(`AVISO: branches de auditoria ainda não integradas: ${payload.pendingAuditBranches.join(', ')}`);
    }
    return `${lines.join('\n')}\n`;
  }

  if (command === 'commit') {
    return [
      `Commit local criado em ${payload.branchName}: ${payload.shortSha} (${payload.commitMessage})`,
      `Worktree removido: ${payload.auditKey}`,
      `Revisar: ${payload.reviewCommands.diff}`,
      `Integrar: ${payload.reviewCommands.integrateFastForward}`,
      '',
    ].join('\n');
  }

  if (command === 'abort') {
    return `Worktree removido (${payload.auditKey}): ${payload.worktreePath}\n`;
  }

  const lines = [`Status das auditorias semanais (base: ${payload.baseBranch}):`];
  if (payload.pendingBranches.length === 0) {
    lines.push('- Nenhuma branch pendente de revisão.');
  } else {
    lines.push('- Branches pendentes de revisão/integração:');
    for (const item of payload.pendingBranches) {
      lines.push(`  • ${item.branch} (${item.aheadCount} commit(s): ${item.filesChanged.join(', ')})`);
      lines.push(`    diff: ${item.reviewCommands.diff}`);
      lines.push(`    integrar: ${item.reviewCommands.integrateFastForward}`);
    }
  }
  if (payload.activeWorktrees.length > 0) {
    lines.push(`- Worktrees ativos: ${payload.activeWorktrees.map((w) => w.path).join(', ')}`);
  }
  if (payload.dirtyMainReports.length > 0) {
    lines.push(`- Relatórios alterados na árvore principal: ${payload.dirtyMainReports.join(', ')}`);
  }
  return `${lines.join('\n')}\n`;
}

export function main(
  argv = process.argv.slice(2),
  io = {
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
  }
) {
  try {
    const opts = parseCliArgs(argv);
    if (opts.help || !opts.command) {
      io.stdout(formatHelpText());
      return opts.help ? 0 : 1;
    }

    const repoRoot = opts.repoRoot ? path.resolve(opts.repoRoot) : process.cwd();
    let payload;
    if (opts.command === 'prepare') {
      payload = prepareAuditWorktree({
        auditKey: opts.auditKey,
        date: opts.date,
        repoRoot,
        baseBranch: opts.baseBranch,
      });
    } else if (opts.command === 'commit') {
      payload = commitAuditWorktree({
        auditKey: opts.auditKey,
        date: opts.date,
        message: opts.message,
        repoRoot,
        baseBranch: opts.baseBranch,
      });
    } else if (opts.command === 'abort') {
      payload = abortAuditWorktree({
        auditKey: opts.auditKey,
        repoRoot,
        force: opts.force,
      });
    } else if (opts.command === 'status') {
      payload = getAuditStatus({
        repoRoot,
        baseBranch: opts.baseBranch,
      });
    } else {
      throw new Error(`Comando inválido "${opts.command}". Use prepare, commit, abort ou status.`);
    }

    io.stdout(opts.json ? `${JSON.stringify(payload, null, 2)}\n` : formatHumanOutput(opts.command, payload));
    return 0;
  } catch (err) {
    io.stderr(`Erro: ${err.message}\n`);
    return 1;
  }
}

if (process.argv[1] && process.argv[1].endsWith('weekly-audit-branch.js')) {
  process.exitCode = main();
}
