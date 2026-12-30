import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { convertLegacyBackup, convertLegacyCards } from '@/backup/legacy'

const sample = (name: string) => JSON.parse(readFileSync(`tests/fixtures/${name}.json`, 'utf8'))

const CREATED = '2026-12-01T12:00:00.000Z'

// O que cada tarefa do arquivo tem, escrito à mão. Só aparecem as diferenças para uma tarefa simples
const task = (id: string, title: string, extra = {}) => ({
  id,
  title,
  description: '',
  completed: false,
  createdAt: CREATED,
  completedAt: null,
  priority: 'medium',
  subtasks: [],
  pomodorosEstimated: 1,
  pomodorosDone: 0,
  focusMinutes: 25,
  todaySince: null,
  dueDate: null,
  repeat: null,
  repeatDay: null,
  repeatWeekday: null,
  nextId: null,
  stepId: null,
  study: false,
  reviewDays: null,
  ...extra,
})

const TASKS = [
  task('t-plain', 'Buy coffee'),
  task('media', 'Id that is also an old value', {
    description: 'alta, foco and semana are words here',
    priority: 'high',
  }),
  task('t-steps', 'Prepare the talk', {
    priority: 'low',
    subtasks: [
      { id: 's1', title: 'Outline', done: true },
      { id: 's2', title: 'Slides', done: false },
    ],
    pomodorosEstimated: 4,
    pomodorosDone: 2,
    focusMinutes: 10,
    todaySince: '2026-12-28',
  }),
  task('t-daily', 'Stretch', { dueDate: '2026-12-30', repeat: 'daily' }),
  task('t-weekdays', 'Read messages', { dueDate: '2026-12-31', repeat: 'weekdays' }),
  task('t-weekly', 'Clean the desk', { dueDate: '2027-01-02', repeat: 'weekly', repeatWeekday: 6 }),
  task('t-monthly', 'Pay the bill', { dueDate: '2027-01-31', repeat: 'monthly', repeatDay: 31 }),
  task('t-done', 'Send the form', { completed: true, completedAt: '2026-12-29T18:00:00.000Z' }),
  task('t-done-next', 'Water the plants', {
    completed: true,
    completedAt: '2026-12-29T09:00:00.000Z',
    dueDate: '2026-12-29',
    repeat: 'daily',
    nextId: 't-next',
  }),
  task('t-next', 'Water the plants', {
    createdAt: '2026-12-29T09:00:00.000Z',
    dueDate: '2026-12-30',
    repeat: 'daily',
  }),
  task('t-study', 'Review: Networks', { dueDate: '2027-01-02', study: true, reviewDays: 3 }),
  task('step-e2', 'Hooks', { todaySince: '2026-12-30', stepId: 'e2' }),
  task('step-e5', 'Processes', {
    createdAt: '2026-12-30T12:00:00.000Z',
    todaySince: '2026-12-30',
    stepId: 'e5',
  }),
]

const FOCUS_SESSIONS = [
  {
    id: 't-steps:1798621200000',
    taskId: 't-steps',
    title: 'Prepare the talk',
    at: '2026-12-30T09:00:00.000Z',
    minutes: 10,
  },
  { id: 'review:1798624800000', taskId: 'review', title: 'Review', at: '2026-12-30T10:00:00.000Z', minutes: 25 },
  { id: 'gone:1798538400000', taskId: 'gone', title: 'Deleted task', at: '2026-12-29T10:00:00.000Z', minutes: 30 },
]

const GOALS = [
  {
    id: 'g-course',
    name: 'React course',
    period: 'year',
    endDate: '2027-12-31',
    pace: { perDay: 2, days: [1, 3, 5] },
    paused: false,
    createdAt: CREATED,
    completedAt: null,
    lastDate: '2026-12-30',
    pathId: null,
    modules: [
      {
        id: 'mod1',
        name: 'Basics',
        steps: [
          { id: 'e1', title: 'JSX', doneDate: '2026-12-28', conceptId: null },
          { id: 'e2', title: 'Hooks', doneDate: null, conceptId: null },
        ],
      },
      {
        id: 'mod2',
        name: '',
        steps: [{ id: 'e3', title: 'meta: a title with an old name', doneDate: null, conceptId: null }],
      },
    ],
  },
  {
    id: 'g-paused',
    name: 'Walk more',
    period: 'week',
    endDate: '2027-01-03',
    pace: { perDay: 1, days: [0, 6] },
    paused: true,
    createdAt: CREATED,
    completedAt: null,
    lastDate: null,
    pathId: null,
    modules: [],
  },
  {
    id: 'g-done',
    name: 'Finish the book',
    period: 'month',
    endDate: '2026-12-31',
    pace: null,
    paused: false,
    createdAt: CREATED,
    completedAt: '2026-12-20T20:00:00.000Z',
    lastDate: null,
    pathId: null,
    modules: [
      {
        id: 'mod3',
        name: '',
        steps: [{ id: 'e4', title: 'Last chapter', doneDate: '2026-12-20', conceptId: null }],
      },
    ],
  },
  {
    id: 'g-path',
    name: 'Concurrency',
    period: 'month',
    endDate: '2026-12-31',
    pace: { perDay: 1, days: [1, 2, 3, 4, 5] },
    paused: false,
    createdAt: CREATED,
    completedAt: null,
    lastDate: '2026-12-30',
    pathId: 'concorrencia',
    modules: [
      {
        id: 'mod4',
        name: '',
        steps: [{ id: 'e5', title: 'Processes', doneDate: null, conceptId: 'so-processos' }],
      },
    ],
  },
]

