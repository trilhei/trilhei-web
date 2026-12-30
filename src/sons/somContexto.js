import { createContext, useContext } from 'react'

export const SomContext = createContext(null)

export function useSom() {
  const context = useContext(SomContext)
  if (context === null) throw new Error('useSom precisa estar dentro de <SomProvider>')
  return context
}
