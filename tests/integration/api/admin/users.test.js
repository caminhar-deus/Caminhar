import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';

// Mocks do banco de dados
jest.mock('../../../../lib/infra/db.js', () => require('../../../mocks/db-module').mockDb());

// Mocks para CRUD (createRecord, updateRecords, deleteRecords)
jest.mock('../../../../lib/crud/crud.js', () => ({
  createRecord: jest.fn(),
  updateRecords: jest.fn(),
  deleteRecords: jest.fn(),
}));

// Mocks para auditoria (logActivity)
jest.mock('../../../../lib/domain/audit.js', () => ({
  logActivity: jest.fn(),
}));

// Mocks de autenticação
jest.mock('../../../../lib/auth/auth.js', () => {
  const mockModule = {
    getAuthToken: jest.fn(),
    verifyToken: jest.fn(),
    hashPassword: jest.fn(),
    withAuth: jest.fn((handler) => async (req, res) => {
      const token = mockModule.getAuthToken();
      if (!token) {
        return res.status(401).json({ error: 'Não autenticado', message: 'Token ausente' });
      }
      const user = mockModule.verifyToken(token);
      if (!user) {
        return res.status(401).json({ error: 'Token ausente ou inválido', message: 'Token inválido ou expirado' });
      }
      req.user = user;
      return handler(req, res);
    }),
  };
  return mockModule;
});

// Mocks do cache (Rate Limit)
jest.mock('../../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn(),
}));

import handler from '../../../../pages/api/admin/users.js';
import { query } from '../../../../lib/infra/db.js';
import { createRecord, updateRecords, deleteRecords } from '../../../../lib/crud/crud.js';
import { logActivity } from '../../../../lib/domain/audit.js';
import { getAuthToken, verifyToken, hashPassword } from '../../../../lib/auth/auth.js';
import { checkRateLimit } from '../../../../lib/cache/cache.js';

