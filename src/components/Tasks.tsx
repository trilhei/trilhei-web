import { useState } from 'react'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { GripVerticalIcon } from 'lucide-react'
import TaskSection from './TaskSection'
import DueRows from './review/DueRows'
import TaskCard from './TaskCard'
import { collisionBetweenSections, coordinatesBetweenSections, dropTarget, useDragSensors } from './drag'
import { ICON_BUTTON, SHEET } from './sheet'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'
import { completedBefore, completedByDay, isInToday, todayProgress, todayBadge } from '../tasks/today'
import type { Neighbors } from '../tasks/planning'
import type { DragMoveEvent, UniqueIdentifier } from '@dnd-kit/core'
import type { DropTarget } from './drag'
import type { TimerStatus } from './TaskCard'
import type { Task } from '../tasks/model'
import type { DaySection } from '../tasks/planning'

type Target = DropTarget & { changesSection: boolean }

const sameTarget = (a: Target | null, b: Target | null) =>
  a?.section === b?.section && a?.beforeId === b?.beforeId && a?.afterId === b?.afterId

type TasksProps = {
  tasks: Task[]
  dueCount?: number
  dueBlanks?: number
  progressOf: (id: string) => TimerStatus | null
  goalOf: (task: Task) => string | null
  onTaskClick: (id: string) => void
  onPlan: (id: string, section: DaySection, neighbors?: Neighbors) => void
}

function Tasks({ tasks, dueCount = 0, dueBlanks = 0, progressOf, goalOf, onTaskClick, onPlan }: TasksProps) {
  const now = useNow()
  const sensors = useDragSensors(coordinatesBetweenSections)
  const [showCompleted, setShowCompleted] = useState(false)
  const [dragged, setDragged] = useState<UniqueIdentifier | null>(null)
  const [target, setTarget] = useState<Target | null>(null)

  const review = dueCount + dueBlanks > 0 && <DueRows cards={dueCount} blanks={dueBlanks} />

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <p className={`${SHEET} p-6 text-center text-tinta-fraca`}>No tasks yet. Add your first one above!</p>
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
  const oldOnes = tasks.filter((task) => completedBefore(task, today))
  const others = tasks.filter((task) => !isInToday(task, today) && !completedBefore(task, today))
  const sections = { today: ofToday.map(({ id }) => id), later: others.map(({ id }) => id) }
  const dragging = tasks.find((task) => task.id === dragged)
  const draggingOpen = dragging !== undefined && !dragging.completed
  const hasOtherOpen = draggingOpen || others.some((task) => !task.completed)

  function destination(event: DragMoveEvent): Target | null {
    const found = dropTarget(event, sections)
    if (found === null) return null
    const changesSection = !sections[found.section].includes(String(event.active.id))
    const completed = tasks.some((task) => task.id === event.active.id && task.completed)
    return changesSection && completed ? null : { ...found, changesSection }
  }

  function showTarget(event: DragMoveEvent) {
    const newItem = destination(event)
    const visible = newItem?.changesSection ? newItem : null
    setTarget((current) => (sameTarget(current, visible) ? current : visible))
  }

  function finish() {
    setDragged(null)
    setTarget(null)
  }

  function release(event: DragMoveEvent) {
    const newItem = destination(event)
    if (newItem !== null) onPlan(String(event.active.id), newItem.section, newItem)
    finish()
  }

  function card(task: Task) {
    return (
      <TaskCard
        task={task}
        now={now}
        today={today}
        progress={progressOf(task.id)}
        badge={todayBadge(task, today)}
        goal={goalOf(task)}
        onToggle={onTaskClick}
        onPlan={onPlan}
      />
    )
  }

  const targetIn = (section: DaySection) => (target?.section === section ? target : null)

  return (
    <div className="flex flex-col gap-5">
      <DndContext
        sensors={sensors}
        collisionDetection={collisionBetweenSections}
        onDragStart={({ active }) => setDragged(active.id)}
        onDragMove={showTarget}
        onDragOver={showTarget}
        onDragEnd={release}
        onDragCancel={finish}
      >
        {(ofToday.length > 0 || hasOtherOpen || review) && (
          <TaskSection
            section="today"
            title="Today"
            summary={ofToday.length > 0 ? todayProgress(ofToday) : null}
            invitation={hasOtherOpen ? 'Drag a task here, or tap its sun, to do it today.' : null}
            tasks={ofToday}
            target={targetIn('today')}
            renderTask={card}
          >
            {review}
          </TaskSection>
        )}

        {(others.length > 0 || draggingOpen) && (
          <TaskSection
            section="later"
            title={hasOtherOpen ? 'Later' : 'Done today'}
            invitation="Drop here to do it later."
            tasks={others}
            target={targetIn('later')}
            renderTask={card}
          />
        )}

        <DragOverlay dropAnimation={null}>
          {dragging && (
            <div aria-hidden="true" inert className="flex items-center rounded-xl bg-cartao opacity-90 shadow-lg">
              {card(dragging)}
              <span className={ICON_BUTTON}>
                <GripVerticalIcon className="h-5 w-5" />
              </span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {oldOnes.length > 0 && (
        <details onToggle={(event) => setShowCompleted(event.currentTarget.open)}>
          <summary className="cursor-pointer rounded-lg px-1 py-2 font-medium text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
            Completed ({oldOnes.length})
          </summary>
          {showCompleted && (
            <div className="space-y-4 pt-1">
              {completedByDay(oldOnes, today).map(({ label, items }) => (
                <section key={label} aria-label={label} className="space-y-2">
                  <h3 className="px-1 text-sm font-medium text-tinta-fraca">{label}</h3>
                  <ul className={`${SHEET} px-1 py-1`}>
                    {items.map((task) => (
                      <li key={task.id} className="flex items-center">
                        {card(task)}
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
