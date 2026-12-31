import { useCallback } from 'react'
import { useLoad } from '../hooks/useLoad'
import { withOwnCards } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { Card } from './model'

export function useCards(load: () => Promise<Card[]>, storage: TextStorage) {
  const loadAll = useCallback(async () => withOwnCards(await load(), storage), [load, storage])
  const { value: cards, failed, retry } = useLoad(loadAll, 'Could not load the cards.')
  return { cards, failed, retry }
}
