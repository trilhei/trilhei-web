import { normalizeTasks } from './model'
import type { TextStorage } from '../lib/textStorage'
import type { Task } from './model'

const KEY = 'tasks'
export const TASKS_BACKUP = 'tasks_backup'

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

export function loadTasks(storage: TextStorage, nowIso: string) {
  const text = storage.getItem(KEY)
  if (text === null) return []

  const value = parseJson(text)
  if (Array.isArray(value)) return normalizeTasks(value, nowIso)

  storage.setItem(TASKS_BACKUP, text)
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
  return write(storage, TASKS_BACKUP, tasks)
}
