import { expect, test } from '@playwright/test'
import {
  cartaoDaTela,
  exportarCopia,
  importarCopia,
  lerDoNavegador,
  prepararRevisao,
  respostaCerta,
  salvarNoNavegador,
} from './helpers'
import type { Page } from '@playwright/test'
import type { CardFormat } from '@/cards/model'

// Os testes seguem as histórias de spec 7 (link em docs/specs/README.md). O número é o do critério de aceite
const TERCA = new Date(2026, 11, 29, 9, 0)
const TODAY = '2026-12-29'
const TOMORROW = '2026-12-30'
const CARTAO = 'redes-roteador-olha'

const record = (data?: object) => ({ stage: 1, dueDate: TODAY, lastDate: '2026-12-26', reviews: 1, misses: 0, ...data })
const option = (page: Page, group: string, name: string) =>
  page.getByRole('group', { name: group }).getByText(name, { exact: true })
const begin = (page: Page) => page.getByRole('button', { name: 'Start' }).click()
const next = (page: Page) => page.getByRole('button', { name: 'Next' }).click()
const resultado = (page: Page) => page.getByRole('status', { name: 'Result' })

async function errar(page: Page) {
  const { options } = await cartaoDaTela(page)
  const { text } = options.find(({ correct }) => !correct)!
  await page.getByRole('button', { name: text.replaceAll('`', ''), exact: true }).click()
}

async function acertarTudo(page: Page, total: number, format: CardFormat) {
  const seen = []
  for (let i = 0; i < total; i += 1) {
    await expect(page.getByText(`${i} of ${total} done`)).toBeVisible()
    seen.push(await cartaoDaTela(page))
    await (await respostaCerta(page, format)).click()
    await next(page)
  }
  await expect(page.getByRole('heading', { name: 'Session complete' })).toBeVisible()
  return seen
}

const enviar = (page: Page, content: unknown) =>
  page.getByLabel('Choose file').setInputFiles({
    name: 'cards.json',
    mimeType: 'application/json',
    buffer: Buffer.from(typeof content === 'string' ? content : JSON.stringify(content)),
  })

test.beforeEach(({ page }) => page.clock.install({ time: TERCA }))

test.describe('CARTAO-01: cartões prontos no app', () => {
  test('4: esconder um assunto o tira do catálogo e de "All topics", e mostrá-lo devolve o progresso', async ({
    page,
  }) => {
    await salvarNoNavegador(page, { cardReviews: { [CARTAO]: record() } })
    await page.goto('/review')
    await expect(page.getByRole('link', { name: /^Networks/ })).toContainText('1 to review')
    await page.getByRole('link', { name: /^Networks/ }).click()
    await page.getByRole('button', { name: 'Hide this topic' }).click()
    await expect(page.getByRole('link', { name: /^All topics/ })).toContainText('635 cards')
    await expect(page.getByRole('link', { name: /^Networks/ })).toHaveCount(0)

    await page.reload()
    await page.getByText('Hidden topics').click()
    await page.getByRole('button', { name: 'Show Networks' }).click()
    await expect(page.getByRole('link', { name: /^All topics/ })).toContainText('665 cards')
    await expect(page.getByRole('link', { name: /^Networks/ })).toContainText('1 to review')
  })

  test('5: a cópia leva o progresso a outro navegador, e fica a revisão mais recente de cada lado', async ({
    page,
    browser,
    baseURL,
  }) => {
    const antigo = record({ lastDate: '2026-12-20' })
    const newItem = record({ stage: 3, dueDate: '2027-01-10', lastDate: '2026-12-26', reviews: 4 })
    await salvarNoNavegador(page, { cardReviews: { a: newItem, b: antigo } })
    const copy = await exportarCopia(page)

    const context = await browser.newContext({ baseURL })
    const other = await context.newPage()
    await other.clock.install({ time: TERCA })
    await salvarNoNavegador(other, { cardReviews: { a: antigo, b: newItem } })
    await importarCopia(other, copy)
    await expect.poll(() => lerDoNavegador(other, 'cardReviews')).toEqual({ a: newItem, b: newItem })
    await context.close()
  })
})

