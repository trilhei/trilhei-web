import { expect, test } from '@playwright/test'
import { arrastarComMouse, comTarefas, tarefasSalvas } from './helpers'
import type { Page } from '@playwright/test'
import type { Task } from '@/tasks/model'

const tres = [
  { id: 'a', title: 'Primeira', description: 'detalhe da primeira' },
  { id: 'b', title: 'Segunda' },
  { id: 'c', title: 'Terceira' },
]

const anuncio = (page: Page) => page.locator('[id^="DndLiveRegion"]')

const titulosNaTela = async (page: Page) => {
  const alcas = page.getByRole('button', { name: /^Drag: / })
  await expect(alcas.first()).toBeVisible()
  return alcas.evaluateAll((items) => items.map((alca) => alca.getAttribute('aria-label')!.replace('Drag: ', '')))
}
const ordemSalva = async (page: Page) => (await tarefasSalvas(page)).map((t: Task) => t.title)

test.describe('reordenar a lista', () => {
  test('arrastar com o mouse pela alça muda a ordem, grava e mantém depois de recarregar', async ({ page }) => {
    await comTarefas(page, tres)
    await arrastarComMouse(
      page,
      page.getByRole('button', { name: 'Drag: Terceira' }),
      page.getByRole('button', { name: 'Drag: Primeira' }),
    )
    await expect.poll(() => ordemSalva(page)).toEqual(['Terceira', 'Primeira', 'Segunda'])
    await page.reload()
    expect(await titulosNaTela(page)).toEqual(['Terceira', 'Primeira', 'Segunda'])
  })

  test('mover pelo teclado (Espaço, setas, Espaço) muda a ordem', async ({ page }) => {
    await comTarefas(page, tres)
    const alca = page.getByRole('button', { name: 'Drag: Primeira' })
    await alca.focus()
    await page.keyboard.press('Space')
    await expect(alca).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(anuncio(page)).toContainText('over droppable area b')
    await page.keyboard.press('ArrowDown')
    await expect(anuncio(page)).toContainText('over droppable area c')
    await page.keyboard.press('Space')
    await expect.poll(() => ordemSalva(page)).toEqual(['Segunda', 'Terceira', 'Primeira'])
  })

  test('Esc durante o arraste pelo teclado cancela e a ordem não muda', async ({ page }) => {
    await comTarefas(page, tres)
    const alca = page.getByRole('button', { name: 'Drag: Primeira' })
    await alca.focus()
    await page.keyboard.press('Space')
    await expect(alca).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(anuncio(page)).toContainText('over droppable area b')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Space')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    expect(await ordemSalva(page)).toEqual(['Primeira', 'Segunda', 'Terceira'])
  })

  test('mover não altera os outros campos das tarefas', async ({ page }) => {
    await comTarefas(page, tres)
    const before = await tarefasSalvas(page)
    await arrastarComMouse(
      page,
      page.getByRole('button', { name: 'Drag: Primeira' }),
      page.getByRole('button', { name: 'Drag: Terceira' }),
    )
    await expect.poll(() => ordemSalva(page)).toEqual(['Segunda', 'Terceira', 'Primeira'])
    const later = await tarefasSalvas(page)
    expect(later.find((t: Task) => t.id === 'a')).toEqual(before.find((t: Task) => t.id === 'a'))
  })

  test('clicar no card (fora da alça) conclui a tarefa sem mexer na ordem', async ({ page }) => {
    await comTarefas(page, tres)
    await page.getByRole('button', { name: /^Done: Segunda/ }).click()
    expect(await ordemSalva(page)).toEqual(['Primeira', 'Segunda', 'Terceira'])
    expect((await tarefasSalvas(page))[1].completed).toBe(true)
  })
})
