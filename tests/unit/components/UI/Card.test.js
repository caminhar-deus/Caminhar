import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, jest } from '@jest/globals';
import Card from '../../../../components/UI/BaseCard.js';

describe('Componente UI - Card', () => {
  it('deve renderizar Card simples com children e footer/header nodes', () => {
    render(
      <Card header={<div>H</div>} footer={<div>F</div>} hoverable>
        Content
      </Card>
    );
    expect(screen.getByText('H')).toBeInTheDocument();
    expect(screen.getByText('Content')).toBeInTheDocument();
    expect(screen.getByText('F')).toBeInTheDocument();
  });

  it('deve renderizar media como string (img) ou component', () => {
    const { rerender } = render(<Card media="/img.png" mediaAlt="Alt" clickable>C</Card>);
    expect(screen.getByAltText('Alt')).toHaveAttribute('src', '/img.png');
    
    rerender(<Card media={<span data-testid="custom-media">M</span>}>C</Card>);
    expect(screen.getByTestId('custom-media')).toBeInTheDocument();
  });

  it('mantém .mediaImage definida em BaseCard.module.css para a mídia em string (sem referência órfã)', () => {
    // CSS Modules são mockados no Jest; o contrato é conferido na fonte.
    const raiz = process.cwd();
    const js = fs.readFileSync(path.join(raiz, 'components/UI/BaseCard.js'), 'utf8');
    const css = fs.readFileSync(path.join(raiz, 'components/UI/BaseCard.module.css'), 'utf8');

    expect(js).toContain('className={styles.mediaImage}');
    const bloco = /\.mediaImage\s*\{([^}]*)\}/.exec(css);
    expect(bloco).not.toBeNull();
    expect(bloco[1]).toMatch(/width:\s*100%/);
    expect(bloco[1]).toMatch(/object-fit:\s*cover/);
    expect(bloco[1]).toMatch(/display:\s*block/);
  });

  it('deve acionar onClick e definir role button se passado', () => {
    const onClick = jest.fn();
    render(<Card onClick={onClick}>C</Card>);
    const card = screen.getByRole('button');
    fireEvent.click(card);
    expect(onClick).toHaveBeenCalled();
  });

  it('Card.Header e Card.Footer devem ser renderizados', () => {
    render(<Card.Header title="T" subtitle="S" icon="I" action={<button>A</button>} />);
    expect(screen.getByText('T')).toBeInTheDocument();
    
    render(<Card.Footer align="center">Foo</Card.Footer>);
    expect(screen.getByText('Foo')).toBeInTheDocument();
  });

  it('deve aceitar propriedade fullWidth', () => {
    // No ambiente de teste os CSS Modules são mockados, portanto não validamos a classe final
    // Apenas verificamos que a propriedade é aceita e o componente renderiza sem erros
    render(<Card fullWidth>Conteudo</Card>);
    
    expect(screen.getByText('Conteudo')).toBeInTheDocument();
  });

  it('deve acionar onClick quando tecla Enter for pressionada', () => {
    const onClick = jest.fn();
    render(<Card onClick={onClick}>C</Card>);
    const card = screen.getByRole('button');

    fireEvent.keyDown(card, { key: 'Enter' });
    expect(onClick).toHaveBeenCalled();
  });

  it('deve acionar onClick quando tecla Space for pressionada e prevenir comportamento padrão', () => {
    const onClick = jest.fn();
    const preventDefault = jest.spyOn(Event.prototype, 'preventDefault');
    
    render(<Card onClick={onClick}>C</Card>);
    const card = screen.getByRole('button');

    fireEvent.keyDown(card, { key: ' ' });
    expect(onClick).toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalled();
    
    preventDefault.mockRestore();
  });

  it('não deve acionar onClick para outras teclas', () => {
    const onClick = jest.fn();
    render(<Card onClick={onClick}>C</Card>);
    const card = screen.getByRole('button');

    fireEvent.keyDown(card, { key: 'Tab' });
    fireEvent.keyDown(card, { key: 'Escape' });
    fireEvent.keyDown(card, { key: 'ArrowDown' });
    
    expect(onClick).not.toHaveBeenCalled();
  });


  it('não injeta classe-lixo quando variant/size são chaves de protótipo', () => {
    render(<Card variant="constructor" size="__proto__">X</Card>);
    const card = screen.getByText('X').closest('div');
    expect(card.className).not.toContain('function');
    expect(card.className).not.toContain('[object');
    expect(card.className).not.toContain('undefined');
  });
});
