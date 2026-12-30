import { Link } from 'react-router-dom'
import { topicName } from '../../cards/catalog'
import { progressBy } from '../../cards/progress'
import { yearIfDifferent, monthAndDay } from '../../lib/dates'
import type { Card } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { ThemeProgress } from '../../cards/progress'

const NOME =
  'min-h-10 min-w-10 break-words text-left font-medium underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

function numeros({ forToday, proxima, accuracy }: ThemeProgress, today: string) {
  return [
    forToday > 0 && `${forToday} for today`,
    proxima !== null && `next ${monthAndDay(proxima)}${yearIfDifferent(proxima, today)}`,
    accuracy !== null && `${Math.round(accuracy * 100)}% right`,
  ].filter(Boolean)
}

function etapas({ newItems, learning, settling, mastered }: ThemeProgress) {
  return [
    newItems > 0 && `${newItems} new`,
    learning > 0 && `${learning} learning`,
    settling > 0 && `${settling} getting solid`,
    mastered > 0 && `${mastered} mastered`,
  ].filter(Boolean)
}

type ProgressoProps = {
  cartoes: Card[]
  revisoes: CardReviews
  porAssunto: boolean
  today: string
  onEscolherTema: (tema: string) => void
}

export default function Progresso({ cartoes, revisoes, porAssunto, today, onEscolherTema }: ProgressoProps) {
  const items = progressBy(porAssunto ? 'assunto' : 'tema', cartoes, revisoes, today)
  const comecados = items.filter(({ accuracy }) => accuracy !== null)
  if (comecados.length === 0) return null

  return (
    <details className="text-sm">
      <summary className="min-h-10 cursor-pointer rounded-xl py-2 font-medium text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
        Your progress
      </summary>
      <ul aria-label="Your progress" className="divide-y divide-apagado">
        {(porAssunto ? comecados : items).map((item, index) => (
          <li key={item.nome} className="py-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              {porAssunto ? (
                <Link to={`/review/${encodeURIComponent(item.nome)}`} className={`${NOME} flex items-center`}>
                  {topicName(item.nome)}
                </Link>
              ) : (
                <button type="button" lang="pt-BR" className={NOME} onClick={() => onEscolherTema(item.nome)}>
                  {item.nome}
                </button>
              )}
              {index === 0 && item.forToday > 0 && <span className="font-medium text-tomate-escuro">Review first</span>}
            </div>
            {item.accuracy !== null && <p>{numeros(item, today).join(', ')}</p>}
            <p className="text-tinta-fraca">{etapas(item).join(', ')}</p>
          </li>
        ))}
      </ul>
    </details>
  )
}
