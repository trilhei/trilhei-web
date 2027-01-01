const tasks = (n: number) => `${n} ${n === 1 ? 'task' : 'tasks'}`

export const settings = {
  // Barra do app e cabeçalho
  main: 'Main',
  tasks: 'Tasks',
  summary: 'Summary',
  back: 'Back',

  // Menu
  settings: 'Settings',
  about: 'About',
  language: 'Language',
  languageFailed: 'Could not change the language. Check your connection and try again.',
  colors: 'Colors',
  themes: { default: 'Gray', light: 'Light', dark: 'Dark', dracula: 'Dracula' },

  // Cópia dos dados
  exportFile: 'Export',
  merge: 'Merge',
  replace: 'Replace',
  replaceAll: 'Yes, replace all',
  backupHas: (total: number, newItems: number) => `This backup has ${tasks(total)}, ${newItems} new to you.`,
  withGoals: (n: number) => `It also has ${n} ${n === 1 ? 'goal' : 'goals'}.`,
  withOwnCards: (n: number) => `It also has ${n} of your own cards.`,
  withReviewedCards: (n: number) => `It also has ${n} reviewed ${n === 1 ? 'card' : 'cards'}.`,
  confirmReplace: (current: number, inBackup: number) =>
    `This replaces your current list (${tasks(current)}) with the backup (${tasks(inBackup)}). Are you sure?`,
  downloaded: 'Backup downloaded.',
  importResults: {
    imported: 'Backup imported.',
    'nothing-changed': 'Not enough space on this device. Nothing was changed.',
  },
  leftOut: (parts: string[], button: string) =>
    `There was no space for: ${parts.join(', ')}. The rest was imported. Free some space, then import the same file again in the settings, with ${button}.`,
  parts: {
    focusSessions: 'focus history',
    goals: 'goals',
    cards: 'your own cards',
    cardReviews: 'card reviews',
    reviewAnswers: 'answer history',
    reviewPreferences: 'review settings',
  },
  // Pelo `code` do FileError
  backupErrors: {
    'not-a-backup': 'This file is not a Task Manager backup.',
    'newer-version': 'This file is from a newer version of the app.',
  },

  // O app vazio, para quem já tem dados em outro lugar
  bringTitle: 'Already using the app at another address or on another device?',
  bringHow: 'Export your data there, in the settings. Then import the file here.',
  chooseFile: 'Choose file',
  fileHasTitle: 'This file has:',
  fileHas: {
    tasks,
    goals: (n: number) => `${n} ${n === 1 ? 'goal' : 'goals'}`,
    cards: (n: number) => `${n} ${n === 1 ? 'card' : 'cards'} of your own`,
    cardReviews: (n: number) => `${n} reviewed ${n === 1 ? 'card' : 'cards'}`,
    focusSessions: (n: number) => `${n} focus ${n === 1 ? 'session' : 'sessions'}`,
  },

  // Avisos
  newVersion: 'A new version of the app is available.',
  update: 'Update',
  notSaved: 'Your last change was not saved. Your browser storage may be full.',
  testSite: 'Test site. What you save here can be deleted.',

  // Sobre o app
  purpose: 'This app helps you decide where to put your attention now and work on one thing at a time, with breaks.',
  stages: [
    ['Write the task', 'A short title is enough. You can add a description later, in the task details.'],
    [
      'Plan your day',
      'New tasks are due today and repeat every day, unless you change that. Drag tasks between Today and Later, or use the button on each one. Anything left open is still there tomorrow.',
    ],
    [
      'Reach a bigger goal',
      'Open Goals at the top and paste the steps of a course or project. On the days you choose, the next step goes to Today.',
    ],
    ['Break it into steps', 'List the steps in the task details. The app always highlights the next one.'],
    [
      'Start the focus timer',
      'Choose 5 to 30 minutes for a single task. The timer keeps running even if you leave the page. You can also turn on a background noise.',
    ],
    [
      'Take a break',
      'After each focus session you get a 5-minute break, and a 15-minute break after every 4 sessions.',
    ],
    [
      'Finish it',
      'Complete the steps and the task right in the panel. Done early? Skip to the break, and the session still counts.',
    ],
    [
      'Review what you study',
      'Open Review at the top, choose a topic and a level, and answer a few cards. Each one comes back later, so you remember it longer. To study from your own notes, import them in Your cards. For a task without cards, turn on Study task in its details.',
    ],
  ] as [title: string, text: string][],
  aboutData:
    'Your tasks, goals and card reviews are stored only in this browser. Open the settings and export a backup to keep them safe or move them to another device.',
  aboutInstall:
    'To use it like an app, open the browser menu and choose Install or Add to Home screen. After your first visit, it even opens offline.',
}
