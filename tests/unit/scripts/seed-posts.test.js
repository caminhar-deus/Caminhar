import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { suppressConsoleError } from '../../helpers/console.js';

// `loadEnv()` roda no topo do módulo, antes de qualquer teste: sem este mock o
// import real tentaria ler/validar os arquivos .env.
jest.mock('../../../scripts/utils/load-env.js', () => ({
  loadEnv: jest.fn(),
}));

// O script importa { query, closePool } de scripts/db/connection.js — mockar
// esse módulo exato evita abrir um pool real contra o banco.
jest.mock('../../../scripts/db/connection.js', () => ({
  query: mockQuery,
  closePool: jest.fn(),
}));

// Prefixo `mock` é o único que o babel-plugin-jest-hoist permite referenciar
// dentro do factory. Mesma instância reutilizada após os `jest.resetModules()`.
const mockQuery = jest.fn();

const COLUNAS_POR_POST = 6;

describe('seed-posts.js — seed de posts', () => {
  let seedPostRecords;
  let consoleErrorSpy;
  let consoleLogSpy;

  beforeEach(async () => {
    jest.resetModules();
    jest.clearAllMocks();
    consoleErrorSpy = suppressConsoleError();
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    ({ default: seedPostRecords } = await import('../../../scripts/seed-posts.js'));
  });

  afterEach(() => {
    consoleLogSpy?.mockRestore();
    consoleErrorSpy?.mockRestore();
    jest.clearAllMocks();
  });

  it('insere os 8 posts em um único INSERT parametrizado', async () => {
    mockQuery.mockResolvedValue({ rows: [] });

    await seedPostRecords();

    expect(mockQuery).toHaveBeenCalledTimes(1);
    const [sql, parametros] = mockQuery.mock.calls[0];

    expect(sql).toContain('INSERT INTO posts (title, slug, excerpt, content, image_url, published) VALUES');
    expect(sql).toContain('ON CONFLICT (slug) DO NOTHING');
    expect(sql).toContain('($1, $2, $3, $4, $5, $6)');
    // Último post (rascunho) fecha a grade de 48 parâmetros.
    expect(sql).toContain('($43, $44, $45, $46, $47, $48)');
    expect(parametros).toHaveLength(8 * COLUNAS_POR_POST);
  });

  it('preserva os valores do seed na ordem das colunas', async () => {
    mockQuery.mockResolvedValue({ rows: [] });

    await seedPostRecords();

    const [, parametros] = mockQuery.mock.calls[0];
    const slugs = parametros.filter((_, indice) => indice % COLUNAS_POR_POST === 1);
    expect(slugs).toEqual([
      'bem-vindo-ao-caminhar-com-deus',
      'a-importancia-da-oracao',
      'fe-em-tempos-dificeis',
      'o-poder-da-gratidao',
      'versiculos-para-meditar',
      'proposito-e-vocacao',
      'o-caminho-da-fe',
      'post-de-rascunho',
    ]);
    expect(parametros[0]).toBe('Bem-vindo ao Caminhar com Deus');
    expect(parametros[parametros.length - 1]).toBe(false);
    expect(parametros[parametros.length - 2]).toBeNull();
  });

  it('propaga o erro do banco e o registra no console', async () => {
    mockQuery.mockRejectedValue(new Error('boom'));

    await expect(seedPostRecords()).rejects.toThrow('boom');
    expect(consoleErrorSpy).toHaveBeenCalledWith('❌ Erro ao inserir posts:', 'boom');
  });
});
