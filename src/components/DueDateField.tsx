import { useLanguage } from '../language/languageContext'
import { REPETITIONS } from '../tasks/dueDate'
import type { Repetition } from '../tasks/dueDate'

const field =
  'min-h-10 w-full rounded-xl border border-borda bg-cartao px-3 text-tinta focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta'

type Props = {
  dueDate: string | null
  repeat: Repetition | null
  onDueChange: (day: string | null) => void
  onRepeatChange: (repeat: Repetition | null) => void
}

export default function DueDateField({ dueDate, repeat, onDueChange, onRepeatChange }: Props) {
  const { t } = useLanguage()
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <div className="mb-1 flex items-center justify-between text-sm">
          <label htmlFor="due" className="font-medium text-tinta-fraca">
            {t.tasks.dueDate}
          </label>
          {dueDate && (
            <button
              type="button"
              className="-my-3 min-h-10 rounded-lg text-tinta-fraca underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
              onClick={() => onDueChange(null)}
            >
              {t.tasks.removeDueDate}
            </button>
          )}
        </div>
        <input
          id="due"
          type="date"
          max="9999-12-31"
          value={dueDate ?? ''}
          onChange={(event) => onDueChange(event.target.value || null)}
          className={field}
        />
      </div>

      {dueDate && (
        <div>
          <label htmlFor="repeat" className="mb-1 block text-sm font-medium text-tinta-fraca">
            {t.tasks.repeat}
          </label>
          <select
            id="repeat"
            value={repeat ?? ''}
            onChange={(event) => onRepeatChange((event.target.value || null) as Repetition | null)}
            className={field}
          >
            <option value="">{t.tasks.noRepeat}</option>
            {REPETITIONS.map((value) => (
              <option key={value} value={value}>
                {t.tasks.repetitions[value]}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}