describe('API Admin - Gestão de Usuários (/api/admin/users)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default: Logado como admin, sem rate limit e com bcrypt "simulado"
    getAuthToken.mockReturnValue('fake-token');
    verifyToken.mockReturnValue({ userId: 1, username: 'admin_user', role: 'admin' });
    checkRateLimit.mockResolvedValue(false);
    hashPassword.mockResolvedValue('hashed_password_123');

    // Fallback padrão para queries
    query.mockImplementation(async (sql, params) => {
      if (sql.includes('SELECT permissions FROM roles')) {
        return { rows: [{ permissions: ['Usuários', 'Segurança'] }] };
      }
      // Validação de integridade do nome do cargo (ADR-0010): espelha a tabela
      // `roles` (migração 018 semeia apenas 'admin' e 'user') — só cargo
      // existente devolve row.
      if (sql.includes('SELECT name FROM roles WHERE name')) {
        const roleName = params?.[0];
        return { rows: ['admin', 'user'].includes(roleName) ? [{ name: roleName }] : [] };
      }
      return { rows: [] };
    });
  });

  describe('Segurança, Autenticação e Rate Limit', () => {
    it('deve retornar 401 se o token não for enviado', async () => {
      getAuthToken.mockReturnValue(null);
      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(401);
    });

    it('deve retornar 401 se o token for inválido ou expirado', async () => {
      getAuthToken.mockReturnValue('token-invalido');
      verifyToken.mockReturnValue(null); // Simula um token que não pode ser verificado

      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(401);
      expect(JSON.parse(res._getData()).error).toContain('Token ausente ou inválido');
    });

    it('deve retornar 403 se o usuário não for admin e não tiver a permissão necessária', async () => {
      verifyToken.mockReturnValue({ userId: 2, username: 'editor', role: 'comum' });
      query.mockImplementationOnce(async () => ({ rows: [{ permissions: ['Posts/Artigos'] }] }));
      
      const { req, res } = createMocks({ method: 'GET' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(403);
    });

    it('deve retornar 429 se o Rate Limit de mutações for excedido', async () => {
      checkRateLimit.mockResolvedValueOnce(true); // Simula o limite atingido
      const { req, res } = createMocks({ method: 'POST' });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(429);
      expect(JSON.parse(res._getData()).error).toContain('Muitas requisições');
    });
  });

  describe('GET - Listar Usuários', () => {
    it('deve retornar 200, paginar os resultados e ignorar devolução de senhas', async () => {
      query.mockImplementation(async (sql) => {
        if (sql.includes('SELECT permissions FROM roles')) return { rows: [{ permissions: ['Usuários'] }] };
        if (sql.includes('SELECT COUNT(*)')) return { rows: [{ count: '2' }] };
        if (sql.includes('SELECT id, username, role')) return { 
          rows: [{ id: 1, username: 'admin' }, { id: 2, username: 'tester' }] 
        };
        return { rows: [] };
      });

      const { req, res } = createMocks({ method: 'GET', query: { page: '1', limit: '10' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      const response = JSON.parse(res._getData());
      
      expect(response.data).toHaveLength(2);
      expect(response.pagination).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
    });

    it('deve incluir o filtro de busca corretamente (LOWER LIKE)', async () => {
      const { req, res } = createMocks({ method: 'GET', query: { search: 'Admin' } });
      await handler(req, res);
      
      expect(res._getStatusCode()).toBe(200);
      expect(query).toHaveBeenCalledWith(expect.stringContaining('LOWER(username) LIKE $1'), expect.arrayContaining(['%admin%']));
    });
  });

  describe('POST - Criar Usuário', () => {
    const validPayload = { username: 'novo_user', password: 'SenhaForte123', role: 'admin' };

    it('deve retornar 400 se username ou senha estiverem ausentes', async () => {
      const { req, res } = createMocks({ method: 'POST', body: { username: 'apenas_user' } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
    });

    it('deve retornar 400 se o usuário já existir no banco', async () => {
      query.mockImplementation(async (sql, params) => {
        if (sql.includes('SELECT permissions FROM roles')) return { rows: [{ permissions: ['Usuários'] }] };
        if (sql.includes('SELECT name FROM roles WHERE name')) return { rows: [{ name: params?.[0] }] };
        if (sql.includes('LOWER(username) = LOWER') || sql.includes('SELECT id FROM users WHERE username')) return { rows: [{ id: 99 }] }; // Já existe
        return { rows: [] };
      });

      const { req, res } = createMocks({ method: 'POST', body: validPayload });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
      expect(JSON.parse(res._getData()).error).toContain('já está em uso');
    });

    it('deve aplicar o hash na senha, criar o usuário, registrar no log e retornar 201', async () => {
      createRecord.mockResolvedValueOnce({ id: 5, username: 'novo_user', role: 'admin' });

      const { req, res } = createMocks({ method: 'POST', body: validPayload });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      expect(hashPassword).toHaveBeenCalledWith('SenhaForte123');
      expect(createRecord).toHaveBeenCalledWith('users', expect.objectContaining({ password: 'hashed_password_123' }), expect.any(Array));
      expect(logActivity).toHaveBeenCalledWith('admin_user', 'CRIAR USUÁRIO', 'USER', 5, expect.any(String), expect.any(String));
    });

    it('permite que um cargo com apenas a permissão `Usuários` crie um usuário `admin` (modelo declarado no ADR-0010)', async () => {
      verifyToken.mockReturnValue({ userId: 2, username: 'editor', role: 'editor' });
      query.mockImplementation(async (sql, params) => {
        if (sql.includes('SELECT permissions FROM roles')) return { rows: [{ permissions: ['Usuários'] }] };
        if (sql.includes('SELECT name FROM roles WHERE name')) return { rows: [{ name: params?.[0] }] };
        return { rows: [] }; // `SELECT id FROM users ...` vazio: username livre
      });
      createRecord.mockResolvedValueOnce({ id: 9, username: 'novo_admin', role: 'admin' });

      const { req, res } = createMocks({
        method: 'POST',
        body: { username: 'novo_admin', password: 'SenhaForte123', role: 'admin' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(201);
      expect(createRecord).toHaveBeenCalledWith(
        'users',
        { username: 'novo_admin', password: 'hashed_password_123', role: 'admin' },
        ['id', 'username', 'role'],
      );
      expect(logActivity).toHaveBeenCalledWith(
        'editor',
        'CRIAR USUÁRIO',
        'USER',
        9,
        'Criou o usuário: novo_admin',
        expect.any(String),
      );
    });

    it('nega com 403 o POST que pede cargo `admin` quando o cargo do solicitante não tem `Usuários` nem `Segurança`', async () => {
      verifyToken.mockReturnValue({ userId: 3, username: 'autor', role: 'editor' });
      query.mockImplementation(async (sql) => {
        if (sql.includes('SELECT permissions FROM roles')) return { rows: [{ permissions: ['Posts/Artigos'] }] };
        return { rows: [] };
      });

      const { req, res } = createMocks({
        method: 'POST',
        body: { username: 'novo_admin', password: 'SenhaForte123', role: 'admin' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(403);
      expect(createRecord).not.toHaveBeenCalled();
    });

    // ── Regressão ADR-0010: integridade do nome do cargo ────────────────

    it('deve retornar 400 nomeando o cargo quando `role` não existe na tabela roles', async () => {
      // Sem a validação, o handler segurava o cargo inexistente e gravava o
      // usuário — que ficava sem permissão nenhuma (fail-closed mudo).
      createRecord.mockResolvedValueOnce({ id: 7, username: 'novo_user', role: 'cargo-que-nao-existe' });

      const { req, res } = createMocks({
        method: 'POST',
        body: { username: 'novo_user', password: 'SenhaForte123', role: 'cargo-que-nao-existe' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      const response = JSON.parse(res._getData());
      expect(response.message).toContain('cargo-que-nao-existe');
      expect(createRecord).not.toHaveBeenCalled();
    });

    it('deve retornar 400 quando o body não informa `role` (sem default implícito de admin)', async () => {
      // O `.default('admin')` antigo criava administrador num POST direto sem
      // cargo; a interface nunca envia `role` vazio (AdminUsersTab exige min(1)).
      createRecord.mockResolvedValueOnce({ id: 8, username: 'sem_cargo', role: 'admin' });

      const { req, res } = createMocks({
        method: 'POST',
        body: { username: 'sem_cargo', password: 'SenhaForte123' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(JSON.parse(res._getData()).errors).toHaveProperty('role');
      expect(createRecord).not.toHaveBeenCalled();
    });
  });

  describe('PUT - Atualizar Usuário', () => {
    it('deve fazer hash de uma NOVA senha se ela for fornecida', async () => {
      updateRecords.mockResolvedValueOnce([{ id: 2, username: 'editado' }]);
      
      const { req, res } = createMocks({ method: 'PUT', body: { id: 2, password: 'NovaSenha123' } });
      await handler(req, res);
      
      expect(res._getStatusCode()).toBe(200);
      expect(hashPassword).toHaveBeenCalledWith('NovaSenha123');
      expect(updateRecords).toHaveBeenCalledWith('users', expect.objectContaining({ password: 'hashed_password_123' }), { id: 2 }, expect.any(Array));
    });

    it('deve retornar 400 se a nova senha não atender à política (ADR-0031)', async () => {
      const { req, res } = createMocks({ method: 'PUT', body: { id: 2, password: 'nova_senha' } }); // sem maiúscula/número
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(JSON.parse(res._getData()).errors).toHaveProperty('password');
      expect(updateRecords).not.toHaveBeenCalled();
    });

    it('NÃO deve processar hash ou tentar alterar a senha se o campo vier vazio ou ausente', async () => {
      updateRecords.mockResolvedValueOnce([{ id: 2, username: 'editado' }]);
      
      const { req, res } = createMocks({ method: 'PUT', body: { id: 2, username: 'editado', password: '  ' } }); // Senha em branco
      await handler(req, res);
      
      expect(res._getStatusCode()).toBe(200);
      expect(hashPassword).not.toHaveBeenCalled();
      // Verifica se a propriedade "password" foi efetivamente deletada do payload de atualização
      expect(updateRecords).toHaveBeenCalledWith('users', expect.not.objectContaining({ password: expect.anything() }), { id: 2 }, expect.any(Array));
    });

    // ── Regressão ADR-0010: integridade do nome do cargo ────────────────

    it('deve retornar 400 nomeando o cargo quando o PUT informa `role` inexistente', async () => {
      updateRecords.mockResolvedValueOnce([{ id: 2, username: 'editado', role: 'cargo-que-nao-existe' }]);

      const { req, res } = createMocks({
        method: 'PUT',
        body: { id: 2, username: 'editado', role: 'cargo-que-nao-existe' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(JSON.parse(res._getData()).message).toContain('cargo-que-nao-existe');
      expect(updateRecords).not.toHaveBeenCalled();
    });

    // ── Trava de integridade do administrador protegido (§9 doc privado) ──

    it('deve retornar 400 ao tentar mudar o cargo do usuário administrador protegido', async () => {
      const protectedAdmin = process.env.ADMIN_USERNAME || 'admin';
      query.mockImplementation(async (sql) => {
        if (sql.includes('SELECT permissions FROM roles')) return { rows: [{ permissions: ['Usuários', 'Segurança'] }] };
        if (sql.includes('SELECT name FROM roles WHERE name')) return { rows: [{ name: 'user' }] };
        if (sql.includes('SELECT username FROM users WHERE id')) return { rows: [{ username: protectedAdmin }] };
        return { rows: [] };
      });

      const { req, res } = createMocks({ method: 'PUT', body: { id: 7, role: 'user' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      const response = JSON.parse(res._getData());
      expect(response.error).toBeDefined();
      expect(response.message).toContain('admin');
      expect(updateRecords).not.toHaveBeenCalled();
    });

    it('deve permitir reenviar o MESMO cargo `admin` para o administrador (idempotente)', async () => {
      const protectedAdmin = process.env.ADMIN_USERNAME || 'admin';
      query.mockImplementation(async (sql) => {
        if (sql.includes('SELECT permissions FROM roles')) return { rows: [{ permissions: ['Usuários', 'Segurança'] }] };
        if (sql.includes('SELECT name FROM roles WHERE name')) return { rows: [{ name: 'admin' }] };
        if (sql.includes('SELECT username FROM users WHERE id')) return { rows: [{ username: protectedAdmin }] };
        return { rows: [] };
      });
      updateRecords.mockResolvedValueOnce([{ id: 7, username: protectedAdmin, role: 'admin' }]);

      const { req, res } = createMocks({ method: 'PUT', body: { id: 7, role: 'admin' } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(200);
      expect(updateRecords).toHaveBeenCalledWith('users', { role: 'admin' }, { id: 7 }, expect.any(Array));
    });
  });

  describe('DELETE - Excluir Usuário', () => {
    it('deve retornar 400 impedindo que o admin exclua a conta em que está logado (proteção contra lockout)', async () => {
      const { req, res } = createMocks({ method: 'DELETE', body: { id: 1 } }); // user autenticado é 1
      await handler(req, res);
      expect(res._getStatusCode()).toBe(400);
      expect(JSON.parse(res._getData()).error).toContain('sua própria conta');
    });

    it('deve retornar 200, excluir o usuário e gerar log se o alvo for de outro ID', async () => {
      const { req, res } = createMocks({ method: 'DELETE', body: { id: 3 } });
      await handler(req, res);
      expect(res._getStatusCode()).toBe(200);
      expect(deleteRecords).toHaveBeenCalledWith('users', { id: 3 });
    });

    // ── Trava de integridade do administrador protegido (§9 doc privado) ──

    it('deve retornar 400 impedindo a exclusão do usuário administrador protegido', async () => {
      const protectedAdmin = process.env.ADMIN_USERNAME || 'admin';
      query.mockImplementation(async (sql) => {
        if (sql.includes('SELECT permissions FROM roles')) return { rows: [{ permissions: ['Usuários', 'Segurança'] }] };
        if (sql.includes('SELECT username FROM users WHERE id')) return { rows: [{ username: protectedAdmin }] };
        return { rows: [] };
      });

      // ID diferente do logado (userId 1): só a trava do administrador barra aqui
      const { req, res } = createMocks({ method: 'DELETE', body: { id: 5 } });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      const response = JSON.parse(res._getData());
      expect(response.error).toBeDefined();
      expect(response.message).toContain('não pode ser excluído');
      expect(deleteRecords).not.toHaveBeenCalled();
    });
  });

  describe('Hardening PUT/GET/DELETE - Regressões API-AC-03', () => {
    it('deve impedir a renomeação do username do administrador protegido (400)', async () => {
      const protectedAdmin = process.env.ADMIN_USERNAME || 'admin';
      query.mockImplementation(async (sql) => {
        if (sql.includes('SELECT permissions FROM roles')) return { rows: [{ permissions: ['Usuários', 'Segurança'] }] };
        if (sql.includes('SELECT username FROM users WHERE id')) {
          return { rows: [{ username: protectedAdmin }] };
        }
        return { rows: [] };
      });

      const { req, res } = createMocks({
        method: 'PUT',
        body: { id: 1, username: 'outro_admin' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(400);
      expect(JSON.parse(res._getData()).message).toContain('não pode ser alterado');
      expect(updateRecords).not.toHaveBeenCalled();
    });

    it('deve retornar 404 sem registrar auditoria ao tentar atualizar usuário inexistente', async () => {
      updateRecords.mockReset().mockResolvedValueOnce([]);

      const { req, res } = createMocks({
        method: 'PUT',
        body: { id: 999, username: 'inexistente' },
      });
      await handler(req, res);

      expect(res._getStatusCode()).toBe(404);
      expect(logActivity).not.toHaveBeenCalled();
    });

    it('deve retornar 400 para parâmetros inválidos de GET/PUT/DELETE', async () => {
      const getInvalid = createMocks({ method: 'GET', query: { search: ['a', 'b'] } });
      await handler(getInvalid.req, getInvalid.res);
      expect(getInvalid.res._getStatusCode()).toBe(400);

      const putNoId = createMocks({ method: 'PUT', body: { username: 'sem_id' } });
      await handler(putNoId.req, putNoId.res);
      expect(putNoId.res._getStatusCode()).toBe(400);

      const delInvalid = createMocks({ method: 'DELETE', body: { id: 'abc' } });
      await handler(delInvalid.req, delInvalid.res);
      expect(delInvalid.res._getStatusCode()).toBe(400);
    });
  });

  it('deve retornar 500 se o banco de dados cair abruptamente', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    // Remove o mockImplementation padrão e força rejeição em todas as chamadas de query
    query.mockReset();
    query.mockRejectedValue(new Error('Erro catastrófico do DB'));
    
    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);
    
    expect(res._getStatusCode()).toBe(500);
    consoleSpy.mockRestore();
  });

  it('✅ EDGE CASE: deve bloquear acesso se usuário tem cargo mas sem permissão correta', async () => {
    verifyToken.mockReturnValue({ userId: 5, username: 'user', role: 'editor' });
    
    // Cargo existe mas só tem permissão de Posts, não de Usuários
    query.mockImplementationOnce(async () => ({ rows: [{ permissions: ['Posts/Artigos', 'Configurações'] }] }));
    
    const { req, res } = createMocks({ method: 'GET' });
    await handler(req, res);
    
    expect(res._getStatusCode()).toBe(403);
  });

  it('✅ EDGE CASE: deve impedir que o usuário delete a própria conta logada', async () => {
    verifyToken.mockReturnValue({ userId: 42, username: 'usuario_test', role: 'admin' });
    
    // Tenta deletar o proprio ID 42
    const { req, res } = createMocks({ method: 'DELETE', body: { id: 42 } });
    await handler(req, res);
    
    expect(res._getStatusCode()).toBe(400);
  });

  it('✅ EDGE CASE: deve retornar totalPages = 1 mesmo se total = 0', async () => {
    query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT permissions FROM roles')) return { rows: [{ permissions: ['Usuários'] }] };
      if (sql.includes('SELECT COUNT(*)')) return { rows: [{ count: '0' }] }; // Zero registros
      if (sql.includes('SELECT id, username, role')) return { rows: [] };
      return { rows: [] };
    });

    const { req, res } = createMocks({ method: 'GET', query: { page: '1', limit: '10' } });
    await handler(req, res);
    
    const response = JSON.parse(res._getData());
    expect(response.pagination.totalPages).toBe(1); // Não pode ser zero
  });
});
