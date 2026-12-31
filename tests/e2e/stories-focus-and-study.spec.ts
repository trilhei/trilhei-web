import { expect, test } from '@playwright/test'
import { card, withSavedTasks, exportBackup, mergeBackup, readFromBrowser, saveInBrowser, savedTasks } from './helpers'
import type { Page } from '@playwright/test'

// Os testes seguem as histórias das especificações 5, 6 e 7. O número é o do critério de aceite
const WEDNESDAY = new Date(2026, 11, 30, 9, 0)
const TODAY = '2026-12-30'
const MIN = 60_000
const record = (data?: object) => ({ stage: 1, dueDate: TODAY, lastDate: '2026-12-27', reviews: 1, misses: 0, ...data })
const buttonOf = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const study = (extra?: object) => ({
  id: 'a',
  title: 'Networks',
  description: 'Chapter 2',
  study: true,
  todaySince: TODAY,
  ...extra,
})
const question = (page: Page) => page.getByRole('group', { name: 'Review it again?' })

// Guarda a frequência de cada tom que sai pelos avisos
const listenToTones = () => {
  window.__tones = []
  const start = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function (...args) {
    window.__tones.push(this.frequency.value)
    return start.apply(this, args)
  }
}
const tones = (page: Page) => page.evaluate(() => window.__tones.splice(0))

test.beforeEach(({ context }) => context.clock.install({ time: WEDNESDAY }))

test.describe('CARTAO-07: cartões do dia junto das tarefas', () => {
  const CARD_ID = 'redes-roteador-olha'

  test('1 a 4: a linha abre a sessão com os vencidos, some ao terminar e conta como foco da semana', async ({
    page,
  }) => {
    await saveInBrowser(page, {
      tasks: [{ id: 'a', title: 'Read', todaySince: TODAY }],
      cards: ['x', 'y', 'z'].map((id) => ({
        id,
        topic: 'Cooking',
        question: `Question ${id}`,
        answer: `Answer ${id}`,
      })),
      cardReviews: { x: record(), y: record(), z: record() },
    })
    await page.goto('/')
    await expect(page.getByText('0 of 1 done')).toBeVisible()
    await page.getByRole('region', { name: 'Today' }).getByRole('link', { name: 'Review 3 cards' }).click()
    await buttonOf(page, 'Focus for 25 min').click()
    for (const doneCount of [0, 1, 2]) {
      await expect(page.getByText(`${doneCount} of 3 done`)).toBeVisible()
      await buttonOf(page, 'Show answer').click()
      await buttonOf(page, 'I knew it').click()
    }
    await page.clock.fastForward(25 * MIN + 1_000)
    await expect(page.getByText('Ready for a short break')).toBeVisible()
    await buttonOf(page, 'Back to tasks').click()
    await expect(page.getByRole('link', { name: 'Read' })).toBeVisible()
    await expect(page.getByRole('link', { name: /^Review \d/ })).toHaveCount(0)
    await page.goto('/summary')
    await expect(page.getByRole('list', { name: 'What you did' })).toHaveText('ReviewDid 125 min')
  })

  test('5: a linha aparece logo depois de importar uma cópia', async ({ page }) => {
    await saveInBrowser(page, { cardReviews: { [CARD_ID]: record() } })
    const copy = await exportBackup(page)
    await page.evaluate(() => localStorage.clear())
    await mergeBackup(page, copy)
    await page.keyboard.press('Escape')
    await page.getByRole('link', { name: 'Review 1 card' }).click()
    await expect(page.getByText('0 of 1 done')).toBeVisible()
  })

  test('sem cartões para hoje, a tela de tarefas não baixa nenhum cartão', async ({ page }) => {
    const downloads: unknown[] = []
    page.on('request', (request) => /assets\/(redes|git|docker)-/.test(request.url()) && downloads.push(request.url()))
    await page.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', { value: undefined }))
    await saveInBrowser(page, { cardReviews: { [CARD_ID]: record({ dueDate: '2027-01-05' }) } })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    expect(downloads).toEqual([])
    await saveInBrowser(page, { cardReviews: { [CARD_ID]: record() } })
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Review 1 card' })).toBeVisible()
    expect(downloads.length).toBeGreaterThan(0)
  })
})

test('CARTAO-06: o tema com mais erros vem sugerido, e tocar nele o escolhe', async ({ page }) => {
  const cards = [
    ['a', 'Pasta'],
    ['b', 'Sauce'],
  ].map(([id, theme]) => ({ id, topic: 'Cooking', theme, question: id, answer: 'R' }))
  await saveInBrowser(page, {
    cards,
    cardReviews: { a: record({ reviews: 4, misses: 1 }), b: record({ reviews: 4, misses: 3 }) },
  })
  await page.goto('/review/Cooking')
  await page.getByText('Your progress').click()
  const rows = page.getByRole('list', { name: 'Your progress' }).getByRole('listitem')
  await expect(rows).toHaveText([/^SauceReview first1 for today, 25% right/, /^Pasta1 for today, 75% right/])
  await buttonOf(page, 'Sauce').click()
  await expect(page.getByRole('radio', { name: 'Sauce' })).toBeChecked()
})

