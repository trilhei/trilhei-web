import { Link } from 'react-router-dom'
import { ClockIcon, SunIcon } from 'lucide-react'
import CirculoDeConcluir from './CirculoDeConcluir'
import PontoDePrioridade from './PontoDePrioridade'
import { BOTAO_DE_ICONE } from './folha'
import { daysPending } from '../lib/dates'
import { DEFAULT_FOCUS } from '../pomodoro/pomodoro'
import { isInToday } from '../tasks/today'
import { REPETITIONS, dueBadge } from '../tasks/dueDate'
import type { LucideIcon } from 'lucide-react'
import type { Task } from '../tasks/model'
import type { DaySection } from '../tasks/planning'

export type Progress = 'rodando' | 'pausada'

type Info = { texto: string; destaque?: boolean; nome?: boolean }

const ROTULO_ANDAMENTO: Record<Progress, string> = { rodando: 'In progress', pausada: 'Paused' }

type Destination = { section: DaySection; label: string; Icone: LucideIcon }

const IR_PARA: Record<DaySection, Destination> = {
  today: { section: 'today', label: 'Do today', Icone: SunIcon },
  depois: { section: 'depois', label: 'Move to Later', Icone: ClockIcon },
}

const comMinuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1)

type informacoesProps = {
  task: Task
  now: number
  today: string
  andamento: Progress | null
  selo: string | null
  goal: string | null
}

function informacoes({ task, now, today, andamento, selo, goal }: informacoesProps): Info[] {
  const prazo = dueBadge(task, today)
  const dias = task.todaySince || task.dueDate ? null : daysPending(task, now)
  return [
    andamento && { texto: ROTULO_ANDAMENTO[andamento], destaque: true },
    prazo && { texto: prazo.texto, destaque: prazo.texto === 'Overdue' },
    selo && { texto: selo },
    dias !== null && { texto: `Pending for ${dias} ${dias === 1 ? 'day' : 'days'}` },
    task.repeat && { texto: REPETITIONS[task.repeat] },
    task.focusMinutes !== DEFAULT_FOCUS && { texto: `${task.focusMinutes} min` },
    goal && { texto: goal, nome: true },
  ].filter((info) => typeof info === 'object' && info !== null)
}

type TaskCardProps = {
  task: Task
  now: number
  today: string
  andamento?: Progress | null
  selo?: string | null
  goal?: string | null
  onToggle: (id: string) => void
  onPlan: (id: string, section: DaySection) => void
}

export default function TaskCard({
  task,
  now,
  today,
  andamento = null,
  selo = null,
  goal = null,
  onToggle,
  onPlan,
}: TaskCardProps) {
  const mudanca = isInToday(task, today) ? IR_PARA.depois : IR_PARA.today
  const infos = informacoes({ task, now, today, andamento, selo, goal })

  return (
    <div className="flex min-w-0 flex-1 items-center">
      <CirculoDeConcluir titulo={task.title} feito={task.iscompleted} onClick={() => onToggle(task.id)} />

      <Link
        to={`/task/${encodeURIComponent(task.id)}`}
        className="min-w-0 flex-1 rounded-lg py-2.5 pr-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
      >
        <span
          className={`line-clamp-2 break-words font-medium leading-snug ${
            task.iscompleted ? 'text-tinta-fraca line-through' : 'text-tinta'
          }`}
        >
          {task.title}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-tinta-fraca">
          <PontoDePrioridade priority={task.priority} />
          {infos.map(({ texto, destaque, nome }, index) => (
            <span key={texto}>
              {index > 0 && ', '}
              <span className={destaque ? 'font-semibold text-tomate-escuro' : ''}>
                {index > 0 && !nome ? comMinuscula(texto) : texto}
              </span>
            </span>
          ))}
        </span>
      </Link>

      {!task.iscompleted && (
        <button
          type="button"
          aria-label={mudanca.label}
          title={mudanca.label}
          className={BOTAO_DE_ICONE}
          onClick={() => onPlan(task.id, mudanca.section)}
        >
          <mudanca.Icone className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
