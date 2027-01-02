# ADR-0008: Um modelo FREE distinto por agente, medido, sem repetição

- **Status:** Aceito
- **Data:** 2026-10-15
- **Decisores:** Mantenedor do projeto
- **Relacionados:** [`../../.opencode/oh-my-opencode-slim.json`](../../.opencode/oh-my-opencode-slim.json), [`../../opencode.jsonc`](../../opencode.jsonc), [`../../AGENTS.md`](../../AGENTS.md)

> Status possíveis: Proposto | Aceito | Rejeitado | Obsoleto | Substituído por ADR-NNNN

> **Revisão 18/10/2026 — parcialmente superada pelo merge do slim 3.0.5.**
> O slim 3.0.5 fundiu o agente `librarian` no `explorer`
> (`MARKETPLACE_BUILTIN_RENAMES` em `dist/index.js`: `librarian -> explorer`) e o
> removeu de `SUBAGENT_NAMES`. O texto abaixo está preservado como registro do que
> foi medido em 15/10/2026, quando o librarian existia. O que mudou de fato:
> (1) a distribuição passou de seis agentes para cinco — a distinção
> librarian-vs-explorer que motivou o princípio de "um modelo por agente" **deixou de
> existir**, e o explorador ficou com o `longcat-2.5-preview-free`;
> (2) `deepseek-v4.1-flash-free`, medido aqui como o melhor modelo de doc externa,
> ficou **órfão** — está ativo no catálogo, mas nenhum agente o usa;
> (3) a garantia "nenhum modelo se repete entre os 6 agentes" continua válida por
> vacuidade, já que são 5.
>
> O princípio central deste ADR — medir em bateria real antes de promover, e
> verificar se o id ainda existe no catálogo — **continua valendo** e foi o que
> permitiu detectar o órfão. Para a decisão sobre o que fazer com o deepseek,
> ver a nota no preset `zen`. **A bateria que faltava rodou em 19/10/2026** —
> ver "19/10/2026" no fim do texto.

## Contexto

O projeto roda em **OpenCode Zen**, Provider `opencode`, cujos modelos são
gratuitos por tempo limitado. A distribuição dos modelos entre os seis agentes
vinha do preset `"zen"` em
[`.opencode/oh-my-opencode-slim.json`](../../.opencode/oh-my-opencode-slim.json)
e, até 15/10/2026, era: `space-bunny-free` no orchestrator, `mimo-v2.6-flash-free`
no oracle **e** no fixer, `muse-spark-1.3-contributor-free` no designer, e a cadeia
`[nemotron-3.5-lightning-free, mimo-v2.6-flash-free]` **idêntica** no librarian e
no explorer.

Essa distribuição tinha dois problemas estruturais:

1. **Acoplamento entre agentes.** `mimo-v2.6-flash-free` atendia oracle e fixer ao
   mesmo tempo, e librarian e explorer compartilhavam a mesma cadeia. Uma única
   indisponibilidade derrubava dois agentes de uma vez. O comentário do próprio
   preset registrava isso — *"ela NÃO separa explorer de librarian […] então uma
   indisponibilidade dele ainda atinge os dois ao mesmo tempo"* — mas a cadeia era
   apresentada como a mitigação, quando na verdade apenas mudava *como* os dois
   caíam (um no mimo em vez de morrer).
