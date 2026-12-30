import { normalizeGoals } from './model'
import type { TextStorage } from '../lib/textStorage'
import type { Goal } from './model'

const KEY = 'metas'
const BACKUP_KEY = 'metas_backup'

function write(storage: TextStorage, key: string, texto: string) {
  try {
    storage.setItem(key, texto)
    return true
  } catch (error) {
    console.error('Could not save the goals.', error)
    return false
  }
}

export function loadGoals(storage: TextStorage): { metas: Goal[]; corrupted: boolean } {
  const texto = storage.getItem(KEY)
  if (texto === null) return { metas: [], corrupted: false }
  try {
    const value: unknown = JSON.parse(texto)
    if (Array.isArray(value)) return { metas: normalizeGoals(value), corrupted: false }
  } catch {
    // Text that is not JSON takes the same way as a value that is not a list
  }
  write(storage, BACKUP_KEY, texto)
  return { metas: [], corrupted: true }
}

export const saveGoals = (storage: TextStorage, metas: Goal[]) => write(storage, KEY, JSON.stringify(metas))

export const saveGoalsBackup = (storage: TextStorage, metas: Goal[]) =>
  write(storage, BACKUP_KEY, JSON.stringify(metas))
