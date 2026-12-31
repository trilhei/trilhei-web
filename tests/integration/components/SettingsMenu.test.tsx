import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderApp } from '../../helpers/renderApp'

const gear = () => screen.getByRole('button', { name: 'Settings' })
const menu = () => screen.queryByRole('group', { name: 'Settings' })

describe('menu da engrenagem', () => {
  beforeEach(() => localStorage.clear())

  it('começa fechado, abre sem trocar de página e fecha no segundo clique', async () => {
    const { router } = renderApp('/')
    expect(menu()).toBeNull()
    expect(gear()).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(gear())
    expect(within(menu()!).getByRole('button', { name: 'Export' })).toBeInTheDocument()
    expect(within(menu()!).getByLabelText('Import')).toBeInTheDocument()
    expect(gear()).toHaveAttribute('aria-expanded', 'true')
    expect(router.state.location.pathname).toBe('/')
    await userEvent.click(gear())
    expect(menu()).toBeNull()
  })

  it('clicar fora fecha, e clicar dentro não', async () => {
    renderApp('/')
    await userEvent.click(gear())
    fireEvent.pointerDown(menu()!)
    expect(menu()).not.toBeNull()
    fireEvent.pointerDown(document.body)
    expect(menu()).toBeNull()
  })

  it('Esc fecha e devolve o foco à engrenagem', async () => {
    renderApp('/')
    await userEvent.click(gear())
    await userEvent.tab()
    await userEvent.keyboard('{Escape}')
    expect(menu()).toBeNull()
    expect(gear()).toHaveFocus()
  })

  it('About abre uma página com o passo a passo, e Voltar retorna à lista', async () => {
    const { router } = renderApp('/')
    await userEvent.click(gear())
    await userEvent.click(screen.getByRole('link', { name: 'About' }))
    expect(router.state.location.pathname).toBe('/about')
    expect(screen.getByRole('heading', { level: 1, name: 'About' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(4)
    await userEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(router.state.location.pathname).toBe('/')
  })
})
