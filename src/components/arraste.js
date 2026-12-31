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
import { arrayMove } from '../lib/arrayMove'

export function useSensoresDeArraste(coordinateGetter = sortableKeyboardCoordinates) {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter }),
  )
}

const PREFIX = 'section-'

export const idDaSecao = (section) => `${PREFIX}${section}`

const ehSecao = ({ id, data }) => data.current?.section !== undefined && id === idDaSecao(data.current.section)
const secaoDe = ({ data }) => data.current?.section ?? data.current?.sortable?.containerId
const alcancavelPeloTeclado = (area) => !ehSecao(area) || data(area).vazia

function data(area) {
  return area.data.current
}

export function coordenadasEntreSecoes(event, { context, ...rest }) {
  const { droppableContainers } = context
  const areas = {
    get: (id) => droppableContainers.get(id),
    getEnabled: () => droppableContainers.getEnabled().filter(alcancavelPeloTeclado),
  }
  return sortableKeyboardCoordinates(event, { ...rest, context: { ...context, droppableContainers: areas } })
}

export function colisaoEntreSecoes(args) {
  const areas = args.droppableContainers
  if (args.pointerCoordinates === null) {
    return closestCenter({ ...args, droppableContainers: areas.filter(alcancavelPeloTeclado) })
  }

  const doPonteiro = pointerWithin(args).map(({ id }) => areas.find((area) => area.id === id))
  const alvo = doPonteiro.find((area) => !ehSecao(area)) ?? doPonteiro[0]
  if (alvo === undefined) return []
  if (!ehSecao(alvo) || data(alvo).vazia) return [{ id: alvo.id }]
  const daSecao = areas.filter((area) => !ehSecao(area) && secaoDe(area) === data(alvo).section)
  return closestCenter({ ...args, droppableContainers: daSecao })
}

const neighbors = (ids, id) => {
  const index = ids.indexOf(id)
  return { beforeId: ids[index + 1] ?? null, afterId: ids[index - 1] ?? null }
}

const meio = (area) => area.top + area.height / 2

export function destinoDoArraste({ active, over, activatorEvent }, secoes) {
  if (over === null) return null
  const secaoCom = (id) => Object.keys(secoes).find((section) => secoes[section].includes(id))
  const origem = secaoCom(active.id)
  const destino = Object.keys(secoes).find((section) => idDaSecao(section) === over.id) ?? secaoCom(over.id)
  if (origem === undefined || destino === undefined) return null

  const ids = secoes[destino]
  const alvo = ids.indexOf(over.id)
  if (origem === destino) {
    if (alvo === -1 || active.id === over.id) return null
    return { section: destino, ...neighbors(arrayMove(ids, ids.indexOf(active.id), alvo), active.id) }
  }
  if (alvo === -1) return { section: destino, beforeId: null, afterId: null }

  const peloTeclado = activatorEvent.type === 'keydown'
  const depois = !peloTeclado && meio(active.rect.current.translated) > meio(over.rect)
  const index = alvo + (depois ? 1 : 0)
  return { section: destino, ...neighbors([...ids.slice(0, index), active.id, ...ids.slice(index)], active.id) }
}
