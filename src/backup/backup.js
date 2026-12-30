import { normalizarRespostas } from '../cards/respostas'
import { normalizarCartoes, normalizarPreferencias, normalizarRevisoes } from '../cards/storage'
import { normalizeFocuses } from '../focuses/focuses'
import { normalizeGoals } from '../goals/model'
import { normalizeTasks } from '../tasks/model'

const APP = 'gerenciador-de-tarefas'
const VERSAO = 1

export const LIMITE_BYTES = 5 * 1024 * 1024

const NAO_E_COPIA = 'This file is not a Task Manager backup.'

const twoDigits = (n) => String(n).padStart(2, '0')

export function nomeDoArquivo(data) {
  return `tasks-${data.getFullYear()}-${twoDigits(data.getMonth() + 1)}-${twoDigits(data.getDate())}.json`
}

export function criarCopia({ tasks, focos, metas, cartoes, revisoes, respostas, preferencias, nowIso }) {
  return JSON.stringify(
    {
      app: APP,
      versao: VERSAO,
      exportadoEm: nowIso,
      tasks,
      focos,
      metas,
      cartoes,
      revisoes,
      respostas,
      revisaoPreferencias: preferencias,
    },
    null,
    2,
  )
}

function parseJson(texto) {
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

function semRepetir(tasks) {
  const seen = new Set()
  return tasks.filter(({ id }) => !seen.has(id) && seen.add(id))
}

export function lerCopia(texto, nowIso) {
  const raw = parseJson(texto)
  if (raw?.app !== APP || !Number.isInteger(raw.versao)) throw new Error(NAO_E_COPIA)
  if (raw.versao > VERSAO) throw new Error('This file is from a newer version of the app.')
  if (!Array.isArray(raw.tasks)) throw new Error(NAO_E_COPIA)
  return {
    tasks: semRepetir(normalizeTasks(raw.tasks, nowIso)),
    focos: normalizeFocuses(raw.focos),
    // Cópia mais antiga pode não trazer estes campos: indefinido diz "sem dados", e não "apagar"
    metas: raw.metas === undefined ? undefined : normalizeGoals(raw.metas),
    cartoes: raw.cartoes === undefined ? undefined : normalizarCartoes(raw.cartoes),
    revisoes: raw.revisoes === undefined ? undefined : normalizarRevisoes(raw.revisoes),
    respostas: raw.respostas === undefined ? undefined : normalizarRespostas(raw.respostas),
    preferencias: raw.revisaoPreferencias === undefined ? undefined : normalizarPreferencias(raw.revisaoPreferencias),
  }
}
