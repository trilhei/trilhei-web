import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import AppBar from '../components/AppBar'
import Title from '../components/Title'
import { ICON_BUTTON, SHEET } from '../components/sheet'
import { weekDays, formatMinutes, weekRows, minutesPerDay } from '../focuses/summary'
import type { WeekRow } from '../focuses/summary'
import { useFocuses } from '../focuses/useFocuses'
import { useNow } from '../hooks/useNow'
import { localDay, monthAndDay } from '../lib/dates'
import { useTasks } from '../tasks/TasksContext'

const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const CARD = `${SHEET} space-y-4 p-4 sm:p-5`
const arrow = `${ICON_BUTTON} disabled:opacity-30 disabled:hover:bg-transparent`

const passed = ({ deleted, review, estimated, doneCount }: WeekRow) => !deleted && !review && doneCount > estimated

function status({ deleted, times }: WeekRow) {
  if (deleted) return 'Deleted'
  if (times === 0) return 'Not completed'
  return times === 1 ? 'Completed' : `${times} times`
}

export default function SummaryPage({ storage = window.localStorage }: { storage?: Storage }) {
  const { tasks } = useTasks()
  const { readFocuses } = useFocuses(storage)
  const today = localDay(useNow())
  const [offset, setOffset] = useState(0)

  const days = weekDays(today, offset)
  const focusSessions = readFocuses()
  const minutes = minutesPerDay(focusSessions, days)
  const total = minutes.reduce((sum, n) => sum + n, 0)
  const largest = Math.max(...minutes, 1)
  const rows = weekRows(tasks, focusSessions, days)
  const completedItems = rows.reduce((sum, { times }) => sum + times, 0)

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <AppBar />
        <Title>Weekly summary</Title>

        <div className={CARD}>
          <div className="flex items-center justify-between">
            <button type="button" aria-label="Previous week" className={arrow} onClick={() => setOffset(offset - 1)}>
              <ChevronLeftIcon aria-hidden="true" />
            </button>
            <h2 aria-live="polite" className="font-semibold">
              {monthAndDay(days[0] ?? today)} to {monthAndDay(days[6] ?? today)}
            </h2>
            <button
              type="button"
              aria-label="Next week"
              disabled={offset === 0}
              className={arrow}
              onClick={() => setOffset(offset + 1)}
            >
              <ChevronRightIcon aria-hidden="true" />
            </button>
          </div>

          {rows.length === 0 ? (
            <p className="text-tinta-fraca">Nothing recorded this week.</p>
          ) : (
            <>
              <dl className="flex gap-8">
                <div className="flex flex-col-reverse">
                  <dt className="text-sm text-tinta-fraca">Focus time</dt>
                  <dd className="text-2xl font-semibold">{formatMinutes(total)}</dd>
                </div>
                <div className="flex flex-col-reverse">
                  <dt className="text-sm text-tinta-fraca">
                    {completedItems === 1 ? 'Task completed' : 'Tasks completed'}
                  </dt>
                  <dd className="text-2xl font-semibold">{completedItems}</dd>
                </div>
              </dl>
              <ul aria-label="Focus time per day" className="space-y-2">
                {days
                  .map((day, index) => ({ day, name: NAMES[index], minutes: minutes[index] ?? 0 }))
                  .map(({ day, name, minutes }) => (
                    <li
                      key={day}
                      className={`flex items-center gap-3 text-sm ${day === today ? 'font-semibold' : 'text-tinta-fraca'}`}
                    >
                      <span className="w-8">{name}</span>
                      <span aria-hidden="true" className="h-3 flex-1">
                        <span
                          className="block h-3 rounded-r bg-tomate"
                          style={{ width: `${(minutes / largest) * 100}%` }}
                        />
                      </span>
                      <span className="w-20 text-right tabular-nums">{formatMinutes(minutes)}</span>
                    </li>
                  ))}
              </ul>
            </>
          )}
        </div>

        {rows.length > 0 && (
          <div className={CARD}>
            <h2 className="font-semibold">What you did</h2>
            <ul aria-label="What you did" className="space-y-3">
              {rows.map((row) => (
                <li key={`${row.review}:${row.title}`} className="flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <p className="break-words font-medium">{row.title}</p>
                    <p className="text-sm text-tinta-fraca">
                      {!row.review && `${status(row)}, `}
                      {!row.review && !row.deleted && `estimated ${row.estimated}, `}
                      <span className={`whitespace-nowrap ${passed(row) ? 'font-semibold text-tomate-escuro' : ''}`}>
                        {row.review ? 'Did' : 'did'} {row.doneCount}
                      </span>
                    </p>
                  </div>
                  {row.minutes > 0 && (
                    <span className="shrink-0 font-medium tabular-nums">{formatMinutes(row.minutes)}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
