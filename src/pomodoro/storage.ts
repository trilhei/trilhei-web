import { normalizarTimers, timersVazios } from './timers'
import type { TextStorage } from '../lib/textStorage'
import type { Timers } from './timers'

const CHAVE = 'pomodoro'

export function carregarTimers(storage: TextStorage, now: number) {
  try {
    return normalizarTimers(JSON.parse(storage.getItem(CHAVE) ?? 'null'), now)
  } catch {
    return timersVazios()
  }
}

export function salvarTimers(storage: TextStorage, timers: Timers) {
  try {
    storage.setItem(CHAVE, JSON.stringify(timers))
    return true
  } catch (erro) {
    console.error('Não foi possível salvar o timer.', erro)
    return false
  }
}
