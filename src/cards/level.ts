import { LEVELS } from './model'
import { levelOf } from './session'
import type { Card, CardLevel, CardLevels } from './model'
import type { CardReview, CardReviews } from './schedule'

const MIN_ANSWERS = 5
const ACCURACY_TO_ADVANCE = 0.8

// Um erro leva o passo de volta a zero, então acima de zero a última revisão foi um acerto
const lastWasRight = ({ stage }: CardReview) => stage > 0

export function isSolid(cards: Card[], cardReviews: CardReviews) {
  const answeredItems = cards.map(({ id }) => cardReviews[id]).filter((record) => record !== undefined)
  if (answeredItems.length < Math.min(MIN_ANSWERS, cards.length)) return false
  return answeredItems.filter(lastWasRight).length >= answeredItems.length * ACCURACY_TO_ADVANCE
}

// Um nível sem cartões conta como firme, para a pessoa não ficar presa nele
export function currentLevel(topicCards: Card[], cardReviews: CardReviews, levels: CardLevels) {
  const ofLevel = (level: CardLevel) => topicCards.filter((card) => levelOf(card, levels) === level)
  return LEVELS.find((level) => !isSolid(ofLevel(level), cardReviews)) ?? 'advanced'
}

// Quanto menor, mais cedo: o nível atual, os mais difíceis e, por último, os mais fáceis
export function priorityByLevel(cards: Card[], cardReviews: CardReviews, levels: CardLevels) {
  const topics = [...new Set(cards.map(({ topic }) => topic))]
  const currentPosition = (id: string) =>
    LEVELS.indexOf(
      currentLevel(
        cards.filter(({ topic }) => topic === id),
        cardReviews,
        levels,
      ),
    )
  const currentItems = new Map(topics.map((id) => [id, currentPosition(id)]))
  return (card: Card) => {
    const level = levelOf(card, levels)
    if (level === null) return LEVELS.length
    const position = LEVELS.indexOf(level)
    const current = currentItems.get(card.topic) ?? 0
    return position >= current ? position - current : LEVELS.length - position - 1
  }
}
