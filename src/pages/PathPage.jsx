import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import CargaDosCartoes from '../components/review/CargaDosCartoes'
import ConceitosDaTrilha from '../components/review/ConceitosDaTrilha'
import SeguirTrilha from '../components/review/SeguirTrilha'
import { loadReadyCards } from '../cards/catalog'
import { loadReviews } from '../cards/storage'
import { pathById } from '../cards/paths'
import { useCards } from '../cards/useCards'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'
import { goalOfPath } from '../goals/taskLink'
import { useGoals } from '../goals/goalsContext'

function Conteudo({ path, cartoes, revisoes }) {
  const { metas, create } = useGoals()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const [escolhendo, setEscolhendo] = useState(false)
  const goal = goalOfPath(metas, path.id)

  if (escolhendo && goal === undefined) {
    return (
      <SeguirTrilha
        path={path}
        cartoes={cartoes}
        revisoes={revisoes}
        today={today}
        onSalvar={(data) => navigate(`/goals/${create(data)}`)}
        onCancelar={() => setEscolhendo(false)}
      />
    )
  }

  return (
    <>
      <p className="px-1 text-tinta-fraca">Follow the order, or open any topic.</p>
      <ConceitosDaTrilha path={path} cartoes={cartoes} revisoes={revisoes} goal={goal} />
      {goal === undefined ? (
        <Button variante="principal" className="w-full" onClick={() => setEscolhendo(true)}>
          Follow this path
        </Button>
      ) : (
        <Button variante="principal" className="w-full" onClick={() => navigate(`/goals/${goal.id}`)}>
          Open goal
        </Button>
      )}
    </>
  )
}

export default function PathPage({ storage = window.localStorage, load = loadReadyCards }) {
  const { trilhaId } = useParams()
  const { cartoes, failed, retry } = useCards(load, storage)
  const path = pathById(trilhaId)

  if (path === undefined) return <Navigate to="/review" replace />

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <PageHeader voltarPara="/review">{path.nome}</PageHeader>
        {cartoes === null ? (
          <CargaDosCartoes failed={failed} onTentarDeNovo={retry} />
        ) : (
          <Conteudo path={path} cartoes={cartoes} revisoes={loadReviews(storage)} />
        )}
      </div>
    </div>
  )
}
