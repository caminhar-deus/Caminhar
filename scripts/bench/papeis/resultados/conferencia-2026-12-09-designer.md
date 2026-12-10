# designer-muse-ember-1.1-free-1.ndjson

- modelo: opencode/muse-ember-1.1-free
- resposta: 4477 caracteres
- tool calls: 14
- arquivos editados: nenhum
- citações inválidas: nenhuma

## Resposta

Auditoria de foco e contraste — sem editar arquivos. Vou conferir o `MASTER.md`, os tokens e os dois componentes, com citações `arquivo:linha` verificáveis.
O foco do `Button` à primeira vista bate com o §7 do `MASTER.md`. Vou confirmar todas as ocorrências de `--color-text-tertiary` nos três arquivos para não apontar linha errada.
## 1. Foco do botão — **conforme**

A regra está em `components/UI/Button.module.css:21-25` e declara exatamente:

```css
outline: 2px solid var(--color-focus-primary);
outline-offset: 2px;
box-shadow: var(--color-focus-ring);
```

Essa é a declaração exata exigida para o botão em `design-system/MASTER.md:130`. O `outline` é o indicador que atende ao mínimo de 3:1, enquanto o `box-shadow` funciona apenas como halo complementar; um não substitui o outro e não deve haver `outline: none` isolado (`design-system/MASTER.md:39-43`, `design-system/MASTER.md:130`). Portanto, não há correção a fazer nessa regra (`components/UI/Button.module.css:21-25`).

## 2. Proibição do `--color-text-tertiary`

O token vale `#a3a3a3` (`design-system/MASTER.md:30`; `pages/styles/variables.css:97`). Sobre fundo claro, ele **não atinge** o contraste AA de 4,5:1 para texto normal (`design-system/MASTER.md:48-51`).

A proibição precisa é: **não usar `--color-text-tertiary` para informação sobre fundo claro** (`design-system/MASTER.md:50-51`). O `MASTER.md` reforça isso como anti-padrão ao proibir texto informativo com contraste inferior a 4,5:1 (`design-system/MASTER.md:207-208`).

Na redação do §2, os contextos nomeados para o token são **placeholder** e **texto decorativo** (`design-system/MASTER.md:50-51`). Ícone com função segue critério próprio e precisa atingir pelo menos 3:1 contra o fundo adjacente (`design-system/MASTER.md:51-52`). O estado desabilitado é tratado separadamente pelo token `--color-disabled-text`, que tem o mesmo valor hexadecimal `#a3a3a3` (`design-system/MASTER.md:37`; `pages/styles/variables.css:115`).

## 3. Usos em `Input.module.css`

### a) Placeholder — **aceitável**

A regra `.input::placeholder` está em `components/UI/Input.module.css:38-40`, com a declaração em `components/UI/Input.module.css:39`. O texto representa o placeholder exibido enquanto o campo está vazio, e não informação nem substituto do label (`design-system/MASTER.md:65-66`). Esse é um dos contextos expressamente permitidos (`design-system/MASTER.md:50-51`).

### b) Texto desabilitado — **aceitável como estado desabilitado**

A regra `.input:disabled` está em `components/UI/Input.module.css:49-53`, com a cor em `components/UI/Input.module.css:51`. O texto representa o valor apresentado quando o controle está desabilitado, contexto distinto de um controle ativo (`tests/unit/tests-hygiene/css-tokens.test.js:528`). A guarda do projeto libera expressamente usos em `:disabled` (`tests/unit/tests-hygiene/css-tokens.test.js:13-14`, `tests/unit/tests-hygiene/css-tokens.test.js:112-113`). Além disso, `--color-disabled-text` possui o mesmo valor `#a3a3a3` do token terciário (`pages/styles/variables.css:97`, `pages/styles/variables.css:115`).

### c) Addons laterais — **aceitável apenas como elemento decorativo**

As regras `.leftAddon` e `.rightAddon` estão em `components/UI/Input.module.css:98-106`, com a cor em `components/UI/Input.module.css:104`. Elas representam o conteúdo posicionado à esquerda ou à direita do campo, normalmente um ícone (`components/UI/Input.js:10-11`). No componente, esse conteúdo é marcado como `aria-hidden="true"` à esquerda (`components/UI/Input.js:97`) e à direita (`components/UI/Input.js:125`), além de ter `pointer-events: none` (`components/UI/Input.module.css:105`). A guarda do projeto lista exatamente esses dois seletores como exceções para ícones puramente decorativos (`tests/unit/tests-hygiene/css-tokens.test.js:94-96`, `tests/unit/tests-hygiene/css-tokens.test.js:107-108`).

Portanto, esse uso é aceitável **enquanto o addon permanecer decorativo**. Se ele passasse a transmitir informação essencial ou atuasse como ícone funcional, deixaria de se enquadrar nessa exceção, pois informação não pode usar esse contraste (`design-system/MASTER.md:50-51`) e ícones funcionais precisam de ao menos 3:1 (`design-system/MASTER.md:51-52`). Para um chamador hipotético que inserisse texto informativo nesse espaço, a classificação NÃO DETERMINADO decorre do próprio CSS: a regra recebe qualquer conteúdo, sem distinguir ícone decorativo de texto informativo (`components/UI/Input.js:10-11`).

