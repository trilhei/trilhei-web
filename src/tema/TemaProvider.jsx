import { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { aplicarTema, carregarTema, normalizarTema, salvarTema } from './tema'
import { TemaContext } from './temaContexto'

export function TemaProvider({ storage = window.localStorage, children }) {
  const [tema, setTema] = useState(() => carregarTema(storage))

  const mudarTema = useCallback(
    (novo) => {
      setTema(novo)
      salvarTema(storage, novo)
    },
    [storage],
  )

  useOtherTab(storage, 'tema', (value) => setTema(normalizarTema(value)))
  useLayoutEffect(() => aplicarTema(tema), [tema])

  const value = useMemo(() => ({ tema, mudarTema }), [tema, mudarTema])
  return <TemaContext.Provider value={value}>{children}</TemaContext.Provider>
}
