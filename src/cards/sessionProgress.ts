import type { Card } from './model'
import type { SessionItem } from './session'

export type SessionProgress = {
  queue: SessionItem[]
  total: number
  doneCount: number
  // The first answer of each card, by card id
  firstOnes: Record<string, boolean>
  missed: Card[]
  resposta: boolean | null
  turn: number
}

export function start(items: SessionItem[]): SessionProgress {
  return { queue: items, total: items.length, doneCount: 0, firstOnes: {}, missed: [], resposta: null, turn: 0 }
}

export function answerItem(state: SessionProgress, certo: boolean): SessionProgress {
  const [first] = state.queue
  if (state.resposta !== null || first === undefined) return state
  const { cartao } = first
  if (Object.hasOwn(state.firstOnes, cartao.id)) return { ...state, resposta: certo }
  return {
    ...state,
    resposta: certo,
    firstOnes: { ...state.firstOnes, [cartao.id]: certo },
    missed: certo ? state.missed : [...state.missed, cartao],
  }
}

export function advance(state: SessionProgress): SessionProgress {
  const [current, ...rest] = state.queue
  if (state.resposta === null || current === undefined) return state
  return {
    ...state,
    queue: state.resposta ? rest : [...rest, current],
    doneCount: state.doneCount + (state.resposta ? 1 : 0),
    resposta: null,
    turn: state.turn + 1,
  }
}
