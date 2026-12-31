import { useState } from 'react'
import { useGoals } from '../../goals/goalsContext'
import { stepTaskId } from '../../goals/taskLink'
import { countDone, stepsOf } from '../../goals/model'
import { forecast } from '../../goals/pace'
import { capitalized, weekdayAndDate, monthAndDay } from '../../lib/dates'
import { useLanguage } from '../../language/languageContext'
import { isInToday } from '../../tasks/today'
import { useTasks } from '../../tasks/TasksContext'
import { SHEET } from '../sheet'
import type { Goal, Step } from '../../goals/model'

type StepRowProps = { step: Step; whenText: string | null; onMark: (done: boolean) => void }

function StepRow({ step, whenText, onMark }: StepRowProps) {
  const { t } = useLanguage()
  const done = step.doneDate !== null
  return (
    <li>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
        <input
          type="checkbox"
          className="h-5 w-5 shrink-0 accent-folha"
          aria-label={t.common.stepDone(step.title)}
          checked={done}
          onChange={() => onMark(!done)}
        />
        <span className={`min-w-0 flex-1 break-words ${done ? 'text-tinta-fraca line-through' : ''}`}>
          {step.title}
        </span>
        <span className="shrink-0 text-[13px] text-tinta-fraca">{whenText}</span>
      </label>
    </li>
  )
}

type GoalModulesProps = { goal: Goal; today: string }

export default function GoalModules({ goal, today }: GoalModulesProps) {
  const { t, locale } = useLanguage()
  const { getTask } = useTasks()
  const { markStep } = useGoals()
  const dates = forecast(goal, today)
  // Escolhido só quando a tela abre: fechar o módulo na última etapa dele faria a lista pular debaixo do dedo
  const [open] = useState(() => goal.modules.find(({ steps }) => steps.some(({ doneDate }) => doneDate === null))?.id)

  function whenText({ id, doneDate }: Step) {
    if (doneDate !== null) return monthAndDay(doneDate, locale)
    const task = getTask(stepTaskId(id))
    if (task !== undefined && isInToday(task, today)) return t.common.today
    const day = dates.get(id)
    if (day === undefined) return ''
    return day === today ? t.common.today : capitalized(weekdayAndDate(day, locale))
  }

  if (stepsOf(goal).length === 0) return null

  return goal.modules.map((module) => {
    const list = (
      <ul>
        {module.steps.map((step) => (
          <StepRow
            key={step.id}
            step={step}
            whenText={whenText(step)}
            onMark={(done) => markStep(goal.id, step.id, done)}
          />
        ))}
      </ul>
    )
    if (module.name === '') {
      return (
        <div key={module.id} className={`${SHEET} px-4 py-2 sm:px-5`}>
          {list}
        </div>
      )
    }
    return (
      <details
        key={module.id}
        open={module.id === open || goal.modules.length === 1}
        className={`${SHEET} px-4 py-2 sm:px-5`}
      >
        <summary className="min-h-10 cursor-pointer rounded-lg py-2 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
          <span className="break-words">{module.name}</span>{' '}
          <span className="text-sm font-normal text-tinta-fraca">
            {t.goals.moduleProgress(countDone(module.steps), module.steps.length)}
          </span>
        </summary>
        {list}
      </details>
    )
  })
}
