import { logActivity } from '../../lib/domain/audit';
import { getAuthToken, verifyToken } from '../../lib/auth/auth';
import { checkRateLimit, invalidateCache, getOrSetCache } from '../../lib/cache/cache';
import { getPaginatedProducts, getAllProducts, createProduct, updateProduct, deleteProduct, normalizePrice, getProductCategories } from '../../lib/domain/products.js';
import { normalizeProductCategory } from '../../lib/api/utils.js';
import { updateRecords } from '../../lib/crud/crud.js';
import { paginate } from '../../lib/api/pagination.js';
import { getClientIP, INVALID_PAGINATION_MESSAGE, INVALID_PARAMS_MESSAGE, parsePositiveInt } from '../../lib/api/helpers.js';
import { checkRolePermission } from '../../lib/api/permissions.js';
import { logger } from '../../lib/infra/logger.js';
import { z } from 'zod';

// Ordenações aceitas pelo GET público (spec design-system/pages/home.md §1.3).
// "Posicionados" (positioned) expõe a curadoria manual por `position` feita no
// painel (PLANO_ACAO F4 / ADR-0014) e fica isolado na chave de cache junto com
// os demais valores.
const PUBLIC_SORT_ENUM = ['default', 'positioned', 'oldest', 'price_asc', 'price_desc'];

function parsePriceFilter(raw) {
  if (raw === undefined || raw === '') return { valid: true, value: '' };
  if (typeof raw !== 'string' && typeof raw !== 'number') return { valid: false };
  const trimmed = String(raw).trim();
  if (trimmed.length > 20) return { valid: false };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return { valid: false };
  return { valid: true, value: trimmed };
}

/**
 * Schemas de validação de produto (paridade com o Zod do cliente em
 * components/Admin/AdminProducts.js). O price aceita os formatos que o
 * formulário e o "Puxar Dados" produzem ("R$ 89,90", "89,90", "89.90")
 * e é normalizado para número pelo domínio.
 */
const productFieldSchemas = {
  name: z.string().trim().min(1, 'Nome do produto é obrigatório'),
  description: z.string().optional(),
  price: z.union([z.string(), z.number()])
    .transform((value) => normalizePrice(value))
    .refine((value) => value !== null, 'Valor inválido — use um preço como 89,90')
    // Preço zero não é preço: sem esta regra o "Puxar Dados" que não recebe
    // valor (preview do Mercado Livre) publicaria um produto de R$ 0,00.
    .refine((value) => value !== 0, 'Valor deve ser maior que zero'),
  image_url: z.string().trim().min(1, 'Ao menos uma imagem é obrigatória'),
  // O formulário SEMPRE envia a chave (initialFormData manda ''), e
  // `.optional()` sozinho só tolera chave ausente — por isso todo save sem
  // categoria digitada dava 400 "Bad Request". '' vira undefined: o create
  // aplica o default "geral" do domínio (como o doc §4.5 promete) e o update
  // pula o campo em vez de gravar string vazia no banco (a facet de
  // categorias da vitrine listaria um bucket vazio).
  category: z.preprocess(
    (value) => {
      if (value === undefined || value === null) return undefined;
      if (typeof value !== 'string') return value;
      const normalized = normalizeProductCategory(value);
      return normalized.length > 0 ? normalized : undefined;
    },
    z.string().max(100, 'Categoria deve ter no máximo 100 caracteres').optional()
  ),
  link: z.string().trim().min(1, 'Link do marketplace é obrigatório').url('URL inválida'),
  published: z.boolean().optional(),
};

const productCreateSchema = z.object(productFieldSchemas);
const productUpdateSchema = z.object(productFieldSchemas).partial();

/**
 * Handler para GET público (sem autenticação)
 */
