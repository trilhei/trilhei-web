import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { expect, test } from '@playwright/test'
import { savedTasks } from './helpers'
import type { Page } from '@playwright/test'
import type { AddressInfo } from 'node:net'

const CONTENT_TYPES: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
}

async function serveBuild() {
  let suffix = ''
  const server = createServer(async (request, answer) => {
    const path = new URL(request.url!, 'http://x').pathname
    const file = extname(path) ? path : '/index.html'
    const content = await readFile(join('dist', file)).catch(() => null)
    answer.writeHead(content ? 200 : 404, {
      'Content-Type': CONTENT_TYPES[extname(file)] ?? 'text/plain',
      'Cache-Control': 'no-cache',
    })
    if (file === '/sw.js') answer.end(content!.toString().replace(/`\$\{PREFIXO\}(\w+)`/, `\`\${PREFIXO}$1${suffix}\``))
    else if (file === '/index.html') answer.end(content!.toString().replace('</title>', `${suffix}</title>`))
    else answer.end(content ?? '')
  })
  await new Promise<void>((ready) => server.listen(0, 'localhost', ready))
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}`,
    publish: (newItem: string) => (suffix = newItem),
    closeForm: () =>
      new Promise((ready) => {
        server.close(ready)
        server.closeAllConnections()
      }),
  }
}

const ready = (page: Page) => page.waitForFunction(() => navigator.serviceWorker.controller !== null)

test('depois da primeira visita, abre sem internet com as tarefas salvas, até direto nos detalhes', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await ready(page)
  await page.getByLabel('Task title').fill('Sem sinal')
  await page.getByRole('button', { name: 'Add' }).click()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Sem sinal')).toBeVisible()
  const [{ id }] = await savedTasks(page)
  await page.goto(`/task/${id}`)
  await expect(page.getByRole('heading', { name: 'Sem sinal' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
})

test('o navegador considera o app instalável', async ({ page, context }) => {
  await page.goto('/')
  const cdp = await context.newCDPSession(page)
  const { errors } = await cdp.send('Page.getAppManifest')
  expect(errors).toEqual([])
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
  expect(installabilityErrors.filter(({ errorId }) => errorId !== 'in-incognito')).toEqual([])
})

test('versão nova: avisa, espera a pessoa e só então troca, sem perder tarefas', async ({ page }) => {
  const site = await serveBuild()
  try {
    await page.goto(site.url)
    await ready(page)
    await expect(page.getByText('A new version of the app is available.')).toHaveCount(0)
    await page.getByLabel('Task title').fill('Fica aqui')
    await page.getByRole('button', { name: 'Add' }).click()

    site.publish('v2')
    await page.reload()
    await expect(page.getByText('A new version of the app is available.')).toBeVisible()
    await expect(page).toHaveTitle('Task Manager')

    await page.getByRole('button', { name: 'Update' }).click()
    await expect(page).toHaveTitle('Task Managerv2')
    await expect(page.getByText('A new version of the app is available.')).toHaveCount(0)
    await expect(page.getByText('Fica aqui')).toBeVisible()
    expect(await page.evaluate(() => caches.keys())).toHaveLength(1)
  } finally {
    await site.closeForm()
  }
})
