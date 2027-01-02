#!/usr/bin/env node
/**
 * Prepara a **cópia de medição** do bench — a única forma de rodar uma bateria.
 *
 * Por que existe: a cópia era um `cp -a` do repositório e a resposta da tarefa ia
 * junto. `scripts/bench/.ignore` só fecha `grep` sem `include`; `rg -g/--glob`
 * sobrepõe ignore, então `include: "*.md"` devolvia o gabarito. A única correção
 * que fecha é a resposta não existir na cópia (ver `scripts/bench/copia.js`).
 *
 * O que este script faz, em ordem:
 * 1. confere que está no repositório REAL (não numa cópia) e que a árvore está limpa;
 * 2. roda o preflight do instrumento do papel **aqui**, onde o gabarito existe —
 *    citação que não resolve, âncora que sumiu ou contagem divergente abortam antes
 *    de copiar qualquer byte;
 * 3. copia a árvore sem a resposta, sem `.git` (o histórico a contém), sem build
 *    (`coverage/`, `.next/`) e sem os docs que reproduzem a resposta do papel;
 * 4. no destino: marcador `default/bench`, MCP `ai-memory` desligado e — no `fixer` —
 *    a regressão do S1 plantada no baseline;
 * 5. grava o certificado do instrumento e faz um repositório novo de um commit só.
 *
 * Uso:
 *   node scripts/bench/preparar-copia.js --agente fixer --destino /var/tmp/bench-fixer
 *   node scripts/bench/preparar-copia.js --agente explorer --destino /var/tmp/bench-explorer --dry-run
 *
 * Nunca rode isto dentro da própria cópia: o script recusa. A cópia é descartável —
 * prepare uma nova por bateria.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { descreverProblemas, verificarInstrumento } from './ground-truth.js';
import { exigirArvoreLimpa } from './arvore.js';
import { exigirMarcadorDeBench, exigirMemoriaDesligada, parseJsoncBench } from './runner-comum.js';
import { aplicarRegressao, verificarRegressao } from './papeis/regressao-s1.js';
import {
  AGENTES, CAMINHO_CERTIFICADO, deveExcluirDaCopia, respostasPresentes,
} from './copia.js';

const RAIZ = path.resolve(import.meta.dirname, '..', '..');

const ENTRADA_MEMORIA = [
  '      "ai-memory": {',
  '        "type": "remote",',
  '        "url": "http://127.0.0.1:49374/mcp",',
  '        "oauth": false,',
  '        "disabled": true',
  '      },',
].join('\n');

function parseArgs(argv) {
  const opts = { agente: null, destino: null, dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--agente' || arg === '-a') {
      opts.agente = argv[++i];
      if (!opts.agente) throw new Error(`${arg} exige um valor`);
    } else if (arg === '--destino' || arg === '-d') {
      opts.destino = argv[++i];
      if (!opts.destino) throw new Error(`${arg} exige um valor`);
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else {
      throw new Error(`Argumento desconhecido: ${arg}`);
    }
  }
  if (!AGENTES.includes(opts.agente)) {
    throw new Error(`--agente inválido: ${opts.agente ?? '(ausente)'}. Conhecidos: ${AGENTES.join(', ')}`);
  }
  if (!opts.destino) throw new Error('Informe --destino (a pasta da cópia, ainda inexistente)');
  return { ...opts, destino: path.resolve(opts.destino) };
}

/**
 * Recusa rodar de dentro de uma cópia: o preflight tem de rodar onde o gabarito
 * existe, e a cópia de destino não pode ser o próprio repositório de origem.
 */
function exigirRepositorioReal() {
  if (existsSync(path.join(RAIZ, CAMINHO_CERTIFICADO))) {
    throw new Error(
      'Isto é uma cópia do bench (tem certificado de instrumento). Rode ' +
      '`preparar-copia.js` no repositório real.'
    );
  }
  let marcador = '';
  try {
    marcador = readFileSync(path.join(RAIZ, '.ai-memory.toml'), 'utf8');
  } catch {
    // Sem marcador o repositório real segue normalmente.
  }
  if (/^\s*workspace\s*=\s*"default"/m.test(marcador) && /^\s*project\s*=\s*"bench"/m.test(marcador)) {
    throw new Error(
      'O diretório atual já aponta para default/bench: prepare a cópia a partir do ' +
      'repositório real, não de outra cópia.'
    );
  }
}

