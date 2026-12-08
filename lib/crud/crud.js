import { query } from '../infra/db.js';
import { logger } from '../infra/logger.js';

// A unique symbol to identify raw SQL expressions, preventing accidental misuse.
const RAW_SQL = Symbol('raw-sql');

// Map de schemas por tabela com campos permitidos
// (exportado para o teste de consistência de fontes de schema —
// tests/unit/scripts/schema-sources.test.js)
export const tableSchemas = {
  musicas: ['id', 'titulo', 'artista', 'descricao', 'url_spotify', 'published', 'position', 'created_at', 'updated_at'],
  posts: ['id', 'title', 'slug', 'excerpt', 'content', 'image_url', 'published', 'position', 'created_at', 'updated_at'],
  videos: ['id', 'titulo', 'url_youtube', 'descricao', 'thumbnail', 'published', 'position', 'created_at', 'updated_at'],
  settings: ['id', 'key', 'value', 'type', 'description', 'created_at', 'updated_at'],
  images: ['id', 'filename', 'path', 'type', 'size', 'user_id', 'uploaded_at'],
  categories: ['id', 'name', 'slug'],
  tags: ['id', 'name', 'slug'],
  post_categories: ['post_id', 'category_id'],
  post_tags: ['post_id', 'tag_id'],
  activity_logs: ['id', 'username', 'action', 'entity_type', 'entity_id', 'details', 'ip_address', 'created_at'],
  roles: ['id', 'name', 'permissions', 'created_at', 'updated_at'],
  users: ['id', 'username', 'password', 'role', 'last_login_at', 'created_at', 'updated_at'],
  // Colunas reais de `dicas`: scripts/schemas/dicas.json (criação da tabela),
  // migração 014 (índice (published, id)) e as APIs de dicas usam name/published.
  dicas: ['id', 'name', 'content', 'published', 'created_at', 'updated_at'],
  products: ['id', 'name', 'description', 'price', 'image_url', 'category', 'link', 'modality', 'stock', 'shipping_type', 'shipping_cost', 'published', 'position', 'created_at', 'updated_at'],
  customers: ['id', 'name', 'email', 'password_hash', 'google_id', 'phone', 'address_json', 'last_login_at', 'created_at', 'updated_at'],
  orders: ['id', 'customer_id', 'product_id', 'product_name', 'unit_price', 'quantity', 'shipping_type', 'shipping_cost', 'total_amount', 'shipping_address', 'payment_method', 'payment_status', 'order_status', 'mp_payment_id', 'mp_payload', 'tracking_code', 'stock_restored', 'idempotency_key', 'paid_at', 'cancelled_at', 'created_at', 'updated_at'],
};

/**
 * Valida e filtra os campos de um objeto de dados permitindo apenas campos
 * do schema da tabela especificada.
 * @param {string} table - Nome da tabela.
 * @param {object} data - Dados a serem filtrados.
 * @returns {object} Dados filtrados com apenas campos válidos.
 */
function _filterAllowedFields(table, data) {
  const allowedFields = tableSchemas[table];
  if (!allowedFields) {
    // Se a tabela não está no map, permite todos os campos (compatibilidade)
    logger.warn('CRUD', 'Tabela \'' + table + '\' não possui schema definido em crud.js. Pulando validação de campos.');
    return data;
  }

  const filtered = {};
  for (const [field, value] of Object.entries(data)) {
    if (allowedFields.includes(field)) {
      filtered[field] = value;
    } else {
      logger.warn('CRUD', 'Campo \'' + field + '\' ignorado em ' + table + ': não pertence ao schema da tabela.');
    }
  }
  return filtered;
}

/**
 * Wraps a string to be treated as a raw SQL expression.
 * Use with caution to avoid SQL injection vulnerabilities. Only for trusted, static values.
 * @param {string} value The raw SQL string (e.g., 'CURRENT_TIMESTAMP').
 * @returns An object marked as a raw SQL value.
 */
export function raw(value) {
  return { [RAW_SQL]: true, value };
}

/**
 * Checks if a value is a raw SQL expression object.
 * @param {*} value The value to check.
 * @returns {boolean}
 */
function isRawSql(value) {
  return value && value[RAW_SQL];
}

/**
 * Validates that a string is a safe SQL identifier (table or column name).
 * Prevents SQL injection by ensuring only alphanumeric characters and underscores are used.
 * @param {string} identifier The identifier to validate.
 * @throws {Error} If the identifier is invalid.
 */
function _validateIdentifier(identifier) {
  if (!/^[a-zA-Z0-9_]+$/.test(identifier)) {
    throw new Error(`Invalid SQL identifier: ${identifier}. Only alphanumeric characters and underscores are allowed.`);
  }
}