async function handlePublicGet(req, res) {
  try {
    const { page, limit } = paginate(req.query.page, req.query.limit);

    // Valida o sort com o mesmo rigor dos demais handlers: valor inválido → 400.
    const sortValidation = z.enum(PUBLIC_SORT_ENUM).safeParse(req.query.sort || 'default');
    if (!sortValidation.success) {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
    }
    const sort = sortValidation.data;

    // Valida modalidade opcional ('all' | 'internal' | 'external' | '')
    const rawModality = typeof req.query.modality === 'string' ? req.query.modality : '';
    if (rawModality && !['all', 'internal', 'external'].includes(rawModality)) {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
    }
    const modality = rawModality === 'internal' || rawModality === 'external' ? rawModality : '';

    if (
      (req.query.search !== undefined && typeof req.query.search !== 'string')
      || (req.query.category !== undefined && typeof req.query.category !== 'string')
    ) {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
    }
    const search = req.query.search || '';
    const rawCategory = req.query.category || '';
    const minPriceParsed = parsePriceFilter(req.query.minPrice);
    const maxPriceParsed = parsePriceFilter(req.query.maxPrice);
    if (search.length > 200 || rawCategory.length > 200 || !minPriceParsed.valid || !maxPriceParsed.valid) {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
    }
    const category = normalizeProductCategory(rawCategory);

    // Extrai filtros opcionais da query string
    const filters = {
      search,
      minPrice: minPriceParsed.value,
      maxPrice: maxPriceParsed.value,
      category,
      ...(modality ? { modality } : {}),
    };

    // Inclui filtros, modalidade E sort na cache key com encode e normalização de caixa da categoria
    const cacheKey = `products:public:${page}:${limit}:${sort}:${encodeURIComponent(filters.search)}:${filters.minPrice}:${filters.maxPrice}:${encodeURIComponent(filters.category.toLowerCase())}:${modality || 'all'}`;

    // Rate limit ANTES do cache — garante proteção mesmo em cache hits
    const ip = getClientIP(req);
    const isRateLimited = await checkRateLimit(ip, 'api:public:products', 60, 60000);
    if (isRateLimited) {
      return res.status(429).json({ error: 'Too Many Requests', message: 'Muitas requisições. Tente novamente mais tarde.' });
    }

    const result = await getOrSetCache(cacheKey, async () => {
      const [products, categories] = await Promise.all([
        getPaginatedProducts(page, limit, filters, sort),
        getProductCategories(),
      ]);
      // Facet de categorias para o filtro da vitrine (ProductList)
      return { ...products, categories };
    });

    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(result);
  } catch (error) {
    if (error.message === 'INVALID_PAGINATION_PARAMS') {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PAGINATION_MESSAGE });
    }
    throw error;
  }
}

/**
 * Handler para GET autenticado (admin)
 */
async function handleAdminGet(req, res) {
  try {
    const { page, limit } = paginate(req.query.page, req.query.limit);
    // Busca server-side (antes era só local no painel e a API a ignorava).
    // Rejeita querystring duplicada/array ou termo acima de 200 chars.
    if (req.query.search !== undefined && typeof req.query.search !== 'string') {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
    }
    const search = req.query.search || '';
    if (search.length > 200) {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PARAMS_MESSAGE });
    }
    const modality = typeof req.query.modality === 'string' ? req.query.modality : '';
    if (modality && modality !== 'external') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Modalidade inválida para Gestão de Produtos.',
      });
    }
    const result = await getAllProducts(page, limit, search, 'external');
    return res.status(200).json(result);
  } catch (error) {
    if (error.message === 'INVALID_PAGINATION_PARAMS') {
      return res.status(400).json({ error: 'Bad Request', message: INVALID_PAGINATION_MESSAGE });
    }
    throw error;
  }
}

/**
 * Middleware de autenticação inline para rotas protegidas
 */
function requireAuth(req, res) {
  const token = getAuthToken(req);
  if (!token) {
    res.status(401).json({ error: 'Unauthorized', message: 'Não autenticado' });
    return null;
  }

  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized', message: 'Token inválido ou expirado' });
    return null;
  }

  req.user = user;
  return user;
}

/**
 * Permissão exigida em TODA operação de painel de produtos (GET sem
 * `?public=true`, POST, PUT e DELETE). O GET público (`?public=true`) NÃO
 * passa por esta guarda — é o que o site público consome.
 */
