import { Link } from 'react-router-dom'
import CompleteCircle from '../CompleteCircle'
import { stepsOf } from '../../goals/model'
import { paceText } from '../../goals/pace'
import { endText, progress } from './labels'
import type { Goal } from '../../goals/model'

type Props = { goal: Goal; today: string; onToggle: () => void }

export default function GoalCard({ goal, today, onToggle }: Props) {
  const etapas = stepsOf(goal)
  const completed = goal.concluidaEm !== null
  const infos = [
    etapas.length > 0 && progress(etapas),
    etapas.length > 0 && !completed && goal.ritmo !== null && paceText(goal.ritmo),
    !completed && endText(goal, today),
  ].filter((info) => typeof info === 'string')

  return (
    <li className="flex items-center">
      {etapas.length === 0 && <CompleteCircle titulo={goal.nome} done={completed} onClick={onToggle} />}
      <Link
        to={`/goals/${encodeURIComponent(goal.id)}`}
        className={`min-w-0 flex-1 rounded-lg py-2.5 pr-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta ${
          etapas.length > 0 ? 'pl-3' : ''
        }`}
      >
        <span
          className={`block break-words font-medium leading-snug ${completed ? 'text-tinta-fraca line-through' : ''}`}
        >
          {goal.nome}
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
