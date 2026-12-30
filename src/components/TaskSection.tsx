import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import SortableItem from './SortableItem'
import { sectionId } from './drag'
import { SHEET } from './sheet'
import type { DropTarget } from './drag'
import type { ReactNode } from 'react'
import type { Task } from '../tasks/model'
import type { DaySection } from '../tasks/planning'

function markOf(id: string, target: DropTarget | null) {
  if (target?.beforeId === id) return 'before'
  return target?.beforeId === null && target.afterId === id ? 'later' : null
}

type Props = {
  section: DaySection
  titulo: string
  summary?: ReactNode
  invitation: string | null
  tasks: Task[]
  target: DropTarget | null
  renderTask: (task: Task) => ReactNode
  children?: ReactNode
}

export default function TaskSection({
  section,
  titulo,
  summary = null,
  invitation,
  tasks,
  target,
  renderTask,
  children,
}: Props) {
  const empty = tasks.length === 0
  const { setNodeRef } = useDroppable({ id: sectionId(section), data: { section, empty } })

  return (
    <section ref={setNodeRef} aria-labelledby={section} className="space-y-2">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 id={section} className="text-lg font-semibold">
          {titulo}
        </h2>
        {summary && <p className="text-sm text-tinta-fraca">{summary}</p>}
      </div>
      {empty ? (
        invitation && (
          <p
            className={`rounded-2xl border-2 border-dashed px-4 py-4 text-sm ${
              target ? 'border-destaque bg-cartao text-tinta' : 'border-apagado text-tinta-fraca'
            }`}
          >
            {invitation}
          </p>
        )
      ) : (
        <SortableContext id={section} items={tasks.map(({ id }) => id)} strategy={verticalListSortingStrategy}>
          <ul className={`${SHEET} px-1 py-1 ${target ? 'outline outline-2 outline-tinta' : ''}`}>
            {tasks.map((task) => (
              <SortableItem
                key={task.id}
                id={task.id}
                label={task.title}
                marker={markOf(task.id, target)}
                dragStyle="withCopy"
              >
                {renderTask(task)}
              </SortableItem>
            ))}
          </ul>
        </SortableContext>
      )}
      {children}
    </section>
  )
}