const PRODUCT_PERMISSION = 'Gestão de Produtos';

/**
 * Guarda de permissão — roda DEPOIS de `requireAuth` (que responde 401 sem
 * token ou com token inválido). Responde 403 quando o token é válido mas o
 * cargo não tem a permissão (ou quando a checagem falha — fail-closed, com a
 * mesma redação das rotas `admin/`). O cargo `admin` passa por desenho
 * (bypass herdado do helper — ADR-0010).
 *
 * @returns {Promise<boolean>} true se permitido; senão respondeu 403 e devolve false.
 */
async function requirePermission(req, res) {
  const permissionCheck = await checkRolePermission(req.user?.role, PRODUCT_PERMISSION);

  if (permissionCheck.allowed) {
    return true;
  }

  // Falha de LEITURA do cargo: nega (fail-closed) com telemetria própria.
  if (permissionCheck.reason === 'error') {
    logger.error(
      'Products',
      `Falha ao verificar permissões (fail-closed; role "${req.user?.role}"; cargo não pôde ser lido):`,
      permissionCheck.error,
    );
    res.status(403).json({
      error: 'Acesso negado',
      message: 'Acesso negado. Não foi possível verificar permissões.',
    });
    return false;
  }

  // Usuário autenticado sem a permissão exigida.
  res.status(403).json({
    error: 'Acesso negado',
    message: `Acesso negado. Requer permissão: ${PRODUCT_PERMISSION}.`,
  });
  return false;
}

/**
 * Handler para POST (criação) — autenticado
 */
