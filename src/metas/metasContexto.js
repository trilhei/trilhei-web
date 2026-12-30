import { createContext, useContext } from 'react'

export const MetasContext = createContext(null)

export function useMetas() {
  const context = useContext(MetasContext)
  if (context === null) {
    throw new Error('useMetas precisa estar dentro de <MetasProvider>')
  }
  return context
}
