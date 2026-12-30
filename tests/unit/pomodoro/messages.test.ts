import { describe, expect, it } from 'vitest'
import { sessionMessage, breakSuggestion } from '@/pomodoro/messages'
import type { TimerState } from '@/pomodoro/pomodoro'

describe('breakSuggestion', () => {
  it('muda de uma pausa para a outra e recomeça depois da quarta', () => {
    const sugestoes = [1, 2, 3, 4, 5].map(breakSuggestion)
    expect(new Set(sugestoes.slice(0, 4)).size).toBe(4)
    expect(sugestoes[4]).toBe(sugestoes[0])
    expect(sugestoes[0]).toBe('Stretch or walk a little. Leave the feeds for later.')
  })
})

describe('sessionMessage', () => {
  const focus = { period: 'focus', completedFocuses: 0 } as TimerState
  const pausa = { period: 'shortBreak', completedFocuses: 2 } as TimerState

  it('no foco, pede para afastar o celular, ou para virá-lo se o app está nele', () => {
    expect(sessionMessage(focus, { touch: false, study: false })).toBe('Keep your phone out of reach')
    expect(sessionMessage(focus, { touch: true, study: false })).toBe('Put your phone face down')
  })

  it('na pausa, traz a sugestão daquela pausa em qualquer aparelho', () => {
    expect(sessionMessage(pausa, { touch: true, study: false })).toBe(breakSuggestion(2))
    expect(sessionMessage(pausa, { touch: false, study: false })).toBe(breakSuggestion(2))
  })

  it('na tarefa de estudo, convida a lembrar até a pausa começar', () => {
    const pronta = { ...pausa, running: false, remainingMs: 5 * 60_000, minutes: 25 } as TimerState
    const invitation = 'What do you remember? Name three things without looking'
    expect(sessionMessage(pronta, { touch: false, study: true })).toBe(invitation)
    expect(sessionMessage({ ...pronta, running: true }, { touch: false, study: true })).toBe(breakSuggestion(2))
    expect(sessionMessage({ ...pronta, remainingMs: 60_000 }, { touch: false, study: true })).toBe(breakSuggestion(2))
    expect(sessionMessage(pronta, { touch: false, study: false })).toBe(breakSuggestion(2))
  })
})
