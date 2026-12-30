import { notStarted } from './pomodoro'
import type { TimerState } from './pomodoro'

const INVITATION = 'What do you remember? Name three things without looking'
const SUGGESTIONS = [
  'Stretch or walk a little',
  'Look out of the window',
  'Drink some water',
  'Close your eyes for a minute',
]

// The number of focuses only changes at the end of each one, so the suggestion stays the same for the whole break
export function breakSuggestion(completedFocuses: number) {
  const turn = Math.max(0, completedFocuses - 1) % SUGGESTIONS.length
  return `${SUGGESTIONS[turn]}. Leave the feeds for later.`
}

export function sessionMessage(state: TimerState, { touch, study }: { touch: boolean; study: boolean }) {
  if (state.period !== 'focus') {
    // Remember first, while the content is fresh. Resting comes after Start
    return study && notStarted(state) ? INVITATION : breakSuggestion(state.completedFocuses)
  }
  // With the app open on the phone itself, moving it away would make the timer useless
  return touch ? 'Put your phone face down' : 'Keep your phone out of reach'
}
