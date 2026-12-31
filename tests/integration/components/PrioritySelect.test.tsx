import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import PrioritySelect from '@/components/PrioritySelect'
import { render } from '../../helpers/render'

describe('PrioritySelect', () => {
  it('mostra Baixa, Média e Alta com a atual marcada', () => {
    render(<PrioritySelect priority="low" onChange={vi.fn()} />)
    expect(screen.getByRole('group', { name: 'Priority' })).toBeInTheDocument()
    expect(screen.getAllByRole<HTMLInputElement>('radio').map((r) => [r.value, r.checked])).toEqual([
      ['low', true],
      ['medium', false],
      ['high', false],
    ])
  })

  it('um clique em "High" chama o callback com "high"', async () => {
    const onChange = vi.fn()
    render(<PrioritySelect priority="medium" onChange={onChange} />)
    await userEvent.click(screen.getByText('High'))
    expect(onChange).toHaveBeenCalledExactlyOnceWith('high')
  })
})
