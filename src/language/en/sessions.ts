// Os totais de um arquivo de cartões
export type FileTotal = { newItems: number; changed: number; same: number }

const cards = (n: number) => `${n} ${n === 1 ? 'card' : 'cards'}`

export const sessions = {
  // A sessão, com cartões ou com exercícios
  progress: (done: number, total: number) => `${done} of ${total} done`,
  result: 'Result',
  correct: 'Correct',
  notQuite: 'Not quite',
  practice: 'Practice: the review date stays the same.',
  showAnswer: 'Show answer',
  answer: 'Answer',
  yourAnswer: 'Your answer',
  source: 'Source:',
  next: 'Next',
  endSession: 'End session',
  notSaved: 'Your last answer was not saved. Free up space in this browser before you go on.',

  // O cartão
  timeLeft: 'Time left',
  secondsLeft: (n: number) => `${n} seconds left`,
  timeIsUp: 'Time is up',
  true: 'True',
  false: 'False',
  // Em verdadeiro ou falso, o resultado diz também se a afirmação era certa
  statementResult: (result: string, statement: boolean) => `${result}. The answer is ${statement}`,
  forgot: 'I forgot',
  knewIt: 'I knew it',
  cardLevel: 'Card level',
  noLevel: 'No level',
  why: 'Why',
  right: 'Right',
  wrong: 'Wrong',
  noExplanation: 'No explanation yet',
  // A versão certa de uma frase falsa
  whatIsTrue: 'What is true',

  // O exercício
  fillInTheBlank: (topic: string) => `${topic}, Fill in the blank`,
  lineToComplete: 'Line to complete',
  emptySpace: (position: number, total: number) => `Space ${position} of ${total}, empty`,
  missingPart: 'Missing part',
  pieces: 'Pieces',
  check: 'Check',
  clear: 'Clear',
  typeFirst: 'Type the missing part first',
  fillFirst: (spaces: number): string => (spaces === 1 ? 'Fill the space first' : 'Fill every space first'),
  missedIt: 'I missed it',
  justATypo: 'Just a typo',

  // O fim da sessão
  complete: 'Session complete',
  rightFirstTime: (right: number, total: number) => `${right} of ${total} right the first time`,
  noMistakes: 'No mistakes this time.',
  readAgain: 'Worth reading again',
  backToTasks: 'Back to tasks',
  newSession: 'New session',

  // Os cartões da pessoa
  showCards: 'Show cards',
  deleteTopic: (name: string) => `Delete topic: ${name}`,
  deleteCard: (question: string) => `Delete card: ${question}`,
  topicDeleted: 'Topic deleted',
  cardDeleted: 'Card deleted',

  // Importar um arquivo de cartões
  aboutImport: 'Import a file with your own cards. They join the topics of the app and follow the same review dates.',
  chooseFile: 'Choose file',
  downloadExample: 'Download an example',
  fileTotal: ({ newItems, changed, same }: FileTotal) => `${newItems} new, ${changed} changed, ${same} repeated.`,
  alreadyInApp: (n: number) =>
    n === 1
      ? '1 already comes with the app and stays as it is.'
      : `${n} already come with the app and stay as they are.`,
  leftOut: (n: number) => `${n} ${n === 1 ? 'was' : 'were'} left out, with no question or no answer.`,
  withoutReason: (n: number) => `${cards(n)} with an answer that has no explanation.`,
  withReviewDates: (n: number) => `It also has the review dates of ${cards(n)}.`,
  importResults: {
    saved: 'Cards imported.',
    'dates-not-saved': 'Cards imported, but there was no space for the review dates.',
    'nothing-saved': 'There is not enough space in this browser. Nothing was changed.',
  },
  // Pelo `code` do FileError
  importErrors: {
    'no-cards': 'This file has no cards the app can read.',
    'app-cards-failed': 'Could not load the cards of the app. Try again.',
  },
}
