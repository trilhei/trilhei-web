import { useRef, useState } from 'react'
import { advance, start, answerItem } from '../../cards/sessionProgress'
import { levelOf, secondsPerCard } from '../../cards/session'
import { useReviews } from '../../cards/useReviews'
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
  format: CardFormat
  preferences: ReviewPreferences
  renderBasics?: (cardReviews: CardReviews) => ReactNode
  onPreferencesChange: (part: Partial<ReviewPreferences>) => void
  onNew: () => void
  onEnd: () => void
}

export default function CardSession({
  storage,
  items,
  format,
  preferences,
  renderBasics,
  onPreferencesChange,
  onNew,
  onEnd,
}: Props) {
  const { readReviews, answerCard, runOutOfTime } = useReviews(storage)
  const [session, setSession] = useState(() => start(items))
  const [didNotSave, setDidNotSave] = useState(false)
  const item = session.queue[0]
  const answeredTurn = useRef<number | null>(null)

  function complete(correct: boolean, save: (id: string, now: number) => boolean) {
    // Time can run out at the same instant as the tap, before the screen changes, and only the first one counts
    if (item === undefined || answeredTurn.current === session.turn) return
    answeredTurn.current = session.turn
    const { id } = item.card
    if (!Object.hasOwn(session.firstOnes, id)) setDidNotSave(!save(id, Date.now()))
    setSession((current) => {
      const answered = answerItem(current, correct)
      // On a flashcard the explanation was read before the person said if they knew it
      return format === 'flashcards' ? advance(answered) : answered
    })
  }

  const answer = (correct: boolean, ms: number) =>
    complete(correct, (id, now) => answerCard(id, { correct, format, today: localDay(now), now, ms }))

  // For the session, the card still has to be answered right. For the review, it is not a mistake
  const runOut = () => complete(false, (id, now) => runOutOfTime(id, localDay(now)))

  const struggled = item === undefined && (session.total - session.missed.length) * 2 < session.total

  return (
    <>
      {didNotSave && (
        <p role="alert" className="rounded-xl bg-tomate-fundo p-3 text-sm text-tomate-escuro">
          Your last answer was not saved. Free up space in this browser before you go on.
        </p>
      )}
      {item === undefined ? (
        <SessionEnd session={session} basics={struggled && renderBasics?.(readReviews())} onNew={onNew} />
      ) : (
        <SessionCard
          key={session.turn}
          item={item}
          session={session}
          format={format}
          seconds={preferences.timed ? secondsPerCard(format) : null}
          level={levelOf(item.card, preferences.levels)}
          onAnswer={answer}
          onTimeOut={runOut}
          onAdvance={() => setSession(advance(session))}
          onLevelChange={(level) => onPreferencesChange({ levels: { ...preferences.levels, [item.card.id]: level } })}
          onEnd={onEnd}
        />
      )}
    </>
  )
}
