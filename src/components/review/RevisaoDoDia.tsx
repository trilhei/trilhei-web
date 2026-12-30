import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import PageHeader from '../PageHeader'
import { dailyCards, buildSession, fitsFormat } from '../../cards/session'
import { loadReviews } from '../../cards/storage'
import { localDay } from '../../lib/dates'
import FocoDaRevisao from './FocoDaRevisao'
import SessaoDeCartoes from './SessaoDeCartoes'
import type { Card, ReviewPreferences } from '../../cards/model'

type montarProps = { storage: Storage; cartoes: Card[]; preferencias: ReviewPreferences }

function montar({ storage, cartoes, preferencias }: montarProps) {
  const today = localDay(Date.now())
  const revisoes = loadReviews(storage)
  const ofDay = dailyCards(cartoes, { revisoes, escondidos: preferencias.escondidos, today })
  // Todo cartão funciona como flashcard. Sem esta troca, os que não servem no formato nunca sairiam da lista do dia
  const formato = ofDay.some((cartao) => fitsFormat(preferencias.formato, cartao)) ? preferencias.formato : 'flashcards'
  const { quantidade } = preferencias
  return { ...buildSession({ cartoes: ofDay, revisoes, formato, quantidade, today, draw: Math.random }), formato }
}

type RevisaoDoDiaProps = {
  storage: Storage
  cartoes: Card[]
  preferencias: ReviewPreferences
  onMudar: (part: Partial<ReviewPreferences>) => void
}

export default function RevisaoDoDia({ storage, cartoes, preferencias, onMudar }: RevisaoDoDiaProps) {
  const navigate = useNavigate()
  const [{ items, formato, numero }, setSessao] = useState(() => ({
    ...montar({ storage, cartoes, preferencias }),
    numero: 0,
  }))

  function seguir() {
    setSessao({ ...montar({ storage, cartoes, preferencias }), numero: numero + 1 })
  }

  if (items.length === 0) return <Navigate to="/review" replace />
  return (
    <>
      <PageHeader>Review for today</PageHeader>
      <FocoDaRevisao />
      <SessaoDeCartoes
        key={numero}
        storage={storage}
        items={items}
        formato={formato}
        preferencias={preferencias}
        onMudar={onMudar}
        onNova={seguir}
        onEncerrar={() => navigate('/')}
      />
    </>
  )
}
