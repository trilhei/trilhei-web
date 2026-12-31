import type { SessionItem } from './session'

// Um cartão ou um exercício. A fila só precisa saber qual é
type Queued = { card: { id: string } }

export type SessionProgress<T extends Queued = SessionItem> = {
  queue: T[]
  total: number
  doneCount: number
  // A primeira resposta de cada cartão, por id do cartão
  firstOnes: Record<string, boolean>
  missed: T['card'][]
  answer: boolean | null
  turn: number
}

export function start<T extends Queued>(items: T[]): SessionProgress<T> {
  return { queue: items, total: items.length, doneCount: 0, firstOnes: {}, missed: [], answer: null, turn: 0 }
}

export function answerItem<T extends Queued>(state: SessionProgress<T>, correct: boolean): SessionProgress<T> {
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

export function advance<T extends Queued>(state: SessionProgress<T>): SessionProgress<T> {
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
