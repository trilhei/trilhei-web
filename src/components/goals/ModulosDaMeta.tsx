import { useState } from 'react'
import { useGoals } from '../../goals/goalsContext'
import { stepTaskId } from '../../goals/taskLink'
import { countDone, stepsOf } from '../../goals/model'
import { forecast } from '../../goals/pace'
import { weekdayAndDate, monthAndDay } from '../../lib/dates'
import { isInToday } from '../../tasks/today'
import { useTasks } from '../../tasks/TasksContext'
import { FOLHA } from '../folha'
import type { Goal, Step } from '../../goals/model'

type EtapaProps = { step: Step; quando: string | null; onMarcar: (done: boolean) => void }

function Etapa({ step, quando, onMarcar }: EtapaProps) {
  const done = step.feitaEm !== null
  return (
    <li>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
        <input
          type="checkbox"
          className="h-5 w-5 shrink-0 accent-folha"
          aria-label={`Step done: ${step.titulo}`}
          checked={done}
          onChange={() => onMarcar(!done)}
        />
        <span className={`min-w-0 flex-1 break-words ${done ? 'text-tinta-fraca line-through' : ''}`}>
          {step.titulo}
        </span>
        <span className="shrink-0 text-[13px] text-tinta-fraca">{quando}</span>
      </label>
    </li>
  )
}

type ModulosDaMetaProps = { goal: Goal; today: string }

export default function ModulosDaMeta({ goal, today }: ModulosDaMetaProps) {
  const { getTask } = useTasks()
  const { markStep } = useGoals()
  const datas = forecast(goal, today)
  // Escolhido só ao abrir a tela: fechar o módulo na última etapa faria a lista pular debaixo do dedo
  const [open] = useState(() => goal.modulos.find(({ etapas }) => etapas.some(({ feitaEm }) => feitaEm === null))?.id)

  function quando({ id, feitaEm }: Step) {
    if (feitaEm !== null) return monthAndDay(feitaEm)
    const task = getTask(stepTaskId(id))
    if (task !== undefined && isInToday(task, today)) return 'Today'
    const day = datas.get(id)
    if (day === undefined) return ''
    return day === today ? 'Today' : weekdayAndDate(day)
  }

  if (stepsOf(goal).length === 0) return null

  return goal.modulos.map((module) => {
    const list = (
      <ul>
        {module.etapas.map((step) => (
          <Etapa
            key={step.id}
            step={step}
            quando={quando(step)}
            onMarcar={(done) => markStep(goal.id, step.id, done)}
          />
        ))}
      </ul>
    )
    if (module.nome === '') {
      return (
        <div key={module.id} className={`${FOLHA} px-4 py-2 sm:px-5`}>
          {list}
        </div>
      )
    }
    return (
      <details
        key={module.id}
        open={module.id === open || goal.modulos.length === 1}
        className={`${FOLHA} px-4 py-2 sm:px-5`}
      >
        <summary className="min-h-10 cursor-pointer rounded-lg py-2 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
          <span className="break-words">{module.nome}</span>{' '}
          <span className="text-sm font-normal text-tinta-fraca">
            {`${countDone(module.etapas)} of ${module.etapas.length}`}
          </span>
        </summary>
        {list}
      </details>
    )
  })
}
