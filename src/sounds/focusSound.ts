import { NOISE_TYPES } from './noise'
import { isOneOf } from '../lib/isOneOf'
import type { NoiseType } from './noise'

export type FocusSound = { type: NoiseType | 'none'; volume: number }

const NO_SOUND = 'none'

export const DEFAULT_SOUND: FocusSound = { type: NO_SOUND, volume: 30 }

export const hasSound = (sound: FocusSound): sound is FocusSound & { type: NoiseType } => sound.type !== NO_SOUND

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export function normalizeSound(raw: unknown): FocusSound {
  if (!isObject(raw)) return DEFAULT_SOUND
  const type = isOneOf(NOISE_TYPES, raw.type) ? raw.type : DEFAULT_SOUND.type
  const volume = Number.isFinite(raw.volume)
    ? Math.min(100, Math.max(0, Math.round(Number(raw.volume))))
    : DEFAULT_SOUND.volume
  return { type, volume }
}

// The ear hears volume in a curve: without it, half of the control would already sound almost at the maximum
export const gainOf = (volume: number) => (volume / 100) ** 1.5
