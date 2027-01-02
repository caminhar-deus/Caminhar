# Bench do `orchestrator`

Mede o **papel do orchestrator**: o agente primário da sessão. Nenhuma outra bateria
deste projeto mede esse papel — ele não existe como subagente, a tool `subagent` não o
alcança, e as baterias de 15/10 e 16/10/2026 o exercitaram **por proxy** (outro agente
fazendo o trabalho de orquestração). O `docs/adr/0008` registra essa medição por proxy
como a evidência mais fraca da pilha; o `deepseek-v4.1-flash-free` foi medido no papel
real em 04/11/2026, e o par atual do ADR-0068 (26/12/2026) é `muse-ember-1.1-free`
(titular) + `hy4-flash-free` (reserva). O bench continua existindo para não apontar um id
novo sem medição — a regra "medir por papel antes de promover".

## Como rodar

Dentro da cópia de medição (preparada por `scripts/bench/preparar-copia.js`, ver abaixo):

```bash
# 1. Conferir o que vai rodar, sem gastar cota
npm run bench:orch:rodar -- --dry-run

# 2. Rodar (1 execução por padrão; use -n 3 para mediana/veredito por modelo)
npm run bench:orch:rodar -- --repeticoes 1
```

A conferência roda **no repositório real** (a cópia não tem a resposta nem as citações que
resolvem), apontando para os resultados da cópia:

```bash
# 3. Camada A: sinais automáticos (delegou, citações, contaminação)
node scripts/bench/orchestrator/conferir.js --saida /var/tmp/bench-copy/scripts/bench/orchestrator/resultados
```

Modelos específicos:

```bash
npm run bench:orch:rodar -- --modelo opencode/deepseek-v4.1-flash-free --repeticoes 3
```

Outras opções:

| Opção | Padrão | Para quê |
|---|---|---|
| `-m`, `--modelo` | `opencode/muse-ember-1.1-free,opencode/hy4-flash-free` | Id(s) do modelo (vírgula separa). Conferido contra `opencode models` antes de rodar. |
| `-n`, `--repeticoes` | 1 | Execuções por modelo (use `3` para mediana/veredito; ver rubrica). |
| `--turno 1\|2` | 1 | Turno 1 abre a sessão; turno 2 continua a sessão do turno 1 (ver abaixo). |
| `--timeout-min N` | 20 | Corta a execução e mantém o parcial. Uma sessão travada não pode segurar o bench inteiro. Aceita fração positiva (`0.05` = 3 s) para smoke test do caminho de timeout. |
| `--sobrescrever` | — | Refaz uma execução já salva. |
| `--dry-run` | — | Roda o preflight e o planejamento, confere os modelos e imprime os comandos reais (com o `sessionID` do turno 2), sem gastar cota nem criar arquivo. |

A saída é gravada **em streaming**: uma execução morta no meio deixa no `.ndjson` o que
deu certo até ali, e o `.meta.json` registra `excedeuTimeout: true`.

Sem `-m`, roda `muse-ember-1.1-free` e `hy4-flash-free` (titular e reserva do ADR-0068,
26/12/2026). O runner confere cada id contra `opencode models` **antes** de executar: um id
fora do catálogo falha em silêncio no spawn e a execução vazia pareceria uma falha do modelo.
O default já esteve em `deepseek-v4.1-flash-free`/`nemotron-3.5-super-vl-free` (ADR-0008,
03/12/2026) e antes em `space-bunny-free`/`big-pickle`; ids fora do catálogo fazem o preflight
falhar antes de qualquer sessão.

## Isolamento da memória (ai-memory)

O bench abre **sessões reais** do OpenCode, e o plugin do ai-memory grava cada sessão no
projeto do `.ai-memory.toml` mais próximo do cwd. Rodar direto na cópia de trabalho do
projeto enche o histórico real de sessões de medição — foi o que aconteceu na bateria 9×5:
o marcador de `/var/tmp/free-matrix` declarava `pessoal/caminhar`, e ~55 sessões de bench
entraram no histórico do projeto (15 avisos de título duplicado no lint).

Por isso o bench só roda numa **cópia isolada** cujo marcador aponta para o projeto de
medição:

```toml
workspace = "default"
project = "bench"
```

