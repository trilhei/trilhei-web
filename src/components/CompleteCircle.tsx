import { CheckIcon } from 'lucide-react'
import { useLanguage } from '../language/languageContext'

type Props = { title: string; done: boolean; onClick: () => void }

export default function CompleteCircle({ title, done, onClick }: Props) {
  const { t } = useLanguage()
  return (
    <button
      type="button"
      aria-label={t.tasks.complete(title)}
      aria-pressed={done}
      onClick={onClick}
      className="group flex h-12 w-11 shrink-0 items-center justify-center rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
    >
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
          done ? 'border-folha bg-folha' : 'border-borda group-hover:border-folha'
        }`}
      >
        {done && <CheckIcon className="h-4 w-4 text-sobre" strokeWidth={3} aria-hidden="true" />}
      </span>
    </button>
  )
}
