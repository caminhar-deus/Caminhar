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

  it('emite, reutiliza e rotaciona o desafio anti-replay googleNonce via GET /api/customer/auth?googleNonce=1', () => {
    cy.request('GET', '/api/customer/auth?googleNonce=1').then((res1) => {
      expect(res1.status).to.eq(200);
      expect(res1.body.authenticated).to.eq(false);
      expect(res1.body.googleNonce).to.match(/^[a-f0-9]{64}$/);
      expect(res1.headers['cache-control']).to.include('no-store');

      const setCookies1 = [].concat(res1.headers['set-cookie'] || []);
      const nonceSetCookie1 = setCookies1.find((c) => c.startsWith('customerGoogleNonce='));
      expect(nonceSetCookie1).to.be.a('string');
      expect(nonceSetCookie1).to.include('HttpOnly');
      expect(nonceSetCookie1).to.include('SameSite=Strict');
      expect(nonceSetCookie1).to.include('Path=/api/customer/auth');

      const nonceCookiePair = nonceSetCookie1.split(';')[0];

      cy.request({
        method: 'GET',
        url: '/api/customer/auth?googleNonce=1',
        headers: { Cookie: nonceCookiePair },
      }).then((res2) => {
        expect(res2.status).to.eq(200);
        expect(res2.body.googleNonce).to.eq(res1.body.googleNonce);

        cy.request({
          method: 'GET',
          url: '/api/customer/auth?googleNonce=1&refreshNonce=1',
          headers: { Cookie: nonceCookiePair },
        }).then((res3) => {
          expect(res3.status).to.eq(200);
          expect(res3.body.googleNonce).to.match(/^[a-f0-9]{64}$/);
          expect(res3.body.googleNonce).to.not.eq(res1.body.googleNonce);

          const setCookies3 = [].concat(res3.headers['set-cookie'] || []);
          const nonceSetCookie3 = setCookies3.find((c) => c.startsWith('customerGoogleNonce='));
          expect(nonceSetCookie3).to.be.a('string');
          expect(nonceSetCookie3.split(';')[0]).to.not.eq(nonceCookiePair);
        });
      });
    });
  });
});
