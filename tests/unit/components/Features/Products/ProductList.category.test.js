import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import ProductList from '../../../../../components/Features/Products/ProductList.js';
import { mockGlobalFetch } from '../../../../helpers/index.js';

/**
 * Testes no seam real de ProductList + useApiFetch REAL + useDebounce REAL
 * (mockando apenas global.fetch e ProductCard).
 *
 * Motivação: ProductList.test.js mocka useApiFetch e useDebounce, o que mascarou
 * o bug intermitente onde `staleTime: 5000` descartava trocas de categoria feitas
 * em menos de 5s após o último fetch e onde a mudança de filtro na página 2
 * disparava requisição intermediária com `page=2` + nova categoria.
 */
jest.mock('../../../../../components/Features/Products/ProductCard', () => ({
  __esModule: true,
  default: ({ product }) => (
    <div data-testid="real-product-card" data-product-id={product.id}>
      {product.name}
    </div>
  ),
}));

const CATALOG = [
  { id: 1, name: 'Bíblia de Estudo', category: 'Livros', modality: 'external', price: 89.9 },
  { id: 2, name: 'Terço de Madeira', category: 'Terços', modality: 'internal', price: 39.9 },
  { id: 3, name: 'Imagem de São José', category: 'Imagens', modality: 'external', price: 120.0 },
];

const CATEGORIES = ['Imagens', 'Livros', 'Terços'];

function createProductApiMock() {
  return jest.fn(async (rawUrl) => {
    const url = new URL(rawUrl, 'http://localhost');
    const page = Number(url.searchParams.get('page') || '1');
    const category = (url.searchParams.get('category') || '').trim().toLowerCase();
    const modality = (url.searchParams.get('modality') || '').trim();
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();

    let filtered = CATALOG.filter((item) => {
      if (category && item.category.toLowerCase() !== category) return false;
      if (modality && item.modality !== modality) return false;
      if (search && !item.name.toLowerCase().includes(search)) return false;
      return true;
    });

    // Simula 2 páginas apenas quando não há filtros ativos
    const hasFilter = Boolean(category || modality || search);
    const totalPages = hasFilter ? 1 : 2;
    if (!hasFilter && page === 2) {
      filtered = [{ id: 4, name: 'Crucifixo Página 2', category: 'Imagens', modality: 'external', price: 59.9 }];
    } else if (hasFilter && page > 1) {
      filtered = [];
    }

    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => ({
        data: filtered,
        pagination: { page, limit: 12, total: filtered.length, totalPages },
        categories: CATEGORIES,
      }),
    };
  });
}

