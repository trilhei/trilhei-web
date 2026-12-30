import { DEFAULT_SOUND, normalizeSound } from './focusSound'
import type { TextStorage } from '../lib/textStorage'
import type { FocusSound } from './focusSound'

const KEY = 'sound'
export function loadSound(storage: TextStorage) {
  try {
    return normalizeSound(JSON.parse(storage.getItem(KEY) ?? 'null'))
  } catch {
    return DEFAULT_SOUND
  }
}

export function saveSound(storage: TextStorage, sound: FocusSound) {
  try {
    storage.setItem(KEY, JSON.stringify(sound))
    return true
  } catch (error) {
    console.error('Could not save the sound choice.', error)
    return false
  }
}
