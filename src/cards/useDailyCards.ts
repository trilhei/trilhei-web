import { useEffect, useState } from 'react'
import { onImported } from '../backup/importEvent'
import { useOtherTab } from '../hooks/useOtherTab'
import { loadReadyCards } from './catalog'
import { status } from './schedule'
import { dailyCards } from './session'
import { loadPreferences, loadReviews, withOwnCards, normalizeReviews } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { Card } from './model'

const read = (storage: TextStorage) => ({
  revisoes: loadReviews(storage),
  escondidos: loadPreferences(storage).escondidos,
})

// Cards are only downloaded when something is due, and after the task list is on the screen
export function useDailyCards(today: string, storage: Storage = window.localStorage) {
  const [data, setData] = useState(() => read(storage))
  const [cartoes, setCards] = useState<Card[]>([])
  const hasDue = Object.values(data.revisoes).some((record) => status(record, today) === 'due')

  useOtherTab(storage, 'revisoes', (value) => setData((current) => ({ ...current, revisoes: normalizeReviews(value) })))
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

  return dailyCards(cartoes, { ...data, today }).length
}
