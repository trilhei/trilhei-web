import { useState } from 'react'
import { CalendarIcon } from 'lucide-react'
import Button from './Button'
import { SHEET } from './sheet'
import { useLanguage } from '../language/languageContext'
import { localDay } from '../lib/dates'
import { LIMITS } from '../tasks/model'
import { REPETITIONS, dueText } from '../tasks/dueDate'
import type { MouseEvent } from 'react'
import type { Repetition } from '../tasks/dueDate'
import type { SyntheticEvent } from 'react'

const TODAY = 'today'
const DEFAULT_REPETITION = 'daily'

const field =
  'flex min-h-10 items-center gap-1.5 rounded-xl bg-fundo px-3 text-sm focus-within:outline focus-within:outline-2 focus-within:outline-tinta'

function openCalendar({ currentTarget }: MouseEvent<HTMLInputElement>) {
  try {
    currentTarget.showPicker()
  } catch {
    currentTarget.focus()
  }
}

type AddTaskProps = {
  today: string
  onTaskSubmit: (title: string, fields: { dueDate: string | null; repeat: Repetition | null }) => void
}

function AddTask({ today, onTaskSubmit }: AddTaskProps) {
  const { t, locale } = useLanguage()
  const [title, setTitle] = useState('')
  // Enquanto a pessoa não escolhe um dia, o prazo segue o relógio e muda à meia-noite
  const [due, setDue] = useState<string | null>(TODAY)
  const [repeat, setRepeat] = useState<Repetition | ''>(DEFAULT_REPETITION)
  const [error, setError] = useState(false)
  const dueDate = due === TODAY ? today : due

  // Com um form, o Enter também adiciona a tarefa
  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()

    if (title.trim() === '') {
      setError(true)
      return
    }

    onTaskSubmit(title.trim(), {
      dueDate: due === TODAY ? localDay(Date.now()) : due,
      repeat: due === null ? null : repeat || null,
    })
    setTitle('')
    setDue(TODAY)
    setRepeat(DEFAULT_REPETITION)
    setError(false)
  }

  return (
    <form onSubmit={handleSubmit} className={`${SHEET} p-2`}>
      <div className="flex items-center gap-2">
        <input
          type="text"
          placeholder={t.tasks.addTask}
          aria-label={t.tasks.taskTitle}
          maxLength={LIMITS.title}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            if (error) setError(false)
          }}
          className="min-h-10 min-w-0 flex-1 rounded-xl px-2 outline-none placeholder:text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
        />
        <Button type="submit" variant="primary">
          {t.tasks.add}
        </Button>
      </div>
      {error && (
        <p role="alert" className="px-2 py-1 text-sm text-tomate-escuro">
          {t.tasks.titleMissing}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className={`${field} relative`}>
          <CalendarIcon className="h-4 w-4 text-tinta-fraca" aria-hidden="true" />
          <span aria-hidden="true">{dueDate ? dueText(dueDate, today, t, locale) : t.tasks.noDueDate}</span>
          <input
            type="date"
            aria-label={t.tasks.dueDate}
            max="9999-12-31"
            value={dueDate ?? ''}
            onClick={openCalendar}
            onChange={(event) => setDue(event.target.value || null)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </span>
        {dueDate && (
          <select
            aria-label={t.tasks.repeat}
            value={repeat}
            onChange={(event) => setRepeat(event.target.value as Repetition | '')}
            className={`${field} cursor-pointer border-r-8 border-transparent`}
          >
            {REPETITIONS.map((value) => (
              <option key={value} value={value}>
                {t.tasks.repetitions[value]}
              </option>
            ))}
            <option value="">{t.tasks.noRepeat}</option>
          </select>
        )}
      </div>
    </form>
  )
}

export default AddTask
