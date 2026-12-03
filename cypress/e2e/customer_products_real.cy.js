describe('Vitrine Pública de Produtos e Conta do Visitante (Real End-to-End, sem cy.intercept)', () => {
  it('exibe produtos semeados (external e internal) e aplica filtros reais de modalidade e categoria', () => {
    cy.visit('/');
    cy.get('#produtos-tab').click();

    cy.contains('h3', 'Bíblia de Estudo E2E').should('be.visible');
    cy.contains('h3', 'Terço São Bento E2E').should('be.visible');
    cy.contains('[itemtype="https://schema.org/Product"]', 'Bíblia de Estudo E2E').within(() => {
      cy.contains('span', 'Loja parceira').should('be.visible');
      cy.contains('a', 'Link para Amazon').should('be.visible');
    });
    cy.contains('[itemtype="https://schema.org/Product"]', 'Terço São Bento E2E').within(() => {
      cy.contains('span', 'Venda direta').should('be.visible');
      cy.get('a[href^="/checkout/"]').should('be.visible');
    });

    // Filtro por modalidade internal
    cy.get('#modality-filter-products').select('internal');
    cy.contains('h3', 'Terço São Bento E2E').should('be.visible');
    cy.contains('h3', 'Bíblia de Estudo E2E').should('not.exist');
    cy.get('a[href^="/checkout/"]').should('exist');

    // Filtro por modalidade external
    cy.get('#modality-filter-products').select('external');
    cy.contains('h3', 'Bíblia de Estudo E2E').should('be.visible');
    cy.contains('h3', 'Terço São Bento E2E').should('not.exist');

    // Limpa modalidade e filtra por categoria
    cy.get('#modality-filter-products').select('');
    cy.contains('h3', 'Terço São Bento E2E').should('be.visible');
    cy.get('#category-filter-products').should('not.be.disabled').select('Terços');
    cy.contains('h3', 'Terço São Bento E2E').should('be.visible');
    cy.contains('h3', 'Bíblia de Estudo E2E').should('not.exist');
  });

  it('cadastra visitante real, acessa Minha Conta, faz logout, entra novamente e abre checkout interno autenticado', () => {
    const suffix = Date.now();
    const customerName = 'Peregrino E2E';
    const customerEmail = `peregrino.${suffix}@exemplo.com`;
    const customerPass = 'SenhaSeguraE2E!2026';

    // Visitante sem sessão é redirecionado de /minha-conta para /entrar
    cy.visit('/minha-conta');
    cy.url().should('include', '/entrar');
    cy.get('h1').should('contain.text', 'Acesse sua conta');

    // Cadastro real via /entrar
    cy.contains('button', 'Criar conta').click();
    cy.get('#customer-name').type(customerName);
    cy.get('#customer-email').type(customerEmail);
    cy.get('#customer-password').type(customerPass);
    cy.contains('button[type="submit"]', 'Cadastrar e Continuar').click();

    // Redirecionamento automático para /minha-conta com sessão ativa
    cy.url().should('include', '/minha-conta');
    cy.get('h1').should('contain.text', 'Minha Conta');
    cy.contains(customerEmail).should('be.visible');
    cy.contains('Você ainda não possui compras internas registradas').should('be.visible');

    // Logout real da conta de visitante
    cy.contains('button', 'Sair da conta').click();
    cy.location('pathname').should('eq', '/');
    cy.visit('/minha-conta');
    cy.url().should('include', '/entrar');

    // Novo login com a conta recém-cadastrada
    cy.contains('button', 'Já tenho conta').click();
    cy.get('#customer-email').clear();
    cy.get('#customer-email').type(customerEmail);
    cy.get('#customer-password').clear();
    cy.get('#customer-password').type(customerPass);
    cy.contains('button[type="submit"]', 'Entrar').click();

    cy.url().should('include', '/minha-conta');
    cy.get('h1').should('contain.text', 'Minha Conta');

    // Abre checkout real do produto interno já autenticado
    cy.visit('/');
    cy.get('#produtos-tab').click();
    cy.get('#modality-filter-products').select('internal');
    cy.contains('h3', 'Terço São Bento E2E').should('be.visible');
    cy.get('a[href^="/checkout/"]').first().click();

    cy.url().should('include', '/checkout/');
    cy.contains('Terço São Bento E2E').should('be.visible');
    cy.contains('49,90').should('be.visible');
    cy.get('#checkout-cep').should('be.visible');
    cy.get('#payer-document').should('be.visible');
    cy.contains('PIX (aprovação imediata)').should('be.visible');
  });
});
