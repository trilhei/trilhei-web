import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import Button from './Button'
import Input from './Input'
import { useLanguage } from '../language/languageContext'
import { LIMITS } from '../tasks/model'
import type { SyntheticEvent } from 'react'

type Props = { title: string; onSave: (title: string) => void; onCancel: () => void }

export default function TitleEditor({ title: current, onSave, onCancel }: Props) {
  const { t } = useLanguage()
  const [title, setTitle] = useState(current)
  const [error, setError] = useState(false)

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
    if (title.trim() === '') {
      setError(true)
      return
    }
    onSave(title)
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') onCancel()
  }

  return (
    <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-tinta-fraca">
        {t.tasks.title}
        <Input
          type="text"
          autoFocus
          maxLength={LIMITS.title}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            if (error) setError(false)
          }}
        />
      </label>
      {error && <p className="text-sm text-tomate-escuro">{t.tasks.titleMissing}</p>}
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>{t.common.cancel}</Button>
        <Button type="submit" variant="primary">
          {t.common.save}
        </Button>
      </div>
    </form>
  )
}
