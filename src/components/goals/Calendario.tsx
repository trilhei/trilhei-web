import { useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { BOTAO_DE_ICONE, FOLHA } from '../folha'
import { weekdayAndDate, fullMonth } from '../../lib/dates'
import { buildMonth } from '../../goals/calendar'
import { addDays } from '../../lib/dates'
import { endOfWeek, fimDoPeriodo } from '../../goals/model'
import type { KeyboardEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { CalendarDay } from '../../goals/calendar'
import type { Goal } from '../../goals/model'

const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const mesDe = (day: string) => day.slice(0, 7)
const primeiroDia = (day: string) => `${mesDe(day)}-01`
const ultimoDia = (day: string) => fimDoPeriodo('mes', false, day)

function mesmoDiaEm(day: string, meses: number) {
  const inMonth = meses > 0 ? addDays(ultimoDia(day), 1) : addDays(primeiroDia(day), -1)
  const candidato = `${mesDe(inMonth)}-${day.slice(8)}`
  return candidato > ultimoDia(inMonth) ? ultimoDia(inMonth) : candidato
}

const TECLAS: Record<string, (day: string) => string> = {
  ArrowLeft: (day) => addDays(day, -1),
  ArrowRight: (day) => addDays(day, 1),
  ArrowUp: (day) => addDays(day, -7),
  ArrowDown: (day) => addDays(day, 7),
  Home: (day) => addDays(endOfWeek(day), -6),
  End: endOfWeek,
  PageUp: (day) => mesmoDiaEm(day, -1),
  PageDown: (day) => mesmoDiaEm(day, 1),
}

type MarcaProps = { done?: boolean; emDestaque?: boolean }

// Cheia para feita e vazada para prevista: a forma diz o mesmo que a cor
function Marca({ done = false, emDestaque = false }: MarcaProps) {
  const cor = emDestaque ? 'border-sobre' : done ? 'border-folha' : 'border-borda'
  const background = done ? (emDestaque ? 'bg-sobre' : 'bg-folha') : ''
  return <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full border-2 ${cor} ${background}`} />
}

function nomeDoDia({ day, doneItems, planned }: CalendarDay) {
  return [
    weekdayAndDate(day),
    doneItems.length > 0 && `${doneItems.length} done`,
    planned.length > 0 && `${planned.length} planned`,
  ]
    .filter(Boolean)
    .join(', ')
}

type CalendarioProps = { metas: Goal[]; today: string }

export default function Calendario({ metas, today }: CalendarioProps) {
  const [escolhido, setEscolhido] = useState(today)
  const botao = useRef<HTMLButtonElement>(null)
  const focar = useRef(false)
  const weeks = buildMonth(metas, mesDe(escolhido), today)
  const { doneItems = [], planned = [] } = weeks.flat().find(({ day }) => day === escolhido) ?? {}

  useEffect(() => {
    if (!focar.current) return
    focar.current = false
    botao.current?.focus()
  }, [escolhido])

  function handleKeys(event: KeyboardEvent) {
    const mover = TECLAS[event.key]
    if (mover === undefined) return
    event.preventDefault()
    focar.current = true
    setEscolhido(mover(escolhido))
  }

  function trocarMes(sentido: number) {
    const newItem = sentido > 0 ? addDays(ultimoDia(escolhido), 1) : primeiroDia(addDays(primeiroDia(escolhido), -1))
    setEscolhido(mesDe(newItem) === mesDe(today) ? today : newItem)
  }

  const seta = (nome: string, sentido: number, Icone: LucideIcon) => (
    <button type="button" aria-label={nome} className={BOTAO_DE_ICONE} onClick={() => trocarMes(sentido)}>
      <Icone aria-hidden="true" />
    </button>
  )

  function celula(item: CalendarDay) {
    if (!item.ofMonth) return null
    const { day } = item
    const current = day === escolhido
    return (
      <button
        type="button"
        ref={current ? botao : null}
        aria-label={nomeDoDia(item)}
        aria-pressed={current}
        aria-current={day === today ? 'date' : undefined}
        tabIndex={current ? 0 : -1}
        onClick={() => setEscolhido(day)}
        className={`flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-lg text-sm tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tinta ${
          current ? 'bg-destaque text-sobre' : 'hover:bg-fundo'
        }`}
      >
        <span className={day === today ? 'font-bold underline underline-offset-2' : ''}>{Number(day.slice(8))}</span>
        <span className="flex h-2 gap-0.5">
          {item.doneItems.length > 0 && <Marca done emDestaque={current} />}
          {item.planned.length > 0 && <Marca emDestaque={current} />}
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
      <div className={`${FOLHA} px-1 py-3 sm:px-4`}>
        <div className="flex items-center justify-between px-1">
          {seta('Previous month', -1, ChevronLeftIcon)}
          <h2 aria-live="polite" className="font-semibold">
            {fullMonth(escolhido)}
          </h2>
          {seta('Next month', 1, ChevronRightIcon)}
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
                    {celula(item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 flex justify-center gap-4 text-sm text-tinta-fraca">
          <span className="flex items-center gap-1.5">
            <Marca done /> Done
          </span>
          <span className="flex items-center gap-1.5">
            <Marca /> Planned
          </span>
        </p>
      </div>

      <section aria-label={weekdayAndDate(escolhido)} aria-live="polite" className={`${FOLHA} p-4 sm:p-5`}>
        <h2 className="font-semibold">{weekdayAndDate(escolhido)}</h2>
        {items.length === 0 ? (
          <p className="mt-1 text-sm text-tinta-fraca">No steps on this day.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {items.map(({ id, titulo, goal, done }) => (
              <li key={id} className="flex items-start gap-3">
                <span className="mt-2 flex">
                  <Marca done={done} />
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
