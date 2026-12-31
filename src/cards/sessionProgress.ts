import type { Card } from './model'
import type { SessionItem } from './session'

export type SessionProgress = {
  queue: SessionItem[]
  total: number
  doneCount: number
  // A primeira resposta de cada cartão, por id do cartão
  firstOnes: Record<string, boolean>
  missed: Card[]
  answer: boolean | null
  turn: number
}

export function start(items: SessionItem[]): SessionProgress {
  return { queue: items, total: items.length, doneCount: 0, firstOnes: {}, missed: [], answer: null, turn: 0 }
}

export function answerItem(state: SessionProgress, correct: boolean): SessionProgress {
  const [first] = state.queue
  if (state.answer !== null || first === undefined) return state
  const { card } = first
  if (Object.hasOwn(state.firstOnes, card.id)) return { ...state, answer: correct }
  return {
    ...state,
    answer: correct,
    firstOnes: { ...state.firstOnes, [card.id]: correct },
    missed: correct ? state.missed : [...state.missed, card],
  }
}

export function advance(state: SessionProgress): SessionProgress {
  const [current, ...rest] = state.queue
  if (state.answer === null || current === undefined) return state
  return {
    ...state,
    queue: state.answer ? rest : [...rest, current],
    doneCount: state.doneCount + (state.answer ? 1 : 0),
    answer: null,
    turn: state.turn + 1,
  }
}
