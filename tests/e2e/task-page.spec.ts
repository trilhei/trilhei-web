import { expect, test } from '@playwright/test'
import { dragWithMouse, card, withSavedTasks, savedTasks } from './helpers'
import type { Page } from '@playwright/test'

const bill = { id: 'luz', title: 'Pagar conta de luz', description: 'Vence dia 20\nPelo app do banco' }
const description = (page: Page) => page.getByRole('textbox', { name: 'Description', exact: true })
const savedTask = async (page: Page) => (await savedTasks(page))[0]

test.describe('página de detalhes', () => {
  test('o título abre /task/<id> com título e descrição completa, e "Back" retorna à lista', async ({ page }) => {
    await withSavedTasks(page, [bill])
    await card(page, 'Pagar conta de luz').getByRole('link').click()
    await expect(page).toHaveURL('/task/luz')
    await expect(page.getByRole('heading', { name: 'Pagar conta de luz' })).toBeVisible()
    await expect(description(page)).toHaveValue(bill.description)

    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL('/')
  })

  test('prioridade e estimativa mudam com um clique e continuam depois de recarregar', async ({ page }) => {
    await withSavedTasks(page, [bill])
    await page.goto('/task/luz')
    await page.getByText('High', { exact: true }).click()
    await page.getByRole('button', { name: 'Increase estimated pomodoros' }).click()
    await expect.poll(async () => (await savedTask(page)).priority).toBe('high')
    await expect.poll(async () => (await savedTask(page)).pomodorosEstimated).toBe(2)

    await page.reload()
    await expect(page.getByRole('radio', { name: 'High' })).toBeChecked()
  })

  test('roteiro: adicionar, marcar e excluir passos, com o "Agora" seguindo o primeiro passo aberto', async ({
    page,
  }) => {
    await withSavedTasks(page, [bill])
    await page.goto('/task/luz')
    await expect(page.getByText('Now: Pagar conta de luz')).toBeVisible()

    await page.getByRole('button', { name: 'Add step' }).click()
    await expect(page.getByText('Enter a step.')).toBeVisible()

    for (const stage of ['Pegar o boleto', 'Abrir o app', 'Pagar']) {
      await page.getByLabel('New step').fill(stage)
      await page.getByLabel('New step').press('Enter')
    }
    await expect(page.getByText('Now: Pegar o boleto')).toBeVisible()

    await page.getByRole('checkbox', { name: 'Step done: Pegar o boleto' }).check()
    await expect(page.getByText('Now: Abrir o app')).toBeVisible()

    await page.getByRole('button', { name: 'Delete step: Abrir o app' }).click()
    await expect(page.getByText('Now: Pagar', { exact: true })).toBeVisible()

    await page.reload()
    const stepCount = (await savedTask(page)).subtasks.map((s: { title: string; done: boolean }) => [s.title, s.done])
    expect(stepCount).toEqual([
      ['Pegar o boleto', true],
      ['Pagar', false],
    ])
  })

  test('roteiro: arrastar um passo com o mouse muda a ordem', async ({ page }) => {
    await withSavedTasks(page, [
      {
        ...bill,
        subtasks: [
          { id: 's1', title: 'Passo A' },
          { id: 's2', title: 'Passo B' },
        ],
      },
    ])
    await page.goto('/task/luz')
    await dragWithMouse(
      page,
      page.getByRole('button', { name: 'Drag: Passo B' }),
      page.getByRole('button', { name: 'Drag: Passo A' }),
    )
    await expect
      .poll(async () => (await savedTask(page)).subtasks.map((s: { title: string; done: boolean }) => s.title))
      .toEqual(['Passo B', 'Passo A'])
    await expect(page.getByText('Now: Passo B')).toBeVisible()
  })
})

test.describe('Pomodoro', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-18T09:00:00') })
    await withSavedTasks(page, [{ ...bill, pomodorosEstimated: 4 }])
    await page.goto('/task/luz')
    await page.clock.pauseAt(new Date('2026-12-18T09:30:00'))
  })

  test('começa em Foco 25:00 parado, e Iniciar faz o tempo correr', async ({ page }) => {
    await expect(page.getByText('Ready to focus')).toBeVisible()
    await expect(page.getByRole('timer')).toHaveText('25:00')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.runFor(60_000)
    await expect(page.getByRole('timer')).toHaveText('24:00')
  })

  test('Pausar congela o tempo e Reiniciar volta para 25:00', async ({ page }) => {
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.runFor(10_000)
    await page.getByRole('button', { name: 'Pause' }).click()
    await expect(page.getByRole('timer')).toHaveText('24:50')
    await page.clock.runFor(60_000)
    await expect(page.getByRole('timer')).toHaveText('24:50')
    await page.getByRole('button', { name: 'Restart' }).click()
    await expect(page.getByRole('timer')).toHaveText('25:00')
  })

  test('25 minutos de foco somam 1 pomodoro (uma vez só) e passam para a pausa curta de 5:00', async ({ page }) => {
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(24 * 60_000)
    await page.clock.runFor(61_000)
    await expect(page.getByText('Short break')).toBeVisible()
    await expect(page.getByRole('timer')).toHaveText('05:00')
    await expect(page.getByText('1 of 4 pomodoros')).toBeVisible()
    await expect.poll(async () => (await savedTask(page)).pomodorosDone).toBe(1)

    await page.reload()
    await expect(page.getByText('1 of 4 pomodoros')).toBeVisible()
  })

  test('depois do 4º foco vem a pausa longa de 15:00', async ({ page }) => {
    for (let i = 0; i < 4; i += 1) {
      await page.getByRole('button', { name: 'Start', exact: true }).click()
      await page.clock.fastForward(25 * 60_000 + 1_000)
      if (i < 3) {
        await expect(page.getByText('Short break')).toBeVisible()
        await page.getByRole('button', { name: 'Start', exact: true }).click()
        await page.clock.fastForward(5 * 60_000 + 1_000)
        await expect(page.getByText('Ready to focus')).toBeVisible()
      }
    }
    await expect(page.getByText('Long break')).toBeVisible()
    await expect(page.getByRole('timer')).toHaveText('15:00')
    await expect.poll(async () => (await savedTask(page)).pomodorosDone).toBe(4)
  })
})

