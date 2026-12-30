import { useEffect, useRef } from 'react'

export function useOtherTab(storage: Storage, key: string, onChange: (value: unknown) => void) {
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    function listen(event: StorageEvent) {
      if (event.storageArea !== storage || event.key !== key || event.newValue === null) return
      try {
        onChangeRef.current(JSON.parse(event.newValue))
      } catch {
        return
      }
    }
    window.addEventListener('storage', listen)
    return () => window.removeEventListener('storage', listen)
  }, [storage, key])
}
