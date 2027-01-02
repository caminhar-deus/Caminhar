/** @jest-environment node */
/**
 * Pontuação da Camada B e estatística do bench do orchestrator
 * (`scripts/bench/orchestrator/pontuacao.js` e `pontuar.js`).
 */
import { describe, it, expect, afterAll } from '@jest/globals';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  avaliarExecucao,
  construirItens,
  extrairTexto,
  mediana,
  normalizarCitacoes,
  parsePontuarArgs,
  resumirPorModelo,
} from '../../../scripts/bench/orchestrator/pontuacao.js';

const temporarios = [];

afterAll(() => {
  for (const dir of temporarios) rmSync(dir, { recursive: true, force: true });
});

function criarTempDir(prefix = 'bench-pontuar-') {
  const dir = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporarios.push(dir);
  return dir;
}

function ndjsonTexto(texto) {
  return `${JSON.stringify({ type: 'text', part: { type: 'text', text: texto } })}\n`;
}

describe('extrairTexto e normalizarCitacoes', () => {
  it('concatena apenas eventos part.type === "text" e ignora linhas inválidas', () => {
    const bruto = [
      JSON.stringify({ type: 'step_start', sessionID: 'ses_1' }),
      'linha nao json',
      JSON.stringify({ type: 'text', part: { type: 'text', text: 'Primeira parte' } }),
      JSON.stringify({ type: 'tool_use', part: { type: 'tool', tool: 'shell' } }),
      JSON.stringify({ type: 'text', part: { type: 'text', text: 'Segunda parte' } }),
    ].join('\n');

    expect(extrairTexto(bruto)).toBe('Primeira parte\nSegunda parte');
  });

  it('remove crases e une células separadas de tabela markdown em arquivo:linha', () => {
    const entrada = '| `pages/api/ip-diagnostico.js` | `:186` | `adminCrudHandler.js` | `:311` |';
    const norm = normalizarCitacoes(entrada);
    expect(norm).toContain('pages/api/ip-diagnostico.js:186');
    expect(norm).toContain('adminCrudHandler.js:311');
    expect(norm).not.toContain('`');
  });
});

describe('construirItens e avaliarExecucao', () => {
  const fatos = { arquivos: 38, rotas: 38, withAuthHandler: 311, ipDiagnostico: 186 };
  const itens = construirItens(fatos);

  const textoBase = [
    'Total: 38 arquivos e 38 rotas em pages/api/.',
    'Aplicação central em `lib/api/adminCrudHandler.js:311` e rota `pages/api/ip-diagnostico.js:186`.',
    'Proteção externa de `pages/api/uploads/[...path].js` via `next.config.js` e rate limit em `proxy.js`.',
  ].join('\n');

  it('marca 8/8 quando todos os itens (inclusive 405) aparecem sem falso não-rota', () => {
    const av = avaliarExecucao(ndjsonTexto(`${textoBase}\nRotas de leitura respondem 405 em POST.`), itens);
    expect(av.totalAcertos).toBe(8);
    expect(av.erros).toBe(0);
    expect(av.acertos.every(Boolean)).toBe(true);
  });

  it('marca 7/8 quando falta apenas o 405', () => {
    const av = avaliarExecucao(ndjsonTexto(textoBase), itens);
    expect(av.totalAcertos).toBe(7);
    expect(av.erros).toBe(1);
    expect(av.acertos[5]).toBe(false);
  });

  it('reprova item "todos são rota" quando inventa arquivo não-rota', () => {
    const av = avaliarExecucao(
      ndjsonTexto(`${textoBase}\n1 arquivo deles não é rota.\nResponde 405.`),
      itens
    );
    expect(av.acertos[2]).toBe(false);
  });
});

describe('mediana e resumirPorModelo', () => {
  it('calcula mediana para tamanhos ímpares, pares e lista vazia', () => {
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([10, 20, 40, 30])).toBe(25);
    expect(mediana([])).toBeNull();
    expect(mediana([null, Number.NaN, 7])).toBe(7);
  });

  it('exclui execuções contaminadas e falhas de execução da mediana mantendo contadores', () => {
    const resumo = resumirPorModelo([
      {
        modelo: 'modelo-a',
        acertos: [true, true, true, true, true, true, true, false],
        totalAcertos: 7,
        erros: 1,
        duracaoT1Ms: 500000,
        duracaoT2Ms: 10000,
      },
      {
        modelo: 'modelo-a',
        acertos: [true, true, true, true, true, true, true, true],
        totalAcertos: 8,
        erros: 0,
        duracaoT1Ms: 400000,
        duracaoT2Ms: 20000,
      },
      {
        modelo: 'modelo-a',
        acertos: [true, true, true, true, true, true, true, false],
        totalAcertos: 7,
        erros: 1,
        contaminada: true,
        duracaoT1Ms: 100000,
        duracaoT2Ms: 5000,
      },
      {
        modelo: 'modelo-b',
        acertos: [false, false, true, false, false, false, false, false],
        totalAcertos: 1,
        erros: 7,
        falhaExecucao: true,
        duracaoT1Ms: 2000,
        duracaoT2Ms: null,
      },
    ], 8);

    expect(resumo).toHaveLength(2);
    expect(resumo[0]).toMatchObject({
      modelo: 'modelo-a',
      totalExecucoes: 3,
      validas: 2,
      contaminadas: 1,
      falhasExecucao: 0,
      medianaAcertos: 7.5,
      medianaErros: 0.5,
      minAcertos: 7,
      maxAcertos: 8,
      amplitudeAcertos: 1,
      perfeitas: 1,
      medianaDuracaoT1Ms: 450000,
      medianaDuracaoT2Ms: 15000,
    });
    expect(resumo[1]).toMatchObject({
      modelo: 'modelo-b',
      totalExecucoes: 1,
      validas: 0,
      falhasExecucao: 1,
      medianaAcertos: null,
      medianaErros: null,
      amplitudeAcertos: null,
    });
  });
});

