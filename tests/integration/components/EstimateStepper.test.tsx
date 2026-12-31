import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import EstimateStepper from '@/components/EstimateStepper'
import { render } from '../../helpers/render'

const less = () => screen.getByRole('button', { name: 'Decrease estimated pomodoros' })
const more = () => screen.getByRole('button', { name: 'Increase estimated pomodoros' })

function build(estimate: number, done = 0) {
  const onChange = vi.fn()
  const { container } = render(<EstimateStepper estimate={estimate} done={done} onChange={onChange} />)
  return {
    onChange,
    dots: () => [...container.querySelectorAll<HTMLElement>('[data-done]')].map((b) => b.dataset.done),
  }
}

describe('EstimateStepper', () => {
  it('− e + mudam a estimativa em 1', async () => {
    const { onChange } = build(3)
    await userEvent.click(more())
    expect(onChange).toHaveBeenLastCalledWith(4)
    await userEvent.click(less())
    expect(onChange).toHaveBeenLastCalledWith(2)
  })

  it('no limite de 1 desativa só o −, e no de 20 só o +', () => {
    build(1)
    expect(less()).toBeDisabled()
    expect(more()).toBeEnabled()
  })

  it('no limite de 20 desativa só o +', () => {
    build(20)
    expect(more()).toBeDisabled()
    expect(less()).toBeEnabled()
  })

  it('preenche uma bolinha por foco concluído', () => {
    const { dots } = build(4, 2)
    expect(dots()).toEqual(['true', 'true', 'false', 'false'])
    expect(screen.getByRole('img', { name: '2 of 4 focus sessions completed' })).toBeInTheDocument()
  })

  it('passar da estimativa mostra os focos a mais', () => {
    const { dots } = build(2, 5)
    expect(dots()).toEqual(['true', 'true'])
    expect(screen.getByText('+3')).toBeInTheDocument()
  })
})
