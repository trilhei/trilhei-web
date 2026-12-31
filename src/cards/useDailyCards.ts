import { useEffect, useState } from 'react'
import { loadReadyCards } from './catalog'
import { status } from './schedule'
import { dailyCards } from './session'
import { withOwnCards } from './storage'
import { useSavedReviews } from './useSavedReviews'
import type { Card } from './model'

// Os cartões só são baixados quando algo venceu, e depois de a lista de tarefas estar na tela
export function useDailyCards(today: string, storage: Storage = window.localStorage) {
  const saved = useSavedReviews(storage)
  const [cards, setCards] = useState<Card[]>([])
  const hasDue = Object.values(saved.cardReviews).some((record) => status(record, today) === 'due')

  // Depende de `saved` porque uma cópia importada também pode trazer os cartões da pessoa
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
  }, [hasDue, saved, storage])

  return dailyCards(cards, { ...saved, today }).length
}