const CARDS = [
  {
    id: 'own-1',
    topic: 'docker',
    theme: 'Imagens',
    level: 'beginner',
    type: 'options',
    question: 'O que é uma camada?',
    hint: 'Pense no build',
    options: [
      {
        text: 'Um passo do build',
        correct: true,
        reason: 'Cada instrução cria uma.',
        statement: 'Uma camada vem de uma instrução.',
      },
      {
        text: 'Um container',
        correct: false,
        reason: 'O container usa a imagem.',
        statement: 'Uma camada é um container.',
      },
    ],
    answer: '',
    source: { title: 'Docker', url: 'https://docs.docker.com/' },
  },
  {
    id: 'own-2',
    topic: 'Cooking',
    theme: 'Bread',
    level: 'advanced',
    type: 'open',
    question: 'Why rest the dough?',
    hint: '',
    options: [],
    answer: 'It relaxes the gluten.',
    source: null,
  },
  {
    id: 'alternativas',
    topic: 'Cooking',
    theme: 'Bread',
    level: null,
    type: 'open',
    question: 'Card with an old name as id',
    hint: '',
    options: [],
    answer: 'pergunta, resposta and nivel are words here',
    source: null,
  },
]

const review = (stage: number, dueDate: string, lastDate: string, reviews: number, misses: number) => ({
  stage,
  dueDate,
  lastDate,
  reviews,
  misses,
})

const CARD_REVIEWS = {
  d01: review(0, '2026-12-30', '2026-12-29', 3, 2),
  d02: review(1, '2027-01-01', '2026-12-29', 2, 0),
  d03: review(2, '2027-01-04', '2026-12-28', 3, 0),
  d04: review(3, '2027-01-10', '2026-12-26', 5, 1),
  'own-1': review(4, '2027-01-25', '2026-12-26', 6, 0),
  alternativas: review(5, '2027-02-20', '2026-12-22', 9, 1),
}

const REVIEW_ANSWERS = [
  { cardId: 'd01', at: '2026-12-29T10:00:00.000Z', correct: false, format: 'multiple-choice', days: 1, ms: 8200 },
  { cardId: 'd02', at: '2026-12-29T10:01:00.000Z', correct: true, format: 'true-false', days: null, ms: 3100 },
  { cardId: 'own-1', at: '2026-12-26T10:00:00.000Z', correct: true, format: 'flashcards', days: 15, ms: 12050 },
]

const REVIEW_PREFERENCES = {
  level: 'intermediate',
  format: 'true-false',
  count: 20,
  timed: true,
  hidden: ['nextjs', 'ia'],
  levels: { docker: 'advanced', Cooking: 'beginner' },
}

