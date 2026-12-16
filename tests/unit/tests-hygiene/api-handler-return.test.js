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

function maskCommentsAndLiteralsPreservingLines(source) {
  let out = '';
  let i = 0;
  let prevNonWs = '';

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') {
        out += ' ';
        i += 1;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        out += source[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      if (i < source.length) {
        out += '  ';
        i += 2;
      }
      continue;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      out += ' ';
      i += 1;
      while (i < source.length) {
        if (source[i] === '\\') {
          out += source[i + 1] === '\n' ? ' \n' : '  ';
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          out += ' ';
          i += 1;
          break;
        }
        out += source[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      prevNonWs = quote;
      continue;
    }

    if (ch === '/' && /[=(:,!&|?;{}[\n]/.test(prevNonWs || '(')) {
      out += ' ';
      i += 1;
      let inCharClass = false;
      while (i < source.length && source[i] !== '\n') {
        if (source[i] === '\\') {
          out += '  ';
          i += 2;
          continue;
        }
        if (source[i] === '[') inCharClass = true;
        else if (source[i] === ']') inCharClass = false;
        else if (source[i] === '/' && !inCharClass) {
          out += ' ';
          i += 1;
          break;
        }
        out += ' ';
        i += 1;
      }
      prevNonWs = '/';
      continue;
    }

    out += ch;
    if (!/\s/.test(ch)) prevNonWs = ch;
    i += 1;
  }

  return out;
}

function findUnawaitedAsyncReturnsInTry(source) {
  const clean = maskCommentsAndLiteralsPreservingLines(source);
  const asyncFns = new Set();

  for (const match of clean.matchAll(/(?:^|[\s;{}()])async\s+function\s+([A-Za-z_$][\w$]*)\s*\(/g)) {
    asyncFns.add(match[1]);
  }
  for (const match of clean.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:withAuth\s*\(\s*)?async\b/g)) {
    asyncFns.add(match[1]);
  }

  if (asyncFns.size === 0) return [];

  const stack = [];
  let tryDepth = 0;
  const violations = [];

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (ch === '{') {
      const before = clean.slice(Math.max(0, i - 80), i);
      const isTry = /\btry\s*$/.test(before);
      const isFn = /=>\s*$/.test(before) || /\bfunction(?:\s+[A-Za-z_$][\w$]*)?\s*\([^)]*\)\s*$/.test(before);
      if (isTry) {
        stack.push({ kind: 'try' });
        tryDepth += 1;
      } else if (isFn) {
        stack.push({ kind: 'fn', savedTryDepth: tryDepth });
        tryDepth = 0;
      } else {
        stack.push({ kind: 'block' });
      }
      continue;
    }

    if (ch === '}') {
      const top = stack.pop();
      if (top?.kind === 'try') tryDepth = Math.max(0, tryDepth - 1);
      else if (top?.kind === 'fn') tryDepth = top.savedTryDepth;
      continue;
    }

    if (
      tryDepth > 0
      && clean.startsWith('return', i)
      && (i === 0 || !/[\w$.]/.test(clean[i - 1]))
      && !/[\w$]/.test(clean[i + 6] || '')
    ) {
      const tail = clean.slice(i + 6);
      const callMatch = /^\s+(?!await\b)([A-Za-z_$][\w$]*)\s*\(/.exec(tail);
      if (callMatch && asyncFns.has(callMatch[1])) {
        const lineNumber = clean.slice(0, i).split('\n').length;
        violations.push({ line: lineNumber, fn: callMatch[1] });
      }
    }
  }

  return violations;
}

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

  it('proíbe "return <asyncFn>(...)" sem await dentro de try/catch em pages/api/, lib/api/ e lib/auth/', () => {
    const root = process.cwd();
    const targetDirs = ['pages/api', 'lib/api', 'lib/auth'].map((rel) => path.join(root, rel));
    const files = targetDirs.flatMap((dir) => listJsFiles(dir));

    expect(files.length).toBeGreaterThan(0);

    const violations = [];
    for (const filePath of files) {
      const source = fs.readFileSync(filePath, 'utf8');
      const relPath = path.relative(root, filePath);
      for (const issue of findUnawaitedAsyncReturnsInTry(source)) {
        violations.push(`${relPath}:${issue.line}: return ${issue.fn}(...) sem await dentro de try`);
      }
    }

    expect(violations).toEqual([]);

    // Sanidade do detector (OC-36: regressão equivalente à de pages/api/products.js pré-fd200596)
    expect(
      findUnawaitedAsyncReturnsInTry([
        'async function handleGet(req, res) { return res.status(200).json({ ok: true }); }',
        'export default async function handler(req, res) {',
        '  try {',
        '    switch (req.method) {',
        '      case "GET": return handleGet(req, res);',
        '    }',
        '  } catch (err) { return res.status(500).json({}); }',
        '}',
      ].join('\n'))
    ).toEqual([{ line: 5, fn: 'handleGet' }]);

    expect(
      findUnawaitedAsyncReturnsInTry([
        'async function handleGet(req, res) { return res.status(200).json({ ok: true }); }',
        'export default async function handler(req, res) {',
        '  try {',
        '    switch (req.method) {',
        '      case "GET": return await handleGet(req, res);',
        '    }',
        '  } catch (err) { return res.status(500).json({}); }',
        '}',
      ].join('\n'))
    ).toEqual([]);

    expect(
      findUnawaitedAsyncReturnsInTry([
        'async function handleGet(req, res) { return res.status(200).json({ ok: true }); }',
        'export default async function handler(req, res) {',
        '  switch (req.method) {',
        '    case "GET": return handleGet(req, res);',
        '  }',
        '}',
      ].join('\n'))
    ).toEqual([]);
  });
});
