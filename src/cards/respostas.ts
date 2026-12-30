import { daysBetween } from '../lib/dates'
import { isOneOf } from '../lib/isOneOf'
import { FORMATOS } from './model'
import type { CardFormat } from './model'
import type { CardReview } from './revisao'

export type Answer = { certo: boolean; formato: CardFormat; today: string; now: number; ms: number }

export type AnswerRecord = {
  cartao: string
  em: string
  certo: boolean
  formato: CardFormat
  dias: number | null
  ms: number
}

const inteiro = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0

export function criarResposta(
  cartao: string,
  record: CardReview | undefined,
  { certo, formato, today, now, ms }: Answer,
): AnswerRecord {
  return {
    cartao,
    em: new Date(now).toISOString(),
    certo,
    formato,
    // O relógio do aparelho pode ter voltado desde a última revisão
    dias: record === undefined ? null : Math.max(0, daysBetween(record.ultima, today)),
    ms: Math.round(ms),
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function ehResposta(raw: unknown): raw is AnswerRecord {
  return (
    isObject(raw) &&
    typeof raw.cartao === 'string' &&
    raw.cartao !== '' &&
    typeof raw.em === 'string' &&
    !Number.isNaN(Date.parse(raw.em)) &&
    typeof raw.certo === 'boolean' &&
    isOneOf(FORMATOS, raw.formato) &&
    (raw.dias === null || inteiro(raw.dias)) &&
    inteiro(raw.ms)
  )
}

export function normalizarRespostas(raw: unknown): AnswerRecord[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(ehResposta)
    .map(({ cartao, em, certo, formato, dias, ms }) => ({ cartao, em, certo, formato, dias, ms }))
}

const chaveDe = ({ cartao, em }: AnswerRecord) => `${cartao} ${em}`

export function juntarRespostas(currentItems: AnswerRecord[], newItems: AnswerRecord[]) {
  const porChave = new Map(currentItems.map((resposta) => [chaveDe(resposta), resposta]))
  for (const resposta of newItems) {
    if (!porChave.has(chaveDe(resposta))) porChave.set(chaveDe(resposta), resposta)
  }
  return porChave.size === currentItems.length ? currentItems : [...porChave.values()]
}
