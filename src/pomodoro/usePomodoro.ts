import { useContext } from 'react'
import { RelogioContext, TimersContext } from './contextos'
import { remaining } from './pomodoro'
import { timerDe } from './timers'
import type { FocusTarget } from '../focuses/reviewFocus'

export function useTimers() {
  const context = useContext(TimersContext)
  if (context === null) {
    throw new Error('useTimers must be used inside <PomodoroProvider>')
  }
  return context
}

export function usePomodoro({ id, focusMinutes }: Pick<FocusTarget, 'id' | 'focusMinutes'>) {
  const { timers, start, pause, reset, skip, backToFocus, encerrar } = useTimers()
  const now = useContext(RelogioContext)
  const state = timerDe(timers, id, focusMinutes)
  return {
    state,
    restanteMs: remaining(state, now),
    start: () => start(id),
    pause: () => pause(id),
    reset: () => reset(id),
    skip: () => skip(id),
    backToFocus: () => backToFocus(id),
    encerrar: () => encerrar(id),
  }
}
