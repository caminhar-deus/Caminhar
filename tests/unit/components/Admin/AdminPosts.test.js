import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import AdminPosts from '../../../../components/Admin/AdminPosts.js';
import { mockGlobalFetch } from '../../../helpers/index.js';

let passedProps;
jest.mock('../../../../components/Admin/AdminCrudBase', () => {
  return function MockAdminCrudBase(props) {
    passedProps = props;
    return <div data-testid="mock-crud">Mock CRUD</div>;
  };
});

/** Renderiza `AdminPosts` aguardando deterministicamente o fetch inicial de categorias. */
async function renderAdminPosts() {
  const utils = render(<AdminPosts />);
  await waitFor(() => {
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/admin/categories?all=1',
      expect.objectContaining({ credentials: 'include' })
    );
  });
  await act(async () => {});
  return utils;
}

describe('Componente Front-End - AdminPosts', () => {
  let fetchMock;
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error');
    fetchMock = mockGlobalFetch();
    // Resposta padrão: o AdminPosts agora busca as categorias no mount
    // (`GET /api/admin/categories?all=1`) além das demais chamadas.
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => ({ data: [] }),
    });
  });

  afterEach(() => {
    const calls = consoleErrorSpy ? [...consoleErrorSpy.mock.calls] : [];
    consoleErrorSpy?.mockRestore();
    fetchMock?.mockRestore();
    const actErrors = calls.filter((args) => {
      const msg = args.map((item) => String(item)).join(' ');
      return msg.includes('not wrapped in act') || msg.includes('AdminPostsNew');
    });
    expect(actErrors).toEqual([]);
  });

  it('deve renderizar e repassar as configurações para o AdminCrudBase', async () => {
    await renderAdminPosts();
    expect(screen.getByTestId('mock-crud')).toBeInTheDocument();
    expect(passedProps.title).toBe('Gerenciar Posts');
    expect(passedProps.apiEndpoint).toBe('/api/admin/posts');
    // Lista paginada em 10 itens (mesmo padrão de AdminVideos): sem isso a API
    // admin devolve só a 1ª página e os demais posts ficam invisíveis.
    expect(passedProps.usePagination).toBe(true);
    expect(passedProps.itemsPerPage).toBe(10);
  });

  it('deve fazer requisição PUT para reordenar posts e lidar com sucesso e falha', async () => {
    await renderAdminPosts();

    global.fetch.mockResolvedValueOnce({ ok: true });
    await passedProps.onReorder([{ id: 1 }, { id: 2 }], 1, 10);
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/posts', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ action: 'reorder', items: [{ id: 1, position: 1 }, { id: 2, position: 2 }] })
    }));
    
    global.fetch.mockResolvedValueOnce({ ok: false });
    await expect(passedProps.onReorder([{ id: 1 }, { id: 2 }], 2, 10))
      .rejects.toThrow('Falha ao reordenar');
  });

  it('validatePost: deve lançar erro se publicado for true mas não houver imagem', async () => {
    await renderAdminPosts();
    expect(() => passedProps.validate({ published: true, image_url: '' })).toThrow('Para publicar um post, é necessário vincular uma imagem de capa.');
  });

  it('validatePost: não deve lançar erro em casos válidos', async () => {
    await renderAdminPosts();
    expect(() => passedProps.validate({ published: true, image_url: 'http://img.com/a.jpg' })).not.toThrow();
    expect(() => passedProps.validate({ published: false, image_url: '' })).not.toThrow();
  });

  it('renderCustomFormField: deve renderizar campo slug', async () => {
    await renderAdminPosts();
    const fieldConfig = { name: 'slug', component: (props) => <input data-testid="slug-input" {...props} /> };
    const CustomField = passedProps.renderCustomFormField(fieldConfig, { slug: 'meu-slug' }, jest.fn(), jest.fn(), { errors: { slug: ['Erro no slug'] } });
    
    render(CustomField);
    expect(screen.getByTestId('slug-input')).toHaveValue('meu-slug');
    expect(screen.getByTestId('slug-input')).toHaveAttribute('error', 'Erro no slug');
  });

  it('renderCustomFormField: deve renderizar campo title e gerar slug no blur', async () => {
    await renderAdminPosts();
    const fieldConfig = { name: 'title', label: 'Título', placeholder: 'Título' }; 
    
    const setFieldValue = jest.fn();
    const CustomField = passedProps.renderCustomFormField(fieldConfig, { title: 'Meu Título de Sucesso!' }, jest.fn(), setFieldValue, {});
    
    const { container } = render(CustomField);
    const input = container.querySelector('input[name="title"]');
    fireEvent.blur(input); // Tira o foco do input para disparar o onBlur
    
    expect(setFieldValue).toHaveBeenCalledWith('slug', 'meu-titulo-de-sucesso');
  });

  it('renderCustomFormField: não deve gerar slug no blur se o slug já existir preenchido', async () => {
    await renderAdminPosts();
    const setFieldValue = jest.fn();
    const CustomField = passedProps.renderCustomFormField({ name: 'title' }, { title: 'Meu Título', slug: 'slug-existente' }, jest.fn(), setFieldValue, {});
    
    const { container } = render(CustomField);
    fireEvent.blur(container.querySelector('input[name="title"]'));
    
    expect(setFieldValue).not.toHaveBeenCalled();
  });

  it('renderCustomFormField: não deve gerar slug no blur se o title for vazio', async () => {
    await renderAdminPosts();
    const setFieldValue = jest.fn();
    const CustomField = passedProps.renderCustomFormField({ name: 'title' }, { title: '', slug: '' }, jest.fn(), setFieldValue, {});
    const { container } = render(CustomField);
    fireEvent.blur(container.querySelector('input[name="title"]'));
    expect(setFieldValue).not.toHaveBeenCalled();
  });

  it('renderCustomFormField: deve ignorar outros campos e tratar fallbacks nulos', async () => {
    await renderAdminPosts();
    expect(passedProps.renderCustomFormField({ name: 'excerpt' }, {}, jest.fn(), jest.fn(), {})).toBeNull();
    
    const SlugField = passedProps.renderCustomFormField({ name: 'slug', component: (props) => <input {...props} /> }, {}, jest.fn(), jest.fn(), {});
    expect(render(SlugField).container.querySelector('input').value).toBe('');
  });

  it('renderCustomFormField: deve renderizar normalmente mesmo sem o objeto error (undefined)', async () => {
    await renderAdminPosts();
    const SlugField = passedProps.renderCustomFormField({ name: 'slug', component: (props) => <input {...props} /> }, { slug: 'teste' }, jest.fn(), jest.fn() /* sem o argumento error */);
    expect(render(SlugField).container.querySelector('input').value).toBe('teste');
  });

  it('deve formatar data corretamente e exibir miniatura da capa na listagem da tabela', async () => {
    await renderAdminPosts();
    
    const titleCol = passedProps.columns.find(c => c.key === 'title');
    render(titleCol.render({ title: 'Post com imagem', image_url: 'http://img.com/a.jpg' }));
    expect(screen.getByAltText('')).toHaveAttribute('src', 'http://img.com/a.jpg');

    const dateCol = passedProps.columns.find(c => c.key === 'created_at');
    expect(dateCol.format('2023-01-01T10:00:00Z')).toMatch(/01\/01\/2023|1\/1\/2023/);
  });

  it('deve renderizar a coluna title sem a imagem se image_url não existir', async () => {
    await renderAdminPosts();
    const titleCol = passedProps.columns.find(c => c.key === 'title');
    const { container } = render(titleCol.render({ title: 'Post sem imagem', image_url: null }));
    expect(screen.getByText('Post sem imagem')).toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();
  });

  // ── Toggle "Posts | Categorias" com WAI-ARIA Tabs (spec posts.md §3.2–§3.3) ──
  it('deve iniciar na visão Posts, alternar para Categorias e navegar via teclado (setas/Home/End)', async () => {
    await renderAdminPosts();

    const tablist = screen.getByRole('tablist', { name: 'Seções de Posts e Artigos' });
    expect(tablist).toBeInTheDocument();

    const postsTab = screen.getByRole('tab', { name: 'Posts' });
    const categoriesTab = screen.getByRole('tab', { name: 'Categorias' });
    expect(postsTab).toHaveAttribute('id', 'posts-tab-posts');
    expect(postsTab).toHaveAttribute('aria-controls', 'posts-tabpanel-posts');
    expect(postsTab).toHaveAttribute('aria-selected', 'true');
    expect(postsTab).toHaveAttribute('tabindex', '0');
    expect(categoriesTab).toHaveAttribute('id', 'posts-tab-categories');
    expect(categoriesTab).toHaveAttribute('aria-controls', 'posts-tabpanel-categories');
    expect(categoriesTab).toHaveAttribute('aria-selected', 'false');
    expect(categoriesTab).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'posts-tab-posts');
    expect(passedProps.title).toBe('Gerenciar Posts');

    fireEvent.click(categoriesTab);
    expect(postsTab).toHaveAttribute('aria-selected', 'false');
    expect(categoriesTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('id', 'posts-tabpanel-categories');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'posts-tab-categories');
    // O AdminCrudBase está mockado: o mock recebe a config do AdminCategories
    expect(passedProps.title).toBe('Gerenciar Categorias');
    expect(passedProps.apiEndpoint).toBe('/api/admin/categories');
    // Categorias também é paginada em 10 itens (mesmo padrão de AdminVideos)
    expect(passedProps.usePagination).toBe(true);
    expect(passedProps.itemsPerPage).toBe(10);

    fireEvent.click(postsTab);
    expect(passedProps.title).toBe('Gerenciar Posts');
    expect(passedProps.apiEndpoint).toBe('/api/admin/posts');

    postsTab.focus();
    fireEvent.keyDown(postsTab, { key: 'ArrowRight' });
    expect(categoriesTab).toHaveAttribute('aria-selected', 'true');
    expect(categoriesTab).toHaveAttribute('tabindex', '0');
    expect(categoriesTab).toHaveFocus();
    expect(passedProps.title).toBe('Gerenciar Categorias');

    fireEvent.keyDown(categoriesTab, { key: 'Home' });
    expect(postsTab).toHaveAttribute('aria-selected', 'true');
    expect(postsTab).toHaveFocus();

    fireEvent.keyDown(postsTab, { key: 'End' });
    expect(categoriesTab).toHaveAttribute('aria-selected', 'true');
    expect(categoriesTab).toHaveFocus();

    fireEvent.keyDown(categoriesTab, { key: 'ArrowLeft' });
    expect(postsTab).toHaveAttribute('aria-selected', 'true');
    expect(postsTab).toHaveFocus();
    expect(passedProps.title).toBe('Gerenciar Posts');
  });

  it('deve buscar as categorias no mount em /api/admin/categories?all=1', async () => {
    await renderAdminPosts();
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/admin/categories?all=1',
        expect.objectContaining({ credentials: 'include' })
      )
    );
  });

  // ── Campo de atribuição de categorias (spec posts.md §2.2) ─────────
  it('deve configurar o campo category_ids conforme a spec', async () => {
    await renderAdminPosts();

    const field = passedProps.fields.find((f) => f.name === 'category_ids');
    expect(field).toBeDefined();
    expect(field.label).toBe('Categorias');
    expect(field.gridColumn).toBe('span 2');
    expect(field.hint).toBe('Opcional. Selecione uma ou mais categorias.');
    expect(typeof field.component).toBe('function');
    expect(passedProps.initialFormData.category_ids).toEqual([]);

    // Schema aceita post sem categoria
    expect(() => passedProps.validationSchema.parse({
      title: 'T', slug: 't', published: false,
    })).not.toThrow();
    expect(() => passedProps.validationSchema.parse({
      title: 'T', slug: 't', category_ids: [1, 2],
    })).not.toThrow();
  });

  it('validationSchema: aceita nulls do banco na edição full-row (excerpt/content/image_url)', async () => {
    await renderAdminPosts();
    // createPost grava `?? null` — rows com null existem por design; o form
    // reenvia a row inteira na edição e o schema do cliente não pode rejeitá-la.
    expect(() => passedProps.validationSchema.parse({
      title: 'T', slug: 't', excerpt: null, content: null, image_url: null, published: false, category_ids: [],
    })).not.toThrow();
  });

  it('mapItemToFormData: deve preencher category_ids a partir de post.categories', async () => {
    await renderAdminPosts();

    expect(passedProps.mapItemToFormData({
      id: 7,
      title: 'Post',
      categories: [{ id: 1, name: 'Fé', slug: 'fe' }, { id: 3, name: 'Oração', slug: 'oracao' }],
    }).category_ids).toEqual([1, 3]);

    // Sem categories (payload antigo) vira array vazio, nunca undefined
    expect(passedProps.mapItemToFormData({ id: 7 }).category_ids).toEqual([]);
  });

  it('CategorySelectField: deve renderizar checkboxes e alternar a seleção', async () => {
    await renderAdminPosts();
    const CategoryField = passedProps.fields.find((f) => f.name === 'category_ids').component;
    const onChange = jest.fn();

    render(
      <CategoryField
        name="category_ids"
        value={[1]}
        onChange={onChange}
        label="Categorias"
        hint="Opcional. Selecione uma ou mais categorias."
        options={[{ id: 1, name: 'Fé', slug: 'fe' }, { id: 2, name: 'Oração', slug: 'oracao' }]}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();

    // Grupo acessível com rótulo visível
    expect(screen.getByRole('group', { name: 'Categorias' })).toBeInTheDocument();
    expect(screen.getByText('Opcional. Selecione uma ou mais categorias.')).toBeInTheDocument();

    fireEvent.click(checkboxes[1]);
    expect(onChange).toHaveBeenLastCalledWith({ target: { name: 'category_ids', value: [1, 2] } });

    fireEvent.click(checkboxes[0]);
    expect(onChange).toHaveBeenLastCalledWith({ target: { name: 'category_ids', value: [] } });
  });

  it('CategorySelectField: deve exibir o estado vazio quando não há categorias', async () => {
    await renderAdminPosts();
    const CategoryField = passedProps.fields.find((f) => f.name === 'category_ids').component;

    const { container } = render(
      <CategoryField
        name="category_ids"
        value={[]}
        onChange={jest.fn()}
        label="Categorias"
        options={[]}
      />
    );

    expect(
      screen.getByText('Nenhuma categoria cadastrada. Crie na aba "Categorias".')
    ).toBeInTheDocument();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    // O campo não some: o rótulo permanece visível acima do grupo sem <label> órfão
    const groupLabel = document.getElementById('category_ids-label');
    expect(groupLabel).toHaveTextContent('Categorias');
    expect(groupLabel?.tagName).toBe('SPAN');
    expect(container.querySelector('label')).toBeNull();
    expect(screen.getByRole('group', { name: 'Categorias' })).toBeInTheDocument();
  });

  it('CategorySelectField: deve associar mensagem de erro com role="alert" e aria-describedby', async () => {
    await renderAdminPosts();
    const CategoryField = passedProps.fields.find((f) => f.name === 'category_ids').component;

    render(
      <CategoryField
        name="category_ids"
        value={[]}
        onChange={jest.fn()}
        label="Categorias"
        error="Selecione uma categoria válida"
        options={[{ id: 1, name: 'Fé', slug: 'fe' }]}
      />
    );

    const group = screen.getByRole('group', { name: 'Categorias' });
    expect(group).toHaveAttribute('aria-describedby', 'category_ids-error');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('id', 'category_ids-error');
    expect(alert).toHaveTextContent('Selecione uma categoria válida');
  });
});
