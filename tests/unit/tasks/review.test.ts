import { describe, expect, it } from 'vitest'
import { createTask, normalizeTask } from '@/tasks/model'
import { createReview, reviewOptions } from '@/tasks/review'
import { tasksReducer } from '@/tasks/tasksReducer'
import type { Task } from '@/tasks/model'
import type { ReviewInterval } from '@/cards/schedule'

const AGORA = '2026-12-30T12:00:00.000Z'
const TODAY = '2026-12-30'
const study = (extra?: object) => ({ ...createTask('Redes', 'capítulo 2', AGORA, 'a'), study: true, ...extra }) as Task
const review = (task: Task, days: ReviewInterval) => createReview(task, { id: 'r', days, today: TODAY, now: AGORA })

describe('campos de estudo', () => {
  it('a tarefa no formato antigo abre com estudo desligado e sem intervalo', () => {
    expect(normalizeTask({ id: 'a', title: 'Antiga' }, AGORA)).toMatchObject({ study: false, reviewDays: null })
  })

  it.each([
    [
      { study: 'sim', reviewDays: 7 },
      { study: false, reviewDays: 7 },
    ],
    [
      { study: true, reviewDays: 8 },
      { study: true, reviewDays: null },
    ],
    [
      { study: true, reviewDays: '7' },
      { study: true, reviewDays: null },
    ],
  ])('valores inválidos de %j viram o padrão', (raw, esperado) => {
    expect(normalizeTask({ id: 'a', ...raw }, AGORA)).toMatchObject(esperado)
  })

  it('setStudy liga e desliga só na tarefa pedida', () => {
    const tasks = [study({ study: false }), study({ id: 'b', study: false })]
    const ligada = tasksReducer(tasks, { type: 'setStudy', id: 'a', study: true })
    expect(ligada.map(({ study }) => study)).toEqual([true, false])
    expect(tasksReducer(ligada, { type: 'setStudy', id: 'a', study: false })[0].study).toBe(false)
  })
})

describe('reviewOptions', () => {
  it.each([
    [null, [1, 3]],
    [1, [3, 1, 7]],
    [3, [7, 1, 15]],
    [7, [15, 1, 30]],
    [15, [30, 1, 60]],
    [30, [60, 1]],
    [60, []],
  ])('depois do intervalo %s, sugere %j, com a sugestão primeiro', (reviewDays, esperado) => {
    expect(reviewOptions(study({ reviewDays }))).toEqual(esperado)
  })
})

describe('createReview', () => {
  it('cria uma tarefa de estudo com prazo no dia, sem repetição e com a mesma descrição', () => {
    const task = study({ dueDate: TODAY, repeat: 'daily', completed: true, completedAt: AGORA, pomodorosDone: 3 })
    expect(review(task, 3)).toMatchObject({
      id: 'r',
      title: 'Review: Redes',
      description: 'capítulo 2',
      dueDate: '2027-01-02',
      repeat: null,
      study: true,
      reviewDays: 3,
      completed: false,
      completedAt: null,
      pomodorosDone: 0,
    })
  })

  it('não repete "Review:" no título', () => {
    expect(review(review(study(), 1), 3).title).toBe('Review: Redes')
  })

  it('corta o excesso do título sem mudar a original nem deixar meio emoji', () => {
    const task = study({ title: `${'a'.repeat(191)}😀 fim` })
    const { title } = review(task, 1)
    expect(title).toBe(`Review: ${'a'.repeat(191)}`)
    expect(task.title).toHaveLength(197)
  })
})

describe('tarefa de estudo que se repete', () => {
  it('a próxima ocorrência continua sendo de estudo e começa a própria sequência', () => {
    const task = study({ dueDate: TODAY, repeat: 'daily', reviewDays: 7 })
    const [, dueDate] = tasksReducer([task], { type: 'toggle', id: 'a', now: AGORA, nextId: 'n' })
    expect(dueDate).toMatchObject({ id: 'n', study: true, reviewDays: null })
  })

  it('reabrir logo depois ainda desfaz a próxima ocorrência', () => {
    const task = study({ dueDate: TODAY, repeat: 'daily', reviewDays: 7 })
    const doneItems = tasksReducer([task], { type: 'toggle', id: 'a', now: AGORA, nextId: 'n' })
    expect(
      tasksReducer(doneItems, { type: 'toggle', id: 'a', now: AGORA, nextId: undefined as unknown as string }),
    ).toHaveLength(1)
  })
})
