import { status } from './schedule'
import type { Card, CardFormat, CardLevel, CardOption, CardLevels, ReviewPreferences } from './model'
import type { CardReviews, ReviewStatus } from './schedule'

// Math.random in the app, and a fixed sequence in the tests
export type Random = () => number

export type SessionItem = { cartao: Card; practice: boolean; order: number[]; shown: number | null }

const MIN_TO_BALANCE = 10

// Reading four options, or remembering without them, takes longer than judging a sentence
export const secondsPerCard = (formato: CardFormat) => (formato === 'verdadeiro-falso' ? 15 : 30)

const integerUpTo = (limit: number, draw: Random) => Math.floor(draw() * limit)

function shuffle<T>(list: T[], draw: Random) {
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

export const levelOf = (cartao: Card, niveis: CardLevels): CardLevel | null => niveis[cartao.id] ?? cartao.nivel

type CardFilter = Pick<ReviewPreferences, 'nivel' | 'escondidos' | 'niveis'> & {
  assunto: string | null
  tema: string | null
}

export function filterCards(cartoes: Card[], { assunto, tema, nivel, escondidos, niveis }: CardFilter) {
  return cartoes.filter(
    (cartao: Card) =>
      !escondidos.includes(cartao.assunto) &&
      (assunto === null || cartao.assunto === assunto) &&
      (tema === null || cartao.tema === tema) &&
      (nivel === null || levelOf(cartao, niveis) === nivel),
  )
}

// The options with their place in the card, in the order drawn for the session
export const inOrder = ({ alternativas }: Pick<Card, 'alternativas'>, order: number[]) =>
  order.flatMap((index) => {
    const option = alternativas[index]
    return option === undefined ? [] : [{ option, index }]
  })

const hasStatement = (certa: boolean) => (option: CardOption) => option.certa === certa && option.afirmacao !== ''

// True or false needs a sentence written for it. An option alone is not a statement
export function fitsFormat(formato: CardFormat, { tipo, alternativas }: Pick<Card, 'tipo' | 'alternativas'>) {
  if (formato === 'flashcards') return true
  if (formato === 'verdadeiro-falso') return [true, false].every((certa) => alternativas.some(hasStatement(certa)))
  return tipo === 'alternativas'
}

type DueFilter = { revisoes: CardReviews; escondidos: string[]; today: string }

export function dailyCards(cartoes: Card[], { revisoes, escondidos, today }: DueFilter) {
  return cartoes.filter(({ id, assunto }) => !escondidos.includes(assunto) && status(revisoes[id], today) === 'due')
}

// Tells, for each position of the session, if the statement shown will be the true one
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

function shownStatement({ alternativas }: Card, trueOne: boolean, draw: Random) {
  const fits = hasStatement(trueOne)
  const indexes = alternativas.flatMap((option, i) => (fits(option) ? [i] : []))
  return indexes[integerUpTo(indexes.length, draw)] ?? null
}

type SessionChoice = {
  cartoes: Card[]
  revisoes: CardReviews
  formato: CardFormat
  quantidade: number
  today: string
  draw: Random
  priority?: (cartao: Card) => number
}

export function buildSession({
  cartoes,
  revisoes,
  formato,
  quantidade,
  today,
  draw,
  priority = () => 0,
}: SessionChoice): { leftOut: number; items: SessionItem[] } {
  const usable = cartoes.filter((cartao) => fitsFormat(formato, cartao))
  const group = (nome: ReviewStatus) =>
    shuffle(
      usable.filter(({ id }) => status(revisoes[id], today) === nome),
      draw,
    )
  // Sorting keeps the draw among cards of the same priority. Due cards do not wait for a level
  const byPriority = (list: Card[]) => list.toSorted((a, b) => priority(a) - priority(b))
  const sorted = [...group('due'), ...byPriority(group('new')), ...byPriority(group('practice'))]
  const chosenItems = quantidade === 0 ? sorted : sorted.slice(0, quantidade)
  const trueOnes = formato === 'verdadeiro-falso' ? drawTrueOnes(chosenItems.length, draw) : []

  return {
    leftOut: cartoes.length - usable.length,
    items: chosenItems.map((cartao, i) => ({
      cartao,
      practice: status(revisoes[cartao.id], today) === 'practice',
      order: shuffle(
        cartao.alternativas.map((_, index) => index),
        draw,
      ),
      shown: formato === 'verdadeiro-falso' ? shownStatement(cartao, trueOnes[i] ?? false, draw) : null,
    })),
  }
}
