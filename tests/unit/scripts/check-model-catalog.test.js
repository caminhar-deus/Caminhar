/** @jest-environment node */
/**
 * Funções puras do preflight de catálogo (`scripts/diagnostics/check-model-catalog.js`).
 *
 * O caminho que importa é o negativo: um id que saiu do catálogo precisa ser
 * REPORTADO (e o script sai com código 1). Sem este teste, a comparação só é
 * exercitada no dia em que alguém confia num id morto.
 */
import { describe, it, expect, afterAll } from '@jest/globals';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_MODEL_SNAPSHOT_REL,
  DEFAULT_SNAPSHOT_MAX_AGE_DAYS,
  agentModels,
  buildModelCatalogSnapshot,
  checkOpencodeSessionParity,
  debugAgentsArgs,
  detectSharedModels,
  diffCatalog,
  evaluateSnapshotFreshness,
  exitCodeForReadStatus,
  expectedAgents,
  formatCatalogReadError,
  missingModels,
  parseCatalog,
  parseCliArgs,
  parseJsonc,
  parseModeArgs,
  presetModels,
} from '../../../scripts/diagnostics/model-catalog.js';

const tmpDirs = [];

afterAll(() => {
  for (const dir of tmpDirs) rmSync(dir, { recursive: true, force: true });
});

