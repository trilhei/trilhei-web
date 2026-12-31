import { like } from '../../helpers/like'
import { describe, expect, it } from 'vitest'
import { buildMonth } from '@/goals/calendar'
import { followTasks, stepTaskId, goalOfStep } from '@/goals/taskLink'
import { normalizeGoal } from '@/goals/model'
import { dailySteps, forecast, nextStep, paceSummary, paceText } from '@/goals/pace'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { normalizeTask } from '@/tasks/model'
import { tasksReducer } from '@/tasks/tasksReducer'
import type { Step } from '@/goals/model'
import type { Task } from '@/tasks/model'
import type { Goal } from '@/goals/model'

const WEEKDAYS = [1, 2, 3, 4, 5]
const TUESDAY = '2026-12-29'
const SATURDAY = '2027-01-02'

type Shape = Partial<Goal> & { doneItems?: Record<string, string>; perDay?: number; days?: number[] }

function goal(total: number, { doneItems = {}, perDay = 1, days = WEEKDAYS, ...rest }: Shape = {}) {
  return normalizeGoal({
    id: 'm',
    name: 'Curso',
    period: 'year',
    endDate: '2027-12-31',
    createdAt: '2026-12-01T12:00:00.000Z',
    pace: { perDay, days },
    modules: [
      {
        id: 'x',
        name: '',
        steps: Array.from({ length: total }, (_, i) => ({
          id: `e${i + 1}`,
          title: `E${i + 1}`,
          doneDate: doneItems[`e${i + 1}`] ?? null,
        })),
      },
    ],
    ...rest,
  }) as Goal
}
const task = (step: string, extra = {}) =>
  normalizeTask(
    { id: stepTaskId(step), title: step, stepId: step, todaySince: '2026-12-28', ...extra },
    '2026-12-28T12:00:00.000Z',
  ) as Task
const ids = (steps: Step[]) => steps.map(({ id }: { id: string }) => id)

describe('dailySteps', () => {
  it('1 por dia: traz a próxima, e 3 dias sem concluir continuam com uma só', () => {
    expect(ids(dailySteps(goal(6)!, [], TUESDAY))).toEqual(['e1'])
    expect(ids(dailySteps(goal(6, { lastDate: '2026-12-25' })!, [task('e1')], TUESDAY))).toEqual(['e1'])
  })

  it('2 por dia, com uma aberta de ontem: a aberta e mais uma', () => {
    expect(ids(dailySteps(goal(6, { perDay: 2 })!, [task('e1')], TUESDAY))).toEqual(['e1', 'e2'])
  })

  it('a que já está em Today ocupa a vaga antes da que foi para Later', () => {
    const tasks = [task('e1', { todaySince: null }), task('e2')]
    expect(ids(dailySteps(goal(6)!, tasks, TUESDAY))).toEqual(['e2'])
    expect(ids(dailySteps(goal(6)!, [tasks[0]], TUESDAY))).toEqual(['e1'])
  })

  it('o que já foi feito hoje conta no limite do dia', () => {
    expect(dailySteps(goal(6, { doneItems: { e1: TUESDAY } })!, [], TUESDAY)).toEqual([])
    expect(ids(dailySteps(goal(6, { doneItems: { e1: TUESDAY }, perDay: 3 })!, [], TUESDAY))).toEqual(['e2', 'e3'])
  })

  it('uma etapa reaberta volta a ser a próxima', () => {
    const tasks = [task('e1', { todaySince: null })]
    expect(ids(dailySteps(goal(3, { doneItems: { e2: '2026-12-28' } })!, tasks, TUESDAY))).toEqual(['e1'])
  })

  it.each([
    ['fora do ritmo', goal(6), SATURDAY],
    ['dia já atendido', goal(6, { lastDate: TUESDAY }), TUESDAY],
    ['relógio que voltou', goal(6, { lastDate: '2026-12-30' }), TUESDAY],
    ['em pausa', goal(6, { paused: true }), TUESDAY],
    ['concluída', goal(6, { completedAt: '2026-12-28T12:00:00.000Z' }), TUESDAY],
    ['sem ritmo', goal(6, { pace: null }), TUESDAY],
  ])('%s: nada', (_, m, today) => {
    expect(dailySteps(m!, [], today)).toEqual([])
  })
})

