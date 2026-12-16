#!/usr/bin/env node
/**
 * Desambigua títulos de páginas de sessão auto-geradas no ai-memory.
 *
 * Por que existe: o título de uma página `sessions/<id>.md` é derivado do
 * primeiro prompt do usuário. Automações agendadas (sidecars do Antigravity)
 * reexecutam o MESMO prompt toda semana, então cada execução gera uma página
 * com o título idêntico e o lint (`memory_lint`) acusa `duplicate (warning)`.
 * O backstop de colisão do ai-memory (< 3.4.7; #926/#2300) não se confirmou em
 * produção (ver `gotchas/lint-duplicate-em-sessions-e-ruido-estrutural.md`), e
 * o prompt do sidecar é estático (sem expansão de data/hora), logo a unicidade
 * precisa ser restaurada depois da geração.
 *
 * O que faz: lê os achados `duplicate` do `memory_lint` (dry-run, sem LLM),
 * filtra apenas grupos cujos caminhos são todos `sessions/*` e, com `--apply`,
 * reescreve SOMENTE a primeira linha (H1) das páginas:
 * - a guardiã (maior `total_chars`) fica com o título limpo (sem `#`, `# ` ou
 *   `# # ` herdados do prompt);
 * - as demais recebem o sufixo ` — sessão <8 primeiros do session_id>`.
 * O corpo fora do H1 é preservado byte a byte; `session_id`, `tier` e o resumo
 * (`abstract`) são repassados para que `memory_write_page` preserve os campos
 * de proveniência (`agent`, `sources`, `type`), conforme procedimento de
 * 25/11/2026 e 28/11/2026 registrado no gotcha acima.
 *
 * Uso:
 *   node scripts/diagnostics/ai-memory-session-titles.js          # dry-run
 *   node scripts/diagnostics/ai-memory-session-titles.js --apply  # aplica
 *
 * Códigos de saída: 0 = ok (inclui zero duplicatas); 1 = erro real; 2 = NÃO
 * VERIFICADO (CLI `ai-memory` ausente do PATH).
 */
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const RAIZ = process.cwd();
const MARCADOR = path.join(RAIZ, '.ai-memory.toml');
const SUFIXO_SESSAO = ' — sessão ';

function lerEscopo() {
  let texto;
  try {
    texto = fs.readFileSync(MARCADOR, 'utf8');
  } catch {
    return {};
  }
  const escopo = {};
  const workspace = /^workspace\s*=\s*"([^"]+)"/m.exec(texto);
  const project = /^project\s*=\s*"([^"]+)"/m.exec(texto);
  if (workspace) escopo.workspace = workspace[1];
  if (project) escopo.project = project[1];
  return escopo;
}