test.describe('CARTAO-02: escolher a dificuldade', () => {
  test('2 e 3: "Advanced" mostra 10 cartões, e a sessão só traz os avançados', async ({ page }) => {
    await prepararRevisao(page, { format: 'multiple-choice' })
    await expect(page.getByText('30 cards', { exact: true })).toBeVisible()
    await option(page, 'Level', 'Advanced').click()
    await expect(page.getByText('10 cards', { exact: true })).toBeVisible()
    await option(page, 'Cards', 'All').click()
    await begin(page)
    const seen = await acertarTudo(page, 10, 'multiple-choice')
    expect(new Set(seen.map(({ id }) => id)).size).toBe(10)
    expect(seen.map(({ level }) => level)).toEqual(Array(10).fill('advanced'))
  })

  test('5: trocar o nível depois de responder muda a contagem e continua salvo', async ({ page }) => {
    await prepararRevisao(page, { format: 'multiple-choice' })
    await option(page, 'Level', 'Advanced').click()
    await begin(page)
    await (await respostaCerta(page, 'multiple-choice')).click()
    await page.getByLabel('Card level').selectOption('Beginner')
    await page.getByRole('button', { name: 'End session' }).click()
    await expect(page.getByText('9 cards', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByText('9 cards', { exact: true })).toBeVisible()
    await option(page, 'Level', 'Beginner').click()
    await expect(page.getByText('11 cards', { exact: true })).toBeVisible()
  })

  test('4 e 8: cartão sem nível só aparece em "For you", e uma escolha vazia desliga "Start"', async ({ page }) => {
    await page.goto('/cards')
    await enviar(page, { cards: [{ id: 'x', topic: 'English', question: 'Build?', answer: 'Construir' }] })
    await page.getByRole('button', { name: 'Import' }).click()
    await page.goto('/review/English')
    await expect(page.getByText('1 card', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled()
    await option(page, 'Level', 'Beginner').click()
    await expect(page.getByText('No cards here yet')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Start' })).toBeDisabled()
  })

  test('9, 10 e 11: "For you" começa pelo básico, avança com os acertos e volta com os erros', async ({ page }) => {
    await prepararRevisao(page, { format: 'multiple-choice' })
    await expect(page.getByRole('radio', { name: 'For you' })).toBeChecked()
    await expect(page.getByText('Your level in Networks: Beginner')).toBeVisible()
    await begin(page)
    const primeira = await acertarTudo(page, 10, 'multiple-choice')
    expect(new Set(primeira.map(({ level }) => level))).toEqual(new Set(['beginner']))

    await page.getByRole('button', { name: 'New session' }).click()
    await expect(page.getByText('Your level in Networks: Intermediate')).toBeVisible()
    await begin(page)
    expect((await cartaoDaTela(page)).level).toBe('intermediate')

    const cardReviews = await lerDoNavegador(page, 'cardReviews')
    const wrongOnes = Object.fromEntries(
      Object.entries(cardReviews).map(([id, data]) => [id, { ...data, stage: 0, misses: 1 }]),
    )
    await salvarNoNavegador(page, { cardReviews: wrongOnes })
    await page.goto('/review/redes')
    await expect(page.getByText('Your level in Networks: Beginner')).toBeVisible()
  })
})

test.describe('CARTAO-03: sessão de revisão', () => {
  test('4, 7 e 10: o erro explica tudo, volta no fim da sessão, fica para amanhã e aparece no resumo', async ({
    page,
  }) => {
    const total = await prepararRevisao(page, { theme: 'DNS', format: 'multiple-choice' })
    await begin(page)
    const errado = await cartaoDaTela(page)
    await errar(page)
    await expect(resultado(page)).toContainText('Not quite')
    const reasons = page.getByRole('list', { name: 'Why' })
    await expect(reasons.getByRole('listitem')).toHaveCount(4)
    await expect(reasons.getByText('Your answer')).toHaveCount(1)
    for (const { reason } of errado!.options) await expect(reasons).toContainText(reason.replaceAll('`', ''))
    expect(await lerDoNavegador(page, 'cardReviews')).toEqual({
      [errado!.id]: { stage: 0, dueDate: TOMORROW, lastDate: TODAY, reviews: 1, misses: 1 },
    })
    await next(page)

    for (let i = 1; i < total; i += 1) {
      expect((await cartaoDaTela(page)).id).not.toBe(errado!.id)
      await (await respostaCerta(page, 'multiple-choice')).click()
      await next(page)
    }
    expect((await cartaoDaTela(page)).id).toBe(errado!.id)
    await (await respostaCerta(page, 'multiple-choice')).click()
    await next(page)

    await expect(page.getByText(`${total - 1} of ${total} right the first time`)).toBeVisible()
    await expect(page.getByRole('list', { name: 'Worth reading again' })).toContainText(
      errado!.question.replaceAll('`', ''),
    )
    expect((await lerDoNavegador(page, 'cardReviews'))[errado!.id]).toMatchObject({ dueDate: TOMORROW, reviews: 1 })
  })

  test('3: o cartão vencido vem antes dos novos', async ({ page }) => {
    await salvarNoNavegador(page, { cardReviews: { [CARTAO]: record() } })
    await prepararRevisao(page, { format: 'multiple-choice' })
    await expect(page.getByText('30 cards, 1 to review today')).toBeVisible()
    await begin(page)
    expect((await cartaoDaTela(page)).id).toBe(CARTAO)
  })

  for (const [format, stage, later, dueDate] of [
    ['multiple-choice', 1, 2, '2027-01-05'],
    ['multiple-choice', 2, 3, '2027-01-13'],
    ['true-false', 1, 2, '2027-01-05'],
    ['true-false', 2, 2, '2027-01-05'],
    ['true-false', 4, 4, '2027-01-28'],
  ] as const) {
    test(`6 e 13: acertar em ${format} no passo ${stage} marca a volta para ${dueDate}`, async ({ page }) => {
      await salvarNoNavegador(page, { cardReviews: { [CARTAO]: record({ stage }) } })
      await prepararRevisao(page, { format })
      await begin(page)
      expect((await cartaoDaTela(page)).id).toBe(CARTAO)
      await (await respostaCerta(page, format)).click()
      expect((await lerDoNavegador(page, 'cardReviews'))[CARTAO]).toMatchObject({ stage: later, dueDate })
    })
  }

  test('8: praticar fora da data avisa que é treino e não muda a revisão, nem no erro', async ({ page }) => {
    const total = await prepararRevisao(page, { theme: 'DNS', format: 'multiple-choice' })
    await begin(page)
    await acertarTudo(page, total, 'multiple-choice')
    const before = await lerDoNavegador(page, 'cardReviews')
    await page.getByRole('button', { name: 'New session' }).click()
    await begin(page)
    await expect(page.getByText('Practice: the review date stays the same.')).toBeVisible()
    await errar(page)
    expect(await lerDoNavegador(page, 'cardReviews')).toEqual(before)
  })

  test('12: em "True or false", de 40% a 60% das afirmações são verdadeiras', async ({ page }) => {
    await prepararRevisao(page, { format: 'true-false' })
    await option(page, 'Cards', '20').click()
    await begin(page)
    let trueOnes = 0
    const seen = new Set()
    while (seen.size < 20) {
      seen.add((await cartaoDaTela(page)).id)
      const correct = await respostaCerta(page, 'true-false')
      if ((await correct.textContent()) === 'True') trueOnes += 1
      await correct.click()
      await next(page)
    }
    expect(trueOnes).toBeGreaterThanOrEqual(8)
    expect(trueOnes).toBeLessThanOrEqual(12)
  })

  test('14: nível, formato, quantidade e tempo continuam escolhidos em outro assunto', async ({ page }) => {
    await page.goto('/review/redes')
    await option(page, 'Level', 'Intermediate').click()
    await option(page, 'Format', 'True or false').click()
    await option(page, 'Cards', '20').click()
    await option(page, 'Time limit', 'On').click()
    await page.goto('/review/docker')
    for (const name of ['Intermediate', 'True or false', '20 cards', 'On']) {
      await expect(page.getByRole('radio', { name: name, exact: true })).toBeChecked()
    }
  })
})

test.describe('CARTAO-04: tempo por questão', () => {
  test('1 e 8: começa desligado, sem relógio na tela', async ({ page }) => {
    await page.goto('/review/redes')
    await expect(page.getByRole('radio', { name: 'Off' })).toBeChecked()
    await begin(page)
    await expect(page.getByRole('button', { name: 'Show answer' })).toBeVisible()
    await expect(page.getByRole('status', { name: 'Time left' })).toHaveCount(0)
  })

  test('4: responder para o relógio, e a explicação espera a pessoa', async ({ page }) => {
    await prepararRevisao(page, { format: 'multiple-choice' })
    await option(page, 'Time limit', 'On').click()
    await begin(page)
    await expect(page.getByText('30 s')).toBeVisible()
    await page.clock.runFor(5000)
    await (await respostaCerta(page, 'multiple-choice')).click()
    await page.clock.runFor(60_000)
    await expect(resultado(page)).toContainText('Correct')
    await expect(page.getByText('25 s')).toBeVisible()
  })

  test('6: em "Flashcards", o fim do tempo vira o cartão e deixa a pessoa responder', async ({ page }) => {
    await prepararRevisao(page, { format: 'flashcards' })
    await option(page, 'Time limit', 'On').click()
    await begin(page)
    await page.clock.runFor(31_000)
    await expect(resultado(page)).toContainText('Time is up')
    expect(await lerDoNavegador(page, 'cardReviews')).toBeNull()
    await page.getByRole('button', { name: 'I knew it' }).click()
    expect(Object.values(await lerDoNavegador(page, 'cardReviews'))).toMatchObject([{ stage: 1, misses: 0 }])
  })

  test('7: com o app fora da tela, o tempo para', async ({ page }) => {
    const mostrar = (visible: boolean) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => !value })
        document.dispatchEvent(new Event('visibilitychange'))
      }, visible)
    await prepararRevisao(page, { format: 'true-false' })
    await option(page, 'Time limit', 'On').click()
    await begin(page)
    await page.clock.runFor(5000)
    await mostrar(false)
    await page.clock.runFor(60_000)
    await mostrar(true)
    await expect(page.getByText('10 s')).toBeVisible()
    await expect(page.getByRole('button', { name: 'True', exact: true })).toBeVisible()
  })
})

