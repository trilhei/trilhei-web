import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderApp } from '../../helpers/renderApp'

const fromApp = () => document.documentElement.dataset.tema
const cores = () => within(screen.getByRole('group', { name: 'Colors' }))
const abrirEngrenagem = () => userEvent.click(screen.getByRole('button', { name: 'Settings' }))

describe('escolha de cores', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.tema
  })

  it('a engrenagem mostra uma amostra de cada tema, com o cinza marcado', async () => {
    renderApp('/')
    expect(fromApp()).toBe('padrao')
    await abrirEngrenagem()
    const options = cores().getAllByRole('radio')
    expect(options.map((option) => option.closest('label').textContent)).toEqual(['Gray', 'Light', 'Dark', 'Dracula'])
    expect(cores().getByRole('radio', { name: 'Gray' })).toBeChecked()
    const samples = options.map((option) => option.closest('label').querySelector('[data-tema]').dataset.tema)
    expect(samples).toEqual(['padrao', 'claro', 'escuro', 'dracula'])
  })

  it('tocar em um tema muda o app na hora, mantém o menu aberto e vale na próxima visita', async () => {
    const { unmount } = renderApp('/')
    await abrirEngrenagem()
    await userEvent.click(cores().getByRole('radio', { name: 'Dracula' }))
    expect(fromApp()).toBe('dracula')
    expect(cores().getByRole('radio', { name: 'Dracula' })).toBeChecked()
    unmount()
    delete document.documentElement.dataset.tema
    renderApp('/review')
    expect(fromApp()).toBe('dracula')
  })

  it('a troca feita em outra aba aparece aqui', () => {
    renderApp('/')
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { storageArea: localStorage, key: 'tema', newValue: '"escuro"' }),
      )
    })
    expect(fromApp()).toBe('escuro')
  })
})
