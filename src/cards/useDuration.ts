import { useCallback, useEffect, useRef } from 'react'

// Tells for how many milliseconds the card has been in view. The count pauses while the app is off screen
export function useDuration() {
  const measure = useRef<{ total: number; since: number | null }>({ total: 0, since: null })

  const read = useCallback(() => {
    const { total, since } = measure.current
    return since === null ? total : total + performance.now() - since
  }, [])

  useEffect(() => {
    const onChange = () => {
      measure.current = { total: read(), since: document.hidden ? null : performance.now() }
    }
    measure.current = { total: 0, since: document.hidden ? null : performance.now() }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [read])

  return read
}
