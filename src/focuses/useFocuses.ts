import { useMemo } from 'react'
import { loadFocuses } from './storage'
import type { TextStorage } from '../lib/textStorage'

// Reads at the moment of use, because a focus can end in another tab
export function useFocuses(storage: TextStorage) {
  return useMemo(() => ({ readFocuses: () => loadFocuses(storage) }), [storage])
}
