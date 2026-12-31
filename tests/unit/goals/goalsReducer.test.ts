import { like } from '../../helpers/like'
import { describe, expect, it, vi } from 'vitest'
import { goalsReducer } from '@/goals/goalsReducer'
import { stepsOf, normalizeGoal } from '@/goals/model'
import { loadGoals, saveGoals } from '@/goals/storage'
import type { Goal } from '@/goals/model'
import type { Step } from '@/goals/model'
import type { GoalsAction } from '@/goals/goalsReducer'

const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) Object.values(Object.freeze(value)).forEach(deepFreeze)
  return value
}
const step = (id: string, doneDate: string | null = null) => ({ id, title: id.toUpperCase(), doneDate }) as Step
const goals = () =>
  deepFreeze([
    normalizeGoal({
      id: 'm',
      name: 'React',
      period: 'year',
      endDate: '2026-12-31',
      createdAt: '2026-12-01T12:00:00.000Z',
      pace: { perDay: 1, days: [1, 2, 3, 4, 5] },
      lastDate: '2026-12-29',
      modules: [
        { id: 'x', name: 'X', steps: [step('a', '2026-12-28'), step('b')] },
        { id: 'y', name: 'Y', steps: [step('c')] },
      ],
    }),
  ]) as Goal[]
const change = (action: object, state = goals()) => goalsReducer(state, { id: 'm', ...action } as GoalsAction)[0]
const order = (goal: Goal) =>
  stepsOf(goal)
    .map(({ id }) => id)
    .join('')

