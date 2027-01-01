import { readdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { prepareReview } from './helpers'
import type { Page } from '@playwright/test'

// Os números são os critérios de docs/specs/17-session-exit.md
const TOPICS = readdirSync('src/cards/ready').map((file) => file.replace('.json', ''))
const exit = (page: Page) => page.getByRole('button', { name: /^(End session|Encerrar sessão)$/ })

test.describe('em um celular pequeno', () => {
  test.use({ viewport: { width: 360, height: 640 } })

  test('SAIR-01.2: "End session" continua à vista ao rolar, e não cobre a pergunta seguinte', async ({ page }) => {
    await prepareReview(page, { format: 'multiple-choice' })
    await page.getByRole('button', { name: 'Start' }).click()
    for (let i = 0; i < 5; i += 1) {
      await page.getByRole('listitem').getByRole('button').first().click()
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      await expect(exit(page)).toBeInViewport({ ratio: 1 })
      await page.getByRole('button', { name: 'Next' }).click()
      await expect(exit(page)).toBeInViewport({ ratio: 1 })
      const question = page.getByRole('heading', { level: 2 })
      await expect(question).toBeFocused()
      const [button, text] = [await exit(page).boundingBox(), await question.boundingBox()]
      expect(text!.y).toBeGreaterThanOrEqual(button!.y + button!.height)
    }
    await exit(page).click()
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  })
})

for (const language of ['en', 'pt'] as const) {
  test.describe(`em 320 px, ${language}`, () => {
    test.use({ viewport: { width: 320, height: 640 }, locale: language === 'en' ? 'en-US' : 'pt-BR' })

    test('SAIR-01.5: o botão cabe ao lado do nome de cada assunto, sem quebrar palavra', async ({ page }) => {
      for (const topic of [...TOPICS, 'all']) {
        await page.goto(`/review/${topic}`)
        await page.getByRole('button', { name: /^(Start|Começar)$/ }).click()
        await expect(exit(page)).toBeInViewport({ ratio: 1 })
        const problems = await page.evaluate(() => {
          const title = document.querySelector('h1')!
          const text = title.firstChild!
          const broken = [...text.textContent!.matchAll(/\S+/g)].filter(({ 0: word, index }) => {
            const range = document.createRange()
            range.setStart(text, index)
            range.setEnd(text, index + word.length)
            return range.getClientRects().length > 1
          })
          const wide = document.documentElement.scrollWidth > window.innerWidth
          return [...broken.map(([word]) => word), ...(wide ? ['rolagem lateral'] : [])]
        })
        expect(problems, topic).toEqual([])
      }
    })
  })
}
