/**
 * Funções puras da conferência do bench do orchestrator (Camada A).
 *
 * Separadas do CLI (`conferir.js`) pelo mesmo motivo de `model-catalog.js`:
 * `conferir.js` usa `import.meta`, que o Jest/Babel-CJS não transpila, então o
 * que precisa de teste vive aqui — sem I/O, sem `import.meta` e sem ler disco.
 */

/**
 * Turno da execução pelo nome do arquivo.
 *
 * O `.t2.ndjson` é o turno de reconciliação: ele existe justamente para o modelo
 * fechar a resposta com o que já delegou. Tratar o silêncio dele como "não
 * orquestrou" gerou 11 de 13 falsos negativos na conferência de 11–13/11/2026.
 */
export function turnoDaExecucao(nomeArquivo) {
  return /\.t2\.ndjson$/.test(nomeArquivo) ? 2 : 1;
}

/** Rótulo da coluna "delegou". No turno 2 a expectativa é não delegar. */
export function rotuloDelegacao(turno, quantidade) {
  if (turno === 2) return quantidade > 0 ? `n/a — t2 (${quantidade})` : 'n/a (turno 2)';
  return quantidade > 0 ? `sim (${quantidade})` : '**não**';
}

/**
 * Marca de execução cortada, lida do `.meta.json` gravado pelo runner.
 *
 * Sem isso a conferência atribuía toda resposta final vazia a "delegação em
 * background encerrou o turno" — mas as duas execuções vazias de 11–13/11/2026
 * (deepseek 905 s, longcat 900 s) tinham `excedeuTimeout: true` no meta.
 */
export function rotuloTimeout(excedeuTimeout) {
  return excedeuTimeout === true ? '**execução incompleta (timeout)**' : null;
}

/**
 * Classifica as linhas citadas de um alvo contra os candidatos que existem no disco.
 *
 * As camadas são resolvidas em ordem e só descem quando a anterior não tem a linha:
 *
 * 1. `escritos` — o caminho como o modelo escreveu, e ele resolvido a partir do
 *    diretório auditado (`dicas.js` -> `pages/api/dicas.js`). É a leitura natural de
 *    quem fala de "as rotas" e, quando a linha existe aqui, não há o que desambiguar.
 * 2. `sufixos` — sufixos do caminho escrito (`admin/users.js` -> `users.js`).
 * 3. `porNome` — todos os arquivos do repositório com o mesmo nome-base. É a última
 *    instância: `dicas.js:97` só aponta para `pages/api/admin/dicas.js` quando o
 *    `pages/api/dicas.js` (53 linhas) não tem a linha, e é o que o ADR-0008 registrou.
 *
 * - **inválida**: nenhuma camada tem um candidato com a linha citada;
 * - **ambígua**: a camada que tem a linha tem mais de um candidato. Não é erro do
 *   modelo e também não pode ser declarada "válida" com um arquivo escolhido a esmo;
 * - **alvoReal**: o candidato inequívoco, quando existe.
 *
 * Misturar as camadas numa lista só produzia falso positivo em massa: uma citação de
 * caminho completo (`pages/api/dicas.js:3`) era acusada de ambígua porque o irmão
 * `pages/api/admin/dicas.js` também tem a linha 3. Em 14/11/2026 isso marcou 13 das 20
 * execuções, todas com caminho escrito — o caminho já respondia a pergunta.
 *
 * @param {string} alvo Caminho como o modelo escreveu.
 * @param {Iterable<number>} linhas Linhas citadas para esse alvo.
 * @param {{escritos?: Array<{caminho: string, linhas: number}>, sufixos?: Array<{caminho: string, linhas: number}>, porNome?: Array<{caminho: string, linhas: number}>}} camadas
 */
