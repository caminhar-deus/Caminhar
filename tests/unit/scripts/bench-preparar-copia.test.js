/** @jest-environment node */
/**
 * `scripts/bench/preparar-copia.js` — a cópia de medição, de ponta a ponta.
 *
 * O que este teste fecha: a cópia que o bench mede **não contém a resposta** da
 * tarefa (nem no disco, nem no histórico), o MCP `ai-memory` está desligado, o
 * instrumento foi conferido no repositório de origem (certificado) e, no `fixer`,
 * a regressão do S1 já vem plantada no baseline.
 *
 * Roda numa fixture pequena: `scripts/bench` + os arquivos que o instrumento do
 * papel lê. Nunca copia o repositório real (1,2 GB).
 */
import { describe, it, expect, afterAll } from '@jest/globals';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AGENTES, CAMINHO_CERTIFICADO, exigirBaselineDaCopia, lerCertificado, validarCertificado } from '../../../scripts/bench/copia.js';

jest.setTimeout(60000);

const RAIZ_PROJETO = process.cwd();
const temporarios = [];

// Prova de cópia de medição = certificado válido (agente em AGENTES) + ground-truth.js ausente
// + baseline de cópia válida (`exigirBaselineDaCopia`: 1 commit, certificado commitado idêntico
// ao disco, `scripts/bench` limpo). Fail-closed: qualquer condição falha => sem skip.
// Skip granular só nos `it` que dependem de `criarOrigem`; `copiarDoHead` roda na cópia.
// Mantém throw quando ground-truth ausente sem certificado válido (estado inesperado).
const CERT = lerCertificado(RAIZ_PROJETO);
const AGENTE_CERT = CERT && typeof CERT.agente === 'string' && AGENTES.includes(CERT.agente) ? CERT.agente : null;
const CERT_VALIDO = AGENTE_CERT ? validarCertificado(CERT, AGENTE_CERT).length === 0 : false;
const TEM_GROUND_TRUTH = existsSync(path.join(RAIZ_PROJETO, 'scripts', 'bench', 'ground-truth.js'));
let BASELINE_OK = false;
if (CERT_VALIDO) {
  try { exigirBaselineDaCopia(RAIZ_PROJETO); BASELINE_OK = true; } catch { BASELINE_OK = false; }
}
const COPIA_PROVADA = CERT_VALIDO && !TEM_GROUND_TRUTH && BASELINE_OK;
if (!TEM_GROUND_TRUTH && !CERT_VALIDO) {
  throw new Error(
    'scripts/bench/ground-truth.js ausente no cwd, mas não há certificado válido de cópia de bench; ' +
    'estado inesperado (fail-closed).'
  );
}
const itOrigem = COPIA_PROVADA ? it.skip : it;

afterAll(() => {
  for (const dir of temporarios) rmSync(dir, { recursive: true, force: true });
});

