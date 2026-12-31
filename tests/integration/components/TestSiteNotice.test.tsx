import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../helpers/renderApp'

const NOTICE = 'Test site. What you save here can be deleted.'

describe('TestSiteNotice', () => {
  afterEach(() => vi.unstubAllEnvs())

  it.each(['/', '/goals', '/review'])(
    'WEB-01.8: warns on %s that data on the test site can be deleted',
    async (path) => {
      vi.stubEnv('VITE_TEST_SITE', 'true')
      renderApp(path)
      expect(await screen.findByText(NOTICE)).toBeInTheDocument()
    },
  )

  it('WEB-01.8: não mostra nada fora do endereço de teste', () => {
    renderApp('/')
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
  })
})
