import { useMemo } from 'react'
import { loadFocuses } from './storage'
import type { TextStorage } from '../lib/textStorage'

// Lê na hora do uso, porque um foco pode terminar em outra aba
export function useFocuses(storage: TextStorage) {
  return useMemo(() => ({ readFocuses: () => loadFocuses(storage) }), [storage])
}