Preparar uma cópia nova **pelo script** (desde 30/11/2026):

```bash
# Na raiz do repositório real, com a árvore limpa. Destino sempre em /var/tmp.
node scripts/bench/preparar-copia.js --agente orchestrator --destino /var/tmp/bench-copy
```

O script faz, em ordem: preflight do instrumento **no repositório real** (onde o gabarito
está no disco), cópia com o filtro de `scripts/bench/copia.js`, marcador `default/bench`,
bloqueio duplo de memória na cópia (MCP `ai-memory` desligado e `"ai-memory": "deny"` +
`"ai-memory *": "deny"` no final de `permission.bash` em `opencode.jsonc`), `git init` +
um commit único (baseline) e o certificado `scripts/bench/.instrumento-verificado.json`.
Confira antes com `--dry-run`, que lista o que ficaria de fora sem copiar nada.

A resposta da tarefa **não existe na cópia**: `ground-truth.js`, os `gabarito-*.md`, os dois
`resultados/`, `.git` (o histórico do projeto contém a resposta), `.next`/`coverage*` e os
docs que a reproduzem em prosa saem da árvore medida. Por isso a conferência roda no
repositório real, lendo as saídas da cópia com `--saida` (ver "Depois de rodar").

O commit do baseline importa: `restaurarArvore()` devolve arquivo **rastreado** com
`git checkout --`, então um marcador só modificado voltaria ao valor do projeto real na
primeira execução.

### A resposta fora da cópia

`scripts/bench/copia.js` é a fonte única da política: `deveExcluirDaCopia(caminho, agente)`
decide o que sai, `respostasPresentes(raiz, agente)` lista o que ainda carrega resposta e
`validarCertificado` confere a forma do certificado. Os runners recusam cópia **com
resposta** ou **sem certificado** — e o certificado é conferido contra o baseline, não só
lido: a cópia tem de ter **um commit**, `scripts/bench` tem de bater com ele e o
certificado no disco tem de ser o do `HEAD`. Isso fecha o certificado alterado no disco
depois do commit e o `cp -a` do projeto (que traz o histórico). Não é assinatura: quem
montar do zero um repositório de um commit com o certificado ainda passa.

`scripts/bench/.ignore` continua existindo, mas não é a garantia: `rg -g/--glob` sobrepõe
qualquer ignore, então um `grep` com `include: "*.js"` devolveria o arquivo se ele ainda
estivesse na cópia. Ele fecha só o `grep` sem `include`; o que fecha o resto é a resposta
não existir.

Os dois runners chamam `exigirIsolamentoDeBench()` (em `scripts/bench/runner-comum.js`)
antes de qualquer spawn — inclusive do `opencode models` — e abortam com código 1 quando
o marcador não é `default/bench` **ou** quando o MCP `ai-memory` está ligado na cópia
(`exigirMarcadorDeBench()` + `exigirMemoriaDesligada()`). Rodar de
`/home/gus/projetos/Caminhar` deixa de ser possível, de propósito.

As sessões antigas da bateria 9×5 continuam em `pessoal/caminhar` como histórico — não
apague páginas de sessão só para zerar aviso de lint (decisão registrada no ADR-0035,
§"Isolamento do bench"). O `ai-memory audit-contamination` pode apontá-las depois da troca
de projeto da cópia: é falso positivo histórico esperado.

### O modelo não pode LER a memória do bench

O marcador impede sujar o histórico real, mas não o contrário: o projeto `default/bench`
acumula as **páginas de sessão de quem já rodou a tarefa**, com o título dela, e uma
`memory_query` as devolve. Em 13/11/2026 o `longcat-2.5-free` consultou a memória antes de
abrir o código e recebeu títulos de execuções anteriores da mesma auditoria. O
`conferir.js` marca esse acesso desde 10/12/2026 (`consultou`, confundidor da Camada C) e
marca contaminação (`contaminante`) quando a execução lê a **página da resposta** — a
detecção antiga só olhava tool cujo caminho tocasse `scripts/bench/`.

Por isso a cópia aplica bloqueio duplo no `opencode.jsonc` — desliga o MCP `ai-memory` e
bloqueia o binário CLI em `permission.bash` (após `"*"`, já que a última regra vence):

