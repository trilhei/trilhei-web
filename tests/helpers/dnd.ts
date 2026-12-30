import { act, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'

const ALTURA = 40

function posicaoNaLista(elemento: Element) {
  const dragging = document.querySelector('li button[aria-pressed="true"][aria-label^="Drag"]')
  const copy = elemento.closest('[inert]') ?? elemento.querySelector(':scope > [inert]')
  const row = (copy ? dragging : elemento)?.closest('li, section')
  return row ? Array.from(document.querySelectorAll('li, section')).indexOf(row) : 0
}

export function simularLayoutDeLista() {
  return vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const top = posicaoNaLista(this) * ALTURA
    return { x: 0, y: top, top, left: 0, right: 300, bottom: top + ALTURA, width: 300, height: ALTURA, toJSON() {} }
  })
}

export async function teclar(elemento: Element, code: string) {
  await act(async () => {
    fireEvent.keyDown(elemento, { code, key: code })
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

export async function moverPeloTeclado(alca: HTMLElement, passos: number) {
  alca.focus()
  await teclar(alca, 'Space')
  const arrow = passos > 0 ? 'ArrowDown' : 'ArrowUp'
  for (let i = 0; i < Math.abs(passos); i += 1) {
    await teclar(alca, arrow)
  }
  await teclar(alca, 'Space')
}
