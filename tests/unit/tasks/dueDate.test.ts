import { like } from '../../helpers/like'
import { describe, expect, it } from 'vitest'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { isInToday } from '@/tasks/today'
import { createTask, normalizeTask } from '@/tasks/model'
import { nextDate, dueBadge } from '@/tasks/dueDate'
import { tasksReducer } from '@/tasks/tasksReducer'
import type { Task } from '@/tasks/model'
import type { Repetition } from '@/tasks/dueDate'

const TODAY = '2026-12-23' // quarta-feira
const NOW = new Date(2026, 11, 23, 10, 0).toISOString()
const task = (extra?: object) => ({ ...createTask('Regar', '', NOW, 'a'), ...extra }) as Task
const complete = (tasks: Task[], id = 'a', nextId = 'n', now = NOW) =>
  tasksReducer(tasks, { type: 'toggle', id, now, nextId })

describe('campos de prazo em normalizar', () => {
  it('tarefa antiga fica sem prazo e sem repetição', () => {
    expect(normalizeTask({ id: 'v', title: 'V' }, NOW)).toMatchObject({
      dueDate: null,
      repeat: null,
      repeatDay: null,
      nextId: null,
    })
  })

  it('descarta prazo e repetição inválidos', () => {
    expect(normalizeTask({ id: 'v', dueDate: '2026-02-30', repeat: 'weekly' }, NOW)).toMatchObject({
      dueDate: null,
      repeat: null,
    })
    expect(normalizeTask({ id: 'v', dueDate: TODAY, repeat: 'constructor' }, NOW)).toMatchObject({
      dueDate: TODAY,
      repeat: null,
    })
  })

  it('repetição semanal sem dia da semana válido usa o do prazo, e a tarefa antiga também', () => {
    const weekly = { id: 'v', dueDate: TODAY, repeat: 'weekly' }
    for (const repeatWeekday of [undefined, 7, -1, '1']) {
      expect(normalizeTask({ ...weekly, repeatWeekday }, NOW)!.repeatWeekday).toBe(3)
    }
    expect(normalizeTask({ ...weekly, repeatWeekday: 1 }, NOW)!.repeatWeekday).toBe(1)
    expect(normalizeTask({ ...weekly, repeat: 'daily', repeatWeekday: 1 }, NOW)!.repeatWeekday).toBeNull()
  })

  it('repetição mensal sem dia válido usa o dia do prazo', () => {
    expect(normalizeTask({ id: 'v', dueDate: TODAY, repeat: 'monthly', repeatDay: 99 }, NOW)!.repeatDay).toBe(23)
    expect(normalizeTask({ id: 'v', dueDate: '2026-02-28', repeat: 'monthly', repeatDay: 31 }, NOW)!.repeatDay).toBe(31)
  })
})

describe('seloDePrazo e Hoje', () => {
  it.each([
    ['2026-12-22', 'Overdue', true],
    ['2026-12-23', 'Due today', true],
    ['2026-12-24', 'Due Dec 24', false],
    ['2027-01-05', 'Due Jan 5, 2027', false],
  ])('prazo %s: %s', (dueDate, text, inToday) => {
    expect(dueBadge(task({ dueDate }), TODAY, en, 'en-US')!.text).toBe(text)
    expect(isInToday(task({ dueDate }), TODAY)).toBe(inToday)
  })

  it.each([
    ['2026-12-22', 'Atrasada', true],
    ['2026-12-23', 'Para hoje', false],
    ['2026-12-24', 'Para 24 de dez', false],
    ['2027-01-05', 'Para 5 de jan de 2027', false],
  ])('em português, prazo %s: %s', (dueDate, text, overdue) => {
    expect(dueBadge(task({ dueDate }), TODAY, pt, 'pt-BR')).toEqual({ text, overdue })
  })

  it('sem prazo ou concluída não tem selo', () => {
    expect(dueBadge(task(), TODAY, en, 'en-US')).toBeNull()
    expect(dueBadge(task({ dueDate: TODAY, completed: true }), TODAY, en, 'en-US')).toBeNull()
  })

  it('a que vencia e foi concluída hoje continua em Hoje até o dia virar', () => {
    const done = task({ dueDate: TODAY, completed: true, completedAt: NOW })
    expect(isInToday(done, TODAY)).toBe(true)
    expect(isInToday(done, '2026-12-24')).toBe(false)
  })
})

