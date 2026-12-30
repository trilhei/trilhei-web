import { useState } from 'react'
import { mergeCards } from './model'
import { addReviews, loadCards, saveCards } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { Card } from './model'
import type { CardsFile } from './import'

export type ImportResult = 'saved' | 'dates-not-saved' | 'nothing-saved'

export function useOwnCards(storage: TextStorage) {
  const [cards, setCards] = useState(() => loadCards(storage))
  const readCards = () => loadCards(storage)
  const update = () => setCards(readCards())

  // Returns how to undo, or nothing when the deletion was not saved
  function removeCards(leaves: (card: Card) => boolean) {
    const before = readCards()
    const remaining = before.filter((card) => !leaves(card))
    if (!saveCards(storage, remaining)) return null
    update()
    return () => {
      // Joins what arrived after the deletion, instead of replacing the whole list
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
