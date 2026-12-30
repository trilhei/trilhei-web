import { useState } from 'react'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { GripVerticalIcon } from 'lucide-react'
import SecaoDoDia from './SecaoDoDia'
import LinhaDaRevisao from './review/LinhaDaRevisao'
import TaskCard from './TaskCard'
import { colisaoEntreSecoes, coordenadasEntreSecoes, destinoDoArraste, useSensoresDeArraste } from './arraste'
import { BOTAO_DE_ICONE, FOLHA } from './folha'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'
import { completedBefore, completedByDay, isInToday, todayProgress, todayBadge } from '../tasks/today'
import type { Neighbors } from '../tasks/planning'
import type { DragMoveEvent, UniqueIdentifier } from '@dnd-kit/core'
import type { DropTarget } from './arraste'
import type { Progress } from './TaskCard'
import type { Task } from '../tasks/model'
import type { DaySection } from '../tasks/planning'

type Target = DropTarget & { mudaDeSecao: boolean }

const mesmoAlvo = (a: Target | null, b: Target | null) =>
  a?.section === b?.section && a?.beforeId === b?.beforeId && a?.afterId === b?.afterId

type TasksProps = {
  tasks: Task[]
  paraRevisar?: number
  andamentoDe: (id: string) => Progress | null
  metaDe: (task: Task) => string | null
  onTaskClick: (id: string) => void
  onPlan: (id: string, section: DaySection, neighbors?: Neighbors) => void
}

function Tasks({ tasks, paraRevisar = 0, andamentoDe, metaDe, onTaskClick, onPlan }: TasksProps) {
  const now = useNow()
  const sensors = useSensoresDeArraste(coordenadasEntreSecoes)
  const [verConcluidas, setVerConcluidas] = useState(false)
  const [arrastada, setArrastada] = useState<UniqueIdentifier | null>(null)
  const [alvo, setAlvo] = useState<Target | null>(null)

  const review = paraRevisar > 0 && <LinhaDaRevisao total={paraRevisar} />

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <p className={`${FOLHA} p-6 text-center text-tinta-fraca`}>No tasks yet. Add your first one above!</p>
        {review && (
          <section aria-labelledby="today" className="space-y-2">
            <h2 id="today" className="px-1 text-lg font-semibold">
              Today
            </h2>
            {review}
          </section>
        )}
      </div>
    )
  }

  const today = localDay(now)
  const ofToday = tasks.filter((task) => isInToday(task, today))
  const antigas = tasks.filter((task) => completedBefore(task, today))
  const others = tasks.filter((task) => !isInToday(task, today) && !completedBefore(task, today))
  const secoes = { today: ofToday.map(({ id }) => id), depois: others.map(({ id }) => id) }
  const emArraste = tasks.find((task) => task.id === arrastada)
  const arrastandoAberta = emArraste !== undefined && !emArraste.iscompleted
  const temOutrasAbertas = arrastandoAberta || others.some((task) => !task.iscompleted)

  function destino(event: DragMoveEvent): Target | null {
    const encontrado = destinoDoArraste(event, secoes)
    if (encontrado === null) return null
    const mudaDeSecao = !secoes[encontrado.section].includes(String(event.active.id))
    const concluida = tasks.some((task) => task.id === event.active.id && task.iscompleted)
    return mudaDeSecao && concluida ? null : { ...encontrado, mudaDeSecao }
  }

  function mostrarAlvo(event: DragMoveEvent) {
    const newItem = destino(event)
    const visivel = newItem?.mudaDeSecao ? newItem : null
    setAlvo((current) => (mesmoAlvo(current, visivel) ? current : visivel))
  }

  function terminar() {
    setArrastada(null)
    setAlvo(null)
  }

  function release(event: DragMoveEvent) {
    const newItem = destino(event)
    if (newItem !== null) onPlan(String(event.active.id), newItem.section, newItem)
    terminar()
  }

  function cartao(task: Task) {
    return (
      <TaskCard
        task={task}
        now={now}
        today={today}
        andamento={andamentoDe(task.id)}
        selo={todayBadge(task, today)}
        goal={metaDe(task)}
        onToggle={onTaskClick}
        onPlan={onPlan}
      />
    )
  }

  const alvoEm = (section: DaySection) => (alvo?.section === section ? alvo : null)

  return (
    <div className="flex flex-col gap-5">
      <DndContext
        sensors={sensors}
        collisionDetection={colisaoEntreSecoes}
        onDragStart={({ active }) => setArrastada(active.id)}
        onDragMove={mostrarAlvo}
        onDragOver={mostrarAlvo}
        onDragEnd={release}
        onDragCancel={terminar}
      >
        {(ofToday.length > 0 || temOutrasAbertas || review) && (
          <SecaoDoDia
            section="today"
            titulo="Today"
            resumo={ofToday.length > 0 ? todayProgress(ofToday) : null}
            convite={temOutrasAbertas ? 'Drag a task here, or tap its sun, to do it today.' : null}
            tasks={ofToday}
            alvo={alvoEm('today')}
            renderTask={cartao}
          >
            {review}
          </SecaoDoDia>
        )}

        {(others.length > 0 || arrastandoAberta) && (
          <SecaoDoDia
            section="depois"
            titulo={temOutrasAbertas ? 'Later' : 'Done today'}
            convite="Drop here to do it later."
            tasks={others}
            alvo={alvoEm('depois')}
            renderTask={cartao}
          />
        )}

        <DragOverlay dropAnimation={null}>
          {emArraste && (
            <div aria-hidden="true" inert className="flex items-center rounded-xl bg-cartao opacity-90 shadow-lg">
              {cartao(emArraste)}
              <span className={BOTAO_DE_ICONE}>
                <GripVerticalIcon className="h-5 w-5" />
              </span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {antigas.length > 0 && (
        <details onToggle={(event) => setVerConcluidas(event.currentTarget.open)}>
          <summary className="cursor-pointer rounded-lg px-1 py-2 font-medium text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
            Completed ({antigas.length})
          </summary>
          {verConcluidas && (
            <div className="space-y-4 pt-1">
              {completedByDay(antigas, today).map(({ label, items }) => (
                <section key={label} aria-label={label} className="space-y-2">
                  <h3 className="px-1 text-sm font-medium text-tinta-fraca">{label}</h3>
                  <ul className={`${FOLHA} px-1 py-1`}>
                    {items.map((task) => (
                      <li key={task.id} className="flex items-center">
                        {cartao(task)}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </details>
      )}
    </div>
  )
}

export default Tasks
