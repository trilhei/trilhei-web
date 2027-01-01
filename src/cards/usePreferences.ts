import { useEffect, useState } from 'react'
import { onImported } from '../backup/importEvent'
import { loadPreferences, savePreferences } from './storage'
import type { TextStorage } from '../lib/textStorage'
import type { ReviewPreferences } from './model'

export function usePreferences(storage: TextStorage) {
  const [preferences, setPreferences] = useState(() => loadPreferences(storage))

  // Sem isto, o próximo toque gravaria as de antes por cima das importadas
  useEffect(() => onImported(() => setPreferences(loadPreferences(storage))), [storage])

  function changePreferences(change: Partial<ReviewPreferences>) {
    const newItems = { ...preferences, ...change }
    setPreferences(newItems)
    savePreferences(storage, newItems)
  }

  return { preferences, changePreferences }
}
