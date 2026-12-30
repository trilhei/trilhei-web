import { normalizarRespostas } from '../cards/respostas'
import { normalizarCartoes, normalizarPreferencias, normalizarRevisoes } from '../cards/storage'
import { normalizeFocuses } from '../focuses/focuses'
import { normalizeGoals } from '../goals/model'
import { normalizeTasks } from '../tasks/model'
import type { Card, ReviewPreferences } from '../cards/model'
import type { AnswerRecord } from '../cards/respostas'
import type { CardReviews } from '../cards/revisao'
import type { FocusSession } from '../focuses/focuses'
import type { Goal } from '../goals/model'
import type { Task } from '../tasks/model'

export type AppData = {
  tasks: Task[]
  focos: FocusSession[]
  metas: Goal[]
  cartoes: Card[]
  revisoes: CardReviews
  respostas: AnswerRecord[]
  preferencias: ReviewPreferences
}

// An older file may not have the newer fields
export type ReadBackup = Pick<AppData, 'tasks' | 'focos'> & {
  [field in Exclude<keyof AppData, 'tasks' | 'focos'>]: AppData[field] | undefined
}

const APP = 'gerenciador-de-tarefas'
const VERSAO = 1

export const LIMITE_BYTES = 5 * 1024 * 1024

const NAO_E_COPIA = 'This file is not a Task Manager backup.'

const twoDigits = (n: number) => String(n).padStart(2, '0')

export function nomeDoArquivo(data: Date) {
  return `tasks-${data.getFullYear()}-${twoDigits(data.getMonth() + 1)}-${twoDigits(data.getDate())}.json`
}

export function criarCopia({
  tasks,
  focos,
  metas,
  cartoes,
  revisoes,
  respostas,
  preferencias,
  nowIso,
}: AppData & { nowIso: string }) {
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

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function parseJson(texto: string): unknown {
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

function semRepetir(tasks: Task[]) {
  const seen = new Set<string>()
  return tasks.filter(({ id }) => !seen.has(id) && seen.add(id))
}

export function lerCopia(texto: string, nowIso: string): ReadBackup {
  const raw = parseJson(texto)
  if (!isObject(raw) || raw.app !== APP || !Number.isInteger(raw.versao)) throw new Error(NAO_E_COPIA)
  if (Number(raw.versao) > VERSAO) throw new Error('This file is from a newer version of the app.')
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
