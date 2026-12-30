import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import AppBar from '../components/AppBar'
import Title from '../components/Title'
import CardsLoading from '../components/review/CardsLoading'
import Catalog from '../components/review/Catalog'
import TopicStudy from '../components/review/TopicStudy'
import DailyReview from '../components/review/DailyReview'
import { DAILY_REVIEW, ALL_TOPICS } from '../components/review/labels'
import { loadReadyCards } from '../cards/catalog'
import { loadPreferences, loadReviews, savePreferences } from '../cards/storage'
import { conceptById, pathAddress, conceptAddress, pathOfConcept, pathById } from '../cards/paths'
import { useCards } from '../cards/useCards'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'
import type { Card, ReviewPreferences } from '../cards/model'
import type { Concept } from '../cards/paths'

const CATALOGO = '/review'

type Props = { storage?: Storage; load?: () => Promise<Card[]> }

export default function ReviewPage({ storage = window.localStorage, load = loadReadyCards }: Props) {
  const { assunto } = useParams()
  const [choice] = useSearchParams()
  const { key: visita } = useLocation()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const { cartoes, failed, retry } = useCards(load, storage)
  const [preferencias, setPreferencias] = useState(() => loadPreferences(storage))
  const { escondidos } = preferencias

  function mudarPreferencias(change: Partial<ReviewPreferences>) {
    const newItems = { ...preferencias, ...change }
    setPreferencias(newItems)
    savePreferences(storage, newItems)
  }

  function study(assunto: string, cartoes: Card[]) {
    if (assunto === DAILY_REVIEW) {
      return (
        <DailyReview
          storage={storage}
          cartoes={cartoes}
          preferencias={preferencias}
          onPreferencesChange={mudarPreferencias}
        />
      )
    }
    const todos = assunto === ALL_TOPICS
    const concept = conceptById(choice.get('concept') ?? '')
    const ofTopic = concept?.assunto === assunto ? concept : undefined
    const path = pathById(choice.get('path'))
    // Esconder organiza o catálogo. Quem chega pela trilha escolheu estudar este conceito
    const escondido = escondidos.includes(assunto)
    const liberado = !escondido || (ofTopic !== undefined && path !== undefined)
    const existe = todos || (liberado && cartoes.some((cartao) => cartao.assunto === assunto))
    // Um assunto escondido só abre por uma trilha, então a base dele leva à trilha em que está
    const addressOfBasic = (base: Concept) =>
      conceptAddress(base, (path ?? (escondidos.includes(base.assunto) ? pathOfConcept(base) : undefined))?.id)
    function esconder() {
      mudarPreferencias({ escondidos: [...escondidos, assunto] })
      navigate(CATALOGO)
    }
    if (!existe) return <Navigate to={CATALOGO} replace />
    return (
      <TopicStudy
        key={visita}
        storage={storage}
        cartoes={cartoes}
        assunto={todos ? null : assunto}
        initialTheme={ofTopic?.tema ?? null}
        backTo={path === undefined ? CATALOGO : pathAddress(path)}
        preferencias={
          escondido ? { ...preferencias, escondidos: escondidos.filter((id) => id !== assunto) } : preferencias
        }
        today={today}
        addressOfBasic={addressOfBasic}
        onPreferencesChange={mudarPreferencias}
        onHide={escondido ? undefined : esconder}
      />
    )
  }

  function catalogo() {
    return (
      <>
        <AppBar />
        <Title>Review cards</Title>
        {cartoes === null ? (
          <CardsLoading failed={failed} onRetry={retry} />
        ) : (
          <Catalog
            cartoes={cartoes}
            revisoes={loadReviews(storage)}
            escondidos={escondidos}
            today={today}
            onShow={(id) => mudarPreferencias({ escondidos: escondidos.filter((other) => other !== id) })}
          />
        )}
      </>
    )
  }

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        {assunto !== undefined && cartoes !== null ? study(assunto, cartoes) : catalogo()}
      </div>
    </div>
  )
}
