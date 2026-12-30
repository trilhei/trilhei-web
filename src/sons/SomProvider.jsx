import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { timerDe } from '../pomodoro/timers'
import { useTimers } from '../pomodoro/usePomodoro'
import { loadSound, normalizeSound, saveSound, hasSound } from '../sounds/preference'
import { SomContext } from './somContexto'
import { createPlayer } from '../sounds/player'

const GESTOS = ['pointerup', 'keydown']

let tocadorDoNavegador = null
const tocadorPadrao = () => (tocadorDoNavegador ??= createPlayer(window))

export function SomProvider({ storage = window.localStorage, tocador = tocadorPadrao(), children }) {
  const { timers, ouvirAvisos } = useTimers()
  const [sound, setSom] = useState(() => loadSound(storage))
  const state = timers.ativa === null ? null : timerDe(timers, timers.ativa)
  const emFoco = state !== null && state.rodando && state.periodo === 'foco'
  const tocando = emFoco && hasSound(sound)

  const mudarSom = useCallback(
    (part) => {
      const newItem = normalizeSound({ ...sound, ...part })
      setSom(newItem)
      saveSound(storage, newItem)
    },
    [sound, storage],
  )

  useOtherTab(storage, 'som', (value) => setSom(normalizeSound(value)))

  useEffect(() => tocador.changeVolume(sound.volume), [tocador, sound.volume])

  useEffect(() => ouvirAvisos(() => tocador.lower()), [tocador, ouvirAvisos])

  useEffect(() => {
    if (tocando) tocador.play(sound.tipo)
    else tocador.stop()
  }, [tocador, tocando, sound.tipo])

  useEffect(() => () => tocador.stop(), [tocador])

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

  const value = useMemo(() => ({ sound, mudarSom }), [sound, mudarSom])

  return <SomContext.Provider value={value}>{children}</SomContext.Provider>
}
