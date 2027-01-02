/** @jest-environment node */

import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from '@jest/globals';
import { permissionsList } from '../../../lib/domain/permissions.js';
import { AGENTES, deveExcluirDaCopia, exigirBaselineDaCopia, lerCertificado, validarCertificado } from '../../../scripts/bench/copia.js';

const ROOT_DIR = process.cwd();
const READ_FILE_FORMATTED_LIMIT = 46080;
const MAX_ARCH_LINE_LENGTH = 850;
const MAX_AGENTS_OWN_LINES = 105;

// Prova de cópia de medição = certificado válido com agente em `AGENTES` + ausência de
// `ground-truth.js` + baseline de cópia (`exigirBaselineDaCopia`: 1 commit, certificado
// commitado idêntico ao disco, `scripts/bench` limpo); certificado ausente/inválido ou
// qualquer condição falha ⇒ sem filtro (fail-closed). No repositório real nenhum filtro é
// aplicado. Só nesse modo `findBrokenRelativeLinks` ignora destinos excluídos pela cópia.
const CERT = lerCertificado(ROOT_DIR);
const AGENTE_CERT = CERT && typeof CERT.agente === 'string' && AGENTES.includes(CERT.agente) ? CERT.agente : null;
const CERT_VALIDO = AGENTE_CERT ? validarCertificado(CERT, AGENTE_CERT).length === 0 : false;
const TEM_GROUND_TRUTH = fs.existsSync(path.join(ROOT_DIR, 'scripts', 'bench', 'ground-truth.js'));
let BASELINE_OK = false;
if (CERT_VALIDO) {
  try { exigirBaselineDaCopia(ROOT_DIR); BASELINE_OK = true; } catch { BASELINE_OK = false; }
}
const COPIA_PROVADA = CERT_VALIDO && !TEM_GROUND_TRUTH && BASELINE_OK;

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function measureFormattedReadBytes(text) {
  return text
    .split(/\r?\n/)
    .reduce((total, line, idx) => total + Buffer.byteLength(`${idx + 1}: ${line}\n`, 'utf8'), 0);
}

function findLongLines(text, maxLen) {
  return text
    .split(/\r?\n/)
    .map((line, idx) => ({ line: idx + 1, length: line.length }))
    .filter((entry) => entry.length > maxLen);
}

function findBrokenRelativeLinks(relPath, text) {
  const dir = path.dirname(path.join(ROOT_DIR, relPath));
  const broken = [];
  const linkRegex = /\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = linkRegex.exec(text)) !== null) {
    const rawTarget = match[1].split('#')[0].trim();
    if (!rawTarget || /^(https?:|mailto:|conversation:|file:)/.test(rawTarget)) continue;
    const resolved = path.resolve(dir, rawTarget);
    if (!fs.existsSync(resolved)) {
      // Em cópia de medição provada (certificado válido), ignora só links cujo destino
      // relativo foi excluído pela política da cópia para este papel. Fail-closed: sem
      // certificado válido/agente inválido, nenhum filtro é aplicado.
      if (COPIA_PROVADA && AGENTE_CERT) {
        const relativo = path.relative(ROOT_DIR, resolved).split(path.sep).join('/');
        if (!relativo.startsWith('..') && deveExcluirDaCopia(relativo, AGENTE_CERT)) continue;
      }
      broken.push({ rawTarget, resolved });
    }
  }
  return broken;
}

