import { useEffect, useId, useRef, useState } from 'react'
import Button from '../Button'
import Input from '../Input'
import { SHEET } from '../sheet'
import { topicName } from '../../cards/catalog'
import { useDuration } from '../../cards/useDuration'
import { answerText, isRight } from '../../exercises/model'
import { useLanguage } from '../../language/languageContext'
import AnswerComparison from './AnswerComparison'
import ExerciseLine from './ExerciseLine'
import ExerciseSpaces from './ExerciseSpaces'
import Result from './Result'
import SourceLink from './SourceLink'
import TextWithCode from './TextWithCode'
import type { FormEvent } from 'react'
import type { ExerciseItem } from '../../exercises/model'

type Given = { correct: boolean; ms: number; alreadyRead?: boolean }

type Props = {
  item: ExerciseItem
  answer: boolean | null
  onAnswer: (given: Given) => void
  onAdvance: () => void
}

export default function ExerciseQuestion({
  item: { card: exercise, practice, withPieces, options },
  answer,
  onAnswer,
  onAdvance,
}: Props) {
  const { t, language } = useLanguage()
  const [chosen, setChosen] = useState<number[]>([])
  const [typed, setTyped] = useState('')
  const [unfinished, setUnfinished] = useState(false)
  const [shown, setShown] = useState(false)
  // O tempo até a resposta. Existe só enquanto a pessoa decide se ela foi um erro
  const [comparingMs, setComparingMs] = useState<number | null>(null)
  const duration = useDuration()
  const situation = useRef<HTMLHeadingElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const comparison = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const situationId = useId()

  const answered = answer !== null
  const comparing = comparingMs !== null
  const asking = !answered && !comparing
  const filled = chosen.flatMap((index) => options[index] ?? [])

  useEffect(() => (withPieces ? situation : field).current?.focus(), [withPieces])
  // Sem rolar a tela: o resultado e a explicação vêm antes do botão que recebe o foco
  useEffect(() => {
    if (answered) next.current?.focus({ preventScroll: true })
  }, [answered])
  useEffect(() => {
    if (comparing) comparison.current?.focus({ preventScroll: true })
  }, [comparing])

  function place(index: number) {
    if (chosen.includes(index) || chosen.length === exercise.pieces.length) return
    setUnfinished(false)
    setChosen([...chosen, index])
  }

  function clear() {
    setUnfinished(false)
    setChosen([])
  }

  function check(event: FormEvent) {
    event.preventDefault()
    if (withPieces ? filled.length < exercise.pieces.length : typed.trim() === '') {
      setUnfinished(true)
      return
    }
    const correct = isRight(exercise, withPieces ? filled.join(' ') : typed)
    if (correct || withPieces) onAnswer({ correct, ms: duration() })
    else setComparingMs(duration())
  }

  function showAnswer() {
    setShown(true)
    onAnswer({ correct: false, ms: duration() })
  }

  const decide = (correct: boolean) => onAnswer({ correct, ms: comparingMs ?? duration(), alreadyRead: true })

  function unfinishedMessage() {
    return withPieces ? t.sessions.fillFirst(exercise.pieces.length) : t.sessions.typeFirst
  }

  return (
    <form onSubmit={check} className={`${SHEET} space-y-4 p-4 sm:p-5`}>
      <div className="space-y-2">
        <p className="text-sm text-tinta-fraca">{t.sessions.fillInTheBlank(topicName(exercise.topic, language))}</p>
        <h2
          ref={situation}
          id={situationId}
          tabIndex={-1}
          lang="pt-BR"
          className="break-words text-lg font-semibold leading-snug outline-none"
        >
          <TextWithCode text={exercise.situation} />
        </h2>
        {practice && <p className="text-sm text-tinta-fraca">{t.sessions.practice}</p>}
      </div>

      <div role="status" aria-label={t.sessions.result} className="empty:hidden">
        {answered &&
          (shown ? (
            <p className="font-semibold">{t.sessions.answer}</p>
          ) : (
            <Result correct={answer}>{answer ? t.sessions.correct : t.sessions.notQuite}</Result>
          ))}
      </div>

      {comparing ? (
        <div ref={comparison} tabIndex={-1} className="outline-none">
          <AnswerComparison given={typed} right={answerText(exercise)} />
        </div>
      ) : (
        <ExerciseLine exercise={exercise} complete={answered}>
          {withPieces && <ExerciseSpaces exercise={exercise} filled={filled} />}
          {!withPieces && (
            <Input
              ref={field}
              aria-label={t.sessions.missingPart}
              aria-describedby={situationId}
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              value={typed}
              onChange={(event) => {
                setUnfinished(false)
                setTyped(event.target.value)
              }}
              className="min-w-40 flex-1"
            />
          )}
        </ExerciseLine>
      )}

      {asking && unfinished && (
        <p role="alert" className="text-sm font-medium text-tomate-escuro">
          {unfinishedMessage()}
        </p>
      )}

      {(comparing || answer === false) && (
        <div className="space-y-2 text-sm">
          <p lang="pt-BR" className="break-words">
            <TextWithCode text={exercise.explanation} />
          </p>
          <p className="text-tinta-fraca">
            <SourceLink source={exercise.source} />
          </p>
        </div>
      )}

      {asking && withPieces && (
        <ul aria-label={t.sessions.pieces} className="flex flex-wrap gap-2">
          {options.map((option, index) => (
            <li key={index} className="max-w-full">
              <Button
                aria-disabled={chosen.includes(index)}
                onClick={() => place(index)}
                className="min-h-12 max-w-full break-all font-mono aria-disabled:cursor-default aria-disabled:opacity-40"
              >
                {option}
              </Button>
            </li>
          ))}
        </ul>
      )}

      {asking && (
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" className="min-h-12 flex-auto">
            {t.sessions.check}
          </Button>
          {withPieces && (
            <Button className="min-h-12" onClick={clear}>
              {t.sessions.clear}
            </Button>
          )}
          <Button className="min-h-12" onClick={showAnswer}>
            {t.sessions.showAnswer}
          </Button>
        </div>
      )}
      {comparing && !answered && (
        <div className="grid grid-cols-2 gap-2">
          <Button className="min-h-12" onClick={() => decide(false)}>
            {t.sessions.missedIt}
          </Button>
          <Button className="min-h-12" onClick={() => decide(true)}>
            {t.sessions.justATypo}
          </Button>
        </div>
      )}
      {answered && (
        <Button ref={next} variant="primary" className="min-h-12 w-full" onClick={onAdvance}>
          {t.sessions.next}
        </Button>
      )}
    </form>
  )
}
