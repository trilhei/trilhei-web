import { normalizarMetas } from './model'

const CHAVE = 'metas'
const CHAVE_BACKUP = 'metas_backup'

function gravar(storage, key, texto) {
  try {
    storage.setItem(key, texto)
    return true
  } catch (erro) {
    console.error('Não foi possível salvar as metas.', erro)
    return false
  }
}

export function carregarMetas(storage) {
  const texto = storage.getItem(CHAVE)
  if (texto === null) return { metas: [], corrompidas: false }
  try {
    const value = JSON.parse(texto)
    if (Array.isArray(value)) return { metas: normalizarMetas(value), corrompidas: false }
  } catch {
    // Texto que não é JSON segue o mesmo caminho de um valor que não é lista
  }
  gravar(storage, CHAVE_BACKUP, texto)
  return { metas: [], corrompidas: true }
}

export const salvarMetas = (storage, metas) => gravar(storage, CHAVE, JSON.stringify(metas))

export const guardarMetas = (storage, metas) => gravar(storage, CHAVE_BACKUP, JSON.stringify(metas))
