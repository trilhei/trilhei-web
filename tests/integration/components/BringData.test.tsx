import { readFileSync } from 'node:fs'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { convertLegacyBackup } from '@/backup/legacy'
import { DEFAULT_PREFERENCES } from '@/cards/model'
import { createFocus } from '@/focuses/focuses'
import { en } from '@/language/en'
import { pt } from '@/language/pt'
import { backupOf } from '../../helpers/backupOf'
import { readSaved } from '../../helpers/readSaved'
import { renderApp } from '../../helpers/renderApp'
import { testGoal } from '../../helpers/testGoal'
import type { Saved } from '../../helpers/readSaved'

const sample = (name: string) => readFileSync(`tests/fixtures/${name}.json`, 'utf8')
const oldText = sample('backup-v1-full')
const converted = convertLegacyBackup(JSON.parse(oldText)) as Record<keyof Saved | 'exportedAt', unknown>

const OTHER_PARTS = ['focusSessions', 'goals', 'cards', 'cardReviews', 'reviewAnswers', 'reviewPreferences'] as const
const PARTS = ['tasks', ...OTHER_PARTS] as const

const fileOf = (text: string) => new File([text], 'copia.json', { type: 'application/json' })
const chooseFile = () => screen.queryByLabelText('Choose file')
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const save = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value))

async function bring(text = oldText) {
  await userEvent.upload(screen.getByLabelText('Choose file'), fileOf(text))
  await userEvent.click(await screen.findByRole('button', { name: 'Import' }))
}

async function mergeInTheMenu(text = oldText) {
  await press('Settings')
  await userEvent.upload(screen.getByLabelText('Import'), fileOf(text))
  await userEvent.click(await screen.findByRole('button', { name: 'Merge' }))
}

async function exportedText() {
  let blob: Blob | undefined
  URL.createObjectURL = vi.fn((content) => ((blob = content as Blob), 'blob:x'))
  URL.revokeObjectURL = vi.fn()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  if (screen.queryByRole('button', { name: 'Export' }) === null) await press('Settings')
  await press('Export')
  return blob!.text()
}

function noSpaceFor(failing: string) {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const original = Storage.prototype.setItem
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (key === failing) throw new Error('QuotaExceeded')
    return original.call(this, key, value)
  })
}

function expectAllFromTheFile() {
  for (const part of PARTS) expect(readSaved(part), part).toEqual(converted[part])
}

// No dia em que o arquivo foi exportado, para as metas não trazerem a etapa de outro dia
beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ now: new Date(String(converted.exportedAt)), toFake: ['Date'] })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('quando o bloco aparece', () => {
  it('WEB-03.7: sem dados, aparece embaixo do convite para a primeira tarefa', () => {
    renderApp('/')
    const invitation = screen.getByText('No tasks yet. Add your first one above!')
    const block = screen.getByRole('region', { name: 'Already using the app at another address or on another device?' })
    expect(block).toContainElement(chooseFile())
    expect(invitation.compareDocumentPosition(block)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('WEB-03.9: some quando a pessoa cria uma tarefa, e volta se ela apagar tudo', async () => {
    renderApp('/')
    await userEvent.type(screen.getByLabelText('Task title'), 'Ler{Enter}')
    expect(chooseFile()).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: /Ler/ }))
    await press('Delete task')
    expect(chooseFile()).toBeInTheDocument()
  })

  it.each([
    ['uma meta', 'goals', [testGoal({ id: 'm', name: 'Meta' })]],
    ['um foco', 'focusSessions', [createFocus({ minutes: 10, taskId: 'x', title: 'Ler', instant: Date.now() })]],
    ['um cartão', 'cards', [{ id: 'x', topic: 'git', question: 'P?', answer: 'R' }]],
    [
      'uma revisão',
      'cardReviews',
      { a: { stage: 1, dueDate: '2027-01-10', lastDate: '2026-12-23', reviews: 1, misses: 0 } },
    ],
  ])('WEB-03.9: com só %s, não aparece', (_, key, value) => {
    save(key, value)
    renderApp('/')
    expect(chooseFile()).toBeNull()
  })
})

