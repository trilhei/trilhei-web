import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { DragEndEvent, UniqueIdentifier } from '@dnd-kit/core'
import SortableItem from './SortableItem'
import { useDragSensors } from './drag'
import { useDragAnnouncements } from '../tasks/useDragAnnouncements'
import type { ReactNode } from 'react'

type Props<T> = {
  items: T[]
  getLabel: (item: T) => string
  onMove: (from: number, to: number) => void
  renderItem: (item: T, index: number) => ReactNode
  className?: string
  itemClassName?: string
}

export default function SortableList<T extends { id: string }>({
  items,
  getLabel,
  onMove,
  renderItem,
  className = '',
  itemClassName = '',
}: Props<T>) {
  const sensors = useDragSensors()
  const indexOf = (id: UniqueIdentifier) => items.findIndex((item) => item.id === id)
  const placeOf = (id: UniqueIdentifier) => ({ position: indexOf(id) + 1, total: items.length })
  const accessibility = useDragAnnouncements({
    nameOf(id) {
      const item = items[indexOf(id)]
      return item && getLabel(item)
    },
    placeOf,
    destinationOf: ({ over }) => over && placeOf(over.id),
  })

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    onMove(indexOf(active.id), indexOf(over.id))
  }

  return (
    <DndContext
      sensors={sensors}
      accessibility={accessibility}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <ul className={className}>
          {items.map((item, index) => (
            <SortableItem key={item.id} id={item.id} label={getLabel(item)} className={itemClassName}>
              {renderItem(item, index)}
            </SortableItem>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}