function chamarFerramenta(nome, payload) {
  const resultado = spawnSync('ai-memory', ['call', nome, JSON.stringify(payload)], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (resultado.error) {
    if (resultado.error.code === 'ENOENT') {
      const erro = new Error('CLI `ai-memory` ausente do PATH');
      erro.naoVerificado = true;
      throw erro;
    }
    throw resultado.error;
  }
  if (resultado.status !== 0) {
    const detalhe = (resultado.stderr || '').trim().split('\n').slice(-3).join(' | ');
    throw new Error(`ai-memory call ${nome} saiu com ${resultado.status}: ${detalhe}`);
  }
  try {
    return JSON.parse(resultado.stdout);
  } catch {
    throw new Error(`ai-memory call ${nome} não devolveu JSON válido`);
  }
}

function limparTitulo(titulo) {
  return String(titulo ?? '')
    .trim()
    .replace(/^(?:#+\s*)+/, '')
    .trim();
}

function idCurto(pagina) {
  const sessionId = pagina.frontmatter?.session_id || path.basename(pagina.path, '.md');
  return String(sessionId).slice(0, 8);
}

function planejarPagina(pagina, tituloLimpo, ehGuardia) {
  const corpo = String(pagina.body ?? '');
  const quebra = corpo.indexOf('\n');
  const primeiraLinha = quebra === -1 ? corpo : corpo.slice(0, quebra);
  const resto = quebra === -1 ? '' : corpo.slice(quebra);

  if (!/^#\s/.test(primeiraLinha)) {
    return { erro: `primeira linha não é H1: ${JSON.stringify(primeiraLinha.slice(0, 60))}` };
  }

  const id8 = idCurto(pagina);
  let desejado;
  if (ehGuardia) {
    desejado = tituloLimpo;
  } else if (tituloLimpo.endsWith(`${SUFIXO_SESSAO}${id8}`)) {
    desejado = tituloLimpo;
  } else {
    desejado = `${tituloLimpo}${SUFIXO_SESSAO}${id8}`;
  }

  const novaPrimeiraLinha = `# ${desejado}`;
  const novoCorpo = `${novaPrimeiraLinha}${resto}`;
  const mudou =
    novaPrimeiraLinha !== primeiraLinha || pagina.frontmatter?.title !== desejado;

  return {
    path: pagina.path,
    page_id: pagina.page_id,
    session_id: pagina.frontmatter?.session_id,
    tier: pagina.frontmatter?.tier || 'episodic',
    abstract: pagina.frontmatter?.summary || pagina.frontmatter?.description || undefined,
    de: primeiraLinha,
    para: novaPrimeiraLinha,
    mudou,
    body: novoCorpo,
  };
}

function main() {
  const args = process.argv.slice(2);
  const aplicar = args.includes('--apply');
  const desconhecidos = args.filter((a) => a !== '--apply');
  if (desconhecidos.length > 0) {
    console.error(`ai-memory-session-titles — argumento desconhecido: ${desconhecidos.join(', ')}`);
    console.error('uso: node scripts/diagnostics/ai-memory-session-titles.js [--apply]');
    process.exit(1);
  }

  const escopo = lerEscopo();

  let lint;
  try {
    lint = chamarFerramenta('memory_lint', { dry_run: true, no_llm: true, ...escopo });
  } catch (erro) {
    if (erro.naoVerificado) {
      console.error(`ai-memory-session-titles — NÃO VERIFICADO: ${erro.message}`);
      process.exit(2);
    }
    console.error(`ai-memory-session-titles — falha: ${erro.message}`);
    process.exit(1);
  }

  const achados = Array.isArray(lint?.findings) ? lint.findings : [];
  const gruposSessao = achados.filter(
    (a) =>
      a.kind === 'duplicate' &&
      Array.isArray(a.pages) &&
      a.pages.length > 1 &&
      a.pages.every((p) => String(p).startsWith('sessions/'))
  );
  const gruposOutros = achados.filter(
    (a) =>
      a.kind === 'duplicate' &&
      Array.isArray(a.pages) &&
      a.pages.length > 1 &&
      !a.pages.every((p) => String(p).startsWith('sessions/'))
  );

  if (gruposSessao.length === 0) {
    console.log('ai-memory-session-titles — zero grupos `duplicate` em `sessions/*`.');
    for (const g of gruposOutros) console.log(`  fora de sessions/ (manual): ${g.message}`);
    process.exit(0);
  }

  let erros = 0;
  let alteradas = 0;

  for (const grupo of gruposSessao) {
    console.log(`\nGrupo: ${grupo.message}`);
    const paginas = [];
    for (const paginaPath of grupo.pages) {
      try {
        const pagina = chamarFerramenta('memory_read_page', {
          path: paginaPath,
          max_chars: 500_000,
          ...escopo,
        });
        if (pagina.truncated) {
          throw new Error(`página truncada na leitura (total ${pagina.total_chars} chars)`);
        }
        paginas.push(pagina);
      } catch (erro) {
        console.error(`  ERRO ao ler ${paginaPath}: ${erro.message}`);
        erros += 1;
      }
    }
    if (paginas.length !== grupo.pages.length) {
      console.error('  grupo pulado (leitura incompleta)');
      continue;
    }

    const ordenadas = [...paginas].sort(
      (a, b) => b.total_chars - a.total_chars || a.path.localeCompare(b.path)
    );
    const guardia = ordenadas[0];
    const tituloLimpo = limparTitulo(guardia.title ?? guardia.frontmatter?.title);

    const planos = paginas.map((pagina) =>
      planejarPagina(pagina, tituloLimpo, pagina.path === guardia.path)
    );
    if (planos.some((p) => p.erro)) {
      for (const p of planos.filter((x) => x.erro)) {
        console.error(`  ERRO ${p.path}: ${p.erro}`);
        erros += 1;
      }
      continue;
    }

    for (const plano of planos) {
      const rotulo = plano.path === guardia.path ? 'guardiã' : 'irmã';
      if (!plano.mudou) {
        console.log(`  [${rotulo}] sem mudança: ${plano.path}`);
        continue;
      }
      console.log(`  [${rotulo}] ${plano.path}`);
      console.log(`    de:   ${plano.de}`);
      console.log(`    para: ${plano.para}`);
      if (!aplicar) continue;

      try {
        const payload = {
          path: plano.path,
          body: plano.body,
          tier: plano.tier,
          session_id: plano.session_id,
          expected_page_id: plano.page_id,
          ...escopo,
        };
        if (plano.abstract) payload.abstract = plano.abstract;
        chamarFerramenta('memory_write_page', payload);
        alteradas += 1;
        console.log('    aplicado.');
      } catch (erro) {
        console.error(`    ERRO ao gravar: ${erro.message}`);
        erros += 1;
      }
    }
  }

  for (const g of gruposOutros) {
    console.log(`\nfora de sessions/ (manual): ${g.message}`);
  }

  console.log(
    `\nai-memory-session-titles — modo=${aplicar ? 'apply' : 'dry-run'} grupos=${gruposSessao.length} gravadas=${alteradas} erros=${erros}`
  );
  process.exit(erros > 0 ? 1 : 0);
}

main();
