import { localDay } from '../lib/dates'
import { stepsOf } from './model'
import type { Task } from '../tasks/model'
import type { Goal } from './model'

// Computed id: two tabs reach the same one, and the task is not duplicated
export const stepTaskId = (stepId: string | null) => `step-${stepId}`

export const goalOfStep = (goals: Goal[], stepId: string | null) =>
  stepId ? goals.find((goal) => stepsOf(goal).some(({ id }) => id === stepId)) : undefined

export const stepOfTask = (goals: Goal[], stepId: string | null) =>
  stepId ? goals.flatMap(stepsOf).find(({ id }) => id === stepId) : undefined

// Following a path is having an open goal created by it
export const goalOfPath = (goals: Goal[], pathId: string | null) =>
  pathId ? goals.find((goal) => goal.pathId === pathId && goal.completedAt === null) : undefined

function doneDate(task: Task) {
  if (!task.completed) return null
  return localDay(task.completedAt ? Date.parse(task.completedAt) : Date.parse(task.createdAt))
}

// While the task of a step exists, it says if the step is done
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
