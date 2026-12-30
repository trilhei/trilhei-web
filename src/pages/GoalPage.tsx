import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PencilIcon, TrashIcon } from 'lucide-react'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import { SHEET } from '../components/sheet'
import StepsEditor from '../components/goals/StepsEditor'
import GoalForm from '../components/goals/GoalForm'
import GoalModules from '../components/goals/GoalModules'
import { count, shortDate, endText, progress } from '../components/goals/labels'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'
import { useGoals } from '../goals/goalsContext'
import { countDone, stepsOf } from '../goals/model'
import { nextStep, paceSummary, paceText } from '../goals/pace'
import { useActionsWithUndo } from '../tasks/undoContext'
import { useTasks } from '../tasks/TasksContext'
import type { Goal } from '../goals/model'

function Summary({ goal, today }: { goal: Goal; today: string }) {
  const { tasks } = useTasks()
  const { pause, complete, reopen, bringOneMore } = useGoals()
  const etapas = stepsOf(goal)
  const doneItems = countDone(etapas)
  const summary = paceSummary(goal, today)
  const completed = goal.concluidaEm !== null
  const allDone = doneItems === etapas.length

  return (
    <div className={`${SHEET} space-y-4 p-4 sm:p-5`}>
      {etapas.length > 0 && (
        <div className="space-y-2">
          <p className="font-semibold">{progress(etapas)}</p>
          <div
            role="progressbar"
            aria-label="Goal progress"
            aria-valuemin={0}
            aria-valuenow={doneItems}
            aria-valuemax={etapas.length}
            className="h-1.5 overflow-hidden rounded-full bg-apagado"
          >
            <div
              className="h-full rounded-full bg-folha motion-safe:transition-all"
              style={{ width: `${(doneItems / etapas.length) * 100}%` }}
            />
          </div>
        </div>
      )}
      <div className="text-sm text-tinta-fraca">
        {etapas.length > 0 && !completed && <p>{paceText(goal.ritmo)}</p>}
        <p>{endText(goal, today) + (summary ? `, ${count(summary.inWeek, 'step')} this week` : '')}</p>
        {!completed && goal.fimDoPeriodo < today && (
          <p className="mt-2 text-tinta">
            This goal ended on {shortDate(goal.fimDoPeriodo, today)}. Edit it to choose a new period, complete it, or
            delete it.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {completed && <Button onClick={() => reopen(goal.id)}>Reopen goal</Button>}
        {!completed && allDone && (
          <Button variant="primary" onClick={() => complete(goal.id)}>
            Complete goal
          </Button>
        )}
        {!completed && !allDone && (
          <>
            <Button disabled={nextStep(goal, tasks, today) === undefined} onClick={() => bringOneMore(goal)}>
              One more step
            </Button>
            {goal.ritmo !== null && (
              <Button onClick={() => pause(goal.id, !goal.pausada)}>{goal.pausada ? 'Resume' : 'Pause'}</Button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Details({ goal }: { goal: Goal }) {
  const { metas, edit, remove, restore } = useGoals()
  const { offerUndo } = useActionsWithUndo()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const [editing, setEditing] = useState(false)
  const [editingSteps, setEditingSteps] = useState(false)
  const noSteps = stepsOf(goal).length === 0

  function removeGoal() {
    const index = metas.indexOf(goal)
    offerUndo('Goal deleted', () => restore(goal, index))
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
              aria-label="Edit goal"
              title="Edit goal"
              onClick={() => setEditing(true)}
            >
              <PencilIcon className="h-5 w-5" aria-hidden="true" />
            </Button>
          )
        }
      >
        {goal.nome}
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
          {editingSteps ? 'Finish editing' : noSteps ? 'Break into steps' : 'Edit steps'}
        </Button>
        <Button variant="danger" className="-mr-3" onClick={removeGoal}>
          <TrashIcon className="h-5 w-5" aria-hidden="true" />
          Delete goal
        </Button>
      </div>
    </>
  )
}

export default function GoalPage() {
  const { id } = useParams()
  const { metas } = useGoals()
  const navigate = useNavigate()
  const goal = metas.find((other) => other.id === id)

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        {goal ? (
          <Details key={goal.id} goal={goal} />
        ) : (
          <>
            <PageHeader backTo="/goals">Goal not found</PageHeader>
            <Button variant="primary" className="w-full" onClick={() => navigate('/goals')}>
              Back to goals
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
