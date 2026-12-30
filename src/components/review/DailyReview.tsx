import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import PageHeader from '../PageHeader'
import { dailyCards, buildSession, fitsFormat } from '../../cards/session'
import { useReviews } from '../../cards/useReviews'
import { localDay } from '../../lib/dates'
import ReviewFocus from './ReviewFocus'
import CardSession from './CardSession'
import type { Card, ReviewPreferences } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'

type BuildProps = { cardReviews: CardReviews; cards: Card[]; preferences: ReviewPreferences }

function build({ cardReviews, cards, preferences }: BuildProps) {
  const today = localDay(Date.now())
  const ofDay = dailyCards(cards, { cardReviews, hidden: preferences.hidden, today })
  // Every card works as a flashcard. Without this change, the ones that do not fit the format would never leave the daily list
  const format = ofDay.some((card) => fitsFormat(preferences.format, card)) ? preferences.format : 'flashcards'
  const { count } = preferences
  return { ...buildSession({ cards: ofDay, cardReviews, format, count, today, draw: Math.random }), format }
}

type DailyReviewProps = {
  storage: Storage
  cards: Card[]
  preferences: ReviewPreferences
  onPreferencesChange: (part: Partial<ReviewPreferences>) => void
}

export default function DailyReview({ storage, cards, preferences, onPreferencesChange }: DailyReviewProps) {
  const navigate = useNavigate()
  const { readReviews } = useReviews(storage)
  const [{ items, format, number }, setSession] = useState(() => ({
    ...build({ cardReviews: readReviews(), cards, preferences }),
    number: 0,
  }))

  function follow() {
    setSession({ ...build({ cardReviews: readReviews(), cards, preferences }), number: number + 1 })
  }

  if (items.length === 0) return <Navigate to="/review" replace />
  return (
    <>
      <PageHeader>Review for today</PageHeader>
      <ReviewFocus />
      <CardSession
        key={number}
        storage={storage}
        items={items}
        format={format}
        preferences={preferences}
        onPreferencesChange={onPreferencesChange}
        onNew={follow}
        onEnd={() => navigate('/')}
      />
    </>
  )
}
