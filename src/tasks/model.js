import { v4 } from 'uuid'
import { PASSOS } from '../cards/revisao'
import { isValidDay } from '../lib/dates'
import { minutosDeFoco } from '../pomodoro/pomodoro'
import { REPETICOES, diaDaRotina } from './prazo'

export const PRIORIDADES = ['alta', 'media', 'baixa']

export const LIMITES = {
  titulo: 200,
  descricao: 2000,
  subtarefa: 200,
  pomodorosMin: 1,
  pomodorosMax: 20,
}

const ehObjeto = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

const ehTextoNaoVazio = (value) => typeof value === 'string' && value !== ''

const ehDataValida = (value) => typeof value === 'string' && !Number.isNaN(Date.parse(value))

export const ehRepeticao = (value) => typeof value === 'string' && Object.hasOwn(REPETICOES, value)

const limitar = (value, min, max) => Math.min(max, Math.max(min, value))

function normalizarSubtarefas(subtasks) {
  if (!Array.isArray(subtasks)) return []
  return subtasks
    .filter((sub) => ehObjeto(sub) && typeof sub.title === 'string')
    .map((sub) => ({
      ...sub,
      id: ehTextoNaoVazio(sub.id) ? sub.id : v4(),
      title: sub.title,
      done: Boolean(sub.done),
    }))
}

const ehInteiroEntre = (value, min, max) => Number.isInteger(value) && value >= min && value <= max

function normalizarPrazo(raw) {
  const dueDate = isValidDay(raw.dueDate) ? raw.dueDate : null
  const repeat = dueDate !== null && ehRepeticao(raw.repeat) ? raw.repeat : null
  const doPrazo = diaDaRotina(repeat, dueDate)
  return {
    dueDate,
    repeat,
    repeatDay: repeat === 'mensal' && ehInteiroEntre(raw.repeatDay, 1, 31) ? raw.repeatDay : doPrazo.repeatDay,
    repeatWeekday:
      repeat === 'semanal' && ehInteiroEntre(raw.repeatWeekday, 0, 6) ? raw.repeatWeekday : doPrazo.repeatWeekday,
  }
}

export function normalizar(raw, nowIso) {
  if (!ehObjeto(raw)) return null

  const iscompleted = Boolean(raw.iscompleted)

  return {
    ...raw,
    id: ehTextoNaoVazio(raw.id) ? raw.id : v4(),
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    iscompleted,
    createdAt: ehDataValida(raw.createdAt) ? raw.createdAt : nowIso,
    completedAt: iscompleted && ehDataValida(raw.completedAt) ? raw.completedAt : null,
    priority: PRIORIDADES.includes(raw.priority) ? raw.priority : 'media',
    subtasks: normalizarSubtarefas(raw.subtasks),
    pomodorosEstimated: Number.isInteger(raw.pomodorosEstimated)
      ? limitar(raw.pomodorosEstimated, LIMITES.pomodorosMin, LIMITES.pomodorosMax)
      : 1,
    pomodorosDone: Number.isInteger(raw.pomodorosDone) && raw.pomodorosDone >= 0 ? raw.pomodorosDone : 0,
    focusMinutes: minutosDeFoco(raw.focusMinutes),
    todaySince: isValidDay(raw.todaySince) ? raw.todaySince : null,
    ...normalizarPrazo(raw),
    nextId: ehTextoNaoVazio(raw.nextId) ? raw.nextId : null,
    stepId: ehTextoNaoVazio(raw.stepId) ? raw.stepId : null,
    study: raw.study === true,
    reviewDays: PASSOS.includes(raw.reviewDays) ? raw.reviewDays : null,
  }
}

export function normalizarLista(raw, nowIso) {
  if (!Array.isArray(raw)) return []
  return raw.map((item) => normalizar(item, nowIso)).filter((item) => item !== null)
}

export function criarTarefa(title, description, nowIso, id = v4(), prazo = {}) {
  return normalizar({ ...prazo, id, title, description, iscompleted: false, createdAt: nowIso }, nowIso)
}

export function criarSubtarefa(title, id = v4()) {
  return { id, title, done: false }
}
