import { like } from '../../helpers/like'
import { describe, expect, it } from 'vitest'
import { weekDays, formatMinutes, weekRows, minutesPerDay } from '@/focuses/summary'
import { en } from '@/language/en'
import type { Task } from '@/tasks/model'
import type { FocusSession } from '@/focuses/focuses'

const WEEK = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']
const at = (...parts: [year: number, month: number, day?: number, hours?: number, minutes?: number]) =>
  new Date(...(parts as [number, number])).toISOString()

describe('weekDays', () => {
  it.each([['2026-12-21'], ['2026-12-23'], ['2026-12-27']])('%s cai na semana de segunda a domingo', (day) => {
    expect(weekDays(day)).toEqual(WEEK)
  })

  it('anda entre semanas, atravessando o ano', () => {
    expect(weekDays('2026-12-23', 1)[0]).toBe('2026-12-28')
    expect(weekDays('2026-12-23', 1)[6]).toBe('2027-01-03')
    expect(weekDays('2026-12-23', -1)[0]).toBe('2026-12-14')
  })
})

describe('minutesPerDay', () => {
  it('soma os minutos no dia do aparelho e ignora o que é de outra semana', () => {
    const focusSessions = [
      { at: at(2026, 11, 21, 0, 1), minutes: 10 },
      { at: at(2026, 11, 27, 23, 59), minutes: 25 },
      { at: at(2026, 11, 27, 12), minutes: 5 },
      { at: at(2026, 11, 20, 23, 59), minutes: 30 },
      { at: at(2026, 11, 28, 0, 0), minutes: 30 },
    ]
    expect(minutesPerDay(like(focusSessions), WEEK)).toEqual([10, 0, 0, 0, 0, 0, 30])
  })
})

describe('weekRows', () => {
  const t = (id: string, title: string, day: number | null, extra?: object) =>
    ({
      id,
      title,
      completed: day !== null,
      completedAt: day && at(2026, 11, day, 10),
      pomodorosEstimated: 1,
      pomodorosDone: 1,
      ...extra,
    }) as Task
  const f = (taskId: string | null, title: string, day: number, minutes = 10) =>
    ({
      id: `${taskId}:${day}`,
      taskId,
      title,
      at: at(2026, 11, day, 9),
      minutes,
    }) as FocusSession

  it('reúne a rotina de mesmo título: "Duolingo, 5 vezes, 50 min"', () => {
    const days = [21, 22, 23, 24, 25]
    const tasks = days.map((day) => t(`d${day}`, 'Duolingo', day))
    const focusSessions = days.map((day) => f(`d${day}`, 'Duolingo', day))
    expect(weekRows(tasks, focusSessions, WEEK)).toEqual([
      { title: 'Duolingo', times: 5, minutes: 50, review: false, deleted: false, estimated: 5, doneCount: 5 },
    ])
  })

  it('o foco da revisão tem linha própria, sem aparecer como tarefa excluída', () => {
    const tasks = [t('a', 'Review', 22)]
    const focusSessions = [f('review', 'Review', 22, 25), f('review', 'Review', 23, 25), f('a', 'Review', 22, 10)]
    expect(weekRows(tasks, focusSessions, WEEK)).toMatchObject([
      { title: 'Review', review: true, deleted: false, minutes: 50, doneCount: 2, times: 0 },
      { title: 'Review', review: false, deleted: false, minutes: 10, times: 1 },
    ])
  })

  it('traz as concluídas sem timer e as que tiveram foco sem concluir, e deixa de fora o resto', () => {
    const tasks = [
      t('a', 'Sem timer', 22, { pomodorosDone: 0 }),
      t('b', 'Aberta com foco', null, { pomodorosEstimated: 2 }),
      t('c', 'Aberta sem foco', null),
      t('d', 'Semana passada', 20),
      { ...t('e', 'Sem data', null), completed: true },
    ]
    expect(weekRows(tasks, [f('b', 'Aberta com foco', 23, 25), f('d', 'Semana passada', 20)], WEEK)).toEqual([
      { title: 'Aberta com foco', times: 0, minutes: 25, review: false, deleted: false, estimated: 2, doneCount: 1 },
      { title: 'Sem timer', times: 1, minutes: 0, review: false, deleted: false, estimated: 1, doneCount: 0 },
    ])
  })

  it('mantém os focos de tarefas excluídas, sozinhas ou junto de outra de mesmo título', () => {
    const focusSessions = [f('x', 'Excluída', 21, 30), f('y', 'Ler', 22), f('z', 'Ler', 23)]
    expect(weekRows([t('z', 'Ler', 23)], focusSessions, WEEK)).toEqual([
      { title: 'Excluída', times: 0, minutes: 30, review: false, deleted: true, estimated: 0, doneCount: 1 },
      { title: 'Ler', times: 1, minutes: 20, review: false, deleted: false, estimated: 1, doneCount: 2 },
    ])
  })

  it('usa o título atual da tarefa renomeada', () => {
    expect(weekRows([t('a', 'Nome novo', 23)], [f('a', 'Nome velho', 22)], WEEK)).toHaveLength(1)
  })
})

it.each([
  [0, '0 min'],
  [10, '10 min'],
  [60, '1 h'],
  [75, '1 h 15 min'],
])('%i minutos viram "%s"', (total, text) => {
  expect(formatMinutes(total, en)).toBe(text)
})