/**
 * Builds a parameterized clause for INSERT or UPDATE statements.
 * @param {object} data The data object to process.
 * @param {number} startingIndex The starting index for placeholders.
 * @returns {{clauseParts: string[], values: any[], nextIndex: number}}
 */
function _buildSetClause(data, startingIndex = 1) {
  const clauseParts = [];
  const values = [];
  let placeholderIndex = startingIndex;

  for (const [field, value] of Object.entries(data)) {
    _validateIdentifier(field);
    if (isRawSql(value)) {
      clauseParts.push(`${field} = ${value.value}`);
    } else {
      clauseParts.push(`${field} = $${placeholderIndex++}`);
      values.push(value);
    }
  }

  return { clauseParts, values, nextIndex: placeholderIndex };
}

/**
 * Builds the parts for an INSERT statement's field list and value placeholders.
 * @param {object} data The data object to process.
 * @param {number} startingIndex The starting index for placeholders.
 * @returns {{fields: string[], placeholders: string[], values: any[], nextIndex: number}}
 */
function _buildInsertClauseParts(data, startingIndex = 1) {
  const fields = [];
  const placeholders = [];
  const values = [];
  let placeholderIndex = startingIndex;

  for (const [field, value] of Object.entries(data)) {
    _validateIdentifier(field);
    fields.push(field);
    if (isRawSql(value)) {
      placeholders.push(value.value);
    } else {
      placeholders.push(`$${placeholderIndex++}`);
      values.push(value);
    }
  }
  return { fields, placeholders, values, nextIndex: placeholderIndex };
}

// === Operações CRUD Genéricas ===

export async function createRecord(table, data, options = {}) {
  const { client, returning = ['*'] } = options;
  const filteredData = _filterAllowedFields(table, data);
  const { fields, placeholders, values } = _buildInsertClauseParts(filteredData);

  const returningClause = returning.join(', ');
  
  _validateIdentifier(table);
  
  const text = `
    INSERT INTO ${table} (${fields.join(', ')})
    VALUES (${placeholders.join(', ')})
    RETURNING ${returningClause}
  `;
  
  const result = await query(text, values, { client });
  return result.rows[0];
}

export async function updateRecords(table, data, where, options = {}) {
  const { client, returning = ['*'] } = options;
  const filteredData = _filterAllowedFields(table, data);
  const whereFields = Object.keys(where);
  const whereValues = Object.values(where);
  
  const { clauseParts: setClauseParts, values: dataValues, nextIndex } = _buildSetClause(filteredData);
  
  const whereClause = whereFields.map((field, index) => {
    _validateIdentifier(field);
    return `${field} = $${nextIndex + index}`;
  }).join(' AND ');
  const returningClause = returning.join(', ');
  
  _validateIdentifier(table);

  const text = `
    UPDATE ${table}
    SET ${setClauseParts.join(', ')}
    WHERE ${whereClause}
    RETURNING ${returningClause}
  `;
  
  const result = await query(text, [...dataValues, ...whereValues], { client });
  return result.rows;
}

export async function deleteRecords(table, where, options = {}) {
  const { client, returning = ['id'] } = options;
  const whereFields = Object.keys(where);
  const whereValues = Object.values(where);
  
  const whereClause = whereFields.map((field, index) => {
    _validateIdentifier(field);
    return `${field} = $${index + 1}`;
  }).join(' AND ');

  const returningClause = returning.map(field => { _validateIdentifier(field); return field; }).join(', ');
  
  _validateIdentifier(table);

  const text = `
    DELETE FROM ${table}
    WHERE ${whereClause}
    RETURNING ${returningClause}
  `;
  
  const result = await query(text, whereValues, { client });
  return result.rows;
}

export async function upsertRecord(table, insertData, conflictTarget, updateData, options = {}) {
  const { client, returning = ['*'] } = options;

  const filteredInsertData = _filterAllowedFields(table, insertData);
  const filteredUpdateData = _filterAllowedFields(table, updateData);

  const {
    fields: insertFields,
    placeholders: insertPlaceholders,
    values: insertValues,
    nextIndex,
  } = _buildInsertClauseParts(filteredInsertData);

  const { clauseParts: updateSetParts, values: updateValues } = _buildSetClause(filteredUpdateData, nextIndex);

  _validateIdentifier(table);
  _validateIdentifier(conflictTarget);

  const text = `
    INSERT INTO ${table} (${insertFields.join(', ')})
    VALUES (${insertPlaceholders.join(', ')})
    ON CONFLICT (${conflictTarget}) DO UPDATE SET ${updateSetParts.join(', ')}
    RETURNING ${returning.join(', ')}
  `;

  const result = await query(text, [...insertValues, ...updateValues], { client });
  return result.rows[0];
}