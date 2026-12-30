import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderApp } from '../../helpers/renderApp'

const barra = () => within(screen.getByRole('navigation', { name: 'Main' }))

describe('AppBar', () => {
  beforeEach(() => localStorage.clear())

  it('leva às partes do app com um toque e marca a atual', async () => {
    const { router } = renderApp('/')
    expect(
      barra()
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Tasks', 'Goals', 'Review', 'Summary'])
    for (const [nome, path] of [
      ['Goals', '/goals'],
      ['Review', '/review'],
      ['Summary', '/summary'],
      ['Tasks', '/'],
    ]) {
      await userEvent.click(barra().getByRole('link', { name: nome }))
      expect(router.state.location.pathname).toBe(path)
      expect(barra().getByRole('link', { current: 'page' })).toHaveTextContent(nome)
    }
  })

  it('a engrenagem guarda só as configurações, em qualquer parte', async () => {
    for (const path of ['/', '/goals', '/review', '/summary']) {
      const { unmount } = renderApp(path)
      await userEvent.click(screen.getByRole('button', { name: 'Settings' }))
      const menu = within(screen.getByRole('group', { name: 'Settings' }))
      expect(menu.getAllByRole('link').map((link) => link.textContent)).toEqual(['About'])
      expect(menu.getByRole('button', { name: 'Export' })).toBeInTheDocument()
      unmount()
    }
  })

  it('a tela de uma tarefa não mostra a barra', () => {
    localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Read' }]))
    renderApp('/task/a')
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
  })
})
