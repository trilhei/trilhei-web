import { common } from './common'

export const review = {
  // Catálogo
  title: 'Review cards',
  allTopics: 'All topics',
  toReview: (n: number) => `${n} to review`,
  topicsInPath: (n: number) => `A path with ${n} topics`,
  topics: 'Topics',
  hiddenTopics: 'Hidden topics',
  show: 'Show',
  showTopic: (name: string) => `Show ${name}`,

  // O que a tela está baixando
  loading: { cards: 'Loading cards', exercises: 'Loading exercises' },
  loadFailed: { cards: 'Could not load the cards.', exercises: 'Could not load the exercises.' },
  tryAgain: 'Try again',

  // A revisão do dia, em Today e no título da sessão
  reviewCards: (n: number) => `Review ${common.cards(n)}`,
  fillInBlanks: (n: number) => `Fill in ${common.blanks(n)}`,
  dailyReview: 'Review for today',
  dailyBlanks: 'Blanks for today',

  // Escolhas da sessão
  theme: 'Theme',
  allThemes: 'All themes',
  level: 'Level',
  forYou: 'For you',
  levelFromAnswers: 'Follows your past answers in each topic.',
  yourLevel: (topic: string, level: string) => `Your level in ${topic}: ${level}`,
  format: 'Format',
  formats: {
    flashcards: 'Flashcards',
    'multiple-choice': 'Multiple choice',
    'true-false': 'True or false',
    'fill-blank': 'Fill in the blank',
  },
  aboutFillBlank: 'Complete the missing part of a command.',
  count: 'Cards',
  all: 'All',
  allCards: 'All cards',
  timeLimit: 'Time limit',
  on: 'On',
  secondsPerCard: (n: number) => `${n} seconds per card`,
  noCards: 'No cards here yet',
  sessionCards: (total: number, forToday: number) =>
    forToday > 0 ? `${common.cards(total)}, ${forToday} to review today` : common.cards(total),
  openLeftOut: (n: number) =>
    n === 1 ? '1 open question only works as a flashcard.' : `${n} open questions only work as flashcards.`,
  withoutStatements: (n: number) => `${common.cards(n)} ${n === 1 ? 'has' : 'have'} no true or false version.`,
  hideTopic: 'Hide this topic',
  // Os links para os temas vêm depois, separados por vírgula
  buildsOn: 'Builds on:',

  // Progresso. Cada linha junta por vírgula só o que não é zero
  yourProgress: 'Your progress',
  reviewFirst: 'Review first',
  forToday: (n: number) => `${n} for today`,
  next: (date: string) => `next ${date}`,
  accuracy: (percent: number) => `${percent}% right`,
  newItems: (n: number) => `${n} new`,
  learning: (n: number) => `${n} learning`,
  settling: (n: number) => `${n} getting solid`,
  mastered: (n: number) => `${n} mastered`,

  // Trilha
  aboutPath: 'Follow the order, or open any topic.',
  pathTopics: 'Topics in this path',
  suggestedNext: 'Suggested next',
  followPath: 'Follow this path',
  openGoal: 'Open goal',
  topicMissing: 'Choose at least one topic.',
}
