/**
 * Utilitário compartilhado para renovação silenciosa da sessão do visitante
 * via `POST /api/customer/auth` com `{ action: 'refresh' }`.
 *
 * @module utils/customerSessionRefresh
 */

const CUSTOMER_REFRESH_ERROR_MESSAGE =
  'Não foi possível renovar sua sessão. Tente novamente em instantes.';

/**
 * Executa uma tentativa única de renovação de sessão do visitante.
 * Nunca propaga mensagens internas de erros HTTP 5xx para a interface.
 *
 * @returns {Promise<
 *   | { status: 'refreshed', customer: object | null }
 *   | { status: 'unauthenticated' }
 *   | { status: 'error', message: string }
 * >} Resultado normalizado da tentativa de renovação.
 */
export async function refreshCustomerSession() {
  let refreshRes;
  try {
    refreshRes = await fetch('/api/customer/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'refresh' }),
    });
  } catch {
    return { status: 'error', message: CUSTOMER_REFRESH_ERROR_MESSAGE };
  }

  const refreshData = await refreshRes.json().catch(() => ({}));

  if (refreshRes.ok && refreshData?.authenticated === true) {
    return { status: 'refreshed', customer: refreshData.customer || null };
  }

  if (refreshRes.status === 401 || (refreshRes.ok && refreshData?.authenticated !== true)) {
    return { status: 'unauthenticated' };
  }

  const clientMessage =
    refreshRes.status >= 400 && refreshRes.status < 500 && refreshData?.message
      ? refreshData.message
      : null;

  return {
    status: 'error',
    message: clientMessage || CUSTOMER_REFRESH_ERROR_MESSAGE,
  };
}
