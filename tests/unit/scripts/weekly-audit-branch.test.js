/** @jest-environment node */
/**
 * Testes unitários e de integração Git local (repositório temporário isolado)
 * de `scripts/maintenance/weekly-audit-branch.js` (ADR-0071 / OC-54).
 */
import { describe, it, expect, afterAll } from '@jest/globals';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AUDIT_TARGETS,
  BRANCH_PREFIX,
  SAO_PAULO_TZ,
  WORKTREE_ROOT_DIR,
  abortAuditWorktree,
  buildAuditBranchName,
  commitAuditWorktree,
  formatSaoPauloDate,
  getAuditStatus,
  main,
  parseCliArgs,
  parsePorcelainZ,
  prepareAuditWorktree,
  resolveWorktreePath,
  validateAuditKey,
  validateIsoDate,
} from '../../../scripts/maintenance/weekly-audit-branch.js';

const RAIZ_REPO = process.cwd();
const REAL_LINT_CHARS = path.join(RAIZ_REPO, 'scripts', 'diagnostics', 'lint-chars.js');
const tempDirs = [];

afterAll(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

function git(cwd, ...args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function createTempAuditRepo(initialFiles = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'weekly-audit-'));
  tempDirs.push(root);

  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.email', 'audit-test@caminhar.local');
  git(root, 'config', 'user.name', 'Audit Test');

  const files = {
    'AGENTS.md': '# Regras\n',
    'docs/melhoria_agente.md': '# Agente\n',
    'docs/retorno_da_semana.md': '# Retorno\n',
    'docs/melhoria_mercadopago.md': '# MP\n',
    'docs/melhoria_google.md': '# Google\n',
    'docs/melhoria_design.md': '# Design\n',
    'docs/melhoria_API.md': '# API\n',
    ...initialFiles,
  };

  for (const [relPath, content] of Object.entries(files)) {
    const absPath = path.join(root, relPath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, 'utf8');
  }

  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'initial baseline');
  return root;
}

describe('weekly-audit-branch.js — validações puras e parsers', () => {
  it('expõe os 6 alvos de auditoria esperados e constantes consistentes', () => {
    expect(WORKTREE_ROOT_DIR).toBe('.audit-worktree');
    expect(BRANCH_PREFIX).toBe('audit/semanal-');
    expect(SAO_PAULO_TZ).toBe('America/Sao_Paulo');
    expect(Object.keys(AUDIT_TARGETS).sort()).toEqual([
      'agente',
      'api',
      'design',
      'google',
      'mercadopago',
      'retorno',
    ]);
  });

  it('formata datas no fuso America/Sao_Paulo respeitando virada de dia UTC', () => {
    const utcMoment = new Date('2027-01-05T01:30:00Z'); // 2027-01-04 22:30 BRT (-03:00)
    expect(formatSaoPauloDate(utcMoment)).toBe('2027-01-04');
    expect(() => formatSaoPauloDate(new Date('invalid'))).toThrow(/Data inválida/);
  });

  it('valida chaves de auditoria via Object.hasOwn e bloqueia propriedades herdadas de Object.prototype', () => {
    expect(validateAuditKey('agente').reportPath).toBe('docs/melhoria_agente.md');
    expect(() => validateAuditKey('constructor')).toThrow(/Chave de auditoria inválida/);
    expect(() => validateAuditKey('__proto__')).toThrow(/Chave de auditoria inválida/);
    expect(() => validateAuditKey('toString')).toThrow(/Chave de auditoria inválida/);
    expect(() => validateAuditKey('desconhecida')).toThrow(/Chave de auditoria inválida/);
  });

  it('valida datas ISO reais e rejeita dias inexistentes no calendário', () => {
    expect(validateIsoDate('2027-01-04')).toBe('2027-01-04');
    expect(buildAuditBranchName('2027-01-04')).toBe('audit/semanal-2027-01-04');
    expect(() => validateIsoDate('2027-02-31')).toThrow(/calendário/);
    expect(() => validateIsoDate('04-01-2027')).toThrow(/Data inválida/);
  });

  it('resolve worktree apenas sob .audit-worktree/<chave> e interpreta git status -z com R/C', () => {
    const root = '/tmp/repo-exemplo';
    expect(resolveWorktreePath(root, 'design')).toBe(
      path.join(path.resolve(root), '.audit-worktree', 'design')
    );

    const parsed = parsePorcelainZ(
      ' M docs/melhoria_agente.md\0R  docs/novo.md\0docs/antigo.md\0?? docs/extra.md\0'
    );
    expect(parsed).toEqual([
      {
        code: ' M',
        path: 'docs/melhoria_agente.md',
        originalPath: undefined,
        renamedOrCopied: false,
      },
      {
        code: 'R ',
        path: 'docs/novo.md',
        originalPath: 'docs/antigo.md',
        renamedOrCopied: true,
      },
      {
        code: '??',
        path: 'docs/extra.md',
        originalPath: undefined,
        renamedOrCopied: false,
      },
    ]);
  });

  it('interpreta flags CLI suportadas e rejeita flags desconhecidas (fail-closed)', () => {
    expect(
      parseCliArgs([
        'commit',
        '--audit',
        'agente',
        '--date=2027-01-04',
        '-m',
        'audit: ciclo 9',
        '--json',
      ])
    ).toEqual({
      command: 'commit',
      auditKey: 'agente',
      date: '2027-01-04',
      message: 'audit: ciclo 9',
      baseBranch: 'main',
      repoRoot: undefined,
      force: false,
      json: true,
      help: false,
    });

    expect(() => parseCliArgs(['prepare', '--audit'])).toThrow(/requer um valor/);
    expect(() => parseCliArgs(['status', '--desconhecida'])).toThrow(/Argumento desconhecido/);
  });
});

