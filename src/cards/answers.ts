import { daysBetween } from '../lib/dates'
import { isOneOf } from '../lib/isOneOf'
import { FORMATS } from './model'
import type { CardFormat } from './model'
import type { CardReview } from './schedule'

export type Answer = { certo: boolean; formato: CardFormat; today: string; now: number; ms: number }

export type AnswerRecord = {
  cartao: string
  em: string
  certo: boolean
  formato: CardFormat
  dias: number | null
  ms: number
}

const isWholeNumber = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0

export function createAnswer(
  cartao: string,
  record: CardReview | undefined,
  { certo, formato, today, now, ms }: Answer,
): AnswerRecord {
  return {
    cartao,
    em: new Date(now).toISOString(),
    certo,
    formato,
    // The device clock may have gone back since the last review
    dias: record === undefined ? null : Math.max(0, daysBetween(record.ultima, today)),
    ms: Math.round(ms),
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function isAnswer(raw: unknown): raw is AnswerRecord {
  return (
    isObject(raw) &&
    typeof raw.cartao === 'string' &&
    raw.cartao !== '' &&
    typeof raw.em === 'string' &&
    !Number.isNaN(Date.parse(raw.em)) &&
    typeof raw.certo === 'boolean' &&
    isOneOf(FORMATS, raw.formato) &&
    (raw.dias === null || isWholeNumber(raw.dias)) &&
    isWholeNumber(raw.ms)
  )
}

export function normalizeAnswers(raw: unknown): AnswerRecord[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(isAnswer)
    .map(({ cartao, em, certo, formato, dias, ms }) => ({ cartao, em, certo, formato, dias, ms }))
}

const keyOf = ({ cartao, em }: AnswerRecord) => `${cartao} ${em}`

export function mergeAnswers(currentItems: AnswerRecord[], newItems: AnswerRecord[]) {
  const byKey = new Map(currentItems.map((resposta) => [keyOf(resposta), resposta]))
  for (const resposta of newItems) {
    if (!byKey.has(keyOf(resposta))) byKey.set(keyOf(resposta), resposta)
  }
  return byKey.size === currentItems.length ? currentItems : [...byKey.values()]
}
