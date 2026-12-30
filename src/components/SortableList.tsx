import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { DragEndEvent } from '@dnd-kit/core'
import SortableItem from './SortableItem'
import { useSensoresDeArraste } from './arraste'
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
  const sensors = useSensoresDeArraste()

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = items.findIndex((item) => item.id === active.id)
    const to = items.findIndex((item) => item.id === over.id)
    onMove(from, to)
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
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
