import { fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeListLayout, pressKey } from '../../helpers/dnd'
import { renderApp } from '../../helpers/renderApp'
import type { Language } from '@/language/languages'

const TODAY = '2026-12-23'
const TASKS = [
  { id: 'id-1', title: 'Ler', todaySince: TODAY },
  { id: 'id-2', title: 'Correr', todaySince: TODAY },
  { id: 'id-3', title: 'Cozinhar' },
]
const STEPS = [
  { id: 'id-4', title: 'Comprar' },
  { id: 'id-5', title: 'Cortar' },
  { id: 'id-6', title: 'Assar' },
]

const announcement = () => document.querySelector('[id^="DndLiveRegion"]')!.textContent

async function pickUp(name: string) {
  const handle = screen.getByRole('button', { name })
  handle.focus()
  await pressKey(handle, 'Space')
  return handle
}

function openTasks(tasks: object[] = TASKS) {
  localStorage.setItem('tasks', JSON.stringify(tasks))
  return renderApp('/')
}

function openSteps(language?: Language) {
  localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Jantar', subtasks: STEPS }]))
  return renderApp('/task/a', { language })
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 23, 9) })
  fakeListLayout()
  localStorage.clear()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('avisos de arrastar uma tarefa', () => {
  it('diz o nome, a seção e a posição ao pegar, mover e soltar', async () => {
    openTasks()
    const handle = await pickUp('Drag: Ler')
    expect(announcement()).toBe('Picked up Ler: Today, position 1 of 2.')
    await pressKey(handle, 'ArrowDown')
    expect(announcement()).toBe('Ler: Today, position 2 of 2.')
    await pressKey(handle, 'ArrowUp')
    expect(announcement()).toBe('Ler: Today, position 1 of 2.')
    await pressKey(handle, 'ArrowDown')
    await pressKey(handle, 'Space')
    expect(announcement()).toBe('Dropped Ler: Today, position 2 of 2.')
  })

  it('conta a tarefa que chega de outra seção', async () => {
    openTasks()
    const handle = await pickUp('Drag: Cozinhar')
    expect(announcement()).toBe('Picked up Cozinhar: Later, position 1 of 1.')
    await pressKey(handle, 'ArrowUp')
    expect(announcement()).toBe('Cozinhar: Today, position 2 of 3.')
    await pressKey(handle, 'Space')
    expect(announcement()).toBe('Dropped Cozinhar: Today, position 2 of 3.')
    const titles = screen.getAllByRole('button', { name: /^Drag: / }).map((item) => item.getAttribute('aria-label'))
    expect(titles).toEqual(['Drag: Ler', 'Drag: Cozinhar', 'Drag: Correr'])
  })

  it('Esc diz que ela voltou, e para onde', async () => {
    openTasks()
    const handle = await pickUp('Drag: Ler')
    await pressKey(handle, 'ArrowDown')
    fireEvent.keyDown(handle, { code: 'Escape', key: 'Escape' })
    await vi.waitFor(() => expect(announcement()).toBe('Ler is back: Today, position 1 of 2.'))
  })

  it('uma concluída, que não troca de seção, ouve que fica no lugar', async () => {
    const completedAt = new Date(2026, 11, 23, 8).toISOString()
    openTasks([TASKS[0], { ...TASKS[2], completed: true, completedAt }, { id: 'id-7', title: 'Nadar' }])
    const handle = await pickUp('Drag: Cozinhar')
    await pressKey(handle, 'ArrowUp')
    expect(announcement()).toBe('Dropping here keeps Cozinhar in place.')
    await pressKey(handle, 'Space')
    expect(announcement()).toBe('Cozinhar is back: Later, position 1 of 2.')
  })
})

describe('avisos de arrastar uma etapa', () => {
  it('diz o nome e a posição ao pegar, mover e soltar', async () => {
    openSteps()
    const handle = await pickUp('Drag: Comprar')
    expect(announcement()).toBe('Picked up Comprar: position 1 of 3.')
    await pressKey(handle, 'ArrowDown')
    expect(announcement()).toBe('Comprar: position 2 of 3.')
    await pressKey(handle, 'Space')
    expect(announcement()).toBe('Dropped Comprar: position 2 of 3.')
  })

  it('em português, as instruções, a alça e os avisos também mudam', async () => {
    openSteps('pt')
    const handle = await pickUp('Arrastar: Assar')
    expect(handle).toHaveAttribute('aria-roledescription', 'arrastável')
    expect(handle).toHaveAccessibleDescription(/^Para pegar um item, aperte espaço\./)
    expect(announcement()).toBe('Você pegou Assar: posição 3 de 3.')
    await pressKey(handle, 'ArrowUp')
    expect(announcement()).toBe('Assar: posição 2 de 3.')
    await pressKey(handle, 'Space')
    expect(announcement()).toBe('Você soltou Assar: posição 2 de 3.')
  })

  it('em inglês, as instruções continuam as de antes', () => {
    openSteps()
    const handle = screen.getByRole('button', { name: 'Drag: Assar' })
    expect(handle).toHaveAttribute('aria-roledescription', 'sortable')
    expect(handle).toHaveAccessibleDescription(
      'To pick up a draggable item, press the space bar. While dragging, use the arrow keys to move the item. Press space again to drop the item in its new position, or press escape to cancel.',
    )
  })
})
