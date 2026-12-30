import type { Card } from './model'
import type { SessionItem } from './sessao'

export type SessionProgress = {
  fila: SessionItem[]
  total: number
  doneCount: number
  // The first answer of each card, by card id
  primeiras: Record<string, boolean>
  errados: Card[]
  resposta: boolean | null
  turn: number
}

export function start(items: SessionItem[]): SessionProgress {
  return { fila: items, total: items.length, doneCount: 0, primeiras: {}, errados: [], resposta: null, turn: 0 }
}

export function responderItem(state: SessionProgress, certo: boolean): SessionProgress {
  const [first] = state.fila
  if (state.resposta !== null || first === undefined) return state
  const { cartao } = first
  if (Object.hasOwn(state.primeiras, cartao.id)) return { ...state, resposta: certo }
  return {
    ...state,
    resposta: certo,
    primeiras: { ...state.primeiras, [cartao.id]: certo },
    errados: certo ? state.errados : [...state.errados, cartao],
  }
}

export function advance(state: SessionProgress): SessionProgress {
  const [current, ...rest] = state.fila
  if (state.resposta === null || current === undefined) return state
  return {
    ...state,
    fila: state.resposta ? rest : [...rest, current],
    doneCount: state.doneCount + (state.resposta ? 1 : 0),
    resposta: null,
    turn: state.turn + 1,
  }
}
