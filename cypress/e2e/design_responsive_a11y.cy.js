/**
 * Validação visual, responsiva (4 viewports), teclado e acessibilidade (PR-03).
 * Integrada ao `npm run test:e2e:isolated` (`.github/workflows/e2e.yml`), sem dependências externas.
 */

const VIEWPORTS = [
  [375, 812],
  [768, 1024],
  [1024, 768],
  [1440, 900],
];

const EXPECT_TAB_LABELS = [
  'Reflexões & Estudos',
  'Em Desenvolvimento',
  'Músicas',
  'Vídeos',
  'Produtos Religiosos',
];

function assertNoHorizontalOverflow(contexto) {
  cy.window().then((win) => {
    const scrollWidth = win.document.documentElement.scrollWidth;
    expect(scrollWidth, `overflow horizontal em ${contexto}`).to.be.at.most(win.innerWidth + 1);
  });
}

function assertAcrossViewports(label, onViewport = null) {
  VIEWPORTS.forEach(([width, height]) => {
    cy.viewport(width, height);
    assertNoHorizontalOverflow(`${label} (${width}x${height})`);
    if (onViewport) {
      onViewport(width, height);
    }
  });
}

describe('Design System, Responsividade (4 viewports) e Acessibilidade (PR-03)', () => {
  it('Home (/), cabeçalho público e aba Produtos sem overflow nos 4 viewports', () => {
    cy.intercept('GET', '/api/customer/auth', {
      statusCode: 200,
      body: { authenticated: false },
    }).as('getCustomerAuth');

    cy.intercept('GET', '/api/musicas*', {
      statusCode: 200,
      body: {
        data: [],
        pagination: { page: 1, totalPages: 1, total: 0 },
      },
    }).as('getMusicasHome');

    cy.intercept('GET', '/api/products*', {
      statusCode: 200,
      body: {
        data: [
          {
            id: 1,
            name: 'Bíblia Sagrada Estudo',
            description: 'Edição com notas e concordância.',
            price: '89.90',
            formatted_price: 'R$ 89,90',
            modality: 'external',
            link_ml: 'https://mercadolivre.com.br/p/1',
            images: [],
          },
          {
            id: 2,
            name: 'Terço Artesanal São Bento',
            description: 'Contas em madeira nobre.',
            price: '49.90',
            formatted_price: 'R$ 49,90',
            modality: 'internal',
            stock: 5,
            shipping_type: 'free',
            shipping_cost: 0,
            images: [],
          },
        ],
        pagination: { page: 1, totalPages: 1, total: 2 },
        categories: ['Bíblias', 'Terços'],
      },
    }).as('getProducts');

    cy.visit('/');
    cy.wait('@getCustomerAuth');

    // Ordem protegida das 5 abas e aba "Em Desenvolvimento" desabilitada
    cy.get('[role="tablist"] [role="tab"]').should(($tabs) => {
      const labels = [...$tabs].map((el) => el.textContent.trim());
      expect(labels).to.deep.equal(EXPECT_TAB_LABELS);
    });
    cy.get('#projeto1-tab').should('be.disabled');

    // Ação de conta no cabeçalho com alvo clicável adequado
    cy.get('a[href="/entrar"]').first().should(($link) => {
      const rect = $link[0].getBoundingClientRect();
      expect(rect.height).to.be.at.least(40);
    });

    assertAcrossViewports('Home /');

    // Teclado WAI-ARIA em ContentTabs: aria-label, roving tabindex e pulo de "Em Desenvolvimento"
    cy.get('[role="tablist"]').should('have.attr', 'aria-label', 'Seções principais');
    cy.get('#reflexoes-tab').should('have.attr', 'tabindex', '0').and('have.attr', 'aria-selected', 'true');
    cy.get('#projeto1-tab').should('have.attr', 'tabindex', '-1');
    cy.get('#musicas-tab').should('have.attr', 'tabindex', '-1');
    cy.get('#reflexoes-tab').focus();
    cy.get('#reflexoes-tab').trigger('keydown', { key: 'ArrowRight' });
    cy.wait('@getMusicasHome');
    cy.get('#musicas-tab')
      .should('have.attr', 'aria-selected', 'true')
      .and('have.attr', 'tabindex', '0')
      .and('have.focus');
    cy.get('#musicas-tab').trigger('keydown', { key: 'End' });
    cy.wait('@getProducts');
    cy.get('#produtos-tab')
      .should('have.attr', 'aria-selected', 'true')
      .and('have.attr', 'tabindex', '0')
      .and('have.focus');
    cy.get('#produtos-tab').trigger('keydown', { key: 'Home' });
    cy.get('#reflexoes-tab')
      .should('have.attr', 'aria-selected', 'true')
      .and('have.attr', 'tabindex', '0')
      .and('have.focus');

    // Aba Produtos Religiosos: barra desktop e sem overflow nos 4 viewports
    cy.get('#produtos-tab').click();
    cy.contains('Bíblia Sagrada Estudo').should('be.visible');
    cy.contains('Terço Artesanal São Bento').should('be.visible');

    assertAcrossViewports('Home Produtos', (width) => {
      if (width === 1440) {
        cy.get('input[placeholder="Buscar produtos por nome..."]').then(($search) => {
          cy.get('#sort-select-products').then(($sort) => {
            const searchTop = $search[0].getBoundingClientRect().top;
            const sortTop = $sort[0].getBoundingClientRect().top;
            expect(Math.abs(sortTop - searchTop), 'barra de filtros alinhada no desktop').to.be.lessThan(30);
          });
        });
      }
    });
  });

  it('Artigo público (/blog/mulher-virtuosa) acessível nos 4 viewports com zoom por botão e toque >= 44px', () => {
    cy.visit('/blog/mulher-virtuosa');

    cy.get('a.skip-link[href="#main-content"]').should('exist');
    cy.get('main#main-content').should('exist');
    cy.get('h1').should('be.visible');
    cy.get('h2').should('contain.text', 'Compartilhe esta reflexão:');
    cy.get('article h3').should('not.exist');

    // Alvos de toque >= 44px nos 3 botões de compartilhamento
    cy.contains('a', 'Facebook').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    cy.contains('a', 'WhatsApp').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    cy.contains('button', 'Instagram / Copiar Link').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });

    assertAcrossViewports('Artigo /blog/mulher-virtuosa');

    // Zoom acessível via botão sem quebrar lightbox existente
    cy.get('button[data-testid="image-zoom-container"]').click();
    cy.get('[data-testid="image-lightbox"]').should('be.visible');
    cy.get('body').type('{esc}');
    cy.get('[data-testid="image-lightbox"]').should('not.exist');
  });

  it('Visitante (/entrar), Login (/login?reason=inactivity) e /404 nos 4 viewports com foco visível e reduced-motion', () => {
    cy.intercept('GET', '/api/customer/auth', {
      statusCode: 200,
      body: { authenticated: false },
    }).as('getCustomerAuthEntrar');

    cy.visit('/entrar');
    cy.wait('@getCustomerAuthEntrar');

    cy.get('a.skip-link[href="#main-content"]').should('exist');
    cy.get('main#main-content').should('exist');

    // WAI-ARIA Tabs em .modeTabs e atributos name semânticos (PR-12 / DS-13)
    cy.get('[role="tablist"]').should('have.attr', 'aria-label', 'Opções de acesso');
    cy.get('#tab-customer-login').should('have.attr', 'tabindex', '0').and('have.attr', 'aria-selected', 'true');
    cy.get('#tab-customer-register').should('have.attr', 'tabindex', '-1');
    cy.get('#tab-customer-login').focus();
    cy.get('#tab-customer-login').trigger('keydown', { key: 'ArrowRight' });
    cy.get('#tab-customer-register')
      .should('have.attr', 'aria-selected', 'true')
      .and('have.attr', 'tabindex', '0')
      .and('have.focus');
    cy.get('#customer-name').should('be.visible').and('have.attr', 'name', 'name');
    cy.get('#customer-phone').should('be.visible').and('have.attr', 'name', 'phone');
    cy.get('#tab-customer-register').trigger('keydown', { key: 'Home' });
    cy.get('#tab-customer-login').should('have.attr', 'aria-selected', 'true').and('have.focus');
    cy.get('#tab-customer-login').trigger('keydown', { key: 'End' });
    cy.get('#tab-customer-register').should('have.attr', 'aria-selected', 'true').and('have.focus');
    cy.get('#tab-customer-register').trigger('keydown', { key: 'ArrowLeft' });
    cy.get('#tab-customer-login').should('have.attr', 'aria-selected', 'true').and('have.focus');
    cy.get('#customer-email').should('have.attr', 'name', 'email');
    cy.get('#customer-password').should('have.attr', 'name', 'password');

    assertAcrossViewports('Visitante /entrar');

    // Verifica guard prefers-reduced-motion carregado nas folhas de estilo
    cy.document().then((doc) => {
      let hasReducedMotion = false;
      for (const sheet of doc.styleSheets) {
        let rules;
        try {
          rules = sheet.cssRules;
        } catch {
          rules = null;
        }
        if (!rules) continue;
        for (const rule of rules) {
          if (rule.conditionText && rule.conditionText.includes('prefers-reduced-motion') && rule.conditionText.includes('reduce')) {
            hasReducedMotion = true;
          }
        }
      }
      expect(hasReducedMotion, 'regra prefers-reduced-motion ativa').to.equal(true);
    });

    // Verifica foco duplo em controle interativo (sem encadear .should após .focus())
    cy.get('#customer-email').focus();
    cy.get('#customer-email').should(($input) => {
      const style = window.getComputedStyle($input[0]);
      expect(style.outlineStyle).to.not.equal('none');
      expect(style.boxShadow).to.not.equal('none');
    });

    cy.visit('/login?reason=inactivity');
    cy.get('a.skip-link[href="#main-content"]').should('exist');
    cy.get('main#main-content').should('exist');
    cy.get('[role="status"]').should('be.visible');
    assertAcrossViewports('Login /login?reason=inactivity');

    cy.visit('/rota-inexistente-design-check', { failOnStatusCode: false });
    cy.get('[data-testid="not-found-code"]').should('contain.text', '404');
    cy.get('a.skip-link[href="#main-content"]').should('exist');
    cy.get('[data-testid="not-found-home-link"]').should(($link) => {
      expect($link[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    assertAcrossViewports('Página 404');
  });

  it('Painel Administrativo (/admin): empilha .statColumns em 375px e opera busca/limpar em AdminSales sem overflow', () => {
    const ALL_PERMISSIONS = [
      'Visão Geral',
      'Posts/Artigos',
      'Gestão de Músicas',
      'Gestão de Vídeos',
      'Gestão de Produtos',
      'Gestão de Vendas',
      'Gestão de Dicas',
      'Configuração de Cabeçalho',
      'Segurança',
      'Usuários',
      'Auditoria',
    ];

    cy.intercept('GET', '/api/auth/check', {
      statusCode: 200,
      body: {
        success: true,
        data: { user: { id: 1, username: 'admin', role: 'admin', permissions: ALL_PERMISSIONS } },
      },
    }).as('checkAdminAuth');

    cy.intercept('GET', '/api/settings', {
      statusCode: 200,
      body: { site_title: 'O Caminhar com Deus', site_subtitle: 'Reflexões' },
    }).as('getAdminSettings');

    cy.intercept('GET', '/api/admin/stats', {
      statusCode: 200,
      body: {
        posts: 10,
        postsPublished: 8,
        postsDraft: 2,
        musicas: 5,
        musicasPublished: 5,
        musicasDraft: 0,
        videos: 4,
        videosPublished: 4,
        videosDraft: 0,
        products: 6,
        productsPublished: 5,
        productsDraft: 1,
        sales: 3,
        salesPaymentPix: 2,
        salesPaymentCreditCard: 1,
        salesPaymentDebitCard: 0,
        salesPaymentTicket: 0,
        salesOrderAwaitingPayment: 1,
        salesOrderPaid: 1,
        salesOrderPreparing: 0,
        salesOrderShipped: 1,
        salesOrderDelivered: 0,
        salesOrderCancelled: 0,
        internalProducts: 2,
        internalProductsPublished: 2,
        internalProductsDraft: 0,
        dicas: 7,
        dicasPublished: 7,
        dicasDraft: 0,
        users: 1,
        usersToday: 1,
        usersMonth: 1,
        usersYear: 1,
      },
    }).as('getAdminStats');

    cy.intercept('GET', '/api/admin/orders*', {
      statusCode: 200,
      body: {
        data: [
          {
            id: 501,
            customer_name: 'Maria Clara',
            customer_email: 'mariaclara@exemplo.com',
            product_name: 'Terço Artesanal São Bento',
            quantity: 1,
            formatted_total_amount: 'R$ 59,90',
            formatted_shipping_cost: 'Grátis',
            mp_payment_id: 'ORD_501',
            payment_method: 'pix',
            payment_status: 'approved',
            order_status: 'paid',
            tracking_code: '',
            created_at: '2026-12-08T14:00:00.000Z',
            paid_at: '2026-12-08T14:05:10.000Z',
            delivery_address: {
              street: 'Rua das Flores',
              number: '10',
              complement: 'Apto 202',
              neighborhood: 'Centro',
              city: 'Curitiba',
              state: 'PR',
              cep: '80000-000',
            },
          },
        ],
        pagination: { page: 1, totalPages: 1, total: 1 },
      },
    }).as('getAdminOrders');

    cy.intercept('GET', '/api/admin/internal-products*', {
      statusCode: 200,
      body: { data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } },
    }).as('getAdminInternalProducts');

    cy.visit('/admin');
    cy.wait(['@checkAdminAuth', '@getAdminStats']);

    cy.contains('Visão Geral do Sistema').should('be.visible');

    // No mobile 375px, .statColumns deve empilhar verticalmente (DS-06) sem overflow
    cy.viewport(375, 812);
    assertNoHorizontalOverflow('Admin Visão Geral (375x812)');
    cy.contains(/^Pagamento$/).then(($pag) => {
      cy.contains(/^Andamento$/).then(($and) => {
        const pagRect = $pag[0].getBoundingClientRect();
        const andRect = $and[0].getBoundingClientRect();
        expect(andRect.top, 'Andamento empilhado abaixo de Pagamento em 375px').to.be.at.least(pagRect.bottom - 2);
      });
    });

    assertAcrossViewports('Admin Visão Geral');

    // Navega para Gestão de Vendas e valida tabela semântica, modal ADR-0059/complemento/modalInput e busca
    cy.viewport(1440, 900);
    cy.get('button[aria-label="Gestão de Vendas"]').first().click();
    cy.wait('@getAdminOrders');

    cy.get('table[aria-label="Pedidos Internos"] thead th[scope="col"]').should('have.length', 10);

    cy.contains('button', 'Gerenciar').click();
    cy.get('[role="dialog"]').within(() => {
      cy.get('time').should('have.length', 2);
      cy.contains('Apto 202').should('be.visible');
      cy.get('#modal-order-status').then(($select) => {
        const selectPadLeft = Number.parseFloat(window.getComputedStyle($select[0]).paddingLeft);
        cy.get('#modal-tracking-code').should(($input) => {
          const inputPadLeft = Number.parseFloat(window.getComputedStyle($input[0]).paddingLeft);
          expect(inputPadLeft, 'padding-left sem recuo fantasma de busca').to.be.lessThan(24);
          expect(Math.abs(inputPadLeft - selectPadLeft)).to.be.at.most(4);
        });
      });
      cy.contains('button', 'Cancelar').click();
    });

    cy.get('input[aria-label="Buscar pedidos"]').type('Maria');
    cy.get('button[aria-label="Limpar busca"]').should('be.visible').click();
    cy.get('input[aria-label="Buscar pedidos"]').should('have.value', '');

    // B2: subabas de Gestão de Vendas com roving tabindex e navegação por setas
    cy.get('#sales-tab-orders').should('have.attr', 'tabindex', '0');
    cy.get('#sales-tab-internal-products').should('have.attr', 'tabindex', '-1');
    cy.get('#sales-tab-orders').focus();
    cy.get('#sales-tab-orders').trigger('keydown', { key: 'ArrowRight' });
    cy.wait('@getAdminInternalProducts');
    cy.get('#sales-tab-internal-products')
      .should('have.attr', 'aria-selected', 'true')
      .and('have.focus');
    cy.get('#sales-tab-internal-products').trigger('keydown', { key: 'ArrowLeft' });
    cy.get('#sales-tab-orders').should('have.attr', 'aria-selected', 'true').and('have.focus');

    assertAcrossViewports('Admin Gestão de Vendas');
  });

  it('Visitante (/minha-conta): exibe Código de rastreio e datas conforme o andamento nos 4 viewports', () => {
    cy.intercept('GET', '/api/customer/auth', {
      statusCode: 200,
      body: {
        authenticated: true,
        customer: {
          id: 10,
          name: 'Ana Silva',
          email: 'ana@exemplo.com',
          google_linked: true,
          has_password: false,
        },
      },
    }).as('getCustomerAuthAccount');

    cy.intercept('GET', '/api/customer/orders', {
      statusCode: 200,
      body: {
        orders: [
          {
            id: 901,
            product_name: 'Terço Artesanal São Bento',
            quantity: 2,
            formatted_unit_price: 'R$ 49,90',
            formatted_shipping_cost: 'R$ 15,00',
            formatted_total_amount: 'R$ 114,80',
            payment_method: 'debit_card',
            payment_status: 'approved',
            order_status: 'paid',
            tracking_code: 'BR123456789BR',
            created_at: '2026-12-08T17:04:37.000Z',
            paid_at: '2026-12-08T17:05:12.000Z',
            updated_at: '2026-12-08T17:10:00.000Z',
            payment_payload: {
              payment_method_id: 'elo',
              payment_type_id: 'prepaid_card',
            },
            delivery_address: {
              street: 'Rua das Flores',
              number: '10',
              neighborhood: 'Centro',
              city: 'Curitiba',
              state: 'PR',
              cep: '80000-000',
            },
          },
          {
            id: 902,
            product_name: 'Bíblia de Estudo',
            quantity: 1,
            formatted_unit_price: 'R$ 89,90',
            formatted_shipping_cost: 'Grátis',
            formatted_total_amount: 'R$ 89,90',
            payment_method: 'pix',
            payment_status: 'cancelled',
            order_status: 'cancelled',
            tracking_code: null,
            created_at: '2026-12-08T15:00:00.000Z',
            cancelled_at: '2026-12-08T15:30:45.000Z',
            updated_at: '2026-12-08T16:00:00.000Z',
          },
          {
            id: 903,
            product_name: 'Vela Litúrgica',
            quantity: 1,
            formatted_unit_price: 'R$ 30,00',
            formatted_shipping_cost: 'Grátis',
            formatted_total_amount: 'R$ 30,00',
            payment_method: 'credit_card',
            payment_status: 'approved',
            order_status: 'shipped',
            tracking_code: 'BR987654321BR',
            created_at: '2026-12-07T10:15:00.000Z',
            paid_at: '2026-12-07T10:16:00.000Z',
            updated_at: '2026-12-08T09:00:00.000Z',
          },
          {
            id: 904,
            product_name: 'Medalha Milagrosa',
            quantity: 1,
            formatted_unit_price: 'R$ 25,00',
            formatted_shipping_cost: 'Grátis',
            formatted_total_amount: 'R$ 25,00',
            payment_method: 'pix',
            payment_status: 'pending',
            order_status: 'awaiting_payment',
            tracking_code: null,
            created_at: '2026-12-08T18:00:00.000Z',
            payment_payload: {
              qr_code: '000201PIX904',
              ticket_url: 'https://www.mercadopago.com.br/sandbox/payments/904/qr',
            },
          },
          {
            id: 905,
            product_name: 'Terço de Madeira',
            quantity: 1,
            formatted_unit_price: 'R$ 45,00',
            formatted_shipping_cost: 'Grátis',
            formatted_total_amount: 'R$ 45,00',
            payment_method: 'pix',
            payment_status: 'approved',
            order_status: 'paid',
            tracking_code: null,
            created_at: '2026-12-08T18:10:00.000Z',
            paid_at: '2026-12-08T18:11:00.000Z',
          },
          {
            id: 906,
            product_name: 'Imagem Nossa Senhora',
            quantity: 1,
            formatted_unit_price: 'R$ 120,00',
            formatted_shipping_cost: 'Grátis',
            formatted_total_amount: 'R$ 120,00',
            payment_method: 'credit_card',
            payment_status: 'approved',
            order_status: 'preparing',
            tracking_code: null,
            created_at: '2026-12-08T18:15:00.000Z',
            paid_at: '2026-12-08T18:16:00.000Z',
          },
        ],
      },
    }).as('getCustomerOrdersAccount');

    cy.visit('/minha-conta');
    cy.wait(['@getCustomerAuthAccount', '@getCustomerOrdersAccount']);

    cy.get('a.skip-link[href="#main-content"]').should('exist');
    cy.get('main#main-content').should('exist');

    // Alvos clicáveis >= 44px e affordance visível de links (DS-08 / PR-09)
    cy.contains('a', 'Voltar ao site').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    cy.contains('button', 'Sair da conta').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    cy.contains('button', 'Atualizar status').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    cy.window().then((win) => {
      const bodyColor = win.getComputedStyle(win.document.body).color;
      cy.contains('a', 'Abrir comprovante/QR no Mercado Pago').should(($el) => {
        const style = win.getComputedStyle($el[0]);
        expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
        expect(style.textDecorationLine).to.include('underline');
        expect(style.color).to.not.equal(bodyColor);
      });
    });

    const expectedOrderTrackingAndDates = [
      {
        id: 901,
        timeCount: 2,
        trackingText: 'Código de rastreio: BR123456789BR',
        cancelledPattern: /^Data do cancelamento:$/,
        paymentPattern: /^Data do pagamento:\s+\d{2}\/\d{2}\/\d{4} - \d{2}:\d{2}:\d{2}$/,
      },
      {
        id: 902,
        timeCount: 2,
        trackingText: 'Código de rastreio:',
        cancelledPattern: /^Data do cancelamento:\s+\d{2}\/\d{2}\/\d{4} - \d{2}:\d{2}:\d{2}$/,
        paymentPattern: /^Data do pagamento:$/,
      },
      {
        id: 903,
        timeCount: 1,
        trackingText: 'Código de rastreio: BR987654321BR',
        cancelledPattern: /^Data do cancelamento:$/,
        paymentPattern: /^Data do pagamento:$/,
      },
      {
        id: 904,
        timeCount: 1,
        trackingText: 'Código de rastreio: Aguardando pagamento',
        cancelledPattern: /^Data do cancelamento:$/,
        paymentPattern: /^Data do pagamento:$/,
      },
      {
        id: 905,
        timeCount: 2,
        trackingText: 'Código de rastreio: Aguardando postagem',
        cancelledPattern: /^Data do cancelamento:$/,
        paymentPattern: /^Data do pagamento:\s+\d{2}\/\d{2}\/\d{4} - \d{2}:\d{2}:\d{2}$/,
      },
      {
        id: 906,
        timeCount: 1,
        trackingText: 'Código de rastreio: Aguardando postagem',
        cancelledPattern: /^Data do cancelamento:$/,
        paymentPattern: /^Data do pagamento:$/,
      },
    ];

    expectedOrderTrackingAndDates.forEach(({ id, timeCount, trackingText, cancelledPattern, paymentPattern }) => {
      cy.get(`article[aria-label="Pedido #${id}"]`).within(() => {
        cy.get('time').should('have.length', timeCount);
        cy.get('time').first().then(($time) => {
          const datesRow = $time[0].parentElement.parentElement;
          const detailsGrid = datesRow.previousElementSibling;
          expect(detailsGrid.children[4].textContent).to.equal(trackingText);

          const children = [...datesRow.children];
          expect(children).to.have.length(3);
          expect(children[0].textContent.trim()).to.match(/^Data do pedido:\s+\d{2}\/\d{2}\/\d{4} - \d{2}:\d{2}:\d{2}$/);
          expect(children[1].textContent.trim()).to.match(cancelledPattern);
          expect(children[2].textContent.trim()).to.match(paymentPattern);
        });
      });
    });

    const assertOrderCardLayout = (orderId, width) => {
      cy.get(`article[aria-label="Pedido #${orderId}"] time`).then(($times) => {
        [...$times].forEach((timeNode) => {
          expect(timeNode.getBoundingClientRect().height, `data/hora em linha única (#${orderId} ${width}px)`).to.be.lessThan(32);
        });

        const datesRowEl = $times[0].parentElement.parentElement;
        const detailsGridEl = datesRowEl.previousElementSibling;
        const detailItems = [...detailsGridEl.children];
        const dateItems = [...datesRowEl.children];

        expect(detailItems).to.have.length(5);
        expect(dateItems).to.have.length(3);

        const detailRects = detailItems.map((el) => el.getBoundingClientRect());
        const dateRects = dateItems.map((el) => el.getBoundingClientRect());
        const paymentMethodRect = detailRects[3];

        if (width === 1440 || width === 1024) {
          expect(Math.abs(detailRects[0].top - detailRects[1].top), `linha 1 col 1-2 (#${orderId} ${width})`).to.be.at.most(4);
          expect(Math.abs(detailRects[1].top - detailRects[2].top), `linha 1 col 2-3 (#${orderId} ${width})`).to.be.at.most(4);
          expect(detailRects[3].top, `Forma de pagamento abaixo da linha 1 (#${orderId} ${width})`).to.be.at.least(detailRects[0].bottom - 2);
          expect(Math.abs(detailRects[3].top - detailRects[4].top), `Forma de pagamento e Rastreio na linha 2 (#${orderId} ${width})`).to.be.at.most(4);
          expect(dateRects[0].top, `Datas abaixo da linha Forma de pagamento (#${orderId} ${width})`).to.be.at.least(paymentMethodRect.bottom - 2);
          expect(Math.abs(dateRects[0].top - dateRects[1].top), `Data do pedido e cancelamento mesma linha (#${orderId} ${width})`).to.be.at.most(4);
          expect(Math.abs(dateRects[1].top - dateRects[2].top), `Data do cancelamento e pagamento mesma linha (#${orderId} ${width})`).to.be.at.most(4);
        } else if (width === 768) {
          expect(detailRects[1].top, `Frete abaixo de Quantidade (#${orderId} 768)`).to.be.at.least(detailRects[0].bottom - 2);
          expect(Math.abs(detailRects[1].top - detailRects[2].top), `Frete e Total na linha 2 (#${orderId} 768)`).to.be.at.most(4);
          expect(detailRects[3].top, `Forma de pagamento abaixo da linha 2 (#${orderId} 768)`).to.be.at.least(detailRects[1].bottom - 2);
          expect(Math.abs(detailRects[3].top - detailRects[4].top), `Forma de pagamento e Rastreio na linha 3 (#${orderId} 768)`).to.be.at.most(4);
          expect(dateRects[0].top, `Datas abaixo da linha Forma de pagamento (#${orderId} 768)`).to.be.at.least(paymentMethodRect.bottom - 2);
          expect(Math.abs(dateRects[0].top - dateRects[1].top), `Data do pedido e cancelamento mesma linha (#${orderId} 768)`).to.be.at.most(4);
          expect(Math.abs(dateRects[1].top - dateRects[2].top), `Data do cancelamento e pagamento mesma linha (#${orderId} 768)`).to.be.at.most(4);
        } else if (width === 375) {
          for (let i = 1; i < detailRects.length; i += 1) {
            expect(detailRects[i].top, `item detalhe ${i} empilhado (#${orderId} 375)`).to.be.at.least(detailRects[i - 1].bottom - 2);
          }
          expect(dateRects[0].top, `bloco datas abaixo dos detalhes (#${orderId} 375)`).to.be.at.least(detailRects[detailRects.length - 1].bottom - 2);
          for (let i = 1; i < dateRects.length; i += 1) {
            expect(dateRects[i].top, `item data ${i} empilhado (#${orderId} 375)`).to.be.at.least(dateRects[i - 1].bottom - 2);
          }
        }
      });
    };

    assertAcrossViewports('Visitante /minha-conta', (width) => {
      cy.contains('Conta vinculada ao Google').should('be.visible');
      cy.contains('O acesso a esta conta é feito pelo botão').should('be.visible').and(($hint) => {
        const rect = $hint[0].getBoundingClientRect();
        expect(rect.right, `hint Google sem corte horizontal (${width}px)`).to.be.at.most(width);
      });
      [901, 904, 905].forEach((orderId) => assertOrderCardLayout(orderId, width));
    });

    // Validação empírica da faixa estreita 641–680px em .orderDatesRow (C3-B01 / DS-10)
    [660, 645].forEach((narrowWidth) => {
      cy.viewport(narrowWidth, 800);
      assertNoHorizontalOverflow(`Visitante /minha-conta (${narrowWidth}x800)`);
      [901, 902].forEach((orderId) => {
        cy.get(`article[aria-label="Pedido #${orderId}"] time`).then(($times) => {
          const datesRowEl = $times[0].parentElement.parentElement;
          const dateItems = [...datesRowEl.children];
          const itemRects = dateItems.map((el) => el.getBoundingClientRect());
          [...$times].forEach((timeNode) => {
            const timeRect = timeNode.getBoundingClientRect();
            const parentRect = timeNode.parentElement.getBoundingClientRect();
            expect(
              timeRect.right,
              `sem corte horizontal do timestamp (#${orderId} ${narrowWidth}px)`
            ).to.be.at.most(parentRect.right + 1);
          });
          for (let i = 0; i < itemRects.length - 1; i += 1) {
            if (Math.abs(itemRects[i].top - itemRects[i + 1].top) <= 4) {
              expect(
                itemRects[i].right,
                `sem sobreposição entre colunas de data ${i}/${i + 1} (#${orderId} ${narrowWidth}px)`
              ).to.be.at.most(itemRects[i + 1].left + 1);
            }
          }
        });
      });
    });
  });

  it('Visitante (/checkout/[id]): skip-link, alvos >= 44px e zero overflow nos 4 viewports (formulário e PIX)', () => {
    cy.intercept('GET', '/api/customer/auth', {
      statusCode: 200,
      body: {
        authenticated: true,
        customer: {
          id: 10,
          name: 'Ana Silva',
          email: 'ana@exemplo.com',
          default_address: {
            cep: '01001-000',
            street: 'Praça da Sé',
            number: '100',
            complement: 'Apto 12',
            neighborhood: 'Sé',
            city: 'São Paulo',
            state: 'SP',
          },
        },
      },
    }).as('getCustomerAuthCheckout');

    cy.intercept('GET', '/api/checkout?productId=101', {
      statusCode: 200,
      body: {
        product: {
          id: 101,
          name: 'Terço de Madeira São Bento',
          price: 45,
          formatted_price: 'R$ 45,00',
          modality: 'internal',
          stock: 5,
          shipping_type: 'free',
          shipping_cost: 0,
        },
      },
    }).as('getCheckoutProduct');

    cy.intercept('POST', '/api/checkout', {
      statusCode: 201,
      body: {
        order: {
          id: 777,
          product_id: 101,
          product_name: 'Terço de Madeira São Bento',
          quantity: 1,
          formatted_unit_price: 'R$ 45,00',
          formatted_shipping_cost: 'Grátis',
          formatted_total_amount: 'R$ 45,00',
          payment_method: 'pix',
          payment_status: 'pending',
          order_status: 'awaiting_payment',
          payment_payload: {
            qr_code: '000201PIX777',
            ticket_url: 'https://www.mercadopago.com.br/sandbox/payments/777/qr',
          },
        },
      },
    }).as('createCheckoutOrder');

    cy.visit('/checkout/101');
    cy.wait(['@getCustomerAuthCheckout', '@getCheckoutProduct']);

    cy.get('a.skip-link[href="#main-content"]').should('exist');
    cy.get('main#main-content').should('exist');
    cy.contains('a', 'Voltar para Produtos Religiosos').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    cy.contains('a', /Minha Conta/).should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    cy.contains('button', 'Confirmar e Pagar').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });

    assertAcrossViewports('Checkout /checkout/101 (formulário)');

    cy.viewport(1440, 900);
    // B1/B3/B4: autoComplete no endereço, aria-describedby no CPF/CNPJ e radiogroup por teclado
    cy.get('#checkout-cep').should('have.attr', 'autocomplete', 'postal-code');
    cy.get('#payer-document').should('have.attr', 'aria-describedby', 'payer-document-helper');
    cy.get('[role="radiogroup"] [role="radio"]').first().should('have.attr', 'tabindex', '0');
    cy.get('[role="radiogroup"] [role="radio"]').eq(1).should('have.attr', 'tabindex', '-1');
    cy.get('[role="radiogroup"] [role="radio"]').first().focus();
    cy.get('[role="radiogroup"] [role="radio"]').first().trigger('keydown', { key: 'ArrowRight' });
    cy.get('[role="radiogroup"] [role="radio"]')
      .eq(1)
      .should('have.attr', 'aria-checked', 'true')
      .and('have.focus');
    cy.get('[role="radiogroup"] [role="radio"]').eq(1).trigger('keydown', { key: 'Home' });
    cy.get('[role="radiogroup"] [role="radio"]').first().should('have.attr', 'aria-checked', 'true').and('have.focus');

    cy.get('#payer-document').type('12345678909');
    cy.contains('button', 'Confirmar e Pagar').click();
    cy.wait('@createCheckoutOrder');

    cy.contains('button', 'Copiar código PIX').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    cy.contains('button', 'Verificar pagamento agora').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });
    cy.window().then((win) => {
      const bodyColor = win.getComputedStyle(win.document.body).color;
      cy.contains('a', 'Abrir comprovante/QR no Mercado Pago').should(($el) => {
        const style = win.getComputedStyle($el[0]);
        expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
        expect(style.textDecorationLine).to.include('underline');
        expect(style.color).to.not.equal(bodyColor);
      });
    });
    cy.contains('a', 'Acompanhar meu pedido em Minha Conta').should(($el) => {
      expect($el[0].getBoundingClientRect().height).to.be.at.least(44);
    });

    assertAcrossViewports('Checkout /checkout/101 (PIX gerado)');
  });
});
