import { answerText } from '../../exercises/model'
import { useLanguage } from '../../language/languageContext'
import type { ReactNode } from 'react'
import type { Exercise } from '../../exercises/model'

type Props = { exercise: Exercise; complete: boolean; children: ReactNode }

export default function ExerciseLine({ exercise, complete, children }: Props) {
  const { t } = useLanguage()
  const { terminal, before, after } = exercise
  const prompt = terminal && (
    <span aria-hidden="true" className="text-tinta-fraca">
      ${' '}
    </span>
  )
  return (
    <div role="group" aria-label={t.sessions.lineToComplete} className="rounded-xl bg-fundo p-4 font-mono">
      {complete ? (
        <p className="whitespace-pre-wrap break-words">
          {prompt}
          {before}
          <strong>{answerText(exercise)}</strong>
          {after}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 break-words">
            {prompt}
            {before.trimEnd()}
          </span>
          {children}
          {after !== '' && <span className="min-w-0 break-words">{after.trimStart()}</span>}
        </div>
      )}
    </div>
  )
}
