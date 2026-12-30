import { expect, test } from '@playwright/test'
import { comTarefas } from './helpers'
import type { Page } from '@playwright/test'

const TONS_DO_INICIO = 2

const espionarAvisos = () => {
  window.__notices = { beeps: 0, permissionRequests: 0, shown: 0 }
  const Original = window.Notification
  if (Original) {
    const Espia = function () {
      throw new TypeError('Illegal constructor. Use ServiceWorkerRegistration.showNotification() instead.')
    }
    Object.defineProperty(Espia, 'permission', { get: () => window.__forcedPermission ?? Original.permission })
    Espia.requestPermission = (...args: Parameters<typeof Notification.requestPermission>) => {
      window.__notices.permissionRequests += 1
      return Original.requestPermission(...args)
    }
    window.Notification = Espia as unknown as typeof Notification
  }
  const exibir = ServiceWorkerRegistration.prototype.showNotification
  ServiceWorkerRegistration.prototype.showNotification = async function (...args) {
    await exibir.apply(this, args)
    window.__notices.shown += 1
  }
  const create = AudioContext.prototype.createOscillator
  AudioContext.prototype.createOscillator = function () {
    const oscillator = create.call(this)
    const start = oscillator.start.bind(oscillator)
    oscillator.start = (...args: Parameters<OscillatorNode['start']>) => {
      window.__notices.beeps += 1
      return start(...args)
    }
    return oscillator
  }
}

const notices = (page: Page) => page.evaluate(() => window.__notices)

// O Chromium descarta a notificação se a lista for consultada enquanto ela ainda está sendo exibida
const esperarExibir = (page: Page, howMany = 1) => expect.poll(async () => (await notices(page)).shown).toBe(howMany)

const notificacoes = (page: Page) =>
  page.evaluate(async () => {
    const record = await navigator.serviceWorker.ready
    return (await record.getNotifications()).map(({ title, body }) => ({ title: title, body: body }))
  })

test.describe('avisos do Pomodoro', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(espionarAvisos)
    await page.clock.install({ time: new Date('2026-12-18T09:00:00') })
    await page.goto('/')
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await comTarefas(page, [{ id: 'luz', title: 'Pagar conta de luz', pomodorosEstimated: 4 }])
  })

  test('com permissão, o fim do foco toca três beeps e mostra "Focus complete!"', async ({ page, context }) => {
    await context.grantPermissions(['notifications'])
    await page.goto('/task/luz')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(25 * 60_000 + 1_000)

    await expect(page.getByText('Short break')).toBeVisible()
    await esperarExibir(page)
    await expect
      .poll(() => notificacoes(page))
      .toEqual([
        {
          title: 'Focus complete!',
          body: 'Time for a short break: 5 minutes. Stretch or walk a little. Leave the feeds for later.',
        },
      ])
    expect((await notices(page)).beeps).toBe(TONS_DO_INICIO + 3)
  })

  test('o fim da pausa avisa para voltar ao foco', async ({ page, context }) => {
    await context.grantPermissions(['notifications'])
    await page.goto('/task/luz')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(25 * 60_000 + 1_000)
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(5 * 60_000 + 1_000)
    await esperarExibir(page, 2)

    await expect
      .poll(() => notificacoes(page))
      .toEqual([{ title: 'Break is over!', body: 'Time to focus again for 25 minutes.' }])
  })

  test('tocar na notificação a fecha e traz o app aberto para a frente, sem abrir outra janela', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['notifications'])
    await page.goto('/task/luz')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(25 * 60_000 + 1_000)
    await esperarExibir(page)
    await expect.poll(() => notificacoes(page)).toHaveLength(1)

    const [trabalhador] = context.serviceWorkers()
    // This part runs inside the service worker
    const focadas = await trabalhador.evaluate(async () => {
      const urls: string[] = []
      WindowClient.prototype.focus = async function () {
        urls.push(new URL(this.url).pathname)
        return this
      }
      const [notification] = await self.registration.getNotifications()
      self.dispatchEvent(new NotificationEvent('notificationclick', { notification }))
      await new Promise((ready) => setTimeout(ready, 300))
      return urls
    })
    expect(focadas).toEqual(['/task/luz'])
    expect(await notificacoes(page)).toEqual([])
    expect(context.pages()).toHaveLength(1)
  })

  test('com a permissão pendente, o pedido só acontece no clique em Iniciar', async ({ page }) => {
    await page.goto('/task/luz')
    expect((await notices(page)).permissionRequests).toBe(0)
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    expect((await notices(page)).permissionRequests).toBe(1)
  })

  test('com a permissão já concedida, não pede de novo', async ({ page, context }) => {
    await context.grantPermissions(['notifications'])
    await page.goto('/task/luz')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.getByRole('button', { name: 'Pause' }).click()
    await page.getByRole('button', { name: /^(Start|Resume)$/ }).click()
    expect((await notices(page)).permissionRequests).toBe(0)
  })

  test('com a permissão negada, o som toca mesmo assim e nada quebra', async ({ page }) => {
    await page.goto('/task/luz')
    await page.evaluate(() => {
      window.__forcedPermission = 'denied'
    })
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(25 * 60_000 + 1_000)
    await expect(page.getByText('Short break')).toBeVisible()
    expect(await notificacoes(page)).toEqual([])
    expect((await notices(page)).beeps).toBe(TONS_DO_INICIO + 3)
  })

  test('o título da aba mostra a contagem enquanto roda e volta ao normal ao pausar', async ({ page }) => {
    await page.goto('/task/luz')
    await page.clock.pauseAt(new Date('2026-12-18T09:30:00'))
    const original = await page.title()
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.runFor(60_000)
    await expect(page).toHaveTitle('24:00 · Focus')
    await page.getByRole('button', { name: 'Pause' }).click()
    await expect(page).toHaveTitle(original)
  })
})
