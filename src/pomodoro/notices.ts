import { breakSuggestion } from './messages'
import { BREAKS, formatMmSs, notStarted } from './pomodoro'
import type { Texts } from '../language/en'
import type { FocusMinutes, TimerPeriod, TimerState } from './pomodoro'

export function timerStatus(state: TimerState, t: Texts) {
  const statuses = t.focus.statuses[state.period]
  if (state.running) return statuses.running
  return notStarted(state) ? statuses.stopped : statuses.paused
}

export function noticeMessage(
  ended: TimerPeriod,
  next: TimerPeriod,
  minutes: FocusMinutes,
  completedFocuses: number,
  t: Texts,
) {
  if (ended === 'focus' && next !== 'focus') {
    return {
      title: t.focus.focusEnded,
      body: `${t.focus.timeForBreak[next](BREAKS[next] / 60_000)} ${breakSuggestion(completedFocuses, t)}`,
    }
  }
  return { title: t.focus.breakEnded, body: t.focus.timeToFocus(minutes) }
}

export function tabTitle(remainingMs: number, period: TimerPeriod, t: Texts) {
  return `${formatMmSs(remainingMs)} · ${t.focus.periods[period]}`
}
