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
  const { topic } = useParams()
  const [choice] = useSearchParams()
  const { key: visit } = useLocation()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const { cards, failed, retry } = useCards(load, storage)
  const [preferences, setPreferences] = useState(() => loadPreferences(storage))
  const { hidden } = preferences

  function changePreferences(change: Partial<ReviewPreferences>) {
    const newItems = { ...preferences, ...change }
    setPreferences(newItems)
    savePreferences(storage, newItems)
  }

  function study(topic: string, cards: Card[]) {
    if (topic === DAILY_REVIEW) {
      return (
        <DailyReview
          storage={storage}
          cards={cards}
          preferences={preferences}
          onPreferencesChange={changePreferences}
        />
      )
    }
    const everyTopic = topic === ALL_TOPICS
    const concept = conceptById(choice.get('concept') ?? '')
    const ofTopic = concept?.topic === topic ? concept : undefined
    const path = pathById(choice.get('path'))
    // Hiding tidies the catalog. Whoever comes from a path chose to study this concept
    const isHidden = hidden.includes(topic)
    const available = !isHidden || (ofTopic !== undefined && path !== undefined)
    const exists = everyTopic || (available && cards.some((card) => card.topic === topic))
    // A hidden topic only opens through a path, so its basics lead to the path they are in
    const addressOfBasic = (base: Concept) =>
      conceptAddress(base, (path ?? (hidden.includes(base.topic) ? pathOfConcept(base) : undefined))?.id)
    function hide() {
      changePreferences({ hidden: [...hidden, topic] })
      navigate(CATALOG)
    }
    if (!exists) return <Navigate to={CATALOG} replace />
    return (
      <TopicStudy
        key={visit}
        storage={storage}
        cards={cards}
        topic={everyTopic ? null : topic}
        initialTheme={ofTopic?.theme ?? null}
        backTo={path === undefined ? CATALOG : pathAddress(path)}
        preferences={isHidden ? { ...preferences, hidden: hidden.filter((id) => id !== topic) } : preferences}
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
        {cards === null ? (
          <CardsLoading failed={failed} onRetry={retry} />
        ) : (
          <Catalog
            cards={cards}
            cardReviews={loadReviews(storage)}
            hidden={hidden}
            today={today}
            onShow={(id) => changePreferences({ hidden: hidden.filter((other) => other !== id) })}
          />
        )}
      </>
    )
  }

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        {topic !== undefined && cards !== null ? study(topic, cards) : catalog()}
      </div>
    </div>
  )
}
