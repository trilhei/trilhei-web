import { describe, expect, it } from 'vitest'
import { noticeMessage, tabTitle } from '@/pomodoro/notices'

describe('noticeMessage', () => {
  it('fim do foco antes da pausa curta', () => {
    expect(noticeMessage('focus', 'shortBreak', 25, 1)).toEqual({
      title: 'Focus complete!',
      body: 'Time for a short break: 5 minutes. Stretch or walk a little. Leave the feeds for later.',
    })
  })

  it('fim do foco antes da pausa longa', () => {
    expect(noticeMessage('focus', 'longBreak', 25, 4)).toEqual({
      title: 'Focus complete!',
      body: 'Time for a long break: 15 minutes. Close your eyes for a minute. Leave the feeds for later.',
    })
  })

  it('fim de qualquer pausa chama de volta ao foco, com a duração da tarefa', () => {
    const esperado = { title: 'Break is over!', body: 'Time to focus again for 10 minutes.' }
    expect(noticeMessage('shortBreak', 'focus', 10, 1)).toEqual(esperado)
    expect(noticeMessage('longBreak', 'focus', 10, 1)).toEqual(esperado)
  })
})

describe('tabTitle', () => {
  it('mostra o tempo restante e o período', () => {
    expect(tabTitle(24 * 60_000 + 59_000, 'focus')).toBe('24:59 · Focus')
    expect(tabTitle(5 * 60_000, 'shortBreak')).toBe('05:00 · Short break')
  })
})
