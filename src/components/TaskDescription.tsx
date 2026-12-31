import { useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { useLanguage } from '../language/languageContext'
import { SHEET } from './sheet'
import { LIMITS } from '../tasks/model'

const TEXT = 'col-start-1 row-start-1 whitespace-pre-wrap break-words text-base'

type Props = { description: string; onChange: (description: string) => void }

export default function TaskDescription({ description, onChange }: Props) {
  const { t } = useLanguage()
  const [edit, setEdit] = useState<{ before: string; text: string } | null>(null)
  const text = edit?.text ?? description

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setEdit({ before: edit?.before ?? description, text: event.target.value })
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
        {`${text} `}
      </span>
      <textarea
        aria-label={t.tasks.description}
        placeholder={t.tasks.addDescription}
        rows={1}
        maxLength={LIMITS.description}
        value={text}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={() => setEdit(null)}
        className={`${TEXT} block w-full resize-none overflow-hidden bg-transparent p-0 text-tinta outline-none placeholder:text-tinta-fraca`}
      />
    </label>
  )
}
