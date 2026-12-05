# ADR-0050: Chrome for Testing como navegador padrão do Cypress

- **Status:** Aceito
- **Data:** 2026-12-04
- **Decisores:** dono do projeto
- **Relacionados:** [`../../cypress.config.js`](../../cypress.config.js), [`../../scripts/cypress/chrome-for-testing.js`](../../scripts/cypress/chrome-for-testing.js), [`../../scripts/cypress/install-chrome-for-testing.js`](../../scripts/cypress/install-chrome-for-testing.js), [`../../.github/workflows/e2e.yml`](../../.github/workflows/e2e.yml), [`../../docs/PROJECT_cypress.md`](../../docs/PROJECT_cypress.md), ADR-0006

## Contexto

O projeto roda o E2E com **Cypress 16.5.0** sem escolher navegador: nenhum
`--browser`, nenhum `defaultBrowser` no `cypress.config.js`, nenhuma variável de
ambiente de seleção. Sem escolha explícita, o Cypress usa o **Electron** embutido
no próprio pacote — e o Cypress 16.x passou a imprimir em cada execução:

```text
Warning: The Electron browser is deprecated as a test browser and will be
removed in a future version of Cypress.
```

O aviso estava registrado como "não bloqueante e apenas monitorado" em
`docs/retorno_da_semana.md`. A máquina local não tem Chrome, Chromium nem Brave
reconhecido pelo Cypress (`npx cypress info` → *Detected no known browsers
installed*), então trocar o navegador exige instalar um binário — e a CI precisa
do mesmo binário para que local e runner executem o mesmo navegador.

A documentação oficial do Cypress recomenda o **Chrome for Testing**: build do
Chromium publicada pela Google especificamente para automação, com versão
pinada, sem auto-atualização, distribuída em
`storage.googleapis.com/chrome-for-testing-public/<versão>/<plataforma>/`.

## Decisão

Vamos usar o **Chrome for Testing** como navegador padrão do Cypress, com versão
pinada no repositório.

1. `scripts/cypress/chrome-for-testing.js` centraliza a versão
   (`CHROME_FOR_TESTING_VERSION = '158.0.8127.107'`), o mapeamento
   plataforma/arquitetura → identificador publicado, a URL oficial e a resolução
   do executável no cache local (`.cache/chrome-for-testing/<versão>/`, fora do
   Git).
2. `scripts/cypress/install-chrome-for-testing.js`
   (`npm run cypress:install-browser`) baixa o zip em streaming, extrai numa
   pasta temporária, valida o próprio executável com `--version` e só então
   promove a instalação. É idempotente; `--force` reinstala.
3. `cypress.config.js` define `defaultBrowser` com o caminho absoluto do
   executável quando ele existe e, em `setupNodeEvents`, **lança erro**
   orientando a instalação quando não existe. A checagem não roda no
   carregamento do módulo porque ferramentas estáticas (o Knip, no job
   `coverage-report`) importam a config para localizar os specs e não instalam
   o navegador. Assim `cypress run`, `cypress open`, `npm run test:e2e`,
   `test:e2e:record` e o `npx cypress run` do E2E isolado usam o mesmo navegador
   e nenhum deles roda testes no Electron sem o binário.
4. `.github/workflows/e2e.yml` roda `npm run cypress:install-browser` depois do
   `npm ci`, sem cache de navegador.

## Alternativas consideradas

- **Manter o Electron até a remoção anunciada:** descartada — o aviso é ruído
  permanente no log e o navegador tem data de remoção; migrar depois custaria o
  mesmo trabalho com menos tempo de validação.
- **Detectar um Chrome/Chromium do sistema pelo PATH (`--browser chrome`):**
  descartada — a máquina local não tem navegador conhecido e a CI também não;
  depender do que está instalado na máquina torna o resultado não determinístico
  e a versão do navegador varia entre ambientes.
- **Instalar o Chrome for Testing no CI com `browser-actions/setup-chrome` e
  passar o caminho por variável de ambiente:** descartada — o caminho do binário
  ficaria só na CI, a execução local continuaria sem navegador e a versão
  passaria a viver no workflow em vez de num único ponto do repositório. O
  instalador próprio mantém local e CI com o mesmo pin e a mesma validação.
- **Usar `@puppeteer/browsers` como dependência para baixar/resolver o
  binário:** descartada — adicionaria uma dependência de produção de terceiros
  (e alteração de `package-lock.json`) para uma operação de 100 linhas que o
  Node já resolve com `fetch` + `unzip`/`tar`.
- **Cachear `.cache/chrome-for-testing` no GitHub Actions:** descartada por ora —
  208 MB vindos do bucket oficial são mais baratos que salvar/restaurar ~410 MB
  extraídos, e o cache do Actions é imutável: um snapshot parcial envenenaria as
  execuções seguintes até a key mudar. Se o tempo de instalação passar a pesar,
  a decisão pode ser revista com medição.

## Consequências

### Positivas

- O aviso de depreciação do Electron desaparece e a suíte roda num navegador com
  suporte garantido pelo Cypress.
- Local e CI executam **a mesma versão** de navegador, pinada e validada; um bump
  é uma linha e invalida cache/download automaticamente.
- A falha é fechada e autoexplicativa: sem navegador instalado, o erro diz
  exatamente o comando que resolve, em vez de cair silenciosamente no Electron
  (`cypress run`) ou em outro navegador (`cypress open`).
- Nada de binário no repositório: o cache fica em `.cache/`, já ignorado.

### Negativas e riscos

- Um passo manual (`npm run cypress:install-browser`) é obrigatório antes do
  primeiro run local; sem ele, o `setupNodeEvents` aborta a execução com a
  mensagem orientativa (a config continua importável por ferramentas estáticas,
  que não instalam o navegador).
- O pin envelhece: a versão precisa ser atualizada de tempos em tempos para
  acompanhar correções de segurança e o suporte do Cypress.
- O Chrome for Testing não se auto-atualiza — é o comportamento desejado, mas
  significa que uma falha de segurança do Chromium só é corrigida com bump
  explícito.
- A migração troca o caminho de rede do Cypress (Electron usava o *legacy
  network path*; Chrome usa o *native browser network* por padrão), o que pode
  alterar o comportamento de `cy.intercept` em specs que dependem dele. A suíte
  completa foi executada após a troca (39/39) justamente para cobrir esse risco.

## Revisão

Reavaliar quando: (a) o Cypress remover o Electron de vez (o pin deixa de ser
opcional); (b) uma versão do Chrome for Testing quebrar a suíte ou o Cypress
anunciar incompatibilidade com a versão pinada; (c) o tempo do step
`Install Chrome for Testing` na CI justificar um cache medido.
