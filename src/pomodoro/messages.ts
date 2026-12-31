import { notStarted } from './pomodoro'
import type { Texts } from '../language/en'
import type { TimerState } from './pomodoro'

// A quantidade de focos só muda no fim de cada um, então a sugestão fica igual durante toda a pausa
export function breakSuggestion(completedFocuses: number, t: Texts) {
  const ideas = t.focus.breakIdeas
  return t.focus.breakSuggestion(ideas[Math.max(0, completedFocuses - 1) % ideas.length] ?? '')
}

export function sessionMessage(state: TimerState, { touch, study }: { touch: boolean; study: boolean }, t: Texts) {
  if (state.period !== 'focus') {
    // Primeiro lembrar, enquanto o conteúdo está fresco. O descanso vem depois do Start
    return study && notStarted(state) ? t.focus.recall : breakSuggestion(state.completedFocuses, t)
  }
  // Com o app aberto no próprio celular, afastá-lo deixaria o timer sem utilidade
  return touch ? t.focus.phoneFaceDown : t.focus.phoneOutOfReach
}
