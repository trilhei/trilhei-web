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
  const [metas, dispatch] = useReducer(goalsReducer, initial.metas)
  const [notSaved, setNotSaved] = useState(false)
  const today = localDay(useNow())

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- the result only exists after writing to the browser
    setNotSaved(!saveGoals(storage, metas))
  }, [storage, metas])

  useOtherTab(storage, 'metas', (value) => {
    if (Array.isArray(value)) dispatch({ type: 'sync', metas: normalizeGoals(value) })
  })

  useEffect(() => {
    if (followTasks(metas, tasks) !== metas) {
      dispatch({ type: 'follow', tasks })
      return
    }
    const ofDay = metas.filter((goal) => waitsForToday(goal, today))
    if (ofDay.length === 0) return
    placeSteps(ofDay.flatMap((goal) => dailySteps(goal, tasks, today)))
    dispatch({ type: 'markDay', ids: ofDay.map(({ id }) => id), today })
  }, [metas, tasks, today, placeSteps])

  const value = useMemo<GoalsValue>(
    () => ({
      metas,
      notSaved,
      corrupted: initial.corrupted,
      create(data) {
        const goal = createGoal({ ...data, today: currentDay(), now: nowIso() })
        if (goal === null) return undefined
        dispatch({ type: 'create', goal })
        return goal.id
      },
      edit(id, { nome, periodo, ritmo }) {
        dispatch({ type: 'rename', id, nome })
        if (periodo !== undefined) dispatch({ type: 'setPeriod', id, ...periodo, today: currentDay() })
        if (ritmo !== undefined) dispatch({ type: 'setPace', id, ritmo })
      },
      pause: (id, pausada) => dispatch({ type: 'pause', id, pausada }),
      complete: (id) => dispatch({ type: 'complete', id, now: nowIso() }),
      reopen: (id) => dispatch({ type: 'reopen', id }),
      remove: (id) => dispatch({ type: 'remove', id }),
      restore: (goal, index) => dispatch({ type: 'restore', goal, index }),
      importGoals: (imported, mode) => dispatch({ type: 'import', metas: imported, mode }),
      append: (id, modulos) => dispatch({ type: 'append', id, modulos: createModules(modulos) }),
      setModules: (id, modulos) => dispatch({ type: 'setModules', id, modulos }),
      renameModule: (id, moduleId, nome) => dispatch({ type: 'renameModule', id, moduleId, nome }),
      moveModule: (id, from, to) => dispatch({ type: 'moveModule', id, from, to }),
      removeModule: (id, moduleId) => dispatch({ type: 'removeModule', id, moduleId }),
      renameStep: (id, stepId, titulo) => dispatch({ type: 'renameStep', id, stepId, titulo }),
      moveStep: (id, moduleId, from, to) => dispatch({ type: 'moveStep', id, moduleId, from, to }),
      removeStep: (id, stepId) => dispatch({ type: 'removeStep', id, stepId }),
      markStep(id, stepId, done) {
        // Both change together. Waiting for the task to reach the goal would make the box flicker
        const task = getTask(stepTaskId(stepId))
        dispatch({ type: 'markStep', id, stepId, day: done ? currentDay() : null })
        if (task !== undefined && task.iscompleted !== done) toggleTask(task.id)
      },
      bringOneMore(goal) {
        const step = nextStep(goal, tasks, currentDay())
        if (step !== undefined) placeSteps([step])
      },
    }),
    [metas, notSaved, initial, tasks, getTask, toggleTask, placeSteps],
  )

  return <GoalsContext.Provider value={value}>{children}</GoalsContext.Provider>
}
