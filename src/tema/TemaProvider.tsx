import { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { useOtherTab } from '../hooks/useOtherTab'
import { applyTheme, loadTheme, normalizeTheme, saveTheme } from '../theme/theme'
import { TemaContext } from './temaContexto'
import type { ProviderProps } from '../tasks/TasksContext'
import type { ThemeId } from '../theme/theme'

export function TemaProvider({ storage = window.localStorage, children }: ProviderProps) {
  const [tema, setTema] = useState(() => loadTheme(storage))

  const mudarTema = useCallback(
    (newItem: ThemeId) => {
      setTema(newItem)
      saveTheme(storage, newItem)
    },
    [storage],
  )

  useOtherTab(storage, 'tema', (value) => setTema(normalizeTheme(value)))
  useLayoutEffect(() => applyTheme(tema), [tema])

  const value = useMemo(() => ({ tema, mudarTema }), [tema, mudarTema])
  return <TemaContext.Provider value={value}>{children}</TemaContext.Provider>
}
