import { useState } from 'react'
import { CalendarIcon } from 'lucide-react'
import Button from './Button'
import { FOLHA } from './folha'
import { localDay } from '../lib/dates'
import { LIMITS } from '../tasks/model'
import { REPETITIONS, dueText } from '../tasks/dueDate'
import type { MouseEvent } from 'react'
import type { Repetition } from '../tasks/dueDate'
import type { SyntheticEvent } from 'react'

const HOJE = 'today'
const REPETICAO_PADRAO = 'diaria'

const field =
  'flex min-h-10 items-center gap-1.5 rounded-xl bg-fundo px-3 text-sm focus-within:outline focus-within:outline-2 focus-within:outline-tinta'

function abrirCalendario({ currentTarget }: MouseEvent<HTMLInputElement>) {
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
  const [title, setTitle] = useState('')
  // Enquanto a pessoa não escolhe um dia, o prazo acompanha o relógio e muda à meia-noite
  const [prazo, setPrazo] = useState<string | null>(HOJE)
  const [repeat, setRepeat] = useState<Repetition | ''>(REPETICAO_PADRAO)
  const [error, setError] = useState('')
  const dueDate = prazo === HOJE ? today : prazo

  // Usar <form> + onSubmit faz o Enter também adicionar a tarefa
  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault() // impede o navegador de recarregar a página

    if (title.trim() === '') {
      setError('Enter a task title.')
      return
    }

    onTaskSubmit(title.trim(), {
      dueDate: prazo === HOJE ? localDay(Date.now()) : prazo,
      repeat: prazo === null ? null : repeat || null,
    })
    setTitle('')
    setPrazo(HOJE)
    setRepeat(REPETICAO_PADRAO)
    setError('')
  }

  return (
    <form onSubmit={handleSubmit} className={`${FOLHA} p-2`}>
      <div className="flex items-center gap-2">
        <input
          type="text"
          placeholder="Add a task"
          aria-label="Task title"
          maxLength={LIMITS.titulo}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            if (error) setError('')
          }}
          className="min-h-10 min-w-0 flex-1 rounded-xl px-2 outline-none placeholder:text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
        />
        <Button type="submit" variante="principal">
          Add
        </Button>
      </div>
      {error && (
        <p role="alert" className="px-2 py-1 text-sm text-tomate-escuro">
          {error}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className={`${field} relative`}>
          <CalendarIcon className="h-4 w-4 text-tinta-fraca" aria-hidden="true" />
          <span aria-hidden="true">{dueDate ? dueText(dueDate, today) : 'No due date'}</span>
          <input
            type="date"
            aria-label="Due date"
            max="9999-12-31"
            value={dueDate ?? ''}
            onClick={abrirCalendario}
            onChange={(event) => setPrazo(event.target.value || null)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </span>
        {dueDate && (
          <select
            aria-label="Repeat"
            value={repeat}
            onChange={(event) => setRepeat(event.target.value as Repetition | '')}
            className={`${field} cursor-pointer border-r-8 border-transparent`}
          >
            {Object.entries(REPETITIONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
            <option value="">Don't repeat</option>
          </select>
        )}
      </div>
    </form>
  )
}

export default AddTask
