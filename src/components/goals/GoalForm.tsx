import { useState } from 'react'
import Button from '../Button'
import Input from '../Input'
import { SHEET } from '../sheet'
import { readList } from '../../goals/stepList'
import { GOAL_LIMITS, SUGGESTED_PACE, endOfPeriod, normalizePace } from '../../goals/model'
import { useLanguage } from '../../language/languageContext'
import StepsField from './StepsField'
import PeriodPicker from './PeriodPicker'
import PacePicker from './PacePicker'
import type { GoalChanges } from '../../goals/goalsContext'
import type { Goal } from '../../goals/model'
import type { GoalDraft, GoalPeriod, Pace } from '../../goals/model'
import type { SyntheticEvent } from 'react'

const NO_PACE = { ...SUGGESTED_PACE, perDay: 0 }

const samePace = (a: Pace | null, b: Pace | null) => JSON.stringify(a) === JSON.stringify(b)

// Sem uma meta, o formulário cria uma. Com ela, o formulário diz o que mudou
type Props = { today: string; onCancel: () => void } & (
  { goal?: undefined; onSave: (goal: GoalDraft) => void } | { goal: Goal; onSave: (changes: GoalChanges) => void }
)

export default function GoalForm({ today, onCancel, ...mode }: Props) {
  const { t } = useLanguage()
  const { goal } = mode
  const [name, setName] = useState(goal?.name ?? '')
  const [{ period, end }, setPeriod] = useState<{ period: GoalPeriod; end: string }>({
    period: goal?.period ?? 'month',
    end: goal?.endDate ?? endOfPeriod('month', false, today),
  })
  const [pace, setPace] = useState(goal === undefined ? SUGGESTED_PACE : (goal.pace ?? NO_PACE))
  const [text, setText] = useState('')
  const [nameMissing, setNameMissing] = useState(false)
  const list = readList(text)

  function save(event: SyntheticEvent) {
    event.preventDefault()
    if (name.trim() === '') {
      setNameMissing(true)
      return
    }
    if (list.errors.length > 0) return
    const next = end === endOfPeriod(period, true, today)
    const chosen = normalizePace(pace)
    if (mode.goal === undefined) {
      mode.onSave({ name, period, next, modules: list.modules, pace: list.steps > 0 ? chosen : null })
      return
    }
    const periodChanged = period !== mode.goal.period || end !== mode.goal.endDate
    mode.onSave({
      name,
      period: periodChanged ? { period, next } : undefined,
      pace: samePace(chosen, mode.goal.pace) ? undefined : chosen,
    })
  }

  return (
    <form onSubmit={save} className={`${SHEET} space-y-4 p-4 sm:p-5`}>
      <div>
        <label className="block text-sm font-medium text-tinta-fraca">
          {t.goals.name}
          <Input
            type="text"
            autoFocus
            maxLength={GOAL_LIMITS.name}
            className="mt-1 text-base font-normal"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setNameMissing(false)
            }}
          />
        </label>
        {nameMissing && (
          <p role="alert" className="mt-1 text-sm text-tomate-escuro">
            {t.goals.nameMissing}
          </p>
        )}
      </div>

      <PeriodPicker period={period} end={end} today={today} onChange={setPeriod} />

      {goal === undefined && <StepsField label={t.common.steps} value={text} list={list} onChange={setText} />}
      {(goal !== undefined || list.steps > 0) && <PacePicker {...pace} onChange={setPace} />}

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>{t.common.cancel}</Button>
        <Button type="submit" variant="primary">
          {t.common.save}
        </Button>
      </div>
    </form>
  )
}
