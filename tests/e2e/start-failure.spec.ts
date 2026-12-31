import { expect, test } from '@playwright/test'

// Na primeira visita nada está guardado no aparelho ainda
test.use({ serviceWorkers: 'block' })

test('se a internet cai antes de os textos chegarem, o app avisa e abre na nova tentativa', async ({ page }) => {
  await page.route('**/assets/en-*.js', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('The app could not load.')

  await page.unroute('**/assets/en-*.js')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('link', { name: 'Tasks' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test.describe('em um aparelho em português', () => {
  test.use({ locale: 'pt-BR' })

  test('o aviso sai em português, e a página diz isso ao leitor de tela', async ({ page }) => {
    await page.route('**/assets/pt-*.js', (route) => route.abort())
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText('O app não carregou.')
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  })
})
