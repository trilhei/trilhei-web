import { useEffect, useRef, useState } from 'react'
import { CheckIcon, XIcon } from 'lucide-react'
import Button from '../Button'
import { FOLHA } from '../folha'
import { nomeDoAssunto } from '../../cards/catalogo'
import { useDuracao } from '../../cards/useDuracao'
import { useTempo } from '../../cards/useTempo'
import BarraDeTempo from './BarraDeTempo'
import Explicacoes from './Explicacoes'
import TextoComCodigo from './TextoComCodigo'
import { CAMPO, NOMES_DOS_NIVEIS } from './rotulos'

const OPCAO =
  'min-h-12 w-full break-words rounded-xl bg-fundo px-4 py-3 text-left transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

function Resultado({ certo, children }) {
  const Icone = certo ? CheckIcon : XIcon
  return (
    <p className={`flex items-center gap-2 font-semibold ${certo ? 'text-folha-escuro' : 'text-tomate-escuro'}`}>
      <Icone className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

function Progresso({ doneCount, total }) {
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

function RodapeDaResposta({ cartao, nivel, onMudarNivel }) {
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
          onChange={(event) => onMudarNivel(event.target.value)}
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

export default function CartaoDaSessao({
  sessao,
  formato,
  seconds,
  nivel,
  onResponder,
  onTempoEsgotado,
  onAvancar,
  onMudarNivel,
  onEncerrar,
}) {
  const { cartao, ordem, mostrada, treino } = sessao.fila[0]
  const respondido = sessao.resposta !== null
  const [virado, setVirado] = useState(false)
  const [escolhida, setEscolhida] = useState(null)
  const duration = useDuracao()
  const msAteVirar = useRef(0)
  const pergunta = useRef(null)
  const resposta = useRef(null)
  const next = useRef(null)

  useEffect(() => pergunta.current.focus(), [])
  // Sem rolar: o resultado e a explicação vêm antes do botão que recebe o foco
  useEffect(() => {
    if (respondido) next.current?.focus({ preventScroll: true })
  }, [respondido])
  useEffect(() => {
    if (virado) resposta.current.focus({ preventScroll: true })
  }, [virado])

  const flashcard = formato === 'flashcards'
  const afirmacao = formato === 'verdadeiro-falso' ? cartao.alternativas[mostrada] : null
  const revelado = flashcard ? virado : respondido

  const comTempo = seconds !== null
  const remaining = useTempo({
    ligado: comTempo && !revelado,
    seconds: seconds ?? 0,
    aoAcabar: () => (flashcard ? virar() : onTempoEsgotado()),
  })
  const acabou = comTempo && remaining === 0

  // Depois de virar, a pessoa lê a resposta, e esse tempo não conta
  function virar() {
    msAteVirar.current = duration()
    setVirado(true)
  }

  const responder = (certo) => onResponder(certo, flashcard ? msAteVirar.current : duration())

  function escolher(index) {
    setEscolhida(index)
    responder(cartao.alternativas[index].certa)
  }

  return (
    <>
      <Progresso doneCount={sessao.doneCount} total={sessao.total} />
      <div className={`${FOLHA} space-y-4 p-4 sm:p-5`}>
        {comTempo && <BarraDeTempo remaining={remaining} seconds={seconds} />}
        <div className="space-y-2">
          <p className="text-sm text-tinta-fraca">
            {nomeDoAssunto(cartao.assunto)}, <span lang="pt-BR">{cartao.tema}</span>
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
          {treino && <p className="text-sm text-tinta-fraca">Practice: the review date stays the same.</p>}
        </div>

        <div role="status" aria-label="Result" className="empty:hidden">
          {respondido && (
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
            <Explicacoes cartao={cartao} ordem={formato === 'alternativas' ? ordem : undefined} escolhida={escolhida} />
            <RodapeDaResposta cartao={cartao} nivel={nivel} onMudarNivel={onMudarNivel} />
          </div>
        )}

        {formato === 'alternativas' && !respondido && (
          <ul className="space-y-2">
            {ordem.map((index) => (
              <li key={index}>
                <button type="button" lang="pt-BR" className={OPCAO} onClick={() => escolher(index)}>
                  <TextoComCodigo texto={cartao.alternativas[index].texto} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {afirmacao && !respondido && (
          <div className="grid grid-cols-2 gap-2">
            <Button className="min-h-12" onClick={() => responder(afirmacao.certa)}>
              True
            </Button>
            <Button className="min-h-12" onClick={() => responder(!afirmacao.certa)}>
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
            <Button className="min-h-12" onClick={() => responder(false)}>
              I forgot
            </Button>
            <Button variante="principal" className="min-h-12" onClick={() => responder(true)}>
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
