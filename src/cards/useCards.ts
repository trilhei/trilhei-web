import { useEffect, useState } from 'react'
import { withOwnCards } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { Card } from './model'

type CardsState = { cartoes: Card[] | null; failed: boolean }

const LOADING: CardsState = { cartoes: null, failed: false }

export function useCards(load: () => Promise<Card[]>, storage: TextStorage) {
  const [state, setState] = useState<CardsState>(LOADING)
  const { cartoes, failed } = state

  useEffect(() => {
    if (cartoes !== null || failed) return undefined
    let active = true
    load().then(
      (list) => active && setState({ cartoes: withOwnCards(list, storage), failed: false }),
      (error) => {
        console.error('Could not load the cards.', error)
        if (active) setState({ cartoes: null, failed: true })
      },
    )
    return () => {
      active = false
    }
  }, [cartoes, failed, load, storage])

  return { cartoes, failed, retry: () => setState(LOADING) }
}
