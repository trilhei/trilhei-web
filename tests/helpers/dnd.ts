import { act, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'

const ROW_HEIGHT = 40

function positionInList(element: Element) {
  const dragging = document.querySelector('li button[aria-pressed="true"][aria-label^="Drag"]')
  const copy = element.closest('[inert]') ?? element.querySelector(':scope > [inert]')
  const row = (copy ? dragging : element)?.closest('li, section')
  return row ? Array.from(document.querySelectorAll('li, section')).indexOf(row) : 0
}

export function fakeListLayout() {
  return vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const top = positionInList(this) * ROW_HEIGHT
    return {
      x: 0,
      y: top,
      top,
      left: 0,
      right: 300,
      bottom: top + ROW_HEIGHT,
      width: 300,
      height: ROW_HEIGHT,
      toJSON() {},
    }
  })
}

export async function pressKey(element: Element, code: string) {
  await act(async () => {
    fireEvent.keyDown(element, { code, key: code })
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

export async function moveWithKeyboard(handle: HTMLElement, stepCount: number) {
  handle.focus()
  await pressKey(handle, 'Space')
  const arrow = stepCount > 0 ? 'ArrowDown' : 'ArrowUp'
  for (let i = 0; i < Math.abs(stepCount); i += 1) {
    await pressKey(handle, arrow)
  }
  await pressKey(handle, 'Space')
}
