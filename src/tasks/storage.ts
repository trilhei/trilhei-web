import { normalizarLista } from './model'
import type { TextStorage } from '../lib/textStorage'
import type { Task } from './model'

const CHAVE = 'tasks'
const CHAVE_BACKUP = 'tasks_backup'

function lerJson(texto: string): unknown {
  try {
    return JSON.parse(texto)
  } catch {
    return undefined
  }
}

export function loadTasks(storage: TextStorage, nowIso: string) {
  const texto = storage.getItem(CHAVE)
  if (texto === null) return []

  const value = lerJson(texto)
  if (Array.isArray(value)) return normalizarLista(value, nowIso)

  storage.setItem(CHAVE_BACKUP, texto)
  return []
}

function gravar(storage: TextStorage, key: string, tasks: Task[]) {
  try {
    storage.setItem(key, JSON.stringify(tasks))
    return true
  } catch (erro) {
    console.error('Não foi possível salvar as tarefas.', erro)
    return false
  }
}

export function saveTasks(storage: TextStorage, tasks: Task[]) {
  return gravar(storage, CHAVE, tasks)
}

export function guardarBackup(storage: TextStorage, tasks: Task[]) {
  return gravar(storage, CHAVE_BACKUP, tasks)
}
