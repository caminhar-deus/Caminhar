/**
 * Utilidades comuns aos runners de bench (`orchestrator/rodar.js` e `papeis/rodar.js`).
 *
 * Só entra aqui o que é idêntico nos dois e não depende do modo de execução:
 * execução de comando e de sessão (streaming, timeout e `sessionID`), catálogo de
 * modelos, stdin fechado, representação curta dos argumentos e classificação de
 * saídas já existentes. O planejamento de jobs fica em cada runner porque o do
 * orchestrator tem turno/sessão e o de papéis tem agente/tarefa.
 */
import { spawn } from 'node:child_process';
import { access, readFile } from 'node:fs/promises';
import { constants, createWriteStream } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

/** Projeto de memória das medições. Nunca é o projeto real do repositório. */
const PROJETO_BENCH = { workspace: 'default', project: 'bench' };

/**
 * O bench abre sessões reais do OpenCode e o plugin do ai-memory grava cada uma
 * no projeto do `.ai-memory.toml` mais próximo do cwd. Sem isolamento, dezenas
 * de sessões de medição entram no histórico real do projeto (foi o que
 * aconteceu na bateria 9x5: ~55 sessões em `pessoal/caminhar`).
 *
 * O bench só roda numa cópia cujo marcador declara `default/bench`. Fail-fast
 * antes de qualquer spawn: uma cópia recém-criada, ainda com o marcador do
 * projeto, não pode voltar a poluir o histórico. O marcador precisa estar
 * COMMITADO na cópia — os runners restauram arquivo rastreado com
 * `git checkout --`, e um marcador apenas modificado voltaria ao valor antigo.
 */
export async function exigirMarcadorDeBench(raiz) {
  const arquivo = path.join(raiz, '.ai-memory.toml');
  let texto;
  try {
    texto = await readFile(arquivo, 'utf8');
  } catch {
    throw new Error(
      `Bench sem marcador isolado: ${arquivo} não existe. Rode numa cópia com ` +
      `workspace = "${PROJETO_BENCH.workspace}" e project = "${PROJETO_BENCH.project}" ` +
      '(ver scripts/bench/orchestrator/LEIA-ME.md, "Isolamento da memória").'
    );
  }

  const valor = (chave) => {
    const achado = new RegExp(`^\\s*${chave}\\s*=\\s*"([^"]*)"`, 'm').exec(texto);
    return achado?.[1];
  };
  const workspace = valor('workspace');
  const project = valor('project');
  if (workspace !== PROJETO_BENCH.workspace || project !== PROJETO_BENCH.project) {
    throw new Error(
      `Bench apontando para ${workspace ?? '?'}/${project ?? '?'}: as sessões cairiam no ` +
      'histórico desse projeto. Ajuste ' + `${arquivo} para workspace = "${PROJETO_BENCH.workspace}" ` +
      `e project = "${PROJETO_BENCH.project}", e commite o marcador na cópia. ` +
      'Ver scripts/bench/orchestrator/LEIA-ME.md, "Isolamento da memória".'
    );
  }
}

/** Configs de projeto que o OpenCode lê na raiz do cwd (a cópia do bench). */
const CONFIGS_DO_PROJETO = ['opencode.jsonc', 'opencode.json'];

/**
 * Converte JSONC (comentários e vírgula final fora de strings) em objeto JS.
 * Autocontido em `scripts/bench/` porque fixtures de teste copiam apenas `scripts/bench/`.
 */
