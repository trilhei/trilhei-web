import { daysBetween } from '../lib/dates'
import { isOneOf } from '../lib/isOneOf'
import { ANSWER_FORMATS } from './model'
import type { AnswerFormat } from './model'
import type { CardReview } from './schedule'

export type Answer = { correct: boolean; format: AnswerFormat; today: string; now: number; ms: number }

export type AnswerRecord = {
  cardId: string
  at: string
  correct: boolean
  format: AnswerFormat
  days: number | null
  ms: number
}

const isWholeNumber = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0

export function createAnswer(
  cardId: string,
  record: CardReview | undefined,
  { correct, format, today, now, ms }: Answer,
): AnswerRecord {
  return {
    cardId,
    at: new Date(now).toISOString(),
    correct,
    format,
    // O relógio do aparelho pode ter voltado desde a última revisão
    days: record === undefined ? null : Math.max(0, daysBetween(record.lastDate, today)),
    ms: Math.round(ms),
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function isAnswer(raw: unknown): raw is AnswerRecord {
  return (
    isObject(raw) &&
    typeof raw.cardId === 'string' &&
    raw.cardId !== '' &&
    typeof raw.at === 'string' &&
    !Number.isNaN(Date.parse(raw.at)) &&
    typeof raw.correct === 'boolean' &&
    isOneOf(ANSWER_FORMATS, raw.format) &&
    (raw.days === null || isWholeNumber(raw.days)) &&
    isWholeNumber(raw.ms)
  )
}

export function normalizeAnswers(raw: unknown): AnswerRecord[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(isAnswer)
    .map(({ cardId, at, correct, format, days, ms }) => ({ cardId, at, correct, format, days, ms }))
}

const keyOf = ({ cardId, at }: AnswerRecord) => `${cardId} ${at}`

export function mergeAnswers(currentItems: AnswerRecord[], newItems: AnswerRecord[]) {
  const byKey = new Map(currentItems.map((answer) => [keyOf(answer), answer]))
  for (const answer of newItems) {
    if (!byKey.has(keyOf(answer))) byKey.set(keyOf(answer), answer)
  }
  return byKey.size === currentItems.length ? currentItems : [...byKey.values()]
}
