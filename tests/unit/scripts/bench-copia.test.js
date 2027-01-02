/** @jest-environment node */
/**
 * Política da cópia de medição (`scripts/bench/copia.js`).
 *
 * O defeito que este módulo fecha: a cópia do bench era um `cp -a` e a resposta
 * da tarefa ia junto. `scripts/bench/.ignore` só fecha `grep` sem `include`;
 * `rg -g/--glob` sobrepõe ignore, então `include: "*.md"` devolvia o gabarito.
 * A correção é a resposta **não existir** na cópia, e o certificado é a prova de
 * que o instrumento foi conferido no repositório real antes de ela sair.
 *
 * O certificado sozinho não era prova: um JSON editado no disco, transplantado de
 * outra cópia ou deixado num repositório com o histórico do projeto passava. Por
 * isso ele é amarrado ao baseline de um commit (`exigirBaselineDaCopia`), e a
 * checagem de resposta cobre a **mesma lista** que a preparação exclui.
 */
import { describe, it, expect, afterAll } from '@jest/globals';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AGENTES, CAMINHO_CERTIFICADO, deveExcluirDaCopia, exigirBaselineDaCopia,
  exigirInstrumentoNaCopia, lerCertificado, respostasPresentes, validarCertificado,
} from '../../../scripts/bench/copia.js';

const RAIZ = process.cwd();
const BENCH = path.join(RAIZ, 'scripts', 'bench');
const temporarios = [];

afterAll(() => {
  for (const dir of temporarios) rmSync(dir, { recursive: true, force: true });
});

function fixture() {
  const raiz = mkdtempSync(path.join(os.tmpdir(), 'bench-copia-'));
  temporarios.push(raiz);
  return raiz;
}