function createTmpDir(prefix = 'check-model-catalog-') {
  const dir = mkdtempSync(path.join(os.tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

describe('parseCatalog', () => {
  it('lê uma linha por modelo e ignora vazias e texto sem provider', () => {
    const catalog = parseCatalog('opencode/big-pickle\n\nollama/qwen3-coder:30b\nalgum aviso\n');
    expect([...catalog]).toEqual(['opencode/big-pickle', 'ollama/qwen3-coder:30b']);
  });
});

describe('agentModels', () => {
  it('monta provider/id e aceita modelo em string', () => {
    expect(agentModels([
      { id: 'designer', model: { providerID: 'opencode', id: 'big-pickle' } },
      { id: 'build' },
      { id: 'legado', model: 'opencode/iceman-free' },
    ])).toEqual([
      { agent: 'designer', id: 'opencode/big-pickle' },
      { agent: 'legado', id: 'opencode/iceman-free' },
    ]);
  });
});

describe('expectedAgents', () => {
  const config = {
    preset: 'zen',
    presets: {
      base: { orchestrator: { model: 'ollama/x' }, explorer: { model: 'ollama/x' } },
      local: { extends: 'base', oracle: { model: 'ollama/x' } },
      zen: {
        extends: 'local',
        marketplace: { enabled: true },
        // forma canônica convivendo com a plana, como `normalizePreset` aceita
        agents: { designer: { mcps: [] } },
        fixer: { model: ['opencode/a', 'opencode/b'] },
      },
      solto: { conciliador: { model: 'opencode/c' } },
    },
    agents: { librarian: { mcps: [] }, auditor: { mcps: [] } },
  };

  it('soma a cadeia de extends, as duas sintaxes do preset e o bloco agents raiz', () => {
    expect(expectedAgents(config).sort()).toEqual([
      'auditor', 'designer', 'explorer', 'fixer', 'oracle', 'orchestrator',
    ]);
  });

  it('não confunde preset irmão com herança e devolve só o agents raiz sem preset ativo', () => {
    expect(expectedAgents(config)).not.toContain('conciliador');
    expect(expectedAgents({ preset: 'inexistente', presets: {}, agents: { auditor: {} } })).toEqual(['auditor']);
  });

  it('descarta disabled_agents com alias, mas mantém papéis protegidos', () => {
    const comDesligados = { ...config, disabled_agents: ['explore', 'designer', 'orchestrator', 'councillor'] };
    const nomes = expectedAgents(comDesligados);

    expect(nomes).not.toContain('explorer');
    expect(nomes).not.toContain('designer');
    expect(nomes).toContain('orchestrator');
    expect(nomes).toContain('oracle');
  });

  it('aplica o default do host: observer fica fora mesmo sem disabled_agents', () => {
    const comObserver = { preset: 'x', presets: { x: { observer: { model: 'a/b' }, oracle: { model: 'a/b' } } } };
    expect(expectedAgents(comObserver)).toEqual(['oracle']);
  });

  it('pega o plugin que não carregou: só title/build/plan compilados', () => {
    const compilados = new Set(['build', 'plan', 'title']);
    expect(expectedAgents(config).filter((agent) => !compilados.has(agent)).sort()).toEqual([
      'auditor', 'designer', 'explorer', 'fixer', 'oracle', 'orchestrator',
    ]);
  });
});

describe('missingModels', () => {
  it('aponta só o que não está no catálogo', () => {
    const catalog = parseCatalog('opencode/deepseek-v4.1-flash-free\nopencode/big-pickle\n');
    const models = agentModels([
      { id: 'orchestrator', model: { providerID: 'opencode', id: 'deepseek-v4.1-flash-free' } },
      { id: 'designer', model: { providerID: 'opencode', id: 'crouton-alpha-free' } },
    ]);
    expect(missingModels(models, catalog)).toEqual([
      { agent: 'designer', id: 'opencode/crouton-alpha-free' },
    ]);
  });
});

describe('parseJsonc', () => {
  it('remove comentário de linha e de bloco e vírgula final', () => {
    const texto = `{
      // primário do orchestrator
      "preset": "zen", /* bloco
      comentado */
      "presets": { "zen": { "orchestrator": { "model": ["opencode/a", "opencode/b",] }, }, },
    }`;
    expect(parseJsonc(texto)).toEqual({
      preset: 'zen',
      presets: { zen: { orchestrator: { model: ['opencode/a', 'opencode/b'] } } },
    });
  });

  it('preserva `//` dentro de string e aspas escapadas', () => {
    const texto = '{ "url": "https://exemplo.test/a", "aspas": "diz \\"oi\\" // nao e comentario" }';
    expect(parseJsonc(texto)).toEqual({
      url: 'https://exemplo.test/a',
      aspas: 'diz "oi" // nao e comentario',
    });
  });

  it('explode em JSON inválido em vez de devolver preset meio-lido', () => {
    expect(() => parseJsonc('{ "preset": "zen" ')).toThrow();
  });
});

describe('presetModels', () => {
  const config = {
    preset: 'zen',
    presets: {
      local: { orchestrator: { model: 'ollama/qwen3-coder:30b' } },
      zen: {
        orchestrator: { model: ['opencode/deepseek-v4.1-flash-free', 'opencode/glm-5.3-flash-free'] },
        oracle: { model: 'opencode/minimax-m3.1-flash-free' },
        fixer: { mcps: {} },
      },
    },
  };

  it('lê só o preset ativo, na ordem, marcando a reserva pela posição', () => {
    expect(presetModels(config).agentes).toEqual([
      { agent: 'orchestrator', id: 'opencode/deepseek-v4.1-flash-free', posicao: 0 },
      { agent: 'orchestrator', id: 'opencode/glm-5.3-flash-free', posicao: 1 },
      { agent: 'oracle', id: 'opencode/minimax-m3.1-flash-free', posicao: 0 },
    ]);
  });

  it('devolve vazio quando o preset ativo não tem bloco', () => {
    expect(presetModels({ preset: 'inexistente', presets: {} })).toEqual({
      preset: 'inexistente', agentes: [],
    });
    expect(presetModels({})).toEqual({ preset: null, agentes: [] });
  });

  it('a reserva morta é pega pela mesma checagem do primário', () => {
    const { agentes } = presetModels(config);
    const catalog = parseCatalog('opencode/deepseek-v4.1-flash-free\nopencode/minimax-m3.1-flash-free\n');
    const reservas = agentes.filter(({ posicao }) => posicao > 0);
    expect(missingModels(reservas, catalog)).toEqual([
      { agent: 'orchestrator', id: 'opencode/glm-5.3-flash-free', posicao: 1 },
    ]);
  });
});

describe('formatCatalogReadError', () => {
  it('classifica ENOENT como NAO_VERIFICADO preservando motivo e resumindo o preset local válido', () => {
    const error = Object.assign(new Error('spawnSync opencode ENOENT'), { code: 'ENOENT' });
    const result = formatCatalogReadError(error, { preset: 'zen', total: 6, reservas: 1 });

    expect(result.status).toBe('NAO_VERIFICADO');
    expect(result.lines.join('\n')).toContain('status: NÃO VERIFICADO');
    expect(result.lines.join('\n')).toContain('motivo: spawnSync opencode ENOENT');
    expect(result.lines.join('\n')).toContain(
      'sintaxe válida (preset `zen`, 6 modelo(s), 1 reserva(s)), mas o catálogo vivo NÃO foi consultado.'
    );
  });

  it('reporta erro de sintaxe do preset local quando ENOENT ocorre com presetSummary.error', () => {
    const error = new Error('spawnSync opencode ENOENT');
    const result = formatCatalogReadError(error, { error: 'Unexpected token } in JSON' });

    expect(result.status).toBe('NAO_VERIFICADO');
    expect(result.lines.join('\n')).toContain(
      'preset local (.opencode/oh-my-opencode-slim.json): ERRO — Unexpected token } in JSON'
    );
  });

  it('classifica falhas diferentes de ENOENT como ERRO mantendo a mensagem padrão', () => {
    const error = Object.assign(new Error('Command failed: opencode models\ntimeout'), { code: 'ETIMEDOUT' });
    const result = formatCatalogReadError(error, { preset: 'zen', total: 6, reservas: 1 });

    expect(result.status).toBe('ERRO');
    expect(result).toEqual({
      status: 'ERRO',
      lines: [
        'models:check — não foi possível ler o catálogo do OpenCode.',
        '  motivo: Command failed: opencode models',
        '  conferir: `opencode debug agents` e `opencode models` respondem?',
      ],
    });
  });
});

describe('portabilidade do preflight', () => {
  it('lê a config do disco por padrão e o serviço só quando pedido', () => {
    expect(parseModeArgs([])).toEqual({ modo: 'standalone', erro: null });
    expect(parseModeArgs(['--standalone'])).toEqual({ modo: 'standalone', erro: null });
    expect(parseModeArgs(['--service'])).toEqual({ modo: 'service', erro: null });
  });

  it('rejeita flag desconhecida e as duas fontes ao mesmo tempo', () => {
    expect(parseModeArgs(['--turbo']).erro).toContain('--turbo');
    expect(parseModeArgs(['--standalone', '--service']).erro).toContain('OU');
  });

  it('monta `debug agents` com --standalone fora do modo serviço', () => {
    expect(debugAgentsArgs('standalone')).toEqual(['debug', 'agents', '--standalone']);
    expect(debugAgentsArgs('service')).toEqual(['debug', 'agents']);
  });

  it('separa "não verificado" (2) de falha real (1) no código de saída', () => {
    expect(exitCodeForReadStatus('NAO_VERIFICADO')).toBe(2);
    expect(exitCodeForReadStatus('ERRO')).toBe(1);
  });

  it('sai 2 com "NÃO VERIFICADO" quando o CLI opencode não está no PATH', () => {
    const script = path.join(process.cwd(), 'scripts', 'diagnostics', 'check-model-catalog.js');
    let erro;
    try {
      execFileSync(process.execPath, [script], {
        encoding: 'utf8',
        env: { ...process.env, PATH: '' },
        stdio: 'pipe',
      });
    } catch (capturado) {
      erro = capturado;
    }

    expect(erro?.status).toBe(2);
    expect(erro?.stderr).toContain('status: NÃO VERIFICADO');
    expect(erro?.stderr).toContain('spawnSync opencode ENOENT');
  });
});

describe('monitoramento e snapshot de catálogo (model-catalog.js)', () => {
  it('parseCliArgs aceita flags de snapshot, listagem, JSON e frescor com padrões corretos', () => {
    expect(parseCliArgs([])).toEqual({
      modo: 'standalone',
      json: false,
      listCatalog: false,
      writeSnapshot: null,
      compareSnapshot: null,
      fromSnapshot: null,
      maxAgeDays: DEFAULT_SNAPSHOT_MAX_AGE_DAYS,
      erro: null,
    });
    expect(parseCliArgs(['--write-snapshot', '--list-catalog', '--json'])).toMatchObject({
      modo: 'standalone',
      json: true,
      listCatalog: true,
      writeSnapshot: DEFAULT_MODEL_SNAPSHOT_REL,
      erro: null,
    });
    expect(parseCliArgs(['--from-snapshot=/tmp/s.json', '--max-age-days', '3'])).toMatchObject({
      fromSnapshot: '/tmp/s.json',
      maxAgeDays: 3,
      erro: null,
    });
    expect(parseCliArgs(['--from-snapshot', '--write-snapshot']).erro).toContain('combinado');
    expect(parseCliArgs(['--from-snapshot', '--service']).erro).toContain('combinado');
    expect(parseCliArgs(['--max-age-days', '0']).erro).toContain('--max-age-days inválido');
  });

  it('diffCatalog identifica adições, remoções e mantidos ordenados', () => {
    expect(diffCatalog(
      ['opencode/b', 'opencode/c', 'opencode/d'],
      ['opencode/a', 'opencode/b', 'opencode/c']
    )).toEqual({
      added: ['opencode/d'],
      removed: ['opencode/a'],
      unchangedCount: 2,
    });
  });

  it('detectSharedModels identifica modelo concentrado em múltiplos slots sem confundir session.model', () => {
    const presetEntries = [
      { agent: 'orchestrator', id: 'opencode/muse-ember-1.1-free', posicao: 0 },
      { agent: 'orchestrator', id: 'opencode/hy4-flash-free', posicao: 1 },
      { agent: 'explorer', id: 'opencode/hy4-flash-free', posicao: 0 },
      { agent: 'oracle', id: 'opencode/big-pickle', posicao: 0 },
    ];
    const shared = detectSharedModels({
      presetEntries,
      sessionModels: { model: 'opencode/muse-ember-1.1-free', small_model: 'opencode/hy4-flash-free' },
    });
    expect(shared).toEqual([
      {
        id: 'opencode/hy4-flash-free',
        slots: ['reserve:orchestrator', 'primary:explorer', 'session:small_model'],
        count: 3,
      },
    ]);
  });

  it('checkOpencodeSessionParity valida catálogo de sessão e divergência contra primário do orchestrator', () => {
    const presetEntries = [{ agent: 'orchestrator', id: 'opencode/muse-ember-1.1-free', posicao: 0 }];
    const catalog = new Set(['opencode/muse-ember-1.1-free', 'opencode/hy4-flash-free']);

    expect(checkOpencodeSessionParity({
      opencodeConfig: { model: 'opencode/muse-ember-1.1-free', small_model: 'opencode/hy4-flash-free' },
      presetEntries,
      catalog,
    })).toEqual({
      sessionModel: 'opencode/muse-ember-1.1-free',
      smallModel: 'opencode/hy4-flash-free',
      orchestratorPrimary: 'opencode/muse-ember-1.1-free',
      sessionMatchesOrchestrator: true,
      missingFromCatalog: [],
      warnings: [],
    });

    const divergente = checkOpencodeSessionParity({
      opencodeConfig: { model: 'opencode/hy4-flash-free', small_model: 'opencode/morto-free' },
      presetEntries,
      catalog,
    });
    expect(divergente.sessionMatchesOrchestrator).toBe(false);
    expect(divergente.missingFromCatalog).toEqual([{ field: 'small_model', id: 'opencode/morto-free' }]);
    expect(divergente.warnings[0]).toContain('diverge');
  });

  it('evaluateSnapshotFreshness e buildModelCatalogSnapshot avaliam idade e formato', () => {
    const snap = buildModelCatalogSnapshot({
      generatedAt: '2027-01-01T00:00:00.000Z',
      gitSha: 'abc12345',
      mode: 'standalone',
      preset: 'zen',
      catalogIds: ['opencode/z', 'opencode/a'],
      compiledModels: [],
      reserveModels: [],
      sessionParity: null,
      sharedModels: [],
      catalogDiff: null,
    });
    expect(snap.schemaVersion).toBe(1);
    expect(snap.catalog).toEqual({ count: 2, ids: ['opencode/a', 'opencode/z'] });

    expect(evaluateSnapshotFreshness(snap, { now: '2027-01-03T00:00:00.000Z', maxAgeDays: 7 })).toEqual({
      validTimestamp: true,
      ageDays: 2,
      maxAgeDays: 7,
      stale: false,
    });
    expect(evaluateSnapshotFreshness(snap, { now: '2027-01-12T00:00:00.000Z', maxAgeDays: 7 }).stale).toBe(true);
    expect(evaluateSnapshotFreshness({ generatedAt: 'invalido' }).stale).toBe(true);
  });
});

describe('CLI check-model-catalog.js — snapshot e modo offline', () => {
  const script = path.join(process.cwd(), 'scripts', 'diagnostics', 'check-model-catalog.js');
  const preset = parseJsonc(readFileSync(path.join(process.cwd(), '.opencode', 'oh-my-opencode-slim.json'), 'utf8'));
  const opencodeCfg = parseJsonc(readFileSync(path.join(process.cwd(), 'opencode.jsonc'), 'utf8'));
  const presetInfo = presetModels(preset);
  const primaries = presetInfo.agentes.filter((e) => e.posicao === 0);
  const allPresetAndSessionIds = [...new Set([
    ...presetInfo.agentes.map((e) => e.id),
    opencodeCfg.model,
    opencodeCfg.small_model,
  ].filter(Boolean))];

  function setupFakeOpencode(catalogIds) {
    const dir = createTmpDir('fake-oc-cli-');
    const agentsJson = JSON.stringify(
      primaries.map(({ agent, id }) => {
        const [providerID, modelID] = id.split('/');
        return { id: agent, model: { providerID, id: modelID } };
      })
    );
    const binDir = path.join(dir, 'bin');
    mkdirSync(binDir, { recursive: true });
    writeFileSync(
      path.join(binDir, 'opencode'),
      `#!/bin/sh
if [ "$1" = "debug" ]; then
  printf '%s\\n' '${agentsJson.replace(/'/g, "'\\''")}'
  exit 0
fi
if [ "$1" = "models" ]; then
  printf '%s\\n' ${catalogIds.map((id) => `'${id}'`).join(' ')}
  exit 0
fi
exit 1
`
    );
    chmodSync(path.join(binDir, 'opencode'), 0o755);
    return { dir, binDir };
  }

  it('grava snapshot JSON e calcula diff na segunda escrita', () => {
    const { dir, binDir } = setupFakeOpencode([...allPresetAndSessionIds, 'opencode/antigo-free']);
    const snapshotFile = path.join(dir, 'snapshot.json');
    const env = { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH}` };

    const r1 = spawnSync(process.execPath, [script, '--write-snapshot', snapshotFile, '--json'], { encoding: 'utf8', env });
    expect(r1.status).toBe(0);
    const out1 = JSON.parse(r1.stdout);
    expect(out1.schemaVersion).toBe(1);
    expect(out1.status).toBe('ok');
    expect(out1.catalogDiff).toBeNull();
    expect(existsSync(snapshotFile)).toBe(true);

    const { binDir: binDir2 } = setupFakeOpencode([...allPresetAndSessionIds, 'opencode/novo-free']);
    const env2 = { ...process.env, PATH: `${binDir2}${path.delimiter}${process.env.PATH}` };
    const r2 = spawnSync(process.execPath, [script, '--write-snapshot', snapshotFile, '--json'], { encoding: 'utf8', env: env2 });
    expect(r2.status).toBe(0);
    const out2 = JSON.parse(r2.stdout);
    expect(out2.catalogDiff).toMatchObject({
      added: ['opencode/novo-free'],
      removed: ['opencode/antigo-free'],
    });
  });

  it('valida --from-snapshot sem opencode no PATH (exit 0 válido, exit 1 incompleto, aviso de defasagem)', () => {
    const dir = createTmpDir('offline-snap-');
    const okSnap = path.join(dir, 'ok.json');
    writeFileSync(okSnap, JSON.stringify({
      schemaVersion: 1,
      generatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      catalog: { count: allPresetAndSessionIds.length, ids: allPresetAndSessionIds },
    }));

    const rOk = spawnSync(
      process.execPath,
      [script, '--from-snapshot', okSnap, '--max-age-days', '1'],
      { encoding: 'utf8', env: { ...process.env, PATH: '' } }
    );
    expect(rOk.status).toBe(0);
    expect(rOk.stdout).toContain('leitura offline baseada em snapshot');
    expect(rOk.stdout).toContain('AVISO: snapshot defasado');

    const incompleteSnap = path.join(dir, 'incompleto.json');
    writeFileSync(incompleteSnap, JSON.stringify({
      schemaVersion: 1,
      generatedAt: new Date().toISOString(),
      catalog: { count: 1, ids: [primaries[0].id] },
    }));
    const rFail = spawnSync(
      process.execPath,
      [script, '--from-snapshot', incompleteSnap],
      { encoding: 'utf8', env: { ...process.env, PATH: '' } }
    );
    expect(rFail.status).toBe(1);
    expect(rFail.stderr).toContain('ausente(s) do snapshot');
  });

  it('com PATH vazio e --write-snapshot sai 2 e NÃO cria arquivo de snapshot', () => {
    const dir = createTmpDir('no-fake-snap-');
    const snapTarget = path.join(dir, 'nao-deve-existir.json');
    const res = spawnSync(
      process.execPath,
      [script, '--write-snapshot', snapTarget],
      { encoding: 'utf8', env: { ...process.env, PATH: '' } }
    );
    expect(res.status).toBe(2);
    expect(res.stderr).toContain('status: NÃO VERIFICADO');
    expect(existsSync(snapTarget)).toBe(false);
  });
});
