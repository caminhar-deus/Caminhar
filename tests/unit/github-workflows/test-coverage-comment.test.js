/**
 * Testes do step "Post PR Comment on Failure" de `.github/workflows/test-coverage.yml`.
 *
 * O corpo do comentário é montado por um script embutido no YAML, que trunca
 * uma saída de `jest --coverage` com mais de 170 KB dentro do limite de 65536
 * caracteres da API de comentários do GitHub. Esses testes executam o script
 * exatamente como o `actions/github-script` executa — com `github` e `context`
 * simulados — e verificam o que precisa sobreviver ao corte:
 *
 *   1. o corpo cabe no limite da API;
 *   2. o conteúdo decisivo (tabela de cobertura, motivo do threshold, resumo)
 *      continua no comentário, porque é o FIM da saída que explica a reprovação;
 *   3. o ruído do começo (PASS + console.error de `act(...)`) é descartado;
 *   4. crases, `${` e barras invertidas do texto original não são corrompidos;
 *   5. o marcador pesquisado pelo step "Remove Old Coverage Comments" é publicado.
 *
 * O arquivo amostra é virtual: o `require('fs')` do script recebe um shim que
 * devolve a amostra em memória, então o teste não escreve nada em disco.
 */
import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach } from '@jest/globals';
import YAML from 'yaml';
import jestConfig from '../../../jest.config.js';

const CAMINHO_WORKFLOW = path.resolve(process.cwd(), '.github/workflows/test-coverage.yml');
const JOB = 'coverage-report';
const NOME_STEP = 'Post PR Comment on Failure';
const ARQUIVO_AMOSTRA = 'coverage-output.txt';

/** Workflow inteiro, parseado do disco (fonte única de verdade). */
function carregarWorkflow() {
  return YAML.parse(fs.readFileSync(CAMINHO_WORKFLOW, 'utf8'));
}

/** Limite de caracteres da API de comentários do GitHub. */
const MAX_CHARS_API = 65536;

/** Precisa ser idêntico ao texto que o step de limpeza procura nos comentários. */
const MARCADOR_COMENTARIO = '### ❌ Cobertura de Testes Abaixo do Mínimo Exigido';

/** Trechos com crase, `${` e barras invertidas: provam que o texto não é corrompido. */
const LINHAS_SENSIVEIS = [
  '  console.error',
  '    expected path C:\\jest\\output\\dump.txt to exist',
  '    received template `suite-${nome}.test.js` com crase ` literal',
  '    full diff `${post.id}` !== ${esperado}',
  ''
].join('\n');

const TABELA_COBERTURA = [
  '----------------------------------|---------|----------|---------|---------|-----------------------',
  'File                              | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s',
  '----------------------------------|---------|----------|---------|---------|-----------------------',
  'All files                         |   78.5  |   79.5   |   84.2  |   88.1  |',
  ' lib/domain                       |   77.1  |   77.9   |   94.0  |   93.2  |',
  '----------------------------------|---------|----------|---------|---------|-----------------------',
  ''
].join('\n');

const MOTIVO_THRESHOLD = [
  'Jest: "global" coverage threshold for branches (87%) not met: 86.5%',
  'Jest: "global" coverage threshold for functions (94%) not met: 93.2%',
  ''
].join('\n');

const RESUMO_JEST = [
  'Test Suites: 5 skipped, 180 passed, 180 of 185 total',
  'Tests:       70 skipped, 1209 passed, 1279 total',
  'Time:        72.455 s',
  'Ran all test suites.',
  ''
].join('\n');

/**
 * Ruído equivalente ao começo da saída real (PASS + `console.error` de `act`).
 * É gerado acima de 60 KB de propósito: força o corte de `MAX_CHARS`.
 */
function ruidoInicial() {
  const linhas = [];
  for (let indice = 0; indice < 900; indice += 1) {
    linhas.push(`  console.error`);
    linhas.push(`    An update to Suite${indice} inside a test was not wrapped in act(...).`);
  }
  return linhas.join('\n');
}

/** Cenário A: cobertura abaixo do mínimo — tabela, thresholds e resumo no fim. */
function amostraComTabela() {
  return `${LINHAS_SENSIVEIS}${ruidoInicial()}\n${TABELA_COBERTURA}${MOTIVO_THRESHOLD}${RESUMO_JEST}`;
}

/** Cenário B: suíte quebrada antes de a cobertura ser impressa. */
function amostraSemTabela() {
  const blocoFalha = [
    'FAIL tests/unit/foo.test.js',
    '  ● foo › deve somar',
    '',
    '    expect(received).toBe(expected)',
    '',
    LINHAS_SENSIVEIS,
    'Test Suites: 1 failed, 184 passed, 185 total',
    'Ran all test suites.',
    ''
  ].join('\n');

  return `${ruidoInicial()}\n${blocoFalha}`;
}

