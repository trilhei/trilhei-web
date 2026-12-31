import { render, screen } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/AppProviders'
import { onDemand, routes } from '@/router'
import { WithLanguage } from '../helpers/WithLanguage'
import { renderApp } from '../helpers/renderApp'
import type { RouteObject } from 'react-router-dom'
import type { Language } from '@/language/languages'

// Sem o `renderApp`, que já deixa todas as telas baixadas
function renderRoutes(items: RouteObject[], path: string, language?: Language) {
  const router = createMemoryRouter(items, { initialEntries: [path] })
  render(
    <WithLanguage language={language}>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </WithLanguage>,
  )
}

describe('rotas', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('a rota / mostra o formulário e as tarefas vindas do provider', () => {
    localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Vinda do provider' }]))
    renderApp('/')
    expect(screen.getByLabelText('Task title')).toBeInTheDocument()
    expect(screen.getByText('Vinda do provider')).toBeInTheDocument()
  })

  it('WEB-02.5: só as telas da revisão são baixadas quando a pessoa entra nelas', () => {
    const paths = routes.filter((route) => route.lazy !== undefined).map((route) => route.path)
    expect(paths).toEqual(['/cards', '/review/path/:pathId', '/review/:topic?'])
  })

  it('uma tela sob demanda aparece quando chega', async () => {
    renderRoutes(routes, '/review')
    expect(await screen.findByRole('heading', { name: 'Review cards' })).toBeInTheDocument()
  })

  it.each([
    ['en', 'The app could not load.', 'Try again'],
    ['pt', 'O app não carregou.', 'Tentar de novo'],
  ] as const)('em %s, uma tela que não chega avisa e deixa tentar de novo', async (language, message, button) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const route = { path: '/review', ...onDemand(() => Promise.reject(new TypeError('Failed to fetch'))) }
    renderRoutes([route], '/review', language)
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: button })).toBeInTheDocument()
    log.mockRestore()
  })
})
