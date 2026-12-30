import { useEffect, useState } from 'react'
import { comOsDaPessoa } from './storage'

const CARREGANDO = { cartoes: null, falhou: false }

export function useCartoes(carregar, storage) {
  const [state, setEstado] = useState(CARREGANDO)
  const { cartoes, falhou } = state

  useEffect(() => {
    if (cartoes !== null || falhou) return undefined
    let ativo = true
    carregar().then(
      (list) => ativo && setEstado({ cartoes: comOsDaPessoa(list, storage), falhou: false }),
      (error) => {
        console.error('Não foi possível carregar os cartões.', error)
        if (ativo) setEstado({ cartoes: null, falhou: true })
      },
    )
    return () => {
      ativo = false
    }
  }, [cartoes, falhou, carregar, storage])

  return { cartoes, falhou, tentarDeNovo: () => setEstado(CARREGANDO) }
}