describe('trazer os dados pelo bloco', () => {
  it('mostra o que o arquivo tem antes de gravar, e Cancelar não muda nada', async () => {
    renderApp('/')
    await userEvent.upload(screen.getByLabelText('Choose file'), fileOf(oldText))
    const block = await screen.findByRole('region', { name: 'This file has:' })
    expect([...block.querySelectorAll('li')].map((item) => item.textContent)).toEqual([
      '13 tasks',
      '4 goals',
      '3 cards of your own',
      '6 reviewed cards',
      '3 focus sessions',
    ])
    expect(readSaved('tasks')).toEqual([])
    await press('Cancel')
    expect(chooseFile()).toBeInTheDocument()
    expect(readSaved('tasks')).toEqual([])
  })

  it('a prévia deixa de fora o que o arquivo não tem', async () => {
    renderApp('/')
    const text = backupOf({ tasks: [{ id: 'a', title: 'A' }], focusSessions: [], nowIso: '2026-12-30T12:00:00.000Z' })
    await userEvent.upload(screen.getByLabelText('Choose file'), fileOf(text))
    const block = await screen.findByRole('region', { name: 'This file has:' })
    expect([...block.querySelectorAll('li')].map((item) => item.textContent)).toEqual(['1 task'])
  })

  it('um arquivo sem nada diz que tem 0 tarefas', async () => {
    renderApp('/')
    const text = backupOf({ tasks: [], focusSessions: [], nowIso: '2026-12-30T12:00:00.000Z' })
    await userEvent.upload(screen.getByLabelText('Choose file'), fileOf(text))
    expect(await screen.findByText('0 tasks')).toBeInTheDocument()
  })

  it('WEB-03.2 e WEB-03.3: o arquivo do app anterior entra inteiro, o bloco some e exportar dá o mesmo', async () => {
    renderApp('/')
    await bring()
    expect(screen.getByText('Backup imported.')).toBeInTheDocument()
    expect(chooseFile()).toBeNull()
    expectAllFromTheFile()
    expect(JSON.parse(await exportedText())).toEqual(converted)
  })

  // Este teste quebra quando a cópia ganha um campo. Antes de trocar o arquivo de exemplo, siga o UC-03 da
  // especificação 12: primeiro uma versão que lê o campo, e só depois a que o grava
  it('WEB-03.6: uma cópia da versão 2 volta com o mesmo texto', async () => {
    const text = sample('backup-v2-full')
    renderApp('/')
    await bring(text)
    expect(await exportedText()).toBe(text.trimEnd())
  })

  it('com o app vazio, valem as preferências do arquivo, mesmo que já haja outras gravadas', async () => {
    save('reviewPreferences', { ...DEFAULT_PREFERENCES, level: 'advanced', count: 30, hidden: ['git'] })
    renderApp('/')
    await bring()
    expect(readSaved('reviewPreferences')).toEqual(converted.reviewPreferences)
  })

  it('uma lista corrompida continua guardada em tasks_backup', async () => {
    localStorage.setItem('tasks', '{quebrado')
    renderApp('/')
    await bring()
    expect(localStorage.getItem('tasks_backup')).toBe('{quebrado')
    expect(readSaved('tasks')).toEqual(converted.tasks)
  })

  it('o foco do teclado acompanha o que muda: a prévia, o arquivo de novo e o resultado', async () => {
    renderApp('/')
    expect(document.body).toHaveFocus()
    await userEvent.upload(screen.getByLabelText('Choose file'), fileOf(oldText))
    expect(await screen.findByRole('list', { name: 'This file has:' })).toHaveFocus()
    await press('Cancel')
    expect(chooseFile()).toHaveFocus()
    await bring()
    expect(screen.getByText('Backup imported.')).toHaveFocus()
  })
})

