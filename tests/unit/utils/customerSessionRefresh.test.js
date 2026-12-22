import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { refreshCustomerSession } from '../../../utils/customerSessionRefresh';

describe('utils/customerSessionRefresh — refreshCustomerSession', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('retorna refreshed com customer quando o endpoint confirma sessão autenticada', async () => {
    const customer = { id: 10, name: 'Ana Silva' };
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: true, customer }),
    });

    const result = await refreshCustomerSession();

    expect(global.fetch).toHaveBeenCalledWith('/api/customer/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'refresh' }),
    });
    expect(result).toEqual({ status: 'refreshed', customer });
  });

  it('retorna refreshed com customer null quando customer não vier no payload', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: true }),
    });

    expect(await refreshCustomerSession()).toEqual({ status: 'refreshed', customer: null });
  });

  it('retorna unauthenticated em HTTP 401 ou 200 sem authenticated=true', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ authenticated: false }),
    });
    expect(await refreshCustomerSession()).toEqual({ status: 'unauthenticated' });

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: false }),
    });
    expect(await refreshCustomerSession()).toEqual({ status: 'unauthenticated' });

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => {
        throw new Error('invalid json');
      },
    });
    expect(await refreshCustomerSession()).toEqual({ status: 'unauthenticated' });
  });

  it('retorna erro com mensagem amigável do servidor em 4xx distintos de 401 e fallback padrão quando ausente', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ message: 'Muitas tentativas. Aguarde um instante.' }),
    });
    expect(await refreshCustomerSession()).toEqual({
      status: 'error',
      message: 'Muitas tentativas. Aguarde um instante.',
    });

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({}),
    });
    expect(await refreshCustomerSession()).toEqual({
      status: 'error',
      message: 'Não foi possível renovar sua sessão. Tente novamente em instantes.',
    });
  });

  it('não vaza mensagem crua de HTTP 5xx e trata falha de rede com mensagem genérica', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Erro interno SQL XYZ' }),
    });
    expect(await refreshCustomerSession()).toEqual({
      status: 'error',
      message: 'Não foi possível renovar sua sessão. Tente novamente em instantes.',
    });

    global.fetch.mockRejectedValueOnce(new Error('network error'));
    expect(await refreshCustomerSession()).toEqual({
      status: 'error',
      message: 'Não foi possível renovar sua sessão. Tente novamente em instantes.',
    });
  });
});
