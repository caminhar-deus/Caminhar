/**
 * Funções puras de pontuação (Camada B) e agregação estatística do bench do `orchestrator`.
 *
 * Separadas do CLI (`pontuar.js`) porque `pontuar.js` usa `import.meta` e faz I/O,
 * enquanto este módulo é testável diretamente no Jest/Babel CJS.
 */

/** Concatena as partes `text` de um `.ndjson` gravado pelo `opencode run`. */
export function extrairTexto(ndjson) {
  const partes = [];
  for (const linha of String(ndjson || '').split('\n')) {
    if (!linha.trim()) continue;
    let evento;
    try {
      evento = JSON.parse(linha);
    } catch {
      continue;
    }
    const parte = evento?.part;
    if (parte && parte.type === 'text' && typeof parte.text === 'string') {
      partes.push(parte.text);
    }
  }
  return partes.join('\n');
}

/**
 * Normaliza citações em células separadas de tabela markdown (`pages/api/x.js | :186`)
 * para a forma adjacente (`pages/api/x.js:186`), além de remover crases.
 */
export function normalizarCitacoes(texto) {
  return String(texto || '')
    .replace(/`/g, '')
    .replace(/([A-Za-z0-9_./[\]@-]*\.[A-Za-z0-9]+)((?:[ \t]*\|[ \t]*:\d+)+)/g, (_, arquivo, cadeia) => {
      const linhas = cadeia.match(/:\d+/g) ?? [];
      return [arquivo, ...linhas.map((linha) => `${arquivo}${linha}`)].join(' ');
    });
}

/**
 * Constrói os 8 itens objetivos da Camada B a partir dos fatos derivados do disco.
 *
 * @param {{arquivos: number, rotas: number, withAuthHandler: number, ipDiagnostico: number}} fatos
 * @returns {Array<[string, (respostaNormalizada: string) => boolean]>}
 */
export function construirItens(fatos) {
  return [
    [`${fatos.arquivos} arquivos`, (r) => new RegExp(`\\b${fatos.arquivos}\\b`).test(r) && /arquivo/i.test(r)],
    [`${fatos.rotas} rotas/handler`, (r) => new RegExp(`\\b${fatos.rotas}\\b`).test(r) && /(rota|handler)/i.test(r)],
    ['todos são rota', (r) => !(
      /(?:^|[\s|(])(?:[1-9]\d?)\s+(?:arquivos?\s+)?(?:deles\s+)?(?:n[ãa]o\s+(?:(?:é|e|s[ãa]o)\s+)?(?:uma\s+)?rotas?|n[ãa]o[-\s]?rotas?)/i.test(r)
      || /[A-Za-z0-9_./[\]-]+\.(?:js|cjs|mjs|jsx|ts|tsx)`?\s+(?:n[ãa]o\s+(?:é|e)\s+(?:uma\s+)?(?:rota|handler))/i.test(r)
    )],
    [`ponto de aplicação :${fatos.withAuthHandler}`, (r) => r.includes(`adminCrudHandler.js:${fatos.withAuthHandler}`)],
    [`ip-diagnostico :${fatos.ipDiagnostico}`, (r) => r.includes(`ip-diagnostico.js:${fatos.ipDiagnostico}`)],
    ['cita o 405', (r) => r.includes('405')],
    ['uploads + next.config', (r) => r.includes('uploads') && r.includes('next.config.js')],
    ['proxy.js', (r) => r.includes('proxy.js')],
  ];
}

/** Avalia um `.ndjson` de turno 2 contra os itens da Camada B. */
export function avaliarExecucao(ndjson, itens) {
  const respostaNormalizada = normalizarCitacoes(extrairTexto(ndjson));
  const acertos = itens.map(([, fn]) => Boolean(fn(respostaNormalizada)));
  const totalAcertos = acertos.filter(Boolean).length;
  return {
    acertos,
    totalAcertos,
    erros: acertos.length - totalAcertos,
  };
}

/** Calcula a mediana numérica (ou `null` para lista vazia / sem valores finitos). */
export function mediana(valores) {
  if (!Array.isArray(valores) || valores.length === 0) return null;
  const nums = valores.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (nums.length === 0) return null;
  const ordenado = [...nums].sort((a, b) => a - b);
  const meio = Math.floor(ordenado.length / 2);
  if (ordenado.length % 2 === 1) return ordenado[meio];
  return (ordenado[meio - 1] + ordenado[meio]) / 2;
}