describe('nextStep', () => {
  it('é a primeira pendente que ainda não está em Today', () => {
    expect(nextStep(goal(3)!, [task('e1')], TUESDAY)!.id).toBe('e2')
    expect(nextStep(goal(1)!, [task('e1')], TUESDAY)).toBeUndefined()
  })
})

describe('previsão', () => {
  it('6 etapas a partir de uma quinta terminam na quinta seguinte', () => {
    expect([...forecast(goal(6)!, '2026-12-31').values()]).toEqual([
      '2026-12-31',
      '2027-01-01',
      '2027-01-04',
      '2027-01-05',
      '2027-01-06',
      '2027-01-07',
    ])
  })

  it('28 etapas a partir de terça, 01/06/2027, terminam em 08/07/2027', () => {
    expect(paceSummary(goal(28)!, '2027-06-01')).toEqual({ inWeek: 4, endDay: '2027-07-08' })
  })

  it('o que foi feito hoje usa a vaga do dia, e a semana soma feitas e previstas', () => {
    const m = goal(6, { doneItems: { e1: '2026-12-28', e2: TUESDAY } })
    expect(forecast(m!, TUESDAY).get('e3')).toBe('2026-12-30')
    expect(paceSummary(m!, TUESDAY)!.inWeek).toBe(5)
  })

  it('em pausa, concluída, sem ritmo ou sem etapas, não há previsão', () => {
    for (const m of [
      goal(3, { paused: true }),
      goal(3, { pace: null }),
      goal(0),
      goal(3, { completedAt: '2026-12-28T12:00:00.000Z' }),
    ]) {
      expect(forecast(m!, TUESDAY).size).toBe(0)
      expect(paceSummary(m!, TUESDAY)).toBeNull()
    }
  })

  it('o ritmo é escrito em inglês, com singular e plural', () => {
    expect(paceText({ perDay: 1, days: WEEKDAYS }, en, 'en-US')).toBe('1 step a day, Mon to Fri')
    expect(paceText({ perDay: 2, days: [0, 1, 2, 3, 4, 5, 6] }, en, 'en-US')).toBe('2 steps a day, every day')
    expect(paceText({ perDay: 1, days: [0, 1, 6] }, en, 'en-US')).toBe('1 step a day, Mon, Sat, Sun')
    expect(paceText(null, en, 'en-US')).toBe('No daily pace')
  })

  it('em português, os dias saem minúsculos e na ordem da semana', () => {
    const text = (perDay: number, days: number[]) => paceText({ perDay, days }, pt, 'pt-BR')
    expect(text(1, WEEKDAYS)).toBe('1 etapa por dia, de seg a sex')
    expect(text(2, [0, 1, 2, 3, 4, 5, 6])).toBe('2 etapas por dia, todos os dias')
    expect(text(1, [0, 1, 6])).toBe('1 etapa por dia, seg, sáb, dom')
    expect(paceText(null, pt, 'pt-BR')).toBe('Sem ritmo diário')
  })
})

describe('ligação entre etapa e tarefa', () => {
  it('concluir a tarefa marca a etapa no dia, e reabrir limpa', () => {
    const done = task('e1', { completed: true, completedAt: new Date(2026, 11, 28, 23, 30).toISOString() })
    const [later] = followTasks([goal(2)], [done])
    expect(later.modules[0].steps[0].doneDate).toBe('2026-12-28')
    expect(followTasks([later], [task('e1')])[0].modules[0].steps[0].doneDate).toBeNull()
  })

  it('excluir a tarefa concluída mantém a etapa, e sem mudança a referência é a mesma', () => {
    const goals = [goal(2, { doneItems: { e1: '2026-12-28' } })]
    expect(followTasks(goals, [])).toBe(goals)
    expect(followTasks(goals, [task('e2')])).toBe(goals)
  })

  it('acha a meta pela etapa, e uma tarefa sem meta fica sem nome', () => {
    expect(goalOfStep([goal(2)], 'e2')!.name).toBe('Curso')
    expect(goalOfStep([goal(2)], null)).toBeUndefined()
    expect(goalOfStep([goal(2)], 'sumiu')).toBeUndefined()
  })
})