/** Script do step, lido do próprio workflow (fonte única de verdade). */
function scriptDoStep() {
  const workflow = carregarWorkflow();
  const step = workflow.jobs[JOB].steps.find(candidato => candidato.name === NOME_STEP);
  if (!step || !step.with || typeof step.with.script !== 'string') {
    throw new Error(`step "${NOME_STEP}" com script não encontrado em ${CAMINHO_WORKFLOW}`);
  }
  return step.with.script;
}

/**
 * Executa o script do step com `github`/`context` simulados e devolve a chamada
 * de `createComment`, com `require('fs')` apontando a amostra para a memória.
 */
async function publicarComentario(amostra, { omitJestConfig = false } = {}) {
  const chamadas = [];
  const github = {
    rest: {
      issues: {
        createComment: async argumentos => {
          chamadas.push(argumentos);
          return { data: {} };
        }
      }
    }
  };
  const context = { repo: { owner: 'caminhar-deus', repo: 'Caminhar' }, issue: { number: 42 } };
  const fsSimulado = {
    existsSync: caminho => {
      if (omitJestConfig && caminho === 'jest.config.js') return false;
      return caminho === ARQUIVO_AMOSTRA || fs.existsSync(caminho);
    },
    readFileSync: (caminho, codificacao) =>
      caminho === ARQUIVO_AMOSTRA ? amostra : fs.readFileSync(caminho, codificacao)
  };
  const requireSimulado = nome => {
    if (nome === 'fs') return fsSimulado;
    throw new Error(`require('${nome}') não é suportado neste teste`);
  };

  const executar = new Function(
    'github',
    'context',
    'require',
    `return (async () => {\n${scriptDoStep()}\n})();`
  );
  await executar(github, context, requireSimulado);

  expect(chamadas).toHaveLength(1);
  return chamadas[0];
}

/** Preparo da revisão anterior: corte pelo começo + escape do texto. */
function preparoLegado(saida) {
  const LIMITE = 60000;
  const truncada = saida.length > LIMITE ? `${saida.slice(0, LIMITE)}\n... (saída truncada)` : saida;
  return truncada.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
}

