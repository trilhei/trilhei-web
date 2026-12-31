# Trilhei Web: the app in the new repository

**Status:** part 1 in progress
**Approval:** Dec 30, 2026 (decision 76). The name (decision 57), the repositories (58), TypeScript (62), the automatic checks (63) and running next to the previous app (64) had already been chosen. The other answers are in decisions 65 to 75. Work and code rules are in [spec 14](14-engineering-rules.md)

## Problem

The app grew in a course repository, with a temporary name and address. Changing everything in place, with data in use, would leave the person without a good version to go back to if something went wrong.

**Smallest version that solves it:** a new repository with the same app, built in steps, while the previous one stays live.

## Goals

- Have the app in `trilhei-web`, with its own name, history, checks and documents
- Check the new app against the previous one before trusting it with data
- Move the data only once, without losing any
- Have TypeScript in the rules and formats before the server exists
- Use the same English names in the code, the data and the server
- Serve people who read English and people who read Portuguese

## Out of scope

| Item | Why it stays out |
| ---- | ---------------- |
| Any other new feature or visual change | Apart from the language and the way of updating, any difference between the two apps is an error |
| Translating study content | There are 665 cards, and understanding the question matters more than practicing the language. Only the interface changes. Questions in English can come later, with their own spec |
| Own domain | It comes when Trilhei becomes a product (decision 71) |
| Account and sync | They are in [spec 8](08-account-and-sync.md) |
| Server | It is in [spec 13](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md) |
| CloudFront and S3 | The app stays on Vercel until it has its own domain (decision 71) |

## What happens to the previous repository

Nothing is lost. It changes role in three moments (decision 64):

| Moment | `curso_react_yt` and its address | `trilhei-web` |
| ------ | -------------------------------- | ------------- |
| Building (parts 1 to 3) | Live, with the person's data. It is the version in use | At a test address, only with sample data |
| Switch (part 4) | Live, with the data from the day of the switch | At the free address, with the data moved by Export and Import |
| After (part 5) | Archived: it can be read, and nothing changes | The only version that evolves |

**While building, the previous app only receives fixes** for errors that lose data or prevent its use, and the same fix goes into the new one. A feature made in both places would cost twice and get in the way of the comparison.

**The switch goes one way only.** Trilhei opens files from the previous app, and the previous app does not open files from Trilhei, because the saved names become English (decision 70).

## Principles that change

The [constitution](../constitution.md) only changes with approval. These texts were accepted and enter it with the delivery of each one (decision 76):

| Principle | Before | Accepted text |
| --------- | ------ | ------------- |
| 4. The person decides | The app only changes version when they accept | The app never completes or deletes a task by itself. A new version enters by itself at the next opening, never while the app is in use |
| 8. Two languages | The app speaks English. Conversation, documents and commits are in Portuguese | The app speaks English and Portuguese, and the person chooses. Code, documents, commits and branch names are in English. Conversation, PR descriptions and the summary for each approval are in Portuguese |

The part of principle 8 about code and documents already applies. The part about the screen enters with part 3.

## Who takes part

| Who | What they do |
| --- | ------------ |
| Person who uses it | Works in the previous app while the new one is built, and then moves the data |
| Person responsible | Approves each part, creates the organization, tests on an Android phone and asks for each merge |
| Agent | Writes tests, code and documents inside the approved plan |

## Use cases

### UC-01: Check the new app against the previous one

- **Who:** person responsible
- **Starts when:** a part ends and is at the test address
- **Main path:** 1. Exports a file from the previous app. 2. Imports it at the test address, in a private window. 3. Goes through the screens in both, side by side. 4. Exports from the new one and compares it with the first file, already converted to the new format
- **If something goes wrong:** a difference becomes a recorded error with the step and what was expected, and the part is not accepted
- **Ends when:** the data is the same and no difference is open

### UC-02: Move the data to Trilhei

