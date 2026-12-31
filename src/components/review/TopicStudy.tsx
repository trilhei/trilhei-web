import { useState } from 'react'
import PageHeader from '../PageHeader'
import { topicName } from '../../cards/catalog'
import { priorityByLevel } from '../../cards/level'
import { buildSession } from '../../cards/session'
import { loadReviews } from '../../cards/storage'
import { missingBasics } from '../../cards/paths'
import { localDay } from '../../lib/dates'
import MissingBasics from './MissingBasics'
import ReviewFocus from './ReviewFocus'
import ReviewStart from './ReviewStart'
import CardSession from './CardSession'
import type { SessionCards } from './ReviewStart'
import type { Card, ReviewPreferences } from '../../cards/model'
import type { Concept } from '../../cards/paths'
import type { CardFormat } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { SessionItem } from '../../cards/session'

type Props = {
  storage: Storage
  cartoes: Card[]
  assunto: string | null
  initialTheme?: string | null
  backTo: string
  preferencias: ReviewPreferences
  today: string
  addressOfBasic: (base: Concept) => string
  onPreferencesChange: (part: Partial<ReviewPreferences>) => void
  onHide?: (() => void) | undefined
}

export default function TopicStudy({
  storage,
  cartoes,
  assunto,
  initialTheme = null,
  backTo,
  preferencias,
  today,
  addressOfBasic,
  onPreferencesChange,
  onHide,
}: Props) {
  const [tema, setTheme] = useState(initialTheme)
  const [session, setSession] = useState<{ items: SessionItem[]; formato: CardFormat } | null>(null)

  function begin(choice: SessionCards) {
    const revisoes = loadReviews(storage)
    const { items } = buildSession({
      ...choice,
      quantidade: preferencias.quantidade,
      revisoes,
      priority: preferencias.nivel === null ? priorityByLevel(cartoes, revisoes, preferencias.niveis) : () => 0,
      today: localDay(Date.now()),
      draw: Math.random,
    })
    setSession({ items, formato: choice.formato })
  }

  const renderBasics = (revisoes: CardReviews) => (
    <MissingBasics
      basics={assunto === null || tema === null ? [] : missingBasics({ assunto, tema }, cartoes, revisoes)}
      addressOfBasic={addressOfBasic}
    />
  )

  function start() {
    const revisoes = loadReviews(storage)
    return (
      <ReviewStart
        cartoes={cartoes}
        revisoes={revisoes}
        basics={renderBasics(revisoes)}
        assunto={assunto}
        tema={tema}
        preferencias={preferencias}
        today={today}
        onPreferencesChange={onPreferencesChange}
        onThemeChange={setTheme}
        onHide={onHide}
        onStart={begin}
      />
    )
  }

  return (
    <>
      <PageHeader backTo={backTo}>{assunto === null ? 'All topics' : topicName(assunto)}</PageHeader>
      <ReviewFocus />
      {session === null ? (
        start()
      ) : (
        <CardSession
          {...session}
          storage={storage}
          preferencias={preferencias}
          renderBasics={renderBasics}
          onPreferencesChange={onPreferencesChange}
          onNew={() => setSession(null)}
          onEnd={() => setSession(null)}
        />
      )}
    </>
  )
}
