# Trilhei

A task app that helps you decide where to focus now, work on one thing at a time and review what you study. Built with React 19 and Vite, and deployed on Vercel. It has no server: tasks stay in the browser and never leave the device.

The name on the screen is still "Task Manager". It changes together with the final address ([spec 12](docs/specs/12-trilhei-web.md)).

## What it does

**Choose the focus**

- Splits the list into "Today" and "Later", and shows how much of the day is done. What was left open stays in Today the next day.
- Accepts a due date. What is due that day or overdue goes to Today by itself.
- Plans the day and reorders tasks and steps by dragging, with mouse, touch or keyboard.

**Work on one task**

- Title, description, steps, priority, estimate, due date, repetition and a Pomodoro timer, with focuses from 5 to 30 minutes.
- Background noise during the focus (Pink, White or Brown), generated on the device.
- The timer keeps running when the screen changes or reloads. At the end, it beeps, sends a notification and vibrates on Android. With the phone screen off, the alert only arrives when you go back to the app.

**Keep the routine**

- Repeats tasks every day, on weekdays, every week or every month.
- Goals with steps and a daily pace, in `/goals`. The step of the day appears in Today.
- The weekly summary (`/summary`) shows focus time and what was completed.

**Remember what you studied**

- `/review` has 665 ready-made cards, in Portuguese, about networks, Docker, Git, software engineering, databases, cloud, security, languages and more, in three levels.
- Answer as flashcards, multiple choice or true or false, always with the reason for each option.
- Each card comes back after 1, 3, 7, 15, 30 and 60 days, depending on the answer.

**Protect the data**

- "Undo" is available for 8 seconds after deleting.
- The gear menu exports a JSON backup and imports it, merging with the list or replacing everything.

It can be installed on the home screen and opens offline after the first visit.

The full rules of each feature are in [`docs/product.md`](docs/product.md), and what comes next is in [`docs/roadmap.md`](docs/roadmap.md).

## Running locally

You need Node 22 (the `.nvmrc` file pins the version).

```bash
nvm use
npm install
npm run dev
```

To see the test site notice, run `VITE_TEST_SITE=true npm run dev`.

## Tests

```bash
npm test
```

Tests use Vitest, Testing Library and jsdom, and live outside `src/`:

| Folder | What is in it |
| ------ | ------------- |
| `tests/unit/` | Pure rules and hooks |
| `tests/integration/` | Components, pages and routes, rendered as the user sees them |
| `tests/helpers/` | Utilities shared by the tests |
| `tests/e2e/` | End-to-end tests with Playwright, in a real browser |

```bash
npm run test:e2e
```

End-to-end tests open a real browser against the production build, with the same security headers as Vercel. They run in three profiles: `desktop` (Chrome), `android` (Pixel 7) and `iphone` (Safari/WebKit, touch).

The first time, download the browsers with `npx playwright install chromium webkit`. On Linux, WebKit also needs system packages: `sudo npx playwright install-deps webkit`. The report of a run is in `playwright-report/` (`npx playwright show-report`).

Inside the tests, app code is imported through the alias `@/`, which points to `src/`.

## Automatic checks

Every PR goes through four jobs in GitHub Actions (`.github/workflows/ci.yml`), which run at the same time. `main` only accepts a PR when all four pass.

| Job | Command |
| --- | ------- |
| Lint | `npm run lint` |
| Tests | `npm test` |
| Build | `npm run build` |
| Browser | `npm run test:e2e`, in all three profiles |

When the Browser job fails, the Playwright report stays on the run page for 7 days, in `playwright-report`.

## Deploy

Vercel deploys on every push to `main`. `vercel.json` returns `index.html` for any path, so opening `/task/<id>` directly does not give a 404; always revalidates `sw.js`, so nobody is stuck on an old version; and sends the security headers. `npm run preview` sends the same headers, to check them locally.

While the address is a test one, the build receives `VITE_TEST_SITE=true`, which shows a notice on every screen, and the `X-Robots-Tag: noindex` header keeps the site out of search engines.

## Suggestions and bugs

Open an [issue](https://github.com/trilhei/trilhei-web/issues/new/choose) and choose "Suggestion" or "Bug". The page is public, so do not include personal data.

## Documents

| File | What is in it |
| ---- | ------------- |
| [`docs/constitution.md`](docs/constitution.md) | Project principles and which document wins when two disagree |
| [`docs/product.md`](docs/product.md) | The problem the app solves, the rules of each feature and what stays out |
| [`docs/architecture.md`](docs/architecture.md) | Map of the code, data format and known pitfalls |
| [`docs/guidelines.md`](docs/guidelines.md) | Code, interface, security and test standards |
| [`docs/decisions.md`](docs/decisions.md) | Decisions and their reasons |
| [`docs/roadmap.md`](docs/roadmap.md) | What comes next and in what order |
| [`docs/specs/`](docs/specs/README.md) | What was approved before each delivery |
| [`CLAUDE.md`](CLAUDE.md) and [`AGENTS.md`](AGENTS.md) | Working rules for AI assistants |
