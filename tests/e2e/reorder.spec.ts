import { expect, test } from '@playwright/test'
import { dragWithMouse, withSavedTasks, savedTasks } from './helpers'
import type { Page } from '@playwright/test'
import type { Task } from '@/tasks/model'

const three = [
  { id: 'a', title: 'Primeira', description: 'detalhe da primeira' },
  { id: 'b', title: 'Segunda' },
  { id: 'c', title: 'Terceira' },
]

const announcement = (page: Page) => page.locator('[id^="DndLiveRegion"]')

const titlesOnScreen = async (page: Page) => {
  const dragHandles = page.getByRole('button', { name: /^Drag: / })
  await expect(dragHandles.first()).toBeVisible()
  return dragHandles.evaluateAll((items) =>
    items.map((handle) => handle.getAttribute('aria-label')!.replace('Drag: ', '')),
  )
}
const savedOrder = async (page: Page) => (await savedTasks(page)).map((t: Task) => t.title)

test.describe('reordenar a lista', () => {
  test('arrastar com o mouse pela alça muda a ordem, grava e mantém depois de recarregar', async ({ page }) => {
    await withSavedTasks(page, three)
    await dragWithMouse(
      page,
      page.getByRole('button', { name: 'Drag: Terceira' }),
      page.getByRole('button', { name: 'Drag: Primeira' }),
    )
    await expect.poll(() => savedOrder(page)).toEqual(['Terceira', 'Primeira', 'Segunda'])
    await page.reload()
    expect(await titlesOnScreen(page)).toEqual(['Terceira', 'Primeira', 'Segunda'])
  })

  test('mover pelo teclado (Espaço, setas, Espaço) muda a ordem', async ({ page }) => {
    await withSavedTasks(page, three)
    const handle = page.getByRole('button', { name: 'Drag: Primeira' })
    await handle.focus()
    await page.keyboard.press('Space')
    await expect(handle).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(announcement(page)).toHaveText('Primeira: Later, position 2 of 3.')
    await page.keyboard.press('ArrowDown')
    await expect(announcement(page)).toHaveText('Primeira: Later, position 3 of 3.')
    await page.keyboard.press('Space')
    await expect.poll(() => savedOrder(page)).toEqual(['Segunda', 'Terceira', 'Primeira'])
  })

  test('Esc durante o arraste pelo teclado cancela e a ordem não muda', async ({ page }) => {
    await withSavedTasks(page, three)
    const handle = page.getByRole('button', { name: 'Drag: Primeira' })
    await handle.focus()
    await page.keyboard.press('Space')
    await expect(handle).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(announcement(page)).toHaveText('Primeira: Later, position 2 of 3.')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Space')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    expect(await savedOrder(page)).toEqual(['Primeira', 'Segunda', 'Terceira'])
  })

  test('mover não altera os outros campos das tarefas', async ({ page }) => {
    await withSavedTasks(page, three)
    const before = await savedTasks(page)
    await dragWithMouse(
      page,
      page.getByRole('button', { name: 'Drag: Primeira' }),
      page.getByRole('button', { name: 'Drag: Terceira' }),
    )
    await expect.poll(() => savedOrder(page)).toEqual(['Segunda', 'Terceira', 'Primeira'])
    const later = await savedTasks(page)
    expect(later.find((t: Task) => t.id === 'a')).toEqual(before.find((t: Task) => t.id === 'a'))
  })

  test('clicar no card (fora da alça) conclui a tarefa sem mexer na ordem', async ({ page }) => {
    await withSavedTasks(page, three)
    await page.getByRole('button', { name: /^Done: Segunda/ }).click()
    expect(await savedOrder(page)).toEqual(['Primeira', 'Segunda', 'Terceira'])
    expect((await savedTasks(page))[1].completed).toBe(true)
  })
})
