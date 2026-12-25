import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import toast from 'react-hot-toast';
import { useAdminCrud } from '../../../hooks/useAdminCrud.js';
import { useApiFetch } from '../../../hooks/useApiFetch.js';
import { subscribeAdminUnauthorized } from '../../../utils/adminSession.js';
import { mockGlobalFetch, filterConsoleError } from '../../helpers/index.js';

// Mock do useApiFetch (usado pelo hook para a listagem), evitando chamadas reais
jest.mock('../../../hooks/useApiFetch.js', () => ({
  useApiFetch: jest.fn(() => ({
    data: { data: [], pagination: null },
    loading: false,
    error: null,
    refetch: jest.fn(),
  })),
}));

jest.mock('react-hot-toast', () => ({
  success: jest.fn(),
  error: jest.fn(),
  loading: jest.fn().mockReturnValue('toast-id'),
  dismiss: jest.fn(),
}));

describe('Hook - useAdminCrud (handleDelete)', () => {
  const baseConfig = {
    apiEndpoint: '/api/admin/dicas',
    initialFormData: {},
    autoFetch: false,
  };

  let fetchMock;

  beforeEach(() => {
    fetchMock = mockGlobalFetch();
    jest.clearAllMocks();
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  it('deve enviar DELETE com Content-Type application/json e corpo { id }', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    });

    const onConfirmDelete = jest.fn().mockResolvedValue(true);

    const { result } = renderHook(() =>
      useAdminCrud({ ...baseConfig, onConfirmDelete })
    );

    await act(async () => {
      await result.current.handleDelete(42);
    });

    expect(onConfirmDelete).toHaveBeenCalledWith(42);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/dicas',
      expect.objectContaining({
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 42 }),
      })
    );
    expect(toast.success).toHaveBeenCalledWith('Item excluído com sucesso!', { id: 'toast-id' });
  });

  it('deve abortar a exclusão quando onConfirmDelete resolve false', async () => {
    const onConfirmDelete = jest.fn().mockResolvedValue(false);

    const { result } = renderHook(() =>
      useAdminCrud({ ...baseConfig, onConfirmDelete })
    );

    await act(async () => {
      await result.current.handleDelete(42);
    });

    expect(onConfirmDelete).toHaveBeenCalledWith(42);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe('Hook - useAdminCrud (handleSubmit: erros da API)', () => {
  const baseConfig = {
    apiEndpoint: '/api/products',
    initialFormData: { name: '', price: '' },
    autoFetch: false,
  };

  let fetchMock;

  beforeEach(() => {
    fetchMock = mockGlobalFetch();
    jest.clearAllMocks();
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  const submit = async (result) => {
    await act(async () => {
      await result.current.handleSubmit({ preventDefault: jest.fn() }, null);
    });
  };

  it('deve expor os erros de campo (formError) e orientar pelo toast quando a validação da API reprova', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: 'Bad Request',
        message: 'Dados inválidos para o produto',
        errors: { price: ['Valor deve ser maior que zero'] },
      }),
    });

    const { result } = renderHook(() => useAdminCrud(baseConfig));
    await submit(result);

    // Antes o toast mostrava o "Bad Request" cru (data.error vencia data.message)
    expect(toast.error).toHaveBeenCalledWith(
      'Verifique os campos em vermelho no formulário.',
      { id: 'toast-id' }
    );
    expect(result.current.formError?.errors).toEqual({
      price: ['Valor deve ser maior que zero'],
    });
  });

  it('deve mostrar a mensagem humana da API quando o erro não tem detalhes de campo', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Bad Request', message: 'Dados inválidos para o produto' }),
    });

    const { result } = renderHook(() => useAdminCrud(baseConfig));
    await submit(result);

    expect(toast.error).toHaveBeenCalledWith('Dados inválidos para o produto', { id: 'toast-id' });
    expect(result.current.formError).toBeNull();
  });

  it('deve limpar os erros de campo ao iniciar um novo envio', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Bad Request', errors: { price: ['Valor deve ser maior que zero'] } }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 1 }) });

    const { result } = renderHook(() => useAdminCrud(baseConfig));

    await submit(result);
    expect(result.current.formError).not.toBeNull();

    await submit(result);
    expect(result.current.formError).toBeNull();
    expect(toast.success).toHaveBeenCalled();
  });
});

