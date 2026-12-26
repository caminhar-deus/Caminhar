/**
 * Detecção compartilhada de chamada real de memória do ai-memory.
 *
 * Módulo puro (sem I/O, sem `import.meta`) para uso pelo bench do orchestrator
 * (`conferencia.js`) e pelo detector de contaminação dos papéis (`contaminacao.js`).
 *
 * Critério de "chamada real": tool `memory_*` direta, ou `tools["ai-memory"].memory_*`
 * em `execute` (`entrada.code`), ou invocação do binário `ai-memory` em posição de
 * comando (`entrada.command`). Sondagens como `search({query:"memory_query"})` ou
 * `skill id=ai-memory-retrieval` NÃO contam.
 *
 * Limitação (por desenho): alias (`const m = tools["ai-memory"]; m.memory_query(...)`)
 * e desestruturação NÃO são detectados — alargar reintroduziria falso positivo.
 */

// tools["ai-memory"].memory_* (ponto) ou tools["ai-memory"]["memory_*"] (colchetes no método),
// com aspas simples/duplas e `?.` opcional entre `]` e o método.
export const REGEX_MEMORIA_CODE = /tools\s*\[\s*["']ai-memory["']\s*\]\s*(?:\?\.\s*(?:memory_[A-Za-z0-9_]+|\[\s*["']memory_[A-Za-z0-9_]+["']\s*\])|\.\s*memory_[A-Za-z0-9_]+|\[\s*["']memory_[A-Za-z0-9_]+["']\s*\])/;

// Invocação do binário ai-memory em posição de comando: início ou após &&, ;, |,
// com caminho opcional antes do nome.
export const REGEX_MEMORIA_CMD = /(?:^|&&|;|\|)\s*(?:[^\s;|&]*\/)?ai-memory(?:\s|$)/m;

/** Leitura da página (`memory_read_page` / `read-page`) em tool direta, execute ou CLI. */
export function ehReadPage(nome, code, command) {
  if (nome === 'memory_read_page') return true;
  const readCode = /tools\s*\[\s*["']ai-memory["']\s*\]\s*(?:\?\.\s*(?:memory_read_page\b|\[\s*["']memory_read_page["']\s*\])|\.\s*memory_read_page\b|\[\s*["']memory_read_page["']\s*\])/;
  if (readCode.test(code)) return true;
  if (/(?:^|&&|;|\|)\s*(?:[^\s;|&]*\/)?ai-memory\s+.*\bmemory_read_page\b/m.test(command)) return true;
  if (/(?:^|&&|;|\|)\s*(?:[^\s;|&]*\/)?ai-memory\s+read[-_]page\b/m.test(command)) return true;
  return false;
}

/**
 * Predicado de chamada real de memória (critério `consultou`).
 * Qualquer chamada real conta — inclusive `ai-memory --help/--version` em comando
 * (coerente com o isolamento da cópia de bench).
 */
export function ehChamadaMemoria(nome, entrada = {}) {
  const dados = entrada ?? {};
  const code = typeof dados.code === 'string' ? dados.code : '';
  const command = typeof dados.command === 'string' ? dados.command : '';
  return (typeof nome === 'string' && nome.startsWith('memory_'))
    || REGEX_MEMORIA_CODE.test(code)
    || REGEX_MEMORIA_CMD.test(command);
}
