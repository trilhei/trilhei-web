import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { timerOf } from '../pomodoro/timers'
import { useTimers } from '../pomodoro/usePomodoro'
import { loadSound, normalizeSound, saveSound, hasSound } from './preference'
import { SoundContext } from './soundContext'
import { createPlayer } from './player'
import type { Player } from './player'
import type { FocusSound } from './preference'
import type { ProviderProps } from '../tasks/TasksContext'

const GESTURES = ['pointerup', 'keydown']

let browserPlayer: Player | null = null
const defaultPlayer = () => (browserPlayer ??= createPlayer(window))

type Props = ProviderProps & { player?: Player | undefined }

export function SoundProvider({ storage = window.localStorage, player = defaultPlayer(), children }: Props) {
  const { timers, listenToNotices } = useTimers()
  const [sound, setSound] = useState(() => loadSound(storage))
  const state = timers.ativa === null ? null : timerOf(timers, timers.ativa)
  const focused = state !== null && state.rodando && state.periodo === 'foco'
  const ruido = focused && hasSound(sound) ? sound.tipo : null
  const playing = ruido !== null

  const changeSound = useCallback(
    (part: Partial<FocusSound>) => {
      const newItem = normalizeSound({ ...sound, ...part })
      setSound(newItem)
      saveSound(storage, newItem)
    },
    [sound, storage],
  )

  useOtherTab(storage, 'som', (value) => setSound(normalizeSound(value)))

  useEffect(() => player.changeVolume(sound.volume), [player, sound.volume])

  useEffect(() => listenToNotices(() => player.lower()), [player, listenToNotices])

  useEffect(() => {
    if (ruido === null) player.stop()
    else player.play(ruido)
  }, [player, ruido])

  useEffect(() => () => player.stop(), [player])

  // The browser blocks sound before the first tap, and the phone can interrupt it
  useEffect(() => {
    if (!playing) return undefined
    const wake = () => player.wake()
    const onReturn = () => document.visibilityState === 'visible' && player.wake()
    GESTURES.forEach((gesture) => window.addEventListener(gesture, wake))
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      GESTURES.forEach((gesture) => window.removeEventListener(gesture, wake))
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [player, playing])

  const value = useMemo(() => ({ sound, changeSound }), [sound, changeSound])

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>
}
