import { jest, describe, it, expect } from '@jest/globals';
import { readFileSync, readdirSync } from 'fs';
import path from 'path';

// validate-schema.js chama loadEnv() no top-level — mockado para o import
// não tocar no ambiente real
jest.mock('../../../scripts/utils/load-env.js', () => ({
  loadEnv: jest.fn(),
  getPool: jest.fn(),
  closePool: jest.fn(),
}));

import { tableSchemas } from '../../../lib/crud/crud.js';
import { PUBLIC_SELECT_FIELDS } from '../../../lib/domain/shared-pagination.js';
import { EXPECTED_SCHEMA } from '../../../scripts/validate-schema.js';

const schemasDir = path.resolve(__dirname, '../../../scripts/schemas');

// Fonte da verdade da NOMENCLATURA da coluna de publicação por tabela.
// Divergência histórica entre tabelas (documentada em docs/PROJECT_data.md):
// qualquer mudança aqui exige migration + ripple em domínio/API/UI — nunca
// mudar uma fonte isoladamente.
const PUBLISHED_COLUMN = {
  posts: 'published',
  musicas: 'published',
  videos: 'published',
  products: 'published',
  dicas: 'published',
};

function columnsFromJson(table) {
  const schema = JSON.parse(readFileSync(path.join(schemasDir, `${table}.json`), 'utf-8'));
  return schema.columns.map((col) => col.name);
}

/**
 * Lista arquivos `.js` recursivamente a partir de um diretório relativo à raiz do repo.
 * @param {string} relDir
 * @returns {string[]}
 */
