import { useRef, useState } from 'react'
import { advance, start, answerItem } from '../../cards/sessionProgress'
import { levelOf, secondsPerCard } from '../../cards/session'
import { useReviews } from '../../cards/useReviews'
import { localDay } from '../../lib/dates'
import NotSaved from './NotSaved'
import ReviewHeader from './ReviewHeader'
import SessionCard from './SessionCard'
import SessionEnd from './SessionEnd'
import type { Card, CardFormat, ReviewPreferences } from '../../cards/model'
import type { ReviewHeading } from './ReviewHeader'
import type { ReadAgain } from './SessionEnd'
import type { ReactNode } from 'react'
import type { SessionItem } from '../../cards/session'
import type { CardReviews } from '../../cards/schedule'

// No verdadeiro ou falso, a pessoa relê a versão certa da frase, sem a pergunta e as alternativas do cartão
function readAgain({ id, question, type, options, answer }: Card, format: CardFormat): ReadAgain {
  const right = options.find(({ correct }) => correct)
  if (type === 'open' || right === undefined) return { id, title: question, answer, reason: '' }
  if (format === 'true-false') return { id, title: right.statement, answer: '', reason: right.reason }
  return { id, title: question, answer: right.text, reason: right.reason }
}

type Props = {
  heading: ReviewHeading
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
  heading,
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
    // O tempo pode acabar no mesmo instante do toque, antes de a tela mudar, e só o primeiro conta
    if (item === undefined || answeredTurn.current === session.turn) return
    answeredTurn.current = session.turn
    const { id } = item.card
    if (!Object.hasOwn(session.firstOnes, id)) setDidNotSave(!save(id, Date.now()))
    setSession((current) => {
      const answered = answerItem(current, correct)
      // No flashcard, a explicação foi lida antes de a pessoa dizer se sabia
      return format === 'flashcards' ? advance(answered) : answered
    })
  }

  const answer = (correct: boolean, ms: number) =>
    complete(correct, (id, now) => answerCard(id, { correct, format, today: localDay(now), now, ms }))

  // Para a sessão, o cartão ainda precisa de um acerto. Para a revisão, isto não é um erro
  const runOut = () => complete(false, (id, now) => runOutOfTime(id, localDay(now)))

  const struggled = item === undefined && (session.total - session.missed.length) * 2 < session.total

  return (
    <>
      <ReviewHeader {...heading} onEnd={item && onEnd} />
      {didNotSave && <NotSaved />}
      {item === undefined ? (
        <SessionEnd
          total={session.total}
          missed={session.missed.map((card) => readAgain(card, format))}
          basics={struggled && renderBasics?.(readReviews())}
          onNew={onNew}
        />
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
        />
      )}
    </>
  )
}
