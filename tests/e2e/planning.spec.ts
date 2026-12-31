import { expect, test } from '@playwright/test'
import { card, withSavedTasks, moveTo, pickUp, savedTasks } from './helpers'
import type { Page } from '@playwright/test'

const MORNING = new Date(2026, 11, 23, 9, 0)
const TODAY = '2026-12-23'
const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const items = (page: Page, name: string) => section(page, name).getByRole('listitem')

const list = [
  { id: 'a', title: 'Alpha', dueDate: TODAY, repeat: 'weekly' },
  { id: 'b', title: 'Beta', todaySince: TODAY },
  { id: 'c', title: 'Gamma', dueDate: '2026-12-30' },
  { id: 'd', title: 'Delta' },
]

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: MORNING })
  await withSavedTasks(page, list)
})

test('UC-11: arrastar de Later para o topo de Today, com o mesmo prazo, e reencontrar depois de recarregar', async ({
  page,
}) => {
  await pickUp(page, 'Gamma')
  await moveTo(page, card(page, 'Alpha'), 0.2)
  await page.mouse.up()
  await expect(items(page, 'Today')).toHaveText([/Gamma/, /Alpha/, /Beta/])
  await page.reload()
  await expect(items(page, 'Today')).toHaveText([/Gamma/, /Alpha/, /Beta/])
  await expect(items(page, 'Later')).toHaveText([/Delta/])
  expect((await savedTasks(page)).find(({ id }: { id: string }) => id === 'c')!.dueDate).toBe('2026-12-30')
})

test('o card acompanha o ponteiro até a outra seção', async ({ page }) => {
  await pickUp(page, 'Delta')
  await moveTo(page, card(page, 'Alpha'))
  const target = await card(page, 'Alpha').boundingBox()
  const copy = page.locator('[aria-hidden="true"][inert]').filter({ hasText: 'Delta' })
  await expect
    .poll(async () => {
      const { y, height } = (await copy.boundingBox())!
      return Math.abs(y + height / 2 - (target!.y + target!.height / 2))
    })
    .toBeLessThan(2)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(copy).toHaveCount(0)
})

test('soltar entre duas tarefas ou depois da última respeita a posição', async ({ page }) => {
  await pickUp(page, 'Delta')
  await moveTo(page, card(page, 'Alpha'), 0.85)
  await page.mouse.up()
  await expect(items(page, 'Today')).toHaveText([/Alpha/, /Delta/, /Beta/])
  await pickUp(page, 'Gamma')
  await moveTo(page, card(page, 'Beta'), 0.9)
  await page.mouse.up()
  await expect(items(page, 'Today')).toHaveText([/Alpha/, /Delta/, /Beta/, /Gamma/])
})

test('UC-11: arrastar para Later a que vence hoje adia para amanhã, e Undo devolve seção, posição e prazo', async ({
  page,
}) => {
  const before = await savedTasks(page)
  await pickUp(page, 'Alpha')
  await moveTo(page, card(page, 'Delta'), 0.9)
  await page.mouse.up()
  await expect(page.getByRole('status').filter({ hasText: 'Moved to tomorrow' })).toBeVisible()
  await expect(items(page, 'Later')).toHaveText([/Gamma/, /Delta/, /Alpha.*Due Dec 24/])
  // O dnd-kit ignora cliques por 50 ms depois de soltar
  await page.waitForTimeout(100)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(items(page, 'Today')).toHaveText([/Alpha.*Due today/, /Beta/])
  expect(await savedTasks(page)).toEqual(before)
})

test('a seção vazia aparece como destino durante o arraste', async ({ page }) => {
  await withSavedTasks(page, [{ id: 'b', title: 'Beta', todaySince: TODAY }])
  await expect(section(page, 'Later')).toHaveCount(0)
  await pickUp(page, 'Beta')
  await expect(section(page, 'Later')).toContainText('Drop here to do it later.')
  await moveTo(page, page.getByText('Drop here to do it later.'))
  await page.mouse.up()
  await expect(items(page, 'Later')).toHaveText([/Beta/])

  await pickUp(page, 'Beta')
  await moveTo(page, page.getByText('Drag a task here'))
  await page.mouse.up()
  await expect(items(page, 'Today')).toHaveText([/Beta/])
  await expect(page.getByText('Moved to tomorrow')).toHaveCount(0)
})

test('Esc ou soltar fora das seções mantém tudo como estava', async ({ page }) => {
  const before = await savedTasks(page)
  await pickUp(page, 'Alpha')
  await moveTo(page, card(page, 'Delta'))
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await pickUp(page, 'Delta')
  await moveTo(page, page.getByLabel('Task title'))
  await page.mouse.up()
  await expect(items(page, 'Today')).toHaveText([/Alpha/, /Beta/])
  expect(await savedTasks(page)).toEqual(before)
})

test('pelo teclado: Espaço, setas e Espaço levam a tarefa para a outra seção', async ({ page }) => {
  const handle = page.getByRole('button', { name: 'Drag: Gamma' })
  const announcement = page.locator('[id^="DndLiveRegion"]')
  await handle.focus()
  await page.keyboard.press('Space')
  await expect(handle).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('ArrowUp')
  await expect(announcement).toHaveText('Gamma: Today, position 2 of 3.')
  await page.keyboard.press('ArrowUp')
  await expect(announcement).toHaveText('Gamma: Today, position 1 of 3.')
  await page.keyboard.press('Space')
  await expect(items(page, 'Today')).toHaveText([/Gamma/, /Alpha/, /Beta/])
  await expect(page.getByRole('button', { name: 'Drag: Gamma' })).toBeFocused()
})

test('uma concluída não muda de seção', async ({ page }) => {
  await card(page, 'Beta').getByRole('button', { name: 'Done: Beta' }).click()
  const before = await savedTasks(page)
  await pickUp(page, 'Beta')
  await moveTo(page, card(page, 'Delta'))
  await page.mouse.up()
  await expect(items(page, 'Today')).toHaveText([/Alpha/, /Beta/])
  expect(await savedTasks(page)).toEqual(before)
})

test('se outra aba muda a lista durante o arraste, a tarefa certa é movida', async ({ page, context }) => {
  await pickUp(page, 'Gamma')
  await moveTo(page, card(page, 'Alpha'), 0.2)
  const other = await context.newPage()
  await other.addInitScript(() => {
    const [a, b, c, d] = JSON.parse(localStorage.getItem('tasks')!)
    localStorage.setItem(
      'tasks',
      JSON.stringify([{ ...d, id: 'z', title: 'Zeta' }, b, c, d, { ...a, title: 'Alpha 2' }]),
    )
  })
  await other.goto('/')
  await expect(card(page, 'Zeta')).toBeVisible()
  await page.mouse.up()
  await expect(items(page, 'Today').filter({ hasText: 'Gamma' })).toHaveCount(1)
  expect((await savedTasks(page)).map(({ title }: { title: string }) => title).sort()).toEqual([
    'Alpha 2',
    'Beta',
    'Delta',
    'Gamma',
    'Zeta',
  ])
})
