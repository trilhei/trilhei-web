import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { expect, test } from '@playwright/test'
import { appReady, savedTasks } from './helpers'
import type { BrowserContext, Page } from '@playwright/test'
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
  let missing = ''
  let refused = 0
  const server = createServer(async (request, answer) => {
    const path = new URL(request.url!, 'http://x').pathname
    const file = extname(path) ? path : '/index.html'
    const isLost = missing !== '' && file.endsWith(missing)
    if (isLost) refused += 1
    const content = isLost ? null : await readFile(join('dist', file)).catch(() => null)
    answer.writeHead(content ? 200 : 404, {
      'Content-Type': CONTENT_TYPES[extname(file)] ?? 'text/plain',
      'Cache-Control': 'no-cache',
    })
    if (file === '/sw.js') answer.end(content!.toString().replace(/`\$\{PREFIX\}(\w+)`/, `\`\${PREFIX}$1${suffix}\``))
    else if (file === '/index.html')
      answer.end(content!.toString().replace('</title>', `</title><meta name="version" content="${suffix || 'v1'}">`))
    else answer.end(content ?? '')
  })
  await new Promise<void>((ready) => server.listen(0, 'localhost', ready))
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}`,
    publish: (newItem: string) => (suffix = newItem),
    loseFiles: (ending: string) => (missing = ending),
    refused: () => refused,
    close: () =>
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

test('se os textos não chegam, o service worker é registrado mesmo assim, e uma correção ainda pode chegar', async ({
  page,
}) => {
  await page.route('**/assets/en-*.js', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('The app could not load.')
  await expect
    .poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration()) !== undefined))
    .toBe(true)
})

test.describe('versão nova', () => {
  let site: Awaited<ReturnType<typeof serveBuild>>
  test.beforeEach(async () => {
    site = await serveBuild()
  })
  test.afterEach(() => site.close())

  async function open(context: BrowserContext) {
    const page = await context.newPage()
    await page.goto(site.url)
    await appReady(page)
    return page
  }

  async function installed(context: BrowserContext) {
    const page = await open(context)
    await ready(page)
    await page.getByLabel('Task title').fill('Fica aqui')
    await page.getByRole('button', { name: 'Add' }).click()
    await expect(page.getByText('Fica aqui')).toBeVisible()
    // Na visita que instala o app, nenhuma versão conta como nova. Os testes partem da seguinte
    await page.reload()
    await appReady(page)
    return page
  }

  // `page.waitForFunction` não espera uma função assíncrona, e o teste seguiria antes de a versão baixar
  const isWaiting = (page: Page) =>
    page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting))
  const isInstalling = (page: Page) =>
    page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.installing))
  const downloaded = (page: Page) => expect.poll(() => isWaiting(page)).toBe(true)

  // O navegador avisa a página assim quando a pessoa volta para o app
  const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

  async function expectVersion(page: Page, version: string) {
    await expect(page.locator('meta[name="version"]')).toHaveAttribute('content', version)
    await expect(page.getByText('Fica aqui').first()).toBeVisible()
  }

  async function reopen(context: BrowserContext, last: Page, version: string) {
    await last.close()
    const page = await open(context)
    await expectVersion(page, version)
    return page
  }

  test('baixa com um foco rodando sem mudar a tela, e entra depois de fechar e abrir', async ({ context }) => {
    const page = await installed(context)
    await page.getByRole('link', { name: 'Fica aqui' }).click()
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    const timer = await page.evaluate(() => localStorage.getItem('pomodoro'))
    const buttons = await page.getByRole('button').allTextContents()
    await page.evaluate(() => Object.assign(window, { sameScreen: true }))

    site.publish('v2')
    await comeBack(page)
    await downloaded(page)
    // Um aviso apareceria depois de baixar, e não junto. O relógio que anda prova que a tela teve tempo de mudar
    const time = await page.getByRole('timer').textContent()
    await expect(page.getByRole('timer')).not.toHaveText(time!)
    await expectVersion(page, 'v1')
    expect(await page.evaluate(() => 'sameScreen' in window)).toBe(true)
    expect(await page.getByRole('button').allTextContents()).toEqual(buttons)
    expect(await page.evaluate(() => localStorage.getItem('pomodoro'))).toBe(timer)

    const next = await reopen(context, page, 'v2')
    await expect.poll(() => next.evaluate(() => caches.keys().then((names) => names.length))).toBe(1)
  })

  test('com duas abas, recarregar ou reabrir uma delas mantém as duas na versão em uso', async ({ context }) => {
    const first = await installed(context)
    const second = await open(context)
    site.publish('v2')
    await comeBack(first)
    await downloaded(first)

    await first.reload()
    await expectVersion(first, 'v1')
    await second.close()
    const third = await open(context)
    await expectVersion(third, 'v1')
    await expectVersion(first, 'v1')
    expect(await isWaiting(first)).toBe(true)

    await first.close()
    await reopen(context, third, 'v2')
  })

  test('com um arquivo que falta, continua na atual e tenta de novo na abertura seguinte', async ({ context }) => {
    const page = await installed(context)
    site.publish('v2')
    site.loseFiles('.css')
    await comeBack(page)
    await expect.poll(() => site.refused()).toBeGreaterThan(0)
    await page.close()
    const before = site.refused()
    const again = await open(context)
    await expectVersion(again, 'v1')
    await comeBack(again)
    // Uma recusa a mais prova que a abertura seguinte tentou de novo
    await expect.poll(() => site.refused()).toBeGreaterThan(before)
    await expect.poll(() => isInstalling(again)).toBe(false)
    expect(await isWaiting(again)).toBe(false)

    // Com o app fechado, para a versão não baixar antes da próxima abertura
    await again.close()
    site.loseFiles('')
    const working = await open(context)
    await expectVersion(working, 'v1')
    await comeBack(working)
    await downloaded(working)
    await reopen(context, working, 'v2')
  })

  test('quando a hospedagem volta para a versão anterior, ela entra na abertura seguinte', async ({ context }) => {
    const page = await installed(context)
    site.publish('v2')
    await comeBack(page)
    await downloaded(page)
    const newer = await reopen(context, page, 'v2')

    site.publish('')
    await comeBack(newer)
    await downloaded(newer)
    await reopen(context, newer, 'v1')
  })
})
