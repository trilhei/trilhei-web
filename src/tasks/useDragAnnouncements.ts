import { useRef } from 'react'
import { useLanguage } from '../language/languageContext'
import type { Active, Announcements, Over } from '@dnd-kit/core'
import type { Place } from '../language/en/tasks'

type Drag = { active: Active; over: Over | null }

type Options = {
  nameOf: (id: string) => string | undefined
  // Onde o item está antes de ser solto
  placeOf: (id: string) => Place
  // Onde ele fica se for solto agora. Sem um lugar válido, ele volta para onde estava
  destinationOf: (drag: Drag) => Place | null
}

// O que o leitor de tela diz ao arrastar. Sem isto, a biblioteca diz o código interno do item
export function useDragAnnouncements({ nameOf, placeOf, destinationOf }: Options) {
  const { t } = useLanguage()
  // Ao pegar, a biblioteca avisa logo em seguida que o item está sobre ele mesmo, e isso calaria o primeiro aviso
  const justPickedUp = useRef(false)

  // Outra aba pode apagar o item durante o arraste
  const say = ({ active }: Pick<Drag, 'active'>, text: (name: string, id: string) => string) => {
    const id = String(active.id)
    const name = nameOf(id)
    return name === undefined ? undefined : text(name, id)
  }

  const announcements: Announcements = {
    onDragStart(drag) {
      justPickedUp.current = true
      return say(drag, (name, id) => t.tasks.pickedUp(name, placeOf(id)))
    },
    onDragOver(drag) {
      const first = justPickedUp.current
      justPickedUp.current = false
      if (first && drag.over?.id === drag.active.id) return undefined
      return say(drag, (name) => {
        const place = destinationOf(drag)
        return place === null ? t.tasks.staysInPlace(name) : t.tasks.movedOver(name, place)
      })
    },
    onDragEnd: (drag) =>
      say(drag, (name, id) => {
        const place = destinationOf(drag)
        return place === null ? t.tasks.wentBack(name, placeOf(id)) : t.tasks.dropped(name, place)
      }),
    onDragCancel: (drag) => say(drag, (name, id) => t.tasks.wentBack(name, placeOf(id))),
  }

  return { announcements, screenReaderInstructions: { draggable: t.tasks.dragInstructions } }
}