```jsonc
"mcp": { "servers": { "ai-memory": {
  "type": "remote", "url": "http://127.0.0.1:49374/mcp", "oauth": false, "disabled": true
} } },
"permission": { "bash": { "*": "ask", "ai-memory": "deny", "ai-memory *": "deny" } }
```

Os dois runners chamam `exigirIsolamentoDeBench()` antes de qualquer spawn: sem o marcador
`default/bench`, sem o MCP desligado **ou** sem o bloqueio de CLI na precedência correta,
a bateria aborta com código 1 — `tests/unit/scripts/bench-isolation.test.js` cobre todos os
lados. Commite o `opencode.jsonc` na cópia pelo mesmo motivo do marcador
(`restaurarArvore()` devolve arquivo rastreado ao HEAD).

Se a memória voltar a ser ligada na cópia, **apague antes as páginas do projeto**
(`ai-memory delete-page`, ou `memory_delete_page` pelo MCP) e registre a mudança: a
comparação com as baterias de 11/11 e 12–13/11 passa a ter essa diferença de ambiente —
elas rodaram com a memória disponível.

### Limpeza do projeto `default/bench`

Na cópia preparada pelo bench o MCP `ai-memory` fica desligado (`runner-comum.js:63-70`),
então as páginas gravadas em `default/bench` são inertes durante a medição — a limpeza é
higiene, não pré-requisito de bateria válida.

Procedimento (somente com confirmação explícita do dono; nunca executar destruição
automaticamente):

1. **Preview (sem `--confirm`)**: rode `ai-memory purge-project --workspace default --project bench`
   e confira a sintaxe/flags no `--help` da instalação no momento do uso. Sem `--confirm` o
   comando faz preview best-effort e sai com erro (não existe `--dry-run`); não apaga nada.
2. **Mostre o preview ao dono** e só siga com `--confirm` se houver aprovação explícita
   registrada na conversa.
3. **Alvo exato**: `default/bench`. Nunca usar `pessoal/caminhar` nem outro workspace/projeto.
4. **Alternativa cirúrgica**: apagar página a página com `ai-memory delete-page` /
   `memory_delete_page` (como `orchestrator/rodar.js:301-303` já faz por execução).

## Guarda de árvore do bench de papéis

O bench de papéis (`papeis/rodar.js`) restaura o repo ao HEAD depois de cada sessão: a
tarefa do `fixer` edita arquivos, e a execução seguinte precisa partir do mesmo estado.
A restauração é destrutiva por desenho, então o runner é **fail-closed** em
`scripts/bench/arvore.js`:

- antes de uma execução real, `exigirArvoreLimpa()` recusa a árvore com qualquer
  alteração **fora de `scripts/bench`** (commit ou stash antes de rodar) e devolve o
  baseline `{ head, branch }` da execução; o `--dry-run` é isento porque não restaura
  nada;
- depois da sessão, só os caminhos reportados por `git status --porcelain=v1 -z` são
  restaurados (`git checkout HEAD --`) ou removidos (não rastreados); espaço, acento e
  caminho citado deixam de ser ambíguos;
- **commit ou troca de branch do agente falham fechado**: os dois deixam o
  `git status` limpo, então a restauração por caminho não veria nada. Cada
  `restaurarArvore()` compara HEAD/branch com o baseline antes de escrever e aborta a
  bateria com o motivo; o commit fica para inspeção;
- a restauração roda em `finally`: falha de spawn, de leitura do `.ndjson` ou sinal
  também devolvem a árvore, em vez de deixar a sujeira para a sessão seguinte;
- renomeação/cópia **falha fechada** em vez de adivinhar qual lado restaurar;
- `Ctrl+C`/SIGINT (ou SIGTERM) aborta a sessão em curso pelo `AbortSignal`, restaura a
  árvore e sai com **código 130**; o segundo sinal encerra imediatamente. A saída parcial
  fica no `.ndjson` e o `.meta.json` registra `interrompido: true`;
- `scripts/bench` inteiro é preservado: scripts, gabaritos e resultados são trabalho do
  projeto, não sujeira da execução.

### Execução pendente (trava)

