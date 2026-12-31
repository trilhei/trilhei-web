import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from '@/language/LanguageProvider'
import { en } from '@/language/en'
import { useLanguage } from '@/language/languageContext'
import { pt } from '@/language/pt'
import { weekdayAndDate } from '@/lib/dates'
import type { Language } from '@/language/languages'
import type { loadTexts } from '@/language/storage'

const TEXTS = { en, pt }

function Screen() {
  const { language, t, locale, chosen, failed, changeLanguage } = useLanguage()
  return (
    <>
      <p>
        {language}: {t.common.save}
        {failed && ' (failed)'}
      </p>
      <p>{weekdayAndDate('2026-12-23', locale)}</p>
      <p>chosen: {chosen}</p>
      <button onClick={() => changeLanguage('pt')}>pt</button>
      <button onClick={() => changeLanguage('en')}>en</button>
    </>
  )
}

const open = (load: typeof loadTexts = async (language) => TEXTS[language]) =>
  render(
    <LanguageProvider initial={{ language: 'en', t: en }} load={load}>
      <Screen />
    </LanguageProvider>,
  )
const click = (name: Language) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => localStorage.clear())

describe('LanguageProvider', () => {
  it('troca os textos, o idioma da página e grava a escolha', async () => {
    open()
    expect(document.documentElement.lang).toBe('en')
    await click('pt')
    expect(await screen.findByText('pt: Salvar')).toBeInTheDocument()
    expect(screen.getByText('qua, 23 de dez')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('pt-BR')
    expect(localStorage.getItem('language')).toBe('"pt"')
  })

  it('se o idioma não baixa, a tela continua como estava, avisa e aceita uma nova tentativa', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const load = vi.fn<typeof loadTexts>().mockRejectedValueOnce(new Error('sem internet')).mockResolvedValue(pt)
    open(load)
    await click('pt')
    expect(await screen.findByText('en: Save (failed)')).toBeInTheDocument()
    expect(screen.getByText('chosen: en')).toBeInTheDocument()
    expect(localStorage.getItem('language')).toBeNull()
    await click('pt')
    expect(await screen.findByText('pt: Salvar')).toBeInTheDocument()
    error.mockRestore()
  })

  it('com duas escolhas seguidas, vale a última, mesmo que a primeira chegue depois', async () => {
    const { promise, resolve } = Promise.withResolvers<typeof pt>()
    open((language) => (language === 'pt' ? promise : Promise.resolve(en)))
    await click('pt')
    // A escolha aparece na hora, com a tela ainda em inglês
    expect(screen.getByText('chosen: pt')).toBeInTheDocument()
    expect(screen.getByText('en: Save')).toBeInTheDocument()
    await click('en')
    await act(async () => resolve(pt))
    expect(screen.getByText('en: Save')).toBeInTheDocument()
    expect(localStorage.getItem('language')).toBe('"en"')
  })

  it('acompanha a escolha feita em outra aba', async () => {
    open()
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'language', newValue: '"pt"', storageArea: window.localStorage }),
      )
    })
    expect(await screen.findByText('pt: Salvar')).toBeInTheDocument()
  })

  it('fora do provider, o erro diz o que falta', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Screen />)).toThrow('useLanguage must be used inside <LanguageProvider>')
    error.mockRestore()
  })
})
