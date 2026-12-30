import { localDay } from '../lib/dates'
import { etapasDe } from './model'
import type { Task } from '../tasks/model'
import type { Goal } from './model'

// Id calculado: duas abas chegam ao mesmo, e a tarefa não se duplica
export const idDaTarefa = (etapaId: string | null) => `step-${etapaId}`

export const metaDaEtapa = (metas: Goal[], etapaId: string | null) =>
  etapaId ? metas.find((meta) => etapasDe(meta).some(({ id }) => id === etapaId)) : undefined

export const etapaDaTarefa = (metas: Goal[], etapaId: string | null) =>
  etapaId ? metas.flatMap(etapasDe).find(({ id }) => id === etapaId) : undefined

// Seguir uma trilha é ter uma meta aberta criada por ela
export const metaDaTrilha = (metas: Goal[], trilhaId: string | null) =>
  trilhaId ? metas.find((meta) => meta.trilhaId === trilhaId && meta.concluidaEm === null) : undefined

function feitaEm(task: Task) {
  if (!task.iscompleted) return null
  return localDay(task.completedAt ? Date.parse(task.completedAt) : Date.parse(task.createdAt))
}

// Enquanto a tarefa da etapa existe, é ela quem diz se a etapa foi feita
export function acompanharTarefas(metas: Goal[], tasks: Task[]) {
  const porId = new Map(tasks.filter(({ stepId }) => stepId !== null).map((task) => [task.id, task]))
  let mudou = false

  const novas = metas.map((meta) => {
    let mudouAqui = false
    const modulos = meta.modulos.map((modulo) => ({
      ...modulo,
      etapas: modulo.etapas.map((etapa) => {
        const task = porId.get(idDaTarefa(etapa.id))
        if (task === undefined || feitaEm(task) === etapa.feitaEm) return etapa
        mudouAqui = true
        return { ...etapa, feitaEm: feitaEm(task) }
      }),
    }))
    if (!mudouAqui) return meta
    mudou = true
    return { ...meta, modulos }
  })

  return mudou ? novas : metas
}
