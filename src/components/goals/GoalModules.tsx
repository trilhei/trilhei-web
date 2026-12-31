import { useState } from 'react'
import { useGoals } from '../../goals/goalsContext'
import { stepTaskId } from '../../goals/taskLink'
import { countDone, stepsOf } from '../../goals/model'
import { forecast } from '../../goals/pace'
import { weekdayAndDate, monthAndDay } from '../../lib/dates'
import { isInToday } from '../../tasks/today'
import { useTasks } from '../../tasks/TasksContext'
import { SHEET } from '../sheet'
import type { Goal, Step } from '../../goals/model'

type StepRowProps = { step: Step; whenText: string | null; onMark: (done: boolean) => void }

function StepRow({ step, whenText, onMark }: StepRowProps) {
  const done = step.feitaEm !== null
  return (
    <li>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
        <input
          type="checkbox"
          className="h-5 w-5 shrink-0 accent-folha"
          aria-label={`Step done: ${step.titulo}`}
          checked={done}
          onChange={() => onMark(!done)}
        />
        <span className={`min-w-0 flex-1 break-words ${done ? 'text-tinta-fraca line-through' : ''}`}>
          {step.titulo}
        </span>
        <span className="shrink-0 text-[13px] text-tinta-fraca">{whenText}</span>
      </label>
    </li>
  )
}

type GoalModulesProps = { goal: Goal; today: string }

export default function GoalModules({ goal, today }: GoalModulesProps) {
  const { getTask } = useTasks()
  const { markStep } = useGoals()
  const dates = forecast(goal, today)
  // Chosen only when the screen opens: closing the module on its last step would make the list jump under the finger
  const [open] = useState(() => goal.modulos.find(({ etapas }) => etapas.some(({ feitaEm }) => feitaEm === null))?.id)

  function whenText({ id, feitaEm }: Step) {
    if (feitaEm !== null) return monthAndDay(feitaEm)
    const task = getTask(stepTaskId(id))
    if (task !== undefined && isInToday(task, today)) return 'Today'
    const day = dates.get(id)
    if (day === undefined) return ''
    return day === today ? 'Today' : weekdayAndDate(day)
  }

  if (stepsOf(goal).length === 0) return null

  return goal.modulos.map((module) => {
    const list = (
      <ul>
        {module.etapas.map((step) => (
          <StepRow
            key={step.id}
            step={step}
            whenText={whenText(step)}
            onMark={(done) => markStep(goal.id, step.id, done)}
          />
        ))}
      </ul>
    )
    if (module.nome === '') {
      return (
        <div key={module.id} className={`${SHEET} px-4 py-2 sm:px-5`}>
          {list}
        </div>
      )
    }
    return (
      <details
        key={module.id}
        open={module.id === open || goal.modulos.length === 1}
        className={`${SHEET} px-4 py-2 sm:px-5`}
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