describe('convertLegacyBackup', () => {
  it('WEB-02.7: mantém todos os itens, ids, datas e textos do app anterior', () => {
    expect(convertLegacyBackup(sample('backup-v1-full'))).toEqual({
      app: 'trilhei',
      version: 2,
      exportedAt: '2026-12-30T12:00:00.000Z',
      tasks: TASKS,
      focusSessions: FOCUS_SESSIONS,
      goals: GOALS,
      cards: CARDS,
      cardReviews: CARD_REVIEWS,
      reviewAnswers: REVIEW_ANSWERS,
      reviewPreferences: REVIEW_PREFERENCES,
    })
  })

  it('um arquivo só com tarefas não ganha listas vazias', () => {
    const converted = convertLegacyBackup(sample('backup-v1-tasks-only'))
    expect(converted).toMatchObject({ app: 'trilhei', version: 2, tasks: TASKS })
    expect(converted).not.toHaveProperty('goals')
    expect(converted).not.toHaveProperty('cards')
  })

  it('mantém os campos e os valores que não conhece, para o normalize decidir', () => {
    const app = 'gerenciador-de-tarefas'
    const tasks = [{ id: 'a', priority: 'urgente', color: 'red', repeat: 7 }, null, 'text']
    expect(convertLegacyBackup({ app, versao: 1, extra: { nome: 'x' }, tasks, metas: 'x', revisoes: null })).toEqual({
      app: 'trilhei',
      version: 2,
      extra: { nome: 'x' },
      tasks,
      goals: 'x',
      cardReviews: null,
    })
  })

  it.each([
    ['a value that is not an object', null],
    ['a list', [1]],
    ['a file of another app', { app: 'other', versao: 1, metas: [] }],
    ['a file already in the new format', { app: 'trilhei', version: 2, tasks: [] }],
  ])('does not touch %s', (_, raw) => {
    expect(convertLegacyBackup(raw)).toBe(raw)
  })
})

describe('convertLegacyCards', () => {
  it('converte o arquivo de cartões do app anterior', () => {
    expect(convertLegacyCards(sample('cards-v1'))).toEqual({
      cards: [
        {
          id: 'exemplo-1',
          topic: 'Docker',
          theme: 'Networks',
          level: 'beginner',
          question: 'Em uma rede criada por você, como um container encontra o outro?',
          options: [
            {
              text: 'Pelo nome do container',
              correct: true,
              reason: 'O Docker tem um DNS interno nas redes criadas por você.',
            },
            {
              text: 'Só pelo endereço IP',
              correct: false,
              reason: 'O IP funciona, mas pode mudar quando o container é recriado.',
            },
          ],
        },
        {
          id: 'exemplo-2',
          topic: 'Inglês',
          theme: 'Verbos',
          question: 'We _____ the image before we run the container.',
          hint: 'construir',
          answer: 'build. Nós construímos a imagem antes de rodar o container.',
        },
      ],
      cardReviews: { 'exemplo-1': review(2, '2027-01-05', '2026-12-29', 3, 1) },
    })
  })

  it('converte a página de estudos, com os nomes de uma letra', () => {
    expect(convertLegacyCards(sample('cards-study-page'))).toEqual({
      cards: [
        {
          id: 'q1',
          topic: 'docker',
          theme: 'Imagens',
          question: 'O que é uma imagem?',
          options: [
            { text: 'Um modelo pronto', correct: true, reason: 'O container nasce dela.' },
            { text: 'Um processo', correct: false, reason: 'Processo é o container.' },
            { text: 'Uma rede', correct: false, reason: 'Rede liga containers.' },
          ],
        },
        {
          id: 'q2',
          topic: 'docker',
          theme: 'Imagens',
          question: 'Explique uma camada.',
          answer: 'É o resultado de um passo do build.',
        },
        {
          id: 'i1',
          topic: 'Inglês',
          theme: 'Verbos',
          question: 'We _____ the image.',
          hint: 'construir',
          options: [
            {
              text: 'build',
              correct: true,
              reason: 'build = construir. We build the image. Nós construímos a imagem. Passado: built.',
            },
            { text: 'buy', correct: false, reason: 'comprar' },
            { text: 'bring', correct: false, reason: 'trazer' },
          ],
        },
      ],
      cardReviews: {
        q1: review(2, '2027-01-05', '2026-12-29', 3, 1),
        i1: review(0, '2026-12-30', '2026-12-29', 1, 1),
      },
    })
  })

  it('mantém as revisões quando o arquivo mistura os dois formatos antigos', () => {
    const page = { lv: 2, due: '2027-01-05', last: '2026-12-29', n: 3, miss: 1 }
    const app = { passo: 2, proxima: '2027-01-05', ultima: '2026-12-29', vezes: 3, erros: 1 }
    const expected = { q1: review(2, '2027-01-05', '2026-12-29', 3, 1) }
    const card = { id: 'q1', assunto: 'docker', tema: 'Imagens', pergunta: 'O que é?', resposta: 'Um modelo' }
    const names = { docker: 'Docker' }

    expect(convertLegacyCards({ cartoes: [card], progresso: { q1: page } })).toMatchObject({ cardReviews: expected })
    expect(convertLegacyCards({ nomes: names, docker: [], revisoes: { q1: app } })).toMatchObject({
      cardReviews: expected,
    })
  })

  it('não mexe em um arquivo no formato novo', () => {
    const raw = { cards: [{ id: 'a', topic: 'docker' }] }
    expect(convertLegacyCards(raw)).toBe(raw)
  })
})
