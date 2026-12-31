import { useMemo } from 'react'
import { loadReviews, recordAnswer, recordTimeOut } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { Answer } from './answers'

// Lê na hora do uso, porque uma resposta em outra aba muda as revisões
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
