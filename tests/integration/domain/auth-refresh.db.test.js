/**
 * Testes de Integração com Banco Real (PostgreSQL) — Refresh Tokens Admin (`refresh_tokens`).
 *
 * Valida contra container PostgreSQL real (Testcontainers) as queries SQL de
 * `lib/auth/auth.js` sobre `refresh_tokens`, `users` e `roles` (OC-17 / ADR-0039):
 * - inserção e validação em `refresh_tokens` (`storeRefreshToken`, `validateRefreshToken`);
 * - expiração e rejeição de tokens inválidos/expirados;
 * - rotação atômica de uso único em `refreshAccessToken` (`UPDATE ... RETURNING user_id`),
 *   carregamento real de `roles.permissions` (TEXT -> string[]) e bloqueio de replay;
 * - revogação individual (`revokeRefreshToken`) e global por usuário (`revokeAllUserRefreshTokens`).
 *
 * Para executar: npm run test:db:container
 * Requer: Docker disponível
 */
import { jest, describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from '@jest/globals';
import { createTestDb, applyMigrations, withTransaction, isDockerAvailable } from '../../helpers/db-test.js';
import {
  storeRefreshToken,
  validateRefreshToken,
  refreshAccessToken,
  revokeRefreshToken,
  revokeAllUserRefreshTokens,
  verifyToken,
} from '../../../lib/auth/auth.js';
import permissionsList from '../../../lib/domain/permissions.js';

let mockDbQuery = null;

jest.mock('../../../lib/infra/db.js', () => ({
  query: (...args) => {
    if (typeof mockDbQuery !== 'function') {
      return Promise.reject(new Error('mockDbQuery não configurado para este teste'));
    }
    return mockDbQuery(...args);
  },
}));

let pool;
let tx;

beforeAll(async () => {
  if (!isDockerAvailable()) {
    return;
  }
  pool = createTestDb();
  await applyMigrations();
});

afterAll(async () => {
  if (tx && typeof tx.rollback === 'function') {
    try { await tx.rollback(); } catch { /* rollback de segurança */ }
  }
  if (pool) {
    await pool.end();
  }
});

beforeEach(async () => {
  if (!pool) return;
  tx = await withTransaction(pool);
  mockDbQuery = (text, params) => tx.query(text, params);
});

afterEach(async () => {
  mockDbQuery = null;
  if (tx) {
    await tx.rollback();
  }
});

/**
 * describeIf condicional: só executa testes se Docker estiver disponível.
 */
const describeIf = isDockerAvailable() ? describe : describe.skip;

/**
 * Cria usuário administrativo temporário dentro da transação isolada.
 * @param {string} [role='admin']
 */
async function insertTestUser(role = 'admin') {
  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const { rows } = await tx.query(
    `INSERT INTO users (username, password, role) VALUES ($1, $2, $3) RETURNING id, username, role`,
    [`auth_db_${uniqueSuffix}`, '$2a$10$dummyhashfortestingonly00000000000000000000000000', role]
  );
  return rows[0];
}

describeIf('Autenticação Admin (refresh_tokens) — Integração com PostgreSQL Real', () => {
  it('storeRefreshToken e validateRefreshToken persistem e validam tokens válidos, inexistentes e expirados', async () => {
    const user = await insertTestUser('admin');
    const token = `refresh-valid-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    await storeRefreshToken(user.id, token);

    const validRow = await validateRefreshToken(token);
    expect(validRow).toBeTruthy();
    expect(validRow.user_id).toBe(user.id);
    expect(validRow.token).toBe(token);
    expect(validRow.revoked).toBe(false);
    expect(new Date(validRow.expires_at).getTime()).toBeGreaterThan(Date.now());

    expect(await validateRefreshToken('token-inexistente-no-banco')).toBeNull();

    await tx.query(
      `UPDATE refresh_tokens SET expires_at = NOW() - INTERVAL '1 minute' WHERE token = $1`,
      [token]
    );
    expect(await validateRefreshToken(token)).toBeNull();
  });

  it('refreshAccessToken executa consumo atômico de uso único, carrega roles.permissions e bloqueia replay', async () => {
    const { up: seedDefaultRoles } = await import('../../../scripts/migrations/018-seed-default-roles.js');
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    try {
      await seedDefaultRoles({ query: (text, params) => tx.query(text, params) });
    } finally {
      consoleSpy.mockRestore();
    }

    const user = await insertTestUser('admin');
    const initialToken = `refresh-rotate-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await storeRefreshToken(user.id, initialToken);

    const rotated = await refreshAccessToken(initialToken);
    expect(rotated.error).toBeNull();
    expect(rotated.accessToken).toEqual(expect.any(String));
    expect(rotated.refreshToken).toEqual(expect.any(String));
    expect(rotated.refreshToken).not.toBe(initialToken);

    const decoded = verifyToken(rotated.accessToken);
    expect(decoded).toMatchObject({
      userId: user.id,
      username: user.username,
      role: 'admin',
    });

    expect(rotated.user).toEqual({
      id: user.id,
      username: user.username,
      role: 'admin',
      permissions: permissionsList,
      permissionsLoaded: true,
    });

    // Token antigo foi marcado como revogado e não pode ser reutilizado (anti-replay atômico)
    const oldRow = await tx.query('SELECT revoked FROM refresh_tokens WHERE token = $1', [initialToken]);
    expect(oldRow.rows[0]?.revoked).toBe(true);

    const replayAttempt = await refreshAccessToken(initialToken);
    expect(replayAttempt).toEqual({
      error: 'INVALID_REFRESH_TOKEN',
      message: 'Refresh token inválido ou expirado',
    });

    // O novo token emitido encontra-se ativo no banco
    const nextValid = await validateRefreshToken(rotated.refreshToken);
    expect(nextValid).toMatchObject({ user_id: user.id, revoked: false });
  });

  it('revokeRefreshToken e revokeAllUserRefreshTokens isolam corretamente token individual e usuário alvo', async () => {
    const userA = await insertTestUser('admin');
    const userB = await insertTestUser('user');

    const tokenA1 = `tok-a1-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const tokenA2 = `tok-a2-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const tokenB1 = `tok-b1-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    await storeRefreshToken(userA.id, tokenA1);
    await storeRefreshToken(userA.id, tokenA2);
    await storeRefreshToken(userB.id, tokenB1);

    await revokeRefreshToken(tokenA1);
    expect(await validateRefreshToken(tokenA1)).toBeNull();
    expect(await validateRefreshToken(tokenA2)).not.toBeNull();
    expect(await validateRefreshToken(tokenB1)).not.toBeNull();

    await revokeAllUserRefreshTokens(userA.id);
    expect(await validateRefreshToken(tokenA2)).toBeNull();
    expect(await validateRefreshToken(tokenB1)).not.toBeNull();
  });
});
