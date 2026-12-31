import { status } from './schedule'
import type { Card, CardFormat, CardLevel, CardOption, CardLevels, ReviewPreferences } from './model'
import type { CardReviews, ReviewStatus } from './schedule'

// Math.random no app, e uma sequência fixa nos testes
export type Random = () => number

export type SessionItem = { card: Card; practice: boolean; order: number[]; shown: number | null }

const MIN_TO_BALANCE = 10

// Ler quatro alternativas, ou lembrar sem elas, demora mais do que julgar uma frase
export const secondsPerCard = (format: CardFormat) => (format === 'true-false' ? 15 : 30)

const integerUpTo = (limit: number, draw: Random) => Math.floor(draw() * limit)

export function shuffle<T>(list: T[], draw: Random) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = integerUpTo(i + 1, draw)
    const [a, b] = [copy[i], copy[j]]
    if (a === undefined || b === undefined) continue
    copy[i] = b
    copy[j] = a
  }
  return copy
}

export const levelOf = (card: Card, levels: CardLevels): CardLevel | null => levels[card.id] ?? card.level

type CardFilter = Pick<ReviewPreferences, 'level' | 'hidden' | 'levels'> & {
  topic: string | null
  theme: string | null
}

export function filterCards(cards: Card[], { topic, theme, level, hidden, levels }: CardFilter) {
  return cards.filter(
    (card: Card) =>
      !hidden.includes(card.topic) &&
      (topic === null || card.topic === topic) &&
      (theme === null || card.theme === theme) &&
      (level === null || levelOf(card, levels) === level),
  )
}

// As alternativas com a posição delas no cartão, na ordem sorteada para a sessão
export const inOrder = ({ options }: Pick<Card, 'options'>, order: number[]) =>
  order.flatMap((index) => {
    const option = options[index]
    return option === undefined ? [] : [{ option, index }]
  })

const hasStatement = (correct: boolean) => (option: CardOption) => option.correct === correct && option.statement !== ''

// O verdadeiro ou falso precisa de uma frase escrita para ele. Uma alternativa sozinha não é uma afirmação
export function fitsFormat(format: CardFormat, { type, options }: Pick<Card, 'type' | 'options'>) {
  if (format === 'flashcards') return true
  if (format === 'true-false') return [true, false].every((correct) => options.some(hasStatement(correct)))
  return type === 'options'
}

type DueFilter = { cardReviews: CardReviews; hidden: string[]; today: string }

export function dailyCards<T extends Pick<Card, 'id' | 'topic'>>(
  cards: T[],
  { cardReviews, hidden, today }: DueFilter,
) {
  return cards.filter(({ id, topic }) => !hidden.includes(topic) && status(cardReviews[id], today) === 'due')
}

// Diz, para cada posição da sessão, se a afirmação mostrada será a verdadeira
function drawTrueOnes(total: number, draw: Random) {
  if (total < MIN_TO_BALANCE) return Array.from({ length: total }, () => draw() < 0.5)
  const minimum = Math.ceil(total * 0.4)
  const maximum = Math.floor(total * 0.6)
  const howMany = minimum + integerUpTo(maximum - minimum + 1, draw)
  return shuffle(
    Array.from({ length: total }, (_, i) => i < howMany),
    draw,
  )
}

function shownStatement({ options }: Card, trueOne: boolean, draw: Random) {
  const fits = hasStatement(trueOne)
  const indexes = options.flatMap((option, i) => (fits(option) ? [i] : []))
  return indexes[integerUpTo(indexes.length, draw)] ?? null
}

type SessionChoice = {
  cards: Card[]
  cardReviews: CardReviews
  format: CardFormat
  count: number
  today: string
  draw: Random
  priority?: (card: Card) => number
}

export function buildSession({ cards, cardReviews, format, count, today, draw, priority = () => 0 }: SessionChoice): {
  leftOut: number
  items: SessionItem[]
} {
  const usable = cards.filter((card) => fitsFormat(format, card))
  const group = (name: ReviewStatus) =>
    shuffle(
      usable.filter(({ id }) => status(cardReviews[id], today) === name),
      draw,
    )
  // A ordenação mantém o sorteio entre cartões da mesma prioridade. Cartões vencidos não esperam por um nível
  const byPriority = (list: Card[]) => list.toSorted((a, b) => priority(a) - priority(b))
  const sorted = [...group('due'), ...byPriority(group('new')), ...byPriority(group('practice'))]
  const chosenItems = count === 0 ? sorted : sorted.slice(0, count)
  const trueOnes = format === 'true-false' ? drawTrueOnes(chosenItems.length, draw) : []

  return {
    leftOut: cards.length - usable.length,
    items: chosenItems.map((card, i) => ({
      card,
      practice: status(cardReviews[card.id], today) === 'practice',
      order: shuffle(
        card.options.map((_, index) => index),
        draw,
      ),
      shown: format === 'true-false' ? shownStatement(card, trueOnes[i] ?? false, draw) : null,
    })),
  }
}
