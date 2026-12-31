import { StrictMode } from 'react'
import type { ComponentProps } from 'react'
import { render } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { AppProviders } from '@/AppProviders'
import { routes } from '@/router'
import { WithLanguage } from './WithLanguage'
import type { RouteObject } from 'react-router-dom'
import type { Language } from '@/language/languages'

type Options = Partial<Pick<ComponentProps<typeof AppProviders>, 'storage' | 'alerts' | 'player'>> & {
  language?: Language
}

// As telas sob demanda chegam antes, para os testes as encontrarem na hora. A espera e a falha delas são testadas em
// `tests/integration/router.test.tsx`
const loadedRoutes = await Promise.all(
  routes.map(async ({ lazy, ...route }) =>
    typeof lazy === 'function' ? ({ ...route, ...(await lazy()) } as RouteObject) : (route as RouteObject),
  ),
)

export function renderApp(path = '/', { storage = window.localStorage, alerts, player, language }: Options = {}) {
  const router = createMemoryRouter(loadedRoutes, { initialEntries: [path] })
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
