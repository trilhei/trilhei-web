import { expect, test } from '@playwright/test'
import { appReady, card, withSavedTasks, savedTasks } from './helpers'
import type { Page } from '@playwright/test'

const PORTUGUESE =
  /[áàâãéêíóôõúç]|\b(hoje|depois|tarefas?|etapas?|foco|focos|pausa|prazo|voltar|excluir|salvar|cancelar|iniciar|continuar|semana|dias?|mês|todo|toda|sobre|para|uma?|de|em|com|não)\b/i

// O cartão fica no idioma em que foi escrito, e por isso é marcado com lang
const texts = (page: Page) =>
  page.evaluate(() => {
    const cards = [...document.querySelectorAll<HTMLElement>('[lang="pt-BR"]')]
    cards.forEach((el) => (el.hidden = true))
    const attributes = ['aria-label', 'title', 'placeholder', 'alt'].flatMap((name) =>
      [...document.querySelectorAll(`[${name}]:not([lang="pt-BR"])`)].map((el) => el.getAttribute(name)!),
    )
    const visible = document.body.innerText.split('\n')
    cards.forEach((el) => (el.hidden = false))
    return [document.title, ...visible, ...attributes].filter((text) => text!.trim() !== '')
  })

async function onlyEnglish(page: Page) {
  await appReady(page)
  const found = await texts(page)
  expect(found.length).toBeGreaterThan(3)
  expect(found.filter((text) => PORTUGUESE.test(text))).toEqual([])
}

test('UC-13: nenhuma tela mostra português, e o texto da pessoa fica como ela escreveu', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 23, 9, 0) })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByText('Enter a task title.')).toBeVisible()

  await withSavedTasks(page, [
    {
      id: 'a',
      title: 'Read',
      priority: 'high',
      dueDate: '2026-12-22',
      repeat: 'weekly',
      subtasks: [{ id: '1', title: 'Chapter 1' }],
    },
    { id: 'b', title: 'Run', priority: 'low', todaySince: '2026-12-20', repeat: 'monthly', dueDate: '2027-01-10' },
    { id: 'c', title: 'Cook', createdAt: '2026-12-20T12:00:00.000Z' },
    { id: 'd', title: 'Walk', completed: true, completedAt: '2026-12-22T12:00:00.000Z' },
  ])
  await page.getByText(/^Completed/).click()
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'Settings' }).click()
  await onlyEnglish(page)

  for (const address of ['/summary', '/about', '/task/a', '/task/nope']) {
    await page.goto(address)
    await onlyEnglish(page)
  }
  await page.goto('/task/a')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'Skip to break' }).click()
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'Edit title' }).click()
  await onlyEnglish(page)

  await page.goto('/goals')
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'New goal' }).click()
  await page.getByLabel('Name').fill('Course')
  await page.getByLabel('Steps', { exact: true }).fill('# One\nFirst\nSecond')
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('0 of 2 steps')).toBeVisible()
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'Edit steps' }).click()
  await onlyEnglish(page)
  await page.goto('/goals/calendar')
  await expect(page.getByRole('table')).toBeVisible()
  await onlyEnglish(page)

  await page.goto('/cards')
  await expect(page.getByText('Choose file')).toBeVisible()
  await onlyEnglish(page)

  await page.goto('/review')
  await expect(page.getByRole('link', { name: /^React/ })).toBeVisible()
  await onlyEnglish(page)
  await page.getByRole('link', { name: /^Concurrency in practice/ }).click()
  await expect(page.getByText('Suggested next')).toBeVisible()
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'Follow this path' }).click()
  await onlyEnglish(page)
  await page.goto('/review/sistemas?concept=so-concorrencia')
  await expect(page.getByText(/^Builds on:/)).toBeVisible()
  await onlyEnglish(page)
  await page.goto('/review')
  await page.getByRole('link', { name: /^React/ }).click()
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'Start' }).click()
  await onlyEnglish(page)
  await page.getByRole('button', { name: 'Show answer' }).click()
  await onlyEnglish(page)

  await page.goto('/')
  await page.getByLabel('Task title').fill('Reunião às 9h: pão de açúcar')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(card(page, 'Reunião às 9h: pão de açúcar')).toBeVisible()
  expect((await savedTasks(page)).at(-1)!.title).toBe('Reunião às 9h: pão de açúcar')
})

test('o nome do app instalado e a descrição estão em inglês', async ({ request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest).toMatchObject({ name: 'Task Manager', short_name: 'Tasks', lang: 'en', id: '/' })
  expect(manifest.description).not.toMatch(PORTUGUESE)
})
