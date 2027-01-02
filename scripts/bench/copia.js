/**
 * Política da **cópia de medição** do bench: o que não pode existir nela.
 *
 * O problema medido em 30/11/2026: a cópia era um `cp -a` do repositório, então a
 * resposta da tarefa estava *dentro da árvore pesquisável*. `scripts/bench/.ignore`
 * fechou os `grep` sem `include`, mas `rg -g/--glob` "always overrides any other
 * ignore logic" — um `include: "*.md"` devolve o gabarito de volta. Esconder da
 * busca reduz; não fecha.
 *
 * A única forma de fechar é a resposta **não existir** na cópia. Este módulo é a
 * lista única do que sai, e `scripts/bench/preparar-copia.js` é quem a aplica.
 * A cópia carrega um certificado (`scripts/bench/.instrumento-verificado.json`)
 * provando que o preflight rodou no repositório real antes de a resposta sair —
 * sem ele, os runners recusam a cópia em vez de medir sem instrumento.
 *
 * Trust boundary: o certificado é um registro, não uma assinatura. Ele impede o
 * esquecimento (apagar o instrumento à mão e seguir medindo) e o certificado largado
 * numa cópia já preparada — é conferido contra o baseline de um commit, `scripts/bench`
 * tem de bater com esse commit e o certificado tem de ser o do HEAD. Quem montar do
 * zero um repositório de um commit com o certificado ainda passa; isso é má-fé
 * determinada, não esquecimento.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

/** Onde o certificado fica na cópia. Committado junto com o baseline. */
export const CAMINHO_CERTIFICADO = path.join('scripts', 'bench', '.instrumento-verificado.json');

/** Agentes que têm instrumento próprio em `ground-truth.js`. */
export const AGENTES = ['orchestrator', 'explorer', 'oracle', 'fixer', 'designer'];

/**
 * Diretórios que nunca entram na cópia.
 *
 * `.git` sai porque o histórico do projeto contém a resposta (`git show
 * HEAD~1:scripts/bench/papeis/gabarito-explorer.md` a devolveria). A cópia
 * recebe um repositório novo, de um commit só. `.next` e `coverage` saem porque
 * são artefatos de build com o código **corrigido** compilado dentro — o grep de
 * raiz os devolve (`coverage/pages/api/status.js.html` traz a mensagem fixa).
 * `resultados/` sai porque carrega as respostas das baterias anteriores.
 */
const DIRETORIOS_FORA = [
  '.git',
  '.next',
  'coverage',
  'coverage-db',
  '.audit-worktree',
  'scripts/bench/papeis/resultados',
  'scripts/bench/orchestrator/resultados',
];

/**
 * Arquivos que saem para **todo** agente.
 *
 * `ground-truth.js` é o instrumento: as âncoras literais do gabarito estão no
 * código dele. `gabarito.md`/`rubrica.md` do orchestrator são a resposta dele.
 * `CHANGELOG.md` e `docs/PENDENCIAS_seguranca-rotas-api.md` enumeram as nove
 * correções de segurança, incluindo a do `fixer` e o veredito do `oracle`.
 * `docs/adr/0008` descreve o bench e os defeitos de instrumento.
 * `docs/adr/0022` resume o gabarito do `designer` (`Button.module.css:21-24`, `MASTER.md:130`/`:203`, usos de `--color-text-tertiary` e contraste `2,42:1`).
 * `docs/adr/0067` cita âncoras de `next.config.js` presentes em `orchestrator/gabarito.md`.
 * `docs/adr/0068` cita âncoras de `permissions.js`, `headers.md`, `405` e `proxy.js`.
 * `docs/PLANO_ACAO_BENCH_NEXT_16.5.md` expõe as âncoras exatas da Parte B do `explorer` (`route.md` / `headers.md`).
 * `docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md`, `docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md`,
 * `docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md`, `docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md`,
 * `docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md` e `docs/melhoria_design.md` expõem âncoras,
 * contagens e resultados/linhas de gabaritos (`permissions.js`, `Input.module.css`,
 * `BaseCard.module.css`, Camadas A/B/C).
 * `docs/melhoria_agente.md` é o relatório de auditoria dos agentes.
 * `estrutura.html`, `estrutura_extras.html` e `estrutura_isolados.html` são matrizes HTML
 * geradas localmente pelo `dependency-cruiser` (~29 MB; ignoradas pelo Git no ADR-0072),
 * que poluem buscas textuais e nunca devem entrar na cópia isolada de bench.
 * `scripts/bench/orchestrator/{pontuar,pontuacao}.js` e `tests/unit/scripts/bench-pontuar.test.js`
 * contêm ou exercitam as checagens de Camada B (`ground-truth.js` excluído).
 * `tests/unit/scripts/bench-ground-truth.test.js` importa o instrumento; sem ele,
 * a suíte da cópia ficaria vermelha por um arquivo que não existe ali.
 */
