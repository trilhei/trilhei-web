import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type {
  Collision,
  CollisionDetection,
  DragEndEvent,
  DroppableContainer,
  KeyboardCoordinateGetter,
  UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove } from '../lib/arrayMove'
import type { DaySection } from '../tasks/planning'

export type DropTarget = { section: DaySection; beforeId: string | null; afterId: string | null }

// The ids of the tasks in each section of the page
export type SectionIds = Record<DaySection, string[]>

// A section says its name and if it is empty. A task says the list it is in
type AreaData = { section?: string; empty?: boolean; sortable?: { containerId: UniqueIdentifier } }

export function useDragSensors(coordinateGetter = sortableKeyboardCoordinates) {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter }),
  )
}

const PREFIX = 'section-'

export const sectionId = (section: string) => `${PREFIX}${section}`

const data = (area: DroppableContainer): AreaData => area.data.current ?? {}

function isSection(area: DroppableContainer) {
  const { section } = data(area)
  return section !== undefined && area.id === sectionId(section)
}

const sectionOf = (area: DroppableContainer) => data(area).section ?? data(area).sortable?.containerId
const reachableByKeyboard = (area: DroppableContainer) => !isSection(area) || Boolean(data(area).empty)

export const coordinatesBetweenSections: KeyboardCoordinateGetter = (event, { context, ...rest }) => {
  const { droppableContainers } = context
  const areas = {
    get: (id: UniqueIdentifier) => droppableContainers.get(id),
    getEnabled: () => droppableContainers.getEnabled().filter(reachableByKeyboard),
  }
  return sortableKeyboardCoordinates(event, {
    ...rest,
    context: { ...context, droppableContainers: areas as typeof droppableContainers },
  })
}

export const collisionBetweenSections: CollisionDetection = (args): Collision[] => {
  const areas = args.droppableContainers
  if (args.pointerCoordinates === null) {
    return closestCenter({ ...args, droppableContainers: areas.filter(reachableByKeyboard) })
  }

  const fromPointer = pointerWithin(args)
    .map(({ id }) => areas.find((area) => area.id === id))
    .filter((area) => area !== undefined)
  const target = fromPointer.find((area) => !isSection(area)) ?? fromPointer[0]
  if (target === undefined) return []
  if (!isSection(target) || data(target).empty) return [{ id: target.id }]
  const ofSection = areas.filter((area) => !isSection(area) && sectionOf(area) === data(target).section)
  return closestCenter({ ...args, droppableContainers: ofSection })
}

const neighbors = (ids: string[], id: string) => {
  const index = ids.indexOf(id)
  return { beforeId: ids[index + 1] ?? null, afterId: ids[index - 1] ?? null }
}

const middle = (area: { top: number; height: number }) => area.top + area.height / 2

export function dropTarget(
  { active, over, activatorEvent }: Pick<DragEndEvent, 'active' | 'over' | 'activatorEvent'>,
  sections: SectionIds,
): DropTarget | null {
  if (over === null) return null
  const nomes = Object.keys(sections) as DaySection[]
  const activeId = String(active.id)
  const overId = String(over.id)
  const sectionWith = (id: string) => nomes.find((section) => sections[section].includes(id))
  const source = sectionWith(activeId)
  const destination = nomes.find((section) => sectionId(section) === overId) ?? sectionWith(overId)
  if (source === undefined || destination === undefined) return null

  const ids = sections[destination]
  const target = ids.indexOf(overId)
  if (source === destination) {
    if (target === -1 || activeId === overId) return null
    return { section: destination, ...neighbors(arrayMove(ids, ids.indexOf(activeId), target), activeId) }
  }
  if (target === -1) return { section: destination, beforeId: null, afterId: null }

  const byKeyboard = activatorEvent.type === 'keydown'
  const { translated } = active.rect.current
  const later = !byKeyboard && translated !== null && middle(translated) > middle(over.rect)
  const index = target + (later ? 1 : 0)
  return { section: destination, ...neighbors([...ids.slice(0, index), activeId, ...ids.slice(index)], activeId) }
}
