import { localDay } from '../lib/dates'
import { stepsOf } from './model'
import type { Task } from '../tasks/model'
import type { Goal } from './model'

// Computed id: two tabs reach the same one, and the task is not duplicated
export const stepTaskId = (stepId: string | null) => `step-${stepId}`

export const goalOfStep = (metas: Goal[], stepId: string | null) =>
  stepId ? metas.find((goal) => stepsOf(goal).some(({ id }) => id === stepId)) : undefined

export const stepOfTask = (metas: Goal[], stepId: string | null) =>
  stepId ? metas.flatMap(stepsOf).find(({ id }) => id === stepId) : undefined

// Following a path is having an open goal created by it
export const goalOfPath = (metas: Goal[], trilhaId: string | null) =>
  trilhaId ? metas.find((goal) => goal.trilhaId === trilhaId && goal.concluidaEm === null) : undefined

function feitaEm(task: Task) {
  if (!task.iscompleted) return null
  return localDay(task.completedAt ? Date.parse(task.completedAt) : Date.parse(task.createdAt))
}

// While the task of a step exists, it says if the step is done
export function followTasks(metas: Goal[], tasks: Task[]) {
  const byId = new Map(tasks.filter(({ stepId }) => stepId !== null).map((task) => [task.id, task]))
  let changed = false

  const newItems = metas.map((goal) => {
    let changedHere = false
    const modulos = goal.modulos.map((module) => ({
      ...module,
      etapas: module.etapas.map((step) => {
        const task = byId.get(stepTaskId(step.id))
        if (task === undefined || feitaEm(task) === step.feitaEm) return step
        changedHere = true
        return { ...step, feitaEm: feitaEm(task) }
      }),
    }))
    if (!changedHere) return goal
    changed = true
    return { ...goal, modulos }
  })

  return changed ? newItems : metas
}
