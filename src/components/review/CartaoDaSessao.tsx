import { useEffect, useRef, useState } from 'react'
import { CheckIcon, XIcon } from 'lucide-react'
import Button from '../Button'
import { FOLHA } from '../folha'
import { inOrder } from '../../cards/session'
import { topicName } from '../../cards/catalog'
import { useDuration } from '../../cards/useDuration'
import { useCountdown } from '../../cards/useCountdown'
import BarraDeTempo from './BarraDeTempo'
import Explicacoes from './Explicacoes'
import TextoComCodigo from './TextoComCodigo'
import { CAMPO, NOMES_DOS_NIVEIS } from './rotulos'
import type { Card, CardFormat, CardLevel } from '../../cards/model'
import type { ReactNode } from 'react'
import type { SessionProgress } from '../../cards/sessionProgress'
import type { CardOption } from '../../cards/model'
import type { SessionItem } from '../../cards/session'

const OPCAO =
  'min-h-12 w-full break-words rounded-xl bg-fundo px-4 py-3 text-left transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

type ResultadoProps = { certo: boolean; children: ReactNode }

function Resultado({ certo, children }: ResultadoProps) {
  const Icone = certo ? CheckIcon : XIcon
  return (
    <p className={`flex items-center gap-2 font-semibold ${certo ? 'text-folha-escuro' : 'text-tomate-escuro'}`}>
      <Icone className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

type ProgressoProps = { doneCount: number; total: number }

function Progresso({ doneCount, total }: ProgressoProps) {
  return (
    <div>
      <p className="text-sm text-tinta-fraca">
        {doneCount} of {total} done
      </p>
      <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-apagado">
        <span className="block h-full bg-folha transition-all" style={{ width: `${(doneCount / total) * 100}%` }} />
      </span>
    </div>
  )
}

type RodapeDaRespostaProps = { cartao: Card; nivel: CardLevel | null; onMudarNivel: (nivel: CardLevel) => void }

function RodapeDaResposta({ cartao, nivel, onMudarNivel }: RodapeDaRespostaProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-tinta-fraca">
      {cartao.fonte && (
        <a
          href={cartao.fonte.url}
          target="_blank"
          rel="noreferrer"
          className="min-w-0 break-words underline underline-offset-2 hover:text-tinta focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
        >
          Source: <span lang="pt-BR">{cartao.fonte.titulo}</span>
        </a>
      )}
      <label className="flex items-center gap-2">
        <span className="shrink-0">Card level</span>
        <select
          value={nivel ?? ''}
          onChange={(event) => onMudarNivel(event.target.value as CardLevel)}
          className={`${CAMPO} text-tinta`}
        >
          {nivel === null && <option value="">No level</option>}
          {Object.entries(NOMES_DOS_NIVEIS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

type CartaoDaSessaoProps = {
  item: SessionItem
  sessao: SessionProgress
  formato: CardFormat
  seconds: number | null
  nivel: CardLevel | null
  onResponder: (certo: boolean, ms: number) => void
  onTempoEsgotado: () => void
  onAvancar: () => void
  onMudarNivel: (nivel: CardLevel) => void
  onEncerrar: () => void
}

export default function CartaoDaSessao({
  item: { cartao, order, shown, practice },
  sessao,
  formato,
  seconds,
  nivel,
  onResponder,
  onTempoEsgotado,
  onAvancar,
  onMudarNivel,
  onEncerrar,
}: CartaoDaSessaoProps) {
  const respondido = sessao.resposta !== null
  const [virado, setVirado] = useState(false)
  const [escolhida, setEscolhida] = useState<number | null>(null)
  const duration = useDuration()
  const msAteVirar = useRef(0)
  const pergunta = useRef<HTMLHeadingElement>(null)
  const resposta = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)

  useEffect(() => pergunta.current?.focus(), [])
  // Sem rolar: o resultado e a explicação vêm antes do botão que recebe o foco
  useEffect(() => {
    if (respondido) next.current?.focus({ preventScroll: true })
  }, [respondido])
  useEffect(() => {
    if (virado) resposta.current?.focus({ preventScroll: true })
  }, [virado])

  const flashcard = formato === 'flashcards'
  const afirmacao = formato === 'verdadeiro-falso' && shown !== null ? cartao.alternativas[shown] : undefined
  const revelado = flashcard ? virado : respondido

  const comTempo = seconds !== null
  const remaining = useCountdown({
    connected: comTempo && !revelado,
    seconds: seconds ?? 0,
    onFinish: () => (flashcard ? virar() : onTempoEsgotado()),
  })
  const acabou = comTempo && remaining === 0

  // Depois de virar, a pessoa lê a resposta, e esse tempo não conta
  function virar() {
    msAteVirar.current = duration()
    setVirado(true)
  }

  const answer = (certo: boolean) => onResponder(certo, flashcard ? msAteVirar.current : duration())

  function escolher(index: number, { certa }: CardOption) {
    setEscolhida(index)
    answer(certa)
  }

  return (
    <>
      <Progresso doneCount={sessao.doneCount} total={sessao.total} />
      <div className={`${FOLHA} space-y-4 p-4 sm:p-5`}>
        {comTempo && <BarraDeTempo remaining={remaining} seconds={seconds} />}
        <div className="space-y-2">
          <p className="text-sm text-tinta-fraca">
            {topicName(cartao.assunto)}, <span lang="pt-BR">{cartao.tema}</span>
          </p>
          <h2
            ref={pergunta}
            tabIndex={-1}
            lang="pt-BR"
            className="break-words text-lg font-semibold leading-snug outline-none"
          >
            <TextoComCodigo texto={afirmacao ? afirmacao.afirmacao : cartao.pergunta} />
          </h2>
          {flashcard && cartao.dica !== '' && (
            <p lang="pt-BR" className="break-words text-tinta-fraca">
              {cartao.dica}
            </p>
          )}
          {practice && <p className="text-sm text-tinta-fraca">Practice: the review date stays the same.</p>}
        </div>

        <div role="status" aria-label="Result" className="empty:hidden">
          {sessao.resposta !== null && (
            <Resultado certo={sessao.resposta}>
              {acabou ? 'Time is up' : sessao.resposta ? 'Correct' : 'Not quite'}
              {afirmacao && `. The answer is ${afirmacao.certa}`}
            </Resultado>
          )}
          {flashcard && virado && acabou && <p className="font-semibold">Time is up</p>}
        </div>

        {revelado && (
          <div ref={resposta} tabIndex={-1} className="space-y-4 outline-none">
            {afirmacao && (
              <p lang="pt-BR" className="break-words font-medium">
                <TextoComCodigo texto={cartao.pergunta} />
              </p>
            )}
            <Explicacoes cartao={cartao} order={formato === 'alternativas' ? order : undefined} escolhida={escolhida} />
            <RodapeDaResposta cartao={cartao} nivel={nivel} onMudarNivel={onMudarNivel} />
          </div>
        )}

        {formato === 'alternativas' && !respondido && (
          <ul className="space-y-2">
            {inOrder(cartao, order).map(({ option, index }) => (
              <li key={index}>
                <button type="button" lang="pt-BR" className={OPCAO} onClick={() => escolher(index, option)}>
                  <TextoComCodigo texto={option.texto} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {afirmacao && !respondido && (
          <div className="grid grid-cols-2 gap-2">
            <Button className="min-h-12" onClick={() => answer(afirmacao.certa)}>
              True
            </Button>
            <Button className="min-h-12" onClick={() => answer(!afirmacao.certa)}>
              False
            </Button>
          </div>
        )}
        {flashcard && !virado && (
          <Button variante="principal" className="min-h-12 w-full" onClick={virar}>
            Show answer
          </Button>
        )}
        {flashcard && virado && (
          <div className="grid grid-cols-2 gap-2">
            <Button className="min-h-12" onClick={() => answer(false)}>
              I forgot
            </Button>
            <Button variante="principal" className="min-h-12" onClick={() => answer(true)}>
              I knew it
            </Button>
          </div>
        )}
        {respondido && (
          <Button ref={next} variante="principal" className="min-h-12 w-full" onClick={onAvancar}>
            Next
          </Button>
        )}
      </div>
      <Button variante="discreto" className="w-full text-sm" onClick={onEncerrar}>
        End session
      </Button>
    </>
  )
}
