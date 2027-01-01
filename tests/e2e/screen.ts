import { expect } from '@playwright/test'
import { appReady } from './helpers'
import type { Page } from '@playwright/test'

type Color = { r: number; g: number; b: number; a: number }

const measure = (page: Page) =>
  page.evaluate(() => {
    const color = (text: string) => {
      const [r, g, b, a = 1] = text.match(/[\d.]+/g)!.map(Number)
      return { r, g, b, a }
    }
    const blend = (above: Color, below: Color) => ({
      r: above.r * above.a + below.r * (1 - above.a),
      g: above.g * above.a + below.g * (1 - above.a),
      b: above.b * above.a + below.b * (1 - above.a),
      a: 1,
    })
    const backgroundOf = (el: Element | null): Color => {
      if (el === null) return { r: 255, g: 255, b: 255, a: 1 }
      const background = color(getComputedStyle(el).backgroundColor)
      return background.a === 1 ? background : blend(background, backgroundOf(el.parentElement))
    }
    const luminance = ({ r, g, b }: Color) => {
      const [x, y, z] = [r, g, b].map((v) =>
        v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
      )
      return 0.2126 * x + 0.7152 * y + 0.0722 * z
    }
    const visible = (el: Element) => el.checkVisibility() && el.getBoundingClientRect().width > 1
    const isDisabled = (el: Element) => el.closest(':disabled') !== null

    const allTexts = [...document.querySelectorAll('body *')].filter(
      (el) => visible(el) && [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim() !== ''),
    )
    const texts = allTexts.filter((el) => !isDisabled(el))
    const lowContrast = texts.flatMap((el) => {
      const background = backgroundOf(el)
      const [light, dark] = [
        luminance(blend(color(getComputedStyle(el).color), background)),
        luminance(background),
      ].sort((x, y) => y - x)
      const ratio = (light + 0.05) / (dark + 0.05)
      return ratio < 4.5 ? [`${el.textContent!.trim().slice(0, 30)}: ${ratio.toFixed(2)}`] : []
    })
    const smallButtons = [...document.querySelectorAll('button')].filter(visible).flatMap((el) => {
      const { width, height } = el.getBoundingClientRect()
      return width < 40 || height < 40 ? [`${el.ariaLabel ?? el.textContent}: ${width}x${height}`] : []
    })
    // Uma palavra em mais de uma linha. Um trecho com mais de 30 caracteres sem espaço, como um
    // comando, precisa mesmo quebrar. O conteúdo de estudo, marcado com lang ou escrito como comando, fica de fora
    const lines = (node: Node, from: number, to: number) => {
      const range = document.createRange()
      range.setStart(node, from)
      range.setEnd(node, to)
      return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size
    }
    const isContent = (el: Element) => el.closest('body [lang], .font-mono') !== null
    const brokenWords = allTexts
      .filter((el) => !isContent(el))
      .flatMap((el) =>
        [...el.childNodes].flatMap((node) => {
          const text = node.nodeType === 3 ? node.textContent! : ''
          if (text.trim() === '' || lines(node, 0, text.length) < 2) return []
          return [...text.matchAll(/\S+/g)]
            .filter(([part]) => part.length <= 30)
            .flatMap(({ 0: part, index }) =>
              [...part.matchAll(/\p{L}{2,}/gu)].flatMap(({ 0: word, index: inside }) =>
                lines(node, index + inside, index + inside + word.length) > 1 ? [word] : [],
              ),
            )
        }),
      )
    // O convite de um campo não muda a largura da página quando é cortado
    const canvas = document.createElement('canvas').getContext('2d')!
    const cutHints = [...document.querySelectorAll('input')].filter(visible).flatMap((el) => {
      const { font, paddingLeft, paddingRight } = getComputedStyle(el)
      canvas.font = font
      const room = el.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
      return el.value === '' && canvas.measureText(el.placeholder).width > room ? [el.placeholder] : []
    })
    const cutButtons = [...document.querySelectorAll('button, label')]
      .filter((el) => visible(el) && el.clientWidth > 0 && el.scrollWidth > el.clientWidth)
      .map((el) => el.textContent!)
    return {
      brokenWords,
      cutTexts: [...cutHints, ...cutButtons],
      texts: texts.length,
      overflowWidth: document.documentElement.scrollWidth - window.innerWidth,
      lowContrast,
      smallButtons,
    }
  })

// Largura, contraste, tamanho dos botões e palavras inteiras, na tela que está aberta
export async function check(page: Page) {
  await appReady(page)
  const { texts, ...problems } = await measure(page)
  expect(texts).toBeGreaterThan(1)
  expect(problems).toEqual({ brokenWords: [], cutTexts: [], overflowWidth: 0, lowContrast: [], smallButtons: [] })
}