- **Who:** person who uses it, once on each device
- **Starts when:** part 4 is live
- **Main path:** 1. Finishes the running focus. 2. Exports from the previous app. 3. Opens Trilhei and imports. 4. Checks the preview with the amounts. 5. Confirms with "Replace", because the app is empty. 6. Installs the new one
- **If the file is not accepted:** nothing changes in the new app, the message says why, and the previous one stays in use
- **If the new one already has data:** the person chooses between "Merge" and "Replace", as today
- **Ends when:** the amounts match and the new app is installed

### UC-03: Go back to the previous version

- **Who:** person responsible
- **Starts when:** a new version of Trilhei has a serious problem
- **Main path:** 1. Goes back to the previous deployment in the hosting. 2. Whoever opens the app gets the previous version, with the data on the device. 3. The fix enters as a new version
- **If the version with the problem changed the saved format:** the previous one has to be able to read the new format. So a format change takes two releases: the first learns to read it, and the second starts to write it
- **Ends when:** the app opens with all the data, and the error has a test

### UC-04: Fix a serious error while building

- **Who:** agent, at the request of the person responsible
- **Starts when:** an error loses data or prevents the use of the previous app
- **Main path:** 1. Writes in the previous app a test that reproduces the error. 2. Fixes and releases. 3. Takes the same test and the same fix to `trilhei-web`, with the link of the first PR
- **If the error does not exist in the new one:** only the test is taken
- **Ends when:** the test passes in both

### UC-05: Convert a stage to TypeScript

- **Who:** agent
- **Starts when:** the previous stage is in `main`
- **Main path:** 1. Confirms that every test passes. 2. Changes the extension, writes the types and moves the names to English, in separate commits. 3. Runs types, tests and build. 4. Opens the PR with the bundle size before and after
- **If a test breaks:** in the test, only names, imports and saved fields change. The case and the expected result stay the same, and a different result is a conversion error
- **If an old error appears:** it is noted and becomes a separate PR
- **Ends when:** no file of the stage is in JavaScript, and the number of tests did not go down

### UC-06: Change the language

- **Who:** person who uses it
- **Starts when:** the app opened in a language they do not want
- **Main path:** 1. Opens the gear menu. 2. Chooses "English" or "Português", each written in its own language. 3. The screen changes at once
- **If a focus is running:** it continues, without losing time
- **Ends when:** the choice also applies the next time the app opens on that device

## Deliveries

| Part | What gets in | Real data? |
| ---- | ------------ | ---------- |
| 1 | Repository in the organization, with the current code, the checks, a protected `main` and a test address | No |
| 2 | TypeScript and English names in all the code and data, from the base to the screen | No |
| 3 | English and Portuguese on the screen | No |
| 4 | Name, free address, automatic update and moving the data | Yes |
| 5 | Closing the previous repository | Yes, in the new app |

### TypeScript order

In the end, all the code is in TypeScript: the app, the tests and the configuration. The conversion goes from the base to the screen, and each stage only uses types that already exist.

| Stage | What is converted | Size in `src/` | Why in this position |
| ----- | ----------------- | -------------- | -------------------- |
| 1. Base | TypeScript configuration, `src/lib/` and `src/hooks/` | 4 files, 116 lines | They depend on nothing. They serve to set up the checks |
| 2. Formats and rules | Files without React in `tasks`, `metas`, `pomodoro` and `focos`, with `cards/revisao.js`, which `tasks` uses. Then those in `cards`, `backup`, `sons`, `tema` and `pwa` | 43 files, 2,646 lines | They define the data everything else uses and the server will receive |
| 3. State | Providers, contexts and hooks of each area | 16 files, 750 lines | They connect the rules to the screen |
| 4. Components | `src/components/` | 63 files, 3,684 lines | They get the types from the previous stages |
| 5. Pages and routes | `src/pages/`, `router`, `AppProviders` and `main` | 13 files, 1,059 lines | They put everything together |
| 6. Tests and tools | `tests/`, `pwa/plugin.js` and the Vite, Playwright and Tailwind configurations | 117 test files | Until here they only change names, imports and fields, so they show if the behavior changed |
| 7. Layers | The 18 imports that break the layers: 16 in screens, which start using a hook, and 2 in rules, which stop using storage | 14 files | It needs the types ready, for the change to be safe |

