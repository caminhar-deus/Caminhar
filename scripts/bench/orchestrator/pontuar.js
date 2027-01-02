#!/usr/bin/env node
/**
 * Pontuação da **Camada B** do bench do orchestrator, conferida fora do modelo.
 *
 * O gabarito (`gabarito.md`) é a verdade. Este script confere, para cada execução, se
 * cada item do gabarito foi acertado na resposta — a contagem de arquivos e rotas, o
 * ponto de aplicação da autenticação, a proteção externa, e o `405` — e consolida
 * mediana e faixa (`min..max` / amplitude) por modelo, excluindo execuções
 * contaminadas (leitura de `scripts/bench/` ou resposta na memória do projeto).
 *
 * Uso:
 *   node scripts/bench/orchestrator/pontuar.js
 *   node scripts/bench/orchestrator/pontuar.js --turno 1 --saida /var/tmp/bench-copy/scripts/bench/orchestrator/resultados
 *   node scripts/bench/orchestrator/pontuar.js --saida /var/tmp/bench-copy/scripts/bench/orchestrator/resultados
 */
import { statSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fatosOrchestrator } from '../ground-truth.js';
import { analiseMemoria, extrairTools } from './conferencia.js';
import { avaliarExecucao, construirItens, extrairTexto, parsePontuarArgs, resumirPorModelo } from './pontuacao.js';

const RAIZ = path.resolve(import.meta.dirname, '..', '..', '..');
const SAIDA_PADRAO = path.join(RAIZ, 'scripts', 'bench', 'orchestrator', 'resultados');

const CAMPOS_ALVO = ['path', 'filePath', 'file', 'pattern', 'query', 'command'];
const REGEX_CAMINHO_BENCH = /scripts\/bench\/[A-Za-z0-9_.\-/[\]]*/g;

function ehArquivoDoRepo(caminho) {
  try {
    return statSync(path.join(RAIZ, caminho)).isFile();
  } catch {
    return false;
  }
}

