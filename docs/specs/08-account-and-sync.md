# Account and sync

**Status:** approved, not built yet. It comes after the [new app](12-trilhei-web.md) (decision 65)
**Approval:** Dec 30, 2026 (decision 76). Python with FastAPI (decision 29), the two repositories (58), the server pattern (59) and the account and sync rules (65 to 68 and 73) had already been chosen. The server base is in [spec 13](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md)

## Problem

The data is stuck on one device. Whoever uses a phone and a computer has to export and import by hand, and card review would lose its meaning: an answer given on the phone would not reach the computer. There is also no backup if the device is lost.

## Goals

- See the same tasks and focuses on all of the person's devices. Later, goals and cards
- Serve the person responsible and up to 10 adult guests
- Keep anyone else from reading or changing this data
- Keep using the app offline, without waiting for the server
- Serve as study: each part small, explained and with tests that show what it guarantees

## Out of scope

| Item | Why it stays out |
| ---- | ---------------- |
| Open sign-up | Only invited people get in. Opening to the public needs another spec, with protection against abuse and a legal review |
| Signing in with Google or another network | It depends on another company, and whoever has no account there would be left out |
| Recovering the password by e-mail | It needs an e-mail service. With up to 10 guests, the person responsible generates the link |
| Sharing a task, goal or card between accounts | Each account only sees what is theirs (decision 65) |
| People under 18 | The law has its own rules for their data |
| Data that not even the administrator can read | Whoever forgot the password would lose everything. The privacy notice says there is technical access to the database |
| Screen to see the versions kept from a conflict | Recovery is done by command. It becomes a screen if it is used |
| Running timer and chosen noise on another device | A focus happens on one device at a time. A finished focus syncs |
| Alerts with the app closed | They need Web Push. They can come later, with their own spec |
| Splitting into several services | A single server is enough, and is easier to understand and maintain |
| AI key | It stays only on the device, out of sync and Export (decision 75) |

## Principle that changes

