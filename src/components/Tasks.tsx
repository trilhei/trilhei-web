import { useRef, useState } from 'react'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { GripVerticalIcon } from 'lucide-react'
import TaskSection from './TaskSection'
import DueRows from './review/DueRows'
import TaskCard from './TaskCard'
import { collisionBetweenSections, coordinatesBetweenSections, dropTarget, useDragSensors } from './drag'
import { ICON_BUTTON, SHEET } from './sheet'
import { useNow } from '../hooks/useNow'
import { useLanguage } from '../language/languageContext'
import { localDay } from '../lib/dates'
import { completedBefore, completedByDay, isInToday, todayProgress, todayBadge } from '../tasks/today'
import { useDragAnnouncements } from '../tasks/useDragAnnouncements'
import type { Neighbors } from '../tasks/planning'
import type { DragMoveEvent, DragStartEvent, UniqueIdentifier } from '@dnd-kit/core'
import type { DropTarget } from './drag'
import type { TimerStatus } from './TaskCard'
import type { Task } from '../tasks/model'
import type { DaySection } from '../tasks/planning'

type DropEvent = Pick<DragMoveEvent, 'active' | 'over' | 'activatorEvent'>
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
  const { t, locale } = useLanguage()
  const now = useNow()
  const sensors = useDragSensors(coordinatesBetweenSections)
  const [showCompleted, setShowCompleted] = useState(false)
  const [dragged, setDragged] = useState<UniqueIdentifier | null>(null)
  const [target, setTarget] = useState<Target | null>(null)
  // Os avisos não recebem o evento, que diz se o arraste é pelo teclado ou pelo ponteiro
  const activator = useRef<Event | null>(null)

  const review = dueCount + dueBlanks > 0 && <DueRows cards={dueCount} blanks={dueBlanks} />

  const today = localDay(now)
  const ofToday = tasks.filter((task) => isInToday(task, today))
  const oldOnes = tasks.filter((task) => completedBefore(task, today))
  const others = tasks.filter((task) => !isInToday(task, today) && !completedBefore(task, today))
  const sections = { today: ofToday.map(({ id }) => id), later: others.map(({ id }) => id) }
  const dragging = tasks.find((task) => task.id === dragged)
  const draggingOpen = dragging !== undefined && !dragging.completed
  const hasOtherOpen = draggingOpen || others.some((task) => !task.completed)
  const laterTitle = hasOtherOpen ? t.tasks.later : t.tasks.doneToday
  const titleOf = { today: t.common.today, later: laterTitle }

  function destination(event: DropEvent): Target | null {
    const found = dropTarget(event, sections)
    if (found === null) return null
    const changesSection = !sections[found.section].includes(String(event.active.id))
    const completed = tasks.some((task) => task.id === event.active.id && task.completed)
    return changesSection && completed ? null : { ...found, changesSection }
  }

  function placeOf(id: string) {
    const section = sections.today.includes(id) ? 'today' : 'later'
    const ids = sections[section]
    return { section: titleOf[section], position: ids.indexOf(id) + 1, total: ids.length }
  }

  const accessibility = useDragAnnouncements({
    nameOf: (id) => [...ofToday, ...others].find((task) => task.id === id)?.title,
    placeOf,
    destinationOf({ active, over }) {
      const id = String(active.id)
      if (over?.id === id) return placeOf(id)
      const found = activator.current && destination({ active, over, activatorEvent: activator.current })
      if (!found) return null
      const others = sections[found.section].filter((other) => other !== id)
      const position = found.afterId === null ? 1 : others.indexOf(found.afterId) + 2
      return { section: titleOf[found.section], position, total: others.length + 1 }
    },
  })

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <p className={`${SHEET} p-6 text-center text-tinta-fraca`}>{t.tasks.noTasks}</p>
        {review && (
          <section aria-labelledby="today" className="space-y-2">
            <h2 id="today" className="px-1 text-lg font-semibold">
              {t.common.today}
            </h2>
            {review}
          </section>
        )}
      </div>
    )
  }

  function showTarget(event: DragMoveEvent) {
    const newItem = destination(event)
    const visible = newItem?.changesSection ? newItem : null
    setTarget((current) => (sameTarget(current, visible) ? current : visible))
  }

  function pickUp({ active, activatorEvent }: DragStartEvent) {
    activator.current = activatorEvent
    setDragged(active.id)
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
        badge={todayBadge(task, today, t)}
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
        accessibility={accessibility}
        onDragStart={pickUp}
        onDragMove={showTarget}
        onDragOver={showTarget}
        onDragEnd={release}
        onDragCancel={finish}
      >
        {(ofToday.length > 0 || hasOtherOpen || review) && (
          <TaskSection
            section="today"
            title={t.common.today}
            summary={ofToday.length > 0 ? todayProgress(ofToday, t) : null}
            invitation={hasOtherOpen ? t.tasks.dragToToday : null}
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
            title={laterTitle}
            invitation={t.tasks.dropForLater}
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
            {t.common.completedCount(oldOnes.length)}
          </summary>
          {showCompleted && (
            <div className="space-y-4 pt-1">
              {completedByDay(oldOnes, today, t, locale).map(({ label, items }) => (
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
