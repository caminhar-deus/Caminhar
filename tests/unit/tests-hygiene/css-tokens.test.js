/**
 * Higiene de design e CSS — invariantes globais de tokens, estilos inline,
 * foco acessível duplo, restauração de outline, contraste WCAG AA, semântica
 * de tabelas/grupos WAI-ARIA, labels associados, hierarquia de headings e
 * guarda de hexes/fallbacks CSS-in-JS.
 *
 * Evolução (DS-01..DS-13 / PR-01 / PR-05 / PR-11..PR-12 / Ciclo 4 #23):
 * - Cobre todos os arquivos `.css` do repositório contra `pages/styles/variables.css`.
 * - Varre todos os `.js`/`.jsx` em `pages/` (exceto `pages/api/`) e `components/`
 *   contra `style={{` com baseline congelada para usos dinâmicos/legados.
 * - Exige anel de foco duplo (`outline` + `box-shadow: var(--color-focus-ring)`)
 *   em todos os `.css` do repositório (com exceções de erro/variante auditadas).
 * - Garante que nenhum `outline: none`/`0` em seletor base fique sem restauração
 *   de foco no mesmo arquivo.
 * - Bloqueia regressões de `--color-text-tertiary` fora de placeholders, estados
 *   desabilitados, ícones puramente decorativos e fundo escuro.
 * - Valida contraste WCAG AA (>= 4,5:1) nos botões de marketplace, botões de
 *   compartilhamento do blog, nas 8 barras de `AdminDashboard.js` e nos pares
 *   visuais JS/SVG (`_app.js`, `placeholder-image.js` e `criticalCSSRaw.js`).
 * - Valida tokens/fallbacks `var(--token, fallback)` e veta hexes literais
 *   avulsos em JS/JSX (`pages/` incluindo `pages/api/` e `components/`), com
 *   allowlist token-backed restrita a `<meta>` (`_document.js`) e SVG servido
 *   por endpoint (`placeholder-image.js`).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect } from '@jest/globals';

const RAIZ_PROJETO = process.cwd();
const DIRETORIOS_IGNORADOS = new Set([
  'node_modules',
  '.next',
  'coverage',
  'coverage-db',
  '.git',
  '.eslintcache',
  '.audit-worktree',
]);

/**
 * Variáveis dinâmicas injetadas via prop `style` pelos componentes de layout,
 * todas com fallback no CSS Module correspondente.
 */
const VARIAVEIS_DINAMICAS_PERMITIDAS = {
  'components/Layout/Grid.module.css': new Set([
    '--cols-default',
    '--cols-sm',
    '--cols-md',
    '--cols-lg',
    '--cols-xl',
    '--min-width',
  ]),
  'components/Layout/Sidebar.module.css': new Set(['--main-margin']),
};

/**
 * Baseline congelada de `style={{` em JSX fora de `pages/api/`.
 * Arquivos saneados (`AdminSales.js`, `AdminAudit.js`, `CrudTable.js`,
 * `Input.js`, `Select.js`, `TextArea.js`, `checkout/[id].js`, `blog/[slug].js`,
 * `404.js`) e qualquer novo arquivo DEVEM permanecer com 0 ocorrências.
 * Reduções abaixo do teto são aceitas (e devem reduzir este baseline).
 */
const BASELINE_STYLE_INLINE = {
  'components/Admin/AdminCategories.js': 1,
  'components/Admin/AdminDashboard.js': 1,
  'components/Admin/AdminPosts.js': 3,
  'components/Admin/AdminRolesTab.js': 1,
  'components/Admin/CrudForm.js': 1,
  'components/Admin/fields/ExternalDataButton.js': 1,
  'components/Features/Products/ProductCard.js': 1,
  'components/Layout/Grid.js': 2,
  'components/Layout/Sidebar.js': 2,
  'components/Performance/ImageOptimized.js': 3,
  'components/Performance/LazyIframe.js': 2,
  'components/UI/Button.js': 1,
  'components/UI/Toast.js': 1,
};

/**
 * Cores hexadecimais literais permitidas fora de `pages/styles/variables.css`,
 * restritas exclusivamente a cores oficiais de marcas externas com contraste
 * WCAG AA validado (`>= 4,5:1`).
 */
const HEXES_MARCA_PERMITIDOS = {
  'components/Features/Music/styles/MusicCard.module.css': new Set(['#1db954']),
  'components/Features/Products/styles/ProductCard.module.css': new Set([
    '#ffe600',
    '#c53316',
    '#ff9900',
  ]),
  'pages/blog/Blog.module.css': new Set(['#3b5998', '#25d366', '#c13584']),
};

/**
 * Tokens de `variables.css` cujos hexes resolvidos são permitidos como literais
 * em JS apenas quando o contexto técnico não suporta CSS Custom Properties:
 * - `pages/_document.js`: `<meta name="theme-color">` e `msapplication-navbutton-color`
 * - `pages/api/placeholder-image.js`: SVG estático retornado com `image/svg+xml`
 */
const HEXES_JS_TOKENS_PERMITIDOS = {
  'pages/_document.js': ['--color-bg-primary', '--color-bg-inverse'],
  'pages/api/placeholder-image.js': ['--color-bg-tertiary', '--color-text-secondary'],
};

const PAGINAS_EXCECAO_SKIP_LINK = new Set([
  'pages/_app.js',
  'pages/_document.js',
  'pages/design-system.js',
]);

const PAGINAS_EXCECAO_BUTTON_SM = new Set([
  'pages/admin.js',
  'pages/design-system.js',
]);

/**
 * Exceção única documentada de `<a>` sem `className` próprio: os links do resumo
 * de erros em `pages/login.js` recebem estilo e `min-height: 44px` via seletor
 * descendente `.summaryList a` em `pages/styles/Login.module.css` (validado no teste).
 */
const EXCECOES_LINK_SEM_CLASSE = new Set([
  'pages/login.js|href={item.href}',
]);

/**
 * Exceções auditadas de foco duplo:
 * - 'error-focus': campos em estado inválido usam `--color-error-500` em vez de azul primário.
 * - 'variant-override': modificadores ou combinadores que herdam ou decoram a regra base.
 */
const EXCECOES_FOCO_DUPLO = new Map([
  ["components/Admin/fields/DateTimeBRField.module.css|.field[aria-invalid='true']:focus-visible", 'error-focus'],
  ['components/Admin/styles/form.module.css|.selectError:focus-visible', 'error-focus'],
  ['components/UI/Input.module.css|.hasError .input:focus', 'error-focus'],
  ['components/UI/Select.module.css|.hasError .select:focus', 'error-focus'],
  ['components/UI/TextArea.module.css|.hasError .textarea:focus', 'error-focus'],
  ['pages/styles/Login.module.css|.inputInvalid:focus', 'error-focus'],
  ['components/UI/Input.module.css|.filled:focus', 'variant-override'],
  ['components/UI/Input.module.css|.flushed:focus', 'variant-override'],
  ['components/UI/Select.module.css|.select:focus + .arrow', 'variant-override'],
]);

/**
 * Input interno de Select pesquisável cujo anel de foco é exibido no
 * contêiner pai `.selectFocused` (anéis duplos azul em Select.module.css).
 */
const EXCECOES_BASE_OUTLINE_NONE = new Set([
  'components/UI/Select.module.css|.searchInput',
]);

/**
 * Usos explicitamente permitidos de `color: var(--color-text-tertiary)` fora de
 * `::placeholder` e `:disabled` (ícones puramente decorativos, texto sobre fundo
 * escuro com contraste >= 4,5:1 ou âncoras vigiadas pelo canário do bench).
 */
const EXCECOES_TEXT_TERTIARY = new Set([
  'components/Admin/styles/AdminSales.module.css|.searchIcon',
  'components/Admin/styles/crud.module.css|.searchIcon',
  'components/Admin/styles/crud.module.css|.dragHandleCell',
  'components/Admin/styles/misc.module.css|.dashedEmptyIcon',
  'components/Features/Music/styles/MusicGallery.module.css|.noResultsIcon',
  'components/Features/Video/styles/VideoGallery.module.css|.noResultsIcon',
  'components/UI/Select.module.css|.arrow',
  'components/UI/Select.module.css|.disabled .select',
  'pages/styles/DesignSystem.module.css|.footer',
  'components/UI/Input.module.css|.leftAddon',
  'components/UI/Input.module.css|.rightAddon',
  'components/UI/BaseCard.module.css|.headerSubtitle',
]);

const RE_SELETOR_TERTIARY_PERMITIDO =
  /::placeholder\b|:disabled\b|\.pageButtonDisabled\b|\.soldOutButton\b|\.optionDisabled\b|\.disabled\s+\.arrow\b|\.placeholder\b/;

function caminhoRelativo(caminhoAbsoluto) {
  return path.relative(RAIZ_PROJETO, caminhoAbsoluto).split(path.sep).join('/');
}

function listarArquivosPorExtensao(dir, extensoes, ignorarSubcaminhos = new Set(), acumulados = []) {
  if (!fs.existsSync(dir)) return acumulados;
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    if (DIRETORIOS_IGNORADOS.has(entrada.name)) continue;
    const completo = path.join(dir, entrada.name);
    const rel = caminhoRelativo(completo);
    if (ignorarSubcaminhos.has(rel)) continue;
    if (entrada.isDirectory()) {
      listarArquivosPorExtensao(completo, extensoes, ignorarSubcaminhos, acumulados);
    } else if (entrada.isFile() && extensoes.some((ext) => entrada.name.endsWith(ext))) {
      acumulados.push(completo);
    }
  }
  return acumulados.sort();
}

function listarArquivosCss(dir = RAIZ_PROJETO) {
  return listarArquivosPorExtensao(dir, ['.css']);
}

function extrairDefinicoesTokens(conteudoCss) {
  const mapa = new Map();
  const reDefinicao = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
  for (const match of conteudoCss.matchAll(reDefinicao)) {
    mapa.set(match[1], match[2].trim());
  }
  return mapa;
}

