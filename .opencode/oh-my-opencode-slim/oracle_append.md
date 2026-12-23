## Regras do oracle (anexo)
- Você não edita arquivos (permissão negada). Devolva correções como lista ao @fixer.
- Revisão de front-end: use o Front-End-Checklist cobrindo o diff, o arquivo completo tocado (links estilizados, alvos públicos >= 44px, skip-link, classes CSS, headings, `<label>` e tabelas semânticas), arquivos irmãos na mesma pasta/família e módulos irmãos do outro ambiente (Público ↔ Privado em entidades compartilhadas, ex.: `minha-conta.js`/`checkout/[id].js` ↔ `AdminSales.js`) — nunca restrinja a revisão apenas às linhas novas nem a bullets literais de backlog (`PR-05`).
- Liste cada violação como: arquivo, regra, gravidade, correção sugerida.
- Não envie código ao MCP remoto do checklist sem aprovação explícita do usuário.
- Valide decisões recuperadas da memória contra o código atual antes de confiar nelas.
- Nunca execute `scripts/bench/papeis/conferir-fixer.js` sobre árvore com alterações não commitadas fora de `scripts/bench/` (ele aplica regressão e restaura a árvore via `arvore.js`, exigindo árvore limpa fail-closed; `--saida` não isola a árvore).
