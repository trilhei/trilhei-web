import { like } from '../../helpers/like'
import { describe, expect, it } from 'vitest'
import { createTask } from '@/tasks/model'
import { tasksReducer } from '@/tasks/tasksReducer'
import type { Task } from '@/tasks/model'
import type { DaySection } from '@/tasks/planning'
import type { Neighbors } from '@/tasks/planning'

const TODAY = '2026-12-23'
const NOW = new Date(2026, 11, 23, 10, 0).toISOString()
const t = (id: string, extra?: object) => Object.freeze({ ...createTask(id, '', NOW, id, extra), ...extra }) as Task
const plan = (tasks: Task[], id: string, section: DaySection, neighbors: Neighbors = {}) =>
  tasksReducer(Object.freeze(tasks) as Task[], { type: 'plan', id, section, today: TODAY, ...neighbors })
const ids = (tasks: Task[]) => tasks.map(({ id }: { id: string }) => id)
const findById = (tasks: Task[], id: string) => tasks.find((task: Task) => task.id === id)

describe('planejar o dia', () => {
  it('de Later para Today: entra na posição pedida, com o mesmo prazo', () => {
    const list = [t('h1', { todaySince: TODAY }), t('h2', { todaySince: TODAY }), t('d', { dueDate: '2026-12-30' })]
    const added = plan(list, 'd', 'today', { beforeId: 'h2', afterId: 'h1' })
    expect(ids(added)).toEqual(['h1', 'd', 'h2'])
    expect(findById(added, 'd')).toEqual({ ...list[2], todaySince: TODAY })
  })

  it.each([[null], ['2026-12-30']])('de Today para Later com prazo %s: só sai de Today', (dueDate) => {
    const [added] = plan([t('a', { todaySince: TODAY, dueDate })], 'a', 'later')
    expect(added).toMatchObject({ todaySince: null, dueDate })
  })

  it.each([
    ['vence hoje', TODAY],
    ['está atrasada', '2026-12-01'],
  ])('de Today para Later quando %s: prazo amanhã', (_, dueDate) => {
    const added = plan([t('a', { todaySince: TODAY, dueDate, repeat: 'daily' })], 'a', 'later')
    expect(added).toHaveLength(1)
    expect(added[0]).toMatchObject({ todaySince: null, dueDate: '2026-12-24', repeat: 'daily' })
  })

  it('concluída não muda de seção, mas pode ser reordenada na dela', () => {
    const done = t('a', { todaySince: TODAY, completed: true, completedAt: NOW })
    const list = [done, t('b', { todaySince: TODAY }), t('c')]
    expect(plan(list, 'a', 'later', { beforeId: 'c' })).toBe(list)
    expect(ids(plan(list, 'a', 'today', { afterId: 'b' }))).toEqual(['b', 'a', 'c'])
  })

  it('se outra aba mudou a lista, usa o vizinho que sobrou ou mantém a posição', () => {
    const list = [t('a'), t('b'), t('c')]
    expect(ids(plan(list, 'a', 'later', { beforeId: 'sumiu', afterId: 'c' }))).toEqual(['b', 'c', 'a'])
    expect(ids(plan(list, 'b', 'today', { beforeId: 'sumiu', afterId: 'sumiu' }))).toEqual(['a', 'b', 'c'])
    expect(plan(list, 'sumiu', 'today')).toBe(list)
  })

  it('desfazer devolve seção, posição e prazo, e mantém o que mudou depois', () => {
    const list = [t('a', { todaySince: TODAY, dueDate: TODAY }), t('b')]
    const postponed = plan(list, 'a', 'later', { afterId: 'b' }).map((task) => ({
      ...task,
      title: `${task.title}!`,
    }))
    const goBackTo = { type: 'unplan', id: 'a', todaySince: TODAY, dueDate: TODAY, index: 0 }
    const added = tasksReducer(postponed, like(goBackTo))
    expect(ids(added)).toEqual(['a', 'b'])
    expect(added[0]).toEqual({ ...list[0], title: 'a!' })
    const completed = postponed.map((task) => ({ ...task, completed: true }))
    expect(tasksReducer(completed, like(goBackTo))).toBe(completed)
  })
})

describe('adiar sem estragar a rotina', () => {
  const completeOnDay = (tasks: Task[], year: number, month: number, day: number) =>
    tasksReducer(tasks, { type: 'toggle', id: 'a', now: new Date(year, month, day, 9).toISOString(), nextId: 'n' })
  const postpone = (task: Task, today: string) =>
    tasksReducer([task], { type: 'plan', id: 'a', section: 'later', today })

  it('semanal de segunda, feita na terça: a próxima é na segunda', () => {
    const postponed = postpone(t('a', { dueDate: '2026-12-21', repeat: 'weekly' }), '2026-12-21')
    expect(postponed[0].dueDate).toBe('2026-12-22')
    expect(completeOnDay(postponed, 2026, 11, 22)[1]).toMatchObject({ dueDate: '2026-12-28', repeatWeekday: 1 })
  })

  it('mensal do dia 31, feita no dia 1º: a próxima é no dia 31', () => {
    const postponed = postpone(t('a', { dueDate: '2026-12-31', repeat: 'monthly' }), '2026-12-31')
    expect(postponed[0].dueDate).toBe('2027-01-01')
    expect(completeOnDay(postponed, 2027, 0, 1)[1]).toMatchObject({ dueDate: '2027-01-31', repeatDay: 31 })
  })

  it('mensal do dia 8, feita no dia 9: a próxima é no dia 8 do outro mês', () => {
    const postponed = postpone(t('a', { dueDate: '2027-01-08', repeat: 'monthly' }), '2027-01-08')
    expect(completeOnDay(postponed, 2027, 0, 9)[1].dueDate).toBe('2027-02-08')
  })

  it('mudar o prazo nos detalhes muda o dia da rotina', () => {
    const postponed = postpone(t('a', { dueDate: '2026-12-21', repeat: 'weekly' }), '2026-12-21')
    const changedTask = tasksReducer(postponed, { type: 'setDue', id: 'a', day: '2026-12-24' })
    expect(completeOnDay(changedTask, 2026, 11, 24)[1].dueDate).toBe('2026-12-31')
  })
})