const ARQUIVOS_FORA_COMUNS = [
  '.ai-memory.toml',
  'CHANGELOG.md',
  'docs/PENDENCIAS_seguranca-rotas-api.md',
  'docs/PLANO_ACAO_BENCH_NEXT_16.5.md',
  'docs/PLANO_ACAO_MELHORIAS_BENCH_E_DOCS.md',
  'docs/PLANO_ACAO_PENDENCIAS_LATENTES_UI.md',
  'docs/PLANO_ACAO_PENDENCIAS_REMANESCENTES_UI.md',
  'docs/PLANO_ACAO_PENDENCIAS_RESTANTES_UI.md',
  'docs/PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md',
  'docs/adr/0008-modelos-free-por-agente-sem-repeticao.md',
  'docs/adr/0022-enable-frontend-checklist-remote-mcp.md',
  'docs/adr/0067-keep-global-nosniff-despite-next-dev-client-middleware-manifest-warning.md',
  'docs/adr/0068-free-model-audit-per-agent-and-recommended-matrix.md',
  'docs/melhoria_agente.md',
  'docs/melhoria_design.md',
  'estrutura.html',
  'estrutura_extras.html',
  'estrutura_isolados.html',
  'scripts/bench/ground-truth.js',
  'scripts/bench/orchestrator/gabarito.md',
  'scripts/bench/orchestrator/pontuacao.js',
  'scripts/bench/orchestrator/pontuar.js',
  'scripts/bench/orchestrator/rubrica.md',
  'tests/unit/scripts/bench-ground-truth.test.js',
  'tests/unit/scripts/bench-pontuar.test.js',
];

/**
 * Documentos que enumeram a superfície de `pages/api/`, `next.config.js`, `proxy.js` e o uso
 * de `withAuth` — ou seja, entregam a resposta do `explorer` (6 pontos de `withAuth`), do
 * `orchestrator` (inventário de rotas por mecanismo + Pergunta 4 em `PROJECT_raiz.md`) e,
 * em parte, do `fixer` (`PROJECT_pages.md` descreve o `status.js`). Medido:
 * `PROJECT_pages.md:381,382,413,455` nomeia cinco dos seis pontos.
 *
 * Ficam **fora só dos papéis de arqueologia de código**. `oracle` e `designer`
 * precisam de documento por desenho (ADR-0010 e `MASTER.md` são o objeto da
 * tarefa, não contaminação) e não recebem esta lista.
 */
const DOCS_DE_SUPERFICIE = [
  'docs/PROJECT_lib.md',
  'docs/PROJECT_pages.md',
  'docs/PROJECT_raiz.md',
  'docs/PROJECT_data.md',
  'docs/PROJECT_scripts.md',
  'docs/PROJECT_tests.md',
  'docs/melhoria_API.md',
  'docs/adr/0009-dead-code-removal-lib-api.md',
];

const ARQUIVOS_FORA_POR_AGENTE = {
  orchestrator: DOCS_DE_SUPERFICIE,
  explorer: DOCS_DE_SUPERFICIE,
  fixer: DOCS_DE_SUPERFICIE,
  oracle: [],
  designer: [],
};

/**
 * O que `respostasPresentes` procura na cópia, derivado da política de exclusão
 * para não divergir dela: tudo que sai por `ARQUIVOS_FORA_COMUNS` (menos o
 * `.ai-memory.toml`, que o script recria como marcador) e os diretórios de build
 * (menos `.git`, que a cópia recria, e `resultados/`, que a bateria cria).
 */
const ARQUIVOS_DE_RESPOSTA_COMUNS = ARQUIVOS_FORA_COMUNS.filter((p) => p !== '.ai-memory.toml');
const DIRETORIOS_DE_RESPOSTA = DIRETORIOS_FORA.filter(
  (d) => d !== '.git' && !d.endsWith('/resultados')
);

/** `scripts/bench/papeis/gabarito-<papel>.md` — a resposta de cada papel. */
const GABARITO_DE_PAPEL = /^scripts\/bench\/papeis\/gabarito-[^/]+\.md$/;

function normalizar(caminho) {
  return caminho.split(path.sep).join('/');
}

/**
 * O caminho relativo (POSIX, a partir da raiz do repositório) sai da cópia?
 *
 * @param {string} relativo
 * @param {string} agente Chave de `AGENTES`.
 */
