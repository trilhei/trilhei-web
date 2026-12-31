import { common } from './common'
import type { Texts } from '../en'

export const review: Texts['review'] = {
  // Catálogo
  title: 'Revisar cartões',
  allTopics: 'Todos os assuntos',
  toReview: (n) => `${n} para revisar`,
  topicsInPath: (n) => `Uma trilha com ${n} ${n === 1 ? 'assunto' : 'assuntos'}`,
  topics: 'Assuntos',
  hiddenTopics: 'Assuntos escondidos',
  show: 'Mostrar',
  showTopic: (name) => `Mostrar ${name}`,

  // O que a tela está baixando
  loading: { cards: 'Carregando cartões', exercises: 'Carregando exercícios' },
  loadFailed: { cards: 'Os cartões não carregaram.', exercises: 'Os exercícios não carregaram.' },
  tryAgain: 'Tentar de novo',

  // A revisão do dia, em Hoje e no título da sessão
  reviewCards: (n) => `Revisar ${common.cards(n)}`,
  fillInBlanks: (n) => `Completar ${common.blanks(n)}`,
  dailyReview: 'Revisão de hoje',
  dailyBlanks: 'Lacunas de hoje',

  // Escolhas da sessão
  theme: 'Tema',
  allThemes: 'Todos os temas',
  level: 'Nível',
  forYou: 'Para você',
  levelFromAnswers: 'Segue suas respostas anteriores em cada assunto.',
  yourLevel: (topic, level) => `Seu nível em ${topic}: ${level}`,
  format: 'Formato',
  formats: {
    flashcards: 'Flashcards',
    'multiple-choice': 'Múltipla escolha',
    'true-false': 'Verdadeiro ou falso',
    'fill-blank': 'Complete o que falta',
  },
  aboutFillBlank: 'Complete a parte que falta em um comando.',
  count: 'Cartões',
  all: 'Todos',
  allCards: 'Todos os cartões',
  timeLimit: 'Limite de tempo',
  on: 'Ligado',
  secondsPerCard: (n) => `${n} segundos por cartão`,
  noCards: 'Nenhum cartão aqui ainda',
  sessionCards: (total, forToday) =>
    forToday > 0 ? `${common.cards(total)}, ${forToday} para revisar hoje` : common.cards(total),
  openLeftOut: (n) =>
    n === 1 ? '1 pergunta aberta só funciona como flashcard.' : `${n} perguntas abertas só funcionam como flashcard.`,
  withoutStatements: (n) => `${common.cards(n)} não ${n === 1 ? 'tem' : 'têm'} versão de verdadeiro ou falso.`,
  hideTopic: 'Esconder este assunto',
  buildsOn: 'Tem como base:',

  // Progresso
  yourProgress: 'Seu progresso',
  reviewFirst: 'Revise primeiro',
  forToday: (n) => `${n} para hoje`,
  next: (date) => `próxima em ${date}`,
  accuracy: (percent) => `${percent}% de acerto`,
  newItems: (n) => (n === 1 ? '1 novo' : `${n} novos`),
  learning: (n) => `${n} aprendendo`,
  settling: (n) => (n === 1 ? '1 ficando firme' : `${n} ficando firmes`),
  mastered: (n) => (n === 1 ? '1 dominado' : `${n} dominados`),

  // Trilha
  aboutPath: 'Siga a ordem ou abra qualquer assunto.',
  pathTopics: 'Assuntos desta trilha',
  suggestedNext: 'Sugerido a seguir',
  followPath: 'Seguir esta trilha',
  openGoal: 'Abrir meta',
  topicMissing: 'Escolha pelo menos um assunto.',
}
