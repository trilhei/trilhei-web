import { useEffect, useRef, useState } from 'react'
import { CheckIcon, XIcon } from 'lucide-react'
import Button from '../Button'
import { SHEET } from '../sheet'
import { inOrder } from '../../cards/session'
import { topicName } from '../../cards/catalog'
import { useDuration } from '../../cards/useDuration'
import { useCountdown } from '../../cards/useCountdown'
import TimeBar from './TimeBar'
import Explanations from './Explanations'
import TextWithCode from './TextWithCode'
import { FIELD, LEVEL_NAMES } from './labels'
import type { Card, CardFormat, CardLevel } from '../../cards/model'
import type { ReactNode } from 'react'
import type { SessionProgress } from '../../cards/sessionProgress'
import type { CardOption } from '../../cards/model'
import type { SessionItem } from '../../cards/session'

const OPTION =
  'min-h-12 w-full break-words rounded-xl bg-fundo px-4 py-3 text-left transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

type ResultProps = { certo: boolean; children: ReactNode }

function Result({ certo, children }: ResultProps) {
  const Icon = certo ? CheckIcon : XIcon
  return (
    <p className={`flex items-center gap-2 font-semibold ${certo ? 'text-folha-escuro' : 'text-tomate-escuro'}`}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

type ProgressProps = { doneCount: number; total: number }

function Progress({ doneCount, total }: ProgressProps) {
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

type AnswerFooterProps = { cartao: Card; nivel: CardLevel | null; onLevelChange: (nivel: CardLevel) => void }

function AnswerFooter({ cartao, nivel, onLevelChange }: AnswerFooterProps) {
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
          onChange={(event) => onLevelChange(event.target.value as CardLevel)}
          className={`${FIELD} text-tinta`}
        >
          {nivel === null && <option value="">No level</option>}
          {Object.entries(LEVEL_NAMES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

type SessionCardProps = {
  item: SessionItem
  session: SessionProgress
  formato: CardFormat
  seconds: number | null
  nivel: CardLevel | null
  onAnswer: (certo: boolean, ms: number) => void
  onTimeOut: () => void
  onAdvance: () => void
  onLevelChange: (nivel: CardLevel) => void
  onEnd: () => void
}

export default function SessionCard({
  item: { cartao, order, shown, practice },
  session,
  formato,
  seconds,
  nivel,
  onAnswer,
  onTimeOut,
  onAdvance,
  onLevelChange,
  onEnd,
}: SessionCardProps) {
  const answered = session.resposta !== null
  const [flipped, setFlipped] = useState(false)
  const [chosen, setChosen] = useState<number | null>(null)
  const duration = useDuration()
  const msUntilFlip = useRef(0)
  const pergunta = useRef<HTMLHeadingElement>(null)
  const resposta = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)

  useEffect(() => pergunta.current?.focus(), [])
  // Without scrolling: the result and the explanation come before the button that gets the focus
  useEffect(() => {
    if (answered) next.current?.focus({ preventScroll: true })
  }, [answered])
  useEffect(() => {
    if (flipped) resposta.current?.focus({ preventScroll: true })
  }, [flipped])

  const flashcard = formato === 'flashcards'
  const afirmacao = formato === 'verdadeiro-falso' && shown !== null ? cartao.alternativas[shown] : undefined
  const revealed = flashcard ? flipped : answered

  const withTime = seconds !== null
  const remaining = useCountdown({
    connected: withTime && !revealed,
    seconds: seconds ?? 0,
    onFinish: () => (flashcard ? flip() : onTimeOut()),
  })
  const finished = withTime && remaining === 0

  // After flipping, the person reads the answer, and that time does not count
  function flip() {
    msUntilFlip.current = duration()
    setFlipped(true)
  }

  const answer = (certo: boolean) => onAnswer(certo, flashcard ? msUntilFlip.current : duration())

  function choose(index: number, { certa }: CardOption) {
    setChosen(index)
    answer(certa)
  }

  return (
    <>
      <Progress doneCount={session.doneCount} total={session.total} />
      <div className={`${SHEET} space-y-4 p-4 sm:p-5`}>
        {withTime && <TimeBar remaining={remaining} seconds={seconds} />}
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
            <TextWithCode texto={afirmacao ? afirmacao.afirmacao : cartao.pergunta} />
          </h2>
          {flashcard && cartao.dica !== '' && (
            <p lang="pt-BR" className="break-words text-tinta-fraca">
              {cartao.dica}
            </p>
          )}
          {practice && <p className="text-sm text-tinta-fraca">Practice: the review date stays the same.</p>}
        </div>

        <div role="status" aria-label="Result" className="empty:hidden">
          {session.resposta !== null && (
            <Result certo={session.resposta}>
              {finished ? 'Time is up' : session.resposta ? 'Correct' : 'Not quite'}
              {afirmacao && `. The answer is ${afirmacao.certa}`}
            </Result>
          )}
          {flashcard && flipped && finished && <p className="font-semibold">Time is up</p>}
        </div>

        {revealed && (
          <div ref={resposta} tabIndex={-1} className="space-y-4 outline-none">
            {afirmacao && (
              <p lang="pt-BR" className="break-words font-medium">
                <TextWithCode texto={cartao.pergunta} />
              </p>
            )}
            <Explanations cartao={cartao} order={formato === 'alternativas' ? order : undefined} chosen={chosen} />
            <AnswerFooter cartao={cartao} nivel={nivel} onLevelChange={onLevelChange} />
          </div>
        )}

        {formato === 'alternativas' && !answered && (
          <ul className="space-y-2">
            {inOrder(cartao, order).map(({ option, index }) => (
              <li key={index}>
                <button type="button" lang="pt-BR" className={OPTION} onClick={() => choose(index, option)}>
                  <TextWithCode texto={option.texto} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {afirmacao && !answered && (
          <div className="grid grid-cols-2 gap-2">
            <Button className="min-h-12" onClick={() => answer(afirmacao.certa)}>
              True
            </Button>
            <Button className="min-h-12" onClick={() => answer(!afirmacao.certa)}>
              False
            </Button>
          </div>
        )}
        {flashcard && !flipped && (
          <Button variant="primary" className="min-h-12 w-full" onClick={flip}>
            Show answer
          </Button>
        )}
        {flashcard && flipped && (
          <div className="grid grid-cols-2 gap-2">
            <Button className="min-h-12" onClick={() => answer(false)}>
              I forgot
            </Button>
            <Button variant="primary" className="min-h-12" onClick={() => answer(true)}>
              I knew it
            </Button>
          </div>
        )}
        {answered && (
          <Button ref={next} variant="primary" className="min-h-12 w-full" onClick={onAdvance}>
            Next
          </Button>
        )}
      </div>
      <Button variant="subtle" className="w-full text-sm" onClick={onEnd}>
        End session
      </Button>
    </>
  )
}
