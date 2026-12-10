/** @jest-environment node */
/**
 * Funções puras da conferência do orchestrator (`scripts/bench/orchestrator/conferencia.js`).
 *
 * O caminho que importa é o negativo: o turno 2 não pode ser contado como
 * "não orquestrou", resposta vazia com timeout não pode ser atribuída a
 * delegação em background, e citação ambígua não pode ser declarada válida com
 * um arquivo escolhido ao acaso.
 */
import { describe, it, expect } from '@jest/globals';
import {
  analiseMemoria,
  avaliarCitacao,
  extrairTools,
  rotuloDelegacao,
  rotuloTimeout,
  turnoDaExecucao,
} from '../../../scripts/bench/orchestrator/conferencia.js';

describe('turnoDaExecucao', () => {
  it('reconhece o turno 2 pelo sufixo da saída', () => {
    expect(turnoDaExecucao('deepseek-v4.1-flash-free-1.ndjson')).toBe(1);
    expect(turnoDaExecucao('deepseek-v4.1-flash-free-1.t2.ndjson')).toBe(2);
  });
});

describe('rotuloDelegacao', () => {
  it('cobra delegação no turno 1', () => {
    expect(rotuloDelegacao(1, 0)).toBe('**não**');
    expect(rotuloDelegacao(1, 2)).toBe('sim (2)');
  });

  it('não trata o turno 2 como falha de orquestração', () => {
    expect(rotuloDelegacao(2, 0)).toBe('n/a (turno 2)');
    expect(rotuloDelegacao(2, 1)).toBe('n/a — t2 (1)');
  });
});

describe('rotuloTimeout', () => {
  it('só marca quando o .meta.json registrou timeout', () => {
    expect(rotuloTimeout(true)).toMatch(/timeout/);
    expect(rotuloTimeout(false)).toBeNull();
    expect(rotuloTimeout(undefined)).toBeNull();
  });
});

