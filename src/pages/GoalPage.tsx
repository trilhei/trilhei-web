import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PencilIcon, TrashIcon } from 'lucide-react'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import { SHEET } from '../components/sheet'
import StepsEditor from '../components/goals/StepsEditor'
import GoalForm from '../components/goals/GoalForm'
import GoalModules from '../components/goals/GoalModules'
import { shortDate, endText, progress } from '../components/goals/labels'
import { useNow } from '../hooks/useNow'
import { useLanguage } from '../language/languageContext'
import { localDay } from '../lib/dates'
import { useGoals } from '../goals/goalsContext'
import { countDone, stepsOf } from '../goals/model'
import { nextStep, paceSummary, paceText } from '../goals/pace'
import { useActionsWithUndo } from '../tasks/undoContext'
import { useTasks } from '../tasks/TasksContext'
import type { Goal } from '../goals/model'

function Summary({ goal, today }: { goal: Goal; today: string }) {
  const { t, locale } = useLanguage()
  const { tasks } = useTasks()
  const { pause, complete, reopen, bringOneMore } = useGoals()
  const steps = stepsOf(goal)
  const doneItems = countDone(steps)
  const summary = paceSummary(goal, today)
  const completed = goal.completedAt !== null
  const end = endText(goal, today, t, locale)
  const allDone = doneItems === steps.length

  return (
    <div className={`${SHEET} space-y-4 p-4 sm:p-5`}>
      {steps.length > 0 && (
        <div className="space-y-2">
          <p className="font-semibold">{progress(steps, t)}</p>
          <div
            role="progressbar"
            aria-label={t.goals.goalProgress}
            aria-valuemin={0}
            aria-valuenow={doneItems}
            aria-valuemax={steps.length}
            className="h-1.5 overflow-hidden rounded-full bg-apagado"
          >
            <div
              className="h-full rounded-full bg-folha motion-safe:transition-all"
              style={{ width: `${(doneItems / steps.length) * 100}%` }}
            />
          </div>
        </div>
      )}
      <div className="text-sm text-tinta-fraca">
        {steps.length > 0 && !completed && <p>{paceText(goal.pace, t, locale)}</p>}
        <p>{summary === null ? end : t.goals.thisWeek(end, summary.inWeek)}</p>
        {!completed && goal.endDate < today && (
          <p className="mt-2 text-tinta">{t.goals.ended(shortDate(goal.endDate, today, locale))}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {completed && <Button onClick={() => reopen(goal.id)}>{t.goals.reopen}</Button>}
        {!completed && allDone && (
          <Button variant="primary" onClick={() => complete(goal.id)}>
            {t.goals.complete}
          </Button>
        )}
        {!completed && !allDone && (
          <>
            <Button disabled={nextStep(goal, tasks, today) === undefined} onClick={() => bringOneMore(goal)}>
              {t.goals.oneMoreStep}
            </Button>
            {goal.pace !== null && (
              <Button onClick={() => pause(goal.id, !goal.paused)}>
                {goal.paused ? t.common.resume : t.common.pause}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Details({ goal }: { goal: Goal }) {
  const { t } = useLanguage()
  const { goals, edit, remove, restore } = useGoals()
  const { offerUndo } = useActionsWithUndo()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const [editing, setEditing] = useState(false)
  const [editingSteps, setEditingSteps] = useState(false)
  const noSteps = stepsOf(goal).length === 0

  function removeGoal() {
    const index = goals.indexOf(goal)
    offerUndo(t.goals.deleted, () => restore(goal, index))
    navigate('/goals')
    remove(goal.id)
  }

  return (
    <>
      <PageHeader
        backTo="/goals"
        action={
          !editing && (
            <Button
              variant="subtle"
              className="-mr-2 px-0 hover:bg-apagado"
              aria-label={t.goals.edit}
              title={t.goals.edit}
              onClick={() => setEditing(true)}
            >
              <PencilIcon className="h-5 w-5" aria-hidden="true" />
            </Button>
          )
        }
      >
        {goal.name}
      </PageHeader>

      {editing ? (
        <GoalForm
          goal={goal}
          today={today}
          onSave={(data) => {
            edit(goal.id, data)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <Summary goal={goal} today={today} />
      )}

      {editingSteps ? <StepsEditor goal={goal} /> : <GoalModules goal={goal} today={today} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="subtle" className="-ml-3" onClick={() => setEditingSteps(!editingSteps)}>
          {editingSteps ? t.goals.finishEditing : noSteps ? t.goals.breakIntoSteps : t.goals.editSteps}
        </Button>
        <Button variant="danger" className="-mr-3" onClick={removeGoal}>
          <TrashIcon className="h-5 w-5" aria-hidden="true" />
          {t.goals.delete}
        </Button>
      </div>
    </>
  )
}

export default function GoalPage() {
  const { t } = useLanguage()
  const { id } = useParams()
  const { goals } = useGoals()
  const navigate = useNavigate()
  const goal = goals.find((other) => other.id === id)

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        {goal ? (
          <Details key={goal.id} goal={goal} />
        ) : (
          <>
            <PageHeader backTo="/goals">{t.goals.notFound}</PageHeader>
            <Button variant="primary" className="w-full" onClick={() => navigate('/goals')}>
              {t.goals.backToGoals}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