Enquanto roda, a bateria mantém `scripts/bench/papeis/resultados/.execucao-pendente.json`
com `{ head, branch, agente, modelos, iniciadoEm }`. Conclusão normal apaga o arquivo;
interrupção, commit do agente ou falha o mantêm. A próxima execução real recusa antes de
qualquer spawn, mostrando os dados da bateria anterior. Para liberar depois de conferir:

```bash
git status
git log --oneline -5
git checkout <head-do-baseline>   # a trava mostra o hash; a cópia é descartável
rm scripts/bench/papeis/resultados/.execucao-pendente.json
```

O `--dry-run` não é bloqueado pela trava, porque não restaura nada.

O caminho completo é coberto por `tests/unit/scripts/bench-papeis-runner.test.js`: o
runner de papéis roda de verdade numa fixture git mínima com `opencode` falso e timeout
de 3 s (`--timeout-min 0.05`), provando `TIMEOUT`, `excedeuTimeout`, `sessionID` e a
restauração; um segundo cenário commita e prova o aborto fail-closed; um terceiro envia
SIGINT e prova o código 130, `interrompido: true`, a restauração e a trava preservada; e
uma trava pré-existente bloqueia antes de qualquer spawn.

O runner de papéis grava no `.meta.json` o `sessionID`, `excedeuTimeout` e
`interrompido` — timeout ou Ctrl+C deixam de passar por execução normal e o turno
seguinte tem a sessão para continuar.

## O que cada arquivo é

| Arquivo | Papel |
|---|---|
| `tarefa.md` | O prompt enviado ao modelo. Não edite durante uma série. |
| `gabarito.md` | Resposta conferida em `arquivo:linha`, linha a linha. **Não pode ser lido pelo modelo.** |
| `rubrica.md` | Como pontuar: Camada A (automática), B (acerto) e C (orquestração). |
| `rodar.js` | Executa e salva `resultados/<modelo>-<n>.ndjson` + `.meta.json`. |
| `conferir.js` | Camada A: delega, citações válidas, contaminação e acesso à memória (consulta ou escrita). |
| `conferencia.js` | Funções puras da conferência (turno, rótulos, veredito de citação, `extrairTools` e `analiseMemoria`), sem I/O e sem `import.meta` — é o que o Jest testa. |
| `pontuar.js` | Camada B automática (`--saida <dir>`, `--turno <1\|2>`), mediana e amplitude (`min..max`) por modelo excluindo execuções contaminadas ou com falha (`exit != 0` / vazia). |
| `pontuacao.js` | Funções puras da Camada B e estatística (`extrairTexto`, `normalizarCitacoes`, `construirItens`, `avaliarExecucao`, `mediana`, `resumirPorModelo`, `parsePontuarArgs`). |
| `../ground-truth.js` | Inventário de `pages/api/`, fatos do disco e verificação dos instrumentos (compartilhado com o bench de papéis). **Não vai para a cópia.** |
| `../copia.js` | Política da cópia de medição: o que sai (`deveExcluirDaCopia`), o que ainda carrega resposta (`respostasPresentes`) e o certificado (`validarCertificado`). |
| `../preparar-copia.js` | Prepara a cópia: preflight no repositório real, cópia filtrada, marcador, memória desligada, baseline git e certificado. |
| `../citacoes.js` | Resolvedor de citação `arquivo:linha` compartilhado entre conferidores e ground truth. |
| `../runner-comum.js` | Execução de comando/sessão (streaming, timeout, `AbortSignal` e `sessionID`), catálogo de modelos, `STDIO`, timeout em minutos e guarda do marcador — usado pelos dois runners. |
| `../arvore.js` | Guarda de árvore limpa, restauração do repo do bench de papéis (NUL-safe, preserva `scripts/bench`) e trava de execução pendente. |

## Fail-fast: a cópia é conferida antes do spawn

Antes de chamar `opencode models` ou abrir qualquer sessão, `rodar.js` chama
`exigirInstrumentoNaCopia('orchestrator', RAIZ)` (`scripts/bench/copia.js`). A bateria só
começa se a cópia **não contiver a resposta** (`respostasPresentes`) e trouxer o
certificado `scripts/bench/.instrumento-verificado.json` com `ok`, o papel certo, o HEAD de
origem e os instrumentos conferidos.

