import { createHash } from 'crypto';
import { z } from 'zod';
import { query } from '../../lib/infra/db.js';
import { checkRateLimit, getOrSetCache, invalidateCache } from '../../lib/cache/cache.js';
import { getClientIP, parsePositiveInt } from '../../lib/api/helpers.js';
import { getAuthenticatedCustomer } from '../../lib/auth/customer-auth.js';
import { getCustomerById, updateCustomerProfile } from '../../lib/domain/customers.js';
import {
  createInternalOrder,
  findOrderByIdempotencyKey,
  attachOrderPaymentInfo,
  cancelFailedCheckoutOrder,
  calculateShippingCost,
} from '../../lib/domain/orders.js';
import { createMercadoPagoPayment } from '../../lib/payment/mercadopago.js';
import {
  VALID_BR_STATES,
  isDebitCardEnabled,
  isValidCpfCnpjDigits,
  MIN_PAYMENT_METHOD_AMOUNTS,
} from '../../lib/payment/payment-status-messages.js';
import { logger } from '../../lib/infra/logger.js';

const deliveryAddressSchema = z.object({
  cep: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length === 8, 'Informe um CEP válido com 8 dígitos'),
  street: z.string().trim().min(2, 'Informe a rua ou logradouro'),
  number: z.string().trim().min(1, 'Informe o número'),
  complement: z.string().trim().optional(),
  neighborhood: z.string().trim().min(2, 'Informe o bairro'),
  city: z.string().trim().min(2, 'Informe a cidade'),
  state: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => VALID_BR_STATES.has(v), 'Informe uma sigla de UF brasileira válida (2 letras)'),
});

const strictQuantitySchema = z
  .union([z.number(), z.string()])
  .optional()
  .transform((v, ctx) => {
    if (v === undefined) return 1;
    let parsed;
    if (typeof v === 'number') {
      parsed = v;
    } else {
      const trimmed = String(v).trim();
      if (!/^\d+$/.test(trimmed)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Quantidade deve ser um número inteiro entre 1 e 99.',
        });
        return z.NEVER;
      }
      parsed = Number(trimmed);
    }
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 99) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Quantidade deve ser um número inteiro entre 1 e 99.',
      });
      return z.NEVER;
    }
    return parsed;
  });

const checkoutPostSchema = z
  .object({
    productId: z.union([z.number(), z.string()]).transform((value, ctx) => {
      const parsed = parsePositiveInt(value);
      if (parsed === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'ID do produto inválido.',
        });
        return z.NEVER;
      }
      return parsed;
    }),
    quantity: strictQuantitySchema,
    deliveryAddress: deliveryAddressSchema,
    paymentMethod: z.enum(['pix', 'debit_card', 'credit_card', 'ticket']),
    paymentDetails: z
      .object({
        payerDocument: z.string().trim().optional(),
        cardHolderName: z.string().trim().optional(),
        lastFourDigits: z.string().trim().optional(),
        cardNumber: z.string().trim().optional(),
        installments: z.union([z.number(), z.string()]).optional(),
        token: z.string().trim().optional(),
        paymentMethodId: z.string().trim().optional(),
        paymentTypeId: z.string().trim().optional(),
        issuerId: z.union([z.number(), z.string()]).optional(),
        deviceSessionId: z.string().trim().max(256).optional(),
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    const details = data.paymentDetails || {};
    const docDigits = String(details.payerDocument || '').replace(/\D/g, '');

    if (details.payerDocument && !isValidCpfCnpjDigits(docDigits)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['paymentDetails', 'payerDocument'],
        message: 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.',
      });
    }

    if (data.paymentMethod === 'ticket' && !docDigits) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['paymentDetails', 'payerDocument'],
        message: 'Informe o CPF ou CNPJ para emissão do boleto bancário.',
      });
    }

    const isCard = data.paymentMethod === 'credit_card' || data.paymentMethod === 'debit_card';
    const requiresTokenizedCard =
      Boolean(process.env.MP_ACCESS_TOKEN) || process.env.NODE_ENV === 'production';
    if (isCard && requiresTokenizedCard) {
      if (details.cardNumber) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'cardNumber'],
          message:
            'Número de cartão bruto não é aceito; envie apenas o token seguro gerado pelo Mercado Pago.',
        });
      }
      if (!details.token) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'token'],
          message: 'Tokenização do cartão obrigatória antes de enviar o pagamento.',
        });
      }
      if (!details.paymentMethodId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'paymentMethodId'],
          message: 'Bandeira/meio de pagamento do cartão não identificado.',
        });
      }
    }

    if (
      isCard &&
      details.installments !== undefined &&
      details.installments !== ''
    ) {
      const rawInst = details.installments;
      const instNum =
        typeof rawInst === 'number'
          ? rawInst
          : /^\d+$/.test(String(rawInst).trim())
            ? Number(String(rawInst).trim())
            : NaN;
      if (!Number.isInteger(instNum) || instNum < 1 || instNum > 12) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'installments'],
          message: 'Número de parcelas inválido (deve ser inteiro entre 1 e 12).',
        });
      } else if (data.paymentMethod === 'debit_card' && instNum !== 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'installments'],
          message: 'Pagamento no débito aceita apenas 1 parcela à vista.',
        });
      }
    }

    if (isCard) {
      const detectedType = String(details.paymentTypeId || '')
        .trim()
        .toLowerCase();
      if (
        (data.paymentMethod === 'debit_card' && detectedType === 'credit_card') ||
        (data.paymentMethod === 'credit_card' && detectedType === 'debit_card')
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'paymentTypeId'],
          message:
            'A modalidade do cartão identificado é incompatível com a opção selecionada (crédito ou débito).',
        });
      }
    }
  });

