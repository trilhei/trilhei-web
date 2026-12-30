import { breakSuggestion } from './messages'
import { BREAKS, LABELS, formatMmSs, notStarted } from './pomodoro'
import type { FocusMinutes, TimerPeriod, TimerState } from './pomodoro'

const STATUSES = {
  focus: { stopped: 'Ready to focus', running: 'Focusing', paused: 'Focus paused' },
  shortBreak: { stopped: 'Ready for a short break', running: 'Short break', paused: 'Short break paused' },
  longBreak: { stopped: 'Ready for a long break', running: 'Long break', paused: 'Long break paused' },
}

export function timerStatus(state: TimerState) {
  if (state.running) return STATUSES[state.period].running
  return STATUSES[state.period][notStarted(state) ? 'stopped' : 'paused']
}

export function noticeMessage(ended: TimerPeriod, next: TimerPeriod, minutes: FocusMinutes, completedFocuses: number) {
  if (ended === 'focus' && next !== 'focus') {
    return {
      title: 'Focus complete!',
      body: `Time for a ${LABELS[next].toLowerCase()}: ${BREAKS[next] / 60_000} minutes. ${breakSuggestion(completedFocuses)}`,
    }
  }
  return { title: 'Break is over!', body: `Time to focus again for ${minutes} minutes.` }
}

export function tabTitle(remainingMs: number, period: TimerPeriod) {
  return `${formatMmSs(remainingMs)} · ${LABELS[period]}`
}