describe('goalsReducer', () => {
  it('renomear, mover e excluir etapas mantém o conceito das que ficam', () => {
    const steps = ['a', 'b', 'c'].map((id) => ({ ...step(id), conceptId: `de-${id}` }))
    let state = deepFreeze<Goal[]>([
      normalizeGoal({ id: 'm', name: 'T', pathId: 't', modules: [{ id: 'x', name: '', steps }] })!,
    ])
    for (const action of [
      { type: 'renameStep', stepId: 'a', title: 'Outro' },
      { type: 'moveStep', moduleId: 'x', from: 0, to: 2 },
      { type: 'removeStep', stepId: 'b' },
      { type: 'rename', name: 'Outra' },
    ])
      state = deepFreeze(goalsReducer(state, { id: 'm', ...action } as GoalsAction))
    expect(state[0].pathId).toBe('t')
    expect(stepsOf(state[0]).map(({ title, conceptId }) => [title, conceptId])).toEqual([
      ['C', 'de-c'],
      ['Outro', 'de-a'],
    ])
  })

  it('renomeia, troca o período, pausa, conclui e reabre, sem alterar o estado anterior', () => {
    expect(change({ type: 'rename', name: ' Vue ' }).name).toBe('Vue')
    expect(change({ type: 'rename', name: ' ' }).name).toBe('React')
    expect(change({ type: 'setPeriod', period: 'month', next: true, today: '2026-12-29' })).toMatchObject({
      period: 'month',
      endDate: '2027-01-31',
    })
    expect(change({ type: 'pause', paused: true }).paused).toBe(true)
    const completed = change({ type: 'complete', now: 'X' })
    expect(completed.completedAt).toBe('X')
    expect(change({ type: 'reopen' }, deepFreeze([completed])).completedAt).toBeNull()
  })

  it('trocar o ritmo zera o último dia, para valer no mesmo dia', () => {
    expect(change({ type: 'setPace', pace: { perDay: 2, days: [0] } })).toMatchObject({
      pace: { perDay: 2, days: [0] },
      lastDate: null,
    })
    expect(change({ type: 'setPace', pace: null }).pace).toBeNull()
  })

  it('acrescentar etapas só zera o último dia quando não havia nada pendente', () => {
    const modules = [{ id: 'z', name: 'Z', steps: [step('d')] }]
    const withPending = change({ type: 'append', modules })
    expect([order(withPending), withPending.lastDate]).toEqual(['abcd', '2026-12-29'])
    const allDone = deepFreeze([{ ...goals()[0], modules: [{ id: 'x', name: 'X', steps: [step('a', '2026-12-28')] }] }])
    expect(change({ type: 'append', modules }, allDone).lastDate).toBeNull()
  })

  it('etapas sem nome de módulo entram no último módulo', () => {
    const goal = change({ type: 'append', modules: [{ id: 'z', name: '', steps: [step('d')] }] })
    expect(goal.modules.map((m) => m.steps.length)).toEqual([2, 2])
  })

  it('renomeia, move e remove etapas e módulos', () => {
    expect(stepsOf(change({ type: 'renameStep', stepId: 'b', title: ' new ' }))[1].title).toBe('new')
    expect(stepsOf(change({ type: 'renameStep', stepId: 'b', title: '' }))[1].title).toBe('B')
    expect(order(change({ type: 'moveStep', moduleId: 'x', from: 0, to: 1 }))).toBe('bac')
    expect(order(change({ type: 'removeStep', stepId: 'a' }))).toBe('bc')
    expect(change({ type: 'renameModule', moduleId: 'x', name: 'Novo' }).modules[0].name).toBe('Novo')
    expect(order(change({ type: 'moveModule', from: 1, to: 0 }))).toBe('cab')
    expect(order(change({ type: 'removeModule', moduleId: 'x' }))).toBe('c')
  })

  it('marcar e desmarcar uma etapa guarda o dia, e a última não conclui a meta', () => {
    expect(stepsOf(change({ type: 'markStep', stepId: 'b', day: '2026-12-29' }))[1].doneDate).toBe('2026-12-29')
    expect(stepsOf(change({ type: 'markStep', stepId: 'a', day: null }))[0].doneDate).toBeNull()
    const lastDate = [
      { type: 'markStep', stepId: 'b', day: '2026-12-29' },
      { type: 'markStep', stepId: 'c', day: '2026-12-29' },
    ].reduce((state, action) => goalsReducer(state, { id: 'm', ...action } as GoalsAction), goals())
    expect(lastDate[0].completedAt).toBeNull()
  })

  it('excluir e devolver mantém a posição, e devolver duas vezes não repete', () => {
    const [goal] = goals()
    const empty = goalsReducer(goals(), { type: 'remove', id: 'm' })
    expect(empty).toEqual([])
    const returned = goalsReducer(empty, { type: 'restore', goal, index: 0 })
    expect(goalsReducer(returned, { type: 'restore', goal, index: 0 })).toEqual([goal])
  })

  it('importar junta só as metas novas, ou substitui', () => {
    const added = { ...goals()[0], id: 'n' }
    const changedTask = { ...goals()[0], name: 'Outra' }
    expect(
      goalsReducer(goals(), { type: 'import', goals: [changedTask, added], mode: 'merge' }).map(
        ({ name, id }) => id + name,
      ),
    ).toEqual(['mReact', 'nReact'])
    expect(goalsReducer(goals(), { type: 'import', goals: [added], mode: 'replace' })).toEqual([added])
  })
})

describe('storage das metas', () => {
  it('metas corrompidas abrem vazias, guardam o original e não tocam nas tarefas', () => {
    localStorage.clear()
    localStorage.setItem('tasks', '[{"id":"t"}]')
    localStorage.setItem('goals', '{quebrado')
    expect(loadGoals(localStorage)).toEqual({ goals: [], corrupted: true })
    expect(localStorage.getItem('goals_backup')).toBe('{quebrado')
    expect(localStorage.getItem('tasks')).toBe('[{"id":"t"}]')
  })

  it('o que foi salvo volta igual, e falta de espaço devolve falso', () => {
    localStorage.clear()
    expect(loadGoals(localStorage)).toEqual({ goals: [], corrupted: false })
    expect(saveGoals(localStorage, goals())).toBe(true)
    expect(loadGoals(localStorage).goals).toEqual(goals())
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(
      saveGoals(
        like({
          setItem: () => {
            throw new Error('cheio')
          },
        }),
        [],
      ),
    ).toBe(false)
    vi.restoreAllMocks()
  })
})
