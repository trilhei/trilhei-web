import type { ReactNode } from 'react'

type Props = { children: ReactNode; beside?: boolean }

// Ao lado de um botão, o título diminui no celular, para uma palavra longa caber inteira em 320 px
export default function Title({ children, beside = false }: Props) {
  const size = beside ? 'text-base leading-tight sm:text-2xl sm:leading-tight' : 'text-2xl leading-tight'
  return <h1 className={`min-w-0 break-words font-semibold text-tinta ${size}`}>{children}</h1>
}
