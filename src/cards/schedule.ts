import { addDays, isValidDay } from '../lib/dates'
import type { AnswerFormat } from './model'

export const STAGES = [1, 3, 7, 15, 30, 60] as const

export type ReviewInterval = (typeof STAGES)[number]

export type CardReview = { stage: number; dueDate: string; lastDate: string; reviews: number; misses: number }

// Por id do cartão. Um cartão ainda sem resposta não aparece aqui
export type CardReviews = Record<string, CardReview>

export type ReviewStatus = 'new' | 'due' | 'practice'

const LAST_STAGE = STAGES.length - 1
// Metade dos chutes acerta no verdadeiro ou falso, então ele não leva um cartão além de 7 dias
const TRUE_FALSE_LIMIT = 2

export function status(record: CardReview | undefined, today: string): ReviewStatus {
  if (record === undefined) return 'new'
  return record.dueDate <= today ? 'due' : 'practice'
}

function nextStage(stage: number, correct: boolean, format: AnswerFormat) {
  if (!correct) return 0
  const limit = format === 'true-false' ? Math.max(TRUE_FALSE_LIMIT, stage) : LAST_STAGE
  return Math.min(stage + 1, limit)
}

export function answer(
  record: CardReview | undefined,
  { correct, format, today }: { correct: boolean; format: AnswerFormat; today: string },
) {
  if (status(record, today) === 'practice') return record
  const { stage: current, reviews, misses } = record ?? { stage: 0, reviews: 0, misses: 0 }
  const stage = nextStage(current, correct, format)
  return {
    stage,
    dueDate: addDays(today, STAGES[stage] ?? STAGES[0]),
    lastDate: today,
    reviews: reviews + 1,
    misses: misses + (correct ? 0 : 1),
  }
}

// Ler devagar não é esquecer: o passo fica. Ele volta amanhã porque a pessoa acabou de ler a resposta
export function runOutOfTime(record: CardReview | undefined, today: string) {
  if (record === undefined || status(record, today) !== 'due') return record
  return { ...record, dueDate: addDays(today, 1), lastDate: today }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isCount = (value: unknown, minimum: number): value is number =>
  Number.isInteger(value) && Number(value) >= minimum

function isRecord(raw: unknown): raw is CardReview {
  return (
    isObject(raw) &&
    isCount(raw.stage, 0) &&
    raw.stage < STAGES.length &&
    isValidDay(raw.dueDate) &&
    isValidDay(raw.lastDate) &&
    isCount(raw.reviews, 1) &&
    isCount(raw.misses, 0)
  )
}

export function normalizeReviews(raw: unknown): CardReviews {
  if (!isObject(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).flatMap(([id, record]) => {
      if (!isRecord(record)) return []
      const { stage, dueDate, lastDate, reviews, misses } = record
      return [[id, { stage, dueDate, lastDate, reviews, misses }] as const]
    }),
  )
}
