import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import StartFailure from '@/components/StartFailure'

describe('StartFailure', () => {
  it.each([
    ['en', 'The app could not load.', 'Try again'],
    ['pt', 'O app não carregou.', 'Tentar de novo'],
  ] as const)('em %s, diz o que houve e deixa tentar de novo', async (language, message, button) => {
    const onRetry = vi.fn()
    render(<StartFailure language={language} onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent(message)
    await userEvent.click(screen.getByRole('button', { name: button }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
