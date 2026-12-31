// Textos usados em mais de uma área. Os de uma área só ficam no arquivo dela
export const common = {
  today: 'Today',
  // O nome da área. O verbo, como em "Review 3 cards", é um texto de quem o usa
  review: 'Review',
  goals: 'Goals',
  step: 'Step',
  steps: 'Steps',
  yourCards: 'Your cards',
  // Uma tarefa ou uma meta. O título de uma lista usa `completedCount`
  completed: 'Completed',
  completedCount: (n: number) => `Completed (${n})`,
  inProgress: 'In progress',
  start: 'Start',
  pause: 'Pause',
  paused: 'Paused',
  resume: 'Resume',
  off: 'Off',
  save: 'Save',
  cancel: 'Cancel',
  undo: 'Undo',
  importFile: 'Import',
  minutes: (n: number) => `${n} min`,
  stepDone: (name: string) => `Step done: ${name}`,
  deleteStep: (name: string) => `Delete step: ${name}`,
  fileTooLarge: 'The file is larger than 5 MB.',
  levels: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
  // Um conceito novo não tem palavra na tela
  statuses: { learning: 'Learning', solid: 'Solid' },
  cards: (n: number) => `${n} ${n === 1 ? 'card' : 'cards'}`,
  // Os exercícios de "Fill in the blank"
  blanks: (n: number) => `${n} ${n === 1 ? 'blank' : 'blanks'}`,
}
