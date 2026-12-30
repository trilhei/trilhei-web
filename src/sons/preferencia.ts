import { TIPOS_DE_RUIDO } from './ruido'
import { isOneOf } from '../lib/isOneOf'
import type { TextStorage } from '../lib/textStorage'
import type { NoiseType } from './ruido'

export type FocusSound = { tipo: NoiseType | 'nenhum'; volume: number }

const KEY = 'som'
const SEM_SOM = 'nenhum'

export const SOM_PADRAO: FocusSound = { tipo: SEM_SOM, volume: 30 }

export const temSom = (som: FocusSound): som is FocusSound & { tipo: NoiseType } => som.tipo !== SEM_SOM

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export function normalizarSom(raw: unknown): FocusSound {
  if (!isObject(raw)) return SOM_PADRAO
  const tipo = isOneOf(TIPOS_DE_RUIDO, raw.tipo) ? raw.tipo : SOM_PADRAO.tipo
  const volume = Number.isFinite(raw.volume)
    ? Math.min(100, Math.max(0, Math.round(Number(raw.volume))))
    : SOM_PADRAO.volume
  return { tipo, volume }
}

export function carregarSom(storage: TextStorage) {
  try {
    return normalizarSom(JSON.parse(storage.getItem(KEY) ?? 'null'))
  } catch {
    return SOM_PADRAO
  }
}

export function salvarSom(storage: TextStorage, som: FocusSound) {
  try {
    storage.setItem(KEY, JSON.stringify(som))
    return true
  } catch (error) {
    console.error('Não foi possível salvar a escolha do som.', error)
    return false
  }
}

// O ouvido percebe o volume em curva: sem ela, metade do controle já soaria quase no máximo
export const ganhoDe = (volume: number) => (volume / 100) ** 1.5
