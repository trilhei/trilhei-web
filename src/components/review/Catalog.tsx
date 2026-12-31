import { Link } from 'react-router-dom'
import { LibraryIcon, NotebookPenIcon, RouteIcon } from 'lucide-react'
import Button from '../Button'
import { SHEET } from '../sheet'
import { TOPICS, topicName } from '../../cards/catalog'
import { status } from '../../cards/schedule'
import { PATHS, pathAddress, pathName } from '../../cards/paths'
import { useLanguage } from '../../language/languageContext'
import { TOPIC_ICONS } from './icons'
import { ALL_TOPICS } from './labels'
import type { Card } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'

const BLOCK = `${SHEET} flex transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta`

type CardCountProps = { cards: Card[]; cardReviews: CardReviews; today: string }

function CardCount({ cards, cardReviews, today }: CardCountProps) {
  const { t } = useLanguage()
  const forToday = cards.filter(({ id }) => status(cardReviews[id], today) === 'due').length
  return (
    <>
      <span className="block text-sm text-tinta-fraca">{t.common.cards(cards.length)}</span>
      {forToday > 0 && (
        <span className="block text-sm font-medium text-tomate-escuro">{t.review.toReview(forToday)}</span>
      )}
    </>
  )
}

type CatalogProps = {
  cards: Card[]
  cardReviews: CardReviews
  hidden: string[]
  today: string
  onShow: (id: string) => void
}

export default function Catalog({ cards, cardReviews, hidden, today, onShow }: CatalogProps) {
  const { language, t } = useLanguage()
  const visible = cards.filter(({ topic }) => !hidden.includes(topic))
  const ids = new Set([...TOPICS.map(({ id }) => id), ...visible.map(({ topic }) => topic)])
  const blocks = [...ids]
    .map((id) => ({
      id,
      name: topicName(id, language),
      Icon: TOPIC_ICONS[id] ?? NotebookPenIcon,
      ofTopic: visible.filter(({ topic }) => topic === id),
    }))
    .filter(({ ofTopic }) => ofTopic.length > 0)

  return (
    <div className="space-y-3">
      <Link to={`/review/${ALL_TOPICS}`} className={`${BLOCK} items-center gap-3 p-4`}>
        <LibraryIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
        <span>
          <span className="block font-semibold">{t.review.allTopics}</span>
          <CardCount cards={visible} cardReviews={cardReviews} today={today} />
        </span>
      </Link>
      {PATHS.map((path) => (
        <Link key={path.id} to={pathAddress(path)} className={`${BLOCK} items-center gap-3 p-4`}>
          <RouteIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>
            <span className="block font-semibold">{pathName(path, language)}</span>
            <span className="block text-sm text-tinta-fraca">{t.review.topicsInPath(path.concepts.length)}</span>
          </span>
        </Link>
      ))}
      <ul aria-label={t.review.topics} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {blocks.map(({ id, name, Icon, ofTopic }) => (
          <li key={id}>
            <Link
              to={`/review/${encodeURIComponent(id)}`}
              className={`${BLOCK} h-full min-h-32 flex-col justify-between gap-3 p-4`}
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block break-words text-sm font-semibold leading-tight min-[360px]:text-base">
                  {name}
                </span>
                <CardCount cards={ofTopic} cardReviews={cardReviews} today={today} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        to="/cards"
        className="flex min-h-10 w-fit items-center rounded-xl px-1 text-sm font-medium text-tinta-fraca transition-colors hover:text-tinta focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
      >
        {t.common.yourCards}
      </Link>
      {hidden.length > 0 && (
        <details className="text-sm">
          <summary className="flex min-h-10 cursor-pointer items-center rounded-xl px-1 text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
            {t.review.hiddenTopics}
          </summary>
          <ul>
            {hidden.map((id) => (
              <li key={id} className="flex items-center justify-between gap-3 px-1">
                {topicName(id, language)}
                <Button
                  variant="subtle"
                  aria-label={t.review.showTopic(topicName(id, language))}
                  className="hover:bg-apagado"
                  onClick={() => onShow(id)}
                >
                  {t.review.show}
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
