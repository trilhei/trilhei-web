import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import PageHeader from '../PageHeader'
import { dailyCards, buildSession, fitsFormat } from '../../cards/session'
import { loadReviews } from '../../cards/storage'
import { localDay } from '../../lib/dates'
import ReviewFocus from './ReviewFocus'
import CardSession from './CardSession'
import type { Card, ReviewPreferences } from '../../cards/model'

type BuildProps = { storage: Storage; cartoes: Card[]; preferencias: ReviewPreferences }

function build({ storage, cartoes, preferencias }: BuildProps) {
  const today = localDay(Date.now())
  const revisoes = loadReviews(storage)
  const ofDay = dailyCards(cartoes, { revisoes, escondidos: preferencias.escondidos, today })
  // Every card works as a flashcard. Without this change, the ones that do not fit the format would never leave the daily list
  const formato = ofDay.some((cartao) => fitsFormat(preferencias.formato, cartao)) ? preferencias.formato : 'flashcards'
  const { quantidade } = preferencias
  return { ...buildSession({ cartoes: ofDay, revisoes, formato, quantidade, today, draw: Math.random }), formato }
}

type DailyReviewProps = {
  storage: Storage
  cartoes: Card[]
  preferencias: ReviewPreferences
  onPreferencesChange: (part: Partial<ReviewPreferences>) => void
}

export default function DailyReview({ storage, cartoes, preferencias, onPreferencesChange }: DailyReviewProps) {
  const navigate = useNavigate()
  const [{ items, formato, number }, setSession] = useState(() => ({
    ...build({ storage, cartoes, preferencias }),
    number: 0,
  }))

  function follow() {
    setSession({ ...build({ storage, cartoes, preferencias }), number: number + 1 })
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
        formato={formato}
        preferencias={preferencias}
        onPreferencesChange={onPreferencesChange}
        onNew={follow}
        onEnd={() => navigate('/')}
      />
    </>
  )
}
