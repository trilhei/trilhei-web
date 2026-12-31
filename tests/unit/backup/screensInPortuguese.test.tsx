import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NewVersionNotice from '@/components/NewVersionNotice'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { FileError } from '@/lib/fileError'
import { readBackup } from '@/backup/backup'
import { backupOf } from '../../helpers/backupOf'
import { readSaved } from '../../helpers/readSaved'
import { render } from '../../helpers/render'
import { renderApp } from '../../helpers/renderApp'
import { testGoal } from '../../helpers/testGoal'

const NOW = '2026-12-23T12:00:00.000Z'
const buttonOf = (name: string) => screen.getByRole('button', { name })
const press = (name: string) => fireEvent.click(buttonOf(name))
const file = (text: string) => new File([text], 'tarefas.json', { type: 'application/json' })
const choose = (chosen: File) => userEvent.upload(screen.getByLabelText('Importar'), chosen)
const review = { stage: 1, dueDate: '2027-01-10', lastDate: '2026-12-23', reviews: 1, misses: 0 }
const fullCopy = backupOf({
  tasks: [
    { id: 'a', title: 'Do arquivo' },
    { id: 'b', title: 'Nova' },
  ],
  focusSessions: [],
  goals: [testGoal({ id: 'm', name: 'Meta', pace: null })],
  cards: [{ id: 'x', topic: 'git', question: 'P?', answer: 'R' }],
  cardReviews: { a: review, b: review },
  nowIso: NOW,
})

function openMenu(path = '/') {
  const app = renderApp(path, { language: 'pt' })
  press('Configurações')
  return app
}

