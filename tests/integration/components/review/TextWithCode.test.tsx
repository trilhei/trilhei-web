import { describe, expect, it } from 'vitest'
import TextWithCode from '@/components/review/TextWithCode'
import { render } from '../../../helpers/render'

const html = (text: string) => render(<TextWithCode text={text} />).container

describe('TextWithCode', () => {
  it('mostra o trecho entre crases como código, sem as crases', () => {
    const container = html('Use `git add` e `git commit`.')
    expect(container).toHaveTextContent('Use git add e git commit.')
    expect([...container.querySelectorAll('code')].map((el) => el.textContent)).toEqual(['git add', 'git commit'])
  })

  it('HTML e crase solta aparecem como texto', () => {
    const container = html('<img src=x onerror=alert(1)> e uma ` sozinha')
    expect(container).toHaveTextContent('<img src=x onerror=alert(1)> e uma ` sozinha')
    expect(container.querySelector('img')).toBeNull()
  })
})
