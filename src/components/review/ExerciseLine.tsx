import type { ReactNode } from 'react'
import type { Exercise } from '../../exercises/model'

type Props = { exercise: Exercise; children: ReactNode }

export default function ExerciseLine({ exercise: { terminal, before, after }, children }: Props) {
  return (
    <div
      role="group"
      aria-label="Line to complete"
      className="flex flex-wrap items-center gap-2 rounded-xl bg-fundo p-4 font-mono"
    >
      <span className="min-w-0 whitespace-pre-wrap break-words">
        {terminal && (
          <span aria-hidden="true" className="text-tinta-fraca">
            ${' '}
          </span>
        )}
        {before}
      </span>
      {children}
      {after !== '' && <span className="min-w-0 break-words">{after}</span>}
    </div>
  )
}
