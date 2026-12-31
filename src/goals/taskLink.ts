import { localDay } from '../lib/dates'
import { stepsOf } from './model'
import type { Task } from '../tasks/model'
import type { Goal } from './model'

// Id calculado: duas abas chegam ao mesmo, e a tarefa não se duplica
export const stepTaskId = (stepId: string | null) => `step-${stepId}`

export const goalOfStep = (goals: Goal[], stepId: string | null) =>
  stepId ? goals.find((goal) => stepsOf(goal).some(({ id }) => id === stepId)) : undefined

export const stepOfTask = (goals: Goal[], stepId: string | null) =>
  stepId ? goals.flatMap(stepsOf).find(({ id }) => id === stepId) : undefined

// Seguir uma trilha é ter uma meta aberta criada por ela
export const goalOfPath = (goals: Goal[], pathId: string | null) =>
  pathId ? goals.find((goal) => goal.pathId === pathId && goal.completedAt === null) : undefined

function doneDate(task: Task) {
  if (!task.completed) return null
  return localDay(task.completedAt ? Date.parse(task.completedAt) : Date.parse(task.createdAt))
}

// Enquanto a tarefa de uma etapa existe, é ela que diz se a etapa está feita
export function followTasks(goals: Goal[], tasks: Task[]) {
  const byId = new Map(tasks.filter(({ stepId }) => stepId !== null).map((task) => [task.id, task]))
  let changed = false

  const newItems = goals.map((goal) => {
    let changedHere = false
    const modules = goal.modules.map((module) => ({
      ...module,
      steps: module.steps.map((step) => {
        const task = byId.get(stepTaskId(step.id))
        if (task === undefined || doneDate(task) === step.doneDate) return step
        changedHere = true
        return { ...step, doneDate: doneDate(task) }
      }),
    }))
    if (!changedHere) return goal
    changed = true
    return { ...goal, modules }
  })

  return changed ? newItems : goals
}
