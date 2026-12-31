import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { moveWithKeyboard, fakeListLayout } from '../../helpers/dnd'
import SortableList from '@/components/SortableList'
import { render } from '../../helpers/render'

const items = [
  { id: 'a', title: 'Primeiro' },
  { id: 'b', title: 'Segundo' },
  { id: 'c', title: 'Terceiro' },
]

function renderList(onMove = vi.fn()) {
  render(
    <SortableList
      items={items}
      getLabel={(item) => item.title}
      onMove={onMove}
      renderItem={(item) => <span>{item.title}</span>}
    />,
  )
  return onMove
}

describe('SortableList', () => {
  beforeEach(() => {
    fakeListLayout()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renderiza os itens na ordem recebida, cada um com sua alça', () => {
    renderList()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Primeiro', 'Segundo', 'Terceiro'])
    expect(screen.getByRole('button', { name: 'Drag: Segundo' })).toBeInTheDocument()
  })

  it('pelo teclado (Espaço, seta para baixo, Espaço) chama onMove(0, 1)', async () => {
    const onMove = renderList()
    await moveWithKeyboard(screen.getByRole('button', { name: 'Drag: Primeiro' }), 1)
    expect(onMove).toHaveBeenCalledWith(0, 1)
  })
})
