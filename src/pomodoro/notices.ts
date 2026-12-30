import { breakSuggestion } from './messages'
import { BREAKS, LABELS, formatMmSs, notStarted } from './pomodoro'
import type { FocusMinutes, TimerPeriod, TimerState } from './pomodoro'

const STATUSES = {
  foco: { stopped: 'Ready to focus', rodando: 'Focusing', paused: 'Focus paused' },
  pausaCurta: { stopped: 'Ready for a short break', rodando: 'Short break', paused: 'Short break paused' },
  pausaLonga: { stopped: 'Ready for a long break', rodando: 'Long break', paused: 'Long break paused' },
}

export function timerStatus(state: TimerState) {
  if (state.rodando) return STATUSES[state.periodo].rodando
  return STATUSES[state.periodo][notStarted(state) ? 'stopped' : 'paused']
}

export function noticeMessage(ended: TimerPeriod, next: TimerPeriod, minutos: FocusMinutes, focosConcluidos: number) {
  if (ended === 'foco' && next !== 'foco') {
    return {
      titulo: 'Focus complete!',
      body: `Time for a ${LABELS[next].toLowerCase()}: ${BREAKS[next] / 60_000} minutes. ${breakSuggestion(focosConcluidos)}`,
    }
  }
  return { titulo: 'Break is over!', body: `Time to focus again for ${minutos} minutes.` }
}

export function tabTitle(restanteMs: number, periodo: TimerPeriod) {
  return `${formatMmSs(restanteMs)} · ${LABELS[periodo]}`
}
