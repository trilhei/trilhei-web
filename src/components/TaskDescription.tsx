import { useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { SHEET } from './sheet'
import { LIMITS } from '../tasks/model'

const TEXT = 'col-start-1 row-start-1 whitespace-pre-wrap break-words text-base'

type Props = { description: string; onChange: (description: string) => void }

export default function TaskDescription({ description, onChange }: Props) {
  const [edit, setEdit] = useState<{ before: string; texto: string } | null>(null)
  const texto = edit?.texto ?? description

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setEdit({ before: edit?.before ?? description, texto: event.target.value })
    onChange(event.target.value)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Escape') return
    if (edit) onChange(edit.before)
    event.currentTarget.blur()
  }

  return (
    <label className={`${SHEET} grid cursor-text p-4 focus-within:ring-2 focus-within:ring-tinta sm:px-5`}>
      <span aria-hidden="true" className={`${TEXT} invisible min-w-0`}>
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
        onBlur={() => setEdit(null)}
        className={`${TEXT} block w-full resize-none overflow-hidden bg-transparent p-0 text-tinta outline-none placeholder:text-tinta-fraca`}
      />
    </label>
  )
}
