import { describe, expect, it } from 'vitest'
import { isInToday } from '@/tasks/today'
import { createTask, normalizeTask } from '@/tasks/model'
import { nextDate, dueBadge } from '@/tasks/dueDate'
import { tasksReducer } from '@/tasks/tasksReducer'

const TODAY = '2026-12-23' // quarta-feira
const NOW = new Date(2026, 11, 23, 10, 0).toISOString()
const task = (extra) => ({ ...createTask('Regar', '', NOW, 'a'), ...extra })
const complete = (tasks, id = 'a', nextId = 'n', now = NOW) => tasksReducer(tasks, { type: 'toggle', id, now, nextId })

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
    expect(normalizeTask({ id: 'v', dueDate: '2026-02-30', repeat: 'semanal' }, NOW)).toMatchObject({
      dueDate: null,
      repeat: null,
    })
    expect(normalizeTask({ id: 'v', dueDate: TODAY, repeat: 'constructor' }, NOW)).toMatchObject({
      dueDate: TODAY,
      repeat: null,
    })
  })

  it('repetição semanal sem dia da semana válido usa o do prazo, e a tarefa antiga também', () => {
    const semanal = { id: 'v', dueDate: TODAY, repeat: 'semanal' }
    for (const repeatWeekday of [undefined, 7, -1, '1']) {
      expect(normalizeTask({ ...semanal, repeatWeekday }, NOW).repeatWeekday).toBe(3)
    }
    expect(normalizeTask({ ...semanal, repeatWeekday: 1 }, NOW).repeatWeekday).toBe(1)
    expect(normalizeTask({ ...semanal, repeat: 'diaria', repeatWeekday: 1 }, NOW).repeatWeekday).toBeNull()
  })

  it('repetição mensal sem dia válido usa o dia do prazo', () => {
    expect(normalizeTask({ id: 'v', dueDate: TODAY, repeat: 'mensal', repeatDay: 99 }, NOW).repeatDay).toBe(23)
    expect(normalizeTask({ id: 'v', dueDate: '2026-02-28', repeat: 'mensal', repeatDay: 31 }, NOW).repeatDay).toBe(31)
  })
})

describe('seloDePrazo e Hoje', () => {
  it.each([
    ['2026-12-22', 'Overdue', true],
    ['2026-12-23', 'Due today', true],
    ['2026-12-24', 'Due Dec 24', false],
    ['2027-01-05', 'Due Jan 5, 2027', false],
  ])('prazo %s: %s', (dueDate, texto, inToday) => {
    expect(dueBadge(task({ dueDate }), TODAY).texto).toBe(texto)
    expect(isInToday(task({ dueDate }), TODAY)).toBe(inToday)
  })

  it('sem prazo ou concluída não tem selo', () => {
    expect(dueBadge(task(), TODAY)).toBeNull()
    expect(dueBadge(task({ dueDate: TODAY, iscompleted: true }), TODAY)).toBeNull()
  })

  it('a que vencia e foi concluída hoje continua em Hoje até o dia virar', () => {
    const done = task({ dueDate: TODAY, iscompleted: true, completedAt: NOW })
    expect(isInToday(done, TODAY)).toBe(true)
    expect(isInToday(done, '2026-12-24')).toBe(false)
  })
})

