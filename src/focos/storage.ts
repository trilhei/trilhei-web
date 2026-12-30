import { discardOld } from '../lib/dates'
import { juntarFocos, normalizarFocos } from './focos'
import type { TextStorage } from '../lib/textStorage'
import type { FocusSession } from './focos'

const CHAVE = 'focos'

export function carregarFocos(storage: TextStorage) {
  try {
    return normalizarFocos(JSON.parse(storage.getItem(CHAVE) ?? 'null'))
  } catch {
    return []
  }
}

function salvarFocos(storage: TextStorage, focos: FocusSession[]) {
  try {
    storage.setItem(CHAVE, JSON.stringify(focos))
    return true
  } catch (erro) {
    console.error('Não foi possível salvar o histórico de focos.', erro)
    return false
  }
}

export function acrescentarFocos(storage: TextStorage, novos: FocusSession[]) {
  const atuais = carregarFocos(storage)
  const juntos = juntarFocos(atuais, novos)
  return juntos === atuais || salvarFocos(storage, juntos)
}

export function registrarFoco(storage: TextStorage, foco: FocusSession) {
  if (carregarFocos(storage).some(({ id }) => id === foco.id)) return false
  acrescentarFocos(storage, [foco])
  return true
}

export function limparFocosAntigos(storage: TextStorage, now: number) {
  const atuais = carregarFocos(storage)
  const recentes = discardOld(atuais, now)
  if (recentes.length !== atuais.length) salvarFocos(storage, recentes)
}
