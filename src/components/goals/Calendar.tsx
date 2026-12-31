import { useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { ICON_BUTTON, SHEET } from '../sheet'
import { addDays, capitalized, weekdayAndDate, weekdays, fullMonth } from '../../lib/dates'
import { useLanguage } from '../../language/languageContext'
import { buildMonth } from '../../goals/calendar'
import { endOfWeek, endOfPeriod } from '../../goals/model'
import type { KeyboardEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { CalendarDay } from '../../goals/calendar'
import type { Goal } from '../../goals/model'

const monthOf = (day: string) => day.slice(0, 7)
const firstDay = (day: string) => `${monthOf(day)}-01`
const lastDate = (day: string) => endOfPeriod('month', false, day)

function sameDayIn(day: string, months: number) {
  const inMonth = months > 0 ? addDays(lastDate(day), 1) : addDays(firstDay(day), -1)
  const candidate = `${monthOf(inMonth)}-${day.slice(8)}`
  return candidate > lastDate(inMonth) ? lastDate(inMonth) : candidate
}

const KEYS: Record<string, (day: string) => string> = {
  ArrowLeft: (day) => addDays(day, -1),
  ArrowRight: (day) => addDays(day, 1),
  ArrowUp: (day) => addDays(day, -7),
  ArrowDown: (day) => addDays(day, 7),
  Home: (day) => addDays(endOfWeek(day), -6),
  End: endOfWeek,
  PageUp: (day) => sameDayIn(day, -1),
  PageDown: (day) => sameDayIn(day, 1),
}

type MarkProps = { done?: boolean; highlighted?: boolean }

// Cheio para feito e vazado para planejado: a forma diz o mesmo que a cor
function Mark({ done = false, highlighted = false }: MarkProps) {
  const color = highlighted ? 'border-sobre' : done ? 'border-folha' : 'border-borda'
  const background = done ? (highlighted ? 'bg-sobre' : 'bg-folha') : ''
  return <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full border-2 ${color} ${background}`} />
}

type CalendarProps = { goals: Goal[]; today: string }

export default function Calendar({ goals, today }: CalendarProps) {
  const { t, locale } = useLanguage()
  const [chosen, setChosen] = useState(today)
  const dayButton = useRef<HTMLButtonElement>(null)
  const focusOn = useRef(false)
  const weeks = buildMonth(goals, monthOf(chosen), today)
  const { doneItems = [], planned = [] } = weeks.flat().find(({ day }) => day === chosen) ?? {}
  // `weekdays` começa no domingo, e o calendário, na segunda
  const [sunday = '', ...workdays] = weekdays(locale)
  const names = [...workdays, sunday].map(capitalized)
  const dateOf = (day: string) => capitalized(weekdayAndDate(day, locale))

  useEffect(() => {
    if (!focusOn.current) return
    focusOn.current = false
    dayButton.current?.focus()
  }, [chosen])

  function handleKeys(event: KeyboardEvent) {
    const move = KEYS[event.key]
    if (move === undefined) return
    event.preventDefault()
    focusOn.current = true
    setChosen(move(chosen))
  }

  function changeMonth(direction: number) {
    const newItem = direction > 0 ? addDays(lastDate(chosen), 1) : firstDay(addDays(firstDay(chosen), -1))
    setChosen(monthOf(newItem) === monthOf(today) ? today : newItem)
  }

  const arrow = (name: string, direction: number, Icon: LucideIcon) => (
    <button type="button" aria-label={name} className={ICON_BUTTON} onClick={() => changeMonth(direction)}>
      <Icon aria-hidden="true" />
    </button>
  )

  function cell(item: CalendarDay) {
    if (!item.ofMonth) return null
    const { day } = item
    const current = day === chosen
    return (
      <button
        type="button"
        ref={current ? dayButton : null}
        aria-label={t.goals.daySteps(dateOf(day), item.doneItems.length, item.planned.length)}
        aria-pressed={current}
        aria-current={day === today ? 'date' : undefined}
        tabIndex={current ? 0 : -1}
        onClick={() => setChosen(day)}
        className={`flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-lg text-sm tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tinta ${
          current ? 'bg-destaque text-sobre' : 'hover:bg-fundo'
        }`}
      >
        <span className={day === today ? 'font-bold underline underline-offset-2' : ''}>{Number(day.slice(8))}</span>
        <span className="flex h-2 gap-0.5">
          {item.doneItems.length > 0 && <Mark done highlighted={current} />}
          {item.planned.length > 0 && <Mark highlighted={current} />}
        </span>
      </button>
    )
  }

  const items = [
    ...doneItems.map((item) => ({ ...item, done: true })),
    ...planned.map((item) => ({ ...item, done: false })),
  ]

  return (
    <>
      <div className={`${SHEET} px-1 py-3 sm:px-4`}>
        <div className="flex items-center justify-between px-1">
          {arrow(t.goals.previousMonth, -1, ChevronLeftIcon)}
          <h2 aria-live="polite" className="font-semibold">
            {capitalized(fullMonth(chosen, locale))}
          </h2>
          {arrow(t.goals.nextMonth, 1, ChevronRightIcon)}
        </div>
        <table className="mt-2 w-full table-fixed" onKeyDown={handleKeys}>
          <thead>
            <tr>
              {names.map((name) => (
                <th key={name} scope="col" className="pb-1 text-xs font-medium text-tinta-fraca">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week[0]?.day}>
                {week.map((item) => (
                  <td key={item.day} className="p-0">
                    {cell(item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 flex justify-center gap-4 text-sm text-tinta-fraca">
          <span className="flex items-center gap-1.5">
            <Mark done /> {t.goals.done}
          </span>
          <span className="flex items-center gap-1.5">
            <Mark /> {t.goals.planned}
          </span>
        </p>
      </div>

      <section aria-label={dateOf(chosen)} aria-live="polite" className={`${SHEET} p-4 sm:p-5`}>
        <h2 className="font-semibold">{dateOf(chosen)}</h2>
        {items.length === 0 ? (
          <p className="mt-1 text-sm text-tinta-fraca">{t.goals.emptyDay}</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {items.map(({ id, title, goal, done }) => (
              <li key={id} className="flex items-start gap-3">
                <span className="mt-2 flex">
                  <Mark done={done} />
                </span>
                <span className="min-w-0">
                  <span className="block break-words">{title}</span>
                  <span className="block break-words text-[13px] text-tinta-fraca">
                    {done ? t.goals.doneFor(goal) : t.goals.plannedFor(goal)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