- **By layer:** `tasks` and `metas` use each other's rules, so converting a whole folder at a time would leave types missing. By layers, only `DesfazerProvider` uses something from a later stage.
- **Saved fields after the screens:** the names saved on the device and in the file change in one PR, between stages 5 and 6. A screen without types would read a renamed field as `undefined` and show nothing, without an error. Until then, the exported file is equal to the one of the previous app.
- **PR size:** each stage has one or more PRs. Stage 2 is split into the two groups of the table, and 4 and 6, by area.
- **Only types and names, in stages 1 to 6:** the PR does not change a rule or the look. The commit of the types comes before the commit of the names, so each can be reviewed alone. An error found on the way becomes a separate PR, with a test.
- **During the transition:** JavaScript and TypeScript live together, and both go through the same tests.
- **What stays in JavaScript:** `public/tema.js` and `pwa/sw.js`, which reach the browser without compilation, and `postcss.config.js`, which would need one more library.

### Names and format in English

- **Where they come from:** the [glossary](14-engineering-rules.md#glossary). `meta` becomes `goal` in the code, on the device, in the file and on the server
- **Trilhei file:** identifier `trilhei` and `version: 2`. The old one, `gerenciador-de-tarefas` with `versao: 1`, opens forever
- **A single converter:** it receives the old file and returns the new one, and lives in `backup`. The rest of the code does not know the old names
- **How it is proved:** before stage 2, the previous app generates sample files with every kind of data. They live in `tests/fixtures/` and are never edited
- **The person's cards:** the card file starts using English names, and the two formats accepted today are still accepted
- **Addresses:** `/resumo` becomes `/summary` and `/sobre` becomes `/about`
- **Existing ids do not change:** not those of tasks, nor those of cards, subjects and paths. Changing one would separate the card from its progress

### Two languages

- **How the app chooses:** Portuguese if the device language starts with `pt`, and English in the other cases. The choice in the menu wins over the device
- **Where the texts live:** one file per language, with the same keys and types. A missing translation breaks the type check
- **No new library:** the browser already formats dates and plurals with `Intl`
- **What changes together:** buttons, alerts, error messages, screen reader texts, titles of the app's paths, dates and the page language
- **What does not change:** study content stays in Portuguese in both interface languages. This includes questions, options, true or false sentences, flashcards, reasons for the answers and explanations of subjects and topics. What the person wrote also stays as it is
- **English names in the code do not translate content:** the field name changes, like `pergunta` to `question`, and never the text inside it

## App architecture

Each layer only imports the ones below. A rule does not know React exists, and a screen does not know where the data is stored.

| Layer | Where | Can import | Cannot |
| ----- | ----- | ---------- | ------ |
| Page | `src/pages/`, `router` | Components, state and rules | Storage |
| Component | `src/components/` | Other components, state and rules | Storage and page |
| State | Providers, contexts and hooks of each area | Rules, storage and base | Page. Component, only `DesfazerProvider` |
| Storage and browser | `storage` of each area, and the files that talk to the browser: `alertas.js`, `tocador.js` and `aviso.js` | Rules and base | React |
| Rule | The other files of each area | Other rules and base | React, storage, browser and network. The time arrives as a parameter |
| Base | `src/lib/`, `src/hooks/` | Only the base itself | Any area |

- **Checked by a test:** a test reads the imports and refuses the forbidden ones. It starts with the list of the 18 current cases, which can only shrink and ends empty in stage 7
- **Areas:** `tasks`, `goals`, `focuses`, `pomodoro`, `cards`, `sounds`, `theme`, `backup` and `language`. A new area needs a recorded decision
- **Not preparing what does not exist:** no network layer gets in before [spec 8](08-account-and-sync.md)
- **Device keys:** in English, with the new format. The address is new, so there is no old key to convert. After part 4, changing one of them needs a spec

## Quality requirements

| Quality | Limit | How to check |
| ------- | ----- | ------------ |
| Size | Main bundle up to 180 KB compressed. It was 174.81 KB when this was written. Only the language in use is loaded, and the other is stored for offline use | Build in the checks |
| Language | Both versions fit on the screen from 320 px | Browser tests in both languages |
| Offline use | The app opens and saves after the first visit | Browser test |
| Accessibility | Contrast of 4.5 to 1, 40 px buttons, everything by keyboard and from 320 px | `visual.spec.js` and tests by role and name |
| Privacy | No request to another address | Browser test and CSP |
| Security | The same headers as today, or stricter | `vercel.json` test |
| Browsers | Chrome, Edge and Safari, in the current and previous versions, on desktop and phone | Playwright in all three, and a real Android before part 4. There is no iPhone to test: the first guest with one checks installation and offline use, and until then this is said to be untested |

## Assumptions and doubts

| Assumption / decision | Choice | Reason | Confirmed? |
| --------------------- | ------ | ------ | ---------- |
| Previous repository | Stays live while building | It serves as a backup and for comparison | y |
| Owner of the repositories | An organization, with both public | Decision 58 | y |
| TypeScript | Strict, in all the code and in stages, starting with the base | Decision 62 | y |
| Starting point | The current code, with the commit history | It brings the 993 tests and the 187 browser ones, which show if something changed | y |
| Authorship in the new history | Only the private GitHub e-mail | The repository is born public | y |
| New features while building | They wait for part 4, except the two languages and the automatic update | It keeps both apps comparable | y |
| Order | TypeScript, then translation, then the switch to the new address | A conversion error appears without affecting data in use, and texts leave the screens already typed | y |
| Address | Free, on Vercel. The own domain, `trilhei.app.br`, only when it becomes a product | Decision 71. A `vercel.app` address [cannot move to CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html), so the app changes address one more time. By then the data already syncs | y |
| Names in the code and in the saved format | English, changed together with TypeScript | Decision 70 | y |
| Files from the old app | Accepted forever | Decision 70 | y |
| Languages | English and Portuguese, from the device and with a switch in the menu | Decision 69 | y |
| Update | A new version enters at the next opening | Decision 72 | y |
| Name of the free address | `trilhei.vercel.app` | It did not answer on Dec 30, 2026, and is only guaranteed when the project is created. If it is taken, the person chooses another | y |
| Time side by side after the switch | 30 days of use with no problem | It covers a cycle of goals and long reviews | y |
| Previous repository after being archived | Public or private, decided in part 5 | It only matters when it is no longer used | y |
| Icon and colors | The current ones, with the new name | The request was to change the name | y |
| Short name on the phone | "Trilhei" | It fits under the icon | y |
| Name of the exported file | `trilhei-YYYY-MM-DD.json` | It separates the files of the two apps | y |
| Formatting tool | Chosen at the start of part 2 | It enters in the same PR as the configuration, so the code changes shape only once | y |

Everything in this table was accepted on Dec 30, 2026 (decision 76).

## User stories

### P1: The same app, in a new repository

**Story**: As the person responsible for the project, I want the app in its own protected repository, to evolve without risking the version in use.

**Acceptance criteria**:

1. The system SHALL have in `trilhei-web` the same code and the same tests as the previous repository, all passing
2. The system SHALL show in the history only authorship with the private GitHub e-mail
3. WHEN a PR is opened, the system SHALL run lint, tests, build and browser
4. IF one of the jobs fails, THEN the system SHALL block the merge into `main`
5. The system SHALL refuse a direct push and a forced push to `main`
6. IF a secret appears in a commit, THEN the system SHALL refuse the push
7. WHILE the address is a test one, the system SHALL ask search engines not to list it
8. WHILE the address is a test one, the system SHALL warn on every screen that the data there can be deleted

**Independent test**: a PR with a test broken on purpose cannot be merged, and the previous app still opens with its data.

### P1: Types in the rules and data

**Story**: As the person who maintains the app, I want a wrong format to show up in the editor, so I do not find the error with someone's data.

**Acceptance criteria**:

1. WHEN a PR is opened, the system SHALL check the types with `tsc --noEmit`
2. The system SHALL use strict mode, and each `any` SHALL have the reason written next to it
3. WHEN data is read from the device or a file, the system SHALL still go through the `normalizar` functions
4. WHEN a stage is converted, the system SHALL pass the same test cases, with the same expected results
5. The system SHALL keep the main bundle at 180 KB compressed or less
6. WHEN stage 6 ends, the system SHALL refuse new JavaScript files outside the three exceptions of the [order](#typescript-order)
7. WHEN a sample file from the old app is converted, the system SHALL keep every item, id, date and text
8. WHEN part 2 ends, the system SHALL have old names only in the converter, the messages and the sample files

**Independent test**: changing the type of a task field in a copy makes the checks fail.

### P1: Clean layers

**Story**: As the person who maintains the app, I want each layer to have one role, to change where the data comes from without touching the screens.

**Acceptance criteria**:

1. IF a file imports a forbidden layer, THEN the system SHALL fail in the checks, with the name of both files
2. The system SHALL accept only the exceptions in the list, and a PR SHALL only shrink it
3. WHEN stage 7 ends, the system SHALL have an empty exception list, apart from `DesfazerProvider`
4. WHEN stage 7 ends, the system SHALL pass the same browser tests

**Independent test**: in a copy, importing `storage` in a component makes the checks fail.

### P1: The app in my language

**Story**: As a guest, I want to use the app in Portuguese, while someone else uses it in English to practice.

**Acceptance criteria**:

1. WHEN the app opens for the first time on a device in Portuguese, the system SHALL show the texts in Portuguese, and in English for other languages
2. WHEN the person changes the language, the system SHALL change the screen without reloading and save the choice on the device
3. IF a translation is missing, THEN the system SHALL fail in the checks, with the name of the text
4. WHEN the language changes, the system SHALL also change dates, plurals, screen reader texts and the page's `lang` attribute
5. WHEN the interface is in English, the system SHALL still show all study content in Portuguese, marked with that language for the screen reader
6. The system SHALL keep the person's texts as they wrote them
7. WHEN the person changes the language offline, the system SHALL show the screen in the chosen language

**Independent test**: the browser tests of the main screens pass in both languages.

### P1: A new version without interrupting

**Story**: As a person who uses the app every day, I want the new version without having to accept it or lose what I am doing.

**Acceptance criteria**:

1. WHEN there is a new version, the system SHALL download it without showing a notice
2. WHEN the person opens the app after the download, the system SHALL open the new version, with the same data
3. WHILE the app is open in any tab, the system SHALL keep the version in use in it
4. IF the download fails, THEN the system SHALL stay on the current version and try again at the next opening

**Independent test**: with a focus running, releasing a new version does not change the screen. After closing and opening, the version is the new one.

### P1: Name, address and data

**Story**: As a person who uses the app every day, I want to move to Trilhei and find everything there.

**Acceptance criteria**:

1. The system SHALL show "Trilhei" in the title, in the installed app and in the messages, with no "Task Manager" on any screen
2. WHEN a file exported by the previous app is imported, the system SHALL accept it, even with the old identifier, `gerenciador-de-tarefas`
3. WHEN the import ends, the system SHALL have the same tasks, focuses, goals, cards, reviews, answers and preferences
4. IF the file is refused, THEN the system SHALL keep what was there before and say why
5. The system SHALL keep the previous app live, unchanged, until the end of the time side by side
6. WHEN Trilhei releases a format change, the previous Trilhei version SHALL be able to read what the new one writes
7. WHEN the app is opened for the first time at the new address, with no data, the system SHALL show how to bring the data from the old app
8. IF there is no room for part of the file, THEN the system SHALL say what got in and what was left out, and accept the same file again
9. WHEN the person imports or starts using the app, the system SHALL stop showing that notice

**Independent test**: exporting from the previous app, importing in the new one and exporting again gives the same content as the converted old file, apart from the export date.

### P2: Close the previous repository

**Story**: As the person responsible for the project, I want a single version to maintain, without losing the story of how it began.

**Acceptance criteria**:

1. WHEN the time side by side ends with no open problem, the system SHALL have a notice in the old README with the link to the new one
2. The system SHALL leave the old repository archived, without deleting it
3. WHEN the person opens the old address, the system SHALL show the app with the data from that address and the way to the new one

**Independent test**: opening the old address on a device that has not moved its data still allows exporting.

## How the two apps are compared

| What | How |
| ---- | --- |
| Behavior | The same tests, unit and browser, pass in both |
| Data | The same file is imported in both, and the converted old one is equal to the new one |
| Screen | Side by side, in phone and desktop sizes |
| Size | Size of the main bundle, measured in the build |

## Edge cases

- The color theme, the language, the chosen noise and the running timer [are not in the backup](../architecture.md#data-in-localstorage). The person chooses theme and noise again and moves with no focus running
- WHEN the person uses the app on two devices, the system SHALL require the move on each, because the data does not sync yet
- IF the app stays open for days, THEN the system SHALL stay on the version in use until it is closed. If the server no longer accepts it, the rule for an [old version](08-account-and-sync.md#old-app-versions) applies
- WHILE the person keeps using the old address after the move, the system SHALL allow importing again with "Merge"
- The app installed on the phone points to the old address. The person installs the new one and only removes the old one after checking the data
- IF the exported file is over 5 MB, THEN the system SHALL refuse it with the reason, as today, and this SHALL be solved before the switch

## Sweep of what usually stays implicit

| Dimension | Answer |
| --------- | ------ |
| Input validation | `normalizar` on every reading (WEB-02.3, WEB-03.2) |
| Failure midway | A refused file changes nothing (WEB-03.4), and lack of space says what got in (WEB-03.8) |
| Repeating the same action | Importing the same file with "Merge" repeats nothing, as today |
| Access and limits | Does not apply: there is no account or server |
| Two tabs | Today's locks stay, with the same tests |
| Data life cycle | Today's periods stay. The old app keeps its data until the person deletes it |
| Records and measurement | Does not apply: the app does not measure usage |
| Outside service | Only the hosting. Without it, the installed app still opens |
| State change | The three moments of each repository are in the table at the beginning |
| Personal data | It stays on the device. The file used in the move belongs to the person and does not go to the repository |

## Risks

| Risk | What reduces it |
| ---- | --------------- |
| Data lost in the move | Old app live, file kept and both compared |
| A serious problem after the switch, with no way back to the old app | Going back to the previous deployment, and a new format always read before it is written |
| Name and type changed in the same stage hide an error | Separate commits, and tests with the same expected results |
| The two apps drift apart | No new feature, and fixes taken to both |
| The conversion changes a rule | The test cases and the expected results do not change |
| The building does not end and both stay halfway | Each stage reaches `main` finished, and the previous app serves in the meantime |

## Requirement tracking

| Requirement | Story | Part | Status |
| ----------- | ----- | ---- | ------ |
| WEB-01 | P1: The same app, in a new repository | 1 | In progress |
| WEB-02 | P1: Types in the rules and data | 2 | Pending |
| WEB-03 | P1: Name, address and data | 4 | Pending |
| WEB-04 | P2: Close the previous repository | 5 | Pending |
| WEB-05 | P1: Clean layers | 2 | Pending |
| WEB-06 | P1: The app in my language | 3 | Pending |
| WEB-07 | P1: A new version without interrupting | 4 | Pending |

## Success criteria

- The data after the move is the same as before
- 30 days of use at the new address without losing data
- The layer exception list is empty, apart from `DesfazerProvider`
- All the code in TypeScript, apart from the three exceptions, with no test deleted or loosened
