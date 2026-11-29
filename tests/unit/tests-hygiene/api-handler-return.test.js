/** @jest-environment node */
/**
 * Higiene dos handlers de API (Pages Router / runtime Node.js do Next.js).
 *
 * Por que este teste existe:
 * - No runtime real do Next.js (`api-resolver.js`), `res.json()` e `res.send()`
 *   retornam `undefined`, mas `res.end()` (via `ServerResponse.prototype.end`),
 *   `res.write()` e `res.redirect()` retornam o próprio objeto `res` (`typeof === 'object'`)
 *   ou booleano — o que dispara o aviso em `npm run dev`:
 *   "API handler should not return a value, received object."
 * - Nos testes com `node-mocks-http` (`createMocks()`), `res.status().end()` retorna
 *   `undefined`, mascarando o bug até o servidor dev rodar de verdade.
 * - Esta guarda estática impede qualquer `return res...end(...)`, `return res...write(...)`
 *   ou `return res...redirect(...)` em `pages/api/`, `lib/api/` e `lib/auth/`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from '@jest/globals';

function listJsFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listJsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files.sort();
}

function stripCommentsPreservingLines(source) {
  return source.replace(
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (match, literal) => (literal ? literal : match.replace(/[^\n]/g, ' '))
  );
}

const FORBIDDEN_RETURN_RE = /\breturn\s+res(?:\s*\.\s*(?:status|setHeader|removeHeader|type|contentType)\s*\([^)]*\))*\s*\.\s*(?:end|write|redirect)\s*\(/g;

describe('Higiene de API handlers — proibido retornar valor de res.end/write/redirect', () => {
  it('não permite "return res...end/write/redirect" em pages/api/, lib/api/ e lib/auth/', () => {
    const root = process.cwd();
    const targetDirs = ['pages/api', 'lib/api', 'lib/auth'].map((rel) => path.join(root, rel));
    const files = targetDirs.flatMap((dir) => listJsFiles(dir));

    expect(files.length).toBeGreaterThan(0);

    const violations = [];
    for (const filePath of files) {
      const source = fs.readFileSync(filePath, 'utf8');
      const stripped = stripCommentsPreservingLines(source);
      FORBIDDEN_RETURN_RE.lastIndex = 0;

      let match;
      while ((match = FORBIDDEN_RETURN_RE.exec(stripped)) !== null) {
        const lineNumber = stripped.slice(0, match.index).split('\n').length;
        const relPath = path.relative(root, filePath);
        violations.push(`${relPath}:${lineNumber}: ${match[0].replace(/\s+/g, ' ').trim()}`);
      }
    }

    expect(violations).toEqual([]);
  });
});
