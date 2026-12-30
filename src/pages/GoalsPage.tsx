import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AppBar from '../components/AppBar'
import Button from '../components/Button'
import Title from '../components/Title'
import { SHEET } from '../components/sheet'
import GoalCard from '../components/goals/GoalCard'
import GoalForm from '../components/goals/GoalForm'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'
import { useGoals } from '../goals/goalsContext'
import { stepsOf } from '../goals/model'
import type { Goal } from '../goals/model'

const isOpen = ({ completedAt }: Goal) => completedAt === null

function sectionsOf(goals: Goal[], today: string) {
  const openItems = goals.filter(isOpen)
  const inTime = openItems.filter(({ endDate }) => endDate >= today)
  const sections: [title: string, items: Goal[]][] = [
    ['Not finished', openItems.filter(({ endDate }) => endDate < today)],
    ['Week', inTime.filter(({ period }) => period === 'week')],
    ['Month', inTime.filter(({ period }) => period === 'month')],
    ['Year', inTime.filter(({ period }) => period === 'year')],
  ]
  return sections.filter(([, items]) => items.length > 0)
}

export default function GoalsPage() {
  const { goals, corrupted, create, complete, reopen } = useGoals()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const [creating, setCreating] = useState(false)
  const completedItems = goals.filter((goal) => !isOpen(goal))

  const list = (items: Goal[]) => (
    <ul className={`${SHEET} px-1 py-1`}>
      {items.map((goal) => (
        <GoalCard
          key={goal.id}
          goal={goal}
          today={today}
          onToggle={() => (isOpen(goal) ? complete(goal.id) : reopen(goal.id))}
        />
      ))}
    </ul>
  )

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-5">
        <AppBar />
        <div className="flex items-center justify-between gap-3">
          <Title>Goals</Title>
          {!creating && (
            <div className="flex items-center gap-1">
              {goals.some((goal) => stepsOf(goal).length > 0) && (
                <Link
                  to="/goals/calendar"
                  className="flex min-h-10 items-center rounded-xl px-3 font-medium transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
                >
                  Calendar
                </Link>
              )}
              <Button variant="primary" onClick={() => setCreating(true)}>
                New goal
              </Button>
            </div>
          )}
        </div>

        {corrupted && (
          <p role="alert" className={`${SHEET} p-4 text-sm`}>
            Your goals could not be opened. A copy of the damaged data was kept in this browser. Your tasks are safe.
          </p>
        )}

        {creating && (
          <GoalForm
            today={today}
            onSave={(data) => navigate(`/goals/${create(data)}`)}
            onCancel={() => setCreating(false)}
          />
        )}

        {goals.length === 0 && !creating && (
          <p className={`${SHEET} p-6 text-center text-tinta-fraca`}>
            No goals yet. Add a course or a project, and do a little every day.
          </p>
        )}

        {sectionsOf(goals, today).map(([title, items]) => (
          <section key={title} aria-label={title} className="space-y-2">
            <h2 className="px-1 text-lg font-semibold">{title}</h2>
            {list(items)}
          </section>
        ))}

        {completedItems.length > 0 && (
          <details>
            <summary className="cursor-pointer rounded-lg px-1 py-2 font-medium text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
              Completed ({completedItems.length})
            </summary>
            <div className="pt-1">{list(completedItems)}</div>
          </details>
        )}
      </div>
    </div>
  )
}
