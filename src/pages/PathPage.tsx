import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import CardsLoading from '../components/review/CardsLoading'
import PathConcepts from '../components/review/PathConcepts'
import FollowPath from '../components/review/FollowPath'
import { loadReadyCards } from '../cards/catalog'
import { loadReviews } from '../cards/storage'
import { pathById } from '../cards/paths'
import { useCards } from '../cards/useCards'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'
import { goalOfPath } from '../goals/taskLink'
import { useGoals } from '../goals/goalsContext'
import type { Card } from '../cards/model'
import type { CardReviews } from '../cards/schedule'
import type { Path } from '../cards/paths'

function Conteudo({ path, cartoes, revisoes }: { path: Path; cartoes: Card[]; revisoes: CardReviews }) {
  const { metas, create } = useGoals()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const [escolhendo, setEscolhendo] = useState(false)
  const goal = goalOfPath(metas, path.id)

  if (escolhendo && goal === undefined) {
    return (
      <FollowPath
        path={path}
        cartoes={cartoes}
        revisoes={revisoes}
        today={today}
        onSave={(data) => navigate(`/goals/${create(data)}`)}
        onCancel={() => setEscolhendo(false)}
      />
    )
  }

  return (
    <>
      <p className="px-1 text-tinta-fraca">Follow the order, or open any topic.</p>
      <PathConcepts path={path} cartoes={cartoes} revisoes={revisoes} goal={goal} />
      {goal === undefined ? (
        <Button variant="primary" className="w-full" onClick={() => setEscolhendo(true)}>
          Follow this path
        </Button>
      ) : (
        <Button variant="primary" className="w-full" onClick={() => navigate(`/goals/${goal.id}`)}>
          Open goal
        </Button>
      )}
    </>
  )
}

type Props = { storage?: Storage; load?: () => Promise<Card[]> }

export default function PathPage({ storage = window.localStorage, load = loadReadyCards }: Props) {
  const { trilhaId } = useParams()
  const { cartoes, failed, retry } = useCards(load, storage)
  const path = pathById(trilhaId)

  if (path === undefined) return <Navigate to="/review" replace />

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <PageHeader backTo="/review">{path.nome}</PageHeader>
        {cartoes === null ? (
          <CardsLoading failed={failed} onRetry={retry} />
        ) : (
          <Conteudo path={path} cartoes={cartoes} revisoes={loadReviews(storage)} />
        )}
      </div>
    </div>
  )
}