test.describe('CARTAO-05: trazer os próprios cartões', () => {
  test('3, 4 e 9: importar atualiza o texto, mantém a data mais recente e não troca um cartão pronto', async ({
    page,
  }) => {
    const card = { id: 'meu', topic: 'Docker', question: 'Old question?', answer: 'Yes' }
    await salvarNoNavegador(page, {
      cardReviews: { meu: record({ stage: 3, dueDate: '2027-01-20', lastDate: TODAY }) },
    })
    await page.goto('/cards')
    await enviar(page, { cards: [card] })
    await page.getByRole('button', { name: 'Import' }).click()
    await expect(page.getByText('Cards imported.')).toBeVisible()

    const ready = { ...card, id: CARTAO, question: 'Replaced?' }
    await enviar(page, {
      cards: [{ ...card, question: 'New question?' }, ready],
      cardReviews: { meu: record({ lastDate: '2026-12-01' }) },
    })
    await expect(page.getByText('0 new, 1 changed, 0 repeated.')).toBeVisible()
    await expect(page.getByText('1 already comes with the app and stays as it is.')).toBeVisible()
    await page.getByRole('button', { name: 'Import' }).click()
    await expect(page.getByText('Cards imported.')).toBeVisible()
    expect((await lerDoNavegador(page, 'cards')).map(({ question }: { question: string }) => question)).toEqual([
      'New question?',
    ])
    expect((await lerDoNavegador(page, 'cardReviews')).meu).toMatchObject({ stage: 3, dueDate: '2027-01-20' })
  })

  test('5 e 8: avisa o que ficou de fora e o que está sem explicação', async ({ page }) => {
    await page.goto('/cards')
    const options = [
      { text: 'Yes', correct: true },
      { text: 'No', correct: false, reason: 'It is.' },
    ]
    await enviar(page, {
      cards: [
        { id: 'a', topic: 'Go', question: 'Is it?', options },
        { id: 'b', topic: 'Go' },
      ],
    })
    await expect(page.getByText('1 new, 0 changed, 0 repeated.')).toBeVisible()
    await expect(page.getByText('1 was left out, with no question or no answer.')).toBeVisible()
    await expect(page.getByText('1 card with an answer that has no explanation.')).toBeVisible()
  })

  test('6: um arquivo que não é de cartões, ou grande demais, não muda nada', async ({ page }) => {
    await page.goto('/cards')
    for (const content of ['not json', { tasks: [] }, ' '.repeat(5 * 1024 * 1024 + 1)]) {
      await enviar(page, content)
      await expect(page.getByText(/This file has no cards|larger than 5 MB/)).toBeVisible()
      await expect(page.getByRole('button', { name: 'Import' })).toHaveCount(0)
    }
    expect(await lerDoNavegador(page, 'cards')).toBeNull()
  })

  test('7: a cópia do app leva os cartões importados', async ({ page }) => {
    await page.goto('/cards')
    await enviar(page, { cards: [{ id: 'x', topic: 'English', question: 'Build?', answer: 'Construir' }] })
    await page.getByRole('button', { name: 'Import' }).click()
    await expect(page.getByText('Cards imported.')).toBeVisible()
    const before = await lerDoNavegador(page, 'cards')
    const copy = await exportarCopia(page)
    await page.evaluate(() => localStorage.clear())
    await importarCopia(page, copy)
    await expect.poll(() => lerDoNavegador(page, 'cards')).toEqual(before)
  })

  test('código dentro de um cartão aparece como texto e não executa', async ({ page }) => {
    const ataque = '<img src=x onerror="window.__invaded = true">'
    await page.goto('/cards')
    await enviar(page, { cards: [{ id: 'x', topic: 'Tests', question: ataque, answer: ataque }] })
    await page.getByRole('button', { name: 'Import' }).click()
    await page.goto('/review/Tests')
    await begin(page)
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(ataque)
    await page.getByRole('button', { name: 'Show answer' }).click()
    await expect(page.getByTestId('resposta')).toHaveText(ataque)
    expect(await page.evaluate(() => window.__invaded)).toBeUndefined()
  })
})
