import { useNavigate } from 'react-router-dom'
import { ChevronLeftIcon } from 'lucide-react'
import Title from './Title'
import { useLanguage } from '../language/languageContext'
import type { ReactNode } from 'react'

type Props = { children: ReactNode; action?: ReactNode; backTo?: string | undefined; compact?: boolean }

export default function PageHeader({ children, action = null, backTo = '/', compact = false }: Props) {
  const navigate = useNavigate()
  const { t } = useLanguage()

  return (
    <header className={`flex gap-1 ${compact ? 'items-center' : 'items-start'}`}>
      <button
        type="button"
        aria-label={t.settings.back}
        className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-tinta transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
        onClick={() => navigate(backTo)}
      >
        <ChevronLeftIcon aria-hidden="true" />
      </button>
      <div className="min-w-0 flex-1 py-1">
        <Title compact={compact}>{children}</Title>
      </div>
      {action}
    </header>
  )
}