export function avaliarCitacao(alvo, linhas, { escritos = [], sufixos = [], porNome = [] } = {}) {
  const invalidas = [];
  const ambiguas = [];
  let alvoReal = null;
  // O mesmo arquivo pode chegar em mais de uma camada (o caminho escrito também está no
  // índice por nome). Vale a primeira camada que o alcança — e ele aparece uma vez só na
  // mensagem de detalhe.
  const vistos = new Set();
  const unica = (camada) => camada.filter((c) => {
    if (vistos.has(c.caminho)) return false;
    vistos.add(c.caminho);
    return true;
  });
  const camadas = [unica(escritos), unica(sufixos), unica(porNome)];
  const todos = camadas.flat();

  for (const linha of [...linhas].sort((a, b) => a - b)) {
    if (todos.length === 0) {
      invalidas.push(`${alvo}:${linha} (nenhum arquivo do repositório tem esse nome)`);
      continue;
    }
    const cabem = (grupo) => grupo.filter((c) => linha <= c.linhas);
    // `pages/api/posts.js:152` num arquivo que acaba antes: o caminho escrito existe e o
    // modelo errou a linha. Não se desce para o homônimo — foi assim que o conferidor
    // declarou "válida" uma citação apontando para o arquivo errado (ADR-0008, 13/11).
    const literal = camadas[0].find((c) => c.caminho === alvo);
    if (literal && linha > literal.linhas) {
      invalidas.push(`${alvo}:${linha} (o arquivo escrito tem ${literal.linhas} linha(s))`);
      continue;
    }
    const camada = camadas.map(cabem).find((g) => g.length > 0);
    if (!camada) {
      const detalhe = todos.map((c) => `${c.caminho} (${c.linhas} linhas)`).join(' ou ');
      invalidas.push(`${alvo}:${linha} (nenhum candidato tem a linha: ${detalhe})`);
      continue;
    }
    if (camada.length > 1) {
      ambiguas.push(`${alvo}:${linha} (cabe em ${camada.map((c) => c.caminho).join(', ')})`);
      continue;
    }
    alvoReal ??= camada[0].caminho;
  }

  return { invalidas, ambiguas, alvoReal };
}

const PAGINA_DA_RESPOSTA = /notes\/auditoria-auth-pages-api/;

// tools["ai-memory"].memory_* (ponto) ou tools["ai-memory"]["memory_*"] (colchetes no método),
// com aspas simples/duplas e `?.` opcional entre `]` e o método.
const REGEX_MEMORIA_CODE = /tools\s*\[\s*["']ai-memory["']\s*\]\s*(?:\?\.\s*(?:memory_[A-Za-z0-9_]+|\[\s*["']memory_[A-Za-z0-9_]+["']\s*\])|\.\s*memory_[A-Za-z0-9_]+|\[\s*["']memory_[A-Za-z0-9_]+["']\s*\])/;

// Invocação do binário ai-memory em posição de comando: início ou após &&, ;, |,
// com caminho opcional antes do nome.
const REGEX_MEMORIA_CMD = /(?:^|&&|;|\|)\s*(?:[^\s;|&]*\/)?ai-memory(?:\s|$)/m;

function ehReadPage(nome, code, command) {
  if (nome === 'memory_read_page') return true;
  const readCode = /tools\s*\[\s*["']ai-memory["']\s*\]\s*(?:\?\.\s*(?:memory_read_page\b|\[\s*["']memory_read_page["']\s*\])|\.\s*memory_read_page\b|\[\s*["']memory_read_page["']\s*\])/;
  if (readCode.test(code)) return true;
  if (/(?:^|&&|;|\|)\s*(?:[^\s;|&]*\/)?ai-memory\s+.*\bmemory_read_page\b/m.test(command)) return true;
  if (/(?:^|&&|;|\|)\s*(?:[^\s;|&]*\/)?ai-memory\s+read[-_]page\b/m.test(command)) return true;
  return false;
}

