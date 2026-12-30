import { STAGES, status } from './schedule'
import type { Card } from './model'
import type { CardReview, CardReviews } from './schedule'

type LearningStage = 'newItems' | 'learning' | 'settling' | 'mastered'

export type ThemeProgress = Record<LearningStage, number> & {
  name: string
  forToday: number
  dueDate: string | null
  accuracy: number | null
}

const LEARNING_UP_TO = 3
const SETTLING_UP_TO = 15

function stepOf(record: CardReview | undefined): LearningStage {
  if (record === undefined) return 'newItems'
  const days = STAGES[record.stage] ?? STAGES[0]
  if (days <= LEARNING_UP_TO) return 'learning'
  return days <= SETTLING_UP_TO ? 'settling' : 'mastered'
}

const sumOf = (records: CardReview[], field: 'reviews' | 'misses') =>
  records.reduce((total, record) => total + record[field], 0)

function summarize(name: string, cards: Card[], cardReviews: CardReviews, today: string): ThemeProgress {
  const records = cards.map(({ id }) => cardReviews[id])
  const answeredItems = records.filter((record) => record !== undefined)
  const reviews = sumOf(answeredItems, 'reviews')
  const future = answeredItems.map(({ dueDate }) => dueDate).filter((day) => day > today)
  const steps = { newItems: 0, learning: 0, settling: 0, mastered: 0 }
  for (const record of records) steps[stepOf(record)]++
  return {
    name,
    forToday: answeredItems.filter((record: CardReview | undefined) => status(record, today) === 'due').length,
    dueDate: future.toSorted()[0] ?? null,
    accuracy: reviews === 0 ? null : (reviews - sumOf(answeredItems, 'misses')) / reviews,
    ...steps,
  }
}

// `key` is the theme or the topic. The first of the list with cards for today is the suggestion of what to review
export function progressBy(key: 'theme' | 'topic', cards: Card[], cardReviews: CardReviews, today: string) {
  const names = [...new Set(cards.map((card) => card[key]))]
  return names
    .map((name) =>
      summarize(
        name,
        cards.filter((card) => card[key] === name),
        cardReviews,
        today,
      ),
    )
    .sort((a, b) => b.forToday - a.forToday || (a.forToday > 0 ? (a.accuracy ?? 0) - (b.accuracy ?? 0) : 0))
}