async function handlePost(req, res) {
  const ip = getClientIP(req);

  const isRateLimited = await checkRateLimit(ip, 'api:admin:products', 30, 60000);
  if (isRateLimited) {
    return res.status(429).json({ error: 'Too Many Requests', message: 'Muitas requisições. Tente novamente mais tarde.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const validation = productCreateSchema.safeParse(body);
  if (!validation.success) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Dados inválidos para o produto',
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const newProduct = await createProduct({
      ...validation.data,
      modality: 'external',
    });

    await invalidateCache('products:*');
    await logActivity(req.user.username, 'CRIAR PRODUTO', 'PRODUCT', newProduct.id, `Criou o produto: ${validation.data.name}`, ip);

    return res.status(201).json(newProduct);
  } catch (error) {
    logger.error('Products', 'Erro ao criar produto:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: 'Erro ao criar produto' });
  }
}

/**
 * Schemas da ação customizada de reordenação em massa (Drag & Drop).
 * Posições são 1-based (utils/reorder.js) e precisam ser positivas.
 */
const reorderItemSchema = z.object({
  id: z.number().int('ID do item deve ser um número inteiro').positive('ID do item deve ser positivo'),
  position: z.number().int('Posição deve ser um número inteiro').positive('Posição deve ser positiva'),
});

const reorderSchema = z.object({
  action: z.literal('reorder'),
  items: z.array(reorderItemSchema).min(1, 'Array de itens para reordenar não pode ser vazio'),
});

/**
 * Handler para PUT (atualização) — autenticado
 */
async function handlePut(req, res) {
  const ip = getClientIP(req);

  const isRateLimited = await checkRateLimit(ip, 'api:admin:products', 30, 60000);
  if (isRateLimited) {
    return res.status(429).json({ error: 'Too Many Requests', message: 'Muitas requisições. Tente novamente mais tarde.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};

  // Intercepta a ação customizada de reordenação ANTES de validar `id`:
  // o payload de reorder não traz `id` no corpo da requisição.
  if (body.action === 'reorder') {
    const reorderValidation = reorderSchema.safeParse(body);
    if (!reorderValidation.success) {
      return res.status(400).json({
        message: 'Dados inválidos para reordenação',
        errors: reorderValidation.error.flatten().fieldErrors,
      });
    }

    const { items } = reorderValidation.data;
    for (const item of items) {
      await updateRecords(
        'products',
        { position: item.position },
        { id: item.id, modality: 'external' }
      );
    }

    await invalidateCache('products:*');
    await logActivity(
      req.user.username,
      'REORDENAR PRODUTOS',
      'PRODUCT',
      items[0].id,
      `Reordenou ${items.length} produto${items.length > 1 ? 's' : ''}`,
      ip
    );

    return res.status(200).json({ success: true, message: 'Ordem atualizada' });
  }

  const updateId = parsePositiveInt(body.id ?? req.query?.id);
  if (!updateId) {
    return res.status(400).json({ error: 'Bad Request', message: 'ID inválido' });
  }

  // Validação com paridade ao cliente; `id`/`action` são descartados pelo
  // schema (só campos de produto seguem para o domínio).
  const validation = productUpdateSchema.safeParse(body);
  if (!validation.success) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Dados inválidos para o produto',
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const updatedProduct = await updateProduct(updateId, validation.data, {
      expectedModality: 'external',
    });

    if (!updatedProduct) {
      return res.status(404).json({ error: 'Not Found', message: 'Produto não encontrado' });
    }

    await invalidateCache('products:*');
    await logActivity(req.user.username, 'ATUALIZAR PRODUTO', 'PRODUCT', updateId, `Atualizou o produto: ${updatedProduct.name || validation.data.name || updateId}`, ip);

    return res.status(200).json(updatedProduct);
  } catch (error) {
    if (error.message === 'NO_DATA_TO_UPDATE') {
      return res.status(400).json({ error: 'Bad Request', message: 'Nenhum dado enviado para atualização' });
    }
    logger.error('Products', 'Erro ao atualizar produto:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: 'Erro ao atualizar produto' });
  }
}

/**
 * Handler para DELETE — autenticado
 */
async function handleDelete(req, res) {
  const ip = getClientIP(req);

  const isRateLimited = await checkRateLimit(ip, 'api:admin:products', 30, 60000);
  if (isRateLimited) {
    return res.status(429).json({ error: 'Too Many Requests', message: 'Muitas requisições. Tente novamente mais tarde.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const deleteId = parsePositiveInt(body.id ?? req.query?.id);
  if (!deleteId) {
    return res.status(400).json({ error: 'Bad Request', message: 'ID inválido' });
  }

  try {
    const deletedProduct = await deleteProduct(deleteId, {
      expectedModality: 'external',
    });

    if (!deletedProduct) {
      return res.status(404).json({ error: 'Not Found', message: 'Produto não encontrado' });
    }

    await invalidateCache('products:*');
    await logActivity(req.user.username, 'EXCLUIR PRODUTO', 'PRODUCT', deleteId, `Removeu o produto ID: ${deleteId}`, ip);

    return res.status(200).json({ success: true, message: 'Produto removido com sucesso' });
  } catch (error) {
    logger.error('Products', 'Erro ao remover produto:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: 'Erro ao remover produto' });
  }
}

/**
 * Handler principal
 */
export default async function handler(req, res) {
  const { method } = req;

  try {
    switch (method) {
      case 'GET': {
        const isPublic = req.query.public === 'true';

        if (isPublic) {
          // GET público não exige autenticação nem permissão
          return await handlePublicGet(req, res);
        }

        // GET do painel (inclui rascunhos) — exige permissão
        if (!requireAuth(req, res)) return;
        if (!(await requirePermission(req, res))) return;
        return await handleAdminGet(req, res);
      }

      case 'POST':
        if (!requireAuth(req, res)) return;
        if (!(await requirePermission(req, res))) return;
        return await handlePost(req, res);

      case 'PUT':
        if (!requireAuth(req, res)) return;
        if (!(await requirePermission(req, res))) return;
        return await handlePut(req, res);

      case 'DELETE':
        if (!requireAuth(req, res)) return;
        if (!(await requirePermission(req, res))) return;
        return await handleDelete(req, res);

      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
        return res.status(405).json({ error: 'Method Not Allowed', message: 'Método não permitido' });
    }
  } catch (error) {
    logger.error('Products', 'Erro:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: 'Erro interno no servidor' });
  }
}