import { StrictMode } from 'react'
import type { ComponentProps } from 'react'
import { render } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { AppProviders } from '@/AppProviders'
import { routes } from '@/router'
import { WithLanguage } from './WithLanguage'
import type { Language } from '@/language/languages'

type Options = Partial<Pick<ComponentProps<typeof AppProviders>, 'storage' | 'alerts' | 'player'>> & {
  language?: Language
}

export function renderApp(path = '/', { storage = window.localStorage, alerts, player, language }: Options = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const view = render(
    <StrictMode>
      <WithLanguage language={language} storage={storage}>
        <AppProviders storage={storage} alerts={alerts} player={player}>
          <RouterProvider router={router} />
        </AppProviders>
      </WithLanguage>
    </StrictMode>,
  )
  return { ...view, router }
}
