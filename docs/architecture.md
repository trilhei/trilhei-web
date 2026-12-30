# Architecture

A single-page app, with no server. Rules live in pure functions, and components only show things and fire actions.

## Map of the code

| Folder | Responsibility |
| ------ | -------------- |
| `src/tasks/` | Tasks: `model.js` (format and `normalizar()`), `tasksReducer.js` (every change), `TasksContext.jsx` (`useTasks`), `hoje.js`, `planejar.js` (moving between Today and Later), `prazo.js`, `repeticao.js`, `revisao.js` (when to review a study task), `storage.js`, `DesfazerProvider.jsx` (notice with Undo and the review question) |
| `src/pomodoro/` | Timer: `pomodoro.js` (one timer), `timers.js` (one per task), `PomodoroProvider.jsx`, `alertas.js` (sound, notification, vibration), `avisos.js` (notification and status texts), `mensagens.js` (focus and break line) |
| `src/sons/` | Background noise: `ruido.js` (generates the samples), `preferencia.js` (choice and volume), `tocador.js` (turns the browser audio on and off), `SomProvider.jsx` (decides when to play) |
| `src/tema/` | App colors: `tema.js` (list and saved choice), `TemaProvider.jsx` (applies it in `data-tema`). `public/tema.js` does the same before the first paint, so the screen does not flash |
| `src/focos/` | Focus history, weekly summary math and `revisao.js` (the fixed item that receives review focuses) |
| `src/cards/` | Review: `prontos/` (one JSON per subject), `catalogo.js` (names and loading), `model.js` (format), `revisao.js` (intervals), `nivel.js` (current level per subject), `trilhas.json` and `trilhas.js` (suggested order between topics and the status of each), `sessao.js` (filter and build), `progresso.js` (numbers per topic or subject), `useCartoesDoDia.js` (count for the line in Today), `andamento.js` (session queue), `useTempo.js` (time per question), `importar.js` (reads the person's file), `storage.js`, `apresentacao.json` (short explanation of each subject and topic) |
| `src/metas/` | Goals: `model.js` (format), `lista.js` (reads the pasted list), `metasReducer.js` (every change), `ritmo.js` (steps of the day and forecast), `ligacao.js` (step and task), `calendario.js` (days of the month), `storage.js`, `MetasProvider.jsx` and `metasContexto.js` (`useMetas`) |
| `src/backup/` | Builds and reads the backup file, and tells the screen when one is imported (`aviso.js`) |
| `src/pwa/` and `pwa/` | New version notice in the app, and generation of `sw.js` in the build |
| `src/lib/` | Dates and `arrayMove` |
| `src/hooks/` | `useAgora` (screen clock) and `useOutraAba` (`storage` event) |
| `src/components/`, `src/pages/` | Interface. Colors are in `tailwind.config.js`, and repeated styles are in `folha.js`, `itemDeMenu.js` and `Button.jsx` (`variante`). Routes are in `src/router.jsx` |

Order of the providers, in `src/AppProviders.jsx`: `TemaProvider` → `TasksProvider` → `MetasProvider` → `PomodoroProvider` → `SomProvider` → `DesfazerProvider`. Tests use the same setup through `tests/helpers/renderApp.jsx`.

`TestSiteNotice.jsx` only appears when the build receives `VITE_TEST_SITE=true`. The notice and the `X-Robots-Tag: noindex` header in `vercel.json` leave together with the test address, in part 4 of [spec 12](specs/12-trilhei-web.md).

## Data in localStorage

| Key | Content |
| --- | ------- |
| `tasks` | Task list, in screen order |
| `tasks_backup` | Original text of `tasks` when it was corrupted, or the list before a "Replace" |
| `pomodoro` | `{ ativa, porTarefa }`: the task in the panel and the timer of each one |
| `focos` | One record per counted focus: `{ id, taskId, title, em, minutos }`, for 12 months. Without `minutos`, it is 25. A focus done in review has `taskId` equal to `review`, also used in `pomodoro` |
| `som` | `{ tipo, volume }`: `nenhum`, `rosa`, `branco` or `marrom`, and volume from 0 to 100. Not in the exported backup |
| `metas` | Goal list, in the format below |
| `metas_backup` | Original text of `metas` when it was corrupted, or the goals before a "Replace" |
| `tema` | Text with the color theme: `padrao`, `claro`, `escuro` or `dracula`. Not in the exported backup |
| `revisoes` | `{ [card id]: { passo, proxima, ultima, vezes, erros } }`. `passo` is the position in 1, 3, 7, 15, 30 and 60 days, and dates are `YYYY-MM-DD` |
| `respostas` | One record per answer that changed a card's date: `{ cartao, em, certo, formato, dias, ms }`, for 12 months. `dias` counts from `ultima` and is null for a new card, and `ms` is the time until answering or turning the card. Practice and timeouts are left out. Corrupted, it opens empty |
| `revisao_preferencias` | `{ nivel, formato, quantidade, tempo, escondidos, niveis }`: last choices, hidden subjects and levels changed by the person |
| `revisoes_backup` | Original text of `revisoes` when it was corrupted |
| `cartoes` | Only the cards imported by the person, in the format below |
| `cartoes_backup` | Original text of `cartoes` when it was corrupted |

The text of ready-made cards does not go to localStorage or to the backup. So a published fix reaches everyone without touching the progress, and the `id` of a ready-made card never changes.

### Task

`normalizar()` runs on every reading (opening, another tab and import) and fills in what is missing.

| Field | Value | Default |
| ----- | ----- | ------- |
| `id` | text | new UUID |
| `title`, `description` | text | empty |
| `iscompleted` | true or false | false |
| `createdAt` | ISO date and time | now |
| `completedAt` | ISO date and time, or null | null |
| `priority` | `alta`, `media` or `baixa` | `media` |
| `subtasks` | list of `{ id, title, done }` | empty |
| `pomodorosEstimated` | integer from 1 to 20 | 1 |
| `pomodorosDone` | integer from 0 | 0 |
| `focusMinutes` | focus length: 5, 10, 20, 25 or 30 | 25 |
| `todaySince` | day `YYYY-MM-DD` it entered Today, or null | null |
| `dueDate` | day `YYYY-MM-DD`, or null | null |
| `repeat` | `diaria`, `uteis`, `semanal`, `mensal` or null | null |
| `repeatDay` | day of the month, only for monthly repetition | day of the due date |
| `repeatWeekday` | weekday, from 0 (Sunday) to 6, only for weekly | day of the due date |
| `nextId` | id of the next task created by the repetition | null |
| `stepId` | id of the goal step that created the task | null |
| `study` | study task: true or false | false |
| `reviewDays` | interval that created this review: 1, 3, 7, 15, 30, 60 or null | null |

### Goal

`normalizarMetas()` runs on every reading. A goal with no id or name is dropped, and an invalid field becomes the default.

| Field | Value | Default |
| ----- | ----- | ------- |
| `id`, `nome` | text | none |
| `periodo` | `semana`, `mes` or `ano` | `mes` |
| `fimDoPeriodo` | day `YYYY-MM-DD` | end of the period in which it was created |
| `ritmo` | `{ porDia, dias }`: 1 to 3 steps, and the weekdays, from 0 (Sunday) to 6 | null |
| `pausada` | true or false | false |
| `criadaEm`, `concluidaEm` | ISO date and time. The second can be null | null for the second |
| `ultimoDia` | last day `YYYY-MM-DD` on which the pace put steps in Today | null |
| `trilhaId` | id of the path that created the goal | null |
| `modulos` | list of `{ id, nome, etapas: [{ id, titulo, feitaEm, conceitoId }] }`. `feitaEm` is the day, or null. `conceitoId` is the path concept, or null. An empty name means steps with no module | empty |

### Card

Ready-made ones are in one file per subject in `src/cards/prontos/`, with one card per line. The person's cards use the same format, in the `cartoes` key. For those, a new subject is its own name, and there can be two or more options. `tests/unit/cards/prontos.test.js` checks the format of all of them.

| Field | Value |
| ----- | ----- |
| `id` | unique text, which never changes after being published |
| `assunto`, `tema` | subject id in `catalogo.js` and topic name |
| `nivel` | `iniciante`, `intermediario`, `avancado` or null |
| `tipo` | `alternativas` or `aberta` |
| `pergunta` | text. Parts between backticks appear as code |
| `alternativas` | four `{ texto, certa, motivo, afirmacao }`, with one right. Empty for an open question |
| `alternativas[].afirmacao` | full sentence for "True or false", or empty, which is the default for old cards. In ready-made ones, the right option and one of the wrong ones have theirs. Without a true one and a false one, the card stays out of this format |
| `dica` | text shown only in "Flashcards", or empty |
| `resposta` | text, only for an open question |
| `fonte` | `{ titulo, url }` |

## Known pitfalls

- **Step and task:** while the task of a step exists, it says if the step was done, and `acompanharTarefas()` copies that to the goal. Change the step through `marcarEtapa` from `useMetas`, which picks the right side. The task uses the id `step-<step id>`, so two tabs do not duplicate it.
- **Step of the day only once:** `ultimoDia` keeps a step moved to Later from coming back on the same day. Changing the pace clears it, so the change applies at once.
- **Cards outside the main bundle:** `catalogo.js` uses dynamic import, and the task list opens without downloading them. The exception is a day with a due review: `useCartoesDoDia` downloads them after the list has opened (decision 47). A direct `import` from `prontos/` in any screen undoes this. The service worker stores all of them in the background, so review opens offline.
- **Imported backup:** the browser only tells other tabs when the data changes. A screen that keeps in state what it read from the review needs `ouvirImportacao()`, from `src/backup/aviso.js`, so it does not show what was there before.
- **Card text never becomes HTML:** `TextoComCodigo.jsx` splits the parts between backticks and returns React elements.
- **Days and hours:** "what day is today" comes from `diaLocal()`, in the device time zone. Slicing an ISO text gives the UTC day and is wrong at night in Brazil. Math between days uses `msDoDia()` and `diaDe()`.
- **Position when dragging:** each section shows only part of the list, and another tab can change it in the middle of a drag. So `planTask` receives the ids of the neighbors, never indexes.
- **Description height:** in `DescricaoDaTarefa.jsx`, an invisible copy of the text sits behind the field and sets the height. Both need the same text classes (`TEXTO`), or the height is wrong.
- **Dragging between sections:** the task only changes list when dropped. Moving it before that remounts the card and misaligns the dnd-kit drag. The target is computed in `src/components/arraste.js`.
- **Focus counted once:** the focus id is `taskId:instant`, and `navigator.locks` protects the write. Without it, two tabs count the same focus.
- **Testing the end of a focus:** the screen changes to the break before the focus is saved, because the lock is asynchronous. In Playwright, read what was saved with `expect.poll`.
- **Focus length:** the task keeps `focusMinutes`, and each timer keeps the `minutos` it started with. So changing the task in another tab does not change a running focus.
- **Reopening a repetition:** `repeticao.js` rebuilds the next task and compares it with the saved one. A new task field also has to go into `criarProxima()`, if it cannot be inherited.
- **CSP:** scripts and styles only from the same origin, with no inline code. `npm run preview` sends the same headers as Vercel, and the development server does not.
- **Blocked sound:** the browser only allows audio after a tap. So `SomProvider.jsx` tries to wake the sound on every tap while the focus runs.
- **Sound in two tabs:** `navigator.locks` holds the turn to play. Whoever arrives later waits, and takes over when the first one stops or closes.
- **Alert in two tabs:** `alertas.js` asks for one lock per alert and holds it for 90 seconds, because a hidden tab can arrive late. A tab without allowed audio does not ask for the turn, or the alert would be silent.
- **Final stretch after a reload:** the first check of the page marks the alert as given, without playing it. Without this, reloading in the last minute would repeat it.
- **Two audio outputs:** alerts and noise use separate contexts. The timer provider tells the sound one through `ouvirAvisos`, and the player lowers the noise.
- **Review question:** it is born in `toggleTask`, which every way of completing goes through. Completing a task any other way leaves the question out.
- **Audio file through `blob:`:** the CSP blocks it. The noise comes straight from Web Audio, with no file.
- **Service worker:** it only exists in the build. Deleting `sw.js` does not remove the app from people who installed it: a `sw.js` that clears the cache and unregisters itself has to be published.
- **Notifications on Android:** Chrome there refuses `new Notification()`. So `alertas.js` asks the service worker for the notification and only uses the regular way when there is none, as in `npm run dev`. Tapping it is handled in `pwa/sw.js`.

## Tests

- A pure rule goes in `tests/unit/`, a screen in `tests/integration/` and a use case in `tests/e2e/`. The `historias-*.spec.js` files follow the stories in the specs, with the requirement and criterion number in the test name.
- Find elements by role and accessible name. A style class changes with the look and breaks the test.
- Dates use a simulated clock: `vi.setSystemTime` in Vitest and `page.clock` in Playwright. To skip minutes, prefer `fastForward`.
- Run `npm test` and `npm run test:e2e` one after the other. Together, they overload the machine and time out.
- Browser tests do not use system notifications (`playwright.config.js`). On Linux, the desktop sometimes closed one of them in the middle of a test.
- The `iphone` profile of Playwright needs system packages. Without them, use `--project=desktop --project=android` and record that the profile did not run on the machine. The automatic checks run all three profiles on every PR.
- **WebKit is not Safari on an iPhone:** the `iphone` profile uses the Safari engine on Linux. Installation, sound and a screen that is off need a real device.
- **Automatic checks:** they run in UTC, with actions pinned by commit and a token that can only read the repository. A flaky test fails the first time, with no retry.
