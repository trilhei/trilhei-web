import { useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { BOTAO_DE_ICONE, FOLHA } from '../folha'
import { weekdayAndDate, fullMonth } from '../../lib/dates'
import { montarMes } from '../../metas/calendario'
import { addDays } from '../../lib/dates'
import { fimDaSemana, fimDoPeriodo } from '../../metas/model'

const NOMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const mesDe = (day) => day.slice(0, 7)
const primeiroDia = (day) => `${mesDe(day)}-01`
const ultimoDia = (day) => fimDoPeriodo('mes', false, day)

function mesmoDiaEm(day, meses) {
  const noMes = meses > 0 ? addDays(ultimoDia(day), 1) : addDays(primeiroDia(day), -1)
  const candidato = `${mesDe(noMes)}-${day.slice(8)}`
  return candidato > ultimoDia(noMes) ? ultimoDia(noMes) : candidato
}

const TECLAS = {
  ArrowLeft: (day) => addDays(day, -1),
  ArrowRight: (day) => addDays(day, 1),
  ArrowUp: (day) => addDays(day, -7),
  ArrowDown: (day) => addDays(day, 7),
  Home: (day) => addDays(fimDaSemana(day), -6),
  End: fimDaSemana,
  PageUp: (day) => mesmoDiaEm(day, -1),
  PageDown: (day) => mesmoDiaEm(day, 1),
}

// Cheia para feita e vazada para prevista: a forma diz o mesmo que a cor
function Marca({ feita, emDestaque = false }) {
  const cor = emDestaque ? 'border-sobre' : feita ? 'border-folha' : 'border-borda'
  const fundo = feita ? (emDestaque ? 'bg-sobre' : 'bg-folha') : ''
  return <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full border-2 ${cor} ${fundo}`} />
}

function nomeDoDia({ day, feitas, previstas }) {
  return [
    weekdayAndDate(day),
    feitas.length > 0 && `${feitas.length} done`,
    previstas.length > 0 && `${previstas.length} planned`,
  ]
    .filter(Boolean)
    .join(', ')
}

export default function Calendario({ metas, today }) {
  const [escolhido, setEscolhido] = useState(today)
  const botao = useRef(null)
  const focar = useRef(false)
  const semanas = montarMes(metas, mesDe(escolhido), today)
  const { feitas, previstas } = semanas.flat().find(({ day }) => day === escolhido)

  useEffect(() => {
    if (!focar.current) return
    focar.current = false
    botao.current.focus()
  }, [escolhido])

  function handleKeys(event) {
    const mover = TECLAS[event.key]
    if (mover === undefined) return
    event.preventDefault()
    focar.current = true
    setEscolhido(mover(escolhido))
  }

  function trocarMes(sentido) {
    const novo = sentido > 0 ? addDays(ultimoDia(escolhido), 1) : primeiroDia(addDays(primeiroDia(escolhido), -1))
    setEscolhido(mesDe(novo) === mesDe(today) ? today : novo)
  }

  const seta = (nome, sentido, Icone) => (
    <button type="button" aria-label={nome} className={BOTAO_DE_ICONE} onClick={() => trocarMes(sentido)}>
      <Icone aria-hidden="true" />
    </button>
  )

  function celula(item) {
    if (!item.doMes) return null
    const { day } = item
    const atual = day === escolhido
    return (
      <button
        type="button"
        ref={atual ? botao : null}
        aria-label={nomeDoDia(item)}
        aria-pressed={atual}
        aria-current={day === today ? 'date' : undefined}
        tabIndex={atual ? 0 : -1}
        onClick={() => setEscolhido(day)}
        className={`flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-lg text-sm tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tinta ${
          atual ? 'bg-destaque text-sobre' : 'hover:bg-fundo'
        }`}
      >
        <span className={day === today ? 'font-bold underline underline-offset-2' : ''}>{Number(day.slice(8))}</span>
        <span className="flex h-2 gap-0.5">
          {item.feitas.length > 0 && <Marca feita emDestaque={atual} />}
          {item.previstas.length > 0 && <Marca emDestaque={atual} />}
        </span>
      </button>
    )
  }

  const itens = [
    ...feitas.map((item) => ({ ...item, feita: true })),
    ...previstas.map((item) => ({ ...item, feita: false })),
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
              {NOMES.map((nome) => (
                <th key={nome} scope="col" className="pb-1 text-xs font-medium text-tinta-fraca">
                  {nome}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {semanas.map((semana) => (
              <tr key={semana[0].day}>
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
            <Marca feita /> Done
          </span>
          <span className="flex items-center gap-1.5">
            <Marca /> Planned
          </span>
        </p>
      </div>

      <section aria-label={weekdayAndDate(escolhido)} aria-live="polite" className={`${FOLHA} p-4 sm:p-5`}>
        <h2 className="font-semibold">{weekdayAndDate(escolhido)}</h2>
        {itens.length === 0 ? (
          <p className="mt-1 text-sm text-tinta-fraca">No steps on this day.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {itens.map(({ id, titulo, meta, feita }) => (
              <li key={id} className="flex items-start gap-3">
                <span className="mt-2 flex">
                  <Marca feita={feita} />
                </span>
                <span className="min-w-0">
                  <span className="block break-words">{titulo}</span>
                  <span className="block break-words text-[13px] text-tinta-fraca">
                    {`${meta}, ${feita ? 'done' : 'planned'}`}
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
