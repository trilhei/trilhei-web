import { like } from '../../helpers/like'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TasksProvider, useTasks } from '@/tasks/TasksContext'
import type { Task } from '@/tasks/model'

function createFakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, String(value)),
  }
}

function renderUseTasks(storage: ReturnType<typeof createFakeStorage>) {
  return renderHook(() => useTasks(), {
    wrapper: ({ children }) => <TasksProvider storage={like(storage)}>{children}</TasksProvider>,
  })
}

describe('useTasks', () => {
  it('lança erro claro quando usado fora do provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useTasks())).toThrow('useTasks must be used inside <TasksProvider>')
    vi.restoreAllMocks()
  })

  it('carrega as tarefas do storage normalizadas', () => {
    const storage = createFakeStorage({ tasks: JSON.stringify([{ id: 'a', title: 'Antiga' }]) })
    const { result } = renderUseTasks(storage)
    expect(result.current.tasks).toHaveLength(1)
    expect(result.current.tasks[0].priority).toBe('medium')
  })

  it('addTask cria a tarefa e grava no storage', () => {
    const storage = createFakeStorage()
    const { result } = renderUseTasks(storage)
    act(() => result.current.addTask('Nova', { description: 'desc' }))
    expect(result.current.tasks[0].title).toBe('Nova')
    const saved = JSON.parse(storage.data.get('tasks')!)
    expect(saved[0]).toMatchObject({ title: 'Nova', description: 'desc', completed: false })
  })

  it('toggleTask e removeTask atualizam a lista gravada', () => {
    const storage = createFakeStorage({ tasks: JSON.stringify([{ id: 'a', title: 'A' }]) })
    const { result } = renderUseTasks(storage)
    act(() => result.current.toggleTask('a'))
    expect(JSON.parse(storage.data.get('tasks')!)[0].completed).toBe(true)
    act(() => result.current.removeTask('a'))
    expect(JSON.parse(storage.data.get('tasks')!)).toEqual([])
  })

  it('planTask reordena e grava a nova ordem', () => {
    const storage = createFakeStorage({
      tasks: JSON.stringify([
        { id: 'a', title: 'A' },
        { id: 'b', title: 'B' },
      ]),
    })
    const { result } = renderUseTasks(storage)
    act(() => result.current.planTask('b', 'later', { beforeId: 'a' }))
    expect(JSON.parse(storage.data.get('tasks')!).map((t: Task) => t.id)).toEqual(['b', 'a'])
  })

  it('as ações de detalhe gravam no storage', () => {
    const storage = createFakeStorage({ tasks: JSON.stringify([{ id: 'a', title: 'A' }]) })
    const { result } = renderUseTasks(storage)
    act(() => result.current.setPriority('a', 'low'))
    act(() => result.current.setEstimate('a', 3))
    act(() => result.current.addSubtask('a', 'Passo 1'))
    act(() => result.current.addSubtask('a', 'Passo 2'))
    const subId = result.current.tasks[0].subtasks[0].id
    act(() => result.current.toggleSubtask('a', subId))
    act(() => result.current.moveSubtask('a', 0, 1))
    act(() => result.current.incrementPomodoro('a'))
    const [savedTask] = JSON.parse(storage.data.get('tasks')!)
    expect(savedTask.priority).toBe('low')
    expect(savedTask.pomodorosEstimated).toBe(3)
    expect(savedTask.pomodorosDone).toBe(1)
    expect(savedTask.subtasks.map((s: { title: string; done: boolean }) => [s.title, s.done])).toEqual([
      ['Passo 2', false],
      ['Passo 1', true],
    ])
    act(() => result.current.removeSubtask('a', subId))
    expect(
      JSON.parse(storage.data.get('tasks')!)[0].subtasks.map((s: { title: string; done: boolean }) => s.title),
    ).toEqual(['Passo 2'])
  })

  it('getTask devolve a tarefa pelo id ou undefined', () => {
    const storage = createFakeStorage({ tasks: JSON.stringify([{ id: 'a', title: 'A' }]) })
    const { result } = renderUseTasks(storage)
    expect(result.current.getTask('a')!.title).toBe('A')
    expect(result.current.getTask('nao-existe')).toBeUndefined()
  })
})
