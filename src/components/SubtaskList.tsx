import { useState } from 'react'
import { TrashIcon } from 'lucide-react'
import Button from './Button'
import Input from './Input'
import SortableList from './SortableList'
import { BOTAO_DE_ICONE } from './folha'
import { LIMITS } from '../tasks/model'
import type { Subtask } from '../tasks/model'
import type { SyntheticEvent } from 'react'

type Props = {
  subtasks: Subtask[]
  onAdd: (title: string) => void
  onToggle: (id: string) => void
  onRemove: (id: string) => void
  onMove: (from: number, to: number) => void
}

export default function SubtaskList({ subtasks, onAdd, onToggle, onRemove, onMove }: Props) {
  const [titulo, setTitulo] = useState('')
  const [error, setErro] = useState('')
  const doneItems = subtasks.filter((sub) => sub.done).length
  const current = subtasks.find((sub) => !sub.done)

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
    if (titulo.trim() === '') {
      setErro('Enter a step.')
      return
    }
    onAdd(titulo.trim())
    setTitulo('')
    setErro('')
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Steps</h2>
        {subtasks.length > 0 && (
          <span className="text-sm text-tinta-fraca">
            {doneItems} of {subtasks.length}
          </span>
        )}
      </div>

      {subtasks.length > 0 ? (
        <div
          role="progressbar"
          aria-label="Steps completed"
          aria-valuemin={0}
          aria-valuenow={doneItems}
          aria-valuemax={subtasks.length}
          className="h-1.5 overflow-hidden rounded-full bg-apagado"
        >
          <div
            className="h-full rounded-full bg-folha motion-safe:transition-all"
            style={{ width: `${(doneItems / subtasks.length) * 100}%` }}
          />
        </div>
      ) : (
        <p className="text-sm text-tinta-fraca">Break the task into steps to track your progress.</p>
      )}

      <SortableList
        items={subtasks}
        getLabel={(sub) => sub.title}
        onMove={onMove}
        className="-mx-2"
        renderItem={(sub) => (
          <div
            aria-current={sub === current ? 'step' : undefined}
            className={`flex flex-1 min-w-0 items-center rounded-xl pl-2 ${
              sub === current ? 'bg-fundo font-medium' : ''
            }`}
          >
            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-folha"
                aria-label={`Step done: ${sub.title}`}
                checked={sub.done}
                onChange={() => onToggle(sub.id)}
              />
              <span className={`min-w-0 break-words ${sub.done ? 'text-tinta-fraca line-through' : ''}`}>
                {sub.title}
              </span>
            </label>
            <button
              type="button"
              aria-label={`Delete step: ${sub.title}`}
              className={BOTAO_DE_ICONE}
              onClick={() => onRemove(sub.id)}
            >
              <TrashIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
      />

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          type="text"
          placeholder="New step"
          aria-label="New step"
          maxLength={LIMITS.subtask}
          value={titulo}
          onChange={(event) => {
            setTitulo(event.target.value)
            if (error) setErro('')
          }}
        />
        <Button type="submit" className="shrink-0">
          Add step
        </Button>
      </form>
      {error && <p className="text-sm text-tomate-escuro">{error}</p>}
    </section>
  )
}
