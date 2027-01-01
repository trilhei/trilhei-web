// Um trecho de código conta como uma palavra. O split com grupo devolve separadores e palavras alternados
const WORD = /(`[^`]*`|[\p{L}\p{M}\p{N}]+(?:[.,:-][\p{L}\p{M}\p{N}]+)*)/u
const MOST_CHANGES = 2
// A conta cresce com o quadrado do tamanho, e um cartão importado pode ter um texto enorme
const MOST_WORDS = 100

type Part = { text: string; changed: boolean }

// As posições de `b` que fazem parte da maior sequência de palavras presente nas duas frases
function sharedWords(a: string[], b: string[]) {
  const lengths = new Map<string, number>()
  const lengthFrom = (i: number, j: number) => lengths.get(`${i},${j}`) ?? 0
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const length = a[i] === b[j] ? lengthFrom(i + 1, j + 1) + 1 : Math.max(lengthFrom(i + 1, j), lengthFrom(i, j + 1))
      lengths.set(`${i},${j}`, length)
    }
  }
  const shared = new Set<number>()
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      shared.add(j)
      i++
      j++
    } else if (lengthFrom(i + 1, j) >= lengthFrom(i, j + 1)) i++
    else j++
  }
  return shared
}

// Divide a frase verdadeira em partes e marca as que mudaram. Se mudou muita coisa, o destaque não ajuda, e a frase vem inteira
export function compareStatements(falseOne: string, trueOne: string): Part[] {
  const pieces = trueOne.split(WORD)
  const words = pieces.filter((_, i) => i % 2 === 1)
  const falseWords = falseOne.split(WORD).filter((_, i) => i % 2 === 1)
  const whole = [{ text: trueOne, changed: false }]
  if (words.length > MOST_WORDS || falseWords.length > MOST_WORDS) return whole

  const shared = sharedWords(falseWords, words)
  const added = words.length - shared.size
  if (added === 0 || added > MOST_CHANGES || falseWords.length - shared.size > MOST_CHANGES) return whole

  const isNew = (word: number) => word >= 0 && word < words.length && !shared.has(word)
  const parts: Part[] = []
  pieces.forEach((text, i) => {
    if (text === '') return
    // O espaço entre duas palavras que mudaram entra no mesmo destaque
    const changed = i % 2 === 1 ? isNew((i - 1) / 2) : isNew(i / 2 - 1) && isNew(i / 2)
    const last = parts.at(-1)
    if (last?.changed === changed) last.text += text
    else parts.push({ text, changed })
  })
  return parts
}
