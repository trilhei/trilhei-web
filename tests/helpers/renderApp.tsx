import { StrictMode } from 'react'
import type { ComponentProps } from 'react'
import { render } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { AppProviders } from '@/AppProviders'
import { routes } from '@/router'

type Options = Partial<Pick<ComponentProps<typeof AppProviders>, 'storage' | 'alerts' | 'player'>>

export function renderApp(path = '/', { storage = window.localStorage, alerts, player }: Options = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const resultado = render(
    <StrictMode>
      <AppProviders storage={storage} alerts={alerts} player={player}>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
  return { ...resultado, router }
}
