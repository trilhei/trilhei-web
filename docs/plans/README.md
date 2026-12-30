# Plans

The [spec](../specs/README.md) says what the app has to do. The plan says how to build it, in what order and with which tests. No code starts before the plan is approved.

| Plan | Spec | Status |
| ---- | ---- | ------ |
| [Trilhei Web, part 1, in Portuguese](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/plans/trilhei-web-setup.md) | [12](../specs/12-trilhei-web.md) | In progress |
| [TypeScript and English names](typescript-and-english-names.md) | [12, part 2](../specs/12-trilhei-web.md#typescript-order) | Approved on 2026-12-30, in progress |

Plans already delivered are in the [original folder, in Portuguese](https://github.com/trilhei/trilhei-web/tree/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/plans).

## What a plan has

- The spec it implements, the files that change and the tasks in order
- For each task, the test that has to fail first, as [Given, When, Then](../specs/README.md#criteria-and-tests), the command that checks it and what is expected
- What needs the person, and what cannot be tested
- During a task, only the tests of what changed run. At the end of the delivery, everything runs (decision 36)
