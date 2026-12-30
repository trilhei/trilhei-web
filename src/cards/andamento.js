export function start(items) {
  return { fila: items, total: items.length, doneCount: 0, primeiras: {}, errados: [], resposta: null, turn: 0 }
}

export function responderItem(state, certo) {
  if (state.resposta !== null || state.fila.length === 0) return state
  const { cartao } = state.fila[0]
  if (Object.hasOwn(state.primeiras, cartao.id)) return { ...state, resposta: certo }
  return {
    ...state,
    resposta: certo,
    primeiras: { ...state.primeiras, [cartao.id]: certo },
    errados: certo ? state.errados : [...state.errados, cartao],
  }
}

export function advance(state) {
  if (state.resposta === null) return state
  const [current, ...rest] = state.fila
  return {
    ...state,
    fila: state.resposta ? rest : [...rest, current],
    doneCount: state.doneCount + (state.resposta ? 1 : 0),
    resposta: null,
    turn: state.turn + 1,
  }
}
