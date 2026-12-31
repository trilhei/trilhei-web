import { useEffect, useState } from 'react'
import { withOwnCards } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { Card } from './model'

type CardsState = { cards: Card[] | null; failed: boolean }

const LOADING: CardsState = { cards: null, failed: false }

export function useCards(load: () => Promise<Card[]>, storage: TextStorage) {
  const [state, setState] = useState<CardsState>(LOADING)
  const { cards, failed } = state

  useEffect(() => {
    if (cards !== null || failed) return undefined
    let active = true
    load().then(
      (list) => active && setState({ cards: withOwnCards(list, storage), failed: false }),
      (error) => {
        console.error('Could not load the cards.', error)
        if (active) setState({ cards: null, failed: true })
      },
    )
    return () => {
      active = false
    }
  }, [cards, failed, load, storage])

  return { cards, failed, retry: () => setState(LOADING) }
}