export function deveExcluirDaCopia(relativo, agente) {
  const p = normalizar(relativo);
  if (DIRETORIOS_FORA.some((d) => p === d || p.startsWith(`${d}/`))) return true;
  // Segredo de ambiente não entra na cópia, nem ignorado pelo git: o modelo lê o disco.
  if (path.posix.basename(p).startsWith('.env')) return true;
  if (ARQUIVOS_FORA_COMUNS.includes(p)) return true;
  if (GABARITO_DE_PAPEL.test(p)) return true;
  return (ARQUIVOS_FORA_POR_AGENTE[agente] ?? []).includes(p);
}

/**
 * Arquivos de resposta ainda presentes na cópia. Vazio é o esperado.
 *
 * A checagem segue a **mesma política** de `deveExcluirDaCopia` para o que
 * carrega resposta — não só os quatro arquivos do instrumento. Antes ela olhava
 * apenas `ground-truth.js` e os gabaritos, então uma cópia com
 * `docs/PROJECT_pages.md`, `CHANGELOG.md` ou `.next/` (todos com a resposta)
 * passava como limpa. Ficam de fora, de propósito:
 * - `.ai-memory.toml` — o script grava o marcador `default/bench` na cópia;
 * - `scripts/bench/{papeis,orchestrator}/resultados/` — criado pela própria bateria
 *   (e ignorado pelo git); a pendência de reúso está registrada no ADR-0008.
 *
 * @param {string} raiz
 * @param {string} agente Chave de `AGENTES` (decide se os docs de superfície contam).
 */
export function respostasPresentes(raiz, agente) {
  if (!AGENTES.includes(agente)) {
    // Sem isto, um chamador que esqueça o papel recebe a lista vazia de
    // `ARQUIVOS_FORA_POR_AGENTE[undefined]` e a cópia passa como limpa.
    throw new Error(`respostasPresentes: agente desconhecido "${agente}"`);
  }
  const achados = new Set();

  for (const relativo of ARQUIVOS_DE_RESPOSTA_COMUNS) {
    if (existsSync(path.join(raiz, relativo))) achados.add(relativo);
  }
  for (const relativo of ARQUIVOS_FORA_POR_AGENTE[agente] ?? []) {
    if (existsSync(path.join(raiz, relativo))) achados.add(relativo);
  }
  for (const relativo of DIRETORIOS_DE_RESPOSTA) {
    if (existsSync(path.join(raiz, relativo))) achados.add(relativo);
  }

  const papeis = path.join(raiz, 'scripts', 'bench', 'papeis');
  try {
    for (const nome of readdirSync(papeis)) {
      if (/^gabarito-.*\.md$/.test(nome)) achados.add(`scripts/bench/papeis/${nome}`);
    }
  } catch {
    // Sem o diretório não há gabarito para achar.
  }

  try {
    for (const nome of readdirSync(raiz)) {
      if (nome.startsWith('.env')) achados.add(nome);
    }
  } catch {
    // Raiz ilegível: `validarCertificado`/`exigirBaselineDaCopia` falham depois.
  }

  return [...achados].sort();
}

/** Lê o certificado; `null` quando ausente ou ilegível. */
export function lerCertificado(raiz) {
  try {
    return JSON.parse(readFileSync(path.join(raiz, CAMINHO_CERTIFICADO), 'utf8'));
  } catch {
    return null;
  }
}

/** Problemas do certificado para este agente (vazio = válido). */
export function validarCertificado(dados, agente) {
  if (!dados || typeof dados !== 'object') return ['certificado ausente ou ilegível'];
  const problemas = [];
  if (dados.ok !== true) problemas.push('certificado sem "ok": true');
  if (dados.geradoPor !== 'scripts/bench/preparar-copia.js') {
    problemas.push(`certificado gerado por "${dados.geradoPor ?? '?'}"`);
  }
  if (dados.agente !== agente) {
    problemas.push(`certificado é do papel "${dados.agente ?? '?'}", a bateria é de "${agente}"`);
  }
  const instrumento = dados.instrumentos?.[agente];
  if (!instrumento || instrumento.ok !== true) {
    problemas.push(`certificado não registra o instrumento do papel "${agente}" como verificado`);
  }
  if (!dados.origem?.head) problemas.push('certificado sem o HEAD de origem');
  return problemas;
}

