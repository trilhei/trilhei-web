import { useEffect, useState } from 'react'
import { onImported } from '../backup/importEvent'
import { useOtherTab } from '../hooks/useOtherTab'
import { loadReadyCards } from './catalog'
import { normalizeReviews, status } from './schedule'
import { dailyCards } from './session'
import { loadPreferences, loadReviews, withOwnCards } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { Card } from './model'

const read = (storage: TextStorage) => ({
  cardReviews: loadReviews(storage),
  hidden: loadPreferences(storage).hidden,
})

// Cards are only downloaded when something is due, and after the task list is on the screen
export function useDailyCards(today: string, storage: Storage = window.localStorage) {
  const [data, setData] = useState(() => read(storage))
  const [cards, setCards] = useState<Card[]>([])
  const hasDue = Object.values(data.cardReviews).some((record) => status(record, today) === 'due')

  useOtherTab(storage, 'cardReviews', (value) =>
    setData((current) => ({ ...current, cardReviews: normalizeReviews(value) })),
  )
  useEffect(() => onImported(() => setData(read(storage))), [storage])

  // Depends on `data` because an imported backup can also bring the person's cards
  useEffect(() => {
    if (!hasDue) return undefined
    let active = true
    loadReadyCards().then(
      (readyCards) => active && setCards(withOwnCards(readyCards, storage)),
      (error) => console.error('Could not count the daily cards.', error),
    )
    return () => {
      active = false
    }
  }, [hasDue, data, storage])

  return dailyCards(cards, { ...data, today }).length
}
