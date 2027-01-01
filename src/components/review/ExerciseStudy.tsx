import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { dailyCards } from '../../cards/session'
import { useReviews } from '../../cards/useReviews'
import { buildExercises } from '../../exercises/model'
import { useExercises } from '../../exercises/useExercises'
import { localDay } from '../../lib/dates'
import CardsLoading from './CardsLoading'
import ExerciseSession from './ExerciseSession'
import ReviewHeader from './ReviewHeader'
import type { Exercise } from '../../exercises/model'
import type { ReviewHeading } from './ReviewHeader'

type SessionProps = { heading: ReviewHeading; storage: Storage; onNew: () => void; onEnd: () => void }
type LoadedProps = SessionProps & { exercises: Exercise[]; daily: { hidden: string[] } | null }

function Loaded({ exercises, daily, storage, ...actions }: LoadedProps) {
  const { readReviews } = useReviews(storage)
  const [items] = useState(() => {
    const cardReviews = readReviews()
    const today = localDay(Date.now())
    const chosen = daily === null ? exercises : dailyCards(exercises, { cardReviews, hidden: daily.hidden, today })
    return buildExercises({ exercises: chosen, cardReviews, today, draw: Math.random })
  })

  if (items.length === 0) return <Navigate to="/review" replace />
  return <ExerciseSession storage={storage} items={items} {...actions} />
}

type Props = SessionProps & { topic: string } & { hidden?: never }
type DailyProps = SessionProps & { topic: null; hidden: string[] }

// Com um assunto, traz tudo dele. Sem assunto, só o que venceu
export default function ExerciseStudy({ topic, hidden = [], ...session }: Props | DailyProps) {
  const { exercises, failed, retry } = useExercises(topic)
  if (exercises === null) {
    return (
      <>
        <ReviewHeader {...session.heading} />
        <CardsLoading failed={failed} onRetry={retry} what="exercises" />
      </>
    )
  }
  return <Loaded {...session} exercises={exercises} daily={topic === null ? { hidden } : null} />
}