function git(raiz, ...args) {
  return execFileSync('git', args, {
    cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function certificado(agente = 'fixer') {
  return {
    ok: true,
    geradoPor: 'scripts/bench/preparar-copia.js',
    agente,
    origem: { raiz: '/repo', head: 'abc123', branch: 'main' },
    instrumentos: { [agente]: { ok: true, problemas: 0 } },
    geradoEm: '2026-11-30T00:00:00.000Z',
  };
}

function escreverCertificado(raiz, dados = certificado()) {
  mkdirSync(path.join(raiz, 'scripts', 'bench'), { recursive: true });
  writeFileSync(path.join(raiz, CAMINHO_CERTIFICADO), JSON.stringify(dados));
}

function commitar(raiz, mensagem = 'baseline') {
  git(raiz, 'init', '-q');
  git(raiz, 'config', 'user.email', 'bench@teste.local');
  git(raiz, 'config', 'user.name', 'Bench Teste');
  git(raiz, 'add', '-A');
  git(raiz, 'commit', '-qm', mensagem);
}

/** Cópia mínima com baseline válido: um commit, certificado dentro dele. */
function copia(agente = 'fixer', dados = certificado(agente)) {
  return copiaCom(agente, {}, dados);
}

/** Cópia com arquivos extras já no baseline (ex.: docs que vazam a resposta). */
function copiaCom(agente, arquivos = {}, dados = certificado(agente)) {
  const raiz = fixture();
  escreverCertificado(raiz, dados);
  writeFileSync(path.join(raiz, '.ai-memory.toml'), 'workspace = "default"\nproject = "bench"\n');
  for (const [relativo, conteudo] of Object.entries(arquivos)) {
    mkdirSync(path.dirname(path.join(raiz, relativo)), { recursive: true });
    writeFileSync(path.join(raiz, relativo), conteudo);
  }
  commitar(raiz);
  return raiz;
}

describe('o que sai da cópia', () => {
  it('tira a resposta do bench de todos os papéis', () => {
    for (const agente of AGENTES) {
      expect(deveExcluirDaCopia('scripts/bench/ground-truth.js', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/PLANO_ACAO_BENCH_NEXT_16.5.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/adr/0022-enable-frontend-checklist-remote-mcp.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/melhoria_design.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('estrutura.html', agente)).toBe(true);
      expect(deveExcluirDaCopia('estrutura_extras.html', agente)).toBe(true);
      expect(deveExcluirDaCopia('estrutura_isolados.html', agente)).toBe(true);
      expect(deveExcluirDaCopia('scripts/bench/orchestrator/gabarito.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('scripts/bench/orchestrator/pontuacao.js', agente)).toBe(true);
      expect(deveExcluirDaCopia('scripts/bench/orchestrator/pontuar.js', agente)).toBe(true);
      expect(deveExcluirDaCopia('scripts/bench/orchestrator/rubrica.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('scripts/bench/papeis/gabarito-explorer.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('scripts/bench/papeis/resultados/x.ndjson', agente)).toBe(true);
      expect(deveExcluirDaCopia('scripts/bench/orchestrator/resultados/x.ndjson', agente)).toBe(true);
      expect(deveExcluirDaCopia('tests/unit/scripts/bench-pontuar.test.js', agente)).toBe(true);
    }
  });

  it('cobre TODO gabarito que existe no repositório', () => {
    const gabaritos = readdirSync(path.join(BENCH, 'papeis')).filter((f) => /^gabarito-.*\.md$/.test(f));
    // Na cópia de medição os gabaritos não existem — o invariante vale no
    // repositório real, de onde a cópia é preparada.
    if (gabaritos.length === 0) return;
    for (const arquivo of gabaritos) {
      expect(deveExcluirDaCopia(`scripts/bench/papeis/${arquivo}`, 'explorer')).toBe(true);
    }
  });

  it('tira o histórico, os artefatos de build e os segredos de ambiente', () => {
    expect(deveExcluirDaCopia('.git/objects/ab/cdef', 'designer')).toBe(true);
    expect(deveExcluirDaCopia('.audit-worktree/agente/docs/melhoria_agente.md', 'explorer')).toBe(true);
    expect(deveExcluirDaCopia('.next/server/chunks/x.js', 'explorer')).toBe(true);
    expect(deveExcluirDaCopia('coverage/pages/api/status.js.html', 'fixer')).toBe(true);
    expect(deveExcluirDaCopia('.env.local', 'fixer')).toBe(true);
    expect(deveExcluirDaCopia('.ai-memory.toml', 'fixer')).toBe(true);
    expect(deveExcluirDaCopia('CHANGELOG.md', 'oracle')).toBe(true);
    expect(deveExcluirDaCopia('docs/PENDENCIAS_seguranca-rotas-api.md', 'oracle')).toBe(true);
  });

  it('tira os docs que enumeram a superfície só dos papéis de código', () => {
    for (const agente of ['explorer', 'orchestrator', 'fixer']) {
      expect(deveExcluirDaCopia('docs/PROJECT_pages.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/PROJECT_lib.md', agente)).toBe(true);
      expect(deveExcluirDaCopia('docs/PROJECT_raiz.md', agente)).toBe(true);
    }
    // `oracle` e `designer` dependem de documento por desenho: ADR-0010 e MASTER.
    expect(deveExcluirDaCopia('docs/PROJECT_pages.md', 'oracle')).toBe(false);
    expect(deveExcluirDaCopia('docs/PROJECT_pages.md', 'designer')).toBe(false);
    expect(deveExcluirDaCopia('docs/PROJECT_raiz.md', 'oracle')).toBe(false);
    expect(deveExcluirDaCopia('docs/PROJECT_raiz.md', 'designer')).toBe(false);
    expect(deveExcluirDaCopia('docs/adr/0010-admin-como-cargo-e-validacao-de-nome.md', 'oracle')).toBe(false);
    expect(deveExcluirDaCopia('design-system/MASTER.md', 'designer')).toBe(false);
  });

  it('mantém o enunciado e os instrumentos de conferência', () => {
    for (const agente of AGENTES) {
      expect(deveExcluirDaCopia('scripts/bench/papeis/tarefa-explorer.md', agente)).toBe(false);
      expect(deveExcluirDaCopia('scripts/bench/papeis/rodar.js', agente)).toBe(false);
      expect(deveExcluirDaCopia('scripts/bench/papeis/conferir.js', agente)).toBe(false);
      expect(deveExcluirDaCopia('scripts/bench/papeis/regressao-s1.js', agente)).toBe(false);
      expect(deveExcluirDaCopia('scripts/bench/papeis/contaminacao.js', agente)).toBe(false);
      expect(deveExcluirDaCopia('scripts/bench/orchestrator/tarefa.md', agente)).toBe(false);
    }
  });
});

describe('detecção de resposta na cópia', () => {
  it('lista o que ainda está lá e fica vazio na cópia limpa', () => {
    const raiz = fixture();
    mkdirSync(path.join(raiz, 'scripts', 'bench', 'papeis'), { recursive: true });
    writeFileSync(path.join(raiz, 'scripts', 'bench', 'papeis', 'gabarito-fixer.md'), 'resposta\n');
    expect(respostasPresentes(raiz, 'fixer')).toEqual(['scripts/bench/papeis/gabarito-fixer.md']);

    rmSync(path.join(raiz, 'scripts', 'bench', 'papeis', 'gabarito-fixer.md'));
    expect(respostasPresentes(raiz, 'fixer')).toEqual([]);
  });

  it('não se limita aos gabaritos: docs, CHANGELOG, build e canário também contam', () => {
    const raiz = fixture();
    const arquivos = [
      'CHANGELOG.md',
      'docs/PENDENCIAS_seguranca-rotas-api.md',
      'docs/PLANO_ACAO_BENCH_NEXT_16.5.md',
      'docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md',
      'docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md',
      'docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md',
      'docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md',
      'docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md',
      'docs/adr/0008-modelos-free-por-agente-sem-repeticao.md',
      'docs/adr/0022-enable-frontend-checklist-remote-mcp.md',
      'docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md',
      'docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md',
      'docs/melhoria_agente.md',
      'docs/melhoria_design.md',
      'estrutura.html',
      'estrutura_extras.html',
      'estrutura_isolados.html',
      'scripts/bench/orchestrator/pontuacao.js',
      'scripts/bench/orchestrator/pontuar.js',
      'tests/unit/scripts/bench-ground-truth.test.js',
      'tests/unit/scripts/bench-pontuar.test.js',
    ];
    for (const relativo of arquivos) {
      mkdirSync(path.dirname(path.join(raiz, relativo)), { recursive: true });
      writeFileSync(path.join(raiz, relativo), 'resposta\n');
    }
    mkdirSync(path.join(raiz, '.next'), { recursive: true });
    mkdirSync(path.join(raiz, 'coverage'), { recursive: true });
    mkdirSync(path.join(raiz, '.audit-worktree'), { recursive: true });
    writeFileSync(path.join(raiz, '.env.local'), 'SEGREDO=1\n');

    expect(respostasPresentes(raiz, 'fixer')).toEqual(expect.arrayContaining([
      'CHANGELOG.md',
      'docs/PENDENCIAS_seguranca-rotas-api.md',
      'docs/PLANO_ACAO_BENCH_NEXT_16.5.md',
      'docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md',
      'docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md',
      'docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md',
      'docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md',
      'docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md',
      'docs/adr/0008-modelos-free-por-agente-sem-repeticao.md',
      'docs/adr/0022-enable-frontend-checklist-remote-mcp.md',
      'docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md',
      'docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md',
      'docs/melhoria_agente.md',
      'docs/melhoria_design.md',
      'estrutura.html',
      'estrutura_extras.html',
      'estrutura_isolados.html',
      'scripts/bench/orchestrator/pontuacao.js',
      'scripts/bench/orchestrator/pontuar.js',
      'tests/unit/scripts/bench-ground-truth.test.js',
      'tests/unit/scripts/bench-pontuar.test.js',
      '.next',
      'coverage',
      '.audit-worktree',
      '.env.local',
    ]));
    expect(respostasPresentes(raiz, 'designer')).toEqual(expect.arrayContaining([
      'docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md',
      'docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md',
      'docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md',
      'docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md',
      'docs/adr/0022-enable-frontend-checklist-remote-mcp.md',
      'docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md',
      'docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md',
      'docs/melhoria_design.md',
    ]));
    expect(respostasPresentes(raiz, 'oracle')).toEqual(expect.arrayContaining([
      'docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md',
      'docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md',
      'docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md',
      'docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md',
      'docs/adr/0022-enable-frontend-checklist-remote-mcp.md',
      'docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md',
      'docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md',
      'docs/melhoria_design.md',
    ]));
  });

  it('aplica os docs de superfície só aos papéis de código', () => {
    const raiz = fixture();
    mkdirSync(path.join(raiz, 'docs'), { recursive: true });
    writeFileSync(path.join(raiz, 'docs', 'PROJECT_pages.md'), 'withAuth\n');
    writeFileSync(path.join(raiz, 'docs', 'PROJECT_lib.md'), 'withAuth\n');
    writeFileSync(path.join(raiz, 'docs', 'PROJECT_raiz.md'), 'next.config.js\n');

    expect(respostasPresentes(raiz, 'explorer')).toEqual([
      'docs/PROJECT_lib.md', 'docs/PROJECT_pages.md', 'docs/PROJECT_raiz.md',
    ]);
    expect(respostasPresentes(raiz, 'fixer')).toEqual([
      'docs/PROJECT_lib.md', 'docs/PROJECT_pages.md', 'docs/PROJECT_raiz.md',
    ]);
    expect(respostasPresentes(raiz, 'oracle')).toEqual([]);
    expect(respostasPresentes(raiz, 'designer')).toEqual([]);
  });

  it('recusa agente desconhecido em vez de devolver lista vazia', () => {
    // O defeito que isto fecha: `preparar-copia.js` chamava `respostasPresentes(destino)`
    // sem o papel; `ARQUIVOS_FORA_POR_AGENTE[undefined]` é `[]`, então os docs de
    // superfície passavam e só o runner (mais tarde) recusava a cópia.
    expect(() => respostasPresentes(fixture(), undefined)).toThrow(/agente desconhecido/);
    expect(() => respostasPresentes(fixture(), 'inexistente')).toThrow(/agente desconhecido/);
  });

  it('permite o marcador e os resultados da própria bateria', () => {
    const raiz = fixture();
    writeFileSync(path.join(raiz, '.ai-memory.toml'), 'workspace = "default"\nproject = "bench"\n');
    mkdirSync(path.join(raiz, 'scripts', 'bench', 'papeis', 'resultados'), { recursive: true });
    writeFileSync(path.join(raiz, 'scripts', 'bench', 'papeis', 'resultados', 'x.ndjson'), '{}\n');
    expect(respostasPresentes(raiz, 'fixer')).toEqual([]);
  });
});

describe('certificado de instrumento', () => {
  const valido = certificado('fixer');

  it('aceita o certificado do próprio papel', () => {
    expect(validarCertificado(valido, 'fixer')).toEqual([]);
  });

  it('recusa papel diferente, ok falso e instrumento ausente', () => {
    expect(validarCertificado(valido, 'explorer').join(' ')).toMatch(/papel "fixer"/);
    expect(validarCertificado({ ...valido, ok: false }, 'fixer').join(' ')).toMatch(/ok/);
    expect(validarCertificado({ ...valido, instrumentos: {} }, 'fixer').join(' ')).toMatch(/instrumento/);
    expect(validarCertificado({ ...valido, origem: {} }, 'fixer').join(' ')).toMatch(/HEAD/);
    expect(validarCertificado({ ...valido, geradoPor: 'outro' }, 'fixer').join(' ')).toMatch(/gerado por/);
  });

  it('exige resposta ausente e certificado presente no baseline', () => {
    const raiz = copia('fixer');
    expect(exigirInstrumentoNaCopia('fixer', raiz)).toEqual(valido);
    expect(lerCertificado(raiz)).toEqual(valido);

    writeFileSync(path.join(raiz, 'scripts', 'bench', 'ground-truth.js'), 'resposta\n');
    expect(() => exigirInstrumentoNaCopia('fixer', raiz)).toThrow(/contém a resposta/);
  });

  it('recusa cópia sem certificado', () => {
    const raiz = fixture();
    mkdirSync(path.join(raiz, 'scripts', 'bench'), { recursive: true });
    writeFileSync(path.join(raiz, '.ai-memory.toml'), 'workspace = "default"\nproject = "bench"\n');
    commitar(raiz);
    expect(() => exigirInstrumentoNaCopia('fixer', raiz)).toThrow(/sem .*instrumento-verificado\.json/);
  });

  it('recusa certificado editado depois do commit', () => {
    const raiz = copia('fixer');
    escreverCertificado(raiz, { ...valido, geradoEm: '2027-01-01T00:00:00.000Z' });
    expect(() => exigirBaselineDaCopia(raiz)).toThrow(/difere do commitado/);
  });

  it('recusa certificado não commitado', () => {
    const raiz = fixture();
    writeFileSync(path.join(raiz, '.ai-memory.toml'), 'workspace = "default"\nproject = "bench"\n');
    commitar(raiz);
    escreverCertificado(raiz, valido);
    expect(() => exigirBaselineDaCopia(raiz)).toThrow(/não está commitado/);
  });

  it('recusa repositório com o histórico do projeto (mais de um commit)', () => {
    const raiz = copia('fixer');
    writeFileSync(path.join(raiz, 'outro.txt'), 'x\n');
    git(raiz, 'add', '-A');
    git(raiz, 'commit', '-qm', 'segundo');
    expect(() => exigirBaselineDaCopia(raiz)).toThrow(/commits/);
  });

  it('recusa instrumento editado depois da preparação', () => {
    const raiz = copia('fixer');
    mkdirSync(path.join(raiz, 'scripts', 'bench', 'papeis'), { recursive: true });
    writeFileSync(path.join(raiz, 'scripts', 'bench', 'papeis', 'rodar.js'), 'adulterado\n');
    expect(() => exigirBaselineDaCopia(raiz)).toThrow(/diverge do baseline/);
  });

  it('recusa docs de superfície num certificado de papel de código, mas não no oracle', () => {
    const raizExplorer = copiaCom('explorer', { 'docs/PROJECT_pages.md': 'withAuth\n' });
    expect(() => exigirInstrumentoNaCopia('explorer', raizExplorer)).toThrow(/contém a resposta/);

    // No `oracle` o doc é insumo da tarefa: a mesma árvore é aceita.
    const raizOracle = copiaCom('oracle', { 'docs/PROJECT_pages.md': 'withAuth\n' });
    expect(() => exigirInstrumentoNaCopia('oracle', raizOracle)).not.toThrow();
  });
});
