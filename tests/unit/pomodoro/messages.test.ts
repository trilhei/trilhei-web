import { describe, expect, it } from 'vitest'
import { sessionMessage, breakSuggestion } from '@/pomodoro/messages'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import type { TimerState } from '@/pomodoro/pomodoro'

describe('breakSuggestion', () => {
  it('muda de uma pausa para a outra e recomeça depois da quarta', () => {
    const suggestions = [1, 2, 3, 4, 5].map((completedFocuses) => breakSuggestion(completedFocuses, en))
    expect(new Set(suggestions.slice(0, 4)).size).toBe(4)
    expect(suggestions[4]).toBe(suggestions[0])
    expect(suggestions[0]).toBe('Stretch or walk a little. Leave the feeds for later.')
  })
})

it('em português, cada pausa também tem a própria sugestão', () => {
  const suggestions = [1, 2, 3, 4].map((completedFocuses) => breakSuggestion(completedFocuses, pt))
  expect(new Set(suggestions).size).toBe(4)
  expect(suggestions[0]).toBe('Alongue-se ou caminhe um pouco. Deixe as redes para depois.')
})

describe('sessionMessage', () => {
  const focus = { period: 'focus', completedFocuses: 0 } as TimerState
  const breakState = { period: 'shortBreak', completedFocuses: 2 } as TimerState

  it('no foco, pede para afastar o celular, ou para virá-lo se o app está nele', () => {
    expect(sessionMessage(focus, { touch: false, study: false }, en)).toBe('Keep your phone out of reach')
    expect(sessionMessage(focus, { touch: true, study: false }, en)).toBe('Put your phone face down')
  })

  it('na pausa, traz a sugestão daquela pausa em qualquer aparelho', () => {
    expect(sessionMessage(breakState, { touch: true, study: false }, en)).toBe(breakSuggestion(2, en))
    expect(sessionMessage(breakState, { touch: false, study: false }, en)).toBe(breakSuggestion(2, en))
  })

  it('na tarefa de estudo, convida a lembrar até a pausa começar', () => {
    const readyState = { ...breakState, running: false, remainingMs: 5 * 60_000, minutes: 25 } as TimerState
    const invitation = 'What do you remember? Name three things without looking'
    expect(sessionMessage(readyState, { touch: false, study: true }, en)).toBe(invitation)
    expect(sessionMessage({ ...readyState, running: true }, { touch: false, study: true }, en)).toBe(
      breakSuggestion(2, en),
    )
    expect(sessionMessage({ ...readyState, remainingMs: 60_000 }, { touch: false, study: true }, en)).toBe(
      breakSuggestion(2, en),
    )
    expect(sessionMessage(readyState, { touch: false, study: false }, en)).toBe(breakSuggestion(2, en))
  })
})
