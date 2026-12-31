import { Link } from 'react-router-dom'
import { ChevronRightIcon } from 'lucide-react'
import { SHEET } from '../sheet'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = { icon: LucideIcon; address: string; children: ReactNode }

export default function ReviewRow({ icon: Icon, address, children }: Props) {
  return (
    <Link
      to={`/review/${address}`}
      className={`${SHEET} flex min-h-12 items-center gap-3 px-4 py-2 font-medium transition-colors hover:bg-apagado focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta`}
    >
      <Icon className="h-5 w-5 shrink-0 text-tinta-fraca" aria-hidden="true" />
      <span className="flex-1">{children}</span>
      <ChevronRightIcon className="h-5 w-5 shrink-0 text-tinta-fraca" aria-hidden="true" />
    </Link>
  )
}
