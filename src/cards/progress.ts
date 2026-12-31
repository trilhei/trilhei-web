import { STAGES, status } from './schedule'
import type { Card } from './model'
import type { CardReview, CardReviews } from './schedule'

type LearningStage = 'newItems' | 'learning' | 'settling' | 'mastered'

export type ThemeProgress = Record<LearningStage, number> & {
  nome: string
  forToday: number
  proxima: string | null
  accuracy: number | null
}

const LEARNING_UP_TO = 3
const SETTLING_UP_TO = 15

function stepOf(record: CardReview | undefined): LearningStage {
  if (record === undefined) return 'newItems'
  const dias = STAGES[record.passo] ?? STAGES[0]
  if (dias <= LEARNING_UP_TO) return 'learning'
  return dias <= SETTLING_UP_TO ? 'settling' : 'mastered'
}

const sumOf = (records: CardReview[], field: 'vezes' | 'erros') =>
  records.reduce((total, record) => total + record[field], 0)

function summarize(nome: string, cartoes: Card[], revisoes: CardReviews, today: string): ThemeProgress {
  const records = cartoes.map(({ id }) => revisoes[id])
  const answeredItems = records.filter((record) => record !== undefined)
  const vezes = sumOf(answeredItems, 'vezes')
  const future = answeredItems.map(({ proxima }) => proxima).filter((day) => day > today)
  const etapas = { newItems: 0, learning: 0, settling: 0, mastered: 0 }
  for (const record of records) etapas[stepOf(record)]++
  return {
    nome,
    forToday: answeredItems.filter((record: CardReview | undefined) => status(record, today) === 'due').length,
    proxima: future.toSorted()[0] ?? null,
    accuracy: vezes === 0 ? null : (vezes - sumOf(answeredItems, 'erros')) / vezes,
    ...etapas,
  }
}

// `key` is the theme or the topic. The first of the list with cards for today is the suggestion of what to review
export function progressBy(key: 'tema' | 'assunto', cartoes: Card[], revisoes: CardReviews, today: string) {
  const nomes = [...new Set(cartoes.map((cartao) => cartao[key]))]
  return nomes
    .map((nome) =>
      summarize(
        nome,
        cartoes.filter((cartao) => cartao[key] === nome),
        revisoes,
        today,
      ),
    )
    .sort((a, b) => b.forToday - a.forToday || (a.forToday > 0 ? (a.accuracy ?? 0) - (b.accuracy ?? 0) : 0))
}