function detectarTokensAusentes(conteudoCss, arquivoRelativo, tokensGlobais) {
  const tokensLocais = new Set(extrairDefinicoesTokens(conteudoCss).keys());
  const dinamicos = VARIAVEIS_DINAMICAS_PERMITIDAS[arquivoRelativo] || new Set();
  const violacoes = [];

  conteudoCss.split(/\r?\n/).forEach((linha, indice) => {
    for (const match of linha.matchAll(/var\((--[a-zA-Z0-9_-]+)/g)) {
      const token = match[1];
      if (!tokensGlobais.has(token) && !tokensLocais.has(token) && !dinamicos.has(token)) {
        violacoes.push({
          arquivo: arquivoRelativo,
          linha: indice + 1,
          token,
        });
      }
    }
  });

  return violacoes;
}

function detectarStyleInlineConteudo(conteudoJs, arquivoRelativo, baselinePermitida) {
  const ocorrencias = [];
  conteudoJs.split(/\r?\n/).forEach((linha) => {
    if (linha.includes('style={{')) {
      ocorrencias.push(linha);
    }
  });
  const teto = Object.prototype.hasOwnProperty.call(baselinePermitida, arquivoRelativo)
    ? baselinePermitida[arquivoRelativo]
    : 0;
  if (ocorrencias.length > teto) {
    return [{
      arquivo: arquivoRelativo,
      encontrado: ocorrencias.length,
      permitido: teto,
    }];
  }
  return [];
}

function normalizarHex(valor, tokensGlobais) {
  let atual = valor.trim();
  const varMatch = /^var\((--[a-zA-Z0-9_-]+)\)$/.exec(atual);
  if (varMatch) {
    atual = tokensGlobais.get(varMatch[1]) || '';
  }
  const hexMatch = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(atual);
  if (!hexMatch) {
    throw new Error(`Cor não resolvida para hex: "${valor}" -> "${atual}"`);
  }
  const raw = hexMatch[1];
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toLowerCase();
  }
  return `#${raw}`.toLowerCase();
}

