import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { timerDe } from '../pomodoro/timers'
import { useTimers } from '../pomodoro/usePomodoro'
import { carregarSom, normalizarSom, salvarSom, temSom } from './preferencia'
import { SomContext } from './somContexto'
import { criarTocador } from './tocador'

const GESTOS = ['pointerup', 'keydown']

let tocadorDoNavegador = null
const tocadorPadrao = () => (tocadorDoNavegador ??= criarTocador(window))

export function SomProvider({ storage = window.localStorage, tocador = tocadorPadrao(), children }) {
  const { timers, ouvirAvisos } = useTimers()
  const [som, setSom] = useState(() => carregarSom(storage))
  const state = timers.ativa === null ? null : timerDe(timers, timers.ativa)
  const emFoco = state !== null && state.rodando && state.periodo === 'foco'
  const tocando = emFoco && temSom(som)

  const mudarSom = useCallback(
    (part) => {
      const newItem = normalizarSom({ ...som, ...part })
      setSom(newItem)
      salvarSom(storage, newItem)
    },
    [som, storage],
  )

  useOtherTab(storage, 'som', (value) => setSom(normalizarSom(value)))

  useEffect(() => tocador.mudarVolume(som.volume), [tocador, som.volume])

  useEffect(() => ouvirAvisos(() => tocador.abaixar()), [tocador, ouvirAvisos])

  useEffect(() => {
    if (tocando) tocador.play(som.tipo)
    else tocador.parar()
  }, [tocador, tocando, som.tipo])

  useEffect(() => () => tocador.parar(), [tocador])

  // O navegador bloqueia som antes do primeiro toque, e o celular pode interrompê-lo
  useEffect(() => {
    if (!tocando) return undefined
    const wake = () => tocador.wake()
    const aoVoltar = () => document.visibilityState === 'visible' && tocador.wake()
    GESTOS.forEach((gesto) => window.addEventListener(gesto, wake))
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      GESTOS.forEach((gesto) => window.removeEventListener(gesto, wake))
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [tocador, tocando])

  const value = useMemo(() => ({ som, mudarSom }), [som, mudarSom])

  return <SomContext.Provider value={value}>{children}</SomContext.Provider>
}
