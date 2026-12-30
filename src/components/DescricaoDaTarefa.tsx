import { useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { FOLHA } from './folha'
import { LIMITS } from '../tasks/model'

const TEXTO = 'col-start-1 row-start-1 whitespace-pre-wrap break-words text-base'

type Props = { description: string; onChange: (description: string) => void }

export default function DescricaoDaTarefa({ description, onChange }: Props) {
  const [edicao, setEdicao] = useState<{ before: string; texto: string } | null>(null)
  const texto = edicao?.texto ?? description

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setEdicao({ before: edicao?.before ?? description, texto: event.target.value })
    onChange(event.target.value)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Escape') return
    if (edicao) onChange(edicao.before)
    event.currentTarget.blur()
  }

  return (
    <label className={`${FOLHA} grid cursor-text p-4 focus-within:ring-2 focus-within:ring-tinta sm:px-5`}>
      <span aria-hidden="true" className={`${TEXTO} invisible min-w-0`}>
        {`${texto} `}
      </span>
      <textarea
        aria-label="Description"
        placeholder="Add a description"
        rows={1}
        maxLength={LIMITS.description}
        value={texto}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={() => setEdicao(null)}
        className={`${TEXTO} block w-full resize-none overflow-hidden bg-transparent p-0 text-tinta outline-none placeholder:text-tinta-fraca`}
      />
    </label>
  )
}
