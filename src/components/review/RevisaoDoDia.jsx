import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import PageHeader from '../PageHeader'
import { cartoesDoDia, montarSessao, serveEm } from '../../cards/sessao'
import { carregarRevisoes } from '../../cards/storage'
import { localDay } from '../../lib/dates'
import FocoDaRevisao from './FocoDaRevisao'
import SessaoDeCartoes from './SessaoDeCartoes'

function montar({ storage, cartoes, preferencias }) {
  const today = localDay(Date.now())
  const revisoes = carregarRevisoes(storage)
  const ofDay = cartoesDoDia(cartoes, { revisoes, escondidos: preferencias.escondidos, today })
  // Todo cartão funciona como flashcard. Sem esta troca, os que não servem no formato nunca sairiam da lista do dia
  const formato = ofDay.some((cartao) => serveEm(preferencias.formato, cartao)) ? preferencias.formato : 'flashcards'
  const { quantidade } = preferencias
  return { ...montarSessao({ cartoes: ofDay, revisoes, formato, quantidade, today, sorteio: Math.random }), formato }
}

export default function RevisaoDoDia({ storage, cartoes, preferencias, onMudar }) {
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
