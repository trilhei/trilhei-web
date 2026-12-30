import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { timerOf } from '../pomodoro/timers'
import { useTimers } from '../pomodoro/usePomodoro'
import { loadSound, saveSound } from './preference'
import { normalizeSound, hasSound } from './focusSound'
import { SoundContext } from './soundContext'
import { createPlayer } from './player'
import type { Player } from './player'
import type { FocusSound } from './focusSound'
import type { ProviderProps } from '../tasks/TasksContext'

const GESTURES = ['pointerup', 'keydown']

let browserPlayer: Player | null = null
const defaultPlayer = () => (browserPlayer ??= createPlayer(window))

type Props = ProviderProps & { player?: Player | undefined }

export function SoundProvider({ storage = window.localStorage, player = defaultPlayer(), children }: Props) {
  const { timers, listenToNotices } = useTimers()
  const [sound, setSound] = useState(() => loadSound(storage))
  const state = timers.active === null ? null : timerOf(timers, timers.active)
  const focused = state !== null && state.running && state.period === 'focus'
  const noise = focused && hasSound(sound) ? sound.type : null
  const playing = noise !== null

  const changeSound = useCallback(
    (part: Partial<FocusSound>) => {
      const newItem = normalizeSound({ ...sound, ...part })
      setSound(newItem)
      saveSound(storage, newItem)
    },
    [sound, storage],
  )

  useOtherTab(storage, 'sound', (value) => setSound(normalizeSound(value)))

  useEffect(() => player.changeVolume(sound.volume), [player, sound.volume])

  useEffect(() => listenToNotices(() => player.lower()), [player, listenToNotices])

  useEffect(() => {
    if (noise === null) player.stop()
    else player.play(noise)
  }, [player, noise])

  useEffect(() => () => player.stop(), [player])

  // O navegador bloqueia o som antes do primeiro toque, e o celular pode interrompê-lo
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
