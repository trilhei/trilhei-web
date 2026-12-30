import { useRef, useState } from 'react'
import { advance, start, answerItem } from '../../cards/sessionProgress'
import { levelOf, secondsPerCard } from '../../cards/session'
import { loadReviews, recordAnswer, recordTimeOut } from '../../cards/storage'
import { localDay } from '../../lib/dates'
import CartaoDaSessao from './CartaoDaSessao'
import FimDaSessao from './FimDaSessao'
import type { CardFormat, ReviewPreferences } from '../../cards/model'
import type { ReactNode } from 'react'
import type { SessionItem } from '../../cards/session'
import type { CardReviews } from '../../cards/schedule'

type Props = {
  storage: Storage
  items: SessionItem[]
  formato: CardFormat
  preferencias: ReviewPreferences
  linhaDasBases?: (revisoes: CardReviews) => ReactNode
  onMudar: (part: Partial<ReviewPreferences>) => void
  onNova: () => void
  onEncerrar: () => void
}

export default function SessaoDeCartoes({
  storage,
  items,
  formato,
  preferencias,
  linhaDasBases,
  onMudar,
  onNova,
  onEncerrar,
}: Props) {
  const [sessao, setSessao] = useState(() => start(items))
  const [naoSalvou, setNaoSalvou] = useState(false)
  const item = sessao.queue[0]
  const vezRespondida = useRef<number | null>(null)

  function complete(certo: boolean, registrar: (id: string, now: number) => boolean) {
    // O tempo pode acabar no mesmo instante do toque, antes de a tela mudar, e só o primeiro vale
    if (item === undefined || vezRespondida.current === sessao.turn) return
    vezRespondida.current = sessao.turn
    const { id } = item.cartao
    if (!Object.hasOwn(sessao.firstOnes, id)) setNaoSalvou(!registrar(id, Date.now()))
    setSessao((current) => {
      const respondida = answerItem(current, certo)
      // No flashcard a explicação já foi lida antes de a pessoa dizer se sabia
      return formato === 'flashcards' ? advance(respondida) : respondida
    })
  }

  const answer = (certo: boolean, ms: number) =>
    complete(certo, (id, now) => recordAnswer(storage, id, { certo, formato, today: localDay(now), now, ms }))

  // Para a sessão, o cartão ainda precisa ser acertado. Para a revisão, não é um erro
  const esgotar = () => complete(false, (id, now) => recordTimeOut(storage, id, localDay(now)))

  const travou = item === undefined && (sessao.total - sessao.missed.length) * 2 < sessao.total

  return (
    <>
      {naoSalvou && (
        <p role="alert" className="rounded-xl bg-tomate-fundo p-3 text-sm text-tomate-escuro">
          Your last answer was not saved. Free up space in this browser before you go on.
        </p>
      )}
      {item === undefined ? (
        <FimDaSessao sessao={sessao} bases={travou && linhaDasBases?.(loadReviews(storage))} onNova={onNova} />
      ) : (
        <CartaoDaSessao
          key={sessao.turn}
          item={item}
          sessao={sessao}
          formato={formato}
          seconds={preferencias.tempo ? secondsPerCard(formato) : null}
          nivel={levelOf(item.cartao, preferencias.niveis)}
          onResponder={answer}
          onTempoEsgotado={esgotar}
          onAvancar={() => setSessao(advance(sessao))}
          onMudarNivel={(nivel) => onMudar({ niveis: { ...preferencias.niveis, [item.cartao.id]: nivel } })}
          onEncerrar={onEncerrar}
        />
      )}
    </>
  )
}
