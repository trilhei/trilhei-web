import { describe, expect, it, vi } from 'vitest'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { normalizeLanguage } from '@/language/languages'
import { loadLanguage, loadTexts, saveLanguage } from '@/language/storage'

const storageWith = (saved: string | null) => ({ getItem: () => saved, setItem: vi.fn() })

describe('escolha do idioma', () => {
  it.each(['pt-BR', 'pt-PT', 'PT', 'pt'])(
    'WEB-06.1: sem escolha gravada, um aparelho em %s abre em português',
    (device) => {
      expect(loadLanguage(storageWith(null), device)).toBe('pt')
    },
  )

  it.each(['en-GB', 'es-ES', '', 'ptx'])(
    'WEB-06.1: sem escolha gravada, um aparelho em "%s" abre em inglês',
    (device) => {
      expect(loadLanguage(storageWith(null), device)).toBe('en')
    },
  )

  it('a escolha gravada vale mais que o aparelho', () => {
    expect(loadLanguage(storageWith('"en"'), 'pt-BR')).toBe('en')
    expect(loadLanguage(storageWith('"pt"'), 'en-US')).toBe('pt')
  })

  it.each(['"fr"', 'pt', '{', '1', 'null'])('um valor gravado inválido, %s, cai no idioma do aparelho', (saved) => {
    expect(loadLanguage(storageWith(saved), 'pt-BR')).toBe('pt')
    expect(loadLanguage(storageWith(saved), 'en-US')).toBe('en')
  })

  it('um armazenamento bloqueado não impede o app de abrir nem de trocar', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const blocked = () => {
      throw new Error('bloqueado')
    }
    expect(loadLanguage({ getItem: blocked, setItem: blocked }, 'pt-BR')).toBe('pt')
    expect(saveLanguage({ getItem: blocked, setItem: blocked }, 'pt')).toBe(false)
    expect(error).toHaveBeenCalledOnce()
    error.mockRestore()
  })

  it('grava só o código do idioma', () => {
    const storage = storageWith(null)
    expect(saveLanguage(storage, 'pt')).toBe(true)
    expect(storage.setItem).toHaveBeenCalledWith('language', '"pt"')
    expect(normalizeLanguage('pt', 'en')).toBe('pt')
  })
})

describe('textos', () => {
  it('cada idioma baixa o seu arquivo', async () => {
    expect(await loadTexts('en')).toBe(en)
    expect(await loadTexts('pt')).toBe(pt)
  })

  it('os dois idiomas têm os mesmos textos, e nenhum está vazio', () => {
    const keysOf = (texts: object): string[] =>
      Object.entries(texts).flatMap(([key, value]) => {
        if (typeof value !== 'object' || value === null) return value === '' ? [`${key} vazio`] : [key]
        return keysOf(value).map((child) => `${key}.${child}`)
      })
    expect(keysOf(pt).sort()).toEqual(keysOf(en).sort())
    expect(keysOf(en).filter((key) => key.endsWith('vazio'))).toEqual([])
  })
})
