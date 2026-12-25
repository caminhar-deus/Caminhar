import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';

jest.mock('../../../lib/infra/db.js', () => require('../../mocks/db-module').mockDb());

// Convenção do projeto (ver tests/integration/api/musicas.test.js): o logger real
// imprime via console.error e polui a saída do Jest nos testes que provocam
// erros de propósito. Mockar o módulo silencia a saída E torna o log assertável.
jest.mock('../../../lib/infra/logger.js', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('../../../lib/cache/cache.js', () => {
  const actual = jest.requireActual('../../../lib/cache/cache.js');
  return {
    ...actual,
    checkRateLimit: jest.fn().mockResolvedValue(false),
  };
});

// Importa o handler
import handler from '../../../pages/api/dicas.js';
import { query } from '../../../lib/infra/db.js';
import { invalidateCache, checkRateLimit } from '../../../lib/cache/cache.js';
import { logger } from '../../../lib/infra/logger.js';

describe('API Pública - Dicas do Dia (/api/dicas)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    checkRateLimit.mockResolvedValue(false);
    // Limpa o cache entre testes para evitar que o resultado de um teste
    // influencie o outro (getOrSetCache mantém estado em memória)
    await invalidateCache('dicas:public:published:*');
  });

  it('deve retornar 200 e a lista de dicas publicadas paginada', async () => {
    const mockDicas = [{ id: 1, name: 'Dica 1', content: 'Conteúdo' }];

    // A API executa duas queries simultâneas via Promise.all:
    //   1. SELECT COUNT(*) FROM dicas WHERE published = true
    //   2. SELECT id, name, content FROM dicas WHERE published = true LIMIT $1 OFFSET $2
    query.mockResolvedValueOnce({ rows: [{ count: '1' }] }); // COUNT
    query.mockResolvedValueOnce({ rows: mockDicas });         // SELECT

    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);

    const response = JSON.parse(res._getData());
    expect(response.success).toBe(true);
    expect(response.data).toEqual(mockDicas);
    expect(response.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });
  });

  it('deve retornar 400 para parâmetros de paginação inválidos', async () => {
    const { req, res } = createMocks({ method: 'GET', query: { page: '-1' } });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(400);

    const response = JSON.parse(res._getData());
    expect(response).toEqual({
      error: 'Bad Request',
      message: 'Parâmetros de paginação inválidos',
    });
  });

  it('deve paginar com page e limit explícitos', async () => {
    const mockDicas = [{ id: 2, name: 'Dica 2', content: 'Conteúdo' }];

    query.mockResolvedValueOnce({ rows: [{ count: '6' }] }); // COUNT
    query.mockResolvedValueOnce({ rows: mockDicas });         // SELECT

    const { req, res } = createMocks({ method: 'GET', query: { page: '2', limit: '5' } });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);

    const response = JSON.parse(res._getData());
    expect(response.data).toEqual(mockDicas);
    expect(response.pagination).toEqual({
      page: 2,
      limit: 5,
      total: 6,
      totalPages: 2,
    });
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('LIMIT $1 OFFSET $2'),
      [5, 5]
    );
  });

  it('deve retornar 500 se ocorrer um erro no banco', async () => {
    query.mockRejectedValueOnce(new Error('Erro DB'));

    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(500);
    // Sem o logger mockado este log era só ruído de console; agora ele também
    // cobre a linha de logger.error do handler (pages/api/dicas.js).
    expect(logger.error).toHaveBeenCalledWith(
      'Dicas',
      expect.stringContaining('Erro'),
      expect.objectContaining({ message: 'Erro DB' })
    );
  });

  it('deve retornar 405 se o método não for GET', async () => {
    const { req, res } = createMocks({ method: 'POST' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(405);
  });

  it('deve retornar 429 quando o rate limit for excedido e tratar COUNT vazio como total 0', async () => {
    checkRateLimit.mockResolvedValueOnce(true);

    const { req: rlReq, res: rlRes } = createMocks({
      method: 'GET',
      socket: { remoteAddress: '203.0.113.210' },
    });
    await handler(rlReq, rlRes);

    expect(rlRes._getStatusCode()).toBe(429);
    expect(query).not.toHaveBeenCalled();

    query.mockResolvedValueOnce({ rows: [] });
    query.mockResolvedValueOnce({ rows: [] });

    const { req: emptyReq, res: emptyRes } = createMocks({ method: 'GET' });
    await handler(emptyReq, emptyRes);

    expect(emptyRes._getStatusCode()).toBe(200);
    const body = JSON.parse(emptyRes._getData());
    expect(body.data).toEqual([]);
    expect(body.pagination.total).toBe(0);
  });
});
