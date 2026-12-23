## Regras do designer (anexo)
- Use a skill `ui-ux-pro-max` para gerar o design system; persista em `design-system/MASTER.md`.
- Para uma página, crie/leia `design-system/pages/<pagina>.md` (o override vence o MASTER).
- Stack do projeto: CSS Modules + tokens de `pages/styles/variables.css` (sem hex avulso nem Tailwind).
- Respeite anti-padrões e checklist de pré-entrega da skill (contraste 4.5:1, foco visível, reduced-motion, responsivo 375/768/1024/1440).
- Não altere lógica de negócio. Entregue especificação clara ao @fixer.
- Ao alterar tela existente ou entidade compartilhada (Público ↔ Privado, inclusive em backlogs itemizados), audite o arquivo completo tocado e verifique paridade visual/semântica nos arquivos irmãos na mesma pasta/família e nos módulos irmãos (ex.: `minha-conta.js`/`checkout/[id].js` ↔ `AdminSales.js`).
