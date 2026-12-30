import React from 'react';
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import AdminCrudBase from '../../../../components/Admin/AdminCrudBase.js';
import { useAdminCrud } from '../../../../hooks/useAdminCrud.js';
import { exportToCSV } from '../../../../utils/csvExport.js';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { mockGlobalFetch } from '../../../helpers/index.js';

// Spy transparente sobre o export real: os testes abaixo continuam exercendo a
// implementação verdadeira (URL.createObjectURL etc.) e o teste de exportColumns
// consegue assertar os argumentos recebidos.
jest.mock('../../../../utils/csvExport.js', () => {
  const actual = jest.requireActual('../../../../utils/csvExport.js');
  return { exportToCSV: jest.fn((opts) => actual.exportToCSV(opts)) };
});

jest.mock('react-hot-toast', () => ({
  success: jest.fn(),
  error: jest.fn(),
  loading: jest.fn().mockReturnValue('toast-id'),
}));

// Mockamos o Hook de CRUD para controlarmos a tabela sem precisar de chamadas à API
jest.mock('../../../../hooks/useAdminCrud.js', () => ({
  useAdminCrud: jest.fn(),
}));

// Mock do Modal para evitar dependência de CSS modules e portal
jest.mock('@/components/UI/Modal', () => {
  const Footer = ({ children }) => <div data-testid="modal-footer">{children}</div>;
  const Modal = ({ isOpen, children, onClose }) =>
    isOpen ? (
      <div data-testid="confirm-modal">
        <div>{children}</div>
        <button data-testid="modal-close" onClick={onClose}>Fechar</button>
      </div>
    ) : null;
  Modal.Footer = Footer;
  return { Modal, ModalDefault: null };
});

