import { useEffect, useRef, useState } from 'react'
import Button from '../Button'
import { SHEET } from '../sheet'
import PeriodPicker from '../goals/PeriodPicker'
import PacePicker from '../goals/PacePicker'
import { conceptStatus } from '../../cards/paths'
import { SUGGESTED_PACE, fimDoPeriodo, normalizePace } from '../../goals/model'
import { STATUS_NAMES } from './labels'
import type { Card } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { GoalDraft } from '../../goals/model'
import type { Path } from '../../cards/paths'
import type { GoalPeriod } from '../../goals/model'
import type { SyntheticEvent } from 'react'

type Props = {
  path: Path
  cartoes: Card[]
  revisoes: CardReviews
  today: string
  onSave: (goal: GoalDraft) => void
  onCancel: () => void
}

export default function FollowPath({ path, cartoes, revisoes, today, onSave, onCancel }: Props) {
  const conceitos = path.conceitos.map((concept) => ({
    ...concept,
    status: conceptStatus(concept, cartoes, revisoes),
  }))
  const [{ periodo, end }, setPeriod] = useState<{ periodo: GoalPeriod; end: string }>({
    periodo: 'mes',
    end: fimDoPeriodo('mes', false, today),
  })
  const [ritmo, setPace] = useState(SUGGESTED_PACE)
  const [marked, setMarked] = useState(() => conceitos.filter(({ status }) => status !== 'solid').map(({ id }) => id))
  const [error, setError] = useState('')
  const formRef = useRef<HTMLFormElement>(null)

  // The button that opened the form leaves the screen, and without this the keyboard would go back to the top of the page
  useEffect(() => formRef.current?.focus(), [])

  function toggle(id: string) {
    setMarked(marked.includes(id) ? marked.filter((other) => other !== id) : [...marked, id])
    setError('')
  }

  function save(event: SyntheticEvent) {
    event.preventDefault()
    const chosenItems = conceitos.filter(({ id }) => marked.includes(id))
    if (chosenItems.length === 0) {
      setError('Choose at least one topic.')
      return
    }
    onSave({
      nome: path.nome,
      trilhaId: path.id,
      periodo,
      next: end === fimDoPeriodo(periodo, true, today),
      ritmo: normalizePace(ritmo),
      modulos: [{ nome: '', etapas: chosenItems.map(({ id, tema }) => ({ titulo: tema, conceitoId: id })) }],
    })
  }

  return (
    <form
      ref={formRef}
      tabIndex={-1}
      aria-label="Follow this path"
      onSubmit={save}
      className={`${SHEET} space-y-4 p-4 outline-none sm:p-5`}
    >
      <PeriodPicker periodo={periodo} end={end} today={today} onChange={setPeriod} />

      <fieldset className="min-w-0">
        <legend className="mb-1 text-sm font-medium text-tinta-fraca">Topics</legend>
        {conceitos.map(({ id, tema, status }) => (
          <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
            <input
              type="checkbox"
              className="h-5 w-5 shrink-0 accent-folha"
              checked={marked.includes(id)}
              onChange={() => toggle(id)}
            />
            <span lang="pt-BR" className="min-w-0 flex-1 break-words">
              {tema}
            </span>
            {status !== 'new' && <span className="shrink-0 text-sm text-tinta-fraca">{STATUS_NAMES[status]}</span>}
          </label>
        ))}
        {error && (
          <p role="alert" className="mt-1 text-sm text-tomate-escuro">
            {error}
          </p>
        )}
      </fieldset>

      <PacePicker {...ritmo} onChange={setPace} />

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">
          Save
        </Button>
      </div>
    </form>
  )
}