describe('ProductList — integração real (useApiFetch + useDebounce + filtro de Categoria)', () => {
  let fetchMock;
  let originalScrollIntoView;

  beforeAll(() => {
    originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
  });

  beforeEach(() => {
    fetchMock = mockGlobalFetch();
    HTMLElement.prototype.scrollIntoView = jest.fn();
  });

  afterEach(() => {
    fetchMock?.mockRestore();
  });

  afterAll(() => {
    HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
  });

  it('deve filtrar corretamente ao trocar de categoria várias vezes em menos de 5 segundos (regressão staleTime)', async () => {
    const apiImpl = createProductApiMock();
    fetchMock.mockImplementation(apiImpl);

    render(<ProductList />);

    // Carregamento inicial: todos os 3 produtos da página 1
    await waitFor(() => {
      expect(screen.getByText('Bíblia de Estudo')).toBeInTheDocument();
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
      expect(screen.getByText('Imagem de São José')).toBeInTheDocument();
    });

    const categorySelect = screen.getByLabelText(/Categoria/i);

    // 1ª troca imediata (< 5s): seleciona "Terços"
    fireEvent.change(categorySelect, { target: { value: 'Terços' } });
    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
      expect(screen.queryByText('Bíblia de Estudo')).not.toBeInTheDocument();
      expect(screen.queryByText('Imagem de São José')).not.toBeInTheDocument();
    });

    // 2ª troca imediata (< 5s): seleciona "Livros"
    fireEvent.change(categorySelect, { target: { value: 'Livros' } });
    await waitFor(() => {
      expect(screen.getByText('Bíblia de Estudo')).toBeInTheDocument();
      expect(screen.queryByText('Terço de Madeira')).not.toBeInTheDocument();
    });

    // 3ª troca imediata (< 5s): volta para "Todas" ("")
    fireEvent.change(categorySelect, { target: { value: '' } });
    await waitFor(() => {
      expect(screen.getByText('Bíblia de Estudo')).toBeInTheDocument();
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
      expect(screen.getByText('Imagem de São José')).toBeInTheDocument();
    });

    // Nenhuma requisição foi suprimida pelo staleTime e todas pedem revalidação ao navegador
    const calledUrls = fetchMock.mock.calls.map(([calledUrl]) => calledUrl);
    expect(calledUrls).toHaveLength(4);
    expect(calledUrls[1]).toContain('category=Ter%C3%A7os');
    expect(calledUrls[2]).toContain('category=Livros');
    expect(calledUrls[3]).not.toContain('category=');
    for (const [, fetchOpts] of fetchMock.mock.calls) {
      expect(fetchOpts).toEqual(expect.objectContaining({ cache: 'no-cache' }));
    }
  });

  it('estando na página 2, selecionar uma categoria deve buscar diretamente page=1 sem requisição intermediária em page=2', async () => {
    const apiImpl = createProductApiMock();
    fetchMock.mockImplementation(apiImpl);

    render(<ProductList />);

    await waitFor(() => {
      expect(screen.getByText('Bíblia de Estudo')).toBeInTheDocument();
    });

    // Vai para a página 2
    fireEvent.click(screen.getByLabelText('Próxima página'));
    await waitFor(() => {
      expect(screen.getByText('Crucifixo Página 2')).toBeInTheDocument();
    });

    // Aguarda o pageLoading (150ms) liberar os selects
    await waitFor(() => {
      expect(screen.getByLabelText(/Categoria/i)).not.toBeDisabled();
    });

    const callsBeforeFilter = fetchMock.mock.calls.length;

    // Seleciona "Terços" estando na página 2
    fireEvent.change(screen.getByLabelText(/Categoria/i), { target: { value: 'Terços' } });

    await waitFor(() => {
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
      expect(screen.queryByText('Crucifixo Página 2')).not.toBeInTheDocument();
    });

    // Exatamente 1 nova requisição, já em page=1 (nunca page=2&category=Terços)
    const newCalls = fetchMock.mock.calls.slice(callsBeforeFilter).map(([u]) => u);
    expect(newCalls).toHaveLength(1);
    expect(newCalls[0]).toContain('page=1');
    expect(newCalls[0]).toContain('category=Ter%C3%A7os');
  });

  it('clicar em "Limpar filtros" dentro de 5 segundos deve restaurar imediatamente a listagem completa', async () => {
    const apiImpl = createProductApiMock();
    fetchMock.mockImplementation(apiImpl);

    render(<ProductList />);

    await waitFor(() => {
      expect(screen.getByText('Bíblia de Estudo')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Categoria/i), { target: { value: 'Livros' } });
    await waitFor(() => {
      expect(screen.queryByText('Terço de Madeira')).not.toBeInTheDocument();
    });

    const clearBtn = screen.getByRole('button', { name: 'Limpar todos os filtros' });
    fireEvent.click(clearBtn);

    await waitFor(() => {
      expect(screen.getByText('Bíblia de Estudo')).toBeInTheDocument();
      expect(screen.getByText('Terço de Madeira')).toBeInTheDocument();
      expect(screen.getByText('Imagem de São José')).toBeInTheDocument();
    });
  });

  it('deve manter a opção de categoria selecionada visível mesmo se a lista da API deixar de retorná-la', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => null },
        json: async () => ({
          data: [CATALOG[0]],
          pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
          categories: ['Livros', 'Terços'],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => null },
        json: async () => ({
          data: [],
          pagination: { page: 1, limit: 12, total: 0, totalPages: 0 },
          categories: ['Livros'], // 'Terços' foi despublicada no meio tempo
        }),
      });

    render(<ProductList />);

    await waitFor(() => {
      expect(screen.getByText('Bíblia de Estudo')).toBeInTheDocument();
    });

    const categorySelect = screen.getByLabelText(/Categoria/i);
    fireEvent.change(categorySelect, { target: { value: 'Terços' } });

    await waitFor(() => {
      expect(screen.getByText('Nenhum produto encontrado com estes filtros.')).toBeInTheDocument();
    });

    // O select não pode voltar enganosamente para "Todas" enquanto o filtro 'Terços' está ativo
    expect(categorySelect).toHaveValue('Terços');
  });
});
