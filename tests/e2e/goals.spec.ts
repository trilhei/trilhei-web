import { expect, test } from '@playwright/test'
import { card, withSavedTasks, savedTasks } from './helpers'
import type { Page } from '@playwright/test'

const TUESDAY = new Date(2026, 11, 29, 9, 0)
const ONE_DAY = 24 * 60 * 60_000
const COURSE = '# Basics\nJSX\nProps\nState\n# Hooks\nuseState\nuseEffect\nuseMemo'
const section = (page: Page, name: string) => page.getByRole('region', { name })

async function addCourse(page: Page) {
  await page.goto('/goals')
  await page.getByRole('button', { name: 'New goal' }).click()
  await page.getByLabel('Name').fill('React course')
  await page.getByText('Year', { exact: true }).click()
  await page.getByText('Next year').click()
  await page.getByLabel('Steps', { exact: true }).fill(COURSE)
  await expect(page.getByText('2 modules, 6 steps')).toBeVisible()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'React course' })).toBeVisible()
}

test('CU-01 e CU-02: colar um curso, focar na etapa do dia e receber a próxima amanhã', async ({ page }) => {
  const violations: unknown[] = []
  page.on('console', (msg) => /Content Security Policy/i.test(msg.text()) && violations.push(msg.text()))
  await page.clock.install({ time: TUESDAY })
  await addCourse(page)
  await expect(page.getByText('0 of 6 steps')).toBeVisible()
  await expect(page.getByText('Ends around Jan 5, 2027, 4 steps this week')).toBeVisible()

  await page.goto('/')
  await expect(section(page, 'Today').getByRole('listitem')).toHaveCount(1)
  await expect(card(page, 'JSX')).toContainText('React course')
  await card(page, 'JSX').getByRole('link').click()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.clock.fastForward(10 * 60_000)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('complementary', { name: 'In progress' }).getByRole('button', { name: 'Complete task' }).click()

  await page.clock.fastForward(ONE_DAY)
  await expect(section(page, 'Today').getByRole('link')).toHaveText([/^Props/])
  await page.goto('/goals')
  await expect(page.getByRole('link', { name: /React course/ })).toContainText('1 of 6 steps')
  expect(violations).toEqual([])
})

test('CU-02: ficar dias sem concluir deixa uma etapa só', async ({ page }) => {
  await page.clock.install({ time: TUESDAY })
  await addCourse(page)
  for (let day = 0; day < 3; day += 1) {
    await page.clock.fastForward(ONE_DAY)
    await page.goto('/')
    await expect(section(page, 'Today').getByRole('listitem')).toHaveCount(1)
  }
  expect((await savedTasks(page)).map(({ title }: { title: string }) => title)).toEqual(['JSX'])
})

test('duas abas abertas na virada do dia mantêm uma tarefa por etapa', async ({ context, page }) => {
  await context.clock.install({ time: TUESDAY })
  await addCourse(page)
  await page.goto('/')
  const other = await context.newPage()
  await other.goto('/')
  await card(other, 'JSX').getByRole('button', { name: 'Done: JSX' }).click()
  await context.clock.fastForward(ONE_DAY)
  for (const tab of [page, other]) await expect(section(tab, 'Today').getByRole('link')).toHaveText([/^Props/])
  expect((await savedTasks(page)).map(({ id }: { id: string }) => id).length).toBe(2)
})

test('CU-03: pelo teclado, reordenar as etapas muda a previsão', async ({ page }) => {
  await page.clock.install({ time: TUESDAY })
  await addCourse(page)
  await page.getByRole('button', { name: 'Edit steps' }).click()
  const handle = page.getByRole('button', { name: 'Drag: State' })
  await handle.focus()
  await page.keyboard.press('Space')
  await expect(handle).toHaveAttribute('aria-pressed', 'true')
  await page.clock.runFor(100)
  await page.keyboard.press('ArrowUp')
  await page.clock.runFor(100)
  // O app só troca a ordem depois de anunciar o novo lugar
  await expect(page.getByText(/item (\S+) was moved over droppable area (?!\1)/)).toHaveCount(1)
  await page.keyboard.press('Space')
  await page.clock.runFor(500)
  await page.getByRole('button', { name: 'Finish editing' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'State' })).toContainText('Wed, Dec 30')
  await expect(page.getByRole('listitem').filter({ hasText: 'Props' })).toContainText('Thu, Dec 31')
})

test('CU-04: a última etapa oferece concluir a meta, e as tarefas antigas não mudam', async ({ page }) => {
  await page.clock.install({ time: TUESDAY })
  await withSavedTasks(page, [{ id: 'a', title: 'Read' }])
  const [before] = await savedTasks(page)
  await addCourse(page)
  await page.getByText('Hooks').click()
  for (const box of await page.getByRole('checkbox').all()) await box.check()
  await page.getByRole('button', { name: 'Complete goal' }).click()
  await expect(page.getByText('Completed', { exact: true })).toBeVisible()
  expect((await savedTasks(page))[0]).toEqual(before)
})

test('CU-05: o calendário mostra o que foi feito e recalcula o que vem', async ({ page }) => {
  await page.clock.install({ time: TUESDAY })
  await addCourse(page)
  await page.getByRole('checkbox', { name: 'Step done: JSX' }).check()
  await page.goto('/goals')
  await page.getByRole('link', { name: 'Calendar' }).click()
  const today = page.getByRole('button', { name: 'Tue, Dec 29, 1 done' })
  await expect(today).toHaveAttribute('aria-pressed', 'true')
  await today.press('ArrowRight')
  await expect(page.getByRole('button', { name: 'Wed, Dec 30, 1 planned' })).toBeFocused()
  await expect(page.getByRole('region', { name: 'Wed, Dec 30' })).toContainText('Props')

  await page.clock.fastForward(2 * ONE_DAY)
  await expect(page.getByRole('button', { name: 'Wed, Dec 30', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Thu, Dec 31, 1 planned' }).click()
  await expect(page.getByRole('region', { name: 'Thu, Dec 31' })).toContainText('Props')
})

test('a meta não passa de 500 etapas, somando as que já existem', async ({ page }) => {
  await page.goto('/goals')
  await page.evaluate(() => {
    const steps = Array.from({ length: 499 }, (_, i) => ({ id: `e${i}`, title: `Step ${i}`, doneDate: null }))
    const goal = {
      id: 'm',
      name: 'Big',
      period: 'year',
      endDate: '2099-12-31',
      pace: null,
      modules: [{ id: 'x', name: '', steps }],
    }
    localStorage.setItem('goals', JSON.stringify([goal]))
  })
  const total = () => page.evaluate(() => JSON.parse(localStorage.getItem('goals')!)[0].modules[0].steps.length)
  await page.goto('/goals/m')
  await page.getByRole('button', { name: 'Edit steps' }).click()
  await page.getByLabel('New steps').fill('A\nB')
  await expect(page.getByText('The goal would have 501 steps. The limit is 500.')).toBeVisible()
  await page.getByRole('button', { name: 'Add steps' }).click()
  expect(await total()).toBe(499)
  await page.getByLabel('New steps').fill('A')
  await page.getByRole('button', { name: 'Add steps' }).click()
  await expect.poll(total).toBe(500)
})
