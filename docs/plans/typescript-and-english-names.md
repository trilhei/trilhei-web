# Plan: TypeScript and English names

**Goal:** all the code in strict TypeScript and with English names, with the saved data in the new format, and no change in what the app does.

**Spec:** [12, part 2](../specs/12-trilhei-web.md#typescript-order) (WEB-02 and WEB-05) and [14](../specs/14-engineering-rules.md) (COM-02)

**Status:** approved on 2026-12-30, in progress

**Architecture:** the conversion goes from the base to the screen, one layer at a time. The saved format changes in a single task, after every screen has types, so the compiler finds each place that reads a field.

## New libraries

All three are used only in development. Nothing is added to what the person downloads.

| Library | Version tried | Why |
| ------- | ------------- | --- |
| `typescript` | 7.1.2 | Checks the types (decision 62) |
| `@types/node` | Same major as `.nvmrc` | Types for the build plugin and the configurations |
| `prettier` | 3.10.3 | Formats the code. Today half of the files use one style and half another |

`oxfmt` 0.85 was compared on the same code: identical result, faster (0.1 s against 3 s), but it has not reached version 1. At this size the time makes no difference, so the stable one was chosen.

## Three points that change the approved text

They were approved with this plan, and the spec was corrected in task 1.

1. **The saved fields change after the screens have types, not in stage 2.** Untyped screens would read a renamed field as `undefined` and show nothing, without any error. The cost is touching those lines twice (decision 70 expected once). The gain: until then the exported file stays equal to the one from the previous app, which makes every PR easy to compare.
2. **There are 18 forbidden imports, not 15.** `tema/tema.js`, `sons/preferencia.js` and `pwa/atualizacao.js` also talk to the browser or to storage, and three components import them. The list starts with 18 and still ends empty.
3. **`/resumo` becomes `/summary` and `/sobre` becomes `/about`.** The address is new, so there is no saved link to break.

## Rules for every task

- Types and names go in separate commits. Rules, texts on the screen and look do not change.
- In a test, only names, imports and saved fields change. The case and the expected result stay. The number of tests never goes down.
- An old error found on the way is written down and becomes its own PR.
- Reading always goes through `normalize`, which receives `unknown`.
- `any` is refused by the lint. An exception needs the reason next to it.
- Ids never change: tasks, cards, topics, paths, concepts, the `step-` prefix and the `review` focus.
- Study content does not change: only field names around it.
- Code comments become English in the same commit as the names.
- During a task run its tests, the types and the lint. Everything runs at the end of each delivery.

## Names

### Areas and files

| Today | New |
| ----- | --- |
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

A component takes the name of what it shows, from the [glossary](../specs/14-engineering-rules.md#glossary): `CartaoDaMeta` becomes `GoalCard`, and `InicioDaRevisao` becomes `ReviewStart`.

### Verbs

| Today | New | Today | New |
| ----- | --- | ----- | --- |
| `carregar` | `load` | `criar` | `create` |
| `salvar` | `save` | `juntar` | `merge` |
| `guardar` (copy) | `saveBackup` | `acrescentar` | `add` |
| `normalizar` | `normalize` | `registrar` | `record` |
| `montar` | `build` | `situacao` | `status` |

### Saved format

`At` is a moment. `Date` is a day, such as `2026-12-30`.

| What | Key on the device | Fields that change |
| ---- | ----------------- | ------------------ |
| Tasks | `tasks`, `tasks_backup` | `iscompleted` → `completed` |
| Focuses | `focos` → `focusSessions` | `em` → `at`, `minutos` → `minutes` |
| Goals | `metas` → `goals`, `goals_backup` | `nome` → `name`, `periodo` → `period`, `fimDoPeriodo` → `endDate`, `ritmo { porDia, dias }` → `pace { perDay, days }`, `pausada` → `paused`, `criadaEm` → `createdAt`, `concluidaEm` → `completedAt`, `ultimoDia` → `lastDate`, `trilhaId` → `pathId`, `modulos` → `modules` |
| Goal steps | Inside the goal | `etapas` → `steps`, `titulo` → `title`, `feitaEm` → `doneDate`, `conceitoId` → `conceptId` |
| Cards | `cartoes` → `cards`, `cards_backup` | `assunto` → `topic`, `tema` → `theme`, `nivel` → `level`, `tipo` → `type`, `pergunta` → `question`, `dica` → `hint`, `resposta` → `answer`, `fonte { titulo, url }` → `source { title, url }`, `alternativas` → `options` |
| Card options | Inside the card | `texto` → `text`, `certa` → `correct`, `motivo` → `reason`, `afirmacao` → `statement` |
| Reviews | `revisoes` → `cardReviews`, `cardReviews_backup` | `passo` → `stage`, `proxima` → `dueDate`, `ultima` → `lastDate`, `vezes` → `reviews`, `erros` → `misses` |
| Answers | `respostas` → `reviewAnswers` | `cartao` → `cardId`, `em` → `at`, `certo` → `correct`, `formato` → `format`, `dias` → `days` |
| Review preferences | `revisao_preferencias` → `reviewPreferences` | `nivel` → `level`, `formato` → `format`, `quantidade` → `count`, `tempo` → `timed`, `escondidos` → `hidden`, `niveis` → `levels` |
| Timer | `pomodoro` | `ativa` → `active`, `porTarefa` → `byTask`, `periodo` → `period`, `rodando` → `running`, `fimEm` → `endsAt`, `restanteMs` → `remainingMs`, `focosConcluidos` → `completedFocuses`, `minutos` → `minutes` |
| Sound | `som` → `sound` | `tipo` → `type` |
| Color theme | `tema` → `theme` | The value only |

| Value | Today | New |
| ----- | ----- | --- |
| Priority | `alta`, `media`, `baixa` | `high`, `medium`, `low` |
| Repetition | `diaria`, `uteis`, `semanal`, `mensal` | `daily`, `weekdays`, `weekly`, `monthly` |
| Goal period | `semana`, `mes`, `ano` | `week`, `month`, `year` |
| Level | `iniciante`, `intermediario`, `avancado` | `beginner`, `intermediate`, `advanced` |
| Review format | `flashcards`, `alternativas`, `verdadeiro-falso` | `flashcards`, `multiple-choice`, `true-false` |
| Card type | `alternativas`, `aberta` | `options`, `open` |
| Timer period | `foco`, `pausaCurta`, `pausaLonga` | `focus`, `shortBreak`, `longBreak` |
| Noise | `nenhum`, `rosa`, `branco`, `marrom` | `none`, `pink`, `white`, `brown` |
| Color theme | `padrao`, `claro`, `escuro`, `dracula` | `default`, `light`, `dark`, `dracula` |

The backup file becomes `{ app: 'trilhei', version: 2, exportedAt, tasks, focusSessions, goals, cards, cardReviews, reviewAnswers, reviewPreferences }`.

## Tasks

Each row is one PR, on a branch cut from the previous one. Merges follow the same order.

| Task | Branch | Spec stage |
| ---- | ------ | ---------- |
| 1. Checks and base | `build/typescript-setup` | 1 |
| 2. Sample files from the previous app | `test/previous-app-samples` | Before 2 |
| 3. Rules of tasks, goals, pomodoro and focuses | `refactor/typed-task-rules` | 2 |
| 4. Rules of cards, backup, sounds, theme and pwa | `refactor/typed-card-rules` | 2 |
| 5. State | `refactor/typed-state` | 3 |
| 6. Components | `refactor/typed-components` | 4 |
| 7. Pages and routes | `refactor/typed-pages` | 5 |
| 8. Saved format in English | `feat/english-data-format` | 2, moved |
| 9. Tests and tools | `test/typed-tests` | 6 |
| 10. Clean layers | `refactor/clean-layers` | 7 |

### Task 1: checks and base

**Files:** `tsconfig.json` (replaces `jsconfig.json`), `.prettierrc`, `.prettierignore`, `.git-blame-ignore-revs`, `.oxlintrc.json`, `package.json`, `ci.yml`, `src/lib/`, `src/hooks/`, `tests/unit/config/layers.test.js`

- [ ] Correct spec 12 with the three points above, and add the names of this plan to the glossary of spec 14
- [ ] Prettier with `semi: false`, `singleQuote: true` and `printWidth: 120`. One commit only with the formatting, about 169 files, listed in `.git-blame-ignore-revs`. JSON and Markdown stay out
- [ ] `tsconfig.json` with `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noEmit`, `allowJs` and `checkJs: false`, so both languages live together
- [ ] Scripts `types` (`tsc --noEmit`) and `format:check`, and the jobs `Types` and `Format`
- [ ] Lint: `typescript/no-explicit-any` and `no-empty` as errors, `max-lines` of 250 as a warning in `src/`
- [ ] Layers test. *Given* the imports in `src/`, *when* a file imports a forbidden layer, *then* it fails with both file names. A second case fails when the list has an exception that no longer exists, so it only goes down
- [ ] Convert `lib` and `hooks`. `arrayMove<T>(list: readonly T[], from: number, to: number): T[]` still returns a copy when an index does not exist
- [ ] Prove the checks: a wrong type and a storage import in a component, both in a throwaway copy, have to fail
- [ ] After the merge, `Types` and `Format` become required in the protection of `main`

### Task 2: sample files from the previous app

**Files:** `tests/fixtures/`

- [ ] Use the live app, in a clean browser, with invented data that covers every kind: completed, repeated and study tasks, with and without steps; open, paused and completed goals, with and without pace and path; own cards; reviews in all six stages; answers in the three formats
- [ ] Export and save as `backup-v1-full.json`. From it, save `backup-v1-tasks-only.json`, as an old copy without goals and cards
- [ ] Save one file in each card format accepted today: `cards-v1.json` and `cards-study-page.json`
- [ ] Test: each file is accepted today, with the exact number of items. This test does not change in task 8

### Tasks 3 and 4: rules

**Files:** the files without React in each area, and the type of each saved format in its `model`

- [ ] Types first, still in Portuguese: `Task`, `Goal`, `Pace`, `FocusSession`, `TimerState`, `Timers`, `Card`, `CardReview`, `ReviewAnswer`, `ReviewPreferences`, `Backup`
- [ ] The value lists give the types, with `as const`, so list and type cannot disagree
- [ ] `Storage` arrives by parameter as `Pick<Storage, 'getItem' | 'setItem'>`
- [ ] Rename files and functions. The build fails if an import is left behind
- [ ] The backup exported at the end is equal to the one from the previous app, byte by byte, with the same date

### Task 5: state

**Files:** providers, contexts and hooks of each area

- [ ] Actions of `tasksReducer` and `goalsReducer` as a union by `type`, with a check that every case is handled
- [ ] Goal actions in English: `criar` becomes `create`, `trocarRitmo` becomes `setPace`
- [ ] A hook used outside its provider keeps failing with a message

### Task 6: components

- [ ] One commit pair by group: `goals/`, `review/` and the others
- [ ] Props in a `type` next to the component
- [ ] Screenshots of the 16 screens, before and after, are equal

### Task 7: pages and routes

- [ ] `/summary` and `/about`, in the routes, the links and the tests
- [ ] From here on, `src/` has no JavaScript, and `allowJs` only serves the tests

### Task 8: saved format in English

**Files:** the types, `src/backup/legacy.ts`, `src/cards/ready/*.json`, `src/cards/paths.json`, `public/theme.js`, `public/example-cards.json`, `src/index.css`

**New functions:** `convertLegacyBackup(raw: unknown): unknown` and `convertLegacyCards(raw: unknown): unknown`. They only change names and values, before `normalize`, and are the only place that knows the old ones

- [ ] WEB-02.7. *Given* `backup-v1-full.json`, *when* it is converted, *then* every item, id, date and text is there, compared with a list written by hand
- [ ] *Given* `backup-v1-tasks-only.json`, *when* it is imported with "Replace", *then* the goals and cards on the device stay, as today
- [ ] *Given* a field or a value the converter does not know, *when* it converts, *then* it keeps the field, and `normalize` decides
- [ ] *Given* a file with `version: 3`, *when* it is opened, *then* the message says it is from a newer version
- [ ] Both old card formats are accepted, and the new one, with `cards`
- [ ] Change the types. The compiler lists the places to fix
- [ ] Convert the 665 ready cards with a script, and compare: same ids, same order and same texts
- [ ] Export, import and export again gives the same file, except for the date
- [ ] Update the format table in `docs/architecture.md`

The test site has only sample data, so nobody's device needs converting.

### Task 9: tests and tools

- [ ] Convert by folder: helpers, unit, integration, browser, and then the configurations
- [ ] WEB-02.6: a test fails if there is a JavaScript file other than `public/theme.js`, `pwa/sw.js` and `postcss.config.js`
- [ ] WEB-02.8: a test fails if an old name from the tables above appears outside `legacy.ts`, the messages and the sample files
- [ ] `allowJs` leaves `tsconfig.json`

### Task 10: clean layers

- [ ] 13 imports in screens: a hook in each area delivers what the screen used to read from storage
- [ ] 2 imports in rules: the `normalize` functions of cards leave `storage` and go to `model`
- [ ] 3 imports found in this plan: the rules of `theme` and `sounds` are separated from storage, and a hook delivers the new version
- [ ] The list ends with only `UndoProvider`
- [ ] Every browser test passes, without changes

## Cases easy to forget

| Case | Expected | Task |
| ---- | -------- | ---- |
| A saved text that is not JSON | Goes to the backup key, and the app opens empty, as today | 3 and 4 |
| Another tab writes while this one is open | The same result as today | 5 |
| Old file with an unknown priority | `medium`, the same default as today | 8 |
| A card whose id looks like a word from the tables, such as `media` | The id does not change | 8 |
| The color is applied before the first paint | No flash, with the new key and values | 8 |

## Checks at the end

| What | How |
| ---- | --- |
| Behavior | At least the 998 tests and the 187 browser tests of today, with the same cases |
| Data | The previous app's file, converted, equals the one Trilhei exports |
| Screen | The same 16 screens, on phone and computer, equal to the previous app |
| Size | Main bundle up to 180 KB compressed. Today: 174.94 KB |
| Not tested here | iPhone, which depends on GitHub, and a real Android |

## Tried before writing

In a throwaway copy, on 2026-12-30:

- Strict mode shows 1,657 errors today, and 1,379 are only parameters without a type
- TypeScript and JavaScript worked together: types, tests and build ran, and the bundle kept its size
- A wrong type planted on purpose made `tsc` fail
- A draft of `arrayMove` that forgot an index check was caught by the current tests
