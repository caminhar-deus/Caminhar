/**
 * Hook de inicialização do servidor Next.js.
 *
 * O Next chama `register()` uma vez por processo do servidor (e durante o
 * build). O agendador de expiração de pedidos é iniciado apenas no runtime
 * Node.js; a própria fábrica desliga a varredura em build/teste, quando o
 * agendador está desabilitado por ambiente e quando falta `MP_ACCESS_TOKEN`.
 *
 * Decisão registrada em `docs/adr/0062-order-expiration-scheduler-in-server-process.md`.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') {
    return;
  }

  const { startOrderExpirationScheduler } = await import(
    './lib/maintenance/order-expiration-scheduler.js'
  );
  startOrderExpirationScheduler();
}
