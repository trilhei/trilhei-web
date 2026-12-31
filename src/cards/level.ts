import { LEVELS } from './model'
import { levelOf } from './session'
import type { Card, CardLevel, CardLevels } from './model'
import type { CardReview, CardReviews } from './schedule'

const MIN_ANSWERS = 5
const ACCURACY_TO_ADVANCE = 0.8

// A mistake takes the stage back to zero, so above zero the last review was right
const lastWasRight = ({ passo }: CardReview) => passo > 0

export function isSolid(cartoes: Card[], revisoes: CardReviews) {
  const answeredItems = cartoes.map(({ id }) => revisoes[id]).filter((record) => record !== undefined)
  if (answeredItems.length < Math.min(MIN_ANSWERS, cartoes.length)) return false
  return answeredItems.filter(lastWasRight).length >= answeredItems.length * ACCURACY_TO_ADVANCE
}

// A level without cards counts as solid, so the person is not stuck in it
export function currentLevel(topicCards: Card[], revisoes: CardReviews, niveis: CardLevels) {
  const ofLevel = (nivel: CardLevel) => topicCards.filter((cartao) => levelOf(cartao, niveis) === nivel)
  return LEVELS.find((nivel) => !isSolid(ofLevel(nivel), revisoes)) ?? 'avancado'
}

// The lower, the sooner: the current level, the harder ones and, at last, the easier ones
export function priorityByLevel(cartoes: Card[], revisoes: CardReviews, niveis: CardLevels) {
  const topics = [...new Set(cartoes.map(({ assunto }) => assunto))]
  const currentPosition = (id: string) =>
    LEVELS.indexOf(
      currentLevel(
        cartoes.filter(({ assunto }) => assunto === id),
        revisoes,
        niveis,
      ),
    )
  const currentItems = new Map(topics.map((id) => [id, currentPosition(id)]))
  return (cartao: Card) => {
    const nivel = levelOf(cartao, niveis)
    if (nivel === null) return LEVELS.length
    const position = LEVELS.indexOf(nivel)
    const current = currentItems.get(cartao.assunto) ?? 0
    return position >= current ? position - current : LEVELS.length - position - 1
  }
}