function normalizeAddressForFingerprint(address) {
  let parsed = address;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      parsed = null;
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return {};
  }
  return {
    cep: String(parsed.cep || parsed.zipCode || '').replace(/\D/g, ''),
    street: String(parsed.street || '').trim().toLowerCase(),
    number: String(parsed.number || '').trim().toLowerCase(),
    complement: String(parsed.complement || '').trim().toLowerCase(),
    neighborhood: String(parsed.neighborhood || '').trim().toLowerCase(),
    city: String(parsed.city || '').trim().toLowerCase(),
    state: String(parsed.state || '').trim().toUpperCase(),
  };
}

function buildCheckoutFingerprint({
  productId,
  quantity,
  paymentMethod,
  deliveryAddress,
  installments,
}) {
  const normalizedAddr = normalizeAddressForFingerprint(deliveryAddress);
  const addressHash = createHash('sha256')
    .update(JSON.stringify(normalizedAddr))
    .digest('hex')
    .slice(0, 16);
  const normalizedInstallments =
    paymentMethod === 'credit_card' ? Math.max(1, Number(installments) || 1) : 1;
  return `${productId}:${quantity}:${paymentMethod}:${addressHash}:${normalizedInstallments}`;
}

function extractOrderInstallmentsForFingerprint(order) {
  let payload = order?.payment_payload || order?.mp_payload || {};
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload);
    } catch {
      payload = {};
    }
  }
  return payload?.installments ?? payload?.requested_installments ?? 1;
}

