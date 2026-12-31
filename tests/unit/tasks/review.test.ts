import { describe, expect, it } from 'vitest'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { createTask, normalizeTask } from '@/tasks/model'
import { createReview, reviewOptions } from '@/tasks/review'
import { tasksReducer } from '@/tasks/tasksReducer'
import type { Task } from '@/tasks/model'
import type { ReviewInterval } from '@/cards/schedule'

const NOW_ISO = '2026-12-30T12:00:00.000Z'
const TODAY = '2026-12-30'
const study = (extra?: object) =>
  ({ ...createTask('Redes', 'capítulo 2', NOW_ISO, 'a'), study: true, ...extra }) as Task
const review = (task: Task, days: ReviewInterval, t = en) =>
  createReview(task, { id: 'r', days, today: TODAY, now: NOW_ISO }, t)

describe('campos de estudo', () => {
  it('a tarefa no formato antigo abre com estudo desligado e sem intervalo', () => {
    expect(normalizeTask({ id: 'a', title: 'Antiga' }, NOW_ISO)).toMatchObject({ study: false, reviewDays: null })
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
  ])('valores inválidos de %j viram o padrão', (raw, expected) => {
    expect(normalizeTask({ id: 'a', ...raw }, NOW_ISO)).toMatchObject(expected)
  })

  it('setStudy liga e desliga só na tarefa pedida', () => {
    const tasks = [study({ study: false }), study({ id: 'b', study: false })]
    const connectedNode = tasksReducer(tasks, { type: 'setStudy', id: 'a', study: true })
    expect(connectedNode.map(({ study }) => study)).toEqual([true, false])
    expect(tasksReducer(connectedNode, { type: 'setStudy', id: 'a', study: false })[0].study).toBe(false)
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
  ])('depois do intervalo %s, sugere %j, com a sugestão primeiro', (reviewDays, expected) => {
    expect(reviewOptions(study({ reviewDays }))).toEqual(expected)
  })
})

describe('createReview', () => {
  it('cria uma tarefa de estudo com prazo no dia, sem repetição e com a mesma descrição', () => {
    const task = study({ dueDate: TODAY, repeat: 'daily', completed: true, completedAt: NOW_ISO, pomodorosDone: 3 })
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

  it.each([
    ['inglês', 'Review: Docker', en, 'Review: Docker'],
    ['inglês', 'Revisão: Docker', en, 'Review: Docker'],
    ['português', 'Review: Docker', pt, 'Revisão: Docker'],
    ['português', 'Revisão: Docker', pt, 'Revisão: Docker'],
    ['português', 'Docker', pt, 'Revisão: Docker'],
    ['inglês', 'Review: Revisão: Docker', en, 'Review: Docker'],
    ['português', 'Review: Revisão: Docker', pt, 'Revisão: Docker'],
  ])('com o app em %s, a revisão de "%s" tem um prefixo só', (_, title, t, expected) => {
    expect(review(study({ title }), 1, t).title).toBe(expected)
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
    const [, dueDate] = tasksReducer([task], { type: 'toggle', id: 'a', now: NOW_ISO, nextId: 'n' })
    expect(dueDate).toMatchObject({ id: 'n', study: true, reviewDays: null })
  })

  it('reabrir logo depois ainda desfaz a próxima ocorrência', () => {
    const task = study({ dueDate: TODAY, repeat: 'daily', reviewDays: 7 })
    const doneItems = tasksReducer([task], { type: 'toggle', id: 'a', now: NOW_ISO, nextId: 'n' })
    expect(
      tasksReducer(doneItems, { type: 'toggle', id: 'a', now: NOW_ISO, nextId: undefined as unknown as string }),
    ).toHaveLength(1)
  })
})