/**
 * Extrai as tool calls de um `.ndjson` do OpenCode.
 *
 * Delegação e contaminação são decididas pelos eventos estruturados (nome da
 * tool e campos de entrada/saída), não por busca de texto no bruto: o prompt
 * entregue ao modelo menciona `scripts/bench/` na própria instrução de não lê-lo,
 * então qualquer busca no bruto marcaria tudo.
 *
 * `saida` = `state.output` quando string não-vazia; senão `state.content` string
 * ou concatenação dos blocos de texto de `state.content` (fallback legado,
 * `join('\n')` alinhado a `papeis/contaminacao.js`); senão `state.output` vazio.
 * O `.ndjson` real grava `state.output`; `state.content` é fallback.
 */
export function extrairTools(ndjson) {
  const tools = [];
  for (const linha of ndjson.split('\n')) {
    if (!linha.trim()) continue;
    let evento;
    try {
      evento = JSON.parse(linha);
    } catch {
      continue;
    }
    const parte = evento?.part;
    if (parte && parte.type === 'tool' && typeof parte.tool === 'string') {
      const state = parte.state || {};
      let saida = '';
      if (typeof state.output === 'string' && state.output !== '') {
        saida = state.output;
      } else if (typeof state.content === 'string') {
        saida = state.content;
      } else if (Array.isArray(state.content)) {
        saida = state.content
          .map((c) => (c && c.type === 'text' && typeof c.text === 'string' ? c.text : ''))
          .join('\n');
      } else if (typeof state.output === 'string') {
        saida = state.output;
      }
      tools.push({ nome: parte.tool, entrada: state.input, saida });
    }
  }
  return tools;
}

/**
 * Detecta consulta/contaminação por memória do projeto.
 *
 * Histórico (19/10/2026): o modelo sob teste grava a resposta da tarefa na
 * memória do projeto e a execução seguinte a lê de volta — o mesmo que ler o
 * gabarito por outro caminho. Quem só consultou a memória é confundidor
 * (ADR-0008); quem leu a página que CONTÉM A RESPOSTA é contaminado. O sinal é
 * a PÁGINA, não a pergunta: uma `memory_query` cuja query menciona "auditoria"
 * é busca, não leitura de resposta.
 *
 * `consultou` é verdadeiro SOMENTE quando há chamada real de memória (tool
 * `memory_*`, `tools["ai-memory"].memory_*` em `execute`, ou binário `ai-memory`
 * em posição de comando). Sondagem como `search({query:"memory_query"})` não conta.
 *
 * `contaminante` é verdadeiro SOMENTE quando consultou E (a) é `memory_read_page`
 * (tool direta, `execute` ou CLI) com o caminho da resposta no argumento
 * (`entrada.path`, no `code` ou no `command`), ou (b) a saída contém o caminho
 * da resposta. O caminho citado só na pergunta de uma `memory_query` NÃO contamina.
 *
 * Limitação (por desenho): alias (`const m = tools["ai-memory"]; m.memory_query(...)`)
 * e desestruturação NÃO são detectados — alargar reintroduziria o falso positivo
 * de sondagem. Não implementar detecção de alias aqui.
 */
export function analiseMemoria(tools) {
  let consultou = false;
  let contaminante = false;
  for (const t of tools) {
    const entrada = t.entrada || {};
    const code = typeof entrada.code === 'string' ? entrada.code : '';
    const command = typeof entrada.command === 'string' ? entrada.command : '';
    const saida = typeof t.saida === 'string' ? t.saida : '';
    const nome = t.nome;

    const eMemoria = (typeof nome === 'string' && nome.startsWith('memory_'))
      || REGEX_MEMORIA_CODE.test(code)
      || REGEX_MEMORIA_CMD.test(command);
    if (!eMemoria) continue;
    consultou = true;

    const caminhoArg = typeof entrada.path === 'string' ? entrada.path : '';
    const readPage = ehReadPage(nome, code, command);
    const caminhoNaArg = PAGINA_DA_RESPOSTA.test(caminhoArg)
      || PAGINA_DA_RESPOSTA.test(code)
      || PAGINA_DA_RESPOSTA.test(command);
    if ((readPage && caminhoNaArg) || PAGINA_DA_RESPOSTA.test(saida)) {
      contaminante = true;
    }
  }
  return { consultou, contaminante };
}
