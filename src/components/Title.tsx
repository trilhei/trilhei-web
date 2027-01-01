import type { ReactNode } from 'react'

type Props = { children: ReactNode; compact?: boolean }

// Na barra da sessão, o título diminui no celular, para uma palavra longa caber inteira ao lado do botão, e para em
// duas linhas, para um assunto importado de nome enorme não tomar a tela
export default function Title({ children, compact = false }: Props) {
  const size = compact
    ? 'line-clamp-2 text-sm leading-tight min-[360px]:text-base min-[360px]:leading-tight sm:text-2xl sm:leading-tight'
    : 'text-2xl leading-tight'
  return <h1 className={`min-w-0 break-words font-semibold text-tinta ${size}`}>{children}</h1>
}
