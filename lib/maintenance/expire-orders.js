import { expireAbandonedOrders } from '../domain/orders.js';
import {
  cancelMercadoPagoOrder,
  fetchMercadoPagoPaymentDetails,
} from '../payment/mercadopago.js';
import { invalidateCache } from '../cache/cache.js';

export const DEFAULT_PIX_HOURS = 24;
export const DEFAULT_TICKET_HOURS = 120;
export const DEFAULT_EXPIRATION_LIMIT = 50;

/**
 * Executa a expiração controlada de pedidos abandonados, compartilhada pelo CLI
 * (`npm run orders:expire`) e pelo agendador automático do servidor.
 *
 * Converte horas em minutos, injeta reconciliação/cancelamento no Mercado Pago
 * somente quando há `MP_ACCESS_TOKEN` e invalida o cache da vitrine apenas em
 * expiração real (nunca em `dryRun`).
 */
export async function runExpireAbandonedOrders(
  options = {},
  {
    expireFn = expireAbandonedOrders,
    invalidateFn = invalidateCache,
    reconcileFn = fetchMercadoPagoPaymentDetails,
    cancelFn = cancelMercadoPagoOrder,
    env = process.env,
  } = {}
) {
  const dryRun = Boolean(options.dryRun);
  const pixMaxAgeMinutes = Math.round((Number(options.pixHours) || DEFAULT_PIX_HOURS) * 60);
  const ticketMaxAgeMinutes = Math.round(
    (Number(options.ticketHours) || DEFAULT_TICKET_HOURS) * 60
  );
  const limit = Number(options.limit) || DEFAULT_EXPIRATION_LIMIT;
  const shouldReconcile = !options.noReconcile && Boolean(String(env.MP_ACCESS_TOKEN || '').trim());

  const summary = await expireFn({
    dryRun,
    pixMaxAgeMinutes,
    ticketMaxAgeMinutes,
    defaultMaxAgeMinutes: pixMaxAgeMinutes,
    limit,
    reconcilePayment: shouldReconcile ? reconcileFn : null,
    cancelPayment: shouldReconcile ? cancelFn : null,
    ...(options.now ? { now: options.now } : {}),
  });

  if (!summary.dryRun && summary.expiredCount > 0) {
    await invalidateFn('products:*').catch(() => {});
  }

  return summary;
}
