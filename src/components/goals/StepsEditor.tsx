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

type NameFieldProps = { label: string; value: string; onSave: (name: string) => void; className?: string }

function NameField({ label, value, onSave, className = '' }: NameFieldProps) {
  const [text, setText] = useState(value)

  function leave() {
    const newItem = text.trim()
    setText(newItem === '' ? value : newItem)
    if (newItem !== '' && newItem !== value) onSave(newItem)
  }

  return (
    <Input
      type="text"
      aria-label={`${label}: ${value}`}
      maxLength={GOAL_LIMITS.title}
      value={text}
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
  const [text, setText] = useState('')
  const list = readList(text, stepsOf(goal).length)

  function save(event: SyntheticEvent) {
    event.preventDefault()
    if (list.errors.length > 0 || list.modules.length === 0) return
    append(goal.id, list.modules)
    setText('')
  }

  return (
    <form onSubmit={save} className={`${SHEET} space-y-3 p-4 sm:p-5`}>
      <StepsField label="New steps" value={text} list={list} onChange={setText} />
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
  const withUndo = (text: string, remove: () => void) => {
    offerUndo(text, () => setModules(goal.id, goal.modules))
    remove()
  }

  return (
    <>
      {goal.modules.map((module, index) => (
        <section key={module.id} aria-label={module.name || 'Steps'} className={`${SHEET} space-y-2 p-3`}>
          {module.name !== '' && (
            <div className="flex items-center">
              <NameField
                key={module.name}
                label="Module"
                value={module.name}
                className="font-semibold"
                onSave={(name) => renameModule(goal.id, module.id, name)}
              />
              <button
                type="button"
                aria-label={`Move up: ${module.name}`}
                disabled={index === 0}
                className={ICON}
                onClick={() => moveModule(goal.id, index, index - 1)}
              >
                <ArrowUpIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Move down: ${module.name}`}
                disabled={index === goal.modules.length - 1}
                className={ICON}
                onClick={() => moveModule(goal.id, index, index + 1)}
              >
                <ArrowDownIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Delete module: ${module.name}`}
                className={ICON}
                onClick={() => withUndo('Module deleted', () => removeModule(goal.id, module.id))}
              >
                <TrashIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
          <SortableList
            items={module.steps}
            getLabel={({ title }) => title}
            onMove={(from, to) => moveStep(goal.id, module.id, from, to)}
            className="space-y-1"
            renderItem={(step) => (
              <>
                <NameField
                  key={step.title}
                  label="Step"
                  value={step.title}
                  onSave={(title) => renameStep(goal.id, step.id, title)}
                />
                <button
                  type="button"
                  aria-label={`Delete step: ${step.title}`}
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
