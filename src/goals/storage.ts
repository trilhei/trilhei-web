import { normalizeGoals } from './model'
import type { TextStorage } from '../lib/textStorage'
import type { Goal } from './model'

const KEY = 'goals'
export const GOALS_BACKUP = 'goals_backup'

function write(storage: TextStorage, key: string, text: string) {
  try {
    storage.setItem(key, text)
    return true
  } catch (error) {
    console.error('Could not save the goals.', error)
    return false
  }
}

export function loadGoals(storage: TextStorage): { goals: Goal[]; corrupted: boolean } {
  const text = storage.getItem(KEY)
  if (text === null) return { goals: [], corrupted: false }
  try {
    const value: unknown = JSON.parse(text)
    if (Array.isArray(value)) return { goals: normalizeGoals(value), corrupted: false }
  } catch {
    // Um texto que não é JSON segue o mesmo caminho de um valor que não é lista
  }
  write(storage, GOALS_BACKUP, text)
  return { goals: [], corrupted: true }
}

export const saveGoals = (storage: TextStorage, goals: Goal[]) => write(storage, KEY, JSON.stringify(goals))

export const saveGoalsBackup = (storage: TextStorage, goals: Goal[]) =>
  write(storage, GOALS_BACKUP, JSON.stringify(goals))
