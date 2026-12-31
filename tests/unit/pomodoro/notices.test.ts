import { describe, expect, it } from 'vitest'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { initialState, pause, skip, start } from '@/pomodoro/pomodoro'
import { noticeMessage, tabTitle, timerStatus } from '@/pomodoro/notices'

describe('noticeMessage', () => {
  it('fim do foco antes da pausa curta', () => {
    expect(noticeMessage('focus', 'shortBreak', 25, 1, en)).toEqual({
      title: 'Focus complete!',
      body: 'Time for a short break: 5 minutes. Stretch or walk a little. Leave the feeds for later.',
    })
  })

  it('fim do foco antes da pausa longa', () => {
    expect(noticeMessage('focus', 'longBreak', 25, 4, en)).toEqual({
      title: 'Focus complete!',
      body: 'Time for a long break: 15 minutes. Close your eyes for a minute. Leave the feeds for later.',
    })
  })

  it('fim de qualquer pausa chama de volta ao foco, com a duração da tarefa', () => {
    const expected = { title: 'Break is over!', body: 'Time to focus again for 10 minutes.' }
    expect(noticeMessage('shortBreak', 'focus', 10, 1, en)).toEqual(expected)
    expect(noticeMessage('longBreak', 'focus', 10, 1, en)).toEqual(expected)
  })
})

it('em português, o aviso é uma frase inteira para cada pausa', () => {
  expect(noticeMessage('focus', 'shortBreak', 25, 1, pt)).toEqual({
    title: 'Foco concluído!',
    body: 'Hora da pausa curta: 5 minutos. Alongue-se ou caminhe um pouco. Deixe as redes para depois.',
  })
  expect(noticeMessage('focus', 'longBreak', 25, 4, pt).body).toMatch(/^Hora da pausa longa: 15 minutos\. /)
  expect(noticeMessage('shortBreak', 'focus', 10, 1, pt)).toEqual({
    title: 'A pausa acabou!',
    body: 'Hora de focar de novo por 10 minutos.',
  })
})

describe('timerStatus', () => {
  const focus = initialState()
  const shortBreak = skip(focus).state
  const longBreak = skip({ ...focus, completedFocuses: 3 }).state

  it.each([
    [focus, ['Ready to focus', 'Focusing', 'Focus paused'], ['Hora de focar', 'Em foco', 'Foco pausado']],
    [
      shortBreak,
      ['Ready for a short break', 'Short break', 'Short break paused'],
      ['Hora da pausa curta', 'Pausa curta', 'Pausa curta parada'],
    ],
    [
      longBreak,
      ['Ready for a long break', 'Long break', 'Long break paused'],
      ['Hora da pausa longa', 'Pausa longa', 'Pausa longa parada'],
    ],
  ])('$period: antes de começar, rodando e pausado, nos dois idiomas', (stopped, inEnglish, inPortuguese) => {
    const running = start(stopped, 0)
    const states = [stopped, running, pause(running, 60_000)]
    expect(states.map((state) => timerStatus(state, en))).toEqual(inEnglish)
    expect(states.map((state) => timerStatus(state, pt))).toEqual(inPortuguese)
  })
})

describe('tabTitle', () => {
  it('mostra o tempo restante e o período', () => {
    expect(tabTitle(24 * 60_000 + 59_000, 'focus', en)).toBe('24:59 · Focus')
    expect(tabTitle(5 * 60_000, 'shortBreak', en)).toBe('05:00 · Short break')
  })
})
