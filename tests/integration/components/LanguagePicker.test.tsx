import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LanguagePicker from '@/components/LanguagePicker'
import { LanguageProvider } from '@/language/LanguageProvider'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { render as renderAlone } from '@testing-library/react'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { renderApp } from '../../helpers/renderApp'
import { testGoal } from '../../helpers/testGoal'
import type { loadTexts } from '@/language/storage'

const buttonOf = (name: string) => screen.getByRole('button', { name })
const option = (name: string) => screen.getByRole('radio', { name })
const saved = () => {
  const { language: _, ...rest } = { ...localStorage }
  return rest
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.useRealTimers())

describe('escolha do idioma no menu', () => {
  it('mostra cada idioma pelo próprio nome, com o atual marcado', () => {
    renderApp('/', { language: 'pt' })
    fireEvent.click(buttonOf('Configurações'))
    const group = within(screen.getByRole('group', { name: 'Idioma' }))
    expect(group.getAllByRole('radio').map((radio) => radio.closest('label')!.textContent)).toEqual([
      'English',
      'Português',
    ])
    expect(option('Português')).toBeChecked()
    expect(screen.getByText('English')).toHaveAttribute('lang', 'en')
    expect(screen.getByText('Português')).toHaveAttribute('lang', 'pt-BR')
  })

  it('WEB-06.2 e WEB-06.4: a tela muda na hora, com o menu aberto, e a escolha é gravada', async () => {
    localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Ler', dueDate: '2020-01-05' }]))
    renderApp('/')
    fireEvent.click(buttonOf('Settings'))
    await userEvent.click(option('Português'))
    expect(await screen.findByRole('group', { name: 'Configurações' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('pt-BR')
    expect(localStorage.getItem('language')).toBe('"pt"')
    expect(screen.getByRole('link', { name: 'Tarefas' })).toBeInTheDocument()
    expect(option('Português')).toHaveFocus()
    await userEvent.click(option('English'))
    expect(await screen.findByRole('group', { name: 'Settings' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
  })

  it('WEB-06.6: o que a pessoa escreveu continua gravado igual', async () => {
    const written = {
      tasks: [{ id: 'a', title: 'Read "Clean Code"', description: 'Today' }],
      goals: [testGoal({ id: 'm', name: 'Goals' })],
      cards: [{ id: 'x', topic: 'Cooking', question: 'Rice?', answer: 'Water' }],
    }
    for (const [key, value] of Object.entries(written)) localStorage.setItem(key, JSON.stringify(value))
    renderApp('/')
    fireEvent.click(buttonOf('Settings'))
    const before = saved()
    await userEvent.click(option('Português'))
    expect(await screen.findByText('Idioma')).toBeInTheDocument()
    expect(saved()).toEqual(before)
    expect(before).toHaveProperty('tasks')
  })

  it('se o idioma não chega, a tela fica como está, o menu avisa e a nova tentativa funciona', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const load = vi.fn<typeof loadTexts>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(pt)
    renderAlone(
      <LanguageProvider initial={{ language: 'en', t: en }} load={load}>
        <LanguagePicker />
      </LanguageProvider>,
    )
    await userEvent.click(option('Português'))
    expect(screen.getByRole('status')).toHaveTextContent(en.settings.languageFailed)
    expect(option('English')).toBeChecked()
    expect(localStorage.getItem('language')).toBeNull()
    await userEvent.click(option('Português'))
    expect(option('Português')).toBeChecked()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    vi.mocked(console.error).mockRestore()
  })

  it('voltar atrás antes de o outro idioma chegar vale, mesmo com a tela ainda no de antes', async () => {
    const { promise, resolve } = Promise.withResolvers<typeof pt>()
    renderAlone(
      <LanguageProvider
        initial={{ language: 'en', t: en }}
        load={(id) => (id === 'pt' ? promise : Promise.resolve(en))}
      >
        <LanguagePicker />
      </LanguageProvider>,
    )
    await userEvent.click(option('Português'))
    expect(option('Português')).toBeChecked()
    await userEvent.click(option('English'))
    await act(async () => resolve(pt))
    expect(option('English')).toBeChecked()
    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument()
  })
})

// Uma aba aberta antes de uma versão nova pede um arquivo que não existe mais
describe('quando o idioma falha de novo', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([
    ['com o servidor respondendo, grava a escolha e recarrega', () => Promise.resolve(new Response()), 1, '"pt"'],
    ['sem internet, a tela aberta fica como está', () => Promise.reject(new Error('offline')), 0, null],
  ])('%s', async (_, fetch, times, language) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn(fetch))
    const reload = vi.fn()
    renderAlone(
      <LanguageProvider
        initial={{ language: 'en', t: en }}
        load={() => Promise.reject(new Error('404'))}
        reload={reload}
      >
        <LanguagePicker />
      </LanguageProvider>,
    )
    await userEvent.click(option('Português'))
    expect(screen.getByRole('status')).toHaveTextContent(en.settings.languageFailed)
    expect(globalThis.fetch).not.toHaveBeenCalled()
    await userEvent.click(option('Português'))
    await vi.waitFor(() => expect(globalThis.fetch).toHaveBeenCalledOnce())
    await act(async () => {})
    expect(reload).toHaveBeenCalledTimes(times)
    expect(localStorage.getItem('language')).toBe(language)
    vi.mocked(console.error).mockRestore()
  })
})

describe('com algo em andamento', () => {
  it('UC-06: o tempo do foco continua, e o painel muda de idioma', async () => {
    localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Ler' }]))
    const { router } = renderApp('/task/a', { alerts: fakeAlerts() })
    fireEvent.click(buttonOf('Start'))
    await act(() => router.navigate('/'))
    const timer = localStorage.getItem('pomodoro')
    fireEvent.click(buttonOf('Settings'))
    await userEvent.click(option('Português'))
    expect(await screen.findByText('Idioma')).toBeInTheDocument()
    expect(screen.getByRole('complementary')).toHaveTextContent('Foco')
    expect(buttonOf('Pausar')).toBeInTheDocument()
    expect(localStorage.getItem('pomodoro')).toBe(timer)
  })

  it('um aviso com "Undo" termina no idioma em que apareceu', async () => {
    localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Ler' }]))
    renderApp('/task/a', { alerts: fakeAlerts() })
    fireEvent.click(buttonOf('Delete task'))
    fireEvent.click(await screen.findByRole('button', { name: 'Settings' }))
    await userEvent.click(option('Português'))
    expect(await screen.findByText('Idioma')).toBeInTheDocument()
    expect(screen.getByText('Task deleted').parentElement).toHaveAttribute('lang', 'en')
    fireEvent.click(buttonOf('Undo'))
    expect(screen.getByRole('link', { name: /^Ler/ })).toBeInTheDocument()
  })
})
