import { query } from '../../../lib/infra/db';
import { createRecord, updateRecords, deleteRecords } from '../../../lib/crud/crud';
import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { getRolePermissions, permissionsList } from '../../../lib/domain/permissions.js';
import { parsePositiveInt } from '../../../lib/api/helpers.js';
import { logger } from '../../../lib/infra/logger.js';
import { z } from 'zod';

/**
 * `permissions` validado contra a lista oficial (`permissionsList`, ADR-0010).
 * Antes era `z.array(z.string())`: uma permissão com nome errado era gravada e
 * criava um cargo que não concede nada, sem denunciar o erro de digitação.
 * Agora a escrita é rejeitada com 400 nomeando a permissão inválida.
 */
const permissionsField = z
  .array(z.string())
  .optional()
  .superRefine((values, ctx) => {
    if (!Array.isArray(values)) return;
    values.forEach((permission, index) => {
      if (!permissionsList.includes(permission)) {
        ctx.addIssue({
          code: 'custom',
          message: `Permissão inválida: "${permission}" — não consta na lista oficial de permissões`,
          path: [index],
        });
      }
    });
  });

const roleSchema = z.object({
  name: z.string().min(1, 'Nome do cargo é obrigatório'),
  permissions: permissionsField,
});

const roleUpdateSchema = z.object({
  id: z.number().int('ID deve ser um número inteiro').positive('ID deve ser positivo'),
  name: z.string().min(1, 'Nome do cargo é obrigatório').optional(),
  permissions: permissionsField,
});

/**
 * Normaliza as rows antes do `res.json`: `roles.permissions` é TEXT (string JSON)
 * e os consumidores da UI (`AdminRolesTab`, `AdminDashboard`) esperam array.
 * Só `permissions` é convertido; os demais campos são preservados.
 *
 * @param {Array<Object>} rows
 * @returns {Array<Object>}
 */
const normalizeRoleRows = (rows) =>
  rows.map((row) => ({ ...row, permissions: getRolePermissions(row) }));

async function handleGet(req, res) {
  try {
    const { rows } = await query('SELECT * FROM roles ORDER BY id ASC');
    return res.status(200).json({ data: normalizeRoleRows(rows) });
  } catch (e) {
    if (e.code === '42P01') {
      // Schema é responsabilidade das migrações (`npm run migrate`), não do
      // path de request: o DDL/DML inline foi removido (código morto em produção
      // — a migração 000 já cria a tabela — e divergente do schema real).
      logger.error('Role', 'Schema desatualizado: tabela "roles" ausente. Execute "npm run migrate".', e);
      return res.status(500).json({
        error: 'Erro interno no servidor',
        message: 'Schema desatualizado: tabela "roles" ausente. Execute "npm run migrate".',
      });
    }
    throw e;
  }
}

async function handlePost(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const validation = roleSchema.safeParse(body);
  if (!validation.success) {
    return res.status(400).json({
      message: 'Dados inválidos para criação de cargo',
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { name, permissions } = validation.data;
  const newRole = await createRecord('roles', { name, permissions: Array.isArray(permissions) ? JSON.stringify(permissions) : permissions });
  await req.adminUtils.logActivity('CRIAR CARGO', newRole.id, `Criou o cargo: ${name}`);
  // `createRecord` usa RETURNING * sobre a coluna TEXT: sem normalizar, a
  // resposta traria `permissions` como string (contradizendo o GET).
  return res.status(201).json(normalizeRoleRows([newRole])[0]);
}

async function handlePut(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { id: rawId, ...updateData } = body;
  const updateId = parsePositiveInt(rawId);

  const validation = roleUpdateSchema.safeParse({ ...updateData, id: updateId });
  if (!validation.success) {
    return res.status(400).json({
      message: 'Dados inválidos para atualização de cargo',
      errors: validation.error.flatten().fieldErrors,
    });
  }

  const { id: validatedId, ...validatedPayload } = validation.data;

  // Impede renomear o cargo protegido `admin` (§9 do doc privado)
  if (validatedPayload.name !== undefined && validatedPayload.name !== 'admin') {
    const targetQuery = await query('SELECT name FROM roles WHERE id = $1', [validatedId]);
    if (targetQuery.rows[0]?.name === 'admin') {
      return res.status(400).json({
        error: 'Cargo admin protegido',
        message: 'O cargo "admin" não pode ser renomeado.',
      });
    }
  }

  const dbPayload = { ...validatedPayload };
  if (Array.isArray(dbPayload.permissions)) {
    dbPayload.permissions = JSON.stringify(dbPayload.permissions);
  }

  const updatedRoles = await updateRecords('roles', dbPayload, { id: validatedId });
  await req.adminUtils.logActivity('ATUALIZAR CARGO', validatedId, `Atualizou o cargo: ${dbPayload.name || validatedId}`);
  // RETURNING * sobre a coluna TEXT → mesmo formato array do GET (mantém o
  // fallback `{}` quando nenhuma row foi atualizada).
  return res.status(200).json(normalizeRoleRows(updatedRoles)[0] || {});
}

async function handleDelete(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const deleteId = parsePositiveInt(body.id ?? req.query?.id);
  if (!deleteId) {
    return res.status(400).json({ error: 'Bad Request', message: 'ID inválido para exclusão de cargo' });
  }
  const roleQueryToDel = await query('SELECT name FROM roles WHERE id = $1', [deleteId]);
  const roleName = roleQueryToDel.rows[0]?.name || deleteId;

  // Trava de integridade do cargo `admin` (§9 do doc privado): é a linha
  // semeada pela migração 018 que dá acesso ao painel; apagá-la deixaria os
  // administradores sem cargo. EDITAR as permissões dele continua permitido
  // (ADR-0010: `admin` é cargo comum). Na recusa, o `deleteRecords` não é chamado.
  if (roleName === 'admin') {
    return res.status(400).json({
      error: 'Cargo admin protegido',
      message: 'O cargo "admin" não pode ser excluído.',
    });
  }

  await deleteRecords('roles', { id: deleteId });
  await req.adminUtils.logActivity('EXCLUIR CARGO', deleteId, `Removeu o cargo: ${roleName}`);
  return res.status(200).json({ success: true, message: 'Cargo removido com sucesso' });
}

export default createAdminHandler({
  name: 'Role',
  permission: ['Segurança', 'Usuários'],
  handlers: { GET: handleGet, POST: handlePost, PUT: handlePut, DELETE: handleDelete },
  rateLimit: { max: 30, window: 60000 },
});