import { isOneOf } from '../lib/isOneOf'

export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const
export const FORMATS = ['flashcards', 'multiple-choice', 'true-false'] as const

// Um exercício guarda a resposta junto das dos cartões, mas não é um jeito de ver um cartão
export const ANSWER_FORMATS = [...FORMATS, 'fill-blank'] as const

export type CardLevel = (typeof LEVELS)[number]
export type CardFormat = (typeof FORMATS)[number]
export type AnswerFormat = (typeof ANSWER_FORMATS)[number]

export type CardOption = { text: string; correct: boolean; reason: string; statement: string }

export type Card = {
  id: string
  topic: string
  theme: string
  level: CardLevel | null
  type: 'options' | 'open'
  question: string
  hint: string
  options: CardOption[]
  answer: string
  source: { title: string; url: string } | null
}

// Zero quer dizer todos os cartões da escolha
export const COUNTS = [10, 20, 30, 0] as const

// O nível que a pessoa deu a um cartão, por id do cartão
export type CardLevels = Record<string, CardLevel>

export type ReviewPreferences = {
  level: CardLevel | null
  format: CardFormat
  count: (typeof COUNTS)[number]
  timed: boolean
  hidden: string[]
  levels: CardLevels
}

export const DEFAULT_PREFERENCES: ReviewPreferences = {
  level: null,
  format: 'flashcards',
  count: 10,
  timed: false,
  hidden: [],
  levels: {},
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

function normalizeOptions(raw: unknown): CardOption[] {
  if (!Array.isArray(raw)) return []
  const options = raw
    .filter(isObject)
    .map((item) => ({
      text: text(item.text),
      correct: item.correct === true,
      reason: text(item.reason),
      statement: text(item.statement),
    }))
    .filter((option) => option.text !== '')
  const rightOnes = options.filter(({ correct }) => correct).length
  return rightOnes === 1 && options.length > 1 ? options : []
}

function normalizeSource(raw: unknown): Card['source'] {
  if (!isObject(raw)) return null
  const source = { title: text(raw.title), url: text(raw.url) }
  return source.title !== '' && source.url.startsWith('https://') ? source : null
}

export function normalizeCard(raw: unknown): Card | null {
  if (!isObject(raw)) return null
  const id = text(raw.id)
  const topic = text(raw.topic)
  const question = text(raw.question)
  const answer = text(raw.answer)
  const options = normalizeOptions(raw.options)
  if (id === '' || topic === '' || question === '' || (answer === '' && options.length === 0)) return null

  return {
    id,
    topic,
    theme: text(raw.theme) || 'Geral',
    level: isOneOf(LEVELS, raw.level) ? raw.level : null,
    type: options.length > 0 ? 'options' : 'open',
    question,
    hint: text(raw.hint),
    options,
    answer,
    source: normalizeSource(raw.source),
  }
}

// Um cartão com o mesmo id troca o texto no lugar. O progresso fica à parte, por id
export function mergeCards(currentItems: Card[], newItems: Card[]) {
  const byId = new Map(currentItems.map((card) => [card.id, card]))
  for (const card of newItems) byId.set(card.id, card)
  return [...byId.values()]
}

export const normalizeCards = (raw: unknown) =>
  Array.isArray(raw) ? raw.map(normalizeCard).filter((card) => card !== null) : []

const isText = (value: unknown): value is string => typeof value === 'string' && value !== ''

export function normalizePreferences(raw: unknown): ReviewPreferences {
  if (!isObject(raw)) return DEFAULT_PREFERENCES
  return {
    level: isOneOf(LEVELS, raw.level) ? raw.level : null,
    format: isOneOf(FORMATS, raw.format) ? raw.format : DEFAULT_PREFERENCES.format,
    count: isOneOf(COUNTS, raw.count) ? raw.count : DEFAULT_PREFERENCES.count,
    timed: raw.timed === true,
    hidden: Array.isArray(raw.hidden) ? raw.hidden.filter(isText) : [],
    levels: isObject(raw.levels)
      ? Object.fromEntries(
          Object.entries(raw.levels).filter((entry): entry is [string, CardLevel] => isOneOf(LEVELS, entry[1])),
        )
      : {},
  }
}

export function mergePreferences(currentItems: ReviewPreferences, newItems: ReviewPreferences): ReviewPreferences {
  return {
    ...currentItems,
    hidden: [...new Set([...currentItems.hidden, ...newItems.hidden])],
    levels: { ...newItems.levels, ...currentItems.levels },
  }
}
