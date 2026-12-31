import { useEffect, useState } from 'react'
import { onImported } from '../backup/importEvent'
import { useOtherTab } from '../hooks/useOtherTab'
import { normalizeReviews } from './schedule'
import { loadPreferences, loadReviews } from './storage'
import type { TextStorage } from '../lib/textStorage'

const read = (storage: TextStorage) => ({
  cardReviews: loadReviews(storage),
  hidden: loadPreferences(storage).hidden,
})

// Acompanha o que outra aba grava e o que uma cópia importada traz
export function useSavedReviews(storage: Storage) {
  const [saved, setSaved] = useState(() => read(storage))

  useOtherTab(storage, 'cardReviews', (value) =>
    setSaved((current) => ({ ...current, cardReviews: normalizeReviews(value) })),
  )
  useEffect(() => onImported(() => setSaved(read(storage))), [storage])

  return saved
}