describe('Hook - useAdminCrud (total do conjunto)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deve expor totalItems do pagination para o contador do painel', () => {
    useApiFetch.mockReturnValue({
      data: {
        data: [{ id: 1 }],
        pagination: { page: 1, limit: 10, total: 11, totalPages: 2 },
      },
      loading: false,
      error: null,
      requestId: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(() =>
      useAdminCrud({ apiEndpoint: '/api/products', initialFormData: {}, usePagination: true })
    );

    expect(result.current.totalItems).toBe(11);
    expect(result.current.totalPages).toBe(2);
  });

  it('deve cair no tamanho da lista quando a API não retorna paginação', () => {
    useApiFetch.mockReturnValue({
      data: { data: [{ id: 1 }, { id: 2 }], pagination: null },
      loading: false,
      error: null,
      requestId: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(() =>
      useAdminCrud({ apiEndpoint: '/api/products', initialFormData: {} })
    );

    expect(result.current.totalItems).toBe(2);
  });

  it('deve anexar queryParams na URL de listagem sem alterar o endpoint das mutações', async () => {
    const fetchMock = mockGlobalFetch();
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ id: 1 }) });

    const { result } = renderHook(() =>
      useAdminCrud({
        apiEndpoint: '/api/products',
        initialFormData: { name: 'Bíblia' },
        usePagination: true,
        itemsPerPage: 10,
        searchTerm: 'Biblia',
        queryParams: { modality: 'external', ignoredNull: null, ignoredEmpty: '' },
      })
    );

    expect(useApiFetch).toHaveBeenLastCalledWith(
      '/api/products?modality=external&page=1&limit=10&search=Biblia',
      expect.any(Object)
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: jest.fn() }, null);
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/products', expect.objectContaining({ method: 'POST' }));
    fetchMock.mockRestore();
  });
});

describe('Hook - useAdminCrud (guarda 401 com barramento admin)', () => {
  it('notifica o barramento e não exibe toast de falha ao receber 401 em mutação com assinante ativo', async () => {
    const fetchMock = mockGlobalFetch();
    const onUnauthorized = jest.fn();
    const unsubscribe = subscribeAdminUnauthorized(onUnauthorized);
    const onError = jest.fn();

    try {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Não autenticado' }),
      });

      const { result } = renderHook(() =>
        useAdminCrud({
          apiEndpoint: '/api/admin/dicas',
          initialFormData: { name: 'Teste' },
          autoFetch: false,
          onError,
          onConfirmDelete: jest.fn().mockResolvedValue(true),
        })
      );

      await act(async () => {
        await result.current.handleSubmit({ preventDefault: jest.fn() }, null);
        await result.current.handleDelete(1);
        await result.current.toggleField({ id: 1, published: false }, 'published', false);
      });

      expect(onUnauthorized).toHaveBeenCalledTimes(3);
      expect(onUnauthorized).toHaveBeenCalledWith('expired');
      expect(toast.error).not.toHaveBeenCalled();
      expect(onError).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
      fetchMock.mockRestore();
    }
  });
});