function git(raiz, ...args) {
  return execFileSync('git', args, { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function copiar(raiz, relativo) {
  const destino = path.join(raiz, relativo);
  mkdirSync(path.dirname(destino), { recursive: true });
  cpSync(path.join(RAIZ_PROJETO, relativo), destino);
}

const COMUNS = ['design-system/MASTER.md', 'pages/styles/variables.css',
  'components/UI/Button.module.css', 'components/UI/Input.module.css',
  'components/UI/BaseCard.module.css'];
// Arquivos que o gabarito do fixer cita: o preflight confere cada citação.
const DO_FIXER = [
  'pages/api/status.js',
  'pages/api/admin/fetch-spotify.js',
  'pages/api/admin/fetch-ml.js',
  'tests/integration/api/status.test.js',
];

function copiarDoHead(raiz, relativo, raizProjeto = RAIZ_PROJETO) {
  const destino = path.join(raiz, relativo);
  mkdirSync(path.dirname(destino), { recursive: true });
  const conteudo = execFileSync('git', ['show', `HEAD:${relativo.split(path.sep).join('/')}`], {
    cwd: raizProjeto,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 16 * 1024 * 1024,
  });
  writeFileSync(destino, conteudo);
}

/**
 * Repositório de origem mínimo: `scripts/bench` inteiro (é o instrumento) e os
 * arquivos que o preflight do papel lê. Commita tudo — a cópia exige árvore limpa.
 */
function criarOrigem(agente) {
  const raiz = mkdtempSync(path.join(os.tmpdir(), 'bench-preparar-'));
  temporarios.push(raiz);

  cpSync(path.join(RAIZ_PROJETO, 'scripts', 'bench'), path.join(raiz, 'scripts', 'bench'), {
    recursive: true,
    filter: (origem) => path.basename(origem) !== 'resultados',
  });

  // COMUNS e scripts/bench vêm do disco: a recalibração local do designer
  // depende do disco. Só DO_FIXER vem do HEAD: o instrumento descreve o HEAD
  // para o arquivo que o candidato do fixer edita (evita falso "divergiu do
  // disco" quando o working tree já traz a correção do candidato).
  for (const relativo of COMUNS) copiar(raiz, relativo);
  if (agente === 'fixer') {
    for (const relativo of DO_FIXER) copiarDoHead(raiz, relativo);
  }

  // Arquivos que a cópia tem de deixar de fora, para o teste provar a exclusão.
  writeFileSync(path.join(raiz, '.env.local'), 'SEGREDO=1\n');
  writeFileSync(path.join(raiz, 'CHANGELOG.md'), '# changelog\n');
  mkdirSync(path.join(raiz, 'docs'), { recursive: true });
  writeFileSync(path.join(raiz, 'docs', 'PROJECT_pages.md'), '# páginas\n');
  mkdirSync(path.join(raiz, 'coverage'), { recursive: true });
  writeFileSync(path.join(raiz, 'coverage', 'status.js.html'), 'mensagem corrigida\n');

  writeFileSync(path.join(raiz, '.ai-memory.toml'), 'workspace = "pessoal"\nproject = "caminhar"\n');
  writeFileSync(path.join(raiz, 'opencode.jsonc'), [
    '{',
    '  // config do projeto',
    '  "mcp": {',
    '    // servidores',
    '    "servers": {',
    '      "frontend-checklist": {',
    '        "type": "remote",',
    '        "url": "https://mcp.frontendchecklist.io",',
    '        "disabled": false',
    '      }',
    '    }',
    '  }',
    '}',
    '',
  ].join('\n'));

  git(raiz, 'init', '-q');
  git(raiz, 'config', 'user.email', 'bench@teste.local');
  git(raiz, 'config', 'user.name', 'Bench Teste');
  git(raiz, 'add', '-A');
  git(raiz, 'commit', '-qm', 'origem');
  return raiz;
}

function preparar(origem, agente, destino) {
  return spawnSync(
    process.execPath,
    ['scripts/bench/preparar-copia.js', '--agente', agente, '--destino', destino],
    { cwd: origem, encoding: 'utf8', timeout: 45000 }
  );
}

describe('preparar-copia.js', () => {
  itOrigem('copia sem a resposta, sem histórico e com a memória desligada', () => {
    const origem = criarOrigem('designer');
    const destino = path.join(mkdtempSync(path.join(os.tmpdir(), 'bench-destino-')), 'copia');
    temporarios.push(path.dirname(destino));

    const resultado = preparar(origem, 'designer', destino);
    expect(resultado.stderr).toBe('');
    expect(resultado.status).toBe(0);

    // A resposta não está na árvore...
    expect(existsSync(path.join(destino, 'scripts', 'bench', 'ground-truth.js'))).toBe(false);
    expect(existsSync(path.join(destino, 'scripts', 'bench', 'papeis', 'gabarito-designer.md'))).toBe(false);
    expect(existsSync(path.join(destino, 'scripts', 'bench', 'orchestrator', 'gabarito.md'))).toBe(false);
    // ...nem no histórico (repositório novo, um commit só).
    const historico = git(destino, 'log', '--all', '--name-only', '--format=');
    expect(historico).not.toMatch(/gabarito-/);
    expect(git(destino, 'rev-list', '--count', 'HEAD').trim()).toBe('1');

    // Exclusões de ambiente e de artefato de build.
    expect(existsSync(path.join(destino, '.env.local'))).toBe(false);
    expect(existsSync(path.join(destino, 'CHANGELOG.md'))).toBe(false);
    expect(existsSync(path.join(destino, 'coverage'))).toBe(false);

    // Enunciado e runner continuam lá.
    expect(existsSync(path.join(destino, 'scripts', 'bench', 'papeis', 'tarefa-designer.md'))).toBe(true);
    expect(existsSync(path.join(destino, 'scripts', 'bench', 'papeis', 'rodar.js'))).toBe(true);

    // Isolamento de memória.
    const marcador = readFileSync(path.join(destino, '.ai-memory.toml'), 'utf8');
    expect(marcador).toMatch(/workspace = "default"/);
    expect(marcador).toMatch(/project = "bench"/);
    const config = readFileSync(path.join(destino, 'opencode.jsonc'), 'utf8');
    expect(config).toMatch(/"ai-memory"\s*:\s*\{[^}]*"disabled"\s*:\s*true/);
    expect(config).toMatch(/"frontend-checklist"/);
    expect(config).toMatch(/"ai-memory"\s*:\s*"deny"/);
    expect(config).toMatch(/"ai-memory \*"\s*:\s*"deny"/);

    // Certificado do instrumento, com a origem.
    const certificado = JSON.parse(
      readFileSync(path.join(destino, 'scripts', 'bench', '.instrumento-verificado.json'), 'utf8')
    );
    expect(certificado).toMatchObject({ ok: true, agente: 'designer' });
    expect(certificado.instrumentos.designer.ok).toBe(true);
    expect(certificado.origem.head).toMatch(/^[0-9a-f]{7,40}$/);

    // O certificado está no baseline: é o do HEAD, não um arquivo solto no disco.
    const doHead = JSON.parse(
      git(destino, 'show', `HEAD:${CAMINHO_CERTIFICADO.split(path.sep).join('/')}`)
    );
    expect(doHead).toEqual(certificado);
    expect(git(destino, 'status', '--porcelain', '--', 'scripts/bench').trim()).toBe('');

    // Árvore limpa: a guarda de execução do runner passa.
    expect(git(destino, 'status', '--porcelain').trim()).toBe('');
  });

  itOrigem('no fixer, planta a regressão do S1 no baseline', () => {
    const origem = criarOrigem('fixer');
    const destino = path.join(mkdtempSync(path.join(os.tmpdir(), 'bench-destino-')), 'copia');
    temporarios.push(path.dirname(destino));

    const resultado = preparar(origem, 'fixer', destino);
    expect(resultado.stderr).toBe('');
    expect(resultado.status).toBe(0);

    const status = readFileSync(path.join(destino, 'pages', 'api', 'status.js'), 'utf8');
    expect(status).toMatch(/details\.error = error\.message;/);
    // E o HEAD do baseline é a versão regredida: `git show` não devolve a correção.
    expect(git(destino, 'show', 'HEAD:pages/api/status.js')).toMatch(/details\.error = error\.message;/);
  });

  itOrigem('recusa destino existente e não sobrescreve', () => {
    const origem = criarOrigem('designer');
    const destino = mkdtempSync(path.join(os.tmpdir(), 'bench-destino-'));
    temporarios.push(destino);

    const resultado = preparar(origem, 'designer', destino);
    expect(resultado.status).toBe(1);
    expect(resultado.stderr).toMatch(/já existe/);
    // O diretório original continua vazio: nada foi copiado para dentro dele.
    expect(readdirSync(destino)).toEqual([]);
  });

  it('copiarDoHead lê o HEAD, não o disco sujo', () => {
    const repo = mkdtempSync(path.join(os.tmpdir(), 'bench-head-'));
    temporarios.push(repo);
    git(repo, 'init', '-q');
    git(repo, 'config', 'user.email', 'bench@teste.local');
    git(repo, 'config', 'user.name', 'Bench Teste');
    mkdirSync(path.join(repo, 'pages', 'api'), { recursive: true });
    writeFileSync(path.join(repo, 'pages', 'api', 'status.js'), 'conteudo-A\n');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-qm', 'A');
    writeFileSync(path.join(repo, 'pages', 'api', 'status.js'), 'conteudo-B\n');

    const destino = mkdtempSync(path.join(os.tmpdir(), 'bench-head-dest-'));
    temporarios.push(destino);
    copiarDoHead(destino, 'pages/api/status.js', repo);

    expect(readFileSync(path.join(destino, 'pages', 'api', 'status.js'), 'utf8')).toBe('conteudo-A\n');
    expect(readFileSync(path.join(destino, 'pages', 'api', 'status.js'), 'utf8')).not.toBe('conteudo-B\n');
  });

  itOrigem('recusa quando o instrumento divergiu do disco', () => {
    const origem = criarOrigem('designer');
    // Muda o gabarito sem mudar o código: a citação deixa de resolver.
    const gabarito = path.join(origem, 'scripts', 'bench', 'papeis', 'gabarito-designer.md');
    writeFileSync(gabarito, `${readFileSync(gabarito, 'utf8')}\n- extra: \`pages/styles/variables.css:9999\`\n`);
    git(origem, 'add', '-A');
    git(origem, 'commit', '-qm', 'gabarito divergente');

    const destino = path.join(mkdtempSync(path.join(os.tmpdir(), 'bench-destino-')), 'copia');
    temporarios.push(path.dirname(destino));

    const resultado = preparar(origem, 'designer', destino);
    expect(resultado.status).toBe(1);
    expect(resultado.stderr).toMatch(/divergiu do disco/);
    expect(existsSync(destino)).toBe(false);
  });

  itOrigem('preserva permission.bash existente e insere denies de ai-memory após "*"', () => {
    const origem = criarOrigem('designer');
    writeFileSync(path.join(origem, 'opencode.jsonc'), [
      '{',
      '  "permission": {',
      '    "bash": {',
      '      "*": "ask",',
      '      "git status*": "allow"',
      '    }',
      '  },',
      '  "mcp": { "servers": {} }',
      '}',
      '',
    ].join('\n'));
    git(origem, 'add', '-A');
    git(origem, 'commit', '-qm', 'com permission.bash');

    const destino = path.join(mkdtempSync(path.join(os.tmpdir(), 'bench-destino-')), 'copia');
    temporarios.push(path.dirname(destino));

    const resultado = preparar(origem, 'designer', destino);
    expect(resultado.stderr).toBe('');
    expect(resultado.status).toBe(0);

    const config = readFileSync(path.join(destino, 'opencode.jsonc'), 'utf8');
    expect(config).toMatch(/"git status\*"\s*:\s*"allow"/);
    expect(config.indexOf('"ai-memory": "deny"')).toBeGreaterThan(config.indexOf('"*"'));
    expect(config.indexOf('"ai-memory *": "deny"')).toBeGreaterThan(config.indexOf('"*"'));
  });
});
