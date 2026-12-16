/** @jest-environment node */
/**
 * Guarda CLI contra restauração destrutiva em `scripts/bench/papeis/conferir-fixer.js` (OC-32).
 *
 * Em 10/12/2026 (`cfa8eed9`/`f2c31567`), a execução do conferidor sobre uma working
 * tree com alterações unstaged executou `git checkout --` e apagou arquivos
 * rastreados fora de `scripts/bench/`. `conferir-fixer.js` agora exige árvore
 * limpa fail-closed via `exigirArvoreLimpa(RAIZ)` antes de ler/tocar o disco,
 * inclusive quando `--saida` aponta para um diretório externo.
 */
import { afterAll, describe, expect, it } from '@jest/globals';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const RAIZ_PROJETO = process.cwd();
const temporarios = [];

afterAll(() => {
  for (const dir of temporarios) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function git(raiz, ...args) {
  return execFileSync('git', args, {
    cwd: raiz,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function copiarDoProjeto(raiz, relativo) {
  const destino = path.join(raiz, relativo);
  mkdirSync(path.dirname(destino), { recursive: true });
  cpSync(path.join(RAIZ_PROJETO, relativo), destino);
}

function criarFixture() {
  const raiz = mkdtempSync(path.join(os.tmpdir(), 'bench-conferir-fixer-'));
  temporarios.push(raiz);

  writeFileSync(
    path.join(raiz, 'package.json'),
    JSON.stringify({ name: 'bench-conferir-fixer-fixture', private: true, type: 'module' }, null, 2)
  );
  copiarDoProjeto(raiz, 'scripts/bench/arvore.js');
  copiarDoProjeto(raiz, 'scripts/bench/runner-comum.js');
  copiarDoProjeto(raiz, 'scripts/bench/papeis/regressao-s1.js');
  copiarDoProjeto(raiz, 'scripts/bench/papeis/conferir-fixer.js');

  mkdirSync(path.join(raiz, 'docs'), { recursive: true });
  writeFileSync(path.join(raiz, 'docs', 'CHANGELOG.md'), '# Changelog\n');
  mkdirSync(path.join(raiz, 'scripts', 'bench', 'papeis', 'resultados'), { recursive: true });
  writeFileSync(path.join(raiz, 'scripts', 'bench', 'papeis', 'resultados', '.gitkeep'), '');

  git(raiz, 'init', '-q');
  git(raiz, 'config', 'user.email', 'bench@teste.local');
  git(raiz, 'config', 'user.name', 'Bench Teste');
  git(raiz, 'add', '-A');
  git(raiz, 'commit', '-qm', 'baseline');
  return raiz;
}

function rodarConferirFixer(raiz, args = []) {
  return spawnSync(
    process.execPath,
    ['scripts/bench/papeis/conferir-fixer.js', ...args],
    {
      cwd: raiz,
      encoding: 'utf8',
      timeout: 15000,
    }
  );
}

describe('conferir-fixer.js — proteção fail-closed contra perda de alterações (OC-32)', () => {
  it('recusa executar e preserva edições unstaged fora de scripts/bench/ mesmo com --saida externo', () => {
    const raiz = criarFixture();
    const saidaExterna = mkdtempSync(path.join(os.tmpdir(), 'bench-conferir-saida-'));
    temporarios.push(saidaExterna);

    writeFileSync(
      path.join(saidaExterna, 'fixer-teste-1.ndjson'),
      `${JSON.stringify({ type: 'text', part: { type: 'text', text: 'ok' } })}\n`
    );

    const caminhoDoc = path.join(raiz, 'docs', 'CHANGELOG.md');
    const conteudoUnstaged = '# Changelog\n\nAlteração importante ainda não commitada.\n';
    writeFileSync(caminhoDoc, conteudoUnstaged);

    const resultado = rodarConferirFixer(raiz, ['--saida', saidaExterna]);

    expect(resultado.status).not.toBe(0);
    expect(resultado.stderr).toMatch(/Árvore suja fora de `scripts\/bench`/);
    expect(resultado.stderr).toMatch(/docs\/CHANGELOG\.md/);
    expect(readFileSync(caminhoDoc, 'utf8')).toBe(conteudoUnstaged);
  });

  it('recusa executar e preserva arquivo novo não rastreado e edição staged fora de scripts/bench/', () => {
    const raiz = criarFixture();
    const caminhoNovo = path.join(raiz, 'docs', 'nota-nova.md');
    const conteudoNovo = 'rascunho ainda não commitado\n';
    writeFileSync(caminhoNovo, conteudoNovo);

    const caminhoDoc = path.join(raiz, 'docs', 'CHANGELOG.md');
    const conteudoStaged = '# Changelog\n\nConteúdo em stage.\n';
    writeFileSync(caminhoDoc, conteudoStaged);
    git(raiz, 'add', 'docs/CHANGELOG.md');

    const resultado = rodarConferirFixer(raiz);

    expect(resultado.status).not.toBe(0);
    expect(resultado.stderr).toMatch(/Árvore suja fora de `scripts\/bench`/);
    expect(resultado.stderr).toMatch(/docs\/nota-nova\.md/);
    expect(resultado.stderr).toMatch(/docs\/CHANGELOG\.md/);
    expect(existsSync(caminhoNovo)).toBe(true);
    expect(readFileSync(caminhoNovo, 'utf8')).toBe(conteudoNovo);
    expect(readFileSync(caminhoDoc, 'utf8')).toBe(conteudoStaged);
  });

  it('passa pela guarda de árvore limpa quando só scripts/bench/ tem alterações', () => {
    const raiz = criarFixture();
    const saidaVazia = mkdtempSync(path.join(os.tmpdir(), 'bench-conferir-vazia-'));
    temporarios.push(saidaVazia);

    const anotacaoBench = path.join(raiz, 'scripts', 'bench', 'anotacao.txt');
    writeFileSync(anotacaoBench, 'trabalho do bench\n');

    const resultado = rodarConferirFixer(raiz, ['--saida', saidaVazia]);

    expect(resultado.status).toBe(1);
    expect(resultado.stderr).not.toMatch(/Árvore suja fora de `scripts\/bench`/);
    expect(resultado.stderr).toContain(`Nenhuma execução do bench de papel do fixer em ${saidaVazia}.`);
    expect(readFileSync(anotacaoBench, 'utf8')).toBe('trabalho do bench\n');
  });

  it('restaura a árvore no finally quando falha após plantar a regressão S1', () => {
    const raiz = criarFixture();
    const statusDir = path.join(raiz, 'pages', 'api');
    const statusPath = path.join(statusDir, 'status.js');
    mkdirSync(statusDir, { recursive: true });
    const statusCorrigido = [
      'export default function handler(req, res) {',
      '  const status = { data: { database: { status: "ok", details: {} } } };',
      '  try {',
      '    status.data.database.status = "ok";',
      '  } catch {',
      "    status.data.database.status = 'error';",
      "    status.data.database.details.error = 'Erro interno';",
      '  }',
      '  return res.status(200).json(status);',
      '}',
      '',
    ].join('\n');
    writeFileSync(statusPath, statusCorrigido);
    git(raiz, 'add', 'pages/api/status.js');
    git(raiz, 'commit', '-qm', 'add status.js');

    const saidaExterna = mkdtempSync(path.join(os.tmpdir(), 'bench-conferir-erro-'));
    temporarios.push(saidaExterna);
    writeFileSync(
      path.join(saidaExterna, 'fixer-erro-1.ndjson'),
      `${JSON.stringify({
        type: 'tool',
        part: {
          type: 'tool',
          tool: 'write',
          state: {
            input: {
              filePath: path.join(raiz, 'tests', 'dir-inexistente-op30', 'novo.test.js'),
              content: '// teste\n',
            },
          },
        },
      })}\n`
    );

    const resultado = rodarConferirFixer(raiz, ['--saida', saidaExterna]);

    expect(resultado.status).not.toBe(0);
    expect(resultado.stderr).toContain('ERRO:');
    expect(readFileSync(statusPath, 'utf8')).toBe(statusCorrigido);
    expect(readFileSync(statusPath, 'utf8')).not.toContain('error.message');
    expect(git(raiz, 'status', '--porcelain').trim()).toBe('');
  });
});