function luminanciaRelativa(hex) {
  const limpo = hex.replace('#', '');
  const canais = [0, 2, 4].map((offset) => {
    const srgb = Number.parseInt(limpo.slice(offset, offset + 2), 16) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
}

function razaoContraste(hexA, hexB) {
  const lumA = luminanciaRelativa(hexA);
  const lumB = luminanciaRelativa(hexB);
  const maior = Math.max(lumA, lumB);
  const menor = Math.min(lumA, lumB);
  return (maior + 0.05) / (menor + 0.05);
}

function extrairBlocosCss(conteudoCss) {
  const semComentarios = conteudoCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocos = [];
  for (const match of semComentarios.matchAll(/([^{}@]+)\{([^{}]+)\}/g)) {
    blocos.push({
      seletor: match[1].trim().replace(/\s+/g, ' '),
      corpo: match[2].trim().replace(/\s+/g, ' '),
    });
  }
  return blocos;
}

function extrairBlocosFocus(conteudoCss) {
  return extrairBlocosCss(conteudoCss).filter((bloco) => /:focus(?:-visible)?\b/.test(bloco.seletor));
}

function detectarFocusSemOutline(conteudoCss, arquivoRelativo) {
  const violacoes = [];
  for (const bloco of extrairBlocosFocus(conteudoCss)) {
    if (/\boutline\s*:\s*(?:none|0)\b/i.test(bloco.corpo)) {
      violacoes.push({
        arquivo: arquivoRelativo,
        seletor: bloco.seletor,
      });
    }
  }
  return violacoes;
}

function detectarBaseOutlineSemRestauracao(conteudoCss, arquivoRelativo) {
  const blocos = extrairBlocosCss(conteudoCss);
  const seletoresFocusComOutline = blocos
    .filter(
      (b) =>
        /:focus(?:-visible)?\b/.test(b.seletor) &&
        /\boutline\s*:/i.test(b.corpo) &&
        !/\boutline\s*:\s*(?:none|0)\b/i.test(b.corpo)
    )
    .map((b) => b.seletor);

  const violacoes = [];
  for (const bloco of blocos) {
    if (/:focus(?:-visible)?\b/.test(bloco.seletor)) continue;
    if (!/\boutline\s*:\s*(?:none|0)\b/i.test(bloco.corpo)) continue;

    for (const parte of bloco.seletor.split(',').map((s) => s.trim()).filter(Boolean)) {
      if (EXCECOES_BASE_OUTLINE_NONE.has(`${arquivoRelativo}|${parte}`)) continue;

      const classePrincipal = parte.match(/\.[a-zA-Z0-9_-]+/)?.[0] || parte;
      const restaurado = seletoresFocusComOutline.some((selFocus) =>
        selFocus.includes(classePrincipal)
      );
      if (!restaurado) {
        violacoes.push({ arquivo: arquivoRelativo, seletor: parte });
      }
    }
  }
  return violacoes;
}

function detectarFocoDuploAusente(conteudoCss, arquivoRelativo) {
  const violacoes = [];
  for (const bloco of extrairBlocosFocus(conteudoCss)) {
    const chave = `${arquivoRelativo}|${bloco.seletor}`;
    const tipoExcecao = EXCECOES_FOCO_DUPLO.get(chave);
    if (tipoExcecao === 'variant-override') continue;
    if (tipoExcecao === 'error-focus') {
      if (!/outline:\s*2px solid var\(--color-error-500\)/.test(bloco.corpo)) {
        violacoes.push({ arquivo: arquivoRelativo, seletor: bloco.seletor, motivo: 'error-focus sem outline error-500' });
      }
      continue;
    }

    const temOutline = /outline:\s*2px solid var\(--color-focus-primary\)/.test(bloco.corpo);
    const temHalo = /box-shadow:\s*[^;]*var\(--color-focus-ring\)/.test(bloco.corpo);
    if (!temOutline || !temHalo) {
      violacoes.push({
        arquivo: arquivoRelativo,
        seletor: bloco.seletor,
        temOutline,
        temHalo,
      });
    }
  }
  return violacoes;
}

function verificarContrasteClasseCss(conteudoCss, seletores, tokensGlobais, fundoHexFallback = null) {
  for (const seletor of seletores) {
    const escaped = seletor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const bloco = new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`).exec(conteudoCss);
    expect(bloco).not.toBeNull();

    const bgMatch = /background-color:\s*([^;]+);/.exec(bloco[1]);
    const fgMatch = /(?:^|[^-])color:\s*([^;]+);/m.exec(bloco[1]);
    expect(fgMatch).not.toBeNull();
    const bgHex = bgMatch ? normalizarHex(bgMatch[1], tokensGlobais) : fundoHexFallback;
    const fgHex = normalizarHex(fgMatch[1], tokensGlobais);
    expect(razaoContraste(fgHex, bgHex)).toBeGreaterThanOrEqual(4.5);
  }
}

function detectarTextoTerciarioIndevido(conteudoCss, arquivoRelativo) {
  if (arquivoRelativo === 'pages/styles/variables.css') return [];
  const violacoes = [];

  for (const bloco of extrairBlocosCss(conteudoCss)) {
    if (!/(?:^|[;\s])color\s*:\s*var\(--color-text-tertiary\b/.test(bloco.corpo)) continue;

    for (const parte of bloco.seletor.split(',').map((s) => s.trim()).filter(Boolean)) {
      if (RE_SELETOR_TERTIARY_PERMITIDO.test(parte)) continue;
      if (EXCECOES_TEXT_TERTIARY.has(`${arquivoRelativo}|${parte}`)) continue;
      violacoes.push({ arquivo: arquivoRelativo, seletor: parte });
    }
  }
  return violacoes;
}

function detectarSkipLinkAusenteEmPagina(conteudoJs, arquivoRelativo) {
  if (PAGINAS_EXCECAO_SKIP_LINK.has(arquivoRelativo)) return [];
  if (!/<main\b/.test(conteudoJs)) return [];

  const temSkipLink = /<a\b[^>]*className=["']skip-link["'][^>]*href=["']#main-content["']|<a\b[^>]*href=["']#main-content["'][^>]*className=["']skip-link["']/.test(
    conteudoJs
  );
  const temDestinoMain = /\b(?:id|mainId)=["']main-content["']/.test(conteudoJs);

  if (!temSkipLink || !temDestinoMain) {
    return [{
      arquivo: arquivoRelativo,
      temSkipLink,
      temDestinoMain,
    }];
  }
  return [];
}

function removerComentariosJsPreservandoLinhas(conteudoJs) {
  return conteudoJs.replace(
    /("[^"\n\\]*(?:\\.[^"\n\\]*)*"|'[^'\n\\]*(?:\\.[^'\n\\]*)*')|(\/\*[\s\S]*?\*\/)|((?:^|[^:\\])\/\/.*$)/gm,
    (match, strLiteral, blockComment, lineComment) => {
      if (strLiteral) return strLiteral;
      if (blockComment) return blockComment.replace(/[^\n]/g, ' ');
      if (lineComment) {
        const idx = lineComment.indexOf('//');
        return lineComment.slice(0, idx);
      }
      return match;
    }
  );
}

function extrairTagsAberturaJsx(conteudoJs, nomeTag) {
  const tags = [];
  const reInicio = new RegExp(`<${nomeTag}(?=[\\s>/])`, 'g');
  let match;

  while ((match = reInicio.exec(conteudoJs)) !== null) {
    let i = match.index + match[0].length;
    let braceDepth = 0;
    let quote = null;

    while (i < conteudoJs.length) {
      const ch = conteudoJs[i];
      if (quote) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
        i += 1;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
        i += 1;
        continue;
      }
      if (ch === '{') {
        braceDepth += 1;
        i += 1;
        continue;
      }
      if (ch === '}') {
        braceDepth = Math.max(0, braceDepth - 1);
        i += 1;
        continue;
      }
      if (ch === '>' && braceDepth === 0) {
        tags.push({
          inicio: match.index,
          tag: conteudoJs.slice(match.index, i + 1),
        });
        break;
      }
      i += 1;
    }
  }
  return tags;
}

function extrairClassesCssModule(conteudoCss) {
  const semComentarios = conteudoCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const semKeyframes = semComentarios.replace(
    /@keyframes\s+[^{]+\{(?:[^{}]*|\{[^{}]*\})*\}/g,
    ''
  );
  const apenasSeletores = semKeyframes.replace(/\{[^{}]*\}/g, ' ');
  const classes = new Set();

  for (const match of apenasSeletores.matchAll(/\.([a-zA-Z_][a-zA-Z0-9_-]*)/g)) {
    classes.add(match[1]);
  }
  return classes;
}

function extrairImportsCssModule(conteudoJs, arquivoRelativo) {
  const mapa = new Map();
  const dirArquivo = path.dirname(path.join(RAIZ_PROJETO, arquivoRelativo));
  const reImport = /import\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s+from\s+["']([^"']+\.module\.css)["']/g;

  for (const match of conteudoJs.matchAll(reImport)) {
    const identificador = match[1];
    const caminhoImport = match[2];
    const absPath = caminhoImport.startsWith('@/')
      ? path.join(RAIZ_PROJETO, caminhoImport.slice(2))
      : path.resolve(dirArquivo, caminhoImport);
    const relCss = caminhoRelativo(absPath);
    const existe = fs.existsSync(absPath);
    const conteudo = existe ? fs.readFileSync(absPath, 'utf8') : null;
    mapa.set(identificador, {
      caminhoImport,
      relCss,
      existe,
      conteudo,
      classes: conteudo ? extrairClassesCssModule(conteudo) : new Set(),
    });
  }
  return mapa;
}

function classeTemAlturaMinima44(conteudoCss, nomeClasse) {
  if (!conteudoCss) return false;
  const semComentarios = conteudoCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const reBloco = new RegExp(`\\.${nomeClasse}\\b[^{]*\\{([^{}]*)\\}`, 'g');

  for (const match of semComentarios.matchAll(reBloco)) {
    const corpo = match[1];
    const mMinHeight = /\bmin-height\s*:\s*(\d+(?:\.\d+)?)px\b/i.exec(corpo);
    if (mMinHeight && Number.parseFloat(mMinHeight[1]) >= 44) return true;

    const mHeight = /(?:^|[;\s])height\s*:\s*(\d+(?:\.\d+)?)px\b/i.exec(corpo);
    if (mHeight && Number.parseFloat(mHeight[1]) >= 44) return true;
  }
  return false;
}

function detectarButtonPublicoAbaixoDe44px(conteudoJs, arquivoRelativo, cssModulesPorImport = null) {
  if (PAGINAS_EXCECAO_BUTTON_SM.has(arquivoRelativo)) return [];
  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const imports = cssModulesPorImport || extrairImportsCssModule(limpo, arquivoRelativo);
  const violacoes = [];

  for (const { inicio, tag } of extrairTagsAberturaJsx(limpo, 'Button')) {
    const sizeMatch = /\bsize\s*=\s*(?:["']([^"']+)["']|\{\s*["']([^"']+)["']\s*\})/.exec(tag);
    const size = sizeMatch ? sizeMatch[1] || sizeMatch[2] : 'md';
    if (size === 'lg' || size === 'xl') continue;

    const linha = limpo.slice(0, inicio).split(/\r?\n/).length;
    if (size === 'sm') {
      violacoes.push({ arquivo: arquivoRelativo, linha, size, motivo: 'size="sm" (< 44px)' });
      continue;
    }

    const refsClasse = [...tag.matchAll(/\b([a-zA-Z_$][a-zA-Z0-9_$]*)\.([a-zA-Z_][a-zA-Z0-9_-]*)/g)];
    const temTouch44 = refsClasse.some(([, varName, className]) => {
      const info = imports.get(varName);
      return info && classeTemAlturaMinima44(info.conteudo, className);
    });
    if (!temTouch44) {
      violacoes.push({
        arquivo: arquivoRelativo,
        linha,
        size,
        motivo: 'Button público sem size="lg"/"xl" e sem classe com min-height >= 44px',
      });
    }
  }
  return violacoes;
}

function detectarLinksSemClasse(conteudoJs, arquivoRelativo) {
  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const violacoes = [];

  for (const nomeTag of ['a', 'Link']) {
    for (const { inicio, tag } of extrairTagsAberturaJsx(limpo, nomeTag)) {
      if (/\bclassName\s*=/.test(tag)) continue;
      const excecao = [...EXCECOES_LINK_SEM_CLASSE].some((chave) => {
        const [arqEx, trechoEx] = chave.split('|');
        return arqEx === arquivoRelativo && tag.includes(trechoEx);
      });
      if (excecao) continue;
      const linha = limpo.slice(0, inicio).split(/\r?\n/).length;
      violacoes.push({ arquivo: arquivoRelativo, linha, tagName: nomeTag });
    }
  }
  return violacoes.sort((a, b) => a.linha - b.linha);
}

function extrairNomesIconesValidados() {
  const raw = fs.readFileSync(path.join(RAIZ_PROJETO, 'components/UI/icons.js'), 'utf8');
  const match = /const ICON_PATHS = \{([\s\S]*?)^\};/m.exec(raw);
  if (!match) {
    throw new Error('Bloco ICON_PATHS não encontrado em components/UI/icons.js');
  }
  const nomes = new Set();
  for (const keyMatch of match[1].matchAll(/^ {2}([a-zA-Z0-9_]+):/gm)) {
    nomes.add(keyMatch[1]);
  }
  return nomes;
}

function detectarIconesOuClassesInvalidas(conteudoJs, arquivoRelativo, iconesValidos, cssModulesOverride = null) {
  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const violacoes = [];

  for (const { inicio, tag } of extrairTagsAberturaJsx(limpo, 'AppIcon')) {
    const mName = /\bname\s*=\s*(?:["']([^"']+)["']|\{\s*["']([^"']+)["']\s*\})/.exec(tag);
    if (!mName) continue;
    const iconName = mName[1] || mName[2];
    if (!iconesValidos.has(iconName)) {
      const linha = limpo.slice(0, inicio).split(/\r?\n/).length;
      violacoes.push({ tipo: 'icon', arquivo: arquivoRelativo, linha, nome: iconName });
    }
  }

  const imports = cssModulesOverride || extrairImportsCssModule(limpo, arquivoRelativo);
  for (const [varName, info] of imports.entries()) {
    if (!info.existe) {
      violacoes.push({ tipo: 'css-file', arquivo: arquivoRelativo, linha: 1, nome: info.caminhoImport });
      continue;
    }
    const reUso = new RegExp(`\\b${varName}\\.([a-zA-Z_][a-zA-Z0-9_-]*)`, 'g');
    for (const match of limpo.matchAll(reUso)) {
      const classe = match[1];
      if (!info.classes.has(classe)) {
        const linha = limpo.slice(0, match.index).split(/\r?\n/).length;
        violacoes.push({ tipo: 'css-class', arquivo: arquivoRelativo, linha, nome: `${varName}.${classe}` });
      }
    }
  }

  return violacoes;
}

function detectarTabelasSemSemantica(conteudoJs, arquivoRelativo) {
  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const violacoes = [];

  for (const { inicio, tag } of extrairTagsAberturaJsx(limpo, 'table')) {
    if (!/\baria-label(?:ledby)?\s*=/.test(tag)) {
      const linha = limpo.slice(0, inicio).split(/\r?\n/).length;
      violacoes.push({ tipo: 'table-aria', arquivo: arquivoRelativo, linha });
    }
  }

  for (const { inicio, tag } of extrairTagsAberturaJsx(limpo, 'th')) {
    if (!/\bscope\s*=\s*(?:["'](?:col|row)["']|\{\s*["'](?:col|row)["']\s*\})/.test(tag)) {
      const linha = limpo.slice(0, inicio).split(/\r?\n/).length;
      violacoes.push({ tipo: 'th-scope', arquivo: arquivoRelativo, linha });
    }
  }

  return violacoes;
}

function extrairValoresAtributosJsx(tag, nomesAtributos) {
  const valores = [];
  const reNome = new RegExp(`\\b(${nomesAtributos.join('|')})\\s*=\\s*`, 'g');
  let match;

  while ((match = reNome.exec(tag)) !== null) {
    const atributo = match[1];
    let i = match.index + match[0].length;
    const inicioValor = tag[i];
    if (inicioValor === '"' || inicioValor === "'") {
      const quote = inicioValor;
      i += 1;
      const start = i;
      while (i < tag.length) {
        if (tag[i] === '\\') {
          i += 2;
          continue;
        }
        if (tag[i] === quote) break;
        i += 1;
      }
      valores.push({ atributo, tipo: 'string', bruto: tag.slice(start, i) });
    } else if (inicioValor === '{') {
      let depth = 0;
      let quote = null;
      const start = i + 1;
      while (i < tag.length) {
        const ch = tag[i];
        if (quote) {
          if (ch === '\\') {
            i += 2;
            continue;
          }
          if (ch === quote) quote = null;
        } else if (ch === '"' || ch === "'" || ch === '`') {
          quote = ch;
        } else if (ch === '{') {
          depth += 1;
        } else if (ch === '}') {
          depth -= 1;
          if (depth === 0) break;
        }
        i += 1;
      }
      valores.push({ atributo, tipo: 'expr', bruto: tag.slice(start, i) });
    }
  }

  return valores;
}

