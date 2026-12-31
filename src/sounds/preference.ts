import { NOISE_TYPES } from './noise'
import { isOneOf } from '../lib/isOneOf'
import type { TextStorage } from '../lib/textStorage'
import type { NoiseType } from './noise'

export type FocusSound = { tipo: NoiseType | 'nenhum'; volume: number }

const KEY = 'som'
const NO_SOUND = 'nenhum'

export const DEFAULT_SOUND: FocusSound = { tipo: NO_SOUND, volume: 30 }

export const hasSound = (sound: FocusSound): sound is FocusSound & { tipo: NoiseType } => sound.tipo !== NO_SOUND

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export function normalizeSound(raw: unknown): FocusSound {
  if (!isObject(raw)) return DEFAULT_SOUND
  const tipo = isOneOf(NOISE_TYPES, raw.tipo) ? raw.tipo : DEFAULT_SOUND.tipo
  const volume = Number.isFinite(raw.volume)
    ? Math.min(100, Math.max(0, Math.round(Number(raw.volume))))
    : DEFAULT_SOUND.volume
  return { tipo, volume }
}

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

// The ear hears volume in a curve: without it, half of the control would already sound almost at the maximum
export const gainOf = (volume: number) => (volume / 100) ** 1.5
