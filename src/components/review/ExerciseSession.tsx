import { useRef, useState } from 'react'
import Button from '../Button'
import { advance, answerItem, start } from '../../cards/sessionProgress'
import { useReviews } from '../../cards/useReviews'
import { fullLine } from '../../exercises/model'
import { useLanguage } from '../../language/languageContext'
import { localDay } from '../../lib/dates'
import ExerciseQuestion from './ExerciseQuestion'
import NotSaved from './NotSaved'
import SessionEnd from './SessionEnd'
import SessionProgressBar from './SessionProgressBar'
import type { ComponentProps } from 'react'
import type { ExerciseItem } from '../../exercises/model'

type Given = Parameters<ComponentProps<typeof ExerciseQuestion>['onAnswer']>[0]

type Props = { storage: Storage; items: ExerciseItem[]; onNew: () => void; onEnd: () => void }

export default function ExerciseSession({ storage, items, onNew, onEnd }: Props) {
  const { t } = useLanguage()
  const { answerCard } = useReviews(storage)
  const [session, setSession] = useState(() => start(items))
  const [didNotSave, setDidNotSave] = useState(false)
  const answeredTurn = useRef<number | null>(null)
  const item = session.queue[0]

  function complete({ correct, ms, alreadyRead = false }: Given) {
    // Dois toques no mesmo instante contam uma vez
    if (item === undefined || answeredTurn.current === session.turn) return
    answeredTurn.current = session.turn
    const { id } = item.card
    if (!Object.hasOwn(session.firstOnes, id)) {
      const now = Date.now()
      setDidNotSave(!answerCard(id, { correct, format: 'fill-blank', today: localDay(now), now, ms }))
    }
    setSession((current) => {
      const answered = answerItem(current, correct)
      return alreadyRead ? advance(answered) : answered
    })
  }

  if (item === undefined) {
    const missed = session.missed.map((exercise) => ({
      id: exercise.id,
      question: exercise.situation,
      answer: `\`${fullLine(exercise)}\``,
      reason: exercise.explanation,
    }))
    return (
      <>
        {didNotSave && <NotSaved />}
        <SessionEnd total={session.total} missed={missed} onNew={onNew} />
      </>
    )
  }

  // Quem errou nesta sessão repete com as peças
  const repeating = Object.hasOwn(session.firstOnes, item.card.id)
  return (
    <>
      {didNotSave && <NotSaved />}
      <SessionProgressBar doneCount={session.doneCount} total={session.total} />
      <ExerciseQuestion
        key={session.turn}
        item={repeating && session.answer === null ? { ...item, withPieces: true } : item}
        answer={session.answer}
        onAnswer={complete}
        onAdvance={() => setSession(advance(session))}
      />
      <Button variant="subtle" className="w-full text-sm" onClick={onEnd}>
        {t.sessions.endSession}
      </Button>
    </>
  )
}
