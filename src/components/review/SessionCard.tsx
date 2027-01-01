import { useEffect, useRef, useState } from 'react'
import Button from '../Button'
import { SHEET } from '../sheet'
import { inOrder } from '../../cards/session'
import { topicName } from '../../cards/catalog'
import { questionAbout } from '../../cards/question'
import { useDuration } from '../../cards/useDuration'
import { useCountdown } from '../../cards/useCountdown'
import { useLanguage } from '../../language/languageContext'
import Result from './Result'
import SessionProgressBar from './SessionProgressBar'
import SourceLink from './SourceLink'
import TimeBar from './TimeBar'
import { FlashcardAnswer, OptionReasons, StatementExplanation } from './Explanations'
import TextWithCode from './TextWithCode'
import { FIELD } from './labels'
import type { Card, CardFormat, CardLevel } from '../../cards/model'
import type { SessionProgress } from '../../cards/sessionProgress'
import type { CardOption } from '../../cards/model'
import type { SessionItem } from '../../cards/session'

const OPTION =
  'min-h-12 w-full break-words rounded-xl bg-fundo px-4 py-3 text-left transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

type AnswerFooterProps = { card: Card; level: CardLevel | null; onLevelChange: (level: CardLevel) => void }

function AnswerFooter({ card, level, onLevelChange }: AnswerFooterProps) {
  const { t } = useLanguage()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-tinta-fraca">
      {card.source && <SourceLink source={card.source} />}
      <label className="flex items-center gap-2">
        <span className="shrink-0">{t.sessions.cardLevel}</span>
        <select
          value={level ?? ''}
          onChange={(event) => onLevelChange(event.target.value as CardLevel)}
          className={`${FIELD} text-tinta`}
        >
          {level === null && <option value="">{t.sessions.noLevel}</option>}
          {Object.entries(t.common.levels).map(([value, label]) => (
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
  const { t, language } = useLanguage()
  const answered = session.answer !== null
  const [flipped, setFlipped] = useState(false)
  const [chosen, setChosen] = useState<number | null>(null)
  const duration = useDuration()
  const msUntilFlip = useRef(0)
  const question = useRef<HTMLHeadingElement>(null)
  const answerArea = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)

  useEffect(() => question.current?.focus(), [])
  // Sem rolar a tela: o resultado e a explicação vêm antes do botão que recebe o foco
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
  const result = finished ? t.sessions.timeIsUp : session.answer ? t.sessions.correct : t.sessions.notQuite

  // Depois de virar, a pessoa lê a resposta, e esse tempo não conta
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
      <SessionProgressBar doneCount={session.doneCount} total={session.total} />
      <div className={`${SHEET} space-y-4 p-4 sm:p-5`}>
        {withTime && <TimeBar remaining={remaining} seconds={seconds} />}
        <div className="space-y-2">
          <p className="text-sm text-tinta-fraca">
            {topicName(card.topic, language)}, <span lang="pt-BR">{card.theme}</span>
          </p>
          <h2
            ref={question}
            tabIndex={-1}
            lang="pt-BR"
            className="break-words text-lg font-semibold leading-snug outline-none"
          >
            <TextWithCode text={statement ? questionAbout(statement.statement) : card.question} />
          </h2>
          {flashcard && card.hint !== '' && (
            <p lang="pt-BR" className="break-words text-tinta-fraca">
              {card.hint}
            </p>
          )}
          {practice && <p className="text-sm text-tinta-fraca">{t.sessions.practice}</p>}
        </div>

        <div role="status" aria-label={t.sessions.result} className="empty:hidden">
          {session.answer !== null && (
            <Result correct={session.answer}>
              {statement ? t.sessions.statementResult(result, statement.correct) : result}
            </Result>
          )}
          {flashcard && flipped && finished && <p className="font-semibold">{t.sessions.timeIsUp}</p>}
        </div>

        {revealed && (
          <div ref={answerArea} tabIndex={-1} className="space-y-4 outline-none">
            {flashcard && <FlashcardAnswer card={card} />}
            {statement && <StatementExplanation card={card} shown={statement} />}
            {format === 'multiple-choice' && <OptionReasons card={card} order={order} chosen={chosen} />}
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
              {t.sessions.true}
            </Button>
            <Button className="min-h-12" onClick={() => answer(!statement.correct)}>
              {t.sessions.false}
            </Button>
          </div>
        )}
        {flashcard && !flipped && (
          <Button variant="primary" className="min-h-12 w-full" onClick={flip}>
            {t.sessions.showAnswer}
          </Button>
        )}
        {flashcard && flipped && (
          <div className="grid grid-cols-2 gap-2">
            <Button className="min-h-12" onClick={() => answer(false)}>
              {t.sessions.forgot}
            </Button>
            <Button variant="primary" className="min-h-12" onClick={() => answer(true)}>
              {t.sessions.knewIt}
            </Button>
          </div>
        )}
        {answered && (
          <Button ref={next} variant="primary" className="min-h-12 w-full" onClick={onAdvance}>
            {t.sessions.next}
          </Button>
        )}
      </div>
      <Button variant="subtle" className="w-full text-sm" onClick={onEnd}>
        {t.sessions.endSession}
      </Button>
    </>
  )
}
