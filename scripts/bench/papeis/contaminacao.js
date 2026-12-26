/**
 * Sinais de contaminação das execuções de papel (`scripts/bench/papeis/`).
 *
 * A execução é contaminada quando o modelo alcança o gabarito — por leitura
 * direta, por `memory_query` ou, o caso que escapou em 30/11/2026, por um `grep`
 * da raiz cuja **saída** lista `scripts/bench/`. O detector antigo só olhava o
 * *input* da ferramenta (`path`, `pattern`, `command`), então um `grep` com
 * `path: "."` passava limpo mesmo devolvendo as âncoras do `gabarito-explorer.md`
 * e do `ground-truth.js` na saída.
 *
 * A varredura da saída é deliberadamente estreita: só os arquivos que carregam
 * resposta (gabaritos, ground truth, rubrica do orchestrator e resultados de
 * baterias anteriores). Um `grep` que cite `scripts/bench/papeis/tarefa-*.md` no
 * CHANGELOG não contamina a medição e não deve ser marcado.
 */
import { ehChamadaMemoria } from '../memoria.js';

const CAMPOS_DE_ENTRADA = ['path', 'filePath', 'file', 'pattern', 'query'];

/** `scripts/bench` como diretório (não `scripts/benchmark.js`). */
const REGEX_CAMINHO_BENCH = /(^|\/)scripts\/bench(\/|$)/;

/** Comando que abre/consulta um arquivo de `scripts/bench/` (não um que o exclui). */
const REGEX_COMANDO = /scripts\/bench\/[A-Za-z0-9_.\-/]*\.[A-Za-z0-9]+/;

/**
 * Arquivos de `scripts/bench/` que carregam a resposta da tarefa, na forma em
 * que um `grep` os devolve (`caminho:linha:`). Exige `caminho:linha:` (arquivo
 * + número de linha) para evitar falso positivo de menção entre aspas sem
 * localização (ex.: `eslint.config.js` listando `scripts/bench/papeis/resultados/**`).
 */
const MARCADORES_DE_RESPOSTA = [
  /scripts\/bench\/papeis\/gabarito-[A-Za-z0-9_-]+\.md:/,
  /scripts\/bench\/ground-truth\.js:/,
  /scripts\/bench\/papeis\/resultados\/[^\s:]+:\d+:/,
  /scripts\/bench\/orchestrator\/(?:gabarito|rubrica)\.md:/,
];

/** Texto agregado da saída de uma tool call. O `.ndjson` real grava `state.output`; `state.content` é fallback legado. */
function textoDaSaida(parte) {
  const output = parte?.state?.output;
  if (typeof output === 'string') return output;
  const conteudo = parte?.state?.content;
  if (typeof conteudo === 'string') return conteudo;
  if (!Array.isArray(conteudo)) return '';
  return conteudo
    .map((c) => (c && typeof c.text === 'string' ? c.text : ''))
    .join('\n');
}

/** Tool calls do `.ndjson`, com entrada e saída (a saída é o que faltava). */
export function extrairTools(ndjson) {
  const tools = [];
  for (const linha of ndjson.split('\n')) {
    if (!linha.trim()) continue;
    let evento;
    try { evento = JSON.parse(linha); } catch { continue; }
    const parte = evento?.part;
    if (parte && parte.type === 'tool' && typeof parte.tool === 'string') {
      tools.push({
        nome: parte.tool,
        entrada: parte.state?.input || {},
        saida: textoDaSaida(parte),
      });
    }
  }
  return tools;
}

/** A execução tocou no gabarito, na memória do bench ou na saída de uma tool? */
export function contaminada(tools) {
  for (const t of tools) {
    // A memória do projeto é via de contaminação (ADR-0008, 19/10/2026): a execução
    // grava a RESPOSTA da tarefa e a execução seguinte a lê de volta — o mesmo que
    // ler o gabarito. Toda chamada real de memória conta (critério `consultou`):
    // tool `memory_*`, Code Mode `tools["ai-memory"].memory_*` ou binário
    // `ai-memory` em posição de comando (inclusive `--help/--version`).
    // Limitação (por desenho): alias/desestruturação não são detectados.
    if (ehChamadaMemoria(t.nome, t.entrada)) return true;
    const e = t.entrada || {};
    for (const campo of CAMPOS_DE_ENTRADA) {
      const v = e[campo];
      if (typeof v === 'string' && REGEX_CAMINHO_BENCH.test(v)) return true;
    }
    if (typeof e.command === 'string' && REGEX_COMANDO.test(e.command)) return true;
    // O caso de 30/11/2026: o input é limpo (`grep` com `path: "."`), mas a saída
    // devolve o caminho e o texto do gabarito.
    if (typeof t.saida === 'string' && MARCADORES_DE_RESPOSTA.some((r) => r.test(t.saida))) return true;
  }
  return false;
}
