import { Link } from 'react-router-dom'
import { SHEET } from '../sheet'
import { topicName } from '../../cards/catalog'
import { suggestedConcept, conceptAddress, conceptStatus } from '../../cards/paths'
import { useLanguage } from '../../language/languageContext'
import type { Card } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { Goal } from '../../goals/model'
import type { Path } from '../../cards/paths'

type Props = { path: Path; cards: Card[]; cardReviews: CardReviews; goal: Goal | undefined }

export default function PathConcepts({ path, cards, cardReviews, goal }: Props) {
  const { language, t } = useLanguage()
  const suggested = suggestedConcept(path, { cards, cardReviews, goal })

  return (
    <ol aria-label={t.review.pathTopics} className={`${SHEET} divide-y divide-apagado overflow-hidden`}>
      {path.concepts.map((concept, index) => {
        const status = conceptStatus(concept, cards, cardReviews)
        return (
          <li key={concept.id}>
            <Link
              to={conceptAddress(concept, path.id)}
              className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tinta sm:px-5"
            >
              <span className="w-5 shrink-0 text-center tabular-nums text-tinta-fraca">{index + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold leading-tight">
                  <span lang="pt-BR">{concept.theme}</span>
                </span>
                <span className="block text-sm text-tinta-fraca">{topicName(concept.topic, language)}</span>
                {concept === suggested && <span className="block text-sm font-medium">{t.review.suggestedNext}</span>}
              </span>
              {status !== 'new' && (
                <span className="shrink-0 text-sm text-tinta-fraca">{t.common.statuses[status]}</span>
              )}
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
