import { useContext } from 'react'
import { ClockContext, TimersContext } from './contexts'
import { remaining } from './pomodoro'
import { timerOf } from './timers'
import type { FocusTarget } from '../focuses/reviewFocus'

export function useTimers() {
  const context = useContext(TimersContext)
  if (context === null) {
    throw new Error('useTimers must be used inside <PomodoroProvider>')
  }
  return context
}

export function usePomodoro({ id, focusMinutes }: Pick<FocusTarget, 'id' | 'focusMinutes'>) {
  const { timers, start, pause, reset, skip, backToFocus, endSession } = useTimers()
  const now = useContext(ClockContext)
  const state = timerOf(timers, id, focusMinutes)
  return {
    state,
    remainingMs: remaining(state, now),
    start: () => start(id),
    pause: () => pause(id),
    reset: () => reset(id),
    skip: () => skip(id),
    backToFocus: () => backToFocus(id),
    endSession: () => endSession(id),
  }
}
