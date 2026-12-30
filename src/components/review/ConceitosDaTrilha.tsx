import { Link } from 'react-router-dom'
import { FOLHA } from '../folha'
import { topicName } from '../../cards/catalog'
import { suggestedConcept, conceptAddress, conceptStatus } from '../../cards/paths'
import { NOMES_DAS_SITUACOES } from './rotulos'
import type { Card } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { Goal } from '../../goals/model'
import type { Path } from '../../cards/paths'

type Props = { path: Path; cartoes: Card[]; revisoes: CardReviews; goal: Goal | undefined }

export default function ConceitosDaTrilha({ path, cartoes, revisoes, goal }: Props) {
  const sugerido = suggestedConcept(path, { cartoes, revisoes, goal })

  return (
    <ol aria-label="Topics in this path" className={`${FOLHA} divide-y divide-apagado overflow-hidden`}>
      {path.conceitos.map((concept, index) => {
        const status = NOMES_DAS_SITUACOES[conceptStatus(concept, cartoes, revisoes)]
        return (
          <li key={concept.id}>
            <Link
              to={conceptAddress(concept, path.id)}
              className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tinta sm:px-5"
            >
              <span className="w-5 shrink-0 text-center tabular-nums text-tinta-fraca">{index + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold leading-tight">
                  <span lang="pt-BR">{concept.tema}</span>
                </span>
                <span className="block text-sm text-tinta-fraca">{topicName(concept.assunto)}</span>
                {concept === sugerido && <span className="block text-sm font-medium">Suggested next</span>}
              </span>
              {status && <span className="shrink-0 text-sm text-tinta-fraca">{status}</span>}
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
