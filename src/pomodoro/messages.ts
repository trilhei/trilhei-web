import { notStarted } from './pomodoro'
import type { TimerState } from './pomodoro'

const INVITATION = 'What do you remember? Name three things without looking'
const SUGGESTIONS = [
  'Stretch or walk a little',
  'Look out of the window',
  'Drink some water',
  'Close your eyes for a minute',
]

// A quantidade de focos só muda no fim de cada um, então a sugestão fica igual durante toda a pausa
export function breakSuggestion(completedFocuses: number) {
  const turn = Math.max(0, completedFocuses - 1) % SUGGESTIONS.length
  return `${SUGGESTIONS[turn]}. Leave the feeds for later.`
}

export function sessionMessage(state: TimerState, { touch, study }: { touch: boolean; study: boolean }) {
  if (state.period !== 'focus') {
    // Primeiro lembrar, enquanto o conteúdo está fresco. O descanso vem depois do Start
    return study && notStarted(state) ? INVITATION : breakSuggestion(state.completedFocuses)
  }
  // Com o app aberto no próprio celular, afastá-lo deixaria o timer sem utilidade
  return touch ? 'Put your phone face down' : 'Keep your phone out of reach'
}
