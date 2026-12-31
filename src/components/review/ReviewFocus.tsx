import { TimerIcon } from 'lucide-react'
import Button from '../Button'
import { REVIEW } from '../../focuses/reviewFocus'
import { useLanguage } from '../../language/languageContext'
import { timerStatus } from '../../pomodoro/notices'
import { formatMmSs, notStarted, startLabel } from '../../pomodoro/pomodoro'
import { usePomodoro } from '../../pomodoro/usePomodoro'

export default function ReviewFocus() {
  const { t } = useLanguage()
  const { state, remainingMs, start, pause, endSession } = usePomodoro(REVIEW)
  const focused = state.period === 'focus'

  return (
    <section aria-label={t.focus.timer} className="flex min-h-10 flex-wrap items-center gap-x-3 text-sm">
      {focused && notStarted(state) ? (
        <Button variant="subtle" className="-ml-2 px-3 hover:bg-apagado" onClick={start}>
          <TimerIcon className="h-4 w-4" aria-hidden="true" />
          {t.focus.focusFor(state.minutes)}
        </Button>
      ) : (
        <>
          <p role="timer" className="pl-1 text-base font-semibold tabular-nums">
            {formatMmSs(remainingMs)}
          </p>
          <p className="flex-1 text-tinta-fraca">{timerStatus(state, t)}</p>
          <div className="flex gap-1">
            <Button variant="subtle" className="px-3 hover:bg-apagado" onClick={state.running ? pause : start}>
              {state.running ? t.common.pause : startLabel(state, t)}
            </Button>
            <Button variant="subtle" className="px-3 hover:bg-apagado" onClick={endSession}>
              {focused ? t.focus.endFocus : t.focus.endBreak}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
