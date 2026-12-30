import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import TestSiteNotice from '@/components/TestSiteNotice'

describe('TestSiteNotice', () => {
  it('WEB-01: warns that data on the test site can be deleted', () => {
    render(<TestSiteNotice testSite />)
    expect(screen.getByRole('note')).toHaveTextContent('Test site. What you save here can be deleted.')
  })

  it('WEB-01: shows nothing outside the test site', () => {
    const { container } = render(<TestSiteNotice testSite={false} />)
    expect(container).toBeEmptyDOMElement()
  })
})
