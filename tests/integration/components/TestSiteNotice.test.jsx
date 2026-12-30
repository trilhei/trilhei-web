import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'

const AVISO = 'Test site. What you save here can be deleted.'

describe('TestSiteNotice', () => {
  afterEach(() => vi.unstubAllEnvs())

  it.each(['/', '/goals', '/review'])(
    'WEB-01.8: warns on %s that data on the test site can be deleted',
    async (caminho) => {
      vi.stubEnv('VITE_TEST_SITE', 'true')
      renderApp(caminho)
      expect(await screen.findByText(AVISO)).toBeInTheDocument()
    },
  )

  it('WEB-01.8: shows nothing outside the test site', () => {
    renderApp('/')
    expect(screen.queryByText(AVISO)).not.toBeInTheDocument()
  })
})
