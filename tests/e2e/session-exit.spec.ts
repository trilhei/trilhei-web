import { readdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { appReady, prepareReview, saveForNextVisit, withSavedTasks } from './helpers'
import type { Page } from '@playwright/test'

// Os números são os critérios de docs/specs/17-session-exit.md
const TOPICS = readdirSync('src/cards/ready').map((file) => file.replace('.json', ''))
const exit = (page: Page) => page.getByRole('button', { name: /^(End session|Encerrar sessão)$/ })
const start = (page: Page) => page.getByRole('button', { name: /^(Start|Começar)$/ }).click()
const title = (page: Page) => page.getByRole('heading', { level: 1 })
const scrollDown = (page: Page) => page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

// Rola até o fim, passa para o próximo e confere o botão e a pergunta que recebe o foco
async function keepsInView(page: Page, question: () => ReturnType<Page['locator']>) {
  await scrollDown(page)
  await expect(exit(page)).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(exit(page)).toBeInViewport({ ratio: 1 })
  await expect(question()).toBeFocused()
  const [button, text] = [await exit(page).boundingBox(), await question().boundingBox()]
  expect(text!.y).toBeGreaterThanOrEqual(button!.y + button!.height)
}

// Uma palavra quebrada ocupa mais de uma linha
const layoutProblems = (page: Page) =>
  page.evaluate(() => {
    const text = document.querySelector('h1')!.firstChild!
    const broken = [...text.textContent!.matchAll(/\S+/g)].filter(({ 0: word, index }) => {
      const range = document.createRange()
      range.setStart(text, index)
      range.setEnd(text, index + word.length)
      return range.getClientRects().length > 1
    })
    const wide = document.documentElement.scrollWidth > window.innerWidth
    return [...broken.map(([word]) => word), ...(wide ? ['rolagem lateral'] : [])]
  })

for (const size of [
  { width: 360, height: 640 },
  { width: 1280, height: 800 },
]) {
  test.describe(`em ${size.width} px`, () => {
    test.use({ viewport: size })

    test('SAIR-01.1: "End session" fica no canto superior direito', async ({ page }) => {
      await page.goto('/review/redes')
      await start(page)
      const [button, name, card] = [
        await exit(page).boundingBox(),
        await title(page).boundingBox(),
        await page.getByText('0 of 10 done').locator('xpath=ancestor::*[1]').boundingBox(),
      ]
      expect(button!.x).toBeGreaterThanOrEqual(name!.x + name!.width)
      expect(button!.x + button!.width).toBeCloseTo(card!.x + card!.width, 0)
      expect(button!.y + button!.height).toBeLessThan(card!.y)
      expect(button!.y).toBeLessThan(60)
    })
  })
}

test.describe('em um celular pequeno', () => {
  test.use({ viewport: { width: 360, height: 640 } })

  test('SAIR-01.2: em "Multiple choice", o botão continua à vista e não cobre a pergunta', async ({ page }) => {
    await prepareReview(page, { format: 'multiple-choice' })
    await start(page)
    for (let i = 0; i < 8; i += 1) {
      await page.getByRole('listitem').getByRole('button').first().click()
      await keepsInView(page, () => page.getByRole('heading', { level: 2 }))
    }
    await exit(page).click()
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  })

  test('SAIR-01.2: em "Fill in the blank" também', async ({ page }) => {
    await page.goto('/review/docker')
    await page.getByText('Fill in the blank', { exact: true }).click()
    await start(page)
    for (let i = 0; i < 4; i += 1) {
      await page.getByRole('button', { name: 'Show answer' }).click()
      await keepsInView(page, () => page.getByRole('heading', { level: 2 }))
    }
  })

  test('SAIR-01.2: um assunto importado de nome enorme não faz a barra tomar a tela', async ({ page }) => {
    const topic = 'nome-de-assunto-importado '.repeat(8).trim()
    const cards = [1, 2].map((n) => ({ id: `${n}`, topic, theme: 'T', question: `P${n}`, answer: 'R' }))
    await page.goto('/review')
    await saveForNextVisit(page, { cards })
    await page.goto(`/review/${encodeURIComponent(topic)}`)
    await start(page)
    await expect(exit(page)).toBeInViewport({ ratio: 1 })
    expect((await page.getByRole('banner').boundingBox())!.height).toBeLessThanOrEqual(48)
  })

  test('SAIR-01.2: o aviso de que nada foi salvo não cobre o botão', async ({ page }) => {
    await page.goto('/')
    await appReady(page)
    await page.evaluate(() => {
      const original = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key === 'tasks') throw new DOMException('cheio', 'QuotaExceededError')
        original.call(this, key, value)
      }
    })
    await page.getByPlaceholder(/./).first().fill('Ler')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByRole('link', { name: 'Review', exact: true }).click()
    await page.getByRole('link', { name: /^Networks/ }).click()
    await page.getByText('Multiple choice', { exact: true }).click()
    await start(page)
    await page.getByRole('listitem').getByRole('button').first().click()
    await scrollDown(page)
    // O clique do Playwright rola a tela para escapar do que cobre o botão, então o teste olha o ponto
    const onTop = await exit(page).evaluate((button) => {
      const { x, y, width, height } = button.getBoundingClientRect()
      return [0.1, 0.5, 0.9].every((part) =>
        button.contains(document.elementFromPoint(x + width / 2, y + height * part)),
      )
    })
    expect(onTop).toBe(true)
  })
})

