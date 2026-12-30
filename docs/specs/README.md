# Specs

What was approved before each delivery. To know how the app works today, read [`docs/product.md`](../product.md). The order of what comes next is in [`docs/roadmap.md`](../roadmap.md).

| No. | Spec | Requirements | Status |
| --- | ---- | ------------ | ------ |
| 8 | [Account and sync](08-account-and-sync.md) | 6 | Approved |
| 12 | [Trilhei Web: the app in the new repository](12-trilhei-web.md) | 7 | Part 1 in progress |
| 14 | [Rules shared by both repositories](14-engineering-rules.md) | 3 | Approved |

Spec 13, about the server, moves to `trilhei-api` when that repository exists. Until then, it is in the [original version, in Portuguese](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md).

**Already delivered, in Portuguese:** each one is a record of its time.

| No. | Spec |
| --- | ---- |
| 1 | [Task app improvements](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/01-task-basics.md) |
| 2 | [Persistent timer and task details](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/02-persistent-timer.md) |
| 3 | [Directing the focus](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/03-daily-focus.md) |
| 4 | [Daily routine in English](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/04-daily-routine.md) |
| 5 | [Focus sounds and session alerts](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/05-focus-sounds.md). Parts 1 and 2 |
| 6 | [Study support](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/06-study-support.md) |
| 7 | [Review cards](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/07-review-cards.md) |
| 9 | [Goals with a daily pace](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/09-goals.md). Parts 1 to 3. Part 4 waits for the server |
| 10 | [Answer history and timeouts](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/10-answer-history.md) |
| 11 | [Knowledge paths](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/11-learning-paths.md) |

## How to read

- **Acceptance criteria** follow [EARS](#criteria-and-tests), with fixed words.
- **"Confirmed?"** with `y` was answered by the person. With `n`, it was a choice of the assistant, accepted with the whole text and not confirmed one by one.
- **P1, P2 and P3** are the priority, and **AC** is the number of the acceptance criterion.

## Criteria and tests

A criterion says the rule, and a test shows one example of it. Criteria use EARS (Easy Approach to Requirements Syntax), and new tests use Given, When, Then.

| When the rule applies | Criterion |
| --------------------- | --------- |
| Something happens | WHEN [event], the system SHALL [response] |
| While a state lasts | WHILE [state], the system SHALL [response] |
| Something goes wrong | IF [problem], THEN the system SHALL [response] |
| Only where a condition exists | WHERE [condition], the system SHALL [response] |
| Always | The system SHALL [response] |

The plan turns each criterion into at least one test. **Given** is the state before, which a criterion says with WHILE or WHERE, or leaves to the story. **When** is the event or the problem in the IF. **Then** is what SHALL happen. Example, with `WEB-03.4`:

- **Criterion:** IF the file is refused, THEN the system SHALL keep what was there before and say why
- **Given** an app with 3 tasks
- **When** the person imports a file that is not a backup
- **Then** the 3 tasks are still there, and the screen says the file is not a backup of the app

## Questions before the spec

A new feature starts with questions to whoever asked for it. The spec is only written when no doubt that changes the result is left (decision 56).

- **One question at a time**, objective, with the recommended answer and the reason. The answer decides the next one.
- **What the code or the documents answer is not asked.** Read first.
- **The idea itself is questioned:** does it solve the problem? Does something we already have solve it? What is the smallest version?
- **What appears on the screen is shown with real content**, before and after each action. A description like "shows one of the options" allows two readings, and an example allows only one.

| Subject | What has to be clear |
| ------- | -------------------- |
| Problem | Who has it, when it happens and what they do today without the feature |
| Use | Where it starts, what the person does and when it ends |
| Screen | What appears at each moment and what stays out |
| Rules | Limits, values and what happens on error |
| Edges | Empty, first use, many items and old data |
| Data | What is saved and why |
| Out of scope | What does not get in now |
| Success | How to know it solved the problem |

At the end, summarize what was understood and ask for confirmation. The answers go to "Assumptions and doubts". A choice of the assistant that changes what the person sees is asked before approval, and does not stay with `n`.

A fix skips the questions when the rule is clear. If the rule allows two readings, ask and also fix the spec.

## New spec

1. Write in one sentence the problem it solves and the smallest version that solves it on the screen ([constitution](../constitution.md#simple-on-screen)). If the sentence does not come out, the spec does not start.
2. Create `NN-short-name.md`, with the next number, in English.
3. Include problem, goals, out of scope, assumptions, stories with acceptance criteria, edge cases and requirement tracking.
4. Do not write anyone's name, contact or life details: the repository is public.
5. After approval, write the [plan](../plans/README.md) and only start the code when it is accepted.
6. When a decision changes something already delivered, add a line in "What changed later", a table at the start of the spec, without rewriting the old text. The exception is an ambiguous text: fix it and say so in the line. For the specs that stayed in Portuguese, record the decision and update `docs/product.md`.