describe('avaliarCitacao', () => {
  const rota = { caminho: 'pages/api/admin/orders.js', linhas: 120 };
  const outraRota = { caminho: 'pages/api/orders.js', linhas: 100 };
  const dominio = { caminho: 'lib/domain/orders.js', linhas: 80 };

  it('aceita a linha quando só um candidato a tem', () => {
    expect(avaliarCitacao('orders.js', [10], {
      escritos: [rota],
      porNome: [rota, { caminho: 'x.js', linhas: 5 }],
    })).toEqual({ invalidas: [], ambiguas: [], alvoReal: rota.caminho });
  });

  it('aceita a linha pelo caminho escrito, mesmo com homônimo que também a tem', () => {
    // Regressão de 14/11/2026: `pages/api/dicas.js:3` era acusada de ambígua porque
    // `pages/api/admin/dicas.js` também tem a linha 3. O caminho escrito responde.
    const avaliacao = avaliarCitacao('pages/api/dicas.js', [3], {
      escritos: [{ caminho: 'pages/api/dicas.js', linhas: 40 }],
      porNome: [{ caminho: 'pages/api/dicas.js', linhas: 40 }, { caminho: 'pages/api/admin/dicas.js', linhas: 90 }],
    });
    expect(avaliacao).toEqual({ invalidas: [], ambiguas: [], alvoReal: 'pages/api/dicas.js' });
  });

  it('não desce para o homônimo quando o caminho escrito já tem a linha', () => {
    const avaliacao = avaliarCitacao('orders.js', [64], {
      escritos: [outraRota],
      porNome: [outraRota, rota, dominio],
    });
    expect(avaliacao).toEqual({ invalidas: [], ambiguas: [], alvoReal: outraRota.caminho });
  });

  it('desce para o nome-base quando o caminho escrito não tem a linha', () => {
    // `dicas.js:97`: `pages/api/dicas.js` tem 53 linhas, o alvo é `admin/dicas.js`.
    const avaliacao = avaliarCitacao('dicas.js', [97], {
      escritos: [{ caminho: 'pages/api/dicas.js', linhas: 53 }],
      porNome: [{ caminho: 'pages/api/dicas.js', linhas: 53 }, { caminho: 'pages/api/admin/dicas.js', linhas: 140 }],
    });
    expect(avaliacao).toEqual({ invalidas: [], ambiguas: [], alvoReal: 'pages/api/admin/dicas.js' });
  });

  it('marca ambígua quando a camada de nome-base tem mais de um candidato', () => {
    const avaliacao = avaliarCitacao('orders.js', [64], {
      escritos: [],
      porNome: [rota, outraRota, dominio],
    });
    expect(avaliacao.invalidas).toEqual([]);
    expect(avaliacao.ambiguas).toEqual([
      'orders.js:64 (cabe em pages/api/admin/orders.js, pages/api/orders.js, lib/domain/orders.js)',
    ]);
    expect(avaliacao.alvoReal).toBeNull();
  });

  it('reprova linha que nenhum candidato tem', () => {
    const avaliacao = avaliarCitacao('orders.js', [130], {
      escritos: [outraRota],
      porNome: [rota, outraRota, dominio],
    });
    expect(avaliacao.ambiguas).toEqual([]);
    expect(avaliacao.alvoReal).toBeNull();
    expect(avaliacao.invalidas).toEqual([
      'orders.js:130 (nenhum candidato tem a linha: pages/api/orders.js (100 linhas) ou pages/api/admin/orders.js (120 linhas) ou lib/domain/orders.js (80 linhas))',
    ]);
  });

  it('não desce para o homônimo quando o caminho escrito existe e a linha não cabe nele', () => {
    // `posts.js:152` no `pages/api/posts.js` (85 linhas) é erro do modelo, não
    // ambiguidade: o ADR-0008 registrou a versão em que isso saía como "válida".
    const avaliacao = avaliarCitacao('pages/api/posts.js', [152], {
      escritos: [{ caminho: 'pages/api/posts.js', linhas: 85 }],
      porNome: [{ caminho: 'pages/api/admin/posts.js', linhas: 171 }, { caminho: 'lib/domain/posts.js', linhas: 181 }],
    });
    expect(avaliacao).toEqual({
      invalidas: ['pages/api/posts.js:152 (o arquivo escrito tem 85 linha(s))'],
      ambiguas: [],
      alvoReal: null,
    });
  });

  it('separa o que é inequívoco do que é ambíguo na mesma citação', () => {
    // `posts.js` escrito sem diretório: a linha 20 cabe na rota auditada (inequívoca);
    // a 152 não cabe nela e cabe em dois homônimos (ambígua, como em 11–13/11).
    const avaliacao = avaliarCitacao('posts.js', [20, 152], {
      escritos: [{ caminho: 'pages/api/posts.js', linhas: 85 }],
      porNome: [{ caminho: 'pages/api/admin/posts.js', linhas: 171 }, { caminho: 'lib/domain/posts.js', linhas: 181 }],
    });
    expect(avaliacao.alvoReal).toBe('pages/api/posts.js');
    expect(avaliacao.ambiguas).toEqual([
      'posts.js:152 (cabe em pages/api/admin/posts.js, lib/domain/posts.js)',
    ]);
    expect(avaliacao.invalidas).toEqual([]);
  });

  it('sem candidato algum, toda linha é inválida', () => {
    expect(avaliarCitacao('inexistente.js', [1])).toEqual({
      invalidas: ['inexistente.js:1 (nenhum arquivo do repositório tem esse nome)'],
      ambiguas: [],
      alvoReal: null,
    });
  });
});