export function parseJsoncBench(texto) {
  let saida = '';
  let i = 0;
  let emString = false;
  const entrada = String(texto);

  while (i < entrada.length) {
    const c = entrada[i];
    const prox = entrada[i + 1];

    if (emString) {
      saida += c;
      if (c === '\\') {
        saida += entrada[i + 1] ?? '';
        i += 2;
        continue;
      }
      if (c === '"') emString = false;
      i += 1;
      continue;
    }

    if (c === '"') {
      emString = true;
      saida += c;
      i += 1;
      continue;
    }
    if (c === '/' && prox === '/') {
      while (i < entrada.length && entrada[i] !== '\n') i += 1;
      continue;
    }
    if (c === '/' && prox === '*') {
      i += 2;
      while (i < entrada.length && !(entrada[i] === '*' && entrada[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    saida += c;
    i += 1;
  }

  return JSON.parse(saida.replace(/,(\s*[}\]])/g, '$1'));
}

/**
 * O isolamento do marcador impede sujar o histórico real, mas não impede o
 * contrário: o projeto `default/bench` acumula as páginas de sessão de **quem já
 * rodou a tarefa**, e uma `memory_query` as devolve. Em 13/11/2026 o longcat
 * consultou a memória antes de abrir o código e recebeu títulos de execuções
 * anteriores da mesma auditoria — o `conferir.js` não vê isso, porque ele só
 * olha tool cujo caminho toque `scripts/bench/`. Além do MCP `ai-memory` desligado
 * no `opencode.jsonc`, o bloco `permission.bash` também bloqueia o binário CLI
 * `ai-memory` (que permitiu o bypass via shell em 24/12/2026).
 */
export async function exigirMemoriaDesligada(raiz) {
  let texto = null;
  let arquivo = null;
  for (const nome of CONFIGS_DO_PROJETO) {
    const candidato = path.join(raiz, nome);
    try {
      texto = await readFile(candidato, 'utf8');
      arquivo = candidato;
      break;
    } catch {
      // tenta o próximo
    }
  }
  if (!texto) {
    throw new Error(
      `Bench sem ${CONFIGS_DO_PROJETO.join('/')} na raiz (${raiz}): sem desligar o MCP ` +
      '"ai-memory", os modelos leem as respostas das execuções anteriores. ' +
      'Ver scripts/bench/orchestrator/LEIA-ME.md, "Isolamento da memória".'
    );
  }

  let parsed;
  try {
    parsed = parseJsoncBench(texto);
  } catch (erro) {
    throw new Error(
      `Bench com ${path.basename(arquivo)} inválido (${erro.message}).`,
      { cause: erro }
    );
  }

  // Aceita a entrada dentro de "mcp.servers" com `"disabled": true`; comentário
  // antes da entrada não conta, porque o parser lê o objeto real.
  if (parsed?.mcp?.servers?.['ai-memory']?.disabled !== true) {
    throw new Error(
      `Bench com a memória legível: ${arquivo} não desliga o MCP "ai-memory". O projeto ` +
      `${PROJETO_BENCH.workspace}/${PROJETO_BENCH.project} guarda as páginas de sessão das ` +
      'execuções anteriores, com o título da própria tarefa, e `memory_query` as devolve — ' +
      'a medição deixa de ser do modelo. Acrescente em "mcp.servers" da cópia: ' +
      '"ai-memory": { "type": "remote", "url": "http://127.0.0.1:49374/mcp", "oauth": false, ' +
      '"disabled": true } e commite o arquivo. Ver scripts/bench/orchestrator/LEIA-ME.md, ' +
      '"Isolamento da memória".'
    );
  }

  const bashPerm = parsed?.permission?.bash;
  const temDenyBash = Boolean(
    bashPerm &&
    typeof bashPerm === 'object' &&
    !Array.isArray(bashPerm) &&
    bashPerm['ai-memory'] === 'deny' &&
    bashPerm['ai-memory *'] === 'deny'
  );
  if (!temDenyBash) {
    throw new Error(
      `Bench com CLI ai-memory liberado no shell: ${arquivo} precisa declarar ` +
      '"ai-memory": "deny" e "ai-memory *": "deny" no final de permission.bash. ' +
      'Ver scripts/bench/orchestrator/LEIA-ME.md, "Isolamento da memória".'
    );
  }

  const keys = Object.keys(bashPerm);
  const wildcardIdx = keys.indexOf('*');
  if (
    wildcardIdx >= 0 &&
    (keys.indexOf('ai-memory') < wildcardIdx || keys.indexOf('ai-memory *') < wildcardIdx)
  ) {
    throw new Error(
      `Bench com precedência incorreta em ${arquivo}: em permission.bash a última regra vence, ` +
      'então "ai-memory": "deny" e "ai-memory *": "deny" devem aparecer DEPOIS de "*".'
    );
  }
}

/** Guarda única chamada pelos dois runners antes de qualquer spawn. */
export async function exigirIsolamentoDeBench(raiz) {
  await exigirMarcadorDeBench(raiz);
  await exigirMemoriaDesligada(raiz);
}

/**
 * `stdio[0] = 'ignore'` não é detalhe: com 'pipe' o filho herda um stdin que
 * ninguém escreve nem fecha, e o `opencode run` trava lendo stdin antes de abrir
 * a sessão (medido em 19/10/2026: zero bytes, nenhum processo, nenhum erro).
 */
export const STDIO = ['ignore', 'pipe', 'pipe'];

/** Executa um comando e devolve { codigo, stdout, stderr }. */
export function executar(raiz, comando, args, opcoes = {}) {
  return new Promise((resolve, reject) => {
    const filho = spawn(comando, args, { cwd: raiz, stdio: STDIO, env: process.env, ...opcoes });
    let stdout = '';
    let stderr = '';
    filho.stdout?.on('data', (d) => { stdout += d; });
    filho.stderr?.on('data', (d) => { stderr += d; });
    filho.on('error', reject);
    filho.on('close', (codigo) => resolve({ codigo, stdout, stderr }));
  });
}

/** Lê `--timeout-min` dos dois runners: número positivo, fração aceita. */
export function lerTimeoutMin(valor, flag = '--timeout-min') {
  if (!/^\d+(?:\.\d+)?$/.test(valor ?? '') || !(Number.parseFloat(valor) > 0)) {
    throw new Error(`${flag} exige um número > 0 (minutos; aceita fração, ex.: 0.05)`);
  }
  return Number.parseFloat(valor);
}

/** Converte minutos para milissegundos inteiros (`setTimeout` não aceita fração). */
export function timeoutEmMs(timeoutMin) {
  return Math.round(timeoutMin * 60 * 1000);
}

/** Extrai o sessionID de uma linha de evento do `opencode run`. */
export function sessionIdDaLinha(linha) {
  try {
    const evento = JSON.parse(linha);
    return evento && typeof evento.sessionID === 'string' ? evento.sessionID : null;
  } catch {
    return null;
  }
}

/**
 * Executa uma sessão do bench, escrevendo a saída em STREAMING.
 *
 * Streaming importa: uma execução morta no meio (ou por timeout) precisa deixar
 * evidência do que deu certo até ali. `excedeu`, `interrompido` e `sessionID`
 * sobem no retorno para o `.meta.json` — sem eles, um timeout ou um Ctrl+C vira
 * uma execução "normal" e o turno 2 não tem sessão para continuar.
 *
 * `signal` é opcional: quando aborta, a sessão recebe SIGTERM (SIGKILL depois de
 * 5 s) e o retorno vem com `interrompido: true`; o runner restaura a árvore no
 * `finally` e preserva a saída parcial.
 */
export function executarSessao(raiz, args, arqSaida, timeoutMs, { signal } = {}) {
  return new Promise((resolve, reject) => {
    const fluxo = createWriteStream(arqSaida, { encoding: 'utf8' });
    const filho = spawn('opencode', args, { cwd: raiz, stdio: STDIO, env: process.env });
    let stderr = '';
    let sessionID = null;
    let stdoutParcial = '';
    let excedeu = false;
    let interrompido = false;
    let encerrado = false;

    const matar = () => {
      filho.kill('SIGTERM');
      // Se o processo ignorar o TERM, não deixa o bench pendurado.
      setTimeout(() => filho.kill('SIGKILL'), 5000).unref();
    };
    const aoAbortar = () => {
      if (encerrado) return;
      interrompido = true;
      matar();
    };
    const finalizar = () => {
      encerrado = true;
      clearTimeout(temporizador);
      signal?.removeEventListener('abort', aoAbortar);
    };

    filho.stdout.on('data', (d) => {
      fluxo.write(d);
      if (sessionID) return;
      stdoutParcial += d;
      for (const linha of stdoutParcial.split('\n')) {
        const achado = sessionIdDaLinha(linha);
        if (achado) {
          sessionID = achado;
          stdoutParcial = '';
          break;
        }
      }
      // O sessionID abre a sessão; se não veio nos primeiros 64 KB, não veio.
      if (!sessionID && stdoutParcial.length > 64 * 1024) stdoutParcial = '';
    });
    filho.stderr.on('data', (d) => { stderr += d; });

    const temporizador = setTimeout(() => {
      excedeu = true;
      matar();
    }, timeoutMs);

    signal?.addEventListener('abort', aoAbortar, { once: true });

    filho.on('error', (erro) => {
      finalizar();
      fluxo.end();
      reject(erro);
    });
    filho.on('close', (codigo) => {
      finalizar();
      fluxo.end(() => resolve({ codigo, sessionID, stderr, excedeu, interrompido }));
    });
  });
}

/** Catálogo de modelos do host: um id fora do catálogo falha em silêncio no spawn. */
export async function catalogo(raiz) {
  const { codigo, stdout } = await executar(raiz, 'opencode', ['models']);
  if (codigo !== 0) return null;
  return new Set(stdout.split('\n').map((l) => l.trim()).filter((l) => l.includes('/')));
}

/** Representação curta dos argumentos (meta e dry-run) sem despejar o prompt inteiro. */
export function resumirArgs(args) {
  return args.map((a) => (a.length > 40 ? `<prompt ${a.length} chars>` : a)).join(' ');
}

/** Marca o que já existe (pulado, como antes) sem tocar no disco. */
export async function classificarExistencia(jobs, sobrescrever) {
  for (const job of jobs) {
    job.existe = await access(job.arqSaida, constants.F_OK).then(() => true, () => false);
    job.pular = job.existe && !sobrescrever;
  }
}
