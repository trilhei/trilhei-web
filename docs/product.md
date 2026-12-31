# Product

## Goal

To be a tool that supports study and everyday tasks. The person comes in, does what they came to do and goes back to the activity ([constitution](constitution.md#simple-on-screen)).

## Problem

Whoever opens a task list has to decide alone where to start. The app answers in a few seconds: **where should I put my energy now?**

After the choice, many things compete for attention. So the app also takes care of the focus and of reviewing what was studied. This page only describes what already works, and what comes next is in [`roadmap.md`](roadmap.md).

## Features and rules

The whole app is in English. What the person writes is never translated, and dates appear as "Dec 23".

### Navigation

- A bar at the top leads to the parts of the app with one tap: **Tasks**, **Goals**, **Review** and **Summary**. The current one is highlighted.
- The gear, next to the bar, only holds settings: colors, export, import and about.
- Inner screens, like a task or a subject, have a back arrow instead of the bar.
- On the test site, a line at the top of every screen says "Test site. What you save here can be deleted."

### List (`/`)

- The screen title is today's date. The form only asks for the task title, and the description is written in the details.
- A new task is due today and repeats daily, and both can change before adding. Tasks that already existed do not change.
- Each task has the circle, the title, a line of information, the plan button and the handle. The circle completes, and the title opens the details.
- **Today** shows the tasks the person chose and, with no action from them, the ones due that day or overdue.
- Today shows the progress ("2 of 5 done"), counting only the day's tasks, and "All done for today" at the end. There is no task limit.
- What was left open stays in Today the next day, with the badge "From yesterday" or "From N days ago".
- **Later** shows the others. **Completed (N)** collapses what was completed on previous days, grouped by day: "Yesterday", "Mon, Dec 21" and "Earlier" for those with no date.
- When cards are due, Today ends with the line "Review N cards", which opens the session with them. It is not part of the count, disappears when the day's review is over and appears right after importing a backup with due cards.
- A completed task stays visible until the day ends.
- Dragging reorders within the section and moves a task from Today to Later and back, to the position where it was dropped. The buttons "Do today" and "Move to Later" do the same.
- Moving to Today does not change the due date. Moving to Later only changes the due date of tasks due today or overdue, to tomorrow, with "Moved to tomorrow" and Undo for 8 seconds.
- Dropping outside the sections or pressing Esc changes nothing. A completed task does not change section.
- The badge "Pending for N days" appears after 24 hours or more, and only outside Today and with no due date.
- The information line shows priority by color and, when they exist, progress, due date, badges and repetition.
- Deleting is in the details and offers "Undo" for 8 seconds. The task goes back to the same position, with the timer paused.

### In progress (panel)

- Highlights the current step of the task that has the timer, next to the list on a desktop and at the bottom on a phone.
- The timer also appears as marks, one for each minute. They fade as time passes.
- "Complete step" keeps the timer. After the last step, the button becomes "Complete task", and nothing is completed by itself.

### Details (`/task/:id`)

- Title, description, reorderable steps, priority, estimate from 1 to 20 pomodoros, due date, repetition, creation date and deletion.
- The description has its own block, between the title and the timer. Empty, it takes one line with "Add a description", and it grows with the text, up to 2,000 characters.
- Tapping the description already allows writing, and each letter is saved at once. Esc goes back to the previous text. The pencil only edits the title.
- The timer shows Start before it begins, Pause and Restart while it runs, and Resume and Restart when paused. Restart does not count a pomodoro.
- A focus lasts 5, 10, 20, 25 or 30 minutes, chosen for each task. The default is 25, and the next occurrence inherits the choice.
- The options disappear while the focus is running or paused, and Restart brings them back.
- A focus can have background noise: Pink, White or Brown, with volume. The default is Off, and the choice applies to all tasks and is saved on the device.
- The noise only plays while the focus runs, also on another screen or tab. With the app in two tabs, only one plays. After a reload, it comes back on the first tap.
- A break is 5 minutes, and 15 after every 4 focuses. Any length counts as 1 pomodoro, and so does skipping the focus.
- Only one task runs at a time. Starting another pauses the previous one.
- If the focus ends with the app closed, it counts when the app reopens, with no sound.
- A focus starts with two rising tones, and a break with two falling ones. Resume does not repeat the start. One minute before the end, a soft tone plays, once.
- At the end of each period there are three beeps, a system notification and vibration on Android. Denying permission only removes the notification.
- The noise gets lower during each alert. With the app in two tabs, only one alerts.
- A line in the timer asks to keep the phone away during the focus ("Keep your phone out of reach") or, on a touch screen, to turn it face down. In the break, it suggests a rest away from the screen, which changes every break and also goes in the notification.
- **Study task**, off by default, marks a study task. In it, the break starts with the invitation "What do you remember? Name three things without looking", which becomes the rest suggestion on Start. The next occurrence inherits the mark.
- With the phone screen off, the alert arrives when the person goes back to the app.

### Reviewing a study task

- Completing a study task, from the list, the panel or the goal, asks "Review it again?". The suggestion is highlighted, with up to two other options and "No review".
- The sequence is 1, 3, 7, 15, 30 and 60 days. "Tomorrow" is always an option and restarts the sequence. After the 60-day review, the app does not ask again.
- The choice creates a regular task, "Review: title", due on that day, with the same description and Undo for 8 seconds.
- The question waits with no time limit. A tap outside closes it without creating anything. Reopening the task keeps the review already created.

### Goals (`/goals`)

- A goal has a name and a period: week, month or year, the current or the next one. The end date is visible.
- Steps are pasted as a list, one per line. A line that starts with `#` names a module. The app shows how many modules and steps it found before saving. The limit is 500 steps, with 200 characters each.
- The pace goes from 1 to 3 steps a day, on the chosen weekdays. The suggestion is 1 a day, Monday to Friday. With no pace, nothing goes to Today by itself.
- On pace days, the next step appears in Today as a regular task, with the goal name. Steps already open count, so idle days do not pile up.
- Moving the step to Later or deleting the task removes the step from the day. It comes back on the next pace day.
- Completing the task marks the step, and marking the step completes the task. Deleting a completed task does not undo the step.
- "One more step" brings one more step. "Pause" stops the pace and hides the forecast.
- The goal shows the progress, how many steps fit in the week and when it should end. If the forecast goes past the period, the app shows both dates and does not change the pace.
- The last step offers "Complete goal". A goal whose period has ended goes to "Not finished" and waits for the person's decision.
- Deleting a goal, a module or a step offers Undo for 8 seconds. Tasks already created stay.

### Review (`/review`)

- It brings 665 ready-made cards: networks, Docker, Git, software engineering, data structures, logic and math, operating systems, cloud, databases, security, languages and full stack development. Cards are in Portuguese, and buttons are in English.
- It opens in a catalog, with one block per subject and one for all. Each block shows how many cards exist and how many are due today.
- **Path:** the block "Concurrency in practice" opens a list of six concepts in a suggested order (`/review/path/concorrencia`). All of them are open, in any order. "Learning" means there are answers, and "Solid" means the person got 80% of at least 5 cards right the last time. "Suggested next" marks the first one that is not solid.
- **Following the path:** "Follow this path" asks for the period, the concepts and the pace, and creates a goal with one step per selected concept. Solid ones come unselected. While the goal is open, the path shows "Open goal" and suggests its next step. Deleting or completing the goal stops following, and the answers stay.
- The task of one of these steps shows "Study this topic", which opens the topic. Studying does not complete the task: the person does.
- **Helpful base:** a topic that builds on another that is not solid yet shows "Builds on", with a link to it. The line appears when choosing the topic, and at the end of a session on that topic alone with less than half right on the first try. It only suggests, and the session starts the same way.
- Tapping a concept opens the session choices with the topic already selected, and "Back" returns to the path. A hidden subject opens through it and stays out of the catalog.
- Tapping a subject block opens the session choices: topic, level, format, amount and time. All topics are visible, with their number of cards. The app remembers the last choices, except the topic.
- Each subject and topic has a short explanation, in Portuguese: what it is and why it matters at work. Whoever has never seen the concept knows what it is about before answering.
- Time per question starts off. On, it gives 15 seconds in "True or false" and 30 in the others, and pauses when the app is off the screen. At the end, the app shows the explanation without counting a mistake: a due card keeps its interval and comes back tomorrow, and a new one stays new. It also repeats at the end of the session. In "Flashcards", time only turns the card.
- Levels are "Beginner", "Intermediate" and "Advanced". In "For you", the app uses previous answers: it brings the basics until the person is solid, then intermediate and advanced, and goes back to the basics if they start to miss. This is measured per subject.
- There are three different exercises, and a whole session uses only one:
  - **Flashcards** only shows the question. The person tries to remember, turns the card and says if they knew it. It works for every card, including open questions.
  - **Multiple choice** shows the question and four options, in random order. The person picks one.
  - **True or false** only shows a full sentence, written for it, and the person says if it is true. The question and the options appear after the answer.
- A card without the content for an exercise is only left out of that one, and the app says how many were left out.
- Due cards come first, then new ones and, if there is room, practice ones.
- Every answer shows the reason for each option, right or wrong, with the source.
- A right answer takes the card to 3, 7, 15, 30 and 60 days. A wrong one brings it back the next day and also at the end of the session.
- Only the first answer of the session changes the date. In "True or false", a right answer goes up to 7 days, because half of the guesses are right.
- Practice is announced on the screen and does not change the date.
- For 12 months, the app keeps every answer that changes a card's date: if it was right, in which format, how many days after the last review and how long it took. The history stays on the device and does not appear on any screen yet.
- **Your progress**, collapsed on the subject screen, shows for each topic the cards for today, the next date, the accuracy and how many are new, being learned, getting solid or mastered. The first topic with cards for today has "Review first", and tapping a topic selects it. In "All topics", the list is by subject already started.
- "Focus for 25 min" starts a focus without creating a task. The minutes go into the weekly summary as "Review".
- A session opened from Today only brings due cards from all subjects, with the last format and amount. If only open questions are left, it uses "Flashcards".
- After answering, the person can change the card's level. On the subject screen, they can hide it, and the catalog allows showing it again.
- **Your cards** (`/cards`) imports a file with the person's cards. Before saving, the app shows how many are new, changed and repeated. There is a sample file to download.
- An imported card goes into an existing subject, like Docker, and a new subject gets its own block. It never replaces a card that comes with the app.
- Importing again updates the text and keeps the review date. Deleting an imported card or subject has "Undo" for 8 seconds.
- Leaving midway keeps the answers given. The end shows what was right on the first try and what is worth rereading.

### Due date and repetition

- The due date is only a date. Repetition only exists with a due date: every day, weekdays, every week or every month.
- A daily task that was not completed is still a single one, with "Overdue", and does not become copies. Deleting the open task ends the repetition.
- Completing creates a single next task, always after today, with steps unchecked and zero focuses.
- Postponing a weekly or monthly task only changes that occurrence. The next one goes back to the usual day, and changing the due date in the details resets that day.
- A monthly task on day 31 uses the last day of short months and goes back to day 31 afterwards.
- Reopening removes the next one if nobody touched it. If someone did, both stay.

### Weekly summary (`/summary`)

- Shows focus time and tasks completed in the week, minutes per day and everything that was done.
- Tasks with the same title are in one line ("5 times", "50 min"). Those that only had focus appear as "Not completed", and deleted ones as "Deleted". Review focuses are in their own line, "Review".

### Goals calendar (`/goals/calendar`)

- Shows one month at a time, with the steps of all goals. The week starts on Monday.
- A filled dot marks a day with completed steps, and a hollow one, a day with planned steps.
- Choosing a day lists its steps. With the keyboard, arrows move by day and week, and Page Up and Page Down by month.
- Planned dates are computed on the spot, from the pace. The calendar only shows: to change the order, the person reorders the steps in the goal.

### Gear menu

- **Colors** changes the app colors, with a sample of each theme: "Gray" (the default), "Light", "Dark" and "Dracula". It applies at once, in all tabs, and is saved on the device.
- **Export** downloads a JSON backup. **Import** shows a preview and offers Merge or Replace.
- Merge never changes a task that already exists. Replace asks for confirmation and saves a copy of the previous list.
- The backup also has the goals. Merge only adds the new ones, and Replace swaps all of them and saves a copy of the previous ones. An old backup, with no goals, does not touch the current ones.
- The backup has the person's cards, and none is deleted. For the same card, Merge keeps the text on the device, and Replace uses the one in the backup.
- The backup also has the review progress and the answer history. In both modes, the most recent review of each card wins, answers are added without repeating, and nothing is deleted.
- **About** (`/about`): how to use it.

### Installed app

- It can be installed and opens offline after the first visit.
- A new version only enters when the person taps "Update".

## Out of scope

| Item | Reason |
| ---- | ------ |
| Login and sync | Back in the plan after the new app (decision 65). Until then, export and import move tasks from one device to another |
| Alerts with the app closed | Needs a server and Web Push. For goals, it is in [spec 9](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/09-goals.md) |
| Due date with a time | With no alert while the app is closed, a time would promise more than it delivers |
| Tags and projects | They organize more, without helping to choose what to do now |
| Filters in the list | Today already separates what matters |
| Points, medals, rankings and streaks | They hold the person in the app, and the attention belongs to the activity (decision 44) |
| Automatic sorting by priority | It would undo the order dragged by hand |
