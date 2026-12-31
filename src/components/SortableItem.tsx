import { useSortable } from '@dnd-kit/sortable'
import { GripVerticalIcon } from 'lucide-react'
import { useLanguage } from '../language/languageContext'
import { ICON_BUTTON } from './sheet'
import type { ReactNode } from 'react'

const toCss = (t: { x: number; y: number } | null) => (t ? `translate3d(${t.x}px, ${t.y}px, 0)` : undefined)

const ROW =
  'relative before:pointer-events-none before:absolute before:inset-x-3 before:h-0.5 before:rounded-full before:bg-destaque'
const PLACEMENT = { before: `${ROW} before:-top-px`, later: `${ROW} before:-bottom-px` }

const DRAGGING = {
  direct: 'relative z-10 rounded-xl bg-cartao shadow-lg',
  withCopy: 'opacity-30',
}

type Props = {
  id: string
  label: string
  className?: string
  marker?: 'before' | 'later' | null
  dragStyle?: 'direct' | 'withCopy'
  children: ReactNode
}

export default function SortableItem({
  id,
  label,
  className = '',
  marker = null,
  dragStyle = 'direct',
  children,
}: Props) {
  const { t } = useLanguage()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    attributes: { roleDescription: t.tasks.sortable },
  })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: toCss(transform), transition }}
      className={`flex items-center ${isDragging ? DRAGGING[dragStyle] : ''} ${
        marker ? PLACEMENT[marker] : ''
      } ${className}`}
    >
      {children}
      <button
        type="button"
        ref={setActivatorNodeRef}
        aria-label={t.tasks.drag(label)}
        className={`${ICON_BUTTON} touch-none cursor-grab active:cursor-grabbing`}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="h-5 w-5" aria-hidden="true" />
      </button>
    </li>
  )
}
