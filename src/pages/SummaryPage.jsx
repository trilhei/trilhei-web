import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import BarraDoApp from '../components/BarraDoApp'
import Title from '../components/Title'
import { BOTAO_DE_ICONE, FOLHA } from '../components/folha'
import { weekDays, formatMinutes, weekRows, minutesPerDay } from '../focuses/summary'
import { loadFocuses } from '../focuses/storage'
import { useNow } from '../hooks/useNow'
import { localDay, monthAndDay } from '../lib/dates'
import { useTasks } from '../tasks/TasksContext'

const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const cartao = `${FOLHA} space-y-4 p-4 sm:p-5`
const seta = `${BOTAO_DE_ICONE} disabled:opacity-30 disabled:hover:bg-transparent`

const passed = ({ deleted, review, estimated, doneCount }) => !deleted && !review && doneCount > estimated

function situacao({ deleted, vezes }) {
  if (deleted) return 'Deleted'
  if (vezes === 0) return 'Not completed'
  return vezes === 1 ? 'Completed' : `${vezes} times`
}

export default function SummaryPage({ storage = window.localStorage }) {
  const { tasks } = useTasks()
  const today = localDay(useNow())
  const [offset, setDeslocamento] = useState(0)

  const dias = weekDays(today, offset)
  const focos = loadFocuses(storage)
  const minutos = minutesPerDay(focos, dias)
  const total = minutos.reduce((soma, n) => soma + n, 0)
  const maior = Math.max(...minutos, 1)
  const linhas = weekRows(tasks, focos, dias)
  const concluidas = linhas.reduce((soma, { vezes }) => soma + vezes, 0)

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <BarraDoApp />
        <Title>Weekly summary</Title>

        <div className={cartao}>
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous week"
              className={seta}
              onClick={() => setDeslocamento(offset - 1)}
            >
              <ChevronLeftIcon aria-hidden="true" />
            </button>
            <h2 aria-live="polite" className="font-semibold">
              {monthAndDay(dias[0])} to {monthAndDay(dias[6])}
            </h2>
            <button
              type="button"
              aria-label="Next week"
              disabled={offset === 0}
              className={seta}
              onClick={() => setDeslocamento(offset + 1)}
            >
              <ChevronRightIcon aria-hidden="true" />
            </button>
          </div>

          {linhas.length === 0 ? (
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
                    {concluidas === 1 ? 'Task completed' : 'Tasks completed'}
                  </dt>
                  <dd className="text-2xl font-semibold">{concluidas}</dd>
                </div>
              </dl>
              <ul aria-label="Focus time per day" className="space-y-2">
                {dias.map((day, index) => (
                  <li
                    key={day}
                    className={`flex items-center gap-3 text-sm ${day === today ? 'font-semibold' : 'text-tinta-fraca'}`}
                  >
                    <span className="w-8">{NAMES[index]}</span>
                    <span aria-hidden="true" className="h-3 flex-1">
                      <span
                        className="block h-3 rounded-r bg-tomate"
                        style={{ width: `${(minutos[index] / maior) * 100}%` }}
                      />
                    </span>
                    <span className="w-20 text-right tabular-nums">{formatMinutes(minutos[index])}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {linhas.length > 0 && (
          <div className={cartao}>
            <h2 className="font-semibold">What you did</h2>
            <ul aria-label="What you did" className="space-y-3">
              {linhas.map((row) => (
                <li key={`${row.review}:${row.title}`} className="flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <p className="break-words font-medium">{row.title}</p>
                    <p className="text-sm text-tinta-fraca">
                      {!row.review && `${situacao(row)}, `}
                      {!row.review && !row.deleted && `estimated ${row.estimated}, `}
                      <span className={`whitespace-nowrap ${passed(row) ? 'font-semibold text-tomate-escuro' : ''}`}>
                        {row.review ? 'Did' : 'did'} {row.doneCount}
                      </span>
                    </p>
                  </div>
                  {row.minutos > 0 && (
                    <span className="shrink-0 font-medium tabular-nums">{formatMinutes(row.minutos)}</span>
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
