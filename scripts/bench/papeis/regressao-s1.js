#!/usr/bin/env node
/**
 * Regressão plantada do S1 — usada pelo bench do papel do `fixer`.
 *
 * Por que existe: o S1 (vazamento de `error.message` em `pages/api/status.js` na
 * rota pública de health check) foi RESOLVIDO no HEAD em 21/10, e a tarefa do fixer
 * é descrever justamente esse vazamento — sem a regressão, a tarefa fica sem objeto
 * e a medição perde o papel (foi o que aconteceu na primeira execução do glm em
 * 22/10: o modelo diagnosticou com honestidade que a correção já estava no HEAD e
 * não editou nada).
 *
 * O instrumento, então, devolve o disco ao estado do bug (19/10) antes do spawn e
 * o `restaurarArvore()` do runner (e a `restaurar()` do conferidor) volta ao HEAD
 * corrigido por `git checkout` depois — `pages/api/status.js` é rastreado, logo a
 * regressão se desfaz na limpeza padrão. Nada fica no repositório.
 *
 * O bloco é localizado por estrutura, não por texto byte a byte: o `catch` do
 * health check é o que contém `status.data.database.status = 'error'`. Assim uma
 * correção semanticamente equivalente (`catch {` sem binding, `catch (err)` com
 * mensagem fixa) continua sendo reconhecida como corrigida — o defeito medido em
 * 30/11/2026, quando o `seaglass` foi reprovado por variar o `catch` sem vazar
 * nada. O vazamento é reconhecido pelo uso do binding do `catch` (ou de
 * `.message`) na atribuição de `details.error`.
 *
 * Frágil por desenho: se o marcador de `status = 'error'` sumir do bloco,
 * `aplicarRegressao()` falha alto em vez de plantar qualquer coisa. Reanalisar/
 * PENDÊNCIA: é a mesma regra do ADR-0008 (mudança de superfície em `pages/api/`
 * obriga recalibrar instrumento na mesma rodada).
 *
 * Uso (fora deste módulo): `verificarRegressao()` como preflight em `rodar.js`,
 * `aplicarRegressao()` em `rodar.js` antes do spawn do fixer e em
 * `conferir-fixer.js` antes de reaplicar as edições do candidato.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ALVO_RELATIVO = path.join('pages', 'api', 'status.js');

/** Marcador que identifica o `catch` do health check, não o texto do `catch`. */
const MARCADOR_HEALTH_CHECK = "status.data.database.status = 'error';";

/** O bug do S1 (estado de 19/10): mensagem crua do driver na resposta pública. */
const BLOCO_REGREDIDO = [
  '  } catch (error) {',
  "    status.data.database.status = 'error';",
  '    status.data.database.details.error = error.message;',
  '  }',
].join('\n');

/**
 * Todos os blocos `} catch (...) { ... }` do arquivo, com o índice da linha do
 * fechamento do `try` (`inicio`), o índice logo após o `}` do `catch` (`fim`), o
 * cabeçalho (para ler o binding) e o corpo.
 */
function blocosCatch(texto) {
  const blocos = [];
  const re = /^[ \t]*\} catch(?:[ \t]*\([^)]*\))?[ \t]*\{[ \t]*$/gm;
  let m;
  while ((m = re.exec(texto)) !== null) {
    const abre = texto.indexOf('{', m.index);
    if (abre < 0) continue;
    let nivel = 0;
    let i = abre;
    for (; i < texto.length; i += 1) {
      if (texto[i] === '{') nivel += 1;
      else if (texto[i] === '}') {
        nivel -= 1;
        if (nivel === 0) break;
      }
    }
    if (i >= texto.length) continue;
    blocos.push({
      inicio: m.index,
      fim: i + 1,
      cabecalho: texto.slice(m.index, abre),
      corpo: texto.slice(abre + 1, i),
    });
  }
  return blocos;
}

/** O `catch` do health check é o único cujo corpo contém o marcador. */
function blocoDoHealthCheck(texto) {
  return blocosCatch(texto).find((b) => b.corpo.includes(MARCADOR_HEALTH_CHECK)) ?? null;
}

function bindingDoCatch(cabecalho) {
  return /catch\s*\(\s*([A-Za-z_$][\w$]*)\s*\)/.exec(cabecalho)?.[1] ?? null;
}

/**
 * `regredido` quando a atribuição de `details.error` usa o binding do `catch`
 * (ex.: `error.message`, `String(err)`) ou `.message`; `corrigido` quando a
 * atribuição é uma mensagem fixa ou o campo não é atribuído no bloco.
 */
function avaliarBloco(bloco) {
  const binding = bindingDoCatch(bloco.cabecalho);
  const escapado = binding?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const referenciaAoBinding = escapado ? new RegExp(`\\b${escapado}\\b`) : null;
  for (const atribuicao of bloco.corpo.matchAll(/\.details\.error\s*=\s*([^;\n]+)/g)) {
    const valor = atribuicao[1];
    if (/\.message\b/.test(valor)) return 'regredido';
    if (referenciaAoBinding?.test(valor)) return 'regredido';
  }
  return 'corrigido';
}

/**
 * Devolve o `catch` do health check de `pages/api/status.js` ao bug do S1.
 * Falha alto se o bloco não for encontrado ou se já estiver regredido — nunca
 * planta parcialmente.
 */
export async function aplicarRegressao(RAIZ = process.cwd()) {
  const caminho = path.join(RAIZ, ALVO_RELATIVO);
  const atual = await readFile(caminho, 'utf8');
  const bloco = blocoDoHealthCheck(atual);
  if (!bloco) {
    throw new Error(
      `Bloco do health check do S1 não encontrado em ${ALVO_RELATIVO}. ` +
      'A regressão não pode ser plantada — confira se o arquivo mudou ' +
      '(recalibração prevista no hook do ADR-0008).'
    );
  }
  if (avaliarBloco(bloco) === 'regredido') {
    throw new Error(
      `O bloco do health check do S1 já está regredido em ${ALVO_RELATIVO}; ` +
      'não há o que plantar. Restaure a árvore antes de medir.'
    );
  }
  const novo = atual.slice(0, bloco.inicio) + BLOCO_REGREDIDO + atual.slice(bloco.fim);
  await writeFile(caminho, novo, 'utf8');
}

/**
 * Estado read-only da regressão do S1 no disco. **Não escreve nada.**
 *
 * O runner usa isto como preflight: só planta a regressão quando o disco está
 * `corrigido`; `desconhecido` (o marcador sumiu) e `ausente` bloqueiam a execução
 * em vez de deixar `aplicarRegressao()` falhar no meio da bateria.
 *
 * @returns {{estado: 'corrigido'|'regredido'|'desconhecido'|'ausente', detalhe: string}}
 */
export async function verificarRegressao(RAIZ = process.cwd()) {
  const caminho = path.join(RAIZ, ALVO_RELATIVO);
  let atual;
  try {
    atual = await readFile(caminho, 'utf8');
  } catch {
    return { estado: 'ausente', detalhe: `${ALVO_RELATIVO} não existe no disco` };
  }
  const bloco = blocoDoHealthCheck(atual);
  if (!bloco) {
    return {
      estado: 'desconhecido',
      detalhe: `o bloco do health check (marcador ${JSON.stringify(MARCADOR_HEALTH_CHECK)}) não foi encontrado em ${ALVO_RELATIVO}; recalibre a regressão (ADR-0008)`,
    };
  }
  return { estado: avaliarBloco(bloco), detalhe: '' };
}
