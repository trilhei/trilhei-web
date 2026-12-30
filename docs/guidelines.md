# Guidelines

How to write code in this project. The limits of what an AI assistant can do are in [`CLAUDE.md`](../CLAUDE.md), and the map of the code is in [`architecture.md`](architecture.md).

## Where each thing goes

| What it is | Where it goes |
| ---------- | ------------- |
| Business rule (math, dates, validation) | A pure function in the folder of its subject: `src/tasks/`, `src/pomodoro/`, `src/focos/`, `src/backup/` |
| Change to the task list | An action in `src/tasks/tasksReducer.js`, exposed by `useTasks` |
| Reading and writing in the browser | The `storage.js` of the folder |
| Clock, events and effects | Provider or hook |
| Looks and clicks | Component in `src/components/`, with no business rule inside |
| Screen with an address | `src/pages/`, with the route in `src/router.jsx` |

## Code

- A pure function receives the time as a parameter. `Date.now()` and `new Date()` with no argument stay in providers, hooks and components.
- Whatever uses localStorage receives `storage` as a parameter, so a test can pass another one.
- Reading from the browser never trusts the content: it validates, uses the default when something is missing and never breaks the screen.
- A failure to save tasks is shown to the person. No error disappears in silence when data could be lost.
- New state is always a copy. A value that can be computed from the tasks does not become another state.
- An effect that creates an interval or listens to an event returns the cleanup.
- Existing names stay in Portuguese until their file is converted to TypeScript (decision 70). A new file is born with English names from the [glossary](specs/14-engineering-rules.md#glossary). Follow the style of the file you are editing, including quotes and semicolons.
- A comment only explains a reason the code does not show.
- Reuse what exists before creating: `Button`, `Input`, `PageHeader`, `SortableList`, `src/lib/datas.js`.
- Change only what the task asks for. An improvement found on the way is reported, and becomes another commit or another branch.

## Interface and accessibility

- Every text on the screen, in an alert or for a screen reader is in English, with correct singular and plural. Saved values (`alta`, `semanal`) stay in Portuguese until decision 70 is delivered.
- Dates on the screen use `mesEDia()`, as in "Dec 23".
- It works from 320 px wide to a desktop, with no sideways scrolling.
- Every icon-only button has an `aria-label`, and the icon has `aria-hidden="true"`.
- Everything done with the mouse can also be done with the keyboard, with visible focus.
- Colors come from the names in `tailwind.config.js`, with the values of each theme in `src/index.css`: `tinta` for text, `cartao` for blocks, `destaque` for what is selected, `sobre` for text over a color, `tomate` for focus and overdue, `folha` for completed, `ambar` and `ceu` for medium and low priority, and `painel` for the running focus. `white` and fixed colors are forbidden, because they break in dark themes. Text has a contrast of 4.5 to 1, and buttons have at least 40 px. The test `visual.spec.js` checks both.
- People who ask for less motion on their device see no animation or transition. A single rule in `src/index.css` takes care of it, and `visual.spec.js` checks it.
- Color is never the only information: the priority dot also has text.
- A new element, on any screen, follows ["Simple on screen"](constitution.md#simple-on-screen). On the main screen, it also has to help choose or keep the focus. A new part of the app goes in `BarraDoApp.jsx`, and a setting goes in the gear menu.

## Security and privacy

- The person's text is shown by React as text. `dangerouslySetInnerHTML`, `innerHTML` and `eval` are forbidden.
- No data leaves the device: no external request, usage tracking, font or script from another site.
- The CSP in `vercel.json` is never loosened for a feature to pass. Find another way.
- An imported file has a size limit, is validated and goes through `normalizar()`.
- Passwords, tokens, `.env` and personal data never go into code, tests, commits or PRs.

## Tests

- The test comes before the code and fails for the right reason before the implementation.
- A bug fix starts with a test that reproduces the bug.
- The test checks what the person sees or what is saved, not internal details.
- A test is never deleted, skipped or loosened to pass. If the behavior changed on purpose, the commit explains it.
- A flaky test is investigated until the cause is found. Repeating until it passes is not a fix.
- To check that a test really protects, break the rule on purpose in a copy and see the test fail.

## Ready when

- [ ] It solves the requested problem and respects ["Simple on screen"](constitution.md#simple-on-screen): nothing extra and nothing that holds the person
- [ ] Tasks in the old format still open
- [ ] At the end of the delivery, `npm test`, `npm run lint` and `npm run build` with no errors, and `npm run test:e2e` if the change appears on the screen
- [ ] The four jobs of the automatic checks passed in the PR
- [ ] Checked in the browser, in desktop and phone sizes
- [ ] Documents updated in the same PR
- [ ] What was not tested is said plainly
