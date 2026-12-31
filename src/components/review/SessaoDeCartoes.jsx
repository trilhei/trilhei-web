import { useRef, useState } from 'react'
import { advance, start, responderItem } from '../../cards/andamento'
import { nivelDe, segundosPorCartao } from '../../cards/sessao'
import { carregarRevisoes, registrarResposta, registrarTempoEsgotado } from '../../cards/storage'
import { localDay } from '../../lib/dates'
import CartaoDaSessao from './CartaoDaSessao'
import FimDaSessao from './FimDaSessao'

export default function SessaoDeCartoes({
  storage,
  items,
  formato,
  preferencias,
  linhaDasBases,
  onMudar,
  onNova,
  onEncerrar,
}) {
  const [sessao, setSessao] = useState(() => start(items))
  const [naoSalvou, setNaoSalvou] = useState(false)
  const vezRespondida = useRef(null)

  function complete(certo, registrar) {
    // O tempo pode acabar no mesmo instante do toque, antes de a tela mudar, e só o primeiro vale
    if (vezRespondida.current === sessao.turn) return
    vezRespondida.current = sessao.turn
    const { id } = sessao.fila[0].cartao
    if (!Object.hasOwn(sessao.primeiras, id)) setNaoSalvou(!registrar(id, Date.now()))
    setSessao((current) => {
      const respondida = responderItem(current, certo)
      // No flashcard a explicação já foi lida antes de a pessoa dizer se sabia
      return formato === 'flashcards' ? advance(respondida) : respondida
    })
  }

  const responder = (certo, ms) =>
    complete(certo, (id, now) => registrarResposta(storage, id, { certo, formato, today: localDay(now), now, ms }))

  // Para a sessão, o cartão ainda precisa ser acertado. Para a revisão, não é um erro
  const esgotar = () => complete(false, (id, now) => registrarTempoEsgotado(storage, id, localDay(now)))

  const cartao = sessao.fila[0]?.cartao
  const travou = cartao === undefined && (sessao.total - sessao.errados.length) * 2 < sessao.total

  return (
    <>
      {naoSalvou && (
        <p role="alert" className="rounded-xl bg-tomate-fundo p-3 text-sm text-tomate-escuro">
          Your last answer was not saved. Free up space in this browser before you go on.
        </p>
      )}
      {cartao === undefined ? (
        <FimDaSessao sessao={sessao} bases={travou && linhaDasBases?.(carregarRevisoes(storage))} onNova={onNova} />
      ) : (
        <CartaoDaSessao
          key={sessao.turn}
          sessao={sessao}
          formato={formato}
          seconds={preferencias.tempo ? segundosPorCartao(formato) : null}
          nivel={nivelDe(cartao, preferencias.niveis)}
          onResponder={responder}
          onTempoEsgotado={esgotar}
          onAvancar={() => setSessao(advance(sessao))}
          onMudarNivel={(nivel) => onMudar({ niveis: { ...preferencias.niveis, [cartao.id]: nivel } })}
          onEncerrar={onEncerrar}
        />
      )}
    </>
  )
}
