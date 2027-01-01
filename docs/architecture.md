# Arquitetura

App de uma página, sem servidor. As regras ficam em funções puras, e os componentes só mostram e disparam ações.

Os textos usam as palavras em português do [glossário](specs/14-engineering-rules.md#glossário), que diz o nome de cada uma no código.

## Mapa do código

| Pasta | Responsabilidade |
| ----- | ---------------- |
| `src/tasks/` | Tarefas: `model.ts` (formato e `normalizeTask()`), `tasksReducer.ts` (todas as mudanças), `TasksContext.tsx` (`useTasks`), `today.ts`, `planning.ts` (mover entre Today e Later), `dueDate.ts`, `repetition.ts`, `review.ts` (quando rever uma tarefa de estudo), `storage.ts`, `UndoProvider.tsx` (aviso com Undo e a pergunta da revisão) |
| `src/pomodoro/` | Timer: `pomodoro.ts` (um timer), `timers.ts` (um por tarefa), `PomodoroProvider.tsx`, `alerts.ts` (som, notificação, vibração), `notices.ts` (textos da notificação e da situação), `messages.ts` (linha do foco e da pausa) |
| `src/sounds/` | Ruído de fundo: `noise.ts` (gera as amostras), `focusSound.ts` (opções e volume), `preference.ts` (grava a escolha), `player.ts` (liga e desliga o áudio do navegador), `SoundProvider.tsx` (decide quando tocar) |
| `src/theme/` | Cores do app: `colorThemes.ts` (lista), `theme.ts` (grava e aplica a escolha), `ThemeProvider.tsx` (aplica em `data-theme`). `public/theme.js` faz o mesmo antes da primeira pintura, para a tela não piscar |
| `src/language/` | Idioma da tela: `en/` e `pt/` (textos, um arquivo por área), `languages.ts` (lista e escolha pelo aparelho), `storage.ts` (grava a escolha e baixa os textos), `LanguageProvider.tsx` e `useLanguage()`, com os textos em `t`. `main.tsx` baixa os textos do idioma em uso antes da primeira tela |
| `src/focuses/` | Histórico de focos, `useFocuses.ts` (entrega o histórico às telas), contas do resumo da semana e `reviewFocus.ts` (o item fixo que recebe os focos da revisão) |
| `src/cards/` | Revisão: `ready/` (um JSON por assunto), `catalog.ts` (nomes e carga), `model.ts` (formato), `schedule.ts` (intervalos), `level.ts` (nível atual por assunto), `paths.json` e `paths.ts` (ordem sugerida entre temas e situação de cada um), `session.ts` (filtrar e montar), `question.ts` (a frase do "True or false" em forma de pergunta), `difference.ts` (o que muda da frase falsa para a verdadeira), `progress.ts` (números por tema ou assunto), `useDailyCards.ts` (conta da linha em Today), `useSavedReviews.ts` (revisões gravadas, com o que outra aba ou uma cópia importada mudou), `sessionProgress.ts` (fila da sessão), `useCountdown.ts` (tempo por questão), `import.ts` (lê o arquivo da pessoa), `storage.ts`, `useReviews.ts`, `usePreferences.ts` e `useOwnCards.ts` (entregam às telas o que está gravado), `introduction.json` (explicação breve de cada assunto e tema) |
| `src/exercises/` | Completar o que falta: `ready/` (um JSON por assunto, com o id do assunto no nome), `catalog.ts` (carga), `model.ts` (formato, comparação da resposta, peças ou digitação, e sessão), `useExercises.ts` e `useDailyExercises.ts` (conta da linha em Today). Datas, respostas e fila são as de `src/cards/` |
| `src/goals/` | Metas: `model.ts` (formato), `stepList.ts` (lê a lista colada), `goalsReducer.ts` (todas as mudanças), `pace.ts` (etapas do dia e previsão), `taskLink.ts` (etapa e tarefa), `calendar.ts` (dias do mês), `storage.ts`, `GoalsProvider.tsx` e `goalsContext.ts` (`useGoals`) |
| `src/backup/` | Monta e lê o arquivo de cópia, `useBackup.ts` (exporta e importa na tela), converte os arquivos do app anterior (`legacy.ts`) e avisa a tela quando uma cópia é importada (`importEvent.ts`) |
| `src/pwa/` e `pwa/` | `update.ts` (registra o service worker e procura versão nova quando o app volta para a frente), e geração do `sw.js` no build |
| `src/lib/` | Datas nos dois idiomas, `arrayMove`, `isOneOf`, `FileError` (erro de arquivo com um código, para a tela escolher a frase) e o tipo do armazenamento (`textStorage.ts`) |
| `src/hooks/` | `useNow` (relógio da tela), `useOtherTab` (evento `storage`) e `useLoad` (baixa um pedaço do conteúdo, com nova tentativa) |
| `src/components/`, `src/pages/` | Interface. As cores estão em `tailwind.config.ts`, e os estilos repetidos, em `sheet.ts`, `menuItem.ts` e `Button.tsx` (`variant`). As rotas estão em `src/router.tsx` |

Ordem dos providers, em `src/AppProviders.tsx`: `LanguageProvider`, em `src/main.tsx` → `ThemeProvider` → `TasksProvider` → `GoalsProvider` → `PomodoroProvider` → `SoundProvider` → `UndoProvider`. Os testes usam a mesma montagem por `tests/helpers/renderApp.tsx`, e um componente sozinho usa o `render` de `tests/helpers/render.tsx`, que põe os textos em volta.

Uma tela nunca lê o localStorage direto: um hook da área faz isso. `tests/unit/config/layers.test.ts` confere quem pode importar o quê, e tem uma exceção, `UndoProvider`, que precisa de um diálogo.

Um texto da tela vem de `src/language/`. `tests/unit/config/looseTexts.test.ts` acusa o que for escrito direto no código.

`TestSiteNotice.tsx` só aparece quando o build recebe `VITE_TEST_SITE=true`. O aviso e o cabeçalho `X-Robots-Tag: noindex` do `vercel.json` saem junto com o endereço de teste, na parte 4 da [especificação 12](specs/12-trilhei-web.md).

## Dados no localStorage

| Chave | Conteúdo |
| ----- | -------- |
| `tasks` | Lista de tarefas, na ordem da tela |
| `tasks_backup` | Texto original de `tasks` quando estava corrompido, ou a lista anterior a um "Replace" |
| `pomodoro` | `{ active, byTask }`: a tarefa do painel e o timer de cada uma |
| `focusSessions` | Um registro por foco contado: `{ id, taskId, title, at, minutes }`, por 12 meses. Sem `minutes`, vale 25. O foco feito na revisão tem `taskId` igual a `review`, também usado em `pomodoro` |
| `sound` | `{ type, volume }`: `none`, `pink`, `white` ou `brown`, e volume de 0 a 100. Fica fora da cópia exportada |
| `goals` | Lista de metas, no formato abaixo |
| `goals_backup` | Texto original de `goals` quando estava corrompido, ou as metas anteriores a um "Replace" |
| `theme` | Texto com o tema de cores: `default`, `light`, `dark` ou `dracula`. Fica fora da cópia exportada |
| `language` | Idioma da tela: `en` ou `pt`. Só é gravado quando a pessoa escolhe no menu. Fica fora da cópia exportada |
| `cardReviews` | `{ [id do cartão ou do exercício]: { stage, dueDate, lastDate, reviews, misses } }`. `stage` é a posição em 1, 3, 7, 15, 30 e 60 dias, e as datas são `AAAA-MM-DD` |
| `reviewAnswers` | Um registro por resposta que mudou a data de um cartão: `{ cardId, at, correct, format, days, ms }`, por 12 meses. `days` conta desde `lastDate` e é nulo no cartão novo, e `ms` é o tempo até responder ou virar o cartão. Treino e tempo esgotado ficam de fora. Um exercício usa o formato `fill-blank`, e o texto digitado não é guardado. Corrompida, abre vazia |
| `reviewPreferences` | `{ level, format, count, timed, hidden, levels }`: últimas escolhas, assuntos escondidos e níveis trocados pela pessoa |
| `cardReviews_backup` | Texto original de `cardReviews` quando estava corrompido |
| `cards` | Só os cartões importados pela pessoa, no formato abaixo |
| `cards_backup` | Texto original de `cards` quando estava corrompido |

O texto dos cartões prontos não vai para o localStorage nem para a cópia. Por isso uma correção publicada chega a todos sem mexer no progresso, e o `id` de um cartão pronto nunca muda.

### Tarefa

`normalizeTask()` roda em toda leitura (abertura, outra aba e importação) e preenche o que faltar.

| Campo | Valor | Padrão |
| ----- | ----- | ------ |
| `id` | texto | UUID novo |
| `title`, `description` | texto | vazio |
| `completed` | verdadeiro ou falso | falso |
| `createdAt` | data e hora ISO | agora |
| `completedAt` | data e hora ISO, ou nulo | nulo |
| `priority` | `high`, `medium` ou `low` | `medium` |
| `subtasks` | lista de `{ id, title, done }` | vazia |
| `pomodorosEstimated` | inteiro de 1 a 20 | 1 |
| `pomodorosDone` | inteiro a partir de 0 | 0 |
| `focusMinutes` | duração do foco: 5, 10, 20, 25 ou 30 | 25 |
| `todaySince` | dia `AAAA-MM-DD` em que entrou em Today, ou nulo | nulo |
| `dueDate` | dia `AAAA-MM-DD`, ou nulo | nulo |
| `repeat` | `daily`, `weekdays`, `weekly`, `monthly` ou nulo | nulo |
| `repeatDay` | dia do mês, só na repetição mensal | dia do prazo |
| `repeatWeekday` | dia da semana, de 0 (domingo) a 6, só na semanal | dia do prazo |
| `nextId` | id da próxima tarefa criada pela repetição | nulo |
| `stepId` | id da etapa de uma meta que criou a tarefa | nulo |
| `study` | tarefa de estudo: verdadeiro ou falso | falso |
| `reviewDays` | intervalo que criou esta revisão: 1, 3, 7, 15, 30, 60 ou nulo | nulo |

### Meta

`normalizeGoals()` roda em toda leitura. Uma meta sem id ou sem nome é descartada, e o campo inválido vira o padrão.

| Campo | Valor | Padrão |
| ----- | ----- | ------ |
| `id`, `name` | texto | não há |
| `period` | `week`, `month` ou `year` | `month` |
| `endDate` | dia `AAAA-MM-DD` | fim do período em que foi criada |
| `pace` | `{ perDay, days }`: de 1 a 3 etapas, e os dias da semana, de 0 (domingo) a 6 | nulo |
| `paused` | verdadeiro ou falso | falso |
| `createdAt`, `completedAt` | data e hora ISO. A segunda pode ser nula | nulo na segunda |
| `lastDate` | último dia `AAAA-MM-DD` em que o ritmo colocou etapas em Today | nulo |
| `pathId` | id da trilha que criou a meta | nulo |
| `modules` | lista de `{ id, name, steps: [{ id, title, doneDate, conceptId }] }`. `doneDate` é o dia, ou nulo. `conceptId` é o conceito da trilha, ou nulo. O nome vazio indica etapas sem módulo | vazia |

### Cartão

Os prontos ficam em um arquivo por assunto em `src/cards/ready/`, com um cartão por linha. Os da pessoa usam o mesmo formato, na chave `cards`. Neles, o assunto novo é o próprio nome, e as alternativas podem ser duas ou mais. `tests/unit/cards/ready.test.ts` confere o formato de todos.

| Campo | Valor |
| ----- | ----- |
| `id` | texto único, que nunca muda depois de publicado |
| `topic`, `theme` | id do assunto em `catalog.ts` e nome do tema. Um cartão antigo pode guardar o nome do assunto em português: as telas o juntam ao assunto do app, sem mudar o que está gravado |
| `level` | `beginner`, `intermediate`, `advanced` ou nulo |
| `type` | `options` ou `open` |
| `question` | texto. Trechos entre crases aparecem como código |
| `options` | quatro `{ text, correct, reason, statement }`, com uma certa. Vazia na pergunta aberta |
| `options[].statement` | frase completa para "True or false", ou vazia, que é o padrão dos cartões antigos. Nos prontos, a certa e uma das erradas têm a delas. Sem uma verdadeira e uma falsa, o cartão fica fora desse formato |
| `hint` | texto mostrado só em "Flashcards", ou vazio |
| `answer` | texto, só na pergunta aberta |
| `source` | `{ title, url }` |

### Exercício

Fica em `src/exercises/ready/`, com um exercício por linha, e nunca é gravado no aparelho. Os campos estão na [especificação 15](specs/15-fill-in-the-blank.md#dados). `normalizeExercise()` recusa um incompleto, e `tests/unit/exercises/ready.test.ts` falha se algum for recusado. `before` e `after` levam o espaço que os separa da parte que falta. Para acrescentar um assunto, basta criar o arquivo com o id dele.

### Arquivo de cópia

`{ app: 'trilhei', version: 2, exportedAt, tasks, focusSessions, goals, cards, cardReviews, reviewAnswers, reviewPreferences }`. Um arquivo sem uma das listas mantém o que está no aparelho.

Os arquivos do app anterior tinham nomes e valores em português. `src/backup/legacy.ts` os converte antes do `normalize`, e é o único lugar que conhece os nomes antigos. Ele também lê os dois formatos antigos de cartões: o do app anterior e o da página de estudos.

## Armadilhas conhecidas

- **Etapa e tarefa:** enquanto a tarefa da etapa existe, ela diz se a etapa foi feita, e `followTasks()` copia para a meta. Mude a etapa por `markStep` do `useGoals`, que escolhe o lado certo. A tarefa usa o id `step-<id da etapa>`, para duas abas não a duplicarem.
- **Etapa do dia uma vez só:** `lastDate` impede que uma etapa levada para Later volte no mesmo dia. Trocar o ritmo o zera, para a mudança valer na hora.
- **Cartões fora do pacote principal:** `catalog.ts` usa importação dinâmica, e a lista de tarefas abre sem baixá-los. A exceção é o dia com revisão vencida: `useDailyCards` os baixa depois que a lista já abriu (decisão 47). Um `import` direto de `ready/` em qualquer tela desfaz isso. O service worker guarda todos em segundo plano, para a revisão abrir sem internet.
- **Telas da revisão sob demanda:** `ReviewPage`, `PathPage` e `CardsPage` abrem por `PageOnDemand`, em `src/router.tsx`, e ficam fora do pacote principal. São baixadas quando a pessoa entra nelas, e o service worker as guarda em segundo plano. Um `import` direto de uma delas as devolve ao pacote principal. Se a tela não chega, um aviso aparece com a navegação, e "Try again" só recarrega se o servidor responder. Nos testes, `renderApp` já as traz baixadas.
- **Cópia importada:** o navegador só avisa as outras abas quando os dados mudam. Uma tela que guarda no estado o que leu da revisão precisa de `onImported()`, de `src/backup/importEvent.ts`, para não mostrar o que havia antes.
- **Texto do cartão nunca vira HTML:** `TextWithCode.tsx` separa os trechos entre crases e devolve elementos do React.
- **Dias e horas:** "que dia é hoje" vem de `localDay()`, no fuso do aparelho. Fatiar um texto ISO dá o dia em UTC e erra à noite no Brasil. Contas entre dias usam `msOfDay()` e `dayOf()`.
- **Posição ao arrastar:** cada seção mostra só parte da lista, e outra aba pode mudá-la no meio do arraste. Por isso `planTask` recebe os ids das vizinhas, nunca índices.
- **Altura da descrição:** em `TaskDescription.tsx`, uma cópia invisível do texto fica atrás do campo e define a altura. As duas precisam das mesmas classes de texto (`TEXT`), senão a altura sai errada.
- **Arraste entre seções:** a tarefa só muda de lista ao soltar. Movê-la antes disso remonta o card e desalinha o arraste do dnd-kit. O cálculo do destino fica em `src/components/drag.ts`.
- **Foco contado uma vez:** o id do foco é `taskId:momento`, e `navigator.locks` protege a gravação. Sem isso, duas abas contam o mesmo foco.
- **Teste do fim do foco:** a tela muda para a pausa antes de o foco ser gravado, porque a trava é assíncrona. No Playwright, leia o que foi salvo com `expect.poll`.
- **Duração do foco:** a tarefa guarda `focusMinutes`, e cada timer guarda os `minutes` com que começou. Por isso mudar a tarefa em outra aba não altera um foco em andamento.
- **Reabrir uma repetição:** `repetition.ts` recria a próxima tarefa e compara com a salva. Campo novo na tarefa precisa entrar também em `createNext()`, se não puder ser herdado.
- **CSP:** scripts e estilos só da própria origem, sem código inline. O `npm run preview` envia os mesmos cabeçalhos da Vercel, e o servidor de desenvolvimento não.
- **Som bloqueado:** o navegador só libera áudio depois de um toque. Por isso `SoundProvider.tsx` tenta acordar o som a cada toque enquanto o foco roda.
- **Som em duas abas:** `navigator.locks` guarda a vez de tocar. Quem chega depois espera, e assume quando a primeira para ou fecha.
- **Aviso em duas abas:** `alerts.ts` pede uma trava por aviso e a segura por 90 segundos, porque uma aba escondida pode chegar atrasada. Uma aba sem áudio liberado não pede a vez, senão o aviso sairia mudo.
- **Reta final depois de recarregar:** a primeira conferência da página marca o aviso como dado, sem tocar. Sem isso, recarregar no último minuto o repetiria.
- **Duas saídas de áudio:** os avisos e o ruído usam contextos separados. O provider do timer avisa o do som por `listenToNotices`, e o tocador baixa o ruído.
- **Pergunta da revisão:** nasce em `toggleTask`, por onde passam todas as formas de concluir. Quem concluir uma tarefa por outro caminho deixa a pergunta de fora.
- **Arquivo de áudio por `blob:`:** a CSP bloqueia. O ruído sai direto da Web Audio, sem arquivo.
- **Service worker:** existe só no build. Apagar o `sw.js` não remove o app de quem já o instalou: é preciso publicar um `sw.js` que limpe o cache e se desregistre.
- **Notificação no Android:** o Chrome de lá recusa `new Notification()`. Por isso `alerts.ts` pede a notificação ao service worker e usa a forma comum só quando ele não existe, como no `npm run dev`. O toque nela é tratado em `pwa/sw.js`.

## Testes

- Regra pura vai em `tests/unit/`, tela em `tests/integration/` e caso de uso em `tests/e2e/`. Os arquivos `stories-*.spec.ts` seguem as histórias das especificações, com o número do requisito e do critério no nome do teste.
- Busque elementos pelo papel e nome acessível. Classe de estilo muda com o visual e quebra o teste.
- Datas usam relógio simulado: `vi.setSystemTime` no Vitest e `page.clock` no Playwright. Para pular minutos, prefira `fastForward`.
- Rode `npm test` e `npm run test:e2e` um depois do outro. Juntos, sobrecarregam a máquina e estouram o tempo.
- Os testes de navegador não usam as notificações do sistema (`playwright.config.ts`). No Linux, o ambiente gráfico às vezes fechava uma delas no meio do teste.
- O perfil `iphone` do Playwright precisa de pacotes do sistema. Sem eles, use `--project=desktop --project=android` e registre que o perfil não rodou na máquina. A verificação automática roda os três perfis em cada PR.
- **WebKit não é o Safari do iPhone:** o perfil `iphone` usa o motor do Safari no Linux. Instalação, som e tela apagada pedem um aparelho de verdade.
- **Verificação automática:** roda em UTC, com as actions fixadas pelo commit e um token que só lê o repositório. Um teste intermitente falha na primeira vez, sem nova tentativa.
