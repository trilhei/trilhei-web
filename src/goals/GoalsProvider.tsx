import { useEffect, useMemo, useReducer, useState } from 'react'
import { useNow } from '../hooks/useNow'
import { useOtherTab } from '../hooks/useOtherTab'
import { localDay } from '../lib/dates'
import { useTasks } from '../tasks/TasksContext'
import { followTasks, stepTaskId } from './taskLink'
import { GoalsContext } from './goalsContext'
import { goalsReducer } from './goalsReducer'
import { createGoal, createModules, normalizeGoals } from './model'
import { waitsForToday, dailySteps, nextStep } from './pace'
import { loadGoals, saveGoals } from './storage'
import type { ProviderProps } from '../tasks/TasksContext'
import type { GoalsValue } from './goalsContext'

const nowIso = () => new Date().toISOString()
const currentDay = () => localDay(Date.now())

export function GoalsProvider({ storage = window.localStorage, children }: ProviderProps) {
  const { tasks, getTask, toggleTask, placeSteps } = useTasks()
  const [initial] = useState(() => loadGoals(storage))
  const [goals, dispatch] = useReducer(goalsReducer, initial.goals)
  const [notSaved, setNotSaved] = useState(false)
  const today = localDay(useNow())

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- the result only exists after writing to the browser
    setNotSaved(!saveGoals(storage, goals))
  }, [storage, goals])

  useOtherTab(storage, 'goals', (value) => {
    if (Array.isArray(value)) dispatch({ type: 'sync', goals: normalizeGoals(value) })
  })

  useEffect(() => {
    if (followTasks(goals, tasks) !== goals) {
      dispatch({ type: 'follow', tasks })
      return
    }
    const ofDay = goals.filter((goal) => waitsForToday(goal, today))
    if (ofDay.length === 0) return
    placeSteps(ofDay.flatMap((goal) => dailySteps(goal, tasks, today)))
    dispatch({ type: 'markDay', ids: ofDay.map(({ id }) => id), today })
  }, [goals, tasks, today, placeSteps])

  const value = useMemo<GoalsValue>(
    () => ({
      goals,
      notSaved,
      corrupted: initial.corrupted,
      create(data) {
        const goal = createGoal({ ...data, today: currentDay(), now: nowIso() })
        if (goal === null) return undefined
        dispatch({ type: 'create', goal })
        return goal.id
      },
      edit(id, { name, period, pace }) {
        dispatch({ type: 'rename', id, name })
        if (period !== undefined) dispatch({ type: 'setPeriod', id, ...period, today: currentDay() })
        if (pace !== undefined) dispatch({ type: 'setPace', id, pace })
      },
      pause: (id, paused) => dispatch({ type: 'pause', id, paused }),
      complete: (id) => dispatch({ type: 'complete', id, now: nowIso() }),
      reopen: (id) => dispatch({ type: 'reopen', id }),
      remove: (id) => dispatch({ type: 'remove', id }),
      restore: (goal, index) => dispatch({ type: 'restore', goal, index }),
      importGoals: (imported, mode) => dispatch({ type: 'import', goals: imported, mode }),
      append: (id, modules) => dispatch({ type: 'append', id, modules: createModules(modules) }),
      setModules: (id, modules) => dispatch({ type: 'setModules', id, modules }),
      renameModule: (id, moduleId, name) => dispatch({ type: 'renameModule', id, moduleId, name }),
      moveModule: (id, from, to) => dispatch({ type: 'moveModule', id, from, to }),
      removeModule: (id, moduleId) => dispatch({ type: 'removeModule', id, moduleId }),
      renameStep: (id, stepId, title) => dispatch({ type: 'renameStep', id, stepId, title }),
      moveStep: (id, moduleId, from, to) => dispatch({ type: 'moveStep', id, moduleId, from, to }),
      removeStep: (id, stepId) => dispatch({ type: 'removeStep', id, stepId }),
      markStep(id, stepId, done) {
        // Both change together. Waiting for the task to reach the goal would make the box flicker
        const task = getTask(stepTaskId(stepId))
        dispatch({ type: 'markStep', id, stepId, day: done ? currentDay() : null })
        if (task !== undefined && task.completed !== done) toggleTask(task.id)
      },
      bringOneMore(goal) {
        const step = nextStep(goal, tasks, currentDay())
        if (step !== undefined) placeSteps([step])
      },
    }),
    [goals, notSaved, initial, tasks, getTask, toggleTask, placeSteps],
  )

  return <GoalsContext.Provider value={value}>{children}</GoalsContext.Provider>
}