describe('quando algo não dá certo', () => {
  it.each([
    ['de outro app', '{"outro":1}', en.settings.backupErrors['not-a-backup']],
    [
      'de uma versão mais nova',
      JSON.stringify({ app: 'trilhei', version: 3, tasks: [] }),
      en.settings.backupErrors['newer-version'],
    ],
    ['com mais de 5 MB', 'x'.repeat(5 * 1024 * 1024 + 1), 'The file is larger than 5 MB.'],
  ])('WEB-03.4: um arquivo %s é recusado com o motivo, e nada é gravado', async (_, text, reason) => {
    renderApp('/')
    const before = { ...localStorage }
    await userEvent.upload(screen.getByLabelText('Choose file'), fileOf(text))
    expect(await screen.findByText(reason)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Import' })).toBeNull()
    expect({ ...localStorage }).toEqual(before)
  })

  it.each(OTHER_PARTS)('WEB-03.8: sem espaço para %s, diz o nome, e o resto entra', async (part) => {
    renderApp('/')
    const spy = noSpaceFor(part)
    const old = localStorage.getItem(part)
    await bring()
    expect(screen.getByText(en.settings.leftOut([en.settings.parts[part]]))).toBeInTheDocument()
    for (const other of PARTS) {
      if (other !== part) expect(readSaved(other), other).toEqual(converted[other])
    }
    expect(localStorage.getItem(part)).toBe(old)

    spy.mockRestore()
    await mergeInTheMenu()
    expect(screen.getAllByText('Backup imported.')).toHaveLength(1)
    expectAllFromTheFile()
  })

  it('WEB-03.8: diz todas as partes que ficaram de fora', async () => {
    renderApp('/')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === 'cardReviews' || key === 'reviewAnswers') throw new Error('QuotaExceeded')
      return original.call(this, key, value)
    })
    await bring()
    expect(
      screen.getByText(
        'There was no space for: card reviews, answer history. The rest was imported. Free some space, then import the same file again in the settings, with Merge.',
      ),
    ).toBeInTheDocument()
  })

  it('sem espaço para as tarefas, nada entra, e o bloco continua', async () => {
    renderApp('/')
    const before = { ...localStorage }
    const spy = noSpaceFor('tasks')
    await bring()
    expect(screen.getByText('Not enough space on this device. Nothing was changed.')).toBeInTheDocument()
    expect(screen.queryByText(en.settings.notSaved)).toBeNull()
    expect({ ...localStorage }).toEqual(before)
    spy.mockRestore()
    await bring()
    expectAllFromTheFile()
  })
})

describe('em português', () => {
  it('convida, mostra o que o arquivo tem e importa', async () => {
    renderApp('/', { language: 'pt' })
    expect(screen.getByRole('region', { name: 'Já usa o app em outro endereço ou aparelho?' })).toBeInTheDocument()
    await userEvent.upload(screen.getByLabelText('Escolher arquivo'), fileOf(oldText))
    const block = await screen.findByRole('region', { name: 'Este arquivo tem:' })
    expect([...block.querySelectorAll('li')].map((item) => item.textContent)).toEqual([
      '13 tarefas',
      '4 metas',
      '3 cartões seus',
      '6 cartões revisados',
      '3 focos',
    ])
    await press('Importar')
    expect(screen.getByText('Cópia importada.')).toBeInTheDocument()
  })

  it('diz o que não coube', () => {
    const { leftOut, parts } = pt.settings
    expect(leftOut([parts.cardReviews, parts.reviewAnswers])).toBe(
      'Não houve espaço para: revisões, histórico de respostas. O resto foi importado. Libere espaço e importe o mesmo arquivo de novo nas configurações, com "Juntar".',
    )
  })

  it('só 1 usa o singular', () => {
    const { fileHas } = pt.settings
    expect(Object.values(fileHas).map((count) => count(1))).toEqual([
      '1 tarefa',
      '1 meta',
      '1 cartão seu',
      '1 cartão revisado',
      '1 foco',
    ])
  })
})
