#!/usr/bin/env node
/**
 * Preflight do catálogo de modelos do preset `zen` (provedor `opencode`).
 *
 * Por que existe: um id que saiu do catálogo NÃO é classificado como failover
 * pelo slim (`provider.no-route` chega com `failover: false`), então o agente
 * não cai na reserva — ele quebra em silêncio ou cai no default do provider.
 * A única proteção contra esse modo de falha é conferir o catálogo antes.
 *
 * Duas fontes, de propósito:
 * - `opencode debug agents` diz o que o host compila como PRIMÁRIO de cada agente.
 *   A leitura é feita com `--standalone` por padrão: um servidor privado compila a
 *   config DO DISCO, sem depender do serviço de fundo. Assim o preflight continua
 *   verdadeiro logo depois de editar o preset, em outra máquina e na CI — o serviço
 *   de fundo só recarrega a config no restart e responderia com o estado antigo.
 *   `--service` lê a config que o serviço já compilou, para conferir o host em
 *   execução depois do restart;
 * - o preset `.opencode/oh-my-opencode-slim.json` é a única fonte da CADEIA DE
 *   RESERVA (`"model": [primário, reserva]`), que não aparece em `debug agents`
 *   nem em `debug config`. Antes de 15/11/2026 um id de reserva morto passava
 *   despercebido por aqui; o custo desse buraco é justamente o modo de falha que
 *   este script existe para pegar.
 *
 * O catálogo vem de `opencode models`.
 *
 * Códigos de saída: 0 = verificado; 1 = falha real (id morto, plugin fora,
 * preset ilegível); 2 = NÃO VERIFICADO (CLI `opencode` ausente do PATH, ex. CI ou
 * outro host) — não é defeito do projeto e não deve ser lido como "aprovado".
 *
 * Terceiro modo de falha (23/11/2026): plugin que NÃO carrega. Nesse caso o host
 * compila só os agentes próprios e `debug agents` não traz os papéis do preset —
 * a checagem precisa falhar em vez de conferir o que sobrou. Os nomes esperados
 * saem do próprio preset (`expectedAgents`).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import {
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
  presetModels,
} from './model-catalog.js';

const RAIZ = path.resolve(import.meta.dirname, '..', '..');
const PRESET = path.join(RAIZ, '.opencode', 'oh-my-opencode-slim.json');
const OPENCODE_CONFIG = path.join(RAIZ, 'opencode.jsonc');

function run(args) {
  return execFileSync('opencode', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function readGitSha() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: RAIZ,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim() || null;
  } catch {
    return null;
  }
}

function readLocalPreset() {
  try {
    const config = parseJsonc(readFileSync(PRESET, 'utf8'));
    return { config, presets: presetModels(config), presetError: null };
  } catch (error) {
    return { config: null, presets: null, presetError: error };
  }
}

function readLocalOpencodeConfig() {
  if (!existsSync(OPENCODE_CONFIG)) {
    return { config: null, error: null };
  }
  try {
    return { config: parseJsonc(readFileSync(OPENCODE_CONFIG, 'utf8')), error: null };
  } catch (error) {
    return { config: null, error };
  }
}

function readSnapshotFile(targetPath) {
  const absPath = path.resolve(RAIZ, targetPath);
  if (!existsSync(absPath)) {
    return { absPath, snapshot: null, exists: false, error: new Error(`arquivo não encontrado: ${path.relative(RAIZ, absPath) || absPath}`) };
  }
  try {
    const parsed = JSON.parse(readFileSync(absPath, 'utf8'));
    const ids = parsed?.catalog?.ids;
    if (!Array.isArray(ids) || ids.length === 0) {
      return { absPath, snapshot: null, exists: true, error: new Error('snapshot inválido: catalog.ids ausente ou vazio') };
    }
    return { absPath, snapshot: parsed, exists: true, error: null };
  } catch (error) {
    return { absPath, snapshot: null, exists: true, error };
  }
}

function printWarningsAndShared(sessionParity, sharedModels) {
  if (sessionParity?.warnings?.length > 0) {
    console.log('');
    for (const warning of sessionParity.warnings) {
      console.log(`aviso: ${warning}`);
    }
  }
  if (sharedModels.length > 0) {
    console.log('\naviso de concentração (modelo compartilhado em múltiplos slots):');
    for (const item of sharedModels) {
      console.log(`  - ${item.id} (${item.count} slots: ${item.slots.join(', ')})`);
    }
  }
}

function printDiffSummary(catalogDiff, labelPath) {
  if (!catalogDiff) return;
  const rel = path.relative(RAIZ, labelPath) || labelPath;
  console.log(`\ndiff vs snapshot anterior (${rel}): +${catalogDiff.added.length} adicionado(s), -${catalogDiff.removed.length} removido(s), ${catalogDiff.unchangedCount} mantido(s)`);
  if (catalogDiff.added.length > 0) console.log(`  adicionados: ${catalogDiff.added.join(', ')}`);
  if (catalogDiff.removed.length > 0) console.log(`  removidos:   ${catalogDiff.removed.join(', ')}`);
}

function runFromSnapshot(args) {
  const { absPath, snapshot, error: snapshotError } = readSnapshotFile(args.fromSnapshot);
  if (snapshotError) {
    if (args.json) {
      console.log(JSON.stringify({ source: 'snapshot', snapshotPath: path.relative(RAIZ, absPath), ok: false, error: snapshotError.message }, null, 2));
    } else {
      console.error(`models:check — não foi possível ler snapshot (${path.relative(RAIZ, absPath)}): ${snapshotError.message}`);
    }
    process.exit(1);
  }

  const { presets, presetError } = readLocalPreset();
  const { config: opencodeCfg, error: opencodeError } = readLocalOpencodeConfig();

  if (presetError) {
    console.error(`models:check — preset ilegível: ${presetError.message.split('\n')[0]}`);
    process.exit(1);
  }
  if (opencodeError) {
    console.error(`models:check — opencode.jsonc ilegível: ${opencodeError.message.split('\n')[0]}`);
    process.exit(1);
  }
  if (!presets || presets.agentes.length === 0) {
    console.error('models:check — o preset não declara modelo nenhum; nada a conferir.');
    process.exit(1);
  }

  const catalog = new Set(snapshot.catalog.ids);
  const primaries = presets.agentes.filter(({ posicao }) => posicao === 0);
  const reserves = presets.agentes.filter(({ posicao }) => posicao > 0);
  const missingPrimaries = missingModels(primaries, catalog);
  const missingReserves = missingModels(reserves, catalog);
  const sessionParity = checkOpencodeSessionParity({
    opencodeConfig: opencodeCfg,
    presetEntries: presets.agentes,
    catalog,
  });
  const sharedModels = detectSharedModels({
    presetEntries: presets.agentes,
    sessionModels: opencodeCfg,
  });
  const freshness = evaluateSnapshotFreshness(snapshot, { maxAgeDays: args.maxAgeDays });

  const ok =
    missingPrimaries.length === 0 &&
    missingReserves.length === 0 &&
    sessionParity.missingFromCatalog.length === 0;

  if (args.json) {
    console.log(JSON.stringify({
      source: 'snapshot',
      snapshotPath: path.relative(RAIZ, absPath),
      generatedAt: snapshot.generatedAt ?? null,
      freshness,
      preset: presets.preset,
      catalogCount: catalog.size,
      missingPrimaries,
      missingReserves,
      sessionParity,
      sharedModels,
      warnings: [
        ...(freshness.stale ? ['snapshot defasado'] : []),
        ...sessionParity.warnings,
      ],
      ok,
    }, null, 2));
    process.exit(ok ? 0 : 1);
  }

  const relSnap = path.relative(RAIZ, absPath);
  console.log(`catálogo offline via snapshot (${relSnap}; gerado em ${snapshot.generatedAt ?? 'desconhecido'}; ${catalog.size} ids)`);
  console.log('nota: leitura offline baseada em snapshot — NÃO substitui `npm run models:check` vivo no host OpenCode.');
  if (freshness.stale) {
    console.log(
      freshness.validTimestamp
        ? `AVISO: snapshot defasado (${freshness.ageDays} dia(s) > limite ${freshness.maxAgeDays}d). Reexecute \`npm run models:check:snapshot\` no host OpenCode.`
        : 'AVISO: snapshot com timestamp inválido — reexecute `npm run models:check:snapshot` no host OpenCode.'
    );
  }

  console.log(`\nprimários (preset \`${presets.preset}\`):`);
  for (const { agent, id } of primaries) {
    console.log(`  ${agent.padEnd(13)} ${id.padEnd(38)} ${catalog.has(id) ? 'ok' : 'FORA DO SNAPSHOT'}`);
  }
  console.log('\ncadeia de reserva:');
  if (reserves.length === 0) {
    console.log('  (nenhuma)');
  } else {
    for (const { agent, id, posicao } of reserves) {
      const rotulo = posicao === 1 ? 'reserva' : `reserva #${posicao}`;
      console.log(`  ${agent.padEnd(13)} ${id.padEnd(38)} ${catalog.has(id) ? 'ok' : 'FORA DO SNAPSHOT'} (${rotulo})`);
    }
  }
  if (opencodeCfg) {
    console.log('\nsessão opencode.jsonc:');
    if (sessionParity.sessionModel) {
      console.log(`  model        ${sessionParity.sessionModel.padEnd(38)} ${catalog.has(sessionParity.sessionModel) ? 'ok' : 'FORA DO SNAPSHOT'}`);
    }
    if (sessionParity.smallModel) {
      console.log(`  small_model  ${sessionParity.smallModel.padEnd(38)} ${catalog.has(sessionParity.smallModel) ? 'ok' : 'FORA DO SNAPSHOT'}`);
    }
  }

  printWarningsAndShared(sessionParity, sharedModels);

  if (args.listCatalog) {
    console.log('\nids no snapshot:');
    for (const id of [...catalog].sort()) console.log(`  - ${id}`);
  }

  if (!ok) {
    console.error('\nmodels:check --from-snapshot — id(s) ausente(s) do snapshot:');
    for (const { agent, id } of missingPrimaries) console.error(`  - primário ${agent}: ${id}`);
    for (const { agent, id } of missingReserves) console.error(`  - reserva ${agent}: ${id}`);
    for (const { field, id } of sessionParity.missingFromCatalog) console.error(`  - opencode.jsonc ${field}: ${id}`);
    process.exit(1);
  }
  process.exit(0);
}

function main() {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.erro) {
    console.error(`models:check — ${args.erro}`);
    console.error('uso: node scripts/diagnostics/check-model-catalog.js [--standalone|--service] [--json] [--list-catalog] [--write-snapshot [caminho]] [--compare-snapshot <caminho>] [--from-snapshot [caminho]] [--max-age-days <N>]');
    process.exit(1);
  }

  if (args.fromSnapshot) {
    runFromSnapshot(args);
    return;
  }

  const { config, presets, presetError } = readLocalPreset();
  const { config: opencodeCfg, error: opencodeError } = readLocalOpencodeConfig();

  let agents;
  let catalog;
  try {
    agents = JSON.parse(run(debugAgentsArgs(args.modo)));
    catalog = parseCatalog(run(['models']));
  } catch (error) {
    // Fail-closed: sem catálogo não há como afirmar que os ids existem (e NUNCA grava snapshot em ENOENT).
    const presetSummary = presetError
      ? { error: presetError.message.split('\n')[0] }
      : {
          preset: presets?.preset ?? null,
          total: presets?.agentes?.length ?? 0,
          reservas: presets?.agentes?.filter(({ posicao }) => posicao > 0).length ?? 0,
        };
    const { status, lines } = formatCatalogReadError(error, presetSummary);
    for (const line of lines) console.error(line);
    process.exit(exitCodeForReadStatus(status));
  }

  const models = agentModels(agents);
  if (models.length === 0 || catalog.size === 0) {
    console.error('models:check — nenhum modelo compilado ou catálogo vazio; nada a conferir.');
    process.exit(1);
  }

  const esperados = config ? expectedAgents(config) : [];
  const compilados = new Set(models.map(({ agent }) => agent));
  const naoCompilados = esperados.filter((agent) => !compilados.has(agent));
  if (naoCompilados.length > 0) {
    console.error('\nmodels:check — agentes do preset NÃO compilaram no host:');
    for (const agent of naoCompilados) console.error(`  - ${agent}`);
    console.error('\nSinal de plugin que não carregou: rode `oh-my-opencode-slim doctor`');
    console.error('e reinicie o serviço do OpenCode (o slim não recarrega config a quente).');
    process.exit(1);
  }

  const missing = missingModels(models, catalog);
  if (missing.length > 0) {
    console.error(`\n${missing.length} id(s) fora do catálogo:`);
    for (const { agent, id } of missing) console.error(`  - ${agent}: ${id}`);
    console.error('\nTrocar o id no preset antes de reiniciar — id morto não cai na reserva.');
    process.exit(1);
  }

  if (presetError) {
    console.error('\nmodels:check — não foi possível ler a cadeia de reserva do preset.');
    console.error(`  arquivo: ${path.relative(RAIZ, PRESET)}`);
    console.error(`  motivo: ${presetError.message.split('\n')[0]}`);
    process.exit(1);
  }

  if (presets.agentes.length === 0) {
    console.error('\nmodels:check — o preset não declara modelo nenhum; nada a conferir na cadeia.');
    process.exit(1);
  }

  if (opencodeError) {
    console.error('\nmodels:check — não foi possível ler opencode.jsonc:');
    console.error(`  motivo: ${opencodeError.message.split('\n')[0]}`);
    process.exit(1);
  }

  const reservas = presets.agentes.filter(({ posicao }) => posicao > 0);
  const reservasMortas = missingModels(reservas, catalog);
  if (reservasMortas.length > 0) {
    console.error(`\n${reservasMortas.length} id(s) de RESERVA fora do catálogo:`);
    for (const { agent, id } of reservasMortas) console.error(`  - ${agent}: ${id}`);
    console.error('\nA cadeia não cobre id morto (`provider.no-route` não é failover):');
    console.error('trocar a reserva no preset, ou removê-la e assumir o default do provider.');
    process.exit(1);
  }

  const sessionParity = checkOpencodeSessionParity({
    opencodeConfig: opencodeCfg,
    presetEntries: presets.agentes,
    catalog,
  });
  if (sessionParity.missingFromCatalog.length > 0) {
    console.error('\nmodels:check — modelo(s) de opencode.jsonc fora do catálogo:');
    for (const { field, id } of sessionParity.missingFromCatalog) {
      console.error(`  - ${field}: ${id}`);
    }
    process.exit(1);
  }

  const sharedModels = detectSharedModels({
    presetEntries: presets.agentes,
    sessionModels: opencodeCfg,
  });

  let catalogDiff = null;
  let comparePath = null;
  if (args.compareSnapshot) {
    const comp = readSnapshotFile(args.compareSnapshot);
    if (comp.error) {
      console.error(`models:check — falha ao ler --compare-snapshot (${path.relative(RAIZ, comp.absPath)}): ${comp.error.message}`);
      process.exit(1);
    }
    comparePath = comp.absPath;
    catalogDiff = diffCatalog(catalog, comp.snapshot.catalog.ids);
  } else if (args.writeSnapshot) {
    const prev = readSnapshotFile(args.writeSnapshot);
    if (prev.exists && !prev.error) {
      comparePath = prev.absPath;
      catalogDiff = diffCatalog(catalog, prev.snapshot.catalog.ids);
    }
  }

  const snapshot = buildModelCatalogSnapshot({
    generatedAt: new Date().toISOString(),
    gitSha: readGitSha(),
    mode: args.modo,
    preset: presets.preset,
    catalogIds: catalog,
    compiledModels: models,
    reserveModels: reservas.map(({ agent, id, posicao }) => ({ agent, id, posicao })),
    sessionParity,
    sharedModels,
    catalogDiff,
  });

  let writtenPath = null;
  if (args.writeSnapshot) {
    writtenPath = path.resolve(RAIZ, args.writeSnapshot);
    mkdirSync(path.dirname(writtenPath), { recursive: true });
    writeFileSync(writtenPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  }

  if (args.json) {
    console.log(JSON.stringify({
      source: args.modo,
      snapshotPath: writtenPath ? path.relative(RAIZ, writtenPath) : null,
      ...snapshot,
    }, null, 2));
    return;
  }

  const fonte = args.modo === 'service' ? 'config do serviço em execução' : 'config do disco (--standalone)';
  console.log(`catálogo: ${catalog.size} ids (\`opencode models\`; agentes via ${fonte})`);
  for (const { agent, id } of models) {
    console.log(`  ${agent.padEnd(13)} ${id.padEnd(38)} ok`);
  }
  console.log('\ntodos os primários estão no catálogo.');

  console.log(`\ncadeia de reserva (preset \`${presets.preset}\`):`);
  for (const { agent, id, posicao } of reservas) {
    const rotulo = posicao === 1 ? 'reserva' : `reserva #${posicao}`;
    console.log(`  ${agent.padEnd(13)} ${id.padEnd(38)} ok (${rotulo})`);
  }
  if (reservas.length === 0) {
    console.log('  (nenhuma — o preset declara só primários)');
  }

  if (opencodeCfg) {
    console.log('\nsessão opencode.jsonc:');
    if (sessionParity.sessionModel) console.log(`  model        ${sessionParity.sessionModel.padEnd(38)} ok`);
    if (sessionParity.smallModel) console.log(`  small_model  ${sessionParity.smallModel.padEnd(38)} ok`);
  }

  printWarningsAndShared(sessionParity, sharedModels);
  printDiffSummary(catalogDiff, comparePath);

  if (args.listCatalog) {
    console.log('\ncatálogo completo (`opencode models`):');
    for (const id of snapshot.catalog.ids) console.log(`  - ${id}`);
  }

  if (writtenPath) {
    console.log(`\nsnapshot gravado: ${path.relative(RAIZ, writtenPath)}`);
  }
}

main();
