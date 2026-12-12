import { getPool } from '../infra/db.js';
import { logger } from '../infra/logger.js';
import { runExpireAbandonedOrders } from './expire-orders.js';

/**
 * Chave do advisory lock do PostgreSQL que garante uma única varredura por vez,
 * mesmo com múltiplos processos/instâncias do Next.js apontando para o mesmo banco.
 * O lock é de sessão: é liberado automaticamente se a conexão cair.
 */
const ADVISORY_LOCK_KEY = 724001336;

/** Símbolo global que impede dois agendadores no mesmo processo (hot reload/dev). */
const SCHEDULER_STATE_KEY = Symbol.for('caminhar.orderExpirationScheduler');

const DEFAULT_INTERVAL_MS = 5 * 60 * 1000; // 5 minutos
const MIN_INTERVAL_MS = 60 * 1000; // 1 minuto
const MAX_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 horas
const DEFAULT_INITIAL_DELAY_MS = 15 * 1000; // 15 segundos
const DISABLED_VALUES = new Set(['off', 'false', '0', 'disabled', 'no']);

/**
 * Resolve a configuração do agendador a partir do ambiente.
 *
 * Desligado em testes (`NODE_ENV=test`), durante o build (`NEXT_PHASE`) e quando
 * `ORDER_EXPIRATION_SCHEDULER` vale `off/false/0/disabled/no`. Também exige
 * `MP_ACCESS_TOKEN`: sem ele o pedido seria cancelado localmente sem cancelar a
 * cobrança no gateway (risco de pagamento tardio/overselling), então a varredura
 * automática falha fechada e o operador continua com `npm run orders:expire`
 * apenas quando houver um gateway configurado.
 */
export function resolveOrderExpirationSchedulerConfig(env = process.env) {
  const toggle = String(env.ORDER_EXPIRATION_SCHEDULER ?? '')
    .trim()
    .toLowerCase();
  const hasMpToken = Boolean(String(env.MP_ACCESS_TOKEN || '').trim());
  const isTest = env.NODE_ENV === 'test';
  const isBuild = env.NEXT_PHASE === 'phase-production-build';
  const disabledByToggle = DISABLED_VALUES.has(toggle);

  const rawInterval = Number(env.ORDER_EXPIRATION_INTERVAL_MS);
  const intervalMs = Number.isFinite(rawInterval)
    ? Math.min(MAX_INTERVAL_MS, Math.max(MIN_INTERVAL_MS, Math.trunc(rawInterval)))
    : DEFAULT_INTERVAL_MS;

  const rawInitialDelay = Number(env.ORDER_EXPIRATION_INITIAL_DELAY_MS);
  const initialDelayMs = Number.isFinite(rawInitialDelay)
    ? Math.min(intervalMs, Math.max(0, Math.trunc(rawInitialDelay)))
    : Math.min(DEFAULT_INITIAL_DELAY_MS, intervalMs);

  let disabledReason = null;
  if (disabledByToggle) disabledReason = 'disabled_by_env';
  else if (isTest) disabledReason = 'test_environment';
  else if (isBuild) disabledReason = 'build_phase';
  else if (!hasMpToken) disabledReason = 'missing_mp_token';

  return {
    enabled: disabledReason === null,
    disabledReason,
    intervalMs,
    initialDelayMs,
    hasMpToken,
    isProduction: env.NODE_ENV === 'production',
  };
}

/**
 * Executa uma varredura de expiração sob advisory lock.
 *
 * Reutiliza `runExpireAbandonedOrders` (mesmo caminho do CLI) e devolve
 * `{ skipped: true, reason }` quando o agendador está desligado ou outra
 * instância já está varrendo. Erros do gateway/varredura propagam para o
 * chamador registrar no log e tentar de novo no próximo ciclo.
 */
