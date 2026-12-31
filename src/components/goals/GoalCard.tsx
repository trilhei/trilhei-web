import { Link } from 'react-router-dom'
import CompleteCircle from '../CompleteCircle'
import { stepsOf } from '../../goals/model'
import { paceText } from '../../goals/pace'
import { endText, progress } from './labels'
import { useLanguage } from '../../language/languageContext'
import type { Goal } from '../../goals/model'

type Props = { goal: Goal; today: string; onToggle: () => void }

export default function GoalCard({ goal, today, onToggle }: Props) {
  const { t, locale } = useLanguage()
  const steps = stepsOf(goal)
  const completed = goal.completedAt !== null
  const infos = [
    steps.length > 0 && progress(steps, t),
    steps.length > 0 && !completed && goal.pace !== null && paceText(goal.pace, t, locale),
    !completed && endText(goal, today, t, locale),
  ].filter((info) => typeof info === 'string')

  return (
    <li className="flex items-center">
      {steps.length === 0 && <CompleteCircle title={goal.name} done={completed} onClick={onToggle} />}
      <Link
        to={`/goals/${encodeURIComponent(goal.id)}`}
        className={`min-w-0 flex-1 rounded-lg py-2.5 pr-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta ${
          steps.length > 0 ? 'pl-3' : ''
        }`}
      >
        <span
          className={`block break-words font-medium leading-snug ${completed ? 'text-tinta-fraca line-through' : ''}`}
        >
          {goal.name}
        </span>
        {infos.map((info) => (
          <span key={info} className="block text-[13px] leading-snug text-tinta-fraca">
            {info}
          </span>
        ))}
      </Link>
    </li>
  )
}
