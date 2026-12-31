import { discardOld } from '../lib/dates'
import { mergeFocuses, normalizeFocuses } from './focuses'
import type { TextStorage } from '../lib/textStorage'
import type { FocusSession } from './focuses'

const KEY = 'focos'

export function loadFocuses(storage: TextStorage) {
  try {
    return normalizeFocuses(JSON.parse(storage.getItem(KEY) ?? 'null'))
  } catch {
    return []
  }
}

function saveFocuses(storage: TextStorage, focos: FocusSession[]) {
  try {
    storage.setItem(KEY, JSON.stringify(focos))
    return true
  } catch (error) {
    console.error('Could not save the focus history.', error)
    return false
  }
}

export function addFocuses(storage: TextStorage, newItems: FocusSession[]) {
  const currentItems = loadFocuses(storage)
  const merged = mergeFocuses(currentItems, newItems)
  return merged === currentItems || saveFocuses(storage, merged)
}

export function recordFocus(storage: TextStorage, foco: FocusSession) {
  if (loadFocuses(storage).some(({ id }) => id === foco.id)) return false
  addFocuses(storage, [foco])
  return true
}

export function clearOldFocuses(storage: TextStorage, now: number) {
  const currentItems = loadFocuses(storage)
  const recent = discardOld(currentItems, now)
  if (recent.length !== currentItems.length) saveFocuses(storage, recent)
}
