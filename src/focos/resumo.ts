import { REVISAO } from './revisao'
import { dayOf, localDay, msOfDay } from '../lib/dates'
import type { Task } from '../tasks/model'
import type { FocusSession } from './focos'

type WeekGroup = { title: string; revisao: boolean; tasks: Task[]; focos: FocusSession[] }

const DAY_MS = 24 * 60 * 60 * 1000

export function diasDaSemana(day: string, deslocamento = 0) {
  const ms = msOfDay(day)
  const desdeSegunda = (new Date(ms).getUTCDay() + 6) % 7
  const segunda = ms + (deslocamento * 7 - desdeSegunda) * DAY_MS
  return Array.from({ length: 7 }, (_, indice) => dayOf(segunda + indice * DAY_MS))
}

const somar = <T>(itens: T[], value: (item: T) => number) => itens.reduce((total, item) => total + value(item), 0)

const diaDoFoco = (foco: FocusSession) => localDay(Date.parse(foco.em))

const concluidaEm = (task: Task, dias: string[]) =>
  task.iscompleted && task.completedAt !== null && dias.includes(localDay(Date.parse(task.completedAt)))

export function minutosPorDia(focos: FocusSession[], dias: string[]) {
  return dias.map((day) =>
    somar(
      focos.filter((foco) => diaDoFoco(foco) === day),
      ({ minutos }) => minutos,
    ),
  )
}

function linha({ title, revisao, tasks, focos }: WeekGroup, dias: string[]) {
  const existentes = new Set(tasks.map(({ id }) => id))
  const deExcluidas = focos.filter(({ taskId }) => !existentes.has(taskId)).length
  return {
    title,
    revisao,
    vezes: tasks.filter((task) => concluidaEm(task, dias)).length,
    minutos: somar(focos, ({ minutos }) => minutos),
    excluida: tasks.length === 0 && !revisao,
    estimados: somar(tasks, (task) => task.pomodorosEstimated),
    feitos: somar(tasks, (task) => task.pomodorosDone) + deExcluidas,
  }
}

export function linhasDaSemana(tasks: Task[], focos: FocusSession[], dias: string[]) {
  const daSemana = focos.filter((foco) => dias.includes(diaDoFoco(foco)))
  const comFoco = new Set(daSemana.map(({ taskId }) => taskId))
  const tituloAtual = new Map(tasks.map((task) => [task.id, task.title]))
  const grupos = new Map<string, WeekGroup>()
  const grupo = (title: string, revisao = false) => {
    const key = `${revisao}:${title}`
    const existente = grupos.get(key)
    if (existente !== undefined) return existente
    const novo: WeekGroup = { title, revisao, tasks: [], focos: [] }
    grupos.set(key, novo)
    return novo
  }
  for (const task of tasks) {
    if (concluidaEm(task, dias) || comFoco.has(task.id)) grupo(task.title).tasks.push(task)
  }
  for (const foco of daSemana) {
    const revisao = foco.taskId === REVISAO.id
    grupo(tituloAtual.get(foco.taskId) ?? foco.title, revisao).focos.push(foco)
  }

  return [...grupos.values()]
    .map((itens) => linha(itens, dias))
    .sort((a, b) => b.minutos - a.minutos || b.vezes - a.vezes)
}

export function formatarMinutos(total: number) {
  const hours = Math.floor(total / 60)
  const minutos = total % 60
  if (total === 0) return '0 min'
  return [hours > 0 && `${hours} h`, minutos > 0 && `${minutos} min`].filter(Boolean).join(' ')
}
