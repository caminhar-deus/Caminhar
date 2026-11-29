import { query } from '../infra/db.js';
import { createRecord, updateRecords, deleteRecords, raw } from '../crud/crud.js';
import { normalizePrice, normalizeProductCategory } from '../api/utils.js';

// Re-exporta para consumidores do domínio (API e testes) — implementação
// client-safe em lib/api/utils.js, compartilhada com o formulário admin.
export { normalizePrice };

/**
 * Retorna produtos paginados (públicos) com suporte a filtros.
 * @param {number} page - Número da página (base 1)
 * @param {number} limit - Itens por página
 * @param {object} [filters={}] - Filtros opcionais
 * @param {string} [filters.search] - Termo de busca (nome/descrição)
 * @param {number} [filters.minPrice] - Preço mínimo
 * @param {number} [filters.maxPrice] - Preço máximo
 * @param {string} [sort='default'] - Ordenação ('default' | 'positioned' | 'oldest' | 'price_asc' | 'price_desc')
 * @returns {Promise<Object>} Produtos paginados com metadados
 */
export async function getPaginatedProducts(page = 1, limit = 100, filters = {}, sort = 'default') {
  // "Padrão" = Mais recentes (created_at DESC, id DESC) — PLANO_ACAO F1.2 (D-11/D-12).
  // "Posicionados" = curadoria manual do painel (position ASC, id ASC) — ADR-0014.
  // Todas as cláusulas desempatam por `id` na mesma direção da coluna principal
  // para paginação determinística e varredura direta/reversa de `idx_products_recent`
  // (migration 022).
  const orderByMap = {
    default: 'created_at DESC, id DESC',
    positioned: 'position ASC, id ASC',
    oldest: 'created_at ASC, id ASC',
    price_asc: 'price ASC, id ASC',
    price_desc: 'price DESC, id DESC',
  };
  const orderBy = orderByMap[sort] || orderByMap.default;

  const offset = (page - 1) * limit;
  const { search, minPrice, maxPrice, category, modality } = filters;
  const conditions = ['published = true'];
  const params = [];
  let paramIndex = 0;

  if (search) {
    paramIndex++;
    conditions.push(`(name ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`);
    params.push(`%${search}%`);
  }

  if (minPrice !== undefined && minPrice !== '') {
    const min = normalizePrice(minPrice);
    if (min !== null) {
      paramIndex++;
      conditions.push(`price >= $${paramIndex}`);
      params.push(min);
    }
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    const max = normalizePrice(maxPrice);
    if (max !== null) {
      paramIndex++;
      conditions.push(`price <= $${paramIndex}`);
      params.push(max);
    }
  }

  if (category !== undefined && category !== '') {
    const normalizedCategory = normalizeProductCategory(String(category));
    if (normalizedCategory) {
      paramIndex++;
      conditions.push(`LOWER(BTRIM(category)) = LOWER(BTRIM($${paramIndex}))`);
      params.push(normalizedCategory);
    }
  }

  if (modality === 'internal' || modality === 'external') {
    paramIndex++;
    conditions.push(`modality = $${paramIndex}`);
    params.push(modality);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await query(`SELECT COUNT(*) FROM products ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].count, 10);
  const totalPages = Math.ceil(total / limit);

  paramIndex++;
  params.push(limit);
  paramIndex++;
  params.push(offset);

  const { rows } = await query(
    `SELECT * FROM products ${whereClause} ORDER BY ${orderBy} LIMIT $${paramIndex - 1} OFFSET $${paramIndex}`,
    params
  );

  // Formata moeda para Real (R$) antes de enviar para o frontend
  const formattedRows = rows.map(row => ({
    ...row,
    formatted_price: row.price
      ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(row.price))
      : 'R$ 0,00',
  }));

  return {
    data: formattedRows,
    pagination: { page, limit, total, totalPages },
  };
}

/**
 * Retorna as categorias distintas dos produtos publicados (facet para o
 * filtro da vitrine), deduplicadas de forma case-insensitive e sem espaços
 * extras nas pontas para evitar opções duplicadas ou em branco no seletor.
 * @returns {Promise<string[]>} Lista ordenada de categorias
 */
export async function getProductCategories() {
  const { rows } = await query(
    `SELECT DISTINCT ON (LOWER(BTRIM(category))) BTRIM(category) AS category
     FROM products
     WHERE published = true AND category IS NOT NULL AND BTRIM(category) <> ''
     ORDER BY LOWER(BTRIM(category)) ASC, BTRIM(category) ASC`
  );
  return rows.map((row) => row.category);
}

/**
 * Retorna todos os produtos (admin).
 * @param {number} page - Número da página (base 1)
 * @param {number} limit - Itens por página
 * @param {string} [search=''] - Termo de busca opcional (nome/descrição)
 * @param {string} [modality=''] - Filtro opcional de modalidade ('external' | 'internal')
 * @returns {Promise<Object>} Produtos paginados com metadados
 */
export async function getAllProducts(page = 1, limit = 100, search = '', modality = '') {
  const offset = (page - 1) * limit;
  const term = typeof search === 'string' ? search.trim() : '';
  const validModality = modality === 'external' || modality === 'internal' ? modality : '';

  // Busca server-side antes de paginar: o contador e o número de páginas do
  // painel precisam refletir o conjunto filtrado, não só a página corrente.
  // Mesmas colunas da busca pública (getPaginatedProducts).
  const conditions = [];
  const filterParams = [];

  if (term) {
    filterParams.push(`%${term}%`);
    conditions.push(`(name ILIKE $${filterParams.length} OR description ILIKE $${filterParams.length})`);
  }

  if (validModality) {
    filterParams.push(validModality);
    conditions.push(`modality = $${filterParams.length}`);
  }

  const whereSql = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await query(`SELECT COUNT(*) FROM products${whereSql}`, filterParams);
  const total = parseInt(countResult.rows[0].count, 10);
  const totalPages = Math.ceil(total / limit);

  // Sem busca/modalidade, preserva o SQL/parâmetros originais ($1 = limit, $2 = offset).
  const listParams = [...filterParams, limit, offset];
  const limitIndex = filterParams.length + 1;
  const offsetIndex = filterParams.length + 2;

  const { rows } = await query(
    `SELECT * FROM products${whereSql} ORDER BY position ASC, id ASC LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
    listParams
  );

  const formattedRows = rows.map(row => ({
    ...row,
    formatted_price: row.price
      ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(row.price))
      : 'R$ 0,00',
  }));

  return {
    data: formattedRows,
    pagination: { page, limit, total, totalPages },
  };
}

