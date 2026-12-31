import { describe, expect, it } from 'vitest'
import { localDay, daysBetween } from '@/lib/dates'
import { completedByDay, isInToday, todayProgress, todayBadge } from '@/tasks/today'
import { createTask, normalizeTask } from '@/tasks/model'
import { tasksReducer } from '@/tasks/tasksReducer'

const NOW = '2026-12-23T12:00:00.000Z'
const task = (extra) => ({ ...createTask('A', '', NOW, 'a'), ...extra })

describe('datas em dias', () => {
  it('diaLocal usa o dia do aparelho, inclusive perto da meia-noite', () => {
    expect(localDay(new Date(2026, 0, 5, 0, 1).getTime())).toBe('2026-01-05')
    expect(localDay(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05')
  })

  it('diasEntre conta dias de calendário, atravessando mês e ano', () => {
    expect(daysBetween('2026-12-23', '2026-12-23')).toBe(0)
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3)
  })
})

describe('campo todaySince', () => {
  it('tarefa nova e tarefa antiga começam fora de Hoje', () => {
    expect(createTask('A', '', NOW, 'a').todaySince).toBeNull()
    expect(normalizeTask({ id: 'v', title: 'Antiga' }, NOW).todaySince).toBeNull()
  })

  it.each([['23/12/2026'], ['2026-13-40'], ['2026-02-30'], [5], [''], ['2026-12-23T10:00:00Z']])(
    'valor inválido %j vira null',
    (value) => {
      expect(normalizeTask({ id: 'v', title: 'A', todaySince: value }, NOW).todaySince).toBeNull()
    },
  )

  it('dia válido é mantido', () => {
    expect(normalizeTask({ id: 'v', title: 'A', todaySince: '2026-12-23' }, NOW).todaySince).toBe('2026-12-23')
  })

  it('planejar põe em Hoje e tira de lá só a tarefa pedida, sem mudar a posição', () => {
    const list = [task(), task({ id: 'b' })]
    const posta = tasksReducer(list, { type: 'plan', id: 'b', section: 'today', today: '2026-12-23' })
    expect(posta.map((t) => t.todaySince)).toEqual([null, '2026-12-23'])
    expect(tasksReducer(posta, { type: 'plan', id: 'b', section: 'later', today: '2026-12-23' })).toEqual(list)
  })
})

describe('isInToday', () => {
  it('aberta continua em Hoje nos dias seguintes', () => {
    expect(isInToday(task({ todaySince: '2026-12-20' }), '2026-12-23')).toBe(true)
    expect(isInToday(task(), '2026-12-23')).toBe(false)
  })

  it('concluída fica em Hoje só no dia em que foi concluída', () => {
    const done = task({
      todaySince: '2026-12-22',
      iscompleted: true,
      completedAt: new Date(2026, 11, 23, 22, 0).toISOString(),
    })
    expect(isInToday(done, '2026-12-23')).toBe(true)
    expect(isInToday(done, '2026-12-24')).toBe(false)
  })
})

describe('todayBadge', () => {
  it.each([
    ['2026-12-23', null],
    ['2026-12-22', 'From yesterday'],
    ['2026-12-20', 'From 3 days ago'],
  ])('posta em %s, vista em 23/12: %s', (todaySince, badge) => {
    expect(todayBadge(task({ todaySince }), '2026-12-23')).toBe(badge)
  })

  it('concluída não tem selo', () => {
    expect(todayBadge(task({ todaySince: '2026-12-20', iscompleted: true }), '2026-12-23')).toBeNull()
  })
})

describe('progresso de hoje', () => {
  const list = (doneItems, total) => Array.from({ length: total }, (_, i) => task({ iscompleted: i < doneItems }))

  it.each([
    [0, 1, '0 of 1 done'],
    [2, 5, '2 of 5 done'],
    [5, 5, 'All done for today'],
  ])('%i de %i vira "%s"', (doneItems, total, texto) => {
    expect(todayProgress(list(doneItems, total))).toBe(texto)
  })
})

describe('concluídas por dia', () => {
  const done = (id, ...data) =>
    task({ id, iscompleted: true, completedAt: data.length ? new Date(...data).toISOString() : null })

  it('agrupa do dia mais recente ao mais antigo, com as sem data no fim', () => {
    const groups = completedByDay(
      [
        done('sem'),
        done('seg', 2026, 11, 21, 9),
        done('ontem1', 2026, 11, 22, 0, 5),
        done('ontem2', 2026, 11, 22, 23, 50),
        done('ano', 2025, 11, 31, 9),
      ],
      '2026-12-23',
    )
    expect(groups.map(({ label, items }) => [label, items.map(({ id }) => id)])).toEqual([
      ['Yesterday', ['ontem2', 'ontem1']],
      ['Mon, Dec 21', ['seg']],
      ['Wed, Dec 31, 2025', ['ano']],
      ['Earlier', ['sem']],
    ])
  })

  it('não altera a lista recebida', () => {
    const list = Object.freeze([done('a', 2026, 11, 20), done('b', 2026, 11, 21)])
    expect(() => completedByDay(list, '2026-12-23')).not.toThrow()
  })
})
