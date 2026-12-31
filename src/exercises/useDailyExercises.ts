import { useEffect, useState } from 'react'
import { status } from '../cards/schedule'
import { dailyCards } from '../cards/session'
import { useSavedReviews } from '../cards/useSavedReviews'
import { loadExercises } from './catalog'
import { isExerciseId } from './model'
import type { Exercise } from './model'

export function useDailyExercises(today: string, storage: Storage = window.localStorage) {
  const saved = useSavedReviews(storage)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const hasDue = Object.entries(saved.cardReviews).some(
    ([id, record]) => isExerciseId(id) && status(record, today) === 'due',
  )

  useEffect(() => {
    if (!hasDue) return undefined
    let active = true
    loadExercises().then(
      (list) => active && setExercises(list),
      (error) => console.error('Could not count the daily exercises.', error),
    )
    return () => {
      active = false
    }
  }, [hasDue])

  return dailyCards(exercises, { ...saved, today }).length
}
