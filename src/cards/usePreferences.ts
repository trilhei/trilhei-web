import { useState } from 'react'
import { loadPreferences, savePreferences } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { ReviewPreferences } from './model'

export function usePreferences(storage: TextStorage) {
  const [preferences, setPreferences] = useState(() => loadPreferences(storage))

  function changePreferences(change: Partial<ReviewPreferences>) {
    const newItems = { ...preferences, ...change }
    setPreferences(newItems)
    savePreferences(storage, newItems)
  }

  return { preferences, changePreferences }
}
