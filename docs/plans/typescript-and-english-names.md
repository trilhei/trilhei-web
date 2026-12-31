# Plano: TypeScript e nomes em inglês

**Objetivo:** todo o código em TypeScript estrito e com nomes em inglês, com os dados gravados no formato novo, e sem nenhuma mudança no que o app faz.

**Especificação:** [12, parte 2](../specs/12-trilhei-web.md#ordem-do-typescript) (WEB-02 e WEB-05) e [14](../specs/14-engineering-rules.md) (COM-02)

**Situação:** aprovado em 30/12/2026. Tarefas feitas na máquina, à espera da verificação no GitHub

**Arquitetura:** a conversão vai da base para a tela, uma camada por vez. O formato gravado muda em uma tarefa só, depois de todas as telas terem tipos, para o compilador achar cada lugar que lê um campo.

## Bibliotecas novas

As três são usadas só no desenvolvimento. Nada é acrescentado ao que a pessoa baixa.

| Biblioteca | Versão testada | Por quê |
| ---------- | -------------- | ------- |
| `typescript` | 7.1.2 | Confere os tipos (decisão 62) |
| `@types/node` | A mesma versão principal do `.nvmrc` | Tipos do plugin de build e das configurações |
| `prettier` | 3.10.3 | Formata o código. Antes, metade dos arquivos usava um estilo, e metade usava outro |

O `oxfmt` 0.85 foi comparado no mesmo código: resultado idêntico e mais rápido (0,1 s contra 3 s), mas ele ainda não chegou à versão 1. Neste tamanho o tempo não faz diferença, então ficou o mais estável.

## Três pontos que mudaram o texto aprovado

Eles foram aprovados com este plano, e a especificação foi corrigida na tarefa 1.

1. **Os campos gravados mudam depois de as telas terem tipos, e não na etapa 2.** Uma tela sem tipos leria um campo renomeado como `undefined` e não mostraria nada, sem erro. O custo é mexer duas vezes nessas linhas (a decisão 70 previa uma). O ganho: até lá o arquivo exportado fica igual ao do app anterior, o que deixa cada PR fácil de comparar.
2. **São 18 imports proibidos, e não 15.** `tema/tema.js`, `sons/preferencia.js` e `pwa/atualizacao.js` também falam com o navegador ou com o armazenamento, e três componentes os importam. A lista começa com 18.
3. **`/resumo` vira `/summary`, e `/sobre` vira `/about`.** O endereço é novo, então não há link guardado para quebrar.

## Regras de todas as tarefas

- Tipos e nomes vão em commits separados. Regras, textos da tela e visual não mudam.
- Em um teste, só mudam nomes, imports e campos gravados. O caso e o resultado esperado ficam. A quantidade de testes nunca diminui.
- Um erro antigo achado no caminho é anotado e vira um PR próprio.
- A leitura passa sempre por `normalize`, que recebe `unknown`.
- `any` é recusado pelo lint. Uma exceção precisa do motivo ao lado.
- Ids nunca mudam: tarefas, cartões, assuntos, trilhas, conceitos, o prefixo `step-` e o foco `review`.
- O conteúdo de estudo não muda: só os nomes dos campos em volta dele.
- Os comentários do código ficam em português (decisão 77).
- Durante a tarefa, rodam os testes dela, os tipos e o lint. No fim de cada entrega, roda tudo.

## Nomes

### Áreas e arquivos

| Antes | Agora |
| ----- | ----- |
| `metas/`, `focos/`, `sons/`, `tema/` | `goals/`, `focuses/`, `sounds/`, `theme/` |
| `lib/datas`, `hooks/useAgora`, `hooks/useOutraAba` | `lib/dates`, `hooks/useNow`, `hooks/useOtherTab` |
| `tasks/`: `hoje`, `planejar`, `prazo`, `repeticao`, `revisao` | `today`, `planning`, `dueDate`, `repetition`, `review` |
| `metas/`: `ligacao`, `lista`, `ritmo`, `calendario` | `taskLink`, `stepList`, `pace`, `calendar` |
| `focos/`: `focos`, `resumo`, `revisao` | `focuses`, `summary`, `reviewFocus` |
| `pomodoro/`: `alertas`, `avisos`, `mensagens`, `contextos` | `alerts`, `notices`, `messages`, `contexts` |
| `cards/`: `andamento`, `catalogo`, `importar`, `nivel`, `progresso`, `respostas`, `revisao`, `sessao`, `trilhas`, `prontos/` | `sessionProgress`, `catalog`, `import`, `level`, `progress`, `answers`, `schedule`, `session`, `paths`, `ready/` |
| `sons/`: `preferencia`, `ruido`, `tocador` | `preference`, `noise`, `player` |
| `backup/aviso`, `pwa/atualizacao`, `tema/tema` | `backup/importEvent`, `pwa/update`, `theme/theme` |
| `DesfazerProvider`, `MetasProvider`, `SomProvider`, `TemaProvider` | `UndoProvider`, `GoalsProvider`, `SoundProvider`, `ThemeProvider` |

Um componente leva o nome do que ele mostra, tirado do [glossário](../specs/14-engineering-rules.md#glossário): `CartaoDaMeta` vira `GoalCard`, e `InicioDaRevisao` vira `ReviewStart`.

### Verbos

| Antes | Agora | Antes | Agora |
| ----- | --- | ----- | --- |
| `carregar` | `load` | `criar` | `create` |
| `salvar` | `save` | `juntar` | `merge` |
| `guardar` (cópia) | `saveBackup` | `acrescentar` | `add` |
| `normalizar` | `normalize` | `registrar` | `record` |
| `montar` | `build` | `situacao` | `status` |

### Formato gravado

`At` é um momento. `Date` é um dia, como `2026-12-30`.

| O quê | Chave no aparelho | Campos que mudam |
| ---- | ----------------- | ------------------ |
| Tarefas | `tasks`, `tasks_backup` | `iscompleted` → `completed` |
| Focos | `focos` → `focusSessions` | `em` → `at`, `minutos` → `minutes` |
| Metas | `metas` → `goals`, `goals_backup` | `nome` → `name`, `periodo` → `period`, `fimDoPeriodo` → `endDate`, `ritmo { porDia, dias }` → `pace { perDay, days }`, `pausada` → `paused`, `criadaEm` → `createdAt`, `concluidaEm` → `completedAt`, `ultimoDia` → `lastDate`, `trilhaId` → `pathId`, `modulos` → `modules` |
| Etapas da meta | Dentro da meta | `etapas` → `steps`, `titulo` → `title`, `feitaEm` → `doneDate`, `conceitoId` → `conceptId` |
| Cartões | `cartoes` → `cards`, `cards_backup` | `assunto` → `topic`, `tema` → `theme`, `nivel` → `level`, `tipo` → `type`, `pergunta` → `question`, `dica` → `hint`, `resposta` → `answer`, `fonte { titulo, url }` → `source { title, url }`, `alternativas` → `options` |
| Alternativas do cartão | Dentro do cartão | `texto` → `text`, `certa` → `correct`, `motivo` → `reason`, `afirmacao` → `statement` |
| Revisões | `revisoes` → `cardReviews`, `cardReviews_backup` | `passo` → `stage`, `proxima` → `dueDate`, `ultima` → `lastDate`, `vezes` → `reviews`, `erros` → `misses` |
| Respostas | `respostas` → `reviewAnswers` | `cartao` → `cardId`, `em` → `at`, `certo` → `correct`, `formato` → `format`, `dias` → `days` |
| Preferências da revisão | `revisao_preferencias` → `reviewPreferences` | `nivel` → `level`, `formato` → `format`, `quantidade` → `count`, `tempo` → `timed`, `escondidos` → `hidden`, `niveis` → `levels` |
| Timer | `pomodoro` | `ativa` → `active`, `porTarefa` → `byTask`, `periodo` → `period`, `rodando` → `running`, `fimEm` → `endsAt`, `restanteMs` → `remainingMs`, `focosConcluidos` → `completedFocuses`, `minutos` → `minutes` |
| Som | `som` → `sound` | `tipo` → `type` |
| Tema de cores | `tema` → `theme` | Só o valor |

| Valor | Antes | Agora |
| ----- | ----- | --- |
| Prioridade | `alta`, `media`, `baixa` | `high`, `medium`, `low` |
| Repetição | `diaria`, `uteis`, `semanal`, `mensal` | `daily`, `weekdays`, `weekly`, `monthly` |
| Período da meta | `semana`, `mes`, `ano` | `week`, `month`, `year` |
| Nível | `iniciante`, `intermediario`, `avancado` | `beginner`, `intermediate`, `advanced` |
| Formato da revisão | `flashcards`, `alternativas`, `verdadeiro-falso` | `flashcards`, `multiple-choice`, `true-false` |
| Tipo do cartão | `alternativas`, `aberta` | `options`, `open` |
| Período do timer | `foco`, `pausaCurta`, `pausaLonga` | `focus`, `shortBreak`, `longBreak` |
| Ruído | `nenhum`, `rosa`, `branco`, `marrom` | `none`, `pink`, `white`, `brown` |
| Tema de cores | `padrao`, `claro`, `escuro`, `dracula` | `default`, `light`, `dark`, `dracula` |

O arquivo de cópia passa a ser `{ app: 'trilhei', version: 2, exportedAt, tasks, focusSessions, goals, cards, cardReviews, reviewAnswers, reviewPreferences }`.

## Tarefas

Cada linha é um PR, em uma branch criada a partir da anterior. Os merges seguem a mesma ordem.

| Tarefa | Branch | Etapa da especificação |
| ------ | ------ | ---------------------- |
| 1. Verificação e base | `build/typescript-setup` | 1 |
| 2. Arquivos de exemplo do app anterior | `test/previous-app-samples` | Antes da 2 |
| 3. Regras de tarefas, metas, pomodoro e focos | `refactor/typed-task-rules` | 2 |
| 4. Regras de cartões, cópia, sons, tema e pwa | `refactor/typed-card-rules` | 2 |
| 5. Estado | `refactor/typed-state` | 3 |
| 6. Componentes | `refactor/typed-components` | 4 |
| 7. Páginas e rotas | `refactor/typed-pages` | 5 |
| 8. Formato gravado em inglês | `feat/english-data-format` | 2, movida |
| 9. Testes e ferramentas | `test/typed-tests` | 6 |
| 10. Camadas limpas | `refactor/clean-layers` | 7 |

### Tarefa 1: verificação e base

**Arquivos:** `tsconfig.json` (no lugar do `jsconfig.json`), `.prettierrc`, `.prettierignore`, `.git-blame-ignore-revs`, `.oxlintrc.json`, `package.json`, `ci.yml`, `src/lib/`, `src/hooks/`, `tests/unit/config/layers.test.ts`

- [x] Corrigir a especificação 12 com os três pontos acima e acrescentar os nomes deste plano ao glossário da 14
- [x] Prettier com `semi: false`, `singleQuote: true` e `printWidth: 120`. Um commit só com a formatação, listado em `.git-blame-ignore-revs`. JSON e Markdown ficam de fora
- [x] `tsconfig.json` com `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noEmit`, `allowJs` e `checkJs: false`, para as duas linguagens conviverem
- [x] Scripts `types` e `format:check`, e os jobs `Types` e `Format`
- [x] Lint: `typescript/no-explicit-any` e `no-empty` como erro, e `max-lines` de 250 como aviso em `src/`
- [x] Teste das camadas. *Dado* os imports de `src/`, *quando* um arquivo importa uma camada proibida, *então* ele falha com os nomes dos dois arquivos. Um segundo caso falha quando a lista tem uma exceção que não existe mais, para ela só diminuir
- [x] Converter `lib` e `hooks`. `arrayMove<T>(list: readonly T[], from: number, to: number): T[]` continua devolvendo uma cópia quando o índice não existe
- [x] Provar a verificação: um tipo errado e um import de armazenamento em um componente, os dois em uma cópia descartável, precisam falhar
- [ ] Depois do merge, `Types` e `Format` passam a ser obrigatórios na proteção da `main`

### Tarefa 2: arquivos de exemplo do app anterior

**Arquivos:** `tests/fixtures/`

- [x] Usar o app no ar, em um navegador limpo, com dados inventados que cobrem todos os tipos: tarefas concluídas, repetidas e de estudo, com e sem etapas; metas abertas, pausadas e concluídas, com e sem ritmo e trilha; cartões próprios; revisões nos seis passos; respostas nos três formatos
- [x] Exportar e salvar como `backup-v1-full.json`. Dele, salvar `backup-v1-tasks-only.json`, como uma cópia antiga sem metas nem cartões
- [x] Salvar um arquivo em cada formato de cartões aceito: `cards-v1.json` e `cards-study-page.json`
- [x] Teste: cada arquivo é aceito, com a quantidade exata de itens. Este teste não muda na tarefa 8

### Tarefas 3 e 4: regras

**Arquivos:** os arquivos sem React de cada área, e o tipo de cada formato gravado no `model` dela

- [x] Primeiro os tipos, ainda com os campos em português: `Task`, `Goal`, `Pace`, `FocusSession`, `TimerState`, `Timers`, `Card`, `CardReview`, `ReviewAnswer`, `ReviewPreferences`, `Backup`
- [x] As listas de valores dão os tipos, com `as const`, para a lista e o tipo não discordarem
- [x] O armazenamento chega por parâmetro como `Pick<Storage, 'getItem' | 'setItem'>`
- [x] Renomear arquivos e funções. O build falha se um import ficar para trás
- [x] A cópia exportada no fim é igual à do app anterior, byte por byte, com a mesma data

### Tarefa 5: estado

**Arquivos:** providers, contextos e hooks de cada área

- [x] Ações de `tasksReducer` e `goalsReducer` como uma união por `type`, com uma conferência de que todos os casos são tratados
- [x] Ações das metas em inglês: `criar` vira `create`, e `trocarRitmo` vira `setPace`
- [x] Um hook usado fora do provider dele continua falhando com uma mensagem

### Tarefa 6: componentes

- [x] Um par de commits por grupo: `goals/`, `review/` e os outros
- [x] Props em um `type` ao lado do componente
- [ ] Imagens das telas, antes e depois, são iguais

### Tarefa 7: páginas e rotas

- [x] `/summary` e `/about`, nas rotas, nos links e nos testes
- [x] Daqui em diante, `src/` não tem JavaScript, e `allowJs` serve só aos testes

### Tarefa 8: formato gravado em inglês

**Arquivos:** os tipos, `src/backup/legacy.ts`, `src/cards/ready/*.json`, `src/cards/paths.json`, `public/theme.js`, `public/example-cards.json`, `src/index.css`

**Funções novas:** `convertLegacyBackup(raw: unknown): unknown` e `convertLegacyCards(raw: unknown): unknown`. Elas só trocam nomes e valores, antes do `normalize`, e são o único lugar que conhece os antigos

- [x] WEB-02.7. *Dado* o `backup-v1-full.json`, *quando* ele é convertido, *então* todos os itens, ids, datas e textos estão lá, comparados com uma lista escrita à mão
- [x] *Dado* o `backup-v1-tasks-only.json`, *quando* ele é importado com "Replace", *então* as metas e os cartões do aparelho ficam
- [x] *Dado* um campo ou um valor que o conversor não conhece, *quando* ele converte, *então* mantém o campo, e o `normalize` decide
- [x] *Dado* um arquivo com `version: 3`, *quando* ele é aberto, *então* a mensagem diz que é de uma versão mais nova
- [x] Os dois formatos antigos de cartões são aceitos, e o novo, com `cards`
- [x] Trocar os tipos. O compilador lista os lugares a corrigir
- [x] Converter os 665 cartões prontos com um script e comparar: os mesmos ids, a mesma ordem e os mesmos textos
- [x] Exportar, importar e exportar de novo gera o mesmo arquivo, fora a data
- [x] Atualizar a tabela de formatos em `docs/architecture.md`

O endereço de teste só tem dados de exemplo, então nenhum aparelho em uso precisa de conversão.

### Tarefa 9: testes e ferramentas

- [x] Converter por pasta: utilitários, unitários, integração, navegador e, depois, as configurações
- [x] WEB-02.6: um teste falha se houver um arquivo JavaScript fora `public/theme.js`, `pwa/sw.js` e `postcss.config.js`
- [x] WEB-02.8: um teste falha se um nome antigo das tabelas acima aparecer fora do `legacy.ts`, das mensagens e dos arquivos de exemplo
- [x] `allowJs` sai do `tsconfig.json`

### Tarefa 10: camadas limpas

- [x] 13 imports em telas: um hook de cada área entrega o que a tela lia do armazenamento
- [x] 2 imports em regras: as funções `normalize` dos cartões saem do `storage` e vão para `model` e `schedule`
- [x] 3 imports achados neste plano: as regras de `theme` e `sounds` ficam separadas do armazenamento, e um hook entrega a versão nova
- [x] A lista termina só com o `UndoProvider`
- [x] Todos os testes de navegador passam, sem mudança

## Casos fáceis de esquecer

| Caso | Esperado | Tarefa |
| ---- | -------- | ------ |
| Um texto gravado que não é JSON | Vai para a chave de cópia, e o app abre vazio | 3 e 4 |
| Outra aba grava enquanto esta está aberta | O mesmo resultado do app anterior | 5 |
| Arquivo antigo com uma prioridade desconhecida | `medium`, o mesmo padrão do app anterior | 8 |
| Um cartão com id parecido com uma palavra das tabelas, como `media` | O id não muda | 8 |
| A cor é aplicada antes da primeira pintura | Sem piscar, com a chave e os valores novos | 8 |

## Conferência no fim

| O quê | Como |
| ----- | ---- |
| Comportamento | Pelo menos os 998 testes e os 187 de navegador do começo, com os mesmos casos |
| Dados | O arquivo do app anterior, convertido, é igual ao que o Trilhei exporta |
| Tela | As mesmas 16 telas, em celular e computador, iguais às do app anterior |
| Peso | Pacote principal de até 180 KB comprimidos. No começo: 174,94 KB |
| Não testado aqui | O iPhone, que depende do GitHub, e um Android de verdade |

## Testado antes de escrever

Em uma cópia descartável, em 30/12/2026:

- O modo estrito mostrava 1.657 erros, e 1.379 eram só parâmetros sem tipo
- TypeScript e JavaScript funcionaram juntos: tipos, testes e build rodaram, e o pacote manteve o tamanho
- Um tipo errado, posto de propósito, fez o `tsc` falhar
- Um rascunho de `arrayMove` que esquecia a conferência do índice foi pego pelos testes que já existiam
