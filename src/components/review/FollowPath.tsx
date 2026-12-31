import { useEffect, useRef, useState } from 'react'
import Button from '../Button'
import { SHEET } from '../sheet'
import PeriodPicker from '../goals/PeriodPicker'
import PacePicker from '../goals/PacePicker'
import { conceptStatus, pathName } from '../../cards/paths'
import { SUGGESTED_PACE, endOfPeriod, normalizePace } from '../../goals/model'
import { useLanguage } from '../../language/languageContext'
import type { Card } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { GoalDraft } from '../../goals/model'
import type { Path } from '../../cards/paths'
import type { GoalPeriod } from '../../goals/model'
import type { SyntheticEvent } from 'react'

type Props = {
  path: Path
  cards: Card[]
  cardReviews: CardReviews
  today: string
  onSave: (goal: GoalDraft) => void
  onCancel: () => void
}

export default function FollowPath({ path, cards, cardReviews, today, onSave, onCancel }: Props) {
  const { language, t } = useLanguage()
  const concepts = path.concepts.map((concept) => ({
    ...concept,
    status: conceptStatus(concept, cards, cardReviews),
  }))
  const [{ period, end }, setPeriod] = useState<{ period: GoalPeriod; end: string }>({
    period: 'month',
    end: endOfPeriod('month', false, today),
  })
  const [pace, setPace] = useState(SUGGESTED_PACE)
  const [marked, setMarked] = useState(() => concepts.filter(({ status }) => status !== 'solid').map(({ id }) => id))
  const [missing, setMissing] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  // O botão que abriu o formulário sai da tela, e sem isto o teclado voltaria para o topo da página
  useEffect(() => formRef.current?.focus(), [])

  function toggle(id: string) {
    setMarked(marked.includes(id) ? marked.filter((other) => other !== id) : [...marked, id])
    setMissing(false)
  }

  function save(event: SyntheticEvent) {
    event.preventDefault()
    const chosenItems = concepts.filter(({ id }) => marked.includes(id))
    if (chosenItems.length === 0) {
      setMissing(true)
      return
    }
    onSave({
      name: pathName(path, language),
      pathId: path.id,
      period,
      next: end === endOfPeriod(period, true, today),
      pace: normalizePace(pace),
      modules: [{ name: '', steps: chosenItems.map(({ id, theme }) => ({ title: theme, conceptId: id })) }],
    })
  }

  return (
    <form
      ref={formRef}
      tabIndex={-1}
      aria-label={t.review.followPath}
      onSubmit={save}
      className={`${SHEET} space-y-4 p-4 outline-none sm:p-5`}
    >
      <PeriodPicker period={period} end={end} today={today} onChange={setPeriod} />

      <fieldset className="min-w-0">
        <legend className="mb-1 text-sm font-medium text-tinta-fraca">{t.review.topics}</legend>
        {concepts.map(({ id, theme, status }) => (
          <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
            <input
              type="checkbox"
              className="h-5 w-5 shrink-0 accent-folha"
              checked={marked.includes(id)}
              onChange={() => toggle(id)}
            />
            <span lang="pt-BR" className="min-w-0 flex-1 break-words">
              {theme}
            </span>
            {status !== 'new' && <span className="shrink-0 text-sm text-tinta-fraca">{t.common.statuses[status]}</span>}
          </label>
        ))}
        {missing && (
          <p role="alert" className="mt-1 text-sm text-tomate-escuro">
            {t.review.topicMissing}
          </p>
        )}
      </fieldset>

      <PacePicker {...pace} onChange={setPace} />

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>{t.common.cancel}</Button>
        <Button type="submit" variant="primary">
          {t.common.save}
        </Button>
      </div>
    </form>
  )
}
