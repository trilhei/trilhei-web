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
  // O último lugar dito. Ao pegar, a biblioteca avisa em seguida que o item está sobre ele mesmo, e isso calaria o
  // primeiro aviso
  const lastPlace = useRef<string | undefined>(undefined)

  // O item pode sair da lista durante o arraste, por outra aba ou pela virada do dia
  const say = ({ active }: Pick<Drag, 'active'>, text: (name: string, id: string) => string) => {
    const id = String(active.id)
    const name = nameOf(id)
    return name === undefined ? undefined : text(name, id)
  }

  function follow(drag: Drag) {
    const text = say(drag, (name) => {
      const place = destinationOf(drag)
      return place === null ? t.tasks.staysInPlace(name) : t.tasks.movedOver(name, place)
    })
    if (text === lastPlace.current) return undefined
    lastPlace.current = text
    return text
  }

  const announcements: Announcements = {
    onDragStart(drag) {
      lastPlace.current = say(drag, (name, id) => t.tasks.movedOver(name, placeOf(id)))
      return say(drag, (name, id) => t.tasks.pickedUp(name, placeOf(id)))
    },
    // Com o ponteiro, o lugar também muda ao passar do meio do mesmo item
    onDragMove: (drag) => (drag.over === null ? undefined : follow(drag)),
    onDragOver: follow,
    onDragEnd: (drag) =>
      say(drag, (name, id) => {
        const place = destinationOf(drag)
        return place === null ? t.tasks.wentBack(name, placeOf(id)) : t.tasks.dropped(name, place)
      }),
    onDragCancel: (drag) => say(drag, (name, id) => t.tasks.wentBack(name, placeOf(id))),
  }

  return { announcements, screenReaderInstructions: { draggable: t.tasks.dragInstructions } }
}
