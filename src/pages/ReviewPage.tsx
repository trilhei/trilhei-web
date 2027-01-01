import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import AppBar from '../components/AppBar'
import Title from '../components/Title'
import CardsLoading from '../components/review/CardsLoading'
import Catalog from '../components/review/Catalog'
import TopicStudy from '../components/review/TopicStudy'
import DailyReview from '../components/review/DailyReview'
import DailyBlanks from '../components/review/DailyBlanks'
import { DAILY_BLANKS, DAILY_REVIEW, ALL_TOPICS } from '../components/review/labels'
import { appTopicId, loadReadyCards } from '../cards/catalog'
import { conceptById, pathAddress, conceptAddress, pathOfConcept, pathById } from '../cards/paths'
import { useCards } from '../cards/useCards'
import { usePreferences } from '../cards/usePreferences'
import { useReviews } from '../cards/useReviews'
import { useNow } from '../hooks/useNow'
import { useLanguage } from '../language/languageContext'
import { localDay } from '../lib/dates'
import type { Card } from '../cards/model'
import type { Concept } from '../cards/paths'

const CATALOG = '/review'

type Props = { storage?: Storage; load?: () => Promise<Card[]> }

export default function ReviewPage({ storage = window.localStorage, load = loadReadyCards }: Props) {
  const { t } = useLanguage()
  const { topic: inAddress } = useParams()
  const topic = inAddress && (appTopicId(inAddress) ?? inAddress)
  const [choice] = useSearchParams()
  const { key: visit } = useLocation()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const { cards, failed, retry } = useCards(load, storage)
  const { preferences, changePreferences } = usePreferences(storage)
  const { readReviews } = useReviews(storage)
  const { hidden } = preferences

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
    // Esconder arruma o catálogo. Quem vem de uma trilha escolheu estudar este conceito
    const isHidden = hidden.includes(topic)
    const available = !isHidden || (ofTopic !== undefined && path !== undefined)
    const exists = everyTopic || (available && cards.some((card) => card.topic === topic))
    // Um assunto escondido só abre por uma trilha, então a base dele leva à trilha em que ela está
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
        <Title>{t.review.title}</Title>
        {cards === null ? (
          <CardsLoading failed={failed} onRetry={retry} />
        ) : (
          <Catalog
            cards={cards}
            cardReviews={readReviews()}
            hidden={hidden}
            today={today}
            onShow={(id) => changePreferences({ hidden: hidden.filter((other) => other !== id) })}
          />
        )}
      </>
    )
  }

  function content() {
    if (topic === DAILY_BLANKS) return <DailyBlanks storage={storage} hidden={hidden} />
    return topic !== undefined && cards !== null ? study(topic, cards) : catalog()
  }

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">{content()}</div>
    </div>
  )
}