describe('Hook - useAdminCrud (edição, paginação, fallback window.confirm e toggleField)', () => {
  let fetchMock;
  let mockRefetch;

  beforeEach(() => {
    fetchMock = mockGlobalFetch();
    jest.clearAllMocks();
    mockRefetch = jest.fn();
    useApiFetch.mockReturnValue({
      data: {
        data: [{ id: 1, name: 'Item 1', published: false }],
        pagination: { page: 1, limit: 10, total: 25, totalPages: 3 },
      },
      loading: false,
      error: null,
      requestId: null,
      refetch: mockRefetch,
    });
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  it('cobre handleInputChange (texto e checkbox), setFieldValue, handleEdit, resetForm, goToPage e fetchItems', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: { id: 1 } }) });
    const onSuccess = jest.fn();

    const { result } = renderHook(() =>
      useAdminCrud({
        apiEndpoint: '/api/admin/dicas',
        initialFormData: { name: '', published: false },
        usePagination: true,
        itemsPerPage: 10,
        onSuccess,
      })
    );

    act(() => {
      result.current.handleInputChange({ target: { name: 'name', value: 'Nova Dica', type: 'text' } });
      result.current.handleInputChange({ target: { name: 'published', checked: true, type: 'checkbox' } });
      result.current.setFieldValue('extra', 'valor');
    });

    expect(result.current.formData).toEqual({ name: 'Nova Dica', published: true, extra: 'valor' });

    act(() => {
      result.current.handleEdit({ id: 7, name: 'Editada', published: true });
    });
    expect(result.current.isEditing).toBe(true);
    expect(result.current.formData).toEqual({ id: 7, name: 'Editada', published: true });

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: jest.fn() }, null);
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/dicas',
      expect.objectContaining({ method: 'PUT' })
    );
    expect(onSuccess).toHaveBeenCalledWith({ id: 1 });
    expect(mockRefetch).toHaveBeenCalledTimes(1);
    expect(result.current.isEditing).toBe(false);

    // goToPage válido vs fora dos limites
    act(() => {
      result.current.goToPage(2);
    });
    expect(result.current.currentPage).toBe(2);
    act(() => {
      result.current.goToPage(0);
      result.current.goToPage(99);
    });
    expect(result.current.currentPage).toBe(2);

    act(() => {
      result.current.resetForm();
    });
    expect(result.current.formData).toEqual({ name: '', published: false });
  });

  it('cobre customValidator, formato legado data.details, fallback de erro da API e fallback window.confirm em handleDelete', async () => {
    const onError = jest.fn();
    const confirmSpy = jest.spyOn(window, 'confirm');

    const { result } = renderHook(() =>
      useAdminCrud({
        apiEndpoint: '/api/admin/dicas',
        initialFormData: { name: '' },
        autoFetch: false,
        onError,
      })
    );

    // customValidator lança erro antes de chamar fetch
    await act(async () => {
      await result.current.handleSubmit(
        { preventDefault: jest.fn() },
        () => {
          throw new Error('Validação customizada falhou');
        }
      );
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Validação customizada falhou', { id: 'toast-id' });

    // Formato legado data.details
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ details: [{ field: 'name', message: 'Campo obrigatório' }] }),
    });
    await act(async () => {
      await result.current.handleSubmit({ preventDefault: jest.fn() }, null);
    });
    expect(result.current.formError?.errors).toEqual({ name: ['Campo obrigatório'] });

    // Erro JSON sem message e sem error -> fallback padrão
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({}),
    });
    await act(async () => {
      await result.current.handleSubmit({ preventDefault: jest.fn() }, null);
    });
    expect(toast.error).toHaveBeenCalledWith('Ocorreu um erro na API.', { id: 'toast-id' });

    // Fallback window.confirm no handleDelete (cancelado e depois confirmado com erro HTTP)
    confirmSpy.mockReturnValueOnce(false);
    await act(async () => {
      await result.current.handleDelete(10);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    confirmSpy.mockReturnValueOnce(true);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500 });
    await act(async () => {
      await result.current.handleDelete(10);
    });
    expect(toast.error).toHaveBeenCalledWith('Falha ao excluir', { id: 'toast-id' });
    expect(onError).toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it('cobre toggleField em sucesso (atualização otimista + refetch) e nos três caminhos de falha com onRevert e zero ruído', async () => {
    const onOptimisticUpdate = jest.fn();
    const onRevert = jest.fn();
    const onError = jest.fn();

    const { result } = renderHook(() =>
      useAdminCrud({
        apiEndpoint: '/api/admin/dicas',
        initialFormData: {},
        autoFetch: false,
        onError,
      })
    );

    const item = { id: 9, published: false };

    // 1. Sucesso
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 9, published: true }),
    });
    let toggled;
    await act(async () => {
      toggled = await result.current.toggleField(item, 'published', false, {
        onOptimisticUpdate,
        onRevert,
      });
    });
    expect(toggled).toEqual({ id: 9, published: true });
    expect(onOptimisticUpdate).toHaveBeenCalledWith(item, 'published', true);
    expect(toast.success).toHaveBeenCalledWith('Status alterado com sucesso!', { id: 'toast-id' });
    expect(mockRefetch).toHaveBeenCalledTimes(1);
    expect(onRevert).not.toHaveBeenCalled();

    // 2. Falhas com message, error e JSON inválido (console.error esperado suprimido localmente)
    const errSpy = filterConsoleError(['[toggleField] Erro:']);
    try {
      fetchMock
        .mockResolvedValueOnce({
          ok: false,
          status: 403,
          json: async () => ({ message: 'Permissão negada' }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 400,
          json: async () => ({ error: 'Erro específico' }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => {
            throw new Error('Unexpected token');
          },
        });

      await act(async () => {
        await result.current.toggleField(item, 'published', false, { onRevert });
        await result.current.toggleField(item, 'published', false, { onRevert });
        await result.current.toggleField(item, 'published', false, { onRevert });
      });

      expect(onRevert).toHaveBeenCalledTimes(3);
      expect(onRevert).toHaveBeenCalledWith(item, 'published', false);
      expect(toast.error).toHaveBeenCalledWith('Permissão negada', { id: 'toast-id' });
      expect(toast.error).toHaveBeenCalledWith('Erro específico', { id: 'toast-id' });
      expect(toast.error).toHaveBeenCalledWith('Falha na API', { id: 'toast-id' });
      expect(onError).toHaveBeenCalledTimes(3);
      expect(errSpy).toHaveBeenCalledTimes(3);
    } finally {
      errSpy.mockRestore();
    }
  });
});