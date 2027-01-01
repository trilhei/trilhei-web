import { expect, test } from '@playwright/test'
import { withSavedTasks } from './helpers'
import type { Page } from '@playwright/test'

// Liga um medidor a cada saída de som, para o teste ouvir o que a pessoa ouviria. Os avisos e o ruído têm saídas separadas
const installMeter = () => {
  window.__sources = 0
  window.__meters = new Map()
  const originalConnect: (this: AudioNode, ...args: [AudioNode]) => AudioNode = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (this: AudioNode, ...args: [AudioNode]) {
    const [destination] = args
    if (destination === this.context.destination) {
      const { context } = this
      if (!window.__meters.has(context)) window.__meters.set(context, context.createAnalyser())
      originalConnect.call(this, window.__meters.get(context)!)
    }
    return originalConnect.apply(this, args)
  } as typeof AudioNode.prototype.connect
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    window.__sources += 1
    return start.apply(this, args)
  }
}

const volume = (page: Page) =>
  page.evaluate(() => {
    const volumes = [...window.__meters].map(([context, meter]) => {
      if (context.state !== 'running') return 0
      const samples = new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(samples)
      return Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length)
    })
    return Math.max(0, ...volumes)
  })

const hearsSound = (page: Page) => expect.poll(() => volume(page)).toBeGreaterThan(0.005)
const hearsSilence = (page: Page) => expect.poll(() => volume(page)).toBeLessThan(0.0001)
const buttonOf = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const choose = (page: Page, name: string) => page.getByText(name, { exact: true }).click()

async function open(page: Page) {
  await page.addInitScript(installMeter)
  await withSavedTasks(page, [{ id: 'a', title: 'Ler', focusMinutes: 5 }])
  await page.goto('/task/a')
}

test.describe('ruído durante o foco', () => {
  test('sem escolher nada, o foco roda em silêncio', async ({ page }) => {
    await open(page)
    await buttonOf(page, 'Start').click()
    await expect(page.getByText('Focusing')).toBeVisible()
    expect(await page.evaluate(() => window.__sources)).toBe(0)
  })

  test('toca no foco, cala no Pause e volta no Resume, com os três ruídos e sem internet', async ({
    page,
    context,
  }) => {
    // Trocar de página enquanto o service worker assume a primeira visita às vezes deixa a nova sem ele
    await page.goto('/')
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await open(page)
    expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
    await context.setOffline(true)
    await choose(page, 'Pink')
    await buttonOf(page, 'Start').click()
    for (const noise of ['White', 'Brown', 'Pink']) {
      await choose(page, noise)
      await hearsSound(page)
    }
    await buttonOf(page, 'Pause').click()
    await hearsSilence(page)
    await buttonOf(page, 'Resume').click()
    await hearsSound(page)
  })

  test('o volume abaixa até o silêncio e aumenta na hora', async ({ page }) => {
    await open(page)
    await choose(page, 'Pink')
    await buttonOf(page, 'Start').click()
    await hearsSound(page)
    const control = page.getByRole('slider', { name: 'Volume' })
    await control.press('Home')
    await hearsSilence(page)
    await control.press('End')
    await expect.poll(() => volume(page)).toBeGreaterThan(0.1)
  })

  test('ir para a lista não corta nem recomeça o som', async ({ page }) => {
    await open(page)
    await choose(page, 'Brown')
    await buttonOf(page, 'Start').click()
    await hearsSound(page)
    const before = await page.evaluate(() => window.__sources)
    await buttonOf(page, 'Back').click()
    await expect(page.getByRole('complementary', { name: 'In progress' })).toBeVisible()
    await hearsSound(page)
    expect(await page.evaluate(() => window.__sources)).toBe(before)
  })

  test('o fim do foco cala o ruído, e o descanso fica em silêncio', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 23, 9) })
    await open(page)
    await choose(page, 'Pink')
    await buttonOf(page, 'Start').click()
    await hearsSound(page)
    await page.clock.fastForward(5 * 60_000 + 1_000)
    await expect(page.getByText('Ready for a short break')).toBeVisible()
    const sources = await page.evaluate(() => window.__sources)
    await buttonOf(page, 'Start').click()
    await expect(page.getByText('Short break', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => window.__sources)).toBe(sources)
    await expect(page.getByText('Background noise')).toBeHidden()
  })

  test('recarregar mantém a escolha e o tempo, e o som volta com um toque', async ({ page }) => {
    await open(page)
    await choose(page, 'White')
    await buttonOf(page, 'Start').click()
    await hearsSound(page)
    await page.reload()
    await expect(buttonOf(page, 'Pause')).toBeVisible()
    await expect(page.getByRole('radio', { name: 'White' })).toBeChecked()
    await page.getByRole('heading', { name: 'Ler' }).click()
    await hearsSound(page)
  })

  test('em duas abas, só uma toca, e a outra assume quando ela fecha', async ({ page, context }) => {
    await open(page)
    await choose(page, 'Pink')
    await buttonOf(page, 'Start').click()
    await hearsSound(page)
    const other = await context.newPage()
    await other.addInitScript(installMeter)
    await other.goto('/task/a')
    await other.getByRole('heading', { name: 'Ler' }).click()
    await expect(buttonOf(other, 'Pause')).toBeVisible()
    expect(await other.evaluate(() => window.__sources)).toBe(0)
    await page.close()
    await hearsSound(other)
  })
})
