# Constitution

The principles that stay the same from one delivery to the next. Every spec, decision and line of code has to respect them.

## Principles

1. **Focus comes first.** The app helps a person choose where to put their energy, keep the focus and remember what they studied. A feature only gets in if it will be used and serves one of these three moments. The person comes in, does what they came to do and goes back to the activity: the app never tries to hold them on the screen. The section "Simple on screen" says how this applies.
2. **No task is ever lost.** Old tasks open in every new version. Deleting a task can be undone, and replacing the list asks for confirmation.
3. **The data belongs to the person.** It stays on their device. The app does not send data, does not measure usage and loads nothing from other sites.
4. **The person decides.** The app never completes or deletes a task by itself, and it only changes version when they accept. `main` only receives a merge they asked for.
5. **It works for everyone.** From 320 px to a desktop, with mouse, touch or keyboard, with readable contrast and no motion for those who prefer it that way.
6. **Simple to maintain.** Rules live in pure functions, with no server and no new library that was not explained and approved.
7. **Test before code.** Every acceptance criterion has a test. What was not tested is said clearly.
8. **Each language in its place.** The app speaks English. Code, documents, commits and branch names are in English. Conversation, PR descriptions and the summary for each approval are in Portuguese.

Principles 3, 4, 6 and the interface part of 8 have approved changes in specs [8](specs/08-account-and-sync.md#principle-that-changes), [12](specs/12-trilhei-web.md#principles-that-change) and [13, in Portuguese](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md#princípio-que-muda). Each new text enters here in the same PR that changes the behavior (decision 76).

## Simple on screen

This is the only place that defines the rule. The other documents point here (decision 44).

**Why it exists:** social networks are built to keep people looking. Here the attention belongs to the task, the goal and the study, and the aim is to learn and improve.

| Subject | Rule |
| ------- | ---- |
| What appears | Only what the person needs for the action at that moment, on any screen. Options, animations and decoration nobody asked for stay out |
| New feature | It starts from the problem, in one sentence, and the person sees the smallest version that solves it |
| Holding the person | Forbidden. This includes points, medals, rankings, streaks, endless scrolling, content that starts by itself and messages to bring them back |
| Notifications | Only from a session the person started or an alert they turned on |
| Progress | It can appear as information, like "2 of 5 done" and the weekly summary. It never becomes a prize, a demand or a comparison with other people |
| Anything beyond the request | It only gets in if it teaches or helps with a task, a goal or a review. It takes little space, can be ignored and never interrupts a focus |
| Measure of success | The activity done and the content remembered. Time inside the app is never a goal |
| What does not appear | The rule is about the screen. It does not allow cutting validation, security, accessibility, tests or data protection. New data that does not appear needs a reason, and the person decides |

## Which document wins

When two documents disagree, the higher one wins:

| Order | Document | What it answers |
| ----- | -------- | --------------- |
| 1 | `docs/constitution.md` | What can never be broken |
| 2 | [`docs/decisions.md`](decisions.md) | What was decided and why. A newer decision wins over an older one |
| 3 | [`docs/product.md`](product.md) | How the app behaves today |
| 4 | [`docs/architecture.md`](architecture.md) and [`docs/guidelines.md`](guidelines.md) | How the code is organized and written |
| 5 | [`docs/specs/`](specs/README.md) | What was approved for each delivery, as a record of its time |
| 6 | [`docs/roadmap.md`](roadmap.md) | Where the app is going and in what order |

[`CLAUDE.md`](../CLAUDE.md) says how an AI assistant works here and follows this same order. If code and documents disagree, the difference is reported and fixed, never settled in silence.

## From request to release

1. **Questions:** a new feature is questioned before it is written, until no doubt that changes the result is left ([how to ask](specs/README.md#questions-before-the-spec)).
2. **Spec:** the answers become a text in `docs/specs/`, with problem, stories, acceptance criteria and what stays out. A small adjustment skips this step, and the rule changes directly in `docs/product.md`.
3. **Approval:** no code before the person accepts it.
4. **Delivery:** one branch and one PR per part, with the test written before the code.
5. **Check:** tests, lint, build and the screen in phone and desktop sizes.
6. **Release:** merge only on request, with the documents updated in the same PR.

## How to change this page

Only with the approval of the person responsible for the project, recorded as a new decision in `docs/decisions.md`.