/**
 * Cria um novo produto.
 * @param {object} data - Dados do produto
 * @returns {Promise<object>} Produto criado
 */
export async function createProduct(data) {
  const {
    name,
    description,
    price,
    image_url,
    category,
    link,
    published,
    modality,
    stock,
    shipping_type,
    shipping_cost,
  } = data;

  // Define posição como último item
  const maxPosResult = await query('SELECT COALESCE(MAX(position), 0) as max_pos FROM products');
  const nextPosition = maxPosResult.rows[0]?.max_pos + 1 || 1;

  const record = {
    name,
    description: description || '',
    price: normalizePrice(price),
    image_url: image_url || '',
    category: normalizeProductCategory(category) || 'geral',
    link: link || '',
    position: nextPosition,
  };

  // O default da coluna é `false` desde a migration 020 (ADR-0029 — produtos
  // nascem rascunho), mas quando o formulário manda `published: true` a
  // publicação explícita precisa ser respeitada — antes o campo era descartado
  // e a caixa "Produto Publicado" não tinha efeito.
  if (published !== undefined) record.published = published;
  if (modality !== undefined) record.modality = modality;
  if (stock !== undefined) record.stock = Math.max(0, parseInt(stock, 10) || 0);
  if (shipping_type !== undefined) record.shipping_type = shipping_type;
  if (shipping_cost !== undefined) record.shipping_cost = normalizePrice(shipping_cost) ?? 0;

  const newProduct = await createRecord('products', record);

  return newProduct;
}

/**
 * Atualiza um produto existente.
 * @param {number} id - ID do produto
 * @param {object} data - Dados para atualização
 * @param {object} [options={}] - Opções adicionais (ex.: `expectedModality` para isolamento entre modalidades)
 * @returns {Promise<object>} Produto atualizado
 */
export async function updateProduct(id, data, options = {}) {
  // Constroi o objeto de dados apenas com os campos explicitamente fornecidos,
  // permitindo atualizações parciais (ex: toggle de status sem reenviar todos os campos).
  const updateData = {};
  
  if (data.name !== undefined) updateData.name = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.price !== undefined) updateData.price = normalizePrice(data.price);
  if (data.image_url !== undefined) updateData.image_url = data.image_url;
  if (data.category !== undefined) {
    const normalizedCategory = normalizeProductCategory(data.category);
    if (normalizedCategory) {
      updateData.category = normalizedCategory;
    }
  }
  if (data.link !== undefined) updateData.link = data.link;
  if (data.published !== undefined) updateData.published = data.published;
  if (data.modality !== undefined) updateData.modality = data.modality;
  if (data.stock !== undefined) updateData.stock = Math.max(0, parseInt(data.stock, 10) || 0);
  if (data.shipping_type !== undefined) updateData.shipping_type = data.shipping_type;
  if (data.shipping_cost !== undefined) updateData.shipping_cost = normalizePrice(data.shipping_cost) ?? 0;

  if (Object.keys(updateData).length === 0) {
    throw new Error('NO_DATA_TO_UPDATE');
  }

  // Só adiciona updated_at se houver pelo menos um campo para atualizar
  if (Object.keys(updateData).length > 0) {
    updateData.updated_at = raw('CURRENT_TIMESTAMP');
  }

  const where = { id };
  if (options?.expectedModality) {
    where.modality = options.expectedModality;
  }

  const [updatedProduct] = await updateRecords('products', updateData, where);
  return updatedProduct;
}

/**
 * Remove um produto pelo ID.
 * @param {number} id - ID do produto
 * @param {object} [options={}] - Opções adicionais (ex.: `expectedModality` para isolamento entre modalidades)
 * @returns {Promise<object>} Produto removido
 */
export async function deleteProduct(id, options = {}) {
  const where = { id };
  if (options?.expectedModality) {
    where.modality = options.expectedModality;
  }
  const [deletedProduct] = await deleteRecords('products', where);
  return deletedProduct;
}