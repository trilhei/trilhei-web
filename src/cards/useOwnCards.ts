import { useState } from 'react'
import { withAppTopic } from './catalog'
import { mergeCards } from './model'
import { addReviews, loadCards, saveCards } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { Card } from './model'
import type { CardsFile } from './import'

export type ImportResult = 'saved' | 'dates-not-saved' | 'nothing-saved'

export function useOwnCards(storage: TextStorage) {
  const [cards, setCards] = useState(() => loadCards(storage).map(withAppTopic))
  const readCards = () => loadCards(storage)
  const update = () => setCards(readCards().map(withAppTopic))

  // Devolve como desfazer, ou nada quando a exclusão não foi gravada
  function removeCards(leaves: (card: Card) => boolean) {
    const before = readCards()
    const remaining = before.filter((card) => !leaves(withAppTopic(card)))
    if (!saveCards(storage, remaining)) return null
    update()
    return () => {
      // Junta o que chegou depois da exclusão, em vez de trocar a lista inteira
      saveCards(storage, mergeCards(before, readCards()))
      update()
    }
  }

  function importFile({ cards: newItems, cardReviews }: Pick<CardsFile, 'cards' | 'cardReviews'>): ImportResult {
    if (!saveCards(storage, mergeCards(readCards(), newItems))) return 'nothing-saved'
    const withDates = addReviews(storage, cardReviews)
    update()
    return withDates ? 'saved' : 'dates-not-saved'
  }

  return { cards, readCards, removeCards, importFile }
}
