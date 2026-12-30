import { useMemo } from 'react'
import { loadReviews, recordAnswer, recordTimeOut } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { Answer } from './answers'

// Reads at the moment of use, because an answer in another tab changes the reviews
export function useReviews(storage: TextStorage) {
  return useMemo(
    () => ({
      readReviews: () => loadReviews(storage),
      answerCard: (id: string, given: Answer) => recordAnswer(storage, id, given),
      runOutOfTime: (id: string, today: string) => recordTimeOut(storage, id, today),
    }),
    [storage],
  )
}
