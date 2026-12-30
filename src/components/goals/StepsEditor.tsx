import { useState } from 'react'
import { ArrowDownIcon, ArrowUpIcon, TrashIcon } from 'lucide-react'
import Button from '../Button'
import Input from '../Input'
import SortableList from '../SortableList'
import { ICON_BUTTON, SHEET } from '../sheet'
import { readList } from '../../goals/stepList'
import { useGoals } from '../../goals/goalsContext'
import { GOAL_LIMITS, stepsOf } from '../../goals/model'
import { useActionsWithUndo } from '../../tasks/undoContext'
import StepsField from './StepsField'
import type { Goal } from '../../goals/model'
import type { SyntheticEvent } from 'react'

const ICON = `${ICON_BUTTON} disabled:opacity-30 disabled:hover:bg-transparent`

type NameFieldProps = { label: string; value: string; onSave: (nome: string) => void; className?: string }

function NameField({ label, value, onSave, className = '' }: NameFieldProps) {
  const [texto, setText] = useState(value)

  function leave() {
    const newItem = texto.trim()
    setText(newItem === '' ? value : newItem)
    if (newItem !== '' && newItem !== value) onSave(newItem)
  }

  return (
    <Input
      type="text"
      aria-label={`${label}: ${value}`}
      maxLength={GOAL_LIMITS.titulo}
      value={texto}
      className={className}
      onChange={(event) => setText(event.target.value)}
      onBlur={leave}
      onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
    />
  )
}

type NewStepsProps = { goal: Goal }

function NewSteps({ goal }: NewStepsProps) {
  const { append } = useGoals()
  const [texto, setText] = useState('')
  const list = readList(texto, stepsOf(goal).length)

  function save(event: SyntheticEvent) {
    event.preventDefault()
    if (list.erros.length > 0 || list.modulos.length === 0) return
    append(goal.id, list.modulos)
    setText('')
  }

  return (
    <form onSubmit={save} className={`${SHEET} space-y-3 p-4 sm:p-5`}>
      <StepsField label="New steps" value={texto} list={list} onChange={setText} />
      <Button type="submit" variant="primary" className="w-full">
        Add steps
      </Button>
    </form>
  )
}

type StepsEditorProps = { goal: Goal }

export default function StepsEditor({ goal }: StepsEditorProps) {
  const { renameModule, moveModule, removeModule, renameStep, moveStep, removeStep, setModules } = useGoals()
  const { offerUndo } = useActionsWithUndo()
  const withUndo = (texto: string, remove: () => void) => {
    offerUndo(texto, () => setModules(goal.id, goal.modulos))
    remove()
  }

  return (
    <>
      {goal.modulos.map((module, index) => (
        <section key={module.id} aria-label={module.nome || 'Steps'} className={`${SHEET} space-y-2 p-3`}>
          {module.nome !== '' && (
            <div className="flex items-center">
              <NameField
                key={module.nome}
                label="Module"
                value={module.nome}
                className="font-semibold"
                onSave={(nome) => renameModule(goal.id, module.id, nome)}
              />
              <button
                type="button"
                aria-label={`Move up: ${module.nome}`}
                disabled={index === 0}
                className={ICON}
                onClick={() => moveModule(goal.id, index, index - 1)}
              >
                <ArrowUpIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Move down: ${module.nome}`}
                disabled={index === goal.modulos.length - 1}
                className={ICON}
                onClick={() => moveModule(goal.id, index, index + 1)}
              >
                <ArrowDownIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Delete module: ${module.nome}`}
                className={ICON}
                onClick={() => withUndo('Module deleted', () => removeModule(goal.id, module.id))}
              >
                <TrashIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
          <SortableList
            items={module.etapas}
            getLabel={({ titulo }) => titulo}
            onMove={(from, to) => moveStep(goal.id, module.id, from, to)}
            className="space-y-1"
            renderItem={(step) => (
              <>
                <NameField
                  key={step.titulo}
                  label="Step"
                  value={step.titulo}
                  onSave={(titulo) => renameStep(goal.id, step.id, titulo)}
                />
                <button
                  type="button"
                  aria-label={`Delete step: ${step.titulo}`}
                  className={ICON}
                  onClick={() => withUndo('Step deleted', () => removeStep(goal.id, step.id))}
                >
                  <TrashIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
          />
        </section>
      ))}
      <NewSteps goal={goal} />
    </>
  )
}
