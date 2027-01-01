import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import ProductCard from '../../../../../components/Features/Products/ProductCard.js';
import { suppressConsoleError } from '../../../../helpers/index.js';

describe('Componentes Features - Products - ProductCard', () => {
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = suppressConsoleError();
  });

  afterEach(() => {
    consoleErrorSpy?.mockRestore();
  });

  const baseProduct = {
    id: 1,
    name: 'Produto Teste',
    description: 'Descrição do produto teste',
    price: 'R$ 50,00',
    image_url: '/img1.jpg',
  };

  it('deve renderizar título, descrição e preço do produto', () => {
    render(<ProductCard product={baseProduct} />);

    expect(screen.getByText('Produto Teste')).toBeInTheDocument();
    expect(screen.getByText('Descrição do produto teste')).toBeInTheDocument();
    expect(screen.getByText('R$ 50,00')).toBeInTheDocument();
  });

  it('deve preferir formatted_price ("R$ 149,90") ao valor cru da API ("149.90")', () => {
    render(<ProductCard product={{ ...baseProduct, price: '149.90', formatted_price: 'R$ 149,90' }} />);

    expect(screen.getByText('R$ 149,90')).toBeInTheDocument();
    expect(screen.queryByText('149.90')).not.toBeInTheDocument();
  });

  it('deve exibir "Sem imagem" quando o produto não possui imagens', () => {
    const product = { ...baseProduct, image_url: null };
    render(<ProductCard product={product} />);

    expect(screen.getByText('Sem imagem')).toBeInTheDocument();
  });

  it('deve exibir "Sem imagem" quando image_url é string vazia', () => {
    const product = { ...baseProduct, image_url: '' };
    render(<ProductCard product={product} />);

    expect(screen.getByText('Sem imagem')).toBeInTheDocument();
  });

  it('deve exibir botões de navegação quando há múltiplas imagens', () => {
    const product = {
      ...baseProduct,
      image_url: '/img1.jpg\n/img2.jpg\n/img3.jpg',
    };
    render(<ProductCard product={product} />);

    const prevButton = screen.getByLabelText('Imagem anterior');
    const nextButton = screen.getByLabelText('Próxima imagem');

    expect(prevButton).toBeInTheDocument();
    expect(prevButton).toHaveAttribute('type', 'button');
    expect(nextButton).toBeInTheDocument();
    expect(nextButton).toHaveAttribute('type', 'button');

    const prevSvg = prevButton.querySelector('svg');
    const nextSvg = nextButton.querySelector('svg');
    expect(prevSvg).toHaveAttribute('aria-hidden', 'true');
    expect(prevSvg).toHaveAttribute('focusable', 'false');
    expect(nextSvg).toHaveAttribute('aria-hidden', 'true');
    expect(nextSvg).toHaveAttribute('focusable', 'false');

    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });

  it('deve navegar entre as imagens ao clicar nos botões', () => {
    const product = {
      ...baseProduct,
      image_url: '/img1.jpg\n/img2.jpg',
    };
    render(<ProductCard product={product} />);

    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    expect(screen.getByAltText('Produto Teste')).toHaveAttribute('src', '/img1.jpg');

    fireEvent.click(screen.getByLabelText('Próxima imagem'));
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    expect(screen.getByAltText('Produto Teste')).toHaveAttribute('src', '/img2.jpg');

    fireEvent.click(screen.getByLabelText('Imagem anterior'));
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    expect(screen.getByAltText('Produto Teste')).toHaveAttribute('src', '/img1.jpg');
  });

  it('deve exercitar parseImages real ignorando linhas em branco e espaços extras em image_url', () => {
    const product = {
      ...baseProduct,
      image_url: '  /img1.jpg  \n\n  /img2.jpg  \n',
    };
    render(<ProductCard product={product} />);

    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    expect(screen.getByAltText('Produto Teste')).toHaveAttribute('src', '/img1.jpg');

    fireEvent.click(screen.getByLabelText('Próxima imagem'));
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    expect(screen.getByAltText('Produto Teste')).toHaveAttribute('src', '/img2.jpg');
  });

  it('deve exibir link do produto quando fornecido', () => {
    const product = {
      ...baseProduct,
      link: 'https://mercadolivre.com.br/produto',
    };
    render(<ProductCard product={product} />);

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', 'https://mercadolivre.com.br/produto');
    expect(links[0]).toHaveTextContent('Link para Mercado Livre');
    expect(screen.getByText('Loja parceira')).toBeInTheDocument();
  });

  it('deve exibir rótulo específico para Shopee e Amazon em produtos de loja parceira', () => {
    const { rerender } = render(
      <ProductCard product={{ ...baseProduct, link: 'https://shopee.com.br/item-1' }} />
    );
    expect(screen.getByRole('link')).toHaveTextContent('Link para Shopee');

    rerender(
      <ProductCard product={{ ...baseProduct, link: 'https://www.amazon.com.br/dp/B001' }} />
    );
    expect(screen.getByRole('link')).toHaveTextContent('Link para Amazon');
  });

  it('deve exibir selo "Venda direta" e botão "Comprar" para produto interno com estoque', () => {
    const internalProduct = {
      ...baseProduct,
      id: 42,
      modality: 'internal',
      stock: 5,
    };
    render(<ProductCard product={internalProduct} />);

    expect(screen.getByText('Venda direta')).toBeInTheDocument();
    expect(screen.getByText('5 em estoque')).toBeInTheDocument();
    const buyLink = screen.getByRole('link', { name: 'Comprar Produto Teste' });
    expect(buyLink).toHaveAttribute('href', '/checkout/42');
    expect(buyLink).toHaveTextContent('Comprar');
  });

  it('deve exibir botão "Esgotado" desabilitado para produto interno sem estoque', () => {
    const soldOutProduct = {
      ...baseProduct,
      id: 43,
      modality: 'internal',
      stock: 0,
    };
    render(<ProductCard product={soldOutProduct} />);

    expect(screen.getByText('Venda direta')).toBeInTheDocument();
    const soldOutBtn = screen.getByRole('button', { name: 'Esgotado' });
    expect(soldOutBtn).toBeDisabled();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('não deve exibir link quando não fornecido', () => {
    render(<ProductCard product={baseProduct} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('deve abrir o lightbox ao clicar na imagem', () => {
    render(<ProductCard product={baseProduct} />);

    const img = screen.getByAltText('Produto Teste');
    fireEvent.click(img);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Fechar visualização ampliada')).toBeInTheDocument();
  });

  it('deve fechar o lightbox ao pressionar Escape', () => {
    render(<ProductCard product={baseProduct} />);

    const img = screen.getByAltText('Produto Teste');
    fireEvent.click(img);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('deve fechar o lightbox ao clicar no overlay', () => {
    render(<ProductCard product={baseProduct} />);

    const img = screen.getByAltText('Produto Teste');
    fireEvent.click(img);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('deve exibir botões de navegação no lightbox quando há múltiplas imagens', () => {
    const product = {
      ...baseProduct,
      image_url: '/img1.jpg\n/img2.jpg',
    };
    render(<ProductCard product={product} />);

    // Antes do lightbox, há 1 botão de navegação no card
    expect(screen.getAllByLabelText('Imagem anterior')).toHaveLength(1);

    const img = screen.getByAltText('Produto Teste');
    fireEvent.click(img);

    // Com lightbox aberto, há 2 instâncias: uma no card + uma no lightbox
    expect(screen.getAllByLabelText('Imagem anterior')).toHaveLength(2);
    expect(screen.getAllByLabelText('Próxima imagem')).toHaveLength(2);
  });

  it('deve marcar opacidade da imagem como 0 enquanto carrega e 1 após carregar', () => {
    render(<ProductCard product={baseProduct} />);

    const img = screen.getByAltText('Produto Teste');
    expect(img).toHaveStyle('opacity: 0');

    fireEvent.load(img);
    expect(img).toHaveStyle('opacity: 1');
  });


  it('SVG do botão Comprar (venda interna) expõe par aria-hidden/focusable', () => {
    const product = {
      ...baseProduct,
      modality: 'internal',
      price_cents: 2590,
      stock: 10,
      link: '',
    };
    render(<ProductCard product={product} />);

    const buyLink = screen.getByRole('link', { name: `Comprar ${product.name}` });
    const svg = buyLink.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  });

  it('SVG do link externo expõe par aria-hidden/focusable', () => {
    const product = { ...baseProduct, link: 'https://mercadolivre.com.br/produto' };
    render(<ProductCard product={product} />);

    const link = screen.getByRole('link');
    const svg = link.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  });
});
