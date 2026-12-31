import { readFileSync, readdirSync } from 'node:fs'
import { join, normalize } from 'node:path'
import { describe, expect, it } from 'vitest'

const CODE = /\.(js|jsx|ts|tsx)$/

const ALLOWED = {
  page: ['page', 'component', 'state', 'rule', 'base'],
  component: ['component', 'state', 'rule', 'base'],
  state: ['state', 'storage', 'rule', 'base'],
  storage: ['storage', 'rule', 'base'],
  rule: ['rule', 'base'],
  base: ['base'],
}

const PAGES = ['router', 'main', 'AppProviders']

// Files that talk to storage or to the browser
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
  'backup/importEvent',
  'pwa/update',
]

// This list only goes down. The last one stays: undoing needs a dialog
const EXCEPTIONS = [
  'backup/backup -> cards/storage',
  'cards/import -> cards/storage',
  'components/NewVersionNotice -> pwa/update',
  'components/ColorPicker -> theme/theme',
  'components/YourData -> backup/importEvent',
  'components/YourData -> cards/storage',
  'components/YourData -> focuses/storage',
  'components/YourData -> goals/storage',
  'components/YourData -> tasks/storage',
  'components/BackgroundNoise -> sounds/preference',
  'components/review/TopicStudy -> cards/storage',
  'components/review/ImportCards -> cards/storage',
  'components/review/DailyReview -> cards/storage',
  'components/review/CardSession -> cards/storage',
  'pages/CardsPage -> cards/storage',
  'pages/PathPage -> cards/storage',
  'pages/ReviewPage -> cards/storage',
  'pages/SummaryPage -> focuses/storage',
  'tasks/UndoProvider -> components/ReviewDialog',
]

const files = readdirSync('src', { recursive: true })
  .map(String)
  .filter((file) => CODE.test(file))
  .map((file) => ({ name: file.replace(CODE, ''), text: readFileSync(join('src', file), 'utf8') }))

const byName = new Map(files.map((file) => [file.name, file]))

function layerOf({ name, text }: { text: string; name: string }) {
  if (name.startsWith('lib/') || name.startsWith('hooks/')) return 'base'
  if (name.startsWith('pages/') || PAGES.includes(name)) return 'page'
  if (name.startsWith('components/')) return 'component'
  if (STORAGE.includes(name)) return 'storage'
  return /from 'react'/.test(text) ? 'state' : 'rule'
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

describe('layers', () => {
  it('COM-02.1 WEB-05.1: a file only imports the layers below it', () => {
    expect(forbidden.filter((item) => !EXCEPTIONS.includes(item))).toEqual([])
  })

  it('WEB-05.2: an exception that was solved leaves the list', () => {
    expect(EXCEPTIONS.filter((item) => !forbidden.includes(item))).toEqual([])
  })

  it('every file of the storage layer exists', () => {
    expect(STORAGE.filter((name) => !byName.has(name))).toEqual([])
  })

  it('a rule does not use the browser or the clock', () => {
    const uses = /\b(window|document|localStorage|navigator)\.|\bDate\.now\(|\bnew Date\(\)/
    expect(files.filter((file) => layerOf(file) === 'rule' && uses.test(file.text)).map(({ name }) => name)).toEqual([])
  })
})
