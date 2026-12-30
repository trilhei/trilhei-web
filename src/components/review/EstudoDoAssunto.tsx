import { useState } from 'react'
import PageHeader from '../PageHeader'
import { topicName } from '../../cards/catalog'
import { priorityByLevel } from '../../cards/level'
import { buildSession } from '../../cards/session'
import { loadReviews } from '../../cards/storage'
import { missingBasics } from '../../cards/paths'
import { localDay } from '../../lib/dates'
import BasesQueFaltam from './BasesQueFaltam'
import FocoDaRevisao from './FocoDaRevisao'
import InicioDaRevisao from './InicioDaRevisao'
import SessaoDeCartoes from './SessaoDeCartoes'
import type { SessionCards } from './InicioDaRevisao'
import type { Card, ReviewPreferences } from '../../cards/model'
import type { Concept } from '../../cards/paths'
import type { CardFormat } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { SessionItem } from '../../cards/session'

type Props = {
  storage: Storage
  cartoes: Card[]
  assunto: string | null
  temaInicial?: string | null
  voltarPara: string
  preferencias: ReviewPreferences
  today: string
  enderecoDaBase: (base: Concept) => string
  onMudar: (part: Partial<ReviewPreferences>) => void
  onEsconder: () => void
}

export default function EstudoDoAssunto({
  storage,
  cartoes,
  assunto,
  temaInicial = null,
  voltarPara,
  preferencias,
  today,
  enderecoDaBase,
  onMudar,
  onEsconder,
}: Props) {
  const [tema, setTheme] = useState(temaInicial)
  const [sessao, setSessao] = useState<{ items: SessionItem[]; formato: CardFormat } | null>(null)

  function comecar(choice: SessionCards) {
    const revisoes = loadReviews(storage)
    const { items } = buildSession({
      ...choice,
      quantidade: preferencias.quantidade,
      revisoes,
      priority: preferencias.nivel === null ? priorityByLevel(cartoes, revisoes, preferencias.niveis) : () => 0,
      today: localDay(Date.now()),
      draw: Math.random,
    })
    setSessao({ items, formato: choice.formato })
  }

  const linhaDasBases = (revisoes: CardReviews) => (
    <BasesQueFaltam
      bases={assunto === null || tema === null ? [] : missingBasics({ assunto, tema }, cartoes, revisoes)}
      enderecoDaBase={enderecoDaBase}
    />
  )

  function start() {
    const revisoes = loadReviews(storage)
    return (
      <InicioDaRevisao
        cartoes={cartoes}
        revisoes={revisoes}
        bases={linhaDasBases(revisoes)}
        assunto={assunto}
        tema={tema}
        preferencias={preferencias}
        today={today}
        onMudar={onMudar}
        onMudarTema={setTheme}
        onEsconder={onEsconder}
        onComecar={comecar}
      />
    )
  }

  return (
    <>
      <PageHeader voltarPara={voltarPara}>{assunto === null ? 'All topics' : topicName(assunto)}</PageHeader>
      <FocoDaRevisao />
      {sessao === null ? (
        start()
      ) : (
        <SessaoDeCartoes
          {...sessao}
          storage={storage}
          preferencias={preferencias}
          linhaDasBases={linhaDasBases}
          onMudar={onMudar}
          onNova={() => setSessao(null)}
          onEncerrar={() => setSessao(null)}
        />
      )}
    </>
  )
}
