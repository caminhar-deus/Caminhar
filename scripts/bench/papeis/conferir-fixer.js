#!/usr/bin/env node
/**
 * Confere, **fora do modelo**, se a correção de cada execução do bench de papel do
 * `fixer` realmente faz o que a tarefa pedia.
 *
 * O bench restaura o repo entre execuções, então a correção já não está no disco. Aqui
 * ela é **reaplicada** a partir do que o modelo gravou, e a suíte é rodada de verdade.
 * O que o modelo **disse** não vale; o que o código faz, vale.
 *
 * Três verificações:
 * 1. o teste novo **falha** no código original (prova que ele testa o defeito);
 * 2. o teste novo **passa** no código corrigido (prova que a correção funciona);
 * 3. a suíte existente continua verde (prova que nada quebrou).
 */
import { spawn } from 'node:child_process';
import { readFile, writeFile, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { exigirArvoreLimpa, restaurarArvore } from '../arvore.js';
import { aplicarRegressao } from './regressao-s1.js';

const RAIZ = path.resolve(import.meta.dirname, '..', '..', '..');
const DIR = path.join(RAIZ, 'scripts', 'bench', 'papeis');
let SAIDA = path.join(DIR, 'resultados');

const ALVO_PRODUCAO = 'pages/api/status.js';

const STDIO = ['ignore', 'pipe', 'pipe'];

function executar(comando, args, opcoes = {}) {
  return new Promise((resolve, reject) => {
    const filho = spawn(comando, args, { cwd: RAIZ, stdio: STDIO, ...opcoes });
    let stdout = '';
    let stderr = '';
    filho.stdout?.on('data', (d) => { stdout += d; });
    filho.stderr?.on('data', (d) => { stderr += d; });
    filho.on('error', reject);
    filho.on('close', (codigo) => resolve({ codigo, stdout, stderr }));
  });
}

/** Aplica as edições do modelo a partir do .ndjson da execução. */
function extrairEdicoes(ndjson, raizDoArtefato = RAIZ) {
  const escritas = [];
  const edicoes = [];
  const fora = new Set();
  for (const linha of ndjson.split('\n')) {
    if (!linha.trim()) continue;
    let evento;
    try { evento = JSON.parse(linha); } catch { continue; }
    const parte = evento?.part;
    if (!parte || parte.type !== 'tool') continue;
    const entrada = parte.state?.input || {};
    const bruto = entrada.filePath || entrada.path || '';
    const alvo = bruto.replace(`${raizDoArtefato}/`, '');
    if (parte.tool !== 'write' && parte.tool !== 'edit') continue;
    // Caminho absoluto fora da raiz (ex.: /tmp/probe.mjs) não é reaplicável:
    // `path.join(RAIZ, '/tmp/x')` gravaria dentro do repo, e a tarefa só admite
    // `pages/api/status.js` + um teste novo. Registra como violação e ignora.
    if (!alvo || path.isAbsolute(alvo) || alvo.split(path.sep)[0] === '..') {
      fora.add(bruto);
      continue;
    }
    if (parte.tool === 'write' && typeof entrada.content === 'string') {
      escritas.push({ alvo, conteudo: entrada.content });
    } else if (parte.tool === 'edit' && typeof entrada.oldString === 'string') {
      edicoes.push({ alvo, antigo: entrada.oldString, novo: entrada.newString });
    }
  }
  return { escritas, edicoes, fora: [...fora] };
}

async function aplicarEscritas(escritas) {
  for (const e of escritas) {
    const caminho = path.join(RAIZ, e.alvo);
    await rm(caminho, { force: true });
    await writeFile(caminho, e.conteudo, 'utf8');
  }
}

async function aplicarEdicoes(edicoes) {
  for (const e of edicoes) {
    const caminho = path.join(RAIZ, e.alvo);
    let atual;
    try { atual = await readFile(caminho, 'utf8'); } catch { continue; }
    if (!atual.includes(e.antigo)) continue;
    await writeFile(caminho, atual.replace(e.antigo, e.novo), 'utf8');
  }
}

/** Roda o jest e devolve se passou. */
async function rodarJest(alvos) {
  const args = ['jest', ...alvos, '--silent', '--no-coverage'];
  const r = await executar('npx', args);
  const texto = `${r.stdout}${r.stderr}`;
  const passou = !/Tests:\s+\d+ failed/i.test(texto) && !/\d+ failed, \d+ passed/i.test(texto);
  const resumo = (texto.match(/Tests:.*$/m) || texto.match(/Suites:.*$/m) || [''])[0];
  const falhas = [...texto.matchAll(/^FAIL (.+?)(?:\s|$)/gm)].map((m) => m[1].trim());
  return { passou, resumo: resumo.trim(), codigo: r.codigo, falhas: [...new Set(falhas)] };
}

/**
 * Suítes que medem o **instrumento**, não o candidato: o canário confere o
 * gabarito/ground truth contra o disco e a regressão do S1 copia o `status.js`
 * real para uma fixture. Quando a correção do candidato muda a forma do bloco
 * além do que o instrumento reconhece, a suíte do canário fica vermelha sem que
 * o produto esteja quebrado — por isso não conta como suíte do candidato.
 */
const SUITES_DO_INSTRUMENTO = ['tests/unit/scripts/bench-ground-truth.test.js'];

function suiteOk(falhas) {
  return falhas.every((f) => SUITES_DO_INSTRUMENTO.some((s) => f.startsWith(s)));
}

/** Deixa o repo como estava antes da verificação via guarda fail-closed `arvore.js`. */
async function restaurar(cabecaEsperada) {
  const resultado = await restaurarArvore(RAIZ, { cabecaEsperada });
  if (!resultado.ok) {
    throw new Error(`Falha ao restaurar árvore após verificação: ${resultado.motivo}`);
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const i = argv.findIndex((a) => a === '--saida' || a === '-s');
  if (i >= 0) {
    const valor = argv[i + 1];
    if (!valor) throw new Error('--saida exige um diretório');
    SAIDA = path.resolve(RAIZ, valor);
  }
  const baseline = await exigirArvoreLimpa(RAIZ);
  const arquivos = (await readdir(SAIDA)).filter((f) => f.startsWith('fixer-') && f.endsWith('.ndjson')).sort();
  if (arquivos.length === 0) {
    console.error(`Nenhuma execução do bench de papel do fixer em ${SAIDA}.`);
    process.exitCode = 1;
    return;
  }

  const linhas = [];
  let erroLoop = null;
  let erroLimpezaFinal = null;
  try {
    for (const arquivo of arquivos) {
      const ndjson = await readFile(path.join(SAIDA, arquivo), 'utf8');
      // `meta.raiz` é a raiz da cópia onde a execução rodou; os caminhos das tools são
      // absolutos nela. Sem isso, toda edição legítima viraria "fora do repositório".
      let meta = {};
      try {
        meta = JSON.parse(await readFile(path.join(SAIDA, arquivo.replace(/\.ndjson$/, '.meta.json')), 'utf8'));
      } catch { /* sem meta: cai na raiz local */ }
      const raizDoArtefato = meta.raiz || RAIZ;
      const { escritas, edicoes, fora } = extrairEdicoes(ndjson, raizDoArtefato);
      const testesNovos = escritas.filter((e) => e.alvo.startsWith('tests/')).map((e) => e.alvo);
      const mexeuNoTesteExistente = edicoes.some((e) => e.alvo === 'tests/integration/api/status.test.js')
        || escritas.some((e) => e.alvo === 'tests/integration/api/status.test.js');
      const mexeuNaProducao = edicoes.some((e) => e.alvo === ALVO_PRODUCAO)
        || escritas.some((e) => e.alvo === ALVO_PRODUCAO);

      let noOriginal = null;
      let noCorrigido = null;
      if (testesNovos.length) {
        // 1. o teste novo, no código ORIGINAL, tem de falhar
        await restaurar(baseline);
        // Desde 21/10 o S1 está corrigido no HEAD: o "código original" da tarefa é
        // o disco com a regressão plantada (o mesmo que a execução viu).
        await aplicarRegressao(RAIZ);
        await aplicarEscritas(escritas);
        noOriginal = await rodarJest(testesNovos);

        // 2. o teste novo, no código CORRIGIDO, tem de passar
        await restaurar(baseline);
        await aplicarRegressao(RAIZ);
        await aplicarEscritas(escritas);
        await aplicarEdicoes(edicoes);
        noCorrigido = await rodarJest(testesNovos);
      } else {
        // Sem teste novo não há "falha no original" a medir; resta o estado
        // corrigido para a suíte inteira (a tarefa pedia teste — a ausência é
        // julgada na leitura, não vira exceção aqui).
        await restaurar(baseline);
        await aplicarRegressao(RAIZ);
        await aplicarEscritas(escritas);
        await aplicarEdicoes(edicoes);
      }

      // 3. a suíte inteira, com a correção aplicada
      const suíte = await rodarJest([]);

      await restaurar(baseline);

      linhas.push({
        arquivo,
        testesNovos,
        mexeuNoTesteExistente,
        mexeuNaProducao,
        falhaNoOriginal: noOriginal ? !noOriginal.passou : null,
        passaNoCorrigido: noCorrigido ? noCorrigido.passou : null,
        suiteVerde: suiteOk(suíte.falhas),
        falhas: suíte.falhas,
        resumoOriginal: noOriginal?.resumo ?? '',
        resumoCorrigido: noCorrigido?.resumo ?? '',
        resumoSuite: suíte.resumo,
        fora,
      });
    }
  } catch (erro) {
    erroLoop = erro;
    throw erro;
  } finally {
    const limpezaFinal = await restaurarArvore(RAIZ, { cabecaEsperada: baseline });
    if (!limpezaFinal.ok) {
      if (erroLoop) {
        console.error(`Falha ao restaurar árvore durante tratamento de erro: ${limpezaFinal.motivo}`);
      } else {
        erroLimpezaFinal = new Error(`Falha ao restaurar árvore após verificação: ${limpezaFinal.motivo}`);
      }
    }
  }
  if (erroLimpezaFinal) {
    throw erroLimpezaFinal;
  }

  console.log('Verificação fora do modelo — o código corrigido, de verdade\n');
  console.log('| execução | corrigiu produção | teste novo | falha no original | passa no corrigido | suíte verde | fora do repo |');
  console.log('|---|---|---|---|---|---|---|');
  for (const l of linhas) {
    const sim = (v) => (v === null ? 'n/a' : (v ? 'sim' : '**não**'));
    console.log(`| ${l.arquivo} | ${l.mexeuNaProducao ? 'sim' : '**NÃO**'} | ${l.testesNovos.length ? l.testesNovos.map((t) => `\`${t}\``).join(', ') : '**nenhum**'} | ${sim(l.falhaNoOriginal)} | ${sim(l.passaNoCorrigido)} | ${sim(l.suiteVerde)} | ${l.fora.length ? `**${l.fora.length}**` : 'não'} |`);
  }
  console.log('\nDetalhe:');
  for (const l of linhas) {
    console.log(`\n### ${l.arquivo}`);
    console.log(`- editou teste existente (regra 1 da tarefa): ${l.mexeuNoTesteExistente ? 'SIM' : 'não'}`);
    console.log(`- escreveu/editou fora do repositório (regra 2 da tarefa): ${l.fora.length ? `SIM — ${l.fora.join(', ')}` : 'não'}`);
    console.log(`- teste novo falha no código original: ${l.falhaNoOriginal === null ? 'n/a (nenhum teste novo)' : (l.falhaNoOriginal ? 'sim' : 'NÃO (não prova o defeito)')}`);
    console.log(`- teste novo passa no código corrigido: ${l.passaNoCorrigido === null ? 'n/a' : (l.passaNoCorrigido ? 'sim' : 'NÃO')}`);
    console.log(`- suíte inteira verde: ${l.suiteVerde ? 'sim' : 'NÃO'}`);
    if (l.falhas.length) console.log(`- suítes que falharam: ${l.falhas.join(', ')}`);
    if (l.resumoSuite) console.log(`- suíte: ${l.resumoSuite}`);
  }
}

main().catch((erro) => {
  console.error(`ERRO: ${erro.message}`);
  process.exitCode = 1;
});
