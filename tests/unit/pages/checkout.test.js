import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, waitFor, fireEvent, act, within } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import '../../mocks/next-setup.js';
import { useRouter } from 'next/router';
import { mockGlobalFetch, suppressConsoleError } from '../../helpers/index.js';
import CheckoutPage from '../../../pages/checkout/[id].js';

describe('Página de Checkout do Visitante (pages/checkout/[id].js)', () => {
  let fetchMock;
  let consoleErrorSpy;
  const mockPush = jest.fn();
  const mockReplace = jest.fn();
  const originalMpPublicKey = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY;
  const originalDebitFlag = process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD;
  const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

  const defaultCustomer = {
    id: 10,
    name: 'Ana Silva',
    email: 'ana@exemplo.com',
    default_address: {
      cep: '01001000',
      street: 'Praça da Sé',
      number: '100',
      neighborhood: 'Sé',
      city: 'São Paulo',
      state: 'SP',
    },
  };

  const defaultProduct = {
    id: 5,
    name: 'Terço de Madeira',
    price: 49.9,
    stock: 10,
    shipping_type: 'free',
    shipping_cost: 0,
    formatted_price: 'R$ 49,90',
  };

  function setupCheckoutFetch({
    customer = defaultCustomer,
    product = defaultProduct,
    checkoutGetResponse = null,
    onPost = null,
    onOrderStatus = null,
    onAuthPost = null,
  } = {}) {
    fetchMock.mockImplementation(async (url, options = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        if (options.method === 'POST') {
          if (onAuthPost) {
            return onAuthPost(JSON.parse(options.body || '{}'), options);
          }
          return {
            ok: true,
            json: async () => ({ authenticated: true, customer }),
          };
        }
        return {
          ok: true,
          json: async () => ({ authenticated: true, customer }),
        };
      }
      if (urlStr.includes('/api/checkout?productId=')) {
        if (checkoutGetResponse) {
          return checkoutGetResponse;
        }
        return {
          ok: true,
          json: async () => ({ product }),
        };
      }
      if (urlStr.endsWith('/api/checkout') && options.method === 'POST' && onPost) {
        return onPost(JSON.parse(options.body), options);
      }
      if (urlStr.includes('/api/customer/orders') && onOrderStatus) {
        return onOrderStatus(urlStr, options);
      }
      return { ok: true, json: async () => ({}) };
    });
  }

  function fillCardFields({
    doc = '19119119100',
    holder = 'APRO',
    number = '5031433225206379',
    expiry = '1130',
    cvv = '123',
  } = {}) {
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: doc },
    });
    fireEvent.change(screen.getByLabelText(/Nome impresso no cartão/i), {
      target: { value: holder },
    });
    fireEvent.change(screen.getByLabelText(/Número do cartão/i), {
      target: { value: number },
    });
    fireEvent.change(screen.getByLabelText(/Validade \(MM\/AA\)/i), {
      target: { value: expiry },
    });
    fireEvent.change(screen.getByLabelText(/CVV/i), {
      target: { value: cvv },
    });
  }

  beforeEach(() => {
    fetchMock = mockGlobalFetch();
    consoleErrorSpy = suppressConsoleError();
    useRouter.mockReturnValue({
      query: { id: '5' },
      isReady: true,
      pathname: '/checkout/[id]',
      asPath: '/checkout/5',
      push: mockPush,
      replace: mockReplace,
    });
  });

  afterEach(() => {
    if (originalMpPublicKey === undefined) delete process.env.NEXT_PUBLIC_MP_PUBLIC_KEY;
    else process.env.NEXT_PUBLIC_MP_PUBLIC_KEY = originalMpPublicKey;
    if (originalDebitFlag === undefined) delete process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD;
    else process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = originalDebitFlag;
    delete window.MercadoPago;
    delete window.MP_DEVICE_SESSION_ID;
    document.querySelectorAll('script[data-mp-sdk="v2"], script[data-mp-security="v2"]').forEach((el) => el.remove());
    if (originalClipboardDescriptor) {
      Object.defineProperty(navigator, 'clipboard', originalClipboardDescriptor);
    } else {
      delete navigator.clipboard;
    }
    jest.useRealTimers();
    fetchMock?.mockRestore();
    consoleErrorSpy?.mockRestore();
  });

  it('redireciona para /entrar com next=/checkout/5 se visitante não logado', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ authenticated: false, customer: null }),
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/entrar?next=%2Fcheckout%2F5');
    });
  });

  it('renderiza o formulário de entrega e resumo do pedido quando autenticado', async () => {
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
      if (urlStr.includes('/api/checkout?productId=5')) {
        return {
          ok: true,
          json: async () => ({
            product: {
              id: 5,
              name: 'Terço de Madeira',
              price: 49.9,
              stock: 10,
              shipping_type: 'free',
              shipping_cost: 0,
              formatted_price: 'R$ 49,90',
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /1\. Endereço de Entrega/ })).toBeInTheDocument();
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Confirmar e Pagar' })).toBeInTheDocument();
    });

    expect(consoleErrorSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('React expects the `children` prop of <title> tags to be a string')
    );
  });

  it('finaliza compra com cartão em http://localhost mesmo quando SDK v2 rejeita createCardToken por SSL com chave APP_USR-', async () => {
    process.env.NEXT_PUBLIC_MP_PUBLIC_KEY = 'APP_USR-sandbox-test-key-123';

    const mockGetPaymentMethods = jest.fn().mockResolvedValue({
      results: [{ id: 'master', name: 'Mastercard', payment_type_id: 'credit_card', issuer: { id: 24 } }],
    });
    const mockGetInstallments = jest.fn().mockResolvedValue([
      { payer_costs: [{ installments: 1, recommended_message: '1x de R$ 49,90 sem juros' }] },
    ]);
    const mockCreateCardToken = jest
      .fn()
      .mockRejectedValue(
        'MercadoPago.js - Your payment cannot be processed because the website contains credit card data and is not using a secure connection.SSL certificate is required to operate.'
      );

    window.MercadoPago = jest.fn().mockImplementation(() => ({
      getPaymentMethods: mockGetPaymentMethods,
      getInstallments: mockGetInstallments,
      createCardToken: mockCreateCardToken,
    }));

    let checkoutPostPayload = null;
    fetchMock.mockImplementation(async (url, options = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: {
              id: 10,
              name: 'Ana Silva',
              email: 'ana@exemplo.com',
              default_address: {
                cep: '01001000',
                street: 'Praça da Sé',
                number: '100',
                neighborhood: 'Sé',
                city: 'São Paulo',
                state: 'SP',
              },
            },
          }),
        };
      }
      if (urlStr.includes('/api/checkout?productId=5')) {
        return {
          ok: true,
          json: async () => ({
            product: {
              id: 5,
              name: 'Terço de Madeira',
              price: 49.9,
              stock: 10,
              shipping_type: 'free',
              shipping_cost: 0,
              formatted_price: 'R$ 49,90',
            },
          }),
        };
      }
      if (urlStr.includes('https://api.mercadopago.com/v1/card_tokens')) {
        return {
          ok: true,
          status: 201,
          json: async () => ({ id: 'mp_fallback_token_abc123' }),
        };
      }
      if (urlStr.endsWith('/api/checkout') && options.method === 'POST') {
        checkoutPostPayload = JSON.parse(options.body);
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 99,
              product_name: 'Terço de Madeira',
              quantity: 1,
              total_amount: '49.90',
              payment_method: 'credit_card',
              payment_status: 'approved',
              mp_status_detail: 'accredited',
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.change(screen.getByLabelText(/Nome impresso no cartão/i), {
      target: { value: 'APRO' },
    });
    fireEvent.change(screen.getByLabelText(/Número do cartão/i), {
      target: { value: '5031433225206379' },
    });
    fireEvent.change(screen.getByLabelText(/Validade \(MM\/AA\)/i), {
      target: { value: '1130' },
    });
    fireEvent.change(screen.getByLabelText(/CVV/i), {
      target: { value: '123' },
    });

    await waitFor(() => {
      expect(mockGetPaymentMethods).toHaveBeenCalledWith({ bin: '503143' });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(checkoutPostPayload).not.toBeNull();
    });

    expect(window.MercadoPago).toHaveBeenCalledTimes(1);
    expect(window.MercadoPago).toHaveBeenCalledWith('APP_USR-sandbox-test-key-123', {
      locale: 'pt-BR',
    });
    expect(checkoutPostPayload.paymentDetails.token).toBe('mp_fallback_token_abc123');
    expect(checkoutPostPayload.paymentDetails.paymentMethodId).toBe('master');
    const postCall = fetchMock.mock.calls.find(([url, opts]) => String(url).endsWith('/api/checkout') && opts?.method === 'POST');
    expect(postCall[1].headers['X-Idempotency-Key']).toMatch(/^chk_/);
  });

  it('bloqueia fallback direto /v1/card_tokens quando NODE_ENV=production e limpa dados do cartão ao trocar meio de pagamento', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    process.env.NEXT_PUBLIC_MP_PUBLIC_KEY = 'APP_USR-prod-key';

    const mockCreateCardToken = jest
      .fn()
      .mockRejectedValue('MercadoPago.js - SSL certificate is required');
    window.MercadoPago = jest.fn().mockImplementation(() => ({
      getPaymentMethods: jest.fn().mockResolvedValue({
        results: [{ id: 'visa', name: 'Visa', payment_type_id: 'credit_card', issuer: { id: 1 } }],
      }),
      getInstallments: jest.fn().mockResolvedValue([]),
      createCardToken: mockCreateCardToken,
    }));

    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: {
              id: 10,
              name: 'Ana Silva',
              email: 'ana@exemplo.com',
              default_address: {
                cep: '01001000',
                street: 'Praça da Sé',
                number: '100',
                neighborhood: 'Sé',
                city: 'São Paulo',
                state: 'SP',
              },
            },
          }),
        };
      }
      if (urlStr.includes('/api/checkout?productId=5')) {
        return {
          ok: true,
          json: async () => ({
            product: {
              id: 5,
              name: 'Terço de Madeira',
              price: 49.9,
              stock: 10,
              shipping_type: 'free',
              shipping_cost: 0,
              formatted_price: 'R$ 49,90',
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    try {
      render(<CheckoutPage />);

      await waitFor(() => {
        expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
      fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
        target: { value: '19119119100' },
      });
      fireEvent.change(screen.getByLabelText(/Nome impresso no cartão/i), {
        target: { value: 'APRO' },
      });
      fireEvent.change(screen.getByLabelText(/Número do cartão/i), {
        target: { value: '5031433225206379' },
      });
      fireEvent.change(screen.getByLabelText(/Validade \(MM\/AA\)/i), {
        target: { value: '1130' },
      });
      fireEvent.change(screen.getByLabelText(/CVV/i), {
        target: { value: '123' },
      });

      fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/SSL|HTTPS/i);
      });
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).includes('/v1/card_tokens'))
      ).toBe(false);

      // Troca para PIX e volta para cartão -> número, validade e CVV foram limpos
      fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
      fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
      expect(screen.getByLabelText(/Número do cartão/i)).toHaveValue('');
      expect(screen.getByLabelText(/Validade \(MM\/AA\)/i)).toHaveValue('');
      expect(screen.getByLabelText(/CVV/i)).toHaveValue('');
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it('bloqueia pagamento com cartão quando valor total do pedido é inferior ao mínimo de R$ 0,50 (ex.: R$ 0,01)', async () => {
    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: {
              id: 10,
              name: 'Ana Silva',
              email: 'ana@exemplo.com',
              default_address: {
                cep: '01001000',
                street: 'Praça da Sé',
                number: '100',
                neighborhood: 'Sé',
                city: 'São Paulo',
                state: 'SP',
              },
            },
          }),
        };
      }
      if (urlStr.includes('/api/checkout?productId=5')) {
        return {
          ok: true,
          json: async () => ({
            product: {
              id: 5,
              name: 'Livro Teste',
              price: 0.01,
              stock: 50,
              shipping_type: 'free',
              shipping_cost: 0,
              formatted_price: 'R$ 0,01',
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Livro Teste')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.change(screen.getByLabelText(/Nome impresso no cartão/i), {
      target: { value: 'APRO' },
    });
    fireEvent.change(screen.getByLabelText(/Número do cartão/i), {
      target: { value: '5031433225206379' },
    });
    fireEvent.change(screen.getByLabelText(/Validade \(MM\/AA\)/i), {
      target: { value: '1130' },
    });
    fireEvent.change(screen.getByLabelText(/CVV/i), {
      target: { value: '123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(
        screen.getByText(/inferior ao mínimo exigido pelo Mercado Pago para Cartão de Crédito/i)
      ).toBeInTheDocument();
    });
  });

  it('exibe botão "Verificar pagamento agora" no PIX pendente e atualiza para confirmado ao consultar /api/customer/orders?orderId=20', async () => {
    fetchMock.mockImplementation(async (url, options = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: {
              id: 1,
              name: 'Gustavo',
              email: 'gustavo@exemplo.com',
              default_address: {
                cep: '01001000',
                street: 'Praça da Sé',
                number: '100',
                neighborhood: 'Sé',
                city: 'São Paulo',
                state: 'SP',
              },
            },
          }),
        };
      }
      if (urlStr.includes('/api/checkout?productId=5')) {
        return {
          ok: true,
          json: async () => ({
            product: {
              id: 5,
              name: 'Livro Teste',
              price: 0.01,
              stock: 50,
              shipping_type: 'free',
              shipping_cost: 0,
              formatted_price: 'R$ 0,01',
            },
          }),
        };
      }
      if (urlStr.endsWith('/api/checkout') && options.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 20,
              product_name: 'Livro Teste',
              quantity: 1,
              total_amount: 0.01,
              formatted_total_amount: 'R$ 0,01',
              payment_method: 'pix',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
              payment_payload: {
                qr_code: '000201010212PIXTESTE20',
                status_detail: 'waiting_transfer',
              },
            },
          }),
        };
      }
      if (urlStr.includes('/api/customer/orders?orderId=20')) {
        return {
          ok: true,
          json: async () => ({
            order: {
              id: 20,
              product_name: 'Livro Teste',
              quantity: 1,
              total_amount: 0.01,
              formatted_total_amount: 'R$ 0,01',
              payment_method: 'pix',
              payment_status: 'approved',
              order_status: 'paid',
              payment_payload: {
                qr_code: '000201010212PIXTESTE20',
                status_detail: 'accredited',
                mp_order_status: 'processed',
              },
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Livro Teste')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Verificar pagamento agora/i })).toBeInTheDocument();
    });

    expect(screen.getByText('000201010212PIXTESTE20')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Verificar pagamento agora/i }));

    await waitFor(() => {
      expect(screen.getByText('Pedido #20 confirmado e pago!')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/customer/orders?orderId=20&force=1');
    expect(
      screen.queryByRole('button', { name: /Verificar pagamento agora/i })
    ).not.toBeInTheDocument();
  });

  it('normaliza link /staging/payments/ para /sandbox/payments/ no boleto pendente exibido após finalizar compra', async () => {
    const stagingTicketUrl =
      'https://www.mercadopago.com.br/staging/payments/189650364540/ticket?caller_id=3845624858&payment_method_id=bolbradesco&payment_id=189650364540&payment_method_reference_id=6010877038&hash=57246646-0bce-4389-89c6-5fc7b9542f44';
    const expectedSandboxTicketUrl =
      'https://www.mercadopago.com.br/sandbox/payments/189650364540/ticket?caller_id=3845624858&payment_method_id=bolbradesco&payment_id=189650364540&payment_method_reference_id=6010877038&hash=57246646-0bce-4389-89c6-5fc7b9542f44';

    fetchMock.mockImplementation(async (url, options = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: {
              id: 1,
              name: 'Gustavo',
              email: 'gustavo@exemplo.com',
              default_address: {
                cep: '01001000',
                street: 'Praça da Sé',
                number: '100',
                neighborhood: 'Sé',
                city: 'São Paulo',
                state: 'SP',
              },
            },
          }),
        };
      }
      if (urlStr.includes('/api/checkout?productId=5')) {
        return {
          ok: true,
          json: async () => ({
            product: {
              id: 5,
              name: 'Livro Teste',
              price: 4,
              stock: 50,
              shipping_type: 'free',
              shipping_cost: 0,
              formatted_price: 'R$ 4,00',
            },
          }),
        };
      }
      if (urlStr.endsWith('/api/checkout') && options.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 21,
              product_name: 'Livro Teste',
              quantity: 1,
              total_amount: 4,
              formatted_total_amount: 'R$ 4,00',
              payment_method: 'ticket',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
              payment_payload: {
                ticket_url: stagingTicketUrl,
                digitable_line: '23793380296060108770738006333306316330000000400',
                barcode_content: '23793163300000004003380260601087703800633330',
              },
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Livro Teste')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /Boleto/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      const boletoLink = screen.getByRole('link', { name: /Abrir boleto para pagamento/i });
      expect(boletoLink).toHaveAttribute('href', expectedSandboxTicketUrl);
    });
  });

  it('oculta Cartão de débito quando NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD=false e exibe dica informativa quando habilitado e selecionado', async () => {
    const setupBasicFetch = () => {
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
        if (urlStr.includes('/api/checkout?productId=5')) {
          return {
            ok: true,
            json: async () => ({
              product: {
                id: 5,
                name: 'Terço de Madeira',
                price: 49.9,
                stock: 10,
                shipping_type: 'free',
                shipping_cost: 0,
                formatted_price: 'R$ 49,90',
              },
            }),
          };
        }
        return { ok: true, json: async () => ({}) };
      });
    };

    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'false';
    setupBasicFetch();
    const { unmount } = render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });
    expect(screen.queryByRole('radio', { name: /Cartão de débito/i })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Cartão de crédito/i })).toBeInTheDocument();
    unmount();

    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'true';
    setupBasicFetch();
    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByRole('radio', { name: /Cartão de débito/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de débito/i }));
    expect(screen.getByText(/depende de habilitação comercial do emissor/i)).toBeInTheDocument();
    expect(screen.getByText(/Elo e débito virtual Caixa/i)).toBeInTheDocument();
  });

  it('exibe alerta transitório em HTTP 429 ou 500 de GET /api/customer/auth sem redirecionar para /entrar', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ message: 'Muitas consultas em sequência. Aguarde um instante.' }),
    });

    const { unmount } = render(<CheckoutPage />);

    const rateAlert = await screen.findByRole('alert');
    expect(rateAlert).toHaveTextContent('Muitas consultas em sequência. Aguarde um instante.');
    expect(mockReplace).not.toHaveBeenCalled();
    unmount();

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 503,
      json: async () => {
        throw new Error('invalid json');
      },
    });

    render(<CheckoutPage />);

    const serverAlert = await screen.findByRole('alert');
    expect(serverAlert).toHaveTextContent(
      'Não foi possível verificar sua sessão no momento. Tente novamente em instantes.'
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('exibe alertas de erro ao falhar GET /api/checkout ou ocorrer erro de rede no carregamento inicial', async () => {
    setupCheckoutFetch({
      checkoutGetResponse: {
        ok: false,
        status: 404,
        json: async () => ({ message: 'Produto esgotado.' }),
      },
    });

    const { unmount } = render(<CheckoutPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Produto esgotado.');
    expect(screen.getByRole('link', { name: /Voltar para a vitrine/i })).toHaveAttribute('href', '/');
    unmount();

    setupCheckoutFetch({
      checkoutGetResponse: {
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('invalid json');
        },
      },
    });
    const { unmount: unmountFallback } = render(<CheckoutPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Produto indisponível para compra direta.'
    );
    unmountFallback();

    fetchMock.mockRejectedValueOnce(new Error('network down'));
    render(<CheckoutPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Erro de conexão ao carregar o checkout.'
    );
  });

  it('preenche endereço manual com frete fixo, calcula frete variável por quantidade e permite ajustar mínimo do meio de pagamento', async () => {
    let submittedBody = null;
    setupCheckoutFetch({
      customer: { id: 10, name: 'Ana Silva', email: 'ana@exemplo.com' },
      product: { ...defaultProduct, shipping_type: 'fixed', shipping_cost: 15 },
      onPost: async (body) => {
        submittedBody = body;
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 77,
              product_name: 'Terço de Madeira',
              quantity: 1,
              formatted_total_amount: 'R$ 64,90',
              payment_method: 'pix',
              payment_status: 'approved',
              order_status: 'paid',
            },
          }),
        };
      },
    });

    const { unmount } = render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();
    expect(screen.getByText('R$ 15,00')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^CEP$/i), { target: { value: '01310-100' } });
    fireEvent.change(screen.getByLabelText(/Estado \(UF\)/i), { target: { value: 'sp' } });
    fireEvent.change(screen.getByLabelText(/Rua \/ Logradouro/i), { target: { value: 'Av. Paulista' } });
    fireEvent.change(screen.getByLabelText(/^Número$/i), { target: { value: '1500' } });
    fireEvent.change(screen.getByLabelText(/Complemento/i), { target: { value: 'Sala 4' } });
    fireEvent.change(screen.getByLabelText(/^Bairro$/i), { target: { value: 'Bela Vista' } });
    fireEvent.change(screen.getByLabelText(/^Cidade$/i), { target: { value: 'São Paulo' } });
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(submittedBody).not.toBeNull();
    });
    expect(submittedBody.deliveryAddress).toEqual({
      cep: '01310-100',
      street: 'Av. Paulista',
      number: '1500',
      complement: 'Sala 4',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
    });
    unmount();

    // Frete calculado varia com quantidade e botão de ajuste mínimo eleva quantidade para R$ 0,50
    setupCheckoutFetch({
      product: {
        id: 6,
        name: 'Selo Católico',
        price: 0.01,
        stock: 100,
        shipping_type: 'calculated',
        shipping_cost: 0,
        formatted_price: 'R$ 0,01',
      },
    });
    const { unmount: unmountCalc } = render(<CheckoutPage />);
    expect(await screen.findByText('Selo Católico')).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*19,90/)).toBeInTheDocument();

    const qtyInput = screen.getByLabelText(/Quantidade \(Disponível: 100\)/i);
    fireEvent.change(qtyInput, { target: { value: '2' } });
    expect(screen.getByText(/R\$\s*24,40/)).toBeInTheDocument();
    fireEvent.change(qtyInput, { target: { value: '' } });
    expect(qtyInput).toHaveValue(1);
    unmountCalc();

    setupCheckoutFetch({
      product: {
        id: 7,
        name: 'Cartão Santo',
        price: 0.01,
        stock: 100,
        shipping_type: 'free',
        shipping_cost: 0,
        formatted_price: 'R$ 0,01',
      },
    });
    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'true';
    render(<CheckoutPage />);
    expect(await screen.findByText('Cartão Santo')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('radio', { name: /Boleto/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(
      screen.getByText(/inferior ao mínimo exigido pelo Mercado Pago para Boleto Bancário/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Cartão de débito/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(
      screen.getByText(/inferior ao mínimo exigido pelo Mercado Pago para Cartão de Débito/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ajustar quantidade para 50 un\./i }));
    expect(screen.getByLabelText(/Quantidade \(Disponível: 100\)/i)).toHaveValue(50);
  });

  it('valida endereço, CPF/CNPJ, nome, número, validade (MM/AA) e CVV antes de enviar', async () => {
    setupCheckoutFetch({
      customer: { id: 10, name: 'Ana Silva', email: 'ana@exemplo.com' },
    });

    render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: 'Confirmar e Pagar' });

    // Endereço incompleto
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Preencha todos os campos obrigatórios/i);

    fireEvent.change(screen.getByLabelText(/^CEP$/i), { target: { value: '01001000' } });
    fireEvent.change(screen.getByLabelText(/Estado \(UF\)/i), { target: { value: 'SP' } });
    fireEvent.change(screen.getByLabelText(/Rua \/ Logradouro/i), { target: { value: 'Praça da Sé' } });
    fireEvent.change(screen.getByLabelText(/^Número$/i), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText(/^Bairro$/i), { target: { value: 'Sé' } });
    fireEvent.change(screen.getByLabelText(/^Cidade$/i), { target: { value: 'São Paulo' } });

    // CPF inválido
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '12345678900' },
    });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Informe um CPF.*ou CNPJ.*válido/i);

    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));

    // Nome ausente
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Informe o nome impresso no cartão/i);

    // Número curto
    fillCardFields({ holder: 'APRO', number: '4111', expiry: '1130', cvv: '123' });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Número do cartão inválido/i);

    // Mês inválido e ano passado
    fillCardFields({ number: '5031433225206379', expiry: '1330', cvv: '123' });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Validade do cartão inválida/i);

    fillCardFields({ number: '5031433225206379', expiry: '0120', cvv: '123' });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Validade do cartão inválida/i);

    // Validade com mês anterior do ano atual (determinístico independente da data do host)
    const yearSpy = jest.spyOn(Date.prototype, 'getFullYear').mockReturnValue(2026);
    const monthSpy = jest.spyOn(Date.prototype, 'getMonth').mockReturnValue(5);
    try {
      fillCardFields({
        number: '5031433225206379',
        expiry: '0526',
        cvv: '123',
      });
      fireEvent.click(submitBtn);
      expect(screen.getByRole('alert')).toHaveTextContent(/Validade do cartão inválida/i);
    } finally {
      yearSpy.mockRestore();
      monthSpy.mockRestore();
    }

    // CVV curto com validade válida
    fillCardFields({ number: '5031433225206379', expiry: '1130', cvv: '12' });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Código de segurança \(CVV\) inválido/i);
  });

  it('usa fallback local sem NEXT_PUBLIC_MP_PUBLIC_KEY em crédito (parcelas) e débito', async () => {
    delete process.env.NEXT_PUBLIC_MP_PUBLIC_KEY;
    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'true';

    const payloads = [];
    const attemptKeys = [];
    setupCheckoutFetch({
      onPost: async (body, options) => {
        payloads.push(body);
        attemptKeys.push(options?.headers?.['X-Idempotency-Key']);
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 80 + payloads.length,
              product_name: 'Terço de Madeira',
              quantity: 1,
              formatted_total_amount: 'R$ 49,90',
              payment_method: body.paymentMethod,
              payment_status: 'rejected',
              order_status: 'cancelled',
            },
          }),
        };
      },
    });

    render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
    fillCardFields();
    fireEvent.change(screen.getByLabelText(/Parcelas/i), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(payloads).toHaveLength(1);
    });
    expect(payloads[0].paymentDetails).toMatchObject({
      paymentMethodId: 'visa',
      installments: 2,
      lastFourDigits: '6379',
    });

    // Clica em tentar outro meio e testa débito sem chave pública
    fireEvent.click(screen.getByRole('button', { name: /Tentar outro meio de pagamento/i }));
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de débito/i }));
    expect(screen.getByLabelText(/Número do cartão/i)).toHaveValue('');
    expect(screen.getByLabelText(/Validade \(MM\/AA\)/i)).toHaveValue('');
    expect(screen.getByLabelText(/CVV/i)).toHaveValue('');
    fillCardFields();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(payloads).toHaveLength(2);
    });
    expect(attemptKeys).toHaveLength(2);
    expect(attemptKeys[0]).not.toBe(attemptKeys[1]);
    expect(payloads[1].paymentDetails).toMatchObject({
      paymentMethodId: 'debelo',
      installments: 1,
      lastFourDigits: '6379',
    });
  });

  it('detecta BIN pré-pago em débito (typeMismatch), trata erros do SDK/API e renova chave após HTTP 4xx', async () => {
    process.env.NEXT_PUBLIC_MP_PUBLIC_KEY = 'APP_USR-sandbox-test-key-123';
    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'true';

    const mockGetPaymentMethods = jest.fn().mockImplementation(async ({ bin }) => {
      if (bin === '400000') {
        return { results: [] };
      }
      if (bin === '511111') {
        return {
          results: [{ id: 'master', name: 'Mastercard', payment_type_id: 'credit_card', issuer: { id: 24 } }],
        };
      }
      return {
        results: [{ id: 'elo', name: 'Elo', payment_type_id: 'prepaid_card', issuer: { id: 99 } }],
      };
    });
    const mockCreateCardToken = jest
      .fn()
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce([{ code: '324' }])
      .mockRejectedValueOnce({ cause: [{ code: '205' }] })
      .mockRejectedValueOnce(new Error('Erro inesperado no SDK'))
      .mockRejectedValueOnce('MercadoPago.js - SSL certificate is required');

    window.MercadoPago = jest.fn().mockImplementation(() => ({
      getPaymentMethods: mockGetPaymentMethods,
      getInstallments: jest.fn().mockRejectedValue(new Error('installments fail')),
      createCardToken: mockCreateCardToken,
    }));

    const postKeys = [];
    let postAttempt = 0;
    fetchMock.mockImplementation(async (url, options = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return { ok: true, json: async () => ({ authenticated: true, customer: defaultCustomer }) };
      }
      if (urlStr.includes('/api/checkout?productId=5')) {
        return { ok: true, json: async () => ({ product: defaultProduct }) };
      }
      if (urlStr.includes('https://api.mercadopago.com/v1/card_tokens')) {
        return {
          ok: false,
          status: 400,
          json: async () => ({ cause: [{ code: '224' }] }),
        };
      }
      if (urlStr.endsWith('/api/checkout') && options.method === 'POST') {
        postKeys.push(options.headers['X-Idempotency-Key']);
        postAttempt += 1;
        if (postAttempt === 1) {
          return { ok: false, status: 400, json: async () => ({ message: 'Estoque insuficiente' }) };
        }
        if (postAttempt === 2) {
          return { ok: false, status: 500, json: async () => ({}) };
        }
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 88,
              product_name: 'Terço de Madeira',
              quantity: 1,
              formatted_total_amount: 'R$ 49,90',
              payment_method: 'pix',
              payment_status: 'in_process',
              order_status: 'awaiting_payment',
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();

    // Débito com BIN pré-pago -> exibe typeMismatch
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de débito/i }));
    fillCardFields();
    expect(
      await screen.findByText(/este BIN foi identificado como outra modalidade no Mercado Pago/i)
    ).toBeInTheDocument();

    // Troca para crédito e BIN sem bandeira (400000) -> falha no submit
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
    fillCardFields({ number: '4000003225206379' });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Não foi possível identificar a bandeira do cartão/i
    );

    // Digita BIN válido (511111) e exercita token sem id + erros em sequência do SDK
    fillCardFields({ number: '5111113225206379' });
    await waitFor(() => {
      expect(screen.getByText(/Bandeira identificada:/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Não foi possível gerar o token seguro do cartão/i
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /CPF ou CNPJ do titular recusado pelo Mercado Pago/i
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Número do cartão inválido/i);

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Erro inesperado no SDK/i);

    // Fallback HTTP /v1/card_tokens com cause code 224
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Código de segurança \(CVV\) inválido/i);

    // Testa PIX com 400 (renova chave), 500 (mensagem padrão) e 201 in_process (alertWarning)
    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Estoque insuficiente');

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Não foi possível concluir o pedido/i
    );
    expect(postKeys).toHaveLength(2);
    expect(postKeys[0]).not.toBe(postKeys[1]);

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByText('Pedido #88 em análise')).toBeInTheDocument();
  });

  it('trata falhas ao carregar <script> do SDK Mercado Pago (onerror, onload sem global e script existente)', async () => {
    process.env.NEXT_PUBLIC_MP_PUBLIC_KEY = 'APP_USR-sdk-loader-test';
    delete window.MercadoPago;

    setupCheckoutFetch();
    render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
    fillCardFields();

    // Aguarda script criado pelo detectBinDetails e dispara onerror para liberar mpSdkLoaderPromise
    await waitFor(() => {
      expect(document.querySelector('script[data-mp-sdk="v2"]')).not.toBeNull();
    });
    const initialScript = document.querySelector('script[data-mp-sdk="v2"]');
    await act(async () => {
      initialScript.onerror();
    });
    initialScript.remove();

    // 1) onerror no submit
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    await waitFor(() => {
      expect(document.querySelector('script[data-mp-sdk="v2"]')).not.toBeNull();
    });
    document.querySelector('script[data-mp-sdk="v2"]').onerror();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o SDK do Mercado Pago.'
    );
    document.querySelector('script[data-mp-sdk="v2"]').remove();

    // 2) onload sem window.MercadoPago no submit
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    await waitFor(() => {
      expect(document.querySelector('script[data-mp-sdk="v2"]')).not.toBeNull();
    });
    document.querySelector('script[data-mp-sdk="v2"]').onload();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'SDK do Mercado Pago não inicializou corretamente.'
    );
    document.querySelector('script[data-mp-sdk="v2"]').remove();

    // 3) script já presente no DOM que dispara error
    const preExistingScript = document.createElement('script');
    preExistingScript.dataset.mpSdk = 'v2';
    document.head.appendChild(preExistingScript);

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    preExistingScript.dispatchEvent(new Event('error'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Falha ao carregar o SDK do Mercado Pago.'
    );
  });

  it('copia código PIX/linha digitável do boleto, trata erros de verifyOrderStatus e executa polling automático de 5s', async () => {
    const writeTextMock = jest
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('clipboard blocked'))
      .mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    let verifyCallCount = 0;
    let currentOrderMethod = 'pix';
    setupCheckoutFetch({
      onPost: async () => {
        if (currentOrderMethod === 'ticket') {
          return {
            ok: true,
            status: 201,
            json: async () => ({
              order: {
                id: 91,
                product_name: 'Terço de Madeira',
                quantity: 1,
                formatted_total_amount: 'R$ 49,90',
                payment_method: 'ticket',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                payment_payload: {
                  digitable_line: '23793380296060108770',
                  ticket_url: 'https://www.mercadopago.com.br/staging/payments/91/ticket',
                },
              },
            }),
          };
        }
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 90,
              product_name: 'Terço de Madeira',
              quantity: 1,
              formatted_total_amount: 'R$ 49,90',
              payment_method: 'pix',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
              payment_payload: {
                qr_code: '000201PIX90',
                qr_code_base64: 'AAAABBBB',
                ticket_url: 'https://www.mercadopago.com.br/staging/payments/90/qr',
              },
            },
          }),
        };
      },
      onOrderStatus: async () => {
        verifyCallCount += 1;
        if (verifyCallCount === 1) {
          return {
            ok: true,
            json: async () => ({
              order: {
                id: 90,
                product_name: 'Terço de Madeira',
                quantity: 1,
                formatted_total_amount: 'R$ 49,90',
                payment_method: 'pix',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                payment_payload: { qr_code: '000201PIX90' },
              },
            }),
          };
        }
        if (verifyCallCount === 2) {
          return { ok: false, status: 500, json: async () => ({}) };
        }
        if (verifyCallCount === 3) {
          throw new Error('network error');
        }
        return {
          ok: true,
          json: async () => ({
            order: {
              id: 90,
              product_name: 'Terço de Madeira',
              quantity: 1,
              formatted_total_amount: 'R$ 49,90',
              payment_method: 'pix',
              payment_status: 'approved',
              order_status: 'paid',
            },
          }),
        };
      },
    });

    jest.useFakeTimers({ advanceTimers: true });

    const { unmount } = render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    expect(await screen.findByRole('button', { name: /Copiar código PIX/i })).toBeInTheDocument();
    expect(screen.getByAltText('QR Code PIX para pagamento do pedido')).toHaveAttribute(
      'src',
      'data:image/png;base64,AAAABBBB'
    );
    expect(
      screen.getByRole('link', { name: /Abrir comprovante\/QR no Mercado Pago/i })
    ).toHaveAttribute('href', 'https://www.mercadopago.com.br/sandbox/payments/90/qr');

    // Cópia PIX com timeout de feedback
    fireEvent.click(screen.getByRole('button', { name: /Copiar código PIX/i }));
    expect(await screen.findByText('Código PIX copiado!')).toBeInTheDocument();
    await jest.advanceTimersByTimeAsync(2500);
    expect(screen.getByText('Copiar código PIX')).toBeInTheDocument();

    // Segunda cópia simula falha no clipboard sem erro não tratado
    fireEvent.click(screen.getByRole('button', { name: /Copiar código PIX/i }));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(2);
    });

    // verifyOrderStatus: (1) ainda pending, (2) erro HTTP, (3) erro rede
    const verifyBtn = screen.getByRole('button', { name: /Verificar pagamento agora/i });
    fireEvent.click(verifyBtn);
    expect(
      await screen.findByText(/Pagamento ainda pendente de confirmação no Mercado Pago/i)
    ).toBeInTheDocument();

    fireEvent.click(verifyBtn);
    expect(
      await screen.findByText(/Não foi possível consultar o status agora/i)
    ).toBeInTheDocument();

    fireEvent.click(verifyBtn);
    expect(
      await screen.findByText(/Falha de conexão ao verificar pagamento/i)
    ).toBeInTheDocument();

    // (4) Polling automático após 5000ms aprova o pedido silenciosamente (sem &force=1)
    await jest.advanceTimersByTimeAsync(5000);
    expect(await screen.findByText('Pedido #90 confirmado e pago!')).toBeInTheDocument();
    const silentPollCall = fetchMock.mock.calls.find(
      ([url]) => String(url) === '/api/customer/orders?orderId=90'
    );
    expect(silentPollCall).toBeDefined();
    unmount();

    // Boleto com botão de copiar linha digitável
    currentOrderMethod = 'ticket';
    render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Boleto/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    expect(await screen.findByRole('button', { name: /Copiar linha digitável/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Copiar linha digitável/i }));
    expect(await screen.findByText('Linha copiada!')).toBeInTheDocument();
    await jest.advanceTimersByTimeAsync(2500);
    expect(screen.getByText('Copiar linha digitável')).toBeInTheDocument();
  });

  it('inclui skip-link com destino #main-content, aplica actionLink nos comprovantes MP, usa role="status" no loading e eleva botões >= md com touchButton (DS-08)', async () => {
    let checkoutMethod = 'pix';
    setupCheckoutFetch({
      product: { ...defaultProduct, price: 2.0, formatted_price: 'R$ 2,00' },
      onPost: async () => ({
        ok: true,
        status: 201,
        json: async () => ({
          order: {
            id: checkoutMethod === 'pix' ? 91 : 92,
            product_name: 'Terço de Madeira',
            quantity: 1,
            formatted_total_amount: 'R$ 2,00',
            payment_method: checkoutMethod,
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            payment_payload:
              checkoutMethod === 'pix'
                ? {
                    qr_code: '000201PIX91',
                    ticket_url: 'https://www.mercadopago.com.br/sandbox/payments/91/qr',
                  }
                : {
                    digitable_line: '23793380296060108770738006333306316330000000200',
                    ticket_url: 'https://www.mercadopago.com.br/sandbox/payments/92/ticket',
                  },
          },
        }),
      }),
    });

    const { container, unmount } = render(<CheckoutPage />);
    const loadingText = screen.getByText('Preparando seu checkout seguro...');
    expect(loadingText).toHaveAttribute('role', 'status');
    expect(container.querySelector('a.skip-link[href="#main-content"]')).toBeInTheDocument();
    expect(container.querySelector('main#main-content')).toBeInTheDocument();

    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Boleto/i }));
    const adjustBtn = screen.getByRole('button', { name: /Ajustar quantidade/i });
    expect(adjustBtn).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    const copyPixBtn = await screen.findByRole('button', { name: /Copiar código PIX/i });
    const verifyBtn = screen.getByRole('button', { name: /Verificar pagamento agora/i });
    const pixProofLink = screen.getByRole('link', { name: /Abrir comprovante\/QR no Mercado Pago/i });
    expect(copyPixBtn).toBeInTheDocument();
    expect(verifyBtn).toBeInTheDocument();
    expect(pixProofLink).toHaveAttribute('href', 'https://www.mercadopago.com.br/sandbox/payments/91/qr');
    expect(pixProofLink.querySelector('svg')).not.toBeNull();
    unmount();

    checkoutMethod = 'ticket';
    render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Boleto/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ajustar quantidade/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    const boletoLink = await screen.findByRole('link', { name: /Abrir boleto para pagamento/i });
    expect(boletoLink).toHaveAttribute('href', 'https://www.mercadopago.com.br/sandbox/payments/92/ticket');
    expect(boletoLink.querySelector('svg')).not.toBeNull();

    const checkoutSource = fs.readFileSync(path.join(process.cwd(), 'pages/checkout/[id].js'), 'utf8');
    const customerCss = fs.readFileSync(
      path.join(process.cwd(), 'pages/styles/CustomerPages.module.css'),
      'utf8'
    );
    expect(checkoutSource).not.toMatch(/<Button[\s\S]*?size=["']sm["']/);
    expect(checkoutSource).toContain('className={styles.touchButton}');
    expect(checkoutSource).toContain('className={styles.actionLink}');
    const mpTicketLinks = checkoutSource.match(/<a\b[^>]*normalizeMercadoPagoTicketUrl[^>]*>/g) || [];
    expect(mpTicketLinks).toHaveLength(2);
    for (const anchorTag of mpTicketLinks) {
      expect(anchorTag).toContain('className={styles.actionLink}');
      expect(anchorTag).not.toContain('styles.backLink');
    }
    expect(customerCss).toMatch(/\.actionRow\s+\.actionLink\s*\{[^}]*margin-top:\s*0/);
  });

  it('renova sessão em 401 no submit e repete o checkout uma vez com a mesma X-Idempotency-Key e payload', async () => {
    let checkoutCalls = 0;
    let refreshCalls = 0;
    let firstPayload = null;
    let firstIdempotencyKey = null;

    setupCheckoutFetch({
      onAuthPost: async (body) => {
        refreshCalls += 1;
        expect(body).toEqual({ action: 'refresh' });
        return {
          ok: true,
          status: 200,
          json: async () => ({ authenticated: true, customer: defaultCustomer }),
        };
      },
      onPost: async (payload, options) => {
        checkoutCalls += 1;
        if (checkoutCalls === 1) {
          firstPayload = payload;
          firstIdempotencyKey = options.headers['X-Idempotency-Key'];
          return {
            ok: false,
            status: 401,
            json: async () => ({ message: 'Sessão expirada.' }),
          };
        }
        expect(payload).toEqual(firstPayload);
        expect(options.headers['X-Idempotency-Key']).toBe(firstIdempotencyKey);
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 99,
              product_name: 'Terço de Madeira',
              quantity: 1,
              total_amount: '49.90',
              payment_method: 'pix',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
              payment_payload: { qr_code: 'PIX-REFRESH-OK' },
            },
          }),
        };
      },
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(screen.getByText(/Pedido #99 aguardando pagamento/i)).toBeInTheDocument();
    });

    expect(refreshCalls).toBe(1);
    expect(checkoutCalls).toBe(2);
    expect(firstIdempotencyKey).toMatch(/^chk_/);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('redireciona para login quando refresh falha com 401 após 401 no checkout', async () => {
    let checkoutCalls = 0;
    let refreshCalls = 0;

    setupCheckoutFetch({
      onAuthPost: async () => {
        refreshCalls += 1;
        return {
          ok: false,
          status: 401,
          json: async () => ({ authenticated: false }),
        };
      },
      onPost: async () => {
        checkoutCalls += 1;
        return {
          ok: false,
          status: 401,
          json: async () => ({ message: 'Sessão expirada.' }),
        };
      },
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/entrar?next=%2Fcheckout%2F5');
    });

    expect(refreshCalls).toBe(1);
    expect(checkoutCalls).toBe(1);
  });

  it('exibe erro amigável genérico quando refresh falha com 500 após 401 no checkout (sem usar mensagem crua do servidor) e não repete checkout', async () => {
    let checkoutCalls = 0;
    let refreshCalls = 0;

    setupCheckoutFetch({
      onAuthPost: async () => {
        refreshCalls += 1;
        return {
          ok: false,
          status: 500,
          json: async () => ({ message: 'Falha interna do servidor XYZ' }),
        };
      },
      onPost: async () => {
        checkoutCalls += 1;
        return {
          ok: false,
          status: 401,
          json: async () => ({ message: 'Sessão expirada.' }),
        };
      },
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Não foi possível renovar sua sessão. Tente novamente em instantes.'
      );
    });
    expect(screen.getByRole('alert')).not.toHaveTextContent('Falha interna do servidor XYZ');
    expect(screen.getByRole('alert')).not.toHaveTextContent('Sessão expirada.');

    expect(refreshCalls).toBe(1);
    expect(checkoutCalls).toBe(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('exibe mensagem amigável do servidor quando refresh falha com 429 após 401 no checkout e não repete checkout', async () => {
    let checkoutCalls = 0;
    let refreshCalls = 0;

    setupCheckoutFetch({
      onAuthPost: async () => {
        refreshCalls += 1;
        return {
          ok: false,
          status: 429,
          json: async () => ({ message: 'Muitas tentativas. Aguarde um instante.' }),
        };
      },
      onPost: async () => {
        checkoutCalls += 1;
        return {
          ok: false,
          status: 401,
          json: async () => ({ message: 'Sessão expirada.' }),
        };
      },
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Muitas tentativas. Aguarde um instante.');
    });

    expect(refreshCalls).toBe(1);
    expect(checkoutCalls).toBe(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('não tenta refresh em loop: se retry do checkout também retorna 401, redireciona para login', async () => {
    let checkoutCalls = 0;
    let refreshCalls = 0;

    setupCheckoutFetch({
      onAuthPost: async () => {
        refreshCalls += 1;
        return {
          ok: true,
          status: 200,
          json: async () => ({ authenticated: true, customer: defaultCustomer }),
        };
      },
      onPost: async () => {
        checkoutCalls += 1;
        return {
          ok: false,
          status: 401,
          json: async () => ({ message: 'Sessão expirada.' }),
        };
      },
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/entrar?next=%2Fcheckout%2F5');
    });

    expect(refreshCalls).toBe(1);
    expect(checkoutCalls).toBe(2);
  });

  it('em 409 CHECKOUT_IN_PROGRESS mostra mensagem clara com link para Minha Conta e preserva a X-Idempotency-Key', async () => {
    let checkoutCalls = 0;
    let firstIdempotencyKey = null;

    setupCheckoutFetch({
      onPost: async (_payload, options) => {
        checkoutCalls += 1;
        if (checkoutCalls === 1) {
          firstIdempotencyKey = options.headers['X-Idempotency-Key'];
          return {
            ok: false,
            status: 409,
            json: async () => ({
              code: 'CHECKOUT_IN_PROGRESS',
              message: 'Pedido em processamento; aguarde alguns segundos e consulte Minha Conta.',
            }),
          };
        }
        expect(options.headers['X-Idempotency-Key']).toBe(firstIdempotencyKey);
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 77,
              product_name: 'Terço de Madeira',
              quantity: 1,
              total_amount: '49.90',
              payment_method: 'pix',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
              payment_payload: { qr_code: 'PIX-409-OK' },
            },
          }),
        };
      },
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Pedido em processamento/i);
    });
    expect(within(screen.getByRole('alert')).getByRole('link', { name: /Minha Conta/i })).toHaveAttribute('href', '/minha-conta');
    expect(firstIdempotencyKey).toMatch(/^chk_/);

    // novo submit: não deve rotacionar a chave após 409
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(screen.getByText(/Pedido #77 aguardando pagamento/i)).toBeInTheDocument();
    });
    expect(checkoutCalls).toBe(2);
  });

  it('em 503 pós-gateway mostra orientação para consultar Minha Conta com link e não rotaciona a X-Idempotency-Key', async () => {
    let checkoutCalls = 0;
    let firstIdempotencyKey = null;

    setupCheckoutFetch({
      onPost: async (_payload, options) => {
        checkoutCalls += 1;
        if (checkoutCalls === 1) {
          firstIdempotencyKey = options.headers['X-Idempotency-Key'];
          return {
            ok: false,
            status: 503,
            json: async () => ({
              code: 'CHECKOUT_PERSISTENCE_ERROR',
              message:
                'Seu pagamento foi iniciado no Mercado Pago, mas não conseguimos registrar o pedido. Não repita a compra; consulte "Minha Conta" em instantes ou fale com o suporte.',
            }),
          };
        }
        expect(options.headers['X-Idempotency-Key']).toBe(firstIdempotencyKey);
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 88,
              product_name: 'Terço de Madeira',
              quantity: 1,
              total_amount: '49.90',
              payment_method: 'pix',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
              payment_payload: { qr_code: 'PIX-503-OK' },
            },
          }),
        };
      },
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Seu pagamento foi iniciado no Mercado Pago/i);
    });
    expect(within(screen.getByRole('alert')).getByRole('link', { name: /Minha Conta/i })).toHaveAttribute('href', '/minha-conta');
    expect(firstIdempotencyKey).toMatch(/^chk_/);

    // novo submit: não deve rotacionar a chave após 503
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(screen.getByText(/Pedido #88 aguardando pagamento/i)).toBeInTheDocument();
    });
    expect(checkoutCalls).toBe(2);
  });

  it('injeta security.js v2 do Mercado Pago quando publicKey está definida e propaga MP_DEVICE_SESSION_ID em X-Meli-Session-Id', async () => {
    process.env.NEXT_PUBLIC_MP_PUBLIC_KEY = 'APP_USR-sandbox-sec-key';
    window.MP_DEVICE_SESSION_ID = 'mp_dev_session_987654';
    window.MercadoPago = jest.fn().mockImplementation(() => ({
      getPaymentMethods: jest.fn().mockResolvedValue({ results: [] }),
      getInstallments: jest.fn().mockResolvedValue([]),
      createCardToken: jest.fn(),
    }));

    let capturedHeaders = null;
    let capturedBody = null;
    fetchMock.mockImplementation(async (url, opts = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/customer/auth')) {
        return {
          ok: true,
          json: async () => ({
            authenticated: true,
            customer: {
              id: 8,
              name: 'Maria Souza',
              email: 'maria@exemplo.com',
              default_address: {
                cep: '01310-100',
                street: 'Av Paulista',
                number: '100',
                neighborhood: 'Bela Vista',
                city: 'São Paulo',
                state: 'SP',
              },
            },
          }),
        };
      }
      if (urlStr.endsWith('/api/checkout') && opts.method === 'POST') {
        capturedHeaders = opts.headers;
        capturedBody = JSON.parse(opts.body);
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 89,
              product_name: 'Terço de Madeira',
              quantity: 1,
              total_amount: '49.90',
              payment_method: 'pix',
              payment_status: 'pending',
              order_status: 'awaiting_payment',
              payment_payload: { qr_code: 'PIX-SEC-OK' },
            },
          }),
        };
      }
      if (urlStr.includes('/api/checkout')) {
        return {
          ok: true,
          json: async () => ({
            product: {
              id: 5,
              name: 'Terço de Madeira',
              price: 49.9,
              stock: 10,
              shipping_type: 'free',
              shipping_cost: 0,
              formatted_price: 'R$ 49,90',
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
    });

    const securityScript = document.querySelector('script[data-mp-security="v2"]');
    expect(securityScript).not.toBeNull();
    expect(securityScript.getAttribute('src')).toBe('https://www.mercadopago.com/v2/security.js');
    expect(securityScript.getAttribute('view')).toBe('checkout');

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(capturedBody).not.toBeNull();
    });
    expect(capturedHeaders['X-Meli-Session-Id']).toBe('mp_dev_session_987654');
    expect(capturedBody.paymentDetails.deviceSessionId).toBeUndefined();
  });

  it('B4/B1: aplica tokens autoComplete no endereço e associa hints e erros via aria-describedby e aria-invalid', async () => {
    process.env.NEXT_PUBLIC_MP_PUBLIC_KEY = 'APP_USR-a11y-key';
    window.MercadoPago = jest.fn().mockImplementation(() => ({
      getPaymentMethods: jest.fn().mockResolvedValue({
        results: [{ id: 'visa', name: 'Visa', payment_type_id: 'credit_card', issuer: { id: 1 } }],
      }),
      getInstallments: jest.fn().mockResolvedValue([]),
      createCardToken: jest.fn(),
    }));

    setupCheckoutFetch({
      customer: {
        id: 10,
        name: 'Ana Silva',
        email: 'ana@exemplo.com',
        default_address: null,
      },
    });

    render(<CheckoutPage />);

    const cepInput = await screen.findByLabelText('CEP');
    expect(cepInput).toHaveAttribute('autocomplete', 'postal-code');
    expect(cepInput).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByLabelText('Estado (UF)')).toHaveAttribute('autocomplete', 'address-level1');
    expect(screen.getByLabelText('Rua / Logradouro')).toHaveAttribute('autocomplete', 'address-line1');
    expect(screen.getByLabelText('Número')).not.toHaveAttribute('autocomplete');
    expect(screen.getByLabelText('Complemento (opcional)')).toHaveAttribute('autocomplete', 'address-line2');
    expect(screen.getByLabelText('Bairro')).toHaveAttribute('autocomplete', 'address-level3');
    expect(screen.getByLabelText('Cidade')).toHaveAttribute('autocomplete', 'address-level2');

    const payerDocInput = screen.getByLabelText(/CPF ou CNPJ do titular/i);
    expect(payerDocInput).toHaveAttribute('aria-describedby', 'payer-document-helper');
    expect(document.getElementById('payer-document-helper')).toHaveTextContent(/Obrigatório pelo Mercado Pago/i);

    // Erro de endereço incompleto marca o primeiro campo inválido com aria-invalid + aria-describedby -> checkout-form-error
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    const alertBox = await screen.findByRole('alert');
    expect(alertBox).toHaveAttribute('id', 'checkout-form-error');
    expect(cepInput).toHaveAttribute('aria-invalid', 'true');
    expect(cepInput).toHaveAttribute('aria-describedby', 'checkout-form-error');

    // Preenche endereço completo e testa erro de CPF/CNPJ + BIN no cartão
    fireEvent.change(cepInput, { target: { value: '01001000' } });
    fireEvent.change(screen.getByLabelText('Estado (UF)'), { target: { value: 'SP' } });
    fireEvent.change(screen.getByLabelText('Rua / Logradouro'), { target: { value: 'Praça da Sé' } });
    fireEvent.change(screen.getByLabelText('Número'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('Bairro'), { target: { value: 'Sé' } });
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'São Paulo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await screen.findByRole('alert');
    expect(payerDocInput).toHaveAttribute('aria-invalid', 'true');
    expect(payerDocInput).toHaveAttribute('aria-describedby', 'payer-document-helper checkout-form-error');

    // Cartão: helper BIN associa via aria-describedby + role="status" e validações marcam campos individuais
    fireEvent.change(payerDocInput, { target: { value: '19119119100' } });
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));

    const cardNumberInput = screen.getByLabelText(/Número do cartão/i);
    fireEvent.change(cardNumberInput, { target: { value: '41111111' } });
    const binStatus = await screen.findByRole('status');
    expect(binStatus).toHaveAttribute('id', 'card-number-helper');
    expect(cardNumberInput).toHaveAttribute('aria-describedby', 'card-number-helper');

    // Titular vazio -> marca #card-holder
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    await screen.findByRole('alert');
    expect(screen.getByLabelText(/Nome impresso no cartão/i)).toHaveAttribute('aria-invalid', 'true');

    // Número inválido -> marca #card-number preservando card-number-helper
    fireEvent.change(screen.getByLabelText(/Nome impresso no cartão/i), { target: { value: 'Ana' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    await screen.findByRole('alert');
    expect(cardNumberInput).toHaveAttribute('aria-invalid', 'true');
    expect(cardNumberInput).toHaveAttribute('aria-describedby', 'card-number-helper checkout-form-error');

    // Validade inválida -> marca #card-expiry
    fireEvent.change(cardNumberInput, { target: { value: '4111111111111111' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    await screen.findByRole('alert');
    expect(screen.getByLabelText(/Validade \(MM\/AA\)/i)).toHaveAttribute('aria-invalid', 'true');

    // CVV inválido -> marca #card-cvv
    fireEvent.change(screen.getByLabelText(/Validade \(MM\/AA\)/i), { target: { value: '1230' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    await screen.findByRole('alert');
    expect(screen.getByLabelText(/CVV/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('B3: radiogroup de pagamento implementa roving tabindex e setas/Home/End com foco e limpeza de cartão', async () => {
    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'true';
    setupCheckoutFetch();

    render(<CheckoutPage />);
    await screen.findByText('Terço de Madeira');

    const radiogroup = screen.getByRole('radiogroup', { name: 'Forma de pagamento' });
    const radios = within(radiogroup).getAllByRole('radio');
    expect(radios).toHaveLength(4);
    expect(radios[0]).toHaveAttribute('tabindex', '0');
    expect(radios[1]).toHaveAttribute('tabindex', '-1');
    expect(radios[2]).toHaveAttribute('tabindex', '-1');
    expect(radios[3]).toHaveAttribute('tabindex', '-1');

    radios[0].focus();
    fireEvent.keyDown(radios[0], { key: 'ArrowRight' });
    expect(radios[1]).toHaveAttribute('aria-checked', 'true');
    expect(radios[1]).toHaveAttribute('tabindex', '0');
    expect(radios[1]).toHaveFocus();

    fireEvent.change(screen.getByLabelText(/Número do cartão/i), { target: { value: '5031433225206379' } });
    fireEvent.keyDown(radios[1], { key: 'ArrowDown' });
    expect(radios[2]).toHaveAttribute('aria-checked', 'true');
    expect(radios[2]).toHaveFocus();
    expect(screen.getByLabelText(/Número do cartão/i)).toHaveValue('');

    fireEvent.keyDown(radios[2], { key: 'End' });
    expect(radios[3]).toHaveAttribute('aria-checked', 'true');
    expect(radios[3]).toHaveFocus();

    fireEvent.keyDown(radios[3], { key: 'ArrowUp' });
    expect(radios[2]).toHaveAttribute('aria-checked', 'true');
    expect(radios[2]).toHaveFocus();

    fireEvent.keyDown(radios[2], { key: 'Home' });
    expect(radios[0]).toHaveAttribute('aria-checked', 'true');
    expect(radios[0]).toHaveFocus();

    fireEvent.keyDown(radios[0], { key: 'Tab' });
    expect(radios[0]).toHaveAttribute('aria-checked', 'true');
  });

  it('B7: garante h1 nos estados de loading, erro bloqueante e resumo antes do alerta (com h2 no título do alerta)', async () => {
    let resolveAuth;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveAuth = resolve;
        })
    );

    const { unmount } = render(<CheckoutPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Finalizar Compra' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Preparando seu checkout seguro...');

    await act(async () => {
      resolveAuth({ ok: true, json: async () => ({ authenticated: false }) });
    });
    unmount();

    // Erro bloqueante (sem produto)
    setupCheckoutFetch({
      checkoutGetResponse: {
        ok: false,
        status: 404,
        json: async () => ({ message: 'Produto indisponível no momento.' }),
      },
    });
    const errorView = render(<CheckoutPage />);
    const errorHeading = await screen.findByRole('heading', {
      level: 1,
      name: 'Não foi possível carregar o checkout',
    });
    const errorAlert = screen.getByRole('alert');
    expect(errorHeading.compareDocumentPosition(errorAlert) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    errorView.unmount();

    // Pedido finalizado (PIX / erro): h1 precede o alerta, cujo título usa h2
    setupCheckoutFetch({
      onPost: async () => ({
        ok: true,
        status: 201,
        json: async () => ({
          order: {
            id: 321,
            product_name: 'Terço de Madeira',
            quantity: 1,
            formatted_total_amount: 'R$ 49,90',
            payment_method: 'pix',
            payment_status: 'rejected',
            order_status: 'cancelled',
            payment_payload: {},
          },
        }),
      }),
    });

    render(<CheckoutPage />);
    await screen.findByText('Terço de Madeira');
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), { target: { value: '19119119100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    const summaryHeading = await screen.findByRole('heading', {
      level: 1,
      name: 'Resumo do Pagamento (Mercado Pago)',
    });
    const statusAlert = screen.getByRole('alert');
    const alertHeading = within(statusAlert).getByRole('heading', { level: 2 });
    expect(alertHeading).toBeInTheDocument();
    expect(summaryHeading.compareDocumentPosition(statusAlert) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('B5: verifyOrderStatus renova sessão em 401 e cobre refresh 401, retry 401 e erro transitório', async () => {
    let orderQueryCalls = 0;
    let refreshCalls = 0;

    setupCheckoutFetch({
      onPost: async () => ({
        ok: true,
        status: 201,
        json: async () => ({
          order: {
            id: 500,
            product_name: 'Terço de Madeira',
            quantity: 1,
            formatted_total_amount: 'R$ 49,90',
            payment_method: 'ticket',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            payment_payload: { digitable_line: '12345' },
          },
        }),
      }),
      onAuthPost: async () => {
        refreshCalls += 1;
        if (refreshCalls === 1) {
          return { ok: true, status: 200, json: async () => ({ authenticated: true, customer: defaultCustomer }) };
        }
        if (refreshCalls === 2) {
          return { ok: false, status: 500, json: async () => ({ message: 'SQL raw detail' }) };
        }
        return { ok: false, status: 401, json: async () => ({ authenticated: false }) };
      },
      onOrderStatus: async () => {
        orderQueryCalls += 1;
        if (orderQueryCalls === 1) {
          return { ok: false, status: 401, json: async () => ({ message: 'Expirado' }) };
        }
        if (orderQueryCalls === 2) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              order: {
                id: 500,
                product_name: 'Terço de Madeira',
                quantity: 1,
                formatted_total_amount: 'R$ 49,90',
                payment_method: 'ticket',
                payment_status: 'pending',
                order_status: 'awaiting_payment',
                payment_payload: { digitable_line: '12345' },
              },
            }),
          };
        }
        return { ok: false, status: 401, json: async () => ({ message: 'Expirado' }) };
      },
    });

    const firstOrderView = render(<CheckoutPage />);
    await firstOrderView.findByText('Terço de Madeira');
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), { target: { value: '19119119100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    const verifyButton = await screen.findByRole('button', { name: /Verificar pagamento agora/i });

    // 1. 401 -> refresh 200 -> retry 200
    fireEvent.click(verifyButton);
    await waitFor(() => expect(orderQueryCalls).toBe(2));
    expect(refreshCalls).toBe(1);
    expect(mockReplace).not.toHaveBeenCalled();

    // 2. 401 -> refresh 500 -> mostra erro genérico sem vazar SQL nem redirecionar
    fireEvent.click(verifyButton);
    await waitFor(() => {
      expect(screen.getByText('Não foi possível renovar sua sessão. Tente novamente em instantes.')).toBeInTheDocument();
    });
    expect(mockReplace).not.toHaveBeenCalled();

    // 3. 401 -> refresh 401 -> redireciona para login
    fireEvent.click(verifyButton);
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/entrar?next=%2Fcheckout%2F5');
    });
    firstOrderView.unmount();

    // 4. Refresh 200 seguido de retry 401 -> redireciona sem loop
    mockReplace.mockClear();
    setupCheckoutFetch({
      onPost: async () => ({
        ok: true,
        status: 201,
        json: async () => ({
          order: {
            id: 501,
            product_name: 'Terço de Madeira',
            quantity: 1,
            formatted_total_amount: 'R$ 49,90',
            payment_method: 'ticket',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            payment_payload: { digitable_line: '999' },
          },
        }),
      }),
      onAuthPost: async () => ({ ok: true, status: 200, json: async () => ({ authenticated: true, customer: defaultCustomer }) }),
      onOrderStatus: async () => ({ ok: false, status: 401, json: async () => ({}) }),
    });
    render(<CheckoutPage />);
    await screen.findByText('Terço de Madeira');
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), { target: { value: '19119119100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    const verifyBtn = await screen.findByRole('button', { name: /Verificar pagamento agora/i });
    fireEvent.click(verifyBtn);
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/entrar?next=%2Fcheckout%2F5');
    });
  });

  it('cobre idempotência de security.js, MP_DEVICE_SESSION_ID inválido, extractCheckoutErrorMessage, frete desconhecido, reset de debit_card, fallback prepaid_card com CNPJ e mínimos por modalidade', async () => {
    process.env.NEXT_PUBLIC_MP_PUBLIC_KEY = 'APP_USR-edge-branches-key';
    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'true';

    // Pré-insere <script data-mp-security="v2"> para cobrir retorno antecipado idempotente
    const preExistingSec = document.createElement('script');
    preExistingSec.dataset.mpSecurity = 'v2';
    document.head.appendChild(preExistingSec);

    // MP_DEVICE_SESSION_ID fora da whitelist deve ser ignorado no header
    window.MP_DEVICE_SESSION_ID = 'invalido com espaco!';

    let pmCallCount = 0;
    const mockGetPaymentMethods = jest.fn().mockImplementation(async () => {
      pmCallCount += 1;
      if (pmCallCount === 1) {
        return { results: [] };
      }
      return {
        results: [{ id: 'elo', name: 'Elo', payment_type_id: 'prepaid_card', issuer: { id: 99 } }],
      };
    });
    const mockCreateCardToken = jest
      .fn()
      .mockRejectedValueOnce(null)
      .mockRejectedValueOnce('Erro string simples')
      .mockRejectedValueOnce([{ code: '999', description: 'Cartão bloqueado pelo emissor' }])
      .mockRejectedValueOnce([{ code: '999', message: 'Falha MP genérica' }])
      .mockRejectedValueOnce([{ code: '999' }])
      .mockRejectedValueOnce({})
      .mockResolvedValueOnce({ id: 'tok_prepaid_cnpj_ok' });

    window.MercadoPago = jest.fn().mockImplementation(() => ({
      getPaymentMethods: mockGetPaymentMethods,
      getInstallments: jest.fn().mockResolvedValue([]),
      createCardToken: mockCreateCardToken,
    }));

    let lastCheckoutPostHeaders = null;
    let lastCheckoutPostBody = null;
    setupCheckoutFetch({
      product: {
        ...defaultProduct,
        price: 10,
        shipping_type: 'express',
        shipping_cost: 25,
        formatted_price: 'R$ 10,00',
      },
      onPost: async (body, options) => {
        lastCheckoutPostBody = body;
        lastCheckoutPostHeaders = options.headers;
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 610,
              product_name: 'Terço de Madeira',
              quantity: 1,
              formatted_total_amount: 'R$ 10,00',
              payment_method: 'debit_card',
              payment_status: 'approved',
              order_status: 'paid',
            },
          }),
        };
      },
    });

    const { rerender, unmount } = render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();

    // Idempotência do script de segurança e fallback de frete desconhecido ('Grátis')
    expect(document.querySelectorAll('script[data-mp-security="v2"]')).toHaveLength(1);
    expect(screen.getByText('Grátis')).toBeInTheDocument();

    // Seleciona débito e dispara efeito de BIN retornando [] (detectedCardMethod permanece null)
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de débito/i }));
    fillCardFields({ doc: '11222333000181', number: '5031433225206379' });
    await waitFor(() => expect(mockGetPaymentMethods).toHaveBeenCalledTimes(1));

    // Re-render com debit_card desabilitado: limpa campos sensíveis e volta para PIX
    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'false';
    rerender(<CheckoutPage />);
    expect(screen.getByRole('radio', { name: /PIX/i })).toHaveAttribute('aria-checked', 'true');

    // Reabilita débito, preenche e exercita 6 variantes de extractCheckoutErrorMessage + fallback prepaid_card + CNPJ
    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'true';
    rerender(<CheckoutPage />);
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de débito/i }));
    fillCardFields({ doc: '11222333000181', number: '5031433225206379' });

    const expectedErrorPatterns = [
      /Falha de comunicação ao processar o pagamento/i,
      /Erro string simples/i,
      /Cartão bloqueado pelo emissor/i,
      /Falha MP genérica/i,
      /Os dados do cartão foram recusados/i,
      /Falha de comunicação ao processar o pagamento/i,
    ];
    for (const pattern of expectedErrorPatterns) {
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(pattern);
    }

    // 7ª tentativa: createCardToken resolve -> POST /api/checkout com prepaid_card e sem X-Meli-Session-Id inválido
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByText('Pedido #610 confirmado e pago!')).toBeInTheDocument();
    expect(lastCheckoutPostHeaders['X-Meli-Session-Id']).toBeUndefined();
    expect(lastCheckoutPostBody.paymentDetails.paymentMethodId).toBe('elo');
    expect(lastCheckoutPostBody.paymentDetails.paymentTypeId).toBe('prepaid_card');
    expect(mockCreateCardToken).toHaveBeenLastCalledWith(
      expect.objectContaining({ identificationType: 'CNPJ', identificationNumber: '11222333000181' })
    );
    unmount();

    // Produto com R$ 1,00 -> valida mensagens de mínimo para Boleto (R$ 3,50) e Cartão de Débito (R$ 0,50)
    setupCheckoutFetch({
      product: { ...defaultProduct, price: 1, formatted_price: 'R$ 1,00' },
    });
    const viewLowTicket = render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), { target: { value: '19119119100' } });
    fireEvent.click(screen.getByRole('radio', { name: /Boleto bancário/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /inferior ao mínimo exigido pelo Mercado Pago para Boleto Bancário/i
    );
    viewLowTicket.unmount();

    setupCheckoutFetch({
      product: { ...defaultProduct, price: 0.01, formatted_price: 'R$ 0,01' },
    });
    render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), { target: { value: '19119119100' } });
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de débito/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /inferior ao mínimo exigido pelo Mercado Pago para Cartão de Débito/i
    );
  });

  it('REC-MP-05/REQ-MP-10: reseta parcelas ao trocar BIN, bloqueia modalidade incompatível antes de tokenizar e exibe card 3DS com link HTTPS seguro', async () => {
    process.env.NEXT_PUBLIC_MP_PUBLIC_KEY = 'APP_USR-phase5-ui-test';
    process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD = 'true';

    const mockGetPaymentMethods = jest.fn().mockImplementation(async ({ bin }) => {
      if (bin === '411111') {
        return { results: [{ id: 'visa', name: 'Visa', payment_type_id: 'credit_card', issuer: { id: 1 } }] };
      }
      if (bin === '550000') {
        return { results: [{ id: 'master', name: 'Mastercard', payment_type_id: 'credit_card', issuer: { id: 2 } }] };
      }
      return { results: [{ id: 'deb_only_credit', name: 'Visa', payment_type_id: 'credit_card', issuer: { id: 3 } }] };
    });

    const mockGetInstallments = jest.fn().mockImplementation(async ({ bin }) => {
      if (bin === '411111') {
        return [
          {
            payer_costs: [
              { installments: 1, recommended_message: '1x de R$ 49,90' },
              { installments: 2, recommended_message: '2x de R$ 24,95' },
              { installments: 3, recommended_message: '3x de R$ 16,63' },
            ],
          },
        ];
      }
      return [];
    });

    const mockCreateCardToken = jest.fn().mockResolvedValue({ id: 'tok_phase5_3ds' });

    window.MercadoPago = jest.fn().mockImplementation(() => ({
      getPaymentMethods: mockGetPaymentMethods,
      getInstallments: mockGetInstallments,
      createCardToken: mockCreateCardToken,
    }));

    let postCalls = 0;
    setupCheckoutFetch({
      onPost: async () => {
        postCalls += 1;
        return {
          ok: true,
          status: 201,
          json: async () => ({
            order: {
              id: 710,
              product_name: 'Terço de Madeira',
              quantity: 1,
              formatted_total_amount: 'R$ 49,90',
              payment_method: 'credit_card',
              payment_status: 'in_process',
              order_status: 'awaiting_payment',
              payment_payload: {
                status_detail: 'pending_challenge',
                three_ds_url:
                  postCalls === 1
                    ? 'https://acs.banco.exemplo.com/3ds?tx=710'
                    : 'javascript:alert(1)',
              },
            },
          }),
        };
      },
    });

    const { unmount } = render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
    fillCardFields({ number: '4111111111111111' });

    const installmentsSelect = screen.getByLabelText(/Parcelas/i);
    await waitFor(() => {
      expect(installmentsSelect.options).toHaveLength(3);
    });
    fireEvent.change(installmentsSelect, { target: { value: '3' } });
    expect(installmentsSelect.value).toBe('3');

    // Troca para BIN cujo getInstallments retorna vazio -> reseta para 1x à vista
    fireEvent.change(screen.getByLabelText(/Número do cartão/i), {
      target: { value: '5500001111111111' },
    });
    await waitFor(() => {
      expect(mockGetInstallments).toHaveBeenCalledWith(
        expect.objectContaining({ bin: '550000' })
      );
    });
    await waitFor(() => {
      expect(installmentsSelect.value).toBe('1');
      expect(installmentsSelect.options).toHaveLength(1);
    });

    // Débito com BIN identificado exclusivamente como credit_card -> bloqueia antes de tokenizar ou chamar API
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de débito/i }));
    fillCardFields({ number: '4111111111111111' });
    await waitFor(() => {
      expect(screen.getByText(/Bandeira identificada:/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /outra modalidade \(crédito\/débito\)/i
    );
    expect(mockCreateCardToken).not.toHaveBeenCalled();
    expect(postCalls).toBe(0);

    // Crédito válido -> exibe card 3DS com link HTTPS
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
    fillCardFields({ number: '4111111111111111' });
    await waitFor(() => {
      expect(screen.getByLabelText(/Parcelas/i).options).toHaveLength(3);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('heading', { name: 'Verificação de Segurança 3DS' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Concluir verificação 3DS no banco/i })).toHaveAttribute(
      'href',
      'https://acs.banco.exemplo.com/3ds?tx=710'
    );
    unmount();

    // URL não-HTTPS (javascript:) é suprimida no card 3DS
    render(<CheckoutPage />);
    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/i }));
    fillCardFields({ number: '4111111111111111' });
    await waitFor(() => {
      expect(screen.getByLabelText(/Parcelas/i).options).toHaveLength(3);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));
    expect(await screen.findByRole('heading', { name: 'Verificação de Segurança 3DS' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Concluir verificação 3DS no banco/i })).not.toBeInTheDocument();
  });

  it.each([
    { label: 'literal [id]', query: { id: '[id]' } },
    { label: 'não numérico', query: { id: 'abc' } },
    { label: 'zero', query: { id: '0' } },
    { label: 'ausente', query: {} },
  ])('exibe erro amigável sem redirecionar ou buscar API quando id na rota é $label', async ({ query }) => {
    useRouter.mockReturnValue({
      query,
      isReady: true,
      pathname: '/checkout/[id]',
      asPath: `/checkout/${query.id || ''}`,
      push: mockPush,
      replace: mockReplace,
    });

    render(<CheckoutPage />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Não foi possível carregar o checkout' })
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Endereço de checkout inválido/i);
    expect(screen.getByRole('link', { name: 'Voltar para a vitrine' })).toHaveAttribute('href', '/');
    expect(mockReplace).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('usa fallback seguro /minha-conta e /checkout/<id> em 401 quando router.query.id passa a inválido', async () => {
    const routerState = {
      query: { id: ['5'] },
      isReady: true,
      pathname: '/checkout/[id]',
      asPath: '/checkout/5',
      push: mockPush,
      replace: mockReplace,
    };
    useRouter.mockImplementation(() => routerState);

    setupCheckoutFetch({
      product: { ...defaultProduct, id: null },
      onAuthPost: async () => ({
        ok: false,
        status: 401,
        json: async () => ({ authenticated: false }),
      }),
      onPost: async () => ({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Sessão expirada.' }),
      }),
    });

    render(<CheckoutPage />);

    expect(await screen.findByText('Terço de Madeira')).toBeInTheDocument();

    // Simula alteração de router.query.id para template inválido e product.id nulo no fallback
    routerState.query = { id: '[id]' };

    fireEvent.click(screen.getByRole('radio', { name: /PIX/i }));
    fireEvent.change(screen.getByLabelText(/CPF ou CNPJ do titular/i), {
      target: { value: '19119119100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e Pagar' }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/entrar?next=%2Fminha-conta');
    });
  });
});