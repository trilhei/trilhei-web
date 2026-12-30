import { like } from '../../helpers/like'
import { describe, expect, it, vi } from 'vitest'
import { loadTasks, saveTasks } from '@/tasks/storage'

const NOW = '2026-12-18T12:00:00.000Z'

function criarStorageFalso(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, String(value)),
  }
}

describe('loadTasks', () => {
  it('devolve lista vazia quando a chave tasks não existe, sem criar backup', () => {
    const storage = criarStorageFalso()
    expect(loadTasks(storage, NOW)).toEqual([])
    expect(storage.data.has('tasks_backup')).toBe(false)
  })

  it('normaliza a lista no formato antigo', () => {
    const antiga = [{ id: 'a', title: 'Ler', description: '', completed: false }]
    const storage = criarStorageFalso({ tasks: JSON.stringify(antiga) })
    const [task] = loadTasks(storage, NOW)
    expect(task.id).toBe('a')
    expect(task.title).toBe('Ler')
    expect(task.createdAt).toBe(NOW)
    expect(task.priority).toBe('medium')
  })

  it('copia o texto original para tasks_backup quando o JSON é inválido', () => {
    const storage = criarStorageFalso({ tasks: '[{"id": "a",' })
    expect(loadTasks(storage, NOW)).toEqual([])
    expect(storage.data.get('tasks_backup')).toBe('[{"id": "a",')
  })

  it('copia o texto original para tasks_backup quando o valor não é lista', () => {
    const storage = criarStorageFalso({ tasks: '{"id":"a"}' })
    expect(loadTasks(storage, NOW)).toEqual([])
    expect(storage.data.get('tasks_backup')).toBe('{"id":"a"}')
  })
})

describe('saveTasks', () => {
  it('grava a lista como JSON na chave tasks e devolve true', () => {
    const storage = criarStorageFalso()
    const tasks = [{ id: 'a', title: 'Ler' }]
    expect(saveTasks(storage, like(tasks))).toBe(true)
    expect(JSON.parse(storage.data.get('tasks')!)).toEqual(tasks)
  })

  it('devolve false e registra no console quando o storage está cheio, sem lançar erro', () => {
    const error = new Error('QuotaExceededError')
    const storage = {
      setItem: () => {
        throw error
      },
    }
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(saveTasks(like(storage), [])).toBe(false)
    expect(consoleError).toHaveBeenCalledWith('Could not save the tasks.', error)
    consoleError.mockRestore()
  })
})
