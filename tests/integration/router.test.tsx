import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/AppProviders'
import PageOnDemand from '@/components/PageOnDemand'
import { routes } from '@/router'
import { renderApp } from '../helpers/renderApp'
import { WithLanguage } from '../helpers/WithLanguage'
import type { ComponentProps } from 'react'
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
  return router
}

const withPage = (props: ComponentProps<typeof PageOnDemand>): RouteObject[] => [
  { path: '/', element: <p>Home</p> },
  { path: '/review', element: <PageOnDemand {...props} /> },
]
const offline = () => Promise.reject(new TypeError('Failed to fetch'))
const arrived = () => Promise.resolve({ default: () => <p>A tela chegou</p> })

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
})

describe('telas sob demanda', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('WEB-02.5: nenhum arquivo traz as telas da revisão para o pacote principal', () => {
    const direct = readdirSync('src', { recursive: true })
      .map(String)
      .filter((file) => /\.tsx?$/.test(file))
      .filter((file) => /from '[^']*pages\/(Cards|Path|Review)Page'/.test(readFileSync(join('src', file), 'utf8')))
    expect(direct).toEqual([])
  })

  it('cada endereço mostra a sua tela, também ao passar de uma para outra', async () => {
    const router = renderRoutes(routes, '/review')
    expect(await screen.findByRole('heading', { name: 'Review cards' })).toBeInTheDocument()
    await act(() => router.navigate('/cards'))
    expect(await screen.findByRole('heading', { name: 'Your cards' })).toBeInTheDocument()
  })

  it.each([
    ['en', 'The app could not load.', 'Try again'],
    ['pt', 'O app não carregou.', 'Tentar de novo'],
  ] as const)('em %s, uma tela que não chega avisa e mantém a navegação', async (language, message, button) => {
    renderRoutes(withPage({ load: offline }), '/review', language)
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: button })).toBeInTheDocument()
    expect(screen.getByRole('navigation')).toBeInTheDocument()
  })

  it('quem sai depois da falha e entra de novo recebe a tela', async () => {
    const load = vi
      .fn(offline as typeof arrived)
      .mockImplementationOnce(offline)
      .mockImplementation(arrived)
    const router = renderRoutes(withPage({ load }), '/review')
    await screen.findByRole('alert')
    await act(() => router.navigate('/'))
    await act(() => router.navigate('/review'))
    expect(await screen.findByText('A tela chegou')).toBeInTheDocument()
  })

  it.each([
    ['sem internet, "Try again" não recarrega, para não perder o app aberto', offline, 0],
    ['com o servidor respondendo, "Try again" recarrega', () => Promise.resolve(new Response()), 1],
  ])('%s', async (_, fetch, times) => {
    vi.stubGlobal('fetch', vi.fn(fetch))
    const reload = vi.fn()
    renderRoutes(withPage({ load: offline, reload }), '/review')
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    await vi.waitFor(() => expect(globalThis.fetch).toHaveBeenCalledOnce())
    await act(async () => {})
    expect(reload).toHaveBeenCalledTimes(times)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})
