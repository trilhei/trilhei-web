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

type ResultProps = { correct: boolean; children: ReactNode }

function Result({ correct, children }: ResultProps) {
  const Icon = correct ? CheckIcon : XIcon
  return (
    <p className={`flex items-center gap-2 font-semibold ${correct ? 'text-folha-escuro' : 'text-tomate-escuro'}`}>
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

type AnswerFooterProps = { card: Card; level: CardLevel | null; onLevelChange: (level: CardLevel) => void }

function AnswerFooter({ card, level, onLevelChange }: AnswerFooterProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-tinta-fraca">
      {card.source && (
        <a
          href={card.source.url}
          target="_blank"
          rel="noreferrer"
          className="min-w-0 break-words underline underline-offset-2 hover:text-tinta focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
        >
          Source: <span lang="pt-BR">{card.source.title}</span>
        </a>
      )}
      <label className="flex items-center gap-2">
        <span className="shrink-0">Card level</span>
        <select
          value={level ?? ''}
          onChange={(event) => onLevelChange(event.target.value as CardLevel)}
          className={`${FIELD} text-tinta`}
        >
          {level === null && <option value="">No level</option>}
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
  format: CardFormat
  seconds: number | null
  level: CardLevel | null
  onAnswer: (correct: boolean, ms: number) => void
  onTimeOut: () => void
  onAdvance: () => void
  onLevelChange: (level: CardLevel) => void
  onEnd: () => void
}

export default function SessionCard({
  item: { card, order, shown, practice },
  session,
  format,
  seconds,
  level,
  onAnswer,
  onTimeOut,
  onAdvance,
  onLevelChange,
  onEnd,
}: SessionCardProps) {
  const answered = session.answer !== null
  const [flipped, setFlipped] = useState(false)
  const [chosen, setChosen] = useState<number | null>(null)
  const duration = useDuration()
  const msUntilFlip = useRef(0)
  const question = useRef<HTMLHeadingElement>(null)
  const answerArea = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)

  useEffect(() => question.current?.focus(), [])
  // Without scrolling: the result and the explanation come before the button that gets the focus
  useEffect(() => {
    if (answered) next.current?.focus({ preventScroll: true })
  }, [answered])
  useEffect(() => {
    if (flipped) answerArea.current?.focus({ preventScroll: true })
  }, [flipped])

  const flashcard = format === 'flashcards'
  const statement = format === 'true-false' && shown !== null ? card.options[shown] : undefined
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

  const answer = (correct: boolean) => onAnswer(correct, flashcard ? msUntilFlip.current : duration())

  function choose(index: number, { correct }: CardOption) {
    setChosen(index)
    answer(correct)
  }

  return (
    <>
      <Progress doneCount={session.doneCount} total={session.total} />
      <div className={`${SHEET} space-y-4 p-4 sm:p-5`}>
        {withTime && <TimeBar remaining={remaining} seconds={seconds} />}
        <div className="space-y-2">
          <p className="text-sm text-tinta-fraca">
            {topicName(card.topic)}, <span lang="pt-BR">{card.theme}</span>
          </p>
          <h2
            ref={question}
            tabIndex={-1}
            lang="pt-BR"
            className="break-words text-lg font-semibold leading-snug outline-none"
          >
            <TextWithCode text={statement ? statement.statement : card.question} />
          </h2>
          {flashcard && card.hint !== '' && (
            <p lang="pt-BR" className="break-words text-tinta-fraca">
              {card.hint}
            </p>
          )}
          {practice && <p className="text-sm text-tinta-fraca">Practice: the review date stays the same.</p>}
        </div>

        <div role="status" aria-label="Result" className="empty:hidden">
          {session.answer !== null && (
            <Result correct={session.answer}>
              {finished ? 'Time is up' : session.answer ? 'Correct' : 'Not quite'}
              {statement && `. The answer is ${statement.correct}`}
            </Result>
          )}
          {flashcard && flipped && finished && <p className="font-semibold">Time is up</p>}
        </div>

        {revealed && (
          <div ref={answerArea} tabIndex={-1} className="space-y-4 outline-none">
            {statement && (
              <p lang="pt-BR" className="break-words font-medium">
                <TextWithCode text={card.question} />
              </p>
            )}
            <Explanations card={card} order={format === 'multiple-choice' ? order : undefined} chosen={chosen} />
            <AnswerFooter card={card} level={level} onLevelChange={onLevelChange} />
          </div>
        )}

        {format === 'multiple-choice' && !answered && (
          <ul className="space-y-2">
            {inOrder(card, order).map(({ option, index }) => (
              <li key={index}>
                <button type="button" lang="pt-BR" className={OPTION} onClick={() => choose(index, option)}>
                  <TextWithCode text={option.text} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {statement && !answered && (
          <div className="grid grid-cols-2 gap-2">
            <Button className="min-h-12" onClick={() => answer(statement.correct)}>
              True
            </Button>
            <Button className="min-h-12" onClick={() => answer(!statement.correct)}>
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