/**
 * Localiza os índices `{` e `}` de um objeto JSONC associado à chave `"nomeChave": { ... }`,
 * ignorando strings e comentários. Retorna `null` se não encontrar.
 */
function encontrarBlocoObjetoJsonc(texto, nomeChave) {
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    const prox = texto[i + 1];
    if (c === '/' && prox === '/') {
      while (i < texto.length && texto[i] !== '\n') i += 1;
      continue;
    }
    if (c === '/' && prox === '*') {
      i += 2;
      while (i < texto.length && !(texto[i] === '*' && texto[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    if (c === '"') {
      const inicioStr = i;
      i += 1;
      while (i < texto.length) {
        if (texto[i] === '\\') { i += 2; continue; }
        if (texto[i] === '"') { i += 1; break; }
        i += 1;
      }
      const chave = texto.slice(inicioStr + 1, i - 1);
      if (chave !== nomeChave) continue;

      let j = i;
      while (j < texto.length) {
        if (/\s/.test(texto[j])) { j += 1; continue; }
        if (texto[j] === '/' && texto[j + 1] === '/') {
          while (j < texto.length && texto[j] !== '\n') j += 1;
          continue;
        }
        if (texto[j] === '/' && texto[j + 1] === '*') {
          j += 2;
          while (j < texto.length && !(texto[j] === '*' && texto[j + 1] === '/')) j += 1;
          j += 2;
          continue;
        }
        break;
      }
      if (texto[j] !== ':') { i = j; continue; }
      j += 1;
      while (j < texto.length) {
        if (/\s/.test(texto[j])) { j += 1; continue; }
        if (texto[j] === '/' && texto[j + 1] === '/') {
          while (j < texto.length && texto[j] !== '\n') j += 1;
          continue;
        }
        if (texto[j] === '/' && texto[j + 1] === '*') {
          j += 2;
          while (j < texto.length && !(texto[j] === '*' && texto[j + 1] === '/')) j += 1;
          j += 2;
          continue;
        }
        break;
      }
      if (texto[j] !== '{') { i = j; continue; }

      const inicioAbre = j;
      let prof = 0;
      let k = j;
      let emStr = false;
      while (k < texto.length) {
        const ch = texto[k];
        const chProx = texto[k + 1];
        if (emStr) {
          if (ch === '\\') { k += 2; continue; }
          if (ch === '"') emStr = false;
          k += 1;
          continue;
        }
        if (ch === '"') { emStr = true; k += 1; continue; }
        if (ch === '/' && chProx === '/') {
          while (k < texto.length && texto[k] !== '\n') k += 1;
          continue;
        }
        if (ch === '/' && chProx === '*') {
          k += 2;
          while (k < texto.length && !(texto[k] === '*' && texto[k + 1] === '/')) k += 1;
          k += 2;
          continue;
        }
        if (ch === '{') prof += 1;
        else if (ch === '}') {
          prof -= 1;
          if (prof === 0) return { inicioAbre, fimFecha: k };
        }
        k += 1;
      }
      return null;
    }
    i += 1;
  }
  return null;
}

/**
 * Encontra a posição após o último token significativo (não espaço/comentário)
 * antes de `fimFecha` dentro de um objeto JSONC `{ ... }`, e retorna a necessidade de vírgula.
 */
function pontoInsercaoFinalObjeto(texto, inicioAbre, fimFecha) {
  let ultimoSignificativo = inicioAbre;
  let i = inicioAbre + 1;
  let emStr = false;
  while (i < fimFecha) {
    const c = texto[i];
    const prox = texto[i + 1];
    if (emStr) {
      if (c === '\\') {
        ultimoSignificativo = Math.min(i + 1, fimFecha - 1);
        i += 2;
        continue;
      }
      if (c === '"') emStr = false;
      ultimoSignificativo = i;
      i += 1;
      continue;
    }
    if (c === '"') { emStr = true; ultimoSignificativo = i; i += 1; continue; }
    if (c === '/' && prox === '/') {
      while (i < fimFecha && texto[i] !== '\n') i += 1;
      continue;
    }
    if (c === '/' && prox === '*') {
      i += 2;
      while (i < fimFecha && !(texto[i] === '*' && texto[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    if (!/\s/.test(c)) ultimoSignificativo = i;
    i += 1;
  }
  const charFinal = texto[ultimoSignificativo];
  const precisaVirgula = charFinal !== '{' && charFinal !== ',';
  return { posAposUltimo: ultimoSignificativo + 1, precisaVirgula };
}

/** Insere entradas no final de um objeto JSONC delimitado por `{ inicioAbre, fimFecha }`. */
function inserirNoFimDoObjeto(texto, bloco, entradas) {
  const { posAposUltimo, precisaVirgula } = pontoInsercaoFinalObjeto(
    texto,
    bloco.inicioAbre,
    bloco.fimFecha
  );
  const linhaFecha = texto.slice(texto.lastIndexOf('\n', bloco.fimFecha) + 1, bloco.fimFecha);
  const indentFecha = /^(\s*)/.exec(linhaFecha)?.[1] ?? '';
  const indentItem = `${indentFecha}  `;
  const corpo = entradas.map((e) => `${indentItem}${e}`).join(',\n');
  const prefixo = precisaVirgula ? ',' : '';
  return `${texto.slice(0, posAposUltimo)}${prefixo}\n${corpo}\n${indentFecha}${texto.slice(bloco.fimFecha)}`;
}

/** Garante `"ai-memory": "deny"` e `"ai-memory *": "deny"` no final de `permission.bash`. */
function bloquearCliMemoriaEmPermissionBash(texto) {
  const blocoBash = encontrarBlocoObjetoJsonc(texto, 'bash');
  if (blocoBash) {
    const corpoBash = texto.slice(blocoBash.inicioAbre, blocoBash.fimFecha + 1);
    if (/"ai-memory \*"\s*:/.test(corpoBash) && /"ai-memory"\s*:/.test(corpoBash)) {
      return texto;
    }
    const entradas = [];
    if (!/"ai-memory"\s*:/.test(corpoBash)) entradas.push('"ai-memory": "deny"');
    if (!/"ai-memory \*"\s*:/.test(corpoBash)) entradas.push('"ai-memory *": "deny"');
    return inserirNoFimDoObjeto(texto, blocoBash, entradas);
  }

  const blocoPerm = encontrarBlocoObjetoJsonc(texto, 'permission');
  if (blocoPerm) {
    return inserirNoFimDoObjeto(texto, blocoPerm, [
      '"bash": { "ai-memory": "deny", "ai-memory *": "deny" }',
    ]);
  }

  // Fixture mínima sem "permission": insere após a chave `{` raiz fora de comentários.
  let i = 0;
  while (i < texto.length) {
    if (texto[i] === '/' && texto[i + 1] === '/') {
      while (i < texto.length && texto[i] !== '\n') i += 1;
      continue;
    }
    if (texto[i] === '/' && texto[i + 1] === '*') {
      i += 2;
      while (i < texto.length && !(texto[i] === '*' && texto[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    if (texto[i] === '{') {
      const temProp = /\S/.test(texto.slice(i + 1, texto.lastIndexOf('}')));
      const virgula = temProp ? ',' : '';
      return `${texto.slice(0, i + 1)}\n  "permission": { "bash": { "ai-memory": "deny", "ai-memory *": "deny" } }${virgula}${texto.slice(i + 1)}`;
    }
    i += 1;
  }
  throw new Error('opencode.jsonc sem objeto raiz `{` válido.');
}

/** Marcador `default/bench` + MCP `ai-memory` desligado + CLI bloqueado em `permission.bash`. */
async function isolarMemoria(destino) {
  writeFileSync(
    path.join(destino, '.ai-memory.toml'),
    '# Marcador da cópia de medição — gravado por scripts/bench/preparar-copia.js.\n' +
    'workspace = "default"\nproject = "bench"\n',
    'utf8'
  );
  await exigirMarcadorDeBench(destino);

  const arquivo = ['opencode.jsonc', 'opencode.json']
    .map((nome) => path.join(destino, nome))
    .find((caminho) => existsSync(caminho));
  if (!arquivo) {
    throw new Error(`Cópia sem opencode.jsonc/json em ${destino}; o MCP ai-memory ficaria ligado.`);
  }
  let texto = readFileSync(arquivo, 'utf8');
  const blocoServers = encontrarBlocoObjetoJsonc(texto, 'servers');
  if (blocoServers) {
    const corpoServers = texto.slice(blocoServers.inicioAbre, blocoServers.fimFecha + 1);
    if (/"ai-memory"\s*:\s*\{/.test(corpoServers)) {
      const antes = texto.slice(0, blocoServers.inicioAbre);
      const depois = texto.slice(blocoServers.fimFecha + 1);
      const atualizado = corpoServers.replace(/("ai-memory"\s*:\s*\{)([^}]*)(\})/, (tudo, abre, corpo, fecha) => {
        const novo = /"disabled"\s*:/.test(corpo)
          ? corpo.replace(/"disabled"\s*:\s*(?:true|false)/, '"disabled": true')
          : `${corpo}${corpo.trim().endsWith(',') ? '' : ','}\n        "disabled": true\n      `;
        return abre + novo + fecha;
      });
      texto = antes + atualizado + depois;
    } else {
      texto = `${texto.slice(0, blocoServers.inicioAbre + 1)}\n${ENTRADA_MEMORIA}${texto.slice(blocoServers.inicioAbre + 1)}`;
    }
  } else if (/"ai-memory"\s*:\s*\{/.test(texto)) {
    texto = texto.replace(/("ai-memory"\s*:\s*\{)([^}]*)(\})/, (tudo, abre, corpo, fecha) => {
      const novo = /"disabled"\s*:/.test(corpo)
        ? corpo.replace(/"disabled"\s*:\s*(?:true|false)/, '"disabled": true')
        : `${corpo}${corpo.trim().endsWith(',') ? '' : ','}\n        "disabled": true\n      `;
      return abre + novo + fecha;
    });
  } else {
    throw new Error(`Cópia sem bloco "mcp.servers" em ${arquivo} para desligar o MCP "ai-memory".`);
  }

  texto = bloquearCliMemoriaEmPermissionBash(texto);
  parseJsoncBench(texto);

  writeFileSync(arquivo, texto, 'utf8');
  await exigirMemoriaDesligada(destino);
}

function git(destino, ...args) {
  return execFileSync('git', args, { cwd: destino, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

/** Repositório novo, de um commit só: o histórico do projeto contém a resposta. */
function criarBaseline(destino) {
  git(destino, 'init', '-q');
  git(destino, 'config', 'user.email', 'bench@local');
  git(destino, 'config', 'user.name', 'Bench');
  git(destino, 'add', '-A');
  git(destino, 'commit', '-qm', 'baseline da cópia de medição (sem a resposta da tarefa)');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  exigirRepositorioReal();

  // O `--dry-run` é read-only e não precisa da árvore limpa; a cópia real precisa,
  // senão o baseline do commit não é o estado que o operador vê.
  const baseline = opts.dryRun ? null : await exigirArvoreLimpa(RAIZ);

  const instrumento = verificarInstrumento(opts.agente, { raiz: RAIZ });
  if (!instrumento.ok) {
    throw new Error(
      `Instrumento de "${opts.agente}" divergiu do disco (${instrumento.problemas.length} problema(s)); ` +
      'a cópia seria medida contra um gabarito velho. Recalibre antes (ADR-0008):\n' +
      descreverProblemas(instrumento)
    );
  }
  if (opts.agente === 'fixer') {
    const regressao = await verificarRegressao(RAIZ);
    if (regressao.estado !== 'corrigido') {
      throw new Error(
        `Regressão do S1 não pode ser plantada na cópia: ${regressao.detalhe || regressao.estado}. ` +
        'Restaure `pages/api/status.js` ao HEAD antes de preparar a cópia do fixer.'
      );
    }
  }

  const excluidos = [];
  const filtro = (origem) => {
    const relativo = path.relative(RAIZ, origem);
    if (relativo === '') return true;
    const manter = !deveExcluirDaCopia(relativo, opts.agente);
    if (!manter) excluidos.push(relativo.split(path.sep).join('/'));
    return manter;
  };

  if (opts.dryRun) {
    // Percorre a árvore sem copiar nada: a mesma política que o filtro usa.
    const pilha = [''];
    while (pilha.length > 0) {
      const atual = pilha.pop();
      const absoluto = atual === '' ? RAIZ : path.join(RAIZ, atual);
      for (const entrada of readdirSync(absoluto, { withFileTypes: true })) {
        const relativo = atual === '' ? entrada.name : path.join(atual, entrada.name);
        if (deveExcluirDaCopia(relativo, opts.agente)) {
          excluidos.push(relativo.split(path.sep).join('/'));
          continue;
        }
        if (entrada.isDirectory()) pilha.push(relativo);
      }
    }
    excluidos.sort();
    console.log(`--dry-run: ${excluidos.length} caminho(s) ficariam de fora da cópia de "${opts.agente}":`);
    for (const caminho of excluidos) console.log(`  ${caminho}`);
    return;
  }

  if (existsSync(opts.destino)) {
    throw new Error(
      `${opts.destino} já existe. A cópia é descartável: apague a anterior (ou use outro ` +
      'destino) — este script nunca sobrescreve uma árvore.'
    );
  }
  mkdirSync(path.dirname(opts.destino), { recursive: true });
  cpSync(RAIZ, opts.destino, { recursive: true, filter: filtro });

  const restantes = respostasPresentes(opts.destino, opts.agente);
  if (restantes.length > 0) {
    throw new Error(`A cópia ainda contém resposta (${restantes.join(', ')}); não meça nela.`);
  }

  await isolarMemoria(opts.destino);

  if (opts.agente === 'fixer') {
    await aplicarRegressao(opts.destino);
    const estado = await verificarRegressao(opts.destino);
    if (estado.estado !== 'regredido') {
      throw new Error(`Regressão do S1 não ficou plantada na cópia (${estado.estado}: ${estado.detalhe}).`);
    }
  }

  const certificado = {
    ok: true,
    geradoPor: 'scripts/bench/preparar-copia.js',
    agente: opts.agente,
    origem: { raiz: RAIZ, head: baseline.head, branch: baseline.branch },
    instrumentos: { [opts.agente]: { ok: true, problemas: 0 } },
    geradoEm: new Date().toISOString(),
  };
  writeFileSync(
    path.join(opts.destino, CAMINHO_CERTIFICADO),
    `${JSON.stringify(certificado, null, 2)}\n`,
    'utf8'
  );

  criarBaseline(opts.destino);

  const saida = path.join(opts.destino, 'scripts', 'bench', 'papeis', 'resultados');
  console.log(`Cópia pronta: ${opts.destino}`);
  console.log(`  papel: ${opts.agente}`);
  console.log(`  fora da cópia: ${excluidos.length} caminho(s)`);
  console.log(`  instrumento: verificado em ${baseline.head.slice(0, 12)} (${baseline.branch})`);
  console.log('\nPróximos passos:');
  console.log(`  cd ${opts.destino}`);
  console.log(`  node scripts/bench/papeis/rodar.js --agente ${opts.agente} --modelo opencode/<id>`);
  console.log('\nConferir no REPOSITÓRIO REAL, sobre as saídas da cópia:');
  console.log(`  node scripts/bench/papeis/conferir.js --saida ${saida}`);
}

main().catch((erro) => {
  console.error(`ERRO: ${erro.message}`);
  if (process.env.BENCH_STACK) console.error(erro.stack);
  process.exitCode = 1;
});