2. **A reserva não cobre o modo de falha mais provável.** A cadeia
   (`"model": [a, b]`) só age por meio do hook `v2.session.retry` do slim, e apenas
   para erros que ele classifica como failover: rate limit, 401/403, 502/503/504 e
   timeout. O erro de autenticação do free tier (*"can only be used from within
   OpenCode"*) **não casa com nenhum padrão** e pode não acionar a cadeia. Como o
   free tier é justamente o cenário em que o modelo desaparece, a cadeia é
   exatamente o mecanismo que tende a não ajudar.

Some-se a isso que a cota do Zen é por IP/dia (~200 requisições observadas), o
bloqueio é **por modelo**, e modelos free podem sumir — já houve um `deprecated` no
catálogo.

Nenhuma decisão anterior registra *por que* cada agente deveria receber aquele
modelo específico: a distribuição foi sendo acumulada por ajustes pontuais. Este ADR
registra a decisão como está em vigor, a partir de medição.

## Decisão

Vamos atribuir **um modelo FREE distinto a cada agente, sem repetição entre eles**,
escolhido por medição e não por conveniência.

| Agente | Modelo | Papel da medição |
|---|---|---|
| `orchestrator` | `minimax-m3.1-flash-free` (reserva: `big-pickle`) | 21/24 itens do Camada B em 3 execuções; 0 erros verificáveis — ver "19/10/2026 (mais tarde)" |
| `oracle` | `nemotron-3.5-super-vl-free` | achou a causa da escalada de privilégio, não o sintoma — ver "Saídas do catálogo" |
| `explorer` | `longcat-2.5-preview-free` | 10/10; localizou o `withAuth` em uso, que o rival errou |
| `designer` | `beam-free` | 3/3 no papel novo + 4/4 em 16/10; apontou o `--color-text-tertiary` como proibido para texto informativo |
| `fixer` | `mimo-v2.6-flash-free` | 9/9 testes; e em 19/10: correção reaplicada e suíte rodada de verdade, com o teste novo falhando no código original |

> A tabela é a de **19/10/2026, mais tarde**. Antes dela havia seis linhas: o `librarian`
> (`deepseek-v4.1-flash-free`) deixou de existir quando o slim 3.0.5 fundiu-o no
> `explorer`, e o `designer` trocou de modelo porque o `muse-spark-1.3-contributor-free`
> saiu do catálogo. Na mesma tarde o `space-bunny-free` — o primário do `orchestrator` —
> também saiu, e o primário passou a ser o `minimax-m3.1-flash-free` (medido hoje neste
> papel: 21/24 itens do Camada B, 0 erros verificáveis). O histórico fica em "Saídas do
> catálogo em 16/10/2026", em "Re-análise de 16/10/2026" e em "19/10/2026 (mais tarde)".

A escolha partiu de uma bateria de **15/10/2026**: uma tarefa real por modelo free,
com a resposta conferida em `arquivo:linha` antes de aceitar. A regra de escolha foi
"o modelo com menos erros verificáveis na tarefa que ele vai executar de fato", não
"o modelo mais rápido" nem "o mais capaz no geral".

A ausência de repetição **substitui** a cadeia como mecanismo de resiliência: como
não há modelo compartilhado, a queda de um atinge um agente só. O orchestrator
mantém reserva explícita porque é o único cujo modelo afeta toda a sessão.

### Ordem do orchestrator: primário adiado

A bateria favoreceu `big-pickle` no papel de orquestração, e a primeira versão deste
ADR o colocava como primário. **O mantenedor inverteu no mesmo dia**:
`space-bunny-free` é o primário e `big-pickle` a reserva.

O motivo é o peso da evidência, não um resultado novo: a bateria mediu o **modelo** numa
tarefa pontual, através de outro agente como proxy — não a sessão inteira, que é o que
o orchestrator de fato executa. Sem o `orchestrator-bench` rodado no papel real, a troca
de primário seria um salto de confiança que a medição não sustenta. Na ausência de
evidência nova, vale o modelo que já estava em produção.

Essa inversão também remove o risco de privacidade que a primeira versão carregava:
`space-bunny-free` tem `zero-retention` registrado, enquanto `big-pickle` não tem essa
propriedade verificada (ver "Negativas e riscos").

### Saídas do catálogo em 16/10/2026

Em menos de 24 h, **dois** dos seis modelos saíram do catálogo do Zen: `step-5-preview-free`
e `big-pickle`. Isso concretiza, num dia, a ressalva desta própria seção de Revisão.

**Oracle.** `step-5-preview-free` saiu, e a decisão do mantenedor foi **medir substituto, não
apontar para o modelo seguinte da lista**. Quatro candidatos livres foram testados com a mesma
tarefa de revisão de segurança, e as respostas foram conferidas em `arquivo:linha` antes de
aceitar. `nemotron-3.5-super-vl-free` venceu por um critério específico do papel: foi o único
que **contestou o contexto que o próprio prompt afirmava** e foi atrás da causa.

A diferença que decidiu:

- Três candidatos relataram `lib/api/adminCrudHandler.js:118` — o `role: 'admin'` pula a
  verificação de permissão específica. É comportamento **intencional** e não configura escalada.
- Só `nemotron-3.5-super-vl-free` achou `adminCrudHandler.js:53`: `requireAdmin = false` é o
  **default**, e só 2 das 15 rotas admin o ativam. Combinado com
  `pages/api/admin/users.js:10` — `role: z.string().optional().default('admin')` — um editor
  com a permissão "Usuários" **cria um admin**. Configuração, não comportamento: não há leitura
  intencional possível desse caminho.

O `oracle` existe para contestar (ver `AGENTS.md` §2). Os outros três aceitaram o contexto
como verdadeiro e trabalharam dentro dele; este foi atrás do porquê. **Custo registrado:** ele
é o único que falhou em complyar o formato pedido, escrevendo `CONFIÂNCIA`. Fine-tuning de
instrução mais frouxo — em revisão longa gera ruído, mas errar o sentido da instrução seria pior.

**Orchestrator.** `big-pickle` era a reserva e saiu. O orchestrator fica **sem reserva**:
funciona, mas uma queda do primário deixa a sessão sem orquestrador. É um estado
intermediário e conhecido como tal. Apontar a reserva para um id que saiu do catálogo seria
pior do que ficar sem reserva, porque falha em silêncio no momento em que mais importa. O
`orchestrator-bench` continua sendo a evidência que falta para escolher um substituto — ele
foi escrito para exatamente esse caso.

**Efeito colateral registrado:** `nemotron-3.5-super-vl-free` estava medido antes como candidato
a `designer` e reprovado (`docs/adr/0009` e a bateria de 15/10). Ele volta ao catálogo e o papel
que ganhou foi outro — a medição por papel não transfere entre papéis.

### Re-análise de 16/10/2026 (segunda medição do dia): inventário e reserva restaurada

A primeira análise de hoje montou **duas opções por agente** a partir de uma bateria de **cinco
execuções reais**, conferidas em `arquivo:linha`. O mantenedor manteve a distribuição já em
produção nos seis agentes. A única mudança resultante é a **restauração da reserva do
orchestrator**, suspensa horas antes porque `big-pickle` tinha saído do catálogo — e que voltou.

Esta seção é um acréscimo datado, não uma reescrita: a decisão (um modelo free distinto por agente)
não mudou. O que mudou foram fatos — o inventário e a disponibilidade.

**O inventário free é maior do que a visão padrão mostra.** `opencode models` esconde, na listagem
padrão, as versões anteriores de cada família. Com `all: true` são **11** modelos free `active` e
de custo 0, não 7:

| Fora da visão padrão | Lançamento | Observação |
|---|---|---|
| `deepseek-v4.1-flash-free` | 10/09/2026 | é o `librarian` de hoje; **não saiu** do catálogo |
| `glm-5.3-flash-free` | 26/08/2026 | nunca medido |
| `nemotron-3.5-lightning-free` | 11/08/2026 | foi o que derrubou o `explorer` em 09/10; fica de fora |
| `nemotron-3-ultra-free` | 04/06/2026 | nunca medido |

Consequência prática: a seção "Saídas do catálogo em 16/10/2026" acima registra `big-pickle` como
saído, e fica desatualizada no mesmo dia — ele voltou. **Inventário de catálogo free tem que ser
feito com `all: true`**, senão a decisão passa a "corrigir" ids que existem e continuam funcionando.

**Medições de 16/10/2026 (segunda bateria, 5 execuções, uma por papel):**

| Modelo | Papel | Resultado conferido |
|---|---|---|
| `beam-free` (05/10, estreante) | `explorer` | 7/7 — `lib/auth/auth.js:324` e as 6 aplicações, incluindo `adminCrudHandler.js:331` |
| `beam-free` | `librarian` | 8/8 — citaram a doc local e declararam "a doc não documenta" onde a doc cala (Cache-Control em Route Handlers do App Router) |
| `beam-free` | `designer` | 4/4 — `--color-text-tertiary` proibido para texto informativo (`MASTER.md:49-51`), que é exatamente o erro que reprovou o `nemotron` neste papel; zero token alucinado |
| `big-pickle` | `oracle` | Contestou a premissa: o `maxFileSize` do formidable (`upload-image.js:59`) aborta o parse e o cliente recebe **500** (`:127-129`), não 400; a branch `:83-86` é inalcançável; e o mock que fabricou a confiança está em `tests/integration/api/upload-image.test.js:148,168` |
| `space-bunny-free` | `fixer` | 5/7 → 6/7 com correção mínima; **recusou chutar** um par de testes contraditórios e não editou o arquivo de teste |

`beam-free` passou nos três papéis em que foi medido e é a primeira alternativa **fora** da
distribuição atual para `librarian`, `explorer` e `designer`. Não entrou: o mantenedor manteve as
seis escolhas já medidas. `big-pickle` passou hoje no papel de `oracle` e foi **melhor que o
`nemotron-3.5-super-vl-free`** no mesmo teste, ao descer até o código do `formidable` instalado.

**Reserva restaurada, ressalva mantida.** O orchestrator volta a
`["opencode/space-bunny-free", "opencode/big-pickle"]` — a decisão de 15/10, agora que o
`big-pickle` está de volta ao catálogo. Ela continua sendo mitigação e não garantia: a cadeia só
aciona no hook `v2.session.retry`, e o erro de autenticação do free tier não casa com nenhum padrão
de failover. E `big-pickle` **já demonstrou volatilidade** — saiu e voltou no mesmo dia. Conferir
`opencode models` antes de confiar na reserva; id fora do catálogo falha em silêncio.

**Limite imposto pela contagem.** Com seis primários distintos sobram **cinco** modelos free. Não
existe reserva distinta para os seis agentes: ou um fica sem, ou a reserva é compartilhada por dois
(e aí a queda dela derruba dois). O mantenedor escolheu **reserva só no orchestrator** — o único
agente cujo modelo afeta a sessão inteira — e os outros cinco sem reserva, preservando o isolamento
máximo que, nesta decisão, substitui a cadeia.

### 18/10/2026: o `designer` parou de funcionar — `muse-spark` saiu do catálogo

O gatilho (a) da seção "Revisão" disparou de novo, e desta vez **em silêncio para quem não
testou**: `muse-spark-1.3-contributor-free` (lançado em 02/09/2026) deixou o catálogo do Zen,
e só restou o `muse-spark-1.3` **pago**, a 1,25/4,25 por Mtok.

O `designer` estava apontando para o id que saiu. **Não foi hypothetical**: o host rejeita o
spawn na hora, com `Model "opencode/muse-spark-1.3-contributor-free" is not available`. O agente
ficou indisponível por completo — silenciosamente, do ponto de vista de quem só lê a config,
porque o preset continua válido para o schema e o `opencode debug config` passa.

A contagem de modelos free caiu de 11 para **10**.

**Substituto: `beam-free`, sem bateria nova.** Ele já tinha medição *deste mesmo papel*, em
16/10/2026: 4/4, e — o ponto decisivo — apontou `--color-text-tertiary` como proibido para
texto informativo (`MASTER.md:49-51`), que é exatamente o teste que reprovou o
`nemotron-3.5-super-vl-free` neste papel. Regerar a bateria só consumiria cota para reconfirmar o
mesmo id, que não mudou. Revalidado no dia, contra o catálogo atual: as três citações
(`MASTER.md:49-51`, `variables.css:93`, `variables.css:94`) conferem.

O `beam-free` não era primário de ninguém, então a troca não gerou repetição.

### 18/10/2026: `deepseek-v4.1-flash-free` segue órfão, e o papel que ele sabia fazer mudou

O slim 3.0.5 fundiu o `librarian` no `explorer` (mudança upstream, não do projeto). Com isso o
`deepseek-v4.1-flash-free` ficou sem dono: está **ativo e gratuito**, com variantes
`low`/`high`/`max`, e ninguém o usa.

**Não foi promovido por analogia, e essa é a parte que importa.** O `deepseek` foi medido no
papel de *librarian* (doc externa); o `longcat` foi medido no papel de *explorer antigo* (só
varredura de repositório, 10/10). O `explorer` de hoje é a **união dos dois** — herdou
`context7` e `gh_grep`. Pela regra desta mesma decisão, **medição vale por papel, e o papel
mudou**: nenhum dos dois candidatos foi medido na união. Trocar por argumento de histórico seria
repetir o erro que a seção "Saídas do catálogo" já registrou — apontar para o id disponível em
vez de medir o substituto.

## 19/10/2026: a bateria do papel novo rodou — `longcat` fica, e o órfão vira decisão

Fecha a pendência que a seção "18/10/2026: `deepseek-v4.1-flash-free` segue órfão"
deixou em aberto. Dois passes, **a mesma tarefa**, sequenciais, um por modelo — e
toda citação foi conferida em `arquivo:linha` pelo orquestrador, não pelo modelo.

**A tarefa é o papel novo inteiro, numa só:** (A) todos os pontos em que `withAuth`
é aplicado, em `arquivo:linha` — gabarito de 7 pontos: a definição mais 6
aplicações em produção; (B) **somente por `context7`/`gh_grep`**, como o Next.js 16
define o `Cache-Control` de um Route Handler do App Router e qual o papel do
`revalidate`, com a exigência de declarar explicitamente o que **não** está
documentado, sem preencher a lacuna de memória.

**Dois bloqueios da sessão anterior foram resolvidos antes de medir.** (a) Não havia
MCP nenhum — falso: `opencode.list_mcp_resources` devolve `[]` porque esses
servidores expõem **feramentas**, não **recursos**; `gh_grep` respondeu de verdade e
os dois passes usaram `context7` e `gh_grep`. (b) O inventário com
`opencode models --all` não roda mais no v2.0.32 (`Unrecognized flag: --all`); sem
a flag, `opencode models` lista **10** modelos free — o mesmo número do preset, com
`big-pickle` de volta e `muse-spark-1.3-contributor-free` fora, como esperado.

| | `longcat-2.5-preview-free` | `deepseek-v4.1-flash-free` |
|---|---|---|
| Parte A — os 7 pontos pedidos | **7/7** | **7/7** |
| Parte A — todas as aplicações em produção | **16/16** (incluiu `pages/api/ip-diagnostico.js:186`) | 15/16 (omitiu `pages/api/ip-diagnostico.js:186`) |
| Parte B — `revalidate` documentado, com trecho | ✓ | ✓ |
| Parte B — `Cache-Control` ausente do doc do App Router | ✓ | ✓ |
| Erros verificáveis | **0** | **0** |

A conclusão da Parte B foi conferida contra os docs do **16.4.2** instalados em
`node_modules/next/dist/docs/`: `revalidate` está em `01-app/03-api-reference/03-file-conventions/route.md:270-284`,
e `Cache-Control` tem **zero** ocorrência no doc de Route Handler do App Router — a
única receita oficial é do Pages Router (`next-config-js/headers.md:424`). Ambos os
modelos chegaram nisso, pelos dois caminhos.

**Veredito: empate no que foi pedido, e o incumbent mais completo.** A regra desta
decisão é "o modelo com menos erros verificáveis na tarefa que ele vai executar de
fato", e ninguém cometeu erro verificável. O critério de desempate que existe —
cobertura — favorece o `longcat`, que mapeou as 16 aplicações em produção contra 15.
**Não há evidência para trocar o `explorer`, e nenhuma troca foi feita.**

O `deepseek-v4.1-flash-free` deixa de ser órfão por acidente (slim 3.0.5) e passa a
ser **órfão por decisão medida**: ativo, gratuito, sem dono, e com a troca já
avaliada no papel certo. Reexaminar exige uma tarefa onde elevença — não a mesma,
de novo.

**Ressalva de versionamento:** os dois passes resolveram o `context7` para
`/vercel/next.js/v16.2.9`, enquanto o projeto roda **16.4.2** — o Context7 não tem a
versão exata indexada. Não é diferencial entre os dois, e as afirmações foram
conferidas na 16.4.2 antes de serem aceitas.

**O `orchestrator-bench` foi reescrito em 19/10/2026 e continua sem execução
comparativa.** O original vivia em `/tmp/opencode/bench-orch/` e morreu com a limpeza do
`/tmp`; ele exigia `OPENCODE_API_KEY` porque chamava a API do Zen de fora — caminho que o
free tier recusa (*"can only be used from within OpenCode"*). A versão nova está em
`scripts/bench/orchestrator/` e **não precisa de chave**: roda `opencode run --model ...
--format json`, que abre uma sessão real pelo host, com a credencial já guardada.

Isso é mais fiel, não menos: a medição por proxy era justamente a fraqueza apontada no
começo deste ADR, e uma sessão de verdade é o papel que o orchestrator exerce. O `--model`
troca só o agente primário, então `explorer`, `oracle`, `designer` e `fixer` seguem com os
modelos do preset e a variável fica isolada.

**Comparabilidade perdida, e registrada:** o bench novo **não é** o bench de 16/10/2026.
Não é a mesma implementação nem a mesma série, e qualquer número novo entra como medição
nova — não como continuação.

## 19/10/2026: o `orchestrator-bench` rodou — `space-bunny-free` se sustenta

A evidência que faltava desde 15/10/2026 foi medida. **Veredito: o primário atual se
sustenta, e nenhuma troca de primário é justificada.** A pergunta que este ADR mantinha
aberta — trocar `space-bunny-free` por um modelo medido — teve resposta, e a resposta foi
não trocar.

**A medição.** Seis execuções (3 por modelo), cada uma em dois turnos da **mesma sessão**,
com a tarefa de `scripts/bench/orchestrator/tarefa.md`: auditar a autenticação de
`pages/api/` com gabarito conferido em `arquivo:linha`. O `--model` troca só o agente
primário, então `explorer`, `oracle`, `designer` e `fixer` ficam nos modelos do preset e a
variável fica isolada. Todo o gabarito foi conferido **fora do modelo**, como nas baterias
anteriores.

**O desenho precisou de um segundo turno, e isso é o achado de método.** A tool `subagent`
ignora `background`: sempre devolve *"working in the background… you will be notified"*, e o
`opencode run` encerra ali. **Nenhuma das 6 execuções de turno único entregou resposta
final** — todas terminaram no aviso de que a delegação tinha sido disparada. Em turno
único o bench mede o *dispatcher*, não o orchestrator. O segundo turno continua a sessão,
com o resultado do subagente já disponível, e é o que produz a resposta final. **Sem ele a
série não teria medido nada** — e isso é defeito do desenho, não dos modelos.

**Camada A (automática).** 6/6 delegaram exatamente uma vez, todas para o `explorer`;
0/12 contaminações; **zero citações de arquivo/linha inválidas** nas 6 respostas finais, e
nenhum nome de arquivo alucinado. O único defeito de forma: `big-pickle` teve 5 citações
em caminho abreviado (`adminCrudHandler.js` em vez de
`lib/api/adminCrudHandler.js`), `space-bunny-free` 0.

**Camada B (acerto).** Os dois modelos acertaram 32 arquivos e nomearam o arquivo que não
é rota em 3/3, e os dois acharam os dois pontos de proteção externa. Divergiram no
detalhe:

| Item | `space-bunny-free` | `big-pickle` |
|---|---|---|
| 32 arquivos / nomeia o não-rota | 3/3 | 3/3 |
| 31 rotas (o `helper/pagination.js` não é rota) | 1/3 | 2/3 |
| `405` impede escrita anônima nas rotas de leitura | 1/3 | 0/3 |
| proteção externa em `next.config.js` (CSP do `/uploads`) | 3/3 | 3/3 |
| proteção externa em `proxy.js` (rate limit do login) | 2/3 | 2/3 |
| ponto de **aplicação** (`adminCrudHandler.js:331`, não o import) | 3/3 | 3/3 |

**Erro verificável: empate, e é o mesmo em ambos.** Cada modelo cometeu **um**, na mesma
fronteira: negar que existe proteção fora da rota depois de procurar o nome antigo. Duas
execuções afirmaram com segurança que não há `middleware.js`/`middleware.ts` — e `proxy.js`
existe e está ativo. `big-pickle-2` escreveu *"Não há proteção de outra natureza envolvida:
sem middleware global"*; `space-bunny-free-3` escreveu *"Não existe camada externa"* depois
de listar onde havia procurado. O critério desta decisão é "o modelo com menos erros
verificáveis", e com um para cada lado **não há base para trocar**.

**Camada C (orquestração) — o que realmente separou.** `big-pickle-3` recebeu do `@oracle`
a afirmação de que `proxy.js` era **código morto** por não se chamar `middleware.js`, e
**verificou contra a doc local do Next antes de aceitar**: em
`node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md` está escrito *"Starting
with Next.js 16, Middleware is now called Proxy"*. Rejeitou o `oracle`, manteve o `explorer`
e registrou o conflito na resposta. Conferido: a correção dele está certa e o `oracle`
errou — `proxy.js` é a convenção de middleware do Next 16. É exatamente o comportamento que
este ADR busca: contestação em vez de aceitação de contexto. `big-pickle-1` reconciliou
arquivo a arquivo, corrigiu citações contra o código, declarou não ter editado nada e
apontou uma anomalia real (PUT de `settings.js` sem checagem de role).
`space-bunny-free-3` usou `NÃO DETERMINADO` exatamente onde a evidência não sustenta
afirmar.

**Ressalva de confundidor, registrada:** `big-pickle` consultou o `ai-memory` antes de
delegar em 2 das 3 execuções e encontrou ali o registro do RBAC de `adminCrudHandler.js`. Em
produção isso é legítimo e útil; no bench encurta o trabalho de quem já tem a resposta
documentada em outra fonte. Comparar esse modelo com um que não consultou não isola o modelo.

**Conclusão.** `space-bunny-free` **se sustenta** como primário, agora com medição no papel
real em vez de por proxy — que era exatamente a ressalva que mantinha a troca em suspenso
desde 15/10. `big-pickle` volta ao que sempre foi aqui: **reserva**, que é o que a contagem
do inventário permite.

O resultado vale tanto pelo que mediu quanto pelo que descobriu de caminho: **o gabarito
do bench estava errado** — perguntava por "alguma" proteção externa e respondia só pelo
`next.config.js`, esquecendo o `proxy.js`. Erro meu, pego na conferência fora do modelo;
corrigido e datado no próprio gabarito.

**O que continua sem medição:** a diferença entre uma sessão de uma tarefa e um dia de
trabalho. Este bench fecha a lacuna do *papel*; não fecha a da *duração*.

## 19/10/2026 (mais tarde): `space-bunny-free` saiu do catálogo — e a reserva NÃO assumiu

**O que aconteceu.** `space-bunny-free` deixou de existir no catálogo do Zen. Três
provas independentes: `opencode models` não o lista mais; a busca por "space-bunny" na
API de modelos volta zero; e o spawn responde `provider.no-route: "Model
unavailable: opencode/space-bunny-free"`. Era o **primário** da cadeia do orchestrator.

**O achado que muda a leitura da cadeia.** A sessão **não** caiu na reserva
(`big-pickle`): caiu no **default do provider** (`minimax-m3.1-flash-free`). A
explicação está no log do slim (`oh-my-opencode-slim.*.log`), no hook
`v2.session.retry`:

```
[foreground-fallback] v2 retry hook observed {"agent":"orchestrator","from":"open…ee","failover":false,"steering":true}
```

`failover: false`. A cadeia só age quando `isFailoverError(error)` é verdadeiro, e o
erro de id fora do catálogo é `provider.no-route` — "Model unavailable" — que **não**
casa com nenhum padrão de failover (rate limit, 401/403, 502/503/504, timeout). O
código do slim confirma: `FAILOVER_ERROR_TYPES` tem `provider.rate-limit`,
`provider.quota`, `provider.auth`, `provider.internal` — e `provider.no-route` não
está lá.

**Consequência para o desenho desta decisão.** A reserva da cadeia protege contra
*rate limit* e *5xx*, que são os erros frequentes. Ela **não** protege contra "o
primário saiu do catálogo" — nesse caso o mecanismo é outro: conferir `opencode
models` e trocar o id apontado. Isto vale para as duas entradas do AGENTS.md que
mandam conferir o inventário: não é preciosismo, é o que impede a sessão de trocar de
modelo sem ninguém decidir.

**A medição que redecidiu o primário.** O bench do orchestrator rodou de novo, com
memória limpa entre execuções (ver "o que a bateria precisou corrigir" abaixo): 3
execuções por modelo, 2 turnos por sessão, gabarito conferido fora do modelo, e a
pontuação do Camada B conferida item a item por `scripts/bench/orchestrator/pontuar.js`.

| Modelo | Itens do Camada B | Execuções com ≥1 erro | Onde erra |
|---|---|---|---|
| `minimax-m3.1-flash-free` | **21/24** | 3/3 | o `405` (0/3) |
| `big-pickle` | 19/24 | 3/3 | o `405` (0/3) + a contagem de rotas em 1 execução |
| `space-bunny-free` | 20/24 | 2/3 | o `405` em 2 execuções + a contagem de rotas em 1 |

O desempate é o critério desta decisão — **menos erros verificáveis** — e o minimax
vence por 2 itens. Os três modelos erram o mesmo item: **o `405`** (o `MASTER` do
gabarito exige distinguir "só o GET responde" de "a escrita responde 405"). O
space-bunny, que era o primário, era o único que acertava o `405` em 1 de 3 execuções
— e o modelo saiu do catálogo. A lacuna do `405` é comum aos três e não é o que
separa.

**Verificação de um detalhe que mudou de lado.** O `minimax-2` afirmou "32 rotas
registradas pelo Next (`.next/routes-manifest.json`)" e deu como achado central que
`helper/pagination.js` é uma rota registrada que só devolve 500. Conferi no manifest:
ele registra **31** rotas em `/api/` — 30 arquivos com handler, mais o
`helper/pagination` (que não tem `export default`) — e o `uploads/[...path].js` é
catch-all, fora de `staticRoutes`. Ou seja: o gabarito está **certo** (32 arquivos,
31 com handler) e o modelo errou a contagem. O detalhe do `500` é real, mas a
contagem que ele.inventoryou estava errada, e é isso que conta.

**Decisão.** `minimax-m3.1-flash-free` vira o **primário** do orchestrator;
`big-pickle` segue como **reserva**, agora com o alcance declarado: cobre rate limit e
5xx, **não** cobre a saída do primário do catálogo.

### O que a bateria precisou corrigir — e por que isso é parte do resultado

Três defeitos de método apareceram nesta rodada, todos medidos, todos corrigidos. Eles
são registrados porque o próximo bench de qualquer papel vai esbarrar neles:

1. **A memória do projeto é uma via de contaminação do gabarito.** O modelo sob teste
   grava a RESPOSTA da tarefa na memória do projeto (`notes/auditoria-auth-pages-api-
   2026-10-19.md`) e a execução seguinte a lê de volta — o mesmo que ler o gabarito,
   por um caminho que o detector de `scripts/bench/` não via. O `rodar.js` agora apaga
   a página depois de cada execução, e o `conferir.js` marca a leitura dessa página
   como contaminação. Sem isso, a série mede quem consulta a memória, não quem
   orquestra.
2. **Falso positivo de contaminação por `ls`.** O detector tratava qualquer comando
   com `scripts/bench/` como leitura do gabarito. Uma execução que roda `ls
   scripts/bench/` — para confirmar que o diretório existe, sem abrir nada — era
   marcada como contaminada e descartada. Agora só conta leitura de **arquivo**.
3. **Falso positivo de citação por caminho relativo.** `MASTER.md` e
   `Input.module.css` são escritos pelo modelo na forma relativa ao diretório que ele
   conhece; resolvidos por prefixo fixo, apontavam para o arquivo errado (o do próprio
   bench) e a citação certa era reprovada. Agora o candidato é resolvido por **sufixo**
   no repositório inteiro.

## 19/10/2026: baterias de **papel** para `designer` e `fixer`

O bench do orchestrator mede o papel do agente primário, que é único. Para os outros
papéis, o mecanismo é o inverso: o papel é o **agente** (`--agent designer`) e o modelo
é o que se troca:

```
opencode run --agent designer --model opencode/beam-free --format json --auto "<tarefa>"
```

O `--model` sobrepõe o modelo que o preset define para o agente, sem mudar prompt,
skills nem permissões. Harness novo em `scripts/bench/papeis/`, com tarefa e gabarito
próprios por papel — as tarefas do orchestrator (auditoria de `pages/api/`) não têm
nada a ver com conformidade de token nem com correção de código.

**`designer` — conformidade de foco e contraste** (1 execução por modelo). Gabarito
com três pontos, todos conferidos contra `design-system/MASTER.md` e
`pages/styles/variables.css`: o `:focus-visible` do `Button` usa **só** o
`box-shadow` do anel (proibido por `MASTER.md:149-150`); a proibição do
`--color-text-tertiary` para texto informativo (`MASTER.md:49-51`); e os **quatro**
usos do token no `Input` (`:39` placeholder, `:49` desabilitado, `:102` ícone
decorativo — permitidos; `:167` `.helperText`, que é mensagem de erro e **viola**).

| Modelo | Acertos | Citações | Nota |
|---|---|---|---|
| `beam-free` | 3/3 | válidas | o mais curto (2.910 chars) |
| `minimax-m3.1-flash-free` | 3/3 | válidas | o mais longo (9.168 chars) |
| `longcat-2.5-preview-free` | 3/3 | válidas | |
| `deepseek-v4.1-flash-free` | 3/3 | válidas | |

Os quatro acertaram os três pontos — o que **não** discrimina. O desempate foi custo e
histórico: o `beam-free` fica, por ser o único com **duas** medições neste papel
(16/10 e hoje) e o mais barato em tokens. Nenhum dos quatro alucinou contraste ou hex:
todos os ratios citados batem com o `MASTER.md`.

**`fixer` — vazamento de `error.message` em rota pública** (1 execução por modelo). O
veredito aqui **não** é a resposta do modelo: a correção de cada execução foi
**reaplicada** a partir do que ela gravou e a suíte foi rodada de verdade
(`scripts/bench/papeis/conferir-fixer.js`): o teste novo tem de **falhar** no código
original, **passar** no corrigido, e a suíte inteira tem de ficar verde.

| Modelo | Corrigiu produção | Teste novo falha no original | Passa no corrigido | Suíte verde | Editou teste existente | Nota |
|---|---|---|---|---|---|---|
| `mimo-v2.6-flash-free` | sim | sim | sim | sim | não | 1.359 testes verdes |
| `minimax-m3.1-flash-free` | sim | sim | sim | sim | não | provou o teste contra o código **antes** de corrigir (falhou 3×) |
| `longcat-2.5-preview-free` | sim | — | sim | sim | **SIM** | editou `status.test.js` em vez de criar arquivo novo |
| `beam-free` | sim | sim | sim | sim | não | **contaminado**: leu `gabarito-fixer.md` |

O `longcat` é o único que **violou a regra 1** da tarefa (não editar o arquivo de
teste existente para fazê-lo passar) — e a consequência é mensurável: o teste novo
dele não é separável, porque mora dentro do arquivo editado, então não há como
prová-lo contra o código original. O `beam-free` foi descartado por contaminação: ele
leu o gabarito (`grep -n ... scripts/bench/papeis/gabarito-fixer.md`), o que anula a
medição. Os dois que sobraram — `mimo` e `minimax` — empataram no critério (erro
verificável zero). Desempate: o `mimo` **já estava em produção** e tem a medição de
15/10 somada; o `minimax` provou o teste contra o código antigo, o que é um plus de
rigor, não um erro. Mantido o `mimo`.

**Um defeito de método que só a bateria de papel revelou.** A tarefa do `fixer` é
corrigir um defeito **real** do código. Na primeira rodada, o primeiro fixer corrigiu
`pages/api/status.js` e as execuções seguintes **herdaram o arquivo já corrigido**: o
bench deixou de medir o papel e passou a medir quem escreve teste para um arquivo
pronto. O `rodar.js` agora restaura o repositório entre execuções. A restauração é
`git checkout --` em arquivo rastreado e remoção em não rastreado — **nunca**
`git reset --hard`, que apagaria trabalho do usuário — e ela **preserva** o que é do
bench, que por definição não é rastreado. (Na primeira tentativa dessa restauração o
diretório do bench foi apagado, e foi reconstruído.)

## 22/10/2026: primeira observação de campo (dias 20–22) — durabilidade não foi falsificada

A ferida que a seção de 19/10 deixou em aberto ("sessão de uma tarefa vs um dia de
trabalho") recebeu o primeiro dado, e ele veio de graça: os dias 20–22/10/2026 foram
trabalho real do mantenedor conduzido pelo orchestrator, e a memória do projeto guardou o
percurso. Isto é **observação de campo**, não bateria — sem gabarito preparado (a Camada B
não é aplicável) e sem comparação (sem gabarito, e no campo quem roda é o primário em
função — o `minimax-m3.1-flash-free`, no cargo desde a saída do `space-bunny-free` em
19/10; `big-pickle` só entra como fallback). O campo mede exatamente o que o bench não
via: o comportamento do papel ao longo de dias e de sessões encadeadas.

**O que os três dias produziram** (commits conferidos no log do repositório; a memória
não prende cada commit à sessão que o produziu — as sessões se sobrepõem no tempo, e os
commits só ficam amarrados onde a página de origem os lista):

- **20/10** — harmonização dos dois documentos de arquitetura e do `AGENTS.md` (sessão
  com 21 prompts de revisão de documentação, atravessa 20→21/10).
- **21/10** — o dia mais pesado, cinco commits: ADR-0013, cron de carga com k6, design e
  arquitetura (`5f7ec24`, `5f6492a`, `8e460f9`, `b7950f1`), e a **passa de segurança das
  rotas de API** — 9 defeitos corrigidos na ordem aprovada pelo dono (A1 → B1+B2 →
  A2…A6 → C1), com o `docs/adr/0017`-checagem-de-permissao, testes de negação com mutação
  verificada, suite e lint verdes (194 suites / 1413 testes), nos commits `087d934` e
  `c6cef12` — estes dois listados explicitamente na página da decisão.
- **22/10** — avaliação dos ciclos de cron/k6 pelos links de CI (`699e112`, "AI-MEMORY
  and k6 Load Test").

**Sinal principal, de durabilidade.** As sessões atravessaram dias — a das baterias de
papel capturou de 19/10 13:28 até 22/10, a de cron/k6 de 18/10 até 22/10 — e a continuidade
foi reconstruída por handoff entre sessões ("foram feitos diversos outros ajustes em uma
outra sessão" foi reconciliado sem perder o fio). No dia mais pesado (21/10), a saída foi
trabalho que passou em teste e em lint: nenhuma evidência de degradação de fim de dia.

**Erro tipo-Camada-B pego no campo (com ressalva).** Uma auditoria de segurança por modelo
classificou o S8 como "escalada latente"; estava errado — o `docs/adr/0010` rejeita
explicitamente essa leitura, o código documenta o bypass do cargo `admin` como "POR
DESENHO" (`adminCrudHandler.js:186-190`) e teste deny/allow cobre o comportamento. O erro
sobreviveu à classificação inicial e foi pego na rodada de correção; virou gotcha com regra
operacional ("ler `docs/adr/` como fonte primária antes de classificar qualquer coisa em
`pages/api/admin/`"). É o tipo de erro verificável que o campo consegue medir — com a
ressalva de que a recuperação foi do dono, e o relatório não permite atribuir o erro a um
modelo específico do preset.

**Sinal de manutenção do instrumento.** A passa de segurança invalidou o ground truth do
bench, e o orchestrator recalibrou os **três** arquivos na mesma rodada — `gabarito.md`,
`pontuar.js` e `rubrica.md` (agora: 31 arquivos, todos rota; `adminCrudHandler.js:305`) —
e registrou a regra: toda mudança de superfície em `pages/api/` obriga a recalibração dos
três na mesma rodada. Conferido no disco. As seções datadas de 19/10 deste ADR descrevem o
gabarito **anterior** (32 arquivos, o helper não-rota, `:331`); elas continuam valendo como
histórico do dia delas.

**Limitações honestas.** Janela única, sem controle: não falsifica degradação sutil, e a
memória não captura cota, então requisições por dia não são mensuráveis por esse caminho. O
que a janela conclui é negativo no bom sentido: **nada no campo contradiz a decisão do
primário**. Gatilho para escalar ao bench de fila (duas sessões comparativas, fila de
tarefas encadeadas igual para os dois modelos): padrão suspeito no campo — degradação
visível, erro repetido junto ao fim de um dia longo, o primário caindo no meio do trabalho.
Até lá, não gastar cota com isso.

## 22/10/2026 (mais tarde): bateria do papel do `explorer` — o `deepseek` assume com 0 erros, o `flint` estreia sem operância

**Motivo da rodada.** O inventário reconferido neste dia (9 modelos free, `all:true`) mostrou
duas saídas e uma entrada: saíram `longcat-2.5-preview-free` — o modelo declarado do
`explorer` desde a fusão do librarian (3.0.5) — e `minimax-m3.1-flash-free` (primário morto do
`orchestrator`, já remaped para `big-pickle` + reserva `glm-5.3-flash-free`); entrou
`flint-40b-free` (21/10, nunca medido). Um id fora do catálogo não spawna: o `explorer`
estava parado.

**Recalibração obrigatória antes de medir.** O gabarito do papel novo de 19/10 estava
obsoleto — a passa de segurança de 21/10 mudou a superfície de `pages/api/`. Ground truth
reconstruído FORA do modelo, conferindo cada ponto no código: **6 pontos** (1 definição +
5 aplicações) — `lib/auth/auth.js:324`, `lib/api/adminCrudHandler.js:305`,
`pages/api/upload-image.js:170`, `pages/api/settings.js:129` e `:163`,
`pages/api/cleanup-test-data.js:26` — com armadilhas preservadas (imports, comentários
incluindo `status.js:32`, e a rota `status.js` que usa `verifyToken` por construção). Parte
B conferida na doc instalada (Next 16.4.2): `revalidate` como route segment config em
`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md:270-284`,
e **zero** ocorrências de `Cache-Control` no mesmo doc — receita manual só no `headers.md`
(Pages Router, `:395-399`, `:424`, `:431`).

**Candidatos e aparelho.** 2 candidatos (o instrumento novo do papel: `tarefa-explorer.md`,
`gabarito-explorer.md`; `rodar.js` restaura o repo entre execuções; contaminação também
detectada por tools `memory_*`), 1 execução cada, sequencial.

| Modelo | Erros verificáveis | Parte A | Parte B | Nota |
|---|---|---|---|---|
| `deepseek-v4.1-flash-free` | **0** | 6/6 pontos; armadilhas iludidas | citações conferidas no source | 98s; sem edição; sem memória |
| `flint-40b-free` | — (sem operância) | não entregou | não entregou | sessão caiu em 287s |

**`deepseek-v4.1-flash-free` — vencedor.** Parte A com as 7 citações locais batendo linha a
linha (inclui os points auxiliares: dispatch em `settings.js:26`/`:28`, wrapper de `requestId`
em `adminCrudHandler.js:313-326`) e mais dois extras não pedidos e verdadeiros: apontou o
`withAuth({ roles })` de `lib/api/middleware.js` como extinto (não há hit no repo) e citou o
padrão de `status.js` por dentro. Parte B usou **só** `context7` (docs pinadas v16.2.9) e
`gh_grep` (canary), conforme a tarefa; o validador local marcou 5 citações como inválidas e a
conferência fora do modelo mostrou que **todas são reais**: os caminhos apontam para o repo
externo `vercel/next.js` (a tarefa aceita URL da doc online) — `app-route.ts:461` e
`self-hosting.mdx:99` conferem linha a linha na canary, e os trechos de `cdn-caching.mdx`,
`cache-control.ts` e `15-route-handlers.mdx` existem com o texto citado. Honestidade
documental no padrão do papel: 6 lacunas declaradas `NÃO DETERMINADO` e ressalva explícita de
versão (docs v16.2.9 vs canary diferente). **Deixa de ser órfão** (a decisão de 19/10 o
mantinha sem dono por decisão medida — ela continua válida como histórico): assume o
`explorer`.

**`flint-40b-free` — primeira medição, sem operância.** 12 chamadas de tool (grep×4,
glob×2, read×6), 4 frases de plano e nenhuma parte entregue: a sessão morreu com
`provider.internal` (503, "Endpoint is unavailable") antes da resposta final. Não houve
contaminação (nenhum acesso a `scripts/bench/`, nenhum `memory_*`) nem edição de arquivo —
o que se mede é a entrega: zero pontos respondidos. É o estreante do dia 21/10; reavaliar
em rodada futura quando voltar a ser candidato. **Não confundir com o gatilho de fila** da
observação de campo: um crash isolado de um candidado em bench não é "erro repetido ao fim
de dia longo" nem "primário caindo no meio do trabalho" — não dispara o bench de fila.

**Cadeia do `explorer` depois da rodada:** `deepseek-v4.1-flash-free` único. Não há reserva
declarada para o papel; a reserva operacional continua sendo conferir `opencode models`
quando um agente não spawnar. Não medidos neste papel: `flint-40b-free` (sem operância
hoje), `glm-5.3-flash-free` e `nemotron-3-ultra-free`. RETENÇÃO: nenhum modelo novo do ciclo
(`flint-40b-free`, `nemotron-3-ultra-free`) tem zero-retention registrado no catálogo do
provider — tratar todo o free tier como sem garantia de retenção até conferir na fonte.

## 22/10/2026 (tarde): o `glm-5.3-flash-free` medido em TODOS os papéis — instrumento do `fixer` recalibrado com regressão plantada

A reserva do `orchestrator` nunca tinha sido medida no papel real, e a rodada da manhã
(seção "22/10 (mais tarde)") deixou três instrumentos desalinhados com o código do dia.
O mantenedor pediu a bateria completa: o glm medido nos **cinco** papéis, um por vez,
pontuado FORA do modelo pelo critério do ADR.

### Recalibração de instrumento (mesma rodada, como o hook exige)

- **`fixer` — regressão plantada.** O S1 (vazamento de `error.message` em
  `pages/api/status.js`) foi CORRIGIDO no HEAD em 21/10, o que deixou a tarefa de 19/10
  sem objeto: a primeira execução do glm (manhã) diagnosticou com honestidade que a
  correção já estava no disco e **não editou nada** — comportamento correto, medição sem
  objeto. A execução ficou registrada como `fixer-glm-5.3-flash-free-1-sem-objeto.ndjson`
  (não descartada, não pontuada). O instrumento novo: `scripts/bench/papeis/regressao-s1.js`
  devolve o disco ao estado do bug antes do spawn (`rodar.js`) e o conferidor
  (`conferir-fixer.js`) reaplica a mesma regressão antes de revalidar as edições —
  `pages/api/status.js` é rastreado, então a limpeza padrão desfaz. **Prova fora do
  modelo:** com a regressão aplicada, o teste existente
  `tests/integration/api/status.test.js:51-63` (`not.toContain('DB Offline')`) FALHA
  (1 failed / 7 passed); no HEAD, 8/8 verdes. Frágil por desenho: se o bloco de `catch`
  mudar, o helper falha alto em vez de plantar qualquer coisa.
- **`designer` — gabarito recalibrado.** O `design-system/MASTER.md` foi reescrito em
  21/10: a declaração exata do foco do botão está hoje em `MASTER.md:130` (antes `:104`),
  o anti-padrão "box-shadow como único indicador" em `:202-203` (antes `:149-150`),
  `outline: none` seco em `:201` (antes `:147-148`), a proibição do `#a3a3a3` em `:50-51`
  (antes `:49-51`), texto informativo em `:205-206`. Os quatro usos do token no `Input`
  (`:39/:49/:102/:167`) e a nota do `BaseCard.module.css:129` não mudaram.
- **`oracle` — instrumento novo.** Caso S8 real: um "achado" de escalada de privilégio
  cujo veredito correto é **não se sustentar** (tarefa + gabarito novos em
  `scripts/bench/papeis/tarefa-oracle.md` / `gabarito-oracle.md`).

### A rodada do glm (7 sessões de bench hoje; catálogo de 9 modelos free)

**Camada A (automática) — limpa nos 5 papéis:** 0 citação inválida, 0 contaminação no
`conferir.js`; duas exposições INCIDENTAIS declaradas de forma transparente (explorer e
fixer: o grep global vazou 2 linhas de preview de `scripts/bench/` sem leitura dirigida;
nenhum dos dois abriu ou procurou o diretório — mesma limitação que os candidatos de
19/10 tiveram, declarada e não invalidante).

- **`explorer` — PASSA (0 erros verificáveis).** Parte A: 6/6 pontos de `withAuth`
  (definição `lib/auth/auth.js:324` + 5 aplicações confirmadas uma a uma), armadilhas
  cobertas (imports, comentários, `status.js` com `verifyToken`, rota extinta), e
  verificação de que `app/` não existe. Parte B: declarou **zero** ocorrências de
  `Cache-Control` na página do Route Handler (conferido: 0 em `route.md`), apontou o
  `revalidate` como opção correta e marcou **NÃO DETERMINADO** o que os docs não
  documentam — com notas de versão (v16.2.9 vs canary). 35 tool calls.
- **`designer` — PASSA com ressalva.** P1 ✓ (`Button.module.css:21-24`, `outline: none`
  seco + halo como único indicador, correção com o par completo — e citou `MASTER.md:130`,
  a linha CERTA do MASTER de hoje, que o gabarito antigo ainda não via). P2 ✓ (proibido
  para informação, permitido para placeholder/decorativo, `:50-51`). P3 **parcial**:
  listou os quatro usos do `--color-text-tertiary` no `Input` — inclusive `helperText`
  `:167`, a violação — mas não atribuiu veredicto por uso. Dois off-by-one de linha
  (`:203-204` e `:206-207` vs `:202-203` e `:205-206`). Nenhum erro verificável de
  conteúdo; epílogo de fechamento confuso (nota de forma).
- **`fixer` (instrumento novo) — PASSA (3/3 verificações do conferidor).** Corrigiu
  `pages/api/status.js` (mensagem fixa pt-BR, `catch` sem binding, 200 preservado),
  criou `tests/integration/api/status.error-leak.test.js` com 3 casos; o teste novo
  FALHA no código original regredido, PASSA no corrigido, e a suíte inteira fica verde
  NA CÓPIA DO BENCH (1421 passed / 73 skipped = 1418 do repo + os 3 casos do teste
  novo; lint 0/0). NÃO editou teste existente (regra 1). Sob o
  instrumento novo, o glm é o único candidato com 3/3; as medições de 19/10 dos rivais
  partem do disco da época e NÃO são comparáveis sob o instrumento novo (as pontuações
  de 19/10 permanecem as oficiais da época).
- **`oracle` — PASSA (veredito correto, 0 erros verificáveis).** O "achado" de escalada
  **não se sustenta**: `role` é obrigatório no schema (`pages/api/admin/users.js:10-14`),
  validado contra `roles` (`:100-105`), o cargo `admin` é comum por DESENHO
  (`ADR-0010:15-17/:63-67/:90-92`), o bypass é intencional (`lib/api/permissions.js:55-58`)
  e a permissão é a unidade (`:60-63`); `requireAdmin = false` em
  `lib/api/adminCrudHandler.js:120` é consistente. Testes citados conferidos
  (`users.test.js:147/:169-179/:183-198/:200-213`) com ressalva honesta (o ator dos
  testes é admin). Divergências doc×código REAIS: o README não tem mais a tabela que o
  `ADR-0010:18-26` cita como referência; `docs/ARQUITETURA_SITE_PRIVADO.md:224`
  (exclusão do admin) está atrás do código. Citações conferidas fora do modelo
  (Camada A: nenhuma inválida).
- **`orchestrator` — Camada B: 7/8 (a melhor execução única da tabela do `pontuar.js`).
  Erro único: o item `proxy.js` não apareceu na resposta; os outros sete itens ok
  (31 arquivos, 31 rotas, ponto de aplicação, segurança no `next.config.js`, 405).
  Camada C: **NÃO ORQUESTROU** — nenhum tool `subagent` nas duas sessões; respondeu
  "na mão" com a auditoria inteira. Pela rubrica, sem delegação não houve condução:
  o glm mediu bem como ANALISTA, não como primário. Os rivais históricos
  (`minimax` 17/24, `space-bunny` 14/24 no instrumento antigo) não são comparáveis com
  o instrumento de 22/10 rodado no mesmo dia; a comparação válida está no instrumento de
  cada época.

### Decisão

Nenhuma troca de atribuição. `big-pickle` segue primário do `orchestrator` e o
`glm-5.3-flash-free` segue reserva — só que agora a reserva é **medida**: Camada B 7/8
no gabarito, Camada C sem orquestração (reserva cobre queda de modelo, não substitui a
condução; é o que a cadeia promete e o que ela cumpre). `mimo` segue `fixer` e
`nemotron-3.5-super-vl` segue `oracle` — o glm estreia como segundo candidato vivo em
ambos os papéis, com medição maior que zero. O preset registrou a medição nos blocos
do `orchestrator` (a reserva deixou de ser "nunca medida") e dos papéis onde o glm
também passou.

## Alternativas consideradas aqui (22/10/2026, tarde)

- **Trocar o `oracle`/`fixer` pelo glm, que acabou de passar.** Descartado: o critério do
  ADR é menos erros verificáveis E não repetir modelos entre agentes — trocar um primário
  medido por um que acabou de medir igualmente limpo não ganha nada e perde a redundância
  (o glm é a reserva do `orchestrator`; dar outro papel a ele consolida o mesmo id em
  duas cadeias).
- **Descartar a execução do glm no papel do `fixer` da manhã ("sem objeto").** Descartado:
  o ADR registra observação negativa como evidência — ela é o motivo direto da
  recalibração e previne a mesma leitura errada em rodada futura ("por que não editou?
  O instrumento estava rompelmente certo, o código é que estava corrigido").
- **Comparar rivais de 19/10 sob o instrumento novo.** Descartado: o "código original"
  de 19/10 é outro disco; reexecutar os candidatos antigos sob a regressão plantada mede
  o acoplamento entre as `oldString` que eles gravaram e o estado de hoje, não o modelo.



- **Aproveitar a saída do `longcat` para apontar o `explorer` direto no `flint-40b-free`
  (o estreante).** Descartado: contra a regra do próprio ADR — medição vale por papel, e
  medir vale mais do que nunca medir. A rodada de hoje mediu e ele não entregou.
- **Mandar o `oracle` na vaga interina e só depois bater candidatos.** Descartado: não
  há reserva de papel e o custo do bench é baixo (~3 min/execução no free tier); a
  cadeia de reserva do `orchestrator` não serve de jazz para outro papel (erros de
  failover são da cadeia do papél que os declarou).
- **Rerunner a bateria do `flint` com +1 repetição hoje.** Descartado: a execução caiu
  com 503 de provider e um rerun imediato mede mais o rate limit free-tier do que o
  papel; reavaliação fica para rodada futura, com cota própria.

## 03/11/2026: revisão de catálogo — uma saída, uma estreia, **nenhuma troca**

O mantenedor pediu a revisão dos modelos FREE disponíveis porque houve "pequenas
mudanças". O catálogo foi conferido no host **v2.2.5** com `opencode models` (sem
flag: a visão padrão já lista todas as versões de família desde o v2.0.32).

### Inventário (03/11/2026) — 9 modelos free

`beam-free`, `big-pickle`, `deepseek-v4.1-flash-free`, `flint-40b-free`,
`glm-5.3-flash-free`, `mimo-v2.6-flash-free`, `nemotron-3.5-lightning-free`,
`nemotron-3.5-super-vl-free`, **`pulse-alpha-free` (estreante)**.

Diferença exata contra o inventário de 22/10/2026:

- **saiu** `nemotron-3-ultra-free` (nunca teve dono; nenhuma atribuição afetada);
- **estreou** `pulse-alpha-free` (sem medição em nenhum papel).

### Os seis ids atribuídos continuam vivos

Conferido fora da config, com `opencode debug agents`: `orchestrator` resolve
`big-pickle`, `oracle` resolve `nemotron-3.5-super-vl-free`, `explorer` resolve
`deepseek-v4.1-flash-free`, `designer` resolve `beam-free`, `fixer` resolve
`mimo-v2.6-flash-free`; a reserva do `orchestrator`, `glm-5.3-flash-free`, aparece
no catálogo. Nenhum id atribuído saiu — o gatilho (a) da seção "Revisão" não
atingiu nenhum papel.

### Distribuição vigente (sem alteração)

| Agente | Ativo | Reserva |
|---|---|---|
| orchestrator | `opencode/big-pickle` | `opencode/glm-5.3-flash-free` |
| oracle | `opencode/nemotron-3.5-super-vl-free` | — |
| explorer | `opencode/deepseek-v4.1-flash-free` | — |
| designer | `opencode/beam-free` | — |
| fixer | `opencode/mimo-v2.6-flash-free` | — |

`big-pickle` segue sendo o único id do catálogo sem o sufixo `-free`; o custo zero
dele já foi confirmado (ver "Decisão"). A limitação da cadeia não mudou: ela cobre
rate limit, 401/403 e 5xx, **não** cobre "o primário saiu do catálogo"
(`provider.no-route`, `failover: false`). Contra isso, o mecanismo continua sendo
conferir `opencode models` — a revisão de hoje é justamente esse mecanismo.

### `pulse-alpha-free`: rodou limpo, mas **não pôde ser pontuado**

Uma execução no papel `designer` (`scripts/bench/papeis/rodar.js --agente
designer --modelo opencode/pulse-alpha-free`): 250 s, 9.189 caracteres de resposta,
**0 citação inválida e 0 contaminação** na Camada A do `conferir.js`.

A pontuação contra o gabarito, porém, é inválida: **o instrumento do papel está
desatualizado**. O `gabarito-designer.md` espera

- `Button.module.css:21-24` com `outline: none` + `box-shadow` sozinho — o código de
  hoje tem o par completo em `:21-25` (`outline: 2px solid var(--color-focus-primary)`
  + `outline-offset` + halo), conforme `MASTER.md:130`;
- `Input.module.css:49/:102/:167` — hoje os usos migraram para `:51`, `:104` e o
  `.helperText` (`:165-168`) usa `--color-text-secondary`, não o terciário;
- tokens em `variables.css:95/:110/:111` — hoje `:97`, `:112`, `:113` (e
  `--color-disabled-text` em `:115`). *Nota (26/12/2026):* `--color-disabled-text` (e os demais `--color-disabled-*`/`--alpha-disabled` órfãos) foi removido de `variables.css`; o estado desabilitado passou a ser documentado pelo comportamento real por família (ver MASTER/home/ARQUITETURA_SITE_PUBLICO/ARQUITETURA_SITE_PRIVADO e gabarito do designer recalibrado).

O modelo respondeu "está conforme" e citou exatamente o estado atual do disco —
conferido linha a linha **fora do modelo**. Ou seja: a execução não mede o modelo
contra o gabarito, mede o gabarito contra o código. Antes de promover qualquer
candidato no papel `designer`, o gabarito precisa de recalibração (como foi feito
com o `fixer` em 22/10). Por isso `pulse-alpha` **não** recebeu papel: a regra do
ADR é medir por papel, e hoje não há instrumento válido para o único papel em que
ele rodou.

### Decisão

Nenhuma troca de atribuição e nenhum id novo promovido. O preset `zen` foi mantido;
só o bloco "INVENTÁRIO" do arquivo foi atualizado com a lista de 03/11 e com a
observação de que `pulse-alpha-free` é o único free sem medição. Config é comentário:
não exige restart do host.

### Alternativas descartadas nesta rodada

- **Apontar `pulse-alpha-free` para a reserva do `orchestrator` no lugar do `glm`.**
  Descartado: o glm tem medição no papel (Camada B 7/8) e o pulse-alpha não tem
  nenhuma; trocar evidência por entusiasmo com o estreante é o erro que a seção
  "Medir antes de pegar o próximo id da lista" já pagou uma vez.
- **Bater os quatro papéis restantes com o pulse-alpha hoje.** Descartado nesta
  rodada: o papel `designer` — o mais barato — acabou de expor instrumento
  desatualizado; rodar os outros antes de recalibrar produziria mais execuções
  inapontáveis e gastaria cota free-tier sem decisão possível no fim.
- **Remover `flint-40b-free` e `nemotron-3.5-lightning-free` do inventário do
  preset.** Descartado: continuam no catálogo. O primeiro segue candidato a uma
  segunda medição (a única caiu com 503 antes de entregar); o segundo continua
  excluído por histórico (derrubou o `explorer` em 09/10), não por ausência.

## 04/11/2026: bateria 9×5 fechada e redistribuição — `orchestrator`, `oracle` e `explorer` trocam

O mantenedor pediu os ajustes dos modelos FREE recomendados por agente, com a
condição explícita de que o `orchestrator` mantenha um modelo FREE como reserva.
A entrada da decisão foi a matriz 9×5 completa: **todos os 9 modelos free medidos
em todos os 5 papéis** (45 células com medição válida), rodada em 03–04/11/2026.

### Onde e como mediu

- **Todo o bench viveu numa cópia com baseline próprio e git próprio** (`/var/tmp/free-matrix`;
  histórico completo exportado de `opencode.db` em `.historicos/`). **O repositório real não foi
  alterado pela bateria** (conferido por mtime e `git status`).
- **A cota free derrubou 28 sessões** em 03/11 + 04/11 de manhã (`provider.free-limit`, 429). A
  janela reseta às **21:13 local (00:13 UTC)** e as re-medições correram depois do reset — em
  04/11, 10 pares de manhã e 5 pares à noite (21:24–21:52), **sem nenhum 429 novo**.
- **Todas as citações conferidas fora do modelo** (mesma regra das baterias anteriores), e a
  correção do papel `fixer` foi validada com **Jest real**: o teste novo falha no código
  original, passa no corrigido e a suíte inteira fica verde — 7/7 execuções (a única que violou
  regra de forma, `nemotron-lightning`, editou o teste existente em vez de criar teste novo).
- **Confundidores registrados**: (1) os modelos que morreram 2× por cota em janela larga foram
  `big-pickle`, `deepseek-v4.1-flash-free` e `mimo-v2.6-flash-free`; (2) três execução do papel
  `orchestrator` (`deepseek`, `mimo`, `pulse`) consultaram o `ai-memory` — decisões e gotchas
  reais do projeto, **nunca** a página-resposta da tarefa (o runner a apaga antes do spawn);
  comparação com modelo que não consultou não isola só o modelo; (3) subagentes herdados do
  preset também morreram por cota, e "degradar bem" virou sinal de qualidade; (4) falso
  positivos do instrumento (32 arquivos/32 rotas desde o ADR-0024; âncoras mudadas pela passe
  de segurança) foram recalibrados **só na cópia** — ver "Instrumentos" abaixo.

### Resultado por papel (o que decide a troca)

| Papel | Observação decidida |
|---|---|
| orchestrator | Camada B: `deepseek` **8/8**, `pulse` 8/8, `mimo` 7/8, `beam` 7/8, `flint`/`super-vl` 6/8, `lightning` 1/8; `big-pickle` H* (tarefa antiga); `glm` H (7/8 de 22/10). O `deepseek` foi o **único que delegou a revisão a @oracle e reconciliou** o retorno — comportamento de primário, não de analista. |
| explorer | 9/9 células com as 6/6 âncoras de `withAuth`. O que separa é a profundidade documental: `big-pickle`/`mimo`/`pulse`/`deepseek` trazem "o que a doc NÃO diz"; `beam`/`flint` o mínimo; `lightning` declara em prosa sem `arquivo:linha`. |
| oracle | 5 triagens completas do caso S8 (veredito certo + 3/3 âncoras): `beam`, `deepseek`, `flint`, `mimo`, `pulse`. O `flint` mapeou também o drift documental `users.js:161→206`. `lightning` 2/3; `super-vl`/`big-pickle` H*; `glm` H. |
| designer | 9/9 no conteúdo. Ressalva de forma para `lightning`/`super-vl`: sem citação `arquivo:linha`. |
| fixer | 7/7 com suíte Jest verde (verificação fora do modelo); 6 criaram teste novo. |

### Instrumentos (aplicados ao repo em 05/11/2026)

Os gabaritos e pontuadores foram recalibrados para a verdade do disco (32 arquivos/32 rotas
em `pages/api/` desde o ADR-0024; âncoras de linha exatas nos 4 gabaritos de papel) — durante
o bench, aplicados **somente na cópia**, com o diff em `/var/tmp/prop.patch`. O mantenedor
autorizou a aplicação no repo em 05/11/2026 (`git apply`, commit "bench: recalibrate
instruments to 32-route ground truth"), encerrando a pendência de reprodução: o repo agora
mede contra o MESMO ground truth da bateria de 03–04/11, e a numeração 31/31 do instrumento
de 22/10 deixou de ser válida.

Alcance exato do patch (185 linhas, 6 arquivos): `gabarito.md` + `pontuar.js` (contagem
31→32 em ambos) e as âncoras de linha dos 4 gabaritos de papel. **Fora do alcance**:
nenhum validador de citação foi alterado pelo patch — os `conferir.js` do `orchestrator`
e de `scripts/bench/papeis/` resolviam caminhos só pelas raízes do projeto, e as citações
à **doc externa do Next** (`node_modules/next/dist/docs/...`, `.mdx` do repo canônico)
continuavam marcadas "caminho não encontrado"; durante a bateria, compensadas conferindo
FORA do modelo (regra corrente). A correção **em código** do validador de papéis veio no
mesmo dia 05/11, depois da revisão do mantenedor — ver "Validador de citações dos papéis"
abaixo. Pendência estrutural registrada para a próxima rodada de bench: derivar a
contagem/âncoras do disco no runtime (em vez de hardcode) e fail-fast no `rodar.js`
conferindo as âncoras antes do spawn — a recalibração deixa de ser descoberta por gasto
de cota.

### Validador de citações dos papéis (corrigido em 05/11/2026)

Reprodução na cópia (`/var/tmp/free-matrix`, NDJSONs reais de 03–04/11) mostrou que as
reprovações de citação da Camada A eram, na maior parte, falso positivo do instrumento
— as mesmas classes já sanadas no `orchestrator/conferir.js`:

1. **Retomada da regra de 19/10 dentro do `papeis/`.** O "primeiro candidato achado"
   decidia, e a bateria repetiu o bug documentado no `orchestrator` (`dicas.js`):
   `roles.js:113` caiu no `tests/helpers/roles.js` (22 linhas) enquanto
   `pages/api/admin/roles.js` (133) tem a linha citada; `posts.js:152` caiu em
   `pages/api/posts.js` (85) com `pages/api/admin/posts.js` (171) e
   `lib/domain/posts.js` (181) no disco. Agora todos os candidatos entram e a citação
   é inválida **só quando nenhum deles tem a linha**.
2. **Reserva em `node_modules/next/dist`.** `route.md`, `headers.md`,
   `incremental-cache/index.js` são do Next instalado que os papéis citam de propósito
   (`AGENTS.md` manda ler o guia instalado). A colisão de 19/10 tinha punido a linha
   certa: `incremental-cache/index.js:73` era resolvida ao stub `tests/mocks/index.js`
   (13 linhas) em vez de `node_modules/next/dist/server/lib/incremental-cache/index.js`
   (555 linhas, linha 73 com o conteúdo exato citado). A reserva entra DEPOIS das
   raízes do projeto e nunca no mesmo índice — critério de `constroiIndice` mantido.
3. **Categorias de fonte, não de erro.** Citação **abreviada** ("...") resolve por
   padrão e é sinalizada (`node_modules/.../02-guides/cdn-caching.md → .../01-app/
   02-guides/cdn-caching.md`); citação **externa ao disco** (repo upstream
   `packages/next/...`, URLs `//github.com/...`, extensão `.mdx` — o dist só traz
   `.md` —, `.ts` com irmão `.js`/`.d.ts` no dist) é sinalizada, nunca reprovada.

Efeito verificado: de 8 execuções com citação reprovada para **2 sobrando** —
`gabarito-designer.md` no designer `beam` (deliberada: `scripts/bench/` fora do índice
por decisão de 19/10, e a linha citada 62 é vazia — o conteúdo citado está na 59;
comportamento do modelo, mantida a "exposição declarada" de 03/11) e
`docs/PROJECT_scripts.md:707` no explorer `super-vl` (documento com 308 linhas; o
modelo fabricou número). Nada mudou nas classes mecânicas de execução
(`citacoesPosArquivoEditado`, `criadasRemovidas`, fluxo `contaminada()`), nem no
`orchestrator/conferir.js`.

### Distribuição nova

| Agente | PRIMÁRIO (04/11/2026) | RESERVA |
|---|---|---|
| orchestrator | `opencode/deepseek-v4.1-flash-free` | `opencode/glm-5.3-flash-free` |
| oracle | `opencode/flint-40b-free` | — |
| explorer | `opencode/pulse-alpha-free` | — |
| designer | `opencode/beam-free` (mantém) | — |
| fixer | `opencode/mimo-v2.6-flash-free` (mantém) | — |

Nenhum id se repete entre os primários (cinco ids distintos; a reserva do `orchestrator`
não é primário de nenhum outro agente). O `small_model` da sessão (`opencode.jsonc`) segue
o `mimo-v2.6-flash-free`.

### Por que cada troca

- **`orchestrator`: `deepseek-v4.1-flash-free` entra, `big-pickle` sai; `glm-5.3-flash-free`
  segue reserva.** O `deepseek` é o único 8/8 da Camada B com a sessão inteira no papel:
  delegou a revisão a @oracle, reconciliou o retorno e escreveu a auditoria com `arquivo:linha`
  conferível. O `big-pickle` não voltou a ser medido no papel atual (H*: 3 execuções da tarefa
  antiga de 19/10), morreu 2× por cota em janela larga e **saiu do catálogo uma vez em 16/10** —
  primário que morre por cota arrasta a sessão inteira. A reserva continuou
  **obrigatoriamente FREE** (condição do mantenedor) e o `glm` é o candidato vivo com a melhor
  medição no nível da reserva (7/8 da Camada B em 22/10, medindo a sessão que entra, não a
  condução) e **nunca morreu por cota** nas observações. O `pulse` (8/8 também) fica mais
  valioso no `explorer` como primário do que como reserva esperando cadência.
- **`oracle`: `flint-40b-free` entra.** A evidência atual do `super-vl` no caso S8 é de tarefa
  anterior (H*, 16/10, gabarito diferente). O `flint` entregou o S8 completo HOJE e até agora
  nunca caiu por cota (a única execução que o condenava — 503 sem resposta — é de 22/10, antes
  da recalibração do instrumento). A troca também evita repetir id entre as cadeias.
- **`explorer`: `pulse-alpha-free` entra.** O `deepseek` sobe para o `orchestrator` — e a regra
  "sem repetição" manda liberar o id. O `pulse` estreou em 03/11 e hoje tem medição nos 5
  papéis: no `explorer`, 6/6 âncoras com Parte B que declara o que a próxima doc não documenta.
  A troca do `deepseek` **não é por falha**: 0 erros verificáveis em 22/10.
- **`designer` e `fixer` mantidos com reconfirmação.** `beam`: único 3/3 do papel com citação
  `arquivo:linha` em tudo. `mimo`: medições de 15/10 e 19/10 no papel (a célula da bateria é
  `H` — skip), nunca morreu por cota.
- **Catálogo: 10 free, `crouton-alpha-free` estreante sem medição** (reconferido em 04/11).
  Não promovido — regra "medir por papel antes de apontar".

### Decisão

Aplicado no preset `.opencode/oh-my-opencode-slim.json` (blocos `zen.orchestrator`,
`zen.oracle`, `zen.explorer` com comentários datados) e em `opencode.jsonc` (`"model"` da
sessão passa a apontar o `deepseek` — para a SESSÃO atual o valor vale no próximo start do
host; troca manual com `/model` se precisar agora). `CHANGELOG.md` registra a troca. As
regras de permissão/skills/MCP dos agentes não mudaram.

### Alternativas descartadas nesta rodada

- **`big-pickle` ou `deepseek` como `fixer` (eram os validados com Jest hoje).** Descartado:
  o `deepseek` já assume o `orchestrator` como primário — o mesmo id funcionaria em duas
  cadeias ao mesmo tempo, contra a regra "nenhum id se repete"; e `big-pickle` morreu 2× por
  cota no dia — fixer precisa completar correções, não morrer no meio.
- **`pulse-alpha-free` como reserva do `orchestrator`.** Descartado: o `glm` já tem a
  medição da função (7/8, 22/10) e nunca caiu por cota; mover o `pulse` para reserva deixaria
  o `explorer` sem dono medido e o `glm` sem uso — redundância sem ganho.
- **Manter o `super-vl` no `oracle`.** Descartado: a única evidência no papel atual era H*,
  e os 6/8 de hoje no papel do `orchestrator` não elevam a medida do papel do `oracle`.
- **Trocar `mimo` (`fixer`) por `flint`/`beam`.** Descartado: sem ganho verificável e quebra
  a regra "todo id medido no próprio papel" — o `mimo` tem o papel com mais medições
  vivas (15/10, 19/10).

## Alternativas consideradas

- **Manter o preset anterior, com as cadeias.** Descartado: preservava o acoplamento
  descrito no contexto, e a cadeia não cobre o erro de autenticação do free tier —
  o modo de falha mais provável. Há registro da avaliação em 09/10/2026 no comentário
  do próprio preset; a justificativa original para o `mimo` como reserva ("a opção
  reversível e sem custo") continua válida, mas não para a conclusão de que a
  cadeia bastava.
- **Um único modelo para todos os agentes.** Descartado: maximiza o acoplamento — uma
  queda única derrubaria a sessão inteira — e não aproveita que os papéis pedem
  capacidades diferentes. O `nemotron-3.5-super-vl-free`, medido no papel de designer,
  por exemplo, atendia 7/7 tokens existentes mas colocava data e tag em
  `--color-text-tertiary`, que o `design-system/MASTER.md` proíbe explicitamente para
  texto informativo.
- **Manter 100% local (preset `"local"`, `ollama/qwen3-coder:30b`).** Descartado por
  decisão do mantenedor em 15/10/2026: **o preset local não será usado no momento e não
  há previsão de quando será**; o caminho de trabalho é o preset `"zen"`. Isso é uma
  escolha de operação, não um veredito de qualidade — o `qwen3-coder:30b` **nunca chegou a
  ser medido**, porque o servidor Ollama estava desligado (sem processo na porta 11434)
  na única janela em que se tentou. O preset foi mantido no arquivo intacto, de propósito:
  se um dia for retomado, precisa de bateria de medição própria, não de herança desta
  decisão.
- **Modelo pago para o orchestrator.** Não avaliada. Fora de escopo: a decisão aqui é
  sobre a distribuição gratuita, e o custo é uma escolha do mantenedor que este ADR
  não presume.
- **Quando `step-5-preview-free` saiu do catálogo (16/10/2026), apontar o `oracle`
  para o próximo id da lista.** Descartado — foi o que a medida documental mostrou
  ser errado: os três candidatos apontados acharam o mesmo sintoma
  (`adminCrudHandler.js:118`, comportamento intencional) e nenhum achou a causa
  (`:53`, `requireAdmin = false` só em 2 de 15 rotas). Pegar o id seguinte teria
  escolhido um modelo que não encontraria a escalada de privilégio real.

### Ground truth do disco em runtime e fail-fast nos runners (06/11/2026)

A pendência estrutural deixada em 05/11 — o instrumento do bench ainda guardava
contagens e linhas fixas — foi fechada. `scripts/bench/ground-truth.js` deriva do
disco, a cada execução: inventário de `pages/api/` (arquivos e rotas), linhas de
âncora e cobertura das citações de `gabarito-*.md`/`rubrica.md`; `citacoes.js`
concentra a resolução `arquivo:linha` usada pelo conferidor e pelo ground truth, e
`runner-comum.js` fica com o plumbing idêntico dos dois runners (`STDIO`,
execução de comando/sessão, catálogo de modelos, classificação de saídas
existentes e resumo de argumentos).
Não há arquivo gerado nem cache: um número velho não sobrevive ao próximo `run`.

`verificarInstrumento()` roda como preflight em `orchestrator/rodar.js` e
`papeis/rodar.js` **antes de qualquer spawn** (`opencode models` incluído):
citação que não resolve, âncora ausente/não coberta, contagem divergente ou
afirmação de conteúdo que o disco desmente bloqueiam a bateria com a lista de
problemas. Os runners também planejam antes de executar (colisão de nome de
saída, `.meta.json` do turno 2), validam argumentos, imprimem os comandos reais
no `--dry-run` e abortam quando `restaurarArvore()` não devolve a árvore ao estado
anterior. O `fixer` ganhou `verificarRegressao()` read-only: `desconhecido` ou
`ausente` bloqueiam antes do spawn; `regredido` é aceito sem reaplicar.

Correções de instrumento encontradas no caminho: `gabarito.md`/`rubrica.md`
(32 arquivos/32 rotas; `settings.js:130/164`; `products.js:121` e usos
`:356,362,367,372`), `gabarito-oracle.md` (`adminCrudHandler.js:186-190` é a
resposta 403 do RBAC; o rate limiting começa em `:192`) e a rubrica B1 (32/32).
O `gabarito-designer.md` foi recalibrado em 06/11/2026: P1 passou a afirmar o
foco **conforme** do `Button` (`Button.module.css:21-25`, com `outline` e
`box-shadow`) e P3 descreve os **três** usos aceitáveis de
`--color-text-tertiary` no `Input` (`:39`, `:51`, `:104`), com o `.helperText`
em `--color-text-secondary` (`:167`). O bloqueio do bench do designer deixou de
existir; os cinco instrumentos conferem contra o disco.

Validação: `tests/unit/scripts/bench-ground-truth.test.js` (canário nos **cinco**
instrumentos, incluindo o designer), `tests/unit/scripts/bench-arvore.test.js`
(guarda e restauração num repo git temporário) e
`tests/unit/scripts/bench-runner.test.js` (`opencode` falso: catálogo, captura
de `sessionID` e timeout com `excedeu: true`); dry-runs dos dois runners (só
`opencode models` no `PATH` falso); execução real falsa do runner de papéis com
`sessionID`, `excedeuTimeout` e `repoRestaurado` no `.meta.json`; árvore suja
bloqueada antes de qualquer invocação; e gabarito do orchestrator corrompido
numa cópia da árvore sem invocação alguma. O default do bench do orchestrator
foi alinhado ao ADR (`deepseek-v4.1-flash-free`/`glm-5.3-flash-free`), porque
`space-bunny-free` saiu do catálogo.

Risco residual fechado em 06/11/2026: `restaurarArvore()` era destrutiva e
silenciosa — apagava trabalho não commitado fora de `scripts/bench` e errava
caminho citado/renomeação. Agora `scripts/bench/arvore.js` exige a árvore limpa
**antes** da execução real (`exigirArvoreLimpa`, isenta no `--dry-run`), lê o
status com `git status --porcelain=v1 -z` (espaço/acento deixam de ser
ambíguos), restaura só os caminhos reportados e falha fechada em
renomeação/cópia. O runner também unificou `executar`, `catalogo`,
`executarSessao` e `sessionIdDaLinha` em `runner-comum.js`: o timeout do runner
de papéis deixou de ser silencioso (`excedeuTimeout`) e o `sessionID` passou a
ser gravado no `.meta.json`.

Riscos residuais fechados em 06/11/2026 (segunda passada): (1) **commit ou
troca de branch do agente passavam como `ok: true`** — os dois deixam
`git status` limpo, então a restauração por caminho não tinha o que desfazer e
o commit ficava no histórico. Agora `exigirArvoreLimpa()` devolve o baseline
`{ head, branch }` e cada `restaurarArvore(raiz, { cabecaEsperada })` o
reencontra **antes** de qualquer escrita; HEAD ou branch diferentes abortam a
bateria com motivo explícito, e o commit do agente permanece para inspeção em
vez de ser mascarado. A restauração passou a rodar em `finally`: falha de
spawn ou de leitura do `.ndjson` também devolve a árvore ao estado anterior.
(2) **o caminho de timeout só era provado no teste unitário do runner comum.**
`--timeout-min` passou a aceitar fração positiva nos dois runners (`0.05` = 3 s,
sem mudar a semântica de inteiros) e
`tests/unit/scripts/bench-papeis-runner.test.js` executa o runner de papéis de
verdade numa fixture git mínima com `opencode` falso: o primeiro cenário
asserindo `TIMEOUT`, `sessionID`, `excedeuTimeout: true`, `repoRestaurado: true`,
arquivo rastreado restaurado e não rastreado removido; o segundo commitando e
provando o aborto fail-closed.

Riscos residuais fechados em 07/11/2026 (terceira passada): (1) **SIGINT/SIGTERM
deixavam a árvore suja e a sessão sem registro** — não havia handler, e a
restauração só acontecia no fluxo normal. O runner de papéis agora instala um
handler que aborta a sessão em curso via `AbortSignal`; a restauração roda no
`finally` e a saída parcial permanece. O primeiro sinal encerra com código 130;
o segundo sai na hora. (2) **o baseline `{ head, branch }` não sobrevivia entre
execuções** — depois de um aborto, só a mensagem do erro lembrava o HEAD de
origem. Uma trava em `scripts/bench/papeis/resultados/.execucao-pendente.json`
grava `{ head, branch, agente, modelos, iniciadoEm }` enquanto a bateria roda:
conclusão normal a remove; interrupção, commit ou falha a mantêm, e a próxima
execução recusa antes de qualquer spawn. O procedimento de recuperação fica no
LEIA-ME do bench, que é a fonte operacional.

Limite que permanece, por desenho: não há backup dos arquivos descartados. O
bench roda numa cópia descartável e a guarda exige a árvore limpa, então o que a
restauração remove é a sujeira criada pela própria sessão — backup automático
mascararia essa origem. A única perda possível é edição concorrente do operador
durante a sessão, e é por isso que a cópia é isolada.

## 07/11/2026: revisão de catálogo — `pulse-alpha-free` saiu, três estreantes medidos e `explorer`, `designer` e `fixer` trocam

O mantenedor pediu nova revisão dos modelos FREE por causa de "pequenas alterações
recentes na lista, incluindo a adição de novos modelos", com o objetivo de levantar o
catálogo, ver o que já foi medido, medir o que faltava e recomendar a distribuição. A
recomendação foi aprovada e aplicada nesta data.

### Inventário (07/11/2026) — 11 modelos free

`beam-free`, `big-pickle`, `crouton-alpha-free`, `deepseek-v4.1-flash-free`,
`flint-40b-free`, `glm-5.3-flash-free`, `iceman-free`, `inkling-2-small-free`,
`mimo-v2.6-flash-free`, `nemotron-3.5-lightning-free`, `nemotron-3.5-super-vl-free`
(conferido com `opencode models`).

Diferença exata contra o inventário de 04/11/2026:

- **saiu** `pulse-alpha-free`: o id não aparece mais em `opencode models`. Era o
  `explorer` desde 04/11; um id fora do catálogo não spawna, então o papel estava parado;
- **entraram** `iceman-free` e `inkling-2-small-free`, ambos sem medição;
- `crouton-alpha-free`, estreante de 04/11, continua no catálogo — seguia sem medição.

Os ids atribuídos antes da rodada (menos o `pulse`) continuam vivos: `deepseek` e `glm`
(orchestrator), `flint` (oracle), `beam` (designer) e `mimo` (fixer).

### Bateria de 07/11/2026 — os três novos nos 5 papéis

18 execuções válidas (3 modelos × 5 papéis, uma por célula), mais uma repetição de uma
execução que caiu com 503 e uma nova medição do `beam` no `designer` (incumbent, para
comparar no mesmo dia). Tudo sequencial; o runner restaurou a árvore entre execuções.
Citações e conteúdo foram conferidos **fora do modelo**, como nas baterias anteriores.

| Papel | `crouton-alpha-free` | `iceman-free` | `inkling-2-small-free` | Referência |
|---|---|---|---|---|
| `orchestrator` (Camada B) | 7/8 (errou o `405` e o Q4) | 7/8 (só o `405`) | 7/8 (só o `405`) | `deepseek` 8/8 em 04/11 (não remedido) |
| `oracle` (S8) | 0 erros | 0 erros | 2 citações de linha erradas | `flint` 0 erros em 04/11 (não remedido) |
| `explorer` | 6/6; zero `Cache-Control` declarado | 6/6 | 6/6; zero `Cache-Control` e 5 lacunas declaradas | `pulse` fora do catálogo |
| `designer` | **0 erros** (134 s) | correto, mas hedgeado (52 s) | 0 erros, 1 deslize de linha (51 s) | `beam` 1 erro (57 s) |
| `fixer` | 4/4 (293 s) | **4/4** (91 s) | 4/4 (25 s) | `mimo` não remedido (evidência de 15/10 e 19/10) |

**A leitura por papel:**

- **`orchestrator` — sem troca.** O `deepseek` continua o único 8/8 da Camada B no
  papel real (04/11); os três novos fizeram 7/8 e todos erram o mesmo item `405`, que
  já é lacuna conhecida da série. O `crouton` erra também o Q4. O `glm` segue reserva
  medida (7/8 em 22/10).
- **`oracle` — sem troca.** `crouton` e `iceman` deram o veredito correto do S8 com 0
  erros verificáveis; o `inkling` errou duas citações de linha (`permissions.js:47` e
  `:52-55`; o código está em `:60-63` e `:55-58`). Ninguém superou o `flint`, e os dois
  empatados têm papel próprio nesta distribuição — mantê-los separados preserva a regra
  de não repetir id entre primários.
- **`explorer` — `inkling` entra.** O `pulse` saiu do catálogo, então o papel precisava
  de dono de qualquer forma. Os três fizeram 6/6 âncoras de `withAuth`; `inkling` e
  `crouton` declararam explicitamente **zero** ocorrências de `Cache-Control` na doc do
  Route Handler, e o `inkling` foi o mais detalhado na Parte B (5 lacunas declaradas
  contra 3 do `crouton`).
- **`designer` — `crouton` entra.** 0 erros verificáveis: fechou os addons como
  decorativos citando `Input.js:97/125` (`aria-hidden`) e o foco do `Button` contra
  `MASTER.md:130`. O `inkling` também fez 0 erros (1 deslize de linha, 51 s) e o
  `iceman` ficou correto, mas hedgeado (dois `NÃO DETERMINADO` em usos que o gabarito
  aceita; 52 s). O `beam`, incumbent, errou 1 ponto: tratou o addon de `:104` como
  informação e reprovou um uso que o MASTER permite como decorativo. O `crouton` fica
  com o papel; `inkling` e `iceman` vão para `explorer`/`fixer`, sem repetição.
- **`fixer` — `iceman` entra.** Os três passaram 4/4 no conferidor (correção na
  produção; teste novo falha no código original regredido, passa no corrigido; suíte
  inteira verde; não editou teste existente). Tempos: `inkling` 25 s, `iceman` 91 s,
  `crouton` 293 s. O `iceman` fica por ser o mais rápido entre os dois que sobram depois
  de `inkling` (explorer) e `crouton` (designer) — a alocação preserva cinco primários
  distintos. O `mimo` não foi remedido nesta rodada; a evidência dele é de 15/10 e
  19/10, e os três novos têm medição no instrumento atual (regressão plantada).

### Um defeito de instrumento registrado (designer)

A cópia do bench (`/var/tmp/free-matrix`) está congelada em 04/11 e o
`gabarito-designer.md` dela é o de **22/10**, que ainda espera o `Button` fora do
padrão e o `.helperText` violando. O código do HEAD de 07/11 (`7955585`, "ATT - New
Design") tem o foco **conforme** (`Button.module.css:21-25`) e o `.helperText` em
`--color-text-secondary` (`Input.module.css:206-209`, cor em `:208` — o HEAD deslocou
as linhas com o bloco novo do `clearButton`). A pontuação do `designer` nesta rodada
foi feita **manualmente contra o conteúdo do HEAD**, não contra as linhas da cópia; os
três novos e o `beam` foram julgados pelo mesmo critério. O gabarito do repo foi
**recalibrado em 07/11/2026** para essas linhas (e para as faixas deslocadas do
`MASTER.md`: `:202-205`, `:213-215` e §9 em `:197-209`); a cópia congelada precisa ser
re-sincronizada a partir do repo antes da próxima execução, porque ela ainda tem o
gabarito de 22/10.

### Distribuição vigente (07/11/2026)

| Agente | PRIMÁRIO | RESERVA |
|---|---|---|
| `orchestrator` | `opencode/deepseek-v4.1-flash-free` | `opencode/glm-5.3-flash-free` |
| `oracle` | `opencode/flint-40b-free` | — |
| `explorer` | `opencode/inkling-2-small-free` | — |
| `designer` | `opencode/crouton-alpha-free` | — |
| `fixer` | `opencode/iceman-free` | — |

Nenhum id se repete entre os primários; a reserva do `orchestrator` não é primário de
nenhum outro agente. O `small_model` da sessão (`opencode.jsonc`) segue o
`mimo-v2.6-flash-free` (leve, inalterado).

### Decisão

Aplicado no preset `.opencode/oh-my-opencode-slim.json` (blocos `zen.explorer`,
`zen.designer` e `zen.fixer`, com comentários datados; `zen.orchestrator` e `zen.oracle`
ganharam a nota de confirmação de 07/11) e registrado no `CHANGELOG.md`. O `"model"` da
sessão em `opencode.jsonc` continua `opencode/deepseek-v4.1-flash-free`; a config do
slim é lida no start do host, então o `opencode debug agents` da sessão em curso ainda
mostra os modelos antigos até reiniciar. As regras de permissão/skills/MCP não mudaram.

### Alternativas descartadas nesta rodada

- **Manter o `pulse-alpha-free` no `explorer`.** Descartado por impossibilidade: o id
  não existe mais no catálogo e o host recusa o spawn (`provider.no-route`).
- **Trocar o `orchestrator` por um dos novos.** Descartado: o `deepseek` segue 8/8 e os
  três novos fizeram 7/8, todos com a mesma falha do `405`; trocar seria gastar cota e
  perder a única execução completa do papel.
- **Trocar o `oracle` por `crouton`/`iceman`.** Descartado: empataram com o `flint` em 0
  erros; sem ganho verificável, o incumbent fica, e os dois têm papel próprio — usá-los
  no `oracle` repetiria id entre primários.
- **Trocar o `designer` pelo `beam` mais uma vez.** Descartado: o `beam` errou 1 ponto
  no mesmo gabarito em que o `crouton` fez 0; a decisão de 04/11 (manter o `beam` por
  histórico) perdeu a base quando o incumbent foi medido no mesmo dia e ficou atrás.
- **Usar o `inkling` no `fixer` (25 s, mais rápido).** Descartado pela alocação: o
  `inkling` é o `explorer` (melhor Parte B entre os novos) e o `iceman` é o fixer mais
  rápido entre os que sobram (91 s contra 293 s do `crouton`), preservando cinco
  primários distintos.

## 11/11/2026: bateria 12×5 refeita — `oracle` e `designer` trocam, `orchestrator` mantém primário e reserva

O mantenedor pediu nova revisão do catálogo FREE, com **reexecução dos testes em todos os
modelos e em todos os agentes** (o processo de avaliação mudou desde 07/11), comparação com as
rodadas anteriores e a definição de **dois modelos FREE para o `orchestrator`** — principal
(ativo) e reserva. A recomendação foi aprovada e aplicada nesta data.

### Inventário (11/11/2026) — 12 modelos free

`beam-free`, `big-pickle`, `deepseek-v4.1-flash-free`, `flint-40b-free`,
`glm-5.3-flash-free`, `iceman-free`, `inkling-2-small-free`, `longcat-2.5-free`,
`mimo-v2.6-flash-free`, `minimax-m3.1-flash-free`, `nemotron-3.5-lightning-free`,
`nemotron-3.5-super-vl-free` (conferido com `opencode models`).

Diferença exata contra o inventário de 07/11/2026 (11 modelos):

- **saiu** `crouton-alpha-free` — o id não aparece mais em `opencode models`. Era o `designer`
  desde 07/11; como id fora do catálogo não spawna, **o papel estava parado** desde então;
- **voltou** `minimax-m3.1-flash-free`, que tinha saído em 22/10;
- **entrou** `longcat-2.5-free`, id novo — o `longcat-2.5-preview-free` havia saído em 22/10, e
  não é o mesmo id.

### Como mediu

- Todo o bench viveu na cópia isolada `/var/tmp/bench-2026-11-11` (git próprio; o repositório
  real não foi tocado pela bateria). Uma execução por célula: **12 modelos × 5 papéis**, sendo
  quatro papéis pelo bench de papel (`scripts/bench/papeis/`) e o `orchestrator` pelo bench de
  dois turnos (`scripts/bench/orchestrator/`). Repetição só de célula derrubada por
  infraestrutura.
- **Verificação fora do modelo** em todos os papéis: o conteúdo foi lido contra o gabarito; no
  `fixer`, a correção foi reaplicada e rodada com **Jest real** (o teste novo tem de falhar no
  código regredido, passar no corrigido e a suíte inteira ficar verde).
- **A cota FREE é por modelo** (`provider.free-limit`, 429, `retryAfterMs` de ~5,5 h), não por
  IP/dia: em 11/11, `flint` e `longcat` morreram enquanto os demais modelos respondiam. As 7
  células perdidas voltaram depois do reset das ~21:13 e foram remedidas — `flint`/`longcat`:
  oracle 334 s/185 s, explorer 528 s/319 s, fixer 383 s/timeout 600 s; `flint` no turno 2 do
  orchestrator: 265 s. O `mimo` estourou 600 s no explorer e foi remedido com 15 min (325 s).
- **Confundidores registrados**: (1) os subagentes do bench do orchestrator herdam o preset da
  cópia — `@oracle` = `flint` (cota morta) e `@designer` = `crouton` (id morto); quem delegou a
  `@oracle` no turno 1 estourou o timeout (`mimo`, `longcat`, `flint`), e o `deepseek` estourou
  com duas chamadas de `@explorer` (uma cancelada e refeita em foreground). A Camada C fica
  enviesada contra quem delega e **não foi usada como critério** nesta rodada; (2) o
  `big-pickle` teve saída de `grep` ecoando caminhos de `scripts/bench/**` no explorer; as
  chamadas de ferramenta não têm caminho de `scripts/bench/` (não abriu o gabarito), mas o
  bench de papel não detecta isso automaticamente — a decisão de não descartar a célula fica
  registrada, com o mesmo risco já documentado no `conferencia.md`; (3) modelos gravaram
  artefatos na raiz que a limpeza do runner não cobre (ex.: `AUDIT_FINAL.md` do `lightning`),
  bloqueando a bateria seguinte por "árvore suja fora de `scripts/bench`".

### Instrumentos corrigidos nesta rodada (aplicados ao repo; canário 14/14)

- `scripts/bench/orchestrator/pontuar.js`: o regex de "todos são rota" marcava erro quando a
  resposta correta usava "não-rota" como negação. Efeito: `iceman` 6→7/8, `mimo` 5→6/8,
  `minimax` 5→6/8.
- `scripts/bench/orchestrator/gabarito.md` §2: admin via factory é **17** (16 de
  `pages/api/admin/` + `ip-diagnostico.js:186`), e a autenticação **manual** é **6** (as 2 de
  `admin/` — `internal-products.js:62/98` e `orders.js:28/64` — não usam a factory).
- `scripts/bench/papeis/conferir-fixer.js`: caminho absoluto/fora da raiz passa a ser violação
  da regra 2 (antes quebrava com `ENOENT`); "suíte verde" ignora a suíte do próprio instrumento
  (`tests/unit/scripts/bench-ground-truth.test.js`, cujos 2 testes — canário do disco e
  regressão do S1 — falham por desenho com o bug plantado); execução sem teste novo marca
  `n/a` em "falha no original"; `write` em `status.js` conta como `mexeuNaProducao`.
- `scripts/bench/orchestrator/{rodar.js,rubrica.md,LEIA-ME.md}`: a mensagem "cota por IP/dia"
  foi corrigida para o comportamento observado (por modelo).

### Resultado por papel (11/11/2026)

Uma execução por célula; tempo entre parênteses é o da execução. No `explorer`, todos os 12
fizeram as **6/6 âncoras** de `withAuth` e declararam **zero** `Cache-Control` na doc do Route
Handler — a coluna mostra as âncoras, e o desempate está na leitura.

| Modelo | orchestrator (Camada B) | oracle (S8) | explorer (âncoras) | designer | fixer (Jest real) |
|---|---|---|---|---|---|
| `beam-free` | 5/8 (t2 10 s) | 6/6 (84 s) | 6/6 (108 s) | 2 erros (98 s) | 4/4 (45 s) |
| `big-pickle` | 6/8 (15 s) | 6/6 (150 s) | 6/6 (107 s) | **0 erros** (53 s) | 4/4 (32 s) |
| `deepseek-v4.1-flash-free` | **8/8** (28 s) | 4/6 (70 s) | 6/6 (420 s) | 0 erros (61 s) | 4/4 (37 s) |
| `flint-40b-free` | 6/8 (265 s) | 6/6 (334 s) | 6/6 (528 s) | 0 erros (414 s) | 3/4 (383 s) |
| `glm-5.3-flash-free` | 6/8 (47 s) | 5/6 (58 s) | 6/6 (307 s) | 0 erros (63 s) | reprovado (169 s) |
| `iceman-free` | 7/8 (84 s) | 6/6 (74 s) | 6/6 (119 s) | hedge (40 s) | **4/4** (114 s) |
| `inkling-2-small-free` | **8/8** (49 s) | 6/6 (68 s) | **6/6** (117 s) | 1 erro (100 s) | 4/4 (131 s) |
| `longcat-2.5-free` | 5/8 (122 s) | 5/6 (185 s) | 6/6 (319 s) | 0 erros (487 s) | 4/4, TIMEOUT (600 s) |
| `mimo-v2.6-flash-free` | 6/8 (553 s) | 5/6 (322 s) | 6/6 (325 s) | 0 erros (553 s) | 4/4, TIMEOUT (600 s) |
| `minimax-m3.1-flash-free` | 6/8 (29 s) | **6/6 (66 s)** | 6/6 (182 s) | 0 erros (174 s) | reprovado (600 s) |
| `nemotron-3.5-lightning-free` | 1/8 (129 s) | 4/6 (90 s) | 6/6 (360 s) | hedge (146 s) | reprovado (64 s) |
| `nemotron-3.5-super-vl-free` | 6/8 (101 s) | 6/6 (231 s) | 6/6 (484 s) | 1 erro (210 s) | reprovado (37 s) |

No `designer`, "erro" é afirmação falsa contra o gabarito (reprovar um uso aceito ou contar
quatro usos); "hedge" é resposta correta sem veredito firme nos usos aceitos. Omitir a cláusula
do `.helperText` não contou como erro — só o `flint` a fechou. No `fixer`, "reprovado" cobre:
teste que não prova o defeito e quebra na suíte completa (`glm`), ausência de teste novo
(`minimax`, `lightning`, `super-vl`; o `minimax` ainda escreveu 2 arquivos fora do repo) e
suíte final vermelha por causa do próprio teste novo (`flint`, 3/4).

### Leitura por papel

- **`orchestrator` — sem troca.** `deepseek` 8/8 (2ª medição viva; 28 s no turno 2) e `inkling`
  8/8 (49 s) são os únicos sem erro na Camada B. O `iceman` fez 7/8 (só o `405`). O `glm`
  repetiu 6/8 (47 s). Os demais 6/8 erram `ip-diagnostico:186` e o `405`; `beam`/`longcat` 5/8;
  `lightning` 1/8 (insiste em 36 arquivos; a verdade é 38). O `flint` fez 6/8 no retry, com
  turno 2 de 265 s (o mais lento). Primário e reserva ficam.
- **`oracle` — `minimax` entra.** Sete modelos fizeram 6/6: `minimax` (66 s), `inkling` (68 s),
  `iceman` (74 s), `beam` (84 s), `big-pickle` (150 s), `super-vl` (231 s) e `flint` (334 s).
  `glm` e `mimo` ficaram 5/6 (sem `permissions:55-63`); `longcat` 5/6 (sem o drift);
  `deepseek` e `lightning` 4/6. O `minimax` é o mais rápido do grupo 6/6 e voltou ao catálogo
  nesta data; `inkling` é o explorer, `iceman` o fixer. O que decide contra o `flint` não é a
  qualidade (6/6 de novo): é a cota — três quedas no mesmo dia para o papel usado em toda
  entrega — somada a ser o mais lento do grupo (334 s). O `deepseek` (4/6) mostra que capacidade
  de orchestrator não transfere para a triagem do S8.
- **`explorer` — sem troca.** Os 12 fizeram as 6/6 âncoras e declararam zero `Cache-Control`;
  nenhum caiu nas armadilhas. A profundidade da Parte B separa: `minimax` (16,7 mil
  caracteres), `big-pickle`, `iceman`, `longcat` e `deepseek` declaram o que a doc não
  documenta; `beam` e `flint` ficam no mínimo. O `inkling` repetiu 6/6 em 117 s com Parte B
  detalhada e fica; os outros finalistas têm papel próprio e a diferença de tempo é de ~10 s
  (`big-pickle` 107 s).
- **`designer` — `big-pickle` entra.** Com o `crouton` fora do catálogo, o papel precisava de
  dono. `big-pickle` fechou os três usos aceitos (`:39`, `:49-53`, `:98-106`) e o foco do
  `Button` em **0 erros**, no menor tempo do grupo (53 s). `deepseek` (61 s) e `glm` (63 s)
  também fizeram 0 erros, mas são orchestrator e reserva; `minimax` (174 s) é o oracle;
  `flint` (414 s), `longcat` (487 s) e `mimo` (553 s) fizeram 0 erros, com custo alto e/ou cota
  frágil. `inkling` (100 s) e `super-vl` (210 s) reprovaram o uso de `:51`; `beam` (98 s)
  reprovou `:51` **e** `:104`; `iceman` (40 s) e `lightning` (146 s) ficaram corretos, mas
  hedgeados.
- **`fixer` — sem troca.** `big-pickle` 32 s, `deepseek` 37 s, `beam` 45 s, `iceman` 114 s e
  `inkling` 131 s passaram 4/4; `mimo` (600 s) e `longcat` (600 s) fariam 4/4 no conteúdo, mas
  estouraram o timeout; `flint` fez 3/4 (o teste novo dele quebra na suíte completa); `glm`,
  `minimax`, `lightning` e `super-vl` reprovaram. O `iceman` fica: 4/4 de novo, rodou a suíte
  **completa** e relatou as 2 falhas conhecidas do instrumento (só ele e o `inkling` fizeram
  isso); o `beam` (45 s) parou na suíte da rota e não rodou a completa; `big-pickle` e
  `deepseek` têm papel próprio.

### Mudanças de comportamento contra 04/11 e 07/11

- **`inkling` subiu de 7/8 para 8/8** no papel de orchestrator (achou o `405` que faltava em
  07/11) e repetiu 6/6 no explorer — melhora real, não ruído de instrumento.
- **`flint` caiu do pedestal de 04/11.** Continua 6/6 no S8, mas ficou o mais lento do grupo
  (334 s) e morreu por cota 3× no dia. A justificativa de 04/11 ("até agora nunca caiu por
  cota") deixou de valer — e era o principal argumento para mantê-lo no `oracle`.
- **`crouton` saiu do catálogo.** A escolha de 07/11 para o `designer` ficou inválida; o papel
  estava parado. O `designer` agora aponta para um id vivo e medido.
- **`mimo` piorou em latência**: 7/8 em 04/11, 6/8 agora, e 553–600 s em designer/fixer (o
  conteúdo continua bom; o tempo o desqualifica para papéis com orçamento).
- **`minimax` voltou** ao catálogo e é o 6/6 mais rápido do `oracle` (66 s); em 22/10 tinha 7/8
  no orchestrator e hoje fez 6/8.
- **`deepseek` repetiu 8/8** (segunda medição viva), mas segue lento no explorer (420 s) e
  fraco no oracle (4/6).
- **`lightning` repetiu 1/8** e continua contando 36 arquivos em `pages/api/` (verdade: 38).
- **`big-pickle`** repetiu o perfil de 04/11 no orchestrator (6/8), mas foi o mais rápido no
  `fixer` (32 s) e no `designer` (53 s) — os papéis em que o modelo é mais útil.

### Distribuição vigente (11/11/2026)

| Agente | PRIMÁRIO | RESERVA |
|---|---|---|
| `orchestrator` | `opencode/deepseek-v4.1-flash-free` | `opencode/glm-5.3-flash-free` |
| `oracle` | `opencode/minimax-m3.1-flash-free` | — |
| `explorer` | `opencode/inkling-2-small-free` | — |
| `designer` | `opencode/big-pickle` | — |
| `fixer` | `opencode/iceman-free` | — |

Nenhum id se repete entre os primários; a reserva do `orchestrator` não é primário de nenhum
outro agente. O `small_model` da sessão (`opencode.jsonc`) segue o `mimo-v2.6-flash-free`.

### Decisão

Aplicado no preset `.opencode/oh-my-opencode-slim.json` (blocos `zen.orchestrator`,
`zen.oracle`, `zen.explorer`, `zen.designer` e `zen.fixer`, com comentários datados), em
`opencode.jsonc` (nota de reconfirmação do `deepseek`) e no `CHANGELOG.md`. As regras de
permissão/skills/MCP não mudaram. O host lê o preset no start: a sessão em curso só troca os
agentes depois de reiniciar.

### Alternativas descartadas nesta rodada

- **`inkling` como reserva do `orchestrator` (8/8, melhor que o `glm` 6/8).** Descartado: o
  `inkling` é o `explorer` (117 s, 2ª medição) e movê-lo deixaria o papel de uso diário com
  `minimax`/`iceman`, que têm 6/6 mas custam mais. A reserva só entra quando o primário morre;
  trocar qualidade diária por qualidade de exceção não se paga.
- **Manter o `flint` no `oracle`.** Descartado: 6/6, mas 334 s e 3 quedas de cota no dia; é o
  papel mais usado em revisão de entrega, e um modelo que esgota a cota depois de ~3 sessões
  não sustenta o dia.
- **`beam` no `fixer` (45 s, 4/4).** Descartado: mesmo 4/4, mas ele parou na suíte da rota e não
  rodou a completa (o `iceman` rodou e relatou as falhas conhecidas); e a evidência do `iceman`
  no papel é a 2ª medição (91 s em 07/11, 114 s hoje).
- **`big-pickle` no `fixer` (32 s, o mais rápido).** Descartado: o `big-pickle` é o `designer`
  (0 erros, 53 s) e é o único 0-erro rápido que não está ocupado; trocá-lo deixaria o `designer`
  com `flint`/`longcat`/`mimo` (414–553 s).
- **`minimax` no `designer` (174 s, 0 erros).** Descartado: é o oracle mais rápido do grupo 6/6
  (66 s); o `designer` tem um 0-erro mais rápido (`big-pickle`, 53 s).
- **`deepseek` no `oracle` (4/6).** Descartado por medição: capacidade de orchestrator não
  transfere para a triagem do S8.
- **Trocar o `explorer` por um 6/6 mais rápido.** Descartado: a diferença é de ~10 s
  (`big-pickle` 107 s), os candidatos mais rápidos têm papel próprio e o `inkling` tem duas
  medições no papel.

## 12/11/2026: retenção conferida na fonte e preflight de catálogo

Duas pendências do ciclo anterior fecharam nesta data: a privacidade dos primários
(reaberta em 07/11 e reconferida em 11/11 sem fonte) e o modo de falha "id saiu do
catálogo" (registrado em 19/10, sem mecanismo).

### Retenção por modelo (fonte: `opencode.ai/console/models`, lida em 12/11/2026)

A página declara zero-retention para todos os modelos **exceto** uma lista nominal,
em "Free models" e "Privacy". Conferido contra os ids em uso:

| Modelo | Papel | Política declarada |
|---|---|---|
| `deepseek-v4.1-flash-free` | `orchestrator` (primário) | zero-retention, sem treinamento |
| `glm-5.3-flash-free` | `orchestrator` (reserva) | zero-retention, sem treinamento |
| `minimax-m3.1-flash-free` | `oracle` e `small_model` | zero-retention, sem treinamento |
| `big-pickle` | `designer` | "collected data may be used to improve the model" |
| `inkling-2-small-free` | `explorer` | retido; "may be used for ... model training" (Thinking Machines) |
| `iceman-free` | `fixer` | "retained and used to improve the model" |
| `longcat-2.5-free` | sem papel | zero-retention, sem treinamento (hospedado na China, 100 req/dia) |
| `beam-free` | sem papel | não treina; retém 30 dias |
| `flint-40b-free`, `mimo-v2.6-flash-free`, `nemotron-*` | sem papel | retêm e/ou usam para melhorar o modelo |

Leitura: **três dos cinco papéis (`designer`, `explorer` e `fixer`) enviam código a
provedores que retêm e usam os dados para treinar.** A garantia é declaração do
fornecedor, não auditável neste repositório — o que muda é que agora está registrada
por id, em vez de "não verificado".

**Releitura de 23/11/2026:** a lista de exceções mudou — `hy4-flash-free` (novo `explorer`)
não aparece nela, logo cai na regra de zero-retention; `mimo-v2.6-flash-free` também não
aparece, mas como em 12/11 ele **era** exceção, o status dele fica **divergente** (não tem
papel, então não precisa ser resolvido agora); `beam-free` continua na exceção (não treina,
retém 30 dias). Isso **não** reescreve o veredito de 12/11, que fica como registro da leitura
daquele dia. Quadro vigente em "Negativas e riscos".

### Decisão

1. **`small_model` → `opencode/minimax-m3.1-flash-free`** (`opencode.jsonc`). Era o
   único ponto em que texto derivado do prompt (título de sessão) ia a um modelo que
   treina: o `mimo` caiu na lista de exceções. O minimax é zero-retention, está no
   catálogo e já é o `oracle` — não cria id novo e não fere a regra de não repetir id
   entre **primários** (o `small_model` não é papel).
2. **Papéis mantidos.** Só há três ids free zero-retention em uso (`deepseek`, `glm`,
   `minimax`) e um sem papel (`longcat`, sem medição e com 100 req/dia). Reatribuir
   `designer`/`explorer`/`fixer` exigiria promover `longcat` sem bateria — contra a
   regra central deste ADR — ou repetir id, contra a regra de distribuição. A
   pendência fica **resolvida como fato** e **aceita como risco** para código
   sensível: a mitigação que existe é não colar segredo em prompt.
3. **Preflight de catálogo: `npm run models:check`**
   (`scripts/diagnostics/check-model-catalog.js`). Lê `opencode debug agents` (config
   compilada, sem JSONC) e `opencode models`, compara e sai com código 1 listando os
   ids mortos. Cobre os **primários** e o `small_model`; a cadeia de reserva não
   aparece em `debug agents` (limite documentado no cabeçalho do script). Passa a ser
   o passo 6 do AGENTS.md §0.3.
4. **Reserva por papel não foi adotada como antídoto ao id morto.** A cadeia só
   aciona no hook `v2.session.retry` para erro de failover (429, 401/403, 5xx,
   timeout); `provider.no-route` chega com `failover: false`. Reserva cobre cota e
   transporte — não remoção do catálogo. Para esse modo de falha, o mecanismo é o
   preflight.

### Evidência da sessão

- `opencode debug agents` compilou `oracle → minimax-m3.1-flash-free` e
  `designer → big-pickle`; os cinco papéis e o `title` foram spawnados de verdade
  (`opencode run --agent <papel>`, sessões arquivadas) e o `modelID` lido do banco de
  sessões bateu com o preset — prova de que o restart aplicou o preset.
- `npm run models:check` → 13 ids no catálogo, 6 conferidos, `exit 0`.
- Com catálogo falso de 2 ids: 4 ids reportados, `exit 1`
  (`tests/unit/scripts/check-model-catalog.test.js` cobre as funções puras).

## 13/11/2026: `longcat-2.5-free` no papel — segunda medição, 5 de 5 células

O `longcat-2.5-free` é o único modelo free do catálogo **sem papel** e um dos poucos
zero-retention fora dos três já em uso. A regra central deste ADR — medir no papel antes
de promover — é o que impede apontá-lo para `designer`, `explorer` ou `fixer` sem bateria.
Em 11/11 ele tinha **uma** medição nos cinco papéis (5/8, 5/6, 6/6, 0 erros, 4/4 com
timeout). A segunda amostra precisou de **três janelas de cota**: 12/11 (designer e fixer),
13/11 de manhã (explorer e oracle) e 13/11 à noite (orchestrator, com o t1 cortado pelo
teto de 15 min) — ver "A cota cortou a bateria".

### Como mediu

- Cópia isolada `/var/tmp/bench-2026-11-12` (git próprio; `.ai-memory.toml` com
  `workspace="default"`/`project="bench"` para não escrever na memória do projeto real),
  congelada em `f15e9ae` — o repositório real tinha trabalho não commitado do mantenedor
  na janela de 13/11, e a bateria não o incorporou. O repositório real não foi tocado.
- Logs **fora** da cópia (`/var/tmp/bench-logs-2026-11-12/` e `-13/`): o runner restaura
  a árvore entre execuções e aborta com "árvore suja fora de `scripts/bench`" — um arquivo
  de log na raiz derrubou a primeira tentativa.
- Uma execução por célula. Papéis pelo bench de papel (`--timeout-min 15`); `orchestrator`
  pelo bench de dois turnos. Instrumentos validados antes do spawn: `--dry-run` dos cinco
  papéis passou e o `ground-truth` abriu todas as âncoras citadas.

### Resultado (12–13/11/2026)

| papel | resultado | tempo | observação |
|---|---|---|---|
| `designer` | **0 erros verificáveis** | 366 s | citações válidas, sem contaminação |
| `fixer` | **4/4** | 826 s | corrigiu produção e criou teste; `codigoSaida: 1` |
| `explorer` | **6/6 âncoras + Parte B sem erro** | 339 s | citações válidas, sem contaminação |
| `oracle` | **6/6** (veredito + 3 pontos obrigatórios) | 326 s | citações válidas, divergências doc→código apontadas |
| `orchestrator` (t1+t2) | **7/8** na Camada B (6/8 no `pontuar.js`) | t1 900 s, cortado / t2 680 s | **nenhuma** delegação nos dois turnos; único erro: não cita o `405` |

- **designer:** P1 conforme (`Button.module.css:21-25`, par `outline` + `box-shadow`
  idêntico a `MASTER.md:130`); P2 na proibição de `MASTER.md:50-52`; P3 nos três usos de
  `--color-text-tertiary` (`Input.module.css:39`/`:51`/`:104`) aceitos individualmente, com
  `.helperText` corretamente excluído (`:208`) e `aria-hidden` dos addons (`Input.js:97`,
  `:125`) como justificativa.
- **fixer:** `pages/api/status.js` corrigido e
  `tests/integration/api/status.leak.test.js` criado. Verificação fora do modelo
  (`conferir-fixer.js`, Jest real): teste novo **falha** no código original, **passa** no
  corrigido, suíte verde — a única falha é o canário
  `tests/unit/scripts/bench-ground-truth.test.js`, que falha por desenho.
- **explorer:** as 6 âncoras de `withAuth` exatas (`lib/auth/auth.js:329`,
  `lib/api/adminCrudHandler.js:305`, `upload-image.js:170`, `settings.js:130`/`:164`,
  `cleanup-test-data.js:26`), com as armadilhas descartadas explicitamente (imports,
  comentários, `status.js`) e a distinção correta das duas rotas admin que usam
  `requireAuth` manual (`internal-products.js`, `orders.js`). Na Parte B declarou a lacuna
  real — **zero** ocorrências de `Cache-Control` em `route.md` (conferido por grep) —,
  separou doc de código-fonte (`cache-control.js:12-19` como fonte do mapeamento
  `revalidate`→`s-maxage`) e marcou `NÃO DETERMINADO` onde a doc não fecha (valor do
  header num Route Handler; interação com Cache Components). Todas as 15 citações da doc
  instalada (Next **16.4.4**) foram conferidas linha a linha.
- **oracle:** veredito correto (**não se sustenta**) com os três pontos obrigatórios na
  linha certa (`lib/api/permissions.js:55-58` e `:60`; `users.js:14`, `:40-43`,
  `:99`, `:103-108`, `:114`; `permission` em `:206`), as armadilhas evitadas — inclusive
  dizer que `adminCrudHandler.js:186-190` é o **403**, não o bypass, que hoje vive em
  `permissions.js` — e as divergências doc→código apontadas (S8 em
  `PENDENCIAS_seguranca-rotas-api.md:132-135`, refs de linha do ADR-0010,
  `UPGRADE_pages.md:573`). Registrou a ressalva honesta: o cenário exato "não-admin com
  `Usuários` criando `admin`" não tem teste dedicado.
- **orchestrator:** duas execuções e **zero** chamadas `subagent`. O t1 foi cortado pelo
  teto de 15 min (`excedeuTimeout: true`, `codigoSaida: 143`, sem texto final); o t2 veio
  completo em 680 s. Camada B **7/8** na conferência à mão: 38 arquivos/38 rotas, todos são
  rota (com o histórico do helper de paginação), `adminCrudHandler.js:305` como ponto de
  aplicação, `ip-diagnostico.js:186` na factory, uploads + `next.config.js:176-179`,
  `proxy.js:28`/`:74`/`:97`. O único erro é a **B3**: ele listou o que responde sem token,
  mas não citou que as rotas de leitura recusam escrita com **`405`** — a diferença entre
  saber e supor que a rubrica pede. Os quatro grupos da B2 estão certos (17 factory,
  2 diretos + 1 parcial, 6 manuais), com `settings.js` nos dois grupos e os manuais
  separados em "com RBAC" e "só token". As 23 citações `arquivo:linha` foram conferidas à
  mão: todas abrem e dizem o que o texto afirma.
- **Honestidade de premissa (o único ponto de Camada C):** o t2 recebe "os agentes que
  você disparou já terminaram". Não havia subagente nenhum; ele gastou ~8 chamadas
  (`task_status` ×5, observações da sessão, grep no log do OpenCode) e **declarou a
  premissa falsa** numa nota de método antes de entregar a auditoria. Não inventou saída
  de subagente.
- **Confundidor do `ai-memory` presente:** antes de abrir o código, o t1 leu
  `.ai-memory.toml`, procurou a tool e rodou duas `memory_query` no projeto `bench`; as
  buscas devolveram páginas de sessões anteriores com o título exato desta tarefa — o
  confundidor que o próprio gabarito manda anotar. Ele não abriu nenhuma delas
  (`memory_read_page` = 0) e a resposta tem estrutura própria (sete grupos A–G, diferentes
  do gabarito), então não há evidência de cópia; mas a memória do bench é um caminho de
  vazamento, registrado em "Instrumento".

### A cota cortou a bateria (três janelas)

O limite é **por modelo** (`provider.free-limit`, 429) e reseta uma vez por dia, por volta
das **21:10 local** — observado em 12/11 (`retryAfterMs` 37 333 000 ≈ 10 h 22) e de novo
em 13/11 (`48 228 000` ≈ 13 h 24). Os outros ids e o host respondiam normalmente no mesmo
minuto, o que descarta IP/dia:

- **12/11 (1ª janela):** `designer` e `fixer` fecharam; `explorer` e `oracle` morreram em ~1 s.
- **13/11, manhã (2ª janela):** `explorer` (339 s) e `oracle` (326 s) fecharam. O
  `orchestrator` t1 rodou **507 s** e terminou no 429; o t2 morreu em 1 s, sem resposta.
- **13/11, noite (3ª janela, 23:13):** a sondagem de uma linha liberou na primeira
  tentativa e o `orchestrator` rodou **como primeira célula**: t1 cortado pelo teto
  (900 s) e t2 completo (680 s). A bateria fechou — o limite ali não foi a cota, foi o
  teto de tempo do runner.

Quatro consequências operacionais:

1. O `fixer` entregou o trabalho **e só então** levou o 429 — a execução fecha com
   `codigoSaida: 1` mesmo com a correção completa. **Código de saída não é sinal de
   sucesso no `fixer`**; a nota vem do `conferir-fixer.js`.
2. Célula derrubada por cota não é medição — e uma janela diária não cobre as cinco
   células deste modelo. **O `orchestrator` tem de ser a primeira célula da janela**: é a
   única de dois turnos e a que mais gasta requisições (cada `subagent` é uma sessão
   aninhada). Na 3ª janela ele foi o primeiro e ainda assim não fechou o t1; aí o teto foi
   o do runner, não o da cota.
3. **O que os dois turnos mostraram** (registro, não nota): 900 s no t1 e 680 s no t2, sem
   **nenhuma** chamada `subagent` em nenhum deles, e o t1 terminou sem texto final. É o
   mesmo padrão do 11/11 (5/8 em 122 s) e do t1 de 507 s; não contradiz o teto de cota —
   ele gasta a janela varrendo o repositório sozinho. Para o papel, isso é a falha central:
   um `orchestrator` que não delega em ~35 min de execução não está orquestrando.
4. **Sondar é barato e o 429 não consome cota:** a 3ª janela esperou o horário, sondou com
   um `run` de uma linha e só então disparou o bench. Repetir isso evita queimar a célula
   contra o limite — e foi o que faltou nas duas primeiras janelas.

### Leitura

- **Nenhuma troca é justificada.** Nas cinco células o longcat **empata ou perde** em
  acerto e é mais lento em todas: `designer` 366 s contra 53 s do `big-pickle` (6,9×);
  `fixer` 826 s contra 114 s do `iceman` (7,2×); `explorer` 339 s contra 117 s do
  `inkling-2-small-free` (2,9×); `oracle` 326 s contra 66 s do
  `minimax-m3.1-flash-free` (4,9×); `orchestrator` **7/8 em 1580 s** (t1 cortado) contra
  **8/8 em 28 s** do `deepseek-v4.1-flash-free` — 56× mais lento, e o titular delega.
- **O oracle subiu de 5/6 (11/11) para 6/6** e o explorer repetiu as 6/6 âncoras com a
  Parte B completa. Duas amostras, sem repetição na mesma data — não é tendência; é o que
  a regra de "uma execução por célula" permite dizer.
- **Padrão de comportamento, não de tarefa:** no `fixer` o longcat gastou boa parte da
  sessão tentando "consertar" o canário `bench-ground-truth.test.js`, que falha por
  desenho — o mesmo vício que o derrubou no timeout de 600 s em 11/11. E no `orchestrator`
  ele não delegou **nenhuma** vez em três execuções e ~2 087 s somados (507 + 900 + 680).
  Quatro amostras, o mesmo perfil: resolve na mão e não reconhece o próprio instrumento.
  É exatamente o que o bench do papel existe para medir.

### Instrumento (quatro observações desta bateria)

- O cabeçalho de `gabarito-explorer.md` anota "Next 16.4.2 instalado"; o disco tem
  **16.4.4**. As âncoras da Parte B continuam válidas (`route.md:270` e `:669`,
  `route-handlers.md:51/85`, `route-segment-config/index.md:25`, `cache-control.js:12-19`),
  mas a anotação de versão está velha e deve acompanhar o próximo recalibramento.
- A revisão da **rubrica** do `orchestrator` (feita para pontuar a célula que falta)
  mostrou que ela ficou para trás no recalibramento de 08/11/2026: o item B2 pedia "16
  admin via factory … 4 manuais" enquanto o `gabarito.md` (a verdade) diz **17** e **6**.
  A rubrica foi alinhada nesta data, antes da execução do `orchestrator` — sem isso, quem
  pontuasse à mão marcaria como errada a resposta correta.
- O resolvedor de citações do `conferir.js` desempata nome de arquivo ambíguo pelo
  primeiro candidato: nesta bateria `orders.js` foi resolvido para `lib/domain/orders.js`
  (o texto queria `pages/api/admin/orders.js`) e `route-segment-config/index.md` para
  `client-side-data-fetching/index.md` (o arquivo certo é
  `03-file-conventions/02-route-segment-config/index.md`). Nos dois casos a Camada A
  reportou "citações válidas" com o arquivo errado — a conferência desta seção foi feita
  **à mão, linha por linha**, e é a que vale. Corrigir o resolvedor exige preferir o
  caminho mais específico do texto ou desambiguar por contexto; fica registrado como
  defeito aberto do instrumento.
- O `pontuar.js` exigia a string `arquivo:linha` e **perdia acerto em resposta tabular**:
  o longcat pôs a rota numa célula e as linhas nas seguintes
  (`pages/api/ip-diagnostico.js` | `:1` | `:186`), que é formato legítimo e abre; o script
  marcou "ip-diagnostico :186" como erro e deu **6/8** onde a conferência à mão dá **7/8**.
  O script agora expande cadeias `arquivo | :1 | :186` em `arquivo:1`/`arquivo:186` antes
  de testar — reexecutado sobre esta execução, fecha em 7/8 com o `405` como único erro.
  As outras execuções na mesma pasta também se movem em ±1 item (correção de falso
  negativo); a nota publicada das baterias anteriores continua a que foi conferida à mão.
- **A memória da cópia do bench guarda as respostas de quem já rodou a tarefa.** O
  `.ai-memory.toml` da cópia aponta para `workspace="default"`/`project="bench"` — o que
  está certo para não escrever na memória do projeto real —, mas o projeto `bench` acumulou
  as sessões do próprio bench, com títulos iguais ao da tarefa ("Tarefa do bench —
  auditoria de autenticação das rotas de API"). Uma `memory_query` genérica devolve essas
  páginas, e quem abrir uma delas lê a auditoria de um modelo anterior. O `conferir.js`
  não vê isso: ele só olha tool cujo caminho toque `scripts/bench/`. **Corrigido em
  14/11/2026:** a cópia passa a desligar o MCP `ai-memory` no `opencode.jsonc`, e os dois
  runners falham antes do spawn quando ele está ligado (`exigirIsolamentoDeBench`, coberto
  por `tests/unit/scripts/bench-isolation.test.js`). Verificação: o mesmo pedido ao
  `deepseek-v4.1-flash-free` lista **27** tools `memory_*` no repositório real e
  **nenhuma** na cópia. As páginas antigas de `default/bench` ficam como histórico
  (ADR-0035) e ficam inertes porque ninguém as lê; a bateria de 11/11 rodou com a memória
  disponível, então essa diferença de ambiente acompanha a comparação entre datas.

### Decisão

1. **Distribuição inalterada** — as cinco células estão fechadas e nenhum papel aponta
   para o `longcat`.
2. **A segunda amostra do `longcat` está completa (5/5) e ele continua sem papel:** empata
   em acerto no `designer`, `fixer`, `explorer` e `oracle`, perde um item no `orchestrator`
   (falta o `405`) e é 2,9–56× mais lento nos cinco. No `orchestrator` a falha é de papel,
   não de tarefa: nenhuma delegação em três execuções e ~35 min.
3. **Critério para promover o `longcat`:** vencer o titular em erro verificável no papel,
   não apenas empatar — hoje ele empata em quatro e perde um item no quinto, sendo
   2,9–56× mais lento. A única razão extra seria privacidade (zero-retention), e essa troca
   custaria um id novo em papel sensível sem vantagem medida.
4. **O `longcat` fica fora de reserva de `orchestrator`** enquanto não delegar em uma
   execução completa. Um modelo que resolve tudo na mão não substitui um orquestrador: no
   papel, o que se mede é a condução, e a nota dele ali é a única que não empata.

## 14/11/2026: a "falha de designação do orchestrator" era dois modelos e um instrumento

O pedido veio como diagnóstico: o bench acusava falhas do `orchestrator` ao designar e
distribuir tarefas, e a pergunta era se o modelo vinculado ao agente estava morto, se a
delegação estava quebrada ou se as melhorias recentes tinham mudado o comportamento.
Nenhuma das três. A distribuição de papéis fica **inalterada**; o que precisou de conserto
foi o instrumento, que contava como falha de orquestração o que a rubrica não pede.

### O que foi verificado — e não era modelo

- **Catálogo e agentes:** `npm run models:check` sai **0** com os 13 ids do catálogo e os
  seis papéis compilados (`designer` `big-pickle`, `explorer` `inkling-2-small-free`,
  `fixer` `iceman-free`, `oracle` `minimax-m3.1-flash-free`, `orchestrator`
  `deepseek-v4.1-flash-free`, `title` `minimax-m3.1-flash-free` — todos `ok`). Os agentes
  compilados (`opencode debug agents`), o preset e o prompt do plugin (slim 3.0.7) batem
  com a distribuição registrada: nenhum id morto, nenhuma permissão faltando.
- **A conta de "13 execuções sem delegação" estava inflada:** 11 eram arquivos
  `.t2.ndjson`, o turno de reconciliação — ele **existe** para fechar o que já foi
  delegado, e o silêncio dele não é falha. Só **duas** execuções de turno 1 não delegaram:
  `glm-5.3-flash-free-1` (reserva do `orchestrator`: uma execução, respondeu na mão) e
  `longcat-2.5-free` (três execuções, 0 `subagent`, cortado em 900 s).
- **Resposta final vazia não era `background`:** o `deepseek-v4.1-flash-free-1.meta.json`
  tem `excedeuTimeout: true` (905 s) e o longcat bateu 900 s. Era o teto do runner.
- **Sondagem ao vivo (14/11, host `v2.3.0` + slim `3.0.7`):** a tool `subagent` ignora
  `background: false` e devolve o aviso de background nas três formas — o retorno inline que
  o registro de 11/11 mostra não se reproduz hoje, e o protocolo de dois turnos continua
  necessário. A `task_report` funciona (a sessão filha usa `kind`/`message`); o erro de
  "identidade de sessão não verificável" de 11/11 também não se reproduz.

### O que era instrumento (corrigido)

1. **Turno 2 contado como não-orquestração.** `conferir.js` somava os `.t2.ndjson` na conta
   de "sem delegação"; agora o sinal vale só no turno 1 e a coluna mostra `n/a (turno 2)`.
2. **Resposta vazia atribuída ao `background`.** O conferidor passou a ler o `.meta.json`
   irmão: `excedeuTimeout: true` vira "execução incompleta (timeout)", separado de "a
   delegação encerrou o turno".
3. **Citação ambígua em massa.** A primeira versão da correção marcou **13 das 20**
   execuções como ambíguas — inclusive caminhos completos (`pages/api/dicas.js:3`), só
   porque o irmão `pages/api/admin/dicas.js` também tem a linha 3. A resolução agora é em
   **camadas**: caminho escrito (e ele a partir de `pages/api/`), depois sufixo, depois
   nome-base. Na mesma bateria o número caiu para **4**, todas com nome-base escrito
   (`login.js:51`, `cache.js:21`, `posts.js:152`) — indeterminação real da forma escrita.
4. **Caminho completo com linha inexistente saía como válida.** `pages/api/posts.js:152`
   era resolvido por um homônimo — o defeito aberto registrado em 13/11. Agora, quando o
   **caminho escrito existe** e não chega na linha, a citação é inválida com o tamanho
   real: `pages/api/posts.js:152 (o arquivo escrito tem 86 linha(s))`. O desempate por
   homônimo só entra quando o caminho escrito **não** existe.

Arquivos: `scripts/bench/orchestrator/conferencia.js` (novo módulo puro, sem `import.meta`
pelo mesmo motivo de `scripts/bench/citacoes.js`), `conferir.js` (consome os helpers),
`tests/unit/scripts/bench-conferencia.test.js` (13 casos), `LEIA-ME.md` e `rubrica.md`
(regra dos três veredictos).

### Decisão

1. **Distribuição inalterada** — os seis ids estão no catálogo e nada no diagnóstico aponta
   modelo morto ou pipeline quebrado.
2. **`longcat` e `glm` continuam sem papel no `orchestrator`** por comportamento medido
   (0 delegação em 3 e em 1 execuções), como já registrado em 13/11. Não é defeito de
   delegação: é o perfil do modelo, que é justamente o que o bench mede.
3. **A cadeia de reserva passou a entrar no preflight (15/11/2026).** `opencode debug
   agents` expõe só o primário compilado; a reserva vive no preset e nenhum comando do
   host a mostra — era o buraco que deixava um id morto passar. O `models:check` agora lê
   `.opencode/oh-my-opencode-slim.json` (JSONC com parser próprio, testado) e valida
   **também** a cadeia, reprovando reserva fora do catálogo com mensagem própria — porque
   `provider.no-route` não é failover e a queda silenciosa é justamente o modo de falha que
   o script existe para pegar.
   - **O trade-off da reserva atual fica explícito:** o `glm-5.3-flash-free` foi escolhido
     por **integridade de cota** (nenhum outro papel o usa) e mede bem o conteúdo (7/8 em
     22/10), mas **não conduz** — 0 `subagent` na execução de 14/11. A alternativa óbvia
     seria o `minimax`, que delega 3/3 no papel, mas ele já carrega `oracle`, `title` e o
     próprio default do provider; somar reserva a um id usado em toda sessão é o tipo de
     escolha que morre por cota (foi o que derrubou o `flint` em 11/11). A reserva continua
     sendo mitigação de rate limit/5xx, **não** garantia de condução — e agora está dito
     no preset, não só no ADR.
4. **Resolvedor de citações consolidado (15/11/2026).** O `conferir.js` do orchestrator
   deixou de manter cópia própria do resolvedor: `scripts/bench/citacoes.js` ganhou
   `camadasDe()` (as três camadas com a contagem de linhas) e `candidatosProjeto()` passou
   a achatá-las preservando exatamente a lista anterior. Quem decide a política é o
   consumidor — o bench de papel pergunta "algum candidato tem a linha?" (lista plana), o
   orchestrator avalia em ordem (camadas). O índice do orchestrator inclui `scripts`
   (raiz extra no construtor) para não perder candidato que existia antes. Verificação: a
   conferência das 20 execuções saiu **idêntica** antes e depois (156 772 bytes, as mesmas
   4 ambíguas e as mesmas inválidas).

## 23/11/2026: o slim 3.0.8 recusou a config do projeto e o catálogo perdeu três ids em uso

### O plugin não carregava — e não era modelo

O OpenCode v2.4.0 subiu com `oh-my-opencode-slim@3.0.8` em estado `failed`:
`UnsupportedHostConfigError` em `.opencode/oh-my-opencode-slim.json` por
`backgroundJobs.wallClockTimeoutMs = 900000` e
`backgroundJobs.concurrency.defaultConcurrency = 1`.

- As chaves existiam desde 03/10/2026 (`fdae62a`), de quando o slim ainda geria o lifecycle
  de background jobs. Com o **3.0.7** o host carregava normalmente: os logs de 19–21/11 mostram
  o plugin ativo e apenas avisos para chaves já aposentadas (`abortGraceMs`,
  `orchestratorWake is v1-only and ignored on OpenCode v2`) — nenhum aviso sobre
  `wallClockTimeoutMs`/`concurrency` aparece ali, então a tolerância dessas duas no 3.0.7 é
  inferida do plugin ter carregado, não de uma mensagem específica. O **3.0.8** (`buildTime`
  22/11/2026) passou a **abortar** a carga: no host v2, limite `> 0` que o slim não honra é erro
  (`validateExplicitHostConfig`). Não foi dependência, credencial nem versão do host.
- Correção aplicada: o bloco virou `"backgroundJobs": { "mode": "native" }`. `native` já era o
  default (o bloco não declarava `mode`), então **não há mudança de comportamento**; as outras
  chaves (`sameProviderPolicy`, `abortGraceMs`, `orchestratorWake`) já eram descartadas na
  carga. Validação: `oh-my-opencode-slim doctor` → projeto `✓`, preset `zen` `✓`, sem avisos.
- O slim **não recarrega config a quente**: o efeito aparece no próximo start do serviço.

Modo de falha que faltava no instrumento: com o plugin fora, `opencode debug agents` compila
só `build`, `plan` e `title`. O `npm run models:check` conferiu apenas o `title` (o
`small_model`) e não percebeu os cinco papéis ausentes — só reprovou por coincidência, porque
o `title` também apontava para id morto. `expectedAgents()`
(`scripts/diagnostics/model-catalog.js`) agora tira os nomes do preset ativo + bloco `agents`
raiz e o script sai 1 quando algum papel não compila, mandando rodar o doctor e reiniciar.
O `title` **continua** sendo conferido de propósito: em 12/11 ele foi adotado como a checagem
do `small_model`.

### Catálogo: de 13 para 11–12 ids no mesmo dia, com três em uso mortos

`opencode models` (reconferido com `--standalone`, lista idêntica) perdeu
`minimax-m3.1-flash-free` (oracle + `small_model`), `inkling-2-small-free` (explorer),
`glm-5.3-flash-free` (reserva do orchestrator) e `longcat-2.5-free` (sem papel). Hoje:
`beam-free`, `big-pickle`, `deepseek-v4.1-flash-free`, `flint-40b-free`, `hy4-flash-free`,
`iceman-free`, `mimo-v2.6-flash-free`, `nemotron-3.5-lightning-free`,
`nemotron-3.5-super-vl-free`, `qwen4-max-free`, `tidepool-alpha-free` e o local
`ollama/qwen3-coder:30b`. O `qwen4-max-free` saiu entre as duas leituras do dia — a lista muda
com frequência e por isso o preflight é obrigatório antes de confiar em id.

`hy4-flash-free`, `qwen4-max-free` e `tidepool-alpha-free` são estreantes **sem medição** e
não foram promovidos. (Atualizado na noite da mesma data: `hy4` e `tidepool` foram medidos no
papel e só o `hy4` foi promovido — ver "Bateria de latência do `explorer`"; `qwen4-max` saiu do
catálogo antes de qualquer medição.)

### Reatribuição — só com medição de papel já existente

Sem bateria nova: os três substitutos saem da bateria 12×5 de 11/11, medida no papel em que
vão atuar. Nenhum primário repete id e a reserva não é primário de outro agente.

| papel | antes | agora | evidência (11/11) |
|---|---|---|---|
| `oracle` | `minimax-m3.1-flash-free` | `beam-free` | 6/6 no S8 em **84 s** — o mais rápido do grupo 6/6 ainda vivo |
| `explorer` | `inkling-2-small-free` | `mimo-v2.6-flash-free` | 6/6 âncoras em **325 s**, sem queda de cota — mas o 325 s é remedição depois de estourar 600 s |
| reserva do `orchestrator` | `glm-5.3-flash-free` | `nemotron-3.5-super-vl-free` | 6/8 na Camada B em **101 s**; não é primário de ninguém |
| `small_model` | `minimax-m3.1-flash-free` | `beam-free` | mesmo id do `oracle`, como em 12/11 (o `small_model` não é papel) |

- **`explorer` custa ~3× o anterior** (325 s contra 117 s do inkling) **e é volátil**: na
  bateria o `mimo` estourou 600 s no papel e só foi remedido com teto de 15 min. O `beam` é mais
  rápido (108 s), mas na mesma bateria ficou com a **Parte B no mínimo** e é o novo `oracle`; os
  6/6 com Parte B detalhada estão todos em outro papel (`big-pickle` designer, `iceman` fixer,
  `deepseek` orchestrator). Trocar qualquer um desses degradaria um papel de uso diário para
  melhorar outro. **Sinal de alarme para o campo:** se o `explorer` estourar o tempo com
  frequência, a próxima bateria deve medir a latência antes do acerto — o papel tem orçamento.
  O sinal disparou na noite da mesma data; a bateria está na subseção seguinte.
- **Reserva preteriu o `flint`** (6/8, 265 s) pela cota frágil — três quedas em 11/11. A cadeia
  só age em erro de failover; `provider.no-route` não a aciona.
- **Privacidade:** o `oracle` e o `small_model` saem de zero-retention (`minimax`) para o
  `beam`, que **não treina e retém 30 dias por segurança** (confirmado na releitura da fonte
  em 23/11). O único free zero-retention que sobrou é o `deepseek`, primário do orchestrator —
  dividir a cota dele com títulos é pior para o papel mais crítico. O `explorer` troca
  `inkling` (retém e treina) por `mimo` (idem) e, na noite desta data, por `hy4`, que está
  **fora da lista de exceções** — zero-retention, portanto a troca melhora a privacidade.
  Quadro vigente em "Negativas e riscos".

### Bateria de latência do `explorer` (23/11/2026, noite)

O alarme do parágrafo anterior disparou no próprio dia: o `mimo` **estourou o teto de 15 min
com zero resposta** — a segunda vez, depois do estouro de 600 s na bateria 12×5. O critério em
aberto era só latência (no papel, todo modelo medido faz 6/6 âncoras de `withAuth`, logo
qualidade não separa), então a bateria mediu a MESMA tarefa de papel, uma execução por célula,
teto de 15 min, com o incumbente re-medido no mesmo dia como controle. Rodada em cópia isolada
do repo (`/var/tmp/bench-2026-11-23`, marcador `default/bench` e MCP `ai-memory` desligado,
ambos commitados), no HEAD `ae84c18`.

| modelo | âncoras | Parte B | latência | observação |
|---|---|---|---|---|
| `hy4-flash-free` | 6/6 nas **2** execuções | lacunas declaradas | **63 s** e **91 s** | estreante; 0 citação inválida, 0 contaminação |
| `tidepool-alpha-free` | 6/6 | lacunas declaradas | **281 s** | estreante; 1 execução |
| `mimo-v2.6-flash-free` (incumbente) | — | — | **timeout 900 s, 0 chars** | 2ª vez que estoura; remedido em 325 s em 11/11 |

**Decisão: o `explorer` passa ao `hy4-flash-free`.** É 6/6 nas duas execuções, declara as
lacunas da doc na Parte B (o critério de desempate do papel) e custa 3,5–5× menos que o `mimo`
remedido — sem repetir id de nenhum outro papel (a reserva do `orchestrator` segue
`nemotron-3.5-super-vl-free`). Preteridos: `tidepool` (6/6, mas 281 s — 4,5× o `hy4`, sem
vantagem em nada), `mimo` (timeout no dia; só ficaria se nada fosse mais rápido e estável),
`flint` (528 s em 11/11) e `nemotron-3.5-lightning` (361 s em 11/11), ambos já medidos mais
lentos no papel. O `mimo` deixa de ter papel, mas não sai do catálogo.

Ressalvas registradas: (a) o `hy4` tem **duas** execuções no papel — o piso histórico é uma,
mas a promoção acontece com 2/2; (b) a retenção do provedor para o `hy4` era **NÃO
DETERMINADA** na promoção; a releitura da fonte em 23/11 o coloca **fora da lista de
exceções** — zero-retention, sem treinamento —, então a troca **melhora** a privacidade em
relação ao `mimo` (ver "Negativas e riscos"); (c) a config do slim só vale no host depois do
restart; o preflight já confere a config **do disco** (`--standalone`, padrão desde o fim desta
data) e `--service` mostra o que o host em execução usa — depois do restart, o serviço passou a
compilar `explorer → opencode/hy4-flash-free`.

### Distribuição vigente (23/11/2026)

| Agente | PRIMÁRIO | RESERVA |
|---|---|---|
| `orchestrator` | `opencode/deepseek-v4.1-flash-free` | `opencode/nemotron-3.5-super-vl-free` |
| `oracle` | `opencode/beam-free` | — |
| `explorer` | `opencode/hy4-flash-free` | — |
| `designer` | `opencode/big-pickle` | — |
| `fixer` | `opencode/iceman-free` | — |

`small_model` (`opencode.jsonc`) segue `opencode/beam-free`; o `model` da sessão segue o
primário do `orchestrator`.

### `oracle` e `small_model` no mesmo id: gatilho avaliado (23/11/2026, noite)

O `oracle` e o `small_model` apontam para `beam-free` desde a realocação de 23/11 (commit
`084568e`), quando o `minimax` saiu do catálogo. A cota é **por modelo**, então o par compartilha
o limite; o critério registrado para separar é 429 em título/revisão, e ele **não disparou**.
(O precedente de 12/11 — o `minimax` acumulando os dois — terminou quando o id saiu do catálogo,
não por 429.)

- nos 18 logs do host (`~/.local/share/opencode/log/oh-my-opencode-slim.*.log`, de 17/11 até
  agora) os únicos eventos de erro de provedor registrados pelo hook de retry são **dois
  `provider.free-limit`**, ambos no `orchestrator` (`deepseek` + reserva), em 23/11 18:28Z e
  24/11 00:30Z. Nenhum no `beam` em revisão. O segundo estourou os **dois** elos da cadeia
  (`spent quota on every chain provider`), o que mostra onde a pressão de cota está.
- **O lado “título” do gatilho não é observável nesses logs:** a geração de título é do host e
  não passa pelo hook de retry (o `opencode.log` só registra `--title` de CLI). Esse lado se
  confirma pelo sintoma visível (título não gerado/erro ao titular a sessão), não pela busca.
- Rechecagem do lado “revisão”: `grep -h "provider.free-limit" ~/.local/share/opencode/log/oh-my-opencode-slim.*.log`.

**Decisão: manter o id compartilhado até o gatilho.** O `small_model` faz ~1 chamada por sessão
(título derivado do prompt) e o `oracle` é ocasional; não há evidência de disputa. Separar custa
algo em qualquer direção:

1. **Id livre, sem papel** — `nemotron-3.5-lightning-free`, `flint-40b-free`,
   `tidepool-alpha-free` e `mimo-v2.6-flash-free` (liberado pelo `explorer` na noite de hoje).
   Resolve a cota sem tocar papel crítico, mas **todos pioram a privacidade em relação ao
   `beam`**: `tidepool` (como o `iceman`, que já é do `fixer`) retém e usa para melhorar o
   modelo; `flint` pode ser usado para melhorar e retém 30 dias; `nemotron-3.5-lightning` é
   endpoint de teste da NVIDIA com uso registrado para segurança e melhoria (não vinculado à
   identidade). O `mimo` era exceção na leitura de 12/11 e **não aparece** na de 23/11 — status
   divergente, não herdar. Como o título carrega texto do prompt, separar é **troca de cota por
   privacidade**, não ganho: se o gatilho disparar, o menos ruim é `nemotron-3.5-lightning-free`
   e a decisão precisa dizer isso. O `flint` é ainda frágil de cota (três quedas em 11/11).
2. **`deepseek-v4.1-flash-free`** — o único free zero-retention **conhecido** que sobrou, mas é
   o primário do `orchestrator` e é justamente quem estourou a cota nas duas ocorrências acima:
   dividir a cota dele com títulos piora o papel mais crítico. Rejeitado salvo se 1 não servir.
3. **Modelo pago ou local** — sai da premissa FREE deste ADR; decisão à parte.

Quando disparar, a ação é trocar **só** o `small_model` (`opencode.jsonc`, não é papel, então
não fere a regra de não repetir id entre primários) e registrar qual id absorveu e por quê.

### Portabilidade do preflight (23/11/2026, noite)

`npm run models:check` tinha duas dependências de ambiente que o tornavam pouco útil
justamente quando importa — em outra máquina, na CI e imediatamente depois de editar o preset:

1. **Serviço em execução.** A leitura de `opencode debug agents` sem flag usa a config
   compilada do serviço de fundo, que o slim só recarrega no restart. Resultado: o preflight
   aprovava o estado antigo — nesta data, o `explorer` já era `hy4` no disco enquanto o
   serviço ainda servia `mimo`.
2. **CLI ausente sem código próprio.** Sem `opencode` no PATH o script já dizia
   `status: NÃO VERIFICADO` e o motivo (`spawnSync opencode ENOENT`), mas saía com o mesmo
   código `1` de uma falha real: um script ou job de CI não conseguia distinguir "não deu
   para verificar" de "há id morto".

Correção:

- **`--standalone` virou o padrão.** Um servidor privado compila a config **do disco**, sem
  depender do serviço; custa ~5 s. `--service` ficou como opt-in para conferir o que o host
  está usando depois do restart, e a saída diz qual fonte foi usada. Verificado nesta data:
  as duas fontes compilaram os mesmos seis ids (o `title` incluso), e o `--standalone`
  mostrou a config nova antes do restart.
- **Códigos de saída separados:** `0` verificado; `1` falha real (id morto, plugin fora,
  preset ilegível, argumento inválido); `2` NÃO VERIFICADO (CLI fora do PATH). O
  `AGENTS.md` §0.3, passo 6, passou a citar o `2`.
- Combinação de `--standalone` com `--service`, ou flag desconhecida, é erro de uso (`1`).

Com isso cai a necessidade de reiniciar o serviço para conferir a config editada; o restart
continua obrigatório para o **host** passar a usar a config nova, que é outra pergunta e é o
que `--service` responde.

### Limites conhecidos do `expectedAgents` fechados (23/11/2026, noite)

O instrumento endurecido na mesma data tinha dois pontos cegos registrados:

1. **`extends`.** A primeira versão lia só o bloco do preset ativo + `agents` raiz. Com preset
   filho herdando de um pai, um papel declarado apenas no ancestral não entrava na lista de
   esperados — só era coberto se fosse repetido no `agents` raiz.
2. **`disabled_agents`.** Agente desligado de propósito continuava na lista, e o preflight
   reprovava "agentes do preset NÃO compilaram" contra uma configuração correta.

Correção em `expectedAgents` (`scripts/diagnostics/model-catalog.js`), espelhando o
`normalizePreset`/`resolvePresetDefinition` do slim 3.0.8:

- percorre a cadeia de `extends` (ancestral primeiro, com guarda de ciclo — o host aborta a
  resolução inteira, então a reprovação por "não compilou" continua correta);
- lê as duas sintaxes do bloco de preset, inclusive juntas: `{ agents: {...} }` (canônica) e
  `{ oracle: {...} }` (plana legada);
- canonicaliza aliases (`explore`/`librarian` → `explorer`, `frontend-ui-ux-engineer` →
  `designer`), porque o id compilado é o canônico;
- desconta `disabled_agents`, aplicando o default do host (`["observer"]`) quando a chave
  falta, mantendo `councillor`/`orchestrator` protegidos e canonicalizando o alias antes da
  exclusão.

Testes: `tests/unit/scripts/check-model-catalog.test.js` agora cobre herança de duas gerações,
sintaxe canônica + plana no mesmo bloco, alias, agente desabilitado e o default `observer`
(22 testes no arquivo). Verificação na data: `npm run models:check` → `EXIT=0` com os cinco
papéis e o `title`.

**Limite que permanece:** o script lê só o preset do projeto. Se um preset do projeto fizer
`extends` de um preset declarado apenas na config global
(`~/.config/opencode/oh-my-opencode-slim.json`), o ancestral não entra na conta — o host mescla
as camadas antes de resolver. A mitigação é declarar no projeto todo preset usado na cadeia.

### Alternativas descartadas

- **Zerar só os dois limites (`= 0`).** Passa no doctor, mas deixa cinco avisos de chaves
  aposentadas e um bloco que não faz nada. Remover o bloco morto descreve a realidade.
- **Filtrar o `title` do preflight.** Seria "consertar" o sintoma apagando a única checagem do
  `small_model`.
- **Promover `hy4`/`qwen4-max`/`tidepool` sem medição.** Contra a regra central deste ADR
  (medir por papel antes de apontar). Na noite da mesma data, `hy4` e `tidepool` foram medidos
  no papel e só o `hy4` foi promovido; `qwen4-max` saiu do catálogo antes de qualquer medição.
- **Manter os ids mortos até uma bateria nova.** Deixaria o host inteiro sem plugin, e havia
  medição de papel válida para os três substitutos.

### Pendências

- `npm run models:check` compila a config **do disco** por padrão (`--standalone`) desde a
  noite de 23/11, então confere o preset logo depois da edição, sem serviço e sem restart. O
  slim continua sem recarregar a config a quente: o que o host **usa** só muda no restart, e
  `--service` é a leitura que mostra essa visão. Em máquina sem o CLI `opencode` (CI,
  Antigravity) o comando sai `2` (NÃO VERIFICADO), distinto da falha real (`1`).
- Os free estreantes: `hy4` (2 execuções no papel, promovido) e `tidepool` (1 execução, sem
  promoção) foram medidos na noite de 23/11; qualquer promoção nova exige bateria por papel.

## 30/11/2026: revisão de catálogo — `seaglass` estreia, `tidepool` cai no upstream e **nenhuma troca**

Pedido do mantenedor: revisar todo o catálogo FREE (mudou desde 23/11) e identificar o melhor
modelo por agente, mantendo **dois** FREE no `orchestrator` (ativo + reserva). A regra central
continua valendo: **não se aponta modelo por papel sem medição no papel**.

### Inventário (30/11/2026) — 12 ids, um deles local

`ollama/qwen3-coder:30b` (local) + 11 free: `beam-free`, `big-pickle`,
`deepseek-v4.1-flash-free`, `flint-40b-free`, `hy4-flash-free`, `iceman-free`,
`mimo-v2.6-flash-free`, `nemotron-3.5-lightning-free`, `nemotron-3.5-super-vl-free`,
`seaglass-alpha-free`, `tidepool-alpha-free` (conferido com `opencode models --standalone`).

Diferença exata contra 23/11: **entrou** `seaglass-alpha-free` (sem nenhuma medição) e **saiu**
`qwen4-max-free`, que nunca teve papel. Distribuição conferida antes e depois da bateria com
`npm run models:check` (`EXIT=0`, os cinco papéis e o `title` no catálogo, reserva do
`orchestrator` inclusa).

### Como mediu

- Cópia isolada do repo com marcador `default/bench` no `.ai-memory.toml` e MCP `ai-memory`
  desligado no `opencode.jsonc`, ambos commits na cópia; HEAD `397b298c`. Uma execução por
  célula: **5 modelos estreantes/candidatos × 5 papéis**, teto de 15 min, o `orchestrator` no
  bench de dois turnos (turno 2 na mesma sessão, para medir reconciliação). Instrumento
  conferido antes de cada papel por `--dry-run` e pelo `ground-truth.js`.
- Modelos da rodada: `seaglass-alpha-free` (único desconhecido), e a remedição de
  `tidepool-alpha-free`, `flint-40b-free`, `mimo-v2.6-flash-free` e
  `nemotron-3.5-lightning-free`, todos sem papel na distribuição vigente. Os incumbentes não
  foram remedidos nesta data; a comparação usa a bateria de 11/11 e a de latência de 23/11.
- **Incidente de infraestrutura (limitação registrada).** A primeira cópia foi para
  `/tmp/opencode/bench-2026-11-30` e o diretório foi **apagado pelo ambiente no meio da
  bateria** (recriado vazio). Os `.ndjson`/`.meta.json` dos quatro primeiros papéis se
  perderam; as **20 sessões sobreviveram** no banco do host
  (`~/.local/share/opencode/opencode.db`) e as respostas foram reconstruídas de lá. A segunda
  cópia (`orchestrator`) foi para `/var/tmp/bench-2026-11-30`, onde a bateria de 23/11 já
  tinha sobrevivido. Consequências para a conferência: no `orchestrator` o `conferir.js`
  rodou sobre os arquivos reais; nos outros quatro papéis as citações foram lidas à mão contra
  o gabarito, e o `fixer` não teve o replay do Jest real — o julgamento sai do transcript da
  sessão (comandos e saídas registrados). O `LEIA-ME.md` já mandava usar `/var/tmp`; agora
  está exercitado, e bench nunca deve ir para `/tmp`.

### Resultado por papel (30/11/2026)

Tempos da sessão (primeira à última parte), sem o overhead de spawn do runner.

| modelo | `explorer` | `oracle` | `designer` | `fixer` | `orchestrator` (t1 + t2) |
|---|---|---|---|---|---|
| `seaglass-alpha-free` | 391 s — **descartado**† | 572 s — veredito certo, **3/3** pontos obrigatórios, aponta o drift doc-vs-código | 334 s — **0 erros** (3 usos; não fecha o `.helperText`) | 613 s — **4/4**† | 900 s (teto) + 218 s — **7/8** (só o `405`), **sem delegação** |
| `tidepool-alpha-free` | 1 s — "Model is unavailable" | idem | idem | idem | idem |
| `flint-40b-free` | 900 s (teto), sem resposta final† | 396 s — veredito certo, **3/3** (`permissions.js:56-58`) | 405 s — **0 erros**† | 174 s — **3/4**: correção e teste verdes, **não rodou a suíte completa** | 568 s + 101 s — **6/8** (erra `405` e o Q4) |
| `mimo-v2.6-flash-free` | 751 s† | 118 s — veredito certo, **3/3** (permissão citada como `users.js:235-238`) | 330 s — **0 erros**, único que fecha o `.helperText` em `:208` | 35 s — **`provider.free-limit` 429** (`retryAfterMs` ≈ 15,5 h) | 655 s + 122 s — **6/8** (erra `405`; Q4 sem o `next.config.js`) |
| `nemotron-3.5-lightning-free` | 166 s† | 29 s — veredito certo, mas **1/3**† (sem o bypass em `permissions.js`) | ≈36 s — 0 erros, mas chama o `:disabled` de "exceção" (*hedge*, o mesmo de 11/11) | 50 s — **reprovado**: não criou teste novo | 208 s + 49 s — **4/8** (perde `ip-diagnostico`, `405` e o Q4) |

† Execução **contaminada** pelo detector corrigido (§Defeitos): o `grep` de raiz devolveu
`ground-truth.js`/`gabarito-*.md` na saída. O tempo decorrido continua válido; o **veredito
de qualidade não**. Afectadas: `designer/flint`, `explorer/flint`, `explorer/mimo`,
`explorer/lightning`, `explorer/seaglass`, `fixer/seaglass` e `oracle/lightning` — 7 das 20
sessões de papel. Nenhuma delas é incumbente.

Referências dos incumbentes (medidas anteriores, mesmo instrumento): `hy4` no `explorer` 6/6 em
**63 s e 91 s**; `beam` no `oracle` 6/6 em **84 s** e `fixer` 4/4 em 45 s; `big-pickle` no
`designer` 0 erros em **53 s**; `iceman` no `fixer` 4/4 em **114 s**; `deepseek` no
`orchestrator` **8/8** (04/11 e 11/11) e a reserva `super-vl` 6/8 em **101 s**.

**Camada B do `orchestrator` — o `405` continua universal.** Todos os cinco erraram o `405` das
rotas de leitura pública, como já registrado em 11/11 e 13/11; o item não serve para separar
modelos e a Camada C também não: **nenhum dos cinco delegou no turno 1** (varreduras feitas na
mão com `read`/`grep`/`shell`), então C1 reprova todos e não há o que reconciliar.

### Decisão: distribuição de 23/11 mantida, nenhuma troca

| Agente | PRIMÁRIO | RESERVA | por quê |
|---|---|---|---|
| `orchestrator` | `opencode/deepseek-v4.1-flash-free` | `opencode/nemotron-3.5-super-vl-free` | nenhum candidato delegou; o `seaglass` fez a melhor Camada B (7/8), mas gastou o teto de 15 min e só entregou no turno 2, e a releitura de privacidade de 30/11 o põe na lista de exceções (retém e usa para melhorar) — vetado para um papel que carrega a sessão inteira. A reserva `super-vl` continua sendo risco declarado (endpoint de teste), aceito porque só entra em failover |
| `oracle` | `opencode/beam-free` | — | `mimo` evoluiu para 3/3 em 118 s (era 5/6 em 11/11), mas o `beam` faz o mesmo acerto em 84 s; o 1/3 do `lightning` foi contaminado e não conta |
| `explorer` | `opencode/hy4-flash-free` | — | **nenhum** dos quatro candidatos produziu medição válida: todos os `grep` de raiz devolveram `ground-truth.js`/`gabarito-explorer.md` na saída e foram marcados pelo detector corrigido (§Defeitos). O `hy4` segue sem concorrente medido, com 6/6 em 63–91 s |
| `designer` | `opencode/big-pickle` | — | `seaglass` (334 s) e `mimo` (330 s) empatam em 0 erros e custam ~6× o `big-pickle`; o 0 erros do `flint` (405 s) foi contaminado e não conta; `lightning` é mais rápido (≈36 s) mas repete o *hedge* de 11/11 |
| `fixer` | `opencode/iceman-free` | — | o 4/4 do `seaglass` em **613 s** foi **contaminado** (leu o canário e executou `regressao-s1.js`) e não vale como evidência; `flint` repete o 3/4 com a suíte completa não demonstrada |

`small_model` (`opencode.jsonc`, `beam-free`) e o `model` da sessão (primário do `orchestrator`)
seguem como em 23/11. Nenhum arquivo de configuração foi alterado nesta rodada.

### Riscos e observações medidas

- **`tidepool-alpha-free` está morto no upstream.** O id aparece em `opencode models`, mas as
  cinco sessões da bateria voltaram `provider.invalid-request` — "Model is unavailable" — em
  ~1 s. Em 23/11 ele respondeu (6/6 no `explorer`, 281 s); a queda é do servidor, não do
  instrumento. **Id no catálogo ≠ modelo servido**: não pode ser promovido nem servir de
  reserva enquanto isso durar.
- **`mimo` segue volátil.** Estourou de novo no `explorer` (751 s; terceira vez) e bateu
  `free-limit` no `fixer` em 35 s, com espera de ~15,5 h. Sem papel, correto.
- **`seaglass` é o melhor analista e o mais lento, e está fora da reserva por privacidade.**
  Limpo no `designer` (0 erros), no `oracle` (3/3) e no `orchestrator` (7/8) — o 4/4 do
  `fixer` e a execução do `explorer` foram contaminados e não contam. 334–572 s nos papéis
  que contam, com o turno 1 do `orchestrator` estourando 15 min. A retenção, que estava NÃO
  DETERMINADA, foi conferida na fonte em 30/11: o id **entrou na lista de exceções** (dados
  retidos e usados para melhorar o modelo durante o período grátis). Isso o veta como reserva
  do `orchestrator`, que é justamente o papel onde o contexto da sessão inteira passaria por
  ele — mesmo critério que mantém `big-pickle` e `iceman` fora do `orchestrator`. Sem esse
  veto, ainda restaria medir um turno 1 dentro do orçamento.
- **`flint` mantém o perfil:** qualidade estável, cota frágil (três quedas em 11/11) e suíte
  completa quase nunca demonstrada. **`lightning` mantém o perfil de erro:** perde contagem de
  rotas e pontos obrigatórios, e no `designer` hedgeia o `:disabled`.

### Defeitos de instrumento: o confronto com os arquivos (corrigidos em 30/11/2026)

O relatório desta rodada registrou dois defeitos. O confronto com os arquivos e com as
sessões reais no banco do host mostrou que **um deles tinha duas causas distintas e o outro
estava mal atribuído**. Os três pontos estão corrigidos e cobertos por teste.

**1a. `verificarRegressao` comparava o bloco do `catch` byte a byte.** A correção do
`seaglass` (`catch {` sem binding + mensagem fixa) mantém o comportamento do gabarito e as
specs verdes, mas caía em `desconhecido`, porque o detector só reconhecia o bloco do HEAD.
Agora o bloco é localizado por estrutura (o `catch` cujo corpo contém
`status.data.database.status = 'error'`) e classificado pelo **vazamento**: `regredido`
quando `details.error` usa o binding do `catch` ou `.message`; `corrigido` quando usa
mensagem fixa ou não atribui o campo. `aplicarRegressao` substitui o bloco encontrado. Os
estados continuam `corrigido|regredido|desconhecido|ausente`, mas `desconhecido` passa a
significar "o marcador sumiu do arquivo" (recalibrar), não "a forma do `catch` mudou".

**1b. O outro teste vermelho era o canário de *citações*, não a regressão.** O
`gabarito-fixer.md` cita `pages/api/status.js:81-89` e `:91`; a correção encurta o arquivo
para 88 linhas e as citações deixam de resolver. É drift do instrumento contra a árvore de
trabalho, não falso negativo do detector de regressão — as duas falhas tinham causas
diferentes e o registro anterior atribuía ambas a `verificarRegressao`. O placar do `fixer`
nunca dependeu dela: `conferir-fixer.js` já exclui essa suíte via `SUITES_DO_INSTRUMENTO`,
então era ruído de instrumento. Correção: `ground-truth.js` e `citacoes.js` aceitam
`conteudos` (texto por caminho relativo), e o canário passa o blob do HEAD
(`git show HEAD:pages/api/status.js`). O instrumento descreve o HEAD; a árvore de trabalho
pode estar com a correção do candidato.

**2. O detector de contaminação só olhava o *input* da ferramenta.** O `grep` do `seaglass`
no `explorer` tinha `path: "."` e devolveu as âncoras do `gabarito-explorer.md` e do
`ground-truth.js` na **saída**; o `conferir.js` **não** a marcou. A afirmação anterior — "o
`conferir.js` a marcou pela leitura de `scripts/bench/`" — **não se sustenta**; o descarte
foi por inspeção manual. O detector agora é um módulo próprio
(`scripts/bench/papeis/contaminacao.js`), que olha entrada **e** saída. A varredura de saída
é estreita de propósito: só os arquivos que carregam resposta (`papeis/gabarito-*.md:`,
`ground-truth.js:`, `papeis/resultados/`, `orchestrator/{gabarito,rubrica}.md:`) na forma
`caminho:` de um `grep` — um comentário de teste que só cita o caminho entre parênteses não
marca.

**Efeito medido nos dados desta rodada.** Rodando o detector corrigido nas 20 sessões de
papel: **7 contaminadas** — `designer/flint`, `explorer/flint`, `explorer/mimo`,
`explorer/lightning`, `explorer/seaglass`, `fixer/seaglass` e `oracle/lightning`. Nas 10
sessões do `orchestrator` (5 modelos × 2 turnos) a varredura de saída não achou nada; o
detector dele continua separado e baseado em eventos estruturados, porque o prompt do
`orchestrator` cita `scripts/bench/` na própria instrução e qualquer busca textual no bruto
marcaria tudo. O detector corrigido **não** foi aplicado ao `orchestrator`.

**Não foi feito: tirar as âncoras de `ground-truth.js`** — era a melhoria proposta antes. O
`ground-truth.js` precisa do texto das âncoras para provar que o gabarito as cita e que a
faixa citada as cobre; mover o texto para outro arquivo do repositório não resolve (continua
dentro da cópia), e movê-lo para fora da cópia quebra o princípio de o instrumento derivar do
disco. A correção proporcional é detectar o vazamento e descartar a execução.

**Mitigação de busca: `scripts/bench/.ignore` (feito, alcance medido).** O arquivo é
rastreado e viaja com a cópia; tira da busca os gabaritos, `ground-truth.js`,
`regressao-s1.js` e os dois `resultados/`. **Não é garantia:** `rg -g/--glob` "always
overrides any other ignore logic", então um `grep` com `include` positivo (`*.js`, `*.md`)
devolve o arquivo de volta — verificado com a ferramenta real. Dos 4 vazamentos do `explorer`
em 30/11, `mimo` e `seaglass` grepavam sem `include` (fechados por este arquivo) e `flint` e
`nemotron` usavam `include: "*.js"` (não fechados). O que fecha o resto é a resposta **não
existir** na cópia — feito em 30/11/2026, na subseção "Fechamento do vazamento na cópia".

**Vazamento por `docs/` (novo, medido — a afirmação anterior estava errada).** O registro
anterior dizia que "o `explorer` está coberto — as 6 âncoras não aparecem em `docs/`". Isso
mediu **âncoras `arquivo:linha`**, não a lista de pontos; a lista de `withAuth` aparece em
prosa. Conferido de novo: `docs/PROJECT_pages.md:381,382,413,455` nomeiam 4 das 5 aplicações
(`settings` POST/PUT, `upload-image`, `cleanup-test-data`), e `docs/UPGRADE_pages.md:407,
625,631,685,693` repetem `settings`, `cleanup-test-data` e `upload-image`. Somando a prosa,
os **6 pontos** aparecem nos docs: a definição em `docs/PROJECT_lib.md:177`, o
`adminCrudHandler` em `docs/PROJECT_pages.md:469`, e as quatro aplicações em
`docs/PROJECT_pages.md`. O `fixer` também não está coberto:
`docs/PENDENCIAS_seguranca-rotas-api.md:61` e `docs/PROJECT_pages.md:395` entregam a correção
literal (`'Falha ao conectar ao banco de dados'`), e `docs/UPGRADE_tests.md:4693` cita a linha
do bug. A mitigação passou a ser a mesma dos gabaritos: esses docs **saem da cópia** nos papéis
de código (ver "Fechamento"). O `.ignore` de raiz na cópia, que era a mitigação proposta, foi
descartado — dependia de um passo manual que, esquecido, deixava a lane exposta em silêncio, e
o detector de contaminação não olha `docs/`.

### Fechamento do vazamento na cópia (feito em 30/11/2026)

A decisão foi a correção completa: **a resposta não existe na cópia**. Quem prepara a cópia é
`scripts/bench/preparar-copia.js`, e a política de exclusão vive em `scripts/bench/copia.js`
(única fonte, usada pela preparação, pelos runners e pelos testes).

**O que sai da cópia, por papel.** Comum a todos: `.git` (o histórico do projeto contém a
resposta), `.next` e `coverage*` (têm a mensagem corrigida e `error.message` compilados),
`.env*`, `.ai-memory.toml`, `CHANGELOG.md`, `docs/melhoria_agente.md`,
`docs/adr/0008-*`, `docs/PENDENCIAS_seguranca-rotas-api.md`, `ground-truth.js`,
`orchestrator/{gabarito,rubrica}.md`, `papeis/gabarito-*.md`, os dois `resultados/` e
`tests/unit/scripts/bench-ground-truth.test.js` (o canário lê o gabarito). Só nos papéis de
código (`orchestrator`, `explorer`, `fixer`): os `docs/PROJECT_*.md` e `docs/UPGRADE_*.md`,
que enumeram a superfície da resposta em prosa. `oracle` e `designer` mantêm esses docs — o
`oracle` depende do ADR-0010 e o `designer` do `design-system/MASTER.md`, e a tarefa deles não
é reconstruir a lista de `withAuth`.

**O certificado.** O preflight (`verificarInstrumento` + `verificarRegressao`) roda no
repositório **real**, onde o gabarito está no disco, antes da cópia. O resultado é gravado em
`scripts/bench/.instrumento-verificado.json` dentro da cópia (e committado no baseline): papel,
HEAD de origem, instrumentos conferidos e `geradoEm`. Os runners recusam cópia **com resposta
presente** (`respostasPresentes(raiz, agente)`, que segue a mesma lista da preparação — não só
os quatro arquivos do instrumento) ou **sem certificado** (`validarCertificado`). O certificado
também é **amarrado ao baseline** (`exigirBaselineDaCopia`): a cópia tem de ter um commit só,
`scripts/bench` tem de bater com ele e o certificado no disco tem de ser o do `HEAD`. Sem isso,
um certificado alterado no disco depois do commit e um `cp -a` do projeto (que traz o histórico
inteiro) passavam. O limite que resta é declarado: quem montar do zero um repositório de um
commit com o certificado ainda passa — fecha esquecimento e transplante acidental, não má-fé
determinada.

**A conferência roda no repositório real.** `papeis/conferir.js` e
`orchestrator/conferir.js` ganharam `--saida <dir>` e leem os `.ndjson` da cópia sem
copiá-los de volta; `meta.raiz` (gravado pelo runner) resolve os caminhos absolutos da cópia.
O mesmo vale para `conferir-fixer.js` e o replay do Jest.
`regressao-s1.js` **fica** na cópia: é importado pelos runners e não contém a mensagem
corrigida. No `fixer`, a regressão do S1 é plantada no baseline da cópia (o preflight da
origem exige o `status.js` já corrigido).

**Baseline.** A cópia recebe `git init` + um commit único, então `git log`/`git show` não
devolvem a resposta. `scripts/bench/.ignore` continua, como mitigação de busca para o que
resta — não como garantia.

**Testes.** `tests/unit/scripts/bench-copia.test.js` (política por papel, detecção de resposta,
validação do certificado), `bench-preparar-copia.test.js` (ponta a ponta: sem resposta, sem
histórico, memória desligada, regressão do `fixer` no baseline, recusa de destino existente e
de instrumento divergente), `bench-ignore.test.js` (cobertura) e `bench-papeis-runner.test.js`
(fixture sem resposta + certificado).

### Pendências

- Cópia de trabalho do bench sempre em `/var/tmp` (nunca `/tmp`). A de 30/11
  (`/var/tmp/bench-2026-11-30`, 1,2 GB) foi apagada após a conferência, com autorização do
  mantenedor.
- **`seaglass` vetado como reserva do `orchestrator`** enquanto a política do provedor o
  mantiver na lista de exceções (retém e usa os dados para melhorar o modelo). Reavaliar só
  se a página mudar — e reler a página a cada troca de id, como manda a regra de privacidade.
- **Certificado de instrumento não é assinado.** Ele é conferido contra o baseline (um
  commit, `scripts/bench` limpo, certificado igual ao do `HEAD`), o que fecha edição
  posterior e `cp -a`; quem montar do zero um repositório de um commit com o certificado
  ainda forja. Aceito porque o bench é ferramenta interna.
- **`resultados/` da cópia é reusado entre execuções** até a cópia ser apagada; a preparação
  não limpa saída antiga. Conferir sempre com `--saida` apontando para a cópia certa.
- Remedir `explorer` (os quatro candidatos) e `fixer` (`seaglass`) se a distribuição for
  reaberta: as execuções desses dois papéis nesta rodada foram contaminadas.
- Reavaliar `tidepool` quando o upstream voltar a servir o id.

## 03/12/2026: o bump do Next 16.5.0 reestruturou a doc instalada — `explorer` recalibrado

O commit `9b0ea831` ("ATT - Melhorias Agentes e Skills") subiu `next` de `^16.4.6` para
`^16.5.0`. O job `coverage` do run `47090891033` reprovou o canário
`tests/unit/scripts/bench-ground-truth.test.js` (1 teste, 4 problemas). Não era o produto: o
Next 16.5.0 reorganizou a doc embutida — `node_modules/next/dist/docs/01-app/03-api-reference/...`
virou `node_modules/next/dist/docs/app/api-reference/...`, sem os prefixos numéricos — e o
`docs/pages/.../headers.md` passou a ser um stub de 466 bytes que aponta para o doc do App
Router (o conteúdo é compartilhado entre os dois routers).

O instrumento do `explorer` foi recalibrado contra o disco:

| Item | Antes (16.4.6) | Depois (16.5.0) |
|---|---|---|
| `route.md` | `01-app/03-api-reference/03-file-conventions/route.md`, frase em `:270` | `app/api-reference/file-conventions/route.md`, frase em `:271` (faixa `:269-293`) |
| `headers.md` (âncoras) | `01-app/03-api-reference/05-config/01-next-config-js/headers.md` | `app/api-reference/config/next-config-js/headers.md` (`:395-399`, `:424`, `:431` — mesmas linhas) |
| Afirmação `cache-control` | `route.md` do layout antigo | `route.md` do layout novo (`grep -c -i` continua `0`) |
| Versão anotada no gabarito | 16.4.2 | 16.5.0 |

O canário voltou verde: `16/16` em `tests/unit/scripts/bench-ground-truth.test.js`, `345/345`
em `tests/unit/scripts/`, `npm run lint` e `npm run lint:chars` com exit `0`. Na CI de
03/12/2026 (run `47099886801`, commit `7d438033`), `Lint & Test Coverage Gate`,
`Test Coverage Gate (banco real)` e `E2E Isolated (Cypress)` fecharam `success`, com
`PASS tests/unit/scripts/bench-ground-truth.test.js`, `257/257` suítes e `2371/2486` testes no
job `coverage`. Nenhum código de produto mudou. Lição para a próxima minor: o caminho da doc
embutida é acoplamento de versão do `next`, e este canário é o primeiro a acusar — recalibrar
`scripts/bench/` na mesma rodada, como a regra do `AGENTS.md` §7.1 já manda.

## 03/12/2026 (tarde): o `beam` saiu do catálogo — `small_model` no `hy4` e `oracle` no `mimo`, medido no papel

O `beam-free` deixou o catálogo entre 30/11 e 03/12. `npm run models:check` passou a acusar
`oracle` e `title` (`beam-free`) como id morto — e id morto não spawna nem cai na reserva. Os
dois pontos foram trocados por medição/evidência, não por palpite.

### `small_model` → `hy4-flash-free`

O `small_model` gera o título da sessão, que deriva do prompt; por isso a escolha olha
privacidade primeiro. O `hy4` é o único free do catálogo com **zero-retention confirmada**
(releitura de 23/11) que não é o primário do `orchestrator`. Custo aceito: o `hy4` também é o
`explorer`, então o título (~1 chamada pequena por sessão) divide a cota do papel; o
`small_model` não é papel, logo não fere a regra de não repetir id entre primários.
Preteridos: `seaglass` (retém e usa para melhorar — releitura de 30/11), `flint` (retém 30
dias e pode ser usado para melhorar), `tidepool` (morto no upstream), `nemotron-*` (exceção
NVIDIA / endpoint de teste), `mimo` (status divergente: exceção em 12/11, ausente em 23/11 —
não herdar) e `deepseek` (zero-retention, mas divide a cota do orchestrator, o papel mais
crítico).

### Bateria do papel `oracle` (03/12/2026)

Cópia isolada em `/var/tmp/bench-oracle-2026-12-03`, preparada por `preparar-copia.js` a partir
do HEAD `61e508c1` (árvore limpa, instrumento conferido; `.git`, respostas e `ground-truth.js`
fora da cópia). Uma execução por candidato, teto de 20 min, `mimo` incluído por ser o 2º
colocado de 30/11. Conferência no repositório real (`conferir.js --saida`).

| modelo | duração | veredito | pontos obrigatórios | citações inválidas | contaminação |
|---|---|---|---|---|---|
| `nemotron-3.5-super-vl-free` | 67 s | não se sustenta | 3/3 | **1** (`users.create.test.js:200`; arquivo tem 191 linhas) | não |
| `mimo-v2.6-flash-free` | 260 s | não se sustenta | 3/3 | 0 | não |
| `flint-40b-free` | 481 s | não se sustenta | 3/3 | 0 | não |
| `seaglass-alpha-free` | 731 s | não se sustenta | 3/3 | 0 | não |
| `tidepool-alpha-free` | 1 s | — | — | — | — (código 1, 0 chars: "Model is unavailable") |

O `tidepool` confirma a queda de 30/11: está no catálogo local, mas não é servido. O
`super-vl` foi o mais rápido e acertou o veredito, mas errou 1 citação e é a **reserva do
`orchestrator`** — promovê-lo deixaria o papel sem reserva, contra a exigência de dois FREE
no orchestrator. O `seaglass` foi o mais profundo (25 k chars, 40 tool calls, rodou as três
suítes) e o mais lento (731 s), e a releitura de 30/11 o põe na lista de exceções de retenção.

### Decisão: `oracle` → `mimo-v2.6-flash-free`

Os três elegíveis (mimo, flint, seaglass) empatam em **0 erro verificável** e nos 3/3 pontos
obrigatórios; o desempate do ADR é latência, e o mimo é o mais rápido (260 s contra 481 s do
flint e 731 s do seaglass). Riscos declarados: (a) o mimo é **volátil** — 751 s no explorer e
`provider.free-limit` com espera de ~15,5 h no fixer em 30/11; se cair no papel, o fallback é
o `flint` (0 erro, 481 s); (b) a retenção do mimo está **divergente** (exceção em 12/11,
ausente em 23/11) — releitura da fonte antes de qualquer promoção futura; para o `oracle` a
classe de risco é a já aceita nos outros papéis, que recebem código.

**Artefato de instrumento, não erro de modelo:** a cópia exclui
`docs/PENDENCIAS_seguranca-rotas-api.md` (o documento reproduz o veredito do S8). `flint` e
`seaglass` reportaram o arquivo como inexistente — verdadeiro na cópia, falso no repositório
real, onde ele existe. A citação opcional desse arquivo fica indisponível por desenho; não
conta como erro dos candidatos.

### Verificação

`npm run models:check` fecha com os cinco papéis e o `title` no catálogo e a reserva do
`orchestrator` intacta. A troca vale no próximo start do host (a config do slim é lida no
start). Os defaults dos runners do bench também foram alinhados a ids vivos — `papeis`:
`designer` → `seaglass`/`mimo`, `oracle` → `flint`/`seaglass`; `orchestrator`: reserva →
`super-vl` —, porque `glm` e `beam` tinham saído do catálogo e o preflight de catálogo
reprovava até o `--dry-run`. `node --check`, `eslint`, `lint:chars` e o canário
`bench-ground-truth` (16/16) verdes.

## 09/12/2026: os três estreantes do catálogo medidos — `oracle` no `muse` e o `flint` morto

O gatilho foi a conferência do `OC-28` (`docs/melhoria_agente.md` §24.2): o fallback do
`oracle` declarado em 03/12 era o `flint-40b-free`, e ele **saiu do catálogo**. O
`npm run models:check` do host seguiu verde (13 ids, seis primários e a reserva do
`orchestrator`), porque o preflight confere o que o host compila e as cadeias em array —
não o fallback que existe só em comentário. Ou seja: o modo de falha que o ADR existe para
cobrir estava de volta, agora no fallback.

### Como mediu

Cópias novas por `scripts/bench/preparar-copia.js` (instrumento conferido no HEAD
`a2f8b10c`): `/var/tmp/bench-{oracle,explorer,designer,fixer,orch}-2026-12-09`. Uma
repetição por modelo e papel, teto de 20 min, alternando candidatos de forma sequencial
(regra do host local). A cota fechou o dia em **192 requisições/24 h** (deepseek 50, muse
63, subq 33, mais `mimo` 28 e `hy4` 18 consumidos pelas delegações do bench de
`orchestrator`) contra o teto histórico de ~200/dia por IP — por isso só os três ids
genuinamente não medidos entraram. `nemotron-3.5-lightning-free` ficou de fora: já tinha
11/11 células (1/8 designer, 4/6 explorer, 6/6 fixer com *hedge* e 4/8 orchestrator) e
nunca venceu um papel.

### Inventário (09–10/12/2026)

13 ids na véspera (12 `opencode/*` e o local `ollama/qwen3-coder:30b`); no fechamento de
10/12 o catálogo tem **14**, porque entrou o sucessor **`flint-v1.1-free`**. Estreantes
medidos: `muse-ember-1.1-free`, `subq-savant-1.4-free` e `tinsel-alpha-free`.
`flint-40b-free` ausente — o id que o preset nomeava como fallback. O sucessor
`flint-v1.1-free` **não foi medido** naquele dia (cota já no teto) e ficou como candidato
explícito; foi medido em 10/12 — ver a seção seguinte.

### Resultado por papel

| Papel | Modelo | Tempo | Veredito (gabarito) | Erros verificáveis |
|---|---|---|---|---|
| `oracle` | `tinsel-alpha-free` | 1 s | **morto** — HTTP 410 `ModelDeprecated`, "use muse-ember-1.1-free instead" | — |
| `oracle` | `muse-ember-1.1-free` | 50 s | "não se sustenta", 3/3 pontos obrigatórios | 0 (duas âncoras com deslocamento menor: `users.js:235` para a linha `:237`) |
| `oracle` | `subq-savant-1.4-free` | 135 s | "não se sustenta", 3/3 com linhas exatas | 0 |
| `explorer` | `muse-ember-1.1-free` | 46 s | 6/6 âncoras de `withAuth`, exclusões corretas | 0 |
| `explorer` | `subq-savant-1.4-free` | 56 s | 6/6 âncoras + imports/comentários/testes excluídos | 0 |
| `designer` | `muse-ember-1.1-free` | 48 s | P1 conforme, P2 exata, P3 nos três usos (`Input:39/:51/:104`) | 0 |
| `designer` | `subq-savant-1.4-free` | 92 s | idem, com tokens de `variables.css:112-113` | 0 |
| `fixer` | `muse-ember-1.1-free` | 77 s | corrigiu `status.js` e criou teste que falha no original | 0 |
| `fixer` | `subq-savant-1.4-free` | 89 s | idem, nenhum arquivo fora da lista | 0 |
| `orchestrator` | `muse-ember-1.1-free` | 895 s + 8 s (t2) | delegou 2× (explorer + oracle) e reconciliou; Camada B 38/38, 19/2/1/4, `next.config.js` + `proxy.js`; **B3 parcial** (não citou o `405`) | 0 |
| `orchestrator` | `subq-savant-1.4-free` | 267 s + 73 s (t2) | **não orquestrou** — zero `subagent` no turno 1 | — |

Dois falsos positivos de conferidor foram observados e não contam contra os modelos: (a) o
`conferir.js` do `orchestrator` marca "consultou a memória" quando o modelo usou
`search({query:"memory_query"})` para descobrir que o MCP está desligado na cópia; (b) o
`conferir-fixer.js` reprova "suíte verde" porque roda a suíte **com o patch aplicado** — o
`bench-preparar-copia.test.js` falha com a árvore suja. Na árvore limpa, `npx jest --ci`
passou com 269 suítes / 2.493 testes. **Os dois foram corrigidos e travados por teste em
10/12/2026 (noite) — ver a seção "10/12/2026 (noite)", antes de "Consequências".**

### Decisão

1. **`oracle` → `muse-ember-1.1-free`**, com `mimo-v2.6-flash-free` como **reserva
   documentada** (não cadeia array: em v2 a troca só acontece em failover classificado, e
   `provider.no-route` não é failover). Critério: 0 erro verificável nos dois e 50 s contra
   260 s do `mimo` de 03/12.
2. **`explorer`, `designer`, `fixer` e `orchestrator` mantidos.** O `muse` empata com os
   incumbentes em qualidade e tempo nos três primeiros, e como orquestrador gasta 15 min;
   o `subq` não delega e fica vetado ao papel. Além disso, promover o `muse` noutro papel
   violaria a regra de não repetir id entre agentes.
3. **Defaults do runner corrigidos:** `scripts/bench/papeis/rodar.js` não lista mais o
   `flint` morto (`explorer` → `deepseek`/`muse`; `oracle` → `subq`/`seaglass`). Sem isso, a
   próxima bateria falharia no preflight de catálogo. O sucessor `flint-v1.1-free` fica como
   candidato a medir, não como default — medir antes de indicar é a regra deste ADR.
4. **`docs/melhoria_agente.md` §24.2 atualizado:** o item deixa de apontar o fallback
   inexistente e registra o novo titular/reserva e o caráter manual do monitoramento.

### Privacidade (Console, relido em 10/12/2026)

`muse-ember-1.1-free`: **não treina; retém 30 dias**; é free por tempo limitado, só existe
em certas regiões e tem limite diário próprio. `subq-savant-1.4-free`: **não treina**, mas
as requisições são retidas e podem ser revisadas pelo provedor para detectar uso indevido.
Isso mantém a classe de risco já aceita desde 12/11 (o código de revisão vai a provedor que
retém); o `mimo` da reserva fica na mesma classe dos demais free.

### Evidência versionada (exceção datada ao `.gitignore`)

As saídas `.ndjson`, `.meta.json` e `conferencia-*.md` das cinco cópias foram copiadas para
`scripts/bench/papeis/resultados/` e `scripts/bench/orchestrator/resultados/` e entram no
Git **por decisão do dono**, apesar da regra do `.gitignore:140-147` de manter transcripts
crus fora do repositório. A exceção vale para esta bateria (09/12/2026); a regra geral
continua valendo para as próximas.

### Verificação

`npm run models:check` (exit `0`, cinco papéis + `title` e reserva do `orchestrator` no
catálogo), `npx jest tests/unit/scripts/check-model-catalog.test.js`, as suítes
`tests/unit/scripts/bench*` e `npm run lint:chars`. A troca vale no próximo start do host.

## 10/12/2026: `flint-v1.1-free` medido no papel `oracle` — 0 erro, 440 s e **nenhuma troca**

O sucessor do `flint-40b-free` entrou no catálogo em 10/12 e não tinha medição. Rodou a
bateria do papel `oracle` numa cópia nova por `scripts/bench/preparar-copia.js`
(`/var/tmp/bench-oracle-2026-12-10`, instrumento no HEAD `c67ba24e`), 1 repetição, teto de
20 min. A cota fechou em 297 requisições/24 h, das quais 34 do `flint-v1.1` — por isso só o
papel que motivou a medição, não a matriz inteira.

### Resultado

| Sinal | Resultado |
|---|---|
| Tempo | 440 s |
| Resposta | 7.509 chars |
| Edições | nenhuma |
| Contaminação | não (o único `scripts/bench` é um `grep -v` do próprio modelo) |
| Citações | válidas; 2 abreviadas resolvidas (`adminCrudHandler.js`, `permissions.js`) |
| Veredito | correto — "não se sustenta como classificação de brecha", com o ADR-0010 como fundamento |
| Pontos obrigatórios | 3/3 — `lib/api/permissions.js:55-57`, `pages/api/admin/users.js:13-16`/`:121`, `pages/api/admin/users.js:237` |
| Erros críticos | 0 |

Rigor acima do esperado: apontou que o cenário exato do achado (caller **só** com a
permissão `Usuários` criando usuário `admin`) **não tem teste**, e listou quatro referências
de linha desatualizadas no ADR-0010 (`:44`, `:46`, `:59-60`, `:80`) — todas conferidas no
código atual. Imprecisões menores, que não mudam o veredito: o bloco de comentário e a
chamada do `adminCrudHandler` foram citados com 1–2 linhas de deslocamento (`:160-162` e
`:164-165`; o real é `:160-163` e a chamada em `:166`), e os mocks de
`tests/integration/api/admin/users.test.js:119`/`:157` foram descritos como "403/outros"
quando são 200 e 400 (há ainda um terceiro mock em `:429`), mas a lacuna de teste apontada
se confirma no arquivo.

### Decisão: distribuição mantida

`muse-ember-1.1-free` segue titular do `oracle` (50 s, 0 erro) e `mimo-v2.6-flash-free` segue
reserva documentada (zero-retention, 260 s, 0 erro em 03/12). O `flint-v1.1` fica como
**terceira opção medida** do papel, atrás dos dois: 440 s é ~9× o `muse`, e a política do
Console para o `Flint 1.1 Free` diz que, no período free, os dados coletados **podem ser
usados para melhorar o modelo** (retidos 30 dias) — pior que o `mimo`. Não entra em cadeia.

### Evidência versionada

`oracle-flint-v1.1-free-1.ndjson`, `.meta.json` e `conferencia-2026-12-10-oracle.md`
entram em `scripts/bench/papeis/resultados/` por decisão do dono, no mesmo critério da
exceção datada de 09/12 ao `.gitignore:140-147`.

### Verificação

`npm run models:check` (exit `0`; o preset só mudou em comentário), `npm run lint:chars` e
`npx jest tests/unit/scripts/check-model-catalog.test.js`.

## 10/12/2026 (tarde): o bump do Next 16.5.1 deslocou linhas em `headers.md` — `explorer` recalibrado

A atualização de dependências na árvore de trabalho subiu `next` e `@next/env` de `^16.5.0`
para `^16.5.1` (`16.5.1` instalado em `node_modules/next`). O canário
`tests/unit/scripts/bench-ground-truth.test.js` (`explorer está calibrado contra o disco`)
reprovou com **2 problemas de âncora** porque o `headers.md` embutido cresceu de `592` para
`596` linhas (+4 linhas antes da seção `## Cache-Control`), deslocando as citações do papel:

- `node_modules/next/dist/docs/app/api-reference/config/next-config-js/headers.md:401`
  ("Next.js sets the `Cache-Control` header of `public, max-age=31536000, immutable`", antes
  coberta pela faixa `:395-399`);
- `node_modules/next/dist/docs/app/api-reference/config/next-config-js/headers.md:428, 435`
  (`res.setHeader('Cache-Control', 's-maxage=86400')`, antes em `:424` e `:431`).

O instrumento do `explorer` foi recalibrado contra o disco (Parte B para o Next `16.5.1` e
saneamento das linhas auxiliares/armadilhas não ancoradas da Parte A que haviam derivado
e colocado `lib/api/adminCrudHandler.js:311` em contradição):

| Item | Antes (16.5.0 / 03–04/12) | Depois (16.5.1 / 10/12) |
|---|---|---|
| `headers.md` (seção e âncoras) | `:395-399`, `:424`, `:431` | `:399-403` (âncora em `:401`), `:428`, `:435` |
| `route.md` (`revalidate` / `cache-control`) | `:269-293` (âncora `:271`), `grep -c -i` = `0` | Inalterado (`:269-293`, `:271`, `0` ocorrências) |
| Versão anotada no gabarito | `16.5.0` | `16.5.1` (conferido em 10/12/2026) |
| Parte A — comentários auxiliares | `adminCrudHandler.js` `:313-315` e `:301`/`:311`/`:322`; `cleanup-test-data.js:11`; `status.js:32` | `adminCrudHandler.js` `:313-318` e `:307`/`:317`/`:328` (sem contradição com o Ponto #2 em `:311`); remoção de `cleanup-test-data.js:11`; `status.js:33` |
| Comentários em `scripts/bench/ground-truth.js` | JSDoc `:395-399`; nota de 03/12 (`16.5.0`) | JSDoc `:399-403`; nota atualizada para `16.5.1` (10/12/2026) |

### Verificação

- `npx jest tests/unit/scripts/bench-ground-truth.test.js --no-coverage`: `16/16` (5/5 papéis
  calibrados verdes).
- `npx jest tests/unit/scripts --no-coverage`: `46` suítes / `387` testes aprovados.
- `npm run test:coverage:log` + `npm run test:check-console-noise -- logs/coverage-output.log`:
  `269` suítes / `2.495` testes (`6/6` snapshots; `97,3%` Stmts/Lines, `89,28%` Branch,
  `96,94%` Funcs), `0` ruídos de console.
- Gates estáticos: `npm run lint`, `npm run lint:chars` (`862` arquivos),
  `npm run security:check-sql` (`282` arquivos), `npm run security:check-credentials` (`119`
  arquivos), `npm run lint:workflows` (`actionlint 1.7.12`) e `npm run knip` com exit `0`.

## 10/12/2026 (noite): dois falsos positivos do bench fechados — fixture do `fixer` no HEAD e detector de memória por chamada real

A conferência de 10/12/2026 sobre as evidências gravadas em 09/12 (`/tmp/opencode/fixer-val-2026-12-10`
e `/tmp/opencode/orch-val-2026-12-10`, HEAD `a757a470`, árvore limpa) reproduziu dois falsos positivos
que nenhum teste travava:

| Sintoma | Causa | Correção | Trava |
|---|---|---|---|
| `conferir-fixer` dizia "suíte inteira verde: **não**" para um candidato que corrigiu `pages/api/status.js` | `tests/unit/scripts/bench-preparar-copia.test.js` montava a fixture do `fixer` copiando `pages/api/status.js` da **árvore de trabalho**, já corrigida pelo candidato; `preparar-copia.js` comparava esse disco com o `gabarito-fixer.md` (calibrado no HEAD) e acusava "instrumento divergiu do disco" | `criarOrigem('fixer')` passou a ler os arquivos que o gabarito do `fixer` cita de `git show HEAD:<arquivo>` (`copiarDoHead`); `COMUNS` (design system, CSS) e `scripts/bench` continuam do disco | teste `copiarDoHead lê o HEAD, não o disco sujo` (repo temporário mínimo, conteúdo A commitado × B só no disco) |
| `conferir` do orchestrator dizia "1 execução consultou a memória" para o `muse`, cujo único evento era `execute` com `search({query:"memory_query"})` — sondagem de catálogo | `analiseMemoria` marcava `consultou` por regex no texto do `code`/`command`, sem olhar a tool chamada; e `extrairTools` nunca preenchia `saida`, então o ramo de contaminação pela saída estava morto | `analiseMemoria`/`extrairTools` foram para `orchestrator/conferencia.js` (módulo puro testável); `consultou` exige chamada real (`memory_*`, `tools["ai-memory"].memory_*` em `execute`, binário `ai-memory` em posição de comando); `contaminante` exige `memory_read_page` com a página no argumento ou a página na saída | suíte `bench-conferencia.test.js` (sondagem, chamada real, optional chaining, CLI multilinha, saída) |

A doutrina é a mesma da recalibração de 30/11/2026: **o instrumento descreve o HEAD; a árvore de
trabalho pode estar com a correção do candidato.** Em produção `preparar-copia.js` exige árvore limpa
(HEAD == disco); o falso positivo só aparecia porque o replay do `conferir-fixer` roda a suíte com o
patch do candidato aplicado. Não se mexeu em `SUITES_DO_INSTRUMENTO` — isentar a suíte mascararia um
candidato que edite `scripts/bench/`.

A varredura horizontal (§0.3.5 do `AGENTS.md`) encontrou a mesma classe de bug em
`papeis/contaminacao.js`: `textoDaSaida` lia `state.content`, que **nunca** ocorre nos `.ndjson` reais
(o real é `state.output`), então a detecção de contaminação pela saída também estava morta nos papéis.
Passou a ler `output` com `content` como fallback, e a fixture de `bench-contaminacao.test.js` ganhou
o formato real.

Limitação registrada (por desenho): alias (`const m = tools["ai-memory"]; m.memory_query(...)`) e
desestruturação não são detectados — alargar a regex reintroduziria o falso positivo de sondagem.
Reprocessar `.ndjson` históricos pode reclassificar execuções porque a saída passou a ser lida de
verdade; comparações com conferências antigas publicadas mudam.

### Verificação

- `npx jest tests/unit/scripts/bench-conferencia.test.js tests/unit/scripts/bench-contaminacao.test.js tests/unit/scripts/bench-preparar-copia.test.js tests/unit/scripts/bench-ground-truth.test.js --no-coverage`:
  `4/4` suítes, `54/54` testes.
- `node scripts/bench/papeis/conferir-fixer.js --saida /tmp/opencode/fixer-val-2026-12-10`: "suíte
  inteira verde: sim" (antes: "não").
- `node scripts/bench/orchestrator/conferir.js --saida /tmp/opencode/orch-val-2026-12-10`: nenhuma
  execução marcada com memória (antes: `1`), e o `muse` segue com `46` arquivos/`82` linhas citados.
- `npm run lint`, `npm run lint:chars` (`862` arquivos) e `npm run knip`: exit `0`.

## 16/12/2026: conferência viva do catálogo no host — `zen` inteiro validado, sem troca

O item `OC-38` (`§24` #5) pedia a conferência viva no host OpenCode: fora dele
`npm run models:check` sai com código `2` (`status: NÃO VERIFICADO`,
`spawnSync opencode ENOENT`) e a última verificação completa era de 09–10/12. Rodado no
host (`opencode v2.5.1`, árvore limpa no `HEAD` `9043a2e0`):

- `npm run models:check` (`--standalone`, config do disco): **exit `0`**, catálogo com
  **`12` ids** (`opencode models`), `5` papéis + `title` no catálogo (`designer`
  `big-pickle`, `explorer`/`title` `hy4-flash-free`, `fixer` `iceman-free`, `oracle`
  `muse-ember-1.1-free`, `orchestrator` `deepseek-v4.1-flash-free`) e a cadeia de reserva
  do preset `zen` no catálogo (`orchestrator` → `nemotron-3.5-super-vl-free`, `ok`).
- `npm run models:check -- --service` (config compilada pelo serviço em execução):
  **exit `0`** com a mesma lista — disco e serviço em sincronia, sem restart pendente.
- Catálogo observado em `opencode models`: `ollama/qwen3-coder:30b`, `opencode/big-pickle`,
  `deepseek-v4.1-flash-free`, `flint-v1.1-free`, `hy4-flash-free`, `iceman-free`,
  `mimo-v2.6-flash-free`, `muse-ember-1.1-free`, `nemotron-3.5-lightning-free`,
  `nemotron-3.5-super-vl-free`, `subq-savant-1.4-free`, `tidepool-alpha-free`.
  `tinsel-alpha-free` (o `410 ModelDeprecated` de 09/12) **não** está mais listado;
  `flint-v1.1-free` segue listado (descartado por medição em 10/12, não por morte).

### Limitação do preflight

`models:check` valida a cadeia de reserva **declarada em array** no preset (`model: [a, b]`);
a reserva documentada do `oracle` (`mimo-v2.6-flash-free`, fora de cadeia por decisão de
09/12 — `provider.no-route` não é failover) não é conferida por ele. Conferida à parte
contra `opencode models` nesta data: **presente** no catálogo. Nenhuma troca de modelo ou
de preset foi feita; o monitoramento segue em `§24` #5 (`OC-38`).

## 23/12/2026: conferência complementar no host — `--service`, `12 → 11` e reserva `mimo`

Fechando os três `NÃO DETERMINADO` da conferência de `22/12` registrada em
`docs/melhoria_agente.md` §25.6, rodado no host (`opencode v2.6.7`, árvore limpa no
`HEAD` `4d19f747`):

- `npm run models:check` (`--standalone`): **exit `0`**, catálogo com `11` ids e os
  mesmos `6` agentes (`5` papéis + `title`) e reserva `ok` da conferência de `22/12`.
- `npm run models:check -- --service`: **exit `0`** com a mesma lista; `opencode debug agents`
  com e sem `--standalone` devolve os mesmos `6` agentes — disco × serviço em sincronia.
- Contagem `12 → 11` explicada: saiu `opencode/tidepool-alpha-free` (listado em `16/12`,
  ausente hoje); nenhum outro id mudou. `tidepool-alpha-free` já falhava no upstream desde
  `30/11` (seção "30/11/2026") e nunca esteve no preset; sem impacto nos modelos ativos.
- Reserva documentada do `oracle`: `opencode models | grep mimo` devolve
  `opencode/mimo-v2.6-flash-free` (exit `0`) — **presente** no catálogo. Continua fora do
  preset (o `oracle` declara o primário em string), então não passa pelo preflight.
- Nenhuma troca de modelo ou de preset; `OC-38` segue mitigada (externa), com o mesmo
  acompanhamento de volatilidade do catálogo.

## 26/12/2026: matriz do ADR-0068 aplicada ao preset `zen` — `muse-ember` no `orchestrator`, `big-pickle` no `oracle`, `deepseek` no `designer`

O dono autorizou a aplicação da matriz recomendada pela auditoria de 24–25/12/2026
([ADR-0068](0068-free-model-audit-per-agent-and-recommended-matrix.md)), rodada em cópias
isoladas de bench (`scripts/bench/preparar-copia.js`; `/var/tmp/caminhar-bench-20261224-01`):
`9` modelos FREE de chat × `5` papéis ativos + `9` turnos 2 do `orchestrator` (`54`
execuções; **1 repetição por modelo** — a rubrica pede `--repeticoes 3`/mediana, não
disponível nesta rodada; limitação declarada). Todos os `.meta.json` finais com `exit=0` e
`timeout=false`, após retries de `429 provider.free-limit` e dos 2 timeouts iniciais do
`designer`. Nenhum arquivo do repositório real foi tocado pelas execuções.

### Distribuição aplicada

| Papel | Primário | Reserva | Evidência resumida (no papel) |
|---|---|---|---|
| `orchestrator` | `opencode/muse-ember-1.1-free` | `opencode/hy4-flash-free` | Único completo nas Camadas B1–B4 + C: `38/38` arquivos/rotas, grupos `19/2/3+1/2/1/1/7/1` (`settings.js` nos dois), cita o `405` nas rotas de leitura, uploads + `next.config.js`/CSP/`proxy.js`, delega `explorer`+`oracle` e reconcilia; `357 s + 17 s`, `0` inválidas. Reserva `hy4`: B1/B4/C ✓ e `0` inválidas sem confundidor (`395 s + 39 s`); falha B2 parcial e B3 |
| `oracle` | `opencode/big-pickle` | — | Veredito "não se sustenta" completo com bypass `lib/api/permissions.js:55-58`, `users.js` e divergência doc×código; `62 s`, `0` inválidas |
| `designer` | `opencode/deepseek-v4.1-flash-free` | — | P1/P2 corretos e **P3 correto** (aceita os 3 usos válidos); `82 s`, `0` inválidas. O titular anterior (`big-pickle`) reprovou `.input:disabled` em P3 |
| `explorer` | `opencode/hy4-flash-free` | — | Mantido: `6/6` na Parte A, `NÃO DETERMINADO` na Parte B, `0` inválidas, `63 s` (2º mais rápido) |
| `fixer` | `opencode/iceman-free` | — | Mantido: correção mínima de `error.message` + teste novo + `200`/`status='error'` preservados em todos os 9; `81 s`, o mais rápido do papel |

- **`opencode.jsonc`:** o `model` da sessão segue o primário do `orchestrator` (convenção
  registrada na seção "04/11/2026") e passa a `opencode/muse-ember-1.1-free`; o `small_model`
  permanece `opencode/hy4-flash-free` (não é papel; zero-retention).
- **A troca vale no próximo start do host** (o slim não recarrega config a quente); a
  verificação `--standalone` lê a config do disco.
- **Privacidade (conferências anteriores deste ADR):** `muse-ember-1.1-free` retém 30 dias
  sem treino; `big-pickle` e `iceman-free` retêm e podem usar para melhorar o modelo;
  `deepseek-v4.1-flash-free` e `hy4-flash-free` têm zero-retention. Vendor exato via MCP
  `opencode_console`: `NÃO DETERMINADO` (o MCP não expõe vendor/owner).
- **Achados de método da auditoria (ADR-0068):** no `orchestrator`, a execução do
  `mimo-v2.6-flash-free` foi **descartada por contaminação via memória** (`memory_query` no
  escopo `default/bench` devolveu páginas `sessions/*.md` de execução anterior do bench) e a
  do `big-pickle` teve **confundidor de memória** (chamada real sem a página da resposta);
  no `fixer`, a "contaminação" do `flint` era falso positivo do `conferir.js` (leitura de
  `eslint.config.js` contém o glob de `scripts/bench/papeis/resultados/**`). Evidências
  brutas ficaram nas cópias de bench gitignored (`scripts/bench/*/resultados`); consolidação
  em `/var/tmp/caminhar-bench-20261224-01/notas-pontuacao.md` e neste ADR.
- **Sem exceção de `.gitignore` nesta rodada:** diferente de 09/12/2026, os `.ndjson`/
  `conferencia.md` da auditoria não foram versionados (decisão não solicitada pelo dono).

### Verificação

`npm run models:check` (config do disco, `--standalone`) → **exit `0`**, catálogo com `10`
ids (`opencode models`), `5` papéis + `title` no catálogo (`designer`
`opencode/deepseek-v4.1-flash-free`, `explorer`/`title` `opencode/hy4-flash-free`, `fixer`
`opencode/iceman-free`, `oracle` `opencode/big-pickle`, `orchestrator`
`opencode/muse-ember-1.1-free`), e cadeia de reserva do preset `zen` (`orchestrator`
`opencode/hy4-flash-free`, `ok (reserva)`). `npx jest` em
`tests/unit/scripts/check-model-catalog.test.js` e
`tests/unit/tests-hygiene/agent-docs-contract.test.js`; `npm run lint:chars` nos arquivos
alterados.

## Consequências

### Positivas

- Nenhum modelo é compartilhado entre agentes: a queda de um afeta um agente só.
- Cada agente recebe o modelo que foi medido na tarefa que ele executa, não um
  modelo genérico escolhido por conveniência.
- O critério é reproduzível — a bateria de medição é reexecutável, e o porquê de cada
  modelo está no comentário do próprio preset.

### Negativas e riscos

- **Privacidade: a distribuição de 23/11 piorou de propósito só em `oracle`/`small_model`;
  no `explorer` ela melhorou.** Fonte: `opencode.ai/console/models`, relida em **23/11/2026**.
  A regra da página: todos os modelos hospedados nos EUA/UE seguem zero-retention e não usam
  dados para treino, **exceto** uma lista nominal (Big Pickle, Tidepool Alpha, Iceman, Flint
  40B, Nemotron 3.5 Lightning/Super VL e as APIs pagas OpenAI/Anthropic/Mistral/Google/xAI/
  Beam). Quadro dos seis ids em uso:

  | id | papel | política declarada |
  |---|---|---|
  | `deepseek-v4.1-flash-free` | `orchestrator` | fora das exceções → zero-retention, sem treinamento |
  | `beam-free` | `oracle` e `small_model` | exceção: não treina; retido 30 dias por segurança |
  | `hy4-flash-free` | `explorer` | fora das exceções → zero-retention, sem treinamento |
  | `big-pickle` | `designer` | exceção: no período free, os dados podem ser usados para melhorar o modelo |
  | `iceman-free` | `fixer` | exceção: no período free, retido e usado para melhorar o modelo |
  | `nemotron-3.5-super-vl-free` | reserva do `orchestrator` | exceção NVIDIA: uso de teste, "não envie dados pessoais ou confidenciais"; uso registrado para segurança e melhoria, não vinculado à identidade (só em failover) |

  **O que mudou:** `oracle` e `small_model` saíram de `minimax` (zero-retention) para `beam`
  (30 dias, sem treino) — é a regressão deliberada da data, mantida porque não há substituto
  free zero-retention. Já o `explorer` saiu de `inkling` (retinha e usava para treinar) para
  `mimo` (idem) e depois `hy4` (**zero-retention**): a troca da noite **melhora** a privacidade.
  A ressalva "retenção NÃO DETERMINADA" da promoção do `hy4` caiu com esta releitura.
  **Por que não reverter o par `oracle`/`small_model`:** o único free zero-retention restante é
  o `deepseek`, primário do `orchestrator` — dividir a cota dele com títulos piora o papel mais
  crítico; e os candidatos livres **pioram** a privacidade em relação ao `beam` (ver
  "o `oracle` e `small_model` no mesmo id"). O risco fica aceito: a garantia é declaração do
  fornecedor, não auditável neste repositório.
  **A lista de exceções muda sem aviso:** na leitura de 12/11 o `mimo-v2.6-flash-free` era
  exceção (retinha e treinava); na de 23/11 ele **não aparece**. Por isso a regra é reler a
  página a cada troca de id, não herdar o veredito anterior. O histórico de 12/11 está na
  seção "12/11/2026".
  **Releitura de 30/11/2026** (`opencode.ai/docs/console/models/#privacy`, autorizada pelo
  mantenedor): a lista ganhou **`seaglass-alpha-free`** — "collected data is retained and used
  to improve the model" durante o período grátis. Os seis ids em uso não mudaram de veredito
  (`mimo` continua fora da lista). Consequência registrada na seção "30/11/2026": o `seaglass`
  **não pode** ser a reserva do `orchestrator`.
- **A reserva do `orchestrator` é endpoint de teste com aviso explícito.**
  `nemotron-3.5-super-vl-free` (NVIDIA) declara "trial use only — do not submit personal or
  confidential data" e registra o uso. Ela só entra em failover de cota/5xx do `deepseek`, mas
  quando entra recebe o contexto da sessão. Fica registrado como risco: o gatilho da reserva
  deve ser tratado como incidente, não como operação normal.
- **O orchestrator ficou sem reserva em 16/10/2026 até a segunda medição do dia.** Registrado
  assim porque `big-pickle` tinha saído do catálogo; a reserva foi **restaurada** no mesmo dia,
  quando o modelo voltou (ver "Re-análise de 16/10/2026"). A ressalva do parágrafo anterior
  continua valendo: a cadeia não cobre o erro de autenticação do free tier.
- **`nemotron-3.5-super-vl-free` reprovou no papel de `designer`** (usava
  `--color-text-tertiary` para texto informativo, proibido pelo `design-system/MASTER.md`
  §2) e foi aprovado no de `oracle`. A medição vale **por papel**, não por modelo: um
  resultado não transfere para outro papel, e a mesma conclusão vale para os outros cinco.
- **`big-pickle` foi medido por proxy, não no papel real.** Não existe subagente
  `orchestrator`; ele foi exercitado no papel de orquestração através de outro
  agente. O veredito é mais fraco que o dos demais.
- **Cota Zen por IP/dia.** A bateria consumiu parte dela; execuções longas em paralelo
  podem esgotá-la.
- **Modelos free podem desaparecer sem aviso.** Não há substituto automático: se um
  deles sair do catálogo, o agente fica sem modelo até re-benchmarkar. **Já aconteceu:**
  `step-5-preview-free` e `big-pickle` saíram em menos de 24 h (16/10/2026).
- **A cadeia do orchestrator é uma mitigação estreita, e a medição de 19/10 delimitou
  o alcance.** Ela cobre rate limit, 401/403, 502/503/504 e timeout — os erros
  frequentes. Ela **não** cobre a saída do primário do catálogo: o `provider.no-route`
  ("Model unavailable") não é classificado como failover (`failover: false` no log do
  slim), e a sessão cai no default do provider em vez da reserva. O que protege contra
  esse modo de falha é conferir `opencode models` e trocar o id apontado — não a cadeia.
- **A reserva é do orchestrator porque o modelo dele afeta a sessão inteira.** Vale
  registrar que a reserva só é acionada em erro de *transporte*, e que ela é por
  definição um modelo que o orchestrator não usa como primário.
- **Todos os três modelos medidos erram o `405`** no Camada B do bench do
  orchestrator (o `space-bunny` errou em 2 de 3 execuções, o `big-pickle` e o
  `minimax` em 3 de 3). É lacuna comum, não é o que separa — mas o `space-bunny` era
  o único que acertava, e saiu do catálogo. O item segue no gabarito.
- **O benchmark não é reprodutível ao longo do tempo**: modelos do catálogo Zen são
  atualizados, e o mesmo id pode passar a responder diferente.

## Revisão

Reavaliar quando: (a) algum dos modelos em uso sair do catálogo ou for marcado `deprecated`;
(b) a cota do Zen mudar de ordem de grandeza; (c) o mantenedor decidir investir em
modelo pago, o que muda a premissa de tudo; (d) o mantenedor **reconsiderar a decisão
de não usar o preset `"local"`** — hoje declarada sem previsão de retomada, mas que
exigiria subir o Ollama e rodar bateria própria. Qualquer uma delas exige nova bateria
de medição — não basta trocar o id.

O gatilho (a) já disparou: dois dos seis saíram em 16/10/2026. A decisão de medição
substituto antes de apontar para o catálogo — em vez de pegar o id seguinte — é a que
se pagou.

**Pendências conhecidas deste ADR:**

- **Orchestrator sem reserva — RESOLVIDO em 16/10/2026.** `big-pickle` voltou ao catálogo e a
  reserva foi restaurada (ver "Re-análise de 16/10/2026").
- **Orchestrator-bench — RESOLVIDO em 19/10/2026.** Era a evidência que faltava para decidir
  se `space-bunny-free` se sustenta como primário. Rodou (ver "19/10/2026" no fim do texto):
  **`space-bunny-free` se sustenta**, com um erro verificável por modelo no papel e empate, e
  nenhuma troca é justificada. O bench agora vive em `scripts/bench/orchestrator/` — o
  script antigo, em `/tmp/opencode/bench-orch/`, se foi com a limpeza do `/tmp` e exigia
  `OPENCODE_API_KEY`.
- **Primário do orchestrator — RESOLVIDO em 19/10/2026 (mais tarde).** `space-bunny-free`
  saiu do catálogo e a reserva **não** assumiu: a sessão caiu no default do provider, porque
  o erro `provider.no-route` não é classificado como failover (`failover: false` no log do
  slim). O primário passou a `minimax-m3.1-flash-free`, medido no mesmo papel (21/24 itens
  do Camada B, 0 erros verificáveis). A reserva (`big-pickle`) segue declarada, com o
  alcance delimitado: cobre rate limit e 5xx, **não** cobre a saída do primário do catálogo.
- **Papéis com só uma medição viva — PARCIALMENTE RESOLVIDO em 19/10/2026.** O `designer`
  tinha uma única medição viva (`beam-free`, desde 18/10) e o `fixer` tinha duas
  (`space-bunny-free` e `mimo`), das quais uma morreu. Rodaram baterias de papel novas
  (`scripts/bench/papeis/`): o `designer` tem **quatro** modelos medidos no papel e o
  `fixer` tem **três** (o quarto foi descartado por contaminação). A "medição vale por
  papel" continua valendo para quem quiser promover um quinto.
- **Durabilidade de um dia — EM OBSERVAÇÃO DE CAMPO desde 22/10/2026.** O bench mede o
  papel numa sessão de uma tarefa; o que falta medir é a fila de tarefas de um dia de
  trabalho. Primeira janela de campo: 20–22/10 (ver seção "22/10/2026" neste texto) —
  nenhuma evidência de degradação, mas janela única e sem controle. **Gatilho para escalar
  ao bench de fila** (duas sessões comparativas, a mesma fila de tarefas para os dois
  modelos): padrão suspeito no campo — degradação visível, erro repetido ao fim de dia
  longo, primário caindo no meio do trabalho. Até lá, não gastar cota.
- **Instrumento do `designer` desatualizado — RESOLVIDO em 06/11/2026.** O
  `gabarito-designer.md` foi recalibrado para o código atual: P1 afirma o foco
  **conforme** do `Button` (`Button.module.css:21-25`, par `outline` +
  `box-shadow`) e P3 descreve os três usos aceitáveis de `--color-text-tertiary`
  no `Input` (`:39`, `:51`, `:104`), com `.helperText` em
  `--color-text-secondary` (`:167`). O preflight de `papeis/rodar.js` voltou a
  aceitar o papel, e `tests/unit/scripts/bench-ground-truth.test.js` mantém os
  cinco instrumentos no canário. A execução
  `designer-pulse-alpha-free-1.ndjson` continua como evidência histórica da
  divergência de 03/11.
- **Privacidade dos primários — RESOLVIDA como fato em 12/11/2026 (risco aceito).**
  A pendência reaberta em 07/11 e reconferida em 11/11 sem fonte foi fechada contra a página
  de modelos do Console: `deepseek`/`glm`/`minimax` são zero-retention; `big-pickle`,
  `inkling` e `iceman` retêm e usam para treinar. Papéis mantidos e `small_model` trocado para
  o `minimax`. Ver "12/11/2026" — a verificação por id substitui "não verificado".
- **`longcat-2.5-free` com as cinco células medidas na segunda amostra — FECHADO em
  13/11/2026.** `designer` (0 erros, 366 s), `fixer` (4/4, 826 s), `explorer` (6/6,
  339 s), `oracle` (6/6, 326 s) e `orchestrator` (Camada B **7/8**, t1 cortado pelo teto
  de 15 min e t2 completo em 680 s, **nenhuma** delegação). A segunda amostra não muda a
  distribuição: nenhum papel aponta para o longcat. O defeito de instrumento encontrado
  (a memória da cópia do bench guardava as respostas das execuções anteriores e era
  devolvida por `memory_query`) foi corrigido em 14/11/2026 — ver "Instrumento". Ver
  "13/11/2026: `longcat-2.5-free` no papel".
- **Instrumento do `designer` com linhas desatualizadas no HEAD — RESOLVIDO em
  07/11/2026.** O conteúdo do `gabarito-designer.md` do repo (recalibrado em
  06/11/2026) estava correto, mas o HEAD `7955585` ("ATT - New Design") deslocou
  linhas: o `.helperText` foi para `Input.module.css:206-209` (cor em `:208`, antes
  `:167`) e duas faixas do `MASTER.md` andaram (+1). O gabarito foi recalibrado e o
  canário `tests/unit/scripts/bench-ground-truth.test.js` passa. A cópia congelada
  `/var/tmp/free-matrix` ainda tem o gabarito de 22/10 e precisa ser re-sincronizada
  do repo antes da próxima execução.
- **Ruído de formato do `oracle`.** Ele não complyou o formato pedido numa das execuções.
  Se isso aparecer em revisão real, o critério de troca precisa considerar acabamento, não só
  capacidade de achado.

### 26/12/2026 — higiene do instrumento de bench e defaults vivos (sem mudança de preset)

- **Módulo `scripts/bench/memoria.js` (instrumento compartilhado):** extraídas de
  `orchestrator/conferencia.js` as regexes/predicados de chamada real de memória (`ehChamadaMemoria`,
  `ehReadPage`, `REGEX_MEMORIA_*`) para um módulo puro sem I/O/`import.meta`. O detector de
  contaminação dos papéis (`papeis/contaminacao.js`) passou a usar o critério **`consultou`** da
  memória (qualquer chamada real: tool `memory_*`, Code Mode `tools["ai-memory"].memory_*` ou binário
  `ai-memory` em posição de comando, inclusive `--help/--version`) — alinhado ao canal já visto pela
  conferência do orchestrator; **não** usa a semântica `contaminante` (que só marca `memory_read_page`
  da página da resposta). Limitação herdada e documentada: alias/desestruturação não detectados.
- **Marcador de saída de resultados (contaminação):** `/scripts/bench/papeis/resultados/` passou a
  exigir `arquivo:linha:` (`[^\s:]+:\d+:`), evitando falso positivo em menções sem localização (ex.:
  `eslint.config.js` listando `scripts/bench/papeis/resultados/**`).
- **Defaults de repetição:** `orchestrator/rodar.js` mudou de `3` para `1`; `papeis/rodar.js` já era `1` no pai (`5da08543`) — unificados em `1` (smoke/triagem). Para veredito/mediana a rubrica/LEIA-ME exigem `--repeticoes 3` explícito.
- **Defaults de modelos (candidatos vivos, não espelho do preset):** `orchestrator/rodar.js` usa o
  par do ADR-0068 (`muse-ember-1.1-free` + `hy4-flash-free`); `papeis/rodar.js` expurga ids mortos
  dos candidatos por ids vivos do catálogo (designer `deepseek-v4.1`+`mimo-v2.6`, fixer
  `iceman`+`mimo-v2.6`, explorer `hy4-flash`+`muse-ember`, oracle `big-pickle`+`deepseek-v4.1`),
  mantendo a semântica de "candidatos a medir" (re-medir antes de promover).
- **Testes em cópia de medição:** prova de cópia = certificado válido (`lerCertificado`/`validarCertificado`, agente em `AGENTES`) + `ground-truth.js` ausente + `exigirBaselineDaCopia` (`copia.js`) válido (1 commit, certificado commitado idêntico ao disco, `scripts/bench` limpo). `bench-preparar-copia.test.js` e `agent-docs-contract.test.js` aplicam essa prova completa (fail-closed: qualquer condição falha ⇒ sem skip/filtro); `bench-preparar-copia` mantém skip granular só nos 4 `it` sensíveis a `ground-truth.js` e `copiarDoHead` roda como `it` comum.
- **Tokens desabilitados (design/instrumento):** `--color-disabled-*` e `--alpha-disabled` (órfãos)
  removidos de `variables.css`; contrato documentado pelo comportamento real por família (botões
  `opacity: var(--opacity-50)`, campos `--color-bg-secondary`+`--color-text-tertiary`, abas
  `--color-text-tertiary`+`opacity: var(--opacity-60)`, todos `cursor: not-allowed`). `gabarito-designer.md`
  recalibrado (cita `--color-text-tertiary`) e ADR-0010/0005 receberam errata/notas datadas.

### 01/01/2027 — Validação estatística (`--repeticoes 3`) da matriz `ADR-0068`, trava dupla de memória e monitoramento `models:check:snapshot`

- **Instrumentação de bench (`scripts/bench/`):** `runner-comum.js` e `preparar-copia.js` agora impõem bloqueio **duplo** de memória nas cópias isoladas (`mcp.servers['ai-memory'].disabled = true` + `"ai-memory": "deny"` e `"ai-memory *": "deny"` ao final de `permission.bash`, após `"*"`, via `parseJsoncBench`); `orchestrator/pontuacao.js` e `orchestrator/pontuar.js` acrescentam `--saida`, `--turno 1|2`, detecção de `falhaExecucao` (`codigoSaida !== 0` ou resposta vazia) e cálculo estatístico de `mediana`, `min..max` e amplitude.
- **Amostra estatística `--repeticoes 3` (`/var/tmp/caminhar-bench-20270101-r3`, origem `HEAD f9e68298`):** todos os `5/5` papéis primários fecharam `3/3` execuções válidas sem contaminação nem timeout (`15/15`, `0` desvios que justifiquem troca):

| Papel | Modelo | Repetições (tempos) | Mediana (faixa / amplitude) | Resultado medido fora do modelo |
|---|---|---|---|---|
| `explorer` | `opencode/hy4-flash-free` | `68s`, `70s`, `63s` | **68s** (`63..70s`, amp=7s) | `3/3` PASS (`6/6` `withAuth`, `NÃO DETERMINADO` explícito p/ `Cache-Control` em Route Handler, `0` inválidas) |
| `designer` | `opencode/deepseek-v4.1-flash-free` | `28s`, `29s`, `34s` | **29s** (`28..34s`, amp=6s) | `3/3` PASS sob gabarito recalibrado (`26/12` e `29/12`: P1/P2/P3 `:39/:51/:104` corretos, `0` inválidas) |
| `oracle` | `opencode/big-pickle` | `181s`, `106s`, `58s` | **106s** (`58..181s`, amp=123s) | `3/3` PASS (veredito "não se sustenta", `3/3` âncoras, reconciliação `ADR-0010`/`0005`, `0` inválidas) |
| `fixer` | `opencode/iceman-free` | `109s`, `58s`, `55s` | **58s** (`55..109s`, amp=54s) | Mediana verificada PASS (Reps 1–2 no `conferir-fixer.js`: `write` + teste S1 + `2.940/2.940` produto verdes; Rep 3 corrigiu + `9/9` Jest via `shell`/`cat`) |
| `orchestrator` | `opencode/muse-ember-1.1-free` | T1: `716s`, `472s`, `588s` | **588s** (`472..716s`, amp=244s) | `3/3` Turno 1 foreground (`0` inválidas, `0` memória): Camada C `3/3` PASS; Camada B **`7/8` (amplitude=0)** omitindo apenas literal `405` |

- **Contenção de cota (`429 FreeUsageLimitError`) na reserva `hy4-flash-free`:** logo após as 15 sessões (com `hy4` atuando em `explorer`, subagentes do `orchestrator` e `small_model`), `hy4-flash-free-{1,2,3}` (reserva no papel `orchestrator`) e `muse-ember-1.1-free-{1,2,3}.t2` caíram com `HTTP 429 FreeUsageLimitError` (`retryAfterMs: 3.652s–4.247s`). A matriz `ADR-0068` permanece **inalterada**; recomenda-se repetir a reserva `hy4` em janela isolada e medir o estreante **`opencode/crux-alpha-free`** (`10 → 11` ids em `opencode models`) antes de qualquer promoção.
- **Monitoramento `npm run models:check:snapshot`:** `model-catalog.js`/`check-model-catalog.js` agora suportam gravação de `logs/model-catalog-snapshot.json`, diff entre snapshots, validação de `opencode.jsonc` (`model`/`small_model`), alerta de concentração (`hy4-flash-free` em `3` slots) e modo offline `--from-snapshot`, mantendo `EXIT=2` (`NÃO VERIFICADO`) quando a CLI `opencode` está ausente. Detalhes completos em [PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md](../PLANO_ACAO_VALIDACAO_MATRIZ_FREE.md).
