import { useEffect, useState } from 'react'

type LoadState<T> = { value: T | null; failed: boolean }

// `load` precisa ser a mesma função entre as telas, porque uma nova busca tudo de novo
export function useLoad<T>(load: () => Promise<T>, onError: string) {
  const [{ value, failed }, setState] = useState<LoadState<T>>({ value: null, failed: false })

  useEffect(() => {
    if (value !== null || failed) return undefined
    let active = true
    load().then(
      (loaded) => active && setState({ value: loaded, failed: false }),
      (error) => {
        console.error(onError, error)
        if (active) setState({ value: null, failed: true })
      },
    )
    return () => {
      active = false
    }
  }, [value, failed, load, onError])

  return { value, failed, retry: () => setState({ value: null, failed: false }) }
}