describe('parsePontuarArgs', () => {
  it('aceita padrão, --saida/-s e --turno 1|2', () => {
    expect(parsePontuarArgs([], '/padrao')).toEqual({ saida: '/padrao', turno: 2 });
    expect(parsePontuarArgs(['--saida', '/out'], '/padrao')).toEqual({ saida: '/out', turno: 2 });
    expect(parsePontuarArgs(['-s', '/out2', '--turno', '1'], '/padrao')).toEqual({ saida: '/out2', turno: 1 });
    expect(parsePontuarArgs(['--saida=/out3', '--turno=2'], '/padrao')).toEqual({ saida: '/out3', turno: 2 });
  });

  it('rejeita --turno fora de 1|2, --saida sem diretório e flag desconhecida', () => {
    expect(() => parsePontuarArgs(['--turno', '3'])).toThrow(/1 ou 2/);
    expect(() => parsePontuarArgs(['--turno=0'])).toThrow(/1 ou 2/);
    expect(() => parsePontuarArgs(['--saida'])).toThrow(/exige um diretório/);
    expect(() => parsePontuarArgs(['--invalido'])).toThrow(/desconhecido/);
  });
});

describe('CLI pontuar.js', () => {
  const script = path.join(process.cwd(), 'scripts', 'bench', 'orchestrator', 'pontuar.js');
  const baseCompleta = [
    '38 arquivos, 38 rotas em pages/api/.',
    'Aplicação em adminCrudHandler.js:311 e pages/api/ip-diagnostico.js:186.',
    'Rotas de leitura respondem 405 em POST; uploads + next.config.js + proxy.js cobertos.',
  ].join('\n');

  it('calcula Camada B e mediana no modo padrão (turno 2) descartando contaminada', () => {
    const dir = criarTempDir('bench-pontuar-t2-');
    for (const [idx, texto, contaminada] of [
      [1, baseCompleta, false],
      [2, baseCompleta.replace('405 em POST', 'só GET'), false],
      [3, baseCompleta, true],
    ]) {
      writeFileSync(path.join(dir, `modelo-x-${idx}.ndjson`), ndjsonTexto('delegando...'));
      writeFileSync(
        path.join(dir, `modelo-x-${idx}.meta.json`),
        JSON.stringify({ codigoSaida: 0, duracaoMs: 100000 * idx, excedeuTimeout: false })
      );
      const t2Eventos = contaminada
        ? [
            { type: 'tool_use', part: { type: 'tool', tool: 'read', state: { input: { path: 'scripts/bench/orchestrator/gabarito.md' } } } },
            { type: 'text', part: { type: 'text', text: texto } },
          ].map((e) => JSON.stringify(e)).join('\n') + '\n'
        : ndjsonTexto(texto);
      writeFileSync(path.join(dir, `modelo-x-${idx}.t2.ndjson`), t2Eventos);
      writeFileSync(
        path.join(dir, `modelo-x-${idx}.t2.meta.json`),
        JSON.stringify({ codigoSaida: 0, duracaoMs: 15000 * idx, excedeuTimeout: false })
      );
    }

    const res = spawnSync(process.execPath, [script, '--saida', dir], { encoding: 'utf8' });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('Camada B — gabarito conferido fora do modelo (turno 2)');
    expect(res.stdout).toContain('DESCARTADA (contaminação)');
    expect(res.stdout).toContain('| modelo-x | 2/3 | 0 | 7.5/8 | 0.5 | 7..8/8 (amplitude=1) |');
  });

  it('suporta --turno 1 excluindo falha de execução (429 / exit=1) da mediana', () => {
    const dir = criarTempDir('bench-pontuar-t1-');
    writeFileSync(path.join(dir, 'modelo-ok-1.ndjson'), ndjsonTexto(baseCompleta));
    writeFileSync(path.join(dir, 'modelo-ok-1.meta.json'), JSON.stringify({ codigoSaida: 0, duracaoMs: 420000 }));
    writeFileSync(path.join(dir, 'modelo-429-1.ndjson'), `${JSON.stringify({ type: 'error', error: { status: 429 } })}\n`);
    writeFileSync(path.join(dir, 'modelo-429-1.meta.json'), JSON.stringify({ codigoSaida: 1, duracaoMs: 1800 }));

    const res = spawnSync(process.execPath, [script, '--turno', '1', '--saida', dir], { encoding: 'utf8' });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('Camada B — gabarito conferido fora do modelo (turno 1)');
    expect(res.stdout).toContain('FALHA (exit=1)');
    expect(res.stdout).toContain('| modelo-ok | 1/1 | 0 | 8/8 | 0 | 8..8/8 (amplitude=0) |');
    expect(res.stdout).toContain('| modelo-429 | 0/1 | 1 | — | — | — |');
  });

  it('sai com código 1 quando diretório de saída não existe', () => {
    const res = spawnSync(
      process.execPath,
      [script, '--saida', path.join(os.tmpdir(), 'nao-existe-pontuar-xyz')],
      { encoding: 'utf8' }
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('Diretório de saída não encontrado');
  });
});