function listJsFiles(relDir) {
  const absDir = path.resolve(__dirname, '../../../', relDir);
  const results = [];
  for (const entry of readdirSync(absDir, { withFileTypes: true })) {
    const relPath = `${relDir}/${entry.name}`;
    if (entry.isDirectory()) {
      results.push(...listJsFiles(relPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(relPath);
    }
  }
  return results.sort();
}

/**
 * Extrai o conteúdo interno de cláusulas `FILTER (WHERE ...)` balanceando parênteses.
 * @param {string} sql
 * @returns {string[]}
 */
function extractFilterWhereClauses(sql) {
  const clauses = [];
  for (const match of sql.matchAll(/\bFILTER\s*\(\s*WHERE\s+/gi)) {
    const openIdx = sql.indexOf('(', match.index);
    let depth = 0;
    let closeIdx = -1;
    for (let i = openIdx; i < sql.length; i += 1) {
      if (sql[i] === '(') depth += 1;
      else if (sql[i] === ')') {
        depth -= 1;
        if (depth === 0) {
          closeIdx = i;
          break;
        }
      }
    }
    if (closeIdx > openIdx) {
      const innerStart = match.index + match[0].length;
      clauses.push(sql.slice(innerStart, closeIdx));
    }
  }
  return clauses;
}

/**
 * Valida comandos `INSERT`/`UPDATE` (e opcionalmente `DELETE`/`RETURNING`) contra `EXPECTED_SCHEMA`.
 * @param {string} relPath
 * @param {string} source
 * @param {{ checkDeleteAndReturning?: boolean }} [options]
 * @returns {number} quantidade de comandos inspecionados
 */
function assertSqlStatementsMatchSchema(relPath, source, { checkDeleteAndReturning = false } = {}) {
  let inspected = 0;

  for (const match of source.matchAll(/\bINSERT\s+INTO\s+([a-z_][a-z0-9_]*)\s*\(([^)]+)\)/gi)) {
    const table = match[1];
    expect({ relPath, table, hasExpectedSchema: Boolean(EXPECTED_SCHEMA[table]) })
      .toEqual({ relPath, table, hasExpectedSchema: true });
    inspected += 1;
    const columns = match[2].split(',').map((col) => col.trim()).filter(Boolean);
    for (const column of columns) {
      expect({ relPath, table, column, valid: EXPECTED_SCHEMA[table].includes(column) })
        .toEqual({ relPath, table, column, valid: true });
    }
  }

  for (const match of source.matchAll(/\bUPDATE\s+([a-z_][a-z0-9_]*)\s+SET\s+([\s\S]*?)\s+WHERE\b([^\n`'"]*)/gi)) {
    const table = match[1];
    expect({ relPath, table, hasExpectedSchema: Boolean(EXPECTED_SCHEMA[table]) })
      .toEqual({ relPath, table, hasExpectedSchema: true });
    inspected += 1;
    let setClause = match[2];
    while (/\([^()]*\)/.test(setClause)) {
      setClause = setClause.replace(/\([^()]*\)/g, '');
    }
    const assignments = setClause.split(',').map((part) => part.trim()).filter(Boolean);
    for (const assignment of assignments) {
      const column = assignment.split(/\s*=\s*/)[0].trim();
      expect({ relPath, table, column, valid: EXPECTED_SCHEMA[table].includes(column) })
        .toEqual({ relPath, table, column, valid: true });
    }

    if (checkDeleteAndReturning && match[3]) {
      const returningMatch = match[3].match(/\bRETURNING\s+([a-z0-9_,\s*]+)/i);
      if (returningMatch) {
        const retCols = returningMatch[1]
          .split(',')
          .map((col) => col.trim())
          .filter((col) => Boolean(col) && col !== '*');
        for (const column of retCols) {
          expect({ relPath, table, column, source: 'RETURNING', valid: EXPECTED_SCHEMA[table].includes(column) })
            .toEqual({ relPath, table, column, source: 'RETURNING', valid: true });
        }
      }
    }
  }

  if (checkDeleteAndReturning) {
    for (const match of source.matchAll(/\bDELETE\s+FROM\s+([a-z_][a-z0-9_]*)\b/gi)) {
      const table = match[1];
      expect({ relPath, table, source: 'DELETE', hasExpectedSchema: Boolean(EXPECTED_SCHEMA[table]) })
        .toEqual({ relPath, table, source: 'DELETE', hasExpectedSchema: true });
      inspected += 1;
    }
  }

  return inspected;
}

describe('Consistência das fontes de schema (JSONs × tableSchemas × PUBLIC_SELECT_FIELDS × EXPECTED_SCHEMA)', () => {
  const contentTables = ['posts', 'musicas', 'videos', 'products', 'dicas'];

  it('a coluna de publicação é a mesma em TODAS as fontes, por tabela', () => {
    for (const table of contentTables) {
      const expected = PUBLISHED_COLUMN[table];

      // 1. Schema JSON (fonte da criação via migration 000 / init-table)
      if (['posts', 'musicas', 'videos', 'dicas'].includes(table)) {
        expect(columnsFromJson(table)).toContain(expected);
      }

      // 2. tableSchemas do crud.js (filtro de campos das APIs)
      expect(tableSchemas[table]).toContain(expected);

      // 3. EXPECTED_SCHEMA do validate-schema.js (diagnóstico do banco)
      expect(EXPECTED_SCHEMA[table]).toContain(expected);
    }
  });

  it('PUBLIC_SELECT_FIELDS (quando a tabela o usa) declara a MESMA coluna de publicação', () => {
    // posts, musicas e videos usam o paginate; products/dicas têm SQL próprio
    // e NÃO devem ter entrada no mapa (duplicidade morta)
    expect(Object.keys(PUBLIC_SELECT_FIELDS).sort()).toEqual(['musicas', 'posts', 'videos']);

    for (const table of Object.keys(PUBLIC_SELECT_FIELDS)) {
      const fields = PUBLIC_SELECT_FIELDS[table].split(',').map((f) => f.trim());
      expect(fields).toContain(PUBLISHED_COLUMN[table]);
    }
  });

  it('tableSchemas e EXPECTED_SCHEMA não divergem em nenhuma coluna (drift zero)', () => {
    // Exceção DOCUMENTADA: `views` (posts) existe no banco e no EXPECTED_SCHEMA,
    // mas é excluída de tableSchemas DE PROPÓSITO — é incrementada por query
    // dedicada (contador de visualizações) e nunca deve entrar por payload CRUD.
    const KNOWN_VALIDATE_ONLY = { posts: ['views'] };

    for (const table of contentTables) {
      const crud = new Set(tableSchemas[table]);
      const validate = new Set(EXPECTED_SCHEMA[table]);
      const known = KNOWN_VALIDATE_ONLY[table] || [];

      const onlyInCrud = [...crud].filter((col) => !validate.has(col));
      const onlyInValidate = [...validate].filter((col) => !crud.has(col) && !known.includes(col));

      // qualquer diferença além da exceção documentada é drift e deve falhar aqui
      expect({ table, onlyInCrud, onlyInValidate }).toEqual({
        table,
        onlyInCrud: [],
        onlyInValidate: [],
      });
    }
  });

  it('schemas JSON declaram `position` em posts/musicas/videos (migrations 007/008/009) — protege o db:reset', () => {
    for (const table of ['posts', 'musicas', 'videos']) {
      expect(columnsFromJson(table)).toContain('position');
    }
    // dicas não usa position (listagem pública ordena por id ASC)
    expect(columnsFromJson('dicas')).not.toContain('position');
  });

  it('tableSchemas declara as colunas que o SELECT público usa (sem coluna fantasma)', () => {
    for (const [table, selectFields] of Object.entries(PUBLIC_SELECT_FIELDS)) {
      // Resolve alias ("X AS y" → y) e expressões ("LEFT(content, 10000)" → content)
      const fields = [
        ...new Set(
          selectFields
            .split(',')
            .map((piece) => piece.trim())
            .map((piece) => {
              const alias = piece.match(/\bAS (\w+)$/);
              if (alias) return alias[1];
              return piece.replace(/LEFT\(/, '').replace(/\)/, '').trim().split(' ')[0];
            })
            .filter(Boolean)
        ),
      ];

      for (const field of fields) {
        expect({ table, field, inTableSchemas: tableSchemas[table].includes(field) })
          .toEqual({ table, field, inTableSchemas: true });
      }
    }
  });

  it('todas as tabelas compartilhadas entre tableSchemas e EXPECTED_SCHEMA têm drift zero (incluindo activity_logs, customers e orders)', () => {
    const KNOWN_VALIDATE_ONLY = { posts: ['views'] };
    const missingInValidate = Object.keys(tableSchemas).filter((table) => !EXPECTED_SCHEMA[table]);
    expect(missingInValidate).toEqual([]);

    const sharedTables = Object.keys(tableSchemas).filter((table) => Boolean(EXPECTED_SCHEMA[table]));

    expect(sharedTables).toEqual(
      expect.arrayContaining(['activity_logs', 'customers', 'orders', 'products', 'posts', 'categories', 'dicas', 'images'])
    );

    for (const table of sharedTables) {
      const crud = new Set(tableSchemas[table]);
      const validate = new Set(EXPECTED_SCHEMA[table]);
      const known = KNOWN_VALIDATE_ONLY[table] || [];

      const onlyInCrud = [...crud].filter((col) => !validate.has(col));
      const onlyInValidate = [...validate].filter((col) => !crud.has(col) && !known.includes(col));

      expect({ table, onlyInCrud, onlyInValidate }).toEqual({
        table,
        onlyInCrud: [],
        onlyInValidate: [],
      });
    }
  });

  it('consultas INSERT/UPDATE e chamadas CRUD/paginate em TODOS os módulos lib/domain/*.js referenciam apenas tabelas e colunas válidas (prevenção estática ADR-0039)', () => {
    const domainFiles = listJsFiles('lib/domain');

    expect(domainFiles.length).toBeGreaterThanOrEqual(10);

    let inspectedStatements = 0;
    let inspectedCrudCalls = 0;

    for (const relPath of domainFiles) {
      const source = readFileSync(path.resolve(__dirname, '../../../', relPath), 'utf8');
      inspectedStatements += assertSqlStatementsMatchSchema(relPath, source);

      for (const match of source.matchAll(/\b(?:createRecord|updateRecords|deleteRecords|upsertRecord|paginate)\s*\(\s*['"]([a-z_][a-z0-9_]*)['"]/g)) {
        const table = match[1];
        inspectedCrudCalls += 1;
        expect({
          relPath,
          table,
          inTableSchemas: Boolean(tableSchemas[table]),
          inExpectedSchema: Boolean(EXPECTED_SCHEMA[table]),
        }).toEqual({
          relPath,
          table,
          inTableSchemas: true,
          inExpectedSchema: true,
        });
      }
    }

    expect(inspectedStatements).toBeGreaterThan(0);
    expect(inspectedCrudCalls).toBeGreaterThan(0);
  });

  it('consultas SQL fora de lib/domain/ (lib/auth/, lib/api/, pages/api/) referenciam apenas tabelas e colunas válidas em EXPECTED_SCHEMA (OC-17 / ADR-0039)', () => {
    const outsideFiles = ['lib/auth', 'lib/api', 'pages/api'].flatMap((dir) => listJsFiles(dir));
    expect(outsideFiles.length).toBeGreaterThanOrEqual(15);

    let inspectedWriteStatements = 0;
    let inspectedFilterTables = 0;

    for (const relPath of outsideFiles) {
      const source = readFileSync(path.resolve(__dirname, '../../../', relPath), 'utf8');
      inspectedWriteStatements += assertSqlStatementsMatchSchema(relPath, source, {
        checkDeleteAndReturning: true,
      });

      for (const queryMatch of source.matchAll(/`SELECT[\s\S]*?\bFILTER\s*\(\s*WHERE\b[\s\S]*?\bFROM\s+([a-z_][a-z0-9_]*)\s*`/gi)) {
        const table = queryMatch[1];
        expect({ relPath, table, source: 'FILTER', hasExpectedSchema: Boolean(EXPECTED_SCHEMA[table]) })
          .toEqual({ relPath, table, source: 'FILTER', hasExpectedSchema: true });
        inspectedFilterTables += 1;

        for (const clause of extractFilterWhereClauses(queryMatch[0])) {
          const withoutLiterals = clause.replace(/'[^']*'/g, '');
          const withoutFunctionArgs = withoutLiterals.replace(/\b[a-z_][a-z0-9_]*\([^()]*\)/gi, '');
          for (const colMatch of withoutFunctionArgs.matchAll(/\b([a-z_][a-z0-9_]*)\s*(?:=|>=|<=|>|<|\bIN\b|\bIS\b)/gi)) {
            const column = colMatch[1];
            expect({ relPath, table, column, source: 'FILTER', valid: EXPECTED_SCHEMA[table].includes(column) })
              .toEqual({ relPath, table, column, source: 'FILTER', valid: true });
          }
        }
      }
    }

    expect(inspectedWriteStatements).toBeGreaterThanOrEqual(8);
    expect(inspectedFilterTables).toBeGreaterThanOrEqual(7);
  });
});
