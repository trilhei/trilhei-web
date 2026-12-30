import { useState } from 'react'
import Button from '../Button'
import Input from '../Input'
import { SHEET } from '../sheet'
import { readList } from '../../goals/stepList'
import { GOAL_LIMITS, SUGGESTED_PACE, fimDoPeriodo, normalizePace } from '../../goals/model'
import StepsField from './StepsField'
import PeriodPicker from './PeriodPicker'
import PacePicker from './PacePicker'
import type { GoalChanges } from '../../goals/goalsContext'
import type { Goal } from '../../goals/model'
import type { GoalDraft, GoalPeriod, Pace } from '../../goals/model'
import type { SyntheticEvent } from 'react'

const NO_PACE = { ...SUGGESTED_PACE, porDia: 0 }

const samePace = (a: Pace | null, b: Pace | null) => JSON.stringify(a) === JSON.stringify(b)

// Without a goal, the form creates one. With it, the form says what changed
type Props = { today: string; onCancel: () => void } & (
  { goal?: undefined; onSave: (goal: GoalDraft) => void } | { goal: Goal; onSave: (changes: GoalChanges) => void }
)

export default function GoalForm({ today, onCancel, ...mode }: Props) {
  const { goal } = mode
  const [nome, setName] = useState(goal?.nome ?? '')
  const [{ periodo, end }, setPeriod] = useState<{ periodo: GoalPeriod; end: string }>({
    periodo: goal?.periodo ?? 'mes',
    end: goal?.fimDoPeriodo ?? fimDoPeriodo('mes', false, today),
  })
  const [ritmo, setPace] = useState(goal === undefined ? SUGGESTED_PACE : (goal.ritmo ?? NO_PACE))
  const [texto, setText] = useState('')
  const [error, setError] = useState('')
  const list = readList(texto)

  function save(event: SyntheticEvent) {
    event.preventDefault()
    if (nome.trim() === '') {
      setError('Enter a goal name.')
      return
    }
    if (list.erros.length > 0) return
    const next = end === fimDoPeriodo(periodo, true, today)
    const chosen = normalizePace(ritmo)
    if (mode.goal === undefined) {
      mode.onSave({ nome, periodo, next, modulos: list.modulos, ritmo: list.etapas > 0 ? chosen : null })
      return
    }
    const periodChanged = periodo !== mode.goal.periodo || end !== mode.goal.fimDoPeriodo
    mode.onSave({
      nome,
      periodo: periodChanged ? { periodo, next } : undefined,
      ritmo: samePace(chosen, mode.goal.ritmo) ? undefined : chosen,
    })
  }

  return (
    <form onSubmit={save} className={`${SHEET} space-y-4 p-4 sm:p-5`}>
      <div>
        <label className="block text-sm font-medium text-tinta-fraca">
          Name
          <Input
            type="text"
            autoFocus
            maxLength={GOAL_LIMITS.nome}
            className="mt-1 text-base font-normal"
            value={nome}
            onChange={(event) => {
              setName(event.target.value)
              if (error) setError('')
            }}
          />
        </label>
        {error && (
          <p role="alert" className="mt-1 text-sm text-tomate-escuro">
            {error}
          </p>
        )}
      </div>

      <PeriodPicker periodo={periodo} end={end} today={today} onChange={setPeriod} />

      {goal === undefined && <StepsField label="Steps" value={texto} list={list} onChange={setText} />}
      {(goal !== undefined || list.etapas > 0) && <PacePicker {...ritmo} onChange={setPace} />}

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">
          Save
        </Button>
      </div>
    </form>
  )
}
