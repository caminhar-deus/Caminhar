import { expireAbandonedOrders } from '../domain/orders.js';
import {
  cancelMercadoPagoOrder,
  fetchMercadoPagoPaymentDetails,
} from '../payment/mercadopago.js';
import { invalidateCache } from '../cache/cache.js';
import { getPool } from '../infra/db.js';
import { logger } from '../infra/logger.js';

export const DEFAULT_PIX_HOURS = 24;
export const DEFAULT_TICKET_HOURS = 120;
export const DEFAULT_EXPIRATION_LIMIT = 50;

const ADVISORY_LOCK_KEY = 724001336;

function normalizeMinutesOption(minutesValue, hoursValue, defaultHours) {
  if (minutesValue !== undefined && minutesValue !== null && minutesValue !== '') {
    const minutes = Number(minutesValue);
    if (Number.isFinite(minutes) && minutes > 0) {
      return Math.round(minutes);
    }
  }
  return Math.round((Number(hoursValue) || defaultHours) * 60);
}

/**
 * Executa a expiração controlada de pedidos abandonados, compartilhada pelo CLI
 * (`npm run orders:expire`), pelo agendador automático do servidor e pelo
 * endpoint admin "Expirar vencidos".
 *
 * Adquire um advisory lock de sessão (PostgreSQL, chave 724001336) numa conexão
 * dedicada para que varreduras concorrentes (scheduler, botão admin, CLI) não
 * rodem ao mesmo tempo; quando o lock não é adquirido retorna
 * `{ skipped: true, reason: 'lock_not_acquired' }` sem tocar a varredura.
 *
 * Aceita idade máxima em minutos (`pixMaxAgeMinutes`/`ticketMaxAgeMinutes`,
 * usadas pelo admin) ou em horas (`pixHours`/`ticketHours`, CLI); minutos
 * explícitos válidos têm precedência. Valores `''`, `undefined`, `null`, `0` ou
 * não numéricos caem no default.
 *
 * Injeta reconciliação/cancelamento no Mercado Pago somente quando há
 * `MP_ACCESS_TOKEN` e invalida o cache da vitrine apenas em execução real
 * (`!dryRun`) quando há expiração real ou reconciliação para status terminal no
 * MP (nunca em `dryRun`).
 */
export async function runExpireAbandonedOrders(
  options = {},
  {
    expireFn = expireAbandonedOrders,
    invalidateFn = invalidateCache,
    reconcileFn = fetchMercadoPagoPaymentDetails,
    cancelFn = cancelMercadoPagoOrder,
    env = process.env,
    pool,
  } = {}
) {
  const dryRun = Boolean(options.dryRun);
  const pixMaxAgeMinutes = normalizeMinutesOption(
    options.pixMaxAgeMinutes,
    options.pixHours,
    DEFAULT_PIX_HOURS
  );
  const ticketMaxAgeMinutes = normalizeMinutesOption(
    options.ticketMaxAgeMinutes,
    options.ticketHours,
    DEFAULT_TICKET_HOURS
  );
  const limit = Number(options.limit) || DEFAULT_EXPIRATION_LIMIT;
  const shouldReconcile = !options.noReconcile && Boolean(String(env.MP_ACCESS_TOKEN || '').trim());

  const effectivePool = pool || getPool();
  const client = await effectivePool.connect();
  let locked = false;

  try {
    const lockResult = await client.query('SELECT pg_try_advisory_lock($1) AS locked', [
      ADVISORY_LOCK_KEY,
    ]);
    locked = lockResult?.rows?.[0]?.locked === true;
    if (!locked) {
      return { skipped: true, reason: 'lock_not_acquired' };
    }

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

    if (!summary.dryRun && (summary.expiredCount > 0 || summary.reconciledTerminalCount > 0)) {
      await invalidateFn('products:*').catch(() => {});
    }

    return summary;
  } finally {
    let released = false;
    if (locked) {
      try {
        await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]);
      } catch (err) {
        logger.warn(
          'OrderExpiration',
          'Falha ao liberar o advisory lock da varredura de expiração:',
          err?.message || err
        );
        try {
          client.release(err);
          released = true;
        } catch {
          released = true;
          // Conexão já devolvida/encerrada: nada a fazer.
        }
      }
    }
    if (!released) {
      try {
        client.release();
      } catch {
        // Conexão já devolvida/encerrada: nada a fazer.
      }
    }
  }
}
