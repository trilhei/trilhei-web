import { useState } from 'react'
import PageHeader from '../PageHeader'
import { topicName } from '../../cards/catalog'
import { priorityByLevel } from '../../cards/level'
import { buildSession } from '../../cards/session'
import { loadReviews } from '../../cards/storage'
import { missingBasics } from '../../cards/paths'
import { localDay } from '../../lib/dates'
import BasesQueFaltam from './BasesQueFaltam'
import FocoDaRevisao from './FocoDaRevisao'
import InicioDaRevisao from './InicioDaRevisao'
import SessaoDeCartoes from './SessaoDeCartoes'

export default function EstudoDoAssunto({
  storage,
  cartoes,
  assunto,
  temaInicial = null,
  voltarPara,
  preferencias,
  today,
  enderecoDaBase,
  onMudar,
  onEsconder,
}) {
  const [tema, setTheme] = useState(temaInicial)
  const [sessao, setSessao] = useState(null)

  function comecar(choice) {
    const revisoes = loadReviews(storage)
    const { items } = buildSession({
      ...choice,
      quantidade: preferencias.quantidade,
      revisoes,
      priority: preferencias.nivel === null ? priorityByLevel(cartoes, revisoes, preferencias.niveis) : undefined,
      today: localDay(Date.now()),
      draw: Math.random,
    })
    setSessao({ items, formato: choice.formato })
  }

  const linhaDasBases = (revisoes) => (
    <BasesQueFaltam bases={missingBasics({ assunto, tema }, cartoes, revisoes)} enderecoDaBase={enderecoDaBase} />
  )

  function start() {
    const revisoes = loadReviews(storage)
    return (
      <InicioDaRevisao
        cartoes={cartoes}
        revisoes={revisoes}
        bases={linhaDasBases(revisoes)}
        assunto={assunto}
        tema={tema}
        preferencias={preferencias}
        today={today}
        onMudar={onMudar}
        onMudarTema={setTheme}
        onEsconder={onEsconder}
        onComecar={comecar}
      />
    )
  }

  return (
    <>
      <PageHeader voltarPara={voltarPara}>{assunto === null ? 'All topics' : topicName(assunto)}</PageHeader>
      <FocoDaRevisao />
      {sessao === null ? (
        start()
      ) : (
        <SessaoDeCartoes
          {...sessao}
          storage={storage}
          preferencias={preferencias}
          linhaDasBases={linhaDasBases}
          onMudar={onMudar}
          onNova={() => setSessao(null)}
          onEncerrar={() => setSessao(null)}
        />
      )}
    </>
  )
}