describe('placeSteps', () => {
  const action = {
    type: 'placeSteps',
    steps: [{ id: 'e1', title: 'JSX' }],
    today: TUESDAY,
    now: '2026-12-29T12:00:00.000Z',
  }

  it('cria a tarefa em Today, sem prazo nem repetição, e repetir não duplica', () => {
    const tasks = tasksReducer([], like(action))
    expect(tasks).toHaveLength(1)
    expect(tasks[0]).toMatchObject({
      id: 'step-e1',
      title: 'JSX',
      stepId: 'e1',
      todaySince: TUESDAY,
      dueDate: null,
      repeat: null,
    })
    expect(tasksReducer(tasks, like(action))).toBe(tasks)
  })

  it('traz de volta a que está em Later e mantém o selo da que já está em Today', () => {
    const [back] = tasksReducer([task('e1', { todaySince: null })], like(action))
    expect(back.todaySince).toBe(TUESDAY)
    const inToday = [task('e1')]
    expect(tasksReducer(inToday, like(action))).toBe(inToday)
  })

  it('tarefa antiga abre com stepId nulo, e a próxima de uma rotina não herda a etapa', () => {
    expect(normalizeTask({ id: 'a', title: 'A' }, action.now)!.stepId).toBeNull()
    const routine = task('e1', { dueDate: TUESDAY, repeat: 'daily' })
    const [, dueDate] = tasksReducer([routine], { type: 'toggle', id: routine!.id, now: action.now, nextId: 'n' })
    expect(dueDate).toMatchObject({ id: 'n', stepId: null })
  })
})

describe('buildMonth', () => {
  it('começa na segunda, e fevereiro de 2027 ocupa quatro semanas exatas', () => {
    const weeks = buildMonth([], '2027-02', TUESDAY)
    expect(weeks).toHaveLength(4)
    expect(weeks.every((week) => week.length === 7)).toBe(true)
    expect([weeks[0][0].day, weeks[3][6].day]).toEqual(['2027-02-01', '2027-02-28'])
    expect(buildMonth([], '2026-12', TUESDAY)[0][0]).toMatchObject({ day: '2026-11-30', ofMonth: false })
  })

  it('põe a feita no dia em que foi feita e a prevista no dia calculado, com a meta de cada uma', () => {
    const days = buildMonth([goal(3, { doneItems: { e1: '2026-12-26' } })], '2026-12', TUESDAY).flat()
    const at = (day: string) => days.find((d) => d.day === day)
    expect(at('2026-12-26')!.doneItems).toEqual([{ id: 'e1', title: 'E1', goal: 'Curso' }])
    expect(at(TUESDAY)!.planned).toEqual([{ id: 'e2', title: 'E2', goal: 'Curso' }])
    expect(at('2026-12-30')!.planned.map(({ id }) => id)).toEqual(['e3'])
  })

  it('uma etapa atrasada empurra as previstas, e trocar o ritmo não muda as feitas', () => {
    const at = (m: Goal, today: string, day: string) =>
      buildMonth([m], '2026-12', today)
        .flat()
        .find((d) => d.day === day)
    expect(at(goal(2), '2026-12-30', TUESDAY)!.planned).toEqual([])
    expect(at(goal(2), '2026-12-30', '2026-12-30')!.planned.map(({ id }) => id)).toEqual(['e1'])
    expect(at(goal(2, { doneItems: { e1: '2026-12-27' }, days: [3] }), TUESDAY, '2026-12-27')!.doneItems).toHaveLength(
      1,
    )
  })
})
