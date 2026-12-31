import { Link } from 'react-router-dom'
import { topicName } from '../../cards/catalog'
import { progressBy } from '../../cards/progress'
import { useLanguage } from '../../language/languageContext'
import { yearIfDifferent, monthAndDay } from '../../lib/dates'
import type { Card } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { ThemeProgress } from '../../cards/progress'
import type { Texts } from '../../language/en'

const NAME =
  'min-h-10 min-w-10 break-words text-left font-medium underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

type Language = { t: Texts; locale: string }

function numbers({ forToday, dueDate, accuracy }: ThemeProgress, today: string, { t, locale }: Language) {
  return [
    forToday > 0 && t.review.forToday(forToday),
    dueDate !== null && t.review.next(monthAndDay(dueDate, locale) + yearIfDifferent(dueDate, today, locale)),
    accuracy !== null && t.review.accuracy(Math.round(accuracy * 100)),
  ].filter(Boolean)
}

function steps({ newItems, learning, settling, mastered }: ThemeProgress, t: Texts) {
  return [
    newItems > 0 && t.review.newItems(newItems),
    learning > 0 && t.review.learning(learning),
    settling > 0 && t.review.settling(settling),
    mastered > 0 && t.review.mastered(mastered),
  ].filter(Boolean)
}

type ProgressProps = {
  cards: Card[]
  cardReviews: CardReviews
  byTopic: boolean
  today: string
  onChooseTheme: (theme: string) => void
}

export default function Progress({ cards, cardReviews, byTopic, today, onChooseTheme }: ProgressProps) {
  const { language, t, locale } = useLanguage()
  const items = progressBy(byTopic ? 'topic' : 'theme', cards, cardReviews, today)
  const started = items.filter(({ accuracy }) => accuracy !== null)
  if (started.length === 0) return null

  return (
    <details className="text-sm">
      <summary className="min-h-10 cursor-pointer rounded-xl py-2 font-medium text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
        {t.review.yourProgress}
      </summary>
      <ul aria-label={t.review.yourProgress} className="divide-y divide-apagado">
        {(byTopic ? started : items).map((item, index) => (
          <li key={item.name} className="py-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              {byTopic ? (
                <Link to={`/review/${encodeURIComponent(item.name)}`} className={`${NAME} flex items-center`}>
                  {topicName(item.name, language)}
                </Link>
              ) : (
                <button type="button" lang="pt-BR" className={NAME} onClick={() => onChooseTheme(item.name)}>
                  {item.name}
                </button>
              )}
              {index === 0 && item.forToday > 0 && (
                <span className="font-medium text-tomate-escuro">{t.review.reviewFirst}</span>
              )}
            </div>
            {item.accuracy !== null && <p>{numbers(item, today, { t, locale }).join(', ')}</p>}
            <p className="text-tinta-fraca">{steps(item, t).join(', ')}</p>
          </li>
        ))}
      </ul>
    </details>
  )
}