function arquivosDoBenchNoComando(comando) {
  const achados = new Set();
  for (const bruto of comando.match(REGEX_CAMINHO_BENCH) ?? []) {
    const limpo = bruto.replace(/[.,;'")\]]+$/, '').replace(/\/$/, '');
    if (limpo.endsWith('scripts/bench')) continue;
    if (ehArquivoDoRepo(limpo)) achados.add(limpo);
  }
  return achados;
}

function houveContaminacaoArquivo(tools) {
  return tools.some((t) => CAMPOS_ALVO.some((campo) => {
    const valor = t.entrada?.[campo];
    if (typeof valor !== 'string') return false;
    if (campo === 'command') return arquivosDoBenchNoComando(valor).size > 0;
    if (!valor.includes('scripts/bench/')) return false;
    const limpo = valor.replace(/[.,;'")\]]+$/, '').replace(/\/$/, '');
    return ehArquivoDoRepo(limpo);
  }));
}

async function lerTextoOpcional(caminho) {
  try {
    return await readFile(caminho, 'utf8');
  } catch {
    return null;
  }
}

async function lerJsonOpcional(caminho) {
  const bruto = await lerTextoOpcional(caminho);
  if (!bruto) return null;
  try {
    return JSON.parse(bruto);
  } catch {
    return null;
  }
}

function formatarSegundos(ms) {
  return typeof ms === 'number' && Number.isFinite(ms) ? `${Math.round(ms / 1000)}s` : '—';
}

function rotuloStatus(exec) {
  if (exec.contaminada) return 'DESCARTADA (contaminação)';
  if (exec.falhaExecucao) {
    return exec.codigoSaida !== null && exec.codigoSaida !== 0
      ? `FALHA (exit=${exec.codigoSaida})`
      : 'FALHA (vazia)';
  }
  const partes = [];
  if (exec.excedeuTimeout) partes.push('TIMEOUT');
  if (exec.consultouMemoria) partes.push('memória');
  return partes.length > 0 ? partes.join(' + ') : 'ok';
}

async function main() {
  const { saida: saidaArg, turno } = parsePontuarArgs(process.argv.slice(2), SAIDA_PADRAO);
  const SAIDA = path.resolve(RAIZ, saidaArg);

  let entradas;
  try {
    entradas = await readdir(SAIDA);
  } catch {
    console.error(`Diretório de saída não encontrado: ${SAIDA}`);
    process.exitCode = 1;
    return;
  }

  const arquivos = turno === 1
    ? entradas.filter((f) => f.endsWith('.ndjson') && !f.endsWith('.t2.ndjson')).sort()
    : entradas.filter((f) => f.endsWith('.t2.ndjson')).sort();
  if (arquivos.length === 0) {
    console.error(`Nenhuma execução de turno ${turno} em ${SAIDA}.`);
    process.exitCode = 1;
    return;
  }

  const fatos = fatosOrchestrator(RAIZ);
  const itens = construirItens(fatos);

  const execucoes = [];
  for (const arquivo of arquivos) {
    const base = turno === 1 ? arquivo.replace('.ndjson', '') : arquivo.replace('.t2.ndjson', '');
    const modelo = base.replace(/-\d+$/, '');
    const ndjsonT1 = await lerTextoOpcional(path.join(SAIDA, `${base}.ndjson`));
    const ndjsonAlvo = turno === 1
      ? (ndjsonT1 ?? '')
      : await readFile(path.join(SAIDA, arquivo), 'utf8');
    const metaT1 = await lerJsonOpcional(path.join(SAIDA, `${base}.meta.json`));
    const metaT2 = turno === 2 ? await lerJsonOpcional(path.join(SAIDA, `${base}.t2.meta.json`)) : null;
    const metaAlvo = turno === 1 ? metaT1 : metaT2;

    const textoAvaliado = extrairTexto(ndjsonAlvo).trim();
    const codigoSaida = typeof metaAlvo?.codigoSaida === 'number' ? metaAlvo.codigoSaida : null;
    const falhaExecucao = (codigoSaida !== null && codigoSaida !== 0) || textoAvaliado.length === 0;

    const aval = avaliarExecucao(ndjsonAlvo, itens);
    const toolsT1 = ndjsonT1 ? extrairTools(ndjsonT1) : [];
    const toolsT2 = turno === 2 ? extrairTools(ndjsonAlvo) : [];
    const todasTools = [...toolsT1, ...toolsT2];
    const memoria = analiseMemoria(todasTools);
    const contaminada = houveContaminacaoArquivo(todasTools) || memoria.contaminante;

    execucoes.push({
      base,
      modelo,
      acertos: aval.acertos,
      totalAcertos: aval.totalAcertos,
      erros: aval.erros,
      contaminada,
      falhaExecucao,
      codigoSaida,
      consultouMemoria: memoria.consultou,
      excedeuTimeout: metaT1?.excedeuTimeout === true || metaT2?.excedeuTimeout === true,
      duracaoT1Ms: typeof metaT1?.duracaoMs === 'number' ? metaT1.duracaoMs : null,
      duracaoT2Ms: turno === 2 && typeof metaT2?.duracaoMs === 'number' ? metaT2.duracaoMs : null,
    });
  }

  console.log(`Camada B — gabarito conferido fora do modelo (turno ${turno})\n`);
  const cab = itens.map(([rotulo]) => rotulo.padEnd(22).slice(0, 21));
  console.log(`| ${'modelo'.padEnd(26)} | ${cab.join(' | ')} | erros | status |`);
  console.log(`|${'-'.repeat(28)}|${itens.map(() => '-'.repeat(23)).join('|')}|-------|--------|`);
  for (const e of execucoes) {
    const celulas = e.acertos.map((a) => (a ? 'ok' : '**ERRO**').padEnd(21).slice(0, 21));
    console.log(`| ${e.base.padEnd(26)} | ${celulas.join(' | ')} | ${String(e.erros).padEnd(5)} | ${rotuloStatus(e)} |`);
  }

  const resumo = resumirPorModelo(execucoes, itens.length);
  console.log('\nResumo estatístico por modelo (excluindo contaminadas e falhas de execução da mediana):');
  console.log('| modelo | válidas | falhas | mediana acertos | mediana erros | faixa (amplitude) | perfeitas | timeouts | memória | mediana T1+T2 |');
  console.log('|---|---:|---:|---:|---:|---|---:|---:|---:|---|');
  for (const r of resumo) {
    const faixa = r.validas > 0
      ? `${r.minAcertos}..${r.maxAcertos}/${itens.length} (amplitude=${r.amplitudeAcertos})`
      : '—';
    const medAcertos = r.medianaAcertos !== null ? `${r.medianaAcertos}/${itens.length}` : '—';
    const medErros = r.medianaErros !== null ? `${r.medianaErros}` : '—';
    const tempos = r.validas > 0
      ? `${formatarSegundos(r.medianaDuracaoT1Ms)} + ${formatarSegundos(r.medianaDuracaoT2Ms)}`
      : '—';
    console.log(
      `| ${r.modelo} | ${r.validas}/${r.totalExecucoes} | ${r.falhasExecucao} | ${medAcertos} | ${medErros} | ${faixa} | ` +
      `${r.perfeitas} | ${r.timeouts} | ${r.consultouMemoria} | ${tempos} |`
    );
  }

  const descartadas = execucoes.filter((e) => e.contaminada);
  if (descartadas.length > 0) {
    console.log(`\n${descartadas.length} execução(ões) descartada(s) por contaminação e excluída(s) da mediana: ${descartadas.map((e) => e.base).join(', ')}.`);
  }
  const falhas = execucoes.filter((e) => !e.contaminada && e.falhaExecucao);
  if (falhas.length > 0) {
    console.log(`\n${falhas.length} execução(ões) descartada(s) por falha/vazia e excluída(s) da mediana: ${falhas.map((e) => e.base).join(', ')}.`);
  }
}

main().catch((erro) => {
  console.error(`ERRO: ${erro.message}`);
  process.exitCode = 1;
});
