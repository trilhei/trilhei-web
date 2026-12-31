import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import CardsLoading from '../components/review/CardsLoading'
import PathConcepts from '../components/review/PathConcepts'
import FollowPath from '../components/review/FollowPath'
import { loadReadyCards } from '../cards/catalog'
import { pathById, pathName } from '../cards/paths'
import { useCards } from '../cards/useCards'
import { useReviews } from '../cards/useReviews'
import { useNow } from '../hooks/useNow'
import { useLanguage } from '../language/languageContext'
import { localDay } from '../lib/dates'
import { goalOfPath } from '../goals/taskLink'
import { useGoals } from '../goals/goalsContext'
import type { Card } from '../cards/model'
import type { CardReviews } from '../cards/schedule'
import type { Path } from '../cards/paths'

function Content({ path, cards, cardReviews }: { path: Path; cards: Card[]; cardReviews: CardReviews }) {
  const { t } = useLanguage()
  const { goals, create } = useGoals()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const [choosing, setChoosing] = useState(false)
  const goal = goalOfPath(goals, path.id)

  if (choosing && goal === undefined) {
    return (
      <FollowPath
        path={path}
        cards={cards}
        cardReviews={cardReviews}
        today={today}
        onSave={(data) => navigate(`/goals/${create(data)}`)}
        onCancel={() => setChoosing(false)}
      />
    )
  }

  return (
    <>
      <p className="px-1 text-tinta-fraca">{t.review.aboutPath}</p>
      <PathConcepts path={path} cards={cards} cardReviews={cardReviews} goal={goal} />
      {goal === undefined ? (
        <Button variant="primary" className="w-full" onClick={() => setChoosing(true)}>
          {t.review.followPath}
        </Button>
      ) : (
        <Button variant="primary" className="w-full" onClick={() => navigate(`/goals/${goal.id}`)}>
          {t.review.openGoal}
        </Button>
      )}
    </>
  )
}

type Props = { storage?: Storage; load?: () => Promise<Card[]> }

export default function PathPage({ storage = window.localStorage, load = loadReadyCards }: Props) {
  const { language } = useLanguage()
  const { pathId } = useParams()
  const { cards, failed, retry } = useCards(load, storage)
  const { readReviews } = useReviews(storage)
  const path = pathById(pathId)

  if (path === undefined) return <Navigate to="/review" replace />

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <PageHeader backTo="/review">{pathName(path, language)}</PageHeader>
        {cards === null ? (
          <CardsLoading failed={failed} onRetry={retry} />
        ) : (
          <Content path={path} cards={cards} cardReviews={readReviews()} />
        )}
      </div>
    </div>
  )
}