export async function runScheduledOrderExpiration({
  env = process.env,
  pool = getPool(),
  expireFn = runExpireAbandonedOrders,
  now,
} = {}) {
  const config = resolveOrderExpirationSchedulerConfig(env);
  if (!config.enabled) {
    return { skipped: true, reason: config.disabledReason };
  }

  const client = await pool.connect();
  let locked = false;
  try {
    const lockResult = await client.query('SELECT pg_try_advisory_lock($1) AS locked', [
      ADVISORY_LOCK_KEY,
    ]);
    locked = lockResult?.rows?.[0]?.locked === true;
    if (!locked) {
      return { skipped: true, reason: 'lock_not_acquired' };
    }

    const summary = await expireFn(now ? { now } : {}, { env });

    if (summary?.expiredCount > 0) {
      logger.info(
        'OrderExpiration',
        `Varredura automática: ${summary.expiredCount} pedido(s) expirado(s) de ${summary.checkedCount} analisado(s)` +
          (summary.cancelledCount > 0 ? `, ${summary.cancelledCount} cancelado(s) no gateway.` : '.')
      );
    } else {
      logger.debug(
        'OrderExpiration',
        `Varredura automática sem expirações (${summary?.checkedCount ?? 0} analisado(s)).`
      );
    }
    if (summary?.errorCount > 0) {
      logger.warn(
        'OrderExpiration',
        `Varredura automática terminou com ${summary.errorCount} falha(s); pedidos afetados seguem pendentes.`
      );
    }

    return summary;
  } finally {
    if (locked) {
      try {
        await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]);
      } catch (err) {
        logger.warn(
          'OrderExpiration',
          'Falha ao liberar o advisory lock da varredura automática:',
          err?.message || err
        );
      }
    }
    try {
      client.release();
    } catch {
      // Conexão já devolvida/encerrada: nada a fazer.
    }
  }
}

/**
 * Inicia o agendador no processo do servidor Next.js (via `instrumentation.js`).
 *
 * Idempotente por processo (`globalThis` + `Symbol.for`), sem bloquear o
 * startup: a primeira varredura roda após `initialDelayMs` e depois a cada
 * `intervalMs`. Os timers usam `unref()` para não impedir o encerramento do
 * processo. O retorno expõe `stop()` para testes e desligamento manual.
 */
export function startOrderExpirationScheduler({
  env = process.env,
  sweepFn = runScheduledOrderExpiration,
} = {}) {
  const existing = globalThis[SCHEDULER_STATE_KEY];
  if (existing?.started) {
    return { started: false, reason: 'already_started', config: existing.config };
  }

  const config = resolveOrderExpirationSchedulerConfig(env);
  if (!config.enabled) {
    logger.info('OrderExpiration', `Agendador automático desativado (${config.disabledReason}).`);
    return { started: false, reason: config.disabledReason, config };
  }

  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await sweepFn({ env });
    } catch (err) {
      logger.error(
        'OrderExpiration',
        'Falha na varredura automática de pedidos abandonados:',
        err?.message || err
      );
    } finally {
      running = false;
    }
  };

  const initialTimer = setTimeout(tick, config.initialDelayMs);
  if (typeof initialTimer?.unref === 'function') initialTimer.unref();

  const intervalTimer = setInterval(tick, config.intervalMs);
  if (typeof intervalTimer?.unref === 'function') intervalTimer.unref();

  const state = {
    started: true,
    config,
    initialTimer,
    intervalTimer,
    isRunning: () => running,
    stop() {
      clearTimeout(initialTimer);
      clearInterval(intervalTimer);
      if (globalThis[SCHEDULER_STATE_KEY] === state) {
        delete globalThis[SCHEDULER_STATE_KEY];
      }
    },
  };
  globalThis[SCHEDULER_STATE_KEY] = state;

  logger.info(
    'OrderExpiration',
    `Agendador automático ativo: primeira varredura em ${Math.round(
      config.initialDelayMs / 1000
    )}s, depois a cada ${Math.round(config.intervalMs / 60000)} min.`
  );

  return state;
}
