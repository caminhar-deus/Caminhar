import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import '../../mocks/next-setup.js';
import { useRouter } from 'next/router';
import { mockGlobalFetch, suppressConsoleError } from '../../helpers/index.js';
import MinhaContaPage from '../../../pages/minha-conta.js';

describe('Página Minha Conta do Visitante (pages/minha-conta.js)', () => {
  let fetchMock;
  let consoleErrorSpy;
  const mockPush = jest.fn();
  const mockReplace = jest.fn();

  beforeEach(() => {
    fetchMock = mockGlobalFetch();
    consoleErrorSpy = suppressConsoleError();
    useRouter.mockReturnValue({
      query: {},
      pathname: '/minha-conta',
      asPath: '/minha-conta',
      push: mockPush,
      replace: mockReplace,
    });
  });

  afterEach(() => {
    fetchMock?.mockRestore();
    consoleErrorSpy?.mockRestore();
  });

  it('redireciona para /entrar se o visitante não estiver autenticado', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ authenticated: false, customer: null }),
    });

    render(<MinhaContaPage />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/entrar?next=/minha-conta');
    });
  });

  it('renderiza dados da conta e lista de pedidos quando autenticado', async () => {
    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: { id: 10, name: 'Ana Silva', email: 'ana@exemplo.com' },
          }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return {
          ok: true,
          json: async () => ({
            orders: [
              {
                id: 101,
                product_name: 'Bíblia Sagrada',
                quantity: 1,
                formatted_total_amount: 'R$ 89,90',
                formatted_unit_price: 'R$ 89,90',
                formatted_shipping_cost: 'Grátis',
                payment_method: 'pix',
                payment_status: 'approved',
                order_status: 'paid',
                created_at: '2026-11-08T12:00:00Z',
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Minha Conta' })).toBeInTheDocument();
      expect(screen.getByText(/Ana Silva/)).toBeInTheDocument();
      expect(screen.getByText(/Pedido #101/)).toBeInTheDocument();
      expect(screen.getByText(/Bíblia Sagrada/)).toBeInTheDocument();
    });

    expect(consoleErrorSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('React expects the `children` prop of <title> tags to be a string')
    );
  });

  it('normaliza link /staging/payments/ para /sandbox/payments/ em pedido com boleto pendente', async () => {
    const stagingTicketUrl =
      'https://www.mercadopago.com.br/staging/payments/189650364540/ticket?caller_id=3845624858&payment_method_id=bolbradesco&payment_id=189650364540&payment_method_reference_id=6010877038&hash=57246646-0bce-4389-89c6-5fc7b9542f44';
    const expectedSandboxTicketUrl =
      'https://www.mercadopago.com.br/sandbox/payments/189650364540/ticket?caller_id=3845624858&payment_method_id=bolbradesco&payment_id=189650364540&payment_method_reference_id=6010877038&hash=57246646-0bce-4389-89c6-5fc7b9542f44';

    global.fetch.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: { id: 9, name: 'Gustavo', email: 'gustavo@exemplo.com' },
          }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return {
          ok: true,
          json: async () => ({
            orders: [
              {
                id: 21,
                product_name: 'Livro Teste',
                quantity: 1,
                total_amount: 4,
                formatted_total_amount: 'R$ 4,00',
                payment_method: 'ticket',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                created_at: '2026-11-14T16:40:00.000Z',
                payment_payload: {
                  ticket_url: stagingTicketUrl,
                  digitable_line: '23793380296060108770738006333306316330000000400',
                },
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    await waitFor(() => {
      expect(screen.getByText(/Pedido #21/)).toBeInTheDocument();
      const boletoLink = screen.getByRole('link', { name: /Abrir boleto para pagamento/i });
      expect(boletoLink).toHaveAttribute('href', expectedSandboxTicketUrl);
    });
  });

  it('renderiza ícones chevronLeft e logout próprios sem fallback info', async () => {
    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: { id: 10, name: 'Ana Silva', email: 'ana@exemplo.com' },
          }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return { ok: true, json: async () => ({ orders: [] }) };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sair da conta/i })).toBeInTheDocument();
    });

    const backIcon = screen.getByRole('link', { name: /Voltar ao site/i }).querySelector('svg');
    expect(backIcon?.querySelector('polyline')).toHaveAttribute('points', '15 18 9 12 15 6');
    expect(backIcon?.querySelector('circle')).toBeNull();

    const logoutIcon = screen.getByRole('button', { name: /Sair da conta/i }).querySelector('svg');
    expect(logoutIcon?.querySelector('polyline')).toHaveAttribute('points', '16 17 21 12 16 7');
    expect(logoutIcon?.querySelector('circle')).toBeNull();
  });

  it('exibe a bandeira/tipo processado no Mercado Pago para pedidos debit_card com pré-pago e não duplica PIX', async () => {
    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: { id: 10, name: 'Ana Silva', email: 'ana@exemplo.com' },
          }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return {
          ok: true,
          json: async () => ({
            orders: [
              {
                id: 33,
                product_name: 'Livro Teste',
                quantity: 1,
                formatted_unit_price: 'R$ 0,50',
                formatted_shipping_cost: 'R$ 0,00',
                formatted_total_amount: 'R$ 0,50',
                payment_method: 'debit_card',
                payment_status: 'approved',
                order_status: 'paid',
                created_at: '2026-11-26T21:09:15Z',
                payment_payload: {
                  payment_method_id: 'elo',
                  payment_type_id: 'prepaid_card',
                },
              },
              {
                id: 34,
                product_name: 'Terço Simples',
                quantity: 1,
                formatted_unit_price: 'R$ 0,01',
                formatted_shipping_cost: 'R$ 0,00',
                formatted_total_amount: 'R$ 0,01',
                payment_method: 'pix',
                payment_status: 'approved',
                order_status: 'paid',
                created_at: '2026-11-26T21:10:00Z',
                payment_payload: {
                  payment_method_id: 'pix',
                  payment_type_id: 'bank_transfer',
                },
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    await waitFor(() => {
      expect(screen.getByText(/Pedido #33/)).toBeInTheDocument();
    });

    expect(screen.getByText(/Cartão de débito \(Pré-pago — Elo\)/)).toBeInTheDocument();
    expect(screen.queryByText(/PIX \(PIX\)/)).not.toBeInTheDocument();
  });

  it('exibe alerta transitório em HTTP 429 ou 500 de GET /api/customer/auth sem redirecionar para /entrar', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ message: 'Muitas consultas em sequência. Aguarde um instante.' }),
    });

    render(<MinhaContaPage />);

    const rateAlert = await screen.findByRole('alert');
    expect(rateAlert).toHaveTextContent('Muitas consultas em sequência. Aguarde um instante.');
    expect(mockReplace).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('non-json');
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /Atualizar status/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Não foi possível verificar sua sessão no momento. Tente novamente em instantes.'
      );
    });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('executa logout via POST /api/customer/auth e redireciona para / ao clicar em Sair da conta', async () => {
    fetchMock.mockImplementation(async (url, options = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth') && options.method === 'POST') {
        return { ok: true, json: async () => ({ authenticated: false }) };
      }
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: { id: 10, name: 'Ana Silva', email: 'ana@exemplo.com' },
          }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return { ok: true, json: async () => ({ orders: [] }) };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    expect(
      await screen.findByText(/Você ainda não possui compras internas registradas/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sair da conta/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/');
    });

    const logoutCall = fetchMock.mock.calls.find(
      ([url, opts]) => String(url).includes('/api/customer/auth') && opts?.method === 'POST'
    );
    expect(logoutCall).toBeDefined();
    expect(JSON.parse(logoutCall[1].body)).toEqual({ action: 'logout' });
  });

  it('exibe alerta ao falhar carregamento de /api/customer/orders (erro HTTP e falha de rede)', async () => {
    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: { id: 10, name: 'Ana Silva', email: 'ana@exemplo.com' },
          }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return { ok: false, status: 500, json: async () => ({ message: 'Erro interno' }) };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o histórico de compras.'
    );

    fetchMock.mockRejectedValueOnce(new Error('network down'));
    fireEvent.click(screen.getByRole('button', { name: /Atualizar status/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Sem conexão ao consultar seus pedidos. Tente novamente.'
      );
    });
  });

  it('renderiza QR Code PIX, endereço com e sem complemento, rastreio, tons de alerta e fallbacks de status/método', async () => {
    const stagingQrUrl = 'https://www.mercadopago.com.br/staging/payments/51/qr';

    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: { id: 10, name: 'Ana Silva', email: 'ana@exemplo.com' },
          }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return {
          ok: true,
          json: async () => ({
            orders: [
              {
                id: 51,
                product_name: 'Imagem Sacra',
                quantity: 2,
                formatted_unit_price: 'R$ 50,00',
                formatted_shipping_cost: 'R$ 15,00',
                formatted_total_amount: 'R$ 115,00',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                tracking_code: 'BR123456789BR',
                created_at: '2026-12-01T10:00:00Z',
                delivery_address: {
                  street: 'Rua das Flores',
                  number: '10',
                  complement: 'Apto 202',
                  neighborhood: 'Centro',
                  city: 'Curitiba',
                  state: 'PR',
                  cep: '80000-000',
                },
                payment_payload: {
                  qr_code: '000201PIX51',
                  qr_code_base64: 'AAAABBBB',
                  ticket_url: stagingQrUrl,
                },
              },
              {
                id: 52,
                product_name: 'Vela Litúrgica',
                quantity: 1,
                formatted_unit_price: 'R$ 30,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 30,00',
                payment_method: 'credit_card',
                payment_status: 'rejected',
                order_status: 'cancelled',
                created_at: '2026-12-01T11:00:00Z',
                delivery_address: {
                  street: 'Av. Brasil',
                  number: '500',
                  neighborhood: 'Jardins',
                  city: 'São Paulo',
                  state: 'SP',
                  cep: '01430-000',
                },
              },
              {
                id: 53,
                product_name: 'Medalha Milagrosa',
                quantity: 1,
                formatted_unit_price: 'R$ 25,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 25,00',
                payment_method: 'credit_card',
                payment_status: 'in_process',
                order_status: 'awaiting_payment',
                created_at: '2026-12-01T12:00:00Z',
              },
              {
                id: 54,
                product_name: 'Item Legado',
                quantity: 1,
                formatted_unit_price: 'R$ 10,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 10,00',
                payment_method: 'custom_method',
                payment_status: 'custom_status',
                order_status: 'custom_order',
                created_at: null,
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    expect(await screen.findByText(/Pedido #51/)).toBeInTheDocument();

    const qrImg = screen.getByAltText('QR Code PIX do pedido #51');
    expect(qrImg).toHaveAttribute('src', 'data:image/png;base64,AAAABBBB');
    expect(screen.getByText('000201PIX51')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Abrir comprovante\/QR no Mercado Pago/i })).toHaveAttribute(
      'href',
      'https://www.mercadopago.com.br/sandbox/payments/51/qr'
    );
    expect(screen.getByText(/Rua das Flores, 10 \(Apto 202\) — Centro, Curitiba\/PR — CEP 80000-000/)).toBeInTheDocument();
    expect(screen.getByText('BR123456789BR')).toBeInTheDocument();

    expect(screen.getByText(/Av\. Brasil, 500 — Jardins, São Paulo\/SP — CEP 01430-000/)).toBeInTheDocument();
    expect(screen.getByText('Pagamento recusado')).toBeInTheDocument();
    expect(screen.getByText('Em análise')).toBeInTheDocument();

    expect(screen.getByText('custom_method')).toBeInTheDocument();
    expect(screen.getByText('custom_status')).toBeInTheDocument();
    expect(screen.getByText('custom_order')).toBeInTheDocument();
  });
});
