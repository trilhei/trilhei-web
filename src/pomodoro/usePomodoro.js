import { useContext } from 'react'
import { RelogioContext, TimersContext } from './contextos'
import { remaining } from './pomodoro'
import { timerDe } from './timers'

export function useTimers() {
  const contexto = useContext(TimersContext)
  if (contexto === null) {
    throw new Error('useTimers precisa estar dentro de <PomodoroProvider>')
  }
  return contexto
}

export function usePomodoro({ id, focusMinutes }) {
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
