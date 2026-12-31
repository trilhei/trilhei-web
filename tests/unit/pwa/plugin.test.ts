import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildServiceWorker } from '../../../pwa/plugin'

const TEMPLATE = "const V = '__VERSION__'\nconst A = __FILES__"
const builtFiles = [
  { path: 'index.html', content: 'oi' },
  { path: 'assets/a.js', content: '1' },
  { path: 'sw.js', content: 'velho' },
]
const version = (text: string) => text.match(/V = '(\w+)'/)![1]

describe('buildServiceWorker', () => {
  it('lista os arquivos do build, com a página inicial em / e sem o próprio sw.js', () => {
    expect(buildServiceWorker(TEMPLATE, builtFiles)).toContain('const A = ["/assets/a.js","/"]')
  })

  it('a versão muda quando um arquivo muda, e só nesse caso', () => {
    const base = version(buildServiceWorker(TEMPLATE, builtFiles))
    expect(version(buildServiceWorker(TEMPLATE, builtFiles.toReversed()))).toBe(base)
    const changedFiles = builtFiles.map((a) => (a.path === 'index.html' ? { ...a, content: 'olá' } : a))
    expect(version(buildServiceWorker(TEMPLATE, changedFiles))).not.toBe(base)
  })
})

it('o manifesto aponta só para ícones que existem', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  expect(manifest).toMatchObject({ name: 'Task Manager', display: 'standalone', start_url: '/' })
  expect(manifest.icons.map(({ sizes }: { sizes: string }) => sizes)).toEqual(['192x192', '512x512', '512x512'])
  for (const { src } of manifest.icons) expect(existsSync(`public${src}`)).toBe(true)
})
