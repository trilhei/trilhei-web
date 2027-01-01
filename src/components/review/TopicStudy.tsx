import { useState } from 'react'
import { topicName } from '../../cards/catalog'
import { priorityByLevel } from '../../cards/level'
import { buildSession } from '../../cards/session'
import { useReviews } from '../../cards/useReviews'
import { missingBasics } from '../../cards/paths'
import { useLanguage } from '../../language/languageContext'
import { localDay } from '../../lib/dates'
import MissingBasics from './MissingBasics'
import ReviewHeader from './ReviewHeader'
import ReviewStart from './ReviewStart'
import CardSession from './CardSession'
import ExerciseStudy from './ExerciseStudy'
import type { SessionCards } from './ReviewStart'
import type { Card, ReviewPreferences, CardFormat } from '../../cards/model'
import type { Concept } from '../../cards/paths'
import type { CardReviews } from '../../cards/schedule'
import type { SessionItem } from '../../cards/session'

type Props = {
  storage: Storage
  cards: Card[]
  topic: string | null
  initialTheme?: string | null
  backTo: string
  preferences: ReviewPreferences
  today: string
  addressOfBasic: (base: Concept) => string
  onPreferencesChange: (part: Partial<ReviewPreferences>) => void
  onHide?: (() => void) | undefined
}

export default function TopicStudy({
  storage,
  cards,
  topic,
  initialTheme = null,
  backTo,
  preferences,
  today,
  addressOfBasic,
  onPreferencesChange,
  onHide,
}: Props) {
  const { language, t } = useLanguage()
  const { readReviews } = useReviews(storage)
  const heading = { title: topic === null ? t.review.allTopics : topicName(topic, language), backTo }
  const [theme, setTheme] = useState(initialTheme)
  const [filling, setFilling] = useState(false)
  const [practicing, setPracticing] = useState(false)
  const [session, setSession] = useState<{ items: SessionItem[]; format: CardFormat } | null>(null)

  function begin(choice: SessionCards) {
    const cardReviews = readReviews()
    const { items } = buildSession({
      ...choice,
      count: preferences.count,
      cardReviews,
      priority: preferences.level === null ? priorityByLevel(cards, cardReviews, preferences.levels) : () => 0,
      today: localDay(Date.now()),
      draw: Math.random,
    })
    setSession({ items, format: choice.format })
  }

  const renderBasics = (cardReviews: CardReviews) => (
    <MissingBasics
      basics={topic === null || theme === null ? [] : missingBasics({ topic, theme }, cards, cardReviews)}
      addressOfBasic={addressOfBasic}
    />
  )

  function start() {
    const cardReviews = readReviews()
    return (
      <>
        <ReviewHeader {...heading} />
        <ReviewStart
          cards={cards}
          cardReviews={cardReviews}
          basics={renderBasics(cardReviews)}
          topic={topic}
          theme={theme}
          preferences={preferences}
          today={today}
          onPreferencesChange={onPreferencesChange}
          onThemeChange={setTheme}
          filling={filling}
          onFillingChange={setFilling}
          onHide={onHide}
          onStart={begin}
          onStartExercises={() => setPracticing(true)}
        />
      </>
    )
  }

  if (practicing && topic !== null) {
    const leave = () => setPracticing(false)
    return <ExerciseStudy heading={heading} storage={storage} topic={topic} onNew={leave} onEnd={leave} />
  }
  if (session === null) return start()
  return (
    <CardSession
      {...session}
      heading={heading}
      storage={storage}
      preferences={preferences}
      renderBasics={renderBasics}
      onPreferencesChange={onPreferencesChange}
      onNew={() => setSession(null)}
      onEnd={() => setSession(null)}
    />
  )
}
