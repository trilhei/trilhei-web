import { expect, test } from '@playwright/test'
import { dragWithTouch, withSavedTasks, prepareReview, rightAnswer, saveInBrowser, savedTasks } from './helpers'
import type { Page } from '@playwright/test'
import type { Task } from '@/tasks/model'

const savedOrder = async (page: Page) => (await savedTasks(page)).map((t: Task) => t.title)

test.describe('reordenar com o dedo (celular)', () => {
  test.beforeEach(async ({ page }) => {
    await withSavedTasks(page, [
      {
        id: 'a',
        title: 'Primeira',
        subtasks: [
          { id: 's1', title: 'Passo A' },
          { id: 's2', title: 'Passo B' },
        ],
      },
      { id: 'b', title: 'Segunda' },
      { id: 'c', title: 'Terceira' },
    ])
  })

  test('segurar a alça e arrastar muda a ordem da lista', async ({ page }) => {
    await dragWithTouch(
      page,
      page.getByRole('button', { name: 'Drag: Terceira' }),
      page.getByRole('button', { name: 'Drag: Primeira' }),
    )
    await expect.poll(() => savedOrder(page)).toEqual(['Terceira', 'Primeira', 'Segunda'])
  })

  test('segurar e arrastar muda a ordem das etapas de uma meta', async ({ page }) => {
    await page.evaluate(() => {
      const steps = ['One', 'Two', 'Three'].map((title) => ({ id: title, title, doneDate: null }))
      const goal = {
        id: 'm',
        name: 'Course',
        period: 'year',
        endDate: '2099-12-31',
        pace: null,
        modules: [{ id: 'x', name: '', steps }],
      }
      localStorage.setItem('goals', JSON.stringify([goal]))
    })
    await page.goto('/goals/m')
    await page.getByRole('button', { name: 'Edit steps' }).tap()
    await dragWithTouch(
      page,
      page.getByRole('button', { name: 'Drag: Three' }),
      page.getByRole('button', { name: 'Drag: One' }),
    )
    const order = () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem('goals')!)[0].modules[0].steps.map(({ id }: { id: string }) => id),
      )
    await expect.poll(order).toEqual(['Three', 'One', 'Two'])
  })

  test('UC-11: segurar e arrastar leva a tarefa de Later para Today', async ({ page }) => {
    const today = new Date().toLocaleDateString('en-CA')
    await dragWithTouch(page, page.getByRole('button', { name: 'Drag: Segunda' }), page.getByText('Drag a task here'))
    await expect(page.getByRole('region', { name: 'Today' }).getByRole('listitem')).toHaveText([/Segunda/])
    expect((await savedTasks(page)).map((t: Task) => t.todaySince)).toEqual([null, today, null])
  })

  test('arrastar sem segurar (rolagem rápida) não reordena', async ({ page }) => {
    await dragWithTouch(
      page,
      page.getByRole('button', { name: 'Drag: Terceira' }),
      page.getByRole('button', { name: 'Drag: Primeira' }),
      { holdMs: 0 },
    )
    await page.waitForTimeout(300)
    expect(await savedOrder(page)).toEqual(['Primeira', 'Segunda', 'Terceira'])
  })

  test('segurar e arrastar também reordena os passos do roteiro', async ({ page }) => {
    await page.goto('/task/a')
    await dragWithTouch(
      page,
      page.getByRole('button', { name: 'Drag: Passo B' }),
      page.getByRole('button', { name: 'Drag: Passo A' }),
    )
    await expect
      .poll(async () => (await savedTasks(page))[0].subtasks.map((s: { title: string; done: boolean }) => s.title))
      .toEqual(['Passo B', 'Passo A'])
  })
})

test.describe('revisar com o dedo (celular)', () => {
  test('TRILHA-01: abrir o último conceito da trilha, estudar e voltar para ela', async ({ page }) => {
    await page.goto('/review')
    await page.getByRole('link', { name: /^Concurrency in practice/ }).tap()
    await page.getByRole('link', { name: /Falhas entre serviços/ }).tap()
    await page.getByRole('button', { name: 'Start' }).tap()
    await page.getByRole('button', { name: 'Show answer' }).tap()
    await page.getByRole('button', { name: 'I knew it' }).tap()
    await page.getByRole('button', { name: 'Back' }).tap()
    await expect(page.getByRole('listitem').filter({ hasText: 'Falhas entre serviços' })).toContainText('Learning')
  })

  test('TRILHA-02: seguir a trilha só com toque, sem um dos conceitos', async ({ page }) => {
    await page.goto('/review/path/concorrencia')
    await page.getByRole('button', { name: 'Follow this path' }).tap()
    await page.getByText('Memória', { exact: true }).tap()
    await page.getByRole('button', { name: 'Save' }).tap()
    await expect(page.getByText('0 of 5 steps')).toBeVisible()
  })

  test('TRILHA-03: a base do tema abre com um toque', async ({ page }) => {
    await page.goto('/review/sistemas?concept=so-concorrencia')
    await page.getByRole('link', { name: 'Processos e threads' }).tap()
    await expect(page.getByRole('radio', { name: 'Processos e threads' })).toBeChecked()
  })

  for (const format of ['flashcards', 'multiple-choice', 'true-false'] as const) {
    test(`CU-01: uma sessão inteira só com toque, em ${format}`, async ({ page }) => {
      const total = await prepareReview(page, { theme: 'DNS', format })
      await page.getByRole('button', { name: 'Start' }).tap()
      for (let doneCount = 0; doneCount < total; doneCount += 1) {
        await expect(page.getByText(`${doneCount} of ${total} done`)).toBeVisible()
        if (format === 'flashcards') await page.getByRole('button', { name: 'Show answer' }).tap()
        await (await rightAnswer(page, format)).tap()
        if (format !== 'flashcards') await page.getByRole('button', { name: 'Next' }).tap()
      }
      await expect(page.getByText(`${total} of ${total} right the first time`)).toBeVisible()
    })
  }

  test('LACUNA-01: montar o comando só com toque', async ({ page }) => {
    const record = { stage: 1, dueDate: '2026-12-20', lastDate: '2026-12-17', reviews: 1, misses: 0 }
    await saveInBrowser(page, { cardReviews: { 'fill-docker-run-port': record } })
    await page.goto('/')
    await page.getByRole('link', { name: 'Fill in 1 blank' }).tap()
    for (const name of ['-p', '8080:80', 'Check']) await page.getByRole('button', { name, exact: true }).tap()
    await expect(page.getByRole('status', { name: 'Result' })).toHaveText('Correct')
  })
})
