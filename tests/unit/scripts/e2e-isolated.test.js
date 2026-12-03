/** @jest-environment node */
import bcrypt from 'bcryptjs';

jest.mock('@testcontainers/postgresql', () => ({
  __esModule: true,
  default: { PostgreSqlContainer: jest.fn() },
  PostgreSqlContainer: jest.fn(),
}));

jest.mock('pg', () => {
  const query = jest.fn();
  const connect = jest.fn();
  const end = jest.fn();
  const Client = jest.fn(() => ({ connect, query, end }));
  Client.__mocks = { query, connect, end };
  return {
    __esModule: true,
    default: { Client },
    Client,
  };
});

import pg from 'pg';
import {
  E2E_ADMIN_PASSWORD,
  E2E_ADMIN_USERNAME,
  E2E_PRODUCTS,
  seedAdminUser,
  seedProducts,
} from '../../../scripts/e2e-isolated.js';

const { Client: mockClientCtor } = pg;
const { query: mockQuery, connect: mockConnect, end: mockEnd } = mockClientCtor.__mocks;

describe('scripts/e2e-isolated (seeders adicionais)', () => {
  const TEST_DB_URL = 'postgresql://e2e:e2e@localhost:5432/caminhar_e2e';
  let logSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    mockConnect.mockResolvedValue(undefined);
    mockEnd.mockResolvedValue(undefined);
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  test('seedAdminUser gera hash bcrypt válido e faz upsert idempotente do usuário admin', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });

    await seedAdminUser(TEST_DB_URL);

    expect(mockClientCtor).toHaveBeenCalledWith({ connectionString: TEST_DB_URL });
    expect(mockConnect).toHaveBeenCalledTimes(1);
    expect(mockQuery).toHaveBeenCalledTimes(1);

    const [sql, params] = mockQuery.mock.calls[0];
    expect(sql).toMatch(/INSERT INTO users/i);
    expect(sql).toMatch(/ON CONFLICT \(username\) DO UPDATE/i);
    expect(params[0]).toBe(E2E_ADMIN_USERNAME);
    expect(params[2]).toBe('admin');
    expect(await bcrypt.compare(E2E_ADMIN_PASSWORD, params[1])).toBe(true);
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });

  test('seedProducts insere os 2 produtos (external e internal) quando ainda não existem e fecha cliente em erro', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] }) // external select
      .mockResolvedValueOnce({ rows: [] }) // external insert
      .mockResolvedValueOnce({ rows: [] }) // internal select
      .mockResolvedValueOnce({ rows: [] }); // internal insert

    await seedProducts(TEST_DB_URL);

    expect(E2E_PRODUCTS).toHaveLength(2);
    expect(mockQuery).toHaveBeenCalledTimes(4);
    expect(mockQuery.mock.calls[1][0]).toMatch(/INSERT INTO products/i);
    expect(mockQuery.mock.calls[1][1]).toContain('external');
    expect(mockQuery.mock.calls[3][0]).toMatch(/INSERT INTO products/i);
    expect(mockQuery.mock.calls[3][1]).toContain('internal');
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });

  test('seedProducts atualiza produtos existentes de forma idempotente e fecha conexão mesmo em falha', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ id: 10 }] }) // external exists
      .mockResolvedValueOnce({ rows: [] }) // external update
      .mockResolvedValueOnce({ rows: [{ id: 20 }] }) // internal exists
      .mockRejectedValueOnce(new Error('DB write error')); // internal update failure

    await expect(seedProducts(TEST_DB_URL)).rejects.toThrow('DB write error');

    expect(mockQuery.mock.calls[1][0]).toMatch(/UPDATE products/i);
    expect(mockQuery.mock.calls[1][1].at(-1)).toBe(10);
    expect(mockQuery.mock.calls[3][0]).toMatch(/UPDATE products/i);
    expect(mockQuery.mock.calls[3][1].at(-1)).toBe(20);
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });
});
