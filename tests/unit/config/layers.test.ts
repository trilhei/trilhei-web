import { readFileSync, readdirSync } from 'node:fs'
import { join, normalize } from 'node:path'
import { describe, expect, it } from 'vitest'

const CODE = /\.(js|jsx|ts|tsx)$/

const ALLOWED = {
  // Só o main.tsx, que liga o app: ele lê o idioma gravado antes de existir uma tela
  entry: ['page', 'component', 'state', 'storage', 'rule', 'base'],
  page: ['page', 'component', 'state', 'rule', 'base'],
  component: ['component', 'state', 'rule', 'base'],
  state: ['state', 'storage', 'rule', 'base'],
  storage: ['storage', 'rule', 'base'],
  rule: ['rule', 'base'],
  base: ['base'],
}

const PAGES = ['router', 'AppProviders']

// Arquivos que falam com o armazenamento ou com o navegador
const STORAGE = [
  'tasks/storage',
  'goals/storage',
  'focuses/storage',
  'pomodoro/storage',
  'pomodoro/alerts',
  'cards/storage',
  'sounds/preference',
  'sounds/player',
  'theme/theme',
  'language/storage',
  'backup/importEvent',
  'pwa/update',
]

// Desfazer precisa de um diálogo. Nenhum outro arquivo pode entrar nesta lista
const EXCEPTIONS = ['tasks/UndoProvider -> components/ReviewDialog']

const files = readdirSync('src', { recursive: true })
  .map(String)
  .filter((file) => CODE.test(file))
  .map((file) => ({ name: file.replace(CODE, ''), text: readFileSync(join('src', file), 'utf8') }))

const byName = new Map(files.map((file) => [file.name, file]))

function layerOf({ name, text }: { text: string; name: string }) {
  if (name.startsWith('lib/') || name.startsWith('hooks/')) return 'base'
  if (name === 'main') return 'entry'
  if (name.startsWith('pages/') || PAGES.includes(name)) return 'page'
  if (name.startsWith('components/')) return 'component'
  if (STORAGE.includes(name)) return 'storage'
  return /from 'react'/.test(text) || /\/use[A-Z]/.test(name) ? 'state' : 'rule'
}

function importsOf({ name, text }: { text: string; name: string }) {
  return [...text.matchAll(/(?:from|import) '(\.[^']+|@\/[^']+)'/g)]
    .map(([, path]) => (path.startsWith('@/') ? path.slice(2) : normalize(join(name, '..', path))))
    .map((path) => byName.get(path))
    .filter((file) => file !== undefined)
}

const forbidden = files.flatMap((file) =>
  importsOf(file)
    .filter((target) => !ALLOWED[layerOf(file)].includes(layerOf(target)))
    .map((target) => `${file.name} -> ${target.name}`),
)

describe('camadas', () => {
  it('COM-02.1 WEB-05.1: um arquivo só importa as camadas abaixo dele', () => {
    expect(forbidden.filter((item) => !EXCEPTIONS.includes(item))).toEqual([])
  })

  it('WEB-05.2: uma exceção resolvida sai da lista', () => {
    expect(EXCEPTIONS.filter((item) => !forbidden.includes(item))).toEqual([])
  })

  it('todo arquivo da camada de armazenamento existe', () => {
    expect(STORAGE.filter((name) => !byName.has(name))).toEqual([])
  })

  it('uma regra não usa o navegador nem o relógio', () => {
    const uses = /\b(window|document|localStorage|navigator)\.|\bDate\.now\(|\bnew Date\(\)/
    expect(files.filter((file) => layerOf(file) === 'rule' && uses.test(file.text)).map(({ name }) => name)).toEqual([])
  })
})
