/**
 * Guarda estática zero-Docker de paridade de headings entre specs Cypress e JSX público.
 *
 * Previne regressões como OCOR-2026-12-24-01 (Run #294): em 23/12/2026,
 * `components/Features/Testimonials/index.js` ajustou `<h4 className="dica-name">`
 * para `<h3>`, mas `cypress/e2e/dicas.cy.js:24` ainda buscava `cy.contains('h4', ...)`.
 * Como o daemon Docker pode estar parado localmente, esta guarda valida no Jest
 * (`@jest-environment node`) que todo seletor de heading `h1`–`h6` em
 * `cypress/e2e/*.cy.js` corresponde a uma tag efetivamente renderizada pelos
 * componentes/páginas públicos correspondentes.
 *
 * @jest-environment node
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from '@jest/globals';

const ROOT_DIR = process.cwd();
const E2E_DIR = path.join(ROOT_DIR, 'cypress', 'e2e');

/**
 * Remove comentários `// ...` e `/* ... *\/` preservando literais de string
 * (`'...'`, `"..."` e `` `...` ``) e números de linha aproximados.
 * @param {string} src
 * @returns {string}
 */
function stripComments(src) {
  let out = '';
  let i = 0;
  let quote = null;

  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1];

    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < src.length) {
        out += src[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      i += 1;
      continue;
    }

    if (ch === '\'' || ch === '"' || ch === '`') {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '/') {
      while (i < src.length && src[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n';
        i += 1;
      }
      i += 2;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

/**
 * Extrai seletores de heading (`h1`–`h6`) usados em chamadas `cy.get(...)`,
 * `cy.contains(...)` e constantes de seletor (ex.: `const CARD_TITLE = 'h3'`).
 * Ignora asserções estruturais negativas em seletores compostos (ex.:
 * `cy.get('article h3').should('not.exist')`), mantendo asserções simples de
 * ausência da seção/card (ex.: `cy.contains('h2', 'Dicas do Dia').should('not.exist')`).
 *
 * @param {string} src
 * @returns {Array<{line: number, tag: string, selector: string, rawLine: string}>}
 */
function extractCypressHeadingSelectors(src) {
  const clean = stripComments(String(src || ''));
  const lines = clean.split(/\r?\n/);
  const found = [];

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    const cyMatch = trimmed.match(/cy\.(?:contains|get)\(\s*(['"`])([^'"`]+)\1/);
    if (cyMatch) {
      const selector = cyMatch[2].trim();
      const isNegativeCompoundProbe =
        /\s/.test(selector) && /\.should\(\s*['"]not\.exist['"]\s*\)/.test(trimmed);

      if (!isNegativeCompoundProbe) {
        const tagMatches = selector.match(/\bh[1-6]\b/g);
        if (tagMatches) {
          for (const tag of tagMatches) {
            found.push({ line: idx + 1, tag, selector, rawLine: trimmed });
          }
        }
      }
    }

    const constMatch = trimmed.match(/^(?:const|let)\s+[A-Z0-9_]+\s*=\s*(['"`])(h[1-6])\1\s*;/);
    if (constMatch) {
      found.push({
        line: idx + 1,
        tag: constMatch[2],
        selector: constMatch[2],
        rawLine: trimmed,
      });
    }
  });

  return found;
}

/**
 * Extrai as tags JSX de heading (`h1`–`h6`) efetivamente renderizadas no código-fonte.
 * @param {string} src
 * @returns {Set<string>}
 */
function extractJsxHeadingLevels(src) {
  const clean = stripComments(String(src || ''));
  const levels = new Set();
  const tagRegex = /<(h[1-6])(?:\s|>)/g;
  let match;
  while ((match = tagRegex.exec(clean)) !== null) {
    levels.add(match[1]);
  }
  return levels;
}

/**
 * Verifica se todas as tags de heading exigidas por um spec Cypress existem
 * nos arquivos JSX públicos correspondentes.
 *
 * @param {string} specContent
 * @param {string[]} componentContents
 * @returns {{ok: boolean, selectors: Array<Object>, componentTags: string[], mismatches: Array<Object>}}
 */
function checkSpecComponentParity(specContent, componentContents) {
  const selectors = extractCypressHeadingSelectors(specContent);
  const tagSet = new Set();

  for (const content of componentContents) {
    for (const tag of extractJsxHeadingLevels(content)) {
      tagSet.add(tag);
    }
  }

  const mismatches = selectors.filter((entry) => !tagSet.has(entry.tag));

  return {
    ok: mismatches.length === 0,
    selectors,
    componentTags: Array.from(tagSet).sort(),
    mismatches,
  };
}

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

const SPEC_TO_COMPONENTS = [
  {
    spec: 'cypress/e2e/dicas.cy.js',
    components: [
      'components/Features/Testimonials/index.js',
      'components/Features/Blog/PostCard.js',
    ],
  },
  {
    spec: 'cypress/e2e/home.cy.js',
    components: [
      'pages/index.js',
      'components/Features/Blog/PostCard.js',
      'components/Features/Testimonials/index.js',
    ],
  },
  {
    spec: 'cypress/e2e/music.cy.js',
    components: [
      'components/Features/Music/MusicCard.js',
      'components/Features/Music/MusicGallery.js',
    ],
  },
  {
    spec: 'cypress/e2e/video.cy.js',
    components: [
      'components/Features/Video/VideoCard.js',
      'components/Features/Video/VideoGallery.js',
    ],
  },
  {
    spec: 'cypress/e2e/customer_products_real.cy.js',
    components: [
      'components/Features/Products/ProductCard.js',
      'pages/entrar.js',
      'pages/minha-conta.js',
    ],
  },
  {
    spec: 'cypress/e2e/checkout.cy.js',
    components: ['pages/entrar.js', 'pages/minha-conta.js'],
  },
  {
    spec: 'cypress/e2e/blog.cy.js',
    components: ['pages/blog/index.js'],
  },
  {
    spec: 'cypress/e2e/post.cy.js',
    components: ['pages/blog/[slug].js'],
  },
  {
    spec: 'cypress/e2e/design_responsive_a11y.cy.js',
    components: ['pages/blog/[slug].js'],
  },
];

describe('tests-hygiene — paridade estática de headings Cypress ↔ JSX público (OCOR-2026-12-24-01)', () => {
  it('varre todos os specs de cypress/e2e e garante zero referências órfãs a h4–h6', () => {
    const specFiles = fs
      .readdirSync(E2E_DIR)
      .filter((file) => file.endsWith('.cy.js'))
      .sort();

    expect(specFiles.length).toBeGreaterThanOrEqual(10);

    let totalSelectors = 0;
    const specsWithHeadings = new Set();
    const orphanedHighLevels = [];

    for (const file of specFiles) {
      const rel = `cypress/e2e/${file}`;
      const selectors = extractCypressHeadingSelectors(readRepoFile(rel));
      if (selectors.length > 0) {
        specsWithHeadings.add(rel);
        totalSelectors += selectors.length;
      }
      for (const item of selectors) {
        if (['h4', 'h5', 'h6'].includes(item.tag)) {
          orphanedHighLevels.push({ spec: rel, ...item });
        }
      }
    }

    expect(specsWithHeadings.size).toBeGreaterThanOrEqual(9);
    expect(totalSelectors).toBeGreaterThanOrEqual(30);
    expect(orphanedHighLevels).toEqual([]);
  });

  it.each(SPEC_TO_COMPONENTS)(
    'mantém paridade exata entre $spec e seus componentes JSX públicos',
    ({ spec, components }) => {
      const result = checkSpecComponentParity(
        readRepoFile(spec),
        components.map(readRepoFile)
      );

      expect(result.selectors.length).toBeGreaterThan(0);
      expect(result.mismatches).toEqual([]);
    }
  );

  it('garante alinhamento específico de dicas.cy.js ↔ Testimonials/index.js (regressão Run #294)', () => {
    const dicasSrc = readRepoFile('cypress/e2e/dicas.cy.js');
    const testimonialsSrc = readRepoFile('components/Features/Testimonials/index.js');

    expect(dicasSrc).toContain("cy.contains('h3', dica.name)");
    expect(dicasSrc).not.toMatch(/cy\.contains\(\s*['"]h4['"]/);
    expect(testimonialsSrc).toContain('<h2 className={styles[\'testimonials-title\']}>');
    expect(testimonialsSrc).toContain('<h3 className={styles[\'dica-name\']}>');
    expect(extractJsxHeadingLevels(testimonialsSrc)).toEqual(new Set(['h2', 'h3']));
  });

  describe('sanidade do detector (anti falso verde)', () => {
    it('reprova imediatamente quando um spec volta a usar h4 ou o componente altera h3 para h4', () => {
      const dicasSrc = readRepoFile('cypress/e2e/dicas.cy.js');
      const testimonialsSrc = readRepoFile('components/Features/Testimonials/index.js');
      const postCardSrc = readRepoFile('components/Features/Blog/PostCard.js');

      const regressedSpec = dicasSrc.replace(
        "cy.contains('h3', dica.name)",
        "cy.contains('h4', dica.name)"
      );
      const specDrift = checkSpecComponentParity(regressedSpec, [testimonialsSrc, postCardSrc]);
      expect(specDrift.ok).toBe(false);
      expect(specDrift.mismatches).toEqual([
        expect.objectContaining({ tag: 'h4', selector: 'h4' }),
      ]);

      const regressedComponent = testimonialsSrc
        .replace("<h3 className={styles['dica-name']}>", "<h4 className={styles['dica-name']}>")
        .replace('</h3>', '</h4>');
      const componentDrift = checkSpecComponentParity(dicasSrc, [regressedComponent]);
      expect(componentDrift.ok).toBe(false);
      expect(componentDrift.mismatches.some((m) => m.tag === 'h3')).toBe(true);
    });

    it('ignora comentários e preserva asserção composta negativa article h3.should(not.exist)', () => {
      const sample = [
        '// cy.contains("h6", "Comentário")',
        '/* <h5 className="ignored">Comentário</h5> */',
        "cy.get('article h3').should('not.exist');",
        "cy.contains('h2', 'Dicas do Dia').should('not.exist');",
        "const CARD_TITLE = 'h3';",
      ].join('\n');

      const selectors = extractCypressHeadingSelectors(sample);
      expect(selectors.map((s) => s.tag)).toEqual(['h2', 'h3']);
      expect(extractJsxHeadingLevels(sample)).toEqual(new Set());
    });
  });
});
