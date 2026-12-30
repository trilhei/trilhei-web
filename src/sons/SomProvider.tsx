import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { timerDe } from '../pomodoro/timers'
import { useTimers } from '../pomodoro/usePomodoro'
import { loadSound, normalizeSound, saveSound, hasSound } from '../sounds/preference'
import { SomContext } from './somContexto'
import { createPlayer } from '../sounds/player'
import type { Player } from '../sounds/player'
import type { FocusSound } from '../sounds/preference'
import type { ProviderProps } from '../tasks/TasksContext'

const GESTOS = ['pointerup', 'keydown']

let tocadorDoNavegador: Player | null = null
const tocadorPadrao = () => (tocadorDoNavegador ??= createPlayer(window))

type Props = ProviderProps & { tocador?: Player | undefined }

export function SomProvider({ storage = window.localStorage, tocador = tocadorPadrao(), children }: Props) {
  const { timers, ouvirAvisos } = useTimers()
  const [sound, setSom] = useState(() => loadSound(storage))
  const state = timers.ativa === null ? null : timerDe(timers, timers.ativa)
  const emFoco = state !== null && state.rodando && state.periodo === 'foco'
  const ruido = emFoco && hasSound(sound) ? sound.tipo : null
  const tocando = ruido !== null

  const mudarSom = useCallback(
    (part: Partial<FocusSound>) => {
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
    if (ruido === null) tocador.stop()
    else tocador.play(ruido)
  }, [tocador, ruido])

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