const isCheckoutStillProcessing = (order) =>
  Boolean(order) && !order.mp_payment_id && order.order_status === 'awaiting_payment';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');

  try {
    if (req.method === 'GET') {
      const ip = getClientIP(req);
      const isGetLimited = await checkRateLimit(ip, 'api:public:checkout:get', 60, 60000);
      if (isGetLimited) {
        res.setHeader('Retry-After', '60');
        return res.status(429).json({
          error: 'Too Many Requests',
          message: 'Muitas consultas em sequência. Aguarde um instante e tente novamente.',
        });
      }

      const productId = parsePositiveInt(req.query?.productId);
      if (!productId) {
        return res.status(400).json({ error: 'Bad Request', message: 'ID do produto inválido.' });
      }

      const { rows } = await query(
        `SELECT id, name, description, price, image_url, category, modality, stock, shipping_type, shipping_cost
         FROM products
         WHERE id = $1 AND published = true`,
        [productId]
      );
      const product = rows[0];
      if (!product || product.modality !== 'internal') {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Produto interno não encontrado ou indisponível para venda direta.',
        });
      }

      const formattedPrice = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
        Number(product.price || 0)
      );

      return res.status(200).json({
        product: {
          ...product,
          price: Number(product.price),
          stock: Number(product.stock || 0),
          shipping_cost: Number(product.shipping_cost || 0),
          formatted_price: formattedPrice,
          estimated_shipping_single: calculateShippingCost(product, 1),
        },
      });
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ error: 'Method Not Allowed', message: 'Método não permitido' });
    }

    const session = getAuthenticatedCustomer(req);
    if (!session) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Faça login ou crie sua conta para finalizar a compra.',
      });
    }

    const ip = getClientIP(req);
    const isRateLimited = await checkRateLimit(ip, 'api:public:checkout', 15, 60000);
    if (isRateLimited) {
      res.setHeader('Retry-After', '60');
      return res.status(429).json({
        error: 'Too Many Requests',
        message: 'Muitas tentativas de compra. Aguarde um instante e tente novamente.',
      });
    }

    const validation = checkoutPostSchema.safeParse(req.body || {});
    if (!validation.success || Number.isNaN(validation.data.productId)) {
      const firstIssueMsg = !validation.success ? validation.error.issues?.[0]?.message : null;
      return res.status(400).json({
        error: 'Bad Request',
        message: firstIssueMsg || 'Verifique os dados de entrega e de pagamento informados.',
        errors: validation.success ? undefined : validation.error.flatten().fieldErrors,
      });
    }

    const customer = await getCustomerById(session.customerId);
    if (!customer) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Sessão inválida. Faça login novamente.',
      });
    }

    const { productId, quantity, deliveryAddress, paymentMethod, paymentDetails } = validation.data;
    if (paymentMethod === 'debit_card' && !isDebitCardEnabled(process.env.MP_ENABLE_DEBIT_CARD)) {
      return res.status(400).json({
        error: 'Bad Request',
        message:
          'Pagamento via cartão de débito direto não está habilitado no momento. Escolha PIX, cartão de crédito ou boleto bancário.',
      });
    }

    const rawIdempotencyKey = String(
      req.headers?.['x-idempotency-key'] || req.body?.idempotencyKey || ''
    ).trim();
    if (rawIdempotencyKey && !/^[A-Za-z0-9._:-]{8,128}$/.test(rawIdempotencyKey)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Chave de idempotência inválida.',
      });
    }

    const rawDeviceSessionId = String(
      req.headers?.['x-meli-session-id'] || paymentDetails?.deviceSessionId || ''
    ).trim();
    const safeDeviceSessionId = /^[A-Za-z0-9._:-]{4,256}$/.test(rawDeviceSessionId)
      ? rawDeviceSessionId
      : undefined;

    const requiresTokenizedCard =
      Boolean(process.env.MP_ACCESS_TOKEN) || process.env.NODE_ENV === 'production';
    const normalizeAddressText = (value) => String(value ?? '').trim().toLowerCase();
    const normalizeAddressCep = (value) => String(value ?? '').replace(/\D/g, '');
    const areAddressesEqual = (saved, incoming) => {
      if (!saved || !incoming || typeof saved !== 'object' || typeof incoming !== 'object') {
        return false;
      }
      if (normalizeAddressCep(saved.cep) !== normalizeAddressCep(incoming.cep)) {
        return false;
      }
      const fields = ['street', 'number', 'complement', 'neighborhood', 'city', 'state'];
      return fields.every(
        (field) => normalizeAddressText(saved[field]) === normalizeAddressText(incoming[field])
      );
    };

    const requestFingerprint = buildCheckoutFingerprint({
      productId,
      quantity,
      paymentMethod,
      deliveryAddress,
      installments: paymentDetails?.installments,
    });

    const executeCheckoutAttempt = async () => {
      if (rawIdempotencyKey) {
        const existingOrder = await findOrderByIdempotencyKey(customer.id, rawIdempotencyKey);
        if (existingOrder) {
          if (isCheckoutStillProcessing(existingOrder)) {
            const httpErr = new Error('CHECKOUT_IN_PROGRESS');
            httpErr.httpStatus = 409;
            httpErr.retryAfterSeconds = 2;
            httpErr.httpBody = {
              error: 'Conflict',
              message:
                'Pedido em processamento; aguarde alguns segundos e consulte Minha Conta.',
              code: 'CHECKOUT_IN_PROGRESS',
            };
            throw httpErr;
          }
          return {
            order: existingOrder,
            fingerprint: buildCheckoutFingerprint({
              productId: existingOrder.product_id,
              quantity: existingOrder.quantity,
              paymentMethod: existingOrder.payment_method,
              deliveryAddress: existingOrder.delivery_address ?? existingOrder.shipping_address,
              installments: extractOrderInstallmentsForFingerprint(existingOrder),
            }),
            replayed: true,
          };
        }
      }

      let order;
      try {
        order = await createInternalOrder({
          customerId: customer.id,
          productId,
          quantity,
          deliveryAddress,
          paymentMethod,
          ...(rawIdempotencyKey ? { idempotencyKey: rawIdempotencyKey } : {}),
        });
      } catch (err) {
        if (err.message === 'PRODUCT_NOT_FOUND' || err.message === 'PRODUCT_NOT_INTERNAL') {
          const httpErr = new Error(err.message);
          httpErr.httpStatus = 404;
          httpErr.httpBody = {
            error: 'Not Found',
            message: 'Este produto não está disponível para venda direta no site.',
          };
          throw httpErr;
        }
        if (err.message === 'INSUFFICIENT_STOCK') {
          const httpErr = new Error(err.message);
          httpErr.httpStatus = 409;
          httpErr.httpBody = {
            error: 'Conflict',
            message: 'Quantidade solicitada indisponível em estoque.',
          };
          throw httpErr;
        }
        if (err.message === 'BELOW_MIN_PAYMENT_AMOUNT') {
          const minRequired =
            err.minAmount || MIN_PAYMENT_METHOD_AMOUNTS[paymentMethod] || 0.01;
          const formattedMin = new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
          }).format(minRequired);
          const httpErr = new Error(err.message);
          httpErr.httpStatus = 400;
          httpErr.httpBody = {
            error: 'Bad Request',
            message: `Valor total do pedido abaixo do mínimo permitido (${formattedMin}) para esta forma de pagamento.`,
          };
          throw httpErr;
        }
        throw err;
      }

      // Corrida entre duas requisições com a mesma chave: o índice único parcial
      // resolveu o conflito e `createInternalOrder` devolveu o pedido já criado.
      if (order?.idempotencyReplay) {
        if (isCheckoutStillProcessing(order)) {
          const httpErr = new Error('CHECKOUT_IN_PROGRESS');
          httpErr.httpStatus = 409;
          httpErr.retryAfterSeconds = 2;
          httpErr.httpBody = {
            error: 'Conflict',
            message:
              'Pedido em processamento; aguarde alguns segundos e consulte Minha Conta.',
            code: 'CHECKOUT_IN_PROGRESS',
          };
          throw httpErr;
        }
        return {
          order,
          fingerprint: buildCheckoutFingerprint({
            productId: order.product_id,
            quantity: order.quantity,
            paymentMethod: order.payment_method,
            deliveryAddress: order.delivery_address ?? order.shipping_address,
            installments: extractOrderInstallmentsForFingerprint(order),
          }),
          replayed: true,
        };
      }

      // Atualiza o endereço padrão apenas quando mudou e em paralelo à chamada ao gateway
      // para evitar queries extras no caminho crítico do checkout.
      const addressUpdatePromise = areAddressesEqual(customer.default_address, deliveryAddress)
        ? Promise.resolve()
        : updateCustomerProfile(customer.id, { defaultAddress: deliveryAddress }).catch(() => {});

      const safePaymentDetails = {
        ...(paymentDetails || {}),
        cardNumber:
          requiresTokenizedCard || paymentDetails?.token
            ? undefined
            : paymentDetails?.cardNumber,
        deviceSessionId: safeDeviceSessionId,
        address: deliveryAddress,
      };

      let mpResult;
      try {
        [mpResult] = await Promise.all([
          createMercadoPagoPayment({
            order,
            customer,
            paymentMethod,
            paymentDetails: safePaymentDetails,
          }),
          addressUpdatePromise,
        ]);
      } catch (mpError) {
        logger.error('Checkout', `Falha no Mercado Pago para o pedido #${order.id}:`, mpError);
        await Promise.all([
          addressUpdatePromise,
          cancelFailedCheckoutOrder(
            order.id,
            mpError?.userMessage || mpError?.message || 'Falha ao iniciar pagamento no Mercado Pago'
          ).catch(() => {}),
          invalidateCache('products:*').catch(() => {}),
        ]);

        const status =
          mpError?.statusCode === 429
            ? 429
            : mpError?.statusCode === 400 || mpError?.statusCode === 422
              ? 422
              : 502;
        const httpErr = new Error(mpError?.message || 'MP_GATEWAY_ERROR');
        httpErr.httpStatus = status;
        if (status === 429) {
          httpErr.retryAfterSeconds = mpError?.retryAfterSeconds || 5;
        }
        httpErr.httpBody = {
          error: status === 429 ? 'Too Many Requests' : 'Payment Gateway Error',
          message:
            mpError?.userMessage ||
            'Não foi possível processar o pagamento junto ao Mercado Pago. Nenhum valor foi cobrado e o estoque foi preservado.',
        };
        throw httpErr;
      }

      try {
        const requestedInstallments =
          paymentMethod === 'credit_card'
            ? Math.max(1, Number(paymentDetails?.installments) || 1)
            : 1;
        const paymentInfoToPersist =
          paymentMethod === 'credit_card' && !mpResult?.paymentPayload?.installments
            ? {
                ...mpResult,
                paymentPayload: {
                  ...(mpResult?.paymentPayload || {}),
                  installments: requestedInstallments,
                },
              }
            : mpResult;
        const [attachedOrder] = await Promise.all([
          attachOrderPaymentInfo(order.id, paymentInfoToPersist),
          invalidateCache('products:*').catch(() => {}),
        ]);
        return { order: attachedOrder, fingerprint: requestFingerprint };
      } catch (persistErr) {
        logger.error(
          'Checkout',
          `Pagamento criado no Mercado Pago, mas falha ao registrar pedido #${order.id} (mp_payment_id=${mpResult?.mpPaymentId || 'n/a'}):`,
          persistErr
        );
        const httpErr = new Error('CHECKOUT_PERSISTENCE_ERROR');
        httpErr.httpStatus = 503;
        httpErr.httpBody = {
          error: 'Service Unavailable',
          message:
            'Seu pagamento foi iniciado no Mercado Pago, mas não conseguimos registrar o pedido. Não repita a compra; consulte "Minha Conta" em instantes ou fale com o suporte.',
          code: 'CHECKOUT_PERSISTENCE_ERROR',
        };
        throw httpErr;
      }
    };

    let checkoutOutcome;
    try {
      if (rawIdempotencyKey) {
        const idemCacheKey = `checkout:idem:${customer.id}:${rawIdempotencyKey}`;
        checkoutOutcome = await getOrSetCache(idemCacheKey, executeCheckoutAttempt, 300);
      } else {
        checkoutOutcome = await executeCheckoutAttempt();
      }
    } catch (attemptErr) {
      if (attemptErr?.httpStatus && attemptErr?.httpBody) {
        if (attemptErr.retryAfterSeconds) {
          res.setHeader('Retry-After', String(attemptErr.retryAfterSeconds));
        }
        return res.status(attemptErr.httpStatus).json(attemptErr.httpBody);
      }
      throw attemptErr;
    }

    if (rawIdempotencyKey && checkoutOutcome?.fingerprint && checkoutOutcome.fingerprint !== requestFingerprint) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Chave de idempotência já utilizada para outra tentativa de compra.',
      });
    }

    return res.status(201).json({ order: checkoutOutcome.order });
  } catch (error) {
    logger.error('Checkout', 'Erro ao processar checkout interno:', error);
    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'Não foi possível processar o seu pedido no momento.',
    });
  }
}
