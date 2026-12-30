import { normalizeTasks } from './model'
import type { TextStorage } from '../lib/textStorage'
import type { Task } from './model'

const KEY = 'tasks'
const BACKUP_KEY = 'tasks_backup'

function parseJson(texto: string): unknown {
  try {
    return JSON.parse(texto)
  } catch {
    return undefined
  }
}

export function loadTasks(storage: TextStorage, nowIso: string) {
  const texto = storage.getItem(KEY)
  if (texto === null) return []

  const value = parseJson(texto)
  if (Array.isArray(value)) return normalizeTasks(value, nowIso)

  storage.setItem(BACKUP_KEY, texto)
  return []
}

function write(storage: TextStorage, key: string, tasks: Task[]) {
  try {
    storage.setItem(key, JSON.stringify(tasks))
    return true
  } catch (error) {
    console.error('Could not save the tasks.', error)
    return false
  }
}

export function saveTasks(storage: TextStorage, tasks: Task[]) {
  return write(storage, KEY, tasks)
}

export function saveBackup(storage: TextStorage, tasks: Task[]) {
  return write(storage, BACKUP_KEY, tasks)
}