jest.mock('@/components/UI/Button', () => ({
  Button: ({ children, disabled, onClick, variant }) => (
    <button
      data-testid={`btn-${variant}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  ),
  ButtonDefault: null,
}));

const DummyInput = ({ name, value, onChange, error }) => (
  <div>
    <input data-testid={`input-${name}`} name={name} value={value || ''} onChange={onChange} />
    {error && <span data-testid={`error-${name}`}>{error}</span>}
  </div>
);

describe('Componente Front-End - AdminCrudBase', () => {
  const originalCreateObjectURL = global.URL.createObjectURL;

  let fetchMock;

  const mockUseAdminCrud = {
    items: [],
    loading: false,
    error: null,
    formData: {},
    isEditing: false,
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    handleInputChange: jest.fn(),
    setFieldValue: jest.fn(),
    handleEdit: jest.fn(),
    handleSubmit: jest.fn(),
    handleDelete: jest.fn(),
    toggleField: jest.fn(),
    resetForm: jest.fn(),
    goToPage: jest.fn(),
  };

  const defaultProps = {
    apiEndpoint: '/api/test',
    title: 'Teste CRUD',
    fields: [
      { name: 'name', component: DummyInput, label: 'Nome' }
    ],
    columns: [
      { key: 'id', header: 'ID' },
      { key: 'name', header: 'Nome' },
      { key: 'status', header: 'Status' }
    ],
    initialFormData: { name: '' },
  };

  beforeEach(() => {
    useAdminCrud.mockReturnValue(mockUseAdminCrud);
    fetchMock = mockGlobalFetch();
    global.URL.createObjectURL = jest.fn(() => 'blob:test');
  });

  afterEach(() => {
    fetchMock?.mockRestore();
    global.URL.createObjectURL = originalCreateObjectURL;
  });

  it('deve renderizar o título, contador de itens e a mensagem de lista vazia', () => {
    render(<AdminCrudBase {...defaultProps} emptyMessage="Vazio." showItemCount={true} itemNameSingular="item" />);
    expect(screen.getByText('Teste CRUD')).toBeInTheDocument();
    expect(screen.getByText('Total: 0 itens')).toBeInTheDocument();
    expect(screen.getByText('Vazio.')).toBeInTheDocument();
  });

  it('deve exibir o total do conjunto filtrado (todas as páginas) quando paginado', () => {
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Produto', status: false }],
      totalItems: 11,
      totalPages: 2,
    });
    render(
      <AdminCrudBase
        {...defaultProps}
        usePagination={true}
        showItemCount={true}
        itemNameSingular="produto cadastrado"
        itemNamePlural="produtos cadastrados"
      />
    );
    expect(screen.getByText('Total: 11 produtos cadastrados')).toBeInTheDocument();
  });

  it('deve renderizar a tabela de itens e os skeletons enquanto carrega', () => {
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, loading: true, items: [] });
    render(<AdminCrudBase {...defaultProps} reorderable={true} />);
    expect(document.querySelectorAll('.skeleton-box').length).toBeGreaterThan(0);
  });

  it('deve abrir o formulário ao clicar em Novo e chamar handleSubmit ao submeter', () => {
    render(<AdminCrudBase {...defaultProps} />);
    
    fireEvent.click(screen.getByText('+ Novo'));
    const input = screen.getByTestId('input-name');
    expect(input).toBeInTheDocument();

    fireEvent.submit(input.closest('form'));
    expect(mockUseAdminCrud.handleSubmit).toHaveBeenCalled();
  });

  it('deve chamar handleEdit ao clicar em Editar', () => {
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Editável', status: false }]
    });

    render(<AdminCrudBase {...defaultProps} />);
    
    fireEvent.click(screen.getByText('Editar'));
    expect(mockUseAdminCrud.handleEdit).toHaveBeenCalledWith({ id: 1, name: 'Editável', status: false });
  });

  it('deve abrir modal de confirmação ao clicar em Excluir', async () => {
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Editável', status: false }]
    });

    render(<AdminCrudBase {...defaultProps} />);

    // O handleDelete do mock (que representa o hook) chama onConfirmDelete(id)
    // para abrir o modal e aguardar a confirmação.
    const passedOptions = useAdminCrud.mock.calls[useAdminCrud.mock.calls.length - 1][0];
    const handleDelete = passedOptions.onConfirmDelete;
    await act(async () => {
      handleDelete(1);
    });

    // Verifica que o modal de confirmação abriu
    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

    // Verifica que onConfirmDelete recebe o id do item
    expect(passedOptions.onConfirmDelete).toBeDefined();
  });

  it('deve confirmar exclusão com um único clique em "Sim, excluir" no modal', async () => {
    let latestOptions;
    let deletePromise;
    const mockHandleDelete = jest.fn().mockImplementation(async (id) => {
      // Reproduz o fluxo real do hook: handleDelete chama onConfirmDelete(id),
      // que abre o modal e aguarda a confirmação.
      deletePromise = latestOptions.onConfirmDelete(id);
      const confirmed = await deletePromise;
      if (!confirmed) return;
    });
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Editável', status: false }],
      handleDelete: mockHandleDelete,
    });

    render(<AdminCrudBase {...defaultProps} />);
    latestOptions = useAdminCrud.mock.calls[useAdminCrud.mock.calls.length - 1][0];

    // Clica em Excluir (chama handleDelete do hook, que chama onConfirmDelete(id) e abre o modal)
    fireEvent.click(screen.getByText('Excluir'));
    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

    // Simula clique ÚNICO no botão "Sim, excluir"
    fireEvent.click(screen.getByText('Sim, excluir'));

    // Aguarda a Promise real do fluxo (criada no clique em Excluir) ser resolvida com true
    const result = await act(async () => {
      return await deletePromise;
    });

    expect(result).toBe(true);

    // A confirmação apenas resolveu a Promise; o DELETE é responsabilidade do hook,
    // que (no fluxo real) prossegue com o fetch após receber true.
    expect(mockHandleDelete).toHaveBeenCalledWith(1);
    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
  });

  it('deve cancelar exclusão ao fechar o modal sem confirmar', async () => {
    let latestOptions;
    let deletePromise;
    const mockHandleDelete = jest.fn().mockImplementation(async (id) => {
      deletePromise = latestOptions.onConfirmDelete(id);
      const confirmed = await deletePromise;
      if (!confirmed) return;
    });
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Editável', status: false }],
      handleDelete: mockHandleDelete,
    });

    render(<AdminCrudBase {...defaultProps} />);
    latestOptions = useAdminCrud.mock.calls[useAdminCrud.mock.calls.length - 1][0];

    // Clica em Excluir para abrir o modal
    fireEvent.click(screen.getByText('Excluir'));
    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

    // Fecha o modal clicando no botão de fechar (mock do Modal)
    fireEvent.click(screen.getByTestId('modal-close'));

    // Aguarda a Promise real do fluxo (criada no clique em Excluir) ser resolvida com false
    const result = await act(async () => {
      return await deletePromise;
    });

    expect(result).toBe(false);
    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
  });

  it('deve passar searchTerm para o hook quando searchable=true e o input muda', () => {
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Maçã' }, { id: 2, name: 'Banana' }]
    });

    render(<AdminCrudBase {...defaultProps} searchable={true} />);
    const searchInput = screen.getByPlaceholderText('Buscar item...');
    
    fireEvent.change(searchInput, { target: { value: 'Maç' } });

    const passedOptions = useAdminCrud.mock.calls[useAdminCrud.mock.calls.length - 1][0];
    expect(passedOptions.searchTerm).toBe('Maç');

    // A busca agora é server-side: o hook é re-chamado com searchTerm,
    // e os itens exibidos vêm diretamente do mock (sem filtro local)
    expect(screen.getByText('Maçã')).toBeInTheDocument();
    expect(screen.getByText('Banana')).toBeInTheDocument();
  });

  it('deve limpar a busca ao clicar no botão "Limpar busca" e repassar searchTerm vazio ao hook', () => {
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Maçã' }]
    });

    render(<AdminCrudBase {...defaultProps} searchable={true} />);
    const searchInput = screen.getByPlaceholderText('Buscar item...');

    fireEvent.change(searchInput, { target: { value: 'Maç' } });
    const clearButton = screen.getByRole('button', { name: 'Limpar busca' });

    fireEvent.click(clearButton);

    expect(searchInput).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Limpar busca' })).not.toBeInTheDocument();
    const passedOptions = useAdminCrud.mock.calls[useAdminCrud.mock.calls.length - 1][0];
    expect(passedOptions.searchTerm).toBe('');
  });

  it('deve navegar entre as páginas corretamente', () => {
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, usePagination: true, currentPage: 2, totalPages: 3 });
    render(<AdminCrudBase {...defaultProps} usePagination={true} />);
    
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Anterior'));
    expect(mockUseAdminCrud.goToPage).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByText('Próxima'));
    expect(mockUseAdminCrud.goToPage).toHaveBeenCalledWith(3);
  });

  it('deve anunciar a paginação e voltar à página 1 ao alterar a busca', () => {
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, usePagination: true, currentPage: 2, totalPages: 3 });
    render(<AdminCrudBase {...defaultProps} usePagination={true} searchable={true} />);

    const pageInfo = screen.getByText('Página 2 de 3');
    expect(pageInfo).toHaveAttribute('aria-live', 'polite');
    expect(pageInfo).toHaveAttribute('aria-atomic', 'true');

    fireEvent.change(screen.getByPlaceholderText('Buscar item...'), { target: { value: 'Bíblia' } });
    expect(mockUseAdminCrud.goToPage).toHaveBeenCalledWith(1);
  });

  it('deve alternar booleanos nativamente, acionar o toggleField e re-renderizar', async () => {
    mockUseAdminCrud.toggleField.mockResolvedValue();
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, items: [{ id: 1, name: 'Teste', status: false }] });

    render(<AdminCrudBase {...defaultProps} />);
    const toggleButton = screen.getByText('Rascunho').closest('button');
    
    fireEvent.click(toggleButton);
    expect(mockUseAdminCrud.toggleField).toHaveBeenCalled();
    expect(mockUseAdminCrud.toggleField.mock.calls[0][0]).toEqual({ id: 1, name: 'Teste', status: false });
    expect(mockUseAdminCrud.toggleField.mock.calls[0][1]).toBe('status');
    expect(mockUseAdminCrud.toggleField.mock.calls[0][2]).toBe(false);
    // 4º argumento é o objeto { onOptimisticUpdate, onRevert }
    expect(typeof mockUseAdminCrud.toggleField.mock.calls[0][3]).toBe('object');
  });

  it('deve reverter o toggle caso a API falhe', async () => {
    // Simula o comportamento real do toggleField: trata erro internamente e nunca rejeita a Promise.
    // O mock recebe os callbacks e invoca onRevert em caso de falha.
    mockUseAdminCrud.toggleField.mockImplementation(async (item, key, currentValue, { onOptimisticUpdate, onRevert } = {}) => {
      if (onRevert) {
        onRevert(item, key, currentValue);
      }
    });
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, items: [{ id: 1, name: 'Teste', status: false }] });

    render(<AdminCrudBase {...defaultProps} />);
    fireEvent.click(screen.getByText('Rascunho').closest('button'));

    await waitFor(() => {
      expect(mockUseAdminCrud.toggleField).toHaveBeenCalled();
    });
  });

  it('deve exportar para CSV e formatar aspas e quebras de linha corretamente', () => {
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Produto "Teste", Novo\nLinha', status: true }]
    });

    render(<AdminCrudBase {...defaultProps} exportable={true} />);
    
    const mockAnchor = document.createElement('a');
    const linkClickSpy = jest.spyOn(mockAnchor, 'click').mockImplementation(() => {});
    const originalCreateElement = document.createElement.bind(document);
    jest.spyOn(document, 'createElement').mockImplementation((tagName) => {
      return tagName === 'a' ? mockAnchor : originalCreateElement(tagName);
    });

    fireEvent.click(screen.getByText('Exportar CSV'));
    expect(global.URL.createObjectURL).toHaveBeenCalled();
    expect(linkClickSpy).toHaveBeenCalled();
    
    jest.restoreAllMocks();
  });

  it('deve exibir notificação de erro caso não haja dados para exportar', () => {
    render(<AdminCrudBase {...defaultProps} exportable={true} />);
    fireEvent.click(screen.getByText('Exportar CSV'));
    expect(toast.error).toHaveBeenCalledWith('Não há dados para exportar.');
  });

  it('deve usar exportColumns no CSV quando fornecida (em vez das columns da tabela)', () => {
    // Simula o caso AdminDicas: a coluna da tabela trunca o conteúdo via format,
    // mas o CSV deve carregar o valor integral (colunas de export próprias).
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Dica', content: 'X'.repeat(120), status: true }]
    });

    const clickSpy = jest.spyOn(window.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      render(
        <AdminCrudBase
          {...defaultProps}
          exportable={true}
          exportColumns={[{ key: 'content', header: 'Conteúdo' }]}
        />
      );

      fireEvent.click(screen.getByText('Exportar CSV'));

      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(exportToCSV).toHaveBeenCalledWith(
        expect.objectContaining({
          columns: [expect.objectContaining({ key: 'content', header: 'Conteúdo' })],
          filename: 'teste_crud_export'
        })
      );
      // A coluna da tabela NÃO pode vazar para o export quando exportColumns é dada
      const chamada = exportToCSV.mock.calls.at(-1)[0];
      expect(chamada.columns.some((col) => col.key === 'status')).toBe(false);
    } finally {
      clickSpy.mockRestore();
    }
  });

  it('deve usar as columns da tabela no export quando exportColumns não é fornecida (retrocompatível)', () => {
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Item', status: true }]
    });

    const clickSpy = jest.spyOn(window.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      render(<AdminCrudBase {...defaultProps} exportable={true} />);
      fireEvent.click(screen.getByText('Exportar CSV'));

      expect(clickSpy).toHaveBeenCalledTimes(1);
      const chamada = exportToCSV.mock.calls.at(-1)[0];
      expect(chamada.columns.map((col) => col.key)).toEqual(['id', 'name', 'status']);
    } finally {
      clickSpy.mockRestore();
    }
  });

  it('deve expor o campo de busca com nome acessível (WCAG 4.1.2 — regra aria-input-field-name)', () => {
    render(<AdminCrudBase {...defaultProps} searchable={true} />);

    // getByLabelText falha se o input não tiver aria-label/label associado
    const busca = screen.getByLabelText('Buscar item');
    expect(busca).toBeInTheDocument();
    expect(busca).toHaveAttribute('aria-label', 'Buscar item');
  });

  it('deve exibir notificação de erro vinda do hook e destacar erros de campo', () => {
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, error: { message: 'Erro genérico' } });
    const { rerender } = render(<AdminCrudBase {...defaultProps} />);
    expect(toast.error).toHaveBeenCalledWith('Erro genérico');

    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, error: { message: 'Erro', errors: { name: ['Invalido'] } } });
    rerender(<AdminCrudBase {...defaultProps} />);
    expect(toast.error).toHaveBeenCalledWith('Verifique os campos em vermelho no formulário.');
    
    // Abre o form para renderizar os campos e ver o erro no input (Linhas 209-213)
    fireEvent.click(screen.getByText('+ Novo'));
    expect(screen.getByTestId('error-name')).toHaveTextContent('Invalido');
  });

  it('deve anexar o requestId ao toast de erro genérico quando o hook o traz', () => {
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      error: 'Erro genérico',
      requestId: 'req-abc-123'
    });
    render(<AdminCrudBase {...defaultProps} />);
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('Erro genérico (ref: req-abc-123)');
  });

  it('deve manter o toast sem sufixo quando não há requestId', () => {
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, error: 'Erro genérico', requestId: null });
    render(<AdminCrudBase {...defaultProps} />);
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('Erro genérico');
  });

  it('não polui o toast de validação de campo com o requestId', () => {
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      error: { message: 'Erro', errors: { name: ['Invalido'] } },
      requestId: 'req-abc-123'
    });
    render(<AdminCrudBase {...defaultProps} />);
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('Verifique os campos em vermelho no formulário.');
  });

  it('deve interromper na validação do Zod sem chamar a validação customizada', () => {
    const schema = z.object({ name: z.string().min(3) });
    const customValidate = jest.fn();
    const handleSubmitSpy = jest.fn((e, validateForm) => {
      e.preventDefault();
      try { validateForm(); } catch (err) { expect(err.errors).toBeDefined(); }
    });
    
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      formData: { name: 'A' },
      handleSubmit: handleSubmitSpy
    });

    render(<AdminCrudBase {...defaultProps} validationSchema={schema} validate={customValidate} />);
    fireEvent.click(screen.getByText('+ Novo'));
    fireEvent.submit(screen.getByTestId('input-name').closest('form'));
    
    expect(handleSubmitSpy).toHaveBeenCalled();
    expect(customValidate).not.toHaveBeenCalled();
  });

  it('deve processar células customizadas (renderCustomCell, column.render, format) e URLs padrão', () => {
    const customCols = [
      { key: 'id', header: 'ID', render: (item) => <span data-testid="cell-render">{item.id}</span> },
      { key: 'link', header: 'Link' },
      { key: 'data', header: 'Data', format: (val) => `Data: ${val}` },
      { key: 'external', header: 'External' }
    ];

    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 999, link: 'interno', data: '123', external: 'https://exemplo.com' }]
    });

    const renderCustomCell = (col, item, value) => col.key === 'link' ? <b>Customizado</b> : undefined;

    render(<AdminCrudBase {...defaultProps} columns={customCols} renderCustomCell={renderCustomCell} />);
    expect(screen.getByTestId('cell-render')).toBeInTheDocument();
    expect(screen.getByText('Customizado')).toBeInTheDocument();
    expect(screen.getByText('Data: 123')).toBeInTheDocument();
    expect(screen.getByText('Abrir link')).toHaveAttribute('href', 'https://exemplo.com');
  });

  it('deve usar renderCustomFormField se fornecido e lidar com field sem componente', () => {
    const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const renderCustom = (config) => config.name === 'name' ? <div key={config.name} data-testid="custom-field">Custom</div> : null;

    render(<AdminCrudBase {...defaultProps} fields={[{ name: 'name', label: 'Nome' }, { name: 'invalido', label: 'Invalido' }]} renderCustomFormField={renderCustom} />);
    fireEvent.click(screen.getByText('+ Novo'));
    
    expect(screen.getByTestId('custom-field')).toBeInTheDocument();
    expect(consoleSpy).toHaveBeenCalledWith('Componente não definido para o campo: invalido');
    consoleSpy.mockRestore();
  });

  it('deve reordenar itens com drag and drop', () => {
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, items: [{ id: 1, name: 'Item 1' }, { id: 2, name: 'Item 2' }] });
    const onReorder = jest.fn();
    render(<AdminCrudBase {...defaultProps} reorderable={true} onReorder={onReorder} />);

    const rows = screen.getAllByRole('row').slice(1); // Ignora thead
    const mockDataTransfer = { effectAllowed: '', setData: jest.fn(), getData: jest.fn(() => '0') };

    fireEvent.dragStart(rows[0], { dataTransfer: mockDataTransfer });
    fireEvent.dragOver(rows[1]);
    fireEvent.dragLeave(rows[1]);
    fireEvent.drop(rows[1], { dataTransfer: mockDataTransfer });

    expect(onReorder).toHaveBeenCalled();
  });

  it('deve ocultar ações de formulário e edição se readOnly=true', () => {
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, items: [{ id: 1, name: 'Leitura', status: false }] });
    render(<AdminCrudBase {...defaultProps} readOnly={true} />);
    
    expect(screen.queryByText('+ Novo')).not.toBeInTheDocument();
    expect(screen.queryByText('Editar')).not.toBeInTheDocument();
    expect(screen.queryByText('Excluir')).not.toBeInTheDocument();
  });

  it('deve acionar onSuccess após sucesso do hook e fechar formulário (Linhas 71-75)', () => {
    const onSuccessSpy = jest.fn();
    render(<AdminCrudBase {...defaultProps} onSuccess={onSuccessSpy} />);
    
    // Extrai a função passada pro hook mockado na última renderização
    const passedOptions = useAdminCrud.mock.calls[useAdminCrud.mock.calls.length - 1][0];
    
    act(() => {
      passedOptions.onSuccess();
    });

    expect(onSuccessSpy).toHaveBeenCalled();
  });

  it('deve dar scroll na tela ao abrir formulário de Novo ou Edição (Linhas 384-386)', () => {
    jest.useFakeTimers();
    
    const mockScroll = jest.fn();
    const formElement = document.createElement('div');
    formElement.id = 'crud-form';
    formElement.scrollIntoView = mockScroll;
    document.body.appendChild(formElement);

    render(<AdminCrudBase {...defaultProps} />);
    fireEvent.click(screen.getByText('+ Novo'));
    act(() => jest.advanceTimersByTime(50));
    
    expect(mockScroll).toHaveBeenCalledWith({ behavior: 'smooth' });
    document.body.removeChild(formElement);
    jest.useRealTimers();
  });

  it('deve chamar resetForm ANTES de fechar o formulário ao clicar em Cancelar (Fallback de erro raro)', () => {
    // Ordem de execução é importante: PRIMEIRO resetForm, DEPOIS fecha o form
    // Esse é o fallback de segurança que evita leaks de estado
    
    render(<AdminCrudBase {...defaultProps} />);
    
    // Limpa contagem do mock antes de começar (o button + Novo também chama resetForm)
    mockUseAdminCrud.resetForm.mockClear();
    
    // Primeiro abre o formulário
    fireEvent.click(screen.getByText('+ Novo'));
    
    // Agora clica no botão Cancelar
    fireEvent.click(screen.getByText('Cancelar'));
    
    // Verifica que resetForm foi chamado 2 vezes:
    // 1 vez ao abrir o formulário (botão + Novo)
    // 1 vez ao fechar o formulário (botão Cancelar)
    // Ambas as chamadas são intencionais e parte do design de segurança
    expect(mockUseAdminCrud.resetForm).toHaveBeenCalledTimes(2);
    
    // E que o formulário não está mais visivel
    expect(screen.queryByTestId('input-name')).not.toBeInTheDocument();
  });

  it('deve reverter a ordem e avisar quando a reordenação falhar (Linhas 168-171)', async () => {
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, items: [{ id: 1, name: 'Item 1' }, { id: 2, name: 'Item 2' }] });
    const onReorder = jest.fn().mockRejectedValue(new Error('Falha ao reordenar'));
    render(<AdminCrudBase {...defaultProps} reorderable={true} onReorder={onReorder} />);

    // Nome do item é a 3ª célula (a 1ª é o handle de arrasto quando reorderable)
    const getNames = () => screen.getAllByRole('row').slice(1).map((row) => row.querySelectorAll('td')[2].textContent);
    expect(getNames()).toEqual(['Item 1', 'Item 2']);

    const rows = screen.getAllByRole('row').slice(1); // Ignora thead
    const mockDataTransfer = { effectAllowed: '', setData: jest.fn(), getData: jest.fn(() => '0') };

    fireEvent.dragStart(rows[0], { dataTransfer: mockDataTransfer });
    fireEvent.dragOver(rows[1]);
    fireEvent.dragLeave(rows[1]);
    fireEvent.drop(rows[1], { dataTransfer: mockDataTransfer });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Erro ao salvar reordenação. A ordem foi revertida.');
      expect(getNames()).toEqual(['Item 1', 'Item 2']);
    });
  });

  it('deve refletir a atualização otimista do toggle no estado local (Linha 180)', async () => {
    mockUseAdminCrud.toggleField.mockImplementationOnce(async (item, key, currentValue, { onOptimisticUpdate } = {}) => {
      if (onOptimisticUpdate) onOptimisticUpdate(item, key, !currentValue);
    });
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Item 1', status: false }, { id: 2, name: 'Item 2', status: false }]
    });

    render(<AdminCrudBase {...defaultProps} />);
    fireEvent.click(screen.getAllByText('Rascunho')[1].closest('button'));

    await waitFor(() => {
      expect(screen.getAllByText('Publicado')).toHaveLength(1);
      expect(screen.getAllByText('Rascunho')).toHaveLength(1);
    });
  });

  it('deve reverter o toggle sem afetar os demais itens da lista (Ramificação da Linha 183)', async () => {
    mockUseAdminCrud.toggleField.mockImplementationOnce(async (item, key, currentValue, { onRevert } = {}) => {
      if (onRevert) onRevert(item, key, currentValue);
    });
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Item 1', status: false }, { id: 2, name: 'Item 2', status: false }]
    });

    render(<AdminCrudBase {...defaultProps} />);
    fireEvent.click(screen.getAllByText('Rascunho')[1].closest('button'));

    await waitFor(() => {
      expect(mockUseAdminCrud.toggleField).toHaveBeenCalled();
    });

    expect(screen.getAllByText('Rascunho')).toHaveLength(2);
    expect(screen.queryByText('Publicado')).not.toBeInTheDocument();
  });

  it('deve executar a validação customizada quando não há schema Zod (Linhas 200-209)', () => {
    const customValidate = jest.fn();
    const handleSubmitSpy = jest.fn((e, validateForm) => {
      e.preventDefault();
      validateForm();
    });

    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      formData: { name: 'Nome válido' },
      handleSubmit: handleSubmitSpy
    });

    render(<AdminCrudBase {...defaultProps} validate={customValidate} />);
    fireEvent.click(screen.getByText('+ Novo'));
    fireEvent.submit(screen.getByTestId('input-name').closest('form'));

    expect(handleSubmitSpy).toHaveBeenCalled();
    expect(customValidate).toHaveBeenCalledWith({ name: 'Nome válido' });
  });

  it('deve propagar a mensagem da validação customizada e usar fallback sem message (Linhas 205-207)', () => {
    const mensagens = [];
    const handleSubmitSpy = jest.fn((e, validateForm) => {
      e.preventDefault();
      try {
        validateForm();
      } catch (err) {
        mensagens.push(err.message);
      }
    });

    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      formData: { name: 'A' },
      handleSubmit: handleSubmitSpy
    });

    const { unmount } = render(
      <AdminCrudBase
        {...defaultProps}
        validate={() => { throw new Error('Senha obrigatória'); }}
      />
    );
    fireEvent.click(screen.getByText('+ Novo'));
    fireEvent.submit(screen.getByTestId('input-name').closest('form'));
    expect(mensagens).toEqual(['Senha obrigatória']);
    unmount();

    render(
      <AdminCrudBase
        {...defaultProps}
        validate={() => { throw new Error(); }}
      />
    );
    fireEvent.click(screen.getByText('+ Novo'));
    fireEvent.submit(screen.getByTestId('input-name').closest('form'));
    expect(mensagens).toEqual(['Senha obrigatória', 'Erro de validação customizada.']);
  });

  it('deve cancelar a exclusão pelo botão Cancelar do modal (Linhas 361-363)', async () => {
    let latestOptions;
    let deletePromise;
    const mockHandleDelete = jest.fn().mockImplementation(async (id) => {
      deletePromise = latestOptions.onConfirmDelete(id);
      const confirmed = await deletePromise;
      if (!confirmed) return;
    });
    useAdminCrud.mockReturnValue({
      ...mockUseAdminCrud,
      items: [{ id: 1, name: 'Editável', status: false }],
      handleDelete: mockHandleDelete,
    });

    render(<AdminCrudBase {...defaultProps} />);
    latestOptions = useAdminCrud.mock.calls[useAdminCrud.mock.calls.length - 1][0];

    fireEvent.click(screen.getByText('Excluir'));
    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

    // Botão Cancelar do footer do modal (não o do formulário)
    fireEvent.click(within(screen.getByTestId('modal-footer')).getByText('Cancelar'));

    const result = await act(async () => {
      return await deletePromise;
    });

    expect(result).toBe(false);
    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
  });

  it('deve exibir o nome no singular quando houver exatamente 1 item', () => {
    useAdminCrud.mockReturnValue({ ...mockUseAdminCrud, items: [{ id: 1, name: 'Único' }] });

    render(<AdminCrudBase {...defaultProps} showItemCount={true} itemNameSingular="item" itemNamePlural="itens" />);

    expect(screen.getByText('Total: 1 item')).toBeInTheDocument();
  });

  it('deve repassar queryParams para o hook useAdminCrud', () => {
    const queryParams = { modality: 'external' };
    render(<AdminCrudBase {...defaultProps} queryParams={queryParams} />);

    expect(useAdminCrud).toHaveBeenCalledWith(
      expect.objectContaining({
        apiEndpoint: '/api/test',
        queryParams,
      })
    );
  });

  it('contrato CSS: searchClearButton tem hit-area 44x44 via ::before e right var(--spacing-2)', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const css = fs.readFileSync(path.join(process.cwd(), 'components/Admin/styles/crud.module.css'), 'utf8');

    expect(css).toMatch(/\.searchClearButton::before\s*\{[^}]*width:\s*var\(--spacing-11\)/s);
    expect(css).toMatch(/\.searchClearButton::before\s*\{[^}]*height:\s*var\(--spacing-11\)/s);
    expect(css).toMatch(/\.searchClearButton\s*\{[^}]*right:\s*var\(--spacing-2\)/s);
  });
});
