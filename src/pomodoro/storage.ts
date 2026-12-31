import { normalizeTimers, emptyTimers } from './timers'
import type { TextStorage } from '../lib/textStorage'
import type { Timers } from './timers'

const KEY = 'pomodoro'

export function loadTimers(storage: TextStorage, now: number) {
  try {
    return normalizeTimers(JSON.parse(storage.getItem(KEY) ?? 'null'), now)
  } catch {
    return emptyTimers()
  }
}

export function saveTimers(storage: TextStorage, timers: Timers) {
  try {
    storage.setItem(KEY, JSON.stringify(timers))
    return true
  } catch (error) {
    console.error('Could not save the timer.', error)
    return false
  }
}
