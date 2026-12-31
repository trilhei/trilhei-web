import { useRef, useState } from 'react'
import { advance, start, answerItem } from '../../cards/sessionProgress'
import { levelOf, secondsPerCard } from '../../cards/session'
import { loadReviews, recordAnswer, recordTimeOut } from '../../cards/storage'
import { localDay } from '../../lib/dates'
import SessionCard from './SessionCard'
import SessionEnd from './SessionEnd'
import type { CardFormat, ReviewPreferences } from '../../cards/model'
import type { ReactNode } from 'react'
import type { SessionItem } from '../../cards/session'
import type { CardReviews } from '../../cards/schedule'

type Props = {
  storage: Storage
  items: SessionItem[]
  formato: CardFormat
  preferencias: ReviewPreferences
  renderBasics?: (revisoes: CardReviews) => ReactNode
  onPreferencesChange: (part: Partial<ReviewPreferences>) => void
  onNew: () => void
  onEnd: () => void
}

export default function CardSession({
  storage,
  items,
  formato,
  preferencias,
  renderBasics,
  onPreferencesChange,
  onNew,
  onEnd,
}: Props) {
  const [session, setSession] = useState(() => start(items))
  const [didNotSave, setDidNotSave] = useState(false)
  const item = session.queue[0]
  const answeredTurn = useRef<number | null>(null)

  function complete(certo: boolean, save: (id: string, now: number) => boolean) {
    // Time can run out at the same instant as the tap, before the screen changes, and only the first one counts
    if (item === undefined || answeredTurn.current === session.turn) return
    answeredTurn.current = session.turn
    const { id } = item.cartao
    if (!Object.hasOwn(session.firstOnes, id)) setDidNotSave(!save(id, Date.now()))
    setSession((current) => {
      const answered = answerItem(current, certo)
      // On a flashcard the explanation was read before the person said if they knew it
      return formato === 'flashcards' ? advance(answered) : answered
    })
  }

  const answer = (certo: boolean, ms: number) =>
    complete(certo, (id, now) => recordAnswer(storage, id, { certo, formato, today: localDay(now), now, ms }))

  // For the session, the card still has to be answered right. For the review, it is not a mistake
  const runOut = () => complete(false, (id, now) => recordTimeOut(storage, id, localDay(now)))

  const struggled = item === undefined && (session.total - session.missed.length) * 2 < session.total

  return (
    <>
      {didNotSave && (
        <p role="alert" className="rounded-xl bg-tomate-fundo p-3 text-sm text-tomate-escuro">
          Your last answer was not saved. Free up space in this browser before you go on.
        </p>
      )}
      {item === undefined ? (
        <SessionEnd session={session} basics={struggled && renderBasics?.(loadReviews(storage))} onNew={onNew} />
      ) : (
        <SessionCard
          key={session.turn}
          item={item}
          session={session}
          formato={formato}
          seconds={preferencias.tempo ? secondsPerCard(formato) : null}
          nivel={levelOf(item.cartao, preferencias.niveis)}
          onAnswer={answer}
          onTimeOut={runOut}
          onAdvance={() => setSession(advance(session))}
          onLevelChange={(nivel) =>
            onPreferencesChange({ niveis: { ...preferencias.niveis, [item.cartao.id]: nivel } })
          }
          onEnd={onEnd}
        />
      )}
    </>
  )
}