test.describe('AVISO-01: avisos da sessão', () => {
  test('1 a 5: início, reta final uma vez, fim, e Resume sem repetir', async ({ page }) => {
    await page.addInitScript(listenToTones)
    await withSavedTasks(page, [{ id: 'a', title: 'Read', focusMinutes: 5 }])
    await page.goto('/task/a')
    await buttonOf(page, 'Start').click()
    const [low, high, ...rest] = await tones(page)
    expect(high).toBeGreaterThan(low)
    expect(rest).toEqual([])
    await buttonOf(page, 'Pause').click()
    await buttonOf(page, 'Resume').click()
    expect(await tones(page)).toEqual([])
    await page.clock.fastForward(4 * MIN + 1_000)
    await expect.poll(() => tones(page)).toHaveLength(1)
    await page.clock.fastForward(MIN)
    await expect(page.getByText('Ready for a short break')).toBeVisible()
    expect(await tones(page)).toEqual([880, 880, 880])
    await buttonOf(page, 'Start').click()
    expect(await tones(page)).toEqual([high, low])
  })

  test('com o app em duas abas, cada aviso toca em uma só', async ({ context }) => {
    await context.addInitScript(listenToTones)
    const [oneTask, other] = [await context.newPage(), await context.newPage()]
    await withSavedTasks(oneTask, [{ id: 'a', title: 'Read', focusMinutes: 5 }])
    await other.goto('/task/a')
    await other.getByRole('heading', { level: 1 }).click()
    await oneTask.goto('/task/a')
    await buttonOf(oneTask, 'Start').click()
    await expect(other.getByText('Focusing')).toBeVisible()
    await tones(oneTask)
    const sumOf = async () => [...(await tones(oneTask)), ...(await tones(other))]
    await context.clock.fastForward(4 * MIN + 1_000)
    await other.waitForTimeout(500)
    expect(await sumOf()).toHaveLength(1)
    await context.clock.fastForward(MIN)
    await other.waitForTimeout(500)
    expect(await sumOf()).toEqual([880, 880, 880])
  })
})

test.describe('MENSAGEM-01 e LEMBRAR-01: mensagens da sessão', () => {
  test('duas pausas seguidas trazem duas sugestões, e a tarefa de estudo convida a lembrar', async ({ page }) => {
    await withSavedTasks(page, [{ id: 'a', title: 'Networks', focusMinutes: 5 }])
    await page.goto('/task/a')
    await expect(page.getByText('Keep your phone out of reach')).toBeVisible()
    await buttonOf(page, 'Skip to break').click()
    await expect(page.getByText('Stretch or walk a little. Leave the feeds for later.')).toBeVisible()
    await buttonOf(page, 'Back to focus').click()
    await page.getByRole('checkbox', { name: 'Study task' }).check()
    await page.reload()
    await expect(page.getByRole('checkbox', { name: 'Study task' })).toBeChecked()
    await buttonOf(page, 'Start').click()
    await page.clock.fastForward(5 * MIN + 1_000)
    await expect(page.getByText('What do you remember? Name three things without looking')).toBeVisible()
    await buttonOf(page, 'Start').click()
    await expect(page.getByText('Look out of the window. Leave the feeds for later.')).toBeVisible()
  })

  test.describe('em tela de toque', () => {
    test.use({ hasTouch: true, isMobile: true })
    test('pede para virar o celular para baixo', async ({ page }) => {
      await withSavedTasks(page, [{ id: 'a', title: 'Networks' }])
      await page.goto('/task/a')
      await expect(page.getByText('Put your phone face down')).toBeVisible()
    })
  })
})

test.describe('REVISAR-01: revisão espaçada sem cartões', () => {
  test('1 a 8: cada sugestão aceita cria a revisão seguinte, até 60 dias', async ({ page }) => {
    await withSavedTasks(page, [study()])
    await card(page, 'Networks').getByRole('button', { name: /^Done/ }).click()
    for (const [name, day] of [
      ['Tomorrow', '2026-12-31'],
      ['In 3 days', '2027-01-03'],
      ['In 7 days', '2027-01-10'],
      ['In 15 days', '2027-01-25'],
      ['In 30 days', '2027-02-24'],
      ['In 60 days', '2027-04-25'],
    ]) {
      await expect(question(page).getByRole('button').first()).toHaveText(name)
      await buttonOf(page, name).click()
      expect((await savedTasks(page)).at(-1)).toMatchObject({
        title: 'Review: Networks',
        description: 'Chapter 2',
        dueDate: day,
        repeat: null,
      })
      await page.clock.setFixedTime(new Date(`${day}T09:00:00`))
      await page.reload()
      const onScreen = page
        .getByRole('region', { name: 'Today' })
        .getByRole('listitem')
        .filter({ hasText: 'Due today' })
      await onScreen.getByRole('button', { name: /^Done/ }).click()
    }
    await expect(question(page)).toHaveCount(0)
    expect(await savedTasks(page)).toHaveLength(7)
  })

  test('9 e 10: Undo tira a revisão, e um toque fora fecha a pergunta sem criar nada', async ({ page }) => {
    await withSavedTasks(page, [study()])
    const complete = () => card(page, 'Networks').getByRole('button', { name: /^Done/ }).click()
    await complete()
    await buttonOf(page, 'Tomorrow').click()
    await expect(page.getByText('Review set for tomorrow')).toBeVisible()
    await buttonOf(page, 'Undo').click()
    expect(await savedTasks(page)).toHaveLength(1)
    await complete()
    await complete()
    await expect(question(page)).toBeVisible()
    await page.getByLabel('Task title').click()
    await expect(question(page)).toHaveCount(0)
    expect(await savedTasks(page)).toHaveLength(1)
  })

  test('o estudo e o intervalo vão na cópia exportada', async ({ page }) => {
    await withSavedTasks(page, [study({ reviewDays: 7 })])
    const { tasks } = JSON.parse(String(await exportBackup(page)))
    expect(tasks[0]).toMatchObject({ study: true, reviewDays: 7 })
    expect((await readFromBrowser(page, 'tasks'))[0]).toMatchObject({ study: true, reviewDays: 7 })
  })
})
