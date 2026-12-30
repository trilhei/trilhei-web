# Roadmap

Where the app is going and in what order. What it does today is in [`product.md`](product.md), and the detail of each item is in the [specs](specs/README.md).

## Direction

**Goal:** to be a tool that supports study and everyday tasks.

| Moment | Question the app answers | Status |
| ------ | ------------------------ | ------ |
| Choose | Where do I put my energy now? | Live |
| Focus | How do I stay on it and rest well? | Timer, sounds, alerts and messages are live |
| Learn | How do I not forget what I studied? | Ready-made cards, progress by topic, study tasks, goals and paths are live |

## Order of deliveries

One delivery at a time. A new feature waits until Trilhei is in use at its new address, except for the two languages. Until then, the previous app only receives fixes for serious errors (decision 64).

Numbers follow the original list, and only what is not finished is here. What is already live, items 1 to 9, 14 to 18 and 23 to 28, is in [`product.md`](product.md). Item 10, automatic checks and a protected `main`, is now part of 29.

| No. | Delivery | Spec | Status |
| --- | -------- | ---- | ------ |
| 29 | The same app in `trilhei-web` | [12, part 1](specs/12-trilhei-web.md) | In progress |
| 30 | TypeScript and English names in all the code, from the base to the screen | [12, part 2](specs/12-trilhei-web.md#typescript-order) | After 29 (decision 62) |
| 11 | Server base, in `trilhei-api` | [13, in Portuguese](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md) | Approved. Starts after the formats are in TypeScript |
| 33 | English and Portuguese on the screen | [12, part 3](specs/12-trilhei-web.md#two-languages) | After 30 (decision 69) |
| 31 | Name, free address and moving the data | [12, part 4](specs/12-trilhei-web.md) | After 33 |
| 12 | Sign in by invitation | [8, part 3](specs/08-account-and-sync.md) | After 11 and 31 (decision 65) |
| 13 | Sync tasks and focuses, with a daily backup | [8, part 4](specs/08-account-and-sync.md) | After 12 |
| 34 | Open to guests | [8, part 5](specs/08-account-and-sync.md#before-the-first-guest) | After 13 and the legal check |
| 35 | Sync goals, then cards and reviews | [8, parts 6 and 7](specs/08-account-and-sync.md) | After 13 |
| 32 | Close the previous repository | [12, part 5](specs/12-trilhei-web.md) | After both apps have run side by side (decision 64) |
| 21 | Server on AWS | No spec | After 30 days of sync with no problem (decision 71) |
| 36 | Own domain and app on CloudFront | No spec | When it becomes a product (decision 65) |
| 37 | Create cards from a text with AI | No spec | After 35 (decision 75) |
| 38 | Ask the AI about a card | No spec | Only if 37 is used |
| 39 | Chart of what the person still remembers | No spec | After 35. Uses the answer history |
| 19 | Rain and sea sounds | [5, part 3](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/05-focus-sounds.md) | Only if the noises are used |
| 20 | Instrumental music | [5, part 4](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/05-focus-sounds.md) | Only if the noises are used |
| 22 | Goal alert with the app closed | [9, part 4](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/09-goals.md) | Waiting for approval and a change in the constitution |
| 40 | Read the calendar when planning the day | No spec | Idea. Needs permission in Google or Outlook |
| 41 | Study content in English too | No spec | Idea. For now, questions are only in Portuguese (decision 69) |

**Still to test from what is live:** the focus sound with the phone screen off.

**Order of what comes next:** 29, 30 up to the formats, 11, the rest of 30, 33, 31, 12, 13, 34 and 35.

## What decides if an idea gets in

1. What problem does it solve, in one sentence?
2. Does it help choose, focus or learn?
3. Does nothing we already have solve it?
4. Does the problem show up in the routine, and not just once?
5. Does it fit without crowding the screen?
6. Does the person finish and go back to the activity, with nothing holding them in the app?
7. Does it work without sending data off the device?

Questions 5 and 6 follow ["Simple on screen"](constitution.md#simple-on-screen).

A problem that does not fit in one sentence, or a "no", keeps the idea out or asks for a new decision in [`decisions.md`](decisions.md).
