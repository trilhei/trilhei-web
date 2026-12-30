import { useEffect, useState } from 'react'
import { ouvirImportacao } from '../backup/aviso'
import { useOtherTab } from '../hooks/useOtherTab'
import { carregarProntos } from './catalogo'
import { situacao } from './revisao'
import { cartoesDoDia } from './sessao'
import { carregarPreferencias, carregarRevisoes, comOsDaPessoa, normalizarRevisoes } from './storage'

const ler = (storage) => ({
  revisoes: carregarRevisoes(storage),
  escondidos: carregarPreferencias(storage).escondidos,
})

// Os cartões só são baixados quando há algo vencido, e depois de a lista de tarefas já estar na tela
export function useCartoesDoDia(today, storage = window.localStorage) {
  const [dados, setDados] = useState(() => ler(storage))
  const [cartoes, setCartoes] = useState([])
  const temVencidos = Object.values(dados.revisoes).some((record) => situacao(record, today) === 'vencido')

  useOtherTab(storage, 'revisoes', (value) =>
    setDados((current) => ({ ...current, revisoes: normalizarRevisoes(value) })),
  )
  useEffect(() => ouvirImportacao(() => setDados(ler(storage))), [storage])

  // Depende de `dados` porque uma cópia importada também pode trazer cartões da pessoa
  useEffect(() => {
    if (!temVencidos) return undefined
    let ativo = true
    carregarProntos().then(
      (prontos) => ativo && setCartoes(comOsDaPessoa(prontos, storage)),
      (error) => console.error('Não foi possível contar os cartões do dia.', error),
    )
    return () => {
      ativo = false
    }
  }, [temVencidos, dados, storage])

  return cartoesDoDia(cartoes, { ...dados, today }).length
}
