import { useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { ICON_BUTTON, SHEET } from '../sheet'
import { weekdayAndDate, fullMonth } from '../../lib/dates'
import { buildMonth } from '../../goals/calendar'
import { addDays } from '../../lib/dates'
import { endOfWeek, fimDoPeriodo } from '../../goals/model'
import type { KeyboardEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { CalendarDay } from '../../goals/calendar'
import type { Goal } from '../../goals/model'

const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const monthOf = (day: string) => day.slice(0, 7)
const firstDay = (day: string) => `${monthOf(day)}-01`
const ultimoDia = (day: string) => fimDoPeriodo('mes', false, day)

function sameDayIn(day: string, months: number) {
  const inMonth = months > 0 ? addDays(ultimoDia(day), 1) : addDays(firstDay(day), -1)
  const candidate = `${monthOf(inMonth)}-${day.slice(8)}`
  return candidate > ultimoDia(inMonth) ? ultimoDia(inMonth) : candidate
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

// Filled for done and hollow for planned: the shape says the same as the color
function Mark({ done = false, highlighted = false }: MarkProps) {
  const color = highlighted ? 'border-sobre' : done ? 'border-folha' : 'border-borda'
  const background = done ? (highlighted ? 'bg-sobre' : 'bg-folha') : ''
  return <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full border-2 ${color} ${background}`} />
}

function dayName({ day, doneItems, planned }: CalendarDay) {
  return [
    weekdayAndDate(day),
    doneItems.length > 0 && `${doneItems.length} done`,
    planned.length > 0 && `${planned.length} planned`,
  ]
    .filter(Boolean)
    .join(', ')
}

type CalendarProps = { metas: Goal[]; today: string }

export default function Calendar({ metas, today }: CalendarProps) {
  const [chosen, setChosen] = useState(today)
  const dayButton = useRef<HTMLButtonElement>(null)
  const focusOn = useRef(false)
  const weeks = buildMonth(metas, monthOf(chosen), today)
  const { doneItems = [], planned = [] } = weeks.flat().find(({ day }) => day === chosen) ?? {}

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
    const newItem = direction > 0 ? addDays(ultimoDia(chosen), 1) : firstDay(addDays(firstDay(chosen), -1))
    setChosen(monthOf(newItem) === monthOf(today) ? today : newItem)
  }

  const arrow = (nome: string, direction: number, Icon: LucideIcon) => (
    <button type="button" aria-label={nome} className={ICON_BUTTON} onClick={() => changeMonth(direction)}>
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
        aria-label={dayName(item)}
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
          {arrow('Previous month', -1, ChevronLeftIcon)}
          <h2 aria-live="polite" className="font-semibold">
            {fullMonth(chosen)}
          </h2>
          {arrow('Next month', 1, ChevronRightIcon)}
        </div>
        <table className="mt-2 w-full table-fixed" onKeyDown={handleKeys}>
          <thead>
            <tr>
              {NAMES.map((nome) => (
                <th key={nome} scope="col" className="pb-1 text-xs font-medium text-tinta-fraca">
                  {nome}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((semana) => (
              <tr key={semana[0]?.day}>
                {semana.map((item) => (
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
            <Mark done /> Done
          </span>
          <span className="flex items-center gap-1.5">
            <Mark /> Planned
          </span>
        </p>
      </div>

      <section aria-label={weekdayAndDate(chosen)} aria-live="polite" className={`${SHEET} p-4 sm:p-5`}>
        <h2 className="font-semibold">{weekdayAndDate(chosen)}</h2>
        {items.length === 0 ? (
          <p className="mt-1 text-sm text-tinta-fraca">No steps on this day.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {items.map(({ id, titulo, goal, done }) => (
              <li key={id} className="flex items-start gap-3">
                <span className="mt-2 flex">
                  <Mark done={done} />
                </span>
                <span className="min-w-0">
                  <span className="block break-words">{titulo}</span>
                  <span className="block break-words text-[13px] text-tinta-fraca">
                    {`${goal}, ${done ? 'done' : 'planned'}`}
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
