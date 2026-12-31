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

const CATALOG = '/review'

type Props = { storage?: Storage; load?: () => Promise<Card[]> }

export default function ReviewPage({ storage = window.localStorage, load = loadReadyCards }: Props) {
  const { assunto } = useParams()
  const [choice] = useSearchParams()
  const { key: visit } = useLocation()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const { cartoes, failed, retry } = useCards(load, storage)
  const [preferencias, setPreferences] = useState(() => loadPreferences(storage))
  const { escondidos } = preferencias

  function changePreferences(change: Partial<ReviewPreferences>) {
    const newItems = { ...preferencias, ...change }
    setPreferences(newItems)
    savePreferences(storage, newItems)
  }

  function study(assunto: string, cartoes: Card[]) {
    if (assunto === DAILY_REVIEW) {
      return (
        <DailyReview
          storage={storage}
          cartoes={cartoes}
          preferencias={preferencias}
          onPreferencesChange={changePreferences}
        />
      )
    }
    const everyTopic = assunto === ALL_TOPICS
    const concept = conceptById(choice.get('concept') ?? '')
    const ofTopic = concept?.assunto === assunto ? concept : undefined
    const path = pathById(choice.get('path'))
    // Hiding tidies the catalog. Whoever comes from a path chose to study this concept
    const isHidden = escondidos.includes(assunto)
    const available = !isHidden || (ofTopic !== undefined && path !== undefined)
    const exists = everyTopic || (available && cartoes.some((cartao) => cartao.assunto === assunto))
    // A hidden topic only opens through a path, so its basics lead to the path they are in
    const addressOfBasic = (base: Concept) =>
      conceptAddress(base, (path ?? (escondidos.includes(base.assunto) ? pathOfConcept(base) : undefined))?.id)
    function hide() {
      changePreferences({ escondidos: [...escondidos, assunto] })
      navigate(CATALOG)
    }
    if (!exists) return <Navigate to={CATALOG} replace />
    return (
      <TopicStudy
        key={visit}
        storage={storage}
        cartoes={cartoes}
        assunto={everyTopic ? null : assunto}
        initialTheme={ofTopic?.tema ?? null}
        backTo={path === undefined ? CATALOG : pathAddress(path)}
        preferencias={
          isHidden ? { ...preferencias, escondidos: escondidos.filter((id) => id !== assunto) } : preferencias
        }
        today={today}
        addressOfBasic={addressOfBasic}
        onPreferencesChange={changePreferences}
        onHide={isHidden ? undefined : hide}
      />
    )
  }

  function catalog() {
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
            onShow={(id) => changePreferences({ escondidos: escondidos.filter((other) => other !== id) })}
          />
        )}
      </>
    )
  }

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        {assunto !== undefined && cartoes !== null ? study(assunto, cartoes) : catalog()}
      </div>
    </div>
  )
}
