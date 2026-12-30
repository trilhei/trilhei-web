import { addDays } from '../lib/dates'
import type { CardFormat } from './model'

export const STAGES = [1, 3, 7, 15, 30, 60] as const

export type ReviewInterval = (typeof STAGES)[number]

export type CardReview = { passo: number; proxima: string; ultima: string; vezes: number; erros: number }

// By card id. A card with no answer yet is not here
export type CardReviews = Record<string, CardReview>

export type ReviewStatus = 'new' | 'vencido' | 'treino'

const ULTIMO_PASSO = STAGES.length - 1
// Metade dos chutes acerta em verdadeiro ou falso, então ele não leva o cartão além de 7 dias
const LIMITE_VERDADEIRO_FALSO = 2

export function situacao(record: CardReview | undefined, today: string): ReviewStatus {
  if (record === undefined) return 'new'
  return record.proxima <= today ? 'vencido' : 'treino'
}

function proximoPasso(passo: number, certo: boolean, formato: CardFormat) {
  if (!certo) return 0
  const limit = formato === 'verdadeiro-falso' ? Math.max(LIMITE_VERDADEIRO_FALSO, passo) : ULTIMO_PASSO
  return Math.min(passo + 1, limit)
}

export function responder(
  record: CardReview | undefined,
  { certo, formato, today }: { certo: boolean; formato: CardFormat; today: string },
) {
  if (situacao(record, today) === 'treino') return record
  const { passo: current, vezes, erros } = record ?? { passo: 0, vezes: 0, erros: 0 }
  const passo = proximoPasso(current, certo, formato)
  return {
    passo,
    proxima: addDays(today, STAGES[passo] ?? STAGES[0]),
    ultima: today,
    vezes: vezes + 1,
    erros: erros + (certo ? 0 : 1),
  }
}

// Ler devagar não é esquecer: o passo fica. Volta só amanhã porque a pessoa acabou de ler a resposta
export function esgotarTempo(record: CardReview | undefined, today: string) {
  if (record === undefined || situacao(record, today) !== 'vencido') return record
  return { ...record, proxima: addDays(today, 1), ultima: today }
}