function failToSave(failing: string) {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const original = Storage.prototype.setItem
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
    if (key === failing) throw new Error('QuotaExceeded')
    return original.call(this, key, value)
  })
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Minha' }]))
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('barra e menu em português', () => {
  it('mostra as partes do app, as cores e o que fazer com os dados', () => {
    openMenu()
    const bar = within(screen.getByRole('navigation', { name: 'Principal' }))
    expect(bar.getAllByRole('link').map((link) => link.textContent)).toEqual(['Tarefas', 'Metas', 'Revisão', 'Resumo'])
    const menu = within(screen.getByRole('group', { name: 'Configurações' }))
    const colors = within(menu.getByRole('group', { name: 'Cores' }))
    expect(colors.getAllByRole('radio').map((option) => option.closest('label')!.textContent)).toEqual([
      'Cinza',
      'Claro',
      'Escuro',
      'Dracula',
    ])
    expect(menu.getByRole('button', { name: 'Exportar' })).toBeInTheDocument()
    expect(menu.getByLabelText('Importar')).toBeInTheDocument()
  })

  it('"Sobre o app" abre o passo a passo, com um passo para cada um em inglês', async () => {
    const { router } = openMenu()
    fireEvent.click(screen.getByRole('link', { name: 'Sobre o app' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Sobre o app' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(en.settings.stages.length)
    expect(screen.getByText('Escreva a tarefa')).toBeInTheDocument()
    press('Voltar')
    expect(router.state.location.pathname).toBe('/')
  })

  // O texto cita botões e telas pelo nome, e um nome diferente do que está na tela não ajuda ninguém
  it('"Sobre o app" usa os nomes que estão na tela', () => {
    const text = pt.settings.stages.flat().join(' ')
    for (const name of [
      pt.common.today,
      pt.tasks.later,
      pt.common.goals,
      pt.common.review,
      pt.common.yourCards,
      pt.tasks.studyTask,
    ]) {
      expect(text).toContain(name)
    }
    expect(text).toContain(pt.focus.backgroundNoise.toLowerCase())
    expect(pt.settings.aboutData).toContain(pt.settings.settings.toLowerCase())
  })
})

describe('cópia dos dados em português', () => {
  it('diz o que o arquivo tem e importa', async () => {
    openMenu()
    await choose(file(fullCopy))
    expect(
      await screen.findByText(
        'Esta cópia tem 2 tarefas, 1 nova. Ela também tem 1 meta. Ela também tem 1 cartão seu. Ela também tem 2 cartões já revisados.',
      ),
    ).toBeInTheDocument()
    expect(buttonOf('Cancelar')).toBeInTheDocument()
    press('Juntar')
    expect(screen.getByText('Cópia importada.')).toBeInTheDocument()
    expect(readSaved('tasks').map(({ title }) => title)).toEqual(['Minha', 'Nova'])
  })

  it('pede a confirmação antes de substituir e avisa quando falta espaço', async () => {
    openMenu()
    await choose(file(fullCopy))
    fireEvent.click(await screen.findByRole('button', { name: 'Substituir' }))
    expect(
      screen.getByText('Isto troca a sua lista atual (1 tarefa) pela cópia (2 tarefas). Quer mesmo trocar?'),
    ).toBeInTheDocument()
    failToSave('tasks_backup')
    press('Sim, substituir tudo')
    expect(screen.getByText(pt.settings.importResults['nothing-changed'])).toBeInTheDocument()
    expect(readSaved('tasks').map(({ title }) => title)).toEqual(['Minha'])
  })

  it('avisa quando as revisões dos cartões não couberam', async () => {
    openMenu()
    await choose(file(fullCopy))
    failToSave('cardReviews')
    fireEvent.click(await screen.findByRole('button', { name: 'Juntar' }))
    expect(
      screen.getByText(pt.settings.leftOut([pt.settings.parts.cardReviews], pt.settings.merge)),
    ).toBeInTheDocument()
  })

  it('avisa que a cópia foi baixada', () => {
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    openMenu()
    press('Exportar')
    expect(screen.getByText('Cópia baixada.')).toBeInTheDocument()
  })

  it.each([
    ['{"outro":1}', 'Este arquivo não é uma cópia do Task Manager.'],
    [JSON.stringify({ app: 'trilhei', version: 3, tasks: [] }), 'Este arquivo é de uma versão mais nova do app.'],
    ['x'.repeat(5 * 1024 * 1024 + 1), 'O arquivo tem mais de 5 MB.'],
  ])('diz por que recusou o arquivo', async (content, sentence) => {
    openMenu()
    await choose(file(content))
    expect(await screen.findByText(sentence)).toBeInTheDocument()
  })

  it('um arquivo que o navegador não consegue ler ganha uma frase no idioma da tela', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    openMenu()
    const broken = file(fullCopy)
    broken.text = () => Promise.reject(new DOMException('gone', 'NotReadableError'))
    await choose(broken)
    expect(await screen.findByText('Este arquivo não é uma cópia do Task Manager.')).toBeInTheDocument()
    expect(console.error).toHaveBeenCalledOnce()
  })

  it('o erro leva o código, e a mensagem continua em inglês', () => {
    const failure = (text: string) => {
      try {
        return readBackup(text, NOW)
      } catch (error) {
        return error
      }
    }
    expect(failure('oi')).toBeInstanceOf(FileError)
    expect(failure('oi')).toMatchObject({ code: 'not-a-backup', message: en.settings.backupErrors['not-a-backup'] })
    expect(failure('{"app":"trilhei","version":3}')).toMatchObject({
      code: 'newer-version',
      message: en.settings.backupErrors['newer-version'],
    })
  })
})

describe('avisos em português', () => {
  it('a última mudança não foi salva', () => {
    renderApp('/', { language: 'pt' })
    failToSave('tasks')
    fireEvent.change(screen.getByRole('textbox', { name: 'Título da tarefa' }), { target: { value: 'Ler' } })
    press('Adicionar')
    expect(screen.getByText(pt.settings.notSaved)).toHaveAttribute('role', 'alert')
  })

  it('site de teste', () => {
    vi.stubEnv('VITE_TEST_SITE', 'true')
    renderApp('/', { language: 'pt' })
    expect(screen.getByRole('note')).toHaveTextContent('Site de teste. O que você salvar aqui pode ser apagado.')
  })

  it('uma versão nova', async () => {
    const record = Object.assign(new EventTarget(), { installing: null, waiting: new EventTarget() })
    const container = Object.assign(new EventTarget(), { controller: {}, register: () => Promise.resolve(record) })
    render(<NewVersionNotice container={container as unknown as ServiceWorkerContainer} />, { language: 'pt' })
    await act(async () => {})
    expect(screen.getByRole('status')).toHaveTextContent('Há uma nova versão do app.Atualizar')
  })
})

describe('singular e plural', () => {
  it('em português, só 1 usa o singular', () => {
    const texts = pt.settings
    expect(texts.backupHas(1, 0)).toBe('Esta cópia tem 1 tarefa, 0 novas.')
    expect(texts.withGoals(2)).toBe('Ela também tem 2 metas.')
    expect(texts.withOwnCards(2)).toBe('Ela também tem 2 cartões seus.')
    expect(texts.withReviewedCards(1)).toBe('Ela também tem 1 cartão já revisado.')
  })
})
