import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import '../../mocks/next-setup.js';
import { useRouter } from 'next/router';
import { mockGlobalFetch, suppressConsoleError } from '../../helpers/index.js';
import MinhaContaPage from '../../../pages/minha-conta.js';
import { formatOrderDateTime } from '../../../utils/format-order-date.js';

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
                paid_at: '2026-11-08T12:05:10Z',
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

    const expectedOrderDate = formatOrderDateTime('2026-11-08T12:00:00Z');
    const expectedPaymentDate = formatOrderDateTime('2026-11-08T12:05:10Z');
    expect(expectedOrderDate).toMatch(/^\d{2}\/\d{2}\/\d{4} - \d{2}:\d{2}:\d{2}$/);
    const orderArticle = screen.getByRole('article', { name: 'Pedido #101' });
    const timeEls = orderArticle.querySelectorAll('time');
    expect(timeEls).toHaveLength(2);
    expect(timeEls[0]).toHaveAttribute('datetime', '2026-11-08T12:00:00.000Z');
    expect(timeEls[0]).toHaveTextContent(expectedOrderDate);
    expect(timeEls[0].parentElement).toHaveTextContent(`Data do pedido: ${expectedOrderDate}`);
    expect(timeEls[1]).toHaveAttribute('datetime', '2026-11-08T12:05:10.000Z');
    expect(timeEls[1].parentElement).toHaveTextContent(`Data do pagamento: ${expectedPaymentDate}`);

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
    expect(screen.queryByText('Carregando informações da sua conta...')).not.toBeInTheDocument();
    expect(
      screen.getByText('Acompanhe aqui suas compras diretas realizadas no site.')
    ).toBeInTheDocument();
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
    expect(screen.queryByText('Carregando informações da sua conta...')).not.toBeInTheDocument();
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

  it('exibe Data do pedido no formato XX/XX/XXXX - YY:YY:YY e fallback "-" para datas nulas ou inválidas', async () => {
    const localIso = '2026-12-08T14:04:37';
    const expectedIsoAttr = new Date(localIso).toISOString();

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
                id: 71,
                product_name: 'Terço de Madeira',
                quantity: 1,
                formatted_unit_price: 'R$ 35,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 35,00',
                payment_method: 'pix',
                payment_status: 'approved',
                order_status: 'paid',
                created_at: localIso,
              },
              {
                id: 72,
                product_name: 'Livro Sem Data',
                quantity: 1,
                formatted_unit_price: 'R$ 20,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 20,00',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                created_at: null,
              },
              {
                id: 73,
                product_name: 'Livro Data Inválida',
                quantity: 1,
                formatted_unit_price: 'R$ 25,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 25,00',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                created_at: 'data-invalida',
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    const validOrder = await screen.findByRole('article', { name: 'Pedido #71' });
    const validTime = validOrder.querySelector('time');
    expect(validTime).not.toBeNull();
    expect(validTime).toHaveAttribute('datetime', expectedIsoAttr);
    expect(validTime).toHaveTextContent('08/12/2026 - 14:04:37');
    expect(validTime.parentElement).toHaveTextContent('Data do pedido: 08/12/2026 - 14:04:37');

    const nullOrder = screen.getByRole('article', { name: 'Pedido #72' });
    expect(nullOrder.querySelector('time')).toBeNull();
    expect(nullOrder).toHaveTextContent('Data do pedido: -');

    const invalidOrder = screen.getByRole('article', { name: 'Pedido #73' });
    expect(invalidOrder.querySelector('time')).toBeNull();
    expect(invalidOrder).toHaveTextContent('Data do pedido: -');
    expect(screen.queryByText(/Invalid Date/i)).not.toBeInTheDocument();
  });

  it('exibe Data do cancelamento apenas quando Andamento for Cancelado e Data do pagamento apenas quando Pago, ficando em branco nos demais status', async () => {
    const paidOrderIso = '2026-12-08T10:00:00';
    const paidAtIso = '2026-12-08T10:05:12';
    const cancelledAtIso = '2026-12-08T11:20:30';
    const fallbackUpdatedIso = '2026-12-08T12:30:45';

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
                id: 81,
                product_name: 'Pedido Pago Direto',
                quantity: 1,
                formatted_unit_price: 'R$ 50,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 50,00',
                payment_method: 'pix',
                payment_status: 'approved',
                order_status: 'paid',
                created_at: paidOrderIso,
                paid_at: paidAtIso,
                updated_at: fallbackUpdatedIso,
              },
              {
                id: 82,
                product_name: 'Pedido Pago Fallback',
                quantity: 1,
                formatted_unit_price: 'R$ 50,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 50,00',
                payment_method: 'pix',
                payment_status: 'approved',
                order_status: 'paid',
                created_at: paidOrderIso,
                paid_at: null,
                updated_at: fallbackUpdatedIso,
              },
              {
                id: 83,
                product_name: 'Pedido Pago Sem Datas',
                quantity: 1,
                formatted_unit_price: 'R$ 50,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 50,00',
                payment_method: 'pix',
                payment_status: 'approved',
                order_status: 'paid',
                created_at: paidOrderIso,
                paid_at: null,
                updated_at: null,
              },
              {
                id: 84,
                product_name: 'Pedido Cancelado Direto',
                quantity: 1,
                formatted_unit_price: 'R$ 50,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 50,00',
                payment_method: 'credit_card',
                payment_status: 'refunded',
                order_status: 'cancelled',
                created_at: paidOrderIso,
                paid_at: paidAtIso,
                cancelled_at: cancelledAtIso,
                updated_at: fallbackUpdatedIso,
              },
              {
                id: 85,
                product_name: 'Pedido Cancelado Fallback',
                quantity: 1,
                formatted_unit_price: 'R$ 50,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 50,00',
                payment_method: 'pix',
                payment_status: 'cancelled',
                order_status: 'cancelled',
                created_at: paidOrderIso,
                cancelled_at: null,
                updated_at: fallbackUpdatedIso,
              },
              {
                id: 86,
                product_name: 'Pedido Cancelado Sem Datas',
                quantity: 1,
                formatted_unit_price: 'R$ 50,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 50,00',
                payment_method: 'pix',
                payment_status: 'cancelled',
                order_status: 'cancelled',
                created_at: paidOrderIso,
                cancelled_at: null,
                updated_at: null,
              },
              {
                id: 87,
                product_name: 'Pedido Enviado',
                quantity: 1,
                formatted_unit_price: 'R$ 50,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 50,00',
                payment_method: 'pix',
                payment_status: 'approved',
                order_status: 'shipped',
                created_at: paidOrderIso,
                paid_at: paidAtIso,
                cancelled_at: cancelledAtIso,
                updated_at: fallbackUpdatedIso,
              },
              {
                id: 88,
                product_name: 'Pedido Aguardando',
                quantity: 1,
                formatted_unit_price: 'R$ 50,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 50,00',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                created_at: paidOrderIso,
                updated_at: fallbackUpdatedIso,
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    const paidArticle = await screen.findByRole('article', { name: 'Pedido #81' });
    const paidDatesRow = paidArticle.querySelector('time').parentElement.parentElement;
    const paidDetailsGrid = paidDatesRow.previousElementSibling;
    expect([...paidDetailsGrid.children].map((el) => el.textContent.trim())).toEqual([
      'Quantidade: 1 un. (R$ 50,00 cada)',
      'Frete: Grátis',
      'Total: R$ 50,00',
      'Forma de pagamento: PIX',
      'Código de rastreio: Aguardando postagem',
    ]);
    expect([...paidDatesRow.children].map((el) => el.textContent.trim())).toEqual([
      'Data do pedido: 08/12/2026 - 10:00:00',
      'Data do cancelamento:',
      'Data do pagamento: 08/12/2026 - 10:05:12',
    ]);
    expect(paidDatesRow.children[1].querySelector('time')).toBeNull();
    expect(paidDatesRow.children[2].querySelector('time')).toHaveAttribute(
      'datetime',
      new Date(paidAtIso).toISOString()
    );

    const paidFallback = screen.getByRole('article', { name: 'Pedido #82' });
    const paidFallbackDates = paidFallback.querySelector('time').parentElement.parentElement;
    expect(paidFallbackDates.children[1].textContent.trim()).toBe('Data do cancelamento:');
    expect(paidFallbackDates.children[2].textContent.trim()).toBe(
      'Data do pagamento: 08/12/2026 - 12:30:45'
    );

    const paidNoDates = screen.getByRole('article', { name: 'Pedido #83' });
    const paidNoDatesRow = paidNoDates.querySelector('time').parentElement.parentElement;
    expect(paidNoDatesRow.children[1].textContent.trim()).toBe('Data do cancelamento:');
    expect(paidNoDatesRow.children[2].textContent.trim()).toBe('Data do pagamento:');
    expect(paidNoDatesRow.children[2].querySelector('time')).toBeNull();

    const cancelledArticle = screen.getByRole('article', { name: 'Pedido #84' });
    const cancelledDatesRow = cancelledArticle.querySelector('time').parentElement.parentElement;
    expect(cancelledDatesRow.previousElementSibling.children[4].textContent).toBe(
      'Código de rastreio:'
    );
    expect([...cancelledDatesRow.children].map((el) => el.textContent.trim())).toEqual([
      'Data do pedido: 08/12/2026 - 10:00:00',
      'Data do cancelamento: 08/12/2026 - 11:20:30',
      'Data do pagamento:',
    ]);
    expect(cancelledDatesRow.children[1].querySelector('time')).toHaveAttribute(
      'datetime',
      new Date(cancelledAtIso).toISOString()
    );
    expect(cancelledDatesRow.children[2].querySelector('time')).toBeNull();

    const cancelledFallback = screen.getByRole('article', { name: 'Pedido #85' });
    const cancelledFallbackDates = cancelledFallback.querySelector('time').parentElement.parentElement;
    expect(cancelledFallbackDates.children[1].textContent.trim()).toBe(
      'Data do cancelamento: 08/12/2026 - 12:30:45'
    );
    expect(cancelledFallbackDates.children[2].textContent.trim()).toBe('Data do pagamento:');

    const cancelledNoDates = screen.getByRole('article', { name: 'Pedido #86' });
    const cancelledNoDatesRow = cancelledNoDates.querySelector('time').parentElement.parentElement;
    expect(cancelledNoDatesRow.children[1].textContent.trim()).toBe('Data do cancelamento:');
    expect(cancelledNoDatesRow.children[1].querySelector('time')).toBeNull();
    expect(cancelledNoDatesRow.children[2].textContent.trim()).toBe('Data do pagamento:');

    const expectedOtherTracking = {
      87: 'Código de rastreio: Aguardando postagem',
      88: 'Código de rastreio: Aguardando pagamento',
    };
    for (const orderId of [87, 88]) {
      const otherArticle = screen.getByRole('article', { name: `Pedido #${orderId}` });
      const otherDatesRow = otherArticle.querySelector('time').parentElement.parentElement;
      expect(otherDatesRow.previousElementSibling.children[4].textContent.trim()).toBe(
        expectedOtherTracking[orderId]
      );
      expect([...otherDatesRow.children].map((el) => el.textContent.trim())).toEqual([
        'Data do pedido: 08/12/2026 - 10:00:00',
        'Data do cancelamento:',
        'Data do pagamento:',
      ]);
      expect(otherDatesRow.querySelectorAll('time')).toHaveLength(1);
    }
  });

  it('exibe Código de rastreio conforme o andamento do pedido e preserva código cadastrado', async () => {
    const baseOrder = {
      quantity: 1,
      formatted_unit_price: 'R$ 50,00',
      formatted_shipping_cost: 'Grátis',
      formatted_total_amount: 'R$ 50,00',
      payment_method: 'pix',
      payment_status: 'pending',
      created_at: '2026-12-08T12:00:00Z',
    };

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
                ...baseOrder,
                id: 101,
                product_name: 'Aguardando com nulo',
                order_status: 'awaiting_payment',
                tracking_code: null,
              },
              {
                ...baseOrder,
                id: 102,
                product_name: 'Aguardando com espaços',
                order_status: 'awaiting_payment',
                tracking_code: '   ',
              },
              {
                ...baseOrder,
                id: 103,
                product_name: 'Pago sem código',
                payment_status: 'approved',
                order_status: 'paid',
                tracking_code: null,
              },
              {
                ...baseOrder,
                id: 104,
                product_name: 'Em separação sem código',
                payment_status: 'approved',
                order_status: 'preparing',
                tracking_code: '',
              },
              {
                ...baseOrder,
                id: 105,
                product_name: 'Enviado sem código',
                payment_status: 'approved',
                order_status: 'shipped',
                tracking_code: null,
              },
              {
                ...baseOrder,
                id: 106,
                product_name: 'Entregue sem código',
                payment_status: 'approved',
                order_status: 'delivered',
                tracking_code: undefined,
              },
              {
                ...baseOrder,
                id: 107,
                product_name: 'Cancelado sem código',
                payment_status: 'cancelled',
                order_status: 'cancelled',
                tracking_code: null,
              },
              {
                ...baseOrder,
                id: 108,
                product_name: 'Cancelado com código',
                payment_status: 'refunded',
                order_status: 'cancelled',
                tracking_code: '  BR555000111BR  ',
              },
              {
                ...baseOrder,
                id: 109,
                product_name: 'Status desconhecido',
                order_status: 'custom_order',
                tracking_code: null,
              },
              {
                ...baseOrder,
                id: 110,
                product_name: 'Status ausente',
                order_status: undefined,
                tracking_code: null,
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    await screen.findByRole('article', { name: 'Pedido #101' });

    const expectedByOrderId = {
      101: 'Código de rastreio: Aguardando pagamento',
      102: 'Código de rastreio: Aguardando pagamento',
      103: 'Código de rastreio: Aguardando postagem',
      104: 'Código de rastreio: Aguardando postagem',
      105: 'Código de rastreio: Aguardando postagem',
      106: 'Código de rastreio: Aguardando postagem',
      107: 'Código de rastreio:',
      108: 'Código de rastreio: BR555000111BR',
      109: 'Código de rastreio: Aguardando pagamento',
      110: 'Código de rastreio: Aguardando pagamento',
    };

    for (const [orderId, expectedText] of Object.entries(expectedByOrderId)) {
      const article = screen.getByRole('article', { name: `Pedido #${orderId}` });
      const trackingItem = article.querySelector('time').parentElement.parentElement.previousElementSibling.children[4];
      expect(trackingItem.textContent).toBe(expectedText);
    }
  });

  it('inclui skip-link com destino #main-content, estiliza links e eleva botões de ação acima de size="sm" (DS-08)', async () => {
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
                id: 951,
                product_name: 'Terço PIX',
                quantity: 1,
                formatted_unit_price: 'R$ 30,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 30,00',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                created_at: '2026-12-08T12:00:00Z',
                payment_payload: {
                  qr_code: '000201PIX951',
                  ticket_url: 'https://www.mercadopago.com.br/sandbox/payments/951/qr',
                },
              },
              {
                id: 952,
                product_name: 'Livro Boleto',
                quantity: 1,
                formatted_unit_price: 'R$ 40,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 40,00',
                payment_method: 'ticket',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                created_at: '2026-12-08T12:05:00Z',
                payment_payload: {
                  digitable_line: '23793380296060108770738006333306316330000004000',
                  ticket_url: 'https://www.mercadopago.com.br/sandbox/payments/952/ticket',
                },
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    const { container, unmount } = render(<MinhaContaPage />);

    expect(screen.getByText('Carregando informações da sua conta...')).toHaveAttribute('role', 'status');
    expect(screen.getByText('Carregando seus pedidos...')).toHaveAttribute('role', 'status');
    expect(container.querySelector('a.skip-link[href="#main-content"]')).toBeInTheDocument();
    expect(container.querySelector('main#main-content')).toBeInTheDocument();

    const logoutBtn = await screen.findByRole('button', { name: /Sair da conta/i });
    const refreshBtn = screen.getByRole('button', { name: /Atualizar status/i });
    expect(logoutBtn).toBeInTheDocument();
    expect(refreshBtn).toBeInTheDocument();

    const pixLink = screen.getByRole('link', { name: /Abrir comprovante\/QR no Mercado Pago/i });
    const boletoLink = screen.getByRole('link', { name: /Abrir boleto para pagamento/i });
    expect(pixLink.querySelector('svg')).not.toBeNull();
    expect(boletoLink.querySelector('svg')).not.toBeNull();
    unmount();

    // Estado vazio: link inline para Produtos Religiosos também renderizado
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
    const emptyCatalogLink = await screen.findByRole('link', { name: 'Produtos Religiosos' });
    expect(emptyCatalogLink).toHaveAttribute('href', '/');

    // Contrato estático DS-08 no componente e CSS Module reais
    const pageSource = fs.readFileSync(path.join(process.cwd(), 'pages/minha-conta.js'), 'utf8');
    const cssSource = fs.readFileSync(
      path.join(process.cwd(), 'pages/styles/CustomerPages.module.css'),
      'utf8'
    );
    expect(pageSource).not.toMatch(/<Button[\s\S]*?size=["']sm["']/);
    expect(pageSource).toContain('className={styles.touchButton}');
    expect(pageSource).toContain('className={styles.inlineLink}');
    expect(pageSource).toContain('className={styles.actionLink}');
    expect(cssSource).toMatch(/\.touchButton\s*\{[^}]*min-height:\s*44px/);
    expect(cssSource).toMatch(/\.inlineLink\s*\{[^}]*text-decoration:\s*underline/);
    expect(cssSource).toMatch(/\.actionLink\s*\{[^}]*min-height:\s*44px/);
  });

  it('exibe selo de conta vinculada ao Google e orientação de acesso conforme google_linked/has_password (H6)', async () => {
    const mockProfile = (customer) => {
      fetchMock.mockImplementation(async (url) => {
        const urlStr = String(url);
        if (urlStr.includes('/api/customer/auth')) {
          return { ok: true, json: async () => ({ authenticated: true, customer }) };
        }
        if (urlStr.includes('/api/customer/orders')) {
          return { ok: true, json: async () => ({ orders: [] }) };
        }
        return { ok: true, json: async () => ({}) };
      });
    };

    // 1. Vinculada ao Google e sem senha local (password_hash = NULL)
    mockProfile({
      id: 10,
      name: 'Ana Google',
      email: 'ana@gmail.com',
      google_linked: true,
      has_password: false,
    });
    const { unmount } = render(<MinhaContaPage />);
    expect(await screen.findByText('Conta vinculada ao Google')).toBeInTheDocument();
    expect(
      screen.getByText(/O acesso a esta conta é feito pelo botão/i)
    ).toBeInTheDocument();
    unmount();

    // 2. Vinculada com senha local ativa (exibe apenas o selo, sem ocultar aviso)
    mockProfile({
      id: 11,
      name: 'Ana Híbrida',
      email: 'ana.hibrida@gmail.com',
      google_linked: true,
      has_password: true,
    });
    const view2 = render(<MinhaContaPage />);
    expect(await screen.findByText('Conta vinculada ao Google')).toBeInTheDocument();
    expect(
      screen.queryByText(/O acesso a esta conta é feito pelo botão/i)
    ).not.toBeInTheDocument();
    view2.unmount();

    // 3. Conta convencional (google_linked: false) -> não exibe selo nem orientação Google
    mockProfile({
      id: 12,
      name: 'Ana Convencional',
      email: 'ana@exemplo.com',
      google_linked: false,
      has_password: true,
    });
    render(<MinhaContaPage />);
    await screen.findByText(/Ana Convencional/);
    expect(screen.queryByText('Conta vinculada ao Google')).not.toBeInTheDocument();
    expect(
      screen.queryByText(/O acesso a esta conta é feito pelo botão/i)
    ).not.toBeInTheDocument();
  });

  it('exibe rótulo Boleto bancário e dados de pagamento para payment_method="boleto" e "bolbradesco"', async () => {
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
                id: 71,
                product_name: 'Imagem Sacra',
                quantity: 1,
                total_amount: 95,
                formatted_total_amount: 'R$ 95,00',
                payment_method: 'boleto',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                created_at: '2026-12-20T14:00:00Z',
                payment_payload: {
                  payment_method_id: 'boleto',
                  payment_type_id: 'ticket',
                  digitable_line: '23793.38128 60000.000003 00000.000401 1 90000000009500',
                  ticket_url: 'https://www.mercadopago.com.br/payments/71/ticket',
                },
              },
              {
                id: 72,
                product_name: 'Bíblia de Estudo',
                quantity: 1,
                total_amount: 140,
                formatted_total_amount: 'R$ 140,00',
                payment_method: 'bolbradesco',
                payment_status: 'approved',
                order_status: 'paid',
                created_at: '2026-12-20T14:05:00Z',
                paid_at: '2026-12-20T15:00:00Z',
                payment_payload: {
                  payment_method_id: 'bolbradesco',
                  payment_type_id: 'ticket',
                },
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    expect(await screen.findByText('Pedido #71')).toBeInTheDocument();
    expect(screen.getByText('Pedido #72')).toBeInTheDocument();
    expect(
      screen.getByText('23793.38128 60000.000003 00000.000401 1 90000000009500')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Abrir boleto para pagamento/i })).toHaveAttribute(
      'href',
      'https://www.mercadopago.com.br/payments/71/ticket'
    );
    expect(screen.queryByText(/Boleto bancário \(Boleto bancário\)/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Boleto bancário \(Boleto — Bradesco\)/i)).toBeInTheDocument();
  });

  it('B5: renova sessão uma vez quando GET /api/customer/orders retorna 401 e cobre refresh 401/500/429, retry 401 e orders 429', async () => {
    let ordersCalls = 0;
    let refreshCalls = 0;

    // 1. 401 em orders -> refresh 200 -> retry orders 200
    fetchMock.mockImplementation(async (url, opts = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth') && opts.method === 'POST') {
        refreshCalls += 1;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            authenticated: true,
            customer: { id: 10, name: 'Ana Renovada', email: 'ana@exemplo.com' },
          }),
        };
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
        ordersCalls += 1;
        if (ordersCalls === 1) {
          return { ok: false, status: 401, json: async () => ({ message: 'Expirado' }) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            orders: [
              {
                id: 801,
                product_name: 'Terço Renovado',
                quantity: 1,
                formatted_unit_price: 'R$ 30,00',
                formatted_shipping_cost: 'Grátis',
                formatted_total_amount: 'R$ 30,00',
                payment_method: 'pix',
                payment_status: 'approved',
                order_status: 'paid',
                created_at: '2026-12-22T10:00:00Z',
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    const view1 = render(<MinhaContaPage />);
    expect(await screen.findByText(/Pedido #801/)).toBeInTheDocument();
    expect(screen.getByText(/Ana Renovada/)).toBeInTheDocument();
    expect(refreshCalls).toBe(1);
    expect(ordersCalls).toBe(2);
    expect(mockReplace).not.toHaveBeenCalled();
    view1.unmount();

    // 2. 401 em orders -> refresh 429 e 500 -> alerta sem redirect
    refreshCalls = 0;
    fetchMock.mockImplementation(async (url, opts = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth') && opts.method === 'POST') {
        refreshCalls += 1;
        if (refreshCalls === 1) {
          return { ok: false, status: 429, json: async () => ({ message: 'Aguarde antes de renovar.' }) };
        }
        return { ok: false, status: 500, json: async () => ({ message: 'Erro interno SQL' }) };
      }
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({ authenticated: true, customer: { id: 10, name: 'Ana', email: 'ana@exemplo.com' } }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return { ok: false, status: 401, json: async () => ({}) };
      }
      return { ok: true, json: async () => ({}) };
    });

    const view2 = render(<MinhaContaPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Aguarde antes de renovar.');
    expect(mockReplace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Atualizar status/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Não foi possível renovar sua sessão. Tente novamente em instantes.'
      );
    });
    expect(screen.getByRole('alert')).not.toHaveTextContent('Erro interno SQL');
    view2.unmount();

    // 3. 401 em orders -> refresh 401 -> redireciona
    fetchMock.mockImplementation(async (url, opts = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth') && opts.method === 'POST') {
        return { ok: false, status: 401, json: async () => ({ authenticated: false }) };
      }
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({ authenticated: true, customer: { id: 10, name: 'Ana', email: 'ana@exemplo.com' } }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return { ok: false, status: 401, json: async () => ({}) };
      }
      return { ok: true, json: async () => ({}) };
    });
    const view3 = render(<MinhaContaPage />);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/entrar?next=/minha-conta'));
    view3.unmount();
    mockReplace.mockClear();

    // 4. Retry após refresh também 401 -> sem loop, redireciona
    ordersCalls = 0;
    refreshCalls = 0;
    fetchMock.mockImplementation(async (url, opts = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth') && opts.method === 'POST') {
        refreshCalls += 1;
        return { ok: true, status: 200, json: async () => ({ authenticated: true }) };
      }
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({ authenticated: true, customer: { id: 10, name: 'Ana', email: 'ana@exemplo.com' } }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        ordersCalls += 1;
        return { ok: false, status: 401, json: async () => ({}) };
      }
      return { ok: true, json: async () => ({}) };
    });
    const view4 = render(<MinhaContaPage />);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/entrar?next=/minha-conta'));
    expect(refreshCalls).toBe(1);
    expect(ordersCalls).toBe(2);
    view4.unmount();

    // 5. Orders retornando 429 exibe mensagem do servidor
    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({ authenticated: true, customer: { id: 10, name: 'Ana', email: 'ana@exemplo.com' } }),
        };
      }
      if (urlStr.includes('/api/customer/orders')) {
        return { ok: false, status: 429, json: async () => ({ message: 'Limite de consultas atingido.' }) };
      }
      return { ok: true, json: async () => ({}) };
    });
    render(<MinhaContaPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Limite de consultas atingido.');
  });

  it('B5: handleLogout trata falha HTTP/rede sem redirecionar e evita clique duplo enquanto envia', async () => {
    let resolveLogout;
    fetchMock.mockImplementation(async (url, opts = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth') && opts.method === 'POST') {
        return new Promise((resolve) => {
          resolveLogout = resolve;
        });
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
    await screen.findByText(/Você ainda não possui compras internas registradas/i);

    const logoutButton = screen.getByRole('button', { name: /Sair da conta/i });
    fireEvent.click(logoutButton);
    fireEvent.click(logoutButton);

    const postCallsDuringFlight = fetchMock.mock.calls.filter(
      ([u, o]) => String(u).includes('/api/customer/auth') && o?.method === 'POST'
    );
    expect(postCallsDuringFlight).toHaveLength(1);

    // 1. Falha HTTP 500 -> alerta amigável e NÃO redireciona
    resolveLogout({ ok: false, status: 500, json: async () => ({ message: 'Erro interno SQL' }) });
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível encerrar a sessão. Tente novamente.');
    });
    expect(mockPush).not.toHaveBeenCalled();

    // 2. Falha HTTP 429 -> usa mensagem amigável do servidor
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ message: 'Muitas tentativas ao sair.' }),
    });
    fireEvent.click(logoutButton);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Muitas tentativas ao sair.');
    });
    expect(mockPush).not.toHaveBeenCalled();

    // 3. Falha de rede -> alerta de conexão e NÃO redireciona
    fetchMock.mockRejectedValueOnce(new Error('network error'));
    fireEvent.click(logoutButton);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Sem conexão ao encerrar a sessão. Tente novamente.');
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('REC-MP-05/REQ-MP-10: exibe bloco 3DS em pending_challenge com URL HTTPS segura e oculta URL não-HTTPS', async () => {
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
                id: 81,
                product_name: 'Terço 3DS Seguro',
                quantity: 1,
                total_amount: 120,
                formatted_total_amount: 'R$ 120,00',
                payment_method: 'credit_card',
                payment_status: 'in_process',
                order_status: 'awaiting_payment',
                created_at: '2026-12-26T10:00:00Z',
                payment_payload: {
                  status_detail: 'pending_challenge',
                  three_ds_url: 'https://acs.banco.exemplo.com/challenge?id=81',
                },
              },
              {
                id: 82,
                product_name: 'Terço 3DS Inseguro',
                quantity: 1,
                total_amount: 120,
                formatted_total_amount: 'R$ 120,00',
                payment_method: 'credit_card',
                payment_status: 'in_process',
                order_status: 'awaiting_payment',
                created_at: '2026-12-26T10:05:00Z',
                payment_payload: {
                  status_detail: 'pending_challenge',
                  three_ds_url: 'javascript:alert(1)',
                },
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<MinhaContaPage />);

    expect(await screen.findByText('Pedido #81')).toBeInTheDocument();
    expect(screen.getAllByText(/Verificação de Segurança 3DS pendente:/i)).toHaveLength(2);
    const links = screen.getAllByRole('link', { name: /Concluir verificação 3DS/i });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', 'https://acs.banco.exemplo.com/challenge?id=81');
  });
});
