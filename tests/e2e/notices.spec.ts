import { expect, test } from '@playwright/test'
import { appReady, withSavedTasks } from './helpers'
import type { Page } from '@playwright/test'

const START_TONES = 2

const spyOnNotices = () => {
  window.__notices = { beeps: 0, permissionRequests: 0, shown: 0 }
  const Original = window.Notification
  if (Original) {
    const SpyNotification = function () {
      throw new TypeError('Illegal constructor. Use ServiceWorkerRegistration.showNotification() instead.')
    }
    Object.defineProperty(SpyNotification, 'permission', {
      get: () => window.__forcedPermission ?? Original.permission,
    })
    SpyNotification.requestPermission = (...args: Parameters<typeof Notification.requestPermission>) => {
      window.__notices.permissionRequests += 1
      return Original.requestPermission(...args)
    }
    window.Notification = SpyNotification as unknown as typeof Notification
  }
  const show = ServiceWorkerRegistration.prototype.showNotification
  ServiceWorkerRegistration.prototype.showNotification = async function (...args) {
    await show.apply(this, args)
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
const waitForNotice = (page: Page, howMany = 1) => expect.poll(async () => (await notices(page)).shown).toBe(howMany)

const shownNotifications = (page: Page) =>
  page.evaluate(async () => {
    const record = await navigator.serviceWorker.ready
    return (await record.getNotifications()).map(({ title, body }) => ({ title: title, body: body }))
  })

test.describe('avisos do Pomodoro', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(spyOnNotices)
    await page.clock.install({ time: new Date('2026-12-18T09:00:00') })
    await page.goto('/')
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await withSavedTasks(page, [{ id: 'luz', title: 'Pagar conta de luz', pomodorosEstimated: 4 }])
  })

  test('com permissão, o fim do foco toca três beeps e mostra "Focus complete!"', async ({ page, context }) => {
    await context.grantPermissions(['notifications'])
    await page.goto('/task/luz')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(25 * 60_000 + 1_000)

    await expect(page.getByText('Short break')).toBeVisible()
    await waitForNotice(page)
    await expect
      .poll(() => shownNotifications(page))
      .toEqual([
        {
          title: 'Focus complete!',
          body: 'Time for a short break: 5 minutes. Stretch or walk a little. Leave the feeds for later.',
        },
      ])
    expect((await notices(page)).beeps).toBe(START_TONES + 3)
  })

  test('o fim da pausa avisa para voltar ao foco', async ({ page, context }) => {
    await context.grantPermissions(['notifications'])
    await page.goto('/task/luz')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(25 * 60_000 + 1_000)
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(5 * 60_000 + 1_000)
    await waitForNotice(page, 2)

    await expect
      .poll(() => shownNotifications(page))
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
    await waitForNotice(page)
    await expect.poll(() => shownNotifications(page)).toHaveLength(1)

    const [worker] = context.serviceWorkers()
    // Esta parte roda dentro do service worker
    const focused = await worker.evaluate(async () => {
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
    expect(focused).toEqual(['/task/luz'])
    expect(await shownNotifications(page)).toEqual([])
    expect(context.pages()).toHaveLength(1)
  })

  test('com a permissão pendente, o pedido só acontece no clique em Iniciar', async ({ page }) => {
    await page.goto('/task/luz')
    await appReady(page)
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
    expect(await shownNotifications(page)).toEqual([])
    expect((await notices(page)).beeps).toBe(START_TONES + 3)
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