function detectarGruposAriaSemNome(conteudoJs, arquivoRelativo) {
  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const violacoes = [];
  let totalGrupos = 0;

  for (const { inicio, tag } of extrairTagsAberturaJsx(limpo, '[a-zA-Z][a-zA-Z0-9]*')) {
    const roleMatch = /\brole\s*=\s*(?:["'](tablist|radiogroup)["']|\{\s*["'](tablist|radiogroup)["']\s*\})/.exec(tag);
    if (!roleMatch) continue;
    totalGrupos += 1;
    if (!/\baria-label(?:ledby)?\s*=/.test(tag)) {
      const linha = limpo.slice(0, inicio).split(/\r?\n/).length;
      violacoes.push({
        arquivo: arquivoRelativo,
        linha,
        role: roleMatch[1] || roleMatch[2],
      });
    }
  }

  return { totalGrupos, violacoes };
}

function detectarItensAriaSemRoving(conteudoJs, arquivoRelativo) {
  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const violacoes = [];
  let totalItens = 0;

  for (const { inicio, tag } of extrairTagsAberturaJsx(limpo, '[a-zA-Z][a-zA-Z0-9]*')) {
    const roleMatch = /\brole\s*=\s*(?:["'](tab|radio)["']|\{\s*["'](tab|radio)["']\s*\})/.exec(tag);
    if (!roleMatch) continue;
    totalItens += 1;
    const role = roleMatch[1] || roleMatch[2];
    const estadoAttr = role === 'tab' ? 'aria-selected' : 'aria-checked';
    const temEstado =
      role === 'tab' ? /\baria-selected\s*=/.test(tag) : /\baria-checked\s*=/.test(tag);
    const faltantes = [];
    if (!/\btabIndex\s*=/.test(tag)) faltantes.push('tabIndex');
    if (!temEstado) faltantes.push(estadoAttr);
    if (faltantes.length > 0) {
      const linha = limpo.slice(0, inicio).split(/\r?\n/).length;
      violacoes.push({
        arquivo: arquivoRelativo,
        linha,
        role,
        faltantes,
      });
    }
  }

  return { totalItens, violacoes };
}

function detectarAtributosPreviewEmIngles(conteudoJs, arquivoRelativo) {
  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const violacoes = [];
  const reLiteral = /(?:"([^"\\]*(?:\\.[^"\\]*)*)"|'([^'\\]*(?:\\.[^'\\]*)*)'|`([^`\\]*(?:\\.[^`\\]*)*)`)/g;

  for (const { inicio, tag } of extrairTagsAberturaJsx(limpo, '[a-zA-Z][a-zA-Z0-9]*')) {
    for (const { atributo, tipo, bruto } of extrairValoresAtributosJsx(tag, ['alt', 'title', 'aria-label'])) {
      const textos = tipo === 'string'
        ? [bruto]
        : [...bruto.matchAll(reLiteral)].map((m) => m[1] ?? m[2] ?? m[3] ?? '');
      if (textos.some((texto) => /\bpreview\b/i.test(texto))) {
        const linha = limpo.slice(0, inicio).split(/\r?\n/).length;
        violacoes.push({ arquivo: arquivoRelativo, linha, atributo });
      }
    }
  }

  return violacoes;
}

function detectarLabelsOrfaos(conteudoJs, arquivoRelativo) {
  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const violacoes = [];

  for (const { inicio, tag } of extrairTagsAberturaJsx(limpo, 'label')) {
    if (/\bhtmlFor\s*=/.test(tag) || /\/\s*>$/.test(tag)) continue;

    const afterOpen = inicio + tag.length;
    const closeIdx = limpo.indexOf('</label>', afterOpen);
    const body = closeIdx === -1 ? '' : limpo.slice(afterOpen, closeIdx);
    if (!/<(?:input|select|textarea|meter|output|progress)\b/.test(body)) {
      const linha = limpo.slice(0, inicio).split(/\r?\n/).length;
      violacoes.push({ arquivo: arquivoRelativo, linha });
    }
  }

  return violacoes;
}

function detectarHierarquiaHeadingsInvalida(conteudoJs, arquivoRelativo) {
  const ehPagina = arquivoRelativo.startsWith('pages/') && !arquivoRelativo.startsWith('pages/api/');
  const ehAdmin = arquivoRelativo.startsWith('components/Admin/') && arquivoRelativo !== 'components/Admin/withAdminAuth.js';
  const ehFeature = arquivoRelativo.startsWith('components/Features/');
  if (!ehPagina && !ehAdmin && !ehFeature) return [];

  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const headings = [...limpo.matchAll(/<h([1-6])(?=[\s>])/g)].map((m) => ({
    level: Number.parseInt(m[1], 10),
    index: m.index,
    linha: limpo.slice(0, m.index).split(/\r?\n/).length,
  }));

  if (headings.length === 0) return [];

  const violacoes = [];
  const niveis = [...new Set(headings.map((h) => h.level))].sort((a, b) => a - b);
  const primeiraLinhaPorNivel = new Map();
  for (const h of headings) {
    if (!primeiraLinhaPorNivel.has(h.level)) {
      primeiraLinhaPorNivel.set(h.level, h.linha);
    }
  }

  // Lacuna de níveis no mesmo arquivo (ex.: h2 -> h4 ou h1 -> h3)
  for (let i = 0; i < niveis.length - 1; i += 1) {
    if (niveis[i + 1] - niveis[i] > 1) {
      violacoes.push({
        arquivo: arquivoRelativo,
        linha: primeiraLinhaPorNivel.get(niveis[i + 1]),
        motivo: `Salto de nível h${niveis[i]} -> h${niveis[i + 1]}`,
      });
    }
  }

  if (ehAdmin && niveis[0] !== 2) {
    violacoes.push({
      arquivo: arquivoRelativo,
      linha: primeiraLinhaPorNivel.get(niveis[0]),
      motivo: `Subcomponente Admin deve iniciar em h2 (encontrado h${niveis[0]})`,
    });
  }

  if (ehPagina) {
    if (niveis[0] !== 1) {
      violacoes.push({
        arquivo: arquivoRelativo,
        linha: primeiraLinhaPorNivel.get(niveis[0]),
        motivo: `Página deve iniciar em h1 (encontrado h${niveis[0]})`,
      });
    }

    for (let i = 0; i < niveis.length - 1; i += 1) {
      const linhaAtual = primeiraLinhaPorNivel.get(niveis[i]);
      const linhaProx = primeiraLinhaPorNivel.get(niveis[i + 1]);
      if (linhaAtual > linhaProx) {
        violacoes.push({
          arquivo: arquivoRelativo,
          linha: linhaProx,
          motivo: `Inversão de primeira ocorrência: h${niveis[i + 1]} antes de h${niveis[i]}`,
        });
      }
    }

    for (let i = 0; i < headings.length - 1; i += 1) {
      const anterior = headings[i];
      const atual = headings[i + 1];
      if (anterior.level === 3 && atual.level === 2) {
        const entre = limpo.slice(anterior.index, atual.index);
        if (!/<\/section>|return\s*\(|\)\s*:\s*\(/.test(entre)) {
          violacoes.push({
            arquivo: arquivoRelativo,
            linha: atual.linha,
            motivo: 'Inversão h3 imediatamente seguido de h2 no mesmo bloco',
          });
        }
      }
    }
  }

  return violacoes;
}

function detectarHexesNaoAutorizados(conteudoCss, arquivoRelativo) {
  if (arquivoRelativo === 'pages/styles/variables.css') return [];
  const permitidos = HEXES_MARCA_PERMITIDOS[arquivoRelativo] || new Set();
  const semComentarios = conteudoCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const violacoes = [];

  semComentarios.split(/\r?\n/).forEach((linha, indice) => {
    const semUrls = linha.replace(/url\([^)]*\)/gi, '');
    for (const match of semUrls.matchAll(/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g)) {
      const hex = match[0].toLowerCase();
      if (!permitidos.has(hex)) {
        violacoes.push({
          arquivo: arquivoRelativo,
          linha: indice + 1,
          hex,
        });
      }
    }
  });

  return violacoes;
}

function normalizarValorTokenCss(valor) {
  return String(valor)
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/#([0-9a-fA-F]{3,8})\b/g, (_match, raw) => {
      if (raw.length === 3) {
        return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toLowerCase();
      }
      return `#${raw}`.toLowerCase();
    });
}

function normalizarHexLiteralParaComparacao(rawHex) {
  const raw = rawHex.slice(1).toLowerCase();
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`;
  }
  return `#${raw}`;
}

function resolverHexesPermitidosJs(arquivoRelativo, tokensGlobais) {
  const tokensPermitidos = HEXES_JS_TOKENS_PERMITIDOS[arquivoRelativo] || [];
  const conjunto = new Set();
  for (const token of tokensPermitidos) {
    conjunto.add(normalizarHex(`var(${token})`, tokensGlobais));
  }
  return conjunto;
}

function ehHexEmContextoVisualJs(linhaSemUrls, indiceHex, tamanhoHex) {
  const antes = linhaSemUrls.slice(0, indiceHex);
  const depois = linhaSemUrls.slice(indiceHex + tamanhoHex);

  if (/['"`]\s*$/.test(antes) && /^\s*['"`]/.test(depois)) {
    return true;
  }
  if (/:\s*$/.test(antes)) {
    return true;
  }
  if (
    /\b(?:color|background|background-color|backgroundColor|border(?:-[a-z]+)?|border(?:Top|Right|Bottom|Left)?Color|outline|outline-color|outlineColor|fill|stroke|stop-color|stopColor|box-shadow|boxShadow|text-shadow|textShadow|accent-color|accentColor|caret-color|caretColor|text-decoration-color|column-rule-color)\s*[:=]\s*[^;{}]*$/.test(
      antes
    )
  ) {
    return true;
  }
  if (/\b(?:linear-gradient|radial-gradient|conic-gradient|drop-shadow)\([^)]*$/.test(antes)) {
    return true;
  }
  return false;
}

function detectarHexesEFallbacksEmJs(conteudoJs, arquivoRelativo, tokensGlobais) {
  const limpo = removerComentariosJsPreservandoLinhas(conteudoJs);
  const hexesPermitidos = resolverHexesPermitidosJs(arquivoRelativo, tokensGlobais);
  const violacoes = [];
  const reVar = /var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*([^()]+(?:\([^()]*\)[^()]*)*))?\s*\)/g;
  const reHex = /(?<!&)#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![0-9a-fA-F_-])/g;

  limpo.split(/\r?\n/).forEach((linha, indice) => {
    const numeroLinha = indice + 1;
    const linhaSemVars = linha.replace(reVar, (match, token, fallback) => {
      if (!tokensGlobais.has(token)) {
        violacoes.push({
          tipo: 'js-var-unknown',
          arquivo: arquivoRelativo,
          linha: numeroLinha,
          token,
        });
      } else if (fallback !== undefined) {
        const valorEsperado = tokensGlobais.get(token);
        if (normalizarValorTokenCss(fallback) !== normalizarValorTokenCss(valorEsperado)) {
          violacoes.push({
            tipo: 'js-var-fallback-drift',
            arquivo: arquivoRelativo,
            linha: numeroLinha,
            token,
            fallback: fallback.trim(),
            esperado: valorEsperado,
          });
        }
      }
      return ' '.repeat(match.length);
    });

    const linhaSemUrls = linhaSemVars
      .replace(/url\([^)]*\)/gi, '')
      .replace(/https?:\/\/[^\s'"`)]+/gi, '')
      .replace(/\bhref\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');

    for (const match of linhaSemUrls.matchAll(reHex)) {
      if (!ehHexEmContextoVisualJs(linhaSemUrls, match.index, match[0].length)) continue;
      const hex = normalizarHexLiteralParaComparacao(match[0]);
      if (!hexesPermitidos.has(hex)) {
        violacoes.push({
          tipo: 'js-hex-nao-autorizado',
          arquivo: arquivoRelativo,
          linha: numeroLinha,
          hex,
        });
      }
    }
  });

  return violacoes;
}

describe('Higiene de CSS e Design System', () => {
  const variablesPath = path.join(RAIZ_PROJETO, 'pages/styles/variables.css');
  const variablesCss = fs.readFileSync(variablesPath, 'utf8');
  const tokensGlobais = extrairDefinicoesTokens(variablesCss);

  it('garante que todos os tokens var(--*) em todos os arquivos .css existem em variables.css ou localmente', () => {
    const arquivosCss = listarArquivosCss();
    expect(arquivosCss.length).toBeGreaterThanOrEqual(46);

    const todasViolacoes = [];
    for (const arquivoAbs of arquivosCss) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      todasViolacoes.push(...detectarTokensAusentes(conteudo, rel, tokensGlobais));
    }

    expect(todasViolacoes).toEqual([]);
  });

  it('ignora coverage-db/ e coverage/ na varredura de arquivos CSS mesmo quando os diretórios existem no disco', () => {
    const arquivosCss = listarArquivosCss();
    expect(arquivosCss.length).toBeGreaterThanOrEqual(46);
    for (const arquivoAbs of arquivosCss) {
      const rel = caminhoRelativo(arquivoAbs);
      expect(rel.startsWith('coverage-db/')).toBe(false);
      expect(rel.startsWith('coverage/')).toBe(false);
    }

    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'css-tokens-ignore-'));
    try {
      fs.mkdirSync(path.join(tempRoot, 'coverage-db', 'lcov-report'), { recursive: true });
      fs.mkdirSync(path.join(tempRoot, 'coverage', 'lcov-report'), { recursive: true });
      fs.mkdirSync(path.join(tempRoot, '.eslintcache'), { recursive: true });
      fs.mkdirSync(path.join(tempRoot, 'pages', 'styles'), { recursive: true });

      fs.writeFileSync(path.join(tempRoot, 'coverage-db', 'lcov-report', 'base.css'), 'body { color: #123456; }\n');
      fs.writeFileSync(path.join(tempRoot, 'coverage', 'lcov-report', 'prettify.css'), 'span { color: #abcdef; }\n');
      fs.writeFileSync(path.join(tempRoot, '.eslintcache', 'cached.css'), 'div { color: #000000; }\n');
      const legitCss = path.join(tempRoot, 'pages', 'styles', 'legit.module.css');
      fs.writeFileSync(legitCss, '.ok { color: var(--color-text-primary); }\n');

      expect(listarArquivosCss(tempRoot)).toEqual([legitCss]);
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it('sanidade do detector: reprova token inexistente e aceita token global ou local', () => {
    const cssInvalido = '.box {\n  border: 1px solid var(--token-inexistente-999);\n}\n';
    expect(detectarTokensAusentes(cssInvalido, 'exemplo.module.css', tokensGlobais)).toEqual([
      { arquivo: 'exemplo.module.css', linha: 2, token: '--token-inexistente-999' },
    ]);

    const cssValido = '.box {\n  --local-gap: 8px;\n  gap: var(--local-gap);\n  color: var(--color-text-primary);\n}\n';
    expect(detectarTokensAusentes(cssValido, 'exemplo.module.css', tokensGlobais)).toEqual([]);
  });

  it('garante política global contra regressão de estilo inline (style={{) em pages/ e components/', () => {
    const ignorar = new Set(['pages/api']);
    const arquivosJs = [
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'pages'), ['.js', '.jsx'], ignorar),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components'), ['.js', '.jsx'], ignorar),
    ];

    const arquivosZeroObrigatorio = [
      'components/Admin/AdminAudit.js',
      'components/Admin/AdminSales.js',
      'components/Admin/CrudTable.js',
      'components/Admin/Managers/CacheManager.js',
      'components/Features/Blog/BlogSection.js',
      'components/Features/Blog/PostCard.js',
      'components/Features/Music/MusicCard.js',
      'components/Features/Testimonials/index.js',
      'components/Features/Video/VideoCard.js',
      'components/UI/Input.js',
      'components/UI/Select.js',
      'components/UI/StateMessages.js',
      'components/UI/TextArea.js',
      'pages/checkout/[id].js',
      'pages/blog/[slug].js',
      'pages/404.js',
    ];
    for (const relZero of arquivosZeroObrigatorio) {
      expect(Object.prototype.hasOwnProperty.call(BASELINE_STYLE_INLINE, relZero)).toBe(false);
    }

    const violacoes = [];
    for (const arquivoAbs of arquivosJs) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarStyleInlineConteudo(conteudo, rel, BASELINE_STYLE_INLINE));
    }
    expect(violacoes).toEqual([]);

    // Sanidade do detector
    expect(
      detectarStyleInlineConteudo('<div style={{ color: "red" }} />', 'pages/nova-pagina.js', BASELINE_STYLE_INLINE)
    ).toEqual([{ arquivo: 'pages/nova-pagina.js', encontrado: 1, permitido: 0 }]);
  });

  it('garante contraste WCAG AA (>= 4.5:1) nos botões de marketplace em ProductCard.module.css', () => {
    const productCardCss = fs.readFileSync(
      path.join(RAIZ_PROJETO, 'components/Features/Products/styles/ProductCard.module.css'),
      'utf8'
    );
    verificarContrasteClasseCss(productCardCss, ['.linkMercadoLivre', '.linkShopee', '.linkAmazon'], tokensGlobais);
  });

  it('garante contraste WCAG AA (>= 4.5:1) nos botões de compartilhamento e data em pages/blog/Blog.module.css', () => {
    const blogCss = fs.readFileSync(
      path.join(RAIZ_PROJETO, 'pages/blog/Blog.module.css'),
      'utf8'
    );
    verificarContrasteClasseCss(
      blogCss,
      ['.shareFacebook', '.shareWhatsapp', '.shareInstagram'],
      tokensGlobais
    );
    verificarContrasteClasseCss(
      blogCss,
      ['.postDate'],
      tokensGlobais,
      normalizarHex('var(--color-bg-secondary)', tokensGlobais)
    );
  });

  it('garante contraste WCAG AA (>= 4.5:1) nas 8 barras de Distribuição de Conteúdo em AdminDashboard.js', () => {
    const dashboardJs = fs.readFileSync(
      path.join(RAIZ_PROJETO, 'components/Admin/AdminDashboard.js'),
      'utf8'
    );
    const coresBarras = [...dashboardJs.matchAll(/color:\s*['"](var\(--[a-zA-Z0-9_-]+\))['"]/g)].map(
      (m) => m[1]
    );
    expect(coresBarras).toHaveLength(8);

    const textoHex = normalizarHex('var(--color-text-inverse)', tokensGlobais);
    for (const corToken of coresBarras) {
      const fundoHex = normalizarHex(corToken, tokensGlobais);
      expect(razaoContraste(textoHex, fundoHex)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('garante contraste WCAG AA (>= 4.5:1) nos variants solid de components/UI/Alert.module.css', () => {
    const alertCss = fs.readFileSync(
      path.join(RAIZ_PROJETO, 'components/UI/Alert.module.css'),
      'utf8'
    );
    verificarContrasteClasseCss(
      alertCss,
      ['.solid.info', '.solid.success', '.solid.warning', '.solid.error'],
      tokensGlobais
    );
  });

  it('proíbe outline: none ou outline: 0 dentro de seletores :focus / :focus-visible em todos os .css', () => {
    const arquivosCss = listarArquivosCss();
    expect(arquivosCss.length).toBeGreaterThanOrEqual(46);

    const violacoes = [];
    for (const arquivoAbs of arquivosCss) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarFocusSemOutline(conteudo, rel));
    }

    expect(violacoes).toEqual([]);

    // Sanidade do detector
    const cssInvalido = '.btn:focus-visible { outline: none; }';
    expect(detectarFocusSemOutline(cssInvalido, 'exemplo.module.css')).toEqual([
      { arquivo: 'exemplo.module.css', seletor: '.btn:focus-visible' },
    ]);

    const cssValido = '.btn:focus-visible { outline: 2px solid var(--color-focus-primary); box-shadow: var(--color-focus-ring); }';
    expect(detectarFocusSemOutline(cssValido, 'exemplo.module.css')).toEqual([]);
  });

  it('exige restauração de foco no mesmo arquivo para qualquer seletor base com outline: none ou outline: 0', () => {
    const arquivosCss = listarArquivosCss();
    const violacoes = [];

    for (const arquivoAbs of arquivosCss) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarBaseOutlineSemRestauracao(conteudo, rel));
    }

    expect(violacoes).toEqual([]);

    // Sanidade do detector
    expect(
      detectarBaseOutlineSemRestauracao('.campo { outline: none; }', 'exemplo.module.css')
    ).toEqual([{ arquivo: 'exemplo.module.css', seletor: '.campo' }]);

    expect(
      detectarBaseOutlineSemRestauracao(
        '.campo { outline: none; }\n.campo:focus-visible { outline: 2px solid var(--color-focus-primary); box-shadow: var(--color-focus-ring); }',
        'exemplo.module.css'
      )
    ).toEqual([]);
  });

  it('garante par de foco duplo (outline + halo) em TODOS os arquivos .css do repositório', () => {
    const arquivosCss = listarArquivosCss();
    expect(arquivosCss.length).toBeGreaterThanOrEqual(46);

    const violacoes = [];
    let totalBlocosFocus = 0;

    for (const arquivoAbs of arquivosCss) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      totalBlocosFocus += extrairBlocosFocus(conteudo).length;
      violacoes.push(...detectarFocoDuploAusente(conteudo, rel));
    }

    expect(totalBlocosFocus).toBeGreaterThan(20);
    expect(violacoes).toEqual([]);

    // Sanidade do detector
    const cssSemHalo = '.btn:focus-visible { outline: 2px solid var(--color-focus-primary); }';
    expect(detectarFocoDuploAusente(cssSemHalo, 'exemplo.module.css')).toEqual([
      {
        arquivo: 'exemplo.module.css',
        seletor: '.btn:focus-visible',
        temOutline: true,
        temHalo: false,
      },
    ]);
  });

  it('proíbe --color-text-tertiary em textos informativos e controles ativos fora de placeholders/desabilitados', () => {
    const arquivosCss = listarArquivosCss();
    const violacoes = [];

    for (const arquivoAbs of arquivosCss) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarTextoTerciarioIndevido(conteudo, rel));
    }

    expect(violacoes).toEqual([]);

    // Sanidade do detector
    expect(
      detectarTextoTerciarioIndevido('.legenda { color: var(--color-text-tertiary); }', 'exemplo.module.css')
    ).toEqual([{ arquivo: 'exemplo.module.css', seletor: '.legenda' }]);

    expect(
      detectarTextoTerciarioIndevido(
        '.campo::placeholder { color: var(--color-text-tertiary); }\n.btn:disabled { color: var(--color-text-tertiary); }',
        'exemplo.module.css'
      )
    ).toEqual([]);
  });

  it('garante guard global prefers-reduced-motion: reduce em pages/styles/globals.css', () => {
    const globalsCss = fs.readFileSync(path.join(RAIZ_PROJETO, 'pages/styles/globals.css'), 'utf8');
    const blocoMedia = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{([\s\S]*)\}/.exec(globalsCss);

    expect(blocoMedia).not.toBeNull();
    expect(blocoMedia[1]).toMatch(/animation-duration:\s*0\.01ms/);
    expect(blocoMedia[1]).toMatch(/transition-duration:\s*0\.01ms/);
    expect(blocoMedia[1]).toMatch(/scroll-behavior:\s*auto/);
  });

  it('exige skip-link apontando para #main-content em toda página com <main>', () => {
    const arquivosPaginas = listarArquivosPorExtensao(
      path.join(RAIZ_PROJETO, 'pages'),
      ['.js', '.jsx'],
      new Set(['pages/api'])
    );
    expect(arquivosPaginas.length).toBeGreaterThanOrEqual(8);

    const violacoes = [];
    for (const arquivoAbs of arquivosPaginas) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarSkipLinkAusenteEmPagina(conteudo, rel));
    }
    expect(violacoes).toEqual([]);

    // Sanidade do detector
    expect(
      detectarSkipLinkAusenteEmPagina('<main id="main-content">Conteúdo</main>', 'pages/exemplo.js')
    ).toEqual([{ arquivo: 'pages/exemplo.js', temSkipLink: false, temDestinoMain: true }]);
    expect(
      detectarSkipLinkAusenteEmPagina(
        '<a href="#main-content" className="skip-link">Pular</a><main>Conteúdo</main>',
        'pages/exemplo.js'
      )
    ).toEqual([{ arquivo: 'pages/exemplo.js', temSkipLink: true, temDestinoMain: false }]);
    expect(
      detectarSkipLinkAusenteEmPagina(
        '<a href="#main-content" className="skip-link">Pular</a><main id="main-content">Conteúdo</main>',
        'pages/exemplo.js'
      )
    ).toEqual([]);
    expect(
      detectarSkipLinkAusenteEmPagina('<div>Sem main</div>', 'pages/exemplo.js')
    ).toEqual([]);
  });

  it('garante que todo <Button> em páginas e features públicas tenha alvo >= 44px', () => {
    const arquivosPublicos = [
      ...listarArquivosPorExtensao(
        path.join(RAIZ_PROJETO, 'pages'),
        ['.js', '.jsx'],
        new Set(['pages/api'])
      ),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components', 'Features'), ['.js', '.jsx']),
    ];

    const violacoes = [];
    for (const arquivoAbs of arquivosPublicos) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarButtonPublicoAbaixoDe44px(conteudo, rel));
    }
    expect(violacoes).toEqual([]);

    // Sanidade do detector (inclui expressão com =>, size="sm", size="md" sem touchButton e default sem size)
    const cssMock = new Map([['styles', { existe: true, conteudo: '.touchButton { min-height: 44px; }\n.plain { color: red; }' }]]);
    expect(
      detectarButtonPublicoAbaixoDe44px(
        '<Button onClick={() => fn(1 > 0)} size="sm">Ação</Button>',
        'pages/minha-conta.js',
        cssMock
      )
    ).toEqual([{ arquivo: 'pages/minha-conta.js', linha: 1, size: 'sm', motivo: 'size="sm" (< 44px)' }]);
    expect(
      detectarButtonPublicoAbaixoDe44px(
        '<Button size="sm" className={styles.touchButton}>Ação</Button>',
        'pages/minha-conta.js',
        cssMock
      )
    ).toEqual([{ arquivo: 'pages/minha-conta.js', linha: 1, size: 'sm', motivo: 'size="sm" (< 44px)' }]);
    expect(
      detectarButtonPublicoAbaixoDe44px(
        '<Button variant="secondary" size="md" className={styles.plain}>Ação</Button>',
        'pages/checkout/[id].js',
        cssMock
      )
    ).toEqual([
      {
        arquivo: 'pages/checkout/[id].js',
        linha: 1,
        size: 'md',
        motivo: 'Button público sem size="lg"/"xl" e sem classe com min-height >= 44px',
      },
    ]);
    expect(
      detectarButtonPublicoAbaixoDe44px(
        '<Button variant="secondary">Sem size</Button>',
        'components/Features/Products/ProductCard.js',
        cssMock
      )
    ).toEqual([
      {
        arquivo: 'components/Features/Products/ProductCard.js',
        linha: 1,
        size: 'md',
        motivo: 'Button público sem size="lg"/"xl" e sem classe com min-height >= 44px',
      },
    ]);
    expect(
      detectarButtonPublicoAbaixoDe44px(
        '<Button size="md" className={styles.touchButton}>Ação</Button>',
        'pages/minha-conta.js',
        cssMock
      )
    ).toEqual([]);
    expect(
      detectarButtonPublicoAbaixoDe44px(
        '<Button size="lg">Enviar</Button>',
        'pages/entrar.js',
        cssMock
      )
    ).toEqual([]);
  });

  it('proíbe hexes literais fora de variables.css exceto marcas externas autorizadas', () => {
    const arquivosCss = listarArquivosCss();
    expect(arquivosCss.length).toBeGreaterThanOrEqual(46);

    const violacoes = [];
    for (const arquivoAbs of arquivosCss) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarHexesNaoAutorizados(conteudo, rel));
    }
    expect(violacoes).toEqual([]);

    // Sanidade do detector
    expect(
      detectarHexesNaoAutorizados('.box { background-color: #e5e5e5; }', 'components/Layout/Stack.module.css')
    ).toEqual([{ arquivo: 'components/Layout/Stack.module.css', linha: 1, hex: '#e5e5e5' }]);
    expect(
      detectarHexesNaoAutorizados('.btn { background-color: #1db954; }', 'pages/styles/CustomerPages.module.css')
    ).toEqual([{ arquivo: 'pages/styles/CustomerPages.module.css', linha: 1, hex: '#1db954' }]);
    expect(
      detectarHexesNaoAutorizados(
        '.spotifyButton { background-color: #1DB954; }',
        'components/Features/Music/styles/MusicCard.module.css'
      )
    ).toEqual([]);
    expect(
      detectarHexesNaoAutorizados('.box { background-color: var(--color-border-light); }', 'components/Layout/Stack.module.css')
    ).toEqual([]);
  });

  it('proíbe rgba() literal nos CSS Modules de components/UI/', () => {
    const uiCssFiles = listarArquivosCss(path.join(RAIZ_PROJETO, 'components', 'UI'));
    expect(uiCssFiles.length).toBeGreaterThanOrEqual(12);

    const ocorrencias = [];
    for (const arquivoAbs of uiCssFiles) {
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      if (/\brgba\s*\(/i.test(conteudo)) {
        ocorrencias.push(caminhoRelativo(arquivoAbs));
      }
    }
    expect(ocorrencias).toEqual([]);
  });

  it('proíbe <a> e <Link> sem className sob globals.css e exige actionLink nos comprovantes Mercado Pago', () => {
    const arquivosJs = [
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'pages'), ['.js', '.jsx'], new Set(['pages/api'])),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components'), ['.js', '.jsx'], new Set(['pages/api'])),
    ];

    const violacoes = [];
    for (const arquivoAbs of arquivosJs) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarLinksSemClasse(conteudo, rel));
    }
    expect(violacoes).toEqual([]);

    // Garante que a exceção única (pages/login.js) segue estilizada em Login.module.css
    const loginCss = fs.readFileSync(path.join(RAIZ_PROJETO, 'pages/styles/Login.module.css'), 'utf8');
    expect(loginCss).toMatch(/\.summaryList a\s*\{[^}]*text-decoration:\s*underline/);
    expect(loginCss).toMatch(/\.summaryList a\s*\{[^}]*color:\s*var\(--color-error-800\)/);

    // Garante paridade de .actionLink nos links externos do Mercado Pago em Minha Conta e Checkout
    for (const arquivoMp of ['pages/minha-conta.js', 'pages/checkout/[id].js']) {
      const srcMp = fs.readFileSync(path.join(RAIZ_PROJETO, arquivoMp), 'utf8');
      const tagsLinkMp = extrairTagsAberturaJsx(srcMp, 'a').filter(({ tag }) =>
        tag.includes('normalizeMercadoPagoTicketUrl')
      );
      expect(tagsLinkMp.length).toBeGreaterThanOrEqual(2);
      for (const { tag } of tagsLinkMp) {
        expect(tag).toContain('styles.actionLink');
      }
    }

    // Sanidade do detector (ignora comentários JSDoc e reprova <a>/<Link> nus)
    expect(
      detectarLinksSemClasse('<Link href="/">Produtos</Link>\n<a href="https://exemplo.com">Abrir</a>', 'pages/minha-conta.js')
    ).toEqual([
      { arquivo: 'pages/minha-conta.js', linha: 1, tagName: 'Link' },
      { arquivo: 'pages/minha-conta.js', linha: 2, tagName: 'a' },
    ]);
    expect(
      detectarLinksSemClasse('/** renderiza <a> */ \n<Link href="/" className={styles.inlineLink}>Produtos</Link>', 'pages/minha-conta.js')
    ).toEqual([]);
  });

  it('garante integridade global de nomes AppIcon e classes CSS Modules em pages/ e components/', () => {
    const iconesValidos = extrairNomesIconesValidados();
    const arquivosJs = [
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'pages'), ['.js', '.jsx'], new Set(['pages/api'])),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components'), ['.js', '.jsx'], new Set(['pages/api'])),
    ];

    const violacoes = [];
    for (const arquivoAbs of arquivosJs) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarIconesOuClassesInvalidas(conteudo, rel, iconesValidos));
    }
    expect(violacoes).toEqual([]);

    // Sanidade do detector
    const cssFake = new Map([
      ['styles', { existe: true, caminhoImport: './x.module.css', classes: new Set(['card']) }],
    ]);
    expect(
      detectarIconesOuClassesInvalidas(
        '<AppIcon name="iconeFantasma" /><div className={styles.naoExiste} />',
        'pages/exemplo.js',
        iconesValidos,
        cssFake
      )
    ).toEqual([
      { tipo: 'icon', arquivo: 'pages/exemplo.js', linha: 1, nome: 'iconeFantasma' },
      { tipo: 'css-class', arquivo: 'pages/exemplo.js', linha: 1, nome: 'styles.naoExiste' },
    ]);
    expect(
      detectarIconesOuClassesInvalidas(
        '<AppIcon name="search" /><div className={styles.card} />',
        'pages/exemplo.js',
        iconesValidos,
        cssFake
      )
    ).toEqual([]);
  });

  it('exige aria-label/aria-labelledby em <table> e scope em <th> em pages/ e components/', () => {
    const arquivosJs = [
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'pages'), ['.js', '.jsx'], new Set(['pages/api'])),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components'), ['.js', '.jsx'], new Set(['pages/api'])),
    ];

    const violacoes = [];
    for (const arquivoAbs of arquivosJs) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarTabelasSemSemantica(conteudo, rel));
    }
    expect(violacoes).toEqual([]);

    // Sanidade do detector
    expect(
      detectarTabelasSemSemantica('<table><thead><tr><th>ID</th></tr></thead></table>', 'components/Admin/Exemplo.js')
    ).toEqual([
      { tipo: 'table-aria', arquivo: 'components/Admin/Exemplo.js', linha: 1 },
      { tipo: 'th-scope', arquivo: 'components/Admin/Exemplo.js', linha: 1 },
    ]);
    expect(
      detectarTabelasSemSemantica('<table aria-label="Pedidos"><thead><tr><th scope="col">ID</th></tr></thead></table>', 'components/Admin/Exemplo.js')
    ).toEqual([]);
  });

  it('exige aria-label/aria-labelledby em tablist/radiogroup e roving tabindex + estado ARIA em role="tab"/role="radio" em pages/ e components/', () => {
    const arquivosJs = [
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'pages'), ['.js', '.jsx'], new Set(['pages/api'])),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components'), ['.js', '.jsx'], new Set(['pages/api'])),
    ];

    const violacoes = [];
    const violacoesItens = [];
    let totalGrupos = 0;
    let totalItens = 0;
    for (const arquivoAbs of arquivosJs) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      const res = detectarGruposAriaSemNome(conteudo, rel);
      totalGrupos += res.totalGrupos;
      violacoes.push(...res.violacoes);
      const resItens = detectarItensAriaSemRoving(conteudo, rel);
      totalItens += resItens.totalItens;
      violacoesItens.push(...resItens.violacoes);
    }

    expect(totalGrupos).toBeGreaterThanOrEqual(8);
    expect(violacoes).toEqual([]);
    expect(totalItens).toBeGreaterThanOrEqual(8);
    expect(violacoesItens).toEqual([]);

    // Sanidade do detector de grupos
    expect(
      detectarGruposAriaSemNome('<div role="tablist" />', 'components/Features/ContentTabs/index.js').violacoes
    ).toEqual([{ arquivo: 'components/Features/ContentTabs/index.js', linha: 1, role: 'tablist' }]);
    expect(
      detectarGruposAriaSemNome('<div role="radiogroup" />', 'pages/checkout/[id].js').violacoes
    ).toEqual([{ arquivo: 'pages/checkout/[id].js', linha: 1, role: 'radiogroup' }]);
    expect(
      detectarGruposAriaSemNome(
        '<div role="tablist" aria-label="Seções" />\n<div role="radiogroup" aria-labelledby="pay-title" />',
        'exemplo.js'
      ).violacoes
    ).toEqual([]);

    // Sanidade do detector de itens tab/radio
    expect(
      detectarItensAriaSemRoving('<button role="tab" aria-selected={true} />', 'exemplo-tab.js').violacoes
    ).toEqual([{ arquivo: 'exemplo-tab.js', linha: 1, role: 'tab', faltantes: ['tabIndex'] }]);
    expect(
      detectarItensAriaSemRoving('<button role="tab" tabIndex={0} />', 'exemplo-tab.js').violacoes
    ).toEqual([{ arquivo: 'exemplo-tab.js', linha: 1, role: 'tab', faltantes: ['aria-selected'] }]);
    expect(
      detectarItensAriaSemRoving('<button role="radio" aria-checked={false} />', 'exemplo-radio.js').violacoes
    ).toEqual([{ arquivo: 'exemplo-radio.js', linha: 1, role: 'radio', faltantes: ['tabIndex'] }]);
    expect(
      detectarItensAriaSemRoving('<button role="radio" tabIndex={-1} />', 'exemplo-radio.js').violacoes
    ).toEqual([{ arquivo: 'exemplo-radio.js', linha: 1, role: 'radio', faltantes: ['aria-checked'] }]);
    expect(
      detectarItensAriaSemRoving(
        '<button role="tab" tabIndex={0} aria-selected={true} />\n<button role="radio" tabIndex={-1} aria-checked={false} />',
        'exemplo-ok.js'
      ).violacoes
    ).toEqual([]);
  });

  it('proíbe "Preview" em inglês em atributos alt/title/aria-label em pages/ e components/', () => {
    const arquivosJs = [
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'pages'), ['.js', '.jsx'], new Set(['pages/api'])),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components'), ['.js', '.jsx'], new Set(['pages/api'])),
    ];

    const violacoes = [];
    for (const arquivoAbs of arquivosJs) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarAtributosPreviewEmIngles(conteudo, rel));
    }

    expect(violacoes).toEqual([]);

    // Sanidade do detector (inclui template literal aninhado e preservação de className/comentário)
    expect(
      detectarAtributosPreviewEmIngles(
        '<iframe title="Preview do vídeo" />\n<img alt={multiple ? `Preview ${index + 1}` : "Preview"} />',
        'components/Admin/fields/Exemplo.js'
      )
    ).toEqual([
      { arquivo: 'components/Admin/fields/Exemplo.js', linha: 1, atributo: 'title' },
      { arquivo: 'components/Admin/fields/Exemplo.js', linha: 2, atributo: 'alt' },
    ]);
    expect(
      detectarAtributosPreviewEmIngles(
        '// alt="Preview"\n<img className={styles.previewImage} alt={multiple ? `Pré-visualização ${i + 1}` : "Pré-visualização"} title="Pré-visualização do vídeo" />',
        'components/Admin/fields/Exemplo.js'
      )
    ).toEqual([]);
  });

  it('proíbe <label> órfão sem htmlFor nem controle aninhado em pages/ e components/', () => {
    const arquivosJs = [
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'pages'), ['.js', '.jsx'], new Set(['pages/api'])),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components'), ['.js', '.jsx'], new Set(['pages/api'])),
    ];

    const violacoes = [];
    for (const arquivoAbs of arquivosJs) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarLabelsOrfaos(conteudo, rel));
    }

    expect(violacoes).toEqual([]);

    // Sanidade do detector
    expect(
      detectarLabelsOrfaos(
        '<label>Pré-visualização</label>\n<label id="grp">Grupo</label><div role="group" aria-labelledby="grp" />',
        'components/Admin/fields/Exemplo.js'
      )
    ).toEqual([
      { arquivo: 'components/Admin/fields/Exemplo.js', linha: 1 },
      { arquivo: 'components/Admin/fields/Exemplo.js', linha: 2 },
    ]);
    expect(
      detectarLabelsOrfaos(
        '<label htmlFor="campo">Nome</label>\n<label><input type="checkbox" /> Opção</label>',
        'components/Admin/Exemplo.js'
      )
    ).toEqual([]);
  });

  it('garante hierarquia semântica de headings (sem saltos nem inversões) em pages/, components/Admin/ e components/Features/', () => {
    const arquivosJs = [
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'pages'), ['.js', '.jsx'], new Set(['pages/api'])),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components', 'Admin'), ['.js', '.jsx']),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components', 'Features'), ['.js', '.jsx']),
    ];

    const violacoes = [];
    for (const arquivoAbs of arquivosJs) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarHierarquiaHeadingsInvalida(conteudo, rel));
    }

    expect(violacoes).toEqual([]);

    // Sanidade do detector: salto h2 -> h4, subaba admin iniciando em h3 e inversão h1 -> h3 -> h2
    expect(
      detectarHierarquiaHeadingsInvalida(
        '<section><h2>Dicas</h2><h4>Autor</h4></section>',
        'components/Features/Testimonials/index.js'
      )
    ).toEqual([
      {
        arquivo: 'components/Features/Testimonials/index.js',
        linha: 1,
        motivo: 'Salto de nível h2 -> h4',
      },
    ]);
    expect(
      detectarHierarquiaHeadingsInvalida(
        '<div><h3>Carregando...</h3></div>',
        'components/Admin/AdminUsers.js'
      )
    ).toEqual([
      {
        arquivo: 'components/Admin/AdminUsers.js',
        linha: 1,
        motivo: 'Subcomponente Admin deve iniciar em h2 (encontrado h3)',
      },
    ]);
    expect(
      detectarHierarquiaHeadingsInvalida(
        '<main><h1>Admin</h1><h2>Ok</h2><div className={styles.preview}><h3>Visualização</h3><div><h2>{title}</h2></div></div></main>',
        'pages/admin.js'
      )
    ).toEqual([
      {
        arquivo: 'pages/admin.js',
        linha: 1,
        motivo: 'Inversão h3 imediatamente seguido de h2 no mesmo bloco',
      },
    ]);
    // Helper com h3 declarado acima do return principal com h2 deve passar
    expect(
      detectarHierarquiaHeadingsInvalida(
        'const renderCard = () => <h3>Card</h3>;\nexport default function Tool() { return <div><h2>Tool</h2>{renderCard()}</div>; }',
        'components/Admin/Tools/IntegrityCheck.js'
      )
    ).toEqual([]);
    expect(
      detectarHierarquiaHeadingsInvalida(
        '<main><h1>Título</h1><h2>Seção</h2><h3>Subseção</h3></main>',
        'pages/exemplo.js'
      )
    ).toEqual([]);
  });

  it('valida fallbacks var(--token, fallback), veta hexes avulsos em JS/JSX e garante contraste AA nos pares JS/SVG', () => {
    const arquivosJs = [
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'pages'), ['.js', '.jsx']),
      ...listarArquivosPorExtensao(path.join(RAIZ_PROJETO, 'components'), ['.js', '.jsx']),
    ];
    expect(arquivosJs.length).toBeGreaterThanOrEqual(100);

    const relsVarredura = new Set(arquivosJs.map((arq) => caminhoRelativo(arq)));
    for (const arquivoChave of [
      'components/Performance/styles/criticalCSSRaw.js',
      'components/Performance/LazyIframe.js',
      'pages/_app.js',
      'pages/_document.js',
      'pages/api/placeholder-image.js',
    ]) {
      expect(relsVarredura.has(arquivoChave)).toBe(true);
    }

    for (const arquivoSemExcecao of [
      'components/Performance/styles/criticalCSSRaw.js',
      'pages/_app.js',
      'components/Performance/LazyIframe.js',
    ]) {
      expect(Object.prototype.hasOwnProperty.call(HEXES_JS_TOKENS_PERMITIDOS, arquivoSemExcecao)).toBe(false);
    }

    const violacoes = [];
    for (const arquivoAbs of arquivosJs) {
      const rel = caminhoRelativo(arquivoAbs);
      const conteudo = fs.readFileSync(arquivoAbs, 'utf8');
      violacoes.push(...detectarHexesEFallbacksEmJs(conteudo, rel, tokensGlobais));
    }
    expect(violacoes).toEqual([]);

    // Contraste WCAG AA (>= 4,5:1) nos pares visuais em JS/SVG
    const appJs = fs.readFileSync(path.join(RAIZ_PROJETO, 'pages/_app.js'), 'utf8');
    expect(appJs).toContain('var(--color-success-100, #d1fae5)');
    expect(appJs).toContain('var(--color-success-800, #065f46)');
    expect(appJs).toContain('var(--color-error-100, #fee2e2)');
    expect(appJs).toContain('var(--color-error-800, #991b1b)');
    expect(
      razaoContraste(
        normalizarHex('var(--color-success-800)', tokensGlobais),
        normalizarHex('var(--color-success-100)', tokensGlobais)
      )
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      razaoContraste(
        normalizarHex('var(--color-error-800)', tokensGlobais),
        normalizarHex('var(--color-error-100)', tokensGlobais)
      )
    ).toBeGreaterThanOrEqual(4.5);

    const placeholderJs = fs.readFileSync(path.join(RAIZ_PROJETO, 'pages/api/placeholder-image.js'), 'utf8');
    const rectFill = /<rect\b[^>]*fill="([^"]+)"/.exec(placeholderJs);
    const textFills = [...placeholderJs.matchAll(/<text\b[^>]*fill="([^"]+)"/g)];
    expect(rectFill).not.toBeNull();
    expect(textFills.length).toBeGreaterThanOrEqual(2);
    for (const [, textColor] of textFills) {
      expect(razaoContraste(normalizarHex(textColor, tokensGlobais), normalizarHex(rectFill[1], tokensGlobais))).toBeGreaterThanOrEqual(4.5);
    }

    const criticalCssJs = fs.readFileSync(
      path.join(RAIZ_PROJETO, 'components/Performance/styles/criticalCSSRaw.js'),
      'utf8'
    );
    expect(criticalCssJs).toContain('color:var(--color-text-primary, #171717);');
    expect(criticalCssJs).toContain('background:var(--color-bg-primary, #fafafa);');
    expect(criticalCssJs).toContain('background:var(--color-bg-inverse, #171717);');
    expect(criticalCssJs).toContain('color:var(--color-text-inverse, #fafafa);');
    expect(
      razaoContraste(
        normalizarHex('var(--color-text-primary)', tokensGlobais),
        normalizarHex('var(--color-bg-primary)', tokensGlobais)
      )
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      razaoContraste(
        normalizarHex('var(--color-text-inverse)', tokensGlobais),
        normalizarHex('var(--color-bg-inverse)', tokensGlobais)
      )
    ).toBeGreaterThanOrEqual(4.5);

    // Sanidade do detector
    expect(
      detectarHexesEFallbacksEmJs(
        'const css = `body{color:var(--color-text-primary, #333);}`;',
        'components/Performance/styles/criticalCSSRaw.js',
        tokensGlobais
      )
    ).toEqual([
      {
        tipo: 'js-var-fallback-drift',
        arquivo: 'components/Performance/styles/criticalCSSRaw.js',
        linha: 1,
        token: '--color-text-primary',
        fallback: '#333',
        esperado: '#171717',
      },
    ]);

    expect(
      detectarHexesEFallbacksEmJs(
        'const css = `background:linear-gradient(90deg,var(--color-bg-secondary, #f5f5f5) 25%,var(--color-bg-tertiary, #e0e0e0) 50%);`;',
        'components/Performance/styles/criticalCSSRaw.js',
        tokensGlobais
      )
    ).toEqual([
      {
        tipo: 'js-var-fallback-drift',
        arquivo: 'components/Performance/styles/criticalCSSRaw.js',
        linha: 1,
        token: '--color-bg-tertiary',
        fallback: '#e0e0e0',
        esperado: '#e5e5e5',
      },
    ]);

    expect(
      detectarHexesEFallbacksEmJs(
        'const css = `color:var(--token-inexistente, #171717);border:var(--token-inexistente);`;',
        'pages/_app.js',
        tokensGlobais
      )
    ).toEqual([
      {
        tipo: 'js-var-unknown',
        arquivo: 'pages/_app.js',
        linha: 1,
        token: '--token-inexistente',
      },
      {
        tipo: 'js-var-unknown',
        arquivo: 'pages/_app.js',
        linha: 1,
        token: '--token-inexistente',
      },
    ]);

    expect(
      detectarHexesEFallbacksEmJs(
        [
          'const a = `background:#000;`;',
          "const b = { backgroundColor: '#1a1a1a', border: '1px solid #ccc' };",
          '<rect fill="#ff0000" />',
          '<meta name="theme-color" content="#2c3e50" />',
        ].join('\n'),
        'components/Exemplo.js',
        tokensGlobais
      )
    ).toEqual([
      { tipo: 'js-hex-nao-autorizado', arquivo: 'components/Exemplo.js', linha: 1, hex: '#000000' },
      { tipo: 'js-hex-nao-autorizado', arquivo: 'components/Exemplo.js', linha: 2, hex: '#1a1a1a' },
      { tipo: 'js-hex-nao-autorizado', arquivo: 'components/Exemplo.js', linha: 2, hex: '#cccccc' },
      { tipo: 'js-hex-nao-autorizado', arquivo: 'components/Exemplo.js', linha: 3, hex: '#ff0000' },
      { tipo: 'js-hex-nao-autorizado', arquivo: 'components/Exemplo.js', linha: 4, hex: '#2c3e50' },
    ]);

    expect(
      detectarHexesEFallbacksEmJs(
        '<rect fill="#ff0000" />',
        'pages/api/placeholder-image.js',
        tokensGlobais
      )
    ).toEqual([
      {
        tipo: 'js-hex-nao-autorizado',
        arquivo: 'pages/api/placeholder-image.js',
        linha: 1,
        hex: '#ff0000',
      },
    ]);

    expect(
      detectarHexesEFallbacksEmJs(
        '<meta name="theme-color" content="#2c3e50" />',
        'pages/_document.js',
        tokensGlobais
      )
    ).toEqual([
      {
        tipo: 'js-hex-nao-autorizado',
        arquivo: 'pages/_document.js',
        linha: 1,
        hex: '#2c3e50',
      },
    ]);

    expect(
      detectarHexesEFallbacksEmJs(
        [
          'const okFocus = `box-shadow:var(--color-focus-ring, 0 0 0 3px #bfdbfe);`;',
          'const okGrad = `background:linear-gradient(90deg,var(--color-bg-secondary, #f5f5f5) 25%,var(--color-bg-tertiary, #e5e5e5) 50%);`;',
          "const prosa = 'Pedido #123 com entidade &#160; e URL https://exemplo.com/#def123';",
          '<a href="#abc">Ir</a>',
          '// background: #ff0000',
          '/* color: #123456 */',
        ].join('\n'),
        'components/Exemplo.js',
        tokensGlobais
      )
    ).toEqual([]);

    expect(
      detectarHexesEFallbacksEmJs(
        '<meta name="theme-color" content="#fafafa" /><meta name="theme-color" content="#171717" />',
        'pages/_document.js',
        tokensGlobais
      )
    ).toEqual([]);

    expect(
      detectarHexesEFallbacksEmJs(
        '<rect fill="#e5e5e5" /><text fill="#525252">Ok</text>',
        'pages/api/placeholder-image.js',
        tokensGlobais
      )
    ).toEqual([]);
  });
});
