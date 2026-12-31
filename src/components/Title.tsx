import type { ReactNode } from 'react'

type Props = { children: ReactNode }

export default function Title({ children }: Props) {
  return <h1 className="min-w-0 break-words text-2xl font-semibold leading-tight text-tinta">{children}</h1>
}
