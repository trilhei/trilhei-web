import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { Plugin } from 'vite'

type BuiltFile = { path: string; content: string | Buffer }

const TEMPLATE = new URL('./sw.js', import.meta.url)

export function buildServiceWorker(template: string, files: BuiltFile[]) {
  const sorted = files.filter(({ path }) => path !== 'sw.js').toSorted((a, b) => (a.path < b.path ? -1 : 1))
  const hash = createHash('sha256').update(template)
  for (const { path, content } of sorted) hash.update(path).update(content)
  const urls = sorted.map(({ path }) => (path === 'index.html' ? '/' : `/${path}`))
  return template
    .replace('__VERSION__', () => hash.digest('hex').slice(0, 12))
    .replace('__FILES__', () => JSON.stringify(urls))
}

function readFolder(folder: string): BuiltFile[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => {
      const fullPath = join(item.parentPath, item.name)
      return { path: relative(folder, fullPath).split(sep).join('/'), content: readFileSync(fullPath) }
    })
}

export function serviceWorker(): Plugin {
  let output = ''
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(config) {
      output = join(config.root, config.build.outDir)
    },
    closeBundle() {
      writeFileSync(join(output, 'sw.js'), buildServiceWorker(readFileSync(TEMPLATE, 'utf8'), readFolder(output)))
    },
  }
}