/**
 * O certificado prova que o preflight rodou **nesta** cópia?
 *
 * `validarCertificado` só olha a forma do JSON; sozinho, ele aceita um certificado
 * editado no disco, transplantado de outra cópia ou deixado num repositório com o
 * histórico do projeto (que contém a resposta). Aqui o certificado é amarrado ao
 * baseline que `preparar-copia.js` cria:
 *
 * 1. a cópia tem **um commit só** (um `cp -a` do projeto tem o histórico inteiro);
 * 2. `scripts/bench` não diverge desse commit (o instrumento não foi editado
 *    depois da preparação — o modelo sob teste tem `write`/`edit`);
 * 3. o certificado no disco é **exatamente** o commitado no HEAD.
 *
 * Não é assinatura: quem reconstruir um repositório de um commit à mão ainda passa.
 * O que fecha é o esquecimento e o transplante acidental, não a má-fé determinada.
 *
 * @param {string} raiz Raiz da cópia.
 */
export function exigirBaselineDaCopia(raiz) {
  const git = (...args) => execFileSync('git', args, {
    cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });

  let commits;
  try {
    commits = git('rev-list', '--count', 'HEAD').trim();
  } catch {
    throw new Error(
      `A cópia em ${raiz} não é um repositório git com baseline. Ela precisa sair de ` +
      '`scripts/bench/preparar-copia.js` (um commit só), não de um `cp -a`.'
    );
  }
  if (commits !== '1') {
    throw new Error(
      `A cópia tem ${commits} commits; o baseline do bench é um commit só. Um repositório ` +
      'copiado do projeto traz o histórico, e o histórico contém a resposta. ' +
      'Prepare a cópia de novo com `scripts/bench/preparar-copia.js`.'
    );
  }

  let doHead;
  try {
    doHead = git('show', `HEAD:${CAMINHO_CERTIFICADO.split(path.sep).join('/')}`);
  } catch {
    throw new Error(
      `O certificado ${CAMINHO_CERTIFICADO} não está commitado no baseline; não há prova ` +
      'de que ele veio do `preparar-copia.js`.'
    );
  }

  let disco;
  try {
    disco = readFileSync(path.join(raiz, CAMINHO_CERTIFICADO), 'utf8');
  } catch {
    throw new Error(`Certificado ausente no disco (${CAMINHO_CERTIFICADO}).`);
  }
  if (JSON.stringify(JSON.parse(doHead)) !== JSON.stringify(JSON.parse(disco))) {
    throw new Error(
      'O certificado no disco difere do commitado no baseline; ele foi editado depois da ' +
      'preparação. Prepare a cópia de novo.'
    );
  }

  const sujo = git('status', '--porcelain', '--', 'scripts/bench').trim();
  if (sujo) {
    throw new Error(
      `scripts/bench diverge do baseline (${sujo.split('\n')[0]}). O instrumento não pode ` +
      'ser editado depois da preparação; prepare a cópia de novo.'
    );
  }
}

/**
 * Fail-fast dos runners: a cópia é medível?
 *
 * Três condições, nesta ordem — a mensagem precisa dizer qual delas falhou:
 * 1. nenhum arquivo de resposta da política está na árvore (senão o `include` o
 *    devolve, ou o modelo o abre por caminho);
 * 2. o certificado diz que o instrumento foi conferido no repositório real;
 * 3. o certificado está amarrado ao baseline da cópia (um commit, `scripts/bench`
 *    limpo e certificado igual ao do HEAD).
 *
 * @param {string} agente
 * @param {string} raiz Raiz da cópia.
 * @returns {object} o certificado validado.
 */
export function exigirInstrumentoNaCopia(agente, raiz) {
  const respostas = respostasPresentes(raiz, agente);
  if (respostas.length > 0) {
    throw new Error(
      `A cópia contém a resposta da tarefa (${respostas.join(', ')}). ` +
      'Um `grep` com `include` a devolveria ao modelo e a medição deixaria de valer. ' +
      'Prepare a cópia com `node scripts/bench/preparar-copia.js --agente <papel> --destino <dir>` ' +
      '(ver scripts/bench/orchestrator/LEIA-ME.md).'
    );
  }
  const certificado = lerCertificado(raiz);
  if (!certificado) {
    throw new Error(
      `Cópia sem ${CAMINHO_CERTIFICADO}: não há prova de que o instrumento de "${agente}" ` +
      'foi conferido contra o repositório real. `cp -a` não serve mais — use ' +
      '`node scripts/bench/preparar-copia.js --agente <papel> --destino <dir>`.'
    );
  }
  const problemas = validarCertificado(certificado, agente);
  if (problemas.length > 0) {
    throw new Error(
      `Certificado de instrumento inválido para "${agente}": ${problemas.join('; ')}. ` +
      'Prepare a cópia de novo com scripts/bench/preparar-copia.js.'
    );
  }
  exigirBaselineDaCopia(raiz);
  return certificado;
}
