import { addDays } from '../lib/dates'
import type { CardFormat } from './model'

export const STAGES = [1, 3, 7, 15, 30, 60] as const

export type ReviewInterval = (typeof STAGES)[number]

export type CardReview = { passo: number; proxima: string; ultima: string; vezes: number; erros: number }

// By card id. A card with no answer yet is not here
export type CardReviews = Record<string, CardReview>

export type ReviewStatus = 'new' | 'due' | 'practice'

const LAST_STAGE = STAGES.length - 1
// Half of the guesses are right in true or false, so it does not take a card beyond 7 days
const TRUE_FALSE_LIMIT = 2

export function status(record: CardReview | undefined, today: string): ReviewStatus {
  if (record === undefined) return 'new'
  return record.proxima <= today ? 'due' : 'practice'
}

function nextStage(passo: number, certo: boolean, formato: CardFormat) {
  if (!certo) return 0
  const limit = formato === 'verdadeiro-falso' ? Math.max(TRUE_FALSE_LIMIT, passo) : LAST_STAGE
  return Math.min(passo + 1, limit)
}

export function answer(
  record: CardReview | undefined,
  { certo, formato, today }: { certo: boolean; formato: CardFormat; today: string },
) {
  if (status(record, today) === 'practice') return record
  const { passo: current, vezes, erros } = record ?? { passo: 0, vezes: 0, erros: 0 }
  const passo = nextStage(current, certo, formato)
  return {
    passo,
    proxima: addDays(today, STAGES[passo] ?? STAGES[0]),
    ultima: today,
    vezes: vezes + 1,
    erros: erros + (certo ? 0 : 1),
  }
}

// Reading slowly is not forgetting: the stage stays. It comes back tomorrow because the person has just read the answer
export function runOutOfTime(record: CardReview | undefined, today: string) {
  if (record === undefined || status(record, today) !== 'due') return record
  return { ...record, proxima: addDays(today, 1), ultima: today }
}