The [constitution](../constitution.md) only changes with approval. This text was accepted and enters it with the delivery (decision 76). Principle 6 changes earlier, with [spec 13](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md#princípio-que-muda):

| Principle | Today | Accepted text |
| --------- | ----- | ------------- |
| 3. The data belongs to the person | It stays on the device. The app does not send data, does not measure usage and loads nothing from other sites | Without signing in, nothing leaves the device. With an account, the data only goes to the app's own server, and the person can export and delete everything. The app does not measure usage and loads nothing from other sites |

Question 7 of the [roadmap](../roadmap.md) follows the change: "Does it work without sending data off the device, except to the person's own account?".

## Who takes part

| Who | What they do |
| --- | ------------ |
| Person responsible | Invites, generates password links, turns off a lost authenticator and recovers a backup, by command |
| Guest | Creates their own account with the invitation. Does not see or manage another account |
| Person with no account | Uses the app only on the device, as today |

## Use cases

### UC-01: Invite someone

- **Who:** person responsible and guest
- **Starts when:** there are fewer than 10 guests, and everything that comes [before the first one](#before-the-first-guest) is ready
- **Main path:** 1. The person responsible generates the invitation by command. 2. Sends the link wherever they already talk to the guest. 3. The guest opens it, reads the privacy notice, confirms they are 18 or older and creates the password. 4. Decides whether to turn on the authenticator
- **If the link expired or was already used:** the app says to ask for another
- **Ends when:** the guest signs in

### UC-02: Sign in on a second device

- **Who:** person with an account
- **Starts when:** they open the app on another device
- **Main path:** 1. Signs in. 2. The account's tasks appear
- **If the device already has tasks with no account:** the app keeps a copy, shows how many there are on each side and asks: merge everything or use only the account's
- **Ends when:** both devices show the same list

### UC-03: Log out and lend the device

- **Who:** two people with accounts, on the same device
- **Starts when:** the first one chooses to log out
- **Main path:** 1. If something is still to be sent, the app says how many changes. 2. They log out, and the sign-in screen appears. 3. The second one signs in and only sees their own tasks
- **When the first one comes back:** their tasks are still on the device, with what was still to be sent
- **Ends when:** each one only sees what is theirs, and nothing was deleted

### UC-04: Forget the password

- **Who:** guest and person responsible
- **Starts when:** the guest says they cannot sign in
- **Main path:** 1. The person responsible confirms, through another channel, that the guest is the one asking. 2. Generates a link by command. 3. The guest creates another password, and all their sessions end
- **If they lost the authenticator:** the person responsible turns it off by command, with the same confirmation
- **Ends when:** they sign in with the new password

## Deliveries

Each part has its own branch and PR.

| Part | What gets in | Real data? |
| ---- | ------------ | ---------- |
| 1 | Repository protection: tests on every PR, protected `main` and vulnerable library alerts | No |
| 2 | Server base, in [spec 13](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md) | No |
| 3 | Invitation, signing in, logging out, seeing and ending sessions, exporting and deleting the account | Only the e-mail and password of the person responsible |
| 4 | Sync tasks and focuses, with the daily backup | Yes, after the security review |
| 5 | Open to guests | Yes, when the [list](#before-the-first-guest) is complete |
| 6 | Sync goals | Yes |
| 7 | Sync cards, reviews and answers | Yes |

### Before the first guest

- [ ] Tasks and focuses syncing, with parts 3 and 4 live
- [ ] App in Portuguese and English
- [ ] Daily backup working, with one recovery rehearsal done
- [ ] Account deletion tested
- [ ] Privacy notice in the app, in both languages, with a contact for requests
- [ ] Legal basis, contracts with providers and data outside Brazil checked by someone from the legal field
- [ ] Written plan of what to do if there is a leak

The person responsible uses sync from part 4 on, and there is no waiting period between them and the guests.

## Assumptions and doubts

| Assumption / decision | Choice | Reason | Confirmed? |
| --------------------- | ------ | ------ | ---------- |
| Language | Python with FastAPI | API validation and documentation come ready. Go's gain shows up with many requests at the same time | y |
| Repositories | Two, public and in the same organization: `trilhei-web` and `trilhei-api` | Decision 58 | y |
| Server pattern | Modular monolith, with one folder per domain | Decision 59 | y |
| Database | PostgreSQL on Neon, in São Paulo | Decision 61. It has a free plan, sleeps when unused and has a [region in Brazil](https://neon.com/docs/introduction/regions) | y |
| Hosting at first | Vercel, at the same address as the app, in São Paulo | [A free project uses one region](https://vercel.com/docs/functions/configuring-functions/region.md), and the same address avoids allowing access between sites | y |
| Moving to AWS | Only the server, after 30 days of sync with no problem. The app stays on Vercel | Decision 71. The app address does not change | y |
| Who uses it | The person responsible and up to 10 adult guests | Decision 65 | y |
| Use with no account | Stays the same as today | Nobody has to send data, and the app opens with no server | y |
| Creating the account | By invitation, with a link that works once | Whoever has no invitation cannot create an account | y |
| Signing in | E-mail and password. The authenticator app is required for the person responsible and optional for guests | Decision 66 | y |
| Session length | 7 days without use, 30 at most | Decision 66 | y |
| Forgotten password and lost authenticator | Only through the person responsible, with no backup codes | Decision 66 | y |
| Logging out and expired session | The sign-in screen covers the tasks, and nothing is deleted from the device | Decision 67 | y |
| Expired session offline | The app opens with the tasks and asks for the password when the internet comes back | The password can only be checked on the server | y |
| Same task changed on two devices | Merges field by field. In the same field the most recent wins, and the other value is kept for 30 days | Decision 68 | y |
| Task deleted on one device and changed on another | Stays deleted, and the changed version is kept for 30 days | Decision 68 | y |
| Cost | Zero, with an alert. The daily backup may cost cents | The free database plan [suspends the service instead of charging](https://neon.com/faqs/free-plan-limits-and-quotas) | y |
| Measuring usage | Only the last sync date of each account | Decision 73 | y |
| Password size | 15 characters or more, with no required symbol | A long phrase is easier to remember and harder to guess. It matters more for those who do not turn on the authenticator | y |
| Link expiry | Invitation for 7 days, and new password for 1 hour | It gives the guest time to open it, and a password link forgotten in a chat stops working | y |
| Using it with no account after logging out | The sign-in screen has this option, which opens a separate, empty space | It keeps the account optional without showing the tasks of whoever logged out | y |
| Old app version | The server accepts it for 30 days after a change | It covers people who rarely open the app | y |

Everything in this table was accepted on Dec 30, 2026 (decision 76).

## One or two repositories

The third option was chosen (decision 58).

| Option | Gain | Price |
| ------ | ---- | ----- |
| One repository, one project | A change to both parts fits in one PR | Python and JavaScript share the checks, and the Vercel feature that joins the two [is in beta](https://vercel.com/docs/services) |
| One repository, two projects | One PR, with separate deployments | A push can deploy both. Skipping what did not change [depends on JavaScript workspaces](https://vercel.com/docs/monorepos) |
| **Two repositories, same address (chosen)** | Own tests, versions and history. Only the API moves when going to AWS | Two PRs, in order, when a change crosses the parts. The API has to [refuse whoever does not come through the app](https://vercel.com/docs/routing/rewrites) |
| Two repositories, two addresses | The API can serve other apps | The browser treats [each Vercel address as a site](https://vercel.com/kb/guide/can-i-set-a-cookie-from-my-vercel-project-subdomain-to-vercel-app), and the login cookie would need looser rules |

In any option the server is a single service. In [spec 13](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md), a test confirms that the cookie goes through the forwarding before login is written.

## User stories

### P1: Protected repository

**Story**: As the person responsible for the project, I want an error or a vulnerable library to be stopped before release.

**Acceptance criteria**:

1. WHEN a PR is opened or updated, the system SHALL run lint, tests, build and browser tests
2. IF a check fails, THEN the system SHALL block the merge into `main`
3. The system SHALL refuse a direct push and a forced push to `main`
4. WHEN a library in use has a known flaw, the system SHALL open an alert and propose the fix
5. IF a secret appears in a commit, THEN the system SHALL refuse the push

**Independent test**: a PR with a test broken on purpose cannot be merged.

### P1: Sign in and log out

**Story**: As a person with an account, I want only me to be able to get into it.

**Acceptance criteria**:

1. WHEN e-mail and password are right, and also the code for whoever turned on the authenticator, the system SHALL open the session and show the tasks
2. IF any of them is wrong, THEN the system SHALL answer 401 with the same text, without saying which
3. IF there are 5 errors in a row on the same account, THEN the system SHALL answer 429 and double the wait with each new error, up to 15 minutes
4. WHILE the account is waiting, the system SHALL keep sessions already open working
5. The system SHALL store only the Argon2id result of the password and only the hash of the session identifier
6. WHEN the person logs out, the system SHALL invalidate the session on the server
7. WHEN the person chooses "Log out everywhere", the system SHALL end all sessions
8. WHEN the password changes, the system SHALL end all sessions
9. IF an authenticator code was already used, THEN the system SHALL refuse it
10. IF the account of the person responsible has no authenticator, THEN the system SHALL require turning it on before opening the session
11. IF a session goes 7 days without use or reaches 30 days, THEN the system SHALL end it
12. IF the session expired and there is internet, THEN the system SHALL show the sign-in screen before the tasks
13. IF the session expired and there is no internet, THEN the system SHALL open the tasks with a notice, and ask for the password when the internet comes back
14. WHEN the person logs out, the system SHALL cover the tasks with the sign-in screen, without deleting anything from the device
15. WHEN another account signs in on the same device, the system SHALL show only its data

**Independent test**: copying the cookie, logging out and using the copied cookie answers 401.

### P1: Invite

**Story**: As the person responsible, I want to choose who gets in, to know whose data I keep.

**Acceptance criteria**:

1. WHEN an invitation is generated, the system SHALL create a link that works once, for 7 days
2. IF the invitation expired, was used or does not exist, THEN the system SHALL answer with the same text in all three cases
3. IF there are already 10 guests, THEN the system SHALL refuse a new invitation
4. The system SHALL show the privacy notice and ask for confirmation of being 18 or older before creating the account
5. WHEN a new password link is generated, the system SHALL accept it once, for 1 hour, and end all sessions after the change
6. The system SHALL store only the hash of each link

**Independent test**: opening the same invitation a second time does not create an account.

### P1: My data

**Story**: As the owner of the data, I want to take it with me or delete it whenever I want.

**Acceptance criteria**:

1. WHEN the person exports, the system SHALL deliver everything the server stores about them, without password or session
2. WHEN the person asks to delete the account, the system SHALL ask for the password and warn that there is no way back
3. WHEN the deletion is confirmed, the system SHALL delete the account, sessions, tasks, focuses and kept versions
4. WHEN the account is deleted, the system SHALL keep the tasks on the device until the person decides to delete them

**Independent test**: after the deletion, no table has a row linked to the account.

### P1: Sync

**Story**: As a person who uses a phone and a computer, I want to find the same list on both.

**Acceptance criteria**:

1. WHEN a task changes with internet, the system SHALL save it on the device at once and send it within 5 seconds
2. WHILE there is no internet, the system SHALL work as today and keep what is still to be sent
3. WHEN the internet comes back or the app comes to the foreground, the system SHALL send and fetch the changes
4. WHEN devices change different tasks, the system SHALL keep all the changes
5. WHEN devices change different fields of the same task, the system SHALL keep both changes
6. IF the same submission arrives twice, THEN the system SHALL save it only once
7. WHEN the person signs in on a device that already has tasks, the system SHALL keep a local copy, show how many there are on the device and in the account and ask between merging and using only the account's
8. The system SHALL sync the list order without losing a task when two devices change it
9. IF sending fails, THEN the system SHALL try again without blocking the screen, and only show the notice after a day without success
10. WHEN the person logs out with unsent changes, the system SHALL say how many there are and keep them for when they come back
11. WHEN devices change the same field, the system SHALL keep the most recent value and store the other for 30 days
12. IF a task was deleted on one device and changed on another, THEN the system SHALL keep it deleted and store the changed version for 30 days
13. WHEN the same occurrence of a repeating task is completed on two devices, the system SHALL create a single next one
14. WHEN a focus ends, the system SHALL count it once on all devices, and SHALL keep a running focus out of the others
15. The system SHALL show in the gear menu the time of the last sync

**Independent test**: two offline browsers change the same list. When they reconnect, they are equal and no task disappears.

## Security

The server follows [OWASP ASVS 5.0](https://owasp.org/projects/asvs), level 2, in the items that apply. Level 2 is the one indicated for applications that store personal data.

| Threat | Protection | How it is tested |
| ------ | ---------- | ---------------- |
| Guessing the password | Long password, authenticator code and a [doubling wait, counted per account](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) | Six wrong attempts, and an open session still works |
| Stealing the database | [Argon2id](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) for the password, a hash for the session and an encrypted authenticator key | Direct reading of the tables after creating the account |
| Stealing the session by script | [`__Host-`, `Secure`, `HttpOnly` and `SameSite=Strict` cookie](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), and the current CSP without loosening | The cookie does not appear in `document.cookie` |
| Another site acting for the person (CSRF) | [Checking `Sec-Fetch-Site`, with `Origin` as a fallback](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | A request from another origin answers 403 |
| Getting the invitation or password link | Single use, short expiry and only the hash in the database. The person responsible confirms through another channel who asked | A used, an expired and an invented link get the same answer |
| Getting the device | The sign-in screen covers the tasks after logging out or when the session expires | Browser test. **What it does not protect:** data on the device is not encrypted, and whoever turns off the internet or knows how to open the browser storage can read it |
| Reading another account's data | Every query filters by the session's account | Two test accounts: the second gets 404 at every address |
| Database injection | Queries always with parameters, and input validated with fixed fields and sizes | Malicious texts are stored as text |
| Taking it down with excess | Size limit and request limit per account | A request over the limit answers 413 or 429 |
| Leaking in the logs | Logs only with time, route, result and duration | Search for e-mail, password and title in the test logs |
| Vulnerable library | Pinned versions and checks on every PR | Repository alert and audit in CI |

**Before real data:** code analysis, an OWASP ZAP scan in our own test environment and a review of the ASVS list. A high or critical flaw keeps part 4 from going live. No test guarantees a total absence of flaws, and the result says what was not covered.

## Personal data and the LGPD

The Brazilian law [does not apply to use by a person for private and non-economic purposes](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) (art. 4, I). With guests, the app stores other people's data, and the spec **treats the law as applicable**. The legal check comes before the first invitation.

| Data | What it is for | Until when |
| ---- | -------------- | ---------- |
| E-mail | Identify the account | Until the account is deleted |
| Password and authenticator key, protected | Sign in | Until they change or the account is deleted |
| Acceptance of the privacy notice and age confirmation, with the date | Show that the person was informed | Until the account is deleted |
| Last sync date | Know if the account is in use | Until the account is deleted |
| Sessions: creation, last use and browser name | Recognize and end accesses | Up to 30 days |
| Tasks | Sync | Until the person deletes them |
| Focuses | Weekly summary | 12 months, as today |
| Value that lost a conflict | Recover a text | 30 days |
| Encrypted daily backup | Recover the database | 30 days |
| Number of a deleted account, with no other data | Not bring it back when recovering a backup | 30 days |
| Id and date of a deleted task, without the text | Tell the other devices | 12 months |
| Server logs | Find errors | The period of the hosting plan, checked in part 2 |

**The privacy notice says,** in simple language and in both languages: what is stored, for how long, in which companies, that whoever administers has technical access to the database and how to ask for a copy or the deletion. The contact comes from the hosting configuration, and never from the repository, which is public.

## Old app versions

The app updates at the next opening (decision 72), so for some time there are two versions in use.

- The app sends its version in every request
- After a format change, the server accepts the previous version for 30 days
- After that, sync stops, and the app asks to be closed and opened again. It keeps working on the device, and what is still to be sent is sent later

## Server error alerts

A scheduled run in GitHub Actions calls `/api/health` and checks if the day's backup was made. If something fails, GitHub sends an e-mail. No personal data goes into the run logs, which are public.

GitHub [turns off scheduled runs in a public repository after 60 days without activity](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows). The plan of part 4 has to solve this, because without the run there is no backup or alert.

## Performance

- The screen never waits for the server: it reads and writes on the device, and sync runs behind it
- With 1,000 tasks, a sync with no changes answers within 300 ms 95% of the time, with the server already awake
- Only what changed is sent
- The free database [sleeps after 5 idle minutes](https://neon.com/faqs/free-plan-limits-and-quotas). The first access takes longer, and the person sees the device's list in the meantime

## Tools to approve

These are the ones the account adds to those of the [server base](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md#ferramentas-a-aprovar).

| Tool | What it is for |
| ---- | -------------- |
| pwdlib with Argon2 | Store the password |
| pyotp and cryptography | Authenticator code and protection of its key |
| OWASP ZAP | API scan |

## Edge cases

- IF a device's clock is ahead, THEN the system SHALL limit the time of the change to the server time
- IF a device with an old app version sends an old format, THEN the system SHALL accept it and fill in the new fields
- IF a device with an old version receives a field it does not know, THEN the system SHALL return it without deleting it
- IF the session expires with the app open, THEN the system SHALL save what is being written before showing the sign-in screen
- IF a focus is running when the session expires, THEN the system SHALL wait for the end of the focus to ask for the password
- IF two offline devices change the same step of a task, THEN the system SHALL treat each step as a field
- IF the server or the database is down, THEN the system SHALL keep working on the device
- IF a device goes more than 12 months without syncing, THEN the system SHALL treat it as new and ask for confirmation before merging
- IF the person loses the authenticator, THEN the system SHALL allow turning it off only by command, done by the person responsible
- WHEN the person moves to a new app address, the system SHALL ask to sign in again, and only what does not sync yet needs Export and Import
- The system SHALL keep API answers out of the service worker cache

## Backup

The free database plan goes back in time [only up to 6 hours](https://neon.com/faqs/free-plan-limits-and-quotas). An error noticed the next day would have already reached every device.

- **Daily backup:** encrypted before leaving the run and kept for 30 days outside the database, in private storage
- **Key:** the run can only encrypt. The key that opens the backup stays with the person responsible, outside GitHub and the hosting
- **Never as a GitHub artifact:** the repository is public, and other people could download the artifact
- **Deleted account:** it leaves the backups within 30 days. When a backup is recovered, accounts deleted after it are deleted again, before the server opens
- **Rehearsal:** before the first guest, a backup is recovered in an empty database, and the time it took is written down

## Requirement tracking

| Requirement | Story | Part | Status |
| ----------- | ----- | ---- | ------ |
| CONTA-01 | P1: Protected repository | 1 | In progress, with WEB-01 |
| CONTA-02 | Became API-01 to API-03, in [spec 13](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/13-trilhei-api.md) | 2 | Moved |
| CONTA-03 | P1: Sign in and log out | 3 | Pending |
| CONTA-04 | P1: My data | 3 | Pending |
| CONTA-05 | P1: Sync | 4 | Pending |
| CONTA-06 | P1: Invite | 3 and 5 | Pending |

## Success criteria

- One week of use on the phone and the computer without exporting a file and without losing a task
- Every item of the threat table with a passing test
- No high or critical flaw open at release
- Zero monthly cost, apart from the cents of the backup

**Trilhei becomes a product** when, for 3 months in a row, the person responsible and at least 3 guests use it every week, with everything synced and no data lost. Once a week, the person responsible checks the last sync date of each account. Then come the own domain, the app on CloudFront and the spec to open to the public (decision 65).
