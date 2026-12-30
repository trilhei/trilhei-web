import { Link } from 'react-router-dom'
import { LibraryIcon, NotebookPenIcon, RouteIcon } from 'lucide-react'
import Button from '../Button'
import { FOLHA } from '../folha'
import { TOPICS, topicName } from '../../cards/catalog'
import { status } from '../../cards/schedule'
import { PATHS, pathAddress } from '../../cards/paths'
import { ICONES_DOS_ASSUNTOS } from './icones'
import { TODOS_OS_ASSUNTOS, contarCartoes } from './rotulos'
import type { Card } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'

const BLOCO = `${FOLHA} flex transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta`

type ContagemProps = { cartoes: Card[]; revisoes: CardReviews; today: string }

function Contagem({ cartoes, revisoes, today }: ContagemProps) {
  const forToday = cartoes.filter(({ id }) => status(revisoes[id], today) === 'due').length
  return (
    <>
      <span className="block text-sm text-tinta-fraca">{contarCartoes(cartoes.length)}</span>
      {forToday > 0 && <span className="block text-sm font-medium text-tomate-escuro">{forToday} to review</span>}
    </>
  )
}

type CatalogoProps = {
  cartoes: Card[]
  revisoes: CardReviews
  escondidos: string[]
  today: string
  onMostrar: (id: string) => void
}

export default function Catalogo({ cartoes, revisoes, escondidos, today, onMostrar }: CatalogoProps) {
  const visiveis = cartoes.filter(({ assunto }) => !escondidos.includes(assunto))
  const ids = new Set([...TOPICS.map(({ id }) => id), ...visiveis.map(({ assunto }) => assunto)])
  const blocos = [...ids]
    .map((id) => ({
      id,
      nome: topicName(id),
      Icone: ICONES_DOS_ASSUNTOS[id] ?? NotebookPenIcon,
      doAssunto: visiveis.filter(({ assunto }) => assunto === id),
    }))
    .filter(({ doAssunto }) => doAssunto.length > 0)

  return (
    <div className="space-y-3">
      <Link to={`/review/${TODOS_OS_ASSUNTOS}`} className={`${BLOCO} items-center gap-3 p-4`}>
        <LibraryIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
        <span>
          <span className="block font-semibold">All topics</span>
          <Contagem cartoes={visiveis} revisoes={revisoes} today={today} />
        </span>
      </Link>
      {PATHS.map((path) => (
        <Link key={path.id} to={pathAddress(path)} className={`${BLOCO} items-center gap-3 p-4`}>
          <RouteIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>
            <span className="block font-semibold">{path.nome}</span>
            <span className="block text-sm text-tinta-fraca">A path with {path.conceitos.length} topics</span>
          </span>
        </Link>
      ))}
      <ul aria-label="Topics" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {blocos.map(({ id, nome, Icone, doAssunto }) => (
          <li key={id}>
            <Link
              to={`/review/${encodeURIComponent(id)}`}
              className={`${BLOCO} h-full min-h-32 flex-col justify-between gap-3 p-4`}
            >
              <Icone className="h-6 w-6" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block break-words font-semibold leading-tight">{nome}</span>
                <Contagem cartoes={doAssunto} revisoes={revisoes} today={today} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        to="/cards"
        className="flex min-h-10 w-fit items-center rounded-xl px-1 text-sm font-medium text-tinta-fraca transition-colors hover:text-tinta focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
      >
        Your cards
      </Link>
      {escondidos.length > 0 && (
        <details className="text-sm">
          <summary className="flex min-h-10 cursor-pointer items-center rounded-xl px-1 text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
            Hidden topics
          </summary>
          <ul>
            {escondidos.map((id) => (
              <li key={id} className="flex items-center justify-between gap-3 px-1">
                {topicName(id)}
                <Button
                  variante="discreto"
                  aria-label={`Show ${topicName(id)}`}
                  className="hover:bg-apagado"
                  onClick={() => onMostrar(id)}
                >
                  Show
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
