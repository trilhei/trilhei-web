import { CheckIcon, XIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type ResultProps = { correct: boolean; children: ReactNode }

export default function Result({ correct, children }: ResultProps) {
  const Icon = correct ? CheckIcon : XIcon
  return (
    <p className={`flex items-center gap-2 font-semibold ${correct ? 'text-folha-escuro' : 'text-tomate-escuro'}`}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}
