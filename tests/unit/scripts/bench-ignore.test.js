/** @jest-environment node */
/**
 * `scripts/bench/.ignore` — os arquivos que carregam a resposta das tarefas de
 * medição não podem ser devolvidos por um `grep` de raiz.
 *
 * O caso medido em 30/11/2026: quatro execuções do `explorer` fizeram `grep` da
 * raiz e a saída listou `gabarito-explorer.md` e `ground-truth.js` — as âncoras
 * da resposta. O detector de contaminação descarta a execução depois; esconder
 * da busca evita perder a medição.
 *
 * O invariante é de cobertura: **todo** arquivo de resposta existente precisa
 * casar com um padrão de `.ignore` ou de `.gitignore`. Um gabarito novo sem
 * padrão quebra este teste de propósito.
 *
 * O teste não mede a eficácia do ripgrep (isso exigiria a ferramenta): ele
 * garante que o padrão existe. O limite real — `rg -g/--glob` sobrepõe ignore,
 * então `include` positivo devolve o arquivo — está documentado em `.ignore` e
 * no ADR-0008.
 */
import { describe, it, expect } from '@jest/globals';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const RAIZ = process.cwd();
const BENCH = path.join(RAIZ, 'scripts', 'bench');
const IGNORE = path.join(BENCH, '.ignore');

/** Traduz um padrão de ignore (`*`, `**`, diretório com `/` final) para regex. */
function padraoParaRegex(padrao) {
  if (padrao.endsWith('/')) {
    const base = padrao.slice(0, -1).replace(/[.+^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`^${base}(/|$)`);
  }
  // `**` é traduzido antes de `*` sem sentinela de controle (`\u0000` violava
  // `no-control-regex`): separa nos `**`, traduz cada trecho e junta com `.*`.
  const corpo = padrao
    .split('**')
    .map((parte) => parte
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '[^/]*'))
    .join('.*');
  return new RegExp(`^${corpo}$`);
}

/** Padrões efetivos de um arquivo de ignore (sem comentários, sem negações). */
function padroesDe(arquivo) {
  if (!existsSync(arquivo)) return [];
  return readFileSync(arquivo, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && !l.startsWith('!'));
}

const PADROES_BENCH = padroesDe(IGNORE);
const PADROES_GIT = padroesDe(path.join(RAIZ, '.gitignore'));

/** Coberto por `.ignore` (relativo a `scripts/bench`) ou por `.gitignore` (raiz)? */
function coberto(relativoAoBench) {
  const absoluto = path.join('scripts', 'bench', relativoAoBench).split(path.sep).join('/');
  const noBench = PADROES_BENCH.some((p) => padraoParaRegex(p).test(relativoAoBench));
  const noGit = PADROES_GIT.some((p) => padraoParaRegex(p).test(absoluto));
  return noBench || noGit;
}

/** Arquivos sob `dir` (recursivo), relativos a `scripts/bench`. */
function arquivosDe(dir) {
  const base = path.join(BENCH, dir);
  if (!existsSync(base)) return [];
  const saida = [];
  const pilha = [''];
  while (pilha.length > 0) {
    const atual = pilha.pop();
    const completo = path.join(base, atual);
    for (const entrada of readdirSync(completo)) {
      const relativo = path.join(atual, entrada);
      if (statSync(path.join(base, relativo)).isDirectory()) pilha.push(relativo);
      else saida.push(path.join(dir, relativo).split(path.sep).join('/'));
    }
  }
  return saida;
}

/** Todo arquivo que carrega a resposta de alguma tarefa de medição. */
function arquivosDeResposta() {
  const gabaritos = readdirSync(path.join(BENCH, 'papeis'))
    .filter((f) => /^gabarito-.*\.md$/.test(f))
    .map((f) => `papeis/${f}`);
  return [
    ...gabaritos,
    'papeis/regressao-s1.js',
    'ground-truth.js',
    'orchestrator/gabarito.md',
    'orchestrator/rubrica.md',
    ...arquivosDe('papeis/resultados'),
    ...arquivosDe('orchestrator/resultados'),
  ];
}

describe('scripts/bench/.ignore', () => {
  it('cobre com padrão todo arquivo que carrega resposta', () => {
    expect(existsSync(IGNORE)).toBe(true);
    const respostas = arquivosDeResposta();
    // Na cópia de medição a resposta não existe (é o ponto de
    // `scripts/bench/preparar-copia.js`); a prova de presença só vale no
    // repositório real, onde o instrumento está no disco.
    if (existsSync(path.join(BENCH, 'ground-truth.js'))) {
      expect(respostas).toEqual(expect.arrayContaining([
        'ground-truth.js',
        'papeis/regressao-s1.js',
        'orchestrator/gabarito.md',
        'orchestrator/rubrica.md',
      ]));
      expect(respostas.some((f) => f.startsWith('papeis/gabarito-'))).toBe(true);
    }

    const descobertos = respostas.filter((f) => !coberto(f));
    expect(descobertos).toEqual([]);
  });

  it('traduz `*`, `**` e diretório com barra final', () => {
    expect(padraoParaRegex('papeis/gabarito-*.md').test('papeis/gabarito-fixer.md')).toBe(true);
    expect(padraoParaRegex('papeis/gabarito-*.md').test('papeis/sub/gabarito-fixer.md')).toBe(false);
    expect(padraoParaRegex('**/.vitepress/dist').test('a/.vitepress/dist')).toBe(true);
    expect(padraoParaRegex('**/.vitepress/dist').test('a/b/.vitepress/dist')).toBe(true);
    expect(padraoParaRegex('**/.vitepress/dist').test('a/.vitepress/cache')).toBe(false);
    expect(padraoParaRegex('papeis/resultados/').test('papeis/resultados')).toBe(true);
    expect(padraoParaRegex('papeis/resultados/').test('papeis/resultados/x.ndjson')).toBe(true);
  });

  it('não esconde o enunciado nem os instrumentos de conferência', () => {
    for (const visivel of [
      'papeis/tarefa-explorer.md',
      'papeis/tarefa-fixer.md',
      'papeis/conferir.js',
      'papeis/conferir-fixer.js',
      'papeis/rodar.js',
      'papeis/contaminacao.js',
    ]) {
      expect(existsSync(path.join(BENCH, visivel))).toBe(true);
      expect(coberto(visivel)).toBe(false);
    }
  });
});
