import { describe, expect, it } from 'vitest'
import { noticeMessage, tabTitle } from '@/pomodoro/notices'

describe('noticeMessage', () => {
  it('fim do foco antes da pausa curta', () => {
    expect(noticeMessage('foco', 'pausaCurta', 25, 1)).toEqual({
      titulo: 'Focus complete!',
      body: 'Time for a short break: 5 minutes. Stretch or walk a little. Leave the feeds for later.',
    })
  })

  it('fim do foco antes da pausa longa', () => {
    expect(noticeMessage('foco', 'pausaLonga', 25, 4)).toEqual({
      titulo: 'Focus complete!',
      body: 'Time for a long break: 15 minutes. Close your eyes for a minute. Leave the feeds for later.',
    })
  })

  it('fim de qualquer pausa chama de volta ao foco, com a duração da tarefa', () => {
    const esperado = { titulo: 'Break is over!', body: 'Time to focus again for 10 minutes.' }
    expect(noticeMessage('pausaCurta', 'foco', 10)).toEqual(esperado)
    expect(noticeMessage('pausaLonga', 'foco', 10)).toEqual(esperado)
  })
})

describe('tabTitle', () => {
  it('mostra o tempo restante e o período', () => {
    expect(tabTitle(24 * 60_000 + 59_000, 'foco')).toBe('24:59 · Focus')
    expect(tabTitle(5 * 60_000, 'pausaCurta')).toBe('05:00 · Short break')
  })
})
