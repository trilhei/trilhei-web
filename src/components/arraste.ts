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
type AreaData = { section?: string; vazia?: boolean; sortable?: { containerId: UniqueIdentifier } }

export function useSensoresDeArraste(coordinateGetter = sortableKeyboardCoordinates) {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter }),
  )
}

const PREFIX = 'section-'

export const idDaSecao = (section: string) => `${PREFIX}${section}`

const data = (area: DroppableContainer): AreaData => area.data.current ?? {}

function ehSecao(area: DroppableContainer) {
  const { section } = data(area)
  return section !== undefined && area.id === idDaSecao(section)
}

const secaoDe = (area: DroppableContainer) => data(area).section ?? data(area).sortable?.containerId
const alcancavelPeloTeclado = (area: DroppableContainer) => !ehSecao(area) || Boolean(data(area).vazia)

export const coordenadasEntreSecoes: KeyboardCoordinateGetter = (event, { context, ...rest }) => {
  const { droppableContainers } = context
  const areas = {
    get: (id: UniqueIdentifier) => droppableContainers.get(id),
    getEnabled: () => droppableContainers.getEnabled().filter(alcancavelPeloTeclado),
  }
  return sortableKeyboardCoordinates(event, {
    ...rest,
    context: { ...context, droppableContainers: areas as typeof droppableContainers },
  })
}

export const colisaoEntreSecoes: CollisionDetection = (args): Collision[] => {
  const areas = args.droppableContainers
  if (args.pointerCoordinates === null) {
    return closestCenter({ ...args, droppableContainers: areas.filter(alcancavelPeloTeclado) })
  }

  const doPonteiro = pointerWithin(args)
    .map(({ id }) => areas.find((area) => area.id === id))
    .filter((area) => area !== undefined)
  const alvo = doPonteiro.find((area) => !ehSecao(area)) ?? doPonteiro[0]
  if (alvo === undefined) return []
  if (!ehSecao(alvo) || data(alvo).vazia) return [{ id: alvo.id }]
  const daSecao = areas.filter((area) => !ehSecao(area) && secaoDe(area) === data(alvo).section)
  return closestCenter({ ...args, droppableContainers: daSecao })
}

const neighbors = (ids: string[], id: string) => {
  const index = ids.indexOf(id)
  return { beforeId: ids[index + 1] ?? null, afterId: ids[index - 1] ?? null }
}

const meio = (area: { top: number; height: number }) => area.top + area.height / 2

export function destinoDoArraste(
  { active, over, activatorEvent }: Pick<DragEndEvent, 'active' | 'over' | 'activatorEvent'>,
  secoes: SectionIds,
): DropTarget | null {
  if (over === null) return null
  const nomes = Object.keys(secoes) as DaySection[]
  const activeId = String(active.id)
  const overId = String(over.id)
  const secaoCom = (id: string) => nomes.find((section) => secoes[section].includes(id))
  const origem = secaoCom(activeId)
  const destino = nomes.find((section) => idDaSecao(section) === overId) ?? secaoCom(overId)
  if (origem === undefined || destino === undefined) return null

  const ids = secoes[destino]
  const alvo = ids.indexOf(overId)
  if (origem === destino) {
    if (alvo === -1 || activeId === overId) return null
    return { section: destino, ...neighbors(arrayMove(ids, ids.indexOf(activeId), alvo), activeId) }
  }
  if (alvo === -1) return { section: destino, beforeId: null, afterId: null }

  const peloTeclado = activatorEvent.type === 'keydown'
  const { translated } = active.rect.current
  const depois = !peloTeclado && translated !== null && meio(translated) > meio(over.rect)
  const index = alvo + (depois ? 1 : 0)
  return { section: destino, ...neighbors([...ids.slice(0, index), activeId, ...ids.slice(index)], activeId) }
}
