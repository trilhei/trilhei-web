import { useCallback, useEffect, useRef } from 'react'

// Diz há quantos milissegundos o cartão está à vista. A conta para enquanto o app está fora da tela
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
