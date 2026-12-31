import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import AppBar from '../components/AppBar'
import Title from '../components/Title'
import { ICON_BUTTON, SHEET } from '../components/sheet'
import { weekDays, formatMinutes, weekRows, minutesPerDay } from '../focuses/summary'
import type { Texts } from '../language/en'
import type { WeekRow } from '../focuses/summary'
import { useFocuses } from '../focuses/useFocuses'
import { useNow } from '../hooks/useNow'
import { useLanguage } from '../language/languageContext'
import { capitalized, localDay, monthAndDay, weekdays } from '../lib/dates'
import { useTasks } from '../tasks/TasksContext'

const CARD = `${SHEET} space-y-4 p-4 sm:p-5`
const arrow = `${ICON_BUTTON} disabled:opacity-30 disabled:hover:bg-transparent`

const passed = ({ deleted, review, estimated, doneCount }: WeekRow) => !deleted && !review && doneCount > estimated

function status({ deleted, times }: WeekRow, t: Texts) {
  if (deleted) return t.focus.deleted
  if (times === 0) return t.focus.notCompleted
  return times === 1 ? t.common.completed : t.focus.times(times)
}

export default function SummaryPage({ storage = window.localStorage }: { storage?: Storage }) {
  const { t, locale } = useLanguage()
  const { tasks } = useTasks()
  const { readFocuses } = useFocuses(storage)
  const today = localDay(useNow())
  const [offset, setOffset] = useState(0)

  const days = weekDays(today, offset)
  // `weekdays` começa no domingo, e a semana daqui, na segunda
  const [sunday = '', ...workdays] = weekdays(locale)
  const names = [...workdays, sunday].map(capitalized)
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
        <Title>{t.focus.weeklySummary}</Title>

        <div className={CARD}>
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label={t.focus.previousWeek}
              className={arrow}
              onClick={() => setOffset(offset - 1)}
            >
              <ChevronLeftIcon aria-hidden="true" />
            </button>
            <h2 aria-live="polite" className="font-semibold">
              {t.focus.weekRange(monthAndDay(days[0] ?? today, locale), monthAndDay(days[6] ?? today, locale))}
            </h2>
            <button
              type="button"
              aria-label={t.focus.nextWeek}
              disabled={offset === 0}
              className={arrow}
              onClick={() => setOffset(offset + 1)}
            >
              <ChevronRightIcon aria-hidden="true" />
            </button>
          </div>

          {rows.length === 0 ? (
            <p className="text-tinta-fraca">{t.focus.nothingRecorded}</p>
          ) : (
            <>
              <dl className="flex gap-8">
                <div className="flex flex-col-reverse">
                  <dt className="text-sm text-tinta-fraca">{t.focus.focusTime}</dt>
                  <dd className="text-2xl font-semibold">{formatMinutes(total, t)}</dd>
                </div>
                <div className="flex flex-col-reverse">
                  <dt className="text-sm text-tinta-fraca">{t.focus.tasksCompleted(completedItems)}</dt>
                  <dd className="text-2xl font-semibold">{completedItems}</dd>
                </div>
              </dl>
              <ul aria-label={t.focus.focusTimePerDay} className="space-y-2">
                {days
                  .map((day, index) => ({ day, name: names[index], minutes: minutes[index] ?? 0 }))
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
                      <span className="w-20 text-right tabular-nums">{formatMinutes(minutes, t)}</span>
                    </li>
                  ))}
              </ul>
            </>
          )}
        </div>

        {rows.length > 0 && (
          <div className={CARD}>
            <h2 className="font-semibold">{t.focus.whatYouDid}</h2>
            <ul aria-label={t.focus.whatYouDid} className="space-y-3">
              {rows.map((row) => (
                <li key={`${row.review}:${row.title}`} className="flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <p className="break-words font-medium">{row.review ? t.common.review : row.title}</p>
                    <p className="text-sm text-tinta-fraca">
                      {!row.review && `${status(row, t)}, `}
                      {!row.review && !row.deleted && `${t.focus.estimated(row.estimated)}, `}
                      <span className={`whitespace-nowrap ${passed(row) ? 'font-semibold text-tomate-escuro' : ''}`}>
                        {row.review ? t.focus.reviewDone(row.doneCount) : t.focus.done(row.doneCount)}
                      </span>
                    </p>
                  </div>
                  {row.minutes > 0 && (
                    <span className="shrink-0 font-medium tabular-nums">{formatMinutes(row.minutes, t)}</span>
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
