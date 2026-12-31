import { Link } from 'react-router-dom'
import { ClockIcon, SunIcon } from 'lucide-react'
import CompleteCircle from './CompleteCircle'
import PriorityDot from './PriorityDot'
import { ICON_BUTTON } from './sheet'
import { useLanguage } from '../language/languageContext'
import { daysPending } from '../lib/dates'
import { DEFAULT_FOCUS } from '../pomodoro/pomodoro'
import { isInToday } from '../tasks/today'
import { dueBadge } from '../tasks/dueDate'
import type { LucideIcon } from 'lucide-react'
import type { LanguageValue } from '../language/languageContext'
import type { Task } from '../tasks/model'
import type { DaySection } from '../tasks/planning'

export type TimerStatus = 'running' | 'paused'

type Info = { text: string; highlight?: boolean; name?: boolean }

type Destination = { section: DaySection; label: 'doToday' | 'moveToLater'; Icon: LucideIcon }

const GO_TO: Record<DaySection, Destination> = {
  today: { section: 'today', label: 'doToday', Icon: SunIcon },
  later: { section: 'later', label: 'moveToLater', Icon: ClockIcon },
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

type DetailsProps = Pick<LanguageValue, 't' | 'locale'> & {
  task: Task
  now: number
  today: string
  progress: TimerStatus | null
  badge: string | null
  goal: string | null
}

function details({ task, now, today, progress, badge, goal, t, locale }: DetailsProps): Info[] {
  const due = dueBadge(task, today, t, locale)
  const days = task.todaySince || task.dueDate ? null : daysPending(task, now)
  return [
    progress && { text: progress === 'running' ? t.common.inProgress : t.common.paused, highlight: true },
    due && { text: due.text, highlight: due.overdue },
    badge && { text: badge },
    days !== null && { text: t.tasks.pendingFor(days) },
    task.repeat && { text: t.tasks.repetitions[task.repeat] },
    task.focusMinutes !== DEFAULT_FOCUS && { text: t.common.minutes(task.focusMinutes) },
    goal && { text: goal, name: true },
  ].filter((info) => typeof info === 'object' && info !== null)
}

type TaskCardProps = {
  task: Task
  now: number
  today: string
  progress?: TimerStatus | null
  badge?: string | null
  goal?: string | null
  onToggle: (id: string) => void
  onPlan: (id: string, section: DaySection) => void
}

export default function TaskCard({
  task,
  now,
  today,
  progress = null,
  badge = null,
  goal = null,
  onToggle,
  onPlan,
}: TaskCardProps) {
  const { t, locale } = useLanguage()
  const change = isInToday(task, today) ? GO_TO.later : GO_TO.today
  const infos = details({ task, now, today, progress, badge, goal, t, locale })

  return (
    <div className="flex min-w-0 flex-1 items-center">
      <CompleteCircle title={task.title} done={task.completed} onClick={() => onToggle(task.id)} />

      <Link
        to={`/task/${encodeURIComponent(task.id)}`}
        className="min-w-0 flex-1 rounded-lg py-2.5 pr-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
      >
        <span
          className={`line-clamp-2 break-words font-medium leading-snug ${
            task.completed ? 'text-tinta-fraca line-through' : 'text-tinta'
          }`}
        >
          {task.title}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-tinta-fraca">
          <PriorityDot priority={task.priority} />
          {infos.map(({ text, highlight, name }, index) => (
            <span key={text}>
              {index > 0 && ', '}
              <span className={highlight ? 'font-semibold text-tomate-escuro' : ''}>
                {index > 0 && !name ? lowerFirst(text) : text}
              </span>
            </span>
          ))}
        </span>
      </Link>

      {!task.completed && (
        <button
          type="button"
          aria-label={t.tasks[change.label]}
          title={t.tasks[change.label]}
          className={ICON_BUTTON}
          onClick={() => onPlan(task.id, change.section)}
        >
          <change.Icon className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