describe('nextDate', () => {
  it.each([
    ['diária', { dueDate: TODAY, repeat: 'diaria' }, TODAY, '2026-12-24'],
    ['diária atrasada', { dueDate: '2026-12-01', repeat: 'diaria' }, TODAY, '2026-12-24'],
    ['dias úteis na sexta', { dueDate: '2026-12-25', repeat: 'uteis' }, '2026-12-25', '2026-12-28'],
    ['semanal', { dueDate: TODAY, repeat: 'semanal' }, TODAY, '2026-12-30'],
    ['semanal atrasada mantém o dia da semana', { dueDate: '2026-12-01', repeat: 'semanal' }, TODAY, '2026-12-29'],
    ['semanal que cairia hoje vai para a seguinte', { dueDate: '2026-12-16', repeat: 'semanal' }, TODAY, '2026-12-30'],
    ['concluída antes do prazo', { dueDate: '2026-12-30', repeat: 'semanal' }, TODAY, '2027-01-06'],
    ['mensal sem dia 31', { dueDate: '2027-01-31', repeat: 'mensal', repeatDay: 31 }, '2027-01-31', '2027-02-28'],
    ['mensal volta ao dia 31', { dueDate: '2027-02-28', repeat: 'mensal', repeatDay: 31 }, '2027-02-28', '2027-03-31'],
    ['mensal em ano bissexto', { dueDate: '2028-01-30', repeat: 'mensal', repeatDay: 30 }, '2028-01-30', '2028-02-29'],
    ['mensal atrasada', { dueDate: '2026-09-10', repeat: 'mensal', repeatDay: 10 }, TODAY, '2027-01-10'],
  ])('%s', (_, campos, today, esperada) => {
    expect(nextDate(campos, today)).toBe(esperada)
  })
})

describe('concluir uma tarefa que se repete', () => {
  const semanal = task({
    dueDate: TODAY,
    repeat: 'semanal',
    todaySince: TODAY,
    pomodorosDone: 3,
    priority: 'alta',
    subtasks: [{ id: 's', title: 'Encher', done: true }],
  })

  it('cria a próxima com nova data, etapas desmarcadas e zero focos', () => {
    const [done, proxima, ...rest] = complete([semanal])
    expect(rest).toEqual([])
    expect(done).toMatchObject({ iscompleted: true, nextId: 'n', pomodorosDone: 3 })
    expect(proxima).toMatchObject({
      id: 'n',
      title: 'Regar',
      priority: 'alta',
      iscompleted: false,
      completedAt: null,
      createdAt: NOW,
      dueDate: '2026-12-30',
      repeat: 'semanal',
      todaySince: null,
      pomodorosDone: 0,
      subtasks: [{ id: 's', title: 'Encher', done: false }],
    })
  })

  it('sem repetição, só conclui', () => {
    expect(complete([task({ dueDate: TODAY })])).toHaveLength(1)
  })

  it('reabrir remove a próxima intocada, mesmo depois de salvar e carregar', () => {
    const saved = JSON.parse(JSON.stringify(complete([semanal]))).map((t) => normalizeTask(t, NOW))
    expect(complete(saved).map((t) => t.id)).toEqual(['a'])
  })

  it('reabrir mantém a próxima já mexida, e concluir de novo não duplica', () => {
    const mexida = complete([semanal]).map((t) => (t.id === 'n' ? { ...t, title: 'Regar tudo' } : t))
    const reopened = complete(mexida)
    expect(reopened.map((t) => t.id)).toEqual(['a', 'n'])
    expect(complete(reopened, 'a', 'outra').map((t) => t.id)).toEqual(['a', 'n'])
  })
})

describe('ações de prazo', () => {
  it('setDue grava, ignora data inválida e, ao tirar, tira também a repetição', () => {
    const com = tasksReducer([task()], { type: 'setDue', id: 'a', day: '2026-12-31' })
    expect(com[0].dueDate).toBe('2026-12-31')
    expect(tasksReducer(com, { type: 'setDue', id: 'a', day: '2026-02-30' })).toBe(com)
    const mensal = tasksReducer(com, { type: 'setRepeat', id: 'a', repeat: 'mensal' })
    expect(mensal[0]).toMatchObject({ repeat: 'mensal', repeatDay: 31 })
    expect(tasksReducer(mensal, { type: 'setDue', id: 'a', day: '2026-12-05' })[0].repeatDay).toBe(5)
    expect(tasksReducer(mensal, { type: 'setDue', id: 'a', day: null })[0]).toMatchObject({
      dueDate: null,
      repeat: null,
      repeatDay: null,
    })
  })

  it('setRepeat sem prazo ou com valor desconhecido não muda nada', () => {
    const list = [task()]
    expect(tasksReducer(list, { type: 'setRepeat', id: 'a', repeat: 'semanal' })).toEqual(list)
    expect(tasksReducer(list, { type: 'setRepeat', id: 'a', repeat: 'x' })).toBe(list)
  })
})
