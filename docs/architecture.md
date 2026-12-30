# Architecture

A single-page app, with no server. Rules live in pure functions, and components only show things and fire actions.

## Map of the code

| Folder | Responsibility |
| ------ | -------------- |
| `src/tasks/` | Tasks: `model.ts` (format and `normalizeTask()`), `tasksReducer.ts` (every change), `TasksContext.tsx` (`useTasks`), `today.ts`, `planning.ts` (moving between Today and Later), `dueDate.ts`, `repetition.ts`, `review.ts` (when to review a study task), `storage.ts`, `UndoProvider.tsx` (notice with Undo and the review question) |
| `src/pomodoro/` | Timer: `pomodoro.ts` (one timer), `timers.ts` (one per task), `PomodoroProvider.tsx`, `alerts.ts` (sound, notification, vibration), `notices.ts` (notification and status texts), `messages.ts` (focus and break line) |
| `src/sounds/` | Background noise: `noise.ts` (generates the samples), `focusSound.ts` (choices and volume), `preference.ts` (saves them), `player.ts` (turns the browser audio on and off), `SoundProvider.tsx` (decides when to play) |
| `src/theme/` | App colors: `colorThemes.ts` (list), `theme.ts` (saves and applies the choice), `ThemeProvider.tsx` (applies it in `data-theme`). `public/theme.js` does the same before the first paint, so the screen does not flash |
| `src/focuses/` | Focus history, `useFocuses.ts` (reads it for the screens), weekly summary math and `reviewFocus.ts` (the fixed item that receives review focuses) |
| `src/cards/` | Review: `ready/` (one JSON per topic), `catalog.ts` (names and loading), `model.ts` (format), `schedule.ts` (intervals), `level.ts` (current level per topic), `paths.json` and `paths.ts` (suggested order between themes and the status of each), `session.ts` (filter and build), `progress.ts` (numbers per theme or topic), `useDailyCards.ts` (count for the line in Today), `sessionProgress.ts` (session queue), `useCountdown.ts` (time per question), `import.ts` (reads the person's file), `storage.ts`, `useReviews.ts`, `usePreferences.ts` and `useOwnCards.ts` (deliver to the screens what is saved), `introduction.json` (short explanation of each topic and theme) |
| `src/goals/` | Goals: `model.ts` (format), `stepList.ts` (reads the pasted list), `goalsReducer.ts` (every change), `pace.ts` (steps of the day and forecast), `taskLink.ts` (step and task), `calendar.ts` (days of the month), `storage.ts`, `GoalsProvider.tsx` and `goalsContext.ts` (`useGoals`) |
| `src/backup/` | Builds and reads the backup file, `useBackup.ts` (exports and imports in the screen), converts the files of the previous app (`legacy.ts`), and tells the screen when one is imported (`importEvent.ts`) |
| `src/pwa/` and `pwa/` | `update.ts` and `useNewVersion.ts` (new version notice in the app), and generation of `sw.js` in the build |
| `src/lib/` | Dates, `arrayMove` and `isOneOf` |
| `src/hooks/` | `useNow` (screen clock) and `useOtherTab` (`storage` event) |
| `src/components/`, `src/pages/` | Interface. Colors are in `tailwind.config.ts`, and repeated styles are in `sheet.ts`, `menuItem.ts` and `Button.tsx` (`variant`). Routes are in `src/router.tsx` |

Order of the providers, in `src/AppProviders.tsx`: `ThemeProvider` → `TasksProvider` → `GoalsProvider` → `PomodoroProvider` → `SoundProvider` → `UndoProvider`. Tests use the same setup through `tests/helpers/renderApp.tsx`.

A screen never reads localStorage by itself: a hook of the area does it. `tests/unit/config/layers.test.ts` checks who may import what, and has one exception, `UndoProvider`, which needs a dialog.

`TestSiteNotice.tsx` only appears when the build receives `VITE_TEST_SITE=true`. The notice and the `X-Robots-Tag: noindex` header in `vercel.json` leave together with the test address, in part 4 of [spec 12](specs/12-trilhei-web.md).

## Data in localStorage

| Key | Content |
| --- | ------- |
| `tasks` | Task list, in screen order |
| `tasks_backup` | Original text of `tasks` when it was corrupted, or the list before a "Replace" |
| `pomodoro` | `{ active, byTask }`: the task in the panel and the timer of each one |
| `focusSessions` | One record per counted focus: `{ id, taskId, title, at, minutes }`, for 12 months. Without `minutes`, it is 25. A focus done in review has `taskId` equal to `review`, also used in `pomodoro` |
| `sound` | `{ type, volume }`: `none`, `pink`, `white` or `brown`, and volume from 0 to 100. Not in the exported backup |
| `goals` | Goal list, in the format below |
| `goals_backup` | Original text of `goals` when it was corrupted, or the goals before a "Replace" |
| `theme` | Text with the color theme: `default`, `light`, `dark` or `dracula`. Not in the exported backup |
| `cardReviews` | `{ [card id]: { stage, dueDate, lastDate, reviews, misses } }`. `stage` is the position in 1, 3, 7, 15, 30 and 60 days, and dates are `YYYY-MM-DD` |
| `reviewAnswers` | One record per answer that changed a card's date: `{ cardId, at, correct, format, days, ms }`, for 12 months. `days` counts from `lastDate` and is null for a new card, and `ms` is the time until answering or turning the card. Practice and timeouts are left out. Corrupted, it opens empty |
| `reviewPreferences` | `{ level, format, count, timed, hidden, levels }`: last choices, hidden topics and levels changed by the person |
| `cardReviews_backup` | Original text of `cardReviews` when it was corrupted |
| `cards` | Only the cards imported by the person, in the format below |
| `cards_backup` | Original text of `cards` when it was corrupted |

The text of ready-made cards does not go to localStorage or to the backup. So a published fix reaches everyone without touching the progress, and the `id` of a ready-made card never changes.

### Task

`normalizeTask()` runs on every reading (opening, another tab and import) and fills in what is missing.

| Field | Value | Default |
| ----- | ----- | ------- |
| `id` | text | new UUID |
| `title`, `description` | text | empty |
| `completed` | true or false | false |
| `createdAt` | ISO date and time | now |
| `completedAt` | ISO date and time, or null | null |
| `priority` | `high`, `medium` or `low` | `medium` |
| `subtasks` | list of `{ id, title, done }` | empty |
| `pomodorosEstimated` | integer from 1 to 20 | 1 |
| `pomodorosDone` | integer from 0 | 0 |
| `focusMinutes` | focus length: 5, 10, 20, 25 or 30 | 25 |
| `todaySince` | day `YYYY-MM-DD` it entered Today, or null | null |
| `dueDate` | day `YYYY-MM-DD`, or null | null |
| `repeat` | `daily`, `weekdays`, `weekly`, `monthly` or null | null |
| `repeatDay` | day of the month, only for monthly repetition | day of the due date |
| `repeatWeekday` | weekday, from 0 (Sunday) to 6, only for weekly | day of the due date |
| `nextId` | id of the next task created by the repetition | null |
| `stepId` | id of the goal step that created the task | null |
| `study` | study task: true or false | false |
| `reviewDays` | interval that created this review: 1, 3, 7, 15, 30, 60 or null | null |

### Goal

`normalizeGoals()` runs on every reading. A goal with no id or name is dropped, and an invalid field becomes the default.

| Field | Value | Default |
| ----- | ----- | ------- |
| `id`, `name` | text | none |
| `period` | `week`, `month` or `year` | `month` |
| `endDate` | day `YYYY-MM-DD` | end of the period in which it was created |
| `pace` | `{ perDay, days }`: 1 to 3 steps, and the weekdays, from 0 (Sunday) to 6 | null |
| `paused` | true or false | false |
| `createdAt`, `completedAt` | ISO date and time. The second can be null | null for the second |
| `lastDate` | last day `YYYY-MM-DD` on which the pace put steps in Today | null |
| `pathId` | id of the path that created the goal | null |
| `modules` | list of `{ id, name, steps: [{ id, title, doneDate, conceptId }] }`. `doneDate` is the day, or null. `conceptId` is the path concept, or null. An empty name means steps with no module | empty |

### Card

Ready-made ones are in one file per topic in `src/cards/ready/`, with one card per line. The person's cards use the same format, in the `cards` key. For those, a new topic is its own name, and there can be two or more options. `tests/unit/cards/ready.test.js` checks the format of all of them.

| Field | Value |
| ----- | ----- |
| `id` | unique text, which never changes after being published |
| `topic`, `theme` | topic id in `catalog.ts`, and name of the theme |
| `level` | `beginner`, `intermediate`, `advanced` or null |
| `type` | `options` or `open` |
| `question` | text. Parts between backticks appear as code |
| `options` | four `{ text, correct, reason, statement }`, with one right. Empty for an open question |
| `options[].statement` | full sentence for "True or false", or empty, which is the default for old cards. In ready-made ones, the right option and one of the wrong ones have theirs. Without a true one and a false one, the card stays out of this format |
| `hint` | text shown only in "Flashcards", or empty |
| `answer` | text, only for an open question |
| `source` | `{ title, url }` |

### Backup file

`{ app: 'trilhei', version: 2, exportedAt, tasks, focusSessions, goals, cards, cardReviews, reviewAnswers, reviewPreferences }`. A file without one of the lists keeps what is on the device.

Files from the previous app had names and values in Portuguese. `src/backup/legacy.ts` converts them before `normalize`, and is the only place that knows the old names. It also reads the two old card files: the previous app's and the study page's.

## Known pitfalls

- **Step and task:** while the task of a step exists, it says if the step was done, and `followTasks()` copies that to the goal. Change the step through `markStep` from `useGoals`, which picks the right side. The task uses the id `step-<step id>`, so two tabs do not duplicate it.
- **Step of the day only once:** `lastDate` keeps a step moved to Later from coming back on the same day. Changing the pace clears it, so the change applies at once.
- **Cards outside the main bundle:** `catalog.ts` uses dynamic import, and the task list opens without downloading them. The exception is a day with a due review: `useDailyCards` downloads them after the list has opened (decision 47). A direct `import` from `ready/` in any screen undoes this. The service worker stores all of them in the background, so review opens offline.
- **Imported backup:** the browser only tells other tabs when the data changes. A screen that keeps in state what it read from the review needs `onImported()`, from `src/backup/importEvent.ts`, so it does not show what was there before.
- **Card text never becomes HTML:** `TextWithCode.tsx` splits the parts between backticks and returns React elements.
- **Days and hours:** "what day is today" comes from `localDay()`, in the device time zone. Slicing an ISO text gives the UTC day and is wrong at night in Brazil. Math between days uses `msOfDay()` and `dayOf()`.
- **Position when dragging:** each section shows only part of the list, and another tab can change it in the middle of a drag. So `planTask` receives the ids of the neighbors, never indexes.
- **Description height:** in `TaskDescription.tsx`, an invisible copy of the text sits behind the field and sets the height. Both need the same text classes (`TEXT`), or the height is wrong.
- **Dragging between sections:** the task only changes list when dropped. Moving it before that remounts the card and misaligns the dnd-kit drag. The target is computed in `src/components/drag.ts`.
- **Focus counted once:** the focus id is `taskId:instant`, and `navigator.locks` protects the write. Without it, two tabs count the same focus.
- **Testing the end of a focus:** the screen changes to the break before the focus is saved, because the lock is asynchronous. In Playwright, read what was saved with `expect.poll`.
- **Focus length:** the task keeps `focusMinutes`, and each timer keeps the `minutes` it started with. So changing the task in another tab does not change a running focus.
- **Reopening a repetition:** `repetition.ts` rebuilds the next task and compares it with the saved one. A new task field also has to go into `createNext()`, if it cannot be inherited.
- **CSP:** scripts and styles only from the same origin, with no inline code. `npm run preview` sends the same headers as Vercel, and the development server does not.
- **Blocked sound:** the browser only allows audio after a tap. So `SoundProvider.tsx` tries to wake the sound on every tap while the focus runs.
- **Sound in two tabs:** `navigator.locks` holds the turn to play. Whoever arrives later waits, and takes over when the first one stops or closes.
- **Alert in two tabs:** `alerts.ts` asks for one lock per alert and holds it for 90 seconds, because a hidden tab can arrive late. A tab without allowed audio does not ask for the turn, or the alert would be silent.
- **Final stretch after a reload:** the first check of the page marks the alert as given, without playing it. Without this, reloading in the last minute would repeat it.
- **Two audio outputs:** alerts and noise use separate contexts. The timer provider tells the sound one through `listenToNotices`, and the player lowers the noise.
- **Review question:** it is born in `toggleTask`, which every way of completing goes through. Completing a task any other way leaves the question out.
- **Audio file through `blob:`:** the CSP blocks it. The noise comes straight from Web Audio, with no file.
- **Service worker:** it only exists in the build. Deleting `sw.js` does not remove the app from people who installed it: a `sw.js` that clears the cache and unregisters itself has to be published.
- **Notifications on Android:** Chrome there refuses `new Notification()`. So `alerts.ts` asks the service worker for the notification and only uses the regular way when there is none, as in `npm run dev`. Tapping it is handled in `pwa/sw.js`.

## Tests

- A pure rule goes in `tests/unit/`, a screen in `tests/integration/` and a use case in `tests/e2e/`. The `stories-*.spec.ts` files follow the stories in the specs, with the requirement and criterion number in the test name.
- Find elements by role and accessible name. A style class changes with the look and breaks the test.
- Dates use a simulated clock: `vi.setSystemTime` in Vitest and `page.clock` in Playwright. To skip minutes, prefer `fastForward`.
- Run `npm test` and `npm run test:e2e` one after the other. Together, they overload the machine and time out.
- Browser tests do not use system notifications (`playwright.config.ts`). On Linux, the desktop sometimes closed one of them in the middle of a test.
- The `iphone` profile of Playwright needs system packages. Without them, use `--project=desktop --project=android` and record that the profile did not run on the machine. The automatic checks run all three profiles on every PR.
- **WebKit is not Safari on an iPhone:** the `iphone` profile uses the Safari engine on Linux. Installation, sound and a screen that is off need a real device.
- **Automatic checks:** they run in UTC, with actions pinned by commit and a token that can only read the repository. A flaky test fails the first time, with no retry.
