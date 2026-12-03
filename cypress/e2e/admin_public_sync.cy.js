describe('Fluxo Real Admin ↔ Site Público (sem cy.intercept)', () => {
  const ADMIN_USER = 'admin';
  const ADMIN_PASS = 'AdminE2ePass2026!';

  it('redireciona visitante não autenticado em /admin para /login', () => {
    cy.visit('/admin');
    cy.url().should('include', '/login');
    cy.get('#login-usuario').should('be.visible');
    cy.get('#login-senha').should('be.visible');
  });

  it('autentica admin real, cria dica como rascunho (oculta no público), publica, valida exibição na home, exclui e valida remoção + logout', () => {
    const suffix = Date.now();
    const dicaName = `Dica E2E ${suffix}`;
    const dicaContent = `Perseverança na oração diária E2E ${suffix}`;

    cy.visit('/login?next=/admin');
    cy.get('#login-usuario').type(ADMIN_USER);
    cy.get('#login-senha').type(ADMIN_PASS);
    cy.contains('button[type="submit"]', 'Entrar').click();

    cy.url().should('include', '/admin');
    cy.contains('Olá, admin').should('be.visible');

    // Abre a aba de Dicas no painel administrativo e cria nova dica mantendo-a como rascunho
    cy.get('#admin-tab-dicas').click();
    cy.contains('button', '+ Novo').click();
    cy.get('#crud-form').should('be.visible');

    cy.get('#name').type(dicaName);
    cy.get('#content').type(dicaContent);
    cy.get('#crud-form input[type="checkbox"][name="published"]').should('not.be.checked');
    cy.get('#crud-form').contains('button[type="submit"]', 'Salvar').click();

    cy.contains('Item criado com sucesso!').should('be.visible');
    cy.contains('tr', dicaName).should('be.visible').and('contain.text', 'Rascunho');

    // Confirma que rascunho não vaza para o público antes da publicação
    cy.request('/api/dicas?page=1&limit=6')
      .its('body.data')
      .should('satisfy', (rows) => Array.isArray(rows) && !rows.some((r) => r.name === dicaName));
    cy.visit('/');
    cy.contains(dicaName).should('not.exist');

    // Publica a dica pelo botão de alternância na tabela e valida exibição na home
    cy.visit('/admin');
    cy.get('#admin-tab-dicas').click();
    cy.contains('tr', dicaName).contains('button', 'Rascunho').click();
    cy.contains('Status alterado com sucesso!').should('be.visible');
    cy.contains('tr', dicaName).should('contain.text', 'Publicado');

    cy.request('/api/dicas?page=1&limit=6')
      .its('body.data')
      .should('satisfy', (rows) => Array.isArray(rows) && rows.some((r) => r.name === dicaName));
    cy.visit('/');
    cy.contains('Dicas do Dia').should('be.visible');
    cy.contains(dicaName).should('be.visible');
    cy.contains(dicaContent).should('be.visible');

    // Retorna ao painel, remove a dica criada e valida remoção pública
    cy.visit('/admin');
    cy.get('#admin-tab-dicas').click();
    cy.contains('tr', dicaName).contains('button', 'Excluir').click();
    cy.contains('Confirmar exclusão').should('be.visible');
    cy.contains('button', 'Sim, excluir').click();
    cy.contains('Item excluído com sucesso!').should('be.visible');
    cy.contains('tr', dicaName).should('not.exist');

    cy.request('/api/dicas?page=1&limit=6')
      .its('body.data')
      .should('satisfy', (rows) => Array.isArray(rows) && !rows.some((r) => r.name === dicaName));
    cy.visit('/');
    cy.contains(dicaName).should('not.exist');

    // Encerra sessão administrativa
    cy.visit('/admin');
    cy.contains('button', 'Sair / Logout').click();
    cy.url().should('include', '/login');
  });
});