for (const language of ['en', 'pt'] as const) {
  test.describe(`em 320 px, ${language}`, () => {
    test.use({ viewport: { width: 320, height: 640 }, locale: language === 'en' ? 'en-US' : 'pt-BR' })

    test('SAIR-01.5: o botão cabe ao lado do nome de cada assunto, sem quebrar palavra', async ({ page }) => {
      for (const topic of [...TOPICS, 'all']) {
        await page.goto(`/review/${topic}`)
        await start(page)
        // Cada aparelho usa a própria letra. A DejaVu Sans é mais larga que a Roboto, do Android
        for (const font of ['', 'DejaVu Sans']) {
          await page.evaluate((family) => {
            document.querySelectorAll<HTMLElement>('header *').forEach((item) => (item.style.fontFamily = family))
          }, font)
          await expect(exit(page)).toBeInViewport({ ratio: 1 })
          expect(await layoutProblems(page), `${topic} ${font}`).toEqual([])
        }
      }
    })

    test('SAIR-01.5: nas sessões abertas por Today também', async ({ page }) => {
      const due = { stage: 1, dueDate: '2020-01-02', lastDate: '2020-01-01', reviews: 1, misses: 0 }
      await page.goto('/')
      await saveForNextVisit(page, { cardReviews: { 'redes-roteador-olha': due, 'fill-docker-run-port': due } })
      for (const address of ['/review/today', '/review/blanks']) {
        await page.goto(address)
        await expect(exit(page)).toBeInViewport({ ratio: 1 })
        expect(await layoutProblems(page), address).toEqual([])
      }
    })
  })
}

test.describe('com o celular deitado', () => {
  test.use({ viewport: { width: 640, height: 320 } })

  test('SAIR-01.2: a pergunta que nasceria atrás da barra para abaixo dela', async ({ page }) => {
    await prepareReview(page, { format: 'multiple-choice' })
    await start(page)
    const question = page.getByRole('heading', { level: 2 })
    const top = await question.evaluate((title) => title.getBoundingClientRect().top + window.scrollY)
    await page.getByRole('listitem').getByRole('button').first().click()
    // `click()` no próprio elemento, porque o do Playwright rolaria a tela até "Next"
    await page.evaluate((y) => window.scrollTo(0, y), top + 10)
    await page.getByRole('button', { name: 'Next' }).evaluate((button: HTMLElement) => button.click())
    await expect(question).toBeFocused()
    const [button, text] = [await exit(page).boundingBox(), await question.boundingBox()]
    expect(text!.y).toBeGreaterThanOrEqual(button!.y + button!.height)
  })
})

test.describe('fora da sessão', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('o título da tarefa e o da meta mantêm o tamanho', async ({ page }) => {
    const goal = { id: 'm', name: 'Curso', period: 'year', endDate: '2099-12-31', pace: null, modules: [] }
    await withSavedTasks(page, [{ id: 'a', title: 'Ler' }], { goals: [goal] })
    for (const address of ['/task/a', '/goals/m']) {
      await page.goto(address)
      await expect(title(page)).toHaveCSS('font-size', '24px')
    }
  })
})