test.describe('editar tarefa', () => {
  test('editar título e descrição nos detalhes grava, e o título aparece na lista depois de recarregar', async ({
    page,
  }) => {
    await withSavedTasks(page, [bill])
    await page.goto('/task/luz')
    await page.getByRole('button', { name: 'Edit title' }).click()
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Pagar luz e água')
    await page.getByRole('button', { name: 'Save' }).click()
    await description(page).fill('Luz dia 20\nÁgua dia 25')

    await expect(page.getByRole('heading', { name: 'Pagar luz e água' })).toBeVisible()
    await page.reload()
    await expect(description(page)).toHaveValue('Luz dia 20\nÁgua dia 25')
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(card(page, 'Pagar luz e água')).toBeVisible()
  })

  test('o bloco da descrição cresce e encolhe com o texto, sem barra de rolagem', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await withSavedTasks(page, [{ id: 'luz', title: 'Pagar conta de luz' }])
    await page.goto('/task/luz')
    const heightOf = async () => (await description(page).boundingBox())!.height
    const fitsAll = () => description(page).evaluate((el: Element) => el.scrollHeight <= el.clientHeight)
    const empty = await heightOf()
    expect(empty).toBeLessThan(60)

    await description(page).fill('Uma frase. '.repeat(18))
    expect(await heightOf()).toBeGreaterThan(empty * 2)
    expect(await fitsAll()).toBe(true)

    await description(page).fill('Linha 1\n\nLinha 3\n')
    expect(await fitsAll()).toBe(true)

    await description(page).fill('')
    expect(await heightOf()).toBe(empty)
  })

  test('o bloco se ajusta quando a largura da tela muda', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 800 })
    await withSavedTasks(page, [{ ...bill, description: 'Uma frase. '.repeat(18) }])
    await page.goto('/task/luz')
    const wideHeight = (await description(page).boundingBox())!.height
    await page.setViewportSize({ width: 320, height: 800 })
    expect((await description(page).boundingBox())!.height).toBeGreaterThan(wideHeight)
    expect(await description(page).evaluate((el: Element) => el.scrollHeight <= el.clientHeight)).toBe(true)
  })

  test('voltar pelo navegador no meio da digitação não perde a descrição', async ({ page }) => {
    await withSavedTasks(page, [{ id: 'luz', title: 'Pagar conta de luz' }])
    await page.goto('/')
    await card(page, 'Pagar conta de luz').getByRole('link').click()
    await description(page).pressSequentially('Pelo app do banco')
    await page.goBack()
    await expect(card(page, 'Pagar conta de luz')).toBeVisible()
    await card(page, 'Pagar conta de luz').getByRole('link').click()
    await expect(description(page)).toHaveValue('Pelo app do banco')
  })
})

test.describe('Pomodoro: pular e voltar ao foco', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-18T09:00:00') })
    await withSavedTasks(page, [{ ...bill, pomodorosEstimated: 3 }])
    await page.goto('/task/luz')
  })

  test('terminar o foco antes do tempo conta o pomodoro e vai para a pausa de 5:00', async ({ page }) => {
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(12 * 60_000)
    await page.getByRole('button', { name: 'Skip to break' }).click()

    await expect(page.getByText('Short break')).toBeVisible()
    await expect(page.getByRole('timer')).toHaveText('05:00')
    await expect(page.getByText('1 of 3 pomodoros')).toBeVisible()
    await expect.poll(async () => (await savedTask(page)).pomodorosDone).toBe(1)
  })

  test('na pausa, "Back to focus" recomeça um foco de 25:00 sem contar outro pomodoro', async ({ page }) => {
    await page.getByRole('button', { name: 'Skip to break' }).click()
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.clock.fastForward(2 * 60_000)
    await page.getByRole('button', { name: 'Back to focus' }).click()

    await expect(page.getByText('Ready to focus')).toBeVisible()
    await expect(page.getByRole('timer')).toHaveText('25:00')
    await expect.poll(async () => (await savedTask(page)).pomodorosDone).toBe(1)
  })
})
