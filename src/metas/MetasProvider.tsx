import { useEffect, useMemo, useReducer, useState } from 'react'
import { useNow } from '../hooks/useNow'
import { useOtherTab } from '../hooks/useOtherTab'
import { localDay } from '../lib/dates'
import { useTasks } from '../tasks/TasksContext'
import { followTasks, stepTaskId } from '../goals/taskLink'
import { MetasContext } from './metasContexto'
import { goalsReducer } from '../goals/goalsReducer'
import { createGoal, createModules, normalizeGoals } from '../goals/model'
import { waitsForToday, dailySteps, nextStep } from '../goals/pace'
import { loadGoals, saveGoals } from '../goals/storage'
import type { ProviderProps } from '../tasks/TasksContext'
import type { GoalsValue } from './metasContexto'

const agoraIso = () => new Date().toISOString()
const diaDeHoje = () => localDay(Date.now())

export function MetasProvider({ storage = window.localStorage, children }: ProviderProps) {
  const { tasks, getTask, toggleTask, placeSteps } = useTasks()
  const [inicial] = useState(() => loadGoals(storage))
  const [metas, dispatch] = useReducer(goalsReducer, inicial.metas)
  const [naoSalvo, setNaoSalvo] = useState(false)
  const today = localDay(useNow())

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- o resultado só existe depois de gravar no navegador
    setNaoSalvo(!saveGoals(storage, metas))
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
      naoSalvo,
      corrupted: inicial.corrupted,
      criar(data) {
        const goal = createGoal({ ...data, today: diaDeHoje(), now: agoraIso() })
        if (goal === null) return undefined
        dispatch({ type: 'criar', goal })
        return goal.id
      },
      editar(id, { nome, periodo, ritmo }) {
        dispatch({ type: 'rename', id, nome })
        if (periodo !== undefined) dispatch({ type: 'setPeriod', id, ...periodo, today: diaDeHoje() })
        if (ritmo !== undefined) dispatch({ type: 'setPace', id, ritmo })
      },
      pause: (id, pausada) => dispatch({ type: 'pause', id, pausada }),
      complete: (id) => dispatch({ type: 'complete', id, now: agoraIso() }),
      reopen: (id) => dispatch({ type: 'reopen', id }),
      excluir: (id) => dispatch({ type: 'excluir', id }),
      restore: (goal, index) => dispatch({ type: 'restore', goal, index }),
      importarMetas: (importadas, mode) => dispatch({ type: 'import', metas: importadas, mode }),
      acrescentar: (id, modulos) => dispatch({ type: 'acrescentar', id, modulos: createModules(modulos) }),
      trocarModulos: (id, modulos) => dispatch({ type: 'trocarModulos', id, modulos }),
      renomearModulo: (id, moduleId, nome) => dispatch({ type: 'renomearModulo', id, moduleId, nome }),
      moverModulo: (id, from, to) => dispatch({ type: 'moverModulo', id, from, to }),
      removerModulo: (id, moduleId) => dispatch({ type: 'removerModulo', id, moduleId }),
      renomearEtapa: (id, stepId, titulo) => dispatch({ type: 'renomearEtapa', id, stepId, titulo }),
      moverEtapa: (id, moduleId, from, to) => dispatch({ type: 'moverEtapa', id, moduleId, from, to }),
      removerEtapa: (id, stepId) => dispatch({ type: 'removerEtapa', id, stepId }),
      marcarEtapa(id, stepId, done) {
        // As duas mudam juntas. Esperar a tarefa chegar à meta faria a caixa piscar
        const task = getTask(stepTaskId(stepId))
        dispatch({ type: 'marcarEtapa', id, stepId, day: done ? diaDeHoje() : null })
        if (task !== undefined && task.iscompleted !== done) toggleTask(task.id)
      },
      trazerMaisUma(goal) {
        const step = nextStep(goal, tasks, diaDeHoje())
        if (step !== undefined) placeSteps([step])
      },
    }),
    [metas, naoSalvo, inicial, tasks, getTask, toggleTask, placeSteps],
  )

  return <MetasContext.Provider value={value}>{children}</MetasContext.Provider>
}