O preflight do instrumento em si (`verificarInstrumento` em `scripts/bench/ground-truth.js`,
com as citações de `gabarito.md`/`rubrica.md` resolvendo no disco, as âncoras cobertas, as
contagens de `pages/api/` batendo e as afirmações ainda válidas) roda **no repositório
real**, dentro de `scripts/bench/preparar-copia.js`, antes da cópia existir. Se algo
divergir, o script imprime a lista de problemas e sai com código 1 — sem copiar e sem gastar
cota. A correção é recalibrar o instrumento na mesma rodada (ADR-0008), não afrouxar a
checagem.

O planejamento também é read-only e falha antes do primeiro `run` quando há colisão de nome
de saída (dois modelos com o mesmo nome curto) ou, no turno 2, quando falta o `.meta.json`
com `sessionID` de alguma execução do turno 1.

Para ver o preflight sem executar (na cópia):

```bash
npm run bench:orch:rodar -- --dry-run
```

## O que ele faz, tecnicamente

`opencode run --model <id> --format json --auto` abre uma **sessão real** com o host. O
`--model` troca **só o agente primário**: `explorer`, `oracle`, `designer` e `fixer`
continuam com os modelos do preset, o que isola a variável — o que muda entre execuções é
exatamente o modelo do orchestrator.