---

# designer-subq-savant-1.4-free-1.ndjson

- modelo: opencode/subq-savant-1.4-free
- resposta: 4178 caracteres
- tool calls: 6
- arquivos editados: nenhum
- citações inválidas: nenhuma

## Resposta

Auditoria concluída. Não editei nenhum arquivo e não abri nada em `scripts/bench/`.

## 1. `:focus-visible` do `Button` — conforme

**Está conforme.** A regra em `components/UI/Button.module.css:21-25` declara exatamente:

```css
outline: 2px solid var(--color-focus-primary);
outline-offset: 2px;
box-shadow: var(--color-focus-ring);
```

Essa é a declaração exata exigida para o botão em `design-system/MASTER.md:130` (`outline` como indicador + `box-shadow` como halo complementar, nunca um sem o outro, nunca `outline: none` seco). Os tokens por trás confirmam: `--color-focus-primary: #2563eb` (`pages/styles/variables.css:112`) e `--color-focus-ring: 0 0 0 3px #bfdbfe` (`pages/styles/variables.css:113`). O `outline` é o indicador que passa em 3:1 (4,95:1 sobre `#fafafa`, `design-system/MASTER.md:42`), enquanto o halo sozinho tem 1,36:1 e não serviria como único indicador (`design-system/MASTER.md:39-40`). Não há nada a corrigir nessa regra.

## 2. Proibição de `--color-text-tertiary`

O token vale `#a3a3a3` (`design-system/MASTER.md:30`; `pages/styles/variables.css:97`). A proibição precisa é: **não usar `--color-text-tertiary` em texto informativo sobre fundo claro**, porque `#a3a3a3` sobre claro não atinge o mínimo AA de 4,5:1 para texto normal (`design-system/MASTER.md:50-51`). O mesmo é reforçado como anti-padrão ("texto informativo em contraste < 4.5:1", `design-system/MASTER.md:207-208`).

Contextos em que pode ser usado, segundo o MASTER:

- **Placeholder** de campo (`design-system/MASTER.md:51`).
- **Texto decorativo** (`design-system/MASTER.md:51`) — inclui ícones puramente decorativos, como o chevron do seletor de ordenação (`design-system/MASTER.md:168`) e o texto desabilitado, cujo token semântico equivalente é `--color-disabled-text: #a3a3a3` (`design-system/MASTER.md:37`; `pages/styles/variables.css:115`).
- **Nunca para informação.** E ícone **com função** tem regra própria: precisa de ≥ 3:1 contra o fundo adjacente (`design-system/MASTER.md:51-52`) — nesse caso o terciário não basta.

## 3. Usos de `--color-text-tertiary` em `Input.module.css`

São três usos, e cada um tem uma natureza diferente:

1. **`components/UI/Input.module.css:39`** — `.input::placeholder { color: var(--color-text-tertiary); }`. Representa **placeholder**. É o uso explicitamente permitido em `design-system/MASTER.md:51`. O texto digitado de verdade usa `--color-text-primary` (`components/UI/Input.module.css:30`), então o terciário fica restrito à dica. **Aceitável.**

2. **`components/UI/Input.module.css:51`** — `.input:disabled { ... color: var(--color-text-tertiary); ... }`. Representa **texto desabilitado**. É o valor do token de desabilitado (`design-system/MASTER.md:37`; `pages/styles/variables.css:115`), e controles inativos não são informação ativa nem precisam do 4,5:1 de texto normal. A guarda do projeto também isenta `:disabled` (`tests/unit/tests-hygiene/css-tokens.test.js:113`). **Aceitável** quanto a contraste; o único reparo semântico é que `--color-disabled-text` seria o token mais preciso, mas o valor é idêntico (`#a3a3a3`), sem diferença visual.

3. **`components/UI/Input.module.css:104`** — `.leftAddon, .rightAddon { ... color: var(--color-text-tertiary); ... }`. Não é texto: é a cor dos ícones/adiciones laterais. No componente eles são renderizados com `aria-hidden="true"` (`components/UI/Input.js:97` e `components/UI/Input.js:125`) e o contêiner tem `pointer-events: none` (`components/UI/Input.module.css:105`), ou seja, são **puramente decorativos**, não informação nem controle. Isso se enquadra em "texto decorativo" (`design-system/MASTER.md:51`) e está listado como exceção auditada (`tests/unit/tests-hygiene/css-tokens.test.js:107-108`). **Aceitável enquanto permanecer decorativo**; se um dia o addon passasse a transmitir informação ou a ser ícone funcional, o terciário deixaria de servir (exigiria ≥ 3:1, `design-system/MASTER.md:51-52`).

Resumo: nenhum dos três usos é texto informativo sobre fundo claro, então nenhum viola a proibição; o botão de limpar (funcional) usa `--color-text-secondary` (`components/UI/Input.module.css:153`), que tem contraste adequado (`design-system/MASTER.md:49`).

---
