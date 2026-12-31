import { describe, expect, it } from 'vitest'
import { LIMITS, PRIORITIES, createSubtask, createTask, normalizeTask, normalizeTasks } from '@/tasks/model'

const NOW = '2026-12-18T12:00:00.000Z'

const oldTask = {
  id: 'abc',
  title: 'Comprar pão',
  description: 'Na padaria da esquina',
  completed: true,
}

describe('normalizeTask', () => {
  it('preserva id, title, description e iscompleted da tarefa antiga', () => {
    const t = normalizeTask(oldTask, NOW)
    expect(t!.id).toBe('abc')
    expect(t!.title).toBe('Comprar pão')
    expect(t!.description).toBe('Na padaria da esquina')
    expect(t!.completed).toBe(true)
  })

  it('preenche os campos novos com os defaults do PRD', () => {
    const t = normalizeTask({ id: 'x', title: 'A', description: '', completed: false }, NOW)
    expect(t!.createdAt).toBe(NOW)
    expect(t!.completedAt).toBeNull()
    expect(t!.priority).toBe('medium')
    expect(t!.subtasks).toEqual([])
    expect(t!.pomodorosEstimated).toBe(1)
    expect(t!.pomodorosDone).toBe(0)
  })

  it('mantém os campos novos que já são válidos', () => {
    const fullTask = {
      ...oldTask,
      createdAt: '2026-12-01T08:00:00.000Z',
      completedAt: '2026-12-02T09:00:00.000Z',
      priority: 'high',
      subtasks: [{ id: 's1', title: 'Passo', done: true }],
      pomodorosEstimated: 4,
      pomodorosDone: 2,
      focusMinutes: 10,
      todaySince: '2026-12-02',
      dueDate: '2026-12-31',
      repeat: 'monthly',
      repeatDay: 31,
      repeatWeekday: null,
      nextId: 'outra',
      stepId: 'etapa',
      study: true,
      reviewDays: 7,
    }
    expect(normalizeTask(fullTask, NOW)).toEqual(fullTask)
  })

  it.each([undefined, null, 0, 7, '10', 45])('duração do foco %j vira 25 minutos', (focusMinutes) => {
    expect(normalizeTask({ ...oldTask, focusMinutes }, NOW)!.focusMinutes).toBe(25)
  })

  it('mantém campos desconhecidos que a tarefa já tiver', () => {
    expect(normalizeTask({ ...oldTask, color: 'azul' }, NOW)).toMatchObject({ color: 'azul' })
  })

  it('não altera o objeto recebido', () => {
    const original = Object.freeze({ ...oldTask })
    normalizeTask(original, NOW)
    expect(original).toEqual(oldTask)
  })

  it.each(['urgente', '', null, 3])('troca a prioridade inválida %j por "medium"', (priority) => {
    expect(normalizeTask({ ...oldTask, priority }, NOW)!.priority).toBe('medium')
  })

  it('descarta subtarefas que não são objeto com title em texto e completa as válidas', () => {
    const t = normalizeTask(
      {
        ...oldTask,
        subtasks: [null, 'text', { title: 42 }, { title: 'Ligar' }, { id: 's2', title: 'Ir', done: 1 }],
      },
      NOW,
    )
    expect(t!.subtasks).toHaveLength(2)
    expect(t!.subtasks[0].title).toBe('Ligar')
    expect(typeof t!.subtasks[0].id).toBe('string')
    expect(t!.subtasks[0].id).not.toBe('')
    expect(t!.subtasks[0].done).toBe(false)
    expect(t!.subtasks[1]).toEqual({ id: 's2', title: 'Ir', done: true })
  })

  it('troca subtasks que não é lista por lista vazia', () => {
    expect(normalizeTask({ ...oldTask, subtasks: 'abc' }, NOW)!.subtasks).toEqual([])
  })

  it('troca createdAt inválido pela data atual', () => {
    expect(normalizeTask({ ...oldTask, createdAt: 'ontem' }, NOW)!.createdAt).toBe(NOW)
  })

  it('zera completedAt quando a tarefa não está concluída', () => {
    const t = normalizeTask({ ...oldTask, completed: false, completedAt: NOW }, NOW)
    expect(t!.completedAt).toBeNull()
  })

  it('usa os defaults de pomodoro quando os valores não são inteiros válidos', () => {
    const t = normalizeTask({ ...oldTask, pomodorosEstimated: 'dois', pomodorosDone: -3 }, NOW)
    expect(t!.pomodorosEstimated).toBe(1)
    expect(t!.pomodorosDone).toBe(0)
  })

  it('limita pomodorosEstimated ao intervalo de 1 a 20', () => {
    expect(normalizeTask({ ...oldTask, pomodorosEstimated: 0 }, NOW)!.pomodorosEstimated).toBe(1)
    expect(normalizeTask({ ...oldTask, pomodorosEstimated: 99 }, NOW)!.pomodorosEstimated).toBe(20)
  })

  it('gera um id quando a tarefa não tem', () => {
    const t = normalizeTask({ title: 'Sem id' }, NOW)
    expect(typeof t!.id).toBe('string')
    expect(t!.id).not.toBe('')
  })

  it.each([null, undefined, 'text', 7, ['a']])('devolve null para item que não é objeto (%j)', (raw) => {
    expect(normalizeTask(raw, NOW)).toBeNull()
  })

  it('é idempotente', () => {
    const oneTask = normalizeTask({ title: 'X', subtasks: [{ title: 'p' }] }, NOW)
    expect(normalizeTask(oneTask, '2030-01-01T00:00:00.000Z')).toEqual(oneTask)
  })
})

describe('normalizeTasks', () => {
  it('normaliza cada item e descarta os que não são objeto', () => {
    const list = normalizeTasks([oldTask, null, 'x', { id: 'b', title: 'B' }], NOW)
    expect(list.map((t) => t.id)).toEqual(['abc', 'b'])
    expect(list[1].priority).toBe('medium')
  })

  it('devolve lista vazia quando a entrada não é lista', () => {
    expect(normalizeTasks({ a: 1 }, NOW)).toEqual([])
  })
})

describe('createTask', () => {
  it('cria a tarefa com todos os campos do modelo', () => {
    expect(createTask('Estudar', 'React', NOW, 'id-1')).toEqual({
      id: 'id-1',
      title: 'Estudar',
      description: 'React',
      completed: false,
      createdAt: NOW,
      completedAt: null,
      priority: 'medium',
      subtasks: [],
      pomodorosEstimated: 1,
      pomodorosDone: 0,
      focusMinutes: 25,
      todaySince: null,
      dueDate: null,
      repeat: null,
      repeatDay: null,
      repeatWeekday: null,
      nextId: null,
      stepId: null,
      study: false,
      reviewDays: null,
    })
  })
})

describe('createSubtask', () => {
  it('cria o passo com done falso', () => {
    expect(createSubtask('Abrir o livro', 's-1')).toEqual({ id: 's-1', title: 'Abrir o livro', done: false })
  })
})

describe('constantes', () => {
  it('expõe as prioridades e os limites do PRD', () => {
    expect(PRIORITIES).toEqual(['high', 'medium', 'low'])
    expect(LIMITS).toEqual({ title: 200, description: 2000, subtask: 200, pomodorosMin: 1, pomodorosMax: 20 })
  })
})