describe('Higiene e contrato dos documentos de referência dos agentes', () => {
  it('AGENTS.md mantém concisão, blocos gerenciados pareados e zero links quebrados', () => {
    const relPath = 'AGENTS.md';
    const text = readRepoFile(relPath);
    const lines = text.split(/\r?\n/);

    const aiMemoryStartIdx = text.indexOf('<!-- ai-memory:start -->');
    expect(aiMemoryStartIdx).toBeGreaterThan(0);

    const ownLines = text.slice(0, aiMemoryStartIdx).trimEnd().split(/\r?\n/);
    expect(ownLines.length).toBeLessThanOrEqual(MAX_AGENTS_OWN_LINES);

    const headerLine4 = lines[3] || '';
    expect(headerLine4).toContain('ai-memory');
    expect(headerLine4).toContain('nextjs-agent-rules');
    expect(headerLine4).toContain('nextjs-agent-upgrade');
    expect(headerLine4).not.toContain('clonedeps');

    for (const [startMarker, endMarker] of [
      ['<!-- ai-memory:start -->', '<!-- ai-memory:end -->'],
      ['<!-- BEGIN:nextjs-agent-rules -->', '<!-- END:nextjs-agent-rules -->'],
      ['<!-- BEGIN:nextjs-agent-upgrade -->', '<!-- END:nextjs-agent-upgrade -->'],
    ]) {
      const startPos = text.indexOf(startMarker);
      const endPos = text.indexOf(endMarker);
      expect(startPos).toBeGreaterThanOrEqual(0);
      expect(endPos).toBeGreaterThan(startPos);
    }

    expect(findBrokenRelativeLinks(relPath, text)).toEqual([]);
  });

  it('ARQUITETURA_SITE_PRIVADO.md cabe em leitura única, mantém paridade de permissões/§8/§9 e zero links quebrados', () => {
    const relPath = 'docs/ARQUITETURA_SITE_PRIVADO.md';
    const text = readRepoFile(relPath);

    expect(measureFormattedReadBytes(text)).toBeLessThanOrEqual(READ_FILE_FORMATTED_LIMIT);
    expect(findLongLines(text, MAX_ARCH_LINE_LENGTH)).toEqual([]);

    const sec6Start = text.indexOf('## 6.');
    const sec7Start = text.indexOf('## 7.');
    const sec8Start = text.indexOf('## 8.');
    const sec9Start = text.indexOf('## 9. Regras de proteção do painel administrativo');

    expect(sec6Start).toBeGreaterThan(0);
    expect(sec7Start).toBeGreaterThan(sec6Start);
    expect(sec8Start).toBeGreaterThan(sec7Start);
    expect(sec9Start).toBeGreaterThan(sec8Start);

    const sec6 = text.slice(sec6Start, sec7Start);
    for (const permission of permissionsList) {
      expect(sec6).toContain(permission);
    }

    const sec8 = text.slice(sec8Start, sec9Start);
    for (let id = 1; id <= 25; id += 1) {
      expect(sec8).toMatch(new RegExp(`^\\|\\s*${id}\\s*\\|`, 'm'));
    }

    expect(text).not.toContain('home_title');
    expect(findBrokenRelativeLinks(relPath, text)).toEqual([]);
  });

  it('ARQUITETURA_SITE_PUBLICO.md cabe em leitura única, sincroniza cache: no-cache com os 6 consumidores e tem zero links quebrados', () => {
    const relPath = 'docs/ARQUITETURA_SITE_PUBLICO.md';
    const text = readRepoFile(relPath);

    expect(measureFormattedReadBytes(text)).toBeLessThanOrEqual(READ_FILE_FORMATTED_LIMIT);
    expect(findLongLines(text, MAX_ARCH_LINE_LENGTH)).toEqual([]);
    expect(text).toContain('## 8. Regras de proteção do site público');
    expect(text).toContain("cache: 'no-cache'");

    const sec2Start = text.indexOf('## 2.');
    const sec3Start = text.indexOf('## 3.');
    const sec7Start = text.indexOf('## 7.');
    const sec8Start = text.indexOf('## 8. Regras de proteção do site público');
    expect(sec2Start).toBeGreaterThan(0);
    expect(sec3Start).toBeGreaterThan(sec2Start);
    expect(sec7Start).toBeGreaterThan(sec3Start);
    expect(sec8Start).toBeGreaterThan(sec7Start);

    const sec2 = text.slice(sec2Start, sec3Start);
    for (const tabLabel of [
      'Reflexões & Estudos',
      'Em Desenvolvimento',
      'Músicas',
      'Vídeos',
      'Produtos Religiosos',
    ]) {
      expect(sec2).toContain(tabLabel);
    }

    const sec7 = text.slice(sec7Start, sec8Start);
    for (let id = 1; id <= 28; id += 1) {
      expect(sec7).toMatch(new RegExp(`^\\|\\s*${id}\\s*\\|`, 'm'));
    }

    const publicConsumers = [
      { label: 'BlogSection', file: 'components/Features/Blog/BlogSection.js' },
      { label: 'MusicGallery', file: 'components/Features/Music/MusicGallery.js' },
      { label: 'VideoGallery', file: 'components/Features/Video/VideoGallery.js' },
      { label: 'ProductList', file: 'components/Features/Products/ProductList.js' },
      { label: 'Testimonials', file: 'components/Features/Testimonials/index.js' },
      { label: 'pages/index.js', file: 'pages/index.js' },
    ];

    for (const consumer of publicConsumers) {
      expect(text).toContain(consumer.label);
      expect(readRepoFile(consumer.file)).toContain("cache: 'no-cache'");
    }

    expect(findBrokenRelativeLinks(relPath, text)).toEqual([]);
  });

  it('AGENTS.md e anexos slim impõem auditoria do arquivo completo, irmãos da pasta/família, backlogs e paridade Público ↔ Privado (anti-PR-05)', () => {
    const agents = readRepoFile('AGENTS.md');
    expect(agents).not.toContain('só no que mudou');
    expect(agents).toContain('arquivo de UI completo tocado');
    expect(agents).toContain('mesma pasta/família');
    expect(agents).toContain('backlog');
    expect(agents).toContain('módulo irmão do outro ambiente');
    expect(agents).toContain('PR-05');

    const oracleAppend = readRepoFile('.opencode/oh-my-opencode-slim/oracle_append.md');
    expect(oracleAppend).not.toContain('focado no diff');
    expect(oracleAppend).toContain('arquivo completo tocado');
    expect(oracleAppend).toContain('mesma pasta/família');
    expect(oracleAppend).toContain('backlog');
    expect(oracleAppend).toContain('Público ↔ Privado');
    expect(oracleAppend).toContain('PR-05');

    const designerAppend = readRepoFile('.opencode/oh-my-opencode-slim/designer_append.md');
    expect(designerAppend).toContain('arquivo completo tocado');
    expect(designerAppend).toContain('mesma pasta/família');
    expect(designerAppend).toContain('backlog');
    expect(designerAppend).toContain('Público ↔ Privado');

    const orchestratorAppend = readRepoFile('.opencode/oh-my-opencode-slim/orchestrator_append.md');
    expect(orchestratorAppend).toContain('arquivo completo tocado');
    expect(orchestratorAppend).toContain('mesma pasta/família');
    expect(orchestratorAppend).toContain('backlog');
    expect(orchestratorAppend).toContain('Público ↔ Privado');

    const fixerAppend = readRepoFile('.opencode/oh-my-opencode-slim/fixer_append.md');
    expect(fixerAppend).toContain('arquivo completo tocado');
    expect(fixerAppend).toContain('mesma pasta/família');
    expect(fixerAppend).toContain('backlog');
    expect(fixerAppend).toContain('PR-05');
  });

  it('consolida as proteções do Ciclo 6 em AGENTS.md, oracle_append.md e ARQUITETURA_SITE_PUBLICO.md', () => {
    const agents = readRepoFile('AGENTS.md');
    const ownAgents = agents.slice(0, agents.indexOf('<!-- ai-memory:start -->'));
    expect(ownAgents).toContain('conferir-fixer.js');
    expect(ownAgents).toContain('arvore.js');
    expect(ownAgents).toContain('--saida');
    expect(ownAgents).toContain('agent-docs-contract.test.js');
    expect(ownAgents).toContain('105');
    expect(ownAgents).toContain('46.080');
    expect(ownAgents).toContain('850');
    expect(ownAgents).toContain('*.db.test.js');
    expect(ownAgents).toContain('"0 skipped"');
    expect(ownAgents).toContain('ADR-0060');
    expect(ownAgents).toContain('jest.config.db.js');
    expect(ownAgents).toContain('return await');
    expect(ownAgents).toContain('open-code');
    // Versão vigente conferida por `ai-memory status`: ai-memory 3.7.5 (client) e ai-memory 3.7.5 (server).
    // AGENTS.md §3 evita pin numérico hardcoded de versão para não defasar em upgrades futuros.
    expect(ownAgents).not.toMatch(/ai-memory\s+\d+\.\d+(?:\.\d+)?/i);
    expect(ownAgents).toContain('reconcilie');

    const oracleAppend = readRepoFile('.opencode/oh-my-opencode-slim/oracle_append.md');
    expect(oracleAppend).toContain('conferir-fixer.js');

    const publicArch = readRepoFile('docs/ARQUITETURA_SITE_PUBLICO.md');
    expect(publicArch).toContain('.touchButton');
    expect(publicArch).toContain('≥ 44px');
    expect(publicArch).toContain('`size="sm"` é vedado');
    expect(publicArch).toContain('skip-link');
    expect(publicArch).toContain('#main-content');
    expect(publicArch).not.toContain('altura `md` `40px–44px`');
  });

  it('consolida as proteções do Ciclo 7 em AGENTS.md, ARQUITETURA_SITE_PRIVADO.md e ARQUITETURA_SITE_PUBLICO.md', () => {
    const agents = readRepoFile('AGENTS.md');
    const ownAgents = agents.slice(0, agents.indexOf('<!-- ai-memory:start -->'));
    expect(ownAgents).toContain('mercadopago-mcp-server');
    expect(ownAgents).toContain('oh-my-opencode-slim');
    expect(ownAgents).toContain('get_credentials');
    expect(ownAgents).toContain('create_application');
    expect(ownAgents).toContain('save_webhook');
    expect(ownAgents).toContain('create_test_user');
    expect(ownAgents).toContain('add_money_test_user');
    expect(ownAgents).toContain('simulate_test_order_status');
    expect(ownAgents).toContain('form_homologation');
    expect(ownAgents).toContain('lib/maintenance/');
    expect(ownAgents).toContain('instrumentation.js');
    expect(ownAgents).toContain('collectCoverageFrom');
    expect(ownAgents).toContain('lib/payment/');
    expect(ownAgents).toContain('check-mp-production-readiness.js');
    expect(ownAgents).toContain('ARQUITETURA_SITE_{PUBLICO,PRIVADO}.md');
    expect(ownAgents).toContain('.env.example');
    expect(ownAgents).toContain('errors.length');
    expect(ownAgents).toContain('memory_lint');
    expect(ownAgents).toContain('dry_run');
    expect(ownAgents).toContain('_lint/report.md');
    expect(ownAgents).toContain('fatiando/compactando');
    expect(ownAgents).toContain('árvore suja');
    expect(ownAgents).toContain('nunca abrir commit exclusivo pós-CI');
    expect(ownAgents).toContain('Run IDs');
    expect(ownAgents).toContain('marcos');

    const privateArch = readRepoFile('docs/ARQUITETURA_SITE_PRIVADO.md');
    expect(privateArch).toContain('724001336');
    expect(privateArch).toContain('lock_not_acquired');
    expect(privateArch).toContain('client.release(err)');
    expect(privateArch).toContain('admin_cancelled_without_api_refund');
    expect(privateArch).toContain('late_approval_ignored');
    expect(privateArch).toContain('reconciledTerminalCount');
    expect(privateArch).toContain("stock: ''");
    expect(privateArch).toContain("shipping_cost: ''");
    expect(privateArch).toContain('PAYMENT_METHOD_VALUES');
    expect(privateArch).toContain('boleto');
    expect(privateArch).toContain('ADR-0064');
    expect(privateArch).toContain('ADR-0066');

    const publicArch = readRepoFile('docs/ARQUITETURA_SITE_PUBLICO.md');
    expect(publicArch).toContain('CHECKOUT_IN_PROGRESS');
    expect(publicArch).toContain('Retry-After: 2');
    expect(publicArch).toContain('CHECKOUT_PERSISTENCE_ERROR');
    expect(publicArch).toContain('${canonicalEventType}_${dataId}_${paymentStatus}');
    expect(publicArch).toContain('body.action');
    expect(publicArch).toContain('parsePositiveInt');
    expect(publicArch).toContain('MP_ORDER_ID_PATTERN');
    expect(publicArch).toContain('MP_SANDBOX_ORDER_IN_PRODUCTION');
    expect(publicArch).toContain('ADR-0064');
  });

  it('mantém sincronia do Ciclo 4 (PR-11/DS-11) entre subabas AdminPosts/ContentTabs e documentação', () => {
    const privateArch = readRepoFile('docs/ARQUITETURA_SITE_PRIVADO.md');
    expect(privateArch).toContain('Posts/Artigos');
    expect(privateArch).toContain('role="tablist"');
    expect(privateArch).toContain('utils/keyboardNavigation.js');

    for (const subTabFile of [
      'components/Admin/AdminPosts.js',
      'components/Admin/AdminSales.js',
      'pages/admin.js',
      'components/Admin/Tools/RateLimitViewer.js',
      'components/Admin/AdminUsers.js',
    ]) {
      const src = readRepoFile(subTabFile);
      expect(src).toContain('role="tablist"');
      expect(src).toContain('resolveRovingIndex');
      expect(src).toContain('role="tabpanel"');
    }

    const postsSpec = readRepoFile('design-system/pages/posts.md');
    expect(postsSpec).toContain('role="tablist"');
    expect(postsSpec).toContain('role="tabpanel"');
    expect(postsSpec).not.toContain('aria-pressed={view ===');

    const homeSpec = readRepoFile('design-system/pages/home.md');
    const publicArch = readRepoFile('docs/ARQUITETURA_SITE_PUBLICO.md');
    const contentTabsSrc = readRepoFile('components/Features/ContentTabs/index.js');
    expect(contentTabsSrc).toContain('aria-label="Seções principais"');
    expect(contentTabsSrc).toContain('@/utils/keyboardNavigation');
    expect(homeSpec).toContain('Seções principais');
    expect(homeSpec).toContain('roving tabindex');
    expect(publicArch).toContain('Seções principais');
    expect(publicArch).toContain('utils/keyboardNavigation.js');
  });

  it('trava paridade de headings Cypress e vedação de micro-commits pós-CI em CHANGELOG.md ou docs/ (OCOR-2026-12-24-01 e 03)', () => {
    const agents = readRepoFile('AGENTS.md');
    const ownAgents = agents.slice(0, agents.indexOf('<!-- ai-memory:start -->'));
    expect(ownAgents).toContain('cypress-heading-parity.test.js');
    expect(ownAgents).toContain('nunca abrir commit exclusivo pós-CI');
    expect(ownAgents).toContain('ou em `docs/`');
    expect(ownAgents).toContain('PROJECT_*.md');

    const orchestratorAppend = readRepoFile('.opencode/oh-my-opencode-slim/orchestrator_append.md');
    expect(orchestratorAppend).toContain('commit exclusivo pós-CI');
    expect(orchestratorAppend).toContain('logs/github-actions-snapshot.json');
  });

  it('consolida as proteções do Ciclo 8 (OP-42 a OP-47) em AGENTS.md, ARQUITETURA_SITE_PRIVADO.md e ARQUITETURA_SITE_PUBLICO.md', () => {
    const agents = readRepoFile('AGENTS.md');
    const ownAgents = agents.slice(0, agents.indexOf('<!-- ai-memory:start -->'));
    expect(ownAgents).toContain('ARQUIVOS_FORA_COMUNS');
    expect(ownAgents).toContain('scripts/bench/copia.js');
    expect(ownAgents).toContain('scripts/bench/orchestrator/LEIA-ME.md');
    expect(ownAgents).toContain('default/bench');
    expect(ownAgents).toContain('auto_improve');
    expect(ownAgents).toContain('valide contra logs/CI');
    expect(ownAgents).toContain('DOCKER_DOWN');
    expect(ownAgents).toContain('isole fixtures/estoque');
    expect(ownAgents).toContain('mocks divergentes');
    expect(ownAgents).toContain('docs/PLANO_ACAO_<tema>.md');
    expect(ownAgents).toContain('descarte relatórios pendentes');
    expect(ownAgents).toContain('docs/melhoria_*.md');
    expect(ownAgents).toContain('docs/retorno_da_semana.md');
    expect(ownAgents).toContain('mesmo commit com mensagem fiel ao escopo');

    const ownAgentLines = ownAgents.split(/\r?\n/);
    const benchRuleLine = ownAgentLines.find((line) => line.startsWith('6. **Antes de confiar num modelo por papel**'));
    const dodTestLine = ownAgentLines.find((line) => line.startsWith('1. Testes passam'));
    expect(benchRuleLine).toBeDefined();
    expect(dodTestLine).toBeDefined();
    expect(benchRuleLine.length).toBeLessThanOrEqual(1350);
    expect(dodTestLine.length).toBeLessThanOrEqual(1445);

    const privateArch = readRepoFile('docs/ARQUITETURA_SITE_PRIVADO.md');
    const sec11Start = privateArch.indexOf('### 1.1');
    const sec2Start = privateArch.indexOf('## 2.');
    expect(sec11Start).toBeGreaterThan(0);
    expect(sec2Start).toBeGreaterThan(sec11Start);
    const sec11 = privateArch.slice(sec11Start, sec2Start);
    expect(sec11).toContain('docs/ARQUITETURA_SITE_PUBLICO.md` §1.1');
    expect(sec11).toContain('MASTER.md:37');
    expect(sec11).not.toContain('botões/ações `opacity: var(--opacity-50)`');
    expect(privateArch).toContain('ADR-0069');
    expect(privateArch).toContain('ADR-0070');
    expect(privateArch).toContain('financial_mismatch');
    expect(privateArch).toContain('claimOrderForRefund');
    expect(privateArch).toContain('releaseOrderRefundClaim');
    expect(privateArch).toContain('needs_manual_reconciliation');

    const publicArch = readRepoFile('docs/ARQUITETURA_SITE_PUBLICO.md');
    expect(publicArch).toContain('resolveValidCheckoutProductId');
    expect(publicArch).toContain('/^[1-9]\\d*$/');
    expect(publicArch).toContain('utils/resolve-next.js');
    expect(publicArch).toContain('%5B');
    expect(publicArch).toContain('%5D');
    expect(publicArch).toContain('href-interpolation-failed');
    expect(publicArch).toContain('ALLOWED_DEV_ORIGINS');
    expect(publicArch).toContain('parseAllowedDevOrigins');
    expect(publicArch).toContain('95/100');
    expect(publicArch).toContain('homologationApprove: true');
    expect(publicArch).toContain('ORDTST01MAWSZKCRSN8XAW90TBWCTJN3');
  });

  it('mantém .ai-memory.toml do repositório real com drop_subagent_captures ativo, briefing e exclusões de segredos/ADRs (OC-55 / ADR-0035)', () => {
    // Em cópia de medição provada, scripts/bench/preparar-copia.js substitui `.ai-memory.toml`
    // pelo marcador mínimo `default/bench` (sem `drop_subagent_captures` nem `[briefing]`/`[capture]`).
    if (COPIA_PROVADA) return;

    const toml = readRepoFile('.ai-memory.toml');
    expect(toml).toMatch(/^\s*workspace\s*=\s*"pessoal"/m);
    expect(toml).toMatch(/^\s*project\s*=\s*"caminhar"/m);
    expect(toml).toMatch(/^\s*drop_subagent_captures\s*=\s*"true"/m);
    expect(toml).not.toMatch(/^\s*drop_subagent_captures\s*=\s*"false"/m);
    expect(toml).toMatch(/^\s*\[briefing\]\s*$/m);
    expect(toml).toMatch(/^\s*inject_on_session_start\s*=\s*"true"/m);
    expect(toml).toMatch(/^\s*max_chars\s*=\s*4000\b/m);
    expect(toml).toMatch(/^\s*\[capture\]\s*$/m);
    for (const ignored of [
      '".env*"',
      '"**/.env*"',
      '"**/*.pem"',
      '"**/*.key"',
      '"**/secrets/**"',
      '"**/.ssh/**"',
      '"docs/adr/**"',
    ]) {
      expect(toml).toContain(ignored);
    }
  });

  it('trava o procedimento isolado das auditorias semanais agendadas do Antigravity (OC-54 / ADR-0071)', () => {
    const agents = readRepoFile('AGENTS.md');
    const ownAgents = agents.slice(0, agents.indexOf('<!-- ai-memory:start -->'));
    expect(ownAgents).toContain('.audit-worktree/');
    expect(ownAgents).toContain('audit/semanal-AAAA-MM-DD');
    expect(ownAgents).toContain('npm run audit:worktree');
    expect(ownAgents).toContain('npm run audit:status');
    expect(ownAgents).toContain('sem push');
    expect(ownAgents).toContain('ADR-0071');

    const pkg = JSON.parse(readRepoFile('package.json'));
    expect(pkg.scripts['audit:worktree']).toBe('node scripts/maintenance/weekly-audit-branch.js');
    expect(pkg.scripts['audit:status']).toBe('node scripts/maintenance/weekly-audit-branch.js status');

    const adrPath = 'docs/adr/0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md';
    expect(fs.existsSync(path.join(ROOT_DIR, adrPath))).toBe(true);
    expect(readRepoFile('docs/adr/README.md')).toContain(
      '0071-isolated-worktree-and-branch-for-scheduled-weekly-audits.md'
    );

    for (const ignoreTarget of [
      '.gitignore',
      'eslint.config.js',
      'jest.config.base.js',
      'jest.config.js',
      'scripts/diagnostics/lint-chars.js',
      'scripts/check-sql-injection.js',
      'scripts/check-hardcoded-credentials.js',
      'scripts/bench/copia.js',
      'tests/unit/tests-hygiene/css-tokens.test.js',
    ]) {
      expect(readRepoFile(ignoreTarget)).toContain('.audit-worktree');
    }
  });

  it('trava monitoramento models:check:snapshot e validação --repeticoes 3 da matriz FREE (§24 #5 / ADR-0068)', () => {
    const pkg = JSON.parse(readRepoFile('package.json'));
    expect(pkg.scripts['models:check:snapshot']).toBe(
      'node scripts/diagnostics/check-model-catalog.js --write-snapshot logs/model-catalog-snapshot.json --list-catalog'
    );

    const agents = readRepoFile('AGENTS.md');
    const ownAgents = agents.slice(0, agents.indexOf('<!-- ai-memory:start -->'));
    expect(ownAgents).toContain('models:check:snapshot');
    expect(ownAgents).toContain('--from-snapshot');
    expect(ownAgents).toContain('--repeticoes 3');

    const copiaSrc = readRepoFile('scripts/bench/copia.js');
    for (const protectedPath of [
      'docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md',
      'scripts/bench/orchestrator/pontuacao.js',
      'scripts/bench/orchestrator/pontuar.js',
      'tests/unit/scripts/bench-pontuar.test.js',
    ]) {
      expect(copiaSrc).toContain(protectedPath);
    }

    if (!COPIA_PROVADA) {
      expect(fs.existsSync(path.join(ROOT_DIR, 'docs', 'PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md'))).toBe(true);
    }
  });

  it('trava política de desversionamento de estrutura*.html e comandos sob demanda (ADR-0072)', () => {
    const gitignore = readRepoFile('.gitignore');
    for (const ignoredHtml of ['/estrutura.html', '/estrutura_extras.html', '/estrutura_isolados.html']) {
      expect(gitignore).toContain(ignoredHtml);
    }

    const pkg = JSON.parse(readRepoFile('package.json'));
    expect(pkg.scripts['depcruise:html:core']).toBe(
      'depcruise --config .dependency-cruiser.core.cjs --output-type html --output-to estrutura.html .'
    );
    expect(pkg.scripts['depcruise:html:extras']).toBe(
      'depcruise --config .dependency-cruiser.extras.cjs --output-type html --output-to estrutura_extras.html .'
    );
    expect(pkg.scripts['depcruise:html:isolados']).toBe(
      'depcruise --config .dependency-cruiser.isolados.cjs --output-type html --output-to estrutura_isolados.html .'
    );

    const copiaSrc = readRepoFile('scripts/bench/copia.js');
    for (const htmlFile of ['estrutura.html', 'estrutura_extras.html', 'estrutura_isolados.html']) {
      expect(copiaSrc).toContain(`'${htmlFile}'`);
    }

    const adrPath = 'docs/adr/0072-untrack-generated-dependency-cruiser-html-matrices.md';
    expect(fs.existsSync(path.join(ROOT_DIR, adrPath))).toBe(true);
    expect(readRepoFile('docs/adr/README.md')).toContain(
      '0072-untrack-generated-dependency-cruiser-html-matrices.md'
    );
  });
});
