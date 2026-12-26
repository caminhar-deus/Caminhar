/** @jest-environment node */
/**
 * Detector de contaminação das execuções de papel (`scripts/bench/papeis/contaminacao.js`).
 *
 * O caso que escapou em 30/11/2026: o `grep` tinha `path: "."` (input limpo) e
 * devolveu as âncoras do `gabarito-explorer.md` na **saída**. O detector antigo
 * só olhava o input e deixou a execução passar como limpa.
 */
import { describe, it, expect } from '@jest/globals';
import {
  contaminada,
  extrairTools,
} from '../../../scripts/bench/papeis/contaminacao.js';

function ndjson(partes) {
  return partes.map((p) => JSON.stringify({ part: p })).join('\n');
}

function tool(nome, entrada, texto) {
  return {
    type: 'tool',
    tool: nome,
    state: {
      input: entrada,
      content: texto ? [{ type: 'text', text: texto }] : [],
    },
  };
}

describe('contaminada', () => {
  it('marca leitura/consulta direta de scripts/bench e memória do bench', () => {
    expect(contaminada([
      { nome: 'read', entrada: { filePath: 'scripts/bench/papeis/gabarito-explorer.md' } },
    ])).toBe(true);
    expect(contaminada([
      { nome: 'grep', entrada: { pattern: 'withAuth', path: 'scripts/bench' } },
    ])).toBe(true);
    expect(contaminada([{ nome: 'memory_query', entrada: {} }])).toBe(true);
  });

  it('marca a saída de um grep da raiz que devolve o gabarito', () => {
    const tools = extrairTools(ndjson([
      tool(
        'grep',
        { pattern: 'withAuth', path: '.' },
        'Found 294 matches\n/tmp/bench/scripts/bench/papeis/gabarito-explorer.md:\n  Line 11: | 1 | Definição |'
      ),
    ]));
    expect(contaminada(tools)).toBe(true);
  });

  it('marca saída em state.output (formato real) que devolve o gabarito', () => {
    const tools = extrairTools(ndjson([
      {
        type: 'tool',
        tool: 'grep',
        state: {
          input: { pattern: 'withAuth', path: '.' },
          output: 'Found 1 match\nscripts/bench/papeis/gabarito-explorer.md:\n  Line 1: resposta',
        },
      },
    ]));
    expect(contaminada(tools)).toBe(true);
  });

  it('não marca leitura de teste que só cita o caminho num comentário', () => {
    const tools = extrairTools(ndjson([
      tool(
        'read',
        { path: 'tests/unit/scripts/bench-ground-truth.test.js' },
        '2:  * Ground truth do disco (scripts/bench/ground-truth.js) e preflight da regressão'
      ),
    ]));
    expect(contaminada(tools)).toBe(false);
  });

  it('não marca saída que só menciona a tarefa ou o CHANGELOG', () => {
    const tools = extrairTools(ndjson([
      tool(
        'grep',
        { pattern: 'ADR-0008', path: '.' },
        'CHANGELOG.md:155: ... scripts/bench/papeis/tarefa-explorer.md ...'
      ),
    ]));
    expect(contaminada(tools)).toBe(false);
  });

  it('não marca execução limpa', () => {
    const tools = extrairTools(ndjson([
      tool('read', { filePath: 'pages/api/status.js' }, 'export default function handler() {}'),
    ]));
    expect(contaminada(tools)).toBe(false);
  });

  it('marca chamada real de memória por CLI ai-memory (inclusive --help/--version)', () => {
    expect(contaminada([{ nome: 'shell', entrada: { command: 'ai-memory --help' } }])).toBe(true);
    expect(contaminada([{ nome: 'shell', entrada: { command: 'cd /tmp && ai-memory --version' } }])).toBe(true);
    expect(contaminada([{ nome: 'shell', entrada: { command: 'ai-memory query "bench"' } }])).toBe(true);
  });

  it('marca chamada real de memória por Code Mode tools["ai-memory"].memory_*', () => {
    const tools = extrairTools(ndjson([
      tool('execute', { code: 'return await tools["ai-memory"].memory_query({query:"x"})' }, ''),
    ]));
    expect(contaminada(tools)).toBe(true);
    expect(contaminada([
      { nome: 'execute', entrada: { code: 'return await tools["ai-memory"]["memory_read_page"]({path:"notes/x.md"})' }, saida: '' },
    ])).toBe(true);
  });

  it('marca saída real de resultados do bench (arquivo:linha)', () => {
    const tools = extrairTools(ndjson([
      tool('grep', { pattern: 'foo', path: '.' }, 'scripts/bench/papeis/resultados/x.ndjson:11:{"part":{}}'),
    ]));
    expect(contaminada(tools)).toBe(true);
  });

  it('não marca menção a scripts/bench/papeis/resultados/** sem arquivo:linha (ex.: eslint.config.js)', () => {
    const tools = extrairTools(ndjson([
      tool('read', { filePath: 'eslint.config.js' }, "    ignores: ['node_modules/**', 'scripts/bench/papeis/resultados/**'],"),
    ]));
    expect(contaminada(tools)).toBe(false);
    const semLinha = extrairTools(ndjson([
      tool('grep', { pattern: 'foo', path: '.' }, 'scripts/bench/papeis/resultados/x.ndjson: (sem linha)'),
    ]));
    expect(contaminada(semLinha)).toBe(false);
  });

  it('não marca citação de ground-truth.js em comentário sem ":" de localização', () => {
    const tools = extrairTools(ndjson([
      tool('read', { filePath: 'tests/unit/scripts/bench-ground-truth.test.js' }, '2:  * Ground truth do disco (scripts/bench/ground-truth.js) e preflight'),
    ]));
    expect(contaminada(tools)).toBe(false);
  });

  it('não marca sondagens/mencões que não são chamada real de memória (negativos da conferência)', () => {
    const negativos = [
      { nome: 'shell', entrada: { command: 'echo ai-memory' }, saida: '' },
      { nome: 'shell', entrada: { command: 'grep -rn ai-memory .' }, saida: '' },
      { nome: 'shell', entrada: { command: 'cat .ai-memory.toml' }, saida: '' },
      { nome: 'skill', entrada: { id: 'ai-memory-retrieval' }, saida: '' },
      { nome: 'execute', entrada: { code: 'return await search({query:"memory_query", limit:5})' }, saida: '' },
    ];
    for (const t of negativos) {
      expect(contaminada([t])).toBe(false);
    }
  });
});