describe('test-coverage.yml — comentário de cobertura', () => {
  it('lê o script do step direto do workflow', () => {
    const script = scriptDoStep();

    expect(script).toContain('createComment');
    expect(script).toContain(MARCADOR_COMENTARIO);
  });

  describe('cenário A — cobertura abaixo do mínimo', () => {
    let comentario;

    beforeEach(async () => {
      comentario = await publicarComentario(amostraComTabela());
    });

    it('publica uma única vez, no PR do contexto', () => {
      expect(comentario).toMatchObject({ owner: 'caminhar-deus', repo: 'Caminhar', issue_number: 42 });
    });

    it('mantém o marcador que o step de limpeza pesquisa', () => {
      expect(comentario.body).toContain(MARCADOR_COMENTARIO);
    });

    it('respeita o limite de 65536 caracteres da API', () => {
      expect(comentario.body.length).toBeLessThanOrEqual(MAX_CHARS_API);
    });

    it('preserva a tabela de cobertura e o motivo do threshold', () => {
      expect(comentario.body).toContain('Uncovered Line #s');
      expect(comentario.body).toContain('% Stmts');
      expect(comentario.body).toContain('coverage threshold for branches (87%) not met');
    });

    it('reflete dinamicamente os thresholds globais do jest.config.js e usa fallback seguro se ausente', async () => {
      const { branches, functions, lines, statements } = jestConfig.coverageThreshold.global;
      expect(comentario.body).toContain(
        `Global — Branches: ${branches}% | Functions: ${functions}% | Lines: ${lines}% | Statements: ${statements}%`
      );
      expect(comentario.body).toContain('além dos gates por diretório e por arquivo');
      expect(comentario.body).not.toContain('Branches: 80% | Functions: 85%');

      const semConfig = await publicarComentario(amostraComTabela(), { omitJestConfig: true });
      expect(semConfig.body).toContain('abaixo dos thresholds definidos em `jest.config.js`.');
    });

    it('preserva o resumo da execução', () => {
      expect(comentario.body).toContain('Ran all test suites.');
    });

    it('descarta o ruído do começo da saída', () => {
      expect(comentario.body).not.toContain('not wrapped in act(...)');
    });
  });

  describe('cenário B — suíte quebrada antes da cobertura', () => {
    let corpo;

    beforeEach(async () => {
      corpo = (await publicarComentario(amostraSemTabela())).body;
    });

    it('respeita o limite de 65536 caracteres da API', () => {
      expect(corpo.length).toBeLessThanOrEqual(MAX_CHARS_API);
    });

    it('marca o corte no começo da saída', () => {
      expect(corpo).toContain('(início da saída truncado)');
    });

    it('preserva o fim da saída, que explica a falha', () => {
      expect(corpo).toContain('FAIL tests/unit/foo.test.js');
      expect(corpo).toContain('Ran all test suites.');
    });
  });

  describe('caracteres sensíveis no trecho publicado', () => {
    it('não escapa crases, ${ nem barras invertidas do texto original', async () => {
      const amostra = `${TABELA_COBERTURA}${MOTIVO_THRESHOLD}${LINHAS_SENSIVEIS}${RESUMO_JEST}`;
      const { body } = await publicarComentario(amostra);

      expect(body).toContain('`suite-${nome}.test.js`');
      expect(body).toContain('${post.id}');
      expect(body).toContain('C:\\jest\\output\\dump.txt');
      expect(body).not.toContain('\\`');
      expect(body).not.toContain('\\${');
      expect(body.match(/```/g)).toHaveLength(2);
    });
  });

  describe('controle negativo do preparo anterior', () => {
    it('cortar pelo começo perde a tabela e o fim da saída', () => {
      const legado = preparoLegado(amostraComTabela());

      expect(legado).not.toContain('Uncovered Line #s');
      expect(legado).not.toContain('Ran all test suites.');
    });

    it('escapar o texto corrompe crases e ${', () => {
      const legado = preparoLegado(LINHAS_SENSIVEIS);

      expect(legado).toContain('\\`');
      expect(legado).toContain('\\${');
    });
  });
});

/**
 * Estas asserções cobrem o resto do `test-coverage.yml` — gatilhos, guards de
 * evento, `concurrency`, permissões e timeouts — que nenhum teste de execução
 * alcança. O motivo é o modo de falha caro: apagar um guard mantém a suíte
 * verde enquanto o run de `push` quebra em `context.issue.number` e o
 * `coverage-report` fica vermelho na `main`; renomear um job renomeia o check
 * que a branch protection marca como required e todo PR trava em "Expected";
 * tirar `push` do `on:` devolve o workflow ao estado de 0 runs que originalmente
 * deixou a `main` sem gate nenhum. Nada disso aparece numa reprovação de
 * cobertura — por isso o YAML é lido do disco a cada execução, não de fixture.
 */
describe('test-coverage.yml — gatilhos, guards e configuração do gate', () => {
  const wf = carregarWorkflow();

  /** Localiza um step pelo nome, com mensagem útil se ele sumir do YAML. */
  const stepDe = (job, nome) => {
    const passo = wf.jobs[job].steps.find(candidato => candidato.name === nome);
    if (!passo) throw new Error(`step "${nome}" não encontrado no job "${job}"`);
    return passo;
  };

  // P1 — o gate precisa EXISTIR e NÃO MENTIR. É a regressão mais cara
  // (o workflow já ficou com 0 runs por só declarar `pull_request`) e a mais
  // fácil de cometer num "cleanup": nada aqui reprova em tempo de execução.
  describe('P1 — o gate existe e não mente', () => {
    it('dispara em push para main, em pull_request para main e via workflow_dispatch', () => {
      // Sem `push` a `main` volta a não ter verificação nenhuma depois do merge.
      expect(wf.on.push.branches).toContain('main');
      expect(wf.on.pull_request.branches).toContain('main');
      expect(Object.keys(wf.on)).toContain('workflow_dispatch');
    });

    it('guarda "Remove Old Coverage Comments" contra o evento push', () => {
      // `context.issue.number` não existe em `push`: sem o guard, o
      // `github-script` lança e derruba o job na `main`.
      expect(stepDe(JOB, 'Remove Old Coverage Comments').if).toContain(
        "github.event_name == 'pull_request'"
      );
    });

    it('exige as DUAS condições em "Post PR Comment on Failure"', () => {
      const condicao = stepDe(JOB, NOME_STEP).if;
      // A segunda condição é o que faz o gate reportar a reprovação da
      // cobertura; perdê-la, o job passa a falhar sem nunca explicar por quê.
      expect(condicao).toContain("github.event_name == 'pull_request'");
      expect(condicao).toContain("needs.coverage.result == 'failure'");
    });

    it('mantém os três jobs com os nomes que a branch protection marca como required', () => {
      expect(Object.keys(wf.jobs).sort()).toEqual(['coverage', 'coverage-report', 'lint']);
      expect(wf.jobs[JOB].if).toBe('always()');
      expect(wf.jobs[JOB].needs).toBe('coverage');
    });

    it('mantém set -o pipefail, captura 2>&1 e bloqueia ruído de console no job coverage', () => {
      const { run } = stepDe('coverage', 'Run Tests with Coverage');
      // Sem `pipefail` o exit code é o do `tee` (sempre zero) e uma cobertura
      // abaixo do mínimo passaria como sucesso — é o coração do gate.
      // `2>&1` garante que stderr do Jest (`console.error`/`warn`) chegue ao
      // log verificado por `Verify Zero Jest Console Noise` e publicado no PR.
      expect(run).toContain('set -o pipefail');
      expect(run).toContain('npx jest --ci --coverage 2>&1 | tee coverage-output.txt');

      const noiseGate = stepDe('coverage', 'Verify Zero Jest Console Noise');
      expect(noiseGate.run).toContain('npm run test:check-console-noise -- coverage-output.txt');

      const skipGate = stepDe('coverage', 'Verify Zero Skipped Tests');
      expect(skipGate.run).toContain(
        'node scripts/diagnostics/check-db-suites-ran.js --mode=jsdom coverage-output.txt'
      );
      const coverageSteps = wf.jobs.coverage.steps.map(step => step.name);
      expect(coverageSteps.indexOf('Verify Zero Jest Console Noise'))
        .toBeLessThan(coverageSteps.indexOf('Verify Zero Skipped Tests'));
    });

    it('executa npm run lint:chars no job lint', () => {
      const { run } = stepDe('lint', 'Run Character Lint');
      expect(run).toContain('npm run lint:chars');
    });

    it('mantém Audit Dependencies ativo no job lint sem depender de test-base e publica npm-audit-report.json como artifact', () => {
      const step = stepDe('lint', 'Audit Dependencies');
      expect(step.run).toContain('npm audit --audit-level=high');
      expect(step.run).toContain('--json');
      expect(step.run).toContain('summarize-npm-audit.js');
      expect(step['continue-on-error']).toBe(true);

      const uploadStep = stepDe('lint', 'Upload npm Audit Report');
      expect(uploadStep.if).toBe('${{ always() }}');
      expect(uploadStep.uses).toBe('actions/upload-artifact@v7');
      expect(uploadStep.with).toEqual({
        name: 'npm-audit-report',
        path: 'npm-audit-report.json',
        'if-no-files-found': 'ignore',
        'retention-days': 7,
      });

      const lintSteps = wf.jobs.lint.steps.map(s => s.name);
      expect(lintSteps.indexOf('Audit Dependencies'))
        .toBeLessThan(lintSteps.indexOf('Upload npm Audit Report'));
    });
  });

  // P2 — um literal `true` no `cancel-in-progress` faria os runs da `main` se
  // matarem entre si, e um `permissions` mal declarado ou derruba o comentário
  // no PR (checkout sem `contents: read`) ou gera um token com acesso a mais
  // do que o gate usa.
  describe('P2 — cancelamento por evento e menor privilégio', () => {
    it('deriva o grupo de concurrency do evento e só cancela em pull_request', () => {
      // Duas substrutas, não a string inteira: o prefixo do grupo é cosmético
      // e renomeá-lo não deve reprovar o teste.
      expect(wf.concurrency.group).toContain(
        "format('test-coverage-pr-{0}', github.event.pull_request.number)"
      );
      expect(wf.concurrency.group).toContain("format('test-coverage-ref-{0}', github.ref)");
      expect(wf.concurrency['cancel-in-progress']).toBe(
        "${{ github.event_name == 'pull_request' }}"
      );
    });

    it('mantém contents: read no workflow e contents + pull-requests no coverage-report', () => {
      expect(wf.permissions).toEqual({ contents: 'read' });
      expect(wf.jobs[JOB].permissions).toEqual({ contents: 'read', 'pull-requests': 'write' });
    });
  });

  // P3 — nice-to-have: sem teto, um jest/eslint travado queima os 360 min do
  // default do runner; os valores são folgados de propósito para não reprovar
  // por lentidão.
  describe('P3 — tempo-limite dos jobs', () => {
    it('aplica timeout-minutes 15/45/20 em lint/coverage/coverage-report', () => {
      expect(wf.jobs.lint['timeout-minutes']).toBe(15);
      expect(wf.jobs.coverage['timeout-minutes']).toBe(45);
      expect(wf.jobs[JOB]['timeout-minutes']).toBe(20);
    });
  });
});
