import { describe, expect, it } from 'vitest'
import { loadReadyCards } from '@/cards/catalog'
import { questionAbout } from '@/cards/question'

describe('pergunta do verdadeiro ou falso', () => {
  it.each([
    ['O comando `ping` usa o ICMP.', 'Verdadeiro ou falso: o comando `ping` usa o ICMP?'],
    ['É possível ler o token.', 'Verdadeiro ou falso: é possível ler o token?'],
    ['`any` é mais seguro que `unknown`.', 'Verdadeiro ou falso: `any` é mais seguro que `unknown`?'],
    // Um nome próprio, em um cartão importado, continua com a maiúscula
    ['Brasília é a capital do Brasil.', 'Verdadeiro ou falso: Brasília é a capital do Brasil?'],
    ['TCP confirma a entrega.', 'Verdadeiro ou falso: TCP confirma a entrega?'],
    ['O TCP confirma a entrega', 'Verdadeiro ou falso: o TCP confirma a entrega?'],
    ['O TCP confirma a entrega?', 'Verdadeiro ou falso: o TCP confirma a entrega?'],
  ])('%s', (statement, question) => expect(questionAbout(statement)).toBe(question))

  it('nos cartões prontos, a frase nunca segue com maiúscula depois dos dois pontos', async () => {
    const statements = (await loadReadyCards())
      .flatMap(({ options }) => options.map(({ statement }) => statement))
      .filter((statement) => statement !== '')
    expect(statements.length).toBeGreaterThan(0)
    expect(
      statements.map(questionAbout).filter((question) => !/^Verdadeiro ou falso: ["`\p{Ll}].*[^.]\?$/u.test(question)),
    ).toEqual([])
  })
})
