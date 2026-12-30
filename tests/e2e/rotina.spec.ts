import { expect, test } from '@playwright/test'
import { card, comTarefas, tarefasSalvas } from './helpers'
import type { Page } from '@playwright/test'
import type { Locator } from '@playwright/test'

const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const complete = (dentro: Page | Locator, title: string) =>
  dentro.getByRole('button', { name: `Done: ${title}` }).click()

async function abrirNoDia(page: Page, ...data: number[]) {
  await page.clock.setFixedTime(new Date(...(data as [number, number])))
  await page.goto('/')
}

test('UC-07: digitar o título e Enter cria a tarefa de hoje que se repete todo dia', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 23, 9, 0) })
  await page.goto('/')
  await page.getByLabel('Task title').fill('Read')
  await page.keyboard.press('Enter')
  await expect(section(page, 'Today').getByRole('listitem')).toContainText('Due today, every day')

  await page.getByLabel('Task title').fill('Buy a keyboard')
  await page.getByLabel('Repeat').selectOption({ label: "Don't repeat" })
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await complete(page, 'Buy a keyboard')
  await complete(page, 'Read')
  await expect(section(page, 'Today')).toContainText('All done for today')
  await expect(section(page, 'Later').getByRole('listitem')).toHaveCount(1)
  await expect(section(page, 'Later')).toContainText('Due Dec 24')

  await page.reload()
  await expect(section(page, 'Today').getByRole('listitem')).toHaveCount(2)
})

test('UC-08: na manhã seguinte, o que ficou aberto está em Today, e o que foi feito, em Yesterday', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 22, 9, 0) })
  await page.goto('/')
  for (const title of ['Read', 'Duolingo', 'Walk']) {
    await page.getByLabel('Task title').fill(title)
    await page.keyboard.press('Enter')
  }
  await complete(page, 'Read')

  await abrirNoDia(page, 2026, 11, 23, 7, 0)
  await expect(section(page, 'Today').getByRole('listitem')).toHaveCount(3)
  await expect(section(page, 'Today')).toContainText('0 of 3 done')
  await expect(section(page, 'Today').getByText('Overdue')).toHaveCount(2)
  await expect(section(page, 'Yesterday')).toHaveCount(0)
  await page.getByText('Completed (1)').click()
  await expect(section(page, 'Yesterday').getByRole('listitem')).toHaveCount(1)
  await expect(section(page, 'Yesterday')).toContainText('Read')

  await complete(page, 'Duolingo')
  await expect(section(page, 'Today')).toContainText('1 of 3 done')
})

test('UC-09: contas com prazo no dia 8 aparecem em Today no dia 8 e voltam no mês seguinte', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 23, 9, 0) })
  await page.goto('/')
  await page.getByLabel('Task title').fill('Split the bills')
  await page.getByLabel('Due date').fill('2027-01-08')
  await page.getByLabel('Repeat').selectOption({ label: 'Every month' })
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(section(page, 'Later')).toContainText('Due Jan 8, 2027, every month')

  await abrirNoDia(page, 2027, 0, 8, 7, 0)
  await expect(section(page, 'Today')).toContainText('Due today')
  await complete(page, 'Split the bills')
  await expect(section(page, 'Later')).toContainText('Due Feb 8, every month')
})

test('tocar no prazo do formulário abre o calendário, e limpar a data tira a repetição', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    window.__openings = 0
    HTMLInputElement.prototype.showPicker = () => void (window.__openings += 1)
  })
  await page.getByLabel('Due date').click()
  expect(await page.evaluate(() => window.__openings)).toBe(1)
  await page.getByLabel('Due date').fill('')
  await expect(page.getByText('No due date')).toBeVisible()
  await expect(page.getByLabel('Repeat')).toHaveCount(0)
})

test('excluir a tarefa aberta encerra a rotina, e as tarefas antigas mantêm o que tinham', async ({ page }) => {
  await comTarefas(page, [
    { id: 'v', title: 'Old one' },
    { id: 'd', title: 'Daily', dueDate: '2026-12-01', repeat: 'daily' },
  ])
  expect(await tarefasSalvas(page)).toMatchObject([
    { dueDate: null, repeat: null },
    { dueDate: '2026-12-01', repeat: 'daily' },
  ])
  await card(page, 'Daily').getByRole('link').click()
  await page.getByRole('button', { name: 'Delete task' }).click()
  await page.reload()
  expect((await tarefasSalvas(page)).map(({ title }: { title: string }) => title)).toEqual(['Old one'])
})