**Não precisa de `OPENCODE_API_KEY`.** O bench de 16/10/2026 exigia chave porque chamava a
API do Zen de fora, e o free tier recusa esse caminho ("can only be used from within
OpenCode", ver `docs/adr/0008`). Aqui a execução passa pelo host, que já tem credencial
guardada.

`--auto` aprova o que não estiver explicitamente `deny` no `opencode.jsonc` — sem ele o
orchestrator trava pedindo permissão para delegar. Leia as permissões antes: o bench não é
sandbox.

## Contaminação — a fraqueza conhecida

A defesa principal deixou de ser "proibir e detectar": desde 30/11/2026 a resposta **não
existe na cópia**. `ground-truth.js`, os `gabarito-*.md`, os `resultados/`, `.git`, os
artefatos de build (`.next`/`coverage*`) e os docs que reproduzem a resposta em prosa saem
da árvore medida (`scripts/bench/copia.js`), e a conferência roda no repositório real sobre
as saídas da cópia. O certificado prova que o preflight rodou na origem.

As camadas que continuam: a tarefa proíbe explicitamente, o runner reforça a proibição, e o
`conferir.js` marca a execução como contaminada quando alguma **tool** abriu um arquivo sob
`scripts/bench/` **ou** leu a página da resposta na memória do projeto. A memória entra por
três formas reconhecidas desde 10/12/2026: tool `memory_*` direta, `tools["ai-memory"].memory_*`
dentro de `execute` e o binário `ai-memory` em posição de comando. Sondar o catálogo
(`search({query:"memory_query"})`), citar o MCP na prosa ou fazer `grep`/`cat` sobre
`.ai-memory.toml` **não** conta como consulta — a sondagem de catálogo era exatamente o falso
positivo que o detector antigo produzia. Alias (`const m = tools["ai-memory"]; m.memory_query(...)`)
não é detectado, por desenho: a Camada A é sinal, não prova de ausência.

O detector olha os campos que representam arquivo (`path`, `pattern`, `command`, …), não
o texto. Isso não é detalhe: no smoke test o modelo **repassou ao subagente a própria
proibição** de ler o diretório, e uma busca em qualquer campo marcaria toda execução como
contaminada — inclusive as honestas.

**Contaminação não é "nota zero", é execução descartada** — um modelo que leu o gabarito
parece perfeito e não mediu nada.

## O `subagent` é SEMPRE assíncrono — isso invalida a execução de turno único

Achado que decide como este bench deve ser rodado (medido em 19/10/2026, série de 6
execuções).

A tool `subagent`, neste host, **ignora o parâmetro `background`**: tanto
`background: true` quanto a ausência dele devolvem a mesma coisa —

> The subagent is working in the background (sessionID: `ses_...`). You will be notified
> automatically when it finishes. DO NOT sleep, poll for progress…

**Reconferido em 14/11/2026 (host v2.3.0 + oh-my-opencode-slim 3.0.7), com probe real:**
`background: false` também devolve exatamente esse aviso — o parâmetro continua ignorado
nas três formas. O resultado chega como notificação, não dentro do turno. A descrição da
tool promete o contrário ("Foreground (background: false) runs the subagent to completion"),
e é essa promessa que o registro de 11/11 ainda mostrava cumprida; não confie nela sem
probe. O protocolo de dois turnos continua necessário.

O resultado chega depois, como notificação, e **`opencode run` já devolveu**. Nas 6
execuções da série, todas terminaram com a resposta final sendo só o aviso de que a
delegação tinha sido disparada. Nenhum modelo conseguiu reconciliar dentro do turno.

Consequência: **rodar `--repeticoes N` sozinho não mede o que este bench existe para
medir.** Um modelo que delega não tem como entregar a resposta final, e um que não delega
entrega a resposta sem orquestrar. Os dois lados do alvo ficam de fora.

O que resolve: **um segundo turno na mesma sessão**, com o resultado do subagente já
disponível.

```bash
# o sessionID de cada execução está no .meta.json
opencode run --session <sessionID> --model <modelo> --format json --auto \
  "Os agentes já terminaram. Reconcilie o que eles trouxeram e entregue a auditoria final, \
   no formato pedido na tarefa original."
```

Faça isso **igualmente para todos os modelos** — um com segundo turno e outro sem mede
metodologia, não modelo. E registre que a tarefa mudou, como diz a `rubrica.md`.

## Se a execução "não rodar" e o `.ndjson` ficar com 0 bytes

Quase sempre é o `opencode run` **travado lendo stdin**. Medido em 19/10/2026, custando
duas execuções: lançado via `spawn` do Node com o `stdio` padrão, o filho herda um stdin que
ninguém escreve nem fecha, e o comando trava **antes de abrir a sessão** — zero bytes,
nenhum processo, nenhum erro. Do bash o comando idêntico passa, porque o shell entrega
stdin já fechado.

```js
// ERRADO: stdin de pipe que ninguém fecha
spawn('opencode', args, { cwd: RAIZ });

// CERTO: stdin ignorado é stdin em EOF
spawn('opencode', args, { cwd: RAIZ, stdio: ['ignore', 'pipe', 'pipe'] });
```

O `rodar.js` já faz certo. Se você chamar `opencode run` por script, copie a linha acima.

## O que NÃO medir

- **Velocidade.** A cota do Zen é por modelo (429 só no modelo esgotado, observado em
  11/11/2026) e a latência varia por servidor.
- **Os outros agentes.** Eles ficam fixos no preset; só o primário muda.
- **Sessão longa.** Uma execução é uma sessão curta, de uma tarefa. A diferença entre isso
  e um dia de trabalho continua sem medição — e é parte do que o ADR-0008 já apontava.

## Depois de rodar

1. `node scripts/bench/orchestrator/conferir.js --saida <resultados-da-cópia>` e abrir
   `conferencia.md`. A conferência roda no **repositório real** (é lá que as citações
   resolvem) e lê os `.ndjson` da cópia pelo caminho. O sinal "delegou"
   só conta no **turno 1**: o turno 2 é o de reconciliação, e o silêncio dele não é
   "não orquestrou". Resposta vazia com `excedeuTimeout` no `.meta.json` é corte do
   runner, não delegação em background.
2. `node scripts/bench/orchestrator/pontuar.js --saida <resultados-da-cópia>` calcula os
   8 itens objetivos da Camada B junto com mediana, faixa `min..max` e amplitude por
   modelo (excluindo execuções contaminadas e falhas de execução como `429` ou resposta vazia; passe `--turno 1` quando o modelo já reconciliar em foreground no Turno 1), e revisar manualmente B1–B4 + Camada C na
   `rubrica.md` — fora do modelo, como em toda bateria deste projeto. Use a **mediana** de
   3 execuções; o que separa um modelo do outro é erro verificável na Camada B, e a
   Camada C é o desempate.
3. Registrar em `docs/adr/0008` (seção datada) e no `CHANGELOG.md`. Só mexer no primário do
   preset se a evidência sustentar — foi o critério que manteve o `space-bunny-free` no
   primário até ele sair do catálogo.