describe('nextDate', () => {
  it.each([
    ['diária', { dueDate: TODAY, repeat: 'daily' }, TODAY, '2026-12-24'],
    ['diária atrasada', { dueDate: '2026-12-01', repeat: 'daily' }, TODAY, '2026-12-24'],
    ['dias úteis na sexta', { dueDate: '2026-12-25', repeat: 'weekdays' }, '2026-12-25', '2026-12-28'],
    ['weekly', { dueDate: TODAY, repeat: 'weekly' }, TODAY, '2026-12-30'],
    ['semanal atrasada mantém o dia da semana', { dueDate: '2026-12-01', repeat: 'weekly' }, TODAY, '2026-12-29'],
    ['semanal que cairia hoje vai para a seguinte', { dueDate: '2026-12-16', repeat: 'weekly' }, TODAY, '2026-12-30'],
    ['concluída antes do prazo', { dueDate: '2026-12-30', repeat: 'weekly' }, TODAY, '2027-01-06'],
    ['mensal sem dia 31', { dueDate: '2027-01-31', repeat: 'monthly', repeatDay: 31 }, '2027-01-31', '2027-02-28'],
    ['mensal volta ao dia 31', { dueDate: '2027-02-28', repeat: 'monthly', repeatDay: 31 }, '2027-02-28', '2027-03-31'],
    ['mensal em ano bissexto', { dueDate: '2028-01-30', repeat: 'monthly', repeatDay: 30 }, '2028-01-30', '2028-02-29'],
    ['mensal atrasada', { dueDate: '2026-09-10', repeat: 'monthly', repeatDay: 10 }, TODAY, '2027-01-10'],
  ])('%s', (_, fields, today, expected) => {
    expect(nextDate(like(fields), today)).toBe(expected)
  })
})

describe('concluir uma tarefa que se repete', () => {
  const weekly = task({
    dueDate: TODAY,
    repeat: 'weekly',
    todaySince: TODAY,
    pomodorosDone: 3,
    priority: 'high',
    subtasks: [{ id: 's', title: 'Encher', done: true }],
  })

  it('cria a próxima com nova data, etapas desmarcadas e zero focos', () => {
    const [done, dueDate, ...rest] = complete([weekly])
    expect(rest).toEqual([])
    expect(done).toMatchObject({ completed: true, nextId: 'n', pomodorosDone: 3 })
    expect(dueDate).toMatchObject({
      id: 'n',
      title: 'Regar',
      priority: 'high',
      completed: false,
      completedAt: null,
      createdAt: NOW,
      dueDate: '2026-12-30',
      repeat: 'weekly',
      todaySince: null,
      pomodorosDone: 0,
      subtasks: [{ id: 's', title: 'Encher', done: false }],
    })
  })

  it('sem repetição, só conclui', () => {
    expect(complete([task({ dueDate: TODAY })])).toHaveLength(1)
  })

  it('reabrir remove a próxima intocada, mesmo depois de salvar e carregar', () => {
    const saved = JSON.parse(JSON.stringify(complete([weekly]))).map((t: Task) => normalizeTask(t, NOW))
    expect(complete(saved).map((t) => t.id)).toEqual(['a'])
  })

  it('reabrir mantém a próxima já mexida, e concluir de novo não duplica', () => {
    const moved = complete([weekly]).map((t) => (t.id === 'n' ? { ...t, title: 'Regar tudo' } : t))
    const reopened = complete(moved)
    expect(reopened.map((t) => t.id)).toEqual(['a', 'n'])
    expect(complete(reopened, 'a', 'outra').map((t) => t.id)).toEqual(['a', 'n'])
  })
})

describe('ações de prazo', () => {
  it('setDue grava, ignora data inválida e, ao tirar, tira também a repetição', () => {
    const withTasks = tasksReducer([task()], { type: 'setDue', id: 'a', day: '2026-12-31' })
    expect(withTasks[0].dueDate).toBe('2026-12-31')
    expect(tasksReducer(withTasks, { type: 'setDue', id: 'a', day: '2026-02-30' })).toBe(withTasks)
    const monthly = tasksReducer(withTasks, { type: 'setRepeat', id: 'a', repeat: 'monthly' })
    expect(monthly[0]).toMatchObject({ repeat: 'monthly', repeatDay: 31 })
    expect(tasksReducer(monthly, { type: 'setDue', id: 'a', day: '2026-12-05' })[0].repeatDay).toBe(5)
    expect(tasksReducer(monthly, { type: 'setDue', id: 'a', day: null })[0]).toMatchObject({
      dueDate: null,
      repeat: null,
      repeatDay: null,
    })
  })

  it('setRepeat sem prazo ou com valor desconhecido não muda nada', () => {
    const list = [task()]
    expect(tasksReducer(list, { type: 'setRepeat', id: 'a', repeat: 'weekly' })).toEqual(list)
    expect(tasksReducer(list, { type: 'setRepeat', id: 'a', repeat: 'x' as Repetition })).toBe(list)
  })
})
