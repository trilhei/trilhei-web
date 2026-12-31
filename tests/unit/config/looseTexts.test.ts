import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { looseTexts } from '../../helpers/looseTexts'

// Os textos ficam em `src/language/`. Os nomes dos assuntos ficam ao lado do id deles, nos dois idiomas
const HAS_TEXTS = /^src\/(language\/|cards\/catalog\.ts$)/

// O que falta traduzir, com um arquivo por tarefa. A tarefa apaga o seu, e a pasta some no fim
const LISTS = 'tests/unit/config/loose-texts'
const pending: Record<string, string[]> = Object.assign(
  {},
  ...readdirSync(LISTS).map((list) => JSON.parse(readFileSync(join(LISTS, list), 'utf8'))),
)

// Valores gravados nos dados, que não mudam com o idioma. "Geral" é o tema de um cartão sem tema, e mudá-lo separaria os
// cartões antigos. "Review" é o título dos focos feitos na revisão, e a tela mostra o nome da área no lugar dele
const SAVED: Record<string, string[]> = {
  'src/cards/model.ts': ['Geral'],
  'src/focuses/reviewFocus.ts': ['Review'],
}

const files = readdirSync('src', { recursive: true })
  .map((file) => join('src', String(file)))
  .filter((file) => /\.tsx?$/.test(file) && !HAS_TEXTS.test(file))

const inComponent = (jsx: string) => looseTexts('x.tsx', `const X = () => ${jsx}`)

describe('textos soltos', () => {
  it('WEB-06.3: um texto da tela vem de src/language, nunca do meio do código', () => {
    const found = files.flatMap((file) =>
      looseTexts(file, readFileSync(file, 'utf8'))
        .filter((text) => !pending[file]?.includes(text) && !SAVED[file]?.includes(text))
        .map((text) => `${file}: ${text}`),
    )
    expect(found).toEqual([])
  })

  it.each([
    ['um texto na tela', '<p>Save</p>', 'Save'],
    ['um texto em português', '<p>é só</p>', 'é só'],
    ['um nome para leitor de tela', '<a aria-label="menu" />', 'menu'],
    ['um campo vazio', '<input placeholder="email" />', 'email'],
    ['uma frase guardada', '<p>{ok ? "No cards yet." : null}</p>', 'No cards yet.'],
    ['uma palavra ao lado de um valor', '<p>{`${n} cards`}</p>', '{} cards'],
    ['o plural de uma palavra', '<p>{n} {n === 1 ? "card" : "cards"}</p>', 'cards'],
    ['o plural em uma frase', '<p>{`Pending for ${n} ${n === 1 ? "day" : "days"}`}</p>', 'day'],
    ['uma frase com acento no começo', '<p>{ok && "É só"}</p>', 'É só'],
    ['um nome que depende do estado', '<a title={on ? "on" : `off ${n}`} />', 'on'],
  ])('acha %s', (_, jsx, text) => {
    expect(inComponent(jsx)).toContain(text)
  })

  it.each([
    ['classes', '<p className="flex min-w-0 text-sm">{t.common.save}</p>'],
    ['classes montadas', '<p className={x}>{`${BUTTON} disabled:opacity-30 sm:p-5`}</p>'],
    ['código', '<a key="step" onKeyDown={(e) => e.key === "Escape"} href={`/review/${id}`} />'],
    ['uma mensagem do console', '{console.error("Could not save the tasks.", error)}'],
    ['a mensagem de um FileError', '{() => { throw new FileError("no-cards", "This file has no cards.") }}'],
    ['a mensagem do useLoad', '{useLoad(load, "Could not load the cards.")}'],
    ['um atributo de código', '<button type={x ? "button" : "submit"} />'],
    ['pontuação', '<p>· {n}%</p>'],
  ])('não confunde %s com texto', (_, jsx) => {
    expect(inComponent(jsx)).toEqual([])
  })
})