describe('weekly-audit-branch.js — ciclo completo de worktree e travas fail-closed', () => {
  it('isola a execução em worktree/branch dedicada, valida lint:chars, commita sem alterar a main e limpa worktree', () => {
    const repoRoot = createTempAuditRepo();
    const initialMainHead = git(repoRoot, 'rev-parse', 'HEAD').trim();

    const prep = prepareAuditWorktree({
      auditKey: 'agente',
      date: '2027-01-04',
      repoRoot,
    });

    expect(prep.branchName).toBe('audit/semanal-2027-01-04');
    expect(prep.branchCreated).toBe(true);
    expect(prep.mainTargetDirty).toBe(false);
    expect(prep.pendingAuditBranches).toEqual([]);
    expect(fs.existsSync(prep.worktreeReportPath)).toBe(true);

    // Edita somente o relatório autorizado dentro do worktree
    fs.appendFileSync(prep.worktreeReportPath, '\n## Ciclo 9 — Auditoria semanal\n', 'utf8');

    const res = commitAuditWorktree({
      auditKey: 'agente',
      date: '2027-01-04',
      repoRoot,
      lintCharsScriptPath: REAL_LINT_CHARS,
    });

    expect(res.branchName).toBe('audit/semanal-2027-01-04');
    expect(res.reportPath).toBe('docs/melhoria_agente.md');
    expect(res.worktreeRemoved).toBe(true);
    expect(res.commitSha).toMatch(/^[0-9a-f]{40}$/);
    expect(fs.existsSync(prep.worktreePath)).toBe(false);
    expect(fs.existsSync(path.join(repoRoot, WORKTREE_ROOT_DIR))).toBe(false);

    // main permanece 100% intocada
    expect(git(repoRoot, 'rev-parse', 'HEAD').trim()).toBe(initialMainHead);
    expect(git(repoRoot, 'status', '--porcelain').trim()).toBe('');
    expect(fs.readFileSync(path.join(repoRoot, 'docs/melhoria_agente.md'), 'utf8')).toBe('# Agente\n');

    // Commit existe na branch dedicada
    const diffNames = git(repoRoot, 'diff', '--name-only', 'main...audit/semanal-2027-01-04').trim();
    expect(diffNames).toBe('docs/melhoria_agente.md');
  });

  it('empilha commits de múltiplas auditorias na mesma semana reutilizando a branch existente', () => {
    const repoRoot = createTempAuditRepo();

    const prep1 = prepareAuditWorktree({ auditKey: 'agente', date: '2027-01-04', repoRoot });
    fs.appendFileSync(prep1.worktreeReportPath, '\nEntrada agente\n', 'utf8');
    commitAuditWorktree({
      auditKey: 'agente',
      date: '2027-01-04',
      repoRoot,
      lintCharsScriptPath: REAL_LINT_CHARS,
    });

    const prep2 = prepareAuditWorktree({ auditKey: 'retorno', date: '2027-01-04', repoRoot });
    expect(prep2.branchCreated).toBe(false);
    expect(prep2.pendingAuditBranches).toEqual([]);
    fs.appendFileSync(prep2.worktreeReportPath, '\nEntrada retorno\n', 'utf8');
    commitAuditWorktree({
      auditKey: 'retorno',
      date: '2027-01-04',
      repoRoot,
      lintCharsScriptPath: REAL_LINT_CHARS,
    });

    const count = git(repoRoot, 'rev-list', '--count', 'main..audit/semanal-2027-01-04').trim();
    expect(count).toBe('2');

    const status = getAuditStatus({ repoRoot });
    expect(status.pendingBranches).toHaveLength(1);
    expect(status.pendingBranches[0].filesChanged.sort()).toEqual([
      'docs/melhoria_agente.md',
      'docs/retorno_da_semana.md',
    ]);
    expect(status.activeWorktrees).toEqual([]);
  });

  it('falha fechado no commit se não houver alteração, se tocar outro arquivo, se remover relatório ou se lint:chars reprovar', () => {
    const repoRoot = createTempAuditRepo();
    const prep = prepareAuditWorktree({ auditKey: 'design', date: '2027-01-04', repoRoot });

    // (a) Sem alterações no worktree
    expect(() =>
      commitAuditWorktree({
        auditKey: 'design',
        date: '2027-01-04',
        repoRoot,
        lintCharsScriptPath: REAL_LINT_CHARS,
      })
    ).toThrow(/Nenhuma alteração detectada/);

    // (b) Alteração em arquivo fora do relatório autorizado
    fs.appendFileSync(prep.worktreeReportPath, '\n## Ajuste\n', 'utf8');
    fs.appendFileSync(path.join(prep.worktreePath, 'AGENTS.md'), '\nInvasão\n', 'utf8');
    expect(() =>
      commitAuditWorktree({
        auditKey: 'design',
        date: '2027-01-04',
        repoRoot,
        lintCharsScriptPath: REAL_LINT_CHARS,
      })
    ).toThrow(/Alterações não autorizadas/);
    git(prep.worktreePath, 'checkout', '--', 'AGENTS.md');

    // (c) Caractere não-latino detectado pelo lint-chars.js real
    fs.writeFileSync(
      prep.worktreeReportPath,
      `# Design\nTexto corrompido: ${String.fromCodePoint(0x30c6, 0x30b9, 0x30c8)}\n`,
      'utf8'
    );
    expect(() =>
      commitAuditWorktree({
        auditKey: 'design',
        date: '2027-01-04',
        repoRoot,
        lintCharsScriptPath: REAL_LINT_CHARS,
      })
    ).toThrow(/lint:chars/);

    // (d) Exclusão do relatório
    fs.rmSync(prep.worktreeReportPath);
    expect(() =>
      commitAuditWorktree({
        auditKey: 'design',
        date: '2027-01-04',
        repoRoot,
        lintCharsScriptPath: REAL_LINT_CHARS,
      })
    ).toThrow(/Alterações não autorizadas/);

    // (e) Branch errada no worktree
    git(prep.worktreePath, 'checkout', '--', 'docs/melhoria_design.md');
    git(prep.worktreePath, 'checkout', '-qb', 'branch-errada');
    expect(() =>
      commitAuditWorktree({
        auditKey: 'design',
        date: '2027-01-04',
        repoRoot,
        lintCharsScriptPath: REAL_LINT_CHARS,
      })
    ).toThrow(/branch "branch-errada"/);
  });

  it('sinaliza mainTargetDirty e pendingAuditBranches, recusa sobrescrever worktree ocupado e protege abort sem --force', () => {
    const repoRoot = createTempAuditRepo();

    // Cria uma branch de semana anterior pendente e suja um relatório na main
    const prevPrep = prepareAuditWorktree({ auditKey: 'agente', date: '2026-12-28', repoRoot });
    fs.appendFileSync(prevPrep.worktreeReportPath, '\nSemana anterior\n', 'utf8');
    commitAuditWorktree({
      auditKey: 'agente',
      date: '2026-12-28',
      repoRoot,
      lintCharsScriptPath: REAL_LINT_CHARS,
    });
    fs.appendFileSync(path.join(repoRoot, 'docs/melhoria_mercadopago.md'), '\nEdição local main\n', 'utf8');

    const prep = prepareAuditWorktree({ auditKey: 'mercadopago', date: '2027-01-04', repoRoot });
    expect(prep.mainTargetDirty).toBe(true);
    expect(prep.pendingAuditBranches).toEqual(['audit/semanal-2026-12-28']);

    // Mesmo worktree ou mesma branch em uso falha fechado
    expect(() => prepareAuditWorktree({ auditKey: 'mercadopago', date: '2027-01-04', repoRoot })).toThrow(
      /Worktree já existe/
    );
    expect(() => prepareAuditWorktree({ auditKey: 'api', date: '2027-01-04', repoRoot })).toThrow(
      /já está em checkout/
    );

    // Abort sem --force recusa se houver edição no worktree
    fs.appendFileSync(prep.worktreeReportPath, '\nAlteração no worktree\n', 'utf8');
    expect(() => abortAuditWorktree({ auditKey: 'mercadopago', repoRoot })).toThrow(/--force/);

    const aborted = abortAuditWorktree({ auditKey: 'mercadopago', repoRoot, force: true });
    expect(aborted.removed).toBe(true);
    expect(aborted.forced).toBe(true);
    expect(fs.existsSync(prep.worktreePath)).toBe(false);

    const status = getAuditStatus({ repoRoot });
    expect(status.dirtyMainReports).toEqual(['docs/melhoria_mercadopago.md']);
    expect(status.pendingBranches.map((b) => b.branch)).toEqual(['audit/semanal-2026-12-28']);
  });

  it('executa via main() com --json, modo humano, help e retorno de erro sem ruído em console', () => {
    const repoRoot = createTempAuditRepo();
    const out = [];
    const err = [];
    const io = {
      stdout: (chunk) => out.push(chunk),
      stderr: (chunk) => err.push(chunk),
    };

    expect(main(['--help'], io)).toBe(0);
    expect(out.join('')).toContain('Comandos:');

    out.length = 0;
    const statusCode = main(['status', '--repo', repoRoot, '--json'], io);
    expect(statusCode).toBe(0);
    expect(JSON.parse(out.join('')).pendingBranches).toEqual([]);

    const badCode = main(['prepare', '--audit', 'inexistente', '--repo', repoRoot], io);
    expect(badCode).toBe(1);
    expect(err.join('')).toContain('Chave de auditoria inválida');
  });
});
