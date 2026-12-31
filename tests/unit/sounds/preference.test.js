import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SOUND, loadSound, gainOf, normalizeSound, saveSound } from '@/sounds/preference'

describe('preferência de som', () => {
  beforeEach(() => localStorage.clear())

  it('começa sem som, com volume em 30%', () => {
    expect(loadSound(localStorage)).toEqual({ tipo: 'nenhum', volume: 30 })
  })

  it('guarda e devolve a última escolha', () => {
    saveSound(localStorage, { tipo: 'rosa', volume: 55 })
    expect(loadSound(localStorage)).toEqual({ tipo: 'rosa', volume: 55 })
  })

  it('texto corrompido vira o padrão', () => {
    localStorage.setItem('som', '{oops')
    expect(loadSound(localStorage)).toEqual(DEFAULT_SOUND)
  })

  it.each([
    [null, DEFAULT_SOUND],
    [[], DEFAULT_SOUND],
    [
      { tipo: 'chuva', volume: 40 },
      { tipo: 'nenhum', volume: 40 },
    ],
    [
      { tipo: 'branco', volume: 500 },
      { tipo: 'branco', volume: 100 },
    ],
    [
      { tipo: 'marrom', volume: -3 },
      { tipo: 'marrom', volume: 0 },
    ],
    [
      { tipo: 'rosa', volume: 'alto' },
      { tipo: 'rosa', volume: 30 },
    ],
  ])('normaliza %j', (value, esperado) => {
    expect(normalizeSound(value)).toEqual(esperado)
  })

  it('armazenamento cheio não derruba o app', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const cheio = {
      setItem: () => {
        throw new Error('cheio')
      },
    }
    expect(saveSound(cheio, DEFAULT_SOUND)).toBe(false)
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })

  it('o volume vai do silêncio ao máximo, sempre crescendo', () => {
    const ganhos = [0, 25, 50, 75, 100].map(gainOf)
    expect(ganhos[0]).toBe(0)
    expect(ganhos.at(-1)).toBe(1)
    expect(ganhos).toEqual(ganhos.toSorted((a, b) => a - b))
  })
})
