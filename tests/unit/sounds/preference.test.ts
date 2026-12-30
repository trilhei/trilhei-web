import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SOUND, gainOf, normalizeSound } from '@/sounds/focusSound'
import { loadSound, saveSound } from '@/sounds/preference'

describe('preferência de som', () => {
  beforeEach(() => localStorage.clear())

  it('começa sem som, com volume em 30%', () => {
    expect(loadSound(localStorage)).toEqual({ type: 'none', volume: 30 })
  })

  it('guarda e devolve a última escolha', () => {
    saveSound(localStorage, { type: 'pink', volume: 55 })
    expect(loadSound(localStorage)).toEqual({ type: 'pink', volume: 55 })
  })

  it('texto corrompido vira o padrão', () => {
    localStorage.setItem('sound', '{oops')
    expect(loadSound(localStorage)).toEqual(DEFAULT_SOUND)
  })

  it.each([
    [null, DEFAULT_SOUND],
    [[], DEFAULT_SOUND],
    [
      { type: 'chuva', volume: 40 },
      { type: 'none', volume: 40 },
    ],
    [
      { type: 'white', volume: 500 },
      { type: 'white', volume: 100 },
    ],
    [
      { type: 'brown', volume: -3 },
      { type: 'brown', volume: 0 },
    ],
    [
      { type: 'pink', volume: 'alto' },
      { type: 'pink', volume: 30 },
    ],
  ])('normaliza %j', (value, expected) => {
    expect(normalizeSound(value)).toEqual(expected)
  })

  it('armazenamento cheio não derruba o app', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('cheio')
      },
    }
    expect(saveSound(full, DEFAULT_SOUND)).toBe(false)
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })

  it('o volume vai do silêncio ao máximo, sempre crescendo', () => {
    const gains = [0, 25, 50, 75, 100].map(gainOf)
    expect(gains[0]).toBe(0)
    expect(gains.at(-1)).toBe(1)
    expect(gains).toEqual(gains.toSorted((a, b) => a - b))
  })
})
