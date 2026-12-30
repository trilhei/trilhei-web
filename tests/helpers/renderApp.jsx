import { StrictMode } from 'react'
import { render } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { AppProviders } from '@/AppProviders'
import { routes } from '@/router'

export function renderApp(caminho = '/', { storage = window.localStorage, alerts, player } = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [caminho] })
  const resultado = render(
    <StrictMode>
      <AppProviders storage={storage} alerts={alerts} player={player}>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
  return { ...resultado, router }
}