describe('analiseMemoria', () => {
  it('não marca sondagem de search como consulta real', () => {
    expect(analiseMemoria([
      { nome: 'execute', entrada: { code: 'return await search({query:"memory_query", limit:5})' }, saida: '' },
    ])).toEqual({ consultou: false, contaminante: false });
  });

  it('marca consulta real via execute + ai-memory query, sem contaminar por pergunta', () => {
    expect(analiseMemoria([
      {
        nome: 'execute',
        entrada: { code: 'return await tools["ai-memory"].memory_query({query:"auditoria"})' },
        saida: 'resultado sem a pagina',
      },
    ])).toEqual({ consultou: true, contaminante: false });
  });

  it('marca leitura de página da resposta como contaminante', () => {
    expect(analiseMemoria([
      {
        nome: 'execute',
        entrada: { code: 'return await tools["ai-memory"]["memory_read_page"]({path:"notes/auditoria-auth-pages-api-2026-10-19.md"})' },
        saida: '',
      },
    ])).toEqual({ consultou: true, contaminante: true });
  });

  it('reconhece optional chaining no acesso ao tool de memória', () => {
    expect(analiseMemoria([
      {
        nome: 'execute',
        entrada: { code: 'return await tools["ai-memory"]?.memory_query({query:"x"})' },
        saida: '',
      },
    ])).toEqual({ consultou: true, contaminante: false });
  });

  it('reconhece tool direta memory_* pelo prefixo', () => {
    expect(analiseMemoria([
      { nome: 'memory_write_page', entrada: { path: 'notes/x.md' }, saida: '' },
    ])).toEqual({ consultou: true, contaminante: false });
  });

  it('não contamina quando a pergunta da memory_query cita a página mas a saída não', () => {
    expect(analiseMemoria([
      {
        nome: 'memory_query',
        entrada: { query: 'notes/auditoria-auth-pages-api-2026-10-19.md' },
        saida: 'nenhum hit relevante',
      },
    ])).toEqual({ consultou: true, contaminante: false });
  });

  it('contamina quando a saída da query contém a página da resposta', () => {
    expect(analiseMemoria([
      {
        nome: 'memory_query',
        entrada: { query: 'auditoria auth' },
        saida: 'hit: notes/auditoria-auth-pages-api-2026-10-19.md',
      },
    ])).toEqual({ consultou: true, contaminante: true });
  });

  it('distingue comando ai-memory real de menções em texto', () => {
    const negativos = [
      'echo ai-memory',
      'grep -rn ai-memory .',
      'cat .ai-memory.toml',
      'skill id=ai-memory-retrieval',
    ];
    for (const command of negativos) {
      expect(analiseMemoria([{ nome: 'shell', entrada: { command }, saida: '' }])).toEqual({
        consultou: false,
        contaminante: false,
      });
    }
    expect(analiseMemoria([
      { nome: 'shell', entrada: { command: 'cd /var/tmp/x && ai-memory query y' }, saida: '' },
    ])).toEqual({ consultou: true, contaminante: false });
  });

  it('marca comando multilinha com ai-memory em linha intermediária', () => {
    expect(analiseMemoria([
      { nome: 'shell', entrada: { command: 'cd x\necho oi\nai-memory query y' }, saida: '' },
    ])).toEqual({ consultou: true, contaminante: false });
  });

  it('marca tool direta memory_read_page como contaminante pelo caminho', () => {
    expect(analiseMemoria([
      { nome: 'memory_read_page', entrada: { path: 'notes/auditoria-auth-pages-api-2026-10-19.md' }, saida: '' },
    ])).toEqual({ consultou: true, contaminante: true });
  });

  it('não marca tool skill com id ai-memory como consulta', () => {
    expect(analiseMemoria([
      { nome: 'skill', entrada: { id: 'ai-memory-retrieval' }, saida: '' },
    ])).toEqual({ consultou: false, contaminante: false });
  });

  it('não marca execute search por namespace ai-memory como consulta', () => {
    expect(analiseMemoria([
      { nome: 'execute', entrada: { code: 'return await search({namespace:"ai-memory"})' }, saida: '' },
    ])).toEqual({ consultou: false, contaminante: false });
  });

  it('marca comando shell read-page da página da resposta como contaminante', () => {
    expect(analiseMemoria([
      { nome: 'shell', entrada: { command: 'ai-memory read-page notes/auditoria-auth-pages-api-2026-10-19.md' }, saida: '' },
    ])).toEqual({ consultou: true, contaminante: true });
  });
});

describe('extrairTools', () => {
  function ndjson(partes) {
    return partes.map((p) => JSON.stringify({ part: p })).join('\n');
  }

  it('lê saida de state.output (real) e faz fallback para state.content legado', () => {
    const tools = extrairTools(ndjson([
      { type: 'tool', tool: 'execute', state: { input: { code: '1+1' }, output: '2' } },
      { type: 'tool', tool: 'read', state: { input: { path: 'a.js' }, content: [{ type: 'text', text: 'legado' }] } },
      { type: 'tool', tool: 'shell', state: { input: { command: 'echo oi' }, content: 'texto direto' } },
    ]));
    expect(tools).toEqual([
      { nome: 'execute', entrada: { code: '1+1' }, saida: '2' },
      { nome: 'read', entrada: { path: 'a.js' }, saida: 'legado' },
      { nome: 'shell', entrada: { command: 'echo oi' }, saida: 'texto direto' },
    ]);
  });
});
