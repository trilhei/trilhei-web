import { describe, expect, it } from 'vitest'
import { compareStatements } from '@/cards/difference'

// Os colchetes marcam o que a tela destaca
const marked = (falseOne: string, trueOne: string) =>
  compareStatements(falseOne, trueOne)
    .map(({ text, changed }) => (changed ? `[${text}]` : text))
    .join('')

describe('o que muda da frase falsa para a verdadeira', () => {
  it.each([
    [
      'um código',
      'Com `const qtd = 0`, `qtd ?? 10` resulta em `10`.',
      'Com `const qtd = 0`, `qtd ?? 10` resulta em [`0`].',
    ],
    ['um número', 'Uma rede /24 tem 256 endereços.', 'Uma rede /24 tem [254] endereços.'],
    ['um número com ponto', 'Existem 5.040 senhas de 4 dígitos.', 'Existem [10.000] senhas de 4 dígitos.'],
    [
      'uma palavra a mais',
      'Ele responde com certeza que o item está lá.',
      'Ele responde com certeza que o item [não] está lá.',
    ],
    ['parte de uma conta', 'Dois laços custam O(2n).', 'Dois laços custam O([n²]).'],
    [
      'duas palavras seguidas, em um destaque só',
      'Cada índice deixa as leituras da tabela lentas.',
      'Cada índice deixa as [gravações na] tabela lentas.',
    ],
    ['duas palavras separadas', 'É uma fila: a primeira ação sai antes.', 'É uma [pilha]: a [última] ação sai antes.'],
  ])('destaca %s', (_, falseOne, expected) => expect(marked(falseOne, expected.replace(/[[\]]/g, ''))).toBe(expected))

  it.each([
    [
      'frases bem diferentes',
      'O login dura enquanto a conexão fica aberta.',
      'Um site sabe que você entrou por um cookie.',
    ],
    ['três palavras trocadas', 'O gato preto dorme muito.', 'O cão branco corre muito.'],
    ['uma palavra que só saiu', 'O item não está lá.', 'O item está lá.'],
    ['frases iguais', 'O item está lá.', 'O item está lá.'],
  ])('não destaca %s', (_, falseOne, trueOne) =>
    expect(compareStatements(falseOne, trueOne)).toEqual([{ text: trueOne, changed: false }]),
  )

  it('não destaca quando a falsa perde três palavras, mesmo que a verdadeira ganhe só uma', () => {
    const trueOne = 'O gato corre hoje.'
    expect(marked('O gato preto muito velho dorme hoje.', trueOne)).toBe(trueOne)
  })

  it('uma frase importada enorme aparece inteira, sem travar a tela', () => {
    const long = 'palavra '.repeat(6000)
    expect(marked(`${long}falsa`, `${long}certa`)).toBe(`${long}certa`)
  })

  it('o acento separado da letra não corta a palavra', () => {
    const [falseOne, trueOne] = ['A conexão é lenta.', 'A conexão é rápida.'].map((text) => text.normalize('NFD'))
    expect(marked(falseOne!, trueOne!).normalize('NFC')).toBe('A conexão é [rápida].')
  })
})