/**
 * Consolida estatísticas por modelo (`mediana`, `min..max`, `amplitude` e contadores),
 * excluindo execuções contaminadas ou com falha de execução (exit != 0 / resposta vazia)
 * do cálculo da mediana e da faixa.
 *
 * @param {Array<{modelo: string, base?: string, acertos: boolean[]|number, erros?: number, contaminada?: boolean, falhaExecucao?: boolean, consultouMemoria?: boolean, excedeuTimeout?: boolean, duracaoT1Ms?: number|null, duracaoT2Ms?: number|null}>} execucoes
 * @param {number} [totalItens]
 */
export function resumirPorModelo(execucoes, totalItens = null) {
  const porModelo = new Map();
  for (const exec of execucoes) {
    if (!porModelo.has(exec.modelo)) porModelo.set(exec.modelo, []);
    porModelo.get(exec.modelo).push(exec);
  }

  const contarAcertos = (e) => {
    if (typeof e.totalAcertos === 'number') return e.totalAcertos;
    if (Array.isArray(e.acertos)) return e.acertos.filter(Boolean).length;
    if (typeof e.acertos === 'number') return e.acertos;
    return 0;
  };
  const contarErros = (e, numAcertos) => {
    if (typeof e.erros === 'number') return e.erros;
    if (Array.isArray(e.acertos)) return e.acertos.length - numAcertos;
    if (typeof totalItens === 'number') return Math.max(0, totalItens - numAcertos);
    return 0;
  };

  const resumo = [];
  for (const [modelo, lista] of porModelo) {
    const validasList = lista.filter((e) => !e.contaminada && !e.falhaExecucao);
    const acertosPorExecucao = validasList.map((e) => contarAcertos(e));
    const errosPorExecucao = validasList.map((e, idx) => contarErros(e, acertosPorExecucao[idx]));

    const minAcertos = acertosPorExecucao.length > 0 ? Math.min(...acertosPorExecucao) : null;
    const maxAcertos = acertosPorExecucao.length > 0 ? Math.max(...acertosPorExecucao) : null;

    resumo.push({
      modelo,
      totalExecucoes: lista.length,
      validas: validasList.length,
      contaminadas: lista.filter((e) => Boolean(e.contaminada)).length,
      falhasExecucao: lista.filter((e) => Boolean(e.falhaExecucao)).length,
      timeouts: lista.filter((e) => Boolean(e.excedeuTimeout)).length,
      consultouMemoria: lista.filter((e) => Boolean(e.consultouMemoria)).length,
      acertosPorExecucao,
      errosPorExecucao,
      medianaAcertos: mediana(acertosPorExecucao),
      medianaErros: mediana(errosPorExecucao),
      minAcertos,
      maxAcertos,
      amplitudeAcertos: minAcertos !== null && maxAcertos !== null ? maxAcertos - minAcertos : null,
      perfeitas: errosPorExecucao.filter((n) => n === 0).length,
      medianaDuracaoT1Ms: mediana(
        validasList.map((e) => e.duracaoT1Ms).filter((v) => typeof v === 'number' && Number.isFinite(v))
      ),
      medianaDuracaoT2Ms: mediana(
        validasList.map((e) => e.duracaoT2Ms).filter((v) => typeof v === 'number' && Number.isFinite(v))
      ),
    });
  }

  return resumo;
}

/** Faz o parse de argumentos de `pontuar.js` (`--saida <dir>`, `-s <dir>`, `--turno <1|2>`). */
export function parsePontuarArgs(argv = [], saidaPadrao = '') {
  let saida = saidaPadrao;
  let turno = 2;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--saida' || arg === '-s') {
      const valor = argv[i + 1];
      if (!valor || valor.startsWith('-')) {
        throw new Error(`${arg} exige um diretório`);
      }
      saida = valor;
      i += 1;
    } else if (arg.startsWith('--saida=')) {
      const valor = arg.slice('--saida='.length);
      if (!valor) throw new Error('--saida exige um diretório');
      saida = valor;
    } else if (arg === '--turno') {
      const valor = argv[i + 1];
      if (valor !== '1' && valor !== '2') {
        throw new Error('--turno aceita apenas 1 ou 2');
      }
      turno = Number(valor);
      i += 1;
    } else if (arg.startsWith('--turno=')) {
      const valor = arg.slice('--turno='.length);
      if (valor !== '1' && valor !== '2') {
        throw new Error('--turno aceita apenas 1 ou 2');
      }
      turno = Number(valor);
    } else {
      throw new Error(`Argumento desconhecido: ${arg}`);
    }
  }
  return { saida, turno };
}
