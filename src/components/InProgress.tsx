import { Link } from 'react-router-dom'
import { CheckIcon, PauseIcon, PlayIcon } from 'lucide-react'
import Ticks from './Ticks'
import { REVIEW } from '../focuses/reviewFocus'
import { useLanguage } from '../language/languageContext'
import { durationOf, formatMmSs, currentStep, startLabel } from '../pomodoro/pomodoro'
import { usePomodoro } from '../pomodoro/usePomodoro'
import { useTasks } from '../tasks/TasksContext'
import type { FocusTarget } from '../focuses/reviewFocus'
import type { Texts } from '../language/en'
import type { TimerState } from '../pomodoro/pomodoro'

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-painel-texto'
const BUTTON = `flex min-h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-sm font-semibold transition-colors ${FOCUS_RING}`

function status(state: TimerState, t: Texts) {
  if (state.period !== 'focus') return t.focus.periods[state.period]
  return state.running ? t.focus.focusNow : t.focus.statuses.focus.paused
}

type Props = { task: FocusTarget }

export default function InProgress({ task }: Props) {
  const { t } = useLanguage()
  const { state, remainingMs, start, pause, endSession } = usePomodoro(task)
  const { toggleTask, toggleSubtask } = useTasks()
  const fromReview = task.id === REVIEW.id
  const step = task.subtasks.findIndex((sub) => !sub.done)
  const current = task.subtasks[step]
  const focused = state.period === 'focus'
  const Icon = state.running ? PauseIcon : PlayIcon
  const taskLink = (
    <Link
      to={fromReview ? '/review' : `/task/${encodeURIComponent(task.id)}`}
      className={`rounded underline-offset-4 hover:underline ${FOCUS_RING}`}
    >
      {fromReview ? t.common.review : task.title}
    </Link>
  )

  return (
    <aside
      aria-label={t.common.inProgress}
      className={`fixed inset-x-3 bottom-3 z-20 rounded-2xl p-4 text-painel-texto lg:sticky lg:inset-auto lg:top-6 lg:w-full lg:max-w-80 lg:p-5 ${
        focused ? 'bg-painel' : 'bg-painel-descanso'
      }`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-painel-fraco">{status(state, t)}</p>
        <p role="timer" className="text-2xl font-semibold leading-none tabular-nums">
          {formatMmSs(remainingMs)}
        </p>
      </div>

      <h2 className="mt-1 line-clamp-2 break-words text-lg font-semibold leading-snug lg:mt-3 lg:line-clamp-4 lg:text-2xl">
        {step === -1 ? taskLink : currentStep(task)}
      </h2>
      {step !== -1 && (
        <div className="flex items-baseline justify-between gap-3 text-sm text-painel-fraco lg:mt-1">
          <p className="truncate">{taskLink}</p>
          <p className="shrink-0">{t.focus.stepOf(step + 1, task.subtasks.length)}</p>
        </div>
      )}
      {step === -1 && task.subtasks.length > 0 && <p className="text-sm text-painel-fraco">{t.focus.stepsCompleted}</p>}

      <Ticks
        durationMs={durationOf(state)}
        remainingMs={remainingMs}
        tone={focused ? 'focusInDark' : 'restInDark'}
        className="my-3 h-5 lg:my-5 lg:h-7"
      />

      <div className="flex flex-wrap gap-2">
        {fromReview ? (
          <button
            type="button"
            onClick={endSession}
            className={`${BUTTON} bg-painel-texto/10 hover:bg-painel-texto/20`}
          >
            {focused ? t.focus.endFocus : t.focus.endBreak}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => (current === undefined ? toggleTask(task.id) : toggleSubtask(task.id, current.id))}
            className={`${BUTTON} bg-painel-texto/10 hover:bg-painel-texto/20`}
          >
            <CheckIcon className="h-4 w-4" aria-hidden="true" />
            {step === -1 ? t.focus.completeTask : t.focus.completeStep}
          </button>
        )}
        <button
          type="button"
          onClick={state.running ? pause : start}
          className={`${BUTTON} bg-painel-texto text-painel hover:bg-painel-fraco`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {state.running ? t.common.pause : startLabel(state, t)}
        </button>
      </div>
    </aside>
  )
}
